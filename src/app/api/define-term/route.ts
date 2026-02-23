import { NextRequest, NextResponse } from "next/server";
import { MEDICAL_DICTIONARY } from "@/lib/medical-dictionary";

// Google Gemini API (free via Google AI Studio)
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const GEMINI_TIMEOUT_MS = 15000; // 15 seconds

// Common spelling normalizations for fuzzy matching
const SPELLING_MAP: Record<string, string> = {
    haemoglobin: "hemoglobin",
    haematocrit: "hematocrit",
    leucocyte: "wbc",
    leukocyte: "wbc",
    erythrocyte: "rbc",
    thrombocyte: "platelet",
};

/**
 * Find a dictionary match using fuzzy logic:
 * 1. Exact match (case-insensitive)
 * 2. Dictionary key contained in the search term
 * 3. Spelling-normalized match
 */
function findDictionaryMatch(term: string): string | null {
    const normalized = term.trim().toLowerCase();
    const dictKeys = Object.keys(MEDICAL_DICTIONARY);

    // 1. Exact match (case-insensitive)
    const exact = dictKeys.find(k => k.toLowerCase() === normalized);
    if (exact) return exact;

    // 2. Check if any dictionary key is contained within the term
    const sortedKeys = [...dictKeys].sort((a, b) => b.length - a.length);
    for (const key of sortedKeys) {
        if (normalized.includes(key.toLowerCase())) {
            return key;
        }
    }

    // 3. Spelling normalization
    for (const [variant, canonical] of Object.entries(SPELLING_MAP)) {
        if (normalized.includes(variant)) {
            const match = dictKeys.find(k => k.toLowerCase().includes(canonical));
            if (match) return match;
        }
    }

    return null;
}

export async function POST(req: NextRequest) {
    try {
        const { term, language } = await req.json();

        if (!term) {
            return NextResponse.json({ error: "Term is required" }, { status: 400 });
        }

        const langKey = (language === "hi") ? "hi" : "en";
        console.log(`[Define] Term: '${term}'`);

        // ── FAST PATH: Fuzzy dictionary lookup ──
        const dictKey = findDictionaryMatch(term);
        console.log(`[Define] Dict match: ${dictKey || "none"}`);

        if (dictKey) {
            const definition = MEDICAL_DICTIONARY[dictKey][langKey];
            if (definition) {
                return NextResponse.json(definition);
            }
        }

        // ── AI PATH: Google Gemini API ──
        console.log(`[Define] No dictionary match, calling Gemini API for: '${term}'`);

        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
            console.error("[Define] GEMINI_API_KEY not configured");
            return NextResponse.json(fallbackDefinition(term, langKey));
        }

        const result = await callGeminiDefine(term, langKey, apiKey);
        return NextResponse.json(result);
    } catch (error: any) {
        console.error("[Define] Error:", error?.message);
        return NextResponse.json({
            simple_explanation: "Could not load definition. Please try again.",
            emoji: "🩺"
        });
    }
}

async function callGeminiDefine(
    term: string,
    language: string,
    apiKey: string
): Promise<{ simple_explanation: string; emoji: string }> {
    try {
        const langInstruction = language === "hi"
            ? "Respond in Hindi (Devanagari script)."
            : "Respond in simple English.";

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                system_instruction: {
                    parts: [{ text: `You are MedGemma, a medical glossary assistant. ${langInstruction} You explain medical terms simply and concisely for patients. Always respond with ONLY valid JSON, no markdown.` }]
                },
                contents: [{
                    parts: [{ text: `Explain this medical lab test term simply for a patient: "${term}"\n\nRespond with JSON: {"simple_explanation": "1-2 sentence explanation", "emoji": "relevant emoji"}` }]
                }],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 1024,
                    responseMimeType: "application/json",
                }
            }),
            signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[Define] Gemini API error ${response.status}: ${errorText.substring(0, 200)}`);
            return fallbackDefinition(term, language);
        }

        const data = await response.json();
        const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!content) {
            console.error("[Define] No content in Gemini response");
            return fallbackDefinition(term, language);
        }

        // Strip markdown code fences if present (```json ... ```)
        let cleaned = content.trim();
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");
        console.log(`[Define] Gemini response (cleaned): ${cleaned.substring(0, 100)}`);

        // Parse JSON from response
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            try {
                const parsed = JSON.parse(jsonMatch[0]);
                if (parsed.simple_explanation) {
                    return {
                        simple_explanation: parsed.simple_explanation,
                        emoji: parsed.emoji || "🩺",
                    };
                }
            } catch (e) {
                console.error("[Define] JSON parse failed:", e);
            }
        }

        // Fallback: use cleaned text (no markdown fences)
        return {
            simple_explanation: cleaned.substring(0, 200),
            emoji: "🩺",
        };
    } catch (error: any) {
        if (error.name === "AbortError") {
            console.error("[Define] Gemini API timed out");
        } else {
            console.error("[Define] Gemini API call failed:", error?.message);
        }
        return fallbackDefinition(term, language);
    }
}

function fallbackDefinition(term: string, language: string) {
    const isHindi = language === "hi";
    return {
        simple_explanation: isHindi
            ? `${term} एक चिकित्सा परीक्षण है। अधिक जानकारी के लिए अपने डॉक्टर से पूछें।`
            : `${term} is a medical lab test. Consult your doctor for a detailed explanation.`,
        emoji: "🩺"
    };
}
