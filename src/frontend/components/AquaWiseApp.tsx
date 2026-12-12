"use client";

import React, { useEffect, useState } from "react";
import type { AuthUserSession } from "@/backend/services/authService";
import type { PersonaMode } from "@/knowledge-base/waterGuidelines";
import { runLocalDemoAssistant } from "@/calculators/localDemoFallback";
import {
  SQFT_TO_SQM,
  type AnyToolResult,
  type InstitutionalFixtureRoiInput,
  type RainwaterHarvestingInput,
  type WaterSavingsInput,
} from "@/calculators/waterCalculators";
import {
  ChatPanel,
  type ChatMessage,
  type PinnedAdviceItem,
} from "@/frontend/components/ChatPanel";
import { Header } from "@/frontend/components/Header";
import {
  ToolsPanel,
  type FootprintSubMode,
  type ToolTab,
} from "@/frontend/components/ToolsPanel";

interface AquaWiseAppProps {
  user?: AuthUserSession | null;
  onSignOut?: () => void;
}

export function AquaWiseApp({ user, onSignOut }: AquaWiseAppProps) {
  const [mode, setMode] = useState<PersonaMode>("household");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [interactionId, setInteractionId] = useState<string | null>(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [demoModeEnabled, setDemoModeEnabled] = useState(false);
  const [pinnedAdvice, setPinnedAdvice] = useState<PinnedAdviceItem[]>([]);

  // Right / Drawer Panel state
  const [isDesktopPanelOpen, setIsDesktopPanelOpen] = useState(true);
  const [isMobileToolsOpen, setIsMobileToolsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<ToolTab>("footprint");
  const [footprintSubMode, setFootprintSubMode] =
    useState<FootprintSubMode>("usage");
  const [lastSyncedTool, setLastSyncedTool] = useState<string | null>(null);

  const [savingsInput, setSavingsInput] = useState<WaterSavingsInput>({
    mode: "household",
    occupants_or_users: 4,
    shower_or_bucket_minutes_per_day: 8,
    toilet_flushes_per_day: 5,
    washing_machine_loads_per_week: 4,
    uses_aerators_and_low_flow: false,
  });

  const [rwhInput, setRwhInput] = useState<RainwaterHarvestingInput>({
    roof_area_sqft: 1200,
    roof_area_sqm: Math.round(1200 * SQFT_TO_SQM * 100) / 100,
    annual_rainfall_mm: 970,
    roof_type: "rcc_concrete",
    city_label: "Bengaluru",
  });

  const [roiInput, setRoiInput] = useState<InstitutionalFixtureRoiInput>({
    fixture_count: 40,
    fixture_type: "tap_aerator",
    daily_uses_per_fixture: 25,
    water_cost_per_1000_liters_inr: 60,
  });

  useEffect(() => {
    let active = true;
    fetch("/api/chat")
      .then((res) => res.json())
      .then((data) => {
        if (active && typeof data?.configured === "boolean") {
          setApiConfigured(data.configured);
        }
      })
      .catch(() => {
        if (active) setApiConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleModeChange = (nextMode: PersonaMode) => {
    setMode(nextMode);
    setSavingsInput((prev) => ({
      ...prev,
      mode: nextMode,
      occupants_or_users: nextMode === "household" ? 4 : 150,
      shower_or_bucket_minutes_per_day: nextMode === "household" ? 8 : 2,
      toilet_flushes_per_day: nextMode === "household" ? 5 : 3,
      washing_machine_loads_per_week: nextMode === "household" ? 4 : 0,
    }));
    setFootprintSubMode(nextMode === "institution" ? "roi" : "usage");
  };

  const syncPanelFromToolResult = (
    result: AnyToolResult,
    openPanel = false
  ) => {
    setLastSyncedTool(result.toolName);
    if (result.toolName === "calculate_water_savings") {
      setSavingsInput(result.inputs);
      setActiveTab("footprint");
      setFootprintSubMode("usage");
    } else if (result.toolName === "calculate_rainwater_harvesting") {
      setRwhInput(result.inputs);
      setActiveTab("rwh");
    } else if (result.toolName === "calculate_institutional_fixture_roi") {
      setRoiInput(result.inputs);
      setActiveTab("footprint");
      setFootprintSubMode("roi");
    }
    if (openPanel) {
      setIsDesktopPanelOpen(true);
      setIsMobileToolsOpen(true);
    }
  };

  const handleTogglePinAdvice = (msg: ChatMessage) => {
    setPinnedAdvice((prev) => {
      if (prev.some((item) => item.id === msg.id)) {
        return prev.filter((item) => item.id !== msg.id);
      }
      const firstLine =
        msg.content
          .split("\n")
          .map((l) => l.replace(/^[#>*\s-]+/, "").trim())
          .find(Boolean) || "Water Conservation Advice";
      return [
        ...prev,
        {
          id: msg.id,
          title: firstLine.slice(0, 68),
          content: msg.content,
          mode,
        },
      ];
    });
  };

  const handleRemovePinnedAdvice = (id: string) => {
    setPinnedAdvice((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearChat = () => {
    setMessages([]);
    setInteractionId(null);
    setLastSyncedTool(null);
  };

  const handleSendMessage = async (prompt: string) => {
    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now() + 1}`;

    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: "user", content: prompt },
      { id: assistantMsgId, role: "assistant", content: "", toolResults: [] },
    ]);
    setIsLoading(true);

    // Explicit offline demo mode when user enables it without an API key
    if (demoModeEnabled && apiConfigured === false) {
      await new Promise((r) => setTimeout(r, 250));
      const demo = runLocalDemoAssistant(prompt, mode);
      demo.toolResults.forEach((tr) => syncPanelFromToolResult(tr, false));
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content: demo.markdown,
                toolResults: demo.toolResults,
              }
            : m
        )
      );
      setIsLoading(false);
      return;
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: prompt,
          mode,
          previousInteractionId: interactionId,
        }),
      });

      if (!response.ok) {
        const errPayload = await response.json().catch(() => ({}));
        if (errPayload?.error === "MISSING_API_KEY") {
          setApiConfigured(false);
        }
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  isError: true,
                  content:
                    errPayload?.message ||
                    "Unable to reach AquaWise AI service right now.",
                }
              : m
          )
        );
        setIsLoading(false);
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("Streaming response body is unavailable.");
      }

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const rawEvent of events) {
          const line = rawEvent
            .split("\n")
            .find((l) => l.startsWith("data: "));
          if (!line) continue;

          let data: {
            type?: string;
            text?: string;
            toolName?: string;
            result?: AnyToolResult;
            interactionId?: string | null;
            message?: string;
          };
          try {
            data = JSON.parse(line.slice(6));
          } catch {
            continue;
          }

          if (data.type === "text_delta" && data.text) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      activeToolCall: null,
                      content: m.content + data.text,
                    }
                  : m
              )
            );
          } else if (data.type === "tool_call") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, activeToolCall: data.toolName }
                  : m
              )
            );
          } else if (data.type === "tool_result" && data.result) {
            const toolRes = data.result as AnyToolResult;
            syncPanelFromToolResult(toolRes, false);
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      activeToolCall: null,
                      toolResults: [...(m.toolResults ?? []), toolRes],
                    }
                  : m
              )
            );
          } else if (data.type === "done") {
            if (data.interactionId) {
              setInteractionId(data.interactionId);
            }
          } else if (data.type === "error") {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? {
                      ...m,
                      isError: true,
                      activeToolCall: null,
                      content:
                        m.content ||
                        data.message ||
                        "An error occurred while generating the response.",
                    }
                  : m
              )
            );
          }
        }
      }
    } catch (err) {
      const errorText =
        err instanceof Error ? err.message : "Network connection failed.";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                isError: true,
                activeToolCall: null,
                content: errorText,
              }
            : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="hydro-canvas-bg flex h-dvh flex-col overflow-hidden">
      <Header
        mode={mode}
        onModeChange={handleModeChange}
        isDesktopPanelOpen={isDesktopPanelOpen}
        onToggleDesktopPanel={() => setIsDesktopPanelOpen((prev) => !prev)}
        onOpenMobileTools={() => setIsMobileToolsOpen(true)}
        apiConfigured={apiConfigured}
        demoModeEnabled={demoModeEnabled}
        user={user}
        onSignOut={onSignOut}
      />

      <main className="mx-auto flex min-h-0 w-full max-w-[1600px] flex-1 overflow-hidden">
        <ChatPanel
          mode={mode}
          messages={messages}
          isLoading={isLoading}
          apiConfigured={apiConfigured}
          demoModeEnabled={demoModeEnabled}
          pinnedAdvice={pinnedAdvice}
          onTogglePinAdvice={handleTogglePinAdvice}
          onRemovePinnedAdvice={handleRemovePinnedAdvice}
          onEnableDemoMode={() => setDemoModeEnabled(true)}
          onSendMessage={handleSendMessage}
          onClearChat={handleClearChat}
          onInspectToolResult={(result) =>
            syncPanelFromToolResult(result, true)
          }
        />

        <ToolsPanel
          mode={mode}
          activeTab={activeTab}
          onTabChange={setActiveTab}
          footprintSubMode={footprintSubMode}
          onFootprintSubModeChange={setFootprintSubMode}
          savingsInput={savingsInput}
          onSavingsInputChange={setSavingsInput}
          rwhInput={rwhInput}
          onRwhInputChange={setRwhInput}
          roiInput={roiInput}
          onRoiInputChange={setRoiInput}
          lastSyncedTool={lastSyncedTool}
          isDesktopOpen={isDesktopPanelOpen}
          isMobileOpen={isMobileToolsOpen}
          onCloseMobile={() => setIsMobileToolsOpen(false)}
        />
      </main>
    </div>
  );
}
