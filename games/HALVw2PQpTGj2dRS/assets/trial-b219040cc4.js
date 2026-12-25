// Both renderers share these rules. A save file contains city data only.
const CityTrial = (() => {
  const tabs = new Set(['doze','road','zone']);
  const basic = t => !t || t.k === 'doze' ||
    (t.k === 'road' && (t.id === 1 || t.id === 2)) ||
    (t.k === 'zone' && [0,1,4,7].includes(t.id));
  function lock(b, locked = true) {
    b.classList.toggle('city-locked', locked);
    if (locked) b.setAttribute('aria-description','三连并关注作者后解锁');
    else b.removeAttribute('aria-description');
  }
  function speed(g, value) {
    if (value < 2 || CityToy.full) g.speed = value;
    else CityToy.require(g, () => { g.speed = value; });
  }
  function entered(g) {
    if (CityToy.full) return;
    g.ls = 1;
    g.speed = Math.min(g.speed, 1);
    g.sim.disaster = false;
  }
  function install(g, sg, toTitle) {
    const ui = g.ui;
    const badge = el('button', 'btn y', '基础试玩 · 三连并关注解锁');
    badge.id = 'city-trial';
    badge.onclick = () => CityToy.require(g, () => {});
    $('#left').prepend(badge);
    function markCards() {
      if (!ui.tab) return;
      for (const {b,tool} of ui.cards || []) lock(b, !CityToy.full && !basic(tool));
    }
    function paint() {
      const limited = !CityToy.full;
      ui.root.classList.toggle('city-limited',limited);
      badge.classList.toggle('hide',!limited);
      for (const b of $$('#tabs button')) lock(b, limited && !tabs.has(b.dataset.t));
      for (const b of $$('#b-city,#b-money,#b-pop,#b-rci,#b-sky,#b-photo,#m-ly,#spd [data-s="2"],#spd [data-s="3"]')) lock(b,limited);
      markCards();
    }

    // Check the target action even if it came from a shortcut or another panel.
    // Only resume navigation and selection. Don't replay a map edit automatically.
    function protect(obj, name, allowed, resume = true) {
      const original = obj[name].bind(obj);
      obj[name] = (...args) => {
        if (CityToy.full || allowed?.(...args)) return original(...args);
        CityToy.require(g, () => {
          if (resume && !sg.signal.aborted && CityToy.full) return original(...args);
        });
        return false;
      };
    }
    const open = ui.openTab.bind(ui);
    ui.openTab = id => {
      if (id && !CityToy.full && !tabs.has(id)) return CityToy.require(g, () => ui.openTab(id));
      open(id);
      markCards();
      if (!CityToy.full && id) ui.tipRaw(id === 'road' ?
        '试玩可铺土路和街道。按住拖动修路。' :
        '试玩可划低密住宅、低密商业和轻工业。沿路拖出一片区域。');
    };
    // Cards can run callbacks independently of setTool, including rail and buildings.
    $('#cards').addEventListener('click', e => {
      const b = e.target.closest('.card.city-locked');
      if (CityToy.full || !b) return;
      e.stopImmediatePropagation();
      CityToy.require(g, () => { if (b.isConnected && ui.tab) b.click(); });
    }, {capture:true, signal:sg.signal});
    protect(g,'setTool',basic);
    protect(g,'commitPath', t => t?.k === 'road' && basic(t), false);
    protect(g,'commitZone', t => t?.k === 'zone' && basic(t), false);
    for (const name of ['placeAt','commitBrush','commitOne','toolAct','copyArea','pasteAt','areaEnd','paintAt','expand']) protect(g,name,null,false);
    for (const name of ['rename','budget','status','policy','layers','sky','photoOn','workshop','finder','ride','dshow','blimp']) protect(ui,name);
    protect(ui,'setLayer', k => !k);
    protect(g.drive,'start');
    protect(g.plan,'open');
    protect(g.cross,'open');
    protect(g.ev,'launch',null,false);
    protect(g.ev,'trigger',null,false);
    // Keep single taps on empty ground and double-tap zoom unobstructed.
    const select = g.select.bind(g);
    g.select = b => {
      if (!CityToy.full && b) {
        if (b.tile && !g.w.road[b.tile.i]) return select(null);
        return CityToy.require(g, () => select(b));
      }
      return select(b);
    };
    const menu = ui.menu.bind(ui);
    ui.menu = () => {
      menu();
      if (CityToy.full) return;
      for (const b of $$('#modal .grid button')) {
        if (['新建城市','城市政策','扩建土地'].includes(b.textContent)) lock(b);
      }
      for (const b of $$('#modal .opt:last-of-type button')) lock(b);
    };
    addEventListener('city-access-change', () => {
      if (!CityToy.full) {
        if (ui.modalK && ui.modalK !== 'citytoy') ui.shut();
        if (g.mode === 'photo') $('#photo .btn.w')?.click();
      }
      if (g.mode === 'play' && !g.busy && !CityToy.full) {
        if (g.saveSlot !== 'trial') {
          // toTitle saves to the original slot. Never replace the trial with a full city.
          toTitle(g);
        } else {
          g.drive.stop();
          if (g.rideOn) ui.unride(1);
          g.page?.close(); g.cross.close(); g.ov.clear();
          ui.openTab(null); g.setTool(null); g.select(null); ui.setLayer(null);
          g.undoS = []; g.follow = null;
          entered(g);
        }
      }
      paint();
      if (g.mode === 'title') g.SH.cur?.onStore();
      else if (g.mode === 'play' && !g.busy) ui.refresh(true);
    },sg);
    paint();
  }
  return {install,entered,lock,speed};
})();
