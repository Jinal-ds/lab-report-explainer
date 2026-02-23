"use client";

import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { useState, useEffect } from "react";

interface AnalysisLoadingProps {
    stage?: string;
}

export function AnalysisLoading({ stage }: AnalysisLoadingProps) {
    const [progress, setProgress] = useState(0);
    const [currentStage, setCurrentStage] = useState(0);

    const stages = [
        { label: "Reading your lab report…", icon: "📄", labelHi: "आपकी रिपोर्ट पढ़ रहे हैं…" },
        { label: "MedGemma AI analyzing values…", icon: "🧠", labelHi: "MedGemma AI विश्लेषण कर रहा है…" },
        { label: "Comparing with normal ranges…", icon: "📊", labelHi: "सामान्य सीमा से तुलना कर रहे हैं…" },
        { label: "Generating explanations…", icon: "✍️", labelHi: "व्याख्या तैयार कर रहे हैं…" },
        { label: "Almost ready!", icon: "✨", labelHi: "लगभग तैयार!" },
    ];

    useEffect(() => {
        const interval = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 95) return prev;
                return prev + Math.random() * 8 + 2;
            });
        }, 500);

        const stageInterval = setInterval(() => {
            setCurrentStage((prev) => (prev < stages.length - 1 ? prev + 1 : prev));
        }, 2000);

        return () => {
            clearInterval(interval);
            clearInterval(stageInterval);
        };
    }, []);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-md mx-auto text-center space-y-6 py-12"
        >
            {/* Animated icon */}
            <motion.div
                animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="text-5xl"
            >
                {stages[currentStage].icon}
            </motion.div>

            {/* Stage label */}
            <motion.p
                key={currentStage}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-lg font-medium"
            >
                {stages[currentStage].label}
            </motion.p>

            {/* Progress bar */}
            <div className="space-y-2">
                <Progress value={Math.min(progress, 95)} className="h-2" />
                <p className="text-xs text-muted-foreground">
                    {Math.round(Math.min(progress, 95))}% complete
                </p>
            </div>

            {/* Skeleton preview */}
            <div className="space-y-3 mt-8">
                <Skeleton className="h-4 w-3/4 mx-auto" />
                <Skeleton className="h-4 w-1/2 mx-auto" />
                <Skeleton className="h-20 w-full rounded-lg" />
                <div className="flex gap-2 justify-center">
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                    <Skeleton className="h-6 w-16 rounded-full" />
                </div>
            </div>
        </motion.div>
    );
}
