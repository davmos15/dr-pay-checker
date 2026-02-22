import { Shift, EBA, Classification, PayLine } from './types';
import { isFriday, isWeekend, isSunday } from '../utils/dates';
import { roundCents } from '../utils/currency';

/**
 * Calculate shift penalties (Clause 37.3).
 * Flat dollar amount per shift that finishes after 6pm.
 * Friday shifts get pro-rata based on proportion of shift before 6pm.
 */
export function calculateShiftPenalties(
  shifts: Shift[],
  eba: EBA,
  classification: Classification,
  overtimeHoursPerShift: Map<string, number>,
): PayLine[] {
  const lines: PayLine[] = [];
  const penaltyRate = eba.shiftPenaltyPerShift[classification.category];
  let totalShiftPenaltyUnits = 0;

  for (const shift of shifts) {
    if (shift.isOncall) continue;

    // Check if shift finishes after 6pm (18:00)
    // endHour === 0 means midnight, which counts as finishing after 6pm
    const finishesAfter6pm = shift.finishesNextDay || shift.endHour > eba.penalties.shiftPenaltyTriggerAfterHour || shift.endHour === 0;

    if (!finishesAfter6pm) continue;

    if (isFriday(shift.date) && eba.rules.shiftPenaltyProRataFriday) {
      // Friday pro-rata (Clause 37.3(b)):
      // Shift penalty pro-rated by proportion of ordinary hours before 6pm
      const otHours = overtimeHoursPerShift.get(shift.date) || 0;
      const ordinaryHours = shift.hours - otHours;

      if (ordinaryHours <= 0) continue;

      // Hours of the shift before 6pm
      let hoursBeforeSixPM: number;
      if (shift.startHour < 18) {
        hoursBeforeSixPM = Math.min(18 - shift.startHour, ordinaryHours);
      } else {
        hoursBeforeSixPM = 0;
      }
      const proRataFraction = hoursBeforeSixPM / ordinaryHours;
      totalShiftPenaltyUnits += proRataFraction;
    } else {
      totalShiftPenaltyUnits += 1;
    }
  }

  if (totalShiftPenaltyUnits > 0) {
    lines.push({
      type: 'Afternoon Shift Penalty',
      description: `Shift penalty (${roundCents(totalShiftPenaltyUnits)} shifts @ $${penaltyRate})`,
      hours: roundCents(totalShiftPenaltyUnits),
      rate: penaltyRate,
      amount: roundCents(totalShiftPenaltyUnits * penaltyRate),
      clause: eba.clauseReferences.shiftPenalty,
    });
  }

  return lines;
}

/**
 * Calculate night duty allowance (Clause 37.5).
 * 25% of ordinary hourly rate for each hour of a shift that:
 * - Finishes the day after it began (crosses midnight), OR
 * - Begins after midnight and before 6:30am
 * Applies to ALL hours of the qualifying shift, not just post-midnight hours.
 *
 * Subject to highest-penalty rule: hours where overtime applies should be deducted.
 */
export function calculateNightDuty(
  shifts: Shift[],
  eba: EBA,
  classification: Classification,
  overtimeHoursPerShift: Map<string, number>,
): PayLine[] {
  const lines: PayLine[] = [];
  const nightDutyRate = eba.nightDutyHourlyPenalty[classification.code];

  if (!nightDutyRate) return lines;

  let totalNightDutyHours = 0;

  for (const shift of shifts) {
    if (shift.isOncall) continue;

    // Qualifies for night duty?
    const crossesMidnight = shift.finishesNextDay;
    const startsAfterMidnightBefore630 = shift.startHour >= 0 && shift.startHour < 6.5 && !shift.finishesNextDay;

    if (!crossesMidnight && !startsAfterMidnightBefore630) continue;

    // Night duty applies to ALL hours of the qualifying shift
    let eligibleHours = shift.hours;

    // Highest-penalty rule (Clause 42.7(d)): deduct OT hours
    if (eba.rules.highestPenaltyOnly) {
      const otHours = overtimeHoursPerShift.get(shift.date) || 0;
      eligibleHours = Math.max(0, eligibleHours - otHours);
    }

    totalNightDutyHours += eligibleHours;
  }

  if (totalNightDutyHours > 0) {
    lines.push({
      type: 'Night Duty Allowance',
      description: `Night duty 25% (${totalNightDutyHours}h)`,
      hours: totalNightDutyHours,
      rate: nightDutyRate,
      amount: roundCents(totalNightDutyHours * nightDutyRate),
      clause: eba.clauseReferences.nightDuty,
      note: 'Full shift hours for shifts crossing midnight (Cl.37.5)',
    });
  }

  return lines;
}

/**
 * Calculate Friday PM penalty (Clause 37.4).
 * 25% of ordinary hourly rate for hours worked on Friday between 18:00 and midnight.
 * Subject to highest-penalty rule: deduct OT hours from these hours.
 */
export function calculateFridayPMPenalty(
  shifts: Shift[],
  eba: EBA,
  classification: Classification,
  overtimeHoursPerShift: Map<string, number>,
): PayLine[] {
  const lines: PayLine[] = [];
  const hourlyRate = classification.weeklyRate / eba.hourlyDivisor[classification.category];
  const fridayPMRate = hourlyRate * eba.penalties.fridayPMPercent;

  let totalFridayPMHours = 0;

  for (const shift of shifts) {
    if (shift.isOncall) continue;
    if (!isFriday(shift.date)) continue;

    // Calculate hours between 18:00 and midnight (24:00)
    const pmStart = eba.penalties.fridayPMStartHour; // 18
    const pmEnd = eba.penalties.fridayPMEndHour;     // 24

    let fridayPMHours = 0;

    if (shift.finishesNextDay) {
      // Shift goes past midnight — Friday PM hours are from max(start, 18) to 24
      const effectiveStart = Math.max(shift.startHour, pmStart);
      fridayPMHours = pmEnd - effectiveStart;
    } else if (shift.endHour === 0) {
      // endHour 0 means midnight
      const effectiveStart = Math.max(shift.startHour, pmStart);
      fridayPMHours = 24 - effectiveStart;
    } else if (shift.endHour > pmStart) {
      const effectiveStart = Math.max(shift.startHour, pmStart);
      const effectiveEnd = Math.min(shift.endHour, pmEnd);
      fridayPMHours = Math.max(0, effectiveEnd - effectiveStart);
    }

    if (fridayPMHours <= 0) continue;

    // Highest-penalty rule: deduct OT hours
    if (eba.rules.highestPenaltyOnly) {
      const otHours = overtimeHoursPerShift.get(shift.date) || 0;
      fridayPMHours = Math.max(0, fridayPMHours - otHours);
    }

    totalFridayPMHours += fridayPMHours;
  }

  if (totalFridayPMHours > 0) {
    lines.push({
      type: 'Friday PM Penalty 25%',
      description: `Friday PM hours 18:00-00:00 (${totalFridayPMHours}h @ 25%)`,
      hours: totalFridayPMHours,
      rate: roundCents(fridayPMRate * 100) / 100,
      amount: roundCents(totalFridayPMHours * fridayPMRate),
      clause: eba.clauseReferences.fridayPM,
      note: eba.rules.highestPenaltyOnly ? 'OT hours deducted per Cl.42.7(d)' : undefined,
    });
  }

  return lines;
}

/**
 * Calculate weekend penalty (Clause 37.2).
 * Saturday and Sunday ordinary hours: 150% of hourly rate.
 * The penalty portion is the extra 50% on top of ordinary (which is already paid as base).
 * Weekend OT hours use overtime rates instead, not weekend penalty.
 */
export function calculateWeekendPenalty(
  shifts: Shift[],
  eba: EBA,
  classification: Classification,
  overtimeHoursPerShift: Map<string, number>,
): PayLine[] {
  const lines: PayLine[] = [];
  const hourlyRate = classification.weeklyRate / eba.hourlyDivisor[classification.category];
  // The penalty is the extra 50% on top (ordinary already counted in base)
  const weekendExtraRate = hourlyRate * (eba.penalties.weekendOrdinaryMultiplier - 1.0);

  let totalWeekendOrdinaryHours = 0;

  for (const shift of shifts) {
    if (shift.isOncall) continue;
    if (!isWeekend(shift.date)) continue;
    if (shift.isPublicHoliday) continue; // PH rate supersedes weekend rate

    let ordinaryHours = shift.hours;
    // Deduct OT hours — weekend OT uses OT rates, not weekend penalty
    const otHours = overtimeHoursPerShift.get(shift.date) || 0;
    ordinaryHours = Math.max(0, ordinaryHours - otHours);

    totalWeekendOrdinaryHours += ordinaryHours;
  }

  if (totalWeekendOrdinaryHours > 0) {
    lines.push({
      type: 'Weekend Penalty 50%',
      description: `Weekend ordinary hours at 150% (${totalWeekendOrdinaryHours}h)`,
      hours: totalWeekendOrdinaryHours,
      rate: roundCents(weekendExtraRate * 100) / 100,
      amount: roundCents(totalWeekendOrdinaryHours * weekendExtraRate),
      clause: eba.clauseReferences.weekend,
    });
  }

  return lines;
}

/**
 * Calculate public holiday penalty (Clause 63).
 * Doctor who works on a public holiday: paid at 250% total.
 * Expressed as ordinary pay (already in base) + 150% penalty loading.
 */
export function calculatePublicHolidayPenalty(
  shifts: Shift[],
  eba: EBA,
  classification: Classification,
): PayLine[] {
  const lines: PayLine[] = [];
  const hourlyRate = classification.weeklyRate / eba.hourlyDivisor[classification.category];
  // PH total is 250%, ordinary already paid in base, so additional is 150%
  const phExtraRate = hourlyRate * (eba.penalties.publicHolidayTotalMultiplier - 1.0);

  let totalPHHours = 0;

  for (const shift of shifts) {
    if (shift.isOncall) continue;
    if (!shift.isPublicHoliday) continue;

    totalPHHours += shift.hours;
  }

  if (totalPHHours > 0) {
    lines.push({
      type: 'Public Holiday Penalty 150%',
      description: `Public holiday hours at 250% (${totalPHHours}h, additional 150%)`,
      hours: totalPHHours,
      rate: roundCents(phExtraRate * 100) / 100,
      amount: roundCents(totalPHHours * phExtraRate),
      clause: eba.clauseReferences.publicHoliday,
    });
  }

  return lines;
}
