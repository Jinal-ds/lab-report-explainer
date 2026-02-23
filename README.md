# 🧬 MedGemma Lab Explainer

AI-powered lab report analyzer that explains your blood test results in **simple English** and **Hindi**. Upload a PDF/TXT lab report or paste text — get instant, visual, easy-to-understand explanations.

![Next.js](https://img.shields.io/badge/Next.js-15-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)
![TailwindCSS](https://img.shields.io/badge/Tailwind-3-38bdf8?logo=tailwindcss)
![Gemini](https://img.shields.io/badge/Gemini_AI-2.5_Flash-4285F4?logo=google)

## ✨ Features

- **PDF & Text Upload** — Drag-drop lab reports (PDF/TXT) or paste text directly
- **Smart PDF Parsing** — Extracts lab values from tables and text using `pdfplumber`
- **75+ Lab Tests Recognized** — CBC, LFT, Lipid Panel, Thyroid, Kidney, Liver, and more
- **AI Summary & Advice** — Powered by Google Gemini 2.5 Flash
- **Bilingual** — Full support for English and Hindi (Devanagari)
- **Visual Charts** — Bar charts and risk gauge for quick assessment
- **Abnormal Flags** — Clearly highlights HIGH/LOW values with color-coded badges
- **Medical Term Glossary** — Click any medical term for a simple explanation
- **Privacy First** — No data stored on server; everything processed in-memory
- **Sample Reports** — Try with built-in CBC and LFT demo reports

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- **Python** 3.8+ (for PDF extraction)
- **Google Gemini API Key** ([get one free](https://aistudio.google.com/app/apikey))

### Installation

```bash
# Clone the repo
git clone https://github.com/<your-username>/medgemma-lab-explainer.git
cd medgemma-lab-explainer

# Install Node.js dependencies
npm install

# Install Python dependency (for PDF parsing)
pip install pdfplumber

# Set up environment variables
cp .env.example .env.local
# Edit .env.local and add your GEMINI_API_KEY
```

### Run Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
├── src/
│   ├── app/
│   │   ├── page.tsx                    # Homepage with upload
│   │   ├── results/[id]/page.tsx       # Results page
│   │   ├── demo/page.tsx               # Live demo page
│   │   └── api/
│   │       ├── analyze-report/route.ts # Main analysis API
│   │       └── define-term/route.ts    # Medical term definitions
│   ├── components/                     # React UI components
│   └── lib/
│       ├── lab-knowledge.ts            # 75+ lab test configurations
│       ├── types.ts                    # TypeScript types
│       └── demo-data.ts               # Sample reports
├── pdf_extractor.py                    # PDF text/table extraction
├── medgemma_server.py                  # Optional: local MedGemma model server
├── medgemma_definition.py              # Optional: local term definition script
└── .env.example                        # Environment variable template
```

## 🔧 How It Works

1. **Upload** — User uploads a PDF/TXT lab report or pastes text
2. **Extract** — `pdf_extractor.py` uses `pdfplumber` to extract text and tables from PDFs
3. **Parse** — `route.ts` parses lab values using table analysis, text regex, and a knowledge base of 75+ tests
4. **Analyze** — Google Gemini AI generates a plain-language summary and actionable advice
5. **Display** — Results shown with charts, flags, and bilingual explanations

## 🧪 Supported Lab Tests

CBC, Hemoglobin, WBC, RBC, Platelets, MCV, MCH, MCHC, RDW, Neutrophils, Lymphocytes, Monocytes, Eosinophils, Basophils, ESR, Blood Glucose, HbA1c, Creatinine, BUN, Uric Acid, Total Cholesterol, LDL, HDL, Triglycerides, VLDL, Total Bilirubin, Direct Bilirubin, SGOT/AST, SGPT/ALT, ALP, GGT, Total Protein, Albumin, Globulin, A/G Ratio, Sodium, Potassium, Chloride, Calcium, TSH, T3, T4, Free T3, Free T4, Vitamin D, Vitamin B12, Iron, Ferritin, TIBC, CRP, PSA, eGFR, and many more.

## 🤝 Contributing

Contributions are welcome! Please open an issue or submit a pull request.

## 📄 License

This project is open source and available under the [MIT License](LICENSE).

---

Built with ❤️ using Next.js, TypeScript, and Google Gemini AI
