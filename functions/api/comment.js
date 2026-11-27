export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const moment_id = url.searchParams.get("moment_id");

  const results = await env.DB.prepare(
    "SELECT * FROM moment_comments WHERE moment_id = ? ORDER BY created_at ASC"
  ).bind(moment_id).all();

  return Response.json(results, {
    headers: {
      "Access-Control-Allow-Origin": "*"
    }
  });
}

export async function onRequestPost({ env, request }) {
  const { moment_id, nickname, content } = await request.json();

  await env.DB.prepare(
    "INSERT INTO moment_comments (moment_id, nickname, content, created_at) VALUES (?, ?, ?, datetime('now'))"
  ).bind(moment_id, nickname, content).run();

  return Response.json({ ok: true }, {
    headers: {
      "Access-Control-Allow-Origin": "*"
    }
  });
}

export async function onRequestDelete({ env, request }) {
  const body = await request.json();
  const id = body.id;

  await env.DB.prepare(
    "DELETE FROM moment_comments WHERE id = ?"
  ).bind(id).run();

  return Response.json({ ok: true }, {
    headers: {
      "Access-Control-Allow-Origin": "*"
    }
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
