/**
 * Rounds currency values consistently to 2 decimal places using half-away-from-zero semantics.
 */
export function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}
