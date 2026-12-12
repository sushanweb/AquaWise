"use client";

import React, { useId } from "react";
import { Award, CheckCircle2, Droplets, TrendingUp } from "lucide-react";

function fmt(num: number): string {
  return num.toLocaleString("en-IN");
}

interface LpcdBenchmarkGaugeProps {
  currentLpcd: number;
  projectedLpcd: number;
  benchmarkLpcd: number;
  compact?: boolean;
}

/**
 * Animated radial + bar gauge comparing current & projected LPCD against
 * the CPHEEO target (135 LPCD household / 45 LPCD institution).
 */
export function LpcdBenchmarkGauge({
  currentLpcd,
  projectedLpcd,
  benchmarkLpcd,
  compact = false,
}: LpcdBenchmarkGaugeProps) {
  const maxScale = Math.max(benchmarkLpcd * 1.6, currentLpcd * 1.15, 60);
  const currentPct = Math.min(100, Math.round((currentLpcd / maxScale) * 100));
  const projectedPct = Math.min(
    100,
    Math.round((projectedLpcd / maxScale) * 100)
  );
  const targetPct = Math.min(95, Math.round((benchmarkLpcd / maxScale) * 100));
  const overBenchmark = currentLpcd > benchmarkLpcd;
  const deltaPct = Math.round(
    ((currentLpcd - benchmarkLpcd) / benchmarkLpcd) * 100
  );

  // Semi-circle SVG arc geometry
  const radius = 42;
  const circumference = Math.PI * radius;
  const arcRatio = Math.min(1, currentLpcd / maxScale);
  const dashOffset = circumference * (1 - arcRatio);

  const strokeColor = overBenchmark
    ? currentLpcd > benchmarkLpcd * 1.25
      ? "#E11D48"
      : "#D97706"
    : "#10B981";

  return (
    <div className="rounded-xl border border-cyan-900/10 bg-white/80 p-3 backdrop-blur-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {/* Radial Arc Meter */}
        <div className="flex shrink-0 items-center gap-3">
          <div className="relative flex h-[62px] w-[104px] items-end justify-center">
            <svg
              viewBox="0 0 104 60"
              className="h-full w-full overflow-visible"
              aria-hidden="true"
            >
              {/* Background Track */}
              <path
                d="M 10 52 A 42 42 0 0 1 94 52"
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="9"
                strokeLinecap="round"
              />
              {/* Animated Value Arc */}
              <path
                d="M 10 52 A 42 42 0 0 1 94 52"
                fill="none"
                stroke={strokeColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-700 ease-out"
              />
            </svg>
            <div className="absolute bottom-0.5 text-center">
              <span className="tabular-nums text-base font-bold text-[#0B3C49]">
                {currentLpcd}
              </span>
              <span className="ml-0.5 text-[10px] font-semibold text-slate-500">
                LPCD
              </span>
            </div>
          </div>

          {compact && (
            <div className="sm:hidden">
              <span
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                  overBenchmark
                    ? "bg-amber-100 text-amber-900"
                    : "bg-emerald-100 text-emerald-800"
                }`}
              >
                {overBenchmark
                  ? `+${deltaPct}% above ${benchmarkLpcd}`
                  : `${Math.abs(deltaPct)}% within norm`}
              </span>
            </div>
          )}
        </div>

        {/* Comparative Benchmark Tracks */}
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px]">
            <span className="font-semibold text-[#0B3C49]">
              CPHEEO {benchmarkLpcd} LPCD Target Gauge
            </span>
            <span
              className={`tabular-nums rounded-full px-2 py-0.5 font-semibold ${
                overBenchmark
                  ? "bg-amber-100 text-amber-900"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {overBenchmark
                ? `+${deltaPct}% above norm`
                : `${Math.abs(deltaPct)}% within norm`}
            </span>
          </div>

          {/* Current vs Projected Bar with Target Marker */}
          <div className="relative space-y-1.5 pt-1">
            {/* Target Vertical Pin */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 z-10 w-0.5 bg-[#0B3C49]/70"
              style={{ left: `${targetPct}%` }}
              title={`CPHEEO Target: ${benchmarkLpcd} LPCD`}
            >
              <span className="absolute -top-3.5 -translate-x-1/2 rounded bg-[#0B3C49] px-1 py-0.2 text-[9px] font-bold text-white tabular-nums">
                {benchmarkLpcd}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-[10px] font-medium text-slate-600">
                Current
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className={`h-full rounded-full transition-all duration-700 ease-out ${
                    overBenchmark
                      ? "bg-gradient-to-r from-amber-500 to-rose-500"
                      : "bg-gradient-to-r from-emerald-500 to-teal-500"
                  }`}
                  style={{ width: `${currentPct}%` }}
                />
              </div>
              <span className="w-12 shrink-0 text-right text-[10px] font-bold text-slate-700 tabular-nums">
                {currentLpcd} L
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="w-14 shrink-0 text-[10px] font-medium text-slate-600">
                Projected
              </span>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#00B4D8] to-[#10B981] transition-all duration-700 ease-out"
                  style={{ width: `${projectedPct}%` }}
                />
              </div>
              <span className="w-12 shrink-0 text-right text-[10px] font-bold text-emerald-700 tabular-nums">
                {projectedLpcd} L
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface RwhSumpTankVisualizerProps {
  annualHarvestableLiters: number;
  suggestedSumpCapacityLiters: number;
  percentOfHouseholdAnnualNeedMet: number;
  equivalentSixKlTankers: number;
}

/**
 * Animated SVG water-level sump visualizer displaying annual harvestable yield,
 * recommended sump tank sizing, and 4-person household demand offset.
 */
export function RwhSumpTankVisualizer({
  annualHarvestableLiters,
  suggestedSumpCapacityLiters,
  percentOfHouseholdAnnualNeedMet,
  equivalentSixKlTankers,
}: RwhSumpTankVisualizerProps) {
  const uid = useId().replace(/:/g, "");
  const clipId = `sump-tank-clip-${uid}`;
  const gradId = `sump-water-grad-${uid}`;
  const clampedFill = Math.max(
    14,
    Math.min(96, Math.round(percentOfHouseholdAnnualNeedMet))
  );
  // SVG tank interior is y=14 to y=94 (height 80)
  const waterHeight = (clampedFill / 100) * 76;
  const waterTopY = 92 - waterHeight;

  return (
    <div className="flex items-center gap-4 rounded-xl border border-cyan-900/10 bg-white/80 p-3 backdrop-blur-sm">
      {/* Animated SVG Cutaway Sump Tank */}
      <div className="relative h-24 w-20 shrink-0">
        <svg
          viewBox="0 0 80 104"
          className="h-full w-full"
          role="img"
          aria-label={`Rainwater sump fill level representing ${percentOfHouseholdAnnualNeedMet}% of 4-person household annual demand`}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x="8" y="14" width="64" height="80" rx="10" />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00B4D8" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#0B3C49" stopOpacity="0.95" />
            </linearGradient>
          </defs>

          {/* Top Inlet Cap */}
          <rect x="28" y="6" width="24" height="8" rx="3" fill="#0B3C49" />
          <rect x="37" y="1" width="6" height="6" rx="1.5" fill="#00B4D8" />

          {/* Tank Shell */}
          <rect
            x="8"
            y="14"
            width="64"
            height="80"
            rx="10"
            fill="#ECFEFF"
            stroke="#0B3C49"
            strokeOpacity="0.25"
            strokeWidth="2"
          />

          {/* Clipped Animated Water Body */}
          <g clipPath={`url(#${clipId})`}>
            <g
              className="transition-all duration-700 ease-out"
              style={{ transform: `translateY(${waterTopY}px)` }}
            >
              <g className="animate-wave-drift">
                <path
                  d="M -20 4 Q -5 -2 10 4 T 40 4 T 70 4 T 100 4 L 100 96 L -20 96 Z"
                  fill={`url(#${gradId})`}
                />
              </g>
              <g className="animate-wave-drift-reverse" opacity="0.45">
                <path
                  d="M -20 6 Q -5 1 10 6 T 40 6 T 70 6 T 100 6 L 100 96 L -20 96 Z"
                  fill="#67E8F9"
                />
              </g>
            </g>
          </g>

          {/* Scale Ticks */}
          <line x1="12" y1="34" x2="18" y2="34" stroke="#0B3C49" strokeOpacity="0.3" strokeWidth="1.5" />
          <line x1="12" y1="54" x2="20" y2="54" stroke="#0B3C49" strokeOpacity="0.3" strokeWidth="1.5" />
          <line x1="12" y1="74" x2="18" y2="74" stroke="#0B3C49" strokeOpacity="0.3" strokeWidth="1.5" />
        </svg>

        <div className="pointer-events-none absolute inset-x-0 bottom-2 text-center">
          <span className="tabular-nums rounded-md bg-white/90 px-1.5 py-0.5 text-[10px] font-bold text-[#0B3C49] shadow-xs">
            {percentOfHouseholdAnnualNeedMet}%
          </span>
        </div>
      </div>

      {/* Tank Stats & Offset Bar */}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0B3C49]">
            <Droplets className="h-3.5 w-3.5 text-[#00B4D8]" />
            Sump &amp; Demand Offset
          </span>
          <span className="tabular-nums rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
            ~{equivalentSixKlTankers} tankers (6 kL)
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <p className="text-[10px] font-medium text-slate-500">
              Annual Harvest
            </p>
            <p className="tabular-nums font-bold text-[#0B3C49]">
              {fmt(annualHarvestableLiters)} L
            </p>
          </div>
          <div>
            <p className="text-[10px] font-medium text-slate-500">
              Recommended Sump
            </p>
            <p className="tabular-nums font-bold text-sky-700">
              {fmt(suggestedSumpCapacityLiters)} L
            </p>
          </div>
        </div>

        <div>
          <div className="mb-1 flex justify-between text-[10px]">
            <span className="text-slate-600">
              4-person annual demand (197,100 L)
            </span>
            <span className="tabular-nums font-bold text-[#0B3C49]">
              {percentOfHouseholdAnnualNeedMet}%
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0B3C49] via-[#00B4D8] to-[#10B981] transition-all duration-700 ease-out"
              style={{
                width: `${Math.min(100, percentOfHouseholdAnnualNeedMet)}%`,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

interface RoiPaybackTimelineBarProps {
  totalRetrofitCostInr: number;
  monthlyMonetarySavingsInr: number;
  paybackMonths: number;
  threeYearNetSavingsInr: number;
}

/**
 * Visual 36-month payback timeline bar showing upfront hardware CapEx (₹),
 * break-even month marker, and cumulative net savings (₹).
 */
export function RoiPaybackTimelineBar({
  totalRetrofitCostInr,
  monthlyMonetarySavingsInr,
  paybackMonths,
  threeYearNetSavingsInr,
}: RoiPaybackTimelineBarProps) {
  const horizonMonths = Math.max(24, Math.min(36, Math.ceil(paybackMonths * 1.6)));
  const breakEvenPct = Math.max(
    6,
    Math.min(92, Math.round((paybackMonths / horizonMonths) * 100))
  );

  return (
    <div className="rounded-xl border border-cyan-900/10 bg-white/80 p-3 backdrop-blur-sm">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 font-semibold text-[#0B3C49]">
          <TrendingUp className="h-3.5 w-3.5 text-[#10B981]" />
          Payback &amp; 3-Year Savings Timeline
        </span>
        <span className="tabular-nums rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-800">
          Break-even: {paybackMonths} mo
        </span>
      </div>

      {/* Timeline Track */}
      <div className="relative pt-5 pb-1">
        {/* Break-even Pin */}
        <div
          className="absolute top-0 z-10 flex -translate-x-1/2 flex-col items-center"
          style={{ left: `${breakEvenPct}%` }}
        >
          <span className="whitespace-nowrap rounded bg-[#0B3C49] px-1.5 py-0.5 text-[9px] font-bold text-white tabular-nums shadow-xs">
            Mo {paybackMonths}
          </span>
          <span className="h-3 w-0.5 bg-[#0B3C49]" />
        </div>

        <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-700"
            style={{ width: `${breakEvenPct}%` }}
            title={`CapEx recovery period: ₹${fmt(totalRetrofitCostInr)}`}
          />
          <div
            className="h-full flex-1 bg-gradient-to-r from-[#00B4D8] to-[#10B981] transition-all duration-700"
            title={`Net savings zone: ₹${fmt(threeYearNetSavingsInr)}`}
          />
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        <span>
          CapEx:{" "}
          <strong className="tabular-nums text-slate-900">
            ₹{fmt(totalRetrofitCostInr)}
          </strong>
        </span>
        <span>
          Monthly:{" "}
          <strong className="tabular-nums text-sky-700">
            +₹{fmt(monthlyMonetarySavingsInr)}/mo
          </strong>
        </span>
        <span>
          3-Yr Net:{" "}
          <strong className="tabular-nums text-emerald-700">
            ₹{fmt(threeYearNetSavingsInr)}
          </strong>
        </span>
      </div>
    </div>
  );
}

interface ReadinessScoreRingProps {
  completedCount: number;
  totalCount: number;
  progressPercent: number;
  modeLabel: string;
}

/**
 * Animated circular Water-Smart Readiness Score ring for the Audit Checklist tab.
 */
export function ReadinessScoreRing({
  completedCount,
  totalCount,
  progressPercent,
  modeLabel,
}: ReadinessScoreRingProps) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressPercent / 100);

  let milestone = "Start Your Audit";
  let badgeTone = "bg-slate-100 text-slate-700";
  if (progressPercent === 100) {
    milestone = "Leak-Free Ready — 100% Checked";
    badgeTone = "bg-emerald-100 text-emerald-800";
  } else if (progressPercent >= 60) {
    milestone = "Hydro-Smart Momentum";
    badgeTone = "bg-sky-100 text-[#0B3C49]";
  } else if (progressPercent > 0) {
    milestone = "First Leaks Checked";
    badgeTone = "bg-amber-100 text-amber-900";
  }

  return (
    <div className="flex items-center gap-3.5">
      <div className="relative h-14 w-14 shrink-0">
        <svg viewBox="0 0 60 60" className="h-full w-full -rotate-90">
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="6"
          />
          <circle
            cx="30"
            cy="30"
            r={radius}
            fill="none"
            stroke={progressPercent === 100 ? "#10B981" : "#00B4D8"}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            className="transition-all duration-500 ease-out"
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="tabular-nums text-xs font-bold text-[#0B3C49]">
            {progressPercent}%
          </span>
        </div>
      </div>

      <div className="min-w-0 flex-1">
        <p className="font-display text-xs font-bold text-[#0B3C49]">
          {modeLabel}
        </p>
        <p className="tabular-nums text-[11px] text-slate-600">
          {completedCount} of {totalCount} checks verified
        </p>
        <span
          className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badgeTone}`}
        >
          {progressPercent === 100 ? (
            <Award className="h-3 w-3" />
          ) : (
            <CheckCircle2 className="h-3 w-3" />
          )}
          {milestone}
        </span>
      </div>
    </div>
  );
}
