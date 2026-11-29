/* 设置（#/settings）：所有「玩家自己调」的东西的总入口。以后新的设置项都加成这里的一张卡片，不再到处零散地加按钮。
   现在有：推荐（进 #/rec 细调，这里能直接切方案、开关）、抽卡默认模式、云存档、账号、关于。 */
(function () {
  'use strict';
  const TS = (window.TS = window.TS || {});
  const U = () => TS.ui;

  function page(el) {
    const u = U(), pk = TS.pick, sc = pk.current(), p = pk.P(), dw = TS.state.dw || {};
    const follow = TS.follow && TS.follow.ok();
    el.innerHTML = `<div class="st">
      <div class="st-head"><h1>设置</h1><p>这里的设置都只影响你自己，跟着云存档走。</p></div>
      <section class="st-card">
        <div class="st-h"><span class="st-ic st-ic-rec"></span><div><b>推荐</b><small>首页「为你推荐」、抽卡、探索队列用的推荐。算法全公开，可以调出你自己的推荐方式</small></div><a class="btn-blue" href="#/rec">打开推荐设置</a></div>
        <div class="st-row"><span>智能推荐</span><label class="rs-sw sm"><input type="checkbox" id="stOn"${p.on ? ' checked' : ''}><i></i></label></div>
        <div class="st-row"><span>推荐方案</span><div class="st-schs">${pk.schemes().map((x) => `<button data-sch="${x.id}" class="${x.id === sc.id ? 'on' : ''}">${u.esc(x.n)}</button>`).join('')}</div></div>
      </section>
      <section class="st-card">
        <div class="st-h"><span class="st-ic st-ic-draw"></span><div><b>抽卡</b><small>点开抽卡时默认用哪种方式，抽卡页上也能随时切换</small></div><a class="btn-blue" href="#/draw">去抽卡</a></div>
        <div class="st-row"><span>默认方式</span><div class="rs-seg sm st-seg" style="--n:2"><button data-dmode="ai" class="${dw.mode !== 'rand' ? 'on' : ''}">智能推荐</button><button data-dmode="rand" class="${dw.mode === 'rand' ? 'on' : ''}">纯随机</button></div></div>
      </section>
      <section class="st-card">
        <div class="st-h"><span class="st-ic st-ic-cloud"></span><div><b>云存档</b><small>${follow ? '收藏、游玩记录、成就、推荐方案都会同步到你的 B 站账号' : '关注作者后开启，换设备也不丢'}</small></div><a class="btn-blue" data-gate="cloud">${follow ? '查看' : '开启'}</a></div>
        <div class="st-row"><span>状态</span><span class="st-v" id="cloudst">${follow ? u.esc(TS.cloud.status) : '未开启'}</span></div>
      </section>
      <section class="st-card">
        <div class="st-h"><span class="st-ic st-ic-me"></span><div><b>账号</b><small>${TS.follow && TS.follow.user ? u.esc(TS.follow.user.nickname) : '还没登录'}</small></div><a class="btn-blue" data-login>登录页</a></div>
      </section>
      <section class="st-card">
        <div class="st-h"><span class="st-ic st-ic-about"></span><div><b>关于</b><small>版本 ${u.esc(window.TS_VERSION || '')}</small></div><a class="btn-blue" href="#/about">打开</a></div>
      </section>
    </div>`;
    el.querySelector('#stOn').onchange = (e) => { pk.setParam('on', e.target.checked ? 1 : 0); TS.buzz(8); };
    el.querySelectorAll('[data-sch]').forEach((b) => (b.onclick = () => { pk.switchTo(b.dataset.sch); TS.buzz(8); page(el); }));
    el.querySelectorAll('[data-dmode]').forEach((b) => (b.onclick = () => { (TS.state.dw = TS.state.dw || {}).mode = b.dataset.dmode; TS.save(); TS.buzz(8); page(el); }));
  }

  TS.settings = { page };
})();
