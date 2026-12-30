// Common UI for the two renderers. Entering a protected city always goes
// through the same guard, including JSON import, restore, and quick travel.
const CityUI = (() => {
  function title(g, enter, start) {
    const box = $('#menu'), store = g.store;
    const list = store.list();
    const full = CityToy.full;
    box.textContent = '';
    box.classList.add('city-menu');
    $('#sub').textContent = full ? (CityToy.offline ? '模拟核验通过' : '四项已核验') + ' · 全部玩法已开放' :
      '基础试玩 · 修路、划区、拆除';
    const add = (name, color, id, click, wide = false) => {
      const b = el('button','btn p ' + color + (wide ? ' wide' : ''));
      b.textContent = name; b.id = id;
      if (!full && ['city-new','city-xian','city-tokyo'].includes(id)) CityTrial.lock(b);
      b.addEventListener('click', () => {g.snd.boot(); g.sfx('click'); click();});
      box.appendChild(b);
    };
    async function load(slot) {
      const o = await store.load(slot);
      if (!o) return g.ui.toast('存档暂时无法读取，请打开存档页');
      return enter(g, () => g.deserialize(o), slot);
    }
    const go = fn => () => CityToy.require(g, fn);
    if (full && list.auto) add('继续 · ' + list.auto.name, 'y', 'city-continue', go(() => load('auto')), true);
    if (!full) add(list.auto ? '三连并关注 · 继续城市' : '三连并关注 · 解锁全部','y','city-access',
      go(() => list.auto ? load('auto') : g.ui.newCity()), true);
    add(list.trial ? (full ? '继续小镇' : '继续试玩') : (full ? '接手小镇' : '基础试玩'), full ? '' : 'g', 'city-demo', () => {
      if (list.trial) return load('trial');
      return enter(g, () => {
        g.custom = []; g.bps = [];
        g.newCity({creative:true,start:'town',kind:'river',N:64,seed:7,name:'晴岚镇',disaster:false,slot:'trial'});
      },'trial');
    });
    add('新建城市', full ? 'y' : '', 'city-new', go(() => g.ui.newCity()));
    for (const [k,n] of [['xian','去西安'],['tokyo','去东京']]) {
      add(n,'','city-' + k, go(() => start(g, {creative:true,start:k,name:TPL[k].name,kind:'river',N:256,seed:1,disaster:false})));
    }
    add('存档 / 读档','w','city-saves', () => g.ui.saves());
    add('赞助','w','city-support', () => CityToy.support(g));
    add(g.other().replace(' 版',''),'w','city-switch', () => g.swap());
    add('操作说明','w','city-help', () => g.ui.help());
  }
  function saves(ui, enter) {
    const g = ui.g, st = g.store;
    const play = g.mode === 'play';
    if (play && !g.busy) g.autosave();
    const B = ui.modal('存档 / 读档','saves','640px');
    const sync = el('div','city-sync'), state = el('div'), status = el('span');
    state.append(el('b','',CityToy.offline ? '本机存档' : '哔哩哔哩云存档'),status);
    sync.appendChild(state); B.appendChild(sync);
    status.setAttribute('role','status');
    const rows = el('div','city-rows');
    const foot = el('div','acts');
    B.append(rows,foot);
    let busy = false;
    const button = CityToy.offline ? null : ui.btn(sync,'立即同步', async b => {
      if (busy) return;
      busy = b.disabled = true;
      await st.sync(true);
      busy = false; update();
    },'g');
    if (button) button.id = 'city-sync';
    function update() {
      if (!B.isConnected) return;
      if (button) button.disabled = busy || !!st.running;
      status.textContent = st.status + (st.localError ? ' · 本机空间不足，请导出备份' : '');
      rows.textContent = '';
      const extras = Object.keys(st.idx).filter(k => /^backup\d+$/.test(k)).map(k => [k, '冲突备份 ' + k.slice(6)]);
      for (const [slot,n] of [...SLOTS,...extras]) {
        const m = st.idx[slot], trial = slot === 'trial', manual = /^s[1-5]$/.test(slot);
        if (trial && !m) continue;
        const row = el('div','city-row'), desc = el('div'), name = el('b'), detail = el('span');
        row.dataset.slot = slot;
        desc.append(name,detail); row.appendChild(desc);
        name.textContent = m ? n + ' · ' + m.name : n;
        detail.textContent = m ? fmtNum(m.pop) + ' 人 · ' + new Date(m.t).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}) +
          (m.cloud ? ' · 已同步' : m.volatile ? ' · 仅本次' : ' · 本机') : '空';
        const confirm = (b, word) => {
          if (b.dataset.confirm) return true;
          b.dataset.confirm = '1'; b.textContent = word;
          return false;
        };
        const full = fn => () => CityToy.require(g, fn);
        if (CityToy.full && play && manual) ui.btn(row,m ? '覆盖' : '存到这里', b => {
          if (!CityToy.full) return CityToy.require(g, () => ui.saves());
          if (m && !confirm(b,'确认覆盖')) return;
          if (st.save(slot,g.serialize(),true)) ui.toast('已保存到本机' + n);
          update();
        });
        if (m) {
          const load = async () => {
            const o = await st.load(slot);
            if (!o) return ui.toast('这个存档读不出来');
            ui.shut();
            enter(g, () => g.deserialize(o), trial ? 'trial' : 'auto');
          };
          const read = ui.btn(row,'读取',trial ? load : full(load),'g');
          if (!trial && !CityToy.full) CityTrial.lock(read);
          if ((CityToy.full || trial) && slot !== 'auto' && !(trial && play && g.saveSlot === 'trial')) ui.btn(row,'删除', b => {
            if (!trial && !CityToy.full) return;
            if (!confirm(b, m.cloud ? '两端删除？' : '确定删？')) return;
            st.del(slot);
          },'r');
        }
        rows.appendChild(row);
      }
    }
    st.update = update;
    ui.onShut = () => {if (st.update === update) st.update = null;};
    update();
    if (play) ui.btn(foot,'导出为文件',async () => {
      const s = JSON.stringify(g.serialize());
      if (!await saveFile(g.w.name + '.json',s)) {
        const ta = el('textarea'); ta.rows = 4; ta.value = s; B.appendChild(ta); ta.select();
        ui.toast('这里不能下载，存档码在下方，复制保存即可');
      }
    });
    const f = el('input'); f.type = 'file'; f.accept = '.json,.txt'; f.id = 'f-imp'; f.hidden = true;
    B.appendChild(f);
    const imp = ui.btn(foot, '从文件导入', () => {
      if (!CityToy.full) return CityToy.require(g, () => ui.saves());
      f.click();
    });
    if (!CityToy.full) CityTrial.lock(imp);
    f.addEventListener('change', async () => {
      try {
        const file = f.files[0];
        if (!file) return;
        if (file.size > 16 * 1024 * 1024) throw Error();
        const o = JSON.parse(await file.text());
        if (!B.isConnected || !CityArchive.valid(o)) throw Error();
        ui.shut(); await enter(g, () => g.deserialize(o), 'auto');
      } catch { ui.toast('存档格式不正确，请选择《我的城市》的存档文件'); }
    });
  }
  return {title,saves};
})();
