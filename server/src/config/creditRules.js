/**
 * Configurable rule matrix for micro-credit scoring (300–900) and decisions.
 * Adjust thresholds without code changes by loading from DB in a future iteration;
 * for now this module is the single source of truth used by the engine.
 */
export const defaultCreditRules = {
  version: "1.0.0",
  scoreRange: { min: 300, max: 900 },
  approveMinScore: 600,
  /** Estimated EMI per existing loan (currency units same as income) for DTI */
  estimatedEmiPerExistingLoan: 3500,
  hardReject: {
    minMonthlyIncome: 15000,
    minCreditHistoryMonths: 6,
    maxDefaults: 1,
    /** Above this DTI (%) is flagged high-risk in reasons; scoring already penalizes via dtiBrackets */
    highRiskDtiPercent: 45,
  },
  /** Weighted sub-scores (each 0–100 before scaling to band) */
  weights: {
    dti: 0.28,
    income: 0.22,
    creditHistory: 0.22,
    existingLoans: 0.14,
    defaults: 0.14,
  },
  incomeBrackets: [
    { min: 15000, max: 20000, points: 45 },
    { min: 20000, max: 30000, points: 65 },
    { min: 30000, max: 50000, points: 80 },
    { min: 50000, max: Infinity, points: 100 },
  ],
  dtiBrackets: [
    { maxDti: 25, points: 100 },
    { maxDti: 35, points: 85 },
    { maxDti: 40, points: 70 },
    { maxDti: 45, points: 55 },
    { maxDti: Infinity, points: 25 },
  ],
  creditHistoryBrackets: [
    { minMonths: 0, maxMonths: 6, points: 0 },
    { minMonths: 6, maxMonths: 12, points: 50 },
    { minMonths: 12, maxMonths: 24, points: 75 },
    { minMonths: 24, maxMonths: 36, points: 88 },
    { minMonths: 36, maxMonths: Infinity, points: 100 },
  ],
  existingLoansBrackets: [
    { maxLoans: 0, points: 100 },
    { maxLoans: 1, points: 78 },
    { maxLoans: 2, points: 55 },
    { maxLoans: 3, points: 35 },
    { maxLoans: Infinity, points: 15 },
  ],
  defaultsBrackets: [
    { maxDefaults: 0, points: 100 },
    { maxDefaults: 1, points: 40 },
    { maxDefaults: Infinity, points: 0 },
  ],
};
