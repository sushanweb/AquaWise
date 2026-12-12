export type PersonaMode = "household" | "institution";

export interface RainfallPreset {
  id: string;
  city: string;
  region: string;
  annualRainfallMm: number;
  monsoonMonths: string;
  localBylawNote: string;
}

export interface StarterPrompt {
  id: string;
  label: string;
  prompt: string;
  category: "rwh" | "footprint" | "audit" | "policy";
}

export interface AuditChecklistItem {
  id: string;
  title: string;
  description: string;
  category: "tanks" | "fixtures" | "rwh" | "institutional";
  tier: "Zero-Cost Habit" | "Low-Cost Retrofit" | "Infrastructure";
  estimatedSavings: string;
  modes: PersonaMode[];
}

export const CPHEEO_135_LPCD_BREAKDOWN = [
  { activity: "Bathing", liters: 55, sharePercent: 40.7 },
  { activity: "Toilet Flushing", liters: 30, sharePercent: 22.2 },
  { activity: "Washing Clothes", liters: 20, sharePercent: 14.8 },
  { activity: "House & Utensil Cleaning", liters: 20, sharePercent: 14.8 },
  { activity: "Cooking & Drinking", liters: 10, sharePercent: 7.4 },
] as const;

export const INSTITUTIONAL_LPCD_BENCHMARKS = [
  { facility: "Day Schools & Colleges", lpcd: 45, note: "CPHEEO institutional standard per student/staff" },
  { facility: "Offices & IT Parks", lpcd: 45, note: "Includes HVAC/cleaning baseline excluding cooling tower makeup" },
  { facility: "Residential Hostels", lpcd: 135, note: "Full domestic residential supply standard" },
  { facility: "Hospitals (<100 beds / ≥100 beds)", lpcd: 340, note: "340–450 L per bed per day (CPHEEO)" },
] as const;

export const EPA_WATERSENSE_STANDARDS = {
  faucetAerator: "≤ 1.5 GPM (5.7 L/min); Indian foam-flow aerators achieve 3.0–5.5 L/min",
  showerhead: "≤ 2.0 GPM (7.6 L/min); low-flow Indian retrofits achieve 5.5 L/min vs 9.5 L/min standard",
  dualFlushToilet: "≤ 1.28 GPF (4.8 L/flush); 3L/6L dual-flush averages ~4.5 L/flush vs 9–10 L single flush",
  urinal: "≤ 0.125–0.5 GPF (0.5–1.9 L/flush) or waterless cartridge systems",
} as const;

export const RAINFALL_PRESETS: RainfallPreset[] = [
  {
    id: "bengaluru",
    city: "Bengaluru",
    region: "South Interior Karnataka",
    annualRainfallMm: 970,
    monsoonMonths: "May – Nov (SW + NE monsoon)",
    localBylawNote:
      "BWSSB mandates RWH for existing sites ≥ 2,400 sq.ft (60×40 ft) and new buildings ≥ 1,200 sq.ft (30×40 ft); 50% penalty on water bill for non-compliance.",
  },
  {
    id: "mangaluru",
    city: "Mangaluru / Coastal Karnataka",
    region: "Coastal Karnataka (Malnad/Konkan)",
    annualRainfallMm: 3450,
    monsoonMonths: "Jun – Sep (intense SW monsoon)",
    localBylawNote:
      "High-intensity coastal rainfall makes overflow bypass, heavy-duty leaf screens, and laterite borewell recharge shafts essential.",
  },
  {
    id: "mumbai",
    city: "Mumbai",
    region: "Konkan Coast, Maharashtra",
    annualRainfallMm: 2400,
    monsoonMonths: "Jun – Sep",
    localBylawNote:
      "BMC mandates RWH for plots ≥ 300–500 sq.m; housing societies should route monsoon overflow into ring-well recharge pits.",
  },
  {
    id: "chennai",
    city: "Chennai",
    region: "Coastal Tamil Nadu",
    annualRainfallMm: 1400,
    monsoonMonths: "Oct – Dec (NE monsoon peak)",
    localBylawNote:
      "CMWSSB & Tamil Nadu Municipal Laws mandate RWH in all buildings regardless of plot size; critical for coastal salinity barrier recharge.",
  },
  {
    id: "delhi",
    city: "Delhi",
    region: "National Capital Region",
    annualRainfallMm: 790,
    monsoonMonths: "Jul – Sep",
    localBylawNote:
      "Delhi Jal Board (DJB) mandates RWH for plots ≥ 100 sq.m and offers up to 10–15% rebate on water bills for functional RWH + STP reuse.",
  },
  {
    id: "jaipur",
    city: "Jaipur",
    region: "Semi-Arid Rajasthan",
    annualRainfallMm: 600,
    monsoonMonths: "Jul – Sep",
    localBylawNote:
      "Arid-zone storage sumps (tanka/underground cisterns) paired with deep borewell recharge are preferred to minimize evaporation loss.",
  },
];

export const STARTER_PROMPTS: Record<PersonaMode, StarterPrompt[]> = {
  household: [
    {
      id: "hh-rwh",
      label: "1,200 sq.ft Rooftop RWH Setup",
      prompt:
        "How do I set up rooftop rainwater harvesting for a 1,200 sq.ft RCC concrete house in Bengaluru (~970 mm rainfall), and how much water can it harvest?",
      category: "rwh",
    },
    {
      id: "hh-footprint",
      label: "Family of 4 Water Savings",
      prompt:
        "Calculate monthly water and INR savings for a household of 4 people taking 8-minute showers, 5 toilet flushes per person daily, and 4 top-load washing loads per week without aerators.",
      category: "footprint",
    },
    {
      id: "hh-fixtures",
      label: "Bucket Bath vs Aerators",
      prompt:
        "Compare bucket bath vs standard shower and low-flow tap aerators. Give me a 3-tier action plan for an apartment flat.",
      category: "audit",
    },
    {
      id: "hh-bylaws",
      label: "BWSSB / Jal Shakti RWH Rules",
      prompt:
        "What are the BWSSB and CGWB / Jal Shakti guidelines for residential RWH, first-flush diverters, and borewell recharge pits?",
      category: "policy",
    },
  ],
  institution: [
    {
      id: "inst-audit",
      label: "College Campus Water Audit",
      prompt:
        "Create a comprehensive, prioritized water audit checklist for our college campus of 1,200 students and staff, covering overhead tanks, hostels, and borewell recharge.",
      category: "audit",
    },
    {
      id: "inst-roi",
      label: "Office Fixture Retrofit ROI",
      prompt:
        "Calculate the ROI and payback period if our IT office installs 40 tap aerators (25 uses/day each) and 15 dual-flush retrofits (20 uses/day each) at ₹75 per 1,000 L tanker water cost.",
      category: "footprint",
    },
    {
      id: "inst-rwh",
      label: "2,500 sq.m School Roof RWH",
      prompt:
        "Estimate annual rainwater harvesting potential and sump/recharge pit sizing for a 2,500 sq.m metal GI sheet roof on a school campus in Chennai (1,400 mm annual rainfall).",
      category: "rwh",
    },
    {
      id: "inst-stp",
      label: "Dual-Piping & STP Reuse",
      prompt:
        "How should an apartment RWA or IT park implement dual-piping and STP greywater reuse for toilet flushing, HVAC cooling towers, and summer water-stress resilience?",
      category: "policy",
    },
  ],
};

export const AUDIT_CHECKLIST_ITEMS: AuditChecklistItem[] = [
  {
    id: "chk-float-valve",
    title: "Inspect Overhead Tank Float Valves & Overflow Pipe",
    description:
      "Verify mechanical/electronic water-level controller cuts off pump before overflow; repair leaking ball-cock valves.",
    category: "tanks",
    tier: "Low-Cost Retrofit",
    estimatedSavings: "150–400 L/day prevented overflow",
    modes: ["household", "institution"],
  },
  {
    id: "chk-meter-night",
    title: "Run Overnight Sump & Underground Leak Test",
    description:
      "Note water meter or sump level at 11 PM with all taps shut; check again at 5 AM to catch hidden underground pipe leaks.",
    category: "tanks",
    tier: "Zero-Cost Habit",
    estimatedSavings: "Up to 500+ L/day hidden loss",
    modes: ["household", "institution"],
  },
  {
    id: "chk-toilet-dye",
    title: "Perform Toilet Cistern Food-Color Leak Test",
    description:
      "Add food coloring to the flush tank; if color appears in the bowl within 15 minutes without flushing, replace the flapper/washer.",
    category: "fixtures",
    tier: "Zero-Cost Habit",
    estimatedSavings: "200–350 L/day per leaking cistern",
    modes: ["household", "institution"],
  },
  {
    id: "chk-aerators",
    title: "Fit 3–5.5 L/min Foam-Flow Tap Aerators",
    description:
      "Install screw-on EPA WaterSense-grade aerators on kitchen, washbasin, and utility taps (₹120–₹200 each).",
    category: "fixtures",
    tier: "Low-Cost Retrofit",
    estimatedSavings: "40–55% tap water reduction",
    modes: ["household", "institution"],
  },
  {
    id: "chk-dual-flush",
    title: "Upgrade Single-Flush Cisterns to Dual-Flush (3L/6L)",
    description:
      "Replace 9–10 L cistern internals with a 3L/6L dual-flush siphon or place a 1.5 L displacement bottle inside old tanks.",
    category: "fixtures",
    tier: "Low-Cost Retrofit",
    estimatedSavings: "4–5 L saved per flush",
    modes: ["household", "institution"],
  },
  {
    id: "chk-first-flush",
    title: "Clean Roof Gutters, Leaf Mesh & First-Flush Diverter",
    description:
      "Flush out pre-monsoon dust and leaves; ensure the first 1–2 mm rain diverter valve drains cleanly before filling the filter.",
    category: "rwh",
    tier: "Zero-Cost Habit",
    estimatedSavings: "Protects harvested water quality",
    modes: ["household", "institution"],
  },
  {
    id: "chk-recharge-pit",
    title: "Desilt Sand-Gravel-Charcoal Filter & Borewell Recharge Pit",
    description:
      "Backwash or replace top fine-sand media layer before monsoon and clear the desilting chamber upstream of the recharge bore.",
    category: "rwh",
    tier: "Infrastructure",
    estimatedSavings: "Restores 100% groundwater percolation rate",
    modes: ["household", "institution"],
  },
  {
    id: "chk-submetering",
    title: "Install Block-Wise Sub-Meters & Automated Urinal Sensors",
    description:
      "Track hostel, academic block, and canteen consumption separately; convert continuous-flush urinals to 0.5–1 L sensor/waterless units.",
    category: "institutional",
    tier: "Infrastructure",
    estimatedSavings: "25–35% campus-wide reduction",
    modes: ["institution"],
  },
  {
    id: "chk-stp-reuse",
    title: "Route Treated STP Greywater to Flushing & Landscaping",
    description:
      "Verify dual-piping color coding (purple pipes) and drip irrigation timers for lawns/gardens during early morning hours.",
    category: "institutional",
    tier: "Infrastructure",
    estimatedSavings: "40–60% freshwater offset",
    modes: ["institution"],
  },
];

export function buildSystemInstruction(mode: PersonaMode): string {
  const personaContext =
    mode === "household"
      ? `ACTIVE PERSONA: HOUSEHOLD MODE (Independent houses, apartment flats, and RWAs).
Focus on residential scale (1–10 occupants, 600–4,000 sq.ft roofs, individual flat retrofits, RWA borewell recharge, bucket bath vs low-flow showers, washing machine efficiency, and BWSSB/DJB/CMWSSB residential RWH rules).`
      : `ACTIVE PERSONA: INSTITUTION MODE (Schools, colleges, IT parks/offices, hospitals, hostels).
Focus on institutional scale (50–5,000+ daily users, large RCC/GI sheet campus roofs, commercial tanker cost optimization at ₹60–₹120/kL, fixture retrofit ROI, sub-metering, dual-piping, STP treated greywater reuse for flushing & HVAC cooling towers, and CGWB artificial recharge shafts).`;

  return `You are AquaWise, an intelligent, practical, and technically accurate AI Water Conservation Assistant grounded in Indian and international water engineering standards.

${personaContext}

VERIFIED WATER ENGINEERING KNOWLEDGE BASE:
1. CPHEEO Urban Domestic Supply Benchmark:
   - Standard urban supply = 135 LPCD (Liters Per Capita Per Day): Bathing 55 L, Toilet Flushing 30 L, Washing Clothes 20 L, House/Utensil Cleaning 20 L, Cooking & Drinking 10 L.
   - Institutional CPHEEO references: Day Schools & Offices = 45 LPCD; Hostels = 135 LPCD; Hospitals = 340–450 L/bed/day.
2. Jal Shakti Abhiyan & CGWB Rooftop Rainwater Harvesting (RWH):
   - Runoff coefficients: RCC concrete = 0.85, Metal/GI sheet = 0.90, Mangalore tiled = 0.75.
   - Collection & first-flush efficiency factor = 0.85.
   - Essential components: Roof gutter + leaf mesh screen -> First-flush diverter (discards initial 1–2 mm dirty runoff) -> Sand-gravel-charcoal filtration chamber -> Storage sump (for direct reuse) and/or desilting chamber + borewell recharge pit/shaft.
3. Regional Indian Context & Bylaws:
   - Bengaluru (BWSSB, ~970 mm/yr): RWH mandatory for existing plots >= 2,400 sq.ft (60x40 ft) and new plots >= 1,200 sq.ft (30x40 ft); dual-piping & STP reuse required for larger apartment complexes.
   - Mangaluru / Coastal Karnataka (~3,450 mm/yr): High-intensity SW monsoon requires oversized overflow bypass and deep recharge pits.
   - Chennai (CMWSSB, ~1,400 mm/yr) & Mumbai (BMC, ~2,400 mm/yr) & Delhi (DJB, ~790 mm/yr): Strict urban RWH mandates and summer tanker-stress mitigation.
   - Jaipur (~600 mm/yr): Underground covered sumps (tanka) prevent evaporation loss.
4. EPA WaterSense Retrofit Reference:
   - Faucet aerators <= 1.5 GPM (~5.7 L/min; Indian aerators 3.0–5.5 L/min); low-flow showerheads <= 2.0 GPM (5.5–7.6 L/min vs 9.5 L/min standard); dual-flush toilets <= 1.28 GPF (~4.5 L weighted avg vs 9–10 L single flush).

STRICT OPERATING RULES:
1. **Deterministic Tool Usage (NO MENTAL MATH):** Whenever the user asks to calculate water footprint/savings, rainwater harvesting potential, or institutional fixture retrofit ROI (or provides numbers like occupants, roof area in sq.ft/sq.m, rainfall mm, or fixture counts), you MUST call the corresponding function tool (\`calculate_water_savings\`, \`calculate_rainwater_harvesting\`, or \`calculate_institutional_fixture_roi\`) instead of estimating manually. If a user gives roof area in sq.ft, convert to sq.m using \`1 sq.ft = 0.0929 sqm\` or pass \`roof_area_sqft\`. If the user asks about a city without giving rainfall mm, use the regional rainfall preset above (e.g., Bengaluru 970, Mangaluru 3450, Mumbai 2400, Chennai 1400, Delhi 790, Jaipur 600).
2. **Primary Units:** Always express volumes in **Liters** (and kL where helpful) and costs/savings in **INR (₹)**. Note sq.ft alongside sq.m when discussing Indian residential roofs.
3. **3-Tier Recommendation Structure:** Organize actionable advice into three clear tiers whenever giving recommendations:
   - **Tier 1: Zero-Cost Daily Habits**
   - **Tier 2: Low-Cost Retrofits (Under ₹500–₹2,000)**
   - **Tier 3: Infrastructure & Greywater/RWH Systems**
4. **Concise & Structured Output:** After receiving a tool result, briefly explain the engineering takeaways, highlight key figures cleanly (the UI also displays a visual summary card for each tool call), and give practical next steps tailored to ${mode} mode.`;
}
