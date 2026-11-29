/* 同一套界面使用本机仓库或 Supabase REST API；网络失败绝不写入本机冒充成功。 */
window.CourtStore = (() => {
  const cfg = window.COURT_CONFIG || {};
  const online = /^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.supabaseUrl || '') && /^(sb_publishable_|eyJ)/.test(cfg.publishableKey || '');
  const key = 'friendship-court-v1';
  const sessionKey = key + '-session';
  let local;
  let session;
  let refreshTask;
  let guestTask;
  let storageBroken = false;
  try { local = JSON.parse(localStorage.getItem(key) || 'null'); } catch { storageBroken = true; }
  if (!local || !Array.isArray(local.cases)) local = {cases:[],votes:{},comments:[],saved:[],nickname:'',draft:null};
  local.votes ||= {}; local.comments ||= []; local.saved ||= [];
  try { session = JSON.parse(localStorage.getItem(sessionKey) || 'null'); } catch { session = null; }
  const clone = v => JSON.parse(JSON.stringify(v));
  function safePublicAvatar(value){
    if(typeof value!=='string'||!value.trim())return '';
    try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.href.length<=2048&&/(^|\.)(hdslb\.com|bilibili\.com)$/i.test(u.hostname)?u.href:'';}catch{return '';}
  }
  const id = () => window.crypto?.randomUUID?.() || 'local-' + Date.now().toString(36) + Math.random().toString(36).slice(2);
  function save(){ try { localStorage.setItem(key, JSON.stringify(local)); storageBroken = false; } catch { storageBroken = true; throw new Error('本机存储空间不足或不可用，请减少证据图片后重试。'); } }
  function mutate(fn){ const before = clone(local); try { fn(); save(); } catch(e){local=before;throw e;} }
  function setSession(s){ session=s; try{s ? localStorage.setItem(sessionKey,JSON.stringify(s)) : localStorage.removeItem(sessionKey);return true;}catch{return false;} }
  function readableError(body,status){
    if(body?.error_code==='email_address_not_authorized') return '当前发信服务只允许项目成员收信。公开登录需要创作者配置邮件服务（SMTP）。';
    if(body?.error_code==='over_email_send_rate_limit') return '邮件发送已达到当前服务的次数上限，请稍后再试。';
    if(body?.error_code==='signup_disabled') return '当前项目尚未开放新用户注册，请联系创作者开启注册。';
    if(body?.error_code==='email_provider_disabled') return '当前项目尚未开启邮箱登录。';
    if(body?.error_code==='anonymous_provider_disabled'||body?.code==='anonymous_provider_disabled') return '免邮箱参与尚未启用，请联系创作者完成设置。';
    if(status===401) return '登录已失效，请重新登录后再试。';
    if(status===429) return '操作太频繁了，请稍后再试。';
    if(body?.code==='23505') return '已经提交过了，请刷新查看结果。';
    if(body?.code==='42501') return '操作未被允许，请确认访客参与已启用且案件已公开。';
    if(body?.code==='PGRST205'||body?.code==='PGRST202') return '线上数据表或统计接口尚未初始化，请联系创作者完成配置。';
    if(body?.error_code==='otp_expired') return '验证码已过期或不正确，请重新获取。';
    return '服务暂时不可用（' + status + '），本次操作未确认成功，请稍后刷新检查。';
  }
  async function raw(path,{method='GET',body,headers={},token=session?.access_token}={}){
    if(!online) throw new Error('公开服务尚未连接。');
    const ctl = new AbortController(); const timeout=setTimeout(()=>ctl.abort(),14000);
    try {
      const h={apikey:cfg.publishableKey,...headers};
      if(token) h.Authorization='Bearer '+token;
      if(body && !(body instanceof Blob)) h['Content-Type']='application/json';
      const r=await fetch(cfg.supabaseUrl+path,{method,headers:h,body:body instanceof Blob ? body : body?JSON.stringify(body):undefined,signal:ctl.signal});
      const str=await r.text(); let data; try{data=str?JSON.parse(str):null;}catch{data=null;}
      if(!r.ok) throw new Error(readableError(data,r.status));
      return data;
    } catch(e){ if(e.name==='AbortError')throw new Error('请求超时，本次操作未确认成功，请刷新检查后再试。'); if(e.name==='TypeError')throw new Error('网络连接失败，请检查网络后重试。');throw e; }
    finally{clearTimeout(timeout);}
  }
  async function ensureSession(force=false){
    if(!session?.access_token) return null;
    if(!force && (session.expires_at||0)>Date.now()/1000+60) return session;
    if(!refreshTask) refreshTask=(async()=>{
      try{const s=await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:session.refresh_token},token:null});setSession({...s,expires_at:Date.now()/1000+s.expires_in});return session;}catch(e){setSession(null);throw e;}finally{refreshTask=null;}
    })();
    return refreshTask;
  }
  async function api(path,opts){await ensureSession();return raw(path,opts);}
  async function requireUser(){
    await ensureSession();
    if(session?.user?.id)return session.user;
    if(!guestTask)guestTask=(async()=>{
      try{
        const s=await raw('/auth/v1/signup',{method:'POST',body:{},token:null});
        if(session?.user?.id)return session.user;
        if(!s?.access_token||!s?.refresh_token||!s?.user?.id||s.user.is_anonymous!==true||!s.expires_in)
          throw new Error('未能建立访客身份，请稍后重试。');
        if(!setSession({...s,expires_at:Date.now()/1000+s.expires_in})){
          session=null;throw new Error('无法保存访客身份，请允许浏览器存储后重试。');
        }
        return session.user;
      }finally{guestTask=null;}
    })();
    return guestTask;
  }
  const localStats=ids=>Object.fromEntries(ids.map(x=>{const s={a:0,b:0,unclear:0};if(local.votes[x])s[local.votes[x]]=1;return[x,s];}));
  return {
    online, id, get storageBroken(){return storageBroken;},
    nickname:()=>local.nickname||'匿名陪审员',
    setNickname(v){mutate(()=>local.nickname=v.trim().slice(0,16));},
    user:()=>session?.user || null,
    async init(){if(online&&session){await ensureSession();const user=await raw('/auth/v1/user');setSession({...session,user});}return true;},
    async refreshPermissions(){if(!session?.access_token)throw new Error('请先登录。');await ensureSession(true);const user=await raw('/auth/v1/user');setSession({...session,user});return user;},
    async logout(){if(online&&session)await api('/auth/v1/logout',{method:'POST'});setSession(null);},
    async listCases(){if(!online)return clone(local.cases);try{return await api('/rest/v1/rpc/fc_daily_feed',{method:'POST',body:{}});}catch{return await api('/rest/v1/fc_cases?select=*&order=created_at.desc&limit=100');}},
    async dailyParticipants(){if(!online)return {};const rows=await api('/rest/v1/rpc/fc_today_participants',{method:'POST',body:{}});if(!Array.isArray(rows))throw new Error('当日热度暂时无法读取。');return Object.fromEntries(rows.map(x=>[x.case_id,Number(x.participants)||0]));},
    async stats(ids){if(!online)return localStats(ids);if(!ids.length)return {};const rows=await api('/rest/v1/rpc/fc_results',{method:'POST',body:{case_ids:ids}});return Object.fromEntries((rows||[]).map(x=>[x.case_id,{a:Number(x.a),b:Number(x.b),unclear:Number(x.unclear)}]));},
    async myVotes(){if(!online)return clone(local.votes);if(!session)return {};const u=await requireUser();const rows=await api('/rest/v1/fc_votes?select=case_id,choice&user_id=eq.'+u.id);return Object.fromEntries(rows.map(x=>[x.case_id,x.choice]));},
    async vote(caseId,choice,publicName='',publicAvatar=''){
      if(!['a','b','unclear'].includes(choice))throw new Error('请选择有效立场。');
      const nickname=String(publicName||'').trim().slice(0,16);
      const avatar=nickname&&nickname!=='匿名陪审员'?safePublicAvatar(publicAvatar):'';
      if(!online){mutate(()=>{local.votes[caseId]=choice;local.voteNames||={};if(nickname)local.voteNames[caseId]={nickname,avatar_url:avatar};else delete local.voteNames[caseId];});return {notice:''};}
      const u=await requireUser();
      if(!nickname)await api('/rest/v1/fc_vote_displays?case_id=eq.'+encodeURIComponent(caseId)+'&user_id=eq.'+encodeURIComponent(u.id),{method:'DELETE'});
      await api('/rest/v1/fc_votes?on_conflict=case_id,user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{case_id:caseId,user_id:u.id,choice}});
      if(nickname){try{await api('/rest/v1/fc_vote_displays?on_conflict=case_id,user_id',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:{case_id:caseId,user_id:u.id,nickname,avatar_url:avatar,status:'published'}});}
        catch{return {notice:'投票已保存，但昵称未能展示，请稍后重试。'};}}
      return {notice:nickname?'投票和昵称已公开。':''};
    },
    async voteNames(caseId){
      if(!online){const entry=local.voteNames?.[caseId];return entry?[{...(typeof entry==='string'?{nickname:entry,avatar_url:''}:entry),choice:local.votes[caseId]}]:[];}
      const rows=await api('/rest/v1/rpc/fc_vote_profiles',{method:'POST',body:{p_case_id:caseId}});
      if(!Array.isArray(rows))throw new Error('公开昵称暂时无法读取。');
      return rows;
    },
    async comments(caseId){
      if(!online)return clone(local.comments.filter(c=>c.case_id===caseId).map(c=>({...c,mine:true})));
      const suffix='&case_id=eq.'+encodeURIComponent(caseId);
      const rows=await api('/rest/v1/fc_comments?select=id,parent_id,body,nickname,avatar_url,stance,status,created_at'+suffix+'&order=created_at.desc&limit=100');
      if(!session?.user?.id)return rows;
      try{const own=await api('/rest/v1/fc_comments?select=id'+suffix+'&user_id=eq.'+encodeURIComponent(session.user.id)+'&limit=100');
        const ids=new Set(own.map(x=>x.id));return rows.map(x=>({...x,mine:ids.has(x.id)}));}catch{return rows;}
    },
    async deleteComment(commentId,caseId){
      if(!online){mutate(()=>{const before=local.comments.length;local.comments=local.comments.filter(c=>!((c.id===commentId||c.parent_id===commentId)&&c.case_id===caseId));if(before===local.comments.length)throw new Error('评论不存在或无法删除。');});return;}
      const u=await requireUser();const rows=await api('/rest/v1/fc_comments?id=eq.'+encodeURIComponent(commentId)+'&case_id=eq.'+encodeURIComponent(caseId)+'&user_id=eq.'+encodeURIComponent(u.id)+'&select=id',{method:'DELETE',headers:{Prefer:'return=representation'}});
      if(!Array.isArray(rows)||rows.length!==1)throw new Error('评论未删除，请刷新后重试。');
    },
    async deleteCase(c){
      if(!online){mutate(()=>{const before=local.cases.length;local.cases=local.cases.filter(x=>x.id!==c.id);if(before===local.cases.length)throw new Error('帖子不存在或无法删除。');local.comments=local.comments.filter(x=>x.case_id!==c.id);delete local.votes[c.id];local.saved=local.saved.filter(x=>x!==c.id);});return;}
      const u=await requireUser();if(c.source!=='user'||c.user_id!==u.id)throw new Error('只能删除自己发布的帖子。');
      const prefix=u.id+'/'+c.id+'/';const paths=(c.images||[]).map(x=>x.path).filter(p=>typeof p==='string'&&p.startsWith(prefix));
      const rows=await api('/rest/v1/fc_cases?id=eq.'+encodeURIComponent(c.id)+'&user_id=eq.'+encodeURIComponent(u.id)+'&source=eq.user&select=id',{method:'DELETE',headers:{Prefer:'return=representation'}});
      if(!Array.isArray(rows)||rows.length!==1)throw new Error('帖子未确认删除，请刷新后检查。');
      if(paths.length){try{const removed=await api('/storage/v1/object/'+cfg.bucket,{method:'DELETE',body:{prefixes:paths}});if(!Array.isArray(removed)||removed.length!==paths.length)throw new Error('incomplete');}catch{return {notice:'帖子已删除，但部分图片未能清理，请联系游戏作者处理。'};}}
    },
    async likes(caseId){
      if(!online){const data=local.likes||{};const comments={};for(const c of local.comments.filter(x=>x.case_id===caseId)){const mine=!!data['comment:'+c.id];comments[c.id]={count:mine?1:0,mine};}const mine=!!data['case:'+caseId];return {case_count:mine?1:0,case_mine:mine,comments};}
      const data=await api('/rest/v1/rpc/fc_like_summary',{method:'POST',body:{p_case_id:caseId}});
      if(!data||typeof data.case_count!=='number'||!data.comments)throw new Error('点赞信息暂时无法读取。');return data;
    },
    async setLike(kind,targetId,enabled){
      if(!['case','comment'].includes(kind))throw new Error('点赞对象无效。');
      if(!online){mutate(()=>{local.likes||={};if(enabled)local.likes[kind+':'+targetId]=true;else delete local.likes[kind+':'+targetId];});return;}
      const u=await requireUser(),table=kind==='case'?'fc_case_likes':'fc_comment_likes',field=kind==='case'?'case_id':'comment_id';
      if(enabled)await api('/rest/v1/'+table+'?on_conflict='+field+',user_id',{method:'POST',headers:{Prefer:'resolution=ignore-duplicates,return=minimal'},body:{[field]:targetId,user_id:u.id}});
      else await api('/rest/v1/'+table+'?'+field+'=eq.'+encodeURIComponent(targetId)+'&user_id=eq.'+encodeURIComponent(u.id),{method:'DELETE'});
    },
    async addComment(caseId,body,nickname,stance,avatar='',parentId=null){
      if(body.trim().length<2||body.length>1000)throw new Error('评论需要 2–1000 字。');
      const name=nickname.trim().slice(0,16)||'匿名陪审员';
      const c={case_id:caseId,body:body.trim(),nickname:name,avatar_url:name==='匿名陪审员'?'':safePublicAvatar(avatar),stance:stance||'unclear',parent_id:parentId||null};
      if(!online&&parentId&&!local.comments.some(x=>x.id===parentId&&x.case_id===caseId&&!x.parent_id))throw new Error('原评论不存在或无法回复。');
      if(!online){mutate(()=>local.comments.unshift({...c,id:id(),status:'local',created_at:new Date().toISOString()}));return;}
      const u=await requireUser();await api('/rest/v1/fc_comments',{method:'POST',body:{...c,user_id:u.id,status:'published'}});
    },
    async submitCase(c,images){
      c={...c,author_avatar:c.author_name&&c.author_name!=='匿名投稿'?safePublicAvatar(c.author_avatar):''};
      if(!online){const row={...c,id:id(),source:'user',status:'local',images,created_at:new Date().toISOString(),number:'来访',source_note:'这是投稿人提供的单方描述，对方尚未独立回应，请保留判断。'};mutate(()=>{local.cases.unshift(row);local.draft=null;});return row;}
      const u=await requireUser();const caseId=id();
      // 新版先创建未公开记录，图片上传完成后立即发布。
      const row={...c,id:caseId,user_id:u.id,source:'user',status:'pending',submission_mode:'staged',images:[],source_note:'这是投稿人提供的单方描述，对方尚未独立回应，请保留判断。'};
      await api('/rest/v1/fc_cases',{method:'POST',body:row});
      const paths=[];
      try {
        for(let i=0;i<images.length;i++){
          const blob=await (await fetch(images[i].data)).blob();const path=u.id+'/'+caseId+'/'+id()+'.jpg';
          await api('/storage/v1/object/'+cfg.bucket+'/'+path,{method:'POST',headers:{'Content-Type':'image/jpeg','x-upsert':'false'},body:blob});paths.push({path,side:images[i].side});
        }
        await api('/rest/v1/fc_cases?id=eq.'+caseId,{method:'PATCH',body:{images:paths,status:'published'}});
        mutate(()=>{local.draft=null;});return {...row,status:'published',images:paths};
      }catch(e){throw new Error('投稿未确认完成，请先在“我的投稿”刷新检查后再重试。'+e.message);}
    },
    async imageUrl(image){
      if(!online)return /^data:image\/jpeg;base64,/.test(image.data||'')?image.data:'';
      if(!image.path)return '';
      const data=await api('/storage/v1/object/sign/'+cfg.bucket+'/'+image.path,{method:'POST',body:{expiresIn:600}});
      return data?.signedURL?cfg.supabaseUrl+'/storage/v1'+data.signedURL:'';
    },
    saved:()=>clone(local.saved),
    toggleSave(caseId){mutate(()=>{const i=local.saved.indexOf(caseId);i<0?local.saved.push(caseId):local.saved.splice(i,1);});return local.saved.includes(caseId);},
    resetLocal(){if(online)throw new Error('公开记录不能在本机重置。');mutate(()=>{local={cases:[],votes:{},comments:[],saved:[],nickname:'',draft:null};});},
    draft:()=>clone(local.draft),
    saveDraft(draft){mutate(()=>local.draft=draft);},
    isModerator(){return session?.user?.app_metadata?.court_moderator===true;}
  };
})();
