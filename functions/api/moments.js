export async function onRequestGet(context) {
  const {DB}=context.env;
  const {results}=await DB.prepare(`SELECT * FROM moments ORDER BY created_at DESC`).all();
  return new Response(JSON.stringify(results),{headers:{"Content-Type":"application/json"}});
}

export async function onRequestPost(context) {
  const {DB}=context.env;
  const {nickname,content}=await context.request.json();
  if(!content?.trim()) return Response.json({error:"内容为空"},{status:400});
  await DB.prepare(`INSERT INTO moments(nickname,content) VALUES (?,?)`).bind(nickname?.trim()||'匿名',content.trim()).run();
  return Response.json({ok:true});
}
