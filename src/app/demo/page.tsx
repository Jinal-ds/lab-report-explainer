"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { LabTable } from "@/components/lab-table";
import { LabChart } from "@/components/lab-chart";
import { RiskGauge } from "@/components/risk-gauge";
import { ShareButtons } from "@/components/share-buttons";
import { LanguageToggle } from "@/components/language-toggle";
import { DEMO_CBC_RESULT, DEMO_CBC_RESULT_HI, DEMO_LFT_RESULT, SAMPLE_CBC_REPORT, SAMPLE_LFT_REPORT } from "@/lib/demo-data";
import { AnalysisResult, Language } from "@/lib/types";
import Link from "next/link";

type DemoType = "cbc" | "lft";

export default function DemoPage() {
    const [language, setLanguage] = useState<Language>("en");
    const [demoType, setDemoType] = useState<DemoType>("cbc");
    const [showResults, setShowResults] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(true);

    const getCurrentResult = (): AnalysisResult => {
        if (demoType === "cbc") {
            return language === "hi" ? DEMO_CBC_RESULT_HI : DEMO_CBC_RESULT;
        }
        return DEMO_LFT_RESULT;
    };

    const getCurrentReport = (): string => {
        return demoType === "cbc" ? SAMPLE_CBC_REPORT : SAMPLE_LFT_REPORT;
    };

    // Auto-analyze on load
    useEffect(() => {
        setIsAnalyzing(true);
        setShowResults(false);
        const timer = setTimeout(() => {
            setIsAnalyzing(false);
            setShowResults(true);
        }, 2500);
        return () => clearTimeout(timer);
    }, [demoType, language]);

    const result = getCurrentResult();

    return (
        <div className="max-w-5xl mx-auto px-4 py-8 md:py-12 space-y-6 md:space-y-8">
            {/* Demo Header */}
            <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-4"
            >
                <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-gradient-to-r from-sky-500 to-blue-500 text-white border-0">
                        🧪 Live Demo
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                        No upload needed — pre-loaded sample
                    </Badge>
                </div>

                <h1 className="text-2xl md:text-3xl font-bold">
                    MedGemma Lab Explainer Demo
                </h1>
                <p className="text-muted-foreground">
                    See how MedGemma AI analyzes lab reports. Select a report type and language below.
                </p>

                {/* Controls */}
                <div className="flex flex-wrap gap-3 items-center">
                    <div className="flex items-center gap-2 bg-muted/50 rounded-xl p-1">
                        <button
                            onClick={() => setDemoType("cbc")}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${demoType === "cbc" ? "bg-white dark:bg-slate-800 shadow-sm" : "text-muted-foreground"
                                }`}
                        >
                            🩸 CBC Report
                        </button>
                        <button
                            onClick={() => setDemoType("lft")}
                            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${demoType === "lft" ? "bg-white dark:bg-slate-800 shadow-sm" : "text-muted-foreground"
                                }`}
                        >
                            🫀 LFT Report
                        </button>
                    </div>
                    <LanguageToggle language={language} onChange={setLanguage} />
                </div>
            </motion.div>

            {/* Sample Report Preview */}
            <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
            >
                <Accordion type="single" collapsible>
                    <AccordionItem value="report" className="border rounded-xl overflow-hidden">
                        <AccordionTrigger className="px-4 py-3 bg-muted/50 hover:bg-muted/80 text-sm font-semibold">
                            📄 Sample Report Input
                        </AccordionTrigger>
                        <AccordionContent className="px-4 py-4">
                            <pre className="bg-muted rounded-lg p-4 overflow-x-auto text-xs font-mono whitespace-pre-wrap">
                                {getCurrentReport()}
                            </pre>
                        </AccordionContent>
                    </AccordionItem>
                </Accordion>
            </motion.div>

            {/* Loading state */}
            {isAnalyzing && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-center py-12 space-y-4"
                >
                    <motion.div
                        animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                        transition={{ duration: 1.5, repeat: Infinity }}
                        className="text-4xl"
                    >
                        🧠
                    </motion.div>
                    <p className="font-medium">MedGemma AI is analyzing the report...</p>
                    <div className="max-w-xs mx-auto h-2 bg-muted rounded-full overflow-hidden">
                        <motion.div
                            className="h-full bg-gradient-to-r from-sky-500 to-blue-500 rounded-full"
                            initial={{ width: "0%" }}
                            animate={{ width: "100%" }}
                            transition={{ duration: 2.5, ease: "easeInOut" }}
                        />
                    </div>
                </motion.div>
            )}

            {/* Results */}
            {showResults && (
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                >
                    {/* Success badge */}
                    <div className="flex items-center gap-2">
                        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                            ✅ Analysis Complete
                        </Badge>
                        <Badge variant="outline" className="text-xs">{result.reportType}</Badge>
                    </div>

                    {/* Flags */}
                    {result.flags.length > 0 && (
                        <Card className="border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base flex items-center gap-2">
                                    ⚠️ Values Needing Attention
                                    <Badge variant="destructive" className="text-xs">
                                        {result.flags.length} abnormal
                                    </Badge>
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                {result.flags.map((flag, i) => (
                                    <div key={i} className="flex items-start gap-2 text-sm">
                                        <Badge
                                            variant="outline"
                                            className={`shrink-0 text-xs ${flag.status === "high" ? "flag-high" : "flag-low"}`}
                                        >
                                            {flag.status === "high" ? "🟡 HIGH" : "🔴 LOW"}
                                        </Badge>
                                        <span>
                                            <strong>{flag.test}:</strong>{" "}
                                            {language === "hi" && flag.messageHi ? flag.messageHi : flag.message}
                                        </span>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}

                    {/* Charts */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2">
                            <LabChart labValues={result.labValues} />
                        </div>
                        <div>
                            <RiskGauge score={result.riskScore} />
                        </div>
                    </div>

                    {/* Table */}
                    <LabTable labValues={result.labValues} />

                    {/* Explanation */}
                    <Accordion type="single" collapsible defaultValue="explanation">
                        <AccordionItem value="explanation" className="border rounded-xl overflow-hidden">
                            <AccordionTrigger className="px-4 py-3 bg-muted/50 hover:bg-muted/80 text-sm font-semibold">
                                📝 Detailed Explanation
                            </AccordionTrigger>
                            <AccordionContent className="px-4 py-4">
                                <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed">
                                    {result.explanation}
                                </div>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>

                    {/* Advice */}
                    <Card className="border-sky-200 dark:border-sky-800 bg-gradient-to-br from-sky-50 to-blue-50 dark:from-sky-950/20 dark:to-blue-950/20">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base flex items-center gap-2">
                                🩺 Doctor&apos;s Advice
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="prose prose-sm dark:prose-invert max-w-none whitespace-pre-wrap text-sm leading-relaxed">
                                {language === "hi" && result.adviceHi ? result.adviceHi : result.advice}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Actions */}
                    <div className="flex flex-wrap gap-3 items-center">
                        <ShareButtons resultId={result.id} reportType={result.reportType} />
                        <Link href="/" className="ml-auto">
                            <Button className="bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] text-white">
                                📤 Try With Your Report →
                            </Button>
                        </Link>
                    </div>

                    {/* Disclaimer */}
                    <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 text-center">
                        <p className="text-xs text-amber-800 dark:text-amber-200">
                            ⚠️ <strong>Disclaimer:</strong> This is an AI-generated demo analysis and is NOT medical advice.
                            Please consult your doctor for diagnosis and treatment.
                        </p>
                    </div>
                </motion.div>
            )}
        </div>
    );
}
