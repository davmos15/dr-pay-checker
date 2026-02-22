import { Shift, EBA, Classification, PayLine } from './types';
import { isSunday, isWeekend } from '../utils/dates';
import { roundCents } from '../utils/currency';

/**
 * Calculate overtime for a week of shifts.
 *
 * Overtime is calculated on a WEEKLY basis (not daily).
 * Hours worked in excess of ordinary hours per week trigger OT.
 * OT is attributed to the last shift(s) of the week chronologically.
 *
 * Returns PayLine entries for overtime and the hours per shift consumed as OT.
 */
export function calculateWeeklyOvertime(
  weekShifts: Shift[],
  eba: EBA,
  classification: Classification,
  weekNumber: 1 | 2,
): { lines: PayLine[]; overtimeHoursPerShift: Map<string, number> } {
  const lines: PayLine[] = [];
  const overtimeHoursPerShift = new Map<string, number>();

  const ordinaryHoursPerWeek = eba.ftHoursPerWeek[classification.category];
  const hourlyRate = classification.weeklyRate / eba.hourlyDivisor[classification.category];

  // Filter out on-call-only shifts — they don't count towards hours worked
  const workedShifts = weekShifts
    .filter(s => !s.isOncall)
    .sort((a, b) => {
      // Sort chronologically by date, then by start hour
      const [aDay, aMonth, aYear] = a.date.split('/').map(Number);
      const [bDay, bMonth, bYear] = b.date.split('/').map(Number);
      const aDate = new Date(aYear, aMonth - 1, aDay).getTime();
      const bDate = new Date(bYear, bMonth - 1, bDay).getTime();
      if (aDate !== bDate) return aDate - bDate;
      return a.startHour - b.startHour;
    });

  const totalWorkedHours = workedShifts.reduce((sum, s) => sum + s.hours, 0);
  const overtimeTotal = Math.max(0, totalWorkedHours - ordinaryHoursPerWeek);

  if (overtimeTotal <= 0) {
    return { lines, overtimeHoursPerShift };
  }

  // Attribute OT to the last shift(s) of the week
  let remainingOT = overtimeTotal;
  for (let i = workedShifts.length - 1; i >= 0 && remainingOT > 0; i--) {
    const shift = workedShifts[i];
    const otFromThisShift = Math.min(remainingOT, shift.hours);
    overtimeHoursPerShift.set(shift.date, otFromThisShift);
    remainingOT -= otFromThisShift;

    // Determine OT rate based on day type
    if (shift.isPublicHoliday) {
      // Public holiday OT: 250% (but PH penalty already includes base pay, so this is handled differently)
      // PH hours are paid at 250% total — OT doesn't stack on top of PH rate
      // The PH penalty handler pays these hours. OT hours on PH are not separately calculated
      // because 250% > 150%/200%, highest penalty rule applies
      // We still track the hours as OT for the highest-penalty rule
    } else if (isSunday(shift.date)) {
      // Sunday OT: 200% all hours
      const amount = roundCents(otFromThisShift * hourlyRate * eba.overtime.sundayAllHours);
      lines.push({
        type: 'Overtime @ 2.0x',
        description: `Sunday overtime (${shift.date})`,
        hours: otFromThisShift,
        rate: roundCents(hourlyRate * eba.overtime.sundayAllHours * 100) / 100,
        amount,
        clause: eba.clauseReferences.overtime,
        note: `Week ${weekNumber} total ${totalWorkedHours}h exceeds ${ordinaryHoursPerWeek}h ordinary`,
      });
    } else {
      // Mon-Sat OT: first 2h at 150%, remainder at 200%
      const first2h = Math.min(otFromThisShift, 2);
      const after2h = Math.max(0, otFromThisShift - 2);

      if (first2h > 0) {
        const rate150 = hourlyRate * eba.overtime.monSatFirst2Hours;
        lines.push({
          type: 'Overtime @ 1.5x',
          description: `Overtime first ${first2h}h (${shift.date})`,
          hours: first2h,
          rate: roundCents(rate150 * 100) / 100,
          amount: roundCents(first2h * rate150),
          clause: eba.clauseReferences.overtime,
          note: `Week ${weekNumber} total ${totalWorkedHours}h exceeds ${ordinaryHoursPerWeek}h ordinary`,
        });
      }

      if (after2h > 0) {
        const rate200 = hourlyRate * eba.overtime.monSatAfter2Hours;
        lines.push({
          type: 'Overtime @ 2.0x',
          description: `Overtime after 2h (${shift.date})`,
          hours: after2h,
          rate: roundCents(rate200 * 100) / 100,
          amount: roundCents(after2h * rate200),
          clause: eba.clauseReferences.overtime,
        });
      }
    }
  }

  return { lines, overtimeHoursPerShift };
}
