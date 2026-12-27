#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { DEFAULT_FBA_SHIPMENT, evaluateFbaPlacement, formatFbaReport } from "../src/index.mjs";

const args = process.argv.slice(2);

function printHelp() {
  console.log(`fba-5box-placement-cli — Offline Amazon FBA 5-box inbound placement optimizer

Usage:
  node bin/cli.mjs --demo
  node bin/cli.mjs --demo --json
  node bin/cli.mjs --input examples/restock-shipment.json --cartons 4

Options:
  --demo                Evaluate bundled 10-carton restock shipment
  --input <file.json>   Load shipment specs JSON
  --cartons <n>         Override identical carton count
  --units-per-box <n>   Override units per carton
  --minimal-rate <usd>  Override Minimal Split placement fee per unit (USD)
  --partial-rate <usd>  Override Partial Split placement fee per unit (USD)
  --json                Emit structured JSON
  --help                Show this help text
`);
}

function readVal(flag) {
  const idx = args.indexOf(flag);
  if (idx === -1 || idx + 1 >= args.length) return undefined;
  return args[idx + 1];
}

if (args.includes("--help") || args.includes("-h")) {
  printHelp();
  process.exit(0);
}

let input = args.includes("--demo") ? { ...DEFAULT_FBA_SHIPMENT } : {};
const file = readVal("--input");
if (file) {
  const loaded = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), file), "utf8"));
  input = { ...input, ...loaded };
}

for (const [f, k] of [
  ["--cartons", "cartons"],
  ["--units-per-box", "unitsPerCarton"],
  ["--minimal-rate", "minimalSplitRatePerUnitUsd"],
  ["--partial-rate", "partialSplitRatePerUnitUsd"],
]) {
  const v = readVal(f);
  if (v !== undefined) input[k] = Number(v);
}

if (!args.includes("--demo") && !file) {
  printHelp();
  process.exit(1);
}

const result = evaluateFbaPlacement(input);
if (args.includes("--json")) console.log(JSON.stringify(result, null, 2));
else console.log(formatFbaReport(result));
