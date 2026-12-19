async function request(path, options = {}) {
  const res = await fetch(`/api${path}`, {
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
    const error = new Error(body?.error ?? `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return body;
}

export const api = {
  listRubrics: () => request("/rubrics"),
  createRubric: (payload) => request("/rubrics", { method: "POST", body: JSON.stringify(payload) }),
  listSubmissions: () => request("/submissions"),
  createSubmission: (payload) => request("/submissions", { method: "POST", body: JSON.stringify(payload) }),
  createDraft: (submissionId) => request(`/submissions/${submissionId}/reviews`, { method: "POST", body: JSON.stringify({}) }),
  listReviews: (submissionId) => request(`/submissions/${submissionId}/reviews`),
  approve: (reviewId, finalFeedback) =>
    request(`/reviews/${reviewId}/approve`, { method: "PATCH", body: JSON.stringify({ finalFeedback }) }),
};
