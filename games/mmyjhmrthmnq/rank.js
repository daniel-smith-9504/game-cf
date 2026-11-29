(() => {
  'use strict';
  const $ = id => document.getElementById(id), BOARD = 1;
  let loading = false, submitting = false, lastDays = null;
  function api() { const t = window.toy; if (!t || typeof t.getRankList !== 'function' || typeof t.submitScore !== 'function' || typeof t.getMyRank !== 'function') throw Error('请在 Bilibili Toy 内打开并登录后使用排行榜。'); return t; }
  function call(fn) { return Promise.race([Promise.resolve().then(fn), new Promise((_, reject) => setTimeout(() => reject(Error('请求超时')), 8000))]); }
  function message(e) { return e && e.message ? e.message : '请求失败，请检查登录或稍后重试。'; }
  async function load() {
    if (loading) return; loading = true; $('rankRefresh').disabled = true; $('rankStatus').textContent = '正在读取排行榜…'; $('rankMine').textContent = '';
    try {
      const t = api(), [list, mine] = await Promise.allSettled([call(() => t.getRankList({board:BOARD,period:'all',limit:50})), call(() => t.getMyRank({board:BOARD,period:'all'}))]);
      $('rankRows').replaceChildren();
      if (list.status !== 'fulfilled' || !Array.isArray(list.value)) throw Error('榜单读取失败，请登录后重试。');
      for (const item of list.value) {
        if (!Number.isInteger(item?.rank) || item.rank < 1 || !Number.isInteger(item.score) || item.score < 0 || item.score > 40 || typeof item.nickname !== 'string') continue;
        const row=document.createElement('div'); row.className='rank-row';
        const place=document.createElement('b'); place.textContent=String(item.rank); row.append(place);
        if (typeof item.avatar === 'string' && /^https:\/\//i.test(item.avatar)) { const img=document.createElement('img'); img.src=item.avatar; img.alt=''; img.referrerPolicy='no-referrer'; img.loading='lazy'; row.append(img); }
        else { const icon=document.createElement('span'); icon.className='rank-avatar'; icon.textContent='❄'; row.append(icon); }
        const name=document.createElement('span'); name.className='rank-name'; name.textContent=item.nickname; row.append(name);
        const score=document.createElement('strong'); score.textContent=`${item.score} 天`; row.append(score); $('rankRows').append(row);
      }
      $('rankStatus').textContent = $('rankRows').children.length ? '全站生存天数 · 前 50 名 · 所有开局条件共榜' : '暂时没有上榜记录。';
      if (mine.status === 'fulfilled' && typeof mine.value?.ranked === 'boolean') $('rankMine').textContent = mine.value.ranked ? `我的排名：第 ${mine.value.rank} 名 · ${mine.value.score} 天` : '我的排名：尚未上榜';
      else $('rankMine').textContent = '我的排名暂不可用。';
    } catch (e) { $('rankRows').replaceChildren(); $('rankStatus').textContent=message(e); }
    finally { loading=false; $('rankRefresh').disabled=false; }
  }
  async function submit(days) {
    if (!Number.isInteger(days) || days < 0 || days > 40 || submitting) return;
    lastDays = days; submitting = true; $('rankSubmitStatus').textContent='正在提交生存天数…';
    try {
      const t=api(), mine=await call(() => t.getMyRank({board:BOARD,period:'all'}));
      if (typeof mine?.ranked !== 'boolean' || (mine.ranked && (!Number.isInteger(mine.score) || mine.score < 0 || mine.score > 40))) throw Error('无法读取账号原有成绩，请稍后重试。');
      const score = mine.ranked ? Math.max(mine.score, days) : days;
      const result=await call(() => t.submitScore({board:BOARD,score}));
      if (!Number.isInteger(result?.score) || result.score < score || result.score > 40) throw Error('提交结果未确认，请稍后重试。');
      $('rankSubmitStatus').textContent=`排行榜已记录：${result.score} 天。`; $('rankRetry').hidden=true;
    } catch(e) { $('rankSubmitStatus').textContent=`成绩未提交：${message(e)}`; $('rankRetry').hidden=false; }
    finally { submitting=false; }
  }
  document.querySelectorAll('.rank-open').forEach(button=>button.addEventListener('click',()=>{ $('rankOverlay').hidden=false; load(); }));
  $('rankClose').addEventListener('click',()=>{ $('rankOverlay').hidden=true; });
  $('rankRefresh').addEventListener('click',load);
  $('rankRetry').addEventListener('click',()=>{ if (lastDays !== null) submit(lastDays); });
  window.SurvivalRank={submit};
})();
