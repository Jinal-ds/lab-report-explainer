import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";
import { storeResult } from "@/lib/store";
import { AnalysisResult, LabValue, FlagStatus, Language } from "@/lib/types";
import { knownTests } from "@/lib/lab-knowledge";
import { DEMO_CBC_RESULT, DEMO_CBC_RESULT_HI, DEMO_LFT_RESULT } from "@/lib/demo-data";
import { spawn } from "child_process";
import path from "path";

// Rate limiting: 3 requests per minute per IP
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();

function checkRateLimit(ip: string): boolean {
    const now = Date.now();
    const entry = rateLimitMap.get(ip);
    if (!entry || now > entry.resetTime) {
        rateLimitMap.set(ip, { count: 1, resetTime: now + 60000 });
        return true;
    }
    if (entry.count >= 3) return false;
    entry.count++;
    return true;
}

// ──────────────────────────────────────────────────
// PDF Text Extraction (server-side)
// ──────────────────────────────────────────────────
interface TableData {
    page: number;
    data: string[][];
}

async function extractTextFromPDF(buffer: Buffer): Promise<{ text: string; textPlain: string; tables: TableData[] }> {
    // Define tmpPath outside try block so catch block can access it
    let tmpPath = "";

    try {
        const fs = await import("fs");

        // Use a local tmp directory to avoid permission issues
        const tmpDir = path.join(process.cwd(), "tmp");
        if (!fs.existsSync(tmpDir)) {
            fs.mkdirSync(tmpDir, { recursive: true });
        }

        tmpPath = path.join(tmpDir, `pdf_${Date.now()}_${Math.random().toString(36).slice(2)}.pdf`);
        fs.writeFileSync(tmpPath, buffer);

        const scriptPath = path.join(process.cwd(), "pdf_extractor.py");

        console.log(`[PDF] Spawning extractor: python ${scriptPath} ${tmpPath}`);

        const result = await new Promise<{ text: string; textPlain: string; tables: TableData[] }>((resolve) => {
            // Use spawn for Python script
            const pythonProcess = spawn("python", [scriptPath, tmpPath]);

            // Handle spawn errors (e.g. python not found)
            pythonProcess.on("error", (err) => {
                console.error("[PDF] Failed to spawn python script:", err.message);
                resolve({ text: "", textPlain: "", tables: [] });
            });

            const timeoutId = setTimeout(() => {
                console.error("[PDF] Extraction timed out after 30s");
                pythonProcess.kill();
                resolve({ text: "", textPlain: "", tables: [] });
            }, 30000);

            let stdoutData = "";
            let stderrData = "";

            pythonProcess.stdout.on("data", (data) => {
                stdoutData += data.toString();
            });

            pythonProcess.stderr.on("data", (data) => {
                stderrData += data.toString();
            });

            pythonProcess.on("close", (code) => {
                clearTimeout(timeoutId);

                // Clean up temp file
                try {
                    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
                } catch { /* ignore */ }

                if (code !== 0 && code !== null) { // killed process might have null code
                    console.error("[PDF] Python script exited with code:", code);
                    console.error("[PDF] Stderr:", stderrData);
                    resolve({ text: "", textPlain: "", tables: [] });
                    return;
                }

                try {
                    const parsed = JSON.parse(stdoutData.trim());
                    if (parsed.error) {
                        console.error("[PDF] Extraction error from script:", parsed.error);
                        resolve({ text: "", textPlain: "", tables: [] });
                    } else {
                        console.log(`[PDF] Extracted ${(parsed.text || "").length} chars (layout), ${(parsed.text_plain || "").length} chars (plain), ${(parsed.tables || []).length} tables`);
                        resolve({
                            text: parsed.text || "",
                            textPlain: parsed.text_plain || parsed.text || "",
                            tables: parsed.tables || []
                        });
                    }
                } catch {
                    if (stdoutData) {
                        console.error("[PDF] Failed to parse output:", stdoutData.substring(0, 100));
                    }
                    resolve({ text: "", textPlain: "", tables: [] });
                }
            });
        });

        return result;
    } catch (err: any) {
        console.error("[PDF] Unexpected error:", err?.message || err);
        try {
            const fs = await import("fs");
            if (tmpPath && fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
        } catch { /* ignore */ }
        return { text: "", textPlain: "", tables: [] };
    }
}

// ──────────────────────────────────────────────────
// Lab Value Parser (text → structured data)
// ──────────────────────────────────────────────────
//Wrapper for smart parsing
function parseLabData(reportText: string, tables: TableData[], textPlain?: string): LabValue[] {
    const labValues: LabValue[] = [];
    const matched = new Set<string>();

    // 1. Tables (strongest structured source)
    parseLabTables(tables, labValues, matched);
    const fromTables = labValues.length;
    console.log(`[Parser] Extracted ${fromTables} values from ${tables.length} tables`);

    // 2. Layout text (preserves column alignment)
    parseLabText(reportText, labValues, matched);
    const fromLayoutText = labValues.length - fromTables;
    console.log(`[Parser] Extracted ${fromLayoutText} additional values from layout text`);

    // 3. Plain text (cleaner line-by-line, catches what layout mode missed)
    if (textPlain && textPlain !== reportText) {
        parseLabText(textPlain, labValues, matched);
        const fromPlainText = labValues.length - fromTables - fromLayoutText;
        console.log(`[Parser] Extracted ${fromPlainText} additional values from plain text`);
    }

    console.log(`[Parser] Total extracted: ${labValues.length} lab values`);
    console.log(`[Parser] Values: ${labValues.map(v => `${v.name}=${v.value}`).join(', ')}`);
    return labValues;
}

// Table logic
// Table logic
function parseLabTables(tables: TableData[], labValues: LabValue[], matched: Set<string>) {
    if (!tables || tables.length === 0) return;

    const ignoreHeaders = ["test", "result", "unit", "range", "reference", "value", "observed", "name",
        "investigation", "parameter", "specimen", "method", "s.no", "sr.no", "sl.no", "technology",
        "department", "sample", "remark", "comment", "interpretation", "flag"];

    for (const table of tables) {
        for (const row of table.data) {
            if (!row || row.length < 2) continue;

            let name = "";
            let value = NaN;
            let unit = "";
            let min = 0, max = 0;

            const col0 = row[0].trim();
            if (!col0 || col0.length < 2 || /^\d+$/.test(col0)) continue;

            if (ignoreHeaders.includes(col0.toLowerCase().replace(/[.#]/g, ""))) continue;

            name = col0;

            for (let i = 1; i < row.length; i++) {
                const cell = row[i].trim();
                if (!cell) continue;

                // Clean the cell: remove commas from numbers (e.g., "4,500" -> "4500")
                const cleanCell = cell.replace(/,/g, "");

                // Try to extract a numeric value from the cell
                // Match standalone number, possibly with leading/trailing spaces or units
                const numMatch = cleanCell.match(/^\s*([\d.]+)\s*(.*)$/);
                if (numMatch && !isNaN(parseFloat(numMatch[1]))) {
                    if (!isNaN(value)) continue; // already found a value, skip
                    value = parseFloat(numMatch[1]);

                    // If there's trailing text after the number, it might be the unit
                    const trailing = numMatch[2].trim();
                    if (trailing && trailing.length < 15 && /[a-zA-Z%μ\/]/.test(trailing)) {
                        unit = trailing;
                    }
                    continue;
                }

                // Check if this cell is a unit (e.g., "g/dL", "%", "/μL")
                if (!unit && cell.length < 15 && /[a-zA-Z%μ\/]/.test(cell) && !/\d/.test(cell)) {
                    unit = cell;
                    continue;
                }

                // Check if this cell contains a range
                const range = parseRange(cell.replace(/,/g, ""));
                if (range && min === 0 && max === 0) {
                    min = range.min;
                    max = range.max;
                }
            }

            if (name && !isNaN(value)) {
                // Validation
                const blocklist = [
                    "high:", "low:", "normal:", "desirable:", "borderline", "optimal",
                    "method:", "reference", "interval", "limit", "units",
                    "result", "observed value", "test name", "investigation",
                    "efficiency", "specificity", "sensitivity", "diagnosis", "increment",
                    "increase", "decrease", "associated", "following", "condition",
                    "necrosis", "syndrome", "fold", "samples", "admission", "thereafter",
                    "trimester", "specimen", "sample type", "sample collected",
                    "technology", "methodology", "instrument", "department",
                    "serology", "report status", "reported by", "verified by",
                    "printed", "page ", "disclaimer", "note:", "interpretation",
                    "ante natal", "antenatal", "profile basic", "complete blood count (cbc)"
                ];
                const lowerName = name.toLowerCase();
                if (blocklist.some(term => lowerName.includes(term))) continue;
                if (name.includes("(cid:")) continue;
                if (name.length > 60) continue;
                if (!/[a-zA-Z]/.test(name)) continue;

                // Try to map to known test for better ranges/deduplication
                let matchedKey = "";
                for (const [key, testConfig] of Object.entries(knownTests)) {
                    const allNames = [key, ...(testConfig.aliases || [])];
                    if (allNames.some(alias => lowerName.includes(alias))) {
                        matchedKey = key;
                        if (min === 0 && max === 0 && testConfig.normalMax > 0) {
                            min = testConfig.normalMin;
                            max = testConfig.normalMax;
                        }
                        if (!unit) unit = testConfig.unit;
                        break;
                    }
                }

                if (matchedKey) matched.add(matchedKey);

                addLabValue(labValues, matched, name, value, {
                    unit: unit || "",
                    normalMin: min,
                    normalMax: max
                });
            }
        }
    }
}

function parseLabText(reportText: string, labValues: LabValue[], matched: Set<string>) {
    const lines = reportText.split("\n");





    for (const line of lines) {
        const lowerLine = line.toLowerCase().trim();
        if (lowerLine.length < 3) continue;

        let isConsumed = false;

        for (const [testKey, config] of Object.entries(knownTests)) {
            if (matched.has(testKey)) continue;

            // Check main name and aliases
            const allNames = [testKey, ...(config.aliases || [])];
            const found = allNames.some(name => {
                // Word boundary match to avoid partial matches
                const idx = lowerLine.indexOf(name);
                return idx >= 0;
            });

            if (found) {
                // 1. First, try to find a number that is immediately followed by the unit (strongest signal)
                // Escape special regex chars in unit
                const escapedUnit = config.unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
                // Regex: Number + optional space + Unit
                const valueWithUnitRegex = new RegExp(`(\\d+(\\.\\d+)?)\\s*${escapedUnit}`, "i");
                const unitMatch = valueWithUnitRegex.exec(line);

                if (unitMatch) {
                    const val = parseFloat(unitMatch[1]);
                    if (!isNaN(val)) {
                        addLabValue(labValues, matched, testKey, val, config);
                        isConsumed = true;
                        break;
                    }
                }

                // 2. Fallback: Parse all numbers, but EXCLUDE ranges first
                let cleanLine = line;

                // Remove date-like patterns (DD/MM/YYYY or similar) to avoid confusion
                cleanLine = cleanLine.replace(/\d{1,2}\/\d{1,2}\/\d{2,4}/g, "DATE");
                // Remove time-like patterns (HH:MM or HH:MM:SS)
                cleanLine = cleanLine.replace(/\d{1,2}:\d{2}(:\d{2})?/g, "TIME");

                // Remove ranges like "13.0 - 17.0" or "13-17" or "13 to 17"
                // strict range pattern: number, space/hyphen/to, number
                cleanLine = cleanLine.replace(/(\d+(\.\d+)?)\s*[-–]\s*(\d+(\.\d+)?)/g, "RANGE");
                cleanLine = cleanLine.replace(/(\d+(\.\d+)?)\s+to\s+(\d+(\.\d+)?)/gi, "RANGE");

                // Remove inequality ranges like "< 5.0" or "> 100"
                cleanLine = cleanLine.replace(/[<>]=?\s*(\d+(\.\d+)?)/g, "RANGE");

                // Now extract remaining numbers
                const numberPattern = /(\d+(\.\d+)?)/g;
                const numbers: number[] = [];
                let match;
                while ((match = numberPattern.exec(cleanLine)) !== null) {
                    numbers.push(parseFloat(match[1]));
                }

                if (numbers.length > 0) {
                    // Use the first remaining number — since ranges are removed, this is predominantly the result
                    addLabValue(labValues, matched, testKey, numbers[0], config);
                    isConsumed = true;
                    break;
                }
            }
        }

        // If line wasn't consumed by a known test, try generic parsing
        if (!isConsumed) {
            parseGenericTest(line, labValues, matched);
        }
    }


}

function addLabValue(
    labValues: LabValue[],
    matched: Set<string>,
    key: string,
    value: number,
    config: { unit: string; normalMin: number; normalMax: number; aliases?: string[] }
) {
    if (matched.has(key) || matched.has(key.toLowerCase())) return;
    // Also check aliases case-insensitively
    let isDuplicate = false;
    matched.forEach(k => { if (k.toLowerCase() === key.toLowerCase()) isDuplicate = true; });
    if (isDuplicate) return;

    let flag: FlagStatus = "normal";
    // Only flag if range is valid (non-zero range or explicit check)
    if (config.normalMax > config.normalMin) {
        if (value < config.normalMin) flag = "low";
        else if (value > config.normalMax) flag = "high";
    }

    labValues.push({
        name: key.charAt(0).toUpperCase() + key.slice(1),
        value,
        unit: config.unit,
        normalMin: config.normalMin,
        normalMax: config.normalMax,
        flag,
    });
    matched.add(key);
}

// Generic parser for unknown tests based on Unit patterns
function parseGenericTest(line: string, labValues: LabValue[], matched: Set<string>) {
    // List of common medical units to look for
    const standardUnits = ["g/dL", "mg/dL", "U/L", "million/μL", "/μL", "%", "mm/hr", "fL", "pg", "ng/mL", "pg/mL", "μIU/mL", "mEq/L", "μg/dL", "IU/L", "G/L", "ng/dL"];
    const escapedUnits = standardUnits.map(u => u.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|");

    // Regex: (Name) ... (Value) (Unit) ... (Optional Range)
    // We look for a number followed immediately by a unit
    const valueUnitRegex = new RegExp(`(\\d+(\\.\\d+)?)\\s*(${escapedUnits})`, "i");
    const match = valueUnitRegex.exec(line);

    if (match) {
        const valueStr = match[1];
        const value = parseFloat(valueStr);
        const unit = match[3];
        const matchIndex = match.index;

        // Name is usually to the left
        // Extract everything before the value match
        let rawName = line.substring(0, matchIndex).trim();

        // FILTER 1: Blocklist for Headers/Reference Info/Prose
        // These are common labels in lab reports that happen to be near numbers
        // Also catching common words from interpretation text (efficiency, specificity, etc.)
        const blocklist = [
            "high:", "low:", "normal:", "desirable:", "borderline", "optimal",
            "method:", "reference", "interval", "limit", "units",
            "result", "observed value", "test name", "investigation",
            "efficiency", "specificity", "sensitivity", "diagnosis", "increment",
            "increase", "decrease", "associated", "following", "condition",
            "necrosis", "syndrome", "fold", "samples", "admission", "thereafter",
            "trimester", "specimen", "sample type", "sample collected",
            "technology", "methodology", "instrument", "department",
            "serology", "report status", "reported by", "verified by",
            "printed", "page ", "disclaimer", "note:", "interpretation"
        ];
        const lowerName = rawName.toLowerCase();
        if (blocklist.some(term => lowerName.includes(term))) return;

        // FILTER 2: CID/Encoding Garbage
        // pdfplumber usually handles this, but sometimes fonts are weird
        if (rawName.includes("(cid:")) return;

        // FILTER 3: Sentence Heuristic (Strict)
        // If name contains sentence connectors, it's likely a footnote or description
        // Reduce length check because short sentences exist too (e.g. "A 50% increase")
        // Check for specific prose markers regardless of length if they are strong indicators
        if (
            lowerName.includes(" with ") ||
            lowerName.includes(" and ") ||
            lowerName.includes(" of ") ||
            lowerName.includes(" to ") ||
            lowerName.includes(" is ") ||
            lowerName.includes(" are ") ||
            lowerName.includes(" for ") ||
            lowerName.includes(" by ")
        ) {
            // Exception: "Ratio of A to B" is a valid test name format, but rare generic
            // Unless we white-list "ratio", safe to ignore most " of " / " to "
            if (!lowerName.includes("ratio")) return;
        }

        // Also check if it's too long overall (Test names rare > 40 chars)
        if (rawName.length > 40) return;

        // Cleanup name: remove trailing dots, colons
        rawName = rawName.replace(/[.:]+$/, "").trim();

        // Must contain at least one letter (avoid extracting "1. 2.")
        if (!/[a-zA-Z]/.test(rawName)) return;

        // If generic parser finds a name starting with a number (e.g. "4, 8 and..."), kill it
        // exception: 25-OH Vitamin D starts with number.
        // check if starts with digit AND contains comma (list style)
        if (/^\d/.test(rawName) && rawName.includes(",")) return;

        if (rawName.length > 2 && !/^\d+$/.test(rawName)) {
            // Try to parse range from the REST of the line (after unit)
            const restOfLine = line.substring(matchIndex + match[0].length);
            const range = parseRange(restOfLine);

            addLabValue(labValues, matched, rawName, value, {
                unit: unit,
                normalMin: range?.min || 0,
                normalMax: range?.max || 0
            });
        }
    }
}

function parseRange(text: string): { min: number; max: number } | null {
    if (!text) return null;
    const cleanText = text.replace(/[()]/g, "").trim();

    // "13.5 - 17.5" or "13.5-17.5" or "13.5 – 17.5" (em dash / en dash)
    const rangeRegex = /(\d+(?:\.\d+)?)\s*[-–—]\s*(\d+(?:\.\d+)?)/;
    const match = cleanText.match(rangeRegex);
    if (match) {
        return { min: parseFloat(match[1]), max: parseFloat(match[2]) };
    }

    // "13.5 to 17.5"
    const toMatch = cleanText.match(/(\d+(?:\.\d+)?)\s+to\s+(\d+(?:\.\d+)?)/i);
    if (toMatch) {
        return { min: parseFloat(toMatch[1]), max: parseFloat(toMatch[2]) };
    }

    // "< 150" or "<150" or "Upto 150"
    const lessMatch = cleanText.match(/(?:<|upto)\s*(\d+(?:\.\d+)?)/i);
    if (lessMatch) {
        return { min: 0, max: parseFloat(lessMatch[1]) };
    }

    // "> 40" or ">40"
    const greaterMatch = cleanText.match(/>\s*(\d+(?:\.\d+)?)/i);
    if (greaterMatch) {
        return { min: parseFloat(greaterMatch[1]), max: 9999 };
    }

    return null;
}

// ──────────────────────────────────────────────────
// MedGemma Integration (Google Gemini API)
// Uses gemini-2.5-flash with medical system prompt
// ──────────────────────────────────────────────────
const GEMINI_API_URL = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";
const GEMINI_TIMEOUT_MS = 30000; // 30 seconds

async function callMedGemma(labValues: LabValue[], language: string): Promise<{
    explanation: string;
    advice: string;
} | null> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === "YOUR_GEMINI_API_KEY_HERE") {
        console.log("[MedGemma] GEMINI_API_KEY not configured — set GEMINI_API_KEY in .env.local");
        return null;
    }

    // Build structured lab data for Gemini
    // Prioritize abnormal values, limit total to avoid exceeding token limits
    const abnormal = labValues.filter(v => v.flag !== "normal");
    const normal = labValues.filter(v => v.flag === "normal");
    const prioritized = [...abnormal, ...normal].slice(0, 50);
    const labSummary = prioritized.map(v =>
        `${v.name}: ${v.value} ${v.unit} (normal: ${v.normalMin}-${v.normalMax}) [${v.flag.toUpperCase()}]`
    ).join("\n");

    const langInstruction = language === "hi"
        ? "Please respond in Hindi (Devanagari script)."
        : "Respond in simple English.";

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);

        console.log(`[MedGemma] Calling Gemini API with ${prioritized.length} lab values (${abnormal.length} abnormal, ${normal.length} normal)...`);

        const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                system_instruction: {
                    parts: [{
                        text: `You are MedGemma, a medical lab report summarizer. ${langInstruction}

Write a SHORT summary of the patient's lab results as 5-7 separate numbered points (one finding per point).
Be conversational, like a doctor giving a quick verbal summary.
This is NOT a diagnosis — mention consulting a doctor.

For the advice section, provide 5-6 SPECIFIC, ACTIONABLE health recommendations as numbered points based on the actual lab values. Each recommendation should be on its own line and specific to the patient's results (e.g., diet changes, lifestyle modifications, follow-up tests, specific nutrients to focus on). Do NOT give generic advice like "consult your doctor" as the only advice.

Respond ONLY with valid JSON.` }]
                },
                contents: [{
                    parts: [{
                        text: `Here are ${labValues.length} lab test results (${abnormal.length} abnormal, ${normal.length} normal):

${labSummary}${labValues.length > 50 ? `\n\n(Showing top 50 of ${labValues.length} tests)` : ""}

Respond with JSON: {"summary": "numbered list of findings, one per line like:\n1. Finding one.\n2. Finding two.", "advice": "numbered list of recommendations, one per line like:\n1. Recommendation one.\n2. Recommendation two."}`
                    }]
                }],
                generationConfig: {
                    temperature: 0.3,
                    maxOutputTokens: 4096,
                    responseMimeType: "application/json",
                }
            }),
            signal: controller.signal,
        });

        clearTimeout(timeout);

        if (!response.ok) {
            const errorText = await response.text();
            console.error(`[MedGemma] Gemini API error ${response.status}: ${errorText.substring(0, 200)}`);
            return null;
        }

        const data = await response.json();
        const content = data?.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!content) {
            console.error("[MedGemma] No content in Gemini response");
            return null;
        }

        // Strip markdown code fences if present (```json ... ```)
        let cleaned = content.trim();
        cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "");

        // Try to parse JSON from the response
        const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
            try {
                const parsed = JSON.parse(jsonMatch[0]);
                if (parsed.summary || parsed.explanation) {
                    return {
                        explanation: parsed.summary || parsed.explanation,
                        advice: parsed.advice || parsed.recommendations || "Please consult your doctor for a detailed interpretation of these results.",
                    };
                }
            } catch {
                // JSON parse failed
            }
        }

        // If JSON fails, use the cleaned text
        return {
            explanation: cleaned,
            advice: "1. Please consult your doctor for a detailed interpretation of these results.\n2. Bring this report to your next appointment for discussion.\n3. Do not make any changes to your medication without medical guidance.",
        };

    } catch (error: any) {
        if (error.name === "AbortError") {
            console.error("[MedGemma] Gemini API timed out");
        } else {
            console.error("[MedGemma] Gemini API call failed:", error?.message);
        }
        return null;
    }
}

// ──────────────────────────────────────────────────
// Smart Summary Generator (concise, context-aware)
// ──────────────────────────────────────────────────
function generateSmartExplanation(labValues: LabValue[], language: string): { explanation: string; advice: string } {
    const abnormal = labValues.filter((v) => v.flag !== "normal");
    const normal = labValues.filter((v) => v.flag === "normal");
    const high = labValues.filter((v) => v.flag === "high");
    const low = labValues.filter((v) => v.flag === "low");

    if (language === "hi") {
        let summary = "";
        if (abnormal.length === 0) {
            summary = `आपकी रिपोर्ट में सभी ${labValues.length} परीक्षण सामान्य सीमा में हैं। यह अच्छी खबर है! स्वस्थ जीवनशैली बनाए रखें और नियमित जांच कराते रहें।`;
        } else {
            const abnormalNames = abnormal.slice(0, 3).map(v => v.name).join(", ");
            const extra = abnormal.length > 3 ? ` और ${abnormal.length - 3} अन्य` : "";
            summary = `आपकी रिपोर्ट में ${labValues.length} में से ${abnormal.length} परीक्षण असामान्य हैं (${abnormalNames}${extra})।`;
            if (high.length > 0) summary += ` ${high.length} मान अधिक हैं।`;
            if (low.length > 0) summary += ` ${low.length} मान कम हैं।`;
            summary += ` कृपया अपने डॉक्टर से परामर्श करें।`;
        }

        // Build test-specific advice — up to 6 items
        let adviceLines: string[] = [];
        if (abnormal.length === 0) {
            adviceLines = [
                "1. संतुलित आहार लें — फल, सब्जियां, दालें शामिल करें।",
                "2. प्रतिदिन 30 मिनट व्यायाम करें (चलना, योग)।",
                "3. 7-8 घंटे की नींद लें।",
                "4. पर्याप्त पानी पिएं (दिन में 8-10 गिलास)।",
                "5. 6-12 महीने में दोबारा जांच कराएं।"
            ];
        } else {
            adviceLines = abnormal.slice(0, 5).map(lab => getTestSpecificAdvice(lab, "hi"));
            adviceLines.push("📋 इन रिपोर्ट्स को अपने डॉक्टर को दिखाएं।");
        }

        return { explanation: summary, advice: adviceLines.join("\n") };
    }

    // English
    let summary = "";
    if (abnormal.length === 0) {
        summary = `All ${labValues.length} test results in your report are within normal range. This is great news! Continue maintaining a healthy lifestyle and schedule routine check-ups.`;
    } else {
        const abnormalNames = abnormal.slice(0, 3).map(v => v.name).join(", ");
        const extra = abnormal.length > 3 ? ` and ${abnormal.length - 3} more` : "";
        summary = `Out of ${labValues.length} tests, ${abnormal.length} ${abnormal.length === 1 ? "is" : "are"} outside the normal range (${abnormalNames}${extra}).`;
        if (high.length > 0) summary += ` ${high.length} ${high.length === 1 ? "value is" : "values are"} elevated.`;
        if (low.length > 0) summary += ` ${low.length} ${low.length === 1 ? "value is" : "values are"} below normal.`;
        summary += ` Please consult your doctor for a detailed interpretation.`;
    }

    // Build test-specific advice — up to 6 items
    let adviceLines: string[] = [];
    if (abnormal.length === 0) {
        adviceLines = [
            "1. Eat a balanced diet rich in fruits, vegetables, and whole grains.",
            "2. Exercise for at least 30 minutes daily (walking, yoga, or light workouts).",
            "3. Get 7-8 hours of quality sleep each night.",
            "4. Stay hydrated — drink 8-10 glasses of water daily.",
            "5. Schedule a follow-up test in 6-12 months to monitor your health."
        ];
    } else {
        adviceLines = abnormal.slice(0, 5).map(lab => getTestSpecificAdvice(lab, "en"));
        adviceLines.push("📋 Please share these results with your doctor for proper guidance.");
    }

    return { explanation: summary, advice: adviceLines.join("\n") };
}

// ──────────────────────────────────────────────────
// Test-specific advice based on which values are abnormal
// ──────────────────────────────────────────────────
function getTestSpecificAdvice(lab: LabValue, lang: string): string {
    const name = lab.name.toLowerCase();

    if (lang === "hi") {
        if (name.includes("hemoglobin") || name.includes("hb")) {
            return lab.flag === "low"
                ? `• **${lab.name} कम:** यह एनीमिया (खून की कमी) का संकेत हो सकता है। आयरन युक्त भोजन (पालक, अंडे, दालें) खाएं। डॉक्टर आयरन सप्लीमेंट दे सकते हैं।`
                : `• **${lab.name} अधिक:** यह शरीर में पानी की कमी या अन्य कारणों से हो सकता है। पर्याप्त पानी पिएं।`;
        }
        if (name.includes("wbc") || name.includes("leucocyte")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** शरीर में संक्रमण या सूजन हो सकती है। बुखार/खांसी हो तो डॉक्टर से मिलें।`
                : `• **${lab.name} कम:** रोग प्रतिरोधक क्षमता कम हो सकती है। संक्रमण से बचें, हाथ धोएं।`;
        }
        if (name.includes("platelet")) {
            return lab.flag === "low"
                ? `• **${lab.name} कम:** रक्तस्राव का खतरा बढ़ सकता है। डेंगू/मलेरिया टेस्ट भी कराएं। तुरंत डॉक्टर से मिलें।`
                : `• **${lab.name} अधिक:** रक्त गाढ़ा हो सकता है। डॉक्टर से जांच कराएं।`;
        }
        if (name.includes("glucose") || name.includes("sugar") || name.includes("hba1c")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** डायबिटीज (मधुमेह) का संकेत। मीठा और कार्ब कम करें। डॉक्टर से दवाई लें।`
                : `• **${lab.name} कम:** हाइपोग्लाइसीमिया हो सकता है। कुछ मीठा खाएं और डॉक्टर से मिलें।`;
        }
        if (name.includes("cholesterol") || name.includes("ldl") || name.includes("triglyceride")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** हृदय रोग का खतरा बढ़ सकता है। तैलीय भोजन कम करें, व्यायाम करें।`
                : `• **${lab.name} (${lab.flag}):** डॉक्टर से सलाह लें।`;
        }
        if (name.includes("creatinine") || name.includes("urea")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** किडनी की कार्यप्रणाली प्रभावित हो सकती है। पानी अधिक पिएं, तुरंत डॉक्टर से मिलें।`
                : `• **${lab.name} (${lab.flag}):** डॉक्टर से सलाह लें।`;
        }
        if (name.includes("bilirubin")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** लिवर (यकृत) में समस्या हो सकती है। पीलिया के लक्षण हों तो तुरंत डॉक्टर से मिलें।`
                : `• **${lab.name} (${lab.flag}):** डॉक्टर से सलाह लें।`;
        }
        if (name.includes("sgot") || name.includes("sgpt") || name.includes("alt") || name.includes("ast")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** लिवर पर कुछ दबाव है। शराब और तैलीय भोजन से बचें। लिवर की पूरी जांच कराएं।`
                : `• **${lab.name} (${lab.flag}):** डॉक्टर से सलाह लें।`;
        }
        if (name.includes("tsh")) {
            return lab.flag === "high"
                ? `• **${lab.name} अधिक:** हाइपोथायरॉइड (थायराइड कम) हो सकता है। थकान, वजन बढ़ना हो तो डॉक्टर से मिलें।`
                : `• **${lab.name} कम:** हाइपरथायरॉइड हो सकता है। वजन कम होना, घबराहट हो तो डॉक्टर से मिलें।`;
        }
        if (name.includes("vitamin d")) {
            return lab.flag === "low"
                ? `• **${lab.name} कम:** भारत में बहुत आम है। डॉक्टर विटामिन D सप्लीमेंट दे सकते हैं। धूप में 15-20 मिनट बिताएं।`
                : `• **${lab.name} (${lab.flag}):** डॉक्टर से सलाह लें।`;
        }
        if (name.includes("vitamin b12")) {
            return lab.flag === "low"
                ? `• **${lab.name} कम:** शाकाहारियों में आम है। B12 सप्लीमेंट या इंजेक्शन की जरूरत हो सकती है।`
                : `• **${lab.name} (${lab.flag}):** डॉक्टर से सलाह लें।`;
        }
        return `• **${lab.name} ${lab.flag === "high" ? "अधिक" : "कम"}:** डॉक्टर से विस्तृत जानकारी लें।`;
    }

    // English
    if (name.includes("hemoglobin") || name.includes("hb")) {
        return lab.flag === "low"
            ? `• **${lab.name} (Low):** May indicate anemia. Increase iron-rich foods (spinach, eggs, lentils). Your doctor may prescribe iron supplements.`
            : `• **${lab.name} (High):** Could indicate dehydration or other conditions. Ensure adequate hydration.`;
    }
    if (name.includes("wbc") || name.includes("leucocyte")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** May indicate infection or inflammation in the body. If you have fever or cough, see a doctor promptly.`
            : `• **${lab.name} (Low):** Could mean weakened immunity. Practice good hygiene, wash hands frequently, avoid sick contacts.`;
    }
    if (name.includes("platelet")) {
        return lab.flag === "low"
            ? `• **${lab.name} (Low):** Increased bleeding risk. Get tested for dengue/malaria. See a doctor immediately.`
            : `• **${lab.name} (High):** Blood may be thicker than normal. Consult doctor for evaluation.`;
    }
    if (name.includes("glucose") || name.includes("sugar") || name.includes("hba1c")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** May indicate diabetes or pre-diabetes. Reduce sugar and carb intake. Consult doctor for medication.`
            : `• **${lab.name} (Low):** May indicate hypoglycemia. Eat something sweet and see your doctor.`;
    }
    if (name.includes("cholesterol") || name.includes("ldl") || name.includes("triglyceride")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** Increased cardiovascular risk. Reduce oily/fried foods, exercise regularly. Doctor may prescribe statins.`
            : `• **${lab.name} (${lab.flag}):** Consult your doctor.`;
    }
    if (name.includes("creatinine") || name.includes("urea")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** May indicate kidney function issues. Drink plenty of water, consult a nephrologist.`
            : `• **${lab.name} (${lab.flag}):** Consult your doctor.`;
    }
    if (name.includes("bilirubin")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** May indicate liver issues. Watch for jaundice symptoms (yellow skin/eyes). See doctor immediately.`
            : `• **${lab.name} (${lab.flag}):** Consult your doctor.`;
    }
    if (name.includes("sgot") || name.includes("sgpt") || name.includes("alt") || name.includes("ast")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** Liver may be under stress. Avoid alcohol and fatty foods. Get a complete liver evaluation.`
            : `• **${lab.name} (${lab.flag}):** Consult your doctor.`;
    }
    if (name.includes("tsh")) {
        return lab.flag === "high"
            ? `• **${lab.name} (High):** May indicate hypothyroidism. Symptoms: fatigue, weight gain. Consult an endocrinologist.`
            : `• **${lab.name} (Low):** May indicate hyperthyroidism. Symptoms: weight loss, anxiety. Consult an endocrinologist.`;
    }
    if (name.includes("vitamin d")) {
        return lab.flag === "low"
            ? `• **${lab.name} (Low):** Very common in India. Your doctor may prescribe Vitamin D supplements. Get 15-20 min of sunlight daily.`
            : `• **${lab.name} (${lab.flag}):** Consult your doctor.`;
    }
    if (name.includes("vitamin b12")) {
        return lab.flag === "low"
            ? `• **${lab.name} (Low):** Common in vegetarians. B12 supplements or injections may be needed.`
            : `• **${lab.name} (${lab.flag}):** Consult your doctor.`;
    }
    return `• **${lab.name} (${lab.flag === "high" ? "High" : "Low"}):** Consult your doctor for detailed guidance.`;
}

// ──────────────────────────────────────────────────
// Main API Handler
// ──────────────────────────────────────────────────
export async function POST(request: NextRequest) {
    try {
        // Rate limiting
        const ip = request.headers.get("x-forwarded-for") || "unknown";
        if (!checkRateLimit(ip)) {
            return NextResponse.json(
                { error: "Rate limit exceeded. Please wait 1 minute." },
                { status: 429 }
            );
        }

        let reportText = "";
        let textPlain = "";
        let tables: TableData[] = [];
        let language = "en";

        // Check content type — FormData (PDF upload) vs JSON (paste)
        const contentType = request.headers.get("content-type") || "";

        if (contentType.includes("multipart/form-data")) {
            // PDF file upload
            const formData = await request.formData();
            const file = formData.get("file") as File | null;
            language = (formData.get("language") as string) || "en";

            if (!file) {
                return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
            }

            const buffer = Buffer.from(await file.arrayBuffer());

            if (file.name.endsWith(".pdf")) {
                const extractionResult = await extractTextFromPDF(buffer);
                reportText = extractionResult.text;
                textPlain = extractionResult.textPlain;
                tables = extractionResult.tables;

                if (!reportText || reportText.trim().length < 10) {
                    return NextResponse.json(
                        {
                            error: language === "hi"
                                ? "PDF से टेक्स्ट नहीं निकाला जा सका। यह एक स्कैन की गई छवि हो सकती है। कृपया रिपोर्ट टेक्स्ट को मैन्युअल रूप से पेस्ट करें।"
                                : "Could not extract text from PDF. It may be a scanned image. Please paste the report text manually.",
                        },
                        { status: 400 }
                    );
                }
            } else {
                // TXT file
                reportText = buffer.toString("utf-8");
            }
        } else {
            // JSON body (pasted text)
            const body = await request.json();
            reportText = body.report || "";
            language = body.language || "en";
        }

        if (!reportText || reportText.trim().length < 10) {
            return NextResponse.json({ error: "Report text is too short or empty" }, { status: 400 });
        }

        // Try to detect if this is a known demo report
        const reportLower = reportText.toLowerCase();
        if (reportLower.includes("demo patient") && reportLower.includes("complete blood count")) {
            const result = language === "hi" ? DEMO_CBC_RESULT_HI : DEMO_CBC_RESULT;
            const storedResult = { ...result, id: uuidv4(), timestamp: new Date().toISOString() };
            storeResult(storedResult);
            return NextResponse.json(storedResult);
        }
        if (reportLower.includes("demo patient") && reportLower.includes("liver function")) {
            const storedResult = { ...DEMO_LFT_RESULT, id: uuidv4(), timestamp: new Date().toISOString() };
            storeResult(storedResult);
            return NextResponse.json(storedResult);
        }

        // Parse lab values from tables and text (Smart Parsing)
        const labValues = parseLabData(reportText, tables, textPlain || undefined);

        // Extract patient details
        const lines = reportText.split("\n");
        const patientDetails = extractPatientDetails(lines);

        // MedGemma AI Summary — call for both English and Hindi in parallel
        let explanationEn = "";
        let explanationHi = "";
        let adviceEn = "";
        let adviceHi = "";

        if (labValues.length > 0) {
            const [resultEn, resultHi] = await Promise.all([
                callMedGemma(labValues, "en"),
                callMedGemma(labValues, "hi"),
            ]);

            if (resultEn) {
                explanationEn = resultEn.explanation;
                adviceEn = resultEn.advice;
            }
            if (resultHi) {
                explanationHi = resultHi.explanation;
                adviceHi = resultHi.advice;
            }
        }

        // Fallback to smart summary if MedGemma fails
        if (!explanationEn) {
            const fb = generateSmartExplanation(labValues, "en");
            explanationEn = fb.explanation;
            adviceEn = fb.advice;
        }
        if (!explanationHi) {
            const fb = generateSmartExplanation(labValues, "hi");
            explanationHi = fb.explanation;
            adviceHi = fb.advice;
        }

        const explanation = language === "hi" && explanationHi ? explanationHi : explanationEn;
        const advice = language === "hi" && adviceHi ? adviceHi : adviceEn;

        const abnormalCount = labValues.filter((v) => v.flag !== "normal").length;
        const riskScore = labValues.length > 0
            ? Math.min(100, Math.round((abnormalCount / labValues.length) * 100 * 1.5))
            : 0;

        const flags = labValues
            .filter((v) => v.flag !== "normal")
            .map((v) => ({
                status: v.flag,
                test: v.name,
                message: `${v.name} is ${v.flag === "high" ? "above" : "below"} normal range (${v.normalMin}–${v.normalMax} ${v.unit})`,
                messageHi: `${v.name} सामान्य सीमा (${v.normalMin}–${v.normalMax} ${v.unit}) से ${v.flag === "high" ? "अधिक" : "कम"} है`,
            }));

        // Detect report type
        let reportType = "Lab Report";
        if (reportLower.includes("cbc") || reportLower.includes("complete blood count") || reportLower.includes("hemoglobin")) {
            reportType = "Complete Blood Count (CBC)";
        } else if (reportLower.includes("lipid") || reportLower.includes("cholesterol")) {
            reportType = "Lipid Profile";
        } else if (reportLower.includes("liver") || reportLower.includes("bilirubin")) {
            reportType = "Liver Function Test (LFT)";
        } else if (reportLower.includes("thyroid") || reportLower.includes("tsh")) {
            reportType = "Thyroid Function Test (TFT)";
        } else if (reportLower.includes("sugar") || reportLower.includes("glucose") || reportLower.includes("hba1c")) {
            reportType = "Diabetes Screening";
        } else if (reportLower.includes("kidney") || reportLower.includes("creatinine") || reportLower.includes("urea")) {
            reportType = "Kidney Function Test (KFT)";
        }

        const result: AnalysisResult = {
            id: crypto.randomUUID(),
            timestamp: new Date().toISOString(),
            language: language as Language,
            reportType,
            explanation,
            explanationHi: explanationHi || undefined,
            labValues,
            flags,
            advice,
            adviceHi: adviceHi || undefined,
            riskScore,
            patientDetails,
        };

        storeResult(result);
        console.log(`[Analysis] ✓ Complete: ${labValues.length} lab values, risk score ${riskScore}%`);

        return NextResponse.json(result);
    } catch (error: any) {
        console.error("Analysis error:", error);
        return NextResponse.json(
            { error: `Analysis failed: ${error?.message || "Unknown error"}`, stack: error?.stack?.substring(0, 500) },
            { status: 500 }
        );
    }
}

function extractPatientDetails(lines: string[]): { name?: string; age?: string; gender?: string; date?: string; } {
    const details: { name?: string; age?: string; gender?: string; date?: string; } = {};

    for (const line of lines) {
        const lower = line.toLowerCase();

        // Name: Stop capturing at double space or common keywords to avoid merging columns
        if (!details.name && (lower.includes("name") || lower.includes("patient"))) {
            const match = line.match(/(?:Name|Patient(?:\s+Name)?)\s*[:]\s*([a-zA-Z\s.]+?)(?=\s{2,}|\s(?:Lab|Ref|Sample|Age|Sex|Id|Client)|$)/i);
            if (match && match[1].trim().length > 2) {
                details.name = match[1].trim();
            }
        }

        // Combined Sex/Age (e.g., "Sex/Age : Male / 41 Y")
        if ((!details.age || !details.gender) && (lower.includes("sex/age") || lower.includes("age/sex"))) {
            const match = line.match(/(?:Sex\/Age|Age\/Sex)\s*[:]\s*([a-zA-Z]+)\s*[\/]\s*(\d+)/i);
            if (match) {
                const g = match[1].toUpperCase();
                details.gender = g.startsWith("M") ? "Male" : "Female";
                details.age = match[2];
            } else {
                // Try reverse order (Age / Sex)
                const matchRev = line.match(/(?:Sex\/Age|Age\/Sex)\s*[:]\s*(\d+)\s*[\/]\s*([a-zA-Z]+)/i);
                if (matchRev) {
                    details.age = matchRev[1];
                    const g = matchRev[2].toUpperCase();
                    details.gender = g.startsWith("M") ? "Male" : "Female";
                }
            }
        }

        // Standalone Age
        if (!details.age && (lower.includes("age") || lower.includes("y/o"))) {
            const match = line.match(/(?:Age|Y\/O)\s*[:]\s*(\d+)/i);
            if (match) {
                details.age = match[1];
            }
        }

        // Standalone Gender/Sex
        if (!details.gender && (lower.includes("sex") || lower.includes("gender"))) {
            const match = line.match(/(?:Sex|Gender)\s*[:]\s*(Male|Female|M|F)/i);
            if (match) {
                const g = match[1].toUpperCase();
                details.gender = g.startsWith("M") ? "Male" : "Female";
            }
        }

        // Date (Report Date, Registration Date, or just Date)
        if (!details.date && (lower.includes("date") || lower.includes("registration") || lower.includes("collected"))) {
            // Match DD/MM/YYYY, DD-Mon-YYYY, etc.
            const match = line.match(/(\d{1,2}[\/-](?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|\d{1,2})[\/-]\d{2,4})/i);
            if (match) {
                details.date = match[1];
            }
        }
    }

    return details;
}
