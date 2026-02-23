"use client";

import { useState, useRef, useEffect } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface MedicalTermGlossaryProps {
    term: string;
    language?: string; // "en" or "hi"
}

export function MedicalTermGlossary({ term, language = "en" }: MedicalTermGlossaryProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [definition, setDefinition] = useState<{ simple_explanation: string; emoji: string } | null>(null);
    const [loading, setLoading] = useState(false);
    const popoverRef = useRef<HTMLDivElement>(null);

    // Close on click outside
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    // Reset definition and close popover when language changes
    useEffect(() => {
        setDefinition(null);
        setIsOpen(false);
    }, [language]);

    const handleInteraction = async (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (isOpen) {
            setIsOpen(false);
            return;
        }

        setIsOpen(true);

        if (!definition && !loading) {
            setLoading(true);
            try {
                const res = await fetch("/api/define-term", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ term, language }),
                });
                const data = await res.json();
                if (data.simple_explanation) {
                    setDefinition(data);
                } else {
                    setDefinition({ simple_explanation: "Definition not available.", emoji: "❓" });
                }
            } catch (err) {
                setDefinition({ simple_explanation: "Failed to load definition.", emoji: "⚠️" });
            } finally {
                setLoading(false);
            }
        }
    };

    return (
        <span className="relative inline-block" ref={popoverRef}>
            <span
                onClick={handleInteraction}
                className="cursor-help border-b border-dotted border-primary/50 hover:border-primary hover:text-primary transition-colors inline-flex items-center gap-1"
                title="Click for definition"
            >
                {term}
                <span className="text-[10px] text-muted-foreground opacity-50 select-none">ℹ️</span>
            </span>

            {isOpen && (
                <div className="absolute z-50 left-0 top-full mt-2 w-64 md:w-80">
                    <Card className="shadow-xl bg-popover text-popover-foreground animate-in fade-in zoom-in-95 duration-200">
                        <CardContent className="p-3 text-sm">
                            <div className="flex justify-between items-start mb-2">
                                <h4 className="font-semibold">{term}</h4>
                                <button
                                    onClick={() => setIsOpen(false)}
                                    className="text-muted-foreground hover:text-foreground h-4 w-4 inline-flex items-center justify-center rounded-full"
                                >
                                    ×
                                </button>
                            </div>

                            {loading ? (
                                <div className="flex items-center justify-center py-4 text-muted-foreground gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                    <span>AI Explaining...</span>
                                </div>
                            ) : (
                                <div className="flex gap-3">
                                    <div className="text-2xl pt-0.5 select-none">{definition?.emoji}</div>
                                    <div className="text-muted-foreground leading-relaxed">
                                        {definition?.simple_explanation}
                                    </div>
                                </div>
                            )}

                            <div className="mt-2 text-[10px] text-right text-muted-foreground/60">
                                Powered by MedGemma AI
                            </div>
                        </CardContent>
                    </Card>
                </div>
            )}
        </span>
    );
}
