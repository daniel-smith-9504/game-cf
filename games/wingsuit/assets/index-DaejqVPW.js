(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n)}})();var e=`_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js`,t,n;function r(r=!1){let i=window.toy;return i&&(!r||!n)?Promise.resolve(i):t||=new Promise(t=>{n?.remove();let r=n=document.createElement(`script`),i,a=()=>{clearTimeout(i),r.onload=r.onerror=null,t(window.toy||null)};r.async=!0,r.src=e,r.onload=r.onerror=a,i=setTimeout(a,5500),document.head.append(r)}).finally(()=>{t=null})}var i=e=>Number.isInteger(e)&&e>0&&e<=0xffffff,a=()=>Object.assign(Error(),{type:`unsupported`});function o(e){return+e?.code==307044?`榜单限流，请稍后再试`:/not_logged|login/.test(e?.type)||+e?.code==-101?`请先登录 B 站`:/cancel|denied|reject|auth/.test(e?.type)?`未授权排行榜`:e?.type===`unsupported`?`当前版本不支持排行榜`:e?.type===`invalid`?`榜单数据不完整，请刷新`:`请求失败，请检查网络后重试`}function s(e){if(!e)throw Object.assign(Error(),{type:`invalid`})}async function c(e){let t;try{return await Promise.race([r().then(t=>{if(!t)throw Error();return e(t)}),new Promise((e,n)=>{t=setTimeout(()=>n(Error()),11e3)})])}finally{clearTimeout(t)}}function l(e){let t=new Map,n=new WeakMap,r=0;function o(){r++,t.clear()}return addEventListener(`focus`,o),document.addEventListener(`visibilitychange`,o),{ranks:function(n,o=!1){let l=n+Math.floor((Date.now()+288e5)/864e5),u=t.get(l);if(!o&&u&&u.until>Date.now())return u.job;let d=r,f={until:Date.now()+3e4};return f.job=c(async t=>{let r={board:e,period:n,limit:30},o;try{if(!t.getRankInfo)throw a();o=await t.getRankInfo(r),s(o&&Array.isArray(o.list))}catch(e){if(e?.type!==`unsupported`)throw e;if(!t.getRankList)throw a();o={list:await t.getRankList(r)}}let{list:c,total:l}=o;return s(Array.isArray(c)&&c.every((e,t)=>Number.isSafeInteger(e?.rank)&&e.rank>0&&i(e.score)&&typeof e.nickname==`string`&&(!t||c[t-1].rank<e.rank&&c[t-1].score>=e.score))),l!=null&&s(Number.isSafeInteger(l)&&l>=0&&(c.length?l>=c.at(-1).rank:l===0)),{list:c,total:l}}).catch(e=>{throw d===r&&t.get(l)===f&&t.delete(l),e}),t.set(l,f),f.job},myRank:function(t){return c(async n=>{if(!n.getMyRank)throw a();let r=await n.getMyRank({board:e,period:t});return s(r?.ranked===!1||r?.ranked===!0&&Number.isSafeInteger(r.rank)&&r.rank>0&&i(r.score)),r})},upload:async function(t){if(!i(t?.score))throw Error();if(n.has(t))return n.get(t);let r=c(async n=>{if(!n.submitScore)throw a();let r=await n.submitScore({board:e,score:t.score});return s(i(r?.score)&&r.score>=t.score),o(),r.score});return n.set(t,r),r}}}function u(e,t,n,r){if(!t?.score)return;let i=e=>{r()&&(n.textContent=e)};!/^https:\/\/www\.bilibilitoy\.com\/toy\/wingsuit\//.test(location.href)&&!/^https:\/\/www\.bilibili\.com\/toy\/wingsuit\//.test(location.href)?i(`试玩 · 不上传`):(i(`提交中…`),e.upload(t).then(()=>i(`已提交`),e=>i(`未提交 · `+o(e))))}function d({open:e,root:t,board:n,name:r,localRows:i,describe:a,format:s,snow:c=!1}){function l(u=`day`,d=!1){let f=u===`local`,p=c?`entries`:`rows`;e(r+` · `+(f?`本机记录`:`B站排行榜`),`<div class="tabs">`+Object.entries({day:`今日`,week:`本周`,all:`总榜`,local:`本机`}).map(([e,t])=>`<button data-tab="`+e+`">`+t+`</button>`).join(``)+`</div><p id="note"></p><div id="mine"></div><div id="`+p+`">正在读取…</div>`+(f?``:`<div class="tabs"><button id="refresh">刷新</button></div>`));let m=e=>t.getElementById(e),h=m(p),g=m(`mine`),_=m(`note`);for(let e of t.querySelectorAll(`[data-tab]`))e.setAttribute(`aria-pressed`,e.dataset.tab===u),e.classList.toggle(`active`,e.dataset.tab===u),e.onclick=()=>{e.dataset.tab!==u&&l(e.dataset.tab)};function v(e){h.textContent=e.length?``:f?`本机暂无记录`:`本期暂时无人上榜`,e.forEach((e,t)=>{let n=document.createElement(`div`);n.className=c?`entry`:`row`;for(let r of[f?t+1:e.rank,f?a(e):e.nickname||`匿名`,s(e.score)]){let e=document.createElement(`span`);e.textContent=r,n.append(e)}h.append(n)})}if(f){_.textContent=`本机前 10 局`,v(i);return}let y=m(`refresh`);y.disabled=!0,y.onclick=()=>l(u,!0),g.textContent=`正在读取我的排名…`,n.myRank(u).then(e=>{g.textContent=e.ranked?`我的排名　#`+e.rank+` · `+s(e.score):`本期暂未上榜`},e=>g.textContent=`个人排名 · `+o(e)),n.ranks(u,d).then(({list:e,total:t})=>{_.textContent=(t==null?``:`参与 `+t+` 人　·　`)+`前 30 名　·　同分先达成者在前`,v(e)},e=>h.textContent=o(e)).finally(()=>y.disabled=!1)}l()}var f=Object.freeze({bvid:`BV12gSMzGEcc`}).bvid,p=/^BV[A-Za-z0-9]{10}$/.test(f),m=[`点赞`,`投满 2 枚硬币`,`收藏`,`关注 UP 主`],h=[1,2,1,1],g=()=>[null,null,null,null],_=`配套视频待发布，九连弯可免费玩。`,v={counts:g(),unlocked:!1,message:_},y=0,b=()=>{},x,S=0,C=()=>v,w=e=>{b=e,b(v)};function T(e,t,n=!1){let r=e.filter((e,t)=>e!==null&&e>=h[t]).length;v={counts:e,complete:r,unlocked:r===4,message:t,busy:n},b(v)}function E(e,t){if(e?.status===`unauthorized`)return`请登录 B 站并检查授权后重新核验。`;let n=String(e?.type||e?.status||e?.code||e?.message||``);return/anonymous|not_log|unauthenticated|login|-101/i.test(n)?`请先登录 B 站，再回来核验。`:/denied|permission|forbidden|cancel|unauthor|not_author|no_auth/i.test(n)?`未获授权，请检查账号和视频权限。`:/unsupported/i.test(n)?`当前版本缺少核验接口，请更新 B 站后重试。`:/timeout/.test(n)?`核验超时，请检查网络后重试。`:/307044/.test(n)?`请求频繁，请稍后再试。`:t+`核验失败，请检查网络后重试。`}var D=e=>typeof e==`boolean`?Number(e):null;function O(e,t){let n=g(),r=[];if(e?.status!==`ok`)r.push(E(e,`视频`));else if(!Array.isArray(e.items))r.push(`视频数据不完整。`);else{let t=e.items.filter(e=>e?.bvid===f),i=t[0];t.length!==1||i.ref?.bvid!==void 0&&i.ref.bvid!==f?r.push(`视频 BV 不匹配，请核对配套视频。`):i.status===`ok`?(n[0]=D(i.liked),Number.isInteger(i.coinCount)&&i.coinCount>=0&&(n[1]=Math.min(2,i.coinCount)),n[2]=D(i.favorited),n.slice(0,3).includes(null)&&r.push(`视频数据不完整。`)):r.push(E(i,`视频`))}t?.status===`ok`?(n[3]=D(t.data?.isFollowing))===null&&r.push(`关注状态不完整。`):r.push(E(t,`关注`));let i=m.filter((e,t)=>n[t]!==null&&n[t]<h[t]);return i.length&&r.push(`还差`+i.join(`、`)+`。`),r.length?(n.includes(null)||r.push(`刚完成可能有延迟，稍后重新核验。`),[n,[...new Set(r)].join(``)]):[n,`四项已核验，全部航线和挑战已解锁。`]}function k(e){let t;return Promise.race([Promise.resolve().then(e).catch(e=>({type:e?.type||e?.code||e?.message||`network`})),new Promise(e=>{t=setTimeout(()=>e({type:`timeout`}),6500)})]).finally(()=>clearTimeout(t))}async function A(e,t){if(e!==y)return;let n=await r(t&&(e=>!e||typeof e.getAuthorVideos!=`function`||typeof e.getVideoUserActions!=`function`||typeof e.getAuthorRelation!=`function`)(window.toy));if(e!==y)return;if(!n)return T(g(),`SDK 暂未就绪，请检查网络后重新核验。`);let i=await k(()=>typeof n.getAuthorVideos==`function`?n.getAuthorVideos({videos:[{bvid:f}]}):{status:`unsupported`});if(e!==y)return;let a=Array.isArray(i?.items)&&i.items.length===1?i.items[0]:null;if(i?.status===`video_invisible`||a?.status===`video_invisible`)return T(g(),`视频暂不可见，暂无法核对作者。发布后请重新核验。`);if(i?.status!==`ok`)return T(g(),E(i,`视频作者`));if(a?.status!==`ok`||a.ref?.bvid!==f||a.data?.bvid!==f)return T(g(),`配套视频 BV 或作者不匹配，暂时无法解锁。`);let[o,s]=await Promise.all([k(()=>typeof n.getVideoUserActions==`function`?n.getVideoUserActions({videos:[{bvid:f}]}):{status:`unsupported`}),k(()=>typeof n.getAuthorRelation==`function`?n.getAuthorRelation():{status:`unsupported`})]);e===y&&T(...O(o,s))}function j(e=!1){if(!p){T(g(),e?`配套视频待发布，暂无法核验。九连弯免费玩。`:_),r();return}let t=performance.now();if(v.busy&&t-S<220)return;S=t;let n=++y;clearTimeout(x),v={...v,busy:!0,message:`正在核验，可直接继续免费游戏。`},b(v),x=setTimeout(()=>A(n,e),75)}var M=0;function N(e){if(!p){e(`配套视频待发布，暂时无法跳转。可直接继续游戏。`);return}let t=++M,n=()=>{t===M&&(e(`未能自动打开。若宿主限制跳转，请复制 BV 到 B 站搜索。`),typeof window.toy?.navigate!=`function`&&r(!0))};if(typeof window.toy?.navigate!=`function`)return n();try{let e=window.toy.navigate({type:`video`,id:f}),t;Promise.race([Promise.resolve(e),new Promise((e,n)=>{t=setTimeout(n,6e3)})]).then(e=>{e!==void 0&&e!==!0&&(!e||e.success===!1||e.ok===!1||e.status!==void 0&&e.status!==`ok`||e.code!==void 0&&e.code!==0||e.success!==!0&&e.ok!==!0&&e.status!==`ok`&&e.code!==0)&&n()},n).finally(()=>clearTimeout(t))}catch{n()}}var P=document.documentElement,F,ee,te,ne=!1,re=0,ie,I,L,ae=document.createElement(`div`);ae.style.cssText=`position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)`,document.body.append(ae);var oe=e=>Number.isFinite(e)&&e>=0?e:0,R=()=>ne?[innerHeight,innerWidth]:[innerWidth,innerHeight],se=(e,t)=>ne?[t,innerWidth-e]:[e,t],ce=()=>ne;function le(){let e=window.visualViewport,t=e&&Math.abs(e.scale-1)<.01,n=P.clientWidth,r=P.clientHeight,i=F?.viewport;i&&i.width>i.height!=n>r&&(i=null);let a=Math.min(n,oe(i?.width)||n),o=Math.min(r,oe(i?.height)||r),s=Math.min(a,o)<=540&&Math.max(a,o)<=1120&&(self!==top||/bilibilitoy\.com$/.test(location.hostname)||location.pathname.includes(`/toy/preview/`)),c=s||[`phone`,`tablet`].includes(F?.deviceType)||matchMedia(`(pointer:coarse)`).matches||/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)?o>a?[96,12,90,12]:[60,24,52,24]:[0,0,0,0],l=getComputedStyle(ae),u=i?F?.safeArea:null,d=!u||!i?.width||!i?.height||F.immersive===!0||s&&![`phone`,`tablet`].includes(F?.deviceType),[f,p,m,h]=[`top`,`right`,`bottom`,`left`].map((e,t)=>{let n=u?.[e],r=!Number.isFinite(n)||d&&n===0;return Math.max(parseFloat(l.getPropertyValue(`padding-`+e))||0,oe(n),r?c[t]:0)}),g=Math.max(h,t?e.offsetLeft:0),_=Math.max(f,t?e.offsetTop:0),v=Math.max(1,Math.min(a-p,t?e.offsetLeft+e.width:n)-g),y=Math.max(1,Math.min(o-m,t?e.offsetTop+e.height:r)-_),b=ne?y:v,x=ne?v:y,[S,C]=R();for(let[e,t]of Object.entries({sx:g,sy:_,pw:v,ph:y,sw:b,sh:x,cx:g+v/2,cy:_+y/2,cw:S,ch:C,dx:ne?v:0,ox:ne?n:0}))P.style.setProperty(`--`+e,t+`px`);P.style.setProperty(`--roll`,ne?`90deg`:`0deg`),P.classList.toggle(`compact-flight`,x<490),P.classList.toggle(`narrow-flight`,b<600),P.classList.toggle(`low-flight`,x<330),P.classList.toggle(`fit0`,b<=785),P.classList.toggle(`fit1`,b<=465),P.classList.toggle(`fit2`,b<=305),P.classList.toggle(`fit3`,x<=620),P.classList.toggle(`fit4`,x<=489&&b>=500),P.classList.toggle(`fit5`,x<=485&&b<=499),P.classList.toggle(`fit6`,x<=330),P.classList.toggle(`fit7`,b<=599&&x>=486),P.classList.toggle(`fit8`,b<=660&&b>=500&&x<=489),P.classList.toggle(`rotated`,ne),document.querySelectorAll(`[data-turn]`).forEach(e=>e.setAttribute(`aria-pressed`,String(ne)))}function ue(){ne=!ne,le(),dispatchEvent(new Event(`resize`))}function de(e){let t=e?.safeArea,n=e?.viewport;!n||!t||!Number.isFinite(n.width)||!Number.isFinite(n.height)||n.width<=0||n.height<=0||n.width>n.height==innerWidth>innerHeight&&[t.top,t.bottom,t.left,t.right].every(e=>Number.isFinite(e)&&e>=0)&&(t.top+t.bottom>=Math.min(n.height,innerHeight)||t.left+t.right>=Math.min(n.width,innerWidth)||(re++,F=e,le()))}function fe(){let e=++re;setTimeout(()=>{re===e&&re++},2500);try{Promise.resolve(ee?.getContainerState?.()).then(t=>{t&&e===re&&de(t)}).catch(()=>{})}catch{}}function pe(e){if(e){if(ee!==e){try{te?.()}catch{}ee=e,I=L=null}if(e.onContainerChange&&e.onContainerChange!==I){I=e.onContainerChange;try{te=e.onContainerChange(t=>{ee===e&&t&&de(t)})}catch{}}e.getContainerState&&e.getContainerState!==L&&(L=e.getContainerState,fe())}}function me(){le();let e=()=>{re++,le(),clearTimeout(ie),ie=setTimeout(fe,65)};addEventListener(`resize`,e),document.addEventListener(`fullscreenchange`,e),document.addEventListener(`visibilitychange`,()=>{document.hidden||e()}),window.visualViewport?.addEventListener(`resize`,e),window.visualViewport?.addEventListener(`scroll`,le),addEventListener(`focus`,()=>{pe(window.toy),fe()}),r().then(pe);let t=0,n=setInterval(()=>{pe(window.toy),(++t>=40||L&&I)&&clearInterval(n)},300)}var he=e=>document.getElementById(e),ge=[`M8 10l4-7q3 0 2 6h5q3 0 2 4l-2 7H8Zm-4 0h4v10H4Z`,`M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM8 9h8M8 13h8m-4-4v8`,`M12 2l3 6.4 7 .9-5 5 1.2 7L12 18 5.8 21.3l1.2-7-5-5 7-.9Z`,`M15 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM3 20q1-6 8-6l3 1m4-1v7m-3.5-3.5h7`],_e=e=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="`+e+`"/></svg>`,ve=[`点赞`,`投币`,`收藏`,`关注`],ye=()=>!C().unlocked,z=null,be=!0,xe,Se,B=document.createElement(`dialog`);B.id=`pass`,B.setAttribute(`aria-labelledby`,`passTitle`),B.innerHTML=`<div id="passScroll"><div class="passTop">
 <div class="passMark"><svg viewBox="0 0 54 33"><path d="M1 31 22 3l7 10 6-8 18 26M14 31l15-18 12 18M20 23l7-1 2 4 4-6"/></svg>御风 · 穿峡</div>
 <h2 id="passTitle">解锁全部航线</h2>
 <div class="passRule">九连弯免费玩 · 沉浸 / 中等跟飞，可从山顶重开。</div></div>
 <div class="passBody"><div class="passPitch">给配套视频<b>点赞、投满 2 枚硬币、收藏</b>，并<b>关注 UP 主</b>，返回核验即可解锁分段重试、自由选关、直达连弯和全部难度。</div>
 <div class="passHead">互动进度 <strong id="passCount">— / 4</strong><button id="recheck">重新核验</button></div>
 <div id="passList">`+ge.map((e,t)=>`<div>`+_e(e)+`<span>`+ve[t]+`</span><strong id="check`+t+`">— / `+h[t]+`</strong></div>`).join(``)+`</div>
 <div id="passInfo" role="status"></div>
 <div id="passFallback" hidden><span id="passError"></span><a id="videoLink" target="_blank" rel="noopener noreferrer">手动打开视频 ↗</a> <button id="copyBV"></button></div>
 </div></div>
 <div id="passActions"><button id="goSupport">去三连 ↗</button><button id="continue">继续游戏</button></div>`,document.body.append(B),p&&(he(`videoLink`).href=`https://www.bilibili.com/video/`+f+`/`,he(`copyBV`).textContent=f+` · 复制`,he(`copyBV`).onclick=async()=>{try{await navigator.clipboard.writeText(f),he(`copyBV`).textContent=f+` · 已复制`}catch{let e=getSelection();e.selectAllChildren(he(`copyBV`)),he(`copyBV`).textContent=f,e.selectAllChildren(he(`copyBV`)),he(`passError`).textContent=`长按或按 Ctrl+C 复制 BV。`}});var Ce=e=>{he(`passCount`).textContent=(e.counts.includes(null)?`—`:e.complete)+` / 4`,e.counts.forEach((e,t)=>{let n=he(`check`+t);n.textContent=(e??`—`)+` / `+h[t],n.parentElement.classList.toggle(`done`,e===h[t])}),he(`passInfo`).textContent=e.message,he(`passInfo`).classList.toggle(`success`,e.unlocked),he(`continue`).textContent=be?`继续游戏`:z&&e.unlocked?`已解锁 · 继续`:`返回游戏`,he(`recheck`).textContent=e.busy?`核验中…`:`重新核验`,document.body.classList.toggle(`restricted`,!e.unlocked);let t=he(`goVideo`);t&&(t.title=e.unlocked?`已解锁 · 去配套视频`:`去三连并关注，解锁全部航线`)};function V(e,t){z=t,he(`passTitle`).textContent=e,he(`passFallback`).hidden=!0,B.open||B.showModal(),he(`passScroll`).scrollTop=0,he(`continue`).focus({preventScroll:!0}),j()}function H(){let e=be?Se:z,t=be;be=!1,z=null,B.close(),(t||!ye())&&e?.()}B.oncancel=e=>{e.preventDefault(),H()},he(`continue`).onclick=H,he(`recheck`).onclick=()=>j(!0);function we(){N(e=>{B.open||V(`配套视频`),p?(he(`passFallback`).hidden=!1,he(`passError`).textContent=e,he(`passScroll`).scrollTop=he(`passScroll`).scrollHeight):(he(`passInfo`).textContent=e,he(`passScroll`).scrollTop=he(`passScroll`).scrollHeight)})}he(`goSupport`).onclick=we;function Te(e,t){let n=document.createElement(`button`),r=document.createElement(`button`);n.id=`goVideo`,n.innerHTML=_e(`M3 5h18v14H3ZM10 9l5 3-5 3Z`)+`<span>去三连</span>`,n.title=`去配套视频`,n.setAttribute(`aria-label`,`去三连`),n.onclick=()=>{we(),t()},r.setAttribute(`data-turn`,``),r.title=`手动旋转`,r.setAttribute(`aria-label`,`手动旋转`),r.innerHTML=_e(`M5 7V3l-3 3m3-3 3 3M5 4a9 9 0 0 1 15 7M19 17v4l3-3m-3 3-3-3m3 2A9 9 0 0 1 4 13M13 6l5 5-7 7-5-5Z`),r.onclick=()=>{t(),ue(),r.setAttribute(`aria-pressed`,String(ce()))},e.prepend(n,r)}var Ee={point:se,dimensions:R,unlocked:()=>!ye(),isOpen:()=>B.open,require(e,t){if(!B.open){if(!ye())return t();V(`解锁`+e,t)}},start(e,t,n){me(),Se=n,Te(document.querySelector(`header nav`),e);let r=!1;w(e=>{Ce(e),r&&!e.unlocked&&t(),r=e.unlocked}),V(`解锁全部航线`);function i(){clearTimeout(xe),clearTimeout(x),y++,v={...v,busy:!1},e()}function a(){clearTimeout(xe),document.hidden||(xe=setTimeout(()=>j(),95))}document.addEventListener(`visibilitychange`,()=>document.hidden?i():a()),addEventListener(`focus`,a),addEventListener(`pageshow`,e=>{e.persisted&&a()}),addEventListener(`pagehide`,i)}},et=`<!doctype html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<title>御风 · 雪隘 | 18 秒翼装贴壁挑战</title>
<link rel="icon" href="data:,"><link rel="stylesheet" href="./col.css"></head>
<body data-state="load"><div id="backdrop"></div><canvas id="view" aria-label="雪峰与峡谷的第一人称飞行"></canvas>
<div id="edge"></div>
<header><span class="brand"><svg width="43" height="28" viewBox="0 0 50 32"><path d="M1 29 21 3l8 10 5-7 15 23M11 29 22 15l11 14M22 29 34 14l11 15"/></svg>极境 <i></i> 御风</span>
<nav>
<button id="guide" title="玩法" aria-label="玩法"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 2v2"/></svg></button>
<button id="hud">隐藏计时</button><button id="quality" title="切换渲染精度">精致</button>
<button id="screen" title="全屏" aria-label="全屏"><svg width="18" height="18" viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/></svg></button>
<button id="pause" title="暂停" aria-label="暂停">Ⅱ</button>
</nav></header>
<div id="flight" hidden><div id="readout"><span>贴壁</span><b id="seconds">0.00</b>s<div id="track"><div></div></div></div><span id="hint"></span></div>
<main>
<div class="kicker" id="label">BERNESE ALPS　/　01</div>
<h1 id="name">雪隘</h1>
<div id="metric"></div>
<div id="info">飞越雪山峡谷　·　正在准备航线</div>
<div id="sub"></div>
<div id="line"><span></span></div>
<div id="actions"><button id="start">跃下雪脊 <span>↗</span></button>
<button id="reset">重新开始</button><button id="invite"><svg viewBox="0 0 24 24"><path d="M14 8V3l8 8-8 8v-5Q6 13 3 20 2 9 14 8Z"/></svg>挑战好友</button>
<button id="home" aria-label="返回起点" title="返回起点"><svg viewBox="0 0 24 24"><path d="m2 11 10-8 10 8M5 9v12h5v-7h4v7h5V9"/></svg></button></div>
<div id="tools"><button id="board"><svg viewBox="0 0 24 24"><path d="M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10"/></svg>排行榜</button><i></i>
<button id="awards"><svg viewBox="0 0 24 24"><circle cx="12" cy="15" r="6.5"/><path d="M9 9 4 2h5l4 6m-1-3 2-3h6l-5 7m-3 4v4m-2-2h4"/></svg>成就 <span></span></button><i id="divider"></i><button id="submit">提交上榜</button></div>
</main>
<footer><span>方向键或拖动微调　 /　 松手跟飞　 /　 轻触或空格暂停</span><span>© swisstopo　 /　 Poly Haven</span></footer>
<dialog id="panel" aria-labelledby="heading"><div class="panelTop"><h2 id="heading"></h2><button id="close" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="m5 5 14 14M5 19 19 5"/></svg></button></div><div id="content"></div></dialog>
<div role="status" id="toast" hidden></div>
<script type="module" src="./main.js"><\/script></body></html>\r
`,tt=`@font-face{font-family:ink;src:url(data:font/woff2;base64,d09GMgABAAAAAAU0AA4AAAAACJgAAAThAAIAQQAAAAAAAAAAAAAAAAAAAAAAAAAAGyAcCgZgADwRCAqIRIZFATYCJAMKCwgABCAFg14HIAwHG5sGCI7UVrEMSfKin6fTen/UZFIok9ZT0amxALLn5M6DCtEKTjcHO8R/3fbNHclNpIkkAUfxhyiBiijjsItTOdmWC+B6pois2U3fXG0uC3cD1jRX30ItSKxLgGubrRI8ekzWXJiIyNivpwICQPPgBc2F5UqQIACAxQIAAAABAAAAINom9CqQADuxJgAok5fQCrEJAQAgiSBxJ7QsBXlwoXNm+B6+3PI8AP6hbVCQiX7sewAsDBCBB86IEERCMEHVESypabGAs/N0DcYviQhyNOwA6ZdEAZBKGwC6AACAyAsFn5w2yWjSfTv9hyaBH3GdMB3cw04bE6+p6+enafUuJLyzy/CECT0l09xPO0urTVAh/IjL8LycNyimzG4fi/IR5R4+yKCR83J+zE9UzGkmXCc0QYarULT6DtRJuWZ2gsnoMj4i0wTwI7DdGChok0+QPk4xo1OzmouST3GUEcYQKr/jz3FgYsdptZeg8p5zc3MZDh/WMsKkQmwUw8bMSKXXOmsFRsjab0b14co9ct7svl8IvKkPviDXhO0WmXmVsF32wV7XkfHocdak1DIqhagK2232HvMze42Ksk9Eue7kiMmZ8xgfTjWx0wcDdPNJBlEhBupDdwXwKbp52dGUYNgzLZj08VcY4RFw01P9OaRS7Da7jwm02l9rYgTBbXQs7LE2bv3DmaLZLDOMeasEZ218vGJ/oCAoxuqP8r9VxaiNtFpp1IYGKsQggznsXUZ4IOeDRFFx7VUfu88PJK2hyu1b1mzMfi9Sij2FhvY7WJ+2tUWFuB0s379MD7A//sy01KoogcKd92bndmD5AyP/ZT1r9XLhB28f3HI9dV1r3lcNjr/Zs59vP+lK6qxf8AKrd7zfzlZi/b2EbvrR/XtSnmt7JKC/ycYh6lavR1BJ09FE8n0r25Cjbce+22TzmYSM9FWu+zE81DFeol3qgDU8NSb1/m2Z1+CZAPn1Y3OfWC83Sb+1RDVscb8aXEeRDod/O3khLd32ZPIy+4LLhRHKqdiBmpK/+m0i5+zDvU9IzNlbPWMO29xgKNCmH3lKm0b80Gb9XG9sqIwYEB0Uqf5DTe5vODSZehZRGd9/9vOq3F4qu709PMS2p7PDdmtWvHzrkirr/Ne+cPUOGn1H6XDBfjKbsUf/HXG48122+8Jmek/0q+vi/uRUo5qVRQGXSKt3c5I6HB1CaLvxiXLm0PIqhl49+MLChC7qGwPBHStTVASzB57YuRdf8sOJqa472qTib0pcwnzr6br8AoqTOlUUrJn+rePPP1/Yu6EOYyF3BPr6rPx5QxQAAAACgMm5HyYv6rRL/02C418CgLvHf1UCALz5Z22Nxf5/FUHhrwKAFSzs/nPdxVsaDgDShVjeAn5ApUBK49kMdhYhOcULBaDPrsHyj7fAoS4FgGMAb4C4OQYYWw8Al+59IITGDUhuyX8sJTAdkGeZ5TZYaYFBQ1ZjxYoWIxlLaUg/VoshC1TottSgJgs0sqrjuMxCb9TbMMcawiHL7MEqrOBkHdnLrZIqSpRBC5y9NXpEhpNllpi6DpZxb7F+A6231Gqr7GhjPbOEWV8IWavEosQCa/UrXGOxY3GlWJGit/qVNC2aFciTduyJyFi2ah+LpEH/3tGCDbbY8nUU1nCdluUoxJo/gSzPHCBeAgAA)}@font-face{font-family:num;src:url(`+new URL(`barlowcondensed-BYmCeYh0.woff2`,import.meta.url).href+`)}*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;user-select:none}body{--gold:#ffe3ad;color:#fff;touch-action:none;--in:clamp(20px,4vw,80px);background:#0b1926;margin:0;font:14px system-ui,Microsoft YaHei;overflow:hidden}canvas,#edge,#backdrop{width:100%;height:100%;position:fixed;inset:0}#backdrop{background:url(`+new URL(`summit-DkeZLhkP.jpg`,import.meta.url).href+`) 50%/cover}.brand svg{width:44px;height:30px}#edge{pointer-events:none;background:linear-gradient(90deg,#041326e0 0%,#0a1b3350 48%,#0000 85%),linear-gradient(#10213d5c,#0000 22% 75%,#0a182f90)}svg{stroke-linecap:round;stroke-linejoin:round;fill:none;stroke:currentColor;stroke-width:1.8px;width:19px;height:19px}header,footer{left:var(--in);right:var(--in);pointer-events:none;justify-content:space-between;align-items:center;display:flex;position:absolute}header{top:max(5vh,env(safe-area-inset-top))}footer{bottom:max(5vh,env(safe-area-inset-bottom));letter-spacing:.09em;color:#eee;font-size:12px}.brand,nav{letter-spacing:.19em;align-items:center;gap:12px;font-size:16px;font-weight:600;display:flex}i{background:#fff7;width:1px;height:14px}button{font:inherit;color:#fff;cursor:pointer;outline-offset:4px;backdrop-filter:blur(14px);pointer-events:auto;letter-spacing:.08em;background:#0a223553;border:1px solid #ffffff60;border-radius:100px;height:40px;padding:0 18px}nav button{place-items:center;font-size:13px;font-weight:400;display:grid}#screen,#pause,#guide{width:40px;padding:0}main{pointer-events:none;position:absolute;top:51%;left:8%;transform:translateY(-50%)}.kicker{color:#ffe4b2;letter-spacing:.21em;font:17px num,sans-serif}h1{letter-spacing:-.015em;margin:.12em 0 .06em -.09em;font:clamp(106px,min(14vw,24vh),230px)/1 ink,KaiTi,serif}#info{letter-spacing:.13em;text-shadow:0 1px 6px #0a192f;font-size:15px}#actions{gap:12px;margin-top:35px;display:flex}#actions button{height:51px;padding:0 29px;font-size:16px}#start{color:#102235;background:#ffe3ad;border:0;font-weight:600}#start span{padding-left:20px}button:hover,#start:hover{color:#0b1926;background:#fff}#edge,main,footer,.brand,nav{transition:opacity .28s}#line{background:#fff4;width:230px;height:2px;margin-top:26px}#line span{background:#ffe3ad;height:2px;transition:width .2s;display:block}body:not([data-state=load]) #line,[data-state=load] :is(nav,#actions),body:not([data-state=pause]) #reset,body:not([data-state=end]) #invite,body:not(:is([data-state=hit],[data-state=end],[data-state=pause])) #home,:is([data-state=pause],[data-state=load]) #tools,body:not([data-state=play]) #pause,[hidden]{display:none!important}[data-state=play] :is(#edge,main,.brand,footer),[data-state=play]:not(.hover) nav{opacity:0}[data-state=play] main button,[data-state=play]:not(.hover) nav button{pointer-events:none}[data-state=play]:not(.hover) canvas{cursor:none}:is([data-state=end],[data-state=hit],[data-state=pause]) h1{letter-spacing:.11em;margin:18px 0;font:600 clamp(36px,5vw,76px)/1.25 system-ui}@media (width<=640px){.brand{gap:7px;font-size:14px}nav{gap:5px}nav button{padding:0 13px}footer{font-size:11px;line-height:1.8;display:block}footer span{display:block}#info{font-size:13px}#actions button{padding:0 20px}#screen,#pause,#guide{width:36px}nav button{height:36px}}@media (height<=560px){header{top:4vh}footer{font-size:10px;bottom:3vh}h1{font-size:23vh}#actions{margin-top:4vh}#actions button{height:39px;font-size:14px}#info,.kicker{font-size:13px}}#sub{color:#deebf8;letter-spacing:.06em;text-shadow:0 1px 5px #091b31;margin-top:10px;font-size:14px}#sub:empty,#metric:empty{display:none}#metric{letter-spacing:.12em;margin:-10px 0 16px}#metric strong{color:var(--gold);font:clamp(54px,6vw,84px)/1 num}#metric small{color:#d5e2ef;padding-left:14px}[data-state=end] #sub,#submit{color:var(--gold)}#actions button,#tools button{justify-content:center;align-items:center;display:inline-flex}#actions #home{aspect-ratio:1;padding:0}#invite svg,#tools svg{margin-right:9px}#tools{align-items:center;gap:16px;margin-top:17px;display:flex}#tools button{backdrop-filter:none;text-shadow:0 1px 5px #091b31;background:0 0;border:0;padding:0}#tools span{letter-spacing:.08em;color:var(--gold);margin-left:10px;font:18px num}#tools button:hover{color:var(--gold)}#tools i{background:#ffffff4d}button:disabled{opacity:.65;cursor:default}#flight{pointer-events:none;text-align:center;letter-spacing:.1em;text-shadow:0 1px 5px #071629;font-size:13px;position:fixed;inset:0}#readout,#hint,#toast{color:#fff;background:#06192ccb;border-radius:30px;padding:10px 21px;display:inline-block}#readout{margin-top:max(4vh,env(safe-area-inset-top));background:#04142985;border-radius:15px;min-width:135px;padding:5px 16px 11px}#readout b{letter-spacing:.035em;min-width:59px;font:26px num;display:inline-block}#readout.near{color:var(--gold);background:#111c29cf}#track{background:#fff4;height:2px;margin-top:4px}#track div{transform-origin:0;background:currentColor;height:100%}#hint,#toast{white-space:nowrap;position:absolute;bottom:max(9vh,26px);left:50%;transform:translate(-50%)}#hint:empty{display:none}#toast{z-index:20;background:var(--gold);color:#12283f;text-align:center;font-size:14px;position:fixed;bottom:6vh;box-shadow:0 8px 26px #0213294a}dialog{--pad:clamp(16px,3vw,28px);color:#fff;background:linear-gradient(152deg,#183552f7,#091c2ff7);border:1px solid #ffffff35;border-radius:24px;width:min(440px,92vw);max-width:92vw;max-height:90dvh;padding:0;overflow:hidden;box-shadow:0 32px 100px #0006}dialog[open]{flex-direction:column;display:flex}dialog::backdrop{backdrop-filter:blur(7px);background:#04132673}.panelTop{margin:var(--pad) var(--pad) 8px;justify-content:space-between;align-items:center;display:flex}h2{letter-spacing:.1em;margin:0;font-size:23px}#close{place-items:center;width:36px;height:36px;padding:0;display:grid}#content{padding:0 var(--pad) var(--pad);touch-action:pan-y;overscroll-behavior:contain;scrollbar-width:thin;overflow:auto}dialog p,small,article{color:#c0d3e5;font-size:13px;line-height:1.8}article h3{color:var(--gold);margin:14px 0 4px;font-size:16px}article button{width:100%;font-size:15px}.gold,button.active{background:var(--gold);color:#092038;border-color:#0000;font-weight:600}.medal,.entry{border-top:1px solid #ffffff21;align-items:center;gap:15px;padding:12px 0;display:flex}.medal strong{border:1px solid #ffffff47;border-radius:50%;place-items:center;width:39px;height:39px;font:20px num,system-ui;display:grid;transform:rotate(-6deg)}.medal:not(.won){color:#c0d3e5}.medal small{display:block}.won strong{background:var(--gold);color:#0a2136}.tabs,#boardOps{gap:10px;margin:14px 0;display:flex}#boardOps{background:#10263c;margin-bottom:0;padding:12px 0 0;position:sticky;bottom:-1px}#boardOps:empty,#mine:empty{display:none}.tabs button,#boardOps button{flex:1;padding:0 8px}#mine{color:var(--gold);padding:8px 0}.entry span:nth-child(2){text-overflow:ellipsis;white-space:nowrap;flex:1;overflow:hidden}.entry span:first-child,.entry span:last-child{min-width:26px;font:22px num}.entry:nth-child(-n+3) span:first-child{color:var(--gold)}#card{object-fit:contain;user-select:auto;touch-action:auto;width:100%;max-height:50dvh;margin:auto;display:block}.shareActions{grid-template-columns:1fr 1fr;gap:9px;margin-top:14px;display:grid}.shareActions button{padding:0 8px}#send,#copyText{grid-column:1/-1}#copyText{resize:none;user-select:text;height:72px}@media (width<=640px){main{left:6vw;right:4vw}#sub{letter-spacing:0;font-size:12px}#tools{gap:11px;font-size:13px}#tools span{margin-left:4px;font-size:15px}#tools svg,#invite svg{width:16px;margin-right:5px}#actions{gap:8px;margin-top:22px}#actions button{height:45px;padding:0 15px;font-size:14px}#start span{padding-left:8px}#actions #invite{padding:0 12px}#info{letter-spacing:.035em}.brand svg{width:31px}#readout{min-width:104px;padding:4px 8px 9px}#readout b{min-width:49px;font-size:22px}[data-state=play] .hover #readout{opacity:0}#edge{background:linear-gradient(90deg,#041326bf,#0000),linear-gradient(#0000 20%,#0413269c)}}@media (height<=560px){main{top:52%}#sub{margin-top:5px;font-size:12px}#actions{margin-top:14px}#actions button{padding:0 20px}#tools{margin-top:5px}#tools button{height:34px;font-size:13px}:is([data-state=end],[data-state=hit],[data-state=pause]) h1{margin:6px 0 9px;font-size:9vh}#metric{margin:0 0 4px}#metric strong{font-size:11vh}[data-state=end] footer{display:none}h1{margin-top:4px;font-size:20vh}#card{max-width:45%;max-height:59vh;margin:0}.shareBody{align-items:center;gap:13px;display:flex}.shareActions{flex-direction:column;flex:1;margin:0;display:flex}.panelTop{margin-top:13px}#content{padding-bottom:12px}}@media (height<=390px){footer{display:none}main{top:54%}#tools{margin-top:0}#actions{margin-top:9px}#actions button{height:36px}#metric strong{font-size:32px}#label{font-size:11px}}@media (width<=366px){.brand{letter-spacing:0;font-size:12px}nav button{padding:0 7px}#actions button{padding:0 10px;font-size:13px}#tools{gap:8px}}@media (prefers-reduced-motion:reduce){*{transition:none!important}}body:not([data-state=pause]) #hud{display:none}#line span{width:0}[data-state=play] main{visibility:hidden}#backdrop{pointer-events:none}@media (width<=480px){[data-state=pause] .brand{display:none}[data-state=pause] nav{margin-left:auto}}@media (width<=640px){[data-state=play].hover #readout{opacity:0}}@media (width<=350px){#metric small{padding-left:5px;font-size:11px}#info{font-size:12px}#sub{font-size:11px}#tools{font-size:12px}}`,nt=`#mainline{color:#ffdfaa;background:#071a2b94;padding:0 14px;font-size:14px;font-weight:600}#mainline:hover{color:#112333;background:#fff}body[data-state=play] #mainline{visibility:hidden}@media (width<=480px){#mainline{height:36px;padding:0 10px;font-size:12px}body[data-state=pause] header{gap:8px}body[data-state=pause] #screen{display:none}body[data-state=pause] nav{gap:3px}body[data-state=pause] nav button{padding-inline:7px}}@media (width<=355px){#screen{display:none}}`,rt=e=>(e/100).toFixed(2),it=`col-run-v1`,at=Number(new URLSearchParams(location.search).get(`beat`)),ot=Number.isInteger(at)&&at>0&&at<=1600?at:0,st=()=>({flights:0,clears:0,best:0,badges:[],runs:[],day:``,today:0}),ct=()=>new Date(Date.now()+288e5).toISOString().slice(0,10),lt=st(),ut=!0;try{let e=JSON.parse(localStorage.getItem(it));e&&Array.isArray(e.badges)&&Array.isArray(e.runs)&&Object.assign(lt,e)}catch{ut=!1}var dt=[[`初次穿峡`,`完整飞过 18 秒`,()=>!0],[`自己掌舵`,`手动调整航线并飞出雪隘`,e=>e.used],[`一臂之遥`,`距岩壁不足 1 米并完飞`,e=>e.nearest<1],[`追风者`,`单局贴壁 2 秒并完飞`,e=>e.score>=200],[`雪隘之翼`,`单局贴壁 3 秒并完飞`,e=>e.score>=300],[`常驻山巅`,`累计 5 次完飞`,()=>lt.clears>=5]];function ft(e){let{score:t=0,hit:n}=e,r=lt.best,i=[];if(lt.flights++,!n){lt.clears++;let n=ct();lt.today=Math.max(lt.day===n?lt.today:0,t),lt.day=n,lt.best=Math.max(r,t),lt.runs.push({score:t,n:lt.flights}),lt.runs.sort((e,t)=>t.score-e.score),lt.runs.length=Math.min(10,lt.runs.length),dt.forEach(([t,,n],r)=>{!lt.badges.includes(r)&&n(e)&&(lt.badges.push(r),i.push(t))})}try{localStorage.setItem(it,JSON.stringify(lt))}catch{ut=!1}return{before:r,unlocks:i,record:!n&&t>r}}function pt(e){if(ot&&e<=ot)return`超过好友 `+rt(ot)+` 秒`;let t=[150,200,300].find(t=>t>e);return t?`贴壁 `+rt(t)+` 秒`:`超过自己 `+rt(e)+` 秒`}var mt=/(^|\.)(bilibili|bilibilitoy)\.com$/.test(location.hostname)&&/^\/toy\/[^/]+\//.test(location.pathname),ht=()=>!!(mt||window.toy),gt=e=>(location.pathname.endsWith(`/snow.html`)||document.body.classList.contains(`in-snow`)?`snow`:`index`)+`.html?beat=`+e,_t=e=>mt?new URL(gt(e),location.href).href:``;function vt(e,t,n,r){e.width=960,e.height=1200;let i=e.getContext(`2d`),a=t.naturalWidth,o=t.naturalHeight;i.drawImage(t,(a-o*.8)*.5,0,o*.8,o,0,0,960,1200);let s=i.createLinearGradient(0,0,0,1200);s.addColorStop(0,`#081833aa`),s.addColorStop(.32,`#0d203100`),s.addColorStop(.8,`#07192dec`),s.addColorStop(1,`#061527`),i.fillStyle=s,i.fillRect(0,0,960,1200);let c=(e,t,n,r,a=`#fff`)=>{i.fillStyle=a,i.font=r,i.fillText(e,t,n)},l=`#ffdfa4`;c(`极 境  /  御 风`,64,95,`bold 34px sans-serif`),c(location.pathname.endsWith(`/snow.html`)||document.body.classList.contains(`in-snow`)?`BERNESE ALPS     /     03`:`BERNESE ALPS     /     01`,632,92,`32px num`,l),c(`雪隘`,44,325,`221px ink, KaiTi`),c(`18 秒翼装挑战   /   完飞`,66,680,`bold 38px sans-serif`,l),c(rt(n),58,880,`220px num`),c(`秒贴壁`,82+i.measureText(rt(n)).width,874,`bold 54px sans-serif`),i.fillStyle=`#ffffff69`,i.fillRect(66,944,828,2),c(`敢比我多飞 0.01 秒吗？`,64,1048,`bold 48px sans-serif`),c(r?`扫码来 B 站 Toy 接受挑战`:location.pathname.endsWith(`/snow.html`)||document.body.classList.contains(`in-snow`)?`B 站 Toy「御风 · 穿峡」第三关`:`来 B 站 Toy 搜「御风 · 雪隘」`,66,1118,`32px sans-serif`,`#cee1f4`),r&&i.drawImage(r,697,968,189,189),c(`© swisstopo    /    Poly Haven`,66,1173,`20px sans-serif`,`#a6bfd2`)}async function yt(e,t){let n=new Image;n.src=getComputedStyle((document.getElementById(`snowHost`)?.shadowRoot||document).querySelector(`#backdrop`)).backgroundImage.slice(5,-2),await n.decode();let i=document.createElement(`canvas`);vt(i,n,t),e.src=i.toDataURL(`image/jpeg`,.93);try{let a=await r();if(!a?.getQrCode)return;let o=await a.getQrCode({path:gt(t),size:378}),s=new Image;s.src=o.base64,await s.decode(),vt(i,n,t,s),e.src=i.toDataURL(`image/jpeg`,.93)}catch{}}function bt(e){let t=_t(e);return`我在 B 站 Toy`+(location.pathname.endsWith(`/snow.html`)||document.body.classList.contains(`in-snow`)?`《御风 · 穿峡》第三关「雪隘」`:`《御风 · 雪隘》`)+`飞过了 18 秒，贴壁 `+rt(e)+` 秒。你能多飞 0.01 秒吗？`+(t?` `+t:``)}async function xt(e,t){let n=await r();try{if(n?.share){await n.share({path:gt(e)});return}}catch(e){if(/cancel/i.test(e?.type))return}if(navigator.share)try{await navigator.share({title:`御风 · 雪隘`,text:bt(e)});return}catch(e){if(e.name===`AbortError`)return}await St(e,t)}async function St(e,t){try{await navigator.clipboard.writeText(bt(e)),t(_t(e)?`挑战链接已复制`:`挑战文案已复制`)}catch{let e=(document.getElementById(`snowHost`)?.shadowRoot||document).querySelector(`#copyText`);e.hidden=!1,e.focus(),e.select(),t(`长按或按 Ctrl+C 复制`)}}async function Ct(e,t){if(!e.src)return;let n=await r();try{if(n?.saveImageToAlbum){await n.saveImageToAlbum({base64Data:e.src});return}}catch(e){if(/cancel/i.test(e?.type))return}let i=document.createElement(`a`);i.download=`御风-雪隘战绩.jpg`,i.href=e.src,i.click(),t(`如未开始下载，请长按图片保存`)}var wt,Tt,Et,en,U=e=>wt.getElementById(e),tn=!1,nn,rn=0,an=0;function on(e){let t=U(`toast`);(Et.open?Et:Tt).append(t),t.textContent=e,t.hidden=!1,clearTimeout(nn),nn=setTimeout(()=>t.hidden=!0,2700)}function sn(e,t){an++,U(`heading`).textContent=e,en.innerHTML=t,U(`toast`).hidden=!0,Et.open||Et.showModal(),en.scrollTop=0}var cn=l(1),ln;function un(){sn(`飞行成就`,`<p>本机解锁 ${lt.badges.length} / ${dt.length}　·　${lt.flights} 次起飞　·　${lt.clears} 次完飞</p>`+dt.map(([e,t],n)=>`<div class="medal ${lt.badges.includes(n)?`won`:``}"><strong>${lt.badges.includes(n)?`✓`:String(n+1).padStart(2,`0`)}</strong><div><b>${e}</b><small>${t}</small></div></div>`).join(``))}function dn(e,t,n,i){wt=n,Tt=i,Et=U(`panel`),en=U(`content`),r(),U(`hud`).onclick=()=>{tn=!tn,U(`hud`).textContent=tn?`显示计时`:`隐藏计时`,U(`flight`).hidden=tn||t()!==`play`},U(`board`).onclick=()=>(d({root:wt,open:sn,board:cn,name:`雪隘`,localRows:lt.runs,describe:e=>`第 `+e.n+` 次飞行`,format:e=>rt(e)+` 秒`,snow:!0}),void 0),U(`awards`).onclick=un,U(`close`).onclick=()=>Et.close(),Et.onclose=()=>{an++,U(`toast`).hidden=!0},Et.onclick=e=>{let t=Et.getBoundingClientRect();e.target===Et&&(e.clientX<t.left||e.clientX>t.right||e.clientY<t.top||e.clientY>t.bottom)&&Et.close()},U(`guide`).onclick=()=>{t()===`play`&&e(),sn(`怎样飞得更贴？`,`<article>
  <h3>01　先飞一趟</h3>松手会沿航线飞行。按方向键、WASD 或按住画面小幅拖动，调整左右和高度。轻触画面或按空格暂停。
  <h3>02　先左，再右</h3>第 7 秒轻靠左壁，出弯前松手。第 10 秒会靠近右壁，留一点回正的时间。
  <h3>03　贴近才计时</h3>起跳 2 秒后，身体或翼尖距岩壁不足 3 米时，金色计时器开始累计。飞完全程才可上榜。
  <p>暂停时可隐藏计时和提示。建议横屏。可在右上角切换画质，眩晕时请暂停休息。</p>
  <button class="gold" id="go">${t()===`pause`?`继续飞行`:`开始挑战`}</button></article>`),U(`go`).onclick=()=>{Et.close(),e()}},U(`submit`).disabled=!0,U(`invite`).onclick=()=>{let e=rn;sn(`挑战好友`,`<div class="shareBody"><img id="card" alt="本局战绩海报"><div class="shareActions"><button id="send" class="gold">分享挑战</button>
  <button id="copy">${_t(e)?`复制挑战链接`:`复制挑战文案`}</button><button id="save">保存战绩图</button>
  <textarea hidden readonly id="copyText"></textarea></div></div>`),U(`copyText`).value=bt(e),U(`save`).disabled=!0,U(`card`).onload=()=>{U(`save`)&&(U(`save`).disabled=!1)},yt(U(`card`),e).catch(()=>on(`战绩图加载失败，可复制挑战文案`)),U(`send`).onclick=()=>xt(e,on),U(`copy`).onclick=()=>St(e,on),U(`save`).onclick=()=>Ct(U(`card`),on)}}function fn(e,t){if(U(`flight`).hidden=tn||e!==`play`,U(`toast`).hidden=!0,e===`play`)return;let n=`雪隘`,r=wt!==document||location.pathname.endsWith(`/snow.html`)?`BERNESE ALPS　/　03`:`BERNESE ALPS　/　01`,i=`跃下雪脊`,a=``,o=`18 秒翼装飞行，你能贴壁多久？`,s=ot?`好友贴壁 `+rt(ot)+` 秒，飞出峡谷并超过 TA`:lt.clears?`本机最佳 `+rt(lt.best)+` 秒　·　下一目标 `+pt(lt.best):`松手自动跟飞，距岩壁 3 米内累计时长`;if(e===`pause`&&(n=`已暂停`,r=`PAUSED　/　`+t.time.toFixed(1)+` S`,i=`继续飞行`,o=`贴壁 `+rt(t.score||0)+` 秒　·　剩余 `+(18-t.time).toFixed(1)+` 秒`,s=`方向键或拖动微调，松手跟飞`),e===`end`||e===`hit`){let{record:e,unlocks:c}=ft(t);rn=t.hit?0:t.score,ln=t,rn&&u(cn,t,U(`submit`),()=>ln===t),t.hit?(n=`擦到岩壁`,i=`再试一次`,r=`CONTACT　/　`+Math.floor(t.s)+` M`,o=function(e){return e.time<2?`起跳时先松手，进峡后再微调`:e.time<6?`前段先松手跟飞，进窄谷后再靠左`:e.time<9?`左弯要早松手，给身体留出回正的时间`:e.time<12.4?`出弯会贴近右壁，提前松手或轻点向左`:`最后一段松手跟飞，稳住就能冲出峡谷`}(t),s=`飞行 `+t.time.toFixed(2)+` 秒　·　未完飞，本局不计排名`):(n=ot&&t.score>ot?`挑战成功`:e&&lt.clears>1?`刷新纪录`:`飞出雪隘`,i=`再飞一次`,r=`FINISH　/　18.00 S`,a=`<strong>${rt(t.score)}</strong> 秒贴壁 <small>最近 ${t.nearest<.01?`&lt;0.01`:t.nearest.toFixed(2)} m</small>`,o=`本机最佳 `+rt(lt.best)+` 秒　·　`+(ot&&ot>=t.score?`还差 `+rt(ot+1-t.score)+` 秒胜过好友`:`目标 `+pt(Math.max(lt.best,t.score))),s=c.length?`解锁「`+c[0]+`」`+(c.length>1?` 等 `+c.length+` 项成就`:``):`第 7 秒轻靠左壁，出弯前记得松手`),ut||(s=`设备未开启存储，成绩仅本次有效`)}U(`label`).textContent=r,U(`name`).textContent=n,U(`info`).textContent=o,U(`sub`).textContent=s,U(`metric`).innerHTML=a,U(`start`).innerHTML=i+` <span>↗</span>`,U(`awards`).querySelector(`span`).textContent=lt.badges.length+` / `+dt.length,U(`divider`).hidden=U(`submit`).hidden=!rn||Tt.dataset.state!==`end`}function pn(e){let t=e.time;U(`seconds`).textContent=rt(e.score||0),U(`readout`).classList.toggle(`near`,t>=2&&e.gap<3),U(`track`).firstElementChild.style.transform=`scaleX(`+t/18+`)`;let n=t<3&&lt.flights<2?`轻拖或按方向键微调　·　松手跟飞`:t>5&&t<6.9?`轻靠左壁　←`:t>8.4&&t<10?`松手回正　·　前方右壁`:``;U(`hint`).textContent=n}var mn=1e3,hn=1001,gn=1002,_n=1003,vn=1004,yn=1005,bn=1006,xn=1007,Sn=1008,Cn=1009,wn=1010,Tn=1011,En=1012,er=1013,tr=1014,nr=1015,rr=1016,ir=1017,ar=1018,or=1020,sr=35902,cr=35899,lr=1021,ur=1022,dr=1023,fr=1026,pr=1027,mr=1028,hr=1029,gr=1030,_r=1031,vr=1033,yr=33776,br=33777,xr=33778,Sr=33779,Cr=35840,wr=35841,Tr=35842,Er=35843,ei=36196,ti=37492,ni=37496,ri=37488,ii=37489,ai=37490,oi=37491,si=37808,ci=37809,li=37810,ui=37811,di=37812,fi=37813,pi=37814,mi=37815,hi=37816,gi=37817,_i=37818,vi=37819,yi=37820,bi=37821,xi=36492,Si=36494,Ci=36495,wi=36283,Ti=36284,Ei=36285,ea=36286,ta=2300,na=2301,ra=2302,ia=2303,aa=2400,oa=2401,sa=2402,ca=3200,la=`srgb`,ua=`srgb-linear`,da=`linear`,fa=`srgb`,pa=7680,ma=35044,ha=2e3;function ga(e){for(let t=e.length-1;t>=0;--t)if(e[t]>=65535)return!0;return!1}function _a(e){return ArrayBuffer.isView(e)&&!(e instanceof DataView)}function va(e){return document.createElementNS(`http://www.w3.org/1999/xhtml`,e)}function ya(){let e=va(`canvas`);return e.style.display=`block`,e}var ba={};function xa(...e){let t=`THREE.`+e.shift();console.log(t,...e)}function Sa(e){let t=e[0];if(typeof t==`string`&&t.startsWith(`TSL:`)){let t=e[1];t&&t.isStackTrace?e[0]+=` `+t.getLocation():e[1]=`Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.`}return e}function W(...e){e=Sa(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.warn(n.getError(t)):console.warn(t,...e)}}function G(...e){e=Sa(e);let t=`THREE.`+e.shift();{let n=e[0];n&&n.isStackTrace?console.error(n.getError(t)):console.error(t,...e)}}function Ca(...e){let t=e.join(` `);t in ba||(ba[t]=!0,W(...e))}function wa(e,t,n){return new Promise(function(r,i){function a(){switch(e.clientWaitSync(t,e.SYNC_FLUSH_COMMANDS_BIT,0)){case e.WAIT_FAILED:i();break;case e.TIMEOUT_EXPIRED:setTimeout(a,n);break;default:r()}}setTimeout(a,n)})}var Ta={0:0,2:6,4:4,3:5,1:1,6:2,7:7,5:3},Ea=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){let n=this._listeners;return n!==void 0&&n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){let n=this._listeners;if(n===void 0)return;let r=n[e];if(r!==void 0){let e=r.indexOf(t);e!==-1&&r.splice(e,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let n=t[e.type];if(n!==void 0){e.target=this;let t=n.slice(0);for(let n=0,r=t.length;n<r;n++)t[n].call(this,e);e.target=null}}},eo=`00.01.02.03.04.05.06.07.08.09.0a.0b.0c.0d.0e.0f.10.11.12.13.14.15.16.17.18.19.1a.1b.1c.1d.1e.1f.20.21.22.23.24.25.26.27.28.29.2a.2b.2c.2d.2e.2f.30.31.32.33.34.35.36.37.38.39.3a.3b.3c.3d.3e.3f.40.41.42.43.44.45.46.47.48.49.4a.4b.4c.4d.4e.4f.50.51.52.53.54.55.56.57.58.59.5a.5b.5c.5d.5e.5f.60.61.62.63.64.65.66.67.68.69.6a.6b.6c.6d.6e.6f.70.71.72.73.74.75.76.77.78.79.7a.7b.7c.7d.7e.7f.80.81.82.83.84.85.86.87.88.89.8a.8b.8c.8d.8e.8f.90.91.92.93.94.95.96.97.98.99.9a.9b.9c.9d.9e.9f.a0.a1.a2.a3.a4.a5.a6.a7.a8.a9.aa.ab.ac.ad.ae.af.b0.b1.b2.b3.b4.b5.b6.b7.b8.b9.ba.bb.bc.bd.be.bf.c0.c1.c2.c3.c4.c5.c6.c7.c8.c9.ca.cb.cc.cd.ce.cf.d0.d1.d2.d3.d4.d5.d6.d7.d8.d9.da.db.dc.dd.de.df.e0.e1.e2.e3.e4.e5.e6.e7.e8.e9.ea.eb.ec.ed.ee.ef.f0.f1.f2.f3.f4.f5.f6.f7.f8.f9.fa.fb.fc.fd.fe.ff`.split(`.`),to=Math.PI/180,no=180/Math.PI;function ro(){let e=Math.random()*0xffffffff|0,t=Math.random()*0xffffffff|0,n=Math.random()*0xffffffff|0,r=Math.random()*0xffffffff|0;return(eo[e&255]+eo[e>>8&255]+eo[e>>16&255]+eo[e>>24&255]+`-`+eo[t&255]+eo[t>>8&255]+`-`+eo[t>>16&15|64]+eo[t>>24&255]+`-`+eo[n&63|128]+eo[n>>8&255]+`-`+eo[n>>16&255]+eo[n>>24&255]+eo[r&255]+eo[r>>8&255]+eo[r>>16&255]+eo[r>>24&255]).toLowerCase()}function K(e,t,n){return Math.max(t,Math.min(n,e))}function io(e,t){return(e%t+t)%t}function ao(e,t,n){return(1-n)*e+n*t}function oo(e){return 2**Math.floor(Math.log(e)/Math.LN2)}function so(e){switch(e.constructor){case Uint32Array:return 0xffffffff;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 0x7fffffff;case Int16Array:return 32767;case Int8Array:return 127}}function co(e,t){if(t.constructor===Float32Array)return e;let n=so(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.max(e/n,-1)}function lo(e,t){if(t.constructor===Float32Array)return e;let n=so(t);if(n===void 0)throw Error(`THREE.MathUtils: Invalid component type.`);return Math.round(e*n)}var q=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw Error(`THREE.Vector2: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw Error(`THREE.Vector2: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,n=this.y,r=e.elements;return this.x=r[0]*t+r[3]*n+r[6],this.y=r[1]*t+r[4]*n+r[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=K(this.x,e.x,t.x),this.y=K(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=K(this.x,e,t),this.y=K(this.y,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(K(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(K(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let n=Math.cos(t),r=Math.sin(t),i=this.x-e.x,a=this.y-e.y;return this.x=i*n-a*r+e.x,this.y=i*r+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},uo=class{constructor(e=0,t=0,n=0,r=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=r}static slerpFlat(e,t,n,r,i,a,o){let s=n[r+0],c=n[r+1],l=n[r+2],u=n[r+3],d=i[a+0],f=i[a+1],p=i[a+2],m=i[a+3];if(u!==m||s!==d||c!==f||l!==p){let e=s*d+c*f+l*p+u*m;e<0&&(d=-d,f=-f,p=-p,m=-m,e=-e);let t=1-o;if(e<.9995){let n=Math.acos(e),r=Math.sin(n);t=Math.sin(t*n)/r,o=Math.sin(o*n)/r,s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o}else{s=s*t+d*o,c=c*t+f*o,l=l*t+p*o,u=u*t+m*o;let e=1/Math.sqrt(s*s+c*c+l*l+u*u);s*=e,c*=e,l*=e,u*=e}}e[t]=s,e[t+1]=c,e[t+2]=l,e[t+3]=u}static multiplyQuaternionsFlat(e,t,n,r,i,a){let o=n[r],s=n[r+1],c=n[r+2],l=n[r+3],u=i[a],d=i[a+1],f=i[a+2],p=i[a+3];return e[t]=o*p+l*u+s*f-c*d,e[t+1]=s*p+l*d+c*u-o*f,e[t+2]=c*p+l*f+o*d-s*u,e[t+3]=l*p-o*u-s*d-c*f,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,r){return this._x=e,this._y=t,this._z=n,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let n=e._x,r=e._y,i=e._z,a=e._order,o=Math.cos,s=Math.sin,c=o(n/2),l=o(r/2),u=o(i/2),d=s(n/2),f=s(r/2),p=s(i/2);switch(a){case`XYZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`YXZ`:this._x=d*l*u+c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`ZXY`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u-d*f*p;break;case`ZYX`:this._x=d*l*u-c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u+d*f*p;break;case`YZX`:this._x=d*l*u+c*f*p,this._y=c*f*u+d*l*p,this._z=c*l*p-d*f*u,this._w=c*l*u-d*f*p;break;case`XZY`:this._x=d*l*u-c*f*p,this._y=c*f*u-d*l*p,this._z=c*l*p+d*f*u,this._w=c*l*u+d*f*p;break;default:W(`Quaternion: .setFromEuler() encountered an unknown order: `+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let n=t/2,r=Math.sin(n);return this._x=e.x*r,this._y=e.y*r,this._z=e.z*r,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,n=t[0],r=t[4],i=t[8],a=t[1],o=t[5],s=t[9],c=t[2],l=t[6],u=t[10],d=n+o+u;if(d>0){let e=.5/Math.sqrt(d+1);this._w=.25/e,this._x=(l-s)*e,this._y=(i-c)*e,this._z=(a-r)*e}else if(n>o&&n>u){let e=2*Math.sqrt(1+n-o-u);this._w=(l-s)/e,this._x=.25*e,this._y=(r+a)/e,this._z=(i+c)/e}else if(o>u){let e=2*Math.sqrt(1+o-n-u);this._w=(i-c)/e,this._x=(r+a)/e,this._y=.25*e,this._z=(s+l)/e}else{let e=2*Math.sqrt(1+u-n-o);this._w=(a-r)/e,this._x=(i+c)/e,this._y=(s+l)/e,this._z=.25*e}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(K(this.dot(e),-1,1)))}rotateTowards(e,t){let n=this.angleTo(e);if(n===0)return this;let r=Math.min(1,t/n);return this.slerp(e,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x*=e,this._y*=e,this._z*=e,this._w*=e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=t._x,s=t._y,c=t._z,l=t._w;return this._x=n*l+a*o+r*c-i*s,this._y=r*l+a*s+i*o-n*c,this._z=i*l+a*c+n*s-r*o,this._w=a*l-n*o-r*s-i*c,this._onChangeCallback(),this}slerp(e,t){let n=e._x,r=e._y,i=e._z,a=e._w,o=this.dot(e);o<0&&(n=-n,r=-r,i=-i,a=-a,o=-o);let s=1-t;if(o<.9995){let e=Math.acos(o),c=Math.sin(e);s=Math.sin(s*e)/c,t=Math.sin(t*e)/c,this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this._onChangeCallback()}else this._x=this._x*s+n*t,this._y=this._y*s+r*t,this._z=this._z*s+i*t,this._w=this._w*s+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),r=Math.sqrt(1-n),i=Math.sqrt(n);return this.set(r*Math.sin(e),r*Math.cos(e),i*Math.sin(t),i*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},J=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,n=0){this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw Error(`THREE.Vector3: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw Error(`THREE.Vector3: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(po.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(po.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6]*r,this.y=i[1]*t+i[4]*n+i[7]*r,this.z=i[2]*t+i[5]*n+i[8]*r,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=e.elements,a=1/(i[3]*t+i[7]*n+i[11]*r+i[15]);return this.x=(i[0]*t+i[4]*n+i[8]*r+i[12])*a,this.y=(i[1]*t+i[5]*n+i[9]*r+i[13])*a,this.z=(i[2]*t+i[6]*n+i[10]*r+i[14])*a,this}applyQuaternion(e){let t=this.x,n=this.y,r=this.z,i=e.x,a=e.y,o=e.z,s=e.w,c=2*(a*r-o*n),l=2*(o*t-i*r),u=2*(i*n-a*t);return this.x=t+s*c+a*u-o*l,this.y=n+s*l+o*c-i*u,this.z=r+s*u+i*l-a*c,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,n=this.y,r=this.z,i=e.elements;return this.x=i[0]*t+i[4]*n+i[8]*r,this.y=i[1]*t+i[5]*n+i[9]*r,this.z=i[2]*t+i[6]*n+i[10]*r,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=K(this.x,e.x,t.x),this.y=K(this.y,e.y,t.y),this.z=K(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=K(this.x,e,t),this.y=K(this.y,e,t),this.z=K(this.z,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(K(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let n=e.x,r=e.y,i=e.z,a=t.x,o=t.y,s=t.z;return this.x=r*s-i*o,this.y=i*a-n*s,this.z=n*o-r*a,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return fo.copy(this).projectOnVector(e),this.sub(fo)}reflect(e){return this.sub(fo.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let n=this.dot(e)/t;return Math.acos(K(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,n=this.y-e.y,r=this.z-e.z;return t*t+n*n+r*r}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){let r=Math.sin(t)*e;return this.x=r*Math.sin(n),this.y=Math.cos(t)*e,this.z=r*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),r=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=r,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},fo=new J,po=new uo,Y=class{static{this.prototype.isMatrix3=!0}constructor(e,t,n,r,i,a,o,s,c){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c)}set(e,t,n,r,i,a,o,s,c){let l=this.elements;return l[0]=e,l[1]=r,l[2]=o,l[3]=t,l[4]=i,l[5]=s,l[6]=n,l[7]=a,l[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[3],s=n[6],c=n[1],l=n[4],u=n[7],d=n[2],f=n[5],p=n[8],m=r[0],h=r[3],g=r[6],_=r[1],v=r[4],y=r[7],b=r[2],x=r[5],S=r[8];return i[0]=a*m+o*_+s*b,i[3]=a*h+o*v+s*x,i[6]=a*g+o*y+s*S,i[1]=c*m+l*_+u*b,i[4]=c*h+l*v+u*x,i[7]=c*g+l*y+u*S,i[2]=d*m+f*_+p*b,i[5]=d*h+f*v+p*x,i[8]=d*g+f*y+p*S,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8];return t*a*l-t*o*c-n*i*l+n*o*s+r*i*c-r*a*s}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=l*a-o*c,d=o*s-l*i,f=c*i-a*s,p=t*u+n*d+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return e[0]=u*m,e[1]=(r*c-l*n)*m,e[2]=(o*n-r*a)*m,e[3]=d*m,e[4]=(l*t-r*s)*m,e[5]=(r*i-o*t)*m,e[6]=f*m,e[7]=(n*s-c*t)*m,e[8]=(a*t-n*i)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,r,i,a,o){let s=Math.cos(i),c=Math.sin(i);return this.set(n*s,n*c,-n*(s*a+c*o)+a+e,-r*c,r*s,-r*(-c*a+s*o)+o+t,0,0,1),this}scale(e,t){return Ca(`Matrix3: .scale() is deprecated. Use .makeScale() instead.`),this.premultiply(mo.makeScale(e,t)),this}rotate(e){return Ca(`Matrix3: .rotate() is deprecated. Use .makeRotation() instead.`),this.premultiply(mo.makeRotation(-e)),this}translate(e,t){return Ca(`Matrix3: .translate() is deprecated. Use .makeTranslation() instead.`),this.premultiply(mo.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<9;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}},mo=new Y,ho=new Y().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),go=new Y().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715),_o=function(){let e={enabled:!0,workingColorSpace:ua,spaces:{},convert:function(e,t,n){return this.enabled===!1||t===n||!t||!n||(this.spaces[t].transfer===`srgb`&&(e.r=vo(e.r),e.g=vo(e.g),e.b=vo(e.b)),this.spaces[t].primaries!==this.spaces[n].primaries&&(e.applyMatrix3(this.spaces[t].toXYZ),e.applyMatrix3(this.spaces[n].fromXYZ)),this.spaces[n].transfer===`srgb`&&(e.r=yo(e.r),e.g=yo(e.g),e.b=yo(e.b))),e},workingToColorSpace:function(e,t){return this.convert(e,this.workingColorSpace,t)},colorSpaceToWorking:function(e,t){return this.convert(e,t,this.workingColorSpace)},getPrimaries:function(e){return this.spaces[e].primaries},getTransfer:function(e){return e===``?da:this.spaces[e].transfer},getToneMappingMode:function(e){return this.spaces[e].outputColorSpaceConfig.toneMappingMode||`standard`},getLuminanceCoefficients:function(e,t=this.workingColorSpace){return e.fromArray(this.spaces[t].luminanceCoefficients)},define:function(e){Object.assign(this.spaces,e)},_getMatrix:function(e,t,n){return e.copy(this.spaces[n].fromXYZ).multiply(this.spaces[t].toXYZ)},_getDrawingBufferColorSpace:function(e){return this.spaces[e].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(e=this.workingColorSpace){return this.spaces[e].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],n=[.2126,.7152,.0722],r=[.3127,.329];return e.define({[ua]:{primaries:t,whitePoint:r,transfer:da,toXYZ:ho,fromXYZ:go,luminanceCoefficients:n,workingColorSpaceConfig:{unpackColorSpace:la},outputColorSpaceConfig:{drawingBufferColorSpace:la}},[la]:{primaries:t,whitePoint:r,transfer:fa,toXYZ:ho,fromXYZ:go,luminanceCoefficients:n,outputColorSpaceConfig:{drawingBufferColorSpace:la}}}),e}();function vo(e){return e<.04045?e*.0773993808:(e*.9478672986+.0521327014)**2.4}function yo(e){return e<.0031308?e*12.92:1.055*e**.41666-.055}var bo,xo=class{static getDataURL(e,t=`image/png`){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>`u`)return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{bo===void 0&&(bo=va(`canvas`)),bo.width=e.width,bo.height=e.height;let t=bo.getContext(`2d`);e instanceof ImageData?t.putImageData(e,0,0):t.drawImage(e,0,0,e.width,e.height),n=bo}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap){let t=va(`canvas`);t.width=e.width,t.height=e.height;let n=t.getContext(`2d`);n.drawImage(e,0,0,e.width,e.height);let r=n.getImageData(0,0,e.width,e.height),i=r.data;for(let e=0;e<i.length;e++)i[e]=vo(i[e]/255)*255;return n.putImageData(r,0,0),t}if(e.data){let t=e.data.slice(0);for(let e=0;e<t.length;e++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[e]=Math.floor(vo(t[e]/255)*255):t[e]=vo(t[e]);return{data:t,width:e.width,height:e.height}}return W(`ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied.`),e}},So=0,Co=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:So++}),this.uuid=ro(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<`u`&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<`u`&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t===null?e.set(0,0,0):e.set(t.width||0,t.height||0,t.depth||0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let n={uuid:this.uuid,url:``},r=this.data;if(r!==null){let e;if(Array.isArray(r)){e=[];for(let t=0,n=r.length;t<n;t++)r[t].isDataTexture?e.push(wo(r[t].image)):e.push(wo(r[t]))}else e=wo(r);n.url=e}return t||(e.images[this.uuid]=n),n}};function wo(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap?xo.getDataURL(e):e.data?{data:Array.from(e.data),width:e.width,height:e.height,type:e.data.constructor.name}:(W(`Texture: Unable to serialize Texture.`),{})}var To=0,Eo=new J,es=class e extends Ea{constructor(t=e.DEFAULT_IMAGE,n=e.DEFAULT_MAPPING,r=hn,i=hn,a=bn,o=Sn,s=dr,c=Cn,l=e.DEFAULT_ANISOTROPY,u=``){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:To++}),this.uuid=ro(),this.name=``,this.source=new Co(t),this.mipmaps=[],this.mapping=n,this.channel=0,this.wrapS=r,this.wrapT=i,this.magFilter=a,this.minFilter=o,this.anisotropy=l,this.format=s,this.internalFormat=null,this.type=c,this.offset=new q(0,0),this.repeat=new q(1,1),this.center=new q(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Y,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Eo).x}get height(){return this.source.getSize(Eo).y}get depth(){return this.source.getSize(Eo).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let n=e[t];if(n===void 0){W(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?W(`Texture.setValues(): property '${t}' does not exist.`):r&&n&&r.isVector2&&n.isVector2||r&&n&&r.isVector3&&n.isVector3||r&&n&&r.isMatrix3&&n.isMatrix3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let n={metadata:{version:4.7,type:`Texture`,generator:`Texture.toJSON`},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:`dispose`})}transformUv(e){if(this.mapping!==300)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case mn:e.x-=Math.floor(e.x);break;case hn:e.x=e.x<0?0:1;break;case gn:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x-=Math.floor(e.x)}if(e.y<0||e.y>1)switch(this.wrapT){case mn:e.y-=Math.floor(e.y);break;case hn:e.y=e.y<0?0:1;break;case gn:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y-=Math.floor(e.y)}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};es.DEFAULT_IMAGE=null,es.DEFAULT_MAPPING=300,es.DEFAULT_ANISOTROPY=1;var ts=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,n=0,r=1){this.x=e,this.y=t,this.z=n,this.w=r}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,r){return this.x=e,this.y=t,this.z=n,this.w=r,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw Error(`THREE.Vector4: index is out of range: `+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw Error(`THREE.Vector4: index is out of range: `+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w===void 0?1:e.w,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,n=this.y,r=this.z,i=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*r+a[12]*i,this.y=a[1]*t+a[5]*n+a[9]*r+a[13]*i,this.z=a[2]*t+a[6]*n+a[10]*r+a[14]*i,this.w=a[3]*t+a[7]*n+a[11]*r+a[15]*i,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,r,i,a=.01,o=.1,s=e.elements,c=s[0],l=s[4],u=s[8],d=s[1],f=s[5],p=s[9],m=s[2],h=s[6],g=s[10];if(Math.abs(l-d)<a&&Math.abs(u-m)<a&&Math.abs(p-h)<a){if(Math.abs(l+d)<o&&Math.abs(u+m)<o&&Math.abs(p+h)<o&&Math.abs(c+f+g-3)<o)return this.set(1,0,0,0),this;t=Math.PI;let e=(c+1)/2,s=(f+1)/2,_=(g+1)/2,v=(l+d)/4,y=(u+m)/4,b=(p+h)/4;return e>s&&e>_?e<a?(n=0,i=r=.707106781):(n=Math.sqrt(e),r=v/n,i=y/n):s>_?s<a?(n=.707106781,r=0,i=.707106781):(r=Math.sqrt(s),n=v/r,i=b/r):_<a?(r=n=.707106781,i=0):(i=Math.sqrt(_),n=y/i,r=b/i),this.set(n,r,i,t),this}let _=Math.sqrt((h-p)*(h-p)+(u-m)*(u-m)+(d-l)*(d-l));return Math.abs(_)<.001&&(_=1),this.x=(h-p)/_,this.y=(u-m)/_,this.z=(d-l)/_,this.w=Math.acos((c+f+g-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=K(this.x,e.x,t.x),this.y=K(this.y,e.y,t.y),this.z=K(this.z,e.z,t.z),this.w=K(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=K(this.x,e,t),this.y=K(this.y,e,t),this.z=K(this.z,e,t),this.w=K(this.w,e,t),this}clampLength(e,t){let n=this.length();return this.divideScalar(n||1).multiplyScalar(K(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},ns=class extends Ea{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:bn,depthBuffer:!0,stencilBuffer:!1,resolveColorBuffer:!0,resolveDepthBuffer:!0,resolveStencilBuffer:!0,storeMultisampledColorBuffer:!0,storeMultisampledDepthBuffer:!0,storeMultisampledStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1,useArrayDepthTexture:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new ts(0,0,e,t),this.scissorTest=!1,this.viewport=new ts(0,0,e,t),this.textures=[];let r=n.count;for(let i=0;i<r;i++)this.textures[i]=new es({width:e,height:t,depth:n.depth}),this.textures[i].isRenderTargetTexture=!0,this.textures[i].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveColorBuffer=n.resolveColorBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.storeMultisampledColorBuffer=n.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=n.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=n.storeMultisampledStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview,this.useArrayDepthTexture=n.useArrayDepthTexture}_setTextureOptions(e={}){let t={minFilter:bn,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.mipmapsAutoUpdate!==void 0&&(t.mipmapsAutoUpdate=e.mipmapsAutoUpdate),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let e=0;e<this.textures.length;e++)this.textures[e].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&this._depthTexture.renderTarget===this&&(this._depthTexture.renderTarget=null),e!==null&&e.renderTarget===null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let r=0,i=this.textures.length;r<i;r++)this.textures[r].image.width=e,this.textures[r].image.height=t,this.textures[r].image.depth=n,this.textures[r].isData3DTexture!==!0&&(this.textures[r].isArrayTexture=this.textures[r].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;let n=Object.assign({},e.textures[t].image);this.textures[t].source=new Co(n)}if(this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveColorBuffer=e.resolveColorBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,this.storeMultisampledColorBuffer=e.storeMultisampledColorBuffer,this.storeMultisampledDepthBuffer=e.storeMultisampledDepthBuffer,this.storeMultisampledStencilBuffer=e.storeMultisampledStencilBuffer,e.depthTexture!==null){if(e.depthTexture.renderTarget===e){let t=e.depthTexture.clone();t.renderTarget=null,this.depthTexture=t}else this.depthTexture=e.depthTexture}else this.depthTexture=null;return this.samples=e.samples,this.multiview=e.multiview,this.useArrayDepthTexture=e.useArrayDepthTexture,this}dispose(){this.dispatchEvent({type:`dispose`})}},rs=class extends ns{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}},is=class extends es{constructor(e=null,t=1,n=1,r=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=_n,this.minFilter=_n,this.wrapR=hn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}},as=class extends es{constructor(e=null,t=1,n=1,r=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:r},this.magFilter=_n,this.minFilter=_n,this.wrapR=hn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}copy(e){return super.copy(e),this.wrapR=e.wrapR,this}},X=class e{static{this.prototype.isMatrix4=!0}constructor(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h)}set(e,t,n,r,i,a,o,s,c,l,u,d,f,p,m,h){let g=this.elements;return g[0]=e,g[4]=t,g[8]=n,g[12]=r,g[1]=i,g[5]=a,g[9]=o,g[13]=s,g[2]=c,g[6]=l,g[10]=u,g[14]=d,g[3]=f,g[7]=p,g[11]=m,g[15]=h,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new e().fromArray(this.elements)}copy(e){let t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){let t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,n=e.elements,r=1/os.setFromMatrixColumn(e,0).length(),i=1/os.setFromMatrixColumn(e,1).length(),a=1/os.setFromMatrixColumn(e,2).length();return t[0]=n[0]*r,t[1]=n[1]*r,t[2]=n[2]*r,t[3]=0,t[4]=n[4]*i,t[5]=n[5]*i,t[6]=n[6]*i,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,n=e.x,r=e.y,i=e.z,a=Math.cos(n),o=Math.sin(n),s=Math.cos(r),c=Math.sin(r),l=Math.cos(i),u=Math.sin(i);if(e.order===`XYZ`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=-s*u,t[8]=c,t[1]=n+r*c,t[5]=e-i*c,t[9]=-o*s,t[2]=i-e*c,t[6]=r+n*c,t[10]=a*s}else if(e.order===`YXZ`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e+i*o,t[4]=r*o-n,t[8]=a*c,t[1]=a*u,t[5]=a*l,t[9]=-o,t[2]=n*o-r,t[6]=i+e*o,t[10]=a*s}else if(e.order===`ZXY`){let e=s*l,n=s*u,r=c*l,i=c*u;t[0]=e-i*o,t[4]=-a*u,t[8]=r+n*o,t[1]=n+r*o,t[5]=a*l,t[9]=i-e*o,t[2]=-a*c,t[6]=o,t[10]=a*s}else if(e.order===`ZYX`){let e=a*l,n=a*u,r=o*l,i=o*u;t[0]=s*l,t[4]=r*c-n,t[8]=e*c+i,t[1]=s*u,t[5]=i*c+e,t[9]=n*c-r,t[2]=-c,t[6]=o*s,t[10]=a*s}else if(e.order===`YZX`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=i-e*u,t[8]=r*u+n,t[1]=u,t[5]=a*l,t[9]=-o*l,t[2]=-c*l,t[6]=n*u+r,t[10]=e-i*u}else if(e.order===`XZY`){let e=a*s,n=a*c,r=o*s,i=o*c;t[0]=s*l,t[4]=-u,t[8]=c*l,t[1]=e*u+i,t[5]=a*l,t[9]=n*u-r,t[2]=r*u-n,t[6]=o*l,t[10]=i*u+e}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(cs,e,ls)}lookAt(e,t,n){let r=this.elements;return fs.subVectors(e,t),fs.lengthSq()===0&&(fs.z=1),fs.normalize(),us.crossVectors(n,fs),us.lengthSq()===0&&(Math.abs(n.z)===1?fs.x+=1e-4:fs.z+=1e-4,fs.normalize(),us.crossVectors(n,fs)),us.normalize(),ds.crossVectors(fs,us),r[0]=us.x,r[4]=ds.x,r[8]=fs.x,r[1]=us.y,r[5]=ds.y,r[9]=fs.y,r[2]=us.z,r[6]=ds.z,r[10]=fs.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let n=e.elements,r=t.elements,i=this.elements,a=n[0],o=n[4],s=n[8],c=n[12],l=n[1],u=n[5],d=n[9],f=n[13],p=n[2],m=n[6],h=n[10],g=n[14],_=n[3],v=n[7],y=n[11],b=n[15],x=r[0],S=r[4],C=r[8],w=r[12],T=r[1],E=r[5],D=r[9],O=r[13],k=r[2],A=r[6],j=r[10],M=r[14],N=r[3],P=r[7],F=r[11],ee=r[15];return i[0]=a*x+o*T+s*k+c*N,i[4]=a*S+o*E+s*A+c*P,i[8]=a*C+o*D+s*j+c*F,i[12]=a*w+o*O+s*M+c*ee,i[1]=l*x+u*T+d*k+f*N,i[5]=l*S+u*E+d*A+f*P,i[9]=l*C+u*D+d*j+f*F,i[13]=l*w+u*O+d*M+f*ee,i[2]=p*x+m*T+h*k+g*N,i[6]=p*S+m*E+h*A+g*P,i[10]=p*C+m*D+h*j+g*F,i[14]=p*w+m*O+h*M+g*ee,i[3]=_*x+v*T+y*k+b*N,i[7]=_*S+v*E+y*A+b*P,i[11]=_*C+v*D+y*j+b*F,i[15]=_*w+v*O+y*M+b*ee,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[12],a=e[1],o=e[5],s=e[9],c=e[13],l=e[2],u=e[6],d=e[10],f=e[14],p=e[3],m=e[7],h=e[11],g=e[15],_=s*f-c*d,v=o*f-c*u,y=o*d-s*u,b=a*f-c*l,x=a*d-s*l,S=a*u-o*l;return t*(m*_-h*v+g*y)-n*(p*_-h*b+g*x)+r*(p*v-m*b+g*S)-i*(p*y-m*x+h*S)}determinantAffine(){let e=this.elements,t=e[0],n=e[4],r=e[8],i=e[1],a=e[5],o=e[9],s=e[2],c=e[6],l=e[10];return t*(a*l-o*c)-n*(i*l-o*s)+r*(i*c-a*s)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){let r=this.elements;return e.isVector3?(r[12]=e.x,r[13]=e.y,r[14]=e.z):(r[12]=e,r[13]=t,r[14]=n),this}invert(){let e=this.elements,t=e[0],n=e[1],r=e[2],i=e[3],a=e[4],o=e[5],s=e[6],c=e[7],l=e[8],u=e[9],d=e[10],f=e[11],p=e[12],m=e[13],h=e[14],g=e[15],_=t*o-n*a,v=t*s-r*a,y=t*c-i*a,b=n*s-r*o,x=n*c-i*o,S=r*c-i*s,C=l*m-u*p,w=l*h-d*p,T=l*g-f*p,E=u*h-d*m,D=u*g-f*m,O=d*g-f*h,k=_*O-v*D+y*E+b*T-x*w+S*C;if(k===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let A=1/k;return e[0]=(o*O-s*D+c*E)*A,e[1]=(r*D-n*O-i*E)*A,e[2]=(m*S-h*x+g*b)*A,e[3]=(d*x-u*S-f*b)*A,e[4]=(s*T-a*O-c*w)*A,e[5]=(t*O-r*T+i*w)*A,e[6]=(h*y-p*S-g*v)*A,e[7]=(l*S-d*y+f*v)*A,e[8]=(a*D-o*T+c*C)*A,e[9]=(n*T-t*D-i*C)*A,e[10]=(p*x-m*y+g*_)*A,e[11]=(u*y-l*x-f*_)*A,e[12]=(o*w-a*E-s*C)*A,e[13]=(t*E-n*w+r*C)*A,e[14]=(m*v-p*b-h*_)*A,e[15]=(l*b-u*v+d*_)*A,this}scale(e){let t=this.elements,n=e.x,r=e.y,i=e.z;return t[0]*=n,t[4]*=r,t[8]*=i,t[1]*=n,t[5]*=r,t[9]*=i,t[2]*=n,t[6]*=r,t[10]*=i,t[3]*=n,t[7]*=r,t[11]*=i,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],r=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,r))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let n=Math.cos(t),r=Math.sin(t),i=1-n,a=e.x,o=e.y,s=e.z,c=i*a,l=i*o;return this.set(c*a+n,c*o-r*s,c*s+r*o,0,c*o+r*s,l*o+n,l*s-r*a,0,c*s-r*o,l*s+r*a,i*s*s+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,r,i,a){return this.set(1,n,i,0,e,1,a,0,t,r,1,0,0,0,0,1),this}compose(e,t,n){let r=this.elements,i=t._x,a=t._y,o=t._z,s=t._w,c=i+i,l=a+a,u=o+o,d=i*c,f=i*l,p=i*u,m=a*l,h=a*u,g=o*u,_=s*c,v=s*l,y=s*u,b=n.x,x=n.y,S=n.z;return r[0]=(1-(m+g))*b,r[1]=(f+y)*b,r[2]=(p-v)*b,r[3]=0,r[4]=(f-y)*x,r[5]=(1-(d+g))*x,r[6]=(h+_)*x,r[7]=0,r[8]=(p+v)*S,r[9]=(h-_)*S,r[10]=(1-(d+m))*S,r[11]=0,r[12]=e.x,r[13]=e.y,r[14]=e.z,r[15]=1,this}decompose(e,t,n){let r=this.elements;e.x=r[12],e.y=r[13],e.z=r[14];let i=this.determinantAffine();if(i===0)return n.set(1,1,1),t.identity(),this;let a=os.set(r[0],r[1],r[2]).length(),o=os.set(r[4],r[5],r[6]).length(),s=os.set(r[8],r[9],r[10]).length();i<0&&(a=-a),ss.copy(this);let c=1/a,l=1/o,u=1/s;return ss.elements[0]*=c,ss.elements[1]*=c,ss.elements[2]*=c,ss.elements[4]*=l,ss.elements[5]*=l,ss.elements[6]*=l,ss.elements[8]*=u,ss.elements[9]*=u,ss.elements[10]*=u,t.setFromRotationMatrix(ss),n.x=a,n.y=o,n.z=s,this}makePerspective(e,t,n,r,i,a,o=ha,s=!1){let c=this.elements,l=2*i/(t-e),u=2*i/(n-r),d=(t+e)/(t-e),f=(n+r)/(n-r),p,m;if(s)p=i/(a-i),m=a*i/(a-i);else if(o===2e3)p=-(a+i)/(a-i),m=-2*a*i/(a-i);else if(o===2001)p=-a/(a-i),m=-a*i/(a-i);else throw Error(`THREE.Matrix4.makePerspective(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=d,c[12]=0,c[1]=0,c[5]=u,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(e,t,n,r,i,a,o=ha,s=!1){let c=this.elements,l=2/(t-e),u=2/(n-r),d=-(t+e)/(t-e),f=-(n+r)/(n-r),p,m;if(s)p=1/(a-i),m=a/(a-i);else if(o===2e3)p=-2/(a-i),m=-(a+i)/(a-i);else if(o===2001)p=-1/(a-i),m=-i/(a-i);else throw Error(`THREE.Matrix4.makeOrthographic(): Invalid coordinate system: `+o);return c[0]=l,c[4]=0,c[8]=0,c[12]=d,c[1]=0,c[5]=u,c[9]=0,c[13]=f,c[2]=0,c[6]=0,c[10]=p,c[14]=m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(e){let t=this.elements,n=e.elements;for(let e=0;e<16;e++)if(t[e]!==n[e])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){let n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}},os=new J,ss=new X,cs=new J(0,0,0),ls=new J(1,1,1),us=new J,ds=new J,fs=new J,ps=new X,ms=new uo,hs=class e{constructor(t=0,n=0,r=0,i=e.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=n,this._z=r,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,r=this._order){return this._x=e,this._y=t,this._z=n,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){let r=e.elements,i=r[0],a=r[4],o=r[8],s=r[1],c=r[5],l=r[9],u=r[2],d=r[6],f=r[10];switch(t){case`XYZ`:this._y=Math.asin(K(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-l,f),this._z=Math.atan2(-a,i)):(this._x=Math.atan2(d,c),this._z=0);break;case`YXZ`:this._x=Math.asin(-K(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(o,f),this._z=Math.atan2(s,c)):(this._y=Math.atan2(-u,i),this._z=0);break;case`ZXY`:this._x=Math.asin(K(d,-1,1)),Math.abs(d)<.9999999?(this._y=Math.atan2(-u,f),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(s,i));break;case`ZYX`:this._y=Math.asin(-K(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(d,f),this._z=Math.atan2(s,i)):(this._x=0,this._z=Math.atan2(-a,c));break;case`YZX`:this._z=Math.asin(K(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-l,c),this._y=Math.atan2(-u,i)):(this._x=0,this._y=Math.atan2(o,f));break;case`XZY`:this._z=Math.asin(-K(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(d,c),this._y=Math.atan2(o,i)):(this._x=Math.atan2(-l,f),this._y=0);break;default:W(`Euler: .setFromRotationMatrix() encountered an unknown order: `+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return ps.makeRotationFromQuaternion(e),this.setFromRotationMatrix(ps,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return ms.setFromEuler(this),this.setFromQuaternion(ms,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};hs.DEFAULT_ORDER=`XYZ`;var gs=class{constructor(){this.mask=1}set(e){this.mask=1<<e>>>0}enable(e){this.mask|=1<<e}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e}disable(e){this.mask&=~(1<<e)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return!!(this.mask&1<<e)}},_s=0,vs=new J,ys=new uo,bs=new X,xs=new J,Ss=new J,Cs=new J,ws=new uo,Ts=new J(1,0,0),Es=new J(0,1,0),ec=new J(0,0,1),tc={type:`added`},nc={type:`removed`},rc={type:`childadded`,child:null},ic={type:`childremoved`,child:null},ac=class e extends Ea{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:_s++}),this.uuid=ro(),this.name=``,this.type=`Object3D`,this.parent=null,this.children=[],this.up=e.DEFAULT_UP.clone();let t=new J,n=new hs,r=new uo,i=new J(1,1,1);n._onChange(function(){r.setFromEuler(n,!1)}),r._onChange(function(){n.setFromQuaternion(r,void 0,!1)}),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:n},quaternion:{configurable:!0,enumerable:!0,value:r},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new X},normalMatrix:{value:new Y}}),this.matrix=new X,this.matrixWorld=new X,this.matrixAutoUpdate=e.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=e.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new gs,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return ys.setFromAxisAngle(e,t),this.quaternion.multiply(ys),this}rotateOnWorldAxis(e,t){return ys.setFromAxisAngle(e,t),this.quaternion.premultiply(ys),this}rotateX(e){return this.rotateOnAxis(Ts,e)}rotateY(e){return this.rotateOnAxis(Es,e)}rotateZ(e){return this.rotateOnAxis(ec,e)}translateOnAxis(e,t){return vs.copy(e).applyQuaternion(this.quaternion),this.position.add(vs.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(Ts,e)}translateY(e){return this.translateOnAxis(Es,e)}translateZ(e){return this.translateOnAxis(ec,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(bs.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?xs.copy(e):xs.set(e,t,n);let r=this.parent;this.updateWorldMatrix(!0,!1),Ss.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?bs.lookAt(Ss,xs,this.up):bs.lookAt(xs,Ss,this.up),this.quaternion.setFromRotationMatrix(bs),r&&(bs.extractRotation(r.matrixWorld),ys.setFromRotationMatrix(bs),this.quaternion.premultiply(ys.invert()))}add(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return e===this?(G(`Object3D.add: object can't be added as a child of itself.`,e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(tc),rc.child=e,this.dispatchEvent(rc),rc.child=null):G(`Object3D.add: object not an instance of THREE.Object3D.`,e),this)}remove(e){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.remove(arguments[e]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(nc),ic.child=e,this.dispatchEvent(ic),ic.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),bs.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),bs.multiply(e.parent.matrixWorld)),e.applyMatrix4(bs),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(tc),rc.child=e,this.dispatchEvent(rc),rc.child=null,this}getObjectById(e){return this.getObjectByProperty(`id`,e)}getObjectByName(e){return this.getObjectByProperty(`name`,e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,r=this.children.length;n<r;n++){let r=this.children[n].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);let r=this.children;for(let i=0,a=r.length;i<a;i++)r[i].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ss,e,Cs),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Ss,ws,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,n=e.y,r=e.z,i=this.matrix.elements;i[12]+=t-i[0]*t-i[4]*n-i[8]*r,i[13]+=n-i[1]*t-i[5]*n-i[9]*r,i[14]+=r-i[2]*t-i[6]*n-i[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let n=0,r=t.length;n<r;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t,n=!1){let r=this.parent;if(e===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),t===!0){let e=this.children;for(let t=0,r=e.length;t<r;t++)e[t].updateWorldMatrix(!1,!0,n)}}toJSON(e){let t=e===void 0||typeof e==`string`,n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:`Object`,generator:`Object3D.toJSON`});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type=`InstancedMesh`,r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type=`BatchedMesh`,r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(e=>({...e,boundingBox:e.boundingBox?e.boundingBox.toJSON():void 0,boundingSphere:e.boundingSphere?e.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(e=>({...e})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(e),r.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function i(t,n){return t[n.uuid]===void 0&&(t[n.uuid]=n.toJSON(e)),n.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=i(e.geometries,this.geometry);let t=this.geometry.parameters;if(t!==void 0&&t.shapes!==void 0){let n=t.shapes;if(Array.isArray(n))for(let t=0,r=n.length;t<r;t++){let r=n[t];i(e.shapes,r)}else i(e.shapes,n)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(i(e.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0){if(Array.isArray(this.material)){let t=[];for(let n=0,r=this.material.length;n<r;n++)t.push(i(e.materials,this.material[n]));r.material=t}else r.material=i(e.materials,this.material)}if(this.children.length>0){r.children=[];for(let t=0;t<this.children.length;t++)r.children.push(this.children[t].toJSON(e).object)}if(this.animations.length>0){r.animations=[];for(let t=0;t<this.animations.length;t++){let n=this.animations[t];r.animations.push(i(e.animations,n))}}if(t){let t=a(e.geometries),r=a(e.materials),i=a(e.textures),o=a(e.images),s=a(e.shapes),c=a(e.skeletons),l=a(e.animations),u=a(e.nodes);t.length>0&&(n.geometries=t),r.length>0&&(n.materials=r),i.length>0&&(n.textures=i),o.length>0&&(n.images=o),s.length>0&&(n.shapes=s),c.length>0&&(n.skeletons=c),l.length>0&&(n.animations=l),u.length>0&&(n.nodes=u)}return n.object=r,n;function a(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot===null?null:e.pivot.clone(),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let t=0;t<e.children.length;t++){let n=e.children[t];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:`dispose`})}};ac.DEFAULT_UP=new J(0,1,0),ac.DEFAULT_MATRIX_AUTO_UPDATE=!0,ac.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var oc=class extends ac{constructor(){super(),this.isGroup=!0,this.type=`Group`}},sc={type:`move`},cc=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new oc,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new oc,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new J,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new J),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new oc,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new J,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new J,this._grip.eventsEnabled=!1),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){let t=this._hand;if(t)for(let n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:`connected`,data:e}),this}disconnect(e){return this.dispatchEvent({type:`disconnected`,data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let r=null,i=null,a=null,o=this._targetRay,s=this._grip,c=this._hand;if(e&&t.session.visibilityState!==`visible-blurred`){if(c&&e.hand){a=!0;for(let r of e.hand.values()){let e=t.getJointPose(r,n),i=this._getHandJoint(c,r);e!==null&&(i.matrix.fromArray(e.transform.matrix),i.matrix.decompose(i.position,i.quaternion,i.scale),i.matrixWorldNeedsUpdate=!0,i.jointRadius=e.radius),i.visible=e!==null}let r=c.joints[`index-finger-tip`],i=c.joints[`thumb-tip`],o=r.position.distanceTo(i.position);c.inputState.pinching&&o>.025?(c.inputState.pinching=!1,this.dispatchEvent({type:`pinchend`,handedness:e.handedness,target:this})):!c.inputState.pinching&&o<=.015&&(c.inputState.pinching=!0,this.dispatchEvent({type:`pinchstart`,handedness:e.handedness,target:this}))}else s!==null&&e.gripSpace&&(i=t.getPose(e.gripSpace,n))!==null&&(s.matrix.fromArray(i.transform.matrix),s.matrix.decompose(s.position,s.quaternion,s.scale),s.matrixWorldNeedsUpdate=!0,i.linearVelocity?(s.hasLinearVelocity=!0,s.linearVelocity.copy(i.linearVelocity)):s.hasLinearVelocity=!1,i.angularVelocity?(s.hasAngularVelocity=!0,s.angularVelocity.copy(i.angularVelocity)):s.hasAngularVelocity=!1,s.eventsEnabled&&s.dispatchEvent({type:`gripUpdated`,data:e,target:this}));o!==null&&((r=t.getPose(e.targetRaySpace,n))===null&&i!==null&&(r=i),r!==null&&(o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.matrixWorldNeedsUpdate=!0,r.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(r.linearVelocity)):o.hasLinearVelocity=!1,r.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(r.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(sc)))}return o!==null&&(o.visible=r!==null),s!==null&&(s.visible=i!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){let n=new oc;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}},lc={aliceblue:0xf0f8ff,antiquewhite:0xfaebd7,aqua:65535,aquamarine:8388564,azure:0xf0ffff,beige:0xf5f5dc,bisque:0xffe4c4,black:0,blanchedalmond:0xffebcd,blue:255,blueviolet:9055202,brown:0xa52a2a,burlywood:0xdeb887,cadetblue:6266528,chartreuse:8388352,chocolate:0xd2691e,coral:0xff7f50,cornflowerblue:6591981,cornsilk:0xfff8dc,crimson:0xdc143c,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:0xb8860b,darkgray:0xa9a9a9,darkgreen:25600,darkgrey:0xa9a9a9,darkkhaki:0xbdb76b,darkmagenta:9109643,darkolivegreen:5597999,darkorange:0xff8c00,darkorchid:0x9932cc,darkred:9109504,darksalmon:0xe9967a,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:0xff1493,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:0xb22222,floralwhite:0xfffaf0,forestgreen:2263842,fuchsia:0xff00ff,gainsboro:0xdcdcdc,ghostwhite:0xf8f8ff,gold:0xffd700,goldenrod:0xdaa520,gray:8421504,green:32768,greenyellow:0xadff2f,grey:8421504,honeydew:0xf0fff0,hotpink:0xff69b4,indianred:0xcd5c5c,indigo:4915330,ivory:0xfffff0,khaki:0xf0e68c,lavender:0xe6e6fa,lavenderblush:0xfff0f5,lawngreen:8190976,lemonchiffon:0xfffacd,lightblue:0xadd8e6,lightcoral:0xf08080,lightcyan:0xe0ffff,lightgoldenrodyellow:0xfafad2,lightgray:0xd3d3d3,lightgreen:9498256,lightgrey:0xd3d3d3,lightpink:0xffb6c1,lightsalmon:0xffa07a,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:0xb0c4de,lightyellow:0xffffe0,lime:65280,limegreen:3329330,linen:0xfaf0e6,magenta:0xff00ff,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:0xba55d3,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:0xc71585,midnightblue:1644912,mintcream:0xf5fffa,mistyrose:0xffe4e1,moccasin:0xffe4b5,navajowhite:0xffdead,navy:128,oldlace:0xfdf5e6,olive:8421376,olivedrab:7048739,orange:0xffa500,orangered:0xff4500,orchid:0xda70d6,palegoldenrod:0xeee8aa,palegreen:0x98fb98,paleturquoise:0xafeeee,palevioletred:0xdb7093,papayawhip:0xffefd5,peachpuff:0xffdab9,peru:0xcd853f,pink:0xffc0cb,plum:0xdda0dd,powderblue:0xb0e0e6,purple:8388736,rebeccapurple:6697881,red:0xff0000,rosybrown:0xbc8f8f,royalblue:4286945,saddlebrown:9127187,salmon:0xfa8072,sandybrown:0xf4a460,seagreen:3050327,seashell:0xfff5ee,sienna:0xa0522d,silver:0xc0c0c0,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:0xfffafa,springgreen:65407,steelblue:4620980,tan:0xd2b48c,teal:32896,thistle:0xd8bfd8,tomato:0xff6347,turquoise:4251856,violet:0xee82ee,wheat:0xf5deb3,white:0xffffff,whitesmoke:0xf5f5f5,yellow:0xffff00,yellowgreen:0x9acd32},uc={h:0,s:0,l:0},dc={h:0,s:0,l:0};function fc(e,t,n){return n<0&&(n+=1),n>1&&--n,n<1/6?e+(t-e)*6*n:n<.5?t:n<2/3?e+(t-e)*6*(2/3-n):e}var pc=class{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){let t=e;t&&t.isColor?this.copy(t):typeof t==`number`?this.setHex(t):typeof t==`string`&&this.setStyle(t)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=la){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,_o.colorSpaceToWorking(this,t),this}setRGB(e,t,n,r=_o.workingColorSpace){return this.r=e,this.g=t,this.b=n,_o.colorSpaceToWorking(this,r),this}setHSL(e,t,n,r=_o.workingColorSpace){if(e=io(e,1),t=K(t,0,1),n=K(n,0,1),t===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+t):n+t-n*t,i=2*n-r;this.r=fc(i,r,e+1/3),this.g=fc(i,r,e),this.b=fc(i,r,e-1/3)}return _o.colorSpaceToWorking(this,r),this}setStyle(e,t=la){function n(t){t!==void 0&&parseFloat(t)<1&&W(`Color: Alpha component of `+e+` will be ignored.`)}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(e)){let i,a=r[1],o=r[2];switch(a){case`rgb`:case`rgba`:if(i=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(255,parseInt(i[1],10))/255,Math.min(255,parseInt(i[2],10))/255,Math.min(255,parseInt(i[3],10))/255,t);if(i=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setRGB(Math.min(100,parseFloat(i[1]))/100,Math.min(100,parseFloat(i[2]))/100,Math.min(100,parseFloat(i[3]))/100,t);break;case`hsl`:case`hsla`:if(i=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return n(i[4]),this.setHSL(parseFloat(i[1])/360,parseFloat(i[2])/100,parseFloat(i[3])/100,t);break;default:W(`Color: Unknown color model `+e)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(e)){let n=r[1],i=n.length;if(i===3)return this.setRGB(parseInt(n.charAt(0),16)/15,parseInt(n.charAt(1),16)/15,parseInt(n.charAt(2),16)/15,t);if(i===6)return this.setHex(parseInt(n,16),t);W(`Color: Invalid hex color `+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=la){let n=lc[e.toLowerCase()];return n===void 0?W(`Color: Unknown color `+e):this.setHex(n,t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=vo(e.r),this.g=vo(e.g),this.b=vo(e.b),this}copyLinearToSRGB(e){return this.r=yo(e.r),this.g=yo(e.g),this.b=yo(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=la){return _o.workingToColorSpace(mc.copy(this),e),Math.round(K(mc.r*255,0,255))*65536+Math.round(K(mc.g*255,0,255))*256+Math.round(K(mc.b*255,0,255))}getHexString(e=la){return(`000000`+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=_o.workingColorSpace){_o.workingToColorSpace(mc.copy(this),t);let n=mc.r,r=mc.g,i=mc.b,a=Math.max(n,r,i),o=Math.min(n,r,i),s,c,l=(o+a)/2;if(o===a)c=s=0;else{let e=a-o;switch(c=l<=.5?e/(a+o):e/(2-a-o),a){case n:s=(r-i)/e+(r<i?6:0);break;case r:s=(i-n)/e+2;break;case i:s=(n-r)/e+4}s/=6}return e.h=s,e.s=c,e.l=l,e}getRGB(e,t=_o.workingColorSpace){return _o.workingToColorSpace(mc.copy(this),t),e.r=mc.r,e.g=mc.g,e.b=mc.b,e}getStyle(e=la){_o.workingToColorSpace(mc.copy(this),e);let t=mc.r,n=mc.g,r=mc.b;return e===`srgb`?`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(r*255)})`:`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${r.toFixed(3)})`}offsetHSL(e,t,n){return this.getHSL(uc),this.setHSL(uc.h+e,uc.s+t,uc.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(uc),e.getHSL(dc);let n=ao(uc.h,dc.h,t),r=ao(uc.s,dc.s,t),i=ao(uc.l,dc.l,t);return this.setHSL(n,r,i),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,n=this.g,r=this.b,i=e.elements;return this.r=i[0]*t+i[3]*n+i[6]*r,this.g=i[1]*t+i[4]*n+i[7]*r,this.b=i[2]*t+i[5]*n+i[8]*r,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},mc=new pc;pc.NAMES=lc;var hc=class extends ac{constructor(){super(),this.isScene=!0,this.type=`Scene`,this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new hs,this.environmentIntensity=1,this.environmentRotation=new hs,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}copy(e,t){return super.copy(e,t),this.background=e.background===null?null:e.background.clone(),this.environment=e.environment===null?null:e.environment.clone(),this.fog=e.fog===null?null:e.fog.clone(),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),this.overrideMaterial=e.overrideMaterial===null?null:e.overrideMaterial.clone(),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){let t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),t.object.backgroundBlurriness=this.backgroundBlurriness,t.object.backgroundIntensity=this.backgroundIntensity,t.object.backgroundRotation=this.backgroundRotation.toArray(),t.object.environmentIntensity=this.environmentIntensity,t.object.environmentRotation=this.environmentRotation.toArray(),t}},gc=new J,_c=new J,vc=new J,yc=new J,bc=new J,xc=new J,Sc=new J,Cc=new J,wc=new J,Tc=new J,Ec=new ts,el=new ts,tl=new ts,nl=class e{constructor(e=new J,t=new J,n=new J){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,r){r.subVectors(n,t),gc.subVectors(e,t),r.cross(gc);let i=r.lengthSq();return i>0?r.multiplyScalar(1/Math.sqrt(i)):r.set(0,0,0)}static getBarycoord(e,t,n,r,i){gc.subVectors(r,t),_c.subVectors(n,t),vc.subVectors(e,t);let a=gc.dot(gc),o=gc.dot(_c),s=gc.dot(vc),c=_c.dot(_c),l=_c.dot(vc),u=a*c-o*o;if(u===0)return i.set(0,0,0),null;let d=1/u,f=(c*s-o*l)*d,p=(a*l-o*s)*d;return i.set(1-f-p,p,f)}static containsPoint(e,t,n,r){return this.getBarycoord(e,t,n,r,yc)!==null&&yc.x>=0&&yc.y>=0&&yc.x+yc.y<=1}static getInterpolation(e,t,n,r,i,a,o,s){return this.getBarycoord(e,t,n,r,yc)===null?(s.x=0,s.y=0,`z`in s&&(s.z=0),`w`in s&&(s.w=0),null):(s.setScalar(0),s.addScaledVector(i,yc.x),s.addScaledVector(a,yc.y),s.addScaledVector(o,yc.z),s)}static getInterpolatedAttribute(e,t,n,r,i,a){return Ec.setScalar(0),el.setScalar(0),tl.setScalar(0),Ec.fromBufferAttribute(e,t),el.fromBufferAttribute(e,n),tl.fromBufferAttribute(e,r),a.setScalar(0),a.addScaledVector(Ec,i.x),a.addScaledVector(el,i.y),a.addScaledVector(tl,i.z),a}static isFrontFacing(e,t,n,r){return gc.subVectors(n,t),_c.subVectors(e,t),gc.cross(_c).dot(r)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,r){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[r]),this}setFromAttributeAndIndices(e,t,n,r){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,r),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return gc.subVectors(this.c,this.b),_c.subVectors(this.a,this.b),gc.cross(_c).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return e.getNormal(this.a,this.b,this.c,t)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,n){return e.getBarycoord(t,this.a,this.b,this.c,n)}getInterpolation(t,n,r,i,a){return e.getInterpolation(t,this.a,this.b,this.c,n,r,i,a)}containsPoint(t){return e.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return e.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){let n=this.a,r=this.b,i=this.c,a,o;bc.subVectors(r,n),xc.subVectors(i,n),Cc.subVectors(e,n);let s=bc.dot(Cc),c=xc.dot(Cc);if(s<=0&&c<=0)return t.copy(n);wc.subVectors(e,r);let l=bc.dot(wc),u=xc.dot(wc);if(l>=0&&u<=l)return t.copy(r);let d=s*u-l*c;if(d<=0&&s>=0&&l<=0&&s-l>0)return a=s/(s-l),t.copy(n).addScaledVector(bc,a);Tc.subVectors(e,i);let f=bc.dot(Tc),p=xc.dot(Tc);if(p>=0&&f<=p)return t.copy(i);let m=f*c-s*p;if(m<=0&&c>=0&&p<=0)return o=c/(c-p),t.copy(n).addScaledVector(xc,o);let h=l*p-f*u;if(h<=0&&u-l>=0&&f-p>=0)return Sc.subVectors(i,r),o=(u-l)/(u-l+(f-p)),t.copy(r).addScaledVector(Sc,o);let g=1/(h+m+d);return a=m*g,o=d*g,t.copy(n).addScaledVector(bc,a).addScaledVector(xc,o)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}},rl=class{constructor(e=new J(1/0,1/0,1/0),t=new J(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(al.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(al.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let n=al.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let n=e.geometry;if(n!==void 0){let r=n.getAttribute(`position`);if(t===!0&&r!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let t=0,n=r.count;t<n;t++)e.isMesh===!0?e.getVertexPosition(t,al):al.fromBufferAttribute(r,t),al.applyMatrix4(e.matrixWorld),this.expandByPoint(al);else e.boundingBox===void 0?(n.boundingBox===null&&n.computeBoundingBox(),ol.copy(n.boundingBox)):(e.boundingBox===null&&e.computeBoundingBox(),ol.copy(e.boundingBox)),ol.applyMatrix4(e.matrixWorld),this.union(ol)}let r=e.children;for(let e=0,n=r.length;e<n;e++)this.expandByObject(r[e],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,al),al.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(pl),ml.subVectors(this.max,pl),sl.subVectors(e.a,pl),cl.subVectors(e.b,pl),ll.subVectors(e.c,pl),ul.subVectors(cl,sl),dl.subVectors(ll,cl),fl.subVectors(sl,ll);let t=[0,-ul.z,ul.y,0,-dl.z,dl.y,0,-fl.z,fl.y,ul.z,0,-ul.x,dl.z,0,-dl.x,fl.z,0,-fl.x,-ul.y,ul.x,0,-dl.y,dl.x,0,-fl.y,fl.x,0];return!_l(t,sl,cl,ll,ml)||(t=[1,0,0,0,1,0,0,0,1],!_l(t,sl,cl,ll,ml))?!1:(hl.crossVectors(ul,dl),t=[hl.x,hl.y,hl.z],_l(t,sl,cl,ll,ml))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,al).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(al).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()||(il[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),il[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),il[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),il[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),il[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),il[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),il[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),il[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(il)),this}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},il=[new J,new J,new J,new J,new J,new J,new J,new J],al=new J,ol=new rl,sl=new J,cl=new J,ll=new J,ul=new J,dl=new J,fl=new J,pl=new J,ml=new J,hl=new J,gl=new J;function _l(e,t,n,r,i){for(let a=0,o=e.length-3;a<=o;a+=3){gl.fromArray(e,a);let o=i.x*Math.abs(gl.x)+i.y*Math.abs(gl.y)+i.z*Math.abs(gl.z),s=t.dot(gl),c=n.dot(gl),l=r.dot(gl);if(Math.max(-Math.max(s,c,l),Math.min(s,c,l))>o)return!1}return!0}var vl=new J,yl=new q,bl=0,xl=class extends Ea{constructor(e,t,n=!1){if(super(),Array.isArray(e))throw TypeError(`THREE.BufferAttribute: array should be a Typed Array.`);this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:bl++}),this.name=``,this.array=e,this.itemSize=t,this.count=e===void 0?0:e.length/t,this.normalized=n,this.usage=ma,this.updateRanges=[],this.gpuType=nr,this.version=0,this._normalizationScale=e===void 0?void 0:so(e)}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let r=0,i=this.itemSize;r<i;r++)this.array[e+r]=t.array[n+r];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)yl.fromBufferAttribute(this,t),yl.applyMatrix3(e),this.setXY(t,yl.x,yl.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)vl.fromBufferAttribute(this,t),vl.applyMatrix3(e),this.setXYZ(t,vl.x,vl.y,vl.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)vl.fromBufferAttribute(this,t),vl.applyMatrix4(e),this.setXYZ(t,vl.x,vl.y,vl.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)vl.fromBufferAttribute(this,t),vl.applyNormalMatrix(e),this.setXYZ(t,vl.x,vl.y,vl.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)vl.fromBufferAttribute(this,t),vl.transformDirection(e),this.setXYZ(t,vl.x,vl.y,vl.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=this._denormalize(n)),n}setComponent(e,t,n){return this.normalized&&(n=this._normalize(n)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,r){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this}setXYZW(e,t,n,r,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),n=this._normalize(n),r=this._normalize(r),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=r,this.array[e+3]=i,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:`dispose`})}_denormalize(e){let t=this._normalizationScale;return t===void 0?co(e,this.array):Math.max(e/t,-1)}_normalize(e){let t=this._normalizationScale;return t===void 0?lo(e,this.array):Math.round(e*t)}},Sl=class extends xl{constructor(e,t,n){super(new Uint16Array(e),t,n)}},Cl=class extends xl{constructor(e,t,n){super(new Uint32Array(e),t,n)}},wl=class extends xl{constructor(e,t,n){super(new Float32Array(e),t,n)}},Tl=new rl,El=new J,eu=new J,tu=class{constructor(e=new J,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let n=this.center;t===void 0?Tl.setFromPoints(e).getCenter(n):n.copy(t);let r=0;for(let t=0,i=e.length;t<i;t++)r=Math.max(r,n.distanceToSquared(e[t]));return this.radius=Math.sqrt(r),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius*=e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;El.subVectors(e,this.center);let t=El.lengthSq();if(t>this.radius*this.radius){let e=Math.sqrt(t),n=(e-this.radius)*.5;this.center.addScaledVector(El,n/e),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(eu.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(El.copy(e.center).add(eu)),this.expandByPoint(El.copy(e.center).sub(eu))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},nu=0,ru=new X,iu=new ac,au=new J,ou=new rl,su=new rl,cu=new J,lu=class e extends Ea{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:nu++}),this.uuid=ro(),this.name=``,this.type=`BufferGeometry`,this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return this.index=Array.isArray(e)?new(ga(e)?Cl:Sl)(e,1):e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let t=new Y().getNormalMatrix(e);n.applyNormalMatrix(t),n.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(e),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return ru.makeRotationFromQuaternion(e),this.applyMatrix4(ru),this}rotateX(e){return ru.makeRotationX(e),this.applyMatrix4(ru),this}rotateY(e){return ru.makeRotationY(e),this.applyMatrix4(ru),this}rotateZ(e){return ru.makeRotationZ(e),this.applyMatrix4(ru),this}translate(e,t,n){return ru.makeTranslation(e,t,n),this.applyMatrix4(ru),this}scale(e,t,n){return ru.makeScale(e,t,n),this.applyMatrix4(ru),this}lookAt(e){return iu.lookAt(e),iu.updateMatrix(),this.applyMatrix4(iu.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(au).negate(),this.translate(au.x,au.y,au.z),this}setFromPoints(e){let t=this.getAttribute(`position`);if(t===void 0){let t=[];for(let n=0,r=e.length;n<r;n++){let r=e[n];t.push(r.x,r.y,r.z||0)}this.setAttribute(`position`,new wl(t,3))}else{let n=Math.min(e.length,t.count);for(let r=0;r<n;r++){let n=e[r];t.setXYZ(r,n.x,n.y,n.z||0)}e.length>t.count&&W(`BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry.`),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new rl);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)G(`BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.`,this),this.boundingBox.set(new J(-1/0,-1/0,-1/0),new J(1/0,1/0,1/0));else{if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];ou.setFromBufferAttribute(n),this.morphTargetsRelative?(cu.addVectors(this.boundingBox.min,ou.min),this.boundingBox.expandByPoint(cu),cu.addVectors(this.boundingBox.max,ou.max),this.boundingBox.expandByPoint(cu)):(this.boundingBox.expandByPoint(ou.min),this.boundingBox.expandByPoint(ou.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&G(`BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.`,this)}}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new tu);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute)G(`BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.`,this),this.boundingSphere.set(new J,1/0);else if(e){let n=this.boundingSphere.center;if(ou.setFromBufferAttribute(e),t)for(let e=0,n=t.length;e<n;e++){let n=t[e];su.setFromBufferAttribute(n),this.morphTargetsRelative?(cu.addVectors(ou.min,su.min),ou.expandByPoint(cu),cu.addVectors(ou.max,su.max),ou.expandByPoint(cu)):(ou.expandByPoint(su.min),ou.expandByPoint(su.max))}ou.getCenter(n);let r=0;for(let t=0,i=e.count;t<i;t++)cu.fromBufferAttribute(e,t),r=Math.max(r,n.distanceToSquared(cu));if(t)for(let i=0,a=t.length;i<a;i++){let a=t[i],o=this.morphTargetsRelative;for(let t=0,i=a.count;t<i;t++)cu.fromBufferAttribute(a,t),o&&(au.fromBufferAttribute(e,t),cu.add(au)),r=Math.max(r,n.distanceToSquared(cu))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&G(`BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.`,this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){G(`BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)`);return}let n=t.position,r=t.normal,i=t.uv,a=this.getAttribute(`tangent`);(a===void 0||a.count!==n.count)&&(a=new xl(new Float32Array(4*n.count),4),this.setAttribute(`tangent`,a));let o=[],s=[],c=new Uint8Array(n.count);for(let e=0;e<n.count;e++)o[e]=new J,s[e]=new J;let l=new J,u=new J,d=new J,f=new q,p=new q,m=new q,h=new J,g=new J;function _(e,t,r){c[e]=c[t]=c[r]=1,l.fromBufferAttribute(n,e),u.fromBufferAttribute(n,t),d.fromBufferAttribute(n,r),f.fromBufferAttribute(i,e),p.fromBufferAttribute(i,t),m.fromBufferAttribute(i,r),u.sub(l),d.sub(l),p.sub(f),m.sub(f);let a=1/(p.x*m.y-m.x*p.y);isFinite(a)&&(h.copy(u).multiplyScalar(m.y).addScaledVector(d,-p.y).multiplyScalar(a),g.copy(d).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(a),o[e].add(h),o[t].add(h),o[r].add(h),s[e].add(g),s[t].add(g),s[r].add(g))}let v=this.groups;v.length===0&&(v=[{start:0,count:e.count}]);for(let t=0,n=v.length;t<n;++t){let n=v[t],r=n.start,i=n.count;for(let t=r,n=r+i;t<n;t+=3)_(e.getX(t+0),e.getX(t+1),e.getX(t+2))}let y=new J,b=new J,x=new J,S=new J;function C(e){x.fromBufferAttribute(r,e),S.copy(x);let t=o[e];y.copy(t),y.sub(x.multiplyScalar(x.dot(t))).normalize(),b.crossVectors(S,t);let n=b.dot(s[e])<0?-1:1;a.setXYZW(e,y.x,y.y,y.z,n)}for(let e=0,t=n.count;e<t;++e)c[e]&&C(e);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute(`position`);if(t!==void 0){let n=this.getAttribute(`normal`);if(n===void 0||n.count!==t.count)n=new xl(new Float32Array(t.count*3),3),this.setAttribute(`normal`,n);else for(let e=0,t=n.count;e<t;e++)n.setXYZ(e,0,0,0);let r=new J,i=new J,a=new J,o=new J,s=new J,c=new J,l=new J,u=new J;if(e)for(let d=0,f=e.count;d<f;d+=3){let f=e.getX(d+0),p=e.getX(d+1),m=e.getX(d+2);r.fromBufferAttribute(t,f),i.fromBufferAttribute(t,p),a.fromBufferAttribute(t,m),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),o.fromBufferAttribute(n,f),s.fromBufferAttribute(n,p),c.fromBufferAttribute(n,m),o.add(l),s.add(l),c.add(l),n.setXYZ(f,o.x,o.y,o.z),n.setXYZ(p,s.x,s.y,s.z),n.setXYZ(m,c.x,c.y,c.z)}else for(let e=0,o=t.count;e<o;e+=3)r.fromBufferAttribute(t,e+0),i.fromBufferAttribute(t,e+1),a.fromBufferAttribute(t,e+2),l.subVectors(a,i),u.subVectors(r,i),l.cross(u),n.setXYZ(e+0,l.x,l.y,l.z),n.setXYZ(e+1,l.x,l.y,l.z),n.setXYZ(e+2,l.x,l.y,l.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)cu.fromBufferAttribute(e,t),cu.normalize(),e.setXYZ(t,cu.x,cu.y,cu.z)}toNonIndexed(){function t(e,t){let n=e.array,r=e.itemSize,i=e.normalized,a=new n.constructor(t.length*r),o=0,s=0;for(let i=0,c=t.length;i<c;i++){o=e.isInterleavedBufferAttribute?t[i]*e.data.stride+e.offset:t[i]*r;for(let e=0;e<r;e++)a[s++]=n[o++]}return new xl(a,r,i)}if(this.index===null)return W(`BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed.`),this;let n=new e,r=this.index.array,i=this.attributes;for(let e in i){let a=t(i[e],r);n.setAttribute(e,a)}let a=this.morphAttributes;for(let e in a){let i=[],o=a[e];for(let e=0,n=o.length;e<n;e++){let n=t(o[e],r);i.push(n)}n.morphAttributes[e]=i}n.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let e=0,t=o.length;e<t;e++){let t=o[e];n.addGroup(t.start,t.count,t.materialIndex)}return n}toJSON(){let e={metadata:{version:4.7,type:`BufferGeometry`,generator:`BufferGeometry.toJSON`}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?`BufferGeometry`:this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let t=this.parameters;for(let n in t)t[n]!==void 0&&(e[n]=t[n]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let n=this.attributes;for(let t in n){let r=n[t];e.data.attributes[t]=r.toJSON(e.data)}let r={},i=!1;for(let t in this.morphAttributes){let n=this.morphAttributes[t],a=[];for(let t=0,r=n.length;t<r;t++){let r=n[t];a.push(r.toJSON(e.data))}a.length>0&&(r[t]=a,i=!0)}i&&(e.data.morphAttributes=r,e.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(e.data.boundingSphere=o.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let n=e.index;n!==null&&this.setIndex(n.clone());let r=e.attributes;for(let e in r){let n=r[e];this.setAttribute(e,n.clone(t))}let i=e.morphAttributes;for(let e in i){let n=[],r=i[e];for(let e=0,i=r.length;e<i;e++)n.push(r[e].clone(t));this.morphAttributes[e]=n}this.morphTargetsRelative=e.morphTargetsRelative;let a=e.groups;for(let e=0,t=a.length;e<t;e++){let t=a[e];this.addGroup(t.start,t.count,t.materialIndex)}let o=e.boundingBox;o!==null&&(this.boundingBox=o.clone());let s=e.boundingSphere;return s!==null&&(this.boundingSphere=s.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:`dispose`})}},uu=new J,du=new J,fu=new Y,pu=class{constructor(e=new J(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,r){return this.normal.set(e,t,n),this.constant=r,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){let r=uu.subVectors(n,t).cross(du.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(r,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){let e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t,n=!0){let r=e.delta(uu),i=this.normal.dot(r);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;let a=-(e.start.dot(this.normal)+this.constant)/i;return n===!0&&(a<0||a>1)?null:t.copy(e.start).addScaledVector(r,a)}intersectsLine(e){let t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){let n=t||fu.getNormalMatrix(e),r=this.coplanarPoint(uu).applyMatrix4(e),i=this.normal.applyMatrix3(n).normalize();return this.constant=-r.dot(i),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}toJSON(){return{normal:this.normal.toArray(),constant:this.constant}}fromJSON(e){return this.normal.fromArray(e.normal),this.constant=e.constant,this}},mu=0,hu=class extends Ea{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:mu++}),this.uuid=ro(),this.name=``,this.type=`Material`,this.blending=1,this.side=0,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=204,this.blendDst=205,this.blendEquation=100,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new pc(0,0,0),this.blendAlpha=0,this.depthFunc=3,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=519,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=pa,this.stencilZFail=pa,this.stencilZPass=pa,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(let t in e){let n=e[t];if(n===void 0){W(`Material: parameter '${t}' has value of undefined.`);continue}let r=this[t];r===void 0?W(`Material: '${t}' is not a property of THREE.${this.type}.`):r&&r.isColor?r.set(n):r&&r.isVector2&&n&&n.isVector2||r&&r.isEuler&&n&&n.isEuler||r&&r.isVector3&&n&&n.isVector3?r.copy(n):this[t]=n}}toJSON(e){let t=e===void 0||typeof e==`string`;t&&(e={textures:{},images:{}});let n={metadata:{version:4.7,type:`Material`,generator:`Material.toJSON`}};n.uuid=this.uuid,n.type=this.type,n.blending=this.blending,n.side=this.side,n.shadowSide=this.shadowSide,n.vertexColors=this.vertexColors,n.opacity=this.opacity,n.transparent=this.transparent,n.blendSrc=this.blendSrc,n.blendDst=this.blendDst,n.blendEquation=this.blendEquation,n.blendSrcAlpha=this.blendSrcAlpha,n.blendDstAlpha=this.blendDstAlpha,n.blendEquationAlpha=this.blendEquationAlpha,n.blendColor=this.blendColor.getHex(),n.blendAlpha=this.blendAlpha,n.depthFunc=this.depthFunc,n.depthTest=this.depthTest,n.depthWrite=this.depthWrite,n.colorWrite=this.colorWrite,n.clipIntersection=this.clipIntersection,n.clipShadows=this.clipShadows,n.stencilWriteMask=this.stencilWriteMask,n.stencilFunc=this.stencilFunc,n.stencilRef=this.stencilRef,n.stencilFuncMask=this.stencilFuncMask,n.stencilFail=this.stencilFail,n.stencilZFail=this.stencilZFail,n.stencilZPass=this.stencilZPass,n.stencilWrite=this.stencilWrite,n.polygonOffset=this.polygonOffset,n.polygonOffsetFactor=this.polygonOffsetFactor,n.polygonOffsetUnits=this.polygonOffsetUnits,n.dithering=this.dithering,n.alphaTest=this.alphaTest,n.alphaHash=this.alphaHash,n.alphaToCoverage=this.alphaToCoverage,n.premultipliedAlpha=this.premultipliedAlpha,n.forceSinglePass=this.forceSinglePass,n.allowOverride=this.allowOverride,n.visible=this.visible,n.toneMapped=this.toneMapped,n.name=this.name,this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.diffuseRoughness!==void 0&&(n.diffuseRoughness=this.diffuseRoughness),this.diffuseRoughnessMap&&this.diffuseRoughnessMap.isTexture&&(n.diffuseRoughnessMap=this.diffuseRoughnessMap.toJSON(e).uuid),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.retroreflectivity!==void 0&&(n.retroreflectivity=this.retroreflectivity),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessMinimum!==void 0&&(n.iridescenceThicknessMinimum=this.iridescenceThicknessMinimum),this.iridescenceThicknessMaximum!==void 0&&(n.iridescenceThicknessMaximum=this.iridescenceThicknessMaximum),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),Array.isArray(this.clippingPlanes)&&this.clippingPlanes.length>0&&(n.clippingPlanes=this.clippingPlanes.map(e=>e.toJSON())),this.rotation!==void 0&&(n.rotation=this.rotation),this.depthPacking!==void 0&&(n.depthPacking=this.depthPacking),this.linewidth!==void 0&&(n.linewidth=this.linewidth),this.linecap!==void 0&&(n.linecap=this.linecap),this.linejoin!==void 0&&(n.linejoin=this.linejoin),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.wireframe!==void 0&&(n.wireframe=this.wireframe),this.wireframeLinewidth!==void 0&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!==void 0&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!==void 0&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading!==void 0&&(n.flatShading=this.flatShading),this.fog!==void 0&&(n.fog=this.fog),Object.keys(this.userData).length>0&&(n.userData=this.userData);function r(e){let t=[];for(let n in e){let r=e[n];delete r.metadata,t.push(r)}return t}if(t){let t=r(e.textures),i=r(e.images);t.length>0&&(n.textures=t),i.length>0&&(n.images=i)}return n}fromJSON(e,t){if(e.uuid!==void 0&&(this.uuid=e.uuid),e.name!==void 0&&(this.name=e.name),e.color!==void 0&&this.color!==void 0&&this.color.setHex(e.color),e.roughness!==void 0&&(this.roughness=e.roughness),e.metalness!==void 0&&(this.metalness=e.metalness),e.sheen!==void 0&&(this.sheen=e.sheen),e.sheenColor!==void 0&&(this.sheenColor=new pc().setHex(e.sheenColor)),e.sheenRoughness!==void 0&&(this.sheenRoughness=e.sheenRoughness),e.emissive!==void 0&&this.emissive!==void 0&&this.emissive.setHex(e.emissive),e.specular!==void 0&&this.specular!==void 0&&this.specular.setHex(e.specular),e.specularIntensity!==void 0&&(this.specularIntensity=e.specularIntensity),e.specularColor!==void 0&&this.specularColor!==void 0&&this.specularColor.setHex(e.specularColor),e.shininess!==void 0&&(this.shininess=e.shininess),e.clearcoat!==void 0&&(this.clearcoat=e.clearcoat),e.clearcoatRoughness!==void 0&&(this.clearcoatRoughness=e.clearcoatRoughness),e.diffuseRoughness!==void 0&&(this.diffuseRoughness=e.diffuseRoughness),e.dispersion!==void 0&&(this.dispersion=e.dispersion),e.retroreflectivity!==void 0&&(this.retroreflectivity=e.retroreflectivity),e.iridescence!==void 0&&(this.iridescence=e.iridescence),e.iridescenceIOR!==void 0&&(this.iridescenceIOR=e.iridescenceIOR),e.iridescenceThicknessMinimum!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessMinimum),e.iridescenceThicknessMaximum!==void 0&&(this.iridescenceThicknessMaximum=e.iridescenceThicknessMaximum),e.iridescenceThicknessRange!==void 0&&(this.iridescenceThicknessMinimum=e.iridescenceThicknessRange[0],this.iridescenceThicknessMaximum=e.iridescenceThicknessRange[1]),e.transmission!==void 0&&(this.transmission=e.transmission),e.thickness!==void 0&&(this.thickness=e.thickness),e.attenuationDistance!==void 0&&(this.attenuationDistance=e.attenuationDistance),e.attenuationColor!==void 0&&this.attenuationColor!==void 0&&this.attenuationColor.setHex(e.attenuationColor),e.anisotropy!==void 0&&(this.anisotropy=e.anisotropy),e.anisotropyRotation!==void 0&&(this.anisotropyRotation=e.anisotropyRotation),e.fog!==void 0&&(this.fog=e.fog),e.flatShading!==void 0&&(this.flatShading=e.flatShading),e.blending!==void 0&&(this.blending=e.blending),e.combine!==void 0&&(this.combine=e.combine),e.side!==void 0&&(this.side=e.side),e.shadowSide!==void 0&&(this.shadowSide=e.shadowSide),e.opacity!==void 0&&(this.opacity=e.opacity),e.transparent!==void 0&&(this.transparent=e.transparent),e.alphaTest!==void 0&&(this.alphaTest=e.alphaTest),e.alphaHash!==void 0&&(this.alphaHash=e.alphaHash),e.depthFunc!==void 0&&(this.depthFunc=e.depthFunc),e.depthTest!==void 0&&(this.depthTest=e.depthTest),e.depthWrite!==void 0&&(this.depthWrite=e.depthWrite),e.colorWrite!==void 0&&(this.colorWrite=e.colorWrite),e.clippingPlanes!==void 0&&(this.clippingPlanes=e.clippingPlanes.map(e=>new pu().fromJSON(e))),e.clipIntersection!==void 0&&(this.clipIntersection=e.clipIntersection),e.clipShadows!==void 0&&(this.clipShadows=e.clipShadows),e.depthPacking!==void 0&&(this.depthPacking=e.depthPacking),e.blendSrc!==void 0&&(this.blendSrc=e.blendSrc),e.blendDst!==void 0&&(this.blendDst=e.blendDst),e.blendEquation!==void 0&&(this.blendEquation=e.blendEquation),e.blendSrcAlpha!==void 0&&(this.blendSrcAlpha=e.blendSrcAlpha),e.blendDstAlpha!==void 0&&(this.blendDstAlpha=e.blendDstAlpha),e.blendEquationAlpha!==void 0&&(this.blendEquationAlpha=e.blendEquationAlpha),e.blendColor!==void 0&&this.blendColor!==void 0&&this.blendColor.setHex(e.blendColor),e.blendAlpha!==void 0&&(this.blendAlpha=e.blendAlpha),e.stencilWriteMask!==void 0&&(this.stencilWriteMask=e.stencilWriteMask),e.stencilFunc!==void 0&&(this.stencilFunc=e.stencilFunc),e.stencilRef!==void 0&&(this.stencilRef=e.stencilRef),e.stencilFuncMask!==void 0&&(this.stencilFuncMask=e.stencilFuncMask),e.stencilFail!==void 0&&(this.stencilFail=e.stencilFail),e.stencilZFail!==void 0&&(this.stencilZFail=e.stencilZFail),e.stencilZPass!==void 0&&(this.stencilZPass=e.stencilZPass),e.stencilWrite!==void 0&&(this.stencilWrite=e.stencilWrite),e.wireframe!==void 0&&(this.wireframe=e.wireframe),e.wireframeLinewidth!==void 0&&(this.wireframeLinewidth=e.wireframeLinewidth),e.wireframeLinecap!==void 0&&(this.wireframeLinecap=e.wireframeLinecap),e.wireframeLinejoin!==void 0&&(this.wireframeLinejoin=e.wireframeLinejoin),e.rotation!==void 0&&(this.rotation=e.rotation),e.linewidth!==void 0&&(this.linewidth=e.linewidth),e.linecap!==void 0&&(this.linecap=e.linecap),e.linejoin!==void 0&&(this.linejoin=e.linejoin),e.dashSize!==void 0&&(this.dashSize=e.dashSize),e.gapSize!==void 0&&(this.gapSize=e.gapSize),e.scale!==void 0&&(this.scale=e.scale),e.polygonOffset!==void 0&&(this.polygonOffset=e.polygonOffset),e.polygonOffsetFactor!==void 0&&(this.polygonOffsetFactor=e.polygonOffsetFactor),e.polygonOffsetUnits!==void 0&&(this.polygonOffsetUnits=e.polygonOffsetUnits),e.dithering!==void 0&&(this.dithering=e.dithering),e.alphaToCoverage!==void 0&&(this.alphaToCoverage=e.alphaToCoverage),e.premultipliedAlpha!==void 0&&(this.premultipliedAlpha=e.premultipliedAlpha),e.forceSinglePass!==void 0&&(this.forceSinglePass=e.forceSinglePass),e.allowOverride!==void 0&&(this.allowOverride=e.allowOverride),e.visible!==void 0&&(this.visible=e.visible),e.toneMapped!==void 0&&(this.toneMapped=e.toneMapped),e.userData!==void 0&&(this.userData=e.userData),e.vertexColors!==void 0&&(this.vertexColors=typeof e.vertexColors==`number`?e.vertexColors>0:e.vertexColors),e.size!==void 0&&(this.size=e.size),e.sizeAttenuation!==void 0&&(this.sizeAttenuation=e.sizeAttenuation),e.map!==void 0&&(this.map=t[e.map]||null),e.matcap!==void 0&&(this.matcap=t[e.matcap]||null),e.alphaMap!==void 0&&(this.alphaMap=t[e.alphaMap]||null),e.bumpMap!==void 0&&(this.bumpMap=t[e.bumpMap]||null),e.bumpScale!==void 0&&(this.bumpScale=e.bumpScale),e.normalMap!==void 0&&(this.normalMap=t[e.normalMap]||null),e.normalMapType!==void 0&&(this.normalMapType=e.normalMapType),e.normalScale!==void 0){let t=e.normalScale;Array.isArray(t)===!1&&(t=[t,t]),this.normalScale=new q().fromArray(t)}return e.displacementMap!==void 0&&(this.displacementMap=t[e.displacementMap]||null),e.displacementScale!==void 0&&(this.displacementScale=e.displacementScale),e.displacementBias!==void 0&&(this.displacementBias=e.displacementBias),e.roughnessMap!==void 0&&(this.roughnessMap=t[e.roughnessMap]||null),e.metalnessMap!==void 0&&(this.metalnessMap=t[e.metalnessMap]||null),e.emissiveMap!==void 0&&(this.emissiveMap=t[e.emissiveMap]||null),e.emissiveIntensity!==void 0&&(this.emissiveIntensity=e.emissiveIntensity),e.specularMap!==void 0&&(this.specularMap=t[e.specularMap]||null),e.specularIntensityMap!==void 0&&(this.specularIntensityMap=t[e.specularIntensityMap]||null),e.specularColorMap!==void 0&&(this.specularColorMap=t[e.specularColorMap]||null),e.envMap!==void 0&&(this.envMap=t[e.envMap]||null),e.envMapRotation!==void 0&&this.envMapRotation.fromArray(e.envMapRotation),e.envMapIntensity!==void 0&&(this.envMapIntensity=e.envMapIntensity),e.reflectivity!==void 0&&(this.reflectivity=e.reflectivity),e.refractionRatio!==void 0&&(this.refractionRatio=e.refractionRatio),e.lightMap!==void 0&&(this.lightMap=t[e.lightMap]||null),e.lightMapIntensity!==void 0&&(this.lightMapIntensity=e.lightMapIntensity),e.aoMap!==void 0&&(this.aoMap=t[e.aoMap]||null),e.aoMapIntensity!==void 0&&(this.aoMapIntensity=e.aoMapIntensity),e.gradientMap!==void 0&&(this.gradientMap=t[e.gradientMap]||null),e.clearcoatMap!==void 0&&(this.clearcoatMap=t[e.clearcoatMap]||null),e.clearcoatRoughnessMap!==void 0&&(this.clearcoatRoughnessMap=t[e.clearcoatRoughnessMap]||null),e.clearcoatNormalMap!==void 0&&(this.clearcoatNormalMap=t[e.clearcoatNormalMap]||null),e.clearcoatNormalScale!==void 0&&(this.clearcoatNormalScale=new q().fromArray(e.clearcoatNormalScale)),e.diffuseRoughnessMap!==void 0&&(this.diffuseRoughnessMap=t[e.diffuseRoughnessMap]||null),e.iridescenceMap!==void 0&&(this.iridescenceMap=t[e.iridescenceMap]||null),e.iridescenceThicknessMap!==void 0&&(this.iridescenceThicknessMap=t[e.iridescenceThicknessMap]||null),e.transmissionMap!==void 0&&(this.transmissionMap=t[e.transmissionMap]||null),e.thicknessMap!==void 0&&(this.thicknessMap=t[e.thicknessMap]||null),e.anisotropyMap!==void 0&&(this.anisotropyMap=t[e.anisotropyMap]||null),e.sheenColorMap!==void 0&&(this.sheenColorMap=t[e.sheenColorMap]||null),e.sheenRoughnessMap!==void 0&&(this.sheenRoughnessMap=t[e.sheenRoughnessMap]||null),this}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;let t=e.clippingPlanes,n=null;if(t!==null){let e=t.length;n=Array(e);for(let r=0;r!==e;++r)n[r]=t[r].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:`dispose`})}set needsUpdate(e){e===!0&&this.version++}},gu=new J,_u=new J,vu=new J,yu=new J,bu=class{constructor(e=new J,t=new J(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,gu)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);let n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){let t=gu.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(gu.copy(this.origin).addScaledVector(this.direction,t),gu.distanceToSquared(e))}distanceSqToSegment(e,t,n,r){_u.copy(e).add(t).multiplyScalar(.5),vu.copy(t).sub(e).normalize(),yu.copy(this.origin).sub(_u);let i=e.distanceTo(t)*.5,a=-this.direction.dot(vu),o=yu.dot(this.direction),s=-yu.dot(vu),c=yu.lengthSq(),l=Math.abs(1-a*a),u,d,f,p;if(l>0){if(u=a*s-o,d=a*o-s,p=i*l,u>=0){if(d>=-p){if(d<=p){let e=1/l;u*=e,d*=e,f=u*(u+a*d+2*o)+d*(a*u+d+2*s)+c}else d=i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d=-i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c}else d<=-p?(u=Math.max(0,-(-a*i+o)),d=u>0?-i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c):d<=p?(u=0,d=Math.min(Math.max(-i,-s),i),f=d*(d+2*s)+c):(u=Math.max(0,-(a*i+o)),d=u>0?i:Math.min(Math.max(-i,-s),i),f=-u*u+d*(d+2*s)+c)}else d=a>0?-i:i,u=Math.max(0,-(a*d+o)),f=-u*u+d*(d+2*s)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,u),r&&r.copy(_u).addScaledVector(vu,d),f}intersectSphere(e,t){if(e.radius<0)return null;gu.subVectors(e.center,this.origin);let n=gu.dot(this.direction),r=gu.dot(gu)-n*n,i=e.radius*e.radius;if(r>i)return null;let a=Math.sqrt(i-r),o=n-a,s=n+a;return s<0?null:o<0?this.at(s,t):this.at(o,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){let t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){let n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){let t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,r,i,a,o,s,c=1/this.direction.x,l=1/this.direction.y,u=1/this.direction.z,d=this.origin;return c>=0?(n=(e.min.x-d.x)*c,r=(e.max.x-d.x)*c):(n=(e.max.x-d.x)*c,r=(e.min.x-d.x)*c),l>=0?(i=(e.min.y-d.y)*l,a=(e.max.y-d.y)*l):(i=(e.max.y-d.y)*l,a=(e.min.y-d.y)*l),n>a||i>r||((i>n||isNaN(n))&&(n=i),(a<r||isNaN(r))&&(r=a),u>=0?(o=(e.min.z-d.z)*u,s=(e.max.z-d.z)*u):(o=(e.max.z-d.z)*u,s=(e.min.z-d.z)*u),n>s||o>r)||((o>n||n!==n)&&(n=o),(s<r||r!==r)&&(r=s),r<0)?null:this.at(n>=0?n:r,t)}intersectsBox(e){return this.intersectBox(e,gu)!==null}intersectTriangle(e,t,n,r,i){let a=this.origin,o=this.direction,s=o.x,c=o.y,l=o.z,u=e.x-a.x,d=e.y-a.y,f=e.z-a.z,p=t.x-a.x,m=t.y-a.y,h=t.z-a.z,g=n.x-a.x,_=n.y-a.y,v=n.z-a.z,y=Math.abs(s),b=Math.abs(c),x=Math.abs(l),S,C,w,T,E,D,O,k,A,j,M,N;if(y>=b&&y>=x?(w=s,D=u,A=p,N=g,s>=0?(S=c,C=l,T=d,E=f,O=m,k=h,j=_,M=v):(S=l,C=c,T=f,E=d,O=h,k=m,j=v,M=_)):b>=x?(w=c,D=d,A=m,N=_,c>=0?(S=l,C=s,T=f,E=u,O=h,k=p,j=v,M=g):(S=s,C=l,T=u,E=f,O=p,k=h,j=g,M=v)):(w=l,D=f,A=h,N=v,l>=0?(S=s,C=c,T=u,E=d,O=p,k=m,j=g,M=_):(S=c,C=s,T=d,E=u,O=m,k=p,j=_,M=g)),w===0)return null;let P=S/w,F=C/w,ee=1/w,te=T-P*D,ne=E-F*D,re=O-P*A,ie=k-F*A,I=j-P*N,L=M-F*N,ae=I*ie-L*re,oe=te*L-ne*I,R=re*ne-ie*te;if(r){if(ae<0||oe<0||R<0)return null}else if((ae<0||oe<0||R<0)&&(ae>0||oe>0||R>0))return null;let se=ae+oe+R;if(se===0)return null;let ce=ee*(ae*D+oe*A+R*N);return(se>0?ce<0:ce>0)?null:this.at(ce/se,i)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},xu=class extends hu{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type=`MeshBasicMaterial`,this.color=new pc(0xffffff),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new hs,this.combine=0,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}},Su=new X,Cu=new bu,wu=new tu,Tu=new J,Eu=new J,ed=new J,td=new J,nd=new J,rd=new J,id=new J,ad=new J,od=class extends ac{constructor(e=new lu,t=new xu){super(),this.isMesh=!0,this.type=`Mesh`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}getVertexPosition(e,t){let n=this.geometry,r=n.attributes.position,i=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(r,e);let o=this.morphTargetInfluences;if(i&&o){rd.set(0,0,0);for(let n=0,r=i.length;n<r;n++){let r=o[n],s=i[n];r!==0&&(nd.fromBufferAttribute(s,e),a?rd.addScaledVector(nd,r):rd.addScaledVector(nd.sub(t),r))}t.add(rd)}return t}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.material,i=this.matrixWorld;r!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),wu.copy(n.boundingSphere),wu.applyMatrix4(i),Cu.copy(e.ray).recast(e.near),wu.containsPoint(Cu.origin)===!1&&(Cu.intersectSphere(wu,Tu)===null||Cu.origin.distanceToSquared(Tu)>(e.far-e.near)**2)||(Su.copy(i).invert(),Cu.copy(e.ray).applyMatrix4(Su),(n.boundingBox===null||Cu.intersectsBox(n.boundingBox)!==!1)&&this._computeIntersections(e,t,Cu)))}_computeIntersections(e,t,n){let r,i=this.geometry,a=this.material,o=i.index,s=i.attributes.position,c=i.attributes.uv,l=i.attributes.uv1,u=i.attributes.normal,d=i.groups,f=i.drawRange;if(o!==null){if(Array.isArray(a))for(let i=0,s=d.length;i<s;i++){let s=d[i],p=a[s.materialIndex],m=Math.max(s.start,f.start),h=Math.min(o.count,Math.min(s.start+s.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=o.getX(i),d=o.getX(i+1),f=o.getX(i+2);(r=cd(this,p,e,n,c,l,u,a,d,f))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=s.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),s=Math.min(o.count,f.start+f.count);for(let d=i,f=s;d<f;d+=3){let i=o.getX(d),s=o.getX(d+1),f=o.getX(d+2);(r=cd(this,a,e,n,c,l,u,i,s,f))&&(r.faceIndex=Math.floor(d/3),t.push(r))}}}else if(s!==void 0){if(Array.isArray(a))for(let i=0,o=d.length;i<o;i++){let o=d[i],p=a[o.materialIndex],m=Math.max(o.start,f.start),h=Math.min(s.count,Math.min(o.start+o.count,f.start+f.count));for(let i=m,a=h;i<a;i+=3){let a=i,s=i+1,d=i+2;(r=cd(this,p,e,n,c,l,u,a,s,d))&&(r.faceIndex=Math.floor(i/3),r.face.materialIndex=o.materialIndex,t.push(r))}}else{let i=Math.max(0,f.start),o=Math.min(s.count,f.start+f.count);for(let s=i,d=o;s<d;s+=3){let i=s,o=s+1,d=s+2;(r=cd(this,a,e,n,c,l,u,i,o,d))&&(r.faceIndex=Math.floor(s/3),t.push(r))}}}}};function sd(e,t,n,r,i,a,o,s){if((t.side===1?r.intersectTriangle(o,a,i,!0,s):r.intersectTriangle(i,a,o,t.side===0,s))===null)return null;ad.copy(s),ad.applyMatrix4(e.matrixWorld);let c=n.ray.origin.distanceTo(ad);return c<n.near||c>n.far?null:{distance:c,point:ad.clone(),object:e}}function cd(e,t,n,r,i,a,o,s,c,l){e.getVertexPosition(s,Eu),e.getVertexPosition(c,ed),e.getVertexPosition(l,td);let u=sd(e,t,n,r,Eu,ed,td,id);if(u){let e=new J;nl.getBarycoord(id,Eu,ed,td,e),i&&(u.uv=nl.getInterpolatedAttribute(i,s,c,l,e,new q)),a&&(u.uv1=nl.getInterpolatedAttribute(a,s,c,l,e,new q)),o&&(u.normal=nl.getInterpolatedAttribute(o,s,c,l,e,new J),u.normal.dot(r.direction)>0&&u.normal.multiplyScalar(-1));let t={a:s,b:c,c:l,normal:new J,materialIndex:0};nl.getNormal(Eu,ed,td,t.normal),u.face=t,u.barycoord=e}return u}var ld=class extends es{constructor(e=null,t=1,n=1,r,i,a,o,s,c=_n,l=_n,u,d){super(null,a,o,s,c,l,r,i,u,d),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}},ud=class extends xl{constructor(e,t,n,r=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=r}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){let e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}},dd=new X,fd=new X,pd=[],md=new rl,hd=new X,gd=new od,_d=new tu,vd=class extends od{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new ud(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let e=0;e<n;e++)this.setMatrixAt(e,hd)}computeBoundingBox(){let e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new rl),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,dd),md.copy(e.boundingBox).applyMatrix4(dd),this.boundingBox.union(md)}computeBoundingSphere(){let e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new tu),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,dd),_d.copy(e.boundingSphere).applyMatrix4(dd),this.boundingSphere.union(_d)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),this.morphTexture=e.morphTexture===null?null:e.morphTexture.clone(),this.instanceColor=e.instanceColor===null?null:e.instanceColor.clone(),this.count=e.count,this.boundingBox=e.boundingBox===null?null:e.boundingBox.clone(),this.boundingSphere=e.boundingSphere===null?null:e.boundingSphere.clone(),this}getColorAt(e,t){return this.instanceColor===null?t.setRGB(1,1,1):t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){return t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){let n=t.morphTargetInfluences,r=this.morphTexture.source.data.data,i=e*(n.length+1)+1;for(let e=0;e<n.length;e++)n[e]=r[i+e]}raycast(e,t){let n=this.matrixWorld,r=this.count;if(gd.geometry=this.geometry,gd.material=this.material,gd.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),_d.copy(this.boundingSphere),_d.applyMatrix4(n),e.ray.intersectsSphere(_d)!==!1))for(let i=0;i<r;i++){this.getMatrixAt(i,dd),fd.multiplyMatrices(n,dd),gd.matrixWorld=fd,gd.raycast(e,pd);for(let e=0,n=pd.length;e<n;e++){let n=pd[e];n.instanceId=i,n.object=this,t.push(n)}pd.length=0}}setColorAt(e,t){return this.instanceColor===null&&(this.instanceColor=new ud(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3),this}setMatrixAt(e,t){return t.toArray(this.instanceMatrix.array,e*16),this}setMorphAt(e,t){let n=t.morphTargetInfluences,r=n.length+1;this.morphTexture===null&&(this.morphTexture=new ld(new Float32Array(r*this.count),r,this.count,mr,nr));let i=this.morphTexture.source.data.data,a=0;for(let e=0;e<n.length;e++)a+=n[e];let o=this.geometry.morphTargetsRelative?1:1-a,s=r*e;return i[s]=o,i.set(n,s+1),this}updateMorphTargets(){}dispose(){super.dispose(),this.instanceMatrix.dispose(),this.instanceColor!==null&&this.instanceColor.dispose(),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}},yd=new tu,bd=new q(.5,.5),xd=new J,Sd=class{constructor(e=new pu,t=new pu,n=new pu,r=new pu,i=new pu,a=new pu){this.planes=[e,t,n,r,i,a]}set(e,t,n,r,i,a){let o=this.planes;return o[0].copy(e),o[1].copy(t),o[2].copy(n),o[3].copy(r),o[4].copy(i),o[5].copy(a),this}copy(e){let t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=ha,n=!1){let r=this.planes,i=e.elements,a=i[0],o=i[1],s=i[2],c=i[3],l=i[4],u=i[5],d=i[6],f=i[7],p=i[8],m=i[9],h=i[10],g=i[11],_=i[12],v=i[13],y=i[14],b=i[15];if(r[0].setComponents(c-a,f-l,g-p,b-_).normalize(),r[1].setComponents(c+a,f+l,g+p,b+_).normalize(),r[2].setComponents(c+o,f+u,g+m,b+v).normalize(),r[3].setComponents(c-o,f-u,g-m,b-v).normalize(),n)r[4].setComponents(s,d,h,y).normalize(),r[5].setComponents(c-s,f-d,g-h,b-y).normalize();else if(r[4].setComponents(c-s,f-d,g-h,b-y).normalize(),t===2e3)r[5].setComponents(c+s,f+d,g+h,b+y).normalize();else if(t===2001)r[5].setComponents(s,d,h,y).normalize();else throw Error(`THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: `+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),yd.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{let t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),yd.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(yd)}intersectsSprite(e){return yd.center.set(0,0,0),yd.radius=.7071067811865476+bd.distanceTo(e.center),yd.applyMatrix4(e.matrixWorld),this.intersectsSphere(yd)}intersectsSphere(e){let t=this.planes,n=e.center,r=-e.radius;for(let e=0;e<6;e++)if(t[e].distanceToPoint(n)<r)return!1;return!0}intersectsBox(e){let t=this.planes;for(let n=0;n<6;n++){let r=t[n];if(xd.x=r.normal.x>0?e.max.x:e.min.x,xd.y=r.normal.y>0?e.max.y:e.min.y,xd.z=r.normal.z>0?e.max.z:e.min.z,r.distanceToPoint(xd)<0)return!1}return!0}containsPoint(e){let t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}},Cd=new X,wd=class e{constructor(){this.coordinateSystem=ha,this._frustums=[],this._count=0}setFromArrayCamera(e){let t=e.cameras,n=this._frustums;for(let e=0;e<t.length;e++){let r=t[e];Cd.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n[e]===void 0&&(n[e]=new Sd),n[e].setFromProjectionMatrix(Cd,r.coordinateSystem,r.reversedDepth)}return this._count=t.length,this}getFrustum(e){return this._frustums[e]}intersectsObject(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsObject(e))return!0;return!1}intersectsSprite(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSprite(e))return!0;return!1}intersectsSphere(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsSphere(e))return!0;return!1}intersectsBox(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].intersectsBox(e))return!0;return!1}containsPoint(e){let t=this._frustums;for(let n=0;n<this._count;n++)if(t[n].containsPoint(e))return!0;return!1}copy(e){this.coordinateSystem=e.coordinateSystem;let t=this._frustums,n=e._frustums;for(let r=0;r<e._count;r++)t[r]===void 0&&(t[r]=new Sd),t[r].copy(n[r]);return this._count=e._count,this}clone(){return new e().copy(this)}},Td=class extends hu{constructor(e){super(),this.isPointsMaterial=!0,this.type=`PointsMaterial`,this.color=new pc(0xffffff),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}},Ed=new X,ef=new bu,tf=new tu,nf=new J,rf=class extends ac{constructor(e=new lu,t=new Td){super(),this.isPoints=!0,this.type=`Points`,this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.morphTargetInfluences=e.morphTargetInfluences===void 0?void 0:e.morphTargetInfluences.slice(),this.morphTargetDictionary=e.morphTargetDictionary===void 0?void 0:Object.assign({},e.morphTargetDictionary),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}intersectsFrustum(e){return e.intersectsObject(this)}raycast(e,t){let n=this.geometry,r=this.matrixWorld,i=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),tf.copy(n.boundingSphere),tf.applyMatrix4(r),tf.radius+=i,e.ray.intersectsSphere(tf)===!1)return;Ed.copy(r).invert(),ef.copy(e.ray).applyMatrix4(Ed);let o=i/((this.scale.x+this.scale.y+this.scale.z)/3),s=o*o,c=n.index,l=n.attributes.position;if(c!==null){let n=Math.max(0,a.start),i=Math.min(c.count,a.start+a.count);for(let a=n,o=i;a<o;a++){let n=c.getX(a);nf.fromBufferAttribute(l,n),af(nf,n,s,r,e,t,this)}}else{let n=Math.max(0,a.start),i=Math.min(l.count,a.start+a.count);for(let a=n,o=i;a<o;a++)nf.fromBufferAttribute(l,a),af(nf,a,s,r,e,t,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,t=Object.keys(e);if(t.length>0){let n=e[t[0]];if(n!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let e=0,t=n.length;e<t;e++){let t=n[e].name||String(e);this.morphTargetInfluences.push(0),this.morphTargetDictionary[t]=e}}}}};function af(e,t,n,r,i,a,o){let s=ef.distanceSqToPoint(e);if(s<n){let n=new J;ef.closestPointToPoint(e,n),n.applyMatrix4(r);let c=i.ray.origin.distanceTo(n);if(c<i.near||c>i.far)return;a.push({distance:c,distanceToRay:Math.sqrt(s),point:n,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var of=class extends es{constructor(e=[],t=301,n,r,i,a,o,s,c,l){super(e,t,n,r,i,a,o,s,c,l),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}},sf=class extends es{constructor(e,t,n,r,i,a,o,s,c){super(e,t,n,r,i,a,o,s,c),this.isCanvasTexture=!0,this.needsUpdate=!0}},cf=class extends es{constructor(e,t,n=tr,r,i,a,o=_n,s=_n,c,l=fr,u=1){if(l!==1026&&l!==1027)throw Error(`THREE.DepthTexture: format must be either THREE.DepthFormat or THREE.DepthStencilFormat`);super({width:e,height:t,depth:u},r,i,a,o,s,l,n,c),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Co(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){let t=super.toJSON(e);return t.compareFunction=this.compareFunction,t}},lf=class extends cf{constructor(e,t=tr,n=301,r,i,a=_n,o=_n,s,c=fr){let l={width:e,height:e,depth:1},u=[l,l,l,l,l,l];super(e,e,t,n,r,i,a,o,s,c),this.image=u,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}},uf=class extends es{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}},df=class e extends lu{constructor(e=1,t=1,n=1,r=1,i=1,a=1){super(),this.type=`BoxGeometry`,this.parameters={width:e,height:t,depth:n,widthSegments:r,heightSegments:i,depthSegments:a};let o=this;r=Math.floor(r),i=Math.floor(i),a=Math.floor(a);let s=[],c=[],l=[],u=[],d=0,f=0;p(`z`,`y`,`x`,-1,-1,n,t,e,a,i,0),p(`z`,`y`,`x`,1,-1,n,t,-e,a,i,1),p(`x`,`z`,`y`,1,1,e,n,t,r,a,2),p(`x`,`z`,`y`,1,-1,e,n,-t,r,a,3),p(`x`,`y`,`z`,1,-1,e,t,n,r,i,4),p(`x`,`y`,`z`,-1,-1,e,t,-n,r,i,5),this.setIndex(s),this.setAttribute(`position`,new wl(c,3)),this.setAttribute(`normal`,new wl(l,3)),this.setAttribute(`uv`,new wl(u,2));function p(e,t,n,r,i,a,p,m,h,g,_){let v=a/h,y=p/g,b=a/2,x=p/2,S=m/2,C=h+1,w=g+1,T=0,E=0,D=new J;for(let a=0;a<w;a++){let o=a*y-x;for(let s=0;s<C;s++)D[e]=(s*v-b)*r,D[t]=o*i,D[n]=S,c.push(D.x,D.y,D.z),D[e]=0,D[t]=0,D[n]=m>0?1:-1,l.push(D.x,D.y,D.z),u.push(s/h),u.push(1-a/g),T+=1}for(let e=0;e<g;e++)for(let t=0;t<h;t++){let n=d+t+C*e,r=d+t+C*(e+1),i=d+(t+1)+C*(e+1),a=d+(t+1)+C*e;s.push(n,r,a),s.push(r,i,a),E+=6}o.addGroup(f,E,_),f+=E,d+=T}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}},ff=class e extends lu{constructor(e=1,t=1,n=1,r=32,i=1,a=!1,o=0,s=Math.PI*2){super(),this.type=`CylinderGeometry`,this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:r,heightSegments:i,openEnded:a,thetaStart:o,thetaLength:s};let c=this;r=Math.floor(r),i=Math.floor(i);let l=[],u=[],d=[],f=[],p=0,m=[],h=n/2,g=0;(function(){let a=new J,_=new J,v=0,y=(t-e)/n;for(let c=0;c<=i;c++){let l=[],g=c/i,v=g*(t-e)+e;for(let e=0;e<=r;e++){let t=e/r,i=t*s+o,c=Math.sin(i),m=Math.cos(i);_.x=v*c,_.y=-g*n+h,_.z=v*m,u.push(_.x,_.y,_.z),a.set(c,y,m).normalize(),d.push(a.x,a.y,a.z),f.push(t,1-g),l.push(p++)}m.push(l)}for(let n=0;n<r;n++)for(let r=0;r<i;r++){let a=m[r][n],o=m[r+1][n],s=m[r+1][n+1],c=m[r][n+1];(e>0||r!==0)&&(l.push(a,o,c),v+=3),(t>0||r!==i-1)&&(l.push(o,s,c),v+=3)}c.addGroup(g,v,0),g+=v})(),a===!1&&(e>0&&_(!0),t>0&&_(!1)),this.setIndex(l),this.setAttribute(`position`,new wl(u,3)),this.setAttribute(`normal`,new wl(d,3)),this.setAttribute(`uv`,new wl(f,2));function _(n){let i=p,a=new q,m=new J,_=0,v=n===!0?e:t,y=n===!0?1:-1;for(let e=1;e<=r;e++)u.push(0,h*y,0),d.push(0,y,0),f.push(.5,.5),p++;let b=p;for(let e=0;e<=r;e++){let t=e/r*s+o,n=Math.cos(t),i=Math.sin(t);m.x=v*i,m.y=h*y,m.z=v*n,u.push(m.x,m.y,m.z),d.push(0,y,0),a.x=n*.5+.5,a.y=i*.5*y+.5,f.push(a.x,a.y),p++}for(let e=0;e<r;e++){let t=i+e,r=b+e;n===!0?l.push(r,r+1,t):l.push(r+1,r,t),_+=3}c.addGroup(g,_,n===!0?1:2),g+=_}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}},pf=class e extends lu{constructor(e=[],t=[],n=1,r=0){super(),this.type=`PolyhedronGeometry`,this.parameters={vertices:e,indices:t,radius:n,detail:r};let i=[],a=[];(function(e){let n=new J,r=new J,i=new J;for(let a=0;a<t.length;a+=3)l(t[a+0],n),l(t[a+1],r),l(t[a+2],i),o(n,r,i,e)})(r),function(e){let t=new J;for(let n=0;n<i.length;n+=3)t.x=i[n+0],t.y=i[n+1],t.z=i[n+2],t.normalize().multiplyScalar(e),i[n+0]=t.x,i[n+1]=t.y,i[n+2]=t.z}(n),function(){let e=new J;for(let t=0;t<i.length;t+=3){e.x=i[t+0],e.y=i[t+1],e.z=i[t+2];let n=f(e)/2/Math.PI+.5,r=p(e)/Math.PI+.5;a.push(n,1-r)}u(),s()}(),this.setAttribute(`position`,new wl(i,3)),this.setAttribute(`normal`,new wl(i.slice(),3)),this.setAttribute(`uv`,new wl(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(e,t,n,r){let i=r+1,a=[];for(let r=0;r<=i;r++){a[r]=[];let o=e.clone().lerp(n,r/i),s=t.clone().lerp(n,r/i),c=i-r;for(let e=0;e<=c;e++)e===0&&r===i?a[r][e]=o:a[r][e]=o.clone().lerp(s,e/c)}for(let e=0;e<i;e++)for(let t=0;t<2*(i-e)-1;t++){let n=Math.floor(t/2);t%2==0?(c(a[e][n+1]),c(a[e+1][n]),c(a[e][n])):(c(a[e][n+1]),c(a[e+1][n+1]),c(a[e+1][n]))}}function s(){for(let e=0;e<a.length;e+=6){let t=a[e+0],n=a[e+2],r=a[e+4];Math.max(t,n,r)>.9&&Math.min(t,n,r)<.1&&(t<.2&&(a[e+0]+=1),n<.2&&(a[e+2]+=1),r<.2&&(a[e+4]+=1))}}function c(e){i.push(e.x,e.y,e.z)}function l(t,n){let r=t*3;n.x=e[r+0],n.y=e[r+1],n.z=e[r+2]}function u(){let e=new J,t=new J,n=new J,r=new J,o=new q,s=new q,c=new q;for(let l=0,u=0;l<i.length;l+=9,u+=6){e.set(i[l+0],i[l+1],i[l+2]),t.set(i[l+3],i[l+4],i[l+5]),n.set(i[l+6],i[l+7],i[l+8]),o.set(a[u+0],a[u+1]),s.set(a[u+2],a[u+3]),c.set(a[u+4],a[u+5]),r.copy(e).add(t).add(n).divideScalar(3);let p=f(r);d(o,u+0,e,p),d(s,u+2,t,p),d(c,u+4,n,p)}}function d(e,t,n,r){r<0&&e.x===1&&(a[t]=e.x-1),n.x===0&&n.z===0&&(a[t]=r/2/Math.PI+.5)}function f(e){return Math.atan2(e.z,-e.x)}function p(e){return Math.atan2(-e.y,Math.sqrt(e.x*e.x+e.z*e.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.vertices,t.indices,t.radius,t.detail)}},mf=class e extends pf{constructor(e=1,t=0){let n=(1+Math.sqrt(5))/2,r=1/n,i=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-r,-n,0,-r,n,0,r,-n,0,r,n,-r,-n,0,-r,n,0,r,-n,0,r,n,0,-n,0,-r,n,0,-r,-n,0,r,n,0,r];super(i,[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9],e,t),this.type=`DodecahedronGeometry`,this.parameters={radius:e,detail:t}}static fromJSON(t){return new e(t.radius,t.detail)}},hf=class{constructor(){this.type=`Curve`,this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){W(`Curve: .getPoint() not implemented.`)}getPointAt(e,t){let n=this.getUtoTmapping(e);return this.getPoint(n,t)}getPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPoint(n/e));return t}getSpacedPoints(e=5){let t=[];for(let n=0;n<=e;n++)t.push(this.getPointAt(n/e));return t}getLength(){let e=this.getLengths();return e[e.length-1]}getLengths(e=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===e+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let t=[],n,r=this.getPoint(0),i=0;t.push(0);for(let a=1;a<=e;a++)n=this.getPoint(a/e),i+=n.distanceTo(r),t.push(i),r=n;return this.cacheArcLengths=t,t}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(e,t=null){let n=this.getLengths(),r=0,i=n.length,a;a=t||e*n[i-1];let o=0,s=i-1,c;for(;o<=s;)if(r=Math.floor(o+(s-o)/2),(c=n[r]-a)<0)o=r+1;else if(c>0)s=r-1;else{s=r;break}if(r=s,n[r]===a)return r/(i-1);let l=n[r],u=n[r+1]-l,d=(a-l)/u;return(r+d)/(i-1)}getTangent(e,t){let n=1e-4,r=e-n,i=e+n;r<0&&(r=0),i>1&&(i=1);let a=this.getPoint(r),o=this.getPoint(i),s=t||(a.isVector2?new q:new J);return s.copy(o).sub(a).normalize(),s}getTangentAt(e,t){let n=this.getUtoTmapping(e);return this.getTangent(n,t)}computeFrenetFrames(e,t=!1){let n=new J,r=[],i=[],a=[],o=new J,s=new X;for(let t=0;t<=e;t++){let n=t/e;r[t]=this.getTangentAt(n,new J)}i[0]=new J,a[0]=new J;let c=Number.MAX_VALUE,l=Math.abs(r[0].x),u=Math.abs(r[0].y),d=Math.abs(r[0].z);l<=c&&(c=l,n.set(1,0,0)),u<=c&&(c=u,n.set(0,1,0)),d<=c&&n.set(0,0,1),o.crossVectors(r[0],n).normalize(),i[0].crossVectors(r[0],o),a[0].crossVectors(r[0],i[0]);for(let t=1;t<=e;t++){if(i[t]=i[t-1].clone(),a[t]=a[t-1].clone(),o.crossVectors(r[t-1],r[t]),o.length()>2**-52){o.normalize();let e=Math.acos(K(r[t-1].dot(r[t]),-1,1));i[t].applyMatrix4(s.makeRotationAxis(o,e))}a[t].crossVectors(r[t],i[t])}if(t===!0){let t=Math.acos(K(i[0].dot(i[e]),-1,1));t/=e,r[0].dot(o.crossVectors(i[0],i[e]))>0&&(t=-t);for(let n=1;n<=e;n++)i[n].applyMatrix4(s.makeRotationAxis(r[n],t*n)),a[n].crossVectors(r[n],i[n])}return{tangents:r,normals:i,binormals:a}}clone(){return new this.constructor().copy(this)}copy(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let e={metadata:{version:4.7,type:`Curve`,generator:`Curve.toJSON`}};return e.arcLengthDivisions=this.arcLengthDivisions,e.type=this.type,e}fromJSON(e){return this.arcLengthDivisions=e.arcLengthDivisions,this.cacheArcLengths=null,this}},gf=class extends hf{constructor(e=0,t=0,n=1,r=1,i=0,a=Math.PI*2,o=!1,s=0){super(),this.isEllipseCurve=!0,this.type=`EllipseCurve`,this.aX=e,this.aY=t,this.xRadius=n,this.yRadius=r,this.aStartAngle=i,this.aEndAngle=a,this.aClockwise=o,this.aRotation=s}getPoint(e,t=new q){let n=t,r=Math.PI*2,i=this.aEndAngle-this.aStartAngle,a=Math.abs(i)<2**-52;for(;i<0;)i+=r;for(;i>r;)i-=r;i<2**-52&&(i=a?0:r),this.aClockwise===!0&&!a&&(i===r?i=-r:i-=r);let o=this.aStartAngle+e*i,s=this.aX+this.xRadius*Math.cos(o),c=this.aY+this.yRadius*Math.sin(o);if(this.aRotation!==0){let e=Math.cos(this.aRotation),t=Math.sin(this.aRotation),n=s-this.aX,r=c-this.aY;s=n*e-r*t+this.aX,c=n*t+r*e+this.aY}return n.set(s,c)}copy(e){return super.copy(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}toJSON(){let e=super.toJSON();return e.aX=this.aX,e.aY=this.aY,e.xRadius=this.xRadius,e.yRadius=this.yRadius,e.aStartAngle=this.aStartAngle,e.aEndAngle=this.aEndAngle,e.aClockwise=this.aClockwise,e.aRotation=this.aRotation,e}fromJSON(e){return super.fromJSON(e),this.aX=e.aX,this.aY=e.aY,this.xRadius=e.xRadius,this.yRadius=e.yRadius,this.aStartAngle=e.aStartAngle,this.aEndAngle=e.aEndAngle,this.aClockwise=e.aClockwise,this.aRotation=e.aRotation,this}},_f=class extends gf{constructor(e,t,n,r,i,a){super(e,t,n,n,r,i,a),this.isArcCurve=!0,this.type=`ArcCurve`}};function vf(){let e=0,t=0,n=0,r=0;function i(i,a,o,s){e=i,t=o,n=-3*i+3*a-2*o-s,r=2*i-2*a+o+s}return{initCatmullRom:function(e,t,n,r,a){i(t,n,a*(n-e),a*(r-t))},initNonuniformCatmullRom:function(e,t,n,r,a,o,s){let c=(t-e)/a-(n-e)/(a+o)+(n-t)/o,l=(n-t)/o-(r-t)/(o+s)+(r-n)/s;c*=o,l*=o,i(t,n,c,l)},calc:function(i){let a=i*i,o=a*i;return e+t*i+n*a+r*o}}}var yf=new J,bf=new J,xf=new vf,Sf=new vf,Cf=new vf,wf=class extends hf{constructor(e=[],t=!1,n=`centripetal`,r=.5){super(),this.isCatmullRomCurve3=!0,this.type=`CatmullRomCurve3`,this.points=e,this.closed=t,this.curveType=n,this.tension=r}getPoint(e,t=new J){let n=t,r=this.points,i=r.length,a=(i-+!this.closed)*e,o=Math.floor(a),s=a-o,c,l;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/i)+1)*i:s===0&&o===i-1&&(o=i-2,s=1),this.closed||o>0?c=r[(o-1)%i]:(bf.subVectors(r[0],r[1]).add(r[0]),c=bf);let u=r[o%i],d=r[(o+1)%i];if(this.closed||o+2<i?l=r[(o+2)%i]:(yf.subVectors(r[i-1],r[i-2]).add(r[i-1]),l=yf),this.curveType===`centripetal`||this.curveType===`chordal`){let e=this.curveType===`chordal`?.5:.25,t=c.distanceToSquared(u)**+e,n=u.distanceToSquared(d)**+e,r=d.distanceToSquared(l)**+e;n<1e-4&&(n=1),t<1e-4&&(t=n),r<1e-4&&(r=n),xf.initNonuniformCatmullRom(c.x,u.x,d.x,l.x,t,n,r),Sf.initNonuniformCatmullRom(c.y,u.y,d.y,l.y,t,n,r),Cf.initNonuniformCatmullRom(c.z,u.z,d.z,l.z,t,n,r)}else this.curveType===`catmullrom`&&(xf.initCatmullRom(c.x,u.x,d.x,l.x,this.tension),Sf.initCatmullRom(c.y,u.y,d.y,l.y,this.tension),Cf.initCatmullRom(c.z,u.z,d.z,l.z,this.tension));return n.set(xf.calc(s),Sf.calc(s),Cf.calc(s)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e.closed=this.closed,e.curveType=this.curveType,e.tension=this.tension,e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new J().fromArray(n))}return this.closed=e.closed,this.curveType=e.curveType,this.tension=e.tension,this}};function Tf(e,t,n,r,i){let a=(r-t)*.5,o=(i-n)*.5,s=e*e,c=e*s;return(2*n-2*r+a+o)*c+(-3*n+3*r-2*a-o)*s+a*e+n}function Ef(e,t,n,r){return function(e,t){let n=1-e;return n*n*t}(e,t)+function(e,t){return 2*(1-e)*e*t}(e,n)+function(e,t){return e*e*t}(e,r)}function ep(e,t,n,r,i){return function(e,t){let n=1-e;return n*n*n*t}(e,t)+function(e,t){let n=1-e;return 3*n*n*e*t}(e,n)+function(e,t){return 3*(1-e)*e*e*t}(e,r)+function(e,t){return e*e*e*t}(e,i)}var tp=class extends hf{constructor(e=new q,t=new q,n=new q,r=new q){super(),this.isCubicBezierCurve=!0,this.type=`CubicBezierCurve`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new q){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(ep(e,r.x,i.x,a.x,o.x),ep(e,r.y,i.y,a.y,o.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},np=class extends hf{constructor(e=new J,t=new J,n=new J,r=new J){super(),this.isCubicBezierCurve3=!0,this.type=`CubicBezierCurve3`,this.v0=e,this.v1=t,this.v2=n,this.v3=r}getPoint(e,t=new J){let n=t,r=this.v0,i=this.v1,a=this.v2,o=this.v3;return n.set(ep(e,r.x,i.x,a.x,o.x),ep(e,r.y,i.y,a.y,o.y),ep(e,r.z,i.z,a.z,o.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this.v3.copy(e.v3),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e.v3=this.v3.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this.v3.fromArray(e.v3),this}},rp=class extends hf{constructor(e=new q,t=new q){super(),this.isLineCurve=!0,this.type=`LineCurve`,this.v1=e,this.v2=t}getPoint(e,t=new q){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new q){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ip=class extends hf{constructor(e=new J,t=new J){super(),this.isLineCurve3=!0,this.type=`LineCurve3`,this.v1=e,this.v2=t}getPoint(e,t=new J){let n=t;return e===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(e).add(this.v1)),n}getPointAt(e,t){return this.getPoint(e,t)}getTangent(e,t=new J){return t.subVectors(this.v2,this.v1).normalize()}getTangentAt(e,t){return this.getTangent(e,t)}copy(e){return super.copy(e),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},ap=class extends hf{constructor(e=new q,t=new q,n=new q){super(),this.isQuadraticBezierCurve=!0,this.type=`QuadraticBezierCurve`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new q){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Ef(e,r.x,i.x,a.x),Ef(e,r.y,i.y,a.y)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},op=class extends hf{constructor(e=new J,t=new J,n=new J){super(),this.isQuadraticBezierCurve3=!0,this.type=`QuadraticBezierCurve3`,this.v0=e,this.v1=t,this.v2=n}getPoint(e,t=new J){let n=t,r=this.v0,i=this.v1,a=this.v2;return n.set(Ef(e,r.x,i.x,a.x),Ef(e,r.y,i.y,a.y),Ef(e,r.z,i.z,a.z)),n}copy(e){return super.copy(e),this.v0.copy(e.v0),this.v1.copy(e.v1),this.v2.copy(e.v2),this}toJSON(){let e=super.toJSON();return e.v0=this.v0.toArray(),e.v1=this.v1.toArray(),e.v2=this.v2.toArray(),e}fromJSON(e){return super.fromJSON(e),this.v0.fromArray(e.v0),this.v1.fromArray(e.v1),this.v2.fromArray(e.v2),this}},sp=Object.freeze({__proto__:null,ArcCurve:_f,CatmullRomCurve3:wf,CubicBezierCurve:tp,CubicBezierCurve3:np,EllipseCurve:gf,LineCurve:rp,LineCurve3:ip,QuadraticBezierCurve:ap,QuadraticBezierCurve3:op,SplineCurve:class extends hf{constructor(e=[]){super(),this.isSplineCurve=!0,this.type=`SplineCurve`,this.points=e}getPoint(e,t=new q){let n=t,r=this.points,i=(r.length-1)*e,a=Math.floor(i),o=i-a,s=r[a===0?a:a-1],c=r[a],l=r[a>r.length-2?r.length-1:a+1],u=r[a>r.length-3?r.length-1:a+2];return n.set(Tf(o,s.x,c.x,l.x,u.x),Tf(o,s.y,c.y,l.y,u.y)),n}copy(e){super.copy(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(n.clone())}return this}toJSON(){let e=super.toJSON();e.points=[];for(let t=0,n=this.points.length;t<n;t++){let n=this.points[t];e.points.push(n.toArray())}return e}fromJSON(e){super.fromJSON(e),this.points=[];for(let t=0,n=e.points.length;t<n;t++){let n=e.points[t];this.points.push(new q().fromArray(n))}return this}}}),cp=class e extends lu{constructor(e=1,t=1,n=1,r=1){super(),this.type=`PlaneGeometry`,this.parameters={width:e,height:t,widthSegments:n,heightSegments:r};let i=e/2,a=t/2,o=Math.floor(n),s=Math.floor(r),c=o+1,l=s+1,u=e/o,d=t/s,f=[],p=[],m=[],h=[];for(let e=0;e<l;e++){let t=e*d-a;for(let n=0;n<c;n++){let r=n*u-i;p.push(r,-t,0),m.push(0,0,1),h.push(n/o),h.push(1-e/s)}}for(let e=0;e<s;e++)for(let t=0;t<o;t++){let n=t+c*e,r=t+c*(e+1),i=t+1+c*(e+1),a=t+1+c*e;f.push(n,r,a),f.push(r,i,a)}this.setIndex(f),this.setAttribute(`position`,new wl(p,3)),this.setAttribute(`normal`,new wl(m,3)),this.setAttribute(`uv`,new wl(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.width,t.height,t.widthSegments,t.heightSegments)}},lp=class e extends lu{constructor(e=1,t=32,n=16,r=0,i=Math.PI*2,a=0,o=Math.PI){super(),this.type=`SphereGeometry`,this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:r,phiLength:i,thetaStart:a,thetaLength:o},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));let s=Math.min(a+o,Math.PI),c=0,l=[],u=new J,d=new J,f=[],p=[],m=[],h=[];for(let f=0;f<=n;f++){let g=[],_=f/n,v=a+_*o,y=e*Math.cos(v),b=Math.sqrt(e*e-y*y),x=0;f===0&&a===0?x=.5/t:f===n&&s===Math.PI&&(x=-.5/t);for(let e=0;e<=t;e++){let n=e/t,a=r+n*i;u.x=-b*Math.cos(a),u.y=y,u.z=b*Math.sin(a),p.push(u.x,u.y,u.z),d.copy(u).normalize(),m.push(d.x,d.y,d.z),h.push(n+x,1-_),g.push(c++)}l.push(g)}for(let e=0;e<n;e++)for(let r=0;r<t;r++){let t=l[e][r+1],i=l[e][r],o=l[e+1][r],c=l[e+1][r+1];(e!==0||a>0)&&f.push(t,i,c),(e!==n-1||s<Math.PI)&&f.push(i,o,c)}this.setIndex(f),this.setAttribute(`position`,new wl(p,3)),this.setAttribute(`normal`,new wl(m,3)),this.setAttribute(`uv`,new wl(h,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(t){return new e(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}},up=class e extends lu{constructor(e=new op(new J(-1,-1,0),new J(-1,1,0),new J(1,1,0)),t=64,n=1,r=8,i=!1){super(),this.type=`TubeGeometry`,this.parameters={path:e,tubularSegments:t,radius:n,radialSegments:r,closed:i};let a=e.computeFrenetFrames(t,i);this.tangents=a.tangents,this.normals=a.normals,this.binormals=a.binormals;let o=new J,s=new J,c=new q,l=new J,u=[],d=[],f=[],p=[];(function(){for(let e=0;e<t;e++)m(e);m(i===!1?t:0),function(){for(let e=0;e<=t;e++)for(let n=0;n<=r;n++)c.x=e/t,c.y=n/r,f.push(c.x,c.y)}(),h()})(),this.setIndex(p),this.setAttribute(`position`,new wl(u,3)),this.setAttribute(`normal`,new wl(d,3)),this.setAttribute(`uv`,new wl(f,2));function m(i){l=e.getPointAt(i/t,l);let c=a.normals[i],f=a.binormals[i];for(let e=0;e<=r;e++){let t=e/r*Math.PI*2,i=Math.sin(t),a=-Math.cos(t);s.x=a*c.x+i*f.x,s.y=a*c.y+i*f.y,s.z=a*c.z+i*f.z,s.normalize(),d.push(s.x,s.y,s.z),o.x=l.x+n*s.x,o.y=l.y+n*s.y,o.z=l.z+n*s.z,u.push(o.x,o.y,o.z)}}function h(){for(let e=1;e<=t;e++)for(let t=1;t<=r;t++){let n=(r+1)*(e-1)+(t-1),i=(r+1)*e+(t-1),a=(r+1)*e+t,o=(r+1)*(e-1)+t;p.push(n,i,o),p.push(i,a,o)}}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}toJSON(){let e=super.toJSON();return e.path=this.parameters.path.toJSON(),e}static fromJSON(t){return new e(new sp[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};function dp(e){let t={};for(let n in e){t[n]={};for(let r in e[n]){let i=e[n][r];if(pp(i))i.isRenderTargetTexture?(W(`UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms().`),t[n][r]=null):t[n][r]=i.clone();else if(Array.isArray(i)){if(pp(i[0])){let e=[];for(let t=0,n=i.length;t<n;t++)e[t]=i[t].clone();t[n][r]=e}else t[n][r]=i.slice()}else t[n][r]=i}}return t}function fp(e){let t={};for(let n=0;n<e.length;n++){let r=dp(e[n]);for(let e in r)t[e]=r[e]}return t}function pp(e){return e&&(e.isColor||e.isMatrix3||e.isMatrix4||e.isVector2||e.isVector3||e.isVector4||e.isTexture||e.isQuaternion)}function mp(e){let t=[];for(let n=0;n<e.length;n++)t.push(e[n].clone());return t}function hp(e){let t=e.getRenderTarget();return t===null?e.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:_o.workingColorSpace}var gp={clone:dp,merge:fp},_p=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,vp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,yp=class extends hu{constructor(e){super(),this.isShaderMaterial=!0,this.type=`ShaderMaterial`,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=_p,this.fragmentShader=vp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=dp(e.uniforms),this.uniformsGroups=mp(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){let t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(let n in this.uniforms){let r=this.uniforms[n].value;r&&r.isTexture?t.uniforms[n]={type:`t`,value:r.toJSON(e).uuid}:r&&r.isColor?t.uniforms[n]={type:`c`,value:r.getHex()}:r&&r.isVector2?t.uniforms[n]={type:`v2`,value:r.toArray()}:r&&r.isVector3?t.uniforms[n]={type:`v3`,value:r.toArray()}:r&&r.isVector4?t.uniforms[n]={type:`v4`,value:r.toArray()}:r&&r.isMatrix3?t.uniforms[n]={type:`m3`,value:r.toArray()}:r&&r.isMatrix4?t.uniforms[n]={type:`m4`,value:r.toArray()}:t.uniforms[n]={value:r}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;let n={};for(let e in this.extensions)this.extensions[e]===!0&&(n[e]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}fromJSON(e,t){if(super.fromJSON(e,t),e.uniforms!==void 0)for(let n in e.uniforms){let r=e.uniforms[n];switch(this.uniforms[n]={},r.type){case`t`:this.uniforms[n].value=t[r.value]||null;break;case`c`:this.uniforms[n].value=new pc().setHex(r.value);break;case`v2`:this.uniforms[n].value=new q().fromArray(r.value);break;case`v3`:this.uniforms[n].value=new J().fromArray(r.value);break;case`v4`:this.uniforms[n].value=new ts().fromArray(r.value);break;case`m3`:this.uniforms[n].value=new Y().fromArray(r.value);break;case`m4`:this.uniforms[n].value=new X().fromArray(r.value);break;default:this.uniforms[n].value=r.value}}if(e.defines!==void 0&&(this.defines=e.defines),e.vertexShader!==void 0&&(this.vertexShader=e.vertexShader),e.fragmentShader!==void 0&&(this.fragmentShader=e.fragmentShader),e.glslVersion!==void 0&&(this.glslVersion=e.glslVersion),e.extensions!==void 0)for(let t in e.extensions)this.extensions[t]=e.extensions[t];return e.lights!==void 0&&(this.lights=e.lights),e.clipping!==void 0&&(this.clipping=e.clipping),this}},bp=class extends yp{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type=`RawShaderMaterial`}},xp=class extends hu{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type=`MeshStandardMaterial`,this.defines={STANDARD:``},this.color=new pc(0xffffff),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new pc(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=0,this.normalScale=new q(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new hs,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap=`round`,this.wireframeLinejoin=`round`,this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:``},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}},Sp=class extends hu{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type=`MeshDepthMaterial`,this.depthPacking=ca,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}},Cp=class extends hu{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type=`MeshDistanceMaterial`,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}};function wp(e,t){return!e||e.constructor===t?e:typeof t.BYTES_PER_ELEMENT==`number`?new t(e):Array.prototype.slice.call(e)}function Tp(e){return e!==void 0&&e.inTangents!==void 0&&e.outTangents!==void 0}var Ep=class{constructor(e,t,n,r){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=r===void 0?new t.constructor(n):r,this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,n=this._cachedIndex,r=t[n],i=t[n-1];e:{t:{let a;n:{r:if(!(e<r)){for(let a=n+2;;){if(r===void 0){if(e<i)break r;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(i=r,r=t[++n],e<r)break t}a=t.length;break n}if(!(e>=i)){let o=t[1];e<o&&(n=2,i=o);for(let a=n-2;;){if(i===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===a)break;if(r=i,i=t[--n-1],e>=i)break t}a=n,n=0;break n}break e}for(;n<a;){let r=n+a>>>1;e<t[r]?a=r:n=r+1}if(r=t[n],(i=t[n-1])===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,i,r)}return this.interpolate_(n,i,e,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,n=this.sampleValues,r=this.valueSize,i=e*r;for(let e=0;e!==r;++e)t[e]=n[i+e];return t}interpolate_(){throw Error(`THREE.Interpolant: Call to abstract method.`)}intervalChanged_(){}},em=class extends Ep{constructor(e,t,n,r){super(e,t,n,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:aa,endingEnd:aa}}intervalChanged_(e,t,n){let r=this.parameterPositions,i=e-2,a=e+1,o=r[i],s=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case oa:i=e,o=2*t-n;break;case sa:i=r.length-2,o=t+r[i]-r[i+1];break;default:i=e,o=n}if(s===void 0)switch(this.getSettings_().endingEnd){case oa:a=e,s=2*n-t;break;case sa:a=1,s=n+r[1]-r[0];break;default:a=e-1,s=t}let c=(n-t)*.5,l=this.valueSize;this._weightPrev=c/(t-o),this._weightNext=c/(s-n),this._offsetPrev=i*l,this._offsetNext=a*l}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this._offsetPrev,u=this._offsetNext,d=this._weightPrev,f=this._weightNext,p=(n-t)/(r-t),m=p*p,h=m*p,g=-d*h+2*d*m-d*p,_=(1+d)*h+(-1.5-2*d)*m+(-.5+d)*p+1,v=(-1-f)*h+(1.5+f)*m+.5*p,y=f*h-f*m;for(let e=0;e!==o;++e)i[e]=g*a[l+e]+_*a[c+e]+v*a[s+e]+y*a[u+e];return i}},tm=class extends Ep{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=(n-t)/(r-t),u=1-l;for(let e=0;e!==o;++e)i[e]=a[c+e]*u+a[s+e]*l;return i}},nm=class extends Ep{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e){return this.copySampleValue_(e-1)}},rm=class extends Ep{interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=e*o,c=s-o,l=this.inTangents,u=this.outTangents;if(!l||!u){let e=(n-t)/(r-t),l=1-e;for(let t=0;t!==o;++t)i[t]=a[c+t]*l+a[s+t]*e;return i}let d=o*2,f=e-1;for(let p=0;p!==o;++p){let o=a[c+p],m=a[s+p],h=f*d+p*2,g=u[h],_=u[h+1],v=e*d+p*2,y=l[v],b=l[v+1],x=om(n,t,g,y,r);i[p]=im(x,o,_,b,m)}return i}};function im(e,t,n,r,i){let a=1-e;return a*a*a*t+3*a*a*e*n+3*a*e*e*r+e*e*e*i}function am(e,t,n,r,i){let a=1-e;return 3*a*a*(n-t)+6*a*e*(r-n)+3*e*e*(i-r)}function om(e,t,n,r,i){let a=(e-t)/(i-t);for(let o=0;o<8;o++){let o=im(a,t,n,r,i)-e;if(Math.abs(o)<1e-10)break;let s=am(a,t,n,r,i);if(Math.abs(s)<1e-10)break;a=Math.max(0,Math.min(1,a-o/s))}return a}var sm=class{constructor(e,t,n,r){if(e===void 0)throw Error(`THREE.KeyframeTrack: track name is undefined`);if(t===void 0||t.length===0)throw Error(`THREE.KeyframeTrack: no keyframes in track named `+e);this.name=e,this.times=wp(t,this.TimeBufferType),this.values=wp(n,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:wp(e.times,Array),values:wp(e.values,Array)};let t=e.getInterpolation();t!==e.DefaultInterpolation&&(n.interpolation=t),Tp(e.settings)&&(n.settings={inTangents:wp(e.settings.inTangents,Array),outTangents:wp(e.settings.outTangents,Array)})}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new nm(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new tm(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new em(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new rm(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ta:t=this.InterpolantFactoryMethodDiscrete;break;case na:t=this.InterpolantFactoryMethodLinear;break;case ra:t=this.InterpolantFactoryMethodSmooth;break;case ia:t=this.InterpolantFactoryMethodBezier}if(t===void 0){let t=`unsupported interpolation for `+this.ValueTypeName+` keyframe track named `+this.name;if(this.createInterpolant===void 0){if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw Error(t)}return W(`KeyframeTrack:`,t),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ta;case this.InterpolantFactoryMethodLinear:return na;case this.InterpolantFactoryMethodSmooth:return ra;case this.InterpolantFactoryMethodBezier:return ia}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]+=e;Tp(this.settings)&&(cm(this.settings.inTangents,e),cm(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let n=0,r=t.length;n!==r;++n)t[n]*=e;Tp(this.settings)&&(lm(this.settings.inTangents,e),lm(this.settings.outTangents,e))}return this}trim(e,t){let n=this.times,r=n.length,i=0,a=r-1;for(;i!==r&&n[i]<e;)++i;for(;a!==-1&&n[a]>t;)--a;if(++a,i!==0||a!==r){i>=a&&(a=Math.max(a,1),i=a-1);let e=this.getValueSize();this.times=n.slice(i,a),this.values=this.values.slice(i*e,a*e)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(G(`KeyframeTrack: Invalid value size in track.`,this),e=!1);let n=this.times,r=this.values,i=n.length;i===0&&(G(`KeyframeTrack: Track is empty.`,this),e=!1);let a=null;for(let t=0;t!==i;t++){let r=n[t];if(typeof r==`number`&&isNaN(r)){G(`KeyframeTrack: Time is not a valid number.`,this,t,r),e=!1;break}if(a!==null&&a>r){G(`KeyframeTrack: Out of order keys.`,this,t,r,a),e=!1;break}a=r}if(r!==void 0&&_a(r))for(let t=0,n=r.length;t!==n;++t){let n=r[t];if(isNaN(n)){G(`KeyframeTrack: Value is not a valid number.`,this,t,n),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),r=this.getInterpolation()===ra,i=e.length-1,a=1;for(let o=1;o<i;++o){let i=!1,s=e[o];if(s!==e[o+1]&&(o!==1||s!==e[0])){if(r)i=!0;else{let e=o*n,r=e-n,a=e+n;for(let o=0;o!==n;++o){let n=t[e+o];if(n!==t[r+o]||n!==t[a+o]){i=!0;break}}}}if(i){if(o!==a){e[a]=e[o];let r=o*n,i=a*n;for(let e=0;e!==n;++e)t[i+e]=t[r+e]}++a}}if(i>0){e[a]=e[i];for(let e=i*n,r=a*n,o=0;o!==n;++o)t[r+o]=t[e+o];++a}return a===e.length?(this.times=e,this.values=t):(this.times=e.slice(0,a),this.values=t.slice(0,a*n)),this}clone(){let e=this.times.slice(),t=this.values.slice(),n=new this.constructor(this.name,e,t);return n.createInterpolant=this.createInterpolant,Tp(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function cm(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]+=t}function lm(e,t){for(let n=0,r=e.length;n!==r;n+=2)e[n]*=t}sm.prototype.ValueTypeName=``,sm.prototype.TimeBufferType=Float32Array,sm.prototype.ValueBufferType=Float32Array,sm.prototype.DefaultInterpolation=na;var um=class extends sm{constructor(e,t,n){super(e,t,n)}};um.prototype.ValueTypeName=`bool`,um.prototype.ValueBufferType=Array,um.prototype.DefaultInterpolation=ta,um.prototype.InterpolantFactoryMethodLinear=void 0,um.prototype.InterpolantFactoryMethodSmooth=void 0;var dm=class extends sm{constructor(e,t,n,r){super(e,t,n,r)}};dm.prototype.ValueTypeName=`color`;var fm=class extends sm{constructor(e,t,n,r){super(e,t,n,r)}};fm.prototype.ValueTypeName=`number`;var pm=class extends Ep{constructor(e,t,n,r){super(e,t,n,r)}interpolate_(e,t,n,r){let i=this.resultBuffer,a=this.sampleValues,o=this.valueSize,s=(n-t)/(r-t),c=e*o;for(let e=c+o;c!==e;c+=4)uo.slerpFlat(i,0,a,c-o,a,c,s);return i}},mm=class extends sm{constructor(e,t,n,r){super(e,t,n,r)}InterpolantFactoryMethodLinear(e){return new pm(this.times,this.values,this.getValueSize(),e)}};mm.prototype.ValueTypeName=`quaternion`,mm.prototype.InterpolantFactoryMethodSmooth=void 0;var hm=class extends sm{constructor(e,t,n){super(e,t,n)}};hm.prototype.ValueTypeName=`string`,hm.prototype.ValueBufferType=Array,hm.prototype.DefaultInterpolation=ta,hm.prototype.InterpolantFactoryMethodLinear=void 0,hm.prototype.InterpolantFactoryMethodSmooth=void 0;var gm=class extends sm{constructor(e,t,n,r){super(e,t,n,r)}};gm.prototype.ValueTypeName=`vector`;var _m={enabled:!1,files:{},add:function(e,t){this.enabled!==!1&&(vm(e)||(this.files[e]=t))},get:function(e){if(this.enabled!==!1&&!vm(e))return this.files[e]},remove:function(e){delete this.files[e]},clear:function(){this.files={}}};function vm(e){try{let t=e.slice(e.indexOf(`:`)+1);return new URL(t).protocol===`blob:`}catch{return!1}}var ym=new class{constructor(e,t,n){let r=this,i=!1,a=0,o=0,s,c=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(e){o++,i===!1&&r.onStart!==void 0&&r.onStart(e,a,o),i=!0},this.itemEnd=function(e){a++,r.onProgress!==void 0&&r.onProgress(e,a,o),a===o&&(i=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(e){r.onError!==void 0&&r.onError(e)},this.resolveURL=function(e){return e=e.normalize(`NFC`),s?s(e):e},this.setURLModifier=function(e){return s=e,this},this.addHandler=function(e,t){return c.push(e,t),this},this.removeHandler=function(e){let t=c.indexOf(e);return t!==-1&&c.splice(t,2),this},this.getHandler=function(e){for(let t=0,n=c.length;t<n;t+=2){let n=c[t],r=c[t+1];if(n.global&&(n.lastIndex=0),n.test(e))return r}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||=new AbortController,this._abortController}},bm=class{constructor(e){this.manager=e===void 0?ym:e,this.crossOrigin=`anonymous`,this.withCredentials=!1,this.path=``,this.resourcePath=``,this.requestHeader={},this.priority=`auto`,this.cache=`default`,typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}load(){}loadAsync(e,t){let n=this;return new Promise(function(r,i){n.load(e,r,t,i)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};bm.DEFAULT_MATERIAL_NAME=`__DEFAULT`;var xm=new WeakMap,Sm=class extends bm{constructor(e){super(e)}load(e,t,n,r){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);let i=this,a=_m.get(`image:${e}`);if(a!==void 0){if(a.complete===!0)i.manager.itemStart(e),setTimeout(function(){t&&t(a),i.manager.itemEnd(e)},0);else{let e=xm.get(a);e===void 0&&(e=[],xm.set(a,e)),e.push({onLoad:t,onError:r})}return a}let o=va(`img`);function s(){l(),t&&t(this);let n=xm.get(this)||[];for(let e=0;e<n.length;e++){let t=n[e];t.onLoad&&t.onLoad(this)}xm.delete(this),i.manager.itemEnd(e)}function c(t){l(),r&&r(t),_m.remove(`image:${e}`);let n=xm.get(this)||[];for(let e=0;e<n.length;e++){let r=n[e];r.onError&&r.onError(t)}xm.delete(this),i.manager.itemError(e),i.manager.itemEnd(e)}function l(){o.removeEventListener(`load`,s,!1),o.removeEventListener(`error`,c,!1)}return o.addEventListener(`load`,s,!1),o.addEventListener(`error`,c,!1),e.slice(0,5)!==`data:`&&this.crossOrigin!==void 0&&(o.crossOrigin=this.crossOrigin),_m.add(`image:${e}`,o),i.manager.itemStart(e),o.fetchPriority=this.priority,o.src=e,o}},Cm=class extends bm{constructor(e){super(e)}load(e,t,n,r){let i=new es,a=new Sm(this.manager);return a.setPriority(this.priority),a.setCache(this.cache),a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(e,function(e){i.image=e,i.needsUpdate=!0,t!==void 0&&t(i)},n,r),i}},wm=class extends ac{static registerNode(e){this.prototype._lightNode=e}constructor(e,t=1){super(),this.isLight=!0,this.type=`Light`,this.color=new pc(e),this.intensity=t}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){let t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}},Tm=class extends wm{constructor(e,t,n){super(e,n),this.isHemisphereLight=!0,this.type=`HemisphereLight`,this.position.copy(ac.DEFAULT_UP),this.updateMatrix(),this.groundColor=new pc(t)}copy(e,t){return super.copy(e,t),this.groundColor.copy(e.groundColor),this}toJSON(e){let t=super.toJSON(e);return t.object.groundColor=this.groundColor.getHex(),t}},Em=new X,eh=new J,th=new J,nh=class{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new q(512,512),this.mapType=Cn,this.map=null,this.mapPass=null,this.matrix=new X,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Sd,this._frameExtents=new q(1,1),this._viewportCount=1,this._viewports=[new ts(0,0,1,1)]}getViewportCount(){return this._viewportCount}getCamera(){return this.camera}getFrustum(){return this._frustum}updateMatrices(e){let t=this.camera;eh.setFromMatrixPosition(e.matrixWorld),t.position.copy(eh),th.setFromMatrixPosition(e.target.matrixWorld),t.lookAt(th),t.updateMatrixWorld(),this._updateMatrix(t,this.matrix,this._frustum)}_updateMatrix(e,t,n,r){Em.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),n.setFromProjectionMatrix(Em,e.coordinateSystem,e.reversedDepth);let i=this._frameExtents,a=r?r.z/i.x:1,o=r?r.w/i.y:1,s=r?r.x/i.x:0,c=r?r.y/i.y:0;e.coordinateSystem===2001||e.reversedDepth?t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,1,0,0,0,0,1):t.set(.5*a,0,0,.5*a+s,0,.5*o,0,.5*o+c,0,0,.5,.5,0,0,0,1),t.multiply(Em)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.mapType=e.mapType,this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){let e={};return e.intensity=this.intensity,e.bias=this.bias,e.normalBias=this.normalBias,e.radius=this.radius,e.blurSamples=this.blurSamples,e.mapSize=this.mapSize.toArray(),e.mapType=this.mapType,e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}},rh=new J,ih=new uo,ah=new J,oh=class extends ac{constructor(){super(),this.isCamera=!0,this.type=`Camera`,this.matrixWorldInverse=new X,this.projectionMatrix=new X,this.projectionMatrixInverse=new X,this.coordinateSystem=ha,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(rh,ih,ah),ah.x===1&&ah.y===1&&ah.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(rh,ih,ah.set(1,1,1)).invert()}updateWorldMatrix(e,t,n=!1){super.updateWorldMatrix(e,t,n),this.matrixWorld.decompose(rh,ih,ah),ah.x===1&&ah.y===1&&ah.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(rh,ih,ah.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}},sh=new J,ch=new q,lh=new q,uh=class extends oh{constructor(e=50,t=1,n=.1,r=2e3){super(),this.isPerspectiveCamera=!0,this.type=`PerspectiveCamera`,this.fov=e,this.zoom=1,this.near=n,this.far=r,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){let t=.5*this.getFilmHeight()/e;this.fov=no*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){let e=Math.tan(to*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return no*2*Math.atan(Math.tan(to*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){sh.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(sh.x,sh.y).multiplyScalar(-e/sh.z),sh.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(sh.x,sh.y).multiplyScalar(-e/sh.z)}getViewSize(e,t){return this.getViewBounds(e,ch,lh),t.subVectors(lh,ch)}setViewOffset(e,t,n,r,i,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=this.near,t=e*Math.tan(to*.5*this.fov)/this.zoom,n=2*t,r=this.aspect*n,i=-.5*r,a=this.view;if(this.view!==null&&this.view.enabled){let e=a.fullWidth,o=a.fullHeight;i+=a.offsetX*r/e,t-=a.offsetY*n/o,r*=a.width/e,n*=a.height/o}let o=this.filmOffset;o!==0&&(i+=e*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(i,i+r,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}},dh=class extends oh{constructor(e=-1,t=1,n=1,r=-1,i=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type=`OrthographicCamera`,this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=r,this.near=i,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,r,i,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=r,this.view.width=i,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,r=(this.top+this.bottom)/2,i=n-e,a=n+e,o=r+t,s=r-t;if(this.view!==null&&this.view.enabled){let e=(this.right-this.left)/this.view.fullWidth/this.zoom,t=(this.top-this.bottom)/this.view.fullHeight/this.zoom;i+=e*this.view.offsetX,a=i+e*this.view.width,o-=t*this.view.offsetY,s=o-t*this.view.height}this.projectionMatrix.makeOrthographic(i,a,o,s,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){let t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}},fh=class extends nh{constructor(){super(new dh(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},ph=class extends wm{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type=`DirectionalLight`,this.position.copy(ac.DEFAULT_UP),this.updateMatrix(),this.target=new ac,this.shadow=new fh}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){let t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}},mh=class extends lu{constructor(){super(),this.isInstancedBufferGeometry=!0,this.type=`InstancedBufferGeometry`,this.instanceCount=1/0}copy(e){return super.copy(e),this.instanceCount=e.instanceCount,this}toJSON(){let e=super.toJSON();return e.instanceCount=this.instanceCount,e.isInstancedBufferGeometry=!0,e}},hh=-90,gh=1,_h=class extends ac{constructor(e,t,n){super(),this.type=`CubeCamera`,this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let r=new uh(hh,gh,e,t);r.layers=this.layers,this.add(r);let i=new uh(hh,gh,e,t);i.layers=this.layers,this.add(i);let a=new uh(hh,gh,e,t);a.layers=this.layers,this.add(a);let o=new uh(hh,gh,e,t);o.layers=this.layers,this.add(o);let s=new uh(hh,gh,e,t);s.layers=this.layers,this.add(s);let c=new uh(hh,gh,e,t);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let e=this.coordinateSystem,t=this.children.concat(),[n,r,i,a,o,s]=t;for(let e of t)this.remove(e);if(e===2e3)n.up.set(0,1,0),n.lookAt(1,0,0),r.up.set(0,1,0),r.lookAt(-1,0,0),i.up.set(0,0,-1),i.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),s.up.set(0,1,0),s.lookAt(0,0,-1);else if(e===2001)n.up.set(0,-1,0),n.lookAt(-1,0,0),r.up.set(0,-1,0),r.lookAt(1,0,0),i.up.set(0,0,1),i.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),s.up.set(0,-1,0),s.lookAt(0,0,-1);else throw Error(`THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: `+e);for(let e of t)this.add(e),e.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:r}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());let[i,a,o,s,c,l]=this.children,u=e.getRenderTarget(),d=e.getActiveCubeFace(),f=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;let m=n.texture.mipmapsAutoUpdate;n.texture.mipmapsAutoUpdate=!1;let h=!1;h=e.isWebGLRenderer===!0?e.state.buffers.depth.getReversed():e.reversedDepthBuffer,e.setRenderTarget(n,0,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,i),e.setRenderTarget(n,1,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,o),e.setRenderTarget(n,3,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,4,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),n.texture.mipmapsAutoUpdate=m,e.setRenderTarget(n,5,r),h&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(u,d,f),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}},vh=class extends uh{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e,this.perCameraFrustumCulled=!1}},yh=RegExp(`[\\[\\]\\.:\\/]`,`g`),bh=`[^\\[\\]\\.:\\/]`,xh=`((?:WC+[\\/:])*)`.replace(`WC`,bh),Sh=`(?:\\.(WC+)(?:\\[(.+)\\])?)?`.replace(`WC`,bh),Ch=`\\.(WC+)(?:\\[(.+)\\])?`.replace(`WC`,bh),wh=RegExp(`^`+xh+`([^\\[\\]:\\/]+)?`+Sh+Ch+`$`),Th=[`material`,`materials`,`bones`,`map`],Eh=class{constructor(e,t,n){let r=n||eg.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,r)}getValue(e,t){this.bind();let n=this._targetGroup.nCachedObjects_,r=this._bindings[n];r!==void 0&&r.getValue(e,t)}setValue(e,t){let n=this._bindings;for(let r=this._targetGroup.nCachedObjects_,i=n.length;r!==i;++r)n[r].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}},eg=class e{constructor(t,n,r){this.path=n,this.parsedPath=r||e.parseTrackName(n),this.node=e.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,n,r){return t&&t.isAnimationObjectGroup?new e.Composite(t,n,r):new e(t,n,r)}static sanitizeNodeName(e){return e.replace(/\s/g,`_`).replace(yh,``)}static parseTrackName(e){let t=wh.exec(e);if(t===null)throw Error(`THREE.PropertyBinding: Cannot parse trackName: `+e);let n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},r=n.nodeName&&n.nodeName.lastIndexOf(`.`);if(r!==void 0&&r!==-1){let e=n.nodeName.substring(r+1);Th.indexOf(e)!==-1&&(n.nodeName=n.nodeName.substring(0,r),n.objectName=e)}if(n.propertyName===null||n.propertyName.length===0)throw Error(`THREE.PropertyBinding: can not parse propertyName from trackName: `+e);return n}static findNode(e,t){if(t===void 0||t===``||t===`.`||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){let n=function(e){for(let r=0;r<e.length;r++){let i=e[r];if(i.name===t||i.uuid===t)return i;let a=n(i.children);if(a)return a}return null},r=n(e.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)e[t++]=n[r]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let n=this.resolvedProperty;for(let r=0,i=n.length;r!==i;++r)n[r]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let t=this.node,n=this.parsedPath,r=n.objectName,i=n.propertyName,a=n.propertyIndex;if(t||(t=e.findNode(this.rootNode,n.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){W(`PropertyBinding: No target node found for track: `+this.path+`.`);return}if(r){let e=n.objectIndex;switch(r){case`materials`:if(!t.material){G(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.materials){G(`PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.`,this);return}t=t.material.materials;break;case`bones`:if(!t.skeleton){G(`PropertyBinding: Can not bind to bones as node does not have a skeleton.`,this);return}t=t.skeleton.bones;for(let n=0;n<t.length;n++)if(t[n].name===e){e=n;break}break;case`map`:if(`map`in t){t=t.map;break}if(!t.material){G(`PropertyBinding: Can not bind to material as node does not have a material.`,this);return}if(!t.material.map){G(`PropertyBinding: Can not bind to material.map as node.material does not have a map.`,this);return}t=t.material.map;break;default:if(t[r]===void 0){G(`PropertyBinding: Can not bind to objectName of node undefined.`,this);return}t=t[r]}if(e!==void 0){if(t[e]===void 0){G(`PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.`,this,t);return}t=t[e]}}let o=t[i];if(o===void 0){G(`PropertyBinding: Trying to update property for track: `+n.nodeName+`.`+i+` but it wasn't found.`,t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(a!==void 0){if(i===`morphTargetInfluences`){if(!t.geometry){G(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.`,this);return}if(!t.geometry.morphAttributes){G(`PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.`,this);return}t.morphTargetDictionary[a]!==void 0&&(a=t.morphTargetDictionary[a])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=a}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};eg.Composite=Eh,eg.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3},eg.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2},eg.prototype.GetterByBindingType=[eg.prototype._getValue_direct,eg.prototype._getValue_array,eg.prototype._getValue_arrayElement,eg.prototype._getValue_toArray],eg.prototype.SetterByBindingTypeAndVersioning=[[eg.prototype._setValue_direct,eg.prototype._setValue_direct_setNeedsUpdate,eg.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[eg.prototype._setValue_array,eg.prototype._setValue_array_setNeedsUpdate,eg.prototype._setValue_array_setMatrixWorldNeedsUpdate],[eg.prototype._setValue_arrayElement,eg.prototype._setValue_arrayElement_setNeedsUpdate,eg.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[eg.prototype._setValue_fromArray,eg.prototype._setValue_fromArray_setNeedsUpdate,eg.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]],class{static{this.prototype.isMatrix2=!0}constructor(e,t,n,r){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,n,r)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let n=0;n<4;n++)this.elements[n]=e[n+t];return this}set(e,t,n,r){let i=this.elements;return i[0]=e,i[2]=t,i[1]=n,i[3]=r,this}};var tg=new J,ng=new J,rg=new J,ig=new J,ag=new J,og=new J,sg=new J,cg=class{constructor(e=new J,t=new J){this.start=e,this.end=t}set(e,t){return this.start.copy(e),this.end.copy(t),this}copy(e){return this.start.copy(e.start),this.end.copy(e.end),this}getCenter(e){return e.addVectors(this.start,this.end).multiplyScalar(.5)}delta(e){return e.subVectors(this.end,this.start)}distanceSq(){return this.start.distanceToSquared(this.end)}distance(){return this.start.distanceTo(this.end)}at(e,t){return this.delta(t).multiplyScalar(e).add(this.start)}closestPointToPointParameter(e,t){tg.subVectors(e,this.start),ng.subVectors(this.end,this.start);let n=ng.dot(ng);if(n===0)return 0;let r=ng.dot(tg)/n;return t&&(r=K(r,0,1)),r}closestPointToPoint(e,t,n){let r=this.closestPointToPointParameter(e,t);return this.delta(n).multiplyScalar(r).add(this.start)}distanceSqToLine3(e,t=og,n=sg){let r=1e-8*1e-8,i,a,o=this.start,s=e.start,c=this.end,l=e.end;rg.subVectors(c,o),ig.subVectors(l,s),ag.subVectors(o,s);let u=rg.dot(rg),d=ig.dot(ig),f=ig.dot(ag);if(u<=r&&d<=r)return t.copy(o),n.copy(s),t.distanceToSquared(n);if(u<=r)i=0,a=f/d,a=K(a,0,1);else{let e=rg.dot(ag);if(d<=r)a=0,i=K(-e/u,0,1);else{let t=rg.dot(ig),n=u*d-t*t;i=n===0?0:K((t*f-e*d)/n,0,1),(a=(t*i+f)/d)<0?(a=0,i=K(-e/u,0,1)):a>1&&(a=1,i=K((t-e)/u,0,1))}}return t.copy(o).addScaledVector(rg,i),n.copy(s).addScaledVector(ig,a),t.distanceToSquared(n)}applyMatrix4(e){return this.start.applyMatrix4(e),this.end.applyMatrix4(e),this}equals(e){return e.start.equals(this.start)&&e.end.equals(this.end)}clone(){return new this.constructor().copy(this)}};function lg(e,t,n,r){let i=ug(r);switch(n){case lr:return e*t;case mr:case hr:return e*t/i.components*i.byteLength;case gr:case _r:return e*t*2/i.components*i.byteLength;case ur:return e*t*3/i.components*i.byteLength;case dr:case vr:return e*t*4/i.components*i.byteLength;case yr:case br:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case xr:case Sr:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case wr:case Er:return Math.max(e,16)*Math.max(t,8)/4;case Cr:case Tr:return Math.max(e,8)*Math.max(t,8)/2;case ei:case ti:case ri:case ii:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*8;case ni:case ai:case oi:case si:return Math.floor((e+3)/4)*Math.floor((t+3)/4)*16;case ci:return Math.floor((e+4)/5)*Math.floor((t+3)/4)*16;case li:return Math.floor((e+4)/5)*Math.floor((t+4)/5)*16;case ui:return Math.floor((e+5)/6)*Math.floor((t+4)/5)*16;case di:return Math.floor((e+5)/6)*Math.floor((t+5)/6)*16;case fi:return Math.floor((e+7)/8)*Math.floor((t+4)/5)*16;case pi:return Math.floor((e+7)/8)*Math.floor((t+5)/6)*16;case mi:return Math.floor((e+7)/8)*Math.floor((t+7)/8)*16;case hi:return Math.floor((e+9)/10)*Math.floor((t+4)/5)*16;case gi:return Math.floor((e+9)/10)*Math.floor((t+5)/6)*16;case _i:return Math.floor((e+9)/10)*Math.floor((t+7)/8)*16;case vi:return Math.floor((e+9)/10)*Math.floor((t+9)/10)*16;case yi:return Math.floor((e+11)/12)*Math.floor((t+9)/10)*16;case bi:return Math.floor((e+11)/12)*Math.floor((t+11)/12)*16;case xi:case Si:case Ci:return Math.ceil(e/4)*Math.ceil(t/4)*16;case wi:case Ti:return Math.ceil(e/4)*Math.ceil(t/4)*8;case Ei:case ea:return Math.ceil(e/4)*Math.ceil(t/4)*16}throw Error(`Unable to determine texture byte length for ${n} format.`)}function ug(e){switch(e){case Cn:case wn:return{byteLength:1,components:1};case En:case Tn:case rr:return{byteLength:2,components:1};case ir:case ar:return{byteLength:2,components:4};case tr:case er:case nr:return{byteLength:4,components:1};case sr:case cr:return{byteLength:4,components:3}}throw Error(`THREE.TextureUtils: Unknown texture type ${e}.`)}typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`register`,{detail:{revision:`187`}})),typeof window<`u`&&(window.__THREE__?W(`WARNING: Multiple instances of Three.js being imported.`):window.__THREE__=`187`);function dg(){let e=null,t=!1,n=null,r=null;function i(t,a){r=e.requestAnimationFrame(i),n(t,a)}return{start:function(){t!==!0&&n!==null&&e!==null&&(r=e.requestAnimationFrame(i),t=!0)},stop:function(){e!==null&&e.cancelAnimationFrame(r),t=!1},setAnimationLoop:function(e){n=e},setContext:function(t){e=t}}}function fg(e){let t=new WeakMap;function n(t,n){let r=t.array,i=t.usage,a=r.byteLength,o=e.createBuffer(),s;if(e.bindBuffer(n,o),e.bufferData(n,r,i),t.onUploadCallback(),r instanceof Float32Array)s=e.FLOAT;else if(typeof Float16Array<`u`&&r instanceof Float16Array)s=e.HALF_FLOAT;else if(r instanceof Uint16Array)s=t.isFloat16BufferAttribute?e.HALF_FLOAT:e.UNSIGNED_SHORT;else if(r instanceof Int16Array)s=e.SHORT;else if(r instanceof Uint32Array)s=e.UNSIGNED_INT;else if(r instanceof Int32Array)s=e.INT;else if(r instanceof Int8Array)s=e.BYTE;else if(r instanceof Uint8Array)s=e.UNSIGNED_BYTE;else if(r instanceof Uint8ClampedArray)s=e.UNSIGNED_BYTE;else throw Error(`THREE.WebGLAttributes: Unsupported buffer data format: `+r);return{buffer:o,type:s,bytesPerElement:r.BYTES_PER_ELEMENT,version:t.version,size:a}}function r(t,n,r){let i=n.array,a=n.updateRanges;if(e.bindBuffer(r,t),a.length===0)e.bufferSubData(r,0,i);else{a.sort((e,t)=>e.start-t.start);let t=0;for(let e=1;e<a.length;e++){let n=a[t],r=a[e];r.start<=n.start+n.count+1?n.count=Math.max(n.count,r.start+r.count-n.start):(++t,a[t]=r)}a.length=t+1;for(let t=0,n=a.length;t<n;t++){let n=a[t];e.bufferSubData(r,n.start*i.BYTES_PER_ELEMENT,i,n.start,n.count)}n.clearUpdateRanges()}n.onUploadCallback()}return{get:function(e){return e.isInterleavedBufferAttribute&&(e=e.data),t.get(e)},remove:function(n){n.isInterleavedBufferAttribute&&(n=n.data);let r=t.get(n);r&&(e.deleteBuffer(r.buffer),t.delete(n))},update:function(e,i){if(e.isInterleavedBufferAttribute&&(e=e.data),e.isGLBufferAttribute){let n=t.get(e);(!n||n.version<e.version)&&t.set(e,{buffer:e.buffer,type:e.type,bytesPerElement:e.elementSize,version:e.version});return}let a=t.get(e);if(a===void 0)t.set(e,n(e,i));else if(a.version<e.version){if(a.size!==e.array.byteLength)throw Error(`THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.`);r(a.buffer,e,i),a.version=e.version}}}}var pg={alphahash_fragment:`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,alphahash_pars_fragment:`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,alphamap_fragment:`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,alphamap_pars_fragment:`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,alphatest_fragment:`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,alphatest_pars_fragment:`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,aomap_fragment:`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,aomap_pars_fragment:`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,batching_pars_vertex:`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,batching_vertex:`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,begin_vertex:`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,beginnormal_vertex:`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,bsdfs:`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,iridescence_fragment:`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,bumpmap_pars_fragment:`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,clipping_planes_fragment:`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,clipping_planes_pars_fragment:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,clipping_planes_pars_vertex:`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,clipping_planes_vertex:`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,color_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,color_pars_fragment:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,color_pars_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,color_vertex:`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,common:`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
#define inverseTransformDirection transformDirectionByInverseViewMatrix
vec3 transformNormalByInverseViewMatrix( in vec3 normal, in mat4 viewMatrix ) {
	return normalize( ( vec4( normal, 0.0 ) * viewMatrix ).xyz );
}
vec3 transformDirectionByInverseViewMatrix( in vec3 dir, in mat4 viewMatrix ) {
	return normalize( ( vec4( dir, 0.0 ) * viewMatrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,defaultnormal_vertex:`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
#endif`,displacementmap_pars_vertex:`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,displacementmap_vertex:`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,emissivemap_fragment:`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,emissivemap_pars_fragment:`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,colorspace_fragment:`gl_FragColor = linearToOutputTexel( gl_FragColor );`,colorspace_pars_fragment:`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,envmap_fragment:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * reflectVec );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,envmap_common_pars_fragment:`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,envmap_pars_fragment:`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,envmap_pars_vertex:`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,envmap_physical_pars_fragment:`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * worldNormal, ENVMAP_MAX_LOD );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_PMREM
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_RETROREFLECTION
		vec3 getIBLRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 retroVec = normalize( mix( viewDir, normal, pow4( roughness ) ) );
				retroVec = transformDirectionByInverseViewMatrix( retroVec, viewMatrix );
				vec4 envMapColor = textureLod( envMap, envMapRotation * retroVec, roughnessToMip( roughness ) );
				return envMapColor.rgb * envMapIntensity;
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_PMREM
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
		#ifdef USE_RETROREFLECTION
			vec3 getIBLAnisotropyRetroRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
				#ifdef ENVMAP_TYPE_PMREM
					vec3 bentNormal = cross( bitangent, viewDir );
					bentNormal = normalize( cross( bentNormal, bitangent ) );
					bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
					return getIBLRetroRadiance( viewDir, bentNormal, roughness );
				#else
					return vec3( 0.0 );
				#endif
			}
		#endif
	#endif
#endif`,envmap_vertex:`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fog_vertex:`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,fog_pars_vertex:`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,fog_fragment:`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fog_pars_fragment:`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,gradientmap_pars_fragment:`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,lightmap_pars_fragment:`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,lights_lambert_fragment:`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,lights_lambert_pars_fragment:`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,lights_pars_begin:`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_SUN_LIGHTS > 0
	struct SunLight {
		vec3 direction;
		vec3 color;
	};
	uniform SunLight sunLights[ NUM_SUN_LIGHTS ];
	void getSunLightInfo( const in SunLight sunLight, out IncidentLight light ) {
		light.color = sunLight.color;
		light.direction = sunLight.direction;
		light.visible = true;
	}
#endif
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif
#include <lightprobes_pars_fragment>`,lights_toon_fragment:`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,lights_toon_pars_fragment:`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,lights_phong_fragment:`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,lights_phong_pars_fragment:`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,lights_physical_fragment:`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.045 );
material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef USE_DIFFUSE_ROUGHNESS
	float diffuseRoughnessFactor = diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		diffuseRoughnessFactor *= texture2D( diffuseRoughnessMap, vDiffuseRoughnessMapUv ).r;
	#endif
	material.diffuseRoughness = saturate( diffuseRoughnessFactor );
#endif
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.045 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_RETROREFLECTION
	material.retroreflectivity = retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,lights_physical_pars_fragment:`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	vec2 dfg;
	vec3 multiScatteringCompensation;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float diffuseRoughness;
	#endif
	#ifdef USE_RETROREFLECTION
		float retroreflectivity;
	#endif
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0Dielectric;
		vec3 iridescenceF0Metallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
#ifdef USE_DIFFUSE_ROUGHNESS
	const float EON_EPSILON = 1e-7;
	float FON_DirectionalAlbedo( const in float mu, const in float roughness, const in float A ) {
		float muComp = 1.0 - mu;
		float gOverPi = muComp * ( 0.0571085289 + muComp * ( 0.491881867 + muComp * ( - 0.332181442 + muComp * 0.0714429953 ) ) );
		return A * ( 1.0 + roughness * gOverPi );
	}
	vec3 BRDF_EON( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 diffuseColor, const in float roughness ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return BRDF_Lambert( rho );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float s = dot( lightDir, viewDir ) - dotNL * dotNV;
		float sOverT = ( s > 0.0 ) ? s / max( max( dotNL, dotNV ), EON_EPSILON ) : s;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		vec3 singleScatter = rho * RECIPROCAL_PI * A * ( 1.0 + roughness * sOverT );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		float albedoV = FON_DirectionalAlbedo( dotNV, roughness, A );
		float albedoL = FON_DirectionalAlbedo( dotNL, roughness, A );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		vec3 multiScatter = rhoMultiScatter * RECIPROCAL_PI
			* max( EON_EPSILON, 1.0 - albedoV )
			* max( EON_EPSILON, 1.0 - albedoL )
			/ max( EON_EPSILON, 1.0 - averageAlbedo );
		return singleScatter + multiScatter;
	}
	vec3 EON_DirectionalAlbedo( const in vec3 diffuseColor, const in float roughness, const in float dotNV ) {
		vec3 rho = saturate( diffuseColor );
		if ( roughness <= EON_EPSILON ) return rho;
		float A = 1.0 / ( 1.0 + ( 0.5 - 2.0 / ( 3.0 * PI ) ) * roughness );
		float directionalAlbedo = FON_DirectionalAlbedo( dotNV, roughness, A );
		float averageAlbedo = A * ( 1.0 + ( 2.0 / 3.0 - 28.0 / ( 15.0 * PI ) ) * roughness );
		vec3 rhoMultiScatter = rho * rho * averageAlbedo / max( vec3( EON_EPSILON ), vec3( 1.0 ) - rho * ( 1.0 - averageAlbedo ) );
		return rho * directionalAlbedo + rhoMultiScatter * ( 1.0 - directionalAlbedo );
	}
#endif
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		return 0.5 / max( gv + gl, EPSILON );
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = max( material.clearcoatRoughness, 0.045 );
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = max( material.roughness, 0.045 );
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float alphaT = max( material.alphaT, alpha );
		float V = V_GGX_SmithCorrelated_Anisotropic( alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec2 fab, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec2 fab, const in vec3 specularColor, const in float specularF90, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	vec3 specularBRDF = BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	#ifdef USE_RETROREFLECTION
		vec3 retroViewDir = reflect( - geometryViewDir, geometryNormal );
		vec3 retroSpecularBRDF = BRDF_GGX( directLight.direction, retroViewDir, geometryNormal, material );
		specularBRDF = mix( specularBRDF, retroSpecularBRDF, saturate( material.retroreflectivity ) );
	#endif
	reflectedLight.directSpecular += irradiance * specularBRDF * material.multiScatteringCompensation;
	vec3 halfDir = normalize( directLight.direction + geometryViewDir );
	float dotVH = saturate( dot( geometryViewDir, halfDir ) );
	vec3 F = F_Schlick( material.specularColor, material.specularF90, dotVH );
	#ifdef USE_RETROREFLECTION
		vec3 retroHalfDir = normalize( directLight.direction + retroViewDir );
		float dotRetroVH = saturate( dot( retroViewDir, retroHalfDir ) );
		vec3 retroF = F_Schlick( material.specularColor, material.specularF90, dotRetroVH );
		F = mix( F, retroF, saturate( material.retroreflectivity ) );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		vec3 diffuseBRDF = BRDF_EON( directLight.direction, geometryViewDir, geometryNormal, material.diffuseColor, material.diffuseRoughness ) * ( 1.0 - material.metalness );
	#else
		vec3 diffuseBRDF = BRDF_Lambert( material.diffuseContribution );
	#endif
	reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScattering, multiScattering );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScattering, multiScattering );
	#endif
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuseAlbedo = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness );
		vec3 diffuse = irradiance * RECIPROCAL_PI * diffuseAlbedo * ( 1.0 - singleScattering - multiScattering );
	#else
		vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution ) * ( 1.0 - singleScattering - multiScattering );
	#endif
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		sheenSpecularIndirect += irradiance * material.sheenColor * sheenAlbedo * RECIPROCAL_PI;
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( material.dfg, material.specularColor, material.specularF90, material.iridescence, material.iridescenceF0Dielectric, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( material.dfg, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceF0Metallic, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( material.dfg, material.specularColor, material.specularF90, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( material.dfg, material.diffuseColor, material.specularF90, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	#ifdef USE_DIFFUSE_ROUGHNESS
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		vec3 diffuse = EON_DirectionalAlbedo( material.diffuseColor, material.diffuseRoughness, dotNV ) * ( 1.0 - material.metalness ) * ( 1.0 - totalScatteringDielectric );
	#else
		vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	#endif
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,lights_fragment_begin:`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		vec3 iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		vec3 iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( iridescenceFresnelDielectric, iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0Dielectric = Schlick_to_F0( iridescenceFresnelDielectric, 1.0, dotNVi );
		material.iridescenceF0Metallic = Schlick_to_F0( iridescenceFresnelMetallic, 1.0, dotNVi );
	}
#endif
#ifdef STANDARD
	float dotNVms = saturate( dot( geometryNormal, geometryViewDir ) );
	material.dfg = texture2D( dfgLUT, vec2( material.roughness, dotNVms ) ).rg;
	#if ( NUM_SUN_LIGHTS > 0 || NUM_DIR_LIGHTS > 0 || NUM_POINT_LIGHTS > 0 || NUM_SPOT_LIGHTS > 0 )
		float EssMs = material.dfg.x + material.dfg.y;
		material.multiScatteringCompensation = 1.0 + material.specularColorBlended * ( 1.0 / EssMs - 1.0 );
	#endif
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )
	SunLight sunLight;
	#if defined( USE_SHADOWMAP ) && NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHTS; i ++ ) {
		sunLight = sunLights[ i ];
		getSunLightInfo( sunLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SUN_LIGHT_SHADOWS )
		sunLightShadow = sunLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getSunShadow( sunShadowMap[ i ], sunLightShadow, UNROLLED_LOOP_INDEX ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_LIGHT_PROBE_GRIDS > 0
		vec3 probeWorldPos = ( ( vec4( geometryPosition, 1.0 ) - viewMatrix[ 3 ] ) * viewMatrix ).xyz;
		vec3 probeWorldNormal = transformNormalByInverseViewMatrix( geometryNormal, viewMatrix );
		int probeGrid = - 1;
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( isInsideLightProbeGrid( probeWorldPos, probeWorldNormal, probesMin[ i ], probesMax[ i ], probesResolution[ i ] ) ) probeGrid = UNROLLED_LOOP_INDEX;
		}
		#pragma unroll_loop_end
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_LIGHT_PROBE_GRIDS; i ++ ) {
			if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,lights_fragment_maps:`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		vec3 iblRadiance = getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		vec3 iblRadiance = getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_RETROREFLECTION
		#ifdef USE_ANISOTROPY
			vec3 retroIBLRadiance = getIBLAnisotropyRetroRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
		#else
			vec3 retroIBLRadiance = getIBLRetroRadiance( geometryViewDir, geometryNormal, material.roughness );
		#endif
		iblRadiance = mix( iblRadiance, retroIBLRadiance, saturate( material.retroreflectivity ) );
	#endif
	radiance += iblRadiance;
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,lights_fragment_end:`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,lightprobes_pars_fragment:`#if NUM_LIGHT_PROBE_GRIDS > 0
uniform highp sampler3D probesSH[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMin[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesMax[ NUM_LIGHT_PROBE_GRIDS ];
uniform vec3 probesResolution[ NUM_LIGHT_PROBE_GRIDS ];
bool isInsideLightProbeGrid( vec3 worldPos, vec3 worldNormal, vec3 probesMin, vec3 probesMax, vec3 probesResolution ) {
	vec3 spacing = ( probesMax - probesMin ) / probesResolution;
	vec3 samplePos = worldPos + worldNormal * spacing * 0.5;
	vec3 margin = spacing * 0.01;
	return all( greaterThanEqual( samplePos, probesMin - margin ) ) && all( lessThanEqual( samplePos, probesMax + margin ) );
}
vec3 getLightProbeGridIrradiance( highp sampler3D probesSH, vec3 probesMin, vec3 probesMax, vec3 probesResolution, vec3 worldPos, vec3 worldNormal ) {
	vec3 res = probesResolution;
	vec3 gridRange = probesMax - probesMin;
	vec3 probeSpacing = gridRange / res;
	vec3 samplePos = worldPos + worldNormal * probeSpacing * 0.5;
	vec3 uvw = clamp( ( samplePos - probesMin ) / gridRange, 0.5 / res, 1.0 - 0.5 / res );
	float nz          = res.z;
	float paddedSlices = nz + 2.0;
	float atlasDepth  = 7.0 * paddedSlices;
	float uvZBase     = uvw.z * nz + 1.0;
	vec4 s0 = texture( probesSH, vec3( uvw.xy, ( uvZBase                       ) / atlasDepth ) );
	vec4 s1 = texture( probesSH, vec3( uvw.xy, ( uvZBase +       paddedSlices   ) / atlasDepth ) );
	vec4 s2 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 2.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s3 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 3.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s4 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 4.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s5 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 5.0 * paddedSlices   ) / atlasDepth ) );
	vec4 s6 = texture( probesSH, vec3( uvw.xy, ( uvZBase + 6.0 * paddedSlices   ) / atlasDepth ) );
	vec3 c0 = s0.xyz;
	vec3 c1 = vec3( s0.w, s1.xy );
	vec3 c2 = vec3( s1.zw, s2.x );
	vec3 c3 = s2.yzw;
	vec3 c4 = s3.xyz;
	vec3 c5 = vec3( s3.w, s4.xy );
	vec3 c6 = vec3( s4.zw, s5.x );
	vec3 c7 = s5.yzw;
	vec3 c8 = s6.xyz;
	float x = worldNormal.x, y = worldNormal.y, z = worldNormal.z;
	vec3 result = c0 * 0.886227;
	result += c1 * 2.0 * 0.511664 * y;
	result += c2 * 2.0 * 0.511664 * z;
	result += c3 * 2.0 * 0.511664 * x;
	result += c4 * 2.0 * 0.429043 * x * y;
	result += c5 * 2.0 * 0.429043 * y * z;
	result += c6 * ( 0.743125 * z * z - 0.247708 );
	result += c7 * 2.0 * 0.429043 * x * z;
	result += c8 * 0.429043 * ( x * x - y * y );
	return max( result, vec3( 0.0 ) );
}
#endif`,logdepthbuf_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,logdepthbuf_pars_fragment:`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_pars_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,logdepthbuf_vertex:`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,map_fragment:`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,map_pars_fragment:`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,map_particle_fragment:`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,map_particle_pars_fragment:`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,metalnessmap_fragment:`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,metalnessmap_pars_fragment:`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,morphinstance_vertex:`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,morphcolor_vertex:`#if defined( USE_MORPHCOLORS )
	#if defined( USE_COLOR_ALPHA )
		vColor *= morphTargetBaseInfluence;
	#elif defined( USE_COLOR )
		vColor.rgb *= morphTargetBaseInfluence;
	#endif
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor.rgb += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,morphnormal_vertex:`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,morphtarget_pars_vertex:`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,morphtarget_vertex:`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,normal_fragment_begin:`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#ifdef DOUBLE_SIDED
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#ifdef DOUBLE_SIDED
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,normal_fragment_maps:`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#if defined( USE_PACKED_NORMALMAP )
		mapN = vec3( mapN.xy, sqrt( saturate( 1.0 - dot( mapN.xy, mapN.xy ) ) ) );
	#endif
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,normal_pars_fragment:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_pars_vertex:`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,normal_vertex:`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,normalmap_pars_fragment:`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,clearcoat_normal_fragment_begin:`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,clearcoat_normal_fragment_maps:`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,clearcoat_pars_fragment:`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,iridescence_pars_fragment:`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,opaque_fragment:`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,packing:`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,premultiplied_alpha_fragment:`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,project_vertex:`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,dithering_fragment:`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dithering_pars_fragment:`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,roughnessmap_fragment:`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,roughnessmap_pars_fragment:`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,shadowmap_pars_fragment:`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		#define SUN_LIGHT_CASCADES 2
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#else
			uniform sampler2D sunShadowMap[ NUM_SUN_LIGHT_SHADOWS ];
		#endif
		uniform mat4 sunShadowMatrix[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		uniform vec4 sunShadowCascade[ NUM_SUN_LIGHT_SHADOWS * SUN_LIGHT_CASCADES ];
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
		struct SunLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SunLightShadow sunLightShadows[ NUM_SUN_LIGHT_SHADOWS ];
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				vec2 radius = shadowRadius * texelSize;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_SUN_LIGHT_SHADOWS > 0
		float getSunShadow(
			#if defined( SHADOWMAP_TYPE_PCF )
				sampler2DShadow shadowMap,
			#else
				sampler2D shadowMap,
			#endif
			SunLightShadow sunLightShadow,
			int shadowIndex
		) {
			vec4 shadowWorldPosition = vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias, 1.0 );
			float viewDepth = vSunShadowWorldPosition.w;
			int cascadeOffset = shadowIndex * SUN_LIGHT_CASCADES;
			float shadow = 1.0;
			for ( int i = SUN_LIGHT_CASCADES - 1; i >= 0; i -- ) {
				vec4 cascade = sunShadowCascade[ cascadeOffset + i ];
				if ( viewDepth >= cascade.x && viewDepth < cascade.y ) {
					float cascadeShadow = getShadow(
						shadowMap,
						sunLightShadow.shadowMapSize,
						sunLightShadow.shadowIntensity,
						sunLightShadow.shadowBias,
						sunLightShadow.shadowRadius,
						sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition
					);
					shadow = mix( cascadeShadow, shadow, smoothstep( cascade.z, cascade.y, viewDepth ) );
				}
			}
			return shadow;
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float lightDistance = length( lightToPosition );
			float depthRange = shadowCameraFar - shadowCameraNear;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float depthA = - shadowCameraNear / depthRange - shadowBias;
				float depthB = shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#else
				float depthA = shadowCameraFar / depthRange + shadowBias;
				float depthB = - shadowCameraNear * shadowCameraFar / ( depthRange * lightDistance );
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			shadow = 0.0;
			for ( int i = 0; i < 5; i ++ ) {
				vec2 offset = vogelDiskSample( i, 5, phi );
				vec3 direction = bd3D + ( tangent * offset.x + bitangent * offset.y ) * texelSize;
				vec3 absDirection = abs( direction );
				float dp = depthA + depthB / max( max( absDirection.x, absDirection.y ), absDirection.z );
				shadow += texture( shadowMap, vec4( direction, dp ) );
			}
			shadow *= 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,shadowmap_pars_vertex:`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
		varying vec4 vSunShadowWorldPosition;
		varying vec3 vSunShadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,shadowmap_vertex:`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	#ifdef HAS_NORMAL
		vec3 shadowWorldNormal = transformNormalByInverseViewMatrix( transformedNormal, viewMatrix );
	#else
		vec3 shadowWorldNormal = vec3( 0.0 );
	#endif
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_SUN_LIGHT_SHADOWS > 0
		vSunShadowWorldPosition = vec4( worldPosition.xyz, - mvPosition.z );
		vSunShadowWorldNormal = shadowWorldNormal;
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,shadowmask_pars_fragment:`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_SUN_LIGHT_SHADOWS > 0
	SunLightShadow sunLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SUN_LIGHT_SHADOWS; i ++ ) {
		sunLight = sunLightShadows[ i ];
		shadow *= receiveShadow ? getSunShadow( sunShadowMap[ i ], sunLight, UNROLLED_LOOP_INDEX ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,skinbase_vertex:`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,skinning_pars_vertex:`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,skinning_vertex:`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,skinnormal_vertex:`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,specularmap_fragment:`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,specularmap_pars_fragment:`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,tonemapping_fragment:`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,tonemapping_pars_fragment:`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,transmission_fragment:`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = transformNormalByInverseViewMatrix( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,transmission_pars_fragment:`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,uv_pars_fragment:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_pars_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	uniform mat3 diffuseRoughnessMapTransform;
	varying vec2 vDiffuseRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,uv_vertex:`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DIFFUSE_ROUGHNESSMAP
	vDiffuseRoughnessMapUv = ( diffuseRoughnessMapTransform * vec3( DIFFUSE_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,worldpos_vertex:`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,background_vert:`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,background_frag:`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,backgroundCube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,backgroundCube_frag:`uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <envmap_common_pars_fragment>
void main() {
	#ifdef ENVMAP_TYPE_PMREM
		vec4 texColor = textureLod( envMap, backgroundRotation * vWorldDirection, roughnessToMip( backgroundBlurriness ) );
	#else
		vec4 texColor = textureCube( envMap, backgroundRotation * vWorldDirection );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,cube_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,cube_frag:`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,depth_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,depth_frag:`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,distance_vert:`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,distance_frag:`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,equirect_vert:`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,equirect_frag:`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,linedashed_vert:`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,linedashed_frag:`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,meshbasic_vert:`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,meshbasic_frag:`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshlambert_vert:`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshlambert_frag:`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshmatcap_vert:`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,meshmatcap_frag:`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshnormal_vert:`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,meshnormal_frag:`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,meshphong_vert:`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshphong_frag:`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshphysical_vert:`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,meshphysical_frag:`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DIFFUSE_ROUGHNESS
	uniform float diffuseRoughness;
	#ifdef USE_DIFFUSE_ROUGHNESSMAP
		uniform sampler2D diffuseRoughnessMap;
	#endif
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_RETROREFLECTION
	uniform float retroreflectivity;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,meshtoon_vert:`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,meshtoon_frag:`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,points_vert:`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,points_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,shadow_vert:`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,shadow_frag:`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,sprite_vert:`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,sprite_frag:`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`},Z={common:{diffuse:{value:new pc(0xffffff)},opacity:{value:1},map:{value:null},mapTransform:{value:new Y},alphaMap:{value:null},alphaMapTransform:{value:new Y},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Y}},envmap:{envMap:{value:null},envMapRotation:{value:new Y},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Y}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Y}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Y},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Y},normalScale:{value:new q(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Y},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Y}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Y}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Y}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new pc(0xffffff)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new pc(0xffffff)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Y},alphaTest:{value:0},uvTransform:{value:new Y}},sprite:{diffuse:{value:new pc(0xffffff)},opacity:{value:1},center:{value:new q(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Y},alphaMap:{value:null},alphaMapTransform:{value:new Y},alphaTest:{value:0}}},mg={basic:{uniforms:fp([Z.common,Z.specularmap,Z.envmap,Z.aomap,Z.lightmap,Z.fog]),vertexShader:pg.meshbasic_vert,fragmentShader:pg.meshbasic_frag},lambert:{uniforms:fp([Z.common,Z.specularmap,Z.envmap,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.fog,Z.lights,{emissive:{value:new pc(0)},envMapIntensity:{value:1}}]),vertexShader:pg.meshlambert_vert,fragmentShader:pg.meshlambert_frag},phong:{uniforms:fp([Z.common,Z.specularmap,Z.envmap,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.fog,Z.lights,{emissive:{value:new pc(0)},specular:{value:new pc(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:pg.meshphong_vert,fragmentShader:pg.meshphong_frag},standard:{uniforms:fp([Z.common,Z.envmap,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.roughnessmap,Z.metalnessmap,Z.fog,Z.lights,{emissive:{value:new pc(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:pg.meshphysical_vert,fragmentShader:pg.meshphysical_frag},toon:{uniforms:fp([Z.common,Z.aomap,Z.lightmap,Z.emissivemap,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.gradientmap,Z.fog,Z.lights,{emissive:{value:new pc(0)}}]),vertexShader:pg.meshtoon_vert,fragmentShader:pg.meshtoon_frag},matcap:{uniforms:fp([Z.common,Z.bumpmap,Z.normalmap,Z.displacementmap,Z.fog,{matcap:{value:null}}]),vertexShader:pg.meshmatcap_vert,fragmentShader:pg.meshmatcap_frag},points:{uniforms:fp([Z.points,Z.fog]),vertexShader:pg.points_vert,fragmentShader:pg.points_frag},dashed:{uniforms:fp([Z.common,Z.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:pg.linedashed_vert,fragmentShader:pg.linedashed_frag},depth:{uniforms:fp([Z.common,Z.displacementmap]),vertexShader:pg.depth_vert,fragmentShader:pg.depth_frag},normal:{uniforms:fp([Z.common,Z.bumpmap,Z.normalmap,Z.displacementmap,{opacity:{value:1}}]),vertexShader:pg.meshnormal_vert,fragmentShader:pg.meshnormal_frag},sprite:{uniforms:fp([Z.sprite,Z.fog]),vertexShader:pg.sprite_vert,fragmentShader:pg.sprite_frag},background:{uniforms:{uvTransform:{value:new Y},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:pg.background_vert,fragmentShader:pg.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Y}},vertexShader:pg.backgroundCube_vert,fragmentShader:pg.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:pg.cube_vert,fragmentShader:pg.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:pg.equirect_vert,fragmentShader:pg.equirect_frag},distance:{uniforms:fp([Z.common,Z.displacementmap,{referencePosition:{value:new J},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:pg.distance_vert,fragmentShader:pg.distance_frag},shadow:{uniforms:fp([Z.lights,Z.fog,{color:{value:new pc(0)},opacity:{value:1}}]),vertexShader:pg.shadow_vert,fragmentShader:pg.shadow_frag}};mg.physical={uniforms:fp([mg.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Y},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Y},clearcoatNormalScale:{value:new q(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Y},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Y},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Y},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Y},sheen:{value:0},sheenColor:{value:new pc(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Y},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Y},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Y},transmissionSamplerSize:{value:new q},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Y},attenuationDistance:{value:0},attenuationColor:{value:new pc(0)},specularColor:{value:new pc(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Y},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Y},anisotropyVector:{value:new q},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Y}}]),vertexShader:pg.meshphysical_vert,fragmentShader:pg.meshphysical_frag};var hg={r:0,b:0,g:0},gg=new X,_g=new Y;_g.set(-1,0,0,0,1,0,0,0,1);function vg(e,t,n,r,i,a){let o=new pc(0),s=i===!0?0:1,c,l,u=null,d=0,f=null;function p(e){let n=e.isScene===!0?e.background:null;if(n&&n.isTexture){let r=e.backgroundBlurriness>0;n=t.get(n,r)}return n}function m(t,r){t.getRGB(hg,hp(e)),n.buffers.color.setClear(hg.r,hg.g,hg.b,r,a)}return{getClearColor:function(){return o},setClearColor:function(e,t=1){o.set(e),s=t,m(o,s)},getClearAlpha:function(){return s},setClearAlpha:function(e){s=e,m(o,s)},render:function(t){let r=!1,i=p(t);i===null?m(o,s):i&&i.isColor&&(m(i,1),r=!0);let c=e.xr.getEnvironmentBlendMode();c===`additive`?n.buffers.color.setClear(0,0,0,1,a):c===`alpha-blend`&&n.buffers.color.setClear(0,0,0,0,a),(e.autoClear||r)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil))},addToRenderList:function(t,n){let i=p(n);i&&i.isCubeTexture?(l===void 0&&(l=new od(new df(1,1,1),new yp({name:`BackgroundCubeMaterial`,uniforms:dp(mg.backgroundCube.uniforms),vertexShader:mg.backgroundCube.vertexShader,fragmentShader:mg.backgroundCube.fragmentShader,side:1,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),l.geometry.deleteAttribute(`normal`),l.geometry.deleteAttribute(`uv`),l.onBeforeRender=function(e,t,n){this.matrixWorld.copyPosition(n.matrixWorld)},Object.defineProperty(l.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),r.update(l)),l.material.uniforms.envMap.value=i,l.material.uniforms.backgroundBlurriness.value=n.backgroundBlurriness,l.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,l.material.uniforms.backgroundRotation.value.setFromMatrix4(gg.makeRotationFromEuler(n.backgroundRotation)).transpose(),i.isRenderTargetTexture===!1&&l.material.uniforms.backgroundRotation.value.premultiply(_g),l.material.toneMapped=_o.getTransfer(i.colorSpace)!==fa,(u!==i||d!==i.version||f!==e.toneMapping)&&(l.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),l.layers.enableAll(),t.unshift(l,l.geometry,l.material,0,0,null)):i&&i.isTexture&&(c===void 0&&(c=new od(new cp(2,2),new yp({name:`BackgroundMaterial`,uniforms:dp(mg.background.uniforms),vertexShader:mg.background.vertexShader,fragmentShader:mg.background.fragmentShader,side:0,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute(`normal`),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),r.update(c)),c.material.uniforms.t2D.value=i,c.material.uniforms.backgroundIntensity.value=n.backgroundIntensity,c.material.toneMapped=_o.getTransfer(i.colorSpace)!==fa,i.matrixAutoUpdate===!0&&i.updateMatrix(),c.material.uniforms.uvTransform.value.copy(i.matrix),(u!==i||d!==i.version||f!==e.toneMapping)&&(c.material.needsUpdate=!0,u=i,d=i.version,f=e.toneMapping),c.layers.enableAll(),t.unshift(c,c.geometry,c.material,0,0,null))},dispose:function(){l!==void 0&&(l.geometry.dispose(),l.material.dispose(),l=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}}}function yg(e,t){let n=e.getParameter(e.MAX_VERTEX_ATTRIBS),r={},i=u(null),a=i,o=!1;function s(t){return e.bindVertexArray(t)}function c(t){return e.deleteVertexArray(t)}function l(t,n,i,a){let o=a.wireframe===!0,s=r[n.id];s===void 0&&(s={},r[n.id]=s);let c=t.isInstancedMesh===!0?t.id:0,l=s[c];l===void 0&&(l={},s[c]=l);let d=l[i.id];d===void 0&&(d={},l[i.id]=d);let f=d[o];return f===void 0&&(f=u(e.createVertexArray()),d[o]=f),f}function u(e){let t=[],r=[],i=[];for(let e=0;e<n;e++)t[e]=0,r[e]=0,i[e]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:t,enabledAttributes:r,attributeDivisors:i,object:e,attributes:{},index:null}}function d(e,t,n,r){let i=a.attributes,o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=i[t],r=o[t];if(r===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(r=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(r=e.instanceColor)),n===void 0||n.attribute!==r||r&&n.data!==r.data)return!0;s++}return a.attributesNum!==s||a.index!==r}function f(e,t,n,r){let i={},o=t.attributes,s=0,c=n.getAttributes();for(let t in c)if(c[t].location>=0){let n=o[t];n===void 0&&(t===`instanceMatrix`&&e.instanceMatrix&&(n=e.instanceMatrix),t===`instanceColor`&&e.instanceColor&&(n=e.instanceColor));let r={};r.attribute=n,n&&n.data&&(r.data=n.data),i[t]=r,s++}a.attributes=i,a.attributesNum=s,a.index=r}function p(){let e=a.newAttributes;for(let t=0,n=e.length;t<n;t++)e[t]=0}function m(e){h(e,0)}function h(t,n){let r=a.newAttributes,i=a.enabledAttributes,o=a.attributeDivisors;r[t]=1,i[t]===0&&(e.enableVertexAttribArray(t),i[t]=1),o[t]!==n&&(e.vertexAttribDivisor(t,n),o[t]=n)}function g(){let t=a.newAttributes,n=a.enabledAttributes;for(let r=0,i=n.length;r<i;r++)n[r]!==t[r]&&(e.disableVertexAttribArray(r),n[r]=0)}function _(t,n,r,i,a,o,s){s===!0?e.vertexAttribIPointer(t,n,r,a,o):e.vertexAttribPointer(t,n,r,i,a,o)}function v(n,r,i,a){p();let o=a.attributes,s=i.getAttributes(),c=r.defaultAttributeValues;for(let r in s){let i=s[r];if(i.location>=0){let s=o[r];if(s===void 0&&(r===`instanceMatrix`&&n.instanceMatrix&&(s=n.instanceMatrix),r===`instanceColor`&&n.instanceColor&&(s=n.instanceColor)),s!==void 0){let r=s.normalized,o=s.itemSize,c=t.get(s);if(c===void 0)continue;let l=c.buffer,u=c.type,d=c.bytesPerElement,f=u===e.INT||u===e.UNSIGNED_INT||s.gpuType===1013;if(s.isInterleavedBufferAttribute){let t=s.data,c=t.isInterleavedBuffer===!0?t.stride:t.itemSize,p=s.offset;if(t.isInstancedInterleavedBuffer||t.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,t.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=t.meshPerAttribute*t.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,c*d,(p+o/i.locationSize*e)*d,f)}else{if(s.isInstancedBufferAttribute){for(let e=0;e<i.locationSize;e++)h(i.location+e,s.meshPerAttribute);n.isInstancedMesh!==!0&&a._maxInstanceCount===void 0&&(a._maxInstanceCount=s.meshPerAttribute*s.count)}else for(let e=0;e<i.locationSize;e++)m(i.location+e);e.bindBuffer(e.ARRAY_BUFFER,l);for(let e=0;e<i.locationSize;e++)_(i.location+e,o/i.locationSize,u,r,o*d,o/i.locationSize*e*d,f)}}else if(c!==void 0){let t=c[r];if(t!==void 0)switch(t.length){case 2:e.vertexAttrib2fv(i.location,t);break;case 3:e.vertexAttrib3fv(i.location,t);break;case 4:e.vertexAttrib4fv(i.location,t);break;default:e.vertexAttrib1fv(i.location,t)}}}}g()}function y(){b(),o=!0,a!==i&&(a=i,s(a.object))}function b(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:function(n,r,i,c,u){let p=!1,m=l(n,c,i,r);a!==m&&(a=m,s(a.object)),(p=d(n,c,i,u))&&f(n,c,i,u),u!==null&&t.update(u,e.ELEMENT_ARRAY_BUFFER),(p||o)&&(o=!1,v(n,r,i,c),u!==null&&e.bindBuffer(e.ELEMENT_ARRAY_BUFFER,t.get(u).buffer))},reset:y,resetDefaultState:b,dispose:function(){y();for(let e in r){let t=r[e];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e]}},releaseStatesOfGeometry:function(e){if(r[e.id]===void 0)return;let t=r[e.id];for(let e in t){let n=t[e];for(let e in n){let t=n[e];for(let e in t)c(t[e].object),delete t[e];delete n[e]}}delete r[e.id]},releaseStatesOfObject:function(e){for(let t in r){let n=r[t],i=e.isInstancedMesh===!0?e.id:0,a=n[i];if(a!==void 0){for(let e in a){let t=a[e];for(let e in t)c(t[e].object),delete t[e];delete a[e]}delete n[i],Object.keys(n).length===0&&delete r[t]}}},releaseStatesOfProgram:function(e){for(let t in r){let n=r[t];for(let t in n){let r=n[t];if(r[e.id]===void 0)continue;let i=r[e.id];for(let e in i)c(i[e].object),delete i[e];delete r[e.id]}}},initAttributes:p,enableAttribute:m,disableUnusedAttributes:g}}function bg(e,t,n){let r;this.setMode=function(e){r=e},this.render=function(t,i){e.drawArrays(r,t,i),n.update(i,r,1)},this.renderInstances=function(t,i,a){a!==0&&(e.drawArraysInstanced(r,t,i,a),n.update(i,r,a))},this.renderMultiDraw=function(e,i,a){if(a===0)return;t.get(`WEBGL_multi_draw`).multiDrawArraysWEBGL(r,e,0,i,0,a);let o=0;for(let e=0;e<a;e++)o+=i[e];n.update(o,r,1)}}function xg(e,t,n,r){let i;function a(t){if(t===`highp`){if(e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.HIGH_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.HIGH_FLOAT).precision>0)return`highp`;t=`mediump`}return t===`mediump`&&e.getShaderPrecisionFormat(e.VERTEX_SHADER,e.MEDIUM_FLOAT).precision>0&&e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT).precision>0?`mediump`:`lowp`}let o=n.precision===void 0?`highp`:n.precision,s=a(o);s!==o&&(W(`WebGLRenderer:`,o,`not supported, using`,s,`instead.`),o=s);let c=n.reversedDepthBuffer===!0&&t.has(`EXT_clip_control`),l=n.logarithmicDepthBuffer===!0&&c===!1;n.reversedDepthBuffer===!0&&c===!1&&W(`WebGLRenderer: Unable to use reversed depth buffer due to missing EXT_clip_control extension. Fallback to default depth buffer.`),n.logarithmicDepthBuffer===!0&&c===!0&&W(`WebGLRenderer: Logarithmic depth buffer is ignored when reversed depth buffer is enabled.`);let u=e.getParameter(e.MAX_TEXTURE_IMAGE_UNITS),d=e.getParameter(e.MAX_VERTEX_TEXTURE_IMAGE_UNITS),f=e.getParameter(e.MAX_TEXTURE_SIZE),p=e.getParameter(e.MAX_CUBE_MAP_TEXTURE_SIZE),m=e.getParameter(e.MAX_VERTEX_ATTRIBS),h=e.getParameter(e.MAX_VERTEX_UNIFORM_VECTORS),g=e.getParameter(e.MAX_VARYING_VECTORS),_=e.getParameter(e.MAX_FRAGMENT_UNIFORM_VECTORS),v=e.getParameter(e.MAX_SAMPLES),y=e.getParameter(e.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:function(){if(i!==void 0)return i;if(t.has(`EXT_texture_filter_anisotropic`)===!0){let n=t.get(`EXT_texture_filter_anisotropic`);i=e.getParameter(n.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i},getMaxPrecision:a,textureFormatReadable:function(t){return t===1023||r.convert(t)===e.getParameter(e.IMPLEMENTATION_COLOR_READ_FORMAT)},textureTypeReadable:function(n){let i=n===1016&&(t.has(`EXT_color_buffer_half_float`)||t.has(`EXT_color_buffer_float`));return!(n!==1009&&n!==1015&&!i&&r.convert(n)!==e.getParameter(e.IMPLEMENTATION_COLOR_READ_TYPE))},precision:o,logarithmicDepthBuffer:l,reversedDepthBuffer:c,maxTextures:u,maxVertexTextures:d,maxTextureSize:f,maxCubemapSize:p,maxAttributes:m,maxVertexUniforms:h,maxVaryings:g,maxFragmentUniforms:_,maxSamples:v,samples:y}}function Sg(e){let t=this,n=null,r=0,i=!1,a=!1,o=new pu,s=new Y,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(e,t){let n=e.length!==0||t||r!==0||i;return i=t,r=e.length,n},this.beginShadows=function(){a=!0,l(null)},this.endShadows=function(){a=!1},this.setGlobalState=function(e,t){n=l(e,t,0)},this.setState=function(o,s,u){let d=o.clippingPlanes,f=o.clipIntersection,p=o.clipShadows,m=e.get(o);if(!i||d===null||d.length===0||a&&!p)a?l(null):(c.value!==n&&(c.value=n,c.needsUpdate=r>0),t.numPlanes=r,t.numIntersection=0);else{let e=a?0:r,t=e*4,i=m.clippingState||null;c.value=i,i=l(d,s,t,u);for(let e=0;e!==t;++e)i[e]=n[e];m.clippingState=i,this.numIntersection=f?this.numPlanes:0,this.numPlanes+=e}};function l(e,n,r,i){let a=e===null?0:e.length,l=null;if(a!==0){if(l=c.value,i!==!0||l===null){let t=r+a*4,i=n.matrixWorldInverse;s.getNormalMatrix(i),(l===null||l.length<t)&&(l=new Float32Array(t));for(let t=0,n=r;t!==a;++t,n+=4)o.copy(e[t]).applyMatrix4(i,s),o.normal.toArray(l,n),l[n+3]=o.constant}c.value=l,c.needsUpdate=!0}return t.numPlanes=a,t.numIntersection=0,l}}var Cg=class extends rs{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;let n={width:e,height:e,depth:1},r=[n,n,n,n,n,n];this.texture=new of(r),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},r=new df(5,5,5),i=new yp({name:`CubemapFromEquirect`,uniforms:dp(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:1,blending:0});i.uniforms.tEquirect.value=t;let a=new od(r,i),o=t.minFilter;return t.minFilter===1008&&(t.minFilter=bn),new _h(1,10,this).update(e,a),t.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,r=!0){let i=e.getRenderTarget();for(let i=0;i<6;i++)e.setRenderTarget(this,i),e.clear(t,n,r);e.setRenderTarget(i)}},wg=256,Tg=3,Eg=20,e_=256,t_=16,n_=3,r_=new J,i_=new pc,a_=class e{constructor(e){this._renderer=e,this._cubeSize=0,this._sourceTarget=null,this._cubeCamera=new _h(1,10,null),this._boxMesh=new od(new df(5,5,5),null),this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null,this._integrationMaterial=null}fromScene(e,t=0,n=.1,r=100,i={}){let{size:a=256,position:o=r_}=i,s=this._renderer;this._setSize(a);let c=this._allocateTarget(),l=this._getSourceTarget(!0);t>0&&(l.texture.mipmapsAutoUpdate=!1);let u=s.autoClear,d=s.autoClearColor,f=s.autoClearDepth,p=s.autoClearStencil,m=e.background;s.autoClear=!0,s.autoClearColor=!0,s.autoClearDepth=!0,s.autoClearStencil=!0,m===null&&(e.background=s.getClearColor(i_));let h=new _h(n,r,l);return h.position.copy(o),h.update(s,e),s.autoClear=u,s.autoClearColor=d,s.autoClearDepth=f,s.autoClearStencil=p,e.background=m,t>0&&(l.texture.mipmapsAutoUpdate=!0,this._blur(c,t)),this._applyPMREM(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=f_(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=d_(),this._compileMaterial(this._equirectMaterial))}dispose(){this._sourceTarget!==null&&this._sourceTarget.dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._integrationMaterial!==null&&this._integrationMaterial.dispose(),this._boxMesh.geometry.dispose()}static lodToRoughness(e,t){return t>0?1-Math.sqrt(1-e/t):0}_setSize(e){this._cubeSize=Math.max(wg,oo(e))}_fromTexture(e,t){e.mapping===301||e.mapping===302?this._setSize(e.image.length===0?wg:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4);let n=t||this._allocateTarget();return this._textureToCubemap(e),this._applyPMREM(n),n}_allocateTarget(){let e=this._cubeSize,t=o_(e,!1,!1),n=Math.log2(e)-Tg;for(let r=0;r<=n;r++)t.texture.mipmaps.push({width:e>>r,height:e>>r});return t.texture.name=`PMREM`,t.texture.isPMREMTexture=!0,t}_getSourceTarget(e=!1){let t=this._cubeSize,n=this._sourceTarget;return(n===null||n.width!==t||e&&n.depthBuffer===!1)&&(n!==null&&n.dispose(),this._sourceTarget=o_(t,!0,e)),this._sourceTarget}_compileMaterial(e){this._boxMesh.material=e,this._renderer.compile(this._boxMesh,this._cubeCamera.children[0])}_renderCube(e,t,n){let r=this._boxMesh,i=this._cubeCamera;r.material=n,i.renderTarget=e,i.activeMipmapLevel=t;let a=e.width>>t;e.viewport.set(0,0,a,a),i.update(this._renderer,r),e.viewport.set(0,0,e.width,e.height)}_textureToCubemap(e){let t;e.mapping===301||e.mapping===302?(this._cubemapMaterial===null&&(this._cubemapMaterial=f_()),t=this._cubemapMaterial,t.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):(this._equirectMaterial===null&&(this._equirectMaterial=d_()),t=this._equirectMaterial),t.uniforms.envMap.value=e,this._renderCube(this._getSourceTarget(),0,t)}_applyPMREM(t){this._ggxMaterial===null&&(this._ggxMaterial=c_(),this._integrationMaterial=l_());let n=this._cubeSize,r=t.texture.mipmaps.length-1,i=this._ggxMaterial.uniforms;i.envMap.value=this._sourceTarget.texture;let a=this._integrationMaterial.uniforms;a.envMap.value=this._sourceTarget.texture,a.sourceLod.value=Math.log2(n/t_);for(let o=0;o<=r;o++){let s=e.lodToRoughness(o,r);if(o>r-n_)a.roughness.value=s,this._renderCube(t,o,this._integrationMaterial);else{let e=s>0?Math.log2(n)+.5*Math.log2(6/(e_*s**4))+.5:0;i.roughness.value=s,i.lodBias.value=e,this._renderCube(t,o,this._ggxMaterial)}}}_blur(e,t){this._blurMaterial===null&&(this._blurMaterial=u_());let n=this._blurMaterial,r=n.uniforms,i=this._sourceTarget;r.sigma.value=Math.min(t,Math.PI)/Math.SQRT2,r.envMap.value=i.texture,this._renderCube(e,0,n),r.envMap.value=e.texture,this._renderCube(i,0,n)}};function o_(e,t,n){return new Cg(e,{minFilter:Sn,generateMipmaps:t,type:rr,colorSpace:ua,depthBuffer:n})}function s_(e,t,n){return new yp({name:e,uniforms:t,vertexShader:pg.cube_vert,fragmentShader:n,side:1,blending:0,depthTest:!1,depthWrite:!1})}function c_(){return s_(`PMREMGGXConvolution`,{envMap:{value:null},roughness:{value:0},lodBias:{value:0}},`

		#define GGX_SAMPLES ${e_}u

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float lodBias;

		#include <common>

		// Van der Corput radical inverse
		float radicalInverse_VdC( uint bits ) {

			bits = ( bits << 16u ) | ( bits >> 16u );
			bits = ( ( bits & 0x55555555u ) << 1u ) | ( ( bits & 0xAAAAAAAAu ) >> 1u );
			bits = ( ( bits & 0x33333333u ) << 2u ) | ( ( bits & 0xCCCCCCCCu ) >> 2u );
			bits = ( ( bits & 0x0F0F0F0Fu ) << 4u ) | ( ( bits & 0xF0F0F0F0u ) >> 4u );
			bits = ( ( bits & 0x00FF00FFu ) << 8u ) | ( ( bits & 0xFF00FF00u ) >> 8u );
			return float( bits ) * 2.3283064365386963e-10; // / 0x100000000

		}

		// Hammersley sequence
		vec2 hammersley( uint i, uint N ) {

			return vec2( float( i ) / float( N ), radicalInverse_VdC( i ) );

		}

		void main() {

			vec3 N = normalize( vWorldDirection );

			// For very low roughness, just sample the environment directly
			if ( roughness < 0.001 ) {

				gl_FragColor = vec4( textureLod( envMap, N, 0.0 ).rgb, 1.0 );
				return;

			}

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			// Tangent space basis for VNDF sampling
			vec3 up = abs( N.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, N ) );
			vec3 bitangent = cross( N, tangent );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			for ( uint i = 0u; i < GGX_SAMPLES; i ++ ) {

				vec2 Xi = hammersley( i, GGX_SAMPLES );

				// With V = N, sample the reflected direction directly.
				float invQ = 1.0 / ( 1.0 - Xi.x + alpha2 * Xi.x );
				float NdotL = ( 1.0 - Xi.x - alpha2 * Xi.x ) * invQ;

				if ( NdotL > 0.0 ) {

					float phi = 2.0 * PI * Xi.y;
					float sinTheta = 2.0 * alpha * sqrt( Xi.x * ( 1.0 - Xi.x ) ) * invQ;
					vec3 L = N * NdotL + ( tangent * cos( phi ) + bitangent * sin( phi ) ) * sinTheta;

					// Match the source mip to the sample's solid angle. The terms
					// independent of the sample are precomputed in lodBias.
					float d = alpha2 * invQ;
					float lod = max( log2( d ) + lodBias, 0.0 );

					// Weight by NdotL for the split-sum approximation
					prefilteredColor += textureLod( envMap, L, lod ).rgb * NdotL;
					totalWeight += NdotL;

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function l_(){return s_(`PMREMGGXIntegration`,{envMap:{value:null},roughness:{value:0},sourceLod:{value:0},sourceSize:{value:t_}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float roughness;
		uniform float sourceLod;
		uniform int sourceSize;

		void main() {

			vec3 N = normalize( vWorldDirection );

			float alpha = roughness * roughness;
			float alpha2 = alpha * alpha;

			float texelSize = 2.0 / float( sourceSize );

			vec3 prefilteredColor = vec3( 0.0 );
			float totalWeight = 0.0;

			// Pair opposite texels: only the one in N's hemisphere contributes.
			for ( int face = 0; face < 3; face ++ ) {

				for ( int y = 0; y < sourceSize; y ++ ) {

					for ( int x = 0; x < sourceSize; x ++ ) {

						vec2 uv = ( vec2( x, y ) + 0.5 ) * texelSize - 1.0;
						vec3 texelDirection = face == 0 ? vec3( 1.0, uv ) : ( face == 1 ? vec3( uv.x, 1.0, uv.y ) : vec3( uv, 1.0 ) );

						float invDistance = inversesqrt( 1.0 + dot( uv, uv ) );
						float NdotL = dot( N, texelDirection );
						texelDirection *= NdotL < 0.0 ? - 1.0 : 1.0;
						NdotL = abs( NdotL ) * invDistance;

						// With V = N, NdotH squared is ( 1 + NdotL ) / 2. Common factors
						// in the GGX distribution and texel solid angle cancel when normalized.
						float d = 1.0 + alpha2 + ( alpha2 - 1.0 ) * NdotL;
						float weight = NdotL * invDistance * invDistance * invDistance / ( d * d );

						prefilteredColor += textureLod( envMap, texelDirection, sourceLod ).rgb * weight;
						totalWeight += weight;

					}

				}

			}

			gl_FragColor = vec4( prefilteredColor / totalWeight, 1.0 );

		}
	`)}function u_(){return s_(`PMREMSphericalGaussianBlur`,{envMap:{value:null},sigma:{value:0}},`

		#define SAMPLES ${Eg}
		#define GOLDEN_ANGLE 2.39996322973

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float sigma;

		#include <common>

		void main() {

			vec3 outputDirection = normalize( vWorldDirection );

			vec3 up = abs( outputDirection.z ) < 0.999 ? vec3( 0.0, 0.0, 1.0 ) : vec3( 1.0, 0.0, 0.0 );
			vec3 tangent = normalize( cross( up, outputDirection ) );
			vec3 bitangent = cross( outputDirection, tangent );

			// Truncate the kernel at three standard deviations or at the antipode.
			float thetaMax = min( 3.0 * sigma, PI );
			float truncation = 1.0 - exp( - 0.5 * thetaMax * thetaMax / ( sigma * sigma ) );

			vec3 accumColor = vec3( 0.0 );
			float accumWeight = 0.0;

			for ( int i = 0; i < SAMPLES; i ++ ) {

				// Stratified inverse-CDF sampling of the Gaussian, placed on a golden-angle spiral.
				float stratum = ( float( i ) + 0.5 ) / float( SAMPLES );
				float theta = sigma * sqrt( - 2.0 * log( 1.0 - stratum * truncation ) );
				float phi = float( i ) * GOLDEN_ANGLE;

				vec3 offset = cos( phi ) * tangent + sin( phi ) * bitangent;
				vec3 sampleDirection = cos( theta ) * outputDirection + sin( theta ) * offset;

				// Correct the planar sample density to solid angle.
				float weight = sin( theta ) / theta;

				accumColor += weight * textureLod( envMap, sampleDirection, 0.0 ).rgb;
				accumWeight += weight;

			}

			gl_FragColor = vec4( accumColor / accumWeight, 1.0 );

		}
	`)}function d_(){return s_(`PMREMEquirectangularToCubemap`,{envMap:{value:null}},`

		varying vec3 vWorldDirection;

		uniform sampler2D envMap;

		#include <common>

		void main() {

			// Average four subpixel samples to preserve small, bright features.
			vec3 direction = normalize( vWorldDirection );
			vec3 dx = dFdx( direction ) * 0.25;
			vec3 dy = dFdy( direction ) * 0.25;

			vec3 color = textureLod( envMap, equirectUv( normalize( direction - dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx - dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction - dx + dy ) ), 0.0 ).rgb;
			color += textureLod( envMap, equirectUv( normalize( direction + dx + dy ) ), 0.0 ).rgb;
			gl_FragColor = vec4( color * 0.25, 1.0 );

		}
	`)}function f_(){return s_(`PMREMCubemapToCubemap`,{envMap:{value:null},flipEnvMap:{value:-1}},`

		varying vec3 vWorldDirection;

		uniform samplerCube envMap;
		uniform float flipEnvMap;

		void main() {

			gl_FragColor = vec4( textureCube( envMap, vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) ).rgb, 1.0 );

		}
	`)}function p_(e){let t=new WeakMap,n=new WeakMap,r=null;function i(n){if(n&&n.isTexture){let r=n.mapping;if(r===303||r===304){if(t.has(n))return o(t.get(n).texture,n.mapping);{let r=n.image;if(r&&r.height>0){let i=new Cg(r.height);return i.fromEquirectangularTexture(e,n),t.set(n,i),n.addEventListener(`dispose`,c),o(i.texture,n.mapping)}return null}}}return n}function a(t){if(t&&t.isTexture&&t.isPMREMTexture!==!0){let i=t.mapping,a=i===303||i===304,o=i===301||i===302;if(a||o){let i=n.get(t),c=i===void 0?0:i.texture.pmremVersion;if(t.isRenderTargetTexture&&t.pmremVersion!==c)return r===null&&(r=new a_(e)),i=a?r.fromEquirectangular(t,i):r.fromCubemap(t,i),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),i.texture;if(i!==void 0)return i.texture;{let c=t.image;return a&&c&&c.height>0||o&&c&&s(c)?(r===null&&(r=new a_(e)),i=a?r.fromEquirectangular(t):r.fromCubemap(t),i.texture.pmremVersion=t.pmremVersion,n.set(t,i),t.addEventListener(`dispose`,l),i.texture):null}}}return t}function o(e,t){return t===303?e.mapping=301:t===304&&(e.mapping=302),e}function s(e){let t=0;for(let n=0;n<6;n++)e[n]!==void 0&&t++;return t===6}function c(e){let n=e.target;n.removeEventListener(`dispose`,c);let r=t.get(n);r!==void 0&&(t.delete(n),r.dispose())}function l(e){let t=e.target;t.removeEventListener(`dispose`,l);let r=n.get(t);r!==void 0&&(n.delete(t),r.dispose())}return{get:function(e,t=!1){return e==null?null:t?a(e):i(e)},dispose:function(){t=new WeakMap,n=new WeakMap,r!==null&&(r.dispose(),r=null)}}}function m_(e){let t={};function n(n){if(t[n]!==void 0)return t[n];let r=e.getExtension(n);return t[n]=r,r}return{has:function(e){return n(e)!==null},init:function(){n(`EXT_color_buffer_float`),n(`WEBGL_clip_cull_distance`),n(`OES_texture_float_linear`),n(`EXT_color_buffer_half_float`),n(`WEBGL_multisampled_render_to_texture`),n(`WEBGL_render_shared_exponent`)},get:function(e){let t=n(e);return t===null&&Ca(`WebGLRenderer: `+e+` extension not supported.`),t}}}function h_(e,t,n,r){let i={},a=new WeakMap,o=new FinalizationRegistry(e=>delete i[e]);function s(e){c(e.target)}function c(e){e.index!==null&&t.remove(e.index);for(let n in e.attributes)t.remove(e.attributes[n]);e.removeEventListener(`dispose`,s),delete i[e.id],o.unregister(e);let c=a.get(e);c&&(t.remove(c),a.delete(e)),r.releaseStatesOfGeometry(e),e.isInstancedBufferGeometry===!0&&delete e._maxInstanceCount,n.memory.geometries--}function l(e){let n=e.index,r=e.attributes.position,i=0;if(r===void 0)return;let o=n===null?r.array.length/3-1:n.array.length,s=new(r.count>=65535?Cl:Sl)(Math.ceil(o/3)*6,1),c=s.array;if(n!==null){let e=n.array;i=n.version;for(let t=0,n=0;t<o;t+=3){let r=e[t+0],i=e[t+1],a=e[t+2];c[n++]=r,c[n++]=i,c[n++]=i,c[n++]=a,c[n++]=a,c[n++]=r}}else{i=r.version;for(let e=0,t=0;e<o;e+=3){let n=e+0,r=e+1,i=e+2;c[t++]=n,c[t++]=r,c[t++]=r,c[t++]=i,c[t++]=i,c[t++]=n}}s.version=i;let l=a.get(e);l&&t.remove(l),a.set(e,s)}return{get:function(e,t){return i[t.id]===void 0&&(t.addEventListener(`dispose`,s),i[t.id]=new WeakRef(t),o.register(t,t.id,t),n.memory.geometries++),t},update:function(n){let r=n.attributes;for(let n in r)t.update(r[n],e.ARRAY_BUFFER)},getWireframeAttribute:function(e){let t=a.get(e);if(t){let n=e.index;n!==null&&t.version<n.version&&l(e)}else l(e);return a.get(e)},dispose:function(){for(let e in i){let t=i[e].deref();t!==void 0&&c(t)}}}}function g_(e,t,n){let r,i,a;this.setMode=function(e){r=e},this.setIndex=function(e){i=e.type,a=e.bytesPerElement},this.render=function(t,o){e.drawElements(r,o,i,t*a),n.update(o,r,1)},this.renderInstances=function(t,o,s){s!==0&&(e.drawElementsInstanced(r,o,i,t*a,s),n.update(o,r,s))},this.renderMultiDraw=function(e,a,o){if(o===0)return;t.get(`WEBGL_multi_draw`).multiDrawElementsWEBGL(r,a,0,i,e,0,o);let s=0;for(let e=0;e<o;e++)s+=a[e];n.update(s,r,1)}}function __(e){let t={geometries:0,textures:0},n={frame:0,calls:0,triangles:0,points:0,lines:0};return{memory:t,render:n,programs:null,autoReset:!0,reset:function(){n.calls=0,n.triangles=0,n.points=0,n.lines=0},update:function(t,r,i){switch(n.calls++,r){case e.TRIANGLES:n.triangles+=t/3*i;break;case e.LINES:n.lines+=t/2*i;break;case e.LINE_STRIP:n.lines+=i*(t-1);break;case e.LINE_LOOP:n.lines+=i*t;break;case e.POINTS:n.points+=i*t;break;default:G(`WebGLInfo: Unknown draw mode:`,r)}}}}function v_(e,t,n){let r=new WeakMap,i=new ts;return{update:function(a,o,s){let c=a.morphTargetInfluences,l=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,u=l===void 0?0:l.length,d=r.get(o);if(d===void 0||d.count!==u){d!==void 0&&d.texture.dispose();let e=o.morphAttributes.position!==void 0,n=o.morphAttributes.normal!==void 0,a=o.morphAttributes.color!==void 0,s=o.morphAttributes.position||[],c=o.morphAttributes.normal||[],l=o.morphAttributes.color||[],f=0;e===!0&&(f=1),n===!0&&(f=2),a===!0&&(f=3);let p=o.attributes.position.count*f,m=1;p>t.maxTextureSize&&(m=Math.ceil(p/t.maxTextureSize),p=t.maxTextureSize);let h=new Float32Array(p*m*4*u),g=new is(h,p,m,u);g.type=nr,g.needsUpdate=!0;let _=f*4;for(let t=0;t<u;t++){let r=s[t],o=c[t],u=l[t],d=p*m*4*t;for(let t=0;t<r.count;t++){let s=t*_;e===!0&&(i.fromBufferAttribute(r,t),h[d+s+0]=i.x,h[d+s+1]=i.y,h[d+s+2]=i.z,h[d+s+3]=0),n===!0&&(i.fromBufferAttribute(o,t),h[d+s+4]=i.x,h[d+s+5]=i.y,h[d+s+6]=i.z,h[d+s+7]=0),a===!0&&(i.fromBufferAttribute(u,t),h[d+s+8]=i.x,h[d+s+9]=i.y,h[d+s+10]=i.z,h[d+s+11]=u.itemSize===4?i.w:1)}}d={count:u,texture:g,size:new q(p,m)},r.set(o,d);function v(){g.dispose(),r.delete(o),o.removeEventListener(`dispose`,v)}o.addEventListener(`dispose`,v)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)s.getUniforms().setValue(e,`morphTexture`,a.morphTexture,n);else{let t=0;for(let e=0;e<c.length;e++)t+=c[e];let n=o.morphTargetsRelative?1:1-t;s.getUniforms().setValue(e,`morphTargetBaseInfluence`,n),s.getUniforms().setValue(e,`morphTargetInfluences`,c)}s.getUniforms().setValue(e,`morphTargetsTexture`,d.texture,n),s.getUniforms().setValue(e,`morphTargetsTextureSize`,d.size)}}}function y_(e,t,n,r,i){let a=new WeakMap;function o(e){let t=e.target;t.removeEventListener(`dispose`,o),r.releaseStatesOfObject(t),n.remove(t.instanceMatrix),t.instanceColor!==null&&n.remove(t.instanceColor)}return{update:function(r){let s=i.render.frame,c=r.geometry,l=t.get(r,c);if(a.get(l)!==s&&(t.update(l),a.set(l,s)),r.isInstancedMesh&&(r.hasEventListener(`dispose`,o)===!1&&r.addEventListener(`dispose`,o),a.get(r)!==s&&(n.update(r.instanceMatrix,e.ARRAY_BUFFER),r.instanceColor!==null&&n.update(r.instanceColor,e.ARRAY_BUFFER),a.set(r,s))),r.isSkinnedMesh){let e=r.skeleton;a.get(e)!==s&&(e.update(),a.set(e,s))}return l},dispose:function(){a=new WeakMap}}}var b_={1:`LINEAR_TONE_MAPPING`,2:`REINHARD_TONE_MAPPING`,3:`CINEON_TONE_MAPPING`,4:`ACES_FILMIC_TONE_MAPPING`,6:`AGX_TONE_MAPPING`,7:`NEUTRAL_TONE_MAPPING`,5:`CUSTOM_TONE_MAPPING`};function x_(e,t,n,r,i,a){let o=new rs(t,n,{type:e,depthBuffer:i,stencilBuffer:a,samples:r?4:0,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,resolveDepthBuffer:!1,resolveStencilBuffer:!1}),s=null,c=null,l=null,u=new lu;u.setAttribute(`position`,new wl([-1,3,0,-1,-1,0,3,-1,0],3)),u.setAttribute(`uv`,new wl([0,2,0,0,2,0],2));let d=new bp({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),f=new od(u,d),p=new dh(-1,1,1,-1,0,1),m=null,h=null,g=!1,_,v=null,y=[],b=!1;this.setSize=function(e,t){o.setSize(e,t),s!==null&&s.setSize(e,t),c!==null&&c.setSize(e,t);for(let n=0;n<y.length;n++){let r=y[n];r.setSize&&r.setSize(e,t)}},this.setEffects=function(e){y=e,b=y.length>0&&y[0].isRenderPass===!0;let t=o.width,n=o.height;y.length>0&&s===null&&(s=new rs(t,n,{type:rr,depthBuffer:!1,stencilBuffer:!1}),c=new rs(t,n,{type:rr,depthBuffer:!1,stencilBuffer:!1}));let r=i===!0&&y.some(e=>e.needsDepthTexture===!0);r!==(o.depthTexture!==null)&&(r===!0&&l===null&&(l=new cf(t,n),a===!0&&(l.format=pr,l.type=or)),o.dispose(),o.depthTexture=r?l:null,o.resolveDepthBuffer=r,o.storeMultisampledDepthBuffer=r);for(let e=0;e<y.length;e++){let i=y[e];i.setSize&&i.setSize(t,n),r&&i.needsDepthTexture===!0&&i.setDepthTexture&&i.setDepthTexture(l)}},this.begin=function(e,t){if(g||e.toneMapping===0&&y.length===0)return!1;if(v=t,t!==null){let e=t.width,n=t.height;(o.width!==e||o.height!==n)&&this.setSize(e,n)}return b===!1&&e.setRenderTarget(o),_=e.toneMapping,e.toneMapping=0,!0},this.hasRenderPass=function(){return b},this.end=function(e,t){e.toneMapping=_,g=!0;let n=o,r=s;for(let i=0;i<y.length;i++){let a=y[i];a.enabled!==!1&&(a.render(e,r,n,t),a.needsSwap!==!1&&(n=r,r=r===s?c:s))}if(m!==e.outputColorSpace||h!==e.toneMapping){m=e.outputColorSpace,h=e.toneMapping,d.defines={},_o.getTransfer(m)===`srgb`&&(d.defines.SRGB_TRANSFER=``);let t=b_[h];t&&(d.defines[t]=``),d.needsUpdate=!0}d.uniforms.tDiffuse.value=n.texture,e.setRenderTarget(v),e.render(f,p),v=null,g=!1},this.isCompositing=function(){return g},this.dispose=function(){o.dispose(),s!==null&&s.dispose(),c!==null&&c.dispose(),u.dispose(),d.dispose()}}var S_=new es,C_=new cf(1,1),w_=new lf(1),T_=new is,E_=new as,e1=new of,t1=[],n1=[],r1=new Float32Array(16),i1=new Float32Array(9),a1=new Float32Array(4);function o1(e,t,n){let r=e[0];if(r<=0||r>0)return e;let i=t*n,a=t1[i];if(a===void 0&&(a=new Float32Array(i),t1[i]=a),t!==0){r.toArray(a,0);for(let r=1,i=0;r!==t;++r)i+=n,e[r].toArray(a,i)}return a}function s1(e,t){if(e.length!==t.length)return!1;for(let n=0,r=e.length;n<r;n++)if(e[n]!==t[n])return!1;return!0}function c1(e,t){for(let n=0,r=t.length;n<r;n++)e[n]=t[n]}function l1(e,t){let n=n1[t];n===void 0&&(n=new Int32Array(t),n1[t]=n);for(let r=0;r!==t;++r)n[r]=e.allocateTextureUnit();return n}function u1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1f(this.addr,t),n[0]=t)}function d1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2f(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(s1(n,t))return;e.uniform2fv(this.addr,t),c1(n,t)}}function f1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3f(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else if(t.r!==void 0)(n[0]!==t.r||n[1]!==t.g||n[2]!==t.b)&&(e.uniform3f(this.addr,t.r,t.g,t.b),n[0]=t.r,n[1]=t.g,n[2]=t.b);else{if(s1(n,t))return;e.uniform3fv(this.addr,t),c1(n,t)}}function p1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4f(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(s1(n,t))return;e.uniform4fv(this.addr,t),c1(n,t)}}function m1(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(s1(n,t))return;e.uniformMatrix2fv(this.addr,!1,t),c1(n,t)}else{if(s1(n,r))return;a1.set(r),e.uniformMatrix2fv(this.addr,!1,a1),c1(n,r)}}function h1(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(s1(n,t))return;e.uniformMatrix3fv(this.addr,!1,t),c1(n,t)}else{if(s1(n,r))return;i1.set(r),e.uniformMatrix3fv(this.addr,!1,i1),c1(n,r)}}function g1(e,t){let n=this.cache,r=t.elements;if(r===void 0){if(s1(n,t))return;e.uniformMatrix4fv(this.addr,!1,t),c1(n,t)}else{if(s1(n,r))return;r1.set(r),e.uniformMatrix4fv(this.addr,!1,r1),c1(n,r)}}function _1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1i(this.addr,t),n[0]=t)}function v1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2i(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(s1(n,t))return;e.uniform2iv(this.addr,t),c1(n,t)}}function y1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3i(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(s1(n,t))return;e.uniform3iv(this.addr,t),c1(n,t)}}function b1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4i(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(s1(n,t))return;e.uniform4iv(this.addr,t),c1(n,t)}}function x1(e,t){let n=this.cache;n[0]!==t&&(e.uniform1ui(this.addr,t),n[0]=t)}function S1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y)&&(e.uniform2ui(this.addr,t.x,t.y),n[0]=t.x,n[1]=t.y);else{if(s1(n,t))return;e.uniform2uiv(this.addr,t),c1(n,t)}}function C1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z)&&(e.uniform3ui(this.addr,t.x,t.y,t.z),n[0]=t.x,n[1]=t.y,n[2]=t.z);else{if(s1(n,t))return;e.uniform3uiv(this.addr,t),c1(n,t)}}function w1(e,t){let n=this.cache;if(t.x!==void 0)(n[0]!==t.x||n[1]!==t.y||n[2]!==t.z||n[3]!==t.w)&&(e.uniform4ui(this.addr,t.x,t.y,t.z,t.w),n[0]=t.x,n[1]=t.y,n[2]=t.z,n[3]=t.w);else{if(s1(n,t))return;e.uniform4uiv(this.addr,t),c1(n,t)}}function T1(e){return e.version===0&&(e.compareFunction=519,e.needsUpdate=!0),e}function E1(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_2D_SHADOW?T1(C_):S_,n.setTexture2D(t||a,i)}function e0(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture3D(t||E_,i)}function t0(e,t,n){let r=this.cache,i=n.allocateTextureUnit(),a;r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),a=this.type===e.SAMPLER_CUBE_SHADOW?T1(w_):e1,n.setTextureCube(t||a,i)}function n0(e,t,n){let r=this.cache,i=n.allocateTextureUnit();r[0]!==i&&(e.uniform1i(this.addr,i),r[0]=i),n.setTexture2DArray(t||T_,i)}function r0(e){switch(e){case 5126:return u1;case 35664:return d1;case 35665:return f1;case 35666:return p1;case 35674:return m1;case 35675:return h1;case 35676:return g1;case 5124:case 35670:return _1;case 35667:case 35671:return v1;case 35668:case 35672:return y1;case 35669:case 35673:return b1;case 5125:return x1;case 36294:return S1;case 36295:return C1;case 36296:return w1;case 35678:case 36198:case 36298:case 36306:case 35682:return E1;case 35679:case 36299:case 36307:return e0;case 35680:case 36300:case 36308:case 36293:return t0;case 36289:case 36303:case 36311:case 36292:return n0}}function i0(e,t){e.uniform1fv(this.addr,t)}function a0(e,t){let n=o1(t,this.size,2);e.uniform2fv(this.addr,n)}function o0(e,t){let n=o1(t,this.size,3);e.uniform3fv(this.addr,n)}function s0(e,t){let n=o1(t,this.size,4);e.uniform4fv(this.addr,n)}function c0(e,t){let n=o1(t,this.size,4);e.uniformMatrix2fv(this.addr,!1,n)}function l0(e,t){let n=o1(t,this.size,9);e.uniformMatrix3fv(this.addr,!1,n)}function u0(e,t){let n=o1(t,this.size,16);e.uniformMatrix4fv(this.addr,!1,n)}function d0(e,t){e.uniform1iv(this.addr,t)}function f0(e,t){e.uniform2iv(this.addr,t)}function p0(e,t){e.uniform3iv(this.addr,t)}function m0(e,t){e.uniform4iv(this.addr,t)}function h0(e,t){e.uniform1uiv(this.addr,t)}function g0(e,t){e.uniform2uiv(this.addr,t)}function _0(e,t){e.uniform3uiv(this.addr,t)}function v0(e,t){e.uniform4uiv(this.addr,t)}function y0(e,t,n){let r=this.cache,i=t.length,a=l1(n,i),o;s1(r,a)||(e.uniform1iv(this.addr,a),c1(r,a)),o=this.type===e.SAMPLER_2D_SHADOW?T1(C_):S_;for(let e=0;e!==i;++e)n.setTexture2D(t[e]||o,a[e])}function b0(e,t,n){let r=this.cache,i=t.length,a=l1(n,i);s1(r,a)||(e.uniform1iv(this.addr,a),c1(r,a));for(let e=0;e!==i;++e)n.setTexture3D(t[e]||E_,a[e])}function x0(e,t,n){let r=this.cache,i=t.length,a=l1(n,i),o;s1(r,a)||(e.uniform1iv(this.addr,a),c1(r,a)),o=this.type===e.SAMPLER_CUBE_SHADOW?T1(w_):e1;for(let e=0;e!==i;++e)n.setTextureCube(t[e]||o,a[e])}function S0(e,t,n){let r=this.cache,i=t.length,a=l1(n,i);s1(r,a)||(e.uniform1iv(this.addr,a),c1(r,a));for(let e=0;e!==i;++e)n.setTexture2DArray(t[e]||T_,a[e])}function C0(e){switch(e){case 5126:return i0;case 35664:return a0;case 35665:return o0;case 35666:return s0;case 35674:return c0;case 35675:return l0;case 35676:return u0;case 5124:case 35670:return d0;case 35667:case 35671:return f0;case 35668:case 35672:return p0;case 35669:case 35673:return m0;case 5125:return h0;case 36294:return g0;case 36295:return _0;case 36296:return v0;case 35678:case 36198:case 36298:case 36306:case 35682:return y0;case 35679:case 36299:case 36307:return b0;case 35680:case 36300:case 36308:case 36293:return x0;case 36289:case 36303:case 36311:case 36292:return S0}}var w0=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=r0(t.type)}},T0=class{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=C0(t.type)}},E0=class{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){let r=this.seq;for(let i=0,a=r.length;i!==a;++i){let a=r[i];a.setValue(e,t[a.id],n)}}},ev=/(\w+)(\])?(\[|\.)?/g;function tv(e,t){e.seq.push(t),e.map[t.id]=t}function nv(e,t,n){let r=e.name,i=r.length;for(ev.lastIndex=0;;){let a=ev.exec(r),o=ev.lastIndex,s=a[1],c=a[2]===`]`,l=a[3];if(c&&(s|=0),l===void 0||l===`[`&&o+2===i){tv(n,l===void 0?new w0(s,e,t):new T0(s,e,t));break}{let e=n.map[s];e===void 0&&(e=new E0(s),tv(n,e)),n=e}}}var rv=class{constructor(e,t){this.seq=[],this.map={};let n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let r=0;r<n;++r){let n=e.getActiveUniform(t,r);nv(n,e.getUniformLocation(t,n.name),this)}let r=[],i=[];for(let t of this.seq)t.type===e.SAMPLER_2D_SHADOW||t.type===e.SAMPLER_CUBE_SHADOW||t.type===e.SAMPLER_2D_ARRAY_SHADOW?r.push(t):i.push(t);r.length>0&&(this.seq=r.concat(i))}setValue(e,t,n,r){let i=this.map[t];i!==void 0&&i.setValue(e,n,r)}setOptional(e,t,n){let r=t[n];r!==void 0&&this.setValue(e,n,r)}static upload(e,t,n,r){for(let i=0,a=t.length;i!==a;++i){let a=t[i],o=n[a.id];o.needsUpdate!==!1&&a.setValue(e,o.value,r)}}static seqWithValue(e,t){let n=[];for(let r=0,i=e.length;r!==i;++r){let i=e[r];i.id in t&&n.push(i)}return n}};function iv(e,t,n){let r=e.createShader(t);return e.shaderSource(r,n),e.compileShader(r),r}var av=37297,ov=0;function sv(e,t){let n=e.split(`
`),r=[],i=Math.max(t-6,0),a=Math.min(t+6,n.length);for(let e=i;e<a;e++){let i=e+1;r.push(`${i===t?`>`:` `} ${i}: ${n[e]}`)}return r.join(`
`)}var cv=new Y;function lv(e){_o._getMatrix(cv,_o.workingColorSpace,e);let t=`mat3( ${cv.elements.map(e=>e.toFixed(4))} )`;switch(_o.getTransfer(e)){case da:return[t,`LinearTransferOETF`];case fa:return[t,`sRGBTransferOETF`];default:return W(`WebGLProgram: Unsupported color space: `,e),[t,`LinearTransferOETF`]}}function uv(e,t,n){let r=e.getShaderParameter(t,e.COMPILE_STATUS),i=(e.getShaderInfoLog(t)||``).trim();if(r&&i===``)return``;let a=/ERROR: 0:(\d+)/.exec(i);if(a){let r=parseInt(a[1]);return n.toUpperCase()+`

`+i+`

`+sv(e.getShaderSource(t),r)}return i}var dv={1:`Linear`,2:`Reinhard`,3:`Cineon`,4:`ACESFilmic`,6:`AgX`,7:`Neutral`,5:`Custom`},fv=new J;function pv(e){let t=[];for(let n in e){let r=e[n];r!==!1&&t.push(`#define `+n+` `+r)}return t.join(`
`)}function mv(e,t){let n={},r=e.getProgramParameter(t,e.ACTIVE_ATTRIBUTES);for(let i=0;i<r;i++){let r=e.getActiveAttrib(t,i),a=r.name,o=1;r.type===e.FLOAT_MAT2&&(o=2),r.type===e.FLOAT_MAT3&&(o=3),r.type===e.FLOAT_MAT4&&(o=4),n[a]={type:r.type,location:e.getAttribLocation(t,a),locationSize:o}}return n}function hv(e){return e!==``}function gv(e,t){let n=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return e.replace(/NUM_SUN_LIGHTS/g,t.numSunLights).replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,n).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_SUN_LIGHT_SHADOWS/g,t.numSunLightShadows).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows).replace(/NUM_LIGHT_PROBE_GRIDS/g,t.numLightProbeGrids)}function _v(e,t){return e.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var vv=/^[ \t]*#include +<([\w\d./]+)>/gm;function yv(e){return e.replace(vv,bv)}function bv(e,t){let n=pg[t];if(n===void 0)throw Error(`THREE.WebGLProgram: Can not resolve #include <`+t+`>`);return yv(n)}var xv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Sv(e){return e.replace(xv,Cv)}function Cv(e,t,n,r){let i=``;for(let e=parseInt(t);e<parseInt(n);e++)i+=r.replace(/\[\s*i\s*\]/g,`[ `+e+` ]`).replace(/UNROLLED_LOOP_INDEX/g,e);return i}function wv(e){let t=`precision ${e.precision} float;
	precision ${e.precision} int;
	precision ${e.precision} sampler2D;
	precision ${e.precision} samplerCube;
	precision ${e.precision} sampler3D;
	precision ${e.precision} sampler2DArray;
	precision ${e.precision} sampler2DShadow;
	precision ${e.precision} samplerCubeShadow;
	precision ${e.precision} sampler2DArrayShadow;
	precision ${e.precision} isampler2D;
	precision ${e.precision} isampler3D;
	precision ${e.precision} isamplerCube;
	precision ${e.precision} isampler2DArray;
	precision ${e.precision} usampler2D;
	precision ${e.precision} usampler3D;
	precision ${e.precision} usamplerCube;
	precision ${e.precision} usampler2DArray;
	`;return e.precision===`highp`?t+=`
#define HIGH_PRECISION`:e.precision===`mediump`?t+=`
#define MEDIUM_PRECISION`:e.precision===`lowp`&&(t+=`
#define LOW_PRECISION`),t}var Tv={1:`SHADOWMAP_TYPE_PCF`,3:`SHADOWMAP_TYPE_VSM`},Ev={302:`ENVMAP_MODE_REFRACTION`},ey={0:`ENVMAP_BLENDING_MULTIPLY`,1:`ENVMAP_BLENDING_MIX`,2:`ENVMAP_BLENDING_ADD`};function ty(e,t,n,r){let i=e.getContext(),a=n.defines,o=n.vertexShader,s=n.fragmentShader,c=function(e){return Tv[e.shadowMapType]||`SHADOWMAP_TYPE_BASIC`}(n),l=n.envMapPMREM===!0?`ENVMAP_TYPE_PMREM`:`ENVMAP_TYPE_CUBE`,u=n.envMap===!1?`ENVMAP_MODE_REFLECTION`:Ev[n.envMapMode]||`ENVMAP_MODE_REFLECTION`,d=n.envMap===!1?`ENVMAP_BLENDING_NONE`:ey[n.combine]||`ENVMAP_BLENDING_NONE`,f=[n.extensionClipCullDistance?`#extension GL_ANGLE_clip_cull_distance : require`:``,n.extensionMultiDraw?`#extension GL_ANGLE_multi_draw : require`:``].filter(hv).join(`
`),p=pv(a),m=i.createProgram(),h,g,_=n.glslVersion?`#version `+n.glslVersion+`
`:``;n.isRawShaderMaterial?((h=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(hv).join(`
`)).length>0&&(h+=`
`),(g=[`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p].filter(hv).join(`
`)).length>0&&(g+=`
`)):(h=[wv(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.extensionClipCullDistance?`#define USE_CLIP_DISTANCE`:``,n.batching?`#define USE_BATCHING`:``,n.batchingColor?`#define USE_BATCHING_COLOR`:``,n.instancing?`#define USE_INSTANCING`:``,n.instancingColor?`#define USE_INSTANCING_COLOR`:``,n.instancingMorph?`#define USE_INSTANCING_MORPH`:``,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.map?`#define USE_MAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+u:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.displacementMap?`#define USE_DISPLACEMENTMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.mapUv?`#define MAP_UV `+n.mapUv:``,n.alphaMapUv?`#define ALPHAMAP_UV `+n.alphaMapUv:``,n.lightMapUv?`#define LIGHTMAP_UV `+n.lightMapUv:``,n.aoMapUv?`#define AOMAP_UV `+n.aoMapUv:``,n.emissiveMapUv?`#define EMISSIVEMAP_UV `+n.emissiveMapUv:``,n.bumpMapUv?`#define BUMPMAP_UV `+n.bumpMapUv:``,n.normalMapUv?`#define NORMALMAP_UV `+n.normalMapUv:``,n.displacementMapUv?`#define DISPLACEMENTMAP_UV `+n.displacementMapUv:``,n.metalnessMapUv?`#define METALNESSMAP_UV `+n.metalnessMapUv:``,n.roughnessMapUv?`#define ROUGHNESSMAP_UV `+n.roughnessMapUv:``,n.anisotropyMapUv?`#define ANISOTROPYMAP_UV `+n.anisotropyMapUv:``,n.clearcoatMapUv?`#define CLEARCOATMAP_UV `+n.clearcoatMapUv:``,n.clearcoatNormalMapUv?`#define CLEARCOAT_NORMALMAP_UV `+n.clearcoatNormalMapUv:``,n.clearcoatRoughnessMapUv?`#define CLEARCOAT_ROUGHNESSMAP_UV `+n.clearcoatRoughnessMapUv:``,n.diffuseRoughnessMapUv?`#define DIFFUSE_ROUGHNESSMAP_UV `+n.diffuseRoughnessMapUv:``,n.iridescenceMapUv?`#define IRIDESCENCEMAP_UV `+n.iridescenceMapUv:``,n.iridescenceThicknessMapUv?`#define IRIDESCENCE_THICKNESSMAP_UV `+n.iridescenceThicknessMapUv:``,n.sheenColorMapUv?`#define SHEEN_COLORMAP_UV `+n.sheenColorMapUv:``,n.sheenRoughnessMapUv?`#define SHEEN_ROUGHNESSMAP_UV `+n.sheenRoughnessMapUv:``,n.specularMapUv?`#define SPECULARMAP_UV `+n.specularMapUv:``,n.specularColorMapUv?`#define SPECULAR_COLORMAP_UV `+n.specularColorMapUv:``,n.specularIntensityMapUv?`#define SPECULAR_INTENSITYMAP_UV `+n.specularIntensityMapUv:``,n.transmissionMapUv?`#define TRANSMISSIONMAP_UV `+n.transmissionMapUv:``,n.thicknessMapUv?`#define THICKNESSMAP_UV `+n.thicknessMapUv:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexNormals?`#define HAS_NORMAL`:``,n.vertexColors?`#define USE_COLOR`:``,n.vertexAlphas?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.flatShading?`#define FLAT_SHADED`:``,n.skinning?`#define USE_SKINNING`:``,n.morphTargets?`#define USE_MORPHTARGETS`:``,n.morphNormals&&n.flatShading===!1?`#define USE_MORPHNORMALS`:``,n.morphColors?`#define USE_MORPHCOLORS`:``,n.morphTargetsCount>0?`#define MORPHTARGETS_TEXTURE_STRIDE `+n.morphTextureStride:``,n.morphTargetsCount>0?`#define MORPHTARGETS_COUNT `+n.morphTargetsCount:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.sizeAttenuation?`#define USE_SIZEATTENUATION`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 modelMatrix;`,`uniform mat4 modelViewMatrix;`,`uniform mat4 projectionMatrix;`,`uniform mat4 viewMatrix;`,`uniform mat3 normalMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,`#ifdef USE_INSTANCING`,`	attribute mat4 instanceMatrix;`,`#endif`,`#ifdef USE_INSTANCING_COLOR`,`	attribute vec3 instanceColor;`,`#endif`,`#ifdef USE_INSTANCING_MORPH`,`	uniform sampler2D morphTexture;`,`#endif`,`attribute vec3 position;`,`attribute vec3 normal;`,`attribute vec2 uv;`,`#ifdef USE_UV1`,`	attribute vec2 uv1;`,`#endif`,`#ifdef USE_UV2`,`	attribute vec2 uv2;`,`#endif`,`#ifdef USE_UV3`,`	attribute vec2 uv3;`,`#endif`,`#ifdef USE_TANGENT`,`	attribute vec4 tangent;`,`#endif`,`#if defined( USE_COLOR_ALPHA )`,`	attribute vec4 color;`,`#elif defined( USE_COLOR )`,`	attribute vec3 color;`,`#endif`,`#ifdef USE_SKINNING`,`	attribute vec4 skinIndex;`,`	attribute vec4 skinWeight;`,`#endif`,`
`].filter(hv).join(`
`),g=[wv(n),`#define SHADER_TYPE `+n.shaderType,`#define SHADER_NAME `+n.shaderName,p,n.useFog&&n.fog?`#define USE_FOG`:``,n.useFog&&n.fogExp2?`#define FOG_EXP2`:``,n.alphaToCoverage?`#define ALPHA_TO_COVERAGE`:``,n.map?`#define USE_MAP`:``,n.matcap?`#define USE_MATCAP`:``,n.envMap?`#define USE_ENVMAP`:``,n.envMap?`#define `+l:``,n.envMap?`#define `+u:``,n.envMap?`#define `+d:``,n.envMapPMREM?`#define ENVMAP_MAX_LOD `+n.envMapMaxLod+`.0`:``,n.envMapPMREM?`#define ENVMAP_SIZE `+n.envMapSize+`.0`:``,n.lightMap?`#define USE_LIGHTMAP`:``,n.aoMap?`#define USE_AOMAP`:``,n.bumpMap?`#define USE_BUMPMAP`:``,n.normalMap?`#define USE_NORMALMAP`:``,n.normalMapObjectSpace?`#define USE_NORMALMAP_OBJECTSPACE`:``,n.normalMapTangentSpace?`#define USE_NORMALMAP_TANGENTSPACE`:``,n.packedNormalMap?`#define USE_PACKED_NORMALMAP`:``,n.emissiveMap?`#define USE_EMISSIVEMAP`:``,n.anisotropy?`#define USE_ANISOTROPY`:``,n.anisotropyMap?`#define USE_ANISOTROPYMAP`:``,n.clearcoat?`#define USE_CLEARCOAT`:``,n.clearcoatMap?`#define USE_CLEARCOATMAP`:``,n.clearcoatRoughnessMap?`#define USE_CLEARCOAT_ROUGHNESSMAP`:``,n.clearcoatNormalMap?`#define USE_CLEARCOAT_NORMALMAP`:``,n.diffuseRoughness?`#define USE_DIFFUSE_ROUGHNESS`:``,n.diffuseRoughnessMap?`#define USE_DIFFUSE_ROUGHNESSMAP`:``,n.dispersion?`#define USE_DISPERSION`:``,n.retroreflection?`#define USE_RETROREFLECTION`:``,n.iridescence?`#define USE_IRIDESCENCE`:``,n.iridescenceMap?`#define USE_IRIDESCENCEMAP`:``,n.iridescenceThicknessMap?`#define USE_IRIDESCENCE_THICKNESSMAP`:``,n.specularMap?`#define USE_SPECULARMAP`:``,n.specularColorMap?`#define USE_SPECULAR_COLORMAP`:``,n.specularIntensityMap?`#define USE_SPECULAR_INTENSITYMAP`:``,n.roughnessMap?`#define USE_ROUGHNESSMAP`:``,n.metalnessMap?`#define USE_METALNESSMAP`:``,n.alphaMap?`#define USE_ALPHAMAP`:``,n.alphaTest?`#define USE_ALPHATEST`:``,n.alphaHash?`#define USE_ALPHAHASH`:``,n.sheen?`#define USE_SHEEN`:``,n.sheenColorMap?`#define USE_SHEEN_COLORMAP`:``,n.sheenRoughnessMap?`#define USE_SHEEN_ROUGHNESSMAP`:``,n.transmission?`#define USE_TRANSMISSION`:``,n.transmissionMap?`#define USE_TRANSMISSIONMAP`:``,n.thicknessMap?`#define USE_THICKNESSMAP`:``,n.vertexTangents&&n.flatShading===!1?`#define USE_TANGENT`:``,n.vertexColors||n.instancingColor?`#define USE_COLOR`:``,n.vertexAlphas||n.batchingColor?`#define USE_COLOR_ALPHA`:``,n.vertexUv1s?`#define USE_UV1`:``,n.vertexUv2s?`#define USE_UV2`:``,n.vertexUv3s?`#define USE_UV3`:``,n.pointsUvs?`#define USE_POINTS_UV`:``,n.gradientMap?`#define USE_GRADIENTMAP`:``,n.flatShading?`#define FLAT_SHADED`:``,n.doubleSided?`#define DOUBLE_SIDED`:``,n.flipSided?`#define FLIP_SIDED`:``,n.shadowMapEnabled?`#define USE_SHADOWMAP`:``,n.shadowMapEnabled?`#define `+c:``,n.premultipliedAlpha?`#define PREMULTIPLIED_ALPHA`:``,n.numLightProbes>0?`#define USE_LIGHT_PROBES`:``,n.decodeVideoTexture?`#define DECODE_VIDEO_TEXTURE`:``,n.decodeVideoTextureEmissive?`#define DECODE_VIDEO_TEXTURE_EMISSIVE`:``,n.logarithmicDepthBuffer?`#define USE_LOGARITHMIC_DEPTH_BUFFER`:``,n.reversedDepthBuffer?`#define USE_REVERSED_DEPTH_BUFFER`:``,`uniform mat4 viewMatrix;`,`uniform vec3 cameraPosition;`,`uniform bool isOrthographic;`,n.toneMapping===0?``:`#define TONE_MAPPING`,n.toneMapping===0?``:pg.tonemapping_pars_fragment,n.toneMapping===0?``:function(e,t){let n=dv[t];return n===void 0?(W(`WebGLProgram: Unsupported toneMapping:`,t),`vec3 toneMapping( vec3 color ) { return LinearToneMapping( color ); }`):`vec3 toneMapping( vec3 color ) { return `+n+`ToneMapping( color ); }`}(`toneMapping`,n.toneMapping),n.dithering?`#define DITHERING`:``,n.opaque?`#define OPAQUE`:``,pg.colorspace_pars_fragment,function(e,t){let n=lv(t);return[`vec4 ${e}( vec4 value ) {`,`	return ${n[1]}( vec4( ${n[0]} * value.rgb, value.a ) );`,`}`].join(`
`)}(`linearToOutputTexel`,n.outputColorSpace),(_o.getLuminanceCoefficients(fv),[`float luminance( const in vec3 rgb ) {`,`	const vec3 weights = vec3( ${fv.x.toFixed(4)}, ${fv.y.toFixed(4)}, ${fv.z.toFixed(4)} );`,`	return dot( weights, rgb );`,`}`].join(`
`)),n.useDepthPacking?`#define DEPTH_PACKING `+n.depthPacking:``,`
`].filter(hv).join(`
`)),o=yv(o),o=gv(o,n),o=_v(o,n),s=yv(s),s=gv(s,n),s=_v(s,n),o=Sv(o),s=Sv(s),n.isRawShaderMaterial!==!0&&(_=`#version 300 es
`,h=[f,`#define attribute in`,`#define varying out`,`#define texture2D texture`].join(`
`)+`
`+h,g=[`#define varying in`,n.glslVersion===`300 es`?``:`layout(location = 0) out highp vec4 pc_fragColor;`,n.glslVersion===`300 es`?``:`#define gl_FragColor pc_fragColor`,`#define gl_FragDepthEXT gl_FragDepth`,`#define texture2D texture`,`#define textureCube texture`,`#define texture2DProj textureProj`,`#define texture2DLodEXT textureLod`,`#define texture2DProjLodEXT textureProjLod`,`#define textureCubeLodEXT textureLod`,`#define texture2DGradEXT textureGrad`,`#define texture2DProjGradEXT textureProjGrad`,`#define textureCubeGradEXT textureGrad`].join(`
`)+`
`+g);let v=_+h+o,y=_+g+s,b=iv(i,i.VERTEX_SHADER,v),x=iv(i,i.FRAGMENT_SHADER,y);i.attachShader(m,b),i.attachShader(m,x),n.index0AttributeName===void 0?n.hasPositionAttribute===!0&&i.bindAttribLocation(m,0,`position`):i.bindAttribLocation(m,0,n.index0AttributeName),i.linkProgram(m);function S(t){if(e.debug.checkShaderErrors){let n=i.getProgramInfoLog(m)||``,r=i.getShaderInfoLog(b)||``,a=i.getShaderInfoLog(x)||``,o=n.trim(),s=r.trim(),c=a.trim(),l=!0,u=!0;if(i.getProgramParameter(m,i.LINK_STATUS)===!1){if(l=!1,typeof e.debug.onShaderError==`function`)e.debug.onShaderError(i,m,b,x);else{let e=uv(i,b,`vertex`),n=uv(i,x,`fragment`);G(`WebGLProgram: Shader Error `+i.getError()+` - VALIDATE_STATUS `+i.getProgramParameter(m,i.VALIDATE_STATUS)+`

Material Name: `+t.name+`
Material Type: `+t.type+`

Program Info Log: `+o+`
`+e+`
`+n)}}else o===``?(s===``||c===``)&&(u=!1):W(`WebGLProgram: Program Info Log:`,o);u&&(t.diagnostics={runnable:l,programLog:o,vertexShader:{log:s,prefix:h},fragmentShader:{log:c,prefix:g}})}i.deleteShader(b),i.deleteShader(x),C=new rv(i,m),w=mv(i,m)}let C;this.getUniforms=function(){return C===void 0&&S(this),C};let w;this.getAttributes=function(){return w===void 0&&S(this),w};let T=n.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return T===!1&&(T=i.getProgramParameter(m,av)),T},this.destroy=function(){r.releaseStatesOfProgram(this),i.deleteProgram(m),this.program=void 0},this.type=n.shaderType,this.name=n.shaderName,this.id=ov++,this.cacheKey=t,this.usedTimes=1,this.program=m,this.vertexShader=b,this.fragmentShader=x,this}var ny=0,ry=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e,t,n){let r=this._getShaderCacheForMaterial(e);return r.has(t)===!1&&(r.add(t),t.usedTimes++),r.has(n)===!1&&(r.add(n),n.usedTimes++),this}remove(e){let t=this.materialCache.get(e);for(let e of t)e.usedTimes--,e.usedTimes===0&&this.shaderCache.delete(e.code);return this.materialCache.delete(e),this}getVertexShaderStage(e){return this._getShaderStage(e.vertexShader)}getFragmentShaderStage(e){return this._getShaderStage(e.fragmentShader)}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){let t=this.materialCache,n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){let t=this.shaderCache,n=t.get(e);return n===void 0&&(n=new iy(e),t.set(e,n)),n}},iy=class{constructor(e){this.id=ny++,this.code=e,this.usedTimes=0}};function ay(e,t,n,r,i,a){let o=new gs,s=new ry,c=new Set,l=[],u=new Map,d=r.logarithmicDepthBuffer,f={MeshDepthMaterial:`depth`,MeshDistanceMaterial:`distance`,MeshNormalMaterial:`normal`,MeshBasicMaterial:`basic`,MeshLambertMaterial:`lambert`,MeshPhongMaterial:`phong`,MeshToonMaterial:`toon`,MeshStandardMaterial:`physical`,MeshPhysicalMaterial:`physical`,MeshMatcapMaterial:`matcap`,LineBasicMaterial:`basic`,LineDashedMaterial:`dashed`,PointsMaterial:`points`,ShadowMaterial:`shadow`,SpriteMaterial:`sprite`};function p(e){return c.add(e),e===0?`uv`:`uv${e}`}function m(e,t){e.push(t.precision),e.push(t.outputColorSpace),e.push(t.envMapMode),e.push(t.envMapPMREM),e.push(t.envMapMaxLod),e.push(t.envMapSize),e.push(t.mapUv),e.push(t.alphaMapUv),e.push(t.lightMapUv),e.push(t.aoMapUv),e.push(t.bumpMapUv),e.push(t.normalMapUv),e.push(t.displacementMapUv),e.push(t.emissiveMapUv),e.push(t.metalnessMapUv),e.push(t.roughnessMapUv),e.push(t.anisotropyMapUv),e.push(t.clearcoatMapUv),e.push(t.clearcoatNormalMapUv),e.push(t.clearcoatRoughnessMapUv),e.push(t.diffuseRoughnessMapUv),e.push(t.iridescenceMapUv),e.push(t.iridescenceThicknessMapUv),e.push(t.sheenColorMapUv),e.push(t.sheenRoughnessMapUv),e.push(t.specularMapUv),e.push(t.specularColorMapUv),e.push(t.specularIntensityMapUv),e.push(t.transmissionMapUv),e.push(t.thicknessMapUv),e.push(t.combine),e.push(t.fogExp2),e.push(t.sizeAttenuation),e.push(t.morphTargetsCount),e.push(t.numSunLights),e.push(t.numDirLights),e.push(t.numPointLights),e.push(t.numSpotLights),e.push(t.numSpotLightMaps),e.push(t.numHemiLights),e.push(t.numRectAreaLights),e.push(t.numSunLightShadows),e.push(t.numDirLightShadows),e.push(t.numPointLightShadows),e.push(t.numSpotLightShadows),e.push(t.numSpotLightShadowsWithMaps),e.push(t.numLightProbes),e.push(t.numLightProbeGrids),e.push(t.shadowMapType),e.push(t.toneMapping),e.push(t.numClippingPlanes),e.push(t.numClipIntersection),e.push(t.depthPacking)}function h(e,t){o.disableAll(),t.instancing&&o.enable(0),t.instancingColor&&o.enable(1),t.instancingMorph&&o.enable(2),t.matcap&&o.enable(3),t.envMap&&o.enable(4),t.normalMapObjectSpace&&o.enable(5),t.normalMapTangentSpace&&o.enable(6),t.clearcoat&&o.enable(7),t.iridescence&&o.enable(8),t.alphaTest&&o.enable(9),t.vertexColors&&o.enable(10),t.vertexAlphas&&o.enable(11),t.vertexUv1s&&o.enable(12),t.vertexUv2s&&o.enable(13),t.vertexUv3s&&o.enable(14),t.vertexTangents&&o.enable(15),t.anisotropy&&o.enable(16),t.alphaHash&&o.enable(17),t.batching&&o.enable(18),t.dispersion&&o.enable(19),t.retroreflection&&o.enable(24),t.diffuseRoughness&&o.enable(25),t.batchingColor&&o.enable(20),t.gradientMap&&o.enable(21),t.packedNormalMap&&o.enable(22),t.vertexNormals&&o.enable(23),e.push(o.mask),o.disableAll(),t.fog&&o.enable(0),t.useFog&&o.enable(1),t.flatShading&&o.enable(2),t.logarithmicDepthBuffer&&o.enable(3),t.reversedDepthBuffer&&o.enable(4),t.skinning&&o.enable(5),t.morphTargets&&o.enable(6),t.morphNormals&&o.enable(7),t.morphColors&&o.enable(8),t.premultipliedAlpha&&o.enable(9),t.shadowMapEnabled&&o.enable(10),t.doubleSided&&o.enable(11),t.flipSided&&o.enable(12),t.useDepthPacking&&o.enable(13),t.dithering&&o.enable(14),t.transmission&&o.enable(15),t.sheen&&o.enable(16),t.opaque&&o.enable(17),t.pointsUvs&&o.enable(18),t.decodeVideoTexture&&o.enable(19),t.decodeVideoTextureEmissive&&o.enable(20),t.alphaToCoverage&&o.enable(21),t.numLightProbeGrids>0&&o.enable(22),t.hasPositionAttribute&&o.enable(23),e.push(o.mask)}return{getParameters:function(i,o,l,u,m,h){var g;let _=u.fog,v=m.geometry,y=i.isMeshStandardMaterial||i.isMeshLambertMaterial||i.isMeshPhongMaterial?u.environment:null,b=i.isMeshStandardMaterial||i.isMeshLambertMaterial&&!i.envMap||i.isMeshPhongMaterial&&!i.envMap,x=t.get(i.envMap||y,b),S=f[i.type],C=r.precision;i.precision!==null&&(C=r.getMaxPrecision(i.precision))!==i.precision&&W(`WebGLProgram.getParameters:`,i.precision,`not supported, using`,C,`instead.`);let w=v.morphAttributes.position||v.morphAttributes.normal||v.morphAttributes.color,T=w===void 0?0:w.length,E=0,D,O,k,A;if(v.morphAttributes.position!==void 0&&(E=1),v.morphAttributes.normal!==void 0&&(E=2),v.morphAttributes.color!==void 0&&(E=3),S){let e=mg[S];D=e.vertexShader,O=e.fragmentShader}else{D=i.vertexShader,O=i.fragmentShader;let e=s.getVertexShaderStage(i),t=s.getFragmentShaderStage(i);s.update(i,e,t),k=e.id,A=t.id}let j=e.getRenderTarget(),M=e.state.buffers.depth.getReversed(),N=m.isInstancedMesh===!0,P=m.isBatchedMesh===!0,F=!!i.map,ee=!!i.matcap,te=!!x,ne=te&&x.isPMREMTexture===!0,re=!!i.aoMap,ie=!!i.lightMap,I=!!i.bumpMap&&i.wireframe===!1,L=!!i.normalMap,ae=!!i.displacementMap,oe=!!i.emissiveMap,R=!!i.metalnessMap,se=!!i.roughnessMap,ce=i.anisotropy>0,le=i.clearcoat>0,ue=i.diffuseRoughness>0,de=i.dispersion>0,fe=i.retroreflectivity>0,pe=i.iridescence>0,me=i.sheen>0,he=i.transmission>0,ge=ce&&!!i.anisotropyMap,_e=le&&!!i.clearcoatMap,ve=le&&!!i.clearcoatNormalMap,ye=le&&!!i.clearcoatRoughnessMap,z=ue&&!!i.diffuseRoughnessMap,be=pe&&!!i.iridescenceMap,xe=pe&&!!i.iridescenceThicknessMap,Se=me&&!!i.sheenColorMap,B=me&&!!i.sheenRoughnessMap,Ce=!!i.specularMap,V=!!i.specularColorMap,H=!!i.specularIntensityMap,we=he&&!!i.transmissionMap,Te=he&&!!i.thicknessMap,Ee=!!i.gradientMap,et=!!i.alphaMap,tt=i.alphaTest>0,nt=!!i.alphaHash,rt=!!i.extensions,it=0;i.toneMapped&&(j===null||j.isXRRenderTarget===!0)&&(it=e.toneMapping);let at=ne?x.isCompressedCubeTexture?x.image[0].mipmaps:x.mipmaps:null,ot={shaderID:S,shaderType:i.type,shaderName:i.name,vertexShader:D,fragmentShader:O,defines:i.defines,customVertexShaderID:k,customFragmentShaderID:A,isRawShaderMaterial:i.isRawShaderMaterial===!0,glslVersion:i.glslVersion,precision:C,batching:P,batchingColor:P&&m._colorsTexture!==null,instancing:N,instancingColor:N&&m.instanceColor!==null,instancingMorph:N&&m.morphTexture!==null,outputColorSpace:j===null?e.outputColorSpace:j.isXRRenderTarget===!0?j.texture.colorSpace:_o.workingColorSpace,alphaToCoverage:!!i.alphaToCoverage,map:F,matcap:ee,envMap:te,envMapMode:te&&x.mapping,envMapPMREM:ne,envMapMaxLod:ne?at.length-1:null,envMapSize:ne?at[0].width:null,aoMap:re,lightMap:ie,bumpMap:I,normalMap:L,displacementMap:ae,emissiveMap:oe,normalMapObjectSpace:L&&i.normalMapType===1,normalMapTangentSpace:L&&i.normalMapType===0,packedNormalMap:L&&i.normalMapType===0&&((g=i.normalMap.format)===1030||g===37490||g===36285),metalnessMap:R,roughnessMap:se,anisotropy:ce,anisotropyMap:ge,clearcoat:le,clearcoatMap:_e,clearcoatNormalMap:ve,clearcoatRoughnessMap:ye,diffuseRoughness:ue,diffuseRoughnessMap:z,dispersion:de,retroreflection:fe,iridescence:pe,iridescenceMap:be,iridescenceThicknessMap:xe,sheen:me,sheenColorMap:Se,sheenRoughnessMap:B,specularMap:Ce,specularColorMap:V,specularIntensityMap:H,transmission:he,transmissionMap:we,thicknessMap:Te,gradientMap:Ee,opaque:i.transparent===!1&&i.blending===1&&i.alphaToCoverage===!1,alphaMap:et,alphaTest:tt,alphaHash:nt,combine:i.combine,mapUv:F&&p(i.map.channel),aoMapUv:re&&p(i.aoMap.channel),lightMapUv:ie&&p(i.lightMap.channel),bumpMapUv:I&&p(i.bumpMap.channel),normalMapUv:L&&p(i.normalMap.channel),displacementMapUv:ae&&p(i.displacementMap.channel),emissiveMapUv:oe&&p(i.emissiveMap.channel),metalnessMapUv:R&&p(i.metalnessMap.channel),roughnessMapUv:se&&p(i.roughnessMap.channel),anisotropyMapUv:ge&&p(i.anisotropyMap.channel),clearcoatMapUv:_e&&p(i.clearcoatMap.channel),clearcoatNormalMapUv:ve&&p(i.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:ye&&p(i.clearcoatRoughnessMap.channel),diffuseRoughnessMapUv:z&&p(i.diffuseRoughnessMap.channel),iridescenceMapUv:be&&p(i.iridescenceMap.channel),iridescenceThicknessMapUv:xe&&p(i.iridescenceThicknessMap.channel),sheenColorMapUv:Se&&p(i.sheenColorMap.channel),sheenRoughnessMapUv:B&&p(i.sheenRoughnessMap.channel),specularMapUv:Ce&&p(i.specularMap.channel),specularColorMapUv:V&&p(i.specularColorMap.channel),specularIntensityMapUv:H&&p(i.specularIntensityMap.channel),transmissionMapUv:we&&p(i.transmissionMap.channel),thicknessMapUv:Te&&p(i.thicknessMap.channel),alphaMapUv:et&&p(i.alphaMap.channel),vertexTangents:!!v.attributes.tangent&&(L||ce),vertexNormals:!!v.attributes.normal,vertexColors:i.vertexColors,vertexAlphas:i.vertexColors===!0&&!!v.attributes.color&&v.attributes.color.itemSize===4,pointsUvs:m.isPoints===!0&&!!v.attributes.uv&&(F||et),fog:!!_,useFog:i.fog===!0,fogExp2:!!_&&_.isFogExp2,flatShading:i.wireframe===!1&&(i.flatShading===!0||v.attributes.normal===void 0&&L===!1&&(i.isMeshLambertMaterial||i.isMeshPhongMaterial||i.isMeshStandardMaterial||i.isMeshPhysicalMaterial)),sizeAttenuation:i.sizeAttenuation===!0,logarithmicDepthBuffer:d,reversedDepthBuffer:M,skinning:m.isSkinnedMesh===!0,hasPositionAttribute:v.attributes.position!==void 0,morphTargets:v.morphAttributes.position!==void 0,morphNormals:v.morphAttributes.normal!==void 0,morphColors:v.morphAttributes.color!==void 0,morphTargetsCount:T,morphTextureStride:E,numSunLights:o.sun.length,numDirLights:o.directional.length,numPointLights:o.point.length,numSpotLights:o.spot.length,numSpotLightMaps:o.spotLightMap.length,numRectAreaLights:o.rectArea.length,numHemiLights:o.hemi.length,numSunLightShadows:o.sunShadowMap.length,numDirLightShadows:o.directionalShadowMap.length,numPointLightShadows:o.pointShadowMap.length,numSpotLightShadows:o.spotShadowMap.length,numSpotLightShadowsWithMaps:o.numSpotLightShadowsWithMaps,numLightProbes:o.numLightProbes,numLightProbeGrids:h.filter(e=>e.texture!==null).length,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:i.dithering,shadowMapEnabled:e.shadowMap.enabled&&l.length>0,shadowMapType:e.shadowMap.type,toneMapping:it,decodeVideoTexture:F&&i.map.isVideoTexture===!0&&_o.getTransfer(i.map.colorSpace)===`srgb`,decodeVideoTextureEmissive:oe&&i.emissiveMap.isVideoTexture===!0&&_o.getTransfer(i.emissiveMap.colorSpace)===`srgb`,premultipliedAlpha:i.premultipliedAlpha,doubleSided:i.side===2,flipSided:i.side===1,useDepthPacking:i.depthPacking>=0,depthPacking:i.depthPacking||0,index0AttributeName:i.index0AttributeName,extensionClipCullDistance:rt&&i.extensions.clipCullDistance===!0&&n.has(`WEBGL_clip_cull_distance`),extensionMultiDraw:(rt&&i.extensions.multiDraw===!0||P)&&n.has(`WEBGL_multi_draw`),rendererExtensionParallelShaderCompile:n.has(`KHR_parallel_shader_compile`),customProgramCacheKey:i.customProgramCacheKey()};return ot.vertexUv1s=c.has(1),ot.vertexUv2s=c.has(2),ot.vertexUv3s=c.has(3),c.clear(),ot},getProgramCacheKey:function(t){let n=[];if(t.shaderID?n.push(t.shaderID):(n.push(t.customVertexShaderID),n.push(t.customFragmentShaderID)),t.defines!==void 0)for(let e in t.defines)n.push(e),n.push(t.defines[e]);return t.isRawShaderMaterial===!1&&(m(n,t),h(n,t),n.push(e.outputColorSpace)),n.push(t.customProgramCacheKey),n.join()},getUniforms:function(e){let t=f[e.type],n;if(t){let e=mg[t];n=gp.clone(e.uniforms)}else n=e.uniforms;return n},acquireProgram:function(t,n){let r=u.get(n);return r===void 0?(r=new ty(e,n,t,i),l.push(r),u.set(n,r)):++r.usedTimes,r},releaseProgram:function(e){if(--e.usedTimes===0){let t=l.indexOf(e);l[t]=l[l.length-1],l.pop(),u.delete(e.cacheKey),e.destroy()}},releaseShaderCache:function(e){s.remove(e)},programs:l,dispose:function(){s.dispose()}}}function oy(){let e=new WeakMap;return{has:function(t){return e.has(t)},get:function(t){let n=e.get(t);return n===void 0&&(n={},e.set(t,n)),n},remove:function(t){e.delete(t)},update:function(t,n,r){e.get(t)[n]=r},dispose:function(){e=new WeakMap}}}function sy(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.material.id===t.material.id?e.materialVariant===t.materialVariant?e.z===t.z?e.id-t.id:e.z-t.z:e.materialVariant-t.materialVariant:e.material.id-t.material.id:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function cy(e,t){return e.groupOrder===t.groupOrder?e.renderOrder===t.renderOrder?e.z===t.z?e.id-t.id:t.z-e.z:e.renderOrder-t.renderOrder:e.groupOrder-t.groupOrder}function ly(){let e=[],t=0,n=[],r=[],i=[];function a(e){let t=0;return e.isInstancedMesh&&(t+=2),e.isSkinnedMesh&&(t+=1),t}function o(n,r,i,o,s,c){let l=e[t];return l===void 0?(l={id:n.id,object:n,geometry:r,material:i,materialVariant:a(n),groupOrder:o,renderOrder:n.renderOrder,z:s,group:c},e[t]=l):(l.id=n.id,l.object=n,l.geometry=r,l.material=i,l.materialVariant=a(n),l.groupOrder=o,l.renderOrder=n.renderOrder,l.z=s,l.group=c),t++,l}return{opaque:n,transmissive:r,transparent:i,init:function(){t=0,n.length=0,r.length=0,i.length=0},push:function(e,t,a,s,c,l,u){u.reversedDepth===!0&&(c=-c);let d=o(e,t,a,s,c,l);a.transmission>0?r.push(d):a.transparent===!0?i.push(d):n.push(d)},unshift:function(e,t,a,s,c,l){let u=o(e,t,a,s,c,l);a.transmission>0?r.unshift(u):a.transparent===!0?i.unshift(u):n.unshift(u)},finish:function(){for(let n=t,r=e.length;n<r;n++){let t=e[n];if(t.id===null)break;t.id=null,t.object=null,t.geometry=null,t.material=null,t.group=null}},sort:function(e,t){n.length>1&&n.sort(e||sy),r.length>1&&r.sort(t||cy),i.length>1&&i.sort(t||cy)}}}function uy(){let e=new WeakMap;return{get:function(t,n){let r=e.get(t),i;return r===void 0?(i=new ly,e.set(t,[i])):n>=r.length?(i=new ly,r.push(i)):i=r[n],i},dispose:function(){e=new WeakMap}}}function dy(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:n={direction:new J,color:new pc};break;case`SpotLight`:n={position:new J,direction:new J,color:new pc,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case`PointLight`:n={position:new J,color:new pc,distance:0,decay:0};break;case`HemisphereLight`:n={direction:new J,skyColor:new pc,groundColor:new pc};break;case`RectAreaLight`:n={color:new pc,position:new J,halfWidth:new J,halfHeight:new J}}return e[t.id]=n,n}}}function fy(){let e={};return{get:function(t){if(e[t.id]!==void 0)return e[t.id];let n;switch(t.type){case`SunLight`:case`DirectionalLight`:case`SpotLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new q};break;case`PointLight`:n={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new q,shadowCameraNear:1,shadowCameraFar:1e3}}return e[t.id]=n,n}}}var py=0;function my(e,t){return(t.castShadow?2:0)-(e.castShadow?2:0)+ +!!t.map-!!e.map}function hy(e){let t=new dy,n=fy(),r={version:0,hash:{sunLength:-1,directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numSunShadows:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],sun:[],sunShadow:[],sunShadowMap:[],sunShadowMatrix:[],sunShadowCascade:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let e=0;e<9;e++)r.probe.push(new J);let i=new J,a=new X,o=new X;return{setup:function(i){let a=0,o=0,s=0;for(let e=0;e<9;e++)r.probe[e].set(0,0,0);let c=0,l=0,u=0,d=0,f=0,p=0,m=0,h=0,g=0,_=0,v=0,y=0,b=0,x=0;i.sort(my);for(let e=0,S=i.length;e<S;e++){let S=i[e],C=S.color,w=S.intensity,T=S.distance,E=null;if(S.shadow&&S.shadow.map&&(E=S.shadow.map.texture.format===1030?S.shadow.map.texture:S.shadow.map.depthTexture||S.shadow.map.texture),S.isAmbientLight)a+=C.r*w,o+=C.g*w,s+=C.b*w;else if(S.isLightProbe){for(let e=0;e<9;e++)r.probe[e].addScaledVector(S.sh.coefficients[e],w);x++}else if(S.isSunLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize.copy(e.mapSize).multiply(e.getFrameExtents()),r.sunShadow[l]=t,r.sunShadowMap[l]=E;let i=e.getViewportCount();for(let t=0;t<i;t++)r.sunShadowMatrix[u+t]=e.getMatrix(t),r.sunShadowCascade[u+t]=e._cascadeData[t];u+=i,l++}r.sun[c]=e,c++}else if(S.isDirectionalLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,r.directionalShadow[d]=t,r.directionalShadowMap[d]=E,r.directionalShadowMatrix[d]=S.shadow.matrix,g++}r.directional[d]=e,d++}else if(S.isSpotLight){let e=t.get(S);e.position.setFromMatrixPosition(S.matrixWorld),e.color.copy(C).multiplyScalar(w),e.distance=T,e.coneCos=Math.cos(S.angle),e.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),e.decay=S.decay,r.spot[p]=e;let i=S.shadow;if(S.map&&(r.spotLightMap[y]=S.map,y++,i.updateMatrices(S),S.castShadow&&b++),r.spotLightMatrix[p]=i.matrix,S.castShadow){let e=n.get(S);e.shadowIntensity=i.intensity,e.shadowBias=i.bias,e.shadowNormalBias=i.normalBias,e.shadowRadius=i.radius,e.shadowMapSize=i.mapSize,r.spotShadow[p]=e,r.spotShadowMap[p]=E,v++}p++}else if(S.isRectAreaLight){let e=t.get(S);e.color.copy(C).multiplyScalar(w),e.halfWidth.set(S.width*.5,0,0),e.halfHeight.set(0,S.height*.5,0),r.rectArea[m]=e,m++}else if(S.isPointLight){let e=t.get(S);if(e.color.copy(S.color).multiplyScalar(S.intensity),e.distance=S.distance,e.decay=S.decay,S.castShadow){let e=S.shadow,t=n.get(S);t.shadowIntensity=e.intensity,t.shadowBias=e.bias,t.shadowNormalBias=e.normalBias,t.shadowRadius=e.radius,t.shadowMapSize=e.mapSize,t.shadowCameraNear=e.camera.near,t.shadowCameraFar=e.camera.far,r.pointShadow[f]=t,r.pointShadowMap[f]=E,r.pointShadowMatrix[f]=S.shadow.matrix,_++}r.point[f]=e,f++}else if(S.isHemisphereLight){let e=t.get(S);e.skyColor.copy(S.color).multiplyScalar(w),e.groundColor.copy(S.groundColor).multiplyScalar(w),r.hemi[h]=e,h++}}m>0&&(e.has(`OES_texture_float_linear`)===!0?(r.rectAreaLTC1=Z.LTC_FLOAT_1,r.rectAreaLTC2=Z.LTC_FLOAT_2):(r.rectAreaLTC1=Z.LTC_HALF_1,r.rectAreaLTC2=Z.LTC_HALF_2)),r.ambient[0]=a,r.ambient[1]=o,r.ambient[2]=s;let S=r.hash;(S.sunLength!==c||S.directionalLength!==d||S.pointLength!==f||S.spotLength!==p||S.rectAreaLength!==m||S.hemiLength!==h||S.numSunShadows!==l||S.numDirectionalShadows!==g||S.numPointShadows!==_||S.numSpotShadows!==v||S.numSpotMaps!==y||S.numLightProbes!==x)&&(r.sun.length=c,r.directional.length=d,r.spot.length=p,r.rectArea.length=m,r.point.length=f,r.hemi.length=h,r.sunShadow.length=l,r.sunShadowMap.length=l,r.sunShadowMatrix.length=u,r.sunShadowCascade.length=u,r.directionalShadow.length=g,r.directionalShadowMap.length=g,r.directionalShadowMatrix.length=g,r.pointShadow.length=_,r.pointShadowMap.length=_,r.pointShadowMatrix.length=_,r.spotShadow.length=v,r.spotShadowMap.length=v,r.spotLightMatrix.length=v+y-b,r.spotLightMap.length=y,r.numSpotLightShadowsWithMaps=b,r.numLightProbes=x,S.sunLength=c,S.directionalLength=d,S.pointLength=f,S.spotLength=p,S.rectAreaLength=m,S.hemiLength=h,S.numSunShadows=l,S.numDirectionalShadows=g,S.numPointShadows=_,S.numSpotShadows=v,S.numSpotMaps=y,S.numLightProbes=x,r.version=py++)},setupView:function(e,t){let n=0,s=0,c=0,l=0,u=0,d=0,f=t.matrixWorldInverse;for(let t=0,p=e.length;t<p;t++){let p=e[t];if(p.isSunLight){let e=r.sun[n];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),n++}else if(p.isDirectionalLight){let e=r.directional[s];e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),s++}else if(p.isSpotLight){let e=r.spot[l];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),e.direction.setFromMatrixPosition(p.matrixWorld),i.setFromMatrixPosition(p.target.matrixWorld),e.direction.sub(i),e.direction.transformDirection(f),l++}else if(p.isRectAreaLight){let e=r.rectArea[u];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),o.identity(),a.copy(p.matrixWorld),a.premultiply(f),o.extractRotation(a),e.halfWidth.set(p.width*.5,0,0),e.halfHeight.set(0,p.height*.5,0),e.halfWidth.applyMatrix4(o),e.halfHeight.applyMatrix4(o),u++}else if(p.isPointLight){let e=r.point[c];e.position.setFromMatrixPosition(p.matrixWorld),e.position.applyMatrix4(f),c++}else if(p.isHemisphereLight){let e=r.hemi[d];e.direction.setFromMatrixPosition(p.matrixWorld),e.direction.transformDirection(f),d++}}},state:r}}function gy(e){let t=new hy(e),n=[],r=[],i=[],a={lightsArray:n,shadowsArray:r,lightProbeGridArray:i,camera:null,lights:t,transmissionRenderTarget:{},textureUnits:0};return{init:function(e){a.camera=e,n.length=0,r.length=0,i.length=0},state:a,setupLights:function(){t.setup(n),i.sort((e,t)=>e.priority-t.priority||e.id-t.id)},setupLightsView:function(e){t.setupView(n,e)},pushLight:function(e){e.isLightProbeGrid?i.push(e):n.push(e)},pushShadow:function(e){r.push(e)}}}function _y(e){let t=new WeakMap;return{get:function(n,r=0){let i=t.get(n),a;return i===void 0?(a=new gy(e),t.set(n,[a])):r>=i.length?(a=new gy(e),i.push(a)):a=i[r],a},dispose:function(){t=new WeakMap}}}var vy=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,yy=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,by=[new J(1,0,0),new J(-1,0,0),new J(0,1,0),new J(0,-1,0),new J(0,0,1),new J(0,0,-1)],xy=[new J(0,-1,0),new J(0,-1,0),new J(0,0,1),new J(0,0,-1),new J(0,-1,0),new J(0,-1,0)],Sy=new X,Cy=new J,wy=new J;function Ty(e,t,n){let r=new Sd,i=new q,a=new q,o=new ts,s=new Sp,c=new Cp,l={},u=n.maxTextureSize,d={0:1,1:0,2:2},f=new yp({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new q},radius:{value:4}},vertexShader:vy,fragmentShader:yy}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let m=new lu;m.setAttribute(`position`,new xl(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let h=new od(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=1;let _=this.type;this.render=function(t,n,s){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||t.length===0)return;this.type===2&&(W(`WebGLShadowMap: PCFSoftShadowMap has been removed. Using PCFShadowMap instead.`),this.type=1);let c=e.getRenderTarget(),l=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),f=e.state;f.setBlending(0),f.buffers.depth.getReversed()===!0?f.buffers.color.setClear(0,0,0,0):f.buffers.color.setClear(1,1,1,1),f.buffers.depth.setTest(!0),f.setScissorTest(!1);let p=_!==this.type;p&&n.traverse(function(e){e.material&&(Array.isArray(e.material)?e.material.forEach(e=>e.needsUpdate=!0):e.material.needsUpdate=!0)});for(let c=0,l=t.length;c<l;c++){let l=t[c],d=l.shadow;if(d===void 0){W(`WebGLShadowMap:`,l,`has no shadow.`);continue}if(d.autoUpdate===!1&&d.needsUpdate===!1)continue;i.copy(d.mapSize);let m=d.getFrameExtents();i.multiply(m),a.copy(d.mapSize),(i.x>u||i.y>u)&&(i.x>u&&(a.x=Math.floor(u/m.x),i.x=a.x*m.x,d.mapSize.x=a.x),i.y>u&&(a.y=Math.floor(u/m.y),i.y=a.y*m.y,d.mapSize.y=a.y));let h=e.state.buffers.depth.getReversed();if(d.camera._reversedDepth=h,d.map===null||p===!0){if(d.map!==null&&(d.map.depthTexture!==null&&(d.map.depthTexture.dispose(),d.map.depthTexture=null),d.map.dispose()),this.type===3){if(l.isPointLight){W(`WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.`);continue}d.map=new rs(i.x,i.y,{format:gr,type:rr,minFilter:bn,magFilter:bn,generateMipmaps:!1}),d.map.texture.name=l.name+`.shadowMap`,d.map.depthTexture=new cf(i.x,i.y,nr),d.map.depthTexture.name=l.name+`.shadowMapDepth`,d.map.depthTexture.format=fr,d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=_n,d.map.depthTexture.magFilter=_n}else l.isPointLight?(d.map=new Cg(i.x),d.map.depthTexture=new lf(i.x,tr)):(d.map=new rs(i.x,i.y),d.map.depthTexture=new cf(i.x,i.y,tr)),d.map.depthTexture.name=l.name+`.shadowMap`,d.map.depthTexture.format=fr,this.type===1?(d.map.depthTexture.compareFunction=h?518:515,d.map.depthTexture.minFilter=bn,d.map.depthTexture.magFilter=bn):(d.map.depthTexture.compareFunction=null,d.map.depthTexture.minFilter=_n,d.map.depthTexture.magFilter=_n);d.camera.updateProjectionMatrix()}d.map.isWebGLCubeRenderTarget!==!0&&(d.map.width!==i.x||d.map.height!==i.y)&&d.map.setSize(i.x,i.y);let g=d.map.isWebGLCubeRenderTarget?6:d.getViewportCount();l.isPointLight!==!0&&d.updateMatrices(l,s);let _=d.camera.layers.mask&0xfffffffe?d.camera.layers:s.layers;for(let t=0;t<g;t++){let i=d.getCamera(t);if(l.isPointLight){let e=d.camera,n=d.matrix,r=l.distance||e.far;r!==e.far&&(e.far=r,e.updateProjectionMatrix()),Cy.setFromMatrixPosition(l.matrixWorld),e.position.copy(Cy),wy.copy(e.position),wy.add(by[t]),e.up.copy(xy[t]),e.lookAt(wy),e.updateMatrixWorld(),n.makeTranslation(-Cy.x,-Cy.y,-Cy.z),Sy.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),d._frustum.setFromProjectionMatrix(Sy,e.coordinateSystem,e.reversedDepth)}if(d.map.isWebGLCubeRenderTarget)e.setRenderTarget(d.map,t),e.clear();else{t===0&&(e.setRenderTarget(d.map),e.clear());let n=d.getViewport(t);o.set(a.x*n.x,a.y*n.y,a.x*n.z,a.y*n.w),f.viewport(o)}r=d.getFrustum(t),b(n,s,i,l,_,this.type)}d.isPointLightShadow!==!0&&this.type===3&&v(d,s),d.needsUpdate=!1}_=this.type,g.needsUpdate=!1,e.setRenderTarget(c,l,d)};function v(n,r){let a=t.update(h);f.defines.VSM_SAMPLES!==n.blurSamples&&(f.defines.VSM_SAMPLES=n.blurSamples,p.defines.VSM_SAMPLES=n.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),n.mapPass===null?n.mapPass=new rs(i.x,i.y,{format:gr,type:rr}):(n.mapPass.width!==n.map.width||n.mapPass.height!==n.map.height)&&n.mapPass.setSize(n.map.width,n.map.height),f.uniforms.shadow_pass.value=n.map.depthTexture,f.uniforms.resolution.value.set(n.map.width,n.map.height),f.uniforms.radius.value=n.radius,e.setRenderTarget(n.mapPass),e.clear(),e.renderBufferDirect(r,null,a,f,h,null),p.uniforms.shadow_pass.value=n.mapPass.texture,p.uniforms.resolution.value.set(n.map.width,n.map.height),p.uniforms.radius.value=n.radius,e.setRenderTarget(n.map),e.clear(),e.renderBufferDirect(r,null,a,p,h,null)}function y(t,n,r,i){let a=null,o=r.isPointLight===!0?t.customDistanceMaterial:t.customDepthMaterial;if(o!==void 0)a=o;else if(a=r.isPointLight===!0?c:s,e.localClippingEnabled&&n.clipShadows===!0&&Array.isArray(n.clippingPlanes)&&n.clippingPlanes.length!==0||n.displacementMap&&n.displacementScale!==0||n.alphaMap&&n.alphaTest>0||n.map&&n.alphaTest>0||n.alphaToCoverage===!0){let e=a.uuid,t=n.uuid,r=l[e];r===void 0&&(r={},l[e]=r);let i=r[t];i===void 0&&(i=a.clone(),r[t]=i,n.addEventListener(`dispose`,x)),a=i}if(a.visible=n.visible,a.wireframe=n.wireframe,i===3?a.side=n.shadowSide===null?n.side:n.shadowSide:a.side=n.shadowSide===null?d[n.side]:n.shadowSide,a.alphaMap=n.alphaMap,a.alphaTest=n.alphaToCoverage===!0?.5:n.alphaTest,a.map=n.map,a.clipShadows=n.clipShadows,a.clippingPlanes=n.clippingPlanes,a.clipIntersection=n.clipIntersection,a.displacementMap=n.displacementMap,a.displacementScale=n.displacementScale,a.displacementBias=n.displacementBias,a.wireframeLinewidth=n.wireframeLinewidth,a.linewidth=n.linewidth,r.isPointLight===!0&&a.isMeshDistanceMaterial===!0){let t=e.properties.get(a);t.light=r}return a}function b(n,i,a,o,s,c){if(n.visible===!1)return;if(n.layers.test(s)&&(n.isMesh||n.isLine||n.isPoints)&&(n.castShadow||n.receiveShadow&&c===3)&&(!n.frustumCulled||n.intersectsFrustum(r))){n.modelViewMatrix.multiplyMatrices(a.matrixWorldInverse,n.matrixWorld);let r=t.update(n),s=n.material;if(Array.isArray(s)){let t=r.groups;for(let l=0,u=t.length;l<u;l++){let u=t[l],d=s[u.materialIndex];if(d&&d.visible){let t=y(n,d,o,c);n.onBeforeShadow(e,n,i,a,r,t,u),e.renderBufferDirect(a,null,r,t,n,u),n.onAfterShadow(e,n,i,a,r,t,u)}}}else if(s.visible){let t=y(n,s,o,c);n.onBeforeShadow(e,n,i,a,r,t,null),e.renderBufferDirect(a,null,r,t,n,null),n.onAfterShadow(e,n,i,a,r,t,null)}}let l=n.children;for(let e=0,t=l.length;e<t;e++)b(l[e],i,a,o,s,c)}function x(e){e.target.removeEventListener(`dispose`,x);for(let t in l){let n=l[t],r=e.target.uuid;r in n&&(n[r].dispose(),delete n[r])}}}function Ey(e,t){let n=new function(){let t=!1,n=new ts,r=null,i=new ts(0,0,0,0);return{setMask:function(n){r!==n&&!t&&(e.colorMask(n,n,n,n),r=n)},setLocked:function(e){t=e},setClear:function(t,r,a,o,s){s===!0&&(t*=o,r*=o,a*=o),n.set(t,r,a,o),i.equals(n)===!1&&(e.clearColor(t,r,a,o),i.copy(n))},reset:function(){t=!1,r=null,i.set(-1,0,0,0)}}},r=new function(){let n=!1,r=!1,i=null,a=null,o=null;return{setReversed:function(e){if(r!==e){let n=t.get(`EXT_clip_control`);e?n.clipControlEXT(n.LOWER_LEFT_EXT,n.ZERO_TO_ONE_EXT):n.clipControlEXT(n.LOWER_LEFT_EXT,n.NEGATIVE_ONE_TO_ONE_EXT),r=e;let i=o;o=null,this.setClear(i)}},getReversed:function(){return r},setTest:function(t){t?I(e.DEPTH_TEST):L(e.DEPTH_TEST)},setMask:function(t){i!==t&&!n&&(e.depthMask(t),i=t)},setFunc:function(t){if(r&&(t=Ta[t]),a!==t){switch(t){case 0:e.depthFunc(e.NEVER);break;case 1:e.depthFunc(e.ALWAYS);break;case 2:e.depthFunc(e.LESS);break;case 3:e.depthFunc(e.LEQUAL);break;case 4:e.depthFunc(e.EQUAL);break;case 5:e.depthFunc(e.GEQUAL);break;case 6:e.depthFunc(e.GREATER);break;case 7:e.depthFunc(e.NOTEQUAL);break;default:e.depthFunc(e.LEQUAL)}a=t}},setLocked:function(e){n=e},setClear:function(t){o!==t&&(o=t,r&&(t=1-t),e.clearDepth(t))},reset:function(){n=!1,i=null,a=null,o=null,r=!1}}},i=new function(){let t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null;return{setTest:function(n){t||(n?I(e.STENCIL_TEST):L(e.STENCIL_TEST))},setMask:function(r){n!==r&&!t&&(e.stencilMask(r),n=r)},setFunc:function(t,n,o){(r!==t||i!==n||a!==o)&&(e.stencilFunc(t,n,o),r=t,i=n,a=o)},setOp:function(t,n,r){(o!==t||s!==n||c!==r)&&(e.stencilOp(t,n,r),o=t,s=n,c=r)},setLocked:function(e){t=e},setClear:function(t){l!==t&&(e.clearStencil(t),l=t)},reset:function(){t=!1,n=null,r=null,i=null,a=null,o=null,s=null,c=null,l=null}}},a={},o=new WeakMap,s={},c={},l={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new pc(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,k=e.getParameter(e.MAX_COMBINED_TEXTURE_IMAGE_UNITS),A=!1,j=0,M=e.getParameter(e.VERSION);M.indexOf(`WebGL`)===-1?M.indexOf(`OpenGL ES`)!==-1&&(j=parseFloat(/^OpenGL ES (\d)/.exec(M)[1]),A=j>=2):(j=parseFloat(/^WebGL (\d)/.exec(M)[1]),A=j>=1);let N=null,P={},F=e.getParameter(e.SCISSOR_BOX),ee=e.getParameter(e.VIEWPORT),te=new ts().fromArray(F),ne=new ts().fromArray(ee);function re(t,n,r,i){let a=new Uint8Array(4),o=e.createTexture();e.bindTexture(t,o),e.texParameteri(t,e.TEXTURE_MIN_FILTER,e.NEAREST),e.texParameteri(t,e.TEXTURE_MAG_FILTER,e.NEAREST);for(let o=0;o<r;o++)t===e.TEXTURE_3D||t===e.TEXTURE_2D_ARRAY?e.texImage3D(n,0,e.RGBA,1,1,i,0,e.RGBA,e.UNSIGNED_BYTE,a):e.texImage2D(n+o,0,e.RGBA,1,1,0,e.RGBA,e.UNSIGNED_BYTE,a);return o}let ie={};ie[e.TEXTURE_2D]=re(e.TEXTURE_2D,e.TEXTURE_2D,1),ie[e.TEXTURE_CUBE_MAP]=re(e.TEXTURE_CUBE_MAP,e.TEXTURE_CUBE_MAP_POSITIVE_X,6),ie[e.TEXTURE_2D_ARRAY]=re(e.TEXTURE_2D_ARRAY,e.TEXTURE_2D_ARRAY,1,1),ie[e.TEXTURE_3D]=re(e.TEXTURE_3D,e.TEXTURE_3D,1,1),n.setClear(0,0,0,1),r.setClear(1),i.setClear(0),I(e.DEPTH_TEST),r.setFunc(3),se(!1),ce(1),I(e.CULL_FACE),R(0);function I(t){s[t]!==!0&&(e.enable(t),s[t]=!0)}function L(t){s[t]!==!1&&(e.disable(t),s[t]=!1)}let ae={100:e.FUNC_ADD,101:e.FUNC_SUBTRACT,102:e.FUNC_REVERSE_SUBTRACT};ae[103]=e.MIN,ae[104]=e.MAX;let oe={200:e.ZERO,201:e.ONE,202:e.SRC_COLOR,204:e.SRC_ALPHA,210:e.SRC_ALPHA_SATURATE,208:e.DST_COLOR,206:e.DST_ALPHA,203:e.ONE_MINUS_SRC_COLOR,205:e.ONE_MINUS_SRC_ALPHA,209:e.ONE_MINUS_DST_COLOR,207:e.ONE_MINUS_DST_ALPHA,211:e.CONSTANT_COLOR,212:e.ONE_MINUS_CONSTANT_COLOR,213:e.CONSTANT_ALPHA,214:e.ONE_MINUS_CONSTANT_ALPHA};function R(t,n,r,i,a,o,s,c,l,u){if(t===0)p===!0&&(L(e.BLEND),p=!1);else if(p===!1&&(I(e.BLEND),p=!0),t!==5){if(t!==m||u!==C){if((h!==100||v!==100)&&(e.blendEquation(e.FUNC_ADD),h=100,v=100),u)switch(t){case 1:e.blendFuncSeparate(e.ONE,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFunc(e.ONE,e.ONE);break;case 3:e.blendFuncSeparate(e.ZERO,e.ONE_MINUS_SRC_COLOR,e.ZERO,e.ONE);break;case 4:e.blendFuncSeparate(e.DST_COLOR,e.ONE_MINUS_SRC_ALPHA,e.ZERO,e.ONE);break;default:G(`WebGLState: Invalid blending: `,t)}else switch(t){case 1:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE_MINUS_SRC_ALPHA,e.ONE,e.ONE_MINUS_SRC_ALPHA);break;case 2:e.blendFuncSeparate(e.SRC_ALPHA,e.ONE,e.ONE,e.ONE);break;case 3:G(`WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true`);break;case 4:G(`WebGLState: MultiplyBlending requires material.premultipliedAlpha = true`);break;default:G(`WebGLState: Invalid blending: `,t)}g=null,_=null,y=null,b=null,x.set(0,0,0),S=0,m=t,C=u}}else a||=n,o||=r,s||=i,(n!==h||a!==v)&&(e.blendEquationSeparate(ae[n],ae[a]),h=n,v=a),(r!==g||i!==_||o!==y||s!==b)&&(e.blendFuncSeparate(oe[r],oe[i],oe[o],oe[s]),g=r,_=i,y=o,b=s),(c.equals(x)===!1||l!==S)&&(e.blendColor(c.r,c.g,c.b,l),x.copy(c),S=l),m=t,C=!1}function se(t){w!==t&&(t?e.frontFace(e.CW):e.frontFace(e.CCW),w=t)}function ce(t){t===0?L(e.CULL_FACE):(I(e.CULL_FACE),t!==T&&(t===1?e.cullFace(e.BACK):t===2?e.cullFace(e.FRONT):e.cullFace(e.FRONT_AND_BACK))),T=t}function le(t,n,i){t?(I(e.POLYGON_OFFSET_FILL),(D!==n||O!==i)&&(D=n,O=i,r.getReversed()&&(n=-n,i=-i),e.polygonOffset(n,i))):L(e.POLYGON_OFFSET_FILL)}return{buffers:{color:n,depth:r,stencil:i},enable:I,disable:L,bindFramebuffer:function(t,n){return l[t]!==n&&(e.bindFramebuffer(t,n),l[t]=n,t===e.DRAW_FRAMEBUFFER&&(l[e.FRAMEBUFFER]=n),t===e.FRAMEBUFFER&&(l[e.DRAW_FRAMEBUFFER]=n),!0)},drawBuffers:function(t,n){let r=d,i=!1;if(t){(r=u.get(n))===void 0&&(r=[],u.set(n,r));let a=t.textures;if(r.length!==a.length||r[0]!==e.COLOR_ATTACHMENT0){for(let t=0,n=a.length;t<n;t++)r[t]=e.COLOR_ATTACHMENT0+t;r.length=a.length,i=!0}}else r[0]!==e.BACK&&(r[0]=e.BACK,i=!0);i&&e.drawBuffers(r)},useProgram:function(t){return f!==t&&(e.useProgram(t),f=t,!0)},setBlending:R,setMaterial:function(t,a){t.side===2?L(e.CULL_FACE):I(e.CULL_FACE);let o=t.side===1;a&&(o=!o),se(o),t.blending===1&&t.transparent===!1?R(0):R(t.blending,t.blendEquation,t.blendSrc,t.blendDst,t.blendEquationAlpha,t.blendSrcAlpha,t.blendDstAlpha,t.blendColor,t.blendAlpha,t.premultipliedAlpha),r.setFunc(t.depthFunc),r.setTest(t.depthTest),r.setMask(t.depthWrite),n.setMask(t.colorWrite);let s=t.stencilWrite;i.setTest(s),s&&(i.setMask(t.stencilWriteMask),i.setFunc(t.stencilFunc,t.stencilRef,t.stencilFuncMask),i.setOp(t.stencilFail,t.stencilZFail,t.stencilZPass)),le(t.polygonOffset,t.polygonOffsetFactor,t.polygonOffsetUnits),t.alphaToCoverage===!0?I(e.SAMPLE_ALPHA_TO_COVERAGE):L(e.SAMPLE_ALPHA_TO_COVERAGE)},setFlipSided:se,setCullFace:ce,setLineWidth:function(t){t!==E&&(A&&e.lineWidth(t),E=t)},setPolygonOffset:le,setScissorTest:function(t){t?I(e.SCISSOR_TEST):L(e.SCISSOR_TEST)},activeTexture:function(t){t===void 0&&(t=e.TEXTURE0+k-1),N!==t&&(e.activeTexture(t),N=t)},bindTexture:function(t,n,r){r===void 0&&(r=N===null?e.TEXTURE0+k-1:N);let i=P[r];i===void 0&&(i={type:void 0,texture:void 0},P[r]=i),(i.type!==t||i.texture!==n)&&(N!==r&&(e.activeTexture(r),N=r),e.bindTexture(t,n||ie[t]),i.type=t,i.texture=n)},unbindTexture:function(){let t=P[N];t!==void 0&&t.type!==void 0&&(e.bindTexture(t.type,null),t.type=void 0,t.texture=void 0)},compressedTexImage2D:function(){try{e.compressedTexImage2D(...arguments)}catch(e){G(`WebGLState:`,e)}},compressedTexImage3D:function(){try{e.compressedTexImage3D(...arguments)}catch(e){G(`WebGLState:`,e)}},texImage2D:function(){try{e.texImage2D(...arguments)}catch(e){G(`WebGLState:`,e)}},texImage3D:function(){try{e.texImage3D(...arguments)}catch(e){G(`WebGLState:`,e)}},pixelStorei:function(t,n){c[t]!==n&&(e.pixelStorei(t,n),c[t]=n)},getParameter:function(t){return c[t]===void 0?e.getParameter(t):c[t]},updateUBOMapping:function(t,n){let r=o.get(n);r===void 0&&(r=new WeakMap,o.set(n,r));let i=r.get(t);i===void 0&&(i=e.getUniformBlockIndex(n,t.name),e.uniformBlockBinding(n,i,i),r.set(t,i))},uniformBlockBinding:function(t,n,r){let i=o.get(n).get(t);a[i]!==r&&(e.bindBufferBase(e.UNIFORM_BUFFER,i,r),a[i]=r)},texStorage2D:function(){try{e.texStorage2D(...arguments)}catch(e){G(`WebGLState:`,e)}},texStorage3D:function(){try{e.texStorage3D(...arguments)}catch(e){G(`WebGLState:`,e)}},texSubImage2D:function(){try{e.texSubImage2D(...arguments)}catch(e){G(`WebGLState:`,e)}},texSubImage3D:function(){try{e.texSubImage3D(...arguments)}catch(e){G(`WebGLState:`,e)}},compressedTexSubImage2D:function(){try{e.compressedTexSubImage2D(...arguments)}catch(e){G(`WebGLState:`,e)}},compressedTexSubImage3D:function(){try{e.compressedTexSubImage3D(...arguments)}catch(e){G(`WebGLState:`,e)}},scissor:function(t){te.equals(t)===!1&&(e.scissor(t.x,t.y,t.z,t.w),te.copy(t))},viewport:function(t){ne.equals(t)===!1&&(e.viewport(t.x,t.y,t.z,t.w),ne.copy(t))},reset:function(){e.disable(e.BLEND),e.disable(e.CULL_FACE),e.disable(e.DEPTH_TEST),e.disable(e.POLYGON_OFFSET_FILL),e.disable(e.SCISSOR_TEST),e.disable(e.STENCIL_TEST),e.disable(e.SAMPLE_ALPHA_TO_COVERAGE),e.blendEquation(e.FUNC_ADD),e.blendFunc(e.ONE,e.ZERO),e.blendFuncSeparate(e.ONE,e.ZERO,e.ONE,e.ZERO),e.blendColor(0,0,0,0),e.colorMask(!0,!0,!0,!0),e.clearColor(0,0,0,0),e.depthMask(!0),e.depthFunc(e.LESS),r.setReversed(!1),e.clearDepth(1),e.stencilMask(0xffffffff),e.stencilFunc(e.ALWAYS,0,0xffffffff),e.stencilOp(e.KEEP,e.KEEP,e.KEEP),e.clearStencil(0),e.cullFace(e.BACK),e.frontFace(e.CCW),e.polygonOffset(0,0),e.activeTexture(e.TEXTURE0),e.bindFramebuffer(e.FRAMEBUFFER,null),e.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),e.bindFramebuffer(e.READ_FRAMEBUFFER,null),e.useProgram(null),e.lineWidth(1),e.scissor(0,0,e.canvas.width,e.canvas.height),e.viewport(0,0,e.canvas.width,e.canvas.height),e.pixelStorei(e.PACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_ALIGNMENT,4),e.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,!1),e.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!1),e.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,e.BROWSER_DEFAULT_WEBGL),e.pixelStorei(e.PACK_ROW_LENGTH,0),e.pixelStorei(e.PACK_SKIP_PIXELS,0),e.pixelStorei(e.PACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_ROW_LENGTH,0),e.pixelStorei(e.UNPACK_IMAGE_HEIGHT,0),e.pixelStorei(e.UNPACK_SKIP_PIXELS,0),e.pixelStorei(e.UNPACK_SKIP_ROWS,0),e.pixelStorei(e.UNPACK_SKIP_IMAGES,0),s={},c={},N=null,P={},l={},a={},u=new WeakMap,d=[],f=null,p=!1,m=null,h=null,g=null,_=null,v=null,y=null,b=null,x=new pc(0,0,0),S=0,C=!1,w=null,T=null,E=null,D=null,O=null,te.set(0,0,e.canvas.width,e.canvas.height),ne.set(0,0,e.canvas.width,e.canvas.height),n.reset(),r.reset(),i.reset()}}}function e2(e,t,n,r,i,a,o){let s=t.has(`WEBGL_multisampled_render_to_texture`)?t.get(`WEBGL_multisampled_render_to_texture`):null,c=typeof navigator>`u`?!1:/OculusBrowser/g.test(navigator.userAgent),l=new q,u=new WeakMap,d=new Set,f,p=new WeakMap,m=new Set,h=new FinalizationRegistry(e=>m.delete(e)),g=!1;try{g=typeof OffscreenCanvas<`u`&&new OffscreenCanvas(1,1).getContext(`2d`)!==null}catch{}function _(e,t){return g?new OffscreenCanvas(e,t):va(`canvas`)}function v(e,t,n){let r=1,i=ge(e);if((i.width>n||i.height>n)&&(r=n/Math.max(i.width,i.height)),r<1){if(typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<`u`&&e instanceof HTMLCanvasElement||typeof ImageBitmap<`u`&&e instanceof ImageBitmap||typeof VideoFrame<`u`&&e instanceof VideoFrame){let n=Math.floor(r*i.width),a=Math.floor(r*i.height);f===void 0&&(f=_(n,a));let o=t?_(n,a):f;return o.width=n,o.height=a,o.getContext(`2d`).drawImage(e,0,0,n,a),W(`WebGLRenderer: Texture has been resized from (`+i.width+`x`+i.height+`) to (`+n+`x`+a+`).`),o}return`data`in e&&W(`WebGLRenderer: Image in DataTexture is too big (`+i.width+`x`+i.height+`).`),e}return e}function y(e){return e.generateMipmaps}function b(t){e.generateMipmap(t)}function x(t){return t.isWebGLCubeRenderTarget?e.TEXTURE_CUBE_MAP:t.isWebGL3DRenderTarget?e.TEXTURE_3D:t.isWebGLArrayRenderTarget||t.isCompressedArrayTexture?e.TEXTURE_2D_ARRAY:e.TEXTURE_2D}function S(n,r,i,a,o,s=!1){if(n!==null){if(e[n]!==void 0)return e[n];W(`WebGLRenderer: Attempt to use non-existing WebGL internal format '`+n+`'`)}let c;a&&((c=t.get(`EXT_texture_norm16`))||W(`WebGLRenderer: Unable to use normalized textures without EXT_texture_norm16 extension`));let l=r;if(r===e.RED&&(i===e.FLOAT&&(l=e.R32F),i===e.HALF_FLOAT&&(l=e.R16F),i===e.UNSIGNED_BYTE&&(l=e.R8),i===e.UNSIGNED_SHORT&&c&&(l=c.R16_EXT),i===e.SHORT&&c&&(l=c.R16_SNORM_EXT)),r===e.RED_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.R8UI),i===e.UNSIGNED_SHORT&&(l=e.R16UI),i===e.UNSIGNED_INT&&(l=e.R32UI),i===e.BYTE&&(l=e.R8I),i===e.SHORT&&(l=e.R16I),i===e.INT&&(l=e.R32I)),r===e.RG&&(i===e.FLOAT&&(l=e.RG32F),i===e.HALF_FLOAT&&(l=e.RG16F),i===e.UNSIGNED_BYTE&&(l=e.RG8),i===e.UNSIGNED_SHORT&&c&&(l=c.RG16_EXT),i===e.SHORT&&c&&(l=c.RG16_SNORM_EXT)),r===e.RG_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RG8UI),i===e.UNSIGNED_SHORT&&(l=e.RG16UI),i===e.UNSIGNED_INT&&(l=e.RG32UI),i===e.BYTE&&(l=e.RG8I),i===e.SHORT&&(l=e.RG16I),i===e.INT&&(l=e.RG32I)),r===e.RGB_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGB8UI),i===e.UNSIGNED_SHORT&&(l=e.RGB16UI),i===e.UNSIGNED_INT&&(l=e.RGB32UI),i===e.BYTE&&(l=e.RGB8I),i===e.SHORT&&(l=e.RGB16I),i===e.INT&&(l=e.RGB32I)),r===e.RGBA_INTEGER&&(i===e.UNSIGNED_BYTE&&(l=e.RGBA8UI),i===e.UNSIGNED_SHORT&&(l=e.RGBA16UI),i===e.UNSIGNED_INT&&(l=e.RGBA32UI),i===e.BYTE&&(l=e.RGBA8I),i===e.SHORT&&(l=e.RGBA16I),i===e.INT&&(l=e.RGBA32I)),r===e.RGB&&(i===e.UNSIGNED_SHORT&&c&&(l=c.RGB16_EXT),i===e.SHORT&&c&&(l=c.RGB16_SNORM_EXT),i===e.UNSIGNED_INT_5_9_9_9_REV&&(l=e.RGB9_E5),i===e.UNSIGNED_INT_10F_11F_11F_REV&&(l=e.R11F_G11F_B10F)),r===e.RGBA){let t=s?da:_o.getTransfer(o);i===e.FLOAT&&(l=e.RGBA32F),i===e.HALF_FLOAT&&(l=e.RGBA16F),i===e.UNSIGNED_BYTE&&(l=t===`srgb`?e.SRGB8_ALPHA8:e.RGBA8),i===e.UNSIGNED_SHORT&&c&&(l=c.RGBA16_EXT),i===e.SHORT&&c&&(l=c.RGBA16_SNORM_EXT),i===e.UNSIGNED_SHORT_4_4_4_4&&(l=e.RGBA4),i===e.UNSIGNED_SHORT_5_5_5_1&&(l=e.RGB5_A1)}return(l===e.R16F||l===e.R32F||l===e.RG16F||l===e.RG32F||l===e.RGBA16F||l===e.RGBA32F)&&t.get(`EXT_color_buffer_float`),l}function C(t,n){let r;return t?n===null||n===1014||n===1020?r=e.DEPTH24_STENCIL8:n===1015?r=e.DEPTH32F_STENCIL8:n===1012&&(r=e.DEPTH24_STENCIL8,W(`DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.`)):n===null||n===1014||n===1020?r=e.DEPTH_COMPONENT24:n===1015?r=e.DEPTH_COMPONENT32F:n===1012&&(r=e.DEPTH_COMPONENT16),r}function w(e,t){return y(e)===!0||e.isFramebufferTexture&&e.minFilter!==1003&&e.minFilter!==1006?Math.log2(Math.max(t.width,t.height))+1:e.mipmaps.length>0?e.mipmaps.length:e.isCompressedTexture&&Array.isArray(e.image)?t.mipmaps.length:1}function T(e){let t=new WeakRef(e);r.get(e).__ref=t,m.add(t),h.register(e,t,t)}function E(e){let t=r.get(e).__ref;t!==void 0&&(m.delete(t),h.unregister(t))}function D(e){k(e.target)}function O(e){A(e.target)}function k(e){e.removeEventListener(`dispose`,D),E(e),j(e),e.isVideoTexture&&u.delete(e),e.isHTMLTexture&&d.delete(e)}function A(e){e.removeEventListener(`dispose`,O),E(e),N(e)}function j(e){let t=r.get(e);if(t.__webglInit===void 0)return;let n=e.source,i=p.get(n);if(i){let r=i[t.__cacheKey];r.usedTimes--,r.usedTimes===0&&M(e),Object.keys(i).length===0&&p.delete(n)}r.remove(e)}function M(t){let n=r.get(t);e.deleteTexture(n.__webglTexture);let i=t.source,a=p.get(i);delete a[n.__cacheKey],o.memory.textures--}function N(t){let n=r.get(t);n.__depthDisposeCallback&&n.__depthDisposeCallback();let i=t.depthTexture;if(i&&i.renderTarget===t&&k(i),t.isWebGLCubeRenderTarget)for(let t=0;t<6;t++){if(Array.isArray(n.__webglFramebuffer[t]))for(let r=0;r<n.__webglFramebuffer[t].length;r++)e.deleteFramebuffer(n.__webglFramebuffer[t][r]);else e.deleteFramebuffer(n.__webglFramebuffer[t]);n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer[t])}else{if(Array.isArray(n.__webglFramebuffer))for(let t=0;t<n.__webglFramebuffer.length;t++)e.deleteFramebuffer(n.__webglFramebuffer[t]);else e.deleteFramebuffer(n.__webglFramebuffer);if(n.__webglDepthbuffer&&e.deleteRenderbuffer(n.__webglDepthbuffer),n.__webglMultisampledFramebuffer&&e.deleteFramebuffer(n.__webglMultisampledFramebuffer),n.__webglColorRenderbuffer)for(let t=0;t<n.__webglColorRenderbuffer.length;t++)n.__webglColorRenderbuffer[t]&&e.deleteRenderbuffer(n.__webglColorRenderbuffer[t]);n.__webglDepthRenderbuffer&&e.deleteRenderbuffer(n.__webglDepthRenderbuffer)}let a=t.textures;for(let t=0,n=a.length;t<n;t++){let n=r.get(a[t]);n.__webglTexture&&(e.deleteTexture(n.__webglTexture),o.memory.textures--),r.remove(a[t])}r.remove(t)}let P=0;function F(e){let t=[];return t.push(e.wrapS),t.push(e.wrapT),t.push(e.wrapR||0),t.push(e.magFilter),t.push(e.minFilter),t.push(e.anisotropy),t.push(e.internalFormat),t.push(e.format),t.push(e.type),t.push(e.generateMipmaps),t.push(e.mipmapsAutoUpdate),t.push(e.premultiplyAlpha),t.push(e.flipY),t.push(e.unpackAlignment),t.push(e.colorSpace),t.join()}function ee(t,i){let a=r.get(t);if(t.isVideoTexture&&function(e){let t=o.render.frame;u.get(e)!==t&&(u.set(e,t),e.update())}(t),t.isRenderTargetTexture===!1&&t.isExternalTexture!==!0&&t.version>0&&a.__version!==t.version){let e=t.image;if(e===null)W(`WebGLRenderer: Texture marked for update but no image data found.`);else if(e.complete===!1)W(`WebGLRenderer: Texture marked for update but image is incomplete`);else{R(a,t,i);return}}else t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null);n.bindTexture(e.TEXTURE_2D,a.__webglTexture,e.TEXTURE0+i)}function te(t,i){let a=r.get(t);t.version>0&&a.__version!==t.version?se(a,t,i):n.bindTexture(e.TEXTURE_CUBE_MAP,a.__webglTexture,e.TEXTURE0+i)}let ne={[mn]:e.REPEAT,[hn]:e.CLAMP_TO_EDGE,[gn]:e.MIRRORED_REPEAT},re={[_n]:e.NEAREST,[vn]:e.NEAREST_MIPMAP_NEAREST,[yn]:e.NEAREST_MIPMAP_LINEAR,[bn]:e.LINEAR,[xn]:e.LINEAR_MIPMAP_NEAREST,[Sn]:e.LINEAR_MIPMAP_LINEAR},ie={512:e.NEVER,519:e.ALWAYS,513:e.LESS,515:e.LEQUAL,514:e.EQUAL,518:e.GEQUAL,516:e.GREATER,517:e.NOTEQUAL};function I(n,a){if(a.type===1015&&t.has(`OES_texture_float_linear`)===!1&&(a.magFilter===1006||a.magFilter===1007||a.magFilter===1005||a.magFilter===1008||a.minFilter===1006||a.minFilter===1007||a.minFilter===1005||a.minFilter===1008)&&W(`WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device.`),e.texParameteri(n,e.TEXTURE_WRAP_S,ne[a.wrapS]),e.texParameteri(n,e.TEXTURE_WRAP_T,ne[a.wrapT]),(n===e.TEXTURE_3D||n===e.TEXTURE_2D_ARRAY)&&e.texParameteri(n,e.TEXTURE_WRAP_R,ne[a.wrapR]),e.texParameteri(n,e.TEXTURE_MAG_FILTER,re[a.magFilter]),e.texParameteri(n,e.TEXTURE_MIN_FILTER,re[a.minFilter]),a.compareFunction&&(e.texParameteri(n,e.TEXTURE_COMPARE_MODE,e.COMPARE_REF_TO_TEXTURE),e.texParameteri(n,e.TEXTURE_COMPARE_FUNC,ie[a.compareFunction])),t.has(`EXT_texture_filter_anisotropic`)===!0){if(a.magFilter===1003||a.minFilter!==1005&&a.minFilter!==1008||a.type===1015&&t.has(`OES_texture_float_linear`)===!1)return;if(a.anisotropy>1||r.get(a).__currentAnisotropy){let o=t.get(`EXT_texture_filter_anisotropic`);e.texParameterf(n,o.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(a.anisotropy,i.getMaxAnisotropy())),r.get(a).__currentAnisotropy=a.anisotropy}}}function L(t,n){let r=!1;t.__webglInit===void 0&&(t.__webglInit=!0,n.addEventListener(`dispose`,D),T(n));let i=n.source,a=p.get(i);a===void 0&&(a={},p.set(i,a));let s=F(n);if(s!==t.__cacheKey){a[s]===void 0&&(a[s]={texture:e.createTexture(),usedTimes:0},o.memory.textures++,r=!0),a[s].usedTimes++;let i=a[t.__cacheKey];i!==void 0&&(a[t.__cacheKey].usedTimes--,i.usedTimes===0&&M(n)),t.__cacheKey=s,t.__webglTexture=a[s].texture}return r}function ae(e,t,n){return Math.floor(Math.floor(e/n)/t)}function oe(t,r,i,a){let o=t.updateRanges;if(o.length===0)n.texSubImage2D(e.TEXTURE_2D,0,0,0,r.width,r.height,i,a,r.data);else{o.sort((e,t)=>e.start-t.start);let s=0;for(let e=1;e<o.length;e++){let t=o[s],n=o[e],i=t.start+t.count,a=ae(n.start,r.width,4),c=ae(t.start,r.width,4);n.start<=i+1&&a===c&&ae(n.start+n.count-1,r.width,4)===a?t.count=Math.max(t.count,n.start+n.count-t.start):(++s,o[s]=n)}o.length=s+1;let c=n.getParameter(e.UNPACK_ROW_LENGTH),l=n.getParameter(e.UNPACK_SKIP_PIXELS),u=n.getParameter(e.UNPACK_SKIP_ROWS);n.pixelStorei(e.UNPACK_ROW_LENGTH,r.width);for(let t=0,s=o.length;t<s;t++){let s=o[t],c=Math.floor(s.start/4),l=Math.ceil(s.count/4),u=c%r.width,d=Math.floor(c/r.width),f=l;n.pixelStorei(e.UNPACK_SKIP_PIXELS,u),n.pixelStorei(e.UNPACK_SKIP_ROWS,d),n.texSubImage2D(e.TEXTURE_2D,0,u,d,f,1,i,a,r.data)}t.clearUpdateRanges(),n.pixelStorei(e.UNPACK_ROW_LENGTH,c),n.pixelStorei(e.UNPACK_SKIP_PIXELS,l),n.pixelStorei(e.UNPACK_SKIP_ROWS,u)}}function R(t,o,s){let c=e.TEXTURE_2D;(o.isDataArrayTexture||o.isCompressedArrayTexture)&&(c=e.TEXTURE_2D_ARRAY),o.isData3DTexture&&(c=e.TEXTURE_3D);let l=L(t,o),u=o.source;n.bindTexture(c,t.__webglTexture,e.TEXTURE0+s);let f=r.get(u);if(u.version!==f.__version||l===!0){if(n.activeTexture(e.TEXTURE0+s),!(typeof ImageBitmap<`u`&&o.image instanceof ImageBitmap)){let t=_o.getPrimaries(_o.workingColorSpace),r=o.colorSpace===``?null:_o.getPrimaries(o.colorSpace),i=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,i)}n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment);let t=v(o.image,!1,i.maxTextureSize);t=he(o,t);let r=a.convert(o.format,o.colorSpace),p=a.convert(o.type),m=S(o.internalFormat,r,p,o.normalized,o.colorSpace,o.isVideoTexture);I(c,o);let h,g=o.mipmaps,_=o.isVideoTexture!==!0,x=f.__version===void 0||l===!0,T=u.dataReady,E=w(o,t);if(o.isDepthTexture)m=C(o.format===pr,o.type),x&&(_?n.texStorage2D(e.TEXTURE_2D,1,m,t.width,t.height):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,null));else if(o.isDataTexture){if(g.length>0){_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data);o.generateMipmaps=!1}else _?(x&&n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height),T&&oe(o,t,r,p)):n.texImage2D(e.TEXTURE_2D,0,m,t.width,t.height,0,r,p,t.data)}else if(o.isCompressedTexture){if(o.isCompressedArrayTexture){_&&x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,g[0].width,g[0].height,t.depth);for(let i=0,a=g.length;i<a;i++)if(h=g[i],o.format!==1023){if(r!==null){if(_){if(T){if(o.layerUpdates.size>0){let t=lg(h.width,h.height,o.format,o.type);for(let a of o.layerUpdates){let o=h.data.subarray(a*t/h.data.BYTES_PER_ELEMENT,(a+1)*t/h.data.BYTES_PER_ELEMENT);n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,a,h.width,h.height,1,r,o)}}else n.compressedTexSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,h.data)}}else n.compressedTexImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,h.data,0,0)}else W(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`)}else _?T&&n.texSubImage3D(e.TEXTURE_2D_ARRAY,i,0,0,0,h.width,h.height,t.depth,r,p,h.data):n.texImage3D(e.TEXTURE_2D_ARRAY,i,m,h.width,h.height,t.depth,0,r,p,h.data);o.layerUpdates.size>0&&o.clearLayerUpdates()}else{_&&x&&n.texStorage2D(e.TEXTURE_2D,E,m,g[0].width,g[0].height);for(let t=0,i=g.length;t<i;t++)h=g[t],o.format===1023?_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,p,h.data):n.texImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,r,p,h.data):r===null?W(`WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()`):_?T&&n.compressedTexSubImage2D(e.TEXTURE_2D,t,0,0,h.width,h.height,r,h.data):n.compressedTexImage2D(e.TEXTURE_2D,t,m,h.width,h.height,0,h.data)}}else if(o.isDataArrayTexture){if(_){if(x&&n.texStorage3D(e.TEXTURE_2D_ARRAY,E,m,t.width,t.height,t.depth),T){if(o.layerUpdates.size>0){let i=lg(t.width,t.height,o.format,o.type);for(let a of o.layerUpdates){let o=t.data.subarray(a*i/t.data.BYTES_PER_ELEMENT,(a+1)*i/t.data.BYTES_PER_ELEMENT);n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,a,t.width,t.height,1,r,p,o)}o.clearLayerUpdates()}else n.texSubImage3D(e.TEXTURE_2D_ARRAY,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)}}else n.texImage3D(e.TEXTURE_2D_ARRAY,0,m,t.width,t.height,t.depth,0,r,p,t.data)}else if(o.isData3DTexture)_?(x&&n.texStorage3D(e.TEXTURE_3D,E,m,t.width,t.height,t.depth),T&&n.texSubImage3D(e.TEXTURE_3D,0,0,0,0,t.width,t.height,t.depth,r,p,t.data)):n.texImage3D(e.TEXTURE_3D,0,m,t.width,t.height,t.depth,0,r,p,t.data);else if(o.isFramebufferTexture){if(x){if(_)n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height);else{let i=t.width,a=t.height;for(let t=0;t<E;t++)n.texImage2D(e.TEXTURE_2D,t,m,i,a,0,r,p,null),i>>=1,a>>=1}}}else if(o.isHTMLTexture){if(`texElementImage2D`in e){let n=e.canvas;if(n.hasAttribute(`layoutsubtree`)||n.setAttribute(`layoutsubtree`,`true`),t.parentNode!==n){n.appendChild(t),d.add(o),n.onpaint=e=>{let t=e.changedElements;for(let e of d)t.includes(e.image)&&(e.needsUpdate=!0)},n.requestPaint();return}if(e.texElementImage2D.length===3)e.texElementImage2D(e.TEXTURE_2D,e.RGBA8,t);else{let n=e.RGBA,r=e.RGBA,i=e.UNSIGNED_BYTE;e.texElementImage2D(e.TEXTURE_2D,0,n,r,i,t)}e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_S,e.CLAMP_TO_EDGE),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_WRAP_T,e.CLAMP_TO_EDGE)}}else if(g.length>0){if(_&&x){let t=ge(g[0]);n.texStorage2D(e.TEXTURE_2D,E,m,t.width,t.height)}for(let t=0,i=g.length;t<i;t++)h=g[t],_?T&&n.texSubImage2D(e.TEXTURE_2D,t,0,0,r,p,h):n.texImage2D(e.TEXTURE_2D,t,m,r,p,h);o.generateMipmaps=!1}else if(_){if(x){let r=ge(t);n.texStorage2D(e.TEXTURE_2D,E,m,r.width,r.height)}T&&n.texSubImage2D(e.TEXTURE_2D,0,0,0,r,p,t)}else n.texImage2D(e.TEXTURE_2D,0,m,r,p,t);y(o)&&o.mipmapsAutoUpdate===!0&&b(c),f.__version=u.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function se(t,o,s){if(o.image.length!==6)return;let c=L(t,o),l=o.source;n.bindTexture(e.TEXTURE_CUBE_MAP,t.__webglTexture,e.TEXTURE0+s);let u=r.get(l);if(l.version!==u.__version||c===!0){n.activeTexture(e.TEXTURE0+s);let t=_o.getPrimaries(_o.workingColorSpace),r=o.colorSpace===``?null:_o.getPrimaries(o.colorSpace),d=o.colorSpace===``||t===r?e.NONE:e.BROWSER_DEFAULT_WEBGL;n.pixelStorei(e.UNPACK_FLIP_Y_WEBGL,o.flipY),n.pixelStorei(e.UNPACK_PREMULTIPLY_ALPHA_WEBGL,o.premultiplyAlpha),n.pixelStorei(e.UNPACK_ALIGNMENT,o.unpackAlignment),n.pixelStorei(e.UNPACK_COLORSPACE_CONVERSION_WEBGL,d);let f=o.isCompressedTexture||o.image[0].isCompressedTexture,p=o.image[0]&&o.image[0].isDataTexture,m=[];for(let e=0;e<6;e++)!f&&!p?m[e]=v(o.image[e],!0,i.maxCubemapSize):m[e]=p?o.image[e].image:o.image[e],m[e]=he(o,m[e]);let h=m[0],g=a.convert(o.format,o.colorSpace),_=a.convert(o.type),x=S(o.internalFormat,g,_,o.normalized,o.colorSpace),T=o.isVideoTexture!==!0,E=u.__version===void 0||c===!0,D=l.dataReady,O=w(o,h),k;if(I(e.TEXTURE_CUBE_MAP,o),o.isDepthTexture){if(x=C(o.format===pr,o.type),E){if(T)n.texStorage2D(e.TEXTURE_CUBE_MAP,1,x,h.width,h.height);else for(let t=0;t<6;t++)n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,h.width,h.height,0,g,_,null)}}else if(f){T&&E&&n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,h.width,h.height);for(let t=0;t<6;t++){k=m[t].mipmaps;for(let r=0;r<k.length;r++){let i=k[r];o.format===1023?T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,g,_,i.data):g===null?W(`WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()`):T?D&&n.compressedTexSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,0,0,i.width,i.height,g,i.data):n.compressedTexImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r,x,i.width,i.height,0,i.data)}}}else{if(k=o.mipmaps,T&&E){k.length>0&&O++;let t=ge(m[0]);n.texStorage2D(e.TEXTURE_CUBE_MAP,O,x,t.width,t.height)}for(let t=0;t<6;t++)if(p){T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,m[t].width,m[t].height,g,_,m[t].data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,m[t].width,m[t].height,0,g,_,m[t].data);for(let r=0;r<k.length;r++){let i=k[r].image[t].image;T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,i.width,i.height,g,_,i.data):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,i.width,i.height,0,g,_,i.data)}}else{T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,0,0,g,_,m[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,0,x,g,_,m[t]);for(let r=0;r<k.length;r++){let i=k[r];T?D&&n.texSubImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,0,0,g,_,i.image[t]):n.texImage2D(e.TEXTURE_CUBE_MAP_POSITIVE_X+t,r+1,x,g,_,i.image[t])}}}y(o)&&o.mipmapsAutoUpdate===!0&&b(e.TEXTURE_CUBE_MAP),u.__version=l.version,o.onUpdate&&o.onUpdate(o)}t.__version=o.version}function ce(t,i,o,c,l,u){let d=a.convert(o.format,o.colorSpace),f=a.convert(o.type),p=S(o.internalFormat,d,f,o.normalized,o.colorSpace),m=r.get(i),h=r.get(o);if(h.__renderTarget=i,!m.__hasExternalTextures){let t=Math.max(1,i.width>>u),r=Math.max(1,i.height>>u);l===e.TEXTURE_3D||l===e.TEXTURE_2D_ARRAY?n.texImage3D(l,u,p,t,r,i.depth,0,d,f,null):n.texImage2D(l,u,p,t,r,0,d,f,null)}n.bindFramebuffer(e.FRAMEBUFFER,t),me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,c,l,h.__webglTexture,0,pe(i)):(l===e.TEXTURE_2D||l>=e.TEXTURE_CUBE_MAP_POSITIVE_X&&l<=e.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&e.framebufferTexture2D(e.FRAMEBUFFER,c,l,h.__webglTexture,u),n.bindFramebuffer(e.FRAMEBUFFER,null)}function le(t,n,r){if(e.bindRenderbuffer(e.RENDERBUFFER,t),n.depthBuffer){let i=n.depthTexture,a=i&&i.isDepthTexture?i.type:null,o=C(n.stencilBuffer,a),c=n.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,pe(n),o,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,pe(n),o,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,o,n.width,n.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,c,e.RENDERBUFFER,t)}else{let t=n.textures;for(let i=0;i<t.length;i++){let o=t[i],c=a.convert(o.format,o.colorSpace),l=a.convert(o.type),u=S(o.internalFormat,c,l,o.normalized,o.colorSpace);me(n)?s.renderbufferStorageMultisampleEXT(e.RENDERBUFFER,pe(n),u,n.width,n.height):r?e.renderbufferStorageMultisample(e.RENDERBUFFER,pe(n),u,n.width,n.height):e.renderbufferStorage(e.RENDERBUFFER,u,n.width,n.height)}}e.bindRenderbuffer(e.RENDERBUFFER,null)}function ue(t,i,a){let o=i.isWebGLCubeRenderTarget===!0;if(n.bindFramebuffer(e.FRAMEBUFFER,t),!(i.depthTexture&&i.depthTexture.isDepthTexture))throw Error(`THREE.WebGLTextures: renderTarget.depthTexture must be an instance of THREE.DepthTexture.`);let c=r.get(i.depthTexture);c.__renderTarget=i;let l=o?i.depthTexture.image[0]:i.depthTexture.image;c.__webglTexture&&l.width===i.width&&l.height===i.height||(l.width=i.width,l.height=i.height,i.depthTexture.needsUpdate=!0),o?te(i.depthTexture,0):ee(i.depthTexture,0);let u=c.__webglTexture,d=pe(i),f=o?e.TEXTURE_CUBE_MAP_POSITIVE_X+a:e.TEXTURE_2D,p=i.depthTexture.format===1027?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;if(i.depthTexture.format===1026)me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else if(i.depthTexture.format===1027)me(i)?s.framebufferTexture2DMultisampleEXT(e.FRAMEBUFFER,p,f,u,0,d):e.framebufferTexture2D(e.FRAMEBUFFER,p,f,u,0);else throw Error(`THREE.WebGLTextures: Unknown depthTexture format.`)}function de(t){let i=r.get(t),a=t.isWebGLCubeRenderTarget===!0;if(i.__boundDepthTexture!==t.depthTexture){let e=t.depthTexture;if(i.__depthDisposeCallback&&i.__depthDisposeCallback(),e){let t=()=>{delete i.__boundDepthTexture,delete i.__depthDisposeCallback,e.removeEventListener(`dispose`,t)};e.addEventListener(`dispose`,t),i.__depthDisposeCallback=t}i.__boundDepthTexture=e}if(t.depthTexture&&!i.__autoAllocateDepthBuffer){if(a)for(let e=0;e<6;e++)ue(i.__webglFramebuffer[e],t,e);else t.texture.mipmaps.length>0?ue(i.__webglFramebuffer[0],t,0):ue(i.__webglFramebuffer,t,0)}else if(a){i.__webglDepthbuffer=[];for(let r=0;r<6;r++)if(n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[r]),i.__webglDepthbuffer[r]===void 0)i.__webglDepthbuffer[r]=e.createRenderbuffer(),le(i.__webglDepthbuffer[r],t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,a=i.__webglDepthbuffer[r];e.bindRenderbuffer(e.RENDERBUFFER,a),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,a)}}else if(t.texture.mipmaps.length>0?n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer[0]):n.bindFramebuffer(e.FRAMEBUFFER,i.__webglFramebuffer),i.__webglDepthbuffer===void 0)i.__webglDepthbuffer=e.createRenderbuffer(),le(i.__webglDepthbuffer,t,!1);else{let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,r=i.__webglDepthbuffer;e.bindRenderbuffer(e.RENDERBUFFER,r),e.framebufferRenderbuffer(e.FRAMEBUFFER,n,e.RENDERBUFFER,r)}n.bindFramebuffer(e.FRAMEBUFFER,null)}let fe=[];function pe(e){return Math.min(i.maxSamples,e.samples)}function me(e){let n=r.get(e);return e.samples>0&&t.has(`WEBGL_multisampled_render_to_texture`)===!0&&n.__useRenderToTexture!==!1}function he(e,t){let n=e.colorSpace,r=e.format,i=e.type;return e.isCompressedTexture===!0||e.isVideoTexture===!0||n!==`srgb-linear`&&n!==``&&(_o.getTransfer(n)===`srgb`?(r!==1023||i!==1009)&&W(`WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType.`):G(`WebGLTextures: Unsupported texture color space:`,n)),t}function ge(e){return typeof HTMLImageElement<`u`&&e instanceof HTMLImageElement?(l.width=e.naturalWidth||e.width,l.height=e.naturalHeight||e.height):typeof VideoFrame<`u`&&e instanceof VideoFrame?(l.width=e.displayWidth,l.height=e.displayHeight):(l.width=e.width,l.height=e.height),l}this.allocateTextureUnit=function(){let e=P;return e>=i.maxTextures&&W(`WebGLTextures: Trying to use `+(e+1)+` texture units while this GPU supports only `+i.maxTextures),P+=1,e},this.resetTextureUnits=function(){P=0},this.getTextureUnits=function(){return P},this.setTextureUnits=function(e){P=e},this.setTexture2D=ee,this.setTexture2DArray=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?R(a,t,i):(t.isExternalTexture&&(a.__webglTexture=t.sourceTexture?t.sourceTexture:null),n.bindTexture(e.TEXTURE_2D_ARRAY,a.__webglTexture,e.TEXTURE0+i))},this.setTexture3D=function(t,i){let a=r.get(t);t.isRenderTargetTexture===!1&&t.version>0&&a.__version!==t.version?R(a,t,i):n.bindTexture(e.TEXTURE_3D,a.__webglTexture,e.TEXTURE0+i)},this.setTextureCube=te,this.rebindTextures=function(t,n,i){let a=r.get(t);n!==void 0&&ce(a.__webglFramebuffer,t,t.texture,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,0),i!==void 0&&de(t)},this.setupRenderTarget=function(t){let i=t.texture,s=r.get(t),c=r.get(i);t.addEventListener(`dispose`,O),T(t);let l=t.textures,u=t.isWebGLCubeRenderTarget===!0,d=l.length>1;if(d||(c.__webglTexture===void 0&&(c.__webglTexture=e.createTexture()),c.__version=i.version,o.memory.textures++),u){s.__webglFramebuffer=[];for(let t=0;t<6;t++)if(i.mipmaps.length>0){s.__webglFramebuffer[t]=[];for(let n=0;n<i.mipmaps.length;n++)s.__webglFramebuffer[t][n]=e.createFramebuffer()}else s.__webglFramebuffer[t]=e.createFramebuffer()}else{if(i.mipmaps.length>0){s.__webglFramebuffer=[];for(let t=0;t<i.mipmaps.length;t++)s.__webglFramebuffer[t]=e.createFramebuffer()}else s.__webglFramebuffer=e.createFramebuffer();if(d)for(let t=0,n=l.length;t<n;t++){let n=r.get(l[t]);n.__webglTexture===void 0&&(n.__webglTexture=e.createTexture(),o.memory.textures++)}if(t.samples>0&&me(t)===!1){s.__webglMultisampledFramebuffer=e.createFramebuffer(),s.__webglColorRenderbuffer=[],n.bindFramebuffer(e.FRAMEBUFFER,s.__webglMultisampledFramebuffer);for(let n=0;n<l.length;n++){let r=l[n];s.__webglColorRenderbuffer[n]=e.createRenderbuffer(),e.bindRenderbuffer(e.RENDERBUFFER,s.__webglColorRenderbuffer[n]);let i=a.convert(r.format,r.colorSpace),o=a.convert(r.type),c=S(r.internalFormat,i,o,r.normalized,r.colorSpace,t.isXRRenderTarget===!0),u=pe(t);e.renderbufferStorageMultisample(e.RENDERBUFFER,u,c,t.width,t.height),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+n,e.RENDERBUFFER,s.__webglColorRenderbuffer[n])}e.bindRenderbuffer(e.RENDERBUFFER,null),t.depthBuffer&&(s.__webglDepthRenderbuffer=e.createRenderbuffer(),le(s.__webglDepthRenderbuffer,t,!0)),n.bindFramebuffer(e.FRAMEBUFFER,null)}}if(u){n.bindTexture(e.TEXTURE_CUBE_MAP,c.__webglTexture),I(e.TEXTURE_CUBE_MAP,i);for(let n=0;n<6;n++)if(i.mipmaps.length>0)for(let r=0;r<i.mipmaps.length;r++)ce(s.__webglFramebuffer[n][r],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,r);else ce(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,e.TEXTURE_CUBE_MAP_POSITIVE_X+n,0);y(i)?b(e.TEXTURE_CUBE_MAP):i.mipmaps.length>0&&e.texParameteri(e.TEXTURE_CUBE_MAP,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}else if(d){for(let i=0,a=l.length;i<a;i++){let a=l[i],o=r.get(a),c=e.TEXTURE_2D;(t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(c=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(c,o.__webglTexture),I(c,a),ce(s.__webglFramebuffer,t,a,e.COLOR_ATTACHMENT0+i,c,0),y(a)&&b(c)}n.unbindTexture()}else{let r=e.TEXTURE_2D;if((t.isWebGL3DRenderTarget||t.isWebGLArrayRenderTarget)&&(r=t.isWebGL3DRenderTarget?e.TEXTURE_3D:e.TEXTURE_2D_ARRAY),n.bindTexture(r,c.__webglTexture),I(r,i),i.mipmaps.length>0)for(let n=0;n<i.mipmaps.length;n++)ce(s.__webglFramebuffer[n],t,i,e.COLOR_ATTACHMENT0,r,n);else ce(s.__webglFramebuffer,t,i,e.COLOR_ATTACHMENT0,r,0);y(i)?b(r):i.mipmaps.length>0&&e.texParameteri(r,e.TEXTURE_MAX_LEVEL,i.mipmaps.length-1),n.unbindTexture()}t.depthBuffer&&de(t)},this.updateRenderTargetMipmap=function(e){let t=e.textures;for(let i=0,a=t.length;i<a;i++){let a=t[i];if(y(a)&&a.mipmapsAutoUpdate===!0){let t=x(e),i=r.get(a).__webglTexture;n.bindTexture(t,i),b(t),n.unbindTexture()}}},this.updateMultisampleRenderTarget=function(t){if(t.samples>0){if(me(t)===!1){let i=t.textures,a=t.width,o=t.height,s=e.COLOR_BUFFER_BIT,l=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT,u=r.get(t),d=i.length>1;if(d)for(let t=0;t<i.length;t++)n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,null),n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,null,0);n.bindFramebuffer(e.READ_FRAMEBUFFER,u.__webglMultisampledFramebuffer),t.texture.mipmaps.length>0?n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer[0]):n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglFramebuffer);for(let n=0;n<i.length;n++){if(t.resolveDepthBuffer&&(t.depthBuffer&&(s|=e.DEPTH_BUFFER_BIT),t.stencilBuffer&&t.resolveStencilBuffer&&(s|=e.STENCIL_BUFFER_BIT)),d){e.framebufferRenderbuffer(e.READ_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.RENDERBUFFER,u.__webglColorRenderbuffer[n]);let t=r.get(i[n]).__webglTexture;e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0,e.TEXTURE_2D,t,0)}e.blitFramebuffer(0,0,a,o,0,0,a,o,s,e.NEAREST),c===!0&&(fe.length=0,fe.push(e.COLOR_ATTACHMENT0+n),t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&fe.push(l),e.invalidateFramebuffer(e.READ_FRAMEBUFFER,fe))}if(n.bindFramebuffer(e.READ_FRAMEBUFFER,null),n.bindFramebuffer(e.DRAW_FRAMEBUFFER,null),d)for(let t=0;t<i.length;t++){n.bindFramebuffer(e.FRAMEBUFFER,u.__webglMultisampledFramebuffer),e.framebufferRenderbuffer(e.FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.RENDERBUFFER,u.__webglColorRenderbuffer[t]);let a=r.get(i[t]).__webglTexture;n.bindFramebuffer(e.FRAMEBUFFER,u.__webglFramebuffer),e.framebufferTexture2D(e.DRAW_FRAMEBUFFER,e.COLOR_ATTACHMENT0+t,e.TEXTURE_2D,a,0)}n.bindFramebuffer(e.DRAW_FRAMEBUFFER,u.__webglMultisampledFramebuffer)}else if(t.depthBuffer&&t.storeMultisampledDepthBuffer===!1&&c){let n=t.stencilBuffer?e.DEPTH_STENCIL_ATTACHMENT:e.DEPTH_ATTACHMENT;e.invalidateFramebuffer(e.DRAW_FRAMEBUFFER,[n])}}},this.setupDepthRenderbuffer=de,this.setupFrameBufferTexture=ce,this.useMultisampledRTT=me,this.dispose=function(){for(let e of m){let t=e.deref();t!==void 0&&(t.isRenderTarget===!0?A(t):k(t))}m.clear(),d.clear()}}function t2(e,t){return{convert:function(n,r=``){let i,a=_o.getTransfer(r);if(n===1009)return e.UNSIGNED_BYTE;if(n===1017)return e.UNSIGNED_SHORT_4_4_4_4;if(n===1018)return e.UNSIGNED_SHORT_5_5_5_1;if(n===35902)return e.UNSIGNED_INT_5_9_9_9_REV;if(n===35899)return e.UNSIGNED_INT_10F_11F_11F_REV;if(n===1010)return e.BYTE;if(n===1011)return e.SHORT;if(n===1012)return e.UNSIGNED_SHORT;if(n===1013)return e.INT;if(n===1014)return e.UNSIGNED_INT;if(n===1015)return e.FLOAT;if(n===1016)return e.HALF_FLOAT;if(n===1021)return e.ALPHA;if(n===1022)return e.RGB;if(n===1023)return e.RGBA;if(n===1026)return e.DEPTH_COMPONENT;if(n===1027)return e.DEPTH_STENCIL;if(n===1028)return e.RED;if(n===1029)return e.RED_INTEGER;if(n===1030)return e.RG;if(n===1031)return e.RG_INTEGER;if(n===1033)return e.RGBA_INTEGER;if(n===33776||n===33777||n===33778||n===33779){if(a===`srgb`){if((i=t.get(`WEBGL_compressed_texture_s3tc_srgb`))!==null){if(n===33776)return i.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null}else if((i=t.get(`WEBGL_compressed_texture_s3tc`))!==null){if(n===33776)return i.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===33777)return i.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===33778)return i.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===33779)return i.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null}if(n===35840||n===35841||n===35842||n===35843){if((i=t.get(`WEBGL_compressed_texture_pvrtc`))!==null){if(n===35840)return i.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===35841)return i.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===35842)return i.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===35843)return i.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null}if(n===36196||n===37492||n===37496||n===37488||n===37489||n===37490||n===37491){if((i=t.get(`WEBGL_compressed_texture_etc`))!==null){if(n===36196||n===37492)return a===`srgb`?i.COMPRESSED_SRGB8_ETC2:i.COMPRESSED_RGB8_ETC2;if(n===37496)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:i.COMPRESSED_RGBA8_ETC2_EAC;if(n===37488)return i.COMPRESSED_R11_EAC;if(n===37489)return i.COMPRESSED_SIGNED_R11_EAC;if(n===37490)return i.COMPRESSED_RG11_EAC;if(n===37491)return i.COMPRESSED_SIGNED_RG11_EAC}else return null}if(n===37808||n===37809||n===37810||n===37811||n===37812||n===37813||n===37814||n===37815||n===37816||n===37817||n===37818||n===37819||n===37820||n===37821){if((i=t.get(`WEBGL_compressed_texture_astc`))!==null){if(n===37808)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:i.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===37809)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:i.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===37810)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:i.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===37811)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:i.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===37812)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:i.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===37813)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:i.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===37814)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:i.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===37815)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:i.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===37816)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:i.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===37817)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:i.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===37818)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:i.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===37819)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:i.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===37820)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:i.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===37821)return a===`srgb`?i.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:i.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null}if(n===36492||n===36494||n===36495){if((i=t.get(`EXT_texture_compression_bptc`))!==null){if(n===36492)return a===`srgb`?i.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:i.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===36494)return i.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===36495)return i.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null}if(n===36283||n===36284||n===36285||n===36286){if((i=t.get(`EXT_texture_compression_rgtc`))!==null){if(n===36283)return i.COMPRESSED_RED_RGTC1_EXT;if(n===36284)return i.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===36285)return i.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===36286)return i.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null}return n===1020?e.UNSIGNED_INT_24_8:e[n]===void 0?null:e[n]}}}var n2=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,r2=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,i2=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){let n=new uf(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){let t=e.cameras[0].viewport,n=new yp({vertexShader:n2,fragmentShader:r2,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new od(new cp(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},a2=class extends Ea{constructor(e,t){super();let n=this,r=null,i=1,a=null,o=`local-floor`,s=1,c=null,l=null,u=null,d=null,f=null,p=null,m=typeof XRWebGLBinding<`u`,h=new i2,g={},_=t.getContextAttributes(),v=null,y=null,b=[],x=[],S=new q,C=null,w=null,T=new uh;T.viewport=new ts;let E=new uh;E.viewport=new ts;let D=[T,E],O=new vh,k=null,A=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(e){let t=b[e];return t===void 0&&(t=new cc,b[e]=t),t.getTargetRaySpace()},this.getControllerGrip=function(e){let t=b[e];return t===void 0&&(t=new cc,b[e]=t),t.getGripSpace()},this.getHand=function(e){let t=b[e];return t===void 0&&(t=new cc,b[e]=t),t.getHandSpace()};function j(e){let t=x.indexOf(e.inputSource);if(t===-1)return;let n=b[t];n!==void 0&&(n.update(e.inputSource,e.frame,c||a),n.dispatchEvent({type:e.type,data:e.inputSource}))}function M(){r.removeEventListener(`select`,j),r.removeEventListener(`selectstart`,j),r.removeEventListener(`selectend`,j),r.removeEventListener(`squeeze`,j),r.removeEventListener(`squeezestart`,j),r.removeEventListener(`squeezeend`,j),r.removeEventListener(`end`,M),r.removeEventListener(`inputsourceschange`,N);for(let e=0;e<b.length;e++){let t=x[e];t!==null&&(x[e]=null,b[e].disconnect(t))}k=null,A=null,h.reset();for(let e in g)delete g[e];if(e.setRenderTarget(v),f=null,d=null,u=null,r=null,y=null,te.stop(),n.isPresenting=!1,e.setPixelRatio(C),e.setSize(S.width,S.height,!1),w!==null){let e=w.camera;e.fov=w.fov,e.zoom=w.zoom,e.updateProjectionMatrix(),w=null}n.dispatchEvent({type:`sessionend`})}this.setFramebufferScaleFactor=function(e){i=e,n.isPresenting===!0&&W(`WebXRManager: Cannot change framebuffer scale while presenting.`)},this.setReferenceSpaceType=function(e){o=e,n.isPresenting===!0&&W(`WebXRManager: Cannot change reference space type while presenting.`)},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function(e){c=e},this.getBaseLayer=function(){return d===null?f:d},this.getBinding=function(){return u===null&&m&&(u=new XRWebGLBinding(r,t)),u},this.getFrame=function(){return p},this.getSession=function(){return r},this.setSession=async function(l){if((r=l)!==null){if(v=e.getRenderTarget(),r.addEventListener(`select`,j),r.addEventListener(`selectstart`,j),r.addEventListener(`selectend`,j),r.addEventListener(`squeeze`,j),r.addEventListener(`squeezestart`,j),r.addEventListener(`squeezeend`,j),r.addEventListener(`end`,M),r.addEventListener(`inputsourceschange`,N),_.xrCompatible!==!0&&await t.makeXRCompatible(),C=e.getPixelRatio(),e.getSize(S),m&&`createProjectionLayer`in XRWebGLBinding.prototype){let n=null,a=null,o=null;_.depth&&(o=_.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,n=_.stencil?pr:fr,a=_.stencil?or:tr);let s={colorFormat:t.RGBA8,depthFormat:o,scaleFactor:i};u=this.getBinding(),d=u.createProjectionLayer(s),r.updateRenderState({layers:[d]}),e.setPixelRatio(1),e.setSize(d.textureWidth,d.textureHeight,!1),y=new rs(d.textureWidth,d.textureHeight,{format:dr,type:Cn,depthTexture:new cf(d.textureWidth,d.textureHeight,a,void 0,void 0,void 0,void 0,void 0,void 0,n),stencilBuffer:_.stencil,colorSpace:e.outputColorSpace,samples:_.antialias?4:0,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1,storeMultisampledDepthBuffer:d.ignoreDepthValues===!1,storeMultisampledStencilBuffer:d.ignoreDepthValues===!1})}else{let n={antialias:_.antialias,alpha:!0,depth:_.depth,stencil:_.stencil,framebufferScaleFactor:i};f=new XRWebGLLayer(r,t,n),r.updateRenderState({baseLayer:f}),e.setPixelRatio(1),e.setSize(f.framebufferWidth,f.framebufferHeight,!1),y=new rs(f.framebufferWidth,f.framebufferHeight,{format:dr,type:Cn,colorSpace:e.outputColorSpace,stencilBuffer:_.stencil,resolveDepthBuffer:f.ignoreDepthValues===!1,resolveStencilBuffer:f.ignoreDepthValues===!1,storeMultisampledDepthBuffer:f.ignoreDepthValues===!1,storeMultisampledStencilBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(s),c=null,a=await r.requestReferenceSpace(o),te.setContext(r),te.start(),n.isPresenting=!0,n.dispatchEvent({type:`sessionstart`})}},this.getEnvironmentBlendMode=function(){if(r!==null)return r.environmentBlendMode},this.getDepthTexture=function(){return h.getDepthTexture()};function N(e){for(let t=0;t<e.removed.length;t++){let n=e.removed[t],r=x.indexOf(n);r>=0&&(x[r]=null,b[r].disconnect(n))}for(let t=0;t<e.added.length;t++){let n=e.added[t],r=x.indexOf(n);if(r===-1){for(let e=0;e<b.length;e++)if(e>=x.length){x.push(n),r=e;break}else if(x[e]===null){x[e]=n,r=e;break}if(r===-1)break}let i=b[r];i&&i.connect(n)}}function P(e,t){t===null?e.matrixWorld.copy(e.matrix):e.matrixWorld.multiplyMatrices(t.matrixWorld,e.matrix),e.matrixWorldInverse.copy(e.matrixWorld).invert()}this.updateCamera=function(e){if(r===null)return;let t=e.near,n=e.far;h.texture!==null&&(h.depthNear>0&&(t=h.depthNear),h.depthFar>0&&(n=h.depthFar)),O.near=E.near=T.near=t,O.far=E.far=T.far=n,(k!==O.near||A!==O.far)&&(r.updateRenderState({depthNear:O.near,depthFar:O.far}),k=O.near,A=O.far),O.layers.mask=e.layers.mask|6,T.layers.mask=O.layers.mask&-5,E.layers.mask=O.layers.mask&-3;let i=e.parent,a=O.cameras;P(O,i);for(let e=0;e<a.length;e++)P(a[e],i);O.projectionMatrix.copy(T.projectionMatrix),O.projectionMatrixInverse.copy(T.projectionMatrixInverse),w===null&&e.isPerspectiveCamera&&(w={camera:e,fov:e.fov,zoom:e.zoom}),F(e,O,i)};function F(e,t,n){n===null?e.matrix.copy(t.matrixWorld):(e.matrix.copy(n.matrixWorld),e.matrix.invert(),e.matrix.multiply(t.matrixWorld)),e.matrix.decompose(e.position,e.quaternion,e.scale),e.updateMatrixWorld(!0),e.projectionMatrix.copy(t.projectionMatrix),e.projectionMatrixInverse.copy(t.projectionMatrixInverse),e.isPerspectiveCamera&&(e.fov=no*2*Math.atan(1/e.projectionMatrix.elements[5]),e.zoom=1)}this.getCamera=function(){return O},this.getFoveation=function(){if(d!==null||f!==null)return s},this.setFoveation=function(e){s=e,d!==null&&(d.fixedFoveation=e),f!==null&&f.fixedFoveation!==void 0&&(f.fixedFoveation=e)},this.hasDepthSensing=function(){return h.texture!==null},this.getDepthSensingMesh=function(){return h.getMesh(O)},this.getCameraTexture=function(e){return g[e]};let ee=null,te=new dg;te.setAnimationLoop(function(t,i){if(l=i.getViewerPose(c||a),p=i,l!==null){let t=l.views;f!==null&&(e.setRenderTargetFramebuffer(y,f.framebuffer),e.setRenderTarget(y));let i=!1;t.length!==O.cameras.length&&(O.cameras.length=0,i=!0);for(let n=0;n<t.length;n++){let r=t[n],a=null;if(f!==null)a=f.getViewport(r);else{let t=u.getViewSubImage(d,r);a=t.viewport,n===0&&(e.setRenderTargetTextures(y,t.colorTexture,t.depthStencilTexture),e.setRenderTarget(y))}let o=D[n];o===void 0&&(o=new uh,o.layers.enable(n),o.viewport=new ts,D[n]=o),o.matrix.fromArray(r.transform.matrix),o.matrix.decompose(o.position,o.quaternion,o.scale),o.projectionMatrix.fromArray(r.projectionMatrix),o.projectionMatrixInverse.copy(o.projectionMatrix).invert(),o.viewport.set(a.x,a.y,a.width,a.height),n===0&&(O.matrix.copy(o.matrix),O.matrix.decompose(O.position,O.quaternion,O.scale)),i===!0&&O.cameras.push(o)}let a=r.enabledFeatures;if(a&&a.includes(`depth-sensing`)&&r.depthUsage==`gpu-optimized`&&m){u=n.getBinding();let e=u.getDepthInformation(t[0]);e&&e.isValid&&e.texture&&h.init(e,r.renderState)}if(a&&a.includes(`camera-access`)&&m){e.state.unbindTexture(),u=n.getBinding();for(let e=0;e<t.length;e++){let n=t[e].camera;if(n){let e=g[n];e||(e=new uf,g[n]=e);let t=u.getCameraImage(n);e.sourceTexture=t}}}}for(let e=0;e<b.length;e++){let t=x[e],n=b[e];t!==null&&n!==void 0&&n.update(t,i,c||a)}ee&&ee(t,i),i.detectedPlanes&&n.dispatchEvent({type:`planesdetected`,data:i}),p=null}),this.setAnimationLoop=function(e){ee=e},this.dispose=function(){}}},o2=new X,s2=new Y;s2.set(-1,0,0,0,1,0,0,0,1);function c2(e,t){function n(e,t){e.matrixAutoUpdate===!0&&e.updateMatrix(),t.value.copy(e.matrix)}function r(e,r){e.opacity.value=r.opacity,r.color&&e.diffuse.value.copy(r.color),r.emissive&&e.emissive.value.copy(r.emissive).multiplyScalar(r.emissiveIntensity),r.map&&(e.map.value=r.map,n(r.map,e.mapTransform)),r.alphaMap&&(e.alphaMap.value=r.alphaMap,n(r.alphaMap,e.alphaMapTransform)),r.bumpMap&&(e.bumpMap.value=r.bumpMap,n(r.bumpMap,e.bumpMapTransform),e.bumpScale.value=r.bumpScale,r.side===1&&(e.bumpScale.value*=-1)),r.normalMap&&(e.normalMap.value=r.normalMap,n(r.normalMap,e.normalMapTransform),e.normalScale.value.copy(r.normalScale),r.side===1&&e.normalScale.value.negate()),r.displacementMap&&(e.displacementMap.value=r.displacementMap,n(r.displacementMap,e.displacementMapTransform),e.displacementScale.value=r.displacementScale,e.displacementBias.value=r.displacementBias),r.emissiveMap&&(e.emissiveMap.value=r.emissiveMap,n(r.emissiveMap,e.emissiveMapTransform)),r.specularMap&&(e.specularMap.value=r.specularMap,n(r.specularMap,e.specularMapTransform)),r.alphaTest>0&&(e.alphaTest.value=r.alphaTest);let i=t.get(r),a=i.envMap,o=i.envMapRotation;a&&(e.envMap.value=a,e.envMapRotation.value.setFromMatrix4(o2.makeRotationFromEuler(o)).transpose(),a.isCubeTexture&&a.isRenderTargetTexture===!1&&e.envMapRotation.value.premultiply(s2),e.reflectivity.value=r.reflectivity,e.ior.value=r.ior,e.refractionRatio.value=r.refractionRatio),r.lightMap&&(e.lightMap.value=r.lightMap,e.lightMapIntensity.value=r.lightMapIntensity,n(r.lightMap,e.lightMapTransform)),r.aoMap&&(e.aoMap.value=r.aoMap,e.aoMapIntensity.value=r.aoMapIntensity,n(r.aoMap,e.aoMapTransform))}function i(e,t,r,i){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.size.value=t.size*r,e.scale.value=i*.5,t.map&&(e.map.value=t.map,n(t.map,e.uvTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function a(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,e.rotation.value=t.rotation,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform)),t.alphaMap&&(e.alphaMap.value=t.alphaMap,n(t.alphaMap,e.alphaMapTransform)),t.alphaTest>0&&(e.alphaTest.value=t.alphaTest)}function o(e,t){e.metalness.value=t.metalness,t.metalnessMap&&(e.metalnessMap.value=t.metalnessMap,n(t.metalnessMap,e.metalnessMapTransform)),e.roughness.value=t.roughness,t.roughnessMap&&(e.roughnessMap.value=t.roughnessMap,n(t.roughnessMap,e.roughnessMapTransform)),t.envMap&&(e.envMapIntensity.value=t.envMapIntensity)}function s(e,t,r){e.ior.value=t.ior,t.diffuseRoughness>0&&(e.diffuseRoughness.value=t.diffuseRoughness,t.diffuseRoughnessMap&&(e.diffuseRoughnessMap.value=t.diffuseRoughnessMap,n(t.diffuseRoughnessMap,e.diffuseRoughnessMapTransform))),t.sheen>0&&(e.sheenColor.value.copy(t.sheenColor).multiplyScalar(t.sheen),e.sheenRoughness.value=t.sheenRoughness,t.sheenColorMap&&(e.sheenColorMap.value=t.sheenColorMap,n(t.sheenColorMap,e.sheenColorMapTransform)),t.sheenRoughnessMap&&(e.sheenRoughnessMap.value=t.sheenRoughnessMap,n(t.sheenRoughnessMap,e.sheenRoughnessMapTransform))),t.clearcoat>0&&(e.clearcoat.value=t.clearcoat,e.clearcoatRoughness.value=t.clearcoatRoughness,t.clearcoatMap&&(e.clearcoatMap.value=t.clearcoatMap,n(t.clearcoatMap,e.clearcoatMapTransform)),t.clearcoatRoughnessMap&&(e.clearcoatRoughnessMap.value=t.clearcoatRoughnessMap,n(t.clearcoatRoughnessMap,e.clearcoatRoughnessMapTransform)),t.clearcoatNormalMap&&(e.clearcoatNormalMap.value=t.clearcoatNormalMap,n(t.clearcoatNormalMap,e.clearcoatNormalMapTransform),e.clearcoatNormalScale.value.copy(t.clearcoatNormalScale),t.side===1&&e.clearcoatNormalScale.value.negate())),t.dispersion>0&&(e.dispersion.value=t.dispersion),t.retroreflectivity>0&&(e.retroreflectivity.value=t.retroreflectivity),t.iridescence>0&&(e.iridescence.value=t.iridescence,e.iridescenceIOR.value=t.iridescenceIOR,e.iridescenceThicknessMinimum.value=t.iridescenceThicknessMinimum,e.iridescenceThicknessMaximum.value=t.iridescenceThicknessMaximum,t.iridescenceMap&&(e.iridescenceMap.value=t.iridescenceMap,n(t.iridescenceMap,e.iridescenceMapTransform)),t.iridescenceThicknessMap&&(e.iridescenceThicknessMap.value=t.iridescenceThicknessMap,n(t.iridescenceThicknessMap,e.iridescenceThicknessMapTransform))),t.transmission>0&&(e.transmission.value=t.transmission,e.transmissionSamplerMap.value=r.texture,e.transmissionSamplerSize.value.set(r.width,r.height),t.transmissionMap&&(e.transmissionMap.value=t.transmissionMap,n(t.transmissionMap,e.transmissionMapTransform)),e.thickness.value=t.thickness,t.thicknessMap&&(e.thicknessMap.value=t.thicknessMap,n(t.thicknessMap,e.thicknessMapTransform)),e.attenuationDistance.value=t.attenuationDistance,e.attenuationColor.value.copy(t.attenuationColor)),t.anisotropy>0&&(e.anisotropyVector.value.set(t.anisotropy*Math.cos(t.anisotropyRotation),t.anisotropy*Math.sin(t.anisotropyRotation)),t.anisotropyMap&&(e.anisotropyMap.value=t.anisotropyMap,n(t.anisotropyMap,e.anisotropyMapTransform))),e.specularIntensity.value=t.specularIntensity,e.specularColor.value.copy(t.specularColor),t.specularColorMap&&(e.specularColorMap.value=t.specularColorMap,n(t.specularColorMap,e.specularColorMapTransform)),t.specularIntensityMap&&(e.specularIntensityMap.value=t.specularIntensityMap,n(t.specularIntensityMap,e.specularIntensityMapTransform))}return{refreshFogUniforms:function(t,n){n.color.getRGB(t.fogColor.value,hp(e)),n.isFog?(t.fogNear.value=n.near,t.fogFar.value=n.far):n.isFogExp2&&(t.fogDensity.value=n.density)},refreshMaterialUniforms:function(e,c,l,u,d){c.isNodeMaterial?c.uniformsNeedUpdate=!1:c.isMeshBasicMaterial?r(e,c):c.isMeshLambertMaterial?(r(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshToonMaterial?(r(e,c),function(e,t){t.gradientMap&&(e.gradientMap.value=t.gradientMap)}(e,c)):c.isMeshPhongMaterial?(r(e,c),function(e,t){e.specular.value.copy(t.specular),e.shininess.value=Math.max(t.shininess,1e-4)}(e,c),c.envMap&&(e.envMapIntensity.value=c.envMapIntensity)):c.isMeshStandardMaterial?(r(e,c),o(e,c),c.isMeshPhysicalMaterial&&s(e,c,d)):c.isMeshMatcapMaterial?(r(e,c),function(e,t){t.matcap&&(e.matcap.value=t.matcap)}(e,c)):c.isMeshDepthMaterial?r(e,c):c.isMeshDistanceMaterial?(r(e,c),function(e,n){let r=t.get(n).light;e.referencePosition.value.setFromMatrixPosition(r.matrixWorld),e.nearDistance.value=r.shadow.camera.near,e.farDistance.value=r.shadow.camera.far}(e,c)):c.isMeshNormalMaterial?r(e,c):c.isLineBasicMaterial?(function(e,t){e.diffuse.value.copy(t.color),e.opacity.value=t.opacity,t.map&&(e.map.value=t.map,n(t.map,e.mapTransform))}(e,c),c.isLineDashedMaterial&&function(e,t){e.dashSize.value=t.dashSize,e.totalSize.value=t.dashSize+t.gapSize,e.scale.value=t.scale}(e,c)):c.isPointsMaterial?i(e,c,l,u):c.isSpriteMaterial?a(e,c):c.isShadowMaterial?(e.color.value.copy(c.color),e.opacity.value=c.opacity):c.isShaderMaterial&&(c.uniformsNeedUpdate=!1)}}}function l2(e,t,n,r){let i={},a={};function o(t){let n=i[t.id],r=t.uniforms,a=t.__cache;e.bindBuffer(e.UNIFORM_BUFFER,n);for(let e=0,t=r.length;e<t;e++){let t=r[e];if(Array.isArray(t))for(let n=0,r=t.length;n<r;n++)s(t[n],e,n,a);else s(t,e,0,a)}e.bindBuffer(e.UNIFORM_BUFFER,null)}function s(t,n,r,i){if(l(t,n,r,i)===!0){let n=t.__offset,r=t.value;if(Array.isArray(r)){let e=0;for(let n=0;n<r.length;n++){let i=r[n],a=f(i,!0);c(i,t.__data,e),e+=a.storage/Float32Array.BYTES_PER_ELEMENT}}else c(r,t.__data,0);e.bufferSubData(e.UNIFORM_BUFFER,n,t.__data)}}function c(e,t,n){typeof e==`number`||typeof e==`boolean`?t[n]=e:e.isMatrix3?(t[n]=e.elements[0],t[n+1]=e.elements[1],t[n+2]=e.elements[2],t[n+3]=0,t[n+4]=e.elements[3],t[n+5]=e.elements[4],t[n+6]=e.elements[5],t[n+7]=0,t[n+8]=e.elements[6],t[n+9]=e.elements[7],t[n+10]=e.elements[8],t[n+11]=0):ArrayBuffer.isView(e)?t.set(e.subarray(0,t.length-n),n):e.toArray(t,n)}function l(e,t,n,r){let i=e.value,a=t+`_`+n;if(Array.isArray(i)){r[a]===void 0&&(r[a]=[]);let e=r[a],t=!1;for(let n=0;n<i.length;n++)u(i[n],e,n)===!0&&(t=!0);return t}return u(i,r,a)}function u(e,t,n){if(t[n]===void 0)return t[n]=typeof e==`number`||typeof e==`boolean`?e:ArrayBuffer.isView(e)?e.slice():e.clone(),!0;{let r=t[n];if(typeof e==`number`||typeof e==`boolean`){if(r!==e)return t[n]=e,!0}else if(ArrayBuffer.isView(e))return!0;else if(r.equals(e)===!1)return r.copy(e),!0}return!1}function d(e){let t=e.uniforms,n=0;for(let e=0,r=t.length;e<r;e++){let r=Array.isArray(t[e])?t[e]:[t[e]];for(let i=0,a=r.length;i<a;i++){let a=r[i],o=Array.isArray(a.value)?a.value:[a.value],s=Array.isArray(t[e])||Array.isArray(a.value),c=n;for(let e=0,t=o.length;e<t;e++){let t=f(o[e],s),r=n%16,i=r%t.boundary,a=r+i;n+=i,a!==0&&16-a<t.storage&&(n+=16-a),e===0&&(c=n),n+=t.storage}a.__data=new(a.type===`int`?Int32Array:a.type===`uint`?Uint32Array:Float32Array)((n-c)/Float32Array.BYTES_PER_ELEMENT),a.__offset=c}}let r=n%16;return r>0&&(n+=16-r),e.__size=n,e.__cache={},this}function f(e,t){let n={boundary:0,storage:0};return typeof e==`number`||typeof e==`boolean`?(n.boundary=4,n.storage=4):e.isVector2?(n.boundary=8,n.storage=8):e.isVector3||e.isColor?(n.boundary=16,n.storage=12):e.isVector4?(n.boundary=16,n.storage=16):e.isMatrix3?(n.boundary=16,n.storage=48):e.isMatrix4?(n.boundary=16,n.storage=64):e.isTexture?W(`WebGLRenderer: Texture samplers can not be part of an uniforms group.`):ArrayBuffer.isView(e)?(n.boundary=16,n.storage=e.byteLength):W(`WebGLRenderer: Unsupported uniform value type.`,e),t===!0&&(n.boundary=16,n.storage=Math.ceil(n.storage/16)*16),n}function p(t){let n=t.target;n.removeEventListener(`dispose`,p),e.deleteBuffer(i[n.id]),delete i[n.id],delete a[n.id]}return{bind:function(e,t){let n=t.program;r.uniformBlockBinding(e,n,i[e.id])},update:function(n,s){let c=i[n.id];c===void 0&&(d(n),c=function(t){let n=e.createBuffer(),r=t.__size,i=t.usage;return e.bindBuffer(e.UNIFORM_BUFFER,n),e.bufferData(e.UNIFORM_BUFFER,r,i),e.bindBuffer(e.UNIFORM_BUFFER,null),n}(n),i[n.id]=c,n.addEventListener(`dispose`,p));let l=s.program;r.updateUBOMapping(n,l);let u=t.render.frame;a[n.id]!==u&&(o(n),a[n.id]=u)},dispose:function(){for(let t in i)e.deleteBuffer(i[t]);i={},a={}}}}var u2=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]),d2=null;function f2(){return d2===null&&(d2=new ld(u2,16,16,gr,rr),d2.name=`DFG_LUT`,d2.minFilter=bn,d2.magFilter=bn,d2.wrapS=hn,d2.wrapT=hn,d2.generateMipmaps=!1,d2.needsUpdate=!0),d2}var p2=class{constructor(e={}){let{canvas:t=ya(),context:n=null,depth:r=!0,stencil:i=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:s=!0,preserveDrawingBuffer:c=!1,powerPreference:l=`default`,failIfMajorPerformanceCaveat:u=!1,reversedDepthBuffer:d=!1,outputBufferType:f=Cn}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<`u`&&n instanceof WebGLRenderingContext)throw Error(`THREE.WebGLRenderer: WebGL 1 is not supported since r163.`);p=n.getContextAttributes().alpha}else p=a;let m=f,h=new Set([vr,_r,hr]),g=new Set([Cn,tr,En,or,ir,ar]),_=new Uint32Array(4),v=new Int32Array(4),y={textures:[],min:[],max:[],resolution:[]},b=null,x=null,S=[],C=[],w=null;this.domElement=t,this.debug={checkShaderErrors:!0,diagnostics:{keywords:!1},onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=0,this.toneMappingExposure=1,this.transmissionResolutionScale=1;let T=this,E=!1,D=null,O=null,k=null,A=null;this._outputColorSpace=la;let j=0,M=0,N=null,P=-1,F=null,ee=new ts,te=new ts,ne=null,re=new pc(0),ie=0,I=t.width,L=t.height,ae=1,oe=null,R=null,se=new ts(0,0,I,L),ce=new ts(0,0,I,L),le=!1,ue=new Sd,de=new wd,fe=!1,pe=!1,me=new X,he=new J,ge=new ts,_e={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},ve=!1;function ye(){return N===null?ae:1}let z=n;function be(e,n){return t.getContext(e,n)}let xe,Se,B,Ce,V,H,we,Te,Ee,et,tt,nt,rt,it,at,ot,st,ct,lt,ut,dt,ft,pt;try{let e={alpha:!0,depth:r,stencil:i,antialias:o,premultipliedAlpha:s,preserveDrawingBuffer:c,powerPreference:l,failIfMajorPerformanceCaveat:u};if(`setAttribute`in t&&t.setAttribute(`data-engine`,`three.js r187`),t.addEventListener(`webglcontextlost`,gt,!1),t.addEventListener(`webglcontextrestored`,_t,!1),t.addEventListener(`webglcontextcreationerror`,vt,!1),z===null){let t=`webgl2`;if((z=be(t,e))===null)throw be(t)?Error(`THREE.WebGLRenderer: Error creating WebGL context with your selected attributes.`):Error(`THREE.WebGLRenderer: Error creating WebGL context.`)}mt()}catch(e){throw t.removeEventListener(`webglcontextlost`,gt,!1),t.removeEventListener(`webglcontextrestored`,_t,!1),t.removeEventListener(`webglcontextcreationerror`,vt,!1),G(`WebGLRenderer: `+e.message),e}function mt(){xe=new m_(z),xe.init(),dt=new t2(z,xe),Se=new xg(z,xe,e,dt),B=new Ey(z,xe),Se.reversedDepthBuffer&&d&&B.buffers.depth.setReversed(!0),O=z.createFramebuffer(),k=z.createFramebuffer(),A=z.createFramebuffer(),Ce=new __(z),V=new oy,H=new e2(z,xe,B,V,Se,dt,Ce),we=new p_(T),Te=new fg(z),ft=new yg(z,Te),Ee=new h_(z,Te,Ce,ft),et=new y_(z,Ee,Te,ft,Ce),ct=new v_(z,Se,H),at=new Sg(V),tt=new ay(T,we,xe,Se,ft,at),nt=new c2(T,V),rt=new uy,it=new _y(xe),st=new vg(T,we,B,et,p,s),ot=new Ty(T,et,Se),pt=new l2(z,Ce,Se,B),lt=new bg(z,xe,Ce),ut=new g_(z,xe,Ce),Ce.programs=tt.programs,T.capabilities=Se,T.extensions=xe,T.properties=V,T.renderLists=rt,T.shadowMap=ot,T.state=B,T.info=Ce}m!==1009&&(w=new x_(m,t.width,t.height,o,r,i));let ht=new a2(T,z);this.xr=ht,this.getContext=function(){return z},this.getContextAttributes=function(){return z.getContextAttributes()},this.forceContextLoss=function(){let e=xe.get(`WEBGL_lose_context`);e&&e.loseContext()},this.forceContextRestore=function(){let e=xe.get(`WEBGL_lose_context`);e&&e.restoreContext()},this.getPixelRatio=function(){return ae},this.setPixelRatio=function(e){e!==void 0&&(ae=e,this.setSize(I,L,!1))},this.getSize=function(e){return e.set(I,L)},this.setSize=function(e,n,r=!0){ht.isPresenting?W(`WebGLRenderer: Can't change size while VR device is presenting.`):(I=e,L=n,t.width=Math.floor(e*ae),t.height=Math.floor(n*ae),r===!0&&(t.style.width=e+`px`,t.style.height=n+`px`),w!==null&&w.setSize(t.width,t.height),this.setViewport(0,0,e,n))},this.getDrawingBufferSize=function(e){return e.set(I*ae,L*ae).floor()},this.setDrawingBufferSize=function(e,n,r){I=e,L=n,ae=r,t.width=Math.floor(e*r),t.height=Math.floor(n*r),this.setViewport(0,0,e,n)},this.setEffects=function(e){if(m===1009)G(`WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.`);else{if(e){for(let t=0;t<e.length;t++)if(e[t].isOutputPass===!0){W(`WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.`);break}}w.setEffects(e||[])}},this.getCurrentViewport=function(e){return e.copy(ee)},this.getViewport=function(e){return e.copy(se)},this.setViewport=function(e,t,n,r){e.isVector4?se.set(e.x,e.y,e.z,e.w):se.set(e,t,n,r),B.viewport(ee.copy(se).multiplyScalar(ye()).round())},this.getScissor=function(e){return e.copy(ce)},this.setScissor=function(e,t,n,r){e.isVector4?ce.set(e.x,e.y,e.z,e.w):ce.set(e,t,n,r),B.scissor(te.copy(ce).multiplyScalar(ye()).round())},this.getScissorTest=function(){return le},this.setScissorTest=function(e){B.setScissorTest(le=e)},this.setOpaqueSort=function(e){oe=e},this.setTransparentSort=function(e){R=e},this.getClearColor=function(e){return e.copy(st.getClearColor())},this.setClearColor=function(){st.setClearColor(...arguments)},this.getClearAlpha=function(){return st.getClearAlpha()},this.setClearAlpha=function(){st.setClearAlpha(...arguments)},this.clear=function(e=!0,t=!0,n=!0){let r=0;if(e){let e=!1;if(N!==null){let t=N.texture.format;e=h.has(t)}if(e){let e=N.texture.type,t=g.has(e),n=st.getClearColor(),r=st.getClearAlpha(),i=n.r,a=n.g,o=n.b;t?(_[0]=i,_[1]=a,_[2]=o,_[3]=r,z.clearBufferuiv(z.COLOR,0,_)):(v[0]=i,v[1]=a,v[2]=o,v[3]=r,z.clearBufferiv(z.COLOR,0,v))}else r|=z.COLOR_BUFFER_BIT}t&&(r|=z.DEPTH_BUFFER_BIT,this.state.buffers.depth.setMask(!0)),n&&(r|=z.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(0xffffffff)),r!==0&&z.clear(r)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.setNodesHandler=function(e){e.setRenderer(this),D=e},this.dispose=function(){t.removeEventListener(`webglcontextlost`,gt,!1),t.removeEventListener(`webglcontextrestored`,_t,!1),t.removeEventListener(`webglcontextcreationerror`,vt,!1),st.dispose(),rt.dispose(),it.dispose(),H.dispose(),V.dispose(),we.dispose(),et.dispose(),Ee.dispose(),ft.dispose(),pt.dispose(),tt.dispose(),ht.dispose(),ht.removeEventListener(`sessionstart`,St),ht.removeEventListener(`sessionend`,Ct),wt.stop()};function gt(e){e.preventDefault(),xa(`WebGLRenderer: Context Lost.`),E=!0}function _t(){xa(`WebGLRenderer: Context Restored.`),E=!1;let e=Ce.autoReset,t=ot.enabled,n=ot.autoUpdate,r=ot.needsUpdate,i=ot.type;mt(),Ce.autoReset=e,ot.enabled=t,ot.autoUpdate=n,ot.needsUpdate=r,ot.type=i}function vt(e){G(`WebGLRenderer: A WebGL context could not be created. Reason: `,e.statusMessage)}function yt(e){let t=e.target;t.removeEventListener(`dispose`,yt),function(e){(function(e){let t=V.get(e).programs;t!==void 0&&(t.forEach(function(e){tt.releaseProgram(e)}),e.isShaderMaterial&&tt.releaseShaderCache(e))})(e),V.remove(e)}(t)}this.renderBufferDirect=function(e,t,n,r,i,a){t===null&&(t=_e);let o=i.isMesh&&i.matrixWorld.determinantAffine()<0,s=cn(e,t,n,r,i);B.setMaterial(r,o);let c=n.index,l=1;if(r.wireframe===!0){if((c=Ee.getWireframeAttribute(n))===void 0)return;l=2}let u=n.drawRange,d=n.attributes.position,f=u.start*l,p=(u.start+u.count)*l;a!==null&&(f=Math.max(f,a.start*l),p=Math.min(p,(a.start+a.count)*l)),c===null?d!=null&&(f=Math.max(f,0),p=Math.min(p,d.count)):(f=Math.max(f,0),p=Math.min(p,c.count));let m=p-f;if(m<0||m===1/0)return;ft.setup(i,r,s,n,c);let h,g=lt;if(c!==null&&(h=Te.get(c),(g=ut).setIndex(h)),i.isMesh)r.wireframe===!0?(B.setLineWidth(r.wireframeLinewidth*ye()),g.setMode(z.LINES)):g.setMode(z.TRIANGLES);else if(i.isLine){let e=r.linewidth;e===void 0&&(e=1),B.setLineWidth(e*ye()),i.isLineSegments?g.setMode(z.LINES):i.isLineLoop?g.setMode(z.LINE_LOOP):g.setMode(z.LINE_STRIP)}else i.isPoints?g.setMode(z.POINTS):i.isSprite&&g.setMode(z.TRIANGLES);if(i.isBatchedMesh){if(xe.get(`WEBGL_multi_draw`))g.renderMultiDraw(i._multiDrawStarts,i._multiDrawCounts,i._multiDrawCount);else{let e=i._multiDrawStarts,t=i._multiDrawCounts,n=i._multiDrawCount,a=c?Te.get(c).bytesPerElement:1,o=V.get(r).currentProgram.getUniforms();for(let r=0;r<n;r++)o.setValue(z,`_gl_DrawID`,r),g.render(e[r]/a,t[r])}}else if(i.isInstancedMesh)g.renderInstances(f,m,i.count);else if(n.isInstancedBufferGeometry){let e=n._maxInstanceCount===void 0?1/0:n._maxInstanceCount,t=Math.min(n.instanceCount,e);g.renderInstances(f,m,t)}else g.render(f,m)};function bt(e,t,n,r){D!==null&&e.isNodeMaterial&&D.setObject(r,e),fe===!0&&at.setState(e,n,!1),e.transparent===!0&&e.side===2&&e.forceSinglePass===!1?(e.side=1,e.needsUpdate=!0,rn(e,t,r),e.side=0,e.needsUpdate=!0,rn(e,t,r),e.side=2):rn(e,t,r)}this.compile=function(e,t,n=null){n===null&&(n=e),D!==null&&D.renderStart(e,t,n),x=it.get(n),x.init(t),C.push(x),n.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),e!==n&&e.traverseVisible(function(e){e.isLight&&e.layers.test(t.layers)&&(x.pushLight(e),e.castShadow&&x.pushShadow(e))}),x.setupLights(),D!==null&&D.updateLights(x.state.lightsArray),pe=this.localClippingEnabled,(fe=at.init(this.clippingPlanes,pe))===!0&&at.setGlobalState(this.clippingPlanes,t),D!==null&&ot.render(x.state.shadowsArray,n,t);let r=new Set;return e.traverse(function(e){if(!(e.isMesh||e.isPoints||e.isLine||e.isSprite))return;let i=e.material;if(i){if(Array.isArray(i))for(let a=0;a<i.length;a++){let o=i[a];bt(o,n,t,e),r.add(o)}else bt(i,n,t,e),r.add(i)}}),x=C.pop(),D!==null&&D.renderEnd(),r},this.compileAsync=function(e,t,n=null){let r=this.compile(e,t,n);return new Promise(t=>{function n(){r.forEach(function(e){let t=V.get(e).currentProgram;(t===void 0||t.isReady())&&r.delete(e)}),r.size===0?t(e):setTimeout(n,10)}xe.get(`KHR_parallel_shader_compile`)===null?setTimeout(n,10):n()})};let xt=null;function St(){wt.stop()}function Ct(){wt.start()}let wt=new dg;wt.setAnimationLoop(function(e){xt&&xt(e)}),typeof self<`u`&&wt.setContext(self),this.setAnimationLoop=function(e){xt=e,ht.setAnimationLoop(e),e===null?wt.stop():wt.start()},ht.addEventListener(`sessionstart`,St),ht.addEventListener(`sessionend`,Ct),this.render=function(e,t){if(t!==void 0&&t.isCamera!==!0){G(`WebGLRenderer.render: camera is not an instance of THREE.Camera.`);return}if(E===!0)return;D!==null&&D.renderStart(e,t);let n=ht.enabled===!0&&ht.isPresenting===!0,r=w!==null&&(N===null||n)&&w.begin(T,N);if(e.matrixWorldAutoUpdate===!0&&e.updateMatrixWorld(),t.parent===null&&t.matrixWorldAutoUpdate===!0&&t.updateMatrixWorld(),ht.enabled===!0&&ht.isPresenting===!0&&(w===null||w.isCompositing()===!1)&&(ht.cameraAutoUpdate===!0&&ht.updateCamera(t),t=ht.getCamera()),e.isScene===!0&&e.onBeforeRender(T,e,t,N),x=it.get(e,C.length),x.init(t),x.state.textureUnits=H.getTextureUnits(),C.push(x),me.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),t.isArrayCamera?de.setFromArrayCamera(t):ue.setFromProjectionMatrix(me,ha,t.reversedDepth),pe=this.localClippingEnabled,fe=at.init(this.clippingPlanes,pe),b=rt.get(e,S.length),b.init(),S.push(b),this.info.render.frame++,ht.enabled===!0&&ht.isPresenting===!0){let e=T.xr.getDepthSensingMesh();e!==null&&Tt(e,t,-1/0,T.sortObjects)}Tt(e,t,0,T.sortObjects),b.finish(),D!==null&&D.updateLights(x.state.lightsArray),T.sortObjects===!0&&b.sort(oe,R),(ve=ht.enabled===!1||ht.isPresenting===!1||ht.hasDepthSensing()===!1)&&st.addToRenderList(b,e),this.info.autoReset===!0&&this.info.reset(),fe===!0&&at.beginShadows();let i=x.state.shadowsArray;if(ot.render(i,e,t),fe===!0&&at.endShadows(),(r&&w.hasRenderPass())===!1){let n=b.opaque,r=b.transmissive;if(x.setupLights(),t.isArrayCamera){let i=t.cameras;if(r.length>0)for(let t=0,a=i.length;t<a;t++)en(n,r,e,i[t]);ve&&st.render(e);for(let t=0,n=i.length;t<n;t++){let n=i[t];Et(b,e,n,n.viewport)}}else r.length>0&&en(n,r,e,t),ve&&st.render(e),Et(b,e,t)}N!==null&&M===0&&(H.updateMultisampleRenderTarget(N),H.updateRenderTargetMipmap(N)),r&&w.end(T),e.isScene===!0&&e.onAfterRender(T,e,t),ft.resetDefaultState(),P=-1,F=null,C.pop(),C.length>0?(x=C[C.length-1],H.setTextureUnits(x.state.textureUnits),fe===!0&&at.setGlobalState(T.clippingPlanes,x.state.camera)):x=null,S.pop(),b=S.length>0?S[S.length-1]:null,D!==null&&D.renderEnd()};function Tt(e,t,n,r){if(e.visible===!1)return;if(e.layers.test(t.layers)){if(e.isGroup)n=e.renderOrder;else if(e.isLOD)e.autoUpdate===!0&&e.update(t);else if(e.isLight)x.pushLight(e),e.castShadow&&x.pushShadow(e);else if(e.isSprite){let i=t.isArrayCamera?de:ue;if(!e.frustumCulled||e.intersectsFrustum(i)){r&&ge.setFromMatrixPosition(e.matrixWorld).applyMatrix4(me);let i=et.update(e),a=e.material;a.visible&&b.push(e,i,a,n,ge.z,null,t)}}else if(e.isMesh||e.isLine||e.isPoints){let i=t.isArrayCamera?de:ue;if(!e.frustumCulled||e.intersectsFrustum(i)){let i=et.update(e),a=e.material;if(r&&(e.boundingSphere===void 0?(i.boundingSphere===null&&i.computeBoundingSphere(),ge.copy(i.boundingSphere.center)):(e.boundingSphere===null&&e.computeBoundingSphere(),ge.copy(e.boundingSphere.center)),ge.applyMatrix4(e.matrixWorld).applyMatrix4(me)),Array.isArray(a)){let r=i.groups;for(let o=0,s=r.length;o<s;o++){let s=r[o],c=a[s.materialIndex];c&&c.visible&&b.push(e,i,c,n,ge.z,s,t)}}else a.visible&&b.push(e,i,a,n,ge.z,null,t)}}}let i=e.children;for(let e=0,a=i.length;e<a;e++)Tt(i[e],t,n,r)}function Et(e,t,n,r){let{opaque:i,transmissive:a,transparent:o}=e;x.setupLightsView(n),fe===!0&&at.setGlobalState(T.clippingPlanes,n),r&&B.viewport(ee.copy(r)),i.length>0&&U(i,t,n),a.length>0&&U(a,t,n),o.length>0&&U(o,t,n),B.buffers.depth.setTest(!0),B.buffers.depth.setMask(!0),B.buffers.color.setMask(!0),B.setPolygonOffset(!1)}function en(e,t,n,r){if((n.isScene===!0?n.overrideMaterial:null)!==null)return;if(x.state.transmissionRenderTarget[r.id]===void 0){let e=xe.has(`EXT_color_buffer_half_float`)||xe.has(`EXT_color_buffer_float`);x.state.transmissionRenderTarget[r.id]=new rs(1,1,{generateMipmaps:!0,type:e?rr:Cn,minFilter:Sn,samples:Math.max(4,Se.samples),stencilBuffer:i,resolveDepthBuffer:!1,resolveStencilBuffer:!1,storeMultisampledDepthBuffer:!1,storeMultisampledStencilBuffer:!1,colorSpace:_o.workingColorSpace})}let a=x.state.transmissionRenderTarget[r.id],o=r.viewport||ee;a.setSize(o.z*T.transmissionResolutionScale,o.w*T.transmissionResolutionScale);let s=T.getRenderTarget(),c=T.getActiveCubeFace(),l=T.getActiveMipmapLevel();T.setRenderTarget(a),T.getClearColor(re),(ie=T.getClearAlpha())<1&&T.setClearColor(0xffffff,.5),T.clear(),ve&&st.render(n);let u=T.toneMapping;T.toneMapping=0;let d=r.viewport;if(r.viewport!==void 0&&(r.viewport=void 0),x.setupLightsView(r),fe===!0&&at.setGlobalState(T.clippingPlanes,r),U(e,n,r),H.updateMultisampleRenderTarget(a),H.updateRenderTargetMipmap(a),xe.has(`WEBGL_multisampled_render_to_texture`)===!1){let e=!1;for(let i=0,a=t.length;i<a;i++){let{object:a,geometry:o,material:s,group:c}=t[i];if(s.side===2&&a.layers.test(r.layers)){let t=s.side;s.side=1,s.needsUpdate=!0,tn(a,n,r,o,s,c),s.side=t,s.needsUpdate=!0,e=!0}}e===!0&&(H.updateMultisampleRenderTarget(a),H.updateRenderTargetMipmap(a))}T.setRenderTarget(s,c,l),T.setClearColor(re,ie),d!==void 0&&(r.viewport=d),T.toneMapping=u}function U(e,t,n){let r=t.isScene===!0?t.overrideMaterial:null;for(let i=0,a=e.length;i<a;i++){let a=e[i],{object:o,geometry:s,group:c}=a,l=a.material;l.allowOverride===!0&&r!==null&&(l=r),o.layers.test(n.layers)&&tn(o,t,n,s,l,c)}}function tn(e,t,n,r,i,a){D!==null&&i.isNodeMaterial&&D.setObject(e,i),e.onBeforeRender(T,t,n,r,i,a),e.modelViewMatrix.multiplyMatrices(n.matrixWorldInverse,e.matrixWorld),e.normalMatrix.getNormalMatrix(e.modelViewMatrix),i.onBeforeRender(T,t,n,r,e,a),i.transparent===!0&&i.side===2&&i.forceSinglePass===!1?(i.side=1,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=0,i.needsUpdate=!0,T.renderBufferDirect(n,t,r,i,e,a),i.side=2):T.renderBufferDirect(n,t,r,i,e,a),e.onAfterRender(T,t,n,r,i,a)}function nn(e){let t=0;for(let n of e)n.texture!==null&&t++;return t}function rn(e,t,n){t.isScene!==!0&&(t=_e);let r=V.get(e),i=x.state.lights,a=x.state.shadowsArray,o=i.state.version,s=tt.getParameters(e,i.state,a,t,n,x.state.lightProbeGridArray),c=tt.getProgramCacheKey(s),l=r.programs;r.environment=e.isMeshStandardMaterial||e.isMeshLambertMaterial||e.isMeshPhongMaterial?t.environment:null,r.fog=t.fog;let u=e.isMeshStandardMaterial||e.isMeshLambertMaterial&&!e.envMap||e.isMeshPhongMaterial&&!e.envMap;r.envMap=we.get(e.envMap||r.environment,u),r.envMapRotation=r.environment!==null&&e.envMap===null?t.environmentRotation:e.envMapRotation,l===void 0&&(e.addEventListener(`dispose`,yt),l=new Map,r.programs=l,r.programVariants=new Map);let d=l.get(c);if(d!==void 0){if(r.currentProgram===d&&r.lightsStateVersion===o)return sn(e,s),d}else s.uniforms=tt.getUniforms(e),D!==null&&e.isNodeMaterial&&D.build(e,n,s),e.onBeforeCompile(s,T),d=tt.acquireProgram(s,c),l.set(c,d),r.uniforms=s.uniforms;let f=r.uniforms;return(!e.isShaderMaterial&&!e.isRawShaderMaterial||e.clipping===!0)&&(f.clippingPlanes=at.uniform),sn(e,s),r.needsLights=e.isMeshLambertMaterial||e.isMeshToonMaterial||e.isMeshPhongMaterial||e.isMeshStandardMaterial||e.isShadowMaterial||e.isShaderMaterial&&e.lights===!0,r.lightsStateVersion=o,r.needsLights&&(f.ambientLightColor.value=i.state.ambient,f.lightProbe.value=i.state.probe,f.sunLights.value=i.state.sun,f.sunLightShadows.value=i.state.sunShadow,f.directionalLights.value=i.state.directional,f.directionalLightShadows.value=i.state.directionalShadow,f.spotLights.value=i.state.spot,f.spotLightShadows.value=i.state.spotShadow,f.rectAreaLights.value=i.state.rectArea,f.ltc_1.value=i.state.rectAreaLTC1,f.ltc_2.value=i.state.rectAreaLTC2,f.pointLights.value=i.state.point,f.pointLightShadows.value=i.state.pointShadow,f.hemisphereLights.value=i.state.hemi,f.sunShadowMatrix.value=i.state.sunShadowMatrix,f.sunShadowCascade.value=i.state.sunShadowCascade,f.directionalShadowMatrix.value=i.state.directionalShadowMatrix,f.spotLightMatrix.value=i.state.spotLightMatrix,f.spotLightMap.value=i.state.spotLightMap,f.pointShadowMatrix.value=i.state.pointShadowMatrix),r.numLightProbeGrids=nn(x.state.lightProbeGridArray),r.currentProgram=d,r.uniformsList=null,d}function an(e,t,n,r,i){let a=V.get(e),o=a.currentProgram.id+`,`+r+`,`+i,s=a.programVariants.get(o);return s===void 0?(s=rn(e,t,n),a.programVariants.set(o,s)):(a.currentProgram=s,a.uniformsList=null,a.outputColorSpace=r,a.toneMapping=i),s}function on(e){if(e.uniformsList===null){let t=e.currentProgram.getUniforms();e.uniformsList=rv.seqWithValue(t.seq,e.uniforms)}return e.uniformsList}function sn(e,t){let n=V.get(e);n.outputColorSpace=t.outputColorSpace,n.batching=t.batching,n.batchingColor=t.batchingColor,n.instancing=t.instancing,n.instancingColor=t.instancingColor,n.instancingMorph=t.instancingMorph,n.skinning=t.skinning,n.morphTargets=t.morphTargets,n.morphNormals=t.morphNormals,n.morphColors=t.morphColors,n.morphTargetsCount=t.morphTargetsCount,n.numClippingPlanes=t.numClippingPlanes,n.numIntersection=t.numClipIntersection,n.vertexAlphas=t.vertexAlphas,n.vertexTangents=t.vertexTangents,n.toneMapping=t.toneMapping}function cn(e,t,n,r,i){t.isScene!==!0&&(t=_e),H.resetTextureUnits();let a=t.fog,o=r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial?t.environment:null,s=N===null?T.outputColorSpace:N.isXRRenderTarget===!0?N.texture.colorSpace:_o.workingColorSpace,c=r.isMeshStandardMaterial||r.isMeshLambertMaterial&&!r.envMap||r.isMeshPhongMaterial&&!r.envMap,l=we.get(r.envMap||o,c),u=r.vertexColors===!0&&!!n.attributes.color&&n.attributes.color.itemSize===4,d=!!n.attributes.tangent&&(!!r.normalMap||r.anisotropy>0),f=!!n.morphAttributes.position,p=!!n.morphAttributes.normal,m=!!n.morphAttributes.color,h=0;r.toneMapped&&(N===null||N.isXRRenderTarget===!0)&&(h=T.toneMapping);let g=n.morphAttributes.position||n.morphAttributes.normal||n.morphAttributes.color,_=g===void 0?0:g.length,v=V.get(r),b=x.state.lights;if(fe===!0&&(pe===!0||e!==F)){let t=e===F&&r.id===P;at.setState(r,e,t)}let S=!1,C=!1;r.version===v.__version?v.needsLights&&v.lightsStateVersion!==b.state.version||i.isBatchedMesh&&v.batching===!1||!i.isBatchedMesh&&v.batching===!0||i.isBatchedMesh&&v.batchingColor===!0&&i._colorsTexture===null||i.isBatchedMesh&&v.batchingColor===!1&&i._colorsTexture!==null||i.isInstancedMesh&&v.instancing===!1||!i.isInstancedMesh&&v.instancing===!0||i.isSkinnedMesh&&v.skinning===!1||!i.isSkinnedMesh&&v.skinning===!0||i.isInstancedMesh&&v.instancingColor===!0&&i.instanceColor===null||i.isInstancedMesh&&v.instancingColor===!1&&i.instanceColor!==null||i.isInstancedMesh&&v.instancingMorph===!0&&i.morphTexture===null||i.isInstancedMesh&&v.instancingMorph===!1&&i.morphTexture!==null?S=!0:v.envMap===l?r.fog===!0&&v.fog!==a||v.numClippingPlanes!==void 0&&(v.numClippingPlanes!==at.numPlanes||v.numIntersection!==at.numIntersection)?S=!0:v.vertexAlphas===u&&v.vertexTangents===d&&v.morphTargets===f&&v.morphNormals===p&&v.morphColors===m&&v.morphTargetsCount===_&&v.numLightProbeGrids===nn(x.state.lightProbeGridArray)?(v.outputColorSpace!==s||v.toneMapping!==h)&&(C=!0):S=!0:S=!0:(S=!0,v.__version=r.version);let w=v.currentProgram;(S===!0||C===!0)&&(w=C===!0?an(r,t,i,s,h):rn(r,t,i),D&&r.isNodeMaterial&&D.onUpdateProgram(r,w,v));let E=!1,O=!1,k=!1,A=w.getUniforms(),j=v.uniforms;if(B.useProgram(w.program)&&(k=O=E=!0),r.id!==P&&(P=r.id,O=!0),E||F!==e){B.buffers.depth.getReversed()&&e.reversedDepth!==!0&&(e._reversedDepth=!0,e.updateProjectionMatrix()),A.setValue(z,`projectionMatrix`,e.projectionMatrix),A.setValue(z,`viewMatrix`,e.matrixWorldInverse);let t=A.map.cameraPosition;t!==void 0&&t.setValue(z,he.setFromMatrixPosition(e.matrixWorld)),Se.logarithmicDepthBuffer&&A.setValue(z,`logDepthBufFC`,2/(Math.log(e.far+1)/Math.LN2)),(r.isMeshPhongMaterial||r.isMeshToonMaterial||r.isMeshLambertMaterial||r.isMeshBasicMaterial||r.isMeshStandardMaterial||r.isShaderMaterial)&&A.setValue(z,`isOrthographic`,e.isOrthographicCamera===!0),F!==e&&(F=e,k=O=!0)}if(v.needsLights&&(b.state.sunShadowMap.length>0&&A.setValue(z,`sunShadowMap`,b.state.sunShadowMap,H),b.state.directionalShadowMap.length>0&&A.setValue(z,`directionalShadowMap`,b.state.directionalShadowMap,H),b.state.spotShadowMap.length>0&&A.setValue(z,`spotShadowMap`,b.state.spotShadowMap,H),b.state.pointShadowMap.length>0&&A.setValue(z,`pointShadowMap`,b.state.pointShadowMap,H)),i.isSkinnedMesh){A.setOptional(z,i,`bindMatrix`),A.setOptional(z,i,`bindMatrixInverse`);let e=i.skeleton;e&&(e.boneTexture===null&&e.computeBoneTexture(),A.setValue(z,`boneTexture`,e.boneTexture,H))}i.isBatchedMesh&&(A.setOptional(z,i,`batchingTexture`),A.setValue(z,`batchingTexture`,i._matricesTexture,H),A.setOptional(z,i,`batchingIdTexture`),A.setValue(z,`batchingIdTexture`,i._indirectTexture,H),A.setOptional(z,i,`batchingColorTexture`),i._colorsTexture!==null&&A.setValue(z,`batchingColorTexture`,i._colorsTexture,H));let M=n.morphAttributes;if((M.position!==void 0||M.normal!==void 0||M.color!==void 0)&&ct.update(i,n,w),(O||v.receiveShadow!==i.receiveShadow)&&(v.receiveShadow=i.receiveShadow,A.setValue(z,`receiveShadow`,i.receiveShadow)),(r.isMeshStandardMaterial||r.isMeshLambertMaterial||r.isMeshPhongMaterial)&&r.envMap===null&&t.environment!==null&&(j.envMapIntensity.value=t.environmentIntensity),j.dfgLUT!==void 0&&(j.dfgLUT.value=f2()),O){if(A.setValue(z,`toneMappingExposure`,T.toneMappingExposure),v.needsLights&&ln(j,k),a&&r.fog===!0&&nt.refreshFogUniforms(j,a),nt.refreshMaterialUniforms(j,r,ae,L,x.state.transmissionRenderTarget[e.id]),v.needsLights&&v.numLightProbeGrids>0){let e=y,t=0;for(let n of x.state.lightProbeGridArray)n.texture!==null&&(e.textures[t]=n.texture,e.min[t]=n.boundingBox.min,e.max[t]=n.boundingBox.max,e.resolution[t]=n.resolution,t++);for(let n in e)e[n].length=t;j.probesSH.value=e.textures,j.probesMin.value=e.min,j.probesMax.value=e.max,j.probesResolution.value=e.resolution}rv.upload(z,on(v),j,H)}if(r.isShaderMaterial&&r.uniformsNeedUpdate===!0&&(rv.upload(z,on(v),j,H),r.uniformsNeedUpdate=!1),r.isSpriteMaterial&&A.setValue(z,`center`,i.center),A.setValue(z,`modelViewMatrix`,i.modelViewMatrix),A.setValue(z,`normalMatrix`,i.normalMatrix),A.setValue(z,`modelMatrix`,i.matrixWorld),r.uniformsGroups!==void 0){let e=r.uniformsGroups;for(let t=0,n=e.length;t<n;t++){let n=e[t];pt.update(n,w),pt.bind(n,w)}}return w}function ln(e,t){e.ambientLightColor.needsUpdate=t,e.lightProbe.needsUpdate=t,e.sunLights.needsUpdate=t,e.sunLightShadows.needsUpdate=t,e.directionalLights.needsUpdate=t,e.directionalLightShadows.needsUpdate=t,e.pointLights.needsUpdate=t,e.pointLightShadows.needsUpdate=t,e.spotLights.needsUpdate=t,e.spotLightShadows.needsUpdate=t,e.rectAreaLights.needsUpdate=t,e.hemisphereLights.needsUpdate=t}this.getActiveCubeFace=function(){return j},this.getActiveMipmapLevel=function(){return M},this.getRenderTarget=function(){return N},this.setRenderTargetTextures=function(e,t,n){let r=V.get(e);r.__autoAllocateDepthBuffer=e.resolveDepthBuffer===!1,r.__autoAllocateDepthBuffer===!1&&(r.__useRenderToTexture=!1),V.get(e.texture).__webglTexture=t,V.get(e.depthTexture).__webglTexture=r.__autoAllocateDepthBuffer?void 0:n,r.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(e,t){let n=V.get(e);n.__webglFramebuffer=t,n.__useDefaultFramebuffer=t===void 0},this.setRenderTarget=function(e,t=0,n=0){N=e,j=t,M=n;let r=null,i=!1,a=!1;if(e){let o=V.get(e);if(o.__useDefaultFramebuffer!==void 0){B.bindFramebuffer(z.FRAMEBUFFER,o.__webglFramebuffer),ee.copy(e.viewport),te.copy(e.scissor),ne=e.scissorTest,B.viewport(ee),B.scissor(te),B.setScissorTest(ne),P=-1;return}if(o.__webglFramebuffer===void 0)H.setupRenderTarget(e);else if(o.__hasExternalTextures)H.rebindTextures(e,V.get(e.texture).__webglTexture,V.get(e.depthTexture).__webglTexture);else if(e.depthBuffer){let t=e.depthTexture;if(o.__boundDepthTexture!==t){if(t!==null&&V.has(t)&&(e.width!==t.image.width||e.height!==t.image.height))throw Error(`THREE.WebGLRenderer: Attached DepthTexture is initialized to the incorrect size.`);H.setupDepthRenderbuffer(e)}}let s=e.texture;(s.isData3DTexture||s.isDataArrayTexture||s.isCompressedArrayTexture)&&(a=!0);let c=V.get(e).__webglFramebuffer;e.isWebGLCubeRenderTarget?(r=Array.isArray(c[t])?c[t][n]:c[t],i=!0):r=e.samples>0&&H.useMultisampledRTT(e)===!1?V.get(e).__webglMultisampledFramebuffer:Array.isArray(c)?c[n]:c,ee.copy(e.viewport),te.copy(e.scissor),ne=e.scissorTest}else ee.copy(se).multiplyScalar(ae).floor(),te.copy(ce).multiplyScalar(ae).floor(),ne=le;if(n!==0&&(r=O),B.bindFramebuffer(z.FRAMEBUFFER,r)&&B.drawBuffers(e,r),B.viewport(ee),B.scissor(te),B.setScissorTest(ne),i){let r=V.get(e.texture);z.framebufferTexture2D(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_CUBE_MAP_POSITIVE_X+t,r.__webglTexture,n)}else if(a){let r=t;for(let t=0;t<e.textures.length;t++){let i=V.get(e.textures[t]);z.framebufferTextureLayer(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0+t,i.__webglTexture,n,r)}}else if(e!==null&&n!==0){let t=V.get(e.texture);z.framebufferTexture2D(z.FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,t.__webglTexture,n)}P=-1};function un(e){let t=V.get(e);return(t.__readFormat!==e.format||t.__readType!==e.type)&&(t.__readFormat=e.format,t.__readType=e.type,t.__formatReadable=Se.textureFormatReadable(e.format),t.__typeReadable=Se.textureTypeReadable(e.type)),t}this.readRenderTargetPixels=function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget)){G(`WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);return}let c=V.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){B.bindFramebuffer(z.FRAMEBUFFER,c);try{let o=e.textures[s],c=o.format,l=o.type;e.textures.length>1&&z.readBuffer(z.COLOR_ATTACHMENT0+s);let u=un(o);if(u.__formatReadable===!1){G(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.`);return}if(u.__typeReadable===!1){G(`WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.`);return}t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i&&z.readPixels(t,n,r,i,dt.convert(c),dt.convert(l),a)}finally{let e=N===null?null:V.get(N).__webglFramebuffer;B.bindFramebuffer(z.FRAMEBUFFER,e)}}},this.readRenderTargetPixelsAsync=async function(e,t,n,r,i,a,o,s=0){if(!(e&&e.isWebGLRenderTarget))throw Error(`THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.`);let c=V.get(e).__webglFramebuffer;if(e.isWebGLCubeRenderTarget&&o!==void 0&&(c=c[o],Array.isArray(c)&&(c=c[0])),c){if(t>=0&&t<=e.width-r&&n>=0&&n<=e.height-i){B.bindFramebuffer(z.FRAMEBUFFER,c);let o=e.textures[s],l=o.format,u=o.type;e.textures.length>1&&z.readBuffer(z.COLOR_ATTACHMENT0+s);let d=un(o);if(d.__formatReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.`);if(d.__typeReadable===!1)throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.`);let f=z.createBuffer();z.bindBuffer(z.PIXEL_PACK_BUFFER,f),z.bufferData(z.PIXEL_PACK_BUFFER,a.byteLength,z.STREAM_READ),z.readPixels(t,n,r,i,dt.convert(l),dt.convert(u),0),z.bindBuffer(z.PIXEL_PACK_BUFFER,null);let p=N===null?null:V.get(N).__webglFramebuffer;B.bindFramebuffer(z.FRAMEBUFFER,p);let m=z.fenceSync(z.SYNC_GPU_COMMANDS_COMPLETE,0);return z.flush(),await wa(z,m,4),z.bindBuffer(z.PIXEL_PACK_BUFFER,f),z.getBufferSubData(z.PIXEL_PACK_BUFFER,0,a),z.bindBuffer(z.PIXEL_PACK_BUFFER,null),z.deleteBuffer(f),z.deleteSync(m),a}throw Error(`THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.`)}},this.copyFramebufferToTexture=function(e,t=null,n=0){let r=2**-n,i=Math.floor(e.image.width*r),a=Math.floor(e.image.height*r),o=t===null?0:t.x,s=t===null?0:t.y;H.setTexture2D(e,0),z.copyTexSubImage2D(z.TEXTURE_2D,n,0,0,o,s,i,a),B.unbindTexture()},this.copyTextureToTexture=function(e,t,n=null,r=null,i=0,a=0){let o,s,c,l,u,d,f,p,m,h=e.isCompressedTexture?e.mipmaps[a]:e.image;if(n!==null)o=n.max.x-n.min.x,s=n.max.y-n.min.y,c=n.isBox3?n.max.z-n.min.z:1,l=n.min.x,u=n.min.y,d=n.isBox3?n.min.z:0;else{let t=2**-i;o=Math.floor(h.width*t),s=Math.floor(h.height*t),c=e.isDataArrayTexture?h.depth:e.isData3DTexture?Math.floor(h.depth*t):1,d=u=l=0}r===null?m=p=f=0:(f=r.x,p=r.y,m=r.z);let g=dt.convert(t.format),_=dt.convert(t.type),v;t.isData3DTexture?(H.setTexture3D(t,0),v=z.TEXTURE_3D):t.isDataArrayTexture||t.isCompressedArrayTexture?(H.setTexture2DArray(t,0),v=z.TEXTURE_2D_ARRAY):(H.setTexture2D(t,0),v=z.TEXTURE_2D),B.activeTexture(z.TEXTURE0),B.pixelStorei(z.UNPACK_FLIP_Y_WEBGL,t.flipY),B.pixelStorei(z.UNPACK_PREMULTIPLY_ALPHA_WEBGL,t.premultiplyAlpha),B.pixelStorei(z.UNPACK_ALIGNMENT,t.unpackAlignment);let y=B.getParameter(z.UNPACK_ROW_LENGTH),b=B.getParameter(z.UNPACK_IMAGE_HEIGHT),x=B.getParameter(z.UNPACK_SKIP_PIXELS),S=B.getParameter(z.UNPACK_SKIP_ROWS),C=B.getParameter(z.UNPACK_SKIP_IMAGES);B.pixelStorei(z.UNPACK_ROW_LENGTH,h.width),B.pixelStorei(z.UNPACK_IMAGE_HEIGHT,h.height),B.pixelStorei(z.UNPACK_SKIP_PIXELS,l),B.pixelStorei(z.UNPACK_SKIP_ROWS,u),B.pixelStorei(z.UNPACK_SKIP_IMAGES,d);let w=e.isDataArrayTexture||e.isData3DTexture,T=t.isDataArrayTexture||t.isData3DTexture;if(e.isDepthTexture){let n=V.get(e),r=V.get(t),h=V.get(n.__renderTarget),g=V.get(r.__renderTarget);B.bindFramebuffer(z.READ_FRAMEBUFFER,h.__webglFramebuffer),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,g.__webglFramebuffer);for(let n=0;n<c;n++)w&&(z.framebufferTextureLayer(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,V.get(e).__webglTexture,i,d+n),z.framebufferTextureLayer(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,V.get(t).__webglTexture,a,m+n)),z.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,z.DEPTH_BUFFER_BIT,z.NEAREST);B.bindFramebuffer(z.READ_FRAMEBUFFER,null),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,null)}else if(i!==0||e.isRenderTargetTexture||V.has(e)){let n=V.get(e),r=V.get(t);B.bindFramebuffer(z.READ_FRAMEBUFFER,k),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,A);for(let e=0;e<c;e++)w?z.framebufferTextureLayer(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,n.__webglTexture,i,d+e):z.framebufferTexture2D(z.READ_FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,n.__webglTexture,i),T?z.framebufferTextureLayer(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,r.__webglTexture,a,m+e):z.framebufferTexture2D(z.DRAW_FRAMEBUFFER,z.COLOR_ATTACHMENT0,z.TEXTURE_2D,r.__webglTexture,a),i===0?T?z.copyTexSubImage3D(v,a,f,p,m+e,l,u,o,s):z.copyTexSubImage2D(v,a,f,p,l,u,o,s):z.blitFramebuffer(l,u,l+o,u+s,f,p,f+o,p+s,z.COLOR_BUFFER_BIT,z.NEAREST);B.bindFramebuffer(z.READ_FRAMEBUFFER,null),B.bindFramebuffer(z.DRAW_FRAMEBUFFER,null)}else T?e.isDataTexture||e.isData3DTexture?z.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h.data):t.isCompressedArrayTexture?z.compressedTexSubImage3D(v,a,f,p,m,o,s,c,g,h.data):z.texSubImage3D(v,a,f,p,m,o,s,c,g,_,h):e.isDataTexture?z.texSubImage2D(z.TEXTURE_2D,a,f,p,o,s,g,_,h.data):e.isCompressedTexture?z.compressedTexSubImage2D(z.TEXTURE_2D,a,f,p,h.width,h.height,g,h.data):z.texSubImage2D(z.TEXTURE_2D,a,f,p,o,s,g,_,h);B.pixelStorei(z.UNPACK_ROW_LENGTH,y),B.pixelStorei(z.UNPACK_IMAGE_HEIGHT,b),B.pixelStorei(z.UNPACK_SKIP_PIXELS,x),B.pixelStorei(z.UNPACK_SKIP_ROWS,S),B.pixelStorei(z.UNPACK_SKIP_IMAGES,C),a===0&&t.generateMipmaps===!0&&t.mipmapsAutoUpdate===!0&&z.generateMipmap(v),B.unbindTexture()},this.initRenderTarget=function(e){V.get(e).__webglFramebuffer===void 0&&H.setupRenderTarget(e)},this.initTexture=function(e){e.isCubeTexture?H.setTextureCube(e,0):e.isData3DTexture?H.setTexture3D(e,0):e.isDataArrayTexture||e.isCompressedArrayTexture?H.setTexture2DArray(e,0):H.setTexture2D(e,0),B.unbindTexture()},this.resetState=function(){j=0,M=0,N=null,B.reset(),ft.reset()},typeof __THREE_DEVTOOLS__<`u`&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent(`observe`,{detail:this}))}get coordinateSystem(){return ha}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;let t=this.getContext();t.drawingBufferColorSpace=_o._getDrawingBufferColorSpace(e),t.unpackColorSpace=_o._getUnpackColorSpace()}};function m2(e){let t=new Float32Array(7050),n=821;for(let e=0;e<t.length;e++)t[e]=(n=n*16807%0x7fffffff)/0x7fffffff;let r=new lu;r.setAttribute(`position`,new xl(t,3));let i={time:{value:0},res:{value:0}},a=new rf(r,new yp({uniforms:i,transparent:!0,depthWrite:!1,vertexShader:`uniform float time,res;varying float k;
 void main(){
  float t=time*(1.+position.z*.39);
  vec3 fall=vec3(2.7*t+.6*sin(t+position.x*8.),-.7*t+.15*cos(2.3*t+position.y*29.),.73*t);
  vec3 q=mod(position*46.+fall-cameraPosition+23.,46.)-23.;
  vec3 p=cameraPosition+q;
  float d=length(q);
  float current=exp(-abs(-p.z-12.)*.027)+.57*exp(-abs(-p.z-267.)*.019)+.79*exp(-abs(-p.z-439.)*.022);
  k=(1.-smoothstep(9.,22.,d))*smoothstep(.6,3.,d)*(.09+.47*position.x)*current;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  gl_PointSize=clamp(res*(.013+position.x*.013)/max(1.,d),1.1,4.2);
 }`,fragmentShader:`varying float k;
 void main(){gl_FragColor=vec4(.91,.954,1.,k*(1.-smoothstep(.06,.49,distance(gl_PointCoord,vec2(.5)))));}`}));return a.frustumCulled=!1,e.add(a),(e,t)=>{i.time.value=e,i.res.value=t}}var h2=Uint8Array,g2=Uint16Array,_2=Int32Array,v2=new h2([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),y2=new h2([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),b2=new h2([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),x2=function(e,t){for(var n=new g2(31),r=0;r<31;++r)n[r]=t+=1<<e[r-1];for(var i=new _2(n[30]),r=1;r<30;++r)for(var a=n[r];a<n[r+1];++a)i[a]=a-n[r]<<5|r;return{b:n,r:i}},S2=x2(v2,2),C2=S2.b,w2=S2.r;C2[28]=258,w2[258]=28;var T2=x2(y2,0),E2=T2.b;T2.r;for(var e4=new g2(32768),t4=0;t4<32768;++t4){var n4=(t4&43690)>>1|(t4&21845)<<1;n4=(n4&52428)>>2|(n4&13107)<<2,n4=(n4&61680)>>4|(n4&3855)<<4,e4[t4]=((n4&65280)>>8|(n4&255)<<8)>>1}for(var r4=(function(e,t,n){for(var r=e.length,i=0,a=new g2(t);i<r;++i)e[i]&&++a[e[i]-1];var o=new g2(t);for(i=1;i<t;++i)o[i]=o[i-1]+a[i-1]<<1;var s;if(n){s=new g2(1<<t);var c=15-t;for(i=0;i<r;++i)if(e[i])for(var l=i<<4|e[i],u=t-e[i],d=o[e[i]-1]++<<u,f=d|(1<<u)-1;d<=f;++d)s[e4[d]>>c]=l}else for(s=new g2(r),i=0;i<r;++i)e[i]&&(s[i]=e4[o[e[i]-1]++]>>15-e[i]);return s}),i4=new h2(288),t4=0;t4<144;++t4)i4[t4]=8;for(var t4=144;t4<256;++t4)i4[t4]=9;for(var t4=256;t4<280;++t4)i4[t4]=7;for(var t4=280;t4<288;++t4)i4[t4]=8;for(var a4=new h2(32),t4=0;t4<32;++t4)a4[t4]=5;var o4=r4(i4,9,1),s4=r4(a4,5,1),c4=function(e){for(var t=e[0],n=1;n<e.length;++n)e[n]>t&&(t=e[n]);return t},l4=function(e,t,n){var r=t/8|0;return(e[r]|e[r+1]<<8)>>(t&7)&n},u4=function(e,t){var n=t/8|0;return(e[n]|e[n+1]<<8|e[n+2]<<16)>>(t&7)},d4=function(e){return(e+7)/8|0},f4=function(e,t,n){return(t==null||t<0)&&(t=0),(n==null||n>e.length)&&(n=e.length),new h2(e.subarray(t,n))},p4=[`unexpected EOF`,`invalid block type`,`invalid length/literal`,`invalid distance`,`stream finished`,`no stream handler`,,`no callback`,`invalid UTF-8 data`,`extra field too long`,`date not in range 1980-2099`,`filename too long`,`stream finishing`,`invalid zip data`],m4=function(e,t,n){var r=Error(t||p4[e]);if(r.code=e,Error.captureStackTrace&&Error.captureStackTrace(r,m4),!n)throw r;return r},h4=function(e,t,n,r){var i=e.length,a=r?r.length:0;if(!i||t.f&&!t.l)return n||new h2(0);var o=!n,s=o||t.i!=2,c=t.i;o&&(n=new h2(i*3));var l=function(e){var t=n.length;if(e>t){var r=new h2(Math.max(t*2,e));r.set(n),n=r}},u=t.f||0,d=t.p||0,f=t.b||0,p=t.l,m=t.d,h=t.m,g=t.n,_=i*8;do{if(!p){u=l4(e,d,1);var v=l4(e,d+1,3);if(d+=3,!v){var y=d4(d)+4,b=e[y-4]|e[y-3]<<8,x=y+b;if(x>i){c&&m4(0);break}s&&l(f+b),n.set(e.subarray(y,x),f),t.b=f+=b,t.p=d=x*8,t.f=u;continue}if(v==1)p=o4,m=s4,h=9,g=5;else if(v==2){var S=l4(e,d,31)+257,C=l4(e,d+10,15)+4,w=S+l4(e,d+5,31)+1;d+=14;for(var T=new h2(w),E=new h2(19),D=0;D<C;++D)E[b2[D]]=l4(e,d+D*3,7);d+=C*3;for(var O=c4(E),k=(1<<O)-1,A=r4(E,O,1),D=0;D<w;){var j=A[l4(e,d,k)];d+=j&15;var y=j>>4;if(y<16)T[D++]=y;else{var M=0,N=0;for(y==16?(N=3+l4(e,d,3),d+=2,M=T[D-1]):y==17?(N=3+l4(e,d,7),d+=3):y==18&&(N=11+l4(e,d,127),d+=7);N--;)T[D++]=M}}var P=T.subarray(0,S),F=T.subarray(S);h=c4(P),g=c4(F),p=r4(P,h,1),m=r4(F,g,1)}else m4(1);if(d>_){c&&m4(0);break}}s&&l(f+131072);for(var ee=(1<<h)-1,te=(1<<g)-1,ne=d;;ne=d){var M=p[u4(e,d)&ee],re=M>>4;if((d+=M&15)>_){c&&m4(0);break}if(M||m4(2),re<256)n[f++]=re;else if(re==256){ne=d,p=null;break}else{var ie=re-254;if(re>264){var D=re-257,I=v2[D];ie=l4(e,d,(1<<I)-1)+C2[D],d+=I}var L=m[u4(e,d)&te],ae=L>>4;L||m4(3),d+=L&15;var F=E2[ae];if(ae>3){var I=y2[ae];F+=u4(e,d)&(1<<I)-1,d+=I}if(d>_){c&&m4(0);break}s&&l(f+131072);var oe=f+ie;if(f<F){var R=a-F,se=Math.min(F,oe);for(R+f<0&&m4(3);f<se;++f)n[f]=r[R+f]}for(;f<oe;++f)n[f]=n[f-F]}}t.l=p,t.p=ne,t.b=f,t.f=u,p&&(u=1,t.m=h,t.d=m,t.n=g)}while(!u);return f!=n.length&&o?f4(n,0,f):n.subarray(0,f)},g4=new h2(0),_4=function(e){(e[0]!=31||e[1]!=139||e[2]!=8)&&m4(6,`invalid gzip data`);var t=e[3],n=10;t&4&&(n+=(e[10]|e[11]<<8)+2);for(var r=(t>>3&1)+(t>>4&1);r>0;r-=!e[n++]);return n+(t&2)},v4=function(e){var t=e.length;return(e[t-4]|e[t-3]<<8|e[t-2]<<16|e[t-1]<<24)>>>0};function y4(e,t){var n=_4(e);return n+8>e.length&&m4(6,`invalid gzip data`),h4(e.subarray(n,-8),{i:2},t&&t.out||new h2(v4(e)),t&&t.dictionary)}var b4=typeof TextDecoder<`u`&&new TextDecoder;try{b4.decode(g4,{stream:!0})}catch{}function x4(e){let t=new Uint8Array(e);if(t[0]!==87||t[1]!==78||t[2]!==68)return e;let n=y4(t.subarray(4));if(t[3]===1){let e=new DataView(n.buffer).getUint32(8,!0),t=new Uint16Array(n.buffer,40,e*3);for(let e=3;e<t.length;e++)t[e]+=t[e-3]}return n.buffer}var S4={width:[427,1095],sun:[-.7844454646110535,.5861306190490723,-.20272187888622284],points:[[0,-.0897],[.0044,-.4892],[.0174,-.8989],[.0389,-1.3188],[.0686,-1.7484],[.1064,-2.1877],[.1521,-2.6362],[.2055,-3.0939],[.2665,-3.5604],[.3347,-4.0355],[.4101,-4.519],[.4924,-5.0105],[.5815,-5.5099],[.6772,-6.0169],[.7792,-6.5313],[.8874,-7.0529],[1.0017,-7.5813],[1.1218,-8.1163],[1.2475,-8.6577],[1.3787,-9.2052],[1.5151,-9.7587],[1.6566,-10.3178],[1.8029,-10.8823],[1.954,-11.4519],[2.1096,-12.0265],[2.2695,-12.6058],[2.4335,-13.1894],[2.6015,-13.7772],[2.7732,-14.369],[2.9485,-14.9645],[3.1272,-15.5633],[3.3091,-16.1654],[3.4939,-16.7704],[3.6816,-17.3782],[3.872,-17.9884],[4.0647,-18.6007],[4.2597,-19.2151],[4.4568,-19.8312],[4.6558,-20.4487],[4.8565,-21.0675],[5.0586,-21.6873],[5.2621,-22.3078],[5.4667,-22.9288],[5.6722,-23.55],[5.8785,-24.1712],[6.0854,-24.7922],[6.2926,-25.4127],[6.5,-26.0325],[6.7074,-26.6513],[6.9146,-27.2688],[7.1215,-27.8849],[7.3278,-28.4993],[7.5333,-29.1116],[7.7379,-29.7218],[7.9414,-30.3296],[8.1435,-30.9346],[8.3442,-31.5367],[8.5432,-32.1355],[8.7403,-32.731],[8.9353,-33.3228],[9.128,-33.9106],[9.3184,-34.4942],[9.5061,-35.0735],[9.6909,-35.6481],[9.8728,-36.2177],[10.0515,-36.7822],[10.2268,-37.3413],[10.3985,-37.8948],[10.5665,-38.4423],[10.7305,-38.9837],[10.8904,-39.5187],[11.046,-40.0471],[11.1971,-40.5687],[11.3434,-41.0831],[11.4849,-41.5901],[11.6213,-42.0895],[11.7525,-42.581],[11.8782,-43.0645],[11.9983,-43.5396],[12.1126,-44.0061],[12.2208,-44.4638],[12.3228,-44.9123],[12.4185,-45.3516],[12.5076,-45.7812],[12.5899,-46.2011],[12.6653,-46.6108],[12.7335,-47.0103],[12.7945,-47.3992],[12.8479,-47.7772],[12.8936,-48.1443],[12.9314,-48.5],[12.9611,-48.85],[12.9826,-49.2],[12.9956,-49.55],[13,-49.9],[12.9992,-50.25],[12.9968,-50.6],[12.9929,-50.95],[12.9873,-51.3],[12.9803,-51.65],[12.9716,-52],[12.9615,-52.35],[12.9498,-52.7],[12.9366,-53.05],[12.9218,-53.4],[12.9056,-53.75],[12.8879,-54.1],[12.8687,-54.45],[12.848,-54.8],[12.8259,-55.15],[12.8023,-55.5],[12.7773,-55.85],[12.7508,-56.2],[12.7229,-56.55],[12.6936,-56.9],[12.6629,-57.25],[12.6308,-57.6],[12.5973,-57.95],[12.5624,-58.3],[12.5262,-58.65],[12.4886,-59],[12.4496,-59.35],[12.4093,-59.7],[12.3677,-60.05],[12.3248,-60.4],[12.2805,-60.75],[12.2349,-61.1],[12.1881,-61.45],[12.14,-61.8],[12.0905,-62.15],[12.0399,-62.5],[11.9879,-62.85],[11.9348,-63.2],[11.8804,-63.55],[11.8247,-63.9],[11.7679,-64.25],[11.7098,-64.6],[11.6506,-64.95],[11.5901,-65.3],[11.5285,-65.65],[11.4657,-66],[11.4017,-66.35],[11.3366,-66.7],[11.2704,-67.05],[11.203,-67.4],[11.1345,-67.75],[11.0649,-68.1],[10.9941,-68.45],[10.9223,-68.8],[10.8494,-69.15],[10.7754,-69.5],[10.7004,-69.85],[10.6243,-70.2],[10.5471,-70.55],[10.4689,-70.9],[10.3897,-71.25],[10.3095,-71.6],[10.2282,-71.95],[10.146,-72.3],[10.0628,-72.65],[9.9785,-73],[9.8933,-73.35],[9.8072,-73.7],[9.7201,-74.05],[9.632,-74.4],[9.5431,-74.75],[9.4532,-75.1],[9.3623,-75.45],[9.2706,-75.8],[9.178,-76.15],[9.0845,-76.5],[8.9901,-76.85],[8.8948,-77.2],[8.7987,-77.55],[8.7017,-77.9],[8.6039,-78.25],[8.5053,-78.6],[8.4058,-78.95],[8.3056,-79.3],[8.2045,-79.65],[8.1026,-80],[8,-80.35],[7.8852,-80.7],[7.7471,-81.05],[7.5867,-81.4],[7.4044,-81.75],[7.201,-82.1],[6.9773,-82.45],[6.7338,-82.8],[6.4713,-83.15],[6.1905,-83.5],[5.892,-83.85],[5.5766,-84.2],[5.2449,-84.55],[4.8976,-84.9],[4.5354,-85.25],[4.1591,-85.6],[3.7692,-85.95],[3.3666,-86.3],[2.9518,-86.65],[2.5255,-87],[2.0886,-87.35],[1.6415,-87.7],[1.1851,-88.05],[.7201,-88.4],[.247,-88.75],[-.2333,-89.1],[-.7203,-89.45],[-1.2132,-89.8],[-1.7113,-90.15],[-2.2139,-90.5],[-2.7204,-90.85],[-3.23,-91.2],[-3.7421,-91.55],[-4.256,-91.9],[-4.7709,-92.25],[-5.2863,-92.6],[-5.8014,-92.95],[-6.3155,-93.3],[-6.8279,-93.65],[-7.3379,-94],[-7.8449,-94.35],[-8.3481,-94.7],[-8.847,-95.05],[-9.3407,-95.4],[-9.8285,-95.75],[-10.3099,-96.1],[-10.7841,-96.45],[-11.2504,-96.8],[-11.7081,-97.15],[-12.1566,-97.5],[-12.5951,-97.85],[-13.023,-98.2],[-13.4395,-98.55],[-13.844,-98.9],[-14.2358,-99.25],[-14.6142,-99.6],[-14.9786,-99.95],[-15.3281,-100.3],[-15.6621,-100.65],[-15.98,-101],[-16.2811,-101.35],[-16.5646,-101.7],[-16.8299,-102.05],[-17.0762,-102.4],[-17.303,-102.75],[-17.5094,-103.1],[-17.6948,-103.45],[-17.8586,-103.8],[-18,-104.15],[-18.1297,-104.5],[-18.2586,-104.85],[-18.3868,-105.2],[-18.5141,-105.55],[-18.6405,-105.9],[-18.7658,-106.25],[-18.89,-106.6],[-19.0131,-106.95],[-19.1348,-107.3],[-19.2552,-107.65],[-19.3741,-108],[-19.4915,-108.35],[-19.6073,-108.7],[-19.7214,-109.05],[-19.8338,-109.4],[-19.9442,-109.75],[-20.0527,-110.1],[-20.1592,-110.45],[-20.2636,-110.8],[-20.3657,-111.15],[-20.4656,-111.5],[-20.5632,-111.85],[-20.6583,-112.2],[-20.7508,-112.55],[-20.8408,-112.9],[-20.928,-113.25],[-21.0125,-113.6],[-21.0941,-113.95],[-21.1728,-114.3],[-21.2484,-114.65],[-21.321,-115],[-21.3903,-115.35],[-21.4564,-115.7],[-21.5191,-116.05],[-21.5784,-116.4],[-21.6341,-116.75],[-21.6862,-117.1],[-21.7347,-117.45],[-21.7793,-117.8],[-21.8201,-118.15],[-21.857,-118.5],[-21.8898,-118.85],[-21.9186,-119.2],[-21.9431,-119.55],[-21.9634,-119.9],[-21.9793,-120.25],[-21.9907,-120.6],[-21.9977,-120.95],[-22,-121.3],[-21.9841,-121.65],[-21.9372,-122],[-21.8601,-122.35],[-21.7538,-122.7],[-21.6192,-123.05],[-21.4573,-123.4],[-21.2691,-123.75],[-21.0555,-124.1],[-20.8174,-124.45],[-20.5558,-124.8],[-20.2716,-125.15],[-19.9658,-125.5],[-19.6393,-125.85],[-19.2932,-126.2],[-18.9282,-126.55],[-18.5454,-126.9],[-18.1457,-127.25],[-17.7301,-127.6],[-17.2995,-127.95],[-16.8549,-128.3],[-16.3972,-128.65],[-15.9273,-129],[-15.4462,-129.35],[-14.9549,-129.7],[-14.4543,-130.05],[-13.9454,-130.4],[-13.429,-130.75],[-12.9062,-131.1],[-12.3778,-131.45],[-11.845,-131.8],[-11.3084,-132.15],[-10.7693,-132.5],[-10.2284,-132.85],[-9.6867,-133.2],[-9.1452,-133.55],[-8.6049,-133.9],[-8.0666,-134.25],[-7.5313,-134.6],[-7,-134.95],[-6.4528,-135.3],[-5.8701,-135.65],[-5.2529,-136],[-4.6022,-136.35],[-3.9192,-136.7],[-3.2049,-137.05],[-2.4605,-137.4],[-1.687,-137.75],[-.8854,-138.1],[-.0569,-138.45],[.7975,-138.8],[1.6766,-139.15],[2.5794,-139.5],[3.5049,-139.85],[4.4519,-140.2],[5.4193,-140.55],[6.4061,-140.9],[7.4113,-141.25],[8.4336,-141.6],[9.4721,-141.95],[10.5256,-142.3],[11.5931,-142.65],[12.6735,-143],[13.7657,-143.35],[14.8687,-143.7],[15.9813,-144.05],[17.1025,-144.4],[18.2311,-144.75],[19.3662,-145.1],[20.5066,-145.45],[21.6513,-145.8],[22.7991,-146.15],[23.9491,-146.5],[25.1,-146.85],[26.2509,-147.2],[27.4006,-147.55],[28.5481,-147.9],[29.6923,-148.25],[30.8321,-148.6],[31.9665,-148.95],[33.0942,-149.3],[34.2144,-149.65],[35.3258,-150],[36.4275,-150.35],[37.5182,-150.7],[38.5971,-151.05],[39.6629,-151.4],[40.7145,-151.75],[41.751,-152.1],[42.7712,-152.45],[43.7741,-152.8],[44.7585,-153.15],[45.7234,-153.5],[46.6678,-153.85],[47.5904,-154.2],[48.4903,-154.55],[49.3664,-154.9],[50.2175,-155.25],[51.0426,-155.6],[51.8407,-155.95],[52.6106,-156.3],[53.3513,-156.65],[54.0616,-157],[54.7406,-157.35],[55.3871,-157.7],[56,-158.05],[56.5976,-158.4],[57.1984,-158.75],[57.8021,-159.1],[58.4082,-159.45],[59.0163,-159.8],[59.6259,-160.15],[60.2367,-160.5],[60.8482,-160.85],[61.46,-161.2],[62.0715,-161.55],[62.6825,-161.9],[63.2925,-162.25],[63.9011,-162.6],[64.5077,-162.95],[65.1121,-163.3],[65.7137,-163.65],[66.3121,-164],[66.907,-164.35],[67.4978,-164.7],[68.0842,-165.05],[68.6656,-165.4],[69.2418,-165.75],[69.8122,-166.1],[70.3765,-166.45],[70.9341,-166.8],[71.4848,-167.15],[72.0279,-167.5],[72.5632,-167.85],[73.0901,-168.2],[73.6083,-168.55],[74.1173,-168.9],[74.6167,-169.25],[75.1061,-169.6],[75.585,-169.95],[76.053,-170.3],[76.5097,-170.65],[76.9546,-171],[77.3873,-171.35],[77.8074,-171.7],[78.2145,-172.05],[78.6081,-172.4],[78.9877,-172.75],[79.3531,-173.1],[79.7037,-173.45],[80.0391,-173.8],[80.3589,-174.15],[80.6626,-174.5],[80.9498,-174.85],[81.2201,-175.2],[81.4731,-175.55],[81.7083,-175.9],[81.9253,-176.25],[82.1237,-176.6],[82.3031,-176.95],[82.4629,-177.3],[82.6028,-177.65],[82.7224,-178],[82.8212,-178.35],[82.8988,-178.7],[82.9547,-179.05],[82.9886,-179.4],[83,-179.75],[82.9984,-180.1],[82.9938,-180.45],[82.9861,-180.8],[82.9754,-181.15],[82.9618,-181.5],[82.9452,-181.85],[82.9257,-182.2],[82.9033,-182.55],[82.8781,-182.9],[82.8501,-183.25],[82.8193,-183.6],[82.7859,-183.95],[82.7497,-184.3],[82.7109,-184.65],[82.6695,-185],[82.6254,-185.35],[82.5789,-185.7],[82.5298,-186.05],[82.4783,-186.4],[82.4243,-186.75],[82.3679,-187.1],[82.3092,-187.45],[82.2481,-187.8],[82.1848,-188.15],[82.1192,-188.5],[82.0513,-188.85],[81.9813,-189.2],[81.9091,-189.55],[81.8348,-189.9],[81.7585,-190.25],[81.68,-190.6],[81.5996,-190.95],[81.5172,-191.3],[81.4329,-191.65],[81.3467,-192],[81.2586,-192.35],[81.1687,-192.7],[81.077,-193.05],[80.9836,-193.4],[80.8884,-193.75],[80.7915,-194.1],[80.693,-194.45],[80.5929,-194.8],[80.4912,-195.15],[80.388,-195.5],[80.2832,-195.85],[80.177,-196.2],[80.0694,-196.55],[79.9603,-196.9],[79.8499,-197.25],[79.7382,-197.6],[79.6252,-197.95],[79.5109,-198.3],[79.3954,-198.65],[79.2787,-199],[79.1609,-199.35],[79.042,-199.7],[78.922,-200.05],[78.801,-200.4],[78.6789,-200.75],[78.5559,-201.1],[78.432,-201.45],[78.3071,-201.8],[78.1814,-202.15],[78.0549,-202.5],[77.9276,-202.85],[77.7995,-203.2],[77.6708,-203.55],[77.5413,-203.9],[77.4112,-204.25],[77.2805,-204.6],[77.1492,-204.95],[77.0174,-205.3],[76.8851,-205.65],[76.7523,-206],[76.6191,-206.35],[76.4854,-206.7],[76.3515,-207.05],[76.2172,-207.4],[76.0826,-207.75],[75.9478,-208.1],[75.8127,-208.45],[75.6775,-208.8],[75.5422,-209.15],[75.4067,-209.5],[75.2712,-209.85],[75.1356,-210.2],[75,-210.55],[74.8617,-210.9],[74.7179,-211.25],[74.5688,-211.6],[74.4143,-211.95],[74.2546,-212.3],[74.0897,-212.65],[73.9196,-213],[73.7445,-213.35],[73.5644,-213.7],[73.3794,-214.05],[73.1894,-214.4],[72.9947,-214.75],[72.7952,-215.1],[72.591,-215.45],[72.3822,-215.8],[72.1689,-216.15],[71.951,-216.5],[71.7287,-216.85],[71.5021,-217.2],[71.2712,-217.55],[71.036,-217.9],[70.7966,-218.25],[70.5531,-218.6],[70.3056,-218.95],[70.0541,-219.3],[69.7987,-219.65],[69.5394,-220],[69.2764,-220.35],[69.0096,-220.7],[68.7391,-221.05],[68.4651,-221.4],[68.1875,-221.75],[67.9064,-222.1],[67.6219,-222.45],[67.3341,-222.8],[67.043,-223.15],[66.7486,-223.5],[66.4511,-223.85],[66.1506,-224.2],[65.847,-224.55],[65.5404,-224.9],[65.2309,-225.25],[64.9186,-225.6],[64.6035,-225.95],[64.2857,-226.3],[63.9653,-226.65],[63.6423,-227],[63.3168,-227.35],[62.9888,-227.7],[62.6584,-228.05],[62.3257,-228.4],[61.9907,-228.75],[61.6536,-229.1],[61.3143,-229.45],[60.9729,-229.8],[60.6295,-230.15],[60.2842,-230.5],[59.937,-230.85],[59.5879,-231.2],[59.2371,-231.55],[58.8847,-231.9],[58.5306,-232.25],[58.1749,-232.6],[57.8178,-232.95],[57.4592,-233.3],[57.0992,-233.65],[56.7379,-234],[56.3754,-234.35],[56.0117,-234.7],[55.6469,-235.05],[55.2811,-235.4],[54.9142,-235.75],[54.5464,-236.1],[54.1778,-236.45],[53.8083,-236.8],[53.4382,-237.15],[53.0673,-237.5],[52.6959,-237.85],[52.3239,-238.2],[51.9514,-238.55],[51.5785,-238.9],[51.2053,-239.25],[50.8318,-239.6],[50.458,-239.95],[50.0841,-240.3],[49.7101,-240.65],[49.3361,-241],[48.9621,-241.35],[48.5882,-241.7],[48.2144,-242.05],[47.8409,-242.4],[47.4676,-242.75],[47.0947,-243.1],[46.7222,-243.45],[46.3502,-243.8],[45.9788,-244.15],[45.6079,-244.5],[45.2377,-244.85],[44.8682,-245.2],[44.4995,-245.55],[44.1317,-245.9],[43.7648,-246.25],[43.3989,-246.6],[43.0341,-246.95],[42.6703,-247.3],[42.3078,-247.65],[41.9465,-248],[41.5864,-248.35],[41.2278,-248.7],[40.8706,-249.05],[40.5149,-249.4],[40.1607,-249.75],[39.8082,-250.1],[39.4573,-250.45],[39.1082,-250.8],[38.7609,-251.15],[38.4155,-251.5],[38.0721,-251.85],[37.7306,-252.2],[37.3912,-252.55],[37.054,-252.9],[36.7189,-253.25],[36.3861,-253.6],[36.0556,-253.95],[35.7276,-254.3],[35.4019,-254.65],[35.0788,-255],[34.7583,-255.35],[34.4404,-255.7],[34.1252,-256.05],[33.8128,-256.4],[33.5032,-256.75],[33.1965,-257.1],[32.8928,-257.45],[32.5921,-257.8],[32.2945,-258.15],[32,-258.5],[31.7072,-258.85],[31.4144,-259.2],[31.1216,-259.55],[30.829,-259.9],[30.5363,-260.25],[30.2437,-260.6],[29.9512,-260.95],[29.6587,-261.3],[29.3663,-261.65],[29.0739,-262],[28.7816,-262.35],[28.4893,-262.7],[28.1971,-263.05],[27.9049,-263.4],[27.6128,-263.75],[27.3207,-264.1],[27.0287,-264.45],[26.7367,-264.8],[26.4448,-265.15],[26.153,-265.5],[25.8612,-265.85],[25.5694,-266.2],[25.2777,-266.55],[24.9861,-266.9],[24.6945,-267.25],[24.403,-267.6],[24.1115,-267.95],[23.8201,-268.3],[23.5287,-268.65],[23.2374,-269]]},C4=1.25,w4=65535,T4=2**-24,E4=Symbol(`SKIP_GENERATION`),e3={strategy:0,maxDepth:40,targetLeafSize:10,useSharedArrayBuffer:!1,setBoundingBox:!0,onProgress:null,indirect:!1,verbose:!0,range:null,[E4]:!1};function t3(e,t,n){return n.min.x=t[e],n.min.y=t[e+1],n.min.z=t[e+2],n.max.x=t[e+3],n.max.y=t[e+4],n.max.z=t[e+5],n}function n3(e){let t=-1,n=-1/0;for(let r=0;r<3;r++){let i=e[r+3]-e[r];i>n&&(n=i,t=r)}return t}function r3(e,t,n){for(let r=0;r<3;r++){let i=t[e+2*r],a=t[e+2*r+1],o=i-a,s=i+a;o<n[r]&&(n[r]=o),s>n[r+3]&&(n[r+3]=s)}}function i3(e){let t=e[3]-e[0],n=e[4]-e[1],r=e[5]-e[2];return 2*(t*n+n*r+r*t)}function a3(e,t){return t[e+15]===w4}function o3(e,t){return t[e+6]}function s3(e,t){return t[e+14]}function c3(e){return e+8}function l3(e,t){return e+t[e+6]*8}function u3(e,t){return t[e+7]}function d3(e){return e}function f3(e,t,n,r,i){let a=1/0,o=1/0,s=1/0,c=-1/0,l=-1/0,u=-1/0,d=1/0,f=1/0,p=1/0,m=-1/0,h=-1/0,g=-1/0,_=e.offset||0;for(let r=(t-_)*6,i=(t+n-_)*6;r<i;r+=6){let t=e[r+0],n=e[r+1],i=t-n,_=t+n;i<a&&(a=i),_>c&&(c=_),t<d&&(d=t),t>m&&(m=t);let v=e[r+2],y=e[r+3],b=v-y,x=v+y;b<o&&(o=b),x>l&&(l=x),v<f&&(f=v),v>h&&(h=v);let S=e[r+4],C=e[r+5],w=S-C,T=S+C;w<s&&(s=w),T>u&&(u=T),S<p&&(p=S),S>g&&(g=S)}r[0]=a,r[1]=o,r[2]=s,r[3]=c,r[4]=l,r[5]=u,i[0]=d,i[1]=f,i[2]=p,i[3]=m,i[4]=h,i[5]=g}var p3=8,m3=8,h3=new Int32Array(p3),g3=new Float32Array(48),_3=new Float32Array(48),v3=new Float32Array(6),y3=new Float32Array(6),b3=new Int32Array(m3),x3=new Float32Array(48);function S3(e,t,n,r){for(let i=0;i<3;i++){let a=t[e+2*i],o=t[e+2*i+1],s=a-o,c=a+o;s<n[r+i]&&(n[r+i]=s),c>n[r+i+3]&&(n[r+i+3]=c)}}function C3(e,t){let n=e[t+3]-e[t],r=e[t+4]-e[t+1],i=e[t+5]-e[t+2];return 2*(n*r+r*i+i*n)}function w3(e,t,n,r,i,a){let o=-1,s=0;if(a===0)(o=n3(t))!==-1&&(s=(t[o]+t[o+3])/2);else if(a===1)(o=n3(e))!==-1&&(s=T3(n,r,i,o));else if(a===2){let a=i3(e),c=C4*i,l=n.offset||0,u=(r-l)*6,d=(r+i-l)*6;for(let e=0;e<3;e++){let r=t[e],l=(t[e+3]-r)/p3;if(i<m3){for(let t=0;t<i;t++){let r=u+t*6,i=n[r+2*e],a=t;for(;a>0&&n[b3[a-1]+2*e]>i;)b3[a]=b3[a-1],a--;b3[a]=r}for(let e=0;e<3;e++)v3[e]=1/0,v3[e+3]=-1/0,y3[e]=1/0,y3[e+3]=-1/0;for(let e=i-1;e>=0;e--)r3(b3[e],n,y3),x3.set(y3,e*6);for(let t=0;t<i-1;t++){r3(b3[t],n,v3);let r=n[b3[t+1]+2*e];if(n[b3[t]+2*e]===r)continue;let l=t+1,u=i-l,d=i3(v3)/a,f=C3(x3,l*6)/a,p=1+C4*(d*l+f*u);p<c&&(o=e,c=p,s=r)}}else{for(let e=0;e<p3;e++){h3[e]=0;for(let t=0;t<3;t++)g3[e*6+t]=1/0,g3[e*6+t+3]=-1/0}for(let t=u;t<d;t+=6){let i=~~((n[t+2*e]-r)/l);i>=p3&&(i=7),h3[i]++,S3(t,n,g3,i*6)}for(let e=0;e<6;e++)_3[42+e]=g3[42+e];for(let e=6;e>=0;e--){let t=e*6,n=t+6;for(let e=0;e<3;e++)_3[t+e]=Math.min(g3[t+e],_3[n+e]),_3[t+e+3]=Math.max(g3[t+e+3],_3[n+e+3])}let t=0;for(let n=0;n<7;n++){let u=n*6,d=h3[n];if(d!==0)for(let e=0;e<3;e++)t===0?(v3[e]=g3[u+e],v3[e+3]=g3[u+e+3]):(v3[e]=Math.min(v3[e],g3[u+e]),v3[e+3]=Math.max(v3[e+3],g3[u+e+3]));t+=d;let f=0,p=0;t!==0&&(f=i3(v3)/a);let m=i-t;m!==0&&(p=C3(_3,u+6)/a);let h=1+C4*(f*t+p*m);h<c&&(o=e,c=h,s=r+l+n*l)}}}}else typeof a==`function`?{axis:o,pos:s}=a(e,t,n,r,i,n.offset):console.warn(`BVH: Invalid build strategy value ${a} used.`);return{axis:o,pos:s}}function T3(e,t,n,r){let i=0,a=e.offset;for(let o=t,s=t+n;o<s;o++)i+=e[(o-a)*6+r*2];return i/n}function E3(e,t,n,r,i,a){let o=r,s=r+i-1,c=a.pos,l=a.axis*2,u=n.offset||0;for(;;){for(;o<=s&&n[(o-u)*6+l]<c;)o++;for(;o<=s&&n[(s-u)*6+l]>=c;)s--;if(o<s){for(let n=0;n<t;n++){let r=e[o*t+n];e[o*t+n]=e[s*t+n],e[s*t+n]=r}for(let e=0;e<6;e++){let t=o-u,r=s-u,i=n[t*6+e];n[t*6+e]=n[r*6+e],n[r*6+e]=i}o++,s--}else return o}}var e6=2**32,t6=new Float32Array(6),n6=new Float32Array(6);function r6(e,t,n,r,i,a){let{maxDepth:o,verbose:s,targetLeafSize:c,_strictLeafSize:l=1/0,strategy:u,onProgress:d,useSharedArrayBuffer:f=!1}=i,p=e.primitiveBuffer,m=e.primitiveBufferStride,h=new(f?SharedArrayBuffer:ArrayBuffer)(32*Math.max(1,2*Math.ceil(r)-1)),g=new Float32Array(h),_=new Uint32Array(h),v=new Uint16Array(h),y=0,b=!1;return f3(t,n,r,t6,n6),S(n,r,0),h.slice(0,y*32);function x(e,t,n){let r=e*2;_[e+6]=t,v[r+14]=n,v[r+15]=w4,function(e){d&&d((e-a.offset)/a.count)}(t+n)}function S(e,n,r){let i=y++,a=i*8;g.set(t6,a),!b&&r>=o&&(b=!0,s&&console.warn(`BVH: Max depth of ${o} reached when generating BVH. Consider increasing maxDepth.`));let d=n>l;if(n<=c&&!d||r>=o){x(a,e,n);return}let f=w3(t6,n6,t,e,n,u),h=f.axis===-1?-1:E3(p,m,t,e,n,f);if(f.axis===-1||h===e||h===e+n){if(!d){x(a,e,n);return}f.axis=Math.max(0,n3(t6)),h=e+Math.max(1,Math.floor(n/2))}_[a+7]=f.axis;let v=h-e;f3(t,e,v,t6,n6),S(e,v,r+1);let C=y-i;if(C>e6)throw Error(`MeshBVH: Cannot store relative child node offset greater than 32 bits.`);_[a+6]=C;let w=n-v;f3(t,h,w,t6,n6),S(h,w,r+1)}}function i6(e,t){let n=e.getRootRanges(t.range),r=n[0],i=n[n.length-1],a={offset:r.offset,count:i.offset+i.count-r.offset},o=new Float32Array(6*a.count);o.offset=a.offset,e.computePrimitiveBounds(a.offset,a.count,o),e._roots=n.map(n=>r6(e,o,n.offset,n.count,t,a))}var a6=class{constructor(e){this._getNewPrimitive=e,this._primitives=[]}getPrimitive(){let e=this._primitives;return e.length===0?this._getNewPrimitive():e.pop()}releasePrimitive(e){this._primitives.push(e)}},o6=new class{constructor(){this.float32Array=null,this.uint16Array=null,this.uint32Array=null;let e=[],t=null;this.setBuffer=n=>{t&&e.push(t),t=n,this.float32Array=new Float32Array(n),this.uint16Array=new Uint16Array(n),this.uint32Array=new Uint32Array(n)},this.clearBuffer=()=>{t=null,this.float32Array=null,this.uint16Array=null,this.uint32Array=null,e.length!==0&&this.setBuffer(e.pop())}}},s6,c6,l6=[],u6=new a6(()=>new rl);function d6(e,t,n,r,i,a){s6=u6.getPrimitive(),c6=u6.getPrimitive(),l6.push(s6,c6),o6.setBuffer(e._roots[t]);let o=f6(0,e.geometry,n,r,i,a);o6.clearBuffer(),u6.releasePrimitive(s6),u6.releasePrimitive(c6),l6.pop(),l6.pop();let s=l6.length;return s>0&&(c6=l6[s-1],s6=l6[s-2]),o}function f6(e,t,n,r,i=null,a=0,o=0){let{float32Array:s,uint16Array:c,uint32Array:l}=o6,u=e*2;if(a3(u,c)){let t=o3(e,l),n=s3(u,c);return t3(d3(e),s,s6),r(t,n,!1,o,a+e/8,s6)}{let u=c3(e),d=l3(e,l),f=u,p=d,m,h,g,_;if(i&&(g=s6,_=c6,t3(d3(f),s,g),t3(d3(p),s,_),m=i(g),(h=i(_))<m)){f=d,p=u;let e=m;m=h,h=e,g=_}g||(g=s6,t3(d3(f),s,g));let v=a3(f*2,c),y=n(g,v,m,o+1,a+f/8),b;if(y===2){let e=w(f);b=r(e,T(f)-e,!0,o+1,a+f/8,g)}else b=y&&f6(f,t,n,r,i,a,o+1);if(b)return!0;_=c6,t3(d3(p),s,_);let x=a3(p*2,c),S=n(_,x,h,o+1,a+p/8),C;if(S===2){let e=w(p);C=r(e,T(p)-e,!0,o+1,a+p/8,_)}else C=S&&f6(p,t,n,r,i,a,o+1);return!!C;function w(e){let{uint16Array:t,uint32Array:n}=o6,r=e*2;for(;!a3(r,t);)e=c3(e),r=e*2;return o3(e,n)}function T(e){let{uint16Array:t,uint32Array:n}=o6,r=e*2;for(;!a3(r,t);)e=l3(e,n),r=e*2;return o3(e,n)+s3(r,t)}}}var p6=new o6.constructor,m6=new o6.constructor,h6=new a6(()=>new rl),g6=new rl,_6=new rl,v6=new rl,y6=new rl,b6=!1;function x6(e,t,n,r){if(b6)throw Error(`MeshBVH: Recursive calls to bvhcast not supported.`);b6=!0;let i=e._roots,a=t._roots,o,s=0,c=0,l=new X().copy(n).invert();for(let e=0,t=i.length;e<t;e++){p6.setBuffer(i[e]),c=0;let t=h6.getPrimitive();t3(d3(0),p6.float32Array,t),t.applyMatrix4(l);for(let e=0,i=a.length;e<i&&(m6.setBuffer(a[e]),o=S6(0,0,n,l,r,s,c,0,0,t),m6.clearBuffer(),c+=a[e].byteLength/32,!o);e++);if(h6.releasePrimitive(t),p6.clearBuffer(),s+=i[e].byteLength/32,o)break}return b6=!1,o}function S6(e,t,n,r,i,a=0,o=0,s=0,c=0,l=null,u=!1){let d,f;u?(d=m6,f=p6):(d=p6,f=m6);let p=d.float32Array,m=d.uint32Array,h=d.uint16Array,g=f.float32Array,_=f.uint32Array,v=f.uint16Array,y=e*2,b=t*2,x=a3(y,h),S=a3(b,v),C=!1;if(S&&x)C=u?i(o3(t,_),s3(t*2,v),o3(e,m),s3(e*2,h),c,o+t/8,s,a+e/8):i(o3(e,m),s3(e*2,h),o3(t,_),s3(t*2,v),s,a+e/8,c,o+t/8);else if(S){let l=h6.getPrimitive();t3(d3(t),g,l),l.applyMatrix4(n);let d=c3(e),f=l3(e,m);t3(d3(d),p,g6),t3(d3(f),p,_6);let h=l.intersectsBox(g6),_=l.intersectsBox(_6);C=h&&S6(t,d,r,n,i,o,a,c,s+1,l,!u)||_&&S6(t,f,r,n,i,o,a,c,s+1,l,!u),h6.releasePrimitive(l)}else{let d=c3(t),f=l3(t,_);t3(d3(d),g,v6),t3(d3(f),g,y6);let h=l.intersectsBox(v6),v=l.intersectsBox(y6);if(h&&v)C=S6(e,d,n,r,i,a,o,s,c+1,l,u)||S6(e,f,n,r,i,a,o,s,c+1,l,u);else if(h){if(x)C=S6(e,d,n,r,i,a,o,s,c+1,l,u);else{let t=h6.getPrimitive();t.copy(v6).applyMatrix4(n);let l=c3(e),f=l3(e,m);t3(d3(l),p,g6),t3(d3(f),p,_6);let h=t.intersectsBox(g6),g=t.intersectsBox(_6);C=h&&S6(d,l,r,n,i,o,a,c,s+1,t,!u)||g&&S6(d,f,r,n,i,o,a,c,s+1,t,!u),h6.releasePrimitive(t)}}else if(v){if(x)C=S6(e,f,n,r,i,a,o,s,c+1,l,u);else{let t=h6.getPrimitive();t.copy(y6).applyMatrix4(n);let l=c3(e),d=l3(e,m);t3(d3(l),p,g6),t3(d3(d),p,_6);let h=t.intersectsBox(g6),g=t.intersectsBox(_6);C=h&&S6(f,l,r,n,i,o,a,c,s+1,t,!u)||g&&S6(f,d,r,n,i,o,a,c,s+1,t,!u),h6.releasePrimitive(t)}}}return C}var C6=new class{constructor(){let e=null,t=null,n=null,r=!1;this.root=null,this.buffer=null,this.uint32Array=null,this.uint16Array=null,this.setBVH=(i,a)=>{if(r)throw Error(`BVHTraversalHelper: cannot call setBVH during an active traversal.`);this.root=a,this.buffer=e=i._roots[a],this.uint16Array=n=new Uint16Array(e),this.uint32Array=t=new Uint32Array(e)},this.reset=()=>{this.root=null,this.buffer=e=null,this.uint16Array=n=null,this.uint32Array=t=null},this.getRangeStart=e=>{let r=e*2;for(;!a3(r,n);)e=c3(e),r=e*2;return o3(e,t)},this.getRangeEnd=e=>{let r=e*2;for(;!a3(r,n);)e=l3(e,t),r=e*2;return o3(e,t)+s3(r,n)};let i=(e,r,a)=>{let o=a3(r*2,n);if(!e(a,o,r)&&!o){let n=c3(r),o=l3(r,t);i(e,n,a+1),i(e,o,a+1)}};this.traverseBuffer=e=>{if(r)throw Error(`BVHTraversalHelper: cannot start a traversal during an active traversal.`);r=!0;try{i(e,0,0)}finally{r=!1}},this.traverse=r=>{this.traverseBuffer((i,a,o)=>{if(a){let s=o*2,c=t[o+6],l=n[s+14];return r(i,a,new Float32Array(e,o*4,6),c,l)}{let n=u3(o,t);return r(i,a,new Float32Array(e,o*4,6),n)}})}}},w6=new rl,T6=new Float32Array(6);typeof window<`u`&&(window.__THREE_MESH_BVH__?console.warn(`three-mesh-bvh: Multiple instances of three-mesh-bvh being imported.`):window.__THREE_MESH_BVH__=`0.10.1`);var E6=class{constructor(){this._roots=null,this.primitiveBuffer=null,this.primitiveBufferStride=null}init(e){e={...e3,...e},i6(this,e)}getRootRanges(){throw Error(`BVH: getRootRanges() not implemented`)}writePrimitiveBounds(){throw Error(`BVH: writePrimitiveBounds() not implemented`)}writePrimitiveRangeBounds(e,t,n,r){let i=1/0,a=1/0,o=1/0,s=-1/0,c=-1/0,l=-1/0;for(let n=e,r=e+t;n<r;n++){this.writePrimitiveBounds(n,T6,0);let[e,t,r,u,d,f]=T6;e<i&&(i=e),u>s&&(s=u),t<a&&(a=t),d>c&&(c=d),r<o&&(o=r),f>l&&(l=f)}return n[r+0]=i,n[r+1]=a,n[r+2]=o,n[r+3]=s,n[r+4]=c,n[r+5]=l,n}computePrimitiveBounds(e,t,n){let r=n.offset||0;for(let i=e,a=e+t;i<a;i++){this.writePrimitiveBounds(i,T6,0);let[e,t,a,o,s,c]=T6,l=(e+o)/2,u=(t+s)/2,d=(a+c)/2,f=(o-e)/2,p=(s-t)/2,m=(c-a)/2,h=(i-r)*6;n[h+0]=l,n[h+1]=f+(Math.abs(l)+f)*T4,n[h+2]=u,n[h+3]=p+(Math.abs(u)+p)*T4,n[h+4]=d,n[h+5]=m+(Math.abs(d)+m)*T4}return n}shiftPrimitiveOffsets(e){let t=this._indirectBuffer;if(t){if(t.BYTES_PER_ELEMENT===2&&t.some(t=>t+e>=2**16)){let e=t.buffer.constructor;(t=new Uint32Array(new e(4*t.length))).set(this._indirectBuffer),this._indirectBuffer=t}for(let n=0,r=t.length;n<r;n++)t[n]+=e}else{let t=this._roots;for(let n=0;n<t.length;n++){let r=t[n],i=new Uint32Array(r),a=new Uint16Array(r),o=r.byteLength/32;for(let t=0;t<o;t++){let n=8*t;a3(2*n,a)&&(i[n+6]+=e)}}}}traverse(e,t=0){C6.setBVH(this,t),C6.traverse(e),C6.reset()}refit(){let e=this._roots;for(let t=0,n=e.length;t<n;t++){let n=e[t],r=new Uint32Array(n),i=new Uint16Array(n),a=new Float32Array(n),o=n.byteLength/32;for(let e=o-1;e>=0;e--){let t=e*8,n=t*2;if(a3(n,i)){let e=o3(t,r),o=s3(n,i);this.writePrimitiveRangeBounds(e,o,T6,0),a.set(T6,t)}else{let e=c3(t),n=l3(t,r);for(let r=0;r<3;r++){let i=a[e+r],o=a[e+r+3],s=a[n+r],c=a[n+r+3];a[t+r]=i<s?i:s,a[t+r+3]=o>c?o:c}}}}}getBoundingBox(e){return e.makeEmpty(),this._roots.forEach(t=>{t3(0,new Float32Array(t),w6),e.union(w6)}),e}shapecast(e){let{boundsTraverseOrder:t,intersectsBounds:n,intersectsRange:r,intersectsPrimitive:i,scratchPrimitive:a,iterate:o}=e;if(r&&i){let e=r;r=(t,n,r,s,c)=>e(t,n,r,s,c)?!0:o(t,n,this,i,r,s,a)}else r||=i?(e,t,n,r)=>o(e,t,this,i,n,r,a):(e,t,n)=>n;let s=!1,c=0,l=this._roots;for(let e=0,i=l.length;e<i;e++){let i=l[e];if(s=d6(this,e,n,r,t,c))break;c+=i.byteLength/32}return s}bvhcast(e,t,n){let{intersectsRanges:r}=n;return x6(this,e,t,r)}};function eb(){return typeof SharedArrayBuffer<`u`}function tb(e){return e.index?e.index.count:e.attributes.position.count}function nb(e){return tb(e)/3}function rb(e,t=ArrayBuffer){return e>65535?new Uint32Array(new t(4*e)):new Uint16Array(new t(2*e))}function ib(e,t){if(!e.index){let n=e.attributes.position.count,r=rb(n,t.useSharedArrayBuffer?SharedArrayBuffer:ArrayBuffer);e.setIndex(new xl(r,1));for(let e=0;e<n;e++)r[e]=e}}function ab(e,t,n){let r=function(e,t,n){let r=tb(e)/n,i=t||e.drawRange,a=i.start/n,o=(i.start+i.count)/n,s=Math.max(0,a),c=Math.min(r,o)-s;return{offset:Math.floor(s),count:Math.floor(c)}}(e,t,n),i=function(e,t){return e.groups.map(e=>({offset:e.start/t,count:e.count/t}))}(e,n);if(!i.length)return[r];let a=[],o=r.offset,s=r.offset+r.count,c=tb(e)/n,l=[];for(let e of i){let{offset:t,count:n}=e,r=t,i=t+(isFinite(n)?n:c-t);r<s&&i>o&&(l.push({pos:Math.max(o,r),isStart:!0}),l.push({pos:Math.min(s,i),isStart:!1}))}l.sort((e,t)=>e.pos===t.pos?e.type===`end`?-1:1:e.pos-t.pos);let u=0,d=null;for(let e of l){let t=e.pos;u!==0&&t!==d&&a.push({offset:d,count:t-d}),u+=e.isStart?1:-1,d=t}return a}function ob(e,t){let n=e[e.length-1],r=n.offset+n.count>2**16,i=e.reduce((e,t)=>e+t.count,0),a=r?4:2,o=t?new SharedArrayBuffer(i*a):new ArrayBuffer(i*a),s=r?new Uint32Array(o):new Uint16Array(o),c=0;for(let t=0;t<e.length;t++){let{offset:n,count:r}=e[t];for(let e=0;e<r;e++)s[c+e]=n+e;c+=r}return s}var sb=class extends E6{get indirect(){return!!this._indirectBuffer}get primitiveStride(){return null}get primitiveBufferStride(){return this.indirect?1:this.primitiveStride}set primitiveBufferStride(e){}get primitiveBuffer(){return this.indirect?this._indirectBuffer:this.geometry.index.array}set primitiveBuffer(e){}constructor(e,t={}){if(!e.isBufferGeometry)throw Error(`BVH: Only BufferGeometries are supported.`);if(e.index&&e.index.isInterleavedBufferAttribute)throw Error(`BVH: InterleavedBufferAttribute is not supported for the index attribute.`);if(t.useSharedArrayBuffer&&!eb())throw Error(`BVH: SharedArrayBuffer is not available.`);super(),this.geometry=e,this.resolvePrimitiveIndex=t.indirect?e=>this._indirectBuffer[e]:e=>e,this.primitiveBuffer=null,this.primitiveBufferStride=null,this._indirectBuffer=null,(t={...e3,...t})[E4]||this.init(t)}init(e){let{geometry:t,primitiveStride:n}=this;if(e.indirect){let r=ob(ab(t,e.range,n),e.useSharedArrayBuffer);this._indirectBuffer=r}else ib(t,e);super.init(e),!t.boundingBox&&e.setBoundingBox&&(t.boundingBox=this.getBoundingBox(new rl))}getRootRanges(e){return this.indirect?[{offset:0,count:this._indirectBuffer.length}]:ab(this.geometry,e,this.primitiveStride)}raycastObject3D(){throw Error(`BVH: raycastObject3D() not implemented`)}},cb=class{constructor(){this.min=1/0,this.max=-1/0}setFromPointsField(e,t){let n=1/0,r=-1/0;for(let i=0,a=e.length;i<a;i++){let a=e[i][t];n=a<n?a:n,r=a>r?a:r}this.min=n,this.max=r}setFromPoints(e,t){let n=1/0,r=-1/0;for(let i=0,a=t.length;i<a;i++){let a=t[i],o=e.dot(a);n=o<n?o:n,r=o>r?o:r}this.min=n,this.max=r}isSeparated(e){return this.min>e.max||e.min>this.max}};cb.prototype.setFromBox=(function(){let e=new J;return function(t,n){let r=n.min,i=n.max,a=1/0,o=-1/0;for(let n=0;n<=1;n++)for(let s=0;s<=1;s++)for(let c=0;c<=1;c++){e.x=r.x*n+i.x*(1-n),e.y=r.y*s+i.y*(1-s),e.z=r.z*c+i.z*(1-c);let l=t.dot(e);a=Math.min(l,a),o=Math.max(l,o)}this.min=a,this.max=o}})();var lb=(function(){let e=new J,t=new J,n=new J;return function(r,i,a){let o=r.start,s=e,c=i.start,l=t;n.subVectors(o,c),e.subVectors(r.end,r.start),t.subVectors(i.end,i.start);let u=n.dot(l),d=l.dot(s),f=l.dot(l),p=n.dot(s),m=s.dot(s)*f-d*d,h,g;h=m===0?0:(u*d-p*f)/m,g=(u+h*d)/f,a.x=h,a.y=g}})(),ub=(function(){let e=new q,t=new J,n=new J;return function(r,i,a,o){lb(r,i,e);let s=e.x,c=e.y;if(s>=0&&s<=1&&c>=0&&c<=1)r.at(s,a),i.at(c,o);else if(s>=0&&s<=1)c<0?i.at(0,o):i.at(1,o),r.closestPointToPoint(o,!0,a);else if(c>=0&&c<=1)s<0?r.at(0,a):r.at(1,a),i.closestPointToPoint(a,!0,o);else{let e,l;e=s<0?r.start:r.end,l=c<0?i.start:i.end;let u=t,d=n;if(r.closestPointToPoint(l,!0,t),i.closestPointToPoint(e,!0,n),u.distanceToSquared(l)<=d.distanceToSquared(e)){a.copy(u),o.copy(l);return}a.copy(e),o.copy(d)}}})(),db=(function(){let e=new J,t=new J,n=new pu,r=new cg;return function(i,a){let{radius:o,center:s}=i,{a:c,b:l,c:u}=a;if(r.start=c,r.end=l,r.closestPointToPoint(s,!0,e).distanceTo(s)<=o||(r.start=c,r.end=u,r.closestPointToPoint(s,!0,e).distanceTo(s)<=o)||(r.start=l,r.end=u,r.closestPointToPoint(s,!0,e).distanceTo(s)<=o))return!0;let d=a.getPlane(n);if(Math.abs(d.distanceToPoint(s))<=o){let e=d.projectPoint(s,t);if(a.containsPoint(e))return!0}return!1}})(),fb=[`x`,`y`,`z`],pb=1e-15,mb=pb*pb;function hb(e){return Math.abs(e)<pb}var gb=class extends nl{constructor(...e){super(...e),this.isExtendedTriangle=!0,this.satAxes=[,,,,].fill().map(()=>new J),this.satBounds=[,,,,].fill().map(()=>new cb),this.points=[this.a,this.b,this.c],this.plane=new pu,this.isDegenerateIntoSegment=!1,this.isDegenerateIntoPoint=!1,this.degenerateSegment=new cg,this.needsUpdate=!0}intersectsSphere(e){return db(e,this)}update(){let e=this.a,t=this.b,n=this.c,r=this.points,i=this.satAxes,a=this.satBounds,o=i[0],s=a[0];this.getNormal(o),s.setFromPoints(o,r);let c=i[1],l=a[1];c.subVectors(e,t),l.setFromPoints(c,r);let u=i[2],d=a[2];u.subVectors(t,n),d.setFromPoints(u,r);let f=i[3],p=a[3];f.subVectors(n,e),p.setFromPoints(f,r);let m=c.length(),h=u.length(),g=f.length();this.isDegenerateIntoPoint=!1,this.isDegenerateIntoSegment=!1,m<pb?h<pb||g<pb?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(e),this.degenerateSegment.end.copy(n)):h<pb?g<pb?this.isDegenerateIntoPoint=!0:(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(t),this.degenerateSegment.end.copy(e)):g<pb&&(this.isDegenerateIntoSegment=!0,this.degenerateSegment.start.copy(n),this.degenerateSegment.end.copy(t)),this.plane.setFromNormalAndCoplanarPoint(o,e),this.needsUpdate=!1}};gb.prototype.closestPointToSegment=(function(){let e=new J,t=new J,n=new cg;return function(r,i=null,a=null){this.needsUpdate&&this.update();let{start:o,end:s}=r,c=this.points,l,u=1/0;if(this.plane.distanceToPoint(o)*this.plane.distanceToPoint(s)<0&&this.plane.intersectLine(r,e)!==null&&this.containsPoint(e))return i&&i.copy(e),a&&a.copy(e),0;for(let o=0;o<3;o++){let s=(o+1)%3;n.start.copy(c[o]),n.end.copy(c[s]),ub(n,r,e,t),(l=e.distanceToSquared(t))<u&&(u=l,i&&i.copy(e),a&&a.copy(t))}return this.closestPointToPoint(o,e),(l=o.distanceToSquared(e))<u&&(u=l,i&&i.copy(e),a&&a.copy(o)),this.closestPointToPoint(s,e),(l=s.distanceToSquared(e))<u&&(u=l,i&&i.copy(e),a&&a.copy(s)),Math.sqrt(u)}})(),gb.prototype.intersectsTriangle=(function(){let e=new gb,t=new cb,n=new cb,r=new J,i=new J,a=new J,o=new J,s=new cg,c=new cg,l=new J,u=new q,d=new q;function f(e,i,a,s){let c=r;!e.isDegenerateIntoPoint&&!e.isDegenerateIntoSegment?c.copy(e.plane.normal):c.copy(i.plane.normal);let l=e.satBounds,u=e.satAxes;for(let r=1;r<4;r++){let a=l[r],s=u[r];if(t.setFromPoints(s,i.points),a.isSeparated(t)||(o.copy(c).cross(s),t.setFromPoints(o,e.points),n.setFromPoints(o,i.points),t.isSeparated(n)))return!1}let d=i.satBounds,f=i.satAxes;for(let r=1;r<4;r++){let a=d[r],s=f[r];if(t.setFromPoints(s,e.points),a.isSeparated(t)||(o.crossVectors(c,s),t.setFromPoints(o,e.points),n.setFromPoints(o,i.points),t.isSeparated(n)))return!1}return a&&(s||console.warn(`ExtendedTriangle.intersectsTriangle: Triangles are coplanar which does not support an output edge. Setting edge to 0, 0, 0.`),a.start.set(0,0,0),a.end.set(0,0,0)),!0}function p(e,t,n,r,i,a,o,s,c,l,u){let d=o/(o-s);l.x=r+(i-r)*d,u.start.subVectors(t,e).multiplyScalar(d).add(e),d=o/(o-c),l.y=r+(a-r)*d,u.end.subVectors(n,e).multiplyScalar(d).add(e)}function m(e,t,n,r,i,a,o,s,c,l,u){if(i>0)p(e.c,e.a,e.b,r,t,n,c,o,s,l,u);else if(a>0)p(e.b,e.a,e.c,n,t,r,s,o,c,l,u);else if(s*c>0||o!=0)p(e.a,e.b,e.c,t,n,r,o,s,c,l,u);else if(s!=0)p(e.b,e.a,e.c,n,t,r,s,o,c,l,u);else if(c!=0)p(e.c,e.a,e.b,r,t,n,c,o,s,l,u);else return!0;return!1}function h(e,t,n,i){let a=t.degenerateSegment,o=e.plane.distanceToPoint(a.start),s=e.plane.distanceToPoint(a.end);return hb(o)?hb(s)?f(e,t,n,i):(n&&(n.start.copy(a.start),n.end.copy(a.start)),e.containsPoint(a.start)):hb(s)?(n&&(n.start.copy(a.end),n.end.copy(a.end)),e.containsPoint(a.end)):e.plane.intersectLine(a,r)!=null&&(n&&(n.start.copy(r),n.end.copy(r)),e.containsPoint(r))}function g(e,t,n){let r=t.a;return hb(e.plane.distanceToPoint(r))&&e.containsPoint(r)?(n&&(n.start.copy(r),n.end.copy(r)),!0):!1}function _(e,t,n){let i=e.degenerateSegment,a=t.a;return i.closestPointToPoint(a,!0,r),a.distanceToSquared(r)<mb&&(n&&(n.start.copy(a),n.end.copy(a)),!0)}function v(e,t,n,o){if(e.isDegenerateIntoSegment){if(t.isDegenerateIntoSegment){let o=e.degenerateSegment,s=t.degenerateSegment,c=i,l=a;o.delta(c),s.delta(l);let u=r.subVectors(s.start,o.start),d=c.x*l.y-c.y*l.x;if(hb(d))return!1;let f=(u.x*l.y-u.y*l.x)/d,p=-(c.x*u.y-c.y*u.x)/d;return f<0||f>1||p<0||p>1?!1:hb(o.start.z+c.z*f-(s.start.z+l.z*p))?(n&&(n.start.copy(o.start).addScaledVector(c,f),n.end.copy(o.start).addScaledVector(c,f)),!0):!1}return t.isDegenerateIntoPoint?_(e,t,n):h(t,e,n,o)}if(e.isDegenerateIntoPoint)return t.isDegenerateIntoPoint?t.a.distanceToSquared(e.a)<mb&&(n&&(n.start.copy(e.a),n.end.copy(e.a)),!0):t.isDegenerateIntoSegment?_(t,e,n):g(t,e,n);if(t.isDegenerateIntoPoint)return g(e,t,n);if(t.isDegenerateIntoSegment)return h(e,t,n,o)}return function(t,n=null,r=!1){this.needsUpdate&&this.update(),t.isExtendedTriangle?t.needsUpdate&&t.update():(e.copy(t),e.update(),t=e);let o=v(this,t,n,r);if(o!==void 0)return o;let p=this.plane,h=t.plane,g=h.distanceToPoint(this.a),_=h.distanceToPoint(this.b),y=h.distanceToPoint(this.c);hb(g)&&(g=0),hb(_)&&(_=0),hb(y)&&(y=0);let b=g*_,x=g*y;if(b>0&&x>0)return!1;let S=p.distanceToPoint(t.a),C=p.distanceToPoint(t.b),w=p.distanceToPoint(t.c);hb(S)&&(S=0),hb(C)&&(C=0),hb(w)&&(w=0);let T=S*C,E=S*w;if(T>0&&E>0)return!1;i.copy(p.normal),a.copy(h.normal);let D=i.cross(a),O=0,k=Math.abs(D.x),A=Math.abs(D.y);A>k&&(k=A,O=1),Math.abs(D.z)>k&&(O=2);let j=fb[O],M=this.a[j],N=this.b[j],P=this.c[j],F=t.a[j],ee=t.b[j],te=t.c[j];if(m(this,M,N,P,b,x,g,_,y,u,s)||m(t,F,ee,te,T,E,S,C,w,d,c))return f(this,t,n,r);if(u.y<u.x){let e=u.y;u.y=u.x,u.x=e,l.copy(s.start),s.start.copy(s.end),s.end.copy(l)}if(d.y<d.x){let e=d.y;d.y=d.x,d.x=e,l.copy(c.start),c.start.copy(c.end),c.end.copy(l)}return u.y<d.x||d.y<u.x?!1:(n&&(d.x>u.x?n.start.copy(c.start):n.start.copy(s.start),d.y<u.y?n.end.copy(c.end):n.end.copy(s.end)),!0)}})(),gb.prototype.distanceToPoint=(function(){let e=new J;return function(t){return this.closestPointToPoint(t,e),t.distanceTo(e)}})(),gb.prototype.distanceToTriangle=(function(){let e=new J,t=new J,n=[`a`,`b`,`c`],r=new cg,i=new cg;return function(a,o=null,s=null){let c=o||s?r:null;if(this.intersectsTriangle(a,c,!0))return(o||s)&&(o&&c.getCenter(o),s&&c.getCenter(s)),0;let l=1/0;for(let t=0;t<3;t++){let r,i=n[t],c=a[i];this.closestPointToPoint(c,e),(r=c.distanceToSquared(e))<l&&(l=r,o&&o.copy(e),s&&s.copy(c));let u=this[i];a.closestPointToPoint(u,e),(r=u.distanceToSquared(e))<l&&(l=r,o&&o.copy(u),s&&s.copy(e))}for(let c=0;c<3;c++){let u=n[c],d=n[(c+1)%3];r.set(this[u],this[d]);for(let c=0;c<3;c++){let u=n[c],d=n[(c+1)%3];i.set(a[u],a[d]),ub(r,i,e,t);let f=e.distanceToSquared(t);f<l&&(l=f,o&&o.copy(e),s&&s.copy(t))}}return Math.sqrt(l)}})();var _b=class{constructor(e,t,n){this.isOrientedBox=!0,this.min=new J,this.max=new J,this.matrix=new X,this.invMatrix=new X,this.points=Array(8).fill().map(()=>new J),this.satAxes=[,,,].fill().map(()=>new J),this.satBounds=[,,,].fill().map(()=>new cb),this.alignedSatBounds=[,,,].fill().map(()=>new cb),this.needsUpdate=!1,e&&this.min.copy(e),t&&this.max.copy(t),n&&this.matrix.copy(n)}set(e,t,n){this.min.copy(e),this.max.copy(t),this.matrix.copy(n),this.needsUpdate=!0}copy(e){this.min.copy(e.min),this.max.copy(e.max),this.matrix.copy(e.matrix),this.needsUpdate=!0}};_b.prototype.update=function(){let e=this.matrix,t=this.min,n=this.max,r=this.points;for(let i=0;i<=1;i++)for(let a=0;a<=1;a++)for(let o=0;o<=1;o++){let s=r[+i|2*a|4*o];s.x=i?n.x:t.x,s.y=a?n.y:t.y,s.z=o?n.z:t.z,s.applyMatrix4(e)}let i=this.satBounds,a=this.satAxes,o=r[0];for(let e=0;e<3;e++){let t=a[e],n=i[e],s=r[1<<e];t.subVectors(o,s),n.setFromPoints(t,r)}let s=this.alignedSatBounds;s[0].setFromPointsField(r,`x`),s[1].setFromPointsField(r,`y`),s[2].setFromPointsField(r,`z`),this.invMatrix.copy(this.matrix).invert(),this.needsUpdate=!1},_b.prototype.intersectsBox=(function(){let e=new cb;return function(t){this.needsUpdate&&this.update();let n=t.min,r=t.max,i=this.satBounds,a=this.satAxes,o=this.alignedSatBounds;if(e.min=n.x,e.max=r.x,o[0].isSeparated(e)||(e.min=n.y,e.max=r.y,o[1].isSeparated(e))||(e.min=n.z,e.max=r.z,o[2].isSeparated(e)))return!1;for(let n=0;n<3;n++){let r=a[n],o=i[n];if(e.setFromBox(r,t),o.isSeparated(e))return!1}return!0}})(),_b.prototype.intersectsTriangle=(function(){let e=new gb,t=[,,,],n=new cb,r=new cb,i=new J;return function(a){this.needsUpdate&&this.update(),a.isExtendedTriangle?a.needsUpdate&&a.update():(e.copy(a),e.update(),a=e);let o=this.satBounds,s=this.satAxes;t[0]=a.a,t[1]=a.b,t[2]=a.c;for(let e=0;e<3;e++){let r=o[e],i=s[e];if(n.setFromPoints(i,t),r.isSeparated(n))return!1}let c=a.satBounds,l=a.satAxes,u=this.points;for(let e=0;e<3;e++){let t=c[e],r=l[e];if(n.setFromPoints(r,u),t.isSeparated(n))return!1}for(let e=0;e<3;e++){let a=s[e];for(let e=0;e<4;e++){let o=l[e];if(i.crossVectors(a,o),n.setFromPoints(i,t),r.setFromPoints(i,u),n.isSeparated(r))return!1}}return!0}})(),_b.prototype.closestPointToPoint=function(e,t){return this.needsUpdate&&this.update(),t.copy(e).applyMatrix4(this.invMatrix).clamp(this.min,this.max).applyMatrix4(this.matrix),t},_b.prototype.distanceToPoint=(function(){let e=new J;return function(t){return this.closestPointToPoint(t,e),t.distanceTo(e)}})(),_b.prototype.distanceToBox=(function(){let e=[`x`,`y`,`z`],t=Array(12).fill().map(()=>new cg),n=Array(12).fill().map(()=>new cg),r=new J,i=new J;return function(a,o=0,s=null,c=null){if(this.needsUpdate&&this.update(),this.intersectsBox(a))return(s||c)&&(a.getCenter(i),this.closestPointToPoint(i,r),a.clampPoint(r,i),s&&s.copy(r),c&&c.copy(i)),0;let l=o*o,u=a.min,d=a.max,f=this.points,p=1/0;for(let e=0;e<8;e++){let t=f[e];i.copy(t).clamp(u,d);let n=t.distanceToSquared(i);if(n<p&&(p=n,s&&s.copy(t),c&&c.copy(i),n<l))return Math.sqrt(n)}let m=0;for(let r=0;r<3;r++)for(let i=0;i<=1;i++)for(let a=0;a<=1;a++){let o=(r+1)%3,s=(r+2)%3,c=i<<o|a<<s,l=1<<r|i<<o|a<<s,p=f[c],h=f[l];t[m].set(p,h);let g=e[r],_=e[o],v=e[s],y=n[m],b=y.start,x=y.end;b[g]=u[g],b[_]=i?u[_]:d[_],b[v]=a?u[v]:d[v],x[g]=d[g],x[_]=i?u[_]:d[_],x[v]=a?u[v]:d[v],m++}for(let e=0;e<=1;e++)for(let t=0;t<=1;t++)for(let n=0;n<=1;n++){i.x=e?d.x:u.x,i.y=t?d.y:u.y,i.z=n?d.z:u.z,this.closestPointToPoint(i,r);let a=i.distanceToSquared(r);if(a<p&&(p=a,s&&s.copy(r),c&&c.copy(i),a<l))return Math.sqrt(a)}for(let e=0;e<12;e++){let a=t[e];for(let e=0;e<12;e++){ub(a,n[e],r,i);let t=r.distanceToSquared(i);if(t<p&&(p=t,s&&s.copy(r),c&&c.copy(i),t<l))return Math.sqrt(t)}}return Math.sqrt(p)}})();var vb=new class extends a6{constructor(){super(()=>new gb)}},yb=new J,bb=new J;function xb(e,t,n={},r=0,i=1/0){let a=r*r,o=i*i,s=1/0,c=null;if(e.shapecast({boundsTraverseOrder:e=>(yb.copy(t).clamp(e.min,e.max),yb.distanceToSquared(t)),intersectsBounds:(e,t,n)=>n<s&&n<o,intersectsTriangle:(e,n)=>{e.closestPointToPoint(t,yb);let r=t.distanceToSquared(yb);return r<s&&(bb.copy(yb),s=r,c=n),r<a}}),s===1/0)return null;let l=Math.sqrt(s);return n.point?n.point.copy(bb):n.point=bb.clone(),n.distance=l,n.faceIndex=c,n}var Sb=!0,Cb=new J,wb=new J,Tb=new J,Eb=new q,e8=new q,t8=new q,n8=new J,r8=new J,i8=new J,a8=new J;function o8(e,t,n,r,i,a,o,s){if((a===1?e.intersectTriangle(r,n,t,!0,i):e.intersectTriangle(t,n,r,a!==2,i))===null)return null;let c=e.origin.distanceTo(i);return c<o||c>s?null:{distance:c,point:i.clone()}}function s8(e,t,n,r,i,a,o,s,c,l,u){Cb.fromBufferAttribute(t,a),wb.fromBufferAttribute(t,o),Tb.fromBufferAttribute(t,s);let d=o8(e,Cb,wb,Tb,a8,c,l,u);if(d){if(r){Eb.fromBufferAttribute(r,a),e8.fromBufferAttribute(r,o),t8.fromBufferAttribute(r,s),d.uv=new q;let e=nl.getInterpolation(a8,Cb,wb,Tb,Eb,e8,t8,d.uv);Sb||(d.uv=e)}if(i){Eb.fromBufferAttribute(i,a),e8.fromBufferAttribute(i,o),t8.fromBufferAttribute(i,s),d.uv1=new q;let e=nl.getInterpolation(a8,Cb,wb,Tb,Eb,e8,t8,d.uv1);Sb||(d.uv1=e)}if(n){n8.fromBufferAttribute(n,a),r8.fromBufferAttribute(n,o),i8.fromBufferAttribute(n,s),d.normal=new J;let t=nl.getInterpolation(a8,Cb,wb,Tb,n8,r8,i8,d.normal);d.normal.dot(e.direction)>0&&d.normal.multiplyScalar(-1),Sb||(d.normal=t)}let t={a,b:o,c:s,normal:new J,materialIndex:0};if(nl.getNormal(Cb,wb,Tb,t.normal),d.face=t,d.faceIndex=a,Sb){let e=new J;nl.getBarycoord(a8,Cb,wb,Tb,e),d.barycoord=e}}return d}function c8(e){return e&&e.isMaterial?e.side:e}function l8(e,t,n,r,i,a,o){let s=r*3,c=s+0,l=s+1,u=s+2,{index:d,groups:f}=e;e.index&&(c=d.getX(c),l=d.getX(l),u=d.getX(u));let{position:p,normal:m,uv:h,uv1:g}=e.attributes;if(Array.isArray(t)){let e=r*3;for(let s=0,d=f.length;s<d;s++){let{start:d,count:_,materialIndex:v}=f[s];if(e>=d&&e<d+_){let e=c8(t[v]),s=s8(n,p,m,h,g,c,l,u,e,a,o);if(s){if(s.faceIndex=r,s.face.materialIndex=v,i)i.push(s);else return s}}}}else{let e=c8(t),s=s8(n,p,m,h,g,c,l,u,e,a,o);if(s){if(s.faceIndex=r,s.face.materialIndex=0,i)i.push(s);else return s}}return null}function u8(e,t,n,r){let i=e.a,a=e.b,o=e.c,s=t,c=t+1,l=t+2;n&&(s=n.getX(s),c=n.getX(c),l=n.getX(l)),i.x=r.getX(s),i.y=r.getY(s),i.z=r.getZ(s),a.x=r.getX(c),a.y=r.getY(c),a.z=r.getZ(c),o.x=r.getX(l),o.y=r.getY(l),o.z=r.getZ(l)}function d8(e,t,n,r,i,a,o){let{geometry:s,_indirectBuffer:c}=e,l=1/0,u=null;for(let e=r,c=r+i;e<c;e++){let r;(r=l8(s,t,n,e,null,a,o))&&r.distance<l&&(u=r,l=r.distance)}return u}function f8(e,t,n,r,i,a,o){let{geometry:s}=n,{index:c}=s,l=s.attributes.position;for(let n=e,s=t+e;n<s;n++){let e;if(e=n,u8(o,e*3,c,l),o.needsUpdate=!0,r(o,e,i,a))return!0}return!1}function p8(e,t=null){t&&Array.isArray(t)&&(t=new Set(t));let n=e.geometry,r=n.index?n.index.array:null,i=n.attributes.position,a,o,s,c,l=0,u=e._roots;for(let e=0,t=u.length;e<t;e++)a=u[e],o=new Uint32Array(a),s=new Uint16Array(a),c=new Float32Array(a),d(0,l),l+=a.byteLength;function d(e,n,a=!1){let l=e*2;if(a3(l,s)){let t=o3(e,o),n=s3(l,s),a=1/0,u=1/0,d=1/0,f=-1/0,p=-1/0,m=-1/0;for(let e=3*t,o=3*(t+n);e<o;e++){let t=r[e],n=i.getX(t),o=i.getY(t),s=i.getZ(t);n<a&&(a=n),n>f&&(f=n),o<u&&(u=o),o>p&&(p=o),s<d&&(d=s),s>m&&(m=s)}return c[e+0]!==a||c[e+1]!==u||c[e+2]!==d||c[e+3]!==f||c[e+4]!==p||c[e+5]!==m?(c[e+0]=a,c[e+1]=u,c[e+2]=d,c[e+3]=f,c[e+4]=p,c[e+5]=m,!0):!1}{let r=c3(e),i=l3(e,o),s=a,l=!1,u=!1;if(t){if(!s){let e=r/8+n/32,a=i/8+n/32;l=t.has(e),u=t.has(a),s=!l&&!u}}else l=!0,u=!0;let f=s||l,p=s||u,m=!1;f&&(m=d(r,n,s));let h=!1;p&&(h=d(i,n,s));let g=m||h;if(g)for(let t=0;t<3;t++){let n=r+t,a=i+t,o=c[n],s=c[n+3],l=c[a],u=c[a+3];c[e+t]=o<l?o:l,c[e+t+3]=s>u?s:u}return g}}}function m8(e,t,n,r,i){let a,o,s,c,l,u,d=1/n.direction.x,f=1/n.direction.y,p=1/n.direction.z,m=n.origin.x,h=n.origin.y,g=n.origin.z,_=t[e],v=t[e+3],y=t[e+1],b=t[e+3+1],x=t[e+2],S=t[e+3+2];return d>=0?(a=(_-m)*d,o=(v-m)*d):(a=(v-m)*d,o=(_-m)*d),f>=0?(s=(y-h)*f,c=(b-h)*f):(s=(b-h)*f,c=(y-h)*f),a>c||s>o||((s>a||isNaN(a))&&(a=s),(c<o||isNaN(o))&&(o=c),p>=0?(l=(x-g)*p,u=(S-g)*p):(l=(S-g)*p,u=(x-g)*p),a>u||l>o)?!1:((l>a||a!==a)&&(a=l),(u<o||o!==o)&&(o=u),a<=i&&o>=r)}function h8(e,t,n,r,i,a,o){let{geometry:s,_indirectBuffer:c}=e,l=1/0,u=null;for(let e=r,d=r+i;e<d;e++){let r;(r=l8(s,t,n,c?c[e]:e,null,a,o))&&r.distance<l&&(u=r,l=r.distance)}return u}function g8(e,t,n,r,i,a,o){let{geometry:s}=n,{index:c}=s,l=s.attributes.position;for(let s=e,u=t+e;s<u;s++){let e;if(e=n.resolveTriangleIndex(s),u8(o,e*3,c,l),o.needsUpdate=!0,r(o,e,i,a))return!0}return!1}function _8(e,t,n,r,i,a,o){o6.setBuffer(e._roots[t]),m8(0,o6.float32Array,r,a,o)&&v8(0,e,n,r,i,a,o),o6.clearBuffer()}function v8(e,t,n,r,i,a,o){let{float32Array:s,uint16Array:c,uint32Array:l}=o6,u=e*2;if(a3(u,c))(function(e,t,n,r,i,a,o,s){let{geometry:c,_indirectBuffer:l}=e;for(let e=r,l=r+i;e<l;e++)l8(c,t,n,e,a,o,s)})(t,n,r,o3(e,l),s3(u,c),i,a,o);else{let c=c3(e);m8(c,s,r,a,o)&&v8(c,t,n,r,i,a,o);let u=l3(e,l);m8(u,s,r,a,o)&&v8(u,t,n,r,i,a,o)}}var y8=[`x`,`y`,`z`];function b8(e,t,n,r,i,a){o6.setBuffer(e._roots[t]);let o=null;return m8(0,o6.float32Array,r,i,a)&&(o=x8(0,e,n,r,i,a)),o6.clearBuffer(),o}function x8(e,t,n,r,i,a){let{float32Array:o,uint16Array:s,uint32Array:c}=o6,l=e*2;if(a3(l,s))return d8(t,n,r,o3(e,c),s3(l,s),i,a);{let s=u3(e,c),l=y8[s],u=r.direction[l]>=0,d,f;u?(d=c3(e),f=l3(e,c)):(d=l3(e,c),f=c3(e));let p=m8(d,o,r,i,a)?x8(d,t,n,r,i,a):null;if(p){let e=p.point[l];if(u?e<=o[f+s]:e>=o[f+s+3])return p}let m=m8(f,o,r,i,a)?x8(f,t,n,r,i,a):null;return p&&m?p.distance<=m.distance?p:m:p||m||null}}var S8=new rl,C8=new gb,w8=new gb,T8=new X,E8=new _b,ex=new _b;function tx(e,t,n,r){o6.setBuffer(e._roots[t]);let i=nx(0,e,n,r);return o6.clearBuffer(),i}function nx(e,t,n,r,i=null){let{float32Array:a,uint16Array:o,uint32Array:s}=o6,c=e*2;if(i===null&&(n.boundingBox||n.computeBoundingBox(),E8.set(n.boundingBox.min,n.boundingBox.max,r),i=E8),a3(c,o)){let i=t.geometry,l=i.index,u=i.attributes.position,d=n.index,f=n.attributes.position,p=o3(e,s),m=s3(c,o);if(T8.copy(r).invert(),n.boundsTree)return t3(d3(e),a,ex),ex.matrix.copy(T8),ex.needsUpdate=!0,n.boundsTree.shapecast({intersectsBounds:e=>ex.intersectsBox(e),intersectsTriangle:e=>{e.a.applyMatrix4(r),e.b.applyMatrix4(r),e.c.applyMatrix4(r),e.needsUpdate=!0;for(let t=p*3,n=(m+p)*3;t<n;t+=3)if(u8(w8,t,l,u),w8.needsUpdate=!0,e.intersectsTriangle(w8))return!0;return!1}});{let e=nb(n);for(let t=p*3,n=(m+p)*3;t<n;t+=3){u8(C8,t,l,u),C8.a.applyMatrix4(T8),C8.b.applyMatrix4(T8),C8.c.applyMatrix4(T8),C8.needsUpdate=!0;for(let t=0,n=e*3;t<n;t+=3)if(u8(w8,t,d,f),w8.needsUpdate=!0,C8.intersectsTriangle(w8))return!0}}}else{let o=c3(e),c=l3(e,s);return t3(d3(o),a,S8),!!(i.intersectsBox(S8)&&nx(o,t,n,r,i)||(t3(d3(c),a,S8),i.intersectsBox(S8)&&nx(c,t,n,r,i)))}}var rx=new X,ix=new _b,ax=new _b,ox=new J,sx=new J,cx=new J,lx=new J;function ux(e,t,n,r={},i={},a=0,o=1/0){t.boundingBox||t.computeBoundingBox(),ix.set(t.boundingBox.min,t.boundingBox.max,n),ix.needsUpdate=!0;let s=e.geometry,c=s.attributes.position,l=s.index,u=t.attributes.position,d=t.index,f=vb.getPrimitive(),p=vb.getPrimitive(),m=ox,h=sx,g=null,_=null;i&&(g=cx,_=lx);let v=1/0,y=null,b=null;return rx.copy(n).invert(),ax.matrix.copy(rx),e.shapecast({boundsTraverseOrder:e=>ix.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o&&(t&&(ax.min.copy(e.min),ax.max.copy(e.max),ax.needsUpdate=!0),!0),intersectsRange:(e,r)=>{if(t.boundsTree)return t.boundsTree.shapecast({boundsTraverseOrder:e=>ax.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o,intersectsRange:(t,i)=>{for(let o=t,s=t+i;o<s;o++){u8(p,3*o,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let t=e,n=e+r;t<n;t++){u8(f,3*t,l,c),f.needsUpdate=!0;let e=f.distanceToTriangle(p,m,g);if(e<v&&(h.copy(m),_&&_.copy(g),v=e,y=t,b=o),e<a)return!0}}}});{let i=nb(t);for(let t=0,o=i;t<o;t++){u8(p,3*t,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let n=e,i=e+r;n<i;n++){u8(f,3*n,l,c),f.needsUpdate=!0;let e=f.distanceToTriangle(p,m,g);if(e<v&&(h.copy(m),_&&_.copy(g),v=e,y=n,b=t),e<a)return!0}}}}}),vb.releasePrimitive(f),vb.releasePrimitive(p),v===1/0?null:(r.point?r.point.copy(h):r.point=h.clone(),r.distance=v,r.faceIndex=y,i&&(i.point?i.point.copy(_):i.point=_.clone(),i.point.applyMatrix4(rx),h.applyMatrix4(rx),i.distance=h.sub(i.point).length(),i.faceIndex=b),r)}function dx(e,t=null){t&&Array.isArray(t)&&(t=new Set(t));let n=e.geometry,r=n.index?n.index.array:null,i=n.attributes.position,a,o,s,c,l=0,u=e._roots;for(let e=0,t=u.length;e<t;e++)a=u[e],o=new Uint32Array(a),s=new Uint16Array(a),c=new Float32Array(a),d(0,l),l+=a.byteLength;function d(n,a,l=!1){let u=n*2;if(a3(u,s)){let t=o3(n,o),a=s3(u,s),l=1/0,d=1/0,f=1/0,p=-1/0,m=-1/0,h=-1/0;for(let n=t,o=t+a;n<o;n++){let t=3*e.resolveTriangleIndex(n);for(let e=0;e<3;e++){let n=t+e;n=r?r[n]:n;let a=i.getX(n),o=i.getY(n),s=i.getZ(n);a<l&&(l=a),a>p&&(p=a),o<d&&(d=o),o>m&&(m=o),s<f&&(f=s),s>h&&(h=s)}}return c[n+0]!==l||c[n+1]!==d||c[n+2]!==f||c[n+3]!==p||c[n+4]!==m||c[n+5]!==h?(c[n+0]=l,c[n+1]=d,c[n+2]=f,c[n+3]=p,c[n+4]=m,c[n+5]=h,!0):!1}{let e=c3(n),r=l3(n,o),i=l,s=!1,u=!1;if(t){if(!i){let n=e/8+a/32,o=r/8+a/32;s=t.has(n),u=t.has(o),i=!s&&!u}}else s=!0,u=!0;let f=i||s,p=i||u,m=!1;f&&(m=d(e,a,i));let h=!1;p&&(h=d(r,a,i));let g=m||h;if(g)for(let t=0;t<3;t++){let i=e+t,a=r+t,o=c[i],s=c[i+3],l=c[a],u=c[a+3];c[n+t]=o<l?o:l,c[n+t+3]=s>u?s:u}return g}}}function fx(e,t,n,r,i,a,o){o6.setBuffer(e._roots[t]),m8(0,o6.float32Array,r,a,o)&&px(0,e,n,r,i,a,o),o6.clearBuffer()}function px(e,t,n,r,i,a,o){let{float32Array:s,uint16Array:c,uint32Array:l}=o6,u=e*2;if(a3(u,c))(function(e,t,n,r,i,a,o,s){let{geometry:c,_indirectBuffer:l}=e;for(let e=r,u=r+i;e<u;e++)l8(c,t,n,l?l[e]:e,a,o,s)})(t,n,r,o3(e,l),s3(u,c),i,a,o);else{let c=c3(e);m8(c,s,r,a,o)&&px(c,t,n,r,i,a,o);let u=l3(e,l);m8(u,s,r,a,o)&&px(u,t,n,r,i,a,o)}}var mx=[`x`,`y`,`z`];function hx(e,t,n,r,i,a){o6.setBuffer(e._roots[t]);let o=null;return m8(0,o6.float32Array,r,i,a)&&(o=gx(0,e,n,r,i,a)),o6.clearBuffer(),o}function gx(e,t,n,r,i,a){let{float32Array:o,uint16Array:s,uint32Array:c}=o6,l=e*2;if(a3(l,s))return h8(t,n,r,o3(e,c),s3(l,s),i,a);{let s=u3(e,c),l=mx[s],u=r.direction[l]>=0,d,f;u?(d=c3(e),f=l3(e,c)):(d=l3(e,c),f=c3(e));let p=m8(d,o,r,i,a)?gx(d,t,n,r,i,a):null;if(p){let e=p.point[l];if(u?e<=o[f+s]:e>=o[f+s+3])return p}let m=m8(f,o,r,i,a)?gx(f,t,n,r,i,a):null;return p&&m?p.distance<=m.distance?p:m:p||m||null}}var _x=new rl,vx=new gb,yx=new gb,bx=new X,xx=new _b,Sx=new _b;function Cx(e,t,n,r){o6.setBuffer(e._roots[t]);let i=wx(0,e,n,r);return o6.clearBuffer(),i}function wx(e,t,n,r,i=null){let{float32Array:a,uint16Array:o,uint32Array:s}=o6,c=e*2;if(i===null&&(n.boundingBox||n.computeBoundingBox(),xx.set(n.boundingBox.min,n.boundingBox.max,r),i=xx),a3(c,o)){let i=t.geometry,l=i.index,u=i.attributes.position,d=n.index,f=n.attributes.position,p=o3(e,s),m=s3(c,o);if(bx.copy(r).invert(),n.boundsTree)return t3(d3(e),a,Sx),Sx.matrix.copy(bx),Sx.needsUpdate=!0,n.boundsTree.shapecast({intersectsBounds:e=>Sx.intersectsBox(e),intersectsTriangle:e=>{e.a.applyMatrix4(r),e.b.applyMatrix4(r),e.c.applyMatrix4(r),e.needsUpdate=!0;for(let n=p,r=m+p;n<r;n++)if(u8(yx,3*t.resolveTriangleIndex(n),l,u),yx.needsUpdate=!0,e.intersectsTriangle(yx))return!0;return!1}});{let e=nb(n);for(let n=p,r=m+p;n<r;n++){u8(vx,3*t.resolveTriangleIndex(n),l,u),vx.a.applyMatrix4(bx),vx.b.applyMatrix4(bx),vx.c.applyMatrix4(bx),vx.needsUpdate=!0;for(let t=0,n=e*3;t<n;t+=3)if(u8(yx,t,d,f),yx.needsUpdate=!0,vx.intersectsTriangle(yx))return!0}}}else{let o=c3(e),c=l3(e,s);return t3(d3(o),a,_x),!!(i.intersectsBox(_x)&&wx(o,t,n,r,i)||(t3(d3(c),a,_x),i.intersectsBox(_x)&&wx(c,t,n,r,i)))}}var Tx=new X,Ex=new _b,e5=new _b,t5=new J,n5=new J,r5=new J,i5=new J;function a5(e,t,n,r={},i={},a=0,o=1/0){t.boundingBox||t.computeBoundingBox(),Ex.set(t.boundingBox.min,t.boundingBox.max,n),Ex.needsUpdate=!0;let s=e.geometry,c=s.attributes.position,l=s.index,u=t.attributes.position,d=t.index,f=vb.getPrimitive(),p=vb.getPrimitive(),m=t5,h=n5,g=null,_=null;i&&(g=r5,_=i5);let v=1/0,y=null,b=null;return Tx.copy(n).invert(),e5.matrix.copy(Tx),e.shapecast({boundsTraverseOrder:e=>Ex.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o&&(t&&(e5.min.copy(e.min),e5.max.copy(e.max),e5.needsUpdate=!0),!0),intersectsRange:(r,i)=>{if(t.boundsTree){let s=t.boundsTree;return s.shapecast({boundsTraverseOrder:e=>e5.distanceToBox(e),intersectsBounds:(e,t,n)=>n<v&&n<o,intersectsRange:(t,o)=>{for(let x=t,S=t+o;x<S;x++){let t=s.resolveTriangleIndex(x);u8(p,3*t,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let t=r,n=r+i;t<n;t++){let n=e.resolveTriangleIndex(t);u8(f,3*n,l,c),f.needsUpdate=!0;let r=f.distanceToTriangle(p,m,g);if(r<v&&(h.copy(m),_&&_.copy(g),v=r,y=t,b=x),r<a)return!0}}}})}{let o=nb(t);for(let t=0,s=o;t<s;t++){u8(p,3*t,d,u),p.a.applyMatrix4(n),p.b.applyMatrix4(n),p.c.applyMatrix4(n),p.needsUpdate=!0;for(let n=r,o=r+i;n<o;n++){let r=e.resolveTriangleIndex(n);u8(f,3*r,l,c),f.needsUpdate=!0;let i=f.distanceToTriangle(p,m,g);if(i<v&&(h.copy(m),_&&_.copy(g),v=i,y=n,b=t),i<a)return!0}}}}}),vb.releasePrimitive(f),vb.releasePrimitive(p),v===1/0?null:(r.point?r.point.copy(h):r.point=h.clone(),r.distance=v,r.faceIndex=y,i&&(i.point?i.point.copy(_):i.point=_.clone(),i.point.applyMatrix4(Tx),h.applyMatrix4(Tx),i.distance=h.sub(i.point).length(),i.faceIndex=b),r)}function o5(e,t,n){return e===null?null:(e.point.applyMatrix4(t.matrixWorld),e.distance=e.point.distanceTo(n.ray.origin),e.object=t,e)}var s5=new _b,c5=new bu,l5=new J,u5=new X,d5=new J,f5=[`getX`,`getY`,`getZ`],p5=class e extends sb{static serialize(e,t={}){t={cloneBuffers:!0,...t};let n=e.geometry,r=e._roots,i=e._indirectBuffer,a=n.getIndex(),o={version:1,roots:null,index:null,indirectBuffer:null};return t.cloneBuffers?(o.roots=r.map(e=>e.slice()),o.index=a?a.array.slice():null,o.indirectBuffer=i?i.slice():null):(o.roots=r,o.index=a?a.array:null,o.indirectBuffer=i),o}static deserialize(t,n,r={}){r={setIndex:!0,indirect:!!t.indirectBuffer,...r};let{index:i,roots:a,indirectBuffer:o}=t;t.version||(console.warn(`MeshBVH.deserialize: Serialization format has been changed and will be fixed up. It is recommended to regenerate any stored serialized data.`),function(e){for(let t=0;t<e.length;t++){let n=e[t],r=new Uint32Array(n),i=new Uint16Array(n);for(let e=0,t=n.byteLength/32;e<t;e++){let t=8*e;a3(2*t,i)||(r[t+6]=r[t+6]/8-e)}}}(a));let s=new e(n,{...r,[E4]:!0});if(s._roots=a,s._indirectBuffer=o||null,r.setIndex){let e=n.getIndex();if(e===null){let e=new xl(t.index,1,!1);n.setIndex(e)}else e.array!==i&&(e.array.set(i),e.needsUpdate=!0)}return s}get primitiveStride(){return 3}get resolveTriangleIndex(){return this.resolvePrimitiveIndex}shiftTriangleOffsets(e){return super.shiftPrimitiveOffsets(e)}writePrimitiveBounds(e,t,n){let r=this.geometry,i=this._indirectBuffer,a=r.attributes.position,o=r.index?r.index.array:null,s=(i?i[e]:e)*3,c=s+0,l=s+1,u=s+2;o&&(c=o[c],l=o[l],u=o[u]);for(let e=0;e<3;e++){let r=a[f5[e]](c),i=a[f5[e]](l),o=a[f5[e]](u),s=r;i<s&&(s=i),o<s&&(s=o);let d=r;i>d&&(d=i),o>d&&(d=o),t[n+e]=s,t[n+e+3]=d}return t}computePrimitiveBounds(e,t,n){let r=this.geometry,i=this._indirectBuffer,a=r.attributes.position,o=r.index?r.index.array:null,s=a.normalized;if(e<0||t+e-n.offset>n.length/6)throw Error(`MeshBVH: compute triangle bounds range is invalid.`);let c=a.array,l=a.offset||0,u=3;a.isInterleavedBufferAttribute&&(u=a.data.stride);let d=[`getX`,`getY`,`getZ`],f=n.offset;for(let r=e,p=e+t;r<p;r++){let e=(i?i[r]:r)*3,t=(r-f)*6,p=e+0,m=e+1,h=e+2;o&&(p=o[p],m=o[m],h=o[h]),s||(p=p*u+l,m=m*u+l,h=h*u+l);for(let e=0;e<3;e++){let r,i,o;s?(r=a[d[e]](p),i=a[d[e]](m),o=a[d[e]](h)):(r=c[p+e],i=c[m+e],o=c[h+e]);let l=r;i<l&&(l=i),o<l&&(l=o);let u=r;i>u&&(u=i),o>u&&(u=o);let f=(u-l)/2,g=e*2;n[t+g+0]=l+f,n[t+g+1]=f+(Math.abs(l)+f)*T4}}return n}raycastObject3D(e,t,n=[]){let{material:r}=e;if(r===void 0)return;u5.copy(e.matrixWorld).invert(),c5.copy(t.ray).applyMatrix4(u5),d5.setFromMatrixScale(e.matrixWorld),l5.copy(c5.direction).multiply(d5);let i=l5.length(),a=t.near/i,o=t.far/i;if(t.firstHitOnly===!0){let i=this.raycastFirst(c5,r,a,o);(i=o5(i,e,t))&&n.push(i)}else{let i=this.raycast(c5,r,a,o);for(let r=0,a=i.length;r<a;r++){let a=o5(i[r],e,t);a&&n.push(a)}}return n}refit(e=null){return(this.indirect?dx:p8)(this,e)}raycast(e,t=0,n=0,r=1/0){let i=this._roots,a=[],o=this.indirect?fx:_8;for(let s=0,c=i.length;s<c;s++)o(this,s,t,e,a,n,r);return a}raycastFirst(e,t=0,n=0,r=1/0){let i=this._roots,a=null,o=this.indirect?hx:b8;for(let s=0,c=i.length;s<c;s++){let i=o(this,s,t,e,n,r);i!=null&&(a==null||i.distance<a.distance)&&(a=i)}return a}intersectsGeometry(e,t){let n=!1,r=this._roots,i=this.indirect?Cx:tx;for(let a=0,o=r.length;a<o&&!(n=i(this,a,e,t));a++);return n}shapecast(e){let t=vb.getPrimitive(),n=super.shapecast({...e,intersectsPrimitive:e.intersectsTriangle,scratchPrimitive:t,iterate:this.indirect?g8:f8});return vb.releasePrimitive(t),n}bvhcast(t,n,r){let{intersectsRanges:i,intersectsTriangles:a}=r,o=vb.getPrimitive(),s=this.geometry.index,c=this.geometry.attributes.position,l=vb.getPrimitive(),u=t.geometry.index,d=t.geometry.attributes.position;if(a){if(!(t instanceof e))throw Error(`MeshBVH: "intersectsTriangles" callback can only be used with another MeshBVH.`);let r=(e,r,i,f,p,m,h,g)=>{for(let _=i,v=i+f;_<v;_++){let i=t.resolveTriangleIndex(_);u8(l,i*3,u,d),l.a.applyMatrix4(n),l.b.applyMatrix4(n),l.c.applyMatrix4(n),l.needsUpdate=!0;for(let t=e,n=e+r;t<n;t++){let e=this.resolveTriangleIndex(t);if(u8(o,e*3,s,c),o.needsUpdate=!0,a(o,l,e,i,p,m,h,g))return!0}}return!1};if(i){let e=i;i=function(t,n,i,a,o,s,c,l){return e(t,n,i,a,o,s,c,l)?!0:r(t,n,i,a,o,s,c,l)}}else i=r}return super.bvhcast(t,n,{intersectsRanges:i})}intersectsBox(e,t){return s5.set(e.min,e.max,t),s5.needsUpdate=!0,this.shapecast({intersectsBounds:e=>s5.intersectsBox(e),intersectsTriangle:e=>s5.intersectsTriangle(e)})}intersectsSphere(e){return this.shapecast({intersectsBounds:t=>e.intersectsBox(t),intersectsTriangle:t=>t.intersectsSphere(e)})}closestPointToGeometry(e,t,n={},r={},i=0,a=1/0){return(this.indirect?a5:ux)(this,e,t,n,r,i,a)}closestPointToPoint(e,t={},n=0,r=1/0){return xb(this,e,t,n,r)}},m5=(e,t=0,n=1)=>Math.max(t,Math.min(n,e)),h5=(e,t,n)=>{let r=m5((n-e)/(t-e));return r*r*(3-2*r)};function g5(e,t=!0){let n=[],r=0;function i(t,n){let i=new t(e,r,n);return r+=n*t.BYTES_PER_ELEMENT,i}let a=i(Uint32Array,1)[0];for(let e=0;e<a;e++){let[e,r,a]=i(Uint32Array,3),o=i(Float32Array,6),s=i(Uint16Array,r*3),c=new Float32Array(r*3);for(let e=0;e<s.length;e++)c[e]=o[e%3]+s[e]/65535*o[e%3+3];let l=new lu;if(l.setAttribute(`position`,new xl(c,3)),l.setAttribute(`irr`,new xl(i(Uint8Array,r*2),2,!0)),e<2){let t=S4.width[e],n=new Uint32Array(a);if(i(Uint32Array,1)[0]*3!==a)throw Error(`invalid index count`);let o=0;for(let e=0;e<r-t;e++)e%t!==t-1&&(n[o++]=e,n[o++]=e+1,n[o++]=e+t,n[o++]=e+t,n[o++]=e+1,n[o++]=e+t+1);if(o!==a)throw Error(`invalid grid size`);l.setIndex(new xl(n,1))}else l.setAttribute(`uv`,new xl(i(Uint16Array,r*2),2,!0)),l.setIndex(new xl(i(Uint16Array,a),1));l.computeVertexNormals(),l.computeBoundingBox();let u=t&&e!==1?new p5(l,{maxLeafSize:16}):null;n.push({type:e,geo:l,bvh:u})}if(r!==e.byteLength)throw Error(`incomplete mesh`);return n}function _5(e){let t={point:new J},n=new J;return(r,i=!1)=>{let a=i?70:4,o=0;for(let{geo:i,bvh:s}of e)if(!(!s||i.boundingBox.distanceToPoint(r.p)>a+2))for(let e of[-1,0,1]){n.copy(r.p),n.x+=e*Math.cos(r.yaw)*.98,n.y+=e*r.bank*.53,n.z-=e*Math.sin(r.yaw)*.98;let i=s.closestPointToPoint(n,t,0,a+.39);i&&i.distance-.39<a&&(a=i.distance-.39,o=Math.sign(i.point.x-n.x))}return{gap:a,side:o}}}function v5(e){e=m5(e,0,719.99);let t=Math.floor(e),n=e-t,r=S4.points[t],i=S4.points[t+1];return[r[0]+(i[0]-r[0])*n,r[1]+(i[1]-r[1])*n]}function y5(e,t=0,n=0,r=0){let i=40*(e-1.28*(1-Math.exp(-e/1.28))),[a,o]=v5(i),s=v5(i+17),c=v5(Math.max(i-17,0)),l=-.195*h5(12.8,17.97,e)-Math.atan2(s[0]-c[0],Math.min(i+17,34)),u=m5(-(Math.atan2(v5(i+40)[0]-a,40)+l)*1.23+r,-.78,.78)*h5(.5,2.7,e),d=-.115-.234*h5(.1,1.65,e)-.26*h5(.68,1.88,e)*h5(5.6,2.6,e)+.426*h5(11.55,16.9,e);return{p:new J(a+t,o+n+.86*h5(0,.43,e)*h5(1.53,.6,e),-i),yaw:l,bank:u,pitch:d,s:i,time:e}}function b5(e){let t=_5(e),n=0,r=0,i=0,a=70,o=!1,s=y5(0),c=0,l=0,u=0,d=0,f=0,p=0,m=0;return(e,h,g)=>{let _=1/150;for(r+=e;r+1e-10>=_&&n<2700&&!s.hit;){r-=_,c=++n/150;let e,v=h5(.48,1.47,c);f+=(-32*(v*h*.61+p)-8*f)*_,p+=_*f,d+=(-49*p-2.05*d-1.16*l*(1-Math.abs(h)))*_,m+=(v*g*18-2.54*m-1.6*u*(1-Math.abs(g)))*_,l+=d*_,u+=m*_,e=y5(c,l,u,p),e.yaw-=.42*Math.atan(d/40),e.pitch+=.017*m;let y=t(e);if(e.gap=y.gap,e.side=y.side,c>=2&&e.gap>0&&(a=Math.min(a,e.gap),e.gap<3&&i++),v>0&&(h||g)&&(o=!0),Object.assign(e,{score:Math.round(i*100/150),nearest:a,used:o}),s=e,e.gap<=0){e.hit=!0;break}}return s}}var x5=`
uniform vec3 sun;
uniform sampler2D sky;
vec3 zenith(vec3 eye){
 vec2 uv=vec2(.34+atan(eye.x,-eye.z)*.159155,min(.981,.977-asin(max(0.,eye.y))*.875));
 vec3 clouds=texture2D(sky,uv).rgb;
 float glare=max(0.,dot(sun,eye));
 float horizon=exp(-max(0.,eye.y)*5.2);
 vec3 clear=mix(vec3(.108,.275,.473),vec3(.56,.714,.824),horizon);
 float mask=smoothstep(.43,.89,clouds.r);
 vec3 c=mix(clear,clouds*vec3(1.1,1.04,1.02),mask*.94);
 c=mix(c,vec3(.744,.824,.89),.53*exp(-abs(eye.y)*11.));
 return c+(.08*pow(glare,8.)+.54*pow(glare,93.))*vec3(1.,.89,.75);
}
vec3 fog(vec3 c,vec3 p){
 vec3 ray=p-cameraPosition;
 float d=length(ray);
 vec3 v=ray/max(.001,d);
 float below=exp(-max(0.,p.y+1200.)*.0016);
 float f=1.-exp(-d*(.000093+.000149*below));
 float forward=pow(max(0.,dot(v,sun)),3.);
 vec3 haze=mix(vec3(.459,.623,.778),vec3(.982,.828,.65),.91*forward);
 return mix(c,haze,f)+vec3(.09,.078,.061)*forward*(.08+.92*f);
}
vec3 film(vec3 rgb){
 vec3 t=max(vec3(.001),rgb);
 vec3 excess=max(vec3(0.),t-.765);
 t=t-excess+excess/(1.+excess*3.98);
 return clamp(t,0.,1.);
}
`,S5=x5+`
uniform float time;
uniform sampler2D alps,strata,stone,bump,grain,albedo,normalMap,orm;
varying vec3 P,N;
varying vec2 L,st;
vec3 facet(vec3 n,vec3 p,vec2 uv,vec3 local){
 vec3 dx=dFdx(p),dy=dFdy(p);
 vec2 a=dFdx(uv),b=dFdy(uv);
 vec3 m=cross(dy,n),v=cross(n,dx);
 vec3 t=m*a.x+v*b.x,q=m*a.y+v*b.y;
 float k=inversesqrt(max(.00000001,max(dot(t,t),dot(q,q))));
 return normalize(n*max(.18,local.z)+k*(t*local.x+q*local.y));
}
void main(){
 vec3 n=normalize(N);
 vec3 V=normalize(cameraPosition-P);
 float d=length(P-cameraPosition);
 vec3 w=pow(abs(n),vec3(4.));w/=max(.0001,w.x+w.y+w.z);
 vec2 uv=vec2(.741*P.z+.64*P.x,P.y+.09*P.z-.27*P.x);
 float large=texture2D(stone,uv*.008).g;
 float slab=texture2D(strata,uv*vec2(.032,.048)+large*.09).g;
 float grit=texture2D(stone,(P.xz*.64+uv*.74)*.46).g;
 float seam=texture2D(stone,uv*vec2(.087,.25)).g;
 float rough=.79;
 vec3 base;
 vec3 normal=n;
 float snow=0.;
 float skyV=clamp(L.y,0.,1.);
 float sunV=L.x;
 #if KIND == 1
  vec2 coords=vec2((4700.-P.x)/7000.,-P.z/6000.);
  vec3 ortho=texture2D(alps,coords,-.43).rgb;
  vec2 inside=min(coords,1.-coords);
  float valid=smoothstep(.0,.066,min(inside.x,inside.y));
  ortho=mix(vec3(.37,.39,.414),ortho,valid);
  float white=smoothstep(.12,.65,ortho.b)*smoothstep(-1290.,-590.,P.y);
  float rib=texture2D(stone,uv*.0033).g;
  float flank=texture2D(strata,vec2(P.z+P.x*.55,P.y-.48*P.z)*.0022).r;
  float comb=texture2D(stone,uv*.012).g;
  snow=smoothstep(.12,.72,n.y+.83*(rib-.45)+.44*(flank-.46)+.27*white);
  snow*=smoothstep(-1360.,-300.,P.y+146.*large);
  base=mix(vec3(.188,.193,.221),vec3(.436,.411,.39),smoothstep(.21,.61,rib));
  base*=clamp(.24+.63*flank+.54*large+.56*comb,.31,1.39);
  base=mix(base,vec3(.764,.829,.923)*(.42+.53*flank+.68*comb),snow);
  base=mix(base,ortho*vec3(.98,1.01,1.05),valid*.53*smoothstep(.06,.65,n.y));
  vec3 rockFace=texture2D(strata,vec2(P.x,P.y+.21*P.x)*vec2(.004,-.005)).rgb;
  float cuts=dot(rockFace,vec3(.28,.57,.15));
  float breaks=texture2D(stone,uv*vec2(.006,.020)).g;
  vec2 cutUv=vec2(P.x+.28*P.z,P.y-.18*P.x+.08*P.z);
  float block=texture2D(strata,cutUv*vec2(.008,-.013)+.12*breaks).g;
  float dust=smoothstep(.25,.61,rib+.48*(block-.32));
  base*=clamp(.24+.96*cuts+.36*rib+.77*block,.33,1.3);
  base=mix(base,base*vec3(.52,.485,.428), (1.-dust)*(1.-smoothstep(.16,.61,n.y))*.83);
  base=mix(base,vec3(.86,.914,.956)*(.56+.95*breaks),snow*dust*.36);
  normal=normalize(n+.33*(texture2D(bump,uv*.004).rgb*2.-vec3(1.,1.,1.8)));
 #elif KIND == 0
  vec2 A=vec2(P.z,P.y-.16*P.z)*.042,B=P.xz*.054,C=vec2(P.x,P.y-.14*P.x)*.042;
  vec3 rock=w.x*texture2D(strata,A).rgb+w.y*texture2D(strata,B).rgb+w.z*texture2D(strata,C).rgb;
  vec3 r=texture2D(bump,A).xyz*2.-1.;
  vec3 s=texture2D(bump,B).xyz*2.-1.;
  vec3 u=texture2D(bump,C).xyz*2.-1.;
  vec3 q=vec3(0.,r.y,r.x)*w.x+vec3(s.x,0.,s.y)*w.y+vec3(u.x,u.y,0.)*w.z;
  float iron=dot(rock,vec3(.35,.5,.15));
  float crevice=smoothstep(.14,.51,slab*.44+iron*.56);
  base=mix(vec3(.135,.138,.15),vec3(.527,.495,.443),crevice)*(.42+large+.53*seam+.52*(grit-.41));
  vec2 joints=texture2D(grain,uv*.038).xy-.5;
  base*=.91+.2*large+.56*joints.x;
  float cap=smoothstep(.245,.74,n.y+.46*(slab-.34)+.42*(large-.42)+.51*(grit-.42));
  float drift=texture2D(grain,P.xz*.13).g;
  float spindrift=texture2D(stone,vec2(P.x+.2*P.y,P.z)*vec2(.56,.21)).g;
  snow=cap;
  vec3 powder=vec3(.78,.835,.922)*(.791+.25*spindrift+.14*large+.5*(drift-.49));
  // Wind scars on the takeoff cornice.
  float wind=texture2D(stone,P.xz*vec2(.114,.46)+.19*seam).g;
  float crust=texture2D(strata,P.xz*.61).r;
  powder*=clamp(.83+.57*(wind-.42)+.41*crust,.53,1.24);
  base=mix(base,powder,cap);
  float dirt=smoothstep(.58,.75,.38*slab+.4*wind+.3*large+.21*grit);
  base=mix(base,vec3(.24,.224,.204)*(.76+1.2*grit),dirt*cap);
  vec2 micro=texture2D(grain,uv*.53).rg-.5;
  vec2 tracks=texture2D(grain,P.xz*vec2(.41,.15)).rg-.5;
  vec3 relief=mix(q*.74+vec3(micro,0.)*.61,vec3(tracks.x,0.,tracks.y)*.57,cap);
  normal=normalize(n+relief-n*dot(n,relief));
 #else
  vec3 raw=texture2D(albedo,st,-.4).rgb;
  vec3 f=texture2D(normalMap,st,-.3).rgb*2.-1.;
  vec3 params=texture2D(orm,st).rgb;
  normal=facet(n,P,st,f);
  vec2 fine=texture2D(grain,uv*.621).rg-.5;
  normal=normalize(normal+vec3(fine*.38,0.));
  float l=dot(raw,vec3(.27,.58,.15));
  base=mix(vec3(l),raw,.195)*vec3(.972,.984,1.01);
  base*=clamp(.89+.77*(grit-.4)+.36*(seam-.41),.39,1.52);
  skyV*=.44+.56*params.r;
  rough=params.g;
  snow=smoothstep(.49,.84,normal.y+.33*(seam-.39)+.27*(grit-.41))*smoothstep(.1,.55,n.y);
  base=mix(base,vec3(.79,.855,.926)*(.74+.55*grit),snow);
 #endif
 float skyLight=.51+.58*pow(skyV,.74);
 float diffuse=max(dot(normal,sun),0.)*smoothstep(-.19,.29,dot(n,sun))*sunV;
 float up=normal.y*.5+.5;
 vec3 hemi=mix(vec3(.439,.489,.548),vec3(.757,.883,1.04),up)*skyLight;
 vec3 indirect=vec3(.091,.11,.142)*(.39+.61*max(-normal.y,0.))*skyV;
 vec3 sunColor=vec3(1.11,.891,.703);
 float spec=pow(max(dot(normal,normalize(V+sun)),0.),mix(74.,14.,rough));
 vec3 light=hemi+indirect+sunColor*diffuse;
 vec3 rgb=base*sqrt(max(vec3(.001),light*light*.95));
 rgb+=spec*(.162+.13*snow)*sunColor*diffuse;
 #if KIND != 1
  rgb*=1.+.42*(1.-smoothstep(.09,.56,skyV));
 #endif
 rgb=fog(rgb,P);
 #if KIND == 1
  // Intersect a low layer of cloud with the actual eye ray. The profile
  // is in absolute height and is cut off by the face of the mountain.
  vec3 ray=-V;
  float z=(cameraPosition.y+440.)/max(.0001,-ray.y);
  if(z<d+480.&&ray.y<-.02){
   vec2 q=(cameraPosition+ray*z).xz+vec2(-time*5.,time*1.2);
   float cloud=texture2D(stone,q*.00069).r*.61+texture2D(stone,q*.00237).r*.26+texture2D(stone,q*.011).r*.13;
   float veil=smoothstep(.34,.81,cloud)*smoothstep(350.,1570.,d)*smoothstep(-325.,250.,d-z);
   rgb=mix(rgb,vec3(.691,.783,.873),veil*.83);
  }
 #else
  float haze=exp(-abs(P.z+448.)*.009)*smoothstep(11.,188.,d);
  rgb=mix(rgb,vec3(.73,.827,.923),.18*haze);
 #endif
 rgb=film(rgb);
 gl_FragColor=vec4(rgb,1.);
}`,C5={mass:new URL(new URL(`massif-BnU-srCD.bin`,import.meta.url).href,``+import.meta.url),throat:new URL(new URL(`gorge-B6FcAlYU.bin`,import.meta.url).href,``+import.meta.url),sky:new URL(new URL(`sky-DwitqBuu.webp`,import.meta.url).href,``+import.meta.url),alps:new URL(new URL(`alpine-BR0XVN0l.webp`,import.meta.url).href,``+import.meta.url),stone:new URL(new URL(`stone-B2QcpnYA.webp`,import.meta.url).href,``+import.meta.url),grain:new URL(new URL(`normal-C_J7tm7N.webp`,import.meta.url).href,``+import.meta.url),strata:new URL(new URL(`strata-CNPuTGWQ.webp`,import.meta.url).href,``+import.meta.url),bump:new URL(new URL(`riven-CbgHF207.webp`,import.meta.url).href,``+import.meta.url),diff2:new URL(new URL(`rock_face_01_diff_2k-BW391XZF.webp`,import.meta.url).href,``+import.meta.url),arm2:new URL(new URL(`rock_face_01_arm_2k-B7AXdW2I.webp`,import.meta.url).href,``+import.meta.url),norm2:new URL(new URL(`rock_face_01_nor_gl_2k-Bib3jUIy.webp`,import.meta.url).href,``+import.meta.url),diff3:new URL(new URL(`rock_face_02_diff_2k-Bax_J_Ch.webp`,import.meta.url).href,``+import.meta.url),arm3:new URL(new URL(`rock_face_02_arm_2k-snGN3eu-.webp`,import.meta.url).href,``+import.meta.url),norm3:new URL(new URL(`rock_face_02_nor_gl_2k-DsW0PpH7.webp`,import.meta.url).href,``+import.meta.url)};async function w5(e,t,n){let r=new Cm,i={sun:{value:new J(...S4.sun)}};i.time=t.userData.time={value:0};let a=0;await Promise.all(Object.entries(C5).map(async([t,o])=>{let s;t===`mass`||t===`throat`?s=g5(x4(await(await fetch(o)).arrayBuffer()),t===`throat`):(s=await r.loadAsync(o.href),s.flipY=!1,t===`sky`&&(s.wrapS=mn),[`stone`,`grain`,`bump`,`strata`].includes(t)&&(s.wrapS=s.wrapT=mn),s.anisotropy=Math.min(8,e.capabilities.getMaxAnisotropy())),i[t]={value:s},n(++a/Object.keys(C5).length)}));let o=[];for(let{type:e,geo:n}of[...i.mass.value,...i.throat.value]){o[e]??=new yp({defines:{KIND:e},uniforms:{...i,normalMap:i[`norm`+e],albedo:i[`diff`+e],orm:i[`arm`+e]},vertexShader:`attribute vec2 irr;varying vec3 P,N;varying vec2 L,st;
    void main(){P=position;N=normal;L=irr;st=uv;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`,fragmentShader:S5});let r=new od(n,o[e]);r.renderOrder=e===1?3:1,t.add(r)}let s=new od(new lp(14500,64,40),new yp({uniforms:i,depthWrite:!1,side:1,vertexShader:`varying vec3 D;
    void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,fragmentShader:x5+`varying vec3 D;void main(){gl_FragColor=vec4(film(zenith(normalize(D))),1.);}`}));return s.frustumCulled=!1,s.renderOrder=5,t.add(s),i.throat.value}function T5(e=document,t=null){let n=t=>e.getElementById(t),r=n(`view`),i=t?n(`snowBody`):document.body,a=()=>!t||t.active(),o=e=>t?t.point(e.clientX,e.clientY):[e.clientX,e.clientY],s=`load`,c,l=y5(0),u,d=0,f=0,p={},m,h=0,g=0,_,v=matchMedia(`(pointer:coarse)`).matches,y=+!v;function b(e){s=i.dataset.state=`load`,cancelAnimationFrame(d),n(`flight`).hidden=!0,n(`panel`).open&&n(`panel`).close(),n(`info`).textContent=e,n(`line`).hidden=!0,n(`sub`).innerHTML=`<button id="retry">重新载入</button>`,n(`retry`).onclick=()=>location.reload()}let x;try{x=new p2({canvas:r,powerPreference:`high-performance`,antialias:!0})}catch(e){throw b(`当前设备无法启动 WebGL 2，请尝试其他浏览器`),e}r.addEventListener(`webglcontextlost`,()=>b(`图形资源已中断，请重新载入`));let S=new hc,C=new uh(62,1,.18,18500),w=m2(S);function T(){if(!a())return;let[e,r]=t?t.dimensions():[window.innerWidth,window.innerHeight];C.aspect=e/r,x.setPixelRatio(Math.min(devicePixelRatio*[.85,1.25,1.7][y],Math.sqrt((v?3e6:64e5)/(e*r)))),x.setSize(e,r,!1),n(`quality`).textContent=[`流畅`,`精致`,`极致`][y],s!==`load`&&E(l)}function E(e){let t=e.time;C.position.copy(e.p);let n=h5(0,4,t);C.rotation.set(e.pitch+.003*n*Math.sin(t*10),e.yaw+.003*n*Math.sin(7*t),e.bank*.78+.003*n*Math.sin(19*t),`YXZ`),C.fov=61+12*n+Math.max(0,1.26-C.aspect)*19,C.updateProjectionMatrix(),w(t,r.height),S.userData.time.value=t,x.render(S,C)}function D(){p={},m=null,h=g=0}function O(e){s=i.dataset.state=e,D(),cancelAnimationFrame(d),i.classList.remove(`hover`),fn(e,l),e===`play`&&(f=0,pn(l),d=requestAnimationFrame(A))}function k(){if(!(!a()||t&&!t.allowed())&&s!==`load`){if(s===`play`)return O(`pause`);s!==`pause`&&(l=y5(0),c=b5(u),E(l)),O(`play`)}}function A(e){if(s!==`play`||!a())return;let t=f?m5((e-f)/1e3,0,.16):0;f=e;let n=+!!(p.KeyD||p.ArrowRight)-!!(p.KeyA||p.ArrowLeft),r=+!!(p.KeyW||p.ArrowUp)-!!(p.KeyS||p.ArrowDown);if(l=c(t,n||h,r||g),E(l),pn(l),l.hit)return O(`hit`);if(l.time>=18)return O(`end`);d=requestAnimationFrame(A)}return T(),addEventListener(`resize`,T),dn(k,()=>s,e,i),n(`home`).onclick=()=>{l=y5(0),E(l),O(`ready`)},n(`start`).onclick=n(`pause`).onclick=k,n(`reset`).onclick=()=>{O(`ready`),k()},n(`quality`).onclick=()=>{y=(y+1)%3,T()},n(`screen`).hidden=!document.fullscreenEnabled,n(`screen`).onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{}),addEventListener(`keydown`,e=>{!a()||n(`panel`).open||t&&!t.allowed()||(e.code===`Space`?(e.preventDefault(),e.repeat||k()):(e.code===`Escape`&&s===`play`&&O(`pause`),p[e.code]=!0))}),addEventListener(`keyup`,e=>delete p[e.code]),addEventListener(`blur`,D),document.addEventListener(`visibilitychange`,()=>{document.hidden&&s===`play`&&O(`pause`)}),r.onpointerdown=e=>{if(s!==`play`)return;r.setPointerCapture(e.pointerId);let[t,n]=o(e);m={x:t,y:n,moved:!1,id:e.pointerId}},addEventListener(`pointermove`,e=>{if(a()&&s===`play`){if(m&&m.id===e.pointerId){let[t,n]=o(e);h=m5((t-m.x)/80,-1,1),g=m5((m.y-n)/80,-1,1),Math.abs(h)+Math.abs(g)>.085&&(m.moved=!0)}else!m&&e.pointerType===`mouse`&&(i.classList.add(`hover`),clearTimeout(_),_=setTimeout(()=>i.classList.remove(`hover`),1750))}}),r.onpointerup=e=>{m?.id===e.pointerId&&!m.moved&&k(),D()},r.onpointercancel=D,w5(x,S,e=>{let t=Math.round(e*100);n(`info`).textContent=t===100?`正在准备起飞…`:`正在载入雪山　`+t+`%`,n(`line`).firstElementChild.style.width=t+`%`}).then(e=>{n(`retry`)||(u=e,E(l),O(`ready`))}).catch(e=>{console.error(e),b(`雪山载入失败，请检查网络`)}),{pause(){s===`play`&&O(`pause`)},reset(){n(`panel`).open&&n(`panel`).close(),u&&(l=y5(0),O(`ready`))},resize:T}}document.getElementById(`tourRoot`)||T5();var E5,e7,t7,n7=!1,r7=`
#snowBody{position:fixed;inset:0}
#snowBody :is(canvas,#edge,#backdrop){width:var(--cw);height:var(--ch);transform-origin:0 0;transform:translateX(var(--ox)) rotate(var(--roll))}
.snowStage{position:fixed;left:var(--sx);top:var(--sy);width:var(--sw);height:var(--sh);transform-origin:0 0;transform:translateX(var(--dx)) rotate(var(--roll));pointer-events:none;container-type:size}
.snowStage main{top:53%;left:5%;right:5%;max-height:calc(100cqh - 69px);overflow:auto;overscroll-behavior:contain;touch-action:pan-y;pointer-events:auto}
.snowStage header{top:5px;left:2%;right:2%;z-index:2}
.snowStage footer{bottom:10px;left:2%;right:2%}
#snowBody .snowStage nav{opacity:1;gap:6px;display:flex!important}
#snowBody .snowStage nav button{pointer-events:auto;padding:0 10px;height:36px}
#snowBody .snowStage nav svg{width:18px}
#goVideo{display:flex;align-items:center;gap:4px;color:#ffe3ad}
#panel{position:fixed;inset:var(--cy) auto auto var(--cx);margin:0;transform:translate(-50%,-50%) rotate(var(--roll));max-width:calc(var(--sw) - 10px);max-height:calc(var(--sh) - 8px)}
#snowBody[data-state=play] #readout{margin-top:49px}
@container(max-width:570px){
 #snowBody .snowStage nav button{padding:0 5px;width:auto;font-size:12px}
 #snowBody .snowStage nav{gap:3px}
 #snowBody #mainline{padding:0 5px;height:32px;font-size:12px}
 #screen,#goVideo span{display:none}
 #snowBody .snowStage #actions{gap:4px}
 #snowBody .snowStage #actions button{font-size:13px;padding:0 9px}
 .snowStage #tools{gap:4px}
}
@container(max-height:510px){
 .snowStage main{top:58%;max-height:calc(100cqh - 48px)}
 .snowStage h1{font-size:clamp(30px,17cqh,78px);margin:2px 0}
 .snowStage #actions,.snowStage #tools{margin-top:5px}
 .snowStage #actions button{height:36px}
 .snowStage #info,.snowStage #sub{font-size:12px;margin:2px 0}
 .snowStage footer{display:none}
 .snowStage #metric strong{font-size:22px}
}
`;function i7(){E5=document.createElement(`div`),E5.id=`snowHost`,document.body.append(E5),t7=E5.attachShadow({mode:`open`});let e=document.createElement(`style`);e.textContent=(tt+nt).replace(/\bbody\b/g,`#snowBody`)+r7,t7.append(e);let t=document.createElement(`div`);t.id=`snowBody`,t.dataset.state=`load`,t.innerHTML=et.split(`<body data-state="load">`)[1].split(`<script type="module"`)[0],t7.append(t);let n=document.createElement(`div`);n.className=`snowStage`;for(let e of t7.querySelectorAll(`header,main,footer,#flight`))n.append(e);t.append(n);let r=document.createElement(`button`);r.id=`mainline`,r.textContent=`‹ 返回主线`,r.onclick=()=>a7.close(),t7.querySelector(`.brand`).replaceWith(r),Te(t7.querySelector(`nav`),()=>a7.pause()),e7=T5(t7,{...Ee,active:()=>n7,allowed:()=>Ee.unlocked()&&!Ee.isOpen()})}var a7={active:()=>n7,pause(){n7&&e7?.pause()},open(e){!Ee.unlocked()||Ee.isOpen()||n7||(e.pause(),e.choose(e.current().level),document.body.classList.add(`in-snow`),n7=!0,E5||i7(),E5.hidden=!1,e7?.resize(),E5.shadowRoot.getElementById(`mainline`).focus({preventScroll:!0}))},close(){n7&&(e7?.reset(),E5.hidden=!0,n7=!1,document.body.classList.remove(`in-snow`),document.getElementById(`pick`).focus({preventScroll:!0}))}},o7=[`沉浸`,`跟飞`,`极限`,`极难`],s7=[`群峰穿峡`,`风之涌动`,`雪隘`],c7=`wingsuit-main-v1`,l7={runs:[[],[]],clears:[0,0],earned:[]},u7=!0;try{let e=JSON.parse(localStorage.getItem(c7));e?.runs?.length===2&&e.runs.every(Array.isArray)&&e.clears?.length===2&&Array.isArray(e.earned)&&Object.assign(l7,e)}catch{u7=!1}var d7=[[`湖畔来客`,`抵达瓦伦湖畔`,e=>!e.long],[`如影随形`,`以跟飞模式飞过九连弯`,e=>e.level===1],[`正中靶心`,`手动飞行，落地距中心不超过 2 米`,e=>!e.long&&e.level>0&&e.error<=2],[`独立开伞`,`以极限模式飞抵湖岸`,e=>e.level===2],[`一线天`,`穿过 36 弯并开伞`,e=>e.long],[`一气呵成`,`困难操控从山顶出发，零重试完飞`,e=>e.hard&&e.level>0&&!e.attempts&&e.launch<0]];function f7(e){let{level:t,hard:n,g:r,start:i,end:a,attempts:o,launch:s}=e,c=t===3,l=+c,u=Math.abs(c?r.openAt-(i+a)/2:r.drift),d=Math.max(0,1-u/(c?2:t===2?7:13)),f=t?Math.max(1,4e3+(t===2?1e3:0)+(n?800:0)+(s<0?200:0)+Math.round(4e3*d)-o*500):0,p=c?`开伞距窗口中心 `+u.toFixed(2)+` 秒`:`距落点中心 `+u.toFixed(1)+` 米`,m={level:t,hard:n,attempts:o,long:c,error:u,score:f,stage:l,launch:s,detail:p},h=l7.runs[l],g=h[0]?.score||0;f&&(h.push({score:f,level:t,hard:n,attempts:o,detail:p}),h.sort((e,t)=>t.score-e.score),h.splice(10)),l7.clears[l]++;let _=[];d7.forEach(([e,,t],n)=>{!l7.earned.includes(n)&&t(m)&&(l7.earned.push(n),_.push(e))});try{localStorage.setItem(c7,JSON.stringify(l7))}catch{u7=!1}return{...m,earned:_,prev:g}}async function p7(e,t,n){let i=new Image,a=getComputedStyle(e).backgroundImage.match(/url\("(.+?)"\)/);if(!a||(i.src=a[1],await i.decode(),!e.isConnected))return;let o=document.createElement(`canvas`);o.width=1e3,o.height=750;let s=o.getContext(`2d`);s.drawImage(i,(i.width-i.height*4/3)/2,0,i.height*4/3,i.height,0,0,1e3,750);let c=s.createLinearGradient(0,0,0,750);c.addColorStop(0,`#05172588`),c.addColorStop(.38,`#05172522`),c.addColorStop(1,`#051725ff`),s.fillStyle=c,s.fillRect(0,0,1e3,750);let l=(e,t,n,r,i=`#fff`)=>{s.font=r,s.fillStyle=i,s.fillText(e,t,n)};l(`极 境　 /　 御 风 · 穿 峡`,49,75,`bold 32px sans-serif`),l(s7[t.stage],48,182,`bold 78px sans-serif`),l(t.score?t.score+` 分`:`沉浸完飞`,48,501,`bold 88px sans-serif`,`#ffe1a1`),l(t.score?o7[t.level]+` · `+(t.hard?`困难`:`中等`)+`　`+t.detail:`从少女峰到瓦伦湖畔`,51,573,`bold 33px sans-serif`),l(`来 B 站 Toy 搜「御风 · 穿峡」`,48,660,`32px sans-serif`),l(`© swisstopo   /   Poly Haven`,50,712,`20px sans-serif`,`#afc0ce`);let u=new Image;u.alt=`本局飞行战绩`,u.src=o.toDataURL(`image/jpeg`,.93),e.replaceChildren(u);let d=document.getElementById(`save`);d.disabled=!1,d.onclick=async()=>{try{let e=await r();if(e?.saveImageToAlbum){await e.saveImageToAlbum({base64Data:u.src});return}}catch(e){if(/cancel/i.test(e?.type))return}let e=document.createElement(`a`);e.download=`御风-`+s7[t.stage]+`.jpg`,e.href=u.src,e.click()};try{let e=await r();if(!e?.getQrCode)return;let t=new Image;t.src=(await e.getQrCode({path:n,size:360})).base64,await t.decode(),s.drawImage(t,769,527,180,180),u.src=o.toDataURL(`image/jpeg`,.93)}catch{}}var m7=e=>document.getElementById(e);document.body.insertAdjacentHTML(`afterbegin`,`<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover,user-scalable=no">
<meta name="theme-color" content="#101e24">
<link rel="icon" href="data:,"><title>御风 · 穿峡 | 极境 05</title>
<link rel="stylesheet" href="./style.css">
</head>
<body data-mode="load">
<canvas id="view" aria-label="少女峰与瓦伦施塔特的翼装穿峡"></canvas>
<header><div class="logo"><svg viewBox="0 0 54 33"><path d="M1 31 22 3l7 10 6-8 18 26M14 31l15-18 12 18M20 23l7-1 2 4 4-6"/></svg> 极 境 <i></i><b>05 / 08</b></div>
<nav>
<button id="quiet" title="声音" aria-label="声音" aria-pressed="true"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9Z"/><path class="wav" d="M15 8q4 4 0 8M18 5q7 7 0 14"/><path class="off" d="M16 9l6 6m0-6-6 6"/></svg></button>
<button id="quality" aria-haspopup="dialog" aria-expanded="false" title="渲染与光影" disabled>画质</button>
<button id="motion" aria-pressed="false">减晃</button>
<button id="wide" aria-label="全屏" title="全屏"><svg viewBox="0 0 24 24"><path d="M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5"/></svg></button>
<button id="pause" aria-label="暂停" title="暂停"><svg viewBox="0 0 24 24"><path d="M8 5v14m8-14v14" stroke-width="3"/></svg></button>
</nav></header>
<aside id="where"><small>Ⅱ　 /　 THE NEEDLES</small><div>群峰　·　连弯峡谷</div></aside><main>
<div id="load">正在载入山谷</div>
<section id="intro">
<small>JUNGFRAU　 /　 WALENSTADT</small>
<h1>御风</h1>
<h2>瑞士 · 少女峰　 <span id="routeName">群峰穿峡</span></h2>
<div class="profile"><strong>3,039</strong> m　 <i></i>　<strong id="height">424</strong> m</div>
<div id="levels" role="group" aria-label="飞行路线与辅助">
<button data-level="0" aria-pressed="false">沉浸</button>
<button data-level="1" aria-pressed="true">跟飞</button>
<button data-level="2" aria-pressed="false">极限</button>
<button data-level="3" aria-pressed="false">极难</button>
</div>
<div id="controlRow"><span>操控</span>
<div id="controlModes" role="group" aria-label="操控难度">
<button data-control="medium" aria-pressed="true">中等</button>
<button data-control="hard" aria-pressed="false">困难</button>
</div><span id="controlDesc">快速回稳</span></div>
<p id="explain" aria-live="polite">跟住橙色领飞员。左右压弯，松手不会回正。</p>
<div class="actions"><button id="jump" class="solid">跃出山脊　 <span>↗</span></button>
<button id="cut">直达连弯</button></div>
</section>
<section id="stop">
<small id="tag">WALENSEE</small><h3 id="heading">已暂停</h3>
<p id="desc"></p>
<div class="actions"><button class="solid" id="go">继续飞行</button><button id="again">回到山顶</button></div>
</section>
</main>
<footer><span id="guide">拖动环顾　 /　 空格起跳　 /　 飞行中用方向键或滑动微调</span>
<span>© swisstopo　 ·　 原创峡谷</span></footer>
<div id="sector" hidden><strong></strong><span></span></div>
<div id="pressure"></div>
<div id="helm">
 <div id="maneuver" hidden></div>
 <div id="hint"></div>
 <div id="trim"><i></i><div id="needle"></div></div>
 <button id="deploy" hidden>开伞 <kbd>F</kbd><span></span></button>
</div>
<div id="bar"></div>
<output id="meter" hidden></output>
<dialog id="graphics" aria-labelledby="gfxTitle">
 <div class="gfxHead"><div><small>GRAPHICS　 /　 05</small>
 <h2 id="gfxTitle">画质与光影</h2></div>
 <button id="dismiss" title="关闭" aria-label="关闭"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M5 19 19 5"/></svg></button></div>
 <div id="presets" role="group" aria-label="画质预设"></div>
 <p id="presetHint"></p>
 <div id="tuning"></div>
 <div class="gfxRow"><label for="showFps">显示帧率</label><input id="showFps" type="checkbox" role="switch"></div>
 <div id="stats"><span>实际渲染</span><span id="renderSize"></span></div>
 <div class="gfxActions"><button id="recommended">恢复推荐</button><button id="accept">完成</button></div>
</dialog>
<script type="module" src="./main.js"><\/script>
</body></html>\r
`.split(`<body data-mode="load">`)[1].split(`<script type="module"`)[0]);var h7=document.createElement(`div`);h7.id=`airfield`;for(let e of document.querySelectorAll(`header,main,footer,#where,#helm,#sector`))h7.append(e);var g7=document.createElement(`div`);g7.id=`physical`,g7.append(h7),document.body.append(g7);var _7=document.createElement(`div`);_7.className=`gfxScroll`;for(let e of document.querySelectorAll(`#graphics>:not(.gfxHead,.gfxActions)`))_7.append(e);m7(`graphics`).querySelector(`.gfxActions`).before(_7);var v7=[l(2),l(3)],y7=new URLSearchParams(location.search),b7=[`0`,`1`,`2`,`3`].includes(y7.get(`course`))?Number(y7.get(`course`)):1,x7=y7.get(`hard`)===`1`,S7=Number(y7.get(`score`)),C7=S7>0&&S7<=1e4&&Number.isInteger(S7)?S7:0,w7,T7=0,E7,e9=0,t9,n9=e=>`<svg viewBox="0 0 24 24"><path d="${e}"/></svg>`,r9=n9(`M3 19 9 6l4 7 3-5 5 11ZM4 4h3m11 0h2`),i9=n9(`M12 9a6.5 6.5 0 1 0 .1 0M9 10 4 2h5l4 7m0-5 1-2h6l-5 8`),a9=n9(`M6 3h12v5q0 7-6 7T6 8ZM6 5H2q0 7 5 7m11-7h4q0 7-5 7m-5 3v5m-5 1h10`);m7(`intro`).querySelector(`small`).innerHTML=`<button id="pick">${r9}<span id="trail"></span>　选关 ▾</button>`,m7(`intro`).insertAdjacentHTML(`beforeend`,`<div id="extras">
 <button data-tool="ranks">${a9}排行榜</button><button data-tool="badges">${i9}成就 <span></span></button><button data-tool="help">玩法</button>
 </div>`),m7(`stop`).insertAdjacentHTML(`beforeend`,`<div id="after">
 <button data-tool="pick">${r9}选关</button><button data-tool="ranks">${a9}排行榜</button>
 <button data-tool="badges">${i9}成就</button><button id="invite">挑战好友 ↗</button><span id="submit" role="status"></span>
 </div>`),m7(`desc`).insertAdjacentHTML(`beforebegin`,`<div id="result"></div>`),document.body.insertAdjacentHTML(`beforeend`,`<dialog id="hub"><div class="top"><h2 id="hubTitle"></h2><button id="closeHub" aria-label="关闭">×</button></div><div id="inside"></div></dialog><div id="flash" role="status" hidden></div>`);var o9=m7(`hub`);o9.setAttribute(`aria-labelledby`,`hubTitle`);var s9=()=>o9.close();m7(`closeHub`).onclick=s9,o9.onclose=()=>{e9++,m7(`flash`).hidden=!0},o9.onclick=e=>{let t=o9.getBoundingClientRect();e.target===o9&&(e.clientX<t.left||e.clientX>t.right||e.clientY<t.top||e.clientY>t.bottom)&&s9()};function c9(e){let t=m7(`flash`);(o9.open?o9:document.body).append(t),t.textContent=e,t.hidden=!1,clearTimeout(t9),t9=setTimeout(()=>t.hidden=!0,2800)}function l9(e,t){e9++,m7(`hubTitle`).textContent=e,m7(`inside`).innerHTML=t,o9.open||o9.showModal(),m7(`inside`).scrollTop=0}function u9(){Ee.require(`自由选关`,d9)}function d9(){let e=0;try{e=JSON.parse(localStorage.getItem(`col-run-v1`))?.clears||0}catch{}let t=[`九连弯　·　约 2 分 28 秒`,`36 弯　·　约 2 分 48 秒`,`贴壁挑战　·　18 秒`],n=[...l7.clears,e];l9(`选择关卡`,s7.map((e,r)=>`<button class="stage" id="route${r}" data-id="${r}" aria-pressed="${T7===r}">
  <div><small>0${r+1}　/　${r===2?`特别关`:`主线`}${n[r]?`　✓ 已完飞`:``}</small><h3>${e}</h3><span>${t[r]}</span></div>
  <span class="arrow">${r===T7?`当前`:`↗`}</span></button>`).join(``)+`<p>主线保留整段飞行，也可以直达连弯。各关独立计分。</p>`);for(let e of o9.querySelectorAll(`.stage`))e.onclick=()=>{let t=+e.dataset.id;t===2?(s9(),Ee.require(`雪隘挑战`,()=>a7.open(w7))):(s9(),(T7!==t||document.body.dataset.mode!==`ready`)&&w7.choose(t?3:T7===0?w7.current().level:1))}}function f9(){l9(`主线成就`,`<p>已获 ${l7.earned.length} / 6　·　本机完飞 ${l7.clears[0]+l7.clears[1]} 次</p>`+d7.map(([e,t],n)=>`<div class="award"><strong>${l7.earned.includes(n)?`✓`:`0`+(n+1)}</strong><div>${e}<p>${t}</p></div></div>`).join(``)+`<p>雪隘的 6 项贴壁成就在特别关内查看。</p>`)}function p9(){l9(`第一次飞？`,`<article>
 <h4>先试试沉浸</h4>自动领航、开伞，适合看全程。跟飞模式需要自己转弯，朝金色指针偏向的一侧轻推，提前松手。
 <h4>方向键、WASD 或按住拖动</h4>左右压弯，上下调高低。钻洞看亮处，遇到石桥可上越或下穿。极限与极难需按 F 或点开伞。空格暂停。
 <h4>手动完飞再计分</h4>基础 4000 分，九连弯看落点，36 弯看开伞时间离窗口中心多近，最多再得 4000 分。九连弯的极限模式加 1000，困难操控加 800，从山顶起飞加 200，每次重试扣 500。
 <p>特别关「雪隘」从选关进入，单独比贴壁时长。</p></article>`)}function m9(){d({open:l9,root:document,board:v7[T7],name:s7[T7],localRows:l7.runs[T7],describe:e=>o7[e.level]+` · `+(e.hard?`困难`:`中等`)+` · 重试 `+e.attempts+` 次`,format:e=>e+` 分`})}m7(`invite`).onclick=()=>{let e=E7,t=`index.html?course=`+e.level+`&hard=`+Number(e.hard&&e.level!==0)+(e.score?`&score=`+e.score:``),n=`我在 B 站 Toy《御风 · 穿峡》飞过了`+(e.long?`36 弯`:`九连弯`)+(e.score?`，拿到 `+e.score+` 分。你能超越我吗？`:`，一起来看瓦伦湖吧！`),i=n+(ht()?` `+new URL(t,location.href).href:``);l9(`挑战好友`,`<div id="card" class="card${T7}"><small>极境　/　御风 · 穿峡</small><h3>${s7[T7]}</h3><strong>${e.score?e.score+` 分`:`完飞`}</strong><div>${o7[e.level]}　·　${e.detail}</div></div>
 <p>${n}</p><div class="tabs"><button id="send">分享挑战</button><button id="copy">复制文案</button><button id="save" disabled>保存战绩</button></div><textarea readonly hidden id="copyText"></textarea>`),p7(m7(`card`),e,t).catch(()=>{m7(`save`)?.setAttribute(`hidden`,``)}),m7(`copyText`).value=i;let a=async()=>{try{await navigator.clipboard.writeText(i),c9(`挑战文案已复制`)}catch{m7(`copyText`)&&(m7(`copyText`).hidden=!1,m7(`copyText`).select())}};m7(`copy`).onclick=a,m7(`send`).onclick=async()=>{let e=await r();try{if(e?.share){await e.share({path:t});return}}catch(e){if(/cancel/i.test(e?.type))return}try{if(navigator.share){await navigator.share({text:i});return}}catch(e){if(e.name===`AbortError`)return}await a()}},m7(`pick`).onclick=u9;for(let e of document.querySelectorAll(`[data-tool]`))e.onclick={pick:u9,badges:f9,ranks:()=>m9(),help:p9}[e.dataset.tool];window.flightHub={level:b7<2?b7:1,hard:!1,access:Ee,connect(e){w7=e,Ee.start(()=>{w7.pause(),a7.pause()},()=>{a7.close(),o9.open&&s9(),w7.free()},()=>{Ee.unlocked()&&(y7.get(`route`)===`snow`?a7.open(w7):(b7>=2||x7||location.hash.startsWith(`#36`))&&w7.choose(location.hash.startsWith(`#36`)?3:b7,x7||location.hash===`#36-hard`))})},busy:()=>o9.open||Ee.isOpen()||a7.active(),selected(e){T7=Number(e===3),m7(`trail`).textContent=T7?`02　风之涌动 · 36 弯`:`01　群峰穿峡 · 九连弯`,C7&&e===b7&&(m7(`explain`).textContent=`好友挑战 `+C7+` 分　·　`+m7(`explain`).textContent)},screen(e,t){if(m7(`flash`).hidden=!0,m7(`invite`).hidden=e!==`end`,m7(`result`).textContent=``,e===`end`){E7=f7(t);let{score:e,earned:n,prev:r,detail:i,attempts:a}=E7,o=C7&&t.level===b7?e>C7?`超越好友`:`还差 `+(C7+1-e)+` 分超越好友`:e>r&&r?`刷新本机纪录`:``;m7(`result`).textContent=(e?e+` 分　`:`沉浸完飞　`)+o,m7(`desc`).textContent=(e?i:`已飞抵瓦伦湖畔`)+`　·　`+(a?`重试 `+a+` 次`:`一趟通过`)+(n.length?`　·　解锁「`+n[0]+`」`:``)+(u7?``:`　·　仅本次保存`)}let n=m7(`submit`);if(n.hidden=e!==`end`||!E7?.score,!n.hidden){let e=E7;u(v7[e.stage],e,n,()=>E7===e)}m7(`extras`).querySelector(`span`).textContent=l7.earned.length+`/6`}};var h9=JSON.parse(`[[-71.25,84.75,3040.34],[-71.036,85.168,3040.43],[-70.813,85.593,3040.497],[-70.571,86.035,3040.518],[-70.304,86.501,3040.47],[-70.0,87.0,3040.33],[-69.655,87.537,3040.078],[-69.273,88.11,3039.71],[-68.865,88.714,3039.225],[-68.437,89.346,3038.622],[-68.0,90.0,3037.9],[-67.559,90.673,3037.059],[-67.114,91.367,3036.102],[-66.661,92.085,3035.034],[-66.197,92.829,3033.858],[-65.719,93.602,3032.58],[-65.223,94.407,3031.204],[-64.707,95.246,3029.733],[-64.166,96.123,3028.173],[-63.598,97.04,3026.527],[-63.0,98.0,3024.8],[-62.368,99.006,3022.995],[-61.702,100.063,3021.111],[-61.0,101.177,3019.148],[-60.261,102.352,3017.101],[-59.484,103.595,3014.971],[-58.669,104.909,3012.755],[-57.814,106.302,3010.452],[-56.918,107.778,3008.06],[-55.98,109.342,3005.576],[-55.0,111.0,3003.0],[-53.976,112.755,3000.329],[-52.91,114.604,2997.564],[-51.803,116.539,2994.704],[-50.656,118.555,2991.748],[-49.469,120.645,2988.697],[-48.246,122.804,2985.55],[-46.986,125.025,2982.307],[-45.691,127.302,2978.968],[-44.362,129.629,2975.532],[-43.0,132.0,2972.0],[-41.607,134.41,2968.372],[-40.185,136.859,2964.653],[-38.736,139.35,2960.851],[-37.262,141.885,2956.973],[-35.765,144.465,2953.024],[-34.247,147.093,2949.012],[-32.71,149.77,2944.944],[-31.157,152.499,2940.826],[-29.59,155.282,2936.665],[-28.01,158.12,2932.468],[-26.42,161.016,2928.242],[-24.822,163.971,2923.993],[-23.217,166.988,2919.728],[-21.61,170.069,2915.455],[-20.0,173.215,2911.179],[-18.391,176.429,2906.907],[-16.784,179.712,2902.646],[-15.182,183.067,2898.404],[-13.586,186.496,2894.186],[-12.0,190.0,2890.0],[-10.424,193.581,2885.851],[-8.862,197.236,2881.738],[-7.314,200.962,2877.66],[-5.782,204.757,2873.615],[-4.269,208.615,2869.601],[-2.775,212.535,2865.618],[-1.304,216.512,2861.662],[0.144,220.545,2857.732],[1.566,224.628,2853.827],[2.96,228.76,2849.945],[4.326,232.937,2846.084],[5.66,237.155,2842.242],[6.962,241.411,2838.418],[8.229,245.702,2834.61],[9.459,250.025,2830.816],[10.651,254.376,2827.035],[11.803,258.753,2823.264],[12.913,263.151,2819.503],[13.979,267.568,2815.748],[15.0,272.0,2812.0],[15.973,276.445,2808.256],[16.898,280.9,2804.517],[17.774,285.367,2800.783],[18.601,289.844,2797.055],[19.376,294.331,2793.335],[20.101,298.827,2789.623],[20.773,303.332,2785.919],[21.392,307.844,2782.225],[21.957,312.364,2778.541],[22.468,316.891,2774.869],[22.923,321.424,2771.208],[23.322,325.963,2767.56],[23.665,330.508,2763.926],[23.949,335.056,2760.306],[24.175,339.609,2756.702],[24.342,344.165,2753.113],[24.448,348.725,2749.541],[24.494,353.286,2745.987],[24.478,357.849,2742.451],[24.399,362.414,2738.934],[24.257,366.979,2735.438],[24.051,371.544,2731.962],[23.78,376.109,2728.507],[23.443,380.672,2725.076],[23.04,385.234,2721.667],[22.57,389.794,2718.282],[22.032,394.351,2714.922],[21.424,398.905,2711.588],[20.747,403.455,2708.281],[20.0,408.0,2705.0],[19.182,412.54,2701.747],[18.296,417.076,2698.521],[17.346,421.607,2695.321],[16.336,426.133,2692.144],[15.267,430.656,2688.991],[14.145,435.174,2685.86],[12.972,439.689,2682.749],[11.752,444.2,2679.658],[10.489,448.708,2676.584],[9.185,453.213,2673.527],[7.845,457.715,2670.486],[6.472,462.214,2667.459],[5.068,466.711,2664.446],[3.639,471.206,2661.444],[2.186,475.699,2658.452],[0.714,480.19,2655.47],[-0.774,484.679,2652.496],[-2.274,489.167,2649.529],[-3.784,493.654,2646.567],[-5.299,498.14,2643.61],[-6.816,502.625,2640.656],[-8.332,507.11,2637.703],[-9.844,511.595,2634.752],[-11.347,516.08,2631.799],[-12.838,520.565,2628.845],[-14.315,525.05,2625.887],[-15.772,529.536,2622.925],[-17.208,534.023,2619.957],[-18.619,538.511,2616.983],[-20.0,543.0,2614.0],[-21.35,547.491,2611.008],[-22.669,551.983,2608.007],[-23.959,556.476,2604.998],[-25.222,560.971,2601.981],[-26.458,565.467,2598.956],[-27.67,569.964,2595.924],[-28.86,574.462,2592.885],[-30.029,578.961,2589.841],[-31.178,583.461,2586.791],[-32.309,587.962,2583.735],[-33.424,592.464,2580.675],[-34.525,596.966,2577.611],[-35.613,601.469,2574.543],[-36.689,605.972,2571.471],[-37.756,610.476,2568.397],[-38.814,614.981,2565.32],[-39.866,619.485,2562.242],[-40.914,623.99,2559.162],[-41.958,628.495,2556.081],[-487.0,685.0,2195.75],[-486.701,688.711,2192.769],[-486.403,692.422,2189.826],[-486.108,696.133,2186.921],[-485.816,699.844,2184.051],[-485.527,703.555,2181.217],[-485.242,707.266,2178.417],[-484.962,710.977,2175.651],[-484.686,714.688,2172.918],[-484.417,718.399,2170.216],[-484.153,722.109,2167.546],[-483.896,725.82,2164.906],[-483.647,729.531,2162.296],[-483.405,733.242,2159.714],[-483.171,736.953,2157.16],[-482.946,740.664,2154.633],[-482.731,744.375,2152.132],[-482.526,748.086,2149.656],[-482.331,751.797,2147.204],[-482.147,755.508,2144.776],[-481.975,759.219,2142.37],[-481.815,762.93,2139.987],[-481.667,766.641,2137.624],[-481.533,770.352,2135.281],[-481.413,774.063,2132.958],[-481.306,777.774,2130.653],[-481.215,781.485,2128.366],[-481.139,785.196,2126.095],[-481.079,788.906,2123.84],[-481.035,792.617,2121.601],[-481.009,796.328,2119.375],[-481.0,800.039,2117.163],[-480.899,803.75,2114.963],[-480.6,807.461,2112.775],[-480.113,811.172,2110.598],[-479.446,814.883,2108.43],[-478.607,818.594,2106.272],[-477.605,822.305,2104.122],[-476.45,826.016,2101.979],[-475.148,829.727,2099.843],[-473.709,833.438,2097.713],[-472.142,837.149,2095.587],[-470.455,840.86,2093.466],[-468.656,844.571,2091.348],[-466.755,848.282,2089.232],[-464.759,851.993,2087.117],[-462.677,855.704,2085.003],[-460.519,859.414,2082.889],[-458.291,863.125,2080.774],[-456.004,866.836,2078.657],[-453.665,870.547,2076.537],[-451.284,874.258,2074.414],[-448.868,877.969,2072.286],[-446.426,881.68,2070.152],[-443.967,885.391,2068.013],[-441.5,889.102,2065.867],[-439.033,892.813,2063.712],[-436.574,896.524,2061.549],[-434.132,900.235,2059.377],[-431.716,903.946,2057.194],[-429.335,907.657,2055.0],[-426.996,911.368,2052.759],[-424.709,915.079,2050.437],[-422.481,918.79,2048.036],[-420.323,922.501,2045.56],[-418.241,926.212,2043.01],[-416.245,929.922,2040.39],[-414.344,933.633,2037.701],[-412.545,937.344,2034.947],[-410.858,941.055,2032.129],[-409.291,944.766,2029.25],[-407.852,948.477,2026.313],[-406.55,952.188,2023.32],[-405.395,955.899,2020.274],[-404.393,959.61,2017.177],[-403.554,963.321,2014.031],[-402.887,967.032,2010.84],[-402.4,970.743,2007.605],[-402.101,974.454,2004.33],[-402.0,978.165,2001.016],[-402.13,981.876,1997.667],[-402.512,985.587,1994.284],[-403.135,989.298,1990.87],[-403.987,993.009,1987.428],[-405.057,996.719,1983.96],[-406.334,1000.43,1980.469],[-407.805,1004.141,1976.957],[-409.46,1007.852,1973.426],[-411.287,1011.563,1969.88],[-413.274,1015.274,1966.32],[-415.411,1018.985,1962.75],[-417.685,1022.696,1959.171],[-420.085,1026.407,1955.587],[-422.6,1030.118,1951.999],[-425.218,1033.829,1948.41],[-427.927,1037.54,1944.823],[-430.717,1041.251,1941.24],[-433.576,1044.962,1937.664],[-436.492,1048.673,1934.097],[-439.454,1052.384,1930.541],[-442.45,1056.095,1927.0],[-445.469,1059.806,1923.475],[-448.5,1063.517,1919.97],[-451.531,1067.227,1916.486],[-454.55,1070.938,1913.027],[-457.546,1074.649,1909.594],[-460.508,1078.36,1906.19],[-463.424,1082.071,1902.818],[-466.283,1085.782,1899.48],[-469.073,1089.493,1896.179],[-471.782,1093.204,1892.917],[-474.4,1096.915,1889.696],[-476.915,1100.626,1886.52],[-479.315,1104.337,1883.39],[-481.589,1108.048,1880.31],[-483.726,1111.759,1877.281],[-485.713,1115.47,1874.307],[-487.54,1119.181,1871.389],[-489.195,1122.892,1868.53],[-490.666,1126.603,1865.733],[-491.943,1130.314,1863.0],[-493.013,1134.024,1860.293],[-493.865,1137.735,1857.57],[-494.488,1141.446,1854.834],[-494.87,1145.157,1852.084],[-495.0,1148.868,1849.321],[-494.874,1152.579,1846.545],[-494.503,1156.29,1843.757],[-493.9,1160.001,1840.957],[-493.078,1163.712,1838.146],[-492.049,1167.423,1835.324],[-490.825,1171.134,1832.491],[-489.42,1174.845,1829.649],[-487.846,1178.556,1826.797],[-486.115,1182.267,1823.936],[-484.24,1185.978,1821.067],[-482.233,1189.689,1818.189],[-480.107,1193.4,1815.304],[-477.875,1197.111,1812.413],[-475.548,1200.822,1809.514],[-473.14,1204.532,1806.609],[-470.663,1208.243,1803.699],[-468.13,1211.954,1800.783],[-465.553,1215.665,1797.863],[-462.944,1219.376,1794.939],[-460.317,1223.087,1792.011],[-457.683,1226.798,1789.079],[-455.056,1230.509,1786.145],[-452.447,1234.22,1783.208],[-449.87,1237.931,1780.269],[-447.337,1241.642,1777.329],[-444.86,1245.353,1774.389],[-442.452,1249.064,1771.447],[-440.125,1252.775,1768.506],[-437.893,1256.486,1765.565],[-435.767,1260.197,1762.625],[-433.76,1263.908,1759.687],[-431.885,1267.619,1756.75],[-430.154,1271.329,1753.816],[-428.58,1275.04,1750.884],[-427.175,1278.751,1747.956],[-425.951,1282.462,1745.032],[-424.922,1286.173,1742.112],[-424.1,1289.884,1739.197],[-423.497,1293.595,1736.287],[-423.126,1297.306,1733.382],[-423.0,1301.017,1730.484],[-423.122,1304.728,1727.592],[-423.48,1308.439,1724.708],[-424.066,1312.15,1721.831],[-424.869,1315.861,1718.962],[-425.881,1319.572,1716.102],[-427.092,1323.283,1713.25],[-428.493,1326.994,1710.408],[-430.073,1330.705,1707.576],[-431.824,1334.416,1704.755],[-433.736,1338.127,1701.944],[-435.8,1341.837,1699.145],[-438.005,1345.548,1696.357],[-440.344,1349.259,1693.582],[-442.805,1352.97,1690.819],[-445.38,1356.681,1688.07],[-448.06,1360.392,1685.334],[-450.834,1364.103,1682.613],[-453.693,1367.814,1679.906],[-456.628,1371.525,1677.215],[-459.629,1375.236,1674.539],[-462.688,1378.947,1671.879],[-465.793,1382.658,1669.235],[-468.937,1386.369,1666.609],[-472.109,1390.08,1664.0],[-475.3,1393.791,1661.413],[-478.5,1397.502,1658.852],[-481.7,1401.213,1656.316],[-484.891,1404.924,1653.802],[-488.063,1408.634,1651.309],[-491.207,1412.345,1648.836],[-494.312,1416.056,1646.381],[-497.371,1419.767,1643.943],[-500.372,1423.478,1641.521],[-503.307,1427.189,1639.112],[-506.166,1430.9,1636.716],[-508.94,1434.611,1634.33],[-511.62,1438.322,1631.954],[-514.195,1442.033,1629.585],[-516.656,1445.744,1627.223],[-518.995,1449.455,1624.866],[-521.2,1453.166,1622.512],[-523.264,1456.877,1620.16],[-525.176,1460.588,1617.809],[-526.927,1464.299,1615.456],[-528.507,1468.01,1613.101],[-529.908,1471.721,1610.742],[-531.119,1475.432,1608.377],[-532.131,1479.142,1606.005],[-532.934,1482.853,1603.625],[-533.52,1486.564,1601.235],[-533.878,1490.275,1598.833],[-534.0,1493.986,1596.418],[-533.852,1497.697,1593.989],[-533.417,1501.408,1591.544],[-532.713,1505.119,1589.081],[-531.755,1508.83,1586.6],[-530.56,1512.541,1584.098],[-529.145,1516.252,1581.574],[-527.525,1519.963,1579.027],[-525.718,1523.674,1576.455],[-523.738,1527.385,1573.856],[-521.604,1531.096,1571.23],[-519.33,1534.807,1568.574],[-516.934,1538.518,1565.888],[-514.432,1542.229,1563.169],[-511.84,1545.94,1560.417],[-509.174,1549.65,1557.629],[-506.451,1553.361,1554.804],[-503.687,1557.072,1551.941],[-500.898,1560.783,1549.038],[-498.102,1564.494,1546.094],[-495.313,1568.205,1543.108],[-492.549,1571.916,1540.077],[-489.826,1575.627,1537.0],[-487.16,1579.338,1533.865],[-484.568,1583.049,1530.66],[-482.066,1586.76,1527.388],[-479.67,1590.471,1524.053],[-477.396,1594.182,1520.655],[-475.262,1597.893,1517.198],[-473.282,1601.604,1513.684],[-471.475,1605.315,1510.115],[-469.855,1609.026,1506.494],[-468.44,1612.737,1502.824],[-467.245,1616.447,1499.106],[-466.287,1620.158,1495.344],[-465.583,1623.869,1491.539],[-465.148,1627.58,1487.695],[-465.0,1631.291,1483.812],[-465.133,1635.002,1479.895],[-465.526,1638.713,1475.946],[-466.167,1642.424,1471.966],[-467.046,1646.135,1467.959],[-468.153,1649.846,1463.926],[-469.477,1653.557,1459.87],[-471.007,1657.268,1455.795],[-472.733,1660.979,1451.701],[-474.645,1664.69,1447.592],[-476.731,1668.401,1443.47],[-478.981,1672.112,1439.337],[-481.384,1675.823,1435.196],[-483.931,1679.534,1431.05],[-486.609,1683.245,1426.9],[-489.41,1686.955,1422.75],[-492.321,1690.666,1418.601],[-495.333,1694.377,1414.457],[-498.435,1698.088,1410.318],[-501.617,1701.799,1406.189],[-504.867,1705.51,1402.072],[-508.175,1709.221,1397.968],[-511.532,1712.932,1393.881],[-514.925,1716.643,1389.812],[-518.344,1720.354,1385.764],[-521.78,1724.065,1381.741],[-525.22,1727.776,1377.743],[-528.656,1731.487,1373.774],[-532.075,1735.198,1369.836],[-535.468,1738.909,1365.931],[-538.825,1742.62,1362.062],[-542.133,1746.331,1358.232],[-545.383,1750.042,1354.442],[-548.565,1753.752,1350.696],[-551.667,1757.463,1346.995],[-554.679,1761.174,1343.343],[-557.59,1764.885,1339.74],[-560.391,1768.596,1336.191],[-563.069,1772.307,1332.698],[-565.616,1776.018,1329.262],[-568.019,1779.729,1325.887],[-570.269,1783.44,1322.574],[-572.355,1787.151,1319.326],[-574.267,1790.862,1316.147],[-575.993,1794.573,1313.037],[-577.523,1798.284,1310.0],[-578.847,1801.995,1307.021],[-579.954,1805.706,1304.083],[-580.833,1809.417,1301.185],[-581.474,1813.128,1298.326],[-581.867,1816.839,1295.504],[-582.0,1820.55,1292.717],[-581.873,1824.26,1289.966],[-581.503,1827.971,1287.248],[-580.902,1831.682,1284.562],[-580.084,1835.393,1281.907],[-579.062,1839.104,1279.281],[-577.851,1842.815,1276.684],[-576.463,1846.526,1274.113],[-574.913,1850.237,1271.568],[-573.214,1853.948,1269.047],[-571.379,1857.659,1266.55],[-569.422,1861.37,1264.074],[-567.356,1865.081,1261.619],[-565.196,1868.792,1259.182],[-562.954,1872.503,1256.764],[-560.645,1876.214,1254.362],[-558.281,1879.925,1251.975],[-555.877,1883.636,1249.603],[-553.445,1887.347,1247.243],[-551.0,1891.058,1244.894],[-548.555,1894.768,1242.556],[-546.123,1898.479,1240.226],[-543.719,1902.19,1237.904],[-541.355,1905.901,1235.588],[-539.046,1909.612,1233.277],[-536.804,1913.323,1230.97],[-534.644,1917.034,1228.664],[-532.578,1920.745,1226.36],[-530.621,1924.456,1224.056],[-528.786,1928.167,1221.75],[-527.087,1931.878,1219.441],[-525.537,1935.589,1217.128],[-524.149,1939.3,1214.81],[-522.938,1943.011,1212.485],[-521.916,1946.722,1210.152],[-521.098,1950.433,1207.809],[-520.497,1954.144,1205.456],[-520.127,1957.855,1203.091],[-520.0,1961.565,1200.713],[-520.119,1965.276,1198.32],[-520.468,1968.987,1195.911],[-521.041,1972.698,1193.486],[-521.827,1976.409,1191.042],[-522.818,1980.12,1188.578],[-524.006,1983.831,1186.093],[-525.381,1987.542,1183.586],[-526.935,1991.253,1181.056],[-528.66,1994.964,1178.5],[-530.545,1998.675,1175.919],[-532.584,2002.386,1173.31],[-534.767,2006.097,1170.672],[-537.084,2009.808,1168.004],[-539.529,2013.519,1165.305],[-542.091,2017.23,1162.573],[-544.762,2020.941,1159.808],[-547.534,2024.652,1157.007],[-550.397,2028.363,1154.169],[-553.343,2032.073,1151.294],[-556.364,2035.784,1148.38],[-559.449,2039.495,1145.425],[-562.592,2043.206,1142.429],[-565.783,2046.917,1139.389],[-569.012,2050.628,1136.305],[-572.273,2054.339,1133.176],[-575.555,2058.05,1130.0],[-578.85,2061.761,1126.759],[-582.15,2065.472,1123.437],[-585.445,2069.183,1120.039],[-588.727,2072.894,1116.569],[-591.988,2076.605,1113.03],[-595.217,2080.316,1109.426],[-598.408,2084.027,1105.762],[-601.551,2087.738,1102.04],[-604.636,2091.449,1098.265],[-607.657,2095.16,1094.44],[-610.603,2098.87,1090.57],[-613.466,2102.581,1086.658],[-616.238,2106.292,1082.708],[-618.909,2110.003,1078.724],[-621.471,2113.714,1074.71],[-623.916,2117.425,1070.669],[-626.233,2121.136,1066.606],[-628.416,2124.847,1062.524],[-630.455,2128.558,1058.428],[-632.34,2132.269,1054.32],[-634.065,2135.98,1050.205],[-635.619,2139.691,1046.087],[-636.994,2143.402,1041.969],[-638.182,2147.113,1037.855],[-639.173,2150.824,1033.75],[-639.959,2154.535,1029.657],[-640.532,2158.246,1025.579],[-640.881,2161.957,1021.521],[-641.0,2165.668,1017.487],[-640.87,2169.378,1013.48],[-640.492,2173.089,1009.504],[-639.878,2176.8,1005.564],[-639.045,2180.511,1001.662],[-638.007,2184.222,997.803],[-636.778,2187.933,993.99],[-635.373,2191.644,990.228],[-633.807,2195.355,986.52],[-632.094,2199.066,982.87],[-630.249,2202.777,979.282],[-628.287,2206.488,975.76],[-626.222,2210.199,972.307],[-624.07,2213.91,968.928],[-621.844,2217.621,965.626],[-619.559,2221.332,962.406],[-617.23,2225.043,959.27],[-614.873,2228.754,956.223],[-612.5,2232.465,953.269],[-610.127,2236.175,950.411],[-607.77,2239.886,947.653],[-605.441,2243.597,945.0],[-603.156,2247.308,942.403],[-600.93,2251.019,939.811],[-598.778,2254.73,937.224],[-596.713,2258.441,934.642],[-594.751,2262.152,932.065],[-592.906,2265.863,929.493],[-591.193,2269.574,926.926],[-589.627,2273.285,924.364],[-588.222,2276.996,921.806],[-586.993,2280.707,919.254],[-585.955,2284.418,916.705],[-585.122,2288.129,914.162],[-584.508,2291.84,911.623],[-584.13,2295.551,909.088],[-584.0,2299.262,906.558],[-584.114,2302.973,904.031],[-584.451,2306.683,901.509],[-585.004,2310.394,898.992],[-585.764,2314.105,896.478],[-586.725,2317.816,893.968],[-587.878,2321.527,891.462],[-589.217,2325.238,888.96],[-590.734,2328.949,886.462],[-592.42,2332.66,883.967],[-594.269,2336.371,881.476],[-596.273,2340.082,878.989],[-598.425,2343.793,876.505],[-600.716,2347.504,874.024],[-603.14,2351.215,871.547],[-605.688,2354.926,869.073],[-608.354,2358.637,866.602],[-611.129,2362.348,864.135],[-614.006,2366.059,861.67],[-616.978,2369.77,859.209],[-620.036,2373.48,856.75],[-623.175,2377.191,854.294],[-626.384,2380.902,851.841],[-629.659,2384.613,849.391],[-632.989,2388.324,846.944],[-636.369,2392.035,844.499],[-639.791,2395.746,842.056],[-643.247,2399.457,839.616],[-646.729,2403.168,837.178],[-650.23,2406.879,834.743],[-653.742,2410.59,832.31],[-657.258,2414.301,829.879],[-660.77,2418.012,827.45],[-664.271,2421.723,825.023],[-667.753,2425.434,822.598],[-671.209,2429.145,820.175],[-674.631,2432.856,817.754],[-678.011,2436.567,815.334],[-681.341,2440.278,812.916],[-684.616,2443.988,810.5],[-687.825,2447.699,808.085],[-690.964,2451.41,805.672],[-694.022,2455.121,803.26],[-696.994,2458.832,800.85],[-699.871,2462.543,798.44],[-702.646,2466.254,796.032],[-705.312,2469.965,793.625],[-707.86,2473.676,791.219],[-710.284,2477.387,788.814],[-712.575,2481.098,786.41],[-714.727,2484.809,784.007],[-716.731,2488.52,781.604],[-718.58,2492.231,779.202],[-720.266,2495.942,776.801],[-721.783,2499.653,774.4],[-723.122,2503.364,772.0],[-724.275,2507.075,769.559],[-725.236,2510.786,767.037],[-725.996,2514.496,764.438],[-726.549,2518.207,761.765],[-726.886,2521.918,759.021],[-727.0,2525.629,756.211],[-727.012,2529.34,753.337],[-727.044,2533.051,750.403],[-727.094,2536.762,747.411],[-727.159,2540.473,744.367],[-727.233,2544.184,741.272],[-727.315,2547.895,738.13],[-727.401,2551.606,734.944],[-727.487,2555.317,731.719],[-727.57,2559.028,728.457],[-727.646,2562.739,725.162],[-727.711,2566.45,721.836],[-727.764,2570.161,718.484],[-727.799,2573.872,715.109],[-727.813,2577.583,711.714],[-727.804,2581.293,708.303],[-727.767,2585.004,704.878],[-727.699,2588.715,701.444],[-727.597,2592.426,698.003],[-727.456,2596.137,694.559],[-727.275,2599.848,691.116],[-727.049,2603.559,687.676],[-726.774,2607.27,684.244],[-726.448,2610.981,680.822],[-726.067,2614.692,677.414],[-725.667,2618.581,674.123],[-725.25,2622.647,671.056],[-724.815,2626.867,668.207],[-724.362,2631.21,665.552],[-723.89,2635.646,663.059],[-723.399,2640.152,660.698],[-722.885,2644.715,658.456],[-722.345,2649.337,656.344],[-721.772,2654.026,654.394],[-721.16,2658.794,652.66],[-720.502,2663.649,651.208],[-719.79,2668.586,650.103],[-719.016,2673.586,649.394],[-718.175,2678.618,649.101],[-717.265,2683.644,649.204],[-716.282,2688.639,649.648],[-715.224,2693.588,650.358],[-714.086,2698.491,651.245],[-712.867,2703.357,652.218],[-711.561,2708.201,653.191],[-710.163,2713.035,654.082],[-708.668,2717.866,654.816],[-707.073,2722.693,655.334],[-705.378,2727.507,655.598],[-703.588,2732.293,655.593],[-701.707,2737.037,655.331],[-699.739,2741.728,654.847],[-697.687,2746.362,654.188],[-695.553,2750.94,653.41],[-693.336,2755.466,652.562],[-691.038,2759.947,651.693],[-688.661,2764.389,650.838],[-686.206,2768.798,650.028],[-683.676,2773.175,649.282],[-681.074,2777.523,648.615],[-678.403,2781.841,648.037],[-675.667,2786.13,647.555],[-672.869,2790.39,647.173],[-670.014,2794.619,646.895],[-667.104,2798.817,646.724],[-664.144,2802.982,646.657],[-661.138,2807.115,646.691],[-658.09,2811.215,646.814],[-655.0,2815.281,647.008],[-651.871,2819.314,647.25],[-648.701,2823.314,647.512],[-645.49,2827.282,647.763],[-642.239,2831.22,647.973],[-638.947,2835.126,648.119],[-635.615,2839.0,648.185],[-632.306,2842.609,647.386],[-628.994,2846.216,646.587],[-625.678,2849.818,645.787],[-622.353,2853.413,644.985],[-619.018,2856.998,644.18],[-615.671,2860.571,643.373],[-612.308,2864.13,642.562],[-608.926,2867.672,641.746],[-605.524,2871.195,640.925],[-602.099,2874.696,640.099],[-598.648,2878.174,639.267],[-595.169,2881.625,638.428],[-591.658,2885.048,637.582],[-588.114,2888.439,636.728],[-584.534,2891.797,635.865],[-580.915,2895.119,634.993],[-577.255,2898.403,634.111],[-573.551,2901.646,633.219],[-569.8,2904.846,632.315],[-566.0,2908.0,631.4],[-562.149,2911.107,630.473],[-558.249,2914.168,629.534],[-554.301,2917.183,628.584],[-550.307,2920.154,627.623],[-546.269,2923.082,626.651],[-542.19,2925.969,625.67],[-538.071,2928.815,624.68],[-533.915,2931.622,623.681],[-529.723,2934.392,622.673],[-525.497,2937.124,621.658],[-521.24,2939.821,620.636],[-516.953,2942.484,619.607],[-512.638,2945.114,618.571],[-508.298,2947.713,617.53],[-503.934,2950.281,616.484],[-499.548,2952.82,615.432],[-495.143,2955.331,614.377],[-490.72,2957.815,613.318],[-486.282,2960.274,612.256],[-481.829,2962.709,611.19],[-477.366,2965.12,610.123],[-472.892,2967.51,609.054],[-468.411,2969.88,607.984],[-463.925,2972.231,606.913],[-459.435,2974.563,605.842],[-454.943,2976.879,604.771],[-450.452,2979.179,603.701],[-445.963,2981.465,602.632],[-441.478,2983.739,601.565],[-437.0,2986.0,600.5],[-432.53,2988.251,599.438],[-428.067,2990.49,598.379],[-423.61,2992.717,597.323],[-419.157,2994.931,596.271],[-414.708,2997.131,595.221],[-410.261,2999.316,594.176],[-405.816,3001.485,593.134],[-401.37,3003.638,592.096],[-396.922,3005.773,591.063],[-392.472,3007.89,590.033],[-388.018,3009.987,589.009],[-383.559,3012.065,587.988],[-379.093,3014.121,586.973],[-374.62,3016.155,585.962],[-370.138,3018.167,584.957],[-365.646,3020.154,583.957],[-361.142,3022.118,582.962],[-356.626,3024.055,581.973],[-352.096,3025.967,580.989],[-347.551,3027.851,580.012],[-342.989,3029.707,579.041],[-338.41,3031.534,578.075],[-333.813,3033.331,577.117],[-329.195,3035.097,576.165],[-324.556,3036.832,575.219],[-319.895,3038.534,574.281],[-315.21,3040.203,573.35],[-310.5,3041.837,572.426],[-305.764,3043.437,571.509],[-301.0,3045.0,570.6],[-296.208,3046.527,569.699],[-291.39,3048.018,568.805],[-286.547,3049.476,567.92],[-281.682,3050.901,567.043],[-276.796,3052.297,566.174],[-271.892,3053.663,565.314],[-266.972,3055.002,564.463],[-262.037,3056.315,563.621],[-257.09,3057.605,562.788],[-252.133,3058.872,561.964],[-247.167,3060.118,561.149],[-242.196,3061.345,560.345],[-237.22,3062.555,559.55],[-232.243,3063.748,558.764],[-227.265,3064.928,557.99],[-222.29,3066.094,557.225],[-217.318,3067.25,556.471],[-212.353,3068.396,555.728],[-207.396,3069.534,554.995],[-202.45,3070.666,554.273],[-197.515,3071.794,553.563],[-192.596,3072.918,552.864],[-187.692,3074.041,552.176],[-182.807,3075.164,551.5],[-177.943,3076.29,550.836],[-173.101,3077.418,550.184],[-168.284,3078.552,549.545],[-163.493,3079.693,548.917],[-158.731,3080.841,548.302],[-154.0,3082.0,547.7],[-149.302,3083.17,547.111],[-144.637,3084.351,546.534],[-140.007,3085.542,545.97],[-135.414,3086.742,545.418],[-130.857,3087.951,544.878],[-126.338,3089.168,544.351],[-121.858,3090.393,543.835],[-117.419,3091.624,543.331],[-113.02,3092.862,542.838],[-108.664,3094.104,542.356],[-104.351,3095.352,541.885],[-100.082,3096.603,541.426],[-95.859,3097.857,540.977],[-91.682,3099.114,540.538],[-87.552,3100.373,540.11],[-83.471,3101.633,539.692],[-79.439,3102.893,539.284],[-75.458,3104.153,538.885],[-71.528,3105.412,538.496],[-67.651,3106.669,538.117],[-63.827,3107.925,537.747],[-60.058,3109.177,537.386],[-56.345,3110.425,537.034],[-52.689,3111.669,536.69],[-49.09,3112.908,536.355],[-45.55,3114.14,536.028],[-42.07,3115.367,535.709],[-38.651,3116.586,535.398],[-35.294,3117.797,535.095],[-32.0,3119.0,534.8],[-28.77,3120.194,534.512],[-25.601,3121.378,534.231],[-22.494,3122.554,533.957],[-19.447,3123.721,533.689],[-16.457,3124.88,533.427],[-13.523,3126.031,533.171],[-10.645,3127.175,532.92],[-7.819,3128.311,532.675],[-5.045,3129.44,532.434],[-2.322,3130.562,532.197],[0.353,3131.678,531.965],[2.981,3132.788,531.737],[5.564,3133.891,531.512],[8.102,3134.989,531.29],[10.599,3136.081,531.071],[13.054,3137.168,530.854],[15.47,3138.25,530.64],[17.848,3139.328,530.427],[20.19,3140.401,530.216],[22.497,3141.471,530.006],[24.771,3142.536,529.797],[27.014,3143.598,529.589],[29.226,3144.657,529.38],[31.41,3145.712,529.172],[33.567,3146.765,528.963],[35.698,3147.816,528.753],[37.805,3148.865,528.542],[39.891,3149.911,528.33],[41.955,3150.956,528.116],[44.0,3152.0,527.9],[46.027,3153.043,527.682],[48.037,3154.084,527.461],[50.031,3155.124,527.238],[52.009,3156.163,527.013],[53.972,3157.199,526.786],[55.92,3158.234,526.558],[57.854,3159.267,526.328],[59.775,3160.297,526.097],[61.684,3161.325,525.865],[63.581,3162.35,525.632],[65.466,3163.372,525.398],[67.341,3164.391,525.163],[69.206,3165.407,524.928],[71.061,3166.419,524.692],[72.908,3167.428,524.456],[74.746,3168.433,524.221],[76.577,3169.434,523.985],[78.402,3170.431,523.749],[80.22,3171.423,523.514],[82.033,3172.411,523.279],[83.841,3173.394,523.046],[85.645,3174.373,522.813],[87.445,3175.346,522.581],[89.242,3176.314,522.35],[91.037,3177.276,522.121],[92.83,3178.233,521.893],[94.623,3179.184,521.667],[96.414,3180.129,521.442],[98.207,3181.068,521.22],[100.0,3182.0,521.0],[101.795,3182.926,520.752],[103.591,3183.845,520.506],[105.389,3184.758,520.263],[107.188,3185.666,520.022],[108.989,3186.567,519.783],[110.791,3187.462,519.546],[112.594,3188.352,519.31],[114.398,3189.237,519.077],[116.204,3190.116,518.846],[118.011,3190.99,518.617],[119.82,3191.86,518.389],[121.629,3192.724,518.163],[123.44,3193.584,517.939],[125.251,3194.44,517.717],[127.064,3195.292,517.496],[128.877,3196.139,517.277],[130.692,3196.983,517.059],[132.507,3197.823,516.843],[134.323,3198.659,516.628],[136.14,3199.492,516.414],[137.958,3200.322,516.202],[139.776,3201.149,515.991],[141.595,3201.973,515.781],[143.415,3202.794,515.572],[145.236,3203.613,515.365],[147.056,3204.429,515.158],[148.878,3205.244,514.953],[150.7,3206.056,514.748],[152.522,3206.866,514.544],[154.345,3207.675,514.341],[156.168,3208.482,514.139],[157.991,3209.288,513.938],[159.815,3210.093,513.737],[161.638,3210.897,513.537],[163.462,3211.7,513.338],[165.287,3212.502,513.139],[167.111,3213.304,512.941],[168.935,3214.105,512.743],[170.759,3214.906,512.546],[172.584,3215.708,512.348],[174.408,3216.509,512.152],[176.232,3217.311,511.955],[178.056,3218.114,511.759],[179.88,3218.917,511.562],[181.703,3219.721,511.366],[183.527,3220.526,511.17],[185.349,3221.332,510.974],[187.172,3222.14,510.778],[188.994,3222.949,510.581],[190.816,3223.76,510.385],[192.637,3224.572,510.188],[194.458,3225.387,509.991],[196.278,3226.204,509.794],[198.098,3227.024,509.596],[199.917,3227.846,509.398],[201.735,3228.67,509.2],[203.552,3229.498,509.001],[205.369,3230.329,508.801],[207.185,3231.163,508.601],[209.0,3232.0,508.4],[210.814,3232.841,508.198],[212.628,3233.685,507.996],[214.44,3234.533,507.793],[216.252,3235.384,507.59],[218.064,3236.237,507.385],[219.875,3237.094,507.181],[221.686,3237.954,506.975],[223.497,3238.816,506.769],[225.308,3239.68,506.563],[227.119,3240.548,506.356],[228.93,3241.417,506.148],[230.741,3242.288,505.94],[232.552,3243.162,505.732],[234.364,3244.037,505.523],[236.177,3244.914,505.313],[237.99,3245.792,505.104],[239.804,3246.672,504.893],[241.619,3247.554,504.683],[243.435,3248.436,504.472],[245.252,3249.32,504.261],[247.07,3250.204,504.049],[248.889,3251.09,503.838],[250.71,3251.975,503.626],[252.532,3252.862,503.414],[254.356,3253.749,503.201],[256.181,3254.636,502.989],[258.009,3255.523,502.776],[259.838,3256.41,502.563],[261.669,3257.297,502.35],[263.503,3258.184,502.137],[265.338,3259.07,501.924],[267.176,3259.956,501.71],[269.016,3260.841,501.497],[270.859,3261.726,501.284],[272.705,3262.609,501.07],[274.553,3263.491,500.857],[276.404,3264.373,500.644],[278.258,3265.252,500.431],[280.115,3266.131,500.218],[281.975,3267.007,500.005],[283.839,3267.882,499.792],[285.705,3268.755,499.579],[287.576,3269.626,499.367],[289.449,3270.495,499.154],[291.327,3271.362,498.942],[293.208,3272.226,498.73],[295.093,3273.088,498.519],[296.982,3273.947,498.307],[298.876,3274.804,498.096],[300.773,3275.657,497.885],[302.675,3276.507,497.675],[304.581,3277.354,497.465],[306.491,3278.198,497.255],[308.407,3279.038,497.046],[310.326,3279.875,496.837],[312.251,3280.708,496.629],[314.181,3281.537,496.421],[316.115,3282.362,496.213],[318.055,3283.183,496.006],[320.0,3284.0,495.8],[321.95,3284.812,495.594],[323.906,3285.62,495.389],[325.866,3286.424,495.184],[327.831,3287.223,494.98],[329.801,3288.018,494.776],[331.776,3288.809,494.573],[333.755,3289.596,494.37],[335.738,3290.378,494.168],[337.726,3291.157,493.966],[339.717,3291.931,493.765],[341.712,3292.701,493.565],[343.711,3293.467,493.364],[345.714,3294.228,493.165],[347.719,3294.986,492.965],[349.728,3295.74,492.767],[351.74,3296.49,492.568],[353.755,3297.236,492.37],[355.773,3297.978,492.173],[357.793,3298.716,491.976],[359.816,3299.451,491.779],[361.841,3300.181,491.583],[363.868,3300.908,491.387],[365.897,3301.631,491.192],[367.928,3302.35,490.997],[369.961,3303.066,490.803],[371.995,3303.778,490.609],[374.031,3304.486,490.415],[376.068,3305.191,490.222],[378.106,3305.892,490.029],[380.145,3306.589,489.836],[382.185,3307.283,489.644],[384.225,3307.973,489.452],[386.266,3308.66,489.26],[388.307,3309.344,489.069],[390.348,3310.024,488.879],[392.39,3310.701,488.688],[394.431,3311.374,488.498],[396.472,3312.044,488.308],[398.513,3312.711,488.118],[400.553,3313.374,487.929],[402.592,3314.034,487.74],[404.63,3314.691,487.552],[406.668,3315.345,487.363],[408.704,3315.996,487.175],[410.739,3316.643,486.988],[412.772,3317.288,486.8],[414.804,3317.929,486.613],[416.834,3318.567,486.426],[418.862,3319.203,486.239],[420.888,3319.835,486.053],[422.912,3320.464,485.866],[424.933,3321.091,485.68],[426.952,3321.714,485.495],[428.968,3322.335,485.309],[430.981,3322.953,485.124],[432.992,3323.568,484.939],[434.999,3324.18,484.754],[437.003,3324.789,484.569],[439.003,3325.396,484.384],[441.0,3326.0,484.2],[442.993,3326.601,484.016],[444.983,3327.2,483.832],[446.969,3327.797,483.648],[448.951,3328.39,483.464],[450.93,3328.982,483.281],[452.906,3329.572,483.098],[454.879,3330.159,482.915],[456.849,3330.745,482.732],[458.817,3331.328,482.549],[460.781,3331.91,482.367],[462.743,3332.491,482.185],[464.702,3333.069,482.003],[466.659,3333.647,481.821],[468.614,3334.222,481.639],[470.566,3334.797,481.458],[472.516,3335.371,481.277],[474.465,3335.943,481.096],[476.411,3336.514,480.916],[478.356,3337.085,480.735],[480.3,3337.655,480.555],[482.241,3338.224,480.4],[484.182,3338.793,480.246],[486.121,3339.361,480.091],[488.059,3339.929,479.937],[489.996,3340.497,479.784],[491.932,3341.064,479.63],[493.867,3341.632,479.477],[495.801,3342.199,479.324],[497.735,3342.767,479.171],[499.668,3343.335,479.019],[501.601,3343.903,478.867],[503.534,3344.472,478.715],[505.466,3345.042,478.563],[507.399,3345.612,478.412],[509.332,3346.183,478.261],[511.264,3346.754,478.111],[513.197,3347.327,477.96],[515.131,3347.901,477.811],[517.065,3348.476,477.661],[519.0,3349.052,477.512],[520.935,3349.629,477.363],[522.871,3350.208,477.214],[524.808,3350.789,477.066],[526.747,3351.371,476.918],[528.686,3351.956,476.77],[530.627,3352.542,476.623],[532.569,3353.13,476.476],[534.513,3353.72,476.329],[536.459,3354.312,476.183],[538.406,3354.906,476.037],[540.355,3355.503,475.892],[542.306,3356.103,475.747],[544.259,3356.705,475.602],[546.215,3357.31,475.458],[548.173,3357.917,475.314],[550.133,3358.527,475.17],[552.095,3359.141,475.027],[554.061,3359.757,474.884],[556.029,3360.377,474.742],[558.0,3361.0,474.6],[559.974,3361.626,474.458],[561.951,3362.256,474.317],[563.93,3362.89,474.176],[565.912,3363.528,474.036],[567.895,3364.169,473.896],[569.88,3364.815,473.756],[571.867,3365.465,473.617],[573.856,3366.119,473.478],[575.845,3366.778,473.339],[577.835,3367.442,473.201],[579.825,3368.111,473.063],[581.816,3368.784,472.925],[583.807,3369.463,472.788],[585.798,3370.147,472.651],[587.789,3370.837,472.514],[589.779,3371.533,472.377],[591.768,3372.234,472.241],[593.755,3372.941,472.105],[595.742,3373.654,471.969],[597.727,3374.374,471.834],[599.71,3375.1,471.698],[601.69,3375.832,471.563],[603.669,3376.571,471.428],[605.645,3377.317,471.293],[607.618,3378.07,471.159],[609.588,3378.831,471.025],[611.555,3379.598,470.89],[613.518,3380.373,470.756],[615.477,3381.155,470.622],[617.432,3381.946,470.489],[619.383,3382.744,470.355],[621.33,3383.55,470.222],[623.271,3384.364,470.088],[625.208,3385.187,469.955],[627.139,3386.018,469.822],[629.065,3386.858,469.689],[630.985,3387.707,469.556],[632.899,3388.565,469.423],[634.807,3389.431,469.29],[636.708,3390.307,469.158],[638.603,3391.193,469.025],[640.491,3392.088,468.892],[642.371,3392.992,468.759],[644.244,3393.907,468.627],[646.109,3394.831,468.494],[647.967,3395.766,468.362],[649.816,3396.711,468.229],[651.657,3397.666,468.096],[653.489,3398.632,467.964],[655.312,3399.609,467.831],[657.126,3400.597,467.698],[658.931,3401.595,467.565],[660.726,3402.605,467.433],[662.511,3403.626,467.3],[664.286,3404.659,467.167],[666.05,3405.703,467.033],[667.804,3406.759,466.9],[669.547,3407.827,466.767],[671.279,3408.908,466.634],[673.0,3410.0,466.5],[674.709,3411.105,466.366],[676.406,3412.222,466.233],[678.091,3413.352,466.099],[679.763,3414.494,465.965],[681.422,3415.649,465.83],[683.068,3416.816,465.696],[684.7,3417.997,465.562],[686.318,3419.19,465.427],[687.921,3420.395,465.293],[689.509,3421.614,465.158],[691.083,3422.845,465.023],[692.64,3424.09,464.888],[694.182,3425.347,464.753],[695.707,3426.617,464.618],[697.216,3427.901,464.483],[698.708,3429.198,464.348],[700.182,3430.507,464.213],[701.639,3431.83,464.078],[703.078,3433.167,463.942],[704.498,3434.516,463.807],[705.899,3435.879,463.671],[707.281,3437.256,463.536],[708.643,3438.646,463.401],[709.986,3440.049,463.265],[711.308,3441.466,463.129],[712.61,3442.897,462.994],[713.891,3444.341,462.858],[715.15,3445.8,462.723],[716.388,3447.271,462.587],[717.603,3448.757,462.451],[718.796,3450.257,462.316],[719.966,3451.77,462.18],[721.113,3453.298,462.044],[722.237,3454.839,461.909],[723.336,3456.395,461.773],[724.412,3457.964,461.637],[725.462,3459.548,461.502],[726.488,3461.146,461.366],[727.489,3462.758,461.231],[728.463,3464.385,461.095],[729.412,3466.026,460.96],[730.334,3467.681,460.824],[731.229,3469.351,460.689],[732.098,3471.036,460.554],[732.938,3472.735,460.419],[733.751,3474.448,460.283],[734.536,3476.176,460.148],[735.292,3477.919,460.013],[736.019,3479.677,459.878],[736.716,3481.45,459.743],[737.384,3483.237,459.609],[738.022,3485.039,459.474],[738.63,3486.856,459.339],[739.206,3488.689,459.205],[739.752,3490.536,459.07],[740.266,3492.398,458.936],[740.748,3494.276,458.802],[741.198,3496.169,458.668],[741.616,3498.077,458.534],[742.0,3500.0,458.4],[742.351,3501.939,458.266],[742.669,3503.892,458.133],[742.953,3505.859,457.999],[743.204,3507.839,457.866],[743.422,3509.831,457.732],[743.606,3511.835,457.599],[743.757,3513.85,457.466],[743.874,3515.875,457.333],[743.957,3517.909,457.2],[744.007,3519.951,457.067],[744.023,3522.002,456.934],[744.005,3524.059,456.801],[743.954,3526.123,456.668],[743.869,3528.193,456.535],[743.75,3530.267,456.402],[743.597,3532.345,456.269],[743.41,3534.426,456.136],[743.189,3536.51,456.002],[742.935,3538.596,455.869],[742.646,3540.683,455.736],[742.323,3542.769,455.602],[741.967,3544.856,455.469],[741.576,3546.941,455.335],[741.151,3549.024,455.202],[740.692,3551.104,455.068],[740.198,3553.181,454.934],[739.671,3555.254,454.8],[739.109,3557.321,454.665],[738.513,3559.383,454.531],[737.882,3561.438,454.396],[737.217,3563.486,454.262],[736.518,3565.526,454.127],[735.784,3567.556,453.991],[735.015,3569.578,453.856],[734.213,3571.589,453.72],[733.375,3573.589,453.584],[732.503,3575.577,453.448],[731.596,3577.552,453.312],[730.655,3579.514,453.175],[729.679,3581.462,453.038],[728.668,3583.395,452.882],[727.622,3585.313,452.726],[726.542,3587.214,452.57],[725.426,3589.098,452.414],[724.276,3590.964,452.257],[723.091,3592.812,452.099],[721.871,3594.64,451.942],[720.616,3596.448,451.784],[719.325,3598.235,451.625],[718.0,3600.0,451.467],[716.64,3601.743,451.307],[715.245,3603.464,451.148],[713.818,3605.164,450.988],[712.357,3606.842,450.827],[710.866,3608.5,450.666],[709.344,3610.138,450.504],[707.792,3611.756,450.341],[706.212,3613.355,450.177],[704.603,3614.935,450.013],[702.968,3616.496,449.847],[701.307,3618.04,449.681],[699.621,3619.566,449.513],[697.911,3621.075,449.345],[696.177,3622.567,449.175],[694.421,3624.043,449.004],[692.644,3625.504,448.832],[690.846,3626.949,448.658],[689.029,3628.379,448.483],[687.192,3629.795,448.307],[685.339,3631.197,448.129],[683.468,3632.586,447.95],[681.581,3633.961,447.769],[679.68,3635.324,447.586],[677.764,3636.675,447.401],[675.835,3638.014,447.215],[673.894,3639.342,447.027],[671.942,3640.659,446.837],[669.979,3641.966,446.645],[668.006,3643.263,446.45],[666.025,3644.55,446.254],[663.984,3645.835,445.919],[661.943,3647.12,445.584],[659.904,3648.404,445.25],[657.866,3649.687,444.916],[655.829,3650.969,444.583],[653.796,3652.25,444.25],[651.765,3653.53,443.919],[649.737,3654.808,443.589],[647.714,3656.084,443.26],[645.695,3657.358,442.933],[643.681,3658.629,442.608],[641.672,3659.898,442.285],[639.669,3661.164,441.963],[637.673,3662.426,441.645],[635.684,3663.686,441.328],[633.701,3664.941,441.014],[631.727,3666.193,440.703],[629.761,3667.44,440.395],[627.804,3668.684,440.091],[625.856,3669.922,439.789],[623.918,3671.156,439.492],[621.991,3672.384,439.198],[620.074,3673.608,438.907],[618.168,3674.825,438.621],[616.275,3676.037,438.339],[614.393,3677.243,438.062],[612.524,3678.442,437.789],[610.669,3679.635,437.521],[608.827,3680.821,437.258],[607.0,3682.0,437.0],[605.187,3683.172,436.747],[603.389,3684.336,436.5],[601.604,3685.493,436.257],[599.833,3686.643,436.02],[598.074,3687.786,435.786],[596.328,3688.921,435.558],[594.594,3690.049,435.334],[592.872,3691.17,435.114],[591.161,3692.283,434.898],[589.46,3693.39,434.685],[587.77,3694.489,434.477],[586.09,3695.58,434.272],[584.419,3696.665,434.07],[582.756,3697.742,433.872],[581.102,3698.812,433.677],[579.457,3699.875,433.484],[577.818,3700.931,433.294],[576.187,3701.979,433.107],[574.562,3703.021,432.922],[572.944,3704.055,432.74],[571.331,3705.082,432.559],[569.724,3706.101,432.38],[568.121,3707.114,432.204],[566.523,3708.119,432.028],[564.929,3709.117,431.854],[563.338,3710.108,431.682],[561.75,3711.092,431.51],[560.165,3712.068,431.339],[558.581,3713.038,431.169],[557.0,3714.0,431.0],[555.42,3714.955,430.831],[553.843,3715.902,430.663],[552.271,3716.84,430.495],[550.705,3717.769,430.328],[549.148,3718.688,430.162],[547.6,3719.595,429.997],[546.064,3720.491,429.833],[544.542,3721.374,429.67],[543.035,3722.243,429.509],[541.545,3723.098,429.348],[540.073,3723.939,429.19],[538.622,3724.763,429.033],[537.193,3725.571,428.877],[535.789,3726.361,428.724],[534.41,3727.134,428.572],[533.058,3727.887,428.422],[531.736,3728.62,428.275],[530.444,3729.333,428.13],[529.186,3730.025,427.987],[527.961,3730.694,427.846],[526.773,3731.341,427.708],[525.623,3731.964,427.573],[524.513,3732.562,427.441],[523.444,3733.136,427.311],[522.419,3733.683,427.185],[521.438,3734.203,427.061],[520.504,3734.696,426.941],[519.618,3735.16,426.824],[518.783,3735.595,426.71],[518.0,3736.0,426.6],[517.27,3736.375,426.494],[516.593,3736.719,426.391],[515.968,3737.035,426.294],[515.395,3737.322,426.202],[514.873,3737.582,426.116],[514.401,3737.815,426.037],[513.978,3738.023,425.966],[513.605,3738.206,425.902],[513.279,3738.364,425.846],[513.0,3738.5,425.8],[512.767,3738.614,425.763],[512.576,3738.707,425.735],[512.423,3738.783,425.715],[512.302,3738.843,425.702],[512.209,3738.889,425.694],[512.139,3738.925,425.691],[512.088,3738.951,425.692],[512.051,3738.971,425.697],[512.023,3738.987,425.703],[512.0,3739.0,425.71]]`),g9={points:[[-71.25,84.75,3040.34],[-71.036,85.168,3040.43],[-70.813,85.593,3040.497],[-70.571,86.035,3040.518],[-70.304,86.501,3040.47],[-70,87,3040.33],[-69.655,87.537,3040.078],[-69.273,88.11,3039.71],[-68.865,88.714,3039.225],[-68.437,89.346,3038.622],[-68,90,3037.9],[-67.559,90.673,3037.059],[-67.114,91.367,3036.102],[-66.661,92.085,3035.034],[-66.197,92.829,3033.858],[-65.719,93.602,3032.58],[-65.223,94.407,3031.204],[-64.707,95.246,3029.733],[-64.166,96.123,3028.173],[-63.598,97.04,3026.527],[-63,98,3024.8],[-62.368,99.006,3022.995],[-61.702,100.063,3021.111],[-61,101.177,3019.148],[-60.261,102.352,3017.101],[-59.484,103.595,3014.971],[-58.669,104.909,3012.755],[-57.814,106.302,3010.452],[-56.918,107.778,3008.06],[-55.98,109.342,3005.576],[-55,111,3003],[-53.976,112.755,3000.329],[-52.91,114.604,2997.564],[-51.803,116.539,2994.704],[-50.656,118.555,2991.748],[-49.469,120.645,2988.697],[-48.246,122.804,2985.55],[-46.986,125.025,2982.307],[-45.691,127.302,2978.968],[-44.362,129.629,2975.532],[-43,132,2972],[-41.607,134.41,2968.372],[-40.185,136.859,2964.653],[-38.736,139.35,2960.851],[-37.262,141.885,2956.973],[-35.765,144.465,2953.024],[-34.247,147.093,2949.012],[-32.71,149.77,2944.944],[-31.157,152.499,2940.826],[-29.59,155.282,2936.665],[-28.01,158.12,2932.468],[-26.42,161.016,2928.242],[-24.822,163.971,2923.993],[-23.217,166.988,2919.728],[-21.61,170.069,2915.455],[-20,173.215,2911.179],[-18.391,176.429,2906.907],[-16.784,179.712,2902.646],[-15.182,183.067,2898.404],[-13.586,186.496,2894.186],[-12,190,2890],[-10.424,193.581,2885.851],[-8.862,197.236,2881.738],[-7.314,200.962,2877.66],[-5.782,204.757,2873.615],[-4.269,208.615,2869.601],[-2.775,212.535,2865.618],[-1.304,216.512,2861.662],[.144,220.545,2857.732],[1.566,224.628,2853.827],[2.96,228.76,2849.945],[4.326,232.937,2846.084],[5.66,237.155,2842.242],[6.962,241.411,2838.418],[8.229,245.702,2834.61],[9.459,250.025,2830.816],[10.651,254.376,2827.035],[11.803,258.753,2823.264],[12.913,263.151,2819.503],[13.979,267.568,2815.748],[15,272,2812],[15.973,276.445,2808.256],[16.898,280.9,2804.517],[17.774,285.367,2800.783],[18.601,289.844,2797.055],[19.376,294.331,2793.335],[20.101,298.827,2789.623],[20.773,303.332,2785.919],[21.392,307.844,2782.225],[21.957,312.364,2778.541],[22.468,316.891,2774.869],[22.923,321.424,2771.208],[23.322,325.963,2767.56],[23.665,330.508,2763.926],[23.949,335.056,2760.306],[24.175,339.609,2756.702],[24.342,344.165,2753.113],[24.448,348.725,2749.541],[24.494,353.286,2745.987],[24.478,357.849,2742.451],[24.399,362.414,2738.934],[24.257,366.979,2735.438],[24.051,371.544,2731.962],[23.78,376.109,2728.507],[23.443,380.672,2725.076],[23.04,385.234,2721.667],[22.57,389.794,2718.282],[22.032,394.351,2714.922],[21.424,398.905,2711.588],[20.747,403.455,2708.281],[20,408,2705],[19.182,412.54,2701.747],[18.296,417.076,2698.521],[17.346,421.607,2695.321],[16.336,426.133,2692.144],[15.267,430.656,2688.991],[14.145,435.174,2685.86],[12.972,439.689,2682.749],[11.752,444.2,2679.658],[10.489,448.708,2676.584],[9.185,453.213,2673.527],[7.845,457.715,2670.486],[6.472,462.214,2667.459],[5.068,466.711,2664.446],[3.639,471.206,2661.444],[2.186,475.699,2658.452],[.714,480.19,2655.47],[-.774,484.679,2652.496],[-2.274,489.167,2649.529],[-3.784,493.654,2646.567],[-5.299,498.14,2643.61],[-6.816,502.625,2640.656],[-8.332,507.11,2637.703],[-9.844,511.595,2634.752],[-11.347,516.08,2631.799],[-12.838,520.565,2628.845],[-14.315,525.05,2625.887],[-15.772,529.536,2622.925],[-17.208,534.023,2619.957],[-18.619,538.511,2616.983],[-20,543,2614],[-21.35,547.491,2611.008],[-22.669,551.983,2608.007],[-23.959,556.476,2604.998],[-25.222,560.971,2601.981],[-26.458,565.467,2598.956],[-27.67,569.964,2595.924],[-28.86,574.462,2592.885],[-30.029,578.961,2589.841],[-31.178,583.461,2586.791],[-32.309,587.962,2583.735],[-33.424,592.464,2580.675],[-34.525,596.966,2577.611],[-35.613,601.469,2574.543],[-36.689,605.972,2571.471],[-37.756,610.476,2568.397],[-38.814,614.981,2565.32],[-39.866,619.485,2562.242],[-40.914,623.99,2559.162],[-41.958,628.495,2556.081],[-591,-2802,2650],[-591,-2798,2649.087],[-591,-2794,2648.173],[-591,-2790,2647.258],[-591,-2786,2646.339],[-591,-2782,2645.418],[-591,-2778,2644.492],[-591,-2774,2643.561],[-591,-2770,2642.623],[-591,-2766,2641.679],[-591,-2762,2640.728],[-591,-2758,2639.768],[-591,-2754,2638.799],[-591,-2750,2637.82],[-591,-2746,2636.831],[-591,-2742,2635.83],[-591,-2738,2634.817],[-591,-2734,2633.791],[-591,-2730,2632.753],[-591,-2726,2631.7],[-591,-2722,2630.633],[-591,-2718,2629.551],[-591,-2714,2628.453],[-591,-2710,2627.34],[-591,-2706,2626.21],[-591,-2702,2625.064],[-591,-2698,2623.9],[-591,-2694,2622.719],[-591,-2690,2621.521],[-591,-2686,2620.304],[-591,-2682,2619.069],[-590.878,-2678,2617.816],[-590.521,-2674,2616.544],[-589.938,-2670,2615.254],[-589.141,-2666,2613.945],[-588.14,-2662,2612.618],[-586.946,-2658,2611.271],[-585.569,-2654,2609.907],[-584.021,-2650,2608.524],[-582.312,-2646,2607.122],[-580.453,-2642,2605.703],[-578.454,-2638,2604.266],[-576.327,-2634,2602.81],[-574.082,-2630,2601.338],[-571.729,-2626,2599.849],[-569.28,-2622,2598.342],[-566.746,-2618,2596.82],[-564.136,-2614,2595.282],[-561.461,-2610,2593.728],[-558.733,-2606,2592.159],[-555.963,-2602,2590.576],[-553.16,-2598,2588.978],[-550.335,-2594,2587.368],[-547.5,-2590,2585.745],[-544.665,-2586,2584.109],[-541.84,-2582,2582.462],[-539.037,-2578,2580.804],[-536.267,-2574,2579.136],[-533.539,-2570,2577.458],[-530.864,-2566,2575.771],[-528.254,-2562,2574.076],[-525.72,-2558,2572.373],[-523.271,-2554,2570.664],[-520.918,-2550,2568.949],[-518.673,-2546,2567.228],[-516.546,-2542,2565.503],[-514.547,-2538,2563.774],[-512.688,-2534,2562.042],[-510.979,-2530,2560.307],[-509.431,-2526,2558.571],[-508.054,-2522,2556.834],[-506.86,-2518,2555.096],[-505.859,-2514,2553.359],[-505.062,-2510,2551.624],[-504.479,-2506,2549.89],[-504.122,-2502,2548.158],[-504,-2498,2546.43],[-504.14,-2494,2544.705],[-504.553,-2490,2542.985],[-505.222,-2486,2541.27],[-506.136,-2482,2539.56],[-507.279,-2478,2537.856],[-508.638,-2474,2536.159],[-510.2,-2470,2534.469],[-511.949,-2466,2532.787],[-513.872,-2462,2531.112],[-515.956,-2458,2529.446],[-518.186,-2454,2527.788],[-520.548,-2450,2526.14],[-523.028,-2446,2524.501],[-525.613,-2442,2522.871],[-528.289,-2438,2521.252],[-531.041,-2434,2519.643],[-533.856,-2430,2518.043],[-536.719,-2426,2516.455],[-539.618,-2422,2514.876],[-542.537,-2418,2513.309],[-545.463,-2414,2511.752],[-548.382,-2410,2510.205],[-551.281,-2406,2508.67],[-554.144,-2402,2507.144],[-556.959,-2398,2505.63],[-559.711,-2394,2504.125],[-562.387,-2390,2502.631],[-564.972,-2386,2501.146],[-567.452,-2382,2499.671],[-569.814,-2378,2498.206],[-572.044,-2374,2496.75],[-574.128,-2370,2495.302],[-576.051,-2366,2493.863],[-577.8,-2362,2492.432],[-579.362,-2358,2491.009],[-580.721,-2354,2489.593],[-581.864,-2350,2488.184],[-582.778,-2346,2486.781],[-583.447,-2342,2485.383],[-583.86,-2338,2483.991],[-584,-2334,2482.604],[-583.844,-2330,2481.221],[-583.388,-2326,2479.842],[-582.649,-2322,2478.466],[-581.647,-2318,2477.092],[-580.399,-2314,2475.72],[-578.924,-2310,2474.35],[-577.24,-2306,2472.979],[-575.365,-2302,2471.61],[-573.317,-2298,2470.239],[-571.114,-2294,2468.867],[-568.774,-2290,2467.493],[-566.317,-2286,2466.117],[-563.759,-2282,2464.738],[-561.12,-2278,2463.355],[-558.417,-2274,2461.968],[-555.668,-2270,2460.576],[-552.892,-2266,2459.178],[-550.108,-2262,2457.775],[-547.332,-2258,2456.365],[-544.583,-2254,2454.947],[-541.88,-2250,2453.522],[-539.241,-2246,2452.089],[-536.683,-2242,2450.647],[-534.226,-2238,2449.197],[-531.886,-2234,2447.736],[-529.683,-2230,2446.266],[-527.635,-2226,2444.786],[-525.76,-2222,2443.294],[-524.076,-2218,2441.792],[-522.601,-2214,2440.279],[-521.353,-2210,2438.754],[-520.351,-2206,2437.217],[-519.612,-2202,2435.668],[-519.156,-2198,2434.107],[-519,-2194,2432.534],[-519.134,-2190,2430.949],[-519.528,-2186,2429.351],[-520.17,-2182,2427.74],[-521.05,-2178,2426.117],[-522.154,-2174,2424.482],[-523.473,-2170,2422.834],[-524.994,-2166,2421.174],[-526.705,-2162,2419.502],[-528.596,-2158,2417.818],[-530.654,-2154,2416.122],[-532.869,-2150,2414.415],[-535.228,-2146,2412.697],[-537.719,-2142,2410.968],[-540.332,-2138,2409.228],[-543.055,-2134,2407.479],[-545.877,-2130,2405.719],[-548.784,-2126,2403.951],[-551.767,-2122,2402.173],[-554.814,-2118,2400.388],[-557.912,-2114,2398.595],[-561.051,-2110,2396.794],[-564.219,-2106,2394.988],[-567.404,-2102,2393.175],[-570.596,-2098,2391.357],[-573.781,-2094,2389.534],[-576.949,-2090,2387.708],[-580.088,-2086,2385.878],[-583.186,-2082,2384.045],[-586.233,-2078,2382.211],[-589.216,-2074,2380.376],[-592.123,-2070,2378.541],[-594.945,-2066,2376.706],[-597.668,-2062,2374.872],[-600.281,-2058,2373.04],[-602.772,-2054,2371.211],[-605.131,-2050,2369.386],[-607.346,-2046,2367.565],[-609.404,-2042,2365.749],[-611.295,-2038,2363.939],[-613.006,-2034,2362.136],[-614.527,-2030,2360.34],[-615.846,-2026,2358.553],[-616.95,-2022,2356.775],[-617.83,-2018,2355.006],[-618.472,-2014,2353.248],[-618.866,-2010,2351.501],[-619,-2006,2349.766],[-618.867,-2002,2348.044],[-618.477,-1998,2346.335],[-617.841,-1994,2344.639],[-616.971,-1990,2342.958],[-615.879,-1986,2341.293],[-614.578,-1982,2339.642],[-613.079,-1978,2338.008],[-611.394,-1974,2336.391],[-609.536,-1970,2334.79],[-607.516,-1966,2333.207],[-605.346,-1962,2331.642],[-603.038,-1958,2330.096],[-600.604,-1954,2328.568],[-598.057,-1950,2327.059],[-595.407,-1946,2325.569],[-592.668,-1942,2324.098],[-589.851,-1938,2322.647],[-586.968,-1934,2321.216],[-584.031,-1930,2319.804],[-581.052,-1926,2318.413],[-578.043,-1922,2317.041],[-575.016,-1918,2315.689],[-571.984,-1914,2314.357],[-568.957,-1910,2313.045],[-565.948,-1906,2311.753],[-562.969,-1902,2310.48],[-560.032,-1898,2309.226],[-557.149,-1894,2307.991],[-554.332,-1890,2306.775],[-551.593,-1886,2305.577],[-548.943,-1882,2304.398],[-546.396,-1878,2303.235],[-543.962,-1874,2302.091],[-541.654,-1870,2300.962],[-539.484,-1866,2299.85],[-537.464,-1862,2298.754],[-535.606,-1858,2297.673],[-533.921,-1854,2296.606],[-532.422,-1850,2295.553],[-531.121,-1846,2294.514],[-530.029,-1842,2293.487],[-529.159,-1838,2292.472],[-528.523,-1834,2291.468],[-528.133,-1830,2290.474],[-528,-1826,2289.49],[-528.146,-1822,2288.515],[-528.575,-1818,2287.548],[-529.269,-1814,2286.588],[-530.212,-1810,2285.635],[-531.39,-1806,2284.687],[-532.785,-1802,2283.744],[-534.381,-1798,2282.805],[-536.162,-1794,2281.869],[-538.113,-1790,2280.935],[-540.216,-1786,2280.002],[-542.457,-1782,2279.07],[-544.818,-1778,2278.138],[-547.285,-1774,2277.204],[-549.839,-1770,2276.268],[-552.466,-1766,2275.329],[-555.15,-1762,2274.387],[-557.874,-1758,2273.44],[-560.622,-1754,2272.487],[-563.378,-1750,2271.529],[-566.126,-1746,2270.563],[-568.85,-1742,2269.59],[-571.534,-1738,2268.609],[-574.161,-1734,2267.618],[-576.715,-1730,2266.618],[-579.182,-1726,2265.608],[-581.543,-1722,2264.586],[-583.784,-1718,2263.553],[-585.887,-1714,2262.507],[-587.838,-1710,2261.449],[-589.619,-1706,2260.377],[-591.215,-1702,2259.292],[-592.61,-1698,2258.193],[-593.788,-1694,2257.079],[-594.731,-1690,2255.95],[-595.425,-1686,2254.806],[-595.854,-1682,2253.646],[-596,-1678,2252.47],[-595.833,-1674,2251.278],[-595.344,-1670,2250.071],[-594.556,-1666,2248.846],[-593.488,-1662,2247.605],[-592.161,-1658,2246.348],[-590.597,-1654,2245.074],[-588.814,-1650,2243.783],[-586.836,-1646,2242.475],[-584.681,-1642,2241.151],[-582.371,-1638,2239.811],[-579.926,-1634,2238.454],[-577.367,-1630,2237.082],[-574.716,-1626,2235.693],[-571.992,-1622,2234.289],[-569.216,-1618,2232.869],[-566.409,-1614,2231.435],[-563.591,-1610,2229.986],[-560.784,-1606,2228.522],[-558.008,-1602,2227.045],[-555.284,-1598,2225.554],[-552.633,-1594,2224.051],[-550.074,-1590,2222.534],[-547.629,-1586,2221.006],[-545.319,-1582,2219.467],[-543.164,-1578,2217.917],[-541.186,-1574,2216.356],[-539.403,-1570,2214.786],[-537.839,-1566,2213.206],[-536.512,-1562,2211.619],[-535.444,-1558,2210.023],[-534.656,-1554,2208.42],[-534.167,-1550,2206.811],[-534,-1546,2205.196],[-534.134,-1542,2203.576],[-534.529,-1538,2201.951],[-535.172,-1534,2200.323],[-536.052,-1530,2198.691],[-537.155,-1526,2197.058],[-538.471,-1522,2195.422],[-539.986,-1518,2193.785],[-541.689,-1514,2192.148],[-543.568,-1510,2190.511],[-545.61,-1506,2188.876],[-547.804,-1502,2187.241],[-550.137,-1498,2185.609],[-552.598,-1494,2183.979],[-555.173,-1490,2182.353],[-557.852,-1486,2180.731],[-560.621,-1482,2179.113],[-563.469,-1478,2177.5],[-566.384,-1474,2175.893],[-569.353,-1470,2174.292],[-572.365,-1466,2172.697],[-575.407,-1462,2171.109],[-578.467,-1458,2169.528],[-581.533,-1454,2167.955],[-584.593,-1450,2166.39],[-587.635,-1446,2164.833],[-590.647,-1442,2163.285],[-593.616,-1438,2161.745],[-596.531,-1434,2160.215],[-599.379,-1430,2158.694],[-602.148,-1426,2157.182],[-604.827,-1422,2155.68],[-607.402,-1418,2154.187],[-609.863,-1414,2152.704],[-612.196,-1410,2151.23],[-614.39,-1406,2149.767],[-616.432,-1402,2148.312],[-618.311,-1398,2146.868],[-620.014,-1394,2145.432],[-621.529,-1390,2144.006],[-622.845,-1386,2142.589],[-623.948,-1382,2141.181],[-624.828,-1378,2139.781],[-625.471,-1374,2138.389],[-625.866,-1370,2137.006],[-626,-1366,2135.63],[-625.868,-1362,2134.261],[-625.48,-1358,2132.899],[-624.846,-1354,2131.544],[-623.977,-1350,2130.194],[-622.885,-1346,2128.85],[-621.58,-1342,2127.512],[-620.073,-1338,2126.177],[-618.375,-1334,2124.847],[-616.497,-1330,2123.519],[-614.45,-1326,2122.195],[-612.244,-1322,2120.873],[-609.891,-1318,2119.553],[-607.402,-1314,2118.233],[-604.787,-1310,2116.914],[-602.058,-1306,2115.595],[-599.225,-1302,2114.275],[-596.299,-1298,2112.954],[-593.291,-1294,2111.63],[-590.213,-1290,2110.303],[-587.074,-1286,2108.973],[-583.886,-1282,2107.639],[-580.66,-1278,2106.3],[-577.407,-1274,2104.956],[-574.138,-1270,2103.606],[-570.862,-1266,2102.249],[-567.593,-1262,2100.885],[-564.34,-1258,2099.513],[-561.114,-1254,2098.133],[-557.926,-1250,2096.744],[-554.787,-1246,2095.345],[-551.709,-1242,2093.936],[-548.701,-1238,2092.517],[-545.775,-1234,2091.087],[-542.942,-1230,2089.645],[-540.213,-1226,2088.191],[-537.598,-1222,2086.725],[-535.109,-1218,2085.246],[-532.756,-1214,2083.754],[-530.55,-1210,2082.249],[-528.503,-1206,2080.73],[-526.625,-1202,2079.197],[-524.927,-1198,2077.65],[-523.42,-1194,2076.089],[-522.115,-1190,2074.513],[-521.023,-1186,2072.923],[-520.154,-1182,2071.317],[-519.52,-1178,2069.697],[-519.132,-1174,2068.062],[-519,-1170,2066.413],[-519.172,-1166,2064.749],[-519.674,-1162,2063.07],[-520.483,-1158,2061.376],[-521.578,-1154,2059.669],[-522.937,-1150,2057.947],[-524.537,-1146,2056.211],[-526.357,-1142,2054.462],[-528.375,-1138,2052.7],[-530.569,-1134,2050.924],[-532.916,-1130,2049.137],[-535.395,-1126,2047.336],[-537.984,-1122,2045.525],[-540.661,-1118,2043.702],[-543.404,-1114,2041.868],[-546.191,-1110,2040.025],[-549,-1106,2038.172],[-551.809,-1102,2036.31],[-554.596,-1098,2034.439],[-557.339,-1094,2032.561],[-560.016,-1090,2030.676],[-562.605,-1086,2028.785],[-565.084,-1082,2026.888],[-567.431,-1078,2024.986],[-569.625,-1074,2023.08],[-571.643,-1070,2021.171],[-573.463,-1066,2019.259],[-575.063,-1062,2017.346],[-576.422,-1058,2015.431],[-577.517,-1054,2013.517],[-578.326,-1050,2011.603],[-578.828,-1046,2009.691],[-579,-1042,2007.781],[-578.825,-1038,2005.875],[-578.312,-1034,2003.972],[-577.483,-1030,2002.074],[-576.358,-1026,2000.183],[-574.956,-1022,1998.297],[-573.3,-1018,1996.419],[-571.408,-1014,1994.549],[-569.302,-1010,1992.688],[-567.002,-1006,1990.837],[-564.528,-1002,1988.996],[-561.901,-998,1987.166],[-559.141,-994,1985.349],[-556.268,-990,1983.544],[-553.304,-986,1981.752],[-550.268,-982,1979.974],[-547.181,-978,1978.211],[-544.064,-974,1976.463],[-540.936,-970,1974.731],[-537.819,-966,1973.015],[-534.732,-962,1971.316],[-531.696,-958,1969.634],[-528.732,-954,1967.97],[-525.859,-950,1966.325],[-523.099,-946,1964.697],[-520.472,-942,1963.089],[-517.998,-938,1961.5],[-515.698,-934,1959.931],[-513.592,-930,1958.381],[-511.7,-926,1956.851],[-510.044,-922,1955.341],[-508.642,-918,1953.852],[-507.517,-914,1952.382],[-506.688,-910,1950.933],[-506.175,-906,1949.505],[-506,-902,1948.096],[-506.149,-898,1946.708],[-506.586,-894,1945.34],[-507.297,-890,1943.991],[-508.268,-886,1942.663],[-509.484,-882,1941.353],[-510.93,-878,1940.063],[-512.593,-874,1938.792],[-514.457,-870,1937.539],[-516.509,-866,1936.305],[-518.734,-862,1935.088],[-521.117,-858,1933.888],[-523.644,-854,1932.705],[-526.302,-850,1931.538],[-529.074,-846,1930.387],[-531.948,-842,1929.251],[-534.907,-838,1928.129],[-537.939,-834,1927.021],[-541.029,-830,1925.926],[-544.162,-826,1924.844],[-547.324,-822,1923.774],[-550.5,-818,1922.714],[-553.676,-814,1921.665],[-556.838,-810,1920.626],[-559.971,-806,1919.595],[-563.061,-802,1918.572],[-566.093,-798,1917.557],[-569.052,-794,1916.548],[-571.926,-790,1915.544],[-574.698,-786,1914.545],[-577.356,-782,1913.55],[-579.883,-778,1912.558],[-582.266,-774,1911.569],[-584.491,-770,1910.581],[-586.543,-766,1909.593],[-588.407,-762,1908.606],[-590.07,-758,1907.617],[-591.516,-754,1906.627],[-592.732,-750,1905.634],[-593.703,-746,1904.637],[-594.414,-742,1903.637],[-594.851,-738,1902.632],[-595,-734,1901.621],[-594.847,-730,1900.604],[-594.4,-726,1899.58],[-593.675,-722,1898.549],[-592.69,-718,1897.509],[-591.461,-714,1896.46],[-590.004,-710,1895.402],[-588.338,-706,1894.334],[-586.478,-702,1893.256],[-584.441,-698,1892.166],[-582.245,-694,1891.065],[-579.905,-690,1889.952],[-577.44,-686,1888.827],[-574.865,-682,1887.69],[-572.197,-678,1886.539],[-569.454,-674,1885.375],[-566.652,-670,1884.197],[-563.808,-666,1883.006],[-560.939,-662,1881.801],[-558.061,-658,1880.582],[-555.192,-654,1879.348],[-552.348,-650,1878.101],[-549.546,-646,1876.838],[-546.803,-642,1875.562],[-544.135,-638,1874.272],[-541.56,-634,1872.967],[-539.095,-630,1871.648],[-536.755,-626,1870.315],[-534.559,-622,1868.968],[-532.522,-618,1867.608],[-530.662,-614,1866.235],[-528.996,-610,1864.848],[-527.539,-606,1863.449],[-526.31,-602,1862.037],[-525.325,-598,1860.613],[-524.6,-594,1859.178],[-524.153,-590,1857.731],[-524,-586,1856.273],[-524.183,-582,1854.806],[-524.713,-578,1853.328],[-525.568,-574,1851.841],[-526.721,-570,1850.345],[-528.148,-566,1848.841],[-529.824,-562,1847.329],[-531.724,-558,1845.811],[-533.823,-554,1844.286],[-536.096,-550,1842.754],[-538.519,-546,1841.218],[-541.065,-542,1839.677],[-543.712,-538,1838.132],[-546.433,-534,1836.584],[-549.204,-530,1835.033],[-552,-526,1833.48],[-554.796,-522,1831.925],[-557.567,-518,1830.37],[-560.288,-514,1828.814],[-562.935,-510,1827.259],[-565.481,-506,1825.705],[-567.904,-502,1824.153],[-570.177,-498,1822.602],[-572.276,-494,1821.055],[-574.176,-490,1819.512],[-575.852,-486,1817.972],[-577.279,-482,1816.437],[-578.432,-478,1814.906],[-579.287,-474,1813.382],[-579.817,-470,1811.863],[-580,-466,1810.351],[-579.869,-462,1808.846],[-579.482,-458,1807.348],[-578.853,-454,1805.858],[-577.991,-450,1804.376],[-576.91,-446,1802.902],[-575.619,-442,1801.436],[-574.132,-438,1799.98],[-572.46,-434,1798.533],[-570.613,-430,1797.095],[-568.604,-426,1795.666],[-566.445,-422,1794.247],[-564.147,-418,1792.838],[-561.721,-414,1791.439],[-559.179,-410,1790.049],[-556.533,-406,1788.669],[-553.794,-402,1787.298],[-550.974,-398,1785.938],[-548.085,-394,1784.587],[-545.137,-390,1783.245],[-542.144,-386,1781.912],[-539.115,-382,1780.589],[-536.063,-378,1779.274],[-533,-374,1777.967],[-529.937,-370,1776.669],[-526.885,-366,1775.378],[-523.856,-362,1774.095],[-520.863,-358,1772.819],[-517.915,-354,1771.55],[-515.026,-350,1770.286],[-512.206,-346,1769.029],[-509.467,-342,1767.776],[-506.821,-338,1766.528],[-504.279,-334,1765.285],[-501.853,-330,1764.044],[-499.555,-326,1762.807],[-497.396,-322,1761.572],[-495.387,-318,1760.338],[-493.54,-314,1759.106],[-491.868,-310,1757.874],[-490.381,-306,1756.642],[-489.09,-302,1755.409],[-488.009,-298,1754.174],[-487.147,-294,1752.937],[-486.518,-290,1751.697],[-486.131,-286,1750.454],[-486,-282,1749.206],[-486.17,-278,1747.953],[-486.666,-274,1746.694],[-487.467,-270,1745.429],[-488.552,-266,1744.156],[-489.901,-262,1742.876],[-491.491,-258,1741.588],[-493.302,-254,1740.29],[-495.312,-250,1738.983],[-497.502,-246,1737.665],[-499.849,-242,1736.337],[-502.333,-238,1734.997],[-504.933,-234,1733.645],[-507.628,-230,1732.281],[-510.396,-226,1730.903],[-513.216,-222,1729.512],[-516.069,-218,1728.107],[-518.931,-214,1726.687],[-521.784,-210,1725.253],[-524.604,-206,1723.803],[-527.372,-202,1722.338],[-530.067,-198,1720.857],[-532.667,-194,1719.36],[-535.151,-190,1717.846],[-537.498,-186,1716.316],[-539.688,-182,1714.769],[-541.698,-178,1713.205],[-543.509,-174,1711.624],[-545.099,-170,1710.026],[-546.448,-166,1708.411],[-547.533,-162,1706.778],[-548.334,-158,1705.129],[-548.83,-154,1703.463],[-549,-150,1701.78],[-548.841,-146,1700.081],[-548.375,-142,1698.365],[-547.619,-138,1696.633],[-546.592,-134,1694.885],[-545.311,-130,1693.121],[-543.793,-126,1691.342],[-542.056,-122,1689.549],[-540.118,-118,1687.741],[-537.995,-114,1685.919],[-535.706,-110,1684.083],[-533.267,-106,1682.235],[-530.698,-102,1680.374],[-528.014,-98,1678.502],[-525.234,-94,1676.618],[-522.375,-90,1674.724],[-519.454,-86,1672.819],[-516.49,-82,1670.906],[-513.5,-78,1668.984],[-510.5,-74,1667.055],[-507.51,-70,1665.119],[-504.546,-66,1663.176],[-501.625,-62,1661.228],[-498.766,-58,1659.275],[-495.986,-54,1657.319],[-493.302,-50,1655.36],[-490.733,-46,1653.398],[-488.294,-42,1651.436],[-486.005,-38,1649.473],[-483.882,-34,1647.51],[-481.944,-30,1645.549],[-480.207,-26,1643.59],[-478.689,-22,1641.634],[-477.408,-18,1639.682],[-476.381,-14,1637.735],[-475.625,-10,1635.793],[-475.159,-6,1633.858],[-475,-2,1631.93],[-475.139,2,1630.01],[-475.547,6,1628.099],[-476.211,10,1626.198],[-477.119,14,1624.307],[-478.258,18,1622.427],[-479.615,22,1620.559],[-481.177,26,1618.704],[-482.931,30,1616.862],[-484.864,34,1615.034],[-486.965,38,1613.22],[-489.219,42,1611.422],[-491.614,46,1609.639],[-494.137,50,1607.872],[-496.776,54,1606.122],[-499.517,58,1604.389],[-502.348,62,1602.673],[-505.256,66,1600.976],[-508.228,70,1599.296],[-511.251,74,1597.636],[-514.313,78,1595.994],[-517.4,82,1594.371],[-520.5,86,1592.768],[-523.6,90,1591.184],[-526.687,94,1589.62],[-529.749,98,1588.075],[-532.772,102,1586.55],[-535.744,106,1585.045],[-538.652,110,1583.56],[-541.483,114,1582.094],[-544.224,118,1580.648],[-546.863,122,1579.221],[-549.386,126,1577.813],[-551.781,130,1576.424],[-554.035,134,1575.054],[-556.136,138,1573.702],[-558.069,142,1572.368],[-559.823,146,1571.052],[-561.385,150,1569.752],[-562.742,154,1568.47],[-563.881,158,1567.204],[-564.789,162,1565.954],[-565.453,166,1564.719],[-565.861,170,1563.499],[-566,174,1562.293],[-565.837,178,1561.101],[-565.362,182,1559.921],[-564.593,186,1558.754],[-563.551,190,1557.598],[-562.255,194,1556.453],[-560.724,198,1555.318],[-558.979,202,1554.193],[-557.038,206,1553.076],[-554.921,210,1551.968],[-552.648,214,1550.866],[-550.238,218,1549.771],[-547.711,222,1548.682],[-545.086,226,1547.598],[-542.383,230,1546.517],[-539.621,234,1545.44],[-536.82,238,1544.366],[-534,242,1543.293],[-531.18,246,1542.222],[-528.379,250,1541.151],[-525.617,254,1540.079],[-522.914,258,1539.006],[-520.289,262,1537.931],[-517.762,266,1536.853],[-515.352,270,1535.772],[-513.079,274,1534.687],[-510.962,278,1533.597],[-509.021,282,1532.502],[-507.276,286,1531.401],[-505.745,290,1530.293],[-504.449,294,1529.179],[-503.407,298,1528.056],[-502.638,302,1526.926],[-502.163,306,1525.786],[-502,310,1524.638],[-502.13,314,1523.48],[-502.511,318,1522.312],[-503.134,322,1521.134],[-503.987,326,1519.945],[-505.059,330,1518.746],[-506.34,334,1517.535],[-507.818,338,1516.312],[-509.481,342,1515.078],[-511.321,346,1513.832],[-513.325,350,1512.575],[-515.482,354,1511.305],[-517.781,358,1510.023],[-520.212,362,1508.73],[-522.764,366,1507.424],[-525.425,370,1506.106],[-528.185,374,1504.776],[-531.033,378,1503.435],[-533.957,382,1502.082],[-536.947,386,1500.717],[-539.992,390,1499.342],[-543.081,394,1497.955],[-546.202,398,1496.558],[-549.346,402,1495.15],[-552.5,406,1493.732],[-555.654,410,1492.305],[-558.798,414,1490.868],[-561.919,418,1489.423],[-565.008,422,1487.969],[-568.053,426,1486.508],[-571.043,430,1485.039],[-573.967,434,1483.563],[-576.815,438,1482.08],[-579.575,442,1480.592],[-582.236,446,1479.099],[-584.788,450,1477.601],[-587.219,454,1476.099],[-589.518,458,1474.593],[-591.675,462,1473.084],[-593.679,466,1471.573],[-595.519,470,1470.061],[-597.182,474,1468.547],[-598.66,478,1467.033],[-599.941,482,1465.519],[-601.013,486,1464.006],[-601.866,490,1462.495],[-602.489,494,1460.985],[-602.87,498,1459.478],[-603,502,1457.975],[-602.817,506,1456.475],[-602.283,510,1454.98],[-601.423,514,1453.489],[-600.261,518,1452.004],[-598.821,522,1450.525],[-597.127,526,1449.052],[-595.204,530,1447.587],[-593.075,534,1446.129],[-590.765,538,1444.678],[-588.298,542,1443.236],[-585.697,546,1441.803],[-582.989,550,1440.379],[-580.195,554,1438.964],[-577.341,558,1437.558],[-574.451,562,1436.163],[-571.549,566,1434.778],[-568.659,570,1433.403],[-565.805,574,1432.039],[-563.011,578,1430.686],[-560.303,582,1429.343],[-557.702,586,1428.011],[-555.235,590,1426.69],[-552.925,594,1425.38],[-550.796,598,1424.081],[-548.873,602,1422.793],[-547.179,606,1421.516],[-545.739,610,1420.249],[-544.577,614,1418.993],[-543.717,618,1417.746],[-543.183,622,1416.51],[-543,626,1415.284],[-543.181,630,1414.067],[-543.708,634,1412.859],[-544.561,638,1411.66],[-545.717,642,1410.47],[-547.155,646,1409.287],[-548.853,650,1408.112],[-550.789,654,1406.943],[-552.943,658,1405.781],[-555.291,662,1404.625],[-557.813,666,1403.475],[-560.486,670,1402.329],[-563.29,674,1401.187],[-566.202,678,1400.049],[-569.2,682,1398.914],[-572.264,686,1397.781],[-575.371,690,1396.65],[-578.5,694,1395.519],[-581.629,698,1394.388],[-584.736,702,1393.257],[-587.8,706,1392.125],[-590.798,710,1390.991],[-593.71,714,1389.854],[-596.514,718,1388.713],[-599.187,722,1387.568],[-601.709,726,1386.418],[-604.057,730,1385.263],[-606.211,734,1384.1],[-608.147,738,1382.931],[-609.845,742,1381.754],[-611.283,746,1380.568],[-612.439,750,1379.373],[-613.292,754,1378.167],[-613.819,758,1376.951],[-614,762,1375.724],[-613.858,766,1374.484],[-613.44,770,1373.232],[-612.761,774,1371.967],[-611.833,778,1370.687],[-610.67,782,1369.394],[-609.285,786,1368.085],[-607.692,790,1366.761],[-605.905,794,1365.421],[-603.935,798,1364.065],[-601.799,802,1362.692],[-599.507,806,1361.302],[-597.075,810,1359.894],[-594.515,814,1358.469],[-591.84,818,1357.025],[-589.065,822,1355.564],[-586.203,826,1354.084],[-583.267,830,1352.585],[-580.27,834,1351.067],[-577.227,838,1349.53],[-574.149,842,1347.975],[-571.052,846,1346.4],[-567.948,850,1344.807],[-564.851,854,1343.195],[-561.773,858,1341.564],[-558.73,862,1339.914],[-555.733,866,1338.246],[-552.797,870,1336.56],[-549.935,874,1334.856],[-547.16,878,1333.134],[-544.485,882,1331.395],[-541.925,886,1329.639],[-539.493,890,1327.866],[-537.201,894,1326.077],[-535.065,898,1324.273],[-533.095,902,1322.454],[-531.308,906,1320.62],[-529.715,910,1318.772],[-528.33,914,1316.911],[-527.167,918,1315.037],[-526.239,922,1313.15],[-525.56,926,1311.253],[-525.142,930,1309.345],[-525,934,1307.427],[-525.179,938,1305.499],[-525.701,942,1303.563],[-526.54,946,1301.62],[-527.673,950,1299.67],[-529.074,954,1297.714],[-530.72,958,1295.752],[-532.586,962,1293.786],[-534.647,966,1291.817],[-536.88,970,1289.845],[-539.259,974,1287.872],[-541.761,978,1285.897],[-544.36,982,1283.923],[-547.033,986,1281.949],[-549.754,990,1279.977],[-552.5,994,1278.008],[-555.246,998,1276.042],[-557.967,1002,1274.08],[-560.64,1006,1272.124],[-563.239,1010,1270.173],[-565.741,1014,1268.23],[-568.12,1018,1266.293],[-570.353,1022,1264.365],[-572.414,1026,1262.447],[-574.28,1030,1260.538],[-575.926,1034,1258.639],[-577.327,1038,1256.752],[-578.46,1042,1254.876],[-579.299,1046,1253.014],[-579.821,1050,1251.164],[-580,1054,1249.328],[-579.836,1058,1247.506],[-579.358,1062,1245.699],[-578.582,1066,1243.908],[-577.527,1070,1242.132],[-576.211,1074,1240.372],[-574.653,1078,1238.629],[-572.869,1082,1236.902],[-570.878,1086,1235.193],[-568.697,1090,1233.502],[-566.346,1094,1231.828],[-563.842,1098,1230.171],[-561.203,1102,1228.533],[-558.447,1106,1226.913],[-555.591,1110,1225.312],[-552.655,1114,1223.728],[-549.656,1118,1222.163],[-546.611,1122,1220.616],[-543.54,1126,1219.087],[-540.46,1130,1217.577],[-537.389,1134,1216.084],[-534.344,1138,1214.609],[-531.345,1142,1213.151],[-528.409,1146,1211.711],[-525.553,1150,1210.287],[-522.797,1154,1208.88],[-520.158,1158,1207.49],[-517.654,1162,1206.115],[-515.303,1166,1204.756],[-513.122,1170,1203.411],[-511.131,1174,1202.081],[-509.347,1178,1200.765],[-507.789,1182,1199.463],[-506.473,1186,1198.173],[-505.418,1190,1196.896],[-504.642,1194,1195.63],[-504.164,1198,1194.375],[-504,1202,1193.131],[-504.196,1206,1191.897],[-504.764,1210,1190.671],[-505.68,1214,1189.454],[-506.916,1218,1188.245],[-508.444,1222,1187.043],[-510.24,1226,1185.847],[-512.276,1230,1184.657],[-514.524,1234,1183.471],[-516.96,1238,1182.29],[-519.556,1242,1181.112],[-522.284,1246,1179.937],[-525.12,1250,1178.764],[-528.036,1254,1177.592],[-531.004,1258,1176.42],[-534,1262,1175.249],[-536.996,1266,1174.077],[-539.964,1270,1172.903],[-542.88,1274,1171.727],[-545.716,1278,1170.548],[-548.444,1282,1169.366],[-551.04,1286,1168.18],[-553.476,1290,1166.989],[-555.724,1294,1165.793],[-557.76,1298,1164.592],[-559.556,1302,1163.384],[-561.084,1306,1162.169],[-562.32,1310,1160.948],[-563.236,1314,1159.718],[-563.804,1318,1158.481],[-564,1322,1157.235],[-563.864,1326,1155.981],[-563.465,1330,1154.717],[-562.815,1334,1153.445],[-561.926,1338,1152.162],[-560.811,1342,1150.87],[-559.481,1346,1149.568],[-557.949,1350,1148.256],[-556.227,1354,1146.933],[-554.328,1358,1145.601],[-552.263,1362,1144.258],[-550.046,1366,1142.904],[-547.687,1370,1141.54],[-545.2,1374,1140.166],[-542.596,1378,1138.782],[-539.889,1382,1137.388],[-537.089,1386,1135.984],[-534.21,1390,1134.57],[-531.264,1394,1133.147],[-528.262,1398,1131.714],[-525.218,1402,1130.273],[-522.143,1406,1128.823],[-519.05,1410,1127.365],[-515.95,1414,1125.899],[-512.857,1418,1124.425],[-509.782,1422,1122.944],[-506.738,1426,1121.457],[-503.736,1430,1119.964],[-500.79,1434,1118.465],[-497.911,1438,1116.961],[-495.111,1442,1115.452],[-492.404,1446,1113.939],[-489.8,1450,1112.423],[-487.313,1454,1110.904],[-484.954,1458,1109.382],[-482.737,1462,1107.859],[-480.672,1466,1106.335],[-478.773,1470,1104.81],[-477.051,1474,1103.286],[-475.519,1478,1101.762],[-474.189,1482,1100.24],[-473.074,1486,1098.719],[-472.185,1490,1097.201],[-471.535,1494,1095.687],[-471.136,1498,1094.176],[-471,1502,1092.67],[-471.143,1506,1091.169],[-471.564,1510,1089.674],[-472.249,1514,1088.184],[-473.185,1518,1086.702],[-474.361,1522,1085.227],[-475.762,1526,1083.76],[-477.376,1530,1082.301],[-479.191,1534,1080.851],[-481.192,1538,1079.411],[-483.368,1542,1077.98],[-485.705,1546,1076.56],[-488.19,1550,1075.15],[-490.811,1554,1073.751],[-493.554,1558,1072.363],[-496.407,1562,1070.987],[-499.357,1566,1069.623],[-502.391,1570,1068.271],[-505.496,1574,1066.931],[-508.659,1578,1065.604],[-511.867,1582,1064.289],[-515.107,1586,1062.988],[-518.367,1590,1061.699],[-521.633,1594,1060.423],[-524.893,1598,1059.16],[-528.133,1602,1057.91],[-531.341,1606,1056.673],[-534.504,1610,1055.448],[-537.609,1614,1054.236],[-540.643,1618,1053.037],[-543.593,1622,1051.849],[-546.446,1626,1050.674],[-549.189,1630,1049.51],[-551.81,1634,1048.358],[-554.295,1638,1047.217],[-556.632,1642,1046.086],[-558.808,1646,1044.966],[-560.809,1650,1043.855],[-562.624,1654,1042.754],[-564.238,1658,1041.661],[-565.639,1662,1040.577],[-566.815,1666,1039.501],[-567.751,1670,1038.431],[-568.436,1674,1037.369],[-568.857,1678,1036.312],[-569,1682,1035.26],[-568.82,1686,1034.213],[-568.295,1690,1033.17],[-567.449,1694,1032.129],[-566.307,1698,1031.092],[-564.891,1702,1030.056],[-563.225,1706,1029.02],[-561.334,1710,1027.985],[-559.24,1714,1026.95],[-556.969,1718,1025.913],[-554.543,1722,1024.873],[-551.986,1726,1023.831],[-549.322,1730,1022.785],[-546.575,1734,1021.734],[-543.769,1738,1020.677],[-540.927,1742,1019.615],[-538.073,1746,1018.545],[-535.231,1750,1017.468],[-532.425,1754,1016.382],[-529.678,1758,1015.287],[-527.014,1762,1014.182],[-524.457,1766,1013.066],[-522.031,1770,1011.939],[-519.76,1774,1010.799],[-517.666,1778,1009.647],[-515.775,1782,1008.481],[-514.109,1786,1007.301],[-512.693,1790,1006.106],[-511.551,1794,1004.896],[-510.705,1798,1003.67],[-510.18,1802,1002.428],[-510,1806,1001.168],[-510.188,1810,999.892],[-510.735,1814,998.597],[-511.614,1818,997.285],[-512.799,1822,995.954],[-514.262,1826,994.604],[-515.978,1830,993.235],[-517.92,1834,991.846],[-520.061,1838,990.438],[-522.375,1842,989.01],[-524.835,1846,987.563],[-527.414,1850,986.095],[-530.086,1854,984.607],[-532.825,1858,983.099],[-535.604,1862,981.571],[-538.396,1866,980.023],[-541.175,1870,978.455],[-543.914,1874,976.868],[-546.586,1878,975.261],[-549.165,1882,973.634],[-551.625,1886,971.989],[-553.939,1890,970.324],[-556.08,1894,968.642],[-558.022,1898,966.941],[-559.738,1902,965.223],[-561.201,1906,963.487],[-562.386,1910,961.735],[-563.265,1914,959.966],[-563.812,1918,958.182],[-564,1922,956.382],[-563.822,1926,954.568],[-563.302,1930,952.741],[-562.463,1934,950.9],[-561.326,1938,949.046],[-559.914,1942,947.181],[-558.248,1946,945.304],[-556.351,1950,943.417],[-554.244,1954,941.521],[-551.95,1958,939.616],[-549.491,1962,937.703],[-546.889,1966,935.782],[-544.165,1970,933.855],[-541.343,1974,931.923],[-538.443,1978,929.986],[-535.488,1982,928.045],[-532.5,1986,926.101],[-529.5,1990,924.155],[-526.512,1994,922.208],[-523.557,1998,920.26],[-520.657,2002,918.313],[-517.835,2006,916.366],[-515.111,2010,914.422],[-512.509,2014,912.481],[-510.05,2018,910.544],[-507.756,2022,908.611],[-505.649,2026,906.683],[-503.752,2030,904.762],[-502.086,2034,902.847],[-500.674,2038,900.94],[-499.537,2042,899.041],[-498.698,2046,897.151],[-498.178,2050,895.271],[-498,2054,893.401],[-498.143,2058,891.542],[-498.565,2062,889.694],[-499.251,2066,887.858],[-500.189,2070,886.035],[-501.366,2074,884.225],[-502.767,2078,882.429],[-504.38,2082,880.646],[-506.192,2086,878.877],[-508.19,2090,877.124],[-510.359,2094,875.385],[-512.687,2098,873.661],[-515.162,2102,871.953],[-517.768,2106,870.261],[-520.494,2110,868.585],[-523.325,2114,866.924],[-526.249,2118,865.28],[-529.253,2122,863.652],[-532.323,2126,862.04],[-535.446,2130,860.444],[-538.609,2134,858.865],[-541.798,2138,857.301],[-545,2142,855.754],[-548.202,2146,854.222],[-551.391,2150,852.705],[-554.554,2154,851.204],[-557.677,2158,849.718],[-560.747,2162,848.247],[-563.751,2166,846.79],[-566.675,2170,845.347],[-569.506,2174,843.918],[-572.232,2178,842.502],[-574.838,2182,841.099],[-577.313,2186,839.709],[-579.641,2190,838.33],[-581.81,2194,836.962],[-583.808,2198,835.605],[-585.62,2202,834.259],[-587.233,2206,832.922],[-588.634,2210,831.593],[-589.811,2214,830.274],[-590.749,2218,828.962],[-591.435,2222,827.657],[-591.857,2226,826.359],[-592,2230,825.067],[-591.805,2234,823.78],[-591.238,2238,822.497],[-590.326,2242,821.218],[-589.098,2246,819.942],[-587.58,2250,818.669],[-585.8,2254,817.398],[-583.787,2258,816.127],[-581.566,2262,814.858],[-579.167,2266,813.588],[-576.616,2270,812.317],[-573.941,2274,811.045],[-571.17,2278,809.771],[-568.329,2282,808.494],[-565.448,2286,807.214],[-562.552,2290,805.93],[-559.671,2294,804.642],[-556.83,2298,803.349],[-554.059,2302,802.051],[-551.384,2306,800.747],[-548.833,2310,799.436],[-546.434,2314,798.119],[-544.213,2318,796.795],[-542.2,2322,795.463],[-540.42,2326,794.123],[-538.902,2330,792.775],[-537.674,2334,791.418],[-536.762,2338,790.053],[-536.195,2342,788.679],[-536,2346,787.296],[-536.183,2350,785.903],[-536.717,2354,784.501],[-537.577,2358,783.09],[-538.739,2362,781.669],[-540.179,2366,780.238],[-541.873,2370,778.798],[-543.796,2374,777.349],[-545.925,2378,775.889],[-548.235,2382,774.421],[-550.702,2386,772.943],[-553.303,2390,771.457],[-556.011,2394,769.961],[-558.805,2398,768.458],[-561.659,2402,766.945],[-564.549,2406,765.425],[-567.451,2410,763.898],[-570.341,2414,762.363],[-573.195,2418,760.821],[-575.989,2422,759.273],[-578.697,2426,757.719],[-581.298,2430,756.159],[-583.765,2434,754.595],[-586.075,2438,753.026],[-588.204,2442,751.453],[-590.127,2446,749.876],[-591.821,2450,748.297],[-593.261,2454,746.716],[-594.423,2458,745.132],[-595.283,2462,743.548],[-595.817,2466,741.964],[-596,2470,740.38],[-595.834,2474,738.796],[-595.349,2478,737.215],[-594.563,2482,735.635],[-593.495,2486,734.058],[-592.162,2490,732.485],[-590.582,2494,730.916],[-588.775,2498,729.352],[-586.758,2502,727.793],[-584.549,2506,726.24],[-582.167,2510,724.694],[-579.63,2514,723.156],[-576.956,2518,721.625],[-574.163,2522,720.103],[-571.27,2526,718.59],[-568.295,2530,717.086],[-565.257,2534,715.593],[-562.172,2538,714.111],[-559.06,2542,712.64],[-555.94,2546,711.18],[-552.828,2550,709.733],[-549.743,2554,708.298],[-546.705,2558,706.877],[-543.73,2562,705.468],[-540.837,2566,704.074],[-538.044,2570,702.693],[-535.37,2574,701.327],[-532.833,2578,699.975],[-530.451,2582,698.638],[-528.242,2586,697.315],[-526.225,2590,696.008],[-524.418,2594,694.716],[-522.838,2598,693.44],[-521.505,2602,692.178],[-520.437,2606,690.932],[-519.651,2610,689.701],[-519.166,2614,688.485],[-519,2618,687.284],[-519.189,2622,686.098],[-519.741,2626,684.927],[-520.631,2630,683.77],[-521.836,2634,682.627],[-523.33,2638,681.498],[-525.091,2642,680.383],[-527.093,2646,679.281],[-529.313,2650,678.192],[-531.725,2654,677.115],[-534.308,2658,676.05],[-537.035,2662,674.996],[-539.883,2666,673.953],[-542.828,2670,672.92],[-545.845,2674,671.897],[-548.91,2678,670.884],[-552,2682,669.878],[-555.09,2686,668.88],[-558.155,2690,667.89],[-561.172,2694,666.905],[-564.117,2698,665.927],[-566.965,2702,664.953],[-569.692,2706,663.983],[-572.275,2710,663.016],[-574.688,2714,662.052],[-576.907,2718,661.09],[-578.909,2722,660.128],[-580.67,2726,659.167],[-582.164,2730,658.205],[-583.369,2734,657.241],[-584.259,2738,656.275],[-584.811,2742,655.305],[-585,2746,654.331],[-584.88,2750,653.352],[-584.529,2754,652.368],[-583.957,2758,651.377],[-583.176,2762,650.378],[-582.199,2766,649.371],[-581.037,2770,648.355],[-579.701,2774,647.329],[-578.204,2778,646.293],[-576.556,2782,645.245],[-574.77,2786,644.185],[-572.857,2790,643.113],[-570.83,2794,642.027],[-568.698,2798,640.927],[-566.475,2802,639.812],[-564.172,2806,638.682],[-561.801,2810,637.536],[-559.373,2814,636.374],[-556.9,2818,635.195],[-554.394,2822,633.998],[-551.866,2826,632.783],[-549.328,2830,631.551],[-546.791,2834,630.299],[-544.268,2838,629.029],[-541.77,2842,627.739],[-539.309,2846,626.43],[-536.896,2850,625.101],[-534.544,2854,623.752],[-532.263,2858,622.383],[-530.065,2862,620.994],[-527.963,2866,619.585],[-525.967,2870,618.155],[-524.09,2874,616.706],[-522.343,2878,615.236],[-520.738,2882,613.745],[-519.286,2886,612.235],[-518,2890,610.705],[-516.783,2893.987,609.847],[-515.533,2897.946,608.993],[-514.25,2901.879,608.142],[-512.936,2905.786,607.294],[-511.591,2909.665,606.45],[-510.216,2913.518,605.61],[-508.811,2917.343,604.774],[-507.378,2921.142,603.941],[-505.917,2924.915,603.111],[-504.429,2928.66,602.285],[-502.915,2932.379,601.463],[-501.375,2936.07,600.645],[-499.81,2939.735,599.83],[-498.222,2943.374,599.018],[-496.61,2946.985,598.21],[-494.976,2950.57,597.406],[-493.321,2954.127,596.606],[-491.644,2957.658,595.809],[-489.948,2961.163,595.015],[-488.232,2964.64,594.225],[-486.498,2968.091,593.439],[-484.746,2971.514,592.657],[-482.977,2974.911,591.878],[-481.191,2978.282,591.102],[-479.391,2981.625,590.33],[-477.575,2984.942,589.562],[-475.746,2988.231,588.798],[-473.904,2991.494,588.037],[-472.049,2994.731,587.279],[-470.183,2997.94,586.525],[-468.306,3001.123,585.775],[-466.419,3004.278,585.029],[-464.523,3007.407,584.286],[-462.618,3010.51,583.546],[-460.706,3013.585,582.81],[-458.787,3016.634,582.078],[-456.861,3019.655,581.35],[-454.93,3022.65,580.625],[-452.995,3025.619,579.903],[-451.056,3028.56,579.185],[-449.114,3031.475,578.471],[-447.169,3034.362,577.761],[-445.223,3037.223,577.054],[-443.277,3040.058,576.35],[-441.33,3042.865,575.65],[-439.384,3045.646,574.954],[-437.44,3048.399,574.262],[-435.498,3051.126,573.573],[-433.56,3053.827,572.887],[-431.625,3056.5,572.205],[-429.695,3059.147,571.527],[-427.77,3061.766,570.853],[-425.852,3064.359,570.182],[-423.941,3066.926,569.514],[-422.037,3069.465,568.85],[-420.142,3071.978,568.19],[-418.257,3074.463,567.534],[-416.381,3076.922,566.881],[-414.517,3079.355,566.231],[-412.664,3081.76,565.585],[-410.824,3084.139,564.943],[-408.996,3086.49,564.305],[-407.183,3088.815,563.67],[-405.385,3091.114,563.038],[-403.602,3093.385,562.41],[-401.835,3095.63,561.786],[-400.085,3097.847,561.166],[-398.354,3100.038,560.549],[-396.641,3102.203,559.935],[-394.947,3104.34,559.325],[-393.274,3106.451,558.719],[-391.621,3108.534,558.117],[-389.99,3110.591,557.518],[-388.382,3112.622,556.922],[-386.797,3114.625,556.33],[-385.236,3116.602,555.742],[-383.7,3118.551,555.158],[-382.189,3120.474,554.577],[-380.705,3122.371,553.999],[-379.248,3124.24,553.425],[-377.819,3126.083,552.855],[-376.418,3127.898,552.289],[-375.048,3129.687,551.726],[-373.707,3131.45,551.166],[-372.397,3133.185,550.61],[-371.119,3134.894,550.058],[-369.874,3136.575,549.51],[-368.662,3138.23,548.965],[-367.484,3139.859,548.423],[-366.341,3141.46,547.885],[-365.234,3143.035,547.351],[-364.163,3144.582,546.821],[-363.129,3146.103,546.294],[-362.133,3147.598,545.77],[-361.176,3149.065,545.25],[-360.259,3150.506,544.734],[-359.382,3151.919,544.222],[-358.546,3153.306,543.713],[-357.752,3154.667,543.207],[-357,3156,542.705]],turns:[23.6,27.7,31.2,35.9,40.4,44.1,47.4,51.9,56.8,60,63.5,67.7,71.4,74.4,79,82.3,86,90.4,93.8,98.6,101.7,105.1,109.4,112.4,116.1,119.1,123.6,128.1,131.2,134.1,137.4,141.8,144.7,147.8,151.5,154.7],exit:158.3,finish:168.3,speed:40},_9=(e,t=0,n=1)=>Math.max(t,Math.min(n,e)),v9=e=>_9(e)**2*(3-2*_9(e)),y9=(e,t,n,r)=>e+(t-e)*(1-Math.exp(-r*n)),b9=g9.turns,x9=[`冰脊`,`石林`,`冷杉谷`,`一线天`];function S9(e){let t=0;for(;t<b9.length&&b9[t]<=e;)t++;return t}function C9(e,t,n,r,i,a){function o(t){let n=t<16?_9(t*10,0,159):_9(t*10,160,e.length-1),r=Math.min(e.length-2,Math.floor(n));return e[r].map((t,i)=>t+(e[r+1][i]-t)*(n-r))}return{at:o,angles:function(e,t){let[n,r,i]=o(e<16?e-t:Math.max(16,e-t)),[a,s,c]=o(e<16?Math.min(15.9,e+t):e+t);return[Math.atan2(a-n,s-r),Math.atan2(c-i,Math.hypot(a-n,s-r))]},exit:t,start:n,end:r,finish:i,speed:a}}var w9=C9(h9,68,81.5,86.5,(h9.length-1)*.1,37.1),T9=C9(g9.points,g9.exit,g9.exit+.6,g9.exit+4.6,g9.finish,g9.speed),E9=e=>e===3?T9:w9,eS=`
uniform highp sampler2D sunDepth;
uniform mat4 sunVP;
uniform float sunTexel,stoneQuality;
const vec3 skylight=normalize(vec3(.67,1.,-.43));
float solar(vec3 p,vec3 n,float baked){
 if(sunTexel==0.)return baked;
 float slope=1.-max(0.,dot(n,skylight));
 vec3 q=(sunVP*vec4(p+n*(.065+sunTexel*268.*slope),1.)).xyz*.5+.5;
 vec3 relative=p-cameraPosition+vec3(0.,0.,30.);
 float lateral=length(relative-skylight*dot(relative,skylight));
 float fade=smoothstep(66.,99.,lateral);
 if(fade>=1.||q.z<=0.||q.z>=1.)return baked;
 float lit=0.;
 for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
  float d=texture2D(sunDepth,q.xy+vec2(float(i),float(j))*sunTexel).r;
  lit+=smoothstep(-.00027,.00012,d-q.z+.00009);
 }
 return mix(lit/9.,baked,fade);
}
`,tS=eS+`
// Project fractures separately on each plane, including the underside of arches.
vec3 reliefNormal(vec3 p,vec3 n,vec3 w,float d,out float cavity){
 cavity=1.;
 if(stoneQuality<.5||d>310.)return n;
 vec3 tex=p*vec3(.085,.098,.085);
 tex.y+=.19*tex.x-.12*tex.z;
 vec2 a=texture2D(rift,tex.zy).xy*2.-1.;
 vec2 b=texture2D(rift,tex.xz).xy*2.-1.;
 vec2 c=texture2D(rift,tex.xy).xy*2.-1.;
 vec3 grad=w.x*vec3(0.,-a.y,a.x)+w.y*vec3(b.x,0.,b.y)+w.z*vec3(c.x,-c.y,0.);
 if(stoneQuality>1.5&&d<110.){
  vec3 u=p*.57;
  vec2 f=texture2D(normals,u.zy).xy*2.-1.;
  vec2 g=texture2D(normals,u.xz).xy*2.-1.;
  vec2 h=texture2D(normals,u.xy).xy*2.-1.;
  grad+=.46*(1.-smoothstep(12.,110.,d))*(w.x*vec3(0.,-f.y,f.x)+w.y*vec3(g.x,0.,g.y)+w.z*vec3(h.x,-h.y,0.));
 }
 float k=1.-smoothstep(92.,310.,d);
 cavity=1.-k*.28*smoothstep(.18,.85,length(grad));
 return normalize(n+(grad-n*dot(n,grad))*.89*k);
}
// Two sets of non-parallel joints cut across the bedrock at different scales.
// The lower lip catches light and the deeper seam retains a shadow.
float stratify(vec3 p,vec3 n,float d,float rock){
 if(stoneQuality<.5||d>650.)return 1.;
 vec2 uv=vec2(p.z*.77+p.x*.64,p.y);
 vec2 slow=texture2D(stone,uv*.009).rg-.43;
 vec2 breaks=texture2D(stone,uv*.046).rg-.43;
 float frac=texture2D(stone,uv*.36).g-.41;
 vec2 joints=vec2(p.y+.16*p.z-.25*p.x,.74*p.z+.67*p.x-.29*p.y);
 joints+=slow*3.1+breaks*.57+frac*.064;
 vec2 line=fract(joints*vec2(.234,.121)+slow.yx*.23)-.5;
 vec2 cut=1.-smoothstep(vec2(.002),vec2(.035,.022),abs(line));
 vec2 lip=1.-smoothstep(vec2(.01),vec2(.068,.039),abs(line+vec2(.039,.027)));
 float depth=smoothstep(-.18,.16,slow.x+.67*breaks.y);
 float shade=dot(.204*lip-.552*cut,vec2(depth,1.-depth*.71));
 float oxide=clamp(1.+.82*slow.x+.38*breaks.y+.71*frac,.53,1.46);
 float stratum=oxide+shade*(1.-smoothstep(38.,183.,d));
 return mix(1.,max(.28,stratum),rock*(1.-smoothstep(295.,650.,d))*.65);
}
vec3 irradiance(vec3 base,vec3 n,vec3 normal,vec3 p,float sky,float direct,float snow){
 float sun=solar(p,n,direct);
 float facing=max(0.,dot(normal,skylight));
 float slope=smoothstep(-.3,.36,dot(n,skylight));
 float ndl=sun*facing*slope;
 float bounce=clamp(normal.y*.56+.49+normal.x*.14-normal.z*.08,0.,1.);
 vec3 ambient=mix(vec3(.32,.394,.48),vec3(.82,.952,1.078),bounce)*(.56+.54*sky);
 vec3 reflected=vec3(.132,.095,.067)*max(0.,-normal.x)*sky;
 vec3 diffuse=base*(ambient+reflected+vec3(1.02,.826,.62)*ndl);
 vec3 v=normalize(cameraPosition-p);
 vec3 halfV=normalize(skylight+v);
 float sheen=pow(max(dot(halfV,normal),0.),mix(24.,68.,snow));
 return diffuse+vec3(1.,.91,.72)*sun*slope*sheen*(.094+.32*snow);
}
`;function nS(e,t){let n={sunDepth:{value:null},sunVP:{value:new X},sunTexel:{value:0},stoneQuality:{value:0}},r=new dh(-128,128,128,-128,1,901);r.layers.set(1);let i=new J(.67,1,-.43).normalize(),a=new J,o=new J(1/0,0,0),s=new Map,c=[];t.traverse(e=>{let t=e.material;if(t?.userData?.mountain){if(Object.assign(t.uniforms,n),!s.has(t)){let e=t.userData.mountain===`tree`,n=(e?`varying vec2 st;uniform sampler2D leaf;`:``)+`void main(){`+(e?`if(texture2D(leaf,st).a<.42)discard;`:``)+`gl_FragColor=vec4(0.);}`;s.set(t,new yp({vertexShader:t.vertexShader,fragmentShader:n,uniforms:e?{leaf:t.uniforms.leaf}:{dem:t.uniforms.dem,axes:t.uniforms.axes,gridSize:t.uniforms.gridSize},side:2,colorWrite:!1}))}e.layers.enable(1),c.push([e,t,s.get(t)])}});let l,u,d;return{uniforms:n,update:function(s,f,p){n.stoneQuality.value=p.detail;let m=[0,1024,2048,3072][p.shadows];if(!m){n.sunTexel.value=0,n.sunDepth.value=null,l?.dispose(),l=null;return}if(a.copy(s.position),a.z-=30,l?.width===m&&u===f&&d===p.detail&&a.distanceToSquared(o)<676)return;(l||=new rs(m,m,{depthTexture:new cf(m,m)})).setSize(m,m),u=f,d=p.detail,o.copy(a),r.position.copy(a).addScaledVector(i,450),r.lookAt(a);let h=a.clone().applyQuaternion(r.quaternion.clone().invert());h.x=Math.round(h.x*m/256)*256/m,h.y=Math.round(h.y*m/256)*256/m,r.position.copy(h.applyQuaternion(r.quaternion)).addScaledVector(i,450),r.updateMatrixWorld(),n.sunVP.value.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),n.sunTexel.value=1/m,f.shadow(r);for(let[e,,t]of c)e.material=t;try{e.setRenderTarget(l),e.render(t,r)}finally{for(let[e,t]of c)e.material=t;e.setRenderTarget(null)}n.sunDepth.value=l.depthTexture}}}var rS=(e,t,n)=>Math.max(t,Math.min(e,n));function iS(e,t){let n=0,r=e.length-1;for(;n+1<r;){let i=n+r>>1;e[i]>t?r=i:n=i}return[n,rS((t-e[n])/(e[r]-e[n]),0,1)]}function aS(e){let[t,n]=new Uint32Array(e,0,2),r=new Float32Array(e,8,t),i=new Float32Array(e,8+4*t,n),a=new Uint16Array(e,8+4*(t+n),t*n);for(let e=0;e<n;e++)for(let n=e*t+1;n<(e+1)*t;n++)a[n]+=a[n-1];let o=Math.min(4096,n),s=Math.ceil(n/o),c=s===1?a:new Uint16Array(t*s*o);if(s>1)for(let e=0;e<n;e++)c.set(a.subarray(e*t,(e+1)*t),(e%o*s+Math.floor(e/o))*t);let l=new ld(c,t*s,o,hr,En);l.internalFormat=`R16UI`,l.needsUpdate=!0;let u=Math.max(t,o),d=new Float32Array(u*(s+1));d.set(r),d.set(i,u);let f=new ld(d,u,s+1,mr,nr);return f.needsUpdate=!0,{floor:function(e,n){let[o,s]=iS(r,e),[c,l]=iS(i,n),u=c*t+o;return((a[u]*(1-s)+a[u+1]*s)*(1-l)+(a[u+t]*(1-s)+a[u+t+1]*s)*l)/12},mount:function(e,o){o.uniforms.gridSize={value:new q(t,n)},o.uniforms.dem={value:l},o.uniforms.axes={value:f};let s=[],c=new Map;function u(e){if(c.has(e))return c.get(e);let t=new lu,n=[],r=[],i=new Map;function a(e,t){let r=t*129+e;return i.has(r)||(i.set(r,n.length/3),n.push(e,t,0)),i.get(r)}for(let t=0;t<128;t+=e)for(let n=0;n<128;n+=e){let i=t+e,o=n+e;if(e===1||t>0&&n>0&&i<128&&o<128)r.push(a(t,n),a(i,n),a(t,o),a(t,o),a(i,n),a(i,o));else{let s=a((t+i)/2,(n+o)/2);for(let o=t,c=n===0?1:e;o<i;o+=c)r.push(s,a(o,n),a(o+c,n));for(let t=n,c=i===128?1:e;t<o;t+=c)r.push(s,a(i,t),a(i,t+c));for(let n=t,c=o===128?1:e;n<i;n+=c)r.push(s,a(n+c,o),a(n,o));for(let i=n,c=t===0?1:e;i<o;i+=c)r.push(s,a(t,i+c),a(t,i))}}return t.setAttribute(`position`,new wl(n,3)),t.setIndex(r),c.set(e,t),t}for(let c=0;c<t-1;c+=128)for(let l=0;l<n-1;l+=128){let d=Math.min(c+128,t-1),f=Math.min(l+128,n-1),p=1/0,m=-1/0;for(let e=l;e<=f;e++)for(let n=c;n<=d;n++){let r=a[e*t+n];p=Math.min(p,r),m=Math.max(m,r)}let h=new rl(new J(r[c],p/12,-i[f]),new J(r[d],m/12,-i[l])),g=new od(u(8),o);g.position.set(c,l,0),g.frustumCulled=!1,e.add(g),s.push({bounds:h,mesh:g,res:Math.max((r[d]-r[c])/(d-c),(i[f]-i[l])/(f-l))})}let d=new Sd,p=new X;return(e,t)=>{e.updateMatrixWorld(),d.setFromProjectionMatrix(p.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse));for(let{mesh:n,bounds:r,res:i}of s){if(n.visible=d.intersectsBox(r),!n.visible)continue;let a=r.distanceToPoint(e.position)/Math.min(8,i)*(t===2?.62:t===1?1:1.25);n.geometry=u(a<160?1:a<340?2:a<680?4:a<1440?8:16)}}}}}var oS=`
uniform highp usampler2D dem;
uniform sampler2D axes;
uniform vec2 gridSize;
varying vec3 P,N;
float H(ivec2 ij){ij.x+=int(gridSize.x)*(ij.y/4096);
 ij.y=ij.y%4096;
 return float(texelFetch(dem,ij,0).r)/12.0;}
float A(int i,int row){return texelFetch(axes,ivec2(i%4096,row+i/4096),0).r;}
void main(){
 ivec2 size=ivec2(gridSize)-ivec2(1);
 ivec2 ij=min(ivec2(position.xy+modelMatrix[3].xy),size);
 P=vec3(A(ij.x,0),H(ij),-A(ij.y,1));
 // The distant DEM is much coarser than the central flight strip. Compute
 // gradients over a physical footprint instead of differentiating quantisation.
 float footprint=smoothstep(2500.,5200.,abs(P.z))*30.;
 int sx=int(clamp(footprint/max(.5,A(min(ij.x+1,size.x),0)-P.x),1.,58.));
 int sy=int(clamp(footprint/max(.5,A(min(ij.y+1,size.y),1)+P.z),1.,58.));
 int l=max(ij.x-sx,0),r=min(ij.x+sx,size.x),a=max(ij.y-sy,0),b=min(ij.y+sy,size.y);
 N=normalize(vec3((H(ivec2(l,ij.y))-H(ivec2(r,ij.y)))/(A(r,0)-A(l,0)),1.,
   (H(ivec2(ij.x,b))-H(ivec2(ij.x,a)))/(A(b,1)-A(a,1))));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`,sS=`
uniform sampler2D sky;
uniform float t;
const vec3 sun=normalize(vec3(.804,.445,-.45));
vec3 heaven(vec3 V){
 vec2 st=vec2(.423+atan(V.x,-V.z)*.159155,.993-asin(clamp(V.y,0.,1.))*.83);
 vec3 c=texture2D(sky,st).rgb;
 float k=max(dot(sun,V),0.);
 c=mix(c,vec3(.24,.54,.84)*(.56+.61*c),.53*(1.-c.r));
 c=mix(c,vec3(.98,.887,.76),.034+.38*exp(-max(V.y,0.)*10.));
 return c+vec3(1.,.784,.458)*(.12*pow(k,21.)+.21*pow(k,610.));
}
vec3 fog(vec3 c,vec3 pos){
 vec3 V=pos-cameraPosition;
 float d=length(V); V/=max(d,.001);
 float west=pow(max(dot(V,sun),0.),4.);
 float dens=.000071+.000084*exp(-max(pos.y-340.,0.)*.00144);
 float low=1.-exp(-d*dens);
 vec3 air=mix(vec3(.458,.625,.746),vec3(.934,.857,.76),west*.72+smoothstep(2800.,16600.,d)*.71);
 return mix(c,air,low)+vec3(.148,.088,.031)*west*(.065+.935*low);
}
`,cS=sS+`
varying vec3 P,N;
uniform sampler2D alps,light,stone,normals,lip,passMap,fieldMap,woods,outer,wall,rift,shade;
${tS}
uniform vec3 shadowPoint;uniform float highland,longRun;
float inside(vec2 uv){
 vec2 k=min(uv,1.-uv);
 return smoothstep(0.,.064,min(k.x,k.y));
}
void main(){
 vec3 v=P-cameraPosition;
 float d=length(v);
 vec3 n=normalize(N);
 vec2 p=vec2(P.x,-P.z);
 vec2 st=(p*vec2(-1.,1.)+vec2(3000.,2500.))/vec2(6000.,8000.);
 vec2 js=vec2(3200.-p.y,3100.-p.x)/vec2(7000.,6000.);
 vec2 uv=mix(st,js,highland);
 vec3 map=texture2D(alps,uv).rgb;
 vec3 vis=vec3(1.);float canyon=0.;
 float edge=inside(uv);
 vec2 across=vec2(6000.-p.x,p.y-3500.)/vec2(12000.,8000.);
 if(highland>.5){
  vec2 q=vec2(200.-p.y,244.-p.x)/vec2(310.,382.);
  map=mix(map,texture2D(lip,q).rgb,inside(q));
 }else{
  vis=texture2D(light,st).rgb;
  vec2 cell=(p+vec2(1250.,-400.))/vec2(1300.,2420.);
  if(longRun>.5)cell=(p+vec2(1100.,3500.))/vec2(1100.,6600.);
  vec3 baked=texture2D(shade,cell).rgb;
  canyon=baked.b*inside(cell);
  if(longRun>.5){
   canyon=baked.b*smoothstep(0.,.09,min(cell.x,1.-cell.x));
   edge=max(edge,canyon);
  }
  vis=mix(vis,vec3(baked.r,baked.g,1.),canyon);
  vec2 m=vec2(-p.x-245.,p.y-500.)/vec2(540.,1000.);
  vec2 a=vec2(1000.-p.x,p.y-3500.)/vec2(1000.,600.);
  map=mix(map,texture2D(passMap,m).rgb,inside(m));
  map=mix(map,texture2D(fieldMap,a).rgb,inside(a));
  vec2 band=vec2(m.x,m.y-1.);
  map=mix(map,texture2D(woods,band).rgb,inside(band));
 }
 float detail=texture2D(stone,P.xz*.00371).g;
 float rockiness=1.-smoothstep(.40,.889,n.y+detail*.114);
 float high=smoothstep(1620.,2230.,P.y+291.*detail);
 vec3 wild=mix(vec3(.115,.205,.163),vec3(.342,.34,.318),max(high,rockiness));
 wild=mix(wild,vec3(.8,.81,.83),smoothstep(2440.,2840.,P.y+detail*364.));
 wild*=.52+1.25*detail;
 if(highland>.5)across=vec2(13200.-p.y,7100.-p.x)/12000.;
 wild=mix(wild,texture2D(outer,across).rgb,inside(across));map=mix(wild,map,edge);
 vec3 weights=pow(abs(n),vec3(4.));weights/=dot(weights,vec3(1.));
 vec2 vert=vec2(p.x+p.y*.76,P.y+.08*P.x+.05*P.z);
 float coarse=texture2D(stone,vert*.036).g+.84*(texture2D(stone,vert*.004).g-.41);
 vec2 A=P.zy*.26,B=P.xz*.26,C=P.xy*.26;
 float fine=texture2D(stone,A).g*weights.x+texture2D(stone,B).g*weights.y+texture2D(stone,C).g*weights.z;
 float near=1.-smoothstep(11.,66.,d);
 float grit=texture2D(stone,1.25*P.xz).g;
 vec3 bump=texture2D(normals,B).rgb*2.-1.;
 vec3 dir=normalize(n+(.41*bump.xzy-vec3(0.,.41,0.))*weights.y*(1.-smoothstep(16.,190.,d)));
 float ledge=1.-smoothstep(1.3,7.2,distance(p,vec2(-71.25,84.75)));
  float grain=texture2D(stone,vec2(P.x+P.z*.37,P.y+P.z*.81)*.093).g;
 vec3 stoneColor=vec3(.525,.507,.466)*(.54+.94*coarse+1.27*(fine-.4)+.97*(grain-.41)+.73*near*(grit-.4));
 map*=1.+(grain-.41)*.77*(1.-smoothstep(30.,280.,d));
 float rock=max(rockiness*mix(.96,.36,smoothstep(550.,2600.,d)),ledge);
 map=mix(map,stoneColor,rock);
 float grass=1.-smoothstep(.92,1.11,map.r/(.01+map.g));
 map*=mix(vec3(1.),vec3(1.01,.943,.86),grass);
 map*=1.+(fine-.41)*.64+(grit-.4)*near*.81;
 vec2 face=vec2(P.z,-P.y+.107*P.z+.036*P.x)*.059;
 vec2 other=vec2(P.x,-P.y+.19*P.x)*.059;
 if(stoneQuality>1.5){
  vec2 warp=.069*(vec2(coarse,detail)-.41);
  face+=warp;other+=warp.yx;
 }
 vec3 split=texture2D(wall,face).rgb*weights.x+texture2D(wall,other).rgb*weights.z+texture2D(wall,P.xz*.077).rgb*weights.y;
 vec3 cracks=texture2D(rift,face).xyz*2.-1.;
 float shelf=rock*(1.-smoothstep(85.,540.,d));
 vec3 bed=vec3(.488,.468,.43)*(dot(split,vec3(.62,1.54,.98))+.67*(grain-.41)+.73*(fine-.41));
 map=mix(map,bed,shelf*.79);
 dir=normalize(dir+shelf*.65*vec3(.25*cracks.y,cracks.y,cracks.x));
 if(highland>.5){
  float frost=smoothstep(.35,.85,n.y+grain*.42-.14)*smoothstep(2490.,3310.,P.y);
  // Distinguish wind-scoured rock from snow on sheltered ledges.
  float mask=clamp((n.y-.43)*2.9+frost*.68+1.3*(grain-.41)+.7*(coarse-.41),0.,1.);
  float alpineSnow=smoothstep(2230.,2890.,P.y+143.*grain)*smoothstep(.16,.8,mask);
  vec3 sediment=mix(vec3(.235,.228,.216),vec3(.54,.55,.54),clamp(coarse+.27*(fine-.4),0.,1.));
  float plates=texture2D(stone,vec2(P.x+P.z*.72,P.y-.29*P.z+.205*P.x)*vec2(.015,.061)).g;
  sediment*=clamp(.38+1.36*plates+.84*(grain-.43),.26,1.48);
  map=mix(map,sediment,rockiness*.72*(1.-smoothstep(410.,2200.,d)));
  map=mix(map,vec3(.83,.899,.941)*(.75+.42*grain+.91*(plates-.41)),alpineSnow*.7);
  map*=clamp(.9+.32*detail+.62*(plates-.43),.59,1.53);
  map=max(map,vec3(.109,.127,.162)*(.68+grain));
 }
 if(canyon>.001){
  float shelfGrass=smoothstep(.45,.86,n.y+.46*(grain-.42)-.28*(high-.34));
  float seam=texture2D(stone,vec2(p.x+p.y*.46,P.y+.084*p.x+.17*p.y+1.1*coarse)*vec2(.012,.079)).r;
  float streak=texture2D(stone,vec2(p.x+.55*p.y,P.y)*vec2(.064,.005)).g;
  vec3 limestone=mix(vec3(.235,.254,.283),vec3(.735,.675,.574),smoothstep(.21,.71,.46*seam+.33*coarse+.21*streak));
  limestone*=.43+.63*dot(split,vec3(.68,1.52,1.))+.92*(fine-.41)+.68*(grain-.41);
  vec3 turf=mix(vec3(.083,.141,.093),vec3(.419,.461,.226),smoothstep(.21,.66,coarse));
  turf*=.47+1.34*grain;
  // Exposed scree interrupts the turf. Small changes in soil depth follow
  // fractures instead of painting a continuous green stripe on every slope.
  float soil=texture2D(stone,P.xz*.051+vec2(streak*.09)).g;
  float rubble=texture2D(stone,P.xz*.38).r;
  float roots=smoothstep(.23,.59,.38*soil+.38*coarse+.24*fine+.23*(streak-.41));
  float matCover=smoothstep(.34,.72,n.y+.65*(soil-.4)+.42*(rubble-.49))*min(1.,1.54*roots);
  vec3 shale=vec3(.495,.487,.443)*(.39+soil+.51*rubble+1.64*(fine-.405));
  turf=mix(vec3(.157,.191,.104),vec3(.50,.52,.262),smoothstep(.20,.64,soil));
  turf*=.58+1.19*grain+1.32*(rubble-.52);
  vec3 face=mix(limestone,shale,shelfGrass*.68);
  face=mix(face,turf,matCover*(1.-high));
  face=mix(face,face*vec3(.62,.68,.66),.52*smoothstep(.48,.77,streak+grain*.25));
  face=mix(face,vec3(.84,.89,.93)*(.63+.81*grain),smoothstep(1890.,2370.,P.y)*smoothstep(.4,.84,n.y+grain*.29));
  // Fractures run across multiple strata and catch the sun along their lips.
  vec2 slab=vec2(P.z*.79+P.x*.61,P.y+.125*P.z+.06*P.x);
  float band=texture2D(wall,slab*vec2(.012,.022)+vec2(.17,seam*.029)).g;
  float veins=smoothstep(.27,.48,band);
  float snow=smoothstep(1900.,2360.,P.y+130.*seam)*smoothstep(.245,.77,n.y+.41*(grain-.38)+.22*(veins-.41)+.32*(detail-.4));
  float ice=pow(max(dot(reflect(normalize(v),dir),sun),0.),19.);
  vec3 frost=mix(vec3(.31,.551,.66),vec3(.924,.956,.975),.28+.53*veins+.19*grain);
  face*=mix(1.,.69+.37*veins+.13*streak,1.-shelfGrass);
  // Let accumulation break up on distant steep faces instead of tracing
  // every regular step of the height grid.
  snow*=mix(1.,smoothstep(.24,.64,seam+.56*(streak-.4)),smoothstep(59.,220.,d));
  face=mix(face,frost+.32*ice,snow);
  if(longRun>.5){
   float warm=smoothstep(-1380.,-890.,p.y)*(1.-smoothstep(-75.,418.,p.y));
   float moss=smoothstep(-115.,453.,p.y)*(1.-smoothstep(1400.,1750.,p.y));
   face*=mix(vec3(1.),vec3(1.21,1.04,.85),warm);
   face=mix(face,vec3(.162,.269,.125)*(.63+.91*grain),moss*smoothstep(.35,.82,n.y+streak*.31)*.65);
   face*=mix(vec3(1.),vec3(.86,.923,1.02),smoothstep(1470.,1970.,p.y));
  }
  float seasoning=smoothstep(.28,.72,detail+.45*(seam-.4));
  face=mix(face,face*vec3(1.12,.956,.81),seasoning*(1.-shelfGrass)*.75);
  map=mix(map,face,canyon);
 }
 float lit=max(0.,dot(dir,sun))*mix(1.,vis.r,edge);
 vec3 ambient=vec3(.543,.657,.807);
 vec3 c=map*(ambient+vec3(1.18,.948,.675)*lit);
 c*=mix(1.,.39+.736*vis.g,edge);
 c+=vec3(.061,.04,.012)*lit;
 c+=canyon*map*vec3(.19,.192,.204)*(.35+.65*vis.g)*(1.-.71*lit);
 if(stoneQuality>.5||sunTexel>0.){
  float ao;
  vec3 surface=reliefNormal(P,n,weights,d,ao);
  surface=normalize(mix(surface,normalize(cross(dFdx(P),dFdy(P))),.18*canyon*rock));
  float sky=mix(1.,vis.g,edge);
  float snow=smoothstep(.54,.86,map.b)*smoothstep(1650.,2430.,P.y);
  float ribs=dot(surface-n,vec3(.69,.82,-.43));
  float variation=smoothstep(.23,.68,coarse+.59*(detail-.41));
  vec3 albedo=map*ao*(1.+.29*ribs);
  albedo*=mix(1.,.77+.48*variation,rock*smoothstep(.5,1.5,stoneQuality));
  albedo*=mix(vec3(1.),vec3(.87,.92,.97),canyon*grass*(1.-high));
  albedo*=stratify(P,surface,d,rock);
  vec3 physical=irradiance(albedo,n,surface,P,sky,mix(1.,vis.r,edge),snow);
  float amount=max((1.-smoothstep(96.,280.,d)),.85*canyon);
  c=mix(c,physical,amount);
  if(highland>.5){
   c*=.81+.26*max(dot(surface,skylight),0.)+.12*surface.y;
   float farSlope=smoothstep(2600.,4500.,d);
   c=mix(c,(map*vec3(.806,.88,.947)+.012)*(.84+.38*max(dot(n,skylight),0.)),farSlope*.51);
  }
 }
 if(highland>.5)c=c/(1.+max(c-.62,vec3(0.))*.64);
 // Shoreline follows the elevation raster, with animated capillary waves.
 float water=(1.-smoothstep(418.74,420.15,P.y))*smoothstep(2920.,3050.,p.y);
 if(water>0.){
  vec2 r=texture2D(normals,p*.025+vec2(.006*t,.002*t)).rg-.5;
  r+=texture2D(normals,p*.104-vec2(0.,.007*t)).rg-.5;
  vec3 R=reflect(normalize(v),normalize(vec3(.113*r.x,1.,.128*r.y)));
  vec3 lake=mix(vec3(.049,.265,.304),vec3(.16,.44,.47),detail);
  lake=mix(lake,heaven(R),.1+.61*pow(1.-abs(v.y/d),3.));
  lake+=vec3(.87,.716,.46)*pow(max(dot(R,sun),0.),230.)*.48;
  c=mix(c,lake,water);
 }
 vec2 z=P.xz-shadowPoint.xz;
 float f=length(z*vec2(.37,1.));
 c*=1.-(1.-smoothstep(1.6,3.6,f))*.33*smoothstep(35.,132.,shadowPoint.y);
 vec3 result=fog(c,P);
 float dust=(1.-exp(-d*.00051))*canyon;
 result=mix(result,mix(vec3(.426,.564,.73),vec3(.96,.798,.588),pow(max(dot(normalize(v),sun),0.),3.)),dust);
 if(longRun>.5){
  // Low bands of wind-blown mist, limited to preserve visibility near the pilot.
  vec2 airUv=(p+vec2(3.5,-1.3)*t)*.0022;
  float fogBand=texture2D(stone,airUv).g+.23*texture2D(stone,airUv*3.41).g;
  float veil=smoothstep(20.,220.,d)*exp(-abs(P.y-cameraPosition.y+38.)*.009);
  float glint=pow(max(dot(normalize(v),sun),0.),4.);
  result=mix(result,mix(vec3(.61,.739,.871),vec3(1.,.829,.617),glint),veil*(.008+.165*smoothstep(.34,.79,fogBand)));
 }
 if(highland>.5){
  float layer=exp(-abs(P.y-2140.)*.00186)*smoothstep(250.,3700.,d);
  float wisp=texture2D(stone,P.xz*.00044+vec2(t*.0012,0.)).g;
  result=mix(result,vec3(.71,.812,.899),.32*layer*(.50+.65*wisp));
 }
 gl_FragColor=vec4(result,1.);
}`;function lS(e,t,n,r=!1,i=!1){let a={longRun:{value:+!!i},highland:{value:+!!r},t:{value:0},shadowPoint:{value:new J}};for(let[e,t]of Object.entries(n))a[e]={value:t};let o=new yp({vertexShader:oS,fragmentShader:cS,uniforms:a});o.userData.mountain=`terrain`;let s=t.mount(e,o),c=new od(new lp(26e3,60,40),new yp({side:1,depthWrite:!1,uniforms:a,vertexShader:`varying vec3 D;void main(){D=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,fragmentShader:sS+`varying vec3 D;void main(){gl_FragColor=vec4(heaven(normalize(D)),1.);}`}));c.frustumCulled=!1,c.renderOrder=5,e.add(c);let l=(e,t,n)=>{a.t.value=t,a.shadowPoint.value.copy(e.position).addScaledVector(new J(-1.81,0,1.01),Math.max(1,e.position.y-424)+4),a.shadowPoint.value.y=n,s(e,a.stoneQuality.value)};return l.shadow=e=>s(e,1),l}function uS(e,t,n,r){let{at:i,exit:a,speed:o}=E9(r),s=t.floor,c=new yp({uniforms:{wall:{value:n.wall},grain:{value:n.stone},sky:{value:n.sky},t:{value:0}},vertexShader:`varying vec3 P,N;varying float depth,tint;
  void main(){
   P=(instanceMatrix*vec4(position,1.)).xyz;
   N=normalize(transpose(inverse(mat3(instanceMatrix)))*normal);
   depth=position.y;
   tint=fract(dot(instanceMatrix[3].xz,vec2(.42,.714)));
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,fragmentShader:sS+eS+`
  uniform sampler2D wall,grain;
  varying vec3 P,N;varying float depth,tint;
  void main(){
   vec3 n=normalize(N);
   vec2 uv=vec2(P.z*.78+P.x*.56,P.y-.15*P.z+.23*P.x);
   float m=texture2D(grain,uv*.18).g;
   float bed=texture2D(wall,uv*vec2(.057,-.084)).g;
   float grit=texture2D(grain,(P.xz+uv*.55)*.47).g;
   float sunlit=solar(P,n,.37);
   float snow=smoothstep(1850.,2330.,P.y)*smoothstep(.25,.73,n.y+m*.42);
   vec3 base=mix(vec3(.325,.339,.349),vec3(.491,.474,.433),tint);
   base=mix(base,vec3(.794,.836,.904),snow);
   base*=clamp(.38+bed*1.48+.75*(m-.41)+1.18*(grit-.40)+.25*depth,.22,1.32);
   vec3 c=base*(vec3(.54,.633,.755)*(.79+.33*n.y)+vec3(1.09,.89,.67)*sunlit*max(dot(n,skylight),0.));
   c=mix(c,vec3(.47,.592,.712),1.-exp(-.00072*distance(P,cameraPosition)));
   gl_FragColor=vec4(fog(c,P),1.);
  }`});c.userData.mountain=`stone`;let l=5718,u=()=>(l=l*16807%0x7fffffff)/0x7fffffff,d=new mf(1,0),f=d.attributes.position;for(let e=0;e<f.count;e++){let t=f.getX(e),n=f.getY(e),r=f.getZ(e),i=.89+.21*Math.sin(t*4.2+n*5.1+r*8.4);f.setXYZ(e,i*t+.22*n,Math.sign(n)*Math.abs(n)**.68*i+r*.13,i*r+t*.3)}d.computeVertexNormals();let p=new ac,m=[];for(let t=17;t<a;t+=4){let n=[];for(let e=0;e<235;e++){let e=t+u()*4,[r,a,c]=i(e),l=(u()>.5?1:-1)*(u()**1.37*120+4),d=r+l,f=s(d,a),m=c-f>15;if(!m&&Math.abs(l)<33)continue;let h=Math.hypot(s(d+1,a)-s(d-1,a),s(d,a+1)-s(d,a-1))*.5;if(h>1.28||!m&&h<.32)continue;let g=m?.18+u()**3*1.36:.48+u()**2*2.6,_=u()*.71+.27+.25*Math.sin(a*.031);for(let t=0;t<3;t++){let r=a+(u()-.5)*g*1.7,c=d+(u()-.5)*g,l=s(c,r),m=g*(1-t*.32),[h,,v]=i(e+(r-a)/o);Math.abs(c-h)<27+m*2&&v-l<11+m*2||Math.abs(l-f)>Math.max(m,.55)||(p.position.set(c,l-m*.52,-r),p.rotation.set(u()*.34-.11,_+u()*.3,.11+.21*u()),p.scale.set(m*(1.1+.5*u()),m*(.49+.53*u()),m*(.55+u())),p.updateMatrix(),n.push(p.matrix.clone()))}}if(!n.length)continue;let r=new vd(d,c,n.length);n.forEach((e,t)=>r.setMatrixAt(t,e)),e.add(r),m.push([t,r])}return(e,t)=>{for(let[n,r]of m)r.visible=t>0&&e>n-12&&e<n+9}}var dS=e=>document.getElementById(e),fS={scale:[`渲染比例`,`自动`,`75%`,`100%`,`125%`,`150%`,`200%`],detail:[`岩面细节`,`基础`,`增强`,`精细`],shadows:[`地形投影`,`烘焙`,`1K`,`2K`,`3K`],ao:[`环境遮蔽`,`关闭`,`标准`,`高`],air:[`体积光雾`,`关闭`,`标准`,`高`],blur:[`运动模糊`,`关闭`,`轻微`,`强`]},pS=[[`流畅`,`动态分辨率，保留基础光照。`,[0,0,0,0,0,0]],[`均衡`,`动态分辨率，开启岩面细节与近景投影。`,[0,1,1,0,0,0]],[`精致`,`精细岩面、柔化阴影与峡谷光雾。`,[3,2,2,1,1,0]],[`极致`,`高倍采样与精细光影，适合高性能设备。`,[5,2,3,2,2,0]]],mS=`cleft-render-v1`,hS=Object.keys(fS);function gS(e){let t=e?1:2,n=dS(`graphics`),r=dS(`quality`),i={fps:!1};function a(e){hS.forEach((t,n)=>i[t]=pS[e][2][n])}a(t);try{let e=JSON.parse(localStorage.getItem(mS));if(e&&hS.every(t=>Number.isInteger(e[t])&&e[t]>=0&&e[t]<fS[t].length-1)){for(let t of hS)i[t]=e[t];i.fps=e.fps===!0}}catch{}function o(e,t,n){for(let[r,i]of n.entries()){let n=document.createElement(`button`);n.dataset.option=t,n.dataset.index=r,n.textContent=i,e.append(n)}}o(dS(`presets`),`preset`,pS.map(e=>e[0]));for(let[e,[t,...n]]of Object.entries(fS)){let r=document.createElement(`div`);r.className=`gfxRow`,r.innerHTML=`<span>`+t+`</span><div role="group" aria-label="`+t+`" class="choices"></div>`,o(r.lastElementChild,e,n),dS(`tuning`).append(r)}function s(){let e=pS.findIndex(e=>e[2].every((e,t)=>i[hS[t]]===e));for(let t of n.querySelectorAll(`[data-option]`)){let n=t.dataset.option;t.setAttribute(`aria-pressed`,+t.dataset.index===(n===`preset`?e:i[n]))}dS(`presetHint`).textContent=e>=0?pS[e][1]:`自定义画质 · 已实时应用，关闭后保留。`,dS(`showFps`).checked=i.fps,dS(`meter`).hidden=!i.fps,r.title=`画质与光影 · `+(pS[e]?.[0]??`自定义`)}s();let c=0,l=0;return{options:i,connect:function({pause:e,apply:o}){r.disabled=!1,r.onclick=()=>{e(),r.setAttribute(`aria-expanded`,`true`),n.showModal(),o(!1)},n.onclose=()=>{r.setAttribute(`aria-expanded`,`false`),r.blur()},dS(`dismiss`).onclick=dS(`accept`).onclick=()=>n.close();function c(){s();try{localStorage.setItem(mS,JSON.stringify(i))}catch{}o(!0)}dS(`recommended`).onclick=()=>{a(t),i.fps=!1,c()},dS(`showFps`).onchange=e=>{i.fps=e.target.checked,c()},n.onclick=e=>{let t=e.target.closest(`[data-option]`);if(!t){let t=n.getBoundingClientRect();(e.clientX<t.left||e.clientX>t.right||e.clientY<t.top||e.clientY>t.bottom)&&n.close();return}let r=t.dataset.option,o=+t.dataset.index;r===`preset`?a(o):(i[r]=o,r===`air`&&o&&i.shadows===0&&(i.shadows=1),r===`shadows`&&!o&&(i.air=0)),c()}},meter:function(e){i.fps&&(l+=e,c++,l>.55&&(dS(`meter`).textContent=Math.round(c/l)+` FPS`,l=c=0))},panel:n}}var _S={short:[[25.8,`cave`,0,0,36],[32.6,`spire`,-9,0,17],[39.6,`bridge`,0,5.7,12],[48.6,`shelf`,0,-5.8,28],[55.9,`spire`,9,0,23],[61.9,`cave`,0,0,45]],long:[[25.5,`cave`,0,0,44],[31.2,`spire`,-9,0,22],[37.9,`bridge`,0,5.7,14],[45.7,`shelf`,0,-5.8,32],[51.9,`spire`,9,0,16],[58.4,`cave`,0,0,53],[65.6,`bridge`,0,-5.8,17],[71.4,`spire`,-9,0,23],[77,`shelf`,0,-5.8,25],[84,`cave`,0,0,38],[90.4,`spire`,9,0,19],[96.2,`bridge`,0,5.7,13],[103.4,`shelf`,0,-5.8,35],[109.4,`spire`,-9,0,24],[115,`cave`,0,0,49],[121.4,`bridge`,0,-5.8,16],[128.1,`spire`,9,0,19],[135.8,`shelf`,0,-5.8,30],[141.8,`spire`,9,0,25],[146.3,`bridge`,0,5.7,13],[153,`cave`,0,0,56]]},vS=[_S.short,_S.long].map(e=>e.map(([e,t,n,r,i])=>({t:e,kind:t,x:n,y:r,size:i}))),yS=e=>vS[+(e===3)];function bS(e,t){let n=Math.max(18,t-6.5);for(let t of yS(e))n>=t.t-2.65&&n<t.t+1.12&&(n=t.t-2.7);return n}function xS(e,t){for(let n of yS(e)){if(t<n.t-2.5)break;if(t<n.t+(n.kind===`cave`?n.size/76:.39))return n}return null}function SS(e,t){for(let n of yS(e)){let e=t-n.t;if(e<-2.25)break;if(!(e>2.15))return[n.x*v9((1.91-Math.abs(e))/1.57),n.y*v9((2.07-Math.abs(e))/1.54)]}return[0,0]}var CS={cave:[`穿山洞`,`对准洞口，控制高度，出洞前看准下一个弯。`],shelf:[`悬岩`,`看到悬岩时提前下压，从岩檐下方穿过。`],bridge:[`石桥`,`桥面上下都能走。提前拉起或下压，保持到越过桥身。`],spire:[`岩针`,`提前选择岩针的一侧绕过，留出翼尖的余量。`]};function wS(e){let t=new DataView(e),n=0;function r(){let r=new J(t.getFloat32(n,!0),t.getFloat32(n+4,!0),t.getFloat32(n+8,!0)),i=t.getUint32(n+12,!0),a=t.getUint32(n+16,!0);n+=20;let o=new Int16Array(e,n,3*i),s=new Float32Array(3*i);for(let e=0;e<o.length;e++)s[e]=o[e]/128;let c=new lu;return c.setAttribute(`position`,new xl(s,3)),c.setIndex(new xl(new Uint16Array(e,n+6*i,3*a),1)),c.computeVertexNormals(),n+=6*(i+a),{origin:r,geo:c,bvh:new p5(c)}}let i=vS.map(e=>e.map(e=>({...e,...r()})));if(n!==e.byteLength)throw Error(`岩体数据与路线不匹配`);let a=new J,o={point:new J};return{probe:function(e,t,n,r,s,c,l){let u=Math.cos(c),d=Math.sin(c);for(let t of i[+(e===3)]){let{origin:e,bvh:i}=t;if(Math.abs(r+e.z)>t.size*.5+23)continue;let c=9,f=0;for(let t of[0,-1,1]){a.set(n+t*1.04*u-e.x,s-l*t*.58-e.y,-r+t*1.04*d-e.z);let p=i.closestPointToPoint(a,o,0,c+.62);p&&p.distance-(t?.49:.61)<c&&(c=p.distance-(t?.49:.61),f=t||Math.sign(p.point.x-a.x))}if(c<9)return{gap:c,side:f,cause:t.kind}}return null},mount:function(e,t,n){for(let{geo:r,origin:a,kind:o,size:s}of i[+(n===3)]){let n=new yp({uniforms:{wall:{value:t.wall},stone:{value:t.stone},rift:{value:t.rift},normals:{value:t.normals},sky:{value:t.sky},t:{value:0},depth:{value:o===`cave`?s*.5:0}},vertexShader:`varying vec3 P,N,Q;
    void main(){
     P=(modelMatrix*vec4(position,1.)).xyz;N=normal;Q=position;
     gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,fragmentShader:sS+`
    varying vec3 P,N,Q;
    uniform sampler2D wall,stone,rift,normals;
    ${tS}
    uniform float depth;
    void main(){
     vec3 n=normalize(N);
     vec3 axes=pow(abs(n),vec3(4.));axes/=dot(axes,vec3(1.));
     float h=P.y+.118*P.z+.054*P.x;
     vec2 a=vec2(P.z,-h)*.062,b=vec2(P.x,-h)*.062,c=P.xz*.079;
     float rock=dot(vec3(texture2D(wall,a).g,texture2D(wall,c).g,texture2D(wall,b).g),axes);
     vec2 uv=vec2(P.z*.79+P.x*.61,h);
     float f=texture2D(stone,uv*.106).g;
     float wide=texture2D(stone,uv*.014).g;
     float beds=texture2D(stone,uv*vec2(.026,.118)+wide*.074).g;
     float flakes=texture2D(stone,uv*.74).g;
     vec3 cr=texture2D(rift,a*axes.x+b*(1.-axes.x)).rgb*2.-1.;
     vec3 dir=normalize(n+.42*vec3(cr.y,cr.x,cr.y));
     float cold=smoothstep(1880.,2300.,P.y+123.*wide);
     vec3 base=mix(vec3(.27,.279,.28),vec3(.692,.667,.594),smoothstep(.24,.72,.52*wide+.48*beds));
     base*=max(.25,.19+2.17*rock+1.1*(f-.42)+.6*(flakes-.42));
     base=mix(base,vec3(.819,.901,.967)*(.72+.62*f),cold*smoothstep(.14,.72,n.y+.36*wide-.06));
     base=mix(base,vec3(.251,.309,.147)*(.67+.8*wide),smoothstep(.64,.91,n.y)*(1.-smoothstep(1300.,1900.,P.y))*step(depth,0.));
     if(depth>0.)base=mix(base,base*vec3(.79,.86,.94),smoothstep(.0,9.,depth-abs(Q.z)));
     float tunnel=depth>0.?1.-smoothstep(depth*.32,depth+3.,abs(Q.z)):0.;
     float sunlit=max(dot(dir,sun),0.)*(1.-tunnel);
     float occlusion=mix(.42,1.,smoothstep(-1.,.39,n.y))*(1.-.56*tunnel);
     vec3 color=base*(vec3(.658,.749,.885)*occlusion+vec3(.89,.747,.58)*sunlit);
     if(stoneQuality>.5||sunTexel>0.){
      float cavity;
      vec3 surface=reliefNormal(P,n,axes,length(P-cameraPosition),cavity);
      float relief=dot(surface-n,vec3(.69,.82,-.43));
      vec3 albedo=base*cavity*(1.+.29*relief);
      albedo*=stratify(P,n,length(P-cameraPosition),1.);
      float sky=(.67+.24*max(n.y,0.))*(1.-.73*tunnel);
      color=irradiance(albedo,n,surface,P,sky,1.-tunnel,cold*smoothstep(.1,.7,n.y));
      color*=1.-.23*tunnel;
     }
     color+=vec3(.034,.052,.08)*tunnel;
     color=mix(fog(color,P),vec3(.53,.66,.78),1.-exp(-length(P-cameraPosition)*.00045));
     gl_FragColor=vec4(color,1.);
    }`});n.userData.mountain=`rock`;let i=new od(r,n);i.position.copy(a),e.add(i)}},sets:i}}function TS(e){let t=new lu,n=new Float32Array(7200),r=5219;for(let e=0;e<n.length;e++)n[e]=(r=r*16807%0x7fffffff)/0x7fffffff;t.setAttribute(`position`,new xl(n,3));let i={age:{value:0},pixels:{value:1}},a=new rf(t,new yp({transparent:!0,depthWrite:!1,uniforms:i,vertexShader:`uniform float age,pixels;
 varying float alpha;
 void main(){
  float t=age*(.78+.37*position.y);
  vec3 drift=vec3(t*3.2+.82*sin(t*1.8+position.z*38.),-t*.88,t*1.17);
  vec3 q=mod(position*64.+drift-cameraPosition+32.,64.)-32.;
  vec4 eye=viewMatrix*vec4(q+cameraPosition,1.);
  float d=length(q);
  alpha=(1.-smoothstep(20.,31.,d))*smoothstep(.65,3.,d)*(.12+.57*position.x)*smoothstep(1980.,2340.,cameraPosition.y);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((.019+.03*position.x)*pixels/max(d,.1),1.,5.);
 }`,fragmentShader:`varying float alpha;
 void main(){
  float edge=1.-smoothstep(.08,.5,length(gl_PointCoord-.5));
  gl_FragColor=vec4(.88,.944,1.,alpha*edge);
 }`}));return a.frustumCulled=!1,e.add(a),(e,t,n)=>{a.visible=t>1980,i.age.value=e,i.pixels.value=n}}var{sin:ES,cos:eC,abs:tC,hypot:nC,max:rC}=Math,iC=(e,t,n)=>v9((n-e)/(t-e));w9.start,w9.end;function aC(e,t){let n=new Map,r=new Int16Array(e);for(let e=0;e<r.length;e+=3){let i=r[e]/8,a=r[e+1]/4,o=r[e+2]/8;if(a>3400||i>500||i<-1030)continue;let s=(i>>5)*1e3+(a>>5);n.has(s)||n.set(s,[]),n.get(s).push({x:i,s:a,h:o,y:t(i,a),fir:a<3160&&e%7<5})}return(e,t,r)=>{let i=30,a=0;for(let o=-1;o<2;o++)for(let s=-1;s<2;s++){let c=n.get(((e>>5)+o)*1e3+(t>>5)+s);if(c)for(let n of c){let o=(r-n.y)/n.h;if(o>1.45||o<-.12)continue;let s=n.h*(n.fir?.236:.322)*(.18+.82*iC(0,.27,o))*iC(1,.57,o),c=nC(rC(0,nC(e-n.x,t-n.s)-s),rC(0,r-n.y-n.h*.94))-1.05;c<i&&(i=c,a=Math.sign(n.x-e))}}return{gap:i,sign:a}}}var oC=e=>e===2?7:13;function sC(e,t,n=!1){let r=0,i=0,a=0,o=0,s=null,c=!0,l=0,u=0,d=e>=2,f=e===3,{exit:p,start:m,end:h}=E9(e),g=null,_=0,v=0,y=0,b=0,x=0,S=1,C=1;return(w,T,E,D,O)=>{let k=!f&&w>=119,A=k?iC(146,143,w):1,j=k?iC(119,122,w):0;c&&!f&&d&&w>=118&&(s=84),c=!1,d&&E.deploy&&w>=m&&w<=h&&s===null&&(s=w);let M=d?s??1/0:84,N=Number.isFinite(M)?iC(M,M+5,w):0;l=y9(l,E.x,d?4.8:4.1,T),u=y9(u,E.y,5,T);let P=n&&e>0&&w>=18&&w<p;if(P?(x+=((E.y-b)*27-8.35*x)*T,b+=x*T,S=y9(S,1-.154*rC(0,b)-.095*v*v+.1*rC(0,-b),1.37,T),C=_9(S*(1-.231*b**2),.49,1),o+=(b*18.5-a*2.36-o*2.65-v*v*2.2)*T):o+=(u*17-a*2.45-o*2.75-tC(l)*1.35)*T,a=_9(a+o*T,-7,6),(w<18||w>=p)&&(a=o=0),e&&w>=18&&w<p){let n=iC(18,18.75,w)*iC(p,p-(f?1.2:2.6),w),r=t(w)[0],i=P?1.01+.35*(1-C):d?.7:.65;g===null&&(g=r,_=(t(w+.15)[0]-t(w-.15)[0])/.3);let o=(f?3.2:d?2.7:.91)*ES(1.4*w)+1.09*eC(2.01*w),s=f?.49:d?.56:.48,c;if(P){let e=34*C,t=8.7;y+=((E.x*.84-v)*e-t*y)*T,y=_9(y,-3.35,3.35),v=_9(v+y*T,-.96,.96);let n=(d?55:52)*C,r=.52+.19*(1-C);_=y9(_,n*v+o,1/r,T),c=r*_+n*(t*v+y)/e}else{let e=E.x*(d?43:35)+o;_=y9(_,e,1/s,T),v=y9(v,_9(.009*_+.014*(e-_),-.72,.72),3.1,T),c=s*_}g+=_*T;let m=_9((g+c-t(w+i)[0]-SS(e,w+i)[0])/(d?21:25),-1,1)*n;return{active:n,across:(g-r)*n,vertical:a*n,cue:m,wind:o,velocity:_*n,lean:l,pull:u,chute:N,incidence:b,authority:C,rollRate:y,dynamic:P,openAt:M,opened:!1,missed:!1,carve:!0,tilt:v}}let F=j*((d?2.38:1.76)+1.25*ES(.57*w)+1.44*ES(.92*w)),ee=F-j*_9(D,-.33,.33)*O*.21,te=j*l*6.8+ee-(d?.031:.078)*r;return i+=(te-i*1.37)*T,r=_9(r+i*T*A,-24,24),{active:j,across:j*r,vertical:f||s===null?0:(84-s)*1.65*iC(81.5,90,w)*iC(117,94,w),cue:j*_9((r+(i+.055*ee)*A)/21,-1,1),wind:F,force:ee,velocity:i*A,lean:l,pull:u,chute:N,openAt:M,opened:s!==null,missed:d&&w>h&&s===null}}}function cC(e,t,n,r,i,a,o){let s=1/0,c=0,l=eC(a),u=ES(a);for(let t of[-1,0,1]){let a=i-e(n+t*1.1*l,r-t*1.1*u)-.41-o*t*.52;a<s&&(s=a,c=t)}let d=t?.(n,r,i);return d&&d.gap<s?{gap:d.gap,side:d.sign,cause:`tree`}:{gap:s,side:c,cause:`rock`}}function lC(e,t){let n=new oc;e.add(n);let r=[1,2].map(e=>{let r=oC(e),i=[],a=[];function o(e,n,r){let o=512+Math.cos(e)*n,s=3739+Math.sin(e)*n;i.push(o,t(o,s)+.18,-s),a.push(...r)}function s(e,t,n,r,i,a){for(let s=0;s<i;s++){let c=n+(r-n)*s/i,l=n+(r-n)*(s+1)/i;for(let[n,r]of[[c,e],[l,e],[c,t],[c,t],[l,e],[l,t]])o(n,r,a)}}let c=[.97,.94,.81],l=[.98,.36,.052];for(let e=0;e<16;e++)s(r-1.15,r,e*Math.PI/8,(e+.96)*Math.PI/8,8,e%2?c:l);s(.01,1.23,0,Math.PI*2,40,l),s(1.24,1.7,0,Math.PI*2,40,c);let u=new lu;u.setAttribute(`position`,new wl(i,3)),u.setAttribute(`color`,new wl(a,3));let d=new od(u,new yp({side:2,vertexColors:!0,vertexShader:`varying vec3 c;void main(){c=color;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`}));return n.add(d),d});return(e,t)=>{n.visible=e>91&&t>0,r[0].visible=t===1,r[1].visible=t===2}}function uC(e,t,n){let r=27209,i=()=>(r=r*16807%0x7fffffff)/0x7fffffff,a=new mf(1,0),o=a.getAttribute(`position`);for(let e=0;e<o.count;e++){let t=o.getX(e),n=o.getY(e),r=o.getZ(e),i=.86+.15*Math.sin(t*12+n*7+r*17);o.setXYZ(e,t*i+r*.13,n*i,r*i)}a.computeVertexNormals();let s=new yp({uniforms:{wall:{value:n.wall},shade:{value:n.shade}},vertexShader:`varying vec3 P,N;varying float pale;
 void main(){
  vec4 center=instanceMatrix[3];
  P=(instanceMatrix*vec4(position,1.)).xyz;N=normalize(mat3(instanceMatrix)*normal);
  pale=fract(center.z*12.241+center.x*6.74);
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:`uniform sampler2D wall,shade;varying vec3 P,N;varying float pale;
 void main(){
  vec2 cell=vec2(P.x+1250.,-P.z-400.)/vec2(1300.,2420.);
  vec3 light=texture2D(shade,cell).rgb;
  float sun=max(0.,dot(normalize(N),normalize(vec3(.804,.445,-.45))));
  float f=texture2D(wall,(P.xz+P.y*vec2(.47,.81))*.45).g;
  vec3 c=vec3(.51,.49,.46)*(.77+.43*pale)*(.41+f*1.98)*(.58+.5*light.g);
  c*=vec3(.475,.572,.68)*(.81+.31*N.y)+sun*vec3(1.15,.88,.63)*light.r;
  gl_FragColor=vec4(c,1.);
 }`}),c=new ac,l=[];for(let n=285;n<680;n+=25){let r=new vd(a,s,550),o=0;for(let e=0;e<750&&o<550;e++){let[e,a,s]=h9[n+Math.floor(i()*25)],l=e+(i()-.5)*24,u=a+i()*4,d=t.floor(l,u);if(d>s-4||Math.abs(t.floor(l-.6,u)-t.floor(l+.6,u))>2.2)continue;let f=.063+.56*i()**4;c.position.set(l,d-f*.24,-u),c.rotation.set(i()*.78,i()*6.28,i()*.46),c.scale.set(f*(.9+.39*i()),f*(.52+i()*.44),f*(.78+i()*.52)),c.updateMatrix(),r.setMatrixAt(o++,c.matrix)}r.count=o,e.add(r),l.push([n*.1,r])}return e=>{for(let[t,n]of l)n.visible=e>t-5&&e<t+3.1}}function dC(e,t,n){let r=19057;function i(){return(r=r*16807%0x7fffffff)/0x7fffffff}let a=new mh,o=[];for(let e=0;e<5;e++){let e=(i()-.5)*.21,t=(i()-.5)*.21,n=.008+i()*.009;o.push(e-n,0,t,e+n,0,t+.01,e+i()*.105,.11+i()*.15,t-.046)}a.setAttribute(`position`,new wl(o,3));let s=[];for(let e=0;e<40060;e++){let e=i(),n=488+e*65,r=3731+i()*39-e*45;s.push(n,t.floor(n,r)-.059,-r,.41+i()*.9)}a.setAttribute(`root`,new ud(new Float32Array(s),4)),a.instanceCount=s.length/4;let c=new yp({side:2,uniforms:{fieldMap:{value:n.fieldMap},t:{value:0}},vertexShader:`attribute vec4 root;uniform sampler2D fieldMap;uniform float t;varying vec3 c;
 void main(){
  float v=length(cameraPosition-root.xyz);
  vec3 p=position*root.w;
  p.y*=1.-smoothstep(13.,29.,v);
  p.x+=p.y*.3*sin(t*3.+root.x+root.z*.75);
  c=texture2D(fieldMap,vec2(1000.-root.x,-root.z-3500.)/vec2(1000.,600.)).rgb;
  c*=vec3(1.06,.986,.801)*(.26+position.y*4.15+root.w*.16);
  gl_Position=projectionMatrix*viewMatrix*vec4(root.xyz+p,1.);
 }`,fragmentShader:`varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}`}),l=new od(a,c);return l.frustumCulled=!1,e.add(l),e=>{l.visible=e>111,c.uniforms.t.value=e}}var fC=new J;function pC(e,t,n,r,i,a){let o=2*Math.PI*i/4,s=Math.max(a-2*i,0),c=Math.PI/4;fC.copy(t),fC[r]=0,fC.normalize();let l=.5*o/(o+s),u=1-fC.angleTo(e)/c;return Math.sign(fC[n])===1?u*l:s/(o+s)+l+l*(1-u)}var mC=class e extends df{constructor(e=1,t=1,n=1,r=2,i=.1){let a=r*2+1;if(i=Math.min(e/2,t/2,n/2,i),super(1,1,1,a,a,a),this.type=`RoundedBoxGeometry`,this.parameters={width:e,height:t,depth:n,segments:r,radius:i},a===1)return;let o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;let s=new J,c=new J,l=new J(e,t,n).divideScalar(2).subScalar(i),u=this.attributes.position.array,d=this.attributes.normal.array,f=this.attributes.uv.array,p=u.length/6,m=new J,h=.5/a;for(let r=0,a=0;r<u.length;r+=3,a+=2)switch(s.fromArray(u,r),c.copy(s),c.x-=Math.sign(c.x)*h,c.y-=Math.sign(c.y)*h,c.z-=Math.sign(c.z)*h,c.normalize(),u[r+0]=l.x*Math.sign(s.x)+c.x*i,u[r+1]=l.y*Math.sign(s.y)+c.y*i,u[r+2]=l.z*Math.sign(s.z)+c.z*i,d[r+0]=c.x,d[r+1]=c.y,d[r+2]=c.z,Math.floor(r/p)){case 0:m.set(1,0,0),f[a+0]=pC(m,c,`z`,`y`,i,n),f[a+1]=1-pC(m,c,`y`,`z`,i,t);break;case 1:m.set(-1,0,0),f[a+0]=1-pC(m,c,`z`,`y`,i,n),f[a+1]=1-pC(m,c,`y`,`z`,i,t);break;case 2:m.set(0,1,0),f[a+0]=1-pC(m,c,`x`,`z`,i,e),f[a+1]=pC(m,c,`z`,`x`,i,n);break;case 3:m.set(0,-1,0),f[a+0]=1-pC(m,c,`x`,`z`,i,e),f[a+1]=1-pC(m,c,`z`,`x`,i,n);break;case 4:m.set(0,0,1),f[a+0]=1-pC(m,c,`x`,`y`,i,e),f[a+1]=1-pC(m,c,`y`,`x`,i,t);break;case 5:m.set(0,0,-1),f[a+0]=pC(m,c,`x`,`y`,i,e),f[a+1]=1-pC(m,c,`y`,`x`,i,t)}}static fromJSON(t){return new e(t.width,t.height,t.depth,t.segments,t.radius)}};function hC(e,t=!1){let n=e[0].index!==null,r=new Set(Object.keys(e[0].attributes)),i=new Set(Object.keys(e[0].morphAttributes)),a={},o={},s=e[0].morphTargetsRelative,c=new lu;c.morphTargetsRelative=s;let l=0;for(let u=0;u<e.length;++u){let d=e[u],f=0,p=0;if(n!==(d.index!==null))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them.`),null;for(let e in d.attributes){if(!r.has(e))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have compatible attributes; make sure "`+e+`" attribute exists among all geometries, or in none of them.`),null;a[e]===void 0&&(a[e]=[]),a[e].push(d.attributes[e]),f++}if(f!==r.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of attributes.`),null;if(s!==d.morphTargetsRelative)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. .morphTargetsRelative must be consistent throughout all geometries.`),null;for(let t in d.morphAttributes){if(!i.has(t))return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`.  .morphAttributes must be consistent throughout all geometries.`),null;if(d.morphAttributes[t].length!==e[0].morphAttributes[t].length)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. All geometries must have the same number of morph targets for the "`+t+`" morph attribute.`),null;o[t]===void 0&&(o[t]=[]),o[t].push(d.morphAttributes[t]),p++}if(p!==i.size)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. Make sure all geometries have the same number of morph attributes.`),null;if(t){let e;if(n)e=d.index.count;else if(d.attributes.position!==void 0)e=d.attributes.position.count;else return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index `+u+`. The geometry must have either an index or a position attribute`),null;c.addGroup(l,e,u),l+=e}}if(n){let t=0,n=[];for(let r=0;r<e.length;++r){let i=e[r].index;for(let e=0;e<i.count;++e)n.push(i.getX(e)+t);t+=e[r].attributes.position.count}c.setIndex(n)}for(let e in a){let t=gC(a[e]);if(!t)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` attribute.`),null;c.setAttribute(e,t)}for(let e in o){let t=o[e][0].length;if(t!==0){c.morphAttributes=c.morphAttributes||{},c.morphAttributes[e]=[];for(let n=0;n<t;++n){let t=[];for(let r=0;r<o[e].length;++r)t.push(o[e][r][n]);let r=gC(t);if(!r)return console.error(`THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the `+e+` morphAttribute.`),null;c.morphAttributes[e].push(r)}}}return c}function gC(e){let t,n,r,i=-1,a=0;for(let o=0;o<e.length;++o){let s=e[o];if(t===void 0&&(t=s.array.constructor),t!==s.array.constructor)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes.`),null;if(n===void 0&&(n=s.itemSize),n!==s.itemSize)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes.`),null;if(r===void 0&&(r=s.normalized),r!==s.normalized)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes.`),null;if(i===-1&&(i=s.gpuType),i!==s.gpuType)return console.error(`THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes.`),null;a+=s.count*n}let o=new t(a),s=new xl(o,n,r),c=0;for(let t=0;t<e.length;++t){let r=e[t];if(r.isInterleavedBufferAttribute){let e=c/n;for(let t=0,i=r.count;t<i;t++)for(let i=0;i<n;i++){let n=r.getComponent(t,i);s.setComponent(t+e,i,n)}}else o.set(r.array,c);c+=r.count*n}return i!==void 0&&(s.gpuType=i),s}function _C(){let e=new oc,t=new oc,n=new oc;e.add(t,n);let r=1448741,i=3620681,a=0xff500a,o=0xf7f8ed,s=new Map;function c(e,n,r=[0,0,0],i=[0,0,0],a=t){let o=n+(a===t?0:16777216);s.has(o)||s.set(o,{geos:[],color:n,root:a}),e.index&&(e=e.toNonIndexed()),e.applyMatrix4(new X().makeRotationFromEuler(new hs(...i))),e.translate(...r),s.get(o).geos.push(e)}function l(e,t,n,r){c(new lp(1,24,18).scale(...t),n,e,r)}function u(e,n,r,i,a,o=t){let s=new J(...e),l=new J(...n),u=l.clone().sub(s),d=new ff(i,r,u.length(),20,3);d.applyQuaternion(new uo().setFromUnitVectors(new J(0,1,0),u.normalize())),c(d,a,s.lerp(l,.5).toArray(),void 0,o)}function d(e,t,n,r){c(new up(new wf(e.map(e=>new J(...e))),20,t,6,!1),n,void 0,void 0,r)}function f(e,t){let n=new cp(1,1,t*6,20);for(let r=0;r<n.attributes.position.count;r++){let i=n.attributes.uv.getX(r),a=n.attributes.uv.getY(r),o=e(i,a);o[1]+=.014*Math.abs(Math.sin(t*i*Math.PI))*Math.sin(Math.PI*a),n.attributes.position.setXYZ(r,...o)}n.computeVertexNormals(),c(n,a);for(let t of[0,1])d(Array.from({length:20},(n,r)=>e(r/19,t)),.009,r)}f((e,t)=>[(e-.5)*(.21+t*.53),-.035+.05*Math.sin(t*3.14),.03+t*.84],11),l([0,0,-.208],[.225,.144,.433],a),l([0,.12,-.7],[.146,.152,.173],r),l([0,.12,-.745],[.148,.122,.15],2638168),l([0,.175,-.69],[.147,.13,.154],2041652),c(new mC(.321,.156,.54,5,.058),r,[0,.151,-.21]),c(new mC(.273,.066,.38,4,.03),i,[0,.213,-.195]),c(new mC(.26,.04,.155,4,.018),r,[0,.242,-.293]);for(let e of[-1,1]){let t=(t,n,r)=>[e*t,n,r];f((e,n)=>t(.135+.78*e-.025*n,-.055*e+.02+.073*Math.sin(n*3.14),-.478+e*.345+n*(.88*(1-e**.52)+.075)),14),u(t(.123,0,-.453),t(.55,-.014,-.303),.126,.087,a),l(t(.212,.005,-.435),[.143,.124,.12],a),u(t(.546,-.014,-.305),t(.925,-.041,-.132),.089,.059,a),u(t(.825,-.034,-.18),t(.95,-.043,-.12),.07,.063,r),u(t(.765,-.03,-.204),t(.802,-.031,-.19),.076,.075,o),l(t(.985,-.062,-.095),[.094,.048,.066],r,[0,-e*.61,-e*.36]);for(let n=0;n<4;n++)l(t(1.02-.012*n,-.098,-.122+.026*n),[.049,.022,.018],i,[0,-e*.52,-e*.64]);u(t(.08,0,.027),t(.228,-.018,.506),.123,.092,a),l(t(.131,0,.131),[.118,.116,.21],a,[0,e*.3,0]),u(t(.228,-.018,.495),t(.357,.025,.91),.095,.069,a),u(t(.247,-.012,.55),t(.275,-.002,.64),.096,.09,r),u(t(.308,.012,.75),t(.32,.016,.79),.083,.079,o),l(t(.356,.056,.923),[.079,.14,.093],r,[-.355,e*.31,0]),l(t(.364,.069,.965),[.071,.132,.055],i,[-.355,e*.31,0]);for(let n=-2;n<=2;n++)c(new mC(.096,.017,.013,1,.004),r,t(.365,.065+n*.036,1.015-n*.013),[-.355,e*.31,0]);d([t(.13,.1,.18),t(.172,.112,-.04),t(.174,.136,-.38),t(.126,.115,-.51)],.023,r),d([t(.1,.215,-.415),t(.09,.25,-.18),t(.12,.202,.013)],.009,r),d([t(.202,.098,-.38),t(.58,.047,-.2),t(.885,.001,-.1)],.018,r),d([t(.123,.103,.137),t(.214,.083,.47),t(.345,.091,.883)],.015,r),d([t(.048,.267,-.301),t(0,.267,-.333)],.009,o),l(t(.142,.143,-.716),[.012,.044,.045],i);for(let e=0;e<5;e++)u(t(.205,.2,0),t(.3+e*.74,5.4-e*e*.07,.2),.006,.005,o,n)}for(let e=-9;e<=9;e++)c(new lp(1,16,12).scale(.27,.32,1.09),Math.abs(e)==7?r:a,[e*.38,5.53-e*e*.014,0],[0,0,-.073*e],n);for(let{geos:e,color:t,root:n}of s.values()){let i=hC(e);n.add(new od(i,new xp({color:t,side:2,roughness:t===r?.5:.78})))}return{group:e,body:t,canopy:n}}var{sin:vC,cos:yC,atan2:bC,hypot:xC,max:SC,min:CC}=Math,wC=(e,t,n)=>v9((n-e)/(t-e)),TC=(e,t)=>Math.exp(-((e/t)**2)),EC=(e,t,n)=>e+(t-e)*n,{finish:ew,at:tw,angles:nw}=w9;function rw(e,t,n=0,r,i=!1,a=null){let o=n===3,{at:s,angles:c,exit:l,finish:u,speed:d}=E9(n),f=sC(n,s,i),p=0,m=0,h=null,g=0,_=0,v=0,y=0,b=0,x=0;return(i,S,C,w,T)=>{let E=SC(i,0),[D,O,k]=s(E),A=E<16,j=A?e:t,[M,N,P]=s(E+.15),F=A&&E>15.7?51:CC(71,xC(D-M,O-N,k-P)/.15),ee=wC(1.2,6,E)*(o?wC(l+5,l,E):wC(145,137,E)),te=wC(.68,-.3,i),ne=T?.32:1,re=_9(E+.36,1,A?15.5:o?u-1:144),[ie,I]=c(re,.91),L=(c(CC(A?15.7:o?u:146,re+.85),.81)[0]-c(SC(A?0:16,re-.85),.81)[0])/1.7;v=y9(v,te*w.x,5,C),y=y9(y,te*w.y,5,C),g=y9(g,w.x*ee,2.1,C),_=y9(_,w.y*ee,2.5,C);let ae=wC(18,21,E)*wC(l+6,l-1,E),oe=o?wC(l+5,l,E):wC(142,124,E);b=y9(b,g,.91,C),x=y9(x,_,1.21,C);let R=f(E,C,w,L,F),{chute:se}=R,ce=n?1-R.active:yS(n).reduce((e,t)=>CC(e,wC(.8,2.5,Math.abs(E-t.t))),1),[le,ue]=n?[0,0]:SS(n,E),de=b*oe*EC(10,1.04,ae)*ce+(n?R.across:0),fe=x*oe*EC(6,1.02,ae)*ce+(n?R.vertical:0),pe=D+le+de*(R.carve?1:yC(ie)),me=O-(R.carve?0:de*vC(ie)),he=wC(17.5,19.4,E)*wC(l,l-(o?1.2:2.6),E),ge=R.carve?EC(ie,bC(R.velocity,d),R.active):ie;R.carve&&(F=EC(F,xC(d,R.velocity,(k-P)/.15),R.active));let _e=k+ue+fe+(!o&&n&&E>130?wC(130,141,E)*(j(pe,me)-j(D,O)):0),ve=_e-j(pe,me),ye=_9(EC(L*1.32+g*.32+(n&&!R.carve?R.velocity*.021:0),R.carve?R.tilt+(R.dynamic?0:.24*g):L*1.04+g*.18,he)*ee,-.81,.81),z=E>18&&E<(o?l+1:83)?cC(j,r,pe,me,_e,ge,ye):{gap:100},be=a&&E>18&&E<l?a(n,E,pe,me,_e,ge,ye):null;be&&be.gap<z.gap&&(z=be);let xe=n&&z.gap<=0?z.cause:R.missed?`late`:!o&&n&&E>=146&&Math.abs(de)>oC(n)?`outside`:null,Se=vC(S*1.83),B=vC(S*11)*.52+yC(S*19)*.32+.21*vC(S*31),Ce=SC(1-wC(5,40,ve),he*(.45+.61*Math.abs(ye)))*ee*(1-se),V=ne*(.0015+.0025*Ce+.0021*F/61),H=vC(se*Math.PI),we=_9(I*EC(.8,.78,ae),-1.07,.08)+.047-.177*se;o||(we+=.25*wC(143,148,E)),we-=.17*TC(E-3.4,1.72),we+=.31*H-.082*TC(E-(R.openAt+5),1.1)-(o?0:.09*TC(E-145.4,.57));let Te=wC(-1.45,-.62,i)*wC(.67,-.54,i),Ee=-.346-.029*yC(S*.54)-.67*Te+.79*y,et=.155*wC(.34,0,i)*wC(-.65,-.17,i),tt=s(E+1.32),nt=bC(tt[0]+SS(n,E+1.32)[0]-pe,tt[1]-me),rt=R.carve?EC(ge,nt,R.dynamic?.39:.48)+(R.dynamic?R.tilt:g)*.055:EC(ie,nt,.42)+.082*g;h=y9(h??rt,rt,T?4.4:6.1,C);let it=EC(EC(ie+L*.29+.15*g+(n?R.velocity*.009:0),h,he),.422+v*1.17+.068*vC(S*.31),wC(2.7,-.3,i)),at=(o?0:.29*TC(E-105,7.6))-.11*TC(E-11,3.4),ot=-ye*(.57*ne)+V*B+.011*vC(1.62*S)*ne;function st(e){let t=110;for(let n of[4,8,13,20,34,55]){let r=_e-j(pe+e*n*yC(ge),me-e*n*vC(ge));t=CC(t,xC(n,SC(0,r)))}return t}let ct=CC(st(-1),be&&be.side<=0?be.gap:110),lt=CC(st(1),be&&be.side>=0?be.gap:110),ut=ee*(1-se)*SC(1-wC(1,8,z.gap),1-wC(4,o?21:14,CC(ct,lt)));return m=y9(m,ut,8,C),p=y9(p,(_9((lt-ct)/18,-1,1)*m+.11*R.wind)*ne,5,C),{hit:xe,impactSide:z.side,gap:z.gap,warn:m,cue:R.cue,vertical:fe,authority:R.authority??1,drift:R.across,velocity:R.velocity,wind:R.wind,openAt:R.openAt,deployed:R.opened,level:n,time:E,t:i+3.15,open:se>.6,y:ve,chute:se,bank:ye,speed:F,stress:Ce,rush:F/62,left:ct,right:lt,near:ve,pos:[pe+.033*Se*te,_e+.012*Se-.23*Te-(o?0:.28*TC(E-145.6,.28)),-me-.124*Te+.13*te],yaw:-it-at+.014*p,roll:ot+.026*p,pitch:_9(EC(we,Ee,wC(1.4,-.21,i))+V*B+.006*Se+et+(R.dynamic?R.incidence*.183:_*.16),-1.43,.43),fov:65+ne*((o?he*(3+2*Math.abs(ye)):0)+9*wC(5,60,F)+2*Ce-5*H-3*Te+2*m)}}}var{sin:iw,cos:aw}=Math;function ow(e,t,n=0){let{at:r,angles:i,exit:a,finish:o}=E9(n),s=n===3,c=t===1?-1:1,l=3.1+t*1.06,u=wC(l,l+4.4,e),d=1-wC(20,28,e)*wC(a+6,a-2,e),f=s?wC(a+.55,a+5,e):wC(72+t,83+t,e),p=Math.min(e<16?15.88:s?o:87,e+.234+.21*t+wC(17,21,e)*wC(a-2,a-6,e)*(.33+.37*t)+.055*iw(e*.54+t*2)+.29*f),[m,h,g]=r(p),[_,v]=i(p,.35),y=i(Math.min(e<16?15.9:s?o:88,p+.54),.6)[0]-i(Math.max(e<16?0:16,p-.54),.6)[0],[b,x]=SS(n,p),S=yS(n).reduce((e,t)=>Math.max(e,wC(1.86,.65,Math.abs(p-t.t))),0),C=(1-.74*S)*c*((t===2?.34:1.27)+.49*iw(e*.51+t)+d*(t===2?.55:3.5)+38*(1-u)+f*(t===2?148:86)),w=.91+iw(e*.48+t)*.69+d*(1.32-t)+f*31+10*(1-u);return{pos:[m+b+C*aw(_),g+w*(1-.99*S)+x,-h+C*iw(_)],az:_+c*(f*.64-.25*(1-u)),pitch:v,roll:-Math.max(-.85,Math.min(.85,y*1.29))+.12*iw(e*.69+t)+c*(.51*(1-u)-.74*f),visible:e>l&&f<1}}function sw(e){let t=[0xff4a0b,0xecc348,0x9ae6ff].map(t=>{let{group:n,canopy:r,body:i}=_C();return r.visible=!1,i.traverse(e=>{e.material?.color.getHex()===0xff500a&&e.material.color.setHex(t)}),e.add(n),{group:n,body:i}});return(e,n)=>t.forEach(({group:t,body:r},i)=>{let a=ow(e,i,n);t.visible=a.visible,t.position.set(...a.pos),t.rotation.set(a.pitch,-a.az,0,`YXZ`),r.rotation.z=a.roll,r.rotation.x=.041*iw(e*1.94+i)+.054})}var cw=JSON.parse(`[[560.0,349.0,2282.35],[560.24,349.338,2282.443],[560.483,349.678,2282.517],[560.731,350.025,2282.552],[560.986,350.382,2282.529],[561.25,350.75,2282.43],[561.525,351.133,2282.238],[561.811,351.531,2281.949],[562.103,351.942,2281.563],[562.4,352.365,2281.08],[562.7,352.8,2280.5],[563.001,353.246,2279.822],[563.304,353.703,2279.043],[563.61,354.175,2278.164],[563.922,354.661,2277.18],[564.241,355.165,2276.091],[564.569,355.688,2274.895],[564.907,356.231,2273.59],[565.257,356.796,2272.174],[565.621,357.385,2270.644],[566.0,358.0,2269.0],[566.397,358.642,2267.24],[566.812,359.313,2265.369],[567.248,360.016,2263.391],[567.705,360.752,2261.311],[568.186,361.525,2259.136],[568.692,362.335,2256.87],[569.225,363.186,2254.518],[569.786,364.078,2252.086],[570.378,365.016,2249.578],[571.0,366.0,2247.0],[571.655,367.033,2244.356],[572.343,368.118,2241.642],[573.064,369.257,2238.856],[573.817,370.454,2235.994],[574.602,371.711,2233.051],[575.419,373.031,2230.024],[576.267,374.418,2226.91],[577.147,375.872,2223.703],[578.058,377.399,2220.401],[579.0,379.0,2217.0],[579.972,380.678,2213.497],[580.975,382.431,2209.895],[582.007,384.259,2206.197],[583.068,386.159,2202.409],[584.156,388.13,2198.534],[585.273,390.171,2194.576],[586.416,392.28,2190.54],[587.585,394.456,2186.429],[588.78,396.696,2182.248],[590.0,399.0,2178.0],[591.244,401.366,2173.69],[592.512,403.792,2169.322],[593.804,406.279,2164.901],[595.119,408.826,2160.432],[596.457,411.431,2155.918],[597.817,414.094,2151.364],[599.199,416.814,2146.776],[600.603,419.59,2142.157],[602.028,422.421,2137.512],[603.474,425.308,2132.846],[604.941,428.248,2128.162],[606.427,431.241,2123.466],[607.934,434.286,2118.763],[609.46,437.383,2114.056],[611.004,440.53,2109.35],[612.568,443.728,2104.651],[614.15,446.974,2099.961],[615.749,450.269,2095.287],[617.366,453.611,2090.631],[619.0,457.0,2086.0],[620.651,460.435,2081.396],[622.316,463.914,2076.82],[623.995,467.437,2072.27],[625.686,471.003,2067.746],[627.387,474.611,2063.246],[629.096,478.259,2058.77],[630.813,481.947,2054.316],[632.534,485.673,2049.883],[634.259,489.437,2045.471],[635.986,493.237,2041.078],[637.713,497.072,2036.704],[639.439,500.941,2032.347],[641.162,504.844,2028.007],[642.88,508.778,2023.682],[644.592,512.744,2019.371],[646.296,516.739,2015.074],[647.991,520.764,2010.79],[649.674,524.816,2006.516],[651.344,528.895,2002.253],[653.0,533.0,1998.0],[654.64,537.13,1993.755],[656.262,541.284,1989.52],[657.866,545.462,1985.294],[659.45,549.665,1981.079],[661.014,553.892,1976.876],[662.556,558.143,1972.686],[664.074,562.418,1968.509],[665.569,566.716,1964.346],[667.038,571.038,1960.198],[668.481,575.383,1956.065],[669.895,579.752,1951.95],[671.282,584.144,1947.852],[672.638,588.559,1943.772],[673.963,592.997,1939.711],[675.256,597.457,1935.67],[676.515,601.94,1931.649],[677.74,606.446,1927.651],[678.93,610.974,1923.674],[680.082,615.524,1919.721],[681.197,620.096,1915.792],[682.272,624.69,1911.887],[683.307,629.306,1908.009],[684.301,633.943,1904.156],[685.252,638.602,1900.331],[686.159,643.282,1896.534],[687.022,647.984,1892.766],[687.838,652.707,1889.028],[688.608,657.45,1885.32],[689.328,662.215,1881.644],[690.0,667.0,1878.0],[690.621,671.806,1874.388],[691.191,676.63,1870.808],[691.711,681.473,1867.257],[692.179,686.332,1863.732],[692.596,691.206,1860.233],[692.962,696.094,1856.756],[693.277,700.994,1853.301],[693.54,705.905,1849.864],[693.751,710.826,1846.445],[693.91,715.756,1843.04],[694.018,720.692,1839.649],[694.073,725.634,1836.268],[694.076,730.58,1832.896],[694.027,735.529,1829.531],[693.925,740.48,1826.172],[693.77,745.431,1822.815],[693.563,750.38,1819.459],[693.303,755.327,1816.102],[692.989,760.27,1812.741],[692.623,765.208,1809.376],[692.203,770.14,1806.004],[691.729,775.063,1802.622],[691.202,779.977,1799.229],[690.621,784.88,1795.824],[689.987,789.772,1792.403],[689.298,794.65,1788.964],[688.555,799.513,1785.507],[687.758,804.36,1782.029],[686.906,809.189,1778.527],[686.0,814.0,1775.0],[685.039,818.791,1771.447],[684.023,823.562,1767.868],[682.953,828.315,1764.266],[681.827,833.049,1760.642],[680.646,837.766,1756.998],[679.411,842.466,1753.337],[678.12,847.15,1749.66],[676.773,851.819,1745.969],[675.372,856.473,1742.265],[673.915,861.112,1738.552],[672.402,865.739,1734.829],[670.834,870.352,1731.101],[669.21,874.954,1727.367],[667.53,879.544,1723.631],[665.794,884.124,1719.894],[664.003,888.693,1716.158],[662.155,893.254,1712.424],[660.252,897.805,1708.695],[658.292,902.349,1704.973],[656.275,906.886,1701.26],[654.203,911.415,1697.556],[652.074,915.939,1693.865],[649.888,920.458,1690.188],[647.646,924.972,1686.527],[645.347,929.483,1682.883],[642.992,933.99,1679.26],[640.579,938.494,1675.658],[638.11,942.997,1672.079],[635.584,947.499,1668.526],[633.0,952.0,1665.0],[630.36,956.501,1661.503],[627.668,961.003,1658.035],[624.927,965.505,1654.597],[622.144,970.008,1651.189],[619.322,974.512,1647.81],[616.467,979.018,1644.463],[613.582,983.524,1641.146],[610.673,988.033,1637.86],[607.745,992.543,1634.606],[604.801,997.054,1631.383],[601.847,1001.568,1628.192],[598.888,1006.085,1625.034],[595.927,1010.604,1621.907],[592.97,1015.125,1618.814],[590.022,1019.65,1615.753],[587.087,1024.178,1612.726],[584.17,1028.709,1609.733],[581.275,1033.243,1606.773],[578.407,1037.781,1603.847],[575.572,1042.323,1600.956],[572.773,1046.869,1598.1],[570.015,1051.42,1595.278],[567.303,1055.975,1592.492],[564.642,1060.534,1589.741],[562.036,1065.099,1587.027],[559.49,1069.668,1584.348],[557.009,1074.243,1581.706],[554.597,1078.823,1579.1],[552.259,1083.408,1576.531],[550.0,1088.0,1574.0],[547.824,1092.597,1571.506],[545.729,1097.2,1569.049],[543.717,1101.808,1566.627],[541.784,1106.42,1564.241],[539.93,1111.036,1561.889],[538.154,1115.655,1559.571],[536.455,1120.277,1557.286],[534.831,1124.9,1555.033],[533.283,1129.525,1552.811],[531.807,1134.152,1550.619],[530.404,1138.778,1548.458],[529.072,1143.404,1546.325],[527.81,1148.03,1544.22],[526.617,1152.654,1542.143],[525.492,1157.276,1540.093],[524.434,1161.896,1538.068],[523.441,1166.513,1536.068],[522.513,1171.126,1534.093],[521.648,1175.735,1532.141],[520.845,1180.34,1530.212],[520.104,1184.939,1528.305],[519.422,1189.532,1526.419],[518.8,1194.119,1524.553],[518.236,1198.699,1522.708],[517.728,1203.271,1520.88],[517.275,1207.835,1519.071],[516.878,1212.391,1517.28],[516.533,1216.937,1515.504],[516.241,1221.474,1513.745],[516.0,1226.0,1512.0],[515.809,1230.516,1510.27],[515.668,1235.021,1508.554],[515.577,1239.518,1506.854],[515.534,1244.006,1505.17],[515.541,1248.487,1503.503],[515.597,1252.963,1501.852],[515.701,1257.432,1500.22],[515.854,1261.898,1498.606],[516.055,1266.361,1497.011],[516.304,1270.821,1495.436],[516.601,1275.279,1493.881],[516.945,1279.738,1492.347],[517.337,1284.197,1490.834],[517.775,1288.657,1489.344],[518.26,1293.119,1487.876],[518.792,1297.586,1486.431],[519.37,1302.056,1485.011],[519.995,1306.532,1483.615],[520.665,1311.014,1482.244],[521.381,1315.503,1480.899],[522.142,1320.0,1479.58],[522.949,1324.507,1478.288],[523.8,1329.023,1477.024],[524.696,1333.55,1475.789],[525.637,1338.09,1474.581],[526.622,1342.642,1473.404],[527.651,1347.208,1472.256],[528.724,1351.79,1471.139],[529.84,1356.386,1470.054],[531.0,1361.0,1469.0],[532.202,1365.631,1467.978],[533.444,1370.279,1466.985],[534.72,1374.944,1466.018],[536.028,1379.624,1465.073],[537.363,1384.32,1464.146],[538.722,1389.031,1463.235],[540.1,1393.756,1462.336],[541.493,1398.494,1461.445],[542.897,1403.246,1460.559],[544.309,1408.01,1459.675],[545.725,1412.786,1458.788],[547.139,1417.573,1457.896],[548.55,1422.37,1456.996],[549.952,1427.178,1456.083],[551.341,1431.996,1455.154],[552.715,1436.822,1454.207],[554.068,1441.657,1453.236],[555.396,1446.499,1452.24],[556.697,1451.348,1451.214],[557.965,1456.205,1450.156],[559.197,1461.067,1449.06],[560.388,1465.934,1447.926],[561.536,1470.807,1446.747],[562.635,1475.683,1445.522],[563.683,1480.564,1444.247],[564.674,1485.447,1442.919],[565.605,1490.333,1441.533],[566.473,1495.221,1440.087],[567.272,1500.11,1438.577],[568.0,1505.0,1437.0],[568.652,1509.89,1435.353],[569.23,1514.78,1433.638],[569.732,1519.668,1431.857],[570.16,1524.555,1430.014],[570.515,1529.44,1428.111],[570.796,1534.321,1426.151],[571.004,1539.199,1424.136],[571.141,1544.073,1422.069],[571.206,1548.943,1419.954],[571.2,1553.806,1417.792],[571.123,1558.664,1415.586],[570.977,1563.515,1413.34],[570.761,1568.359,1411.055],[570.477,1573.195,1408.735],[570.124,1578.023,1406.381],[569.703,1582.841,1403.998],[569.215,1587.65,1401.588],[568.66,1592.449,1399.153],[568.04,1597.236,1396.696],[567.353,1602.012,1394.22],[566.602,1606.776,1391.727],[565.786,1611.527,1389.221],[564.906,1616.264,1386.703],[563.962,1620.988,1384.178],[562.956,1625.697,1381.646],[561.888,1630.391,1379.112],[560.757,1635.068,1376.577],[559.565,1639.729,1374.045],[558.313,1644.374,1371.519],[557.0,1649.0,1369.0],[555.628,1653.608,1366.491],[554.197,1658.198,1363.991],[552.709,1662.768,1361.498],[551.164,1667.319,1359.01],[549.565,1671.851,1356.525],[547.911,1676.363,1354.042],[546.205,1680.856,1351.558],[544.447,1685.327,1349.072],[542.638,1689.779,1346.581],[540.78,1694.209,1344.085],[538.874,1698.618,1341.58],[536.92,1703.006,1339.065],[534.921,1707.372,1336.539],[532.877,1711.716,1334.0],[530.789,1716.038,1331.445],[528.658,1720.337,1328.872],[526.486,1724.613,1326.281],[524.274,1728.866,1323.668],[522.023,1733.096,1321.033],[519.734,1737.302,1318.373],[517.407,1741.485,1315.686],[515.045,1745.643,1312.971],[512.649,1749.776,1310.225],[510.219,1753.885,1307.447],[507.756,1757.968,1304.635],[505.263,1762.026,1301.788],[502.739,1766.059,1298.902],[500.187,1770.066,1295.977],[497.607,1774.046,1293.01],[495.0,1778.0,1290.0],[492.368,1781.927,1286.945],[489.711,1785.829,1283.846],[487.03,1789.707,1280.703],[484.327,1793.562,1277.519],[481.602,1797.396,1274.292],[478.856,1801.209,1271.026],[476.09,1805.003,1267.72],[473.304,1808.779,1264.375],[470.501,1812.539,1260.993],[467.68,1816.284,1257.574],[464.842,1820.015,1254.12],[461.989,1823.733,1250.63],[459.121,1827.441,1247.108],[456.24,1831.138,1243.552],[453.346,1834.827,1239.965],[450.439,1838.508,1236.347],[447.522,1842.183,1232.699],[444.595,1845.854,1229.022],[441.658,1849.521,1225.318],[438.713,1853.186,1221.586],[435.76,1856.85,1217.829],[432.801,1860.514,1214.046],[429.836,1864.18,1210.239],[426.867,1867.85,1206.41],[423.893,1871.523,1202.558],[420.917,1875.202,1198.685],[417.939,1878.888,1194.791],[414.959,1882.582,1190.879],[411.979,1886.286,1186.948],[409.0,1890.0,1183.0],[406.023,1893.726,1179.036],[403.049,1897.465,1175.056],[400.083,1901.217,1171.064],[397.126,1904.982,1167.06],[394.181,1908.761,1163.046],[391.25,1912.554,1159.023],[388.336,1916.362,1154.994],[385.442,1920.185,1150.959],[382.571,1924.023,1146.92],[379.724,1927.878,1142.879],[376.905,1931.749,1138.837],[374.115,1935.636,1134.797],[371.359,1939.541,1130.758],[368.637,1943.464,1126.724],[365.954,1947.405,1122.695],[363.31,1951.365,1118.673],[360.71,1955.344,1114.661],[358.156,1959.342,1110.658],[355.649,1963.36,1106.667],[353.194,1967.399,1102.69],[350.791,1971.458,1098.728],[348.445,1975.538,1094.782],[346.157,1979.641,1090.854],[343.931,1983.765,1086.946],[341.768,1987.912,1083.06],[339.671,1992.082,1079.196],[337.644,1996.275,1075.356],[335.687,2000.492,1071.543],[333.805,2004.734,1067.757],[332.0,2009.0,1064.0],[330.273,2013.291,1060.273],[328.625,2017.607,1056.576],[327.053,2021.948,1052.908],[325.558,2026.312,1049.266],[324.137,2030.7,1045.651],[322.79,2035.111,1042.061],[321.516,2039.545,1038.495],[320.313,2044.001,1034.952],[319.181,2048.479,1031.431],[318.118,2052.979,1027.93],[317.124,2057.5,1024.449],[316.196,2062.041,1020.986],[315.335,2066.603,1017.541],[314.538,2071.185,1014.111],[313.805,2075.787,1010.697],[313.135,2080.407,1007.297],[312.527,2085.047,1003.91],[311.979,2089.704,1000.535],[311.491,2094.38,997.17],[311.061,2099.073,993.814],[310.688,2103.783,990.468],[310.371,2108.511,987.128],[310.109,2113.254,983.795],[309.901,2118.013,980.466],[309.746,2122.788,977.142],[309.642,2127.578,973.821],[309.589,2132.383,970.501],[309.585,2137.202,967.182],[309.63,2142.034,963.863],[309.722,2146.881,960.542],[309.861,2151.74,957.218],[310.044,2156.613,953.89],[310.271,2161.497,950.558],[310.541,2166.394,947.22],[310.853,2171.302,943.874],[311.206,2176.221,940.52],[311.598,2181.15,937.157],[312.028,2186.091,933.783],[312.496,2191.041,930.398],[313.0,2196.0,927.0],[313.539,2200.969,923.589],[314.114,2205.946,920.164],[314.723,2210.931,916.727],[315.367,2215.924,913.279],[316.047,2220.924,909.819],[316.761,2225.93,906.35],[317.51,2230.942,902.871],[318.294,2235.96,899.384],[319.112,2240.983,895.889],[319.965,2246.011,892.387],[320.853,2251.043,888.878],[321.776,2256.078,885.364],[322.733,2261.116,881.845],[323.724,2266.156,878.321],[324.75,2271.199,874.795],[325.811,2276.243,871.265],[326.905,2281.288,867.734],[328.034,2286.334,864.202],[329.198,2291.379,860.669],[330.395,2296.424,857.136],[331.627,2301.468,853.605],[332.893,2306.51,850.075],[334.193,2311.55,846.548],[335.527,2316.588,843.024],[336.895,2321.623,839.505],[338.297,2326.654,835.99],[339.732,2331.68,832.48],[341.202,2336.703,828.977],[342.705,2341.72,825.481],[344.243,2346.731,821.993],[345.813,2351.737,818.513],[347.418,2356.736,815.042],[349.056,2361.727,811.582],[350.728,2366.711,808.132],[352.433,2371.687,804.693],[354.172,2376.654,801.267],[355.944,2381.612,797.854],[357.749,2386.56,794.454],[359.588,2391.499,791.069],[361.46,2396.426,787.699],[363.365,2401.342,784.345],[365.304,2406.247,781.008],[367.275,2411.139,777.688],[369.28,2416.018,774.387],[371.318,2420.885,771.104],[373.388,2425.737,767.841],[375.492,2430.576,764.598],[377.628,2435.399,761.377],[379.798,2440.207,758.177],[382.0,2445.0,755.0],[384.235,2449.776,751.846],[386.502,2454.536,748.717],[388.802,2459.279,745.611],[391.134,2464.006,742.531],[393.499,2468.715,739.476],[395.894,2473.407,736.447],[398.322,2478.082,733.445],[400.781,2482.739,730.47],[403.271,2487.378,727.522],[405.793,2492.0,724.603],[408.345,2496.603,721.712],[410.928,2501.188,718.851],[413.541,2505.754,716.019],[416.185,2510.302,713.217],[418.859,2514.831,710.447],[421.563,2519.341,707.707],[424.297,2523.831,705.0],[427.06,2528.302,702.325],[429.853,2532.754,699.683],[432.675,2537.186,697.074],[435.526,2541.597,694.499],[438.406,2545.989,691.959],[441.314,2550.36,689.454],[444.251,2554.71,686.984],[447.217,2559.04,684.551],[450.21,2563.349,682.154],[453.231,2567.637,679.794],[456.281,2571.903,677.472],[459.357,2576.148,675.188],[462.461,2580.372,672.944],[465.592,2584.573,670.738],[468.75,2588.752,668.572],[471.935,2592.91,666.446],[475.147,2597.044,664.362],[478.385,2601.157,662.319],[481.649,2605.246,660.317],[484.939,2609.312,658.358],[488.256,2613.355,656.443],[491.597,2617.375,654.57],[494.965,2621.372,652.742],[498.357,2625.344,650.958],[501.775,2629.293,649.22],[505.218,2633.218,647.527],[508.685,2637.118,645.88],[512.178,2640.994,644.28],[515.694,2644.845,642.728],[519.235,2648.672,641.223],[522.799,2652.473,639.766],[526.388,2656.249,638.358],[530.0,2660.0,637.0],[533.636,2663.725,635.691],[537.294,2667.425,634.431],[540.976,2671.101,633.219],[544.68,2674.751,632.054],[548.407,2678.378,630.935],[552.156,2681.98,629.86],[555.927,2685.559,628.829],[559.719,2689.115,627.841],[563.533,2692.648,626.894],[567.368,2696.158,625.988],[571.223,2699.646,625.122],[575.099,2703.113,624.294],[578.996,2706.557,623.504],[582.912,2709.981,622.751],[586.848,2713.384,622.033],[590.804,2716.766,621.349],[594.779,2720.128,620.699],[598.773,2723.471,620.082],[602.785,2726.794,619.496],[606.816,2730.098,618.94],[610.865,2733.383,618.414],[614.932,2736.649,617.916],[619.017,2739.898,617.445],[623.119,2743.128,617.001],[627.238,2746.342,616.581],[631.374,2749.538,616.186],[635.527,2752.717,615.815],[639.696,2755.88,615.465],[643.88,2759.027,615.137],[648.081,2762.158,614.829],[652.297,2765.274,614.54],[656.529,2768.375,614.269],[660.775,2771.461,614.015],[665.036,2774.532,613.777],[669.312,2777.59,613.554],[673.602,2780.634,613.345],[677.905,2783.664,613.149],[682.223,2786.682,612.965],[686.553,2789.687,612.792],[690.897,2792.679,612.628],[695.254,2795.66,612.474],[699.623,2798.629,612.327],[704.005,2801.586,612.187],[708.399,2804.533,612.053],[712.804,2807.468,611.924],[717.221,2810.394,611.798],[721.65,2813.31,611.675],[726.089,2816.216,611.554],[730.539,2819.112,611.434],[735.0,2822.0,611.312],[739.471,2824.879,611.19],[743.951,2827.75,611.065],[748.441,2830.613,610.938],[752.939,2833.468,610.807],[757.446,2836.316,610.671],[761.96,2839.157,610.53],[766.481,2841.991,610.383],[771.008,2844.819,610.23],[775.541,2847.64,610.068],[780.08,2850.456,609.899],[784.624,2853.267,609.721],[789.172,2856.072,609.533],[793.724,2858.872,609.334],[798.28,2861.668,609.124],[802.838,2864.46,608.902],[807.398,2867.248,608.667],[811.96,2870.033,608.418],[816.523,2872.814,608.155],[821.087,2875.592,607.878],[825.651,2878.368,607.584],[830.215,2881.141,607.273],[834.778,2883.913,606.946],[839.339,2886.683,606.6],[843.898,2889.451,606.235],[848.455,2892.218,605.85],[853.009,2894.985,605.445],[857.559,2897.752,605.019],[862.105,2900.518,604.571],[866.646,2903.284,604.101],[871.183,2906.052,603.606],[875.713,2908.82,603.088],[880.237,2911.589,602.545],[884.755,2914.359,601.975],[889.265,2917.132,601.38],[893.767,2919.907,600.757],[898.261,2922.684,600.106],[902.746,2925.464,599.426],[907.222,2928.247,598.717],[911.687,2931.033,597.977],[916.142,2933.823,597.207],[920.586,2936.618,596.404],[925.019,2939.416,595.569],[929.44,2942.22,594.701],[933.847,2945.028,593.799],[938.242,2947.841,592.861],[942.623,2950.661,591.888],[946.99,2953.486,590.879],[951.342,2956.317,589.832],[955.679,2959.155,588.748],[960.0,2962.0,587.625],[964.304,2964.852,586.463],[968.59,2967.711,585.267],[972.855,2970.576,584.039],[977.097,2973.448,582.786],[981.314,2976.326,581.511],[985.503,2979.209,580.218],[989.662,2982.098,578.912],[993.789,2984.992,577.598],[997.882,2987.89,576.279],[1001.939,2990.793,574.96],[1005.956,2993.701,573.646],[1009.933,2996.612,572.341],[1013.866,2999.526,571.049],[1017.754,3002.444,569.775],[1021.594,3005.364,568.524],[1025.385,3008.287,567.298],[1029.122,3011.213,566.104],[1032.806,3014.14,564.945],[1036.432,3017.07,563.825],[1040.0,3020.0,562.75],[1043.506,3022.931,561.722],[1046.95,3025.861,560.742],[1050.328,3028.788,559.808],[1053.64,3031.71,558.919],[1056.883,3034.624,558.074],[1060.055,3037.529,557.271],[1063.155,3040.422,556.51],[1066.18,3043.301,555.79],[1069.129,3046.164,555.108],[1072.0,3049.009,554.465],[1074.791,3051.834,553.859],[1077.5,3054.637,553.289],[1080.126,3057.415,552.753],[1082.665,3060.167,552.251],[1085.117,3062.89,551.781],[1087.48,3065.582,551.342],[1089.752,3068.241,550.933],[1091.93,3070.865,550.553],[1094.014,3073.452,550.201],[1096.0,3076.0,549.875],[1097.889,3078.507,549.574],[1099.682,3080.974,549.297],[1101.385,3083.402,549.042],[1102.999,3085.792,548.805],[1104.53,3088.146,548.586],[1105.981,3090.465,548.382],[1107.356,3092.751,548.191],[1108.659,3095.004,548.012],[1109.892,3097.227,547.842],[1111.061,3099.42,547.679],[1112.168,3101.584,547.521],[1113.218,3103.721,547.366],[1114.214,3105.833,547.213],[1115.161,3107.919,547.058],[1116.061,3109.983,546.901],[1116.918,3112.025,546.739],[1117.737,3114.046,546.569],[1118.522,3116.048,546.391],[1119.274,3118.033,546.202],[1120.0,3120.0,546.0],[1120.701,3121.952,545.783],[1121.379,3123.889,545.552],[1122.034,3125.812,545.307],[1122.665,3127.721,545.048],[1123.274,3129.617,544.776],[1123.861,3131.501,544.492],[1124.425,3133.372,544.196],[1124.967,3135.232,543.888],[1125.487,3137.081,543.569],[1125.986,3138.92,543.24],[1126.463,3140.748,542.901],[1126.919,3142.568,542.552],[1127.354,3144.379,542.195],[1127.768,3146.181,541.829],[1128.162,3147.976,541.455],[1128.535,3149.764,541.073],[1128.889,3151.546,540.685],[1129.223,3153.321,540.29],[1129.537,3155.092,539.889],[1129.831,3156.857,539.483],[1130.107,3158.618,539.072],[1130.363,3160.375,538.657],[1130.601,3162.129,538.237],[1130.82,3163.881,537.814],[1131.022,3165.63,537.389],[1131.205,3167.378,536.961],[1131.37,3169.125,536.531],[1131.518,3170.872,536.099],[1131.648,3172.618,535.667],[1131.761,3174.366,535.235],[1131.857,3176.115,534.802],[1131.937,3177.865,534.37],[1132.0,3179.618,533.94],[1132.047,3181.373,533.511],[1132.078,3183.133,533.084],[1132.093,3184.896,532.66],[1132.092,3186.664,532.239],[1132.077,3188.437,531.822],[1132.046,3190.215,531.408],[1132.0,3192.0,531.0],[1131.939,3193.791,530.597],[1131.864,3195.59,530.198],[1131.774,3197.394,529.805],[1131.67,3199.204,529.417],[1131.55,3201.021,529.033],[1131.415,3202.843,528.654],[1131.266,3204.67,528.28],[1131.101,3206.502,527.91],[1130.922,3208.34,527.544],[1130.727,3210.182,527.183],[1130.517,3212.028,526.825],[1130.292,3213.879,526.472],[1130.052,3215.733,526.123],[1129.796,3217.592,525.778],[1129.526,3219.454,525.436],[1129.239,3221.319,525.098],[1128.938,3223.187,524.763],[1128.62,3225.058,524.432],[1128.288,3226.932,524.104],[1127.939,3228.807,523.779],[1127.575,3230.685,523.458],[1127.196,3232.565,523.139],[1126.8,3234.447,522.823],[1126.389,3236.329,522.51],[1125.962,3238.213,522.2],[1125.519,3240.098,521.892],[1125.06,3241.984,521.587],[1124.586,3243.87,521.284],[1124.095,3245.756,520.983],[1123.588,3247.642,520.684],[1123.065,3249.528,520.388],[1122.526,3251.414,520.093],[1121.97,3253.298,519.8],[1121.399,3255.182,519.509],[1120.811,3257.065,519.22],[1120.206,3258.946,518.932],[1119.586,3260.825,518.645],[1118.948,3262.703,518.36],[1118.295,3264.578,518.076],[1117.624,3266.451,517.793],[1116.937,3268.322,517.511],[1116.234,3270.19,517.23],[1115.514,3272.054,516.95],[1114.777,3273.915,516.67],[1114.023,3275.773,516.391],[1113.252,3277.627,516.112],[1112.465,3279.477,515.834],[1111.66,3281.322,515.556],[1110.839,3283.164,515.278],[1110.0,3285.0,515.0],[1109.144,3286.832,514.722],[1108.272,3288.658,514.444],[1107.382,3290.479,514.166],[1106.476,3292.296,513.888],[1105.554,3294.107,513.61],[1104.614,3295.912,513.331],[1103.659,3297.712,513.053],[1102.687,3299.507,512.774],[1101.7,3301.296,512.496],[1100.696,3303.08,512.217],[1099.677,3304.858,511.939],[1098.642,3306.63,511.66],[1097.591,3308.397,511.381],[1096.525,3310.157,511.102],[1095.444,3311.912,510.823],[1094.348,3313.66,510.544],[1093.236,3315.403,510.265],[1092.11,3317.139,509.986],[1090.969,3318.869,509.706],[1089.814,3320.592,509.427],[1088.643,3322.31,509.147],[1087.459,3324.02,508.868],[1086.26,3325.725,508.588],[1085.048,3327.422,508.308],[1083.821,3329.113,508.028],[1082.58,3330.797,507.748],[1081.326,3332.474,507.468],[1080.059,3334.145,507.188],[1078.777,3335.808,506.908],[1077.483,3337.465,506.628],[1076.175,3339.114,506.347],[1074.854,3340.756,506.067],[1073.521,3342.391,505.786],[1072.174,3344.018,505.505],[1070.815,3345.638,505.225],[1069.444,3347.251,504.944],[1068.06,3348.856,504.663],[1066.663,3350.453,504.382],[1065.255,3352.043,504.1],[1063.835,3353.625,503.819],[1062.403,3355.199,503.538],[1060.959,3356.765,503.256],[1059.503,3358.323,502.974],[1058.036,3359.873,502.693],[1056.558,3361.415,502.411],[1055.068,3362.949,502.129],[1053.567,3364.474,501.847],[1052.056,3365.991,501.565],[1050.533,3367.5,501.282],[1049.0,3369.0,501.0],[1047.456,3370.492,500.718],[1045.902,3371.975,500.435],[1044.338,3373.449,500.152],[1042.764,3374.916,499.869],[1041.18,3376.373,499.587],[1039.586,3377.823,499.304],[1037.983,3379.264,499.021],[1036.371,3380.697,498.738],[1034.75,3382.121,498.455],[1033.12,3383.538,498.172],[1031.482,3384.946,497.889],[1029.835,3386.347,497.606],[1028.18,3387.739,497.323],[1026.517,3389.123,497.041],[1024.846,3390.499,496.758],[1023.168,3391.868,496.475],[1021.482,3393.228,496.193],[1019.789,3394.581,495.91],[1018.089,3395.926,495.628],[1016.383,3397.263,495.346],[1014.669,3398.593,495.063],[1012.95,3399.914,494.781],[1011.224,3401.229,494.5],[1009.492,3402.535,494.218],[1007.754,3403.834,493.937],[1006.011,3405.126,493.655],[1004.262,3406.41,493.375],[1002.508,3407.687,493.094],[1000.749,3408.957,492.813],[998.985,3410.219,492.533],[997.216,3411.474,492.253],[995.443,3412.722,491.973],[993.666,3413.963,491.694],[991.885,3415.196,491.415],[990.1,3416.423,491.136],[988.312,3417.642,490.857],[986.519,3418.854,490.579],[984.724,3420.06,490.301],[982.926,3421.258,490.024],[981.125,3422.45,489.747],[979.321,3423.635,489.47],[977.515,3424.813,489.194],[975.706,3425.985,488.918],[973.895,3427.149,488.643],[972.083,3428.307,488.368],[970.269,3429.459,488.093],[968.453,3430.604,487.819],[966.637,3431.742,487.546],[964.819,3432.874,487.273],[963.0,3434.0,487.0],[961.181,3435.119,486.728],[959.36,3436.232,486.456],[957.539,3437.339,486.185],[955.718,3438.441,485.915],[953.895,3439.536,485.645],[952.071,3440.626,485.375],[950.247,3441.711,485.106],[948.421,3442.791,484.838],[946.594,3443.866,484.57],[944.766,3444.936,484.302],[942.937,3446.002,484.035],[941.106,3447.063,483.769],[939.274,3448.12,483.503],[937.441,3449.173,483.238],[935.606,3450.223,482.973],[933.77,3451.269,482.708],[931.932,3452.311,482.444],[930.092,3453.35,482.181],[928.251,3454.386,481.918],[926.408,3455.419,481.655],[924.563,3456.45,481.393],[922.716,3457.478,481.132],[920.867,3458.504,480.87],[919.016,3459.527,480.61],[917.163,3460.549,480.35],[915.308,3461.569,480.09],[913.451,3462.587,479.831],[911.592,3463.604,479.572],[909.73,3464.62,479.314],[907.866,3465.635,479.057],[905.999,3466.649,478.799],[904.13,3467.662,478.543],[902.259,3468.675,478.286],[900.385,3469.687,478.03],[898.508,3470.7,477.775],[896.629,3471.712,477.52],[894.747,3472.725,477.266],[892.862,3473.738,477.012],[890.974,3474.752,476.758],[889.083,3475.767,476.505],[887.189,3476.782,476.253],[885.292,3477.799,476.001],[883.392,3478.818,475.749],[881.489,3479.838,475.498],[879.583,3480.859,475.247],[877.673,3481.883,474.997],[875.76,3482.908,474.747],[873.843,3483.936,474.497],[871.923,3484.967,474.249],[870.0,3486.0,474.0],[868.073,3487.036,473.752],[866.143,3488.075,473.504],[864.209,3489.117,473.257],[862.272,3490.161,473.01],[860.333,3491.209,472.764],[858.391,3492.26,472.518],[856.446,3493.314,472.272],[854.499,3494.371,472.027],[852.55,3495.431,471.783],[850.599,3496.494,471.538],[848.646,3497.56,471.294],[846.691,3498.63,471.051],[844.735,3499.703,470.807],[842.778,3500.779,470.564],[840.82,3501.859,470.322],[838.861,3502.941,470.08],[836.901,3504.028,469.838],[834.941,3505.117,469.596],[832.98,3506.211,469.355],[831.019,3507.307,469.114],[829.058,3508.408,468.874],[827.097,3509.511,468.633],[825.137,3510.619,468.393],[823.177,3511.73,468.153],[821.218,3512.844,467.914],[819.26,3513.963,467.675],[817.303,3515.085,467.436],[815.347,3516.211,467.197],[813.392,3517.34,466.959],[811.44,3518.474,466.721],[809.489,3519.611,466.483],[807.54,3520.752,466.245],[805.593,3521.898,466.008],[803.648,3523.047,465.771],[801.706,3524.2,465.534],[799.767,3525.357,465.297],[797.83,3526.518,465.06],[795.897,3527.684,464.824],[793.967,3528.853,464.588],[792.04,3530.027,464.352],[790.117,3531.205,464.116],[788.198,3532.387,463.88],[786.282,3533.573,463.645],[784.371,3534.764,463.409],[782.464,3535.959,463.174],[780.561,3537.158,462.939],[778.664,3538.362,462.704],[776.771,3539.57,462.469],[774.883,3540.783,462.235],[773.0,3542.0,462.0],[771.123,3543.222,461.766],[769.25,3544.448,461.531],[767.383,3545.679,461.297],[765.521,3546.915,461.062],[763.663,3548.155,460.828],[761.81,3549.401,460.594],[759.961,3550.651,460.36],[758.116,3551.906,460.125],[756.276,3553.167,459.891],[754.439,3554.432,459.657],[752.605,3555.703,459.422],[750.775,3556.979,459.188],[748.949,3558.26,458.953],[747.125,3559.547,458.718],[745.304,3560.839,458.483],[743.486,3562.136,458.248],[741.67,3563.44,458.012],[739.857,3564.748,457.777],[738.046,3566.063,457.541],[736.237,3567.383,457.304],[734.43,3568.709,457.068],[732.624,3570.042,456.831],[730.82,3571.38,456.594],[729.017,3572.724,456.357],[727.215,3574.074,456.119],[725.414,3575.43,455.881],[723.614,3576.793,455.642],[721.814,3578.161,455.403],[720.015,3579.537,455.164],[718.216,3580.918,454.924],[716.417,3582.306,454.684],[714.618,3583.701,454.443],[712.818,3585.102,454.201],[711.018,3586.51,453.959],[709.217,3587.925,453.717],[707.416,3589.347,453.474],[705.613,3590.775,453.23],[703.809,3592.21,452.986],[702.003,3593.653,452.741],[700.197,3595.102,452.496],[698.388,3596.559,452.249],[696.577,3598.023,452.002],[694.764,3599.494,451.755],[692.949,3600.972,451.507],[691.132,3602.458,451.257],[689.311,3603.951,451.008],[687.488,3605.452,450.757],[685.662,3606.96,450.505],[683.833,3608.476,450.253],[682.0,3610.0,450.0],[680.164,3611.531,449.746],[678.324,3613.07,449.491],[676.481,3614.616,449.236],[674.635,3616.169,448.979],[672.785,3617.728,448.722],[670.933,3619.292,448.464],[669.077,3620.862,448.206],[667.219,3622.437,447.947],[665.358,3624.017,447.687],[663.495,3625.601,447.427],[661.628,3627.189,447.166],[659.76,3628.78,446.905],[657.889,3630.375,446.644],[656.016,3631.972,446.382],[654.141,3633.572,446.119],[652.264,3635.174,445.857],[650.385,3636.777,445.594],[648.504,3638.381,445.331],[646.621,3639.986,445.067],[644.737,3641.591,444.804],[642.852,3643.197,444.54],[640.965,3644.802,444.277],[639.077,3646.406,444.013],[637.187,3648.009,443.749],[635.297,3649.611,443.485],[633.406,3651.21,443.221],[631.514,3652.807,442.958],[629.621,3654.402,442.694],[627.727,3655.993,442.431],[625.833,3657.581,442.167],[623.938,3659.165,441.904],[622.044,3660.745,441.642],[620.149,3662.32,441.379],[618.253,3663.89,441.117],[616.358,3665.454,440.855],[614.463,3667.013,440.594],[612.568,3668.565,440.333],[610.674,3670.111,440.073],[608.779,3671.649,439.813],[606.886,3673.181,439.554],[604.993,3674.704,439.295],[603.1,3676.219,439.037],[601.209,3677.726,438.78],[599.318,3679.224,438.523],[597.429,3680.712,438.267],[595.54,3682.191,438.012],[593.653,3683.659,437.758],[591.767,3685.117,437.504],[589.883,3686.564,437.252],[588.0,3688.0,437.0],[586.119,3689.424,436.749],[584.241,3690.836,436.5],[582.366,3692.235,436.251],[580.496,3693.621,436.003],[578.632,3694.994,435.757],[576.775,3696.353,435.512],[574.925,3697.697,435.268],[573.085,3699.026,435.025],[571.254,3700.341,434.784],[569.434,3701.639,434.544],[567.626,3702.921,434.305],[565.831,3704.186,434.068],[564.05,3705.435,433.833],[562.284,3706.665,433.599],[560.534,3707.878,433.366],[558.801,3709.072,433.135],[557.086,3710.247,432.906],[555.391,3711.403,432.679],[553.715,3712.539,432.453],[552.061,3713.654,432.229],[550.429,3714.749,432.007],[548.82,3715.823,431.787],[547.235,3716.874,431.569],[545.676,3717.904,431.353],[544.142,3718.911,431.139],[542.637,3719.895,430.927],[541.159,3720.856,430.717],[539.711,3721.793,430.51],[538.293,3722.705,430.304],[536.907,3723.592,430.101],[535.553,3724.455,429.9],[534.233,3725.291,429.702],[532.947,3726.101,429.506],[531.697,3726.885,429.312],[530.484,3727.641,429.121],[529.308,3728.37,428.933],[528.17,3729.07,428.747],[527.072,3729.743,428.564],[526.015,3730.386,428.383],[525.0,3731.0,428.205],[524.027,3731.584,428.03],[523.096,3732.14,427.858],[522.208,3732.666,427.689],[521.36,3733.166,427.525],[520.553,3733.638,427.364],[519.786,3734.084,427.208],[519.059,3734.505,427.058],[518.372,3734.901,426.912],[517.723,3735.273,426.772],[517.112,3735.622,426.638],[516.539,3735.949,426.51],[516.003,3736.254,426.389],[515.504,3736.538,426.275],[515.042,3736.801,426.168],[514.615,3737.045,426.07],[514.223,3737.271,425.979],[513.867,3737.478,425.897],[513.544,3737.668,425.824],[513.255,3737.842,425.76],[513.0,3738.0,425.705],[512.777,3738.143,425.66],[512.585,3738.271,425.625],[512.421,3738.386,425.597],[512.284,3738.489,425.578],[512.172,3738.579,425.565],[512.081,3738.658,425.559],[512.012,3738.726,425.558],[511.96,3738.785,425.562],[511.924,3738.834,425.57],[511.903,3738.876,425.581],[511.893,3738.909,425.594],[511.893,3738.936,425.61],[511.901,3738.957,425.626],[511.915,3738.973,425.642],[511.932,3738.985,425.658],[511.951,3738.992,425.673],[511.969,3738.997,425.686],[511.985,3738.999,425.696],[511.996,3739.0,425.703],[512.0,3739.0,425.705]]`),{sin:lw,cos:uw,atan2:dw,hypot:fw,max:pw,min:mw}=Math;(cw.length-1)*.1;var{sin:hw,cos:gw}=Math;function _w(e,t){e.traverse(e=>{let n=e.material;n?.isMeshStandardMaterial&&(n.onBeforeCompile=e=>{e.uniforms.grain={value:t},e.vertexShader=`varying vec3 suitP;
`+e.vertexShader.replace(`#include <begin_vertex>`,`#include <begin_vertex>
suitP=position;`),e.fragmentShader=`varying vec3 suitP;uniform sampler2D grain;
`+e.fragmentShader.replace(`#include <color_fragment>`,`
     #include <color_fragment>
     vec2 st=suitP.xy+suitP.z*vec2(-.68,1.17);
     float n=texture2D(grain,st*1.42).g;
     float weave=texture2D(grain,st*.376).g;
     diffuseColor.rgb*=.28+n*1.07+weave*.87;
     diffuseColor.rgb+=vec3(.012,.014,.018)*weave;`).replace(`#include <colorspace_fragment>`,`gl_FragColor=sRGBTransferOETF(gl_FragColor);`)})})}function vw(e,t){let n={t:{value:0},mixK:{value:0},grain:{value:t.stone},viewQ:{value:new X}},r=new yp({uniforms:n,depthTest:!1,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 ray;void main(){ray=position.xy;gl_Position=vec4(ray,0.,1.);}`,fragmentShader:`varying vec2 ray;uniform float mixK,t;uniform sampler2D grain;uniform mat4 viewQ;
 void main(){
  vec3 v=normalize((viewQ*vec4(ray,1.,1.)).xyz);
  vec2 p=.19*v.xy+v.z*.095;
  float fog=0.;
  for(int i=0;i<5;i++){
   float a=float(i);
   vec2 q=p*(1.+a*.45)+vec2(.265*a+t*.023,.07*a+t*.052);
   fog+=texture2D(grain,q).r*.21;
  }
  vec3 air=mix(vec3(.53,.64,.75),vec3(.94,.962,.97),clamp(fog+v.y*.27+.08,0.,1.));
  gl_FragColor=vec4(air,smoothstep(0.,1.,mixK+(fog-.50)*.65)*smoothstep(0.,.23,mixK));
 }`}),i=new od(new cp(2,2),r);return i.frustumCulled=!1,i.renderOrder=500,e.add(i),(e,t,r)=>{i.visible=r>11&&r<19.8,n.t.value=t,n.viewQ.value.copy(e.matrixWorld).setPosition(0,0,0).multiply(e.projectionMatrixInverse),n.mixK.value=1.37*wC(11,15.92,r)*wC(19.8,16.08,r)}}function yw(e,t,n){let r=8131,i=()=>(r=r*16807%0x7fffffff)/0x7fffffff,a=document.createElement(`canvas`);a.width=512,a.height=1024;let o=a.getContext(`2d`);o.fillStyle=`#3b3328`,o.beginPath(),o.moveTo(256,5),o.lineTo(265,1024),o.lineTo(247,1024),o.fill();function s(e,t,n,r,a,c){let l=e+Math.cos(r)*n,u=t+Math.sin(r)*n;if(o.strokeStyle=`rgb(`+c+`,`+(c+22)+`,`+(c+8)+`)`,o.lineWidth=a*1.25+1.04,o.beginPath(),o.moveTo(e,t),o.lineTo(l,u),o.stroke(),a!==0)for(let o=0;o<13;o++){let d=.09+o*.072,f=(o%2?1:-1)*(.22+.96*i());s(e+(l-e)*d,t+(u-t)*d,n*(.16+i()*.29)*(1-.51*d),r+f,a-1,Math.round(c*(.64+i()*.8)))}}for(let e=0;e<107;e++){let t=(e+i())/108,n=i()>.5,r=-.28+t*.78+i()*.41,a=(.058+.89*t**.68)*(.43+i()*.71)*184;s(256,12+820*t,a,n?r:Math.PI-r,2,Math.round(21+i()*76+(1-t)*29))}let c=new sf(a);c.anisotropy=2,t.uniforms.leaf={value:c};let l=hC([0,1,2,3].map(e=>{let t=1-e*.038;return new cp(.54,t).translate(0,t*.5,0).rotateY(e*Math.PI/4)})),u=new Map;for(let e of n){let t=Math.floor(e[0]/360)*1024+Math.floor(e[2]/360);u.has(t)||u.set(t,[]),u.get(t).push(e)}let d=new ac;for(let n of u.values()){let r=new vd(l,t,n.length);n.forEach(([e,t,n,a],o)=>{let s=.63+.55*i();d.position.set(e,t-.07*a,n),d.scale.set(a*s,a,a*s),d.rotation.set(.09*(i()-.5),o*2.44,.15*(i()-.5)),d.updateMatrix(),r.setMatrixAt(o,d.matrix)}),e.add(r)}}function bw(e,t,n,r){let i=document.createElement(`canvas`);i.width=512,i.height=768;let a=418,o=()=>(a=a*16807%0x7fffffff)/0x7fffffff,s=i.getContext(`2d`);function c(e,t,n,i,a,l){let u=e+i*Math.sin(n),d=t-i*Math.cos(n);if(s.lineWidth=a,s.strokeStyle=r?`#2a3342`:`#392c1f`,s.beginPath(),s.moveTo(e,t),s.lineTo(u,d),s.stroke(),l)for(let s=0;s<5;s++){let f=.16+.84*o();c(e+(u-e)*f,t+(d-t)*f,n+(s%2?1:-1)*(.45+.85*o())*(r?.98:.62),i*(.17+o()*.44),a*.54,l-1)}else for(let e=0;e<19;e++){let e=n+(o()-.5)*2.4,t=r?6:12,i=o(),a=(r?.76:.52)+.34*o();s.fillStyle=r?o()<.57?`#243d4b`:o()<.5?`#aec5d3`:`#7192aa`:`hsl(`+(72+o()*73)+`,34%,`+(a*40-8)+`%)`,s.beginPath(),s.ellipse(u+(o()-.5)*t*3,d+(o()-.5)*t*2,t*.42,t*i+1,e,0,Math.PI*2),s.fill()}}if(s.fillStyle=r?`#222a35`:`#41372c`,s.fillRect(250,80,12,688),t.uniforms.chapter.value===3&&s.clearRect(0,0,512,768),r)for(let e=0;e<102;e++){let t=e/102;c(256,30+568*t,(e%2?1:-1)*(1.42+.46*o()),(17+137*t)*(.55+o()*.64),3,2)}else for(let e=0;e<63;e++)c(256,181+o()*330,(o()-.5)*3.39,57+o()*112,4,2);let l=new sf(i);l.minFilter=Sn,t.uniforms.leaf={value:l};let u=[0,1,2].map(e=>new cp(r?.57:.81,1).translate(0,.5,0).rotateY(e*Math.PI/3));if(t.uniforms.chapter.value===3){u.splice(0,u.length);for(let e=0;e<4;e++){let t=new cp(.83,.83,8,8),n=t.attributes.position;for(let t=0;t<n.count;t++){let r=n.getX(t),i=n.getY(t);n.setXYZ(t,r,.63+.099*e-(r*r+i*i)*1.075+o()*.041,i)}t.rotateY(e*1.63),t.computeVertexNormals(),u.push(t)}}let d=new vd(hC(u),t,n.length),f=new ac;return n.forEach(([e,t,n,r],i)=>{f.position.set(e,t-.062*r,n),f.rotation.y=i*3.742,f.scale.setScalar(r),f.updateMatrix(),d.setMatrixAt(i,f.matrix)}),e.add(d),l}function xw(e,t,n,r,i,a=1){let{speed:o,at:s,exit:c}=E9(a),l=s(16)[1],u=[],d=[],f=new Int16Array(r);for(let e=0;e<f.length;e+=3){let n=f[e]/8,r=f[e+1]/4,i=f[e+2]/8,a=t.floor(n,r),p=16+(r-l)/o,m=p>=16&&p<c&&n>-1300&&n<50;if((m||r<3160&&e%7<5?d:u).push([n,a-.033*i,-r,i]),!(!m||a>1810||e%3==0))for(let c=0;c<7;c++){let l=e*3.89+c*2.39,u=(.21+.18*c)*i,f=n+u*Math.sin(l),m=r+u*Math.cos(l),[h,,g]=s(p+(m-r)/o),_=t.floor(f,m),v=i*(.47+.34*Math.cos(l*1.21));Math.abs(f-h)<26&&g-_<v+13||Math.abs(_-a)>u*1.1||_<423||d.push([f,_-.11*v,-m,v])}}let p={chapter:{value:5},sky:{value:n.sky},t:{value:0},atlas:{value:n.alps},foliage:{value:n.stone}},m=new yp({uniforms:p,side:2,vertexShader:`varying vec2 st;varying vec3 P;varying float hue;
 void main(){
   vec3 root=instanceMatrix[3].xyz;
   float r=length(root-cameraPosition);
   st=uv;hue=fract(root.z*.783+root.x*.497);
   P=(instanceMatrix*vec4(position,1.)).xyz;
   P.y=mix(P.y,root.y-4.,smoothstep(1190.,2000.,r));
   gl_Position=r>2000.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:sS+eS+`varying vec2 st;varying vec3 P;varying float hue;
 uniform sampler2D leaf,atlas,foliage;
 void main(){
   vec4 tex=texture2D(leaf,st);
   if(tex.a<.42)discard;
   float clump=texture2D(foliage,st*.81+vec2(hue,.34*hue)).g;
   float light=st.y*.87+st.x*.21+.86*(clump-.41);
   float rim=smoothstep(.2,.46,abs(st.x-.5));
   light+=.22*rim;
   vec3 c=tex.rgb*vec3(.69,.84,.86)*(.33+.33*hue+.62*light);
   vec3 ground=texture2D(atlas,(vec2(3000.,2500.)-P.xz)/vec2(6000.,8000.)).rgb;
   c=mix(c,ground*(.46+.66*light),.22);
   c+=vec3(.128,.09,.027)*pow(st.y,2.)*(.3+.7*hue); c*=.61+.62*smoothstep(.05,.86,st.y);
   if(sunTexel>0.){
    float sunlit=solar(P,vec3(0.,1.,0.),.74);
    c*=mix(vec3(.47,.61,.77),vec3(1.29,1.13,.81),sunlit);
   }
   c=mix(c,vec3(.417,.526,.594),1.-exp(-.0009*distance(P,cameraPosition)));
   gl_FragColor=vec4(fog(c,P),1.);
 }`});m.userData.mountain=`tree`,bw(e,m,u,!1);let h=m.clone();h.userData.mountain=`tree`,h.uniforms={...p},h.fragmentShader=m.fragmentShader.replace(`vec3 c=tex.rgb`,`vec3 c=mix(vec3(.53,.72,.61),vec3(.86,.96,.56),hue)*tex.g`),yw(e,h,d);let g=new Int16Array(i),_=new yp({uniforms:p,vertexShader:`varying vec3 P,F;varying float seed;
 void main(){
  vec3 q=position;seed=fract(instanceMatrix[3].x*.466);
  q.y+=q.y>.45?(1.-abs(position.x)*2.)*.21:0.;
  P=(instanceMatrix*vec4(q,1.)).xyz;
  F=normal;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:sS+`varying vec3 P,F;varying float seed;
 void main(){
   vec3 c=mix(vec3(.51,.509,.49),vec3(.896,.807,.71),seed);
   vec2 cell=abs(fract(vec2((P.x+P.z)*.29,P.y*.34)+seed)-.5);
   if(cell.x<.204&&cell.y<.244)c=vec3(.176,.196,.223);
   c*=.69+.23*F.x-.14*F.z;
   if(F.y>.5)c=mix(vec3(.201,.214,.243),seed>.73?vec3(.594,.278,.162):vec3(.574,.547,.524),seed);
   gl_FragColor=vec4(fog(c,P),1.);
 }`}),v=new vd(new df(1,1,1,2,1,1),_,g.length/6),y=new ac;for(let e=0;e<g.length;e+=6){let[n,r,i,a,o,s]=g.subarray(e,e+6);y.position.set(n,t.floor(n,r)+o*.5-1,-r),y.rotation.y=-s*Math.PI/180,y.scale.set(i,o+3,a),y.updateMatrix(),v.setMatrixAt(e/6,y.matrix)}e.add(v)}var{sin:Sw,cos:Cw,abs:ww,pow:Tw,exp:Ew,max:eT,min:tT,PI:nT}=Math,rT=(e,t,n)=>e+(t-e)*n,iT=(e,t,n)=>v9((n-e)/(t-e)),aT=(e,t)=>Ew(-((e/t)**2));[53,92,128,166,209,257,289,326,369].map((e,t)=>({s:e,x:[-1.6,1.3,.7,-.8,-2,.6,1.6,-1.1,1.5][t]})),[66,115,158,201,263,310,373,415,476,548,585].map((e,t)=>({s:e,x:[1.1,-.92,-.74,1.34,-2,.55,1.58,-1.1,.9,-1.57,1.1][t]}));var oT=Array.from({length:19},(e,t)=>({x:[-.34,.34,-.42,.21,.53,-.18,-.55,.28,-.42,.13,.49,-.34,.28,-.25,-.5,.28,.51,-.33,.18][t],y:t*.92}));function sT(e,t,n,r,i){let a=n===7,o=n===8,s=n===2,c=(e,t=.79)=>new xp({color:e,roughness:t,bumpMap:i.stone,bumpScale:34e-5}),l=c(1054751),u=c(2698804),d=c(0xce4817),f=c(0xd8913a),p=c(7173238),m=c(0xd8d9cc),h=c(1844009),g=c(0x9b5a3a),_=(e,t,n,r=0,i=0,a=0)=>{let o=new od(t,n);return o.position.set(r,i,a),e.add(o),o},v=(e,t,n,r,i,a,o,s,c)=>_(e,new mC(a,o,s,3,c),t,n,r,i);function y(e,t,n,r,i,a,o,s){return _(e,new lp(1,18,12).scale(a,o,s),t,n,r,i)}function b(e,t,n,...r){return _(e,new up(new wf(r.map(e=>new J(...e))),12,n,7,!1),t)}function x(e,t=0,n=0,r=0){let i=new oc;return e.add(i),i.position.set(t,n,r),i}function S(e,t,n,r,i){_(e,new ff(n,n*.99,r,38),i,0,-.012,t).rotation.x=1.571}function C(e,t){let n=new ff(.096,.044,.53,48,68,!0),r=n.attributes.position;for(let e=0;e<r.count;e++){let t=r.getY(e)+.265,n=r.getX(e),i=r.getZ(e),a=o?1:1+.051*Sw(t*112+19*n-48*i)+.04*Sw(t*166+26*i)+.036*Sw(t*51+n*50);r.setXYZ(e,n*a,-i*a-.012,t+.063)}if(n.computeVertexNormals(),_(e,n,o?g:d),o)return;S(e,.088,.049,.061,l),S(e,.127,.054,.026,u),S(e,.148,.055,.021,l),S(e,.16,.055,.006,p),S(e,.292,.072,.016,m),S(e,.311,.073,.019,l);for(let n=0;n<2;n++){let r=[];for(let e=0;e<17;e++){let i=e/16;r.push([t*(-.04-i*.026+n*.008),.02+i*.032,.157+i*.38])}b(e,n?u:l,n?.003:.007,...r)}let i=x(e,0,.04,.129);v(i,l,0,0,0,.062,.014,.05,.005);for(let e=-2;e<=2;e++)v(i,p,e*.008,.008,0,.001,.002,.037,.001);v(i,f,0,.009,0,.046,.003,.006,.002)}let w=s?[-1,1].map(function(t){let n=x(e,-71.25+t*.163,3038.68,-84.75+(t<0?-.05:.08));n.rotation.y=-t*.138-.46,y(n,l,0,.018,-.013,.069,.041,.164),y(n,h,0,.066,-.009,.067,.062,.153),y(n,u,0,.058,-.089,.065,.042,.089),v(n,l,0,.106,.042,.131,.177,.147,.052);for(let e=0;e<6;e++)for(let t of[-1,1]){let r=-.083+e*.014,i=.104+e*.009;b(n,e===2?f:p,.003,[t*.045,i-.012,r],[0,i+.01,r+.01],[-t*.045,i-.009,r+.017])}let r=new ff(.14,.073,1.14,38,64,!0),i=r.attributes.position;for(let e=0;e<i.count;e++){let n=i.getY(e)+.57,r=i.getX(e),a=i.getZ(e),o=1+.042*Sw(n*72+a*22)+.028*Cw(n*32+r*29);i.setXYZ(e,r*o-t*.046*n,n+.144,a*o+.047-.038*Sw(n*3.14)+.34*n)}r.computeVertexNormals(),_(n,r,l),y(n,u,-t*.018,.546,.036,.1,.131,.055);for(let e=-2;e<3;e++)b(n,l,.006,[-.077,.54+.027*e,.009],[0,.548+e*.027,-.014+.003*e*e],[.077,.54+.027*e,.009]);return b(n,d,.007,[t*.061,.174,.06],[t*.058,.523,.118],[t*.056,.946,.241]),n}):[],T=[-1,1].map(e=>{let t=x(r),n=x(t),i=x(n),s=o?g:h;if(C(n,e),y(i,s,0,-.008,.006,.054,.034,.086),!o){v(i,l,0,.024,.011,.082,.011,.067,.005);for(let t=0;t<4;t++)y(i,u,e*(t-1.5)*.021,.03,-.018,.01,.007,.019);for(let e of[-1,1])b(i,p,.0013,[e*.04,.016,.05],[e*.039,.021,-.023],[e*.03,.017,-.054]);v(i,u,0,.032,.024,.053,.006,.015,.002),v(i,m,0,.036,.024,.026,.002,.003,.001)}let c=[];for(let t=0;t<4;t++){let n=(t-1.5)*.0237*e,r=[.086,.099,.092,.072][t],l=x(i,n,.002,-.041+Math.abs(n)*.28),d=x(l,0,0,-r*.45),f=x(d,0,0,-r*.29),p=a||o?g:u;y(l,s,0,0,-.019,.0132,.0155,r*.315),y(d,p,0,0,-r*.13,.0121,.014,r*.226),y(f,p,0,0,-r*.13,.0112,.0122,r*.185),c.push({a:l,b:d,c:f})}let d=x(i,-e*.034,-.014,.018);y(d,s,0,-.004,-.028,.02,.021,.043),y(d,o?g:u,0,-.006,-.067,.015,.016,.029);let _=x(t);for(let t of[-1,1]){let n=x(_,e*.032,-.047,-.06);n.rotation.z=-e*(.263+t*.091),v(n,l,0,.199,0,.025,.42,.01,.004),v(n,h,0,.223,.006,.016,.364,.002,.001),v(n,p,0,.256,0,.028,.046,.014,.004),v(n,l,0,.256,.006,.019,.028,.006,.002);for(let e of[-1,0,1])b(n,m,.0024,[0,.37,0],[.012*e,.5,0],[.41*e,2.26,e*.13])}return b(_,f,.0064,[-.043,-.031,-.065],[0,-.043,-.067],[.043,-.032,-.068]),{root:t,arm:n,thumb:d,fingers:c,strap:_,side:e}});return(e,r)=>{let i=Math.min(1,t.aspect/1.29),c=e.chute||0,l=s?e.t-3.15:e.t;for(let e of w)e.visible=l<.14;for(let{root:t,arm:u,thumb:d,fingers:f,strap:p,side:m}of T){t.visible=l>.03||a,p.visible=c>.37;let h=s?e.bank*m:.06*Sw(r*2.11+m),g=iT(.045,1.23,l),_=Sw(r*2.17+m)*.024+Sw(5.2*r+m)*.008,v=m*(rT(.477,.401,c)+_*.58+.037*h),y=rT(-.343,-.107,c)+.038*Sw(r*1.62+m)+.24*h,b=-.499;n===3&&(v*=.884,y+=.012);let x=(1-c)*e.warn,S=Math.max(0,h)*c,C=.0036*x*Sw(r*35+m);y+=C-.041*S,v+=m*(.015*x-.026*S);let w=c+.19*x,T=.319-.07*x+.21*S,E=.55-.065*h,D=.29-.13*h;if(a){let t=Math.ceil(e.climb),n=v9(e.climb%1),r=t&&Math.sign(oT[t].x)===m&&n>0?Sw(nT*n):0,a=e.grasp?.[0]??0,o=e.grasp?.[1]??0;v=rT(m*.314,a/i,r),y=rT(-.241,o-.036,r),b=-.56+.041*r,T=.62+r*.35,E=.36+.34*r,w=.49-.24*r+.66*aT(r-.95,.1)}else{let t=Sw(c*nT);if(y-=.56*(1-g),y+=t*.126,s||n===3){v+=.046*m*Sw(l*.42)*g*(1-c),y+=.037*Sw(l*.68+m)*(1-c);let t=aT(l-e.openAt-.28,.56);m>0&&(y-=.24*t,v+=.058*t,D+=.25*t),w+=.41*t;let n=s&&e.open?iT(3.44,1.65,e.y):0;y-=n*.261,v+=m*.076*n,D+=.45*c}o&&e.under&&(v=m*(.38-.24*e.stroke),b=-.56-.11*e.stroke,y=-.18+.15*e.stroke)}t.position.set(v*Math.max(.45,i),y,b),u.rotation.set(T+.155*c+.086*Sw(r*2.18+m),m*(E-.29*c),m*D);for(let[e,{a:t,b:n,c:i}]of f.entries()){let a=.064*Sw(r*3.7+e+m);t.rotation.set(-.074-.77*w+a,m*(1.5-e)*.104*(1-w),0),n.rotation.x=-.17-w*1.26+a,i.rotation.x=-.126-w*.89}d.rotation.set(-.27-w*.38,m*(.66-w*.99),0)}}}var cT=`varying vec2 uv0;
void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,lT=`
varying vec2 uv0;
uniform sampler2D frame;
uniform highp sampler2D depths;
uniform vec2 pixel;
uniform float ao,air;
float rangeAt(vec2 q){
 return .048/(1.-texture2D(depths,q).r*(1.-.048/30000.));
}
`,uT=lT+eS+`
uniform mat4 rays;
uniform vec3 eye;
vec3 rayAt(vec2 uv){return (rays*vec4(uv*2.-1.,0.,1.)).xyz;}
vec3 point(vec2 uv){return rayAt(uv)*rangeAt(uv);}
vec3 nearestSide(vec3 a,vec3 b){return dot(a,a)<dot(b,b)?a:b;}
float contact(vec3 p,float z){
 vec2 u=vec2(pixel.x,0.),v=vec2(0.,pixel.y);
 vec3 right=nearestSide(point(uv0+u)-p,p-point(uv0-u));
 vec3 up=nearestSide(point(uv0+v)-p,p-point(uv0-v));
 vec3 n=normalize(cross(right,up));
 float occ=0.;
 float span=clamp(3.2/(z*length(rayAt(vec2(.5,1.))-rayAt(vec2(.5,0.)))),.006,.133);
 vec2 stepUV=span*vec2(pixel.x/pixel.y,1.);
 vec2 dir=vec2(.768,.641);
 float count=ao>1.5?16.:8.;
 for(int i=0;i<16;i++){
  if(float(i)>=count)break;
  float f=(float(i)+.63)/count;
  vec2 q=uv0+stepUV*dir*(.06+f*f);
  vec3 r=point(q)-p;
  float r2=dot(r,r);
  occ+=max(0.,dot(n,r)*inversesqrt(.0003+r2)-.105)/(1.+.19*r2);
  dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 return clamp(occ*3.5/count,0.,.68)*(1.-smoothstep(64.,170.,z));
}
// Trace the visible segment only. The same shadow depth gates both sunlight on
// surfaces and forward scattering in the air between them.
float scatter(vec3 ray,float z){
 float len=length(ray);
 vec3 v=ray/len;
 float lengthM=min(z*len,111.);
 vec3 origin=(sunVP*vec4(eye,1.)).xyz*.5+.5;
 vec3 travel=mat3(sunVP)*v*.5*lengthM;
 float sum=0.,samples=air>1.5?24.:12.;
 float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
 for(int i=0;i<24;i++){
  if(float(i)>=samples)break;
  vec3 q=origin+travel*((float(i)+seed)/samples);
  float fade=1.-smoothstep(.33,.49,max(abs(q.x-.5),abs(q.y-.5)));
  sum+=fade*step(q.z,texture2D(sunDepth,q.xy).r);
 }
 float phase=.46+.86*pow(max(dot(v,skylight),0.),3.);
 return min(1.,sum/samples*lengthM*.012*phase);
}
void main(){
 float z=rangeAt(uv0);
 vec3 ray=rayAt(uv0);
 float occlusion=ao>0.&&z>1.&&z<170.?contact(ray*z,z):0.;
 float shafts=air>0.&&sunTexel>0.?scatter(ray,z):0.;
 vec3 color=texture2D(frame,uv0).rgb;
 float glow=smoothstep(.62,1.28,dot(color,vec3(.26,.62,.12)));
 gl_FragColor=vec4(occlusion,shafts,glow,log2(z+1.)/16.);
}`,dT=lT+`
uniform sampler2D lightFX;
uniform mat4 previous;
uniform vec2 texel,displayPixel;
uniform float shutter,stress,rush,airStrength,activeFX;
vec3 gatherFX(vec2 q,float z){
 vec4 a=texture2D(lightFX,q);
 vec2 total=a.rg;
 float weight=1.,b=a.b;
 float d=log2(z+1.)/16.;
 for(int i=0;i<8;i++){
  float r=6.283185*float(i)/8.;
  vec2 dir=vec2(cos(r),sin(r));
  vec4 t=texture2D(lightFX,q+texel*dir*1.42);
  float k=1.-smoothstep(.001,.013,abs(t.a-d));
  total+=k*t.rg;weight+=k;
  b+=t.b+texture2D(lightFX,q+dir*texel*5.).b+texture2D(lightFX,q+dir*texel*11.).b;
 }
 return vec3(total/weight,b/25.);
}
void main(){
 vec2 p=uv0-.5;
 float radius=dot(p,p);
 vec2 q=uv0;
 float z=rangeAt(q);
 vec3 c=texture2D(frame,q).rgb;
 // Resolve the centre sample once, then restore contrast across features larger
 // than a display pixel. Limit corrections to avoid ringing on the skyline.
 vec2 dx=vec2(displayPixel.x,0.),dy=vec2(0.,displayPixel.y);
 vec3 sides=.25*(texture2D(frame,q+dx).rgb+texture2D(frame,q-dx).rgb+
                 texture2D(frame,q+dy).rgb+texture2D(frame,q-dy).rgb);
 vec3 broad=.25*(texture2D(frame,q+(dx+dy)*2.5).rgb+texture2D(frame,q-(dx+dy)*2.5).rgb+
                 texture2D(frame,q+(dx-dy)*2.5).rgb+texture2D(frame,q-(dx-dy)*2.5).rgb);
 vec3 edge=c-sides;
 vec3 textureDetail=sides-broad;
 float weight=1.-smoothstep(.09,.32,length(edge));
 c+=clamp(.43*edge+.215*textureDetail,vec3(-.047),vec3(.047))*weight;
 if(shutter>0.&&z>1.){
  vec4 old=previous*vec4(q*2.-1.,texture2D(depths,q).r*2.-1.,1.);
  vec2 shift=(old.xy/max(.0001,old.w)*.5+.5-q)*shutter;
  shift*=min(1.,(7.*displayPixel.y)/max(.00001,length(shift)))*smoothstep(1.,3.,z);
  if(length(shift)>displayPixel.y){
   float weight=1.;
   for(int i=0;i<6;i++){
    vec2 uv=q+shift*((float(i)-2.5)*.18);
    float w=1.-smoothstep(.1,.42,abs(rangeAt(uv)-z)/z);
    c+=texture2D(frame,uv).rgb*w;
    weight+=w;
   }
   c/=weight;
  }
 }
 if(activeFX>.5){
  vec3 fx=gatherFX(q,z);
  c*=1.-fx.r*vec3(.89,.81,.75);
  c=mix(c,vec3(1.,.866,.665),fx.g*airStrength);
  c+=fx.b*vec3(.026,.024,.018)*min(air,1.);
 }
 // Soft highlight shoulder keeps illuminated snow and cloud structure.
 c=(c-.39)*1.105+.393;
 c+=vec3(.009,.014,.020)*(1.-c);
 c*=vec3(1.013,1.008,1.007);
 vec3 excess=max(vec3(0.),c-.69);
 c=c-excess+excess/(1.+excess*2.54);
 c*=1.012-(.19+.09*stress+.04*rush)*radius;
 gl_FragColor=vec4(c,1.);
}`;function fT(e,t){let n=new hc,r=new yp({vertexShader:cT,fragmentShader:e,uniforms:t,depthTest:!1,depthWrite:!1});return n.add(new od(new cp(2,2),r)),n}function pT(e,t,n){let r=e.extensions.has(`EXT_color_buffer_float`),i=new rs(1,1,{depthTexture:new cf(1,1)}),a=new rs(1,1,{depthBuffer:!1}),o=new dh(-1,1,1,-1,0,1),s=new q,c=new q,l=new X,u=new X,d={...t.uniforms,frame:{value:i.texture},depths:{value:i.depthTexture},lightFX:{value:a.texture},ao:{value:0},airStrength:{value:0},air:{value:0},activeFX:{value:0},rays:{value:new X},eye:{value:new J},previous:{value:new X},displayPixel:{value:new q},pixel:{value:new q},texel:{value:new q},shutter:{value:0},stress:{value:0},rush:{value:0}},f=fT(uT,d),p=fT(dT,d),m=-1;return{draw:function(t,h,g,_,v){e.getDrawingBufferSize(s),d.displayPixel.value.set(1/s.x,1/s.y);let y=r&&n.detail>0?rr:Cn;i.texture.type!==y&&(i.dispose(),i.texture.type=y),i.setSize(c.x,c.y),d.pixel.value.set(1/c.x,1/c.y);let b=_-m;if(m=_,h.updateMatrixWorld(),u.multiplyMatrices(h.projectionMatrix,h.matrixWorldInverse),d.previous.value.copy(u).invert().premultiply(l),l.copy(u),d.eye.value.copy(h.position),d.rays.value.copy(h.matrixWorld).setPosition(0,0,0).multiply(h.projectionMatrixInverse),d.rush.value=g.rush,d.stress.value=g.stress,d.shutter.value=b>0&&b<.15&&!v?Math.min(.62,[0,.0016,.0038][n.blur]/b):0,d.ao.value=n.ao,d.air.value=n.air,d.airStrength.value=(g.time<18?.02:.134)*(n.air===2?1:.66),d.activeFX.value=n.ao||n.air?1:0,e.setRenderTarget(i),e.render(t,h),d.activeFX.value){let t=Math.max(n.ao,n.air)===2?.5:.33;a.setSize(Math.ceil(Math.min(c.x,s.x*1.3)*t),Math.ceil(Math.min(c.y,s.y*1.3)*t)),d.texel.value.set(1/a.width,1/a.height),e.setRenderTarget(a),e.render(f,o)}e.setRenderTarget(null),e.render(p,o)},hdr:r,setSize:(e,t)=>c.set(e,t),get height(){return c.y}}}function mT(){if(!window.AudioContext)return null;let e=new AudioContext,t=e.createGain(),n=e.createDynamicsCompressor();t.gain.value=0,n.threshold.value=-12,n.ratio.value=5,t.connect(n).connect(e.destination);let r=e.createBuffer(1,5*e.sampleRate,e.sampleRate),i=r.getChannelData(0);for(let e=0;e<i.length;e++)i[e]=2*Math.random()-1;function a(n,i,a,o){let s=e.createBufferSource(),c=e.createBiquadFilter(),l=e.createGain(),u=e.createStereoPanner();return s.buffer=r,s.loop=!0,c.type=n,c.frequency.value=i,c.Q.value=a,l.gain.value=0,u.pan.value=o,s.connect(c).connect(l).connect(u).connect(t),s.start(0,Math.random()*4),(t,n)=>{l.gain.setTargetAtTime(Math.max(0,t),e.currentTime,.043),n&&c.frequency.setTargetAtTime(n,e.currentTime,.08)}}let o=a(`lowpass`,185,.5,0),s=a(`bandpass`,980,.68,0),c=a(`bandpass`,2400,1.25,.08),l=a(`lowpass`,480,1.2,-.18),u=a(`bandpass`,1050,1.8,0),d=[a(`bandpass`,550,.74,-.92),a(`bandpass`,550,.74,.92)],f=[a(`bandpass`,900,1.26,-.86),a(`bandpass`,900,1.26,.86)],p=a(`lowpass`,600,.74,.09);function m(n,r,i,a){let o=e.createOscillator(),s=e.createGain();o.frequency.setValueAtTime(r,n),o.frequency.exponentialRampToValueAtTime(r*.42,n+a),s.gain.setValueAtTime(1e-5,n),s.gain.linearRampToValueAtTime(i,n+.018),s.gain.exponentialRampToValueAtTime(1e-4,n+a),o.connect(s).connect(t),o.start(n),o.stop(n+a+.025)}let h=0,g=0,_=!1,v=-2;function y(n){t.gain.setTargetAtTime(n?.74:0,e.currentTime,.07)}return{update:function(t,n,r,i){let a=e.currentTime,b=Math.max(t.warn||0,_9(1-t.near/43)),x=n?.34:Math.max(b,_9(1-t.time/9))*(1-v9(t.chute*4)),S=_9(t.speed/67),C=v9(t.time/3),w=t.t-3.15,T=Math.exp(-(((w+.69)/.36)**2)),E=Math.exp(-((w/.42)**2)),D=v;if(v=w,y(r),!r)return;t.chute||(_=!1),D<0&&w>=0&&w<.4&&m(a,111,.23,.26),t.chute&&!_&&(_=!0,t.chute<.5&&(m(a,142,.34,.27),m(a+.13,92,.29,.49))),t.level!==3&&D<145.6&&w>=145.6&&(m(a,105,.24,.21),m(a+.21,86,.13,.13)),a>=h&&(m(a,98,.14+x*.14,.18),m(a+.155,115,.094+x*.07,.144),h=a+60/(75+x*77));let O=Math.sin(a*8)+Math.sin(a*14.22)+Math.sin(a*3.53),k=n?.73*(1-.86*E):.13+.87*C;g+=i*(1.95+x*1.43),u((.008+.104*Math.abs(Math.sin(g))**2+.151*T)*(.96-.74*S)*(1-.96*E),Math.sin(g)<0?790:1330),o((.22+.65*S)*(1+O*.058)*k,116+S*215),s((.029+.19*S*S)*k,480+S*1200),c(.058*S**2,2500+t.bank*450),l((.032+.094*Math.sin(a*31+O)**6)*S+.32*Math.exp(-((t.time-2.85)**2)*6),570+S*490),p(.49*Math.exp(-(((t.chute-.25)/.143)**2))+.058*t.chute*(.6+.4*Math.sin(a*5.17)),590+246*t.chute);for(let e=0;e<2;e++){let n=e===0?t.left:t.right,r=e===0?-1:1,i=_9(1-n/64)**2*S;d[e](.32*i*(1+.11*O),430+1800*i);let a=_9(1-n/19)**2,o=_9(r*t.velocity/10);f[e](S*(.45*a+.113*o+.036*_9(r*t.wind/4)),820+1920*a+374*o)}},volume:y,resume:()=>e.resume(),impact(){m(e.currentTime,95,.38,.31),t.gain.setTargetAtTime(0,e.currentTime+.08,.035)}}}var Q=e=>document.getElementById(e),hT=document.body,gT=Q(`bar`),_T=Q(`view`),vT,yT=`load`,$=-2,bT=0,xT=!1,ST=matchMedia(`(prefers-reduced-motion:reduce)`).matches,CT,wT,TT={},ET,eE={x:0,y:0},tE=[{title:`沉浸`,hint:`自动领航与开伞，松手也能飞完全程。`},{title:`跟飞`,hint:`跟住橙色领飞员。左右绕岩针，上下穿石桥。`},{title:`极限`,hint:`横风更强，转向惯性更大。出谷后按提示开伞。`},{title:`极难`,hint:`36 弯 · 穿洞、绕岩针、上下过桥。出谷手动开伞。`}],nE=0,rE=-1.45,iE=0,aE=0,oE=``,sE,cE=!1,lE=E9(1),uE,dE,fE,pE=window.flightHub,mE=pE?.access,hE=()=>mE&&!mE.unlocked(),gE=(e,t)=>mE?mE.require(e,t):t(),_E=(e,t)=>mE?.point(e,t)??[e,t],vE=!mE&&location.hash===`#36-hard`||!!pE?.hard;function yE(e){if(e&&hE())return gE(`困难操控`,()=>yE(!0));vE=e;for(let t of document.querySelectorAll(`[data-control]`))t.setAttribute(`aria-pressed`,t.dataset.control===`hard`===e);Q(`controlDesc`).textContent=e?`滚转惯性 · 俯仰联动`:`快速回稳`,yT===`ready`&&wT()}for(let e of document.querySelectorAll(`[data-control]`))e.onclick=()=>yE(e.dataset.control===`hard`);yE(vE);function bE(e){if(e>=2&&hE())return gE(e===3?`极难挑战`:`极限挑战`,()=>bE(e));Q(`controlRow`).hidden=e===0,lE=E9(e),uE=lE.finish,dE=lE.start,fE=lE.end,Q(`height`).textContent=e===3?`543`:`424`,Q(`routeName`).textContent=e===3?`风之涌动`:`群峰穿峡`,Q(`cut`).textContent=e===3?`直达 36 弯`:`直达连弯`,nE=e;for(let e of document.querySelectorAll(`#levels button`))e.setAttribute(`aria-pressed`,Number(e.dataset.level)===nE);Q(`explain`).textContent=tE[e].hint,pE?.selected(e),Q(`guide`).textContent=e===0?`拖动环顾　 /　 空格起跳　 /　 全程约 2 分 28 秒`:`左右转向　 /　 上拉下压　 /　 可斜向拖动　 /　 空格暂停`,yT===`ready`&&wT()}for(let e of document.querySelectorAll(`#levels button`))e.onclick=()=>bE(Number(e.dataset.level));bE(!mE&&location.hash.startsWith(`#36`)?3:pE?.level??1);function xE(e,t=vE){if((e>=2||t)&&hE())return gE(`难度挑战`,()=>xE(e,t));yE(t),bE(e),yT!==`load`&&SE(`ready`)}pE?.connect({choose:xE,current:()=>({level:nE,hard:vE}),pause:()=>{yT===`fly`&&SE(`paused`)},free:()=>{(nE>=2||vE||rE>=0&&yT!==`ready`||aE>0&&yT!==`ready`)&&xE(1,!1)}}),addEventListener(`hashchange`,()=>{yT===`ready`&&location.hash.startsWith(`#36`)&&xE(3,location.hash===`#36-hard`)});function SE(e){if(Q(`deploy`).hidden=!0,yT=hT.dataset.mode=e,hT.classList.remove(`look`),TT={},ET=null,eE.x=eE.y=0,cE=!1,[`paused`,`end`,`failed`].includes(e)){let t=e===`end`,n=e===`failed`;Q(`heading`).textContent=t?nE===3?`穿越三十六弯`:`抵达湖岸`:n?oE.title:`已暂停`,Q(`tag`).textContent=tE[nE].title+(nE?vE?` · 困难`:` · 中等`:``)+`　 /　 `+(nE===3?S9($)+` / 36`:t?`WALENSEE`:n?`RETRY`:`FLIGHT`);let r=nE&&vE?`提前反打，等身体回稳。持续拉升或俯冲会降低转向能力。石桥上下都能走，悬岩从下面穿过。`+(nE>=2?`出谷按 F 或点击开伞。`:``):nE===3?`左右绕岩针，上下过石桥，下压钻过悬岩。出谷后按 F 或点击开伞。`:nE?`用方向键或拖动，朝金色指针偏向的一侧转弯。上下微调高度，最后对准草地标记。`+(nE===2?`出谷后按 F 或点击开伞。`:``):`方向键或拖动微调姿态，松开回到辅助航线。`;Q(`desc`).textContent=t&&nE===3?`从冰脊穿过一线天，已在湖畔上空开伞。`+(aE?`本次重试 `+aE+` 次。`:`全程一次通过。`):t?`飞出峡谷，落在瓦伦湖畔。`+(nE?`距落点中心 `+Math.abs(sE.drift).toFixed(1)+` 米。`:``)+(aE?`本次重试 `+aE+` 次。`:``):n?oE.tip:r,Q(`go`).textContent=t?`再飞一次`:n?`重试这一段`:`继续飞行`,!n||xT?vT?.volume(!1):vT?.impact()}else e===`ready`&&(wT(),$=-2,gT.style.transform=`scaleX(0)`);pE?.screen(e,{level:nE,hard:vE,attempts:aE,launch:rE,time:$,g:sE,start:dE,end:fE})}function CE(){xT||(vT??=mT())?.resume()}function wE(e,t=!1){if(!(yT===`load`||mE?.isOpen())){if(hE()&&(t||e>=0||nE>=2||vE))return gE(t?`分段重试`:e>=0?`直达连弯`:`难度挑战`,()=>wE(e,t));CE(),t?aE++:(rE=e,aE=0),$=e,wT(),SE(`fly`)}}function TE(e){let t=e.drift>0?`向左`:`向右`;oE=CS[e.hit]?{title:`撞上`+CS[e.hit][0],tip:CS[e.hit][1]}:e.hit===`outside`?{title:`偏出着陆区`,tip:`落点偏离中心 `+Math.abs(e.drift).toFixed(1)+` 米。接近草地时向逆风侧轻推，把菱形保持在中央。`}:e.hit===`late`?{title:`错过开伞时机`,tip:`出谷后留意开伞提示。按 F 或点击画面上的开伞按钮。`}:e.hit===`tree`?{title:`擦到树冠`,tip:`跟住前方队友，小幅修正方向，避开两侧树梢。`}:{title:Math.abs(e.drift)<1.6?`高度过低`:`擦到岩壁`,tip:Math.abs(e.drift)<1.6?`注意脚下的山脊，松开下压，稍微拉起。`:`提前`+t+`转，留意橙色领飞员。指针接近中间时松手，准备反向压弯。`},e.hit===`cave`&&(oE.title=`擦到洞壁`),e.hit===`rock`&&nE&&vE&&e.authority<.82&&(oE.tip=`俯仰过大，转向变慢。先松开上下方向，提前反打让身体回稳。`),iE=e.hit===`outside`?118:e.hit===`late`?nE===3?lE.exit-1:77:bS(nE,$),SE(`failed`)}function EE(){if(!pE?.busy()&&yT!==`load`){if(yT===`ready`)return wE(-1.45);if(yT===`end`)return wE(rE);if(yT===`failed`)return wE(iE,!0);CE(),SE(yT===`fly`?`paused`:`fly`)}}Q(`cut`).onclick=()=>wE(18);function eD(){yT===`fly`&&nE>=2&&$>=dE&&$<=fE&&(cE=!0)}Q(`deploy`).onclick=eD,Q(`deploy`).onpointerdown=eD;function tD(e){let t=nE!==3&&nE>0&&$>=119&&$<146,n=nE>0&&$>=18&&$<lE.exit-.45||t,r=nE>=2&&$>=dE&&$<=fE&&!e.deployed;Q(`deploy`).hidden=!r,r&&Q(`deploy`).style.setProperty(`--remain`,(fE-$)/(fE-dE)),Q(`trim`).hidden=!n;let i=``;if(n){let t=Math.abs(e.cue),n=e.cue>0;Q(`needle`).style.setProperty(`--x`,e.cue*84+`px`),Q(`trim`).classList.toggle(`warn`,t>.55),t>.61?i=n?`←　向左压弯`:`向右压弯　→`:$<20?i=`第一弯向右　→　跟住橙色领飞员`:aE>0&&$-iE<1.45&&$<lE.exit-1?i=`跟随金色指针转向`:e.gap<2.8&&e.y<5.2&&(i=`↑　拉起`)}if(t){let t=Math.abs(e.drift)>oC(nE);i=$<123?`湖畔着陆　·　左右调整落点`:t?e.drift>0?`←　向左修正`:`向右修正　→`:$>139?`落点已对准`:``,Q(`trim`).classList.toggle(`warn`,t)}nE>=2&&$>dE-1.6&&$<dE&&(i=`准备开伞`),r&&(i=`现在开伞`);let a=Q(`sector`);if(a.hidden=nE!==3||$<18,!a.hidden){let e=S9($),t=String(e).padStart(2,`0`)+` / 36`;a.firstChild.textContent!==t&&(a.firstChild.textContent=t,a.lastChild.textContent=e===36?`出谷`:x9[Math.floor(e/9)])}e.deployed&&nE===3&&(i=``);let o=n&&!t?xS(nE,$):null,s=Q(`maneuver`);s.hidden=!o,o?(s.textContent={bridge:o.y>0?`↑ 拉起越桥　或 ↓ 下压穿桥`:`↓ 下压穿桥　或 ↑ 拉起越桥`,shelf:`↓ 持续下压　穿过悬岩`,spire:o.x>0?`岩针　建议右绕 →`:`← 建议左绕　岩针`,cave:`穿山洞　对准亮处`}[o.kind],o.kind===`spire`&&Math.sign(e.drift)===-Math.sign(o.x)&&Math.abs(e.drift)>5&&(s.textContent=`沿另一侧绕过岩针`),o.kind===`bridge`&&Math.abs(e.vertical)>3.7&&(s.textContent=e.vertical>0?`保持高度　从桥上越过`:`保持下压　从桥下穿过`),(o.kind===`spire`||o.kind===`cave`)&&(i=``)):vE&&n&&!t&&e.authority<.78&&!i&&(i=`俯仰过大　转向减弱`),Q(`hint`).textContent=i,Q(`pressure`).style.opacity=Math.min(1,e.warn*(ST?.23:.57))}Q(`jump`).onclick=Q(`pause`).onclick=Q(`go`).onclick=EE,Q(`again`).onclick=()=>SE(`ready`),Q(`quiet`).onclick=()=>{xT=!xT,Q(`quiet`).setAttribute(`aria-pressed`,!xT),xT?vT?.volume(!1):CE()},Q(`motion`).setAttribute(`aria-pressed`,ST),Q(`motion`).onclick=()=>{ST=!ST,Q(`motion`).setAttribute(`aria-pressed`,ST)},Q(`wide`).onclick=()=>{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen?.().catch(()=>{})},document.fullscreenEnabled||(Q(`wide`).hidden=!0),addEventListener(`keydown`,e=>{Q(`graphics`).open||pE?.busy()||e.code===`Space`&&document.activeElement?.matches(`button:focus-visible`)&&yT!==`fly`||(e.code===`KeyF`&&!e.repeat?eD():e.code===`Space`||e.code===`KeyP`||e.code===`Escape`?(e.preventDefault(),e.repeat||e.code!==`Space`&&yT!==`fly`&&yT!==`paused`||EE()):TT[e.code]=1)}),addEventListener(`keyup`,e=>delete TT[e.code]),addEventListener(`blur`,()=>{TT={},ET=null,eE.x=eE.y=0}),document.addEventListener(`visibilitychange`,()=>{document.hidden&&(yT===`fly`&&SE(`paused`),vT?.volume(!1))}),_T.onpointerdown=e=>{!pE?.busy()&&[`ready`,`fly`].includes(yT)&&(CE(),_T.setPointerCapture(e.pointerId),ET=[..._E(e.clientX,e.clientY),e.pointerId])},_T.onpointermove=e=>{if(pE?.busy()||!ET||ET[2]!==e.pointerId)return;let t=Math.min(innerWidth,innerHeight)*(nE&&yT===`fly`?.115:.24),[n,r]=_E(e.clientX,e.clientY);eE.x=_9((n-ET[0])/t,-1,1),eE.y=_9((ET[1]-r)/t,-1,1)},_T.onlostpointercapture=()=>{ET=null,eE.x=eE.y=0},async function(){let e=new p2({canvas:_T,powerPreference:`high-performance`,alpha:!1}),t=new hc,n=new uh(68,1,.048,3e4);t.add(n);let r=new Cm,i={},a=matchMedia(`(pointer: coarse)`).matches||navigator.deviceMemory<=4;async function o(e){let t=await r.loadAsync(e),{width:n,height:i}=t.image,o=Math.min(1,(a?2048:4096)/Math.max(n,i));if(o<1){let e=document.createElement(`canvas`);e.width=Math.round(n*o),e.height=Math.round(i*o);let r=e.getContext(`2d`,{alpha:!1});r.imageSmoothingQuality=`high`,r.drawImage(t.image,0,0,e.width,e.height),t.image=e}return t}let s={peaks:new URL(new URL(`peaks-C3vxK1sP.webp`,import.meta.url).href,``+import.meta.url),shade:new URL(new URL(`switch-CS65vasJ.webp`,import.meta.url).href,``+import.meta.url),wall:new URL(new URL(`strata-CNPuTGWQ.webp`,import.meta.url).href,``+import.meta.url),rift:new URL(new URL(`riven-CbgHF207.webp`,import.meta.url).href,``+import.meta.url),alpine:new URL(new URL(`alpine-BR0XVN0l.webp`,import.meta.url).href,``+import.meta.url),outer:new URL(new URL(`outer-DL0sxa5M.webp`,import.meta.url).href,``+import.meta.url),woods:new URL(new URL(`lower-C0ms3Yy5.webp`,import.meta.url).href,``+import.meta.url),stone:new URL(new URL(`stone-B2QcpnYA.webp`,import.meta.url).href,``+import.meta.url),normals:new URL(new URL(`normal-C_J7tm7N.webp`,import.meta.url).href,``+import.meta.url),light:new URL(new URL(`light-DV8mLGaJ.webp`,import.meta.url).href,``+import.meta.url),sky:new URL(new URL(`sky-DwitqBuu.webp`,import.meta.url).href,``+import.meta.url),lip:new URL(new URL(`lip-2PIVbQlf.webp`,import.meta.url).href,``+import.meta.url),alps:new URL(new URL(`alps-B0B8q67r.webp`,import.meta.url).href,``+import.meta.url),fieldMap:new URL(new URL(`field--dtWS6gE.webp`,import.meta.url).href,``+import.meta.url),passMap:new URL(new URL(`upper-C0CefFfC.webp`,import.meta.url).href,``+import.meta.url)},c=0,[l,u,d,f,p,m,h,g]=await Promise.all([fetch(new URL(new URL(`jun-D6q0a9id.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),fetch(new URL(new URL(`switch-B2oSXOcP.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),fetch(new URL(new URL(`grove-D5XqJVQ7.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),fetch(new URL(new URL(`town-Bg2ynPmW.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),fetch(new URL(new URL(`storm-Y9jDgJTY.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),fetch(new URL(new URL(`stormwood-DDMUyJaT.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),o(new URL(new URL(`storm-BsKUnfXW.webp`,import.meta.url).href,``+import.meta.url).href),fetch(new URL(new URL(`passages-JCl_nzMg.bin`,import.meta.url).href,``+import.meta.url)).then(e=>e.arrayBuffer().then(x4)),...Object.entries(s).map(async([t,n])=>{let r=i[t]=await o(n.href);r.flipY=!1,[`wall`,`rift`,`stone`,`normals`,`sky`].includes(t)&&(r.wrapS=mn),[`wall`,`rift`,`stone`,`normals`].includes(t)&&(r.wrapT=mn),r.anisotropy=t===`light`?1:Math.min(a?4:8,e.capabilities.getMaxAnisotropy()),Q(`load`).textContent=`正在载入山谷　`+Math.round(++c*97/Object.keys(s).length)+`%`})]),_=aS(l),v=aS(u),y=new oc,b=new oc,x=new oc;t.add(y,b,x),h.flipY=!1,h.anisotropy=4;let S=aS(p),C=aC(m,S.floor),w=lS(x,S,{...i,shade:h},!1,!0);xw(x,S,i,m,f,3);let T=TS(x),E=wS(g);E.mount(x,{...i,shade:h},3),E.mount(b,i,1);let D=lS(y,_,{...i,alps:i.alpine,outer:i.peaks},!0),O=lS(b,v,i);xw(b,v,i,d,f);let k=vw(t,i),A=uC(b,v,i),j=lC(b,v.floor),M=aC(d,v.floor),N;wT=()=>{N=nE===3?rw(_.floor,S.floor,3,C,vE,E.probe):rw(_.floor,v.floor,nE,M,vE,E.probe),sE=null};let P=new ph(0xffe1b5,2.38);P.position.set(8,4.5,-4.5),t.add(P,new Tm(0xe2edff,9865079,1.89));let F=new oc;n.add(F);let ee=sT(t,n,2,F,i),te=dC(b,v,i),ne=sw(t);_w(t,i.stone);let re=[uS(b,v,i,1),uS(x,S,i,3)],ie=nS(e,t),I=gS(a),{options:L}=I,ae=pT(e,ie,L),oe=1,R=0,se=0;function ce(){let[t,r]=mE?.dimensions()??[window.innerWidth,window.innerHeight];n.aspect=t/r;let i=!L.scale,o=i?a?162e4:245e4:a?36e5:8294400,s=i?oe:[1,.75,1,1.25,1.5,2][L.scale],c=devicePixelRatio*s,l=Math.min(Math.sqrt(o/t/r),e.capabilities.maxTextureSize/Math.max(t,r)),u=i?Math.min(devicePixelRatio,l)*oe:Math.min(c,l),d=Math.floor(t*u),f=Math.floor(r*u);ae.setSize(d,f),e.setPixelRatio(Math.min(devicePixelRatio,l)),e.setSize(t,r,!1),Q(`renderSize`).textContent=d+` × `+f+(c>l&&!i?` · 已达上限`:``)+(ae.hdr&&L.detail?` · HDR 色缓冲`:``),CT&&(I.panel.open||mE?.isOpen()||[`paused`,`end`,`failed`].includes(yT))&&CT(0,!0)}I.connect({pause(){yT===`fly`&&SE(`paused`)},apply(e){e&&(oe=1,R=se=0),ce()}}),addEventListener(`resize`,ce),ce(),CT=(e,r=!1)=>{let i=function(){let e=(TT.ArrowRight||TT.KeyD||0)-(TT.ArrowLeft||TT.KeyA||0),t=(TT.ArrowUp||TT.KeyW||0)-(TT.ArrowDown||TT.KeyS||0);return hT.classList.toggle(`look`,yT===`ready`&&!!(ET||e||t)),{x:e||eE.x,y:t||eE.y,deploy:cE}}(),a;if(r&&sE)a=sE;else if(yT===`fly`&&!r){let t=Math.max(1,Math.ceil(e*100)),n=e/t;for(let e=0;e<t;e++)if($=Math.min(uE,$+n),bT+=n,(a=N($,bT,n,i,ST)).hit){TE(a);return}cE=!1}else bT+=e,a=N($,bT,e,i,ST);sE=a,tD(a),n.position.set(...a.pos),n.rotation.set(a.pitch,a.yaw,a.roll,`YXZ`),n.fov=a.fov+Math.max(0,1.24-n.aspect)*18,n.updateProjectionMatrix(),y.visible=$<16,b.visible=!y.visible&&nE!==3,x.visible=!y.visible&&nE===3;let o=y.visible?D:x.visible?w:O;return y.visible||re[+x.visible]($,L.detail),ie.update(n,o,L),o(n,bT,$),x.visible&&T(bT,a.pos[1],ae.height),ee(a,bT),ne($,nE),te($-29),A($),j($,nE),k(n,bT,$),Q(`where`).style.opacity=nE===3?0:wC(16.6,17.15,$)*wC(19.4,18.25,$),ae.draw(t,n,a,bT,ST||r||Math.abs($-16)<.3),r||vT?.update(a,yT===`ready`||$<0,!xT&&yT!==`paused`&&!document.hidden,e),gT.style.transform=`scaleX(`+Math.max(0,$/uE)+`)`,{g:a,scale:oe}},SE(`ready`),mE?.isOpen()&&CT(0,!0);let le=0,ue=0;function de(e){requestAnimationFrame(de);let t=le?Math.min(.18,(e-le)/1e3):0;le=e,I.panel.open||pE?.busy()||yT===`paused`||yT===`end`||yT===`failed`||document.hidden||(ue&&e-ue<1e3&&I.meter((e-ue)/1e3),ue=e,CT(t),yT!==`failed`&&($>=uE?SE(`end`):(R=t>.044?R+1:0,se=t<.023?se+1:0,!L.scale&&R>23&&oe>.67&&(oe-=.12,R=0,ce()),se>160&&oe<1&&(oe=Math.min(1,oe+.12),se=0,ce()))))}requestAnimationFrame(de)}().catch(e=>{console.error(e),Q(`load`).textContent=`山谷载入失败，请使用支持 WebGL 2 的浏览器重新打开。`});