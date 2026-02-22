import {
  CalculationInput,
  CalculationResult,
  PayLine,
  ShiftResult,
  Shift,
  EBA,
  Classification,
} from './types';
import { calculateWeeklyOvertime } from './overtime';
import {
  calculateShiftPenalties,
  calculateNightDuty,
  calculateFridayPMPenalty,
  calculateWeekendPenalty,
  calculatePublicHolidayPenalty,
} from './penalties';
import { calculateOnCall, calculateCME, calculateMealAllowance } from './oncall';
import { getDayName, getWeekInPayPeriod } from '../utils/dates';
import { roundCents } from '../utils/currency';

/**
 * Main calculation engine. Pure function — no side effects.
 *
 * Takes shifts, EBA data, and classifications; returns full pay breakdown.
 */
export function calculatePay(input: CalculationInput): CalculationResult {
  const { shifts, eba, classificationWeek1, classificationWeek2, payPeriodStart } = input;
  const lines: PayLine[] = [];
  const warnings: string[] = [];

  // Split shifts into week 1 and week 2
  const week1Shifts: Shift[] = [];
  const week2Shifts: Shift[] = [];

  for (const shift of shifts) {
    const week = getWeekInPayPeriod(shift.date, payPeriodStart);
    if (week === 1) {
      week1Shifts.push(shift);
    } else {
      week2Shifts.push(shift);
    }
  }

  // ── 1. Ordinary Hours ──
  const week1WorkedShifts = week1Shifts.filter(s => !s.isOncall);
  const week2WorkedShifts = week2Shifts.filter(s => !s.isOncall);
  const week1TotalHours = week1WorkedShifts.reduce((sum, s) => sum + s.hours, 0);
  const week2TotalHours = week2WorkedShifts.reduce((sum, s) => sum + s.hours, 0);

  const week1OrdinaryHours = Math.min(week1TotalHours, eba.ftHoursPerWeek[classificationWeek1.category]);
  const week2OrdinaryHours = Math.min(week2TotalHours, eba.ftHoursPerWeek[classificationWeek2.category]);

  // Week 1 ordinary hours
  if (week1OrdinaryHours > 0) {
    const hourlyRate = classificationWeek1.weeklyRate / eba.hourlyDivisor[classificationWeek1.category];
    lines.push({
      type: 'Ordinary Hours',
      description: `Ordinary hours Week 1 (${classificationWeek1.code} — ${classificationWeek1.label})`,
      hours: week1OrdinaryHours,
      rate: roundCents(hourlyRate * 100000) / 100000,
      amount: roundCents(week1OrdinaryHours * hourlyRate),
      clause: eba.clauseReferences.ordinaryHours,
    });
  }

  // Week 2 ordinary hours
  if (week2OrdinaryHours > 0) {
    const hourlyRate = classificationWeek2.weeklyRate / eba.hourlyDivisor[classificationWeek2.category];
    lines.push({
      type: 'Ordinary Hours',
      description: `Ordinary hours Week 2 (${classificationWeek2.code} — ${classificationWeek2.label})`,
      hours: week2OrdinaryHours,
      rate: roundCents(hourlyRate * 100000) / 100000,
      amount: roundCents(week2OrdinaryHours * hourlyRate),
      clause: eba.clauseReferences.ordinaryHours,
    });
  }

  // ── 2. Overtime (weekly basis) ──
  const week1OT = calculateWeeklyOvertime(week1Shifts, eba, classificationWeek1, 1);
  const week2OT = calculateWeeklyOvertime(week2Shifts, eba, classificationWeek2, 2);
  lines.push(...week1OT.lines);
  lines.push(...week2OT.lines);

  // Merge OT hours maps
  const allOvertimeHours = new Map<string, number>();
  for (const [date, hours] of week1OT.overtimeHoursPerShift) {
    allOvertimeHours.set(date, (allOvertimeHours.get(date) || 0) + hours);
  }
  for (const [date, hours] of week2OT.overtimeHoursPerShift) {
    allOvertimeHours.set(date, (allOvertimeHours.get(date) || 0) + hours);
  }

  // ── 3. Penalties ──
  // Shift penalties — use classification for the relevant week
  const week1ShiftPenalties = calculateShiftPenalties(week1Shifts, eba, classificationWeek1, allOvertimeHours);
  const week2ShiftPenalties = calculateShiftPenalties(week2Shifts, eba, classificationWeek2, allOvertimeHours);
  lines.push(...week1ShiftPenalties);
  lines.push(...week2ShiftPenalties);

  // Night duty
  const week1NightDuty = calculateNightDuty(week1Shifts, eba, classificationWeek1, allOvertimeHours);
  const week2NightDuty = calculateNightDuty(week2Shifts, eba, classificationWeek2, allOvertimeHours);
  lines.push(...week1NightDuty);
  lines.push(...week2NightDuty);

  // Friday PM penalty
  const week1FridayPM = calculateFridayPMPenalty(week1Shifts, eba, classificationWeek1, allOvertimeHours);
  const week2FridayPM = calculateFridayPMPenalty(week2Shifts, eba, classificationWeek2, allOvertimeHours);
  lines.push(...week1FridayPM);
  lines.push(...week2FridayPM);

  // Weekend penalty
  const week1Weekend = calculateWeekendPenalty(week1Shifts, eba, classificationWeek1, allOvertimeHours);
  const week2Weekend = calculateWeekendPenalty(week2Shifts, eba, classificationWeek2, allOvertimeHours);
  lines.push(...week1Weekend);
  lines.push(...week2Weekend);

  // Public holiday penalty
  const week1PH = calculatePublicHolidayPenalty(week1Shifts, eba, classificationWeek1);
  const week2PH = calculatePublicHolidayPenalty(week2Shifts, eba, classificationWeek2);
  lines.push(...week1PH);
  lines.push(...week2PH);

  // ── 4. On-call ──
  // On-call uses the classification of the week the on-call falls in
  const week1OnCall = calculateOnCall(week1Shifts, eba, classificationWeek1);
  const week2OnCall = calculateOnCall(week2Shifts, eba, classificationWeek2);
  lines.push(...week1OnCall);
  lines.push(...week2OnCall);

  // ── 5. CME Allowance ──
  const cmeLines = calculateCME(eba, classificationWeek1, classificationWeek2);
  lines.push(...cmeLines);

  // ── 6. Meal Allowance ──
  const mealLines = calculateMealAllowance(shifts, eba);
  lines.push(...mealLines);

  // ── Build shift results ──
  const shiftResults: ShiftResult[] = shifts.map(shift => {
    const week = getWeekInPayPeriod(shift.date, payPeriodStart);
    const classification = week === 1 ? classificationWeek1 : classificationWeek2;
    const otHours = allOvertimeHours.get(shift.date) || 0;
    const ordinaryHours = Math.max(0, shift.hours - otHours);

    const flags: string[] = [];
    if (shift.isPublicHoliday) flags.push('Public Holiday');
    if (shift.isOncall) flags.push('On-Call');
    if (shift.finishesNextDay) flags.push('Night Duty');

    const penalties: string[] = [];
    if (shift.isPublicHoliday && !shift.isOncall) penalties.push('PH 250%');
    if (otHours > 0) penalties.push(`OT ${otHours}h`);

    const startH = Math.floor(shift.startHour);
    const startM = String(Math.round((shift.startHour - startH) * 60)).padStart(2, '0');
    const endH = Math.floor(shift.endHour);
    const endM = String(Math.round((shift.endHour - endH) * 60)).padStart(2, '0');

    return {
      date: shift.date,
      dayName: getDayName(shift.date),
      startTime: `${String(startH).padStart(2, '0')}:${startM}`,
      endTime: `${String(endH).padStart(2, '0')}:${endM}`,
      hours: shift.hours,
      classification: classification.code,
      week,
      flags,
      penalties,
      ordinaryHours,
      overtimeHours: otHours,
    };
  });

  // ── Calculate total ──
  const totalEBA = roundCents(lines.reduce((sum, line) => sum + line.amount, 0));

  // ── Warnings ──
  if (classificationWeek1.code !== classificationWeek2.code) {
    warnings.push(`Mid-fortnight classification change: ${classificationWeek1.code} (Week 1) → ${classificationWeek2.code} (Week 2)`);
  }

  return {
    lines,
    shifts: shiftResults,
    totalEBA,
    warnings,
  };
}
