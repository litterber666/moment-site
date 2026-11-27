export async function onRequestPost(context) {
    const { DB } = context.env;
    const now = new Date();
    const bjDate = new Date(now.getTime() + now.getTimezoneOffset()*60000 + 8*3600000);
    const todayStr = `${bjDate.getFullYear()}-${String(bjDate.getMonth()+1).padStart(2,'0')}-${String(bjDate.getDate()).padStart(2,'0')}`;
    let row = await DB.prepare(`SELECT total_visit,today_date,today_visit FROM site_counter WHERE id=1`).first();
    if(row.today_date !== todayStr){
        await DB.prepare(`UPDATE site_counter SET total_visit=total_visit+1, today_date=?, today_visit=1 WHERE id=1`).bind(todayStr).run();
    }else{
        await DB.prepare(`UPDATE site_counter SET total_visit=total_visit+1, today_visit=today_visit+1 WHERE id=1`).run();
    }
    row = await DB.prepare(`SELECT total_visit,today_visit FROM site_counter WHERE id=1`).first();
    return new Response(JSON.stringify({
        total: row.total_visit,
        today: row.today_visit
    }), { headers: { "Content-Type":"application/json" } });
}
