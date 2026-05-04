const API_BASE = import.meta.env.VITE_API_BASE ?? "";

async function parseJson(res) {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { error: text || "Invalid response" };
  }
}

export async function postEvaluate(application) {
  const res = await fetch(`${API_BASE}/api/credit/evaluate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ application }),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    const err = new Error(data.error || "Evaluate failed");
    err.details = data.details;
    throw err;
  }
  return data;
}

export async function postSaveApplication(payload) {
  const res = await fetch(`${API_BASE}/api/credit/applications`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    const err = new Error(data.error || "Save failed");
    err.details = data.details;
    throw err;
  }
  return data;
}

export async function getPortfolioSummary() {
  const res = await fetch(`${API_BASE}/api/credit/portfolio/summary`);
  const data = await parseJson(res);
  if (!res.ok) throw new Error(data.error || "Portfolio failed");
  return data;
}

export async function postEmi(body) {
  const res = await fetch(`${API_BASE}/api/credit/emi`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await parseJson(res);
  if (!res.ok) {
    const err = new Error(data.error || "EMI calculation failed");
    err.details = data.details;
    throw err;
  }
  return data;
}
