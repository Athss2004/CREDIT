/**
 * Reducing-balance monthly EMI (standard amortization).
 * @param {number} principal
 * @param {number} annualRatePercent annual nominal rate, e.g. 18 for 18%
 * @param {number} tenureMonths
 */
export function computeMonthlyEmi(principal, annualRatePercent, tenureMonths) {
  const monthlyRate = annualRatePercent / 12 / 100;
  if (monthlyRate === 0) {
    return principal / tenureMonths;
  }
  const factor = Math.pow(1 + monthlyRate, tenureMonths);
  return (principal * monthlyRate * factor) / (factor - 1);
}
