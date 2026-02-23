"use client";

import { motion } from "framer-motion";

interface RiskGaugeProps {
    score: number; // 0-100
}

export function RiskGauge({ score }: RiskGaugeProps) {
    const clampedScore = Math.max(0, Math.min(100, score));

    // Determine color and label based on score
    const getConfig = (s: number) => {
        if (s <= 25) return { color: "#22c55e", bg: "bg-emerald-50 dark:bg-emerald-950/30", label: "Low Risk", labelHi: "कम जोखिम", desc: "Most values are within normal range" };
        if (s <= 50) return { color: "#f59e0b", bg: "bg-amber-50 dark:bg-amber-950/30", label: "Moderate", labelHi: "मध्यम", desc: "Some values need attention" };
        if (s <= 75) return { color: "#f97316", bg: "bg-orange-50 dark:bg-orange-950/30", label: "Elevated", labelHi: "बढ़ा हुआ", desc: "Multiple abnormal values detected" };
        return { color: "#ef4444", bg: "bg-red-50 dark:bg-red-950/30", label: "High Risk", labelHi: "उच्च जोखिम", desc: "Consult a doctor promptly" };
    };

    const config = getConfig(clampedScore);
    const angle = (clampedScore / 100) * 180;

    // SVG arc path
    const radius = 80;
    const cx = 100;
    const cy = 95;
    const startAngle = 180;
    const endAngle = 180 + angle;

    const toRadians = (deg: number) => (deg * Math.PI) / 180;
    const arcEndX = cx + radius * Math.cos(toRadians(endAngle));
    const arcEndY = cy + radius * Math.sin(toRadians(endAngle));
    const largeArcFlag = angle > 180 ? 1 : 0;

    return (
        <div className={`rounded-xl border border-border overflow-hidden ${config.bg}`}>
            <div className="bg-muted/50 px-4 py-3 border-b border-border">
                <h3 className="font-semibold text-sm">Overall Risk Level</h3>
            </div>

            <div className="p-6 flex flex-col items-center">
                <svg viewBox="0 0 200 120" className="w-48 h-28">
                    {/* Background arc */}
                    <path
                        d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
                        fill="none"
                        stroke="hsl(var(--border))"
                        strokeWidth="14"
                        strokeLinecap="round"
                    />
                    {/* Colored arc */}
                    <motion.path
                        d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${arcEndX} ${arcEndY}`}
                        fill="none"
                        stroke={config.color}
                        strokeWidth="14"
                        strokeLinecap="round"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                    {/* Score text */}
                    <text x={cx} y={cy - 10} textAnchor="middle" className="text-3xl font-bold" fill="currentColor" fontSize="28">
                        {clampedScore}
                    </text>
                    <text x={cx} y={cy + 10} textAnchor="middle" className="text-xs" fill="hsl(var(--muted-foreground))" fontSize="11">
                        / 100
                    </text>
                </svg>

                <div className="text-center mt-2">
                    <span
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-semibold"
                        style={{ backgroundColor: `${config.color}20`, color: config.color }}
                    >
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: config.color }} />
                        {config.label}
                    </span>
                    <p className="text-xs text-muted-foreground mt-2">{config.desc}</p>
                </div>
            </div>
        </div>
    );
}
