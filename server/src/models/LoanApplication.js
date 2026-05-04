import mongoose from "mongoose";

const reasonSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    severity: { type: String, enum: ["reject", "warn", "info"], required: true },
    message: { type: String, required: true },
    metric: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const evaluationSchema = new mongoose.Schema(
  {
    score: { type: Number, required: true, min: 300, max: 900 },
    decision: { type: String, enum: ["APPROVE", "REJECT"], required: true },
    reasons: { type: [reasonSchema], default: [] },
    metrics: {
      dti_percent: Number,
      disposable_income: Number,
      affordability_ratio: Number,
      total_monthly_obligations: Number,
      estimated_existing_loan_emi: Number,
    },
    rulesVersion: String,
    approveMinScore: Number,
  },
  { _id: false }
);

const applicationInputSchema = new mongoose.Schema(
  {
    monthly_income: { type: Number, required: true },
    monthly_expense: { type: Number, required: true },
    existing_loans: { type: Number, required: true },
    credit_history_months: { type: Number, required: true },
    defaults: { type: Number, required: true },
    proposed_loan_emi: { type: Number },
  },
  { _id: false }
);

const loanApplicationSchema = new mongoose.Schema(
  {
    applicantName: { type: String, trim: true, maxlength: 200 },
    application: { type: applicationInputSchema, required: true },
    evaluation: { type: evaluationSchema, required: true },
    /** Derived for portfolio queries */
    riskBand: {
      type: String,
      enum: ["LOW", "MEDIUM", "HIGH", "REJECTED"],
      required: true,
    },
  },
  { timestamps: true }
);

loanApplicationSchema.index({ createdAt: -1 });
loanApplicationSchema.index({ "evaluation.decision": 1, riskBand: 1 });

function riskBandFromEvaluation(ev) {
  if (ev.decision === "REJECT") return "REJECTED";
  if (ev.score >= 750) return "LOW";
  if (ev.score >= 650) return "MEDIUM";
  return "HIGH";
}

loanApplicationSchema.statics.buildFromEvaluation = function (applicantName, application, evaluation) {
  return {
    applicantName,
    application,
    evaluation,
    riskBand: riskBandFromEvaluation(evaluation),
  };
};

export const LoanApplication = mongoose.model("LoanApplication", loanApplicationSchema);
export { riskBandFromEvaluation };
