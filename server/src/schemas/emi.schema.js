import { z } from "zod";

export const emiBodySchema = z
  .object({
    principal: z.coerce
      .number({ invalid_type_error: "principal must be a number" })
      .positive("principal must be greater than 0")
      .max(100_000_000, "principal exceeds maximum"),
    annual_rate_percent: z.coerce
      .number({ invalid_type_error: "annual_rate_percent must be a number" })
      .nonnegative("annual_rate_percent cannot be negative")
      .max(100, "annual_rate_percent exceeds maximum"),
    tenure_months: z.coerce
      .number({ invalid_type_error: "tenure_months must be a number" })
      .int("tenure_months must be a whole number")
      .positive("tenure_months must be at least 1")
      .max(600, "tenure_months exceeds maximum"),
  })
  .strict();
