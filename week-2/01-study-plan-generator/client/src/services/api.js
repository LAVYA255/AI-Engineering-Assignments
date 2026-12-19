const base = "/api";

async function request(path, options = {}) {
  const res = await fetch(`${base}${path}`, {
    headers: options.body ? { "content-type": "application/json" } : undefined,
    ...options,
  });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const message = body?.error ?? `Request failed (${res.status})`;
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }
  return body;
}

export const api = {
  listGoals: () => request("/goals"),
  listPlans: (goalId) => request(`/plans?goalId=${goalId}`),
  preview: (goalId) => request("/plans/preview", { method: "POST", body: JSON.stringify({ goalId }) }),
  confirm: (payload) => request("/plans/confirm", { method: "POST", body: JSON.stringify(payload) }),
};
