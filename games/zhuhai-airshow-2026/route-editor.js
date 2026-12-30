(() => {
  window.createAirshowRouteEditor = function createAirshowRouteEditor({ canvas, scene, device, state, buildRoute, usePoints, statusMessage }) {
    const panel = document.getElementById('route-workshop');
    const meters = window.AirshowFlight.worldMeters;
    const maxPoints = 620;
    panel.innerHTML = `
      <div class="route-map-markers" aria-hidden="true"></div>
      <div class="route-workbench">
        <div class="route-editor-modes" role="group" aria-label="航线绘制方式">
          <button type="button" data-tool="sketch" aria-pressed="true">手绘</button>
          <button type="button" data-tool="waypoint" aria-pressed="false">航点</button>
        </div>
        <p class="route-editor-hint"></p>
        <div class="route-editor-values">
          <span><small>航长</small><output class="route-editor-length">—</output></span>
          <span><small>最高点</small><output class="route-editor-altitude">—</output></span>
          <span><small>急弯</small><output class="route-editor-risk">—</output></span>
        </div>
        <div class="route-point-selection" hidden>
          <output class="route-point-reading" aria-live="polite"></output>
          <button type="button" class="route-remove-point">删除航点</button>
        </div>
      </div>
    `;
    const content = panel.querySelector('.route-workbench');
    const overlay = panel.querySelector('.route-map-markers');
    const hint = panel.querySelector('.route-editor-hint');
    const length = panel.querySelector('.route-editor-length');
    const altitude = panel.querySelector('.route-editor-altitude');
    const risk = panel.querySelector('.route-editor-risk');
    const selection = panel.querySelector('.route-point-selection');
    const reading = panel.querySelector('.route-point-reading');
    const remove = panel.querySelector('.route-remove-point');
    const tools = [...panel.querySelectorAll('[data-tool]')];
    const nodes = [];
    const arrows = [];
    const scratch = new THREE.Vector3();
    const hitRadius = () => device.isMobile() ? 24 : 16;
    let tool = 'sketch';
    let selected = -1;
    let lastPoints = state.points;
    let drag = null;
    let dirty = true;
    let width = 0;
    let height = 0;
    const canEdit = () => state.drawing && !state.home && state.phase === 'idle';
    const worldPoint = (event, depth = state.depth) => {
      const { x, y } = device.toLocalPoint(event.clientX, event.clientY, canvas);
      return scene.drawPoint(x, y, depth);
    };

    function cancel() {
      if (!drag) return;
      const { id } = drag;
      drag = null;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      scene.setRoutePreview(null, []);
      dirty = true;
    }

    function sync() {
      panel.hidden = !canEdit();
      if (panel.hidden) {
        cancel();
        return;
      }
      if (lastPoints !== state.points) {
        selected = -1;
        lastPoints = state.points;
      }
      hint.textContent = tool === 'sketch' ? '拖动画出新航线，松手完成。' : '点空白延长，点线上插入，拖动可微调。';
      canvas.dataset.routeTool = tool;
      dirty = true;
    }

    function commit(points, index = -1) {
      usePoints(points);
      selected = index;
      dirty = true;
    }

    function removePoint() {
      if (!canEdit() || selected < 0 || drag) return;
      const next = state.points.slice();
      next.splice(selected, 1);
      commit(next, Math.min(selected, next.length - 1));
      if (!next.length) tools.find(button => button.dataset.tool === tool).focus({ preventScroll: true });
    }

    for (const button of tools) button.addEventListener('click', () => {
      cancel();
      tool = button.dataset.tool;
      for (const other of tools) other.setAttribute('aria-pressed', String(other === button));
      sync();
    });
    remove.addEventListener('click', removePoint);
    canvas.addEventListener('keydown', event => {
      if (canEdit() && selected >= 0 && event.key === 'Delete') {
        removePoint();
        event.preventDefault();
      }
    });

    function shownIndices(points) {
      const stride = Math.max(1, Math.ceil(points.length / 20));
      return points.map((_, i) => i).filter(i => i === points.length - 1 || i === selected || i % stride === 0);
    }

    function hitWaypoint(point) {
      const near = hitRadius();
      const closest = shownIndices(state.points).flatMap(index => {
        const screen = scene.projectRoutePoint(state.points[index]);
        if (!screen) return [];
        const distance = Math.hypot(screen.x - point.x, screen.y - point.y);
        return distance < near ? [{ index, distance }] : [];
      }).sort((a, b) => a.distance - b.distance);
      // 闭合图案的首尾可能重合，连续点按可切换要编辑的航点。
      return closest.find(hit => hit.index !== selected && hit.distance < closest[0].distance + 2)?.index
        ?? closest[0]?.index ?? -1;
    }

    function insertion(point) {
      const curve = state.route?.curve;
      if (!curve || curve.points.length !== state.points.length) return null;
      const samples = curve.getPoints(Math.min(430, Math.max(32, state.points.length * 8)));
      const screen = samples.map(scene.projectRoutePoint);
      let best = hitRadius();
      let match = null;
      for (let i = 1; i < screen.length; i++) {
        const a = screen[i - 1];
        const b = screen[i];
        if (!a || !b) continue;
        const x = b.x - a.x;
        const y = b.y - a.y;
        const area = x * x + y * y;
        if (area < .001) continue;
        const step = THREE.MathUtils.clamp(((point.x - a.x) * x + (point.y - a.y) * y) / area, 0, 1);
        const error = Math.hypot(a.x + x * step - point.x, a.y + y * step - point.y);
        if (error >= best) continue;
        best = error;
        // getPoint() 的参数等分控制点之间的曲线段，插入索引与对应弧段一致。
        const u = (i - 1 + step) / (screen.length - 1);
        const index = Math.min(state.points.length - 1, 1 + Math.floor(u * (state.points.length - 1)));
        match = { index, depth: THREE.MathUtils.lerp(samples[i - 1].z, samples[i].z, step) };
      }
      return match;
    }

    function pointerDown(event, touchDrawing) {
      if (!canEdit() || event.button !== 0 || event.isPrimary === false || drag) return false;
      const screen = device.toLocalPoint(event.clientX, event.clientY, canvas);
      if (tool === 'waypoint' && !touchDrawing) {
        const index = hitWaypoint(screen);
        if (index >= 0) {
          selected = index;
          const original = state.points[index];
          const anchor = worldPoint(event, original.z);
          if (anchor) drag = { id: event.pointerId, points: state.points.slice(), index, original, anchor, changed: false };
        } else if (state.points.length < maxPoints) {
          const insert = insertion(screen);
          const point = worldPoint(event, insert?.depth);
          if (point && !state.points.some(other => other.distanceToSquared(point) < .0625)) {
            const addAt = insert?.index ?? state.points.length;
            const amended = state.points.slice();
            amended.splice(addAt, 0, point);
            commit(amended, addAt);
          }
        }
      } else {
        const point = worldPoint(event);
        if (point) drag = { id: event.pointerId, points: [point], index: -1 };
      }
      if (drag) canvas.setPointerCapture(event.pointerId);
      if (event.pointerType !== 'touch') canvas.focus({ preventScroll: true });
      dirty = true;
      event.preventDefault();
      return true;
    }

    function grow(event) {
      if (drag.points.length >= maxPoints) return;
      const point = worldPoint(event);
      if (point && point.distanceToSquared(drag.points.at(-1)) >= .12) drag.points.push(point);
    }

    function moveWaypoint(event) {
      const point = worldPoint(event, drag.original.z);
      if (!point) return;
      point.sub(drag.anchor).add(drag.original);
      point.x = THREE.MathUtils.clamp(point.x, -48, 48);
      point.y = THREE.MathUtils.clamp(point.y, .35, 43);
      drag.points[drag.index] = point;
      drag.changed = point.distanceToSquared(drag.original) > .015;
    }

    function pointerMove(event) {
      if (drag?.id !== event.pointerId) return false;
      if (drag.index >= 0) moveWaypoint(event);
      else {
        const samples = event.getCoalescedEvents?.() || [];
        for (const sample of samples.length ? samples : [event]) grow(sample);
      }
      dirty = true;
      return true;
    }

    function simplifyStroke(points) {
      const keep = new Set([0, points.length - 1]);
      const spans = [[0, points.length - 1]];
      const line = new THREE.Vector3();
      while (spans.length) {
        const [first, last] = spans.pop();
        line.subVectors(points[last], points[first]);
        const squared = line.lengthSq();
        let maxError = .24 ** 2;
        let split = -1;
        for (let i = first + 1; i < last; i++) {
          scratch.subVectors(points[i], points[first]);
          const along = squared ? THREE.MathUtils.clamp(scratch.dot(line) / squared, 0, 1) : 0;
          const error = scratch.addScaledVector(line, -along).lengthSq();
          if (error <= maxError) continue;
          maxError = error;
          split = i;
        }
        if (split < 0) continue;
        keep.add(split);
        spans.push([first, split], [split, last]);
      }
      return points.filter((_, i) => keep.has(i));
    }

    function finish(event, canceled = false) {
      if (drag?.id !== event.pointerId) return null;
      if (!canceled) pointerMove(event);
      const { points, index, changed } = drag;
      cancel();
      if (canceled) return { completedSketch: false };
      if (index >= 0) {
        if (changed) commit(points, index);
      } else {
        const track = simplifyStroke(points);
        if (points.length >= 3 && buildRoute(track)) {
          commit(track);
          statusMessage();
          return { completedSketch: true };
        }
        statusMessage('请拖长一些，再松开完成航线。');
      }
      return { completedSketch: false };
    }

    function setMarker(buffer, index, className) {
      if (!buffer[index]) {
        const node = document.createElement('span');
        node.className = className;
        overlay.append(node);
        buffer.push(node);
      }
      return buffer[index];
    }

    function place(node, screen) {
      node.hidden = !screen;
      if (screen) {
        node.style.left = screen.x + 'px';
        node.style.top = screen.y + 'px';
      }
    }

    function drawOverlay(points, route) {
      const indices = shownIndices(points);
      indices.forEach((index, i) => {
        const node = setMarker(nodes, i, 'route-map-point');
        node.textContent = index === 0 ? '起点' : index === points.length - 1 ? '终点' : String(index + 1).padStart(2, '0');
        node.dataset.role = index === 0 ? 'start' : index === points.length - 1 ? 'finish' : 'node';
        node.dataset.selected = String(index === selected);
        node.dataset.label = String(tool === 'waypoint' || index === 0 || index === points.length - 1);
        place(node, scene.projectRoutePoint(points[index]));
      });
      for (let i = indices.length; i < nodes.length; i++) nodes[i].hidden = true;
      const count = route ? Math.min(7, Math.floor(route.length / 13)) : 0;
      for (let i = 0; i < count; i++) {
        const u = (i + .5) / count;
        const point = scene.projectRoutePoint(route.curve.getPointAt(u));
        const ahead = scene.projectRoutePoint(route.curve.getPointAt(Math.min(1, u + .006)));
        const arrow = setMarker(arrows, i, 'route-map-arrow');
        place(arrow, point && ahead ? point : null);
        if (point && ahead) arrow.style.setProperty('--route-direction', Math.atan2(ahead.y - point.y, ahead.x - point.x) + 'rad');
      }
      for (let i = count; i < arrows.length; i++) arrows[i].hidden = true;
    }

    function frame() {
      if (panel.hidden) return;
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const optionsOpen = !document.getElementById('flight-options').hidden;
      content.hidden = optionsOpen;
      if (!dirty && w === width && h === height) return;
      width = w;
      height = h;
      dirty = false;
      const points = drag?.points ?? state.points;
      const sketched = drag?.index === -1;
      // 手绘预览使用松手提交时的同一条曲线，航门随草稿更新。
      const controls = sketched ? simplifyStroke(points) : points;
      const ready = drag ? buildRoute(controls) : state.route;
      if (drag) scene.setRoutePreview(ready, points);
      const distance = ready?.length ?? points.slice(1).reduce((total, point, i) => total + point.distanceTo(points[i]), 0);
      const highest = ready?.maxY ?? Math.max(0, ...points.map(point => point.y));
      length.textContent = distance ? (distance * meters / 1000).toFixed(2) + ' km' : '—';
      altitude.textContent = points.length ? Math.round(highest * meters) + ' m' : '—';
      risk.textContent = ready ? ready.risks.length + ' 处' : '—';
      risk.dataset.alert = String(Boolean(ready?.risks.length));
      const current = tool === 'waypoint' && points[selected];
      selection.hidden = !current;
      remove.disabled = !current || Boolean(drag);
      if (current) reading.textContent = '航点 ' + (selected + 1) + ' · ' + Math.round(current.y * meters) + ' m';
      drawOverlay(points, ready);
    }

    return { sync, cancel, frame, pointerDown, pointerMove, finish, isDragging: () => Boolean(drag) };
  };
})();
