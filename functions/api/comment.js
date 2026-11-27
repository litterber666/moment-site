export async function onRequestGet({ env, params }) {
  const { id } = params;
  const { results } = await env.DB.prepare(
    "SELECT * FROM moment_comments WHERE moment_id = ? ORDER BY created_at ASC"
  ).bind(id).all();
  return Response.json(results, {
    headers: { "Access-Control-Allow-Origin": "*" }
  });
}

export async function onRequestPost({ env, request }) {
  const body = await request.json();
  const { moment_id, nickname, content } = body;
  await env.DB.prepare(
    "INSERT INTO moment_comments (moment_id, nickname, content) VALUES (?, ?, ?)"
  ).bind(moment_id, nickname, content).run();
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
