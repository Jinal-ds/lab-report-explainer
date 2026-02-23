"use client";

import { Language } from "@/lib/types";

interface LanguageToggleProps {
    language: Language;
    onChange: (lang: Language) => void;
}

export function LanguageToggle({ language, onChange }: LanguageToggleProps) {
    return (
        <div className="inline-flex items-center rounded-xl border border-border bg-muted/50 p-1 gap-0.5">
            <button
                onClick={() => onChange("en")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${language === "en"
                        ? "bg-white dark:bg-slate-800 text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
            >
                🇺🇸 English
            </button>
            <button
                onClick={() => onChange("hi")}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${language === "hi"
                        ? "bg-white dark:bg-slate-800 text-foreground shadow-sm font-hindi"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
            >
                🇮🇳 हिन्दी
            </button>
        </div>
    );
}
