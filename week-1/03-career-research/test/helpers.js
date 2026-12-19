/**
 * Start the app on an ephemeral port so tests exercise real HTTP, not a
 * stubbed handler.
 */
export async function startTestServer(app) {
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    async post(path, body) {
      const res = await fetch(`${this.baseUrl}${path}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      return { status: res.status, body: await res.json() };
    },
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

export function fakeProvider(handler) {
  const calls = [];
  return {
    calls,
    async generate(prompt) {
      calls.push(prompt);
      return handler(prompt, calls.length);
    },
  };
}

export const silentLogger = { error() {}, log() {}, warn() {} };
