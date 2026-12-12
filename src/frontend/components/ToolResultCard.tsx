"use client";

import React from "react";
import {
  ArrowUpRight,
  CloudRain,
  Droplet,
  Gauge,
  IndianRupee,
  Wrench,
} from "lucide-react";
import type { AnyToolResult } from "@/calculators/waterCalculators";
import {
  LpcdBenchmarkGauge,
  RoiPaybackTimelineBar,
  RwhSumpTankVisualizer,
} from "@/frontend/components/HydroVisuals";

interface ToolResultCardProps {
  result: AnyToolResult;
  onInspectInPanel?: (result: AnyToolResult) => void;
}

function fmt(num: number): string {
  return num.toLocaleString("en-IN");
}

export function ToolResultCard({
  result,
  onInspectInPanel,
}: ToolResultCardProps) {
  if (result.toolName === "calculate_water_savings") {
    return (
      <div
        data-testid="tool-card-water-savings"
        className="animate-card-rise mt-3 overflow-hidden rounded-2xl border border-cyan-900/15 bg-white/90 shadow-sm backdrop-blur-md"
      >
        <div className="flex items-center justify-between border-b border-cyan-900/10 bg-gradient-to-r from-[#0B3C49] to-[#0F5E6E] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            <Gauge className="h-4 w-4 text-[#00B4D8]" />
            <span>Water Footprint &amp; Savings Summary</span>
          </div>
          {onInspectInPanel && (
            <button
              type="button"
              onClick={() => onInspectInPanel(result)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
            >
              <span>Open in Calculator</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="space-y-3 p-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-xl border border-cyan-900/10 bg-[#F4F8F9]/90 p-2.5">
              <p className="text-[11px] font-medium text-slate-600">
                Current Usage
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-[#0B3C49]">
                {result.currentLpcd} LPCD
              </p>
              <p className="tabular-nums text-[11px] text-slate-500">
                {fmt(result.currentDailyLiters)} L/day
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-2.5">
              <p className="text-[11px] font-medium text-emerald-900">
                Monthly Savings
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-emerald-700">
                {fmt(result.monthlySavingsLiters)} L
              </p>
              <p className="tabular-nums text-[11px] text-emerald-800/80">
                {fmt(result.dailySavingsLiters)} L/day saved
              </p>
            </div>

            <div className="rounded-xl border border-cyan-900/10 bg-cyan-50/60 p-2.5">
              <p className="text-[11px] font-medium text-slate-600">
                Est. Bill Savings
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-sky-700">
                ₹{fmt(result.estimatedMonthlySavingsInr)}/mo
              </p>
              <p className="tabular-nums text-[11px] text-slate-500">
                ₹{fmt(result.tankerRateMonthlySavingsInr)}/mo tanker eq.
              </p>
            </div>

            <div className="rounded-xl border border-cyan-900/10 bg-[#F4F8F9]/90 p-2.5">
              <p className="text-[11px] font-medium text-slate-600">
                Projected LPCD
              </p>
              <p className="tabular-nums mt-0.5 text-base font-bold text-slate-800">
                {result.projectedLpcd} LPCD
              </p>
              <p className="tabular-nums text-[11px] text-slate-500">
                Target: {result.cpheeoBenchmarkLpcd} LPCD
              </p>
            </div>
          </div>

          <LpcdBenchmarkGauge
            currentLpcd={result.currentLpcd}
            projectedLpcd={result.projectedLpcd}
            benchmarkLpcd={result.cpheeoBenchmarkLpcd}
            compact
          />
        </div>
      </div>
    );
  }

  if (result.toolName === "calculate_rainwater_harvesting") {
    return (
      <div
        data-testid="tool-card-rwh"
        className="animate-card-rise mt-3 overflow-hidden rounded-2xl border border-cyan-900/15 bg-white/90 shadow-sm backdrop-blur-md"
      >
        <div className="flex items-center justify-between border-b border-cyan-900/10 bg-gradient-to-r from-[#0B3C49] to-[#0077B6] px-4 py-2.5 text-white">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
            <CloudRain className="h-4 w-4 text-[#67E8F9]" />
            <span>
              Rainwater Harvesting Potential
              {result.inputs.city_label ? ` — ${result.inputs.city_label}` : ""}
            </span>
          </div>
          {onInspectInPanel && (
            <button
              type="button"
              onClick={() => onInspectInPanel(result)}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
            >
              <span>Open in Calculator</span>
              <ArrowUpRight className="h-3 w-3" />
            </button>
          )}
        </div>

        <div className="space-y-3 p-4">
          <RwhSumpTankVisualizer
            annualHarvestableLiters={result.annualHarvestableLiters}
            suggestedSumpCapacityLiters={result.suggestedSumpCapacityLiters}
            percentOfHouseholdAnnualNeedMet={
              result.percentOfHouseholdAnnualNeedMet
            }
            equivalentSixKlTankers={result.equivalentSixKlTankers}
          />

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-cyan-900/10 bg-[#F4F8F9]/90 p-2.5">
              <p className="text-[11px] font-medium text-slate-600">
                Catchment Roof
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-[#0B3C49]">
                {fmt(result.inputs.roof_area_sqft)} sq.ft
              </p>
              <p className="tabular-nums text-[11px] text-slate-500">
                {result.inputs.roof_area_sqm} sq.m · C={result.runoffCoefficient}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-2.5">
              <p className="text-[11px] font-medium text-emerald-900">
                CGWB Recharge Pit
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-emerald-700">
                {result.suggestedRechargePit.dimensionsMeters}
              </p>
              <p className="tabular-nums text-[11px] text-emerald-800/80">
                {result.suggestedRechargePit.volumeCubicMeters} m³ filter pit
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-cyan-900/10 bg-cyan-50/60 p-2.5 sm:col-span-1">
              <p className="text-[11px] font-medium text-slate-600">
                Annual Value
              </p>
              <p className="tabular-nums mt-0.5 text-sm font-bold text-sky-700">
                ₹{fmt(result.estimatedAnnualValueInr)}/yr
              </p>
              <p className="tabular-nums text-[11px] text-slate-500">
                Peak: {fmt(result.monthlyPeakMonsoonLiters)} L/mo
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // calculate_institutional_fixture_roi
  return (
    <div
      data-testid="tool-card-institutional-roi"
      className="animate-card-rise mt-3 overflow-hidden rounded-2xl border border-cyan-900/15 bg-white/90 shadow-sm backdrop-blur-md"
    >
      <div className="flex items-center justify-between border-b border-cyan-900/10 bg-gradient-to-r from-[#0B3C49] to-[#134E5E] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
          <Wrench className="h-4 w-4 text-[#00B4D8]" />
          <span>
            Fixture Retrofit ROI — {result.inputs.fixture_count}×{" "}
            {result.fixtureLabel}
          </span>
        </div>
        {onInspectInPanel && (
          <button
            type="button"
            onClick={() => onInspectInPanel(result)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
          >
            <span>Open in Calculator</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        )}
      </div>

      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <div className="rounded-xl border border-cyan-900/10 bg-[#F4F8F9]/90 p-2.5">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600">
              <Droplet className="h-3 w-3 text-[#00B4D8]" />
              <span>Annual Saved</span>
            </div>
            <p className="tabular-nums mt-0.5 text-base font-bold text-[#0B3C49]">
              {fmt(result.annualWaterSavedLiters)} L
            </p>
            <p className="tabular-nums text-[11px] text-slate-500">
              {fmt(result.dailyWaterSavedLiters)} L/day
            </p>
          </div>

          <div className="rounded-xl border border-cyan-900/10 bg-[#F4F8F9]/90 p-2.5">
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-600">
              <IndianRupee className="h-3 w-3 text-slate-500" />
              <span>Retrofit Cost</span>
            </div>
            <p className="tabular-nums mt-0.5 text-base font-bold text-slate-800">
              ₹{fmt(result.totalRetrofitCostInr)}
            </p>
            <p className="tabular-nums text-[11px] text-slate-500">
              ₹{fmt(result.unitCostInr)} / unit
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-2.5">
            <p className="text-[11px] font-medium text-emerald-900">
              Annual Savings
            </p>
            <p className="tabular-nums mt-0.5 text-base font-bold text-emerald-700">
              ₹{fmt(result.annualMonetarySavingsInr)}/yr
            </p>
            <p className="tabular-nums text-[11px] text-emerald-800/80">
              @ ₹{result.inputs.water_cost_per_1000_liters_inr}/1,000 L
            </p>
          </div>

          <div className="rounded-xl border border-cyan-900/10 bg-cyan-50/60 p-2.5">
            <p className="text-[11px] font-medium text-slate-600">
              Payback Period
            </p>
            <p className="tabular-nums mt-0.5 text-base font-bold text-sky-700">
              {result.paybackMonths} months
            </p>
            <p className="tabular-nums text-[11px] text-slate-500">
              3-yr net: ₹{fmt(result.threeYearNetSavingsInr)}
            </p>
          </div>
        </div>

        <RoiPaybackTimelineBar
          totalRetrofitCostInr={result.totalRetrofitCostInr}
          monthlyMonetarySavingsInr={result.monthlyMonetarySavingsInr}
          paybackMonths={result.paybackMonths}
          threeYearNetSavingsInr={result.threeYearNetSavingsInr}
        />
      </div>
    </div>
  );
}
