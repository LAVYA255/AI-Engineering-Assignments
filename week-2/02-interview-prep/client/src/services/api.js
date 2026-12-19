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
  listProfiles: () => request("/profiles"),
  createProfile: (payload) => request("/profiles", { method: "POST", body: JSON.stringify(payload) }),
  generate: (payload) => request("/practice/generate", { method: "POST", body: JSON.stringify(payload) }),
  review: (payload) => request("/practice/review", { method: "POST", body: JSON.stringify(payload) }),
  listReviews: (profileId) => request(`/profiles/${profileId}/reviews`),
};
