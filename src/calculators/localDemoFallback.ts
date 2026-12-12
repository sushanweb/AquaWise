import {
  RAINFALL_PRESETS,
  type PersonaMode,
} from "@/knowledge-base/waterGuidelines";
import {
  calculateInstitutionalFixtureRoi,
  calculateRainwaterHarvesting,
  calculateWaterSavings,
  SQFT_TO_SQM,
  type AnyToolResult,
  type RoofType,
} from "@/calculators/waterCalculators";

export interface LocalDemoResponse {
  markdown: string;
  toolResults: AnyToolResult[];
}

function formatInr(amount: number): string {
  return `₹${amount.toLocaleString("en-IN")}`;
}

function formatLiters(liters: number): string {
  return `${liters.toLocaleString("en-IN")} L`;
}

export function runLocalDemoAssistant(
  prompt: string,
  mode: PersonaMode
): LocalDemoResponse {
  const lower = prompt.toLowerCase();
  const toolResults: AnyToolResult[] = [];

  // 1. Detect Rainwater Harvesting intent
  if (
    lower.includes("rainwater") ||
    lower.includes("rwh") ||
    lower.includes("roof") ||
    lower.includes("sq.ft") ||
    lower.includes("sqft") ||
    lower.includes("sq.m") ||
    lower.includes("sqm")
  ) {
    const matchedCity = RAINFALL_PRESETS.find((preset) =>
      lower.includes(preset.city.toLowerCase().split(" ")[0])
    );

    const sqftMatch = lower.match(/([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*ft|sqft)/i);
    const sqmMatch = lower.match(/([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*m|sqm|m2)/i);
    const rainMatch = lower.match(/([\d,]+(?:\.\d+)?)\s*mm/i);

    let roofSqm = 111.48;
    let roofSqft: number | undefined = 1200;

    if (sqmMatch) {
      roofSqm = parseFloat(sqmMatch[1].replace(/,/g, ""));
      roofSqft = Math.round(roofSqm / SQFT_TO_SQM);
    } else if (sqftMatch) {
      roofSqft = parseFloat(sqftMatch[1].replace(/,/g, ""));
      roofSqm = Math.round(roofSqft * SQFT_TO_SQM * 100) / 100;
    } else if (mode === "institution") {
      roofSqm = 2500;
      roofSqft = Math.round(roofSqm / SQFT_TO_SQM);
    }

    const annualRainfallMm = rainMatch
      ? parseFloat(rainMatch[1].replace(/,/g, ""))
      : matchedCity?.annualRainfallMm ?? (mode === "institution" ? 1400 : 970);

    let roofType: RoofType = "rcc_concrete";
    if (lower.includes("metal") || lower.includes("gi") || lower.includes("sheet")) {
      roofType = "metal_gi_sheet";
    } else if (lower.includes("mangalore") || lower.includes("tile")) {
      roofType = "mangalore_tiled";
    }

    const rwhResult = calculateRainwaterHarvesting({
      roof_area_sqm: roofSqm,
      roof_area_sqft: roofSqft,
      annual_rainfall_mm: annualRainfallMm,
      roof_type: roofType,
      city_label: matchedCity?.city ?? (mode === "institution" ? "Chennai" : "Bengaluru"),
    });
    toolResults.push(rwhResult);

    const markdown = `> **Local Deterministic Preview** — Powered by AquaWise CGWB/Jal Shakti calculators (configure \`GEMINI_API_KEY\` in \`.env.local\` for live Gemini conversational AI).

Based on your **${rwhResult.inputs.roof_area_sqft.toLocaleString("en-IN")} sq.ft (${rwhResult.inputs.roof_area_sqm} sq.m)** roof at **${rwhResult.inputs.annual_rainfall_mm.toLocaleString("en-IN")} mm/year** rainfall, your estimated annual harvestable yield is **${formatLiters(rwhResult.annualHarvestableLiters)}** (${rwhResult.equivalentSixKlTankers} standard 6,000 L tankers), covering **${rwhResult.percentOfHouseholdAnnualNeedMet}%** of a 4-person CPHEEO 135 LPCD household's annual water requirement.

### 3-Tier Implementation Roadmap
1. **Tier 1 — Zero-Cost Daily Habits:** Keep terrace roofs swept clean before the first pre-monsoon showers and verify rainwater downspouts are disconnected from stormwater/sewer drains.
2. **Tier 2 — Low-Cost Retrofits (Under ₹500–₹2,000):** Fit stainless-steel leaf mesh screens on roof outlets and install a PVC **first-flush diverter** (draining the initial 1–2 mm dust-heavy runoff).
3. **Tier 3 — Infrastructure & RWH Systems:** Route filtered water through a **sand-gravel-charcoal filter** into a **${formatLiters(rwhResult.suggestedSumpCapacityLiters)} storage sump** for direct non-potable reuse, with overflow directed to a **${rwhResult.suggestedRechargePit.dimensionsMeters} CGWB recharge pit**${matchedCity ? ` (${matchedCity.localBylawNote})` : ""}.`;

    return { markdown, toolResults };
  }

  // 2. Detect Institutional ROI intent
  if (
    lower.includes("roi") ||
    lower.includes("aerator") && mode === "institution" ||
    lower.includes("dual-flush") && mode === "institution" ||
    lower.includes("urinal") ||
    lower.includes("payback")
  ) {
    const aeratorMatch = lower.match(/(\d+)\s*(?:tap\s*)?aerator/i);
    const flushMatch = lower.match(/(\d+)\s*(?:dual[- ]?flush)/i);
    const costMatch = lower.match(/₹?\s*(\d+)\s*(?:per\s*1,?000|\/\s*1,?000|kl)/i);
    const waterCost = costMatch ? parseInt(costMatch[1], 10) : 75;

    const aeratorResult = calculateInstitutionalFixtureRoi({
      fixture_count: aeratorMatch ? parseInt(aeratorMatch[1], 10) : 40,
      fixture_type: "tap_aerator",
      daily_uses_per_fixture: 25,
      water_cost_per_1000_liters_inr: waterCost,
    });
    toolResults.push(aeratorResult);

    if (flushMatch) {
      const flushResult = calculateInstitutionalFixtureRoi({
        fixture_count: parseInt(flushMatch[1], 10),
        fixture_type: "dual_flush_retrofit",
        daily_uses_per_fixture: 20,
        water_cost_per_1000_liters_inr: waterCost,
      });
      toolResults.push(flushResult);
    }

    const totalDaily = toolResults.reduce(
      (sum, item) =>
        item.toolName === "calculate_institutional_fixture_roi"
          ? sum + item.dailyWaterSavedLiters
          : sum,
      0
    );
    const totalAnnualInr = toolResults.reduce(
      (sum, item) =>
        item.toolName === "calculate_institutional_fixture_roi"
          ? sum + item.annualMonetarySavingsInr
          : sum,
      0
    );

    const markdown = `> **Local Deterministic Preview** — Computed with AquaWise institutional ROI tools (add \`GEMINI_API_KEY\` in \`.env.local\` for live Gemini AI).

Retrofitting your institutional washrooms delivers **${formatLiters(totalDaily)}/day** in immediate savings (**${formatInr(totalAnnualInr)}/year** at ₹${waterCost}/1,000 L).

### 3-Tier Action Plan for Institutions
1. **Tier 1 — Zero-Cost Daily Habits:** Run weekly cistern dye leak checks and adjust main isolation valves during non-working hours/weekends.
2. **Tier 2 — Low-Cost Retrofits (Under ₹500–₹2,000):** Deploy **4 L/min foam-flow tap aerators** (₹150/unit — typically pays back in < 1 month) and **3L/6L dual-flush kits** (₹1,800/unit).
3. **Tier 3 — Infrastructure & Greywater Systems:** Add block-wise sub-metering, sensor urinals, and **purple dual-piping** fed by treated STP greywater for flushing and landscaping.`;

    return { markdown, toolResults };
  }

  // 3. Detect Water Footprint / Savings intent
  if (
    lower.includes("calculate") ||
    lower.includes("savings") ||
    lower.includes("family") ||
    lower.includes("shower") ||
    lower.includes("bucket") ||
    lower.includes("footprint")
  ) {
    const peopleMatch = lower.match(/(\d+)\s*(?:people|persons|occupants|members|users|students)/i);
    const showerMatch = lower.match(/(\d+)\s*(?:-|\s)?minute/i);
    const flushMatch = lower.match(/(\d+)\s*(?:toilet\s*)?flush/i);
    const washMatch = lower.match(/(\d+)\s*(?:top-?load|front-?load|washing|loads)/i);

    const savingsResult = calculateWaterSavings({
      mode,
      occupants_or_users: peopleMatch ? parseInt(peopleMatch[1], 10) : mode === "household" ? 4 : 150,
      shower_or_bucket_minutes_per_day: showerMatch ? parseInt(showerMatch[1], 10) : mode === "household" ? 8 : 2,
      toilet_flushes_per_day: flushMatch ? parseInt(flushMatch[1], 10) : mode === "household" ? 5 : 3,
      washing_machine_loads_per_week: washMatch ? parseInt(washMatch[1], 10) : mode === "household" ? 4 : 0,
      uses_aerators_and_low_flow: lower.includes("already use") || lower.includes("with aerator"),
    });
    toolResults.push(savingsResult);

    const markdown = `> **Local Deterministic Preview** — Computed against the **CPHEEO 135 LPCD** urban water benchmark (add \`GEMINI_API_KEY\` in \`.env.local\` for live Gemini AI).

Your current usage is **${savingsResult.currentLpcd} LPCD** (${formatLiters(savingsResult.currentDailyLiters)}/day) compared to the **${savingsResult.cpheeoBenchmarkLpcd} LPCD** CPHEEO benchmark. Upgrading fixtures saves **${formatLiters(savingsResult.monthlySavingsLiters)}/month** — worth **${formatInr(savingsResult.estimatedMonthlySavingsInr)}/month** (or up to **${formatInr(savingsResult.tankerRateMonthlySavingsInr)}/month** if offset against private water tankers).

### 3-Tier Conservation Plan
1. **Tier 1 — Zero-Cost Daily Habits:** Switch from an 8-minute shower (~76 L) to a **19 L bucket bath** (saves ~57 L per bath), turn off taps while soaping/brushing, and run washing machines only on full loads.
2. **Tier 2 — Low-Cost Retrofits (Under ₹500–₹2,000):** Install **5.5 L/min low-flow showerheads**, **3–4.5 L/min tap aerators** (₹150 each), and dual-flush cistern kits or a 1.5 L displacement bottle in single-flush tanks.
3. **Tier 3 — Infrastructure & Greywater/RWH:** Reuse RO reject water (typically 2–3 L wasted per 1 L purified) for mopping/plants, and connect rooftop rainwater to an underground sump or borewell recharge pit.`;

    return { markdown, toolResults };
  }

  // 4. General Grounded Policy / Audit / Checklist response
  const markdown =
    mode === "household"
      ? `> **Local Deterministic Preview** — Grounded in CPHEEO, CGWB/Jal Shakti & BWSSB standards (add \`GEMINI_API_KEY\` in \`.env.local\` for live Gemini AI).

### Household Water Conservation Blueprint (135 LPCD Benchmark)
Under **CPHEEO** norms, urban domestic demand averages **135 LPCD**: Bathing (55 L), Flushing (30 L), Washing Clothes (20 L), Cleaning (20 L), and Cooking/Drinking (10 L).

1. **Tier 1 — Zero-Cost Daily Habits:**
   - Use a **20 L bucket** instead of an open 9.5 L/min shower to cut bathing water by 60–70%.
   - Perform the **15-minute food-color cistern leak test** and collect RO reject water for floor mopping.
2. **Tier 2 — Low-Cost Retrofits (Under ₹500–₹2,000):**
   - Fit EPA WaterSense-grade **3–5.5 L/min tap aerators** (₹150 each) and **dual-flush 3L/6L cistern kits** (₹1,800).
   - Check overhead tank **float valves** to stop silent daytime overflows.
3. **Tier 3 — Infrastructure & RWH Systems:**
   - Under **BWSSB (Bengaluru)** norms, RWH is mandatory for plots ≥ 1,200 sq.ft (new) / ≥ 2,400 sq.ft (existing). Use a **leaf mesh + first-flush diverter + sand-gravel-charcoal filter** feeding a storage sump and borewell recharge pit.`
      : `> **Local Deterministic Preview** — Grounded in CPHEEO, CGWB/Jal Shakti & EPA WaterSense institutional standards (add \`GEMINI_API_KEY\` in \`.env.local\` for live Gemini AI).

### Institutional Water Audit & Conservation Plan
For campuses, IT parks, and hospitals, target **45 LPCD** (day schools/offices) or **135 LPCD** (hostels):

1. **Tier 1 — Zero-Cost Daily Habits:**
   - Schedule overnight **11 PM – 5 AM sump meter checks** to detect underground main leaks immediately.
   - Train housekeeping staff on dry-mopping/trigger-nozzle hose discipline and early-morning garden watering.
2. **Tier 2 — Low-Cost Retrofits (Under ₹500–₹2,000):**
   - Standardize **tap aerators (₹150)** across all washbasins and **dual-flush kits (₹1,800)** across washrooms (typical payback: 1–4 months at ₹60–₹100/kL tanker rates).
3. **Tier 3 — Infrastructure & Greywater/RWH Systems:**
   - Implement **sub-metering** by block, **sensor/waterless urinals (₹4,500)**, **purple dual-piping** using treated **STP greywater** for toilet flushing and HVAC cooling towers, and **CGWB deep recharge shafts** for large campus roofs.`;

  return { markdown, toolResults };
}
