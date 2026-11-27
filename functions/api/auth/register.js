// POST /api/auth/register  body: { nickname, password }
// 没有账号，昵称即登录名，也是显示名
import { json, hashPassword, newSalt } from '../../_lib/auth.js';

export async function onRequestPost({ env, request }) {
  const body = await request.json().catch(() => ({}));
  const nickname = String(body.nickname || '').trim();
  const password = String(body.password || '');

  if (!nickname || !password) {
    return json({ ok: false, error: '昵称和密码不能为空' }, 400);
  }
  if (nickname.length < 2 || nickname.length > 20) {
    return json({ ok: false, error: '昵称长度需为 2-20 个字符' }, 400);
  }
  if (password.length < 6) {
    return json({ ok: false, error: '密码至少 6 位' }, 400);
  }

  // 旧数据账号在 username 列，昵称在 nickname 列，两处都查一遍避免重名
  const exists = await env.DB.prepare(
    'SELECT id FROM users WHERE nickname = ? OR username = ?'
  ).bind(nickname, nickname).first();
  if (exists) {
    return json({ ok: false, error: '这个昵称已被使用' }, 400);
  }

  const salt = newSalt();
  const passHash = await hashPassword(password, salt);
  // username 列沿用存昵称，满足表结构 NOT NULL UNIQUE，无需改表
  await env.DB.prepare(
    "INSERT INTO users (username, nickname, pass_hash, salt, is_admin, created_at) VALUES (?, ?, ?, ?, 0, datetime('now'))"
  ).bind(nickname, nickname, passHash, salt).run();

  return json({ ok: true });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
