// ── Core Input Types ──

export interface Shift {
  date: string;             // dd/mm/yyyy
  startHour: number;        // decimal e.g. 14.0 (2pm), 7.5 (7:30am)
  endHour: number;          // decimal e.g. 0.0 (midnight), 17.0 (5pm)
  hours: number;            // total hours worked
  finishesNextDay: boolean; // shift crosses midnight
  isOncall: boolean;        // on-call only (no active hours)
  oncallHours: number;      // hours of on-call standby
  isPublicHoliday: boolean;
}

export type ClassificationCategory = 'HMO' | 'MO' | 'SMO' | 'REG';

export interface Classification {
  code: string;
  label: string;
  weeklyRate: number;
  category: ClassificationCategory;
}

export interface EBA {
  id: string;
  name: string;
  shortName: string;
  state: string;
  effectiveFrom: string;
  effectiveTo: string;
  rateLabel: string;
  ftHoursPerWeek: Record<ClassificationCategory, number>;
  hourlyDivisor: Record<ClassificationCategory, number>;
  classifications: Classification[];
  shiftPenaltyPerShift: Record<ClassificationCategory, number>;
  nightDutyHourlyPenalty: Record<string, number>;
  cmeWeekly: Record<string, number>;
  oncallAllowancePerPeriod: {
    normalPercent: number;
    publicHolidayPercent: number;
  };
  overtime: {
    monSatFirst2Hours: number;
    monSatAfter2Hours: number;
    sundayAllHours: number;
    publicHolidayAllHours: number;
    casualAdditional: number;
  };
  penalties: {
    weekendOrdinaryMultiplier: number;
    publicHolidayTotalMultiplier: number;
    nightDutyPercent: number;
    fridayPMPercent: number;
    fridayPMStartHour: number;
    fridayPMEndHour: number;
    shiftPenaltyTriggerAfterHour: number;
  };
  mealAllowance: {
    over11hours: number;
    over16hours: number;
    eachSubsequent6hours: number;
  };
  recallMinimumHours: number;
  remoteRecallMinimumHours: number;
  rules: {
    highestPenaltyOnly: boolean;
    overtimeThresholdIsWeekly: boolean;
    shiftPenaltyProRataFriday: boolean;
    nightDutyAppliesToFullShiftIfCrossesMidnight: boolean;
    penaltiesApplyToWagesNotAllowances: boolean;
  };
  clauseReferences: Record<string, string>;
}

// ── Calculation Input ──

export interface CalculationInput {
  shifts: Shift[];
  eba: EBA;
  classificationWeek1: Classification;
  classificationWeek2: Classification;
  payPeriodStart: string; // dd/mm/yyyy
  publicHolidayDates: string[]; // dd/mm/yyyy[]
}

// ── Calculation Output ──

export interface PayLine {
  type: string;             // e.g. "Ordinary Hours", "Overtime @ 1.5x"
  description: string;      // human-readable with date/context
  hours: number;
  rate: number;
  amount: number;
  clause: string;           // EBA clause reference
  note?: string;            // e.g. "Reduced by OT overlap (Cl.42.7(d))"
}

export interface ShiftResult {
  date: string;
  dayName: string;
  startTime: string;
  endTime: string;
  hours: number;
  classification: string;
  week: 1 | 2;
  flags: string[];          // e.g. ['Public Holiday', 'Night Duty', 'On-Call']
  penalties: string[];      // descriptions of penalties applied
  ordinaryHours: number;
  overtimeHours: number;
}

export interface CalculationResult {
  lines: PayLine[];
  shifts: ShiftResult[];
  totalEBA: number;
  warnings: string[];
}

// ── Payslip Types ──

export interface PayslipLine {
  description: string;
  hours: number;
  rate: number;
  amount: number;
}

export interface ParsedPayslip {
  lines: PayslipLine[];
  totalGross: number;
  payPeriod?: string;
  classification?: string;
}

// ── Additional Hours Types ──

export type AdditionalHourType =
  | 'Overtime'
  | 'Conference Leave'
  | 'Study Leave'
  | 'CME Hours'
  | 'ADO'
  | 'Professional Development';

export const ADDITIONAL_HOUR_TYPES: AdditionalHourType[] = [
  'Overtime',
  'Conference Leave',
  'Study Leave',
  'CME Hours',
  'ADO',
  'Professional Development',
];

export interface AdditionalHourEntry {
  type: AdditionalHourType;
  hours: number;
  date?: string; // dd/mm/yyyy
}

// ── PDF Extraction Types ──

export interface PDFExtractionResult {
  rawText: string;
  detectedEBAId: string | null;
  detectedClassificationCodes: string[];
  payslipLines: PayslipLine[];
  payPeriod?: string;
  confidence: 'high' | 'medium' | 'low';
  warnings: string[];
}

export interface ShiftPDFExtractionResult {
  rawText: string;
  shifts: Array<{
    date: string;
    startTime: string;
    endTime: string;
    isOncall: boolean;
  }>;
  confidence: 'high' | 'medium' | 'low';
  warnings: string[];
}

// ── Payslip Upload Data (Step 1 output) ──

export interface PayslipUploadData {
  eba: EBA;
  classificationWeek1: Classification;
  classificationWeek2: Classification;
  publicHolidayDates: string[];
  payslipLines: PayslipLine[];
  additionalHours: AdditionalHourEntry[];
}

// ── Comparison Types ──

export type MatchStatus = 'match' | 'discrepancy' | 'missing_from_payslip' | 'unknown_on_payslip';

export interface ComparisonLine {
  ebaLine?: PayLine;
  payslipLine?: PayslipLine;
  status: MatchStatus;
  difference: number;
  note: string;
}

export interface ComparisonResult {
  matches: ComparisonLine[];
  totalEBA: number;
  totalPayslip: number;
  totalDifference: number;
  overallStatus: 'match' | 'potential_underpayment' | 'potential_overpayment';
}
