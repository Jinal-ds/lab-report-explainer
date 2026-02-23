#!/usr/bin/env python3
"""
MedGemma Glossary Definition script
Uses electricsheepafrica/medgemma-4b-it-text-only model for inference.

Usage:
  python medgemma_definition.py "<medical_term>" "<language: en|hi>"

Output:
  JSON with { simple_explanation, emoji } or { error: "..." }
"""

import sys
import json

# ── FAST CHECK: Are the required packages installed? ──
try:
    import importlib
    importlib.import_module("transformers")
    importlib.import_module("torch")
    HAS_DEPS = True
except ImportError:
    HAS_DEPS = False


def main():
    if len(sys.argv) < 3:
        print(json.dumps({"error": "Usage: python medgemma_definition.py <term> <language>"}))
        sys.exit(1)

    term = sys.argv[1]
    language = sys.argv[2] if len(sys.argv) > 2 else "en"

    if not HAS_DEPS:
        print(json.dumps({
            "error": "transformers and torch are not installed"
        }))
        sys.exit(0)

    # Only import heavy libraries if we know they exist
    from transformers import AutoModelForCausalLM, AutoTokenizer
    import torch
    import os

    model_id = "electricsheepafrica/medgemma-4b-it-text-only"

    # Check if model is cached locally (don't attempt download during API call)
    cache_dir = os.path.join(os.path.expanduser("~"), ".cache", "huggingface", "hub")
    
    # Simple prompt construction
    lang_instruction = "in Hindi (Devanagari script)" if language == "hi" else "in English"
    
    prompt = f"""You are a medical glossary assistant. Explain the following medical term simply and concisely for a patient {lang_instruction}.
    
Term: {term}

Output ONLY valid JSON in this format:
{{
  "simple_explanation": "A very short, simple explanation... (max 2 sentences)",
  "emoji": "💊"
}}
"""

    try:
        try:
            tokenizer = AutoTokenizer.from_pretrained(model_id, local_files_only=True)
            model = AutoModelForCausalLM.from_pretrained(
                model_id,
                torch_dtype=torch.float32,
                device_map="cpu",
                low_cpu_mem_usage=True,
                local_files_only=True,
            )
        except Exception:
            # Fallback to online loading if local cache is incomplete/corrupted
            print("Local load failed, trying online...", file=sys.stderr)
            tokenizer = AutoTokenizer.from_pretrained(model_id, local_files_only=False)
            model = AutoModelForCausalLM.from_pretrained(
                model_id,
                torch_dtype=torch.float32,
                device_map="cpu",
                low_cpu_mem_usage=True,
                local_files_only=False,
            )
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(json.dumps({"error": f"Model loading failed: {str(e)}"}))
        sys.exit(0)

    inputs = tokenizer(prompt, return_tensors="pt", max_length=512, truncation=True)

    with torch.no_grad():
        outputs = model.generate(
            **inputs,
            max_new_tokens=150,
            temperature=0.2, # Low temperature for consistent, factual output
            do_sample=True,
            top_p=0.9,
        )

    response = tokenizer.decode(outputs[0], skip_special_tokens=True)

    # Try to extract JSON from response
    try:
        json_start = response.find('{')
        json_end = response.rfind('}') + 1
        if json_start >= 0 and json_end > json_start:
            result = json.loads(response[json_start:json_end])
            print(json.dumps(result))
            return
    except json.JSONDecodeError:
        pass

    # Fallback: return raw text
    print(json.dumps({
        "simple_explanation": f"Could not generate definition. {response[:50]}...",
        "emoji": "❓"
    }))


if __name__ == "__main__":
    main()
