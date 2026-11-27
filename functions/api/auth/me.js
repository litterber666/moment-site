// GET /api/auth/me —— 取当前登录用户
import { json, getUser } from '../../_lib/auth.js';

export async function onRequestGet({ env, request }) {
  const user = await getUser(request, env);
  return json({ ok: !!user, user });
}
