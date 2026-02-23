import Link from "next/link";
import { Badge } from "@/components/ui/badge";

export function Footer() {
    return (
        <footer className="no-print border-t border-border/50 bg-muted/30">
            {/* Sticky disclaimer bar */}
            <div className="bg-amber-50 dark:bg-amber-950/30 border-b border-amber-200 dark:border-amber-800 px-4 py-2.5">
                <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center">
                    <Badge variant="outline" className="flag-high text-xs shrink-0">
                        ⚠️ Disclaimer
                    </Badge>
                    <p className="text-xs text-amber-800 dark:text-amber-200">
                        This tool is <strong>not medical advice</strong>. Always consult a qualified doctor for diagnosis and treatment.
                        Your data is never stored — privacy first.
                    </p>
                </div>
            </div>

            {/* Main footer */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {/* Brand */}
                    <div>
                        <div className="flex items-center gap-2 mb-3">
                            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] flex items-center justify-center">
                                <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-3-3v6m-7.5 3.75A2.25 2.25 0 016.75 21h10.5a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08M15.75 18H8.25m7.5-10.5v-1.5a3.375 3.375 0 00-3.375-3.375h-.75a3.375 3.375 0 00-3.375 3.375V7.5" />
                                </svg>
                            </div>
                            <span className="font-bold bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] bg-clip-text text-transparent">
                                MedGemma Lab Explainer
                            </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Making lab reports understandable for every Indian patient. Powered by Google&apos;s MedGemma AI.
                        </p>
                    </div>

                    {/* Links */}
                    <div>
                        <h4 className="font-semibold text-sm mb-3">Quick Links</h4>
                        <div className="space-y-2">
                            <Link href="/" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Upload Report
                            </Link>
                            <Link href="/demo" className="block text-sm text-muted-foreground hover:text-foreground transition-colors">
                                Live Demo
                            </Link>
                        </div>
                    </div>

                    {/* Info */}
                    <div>
                        <h4 className="font-semibold text-sm mb-3">About</h4>
                        <p className="text-sm text-muted-foreground">
                            Built for the Kaggle MedGemma Impact Challenge. Uses the MedGemma 4B model to explain lab reports in simple English and Hindi.
                        </p>
                        <div className="flex gap-2 mt-3">
                            <Badge variant="secondary" className="text-xs">🔒 Privacy First</Badge>
                            <Badge variant="secondary" className="text-xs">🇮🇳 Made for India</Badge>
                        </div>
                    </div>
                </div>

                <div className="mt-8 pt-4 border-t border-border/50 text-center text-xs text-muted-foreground">
                    © 2026 MedGemma Lab Explainer · Kaggle MedGemma Impact Challenge Submission · No data is stored
                </div>
            </div>
        </footer>
    );
}
