#!/usr/bin/env python3
"""
MedGemma Text-Only Server
=========================
Runs electricsheepafrica/medgemma-4b-it-text-only locally.
Uses 4-bit quantization to fit in GTX 1650 (4GB VRAM).

Usage:
  pip install flask transformers torch bitsandbytes accelerate
  python medgemma_server.py

Endpoints:
  POST /analyze  — Summarize lab report + advice
  POST /define   — Define a medical term
  GET  /health   — Server status
"""

import sys
import json
import traceback
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)  # Allow Next.js to call this server

# ── Global model state ──
model = None
tokenizer = None
model_loaded = False
load_error = None

MODEL_ID = "electricsheepafrica/medgemma-4b-it-text-only"


def load_model():
    """Load MedGemma text-only with 4-bit quantization for GTX 1650."""
    global model, tokenizer, model_loaded, load_error

    print(f"[MedGemma] Loading model: {MODEL_ID}", flush=True)
    print("[MedGemma] Detecting hardware...", flush=True)

    try:
        import torch
        import os
        from transformers import AutoModelForCausalLM, AutoTokenizer

        # Detect GPU
        has_cuda = torch.cuda.is_available()
        if has_cuda:
            gpu_name = torch.cuda.get_device_name(0)
            gpu_mem = torch.cuda.get_device_properties(0).total_memory / (1024**3)
            print(f"[MedGemma] GPU: {gpu_name} ({gpu_mem:.1f} GB VRAM)", flush=True)
        else:
            print("[MedGemma] No CUDA GPU found, using CPU only", flush=True)

        # Offload folder
        offload_dir = os.path.join(os.path.dirname(__file__), "offload_cache")
        os.makedirs(offload_dir, exist_ok=True)

        # Free memory before loading
        import gc
        gc.collect()
        if has_cuda:
            torch.cuda.empty_cache()

        # Load tokenizer
        print("[MedGemma] Loading tokenizer...", flush=True)
        tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
        print("[MedGemma] Tokenizer loaded ✓", flush=True)

        # Strategy 1: Try 4-bit quantization — GPU only (no offloading)
        # The text-only 4B model in 4-bit ≈ 2.5GB, should fit in 4GB VRAM
        if has_cuda:
            try:
                from transformers import BitsAndBytesConfig
                print("[MedGemma] Trying 4-bit quantization (GPU only)...", flush=True)
                
                bnb_config = BitsAndBytesConfig(
                    load_in_4bit=True,
                    bnb_4bit_compute_dtype=torch.float16,
                    bnb_4bit_quant_type="nf4",
                    bnb_4bit_use_double_quant=True,
                )
                
                model = AutoModelForCausalLM.from_pretrained(
                    MODEL_ID,
                    quantization_config=bnb_config,
                    device_map="auto",
                    low_cpu_mem_usage=True,
                )
                print("[MedGemma] ✓ Loaded with 4-bit quantization (GPU)", flush=True)
            except Exception as e:
                print(f"[MedGemma] 4-bit failed: {e}", flush=True)
                
                # Free memory
                gc.collect()
                torch.cuda.empty_cache()

                # Strategy 2: 8-bit quantization
                try:
                    print("[MedGemma] Trying 8-bit quantization...", flush=True)
                    bnb_config_8bit = BitsAndBytesConfig(
                        load_in_8bit=True,
                        llm_int8_enable_fp32_cpu_offload=True,
                    )
                    model = AutoModelForCausalLM.from_pretrained(
                        MODEL_ID,
                        quantization_config=bnb_config_8bit,
                        device_map="auto",
                        max_memory={0: "3GiB", "cpu": "2GiB"},
                        low_cpu_mem_usage=True,
                    )
                    print("[MedGemma] ✓ Loaded with 8-bit quantization", flush=True)
                except Exception as e2:
                    print(f"[MedGemma] 8-bit failed: {e2}", flush=True)
                    
                    gc.collect()
                    torch.cuda.empty_cache()
                    
                    # Strategy 3: float16 with disk offloading
                    print("[MedGemma] Trying float16 with disk offloading...", flush=True)
                    model = AutoModelForCausalLM.from_pretrained(
                        MODEL_ID,
                        torch_dtype=torch.float16,
                        device_map="auto",
                        max_memory={0: "2GiB", "cpu": "1GiB"},
                        offload_folder=offload_dir,
                        offload_state_dict=True,
                        low_cpu_mem_usage=True,
                    )
                    print("[MedGemma] ✓ Loaded with float16 + disk offload", flush=True)
        else:
            # CPU only
            print("[MedGemma] Loading on CPU with float32...", flush=True)
            model = AutoModelForCausalLM.from_pretrained(
                MODEL_ID,
                torch_dtype=torch.float32,
                device_map="cpu",
                low_cpu_mem_usage=True,
            )
            print("[MedGemma] ✓ Loaded on CPU (will be slow)", flush=True)

        model.eval()
        model_loaded = True
        print("[MedGemma] ✓ Model ready! Server accepting requests.", flush=True)

    except Exception as e:
        load_error = str(e)
        traceback.print_exc()
        print(f"[MedGemma] ✗ Model loading failed: {load_error}", flush=True)


def generate_response(prompt: str, max_new_tokens: int = 512) -> str:
    """Generate text using the chat template."""
    import torch

    # Use the model's chat template
    messages = [{"role": "user", "content": prompt}]
    
    input_text = tokenizer.apply_chat_template(
        messages, tokenize=False, add_generation_prompt=True
    )
    
    inputs = tokenizer(input_text, return_tensors="pt", max_length=2048, truncation=True)
    inputs = {k: v.to(model.device) for k, v in inputs.items()}

    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=max_new_tokens,
            temperature=0.3,
            do_sample=True,
            top_p=0.9,
            repetition_penalty=1.1,
        )

    # Decode only the new tokens
    new_tokens = outputs[0][inputs["input_ids"].shape[1]:]
    return tokenizer.decode(new_tokens, skip_special_tokens=True)


def extract_json(text: str) -> dict | None:
    """Try to extract JSON from model output."""
    try:
        # Strip markdown code fences if present
        cleaned = text.strip()
        if cleaned.startswith("```"):
            cleaned = cleaned.split("\n", 1)[1] if "\n" in cleaned else cleaned[3:]
        if cleaned.endswith("```"):
            cleaned = cleaned[:-3]
        cleaned = cleaned.strip()
        
        start = cleaned.find("{")
        end = cleaned.rfind("}") + 1
        if start >= 0 and end > start:
            return json.loads(cleaned[start:end])
    except json.JSONDecodeError:
        pass
    return None


# ── API Endpoints ──

@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ready" if model_loaded else "loading",
        "model": MODEL_ID,
        "error": load_error,
    })


@app.route("/analyze", methods=["POST"])
def analyze():
    """Summarize lab report and give advice."""
    if not model_loaded:
        return jsonify({"error": "Model not loaded yet"}), 503

    data = request.get_json()
    lab_data = data.get("lab_data", "")
    language = data.get("language", "en")

    if not lab_data:
        return jsonify({"error": "lab_data is required"}), 400

    lang_instruction = (
        "Respond in Hindi (Devanagari script)."
        if language == "hi"
        else "Respond in simple English."
    )

    prompt = f"""You are MedGemma, a medical lab report summarizer. {lang_instruction}

Write a SHORT summary (6-8 sentences MAX) of the patient's lab results.
Be conversational, like a doctor giving a quick verbal summary.
This is NOT a diagnosis — mention consulting a doctor.

Here are the lab test results:

{lab_data}

Respond ONLY with valid JSON:
{{"summary": "6-8 sentence summary of findings", "advice": "one key recommendation"}}"""

    try:
        print(f"[MedGemma] Generating analysis ({language})...", flush=True)
        response = generate_response(prompt, max_new_tokens=800)
        print(f"[MedGemma] Raw response: {response[:200]}...", flush=True)
        
        result = extract_json(response)
        if result and (result.get("summary") or result.get("explanation")):
            return jsonify({
                "explanation": result.get("summary") or result.get("explanation"),
                "advice": result.get("advice", "Please consult your doctor for a detailed interpretation."),
            })

        # Fallback: use raw text
        return jsonify({
            "explanation": response.strip()[:2000],
            "advice": "Please consult your doctor for a detailed interpretation.",
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


@app.route("/define", methods=["POST"])
def define_term():
    """Define a single medical term."""
    if not model_loaded:
        return jsonify({"error": "Model not loaded yet"}), 503

    data = request.get_json()
    term = data.get("term", "")
    language = data.get("language", "en")

    if not term:
        return jsonify({"error": "term is required"}), 400

    lang_instruction = (
        "in Hindi (Devanagari script)"
        if language == "hi"
        else "in simple English"
    )

    prompt = f"""You are a medical glossary assistant. Explain the following medical term simply and concisely for a patient {lang_instruction}.

Term: {term}

Output ONLY valid JSON:
{{"simple_explanation": "A very short, simple explanation (max 2 sentences)", "emoji": "💊"}}"""

    try:
        print(f"[MedGemma] Defining: {term} ({language})", flush=True)
        response = generate_response(prompt, max_new_tokens=200)
        result = extract_json(response)

        if result and result.get("simple_explanation"):
            return jsonify({
                "simple_explanation": result["simple_explanation"],
                "emoji": result.get("emoji", "🩺"),
            })

        return jsonify({
            "simple_explanation": response.strip()[:200],
            "emoji": "🩺",
        })
    except Exception as e:
        traceback.print_exc()
        return jsonify({"error": str(e)}), 500


if __name__ == "__main__":
    print("=" * 60)
    print("  MedGemma Text-Only Server")
    print(f"  Model: {MODEL_ID}")
    print("=" * 60)
    print()

    load_model()

    if model_loaded:
        print()
        print("Starting HTTP server on http://localhost:5050")
        print("Endpoints:")
        print("  POST /analyze  — Lab report summary + advice")
        print("  POST /define   — Medical term definition")
        print("  GET  /health   — Server status")
        print()
        app.run(host="0.0.0.0", port=5050, debug=False)
    else:
        print()
        print("✗ Model failed to load. Fix the error above and try again.")
        print(f"  Error: {load_error}")
        sys.exit(1)
