"use client";

import { LabValue } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { MedicalTermGlossary } from "@/components/medical-term-glossary";

interface LabTableProps {
    labValues: LabValue[];
    language?: string;
}

function getFlagConfig(flag: string) {
    switch (flag) {
        case "high":
            return { label: "🟡 HIGH", className: "flag-high" };
        case "low":
            return { label: "🔴 LOW", className: "flag-low" };
        case "critical":
            return { label: "🔴 CRITICAL", className: "flag-critical" };
        default:
            return { label: "🟢 NORMAL", className: "flag-normal" };
    }
}

function formatValue(value: number): string {
    if (value >= 10000) return value.toLocaleString();
    return value.toString();
}

export function LabTable({ labValues, language = "en" }: LabTableProps) {
    const abnormalCount = labValues.filter((v) => v.flag !== "normal").length;

    return (
        <div className="overflow-hidden rounded-xl border border-border">
            {/* Header */}
            <div className="bg-muted/50 px-4 py-3 border-b border-border flex items-center justify-between">
                <h3 className="font-semibold text-sm">Lab Values</h3>
                <div className="flex gap-2">
                    <Badge variant="secondary" className="text-xs">
                        {labValues.length} tests
                    </Badge>
                    {abnormalCount > 0 && (
                        <Badge variant="destructive" className="text-xs">
                            {abnormalCount} abnormal
                        </Badge>
                    )}
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="bg-muted/30 text-muted-foreground">
                            <th className="text-left px-4 py-2.5 font-medium">Test</th>
                            <th className="text-right px-4 py-2.5 font-medium">Value</th>
                            <th className="text-right px-4 py-2.5 font-medium hidden sm:table-cell">Normal Range</th>
                            <th className="text-center px-4 py-2.5 font-medium">Status</th>
                        </tr>
                    </thead>
                    <tbody>
                        {labValues.map((lab, i) => {
                            const flag = getFlagConfig(lab.flag);
                            return (
                                <tr
                                    key={lab.name}
                                    className={`border-t border-border/50 transition-colors hover:bg-muted/20 ${lab.flag !== "normal" ? "bg-amber-50/30 dark:bg-amber-950/10" : ""
                                        }`}
                                >
                                    <td className="px-4 py-3 font-medium">
                                        <MedicalTermGlossary term={lab.name} language={language} />
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums">
                                        <span className={lab.flag !== "normal" ? "font-semibold" : ""}>
                                            {formatValue(lab.value)}
                                        </span>
                                        <span className="text-muted-foreground ml-1 text-xs">{lab.unit}</span>
                                    </td>
                                    <td className="px-4 py-3 text-right text-muted-foreground tabular-nums hidden sm:table-cell">
                                        {formatValue(lab.normalMin)} – {formatValue(lab.normalMax)}
                                    </td>
                                    <td className="px-4 py-3 text-center">
                                        <Badge variant="outline" className={`text-xs ${flag.className}`}>
                                            {flag.label}
                                        </Badge>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
