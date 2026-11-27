// /api/feed —— 一次返回动态列表 + 每条的点赞/踩/评论（游客可读）
// 目的：把原来「每条动态发 3 个请求」合并成「一次请求」，大幅降低请求数、加快加载
// GET /api/feed?limit=50&offset=0
import { json, getUser } from '../_lib/auth.js';

export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  let limit = parseInt(url.searchParams.get('limit') || '50', 10);
  if (!Number.isFinite(limit) || limit < 1) limit = 50;
  if (limit > 90) limit = 90; // D1 单次查询最多 100 个绑定参数，点赞查询要额外传 uid，留余量
  let offset = parseInt(url.searchParams.get('offset') || '0', 10);
  if (!Number.isFinite(offset) || offset < 0) offset = 0;

  const user = await getUser(request, env);
  const uid = user ? user.id : -1; // 游客用不可能的 id，保证 hasLiked/hasDisliked 为 false

  // 1) 动态：多取一条判断「还有没有更多」
  const { results: moments } = await env.DB.prepare(
    "SELECT * FROM moments ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?"
  ).bind(limit + 1, offset).all();

  const hasMore = moments.length > limit;
  const list = moments.slice(0, limit);
  if (list.length === 0) return json({ moments: [], hasMore: false });

  const ids = list.map(m => m.id);
  const ph = ids.map(() => '?').join(',');

  // 2) 点赞：一次查出所有动态的赞数和「我是否点过」
  const likeMap = {};
  try {
    const { results: rows } = await env.DB.prepare(
      `SELECT moment_id, COUNT(*) AS cnt, SUM(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine
         FROM moment_likes WHERE moment_id IN (${ph}) GROUP BY moment_id`
    ).bind(uid, ...ids).all();
    for (const r of rows) likeMap[r.moment_id] = { count: r.cnt, mine: !!r.mine };
  } catch (e) { /* 旧表兼容 */ }

  // 3) 踩：同上
  const dislikeMap = {};
  try {
    const { results: rows } = await env.DB.prepare(
      `SELECT moment_id, COUNT(*) AS cnt, SUM(CASE WHEN user_id = ? THEN 1 ELSE 0 END) AS mine
         FROM moment_dislikes WHERE moment_id IN (${ph}) GROUP BY moment_id`
    ).bind(uid, ...ids).all();
    for (const r of rows) dislikeMap[r.moment_id] = { count: r.cnt, mine: !!r.mine };
  } catch (e) { /* 旧表可能不存在 */ }

  // 4) 评论：一次查出这些动态下的所有评论
  const commentMap = {};
  const { results: comments } = await env.DB.prepare(
    `SELECT * FROM moment_comments WHERE moment_id IN (${ph}) ORDER BY id ASC`
  ).bind(...ids).all();
  for (const c of comments) {
    if (!commentMap[c.moment_id]) commentMap[c.moment_id] = [];
    commentMap[c.moment_id].push(c);
  }

  // 组装：前端直接用，无需再逐条请求
  const out = list.map(m => ({
    ...m,
    like_count: likeMap[m.id]?.count || 0,
    liked: likeMap[m.id]?.mine || false,
    dislike_count: dislikeMap[m.id]?.count || 0,
    disliked: dislikeMap[m.id]?.mine || false,
    comments: commentMap[m.id] || []
  }));

  return json({ moments: out, hasMore });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
