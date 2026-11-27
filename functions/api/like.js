export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const moment_id = url.searchParams.get("moment_id");
  const nickname = url.searchParams.get("nickname");

  // 统计总点赞数
  const countRow = await env.DB.prepare("SELECT COUNT(*) AS count FROM moment_likes WHERE moment_id = ?")
    .bind(moment_id).first();
  // 判断该用户是否点赞
  const likedRow = await env.DB.prepare("SELECT id FROM moment_likes WHERE moment_id = ? AND nickname = ?")
    .bind(moment_id, nickname).first();

  return Response.json({
    count: countRow.count,
    hasLiked: !!likedRow
  }, { headers: { "Access-Control-Allow-Origin": "*" } });
}

export async function onRequestPost({ env, request }) {
  const { moment_id, nickname } = await request.json();
  const exist = await env.DB.prepare("SELECT id FROM moment_likes WHERE moment_id = ? AND nickname = ?")
    .bind(moment_id, nickname).first();

  if (exist) {
    // 取消点赞
    await env.DB.prepare("DELETE FROM moment_likes WHERE moment_id = ? AND nickname = ?")
      .bind(moment_id, nickname).run();
  } else {
    // 新增点赞
    await env.DB.prepare("INSERT INTO moment_likes (moment_id, nickname) VALUES (?, ?)")
      .bind(moment_id, nickname).run();
  }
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
