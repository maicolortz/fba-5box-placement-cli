# fba-5box-placement-cli

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js >=18](https://img.shields.io/badge/node-%3E%3D18-brightgreen.svg)
![Dependencies: 0](https://img.shields.io/badge/dependencies-0-informational.svg)
![Network: Offline](https://img.shields.io/badge/network-offline%20local-black.svg)

Zero-dependency Node.js (ESM) CLI comparing Amazon FBA Minimal Split (1 FC), Partial Split (2–3 FCs), and Amazon-Optimized 5+ identical carton split shipments (`$0.00 USD` placement fee). Calculates dimensional weight, checks `50 lb` / `25 in` carton limits, and reports exact total landed inbound cost per unit.

- **Interactive Browser Optimizer (`$0.00 USD`):** [Amazon FBA 5-Box Inbound Optimizer](https://tools.universomaoai.com/tools/fba-inbound-optimizer/)

## Quickstart

```bash
git clone https://github.com/maicolortz/fba-5box-placement-cli.git
cd fba-5box-placement-cli
node --test

# Run bundled 10-carton Q1 restock comparison
node bin/cli.mjs --demo

# JSON export for replenishment scripts
node bin/cli.mjs --demo --json

# Test what happens when carton count drops below 5
node bin/cli.mjs --input examples/restock-shipment.json --cartons 4
```

## Worked Output (`node bin/cli.mjs --demo`)

`10` cartons x `40` units = `400` total units (`36` lb actual, `35.45` lb dim weight).

| Placement Option | Eligible | Placement Fee | SPD Freight | Total Inbound | Cost / Unit |
| :--- | :---: | ---: | ---: | ---: | ---: |
| Minimal Split (1 FC) | `YES` | `$168.00 USD` | `$195.00 USD` | `$363.00 USD` | `$0.9075 USD` |
| Partial Split (2–3 FCs) | `YES` | `$96.00 USD` | `$228.00 USD` | `$324.00 USD` | `$0.8100 USD` |
| **Amazon-Optimized (5+ Box Split)** | **`YES`** | **`$0.00 USD`** | **`$264.00 USD`** | **`$264.00 USD`** | **`$0.6600 USD`** |

- Recommended split saves **`$99.00 USD`** versus Minimal Split on this restock alone.

## Browser Tool & Offline Pack (Explicit USD)

| Edition | Pricing (One-Time USD) | Included Capabilities |
| :--- | :--- | :--- |
| **MIT Open-Source CLI (`this repo`)** | `$0.00 USD` | 5-box eligibility check, DIM weight, placement vs SPD math, JSON output |
| **Local Browser Optimizer** | `$0.00 USD` | Visual carton planner and fee break-even comparison |
| **FBA Inbound Offline Pack** | `$39.00 USD` | Standalone HTML planner, carton SOP checklists, and multi-SKU sheets |

- Open the browser tool or review the Offline Pack: [https://tools.universomaoai.com/tools/fba-inbound-optimizer/](https://tools.universomaoai.com/tools/fba-inbound-optimizer/)

## License

MIT License. See [LICENSE](./LICENSE).
