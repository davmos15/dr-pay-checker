# Dr PayChecker — Full Production Build Specification

## Project Summary

Build **Dr PayChecker** — a free, client-side web application that helps Australian hospital doctors verify whether their payslip matches what they're owed under their Enterprise Bargaining Agreement (EBA). The user uploads or enters their shifts worked and payslip data, selects their EBA and classification, and the app calculates exactly what they should have been paid, line by line, and flags any discrepancies.

**All payslip/shift processing happens client-side. No user data ever touches a server.** This is a hard requirement — payslips contain names, tax file numbers, bank details, and salary information.

The site owner manages a curated library of pre-loaded EBAs via a password-protected admin panel. Users can also upload their own EBA data if theirs isn't listed.

---

## Tech Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | **Next.js (App Router)** | SEO (server-rendered landing/FAQ), static export possible, React ecosystem |
| Styling | **Tailwind CSS** | Utility-first, fast iteration, professional look |
| Hosting | **Netlify** (free tier) | Free, custom domain support, form handling, easy deploys from Git |
| Admin Auth | **NextAuth.js + Google OAuth** | Lock admin to owner's Google account(s). Allow adding 2-3 admin emails via env var |
| Admin Data Storage | **JSON files in repo** (for EBA data) + **Netlify environment variables** (for secrets) | EBAs change rarely — commit to repo. No database needed. Admin UI writes to local state; export as JSON to commit |
| PDF Parsing | **pdf.js** (Mozilla, client-side) | Extract text from payslip PDFs in-browser |
| OCR | **Tesseract.js** (client-side) | Process photos/screenshots of payslips in-browser |
| Analytics | **Google Analytics 4** | Standard, free, owner already uses Google ecosystem |
| Ads | **Google AdSense** | Display ads, non-intrusive placement |
| Donation | **Buy Me a Coffee** or **Ko-fi** embed/link | Simple tip jar, no payment infrastructure |
| Contact | **Mailto link** | Simplest, no form backend needed |

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│  BROWSER (all processing here)                          │
│                                                         │
│  ┌──────────┐  ┌───────────┐  ┌──────────────────────┐ │
│  │ PDF.js   │  │Tesseract  │  │ CSV Parser           │ │
│  │ (payslip │  │.js (OCR   │  │ (shifts & payslip)   │ │
│  │ extract) │  │ photos)   │  │                      │ │
│  └────┬─────┘  └─────┬─────┘  └──────────┬───────────┘ │
│       │              │                    │             │
│       └──────────────┼────────────────────┘             │
│                      ▼                                  │
│           ┌──────────────────┐                          │
│           │ CALCULATION      │                          │
│           │ ENGINE           │◄── EBA Rules (JSON)      │
│           │ (pure functions) │                          │
│           └────────┬─────────┘                          │
│                    ▼                                    │
│           ┌──────────────────┐                          │
│           │ RESULTS VIEW     │                          │
│           │ (comparison +    │                          │
│           │  discrepancy     │                          │
│           │  flags)          │                          │
│           └──────────────────┘                          │
└─────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────┐
│  STATIC / SERVER (Netlify)                              │
│                                                         │
│  • Next.js SSR for landing page, FAQ, SEO              │
│  • EBA JSON data bundled at build time                  │
│  • Admin panel (Google OAuth protected)                 │
│  • Google Analytics 4 + AdSense scripts                 │
│  • No user data stored or transmitted                   │
└─────────────────────────────────────────────────────────┘
```

---

## Pages & Routing

This is a single-page app feel, but use Next.js routing for SEO:

| Route | Purpose |
|-------|---------|
| `/` | Landing page — hero, how it works, trust signals, CTA to check pay |
| `/check` | Main tool — the 3-step pay checker flow |
| `/faq` | FAQ / How it works (good for SEO) |
| `/disclaimer` | Legal disclaimer (not legal/financial advice) |
| `/admin` | EBA management (Google OAuth protected) |

The landing page should include all informational content as sections (one-pager feel) with anchor links: `/#how-it-works`, `/#faq`, `/#contact`, `/#disclaimer`. The separate routes exist for SEO and direct linking.

---

## Design Direction

**Clean, professional, clinical** — think government health portal meets modern fintech. The audience is tired junior doctors checking their pay at midnight. Make it:

- **Instantly scannable** — results should be visual (green ✅ / amber ⚠️ / red ❌ per line item)
- **Mobile-first** — many doctors will use this on their phone between shifts
- **High contrast, readable** — no fancy effects, no dark mode needed, just crisp and clear
- **Trustworthy** — muted blues, clean whites, clear typography. Medical/professional feel
- **Simple outputs** — the results page is the hero. Make discrepancies impossible to miss

**Reference sites for feel:**
- fairwork.gov.au (government clarity)
- Xero payslip interface (clean financial data)
- AMA Victoria website (medical professional tone)

**Typography:** Use a clean sans-serif system stack or Inter/IBM Plex Sans. Monospace for dollar amounts and rates.

**Color palette suggestion:**
- Primary: Deep blue (#1e3a5f or similar)
- Accent: Teal/green for "correct" states
- Warning: Amber
- Error: Red
- Background: White/very light grey
- Text: Near-black

---

## Feature Specification

### 1. Landing Page

**Hero section:**
- Headline: "Are you being paid correctly?" or similar
- Subhead: "Upload your payslip and shifts — we'll check every line against your EBA"
- CTA button: "Check My Pay →"
- Trust signals: "100% private — your data never leaves your browser", "Free to use", "Built for Australian hospital doctors"

**How It Works section (3 steps):**
1. Select your EBA and classification
2. Upload your shifts and payslip
3. See exactly what you're owed vs what you were paid

**FAQ section** (anchor linked):
- What EBAs are supported?
- Is my data safe?
- How accurate is this?
- What if I find a discrepancy?
- Who built this?

**Contact section:**
- Mailto link for feedback/questions
- "Built by a fellow doctor who got sick of checking payslips manually" (or similar human touch)

**Disclaimer section:**
- Clear statement: this tool provides estimates based on EBA interpretation, is not legal or financial advice, users should verify with their payroll department or union (AMA)
- Not affiliated with any hospital or health service

**Donation / tip jar:**
- Small, non-intrusive "Buy me a coffee" button in footer or sidebar

### 2. Pay Checker Tool (`/check`)

**Step 1: Select EBA & Classification**
- Dropdown of pre-loaded EBAs (from JSON data)
- Option: "My EBA isn't listed — upload custom rates" (expandable form)
- Classification picker for Week 1 and Week 2 (to handle mid-fortnight progression)
  - Show weekly rate and hourly rate next to each option
  - Week 2 defaults to "Same as Week 1" but can be changed
- Public holiday date input (comma-separated dd/mm/yyyy or date picker with common ones pre-suggested like Australia Day, Good Friday etc.)
- "Continue →" button

**Step 2: Enter Shifts & Payslip**

Four input methods for shifts, presented as tabs:

**Tab A — CSV Upload:**
- Drag-and-drop or file picker
- Accepts standard roster export CSV
- Show preview table of parsed shifts after upload
- Let user tick "Public Holiday" checkbox per shift
- Support common roster system exports (e.g., the format from Melbourne Health/RMH)

**Tab B — Manual Entry:**
- Rows with: Date (dd/mm/yyyy), Start Time (HH:MM), End Time (HH:MM), On-call checkbox, Public Holiday checkbox
- "Add shift" button, delete per row
- Pre-populate 14 empty rows for a fortnight

**Tab C — PDF Upload:**
- Use pdf.js to extract text client-side
- Attempt to parse roster/shift data from extracted text
- Show extracted data for user confirmation before proceeding
- Fallback message if parsing fails: "We couldn't read this PDF. Try CSV or manual entry."

**Tab D — Photo/Screenshot (OCR):**
- Use Tesseract.js client-side
- Accept image upload (jpg, png)
- Show OCR'd text for user to confirm/edit
- Same fallback as PDF if OCR quality is poor

**Payslip input** (separate section below shifts):
- Same four input methods (CSV, manual, PDF, photo)
- For PDF payslip parsing: extract payment lines (description, hours, rate, amount) and deduction lines
- Show parsed payslip data in editable table for user confirmation
- Optional — user can skip payslip upload and just see "what I should have been paid"

**Step 3: Results**

**Summary cards at top:**
- "EBA Calculated Gross" (blue)
- "Payslip Gross" (grey, only if payslip provided)
- "Difference" (green if match, red if underpayment, amber if overpayment)

**Shift breakdown table:**
- One row per shift: Date, Day, Time, Hours, Classification, Flags (PH/Weekend/On-call), Penalties applied
- Visual indicators for special shifts

**EBA Pay Calculation (detailed):**
- Grouped sections: Ordinary Hours, Overtime, Penalties & Loadings, Allowances
- Each line shows: description, hours, rate, calculated amount, EBA clause reference
- Running total at bottom

**Payslip Comparison (if payslip provided):**
- Side by side: payslip line → matched EBA line → ✅ Match / ⚠️ Discrepancy
- For discrepancies: show expected amount vs actual amount and the dollar difference
- Flag any EBA lines with no corresponding payslip entry (potentially missing payments)
- Flag any payslip lines with no corresponding EBA entry (unknown payments)

**Discrepancy Summary:**
- Box at bottom listing all flagged issues in plain English
- For each: what the issue is, which EBA clause applies, how much may be owed, suggested action
- "Print / Save as PDF" button for the results (client-side PDF generation)

### 3. Admin Panel (`/admin`)

**Authentication:**
- Google OAuth via NextAuth.js
- Allowed admin emails stored in environment variable: `ADMIN_EMAILS=email1@gmail.com,email2@gmail.com`
- Redirect to home if not authorised
- Allow 1-3 admin emails (expandable later)

**EBA Management:**
- List all EBAs with: name, effective dates, number of classifications, last modified
- Add new EBA / Edit existing / Delete
- For each EBA, manage:
  - Name, effective from/to dates
  - Classification table: code, label, category (HMO/MO/SMO/REG), weekly rate
    - Hourly rate auto-calculated (weekly ÷ 38 for HMO/MO/SMO, ÷ 43 for REG)
  - Shift penalty rates per category ($ per shift)
  - Night duty percentage (default 25%)
  - CME allowance rates per category ($ per week)
  - Overtime rules (multipliers for Mon-Sat first 2h, after 2h, Sunday, PH)
  - Weekend penalty multiplier
  - Public holiday penalty multiplier
  - On-call allowance (% of weekly rate per period)
  - Rule toggles: highest-penalty-only, weekly OT threshold, Friday pro-rata shift penalty, night duty for next-day finish

**Data format:**
- EBAs stored as JSON files in `/data/ebas/` directory
- Each EBA is one JSON file named by its ID
- Admin UI reads/writes these via local state; provide an "Export JSON" button so the admin can download and commit to repo
- On build, Next.js bundles all EBA JSON files as static data

### 4. Google AdSense Integration

- Non-intrusive ad placement:
  - One banner ad below the landing page hero
  - One sidebar ad on the results page (desktop only)
  - One ad between FAQ items (if enough content)
- No ads within the active tool flow (steps 1-3) — keep the UX clean
- AdSense script loaded asynchronously, does not block page
- Include `ads.txt` file for domain verification
- Responsive ad units that collapse gracefully on mobile

### 5. SEO & Meta

- Page titles: "Dr PayChecker — Free EBA Pay Verification for Australian Doctors"
- Meta description targeting: "Check if your hospital payslip matches your EBA. Free, private, built for junior doctors."
- Open Graph / social sharing image
- Structured data (FAQ schema for the FAQ page)
- Sitemap.xml and robots.txt
- Canonical URLs

---

## Calculation Engine Specification

This is the core of the app. It must be a set of **pure functions** with no side effects, fully testable.

### Input

```typescript
interface Shift {
  date: string;           // dd/mm/yyyy
  startHour: number;      // decimal e.g. 14.0
  endHour: number;        // decimal e.g. 0.0 (midnight)
  hours: number;          // total hours worked
  finishesNextDay: boolean;
  isOncall: boolean;      // on-call only (no active hours)
  oncallHours: number;
  isPublicHoliday: boolean;
}

interface Classification {
  code: string;
  label: string;
  weeklyRate: number;
  category: 'HMO' | 'MO' | 'SMO' | 'REG';
}

interface EBA {
  // See full EBA schema in admin section above
}
```

### Calculation Rules (derived from Doctors in Training VPHS-AMA EBA)

These rules are the validated logic from analysing a real payslip. The engine must implement ALL of these:

#### Ordinary Hours
- Full-time HMO/MO/SMO = **38 hours/week**
- Full-time Registrar = **43 hours/week** (38 ordinary + 5 training)
- Hourly rate = weekly rate ÷ 38 (HMO/MO/SMO) or ÷ 43 (Registrar)
- Paid at classification rate from Appendix 2, Table 1.1
- If classification changes mid-fortnight (e.g. HM13 → HM14), each week uses its own rate

#### Overtime (Clause 36)
- Overtime = hours worked **in excess of ordinary hours per WEEK** (not per day)
- This is critical: a 10-hour rostered shift does NOT trigger daily OT. Only when weekly total exceeds 38h.
- Rates (% of ordinary hourly rate):
  - Monday–Saturday, first 2 hours: **150%**
  - Monday–Saturday, after 2 hours: **200%**
  - Sunday, all hours: **200%**
  - Public holiday, all hours: **250%**
- Casual gets additional 25% on top

#### Penalty Payments (Clause 37)

**Weekend (Clause 37.2):**
- Saturday and Sunday ordinary hours: **150%** of hourly rate
- Weekend hours in excess of ordinary → overtime rates instead (clause 36)

**Shift Penalty (Clause 37.3):**
- Flat dollar amount per shift that finishes after 6pm (from Appendix 2, Table 4.1)
- Rates vary by classification category:
  - HMO: $40.96/shift
  - MO: $57.63/shift
  - SMO: $80.99/shift
  - REG: $62.04/shift
- **Friday pro-rata rule (Clause 37.3(b)):** For Friday shifts, the shift penalty is pro-rated based on the proportion of the shift that falls before 6pm
  - Example: 8hr shift from 14:00–22:00 on Friday. 4 hours before 6pm ÷ 8 hours total = 50% of shift penalty

**Friday PM Penalty (Clause 37.4):**
- From 1 March 2023 onwards
- Hours worked on Friday between 18:00 and midnight: **25%** of ordinary hourly rate per hour
- This is separate from (and stacks with) the shift penalty, but subject to highest-penalty rule with overtime

**Night Duty Allowance (Clause 37.5):**
- **25%** of ordinary hourly rate for each hour worked during:
  - A rostered shift finishing the day after it began (i.e. crosses midnight); OR
  - A rostered shift beginning after midnight and before 6:30am
- This applies to ALL hours of the shift, not just the hours after midnight

#### Highest Penalty Rule (Clause 42.7(d))
- **CRITICAL:** Where a Doctor has performed duty that entitles them to more than one penalty, only the penalty of the higher value is payable
- "Penalty" includes overtime
- This means: if an hour qualifies for both overtime (150%) and night duty (25%), only overtime is paid for that hour
- Implementation: for hours where overtime applies, deduct those hours from any concurrent night duty / Friday PM penalty calculation

#### Public Holidays (Clause 63)
- Doctor who works on a public holiday: paid at **250%** of ordinary hourly rate (total, not additional)
- This is typically expressed as: ordinary pay (already in base) + 150% penalty loading
- Alternative by mutual agreement: single time + 1.5 days added to annual leave
- Public holidays on rostered day off: one day's ordinary pay (Clause 63.8)
- Australian public holidays to auto-detect: New Year's Day, Australia Day (26 Jan), Good Friday, Easter Saturday, Easter Monday, Anzac Day (25 Apr), Queen's/King's Birthday, Melbourne Cup Day, Christmas Day, Boxing Day

#### On-Call (Clause 38)
- **Standby on-call** and **General on-call** — both get same allowance rate
- Allowance per on-call period (NOT per hour):
  - Normal: **2.5%** of Doctor's ordinary weekly rate
  - Public holiday: **3.5%** of Doctor's ordinary weekly rate
- Each on-call period capped at 16 hours for payment purposes
- On-call allowance comes from Appendix 2, Table 2.2(b)

#### Recall (Clause 39)
- Doctor recalled to duty outside rostered hours:
  - First 2 hours: **150%** of ordinary hourly rate
  - After 2 hours: **200%** of ordinary hourly rate
  - Minimum **3 hours** per recall
- Remote recall (phone/computer, Clause 39A): minimum **1 hour** at overtime rate per occasion

#### CME Allowance (Clause 47)
- Paid weekly, from Appendix 2, Table 2.1 (fixed for life of agreement):
  - HMO Year 1 (Intern): $74.60/week
  - HMO Years 2 & 3: $90.90/week
  - Medical Officers and Senior MOs: $90.90/week
  - Registrars: $118.90/week
- Pro-rata for part-time
- For a fortnightly pay period: multiply by 2

#### Meal Allowance (Appendix 2, Table 2.3)
- Work in excess of 11 hours in 24 hours: $11.13
- Work in excess of 16 hours in 24 hours: additional $8.94
- Each subsequent 6-hour period: $8.94

### Output

```typescript
interface CalculationResult {
  lines: PayLine[];         // every calculated pay component
  shifts: ShiftResult[];    // per-shift breakdown with penalties
  totalEBA: number;         // total gross calculated from EBA
  warnings: string[];       // edge cases or interpretation notes
}

interface PayLine {
  type: string;             // e.g. "Ordinary Hours", "Overtime @ 1.5×"
  description: string;      // human readable with date/context
  hours: number;
  rate: number;
  amount: number;
  clause: string;           // EBA clause reference
  note?: string;            // e.g. "Reduced by OT overlap (Cl.42.7(d))"
}
```

### Comparison Logic

When comparing EBA calculation to payslip:
1. Match payslip lines to EBA lines by type (ordinary hours, overtime, penalties, allowances)
2. For each matched pair: flag if amounts differ by more than $0.50
3. Flag EBA lines with no payslip match (potential underpayment)
4. Flag payslip lines with no EBA match (unrecognised payment — could be correct, needs review)
5. Calculate total difference and overall status (Match / Potential Underpayment / Potential Overpayment)

---

## PDF Parsing Strategy (Client-Side)

### Payslip PDF Parsing

Use **pdf.js** to extract text, then apply regex patterns to identify:

```
Pattern for Melbourne Health payslips:
- Header: "Pay period YYYYNMXX" → extract period
- Classification: "PS Group HMXX Description" → extract code
- Pay lines: "DD/MM DD/MM rate hours Description amount" format
- Deductions: "Description amount-" format
- Totals: "Total Payments", "Deductions", "Nett"
```

The parser should:
1. Extract all text from PDF
2. Try known hospital payslip formats (Melbourne Health first)
3. If no format matches, show raw text and let user map fields manually
4. Always show parsed data for user confirmation before calculating

### Roster/Shift PDF Parsing

Less standardised than payslips. Strategy:
1. Extract text from PDF
2. Look for date + time patterns
3. Present extracted data in editable table
4. User confirms/corrects before proceeding

### OCR (Photos/Screenshots)

Use **Tesseract.js** with English language pack:
1. User uploads image
2. Show processing indicator ("Reading your payslip...")
3. Run OCR
4. Display extracted text in editable text area
5. Attempt structured parsing (same as PDF)
6. User confirms/corrects

---

## File Structure

```
dr-paychecker/
├── public/
│   ├── ads.txt                    # AdSense verification
│   ├── robots.txt
│   ├── sitemap.xml
│   └── og-image.png               # Social sharing image
├── data/
│   └── ebas/
│       └── dit-vphs-ama-2022-2026.json   # Pre-loaded EBA
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout with GA4, AdSense, meta
│   │   ├── page.tsx                # Landing page
│   │   ├── check/
│   │   │   └── page.tsx            # Pay checker tool
│   │   ├── faq/
│   │   │   └── page.tsx            # FAQ page
│   │   ├── disclaimer/
│   │   │   └── page.tsx            # Disclaimer
│   │   └── admin/
│   │       └── page.tsx            # Admin panel (protected)
│   ├── components/
│   │   ├── layout/
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── AdBanner.tsx
│   │   ├── checker/
│   │   │   ├── StepIndicator.tsx
│   │   │   ├── EBASelector.tsx
│   │   │   ├── ShiftInput.tsx       # Tabs: CSV, Manual, PDF, Photo
│   │   │   ├── PayslipInput.tsx     # Tabs: CSV, Manual, PDF, Photo
│   │   │   ├── ResultsSummary.tsx
│   │   │   ├── ShiftBreakdown.tsx
│   │   │   ├── PayCalculation.tsx
│   │   │   ├── PayslipComparison.tsx
│   │   │   └── DiscrepancyFlags.tsx
│   │   ├── admin/
│   │   │   ├── EBAList.tsx
│   │   │   ├── EBAEditor.tsx
│   │   │   └── ClassificationTable.tsx
│   │   └── ui/
│   │       ├── Card.tsx
│   │       ├── FileUpload.tsx
│   │       ├── Tag.tsx
│   │       └── Button.tsx
│   ├── lib/
│   │   ├── engine/
│   │   │   ├── calculator.ts        # Core calculation engine (pure functions)
│   │   │   ├── overtime.ts          # Overtime calculation logic
│   │   │   ├── penalties.ts         # Penalty calculation logic
│   │   │   ├── oncall.ts            # On-call calculation logic
│   │   │   └── types.ts             # TypeScript interfaces
│   │   ├── parsers/
│   │   │   ├── pdfParser.ts         # pdf.js wrapper
│   │   │   ├── ocrParser.ts         # Tesseract.js wrapper
│   │   │   ├── csvParser.ts         # CSV parsing
│   │   │   ├── payslipParser.ts     # Payslip text → structured data
│   │   │   └── shiftParser.ts       # Shift text → structured data
│   │   ├── ebas/
│   │   │   └── loader.ts            # Load EBA JSON at build time
│   │   └── utils/
│   │       ├── dates.ts             # AU date helpers
│   │       ├── currency.ts          # Formatting
│   │       └── publicHolidays.ts    # AU public holiday detection
│   ├── auth/
│   │   └── [...nextauth]/route.ts   # NextAuth Google OAuth
│   └── styles/
│       └── globals.css
├── .env.local                       # GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, ADMIN_EMAILS, GA4_ID, ADSENSE_ID
├── next.config.js
├── tailwind.config.js
├── package.json
└── README.md
```

---

## Environment Variables

```env
# Google OAuth (for admin)
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
NEXTAUTH_SECRET=random_secret_string
NEXTAUTH_URL=https://drpaychecker.com  # or Netlify URL

# Admin emails (comma separated)
ADMIN_EMAILS=owner@gmail.com

# Google Analytics 4
NEXT_PUBLIC_GA4_ID=G-XXXXXXXXXX

# Google AdSense
NEXT_PUBLIC_ADSENSE_ID=ca-pub-XXXXXXXXXX
```

---

## Pre-Loaded EBA Data (JSON)

The first (and initially only) EBA to include. This is the validated data from a real payslip analysis:

```json
{
  "id": "dit-vphs-ama-2022-2026",
  "name": "Doctors in Training (VPHS) - AMA - Single Interest Employers Agreement 2022-2026",
  "shortName": "DIT VPHS-AMA 2022-26",
  "state": "Victoria",
  "effectiveFrom": "2025-03-01",
  "effectiveTo": "2026-12-31",
  "rateLabel": "FFPPOA 1 March 2025",
  "ftHoursPerWeek": {
    "HMO": 38,
    "MO": 38,
    "SMO": 38,
    "REG": 43
  },
  "hourlyDivisor": {
    "HMO": 38,
    "MO": 38,
    "SMO": 38,
    "REG": 43
  },
  "classifications": [
    { "code": "HM11", "label": "Hospital Medical Officer Year 1 (Intern)", "weeklyRate": 1638.49, "category": "HMO" },
    { "code": "HM12", "label": "Hospital Medical Officer Year 2", "weeklyRate": 1742.45, "category": "HMO" },
    { "code": "HM13", "label": "Hospital Medical Officer Year 3", "weeklyRate": 1888.94, "category": "HMO" },
    { "code": "HM14", "label": "Medical Officer Year 1", "weeklyRate": 2305.31, "category": "MO" },
    { "code": "HM15", "label": "Medical Officer Year 2", "weeklyRate": 2450.07, "category": "MO" },
    { "code": "HM16", "label": "Medical Officer Year 3", "weeklyRate": 2593.86, "category": "MO" },
    { "code": "HM17", "label": "Medical Officer Year 4", "weeklyRate": 2738.20, "category": "MO" },
    { "code": "HM18", "label": "Medical Officer Year 5", "weeklyRate": 2882.42, "category": "MO" },
    { "code": "HM19", "label": "Medical Officer Solely Administrative", "weeklyRate": 2882.42, "category": "MO" },
    { "code": "HM20", "label": "Medical Officer Year 6 and thereafter", "weeklyRate": 3055.36, "category": "MO" },
    { "code": "HM21", "label": "Senior Medical Officer Year 1", "weeklyRate": 3239.63, "category": "SMO" },
    { "code": "HM22", "label": "Senior Medical Officer Year 2", "weeklyRate": 3401.67, "category": "SMO" },
    { "code": "HM23", "label": "Senior Medical Officer Year 3 and thereafter", "weeklyRate": 3571.58, "category": "SMO" },
    { "code": "HM25", "label": "Registrar Year 1", "weeklyRate": 2481.70, "category": "REG" },
    { "code": "HM26", "label": "Registrar Year 2", "weeklyRate": 2623.33, "category": "REG" },
    { "code": "HM27", "label": "Registrar Year 3", "weeklyRate": 2723.30, "category": "REG" },
    { "code": "HM28", "label": "Registrar Year 4", "weeklyRate": 2859.75, "category": "REG" },
    { "code": "HM29", "label": "Registrar Year 5", "weeklyRate": 3253.02, "category": "REG" },
    { "code": "HM30", "label": "Registrar Year 6 and thereafter", "weeklyRate": 3415.81, "category": "REG" }
  ],
  "shiftPenaltyPerShift": {
    "HMO": 40.96,
    "MO": 57.63,
    "SMO": 80.99,
    "REG": 62.04
  },
  "nightDutyHourlyPenalty": {
    "HM11": 10.78, "HM12": 11.46, "HM13": 12.43,
    "HM14": 15.17, "HM15": 16.12, "HM16": 17.06, "HM17": 18.01, "HM18": 18.96,
    "HM20": 20.12,
    "HM21": 21.31, "HM22": 22.38, "HM23": 23.50,
    "HM25": 14.43, "HM26": 15.25, "HM27": 15.83, "HM28": 16.63, "HM29": 18.92, "HM30": 19.86
  },
  "cmeWeekly": {
    "HM11": 74.60,
    "HMO": 90.90,
    "MO": 90.90,
    "SMO": 90.90,
    "REG": 118.90
  },
  "oncallAllowancePerPeriod": {
    "normalPercent": 0.025,
    "publicHolidayPercent": 0.035
  },
  "overtime": {
    "monSatFirst2Hours": 1.50,
    "monSatAfter2Hours": 2.00,
    "sundayAllHours": 2.00,
    "publicHolidayAllHours": 2.50,
    "casualAdditional": 0.25
  },
  "penalties": {
    "weekendOrdinaryMultiplier": 1.50,
    "publicHolidayTotalMultiplier": 2.50,
    "nightDutyPercent": 0.25,
    "fridayPMPercent": 0.25,
    "fridayPMStartHour": 18,
    "fridayPMEndHour": 24,
    "shiftPenaltyTriggerAfterHour": 18
  },
  "mealAllowance": {
    "over11hours": 11.13,
    "over16hours": 8.94,
    "eachSubsequent6hours": 8.94
  },
  "recallMinimumHours": 3,
  "remoteRecallMinimumHours": 1,
  "rules": {
    "highestPenaltyOnly": true,
    "overtimeThresholdIsWeekly": true,
    "shiftPenaltyProRataFriday": true,
    "nightDutyAppliesToFullShiftIfCrossesMidnight": true,
    "penaltiesApplyToWagesNotAllowances": true
  },
  "clauseReferences": {
    "ordinaryHours": "Clause 17, Clause 33.1",
    "overtime": "Clause 36",
    "penalties": "Clause 37",
    "shiftPenalty": "Clause 37.3, Appendix 2 Table 4.1",
    "nightDuty": "Clause 37.5, Appendix 2 Table 4.2",
    "fridayPM": "Clause 37.4",
    "weekend": "Clause 37.2",
    "publicHoliday": "Clause 63.7",
    "oncall": "Clause 38, Appendix 2 Table 2.2(b)",
    "recall": "Clause 39",
    "remoteRecall": "Clause 39A",
    "cme": "Clause 47, Appendix 2 Table 2.1",
    "highestPenalty": "Clause 42.7(d)",
    "mealAllowance": "Appendix 2 Table 2.3",
    "salaryPackaging": "Clause 44",
    "classifications": "Clause 42.7, Appendix 2 Table 1.1"
  }
}
```

---

## Disclaimer Text

Include this on the disclaimer page AND as a collapsible notice at the bottom of every results page:

> **Disclaimer:** Dr PayChecker is an independent tool that provides estimates based on our interpretation of Enterprise Bargaining Agreements. It is not legal, financial, or employment advice. Calculations may not account for all individual circumstances, local arrangements, or EBA amendments. Always verify discrepancies with your payroll department, medical workforce unit, or union (such as AMA Victoria). Dr PayChecker is not affiliated with, endorsed by, or connected to any hospital, health service, government body, or union. Use of this tool is at your own risk.

---

## Testing Checklist

Before launch, verify the calculation engine against this known-correct payslip:

**Test case: Melbourne Health, Pay Period 2025NM17 (26/01/2026 – 08/02/2026)**

| Shifts Worked | |
|---|---|
| 26/01 Mon (PH) | 07:30–17:00 (9.5h) ICU — Australia Day |
| 28/01 Wed | 14:00–00:00 (10h) ICU Evening |
| 29/01 Thu | 14:00–00:00 (10h) ICU Evening |
| 30/01 Fri | 14:00–00:00 (10h) ICU Evening |
| 02/02 Mon | 07:00–17:00 (10h) Ortho |
| 03/02 Tue | 07:00–17:00 (10h) Ortho |
| 04/02 Wed | 07:00–17:00 (10h) Ortho |
| 05/02 Thu | 07:00–17:00 (10h) Ortho |
| 08/02 Sun | On-call 07:00–22:00 (15h standby) |

**Classifications:** Week 1 = HM13, Week 2 = HM14

**Expected payslip lines (all verified correct against EBA):**

| Line | Hours | Rate | Amount |
|------|-------|------|--------|
| Ordinary Hours (HM13) | 38.00 | $49.70895 | $1,888.94 |
| Ordinary Hours (HM14) | 38.00 | $60.66605 | $2,305.31 |
| CME Allowance | — | — | $181.80 |
| Afternoon Shift Penalty (PSG) | 2.47 | $40.96 | $101.04 |
| Standby Oncall Weekend (PSG) | 1.00 | $57.63 | $57.63 |
| Public Hol Penalty 150% | 9.50 | $74.56343 | $708.35 |
| Overtime @ 1.5 (30/01) | 1.50 | $74.56343 | $111.85 |
| Shift Penalty PM 25% (30/01) | 4.50 | $12.42724 | $55.92 |
| Overtime @ 1.5 (05/02) | 2.00 | $90.99908 | $182.00 |
| **TOTAL GROSS** | | | **$5,592.84** |

**Key calculation notes for this test case:**
- Week 1 total: 39.5h → 1.5h OT on last shift (30/01 Friday)
- Week 2 total: 40.0h → 2.0h OT on last shift (05/02 Thursday)
- Shift penalty 2.47 = 28/01 (1.0) + 29/01 (1.0) + 30/01 Fri pro-rata (4h before 6pm ÷ 8.5h ordinary = 0.47)
- Friday PM 25%: 6h (18:00–00:00) minus 1.5h OT (Cl.42.7(d)) = 4.5h
- On-call: 1 period × 2.5% × $2,305.31 = $57.63
- CME: $90.90 × 2 weeks = $181.80

---

## Deployment Checklist

1. Create GitHub repo
2. Connect to Netlify
3. Set environment variables in Netlify dashboard
4. Configure Google OAuth (Google Cloud Console → OAuth consent screen → credentials)
5. Set up Google Analytics 4 property
6. Apply for Google AdSense (needs live site with content first — launch without ads, apply after)
7. Configure custom domain when ready (Netlify DNS)
8. Test calculation engine against test case above
9. Test all four input methods (CSV, manual, PDF, photo)
10. Test admin panel login and EBA editing
11. Lighthouse audit (aim for 90+ on all scores)
12. Submit sitemap to Google Search Console

---

## Future Roadmap (not for MVP)

- User accounts with saved history
- More EBAs (nursing, allied health, other states)
- Bulk period checking (multiple fortnights at once)
- Export discrepancy report as formal PDF letter to payroll
- Integration with roster systems (API)
- Push notifications when new EBA rates take effect
- Community-contributed EBA data with admin approval
- Dark mode
- Multi-language support (for international medical graduates)
