"use client";

import { cn } from "@/lib/utils";

interface HealthGaugeProps {
  alertLevel: string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const colors = {
  green: { stroke: "#22C55E", bg: "#DCFCE7", label: "Healthy" },
  yellow: { stroke: "#EAB308", bg: "#FEF9C3", label: "Caution" },
  red: { stroke: "#EF4444", bg: "#FEE2E2", label: "At Risk" },
};

const sizes = {
  sm: { width: 48, strokeWidth: 4, fontSize: 10 },
  md: { width: 80, strokeWidth: 6, fontSize: 14 },
  lg: { width: 120, strokeWidth: 8, fontSize: 18 },
};

export function HealthGauge({
  alertLevel,
  size = "md",
  showLabel = true,
}: HealthGaugeProps) {
  const color = colors[alertLevel as keyof typeof colors] || colors.green;
  const dims = sizes[size];
  const radius = (dims.width - dims.strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress =
    alertLevel === "green" ? 1 : alertLevel === "yellow" ? 0.65 : 0.3;
  const offset = circumference * (1 - progress);

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: dims.width, height: dims.width }}>
        <svg
          width={dims.width}
          height={dims.width}
          className="transform -rotate-90"
        >
          <circle
            cx={dims.width / 2}
            cy={dims.width / 2}
            r={radius}
            fill="none"
            stroke="#E5E7EB"
            strokeWidth={dims.strokeWidth}
          />
          <circle
            cx={dims.width / 2}
            cy={dims.width / 2}
            r={radius}
            fill="none"
            stroke={color.stroke}
            strokeWidth={dims.strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
          />
        </svg>
        <div
          className="absolute inset-0 flex items-center justify-center"
          style={{ fontSize: dims.fontSize }}
        >
          <span
            className="font-bold"
            style={{ color: color.stroke }}
          >
            {alertLevel === "green" ? "A+" : alertLevel === "yellow" ? "B" : "C-"}
          </span>
        </div>
      </div>
      {showLabel && (
        <span
          className={cn(
            "text-xs font-medium rounded-full px-2 py-0.5",
            alertLevel === "green" && "bg-green-100 text-green-800",
            alertLevel === "yellow" && "bg-yellow-100 text-yellow-800",
            alertLevel === "red" && "bg-red-100 text-red-800"
          )}
        >
          {color.label}
        </span>
      )}
    </div>
  );
}
