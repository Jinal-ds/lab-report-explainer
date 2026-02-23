"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ReportUploaderProps {
    onReportReady: (text: string, file?: File) => void;
    isAnalyzing: boolean;
}

export function ReportUploader({ onReportReady, isAnalyzing }: ReportUploaderProps) {
    const [isDragging, setIsDragging] = useState(false);
    const [fileName, setFileName] = useState<string | null>(null);
    const [reportText, setReportText] = useState("");
    const [inputMode, setInputMode] = useState<"upload" | "paste">("upload");
    const [fileError, setFileError] = useState<string | null>(null);

    const handleFileRead = useCallback(async (file: File) => {
        setFileName(file.name);
        setFileError(null);

        if (file.type === "text/plain" || file.name.endsWith(".txt")) {
            const text = await file.text();
            setReportText(text);
            onReportReady(text);
        } else if (file.type === "application/pdf" || file.name.endsWith(".pdf")) {
            // For PDFs, we send the file to the server for text extraction
            // Set a placeholder text so the user knows the file is loaded,
            // but pass the File object so it can be sent as FormData
            setReportText(`[PDF: ${file.name}]`);
            onReportReady(`[PDF: ${file.name}]`, file);
        } else {
            setFileError("Unsupported file type. Please upload a PDF or TXT file.");
        }
    }, [onReportReady]);

    const handleDrop = useCallback(
        (e: React.DragEvent) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files[0];
            if (file) handleFileRead(file);
        },
        [handleFileRead]
    );

    const handleFileInput = useCallback(
        (e: React.ChangeEvent<HTMLInputElement>) => {
            const file = e.target.files?.[0];
            if (file) handleFileRead(file);
        },
        [handleFileRead]
    );

    return (
        <Card className="overflow-hidden border-2 border-dashed border-border/60 hover:border-primary/40 transition-colors duration-300 animate-pulse-glow">
            <CardContent className="p-0">
                {/* Mode toggle */}
                <div className="flex border-b border-border/50">
                    <button
                        onClick={() => setInputMode("upload")}
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${inputMode === "upload"
                            ? "bg-primary/10 text-primary border-b-2 border-primary"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        📄 Upload File
                    </button>
                    <button
                        onClick={() => setInputMode("paste")}
                        className={`flex-1 py-3 text-sm font-medium transition-colors ${inputMode === "paste"
                            ? "bg-primary/10 text-primary border-b-2 border-primary"
                            : "text-muted-foreground hover:text-foreground"
                            }`}
                    >
                        ✍️ Paste Report
                    </button>
                </div>

                <AnimatePresence mode="wait">
                    {inputMode === "upload" ? (
                        <motion.div
                            key="upload"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                        >
                            <div
                                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                                onDragLeave={() => setIsDragging(false)}
                                onDrop={handleDrop}
                                className={`p-8 md:p-12 text-center transition-all duration-300 cursor-pointer ${isDragging ? "bg-primary/5 scale-[1.02]" : ""
                                    }`}
                                onClick={() => document.getElementById("file-input")?.click()}
                            >
                                <input
                                    id="file-input"
                                    type="file"
                                    accept=".pdf,.txt,.text"
                                    className="hidden"
                                    onChange={handleFileInput}
                                />

                                <motion.div
                                    animate={isDragging ? { scale: 1.1, rotate: 5 } : { scale: 1, rotate: 0 }}
                                    className="inline-block mb-4"
                                >
                                    <div className="w-16 h-16 md:w-20 md:h-20 mx-auto rounded-2xl bg-gradient-to-br from-[hsl(199,89%,48%)]/10 to-[hsl(217,91%,60%)]/10 flex items-center justify-center">
                                        <svg className="w-8 h-8 md:w-10 md:h-10 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
                                        </svg>
                                    </div>
                                </motion.div>

                                {fileName ? (
                                    <div>
                                        <Badge variant="secondary" className="mb-2 text-sm px-3 py-1">
                                            ✅ {fileName}
                                        </Badge>
                                        <p className="text-sm text-muted-foreground">
                                            {fileName.endsWith(".pdf") ? "PDF will be extracted on server" : "File loaded successfully"}
                                        </p>
                                    </div>
                                ) : (
                                    <div>
                                        <h3 className="text-lg font-semibold mb-1">
                                            {isDragging ? "Drop your report here!" : "Drag & drop your lab report"}
                                        </h3>
                                        <p className="text-sm text-muted-foreground mb-3">
                                            Supports PDF and TXT files · Max 10MB
                                        </p>
                                        <Button variant="outline" size="sm" className="pointer-events-none">
                                            Or click to browse
                                        </Button>
                                    </div>
                                )}

                                {fileError && (
                                    <p className="mt-3 text-sm text-red-600">{fileError}</p>
                                )}
                            </div>
                        </motion.div>
                    ) : (
                        <motion.div
                            key="paste"
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -10 }}
                            transition={{ duration: 0.2 }}
                            className="p-4 md:p-6"
                        >
                            <textarea
                                value={reportText}
                                onChange={(e) => {
                                    setReportText(e.target.value);
                                    if (e.target.value.trim().length > 20) {
                                        onReportReady(e.target.value);
                                    }
                                }}
                                placeholder="Paste your lab report text here...&#10;&#10;Example:&#10;Hemoglobin: 11.2 g/dL (Normal: 13.0-17.0)&#10;WBC Count: 12500 /μL (Normal: 4000-11000)"
                                className="w-full h-48 md:h-56 p-4 rounded-xl border border-border bg-muted/30 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-muted-foreground/60"
                                disabled={isAnalyzing}
                            />
                            <p className="mt-2 text-xs text-muted-foreground">
                                💡 Tip: Copy the full lab report from your PDF or photo
                            </p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </CardContent>
        </Card>
    );
}
