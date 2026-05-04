import { z } from "zod";

function emptyToUndefined(val) {
  if (val === "" || val === null || val === undefined) return undefined;
  return val;
}

/** Shared Zod schema for evaluate + persist APIs */
export const creditApplicationInputSchema = z
  .object({
    monthly_income: z.coerce
      .number({ invalid_type_error: "monthly_income must be a number" })
      .finite("monthly_income must be a valid number")
      .positive("monthly_income must be greater than 0")
      .max(50_000_000, "monthly_income exceeds maximum allowed"),
    monthly_expense: z.coerce
      .number({ invalid_type_error: "monthly_expense must be a number" })
      .finite("monthly_expense must be a valid number")
      .nonnegative("monthly_expense cannot be negative")
      .max(50_000_000, "monthly_expense exceeds maximum allowed"),
    existing_loans: z.coerce
      .number({ invalid_type_error: "existing_loans must be a number" })
      .finite("existing_loans must be a valid number")
      .int("existing_loans must be a whole number")
      .nonnegative("existing_loans cannot be negative")
      .max(50, "existing_loans exceeds maximum allowed"),
    credit_history_months: z.coerce
      .number({ invalid_type_error: "credit_history_months must be a number" })
      .finite("credit_history_months must be a valid number")
      .int("credit_history_months must be a whole number")
      .nonnegative("credit_history_months cannot be negative")
      .max(600, "credit_history_months exceeds maximum allowed"),
    defaults: z.coerce
      .number({ invalid_type_error: "defaults must be a number" })
      .finite("defaults must be a valid number")
      .int("defaults must be a whole number")
      .nonnegative("defaults cannot be negative")
      .max(20, "defaults exceeds maximum allowed"),
    proposed_loan_emi: z.preprocess(
      emptyToUndefined,
      z.union([
        z.undefined(),
        z.coerce
          .number({ invalid_type_error: "proposed_loan_emi must be a number" })
          .finite()
          .nonnegative()
          .max(5_000_000),
      ])
    ),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.monthly_expense > data.monthly_income) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["monthly_expense"],
        message: "monthly_expense cannot exceed monthly_income for a valid budget profile",
      });
    }
  });

export const rulesOverrideSchema = z
  .object({
    approveMinScore: z.number().min(300).max(900).optional(),
    estimatedEmiPerExistingLoan: z.number().nonnegative().max(1_000_000).optional(),
    hardReject: z
      .object({
        minMonthlyIncome: z.number().positive().optional(),
        minCreditHistoryMonths: z.number().int().nonnegative().optional(),
        maxDefaults: z.number().int().nonnegative().optional(),
        highRiskDtiPercent: z.number().positive().max(100).optional(),
      })
      .optional(),
  })
  .strict()
  .optional();

export const evaluateBodySchema = z
  .object({
    application: creditApplicationInputSchema,
    rulesOverride: rulesOverrideSchema.optional(),
  })
  .strict();

export const saveApplicationBodySchema = z
  .object({
    application: creditApplicationInputSchema,
    applicantName: z.string().trim().min(1).max(200).optional(),
    rulesOverride: rulesOverrideSchema.optional(),
  })
  .strict();
