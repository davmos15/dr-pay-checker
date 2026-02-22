import { Shift, PayslipLine } from '../engine/types';

/**
 * Parse a CSV string into Shift objects.
 * Expected columns: date,start,end,oncall,publicholiday
 */
export function parseShiftCSV(csvText: string): Shift[] {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];

  return lines.slice(1).map(line => {
    const parts = line.split(',').map(p => p.trim());
    const [dateStr, startStr, endStr, oncallStr, phStr] = parts;

    const startHour = timeToDecimal(startStr || '');
    const endHour = timeToDecimal(endStr || '');
    const isOncall = oncallStr?.toLowerCase() === 'true' || oncallStr === '1';
    const isPublicHoliday = phStr?.toLowerCase() === 'true' || phStr === '1';

    let hours: number;
    if (endHour === 0 && startHour > 0) {
      hours = 24 - startHour;
    } else if (endHour <= startHour) {
      hours = 24 - startHour + endHour;
    } else {
      hours = endHour - startHour;
    }

    const finishesNextDay = endHour !== 0 && endHour < startHour;

    return {
      date: dateStr || '',
      startHour,
      endHour,
      hours,
      finishesNextDay,
      isOncall,
      oncallHours: isOncall ? hours : 0,
      isPublicHoliday,
    };
  }).filter(s => s.date);
}

/**
 * Parse a CSV string into PayslipLine objects.
 * Expected columns: description,hours,rate,amount
 */
export function parsePayslipCSV(csvText: string): PayslipLine[] {
  const lines = csvText.trim().split('\n');
  if (lines.length < 2) return [];

  return lines.slice(1).map(line => {
    const parts = line.split(',').map(p => p.trim());
    return {
      description: parts[0] || '',
      hours: parseFloat(parts[1]) || 0,
      rate: parseFloat(parts[2]) || 0,
      amount: parseFloat(parts[3]) || 0,
    };
  }).filter(l => l.description && l.amount !== 0);
}

function timeToDecimal(time: string): number {
  if (!time) return 0;
  const [h, m] = time.split(':').map(Number);
  return (h || 0) + (m || 0) / 60;
}
