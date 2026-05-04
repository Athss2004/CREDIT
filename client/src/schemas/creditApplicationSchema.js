import { z } from "zod";

function preprocessEmptyToUndefined(val) {
  if (val === undefined || val === null) return undefined;
  if (typeof val === "string" && val.trim() === "") return undefined;
  return val;
}

const monthlyIncomeField = z.preprocess(
  preprocessEmptyToUndefined,
  z.coerce.number().positive("Monthly income must be greater than 0").max(50_000_000)
);

const monthlyExpenseField = z.preprocess(
  preprocessEmptyToUndefined,
  z.coerce.number().nonnegative("Monthly expense cannot be negative").max(50_000_000)
);

const existingLoansField = z.preprocess(
  preprocessEmptyToUndefined,
  z.coerce.number().int("Existing loans must be a whole number").nonnegative().max(50)
);

const creditHistoryField = z.preprocess(
  preprocessEmptyToUndefined,
  z.coerce.number().int("Credit history must be a whole number (months)").nonnegative().max(600)
);

const defaultsField = z.preprocess(
  preprocessEmptyToUndefined,
  z.coerce.number().int("Defaults must be a whole number").nonnegative().max(20)
);

const proposedEmiField = z.preprocess(
  preprocessEmptyToUndefined,
  z.union([
    z.undefined(),
    z.coerce.number().nonnegative("Proposed EMI cannot be negative").max(5_000_000),
  ])
);

const baseCreditForm = z
  .object({
    monthly_income: monthlyIncomeField,
    monthly_expense: monthlyExpenseField,
    existing_loans: existingLoansField,
    credit_history_months: creditHistoryField,
    defaults: defaultsField,
    proposed_loan_emi: proposedEmiField,
  })
  .strict();

/** Full form validation (includes expense vs income rule) */
export const creditApplicationFormSchema = baseCreditForm.superRefine((data, ctx) => {
  if (data.monthly_expense > data.monthly_income) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["monthly_expense"],
      message: "Monthly expense cannot exceed monthly income",
    });
  }
});

/** Per-field blur validation (numeric rules only; cross-field rule runs on submit) */
export const creditFieldSchemas = {
  monthly_income: monthlyIncomeField,
  monthly_expense: monthlyExpenseField,
  existing_loans: existingLoansField,
  credit_history_months: creditHistoryField,
  defaults: defaultsField,
  proposed_loan_emi: proposedEmiField,
};

export const emiFormSchema = z
  .object({
    principal: z.preprocess(
      preprocessEmptyToUndefined,
      z.coerce.number().positive("Principal must be greater than 0").max(100_000_000)
    ),
    annual_rate_percent: z.preprocess(
      preprocessEmptyToUndefined,
      z.coerce.number().nonnegative("Rate cannot be negative").max(100)
    ),
    tenure_months: z.preprocess(
      preprocessEmptyToUndefined,
      z.coerce.number().int("Tenure must be a whole number (months)").positive().max(600)
    ),
  })
  .strict();
