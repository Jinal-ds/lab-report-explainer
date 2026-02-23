"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";

export function Navbar() {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const pathname = usePathname();
    const isResultsPage = pathname?.startsWith("/results/");

    return (
        <nav className="sticky top-0 z-50 glass no-print">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    {/* Logo */}
                    <Link href="/" className="flex items-center gap-2.5 group">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] flex items-center justify-center shadow-lg shadow-sky-500/20 group-hover:shadow-sky-500/40 transition-shadow">
                            <svg
                                className="w-5 h-5 text-white"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                                strokeWidth={2}
                            >
                                <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    d="M9 12h6m-3-3v6m-7.5 3.75A2.25 2.25 0 016.75 21h10.5a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08M15.75 18H8.25m7.5-10.5v-1.5a3.375 3.375 0 00-3.375-3.375h-.75a3.375 3.375 0 00-3.375 3.375V7.5"
                                />
                            </svg>
                        </div>
                        <div>
                            <span className="font-bold text-lg bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] bg-clip-text text-transparent">
                                MedGemma
                            </span>
                            <span className="hidden sm:inline text-sm text-muted-foreground ml-1.5">
                                Lab Explainer
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Nav */}
                    <div className="hidden md:flex items-center gap-1">
                        <Link href="/">
                            <Button variant="ghost" size="sm" className="text-sm">
                                Home
                            </Button>
                        </Link>
                        <Link href="/demo">
                            <Button variant="ghost" size="sm" className="text-sm">
                                Live Demo
                            </Button>
                        </Link>
                        {!isResultsPage && (
                            <Link href="/#upload">
                                <Button
                                    size="sm"
                                    className="ml-2 bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] hover:opacity-90 text-white shadow-lg shadow-sky-500/20"
                                >
                                    Try Now →
                                </Button>
                            </Link>
                        )}
                    </div>

                    {/* Mobile menu button */}
                    <button
                        className="md:hidden p-2 rounded-lg hover:bg-muted transition-colors"
                        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                    >
                        <svg
                            className="w-5 h-5"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            {isMobileMenuOpen ? (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            ) : (
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                            )}
                        </svg>
                    </button>
                </div>

                {/* Mobile menu */}
                {isMobileMenuOpen && (
                    <div className="md:hidden py-3 border-t border-border/50 space-y-1">
                        <Link href="/" onClick={() => setIsMobileMenuOpen(false)}>
                            <Button variant="ghost" className="w-full justify-start" size="sm">
                                🏠 Home
                            </Button>
                        </Link>
                        <Link href="/demo" onClick={() => setIsMobileMenuOpen(false)}>
                            <Button variant="ghost" className="w-full justify-start" size="sm">
                                🧪 Live Demo
                            </Button>
                        </Link>
                    </div>
                )}
            </div>
        </nav>
    );
}
