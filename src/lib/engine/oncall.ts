import { Shift, EBA, Classification, PayLine } from './types';
import { roundCents } from '../utils/currency';

/**
 * Calculate on-call allowance (Clause 38).
 *
 * Allowance per on-call period (NOT per hour):
 * - Normal: 2.5% of Doctor's ordinary weekly rate
 * - Public holiday: 3.5% of Doctor's ordinary weekly rate
 * Each on-call period capped at 16 hours for payment purposes.
 */
export function calculateOnCall(
  shifts: Shift[],
  eba: EBA,
  classification: Classification,
): PayLine[] {
  const lines: PayLine[] = [];

  let normalOncallPeriods = 0;
  let phOncallPeriods = 0;

  for (const shift of shifts) {
    if (!shift.isOncall) continue;

    if (shift.isPublicHoliday) {
      phOncallPeriods += 1;
    } else {
      normalOncallPeriods += 1;
    }
  }

  if (normalOncallPeriods > 0) {
    const allowancePerPeriod = roundCents(classification.weeklyRate * eba.oncallAllowancePerPeriod.normalPercent);
    lines.push({
      type: 'On-Call Allowance',
      description: `Standby on-call (${normalOncallPeriods} period${normalOncallPeriods > 1 ? 's' : ''} @ 2.5% of $${classification.weeklyRate})`,
      hours: normalOncallPeriods,
      rate: allowancePerPeriod,
      amount: roundCents(normalOncallPeriods * allowancePerPeriod),
      clause: eba.clauseReferences.oncall,
    });
  }

  if (phOncallPeriods > 0) {
    const allowancePerPeriod = roundCents(classification.weeklyRate * eba.oncallAllowancePerPeriod.publicHolidayPercent);
    lines.push({
      type: 'On-Call Allowance (PH)',
      description: `Public holiday on-call (${phOncallPeriods} period${phOncallPeriods > 1 ? 's' : ''} @ 3.5% of $${classification.weeklyRate})`,
      hours: phOncallPeriods,
      rate: allowancePerPeriod,
      amount: roundCents(phOncallPeriods * allowancePerPeriod),
      clause: eba.clauseReferences.oncall,
    });
  }

  return lines;
}

/**
 * Calculate CME allowance (Clause 47).
 * Paid weekly. For a fortnightly period: one week per classification if they differ.
 */
export function calculateCME(
  eba: EBA,
  classificationWeek1: Classification,
  classificationWeek2: Classification,
): PayLine[] {
  const lines: PayLine[] = [];

  // Look up CME rate: first try by specific code (e.g. HM11), then by category
  const getCMERate = (classification: Classification): number => {
    if (eba.cmeWeekly[classification.code] !== undefined) {
      return eba.cmeWeekly[classification.code];
    }
    return eba.cmeWeekly[classification.category] || 0;
  };

  const week1Rate = getCMERate(classificationWeek1);
  const week2Rate = getCMERate(classificationWeek2);
  const totalCME = roundCents(week1Rate + week2Rate);

  if (totalCME > 0) {
    lines.push({
      type: 'CME Allowance',
      description: `CME allowance (2 weeks)`,
      hours: 0,
      rate: 0,
      amount: totalCME,
      clause: eba.clauseReferences.cme,
    });
  }

  return lines;
}

/**
 * Calculate meal allowance (Appendix 2, Table 2.3).
 * - Work in excess of 11 hours in 24 hours: $11.13
 * - Work in excess of 16 hours in 24 hours: additional $8.94
 * - Each subsequent 6-hour period: $8.94
 */
export function calculateMealAllowance(
  shifts: Shift[],
  eba: EBA,
): PayLine[] {
  const lines: PayLine[] = [];
  let totalMealAllowance = 0;

  for (const shift of shifts) {
    if (shift.isOncall) continue;

    let mealAmount = 0;
    if (shift.hours > 16) {
      mealAmount = eba.mealAllowance.over11hours + eba.mealAllowance.over16hours;
      // Each subsequent 6-hour period
      const excessOver16 = shift.hours - 16;
      const additional6hPeriods = Math.floor(excessOver16 / 6);
      mealAmount += additional6hPeriods * eba.mealAllowance.eachSubsequent6hours;
    } else if (shift.hours > 11) {
      mealAmount = eba.mealAllowance.over11hours;
    }

    totalMealAllowance += mealAmount;
  }

  if (totalMealAllowance > 0) {
    lines.push({
      type: 'Meal Allowance',
      description: `Meal allowance for shifts exceeding 11 hours`,
      hours: 0,
      rate: 0,
      amount: roundCents(totalMealAllowance),
      clause: eba.clauseReferences.mealAllowance,
    });
  }

  return lines;
}
