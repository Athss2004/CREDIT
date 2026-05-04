import { defaultCreditRules } from "../config/creditRules.js";

const REASON_CODES = {
  HR_INCOME: "HR_INCOME",
  HR_CREDIT_HISTORY: "HR_CREDIT_HISTORY",
  HR_DEFAULTS: "HR_DEFAULTS",
  WARN_DTI_HIGH: "WARN_DTI_HIGH",
  SC_INCOME: "SC_INCOME",
  SC_DTI: "SC_DTI",
  SC_CREDIT_HISTORY: "SC_CREDIT_HISTORY",
  SC_EXISTING_LOANS: "SC_EXISTING_LOANS",
  SC_DEFAULTS: "SC_DEFAULTS",
  DEC_SCORE: "DEC_SCORE",
  DEC_APPROVE: "DEC_APPROVE",
  AFF_PROPOSED_EMI: "AFF_PROPOSED_EMI",
};

function deepMerge(base, override) {
  if (!override || typeof override !== "object") return base;
  const out = { ...base };
  for (const k of Object.keys(override)) {
    if (override[k] && typeof override[k] === "object" && !Array.isArray(override[k]) && k === "hardReject") {
      out.hardReject = { ...base.hardReject, ...override.hardReject };
    } else if (override[k] !== undefined) {
      out[k] = override[k];
    }
  }
  return out;
}

function incomePoints(income, brackets) {
  for (const b of brackets) {
    if (income >= b.min && income < b.max) return { points: b.points, bracket: b };
  }
  if (income < brackets[0].min) return { points: 0, bracket: null };
  const last = brackets[brackets.length - 1];
  return { points: last.points, bracket: last };
}

function creditHistoryPoints(months, brackets) {
  for (const b of brackets) {
    if (months >= b.minMonths && months < b.maxMonths) return { points: b.points, bracket: b };
  }
  const last = brackets[brackets.length - 1];
  if (months >= last.minMonths) return { points: last.points, bracket: last };
  return { points: 0, bracket: null };
}

function existingLoansPoints(count, brackets) {
  for (const b of brackets) {
    if (count <= b.maxLoans) return { points: b.points, bracket: b };
  }
  return { points: 0, bracket: null };
}

function defaultsPoints(count, brackets) {
  for (const b of brackets) {
    if (count <= b.maxDefaults) return { points: b.points, bracket: b };
  }
  return { points: 0, bracket: null };
}

/**
 * @param {object} input normalized application fields
 * @param {object} [rulesOverride]
 */
export function evaluateCredit(input, rulesOverride = undefined) {
  const rules = deepMerge(defaultCreditRules, rulesOverride || {});
  const { min: scoreMin, max: scoreMax } = rules.scoreRange;

  const estimatedLoanEmi = rules.estimatedEmiPerExistingLoan * input.existing_loans;
  const totalObligations = input.monthly_expense + estimatedLoanEmi;
  const dtiPercent = input.monthly_income > 0 ? (totalObligations / input.monthly_income) * 100 : 100;
  const disposableIncome = input.monthly_income - totalObligations;
  const affordabilityRatio =
    input.monthly_income > 0 ? disposableIncome / input.monthly_income : 0;

  const reasons = [];
  const hard = rules.hardReject;

  if (input.monthly_income < hard.minMonthlyIncome) {
    reasons.push({
      code: REASON_CODES.HR_INCOME,
      severity: "reject",
      message: `Monthly income is below minimum threshold (${hard.minMonthlyIncome}).`,
      metric: { monthly_income: input.monthly_income, threshold: hard.minMonthlyIncome },
    });
  }
  if (input.credit_history_months < hard.minCreditHistoryMonths) {
    reasons.push({
      code: REASON_CODES.HR_CREDIT_HISTORY,
      severity: "reject",
      message: `Credit history is shorter than required (${hard.minCreditHistoryMonths} months).`,
      metric: { credit_history_months: input.credit_history_months, threshold: hard.minCreditHistoryMonths },
    });
  }
  if (input.defaults > hard.maxDefaults) {
    reasons.push({
      code: REASON_CODES.HR_DEFAULTS,
      severity: "reject",
      message: `Defaults exceed policy limit (>${hard.maxDefaults}).`,
      metric: { defaults: input.defaults, threshold: hard.maxDefaults },
    });
  }
  const highRiskDti = hard.highRiskDtiPercent ?? 45;
  if (dtiPercent > highRiskDti) {
    reasons.push({
      code: REASON_CODES.WARN_DTI_HIGH,
      severity: "warn",
      message: `Debt-to-income (${dtiPercent.toFixed(1)}%) is above high-risk guidance (${highRiskDti}%). Score reflects elevated obligation load.`,
      metric: { dti_percent: Number(dtiPercent.toFixed(2)), threshold: highRiskDti },
    });
  }

  const rejected = reasons.some((r) => r.severity === "reject");

  const dtiBrackets = rules.dtiBrackets;
  const inc = incomePoints(input.monthly_income, rules.incomeBrackets);
  const dti = (() => {
    for (const b of dtiBrackets) {
      if (dtiPercent <= b.maxDti) return { points: b.points, bracket: b };
    }
    return { points: dtiBrackets[dtiBrackets.length - 1].points, bracket: dtiBrackets[dtiBrackets.length - 1] };
  })();
  const ch = creditHistoryPoints(input.credit_history_months, rules.creditHistoryBrackets);
  const el = existingLoansPoints(input.existing_loans, rules.existingLoansBrackets);
  const def = defaultsPoints(input.defaults, rules.defaultsBrackets);

  const w = rules.weights;
  const weighted =
    dti.points * w.dti +
    inc.points * w.income +
    ch.points * w.creditHistory +
    el.points * w.existingLoans +
    def.points * w.defaults;

  const rawScore = scoreMin + (weighted / 100) * (scoreMax - scoreMin);
  let score = Math.round(Math.min(scoreMax, Math.max(scoreMin, rawScore)));

  if (rejected) {
    score = Math.min(score, rules.approveMinScore - 1);
  }

  reasons.push({
    code: REASON_CODES.SC_INCOME,
    severity: "info",
    message: `Income band score: ${inc.points}/100 (monthly income ${input.monthly_income}).`,
    metric: { component: "income", points: inc.points, monthly_income: input.monthly_income },
  });
  reasons.push({
    code: REASON_CODES.SC_DTI,
    severity: "info",
    message: `DTI component score: ${dti.points}/100 (DTI ${dtiPercent.toFixed(1)}%).`,
    metric: { component: "dti", points: dti.points, dti_percent: Number(dtiPercent.toFixed(2)) },
  });
  reasons.push({
    code: REASON_CODES.SC_CREDIT_HISTORY,
    severity: "info",
    message: `Credit history component: ${ch.points}/100 (${input.credit_history_months} months).`,
    metric: { component: "credit_history", points: ch.points, months: input.credit_history_months },
  });
  reasons.push({
    code: REASON_CODES.SC_EXISTING_LOANS,
    severity: "info",
    message: `Existing loans component: ${el.points}/100 (${input.existing_loans} loans, assumed EMI ${rules.estimatedEmiPerExistingLoan} each).`,
    metric: {
      component: "existing_loans",
      points: el.points,
      existing_loans: input.existing_loans,
      assumed_emi_per_loan: rules.estimatedEmiPerExistingLoan,
    },
  });
  reasons.push({
    code: REASON_CODES.SC_DEFAULTS,
    severity: "info",
    message: `Defaults component: ${def.points}/100 (${input.defaults} reported).`,
    metric: { component: "defaults", points: def.points, defaults: input.defaults },
  });

  let decision = "REJECT";
  if (!rejected && score >= rules.approveMinScore) {
    decision = "APPROVE";
    reasons.push({
      code: REASON_CODES.DEC_APPROVE,
      severity: "info",
      message: `Score ${score} meets minimum approve threshold (${rules.approveMinScore}).`,
      metric: { score, approveMinScore: rules.approveMinScore },
    });
  } else if (!rejected) {
    reasons.push({
      code: REASON_CODES.DEC_SCORE,
      severity: "info",
      message: `Score ${score} is below approve threshold (${rules.approveMinScore}).`,
      metric: { score, approveMinScore: rules.approveMinScore },
    });
  }

  if (input.proposed_loan_emi != null && input.proposed_loan_emi > 0) {
    const afterNewEmi = disposableIncome - input.proposed_loan_emi;
    const stillAffordable = afterNewEmi >= input.monthly_income * 0.1;
    reasons.push({
      code: REASON_CODES.AFF_PROPOSED_EMI,
      severity: stillAffordable ? "info" : "warn",
      message: stillAffordable
        ? `After proposed EMI (${input.proposed_loan_emi}), disposable income remains ${afterNewEmi.toFixed(0)}.`
        : `Proposed EMI (${input.proposed_loan_emi}) leaves low residual income (${afterNewEmi.toFixed(0)}).`,
      metric: {
        proposed_loan_emi: input.proposed_loan_emi,
        disposable_after: Number(afterNewEmi.toFixed(2)),
        disposable_before: Number(disposableIncome.toFixed(2)),
      },
    });
    if (!stillAffordable && decision === "APPROVE") {
      decision = "REJECT";
      reasons.push({
        code: "HR_AFFORDABILITY",
        severity: "reject",
        message: "Proposed loan EMI fails affordability check (residual income below 10% of income).",
        metric: { afterNewEmi, minResidual: input.monthly_income * 0.1 },
      });
    }
  }

  const metrics = {
    dti_percent: Number(dtiPercent.toFixed(2)),
    disposable_income: Number(disposableIncome.toFixed(2)),
    affordability_ratio: Number(affordabilityRatio.toFixed(4)),
    total_monthly_obligations: Number(totalObligations.toFixed(2)),
    estimated_existing_loan_emi: estimatedLoanEmi,
  };

  return {
    score,
    decision,
    reasons,
    metrics,
    rulesVersion: rules.version,
    approveMinScore: rules.approveMinScore,
  };
}

export { REASON_CODES };
