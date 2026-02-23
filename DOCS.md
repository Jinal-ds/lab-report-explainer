# MedGemma Lab Explainer — Detailed Project Documentation

> **Author's Reference Document**
> Last Updated: February 22, 2026

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture & Workflow](#2-architecture--workflow)
3. [Complete File Reference](#3-complete-file-reference)
4. [Data Flow (Step-by-Step)](#4-data-flow-step-by-step)
5. [Key Algorithms](#5-key-algorithms)
6. [API Reference](#6-api-reference)
7. [Environment Variables](#7-environment-variables)
8. [Tech Stack](#8-tech-stack)

---

## 1. Project Overview

**MedGemma Lab Explainer** is a Next.js web application that analyzes medical lab reports (CBC, LFT, Lipid Panel, Thyroid, etc.) and explains the results in simple English or Hindi. Users upload a PDF/TXT file or paste report text, and the app:

1. Extracts text and tables from PDFs using `pdfplumber` (Python)
2. Parses lab values using regex-based parsers + a knowledge base of 75+ tests
3. Calls Google Gemini AI for a plain-language summary and advice
4. Displays results with visual charts, flags, and a medical glossary

---

## 2. Architecture & Workflow

### High-Level Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                         BROWSER (React)                          │
│                                                                  │
│  ┌──────────┐    ┌─────────────┐    ┌──────────────────────┐     │
│  │ Homepage  │───▶│  Upload PDF │───▶│   Results Page        │    │
│  │ page.tsx  │    │  or Text    │    │   results/[id]/       │    │
│  └──────────┘    └──────┬──────┘    │   page.tsx             │    │
│                         │           │                        │    │
│              POST /api/analyze-report│  • Lab Values Table   │    │
│                         │           │  • Charts & Gauge      │    │
│                         ▼           │  • Flags (HIGH/LOW)    │    │
│  ┌──────────────────────────────────┤  • AI Summary          │    │
│  │       sessionStorage             │  • Advice (bullets)    │    │
│  │       (client backup)            │  • Medical Glossary    │    │
│  └──────────────────────────────────┤  • Share Buttons       │    │
│                                     └──────────────────────┘     │
└──────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────────┐
│                    SERVER (Next.js API Routes)                    │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │          /api/analyze-report/route.ts                    │     │
│  │                                                         │     │
│  │  1. extractTextFromPDF() ──▶ spawns pdf_extractor.py    │     │
│  │     Returns: { text, textPlain, tables }                │     │
│  │                                                         │     │
│  │  2. parseLabData()                                      │     │
│  │     ├── parseLabTables()  (structured table rows)       │     │
│  │     ├── parseLabText()    (layout-preserved text)       │     │
│  │     └── parseLabText()    (plain text, 2nd pass)        │     │
│  │     Uses: knownTests from lab-knowledge.ts              │     │
│  │                                                         │     │
│  │  3. callMedGemma() ──▶ Google Gemini 2.5 Flash API     │     │
│  │     Returns: { explanation, advice }                    │     │
│  │     Fallback: generateSmartExplanation() (offline)      │     │
│  │                                                         │     │
│  │  4. Build AnalysisResult, store in memory, return JSON  │     │
│  └─────────────────────────────────────────────────────────┘     │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │          /api/define-term/route.ts                       │     │
│  │  1. Fuzzy match in MEDICAL_DICTIONARY (200+ terms)      │     │
│  │  2. Fallback: Gemini API for unknown terms              │     │
│  └─────────────────────────────────────────────────────────┘     │
│                                                                  │
│  ┌─────────────────────────────────────────────────────────┐     │
│  │          /api/results/[id]/route.ts                      │     │
│  │  GET — Retrieve stored result by ID from in-memory map  │     │
│  └─────────────────────────────────────────────────────────┘     │
└──────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌──────────────────────────────────────────────────────────────────┐
│                    PYTHON (pdf_extractor.py)                      │
│                                                                  │
│  • Uses pdfplumber library                                       │
│  • Extracts text in TWO modes:                                   │
│    - layout=True  → preserves column alignment (for tables)      │
│    - layout=False → clean line-by-line text (for regex parsing)  │
│  • Extracts structured tables from each page                     │
│  • Returns JSON to stdout: { text, text_plain, tables, pages }  │
└──────────────────────────────────────────────────────────────────┘
```

### Request Lifecycle

```
User uploads PDF
       │
       ▼
Homepage (page.tsx) sends FormData to /api/analyze-report
       │
       ▼
route.ts saves PDF to temp file, spawns pdf_extractor.py
       │
       ▼
pdfplumber extracts text (2 modes) + tables → JSON → stdout
       │
       ▼
route.ts parses lab values (3-pass: tables → layout text → plain text)
       │
       ▼
route.ts calls Gemini API with lab data → gets summary + advice
       │
       ▼
route.ts builds AnalysisResult, assigns UUID, stores in memory
       │
       ▼
Returns JSON → Homepage saves to sessionStorage, redirects to /results/{id}
       │
       ▼
Results page loads from sessionStorage (or API fallback), renders everything
```

---

## 3. Complete File Reference

### Root Directory

| File | Purpose |
|------|---------|
| `package.json` | Node.js dependencies and scripts. Key deps: `next`, `react`, `recharts`, `framer-motion`, `uuid`, `pdfplumber` (Python) |
| `package-lock.json` | Locked dependency versions |
| `tsconfig.json` | TypeScript configuration. Uses `@/` path aliases pointing to `./src/` |
| `next.config.mjs` | Next.js config. Sets `serverExternalPackages: ["child_process"]` so Node APIs work in API routes |
| `tailwind.config.ts` | Tailwind CSS configuration with custom colors, animations, and theme extensions |
| `postcss.config.mjs` | PostCSS config (required by Tailwind) |
| `.eslintrc.json` | ESLint configuration extending `next/core-web-vitals` |
| `components.json` | shadcn/ui configuration — defines component paths, style, and aliases |
| `.env.local` | **YOUR SECRET KEYS** — `GEMINI_API_KEY`, `HF_TOKEN`. NEVER commit this file |
| `.env.example` | Template for `.env.local` with placeholder values (safe to commit) |
| `.gitignore` | Git ignore rules for `node_modules`, `.next`, `.env.local`, `.venv`, PDFs, etc. |
| `README.md` | GitHub-facing README with setup instructions |

### Python Scripts (Root)

| File | Purpose |
|------|---------|
| `pdf_extractor.py` | **CORE** — Called by the Node.js API via `child_process.spawn`. Uses `pdfplumber` to extract text (two modes) and tables from uploaded PDFs. Returns JSON to stdout. |
| `medgemma_server.py` | **OPTIONAL** — Standalone Flask server that runs the MedGemma 4B model locally on your GPU/CPU. Alternative to using the Gemini API. Not used in production. |
| `medgemma_definition.py` | **OPTIONAL** — CLI script for local medical term definitions using MedGemma 4B. Called via `child_process.spawn`. Not used in production (app uses Gemini API instead). |

---

### `src/app/` — Pages & Layouts

| File | Purpose |
|------|---------|
| `layout.tsx` | **Root layout** — Wraps every page. Sets up HTML metadata (title, description, Open Graph tags), loads the Geist font, includes `<Navbar>` and `<Footer>` components, applies dark mode class. |
| `globals.css` | **Global styles** — Tailwind directives (`@tailwind base/components/utilities`), CSS custom properties for light/dark themes (colors, radii, borders), smooth scrolling, custom scrollbar styles. |
| `page.tsx` | **Homepage** — The main landing page. Contains the hero section with headline, feature badges, language toggle, upload card (`<ReportUploader>`), sample report buttons, and the analyze button. Handles form submission: sends FormData (PDF) or JSON (text) to `/api/analyze-report`, saves the result to `sessionStorage`, then redirects to `/results/{id}`. |
| `demo/page.tsx` | **Demo page** — Pre-loaded sample reports (CBC and LFT) for users to try without uploading. Similar flow to homepage but auto-loads demo data. |
| `results/[id]/page.tsx` | **Results page** — Dynamic route that displays analysis results. Loads from `sessionStorage` first (instant), falls back to API fetch. Shows: header with report type and language toggle, patient details card, flags summary (HIGH/LOW badges), charts accordion (bar chart + risk gauge), lab values table, AI summary card, advice card (bullet points), share buttons, raw JSON accordion. |
| `favicon.ico` | Browser tab icon |
| `fonts/` | Geist and Geist Mono font files (WOFF2 format) |

---

### `src/app/api/` — API Routes (Server-Side)

#### `analyze-report/route.ts` — **THE MAIN ENGINE** (1062 lines)

This is the most important file. It contains the entire analysis pipeline:

| Function | Lines | What It Does |
|----------|-------|-------------|
| `checkRateLimit(ip)` | 13-23 | Rate limiter: max 3 requests/minute per IP address. Uses an in-memory Map with TTL. |
| `extractTextFromPDF(buffer)` | 33-126 | Saves the uploaded buffer to a temp file, spawns `python pdf_extractor.py <path>`, captures stdout, parses JSON output. Returns `{ text, textPlain, tables }`. Has a 30-second timeout. |
| `parseLabData(text, tables, textPlain?)` | 131-156 | **Orchestrator** — Runs the 3-pass parsing pipeline: (1) tables, (2) layout text, (3) plain text. Logs how many values each pass found. Returns `LabValue[]`. |
| `parseLabTables(tables, labValues, matched)` | 158-265 | Parses structured table rows. For each row: column 0 = test name, remaining columns scanned for numeric values, units, and ranges. Handles comma-formatted numbers ("4,500"), values with units in same cell ("12.5 g/dL"), pure unit cells. Has an extensive blocklist to filter header rows, trimester labels, specimen info, etc. Maps to `knownTests` for better range/unit data. |
| `parseLabText(text, labValues, matched)` | 267-348 | Parses free text line by line. For each line, checks against all known tests (by name and aliases). If matched: (1) tries to find `value + unit` combo, (2) removes dates/times/ranges, extracts remaining numbers. Falls through to `parseGenericTest()` for unrecognized lines. |
| `addLabValue(...)` | 350-379 | Deduplication guard + flag calculator. Checks case-insensitive duplicates, calculates `normal`/`high`/`low` flag based on range, pushes to results array. |
| `parseGenericTest(line, labValues, matched)` | 381-469 | Last-resort parser for unknown tests. Looks for `number + medical unit` patterns (g/dL, mg/dL, U/L, etc.). Extracts name from text left of the value. Has heavy blocklist filtering (trimester, specimen, methodology, etc.) and sentence heuristics to avoid parsing prose. |
| `parseRange(text)` | 471-501 | Extracts normal ranges from strings. Supports: "13.5 - 17.5", "13.5–17.5" (en/em dash), "13.5 to 17.5", "< 150", "Upto 150", "> 40". |
| `callMedGemma(labValues, language)` | 510-623 | Calls the Google Gemini 2.5 Flash API with a medical system prompt. Sends lab data as structured text. Requests both English AND Hindi responses in parallel for bilingual support. Has a 30-second timeout. Returns `{ explanation, advice }`. |
| `generateSmartExplanation(labValues, lang)` | 625-694 | **Offline fallback** — If Gemini API fails or key isn't configured, generates a rule-based summary. Groups abnormal values, creates sentences like "Your hemoglobin is low at 10.5 g/dL (normal: 13-17)". |
| `getTestSpecificAdvice(lab, lang)` | 696-818 | Generates per-test dietary/lifestyle advice based on which values are abnormal. E.g., low hemoglobin → "Eat iron-rich foods". Supports both English and Hindi. |
| `POST(request)` | 820-999 | **Main handler** — Handles both FormData (PDF upload) and JSON (pasted text). Orchestrates the full pipeline: extract → parse → AI summarize → build result → store → return. Also handles demo report shortcuts. |
| `extractPatientDetails(lines)` | 1001-1061 | Regex-based extraction of patient name, age, gender, and report date from the text. |

#### `define-term/route.ts` — Medical Term Definitions

| Function | What It Does |
|----------|-------------|
| `findDictionaryMatch(term)` | 3-step fuzzy matching: (1) exact case-insensitive match, (2) substring match (longest key wins), (3) spelling normalization ("haemoglobin" → "hemoglobin"). Searches the 200+ term `MEDICAL_DICTIONARY`. |
| `POST(req)` | Main handler. First tries dictionary lookup (instant, no API call). If no match, falls back to Gemini API for real-time definition. |
| `callGeminiDefine(term, language, apiKey)` | Calls Gemini 2.5 Flash with a glossary-assistant prompt. Returns `{ simple_explanation, emoji }`. |
| `fallbackDefinition(term, language)` | Generic fallback if everything fails. Returns "X is a medical lab test. Consult your doctor." |

#### `results/[id]/route.ts` — Result Retrieval

Simple GET endpoint that retrieves a stored analysis result by ID from the in-memory store.

---

### `src/components/` — React Components

#### Custom Components

| Component | File | Purpose |
|-----------|------|---------|
| `ReportUploader` | `report-uploader.tsx` | Drag-and-drop file upload zone + text paste tab. Handles PDF/TXT files up to 10MB. Shows file preview, validates input, calls `onReportReady` callback. |
| `LabTable` | `lab-table.tsx` | Renders all extracted lab values in a styled table. Columns: Test, Value, Unit, Normal Range, Status (color-coded badge). Sorts abnormal values first. |
| `LabChart` | `lab-chart.tsx` | Bar chart visualization of lab values using the `recharts` library. Bars are color-coded: green (normal), red (high), orange (low). Shows normal range overlay. |
| `RiskGauge` | `risk-gauge.tsx` | Semi-circular gauge that displays the overall health risk score (0-100). Uses SVG with gradient colors (green → yellow → red). |
| `Navbar` | `navbar.tsx` | Top navigation bar with logo, navigation links (Home, Live Demo, Try Now), mobile hamburger menu, and smooth scroll behavior. |
| `Footer` | `footer.tsx` | Site footer with links, tech stack credits, and copyright. |
| `LanguageToggle` | `language-toggle.tsx` | Toggle button between English (🇺🇸) and Hindi (🇮🇳). Used on homepage and results page. |
| `ShareButtons` | `share-buttons.tsx` | Buttons to share results via WhatsApp, copy link, or download as image. |
| `AnalysisLoading` | `analysis-loading.tsx` | Loading animation shown while the API is processing. Displays animated icons and a progress message. |
| `MedicalTermGlossary` | `medical-term-glossary.tsx` | Clickable medical term popup. When user clicks a highlighted term, it calls `/api/define-term` and shows the definition in a tooltip/popover. |

#### shadcn/ui Components (`src/components/ui/`)

These are pre-built, customizable UI primitives from [shadcn/ui](https://ui.shadcn.com/):

| Component | Purpose |
|-----------|---------|
| `accordion.tsx` | Collapsible content sections (used for Charts, Raw JSON) |
| `badge.tsx` | Small colored labels (Normal, HIGH, LOW, report type) |
| `button.tsx` | Styled buttons with variants (default, outline, ghost) |
| `card.tsx` | Card container with header/content/footer sections |
| `progress.tsx` | Progress bar component |
| `skeleton.tsx` | Loading placeholder animation |
| `toast.tsx` | Toast notification popups |
| `toaster.tsx` | Toast notification container/manager |

---

### `src/lib/` — Utility Modules

| File | Purpose |
|------|---------|
| `types.ts` | **TypeScript type definitions** — `Language` ("en" \| "hi"), `FlagStatus` ("normal" \| "high" \| "low" \| "critical"), `LabValue` interface (name, value, unit, normalMin, normalMax, flag), `AnalysisResult` interface (the complete result object with all fields). |
| `lab-knowledge.ts` | **Lab test knowledge base** — `knownTests` object mapping 75+ test names to their configuration: unit, normalMin, normalMax, and aliases. Example: `hemoglobin: { unit: "g/dL", normalMin: 13.0, normalMax: 17.0, aliases: ["hb", "hgb", "haemoglobin"] }`. This is what the parser uses to recognize and interpret test results. |
| `medical-dictionary.ts` | **Medical term glossary** — `MEDICAL_DICTIONARY` object with 200+ medical terms, each having English and Hindi definitions with emojis. Used by the `/api/define-term` endpoint for instant (no-API) term lookups. |
| `demo-data.ts` | **Sample reports** — Contains pre-built sample CBC and LFT report text and their corresponding `AnalysisResult` objects. Used by the demo page and the "Try Sample" buttons on the homepage. Also includes sample results in Hindi. |
| `store.ts` | **In-memory result store** — Uses `globalThis` to survive Next.js hot module reloads. Stores `AnalysisResult` objects in a `Map<string, { data, expires }>` with a 30-minute TTL. Functions: `storeResult()`, `getResult(id)`, `deleteResult(id)`, `cleanup()`. |
| `utils.ts` | **Utility functions** — Currently just exports `cn()` (classname merger using `clsx` + `tailwind-merge`) for conditional Tailwind class composition. |

### `src/hooks/` — Custom React Hooks

| File | Purpose |
|------|---------|
| `use-toast.ts` | Custom hook for managing toast notifications. Provides `toast()` function and toast state management (add, update, dismiss, remove). |

---

## 4. Data Flow (Step-by-Step)

### Step 1: User Uploads PDF

```
Homepage (page.tsx)
  └── <ReportUploader> captures file via drag-drop or file picker
  └── handleReportReady(text, file) stores the file in React state
  └── User clicks "Analyze Report"
  └── handleAnalyze() sends POST /api/analyze-report with FormData
```

### Step 2: Server Extracts Text

```
route.ts POST handler
  └── Reads File from FormData
  └── Saves buffer to temp file: /tmp/lab_report_{uuid}.pdf
  └── Spawns: python pdf_extractor.py /tmp/lab_report_{uuid}.pdf
      │
      └── pdf_extractor.py (Python)
          ├── Opens PDF with pdfplumber
          ├── For each page:
          │   ├── extract_text(layout=True)  → preserves columns
          │   ├── extract_text(layout=False) → clean lines
          │   └── extract_tables()           → structured 2D arrays
          └── Prints JSON to stdout:
              {
                "text": "layout-preserved full text...",
                "text_plain": "clean line-by-line text...",
                "tables": [{ page: 1, data: [["Hb", "12.6", "13-17", "g/dL"], ...] }],
                "pages": 8
              }
```

### Step 3: Server Parses Lab Values

```
parseLabData(text, tables, textPlain)
  │
  ├── Pass 1: parseLabTables(tables)
  │   └── For each table row:
  │       ├── Column 0 = test name (skip headers, trimester labels, etc.)
  │       ├── Scan remaining columns for numeric value, unit, range
  │       ├── Map to knownTests for better names/ranges
  │       └── addLabValue() → deduplicate, calculate flag, push to array
  │
  ├── Pass 2: parseLabText(layout text)
  │   └── For each line:
  │       ├── Check against all knownTests names + aliases
  │       ├── If match: extract number (after removing dates/ranges)
  │       └── If no match: parseGenericTest() tries unit-based extraction
  │
  └── Pass 3: parseLabText(plain text)
      └── Same logic, different text format → catches what layout mode missed
```

### Step 4: AI Generates Summary

```
callMedGemma(labValues, language)
  │
  ├── Builds prompt with lab data and system instruction
  ├── Calls Gemini 2.5 Flash API (BOTH English and Hindi in parallel)
  ├── Parses JSON response: { explanation, advice }
  │
  └── If API fails → generateSmartExplanation()
      ├── Groups abnormal values by category
      ├── Builds rule-based sentences
      └── Adds per-test advice via getTestSpecificAdvice()
```

### Step 5: Result Stored & Returned

```
Build AnalysisResult:
  ├── id: UUID
  ├── labValues: parsed lab values array
  ├── flags: filtered array of abnormal values with messages
  ├── explanation / explanationHi: AI summary in both languages
  ├── advice / adviceHi: AI advice in both languages
  ├── riskScore: 0-100 calculated from flags
  ├── patientDetails: { name, age, gender, date }
  └── reportType: detected from text ("CBC", "LFT", etc.)

Store in memory via storeResult() (30-min TTL)
Return JSON to client
```

### Step 6: Client Displays Results

```
Homepage receives JSON
  └── Saves to sessionStorage as backup
  └── Redirects to /results/{id}

Results page (results/[id]/page.tsx)
  ├── Loads from sessionStorage (instant, no network)
  ├── Falls back to GET /api/results/{id}
  └── Renders:
      ├── Header (report type, language toggle)
      ├── Patient Details card
      ├── Flags Summary (HIGH/LOW badges with messages)
      ├── Charts (LabChart bar chart + RiskGauge)
      ├── Lab Values Table (sortable, color-coded)
      ├── AI Summary card
      ├── Advice card (bullet points)
      └── Share buttons + Raw JSON accordion
```

---

## 5. Key Algorithms

### Lab Value Parsing Strategy

The parser uses a **3-pass approach** to maximize extraction:

1. **Tables** (highest confidence) — Structured rows with clear column separation
2. **Layout text** — Column-aligned text where visual position matters
3. **Plain text** — Clean line-by-line text for simple regex matching

Each pass skips values already found (tracked via a `matched` Set) to avoid duplicates.

### Known Test Matching

The `knownTests` dictionary in `lab-knowledge.ts` maps 75+ tests with aliases:

```typescript
hemoglobin: {
  unit: "g/dL",
  normalMin: 13.0,
  normalMax: 17.0,
  aliases: ["hb", "hgb", "haemoglobin"]
}
```

When a test name is found in text, the parser checks *all* known test names and their aliases (case-insensitive substring match). This handles variations like "Haemoglobin (Hb)", "Total WBC Count / TLC", etc.

### Blocklist Filtering

Both table and text parsers use extensive blocklists to avoid extracting non-test data:

- **Header labels**: "test", "result", "unit", "reference", "value", "name"
- **Reference categories**: "trimester", "specimen", "sample type", "method"
- **Report metadata**: "department", "technology", "reported by", "verified by"
- **Section titles**: "ante natal", "complete blood count (cbc)", "profile basic"
- **Prose connectors**: "with", "and", "of", "is", "are", "for", "by"

### Range Parsing

The `parseRange()` function handles many formats:
- `"13.5 - 17.5"` → standard dash
- `"13.5–17.5"` → en/em dash
- `"13.5 to 17.5"` → word "to"
- `"< 150"` or `"Upto 150"` → upper bound only
- `"> 40"` → lower bound only

### Risk Score Calculation

```
riskScore = (number_of_abnormal_flags / total_lab_values) × 100
```

Clamped to 0-100. Used by the RiskGauge component.

---

## 6. API Reference

### POST `/api/analyze-report`

**Input** (one of):
- `FormData` with `file` (PDF/TXT) and `language` ("en"/"hi")
- `JSON` with `report` (text) and `language`

**Output**: `AnalysisResult` JSON object

### POST `/api/define-term`

**Input**: JSON `{ term: "hemoglobin", language: "en" }`

**Output**: `{ simple_explanation: "...", emoji: "🩸" }`

### GET `/api/results/{id}`

**Output**: `AnalysisResult` JSON (from in-memory store)

---

## 7. Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | **Yes** | Google Gemini API key. Get free at [AI Studio](https://aistudio.google.com/app/apikey). Used for AI summaries and term definitions. |
| `HF_TOKEN` | No | HuggingFace token. Only needed if running the optional `medgemma_server.py` locally. |

---

## 8. Tech Stack

| Layer | Technology |
|-------|-----------|
| **Framework** | Next.js 14 (App Router) |
| **Language** | TypeScript |
| **UI** | React 18, Tailwind CSS, shadcn/ui, Framer Motion |
| **Charts** | Recharts |
| **PDF Parsing** | pdfplumber (Python, via child_process) |
| **AI** | Google Gemini 2.5 Flash API |
| **Storage** | In-memory Map (server) + sessionStorage (client) |
| **Deployment** | Vercel / any Node.js host |
