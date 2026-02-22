import { parseAUDate, formatAUDate } from './dates';

/**
 * Australian (Victoria) public holidays.
 * Returns known fixed-date public holidays for a given year.
 * Easter dates are pre-calculated for relevant years.
 */

interface EasterDates {
  goodFriday: string;
  easterSaturday: string;
  easterMonday: string;
}

// Easter Sunday dates (pre-calculated, add more years as needed)
const EASTER_SUNDAYS: Record<number, [number, number]> = {
  2024: [3, 31],  // March 31
  2025: [4, 20],  // April 20
  2026: [4, 5],   // April 5
  2027: [3, 28],  // March 28
  2028: [4, 16],  // April 16
  2029: [4, 1],   // April 1
  2030: [4, 21],  // April 21
};

function getEasterDates(year: number): EasterDates | null {
  const easter = EASTER_SUNDAYS[year];
  if (!easter) return null;
  const [month, day] = easter;
  const easterSunday = new Date(year, month - 1, day);

  const goodFriday = new Date(easterSunday);
  goodFriday.setDate(easterSunday.getDate() - 2);

  const easterSaturday = new Date(easterSunday);
  easterSaturday.setDate(easterSunday.getDate() - 1);

  const easterMonday = new Date(easterSunday);
  easterMonday.setDate(easterSunday.getDate() + 1);

  return {
    goodFriday: formatAUDate(goodFriday),
    easterSaturday: formatAUDate(easterSaturday),
    easterMonday: formatAUDate(easterMonday),
  };
}

/**
 * Get all Victorian public holidays for a given year.
 * Returns array of dd/mm/yyyy strings.
 */
export function getPublicHolidays(year: number): string[] {
  const holidays: string[] = [];

  // New Year's Day — 1 January
  holidays.push(`01/01/${year}`);

  // Australia Day — 26 January
  holidays.push(`26/01/${year}`);

  // Easter dates
  const easter = getEasterDates(year);
  if (easter) {
    holidays.push(easter.goodFriday);
    holidays.push(easter.easterSaturday);
    holidays.push(easter.easterMonday);
  }

  // Anzac Day — 25 April
  holidays.push(`25/04/${year}`);

  // Queen's/King's Birthday — second Monday of June (Victoria)
  const june1 = new Date(year, 5, 1);
  const firstMondayOffset = (8 - june1.getDay()) % 7;
  const secondMonday = new Date(year, 5, 1 + firstMondayOffset + 7);
  holidays.push(formatAUDate(secondMonday));

  // Melbourne Cup Day — first Tuesday of November (Metro Melbourne)
  const nov1 = new Date(year, 10, 1);
  const firstTuesdayOffset = (9 - nov1.getDay()) % 7;
  const firstTuesday = new Date(year, 10, 1 + firstTuesdayOffset);
  holidays.push(formatAUDate(firstTuesday));

  // Christmas Day — 25 December
  holidays.push(`25/12/${year}`);

  // Boxing Day — 26 December
  holidays.push(`26/12/${year}`);

  return holidays;
}

/** Check if a dd/mm/yyyy string is in a list of public holiday dates. */
export function isPublicHoliday(dateStr: string, publicHolidays: string[]): boolean {
  return publicHolidays.includes(dateStr);
}
