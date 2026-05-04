import { createAsyncThunk, createSlice, createSelector } from "@reduxjs/toolkit";
import { creditApplicationFormSchema, creditFieldSchemas, emiFormSchema } from "../schemas/creditApplicationSchema.js";
import { getPortfolioSummary, postEvaluate, postEmi, postSaveApplication } from "../api/creditApi.js";

const initialForm = {
  monthly_income: "",
  monthly_expense: "",
  existing_loans: "",
  credit_history_months: "",
  defaults: "",
  proposed_loan_emi: "",
  applicant_name: "",
};

const initialEmiForm = {
  principal: "",
  annual_rate_percent: "",
  tenure_months: "",
};

const initialState = {
  form: initialForm,
  fieldErrors: {},
  formError: null,
  result: null,
  status: "idle",
  saveStatus: "idle",
  saveError: null,
  portfolio: null,
  portfolioStatus: "idle",
  emiForm: initialEmiForm,
  emiFieldErrors: {},
  emiResult: null,
  emiStatus: "idle",
  emiError: null,
};

function flattenZodFieldErrors(error) {
  const fieldErrors = {};
  const flat = error.flatten?.().fieldErrors || {};
  for (const [k, v] of Object.entries(flat)) {
    if (Array.isArray(v) && v[0]) fieldErrors[k] = v[0];
  }
  return fieldErrors;
}

function flattenServerFieldErrors(details) {
  if (!details?.fieldErrors) return {};
  const fe = details.fieldErrors;
  const out = {};
  for (const [k, v] of Object.entries(fe)) {
    if (k === "formErrors") continue;
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [k2, v2] of Object.entries(v)) {
        out[k2] = Array.isArray(v2) ? v2[0] : String(v2);
      }
    } else if (Array.isArray(v)) {
      out[k] = v[0] ?? String(v);
    }
  }
  return out;
}

export const evaluateApplication = createAsyncThunk(
  "credit/evaluate",
  async (application, { rejectWithValue }) => {
    try {
      return await postEvaluate(application);
    } catch (e) {
      const fieldErrors = flattenServerFieldErrors(e.details);
      if (Object.keys(fieldErrors).length) {
        return rejectWithValue({ formError: "Server rejected the payload", fieldErrors });
      }
      return rejectWithValue({ formError: e.message || "Request failed" });
    }
  }
);

export const saveApplication = createAsyncThunk(
  "credit/save",
  async ({ application, applicantName }, { rejectWithValue }) => {
    try {
      return await postSaveApplication({ application, applicantName });
    } catch (e) {
      const msg =
        typeof e.details === "string"
          ? e.details
          : e.details?.error || e.message || "Save failed";
      return rejectWithValue(msg);
    }
  }
);

export const fetchPortfolio = createAsyncThunk("credit/portfolio", async (_, { rejectWithValue }) => {
  try {
    return await getPortfolioSummary();
  } catch (e) {
    return rejectWithValue(e.message || "Portfolio failed");
  }
});

export const calculateEmi = createAsyncThunk("credit/emi", async (body, { rejectWithValue }) => {
  try {
    return await postEmi(body);
  } catch (e) {
    const fieldErrors = flattenServerFieldErrors(e.details);
    if (Object.keys(fieldErrors).length) {
      return rejectWithValue({ message: "Invalid EMI inputs", fieldErrors });
    }
    return rejectWithValue({ message: e.message || "EMI failed" });
  }
});

const creditSlice = createSlice({
  name: "credit",
  initialState,
  reducers: {
    setField(state, action) {
      const { name, value } = action.payload;
      state.form[name] = value;
      delete state.fieldErrors[name];
      state.formError = null;
    },
    setEmiField(state, action) {
      const { name, value } = action.payload;
      state.emiForm[name] = value;
      state.emiError = null;
      delete state.emiFieldErrors[name];
    },
    setEmiClientErrors(state, action) {
      state.emiStatus = "failed";
      state.emiFieldErrors = action.payload.fieldErrors || {};
      state.emiError = action.payload.message || "Check EMI inputs";
      state.emiResult = null;
    },
    validateField(state, action) {
      const { name, value, allValues } = action.payload;
      const schema = creditFieldSchemas[name];
      if (!schema) return;
      const parsed = schema.safeParse(value);
      if (!parsed.success) {
        const msg = parsed.error.errors[0]?.message || "Invalid value";
        state.fieldErrors[name] = msg;
        return;
      }
      delete state.fieldErrors[name];
      if (name === "monthly_expense" && allValues?.monthly_income) {
        const inc = Number(allValues.monthly_income);
        const exp = parsed.data;
        if (!Number.isNaN(inc) && exp > inc) {
          state.fieldErrors.monthly_expense = "Monthly expense cannot exceed monthly income";
        }
      }
    },
    clearResult(state) {
      state.result = null;
      state.formError = null;
    },
    submitValidationFailed(state, action) {
      state.status = "failed";
      state.fieldErrors = action.payload.fieldErrors || {};
      state.formError = action.payload.formError || "Fix the highlighted fields";
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(evaluateApplication.pending, (state) => {
        state.status = "loading";
        state.formError = null;
        state.fieldErrors = {};
      })
      .addCase(evaluateApplication.fulfilled, (state, action) => {
        state.status = "succeeded";
        state.result = action.payload;
      })
      .addCase(evaluateApplication.rejected, (state, action) => {
        state.status = "failed";
        const p = action.payload;
        if (p && typeof p === "object") {
          state.formError = p.formError || "Evaluation failed";
          if (p.fieldErrors) state.fieldErrors = p.fieldErrors;
        } else {
          state.formError = typeof p === "string" ? p : "Evaluation failed";
        }
      })
      .addCase(saveApplication.pending, (state) => {
        state.saveStatus = "loading";
        state.saveError = null;
      })
      .addCase(saveApplication.fulfilled, (state) => {
        state.saveStatus = "succeeded";
      })
      .addCase(saveApplication.rejected, (state, action) => {
        state.saveStatus = "failed";
        state.saveError = typeof action.payload === "string" ? action.payload : "Save failed";
      })
      .addCase(fetchPortfolio.pending, (state) => {
        state.portfolioStatus = "loading";
      })
      .addCase(fetchPortfolio.fulfilled, (state, action) => {
        state.portfolioStatus = "succeeded";
        state.portfolio = action.payload;
      })
      .addCase(fetchPortfolio.rejected, (state) => {
        state.portfolioStatus = "failed";
        state.portfolio = null;
      })
      .addCase(calculateEmi.pending, (state) => {
        state.emiStatus = "loading";
        state.emiError = null;
        state.emiFieldErrors = {};
        state.emiResult = null;
      })
      .addCase(calculateEmi.fulfilled, (state, action) => {
        state.emiStatus = "succeeded";
        state.emiResult = action.payload;
      })
      .addCase(calculateEmi.rejected, (state, action) => {
        state.emiStatus = "failed";
        const p = action.payload;
        if (p && typeof p === "object") {
          state.emiError = p.message || "EMI failed";
          if (p.fieldErrors) state.emiFieldErrors = p.fieldErrors;
        } else {
          state.emiError = typeof p === "string" ? p : "EMI failed";
        }
      });
  },
});

export const { setField, setEmiField, validateField, clearResult, submitValidationFailed, setEmiClientErrors } =
  creditSlice.actions;

export function submitCreditForm() {
  return (dispatch, getState) => {
    const { form } = getState().credit;
    const parsed = creditApplicationFormSchema.safeParse({
      monthly_income: form.monthly_income,
      monthly_expense: form.monthly_expense,
      existing_loans: form.existing_loans,
      credit_history_months: form.credit_history_months,
      defaults: form.defaults,
      proposed_loan_emi: form.proposed_loan_emi,
    });
    if (!parsed.success) {
      dispatch(
        submitValidationFailed({
          fieldErrors: flattenZodFieldErrors(parsed.error),
          formError: "Please correct the form errors below",
        })
      );
      return;
    }
    const application = {
      monthly_income: parsed.data.monthly_income,
      monthly_expense: parsed.data.monthly_expense,
      existing_loans: parsed.data.existing_loans,
      credit_history_months: parsed.data.credit_history_months,
      defaults: parsed.data.defaults,
    };
    if (parsed.data.proposed_loan_emi != null) {
      application.proposed_loan_emi = parsed.data.proposed_loan_emi;
    }
    return dispatch(evaluateApplication(application));
  };
}

export function submitEmiForm() {
  return (dispatch, getState) => {
    const { emiForm } = getState().credit;
    const parsed = emiFormSchema.safeParse(emiForm);
    if (!parsed.success) {
      dispatch(
        setEmiClientErrors({
          fieldErrors: flattenZodFieldErrors(parsed.error),
          message: "Please correct EMI fields",
        })
      );
      return;
    }
    return dispatch(
      calculateEmi({
        principal: parsed.data.principal,
        annual_rate_percent: parsed.data.annual_rate_percent,
        tenure_months: parsed.data.tenure_months,
      })
    );
  };
}

export const selectCredit = (s) => s.credit;

export const selectCanSave = createSelector([selectCredit], (c) => {
  return Boolean(c.result?.decision && c.status === "succeeded");
});

export const selectRejectReasons = createSelector([selectCredit], (c) => {
  const reasons = c.result?.reasons;
  if (!reasons) return [];
  return reasons.filter((r) => r.severity === "reject");
});

export const selectInfoReasons = createSelector([selectCredit], (c) => {
  const reasons = c.result?.reasons;
  if (!reasons) return [];
  return reasons.filter((r) => r.severity === "info" || r.severity === "warn");
});

export default creditSlice.reducer;
