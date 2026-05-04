import { useEffect, useCallback, memo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { creditApplicationFormSchema } from "./schemas/creditApplicationSchema.js";
import {
  setField,
  setEmiField,
  validateField,
  clearResult,
  submitCreditForm,
  submitEmiForm,
  saveApplication,
  fetchPortfolio,
  selectCanSave,
  selectRejectReasons,
  selectInfoReasons,
} from "./store/creditSlice.js";

const Field = memo(function Field({ name, label, form, error, onChange, onBlur }) {
  return (
    <label>
      {label}
      <input
        name={name}
        value={form[name] ?? ""}
        onChange={(e) => onChange(name, e.target.value)}
        onBlur={() => onBlur(name)}
        inputMode="decimal"
        autoComplete="off"
      />
      {error ? <span className="err">{error}</span> : null}
    </label>
  );
});

export default function App() {
  const dispatch = useDispatch();
  const credit = useSelector((s) => s.credit);
  const canSave = useSelector(selectCanSave);
  const rejectReasons = useSelector(selectRejectReasons);
  const infoReasons = useSelector(selectInfoReasons);

  useEffect(() => {
    dispatch(fetchPortfolio());
  }, [dispatch]);

  const onChange = useCallback(
    (name, value) => {
      dispatch(setField({ name, value }));
    },
    [dispatch]
  );

  const onBlurField = useCallback(
    (name) => {
      dispatch(
        validateField({
          name,
          value: credit.form[name],
          allValues: credit.form,
        })
      );
    },
    [dispatch, credit.form]
  );

  const onSave = () => {
    const parsed = creditApplicationFormSchema.safeParse({
      monthly_income: credit.form.monthly_income,
      monthly_expense: credit.form.monthly_expense,
      existing_loans: credit.form.existing_loans,
      credit_history_months: credit.form.credit_history_months,
      defaults: credit.form.defaults,
      proposed_loan_emi: credit.form.proposed_loan_emi,
    });
    if (!parsed.success) return;
    const application = {
      monthly_income: parsed.data.monthly_income,
      monthly_expense: parsed.data.monthly_expense,
      existing_loans: parsed.data.existing_loans,
      credit_history_months: parsed.data.credit_history_months,
      defaults: parsed.data.defaults,
    };
    if (parsed.data.proposed_loan_emi != null) application.proposed_loan_emi = parsed.data.proposed_loan_emi;
    const applicantName = credit.form.applicant_name?.trim() || undefined;
    dispatch(saveApplication({ application, applicantName })).then((a) => {
      if (!a.error) dispatch(fetchPortfolio());
    });
  };

  const { form, fieldErrors, formError, result, status, portfolio, portfolioStatus, saveStatus, saveError } = credit;

  return (
    <div className="app">
      <h1>Micro-credit approval</h1>
      <p className="muted">Rule-based score (300–900), decision, and transparent reason codes.</p>

      <div className="card">
        <h2>Application</h2>
        <div className="grid">
          <Field
            name="applicant_name"
            label="Applicant name (optional, for save)"
            form={form}
            error={fieldErrors.applicant_name}
            onChange={onChange}
            onBlur={() => {}}
          />
          <Field
            name="monthly_income"
            label="Monthly income"
            form={form}
            error={fieldErrors.monthly_income}
            onChange={onChange}
            onBlur={onBlurField}
          />
          <Field
            name="monthly_expense"
            label="Monthly expense"
            form={form}
            error={fieldErrors.monthly_expense}
            onChange={onChange}
            onBlur={onBlurField}
          />
          <Field
            name="existing_loans"
            label="Existing loans (count)"
            form={form}
            error={fieldErrors.existing_loans}
            onChange={onChange}
            onBlur={onBlurField}
          />
          <Field
            name="credit_history_months"
            label="Credit history (months)"
            form={form}
            error={fieldErrors.credit_history_months}
            onChange={onChange}
            onBlur={onBlurField}
          />
          <Field
            name="defaults"
            label="Defaults (count)"
            form={form}
            error={fieldErrors.defaults}
            onChange={onChange}
            onBlur={onBlurField}
          />
          <Field
            name="proposed_loan_emi"
            label="Proposed new loan EMI (optional)"
            form={form}
            error={fieldErrors.proposed_loan_emi}
            onChange={onChange}
            onBlur={onBlurField}
          />
        </div>
        {formError ? <p className="err">{formError}</p> : null}
        <div className="row-actions">
          <button type="button" className="btn-primary" disabled={status === "loading"} onClick={() => dispatch(submitCreditForm())}>
            {status === "loading" ? "Evaluating…" : "Evaluate"}
          </button>
          <button type="button" className="btn-secondary" onClick={() => dispatch(clearResult())}>
            Clear result
          </button>
          <button type="button" className="btn-secondary" disabled={!canSave || saveStatus === "loading"} onClick={onSave}>
            {saveStatus === "loading" ? "Saving…" : "Save to portfolio"}
          </button>
        </div>
        {saveError ? <p className="err">{typeof saveError === "string" ? saveError : "Save error"}</p> : null}
      </div>

      {result ? (
        <div className="card">
          <h2>Decision</h2>
          <div className={result.decision === "APPROVE" ? "banner approve" : "banner reject"}>
            {result.decision} · Score {result.score} / {result.score >= (result.approveMinScore ?? 600) ? "≥" : "<"}{" "}
            {result.approveMinScore ?? 600} threshold
          </div>
          <div className="metrics">
            <div>
              <span className="muted">DTI</span> {result.metrics?.dti_percent}%
            </div>
            <div>
              <span className="muted">Disposable income</span> {result.metrics?.disposable_income}
            </div>
            <div>
              <span className="muted">Affordability ratio</span> {result.metrics?.affordability_ratio}
            </div>
            <div>
              <span className="muted">Assumed existing EMI total</span> {result.metrics?.estimated_existing_loan_emi}
            </div>
          </div>
          {rejectReasons.length ? (
            <>
              <h2>Reject drivers</h2>
              <div className="reasons">
                {rejectReasons.map((r, i) => (
                  <div key={`${r.code}-${i}`} className="reason">
                    <span className="code">{r.code}</span> — {r.message}
                  </div>
                ))}
              </div>
            </>
          ) : null}
          <h2>Reasons & score drivers</h2>
          <div className="reasons">
            {infoReasons.map((r, i) => (
              <div key={`${r.code}-${i}`} className="reason">
                <span className="code">{r.code}</span> — {r.message}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="card">
        <h2>EMI calculator</h2>
        <div className="grid">
          <label>
            Principal
            <input
              value={credit.emiForm.principal}
              onChange={(e) => dispatch(setEmiField({ name: "principal", value: e.target.value }))}
            />
            {credit.emiFieldErrors.principal ? <span className="err">{credit.emiFieldErrors.principal}</span> : null}
          </label>
          <label>
            Annual rate (%)
            <input
              value={credit.emiForm.annual_rate_percent}
              onChange={(e) => dispatch(setEmiField({ name: "annual_rate_percent", value: e.target.value }))}
            />
            {credit.emiFieldErrors.annual_rate_percent ? (
              <span className="err">{credit.emiFieldErrors.annual_rate_percent}</span>
            ) : null}
          </label>
          <label>
            Tenure (months)
            <input
              value={credit.emiForm.tenure_months}
              onChange={(e) => dispatch(setEmiField({ name: "tenure_months", value: e.target.value }))}
            />
            {credit.emiFieldErrors.tenure_months ? <span className="err">{credit.emiFieldErrors.tenure_months}</span> : null}
          </label>
        </div>
        {credit.emiError ? <p className="err">{credit.emiError}</p> : null}
        <div className="row-actions">
          <button type="button" className="btn-primary" disabled={credit.emiStatus === "loading"} onClick={() => dispatch(submitEmiForm())}>
            {credit.emiStatus === "loading" ? "Calculating…" : "Calculate EMI"}
          </button>
        </div>
        {credit.emiResult ? (
          <p className="muted">
            Monthly EMI: <strong>{credit.emiResult.monthly_emi}</strong> · Total payable: {credit.emiResult.total_payable} · Interest:{" "}
            {credit.emiResult.total_interest}
          </p>
        ) : null}
      </div>

      <div className="card">
        <h2>Portfolio (saved)</h2>
        {portfolioStatus === "loading" ? (
          <p className="muted">Loading…</p>
        ) : portfolioStatus === "failed" ? (
          <p className="muted">Could not load portfolio (API or database).</p>
        ) : portfolio ? (
          <div className="portfolio">
            <span>
              <span className="muted">Total</span> {portfolio.total ?? 0}
            </span>
            <span>
              <span className="muted">Approve</span> {portfolio.byDecision?.APPROVE ?? 0}
            </span>
            <span>
              <span className="muted">Reject</span> {portfolio.byDecision?.REJECT ?? 0}
            </span>
            <span>
              <span className="muted">LOW</span> {portfolio.byRiskBand?.LOW ?? 0}
            </span>
            <span>
              <span className="muted">MEDIUM</span> {portfolio.byRiskBand?.MEDIUM ?? 0}
            </span>
            <span>
              <span className="muted">HIGH</span> {portfolio.byRiskBand?.HIGH ?? 0}
            </span>
            <span>
              <span className="muted">REJECTED</span> {portfolio.byRiskBand?.REJECTED ?? 0}
            </span>
          </div>
        ) : (
          <p className="muted">Portfolio unavailable (is MongoDB running?)</p>
        )}
      </div>
    </div>
  );
}
