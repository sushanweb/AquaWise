"use client";

import React, { useState } from "react";
import {
  Building2,
  Droplets,
  Home,
  Info,
  LogOut,
  Mail,
  PanelRightClose,
  PanelRightOpen,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import type { AuthUserSession } from "@/backend/services/authService";
import {
  CPHEEO_135_LPCD_BREAKDOWN,
  INSTITUTIONAL_LPCD_BENCHMARKS,
  type PersonaMode,
} from "@/knowledge-base/waterGuidelines";

interface HeaderProps {
  mode: PersonaMode;
  onModeChange: (mode: PersonaMode) => void;
  isDesktopPanelOpen: boolean;
  onToggleDesktopPanel: () => void;
  onOpenMobileTools: () => void;
  apiConfigured: boolean | null;
  demoModeEnabled: boolean;
  user?: AuthUserSession | null;
  onSignOut?: () => void;
}

export function Header({
  mode,
  onModeChange,
  isDesktopPanelOpen,
  onToggleDesktopPanel,
  onOpenMobileTools,
  apiConfigured,
  demoModeEnabled,
  user,
  onSignOut,
}: HeaderProps) {
  const [showBenchmarkInfo, setShowBenchmarkInfo] = useState(false);

  const isHousehold = mode === "household";

  return (
    <header className="sticky top-0 z-30 border-b border-cyan-900/10 bg-white/85 backdrop-blur-md">
      {/* Ambient GPU-Accelerated SVG Water Wave Mesh Backdrop */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden opacity-45"
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="animate-wave-drift h-full w-[112%] -ml-[6%]"
        >
          <defs>
            <linearGradient id="header-wave-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#00B4D8" stopOpacity="0.14" />
              <stop offset="50%" stopColor="#10B981" stopOpacity="0.10" />
              <stop offset="100%" stopColor="#0B3C49" stopOpacity="0.12" />
            </linearGradient>
          </defs>
          <path
            d="M0,64 C240,108 480,24 720,64 C960,104 1200,28 1440,64 L1440,120 L0,120 Z"
            fill="url(#header-wave-grad)"
          />
        </svg>
      </div>

      <div className="relative mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        {/* Brand Identity */}
        <div className="flex items-center gap-3">
          <div
            className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-colors duration-300 ${
              isHousehold
                ? "bg-gradient-to-br from-[#0B3C49] via-[#0F5E6E] to-[#10B981] shadow-emerald-600/20"
                : "bg-gradient-to-br from-[#0B3C49] via-[#0E5469] to-[#00B4D8] shadow-[#00B4D8]/25"
            }`}
          >
            <Droplets className="h-5 w-5" strokeWidth={2.2} />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-[#10B981]" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display text-lg font-bold tracking-tight text-[#0B3C49] sm:text-xl">
                AquaWise
              </h1>

              {/* Urban Benchmark Info Badge */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowBenchmarkInfo((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-full border border-cyan-900/15 bg-cyan-50/90 px-2.5 py-0.5 text-xs font-semibold text-[#0B3C49] tabular-nums transition hover:border-[#00B4D8] hover:bg-cyan-100"
                  aria-label="Urban water benchmark 135 LPCD details"
                  aria-expanded={showBenchmarkInfo}
                >
                  <Info className="h-3.5 w-3.5 text-[#00B4D8]" />
                  <span>135 LPCD</span>
                </button>

                {showBenchmarkInfo && (
                  <div className="fixed left-4 right-4 top-16 z-50 rounded-2xl border border-cyan-900/15 bg-white/95 p-4 shadow-xl backdrop-blur-md sm:absolute sm:left-0 sm:right-auto sm:top-8 sm:w-80">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="font-display text-xs font-bold uppercase tracking-wider text-[#0B3C49]">
                        CPHEEO Urban Benchmark
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowBenchmarkInfo(false)}
                        className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                        aria-label="Close benchmark info"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <p className="mb-3 text-xs leading-relaxed text-slate-600">
                      India&apos;s CPHEEO standard allocates{" "}
                      <strong className="tabular-nums text-[#0B3C49]">
                        135 Liters Per Capita Per Day (LPCD)
                      </strong>{" "}
                      for urban domestic water supply:
                    </p>
                    <div className="space-y-1.5">
                      {CPHEEO_135_LPCD_BREAKDOWN.map((item) => (
                        <div
                          key={item.activity}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="text-slate-700">{item.activity}</span>
                          <span className="tabular-nums font-semibold text-[#0B3C49]">
                            {item.liters} L ({item.sharePercent}%)
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="mt-3 border-t border-slate-100 pt-2.5">
                      <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Institutional References
                      </p>
                      <div className="space-y-1">
                        {INSTITUTIONAL_LPCD_BENCHMARKS.slice(0, 3).map((b) => (
                          <div
                            key={b.facility}
                            className="flex items-center justify-between text-[11px] text-slate-600"
                          >
                            <span>{b.facility}</span>
                            <span className="tabular-nums font-medium text-slate-800">
                              {b.lpcd} LPCD
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
            <p className="text-xs text-slate-600">
              Intelligent Water Conservation Assistant
            </p>
          </div>
        </div>

        {/* Right Controls: Status + Animated Segmented Persona Switcher + Drawer Toggle */}
        <div className="flex items-center gap-2 sm:gap-3">
          {apiConfigured !== null && (
            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold xl:inline-flex ${
                apiConfigured
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  : demoModeEnabled
                  ? "border border-cyan-200 bg-cyan-50 text-[#0B3C49]"
                  : "border border-amber-200 bg-amber-50 text-amber-900"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  apiConfigured
                    ? "bg-[#10B981]"
                    : demoModeEnabled
                    ? "bg-[#00B4D8]"
                    : "bg-amber-500"
                }`}
              />
              {apiConfigured
                ? "Gemini Live"
                : demoModeEnabled
                ? "Local Demo Active"
                : "API Key Needed"}
            </span>
          )}

          {/* Animated Segmented Pill Persona Mode Switcher */}
          <div
            role="group"
            aria-label="Conservation persona mode"
            className="relative grid grid-cols-2 rounded-xl border border-cyan-900/15 bg-slate-100/90 p-1"
          >
            {/* Sliding Active Pill Indicator */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-0.25rem)] rounded-lg shadow-sm transition-transform duration-300 ease-out ${
                isHousehold
                  ? "translate-x-0 bg-gradient-to-r from-[#0B3C49] to-[#0F6466]"
                  : "translate-x-full bg-gradient-to-r from-[#0B3C49] to-[#0077B6]"
              }`}
            />

            <button
              type="button"
              onClick={() => onModeChange("household")}
              data-testid="mode-household"
              aria-pressed={isHousehold}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 sm:px-3.5 sm:text-sm ${
                isHousehold
                  ? "text-white"
                  : "text-slate-700 hover:text-[#0B3C49]"
              }`}
            >
              <Home className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Household</span>
            </button>

            <button
              type="button"
              onClick={() => onModeChange("institution")}
              data-testid="mode-institution"
              aria-pressed={!isHousehold}
              className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 sm:px-3.5 sm:text-sm ${
                !isHousehold
                  ? "text-white"
                  : "text-slate-700 hover:text-[#0B3C49]"
              }`}
            >
              <Building2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Institution</span>
            </button>
          </div>

          {/* Mobile Tools Drawer Button */}
          <button
            type="button"
            onClick={onOpenMobileTools}
            data-testid="mobile-tools-toggle"
            className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-900/15 bg-cyan-50/90 px-3 py-2 text-xs font-semibold text-[#0B3C49] transition hover:bg-cyan-100 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#00B4D8]" />
            <span>Tools</span>
          </button>

          {/* Desktop Collapse/Expand Tools Panel */}
          <button
            type="button"
            onClick={onToggleDesktopPanel}
            title={
              isDesktopPanelOpen ? "Collapse tools panel" : "Expand tools panel"
            }
            className="hidden items-center gap-1.5 rounded-xl border border-cyan-900/15 bg-white/90 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#00B4D8] hover:text-[#0B3C49] lg:inline-flex"
          >
            {isDesktopPanelOpen ? (
              <>
                <PanelRightClose className="h-4 w-4 text-[#00B4D8]" />
                <span>Hide Tools</span>
              </>
            ) : (
              <>
                <PanelRightOpen className="h-4 w-4 text-[#00B4D8]" />
                <span>Show Tools</span>
              </>
            )}
          </button>

          {/* Signed-in User Badge & Sign Out */}
          {user && (
            <div className="flex items-center gap-1.5 rounded-xl border border-cyan-900/15 bg-[#F4F8F9] py-1 pr-1 pl-2.5">
              <span
                data-testid="signed-in-badge"
                title={user.identifier}
                className="inline-flex max-w-[140px] items-center gap-1.5 truncate text-xs font-semibold text-[#0B3C49] tabular-nums"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#00B4D8]" />
                <span className="truncate">{user.maskedIdentifier}</span>
              </span>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  data-testid="sign-out-btn"
                  title="Sign out"
                  className="inline-flex items-center gap-1 rounded-lg bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 shadow-2xs transition hover:bg-rose-50 hover:text-rose-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Contextual Active Persona Benchmark Strip */}
      <div
        data-testid="persona-benchmark-banner"
        className={`relative border-t px-4 py-1.5 text-[11px] transition-colors duration-300 sm:px-6 ${
          isHousehold
            ? "border-emerald-900/10 bg-emerald-50/70 text-[#0B3C49]"
            : "border-cyan-900/10 bg-sky-50/80 text-[#0B3C49]"
        }`}
      >
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Sparkles
              className={`h-3 w-3 shrink-0 ${
                isHousehold ? "text-[#10B981]" : "text-[#00B4D8]"
              }`}
            />
            {isHousehold ? (
              <span>
                <strong>Household Mode:</strong> Benchmarked at{" "}
                <span className="tabular-nums font-semibold">135 LPCD</span>{" "}
                (CPHEEO) · Rooftop RWH (sq.ft/sq.m), low-flow retrofits &amp;
                BWSSB compliance
              </span>
            ) : (
              <span>
                <strong>Institution Mode:</strong> Benchmarked at{" "}
                <span className="tabular-nums font-semibold">45 LPCD</span>{" "}
                (Schools/Offices) &amp;{" "}
                <span className="tabular-nums font-semibold">135 LPCD</span>{" "}
                (Hostels) · Fixture ROI &amp; STP dual-piping
              </span>
            )}
          </span>
          <span className="hidden text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:inline">
            Units: Liters &amp; INR (₹)
          </span>
        </div>
      </div>
    </header>
  );
}
