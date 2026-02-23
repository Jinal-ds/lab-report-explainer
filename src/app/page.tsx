"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ReportUploader } from "@/components/report-uploader";
import { LanguageToggle } from "@/components/language-toggle";
import { AnalysisLoading } from "@/components/analysis-loading";
import { Language } from "@/lib/types";
import { SAMPLE_REPORTS } from "@/lib/demo-data";
import Link from "next/link";

export default function HomePage() {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("en");
  const [reportText, setReportText] = useState("");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReportReady = (text: string, file?: File) => {
    setReportText(text);
    setUploadedFile(file || null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (!reportText || reportText.trim().length < 5) {
      setError("Please upload or paste a lab report first.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);

    try {
      let response: Response;

      if (uploadedFile) {
        // PDF upload → send as FormData so server can extract text
        const formData = new FormData();
        formData.append("file", uploadedFile);
        formData.append("language", language);
        response = await fetch("/api/analyze-report", {
          method: "POST",
          body: formData,
        });
      } else {
        // Text input → send as JSON
        response = await fetch("/api/analyze-report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ report: reportText, language }),
        });
      }

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Analysis failed");
      }

      const result = await response.json();
      // Save result client-side as fallback (survives server-side store HMR clears)
      try { sessionStorage.setItem(`lab-result-${result.id}`, JSON.stringify(result)); } catch { }
      router.push(`/results/${result.id}`);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
      setIsAnalyzing(false);
    }
  };

  const handleLoadSample = (type: "cbc" | "lft") => {
    setReportText(SAMPLE_REPORTS[type].report);
    setUploadedFile(null);
    setError(null);
  };

  if (isAnalyzing) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4">
        <AnalysisLoading />
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-sky-400/10 rounded-full blur-3xl" />
        <div className="absolute top-20 right-1/4 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-1/2 w-72 h-72 bg-teal-400/10 rounded-full blur-3xl" />
      </div>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 md:pt-20 pb-8 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-start">
          {/* Left: Text content */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            {/* Badge */}
            <div className="flex items-center gap-2">
              <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300 border-sky-200 dark:border-sky-800">
                🧬 Powered by MedGemma AI
              </Badge>
              <Badge variant="outline" className="text-xs">
                Free & Open
              </Badge>
            </div>

            {/* Headline */}
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1]">
              <span className="bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] bg-clip-text text-transparent">
                Understand
              </span>{" "}
              Your Lab Reports{" "}
              <span className="bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] bg-clip-text text-transparent">
                Instantly
              </span>
            </h1>

            {/* Subtitle */}
            <p className="text-lg md:text-xl text-muted-foreground max-w-lg leading-relaxed">
              MedGemma AI explains your blood tests in{" "}
              <strong className="text-foreground">simple English</strong> and{" "}
              <strong className="text-foreground">Hindi</strong>. Upload your CBC, LFT, or Lipid Panel — get clear explanations in seconds.
            </p>

            {/* Language toggle */}
            <div className="flex items-center gap-3">
              <span className="text-sm text-muted-foreground">Language:</span>
              <LanguageToggle language={language} onChange={setLanguage} />
            </div>

            {/* Features */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              {[
                { icon: "🔒", text: "Privacy First — No data stored" },
                { icon: "🇮🇳", text: "English + Hindi support" },
                { icon: "📊", text: "Visual charts & flags" },
                { icon: "⚡", text: "Results in seconds" },
              ].map((f) => (
                <div key={f.text} className="flex items-start gap-2 text-sm text-muted-foreground">
                  <span className="text-base">{f.icon}</span>
                  <span>{f.text}</span>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Right: Upload card */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="space-y-4"
          >
            <ReportUploader onReportReady={handleReportReady} isAnalyzing={isAnalyzing} />

            {/* Sample reports */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Try sample:</span>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => handleLoadSample("cbc")}
              >
                🩸 Sample CBC
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="text-xs h-7"
                onClick={() => handleLoadSample("lft")}
              >
                🫀 Sample LFT
              </Button>
            </div>

            {/* Error */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-lg p-3 text-sm text-red-800 dark:text-red-200"
              >
                ❌ {error}
              </motion.div>
            )}

            {/* Analyze button */}
            <Button
              onClick={handleAnalyze}
              disabled={!reportText || (reportText.trim().length < 5 && !uploadedFile)}
              className="w-full h-12 text-base font-semibold bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] hover:opacity-90 text-white shadow-xl shadow-sky-500/25 transition-all duration-300 hover:shadow-sky-500/40 disabled:opacity-50 disabled:shadow-none"
              size="lg"
            >
              {reportText ? "🔬 Analyze Report" : "Upload a report first"}
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-muted/30 border-y border-border/50 py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <h2 className="text-2xl md:text-3xl font-bold mb-3">
              How It Works
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Three simple steps to understand your lab report
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
            {[
              {
                step: "1",
                icon: "📤",
                title: "Upload Report",
                desc: "Drag-drop your PDF/TXT lab report or paste the text directly. Works with CBC, LFT, Lipid panels, and more.",
              },
              {
                step: "2",
                icon: "🧠",
                title: "AI Analysis",
                desc: "MedGemma AI parses every test value, compares against normal ranges, and flags abnormalities.",
              },
              {
                step: "3",
                icon: "📋",
                title: "Clear Results",
                desc: "Get visual charts, colored flags (Normal/High/Low), and actionable advice in English or Hindi.",
              },
            ].map((item, i) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15 }}
              >
                <Card className="h-full hover:shadow-lg transition-shadow duration-300 border-border/60">
                  <CardContent className="p-6 text-center">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-sky-100 to-blue-100 dark:from-sky-900/40 dark:to-blue-900/40 flex items-center justify-center mx-auto mb-4 text-2xl">
                      {item.icon}
                    </div>
                    <Badge variant="secondary" className="mb-3 text-xs">
                      Step {item.step}
                    </Badge>
                    <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground">{item.desc}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { value: "30+", label: "Lab Tests Supported" },
              { value: "2", label: "Languages (EN/HI)" },
              { value: "< 5s", label: "Analysis Time" },
              { value: "0", label: "Data Stored" },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="text-center"
              >
                <div className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] bg-clip-text text-transparent">
                  {stat.value}
                </div>
                <div className="text-sm text-muted-foreground mt-1">{stat.label}</div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 md:py-20 bg-gradient-to-br from-sky-50 to-blue-50 dark:from-sky-950/20 dark:to-blue-950/20 border-t border-border/50">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            Ready to Understand Your Report?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
            Try our live demo with pre-loaded sample reports, or upload your own lab report for instant analysis.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/demo">
              <Button
                size="lg"
                className="bg-gradient-to-r from-[hsl(199,89%,48%)] to-[hsl(217,91%,60%)] hover:opacity-90 text-white shadow-xl shadow-sky-500/25 w-full sm:w-auto"
              >
                🧪 Try Live Demo
              </Button>
            </Link>
            <Button
              size="lg"
              variant="outline"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="w-full sm:w-auto"
            >
              📤 Upload Your Report
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
