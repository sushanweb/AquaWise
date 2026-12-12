import type { PersonaMode } from "@/knowledge-base/waterGuidelines";

export type RoofType = "rcc_concrete" | "metal_gi_sheet" | "mangalore_tiled";
export type InstitutionalFixtureType =
  | "tap_aerator"
  | "dual_flush_retrofit"
  | "sensor_urinal";

export interface WaterSavingsInput {
  mode: PersonaMode;
  occupants_or_users: number;
  shower_or_bucket_minutes_per_day: number;
  toilet_flushes_per_day: number;
  washing_machine_loads_per_week: number;
  uses_aerators_and_low_flow: boolean;
}

export interface WaterSavingsResult {
  toolName: "calculate_water_savings";
  inputs: WaterSavingsInput;
  currentDailyLiters: number;
  currentMonthlyLiters: number;
  projectedDailyLiters: number;
  projectedMonthlyLiters: number;
  dailySavingsLiters: number;
  monthlySavingsLiters: number;
  annualSavingsLiters: number;
  currentLpcd: number;
  projectedLpcd: number;
  cpheeoBenchmarkLpcd: number;
  benchmarkDeltaPercent: number;
  estimatedMonthlySavingsInr: number;
  estimatedAnnualSavingsInr: number;
  tankerRateMonthlySavingsInr: number;
  alreadyOptimized: boolean;
  breakdown: {
    bathingDailyLiters: number;
    flushingDailyLiters: number;
    laundryDailyLiters: number;
    essentialBaselineDailyLiters: number;
  };
}

export interface RainwaterHarvestingInput {
  roof_area_sqm: number;
  roof_area_sqft?: number;
  annual_rainfall_mm: number;
  roof_type: RoofType;
  city_label?: string;
}

export interface RainwaterHarvestingResult {
  toolName: "calculate_rainwater_harvesting";
  inputs: {
    roof_area_sqm: number;
    roof_area_sqft: number;
    annual_rainfall_mm: number;
    roof_type: RoofType;
    city_label?: string;
  };
  runoffCoefficient: number;
  collectionEfficiency: number;
  annualHarvestableLiters: number;
  monthlyPeakMonsoonLiters: number;
  suggestedSumpCapacityLiters: number;
  suggestedRechargePit: {
    dimensionsMeters: string;
    volumeCubicMeters: number;
    recommendation: string;
  };
  fourPersonHouseholdAnnualNeedLiters: number;
  percentOfHouseholdAnnualNeedMet: number;
  equivalentSixKlTankers: number;
  estimatedAnnualValueInr: number;
}

export interface InstitutionalFixtureRoiInput {
  fixture_count: number;
  fixture_type: InstitutionalFixtureType;
  daily_uses_per_fixture: number;
  water_cost_per_1000_liters_inr?: number;
}

export interface InstitutionalFixtureRoiResult {
  toolName: "calculate_institutional_fixture_roi";
  inputs: Required<InstitutionalFixtureRoiInput>;
  fixtureLabel: string;
  unitCostInr: number;
  waterSavedPerUseLiters: number;
  dailyWaterSavedLiters: number;
  monthlyWaterSavedLiters: number;
  annualWaterSavedLiters: number;
  totalRetrofitCostInr: number;
  monthlyMonetarySavingsInr: number;
  annualMonetarySavingsInr: number;
  paybackMonths: number;
  threeYearNetSavingsInr: number;
}

export type AnyToolResult =
  | WaterSavingsResult
  | RainwaterHarvestingResult
  | InstitutionalFixtureRoiResult;

export const SQFT_TO_SQM = 0.0929;
export const CPHEEO_HOUSEHOLD_LPCD = 135;
export const CPHEEO_INSTITUTION_LPCD = 45;
export const BLENDED_WATER_COST_PER_KL_INR = 60;
export const TANKER_WATER_COST_PER_KL_INR = 110;

const RUNOFF_COEFFICIENTS: Record<RoofType, number> = {
  rcc_concrete: 0.85,
  metal_gi_sheet: 0.9,
  mangalore_tiled: 0.75,
};

const FIXTURE_SPECS: Record<
  InstitutionalFixtureType,
  { label: string; unitCostInr: number; litersSavedPerUse: number }
> = {
  tap_aerator: {
    label: "Low-Flow Tap Aerator (4 L/min)",
    unitCostInr: 150,
    litersSavedPerUse: 3.0,
  },
  dual_flush_retrofit: {
    label: "Dual-Flush Cistern Retrofit Kit (3L/6L)",
    unitCostInr: 1800,
    litersSavedPerUse: 5.0,
  },
  sensor_urinal: {
    label: "Sensor / Low-Flow Urinal Valve",
    unitCostInr: 4500,
    litersSavedPerUse: 3.0,
  },
};

function clampPositive(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value < 0) return fallback;
  return value;
}

export function calculateWaterSavings(
  raw: WaterSavingsInput
): WaterSavingsResult {
  const mode: PersonaMode =
    raw.mode === "institution" ? "institution" : "household";
  const users = Math.max(1, Math.round(clampPositive(raw.occupants_or_users, 4)));
  const showerMinutes = clampPositive(raw.shower_or_bucket_minutes_per_day, 8);
  const flushesPerDay = clampPositive(raw.toilet_flushes_per_day, 5);
  const washLoadsPerWeek = clampPositive(raw.washing_machine_loads_per_week, 4);
  const usesLowFlow = Boolean(raw.uses_aerators_and_low_flow);

  // Current fixture rates
  const currentShowerRate = usesLowFlow ? 5.5 : 9.5; // L/min
  const currentFlushVolume = usesLowFlow ? 4.5 : 9.5; // L/flush (9-10 L standard vs 4.5 L dual-flush)
  const currentWasherVolume = usesLowFlow ? 60 : 100; // L/load (front-load vs top-load)

  // Baseline non-fixture essentials (cooking, drinking, cleaning)
  const essentialPerUser = mode === "household" ? 25 : 10;
  const essentialBaselineDailyLiters = Math.round(users * essentialPerUser);

  const bathingDailyLiters = Math.round(users * showerMinutes * currentShowerRate);
  const flushingDailyLiters = Math.round(users * flushesPerDay * currentFlushVolume);
  const laundryDailyLiters = Math.round((washLoadsPerWeek * currentWasherVolume) / 7);

  const currentDailyLiters =
    bathingDailyLiters +
    flushingDailyLiters +
    laundryDailyLiters +
    essentialBaselineDailyLiters;
  const currentMonthlyLiters = Math.round(currentDailyLiters * 30);

  // Target optimized rates: if already using aerators & low-flow, model 20% habit optimization
  // (shorter showers, full laundry loads, half-flush discipline); otherwise model full low-flow retrofit.
  const targetBathingDaily = usesLowFlow
    ? Math.round(bathingDailyLiters * 0.8)
    : Math.round(users * showerMinutes * 5.5);
  const targetFlushingDaily = usesLowFlow
    ? Math.round(flushingDailyLiters * 0.85)
    : Math.round(users * flushesPerDay * 4.5);
  const targetLaundryDaily = usesLowFlow
    ? Math.round(laundryDailyLiters * 0.85)
    : Math.round((washLoadsPerWeek * 60) / 7);

  const projectedDailyLiters =
    targetBathingDaily +
    targetFlushingDaily +
    targetLaundryDaily +
    essentialBaselineDailyLiters;
  const projectedMonthlyLiters = Math.round(projectedDailyLiters * 30);

  const dailySavingsLiters = Math.max(0, currentDailyLiters - projectedDailyLiters);
  const monthlySavingsLiters = Math.max(0, currentMonthlyLiters - projectedMonthlyLiters);
  const annualSavingsLiters = monthlySavingsLiters * 12;

  const currentLpcd = Math.round((currentDailyLiters / users) * 10) / 10;
  const projectedLpcd = Math.round((projectedDailyLiters / users) * 10) / 10;
  const cpheeoBenchmarkLpcd =
    mode === "household" ? CPHEEO_HOUSEHOLD_LPCD : CPHEEO_INSTITUTION_LPCD;
  const benchmarkDeltaPercent = Math.round(
    ((currentLpcd - cpheeoBenchmarkLpcd) / cpheeoBenchmarkLpcd) * 100
  );

  const estimatedMonthlySavingsInr = Math.round(
    (monthlySavingsLiters / 1000) * BLENDED_WATER_COST_PER_KL_INR
  );
  const estimatedAnnualSavingsInr = estimatedMonthlySavingsInr * 12;
  const tankerRateMonthlySavingsInr = Math.round(
    (monthlySavingsLiters / 1000) * TANKER_WATER_COST_PER_KL_INR
  );

  return {
    toolName: "calculate_water_savings",
    inputs: {
      mode,
      occupants_or_users: users,
      shower_or_bucket_minutes_per_day: showerMinutes,
      toilet_flushes_per_day: flushesPerDay,
      washing_machine_loads_per_week: washLoadsPerWeek,
      uses_aerators_and_low_flow: usesLowFlow,
    },
    currentDailyLiters,
    currentMonthlyLiters,
    projectedDailyLiters,
    projectedMonthlyLiters,
    dailySavingsLiters,
    monthlySavingsLiters,
    annualSavingsLiters,
    currentLpcd,
    projectedLpcd,
    cpheeoBenchmarkLpcd,
    benchmarkDeltaPercent,
    estimatedMonthlySavingsInr,
    estimatedAnnualSavingsInr,
    tankerRateMonthlySavingsInr,
    alreadyOptimized: usesLowFlow,
    breakdown: {
      bathingDailyLiters,
      flushingDailyLiters,
      laundryDailyLiters,
      essentialBaselineDailyLiters,
    },
  };
}

export function calculateRainwaterHarvesting(
  raw: RainwaterHarvestingInput
): RainwaterHarvestingResult {
  const roofType: RoofType =
    raw.roof_type in RUNOFF_COEFFICIENTS ? raw.roof_type : "rcc_concrete";

  let roofAreaSqm = clampPositive(raw.roof_area_sqm, 0);
  const providedSqft = clampPositive(raw.roof_area_sqft ?? 0, 0);
  if (roofAreaSqm <= 0 && providedSqft > 0) {
    roofAreaSqm = Math.round(providedSqft * SQFT_TO_SQM * 100) / 100;
  }
  if (roofAreaSqm <= 0) {
    roofAreaSqm = 111.48; // 1,200 sq.ft default
  }
  const roofAreaSqft =
    providedSqft > 0
      ? Math.round(providedSqft)
      : Math.round(roofAreaSqm / SQFT_TO_SQM);

  const annualRainfallMm = Math.max(50, clampPositive(raw.annual_rainfall_mm, 970));
  const runoffCoefficient = RUNOFF_COEFFICIENTS[roofType];
  const collectionEfficiency = 0.85;

  const annualHarvestableLiters = Math.round(
    roofAreaSqm * annualRainfallMm * runoffCoefficient * collectionEfficiency
  );
  // Peak monsoon month typically delivers ~22-25% of annual rainfall
  const monthlyPeakMonsoonLiters = Math.round(annualHarvestableLiters * 0.24);

  // Practical sump storage: ~10% of annual yield (roughly 2 weeks of monsoon storage), rounded to 500 L
  const rawSump = Math.min(100000, Math.max(2000, annualHarvestableLiters * 0.1));
  const suggestedSumpCapacityLiters = Math.round(rawSump / 500) * 500;

  // CGWB recharge pit sizing scaled by roof area
  let suggestedRechargePit: RainwaterHarvestingResult["suggestedRechargePit"];
  if (roofAreaSqm <= 150) {
    suggestedRechargePit = {
      dimensionsMeters: "1.2 m × 1.2 m × 2.0 m",
      volumeCubicMeters: 2.88,
      recommendation:
        "Standard residential recharge pit filled with graded boulders, gravel, and coarse sand + desilting chamber.",
    };
  } else if (roofAreaSqm <= 500) {
    suggestedRechargePit = {
      dimensionsMeters: "1.5 m × 1.5 m × 2.5 m",
      volumeCubicMeters: 5.63,
      recommendation:
        "Medium-capacity recharge pit or 1.2 m diameter × 3 m ring-well with bypass to borewell recharge casing.",
    };
  } else {
    suggestedRechargePit = {
      dimensionsMeters: "2.0 m × 2.0 m × 3.0 m (with recharge shaft)",
      volumeCubicMeters: 12.0,
      recommendation:
        "Institutional CGWB desilting trench + deep recharge shaft (10–15 m slotted PVC pipe) for high-volume rooftop runoff.",
    };
  }

  const fourPersonHouseholdAnnualNeedLiters = 4 * CPHEEO_HOUSEHOLD_LPCD * 365; // 197,100 L
  const percentOfHouseholdAnnualNeedMet = Math.round(
    (annualHarvestableLiters / fourPersonHouseholdAnnualNeedLiters) * 1000
  ) / 10;

  const equivalentSixKlTankers = Math.round((annualHarvestableLiters / 6000) * 10) / 10;
  const estimatedAnnualValueInr = Math.round(
    (annualHarvestableLiters / 1000) * BLENDED_WATER_COST_PER_KL_INR
  );

  return {
    toolName: "calculate_rainwater_harvesting",
    inputs: {
      roof_area_sqm: Math.round(roofAreaSqm * 100) / 100,
      roof_area_sqft: roofAreaSqft,
      annual_rainfall_mm: annualRainfallMm,
      roof_type: roofType,
      city_label: raw.city_label,
    },
    runoffCoefficient,
    collectionEfficiency,
    annualHarvestableLiters,
    monthlyPeakMonsoonLiters,
    suggestedSumpCapacityLiters,
    suggestedRechargePit,
    fourPersonHouseholdAnnualNeedLiters,
    percentOfHouseholdAnnualNeedMet,
    equivalentSixKlTankers,
    estimatedAnnualValueInr,
  };
}

export function calculateInstitutionalFixtureRoi(
  raw: InstitutionalFixtureRoiInput
): InstitutionalFixtureRoiResult {
  const fixtureType: InstitutionalFixtureType =
    raw.fixture_type in FIXTURE_SPECS ? raw.fixture_type : "tap_aerator";
  const spec = FIXTURE_SPECS[fixtureType];

  const fixtureCount = Math.max(1, Math.round(clampPositive(raw.fixture_count, 25)));
  const dailyUsesPerFixture = Math.max(
    1,
    clampPositive(raw.daily_uses_per_fixture, 20)
  );
  const waterCostPerKl = Math.max(
    10,
    clampPositive(raw.water_cost_per_1000_liters_inr ?? BLENDED_WATER_COST_PER_KL_INR, 60)
  );

  const dailyWaterSavedLiters = Math.round(
    fixtureCount * dailyUsesPerFixture * spec.litersSavedPerUse
  );
  const monthlyWaterSavedLiters = dailyWaterSavedLiters * 30;
  const annualWaterSavedLiters = dailyWaterSavedLiters * 365;

  const totalRetrofitCostInr = fixtureCount * spec.unitCostInr;
  const annualMonetarySavingsInr = Math.round(
    (annualWaterSavedLiters / 1000) * waterCostPerKl
  );
  const monthlyMonetarySavingsInr = Math.round(annualMonetarySavingsInr / 12);
  const paybackMonths =
    monthlyMonetarySavingsInr > 0
      ? Math.round((totalRetrofitCostInr / monthlyMonetarySavingsInr) * 10) / 10
      : 0;
  const threeYearNetSavingsInr =
    annualMonetarySavingsInr * 3 - totalRetrofitCostInr;

  return {
    toolName: "calculate_institutional_fixture_roi",
    inputs: {
      fixture_count: fixtureCount,
      fixture_type: fixtureType,
      daily_uses_per_fixture: dailyUsesPerFixture,
      water_cost_per_1000_liters_inr: waterCostPerKl,
    },
    fixtureLabel: spec.label,
    unitCostInr: spec.unitCostInr,
    waterSavedPerUseLiters: spec.litersSavedPerUse,
    dailyWaterSavedLiters,
    monthlyWaterSavedLiters,
    annualWaterSavedLiters,
    totalRetrofitCostInr,
    monthlyMonetarySavingsInr,
    annualMonetarySavingsInr,
    paybackMonths,
    threeYearNetSavingsInr,
  };
}
