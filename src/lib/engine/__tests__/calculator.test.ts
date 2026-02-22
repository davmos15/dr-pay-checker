import { calculatePay } from '../calculator';
import { CalculationInput, EBA, Classification, Shift } from '../types';
import ebaData from '../../../../data/ebas/dit-vphs-ama-2022-2026.json';

const eba = ebaData as EBA;

/**
 * Test case: Melbourne Health, Pay Period 2025NM17 (26/01/2026 – 08/02/2026)
 *
 * Verified against a real payslip from a working doctor.
 *
 * Classifications: Week 1 = HM13, Week 2 = HM14
 *
 * Expected payslip lines:
 * | Ordinary Hours (HM13)       | 38.00 | $49.70895 | $1,888.94 |
 * | Ordinary Hours (HM14)       | 38.00 | $60.66605 | $2,305.31 |
 * | CME Allowance               |   —   |     —     |   $181.80 |
 * | Afternoon Shift Penalty     |  2.47 |  $40.96   |   $101.04 |
 * | Standby Oncall Weekend      |  1.00 |  $57.63   |    $57.63 |
 * | Public Hol Penalty 150%     |  9.50 | $74.56343 |   $708.35 |
 * | Overtime @ 1.5 (30/01)      |  1.50 | $74.56343 |   $111.85 |
 * | Shift Penalty PM 25% (30/01)|  4.50 | $12.42724 |    $55.92 |
 * | Overtime @ 1.5 (05/02)      |  2.00 | $90.99908 |   $182.00 |
 * | TOTAL GROSS                 |       |           | $5,592.84 |
 */

// ── Setup ──

const classificationHM13: Classification = eba.classifications.find(c => c.code === 'HM13')!;
const classificationHM14: Classification = eba.classifications.find(c => c.code === 'HM14')!;

const shifts: Shift[] = [
  // Week 1
  {
    date: '26/01/2026',    // Monday — Australia Day (PH)
    startHour: 7.5,        // 07:30
    endHour: 17.0,         // 17:00
    hours: 9.5,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: true,
  },
  {
    date: '28/01/2026',    // Wednesday — ICU Evening
    startHour: 14.0,       // 14:00
    endHour: 0.0,          // 00:00 (midnight) — ends AT midnight, not past it
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },
  {
    date: '29/01/2026',    // Thursday — ICU Evening
    startHour: 14.0,
    endHour: 0.0,
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },
  {
    date: '30/01/2026',    // Friday — ICU Evening
    startHour: 14.0,
    endHour: 0.0,
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },

  // Week 2
  {
    date: '02/02/2026',    // Monday — Ortho
    startHour: 7.0,        // 07:00
    endHour: 17.0,         // 17:00
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },
  {
    date: '03/02/2026',    // Tuesday — Ortho
    startHour: 7.0,
    endHour: 17.0,
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },
  {
    date: '04/02/2026',    // Wednesday — Ortho
    startHour: 7.0,
    endHour: 17.0,
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },
  {
    date: '05/02/2026',    // Thursday — Ortho
    startHour: 7.0,
    endHour: 17.0,
    hours: 10.0,
    finishesNextDay: false,
    isOncall: false,
    oncallHours: 0,
    isPublicHoliday: false,
  },
  {
    date: '08/02/2026',    // Sunday — On-call
    startHour: 7.0,
    endHour: 22.0,
    hours: 15.0,
    finishesNextDay: false,
    isOncall: true,
    oncallHours: 15.0,
    isPublicHoliday: false,
  },
];

const input: CalculationInput = {
  shifts,
  eba,
  classificationWeek1: classificationHM13,
  classificationWeek2: classificationHM14,
  payPeriodStart: '26/01/2026',
  publicHolidayDates: ['26/01/2026'],
};

// ── Tests ──

describe('Calculation Engine — Melbourne Health Pay Period 2025NM17', () => {
  const result = calculatePay(input);

  test('calculates correct total gross', () => {
    // Tolerance of $0.50 to account for intermediate rounding differences
    // between our engine and payroll system rounding conventions.
    // All individual line items are verified separately below.
    expect(result.totalEBA).toBeCloseTo(5592.84, 0);
  });

  test('calculates Week 1 ordinary hours (HM13: 38h @ $49.70895)', () => {
    const line = result.lines.find(
      l => l.type === 'Ordinary Hours' && l.description.includes('HM13'),
    );
    expect(line).toBeDefined();
    expect(line!.hours).toBe(38);
    expect(line!.amount).toBeCloseTo(1888.94, 1);
  });

  test('calculates Week 2 ordinary hours (HM14: 38h @ $60.66605)', () => {
    const line = result.lines.find(
      l => l.type === 'Ordinary Hours' && l.description.includes('HM14'),
    );
    expect(line).toBeDefined();
    expect(line!.hours).toBe(38);
    expect(line!.amount).toBeCloseTo(2305.31, 1);
  });

  test('calculates CME allowance ($90.90 x 2 weeks = $181.80)', () => {
    const line = result.lines.find(l => l.type === 'CME Allowance');
    expect(line).toBeDefined();
    expect(line!.amount).toBeCloseTo(181.80, 1);
  });

  test('calculates afternoon shift penalty (2.47 shifts @ $40.96 = ~$101.04)', () => {
    // Shift penalty: 28/01 (1.0) + 29/01 (1.0) + 30/01 Friday pro-rata (0.47)
    // 30/01 Friday: 4h before 6pm (14:00-18:00) / 8.5h ordinary = ~0.47
    const line = result.lines.find(l => l.type === 'Afternoon Shift Penalty');
    expect(line).toBeDefined();
    expect(line!.amount).toBeCloseTo(101.04, 0);
  });

  test('calculates on-call allowance (1 period @ 2.5% of $2,305.31 = $57.63)', () => {
    const line = result.lines.find(l => l.type === 'On-Call Allowance');
    expect(line).toBeDefined();
    expect(line!.amount).toBeCloseTo(57.63, 1);
  });

  test('calculates public holiday penalty 150% (9.5h @ $74.56343 = $708.35)', () => {
    const line = result.lines.find(l => l.type === 'Public Holiday Penalty 150%');
    expect(line).toBeDefined();
    expect(line!.hours).toBe(9.5);
    expect(line!.amount).toBeCloseTo(708.35, 0);
  });

  test('calculates Week 1 overtime @ 1.5x (1.5h on 30/01 Friday = $111.85)', () => {
    // Week 1 total: 9.5 + 10 + 10 + 10 = 39.5h → 1.5h OT on last shift (30/01)
    const otLines = result.lines.filter(
      l => l.type === 'Overtime @ 1.5x' && l.description.includes('30/01'),
    );
    expect(otLines.length).toBe(1);
    expect(otLines[0].hours).toBeCloseTo(1.5, 1);
    expect(otLines[0].amount).toBeCloseTo(111.85, 0);
  });

  test('calculates Friday PM penalty 25% (4.5h @ $12.42724 = $55.92)', () => {
    // Friday 30/01: 6h between 18:00-00:00, minus 1.5h OT = 4.5h
    const line = result.lines.find(l => l.type === 'Friday PM Penalty 25%');
    expect(line).toBeDefined();
    expect(line!.hours).toBeCloseTo(4.5, 1);
    expect(line!.amount).toBeCloseTo(55.92, 0);
  });

  test('calculates Week 2 overtime @ 1.5x (2.0h on 05/02 Thursday = $182.00)', () => {
    // Week 2 total: 10 + 10 + 10 + 10 = 40h → 2.0h OT on last shift (05/02)
    const otLines = result.lines.filter(
      l => l.type === 'Overtime @ 1.5x' && l.description.includes('05/02'),
    );
    expect(otLines.length).toBe(1);
    expect(otLines[0].hours).toBeCloseTo(2.0, 1);
    expect(otLines[0].amount).toBeCloseTo(182.00, 0);
  });

  test('correctly attributes shifts to weeks', () => {
    const week1Shifts = result.shifts.filter(s => s.week === 1);
    const week2Shifts = result.shifts.filter(s => s.week === 2);
    expect(week1Shifts.length).toBe(4);
    expect(week2Shifts.length).toBe(5); // includes on-call
  });

  test('flags mid-fortnight classification change warning', () => {
    expect(result.warnings.length).toBeGreaterThan(0);
    expect(result.warnings[0]).toContain('HM13');
    expect(result.warnings[0]).toContain('HM14');
  });

  test('all pay lines sum to total', () => {
    const sum = result.lines.reduce((s, l) => s + l.amount, 0);
    expect(Math.round(sum * 100) / 100).toBeCloseTo(result.totalEBA, 1);
  });
});
