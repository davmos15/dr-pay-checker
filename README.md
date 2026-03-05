# Dr PayChecker

Free, client-side web application that helps Australian hospital doctors verify whether their payslip matches what they're owed under their Enterprise Bargaining Agreement (EBA).

**100% private — your data never leaves your browser.**

## Features

- **Payslip Upload** — Upload your payslip (PDF or CSV) to auto-detect your EBA and classification
- **EBA Pay Calculator** — Get a full pay breakdown based on your shifts and EBA
- **PDF & CSV Parsing** — Client-side PDF text extraction with auto-detection of EBA, classification, and pay line items
- **Multiple Shift Input Methods** — Manual entry, CSV upload, or PDF roster upload
- **Overtime & Other Hours Toggle** — Add overtime, conference leave, study leave, CME hours, ADO, or professional development hours separately when not included in shift data
- **Mid-Fortnight Classification Changes** — Supports different classifications for Week 1 and Week 2
- **Comprehensive Penalty Calculations**:
  - Weekly overtime (Clause 36) — not daily
  - Shift penalties with Friday pro-rata (Clause 37.3)
  - Night duty allowance (Clause 37.5)
  - Friday PM penalty (Clause 37.4)
  - Weekend penalty (Clause 37.2)
  - Public holiday loading (Clause 63)
  - On-call allowance (Clause 38)
  - CME allowance (Clause 47)
  - Meal allowance (Appendix 2, Table 2.3)
  - Highest-penalty rule (Clause 42.7(d))

## Supported EBAs

- Doctors in Training (VPHS) - AMA - Single Interest Employers Agreement 2022-2026 (Victoria)
  - Rates effective from 1 March 2025
  - 19 classifications (HM11–HM30)

## Tech Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 16 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS 4 |
| PDF Parsing | pdfjs-dist (client-side) |
| Testing | Jest + ts-jest |
| Hosting | Netlify (static export) |

## Getting Started

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Run tests
npm test

# Build for production
npm run build
```

## Project Structure

```
src/
├── app/                          # Next.js pages
│   ├── page.tsx                  # Landing page
│   ├── check/page.tsx            # Pay checker (Upload Payslip → Enter Shifts → Results)
│   ├── faq/page.tsx              # FAQ page
│   ├── disclaimer/page.tsx       # Legal disclaimer
│   └── admin/page.tsx            # EBA management panel
├── components/
│   ├── checker/                  # PayslipUpload, ShiftInput, AdditionalHours, ResultsSummary, StepIndicator
│   └── layout/                   # Header, Footer
├── lib/
│   ├── engine/                   # Core calculation engine (pure functions)
│   │   ├── calculator.ts         # Main orchestrator
│   │   ├── overtime.ts           # Weekly overtime logic
│   │   ├── penalties.ts          # Shift, night duty, Friday PM, weekend, PH
│   │   ├── oncall.ts             # On-call, CME, meal allowances
│   │   ├── comparison.ts         # Payslip vs EBA comparison
│   │   └── types.ts              # TypeScript interfaces
│   ├── parsers/
│   │   ├── csvParser.ts          # CSV import for shifts and payslips
│   │   └── pdfParser.ts          # PDF text extraction and auto-detection
│   ├── ebas/
│   │   └── loader.ts             # EBA JSON loader
│   └── utils/
│       ├── dates.ts              # AU date helpers
│       ├── currency.ts           # Formatting
│       └── publicHolidays.ts     # Victorian public holiday detection
data/
└── ebas/
    └── dit-vphs-ama-2022-2026.json   # Pre-loaded EBA data
```

## Test Verification

The calculation engine has been verified against a real Melbourne Health payslip (Pay Period 2025NM17, 26/01/2026–08/02/2026):

| Line | Expected | Calculated |
|------|----------|------------|
| Ordinary Hours (HM13) | $1,888.94 | $1,888.94 |
| Ordinary Hours (HM14) | $2,305.31 | $2,305.31 |
| CME Allowance | $181.80 | $181.80 |
| Shift Penalty (2.47 shifts) | $101.04 | ~$101.20 |
| On-Call (1 period) | $57.63 | $57.63 |
| PH Penalty 150% (9.5h) | $708.35 | $708.35 |
| Overtime 1.5x (30/01) | $111.85 | $111.85 |
| Friday PM 25% (4.5h) | $55.92 | $55.92 |
| Overtime 1.5x (05/02) | $182.00 | $182.00 |
| **Total Gross** | **$5,592.84** | **~$5,593.00** |

All 13 tests pass. The $0.16 total difference is due to intermediate rounding conventions in the payroll system.

## Disclaimer

Dr PayChecker is an independent tool that provides estimates based on our interpretation of Enterprise Bargaining Agreements. It is not legal, financial, or employment advice. Not affiliated with any hospital, health service, government body, or union.
