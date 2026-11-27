// /api/moments —— 动态的查、增、删
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare(
    "SELECT * FROM moments ORDER BY created_at DESC, id DESC"
  ).all();
  return json(results);
}

export async function onRequestPost({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const { nickname, content } = body;
  if (!content || !String(content).trim()) {
    return json({ ok: false, error: "动态内容不能为空" }, 400);
  }
  await env.DB.prepare(
    "INSERT INTO moments (nickname, content, created_at) VALUES (?, ?, datetime('now'))"
  ).bind(String(nickname || "匿名"), String(content).trim()).run();
  return json({ ok: true });
}

// 删除动态 + 连带删除该动态下的评论、点赞
export async function onRequestDelete({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const id = body.id;
  if (!id) return json({ ok: false, error: "缺少动态 id" }, 400);

  await env.DB.prepare("DELETE FROM moments WHERE id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM moment_comments WHERE moment_id = ?").bind(id).run();
  await env.DB.prepare("DELETE FROM moment_likes WHERE moment_id = ?").bind(id).run();
  return json({ ok: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
