(function(root){
 'use strict';
 const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const persons={z:'zeus',s:'showmaker',k:'keria',c:'chovy'};
 const names={z:'宙妹',s:'秀妹',k:'小K',c:'超妹'};
 function list(D){const order=['z','s','k','c'];return Object.values(D.heartEvents||{}).sort((a,b)=>order.indexOf(a.route)-order.indexOf(b.route)||a.minAffection-b.minAffection);}
 function score(state,route){return Number(state.flags[route+'_affection'])||0;}
 function collected(state,id){return Boolean(state.meta.hearts?.includes(id));}
 function cue(D,state,beat){const event=D.heartEvents?.[beat?.heartId];if(!event)return '';return `<div class="heart-unlock-cue" role="status"><span>♥ 心动剧情已解锁</span><strong>${escape(event.title)}</strong><small>${escape(names[event.route])}好感 ${score(state,event.route)} · 达成 ${event.minAffection} 点条件</small></div>`;}
 function pill(D,state){const route=state.flags.route;if(!persons[route]||!D.heartEvents)return '';return `<button class="affection-pill" data-cmd="hearts" data-route="${route}" aria-label="查看${names[route]}好感与心动剧情"><span>♥ ${names[route]}</span><b>好感 ${score(state,route)}</b></button>`;}
 function profile(D,state,person){const route=Object.keys(persons).find(key=>persons[key]===person);if(!route||!D.heartEvents)return '';const events=list(D).filter(x=>x.route===route),count=events.filter(x=>collected(state,x.id)).length;
  return `<div class="heart-profile"><div><strong>♥ 当前好感 ${score(state,route)}</strong><span>心动剧情 ${count} / ${events.length} 已收藏</span></div><p>4 点开启靠近互动，6 点开启专属心动。跟她同行并回应当下的心意，剧情才会发生。</p><button class="secondary" data-cmd="hearts" data-route="${route}">查看心动剧情</button></div>`;
 }
 function collection(D,state,route){const all=list(D),events=all.filter(x=>!persons[route]||x.route===route).sort((a,b)=>Number(collected(state,b.id))-Number(collected(state,a.id))),count=all.filter(x=>collected(state,x.id)).length;
  const tabs=`<nav class="heart-tabs"><button data-cmd="hearts" class="${!persons[route]?'active':''}">全部 ${count}/${all.length}</button>${Object.entries(names).map(([key,name])=>`<button data-cmd="hearts" data-route="${key}" class="${route===key?'active':''}">${name} · ${score(state,key)}</button>`).join('')}</nav>`;
  const cards=events.map(event=>{
   const owned=collected(state,event.id),points=score(state,event.route),eligible=state.flags[event.flag]===true;
   const passed=state.node===event.node?state.index>event.entryIndex:state.log.some(entry=>entry.key.startsWith((event.nextNode||event.node)+':'));
   const progress=passed&&!owned?'本周目已错过 · 二周目更早培养好感':points<event.minAffection?`还差 ${event.minAffection-points} 点好感`:eligible?'好感已达标，继续这次约会触发':'好感已达标，还要接住她这次的心意';
   const content=`${owned?`<img src="${D.comics[event.cover]}" alt="${escape(event.title)}心动画面">`:'<div class="heart-card-back" aria-hidden="true">♡<small>等待心动发生</small></div>'}<div class="heart-card-copy"><small>${names[event.route]} · ${event.minAffection} 点好感</small><strong>${escape(event.title)}</strong><span class="heart-card-state">${owned?'已解锁 · 点击重看':progress}</span>${!owned?`<p>${escape(event.hint)}</p>`:''}</div>`;
   return owned?`<button class="heart-card" data-cmd="heart-replay" data-heart="${event.id}">${content}</button>`:`<article class="heart-card locked" aria-label="${escape(event.title)}，尚未解锁">${content}</article>`;
  }).join('');
  return {title:'心动剧情 · '+count+' / '+all.length,body:`<p class="modal-lead">选择会改变她愿意靠近你的程度。达到好感并走到对应约会片段后，专属互动会自动展开；解锁过的段落跨周目保留。</p>${tabs}<div class="heart-grid">${cards}</div>`};
 }
 function replay(D,state,id){const event=D.heartEvents?.[id];if(!event||!collected(state,id))return collection(D,state);
  const rows=event.steps.map(beat=>beat.type==='comic'?`<figure><img src="${D.comics[beat.panel]}" alt="${escape(event.title)}"><figcaption>${escape(beat.text)}</figcaption></figure>`:`<div class="heart-replay-line"><strong>${escape(D.people[beat.who]?.name||'此刻')}</strong><p>${escape(beat.text)}</p></div>`).join('');
  return {title:names[event.route]+' · '+event.title,body:`<div class="heart-replay"><span class="heart-replay-badge">♥ ${event.minAffection} 点好感专属 · 已收藏</span>${rows}</div><div class="confirm-actions"><button class="secondary" data-cmd="hearts" data-route="${event.route}">返回心动剧情</button></div>`};
 }
 root.BinRomanceHearts={list,score,collected,cue,pill,profile,collection,replay};
})(typeof window==='undefined'?globalThis:window);
