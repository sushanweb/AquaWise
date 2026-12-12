"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  ClipboardCheck,
  CloudRain,
  Gauge,
  RotateCcw,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import {
  AUDIT_CHECKLIST_ITEMS,
  RAINFALL_PRESETS,
  type PersonaMode,
} from "@/knowledge-base/waterGuidelines";
import {
  calculateInstitutionalFixtureRoi,
  calculateRainwaterHarvesting,
  calculateWaterSavings,
  SQFT_TO_SQM,
  type InstitutionalFixtureRoiInput,
  type InstitutionalFixtureType,
  type RainwaterHarvestingInput,
  type RoofType,
  type WaterSavingsInput,
} from "@/calculators/waterCalculators";
import {
  LpcdBenchmarkGauge,
  ReadinessScoreRing,
  RoiPaybackTimelineBar,
  RwhSumpTankVisualizer,
} from "@/frontend/components/HydroVisuals";

export type ToolTab = "footprint" | "rwh" | "checklist";
export type FootprintSubMode = "usage" | "roi";

interface ToolsPanelProps {
  mode: PersonaMode;
  activeTab: ToolTab;
  onTabChange: (tab: ToolTab) => void;
  footprintSubMode: FootprintSubMode;
  onFootprintSubModeChange: (sub: FootprintSubMode) => void;
  savingsInput: WaterSavingsInput;
  onSavingsInputChange: (next: WaterSavingsInput) => void;
  rwhInput: RainwaterHarvestingInput;
  onRwhInputChange: (next: RainwaterHarvestingInput) => void;
  roiInput: InstitutionalFixtureRoiInput;
  onRoiInputChange: (next: InstitutionalFixtureRoiInput) => void;
  lastSyncedTool: string | null;
  isDesktopOpen: boolean;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

function fmt(num: number): string {
  return num.toLocaleString("en-IN");
}

export function ToolsPanel({
  mode,
  activeTab,
  onTabChange,
  footprintSubMode,
  onFootprintSubModeChange,
  savingsInput,
  onSavingsInputChange,
  rwhInput,
  onRwhInputChange,
  roiInput,
  onRoiInputChange,
  lastSyncedTool,
  isDesktopOpen,
  isMobileOpen,
  onCloseMobile,
}: ToolsPanelProps) {
  const [areaUnit, setAreaUnit] = useState<"sqft" | "sqm">("sqft");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("bengaluru");
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});

  const savingsResult = useMemo(
    () => calculateWaterSavings(savingsInput),
    [savingsInput]
  );

  const rwhResult = useMemo(
    () => calculateRainwaterHarvesting(rwhInput),
    [rwhInput]
  );

  const roiResult = useMemo(
    () => calculateInstitutionalFixtureRoi(roiInput),
    [roiInput]
  );

  const visibleChecklist = useMemo(
    () => AUDIT_CHECKLIST_ITEMS.filter((item) => item.modes.includes(mode)),
    [mode]
  );

  const completedCount = visibleChecklist.filter(
    (item) => checkedIds[item.id]
  ).length;
  const auditProgress =
    visibleChecklist.length > 0
      ? Math.round((completedCount / visibleChecklist.length) * 100)
      : 0;

  const activePreset = RAINFALL_PRESETS.find((p) => p.id === selectedPresetId);

  const displayedAreaValue =
    areaUnit === "sqft"
      ? rwhInput.roof_area_sqft ??
        Math.round(rwhInput.roof_area_sqm / SQFT_TO_SQM)
      : Math.round(rwhInput.roof_area_sqm * 100) / 100;

  const handleAreaChange = (val: number) => {
    const safeVal = Number.isFinite(val) && val >= 0 ? val : 0;
    if (areaUnit === "sqft") {
      onRwhInputChange({
        ...rwhInput,
        roof_area_sqft: safeVal,
        roof_area_sqm: Math.round(safeVal * SQFT_TO_SQM * 100) / 100,
      });
    } else {
      onRwhInputChange({
        ...rwhInput,
        roof_area_sqm: safeVal,
        roof_area_sqft: Math.round(safeVal / SQFT_TO_SQM),
      });
    }
  };

  const handlePresetSelect = (presetId: string) => {
    setSelectedPresetId(presetId);
    if (presetId === "custom") {
      onRwhInputChange({ ...rwhInput, city_label: "Custom Location" });
      return;
    }
    const found = RAINFALL_PRESETS.find((p) => p.id === presetId);
    if (found) {
      onRwhInputChange({
        ...rwhInput,
        annual_rainfall_mm: found.annualRainfallMm,
        city_label: found.city,
      });
    }
  };

  const toggleChecklistItem = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const panelBody = (
    <div className="flex h-full flex-col bg-white/85 backdrop-blur-md">
      {/* Panel Header & Tabs */}
      <div className="border-b border-cyan-900/10 px-4 pt-3 pb-0">
        <div className="mb-2.5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B3C49]">
              Interactive Conservation Tools
            </h2>
            {lastSyncedTool && (
              <p className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold text-sky-700">
                <Sparkles className="h-3 w-3 text-[#00B4D8]" />
                Live-synced from chat tool call
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 lg:hidden"
            aria-label="Close tools drawer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            data-testid="tab-footprint"
            onClick={() => onTabChange("footprint")}
            className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-2.5 text-xs font-semibold transition ${
              activeTab === "footprint"
                ? "border-[#00B4D8] text-[#0B3C49]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Footprint</span>
          </button>

          <button
            type="button"
            data-testid="tab-rwh"
            onClick={() => onTabChange("rwh")}
            className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-2.5 text-xs font-semibold transition ${
              activeTab === "rwh"
                ? "border-[#00B4D8] text-[#0B3C49]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <CloudRain className="h-3.5 w-3.5" />
            <span>RWH</span>
          </button>

          <button
            type="button"
            data-testid="tab-checklist"
            onClick={() => onTabChange("checklist")}
            className={`flex items-center justify-center gap-1.5 border-b-2 px-2 py-2.5 text-xs font-semibold transition ${
              activeTab === "checklist"
                ? "border-[#00B4D8] text-[#0B3C49]"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5" />
            <span className="tabular-nums">
              Audit ({completedCount}/{visibleChecklist.length})
            </span>
          </button>
        </div>
      </div>

      {/* Tab Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "footprint" && (
          <div className="space-y-4">
            {/* Sub-toggle between Footprint (135 LPCD) & Institutional Fixture ROI */}
            <div className="grid grid-cols-2 rounded-xl border border-cyan-900/10 bg-[#F4F8F9] p-1">
              <button
                type="button"
                data-testid="subtab-usage"
                onClick={() => onFootprintSubModeChange("usage")}
                className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                  footprintSubMode === "usage"
                    ? "bg-white text-[#0B3C49] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                135 LPCD Footprint
              </button>
              <button
                type="button"
                data-testid="subtab-roi"
                onClick={() => onFootprintSubModeChange("roi")}
                className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                  footprintSubMode === "roi"
                    ? "bg-white text-[#0B3C49] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Wrench className="h-3 w-3" />
                <span>Fixture ROI</span>
              </button>
            </div>

            {footprintSubMode === "usage" ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      {savingsInput.mode === "household"
                        ? "Occupants"
                        : "Daily Users"}
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={savingsInput.occupants_or_users}
                      onChange={(e) =>
                        onSavingsInputChange({
                          ...savingsInput,
                          occupants_or_users: Math.max(
                            1,
                            Number(e.target.value) || 1
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Shower min/day/person
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={savingsInput.shower_or_bucket_minutes_per_day}
                      onChange={(e) =>
                        onSavingsInputChange({
                          ...savingsInput,
                          shower_or_bucket_minutes_per_day: Math.max(
                            0,
                            Number(e.target.value) || 0
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Flushes/person/day
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={20}
                      value={savingsInput.toilet_flushes_per_day}
                      onChange={(e) =>
                        onSavingsInputChange({
                          ...savingsInput,
                          toilet_flushes_per_day: Math.max(
                            0,
                            Number(e.target.value) || 0
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Washer loads/week
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={savingsInput.washing_machine_loads_per_week}
                      onChange={(e) =>
                        onSavingsInputChange({
                          ...savingsInput,
                          washing_machine_loads_per_week: Math.max(
                            0,
                            Number(e.target.value) || 0
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-cyan-900/15 bg-[#F4F8F9]/90 px-3 py-2.5">
                  <span className="text-xs font-medium text-slate-700">
                    Already uses aerators &amp; low-flow fixtures
                  </span>
                  <input
                    type="checkbox"
                    checked={savingsInput.uses_aerators_and_low_flow}
                    onChange={(e) =>
                      onSavingsInputChange({
                        ...savingsInput,
                        uses_aerators_and_low_flow: e.target.checked,
                      })
                    }
                    className="h-4 w-4 rounded border-slate-300 accent-[#0B3C49]"
                  />
                </label>

                {/* Live Footprint Result Card with 135 LPCD Gauge */}
                <div className="space-y-3 rounded-2xl border border-cyan-900/15 bg-gradient-to-br from-cyan-50/70 to-white p-3.5">
                  <LpcdBenchmarkGauge
                    currentLpcd={savingsResult.currentLpcd}
                    projectedLpcd={savingsResult.projectedLpcd}
                    benchmarkLpcd={savingsResult.cpheeoBenchmarkLpcd}
                  />

                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-2.5">
                      <p className="text-[11px] font-medium text-emerald-900">
                        Monthly Savings
                      </p>
                      <p className="tabular-nums text-sm font-bold text-emerald-700">
                        {fmt(savingsResult.monthlySavingsLiters)} L
                      </p>
                    </div>
                    <div className="rounded-xl border border-cyan-900/10 bg-white p-2.5">
                      <p className="text-[11px] font-medium text-slate-600">
                        Bill / Tanker Saved
                      </p>
                      <p className="tabular-nums text-sm font-bold text-[#0B3C49]">
                        ₹{fmt(savingsResult.estimatedMonthlySavingsInr)}/mo
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1 border-t border-cyan-900/10 pt-2.5 text-[11px] text-slate-600">
                    <div className="flex justify-between">
                      <span>Bathing</span>
                      <span className="tabular-nums font-semibold text-slate-800">
                        {fmt(savingsResult.breakdown.bathingDailyLiters)} L/day
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Toilet Flushing</span>
                      <span className="tabular-nums font-semibold text-slate-800">
                        {fmt(savingsResult.breakdown.flushingDailyLiters)} L/day
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Laundry</span>
                      <span className="tabular-nums font-semibold text-slate-800">
                        {fmt(savingsResult.breakdown.laundryDailyLiters)} L/day
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cooking / Cleaning Baseline</span>
                      <span className="tabular-nums font-semibold text-slate-800">
                        {fmt(
                          savingsResult.breakdown.essentialBaselineDailyLiters
                        )}{" "}
                        L/day
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <label className="block">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Fixture Type
                  </span>
                  <select
                    value={roiInput.fixture_type}
                    onChange={(e) =>
                      onRoiInputChange({
                        ...roiInput,
                        fixture_type: e.target.value as InstitutionalFixtureType,
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                  >
                    <option value="tap_aerator">
                      Tap Aerator (₹150/unit)
                    </option>
                    <option value="dual_flush_retrofit">
                      Dual-Flush Cistern Kit (₹1,800/unit)
                    </option>
                    <option value="sensor_urinal">
                      Sensor Urinal Valve (₹4,500/unit)
                    </option>
                  </select>
                </label>

                <div className="grid grid-cols-3 gap-2.5">
                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Fixtures
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={roiInput.fixture_count}
                      onChange={(e) =>
                        onRoiInputChange({
                          ...roiInput,
                          fixture_count: Math.max(
                            1,
                            Number(e.target.value) || 1
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-2.5 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      Uses/day
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={roiInput.daily_uses_per_fixture}
                      onChange={(e) =>
                        onRoiInputChange({
                          ...roiInput,
                          daily_uses_per_fixture: Math.max(
                            1,
                            Number(e.target.value) || 1
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-2.5 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-semibold text-slate-600">
                      ₹ / 1,000 L
                    </span>
                    <input
                      type="number"
                      min={10}
                      value={roiInput.water_cost_per_1000_liters_inr ?? 60}
                      onChange={(e) =>
                        onRoiInputChange({
                          ...roiInput,
                          water_cost_per_1000_liters_inr: Math.max(
                            10,
                            Number(e.target.value) || 60
                          ),
                        })
                      }
                      className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-2.5 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                    />
                  </label>
                </div>

                <div className="space-y-3 rounded-2xl border border-cyan-900/15 bg-gradient-to-br from-cyan-50/70 to-white p-3.5">
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="rounded-xl border border-cyan-900/10 bg-white p-2.5">
                      <p className="text-[11px] text-slate-500">
                        Annual Water Saved
                      </p>
                      <p className="tabular-nums text-sm font-bold text-[#0B3C49]">
                        {fmt(roiResult.annualWaterSavedLiters)} L
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-2.5">
                      <p className="text-[11px] text-emerald-900">
                        Annual Savings
                      </p>
                      <p className="tabular-nums text-sm font-bold text-emerald-700">
                        ₹{fmt(roiResult.annualMonetarySavingsInr)}/yr
                      </p>
                    </div>
                  </div>

                  <RoiPaybackTimelineBar
                    totalRetrofitCostInr={roiResult.totalRetrofitCostInr}
                    monthlyMonetarySavingsInr={
                      roiResult.monthlyMonetarySavingsInr
                    }
                    paybackMonths={roiResult.paybackMonths}
                    threeYearNetSavingsInr={roiResult.threeYearNetSavingsInr}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === "rwh" && (
          <div className="space-y-4">
            {/* Regional City Presets */}
            <div>
              <span className="text-[11px] font-semibold text-slate-600">
                City Rainfall Preset (India)
              </span>
              <select
                data-testid="rwh-city-select"
                value={selectedPresetId}
                onChange={(e) => handlePresetSelect(e.target.value)}
                className="mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
              >
                {RAINFALL_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.city} ({preset.annualRainfallMm} mm/yr)
                  </option>
                ))}
                <option value="custom">Custom Rainfall (mm)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-slate-600">
                    Roof Area
                  </span>
                  <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-[10px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setAreaUnit("sqft")}
                      className={`rounded px-1.5 py-0.5 ${
                        areaUnit === "sqft"
                          ? "bg-white text-[#0B3C49] shadow-xs"
                          : "text-slate-500"
                      }`}
                    >
                      sq.ft
                    </button>
                    <button
                      type="button"
                      onClick={() => setAreaUnit("sqm")}
                      className={`rounded px-1.5 py-0.5 ${
                        areaUnit === "sqm"
                          ? "bg-white text-[#0B3C49] shadow-xs"
                          : "text-slate-500"
                      }`}
                    >
                      sq.m
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min={10}
                  data-testid="rwh-area-input"
                  value={displayedAreaValue}
                  onChange={(e) => handleAreaChange(Number(e.target.value))}
                  className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                />
              </div>

              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600">
                  Annual Rainfall (mm)
                </span>
                <input
                  type="number"
                  min={50}
                  data-testid="rwh-rainfall-input"
                  value={rwhInput.annual_rainfall_mm}
                  onChange={(e) => {
                    setSelectedPresetId("custom");
                    onRwhInputChange({
                      ...rwhInput,
                      annual_rainfall_mm: Math.max(
                        50,
                        Number(e.target.value) || 50
                      ),
                    });
                  }}
                  className="tabular-nums mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-1.5 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-[11px] font-semibold text-slate-600">
                Roof Material (CGWB Runoff Coefficient)
              </span>
              <select
                value={rwhInput.roof_type}
                onChange={(e) =>
                  onRwhInputChange({
                    ...rwhInput,
                    roof_type: e.target.value as RoofType,
                  })
                }
                className="mt-1 w-full rounded-lg border border-cyan-900/15 bg-[#F4F8F9] px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#00B4D8] focus:bg-white focus:outline-none"
              >
                <option value="rcc_concrete">RCC Concrete (0.85)</option>
                <option value="metal_gi_sheet">Metal / GI Sheet (0.90)</option>
                <option value="mangalore_tiled">Mangalore Tiled (0.75)</option>
              </select>
            </label>

            {/* Live RWH Output Card with Animated Sump Visualizer */}
            <div className="space-y-3 rounded-2xl border border-cyan-900/15 bg-gradient-to-br from-cyan-50/70 to-white p-3.5">
              <div className="flex items-baseline justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Annual Harvestable Yield
                  </p>
                  <p
                    data-testid="rwh-annual-yield"
                    className="tabular-nums font-display mt-0.5 text-2xl font-bold text-[#0B3C49]"
                  >
                    {fmt(rwhResult.annualHarvestableLiters)} L/yr
                  </p>
                </div>
                <span className="tabular-nums text-[11px] font-medium text-slate-600">
                  {fmt(rwhResult.inputs.roof_area_sqft)} sq.ft
                </span>
              </div>

              <RwhSumpTankVisualizer
                annualHarvestableLiters={rwhResult.annualHarvestableLiters}
                suggestedSumpCapacityLiters={
                  rwhResult.suggestedSumpCapacityLiters
                }
                percentOfHouseholdAnnualNeedMet={
                  rwhResult.percentOfHouseholdAnnualNeedMet
                }
                equivalentSixKlTankers={rwhResult.equivalentSixKlTankers}
              />

              <div className="grid grid-cols-2 gap-2.5">
                <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/70 p-2.5">
                  <p className="text-[11px] text-emerald-900">Recharge Pit</p>
                  <p className="tabular-nums text-xs font-bold text-emerald-700">
                    {rwhResult.suggestedRechargePit.dimensionsMeters}
                  </p>
                </div>
                <div className="rounded-xl border border-cyan-900/10 bg-white p-2.5">
                  <p className="text-[11px] text-slate-500">Est. Value</p>
                  <p className="tabular-nums text-xs font-bold text-sky-700">
                    ₹{fmt(rwhResult.estimatedAnnualValueInr)}/yr
                  </p>
                </div>
              </div>

              {activePreset && (
                <p className="rounded-xl border border-cyan-900/10 bg-cyan-50/80 p-2.5 text-[11px] leading-relaxed text-[#0B3C49]">
                  <strong>{activePreset.city} Note:</strong>{" "}
                  {activePreset.localBylawNote}
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === "checklist" && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-cyan-900/15 bg-gradient-to-br from-cyan-50/80 to-white p-3.5">
              <div className="flex items-start justify-between gap-2">
                <ReadinessScoreRing
                  completedCount={completedCount}
                  totalCount={visibleChecklist.length}
                  progressPercent={auditProgress}
                  modeLabel={
                    mode === "household"
                      ? "Household Water-Smart Score"
                      : "Campus Water-Smart Score"
                  }
                />
                {completedCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setCheckedIds({})}
                    title="Reset checklist"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-slate-700"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2.5">
              {visibleChecklist.map((item) => {
                const checked = Boolean(checkedIds[item.id]);
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`checklist-item-${item.id}`}
                    onClick={() => toggleChecklistItem(item.id)}
                    className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition ${
                      checked
                        ? "border-emerald-200 bg-emerald-50/60"
                        : "border-cyan-900/10 bg-white hover:border-[#00B4D8]"
                    }`}
                  >
                    {checked ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#10B981]" />
                    ) : (
                      <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <div className="min-w-0 flex-1">
                      <span
                        className={`text-xs font-semibold ${
                          checked
                            ? "text-emerald-900 line-through"
                            : "text-slate-800"
                        }`}
                      >
                        {item.title}
                      </span>
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                        {item.description}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#0B3C49]">
                          {item.tier}
                        </span>
                        <span className="tabular-nums rounded-md bg-cyan-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-800">
                          {item.estimatedSavings}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Side Panel */}
      {isDesktopOpen && (
        <aside
          data-testid="desktop-tools-panel"
          className="hidden h-full w-[405px] shrink-0 border-l border-cyan-900/10 bg-white/85 backdrop-blur-md lg:flex lg:flex-col xl:w-[445px]"
        >
          {panelBody}
        </aside>
      )}

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={onCloseMobile}
        >
          <aside
            data-testid="mobile-tools-drawer"
            className="h-full w-full max-w-md bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {panelBody}
          </aside>
        </div>
      )}
    </>
  );
}
