"use client";

import { LabValue } from "@/lib/types";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    ReferenceLine,
    Cell,
} from "recharts";

interface LabChartProps {
    labValues: LabValue[];
}

function getBarColor(flag: string) {
    switch (flag) {
        case "high":
            return "#f59e0b";
        case "low":
            return "#ef4444";
        case "critical":
            return "#dc2626";
        default:
            return "#22c55e";
    }
}

export function LabChart({ labValues }: LabChartProps) {
    // Normalize values as percentage of normal max for comparable chart
    const chartData = labValues.slice(0, 20).map((lab) => {
        const midNormal = (lab.normalMin + lab.normalMax) / 2;
        const normalizedValue = (lab.value / midNormal) * 100;
        return {
            name: lab.name.length > 8 ? lab.name.substring(0, 7) + "…" : lab.name,
            fullName: lab.name,
            value: Math.round(normalizedValue),
            actual: lab.value,
            unit: lab.unit,
            normalMin: lab.normalMin,
            normalMax: lab.normalMax,
            flag: lab.flag,
        };
    });

    const CustomTooltip = ({ active, payload }: any) => {
        if (active && payload && payload.length) {
            const data = payload[0].payload;
            return (
                <div className="bg-card border border-border rounded-lg shadow-xl p-3 text-sm">
                    <p className="font-semibold">{data.fullName}</p>
                    <p className="text-muted-foreground">
                        Value: <span className="font-medium text-foreground">{data.actual} {data.unit}</span>
                    </p>
                    <p className="text-muted-foreground">
                        Normal: {data.normalMin} – {data.normalMax} {data.unit}
                    </p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="p-4">
            <ResponsiveContainer width="100%" height={320}>
                <BarChart
                    data={chartData}
                    layout="horizontal"
                    margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
                >
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis
                        type="category"
                        dataKey="name"
                        tick={{ fill: "hsl(var(--foreground))", fontSize: 10 }}
                        angle={-35}
                        textAnchor="end"
                        height={60}
                        interval={0}
                    />
                    <YAxis
                        type="number"
                        domain={[0, "auto"]}
                        tickFormatter={(v) => `${v}%`}
                        tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }}
                        width={50}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <ReferenceLine
                        y={100}
                        stroke="hsl(var(--primary))"
                        strokeDasharray="5 5"
                        strokeWidth={2}
                        label={{ value: "Normal", fill: "hsl(var(--primary))", fontSize: 10, position: "right" }}
                    />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]} barSize={20}>
                        {chartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={getBarColor(entry.flag)} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
            <div className="flex items-center justify-center gap-4 text-xs text-muted-foreground mt-2">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-[#22c55e] inline-block" /> Normal</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-[#f59e0b] inline-block" /> High</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded-sm bg-[#ef4444] inline-block" /> Low</span>
            </div>
        </div>
    );
}
