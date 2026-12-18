import { getStore } from "@netlify/blobs";

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "sabao2024";

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

export default async (req) => {
  const store = getStore({ name: "sabao-awards", consistency: "strong" });

  // GET /api/votes  -> retorna todos os votos (admin)
  if (req.method === "GET") {
    const url = new URL(req.url);
    const pass = url.searchParams.get("pass");
    if (pass !== ADMIN_PASSWORD) return json({ error: "unauthorized" }, 401);
    const votes = (await store.get("votes", { type: "json" })) || {};
    return json({ votes });
  }

  // POST /api/votes -> registra voto
  // body: { voterId, category, candidate }
  if (req.method === "POST") {
    let body;
    try {
      body = await req.json();
    } catch {
      return json({ error: "invalid json" }, 400);
    }
    const { voterId, category, candidate } = body || {};
    if (!voterId || !category || !candidate)
      return json({ error: "missing fields" }, 400);

    const votes = (await store.get("votes", { type: "json" })) || {};
    votes[voterId] = votes[voterId] || {};
    votes[voterId][category] = candidate;
    await store.setJSON("votes", votes);

    return json({ ok: true });
  }

  // DELETE /api/votes?pass=... -> zera tudo (admin)
  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const pass = url.searchParams.get("pass");
    if (pass !== ADMIN_PASSWORD) return json({ error: "unauthorized" }, 401);
    await store.setJSON("votes", {});
    return json({ ok: true });
  }

  return json({ error: "method not allowed" }, 405);
};

export const config = { path: "/api/votes" };