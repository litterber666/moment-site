export async function onRequestPost({ env, request }) {
  const { moment_id } = await request.json();
  // 简单思路：有记录就删（取消赞），没有就新增（点赞）
  const exist = await env.DB.prepare("SELECT id FROM moment_likes WHERE moment_id = ?").bind(moment_id).first();
  if (exist) {
    await env.DB.prepare("DELETE FROM moment_likes WHERE moment_id = ?").bind(moment_id).run();
  } else {
    await env.DB.prepare("INSERT INTO moment_likes (moment_id) VALUES (?)").bind(moment_id).run();
  }
  const row = await env.DB.prepare("SELECT COUNT(*) AS count FROM moment_likes WHERE moment_id = ?").bind(moment_id).first();
  return Response.json({ ok: true, count: row.count }, {
    headers: { "Access-Control-Allow-Origin": "*" }
  });
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}
