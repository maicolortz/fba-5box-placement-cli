/**
 * Amazon FBA 5-Box Inbound Placement Optimizer.
 * Evaluates Minimal Split (1 FC), Partial Split (2-3 FCs), and Amazon-Optimized
 * 5+ Carton Split ($0.00 USD placement fee), factoring in SPD dimensional weight,
 * oversize limits, and per-unit total landed inbound cost. Zero dependencies.
 */

export const DEFAULT_FBA_SHIPMENT = Object.freeze({
  shipmentName: "Q1 Insulated Bottle Restock",
  originRegion: "West",
  unitsPerCarton: 40,
  cartons: 10,
  boxWeightLb: 36,
  boxLengthIn: 22,
  boxWidthIn: 16,
  boxHeightIn: 14,
  sizeTier: "large-standard",
  prepFeePerUnitUsd: 0,
  minimalSplitRatePerUnitUsd: 0.42,
  partialSplitRatePerUnitUsd: 0.24,
  spdCostPerBoxSingleFcUsd: 19.5,
  spdCostPerBoxPartialFcUsd: 22.8,
  spdCostPerBox5WayFcUsd: 26.4,
});

function round2(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

function round4(n) {
  return Math.round((Number(n) + Number.EPSILON) * 10000) / 10000;
}

export function evaluateFbaPlacement(rawInput = {}) {
  const s = { ...DEFAULT_FBA_SHIPMENT, ...rawInput };

  const cartons = Math.max(1, Math.floor(Number(s.cartons) || 1));
  const unitsPerCarton = Math.max(1, Math.floor(Number(s.unitsPerCarton) || 1));
  const totalUnits = cartons * unitsPerCarton;

  const weightLb = Math.max(0.1, Number(s.boxWeightLb) || 1);
  const lengthIn = Math.max(1, Number(s.boxLengthIn) || 1);
  const widthIn = Math.max(1, Number(s.boxWidthIn) || 1);
  const heightIn = Math.max(1, Number(s.boxHeightIn) || 1);

  const dimWeightLb = round2((lengthIn * widthIn * heightIn) / 139);
  const billableWeightLb = Math.max(weightLb, dimWeightLb);
  const maxDimIn = Math.max(lengthIn, widthIn, heightIn);
  const eligibleForOptimized5Box = cartons >= 5;

  const prepFeeUsd = round2(totalUnits * Math.max(0, Number(s.prepFeePerUnitUsd) || 0));

  const complianceWarnings = [];
  if (weightLb > 50) {
    complianceWarnings.push(
      `Carton weight (${weightLb} lb) exceeds standard 50 lb FBA limit. Apply team-lift labeling or repack.`
    );
  }
  if (maxDimIn > 25) {
    complianceWarnings.push(
      `Longest carton side (${maxDimIn} in) exceeds standard 25 in limit for multi-unit boxes.`
    );
  }
  if (!eligibleForOptimized5Box) {
    complianceWarnings.push(
      `Only ${cartons} identical carton(s) provided. Amazon-Optimized $0.00 USD placement requires at least 5 identical cartons.`
    );
  }

  const options = [
    {
      id: "minimal-1fc",
      label: "Minimal Split (1 FC)",
      eligible: true,
      placementFeeUsd: round2(totalUnits * Math.max(0, Number(s.minimalSplitRatePerUnitUsd) || 0)),
      freightUsd: round2(cartons * Math.max(0, Number(s.spdCostPerBoxSingleFcUsd) || 0)),
      prepFeeUsd,
    },
    {
      id: "partial-2-3fc",
      label: "Partial Split (2-3 FCs)",
      eligible: cartons >= 2,
      placementFeeUsd: round2(totalUnits * Math.max(0, Number(s.partialSplitRatePerUnitUsd) || 0)),
      freightUsd: round2(cartons * Math.max(0, Number(s.spdCostPerBoxPartialFcUsd) || 0)),
      prepFeeUsd,
    },
    {
      id: "optimized-5box",
      label: "Amazon-Optimized (5+ Box Split)",
      eligible: eligibleForOptimized5Box,
      placementFeeUsd: 0,
      freightUsd: round2(cartons * Math.max(0, Number(s.spdCostPerBox5WayFcUsd) || 0)),
      prepFeeUsd,
    },
  ].map((opt) => {
    const totalUsd = round2(opt.placementFeeUsd + opt.freightUsd + opt.prepFeeUsd);
    return {
      ...opt,
      totalInboundUsd: totalUsd,
      costPerUnitUsd: round4(totalUsd / totalUnits),
    };
  });

  const eligibleOptions = options.filter((o) => o.eligible).sort((a, b) => a.totalInboundUsd - b.totalInboundUsd);
  const winner = eligibleOptions[0];
  const worst = eligibleOptions[eligibleOptions.length - 1];

  return {
    shipmentName: s.shipmentName,
    originRegion: s.originRegion,
    cartons,
    unitsPerCarton,
    totalUnits,
    boxMetrics: {
      actualWeightLb: weightLb,
      dimWeightLb,
      billableWeightLb,
      maxDimensionIn: maxDimIn,
      eligibleForOptimized5Box,
    },
    options,
    recommendation: {
      bestOptionId: winner.id,
      bestOptionLabel: winner.label,
      lowestTotalUsd: winner.totalInboundUsd,
      lowestPerUnitUsd: winner.costPerUnitUsd,
      savingsVsWorstEligibleUsd: round2(worst.totalInboundUsd - winner.totalInboundUsd),
    },
    complianceWarnings,
  };
}

export function formatFbaReport(res) {
  const lines = [
    `Amazon FBA 5-Box Inbound Placement — ${res.shipmentName}`,
    `Cartons: ${res.cartons} x ${res.unitsPerCarton} units = ${res.totalUnits} units | Billable wt/box: ${res.boxMetrics.billableWeightLb} lb (dim ${res.boxMetrics.dimWeightLb} lb)`,
    "=".repeat(82),
    `${"Option".padEnd(32)} ${"Elig".padEnd(6)} ${"Placement".padStart(14)} ${"Freight".padStart(14)} ${"Total".padStart(14)}`,
    "-".repeat(82),
  ];
  for (const o of res.options) {
    lines.push(
      `${o.label.padEnd(32)} ${(o.eligible ? "YES" : "NO").padEnd(6)} ${`${o.placementFeeUsd.toFixed(2)} USD`.padStart(14)} ${`${o.freightUsd.toFixed(2)} USD`.padStart(14)} ${`${o.totalInboundUsd.toFixed(2)} USD`.padStart(14)}`
    );
  }
  lines.push("-".repeat(82));
  lines.push(
    `RECOMMENDED: ${res.recommendation.bestOptionLabel} -> $${res.recommendation.lowestTotalUsd.toFixed(2)} USD ($${res.recommendation.lowestPerUnitUsd.toFixed(4)} USD/unit, saves $${res.recommendation.savingsVsWorstEligibleUsd.toFixed(2)} USD)`
  );
  if (res.complianceWarnings.length > 0) {
    lines.push("", "Compliance Alerts:");
    for (const w of res.complianceWarnings) lines.push(`  [!] ${w}`);
  }
  lines.push(
    "",
    "Browser Optimizer & Offline Pack ($0.00 USD / $39.00 USD): https://tools.universomaoai.com/tools/fba-inbound-optimizer/"
  );
  return lines.join("\n");
}
