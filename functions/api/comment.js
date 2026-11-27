// /api/comment —— 真正的评论接口（操作 moment_comments 表）
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type"
};

const json = (data, status = 200) => Response.json(data, { status, headers: CORS });

// GET /api/comment?moment_id=1 —— 只返回这条动态下的评论
export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const momentId = url.searchParams.get("moment_id");
  if (!momentId) return json({ ok: false, error: "缺少 moment_id" }, 400);

  const { results } = await env.DB.prepare(
    "SELECT * FROM moment_comments WHERE moment_id = ? ORDER BY id ASC"
  ).bind(momentId).all();

  return json(results);
}

// POST /api/comment  body: { moment_id, nickname, content }
export async function onRequestPost({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const { moment_id, nickname, content } = body;
  if (!moment_id || !content || !String(content).trim()) {
    return json({ ok: false, error: "moment_id 和评论内容不能为空" }, 400);
  }

  const nick = String(nickname || "匿名");
  const text = String(content).trim();

  // 兼容建表时 created_at 有无默认值的两种情况
  try {
    await env.DB.prepare(
      "INSERT INTO moment_comments (moment_id, nickname, content, created_at) VALUES (?, ?, ?, datetime('now'))"
    ).bind(moment_id, nick, text).run();
  } catch (e) {
    await env.DB.prepare(
      "INSERT INTO moment_comments (moment_id, nickname, content) VALUES (?, ?, ?)"
    ).bind(moment_id, nick, text).run();
  }

  return json({ ok: true });
}

// DELETE /api/comment  body: { id: 评论ID } —— 只删这一条评论
export async function onRequestDelete({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const rawId = body.id ?? body.cid ?? body.comment_id;
  if (rawId === undefined || rawId === null || rawId === "" || rawId === "undefined") {
    return json({ ok: false, error: "缺少评论 id" }, 400);
  }

  const numericId = Number(rawId);
  const id = Number.isFinite(numericId) ? numericId : rawId;

  // 用 SELECT 确认评论存在，不依赖 run() 返回的 changes
  // （D1 不同版本 changes 可能在顶层，也可能在 meta.changes，容易误判为 0）
  const exist = await env.DB.prepare("SELECT id FROM moment_comments WHERE id = ?").bind(id).first();
  if (!exist) {
    return json({ ok: false, error: "没有找到该评论，可能已被删除" }, 404);
  }

  await env.DB.prepare("DELETE FROM moment_comments WHERE id = ?").bind(id).run();
  return json({ ok: true, deleted: 1 });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
