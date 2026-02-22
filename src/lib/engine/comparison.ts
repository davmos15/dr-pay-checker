import {
  PayLine,
  PayslipLine,
  ComparisonLine,
  ComparisonResult,
  MatchStatus,
} from './types';
import { roundCents } from '../utils/currency';

const TOLERANCE = 0.50; // Flag if amounts differ by more than $0.50

/**
 * Map payslip description to EBA pay line type.
 * This is a best-effort matcher — payslip descriptions vary by hospital system.
 */
function matchPayslipToEBAType(payslipDesc: string): string | null {
  const desc = payslipDesc.toLowerCase();

  if (desc.includes('ordinary') || desc.includes('base')) return 'Ordinary Hours';
  if (desc.includes('overtime') && desc.includes('1.5')) return 'Overtime @ 1.5x';
  if (desc.includes('overtime') && desc.includes('2.0')) return 'Overtime @ 2.0x';
  if (desc.includes('shift penalty') || desc.includes('afternoon')) return 'Afternoon Shift Penalty';
  if (desc.includes('night duty') || desc.includes('night allow')) return 'Night Duty Allowance';
  if (desc.includes('friday pm') || desc.includes('fri pm')) return 'Friday PM Penalty 25%';
  if (desc.includes('weekend')) return 'Weekend Penalty 50%';
  if (desc.includes('public hol') || desc.includes('ph penalty')) return 'Public Holiday Penalty 150%';
  if (desc.includes('on-call') || desc.includes('oncall') || desc.includes('standby')) return 'On-Call Allowance';
  if (desc.includes('cme')) return 'CME Allowance';
  if (desc.includes('meal')) return 'Meal Allowance';

  return null;
}

/**
 * Compare EBA calculation results against a parsed payslip.
 */
export function comparePayslipToEBA(
  ebaLines: PayLine[],
  payslipLines: PayslipLine[],
): ComparisonResult {
  const matches: ComparisonLine[] = [];
  const matchedEBAIndices = new Set<number>();
  const matchedPayslipIndices = new Set<number>();

  // Pass 1: Match payslip lines to EBA lines by type
  for (let pi = 0; pi < payslipLines.length; pi++) {
    const pl = payslipLines[pi];
    const ebaType = matchPayslipToEBAType(pl.description);

    if (!ebaType) continue;

    // Find best matching EBA line (by type, not yet matched)
    let bestMatch = -1;
    let bestDiff = Infinity;

    for (let ei = 0; ei < ebaLines.length; ei++) {
      if (matchedEBAIndices.has(ei)) continue;
      const el = ebaLines[ei];

      if (el.type === ebaType) {
        const diff = Math.abs(el.amount - pl.amount);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestMatch = ei;
        }
      }
    }

    if (bestMatch >= 0) {
      const el = ebaLines[bestMatch];
      matchedEBAIndices.add(bestMatch);
      matchedPayslipIndices.add(pi);

      const diff = roundCents(el.amount - pl.amount);
      const status: MatchStatus = Math.abs(diff) <= TOLERANCE ? 'match' : 'discrepancy';

      matches.push({
        ebaLine: el,
        payslipLine: pl,
        status,
        difference: diff,
        note: status === 'match'
          ? 'Amounts match within tolerance'
          : `EBA expects ${el.amount.toFixed(2)} but payslip shows ${pl.amount.toFixed(2)} (diff: $${diff.toFixed(2)})`,
      });
    }
  }

  // Pass 2: Flag EBA lines with no payslip match (potential underpayment)
  for (let ei = 0; ei < ebaLines.length; ei++) {
    if (matchedEBAIndices.has(ei)) continue;
    const el = ebaLines[ei];
    if (el.amount === 0) continue; // Skip zero-amount lines

    matches.push({
      ebaLine: el,
      payslipLine: undefined,
      status: 'missing_from_payslip',
      difference: el.amount,
      note: `${el.type}: $${el.amount.toFixed(2)} expected but not found on payslip — potential underpayment`,
    });
  }

  // Pass 3: Flag payslip lines with no EBA match (unknown payments)
  for (let pi = 0; pi < payslipLines.length; pi++) {
    if (matchedPayslipIndices.has(pi)) continue;
    const pl = payslipLines[pi];

    matches.push({
      ebaLine: undefined,
      payslipLine: pl,
      status: 'unknown_on_payslip',
      difference: -pl.amount,
      note: `"${pl.description}" ($${pl.amount.toFixed(2)}) on payslip not matched to EBA — needs review`,
    });
  }

  const totalEBA = roundCents(ebaLines.reduce((sum, l) => sum + l.amount, 0));
  const totalPayslip = roundCents(payslipLines.reduce((sum, l) => sum + l.amount, 0));
  const totalDifference = roundCents(totalEBA - totalPayslip);

  let overallStatus: ComparisonResult['overallStatus'];
  if (Math.abs(totalDifference) <= TOLERANCE) {
    overallStatus = 'match';
  } else if (totalDifference > 0) {
    overallStatus = 'potential_underpayment';
  } else {
    overallStatus = 'potential_overpayment';
  }

  return {
    matches,
    totalEBA,
    totalPayslip,
    totalDifference,
    overallStatus,
  };
}
