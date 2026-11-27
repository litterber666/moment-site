export async function onRequestGet(context){
  const {DB}=context.env;
  const mid=context.request.url.searchParams.get('moment_id');
  const myNick=context.request.url.searchParams.get('nickname')||"";
  const {results}=await DB.prepare(`SELECT nickname FROM moment_likes WHERE moment_id=?`).bind(mid).all();
  const hasLiked = results.some(item=>item.nickname === myNick);
  return Response.json({count:results.length,hasLiked});
}

export async function onRequestPost(context){
  const {DB}=context.env;
  const {moment_id,nickname}=await context.request.json();
  const exist=await DB.prepare(`SELECT id FROM moment_likes WHERE moment_id=? AND nickname=?`).bind(moment_id,nickname).first();
  if(exist){
    await DB.prepare(`DELETE FROM moment_likes WHERE moment_id=? AND nickname=?`).bind(moment_id,nickname).run();
  }else{
    await DB.prepare(`INSERT OR IGNORE INTO moment_likes(moment_id,nickname) VALUES (?,?)`).bind(moment_id,nickname).run();
  }
  return Response.json({ok:true});
}
