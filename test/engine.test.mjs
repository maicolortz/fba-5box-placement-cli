import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DEFAULT_FBA_SHIPMENT, evaluateFbaPlacement } from "../src/index.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CLI = path.join(ROOT, "bin", "cli.mjs");

test("10 identical cartons qualify for $0.00 USD placement and win on demo shipment", () => {
  const res = evaluateFbaPlacement(DEFAULT_FBA_SHIPMENT);
  assert.equal(res.boxMetrics.eligibleForOptimized5Box, true);
  assert.equal(res.recommendation.bestOptionId, "optimized-5box");
  assert.equal(res.recommendation.lowestTotalUsd, 264);
});

test("fewer than 5 cartons disqualifies Amazon-Optimized split with warning", () => {
  const res = evaluateFbaPlacement({ ...DEFAULT_FBA_SHIPMENT, cartons: 3 });
  assert.equal(res.boxMetrics.eligibleForOptimized5Box, false);
  const opt5 = res.options.find((o) => o.id === "optimized-5box");
  assert.equal(opt5.eligible, false);
  assert.ok(res.complianceWarnings.some((w) => w.includes("5 identical cartons")));
});

test("flags overweight and oversized cartons accurately", () => {
  const res = evaluateFbaPlacement({
    ...DEFAULT_FBA_SHIPMENT,
    boxWeightLb: 54,
    boxLengthIn: 28,
  });
  assert.ok(res.complianceWarnings.some((w) => w.includes("50 lb")));
  assert.ok(res.complianceWarnings.some((w) => w.includes("25 in")));
});

test("CLI --demo, --json, and --input work cleanly", () => {
  const out = execFileSync("node", [CLI, "--demo"], { encoding: "utf8" });
  assert.match(out, /RECOMMENDED:/);
  assert.match(out, /USD/);

  const parsed = JSON.parse(
    execFileSync("node", [CLI, "--input", "examples/restock-shipment.json", "--cartons", "4", "--json"], {
      cwd: ROOT,
      encoding: "utf8",
    })
  );
  assert.equal(parsed.boxMetrics.eligibleForOptimized5Box, false);
});
