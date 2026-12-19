/* Official Bilibili Toy SDK bridge for the creator's unlock video. */
(()=>{
  'use strict';
  const TRIPLE_BVID='BV1MpxC6qEUd';
  const $=id=>document.getElementById(id);
  const gates={follow:false,triple:false,checked:false};
  const messages={follow:'正在检查关注状态…',triple:TRIPLE_BVID?'正在检查三连状态…':'视频号待补发'};
  let gateJob=null,lastGateCheck=0,submitJob=null,lastSubmitted=0,rankJob=null;
  let getCount=()=>0,onGateChange=()=>{};
  const api=()=>window.toy;
  const validScore=n=>Number.isSafeInteger(n)&&n>=0&&n<=2147483647;
  function timed(promise,ms=8000){return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>setTimeout(()=>reject(new Error('timeout')),ms))])}
  function errorText(error){return Number(error?.code)===307044?'请求较频繁，请稍后手动重试。':/timeout/i.test(String(error?.message||''))?'连接超时，请稍后重试。':'暂时无法连接 B 站 Toy，请稍后重试。'}
  function gateText(status){return ({unauthorized:'请先登录 B 站账号',unsupported:'当前环境不支持验证',toy_context_unavailable:'请在 B 站 Toy 中打开',author_mismatch:'目标视频与本游戏作者不匹配',video_not_found:'目标视频不存在',video_invisible:'目标视频不可见',denied:'暂无权限读取互动状态'})[status]||'状态暂时无法验证'}
  function check(force=false){
    if(gateJob)return gateJob;
    if(!force&&gates.checked&&Date.now()-lastGateCheck<30000)return Promise.resolve({...gates});
    gates.follow=false;gates.triple=false;gates.checked=false;
    messages.follow='正在检查关注状态…';messages.triple=TRIPLE_BVID?'正在检查三连状态…':'视频号待补发';onGateChange({...gates});
    gateJob=(async()=>{
      const toy=api();
      if(!toy){messages.follow='请在 B 站 Toy 中登录并检查';if(TRIPLE_BVID)messages.triple='请在 B 站 Toy 中登录并检查';gates.checked=true;return {...gates}}
      const checks=[typeof toy.getAuthorRelation==='function'?timed(Promise.resolve().then(()=>toy.getAuthorRelation())).then(result=>{
        if(result?.status==='ok'&&typeof result?.data?.isFollowing==='boolean'){messages.follow=result.data.isFollowing?'已解锁':'尚未关注主播；关注后返回检查';return result.data.isFollowing}
        messages.follow=gateText(result?.status);return false;
      }).catch(error=>{messages.follow=errorText(error);return false}):Promise.resolve((messages.follow='当前环境不支持关注验证',false))];
      if(TRIPLE_BVID&&typeof toy.getVideoUserActions==='function'){
        checks.push(timed(Promise.resolve().then(()=>toy.getVideoUserActions({videos:[{bvid:TRIPLE_BVID}]}))).then(result=>{
          if(result?.status!=='ok'&&result?.status!=='partial'){messages.triple=gateText(result?.status);return false}
          const item=result?.items?.find(value=>value?.bvid===TRIPLE_BVID);
          if(item?.status!=='ok'){messages.triple=gateText(item?.status);return false}
          const passed=item.liked===true&&Number.isInteger(item.coinCount)&&item.coinCount>=1&&item.favorited===true;
          messages.triple=passed?'已解锁':'需完成点赞、至少投 1 币和收藏';return passed;
        }).catch(error=>{messages.triple=errorText(error);return false}));
      }else checks.push(Promise.resolve((TRIPLE_BVID&&(messages.triple='当前环境不支持三连验证'),false)));
      const [follow,triple]=await Promise.all(checks);
      gates.follow=follow===true;gates.triple=triple===true;gates.checked=true;lastGateCheck=Date.now();
      return {...gates};
    })().catch(error=>{gates.follow=false;gates.triple=false;gates.checked=true;messages.follow=errorText(error);if(TRIPLE_BVID)messages.triple=errorText(error);return {...gates}}).finally(()=>{gateJob=null;onGateChange({...gates})});
    return gateJob;
  }
  async function submit(score){
    if(submitJob)return submitJob;
    const toy=api();
    if(typeof toy?.submitScore!=='function'){$('rankSync').textContent='本地预览不上传成绩；请在 B 站 Toy 中查看全站排名。';return false}
    const value=Math.min(2147483647,Math.floor(score));
    if(!validScore(value))return false;
    if(value<=lastSubmitted){$('rankSync').textContent=`已同步成绩：${lastSubmitted.toLocaleString('zh-CN')} 分`;return true}
    $('rankSync').textContent='正在同步累计功德…';
    submitJob=(async()=>{
      try{const result=await timed(toy.submitScore({board:1,score:value}));if(!validScore(result?.score)||result.score<value)throw new Error('invalid score');lastSubmitted=result.score;$('rankSync').textContent=`已同步成绩：${lastSubmitted.toLocaleString('zh-CN')} 分`;return true}
      catch(error){$('rankSync').textContent='成绩同步未完成：'+errorText(error);return false}
      finally{submitJob=null}
    })();
    return submitJob;
  }
  function row(item){
    const el=document.createElement('div');el.className='rank-row';
    const place=document.createElement('strong');place.textContent=String(item.rank);
    const name=document.createElement('span');name.textContent=item.nickname;
    const score=document.createElement('b');score.textContent=item.score.toLocaleString('zh-CN');
    el.append(place,name,score);return el;
  }
  async function loadRanks(){
    if(rankJob)return rankJob;
    const toy=api(),rows=$('rankRows');rows.replaceChildren();
    if(typeof toy?.getRankList!=='function'){$('rankStatus').textContent='全站总榜仅在 B 站 Toy 中可用。';$('rankMy').textContent='';return false}
    $('rankStatus').textContent='正在读取总分板…';$('rankRefresh').disabled=true;
    rankJob=(async()=>{
      try{
        const [list,mine]=await Promise.allSettled([
          timed(toy.getRankList({board:1,period:'all',limit:50})),
          typeof toy.getMyRank==='function'?timed(toy.getMyRank({board:1,period:'all'})):Promise.reject(new Error('unsupported'))
        ]);
        if(list.status!=='fulfilled'||!Array.isArray(list.value))throw list.reason||new Error('invalid rank list');
        for(const item of list.value){if(Number.isInteger(item?.rank)&&item.rank>0&&validScore(item.score)&&typeof item.nickname==='string')rows.appendChild(row(item))}
        $('rankStatus').textContent=rows.children.length?'全站累计功德 · 前 50 名':'目前暂无上榜玩家。';
        $('rankMy').textContent=mine.status==='fulfilled'&&mine.value?.ranked===true&&Number.isInteger(mine.value.rank)&&validScore(mine.value.score)?`我的排名：第 ${mine.value.rank} 名 · ${mine.value.score.toLocaleString('zh-CN')} 分`:'我的排名：暂未上榜或不可用';
        return true;
      }catch(error){$('rankStatus').textContent='总分板读取失败：'+errorText(error);$('rankMy').textContent='';return false}
      finally{rankJob=null;$('rankRefresh').disabled=false}
    })();
    return rankJob;
  }
  async function openBoard(){
    $('rankPanel').hidden=false;
    const count=getCount();
    if(count>0)await submit(count);
    await loadRanks();
  }
  $('rankButton').addEventListener('click',()=>{void openBoard()});
  $('rankClose').addEventListener('click',()=>$('rankPanel').hidden=true);
  $('rankRefresh').addEventListener('click',()=>{void openBoard()});
  $('rankPanel').addEventListener('click',event=>{if(event.target===$('rankPanel'))$('rankPanel').hidden=true});
  addEventListener('load',()=>{void check()},{once:true});
  addEventListener('focus',()=>{if(!document.hidden)void check(true)});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void check(true)});
  window.woodfishToy={gates,messages,videoBvid:TRIPLE_BVID,check,submit,bind(options){getCount=options.getCount;onGateChange=options.onGateChange}};
})();
