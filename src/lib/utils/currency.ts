/** Format a number as AUD currency string. */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-AU', {
    style: 'currency',
    currency: 'AUD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Round to 2 decimal places (standard for dollar amounts). */
export function roundCents(amount: number): number {
  return Math.round(amount * 100) / 100;
}

/** Round to 5 decimal places (for rate calculations before final rounding). */
export function roundRate(rate: number): number {
  return Math.round(rate * 100000) / 100000;
}
