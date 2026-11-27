export async function onRequestGet(context){
  const {DB}=context.env;
  const mid=context.request.url.searchParams.get('moment_id');
  const {results}=await DB.prepare(`SELECT nickname,content,created_at FROM moment_comments WHERE moment_id=? ORDER BY created_at ASC`).bind(mid).all();
  return Response.json(results,{headers:{"Content-Type":"application/json"}});
}

export async function onRequestPost(context){
  const {DB}=context.env;
  const {moment_id,nickname,content}=await context.request.json();
  if(!content?.trim()) return Response.json({error:"评论不能为空"},{status:400});
  await DB.prepare(`INSERT INTO moment_comments(moment_id,nickname,content) VALUES (?,?,?)`).bind(moment_id,nickname?.trim()||'匿名',content.trim()).run();
  return Response.json({ok:true});
}
