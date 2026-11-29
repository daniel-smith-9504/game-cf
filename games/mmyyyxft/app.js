(() => {
  'use strict';
  const S=window.CourtStore,D=window.CourtData,$=s=>document.querySelector(s);
  const paths={scale:'M12 3v18m-5 0h10M3 7h18M6 7 2 15h8L6 7Zm12 0-4 8h8l-4-8ZM10 3c-3-3-6 2 2 6 8-4 5-9 2-6',home:'m3 10 9-7 9 7v11h-6v-7H9v7H3z',archive:'M4 8h16v13H4zM3 3h18v5H3zM9 12h6',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21v-2a8 8 0 0 1 16 0v2',plus:'M12 5v14M5 12h14',arrow:'M5 12h14m-5-5 5 5-5 5',back:'m15 5-7 7 7 7',chevron:'m9 5 7 7-7 7',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',shield:'M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Zm-4 9 3 3 5-6',message:'M21 11a9 9 0 0 1-9 9H4l-3 2 2-7a9 9 0 1 1 18-4ZM7 9h10M7 13h7',heart:'M12 21S1 14 1 7c0-6 8-6 11-1 3-5 11-5 11 1 0 7-11 14-11 14Z',book:'M12 5v16M2 3c4 0 7 0 10 2 3-2 6-2 10-2v16c-4 0-7 0-10 2-3-2-6-2-10-2V3Z',gavel:'m5 4 6-2 5 9-6 3L5 4Zm7 8 5 9M2 21h10M3 18h8',trophy:'M7 3h10v6a5 5 0 0 1-10 0V3Zm0 2H3v3c0 4 4 4 4 4m10-7h4v3c0 4-4 4-4 4M12 14v6m-4 1h8',refresh:'M20 7a8 8 0 1 0 0 10M20 2v5h-5',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 6v6l4 2',pin:'M12 22s7-8 7-14a7 7 0 1 0-14 0c0 6 7 14 7 14Zm0-17a3 3 0 1 1 0 6 3 3 0 0 1 0-6Z',bookmark:'M6 3h12v19l-6-4-6 4V3Z',check:'m5 12 4 4L19 6',info:'M12 11v6m0-10v.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',file:'M5 3h9l5 5v13H5V3Zm9 0v6h5M8 13h8m-8 4h6',upload:'M12 16V3m-5 5 5-5 5 5M3 15v6h18v-6',leaf:'M20 3C8 1 1 10 5 17s17 3 15-14ZM4 21l11-12',people:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21v-3a7 7 0 0 1 14 0v3M17 4a4 4 0 0 1 0 7m2 3a6 6 0 0 1 3 5v2',logout:'M9 3H3v18h6m5-15 6 6-6 6M8 12h12'};
  function icon(n){return '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="'+(paths[n]||paths.scale)+'"/></svg>';}
  function esc(v){return String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));}
  const state={cases:[],votes:{},stats:{},daily:{},dailyError:false,comments:{},likes:{},replyTo:null,voteNames:{},votePublic:{},posterData:'',posterCanSave:false,route:'hall',filter:'all',query:'',tab:'evidence',myTab:'votes',read:{},busy:false,loadError:'',images:[],moderation:null,toyAvatar:'',toyProfileReady:false,customNameChosen:false};
  function safeToyAvatar(value){if(typeof value!=='string'||!value.trim())return '';try{const u=new URL(value.startsWith('//')?'https:'+value:value,location.href);if(!/(^|\.)(hdslb\.com|bilibili\.com)$/i.test(u.hostname)||u.username||u.password||u.port||u.href.length>2048)return '';if(u.protocol==='http:')u.protocol='https:';return u.protocol==='https:'?u.href:'';}catch{return '';}}
  function publicAvatar(value){const url=safeToyAvatar(value);return url?'<img class="public-avatar" src="'+esc(url)+'" alt="" loading="lazy" referrerpolicy="no-referrer">':'';}
  function acceptToyProfile(profile){if(typeof profile?.nickname!=='string'||!profile.nickname.trim())throw new Error('未获得有效的B站昵称，请设置昵称或选择匿名。');S.setNickname(profile.nickname);state.toyAvatar=safeToyAvatar(profile.avatar||'');state.toyProfileReady=true;state.customNameChosen=false;document.querySelectorAll('[data-current-nickname]').forEach(el=>{el.textContent=S.nickname();});}
  function paintToyAvatars(){if(!state.toyAvatar)return;document.querySelectorAll('.profile-card .avatar').forEach(el=>{const img=document.createElement('img');img.src=state.toyAvatar;img.alt='';img.style.cssText='width:100%;height:100%;object-fit:cover;border-radius:50%';el.replaceChildren(img);});}
  let lastFocus,toastTimer,routeEpoch=0;
  function toast(text){const el=$('#toast');el.textContent=text;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),4200);}
  const total=id=>Object.values(state.stats[id]||{}).reduce((a,b)=>a+Number(b),0);
  function goto(path){if(location.hash==='#'+path)route();else location.hash=path;}
  function currentCase(){return state.cases.find(c=>c.id===state.route.split('/')[1]);}
  function badge(c){const colors={'信任崩塌':'orange','亲密边界':'blue','沟通误会':'sage','利益竞争':'purple'};return '<span class="tag '+(colors[c.category]||'gray')+'">'+esc(c.category)+'</span>';}
  function plainText(v){return String(v||'').replace(/\[\/?b\]|\[color=(?:red|blue|green|purple)\]|\[\/color\]/gi,'');}
  function formattedText(v){return esc(v).replace(/\[b\]([\s\S]*?)\[\/b\]/gi,'<strong>$1</strong>').replace(/\[color=(red|blue|green|purple)\]([\s\S]*?)\[\/color\]/gi,(_,color,body)=>'<span class="text-'+color.toLowerCase()+'">'+body+'</span>');}
  async function checkText(text,scene){const value=String(text||'').trim();if(!value)return;if(typeof window.toy?.checkInputSafety!=='function')throw new Error('暂时无法进行文字审核，请在B站登录后重试。');if(new TextEncoder().encode(value).length>16384)throw new Error('文字过长，请缩短后重试。');let r;try{r=await window.toy.checkInputSafety({text:value,scene});}catch(e){throw new Error(e?.code===307044?'文字审核太频繁，请稍后再试。':'暂时无法进行文字审核，请稍后再试。');}if(r?.status==='ok'&&r.passed===true)return;if(r?.status==='rejected')throw new Error('内容未通过文字审核，请修改后再试。');throw new Error('暂时无法进行文字审核，请稍后再试。');}
  function brand(){return '<button class="brand" data-action="go" data-route="hall" aria-label="友谊小法庭首页"><span class="brand-mark">'+icon('scale')+'</span><span><strong>友谊小法庭</strong><small>FRIENDSHIP COURT</small></span></button>';}
  function navButton(path,name,ico){const active=state.route===path||(path==='hall'&&state.route.startsWith('case/'));return '<button class="nav-btn '+(active?'active':'')+'" data-action="go" data-route="'+path+'">'+icon(ico)+'<span>'+name+'</span>'+(path==='mine'?'<span class="nav-count">'+Object.keys(state.votes).length+'</span>':'')+'</button>';}
  function shell(content){
    queueMicrotask(paintToyAvatars);
    const n=Object.keys(state.votes).length;
    $('#app').innerHTML='<div class="layout"><aside class="sidebar">'+brand()+'<div class="side-label">给友情，一次被倾听的机会</div><nav class="side-nav">'+navButton('hall','开庭大厅','home')+navButton('archive','情境档案','archive')+navButton('mine','我的陪审','user')+'</nav><div class="side-label">在这里，把话摊开</div><nav class="side-nav">'+navButton('submit','提交友情难题','plus')+navButton('guide','陪审员手册','book')+'</nav><div class="sidebar-bottom"><div class="side-note">'+icon('leaf')+'<br>和好、降级、告别，<br>每一种选择都值得被尊重。</div><div class="side-footer"><span>听见彼此</span><span>·</span><span>保持善意</span></div></div></aside><main class="main"><header class="topbar"><div class="breadcrumb">FRIENDSHIP COURT <span>/</span><b>'+esc(state.route.startsWith('case/')?'案件审阅':({hall:'开庭大厅',archive:'情境档案',mine:'我的陪审',submit:'提交难题',guide:'陪审员手册',admin:'开庭大厅'}[state.route]||'开庭大厅'))+'</b></div><div class="mobile-brand">'+brand()+'</div><div class="top-actions"><button class="mode-pill '+(S.online?'online':'')+'" data-action="mode">'+(S.online?'公开法庭':'本机体验')+'</button><button class="user-btn" data-action="account"><span class="avatar">'+(S.user()?'友':n?'陪':'访')+'</span><span>'+(S.user()?'我的账号':'来访陪审员')+'</span></button></div></header><div class="page-content">'+content+'</div></main></div><nav class="mobile-nav" aria-label="主导航">'+[['hall','大厅','home'],['archive','情境','archive'],['submit','投稿','plus'],['mine','我的','user']].map(([r,l,i])=>'<button data-action="go" data-route="'+r+'" class="'+((state.route===r||r==='hall'&&state.route.startsWith('case/'))?'active':'')+'">'+(r==='submit'?'<span class="nav-add">'+icon(i)+'</span>':icon(i))+'<span>'+l+'</span></button>').join('')+'</nav>';
  }
  function empty(title,text,button=''){return '<div class="empty-state">'+icon('leaf')+'<h3>'+esc(title)+'</h3><p>'+esc(text)+'</p>'+button+'</div>';}
  function caseCard(c){
    const author=c.source==='user'?'<span class="author-name">投稿：'+(c.author_name&&c.author_name!=='匿名投稿'?publicAvatar(c.author_avatar):'')+esc(c.author_name||'匿名投稿')+'</span>':'<span>节目情境</span>';
    return '<button class="case-card" data-action="case" data-id="'+esc(c.id)+'"><div class="case-card-top">'+badge(c)+'</div><h3>'+esc(c.title)+'</h3><p class="case-card-desc">'+esc(c.brief||c.subtitle||c.question)+'</p>'+(isSingleStory(c)?'':('<div class="case-parties">'+esc(c.a_name)+' <span>与</span> '+esc(c.b_name)+'</div>'))+'<div class="case-card-foot">'+author+'<b>'+(S.online&&!state.dailyError?'今日 '+(state.daily[c.id]||0)+' 人参与':total(c.id)?total(c.id)+' 人参与':'等待第一位陪审员')+' · 查看案件 '+icon('arrow')+'</b></div></button>';
  }
  function hall(archive=false){
    const heading=archive
      ?'<div class="page-heading"><h1>节目情境</h1><p>先听双方的故事，再说说你的想法。</p></div>'
      :'<section class="hero"><div class="hero-text"><h1>友谊小法庭</h1><p>把事情说清楚，听听大家怎么想。</p><div class="hero-actions"><button class="btn" data-action="quick">开始评审 '+icon('arrow')+'</button><button class="btn outline" data-action="go" data-route="submit">提交友情难题</button></div></div></section>';
    shell(heading+'<section><div class="section-heading"><div class="section-title"><h2>'+(archive?'节目情境':'正在讨论')+'</h2></div><button class="refresh-btn" data-action="refresh">'+icon('refresh')+' 刷新</button></div>'+(!S.online&&!archive?'<div class="notice">当前为本机体验，记录保存在此设备。</div>':'')+(state.loadError?'<div class="notice error">'+esc(state.loadError)+'</div>':'')+(state.dailyError?'<div class="notice">当日热度暂时无法读取，请稍后刷新。</div>':'')+'<div class="filter-row"><div class="filters" role="group" aria-label="案件分类">'+D.categories.filter(c=>!archive||c.id!=='user').map(c=>'<button class="filter '+(state.filter===c.id?'active':'')+'" data-action="filter" data-filter="'+c.id+'">'+c.label+'</button>').join('')+'</div><label class="search">'+icon('search')+'<input id="case-search" value="'+esc(state.query)+'" placeholder="搜索友情难题" aria-label="搜索案件"></label></div><div id="case-list" class="case-grid"></div></section>');renderList();
  }
  function filteredCases(){const archive=state.route==='archive',pins=['show-trust','show-boundary','show-words','show-competition'];return state.cases.filter(c=>(!archive||c.source==='show')&&(['published','local'].includes(c.status))&&(state.filter==='all'||(state.filter==='user'?c.source==='user':c.category===state.filter))&&(!state.query||[c.title,c.brief,c.a_name,c.b_name,c.category].some(x=>String(x||'').includes(state.query)))).sort((a,b)=>{const ai=pins.indexOf(a.id),bi=pins.indexOf(b.id);if(ai>=0||bi>=0)return ai<0?1:bi<0?-1:ai-bi;return (state.daily[b.id]||0)-(state.daily[a.id]||0)||String(b.created_at||'').localeCompare(String(a.created_at||''));});}
  function renderList(){const list=filteredCases();$('#case-list').innerHTML=list.length?list.map(caseCard).join(''):state.loadError?empty('暂时无法加载案件','请检查网络后点击上方刷新。'):empty('这里暂时还很安静','换个关键词，或写下你的第一份友情难题。');}
  function evidenceBlock(c,side){
    const images=(c.images||[]).map((img,i)=>({...img,index:i})).filter(x=>(x.side||'a')===side);
    return '<article class="statement '+(side==='b'?'b':'')+'"><div class="statement-head"><div><h3>'+esc(isSingleStory(c)?'详情描述':c[side+'_name']+'的陈述')+'</h3><p>'+(isSingleStory(c)?'投稿人的描述':side==='a'?'一方的说法':'另一方的说法')+'</p></div></div><div class="statement-body">'+(side==='a'&&isSingleStory(c)?formattedText(c[side+'_text']):esc(c[side+'_text']))+'</div>'+(c.evidence||[]).filter(e=>e.side===side).map(e=>'<div class="evidence"><h4>'+icon('file')+esc(e.title)+'</h4><p>'+esc(e.text)+'</p></div>').join('')+(images.length?'<div class="evidence-images">'+images.map(x=>'<button data-action="image" data-index="'+x.index+'" aria-label="查看证据图片"><img class="evidence-image" data-image="'+x.index+'" alt="上传的证据图片"></button>').join('')+'</div>':'')+'</article>';
  }
  function sourceNote(c){return '<div class="source-note">'+icon('info')+'<span>'+esc(c.source_note||'这是投稿人提供的单方叙述，请保留判断。')+'</span></div>';}
  function sceneMoment(c){return c.moment?'<div class="scene-moment"><span>'+icon('message')+' 梗概中的一幕</span><h3>'+esc(c.moment[0])+'</h3><p>'+esc(c.moment[1])+'</p></div>':'';}
  function ownsCase(c){return c?.source==='user'&&(!S.online?c.status==='local':!!S.user()?.id&&c.user_id===S.user().id);}
  function detail(){
    const c=currentCase();if(!c){shell('<div class="page-heading"><h1>没有找到这份案件</h1><p>它可能尚未公开，或已被移出公开法庭。</p></div><button class="btn" data-action="go" data-route="hall">回到大厅</button>');return;}
    const saved=S.saved().includes(c.id),choice=state.votes[c.id];
    const body=state.tab==='discussion'?discussion(c):state.tab==='analysis'?analysis(c):(isSingleStory(c)?evidenceBlock(c,'a')+sourceNote(c):evidenceBlock(c,'a')+evidenceBlock(c,'b')+sceneMoment(c)+sourceNote(c))+'<label class="check-read"><input type="checkbox" id="read-both" '+(state.read[c.id]||choice?'checked':'')+'>'+(isSingleStory(c)?'我已阅读详情描述':'我已阅读双方陈述')+'</label>';
    const author=c.source==='user'?'<p class="author-line">投稿：'+(c.author_name&&c.author_name!=='匿名投稿'?publicAvatar(c.author_avatar):'')+esc(c.author_name||'匿名投稿')+'</p>':'';
    const voting=['published','local'].includes(c.status)?'<div class="vote-dock"><p><span>'+esc(c.question||'你更理解哪一方？')+'</span><span>'+(choice?'已投票，可修改':'请选择你的立场')+'</span></p>'+identityChoice('vote_public',state.votePublic[c.id]!==false)+'<div class="vote-actions">'+[['unclear','暂难判断',''],['a','支持 '+c.a_name,'a'],['b','支持 '+c.b_name,'b']].map(([v,l,cl])=>'<button class="vote-btn '+cl+' '+(choice===v?'chosen':'')+'" data-action="vote" data-choice="'+v+'" '+(state.busy||!state.read[c.id]&&!choice?'disabled':'')+'>'+(choice===v?icon('check'):'')+esc(l)+'</button>').join('')+'</div></div>':'';
    shell('<div class="back-row"><button class="back-btn" data-action="go" data-route="hall">'+icon('back')+' 返回大厅</button><div class="back-actions">'+likeButton(c,'case',c.id)+(ownsCase(c)?'<button class="text-button delete-button" data-action="delete-case-prompt">删除帖子</button>':'')+'<button class="text-button share-button" data-action="share">分享图片</button><button class="icon-btn '+(saved?'saved':'')+'" data-action="save" aria-label="'+(saved?'取消收藏':'收藏案件')+'">'+icon('bookmark')+'</button></div></div><header class="detail-head">'+badge(c)+' <span class="tag gray">'+(c.source==='show'?'节目情境':'用户投稿')+'</span>'+(c.status==='pending'?' <span class="pending">发布未完成 · 仅本人可见</span>':'')+'<h1>'+esc(c.title)+'</h1>'+author+'<div class="detail-meta">'+(isSingleStory(c)?'':('<span>'+esc(c.a_name)+' 与 '+esc(c.b_name)+'</span>'))+'<span>'+esc(c.years||'友情难题')+'</span></div></header><div class="detail-layout"><div class="detail-main"><div class="tabs" role="tablist" aria-label="案件内容">'+[['evidence',isSingleStory(c)?'详情描述':'双方陈述'],['discussion','陪审讨论'],['analysis','梳理争议']].map(([id,l])=>'<button class="tab '+(state.tab===id?'active':'')+'" data-action="tab" data-tab="'+id+'" role="tab" aria-selected="'+(state.tab===id)+'">'+l+'</button>').join('')+'</div><div id="detail-body">'+body+'</div></div><aside class="right-panel"><h3>事情经过</h3><ol class="timeline">'+(c.timeline||(isSingleStory(c)?[['事情的起点','阅读投稿人对事情经过的描述。'],['争议出现','区分已发生的事、转述和个人感受。'],['接下来','陪审团给出意见，选择仍属于当事人。']]:[['事情的起点','阅读双方对同一件事的不同描述。'],['争议出现','区分已经发生的事、转述和各自的感受。'],['接下来','陪审团给出意见，选择仍属于当事人。']])).map(([t,p])=>'<li><h4>'+esc(t)+'</h4><p>'+esc(p)+'</p></li>').join('')+'</ol></aside></div>'+voting);
    loadImages(c);
  }
  function identityChoice(name,checked=false){
    const display=name==='vote_public'&&S.nickname()==='匿名陪审员'?'投票时获取B站昵称':S.nickname();
    return '<div class="identity-choice"><label><input type="checkbox" '+(name==='vote_public'?'id="vote-public"':'name="'+name+'"')+' '+(checked?'checked':'')+'> 显示昵称和头像（不选则匿名）：<strong data-current-nickname>'+esc(display)+'</strong>'+'</label><button type="button" class="text-button" data-action="account">设置昵称</button></div>';
  }
  function voteNamesMarkup(c){
    const names=state.voteNames[c.id];
    if(names===undefined)return '<p class="name-list-note">正在读取公开昵称…</p>';
    if(typeof names==='string')return '<p class="name-list-note">公开昵称暂时无法读取。</p>';
    if(!names.length)return '';
    return '<div class="vote-names"><h4>公开昵称的陪审员</h4><div>'+names.map(x=>'<span>'+(x.nickname==='匿名陪审员'?'':publicAvatar(x.avatar_url))+esc(x.nickname)+' · '+esc(x.choice==='unclear'?'暂难判断':'支持 '+(x.choice==='a'?c.a_name:c.b_name))+'</span>').join('')+'</div></div>';
  }
  function likeButton(c,kind,id){
    const summary=state.likes[c.id], data=kind==='case'?summary&&{count:summary.case_count,mine:summary.case_mine}:summary?.comments?.[id]||{count:0,mine:false};
    if(!summary||typeof summary==='string')return '<span class="social-unavailable">'+(typeof summary==='string'?'点赞暂不可用':'正在读取点赞…')+'</span>';
    return '<button class="social-like '+(data.mine?'active':'')+'" data-action="social-like" data-kind="'+kind+'" data-id="'+esc(id)+'" aria-pressed="'+(data.mine?'true':'false')+'">'+icon('heart')+' '+(data.mine?'已赞':'赞')+' '+Number(data.count||0)+'</button>';
  }
  function discussion(c){
    const s=state.stats[c.id]||{a:0,b:0,unclear:0},t=total(c.id),comments=state.comments[c.id];
    const commentMarkup=(x,reply=false)=>'<article class="comment '+(reply?'comment-reply':'')+'">'+(x.nickname==='匿名陪审员'?'':publicAvatar(x.avatar_url))+'<div class="comment-content"><div class="comment-title"><b>'+esc(x.nickname)+'</b><small>'+dateLabel(x.created_at)+'</small>'+(x.status==='pending'?'<span class="pending">发布未完成</span>':'')+(x.mine?'<button class="text-button delete-button" data-action="delete-comment-prompt" data-id="'+esc(x.id)+'">删除</button>':'')+'</div><p>'+esc(x.body)+'</p><div class="comment-actions">'+likeButton(c,'comment',x.id)+'<button class="text-button" data-action="reply" data-id="'+esc(reply?x.parent_id:x.id)+'">回复</button></div></div></article>';
    let list='';
    if(comments===undefined)list='<div class="empty-state">正在读取观点…</div>';
    else if(typeof comments==='string')list='<div class="notice error">'+esc(comments)+'</div>';
    else if(!comments.length)list=empty('还没有观点','说说你的想法吧。');
    else {const roots=comments.filter(x=>!x.parent_id),ids=new Set(roots.map(x=>x.id));list=roots.map(x=>commentMarkup(x)+comments.filter(y=>y.parent_id===x.id).reverse().map(y=>commentMarkup(y,true)).join('')).join('')+comments.filter(x=>x.parent_id&&!ids.has(x.parent_id)).map(x=>commentMarkup(x,true)).join('');}
    const reply=state.replyTo&&state.replyTo.caseId===c.id?state.replyTo:null;
    return '<div class="result-card"><h3>陪审团的选择</h3><p class="caption">'+t+' 人参与</p>'+[['a',c.a_name],['b',c.b_name],['unclear','暂难判断']].map(([v,l])=>'<div class="result-row '+v+'"><span>'+esc(l)+'</span><div class="result-track"><div class="result-fill" style="width:'+(t?Math.round(s[v]/t*100):0)+'%"></div></div><span>'+(t?Math.round(s[v]/t*100):0)+'%</span></div>').join('')+voteNamesMarkup(c)+'</div><div class="section-heading"><div class="section-title"><h2>陪审讨论</h2></div><button class="refresh-btn" data-action="comments-refresh">'+icon('refresh')+' 刷新</button></div>'+(['published','local'].includes(c.status)?'<form class="comment-form" id="comment-form">'+(reply?'<div class="reply-target">回复 '+esc(reply.nickname)+' <button type="button" class="text-button" data-action="cancel-reply">取消</button></div>':'')+'<textarea name="body" maxlength="1000" minlength="2" required placeholder="'+(reply?'写下你的回复…':'写下你的看法…')+'" aria-label="你的陪审观点"></textarea>'+identityChoice('show_name')+'<div class="comment-form-footer"><span>评论提交后公开</span><button class="btn" type="submit" '+(state.busy?'disabled':'')+'>'+(reply?'发表回复':'提交观点')+'</button></div></form>':'')+list;
  }
  function analysis(c){
    const a=c.analysis||(isSingleStory(c)?{core:'这是投稿人提供的单方描述。请区分已经发生的事和个人感受，对尚未了解的部分保留判断。',a:'留意投稿人描述的经历和感受。',b:'朋友尚未独立回应，避免替对方推断动机。',questions:['哪些是亲历的事实，哪些是猜测？','双方有没有机会说清各自的想法？','怎样沟通能让彼此更舒服？'],paths:['可以先从具体事件谈起。','关系如何继续，由当事人决定。']}:{core:'这是投稿人提供的双方版本。先区分具体事件、各自的解释和感受，再讨论期待是否一致。信息不足时，可以保留判断。',a:'在A方陈述中，留意TA描述的具体行为与感受；不要将猜测直接当作事实。',b:'B方内容可能是投稿人转述。若对方尚未回应，先承认信息缺口，给真实表达留出空间。',questions:['哪些信息是亲眼见到的，哪些是推测或转述？','双方是否明确说过各自的需求和边界？','有什么做法能减少下一次类似的误会？'],paths:['先问一个具体问题，不把所有旧账放在一起谈。','可以尝试修复，也可以重新定义亲密程度。']});
    return '<p class="analysis-intro">'+icon('leaf')+' '+(c.source==='show'?'预置情境梳理，依据创作者提供的节目梗概。':'通用讨论提纲，结合投稿内容阅读。')+'此处未调用 AI，也不推断未提供的事实。</p><div class="analysis-core"><h3>'+icon('scale')+' 争议真正卡在哪里？</h3><p>'+esc(a.core)+'</p></div><div class="needs"><div class="need"><h4>'+esc(c.a_name)+' · 可能在意</h4><p>'+esc(a.a)+'</p></div><div class="need b"><h4>'+esc(c.b_name)+' · 可能在意</h4><p>'+esc(a.b)+'</p></div></div><div class="analysis-list"><h3>不妨先问这三个问题</h3><ol>'+a.questions.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div><div class="analysis-list"><h3>给关系留出的选择</h3><ol>'+a.paths.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div><div class="quote-block">不承诺和解，只提供一次<br><strong>“把话摊开”的机会。</strong></div>';
  }
  async function loadImages(c){for(let i=0;i<(c.images||[]).length;i++){const el=$('[data-image="'+i+'"]');if(!el)continue;try{const url=await S.imageUrl(c.images[i]);if(currentCase()?.id===c.id&&el.isConnected&&url){el.src=url;el.dataset.url=url;}}catch{if(el.isConnected)el.alt='证据图片暂时无法加载，请稍后重试';}}}
  function field(name,label,placeholder='',type='text',max=80,required=true,value=''){return '<label class="field"><span>'+label+'</span><input type="'+type+'" name="'+name+'" placeholder="'+placeholder+'" maxlength="'+max+'" value="'+esc(value)+'" '+(required?'required':'')+'></label>';}
  function submitPage(){
    const d=S.draft()||{};state.images=[];
    shell('<div class="submit-wrap"><div class="page-heading"><h1>提交友情难题</h1><p>请使用化名，保护彼此的隐私。</p></div><div class="notice">'+(S.online?'投稿成功后立即公开。':'当前为本机体验，投稿仅保存在此设备。')+'</div><form id="case-form"><section class="form-section"><h2>说说发生了什么</h2>'+field('title','标题','例如：朋友把我的秘密告诉了别人','text',60,true,d.title||'')+'<label class="field"><span>难题类型</span><select name="category">'+D.categories.filter(x=>!['all','user'].includes(x.id)).map(x=>'<option '+(d.category===x.id?'selected':'')+'>'+x.id+'</option>').join('')+'</select></label><label class="field"><span>详情描述</span><span class="text-toolbar"><button type="button" data-action="text-format" data-format="b"><b>加粗</b></button><button type="button" data-action="text-format" data-format="red" class="text-red">红色</button><button type="button" data-action="text-format" data-format="blue" class="text-blue">蓝色</button><button type="button" data-action="text-format" data-format="green" class="text-green">绿色</button><button type="button" data-action="text-format" data-format="purple" class="text-purple">紫色</button></span><textarea name="description" minlength="10" maxlength="2000" required placeholder="发生了什么？说说你的经历和感受。">'+esc(d.description||d.a_text||'')+'</textarea><span class="format-hint">选中文字后点击按钮，可在下方预览效果。</span><span class="format-preview" id="format-preview">'+formattedText(d.description||d.a_text||'')+'</span></label></section><section class="form-section"><h2>添加图片（选填）</h2><label class="upload-zone">'+icon('upload')+'添加已打码的图片<small>最多3张，单张不超过10MB</small><input type="file" id="evidence-files" accept="image/jpeg,image/png,image/webp" multiple hidden></label><div id="upload-preview" class="upload-preview"></div></section>'+identityChoice('show_name',d.show_name==='on')+'<label class="consent"><input name="consent" type="checkbox" required>我已使用化名并遮盖他人隐私。</label><div class="submit-footer"><button type="button" class="btn outline" data-action="draft">保存草稿</button><button type="submit" class="btn orange">'+(S.online?'发布帖子':'保存案件')+'</button></div></form></div>');
  }
  function mine(){
    const n=Object.keys(state.votes).length,rank=n>=8?'共情观察员':n>=3?'正式陪审员':n?'见习陪审员':'来访陪审员';
    const list=state.cases.filter(c=>state.myTab==='votes'?state.votes[c.id]:state.myTab==='saved'?S.saved().includes(c.id):c.source==='user'&&(!S.online||c.user_id===S.user()?.id));
    shell('<div class="page-heading"><div class="eyebrow">YOUR FRIENDSHIP JOURNEY</div><h1>每次倾听，都有一点成长。</h1></div><div class="profile-card"><span class="avatar">友</span><div><h2>'+esc(S.nickname())+'</h2><p>'+rank+' · '+(n>=8?'继续保持好奇与善意':n>=3?'再参与 '+(8-n)+' 案，成为共情观察员':'参与 '+Math.max(0,3-n)+' 案，成为正式陪审员')+'</p></div><div class="profile-score"><strong>'+n+'</strong>已参与的案件</div></div><div class="tabs">'+[['votes','我的陪审'],['submitted','我的投稿'],['saved','收藏案件']].map(([id,l])=>'<button class="tab '+(state.myTab===id?'active':'')+'" data-action="my-tab" data-tab="'+id+'">'+l+'</button>').join('')+'</div>'+(!S.online?'<div class="notice">本机记录 · 收藏和陪审进度保存在此设备，清除浏览器数据后会丢失。</div>':'')+(list.length?list.map(c=>'<button class="history-row" data-action="case" data-id="'+esc(c.id)+'"><div><h3>'+esc(c.title)+'</h3><p>'+esc(state.myTab==='votes'?'我的立场：'+(state.votes[c.id]==='unclear'?'暂难判断':'支持 '+c[state.votes[c.id]+'_name']):state.myTab==='submitted'?(c.status==='pending'?'发布未完成 · 仅本人可见':c.status==='rejected'?'未公开':c.status==='local'?'仅本设备可见':'已公开'):'已收藏 · '+c.category)+'</p></div>'+icon('chevron')+'</button>').join(''):empty(state.myTab==='votes'?'陪审记录还空着':state.myTab==='submitted'?'你还没有提交难题':'还没有收藏的案件','慢慢来，每一次倾听都值得被记录。','<button class="btn light" data-action="go" data-route="'+(state.myTab==='submitted'?'submit':'hall')+'">'+(state.myTab==='submitted'?'写下友情难题':'去看看案件')+'</button>')));
  }
  function guide(){shell('<div class="page-heading"><div class="eyebrow">THE KIND JUROR’S HANDBOOK</div><h1>先听懂，再评理。</h1><p>这里讨论友情的分歧，陪审团提供更多视角，选择始终属于当事人。</p></div><div class="guide-grid">'+[['01','听见两个版本','先阅读双方陈述和证据，再表达立场。没有另一方回应时，记得这只是单方描述。'],['02','把感受与事实分开','“我受伤了”值得认真对待；“TA一定是故意的”需要更多信息。无法确定时可以选择“暂难判断”。'],['03','讨论行为，尊重个人','尽量说“这个做法让我觉得……”，减少人格评价。不要公布真实姓名、电话、住址或未打码的私人聊天。'],['04','允许不同的结局','和好、降级、暂时疏远、告别，都可能是当事人的选择。票数提供参考，不能替他们决定关系。']].map(([n,t,p])=>'<article class="guide-card"><b>'+n+'</b><h3>'+t+'</h3><p>'+p+'</p></article>').join('')+'</div><div class="quote-block">有人和好，有人告别。<br>重要的是，<strong>终于有机会把话说出来。</strong></div><button class="btn" data-action="go" data-route="hall">带着善意入席 '+icon('arrow')+'</button>');}
  function dateLabel(s){try{return new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(s));}catch{return '刚刚';}}
  function render(){if(state.route.startsWith('case/'))detail();else if(state.route==='archive')hall(true);else if(state.route==='mine')mine();else if(state.route==='submit')submitPage();else if(state.route==='guide')guide();else hall();}
  async function refresh(){
    const [cases,votes]=await Promise.all([S.listCases(),S.myVotes()]);
    if(typeof S.dailyParticipants==='function'){try{state.daily=await S.dailyParticipants();state.dailyError=false;}catch{state.daily={};state.dailyError=true;}}
    state.cases=S.online?cases.map(c=>({...D.cases.find(x=>x.id===c.id),...c})):D.cases.concat(cases);
    state.votes=votes;state.stats=await S.stats(state.cases.map(c=>c.id));state.loadError='';
  }
  async function loadLikes(c){if(!c||typeof S.likes!=='function')return;try{state.likes[c.id]=await S.likes(c.id);}catch{state.likes[c.id]='暂不可用';}if(currentCase()?.id===c.id)detail();}
  async function loadComments(){const c=currentCase();if(!c)return;const [comments,names]=await Promise.allSettled([S.comments(c.id),S.voteNames(c.id)]);state.comments[c.id]=comments.status==='fulfilled'?comments.value:comments.reason.message;state.voteNames[c.id]=names.status==='fulfilled'?names.value:'暂不可用';if(currentCase()?.id===c.id&&state.tab==='discussion')detail();}
  function modal(title,body){lastFocus=document.activeElement;$('#modal-root').innerHTML='<div class="modal-overlay"><section class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div class="modal-head"><h2 id="modal-title">'+esc(title)+'</h2><button class="modal-close" data-action="close" aria-label="关闭">×</button></div>'+body+'</section></div>';document.body.style.overflow='hidden';$('.modal input, .modal button')?.focus();}
  function closeModal(){$('#modal-root').innerHTML='';document.body.style.overflow='';lastFocus?.isConnected&&lastFocus.focus();}
  function toyProfileChoice(){return '<div class="divider"></div><button class="btn light block" data-action="toy-profile">使用 B站昵称和头像</button><p class="small-text">需在 B站 Toy 中授权。选择公开时，昵称和头像可随投稿、投票或评论展示；匿名时不会展示。</p>';}
  function account(){
    if(!S.online){modal('给自己一个陪审昵称','<p>这是当前设备上的本机身份。本机体验的记录仅保存在当前设备。</p><form id="nickname-form">'+field('nickname','陪审昵称','例如：认真听你说','text',16,true,S.nickname())+'<button class="btn block" type="submit">保存昵称</button></form>'+toyProfileChoice()+'<div class="divider"></div><button class="btn outline block" data-action="reset-confirm">重置本机体验记录</button>');return;}
    if(S.user()&&!S.user().is_anonymous){modal('你已入席','<p>当前账号：'+esc(S.user().email||'已验证账号')+'。退出后无法在游戏内重新登录该账号。</p><form id="nickname-form">'+field('nickname','公开显示的化名','例如：认真听你说','text',16,true,S.nickname())+'<button class="btn block" type="submit">保存昵称</button></form>'+toyProfileChoice()+'<div class="divider"></div><button class="btn outline block" data-action="logout">'+icon('logout')+' 退出登录</button>');return;}
    modal('你的陪审身份','<p>无需邮箱，可以直接投稿、投票和评论。访客记录保存在当前设备，清除浏览器数据或换设备后可能无法找回。</p><form id="nickname-form">'+field('nickname','公开显示的化名','例如：认真听你说','text',16,true,S.nickname())+'<button class="btn block" type="submit">保存昵称</button></form>'+toyProfileChoice());
  }
  function getFormCase(form){const f=Object.fromEntries(new FormData(form));return f;}
  const oneSidedNotice='对方尚未提供独立回应，内容仅代表投稿人叙述。';
  function isSingleStory(c){return c.source==='user'&&c.b_text===oneSidedNotice;}
  function normalizeCase(f){
    const title=(f.title||'').trim(),description=(f.description||'').trim();
    if(!title||plainText(description).trim().length<10||description.length>2000)throw new Error('请填写标题和至少10字的详情描述。');
    return {title,category:f.category,a_name:'投稿人',b_name:'朋友',a_text:description,b_text:oneSidedNotice,question:'你更理解哪一方？',years:'',brief:plainText(description).slice(0,200),scene:'友情陪审席',color:'sage',author_name:f.show_name==='on'?S.nickname():'匿名投稿',author_avatar:f.show_name==='on'&&state.toyProfileReady?state.toyAvatar:'',evidence:[]};
  }
  async function imageFiles(files){
    if(state.images.length+files.length>3)throw new Error('最多添加3张证据图片。');
    const result=[];
    for(const file of files){
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw new Error('只支持 JPG、PNG 和 WebP 图片。');
      if(file.size>10*1024*1024)throw new Error('单张图片不能超过10MB。');
      const url=URL.createObjectURL(file);
      try {const img=new Image();await new Promise((yes,no)=>{img.onload=yes;img.onerror=()=>no(new Error('图片无法读取，请换一张。'));img.src=url;});const scale=Math.min(1,1200/Math.max(img.width,img.height));const canvas=document.createElement('canvas');canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);result.push({data:canvas.toDataURL('image/jpeg',.75),side:'a'});}finally{URL.revokeObjectURL(url);}
    }
    state.images.push(...result);renderUploads();
  }
  function renderUploads(){if($('#upload-preview'))$('#upload-preview').innerHTML=state.images.map((img,i)=>'<div class="upload-item"><img src="'+img.data+'" alt="图片预览"><button type="button" data-action="remove-image" data-index="'+i+'" aria-label="移除第'+(i+1)+'张证据">×</button></div>').join('');}
  async function vote(choice){
    const c=currentCase();if(!c||state.busy)return;
    if(!state.read[c.id]&&!state.votes[c.id])return toast('请先读完案件内容，并勾选阅读确认。');
    const showName=state.votePublic[c.id]!==false;
    let profileRequest=null;
    const localPreview=location.protocol==='file:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
    if(showName&&!localPreview&&!state.toyProfileReady&&!state.customNameChosen&&typeof window.toy?.getUserProfile==='function'){
      try{profileRequest=window.toy.getUserProfile();}catch{return toast('未能获取昵称，请设置昵称或选择匿名投票。');}
    }else if(showName&&S.nickname()==='匿名陪审员')return toast('请先设置昵称，或选择匿名投票。');
    state.busy=true;detail();
    try{if(profileRequest){let profile;try{profile=await profileRequest;}catch{throw new Error('未能获取昵称，请设置昵称或选择匿名投票。');}acceptToyProfile(profile);}
      if(showName)await checkText(S.nickname(),'nickname');
      const result=await S.vote(c.id,choice,showName?S.nickname():'',showName&&state.toyProfileReady?state.toyAvatar:'');state.votes[c.id]=choice;state.stats=await S.stats(state.cases.map(x=>x.id));state.tab='discussion';await loadComments();toast(result?.notice||(S.online?'投票已提交。':'已记录本机意见。'));}
    catch(e){toast(e.message);}finally{state.busy=false;if(currentCase()?.id===c.id)detail();}
  }
  function shareModal(){
    const c=currentCase();if(!c||c.status!=='published')return toast('案件公开后才能分享。');
    const voted=!!state.votes[c.id];
    modal('生成分享图','<form id="share-form"><label class="field"><span>分享内容</span><select name="kind"><option value="case">案件内容</option><option value="vote" '+(!voted?'disabled':'')+'>我的投票'+(!voted?'（请先投票）':'')+'</option><option value="thought">我的看法</option></select></label><label class="field"><span>想说的话（分享看法时填写）</span><textarea name="thought" maxlength="180" placeholder="写下你的想法…"></textarea></label><button class="btn block" type="submit">生成图片</button></form>');
  }
  async function makePoster(form){
    const c=currentCase();if(!c||c.status!=='published')throw new Error('案件公开后才能分享。');
    const kind=['case','vote','thought'].includes(form.kind)?form.kind:'case';
    const thought=String(form.thought||'').trim();
    if(kind==='thought'&&!thought)throw new Error('请先写下你想分享的看法。');
    const choice=state.votes[c.id];
    if(kind==='vote'&&!choice)throw new Error('请先投票，再分享你的选择。');
    const choiceText=choice==='unclear'?'暂难判断':choice?'支持 '+c[choice+'_name']:'';
    if(!window.CourtShare)throw new Error('分享功能暂不可用，请稍后重试。');
    const png=await window.CourtShare.create({caseId:c.id,title:c.title,brief:c.brief||c.question,aName:c.a_name,aText:isSingleStory(c)?plainText(c.a_text):c.a_text,bName:c.b_name,bText:c.b_text,singleStory:isSingleStory(c),kind,thought,choice:choiceText});
    state.posterData=png;state.posterCanSave=false;
    try{if(typeof window.toy?.isSupport==='function')state.posterCanSave=await window.toy.isSupport('saveImageToAlbum');}catch{}
    modal('分享图已生成','<img class="share-preview" src="'+esc(png)+'" alt="包含案件二维码的分享图"><button class="btn block" data-action="save-poster">保存图片</button>');
  }
  async function savePoster(){
    if(!state.posterData)throw new Error('请先生成分享图。');
    if(state.posterCanSave&&typeof window.toy?.saveImageToAlbum==='function'){
      if(state.posterData.length>5242880)throw new Error('图片太大，请减少文字后重试。');
      await window.toy.saveImageToAlbum({base64Data:state.posterData,hintMsg:'保存分享图'});toast('图片已保存到相册。');
    }else{
      const link=document.createElement('a');link.href=state.posterData;link.download='友谊小法庭-分享.png';document.body.appendChild(link);link.click();link.remove();toast('已开始保存图片。');
    }
  }
  document.addEventListener('click',async e=>{
    const el=e.target.closest('[data-action]');if(!el)return;const act=el.dataset.action;
    try{
      if(act==='go'){goto(el.dataset.route);}
      else if(act==='case'){state.tab='evidence';goto('case/'+el.dataset.id);}
      else if(act==='filter'){state.filter=el.dataset.filter;const y=scrollY;hall(state.route==='archive');window.scrollTo(0,y);}
      else if(act==='quick'){const c=state.cases.find(x=>x.source==='show'&&!state.votes[x.id])||state.cases[0];c?(state.tab='evidence',goto('case/'+c.id)):toast('暂时没有可审阅的案件。');}
      else if(act==='tab'){state.tab=el.dataset.tab;detail();if(state.tab==='discussion')await loadComments();}
      else if(act==='my-tab'){state.myTab=el.dataset.tab;mine();}
      else if(act==='save'){toast(S.toggleSave(currentCase().id)?'案件已收藏，随时回来再想一想。':'已取消收藏。');detail();}
      else if(act==='vote')await vote(el.dataset.choice);
      else if(act==='delete-case-prompt'){
        const c=currentCase();if(!ownsCase(c))throw new Error('只能删除自己的帖子。');
        modal('删除这篇帖子？','<p>删除后无法恢复，帖子下的评论和投票也会一并删除。</p><button class="btn orange block" data-action="delete-case-confirm">确认删除</button><button class="btn light block" data-action="close">取消</button>');
      }
      else if(act==='delete-case-confirm'){
        const c=currentCase();if(!ownsCase(c))throw new Error('只能删除自己的帖子。');el.disabled=true;
        const result=await S.deleteCase(c);state.cases=state.cases.filter(x=>x.id!==c.id);delete state.votes[c.id];delete state.stats[c.id];delete state.comments[c.id];closeModal();goto('hall');render();toast(result?.notice||'帖子已删除。');
      }
      else if(act==='delete-comment-prompt'){
        const c=currentCase(),comment=(state.comments[c?.id]||[]).find(x=>x.id===el.dataset.id&&x.mine);if(!comment)throw new Error('只能删除自己的评论。');
        modal('删除这条评论？','<p>删除后无法恢复，回复这条评论的内容也会一并删除。</p><button class="btn orange block" data-action="delete-comment-confirm" data-id="'+esc(comment.id)+'">确认删除</button><button class="btn light block" data-action="close">取消</button>');
      }
      else if(act==='delete-comment-confirm'){
        const c=currentCase(),comment=(state.comments[c?.id]||[]).find(x=>x.id===el.dataset.id&&x.mine);if(!comment)throw new Error('只能删除自己的评论。');el.disabled=true;
        await S.deleteComment(comment.id,c.id);state.comments[c.id]=state.comments[c.id].filter(x=>x.id!==comment.id&&x.parent_id!==comment.id);if(state.replyTo?.id===comment.id)state.replyTo=null;closeModal();detail();toast('评论已删除。');
      }
      else if(act==='share')shareModal();
      else if(act==='save-poster'){el.disabled=true;try{await savePoster();}finally{el.disabled=false;}}
      else if(act==='comments-refresh'){await Promise.all([loadComments(),loadLikes(currentCase())]);}
      else if(act==='reply'){const c=currentCase(),items=state.comments[c?.id],target=Array.isArray(items)&&items.find(x=>x.id===el.dataset.id&&!x.parent_id);if(!target)throw new Error('原评论暂时无法回复。');state.replyTo={caseId:c.id,id:target.id,nickname:target.nickname};detail();document.querySelector('.comment-form textarea')?.focus();}
      else if(act==='cancel-reply'){state.replyTo=null;detail();}
      else if(act==='social-like'){const c=currentCase(),summary=state.likes[c?.id],kind=el.dataset.kind,id=el.dataset.id;if(!c||!summary||typeof summary==='string')throw new Error('点赞信息暂时无法读取。');const mine=kind==='case'?summary.case_mine:!!summary.comments[id]?.mine;el.disabled=true;await S.setLike(kind,id,!mine);await loadLikes(c);}
      else if(act==='refresh'){el.disabled=true;await refresh();render();toast('案件和票型已刷新。');}
      else if(act==='mode')modal(S.online?'公开法庭':'本机体验','<p>'+(S.online?'投稿、投票和评论保存到云端，提交成功后公开。':'当前可以体验完整的陪审流程。你的投稿、投票和评论仅存在本设备，其他用户无法看到；没有虚构在线人数和票数。')+'</p><button class="btn light block" data-action="close">知道了</button>');
      else if(act==='account')account();
      else if(act==='toy-profile'){
        if(typeof window.toy?.getUserProfile!=='function')throw new Error('B站资料功能暂不可用，请在B站打开游戏后重试。');
        el.disabled=true;
        let profile;try{profile=await window.toy.getUserProfile();}catch{throw new Error('未能获取B站资料，请确认已登录并同意授权后重试。');}
        acceptToyProfile(profile);closeModal();if(state.route==='submit'){paintToyAvatars();}else render();
        toast('已获取B站资料，选择显示时会一同公开。');
      }
      else if(act==='close')closeModal();
      else if(act==='reset-confirm')modal('重置本机记录？','<p>这会清空当前设备的个人投稿、图片、投票、评论、收藏与草稿，无法恢复。四个节目情境会保留。</p><button class="btn orange block" data-action="reset-local">确认清空本机体验记录</button><button class="btn light block" data-action="close">保留记录</button>');
      else if(act==='reset-local'){S.resetLocal();state.comments={};state.read={};closeModal();await refresh();goto('hall');render();toast('本机体验记录已重置。');}
      else if(act==='text-format'){const input=$('#case-form textarea[name=description]');if(!input)return;const start=input.selectionStart,end=input.selectionEnd,format=el.dataset.format;if(start===end){toast('请先选中要设置样式的文字。');return;}const open=format==='b'?'[b]':'[color='+format+']',close=format==='b'?'[/b]':'[/color]';input.setRangeText(open+input.value.slice(start,end)+close,start,end,'select');input.focus();const preview=$('#format-preview');if(preview)preview.innerHTML=formattedText(input.value);}
      else if(act==='draft'){S.saveDraft(getFormCase($('#case-form')));toast('文字草稿已保存在本设备。');}
      else if(act==='remove-image'){state.images.splice(Number(el.dataset.index),1);renderUploads();}
      else if(act==='image'){const img=$('[data-image="'+el.dataset.index+'"]');if(!img?.dataset.url)return toast('图片仍在读取，或当前无法访问。');modal('证据图片','<img src="'+esc(img.dataset.url)+'" alt="完整证据图片">');$('.modal').classList.add('image-modal');}
      else if(act==='logout'){el.disabled=true;await S.logout();state.toyAvatar='';state.toyProfileReady=false;state.customNameChosen=false;closeModal();await refresh();render();toast('已退出登录。');}
    }catch(err){el.disabled=false;toast(err.message);}
  });
  document.addEventListener('pointerdown',e=>{if(e.target.closest?.('[data-action="text-format"]'))e.preventDefault();});
  document.addEventListener('input',e=>{if(e.target.id==='case-search'){state.query=e.target.value;renderList();}if(e.target.name==='description'&&$('#format-preview'))$('#format-preview').innerHTML=formattedText(e.target.value);});
  document.addEventListener('error',e=>{if(e.target?.classList?.contains('public-avatar'))e.target.hidden=true;},true);
  document.addEventListener('change',async e=>{if(e.target.id==='read-both'){state.read[currentCase().id]=e.target.checked;document.querySelectorAll('.vote-btn').forEach(x=>x.disabled=!e.target.checked&&!state.votes[currentCase().id]);}if(e.target.id==='vote-public'&&currentCase())state.votePublic[currentCase().id]=e.target.checked;if(e.target.id==='evidence-files'){try{await imageFiles([...e.target.files]);}catch(err){toast(err.message);}e.target.value='';}});
  document.addEventListener('submit',async e=>{
    const form=e.target;if(!['case-form','comment-form','nickname-form','share-form'].includes(form.id))return;e.preventDefault();
    const submit=form.querySelector('[type="submit"]');if(submit.disabled)return;submit.disabled=true;const label=submit.innerHTML;submit.textContent='正在处理…';
    try{
      const f=Object.fromEntries(new FormData(form));
      const localPreview=location.protocol==='file:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
      if(['case-form','comment-form'].includes(form.id)&&f.show_name==='on'&&!localPreview&&!state.toyProfileReady&&!state.customNameChosen&&typeof window.toy?.getUserProfile==='function'){
        let request;try{request=window.toy.getUserProfile();}catch{throw new Error('未能获取B站资料，请设置昵称或选择匿名。');}
        let profile;try{profile=await request;}catch{throw new Error('未能获取B站资料，请设置昵称或选择匿名。');}
        acceptToyProfile(profile);
      }
      if(form.id==='case-form'){
        if(f.show_name==='on'&&S.nickname()==='匿名陪审员')throw new Error('请先设置昵称，或选择匿名投稿。');
        const c=normalizeCase(f);await checkText(c.title+'\n'+plainText(c.a_text),'case');if(f.show_name==='on')await checkText(c.author_name,'nickname');const row=await S.submitCase(c,state.images);await refresh();state.tab='evidence';goto('case/'+row.id);toast(S.online?'投稿已公开。':'案件已保存在本设备，开始听听双方的故事。');
      }else if(form.id==='comment-form'){
        if(f.show_name==='on'&&S.nickname()==='匿名陪审员')throw new Error('请先设置昵称，或选择匿名评论。');
        const c=currentCase();await checkText(f.body,'comment');if(f.show_name==='on')await checkText(S.nickname(),'nickname');await S.addComment(c.id,f.body,f.show_name==='on'?S.nickname():'匿名陪审员',state.votes[c.id],f.show_name==='on'&&state.toyProfileReady?state.toyAvatar:'',state.replyTo?.caseId===c.id?state.replyTo.id:null);state.replyTo=null;await Promise.all([loadComments(),loadLikes(c)]);toast(S.online?'观点已公开。':'观点已保存在本设备。');
      }else if(form.id==='share-form'){if((f.thought||'').trim())await checkText(f.thought,'share');await makePoster(f);
      }else if(form.id==='nickname-form'){await checkText(String(f.nickname||'').trim().slice(0,16),'nickname');S.setNickname(f.nickname);state.customNameChosen=true;document.querySelectorAll('[data-current-nickname]').forEach(el=>{el.textContent=S.nickname();});closeModal();if(state.route==='mine')mine();toast('陪审昵称已更新。');}
    }catch(err){toast(err.message);}finally{if(submit.isConnected){submit.disabled=false;submit.innerHTML=label;}}
  });
  document.addEventListener('keydown',e=>{if(!$('.modal'))return;if(e.key==='Escape')closeModal();else if(e.key==='Tab'){const items=[...$('.modal').querySelectorAll('button,input,textarea,select,a[href]')].filter(x=>!x.disabled&&x.type!=='hidden');if(!items.length)return;if(e.shiftKey&&document.activeElement===items[0]){e.preventDefault();items.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===items.at(-1)){e.preventDefault();items[0].focus();}}});
  async function route(){routeEpoch++;state.route=decodeURIComponent(location.hash.slice(1)||'hall');state.query='';state.filter='all';state.replyTo=null;render();window.scrollTo(0,0);if(state.route.startsWith('case/')){const tasks=[loadLikes(currentCase())];if(state.tab==='discussion')tasks.push(loadComments());await Promise.all(tasks);}}
  async function start(){
    state.cases=S.online?[]:D.cases;
    try{await S.init();}catch(e){console.warn('Session initialization failed:',e.message);}
    try{await refresh();}catch(e){state.loadError=e.message;}
    if(S.storageBroken)state.loadError='浏览器本机存储不可用，请允许站点存储后再投稿与保存记录。';
    const shared=new URLSearchParams(location.search).get('case');if(!location.hash&&shared&&/^[a-zA-Z0-9-]{1,64}$/.test(shared))location.hash='case/'+shared;
    window.addEventListener('hashchange',route);await route();
  }
  start();
})();
