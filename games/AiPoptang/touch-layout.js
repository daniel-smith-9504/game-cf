// The same DOM buttons are used for preview and play. Positions are fractions
// of the safe landscape area, independent of canvas density and 3D quality.
window.createGardenTouchLayout = function (stage, commit) {
  'use strict';
  const by = id => document.getElementById(id);
  const names = {stick:'移动摇杆', plant:'放置泡泡', aim:'瞄准', 'view-mode':'切换视角', pause:'暂停'};
  const ids = Object.keys(names);
  const thumbs = ['stick','plant','aim'];
  const editor = by('touch-editor'), tools = by('layout-tools'), toggle = by('layout-toggle');
  const size = by('layout-size'), opacity = by('layout-opacity');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const inside = (v, a, b) => Number.isFinite(v) && v >= a && v <= b;
  const px = n => n + 'px';
  const round = value => Math.round(value * 10000) / 10000;
  let saved = {}, draft = null, selected = 'stick', drag = null;
  let base, boxes, reserved, width, height, originX, originY, styled = false;
  const rotated = () => stage.parentElement.hasAttribute('data-rotated');

  function decode(text) {
    if (!text || text.length > 1024) return {};
    try {
      const data = JSON.parse(text);
      if (data?.version !== 1) return {};
      const result = data.flip === true ? {flip:true} : {};
      for (const id of ids) {
        const record = data[id];
        if (!record) continue;
        const item = {};
        if (inside(record.x, 0, 1) && inside(record.y, 0, 1)) {
          item.x = record.x;
          item.y = record.y;
        }
        if (inside(record.size, 80, 150) && record.size !== 100) item.size = record.size;
        if (inside(record.opacity, 35, 100) && record.opacity !== 100) item.opacity = record.opacity;
        if (Object.keys(item).length) result[id] = item;
      }
      return result;
    } catch (_) { return {}; }
  }

  function clearStyles() {
    if (!styled) return;
    for (const id of ids) {
      const style = by(id).style;
      for (const prop of ['left','top','right','bottom','width','height','font-size','opacity']) {
        style.removeProperty(prop);
      }
    }
    styled = false;
  }

  // Read the game's responsive CSS only on entry, rotation and camera changes.
  // The drag path uses these cached values, never a per-frame layout observer.
  function measure() {
    clearStyles();
    stage.setAttribute('data-measure-touch','');
    const pad = by('touch-controls');
    width = pad.clientWidth;
    height = pad.clientHeight;
    originX = pad.offsetLeft;
    originY = pad.offsetTop;
    base = {};
    for (const id of ids) {
      const el = by(id), local = thumbs.includes(id);
      const w = el.offsetWidth, h = el.offsetHeight;
      base[id] = {
        w, h, font:parseFloat(getComputedStyle(el).fontSize),
        x:el.offsetLeft + w/2 - (local ? 0 : originX),
        y:el.offsetTop + h/2 - (local ? 0 : originY)
      };
    }
    stage.removeAttribute('data-measure-touch');
    // Mirror the compact Godot HUD, including the Toy container's own exit area.
    const unit = Math.min(width/800, height/430);
    const left = Math.max(12*unit, window.TokenGardenHost.headerLeftRatio * width);
    const map = {x:left + 66*unit, y:97*unit, w:132*unit, h:170*unit};
    const em = clamp(Math.min(width / 49, height / 25), 11, 20);
    const clockW = Math.max(184*unit, 8*em);
    reserved = [map, {x:width/2,y:1.65*em,w:clockW,h:3.3*em}];
    if (draft) {
      editor.style.fontSize = px(em);
      Object.assign(by('layout-map').style,{
        left:px(left), top:px(12*unit), width:px(map.w), height:px(map.h)
      });
    }
  }

  // Rectangles include the actual hit boxes. If the desired center is blocked,
  // the nearest legal point lies on a screen edge or an obstacle edge.
  function fit(rect, obstacles) {
    const gap = 6;
    const minX = rect.w/2 + gap, minY = rect.h/2 + gap;
    const limitX = x => clamp(x,minX,width-minX), limitY = y => clamp(y,minY,height-minY);
    const x = limitX(rect.x), y = limitY(rect.y);
    const blocked = (a,b) => obstacles.some(o =>
      Math.abs(o.x-a) < (o.w+rect.w)/2 + gap && Math.abs(o.y-b) < (o.h+rect.h)/2 + gap);
    if (!blocked(x,y)) return {...rect,x,y};
    const xs = [x], ys = [y];
    for (const o of obstacles) {
      const dx = (o.w+rect.w)/2 + gap + .1, dy = (o.h+rect.h)/2 + gap + .1;
      xs.push(limitX(o.x-dx),limitX(o.x+dx));
      ys.push(limitY(o.y-dy),limitY(o.y+dy));
    }
    let best = null, dist = Infinity;
    for (const a of xs) for (const b of ys) {
      const cost = (a-x)**2 + (b-y)**2;
      if (cost >= dist || blocked(a,b)) continue;
      best = {...rect,x:a,y:b};
      dist = cost;
    }
    return best;
  }

  function target(id, layout) {
    const def = base[id], item = layout[id] || {};
    const flip = layout.flip && thumbs.includes(id);
    const scale = (item.size || 100) / 100;
    const x = item.x == null ? (flip ? width-def.x : def.x) : width*item.x;
    const y = item.y == null ? def.y : height*item.y;
    return {x,y, w:Math.round(def.w*scale),h:Math.round(def.h*scale)};
  }

  function paint(id, rect, layout) {
    const local = thumbs.includes(id), item = layout[id] || {};
    const el = by(id), font = base[id].font * rect.h / base[id].h;
    Object.assign(el.style,{
      left:px(rect.x - rect.w/2 + (local ? 0 : originX)), right:'auto',
      top:px(rect.y - rect.h/2 + (local ? 0 : originY)), bottom:'auto',
      width:px(rect.w), height:px(rect.h), fontSize:px(font),
      opacity:String((item.opacity || 100)/100)
    });
    styled = true;
  }

  function arrange() {
    const layout = draft || saved;
    boxes = {};
    // Give untouched controls priority when the phone's aspect ratio changes.
    const free = ids.filter(id => !layout[id]?.size && layout[id]?.x == null);
    const order = [...free, ...ids.filter(id => !free.includes(id))];
    const obstacles = reserved.slice();
    for (const id of order) {
      const rect = target(id,layout);
      let placed = fit(rect,obstacles);
      // Very short views can fit the usual buttons but not five enlarged ones.
      if (!placed) placed = fit({...rect,w:base[id].w,h:base[id].h},obstacles);
      if (!placed) placed = fit(rect,Object.values(boxes)) || base[id];
      boxes[id] = placed;
      obstacles.push(placed);
      paint(id,placed,layout);
    }
  }

  function apply() {
    drag = null;
    editor.removeAttribute('data-dragging');
    if (!draft && (stage.dataset.touch !== 'true' || !Object.keys(saved).length || !window.TokenGardenHost.touchLayoutAvailable ||
        !['play','outro'].includes(stage.dataset.screen))) {
      clearStyles();
      return;
    }
    measure();
    if (width && height) arrange();
    if (draft) refresh();
  }

  function updateRange(el,value) {
    el.value = value;
    el.nextElementSibling.textContent = value + '%';
    el.setAttribute('aria-valuetext',value + '%');
    el.style.setProperty('--pos',(value-el.min)/(el.max-el.min)*100 + '%');
  }
  function refresh() {
    for (const id of ids) by(id).toggleAttribute('data-chosen',id === selected);
    by('layout-selected').textContent = names[selected];
    updateRange(size,draft[selected]?.size || 100);
    updateRange(opacity,draft[selected]?.opacity || 100);
  }
  function expand(open) {
    tools.hidden = !open;
    toggle.setAttribute('aria-expanded',String(open));
    toggle.querySelector('span').textContent = open ? '按键布局' : '展开设置';
  }
  function adjust(el) {
    if (!draft) return;
    const value = Number(el.value), item = draft[selected] || {};
    if (el === opacity) {
      item.opacity = value;
    } else {
      const old = boxes[selected], def = base[selected];
      const next = fit({...old,w:Math.round(def.w*value/100),h:Math.round(def.h*value/100)}, others());
      if (!next) return refresh();
      item.size = value;
      if (old.x !== next.x || old.y !== next.y) {
        item.x = round(next.x/width);
        item.y = round(next.y/height);
      }
      boxes[selected] = next;
    }
    draft[selected] = item;
    paint(selected,boxes[selected],draft);
    updateRange(el,value);
  }
  function others() {
    return [...reserved,...ids.filter(id => id !== selected).map(id => boxes[id])];
  }

  // Pointer coordinates are in screen axes. The Toy portrait preview turns
  // the entire landscape stage clockwise, including the slider tracks.
  function track(event) {
    const el = drag.range;
    const offset = drag.turn ? event.clientY-drag.rect.top : event.clientX-drag.rect.left;
    const length = drag.turn ? drag.rect.height : drag.rect.width;
    const fraction = clamp((offset-drag.radius)/(length-2*drag.radius),0,1);
    const value = Number(el.min) + Math.round(fraction*(el.max-el.min)/el.step)*el.step;
    if (+el.value !== value) {
      el.value = value;
      adjust(el);
    }
  }
  function down(event) {
    if (!draft || event.button !== 0) return;
    const el = event.currentTarget;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (drag) return;
    try { el.setPointerCapture(event.pointerId); } catch (_) {}
    drag = {id:event.pointerId, turn:rotated(), startX:event.clientX, startY:event.clientY};
    if (el === size || el === opacity) {
      drag.range = el;
      drag.rect = el.getBoundingClientRect();
      drag.radius = parseFloat(getComputedStyle(el).fontSize)*.74;
      track(event);
    } else {
      selected = el.id;
      drag.initial = boxes[selected];
      drag.obstacles = others();
      refresh();
    }
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (drag.range) return track(event);
    const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
    if (!drag.moved && dx*dx+dy*dy < 16) return;
    if (!drag.moved) {
      drag.moved = true;
      editor.setAttribute('data-dragging','');
    }
    const first = drag.initial;
    const rect = fit({...first,x:first.x+(drag.turn ? dy : dx),y:first.y+(drag.turn ? -dx : dy)},drag.obstacles);
    if (rect) {
      boxes[selected] = rect;
      paint(selected,rect,draft);
    }
  }
  function end(event) {
    if (!drag || (event.pointerId != null && event.pointerId !== drag.id)) return;
    const last = drag;
    drag = null;
    editor.removeAttribute('data-dragging');
    if (last.range) return;
    if (event.type !== 'pointerup' && event.type !== 'touchend') {
      boxes[selected] = last.initial;
      paint(selected,last.initial,draft);
    } else if (last.moved) {
      const {x,y} = boxes[selected];
      draft[selected] = {...draft[selected], x:round(x/width),y:round(y/height)};
      const el = by(selected).getBoundingClientRect(), panel = tools.getBoundingClientRect();
      if (el.left < panel.right && el.right > panel.left && el.top < panel.bottom && el.bottom > panel.top) expand(false);
    } else expand(true);
  }

  function close(save, notify = true) {
    if (!draft) return false;
    listen(false);
    if (save) saved = decode(JSON.stringify({version:1,...draft}));
    draft = drag = null;
    for (const id of ids) by(id).removeAttribute('data-chosen');
    stage.removeAttribute('data-edit-touch');
    editor.hidden = true;
    by('canvas').removeAttribute('inert');
    by('announcement').textContent = '游戏设置';
    apply();
    if (notify) {
      by('canvas').focus({preventScroll:true});
      commit(save, save && Object.keys(saved).length ? JSON.stringify({version:1,...saved}) : '');
    }
    return true;
  }

  function key(event) {
    event.stopImmediatePropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      if (!event.repeat) close(false);
    }
  }
  function contacts(event) {
    // Some embedded browsers swallow pointerup when the second finger lifts.
    // A fresh primary contact also recovers from an interrupted native gesture.
    if (event.type === 'pointerdown') {
      if (event.isPrimary && event.pointerType === 'touch' && drag) end({type:'pointercancel'});
    } else if (!event.touches.length) end(event);
  }
  function listen(on) {
    const method = on ? 'addEventListener' : 'removeEventListener';
    for (const el of [...ids.map(by),size,opacity]) el[method]('pointerdown',down,true);
    window[method]('pointermove',move,true);
    window[method]('keydown',key,true);
    window[method]('blur',end);
    for (const type of ['pointerdown','touchend','touchcancel']) window[method](type,contacts,true);
    for (const type of ['pointerup','pointercancel','lostpointercapture']) window[method](type,end,true);
  }
  for (const el of [size,opacity]) el.addEventListener('input',() => adjust(el));
  // A WebView may omit click immediately after a drag. Finish on a release
  // inside the button, and reserve click for keyboard / accessibility input.
  function command(button, run) {
    let pointer = null;
    button.onpointerdown = event => {
      if (!event.isPrimary || event.button !== 0 || drag) return;
      event.preventDefault();
      pointer = event.pointerId;
      try { button.setPointerCapture(pointer); } catch (_) {}
    };
    button.onpointercancel = button.onlostpointercapture = event => {
      if (pointer === event.pointerId) pointer = null;
    };
    button.onpointerup = event => {
      if (pointer !== event.pointerId) return;
      pointer = null;
      const r = button.getBoundingClientRect();
      if (draft && !drag && inside(event.clientX,r.left,r.right) && inside(event.clientY,r.top,r.bottom)) run();
    };
    button.onclick = event => {
      if (draft && !drag && (!window.PointerEvent || (!event.detail && !event.pointerType))) run();
    };
  }
  command(toggle, () => expand(tools.hidden));
  command(by('layout-flip'), () => {
    draft.flip = !draft.flip;
    for (const id of thumbs) if (draft[id]?.x != null) draft[id].x = round(1-draft[id].x);
    arrange();
    refresh();
  });
  command(by('layout-reset'), () => {
    draft = {};
    arrange();
    refresh();
  });
  command(by('layout-save'), () => close(true));
  command(by('layout-cancel'), () => close(false));

  return {
    restore(text) { saved = decode(text); },
    get custom() { return styled && !draft; },
    open() {
      if (draft || stage.dataset.screen !== 'settings' || stage.dataset.touch !== 'true') return false;
      draft = JSON.parse(JSON.stringify(saved));
      selected = 'stick';
      stage.setAttribute('data-edit-touch','');
      by('canvas').setAttribute('inert','');
      by('announcement').textContent = '手机按键布局';
      editor.style.setProperty('--layout-scene','url(' + JSON.stringify(by('boot-scene').src) + ')');
      editor.hidden = false;
      listen(true);
      expand(true);
      apply();
      return true;
    },
    cancel() { return close(false,false); },
    apply
  };
};
