// POST /api/auth/admin  body: { password, action: 'on'|'off' }
// 登录后凭管理员密码开启/关闭管理员权限（服务端校验，不再把密码写在前端）
import { json, getUser } from '../../_lib/auth.js';

const ADMIN_PASSWORD = '123456';

export async function onRequestPost({ env, request }) {
  const user = await getUser(request, env);
  if (!user) return json({ ok: false, error: '请先登录' }, 401);

  const body = await request.json().catch(() => ({}));
  const action = body.action === 'off' ? 'off' : 'on';

  if (action === 'on') {
    if (String(body.password || '') !== ADMIN_PASSWORD) {
      return json({ ok: false, error: '密码错误' }, 403);
    }
    await env.DB.prepare('UPDATE users SET is_admin = 1 WHERE id = ?').bind(user.id).run();
  } else {
    await env.DB.prepare('UPDATE users SET is_admin = 0 WHERE id = ?').bind(user.id).run();
  }

  return json({ ok: true, isAdmin: action === 'on' });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  }});
}
