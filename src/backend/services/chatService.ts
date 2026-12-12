import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI } from "@google/genai";
import {
  buildSystemInstruction,
  type PersonaMode,
} from "@/knowledge-base/waterGuidelines";
import {
  calculateInstitutionalFixtureRoi,
  calculateRainwaterHarvesting,
  calculateWaterSavings,
  type AnyToolResult,
  type InstitutionalFixtureRoiInput,
  type RainwaterHarvestingInput,
  type WaterSavingsInput,
} from "@/calculators/waterCalculators";

/**
 * Backend Chat Service
 *
 * Orchestrates Gemini Interactions API streaming, deterministic water tool
 * function calling, transient 503 model fallback, and environment key validation.
 */

const DEFAULT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash";
const FALLBACK_MODEL = "gemini-3.5-flash-lite";

function isTransientCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("503") ||
    msg.toLowerCase().includes("high demand") ||
    msg.toLowerCase().includes("unavailable") ||
    msg.toLowerCase().includes("overloaded")
  );
}

function getConfiguredApiKey(): string | null {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key || key === "your_gemini_api_key_here") {
    return null;
  }
  return key;
}

const AQUAWISE_TOOLS = [
  {
    type: "function" as const,
    name: "calculate_water_savings",
    description:
      "Calculate current daily and monthly water consumption in Liters, compare per-capita usage (LPCD) against the CPHEEO 135 LPCD urban benchmark, and compute projected water savings (Liters/month) and water bill/tanker savings in INR (₹) from switching to low-flow aerators, dual-flush toilets, and efficient washers.",
    parameters: {
      type: "object",
      properties: {
        mode: {
          type: "string",
          enum: ["household", "institution"],
          description: "Active user persona mode.",
        },
        occupants_or_users: {
          type: "number",
          description:
            "Number of household occupants or daily institutional users (must be >= 1).",
        },
        shower_or_bucket_minutes_per_day: {
          type: "number",
          description:
            "Average bathing/shower minutes per person per day (e.g., 8 min). For bucket bath (~19 L), use ~2 minutes at standard 9.5 L/min.",
        },
        toilet_flushes_per_day: {
          type: "number",
          description: "Average toilet flushes per person per day (typically 4–6).",
        },
        washing_machine_loads_per_week: {
          type: "number",
          description:
            "Total washing machine loads per week across the household or facility (0 if not applicable).",
        },
        uses_aerators_and_low_flow: {
          type: "boolean",
          description:
            "Whether low-flow aerators, dual-flush cisterns, and water-efficient appliances are currently installed.",
        },
      },
      required: [
        "mode",
        "occupants_or_users",
        "shower_or_bucket_minutes_per_day",
        "toilet_flushes_per_day",
        "washing_machine_loads_per_week",
        "uses_aerators_and_low_flow",
      ],
    },
  },
  {
    type: "function" as const,
    name: "calculate_rainwater_harvesting",
    description:
      "Estimate annual rooftop rainwater harvesting potential in Liters using CGWB / Jal Shakti runoff coefficients and 0.85 collection/first-flush efficiency, plus suggested sump capacity, recharge pit dimensions, and percentage of a 4-person household annual water need met (135 LPCD). Supports sq.m or sq.ft (1 sq.ft = 0.0929 sqm).",
    parameters: {
      type: "object",
      properties: {
        roof_area_sqm: {
          type: "number",
          description:
            "Catchment roof area in square meters (if user provided sq.ft, multiply by 0.0929 or also pass roof_area_sqft).",
        },
        roof_area_sqft: {
          type: "number",
          description:
            "Optional catchment roof area in square feet if user specified sq.ft.",
        },
        annual_rainfall_mm: {
          type: "number",
          description:
            "Annual rainfall in millimeters (e.g., Bengaluru 970, Mangaluru 3450, Mumbai 2400, Chennai 1400, Delhi 790, Jaipur 600).",
        },
        roof_type: {
          type: "string",
          enum: ["rcc_concrete", "metal_gi_sheet", "mangalore_tiled"],
          description: "Roof surface material.",
        },
        city_label: {
          type: "string",
          description: "Optional city or region name for display.",
        },
      },
      required: ["roof_area_sqm", "annual_rainfall_mm", "roof_type"],
    },
  },
  {
    type: "function" as const,
    name: "calculate_institutional_fixture_roi",
    description:
      "Calculate daily and annual water savings (Liters), hardware retrofit cost in INR (₹), annual monetary savings in INR (₹), and payback period in months for institutional water-saving fixtures.",
    parameters: {
      type: "object",
      properties: {
        fixture_count: {
          type: "number",
          description: "Number of fixtures to retrofit.",
        },
        fixture_type: {
          type: "string",
          enum: ["tap_aerator", "dual_flush_retrofit", "sensor_urinal"],
          description: "Type of water-efficient fixture retrofit.",
        },
        daily_uses_per_fixture: {
          type: "number",
          description: "Estimated average uses per fixture per day.",
        },
        water_cost_per_1000_liters_inr: {
          type: "number",
          description:
            "Blended municipal/tanker water cost in INR per 1,000 Liters (default 60 INR).",
        },
      },
      required: ["fixture_count", "fixture_type", "daily_uses_per_fixture"],
    },
  },
];

function executeTool(name: string, args: Record<string, unknown>): AnyToolResult {
  switch (name) {
    case "calculate_water_savings":
      return calculateWaterSavings(args as unknown as WaterSavingsInput);
    case "calculate_rainwater_harvesting":
      return calculateRainwaterHarvesting(
        args as unknown as RainwaterHarvestingInput
      );
    case "calculate_institutional_fixture_roi":
      return calculateInstitutionalFixtureRoi(
        args as unknown as InstitutionalFixtureRoiInput
      );
    default:
      throw new Error(`Unknown tool requested: ${name}`);
  }
}

interface PendingFunctionCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
  argumentsBuffer: string;
}

/**
 * Returns non-sensitive configuration status for `/api/chat` GET requests.
 */
export function handleChatStatusGet(): NextResponse {
  const configured = Boolean(getConfiguredApiKey());
  return NextResponse.json({
    configured,
    model: DEFAULT_MODEL,
  });
}

/**
 * Handles `/api/chat` POST requests with Gemini streaming & tool execution.
 */
export async function handleChatPost(req: NextRequest): Promise<Response> {
  const apiKey = getConfiguredApiKey();
  if (!apiKey) {
    return NextResponse.json(
      {
        error: "MISSING_API_KEY",
        message:
          "GEMINI_API_KEY is not configured. Add your Google AI Studio key to .env or .env.local and restart the server, or switch on Local Demo Mode to explore the deterministic calculators.",
      },
      { status: 503 }
    );
  }

  let body: {
    message?: string;
    mode?: PersonaMode;
    previousInteractionId?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_JSON", message: "Invalid JSON request payload." },
      { status: 400 }
    );
  }

  const userMessage = body.message?.trim();
  if (!userMessage) {
    return NextResponse.json(
      { error: "EMPTY_MESSAGE", message: "Please enter a question or prompt." },
      { status: 400 }
    );
  }

  const mode: PersonaMode =
    body.mode === "institution" ? "institution" : "household";
  const systemInstruction = buildSystemInstruction(mode);
  const ai = new GoogleGenAI({ apiKey });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const sendEvent = (payload: Record<string, unknown>) => {
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
        );
      };

      try {
        let activeModel = DEFAULT_MODEL;
        let currentInteractionId: string | undefined =
          body.previousInteractionId || undefined;
        let nextInput:
          | string
          | Array<{
            type: "function_result";
            call_id: string;
            name: string;
            result: Record<string, unknown>;
          }> = userMessage;

        const maxToolHops = 5;

        for (let hop = 0; hop < maxToolHops; hop++) {
          let emittedAnyOutput = false;
          let completedCalls: PendingFunctionCall[] = [];

          const runStreamTurn = async (
            modelName: string,
            turnInput: typeof nextInput,
            prevId?: string
          ) => {
            const interactionStream = await ai.interactions.create({
              model: modelName,
              input: turnInput,
              system_instruction: systemInstruction,
              tools: AQUAWISE_TOOLS,
              stream: true,
              ...(prevId ? { previous_interaction_id: prevId } : {}),
            });

            const stepCalls = new Map<number, PendingFunctionCall>();
            const calls: PendingFunctionCall[] = [];
            const seenCallIds = new Set<string>();

            for await (const event of interactionStream) {
              if (event.event_type === "interaction.created") {
                currentInteractionId = event.interaction.id;
              } else if (event.event_type === "step.start") {
                if (event.step.type === "function_call") {
                  emittedAnyOutput = true;
                  stepCalls.set(event.index, {
                    id: event.step.id,
                    name: event.step.name,
                    arguments:
                      (event.step.arguments as Record<string, unknown>) ?? {},
                    argumentsBuffer: "",
                  });
                  sendEvent({
                    type: "tool_call",
                    toolName: event.step.name,
                    callId: event.step.id,
                  });
                }
              } else if (event.event_type === "step.delta") {
                if (event.delta.type === "text" && event.delta.text) {
                  emittedAnyOutput = true;
                  sendEvent({ type: "text_delta", text: event.delta.text });
                } else if (
                  event.delta.type === "arguments_delta" &&
                  event.delta.arguments
                ) {
                  const pending = stepCalls.get(event.index);
                  if (pending) {
                    pending.argumentsBuffer += event.delta.arguments;
                  }
                }
              } else if (event.event_type === "step.stop") {
                const pending = stepCalls.get(event.index);
                if (pending) {
                  if (pending.argumentsBuffer.trim()) {
                    try {
                      pending.arguments = JSON.parse(pending.argumentsBuffer);
                    } catch {
                      // Keep arguments from step.start / interaction.completed
                    }
                  }
                  if (!seenCallIds.has(pending.id)) {
                    seenCallIds.add(pending.id);
                    calls.push(pending);
                  }
                }
              } else if (event.event_type === "interaction.completed") {
                if (event.interaction?.id) {
                  currentInteractionId = event.interaction.id;
                }
                if (event.interaction?.steps) {
                  for (const step of event.interaction.steps) {
                    if (
                      step.type === "function_call" &&
                      !seenCallIds.has(step.id)
                    ) {
                      seenCallIds.add(step.id);
                      calls.push({
                        id: step.id,
                        name: step.name,
                        arguments:
                          (step.arguments as Record<string, unknown>) ?? {},
                        argumentsBuffer: "",
                      });
                    }
                  }
                }
              } else if (event.event_type === "error") {
                throw new Error(
                  event.error?.message || "Gemini stream returned an error."
                );
              }
            }

            return calls;
          };

          try {
            completedCalls = await runStreamTurn(
              activeModel,
              nextInput,
              currentInteractionId
            );
          } catch (turnErr) {
            if (
              !emittedAnyOutput &&
              activeModel !== FALLBACK_MODEL &&
              isTransientCapacityError(turnErr)
            ) {
              activeModel = FALLBACK_MODEL;
              currentInteractionId = undefined;
              completedCalls = await runStreamTurn(
                activeModel,
                typeof nextInput === "string" ? nextInput : userMessage,
                undefined
              );
            } else {
              throw turnErr;
            }
          }

          if (completedCalls.length === 0) {
            break;
          }

          const functionResults: Array<{
            type: "function_result";
            call_id: string;
            name: string;
            result: Record<string, unknown>;
          }> = [];

          for (const call of completedCalls) {
            const result = executeTool(call.name, call.arguments);
            sendEvent({
              type: "tool_result",
              toolName: call.name,
              callId: call.id,
              result,
            });
            functionResults.push({
              type: "function_result",
              call_id: call.id,
              name: call.name,
              result: result as unknown as Record<string, unknown>,
            });
          }

          nextInput = functionResults;
        }

        sendEvent({
          type: "done",
          interactionId: currentInteractionId ?? null,
          model: activeModel,
        });
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Unexpected Gemini API error.";
        sendEvent({
          type: "error",
          message,
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
