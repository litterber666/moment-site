export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    "SELECT * FROM moments ORDER BY created_at DESC"
  ).all();
  return Response.json(results, {
    headers: { "Access-Control-Allow-Origin": "*" }
  });
}

export async function onRequestPost({ env, request }) {
  const { nickname, content } = await request.json();
  await env.DB.prepare(
    "INSERT INTO moments (nickname, content, created_at) VALUES (?, ?, datetime('now'))"
  ).bind(nickname, content).run();
  return Response.json({ ok: true }, {
    headers: { "Access-Control-Allow-Origin": "*" }
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
