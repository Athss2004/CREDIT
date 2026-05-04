import { Router } from "express";
import mongoose from "mongoose";
import { evaluateBodySchema, saveApplicationBodySchema } from "../schemas/creditInput.schema.js";
import { emiBodySchema } from "../schemas/emi.schema.js";
import { validateBody } from "../middleware/validate.js";
import { evaluateCredit } from "../services/creditEngine.js";
import { computeMonthlyEmi } from "../services/emiCalculator.js";
import { defaultCreditRules } from "../config/creditRules.js";
import { LoanApplication } from "../models/LoanApplication.js";

const router = Router();

function requireMongo(req, res, next) {
  if (mongoose.connection.readyState === 1) return next();
  return res.status(503).json({ error: "MongoDB is not connected", hint: "Start MongoDB and set MONGODB_URI" });
}

router.get("/rules", (_req, res) => {
  res.json({ rules: defaultCreditRules });
});

router.post("/emi", validateBody(emiBodySchema), (req, res) => {
  const { principal, annual_rate_percent, tenure_months } = req.validated;
  const emi = computeMonthlyEmi(principal, annual_rate_percent, tenure_months);
  const totalPayment = emi * tenure_months;
  res.json({
    ok: true,
    monthly_emi: Number(emi.toFixed(2)),
    total_payable: Number(totalPayment.toFixed(2)),
    total_interest: Number((totalPayment - principal).toFixed(2)),
  });
});

router.post("/evaluate", validateBody(evaluateBodySchema), (req, res) => {
  const { application, rulesOverride } = req.validated;
  const result = evaluateCredit(application, rulesOverride);
  res.json({ ok: true, ...result, application });
});

router.post("/applications", requireMongo, validateBody(saveApplicationBodySchema), async (req, res) => {
  try {
    const { application, applicantName, rulesOverride } = req.validated;
    const evaluation = evaluateCredit(application, rulesOverride);
    const doc = await LoanApplication.create(
      LoanApplication.buildFromEvaluation(applicantName, application, evaluation)
    );
    res.status(201).json({ ok: true, id: doc._id, evaluation, application: doc.application, riskBand: doc.riskBand });
  } catch (e) {
    res.status(500).json({ error: "Failed to save application", message: e.message });
  }
});

router.get("/applications", requireMongo, async (_req, res) => {
  try {
    const items = await LoanApplication.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json({ ok: true, items });
  } catch (e) {
    res.status(500).json({ error: "Failed to list applications", message: e.message });
  }
});

router.get("/portfolio/summary", requireMongo, async (_req, res) => {
  try {
    const byDecision = await LoanApplication.aggregate([
      { $group: { _id: "$evaluation.decision", count: { $sum: 1 } } },
    ]);
    const byBand = await LoanApplication.aggregate([
      { $group: { _id: "$riskBand", count: { $sum: 1 } } },
    ]);
    res.json({
      ok: true,
      byDecision: Object.fromEntries(byDecision.map((x) => [x._id, x.count])),
      byRiskBand: Object.fromEntries(byBand.map((x) => [x._id, x.count])),
      total: byDecision.reduce((s, x) => s + x.count, 0),
    });
  } catch (e) {
    res.status(500).json({ error: "Failed to load portfolio summary", message: e.message });
  }
});

export default router;
