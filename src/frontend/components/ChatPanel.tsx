"use client";

import React, { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  AlertTriangle,
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Bot,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  CloudRain,
  Copy,
  Droplets,
  Gauge,
  Loader2,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  User,
  Wrench,
  X,
} from "lucide-react";
import {
  STARTER_PROMPTS,
  type PersonaMode,
  type StarterPrompt,
} from "@/knowledge-base/waterGuidelines";
import type { AnyToolResult } from "@/calculators/waterCalculators";
import { ToolResultCard } from "@/frontend/components/ToolResultCard";

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  toolResults?: AnyToolResult[];
  activeToolCall?: string | null;
  isError?: boolean;
}

export interface PinnedAdviceItem {
  id: string;
  title: string;
  content: string;
  mode: PersonaMode;
}

interface ChatPanelProps {
  mode: PersonaMode;
  messages: ChatMessage[];
  isLoading: boolean;
  apiConfigured: boolean | null;
  demoModeEnabled: boolean;
  pinnedAdvice: PinnedAdviceItem[];
  onTogglePinAdvice: (message: ChatMessage) => void;
  onRemovePinnedAdvice: (id: string) => void;
  onEnableDemoMode: () => void;
  onSendMessage: (prompt: string) => void;
  onClearChat: () => void;
  onInspectToolResult: (result: AnyToolResult) => void;
}

const TOOL_LABELS: Record<string, string> = {
  calculate_water_savings: "Running CPHEEO 135 LPCD Water Savings Model",
  calculate_rainwater_harvesting: "Running Rainwater Harvesting Potential Model",
  calculate_institutional_fixture_roi: "Running Institutional Fixture ROI Model",
};

function getScenarioMeta(
  category: StarterPrompt["category"],
  mode: PersonaMode
): {
  icon: React.ReactNode;
  impactTag: string;
  tagStyle: string;
} {
  switch (category) {
    case "rwh":
      return {
        icon: <CloudRain className="h-4 w-4 text-[#00B4D8]" />,
        impactTag: "RWH Potential",
        tagStyle: "bg-cyan-50 text-[#0B3C49] border-cyan-200",
      };
    case "footprint":
      return mode === "household"
        ? {
            icon: <Gauge className="h-4 w-4 text-[#10B981]" />,
            impactTag: "Save up to 35% water",
            tagStyle: "bg-emerald-50 text-emerald-800 border-emerald-200",
          }
        : {
            icon: <Wrench className="h-4 w-4 text-[#10B981]" />,
            impactTag: "Fast ROI · < 3 mo payback",
            tagStyle: "bg-emerald-50 text-emerald-800 border-emerald-200",
          };
    case "audit":
      return {
        icon: <ClipboardCheck className="h-4 w-4 text-[#0B3C49]" />,
        impactTag: "3-Tier Action Plan",
        tagStyle: "bg-slate-100 text-[#0B3C49] border-slate-200",
      };
    case "policy":
    default:
      return {
        icon: <ShieldCheck className="h-4 w-4 text-sky-700" />,
        impactTag: mode === "household" ? "BWSSB & CGWB Rules" : "STP & Dual-Piping",
        tagStyle: "bg-sky-50 text-sky-900 border-sky-200",
      };
  }
}

export function ChatPanel({
  mode,
  messages,
  isLoading,
  apiConfigured,
  demoModeEnabled,
  pinnedAdvice,
  onTogglePinAdvice,
  onRemovePinnedAdvice,
  onEnableDemoMode,
  onSendMessage,
  onClearChat,
  onInspectToolResult,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showPinnedPlan, setShowPinnedPlan] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const starters = STARTER_PROMPTS[mode];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    onSendMessage(trimmed);
  };

  const handleCopyAdvice = async (msg: ChatMessage) => {
    if (!msg.content) return;
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  return (
    <section className="flex h-full min-h-0 flex-1 flex-col bg-transparent">
      {/* Missing API Key Banner */}
      {apiConfigured === false && !demoModeEnabled && (
        <div
          data-testid="missing-api-key-banner"
          className="mx-4 mt-4 flex flex-col gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-amber-950 shadow-sm backdrop-blur-md sm:mx-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="text-xs leading-relaxed sm:text-sm">
              <p className="font-semibold text-amber-900">
                <code>GEMINI_API_KEY</code> is not configured in{" "}
                <code>.env</code>
              </p>
              <p className="mt-0.5 text-amber-800">
                Add your Google AI Studio key to <code>.env</code> or{" "}
                <code>.env.local</code> to stream live Gemini responses, or
                enable Local Demo Mode to try the deterministic water
                calculators and tool cards offline.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onEnableDemoMode}
            data-testid="enable-demo-mode-btn"
            className="shrink-0 rounded-xl bg-[#0B3C49] px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#082c36]"
          >
            Enable Local Demo Mode
          </button>
        </div>
      )}

      {/* Local Demo Mode Active Bar */}
      {apiConfigured === false && demoModeEnabled && (
        <div className="mx-4 mt-3 flex items-center justify-between rounded-xl border border-cyan-900/15 bg-white/80 px-3.5 py-2 text-xs text-[#0B3C49] backdrop-blur-md sm:mx-6">
          <span className="flex items-center gap-2 font-medium">
            <Sparkles className="h-3.5 w-3.5 text-[#00B4D8]" />
            Local Deterministic Demo Active — using built-in CPHEEO &amp; CGWB
            calculators (set <code>GEMINI_API_KEY</code> for live Gemini AI).
          </span>
        </div>
      )}

      {/* Pinned Action Plan Bar */}
      {pinnedAdvice.length > 0 && (
        <div
          data-testid="pinned-action-plan-bar"
          className="mx-4 mt-3 rounded-2xl border border-emerald-200 bg-white/85 shadow-sm backdrop-blur-md sm:mx-6"
        >
          <button
            type="button"
            onClick={() => setShowPinnedPlan((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0B3C49]">
              <BookmarkCheck className="h-4 w-4 text-[#10B981]" />
              <span>Pinned Action Plan</span>
              <span className="tabular-nums rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                {pinnedAdvice.length}
              </span>
            </span>
            {showPinnedPlan ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {showPinnedPlan && (
            <div className="max-h-48 space-y-2 overflow-y-auto border-t border-emerald-100 px-4 py-3">
              {pinnedAdvice.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-3 rounded-xl border border-cyan-900/10 bg-[#F4F8F9] p-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-[#0B3C49] px-1.5 py-0.5 text-[10px] font-semibold uppercase text-white">
                        {item.mode}
                      </span>
                      <span className="truncate font-semibold text-[#0B3C49]">
                        {item.title}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                      {item.content.replace(/[#*`>]/g, "")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemovePinnedAdvice(item.id)}
                    aria-label="Remove pinned advice"
                    className="rounded-md p-1 text-slate-400 hover:bg-white hover:text-slate-700"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Chat Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
        {messages.length === 0 ? (
          <div className="mx-auto flex max-w-3xl flex-col items-center justify-center py-5 text-center sm:py-8">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0B3C49] via-[#0F5E6E] to-[#00B4D8] text-white shadow-lg shadow-[#00B4D8]/20">
              <Droplets className="h-7 w-7" />
            </div>
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-cyan-900/15 bg-white/85 px-3 py-1 text-xs font-semibold text-[#0B3C49] shadow-xs backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#00B4D8]" />
              {mode === "household"
                ? "Household & Apartment RWA Mode"
                : "Institution, Campus & Office Mode"}
            </span>
            <h2 className="font-display text-xl font-bold tracking-tight text-[#0B3C49] sm:text-2xl">
              {mode === "household"
                ? "Save Water, Cut Tanker Bills & Harvest Every Monsoon Drop"
                : "Audit Campus Water Use, Calculate Fixture ROI & Scale RWH"}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
              {mode === "household"
                ? "Ask AquaWise about CPHEEO 135 LPCD benchmarks, rooftop rainwater harvesting in sq.ft or sq.m, low-flow aerators, and BWSSB/Jal Shakti guidelines."
                : "Evaluate tap aerators, dual-flush & urinal retrofits in INR (₹), estimate large roof RWH yields, and design STP greywater dual-piping plans."}
            </p>

            {/* Visual Scenario Cards */}
            <div className="mt-7 grid w-full grid-cols-1 gap-3.5 text-left sm:grid-cols-2">
              {starters.map((starter) => {
                const meta = getScenarioMeta(starter.category, mode);
                return (
                  <button
                    key={starter.id}
                    type="button"
                    data-testid={`starter-chip-${starter.id}`}
                    onClick={() => onSendMessage(starter.prompt)}
                    disabled={isLoading}
                    className="group flex flex-col justify-between rounded-2xl border border-cyan-900/10 bg-white/85 p-4 shadow-sm backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:border-[#00B4D8] hover:bg-white hover:shadow-md disabled:opacity-50"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#F4F8F9] ring-1 ring-cyan-900/10 transition group-hover:bg-cyan-50">
                            {meta.icon}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.tagStyle}`}
                          >
                            {meta.impactTag}
                          </span>
                        </div>
                        <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#00B4D8]" />
                      </div>
                      <h3 className="font-display mt-3 text-sm font-bold text-[#0B3C49]">
                        {starter.label}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600 line-clamp-2">
                        {starter.prompt}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="mx-auto flex max-w-3xl flex-col gap-5">
            {messages.map((msg) => {
              const isPinned = pinnedAdvice.some((p) => p.id === msg.id);
              const isCopied = copiedId === msg.id;
              const hasFinishedContent =
                msg.role === "assistant" &&
                Boolean(msg.content) &&
                !msg.isError &&
                !msg.activeToolCall;

              return (
                <div
                  key={msg.id}
                  data-testid={`chat-message-${msg.role}`}
                  className={`animate-card-rise flex items-start gap-3 ${
                    msg.role === "user" ? "flex-row-reverse" : ""
                  }`}
                >
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl shadow-sm ${
                      msg.role === "user"
                        ? "bg-[#0B3C49] text-white"
                        : msg.isError
                        ? "bg-amber-100 text-amber-700"
                        : "bg-gradient-to-br from-[#0B3C49] to-[#00B4D8] text-white"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <User className="h-4 w-4" />
                    ) : (
                      <Bot className="h-4 w-4" />
                    )}
                  </div>

                  <div
                    className={`min-w-0 max-w-[90%] rounded-2xl px-4 py-3 shadow-sm ${
                      msg.role === "user"
                        ? "bg-gradient-to-br from-[#0B3C49] to-[#0F5E6E] text-white"
                        : msg.isError
                        ? "border border-amber-200 bg-amber-50/95 text-amber-950 backdrop-blur-md"
                        : "border border-cyan-900/10 bg-white/90 text-slate-800 backdrop-blur-md"
                    }`}
                  >
                    {msg.role === "user" ? (
                      <p className="whitespace-pre-wrap text-sm leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <>
                        {/* Live Tool Execution Pill with Shimmer */}
                        {msg.activeToolCall && (
                          <div
                            data-testid="live-tool-pill"
                            className="hydro-shimmer-track mb-2.5 inline-flex items-center gap-2 rounded-full border border-cyan-300/70 bg-cyan-50/90 px-3.5 py-1.5 text-xs font-semibold text-[#0B3C49]"
                          >
                            <Calculator className="h-3.5 w-3.5 animate-pulse text-[#00B4D8]" />
                            <span>
                              {TOOL_LABELS[msg.activeToolCall] ??
                                `Running ${msg.activeToolCall}`}
                              ...
                            </span>
                          </div>
                        )}

                        {msg.content ? (
                          <div className="aquawise-markdown">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>
                              {msg.content}
                            </ReactMarkdown>
                          </div>
                        ) : (
                          !msg.activeToolCall && (
                            <div className="flex items-center gap-2 text-xs text-slate-500">
                              <Loader2 className="h-4 w-4 animate-spin text-[#00B4D8]" />
                              <span>
                                AquaWise is analyzing water benchmarks...
                              </span>
                            </div>
                          )
                        )}

                        {msg.toolResults && msg.toolResults.length > 0 && (
                          <div className="space-y-3">
                            {msg.toolResults.map((toolRes, idx) => (
                              <ToolResultCard
                                key={`${msg.id}-tool-${idx}`}
                                result={toolRes}
                                onInspectInPanel={onInspectToolResult}
                              />
                            ))}
                          </div>
                        )}

                        {/* Assistant Message Quick Actions */}
                        {hasFinishedContent && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-cyan-900/10 pt-2.5">
                            <button
                              type="button"
                              onClick={() => handleCopyAdvice(msg)}
                              data-testid={`copy-advice-${msg.id}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-[#F4F8F9] px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition hover:border-[#00B4D8] hover:text-[#0B3C49]"
                            >
                              {isCopied ? (
                                <>
                                  <Check className="h-3 w-3 text-[#10B981]" />
                                  <span className="text-emerald-700">
                                    Copied
                                  </span>
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3 text-slate-500" />
                                  <span>Copy Advice</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => onTogglePinAdvice(msg)}
                              data-testid={`pin-advice-${msg.id}`}
                              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition ${
                                isPinned
                                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                                  : "border-slate-200 bg-[#F4F8F9] text-slate-700 hover:border-[#00B4D8] hover:text-[#0B3C49]"
                              }`}
                            >
                              {isPinned ? (
                                <>
                                  <BookmarkCheck className="h-3 w-3 text-[#10B981]" />
                                  <span>Pinned</span>
                                </>
                              ) : (
                                <>
                                  <Bookmark className="h-3 w-3 text-slate-500" />
                                  <span>Pin to Action Plan</span>
                                </>
                              )}
                            </button>

                            {msg.toolResults && msg.toolResults.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectToolResult(msg.toolResults![0])
                                }
                                className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-[#0B3C49] transition hover:bg-cyan-100"
                              >
                                <Calculator className="h-3 w-3 text-[#00B4D8]" />
                                <span>Open in Calculator</span>
                              </button>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={endRef} />
          </div>
        )}
      </div>

      {/* Bottom Composer */}
      <div className="border-t border-cyan-900/10 bg-white/85 px-4 py-3 backdrop-blur-md sm:px-6">
        <div className="mx-auto max-w-3xl">
          {messages.length > 0 && (
            <div className="mb-2 flex items-center justify-between gap-2 overflow-x-auto pb-1">
              <div className="flex items-center gap-1.5">
                {starters.slice(0, 2).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={isLoading}
                    onClick={() => onSendMessage(s.prompt)}
                    className="whitespace-nowrap rounded-full border border-cyan-900/15 bg-[#F4F8F9] px-2.5 py-1 text-[11px] font-medium text-slate-700 transition hover:border-[#00B4D8] hover:bg-white hover:text-[#0B3C49] disabled:opacity-50"
                  >
                    + {s.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={onClearChat}
                disabled={isLoading}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
              >
                <RotateCcw className="h-3 w-3" />
                <span>New Chat</span>
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              data-testid="chat-input"
              placeholder={
                mode === "household"
                  ? "Ask about 1,200 sq.ft RWH, family water savings, or BWSSB rules..."
                  : "Ask about campus water audits, fixture ROI in ₹, or STP reuse..."
              }
              className="flex-1 rounded-xl border border-cyan-900/15 bg-[#F4F8F9] px-4 py-2.5 text-sm text-slate-900 placeholder-slate-500 outline-none transition focus:border-[#00B4D8] focus:bg-white focus:ring-2 focus:ring-[#00B4D8]/20"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              data-testid="chat-send-btn"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B3C49] to-[#0F5E6E] px-4 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Ask</span>
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
