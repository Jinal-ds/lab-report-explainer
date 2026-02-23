"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { LabTable } from "@/components/lab-table";
import { LabChart } from "@/components/lab-chart";
import { RiskGauge } from "@/components/risk-gauge";
import { ShareButtons } from "@/components/share-buttons";
import { AnalysisResult } from "@/lib/types";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ResultsPage() {
    const params = useParams();
    const resultId = params.id as string;
    const [result, setResult] = useState<AnalysisResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [currentLang, setCurrentLang] = useState<"en" | "hi">("en");

    useEffect(() => {
        if (result) {
            setCurrentLang(result.language);
        }
    }, [result]);

    useEffect(() => {
        async function fetchResult() {
            // Retry logic — handles race condition where Next.js is still compiling
            // routes and the in-memory store isn't ready yet
            const maxRetries = 4;
            const retryDelay = 2000; // ms

            for (let attempt = 0; attempt <= maxRetries; attempt++) {
                try {
                    const response = await fetch(`/api/results/${resultId}`);
                    if (response.ok) {
                        const data = await response.json();
                        setResult(data);
                        setLoading(false);
                        return;
                    }

                    // If 404 and still have retries, wait and try again
                    if (response.status === 404 && attempt < maxRetries) {
                        console.log(`[Results] Attempt ${attempt + 1} got 404, retrying in ${retryDelay}ms...`);
                        await new Promise(r => setTimeout(r, retryDelay));
                        continue;
                    }

                    // All retries exhausted — try sessionStorage fallback
                    throw new Error("Result not found on server");
                } catch (err: any) {
                    if (attempt === maxRetries) {
                        // Final fallback: check sessionStorage (saved during upload)
                        try {
                            const cached = sessionStorage.getItem(`lab-result-${resultId}`);
                            if (cached) {
                                console.log("[Results] Loaded from sessionStorage fallback");
                                setResult(JSON.parse(cached));
                                setLoading(false);
                                return;
                            }
                        } catch { }

                        setError(err.message);
                        setLoading(false);
                        return;
                    }
                    await new Promise(r => setTimeout(r, retryDelay));
                }
            }
        }
        fetchResult();
    }, [resultId]);

    if (loading) {
        return (
            <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-96" />
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Skeleton className="h-48 col-span-2" />
                    <Skeleton className="h-48" />
                </div>
                <Skeleton className="h-96" />
            </div>
        );
    }

    if (error || !result) {
        return (
            <div className="max-w-2xl mx-auto px-4 py-20 text-center">
                <div className="text-5xl mb-4">🔍</div>
                <h1 className="text-2xl font-bold mb-2">Result Not Found</h1>
                <p className="text-muted-foreground mb-6">
                    {error || "This result may have expired (results are auto-deleted after 30 minutes for privacy)."}
                </p>
                <Link href="/">
                    <Button className="bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] text-white">
                        ← Analyze New Report
                    </Button>
                </Link>
            </div>
        );
    }

    const isHindi = currentLang === "hi";

    return (
        <div className="max-w-5xl mx-auto px-4 py-8 md:py-12 space-y-6 md:space-y-8">
            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] text-white shadow-sm">
                        ✅ Analysis Complete
                    </Badge>
                    <Badge variant="outline" className="text-xs border-sky-200 text-sky-700 dark:border-sky-700 dark:text-sky-300">
                        {result.reportType}
                    </Badge>
                    <div className="flex items-center border border-sky-200 dark:border-sky-700 rounded-lg overflow-hidden ml-auto md:ml-2 shadow-sm">
                        <button
                            onClick={() => setCurrentLang("en")}
                            className={`px-3 py-1 text-xs font-medium transition-all ${currentLang === "en" ? "bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] text-white" : "hover:bg-sky-50 dark:hover:bg-sky-900/30"}`}
                        >
                            🇺🇸 EN
                        </button>
                        <div className="w-[1px] h-5 bg-sky-200 dark:bg-sky-700" />
                        <button
                            onClick={() => setCurrentLang("hi")}
                            className={`px-3 py-1 text-xs font-medium transition-all ${currentLang === "hi" ? "bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] text-white" : "hover:bg-sky-50 dark:hover:bg-sky-900/30"}`}
                        >
                            🇮🇳 HI
                        </button>
                    </div>
                </div>
                <h1 className="text-2xl md:text-3xl font-bold bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] bg-clip-text text-transparent">
                    {isHindi ? "आपकी रिपोर्ट का विश्लेषण" : "Your Report Analysis"}
                </h1>
                <p className="text-sm text-muted-foreground">
                    {isHindi ? `विश्लेषित: ${new Date(result.timestamp).toLocaleString("hi-IN")}` : `Analyzed: ${new Date(result.timestamp).toLocaleString()}`}
                </p>
            </motion.div>

            {/* Patient Details */}
            {result.patientDetails && (Object.keys(result.patientDetails).length > 0) && (
                <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 }}
                >
                    <Card className="bg-muted/30 border-dashed">
                        <CardContent className="p-4 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                            {result.patientDetails.name && (
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground text-xs uppercase font-semibold tracking-wider">Name:</span>
                                    <span className="font-medium">{result.patientDetails.name}</span>
                                </div>
                            )}
                            {result.patientDetails.age && (
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground text-xs uppercase font-semibold tracking-wider">Age:</span>
                                    <span className="font-medium">{result.patientDetails.age}</span>
                                </div>
                            )}
                            {result.patientDetails.gender && (
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground text-xs uppercase font-semibold tracking-wider">Gender:</span>
                                    <span className="font-medium">{result.patientDetails.gender}</span>
                                </div>
                            )}
                            {result.patientDetails.date && (
                                <div className="flex items-center gap-1">
                                    <span className="text-muted-foreground text-xs uppercase font-semibold tracking-wider">Report Date:</span>
                                    <span className="font-medium">{result.patientDetails.date}</span>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>
            )
            }

            {/* Share & Actions */}
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="flex flex-wrap items-center gap-3 no-print"
            >
                <ShareButtons resultId={result.id} reportType={result.reportType} />
                <Link href="/" className="ml-auto">
                    <Button variant="outline" size="sm">
                        ← New Report
                    </Button>
                </Link>
            </motion.div>

            {/* Flags Summary */}
            {
                result.flags.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.15 }}
                    >
                        <Card className="border-sky-200/60 dark:border-sky-800/40 bg-gradient-to-br from-sky-50/60 to-blue-50/30 dark:from-sky-950/30 dark:to-blue-950/15">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2 text-sky-900 dark:text-sky-200">
                                    ⚠️ {isHindi ? "ध्यान देने योग्य मान" : "Values Needing Attention"}
                                    <Badge className="text-xs bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] text-white border-0">
                                        {result.flags.length} {isHindi ? "असामान्य" : "abnormal"}
                                    </Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2.5">
                                {result.flags.map((flag, i) => (
                                    <div key={i} className="flex items-start gap-2.5 text-sm">
                                        <Badge
                                            className={`shrink-0 text-xs border-0 shadow-sm ${flag.status === "high"
                                                ? "bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-200"
                                                : "bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200"
                                                }`}
                                        >
                                            {flag.status === "high" ? "↑ HIGH" : "↓ LOW"}
                                        </Badge>
                                        <span>
                                            <strong>{flag.test}:</strong> {isHindi && flag.messageHi ? flag.messageHi : flag.message}
                                        </span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    </motion.div>
                )
            }

            {/* Charts & Gauge — Collapsible */}
            {
                result.labValues.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <Accordion type="single" collapsible>
                            <AccordionItem value="charts" className="border rounded-xl overflow-hidden">
                                <AccordionTrigger className="px-4 py-3 bg-sky-50/50 hover:bg-sky-100/50 dark:bg-sky-950/20 dark:hover:bg-sky-950/30 text-sm font-semibold text-sky-800 dark:text-sky-200">
                                    📊 {isHindi ? "ग्राफ़ और विश्लेषण" : "Charts & Visual Analysis"}
                                </AccordionTrigger>
                                <AccordionContent>
                                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
                                        <div className="lg:col-span-2">
                                            <LabChart labValues={result.labValues} />
                                        </div>
                                        <div className="p-4 flex items-center justify-center">
                                            <RiskGauge score={result.riskScore} />
                                        </div>
                                    </div>
                                </AccordionContent>
                            </AccordionItem>
                        </Accordion>
                    </motion.div>
                )
            }

            {/* Lab Values Table */}
            {
                result.labValues.length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.25 }}
                    >
                        <LabTable labValues={result.labValues} language={currentLang} />
                    </motion.div>
                )
            }

            {/* AI Report Summary */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
            >
                <Card className="border-sky-100 dark:border-sky-900/50 bg-gradient-to-br from-sky-50/50 to-blue-50/30 dark:from-sky-950/20 dark:to-blue-950/15 rounded-xl overflow-hidden">
                    <CardContent className="p-5">
                        <div className="flex items-center justify-between mb-3">
                            <h3 className="text-sm font-semibold flex items-center gap-2 text-sky-900 dark:text-sky-200">
                                🧠 {isHindi ? "AI रिपोर्ट सारांश" : "AI Report Summary"}
                            </h3>
                            <span className="text-[10px] text-sky-500/60 bg-sky-100 dark:bg-sky-900/40 dark:text-sky-400/60 px-2.5 py-0.5 rounded-full">
                                Powered by MedGemma
                            </span>
                        </div>
                        <ul className="space-y-2.5 text-sm leading-relaxed text-foreground/80 list-none pl-0">
                            {(() => {
                                const raw = isHindi && result.explanationHi ? result.explanationHi : result.explanation;
                                const explanationText = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
                                // Split on newlines, numbered patterns, or sentence-ending periods followed by a new sentence
                                const points = explanationText
                                    .split(/\n|(?<=\.)\s*(?=\d+\.\s)|(?<=\.)\s{2,}/)
                                    .map((s: string) => s.trim())
                                    .filter((s: string) => s.length > 0);

                                if (points.length <= 1) {
                                    return <li className="whitespace-pre-wrap">{explanationText}</li>;
                                }

                                return points.map((point: string, i: number) => {
                                    const cleaned = point.replace(/^\d+\.\s*/, "").trim();
                                    if (!cleaned) return null;
                                    return (
                                        <li key={i} className="flex items-start gap-2.5">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                                            <span>{cleaned}</span>
                                        </li>
                                    );
                                });
                            })()}
                        </ul>
                    </CardContent>
                </Card>

                <Accordion type="single" collapsible className="mt-2">
                    <AccordionItem value="raw" className="border rounded-xl overflow-hidden">
                        <AccordionTrigger className="px-4 py-3 bg-muted/50 hover:bg-muted/80 text-sm font-semibold">
                            🔧 {isHindi ? "JSON डेटा" : "Raw JSON Data"}
                        </AccordionTrigger>
                        <AccordionContent className="px-4 py-4">
                            <pre className="bg-muted rounded-lg p-4 overflow-x-auto text-xs font-mono">
                                {JSON.stringify(result, null, 2)}
                            </pre>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </motion.div>

            {/* Advice Card */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.35 }}
            >
                <Card className="border-sky-200/40 dark:border-sky-800/30 bg-gradient-to-br from-sky-50/40 to-blue-50/20 dark:from-sky-950/15 dark:to-blue-950/10">
                    <CardHeader className="pb-3">
                        <CardTitle className="text-base flex items-center gap-2 text-sky-800 dark:text-sky-200">
                            💡 {isHindi ? "सलाह" : "Advice"}
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ul className="space-y-3 text-sm leading-relaxed text-foreground/80 list-none pl-0">
                            {(() => {
                                const raw = isHindi && result.adviceHi ? result.adviceHi : result.advice;
                                const adviceText = Array.isArray(raw) ? raw.join("\n") : String(raw || "");
                                // Split on newlines OR on numbered patterns like "1." "2." etc. that run together
                                const points = adviceText
                                    .split(/\n|(?<=\.)\s*(?=\d+\.\s)/)
                                    .map((s: string) => s.trim())
                                    .filter((s: string) => s.length > 0);

                                if (points.length <= 1) {
                                    // Single paragraph — just show as-is
                                    return <li className="whitespace-pre-wrap">{adviceText}</li>;
                                }

                                return points.map((point: string, i: number) => {
                                    // Strip leading "1. " "2. " numbering — we'll use our own bullets
                                    const cleaned = point.replace(/^\d+\.\s*/, "").trim();
                                    if (!cleaned) return null;
                                    return (
                                        <li key={i} className="flex items-start gap-2.5">
                                            <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                                            <span>{cleaned}</span>
                                        </li>
                                    );
                                });
                            })()}
                        </ul>
                    </CardContent>
                </Card>
            </motion.div>


        </div >
    );
}
