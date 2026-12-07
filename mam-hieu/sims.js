/* ================= PHÒNG MÔ PHỎNG (2D canvas + 3D three.js) ================= */
(() => {
const H = {};
/* màu lấy từ token CSS (light-dark được trình duyệt giải ra qua phần tử dò) */
H.pal = () => {
  const p = document.createElement('i'); p.style.display = 'none'; document.body.appendChild(p);
  const get = v => { p.style.color = 'var(' + v + ')'; return getComputedStyle(p).color; };
  const o = { ink: get('--ink'), mute: get('--mute'), line: get('--line'), panel: get('--panel'), bg: get('--bg'), g: get('--g'), g2: get('--g2'), o: get('--o'), o2: get('--o2'), r: get('--r'), r2: get('--r2'), chip: get('--chip') };
  p.remove(); o.dark = (() => { const m = o.bg.match(/\d+/g); return m ? (+m[0] + +m[1] + +m[2]) < 300 : false; })();
  o.blue = o.dark ? '#6db3ff' : '#1f6fd1'; o.blue2 = o.dark ? 'rgba(109,179,255,.18)' : 'rgba(31,111,209,.12)';
  o.purple = o.dark ? '#c39bff' : '#7a3fd1'; o.yel = o.dark ? '#f2d14b' : '#c99a00';
  return o;
};
H.canvas = (el, aspect, minH, maxH) => {
  const c = document.createElement('canvas'); c.className = 'simcv'; el.appendChild(c);
  const ctx = c.getContext('2d'); const st = { c, ctx, W: 0, H: 0 };
  const fit = () => { const W = el.clientWidth || 300; const a = typeof aspect === 'function' ? aspect(W) : aspect; const Hh = Math.min(maxH || 9999, Math.max(minH, Math.round(W * a))); const d = window.devicePixelRatio || 1; c.width = W * d; c.height = Hh * d; c.style.width = W + 'px'; c.style.height = Hh + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); st.W = W; st.H = Hh; };
  fit(); const ro = new ResizeObserver(fit); ro.observe(el); st.stop = () => ro.disconnect(); return st;
};
/* đồng hồ chung của mọi hoạt hình: tốc độ người xem chọn × nhịp riêng của từng mô phỏng; tạm dừng thì dt = 0 nhưng vẫn vẽ lại để kéo thanh trượt vẫn thấy */
H.clock = (() => { let u = 1; try { const v = parseFloat(localStorage.getItem('mh_simtoc')); if (v > 0) u = v; else if (matchMedia('(prefers-reduced-motion: reduce)').matches) u = .5; } catch (e) {} return { user: u, pace: 1, paused: false, step: 0 }; })();
H.setSpeed = v => { H.clock.user = v; try { localStorage.setItem('mh_simtoc', String(v)); } catch (e) {} };
H.anim = fn => { let id, last = performance.now(), dead = false, vt = 0; const f = t => { if (dead) return; const raw = Math.max(0, Math.min(0.05, (t - last) / 1000)); last = t; const C = H.clock; let dt = C.paused ? 0 : raw * C.pace * C.user; if (C.paused && C.step > 0) { dt = Math.min(C.step, raw * C.pace); C.step -= dt; } vt += dt; if (!document.hidden) fn(dt, vt); id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { dead = true; cancelAnimationFrame(id); }; };
H.clamp = (x, a, b) => Math.max(a, Math.min(b, x));
H.lerp = (a, b, t) => a + (b - a) * t;
H.fmt = n => (Math.round(n * 10) / 10).toLocaleString('vi-VN');
/* điều khiển: thanh trượt, công tắc, nút chọn */
H.range = (id, label, min, max, step, val, unit) => `<div class="sctl"><label for="${id}">${label}</label><div class="srow"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"><output id="${id}o">${val}${unit ? ' ' + unit : ''}</output></div></div>`;
H.toggle = (id, label, on) => `<label class="inl sctl"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}> ${label}</label>`;
H.bindRange = (root, id, unit, f, fmtv) => { const i = root.querySelector('#' + id), o = root.querySelector('#' + id + 'o'); const upd = () => { o.textContent = (fmtv ? fmtv(+i.value) : (+i.value).toLocaleString('vi-VN')) + (unit ? ' ' + unit : ''); f && f(+i.value); }; i.oninput = upd; upd(); return () => +i.value; };
H.arrow = (ctx, x1, y1, x2, y2, col, w) => { const a = Math.atan2(y2 - y1, x2 - x1), h = 6 + (w || 2) * 1.5; ctx.strokeStyle = ctx.fillStyle = col; ctx.lineWidth = w || 2; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2 - Math.cos(a) * h * .6, y2 - Math.sin(a) * h * .6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x2 - h * Math.cos(a - .45), y2 - h * Math.sin(a - .45)); ctx.lineTo(x2 - h * Math.cos(a + .45), y2 - h * Math.sin(a + .45)); ctx.closePath(); ctx.fill(); };
H.text = (ctx, s, x, y, col, size, weight, align, base) => { ctx.fillStyle = col; ctx.font = `${weight || 500} ${size || 13}px "Be Vietnam Pro",system-ui,sans-serif`; ctx.textAlign = align || 'left'; ctx.textBaseline = base || 'alphabetic'; ctx.fillText(s, x, y); };
H.rrect = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
/* đường đi nhiều đoạn: tính điểm theo tỉ lệ độ dài */
H.path = pts => { const seg = []; let L = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(d); L += d; } return { pts, at: t => { let d = H.clamp(t, 0, 1) * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const k = seg[i] ? d / seg[i] : 0; return [H.lerp(pts[i][0], pts[i + 1][0], k), H.lerp(pts[i][1], pts[i + 1][1], k)]; } d -= seg[i]; } return pts[pts.length - 1]; } }; };
H.strokePath = (ctx, P, sx, sy, ox, oy, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); P.pts.forEach((p, i) => i ? ctx.lineTo(ox + p[0] * sx, oy + p[1] * sy) : ctx.moveTo(ox + p[0] * sx, oy + p[1] * sy)); ctx.stroke(); };
/* đồ thị đường đơn giản */
H.chart = (ctx, x, y, w, h, o) => {
  const P = o.pal; ctx.save();
  const X = v => x + (v - o.x0) / (o.x1 - o.x0) * w, Y = v => y + h - (v - o.y0) / (o.y1 - o.y0) * h;
  (o.bands || []).forEach(b => { ctx.fillStyle = b.c; ctx.fillRect(x, Y(Math.min(b.hi, o.y1)), w, Y(Math.max(b.lo, o.y0)) - Y(Math.min(b.hi, o.y1))); if (b.t) H.text(ctx, b.t, x + w - 4, Y(Math.min(b.hi, o.y1)) + 13, P.mute, 11, 500, 'right'); });
  ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
  (o.yt || []).forEach(v => { H.text(ctx, String(v), x - 5, Y(v) + 4, P.mute, 11, 500, 'right'); ctx.strokeStyle = P.line; ctx.setLineDash([2, 4]); ctx.beginPath(); ctx.moveTo(x, Y(v)); ctx.lineTo(x + w, Y(v)); ctx.stroke(); ctx.setLineDash([]); });
  (o.xt || []).forEach(([v, s]) => H.text(ctx, s, X(v), y + h + 15, P.mute, 11, 500, 'center'));
  (o.lines || []).forEach(L => { ctx.strokeStyle = L.c; ctx.lineWidth = L.w || 2.5; if (L.dash) ctx.setLineDash(L.dash); ctx.beginPath(); L.d.forEach(([a, b], i) => i ? ctx.lineTo(X(a), Y(H.clamp(b, o.y0, o.y1))) : ctx.moveTo(X(a), Y(H.clamp(b, o.y0, o.y1)))); ctx.stroke(); ctx.setLineDash([]); if (L.t) { const last = L.d[L.d.length - 1]; H.text(ctx, L.t, X(last[0]) - 4, Y(H.clamp(last[1], o.y0, o.y1)) - 6, L.c, 12, 600, 'right'); } });
  (o.marks || []).forEach(m => { ctx.strokeStyle = m.c; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(m.x), y); ctx.lineTo(X(m.x), y + h); ctx.stroke(); ctx.setLineDash([]); H.text(ctx, m.t, X(m.x) + 4, y + 12, m.c, 11, 600); });
  if (o.ylab) H.text(ctx, o.ylab, x, y - 6, P.mute, 11, 600);
  ctx.restore(); return { X, Y };
};
/* nạp three.js khi cần */
H.three = () => window.THREE ? Promise.resolve(window.THREE) : (H._tp || (H._tp = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'vendor/three.min.js'; s.onload = () => res(window.THREE); s.onerror = () => rej(new Error('Không nạp được bộ vẽ 3D')); document.head.appendChild(s); })));
/* khung 3D chung: xoay bằng kéo, phóng to bằng cuộn hoặc chụm hai ngón */
H.stage3d = (THREE, el, aspect, minH) => {
  const wrap = document.createElement('div'); wrap.className = 'sim3d'; el.appendChild(wrap);
  let renderer; try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch (e) { wrap.innerHTML = '<p class="note" style="padding:20px">Thiết bị này chưa bật được đồ hoạ 3D (WebGL).</p>'; return null; }
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); wrap.appendChild(renderer.domElement);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .1, 200);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.1)); const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(4, 8, 6); scene.add(dl);
  const labels = document.createElement('div'); labels.className = 'lbl3d'; wrap.appendChild(labels);
  const st = { scene, cam, renderer, wrap, rotY: -.5, rotX: .35, dist: 14, target: new THREE.Vector3(), W: 0, H: 0, lbls: [] };
  const fit = () => { const W = el.clientWidth || 300, Hh = Math.max(minH, Math.round(W * aspect)); renderer.setSize(W, Hh); cam.aspect = W / Hh; cam.updateProjectionMatrix(); st.W = W; st.H = Hh; };
  fit(); const ro = new ResizeObserver(fit); ro.observe(el);
  let drag = null, pinch = null; const cv = renderer.domElement; cv.style.touchAction = 'pan-y';
  const pts = new Map();
  cv.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); drag = [e.clientX, e.clientY, st.rotY, st.rotX]; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = [Math.hypot(a[0] - b[0], a[1] - b[1]), st.dist]; } });
  cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 2 && pinch) { const [a, b] = [...pts.values()]; st.dist = H.clamp(pinch[1] * pinch[0] / Math.max(10, Math.hypot(a[0] - b[0], a[1] - b[1])), st.minD || 6, st.maxD || 30); return; } if (drag && e.pointerType === 'mouse' ? e.buttons : drag) { st.rotY = drag[2] + (e.clientX - drag[0]) * .008; st.rotX = H.clamp(drag[3] + (e.clientY - drag[1]) * .006, -1.2, 1.2); } });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
  cv.addEventListener('wheel', e => { e.preventDefault(); st.dist = H.clamp(st.dist * (1 + Math.sign(e.deltaY) * .08), st.minD || 6, st.maxD || 30); }, { passive: false });
  st.label = (text, obj, off) => { const d = document.createElement('span'); d.textContent = text; labels.appendChild(d); const L = { d, obj, off: off || new THREE.Vector3() }; st.lbls.push(L); return L; };
  const v = new THREE.Vector3();
  st.draw = () => {
    cam.position.set(st.target.x + st.dist * Math.cos(st.rotX) * Math.sin(st.rotY), st.target.y + st.dist * Math.sin(st.rotX), st.target.z + st.dist * Math.cos(st.rotX) * Math.cos(st.rotY)); cam.lookAt(st.target);
    renderer.render(scene, cam);
    st.lbls.forEach(L => { if (!L.obj) return; L.obj.getWorldPosition(v); v.add(L.off).project(cam); const vis = v.z < 1 && L.obj.visible !== false; L.d.style.display = vis ? '' : 'none'; L.d.style.transform = `translate(-50%,-50%) translate(${(v.x * .5 + .5) * st.W}px,${(-v.y * .5 + .5) * st.H}px)`; });
  };
  st.stop = () => { ro.disconnect(); renderer.dispose(); scene.traverse(o => { o.geometry && o.geometry.dispose(); if (o.material) [].concat(o.material).forEach(m => m.dispose()); }); };
  return st;
};
const SIMS = [];
window.HK_SIMS = SIMS; window.HK_SIMH = H;
/* ---------- 1. Thận giữ nước và ADH (2D) ---------- */
SIMS.push({
  id: 'than', dim: '2D', title: 'Thận lọc và giữ nước: ADH, cầu thận, ống chữ U',
  sub: 'Uống ít nước thì não tiết ADH, thận phải làm thêm việc giữ nước lại. Kéo thanh nước uống để xem.',
  y: ['ADH do vùng dưới đồi tiết ra, dự trữ ở thuỳ sau tuyến yên.', 'Dịch lọc ở cầu thận giống huyết tương nhưng gần như không có protein (đính chính so với lời giảng).', 'ADH tác động chủ yếu ở ống góp (mở kênh nước aquaporin-2); quai Henle tạo vùng tuỷ đậm đặc để ống góp kéo nước về.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('tw', 'Nước uống trong ngày', 400, 3500, 100, 1200, 'ml')}${H.toggle('th', 'Trời nóng, ra nhiều mồ hôi', false)}</div><div class="simread" id="trd"></div><div class="simview" id="tv"></div>`;
    const cv = H.canvas(root.querySelector('#tv'), W => W < 560 ? .95 : .62, 300, 560), ctx = cv.ctx;
    let st = {};
    const calc = () => {
      const w = +root.querySelector('#tw').value, hot = root.querySelector('#th').checked;
      const loss = 900 + (hot ? 700 : 0), food = 700; /* nước từ thức ăn và chuyển hoá, mất qua da, hơi thở */
      const need = loss + 1500; /* thận cần ~1,5 lít nước tiểu loãng để thải chất cặn thoải mái */
      const adh = H.clamp((need - (w + food)) / 1800 + .35, .05, 1);
      const urine = Math.max(450, w + food - loss);
      st = { w, hot, adh, urine, conc: H.clamp(1 - (urine - 450) / 1800, 0, 1) };
      const work = Math.round(adh * 100);
      root.querySelector('#trd').innerHTML = `<span><b>${work}%</b> mức ADH</span><span><b>${H.fmt(urine / 1000)} lít</b> nước tiểu/ngày</span><span><b style="color:${uCol(st.conc)}">●</b> ${st.conc > .7 ? 'vàng sẫm, đặc' : st.conc > .35 ? 'vàng nhạt' : 'gần trong'}</span><span>${adh > .7 ? 'Thận đang phải giữ nước rất vất vả' : adh > .4 ? 'Thận giữ nước ở mức vừa' : 'Thận thải nước thừa, không phải giữ'}</span>`;
    };
    const uCol = c => `hsl(${50 - c * 18},${70 + c * 20}%,${(P.dark ? 62 : 55) - c * 18}%)`;
    root.querySelector('#tw').oninput = () => { root.querySelector('#two').textContent = (+root.querySelector('#tw').value).toLocaleString('vi-VN') + ' ml'; calc(); };
    root.querySelector('#th').onchange = calc; calc();
    /* đường đi của dịch lọc trong một đơn vị thận (toạ độ 0..1) */
    const NEPH = H.path([[.36, .22], [.44, .22], [.47, .30], [.43, .36], [.47, .42], [.47, .80], [.53, .86], [.57, .80], [.57, .42], [.62, .36], [.68, .36], [.72, .40], [.72, .90]]);
    const parts = [], drops = [], adhs = [];
    let acc = 0, accA = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; const sx = W, sy = Hh; ctx.clearRect(0, 0, W, Hh);
      /* não */
      const bx = W * .14, by = Hh * .2;
      ctx.fillStyle = P.chip; ctx.strokeStyle = P.line; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(bx, by, W * .1, Hh * .13, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      H.text(ctx, 'Não', bx, by - Hh * .06, P.mute, 12, 600, 'center');
      ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(bx + 4, by + 4, 7, 0, 7); ctx.fill(); const nar = W < 560; H.text(ctx, nar ? 'dưới đồi' : 'vùng dưới đồi', bx + 12, by + 8, P.ink, 11, 600);
      ctx.fillStyle = P.purple; ctx.beginPath(); ctx.arc(bx - 2, by + Hh * .1, 6, 0, 7); ctx.fill(); H.text(ctx, nar ? 'tuyến yên' : 'tuyến yên (kho ADH)', bx - 12, by + Hh * .1 + 22, P.ink, 11, 600, 'left');
      /* máu từ tim */
      ctx.strokeStyle = P.r; ctx.lineWidth = 6; ctx.globalAlpha = .55; ctx.beginPath(); ctx.moveTo(W * .02, Hh * .5); ctx.bezierCurveTo(W * .2, Hh * .5, W * .22, Hh * .22, W * .34, Hh * .22); ctx.stroke(); ctx.globalAlpha = 1;
      H.text(ctx, 'máu từ tim', W * .02, Hh * .5 + 18, P.r, 11, 600);
      /* mao mạch nhận nước về (xanh) */
      ctx.strokeStyle = P.blue; ctx.lineWidth = 5; ctx.globalAlpha = .45; ctx.beginPath(); ctx.moveTo(W * .9, Hh * .3); ctx.lineTo(W * .9, Hh * .92); ctx.stroke(); ctx.globalAlpha = 1;
      H.text(ctx, 'nước về máu', W * .97, Hh * .27, P.blue, 11, 600, 'right');
      /* đơn vị thận */
      H.strokePath(ctx, NEPH, sx, sy, 0, 0, P.line, 16); H.strokePath(ctx, NEPH, sx, sy, 0, 0, P.panel, 11);
      ctx.fillStyle = P.r2; ctx.strokeStyle = P.r; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(W * .36, Hh * .22, Math.min(W, Hh) * .055, 0, 7); ctx.fill(); ctx.stroke();
      H.text(ctx, 'cầu thận', W * .36, Hh * .22 - Math.min(W, Hh) * .07, P.ink, 12, 700, 'center');
      H.text(ctx, nar ? 'ống chữ U' : 'ống chữ U (quai Henle)', W * .58, Hh * .9, P.ink, 12, 700, 'left');
      H.text(ctx, 'ống góp', W * .74, Hh * .62, P.ink, 12, 700);
      /* vùng ADH tác động */
      const g = ctx.createLinearGradient(W * .7, 0, W * .9, 0); g.addColorStop(0, `rgba(122,63,209,${.05 + st.adh * .25})`); g.addColorStop(1, 'rgba(122,63,209,0)'); ctx.fillStyle = g; ctx.fillRect(W * .7, Hh * .4, W * .2, Hh * .5);
      /* ADH bay từ tuyến yên tới ống góp */
      accA += dt * st.adh * 6; while (accA > 1) { accA--; adhs.push({ t: 0 }); }
      for (let i = adhs.length - 1; i >= 0; i--) { const a = adhs[i]; a.t += dt * .35; if (a.t > 1) { adhs.splice(i, 1); continue; } const x = H.lerp(bx, W * .74, a.t), y = H.lerp(by + Hh * .1, Hh * .5, a.t) - Math.sin(a.t * Math.PI) * Hh * .12; ctx.fillStyle = P.purple; ctx.globalAlpha = 1 - a.t * .5; ctx.font = '700 10px system-ui'; ctx.fillText('ADH', x - 10, y); ctx.globalAlpha = 1; }
      /* hạt dịch lọc */
      acc += dt * 14; while (acc > 1) { acc--; parts.push({ t: 0, w: Math.random() < .85 }); }
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt * .12; if (q.t >= 1) { parts.splice(i, 1); continue; }
        /* ở ống chữ U và ống góp, một phần nước được kéo về máu, tuỳ ADH */
        if (q.w && q.t > .45 && Math.random() < dt * (q.t > .7 ? st.adh * 2.2 : .6)) { const [x, y] = NEPH.at(q.t); drops.push({ x: x * sx, y: y * sy, vx: (W * .9 - x * sx), life: 0 }); parts.splice(i, 1); continue; }
        const [x, y] = NEPH.at(q.t); ctx.fillStyle = q.w ? P.blue : P.o; ctx.beginPath(); ctx.arc(x * sx, y * sy, 3, 0, 7); ctx.fill(); }
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.life += dt * 1.2; if (d.life > 1) { drops.splice(i, 1); continue; } ctx.fillStyle = P.blue; ctx.globalAlpha = 1 - d.life; ctx.beginPath(); ctx.arc(d.x + d.vx * d.life, d.y - 6 * Math.sin(d.life * 3), 2.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      /* cốc nước tiểu */
      const cx = W * .72, cy = Hh * .9, cw = Math.min(W * .1, 46), ch = Hh * .12, lvl = H.clamp(st.urine / 3200, .08, 1);
      ctx.fillStyle = uCol(st.conc); ctx.fillRect(cx - cw / 2, cy + ch * (1 - lvl) - ch * .1, cw, ch * lvl); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.strokeRect(cx - cw / 2, cy - ch * .1, cw, ch);
      /* chú giải */
      const lx = W * .55; ctx.fillStyle = P.blue; ctx.beginPath(); ctx.arc(lx, 12, 4, 0, 7); ctx.fill(); H.text(ctx, 'nước', lx + 8, 16, P.mute, 11);
      ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(lx, 28, 4, 0, 7); ctx.fill(); H.text(ctx, 'chất cặn (ure…)', lx + 8, 32, P.mute, 11);
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ---------- 2. Nhà máy vitamin D và đường cong máu (2D) ---------- */
SIMS.push({
  id: 'vitd', dim: '2D', title: 'Nhà máy vitamin D: da, gan, thận và đường cong trong máu',
  sub: 'Thử thay đổi nắng, lượng uống mỗi ngày hoặc một liều lớn để xem 25(OH)D trong máu lên xuống trong 6 tháng.',
  y: ['Da tạo vitamin D3 nhờ tia UVB; gan đổi thành 25(OH)D (dạng đo trong xét nghiệm); thận đổi thành 1,25(OH)₂D, dạng hoạt động giúp ruột hấp thu canxi.', 'Sau một liều lớn đường uống, 25(OH)D thường đạt đỉnh sau khoảng 1–4 tuần rồi giảm dần trong vài tháng (đính chính: không phải 3 tháng mới đạt đỉnh).', 'Hệ số "mỗi 100 IU/ngày nâng 0,7–1 ng/mL" chỉ là trung bình; người thừa cân, kém hấp thu thường tăng ít hơn.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('vb', 'Mức ban đầu', 8, 40, 1, 18, 'ng/mL')}${H.range('vs', 'Phơi nắng giữa trưa, tay chân trần', 0, 40, 5, 10, 'phút/ngày')}${H.range('vd', 'Uống mỗi ngày', 0, 4000, 250, 1000, 'IU')}${H.toggle('vbol', 'Thêm một liều lớn 50.000 IU ở tuần đầu', false)}</div><div class="simread" id="vrd"></div><div class="simview" id="vv"></div><p class="note">Mô phỏng để hiểu cơ chế, không phải chỉ định liều. Nắng quy đổi rất thô (khoảng 40 IU mỗi phút, thay đổi nhiều theo mùa, màu da, kem chống nắng).</p>`;
    const cv = H.canvas(root.querySelector('#vv'), .66, 360, 560), ctx = cv.ctx;
    const g = id => +root.querySelector('#' + id).value;
    let series = [], peak = null, ss = 0;
    const model = () => {
      const C0 = g('vb'), sun = g('vs') * 40, D = g('vd') + sun, ke = Math.LN2 / 18, per = .008 * ke, ka = .16;
      let C = C0, A = root.querySelector('#vbol').checked ? 50000 : 0; series = []; peak = null; let pk = 0;
      for (let d = 0; d <= 182; d++) { series.push([d / 7, C]); const inA = ka * A; A -= inA; C += D * per + inA * per - (C - C0) * ke; if (A > 1 && C > pk) { pk = C; peak = d + 1; } }
      ss = C0 + D * .008; const end = series[series.length - 1][1];
      root.querySelector('#vrd').innerHTML = `<span><b>${H.fmt(series[84][1])}</b> ng/mL sau 12 tuần</span><span><b>${H.fmt(end)}</b> ng/mL sau 6 tháng</span><span>Ổn định quanh <b>${H.fmt(ss)}</b> ng/mL</span>${peak ? `<span>Liều lớn đạt đỉnh khoảng <b>ngày ${peak}</b></span>` : ''}<span>${end < 20 ? 'Vẫn ở vùng thiếu' : end < 30 ? 'Vùng chưa đủ' : end <= 100 ? 'Vùng đủ theo y văn' : 'Vượt 100: cần bác sĩ'}</span>`;
    };
    ['vb', 'vs', 'vd'].forEach(id => H.bindRange(root, id, id === 'vb' ? 'ng/mL' : id === 'vs' ? 'phút/ngày' : 'IU', model));
    root.querySelector('#vbol').onchange = model; model();
    const flow = [];
    let acc = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      /* dây chuyền nhà máy ở phía trên */
      const top = 16, bh = Math.min(64, Hh * .16), st = [['Da', 'UVB → D3', P.o], ['Gan', '→ 25(OH)D', P.g], ['Thận', '→ 1,25(OH)₂D', P.purple], ['Ruột, xương', 'hấp thu canxi', P.blue]];
      const n = st.length, gap = 14, bw = (W - gap * (n - 1)) / n;
      st.forEach(([a, b, c], i) => { const x = i * (bw + gap); ctx.fillStyle = P.chip; ctx.strokeStyle = c; ctx.lineWidth = 2; H.rrect(ctx, x, top, bw, bh, 10); ctx.fill(); ctx.stroke(); H.text(ctx, a, x + bw / 2, top + bh * .42, c, W < 520 ? 12 : 14, 700, 'center'); H.text(ctx, b, x + bw / 2, top + bh * .78, P.ink, W < 520 ? 10 : 12, 500, 'center'); if (i < n - 1) H.arrow(ctx, x + bw + 1, top + bh / 2, x + bw + gap - 1, top + bh / 2, P.mute, 1.5); });
      /* mặt trời và viên uống */
      const sun = g('vs'), D = g('vd');
      if (sun) { ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(bw * .14, top + 10, 7 + Math.sin(t * 3) * 1, 0, 7); ctx.fill(); }
      /* dòng hạt chạy qua dây chuyền, nhiều hay ít tuỳ lượng đầu vào */
      acc += dt * (1 + (D + sun * 40) / 400); while (acc > 1) { acc--; flow.push({ x: 0, oral: Math.random() < D / (D + sun * 40 + 1) }); }
      for (let i = flow.length - 1; i >= 0; i--) { const f = flow[i]; f.x += dt * .18; if (f.x > 1) { flow.splice(i, 1); continue; } const X = f.x * W, stage = Math.min(n - 1, Math.floor(X / (bw + gap))); ctx.fillStyle = st[stage][2]; ctx.beginPath(); ctx.arc(X, top + bh + 9, 3, 0, 7); ctx.fill(); }
      H.text(ctx, 'viên uống vào thẳng ruột → gan, bỏ qua bước ở da', W, top + bh + 26, P.mute, 11, 500, 'right');
      /* đồ thị */
      const cx = 40, cy = top + bh + 50, cw = W - cx - 10, ch = Hh - cy - 26;
      H.chart(ctx, cx, cy, cw, ch, { pal: P, x0: 0, x1: 26, y0: 0, y1: 110, ylab: '25(OH)D, ng/mL', yt: [20, 30, 50, 100], xt: [[0, '0'], [4, '4 tuần'], [12, '12 tuần'], [26, '6 tháng']],
        bands: [{ lo: 0, hi: 20, c: P.r2, t: 'thiếu' }, { lo: 20, hi: 30, c: P.o2, t: 'chưa đủ' }, { lo: 30, hi: 100, c: P.g2, t: 'đủ' }],
        lines: [{ d: series, c: P.g, w: 3 }], marks: [{ x: 12, t: 'xét nghiệm lại', c: P.mute }].concat(peak ? [{ x: peak / 7, t: 'đỉnh', c: P.o }] : []) });
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ---------- 3. Điều hoà canxi máu (2D) ---------- */
SIMS.push({
  id: 'canxi', dim: '2D', title: 'Điều hoà canxi máu: ruột, xương, thận và hormone PTH',
  sub: 'Máu luôn giữ canxi trong một khoảng hẹp. Ăn thiếu canxi hoặc thiếu vitamin D thì cơ thể rút canxi từ xương ra bù.',
  y: ['Canxi máu được giữ trong khoảng hẹp (khoảng 2,1–2,6 mmol/L) nhờ tuyến cận giáp tiết PTH.', 'PTH tăng thì: xương nhả canxi (tế bào huỷ xương), thận giữ canxi lại, thận tạo thêm vitamin D hoạt động để ruột hấp thu nhiều hơn.', 'Thiếu magie nặng làm tuyến cận giáp tiết PTH kém và mô kém đáp ứng với PTH, nên canxi máu khó lên dù đã bổ sung canxi.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('ci', 'Canxi ăn vào mỗi ngày', 200, 1500, 50, 500, 'mg')}${H.range('cd', 'Vitamin D trong máu', 8, 60, 1, 18, 'ng/mL')}${H.toggle('cm', 'Thiếu magie', false)}</div><div class="simread" id="crd"></div><div class="simview" id="cv"></div>`;
    const cv = H.canvas(root.querySelector('#cv'), W => W < 560 ? 1 : .6, 320, 520), ctx = cv.ctx;
    let s = {};
    const calc = () => {
      const I = +root.querySelector('#ci').value, D = +root.querySelector('#cd').value, mg = root.querySelector('#cm').checked;
      const fr = H.clamp(.12 + .2 * Math.min(1, D / 30), .12, .34), abs = I * fr, need = 180; /* ~180 mg/ngày mất qua thận, phân, mồ hôi phải bù */
      let pth = H.clamp(.5 + (need - abs) / 260, .1, 1); if (mg) pth *= .45;
      const bone = Math.max(0, need - abs) * (mg ? .45 : 1), blood = H.clamp(2.35 + (abs + bone - need) / 900 - (mg ? .18 : 0), 1.9, 2.6);
      s = { I, D, mg, abs, pth, bone, blood, depo: Math.max(0, abs - need) };
      root.querySelector('#crd').innerHTML = `<span>Ruột hấp thu <b>${Math.round(abs)} mg</b> (${Math.round(fr * 100)}%)</span><span>PTH <b>${pth > .7 ? 'cao' : pth > .4 ? 'vừa' : 'thấp'}</b></span><span>${bone > 5 ? `Xương bị rút khoảng <b>${Math.round(bone)} mg/ngày</b>` : s.depo > 5 ? 'Đủ canxi, xương không bị rút' : 'Cân bằng'}</span><span>Canxi máu <b style="color:${blood < 2.1 ? P.r : P.g}">${H.fmt(blood)} mmol/L</b></span>`;
    };
    ['ci', 'cd'].forEach(id => H.bindRange(root, id, id === 'ci' ? 'mg' : 'ng/mL', calc)); root.querySelector('#cm').onchange = calc; calc();
    const flows = []; let acc = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const C = [W * .5, Hh * .5], R = Math.min(W, Hh) * (W < 560 ? .16 : .14);
      const bw = Math.min(170, Math.max(124, W * .24)), cl = x => H.clamp(x, bw / 2 + 4, W - bw / 2 - 4), nar = W < 560;
      const nodes = { ruot: [cl(W * .14), Hh * .5, 'Ruột', P.o], xuong: [W * .5, Hh * .12, nar ? 'Xương (kho canxi)' : 'Xương (kho 99% canxi)', P.ink], than: [cl(W * .86), Hh * .5, 'Thận', P.purple], cg: [W * .5, Hh * .88, nar ? 'Cận giáp: PTH' : 'Tuyến cận giáp: PTH', P.g] };
      /* máu ở giữa */
      ctx.fillStyle = P.r2; ctx.strokeStyle = P.r; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(C[0], C[1], R, 0, 7); ctx.fill(); ctx.stroke();
      H.text(ctx, 'Máu', C[0], C[1] - 6, P.r, 15, 800, 'center'); H.text(ctx, H.fmt(s.blood) + ' mmol/L', C[0], C[1] + 14, P.ink, 12, 600, 'center');
      Object.values(nodes).forEach(([x, y, n, c]) => { ctx.fillStyle = P.chip; ctx.strokeStyle = c; ctx.lineWidth = 2; H.rrect(ctx, x - bw / 2, y - 18, bw, 36, 10); ctx.fill(); ctx.stroke(); H.text(ctx, n, x, y, c, 12, 700, 'center', 'middle'); });
      /* PTH: mức tiết thể hiện bằng vòng sáng */
      ctx.strokeStyle = P.g; ctx.globalAlpha = .25 + .5 * s.pth * (0.6 + .4 * Math.sin(t * 4)); ctx.lineWidth = 3 + s.pth * 6; ctx.beginPath(); ctx.moveTo(nodes.cg[0], nodes.cg[1] - 20); ctx.lineTo(C[0], C[1] + R + 4); ctx.stroke(); ctx.globalAlpha = 1;
      /* dòng canxi: ruột → máu, xương ↔ máu, máu → thận (mất) */
      const lanes = [{ a: nodes.ruot, b: C, rate: s.abs / 60, c: P.o }, { a: nodes.xuong, b: C, rate: s.bone / 40, c: P.r }, { a: C, b: nodes.xuong, rate: s.depo / 60, c: P.g }, { a: C, b: nodes.than, rate: 2.2 * (1.2 - s.pth), c: P.purple }];
      lanes.forEach((L, i) => { const w = 1 + Math.min(8, L.rate * 1.2); if (L.rate > .05) H.arrow(ctx, L.a[0] + (L.b[0] - L.a[0]) * .18, L.a[1] + (L.b[1] - L.a[1]) * .18 + (i === 2 ? 0 : 0), L.a[0] + (L.b[0] - L.a[0]) * .7, L.a[1] + (L.b[1] - L.a[1]) * .7, L.c, w); });
      acc += dt * 8; while (acc > 1) { acc--; lanes.forEach(L => { if (Math.random() < L.rate / 4) flows.push({ L, t: 0 }); }); }
      for (let i = flows.length - 1; i >= 0; i--) { const f = flows[i]; f.t += dt * .6; if (f.t > 1) { flows.splice(i, 1); continue; } const x = H.lerp(f.L.a[0], f.L.b[0], f.t), y = H.lerp(f.L.a[1], f.L.b[1], f.t); ctx.fillStyle = f.L.c; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
      H.text(ctx, 'thải qua nước tiểu', nodes.than[0], nodes.than[1] + 34, P.mute, 11, 500, 'center');
      if (s.mg) H.text(ctx, 'Thiếu magie: tuyến cận giáp tiết PTH yếu', nodes.cg[0], nodes.cg[1] - 26, P.r, 11, 700, 'center');
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- 4. Đường và insulin sau bữa ăn (2D) ---------- */
SIMS.push({
  id: 'insulin', dim: '2D', title: 'Đường và insulin sau bữa ăn: "xe ôm cầm chìa khoá"',
  sub: 'Chọn món, thứ tự ăn, đi bộ sau ăn hay kháng insulin để xem đường huyết và insulin thay đổi trong 3 giờ.',
  y: ['Insulin (cả insulin cơ thể tự tiết lẫn insulin tiêm) giúp glucose đi vào tế bào cơ và mỡ qua "cửa" GLUT4.', 'Ăn rau, đạm trước tinh bột và vận động nhẹ 10–15 phút sau ăn đều làm đỉnh đường huyết thấp hơn trong các nghiên cứu.', 'Ở người không đái tháo đường, đường huyết 2 giờ sau ăn thường dưới 140 mg/dL (7,8 mmol/L).'],
  build(root, P) {
    const MEALS = [['com', '1 bát cơm trắng', 26], ['lut', '1 bát cơm gạo lứt', 18], ['pho', '1 bát phở', 24], ['mi', '2 lát bánh mì trắng', 20], ['khoai', '1 củ khoai lang luộc', 17], ['dua', '300 g dưa hấu', 8]];
    root.innerHTML = `<div class="simctl"><div class="sctl"><label for="im">Bữa ăn (tải lượng đường GL)</label><select id="im">${MEALS.map(m => `<option value="${m[0]}">${m[1]} · GL ~${m[2]}</option>`).join('')}</select></div>${H.toggle('ir', 'Ăn rau, đạm trước tinh bột', false)}${H.toggle('iw', 'Đi bộ 15 phút sau ăn', false)}${H.toggle('ik', 'Kháng insulin (tiền đái tháo đường)', false)}</div><div class="simread" id="ird"></div><div class="simview" id="iv"></div>`;
    const cv = H.canvas(root.querySelector('#iv'), .7, 380, 560), ctx = cv.ctx;
    let G = [], I = [], peakG = 0, g2 = 0;
    const gam = (t, tp) => t <= 0 ? 0 : (t / tp) * Math.exp(1 - t / tp);
    const calc = () => {
      const m = MEALS.find(x => x[0] === root.querySelector('#im').value), veg = root.querySelector('#ir').checked, walk = root.querySelector('#iw').checked, res = root.querySelector('#ik').checked;
      const base = res ? 102 : 88; let A = m[2] * (res ? 3.6 : 2.4), tp = 40;
      if (veg) { A *= .72; tp = 55; } if (walk) A *= .8;
      G = []; I = []; peakG = 0;
      for (let t = 0; t <= 180; t += 3) { let g = base + A * gam(t, tp) + (res ? A * .35 * gam(t, tp * 2.2) : 0); if (walk && t > 20 && t < 50) g -= A * .12 * Math.sin((t - 20) / 30 * Math.PI); g = Math.max(g, base - 4 - (t > 120 && !res ? 6 * gam(t - 120, 30) : 0)); G.push([t, g]); I.push([t, (res ? 2.6 : 1) * (A * .9) * gam(t - 10, tp + 15) + 5]); peakG = Math.max(peakG, g); }
      g2 = G.find(x => x[0] === 120)[1];
      root.querySelector('#ird').innerHTML = `<span>Đỉnh đường huyết <b>${Math.round(peakG)} mg/dL</b> (${H.fmt(peakG / 18)} mmol/L)</span><span>Sau 2 giờ <b style="color:${g2 >= 140 ? P.r : P.g}">${Math.round(g2)} mg/dL</b></span><span>Insulin phải tiết <b>${res ? 'rất nhiều' : peakG > 150 ? 'nhiều' : 'vừa phải'}</b></span>`;
    };
    root.querySelectorAll('select,input').forEach(x => x.onchange = calc); calc();
    const cells = [0, 1, 2].map(i => ({ i, open: 0 })), sugars = [], keys = [];
    let tt = 0, acc = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      tt = (tt + dt * 18) % 200; const now = Math.min(180, tt);
      const at = (arr, x) => { const k = Math.min(arr.length - 1, Math.round(x / 3)); return arr[k][1]; };
      const gNow = at(G, now), iNow = at(I, now), res = root.querySelector('#ik').checked;
      /* mạch máu ở trên */
      const vh = Math.min(120, Hh * .28), vy = 10;
      ctx.fillStyle = P.r2; H.rrect(ctx, 0, vy, W, vh * .45, 14); ctx.fill(); H.text(ctx, 'Mạch máu', 10, vy + 18, P.r, 12, 700);
      acc += dt * (gNow - 70) / 8; while (acc > 1) { acc--; sugars.push({ x: Math.random() * W, y: vy + 10 + Math.random() * vh * .3, vx: 20 + Math.random() * 30, tgt: null }); }
      if (Math.random() < dt * iNow / 12) keys.push({ x: 0, y: vy + vh * .2, cell: Math.floor(Math.random() * 3), t: 0 });
      /* tế bào cơ ở dưới, mỗi tế bào một cửa GLUT4 */
      const cw = W / 3;
      cells.forEach(c => { const x = c.i * cw + cw * .1, y = vy + vh * .6, w = cw * .8, h = vh * .45; ctx.fillStyle = P.g2; ctx.strokeStyle = P.g; ctx.lineWidth = 1.5; H.rrect(ctx, x, y, w, h, 12); ctx.fill(); ctx.stroke(); c.open = Math.max(0, c.open - dt * .8); const dw = 18; ctx.fillStyle = c.open > .1 ? P.o : P.mute; ctx.fillRect(x + w / 2 - dw / 2, y - 3, dw, 6 * (1 - c.open) + 1); H.text(ctx, 'tế bào cơ', x + w / 2, y + h - 8, P.g, 11, 600, 'center'); c.x = x + w / 2; c.y = y; });
      for (let i = keys.length - 1; i >= 0; i--) { const k = keys[i], c = cells[k.cell]; k.t += dt * .9; const x = H.lerp(0, c.x, Math.min(1, k.t)), y = H.lerp(vy + vh * .2, c.y - 6, Math.min(1, k.t)); if (k.t >= 1) { if (!res || Math.random() < .45) c.open = 1; keys.splice(i, 1); continue; } ctx.fillStyle = P.purple; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill(); ctx.fillRect(x + 3, y - 1.5, 9, 3); ctx.fillRect(x + 9, y, 2, 4); }
      for (let i = sugars.length - 1; i >= 0; i--) { const s = sugars[i]; const near = cells.find(c => c.open > .3 && Math.abs(s.x - c.x) < cw * .35); if (near) { s.x += (near.x - s.x) * dt * 3; s.y += (near.y + 14 - s.y) * dt * 3; if (s.y > near.y + 8) { sugars.splice(i, 1); continue; } } else { s.x += s.vx * dt; if (s.x > W) s.x -= W; } ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, 7); ctx.fill(); }
      if (sugars.length > 160) sugars.splice(0, sugars.length - 160);
      /* đồ thị */
      const gy = vy + vh * 1.15 + 16, gx = 44, gw = W - gx - 44, gh = Hh - gy - 24;
      const ch = H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: 180, y0: 60, y1: 240, ylab: 'Đường huyết, mg/dL', yt: [100, 140, 180], xt: [[0, 'ăn'], [60, '1 giờ'], [120, '2 giờ'], [180, '3 giờ']], bands: [{ lo: 140, hi: 240, c: P.o2 }], lines: [{ d: G, c: P.o, w: 3, t: 'đường' }, { d: I.map(([a, b]) => [a, 60 + b * 1.4]), c: P.purple, w: 2, dash: [5, 4], t: 'insulin' }] });
      ctx.strokeStyle = P.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ch.X(now), gy); ctx.lineTo(ch.X(now), gy + gh); ctx.stroke(); ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(ch.X(now), ch.Y(H.clamp(gNow, 60, 240)), 5, 0, 7); ctx.fill();
      H.text(ctx, 'insulin (tương đối)', W - 4, gy - 6, P.purple, 11, 600, 'right');
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ---------- 5. Ti thể: đập thuỷ điện và bốn trạm bơm (3D) ---------- */
SIMS.push({
  id: 'tithe', dim: '3D', title: 'Ti thể như đập thuỷ điện: bốn trạm bơm và tua-bin ATP',
  sub: 'Xe NADH chở electron tới trạm bơm, trạm bơm đẩy H⁺ lên "hồ nước", H⁺ chảy xuống quay tua-bin tạo ATP. Kéo để xoay, cuộn hoặc chụm hai ngón để phóng to.',
  y: ['Chuỗi hô hấp có bốn phức hợp I–IV trên màng trong ti thể; phức hợp I, III, IV bơm H⁺ (khoảng 4, 4, 2 H⁺ cho mỗi cặp electron), phức hợp II không bơm.', 'CoQ10 (ubiquinon) chở electron từ phức hợp I và II sang III; cytochrom c chở từ III sang IV; oxy là "mắt xích cuối" nhận electron.', 'ATP synthase quay khi H⁺ chảy về chất nền, khoảng 3–4 H⁺ cho một ATP. Chặn mắt xích cuối (thiếu oxy, ngộ độc CO, xyanua) thì cả dây chuyền dừng.'],
  async build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('mn', 'Nguồn NADH (NAD⁺ đủ hay thiếu)', 0, 100, 5, 80, '%')}${H.range('mq', 'CoQ10 trong màng', 0, 100, 5, 80, '%')}${H.toggle('mb', 'Chặn mắt xích cuối (thiếu oxy, ngộ độc CO)', false)}</div><div class="simread" id="mrd"></div><div class="simview" id="mv"><p class="loading">Đang nạp đồ hoạ 3D…</p></div>`;
    let T; try { T = await H.three(); } catch (e) { root.querySelector('#mv').innerHTML = '<div class="alert r">' + e.message + '</div>'; return () => {}; }
    const mv = root.querySelector('#mv'); mv.innerHTML = '';
    const S = H.stage3d(T, mv, .62, 340); if (!S) return () => {};
    S.dist = 16; S.rotX = .3; S.rotY = -.3; S.target.set(0, .4, 0);
    const col = c => new T.Color(c);
    const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: col(c), roughness: .55, metalness: .05 }, o || {}));
    /* màng kép phospholipid */
    const memW = 16, memD = 6;
    const mem = new T.Group(); S.scene.add(mem);
    [.45, -.45].forEach(y => { const m = new T.Mesh(new T.BoxGeometry(memW, .5, memD), mat(P.dark ? '#c9a46a' : '#e8c88f', { transparent: true, opacity: .75 })); m.position.y = y; mem.add(m); });
    const tails = new T.Mesh(new T.BoxGeometry(memW, .4, memD), mat(P.dark ? '#7a6440' : '#f6e6c4', { transparent: true, opacity: .5 })); mem.add(tails);
    /* hai khoang: trên là hồ nước (gian màng), dưới là hạ lưu (chất nền) */
    const topZone = new T.Mesh(new T.BoxGeometry(memW, 3, memD), mat('#d94a3a', { transparent: true, opacity: .06, depthWrite: false })); topZone.position.y = 2.2; S.scene.add(topZone);
    /* bốn trạm bơm */
    const CX = [-6, -3.2, -.4, 2.4], CC = ['#3f7fd9', '#7aa6e8', '#8a4fd1', '#1f9d7a'], PUMP = [4, 0, 4, 2];
    const cx = CX.map((x, i) => { const g = new T.Group(); const h = i === 1 ? 1.6 : 3; const m = new T.Mesh(new T.CylinderGeometry(.75, .85, h, 20), mat(CC[i])); m.position.y = i === 1 ? -.5 : 0; g.add(m); const cap = new T.Mesh(new T.SphereGeometry(.8, 20, 12), mat(CC[i])); cap.position.y = i === 1 ? -1.3 : -1.5; g.add(cap); g.position.x = x; S.scene.add(g); S.label(['Trạm 1 (I)', 'Trạm 2 (II)', 'Trạm 3 (III)', 'Trạm 4 (IV)'][i], g, new T.Vector3(0, i === 1 ? -2.4 : 2.1, 0)); return g; });
    /* tua-bin ATP synthase */
    const turb = new T.Group(); turb.position.x = 6; S.scene.add(turb);
    const stator = new T.Mesh(new T.CylinderGeometry(.7, .7, 2.2, 18), mat('#d9770f')); turb.add(stator);
    const rotor = new T.Group(); rotor.position.y = -2; turb.add(rotor);
    for (let i = 0; i < 6; i++) { const b = new T.Mesh(new T.SphereGeometry(.42, 14, 10), mat(i % 2 ? '#f5a54a' : '#c9620a')); b.position.set(Math.cos(i / 6 * Math.PI * 2) * .7, 0, Math.sin(i / 6 * Math.PI * 2) * .7); rotor.add(b); }
    const stalk = new T.Mesh(new T.CylinderGeometry(.15, .15, 1.4, 8), mat('#a85a10')); stalk.position.y = -1.1; turb.add(stalk);
    S.label('Tua-bin ATP synthase', turb, new T.Vector3(0, 2, 0));
    /* phà CoQ10 trong màng, cytochrom c phía trên */
    const q = new T.Mesh(new T.SphereGeometry(.32, 14, 10), mat('#f2d14b', { emissive: col('#6b5a00') })); S.scene.add(q); S.label('CoQ10', q, new T.Vector3(0, .6, 0));
    const cyt = new T.Mesh(new T.SphereGeometry(.28, 14, 10), mat('#e05a8a')); S.scene.add(cyt); S.label('cytochrom c', cyt, new T.Vector3(0, 1.1, 0));
    /* xe NADH */
    const car = new T.Mesh(new T.BoxGeometry(.9, .45, .55), mat('#2c8f5a')); S.scene.add(car); S.label('xe NADH', car, new T.Vector3(0, -.6, 0));
    const o2 = new T.Mesh(new T.SphereGeometry(.3, 12, 10), mat('#5fb8ff')); o2.position.set(2.4, -2.6, 1.2); S.scene.add(o2); S.label('O₂', o2, new T.Vector3(0, -.5, 0));
    const zl = new T.Group(); zl.position.set(-4.6, 4, 0); S.scene.add(zl); S.label('Hồ nước H⁺ (khoang gian màng)', zl);
    const zd = new T.Group(); zd.position.set(-3.5, -3.3, 1.5); S.scene.add(zd); S.label('Hạ lưu (chất nền)', zd);
    /* hạt H⁺ và ATP */
    const hGeo = new T.SphereGeometry(.13, 8, 6), hMat = mat('#e0483a', { emissive: col('#4a0d08') }), aMat = mat('#f2d14b', { emissive: col('#5a4a00') });
    const Hs = [], ATPs = [];
    const addH = (x, up) => { const m = new T.Mesh(hGeo, hMat); m.position.set(x + (Math.random() - .5) * .8, up ? -1.2 : 2 + Math.random() * 1.5, (Math.random() - .5) * memD * .7); m.userData = { phase: up ? 'up' : 'pool', v: new T.Vector3((Math.random() - .5) * .6, 0, (Math.random() - .5) * .6) }; S.scene.add(m); Hs.push(m); };
    for (let i = 0; i < 24; i++) addH(-6 + Math.random() * 10, false);
    let cyc = 0, eT = 0, hThrough = 0, atp = 0, atpRate = 0, rpm = 0;
    const g = id => +root.querySelector('#' + id).value / 100;
    ['mn', 'mq'].forEach(id => H.bindRange(root, id, '%'));
    const stop = H.anim((dt, t) => {
      const nadh = g('mn'), coq = g('mq'), blk = root.querySelector('#mb').checked;
      const rate = blk ? 0 : nadh * Math.min(1, coq * 1.25) * 1.4; /* chu kỳ electron mỗi giây */
      /* xe NADH chạy tới trạm 1 */
      const ph = (t * Math.max(.15, rate)) % 1; car.position.set(H.lerp(-9, -6.6, Math.min(1, ph * 1.6)), -2.2, .9); car.visible = nadh > .02;
      /* CoQ10: chạy qua lại giữa trạm 1-2 và trạm 3 */
      const qp = .5 - .5 * Math.cos(t * Math.PI * Math.max(.2, rate)); q.position.set(H.lerp(-4.6, -1.3, qp), 0, Math.sin(t * 2) * .6 + 1.4); q.visible = coq > .02; q.scale.setScalar(.5 + coq);
      const cp = .5 - .5 * Math.cos(t * Math.PI * Math.max(.2, rate) + 1); cyt.position.set(H.lerp(-.4, 2.4, cp), 1.9, 1.3);
      /* mỗi chu kỳ: bơm H⁺ ở trạm 1, 3, 4 */
      if (!blk) { cyc += dt * rate; while (cyc > 1) { cyc--; PUMP.forEach((n, i) => { for (let k = 0; k < n; k++) if (Hs.length < 220) addH(CX[i], true); }); } }
      const pool = Hs.filter(h => h.userData.phase === 'pool').length;
      /* dòng chảy qua tua-bin tỉ lệ với độ chênh (số H⁺ trong hồ) */
      let flowN = blk ? pool * .02 * dt : pool * .045 * dt; eT += flowN;
      while (eT > 1) { eT--; const h = Hs.find(x => x.userData.phase === 'pool'); if (!h) break; h.userData.phase = 'down'; }
      Hs.forEach(h => { const u = h.userData;
        if (u.phase === 'up') { h.position.y += dt * 2.4; if (h.position.y > 2) { u.phase = 'pool'; } }
        else if (u.phase === 'pool') { h.position.addScaledVector(u.v, dt); if (Math.abs(h.position.x) > memW / 2 - .3) u.v.x *= -1; if (Math.abs(h.position.z) > memD / 2 - .3) u.v.z *= -1; h.position.y = 2.6 + Math.sin(t * 2 + h.id) * .5; }
        else if (u.phase === 'down') { h.position.x += (6 - h.position.x) * Math.min(1, dt * 3); h.position.z += (0 - h.position.z) * Math.min(1, dt * 3); if (Math.abs(h.position.x - 6) < .3) h.position.y -= dt * 3; if (h.position.y < -2.6) { u.phase = 'gone'; hThrough++; } } });
      for (let i = Hs.length - 1; i >= 0; i--) if (Hs[i].userData.phase === 'gone') { S.scene.remove(Hs[i]); Hs.splice(i, 1); }
      while (hThrough >= 3) { hThrough -= 3; atp++; const a = new T.Mesh(new T.SphereGeometry(.2, 10, 8), aMat); a.position.set(6, -2.6, 0); a.userData = { v: new T.Vector3((Math.random() - .5) * 1.5, -1, (Math.random() - .5) * 1.5), life: 0 }; S.scene.add(a); ATPs.push(a); }
      for (let i = ATPs.length - 1; i >= 0; i--) { const a = ATPs[i]; a.userData.life += dt; a.position.addScaledVector(a.userData.v, dt); if (a.userData.life > 1.6) { S.scene.remove(a); ATPs.splice(i, 1); } }
      const flowRate = flowN / dt; rpm = H.lerp(rpm, flowRate, dt * 2); rotor.rotation.y += dt * rpm * 1.2;
      atpRate = H.lerp(atpRate, flowRate / 3 * 60, dt);
      S.draw();
      if (!stop._n || t - stop._n > .4) { stop._n = t; root.querySelector('#mrd').innerHTML = `<span>H⁺ trong hồ: <b>${pool}</b></span><span>Tua-bin: <b>${rpm < .3 ? 'đứng yên' : rpm < 2 ? 'quay chậm' : 'quay đều'}</b></span><span>ATP: <b>${Math.round(atpRate)}</b> mỗi phút (tương đối)</span>${blk ? '<span style="color:' + P.r + '"><b>Mắt xích cuối bị chặn: không bơm được H⁺, ATP cạn dần</b></span>' : ''}`; }
    });
    return () => { stop(); S.stop(); };
  }
});
/* ---------- 6. Tim bốn ngăn, hệ dẫn truyền và điện tâm đồ (3D + 2D) ---------- */
SIMS.push({
  id: 'tim', dim: '3D', title: 'Tim bốn ngăn, hệ dẫn truyền và điện tâm đồ',
  sub: 'Xung điện đi từ nút xoang qua nút nhĩ thất xuống hai thất. Thử tạo một nhịp ngoại tâm thu thất hoặc xem rung thất. Kéo để xoay.',
  y: ['Nút xoang (ở tâm nhĩ phải) phát nhịp → hai tâm nhĩ co (sóng P) → nút nhĩ thất giữ xung một chút → bó His, hai nhánh, mạng Purkinje → hai tâm thất co (phức bộ QRS) → tái cực (sóng T).', 'Ngoại tâm thu thất: một ổ ở tâm thất tự phát xung sớm, QRS rộng và méo, không có sóng P đi trước, thường có khoảng nghỉ bù sau đó.', 'Kali và magie giữ ổn định điện thế màng tế bào cơ tim; thiếu nặng làm dễ ngoại tâm thu, loạn nhịp. Rung thất là cấp cứu: gọi 115, ép tim và dùng máy AED.'],
  async build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('hb', 'Nhịp tim', 40, 150, 5, 70, 'nhịp/phút')}${H.toggle('hm', 'Thiếu kali, magie (dễ ngoại tâm thu)', false)}<div class="sctl srow"><button class="btn ghost sm" id="hp">Tạo 1 nhịp ngoại tâm thu thất</button><button class="btn ghost sm" id="hv">Rung thất</button></div></div><div class="simread" id="hrd"></div><div class="simview" id="hv3"><p class="loading">Đang nạp đồ hoạ 3D…</p></div><div class="simview" id="hecg"></div>`;
    let T; try { T = await H.three(); } catch (e) { root.querySelector('#hv3').innerHTML = '<div class="alert r">' + e.message + '</div>'; return () => {}; }
    const box = root.querySelector('#hv3'); box.innerHTML = '';
    const S = H.stage3d(T, box, .62, 320); if (!S) return () => {};
    S.dist = 11; S.rotX = .15; S.rotY = .25; S.target.set(0, -.3, 0);
    const mat = (c, o) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(c), roughness: .5, transparent: true, opacity: .55, emissive: new T.Color('#000') }, o || {}));
    const heart = new T.Group(); heart.rotation.z = -.35; S.scene.add(heart);
    /* bốn ngăn: nhĩ phải (bên trái màn hình khi nhìn từ trước), nhĩ trái, thất phải, thất trái */
    const mk = (geo, c, x, y, z, sx, sy, sz, name, lo) => { const m = new T.Mesh(geo, mat(c)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.userData.base = [sx, sy, sz]; heart.add(m); S.label(name, m, lo || new T.Vector3(0, 0, 0)); return m; };
    const sph = new T.SphereGeometry(1, 28, 20);
    const RA = mk(sph, '#4f78c9', -1.25, 1.35, .2, 1.05, .95, 1, 'nhĩ phải'), LA = mk(sph, '#c94f5a', 1.25, 1.5, -.3, 1, .85, .95, 'nhĩ trái');
    const RV = mk(sph, '#3d64b8', -.95, -.8, .45, 1.25, 1.65, 1.05, 'thất phải'), LV = mk(sph, '#b23a46', 1, -1, -.1, 1.35, 1.95, 1.2, 'thất trái');
    /* hệ dẫn truyền */
    const node = (c, x, y, z, r) => { const m = new T.Mesh(new T.SphereGeometry(r || .2, 14, 10), new T.MeshStandardMaterial({ color: new T.Color(c), emissive: new T.Color(c), emissiveIntensity: .2 })); m.position.set(x, y, z); heart.add(m); return m; };
    const SA = node('#ffd23f', -1.7, 2.1, .9, .24), AV = node('#ffd23f', -.05, .35, .9, .2);
    S.label('nút xoang', SA, new T.Vector3(-.6, .5, 0)); S.label('nút nhĩ thất', AV, new T.Vector3(.9, .25, 0));
    const pathPts = [[-.05, .35, .9], [0, -.3, .95], [0, -1.2, .9], [0, -2.4, .7]].map(p => new T.Vector3(...p));
    const branchL = [[0, -1.2, .9], [.9, -2.2, .6], [1.4, -2.8, .1]].map(p => new T.Vector3(...p)), branchR = [[0, -1.2, .9], [-.8, -2, .9], [-1.3, -2.4, .6]].map(p => new T.Vector3(...p));
    const line = (pts, c) => { const tube = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 30, .06, 6), new T.MeshStandardMaterial({ color: new T.Color(c), emissive: new T.Color(c), emissiveIntensity: .2 })); heart.add(tube); return tube; };
    const his = line(pathPts, '#ffd23f'), bl = line(branchL, '#ffd23f'), br = line(branchR, '#ffd23f');
    S.label('bó His, mạng Purkinje', bl, new T.Vector3(1.8, -2.6, .3));
    const pvcSite = node('#ff6b3d', 1.6, -2.3, .3, .16); pvcSite.visible = false;
    /* điện tâm đồ */
    const ecgBox = root.querySelector('#hecg'), cv = H.canvas(ecgBox, .2, 120, 170), ctx = cv.ctx;
    const trace = []; let x = 0;
    /* trạng thái nhịp */
    let willPvc = false, tBeat = 0, phase = 0, pvcPending = false, vf = false, beatType = 'n', interval = 60 / 70, nextMul = 1, beats = 0, pvcs = 0;
    root.querySelector('#hp').onclick = () => { pvcPending = true; vf = false; };
    root.querySelector('#hv').onclick = () => { vf = !vf; root.querySelector('#hv').textContent = vf ? 'Dừng rung thất (sau sốc AED)' : 'Rung thất'; };
    H.bindRange(root, 'hb', 'nhịp/phút');
    const glow = (m, k) => { m.material.emissive.setRGB(k * .9, k * .75, k * .1); };
    const ecgAt = (ph, type) => {
      if (type === 'v') { /* QRS rộng, méo, không P */ const q = ph - .05; return q > 0 && q < .2 ? -Math.sin(q / .2 * Math.PI) * 1.1 + (q > .1 ? .4 * Math.sin((q - .1) / .1 * Math.PI) : 0) : (ph > .3 && ph < .5 ? .35 * Math.sin((ph - .3) / .2 * Math.PI) : 0); }
      const p = ph < .1 ? .15 * Math.sin(ph / .1 * Math.PI) : 0;
      const qrs = ph > .16 && ph < .2 ? -.15 * Math.sin((ph - .16) / .04 * Math.PI) : ph >= .2 && ph < .25 ? Math.sin((ph - .2) / .05 * Math.PI) : ph >= .25 && ph < .28 ? -.25 * Math.sin((ph - .25) / .03 * Math.PI) : 0;
      const tw = ph > .4 && ph < .58 ? .3 * Math.sin((ph - .4) / .18 * Math.PI) : 0; return p + qrs + tw;
    };
    const stop = H.anim((dt, t) => {
      const bpm = +root.querySelector('#hb').value, def = root.querySelector('#hm').checked;
      let y = 0;
      if (vf) { y = .35 * Math.sin(t * 31) + .25 * Math.sin(t * 47 + 1) + .15 * Math.sin(t * 17); [RA, LA, RV, LV].forEach(m => { const b = m.userData.base, k = 1 + .03 * Math.sin(t * 40 + m.id); m.scale.set(b[0] * k, b[1] * k, b[2] * k); m.material.emissive.setRGB(.15, 0, 0); }); [SA, AV, his, bl, br].forEach(m => glow(m, 0)); pvcSite.visible = true; glow(pvcSite, .5 + .5 * Math.sin(t * 30)); }
      else {
        interval = 60 / bpm * nextMul; tBeat += dt; phase = tBeat / (60 / bpm);
        if (tBeat >= interval) { tBeat = 0; phase = 0; beats++; nextMul = 1; beatType = 'n'; willPvc = def && Math.random() < .2; }
        /* ngoại tâm thu đến sớm (sau sóng T của nhịp trước), sau đó là khoảng nghỉ bù */
        else if (beatType === 'n' && phase > .64 && (pvcPending || willPvc)) { tBeat = 0; phase = 0; beats++; pvcs++; beatType = 'v'; pvcPending = willPvc = false; nextMul = 1.5; }
        const ph = Math.min(1, phase);
        y = ecgAt(ph, beatType);
        /* co bóp và phát sáng theo pha */
        const atr = beatType === 'n' && ph > .02 && ph < .2 ? Math.sin((ph - .02) / .18 * Math.PI) : 0;
        const ven = (beatType === 'n' ? (ph > .2 && ph < .55 ? Math.sin((ph - .2) / .35 * Math.PI) : 0) : (ph > .05 && ph < .45 ? Math.sin((ph - .05) / .4 * Math.PI) * .8 : 0));
        [[RA, atr], [LA, atr], [RV, ven], [LV, ven]].forEach(([m, k]) => { const b = m.userData.base, s = 1 - .12 * k; m.scale.set(b[0] * s, b[1] * s, b[2] * s); m.material.emissive.setRGB(k * .35, k * .22, 0); });
        glow(SA, beatType === 'n' && ph < .06 ? 1 : 0); glow(AV, beatType === 'n' && ph > .1 && ph < .19 ? 1 : 0);
        const cond = beatType === 'n' && ph > .17 && ph < .24 ? 1 : 0; [his, bl, br].forEach(m => glow(m, cond));
        pvcSite.visible = beatType === 'v'; glow(pvcSite, beatType === 'v' && ph < .15 ? 1 : .2);
      }
      heart.rotation.y = Math.sin(t * .2) * .08;
      S.draw();
      /* vẽ điện tâm đồ cuộn */
      const { W, H: Hh } = cv; const speed = W / 4; x += dt * speed; trace.push([x, y]); while (trace.length && trace[0][0] < x - W) trace.shift();
      ctx.clearRect(0, 0, W, Hh); ctx.strokeStyle = P.line; ctx.lineWidth = .5; for (let gx = 0; gx < W; gx += 20) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, Hh); ctx.stroke(); } for (let gy = 0; gy < Hh; gy += 20) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      ctx.strokeStyle = vf ? P.r : P.g; ctx.lineWidth = 2; ctx.beginPath(); trace.forEach(([a, b], i) => { const X = a - (x - W), Y = Hh * .62 - b * Hh * .42; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke();
      H.text(ctx, 'Điện tâm đồ (mô phỏng)', 8, 16, P.mute, 11, 600);
      if (!stop._n || t - stop._n > .4) { stop._n = t; root.querySelector('#hrd').innerHTML = vf ? `<span style="color:${P.r}"><b>Rung thất: tim chỉ rung, không bơm được máu.</b> Gọi 115, ép tim ngay, dùng AED nếu có.</span>` : `<span>Nhịp <b>${bpm}</b>/phút</span><span>Đã đập <b>${beats}</b> nhịp, trong đó <b>${pvcs}</b> ngoại tâm thu</span><span>${beatType === 'v' ? '<b style="color:' + P.o + '">Nhịp này đến từ tâm thất: QRS rộng, không có sóng P</b>' : 'Nhịp xoang bình thường: P → QRS → T'}</span>`; }
    });
    return () => { stop(); S.stop(); cv.stop(); };
  }
});
/* ---------- 7. Tế bào và các kênh ion khi thiếu magie (2D) ---------- */
SIMS.push({
  id: 'mg', dim: '2D', title: 'Tế bào và các kênh canxi, natri, kali khi thiếu magie',
  sub: 'Bơm ion cần năng lượng ATP gắn magie. Giảm magie để xem kali rò ra, canxi và natri dồn vào, cơ co quá mức.',
  y: ['Bơm natri–kali và bơm đẩy canxi dùng ATP; ATP chỉ hoạt động khi gắn với Mg²⁺ (Mg-ATP).', 'Magie là đồng yếu tố của bơm, không phải chính "cái bơm" (đính chính so với cách nói trên sóng).', 'Thiếu magie: kali khó giữ trong tế bào, canxi trong tế bào tăng, cơ dễ co quá mức (chuột rút), tim dễ loạn nhịp. Mốc "2–3 giờ sáng" chưa có bằng chứng.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('gm', 'Magie trong cơ thể', 0, 100, 5, 100, '%')}</div><div class="simread" id="grd"></div><div class="simview" id="gv"></div>`;
    const cv = H.canvas(root.querySelector('#gv'), W => W < 560 ? 1.3 : .56, 300, 560), ctx = cv.ctx;
    const ions = []; const KIND = { K: ['K⁺', '#1f9d7a'], Na: ['Na⁺', '#d9770f'], Ca: ['Ca²⁺', '#3f7fd9'], Mg: ['Mg²⁺', '#8a4fd1'] };
    const seed = (k, n, inside) => { for (let i = 0; i < n; i++) ions.push({ k, inside, a: Math.random() * Math.PI * 2, r: Math.random(), t: Math.random() * 10, mv: null }); };
    seed('K', 26, true); seed('Na', 4, true); seed('Ca', 1, true); seed('Mg', 10, true); seed('K', 4, false); seed('Na', 26, false); seed('Ca', 12, false); seed('Mg', 4, false);
    let mg = 1, twitch = 0;
    H.bindRange(root, 'gm', '%', v => mg = v / 100);
    const chan = [['K', -.35], ['Na', .55], ['Ca', 1.45], ['pump', 2.6], ['capump', 3.8]];
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const nar = W < 560, cx = nar ? W * .5 : W * .38, cy = nar ? Hh * .36 : Hh * .52, R = nar ? Math.min(W * .28, Hh * .26) : Math.min(W * .3, Hh * .4);
      const cnt = (k, ins) => ions.filter(i => i.k === k && i.inside === ins).length;
      /* chuyển động qua kênh: rò rỉ tự nhiên theo chênh lệch, bơm kéo ngược lại tuỳ magie */
      const pumpRate = mg * 2.4, leak = 1.1;
      const move = (k, from, to, rate) => { if (Math.random() < dt * rate) { const c = ions.find(i => i.k === k && i.inside === from && !i.mv); if (c) c.mv = { to, t: 0, ang: chan.find(x => x[0] === (k === 'K' && !to ? 'K' : k === 'Na' && to ? 'Na' : k === 'Ca' && to ? 'Ca' : k === 'Ca' ? 'capump' : 'pump'))[1] }; } };
      move('K', true, false, leak * (1.2 - mg * .2) * cnt('K', true) / 26); move('Na', false, true, leak * cnt('Na', false) / 26); move('Ca', false, true, leak * .6 * cnt('Ca', false) / 12 * (1.6 - mg * .6));
      move('Na', true, false, pumpRate * Math.min(1, cnt('Na', true) / 4)); move('K', false, true, pumpRate * .7 * Math.min(1, cnt('K', false) / 4)); move('Ca', true, false, pumpRate * .9 * Math.min(1, cnt('Ca', true) / 2));
      if (mg < .6) move('Mg', true, false, (.6 - mg) * 1.5);
      if (mg > .7) move('Mg', false, true, (mg - .7) * 1.5);
      /* màng tế bào */
      ctx.fillStyle = P.g2; ctx.strokeStyle = P.g; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.fill(); ctx.stroke();
      H.text(ctx, 'trong tế bào', cx, cy + R * .78, P.g, 12, 700, 'center'); H.text(ctx, 'ngoài tế bào', W * .02, 18, P.mute, 12, 700);
      chan.forEach(([k, a]) => { const x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R; const isPump = k === 'pump' || k === 'capump'; ctx.fillStyle = isPump ? (mg > .3 ? P.purple : P.mute) : KIND[k][1]; ctx.beginPath(); ctx.arc(x, y, isPump ? 11 : 8, 0, 7); ctx.fill(); H.text(ctx, isPump ? (k === 'pump' ? 'bơm Na–K' : 'bơm Ca') : 'kênh ' + KIND[k][0], x + Math.cos(a) * 22, y + Math.sin(a) * 22 + 4, P.ink, 11, 700, Math.cos(a) > .2 ? 'left' : Math.cos(a) < -.2 ? 'right' : 'center'); if (isPump) { ctx.save(); ctx.translate(x, y); ctx.rotate(t * 3 * mg); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke(); ctx.restore(); } });
      ions.forEach(i => { i.t += dt; let x, y;
        if (i.mv) { i.mv.t += dt * 1.2; const a = i.mv.ang, r0 = i.mv.to ? R * 1.25 : R * .7, r1 = i.mv.to ? R * .7 : R * 1.25, r = H.lerp(r0, r1, Math.min(1, i.mv.t)); x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r; if (i.mv.t >= 1) { i.inside = i.mv.to; i.mv = null; i.a = a; i.r = .9; } }
        else if (i.inside) { const r = R * (.15 + .7 * i.r); x = cx + Math.cos(i.a + i.t * .3) * r; y = cy + Math.sin(i.a + i.t * .3) * r; }
        else { const ox = (i.a / (Math.PI * 2)), oy = i.r; x = W * .03 + ((ox * W + i.t * 12) % (W * .94)); y = 26 + oy * ((nar ? Hh * .68 : Hh) - 40); if (Math.hypot(x - cx, y - cy) < R * 1.15) { x = x < cx ? cx - R * 1.2 - (oy * 30) : cx + R * 1.2 + oy * 30; } }
        ctx.fillStyle = KIND[i.k][1]; ctx.beginPath(); ctx.arc(x, y, 4, 0, 7); ctx.fill(); });
      /* sợi cơ: co nhiều khi canxi trong tế bào cao */
      const caIn = cnt('Ca', true), kIn = cnt('K', true); twitch = H.lerp(twitch, H.clamp((caIn - 1) / 6, 0, 1), dt * 2);
      const fx = nar ? W * .06 : W * .74, fw = nar ? W * .5 : W * .22, fy = nar ? Hh * .78 : Hh * .3; const sq = 1 - twitch * .35 + (twitch > .5 ? Math.sin(t * 25) * .03 : 0);
      H.text(ctx, 'sợi cơ', fx + fw / 2, fy - 12, P.ink, 12, 700, 'center');
      ctx.fillStyle = P.r2; ctx.strokeStyle = P.r; ctx.lineWidth = 1.5; H.rrect(ctx, fx + fw * (1 - sq) / 2, fy, fw * sq, 34, 12); ctx.fill(); ctx.stroke();
      H.text(ctx, twitch > .5 ? 'co quá mức (chuột rút)' : twitch > .2 ? 'hơi căng' : 'thả lỏng bình thường', fx + fw / 2, fy + 56, twitch > .5 ? P.r : P.mute, 11, 600, 'center');
      /* chú giải */
      Object.entries(KIND).forEach(([k, [n, c]], j) => { ctx.fillStyle = c; ctx.beginPath(); const lx = nar ? W * .66 : fx + 6, ly = nar ? Hh * .76 : Hh * .6; ctx.arc(lx, ly + j * 18, 4, 0, 7); ctx.fill(); H.text(ctx, n, lx + 10, ly + j * 18 + 4, P.ink, 11, 600); });
      if (!stop._n || t - stop._n > .5) { stop._n = t; root.querySelector('#grd').innerHTML = `<span>Bơm chạy <b>${Math.round(mg * 100)}%</b> công suất</span><span>K⁺ trong tế bào: <b>${kIn}</b></span><span>Ca²⁺ trong tế bào: <b>${caIn}</b></span><span>${twitch > .5 ? '<b style="color:' + P.r + '">Cơ dễ chuột rút, tim dễ loạn nhịp</b>' : 'Điện thế màng ổn định'}</span>`; }
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- 8. Tàu lipoprotein: VLDL → IDL → LDL và xe gom HDL (2D) ---------- */
SIMS.push({
  id: 'lipo', dim: '2D', title: 'Tàu lipoprotein: VLDL nhả hàng thành LDL, xe HDL gom về gan',
  sub: 'Gan đóng tàu VLDL chở mỡ trung tính (TG). Tàu nhả dần TG, nhỏ lại thành LDL chở cholesterol. Thử ăn nhiều đường hoặc giảm thụ thể LDL ở gan.',
  y: ['Gan tạo VLDL giàu triglycerid; enzym lipoprotein lipase ở thành mạch "tháo hàng" TG cho cơ, mỡ dùng, VLDL nhỏ dần thành IDL rồi LDL.', 'LDL chở chủ yếu cholesterol (đính chính: TG là hàng của VLDL và chylomicron). Gan thu hồi LDL qua thụ thể LDL; thụ thể ít thì LDL lưu lại lâu trong máu, dễ thấm vào thành mạch.', 'HDL gom cholesterol thừa từ mô và thành mạch đưa về gan (vận chuyển ngược).'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.toggle('ls', 'Ăn nhiều đường, tinh bột tinh chế, rượu bia', false)}${H.range('lr', 'Thụ thể LDL ở gan', 20, 100, 10, 100, '%')}${H.range('lh', 'Vận động (tăng HDL)', 0, 100, 10, 40, '%')}</div><div class="simread" id="lrd"></div><div class="simview" id="lv"></div>`;
    const cv = H.canvas(root.querySelector('#lv'), W => W < 560 ? .95 : .5, 280, 460), ctx = cv.ctx;
    const ships = [], hdls = []; let acc = 0, accH = 0, plaque = 0;
    const g = id => +root.querySelector('#' + id).value / 100, sugar = () => root.querySelector('#ls').checked;
    H.bindRange(root, 'lr', '%'); H.bindRange(root, 'lh', '%');
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const vy = Hh * .32, vh = Hh * .4, rec = g('lr'), act = g('lh');
      /* mạch máu */
      ctx.fillStyle = P.r2; H.rrect(ctx, W * .16, vy, W * .84, vh, 18); ctx.fill();
      ctx.fillStyle = P.o; ctx.globalAlpha = .7; H.rrect(ctx, W * .5, vy + vh - 6 - plaque * 22, W * .18, 6 + plaque * 22, 8); ctx.fill(); ctx.globalAlpha = 1;
      H.text(ctx, 'mảng xơ vữa', W * .59, vy + vh + 16, P.o, 11, 600, 'center');
      /* gan */
      ctx.fillStyle = P.chip; ctx.strokeStyle = P.g; ctx.lineWidth = 2; H.rrect(ctx, 6, vy - 10, W * .14, vh + 20, 16); ctx.fill(); ctx.stroke(); H.text(ctx, 'Gan', 6 + W * .07, vy + vh / 2, P.g, 14, 800, 'center', 'middle');
      H.text(ctx, 'cơ, mỡ nhận TG', W * .35, vy - 10, P.mute, 11, 600, 'center');
      acc += dt * (sugar() ? 1.6 : .7); while (acc > 1) { acc--; ships.push({ x: W * .17, y: vy + vh * (.25 + Math.random() * .5), tg: 1, ch: .35, home: false }); }
      accH += dt * (.3 + act); while (accH > 1) { accH--; hdls.push({ x: W * .98, y: vy + vh * (.2 + Math.random() * .6), load: 0 }); }
      for (let i = ships.length - 1; i >= 0; i--) { const s = ships[i];
        if (!s.home) { s.x += dt * W * .07; if (s.x > W * .25 && s.tg > .05) s.tg = Math.max(0, s.tg - dt * .35); if (s.x > W * .95) { s.home = true; } }
        else { s.x -= dt * W * .07; if (s.x < W * .2 && Math.random() < dt * rec * 3) { ships.splice(i, 1); continue; } if (s.x < W * .17) { s.x = W * .17; s.home = false; } }
        if (s.tg < .1 && s.x > W * .5 && s.x < W * .68 && Math.random() < dt * .06 * (1.3 - rec)) plaque = Math.min(1, plaque + .02);
        const r = 6 + s.tg * 9 + s.ch * 4; ctx.fillStyle = P.panel; ctx.strokeStyle = s.tg > .5 ? P.o : s.tg > .15 ? P.yel : P.r; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, r, 0, 7); ctx.fill(); ctx.stroke();
        const nT = Math.round(s.tg * 5), nC = 2; for (let k = 0; k < nT + nC; k++) { const a = k / (nT + nC) * Math.PI * 2 + t; ctx.fillStyle = k < nT ? P.o : P.yel; ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * r * .5, s.y + Math.sin(a) * r * .5, 2, 0, 7); ctx.fill(); }
      }
      for (let i = hdls.length - 1; i >= 0; i--) { const h = hdls[i]; h.x -= dt * W * .09; if (h.x > W * .5 && h.x < W * .68 && plaque > 0 && Math.random() < dt * .5) { plaque = Math.max(0, plaque - .006 * (1 + act)); h.load = Math.min(1, h.load + .3); } if (h.x < W * .18) { hdls.splice(i, 1); continue; } ctx.fillStyle = P.g; ctx.beginPath(); ctx.arc(h.x, h.y, 5 + h.load * 2, 0, 7); ctx.fill(); }
      if (ships.length > 60) ships.splice(0, ships.length - 60);
      const tgN = ships.reduce((a, s) => a + s.tg, 0), ldlN = ships.filter(s => s.tg < .15).length;
      /* chú giải */
      const nar = W < 560; [['VLDL (nhiều TG)', P.o], ['IDL', P.yel], ['LDL (chủ yếu cholesterol)', P.r], ['HDL gom về gan', P.g]].forEach(([n, c], j) => { const x = nar ? 8 + (j % 2) * (W / 2) : 8 + j * (W / 4), ly = nar ? Hh - 30 + Math.floor(j / 2) * 18 : Hh - 18; ctx.strokeStyle = ctx.fillStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + 5, ly - 4, 5, 0, 7); j === 3 ? ctx.fill() : ctx.stroke(); H.text(ctx, n, x + 14, ly, P.ink, 11, 600); });
      H.text(ctx, nar ? 'cam: mỡ TG · vàng: cholesterol' : 'chấm cam: mỡ trung tính TG · chấm vàng: cholesterol', W - 6, 16, P.mute, 11, 500, 'right');
      if (!stop._n || t - stop._n > .5) { stop._n = t; root.querySelector('#lrd').innerHTML = `<span>TG trong máu: <b>${tgN > 9 ? 'cao' : tgN > 5 ? 'vừa' : 'thấp'}</b></span><span>Số tàu LDL đang lưu hành: <b>${ldlN}</b></span><span>Mảng xơ vữa: <b style="color:${plaque > .5 ? P.r : P.ink}">${Math.round(plaque * 100)}%</b></span>`; }
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ================= Bản 6: thêm mô phỏng (phần 1) ================= */
const btns = (id, opts, val) => `<div class="sctl"><span class="slab">${opts.label}</span><div class="chips simchips" id="${id}">${opts.items.map(([k, n]) => `<button type="button" class="chip ${k === val ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div></div>`;
const bindBtns = (root, id, f) => { const box = root.querySelector('#' + id); let cur = box.querySelector('.on').dataset.v; box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { box.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); cur = b.dataset.v; f && f(cur); }); return () => cur; };
const readout = (root, id, html) => { const el = root.querySelector('#' + id); if (el._h !== html) { el.innerHTML = html; el._h = html; } };

/* ---------- Sốt: ba giai đoạn và các kiểu đường sốt ---------- */
SIMS.push({
  id: 'sot', dim: '2D', cat: 'Bệnh thường gặp', title: 'Cơn sốt: vùng dưới đồi "cài đặt" nhiệt độ mới',
  sub: 'Đường đứt là mức não cài đặt, đường liền là thân nhiệt đuổi theo. Chọn kiểu sốt, bật thuốc hạ sốt để xem từng giai đoạn nên chườm ấm hay mát.',
  y: ['Sốt do vùng dưới đồi nâng "điểm đặt" nhiệt độ (qua prostaglandin E2); rét run ở pha tăng là cơ co để sinh nhiệt, không phải co giật.', 'Pha tăng: co mạch, da lạnh, nên ủ ấm; pha giữ: da nóng hồng; pha hạ: vã mồ hôi, có thể lau mát. Chườm lạnh khi đang rét run làm khó chịu thêm.', 'Kiểu đường sốt chỉ gợi ý; dấu hiệu nguy hiểm (li bì, khó thở, co giật, sốt cao kéo dài, trẻ dưới 3 tháng) cần đi khám, bất kể kiểu sốt.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('fk', { label: 'Kiểu sốt', items: [['co', 'Một cơn sốt'], ['tg', 'Sốt thư giãn (virus)'], ['lt', 'Sốt cao liên tục'], ['cn', 'Sốt từng cơn, tụt dưới 37']] }, 'co')}${H.range('fp', 'Mức cài đặt khi sốt', 38, 41, .5, 40, '°C')}${H.toggle('fm', 'Uống thuốc hạ sốt lúc giữa cơn', false)}</div><div class="simread" id="frd"></div><div class="simview" id="fv"></div>`;
    const cv = H.canvas(root.querySelector('#fv'), W => W < 560 ? .9 : .5, 300, 520), ctx = cv.ctx;
    const kind = bindBtns(root, 'fk'); H.bindRange(root, 'fp', '°C', null, v => v.toLocaleString('vi-VN'));
    const g = id => +root.querySelector('#' + id).value;
    /* điểm đặt theo thời gian (giờ), mô phỏng 72 giờ */
    const setp = (k, t, pk) => { const b = 37; if (k === 'co') return t < 6 ? b : t < 30 ? pk : b;
      if (k === 'tg') return t < 4 ? b : pk - (pk - 38.2) * (.5 - .5 * Math.cos(2 * Math.PI * (t - 4) / 12));
      if (k === 'lt') return t < 4 ? b : t < 60 ? pk - .4 * (.5 - .5 * Math.cos(2 * Math.PI * (t - 4) / 24)) : b;
      const ph = ((t - 4) % 16 + 16) % 16; return t < 4 ? b : ph < 3 ? pk + .5 : ph < 5 ? 36.4 : 36.7; };
    let sim = [];
    const model = () => { const k = kind(), pk = g('fp'), med = root.querySelector('#fm').checked; let T = 37; sim = [];
      for (let i = 0; i <= 720; i++) { const t = i / 10; let sp = setp(k, t, pk); if (med && t > 14 && t < 20) sp = Math.max(37.3, sp - 1.6); T += (sp - T) * (sp > T ? .045 : .09); sim.push([t, T, sp]); } };
    root.querySelector('#fm').onchange = model; root.querySelector('#fk').addEventListener('click', model); root.querySelector('#fp').addEventListener('input', model); model();
    let cur = 0;
    const stop = H.anim((dt, tt) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); cur = (cur + dt * 4) % 72;
      const nar = W < 560, cx = nar ? 34 : 120, cw = W - cx - 10, cy = 24, ch = Hh - cy - (nar ? 110 : 40);
      const i = Math.min(sim.length - 1, Math.round(cur * 10)), [t, T, sp] = sim[i], prev = sim[Math.max(0, i - 5)];
      const rising = sp - T > .25, falling = T - sp > .25;
      const ph = rising ? ['Pha tăng', 'Rét run, da tái lạnh, nổi da gà, muốn đắp chăn', 'Ủ ấm, không chườm lạnh', P.blue] : falling ? ['Pha hạ', 'Vã mồ hôi, khoan khoái', 'Nếu chườm thì lau mát; thường không cần', P.g] : T > 37.6 ? ['Pha giữ', 'Da nóng hồng, hết run, dễ chịu hơn', 'Chườm ấm nếu muốn, uống đủ nước', P.r] : ['Bình thường', 'Thân nhiệt ở mức cài đặt', '', P.mute];
      H.chart(ctx, cx, cy, cw, ch, { pal: P, x0: 0, x1: 72, y0: 35.5, y1: 42, ylab: '°C', yt: [36, 37, 38, 39, 40, 41], xt: [[0, '0'], [24, '24 giờ'], [48, '48 giờ'], [72, '72 giờ']],
        bands: [{ lo: 37.5, hi: 38.5, c: P.o2 }, { lo: 38.5, hi: 42, c: P.r2 }],
        lines: [{ d: sim.map(x => [x[0], x[2]]), c: P.mute, w: 1.5, dash: [6, 4] }, { d: sim.slice(0, i + 1).map(x => [x[0], x[1]]), c: P.r, w: 3 }] });
      const X = cx + t / 72 * cw, Y = cy + ch - (T - 35.5) / 6.5 * ch; ctx.fillStyle = ph[3]; ctx.beginPath(); ctx.arc(X, Y, 6, 0, 7); ctx.fill();
      /* nhiệt kế */
      const tx = nar ? W - 26 : 46, ty = nar ? Hh - 96 : cy + 4, th = nar ? 80 : ch - 20;
      ctx.strokeStyle = P.line; ctx.lineWidth = 2; H.rrect(ctx, tx - 7, ty, 14, th, 7); ctx.stroke();
      const lv = H.clamp((T - 35) / 7, 0, 1); ctx.fillStyle = P.r; ctx.fillRect(tx - 3, ty + th - lv * th, 6, lv * th); ctx.beginPath(); ctx.arc(tx, ty + th + 8, 10, 0, 7); ctx.fill();
      H.text(ctx, T.toFixed(1).replace('.', ',') + '°', tx + (nar ? -14 : 16), ty + th + 12, P.ink, 15, 800, nar ? 'right' : 'left');
      if (nar) { H.text(ctx, ph[0] + ': ' + ph[1], 10, Hh - 70, ph[3], 12, 700); if (ph[2]) H.text(ctx, '→ ' + ph[2], 10, Hh - 50, P.ink, 12, 600); }
      readout(root, 'frd', `<span>Não cài đặt <b>${sp.toFixed(1).replace('.', ',')}°C</b></span><span>Thân nhiệt <b>${T.toFixed(1).replace('.', ',')}°C</b></span><span style="color:${ph[3]}"><b>${ph[0]}</b>: ${ph[1]}</span>${ph[2] ? `<span>${ph[2]}</span>` : ''}`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Sắt: kho, ô tô, ghế ngồi và hành khách ---------- */
SIMS.push({
  id: 'sat', dim: '2D', cat: 'Xét nghiệm', title: 'Bộ tứ chỉ số sắt: kho, ô tô, ghế ngồi và hành khách',
  sub: 'Ferritin là kho, transferrin là ô tô, TIBC là số ghế, sắt huyết thanh là hành khách. Chọn từng tình huống để xem bốn chỉ số lên xuống ra sao.',
  y: ['Ferritin phản ánh dự trữ sắt nhưng cũng tăng khi viêm, bệnh gan, chuyển hoá; ferritin thấp (< 30 ng/mL) gần như chắc chắn thiếu sắt.', 'Hepcidin do gan tiết, khoá cổng ferroportin ở ruột và đại thực bào; viêm làm hepcidin tăng nên sắt huyết thanh giảm dù kho đầy (thiếu máu do viêm).', 'Độ bão hoà transferrin (TSAT = sắt ÷ TIBC) < 20% gợi ý thiếu sắt cho tạo máu; > 45% kéo dài cần tìm thừa sắt. Thalassemia: hồng cầu nhỏ nhưng ferritin không thấp, không tự uống sắt.'],
  build(root, P) {
    const SC = { bt: ['Bình thường', [1, 1, 1, 1], 'Kho đủ, xe chở vừa khách.'], thieu: ['Thiếu sắt', [.15, 1.45, 1.4, .4], 'Kho rỗng: gan sản xuất thêm xe và ghế để gom từng nguyên tử sắt; khách ít. Giải bằng bổ sung sắt và tìm nguyên nhân mất máu.'], viem: ['Viêm (hepcidin)', [1.9, .7, .7, .45], '"Cảnh sát trưởng" hepcidin khoá cổng: kho đầy mà khách trên đường ít. Uống thêm sắt không giải quyết được, phải chữa viêm.'], ti: ['Ti thể hỏng (nguyên bào sắt)', [1.8, .8, .8, 1.7], 'Nhà máy ở tuỷ xương hỏng, xe quay lại lang thang: khách nhiều, kho đầy. Tuyệt đối không bổ sung sắt.'], thal: ['Thalassemia', [1.2, 1, 1, 1.1], 'Hồng cầu nhỏ do lỗi gen hemoglobin, kho sắt không thấp. Không tự uống sắt; cần điện di huyết sắc tố.'] };
    root.innerHTML = `<div class="simctl">${btns('ik', { label: 'Tình huống', items: Object.entries(SC).map(([k, v]) => [k, v[0]]) }, 'bt')}</div><div class="simread" id="ird"></div><div class="simview" id="iv"></div>`;
    const cv = H.canvas(root.querySelector('#iv'), W => W < 560 ? 1.15 : .55, 340, 560), ctx = cv.ctx;
    const kind = bindBtns(root, 'ik'); let cur = [1, 1, 1, 1];
    const cars = [...Array(8)].map((_, i) => ({ t: i / 8 }));
    const stop = H.anim((dt, tt) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const s = SC[kind()], nar = W < 560;
      cur = cur.map((v, i) => v + (s[1][i] - v) * Math.min(1, dt * 3));
      const [fer, tf, tibc, fe] = cur;
      const dh = nar ? Hh * .5 : Hh;
      /* sơ đồ: ruột → cổng → đường → kho, tuỷ */
      const gx = W * .04, gy = dh * .5, rx = nar ? W * .2 : Math.min(W * .14, 120);
      ctx.fillStyle = P.o2; ctx.strokeStyle = P.o; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(gx + rx * .5, gy, rx * .5, 0, 7); ctx.fill(); ctx.stroke();
      H.text(ctx, 'tế bào ruột', gx + rx * .5, gy - rx * .5 - 8, P.ink, 12, 700, 'center'); H.text(ctx, 'DMT1 vào', gx + 2, gy + rx * .5 + 16, P.mute, 11, 500);
      const gateX = gx + rx + 4, lock = kind() === 'viem';
      ctx.fillStyle = lock ? P.r : P.g; ctx.fillRect(gateX, gy - 16, 8, 32); H.text(ctx, lock ? 'FPN1 bị khoá' : 'cổng FPN1', gateX + 4, gy + 46, lock ? P.r : P.mute, 11, 700, 'center');
      if (lock) H.text(ctx, '👮 hepcidin', gateX + 4, gy - 40, P.r, 12, 700, 'center');
      /* đường vòng cho xe */
      const L = gateX + 22, R = W * (nar ? .96 : .7), T = dh * .18, B = dh * .82;
      ctx.strokeStyle = P.line; ctx.lineWidth = 14; ctx.lineJoin = 'round'; H.rrect(ctx, L, T, R - L, B - T, 30); ctx.stroke(); ctx.lineWidth = 1;
      const per = 2 * (R - L + B - T), at = u => { let d = (u % 1) * per; const w = R - L, h = B - T; if (d < w) return [L + d, T]; d -= w; if (d < h) return [R, T + d]; d -= h; if (d < w) return [R - d, B]; d -= w; return [L, B - d]; };
      /* kho ferritin và tuỷ xương */
      const kx = L + (R - L) * .5, kw = Math.min(110, (R - L) * .42), kh = (B - T) * .44, ky = T + (B - T) * .28;
      ctx.strokeStyle = P.purple; ctx.lineWidth = 2; ctx.strokeRect(kx - kw / 2, ky, kw, kh); ctx.fillStyle = P.purple; ctx.globalAlpha = .35; const fl = H.clamp(fer / 2, 0, 1); ctx.fillRect(kx - kw / 2, ky + kh * (1 - fl), kw, kh * fl); ctx.globalAlpha = 1;
      H.text(ctx, 'Kho ferritin', kx, ky - 6, P.purple, 12, 700, 'center'); H.text(ctx, '(gan, lách, tuỷ)', kx, ky + kh + 14, P.mute, 11, 500, 'center');
      const tz = kind() === 'ti'; H.text(ctx, tz ? '🏭💨 tuỷ xương: ti thể hỏng' : '🏭 tuỷ xương làm hồng cầu', R - 6, B + 22, tz ? P.r : P.mute, 11, 600, 'right');
      /* xe transferrin: số xe ~ tf, ghế ~ tibc, khách ~ fe */
      const nCar = Math.round(4 + tf * 4), seats = 4;
      cars.forEach((c, i) => { if (i >= nCar) return; c.t += dt * .05; const [x, y] = at(c.t); ctx.fillStyle = P.bg; ctx.strokeStyle = P.blue; ctx.lineWidth = 1.6; H.rrect(ctx, x - 13, y - 7, 26, 14, 4); ctx.fill(); ctx.stroke();
        const occ = H.clamp(Math.round(seats * .33 * fe / Math.max(.4, tibc) + (i % 3 === 0 ? .4 : 0)), 0, seats);
        for (let k = 0; k < seats; k++) { ctx.fillStyle = k < occ ? P.r : P.chip; ctx.beginPath(); ctx.arc(x - 8 + k * 5.4, y, 2.2, 0, 7); ctx.fill(); } });
      /* bảng bốn chỉ số */
      const tx = nar ? 10 : W * .74, ty = nar ? dh + 10 : 16, tw = nar ? W - 20 : W * .25;
      const rows = [['Ferritin', 'kho', fer], ['Transferrin', 'ô tô', tf], ['TIBC', 'ghế ngồi', tibc], ['Sắt huyết thanh', 'hành khách', fe]];
      const rh = nar ? 34 : Math.min(52, (Hh - 70) / 5);
      rows.forEach(([n, m, v], i) => { const y = ty + i * rh; ctx.fillStyle = P.panel; ctx.strokeStyle = P.line; H.rrect(ctx, tx, y, tw, rh - 6, 8); ctx.fill(); ctx.stroke();
        H.text(ctx, n, tx + 10, y + (rh - 6) / 2 - 2, P.ink, 13, 700, 'left', 'middle'); H.text(ctx, m, tx + 10, y + (rh - 6) / 2 + 12, P.mute, 11, 500, 'left', 'middle');
        const ar = v > 1.2 ? '↑' : v < .8 ? '↓' : '='; H.text(ctx, ar, tx + tw - 14, y + (rh - 6) / 2 + 2, ar === '↑' ? P.r : ar === '↓' ? P.blue : P.g, 22, 800, 'right', 'middle'); });
      const tsat = H.clamp(30 * fe / tibc, 3, 90);
      H.text(ctx, 'TSAT ≈ ' + Math.round(tsat) + '%', tx + 10, ty + 4 * rh + 14, tsat < 20 ? P.blue : tsat > 45 ? P.r : P.g, 14, 800);
      readout(root, 'ird', `<span><b>${s[0]}</b></span><span>${s[2]}</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Lectin: suy giảm theo nhiệt độ nấu ---------- */
SIMS.push({
  id: 'lectin', dim: '2D', cat: 'Ăn uống', title: 'Lectin trong đậu: nhiệt độ nào mới phá được?',
  sub: 'Bác sĩ vẽ hàm C(t) = C₀·e^(–λt): nhiệt càng cao, λ càng lớn, lectin giảm càng nhanh. Thử ngâm đậu, đổi cách nấu và thời gian.',
  y: ['Lectin PHA trong đậu tây đỏ sống gây nôn, tiêu chảy chỉ sau vài hạt; FDA khuyên ngâm ít nhất 5 giờ rồi đun sôi mạnh, không nấu bằng nồi hầm chậm.', 'Ở khoảng 80°C (hầm lửa liu riu), lectin gần như không bị phá; có báo cáo đậu nấu dưới sôi còn độc hơn đậu sống.', 'Đậu đã nấu chín kỹ là thực phẩm tốt cho tim mạch và đường huyết; mục tiêu là chế biến đúng, không phải bỏ đậu (0116). Đường cong trong mô phỏng là định tính.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('lk', { label: 'Cách nấu', items: [['80', 'Hầm chậm ~80°C'], ['100', 'Đun sôi 100°C'], ['121', 'Nồi áp suất 121°C']] }, '100')}${H.range('lt', 'Thời gian nấu', 0, 60, 1, 10, 'phút')}${H.toggle('ls', 'Ngâm đậu qua đêm, đổ nước ngâm', true)}</div><div class="simread" id="lrd"></div><div class="simview" id="lv"></div>`;
    const cv = H.canvas(root.querySelector('#lv'), W => W < 560 ? .8 : .45, 280, 460), ctx = cv.ctx;
    const kind = bindBtns(root, 'lk'); H.bindRange(root, 'lt', 'phút');
    const LAM = { 80: .004, 100: .32, 121: 1.4 }, COL = { 80: () => P.mute, 100: () => P.o, 121: () => P.r };
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const soak = root.querySelector('#ls').checked, tm = +root.querySelector('#lt').value, k = kind();
      const f = soak ? 1 : .45, C0 = soak ? 85 : 100, C = (kk, x) => C0 * Math.exp(-LAM[kk] * f * x);
      const cx = 44, cy = 22, cw = W - cx - 12, ch = Hh - cy - 34;
      const lines = ['80', '100', '121'].map(kk => ({ d: [...Array(121)].map((_, i) => [i / 2, C(kk, i / 2)]), c: COL[kk](), w: kk === k ? 3.5 : 1.5, dash: kk === k ? null : [5, 4] }));
      const ch1 = H.chart(ctx, cx, cy, cw, ch, { pal: P, x0: 0, x1: 60, y0: 0, y1: 105, ylab: 'Lectin còn lại, %', yt: [0, 25, 50, 75, 100], xt: [[0, '0'], [10, '10'], [30, '30'], [60, '60 phút']], bands: [{ lo: 0, hi: 3, c: P.g2, t: 'gần như an toàn' }], lines, marks: [{ x: tm, t: tm + ' phút', c: COL[k]() }] });
      H.text(ctx, 'C(t) = C₀·e^(–λt)', W - 14, cy + 34, P.mute, 13, 700, 'right');
      const left = C(k, tm); ctx.fillStyle = COL[k](); ctx.beginPath(); ctx.arc(ch1.X(tm), ch1.Y(left), 6, 0, 7); ctx.fill();
      /* nồi đậu */
      const pots = Math.min(28, W * .05), px = W - 30 - pots * 2, py = Hh - 64; ctx.fillStyle = P.chip; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; H.rrect(ctx, px - pots, py, pots * 2, pots * 1.2, 6); ctx.fill(); ctx.stroke();
      for (let i = 0; i < (k === '80' ? 2 : k === '100' ? 6 : 10); i++) { const bx = px - pots + 6 + ((i * 37) % (pots * 2 - 12)), by = py - 6 - ((t * (k === '121' ? 40 : 18) + i * 13) % 26); ctx.globalAlpha = .5; ctx.strokeStyle = P.mute; ctx.beginPath(); ctx.arc(bx, by, 3, 0, 7); ctx.stroke(); ctx.globalAlpha = 1; }
      readout(root, 'lrd', `<span>Còn khoảng <b>${left < 1 ? '< 1' : Math.round(left)}%</b> lectin sau ${tm} phút</span><span>${k === '80' ? 'Hầm chậm không phá được lectin: không nấu đậu sống bằng nồi hầm chậm' : left < 3 ? 'Đã nấu đủ để phá phần lớn lectin' : 'Cần nấu thêm'}</span>${soak ? '' : '<span>Không ngâm: hạt khô, nhiệt vào chậm hơn</span>'}`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Axit uric: hai nguồn, hai cửa thoát và cơn lũ ---------- */
SIMS.push({
  id: 'uric', dim: '2D', cat: 'Bệnh thường gặp', title: 'Axit uric: hai nguồn nước, hai cửa thoát và cơn lũ gút',
  sub: 'Bác sĩ ví axit uric như nước lũ: phần nhỏ từ ăn uống, phần lớn do cơ thể tự tạo; thoát chủ yếu qua thận. Vượt ngưỡng bão hoà thì tinh thể lắng ở khớp.',
  y: ['Khoảng 2/3 axit uric do cơ thể tự tạo từ chuyển hoá purin, 1/3 từ thức ăn; khoảng 2/3 thải qua thận, 1/3 qua ruột.', 'Axit uric bão hoà ở khoảng 6,8 mg/dL (≈ 405 µmol/L) ở 37°C; vượt mức này tinh thể urat có thể lắng ở khớp, nhất là khớp lạnh như ngón chân cái.', 'Rượu bia, đồ uống nhiều fructose làm tăng tạo và giảm thải urat; giảm cân, uống đủ nước giúp. Gút cần bác sĩ điều trị, không tự dùng thuốc hạ axit uric khi đang cơn cấp.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('uf', { label: 'Ăn uống purin', items: [['1', 'Ít'], ['2', 'Vừa'], ['3', 'Nhiều (nội tạng, hải sản)']] }, '2')}${H.toggle('ub', 'Rượu bia hoặc nước ngọt fructose', false)}${H.range('uw', 'Nước uống mỗi ngày', 800, 3000, 100, 1800, 'ml')}${H.range('uk', 'Chức năng thận', 30, 100, 5, 100, '%')}</div><div class="simread" id="urd"></div><div class="simview" id="uv"></div>`;
    const cv = H.canvas(root.querySelector('#uv'), W => W < 560 ? .9 : .48, 300, 500), ctx = cv.ctx;
    const food = bindBtns(root, 'uf'); H.bindRange(root, 'uw', 'ml'); H.bindRange(root, 'uk', '%');
    let lvl = 300, crys = [], drops = [], acc = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const nar = W < 560;
      const fd = { 1: 80, 2: 130, 3: 210 }[food()], beer = root.querySelector('#ub').checked, water = +root.querySelector('#uw').value, kid = +root.querySelector('#uk').value / 100;
      const prod = 400 + (beer ? 120 : 0), inp = fd + prod;
      const kidOut = kid * (beer ? .8 : 1) * (.75 + water / 6000), gut = .35;
      const target = inp / ((kidOut + gut) * 1.65); lvl += (target - lvl) * Math.min(1, dt * .8);
      const sat = 405;
      /* hồ chứa ở giữa */
      const lx = W * (nar ? .2 : .3), lw = W * (nar ? .6 : .4), ly = Hh * .28, lh = Hh * .48;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.strokeRect(lx, ly, lw, lh);
      const fill = H.clamp(lvl / 700, 0, 1); ctx.fillStyle = lvl > sat ? P.r2 : P.blue2; ctx.fillRect(lx + 1, ly + lh * (1 - fill), lw - 2, lh * fill);
      const sy = ly + lh * (1 - sat / 700); ctx.strokeStyle = P.r; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(lx - 6, sy); ctx.lineTo(lx + lw + 6, sy); ctx.stroke(); ctx.setLineDash([]);
      H.text(ctx, 'ngưỡng bão hoà ~405 µmol/L', lx + lw - 4, sy - 5, P.r, 11, 700, 'right');
      H.text(ctx, 'Axit uric máu', lx + lw / 2, ly - 8, P.ink, 13, 800, 'center');
      /* hai nguồn */
      acc += dt * 10; while (acc > 1) { acc--; const fromFood = Math.random() < fd / inp; drops.push({ src: fromFood, t: 0 }); }
      const srcF = [lx + lw * .25, 22], srcB = [lx + lw * .72, 22];
      H.text(ctx, 'ăn uống ~1/3', srcF[0], 14, P.o, 11, 700, 'center'); H.text(ctx, 'cơ thể tự tạo ~2/3', srcB[0], 14, P.purple, 11, 700, 'center');
      for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.t += dt * .9; if (d.t > 1) { drops.splice(i, 1); continue; } const s = d.src ? srcF : srcB; ctx.fillStyle = d.src ? P.o : P.purple; ctx.beginPath(); ctx.arc(s[0] + Math.sin(i) * 8, s[1] + 8 + d.t * (ly + lh * (1 - fill) - s[1] - 8), 2.6, 0, 7); ctx.fill(); }
      /* hai cửa thoát */
      const kw = 6 + 14 * kidOut, gw = 6 + 14 * gut;
      ctx.fillStyle = P.blue; ctx.fillRect(lx + lw * .2, ly + lh, kw, Hh * .12); H.text(ctx, 'thận ~2/3', lx + lw * .2, ly + lh + Hh * .12 + 14, P.blue, 11, 700, 'left');
      ctx.fillStyle = P.g; ctx.fillRect(lx + lw * .75, ly + lh, gw, Hh * .12); H.text(ctx, 'ruột ~1/3', lx + lw * .75, ly + lh + Hh * .12 + 14, P.g, 11, 700, 'left');
      /* khớp ngón chân và tinh thể */
      const jx = nar ? W * .5 : W * .84, jy = nar ? Hh - 30 : Hh * .55;
      if (!nar) { ctx.fillStyle = P.chip; ctx.strokeStyle = P.line; ctx.beginPath(); ctx.ellipse(jx, jy, 48, 30, 0, 0, 7); ctx.fill(); ctx.stroke(); H.text(ctx, 'khớp ngón chân cái', jx, jy + 48, P.mute, 11, 600, 'center'); }
      if (lvl > sat && crys.length < 60 && Math.random() < dt * (lvl - sat) / 40) crys.push({ x: (Math.random() - .5) * 70, y: (Math.random() - .5) * 40, a: Math.random() * 3 });
      if (lvl < sat - 30 && crys.length && Math.random() < dt * 2) crys.pop();
      if (!nar) { ctx.strokeStyle = P.r; ctx.lineWidth = 1.5; crys.forEach(c => { ctx.beginPath(); ctx.moveTo(jx + c.x - 4 * Math.cos(c.a), jy + c.y - 4 * Math.sin(c.a)); ctx.lineTo(jx + c.x + 4 * Math.cos(c.a), jy + c.y + 4 * Math.sin(c.a)); ctx.stroke(); }); }
      readout(root, 'urd', `<span>Axit uric khoảng <b>${Math.round(lvl)} µmol/L</b> (${H.fmt(lvl / 59.48)} mg/dL)</span><span>${lvl > sat ? '<b style="color:' + P.r + '">Vượt ngưỡng bão hoà: tinh thể urat có thể lắng</b>' : 'Dưới ngưỡng bão hoà'}</span>${!nar ? '' : `<span>${crys.length} tinh thể ở khớp</span>`}`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Chỉ số và tải lượng đường huyết (GI, GL) ---------- */
SIMS.push({
  id: 'gl', dim: '2D', cat: 'Ăn uống', title: 'GI và GL: phép tính dưa hấu của bác sĩ',
  sub: 'GI cho biết đường lên nhanh hay chậm, GL tính thêm ăn bao nhiêu: GL = GI × gam tinh bột ÷ 100. Đổi món, khẩu phần và thứ tự ăn để xem đường cong.',
  y: ['GL < 10 là thấp, 11–19 trung bình, ≥ 20 cao. Dưa hấu GI cao (~72) nhưng ít tinh bột nên một miếng vừa có GL thấp.', 'Ăn rau, đạm trước tinh bột 10–15 phút làm đỉnh đường huyết sau ăn thấp hơn trong nhiều nghiên cứu nhỏ.', 'Số GI là trung bình từ bảng tra quốc tế, thay đổi theo giống, cách nấu, độ chín; đường cong trong mô phỏng là minh hoạ.'],
  build(root, P) {
    const F = { dh: ['Dưa hấu', 72, 7.6, 300], com: ['Cơm trắng', 73, 28, 150], lut: ['Cơm gạo lứt', 68, 23, 150], bm: ['Bánh mì trắng', 75, 49, 80], kl: ['Khoai lang luộc', 63, 20, 150], chuoi: ['Chuối', 51, 23, 120], tao: ['Táo', 36, 14, 150], xoi: ['Xôi nếp', 87, 30, 150] };
    root.innerHTML = `<div class="simctl">${btns('gf', { label: 'Món', items: Object.entries(F).map(([k, v]) => [k, v[0]]) }, 'dh')}${H.range('gg', 'Khẩu phần', 50, 500, 10, 300, 'g')}${H.toggle('go', 'Ăn rau, đạm trước', false)}</div><div class="simread" id="grd"></div><div class="simview" id="gv"></div>`;
    const cv = H.canvas(root.querySelector('#gv'), W => W < 560 ? .8 : .45, 280, 460), ctx = cv.ctx;
    const food = bindBtns(root, 'gf', k => { const i = root.querySelector('#gg'); i.value = F[k][3]; i.dispatchEvent(new Event('input')); }); H.bindRange(root, 'gg', 'g');
    let shown = null;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const f = F[food()], g = +root.querySelector('#gg').value, ord = root.querySelector('#go').checked;
      const carb = f[2] * g / 100, gl = f[1] * carb / 100;
      const peak = 5 + gl * .16 * (ord ? .7 : 1), tp = (f[1] > 70 ? 35 : f[1] > 55 ? 45 : 55) + (ord ? 15 : 0);
      const curve = [...Array(181)].map((_, m) => { const x = m; const r = x / tp; return [x, 5 + (peak - 5) * r * Math.exp(1 - r) * (x > tp * 2.6 ? Math.exp(-(x - tp * 2.6) / 30) : 1)]; });
      const key = food() + g + ord; if (shown !== key) shown = key;
      const cx = 44, cy = 22, cw = W - cx - 12, ch = Hh - cy - 34;
      H.chart(ctx, cx, cy, cw, ch, { pal: P, x0: 0, x1: 180, y0: 4, y1: 12, ylab: 'Đường huyết, mmol/L', yt: [5, 7.8, 10], xt: [[0, 'ăn'], [60, '1 giờ'], [120, '2 giờ'], [180, '3 giờ']], bands: [{ lo: 7.8, hi: 12, c: P.r2, t: 'cao sau ăn' }], lines: [{ d: curve, c: gl >= 20 ? P.r : gl > 10 ? P.o : P.g, w: 3 }] });
      /* thanh GL */
      const bx = W - 160, by = cy + 40, bw = 140; ctx.fillStyle = P.chip; H.rrect(ctx, bx, by, bw, 12, 6); ctx.fill(); const gw = H.clamp(gl / 40, 0, 1) * bw; ctx.fillStyle = gl >= 20 ? P.r : gl > 10 ? P.o : P.g; H.rrect(ctx, bx, by, Math.max(6, gw), 12, 6); ctx.fill();
      H.text(ctx, 'GL ' + H.fmt(gl), bx, by - 6, P.ink, 13, 800);
      readout(root, 'grd', `<span>${f[0]} <b>${g} g</b> chứa ~<b>${H.fmt(carb)} g</b> tinh bột, đường</span><span>GI <b>${f[1]}</b></span><span>GL = ${f[1]} × ${H.fmt(carb)} ÷ 100 = <b>${H.fmt(gl)}</b> (${gl >= 20 ? 'cao' : gl > 10 ? 'trung bình' : 'thấp'})</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Áp lực đĩa đệm theo tư thế ---------- */
SIMS.push({
  id: 'diadem', dim: '2D', cat: 'Xương khớp', title: 'Áp lực lên đĩa đệm theo tư thế',
  sub: 'Lấy đứng thẳng làm 100%: ngồi cúi, cúi xuống nâng vật làm đĩa đệm thắt lưng chịu gấp đôi, gấp ba. Chọn tư thế và vật nâng.',
  y: ['Số liệu theo đo áp lực đĩa L3 của Nachemson (thập niên 1960) và Wilke (1999); các nghiên cứu sau cho thấy ngồi thẳng không cao hơn đứng nhiều như số cũ.', 'Nguy hiểm nhất là vừa cúi vừa xoay vặn khi nâng vật (0033): nhân nhầy dễ đẩy ra sau, chèn rễ thần kinh.', 'Nâng vật: gập gối, giữ lưng thẳng, ôm vật sát người, xoay cả người bằng chân thay vì vặn thắt lưng.'],
  build(root, P) {
    const PO = { nam: ['Nằm ngửa', 25], nghieng: ['Nằm nghiêng', 75], dung: ['Đứng thẳng', 100], cui: ['Đứng cúi', 150], ngoi: ['Ngồi thẳng', 140], ngoicui: ['Ngồi cúi', 185], nang: ['Cúi nâng vật', 220], xoay: ['Cúi + xoay nâng vật', 275] };
    root.innerHTML = `<div class="simctl">${btns('dp', { label: 'Tư thế', items: Object.entries(PO).map(([k, v]) => [k, v[0]]) }, 'dung')}${H.range('dw', 'Cân nặng', 40, 110, 1, 60, 'kg')}</div><div class="simread" id="drd"></div><div class="simview" id="dv"></div>`;
    const cv = H.canvas(root.querySelector('#dv'), W => W < 560 ? .9 : .45, 300, 460), ctx = cv.ctx;
    const pose = bindBtns(root, 'dp'); H.bindRange(root, 'dw', 'kg');
    let ang = 0, pr = 100;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const k = pose(), p = PO[k][1], wkg = +root.querySelector('#dw').value;
      pr += (p - pr) * Math.min(1, dt * 4);
      const tgt = { nam: -90, nghieng: -90, dung: 0, cui: 45, ngoi: 0, ngoicui: 30, nang: 70, xoay: 70 }[k]; ang += (tgt - ang) * Math.min(1, dt * 4);
      const nar = W < 560, fx = nar ? W * .3 : W * .25, fy = Hh * .7, sc = Math.min(Hh / 300, 1.3);
      /* người que */
      ctx.save(); ctx.translate(fx, fy); ctx.strokeStyle = P.ink; ctx.lineWidth = 4; ctx.lineCap = 'round';
      const sit = k === 'ngoi' || k === 'ngoicui', lie = k === 'nam' || k === 'nghieng';
      if (lie) { ctx.translate(0, 40 * sc); }
      if (!lie) { ctx.beginPath(); if (sit) { ctx.moveTo(0, 0); ctx.lineTo(50 * sc, 0); ctx.lineTo(50 * sc, 60 * sc); ctx.moveTo(0, 0); ctx.lineTo(40 * sc, 0); } else { const knee = (k === 'nang' || k === 'xoay') ? 0 : 0; ctx.moveTo(0, 0); ctx.lineTo(-6 * sc, 60 * sc); ctx.moveTo(0, 0); ctx.lineTo(8 * sc + knee, 60 * sc); } ctx.stroke(); if (sit) { ctx.strokeStyle = P.line; ctx.beginPath(); ctx.moveTo(-10, 4); ctx.lineTo(60 * sc, 4); ctx.moveTo(-6, 4); ctx.lineTo(-6, 62 * sc); ctx.stroke(); ctx.strokeStyle = P.ink; } }
      ctx.rotate(ang * Math.PI / 180); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -80 * sc); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -96 * sc, 14 * sc, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -70 * sc); ctx.lineTo(18 * sc, -30 * sc); ctx.stroke();
      if (k === 'nang' || k === 'xoay') { ctx.fillStyle = P.o; ctx.fillRect(10 * sc, -30 * sc, 26 * sc, 22 * sc); }
      /* đĩa đệm ở thắt lưng */
      const sq = H.clamp(pr / 275, 0, 1); ctx.fillStyle = pr > 180 ? P.r : pr > 120 ? P.o : P.g; ctx.beginPath(); ctx.ellipse(0, -12 * sc, 9 * sc + sq * 4, 5 * sc - sq * 2.5, 0, 0, 7); ctx.fill();
      if (k === 'xoay') { ctx.strokeStyle = P.r; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, -50 * sc, 22 * sc, -.5, 2.2); ctx.stroke(); }
      ctx.restore();
      /* biểu đồ cột tất cả tư thế */
      const bx = nar ? 16 : W * .48, bw = nar ? W - 32 : W * .5, top = nar ? Hh * .02 : 20, rh = nar ? 0 : (Hh - 40) / 8;
      if (!nar) Object.entries(PO).forEach(([kk, [n, v]], i) => { const y = top + i * rh; const on = kk === k; ctx.fillStyle = on ? (v > 180 ? P.r : v > 120 ? P.o : P.g) : P.chip; H.rrect(ctx, bx + 120, y + 4, (bw - 160) * v / 275, rh - 10, 5); ctx.fill(); H.text(ctx, n, bx + 112, y + rh / 2 + 3, on ? P.ink : P.mute, 12, on ? 800 : 500, 'right'); H.text(ctx, v + '%', bx + 126 + (bw - 160) * v / 275, y + rh / 2 + 3, P.mute, 11, 600); });
      else { H.text(ctx, PO[k][0] + ': ' + Math.round(pr) + '%', W - 16, 30, pr > 180 ? P.r : pr > 120 ? P.o : P.ink, 18, 800, 'right'); }
      readout(root, 'drd', `<span>Áp lực đĩa đệm ~<b>${Math.round(pr)}%</b> so với đứng thẳng</span><span>Tương đương ~<b>${Math.round(wkg * .6 * pr / 100 * 1.4)} kg</b> lực ép lên đĩa thắt lưng (ước lượng thô)</span>${k === 'xoay' ? '<span style="color:' + P.r + '"><b>Vừa cúi vừa xoay: tư thế dễ thoát vị nhất</b></span>' : ''}`);
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ================= Bản 6: thêm mô phỏng (phần 2) ================= */

/* ---------- Nhịp tim khi tập: quỹ nhịp tim và thang màu ---------- */
SIMS.push({
  id: 'nhiptim', dim: '2D', cat: 'Vận động', title: 'Nhịp tim khi tập: quỹ nhịp tim và thang màu cường độ',
  sub: 'Quỹ nhịp tim = nhịp tối đa – nhịp lúc nghỉ. Nhịp mục tiêu = nhịp nghỉ + quỹ × cường độ (công thức Karvonen). Kéo tuổi, nhịp nghỉ và cường độ.',
  y: ['Nhịp tối đa ước tính 220 – tuổi chỉ là trung bình, sai lệch ±10–12 nhịp; công thức Tanaka 208 – 0,7 × tuổi sát hơn ở người lớn tuổi.', 'Vùng 60–70% quỹ nhịp tim là vùng "nói chuyện được", phù hợp tập nền tảng đốt mỡ; trên 85% chỉ nên ngắn và khi đã quen tập.', 'Người dùng thuốc chẹn beta, bệnh tim, tăng huyết áp chưa kiểm soát nên hỏi bác sĩ trước khi đặt mục tiêu nhịp tim.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('ha', 'Tuổi', 15, 85, 1, 45, '')}${H.range('hr', 'Nhịp tim lúc nghỉ', 45, 100, 1, 70, 'nhịp/phút')}${H.range('hi', 'Cường độ', 30, 95, 5, 65, '%')}${H.toggle('ht', 'Dùng công thức Tanaka (208 – 0,7 × tuổi)', false)}</div><div class="simread" id="hrd"></div><div class="simview" id="hv"></div>`;
    const cv = H.canvas(root.querySelector('#hv'), W => W < 560 ? .8 : .42, 280, 440), ctx = cv.ctx;
    ['ha', 'hr', 'hi'].forEach((id, i) => H.bindRange(root, id, ['', 'nhịp/phút', '%'][i]));
    const Z = [[50, 60, 'Khởi động', '#8aa0b4'], [60, 70, 'Đốt mỡ, nền tảng', '#3f9d6a'], [70, 80, 'Sức bền', '#d9a10f'], [80, 90, 'Ngưỡng', '#d9770f'], [90, 100, 'Tối đa', '#c63d2f']];
    let ph = 0, pulse = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const age = +root.querySelector('#ha').value, rest = +root.querySelector('#hr').value, inten = +root.querySelector('#hi').value / 100, tan = root.querySelector('#ht').checked;
      const max = Math.round(tan ? 208 - .7 * age : 220 - age), res = max - rest, tg = Math.round(rest + res * inten);
      const nar = W < 560, bx = 16, bw = W - 32, by = nar ? Hh * .55 : Hh * .62, bh = 26;
      /* thang màu */
      Z.forEach(([a, b, n, c]) => { const x0 = bx + bw * (a - 50) / 50, x1 = bx + bw * (b - 50) / 50; ctx.fillStyle = c; ctx.fillRect(x0, by, x1 - x0 - 2, bh); H.text(ctx, nar ? a + '%' : n, (x0 + x1) / 2, by + bh + 16, P.mute, 11, 600, 'center'); H.text(ctx, String(Math.round(rest + res * a / 100)), x0 + 2, by - 6, P.mute, 10, 500); });
      const mx = bx + bw * H.clamp((inten * 100 - 50) / 50, 0, 1); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(mx, by - 2); ctx.lineTo(mx - 7, by - 14); ctx.lineTo(mx + 7, by - 14); ctx.fill();
      /* quỹ nhịp tim: hai thanh */
      const qy = 24, qh = 18, sc = (bw - 10) / 220;
      ctx.fillStyle = P.chip; ctx.fillRect(bx, qy, max * sc, qh); ctx.fillStyle = P.mute; ctx.fillRect(bx, qy, rest * sc, qh); ctx.fillStyle = P.r; ctx.globalAlpha = .35; ctx.fillRect(bx + rest * sc, qy, res * sc, qh); ctx.globalAlpha = 1;
      H.text(ctx, 'nghỉ ' + rest, bx + 4, qy + 13, P.bg, 11, 700); H.text(ctx, 'quỹ ' + res, bx + rest * sc + 6, qy + 13, P.ink, 11, 700); H.text(ctx, 'tối đa ' + max, bx + max * sc + 4, qy + 13, P.ink, 11, 700);
      /* trái tim đập theo nhịp mục tiêu */
      ph += dt * tg / 60; if (ph > 1) { ph -= 1; pulse = 1; } pulse = Math.max(0, pulse - dt * 5);
      const hx = W / 2, hy = nar ? Hh * .32 : Hh * .38, hs = (nar ? 18 : 24) * (1 + pulse * .18);
      ctx.fillStyle = P.r; ctx.beginPath(); ctx.moveTo(hx, hy + hs); ctx.bezierCurveTo(hx - hs * 2, hy - hs * .2, hx - hs * .9, hy - hs * 1.6, hx, hy - hs * .5); ctx.bezierCurveTo(hx + hs * .9, hy - hs * 1.6, hx + hs * 2, hy - hs * .2, hx, hy + hs); ctx.fill();
      H.text(ctx, tg + ' nhịp/phút', hx + hs * 2.4, hy + 6, P.ink, 18, 800);
      const zn = Z.find(z => inten * 100 >= z[0] && inten * 100 < z[1]) || (inten * 100 < 50 ? [0, 50, 'Rất nhẹ', P.mute] : Z[4]);
      readout(root, 'hrd', `<span>Nhịp tối đa ~<b>${max}</b></span><span>Quỹ nhịp tim <b>${res}</b></span><span>Mục tiêu = ${rest} + ${res} × ${Math.round(inten * 100)}% = <b>${tg}</b> nhịp/phút</span><span>Vùng: <b>${zn[2]}</b></span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Cortisol trong 24 giờ ---------- */
SIMS.push({
  id: 'cortisol', dim: '2D', cat: 'Giấc ngủ, căng thẳng', title: 'Cortisol 24 giờ: sóng mềm buổi sáng, đừng để sóng nhọn buổi tối',
  sub: 'Cortisol khoẻ có một đỉnh sau khi thức dậy rồi giảm dần tới nửa đêm. Thêm căng thẳng buổi tối, ngủ muộn hay căng thẳng kéo dài để xem đường cong méo đi.',
  y: ['Đỉnh cortisol khoảng 30–45 phút sau khi thức (đáp ứng cortisol khi thức dậy), thấp nhất quanh nửa đêm; nhịp này do đồng hồ sinh học và ánh sáng điều khiển.', 'Căng thẳng kéo dài làm đường cong "dẹt": sáng không lên đủ, tối không xuống, gắn với mất ngủ, mệt mỏi, tăng mỡ bụng (0108).', 'Hormone sinh tồn không phải kẻ thù: vấn đề là bị "bật" liên tục. Hít thở chậm, ánh sáng buổi sáng, giảm màn hình buổi tối giúp lấy lại nhịp.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('cw', 'Giờ thức dậy', 4, 10, .5, 6, 'giờ')}${H.toggle('ce', 'Căng thẳng, cãi vã buổi tối', false)}${H.toggle('cl', 'Thức khuya, màn hình sau 23 giờ', false)}${H.toggle('cc', 'Căng thẳng kéo dài nhiều tuần', false)}${H.toggle('cb', 'Thở chậm 4-7-8 trước ngủ', false)}</div><div class="simread" id="crd"></div><div class="simview" id="cv0"></div>`;
    const cv = H.canvas(root.querySelector('#cv0'), W => W < 560 ? .75 : .4, 260, 420), ctx = cv.ctx;
    H.bindRange(root, 'cw', 'giờ', null, v => v.toLocaleString('vi-VN'));
    let cur = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); cur = (cur + dt * 2) % 24;
      const wk = +root.querySelector('#cw').value, ev = root.querySelector('#ce').checked, late = root.querySelector('#cl').checked, chr = root.querySelector('#cc').checked, br = root.querySelector('#cb').checked;
      const f = h => { const d = ((h - wk) % 24 + 24) % 24; let c = 4 + 14 * (d < .75 ? d / .75 : Math.exp(-(d - .75) / 4.5)); if (chr) c = 9 + (c - 9) * .45; if (ev) c += 7 * Math.exp(-Math.pow((h - 21) / 1.2, 2)) * (br ? .5 : 1); if (late) c += 4 * Math.exp(-Math.pow((((h - 24.5) % 24 + 24) % 24 > 12 ? ((h - 24.5) % 24 + 24) % 24 - 24 : ((h - 24.5) % 24 + 24) % 24) / 1.6, 2)); if (br && h > 21) c -= 1.2; return Math.max(2, c); };
      const d = [...Array(241)].map((_, i) => [i / 10, f(i / 10)]);
      const cx = 40, cy = 22, cw = W - cx - 12, ch = Hh - cy - 34;
      const o = H.chart(ctx, cx, cy, cw, ch, { pal: P, x0: 0, x1: 24, y0: 0, y1: 24, ylab: 'Cortisol (tương đối)', xt: [[0, '0h'], [6, '6h'], [12, '12h'], [18, '18h'], [24, '24h']], bands: [{ lo: 0, hi: 24, c: 'rgba(0,0,0,0)' }], lines: [{ d: [...Array(241)].map((_, i) => { const h = i / 10, dd = ((h - wk) % 24 + 24) % 24; return [h, 4 + 14 * (dd < .75 ? dd / .75 : Math.exp(-(dd - .75) / 4.5))]; }), c: P.mute, w: 1.5, dash: [5, 4] }, { d, c: P.o, w: 3 }], marks: [{ x: wk, t: 'thức', c: P.g }, { x: 22.5, t: 'nên ngủ', c: P.purple }] });
      ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(o.X(cur), o.Y(f(cur)), 5, 0, 7); ctx.fill();
      const night = f(23.5), morning = f(wk + .75);
      readout(root, 'crd', `<span>Đỉnh buổi sáng <b>${Math.round(morning)}</b></span><span>Lúc 23h30 <b>${Math.round(night)}</b></span><span>${night > 8 ? '<b style="color:' + P.r + '">Cortisol tối còn cao: khó ngủ, hay thức giấc</b>' : 'Tối xuống thấp: dễ vào giấc'}</span><span>Đường đứt: nhịp khoẻ</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Khoảng tham chiếu: phân bố chuẩn 95% ---------- */
SIMS.push({
  id: 'thamchieu', dim: '2D', cat: 'Xét nghiệm', title: 'Khoảng tham chiếu là gì? Chuông Gauss và "95% ở giữa"',
  sub: 'Khoảng tham chiếu lấy 95% người khoẻ ở giữa, nên 5% người khoẻ vẫn nằm ngoài. Kéo kết quả của bạn và số chỉ số trên phiếu để xem.',
  y: ['Khoảng tham chiếu là phân bố của một nhóm người được coi là khoẻ ở phòng xét nghiệm đó, không phải mức tối ưu hay khuyến cáo điều trị (0124).', 'Làm 20 chỉ số độc lập thì khả năng ít nhất một chỉ số "ngoài khoảng" ở người hoàn toàn khoẻ là khoảng 64%; vì thế bác sĩ đọc tổng thể, so với lần trước.', 'Mỗi phòng xét nghiệm có máy, hoá chất, quần thể khác nhau nên khoảng khác nhau; luôn đọc đơn vị trước con số.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('rz', 'Kết quả của bạn (độ lệch so với trung bình)', -3.5, 3.5, .1, 1.2, 'SD')}${H.range('rn', 'Số chỉ số trên phiếu', 1, 40, 1, 20, '')}${H.toggle('rb', 'Phòng xét nghiệm B (khoảng lệch lên một chút)', false)}</div><div class="simread" id="rrd"></div><div class="simview" id="rv"></div>`;
    const cv = H.canvas(root.querySelector('#rv'), W => W < 560 ? .75 : .4, 260, 420), ctx = cv.ctx;
    H.bindRange(root, 'rz', 'SD', null, v => v.toLocaleString('vi-VN')); H.bindRange(root, 'rn', '');
    const phi = z => { const t = 1 / (1 + .2316419 * Math.abs(z)), d = .3989423 * Math.exp(-z * z / 2), p = d * t * (.3193815 + t * (-.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p; };
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const z = +root.querySelector('#rz').value, n = +root.querySelector('#rn').value, lb = root.querySelector('#rb').checked, sh = lb ? .4 : 0;
      const cx = 20, cw = W - 40, by = Hh - 46, top = 30, X = v => cx + (v + 4) / 8 * cw, Y = v => by - v / .4 * (by - top);
      ctx.beginPath(); for (let v = -4; v <= 4; v += .05) { const y = Math.exp(-v * v / 2) * .3989; v === -4 ? ctx.moveTo(X(v), Y(y)) : ctx.lineTo(X(v), Y(y)); } ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke();
      const fillRange = (a, b, c) => { ctx.beginPath(); ctx.moveTo(X(a), by); for (let v = a; v <= b; v += .05) ctx.lineTo(X(v), Y(Math.exp(-v * v / 2) * .3989)); ctx.lineTo(X(b), by); ctx.closePath(); ctx.fillStyle = c; ctx.fill(); };
      fillRange(-1.96 + sh, 1.96 + sh, P.g2); fillRange(-4, -1.96 + sh, P.r2); fillRange(1.96 + sh, 4, P.r2);
      ctx.strokeStyle = P.line; ctx.beginPath(); ctx.moveTo(cx, by); ctx.lineTo(cx + cw, by); ctx.stroke();
      H.text(ctx, '95% người khoẻ', X(sh), Y(.2), P.g, 13, 800, 'center'); H.text(ctx, '2,5%', X(-2.8 + sh), Y(.04), P.r, 12, 700, 'center'); H.text(ctx, '2,5%', X(2.8 + sh), Y(.04), P.r, 12, 700, 'center');
      [[-1.96 + sh, 'giới hạn dưới'], [1.96 + sh, 'giới hạn trên']].forEach(([v, s]) => { ctx.strokeStyle = P.mute; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(X(v), top); ctx.lineTo(X(v), by); ctx.stroke(); ctx.setLineDash([]); H.text(ctx, s, X(v), by + 16, P.mute, 11, 600, 'center'); });
      const out = z < -1.96 + sh || z > 1.96 + sh; ctx.fillStyle = out ? P.r : P.blue; ctx.beginPath(); ctx.moveTo(X(z), by - 2); ctx.lineTo(X(z) - 8, by - 16); ctx.lineTo(X(z) + 8, by - 16); ctx.fill(); H.text(ctx, 'bạn', X(z), by - 20, out ? P.r : P.blue, 12, 800, 'center');
      const pct = Math.round(phi(z) * 100), pAny = 1 - Math.pow(.95, n);
      readout(root, 'rrd', `<span>Bạn cao hơn <b>${pct}%</b> người khoẻ</span><span>${out ? '<b style="color:' + P.r + '">Ngoài khoảng tham chiếu</b>' : 'Trong khoảng tham chiếu'}${lb ? ' (ở phòng B)' : ''}</span><span>Phiếu ${n} chỉ số: người khoẻ có <b>${Math.round(pAny * 100)}%</b> khả năng có ít nhất một chỉ số "ngoài khoảng"</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Albumin và phù: mao mạch giữ nước ---------- */
SIMS.push({
  id: 'phu', dim: '2D', cat: 'Xét nghiệm', title: 'Albumin giữ nước trong mạch: vì sao thiếu albumin thì phù',
  sub: 'Đầu động mạch, áp lực máu đẩy nước ra mô; đầu tĩnh mạch, albumin kéo nước về. Giảm albumin hoặc đứng lâu để xem nước đọng lại ở mô.',
  y: ['Albumin chiếm khoảng 60% protein huyết tương, tạo áp lực keo giữ nước trong lòng mạch; khoảng tham chiếu thường 35–50 g/L.', 'Albumin thấp gặp trong suy dinh dưỡng nặng, xơ gan, hội chứng thận hư, viêm kéo dài; phù thường rõ khi albumin dưới khoảng 25 g/L.', 'Truyền albumin là việc của bác sĩ với chỉ định rõ, không phải thuốc bổ (0076). Phù một bên chân, phù kèm khó thở cần đi khám.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('aa', 'Albumin máu', 15, 50, 1, 42, 'g/L')}${H.toggle('as', 'Đứng hoặc ngồi lâu, chân thõng', false)}${H.toggle('ai', 'Viêm, mạch máu "rò" hơn', false)}</div><div class="simread" id="ard"></div><div class="simview" id="av"></div>`;
    const cv = H.canvas(root.querySelector('#av'), W => W < 560 ? .8 : .42, 280, 440), ctx = cv.ctx;
    H.bindRange(root, 'aa', 'g/L');
    const parts = []; let tissue = 0, acc = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const alb = +root.querySelector('#aa').value, st = root.querySelector('#as').checked, inf = root.querySelector('#ai').checked;
      const onc = 25 * alb / 42, hA = 35 + (st ? 12 : 0), hV = 15 + (st ? 12 : 0);
      const outA = Math.max(0, hA - onc) * (inf ? 1.6 : 1), inV = Math.max(0, onc - hV);
      const net = outA - inV * 1.05 - 1.5; tissue = H.clamp(tissue + net * dt * .02, 0, 1);
      const vy = Hh * .32, vh = Hh * .18, x0 = 30, x1 = W - 30;
      /* mô kẽ */
      ctx.fillStyle = P.blue2; ctx.globalAlpha = .3 + tissue * .7; ctx.fillRect(x0, vy + vh, x1 - x0, Hh * .42 * (.3 + tissue)); ctx.globalAlpha = 1;
      H.text(ctx, 'mô kẽ' + (tissue > .5 ? ': nước đọng → phù' : ''), x0 + 6, Hh - 12, tissue > .5 ? P.r : P.mute, 12, 700);
      /* mao mạch */
      const gr = ctx.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, P.r2); gr.addColorStop(1, P.blue2); ctx.fillStyle = gr; H.rrect(ctx, x0, vy, x1 - x0, vh, vh / 2); ctx.fill(); ctx.strokeStyle = P.line; ctx.stroke();
      H.text(ctx, 'đầu động mạch', x0, vy - 8, P.r, 12, 700); H.text(ctx, 'đầu tĩnh mạch', x1, vy - 8, P.blue, 12, 700, 'right');
      /* albumin trong mạch */
      const nA = Math.round(alb / 3); for (let i = 0; i < nA; i++) { const x = x0 + 20 + ((i * 53 + t * 40) % (x1 - x0 - 40)), y = vy + vh * (.3 + .4 * ((i * 7) % 5) / 5); ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fill(); }
      /* dòng nước */
      acc += dt * 8; while (acc > 1) { acc--; parts.push({ x: x0 + 30 + Math.random() * (x1 - x0) * .3, t: 0, d: 1, m: outA }); parts.push({ x: x1 - 30 - Math.random() * (x1 - x0) * .3, t: 0, d: -1, m: inV }); }
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.t += dt * (.3 + p.m / 40); if (p.t > 1 || p.m < .5) { parts.splice(i, 1); continue; } const y = p.d > 0 ? vy + vh + p.t * 40 : vy + vh + 40 - p.t * 40; ctx.fillStyle = P.blue; ctx.globalAlpha = 1 - Math.abs(p.t - .5); ctx.beginPath(); ctx.arc(p.x, y, 2.4, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
      H.arrow(ctx, W * .25, vy + vh + 6, W * .25, vy + vh + 30 + Math.min(30, outA), P.r, 2); H.text(ctx, 'áp lực máu đẩy ra', W * .25 + 8, vy + vh + 26, P.r, 11, 600);
      H.arrow(ctx, W * .75, vy + vh + 30 + Math.min(30, inV), W * .75, vy + vh + 6, P.yel, 2); H.text(ctx, 'albumin kéo về', W * .75 - 8, vy + vh + 26, P.yel, 11, 700, 'right');
      readout(root, 'ard', `<span>Albumin <b>${alb} g/L</b> ${alb < 35 ? '(thấp)' : '(trong khoảng thường gặp)'}</span><span>Đẩy ra ${Math.round(outA)} · kéo về ${Math.round(inV)} (đơn vị tương đối)</span><span>${tissue > .5 ? '<b style="color:' + P.r + '">Nước đọng ở mô: phù</b>' : 'Bạch huyết dọn kịp, chưa phù'}</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Khớp gối gánh bao nhiêu? ---------- */
SIMS.push({
  id: 'goi', dim: '2D', cat: 'Xương khớp', title: 'Khớp gối gánh bao nhiêu? Lực, cân nặng và sụn chêm',
  sub: 'Mỗi bước đi gối chịu vài lần trọng lượng cơ thể. Áp suất P = F/A: mất sụn chêm làm diện tích tiếp xúc giảm, áp suất tăng vọt. Đổi hoạt động, cân nặng.',
  y: ['Đo bằng khớp gối nhân tạo gắn cảm biến: đi bộ khoảng 2,5–3 lần trọng lượng, lên cầu thang ~3–3,5 lần, xuống cầu thang và squat sâu cao hơn, chạy có thể 6–8 lần.', 'Giảm 1 kg cân nặng bớt khoảng 3–4 kg lực lên gối mỗi bước đi (Messier 2005).', 'Sụn chêm chia lực trên diện rộng; cắt bỏ sụn chêm làm áp suất tiếp xúc tăng gấp 2–3 lần, vì thế bác sĩ ưu tiên khâu, giữ sụn chêm (0126).'],
  build(root, P) {
    const AC = { dung: ['Đứng yên', .9], di: ['Đi bộ', 2.7], len: ['Lên cầu thang', 3.2], xuong: ['Xuống cầu thang', 3.8], squat: ['Squat sâu', 4.5], chay: ['Chạy bộ', 7] };
    root.innerHTML = `<div class="simctl">${btns('ka', { label: 'Hoạt động', items: Object.entries(AC).map(([k, v]) => [k, v[0]]) }, 'di')}${H.range('kw', 'Cân nặng', 40, 120, 1, 70, 'kg')}${H.toggle('km', 'Đã mất (cắt) sụn chêm', false)}</div><div class="simread" id="krd"></div><div class="simview" id="kv"></div>`;
    const cv = H.canvas(root.querySelector('#kv'), W => W < 560 ? .85 : .42, 280, 440), ctx = cv.ctx;
    const act = bindBtns(root, 'ka'); H.bindRange(root, 'kw', 'kg');
    let F = 0;
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const a = AC[act()], w = +root.querySelector('#kw').value, men = root.querySelector('#km').checked;
      const step = .5 + .5 * Math.sin(t * (act() === 'chay' ? 9 : act() === 'dung' ? 0 : 5));
      const peak = w * a[1], Fn = act() === 'dung' ? peak : peak * (.35 + .65 * step); F += (Fn - F) * Math.min(1, dt * 10);
      const area = men ? 1 : 2.4, Pp = F / area;
      /* hình khớp gối */
      const kx = W * (W < 560 ? .3 : .28), ky = Hh * .5, s = Math.min(Hh / 280, 1.2);
      ctx.fillStyle = P.chip; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
      H.rrect(ctx, kx - 34 * s, ky - 120 * s, 68 * s, 100 * s, 26 * s); ctx.fill(); ctx.stroke(); H.text(ctx, 'xương đùi', kx, ky - 80 * s, P.mute, 11, 600, 'center');
      H.rrect(ctx, kx - 36 * s, ky + 16 * s, 72 * s, 100 * s, 14 * s); ctx.fill(); ctx.stroke(); H.text(ctx, 'xương chày', kx, ky + 76 * s, P.mute, 11, 600, 'center');
      const sq = H.clamp(Pp / (w * 4), 0, 1);
      if (!men) { ctx.fillStyle = P.g; [-1, 1].forEach(d => { ctx.beginPath(); ctx.ellipse(kx + d * 24 * s, ky - 2 * s, 14 * s, (9 - sq * 3) * s, 0, 0, 7); ctx.fill(); }); H.text(ctx, 'sụn chêm', kx + 44 * s, ky + 2, P.g, 11, 700); }
      ctx.fillStyle = Pp > w * 3 ? P.r : Pp > w * 1.6 ? P.o : P.g; ctx.globalAlpha = .55; ctx.fillRect(kx - (men ? 10 : 34) * s, ky - 6 * s, (men ? 20 : 68) * s, 10 * s); ctx.globalAlpha = 1;
      H.arrow(ctx, kx, ky - 170 * s, kx, ky - 126 * s, P.r, 2 + F / 120);
      H.text(ctx, Math.round(F) + ' kg lực', kx + 12, ky - 150 * s, P.r, 14, 800);
      /* cột so sánh */
      if (W >= 560) { const bx = W * .52, bw = W * .44, rh = (Hh - 40) / 6; Object.entries(AC).forEach(([k, [n, m]], i) => { const y = 20 + i * rh, v = w * m, on = k === act(); ctx.fillStyle = on ? P.r : P.chip; H.rrect(ctx, bx + 110, y + 4, (bw - 170) * v / (120 * 7), rh - 10, 5); ctx.fill(); H.text(ctx, n, bx + 102, y + rh / 2 + 3, on ? P.ink : P.mute, 12, on ? 800 : 500, 'right'); H.text(ctx, Math.round(v) + ' kg', bx + 116 + (bw - 170) * v / 840, y + rh / 2 + 3, P.mute, 11, 600); }); }
      readout(root, 'krd', `<span>${a[0]}: đỉnh lực ~<b>${Math.round(peak)} kg</b> (${H.fmt(a[1])} × ${w} kg)</span><span>Giảm 5 kg bớt ~<b>${Math.round(5 * a[1])} kg</b> mỗi bước</span><span>${men ? '<b style="color:' + P.r + '">Không còn sụn chêm: áp suất trên sụn khớp tăng ~2,4 lần</b>' : 'Sụn chêm chia lực trên diện rộng'}</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Ống tiêu hoá: độ pH từng đoạn ---------- */
SIMS.push({
  id: 'daday', dim: '2D', cat: 'Tiêu hoá', title: 'Độ pH dọc ống tiêu hoá: axit dạ dày là người lính',
  sub: 'Từ miệng trung tính, dạ dày rất chua, tá tràng được dịch tuỵ trung hoà, ruột già hơi chua do lên men. Bật thuốc giảm axit hoặc ăn no để xem dạ dày thay đổi.',
  y: ['Dịch vị pH khoảng 1,5–3,5 lúc đói: hoạt hoá pepsin tiêu hoá đạm, diệt phần lớn vi khuẩn theo thức ăn, giúp hấp thu sắt, B12, canxi carbonat.', 'Thuốc ức chế bơm proton (PPI) dùng dài ngày làm dạ dày bớt chua; liên quan giảm hấp thu B12, magie, sắt và tăng nguy cơ nhiễm khuẩn ruột. Không tự ngừng, tự dùng kéo dài.', 'Bữa ăn tạm thời đệm axit (pH dạ dày lên 4–5) rồi axit tiết thêm theo ba thì: não, dạ dày, ruột (0088).'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.toggle('pp', 'Đang dùng thuốc giảm axit (PPI)', false)}${H.toggle('pf', 'Vừa ăn no', false)}</div><div class="simread" id="prd"></div><div class="simview" id="pv"></div>`;
    const cv = H.canvas(root.querySelector('#pv'), W => W < 560 ? .9 : .42, 300, 440), ctx = cv.ctx;
    const SEG = [['Miệng', 6.8], ['Thực quản', 6.5], ['Dạ dày', 2], ['Tá tràng', 6.2], ['Hỗng, hồi tràng', 7.2], ['Đại tràng', 6.3]];
    const pH2c = ph => `hsl(${H.clamp((ph - 1) / 7, 0, 1) * 200},70%,${P.dark ? 55 : 48}%)`;
    let gp = 2, bub = [];
    const stop = H.anim((dt, t) => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const ppi = root.querySelector('#pp').checked, fed = root.querySelector('#pf').checked;
      const tgt = ppi ? (fed ? 5.5 : 4.8) : fed ? 4.2 : 1.8; gp += (tgt - gp) * Math.min(1, dt * 1.5);
      const vals = SEG.map(([n, v]) => n === 'Dạ dày' ? gp : v);
      const nar = W < 560, x0 = 16, w = W - 32, n = SEG.length, cw = w / n, ty = 30, th = nar ? 46 : 60;
      vals.forEach((ph, i) => { const x = x0 + i * cw; ctx.fillStyle = pH2c(ph); H.rrect(ctx, x + 2, ty, cw - 4, th, 10); ctx.fill(); H.text(ctx, SEG[i][0], x + cw / 2, ty - 8, P.ink, nar ? 10 : 12, 700, 'center'); H.text(ctx, 'pH ' + ph.toFixed(1).replace('.', ','), x + cw / 2, ty + th / 2 + 5, '#fff', nar ? 12 : 15, 800, 'center'); });
      /* thang pH */
      const sy = ty + th + 40, sx = x0, sw = w; for (let i = 0; i <= 100; i++) { ctx.fillStyle = pH2c(1 + i * .07); ctx.fillRect(sx + sw * i / 100, sy, sw / 100 + 1, 12); }
      [1, 2, 3, 4, 5, 6, 7, 8].forEach(v => H.text(ctx, String(v), sx + sw * (v - 1) / 7, sy + 26, P.mute, 11, 600, 'center'));
      H.text(ctx, 'chua (axit)', sx, sy - 6, P.mute, 11, 600); H.text(ctx, 'kiềm', sx + sw, sy - 6, P.mute, 11, 600, 'right');
      const mx = sx + sw * (gp - 1) / 7; ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(mx, sy - 2); ctx.lineTo(mx - 6, sy - 12); ctx.lineTo(mx + 6, sy - 12); ctx.fill();
      /* vi khuẩn qua dạ dày */
      const gx = x0 + 2 * cw, by = sy + 46, bh = Hh - by - 10; ctx.strokeStyle = P.line; ctx.strokeRect(x0, by, w, bh);
      if (Math.random() < dt * 6) bub.push({ x: x0, y: by + 6 + Math.random() * (bh - 12) });
      const kill = H.clamp((3.5 - gp) / 2, 0, 1);
      for (let i = bub.length - 1; i >= 0; i--) { const b = bub[i]; b.x += dt * 60; if (b.x > gx && b.x < gx + cw && !b.k) { b.k = Math.random() < kill * .9 ? 'dead' : 'ok'; } if (b.x > x0 + w) { bub.splice(i, 1); continue; } ctx.fillStyle = b.k === 'dead' ? P.mute : P.purple; ctx.globalAlpha = b.k === 'dead' ? .3 : 1; ctx.beginPath(); ctx.ellipse(b.x, b.y, 5, 3, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1; if (b.k === 'dead') { b.y += dt * 10; } }
      H.text(ctx, 'vi khuẩn theo thức ăn', x0 + 6, by + 14, P.purple, 11, 700);
      readout(root, 'prd', `<span>Dạ dày <b>pH ${gp.toFixed(1).replace('.', ',')}</b></span><span>Pepsin ${gp < 3 ? '<b>hoạt động mạnh</b>' : gp < 5 ? 'yếu' : 'gần như ngừng'}</span><span>Diệt khuẩn ~<b>${Math.round(kill * 90)}%</b></span>${ppi ? '<span>Dùng PPI dài ngày: hỏi bác sĩ về B12, magie, sắt</span>' : ''}`);
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ================= Bản 7: thêm mô phỏng (phần 3) ================= */
const vn = (x, d) => (+x).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 1 : d });

/* ---------- Hai cốc nước: nước đi vào hay bị kéo ra khỏi tế bào ---------- */
SIMS.push({
  id: 'nuoc', dim: '2D', cat: 'Thận, nước', title: 'Hai cốc nước: nước lọc vào tế bào, nước ngọt kéo nước ra',
  sub: 'Ba ngăn từ trái sang phải: lòng ruột, máu và dịch mô, tế bào. Chấm là chất hoà tan, mũi tên là nước đi qua kênh aquaporin. Chọn cốc nước và xem tế bào phồng hay teo trong 60 phút.',
  y: ['Nước lọc vào máu sau vài phút, làm dịch quanh tế bào loãng hơn một chút; kênh aquaporin cho nước đi vào tế bào. Phần dư được thận thải ra (0009).', 'Nước ngọt, trà sữa đặc hơn máu: lúc đầu kéo nước từ máu vào lòng ruột, sau đó đường vào máu làm máu “đặc” hơn, tế bào mất nước, càng uống càng khát.', 'Mô hình định tính, con số minh hoạ. Người suy tim, suy thận, phù cần uống theo lượng bác sĩ dặn.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('nk', { label: 'Cốc nước', items: [['loc', 'Nước lọc'], ['ngot', 'Trà sữa, nước ngọt'], ['muoi', 'Nước muối đặc'], ['ors', 'Oresol pha đúng']] }, 'loc')}${H.range('nv', 'Lượng uống', 100, 1000, 50, 500, 'ml')}</div><div class="simread" id="nrd"></div><div class="simview" id="nvw"></div>`;
    const cv = H.canvas(root.querySelector('#nvw'), W => W < 560 ? 1 : .46, 320, 480), ctx = cv.ctx;
    let t = 0, dots = [];
    const kind = bindBtns(root, 'nk', () => t = 0), vol = H.bindRange(root, 'nv', 'ml', () => t = 0);
    /* độ thẩm thấu lòng ruột (mOsm/L) và tác động tối đa lên máu */
    const K = { loc: [10, -7, 'Nước lọc nhược trương: thấm nhanh vào máu, rồi vào tế bào'], ngot: [650, 6, 'Ưu trương: kéo nước vào ruột, đường vào máu làm tế bào mất nước'], muoi: [900, 10, 'Rất ưu trương: máu đặc lên, tế bào teo, khát dữ dội'], ors: [245, -1, 'Gần đẳng trương, có natri và glucose cùng kéo nước vào máu: bù nước nhanh mà không làm loãng máu'] };
    for (let i = 0; i < 140; i++) dots.push({ x: Math.random(), y: Math.random(), z: Math.random() });
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t = (t + dt * 6) % 64; const tm = Math.min(60, t);
      const k = kind(), [osm, amp, note] = K[k], f = vol() / 500;
      /* đường cong theo thời gian: lên đỉnh ~20 phút, thận đưa về ~60 phút */
      const env = tm < 20 ? Math.sin(tm / 20 * Math.PI / 2) : Math.max(0, 1 - (tm - 20) / 45);
      const early = k === 'ngot' || k === 'muoi' ? Math.max(0, 1 - tm / 12) : 0;
      const pl = 290 + amp * f * env + (k === 'ngot' ? 2 * f * early : 0);
      const lum = tm < 3 ? osm : H.lerp(osm, 290, Math.min(1, (tm - 3) / (k === 'loc' ? 12 : k === 'ors' ? 15 : 35)));
      const cell = 100 * 290 / pl;
      const nar = W < 560, top = 30, h = Hh - top - (nar ? 70 : 34);
      const c1 = nar ? W * .26 : W * .24, c2 = nar ? W * .26 : W * .3, c3 = W - c1 - c2 - 20;
      const x1 = 10, x2 = x1 + c1, x3 = x2 + c2;
      const box = (x, w, c, tl) => { ctx.fillStyle = c; H.rrect(ctx, x, top, w - 6, h, 10); ctx.fill(); H.text(ctx, tl, x + (w - 6) / 2, top - 10, P.ink, nar ? 11 : 13, 700, 'center'); };
      box(x1, c1, P.o2, 'Lòng ruột'); box(x2, c2, P.blue2, 'Máu, dịch mô'); box(x3, c3, P.chip, 'Tế bào');
      /* tế bào phồng/teo */
      const cw = (c3 - 30) * H.clamp(cell / 100, .8, 1.15) * .85, ch = h * .7 * H.clamp(cell / 100, .85, 1.1);
      const ccx = x3 + (c3 - 6) / 2, ccy = top + h / 2;
      ctx.fillStyle = cell < 98.5 ? P.r2 : cell > 101 ? P.g2 : P.panel; ctx.strokeStyle = cell < 98.5 ? P.r : P.g; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(ccx, ccy, cw / 2, ch / 2, 0, 0, 7); ctx.fill(); ctx.stroke();
      /* aquaporin trên màng tế bào */
      for (let i = -1; i <= 1; i++) { const ay = ccy + i * ch * .28, ax = ccx - cw / 2 * Math.sqrt(1 - (i * .56) ** 2); ctx.fillStyle = P.blue; H.rrect(ctx, ax - 6, ay - 9, 12, 18, 4); ctx.fill(); }
      H.text(ctx, 'aquaporin', ccx - cw / 2 + 10, ccy - ch * .28 - 14, P.blue, 11, 700);
      /* chất hoà tan */
      const den = [lum / 900, pl / 600, 290 * 100 / cell / 600];
      dots.forEach((d, i) => { const zone = i % 3, xs = [x1, x2, x3][zone], ws = [c1, c2, c3][zone] - 6; if (d.z > den[zone] * 1.15) return;
        let x = xs + 8 + d.x * (ws - 16), y = top + 8 + d.y * (h - 16);
        if (zone === 2 && ((x - ccx) / (cw / 2)) ** 2 + ((y - ccy) / (ch / 2)) ** 2 > .8) return;
        ctx.fillStyle = zone === 0 && k === 'ngot' ? P.o : zone === 0 && k === 'muoi' ? P.mute : P.purple; ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); });
      /* mũi tên nước */
      const flowG = (lum < pl ? 1 : -1) * Math.min(1, Math.abs(lum - pl) / 150), flowC = (pl < 290 * 100 / cell + .3 ? 1 : -1) * Math.min(1, Math.abs(cell - 100) / 2 + .1);
      const ph = (t * .25) % 1;
      const arr = (xa, xb, y, s, c) => { if (Math.abs(s) < .05) return; const a = s > 0 ? xa : xb, b = s > 0 ? xb : xa; H.arrow(ctx, a, y, H.lerp(a, b, .6 + .4 * ph), y, c, 2 + 3 * Math.abs(s)); };
      arr(x2 - 26, x2 + 22, top + h * .3, flowG, P.blue); arr(x2 - 26, x2 + 22, top + h * .7, flowG, P.blue);
      arr(x3 - 18, ccx - cw / 2 + 4, top + h * .5, tm > 2 && tm < 58 ? flowC : 0, P.blue);
      H.text(ctx, vn(lum, 0) + ' mOsm', x1 + (c1 - 6) / 2, top + h - 10, P.ink, 12, 700, 'center');
      H.text(ctx, vn(pl, 1) + ' mOsm', x2 + (c2 - 6) / 2, top + h - 10, P.ink, 12, 700, 'center');
      H.text(ctx, 'thể tích ' + vn(cell, 1) + '%', ccx, top + h - 10, cell < 98.5 ? P.r : P.ink, 12, 700, 'center');
      /* thanh thời gian */
      const by = Hh - (nar ? 50 : 14); ctx.fillStyle = P.chip; ctx.fillRect(10, by, W - 20, 4); ctx.fillStyle = P.g; ctx.fillRect(10, by, (W - 20) * tm / 60, 4);
      H.text(ctx, 'Phút ' + Math.round(tm), W - 10, by - 6, P.mute, 11, 600, 'right');
      if (nar) H.text(ctx, note.split(':')[0], 10, by + 24, P.ink, 12, 700);
      const feel = pl > 293 ? ['Khát, nước tiểu sẫm', P.r] : pl < 287 && tm > 15 ? ['Thận tăng thải, đi tiểu nhiều hơn', P.blue] : ['Cân bằng', P.g];
      readout(root, 'nrd', `<span>Máu <b>${vn(pl, 1)}</b> mOsm/kg (bình thường 285–295)</span><span>Tế bào <b>${vn(cell, 1)}%</b> thể tích</span><span style="color:${feel[1]}"><b>${feel[0]}</b></span><span>${note}</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Bình nén khí (Windkessel): vì sao có huyết áp tâm thu và tâm trương ---------- */
SIMS.push({
  id: 'hap', dim: '2D', cat: 'Tim mạch', title: 'Bình nén khí: động mạch đàn hồi tạo ra huyết áp tâm trương',
  sub: 'Tim bóp từng nhát nhưng máu ra ngoại vi chảy liên tục, nhờ động mạch chủ phồng lên rồi co lại như bình nén khí. Làm cứng thành mạch, tăng sức cản, đổi nhịp tim để xem số trên và số dưới thay đổi ra sao.',
  y: ['Thì tâm thu tim đẩy máu làm động mạch chủ giãn ra; thì tâm trương thành mạch co lại, tiếp tục đẩy máu đi: đó là huyết áp tâm trương (0103).', 'Mạch cứng (tuổi cao, xơ vữa) giảm khả năng “nén”: số trên tăng, số dưới giảm, hiệu áp rộng ra. Đây là kiểu tăng huyết áp tâm thu đơn độc hay gặp ở người lớn tuổi.', 'Huyết áp trung bình ≈ cung lượng tim × sức cản ngoại vi. Mô hình hai thành phần, chỉ để hiểu cơ chế, không dùng để chẩn đoán.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('hs', 'Độ cứng thành mạch', 1, 5, .5, 1.5, '')}${H.range('hr', 'Sức cản ngoại vi (mạch nhỏ co)', .7, 1.8, .05, 1.15, '')}${H.range('hh', 'Nhịp tim', 50, 120, 1, 70, 'lần/phút')}</div><div class="simread" id="hrd"></div><div class="simview" id="hvw"></div>`;
    const cv = H.canvas(root.querySelector('#hvw'), W => W < 560 ? 1.05 : .5, 330, 520), ctx = cv.ctx;
    const lab = v => v <= 1.5 ? 'mềm (trẻ)' : v <= 3 ? 'hơi cứng' : 'cứng (xơ vữa)';
    const g = id => +root.querySelector('#' + id).value;
    let wave = [], res = {};
    const model = () => { const C = 1.25 / (.55 + .45 * g('hs')), R = g('hr'), hr = g('hh'), T = 60 / hr, ts = Math.min(.33 * T + .05, .36), SV = 75;
      let p = 80, out = []; const dt = .002;
      for (let tt = 0; tt < T * 8; tt += dt) { const ph = tt % T; const Q = ph < ts ? SV * Math.PI / (2 * ts) * Math.sin(Math.PI * ph / ts) : 0; p += (Q - p / R) / C * dt; if (tt >= T * 6) out.push([tt - T * 6, p, Q]); }
      wave = out; const ps = out.map(x => x[1]); res = { sys: Math.max(...ps), dia: Math.min(...ps), map: ps.reduce((a, b) => a + b, 0) / ps.length, T, co: SV * hr / 1000 }; };
    ['hs', 'hr', 'hh'].forEach(id => H.bindRange(root, id, id === 'hh' ? 'lần/phút' : '', model, id === 'hs' ? v => vn(v) + ' – ' + lab(v) : v => vn(v, 2)));
    model(); let t = 0;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt * .6;
      const nar = W < 560, T2 = res.T * 2, ph = t % T2, i = Math.min(wave.length - 1, Math.floor((ph % res.T) / res.T * wave.length)), [, p, Q] = wave[i];
      /* phần hình: tim – động mạch chủ – mạch nhỏ */
      const ah = nar ? Hh * .45 : Hh, aw = nar ? W : W * .48;
      const hx = aw * .16, hy = ah * .6, sq = Q > 0 ? Math.sin(Math.PI * (ph % res.T) / (res.T * .35)) : 0;
      ctx.fillStyle = P.r; ctx.beginPath(); ctx.ellipse(hx, hy, aw * .09 * (1 - .18 * sq), ah * .18 * (1 - .12 * sq), -.3, 0, 7); ctx.fill();
      H.text(ctx, 'Thất trái', hx, hy + ah * .26, P.ink, 12, 700, 'center');
      const rr = (p - 50) / 110, thick = (nar ? 12 : 16) + 22 * H.clamp(rr, 0, 1.3) * (1.6 / (.6 + .4 * g('hs')));
      ctx.strokeStyle = P.r2; ctx.lineWidth = thick + 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx + 4, hy - ah * .14); ctx.quadraticCurveTo(hx + aw * .1, ah * .12, aw * .5, ah * .2); ctx.lineTo(aw * .78, ah * .2); ctx.stroke();
      ctx.strokeStyle = P.r; ctx.lineWidth = thick; ctx.stroke();
      H.text(ctx, 'Động mạch chủ (bình nén)', aw * .5, ah * .2 - thick / 2 - 10, P.ink, 12, 700, 'center');
      const nr = Math.round(3 + 3 * (1.8 - g('hr'))); for (let k = 0; k < 4; k++) { ctx.strokeStyle = P.r; ctx.lineWidth = Math.max(1.5, nr); ctx.beginPath(); ctx.moveTo(aw * .78, ah * .2); ctx.lineTo(aw * .96, ah * (.08 + k * .1)); ctx.stroke(); }
      H.text(ctx, 'mạch nhỏ', aw * .9, ah * .52, P.mute, 11, 600, 'center');
      /* hạt máu chảy liên tục */
      for (let k = 0; k < 10; k++) { const u = ((t * (p / 90) * .9 + k / 10) % 1); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(H.lerp(aw * .5, aw * .95, u), ah * .2 + (u > .62 ? (k % 4 - 1.5) * (u - .62) * ah * .25 : 0), 3, 0, 7); ctx.fill(); }
      H.text(ctx, Q > 0 ? 'Tâm thu: tim bóp, mạch giãn' : 'Tâm trương: thành mạch co lại đẩy máu tiếp', aw * .05, nar ? ah - 4 : ah * .9, Q > 0 ? P.r : P.blue, 12, 700);
      /* biểu đồ áp lực */
      const gx = nar ? 44 : W * .54, gy = nar ? ah + 26 : 30, gw = (nar ? W - 54 : W * .44), gh = (nar ? Hh - ah - 52 : Hh - 70);
      const pts = wave.map(x => [x[0], x[1]]).concat(wave.map(x => [x[0] + res.T, x[1]]));
      H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: T2, y0: 30, y1: 200, ylab: 'mmHg', yt: [60, 90, 120, 150, 180], xt: [[0, '0'], [T2, vn(T2, 1) + ' giây']],
        bands: [{ lo: 30, hi: 90, c: P.blue2 }], lines: [{ d: pts, c: P.r, w: 2.5 }], marks: [{ x: ph, t: '', c: P.mute }] });
      H.text(ctx, 'Số trên ' + Math.round(res.sys), gx + gw, gy + 12, P.r, 13, 800, 'right'); H.text(ctx, 'Số dưới ' + Math.round(res.dia), gx + gw, gy + 30, P.blue, 13, 800, 'right');
      const pp = res.sys - res.dia, cls = res.sys >= 140 || res.dia >= 90 ? ['Tăng huyết áp', P.r] : res.sys >= 130 ? ['Bình thường cao', P.o] : ['Bình thường', P.g];
      readout(root, 'hrd', `<span>Huyết áp <b>${Math.round(res.sys)}/${Math.round(res.dia)}</b> mmHg</span><span>Hiệu áp <b>${Math.round(pp)}</b>${pp > 60 ? ' (rộng)' : ''}</span><span>Trung bình <b>${Math.round(res.map)}</b> ≈ cung lượng ${vn(res.co, 1)} L/phút × sức cản</span><span style="color:${cls[1]}"><b>${cls[0]}</b> (mô hình)</span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Phương trình đốt mỡ: mỡ đi đâu ---------- */
SIMS.push({
  id: 'domo', dim: '2D', cat: 'Năng lượng tế bào', title: 'Mỡ đi đâu khi giảm cân: 84% thở ra thành CO₂',
  sub: 'Một phân tử mỡ trung tính C₅₅H₁₀₄O₆ gặp 78 phân tử oxy thành 55 CO₂ và 52 nước. Kéo số kg mỡ muốn giảm để xem bao nhiêu kg đi ra theo hơi thở, bao nhiêu thành nước.',
  y: ['Tính theo nguyên tử của chính khối mỡ: 84% rời cơ thể qua hơi thở dưới dạng CO₂, 16% thành nước qua nước tiểu, mồ hôi, hơi thở (0068; Meerman và Brown, BMJ 2014).', 'Thở nhanh hơn không đốt thêm mỡ: lượng CO₂ thải ra do lượng năng lượng tiêu hao quyết định. Muốn “thở mỡ ra” thì phải vận động và ăn ít năng lượng hơn mức tiêu hao.', 'Mỡ không “biến thành cơ” và không đi ra theo phân; cân giảm nhanh vài ngày đầu chủ yếu là nước và glycogen.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('dk', 'Số kg mỡ giảm', 1, 20, 1, 10, 'kg')}${btns('dm', { label: 'Cách tính', items: [['ng', 'Theo nguyên tử của mỡ'], ['tg', 'Tổng khí trao đổi (kèm oxy hít vào)']] }, 'ng')}</div><div class="simread" id="drd2"></div><div class="simview" id="dvw"></div>`;
    const cv = H.canvas(root.querySelector('#dvw'), W => W < 560 ? 1.05 : .48, 330, 500), ctx = cv.ctx;
    const kg = H.bindRange(root, 'dk', 'kg'), mode = bindBtns(root, 'dm');
    let t = 0; const puffs = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 560, k = kg(), m = mode(), co2 = m === 'ng' ? k * .84 : k * 2.8, h2o = m === 'ng' ? k * .16 : k * 1.1, o2 = k * 2.9;
      H.text(ctx, 'C₅₅H₁₀₄O₆ + 78 O₂ → 55 CO₂ + 52 H₂O + năng lượng', W / 2, 24, P.ink, nar ? 13 : 16, 800, 'center');
      /* hình người */
      const cx = nar ? W * .3 : W * .26, cy = Hh * .55, s = Math.min(W * (nar ? .0042 : .0032), Hh * .0048);
      const life = (t * .25) % 1, fat = 1 - .55 * life;
      ctx.fillStyle = P.chip; ctx.beginPath(); ctx.arc(cx, cy - 70 * s, 16 * s, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 14 * s, cy - 50 * s); ctx.lineTo(cx + 14 * s, cy - 50 * s); ctx.lineTo(cx + 18 * s, cy + 30 * s); ctx.lineTo(cx - 18 * s, cy + 30 * s); ctx.fill();
      ctx.fillRect(cx - 16 * s, cy + 28 * s, 12 * s, 46 * s); ctx.fillRect(cx + 4 * s, cy + 28 * s, 12 * s, 46 * s);
      ctx.fillStyle = P.yel; ctx.globalAlpha = .85; ctx.beginPath(); ctx.ellipse(cx + 8 * s, cy - 5 * s, (14 + 14 * fat * k / 10) * s, (18 + 6 * fat * k / 10) * s, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      H.text(ctx, vn(k * fat, 1) + ' kg mỡ', cx + 8 * s, cy - 2 * s, P.ink, 12, 800, 'center');
      /* CO2 ra từ miệng, nước rơi xuống */
      if (Math.random() < dt * 8) puffs.push({ x: cx + 18 * s, y: cy - 68 * s, a: 0, w: Math.random() < .84 ? 'c' : 'h' });
      for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.a += dt * .5; if (q.a > 1) { puffs.splice(i, 1); continue; }
        if (q.w === 'c') { q.x += dt * 60; q.y -= dt * 30; ctx.globalAlpha = 1 - q.a; ctx.fillStyle = P.mute; ctx.beginPath(); ctx.arc(q.x, q.y, 6 + q.a * 10, 0, 7); ctx.fill(); H.text(ctx, 'CO₂', q.x, q.y + 4, '#fff', 9, 800, 'center'); }
        else { const yy = cy + 10 * s + q.a * 90 * s; ctx.globalAlpha = 1 - q.a; ctx.fillStyle = P.blue; ctx.beginPath(); ctx.arc(cx + 30 * s, yy, 4, 0, 7); ctx.fill(); }
        ctx.globalAlpha = 1; }
      H.text(ctx, 'hơi thở', cx + 60 * s, cy - 92 * s, P.mute, 12, 700, 'left'); H.text(ctx, 'nước tiểu, mồ hôi', cx + 38 * s, cy + 74 * s, P.blue, 12, 700, 'left');
      /* cột so sánh */
      const bx = nar ? 20 : W * .52, bw = nar ? W - 40 : W * .44, by = nar ? Hh * .78 : 60, rows = m === 'ng' ? [['Mỡ giảm', k, P.yel], ['CO₂ thở ra', co2, P.mute], ['Nước', h2o, P.blue]] : [['Mỡ giảm', k, P.yel], ['Oxy hít vào', o2, P.g], ['CO₂ thở ra', co2, P.mute], ['Nước tạo ra', h2o, P.blue]];
      const mx = Math.max(...rows.map(r => r[1])), rh = nar ? (Hh - by - 10) / rows.length : Math.min(46, (Hh * .55) / rows.length);
      rows.forEach((r, i) => { const y = by + i * rh; ctx.fillStyle = r[2]; H.rrect(ctx, bx + 92, y + 4, Math.max(4, (bw - 160) * r[1] / mx), rh - 10, 5); ctx.fill(); H.text(ctx, r[0], bx + 86, y + rh / 2 + 4, P.ink, 12, 700, 'right'); H.text(ctx, vn(r[1], 1) + ' kg', bx + 98 + (bw - 160) * r[1] / mx, y + rh / 2 + 4, P.ink, 12, 700); });
      if (!nar) { /* biểu đồ tròn 84/16 */ const px = W * .74, py = Hh * .72, pr = Math.min(56, Hh * .14); ctx.fillStyle = P.mute; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, pr, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * .84); ctx.fill(); ctx.fillStyle = P.blue; ctx.beginPath(); ctx.moveTo(px, py); ctx.arc(px, py, pr, -Math.PI / 2 + Math.PI * 2 * .84, Math.PI * 1.5); ctx.fill();
        H.text(ctx, '84% CO₂', px - pr - 10, py + 4, P.ink, 13, 800, 'right'); H.text(ctx, '16% nước', px + pr + 10, py - pr * .7, P.blue, 13, 800); }
      readout(root, 'drd2', `<span>${vn(k, 0)} kg mỡ → <b>${vn(k * .84, 1)} kg</b> theo hơi thở, <b>${vn(k * .16, 1)} kg</b> thành nước</span><span>Cần hít vào khoảng <b>${vn(o2, 0)} kg oxy</b>; tổng CO₂ thở ra khoảng ${vn(k * 2.8, 0)} kg</span><span>Năng lượng chứa trong đó khoảng <b>${vn(k * 7700, 0)} kcal</b></span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Lactose – lactase ---------- */
SIMS.push({
  id: 'lactose', dim: '2D', cat: 'Tiêu hoá', title: 'Lactose và lactase: vì sao uống sữa bị đầy bụng, tiêu chảy',
  sub: 'Enzym lactase ở diềm bàn chải ruột non cắt lactose thành glucose và galactose để hấp thu. Phần không cắt được xuống đại tràng, vi khuẩn lên men sinh hơi và kéo nước vào lòng ruột.',
  y: ['Lactose là đường đôi trong sữa, không tự vào máu được; phải có lactase cắt thành glucose và galactose (0038).', 'Phần lớn người lớn châu Á giảm lactase sau tuổi cai sữa; nhiều người vẫn uống được khoảng một cốc nhỏ mỗi lần, chia nhỏ hoặc dùng sữa chua, sữa đã tách lactose thì dễ chịu hơn.', 'Tiêu chảy kéo dài, có máu, sụt cân hay đau bụng nhiều không phải chuyện lactose: cần đi khám.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('lg', { label: 'Người uống', items: [['tre', 'Trẻ bú mẹ'], ['au', 'Người lớn giữ lactase'], ['a', 'Người lớn châu Á thường gặp']] }, 'a')}${H.range('lm', 'Lượng sữa mỗi lần', 50, 500, 25, 250, 'ml')}${btns('lt', { label: 'Loại sữa', items: [['tuoi', 'Sữa tươi'], ['chua', 'Sữa chua'], ['free', 'Sữa đã tách lactose']] }, 'tuoi')}</div><div class="simread" id="lrd"></div><div class="simview" id="lvw"></div>`;
    const cv = H.canvas(root.querySelector('#lvw'), W => W < 560 ? .95 : .42, 300, 460), ctx = cv.ctx;
    const grp = bindBtns(root, 'lg'), typ = bindBtns(root, 'lt'), ml = H.bindRange(root, 'lm', 'ml');
    const CAP = { tre: 60, au: 30, a: 7 };
    let t = 0; const mol = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 560, lac = ml() * .05 * (typ() === 'chua' ? .3 : typ() === 'free' ? .02 : 1), cap = CAP[grp()] + (typ() === 'chua' ? 5 : 0);
      const split = Math.min(lac, cap), left = Math.max(0, lac - cap), fs = lac ? split / lac : 1;
      const y0 = Hh * .42, th = Math.min(70, Hh * .2), si = nar ? W * .62 : W * .62;
      /* ống ruột non và đại tràng */
      ctx.fillStyle = P.o2; H.rrect(ctx, 10, y0 - th / 2, si - 14, th, th / 2); ctx.fill();
      ctx.fillStyle = left > 4 ? P.r2 : P.chip; H.rrect(ctx, si, y0 - th / 2 - 10, W - si - 10, th + 20, 18); ctx.fill();
      H.text(ctx, 'Ruột non (có lactase)', 20, y0 - th / 2 - 10, P.ink, 12, 700); H.text(ctx, 'Đại tràng', si + 8, y0 - th / 2 - 18, P.ink, 12, 700);
      /* lông ruột + kéo lactase */
      for (let x = 24; x < si - 20; x += 22) { ctx.strokeStyle = P.o; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y0 + th / 2); ctx.lineTo(x, y0 + th / 2 - 10); ctx.stroke(); }
      H.text(ctx, 'vào máu: glucose + galactose ↑', si - 20, y0 - th / 2 - 10, P.g, 12, 700, 'right'); (0) && H.text(ctx, '', 20, y0, P.g, 12, 700);
      if (Math.random() < dt * Math.min(14, 2 + lac / 2)) mol.push({ x: 14, y: y0 + (Math.random() - .5) * th * .6, cut: Math.random() < fs, st: 0, a: 0 });
      for (let i = mol.length - 1; i >= 0; i--) { const m = mol[i]; m.a += dt;
        if (m.st === 0) { m.x += dt * 70; if (m.cut && m.x > 40 + (i % 7) * (si - 80) / 7) m.st = 1; if (m.x > si + 10) m.st = 3; }
        else if (m.st === 1) { m.y -= dt * 60; if (m.y < y0 - th / 2 - 20) { mol.splice(i, 1); continue; } }
        else if (m.st === 3) { m.x += dt * 30; m.y += Math.sin(m.a * 6) * .5; if (m.x > W - 30) { mol.splice(i, 1); continue; } }
        if (m.st === 1) { ctx.fillStyle = P.g; ctx.beginPath(); ctx.arc(m.x - 4, m.y, 4, 0, 7); ctx.fill(); ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(m.x + 5, m.y, 4, 0, 7); ctx.fill(); }
        else { ctx.fillStyle = P.g; ctx.beginPath(); ctx.arc(m.x - 4, m.y, 4, 0, 7); ctx.fill(); ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(m.x + 4, m.y, 4, 0, 7); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(m.x - 1, m.y); ctx.lineTo(m.x + 1, m.y); ctx.stroke();
          if (m.st === 3 && left > 0) { /* vi khuẩn lên men: bọt khí */ ctx.strokeStyle = P.mute; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(m.x + 8, m.y - 10 - (m.a * 20 % 20), 3 + (m.a * 3 % 3), 0, 7); ctx.stroke(); } } }
      if (mol.length > 220) mol.splice(0, mol.length - 220);
      /* nước bị kéo vào đại tràng */
      if (left > 2) for (let k = 0; k < Math.min(6, left / 2); k++) { const xx = si + 20 + k * (W - si - 50) / 6, ph = (t + k * .3) % 1; H.arrow(ctx, xx, y0 + th / 2 + 34, xx, y0 + th / 2 + 34 - 22 * ph, P.blue, 2); }
      if (left > 2) H.text(ctx, 'nước bị kéo vào', si + 8, y0 + th / 2 + 52, P.blue, 11, 700);
      /* chú thích */
      const ly = Hh - (nar ? 64 : 34); ctx.fillStyle = P.g; ctx.beginPath(); ctx.arc(16, ly, 5, 0, 7); ctx.fill(); H.text(ctx, 'glucose', 26, ly + 4, P.ink, 11, 600); ctx.fillStyle = P.yel; ctx.beginPath(); ctx.arc(86, ly, 5, 0, 7); ctx.fill(); H.text(ctx, 'galactose', 96, ly + 4, P.ink, 11, 600);
      H.text(ctx, 'dính liền = lactose chưa cắt', nar ? 16 : 170, nar ? ly + 22 : ly + 4, P.mute, 11, 600);
      const sym = left < 3 ? ['Thường không triệu chứng', P.g] : left < 9 ? ['Đầy hơi, sôi bụng', P.o] : ['Đầy hơi, đau quặn, tiêu chảy thẩm thấu', P.r];
      readout(root, 'lrd', `<span>Lactose uống vào <b>${vn(lac, 1)} g</b></span><span>Lactase cắt được <b>${vn(split, 1)} g</b> (${Math.round(fs * 100)}%)</span><span>Xuống đại tràng <b>${vn(left, 1)} g</b></span><span style="color:${sym[1]}"><b>${sym[0]}</b></span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Hơi thở – nhân xanh – sóng não ---------- */
SIMS.push({
  id: 'tho', dim: '2D', cat: 'Thần kinh, stress', title: 'Hơi thở điều khiển nhân xanh: noradrenaline vừa đủ để tỉnh táo',
  sub: 'Nhân xanh (locus coeruleus) ở thân não tiết noradrenaline. Ít quá thì lờ đờ, nhiều quá thì lo âu; ở giữa là tỉnh táo tập trung. Chọn kiểu thở để xem nhịp tim, nhân xanh và sóng não thay đổi.',
  y: ['Bác sĩ ví hơi thở như “điều khiển từ xa” của nhân xanh (0117): thở đều, chậm khoảng 5–6 nhịp mỗi phút làm nhịp tim dao động nhịp nhàng theo hơi thở, phản xạ áp lực và dây thần kinh phế vị làm dịu cơ thể.', 'Thở nhanh nông hoặc nín thở lâu (CO₂ tăng) đều làm nhân xanh phát xung mạnh: tim nhanh, sóng não beta, dễ lo âu. Quan hệ noradrenaline và sự tập trung có dạng chữ U ngược.', 'Mô hình đơn giản hoá. Người bệnh tim, phổi, rối loạn hoảng sợ nên tập thở dưới hướng dẫn.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('tk', { label: 'Kiểu thở', items: [['cham', 'Thở đều chậm'], ['bt', 'Thở bình thường'], ['nhanh', 'Thở nhanh nông (lo âu)'], ['nin', 'Nín thở lâu']] }, 'cham')}${H.range('tr', 'Số nhịp thở mỗi phút', 4, 24, 1, 6, 'nhịp')}</div><div class="simread" id="trd"></div><div class="simview" id="tvw"></div>`;
    const cv = H.canvas(root.querySelector('#tvw'), W => W < 560 ? 1.15 : .5, 340, 520), ctx = cv.ctx;
    const rr = H.bindRange(root, 'tr', 'nhịp');
    const kind = bindBtns(root, 'tk', v => { const m = { cham: 6, bt: 14, nhanh: 22, nin: 4 }[v]; const i = root.querySelector('#tr'); i.value = m; i.oninput(); });
    let t = 0, ne = .45, hrPh = 0; const hist = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 560, k = kind(), r = rr(), per = 60 / r, hold = k === 'nin';
      const brPh = (t % per) / per, lung = hold ? .9 : .5 - .5 * Math.cos(2 * Math.PI * brPh);
      const co2 = hold ? Math.min(1, ((t % 40) / 40) * 1.4) : 0;
      const target = H.clamp(hold ? .55 + .45 * co2 : r <= 7 ? .45 : .45 + (r - 7) * .03, .15, 1);
      ne += (target - ne) * dt * .8;
      const rsa = r <= 7 ? 9 : r <= 12 ? 5 : 2, hr = 62 + 40 * Math.max(0, ne - .45) + (hold ? 0 : rsa * Math.sin(2 * Math.PI * brPh - .6));
      hrPh += dt * hr / 60; hist.push([t, hr]); while (hist.length && hist[0][0] < t - 20) hist.shift();
      /* phổi */
      const lx = nar ? W * .2 : W * .1, ly = nar ? Hh * .14 : Hh * .3, ls = nar ? 1 : 1.3;
      ctx.fillStyle = P.blue2; ctx.strokeStyle = P.blue; ctx.lineWidth = 2;
      [-1, 1].forEach(sd => { ctx.beginPath(); ctx.ellipse(lx + sd * 20 * ls, ly, (14 + 8 * lung) * ls, (30 + 10 * lung) * ls, sd * .15, 0, 7); ctx.fill(); ctx.stroke(); });
      H.text(ctx, hold ? 'Nín thở – CO₂ tăng' : (lung > .5 && brPh < .5 ? 'Hít vào' : 'Thở ra'), lx, ly + 58 * ls, P.ink, 12, 700, 'center');
      /* nhân xanh */
      const nx = nar ? W * .62 : W * .3, ny = nar ? Hh * .14 : Hh * .3;
      ctx.fillStyle = P.chip; ctx.beginPath(); ctx.ellipse(nx, ny, 48, 38, 0, 0, 7); ctx.fill();
      const glow = .3 + .7 * ne; ctx.fillStyle = P.blue; ctx.globalAlpha = glow; ctx.beginPath(); ctx.arc(nx, ny + 6, 10 + 8 * ne * (1 + .15 * Math.sin(t * 20 * ne)), 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      H.text(ctx, 'Nhân xanh', nx, ny - 42, P.ink, 12, 700, 'center');
      for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2 + t * .5, d = 20 + ((t * 40 * ne + a * 7) % 30); ctx.fillStyle = P.purple; ctx.globalAlpha = ne; ctx.beginPath(); ctx.arc(nx + Math.cos(an) * d, ny + 6 + Math.sin(an) * d * .7, 2.2, 0, 7); ctx.fill(); } ctx.globalAlpha = 1;
      /* đường chữ U ngược */
      const ux = nar ? 20 : W * .44, uy = nar ? Hh * .3 : 34, uw = nar ? W - 40 : W * .52, uh = nar ? Hh * .2 : Hh * .38;
      H.chart(ctx, ux + 24, uy, uw - 24, uh, { pal: P, x0: 0, x1: 1, y0: 0, y1: 1.1, ylab: 'Tập trung', xt: [[.12, 'Lờ đờ'], [.5, 'Tỉnh táo'], [.9, 'Lo âu']], lines: [{ d: Array.from({ length: 41 }, (_, i) => [i / 40, Math.exp(-((i / 40 - .5) ** 2) / .06)]), c: P.g, w: 2.5 }] });
      const px = ux + 24 + ne * (uw - 24), py = uy + uh - Math.exp(-((ne - .5) ** 2) / .06) / 1.1 * uh;
      ctx.fillStyle = ne > .7 ? P.r : ne < .3 ? P.mute : P.g; ctx.beginPath(); ctx.arc(px, py, 7, 0, 7); ctx.fill();
      H.text(ctx, 'noradrenaline →', ux + uw, uy + uh + 30, P.mute, 11, 600, 'right');
      /* nhịp tim + sóng não */
      const gx = nar ? 20 : W * .06, gy = nar ? Hh * .62 : Hh * .66, gw = W - gx - 16, gh = nar ? Hh * .14 : Hh * .13;
      H.chart(ctx, gx + 24, gy, gw - 24, gh, { pal: P, x0: t - 20, x1: t, y0: 50, y1: 110, ylab: 'Nhịp tim', yt: [60, 90], lines: [{ d: hist, c: P.r, w: 2 }] });
      const wy = gy + gh + (nar ? 42 : 36), band = ne > .65 ? ['Beta (căng, lo)', 22, P.r] : ne > .35 ? ['Alpha (tỉnh, thư thái)', 10, P.g] : ['Theta (lờ đờ, buồn ngủ)', 6, P.mute];
      ctx.strokeStyle = band[2]; ctx.lineWidth = 1.8; ctx.beginPath(); for (let x = 0; x <= gw - 24; x += 2) { const yy = wy + Math.sin((x / (gw - 24)) * band[1] * 2 * Math.PI * 1.5 + t * 8) * (band[1] > 15 ? 5 : 9) + (band[1] > 15 ? Math.sin(x * .9 + t * 30) * 2 : 0); x ? ctx.lineTo(gx + 24 + x, yy) : ctx.moveTo(gx + 24 + x, yy); } ctx.stroke();
      H.text(ctx, 'Sóng não: ' + band[0], gx + 24, wy - 14, band[2], 12, 700);
      const state = ne > .7 ? ['Quá nhiều noradrenaline: hồi hộp, lo âu', P.r] : ne < .3 ? ['Ít: lờ đờ, khó tập trung', P.mute] : ['Vùng vừa đủ: tỉnh táo, bình tĩnh', P.g];
      readout(root, 'trd', `<span>${hold ? 'Nín thở' : r + ' nhịp thở/phút'}</span><span>Nhịp tim khoảng <b>${Math.round(hr)}</b>, dao động theo hơi thở ±${hold ? 0 : rsa}</span><span>Nhân xanh <b>${Math.round(ne * 100)}%</b></span><span style="color:${state[1]}"><b>${state[0]}</b></span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------- Ba cửa hấp thu kẽm – đồng – sắt ---------- */
SIMS.push({
  id: 'bacua', dim: '2D', cat: 'Vi chất', title: 'Ba cửa ở ruột: kẽm nhiều quá chặn đồng và tranh cửa của sắt',
  sub: 'Tế bào ruột có ba cửa nhập: DMT1 (sắt), ZIP4 (kẽm), CTR1 (đồng). Kẽm liều cao kích thích metallothionein giữ đồng lại trong tế bào; uống sắt và kẽm cùng lúc thì hai chất tranh nhau. Kéo liều để xem.',
  y: ['Ba cửa DMT1, ZIP4, CTR1 nằm trên tế bào bàn chải ruột non (0134). Kẽm liều cao kéo dài làm tế bào tăng metallothionein, protein này giữ đồng lại; tế bào bong ra là đồng mất theo phân.', 'Hệ quả có thể gặp khi uống kẽm liều cao nhiều tháng: thiếu đồng, thiếu máu, giảm bạch cầu, tê bì. Mức trần kẽm từ mọi nguồn ở người lớn là 40 mg/ngày (NIH ODS).', 'Sắt và kẽm liều cao nên uống cách nhau vài giờ; liều nào, bao lâu do bác sĩ quyết định theo xét nghiệm (bộ sắt, kẽm, đồng).'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('bz', 'Kẽm bổ sung mỗi ngày', 0, 100, 5, 25, 'mg')}${H.range('bf', 'Sắt bổ sung mỗi ngày', 0, 100, 5, 0, 'mg')}${H.toggle('bt', 'Uống sắt và kẽm cùng một lúc', true)}${H.range('bw', 'Đã uống liên tục', 1, 24, 1, 2, 'tuần')}</div><div class="simread" id="brd"></div><div class="simview" id="bvw"></div>`;
    const cv = H.canvas(root.querySelector('#bvw'), W => W < 560 ? 1.05 : .5, 330, 500), ctx = cv.ctx;
    const zn = H.bindRange(root, 'bz', 'mg'), fe = H.bindRange(root, 'bf', 'mg'), wk = H.bindRange(root, 'bw', 'tuần');
    let t = 0; const pt = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 560, z = zn(), f = fe(), w = wk(), tog = root.querySelector('#bt').checked;
      const mt = H.clamp((z - 15) / 45, 0, 1) * H.clamp(w / 6, .15, 1);
      const comp = tog && z > 0 && f > 0;
      const feIdx = 100 * (comp ? 1 - .35 * H.clamp(z / (f + 1), 0, 1) : 1), znIdx = 100 * (comp ? 1 - .25 * H.clamp(f / (z + 1) / 2, 0, 1) : 1), cuIdx = 100 * (1 - .8 * mt);
      /* tế bào ruột */
      const cx = nar ? 16 : W * .08, cw = nar ? W - 32 : W * .56, top = 54, ch = Hh - top - (nar ? 110 : 40);
      ctx.fillStyle = P.o2; ctx.fillRect(cx, 22, cw, top - 30); H.text(ctx, 'Lòng ruột', cx + 6, 18, P.mute, 11, 700);
      ctx.fillStyle = P.chip; H.rrect(ctx, cx, top, cw, ch, 12); ctx.fill();
      ctx.fillStyle = P.r2; ctx.fillRect(cx, top + ch + 6, cw, 18); H.text(ctx, 'Máu', cx + 6, top + ch + 19, P.r, 11, 700);
      const gates = [['DMT1', 'Sắt', P.r, feIdx], ['ZIP4', 'Kẽm', P.purple, znIdx], ['CTR1', 'Đồng', P.o, 100]];
      gates.forEach((g, i) => { const gx = cx + cw * (.2 + i * .3); ctx.fillStyle = g[2]; H.rrect(ctx, gx - 14, top - 8, 28, 18, 5); ctx.fill(); H.text(ctx, g[0], gx, top + 26, P.ink, 12, 800, 'center'); H.text(ctx, g[1], gx, top + 40, g[2], 11, 700, 'center'); });
      /* metallothionein */
      const mx = cx + cw * .8, my = top + ch * .62, mr = 14 + 18 * mt;
      ctx.strokeStyle = P.mute; ctx.lineWidth = 2 + 3 * mt; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(mx, my, mr, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      H.text(ctx, 'metallothionein', mx, my + mr + 14, P.mute, 11, 700, 'center');
      /* hạt */
      const spawn = [[0, f > 0 ? .4 + f / 60 : .3], [1, .4 + z / 40], [2, .8]];
      spawn.forEach(([gi, rate]) => { if (Math.random() < dt * rate * 3) pt.push({ g: gi, x: cx + cw * (.2 + gi * .3) + (Math.random() - .5) * 60, y: 26, st: 0, trap: gi === 2 && Math.random() < .8 * mt, blk: (gi === 0 && Math.random() > feIdx / 100) || (gi === 1 && Math.random() > znIdx / 100) }); });
      for (let i = pt.length - 1; i >= 0; i--) { const q = pt[i], gx = cx + cw * (.2 + q.g * .3);
        if (q.st === 0) { q.x += (gx - q.x) * dt * 3; q.y += dt * 30; if (q.y > top - 4) { if (q.blk) { q.st = 9; } else q.st = 1; } }
        else if (q.st === 1) { if (q.trap) { q.x += (mx - q.x) * dt * 1.5; q.y += (my - q.y) * dt * 1.5; if (Math.hypot(mx - q.x, my - q.y) < mr * .7) { q.st = 2; q.a = 0; } } else { q.y += dt * 60; if (q.y > top + ch + 14) { pt.splice(i, 1); continue; } } }
        else if (q.st === 2) { q.a += dt; q.x = mx + Math.cos(q.a * 2 + i) * mr * .5; q.y = my + Math.sin(q.a * 2 + i) * mr * .5; if (q.a > 4) { pt.splice(i, 1); continue; } }
        else if (q.st === 9) { q.y -= dt * 20; q.x += dt * 15; if (q.y < 22) { pt.splice(i, 1); continue; } }
        ctx.fillStyle = gates[q.g][2]; ctx.beginPath(); ctx.arc(q.x, q.y, 3.5, 0, 7); ctx.fill(); }
      if (pt.length > 260) pt.splice(0, pt.length - 260);
      /* cột chỉ số */
      const bx = nar ? 16 : W * .68, bw = nar ? W - 32 : W * .3, by = nar ? Hh - 96 : 50, rh = nar ? 28 : 46;
      if (!nar) H.text(ctx, 'Vào máu so với bình thường', bx, by - 14, P.ink, 12, 700);
      gates.forEach((g, i) => { const v = i === 2 ? cuIdx : g[3], y = by + i * rh; ctx.fillStyle = P.chip; H.rrect(ctx, bx + 50, y, bw - 90, rh * .55, 5); ctx.fill(); ctx.fillStyle = v < 60 ? P.r : g[2]; H.rrect(ctx, bx + 50, y, (bw - 90) * v / 100, rh * .55, 5); ctx.fill(); H.text(ctx, g[1], bx + 44, y + rh * .4, P.ink, 12, 700, 'right'); H.text(ctx, Math.round(v) + '%', bx + bw - 34, y + rh * .4, P.ink, 12, 700); });
      const warn = z > 40 ? (mt > .5 ? 'Vượt mức trần 40 mg và đã lâu: nguy cơ thiếu đồng' : 'Vượt mức trần 40 mg') : comp && z / (f + 1) > .8 ? 'Cùng lúc: kẽm tranh cửa của sắt' : comp ? 'Cùng lúc: hai chất tranh nhau một phần' : 'Ổn trong mô hình';
      readout(root, 'brd', `<span>Sắt vào <b>${Math.round(feIdx)}%</b></span><span>Kẽm vào <b>${Math.round(znIdx)}%</b></span><span>Đồng vào <b>${Math.round(cuIdx)}%</b> (metallothionein ${Math.round(mt * 100)}%)</span><span style="color:${/nguy|Vượt|tranh cửa/.test(warn) ? P.r : P.g}"><b>${warn}</b></span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ================= Bản 8: trứng mới, trứng cũ ================= */
SIMS.push({
  id: 'trung', dim: '2D', cat: 'Ăn uống', title: 'Trứng mới hay trứng cũ: ba cách bác sĩ chỉ để kiểm tra',
  sub: 'Kéo số ngày từ lúc gà đẻ, bật hoặc tắt bảo quản tủ lạnh, rồi chọn cách kiểm tra: nhìn vỏ, thả vào nước, hoặc luộc rồi bổ ra đo lòng đỏ. Buồng khí ở đầu tù to dần theo thời gian, nước từ lòng trắng thấm vào lòng đỏ làm lòng đỏ xẹp.',
  y: ['Nhìn vỏ: trứng mới một, hai ngày có lớp phấn phủ, nhìn kỹ thấy lỗ nhỏ, sờ thô ráp; trứng để lâu nhẵn bóng (0025). Vỏ có khoảng 7.000 lỗ nhỏ nên trứng “thở” được, khí và vi khuẩn cũng đi qua đó (0042).', 'Thả vào nước: nằm ngang chìm dưới đáy là rất tươi; nằm nghiêng khoảng 3–5 ngày, đã giảm chất lượng; dựng đứng là kém; lơ lửng hoặc nổi thì bỏ. Luộc bổ dọc: chiều cao lòng đỏ chia chiều ngang quả trứng 0,40–0,44 là tươi, dưới 0,4 không còn tươi, dưới 0,25 không nên ăn (0025).', 'Ghi chú biên tập: chỉ số lòng đỏ chuẩn trong ngành trứng đo trên trứng sống đập ra mặt phẳng; cách đo trên trứng luộc của chương trình là cách gần đúng tại nhà. Tủ lạnh làm trứng già chậm hơn nhiều; trứng có mùi lạ, vỏ nứt thì bỏ, dù thử nước thế nào.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${btns('ek', { label: 'Cách kiểm tra', items: [['vo', 'Nhìn và sờ vỏ'], ['nuoc', 'Thả vào cốc nước'], ['luoc', 'Luộc, bổ dọc, đo lòng đỏ']] }, 'nuoc')}${H.range('ed', 'Số ngày từ lúc đẻ', 0, 30, 1, 1, 'ngày')}${H.toggle('ef', 'Bảo quản trong tủ lạnh', false)}</div><div class="simread" id="erd"></div><div class="simview" id="evw"></div>`;
    const cv = H.canvas(root.querySelector('#evw'), W => W < 560 ? 1 : .48, 320, 500), ctx = cv.ctx;
    const mode = bindBtns(root, 'ek'), days = H.bindRange(root, 'ed', 'ngày');
    let t = 0, ang = 0, lift = 0;
    const egg = (x, y, rx, ry, rot, a, cut, noAir) => { /* trứng: đầu tù bên phải (x dương) */
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
      ctx.beginPath(); for (let i = 0; i <= 60; i++) { const th = i / 60 * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); const k = 1 + .12 * c; ctx.lineTo(rx * c, ry * s * k); } ctx.closePath();
      ctx.fillStyle = cut ? '#fbfaf5' : '#efd9b5'; ctx.fill(); ctx.strokeStyle = '#b89a6c'; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.save(); ctx.clip();
      const ac = H.clamp(.06 + .028 * a, .06, .5); /* buồng khí */
      if (!noAir) { ctx.fillStyle = cut ? 'rgba(160,190,220,.55)' : 'rgba(120,150,190,.28)'; ctx.fillRect(rx * (1 - 2 * ac), -ry * 1.3, rx * 2, ry * 2.6);
      if (!cut) { ctx.strokeStyle = 'rgba(80,110,150,.6)'; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(rx * (1 - 2 * ac), -ry * 1.2); ctx.lineTo(rx * (1 - 2 * ac), ry * 1.2); ctx.stroke(); ctx.setLineDash([]); } }
      ctx.restore(); ctx.restore(); return ac; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 560, d = days(), fr = root.querySelector('#ef').checked, a = d * (fr ? .3 : 1), m = mode();
      const r = H.clamp(.44 - .013 * Math.max(0, a - 1), .15, .44);
      const vd = a <= 2 ? ['Rất tươi', P.g] : a <= 5 ? ['Còn dùng được, đã giảm chất lượng', P.o] : a <= 12 ? ['Kém chất lượng, nên dùng ngay và nấu chín kỹ', P.r] : ['Không nên ăn, bỏ đi', P.r];
      if (m === 'nuoc') {
        const target = a <= 2 ? 0 : a <= 5 ? H.lerp(0, 45, (a - 2) / 3) : a <= 11 ? H.lerp(45, 88, (a - 5) / 6) : 88;
        const tl = a <= 11 ? 0 : a <= 16 ? (a - 11) / 5 * .55 : .55 + Math.min(.4, (a - 16) / 10);
        ang += (target - ang) * dt * 3; lift += (tl - lift) * dt * 2;
        const gx = nar ? W * .5 : W * .3, gw = Math.min(nar ? W * .62 : W * .3, 230), gh = Hh * (nar ? .62 : .82), gy = 16;
        ctx.fillStyle = P.blue2; ctx.fillRect(gx - gw / 2, gy + gh * .12, gw, gh * .88);
        ctx.strokeStyle = P.mute; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx - gw / 2, gy); ctx.lineTo(gx - gw / 2 + 6, gy + gh); ctx.lineTo(gx + gw / 2 - 6, gy + gh); ctx.lineTo(gx + gw / 2, gy); ctx.stroke();
        const rx = Math.min(gw * .3, 52), ry = rx * .74, rot = -ang * Math.PI / 180;
        const by = gy + gh - ry - 4 - (Math.sin(ang * Math.PI / 180) * (rx - ry)) - lift * (gh * .75), wob = lift > .01 ? Math.sin(t * 2) * 2 : 0;
        egg(gx, by + wob, rx, ry, rot, a, false);
        if (lift > .9) H.text(ctx, 'nổi', gx + rx + 10, by, P.r, 13, 800);
        H.text(ctx, ang < 10 ? 'Nằm ngang dưới đáy' : ang < 60 && lift < .01 ? 'Nằm nghiêng' : lift < .01 ? 'Dựng đứng' : lift < .55 ? 'Lơ lửng' : 'Nổi lên', gx, gy + gh + 22, vd[1], 14, 800, 'center');
        /* thang 4 mức bên phải */
        const sx = nar ? 12 : W * .56, sy = nar ? gy + gh + 40 : 34, sw = nar ? (W - 24) / 4 : (W * .42) / 4;
        [['Ngang', 0, 0, 'rất tươi'], ['Nghiêng', 40, 0, '3–5 ngày'], ['Dựng đứng', 88, 0, 'kém'], ['Nổi', 88, 1, 'bỏ']].forEach(([n, an, fl, note], i) => { const cx = sx + sw * i + sw / 2, cy = sy + (nar ? 34 : 70); const on = (i === 0 && ang < 10) || (i === 1 && ang >= 10 && ang < 60 && lift < .01) || (i === 2 && ang >= 60 && lift < .01) || (i === 3 && lift >= .01);
          ctx.fillStyle = on ? P.g2 : P.chip; H.rrect(ctx, sx + sw * i + 4, sy, sw - 8, nar ? 76 : 150, 10); ctx.fill();
          egg(cx, cy - (fl ? (nar ? 14 : 30) : 0), nar ? 14 : 22, nar ? 10.5 : 16, -an * Math.PI / 180, [0, 4, 9, 18][i], false);
          H.text(ctx, n, cx, sy + (nar ? 62 : 118), on ? P.ink : P.mute, nar ? 11 : 13, 800, 'center'); H.text(ctx, note, cx, sy + (nar ? 74 : 138), P.mute, nar ? 10 : 12, 600, 'center'); });
        if (!nar) H.text(ctx, 'Buồng khí ở đầu tù to dần: trứng càng cũ càng nhẹ đầu, dựng lên rồi nổi.', W * .56, Hh - 20, P.mute, 12, 600);
      } else if (m === 'luoc') {
        const cx = nar ? W * .5 : W * .3, cy = nar ? Hh * .36 : Hh * .5, ry = Math.min(nar ? W * .3 : W * .16, Hh * .3), rx = ry * .76;
        /* bổ dọc: trục dài thẳng đứng; vẽ lòng trắng */
        ctx.save(); ctx.translate(cx, cy); ctx.beginPath(); for (let i = 0; i <= 60; i++) { const th = i / 60 * Math.PI * 2, c = Math.cos(th), s = Math.sin(th); ctx.lineTo(rx * s * (1 - .12 * c), -ry * c); } ctx.closePath(); ctx.fillStyle = '#fbfaf5'; ctx.fill(); ctx.strokeStyle = '#d9cfba'; ctx.lineWidth = 2; ctx.stroke();
        ctx.save(); ctx.clip(); const ac = H.clamp(.06 + .028 * a, .06, .5); ctx.fillStyle = P.chip; ctx.fillRect(-rx * 1.3, -ry, rx * 2.6, ry * 2 * ac * .9); ctx.restore();
        /* lòng đỏ: chiều cao = r × chiều ngang quả trứng */
        const yh = r * 2 * rx, yw = yh * H.clamp(.8 + .2 * (.44 - r) / .19, .8, 1.05), yc = ry * .08;
        ctx.fillStyle = a > 12 ? '#e6b94a' : '#f2a93b'; ctx.beginPath(); ctx.ellipse(0, yc, yw / 2, yh / 2, 0, 0, 7); ctx.fill();
        if (a > 12) { ctx.strokeStyle = '#7d8a6a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, yc, yw / 2 + 2, yh / 2 + 2, 0, 0, 7); ctx.stroke(); }
        /* mũi tên đo */
        H.arrow(ctx, yw / 2 + 14, yc + yh / 2, yw / 2 + 14, yc - yh / 2, P.r, 2); H.arrow(ctx, yw / 2 + 14, yc - yh / 2, yw / 2 + 14, yc + yh / 2, P.r, 2);
        H.text(ctx, 'cao lòng đỏ', yw / 2 + 20, yc + 4, P.r, 12, 700);
        const my = ry * .78; H.arrow(ctx, -rx, my, rx, my, P.blue, 2); H.arrow(ctx, rx, my, -rx, my, P.blue, 2); H.text(ctx, 'ngang quả trứng (chỗ rộng nhất)', 0, my + 18, P.blue, 12, 700, 'center');
        if (ac > .12) H.text(ctx, 'khuyết đầu', 0, -ry + 16, P.mute, 11, 700, 'center');
        ctx.restore();
        /* thước tỉ số */
        const bx = nar ? 20 : W * .56, bw = nar ? W - 40 : W * .4, by = nar ? Hh * .78 : Hh * .42;
        H.text(ctx, 'Tỉ số = ' + r.toFixed(2).replace('.', ','), bx, by - 18, vd[1], 18, 800);
        const X = v => bx + (v - .15) / (.5 - .15) * bw;
        [[.15, .25, P.r2], [.25, .4, P.o2], [.4, .44, P.g2], [.44, .5, P.chip]].forEach(([u, v, c]) => { ctx.fillStyle = c; ctx.fillRect(X(u), by, X(v) - X(u), 18); });
        [[.25, '0,25'], [.4, '0,40'], [.44, '0,44']].forEach(([v, s]) => H.text(ctx, s, X(v), by + 34, P.mute, 11, 700, 'center'));
        H.text(ctx, 'bỏ', X(.2), by + 13, P.r, 11, 700, 'center'); H.text(ctx, 'không tươi', X(.325), by + 13, P.ink, 11, 700, 'center'); H.text(ctx, 'tươi', X(.42), by + 13, P.g, 11, 700, 'center');
        ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(X(r), by - 4); ctx.lineTo(X(r) - 6, by - 12); ctx.lineTo(X(r) + 6, by - 12); ctx.fill();
        if (!nar) { H.text(ctx, 'Nước từ lòng trắng thấm dần vào lòng đỏ (áp suất thẩm thấu cao hơn):', bx, by + 64, P.mute, 12, 600); H.text(ctx, 'lòng đỏ từ hình bầu dục cao xẹp xuống thành tròn thấp.', bx, by + 82, P.mute, 12, 600); }
      } else {
        const cx = nar ? W * .5 : W * .3, cy = Hh * (nar ? .36 : .5), rx = Math.min(nar ? W * .34 : W * .2, Hh * .32), ry = rx * .76;
        egg(cx, cy, rx, ry, -Math.PI / 2, 0, false, true);
        /* lớp phấn và lỗ */
        const bloom = H.clamp(1 - a / 3, 0, 1), gloss = H.clamp(a / 6, 0, 1);
        ctx.save(); ctx.translate(cx, cy); ctx.beginPath(); ctx.ellipse(0, 0, ry * .98, rx * .98, 0, 0, 7); ctx.clip();
        for (let i = 0; i < 260; i++) { const u = (Math.sin(i * 12.9898) * 43758.5) % 1, v = (Math.sin(i * 78.233) * 12345.6) % 1; const x = (Math.abs(u) - .5) * ry * 2, y = (Math.abs(v) - .5) * rx * 2;
          ctx.fillStyle = `rgba(255,255,255,${.55 * bloom})`; ctx.beginPath(); ctx.arc(x, y, 3, 0, 7); ctx.fill();
          if (i % 3 === 0) { ctx.fillStyle = `rgba(110,85,50,${.35 + .2 * bloom})`; ctx.beginPath(); ctx.arc(x + 4, y + 3, .9, 0, 7); ctx.fill(); } }
        const gr = ctx.createRadialGradient(-ry * .35, -rx * .4, 2, -ry * .35, -rx * .4, rx * .7); gr.addColorStop(0, `rgba(255,255,255,${.75 * gloss})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gr; ctx.fillRect(-ry, -rx, ry * 2, rx * 2);
        ctx.restore();
        const lx = nar ? 20 : W * .56, ly = nar ? Hh * .72 : Hh * .26;
        [['Lớp phấn phủ ngoài', bloom > .3], ['Nhìn kỹ thấy lỗ nhỏ, vỏ không bóng', bloom > .15], ['Sờ thấy thô ráp, không nhẵn', a < 4]].forEach(([n, ok], i) => { H.text(ctx, (ok ? '✓ ' : '✗ ') + n, lx, ly + i * (nar ? 22 : 30), ok ? P.g : P.r, nar ? 13 : 15, 700); });
        H.text(ctx, gloss > .6 ? 'Vỏ nhẵn bóng: trứng đã để lâu hoặc đã rửa' : bloom > .3 ? 'Vỏ mờ phấn, ráp tay: trứng mới một, hai ngày' : 'Phấn đã mất dần', lx, ly + (nar ? 74 : 104), P.ink, nar ? 12 : 14, 700);
        if (!nar) { H.text(ctx, 'Khoảng 7.000 lỗ nhỏ trên vỏ (0042): trứng “thở”,', lx, ly + 140, P.mute, 12, 600); H.text(ctx, 'nhưng khí và vi khuẩn cũng đi qua đây.', lx, ly + 158, P.mute, 12, 600); }
      }
      readout(root, 'erd', `<span>${d} ngày${fr ? ' trong tủ lạnh (già như ~' + vn(a, 0) + ' ngày để ngoài)' : ' để ngoài'}</span><span>Tỉ số lòng đỏ <b>${r.toFixed(2).replace('.', ',')}</b></span><span style="color:${vd[1]}"><b>${vd[0]}</b></span>`);
    });
    return () => { stop(); cv.stop(); };
  }
});
/* ================= Bản 10: năm cấp độ, ba tuyến chống gốc tự do, pellagra ================= */
SIMS.push({
  id: 'capdo', dim: '2D', cat: 'Cách nhìn bệnh', title: 'Bệnh đi từ phân tử lên thể trạng: chặn ở đâu thì dễ nhất',
  sub: 'Kéo số năm một rối loạn kéo dài. Bật hoặc tắt việc điều chỉnh ăn uống, lối sống và bổ sung đúng chỗ thiếu. Xem rối loạn leo qua bốn tầng phân tử, tế bào, cơ quan, thể trạng, và ở mỗi tầng ai là người xử lý chính.',
  y: ['Bác sĩ chia bệnh thành các cấp: phân tử (chưa có bệnh, khám chưa thấy), tế bào (bệnh manh nha, “con mắt thần” siêu âm, CT, xét nghiệm còn lờ mờ), cơ quan (gan, thận, tim… lúc này xét nghiệm và chụp chiếu đã thấy, thường đã muộn), rồi thể trạng (ốm yếu thấy rõ) (0140).', 'Ý chính của số 140: phần lớn điều trị ngoài kia ở cấp cơ quan; chương trình chọn đi “từ dưới lên”, sửa ăn uống, lối sống để chặn từ cấp phân tử. Khi đã tổn thương cơ quan thì phải theo bác sĩ, theo thuốc, ăn uống chỉ hỗ trợ.', 'Ghi chú biên tập: tốc độ tiến triển trong mô phỏng là minh hoạ, mỗi bệnh, mỗi người mỗi khác. Mô phỏng không dùng để tự chẩn đoán hay bỏ thuốc.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('cy', 'Rối loạn kéo dài', 0, 30, 1, 6, 'năm')}${H.toggle('cl', 'Điều chỉnh ăn uống, lối sống từ sớm', false)}${H.toggle('cv', 'Bổ sung đúng chỗ thiếu (theo xét nghiệm)', false)}</div><div class="simread" id="crd"></div><div class="simview" id="cvw"></div>`;
    const cv = H.canvas(root.querySelector('#cvw'), W => W < 560 ? 1.05 : .5, 330, 500), ctx = cv.ctx, yrs = H.bindRange(root, 'cy', 'năm');
    const L = [['Phân tử', 'Khám, xét nghiệm thường chưa thấy gì; người mệt, ngủ kém, “uống đủ thứ” mà không ra bệnh.', 'Chính bạn: ăn uống, ngủ, vận động'], ['Tế bào', 'Bệnh manh nha; siêu âm, CT, xét nghiệm còn lờ mờ.', 'Bạn + bổ sung đúng chỗ thiếu, khám định kỳ'], ['Cơ quan', 'Gan, thận, tim, phổi… đã tổn thương; xét nghiệm và chụp chiếu thấy rõ.', 'Bác sĩ và thuốc là chính; ăn uống để hỗ trợ'], ['Thể trạng', 'Ốm yếu thấy rõ ở dáng người, sức lực.', 'Bác sĩ, bệnh viện; giữ chất lượng sống']];
    let shown = 0, t = 0; const dots = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), v: .2 + Math.random() * .6 }));
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const lf = root.querySelector('#cl').checked, vi = root.querySelector('#cv').checked;
      const rate = .16 * (lf ? .35 : 1) * (vi ? .75 : 1), lvl = H.clamp(yrs() * rate, 0, 3.99);
      shown += (lvl - shown) * Math.min(1, dt * 3);
      const nar = W < 560, x0 = 16, w = nar ? W - 32 : W * .58, bh = (Hh - 60) / 4, y0 = 30;
      H.text(ctx, '↑ Từ trên xuống: chữa khi đã tới cơ quan', x0, 18, P.mute, 12, 600);
      for (let i = 0; i < 4; i++) {
        const y = y0 + (3 - i) * bh, on = shown >= i, part = H.clamp(shown - i, 0, 1);
        H.rrect(ctx, x0, y + 4, w, bh - 8, 10); ctx.fillStyle = i < 2 ? P.g2 : P.o2; ctx.fill(); ctx.strokeStyle = P.line; ctx.stroke();
        ctx.save(); H.rrect(ctx, x0, y + 4, w, bh - 8, 10); ctx.clip(); ctx.fillStyle = i < 2 ? 'rgba(242,169,59,.35)' : 'rgba(208,60,60,.35)'; ctx.fillRect(x0, y + 4, w * part, bh - 8);
        dots.forEach((d, k) => { if (k % 4 !== i) return; const xx = x0 + ((d.x + t * d.v * .05) % 1) * w * part, yy = y + 8 + d.y * (bh - 16); ctx.fillStyle = i < 2 ? P.o : P.r; ctx.beginPath(); ctx.arc(xx, yy, 2.4, 0, 7); ctx.fill(); }); ctx.restore();
        H.text(ctx, (i + 1) + '. ' + L[i][0], x0 + 12, y + bh / 2 + 5, P.ink, nar ? 14 : 16, 700);
        H.text(ctx, on ? (part >= 1 ? 'đã tới' : 'đang lan tới') : 'chưa tới', x0 + w - 10, y + bh / 2 + 5, on ? (i < 2 ? P.o : P.r) : P.mute, 12, 600, 'right');
        if (!nar) { H.text(ctx, L[i][2], x0 + w + 14, y + bh / 2 - 4, P.ink, 12, 600); H.text(ctx, i < 2 ? 'đảo ngược được nhiều' : 'khó quay lại hẳn', x0 + w + 14, y + bh / 2 + 13, P.mute, 11, 500); }
      }
      H.arrow(ctx, x0 + w * .5, Hh - 8, x0 + w * .5, Hh - 26, P.g, 2.5); H.text(ctx, 'Từ dưới lên: chặn ở phân tử', x0 + w * .5 + 10, Hh - 10, P.g, 12, 700);
      const k = Math.floor(lvl);
      root.querySelector('#crd').innerHTML = `<b>Đang ở tầng ${k + 1}: ${L[k][0]}.</b> ${L[k][1]} <br>Ai xử lý chính: <b>${L[k][2]}</b>.${lf ? '' : ' Thử bật “Điều chỉnh ăn uống, lối sống” để thấy rối loạn leo chậm hẳn.'}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'goctudo', dim: '2D', cat: 'Năng lượng tế bào', title: 'Ba tuyến chống gốc tự do: chặn, cứu hộ, sửa chữa',
  sub: 'Tăng hoặc giảm nguồn sinh gốc tự do (ti thể làm việc, tia UV, “vốc thuốc”, căng thẳng). Bật từng tuyến phòng thủ để xem màng tế bào và ADN bị “đốt” nhiều hay ít.',
  y: ['Gốc tự do là phân tử mất một electron trong cặp “kẹp đôi”, đi cướp electron của màng, đạm, ADN, gây “đám cháy” lan truyền (0140). Ti thể là nơi sinh nhiều gốc tự do nhất.', 'Tuyến một chặn trực tiếp: glutathione (GSH), vitamin E trong màng, vitamin C trong dịch. Tuyến hai là hậu cần, cứu hộ: Q10, ALA, NADPH, NAC giúp tái tạo tuyến một. Tuyến ba sửa chữa: SOD, catalase, GPx, PARP sửa ADN (0140).', 'Ghi chú biên tập: đây là hình ảnh ẩn dụ của bác sĩ được vẽ thành mô phỏng; con số trong mô phỏng không phải số đo thật. Uống chất chống oxy hoá liều cao không thay được việc giảm nguồn sinh gốc tự do (0139).'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('gs', 'Nguồn sinh gốc tự do', 1, 10, 1, 5, '')}${H.toggle('g1', 'Tuyến 1: GSH, vitamin E, vitamin C', true)}${H.toggle('g2', 'Tuyến 2: Q10, ALA, NADPH, NAC (tái tạo tuyến 1)', true)}${H.toggle('g3', 'Tuyến 3: SOD, catalase, GPx, PARP (sửa chữa)', true)}</div><div class="simread" id="grd"></div><div class="simview" id="gvw"></div>`;
    const cv = H.canvas(root.querySelector('#gvw'), W => W < 560 ? 1 : .46, 320, 480), ctx = cv.ctx, src = H.bindRange(root, 'gs', '');
    const R = []; let cap = 1, dmg = 0, acc = 0, hist = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const t1 = root.querySelector('#g1').checked, t2 = root.querySelector('#g2').checked, t3 = root.querySelector('#g3').checked, s = src();
      acc += dt * s * 6; while (acc > 1) { acc--; R.push({ x: 40 + Math.random() * 30, y: 40 + Math.random() * (Hh - 120), vx: 60 + Math.random() * 60, vy: (Math.random() - .5) * 60 }); }
      const mx = W * .78, nar = W < 560;
      ctx.fillStyle = P.o2; H.rrect(ctx, 14, 30, 90, Hh - 100, 12); ctx.fill(); H.text(ctx, 'Ti thể', 59, 52, P.o, 12, 700, 'center'); H.text(ctx, 'UV, thuốc,', 59, Hh - 92, P.mute, 11, 500, 'center'); H.text(ctx, 'căng thẳng', 59, Hh - 78, P.mute, 11, 500, 'center');
      ctx.fillStyle = dmg > .5 ? 'rgba(208,60,60,.35)' : P.g2; ctx.fillRect(mx, 24, 26, Hh - 90); ctx.strokeStyle = P.g; ctx.lineWidth = 2; ctx.strokeRect(mx, 24, 26, Hh - 90);
      H.text(ctx, 'Màng', mx + 13, 18, P.ink, 12, 700, 'center');
      const zone = W * .45; ctx.strokeStyle = t1 ? P.g : P.line; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.moveTo(zone, 24); ctx.lineTo(zone, Hh - 66); ctx.stroke(); ctx.setLineDash([]);
      H.text(ctx, t1 ? 'Tuyến 1 · sức chặn ' + Math.round(cap * 100) + '%' : 'Tuyến 1 tắt', zone, Hh - 50, t1 ? P.g : P.mute, 12, 700, 'center');
      for (let i = R.length - 1; i >= 0; i--) { const r = R[i]; r.x += r.vx * dt; r.y += r.vy * dt; if (r.y < 30 || r.y > Hh - 70) r.vy *= -1;
        if (t1 && !r.passed && r.x > zone) { r.passed = 1; if (Math.random() < cap * .9) { R.splice(i, 1); cap = Math.max(0, cap - .012); continue; } }
        if (r.x > mx) { R.splice(i, 1); dmg = Math.min(1, dmg + .02); continue; }
        ctx.fillStyle = P.r; ctx.beginPath(); ctx.arc(r.x, r.y, 4, 0, 7); ctx.fill(); ctx.fillStyle = P.panel; ctx.beginPath(); ctx.arc(r.x + 1.5, r.y - 1, 1.3, 0, 7); ctx.fill(); }
      cap = Math.min(1, cap + dt * (t2 ? .25 : .03)); dmg = Math.max(0, dmg - dt * (t3 ? .12 : .01));
      hist.push(dmg); if (hist.length > 240) hist.shift();
      const cy = Hh - 34; H.text(ctx, 'Tổn thương màng, ADN theo thời gian', 14, cy - 4, P.mute, 11, 600);
      ctx.strokeStyle = P.r; ctx.lineWidth = 2; ctx.beginPath(); hist.forEach((v, k) => { const xx = 14 + k / 240 * (W - 28), yy = Hh - 6 - v * 24; k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }); ctx.stroke();
      const lv = dmg < .2 ? 'thấp' : dmg < .5 ? 'vừa' : 'cao';
      root.querySelector('#grd').innerHTML = `Tổn thương hiện tại: <b>${lv}</b> (${Math.round(dmg * 100)}%). ${!t1 ? 'Không có tuyến 1, gần như mọi gốc tự do tới được màng.' : !t2 ? 'Thiếu tuyến 2, tuyến 1 bị “tiêu hao” dần mà không được nạp lại.' : !t3 ? 'Thiếu tuyến 3, vết cháy tích luỹ không được sửa.' : s > 7 ? 'Ba tuyến đủ cả nhưng nguồn sinh quá lớn: giảm nguồn (ngủ, bớt rượu, thuốc lá, nắng gắt) quan trọng hơn uống thêm.' : 'Ba tuyến cùng làm việc, nguồn vừa phải: tổn thương được giữ thấp.'}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'pellagra', dim: '2D', cat: 'Vi chất', title: 'Thiếu vitamin B3 và bộ ba da, ruột, trí nhớ (pellagra)',
  sub: 'Chỉnh lượng niacin và tryptophan ăn vào so với nhu cầu. Mức NAD⁺ trong cơ thể đuổi theo lượng ăn vào như chú chó được dắt về chỗ người dắt. Mô thay mới nhanh (da, niêm mạc ruột) và não tiêu tốn nhiều năng lượng sẽ “kêu” trước.',
  y: ['Bác sĩ kể năm lớp 3, lớp 4 từng da tay chân đỏ rộp, tiêu chảy gần 6 tháng, trí nhớ sa sút, da bọc xương, phải nghỉ học một năm, và gọi đó là một lần “từ cõi chết trở về” vì pellagra (0114).', 'Ông giải thích bằng phương trình cân bằng nội môi: cơ thể luôn kéo mức chất về điểm cân bằng; khi lượng vào thiếu kéo dài, điểm cân bằng tụt, các mô cần NAD⁺ nhiều nhất hỏng trước (0114).', 'Ghi chú biên tập: bộ ba viêm da, tiêu chảy, sa sút trí tuệ của pellagra là đúng y văn (thêm tử vong là “4D”). Pellagra được Casal mô tả năm 1735. Ngưỡng trong mô phỏng là minh hoạ.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('pb', 'Niacin + tryptophan ăn vào', 10, 150, 5, 100, '% nhu cầu')}${H.toggle('pc', 'Ăn chủ yếu ngô không chế biến kiềm (niacin bị “khoá”)', false)}${H.toggle('pd', 'Tiêu chảy kéo dài (hấp thu kém)', false)}</div><div class="simread" id="prd"></div><div class="simview" id="pvw"></div>`;
    const cv = H.canvas(root.querySelector('#pvw'), W => W < 560 ? 1 : .45, 320, 480), ctx = cv.ctx, inb = H.bindRange(root, 'pb', '% nhu cầu');
    let x = 1, hist = [], tt = 0;
    const org = [['Da', .62, 'đỏ, rộp chỗ hở nắng'], ['Ruột', .5, 'tiêu chảy kéo dài'], ['Não', .38, 'trí nhớ sa sút, lú lẫn']];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); tt += dt;
      const corn = root.querySelector('#pc').checked, dia = root.querySelector('#pd').checked;
      const mu = H.clamp(inb() / 100 * (corn ? .45 : 1) * (dia ? .7 : 1), 0, 1.3);
      x += .6 * (mu - x) * dt + (Math.random() - .5) * .02 * Math.sqrt(dt);
      hist.push([x, mu]); if (hist.length > 300) hist.shift();
      const nar = W < 560, cw = nar ? W - 28 : W * .55, ch = nar ? Hh * .5 : Hh - 60;
      const pts = hist.map(([v], k) => [k, v]), mus = hist.map(([, m], k) => [k, m]);
      H.chart(ctx, 40, 24, cw - 30, ch - 30, { pal: P, x0: 0, x1: 300, y0: 0, y1: 1.3, yt: [0, .5, 1], ylab: 'Mức NAD⁺ (1 = đủ)', lines: [{ d: mus, c: P.mute, w: 1.5, dash: [4, 4] }, { d: pts, c: P.g, w: 2.5 }], bands: org.map(([n, th]) => ({ lo: 0, hi: th, c: 'rgba(208,60,60,.06)' })) });
      const ox = nar ? 20 : cw + 30, oy = nar ? ch + 20 : 30, gap = nar ? (W - 40) / 3 : (Hh - 70) / 3;
      org.forEach(([n, th, s], i) => { const bad = x < th, px = nar ? ox + i * gap : ox, py = nar ? oy : oy + i * gap;
        ctx.fillStyle = bad ? 'rgba(208,60,60,.18)' : P.g2; H.rrect(ctx, px, py, nar ? gap - 10 : W - ox - 16, nar ? Hh - oy - 14 : gap - 10, 10); ctx.fill();
        H.text(ctx, n, px + 12, py + 22, bad ? P.r : P.g, 15, 700); H.text(ctx, bad ? s : 'ổn', px + 12, py + 42, P.ink, 12, 500);
        H.text(ctx, 'hỏng khi < ' + Math.round(th * 100) + '%', px + 12, py + 60, P.mute, 11, 500); });
      const bad = org.filter(([, th]) => x < th).map(o => o[0].toLowerCase());
      root.querySelector('#prd').innerHTML = `Mức NAD⁺ hiện tại: <b>${Math.round(x * 100)}%</b>, đang kéo về ${Math.round(mu * 100)}%. ${bad.length ? 'Có dấu hiệu ở: <b>' + bad.join(', ') + '</b>.' : 'Chưa có dấu hiệu.'}${corn ? ' Ngô không chế biến kiềm giữ niacin ở dạng khó hấp thu: lý do pellagra từng thành dịch ở vùng ăn ngô.' : ''}`;
    });
    return stop;
  }
});
/* ================= Bản 11 (số 0143): hai sát thủ vô hình, ngôi nhà omega ================= */
SIMS.push({
  id: 'haisatthu', dim: '2D', cat: 'Cách nhìn bệnh', title: 'Hai sát thủ vô hình: oxy hoá châm lửa, viêm mạn giữ lửa, căng thẳng thổi lửa',
  sub: 'Chỉnh bốn thói quen hằng ngày và xem ba thứ thay đổi theo: lượng gốc tự do so với sức chống đỡ, “bức tường ruột”, và đốm than viêm âm ỉ. Đường dưới cùng là cường độ viêm theo thời gian: viêm cấp lên rồi xuống là viêm tốt; “lăn tăn” mãi không về là viêm mạn cấp độ thấp.',
  y: ['Số 143 gọi stress oxy hoá và viêm mạn tính cấp độ thấp là “hai sát thủ vô hình” đứng sau “siêu thị bệnh” tuổi trung niên. Gốc tự do sinh ra liên tục ở ti thể; khi vượt sức chống đỡ của hệ enzyme (SOD, CAT, GSH-Px) và dây chuyền vitamin E → C → glutathione → NADPH thì thành stress oxy hoá (0143).', 'Bác sĩ nêu ba nguồn nuôi viêm mạn: gốc tự do, mất cân bằng omega-3/omega-6 và đường ruột tổn thương để “túi rác” LPS lọt vào máu. Căng thẳng, thiếu ngủ là mắt xích chung, nên người sống rất kỷ luật nhưng quá lo vẫn có thể mang “siêu thị bệnh” (0143).', 'Ghi chú biên tập: mô phỏng là hình ảnh ẩn dụ, con số không phải số đo thật và không dùng để tự chẩn đoán. Mệt, sụt cân, sốt nhẹ kéo dài, đau khớp sưng nóng, phân đen hay tức ngực cần đi khám tìm nguyên nhân cụ thể, không tự coi là “viêm mạn do oxy hoá”.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('hs', 'Căng thẳng, lo âu, thiếu ngủ', 0, 10, 1, 6, '/10')}${H.range('hr', 'Tỉ lệ omega-6 : omega-3 trong bữa ăn', 1, 20, 1, 15, ': 1')}${H.range('hf', 'Chất xơ mỗi ngày', 0, 40, 5, 10, 'g')}${H.range('hv', 'Rau quả nhiều màu mỗi ngày', 0, 8, 1, 2, 'phần')}${H.toggle('hx', 'Hút thuốc hoặc uống rượu thường xuyên', false)}<div class="sctl"><button class="btn sm" id="hbtn" type="button">Gây một đợt viêm cấp (vết thương, cảm cúm)</button></div></div><div class="simread" id="hrd"></div><div class="simview" id="hvw"></div>`;
    const cv = H.canvas(root.querySelector('#hvw'), W => W < 560 ? 1.15 : .56, 360, 560), ctx = cv.ctx;
    const gs = H.bindRange(root, 'hs', '/10'), gr = H.bindRange(root, 'hr', ': 1'), gf = H.bindRange(root, 'hf', 'g'), gv = H.bindRange(root, 'hv', 'phần');
    let ros = .4, gut = .8, inf = .15, acute = 0, hist = [], tt = 0, embers = [];
    root.querySelector('#hbtn').onclick = () => { acute = 1; };
    for (let i = 0; i < 40; i++) embers.push({ a: Math.random() * 6.28, r: Math.random(), s: .4 + Math.random() });
    const meter = (x, y, w, lab, v, col, note) => { H.text(ctx, lab, x, y, P.ink, 12, 700); ctx.fillStyle = P.line; H.rrect(ctx, x, y + 6, w, 10, 5); ctx.fill(); ctx.fillStyle = col; H.rrect(ctx, x, y + 6, Math.max(6, w * H.clamp(v, 0, 1)), 10, 5); ctx.fill(); H.text(ctx, note, x, y + 32, P.mute, 11, 500); };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); tt += dt;
      const s = gs() / 10, ratio = gr(), fib = gf(), veg = gv(), smk = root.querySelector('#hx').checked;
      // nguồn sinh gốc tự do và sức chống đỡ (chỉ là mô hình minh hoạ)
      const src = .25 + .45 * s + (smk ? .3 : 0);
      const cap = .3 + .08 * veg + .25 * (1 - s) * .8;
      const exc = Math.max(0, src - cap);
      ros += (H.clamp(exc * 1.6, 0, 1) - ros) * dt * .8;
      // bức tường ruột: chất xơ vá lại, căng thẳng, rượu làm hở
      const gutT = H.clamp(.35 + fib / 40 * .6 - .3 * s - (smk ? .15 : 0), .05, 1);
      gut += (gutT - gut) * dt * .5;
      const omg = H.clamp((ratio - 4) / 16, 0, 1);
      const drive = .05 + .35 * ros + .3 * omg + .3 * (1 - gut) + .15 * s;
      inf += (H.clamp(drive, 0, 1) - inf) * dt * .35;
      acute = Math.max(0, acute - dt * (.35 - .2 * omg));
      const total = H.clamp(inf + acute * .7, 0, 1.2);
      hist.push(total); if (hist.length > 420) hist.shift();
      const nar = W < 560;
      // khối 1: ba đồng hồ
      const mx = 16, mw = nar ? W - 32 : W * .42;
      meter(mx, 22, mw, 'Gốc tự do vượt sức chống đỡ', ros, P.r, ros < .25 ? 'Hệ chống oxy hoá đang theo kịp' : ros < .55 ? 'Bắt đầu “hoen gỉ”: stress oxy hoá' : 'Stress oxy hoá rõ: màng, ADN, đạm bị đốt');
      meter(mx, 72, mw, '“Bức tường ruột” còn kín', gut, P.g, gut > .7 ? 'Kín: ít “túi rác” LPS lọt vào máu' : gut > .45 ? 'Bắt đầu hở: LPS lọt vào, CD14 – TLR4 báo động' : 'Hở nhiều: viêm được tiếp lửa liên tục');
      meter(mx, 122, mw, 'Omega-6 lấn át omega-3', omg, P.o, ratio <= 4 ? 'Cân bằng: omega-3 “khoá tay” kịp' : ratio <= 10 ? 'Lệch: omega-6 “đập” nhiều hơn “khoá”' : 'Lệch nặng (khẩu phần hiện đại 15–20:1)');
      // khối 2: đốm than hồng
      const ex = nar ? W / 2 : W * .74, ey = nar ? 232 : 110, er = nar ? 54 : Math.min(84, Hh * .18);
      ctx.fillStyle = P.dark ? 'rgba(120,120,120,.25)' : 'rgba(150,150,150,.25)'; ctx.beginPath(); ctx.ellipse(ex, ey + er * .55, er * 1.25, er * .45, 0, 0, 7); ctx.fill();
      embers.forEach(e => { e.a += dt * e.s * .6; const rr = er * (.2 + .8 * e.r), x = ex + Math.cos(e.a) * rr, y = ey + er * .45 + Math.sin(e.a) * rr * .3; const glow = H.clamp(total * (.6 + .4 * Math.sin(tt * 3 * e.s + e.r * 6)), 0, 1);
        ctx.fillStyle = `rgba(${200 + 55 * glow | 0},${70 + 60 * glow | 0},40,${.15 + .75 * glow})`; ctx.beginPath(); ctx.arc(x, y, 3 + 4 * glow, 0, 7); ctx.fill(); });
      if (total > .45) { const fl = (total - .45) * 2; for (let k = 0; k < 5; k++) { const fx = ex - er * .6 + k * er * .3, fh = er * fl * (.6 + .4 * Math.sin(tt * 6 + k)); ctx.fillStyle = 'rgba(240,120,40,.35)'; ctx.beginPath(); ctx.moveTo(fx - 8, ey + er * .45); ctx.quadraticCurveTo(fx, ey + er * .45 - fh * 1.4, fx + 8, ey + er * .45); ctx.fill(); } }
      H.text(ctx, total < .3 ? 'Than đã nguội' : total < .5 ? 'Đốm than âm ỉ dưới tro' : 'Lửa viêm bùng lên', ex, ey - er * .55, total < .3 ? P.g : P.r, 13, 700, 'center');
      // khối 3: đồ thị cường độ viêm
      const cy0 = nar ? 300 : 186, ch = Hh - cy0 - 34;
      H.chart(ctx, 44, cy0, W - 60, ch, { pal: P, x0: 0, x1: 420, y0: 0, y1: 1.2, yt: [0, .3, .6, .9], ylab: 'Cường độ viêm', lines: [{ d: hist.map((v, k) => [k, v]), c: P.r, w: 2.5 }], bands: [{ lo: 0, hi: .3, c: P.g2 }] });
      H.text(ctx, 'vùng xanh: nền yên ổn', W - 20, cy0 + ch - 6, P.g, 11, 600, 'right');
      const lv = inf < .3 ? 'yên ổn' : inf < .5 ? 'viêm mạn cấp độ thấp (âm ỉ)' : 'viêm mạn rõ';
      const tip = s > .6 ? 'Căng thẳng đang “thổi lửa” cho cả hai sát thủ: ngủ đủ, 30 phút cho riêng mình mỗi ngày có tác dụng ở cả ba đồng hồ.' : ratio > 10 ? 'Dầu mỡ lệch về omega-6: bớt chiên rán, thêm cá 2–3 bữa/tuần, luân phiên các loại dầu.' : fib < 20 ? 'Ruột đang thiếu “vữa” vá tường: tăng chất xơ từ từ lên 25–30 g/ngày.' : veg < 4 ? 'Thêm rau quả nhiều màu để hệ chống oxy hoá theo kịp.' : 'Ba nguồn tiếp lửa đều được kiểm soát: viêm cấp lên rồi tự về, đúng là “viêm tốt”.';
      root.querySelector('#hrd').innerHTML = `Nền viêm hiện tại: <b>${lv}</b> (${Math.round(inf * 100)}%).${acute > .05 ? ' Đang có đợt viêm cấp: xem nó có quay về vùng xanh không.' : ''} ${tip}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'omega', dim: '2D', cat: 'Vi chất', title: 'Ngôi nhà đang hỏng: omega-6 “đập để sửa”, omega-3 “khoá tay”',
  sub: 'Một ngôi nhà (tế bào) bị gốc tự do làm hỏng. Thợ omega-6 đến đập phần hỏng (gây viêm), thợ omega-3 đến “khoá tay” để việc đập dừng đúng lúc và dọn dẹp. Hai nhóm thợ dùng chung một bộ dụng cụ (enzyme), ai đông hơn thì giành được dụng cụ.',
  y: ['Bác sĩ ví cơ thể như ngôi nhà đang bị tấn công: omega-6 có nhiệm vụ “đập” phần hỏng để sửa (tạo chất gây viêm), omega-3 “khoá tay” để việc đập không kéo dài; hai “anh” dùng chung một enzyme nên tỉ lệ giữa chúng quyết định viêm dừng hay âm ỉ (0143).', 'Tỉ lệ omega-6 : omega-3 thời xưa khoảng 1–4 : 1, khẩu phần hiện đại nhiều dầu thực vật lên 15–20 : 1 (0143, 0071).', 'Ghi chú biên tập: y văn xác nhận omega-6 (axit arachidonic) và omega-3 (EPA, DHA) cạnh tranh enzyme COX, LOX; omega-3 còn tạo các chất giúp kết thúc viêm (resolvin). Lợi ích của viên omega-3 vững nhất với triglycerid cao; mô phỏng không nói lên liều dùng.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('or', 'Omega-6 : omega-3', 1, 20, 1, 15, ': 1')}${H.toggle('od', 'Có tổn thương mới (gốc tự do tấn công)', true)}</div><div class="simread" id="ord"></div><div class="simview" id="ovw"></div>`;
    const cv = H.canvas(root.querySelector('#ovw'), W => W < 560 ? .95 : .5, 320, 480), ctx = cv.ctx, gr = H.bindRange(root, 'or', ': 1');
    let dmg = .6, fire = 0, tt = 0; const workers = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); tt += dt;
      const r = gr(), hit = root.querySelector('#od').checked;
      const p6 = r / (r + 1), p3 = 1 - p6;
      if (workers.length < 30 && Math.random() < dt * 8) workers.push({ t: Math.random() < p6 ? 6 : 3, x: Math.random() < .5 ? -10 : W + 10, y: Hh * .55 + Math.random() * Hh * .3, ph: Math.random() * 6 });
      if (hit) dmg = Math.min(1, dmg + dt * .05);
      const n6 = workers.filter(w => w.t === 6).length, n3 = workers.length - n6;
      fire += ((dmg > .05 ? (n6 / 30) * 1.3 : 0) - (n3 / 30) * 1.1 - fire * .2) * dt; fire = H.clamp(fire, 0, 1);
      dmg = Math.max(0, dmg - dt * (n6 / 30) * .08 * (1 + (n3 / 30)));
      const hx = W / 2, hy = Hh * .2, hw = Math.min(260, W * .5), hh = Hh * .3;
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx - hw / 2, hy + hh * .35); ctx.lineTo(hx, hy); ctx.lineTo(hx + hw / 2, hy + hh * .35); ctx.lineTo(hx + hw / 2, hy + hh); ctx.lineTo(hx - hw / 2, hy + hh); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(208,60,60,' + (.15 + .6 * dmg) + ')'; H.rrect(ctx, hx - hw * .3, hy + hh * .45, hw * .6 * Math.max(.1, dmg), hh * .4, 6); ctx.fill();
      H.text(ctx, 'Tế bào – "ngôi nhà"', hx, hy + hh + 18, P.mute, 12, 600, 'center');
      if (fire > .1) for (let k = 0; k < 6; k++) { const fx = hx - hw / 2 + 20 + k * (hw - 40) / 5, fh = 30 * fire * (.7 + .3 * Math.sin(tt * 7 + k)); ctx.fillStyle = 'rgba(240,110,40,.45)'; ctx.beginPath(); ctx.moveTo(fx - 7, hy + hh * .36); ctx.quadraticCurveTo(fx, hy + hh * .36 - fh, fx + 7, hy + hh * .36); ctx.fill(); }
      for (let i = workers.length - 1; i >= 0; i--) { const w = workers[i]; const tx = hx + (w.t === 6 ? -1 : 1) * (hw * .2 + 20 * Math.sin(w.ph + tt));
        w.x += (tx - w.x) * dt * 1.2; if (Math.random() < dt * .08) { workers.splice(i, 1); continue; }
        ctx.fillStyle = w.t === 6 ? P.o : P.blue; ctx.beginPath(); ctx.arc(w.x, w.y, 7, 0, 7); ctx.fill(); H.text(ctx, w.t === 6 ? '6' : '3', w.x, w.y + 4, '#fff', 10, 800, 'center');
        if (w.t === 6) { ctx.strokeStyle = P.o; ctx.lineWidth = 2; const a = Math.sin(tt * 10 + w.ph) * .6; ctx.beginPath(); ctx.moveTo(w.x + 5, w.y - 4); ctx.lineTo(w.x + 5 + 12 * Math.cos(-1 + a), w.y - 4 + 12 * Math.sin(-1 + a)); ctx.stroke(); } }
      H.text(ctx, '● omega-6: đập để sửa', 16, Hh - 30, P.o, 12, 700); H.text(ctx, '● omega-3: khoá tay, dọn dẹp', 16, Hh - 12, P.blue, 12, 700);
      const bw = Math.min(200, W * .4); H.text(ctx, 'Lửa viêm', W - bw - 16, Hh - 30, P.ink, 12, 700); ctx.fillStyle = P.line; H.rrect(ctx, W - bw - 16, Hh - 24, bw, 10, 5); ctx.fill(); ctx.fillStyle = P.r; H.rrect(ctx, W - bw - 16, Hh - 24, Math.max(5, bw * fire), 10, 5); ctx.fill();
      root.querySelector('#ord').innerHTML = `Thợ đang làm: <b>${n6}</b> omega-6, <b>${n3}</b> omega-3. ${r <= 4 ? 'Tỉ lệ gần với khẩu phần xưa: đập xong là được khoá tay, viêm tắt đúng lúc.' : r <= 10 ? 'Omega-6 đông hơn: viêm kéo dài hơn mức cần.' : 'Omega-6 áp đảo như khẩu phần nhiều dầu chiên rán: ngôi nhà bị đập mãi, viêm âm ỉ không tắt.'}${!hit && dmg < .05 ? ' Hết tổn thương: thợ omega-6 không còn việc, lửa tắt dần.' : ''}`;
    });
    return stop;
  }
});

/* ---------- gắn các bài Minh hoạ trong thư viện với mô phỏng ---------- */
/* ================= Bản 12: thalassemia, sỏi thận, men gan, B12, magie nguyên tố, khung ăn 24 giờ ================= */
const SEL = (id, label, opts, val) => `<div class="sctl"><label for="${id}">${label}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${t}</option>`).join('')}</select></div>`;

SIMS.push({
  id: 'thalas', dim: '2D', cat: 'Bệnh thường gặp', title: 'Bố mẹ mang gen thalassemia: con có bao nhiêu phần trăm bị bệnh',
  sub: 'Chọn kiểu gen của bố và mẹ (A lớn: gen lành, a nhỏ: gen bệnh). Mỗi người cho con một trong hai giao tử; bốn ô vuông là bốn khả năng như nhau. Bật “khác loại gen” để xem trường hợp bố mang gen alpha, mẹ mang gen beta.',
  y: ['Bác sĩ dùng sơ đồ gen đơn giản: Aa × Aa cho 25% con bình thường (AA), 50% mang gen ẩn (Aa), 25% bị bệnh (aa); một bên Aa, một bên AA cho 50% bình thường, 50% mang gen ẩn (0131).', 'Bố mang gen alpha (nhiễm sắc thể 16), mẹ mang gen beta (nhiễm sắc thể 11) thì mỗi bên chỉ có một gen ẩn khác loại, con thường chỉ bị nhẹ; mức nặng nhẹ phụ thuộc số gen đột biến (0131).', 'Y văn: thalassemia di truyền lặn trên nhiễm sắc thể thường. Alpha thực tế có 4 gen (2 cặp trên nhiễm sắc thể 16) nên phân loại phức tạp hơn sơ đồ này. Cặp đôi định sinh con nên làm công thức máu, điện di huyết sắc tố; khi có nguy cơ, bác sĩ di truyền tư vấn sàng lọc trước sinh.', 'Mô phỏng chỉ để hiểu xác suất; mỗi lần mang thai là một lần “bốc thăm” độc lập, không phải cứ 4 con thì đúng 1 con bệnh.'],
  build(root, P) {
    const G = [['AA', 'AA – bình thường'], ['Aa', 'Aa – mang gen ẩn'], ['aa', 'aa – bị bệnh']];
    root.innerHTML = `<div class="simctl">${SEL('tf', 'Bố', G, 'Aa')}${SEL('tm', 'Mẹ', G, 'Aa')}${H.toggle('tx', 'Khác loại gen: bố mang alpha, mẹ mang beta', false)}<div class="sctl"><button class="btn sm" id="tb" type="button">Bốc thăm 1 lần mang thai</button></div></div><div class="simread" id="trd"></div><div class="simview" id="tvw"></div>`;
    const cv = H.canvas(root.querySelector('#tvw'), W => W < 560 ? 2 : .52, 340, 780), ctx = cv.ctx;
    const $ = s => root.querySelector(s);
    let pick = -1, flash = 0, t = 0, drop = 0, key = '';
    $('#tb').onclick = () => { pick = Math.floor(Math.random() * 4); flash = 2.2; };
    const kind = (g, x) => x ? ({ 'AB': ['Bình thường', P.g], 'aB': ['Mang gen alpha', P.o], 'Ab': ['Mang gen beta', P.o], 'ab': ['Mang cả hai gen ẩn – thường nhẹ', P.purple] })[g] : (g === 'AA' ? ['Bình thường', P.g] : g === 'aa' ? ['Bị bệnh', P.r] : ['Mang gen ẩn', P.o]);
    const person = (x, y, s, col, lab) => { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - s * .9, s * .38, 0, 7); ctx.fill(); H.rrect(ctx, x - s * .45, y - s * .45, s * .9, s * .95, s * .3); ctx.fill(); if (lab) H.text(ctx, lab, x, y + s * .5 + 16, P.ink, 13, 700, 'center'); };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt; flash = Math.max(0, flash - dt);
      const x = $('#tx').checked; $('#tf').disabled = $('#tm').disabled = x;
      const f = x ? 'aB' : $('#tf').value, m = x ? 'Ab' : $('#tm').value;
      const k = f + m + x; if (k !== key) { key = k; drop = 0; pick = -1; } drop = Math.min(1, drop + dt * .8);
      // giao tử
      const gf = x ? ['aB', 'AB'] : [f[0], f[1]], gm = x ? ['Ab', 'AB'] : [m[0], m[1]];
      const kids = [];
      for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
        let g; if (x) { const a = (gf[i][0] === 'a' || gm[j][0] === 'a') ? 'a' : 'A', b = (gf[i][1] === 'b' || gm[j][1] === 'b') ? 'b' : 'B'; g = a + b; }
        else g = [gf[i], gm[j]].sort().join('');
        kids.push(g);
      }
      const nar = W < 560, top = 64;
      // bố mẹ
      const px = nar ? [W * .25, W * .75] : [W * .12, W * .12], py = nar ? [top, top] : [Hh * .3, Hh * .72];
      const lab = (g, side) => x ? (side ? 'Mẹ: mang gen beta' : 'Bố: mang gen alpha') : (side ? 'Mẹ ' : 'Bố ') + g;
      [[f, 0], [m, 1]].forEach(([g, s], i) => person(px[i], py[i] + 10, nar ? 26 : 30, x ? P.o : kind(g)[1], lab(g, s)));
      // lưới 2×2
      const gs = nar ? Math.min(W * .36, 130) : Math.min(Hh * .34, 150), gx = nar ? W / 2 - gs + 12 : W * .34, gy = nar ? top + 120 : Hh * .5 - gs;
      ctx.strokeStyle = P.line; ctx.lineWidth = 1.5;
      for (let i = 0; i < 2; i++) {
        H.text(ctx, x ? (gf[i] === 'aB' ? 'a (alpha)' : 'A') : gf[i], gx - 14, gy + gs * (i + .5) + 5, P.blue, 16, 800, 'right');
        H.text(ctx, x ? (gm[i] === 'Ab' ? 'b (beta)' : 'B') : gm[i], gx + gs * (i + .5), gy - 12, P.purple, 16, 800, 'center');
      }
      if (!nar) H.text(ctx, 'giao tử của bố ↓', gx - 14, gy - 12, P.blue, 11, 600, 'right');
      H.text(ctx, 'giao tử của mẹ →', gx + gs, gy - 34, P.purple, 11, 600, 'right');
      kids.forEach((g, n) => {
        const i = n >> 1, j = n & 1, cx = gx + gs * (j + .5), cy = gy + gs * (i + .5), [nm, col] = kind(g, x);
        const a = H.clamp(drop * 4 - n * .6, 0, 1);
        ctx.fillStyle = pick === n && flash > 0 ? (Math.sin(t * 12) > 0 ? P.chip : P.panel) : P.panel; ctx.fillRect(gx + gs * j, gy + gs * i, gs, gs); ctx.strokeRect(gx + gs * j, gy + gs * i, gs, gs);
        ctx.globalAlpha = a; person(cx, cy + gs * .08 - (1 - a) * 30, gs * .22, col);
        H.text(ctx, x ? g.replace('A', 'A').replace('B', 'B') : g, cx, cy + gs * .38, P.ink, 13, 800, 'center'); ctx.globalAlpha = 1;
      });
      // tổng kết bên phải / dưới
      const cnt = {}; kids.forEach(g => { const [nm, col] = kind(g, x); cnt[nm] = cnt[nm] || [0, col]; cnt[nm][0]++; });
      const lx = nar ? 20 : W * .34 + gs * 2 + 40, ly = nar ? gy + gs * 2 + 40 : Hh * .5 - gs + 10;
      H.text(ctx, 'Mỗi lần mang thai:', lx, ly, P.mute, 12, 700);
      Object.entries(cnt).forEach(([nm, [c, col]], i) => {
        const yy = ly + 18 + i * 42, bw = nar ? W - 60 : Math.min(230, W - lx - 20);
        ctx.fillStyle = P.line; H.rrect(ctx, lx, yy, bw, 12, 6); ctx.fill(); ctx.fillStyle = col; H.rrect(ctx, lx, yy, bw * c / 4 * drop, 12, 6); ctx.fill();
        H.text(ctx, `${c * 25}% ${nm}`, lx, yy + 28, P.ink, 12, 600);
      });
      const r = cnt['Bị bệnh'] ? cnt['Bị bệnh'][0] * 25 : 0;
      const msg = x ? 'Bố mẹ mang hai loại gen khác nhau: không con nào mang hai gen bệnh cùng loại; con mang cả hai gen ẩn thường chỉ nhẹ (0131). Vẫn nên để bác sĩ đánh giá cụ thể.'
        : r === 25 ? 'Cả hai cùng mang gen ẩn: mỗi lần mang thai có 1/4 khả năng con bị bệnh. Đây là nhóm nên được tư vấn và sàng lọc trước sinh.'
        : r >= 50 ? 'Có người bệnh trong cặp đôi: khả năng con bệnh cao. Cần bác sĩ di truyền tư vấn trước khi mang thai.'
        : f === 'AA' && m === 'AA' ? 'Hai người bình thường: con không nhận gen bệnh từ bố mẹ.'
        : 'Một bên mang gen: con không bị bệnh nặng, nhưng một nửa khả năng mang gen ẩn như bố hoặc mẹ.';
      $('#trd').innerHTML = (pick >= 0 ? `<span>Lần bốc thăm vừa rồi: <b>${kind(kids[pick], x)[0]}</b></span> ` : '') + msg;
    });
    return stop;
  }
});

SIMS.push({
  id: 'soi', dim: '2D', cat: 'Thận, nước', title: 'Sỏi canxi oxalat cần đủ hai thứ: thiếu một là không thành sỏi',
  sub: 'Chỉnh lượng nước uống, lượng oxalat trong bữa ăn và cách dùng canxi. Ion canxi và oxalat gặp nhau trong nước tiểu; đậm đặc quá thì kết tinh thành sỏi. Kéo pH để xem mỗi vùng toan, kiềm hợp với loại sỏi nào.',
  y: ['Sỏi tiết niệu chủ yếu là canxi oxalat; muốn thành sỏi phải có đồng thời thừa ion canxi và nhiều oxalat trong đường tiết niệu, thiếu một trong hai thì không tạo sỏi (0035).', 'Hiểu lầm hay gặp là kiêng canxi để tránh sỏi. Y văn: ăn đủ canxi trong bữa giúp canxi gắn oxalat ngay ở ruột rồi thải theo phân, oxalat vào máu và nước tiểu ít đi; kiêng canxi làm sỏi oxalat dễ tái phát hơn. Nước uống đủ để nước tiểu khoảng 2–2,5 lít/ngày là biện pháp cơ bản nhất.', 'Trục pH nước tiểu (0125): người khoẻ dao động khoảng 4,5–8, thường gặp 5,5–6,5; 7 là trung tính (bản vẽ đã đính chính cách chia trên sóng). Nước tiểu toan kéo dài hợp với sỏi axit uric, cystin; kiềm kèm nhiễm khuẩn hợp với sỏi san hô (struvit), kiềm hợp với sỏi canxi phosphat; canxi oxalat ít phụ thuộc pH.', 'Mô hình định tính để hiểu nguyên lý, không dùng để tự chẩn đoán. Đau quặn thận, sốt, tiểu máu: đi khám ngay. Người có bệnh thận, tim: lượng nước do bác sĩ quyết định.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('sw', 'Nước uống mỗi ngày', .5, 4, .25, 1.25, 'lít')}${H.range('so', 'Oxalat trong bữa ăn (rau bina, trà đặc, socola…)', 1, 10, 1, 7, '/10')}${SEL('sc', 'Canxi', [['du', 'Ăn đủ canxi trong bữa'], ['kieng', 'Kiêng canxi'], ['vien', 'Viên canxi liều cao lúc đói']], 'kieng')}${H.range('sp', 'pH nước tiểu', 4.5, 8.5, .1, 6, '')}${H.toggle('si', 'Đang nhiễm khuẩn tiết niệu', false)}</div><div class="simread" id="srd"></div><div class="simview" id="svw"></div>`;
    const cv = H.canvas(root.querySelector('#svw'), W => W < 560 ? 1.55 : .5, 360, 660), ctx = cv.ctx, $ = s => root.querySelector(s);
    const gw = H.bindRange(root, 'sw', 'lít'), go = H.bindRange(root, 'so', '/10'), gp = H.bindRange(root, 'sp', '', null, v => v.toLocaleString('vi-VN', { minimumFractionDigits: 1 }));
    const ions = [], xt = []; let stone = 0, t = 0;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const w = gw(), ox = go(), c = $('#sc').value, ph = gp(), inf = $('#si').checked, nar = W < 560;
      const urine = H.clamp(w * .8 + .2, .5, 3.4);
      const oxU = (.3 + ox / 10) * (c === 'du' ? .55 : c === 'kieng' ? 1.35 : 1.1);
      const caU = c === 'du' ? 1 : c === 'kieng' ? .85 : 1.45;
      const ss = H.clamp((caU / urine) * (oxU / urine) / .45, 0, 3);
      stone = H.clamp(stone + (ss - 1) * dt * .06, 0, 1);
      // ống thận – đài bể thận
      const tx0 = 20, tw = nar ? W - 40 : W * .58, ty = nar ? 52 : 40, th = nar ? 150 : Hh * .42;
      ctx.fillStyle = `rgba(242,201,76,${H.clamp(.12 + .5 / urine, .12, .6)})`; H.rrect(ctx, tx0, ty, tw, th, 30); ctx.fill(); ctx.strokeStyle = P.mute; ctx.lineWidth = 2; ctx.stroke();
      H.text(ctx, 'Nước tiểu trong đài bể thận', tx0 + 4, ty - (nar ? 28 : 10), P.mute, 12, 700);
      H.text(ctx, `${urine.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} lít/ngày – ${urine < 1.5 ? 'đậm đặc' : urine < 2.2 ? 'vừa' : 'loãng'}`, nar ? tx0 + 4 : tx0 + tw - 14, ty - 10, urine < 1.5 ? P.r : P.g, 12, 700, nar ? 'left' : 'right');
      const nCa = Math.round(10 + caU * 14 / urine * 1.6), nOx = Math.round(6 + oxU * 14 / urine * 1.6);
      while (ions.filter(i => i.k === 'Ca').length < nCa) ions.push({ k: 'Ca', x: .05 + Math.random() * .9, y: .15 + Math.random() * .75, vx: Math.random() - .5, vy: Math.random() - .5 });
      while (ions.filter(i => i.k === 'Ox').length < nOx) ions.push({ k: 'Ox', x: .05 + Math.random() * .9, y: .15 + Math.random() * .75, vx: Math.random() - .5, vy: Math.random() - .5 });
      ['Ca', 'Ox'].forEach(k => { const n = k === 'Ca' ? nCa : nOx; let have = ions.filter(i => i.k === k); while (have.length > n) { ions.splice(ions.indexOf(have.pop()), 1); } });
      for (let i = ions.length - 1; i >= 0; i--) {
        const p = ions[i]; p.x += p.vx * dt * .12; p.y += p.vy * dt * .2; if (p.x < .03 || p.x > .97) p.vx *= -1; if (p.y < .15 || p.y > .92) p.vy *= -1;
        const X = tx0 + p.x * tw, Y = ty + p.y * th;
        ctx.fillStyle = p.k === 'Ca' ? P.blue : P.purple; ctx.beginPath(); ctx.arc(X, Y, 5, 0, 7); ctx.fill();
        H.text(ctx, p.k === 'Ca' ? 'Ca' : 'Ox', X, Y - 8, p.k === 'Ca' ? P.blue : P.purple, 9, 700, 'center');
      }
      if (ss > 1 && Math.random() < dt * (ss - 1) * 3 && xt.length < 40) xt.push({ x: .2 + Math.random() * .6, y: .55 + Math.random() * .35, s: 2 });
      if (ss < .9 && xt.length && Math.random() < dt * .8) xt.shift();
      xt.forEach(q => { q.s = Math.min(7, q.s + dt * ss * .6); ctx.fillStyle = P.dark ? '#d8d2c0' : '#8a7b5a'; ctx.save(); ctx.translate(tx0 + q.x * tw, ty + q.y * th); ctx.rotate(.6); ctx.fillRect(-q.s / 2, -q.s / 2, q.s, q.s); ctx.restore(); });
      if (stone > .02) { ctx.fillStyle = P.dark ? '#c9bfa5' : '#7a6a48'; ctx.beginPath(); ctx.ellipse(tx0 + tw * .5, ty + th * .82, 6 + stone * 26, 4 + stone * 16, 0, 0, 7); ctx.fill(); H.text(ctx, 'viên sỏi', tx0 + tw * .5, ty + th * .82 - stone * 16 - 8, P.ink, 11, 700, 'center'); }
      // ruột: canxi bữa ăn gắn oxalat
      const bx = nar ? 20 : W * .64, by = nar ? ty + th + 30 : ty, bw = nar ? W - 40 : W * .33, bh = nar ? 76 : 80;
      ctx.fillStyle = P.panel; H.rrect(ctx, bx, by, bw, bh, 14); ctx.fill(); ctx.strokeStyle = P.line; ctx.stroke();
      H.text(ctx, 'Ở ruột (bữa ăn)', bx + 12, by + 20, P.ink, 12, 700);
      H.text(ctx, c === 'du' ? 'Canxi gắn oxalat → ra theo phân' : c === 'kieng' ? 'Thiếu canxi: oxalat tự do ngấm vào máu' : 'Viên lúc đói: canxi không gặp oxalat bữa ăn', bx + 12, by + 40, c === 'du' ? P.g : P.r, 11, 600);
      H.text(ctx, `Oxalat vào nước tiểu: ${Math.round(oxU * 100)}%`, bx + 12, by + 60, P.mute, 11, 600);
      // độ quá bão hoà
      const my = by + bh + 30 + (nar ? 0 : th - bh), mw = W - 40;
      H.text(ctx, nar ? 'Độ đậm đặc canxi × oxalat (trên 1: kết tinh)' : 'Độ đậm đặc canxi × oxalat (quá 1 là bắt đầu kết tinh)', 20, my, P.ink, 12, 700);
      ctx.fillStyle = P.line; H.rrect(ctx, 20, my + 8, mw, 12, 6); ctx.fill(); ctx.fillStyle = ss < 1 ? P.g : ss < 1.8 ? P.o : P.r; H.rrect(ctx, 20, my + 8, mw * ss / 3, 12, 6); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.beginPath(); ctx.moveTo(20 + mw / 3, my + 4); ctx.lineTo(20 + mw / 3, my + 24); ctx.stroke(); H.text(ctx, '1', 20 + mw / 3, my + 36, P.ink, 11, 700, 'center');
      // trục pH
      const ay = my + 66, ax0 = 30, ax1 = W - 30, X = v => ax0 + (v - 4.5) / 4 * (ax1 - ax0);
      ctx.fillStyle = P.o2; ctx.fillRect(ax0, ay, X(7) - ax0, 14); ctx.fillStyle = P.blue2; ctx.fillRect(X(7), ay, ax1 - X(7), 14);
      ctx.fillStyle = P.g2; ctx.fillRect(X(5.5), ay - 6, X(6.5) - X(5.5), 4);
      [4.5, 5.5, 6, 6.5, 7, 8, 8.5].forEach(v => { ctx.fillStyle = P.mute; ctx.fillRect(X(v), ay + 14, 1, 5); H.text(ctx, v.toLocaleString('vi-VN'), X(v), ay + 32, v === 7 ? P.ink : P.mute, 11, v === 7 ? 800 : 500, 'center'); });
      H.text(ctx, 'toan', ax0 + 4, ay - 4, P.o, 11, 700); H.text(ctx, 'kiềm', ax1 - 4, ay - 4, P.blue, 11, 700, 'right'); H.text(ctx, 'trung tính', X(7), ay - 4, P.ink, 10, 700, 'center');
      ctx.fillStyle = P.r; ctx.beginPath(); ctx.moveTo(X(ph), ay - 2); ctx.lineTo(X(ph) - 7, ay - 14); ctx.lineTo(X(ph) + 7, ay - 14); ctx.fill();
      const fav = ph < 5.5 ? 'thuận lợi cho sỏi axit uric, cystin' : ph > 7 && inf ? 'thuận lợi cho sỏi san hô (struvit)' : ph > 6.5 ? 'thuận lợi cho sỏi canxi phosphat' : (nar ? 'vùng thường gặp' : 'vùng thường gặp; canxi oxalat ít phụ thuộc pH');
      H.text(ctx, `pH ${ph.toLocaleString('vi-VN', { minimumFractionDigits: 1 })}: ${fav}`, ax0, ay + 52, P.ink, 12, 600);
      const tip = c === 'kieng' ? 'Kiêng canxi không giúp tránh sỏi: oxalat ở ruột không có canxi để gắn nên ngấm vào máu nhiều hơn. Ăn đủ canxi trong bữa.' : urine < 2 ? 'Nước tiểu còn đậm đặc: uống rải đều cả ngày để nước tiểu khoảng 2–2,5 lít.' : ox > 7 ? 'Oxalat trong bữa còn cao: luộc bỏ nước rau nhiều oxalat, không uống trà quá đặc.' : 'Hai điều kiện đã yếu đi: tinh thể khó hình thành.';
      $('#srd').innerHTML = `<span>Độ đậm đặc: <b>${ss.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}</b></span> ${tip}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'mengan', dim: '2D', cat: 'Xét nghiệm', title: 'Bốn men gan ở bốn chỗ: men nào lên trước nói lên tổn thương ở đâu',
  sub: 'Một tế bào gan: ALT nằm trong bào tương, AST phần lớn trong ti thể, ALP ở màng, GGT ở lớp lót vi quản mật. Chọn kiểu tổn thương và mức độ, xem men nào tràn vào xoang máu, tỉ số AST/ALT và bốn cột chỉ số thay đổi ra sao.',
  y: ['Bác sĩ vẽ tế bào gan: ALT ở bào tương, AST chủ yếu trong ti thể, ALP trên màng tế bào, GGT ở tế bào lót vi quản mật; vẽ tế bào ra thì đọc men gan sẽ dễ hiểu (0073, 0074).', 'Màng chỉ tăng tính thấm thì men ở bào tương (ALT) ra máu trước; tế bào vỡ, ti thể tổn thương thì AST ra nhiều. Ứ mật thì ALP, GGT tăng; theo bác sĩ GGT nằm ở phía mật nên lúc đầu vào máu ít hơn ALP (0074).', 'Y văn: AST khoảng 80% ở ti thể, phần còn lại ở bào tương; mô hình đơn giản hoá này nhìn chung đúng. AST/ALT > 2 gợi ý tổn thương do rượu; AST còn có ở cơ (gắng sức mạnh làm tăng), ALP còn từ xương, GGT tăng khi uống rượu, dùng một số thuốc.', 'Kết quả men gan phải đọc cùng triệu chứng, siêu âm và bác sĩ. Mô phỏng chỉ để hiểu vì sao các men lên khác nhau.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${SEL('ms', 'Kiểu tổn thương', [['bt', 'Bình thường'], ['tham', 'Màng tăng tính thấm (gan nhiễm mỡ, viêm nhẹ, thuốc)'], ['vo', 'Tế bào vỡ, ti thể tổn thương (viêm nặng, rượu)'], ['mat', 'Ứ mật (tắc đường mật)']], 'tham')}${H.range('ml', 'Mức độ', 1, 10, 1, 4, '/10')}</div><div class="simread" id="mrd"></div><div class="simview" id="mvw"></div>`;
    const cv = H.canvas(root.querySelector('#mvw'), W => W < 560 ? 1.75 : .56, 380, 720), ctx = cv.ctx, $ = s => root.querySelector(s), gl = H.bindRange(root, 'ml', '/10');
    const lv = { ALT: 1, AST: 1, ALP: 1, GGT: 1 }, out = []; let t = 0;
    const COL = { ALT: P.o, AST: P.r, ALP: P.blue, GGT: P.purple };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const s = $('#ms').value, k = gl() / 10, nar = W < 560;
      const tg = { ALT: 1, AST: 1, ALP: 1, GGT: 1 };
      if (s === 'tham') { tg.ALT = 1 + 4 * k; tg.AST = 1 + 2 * k; tg.GGT = 1 + .8 * k; }
      if (s === 'vo') { tg.ALT = 1 + 12 * k; tg.AST = 1 + 20 * k; tg.ALP = 1 + .6 * k; tg.GGT = 1 + 3 * k; }
      if (s === 'mat') { tg.ALP = 1 + 4 * k; tg.GGT = 1 + 6 * k; tg.ALT = 1 + 1.5 * k; tg.AST = 1 + 1.2 * k; }
      Object.keys(lv).forEach(n => { const sp = n === 'GGT' && s === 'mat' ? .25 : n === 'AST' && s !== 'vo' ? .5 : .7; lv[n] += (tg[n] - lv[n]) * dt * sp; });
      // tế bào đa giác
      const cx = nar ? W / 2 - 14 : W * .3, cy = nar ? 160 : Hh * .46, R = nar ? Math.min(W * .34, 130) : Math.min(Hh * .36, W * .22);
      const poly = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * 6.283 + .2; return [cx + Math.cos(a) * R * (1 + .06 * Math.sin(i * 3)), cy + Math.sin(a) * R * (1 + .06 * Math.cos(i * 2))]; });
      const broken = s === 'vo' ? k : 0;
      ctx.fillStyle = P.panel; ctx.beginPath(); poly.forEach((p, i) => i ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 3; ctx.setLineDash(s === 'tham' ? [10, 6] : broken > .3 ? [6, 12] : []); ctx.strokeStyle = P.ink; ctx.stroke(); ctx.setLineDash([]);
      // mặt máu (phải) và mặt mật (trái trên)
      ctx.fillStyle = P.r2; ctx.fillRect(cx + R + 8, cy - R, 26, R * 2); H.text(ctx, 'xoang máu', cx + R + 34, cy - R - 8, P.r, 11, 700, 'right');
      ctx.strokeStyle = P.purple; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(poly[5][0], poly[5][1]); ctx.lineTo(poly[6][0], poly[6][1]); ctx.stroke();
      H.text(ctx, 'vi quản mật (GGT)', poly[5][0] - 4, poly[5][1] - 10, P.purple, 11, 700, 'center');
      for (let i = 0; i < 7; i++) { const p = poly[i], q = poly[i + 1], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2; if (i === 5) continue; ctx.fillStyle = P.blue; ctx.beginPath(); ctx.arc(mx, my, 4, 0, 7); ctx.fill(); }
      H.text(ctx, 'ALP ở màng', poly[2][0], poly[2][1] + 18, P.blue, 11, 700, 'center');
      // nhân
      ctx.fillStyle = P.chip; ctx.beginPath(); ctx.arc(cx, cy, R * .22, 0, 7); ctx.fill(); H.text(ctx, 'nhân', cx, cy + 4, P.mute, 11, 600, 'center');
      // ti thể
      const mitos = [[-.5, -.35], [.45, .4], [-.4, .5], [.5, -.3]];
      mitos.forEach(([a, b], i) => { const x = cx + a * R, y = cy + b * R; ctx.save(); ctx.translate(x, y); ctx.rotate(i); ctx.fillStyle = broken > .5 ? P.r2 : P.o2; ctx.strokeStyle = P.r; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, 0, R * .17, R * .09, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = P.r; for (let d = -1; d <= 1; d++) { ctx.beginPath(); ctx.arc(d * R * .07, 0, 2.5, 0, 7); ctx.fill(); } ctx.restore(); });
      H.text(ctx, 'ti thể (AST)', cx + .45 * R, cy + .4 * R + R * .18, P.r, 11, 700, 'center');
      for (let i = 0; i < 16; i++) { const a = i * 2.4 + t * .2, rr = R * (.35 + .25 * ((i * 37) % 10) / 10); ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 2.6, 0, 7); ctx.fill(); }
      H.text(ctx, 'bào tương (ALT)', cx - R * .1, cy - R * .62, P.o, 11, 700, 'center');
      // men tràn ra máu
      const rate = { ALT: (lv.ALT - 1), AST: (lv.AST - 1), ALP: (lv.ALP - 1), GGT: (lv.GGT - 1) };
      Object.entries(rate).forEach(([n, r]) => { if (Math.random() < dt * r * .8) out.push({ n, x: cx + (n === 'GGT' ? -R * .5 : R * .6), y: cy + (Math.random() - .5) * R, l: 0 }); });
      for (let i = out.length - 1; i >= 0; i--) { const o = out[i]; o.l += dt; o.x += dt * 40; o.y += Math.sin(o.l * 4) * .5; if (o.x > cx + R + 30 || o.l > 3) { out.splice(i, 1); continue; } ctx.fillStyle = COL[o.n]; ctx.beginPath(); ctx.arc(o.x, o.y, 3.5, 0, 7); ctx.fill(); }
      // cột chỉ số
      const bx = nar ? 30 : W * .62, by = nar ? cy + R + 70 : 50, bw = nar ? W - 60 : W * .34, bh = nar ? Hh - by - 60 : Hh - 120;
      H.text(ctx, 'Chỉ số trong máu (lần giới hạn trên)', bx, by - 14, P.ink, 12, 700);
      const names = ['ALT', 'AST', 'ALP', 'GGT'], mx = 25, cw = bw / 4;
      names.forEach((n, i) => { const v = lv[n], h = bh * Math.log(1 + v) / Math.log(1 + mx); ctx.fillStyle = COL[n]; H.rrect(ctx, bx + i * cw + cw * .2, by + bh - h, cw * .6, h, 6); ctx.fill(); H.text(ctx, n, bx + i * cw + cw / 2, by + bh + 16, P.ink, 12, 800, 'center'); H.text(ctx, '×' + H.fmt(v), bx + i * cw + cw / 2, by + bh - h - 6, P.ink, 11, 700, 'center'); });
      const y1 = by + bh - bh * Math.log(2) / Math.log(1 + mx); ctx.strokeStyle = P.g; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(bx, y1); ctx.lineTo(bx + bw, y1); ctx.stroke(); ctx.setLineDash([]); H.text(ctx, 'giới hạn trên', nar ? bx + bw : bx - 4, nar ? y1 - 4 : y1 + 4, P.g, 10, 600, 'right');
      const ratio = lv.AST / lv.ALT;
      const msg = s === 'bt' ? 'Màng kín, men nằm yên trong tế bào: các chỉ số trong giới hạn.' : s === 'tham' ? 'Màng “rỉ”: ALT ở bào tương ra máu trước và nhiều hơn AST, tỉ số AST/ALT dưới 1. Hay gặp ở gan nhiễm mỡ, viêm nhẹ.' : s === 'vo' ? (ratio > 1 ? 'Tế bào vỡ, ti thể tổn thương: AST trong ti thể tràn ra, vượt ALT. Tỉ số AST/ALT trên 2 thường gợi ý rượu.' : 'Tế bào bắt đầu vỡ: ALT lên trước, AST đang đuổi theo khi ti thể tổn thương.') : 'Ứ mật: ALP ở màng tăng nhanh; GGT ở phía vi quản mật lên chậm hơn nhưng cao dần. ALT, AST chỉ tăng nhẹ.';
      $('#mrd').innerHTML = `<span>AST/ALT = <b>${H.fmt(ratio)}</b></span> ${msg}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'b12', dim: '2D', cat: 'Vi chất', title: 'B12 đi qua bốn khâu: một khâu nghẽn là cả chuỗi thiếu',
  sub: 'B12 trong máu là tích của bốn hàm: f1 lượng ăn vào, f2 “vệ sĩ” của dạ dày (yếu tố nội), f3 “cửa khẩu” ruột, f4 vận chuyển và chuyển hoá. Bật tắt từng yếu tố, rồi xem chỉ số B12 trôi dần trên trục số qua nhiều năm, vì kho dự trữ ở gan cạn chậm.',
  y: ['Bác sĩ mô tả hấp thu B12 như hàm hợp bốn khâu: f1 B12 trong thịt cá, f2 “vệ sĩ” từ dạ dày dẫn B12 vào ruột, f3 “cửa khẩu” ruột (hệ vi khuẩn đường ruột), f4 vận chuyển và chuyển hoá bên trong (0110).', 'Trục số B12 (0112): dưới 200 bác sĩ ví là “mất điện trong ti thể” (thiếu máu hồng cầu to); 200–500 là “chập mạch ở tế bào chất” (tê bì tay chân); khoảng tham chiếu Việt Nam 200–900, Nhật Bản chọn khoảng 500–1.300 để chặn sớm. Đây là mô hình ẩn dụ của bác sĩ.', 'Y văn: thường coi B12 trên khoảng 300 pg/mL là đủ, 200–300 là vùng xám nên làm thêm MMA hoặc homocystein; mức mục tiêu 500 chưa chứng minh thêm lợi ích. Kho B12 đủ dùng vài năm (thường 3–5 năm). Thuốc giảm axit dạ dày dài ngày, metformin, viêm teo dạ dày, ăn chay trường là các nguy cơ đã biết. Uống liều cao (khoảng 1.000 µg) có khoảng 1% thấm qua ruột không cần yếu tố nội.', 'Đừng tự ngưng thuốc đang dùng; hỏi bác sĩ về xét nghiệm B12 định kỳ nếu thuộc nhóm nguy cơ.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${SEL('bf1', 'f1 – B12 trong bữa ăn', [['du', 'Ăn thịt, cá, trứng đều'], ['it', 'Ít đồ động vật'], ['chay', 'Ăn chay trường']], 'du')}${H.toggle('bppi', 'f2: thuốc giảm axit dạ dày dài ngày', false)}${H.toggle('bteo', 'f2: viêm teo dạ dày, tuổi cao', false)}${H.toggle('bmet', 'f3: metformin dài ngày', false)}${H.toggle('bvk', 'f3: rối loạn vi khuẩn đường ruột', false)}${H.toggle('bhd', 'Uống viên B12 liều cao mỗi ngày', false)}<div class="sctl"><button class="btn ghost sm" id="brs" type="button">Bắt đầu lại từ năm 0</button></div></div><div class="simread" id="brd"></div><div class="simview" id="bvw"></div>`;
    const cv = H.canvas(root.querySelector('#bvw'), W => W < 560 ? 1.45 : .56, 420, 600), ctx = cv.ctx, $ = s => root.querySelector(s);
    let lvl = 450, yr = 0, hist = [[0, 450]];
    $('#brs').onclick = () => { lvl = 450; yr = 0; hist = [[0, 450]]; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const nar = W < 560;
      const f1 = { du: 1, it: .55, chay: .15 }[$('#bf1').value], f2 = ($('#bppi').checked ? .6 : 1) * ($('#bteo').checked ? .3 : 1), f3 = ($('#bmet').checked ? .75 : 1) * ($('#bvk').checked ? .8 : 1), f4 = 1, hd = $('#bhd').checked;
      const target = 480 * f1 * f2 * f3 * f4 + (hd ? 520 : 0);
      if (yr < 8) { yr += dt * .5; lvl += (target - lvl) * dt * .5 * .35; hist.push([yr, lvl]); }
      // chuỗi bốn khâu
      const stg = [['f1', 'Ăn vào', f1], ['f2', 'Vệ sĩ dạ dày', f2], ['f3', 'Cửa khẩu ruột', f3], ['f4', 'Vận chuyển', f4]];
      const sw = (W - 40) / 4;
      let flow = 1;
      stg.forEach(([k, n, v], i) => { const x = 20 + i * sw, y = 22; flow *= v; ctx.fillStyle = v < .5 ? P.r2 : v < .9 ? P.o2 : P.g2; H.rrect(ctx, x + 4, y, sw - 16, 54, 12); ctx.fill(); H.text(ctx, nar ? k : k + ' · ' + n, x + sw / 2 - 6, y + 20, P.ink, 12, 700, 'center'); H.text(ctx, Math.round(v * 100) + '%', x + sw / 2 - 6, y + 42, v < .5 ? P.r : v < .9 ? P.o : P.g, 14, 800, 'center'); if (i < 3) H.arrow(ctx, x + sw - 12, y + 27, x + sw + 4, y + 27, P.mute, 2); });
      H.text(ctx, `Còn lại sau bốn khâu: ${Math.round(flow * 100)}%${hd ? (nar ? ' + liều cao' : ' + đường thấm thụ động của liều cao') : ''}`, 20, 96, P.ink, 12, 700);
      // trục số
      const ax0 = 30, ax1 = W - 30, ay = 136, X = v => ax0 + H.clamp(v, 0, 1400) / 1400 * (ax1 - ax0);
      [[0, 200, P.r2, 'thiếu rõ'], [200, 500, P.o2, 'mô hình bác sĩ: tế bào chất'], [500, 1400, P.g2, '']].forEach(([a, b, c, s]) => { ctx.fillStyle = c; ctx.fillRect(X(a), ay, X(b) - X(a), 16); if (s && !nar) H.text(ctx, s, (X(a) + X(b)) / 2, ay + 12, P.ink, 10, 600, 'center'); });
      ctx.strokeStyle = P.mute; ctx.setLineDash([3, 3]); ctx.strokeRect(X(200), ay - 1, X(300) - X(200), 18); ctx.setLineDash([]);
      (nar ? [0, 200, 500, 900, 1300] : [0, 200, 300, 500, 900, 1300]).forEach(v => H.text(ctx, v.toLocaleString('vi-VN'), X(v), ay + 30, P.mute, 10, 600, 'center'));
      const br = (a, b, yy, s, c) => { ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X(a), yy + 5); ctx.lineTo(X(a), yy); ctx.lineTo(X(b), yy); ctx.lineTo(X(b), yy + 5); ctx.stroke(); H.text(ctx, s, X(a) + 4, yy - 4, c, 10, 700); };
      br(200, 900, ay + 44, 'Việt Nam 200–900', P.blue); br(500, 1300, ay + 66, 'Nhật Bản 500–1.300', P.purple);
      ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(X(lvl), ay - 2); ctx.lineTo(X(lvl) - 7, ay - 14); ctx.lineTo(X(lvl) + 7, ay - 14); ctx.fill();
      H.text(ctx, Math.round(lvl) + ' pg/mL', X(lvl), ay - 18, P.ink, 12, 800, 'center');
      // đồ thị theo năm
      const cy0 = ay + 96, ch = Hh - cy0 - 30;
      H.chart(ctx, 44, cy0, W - 64, ch, { pal: P, x0: 0, x1: 8, y0: 0, y1: 1100, yt: [200, 500, 900], xt: [[0, 'năm 0'], [2, '2'], [4, '4'], [6, '6'], [8, '8 năm']], ylab: 'B12 trong máu theo thời gian', lines: [{ d: hist, c: P.blue, w: 2.5 }], bands: [{ lo: 0, hi: 200, c: P.r2 }, { lo: 200, hi: 300, c: P.o2 }] });
      const z = lvl < 200 ? 'dưới 200: thiếu rõ, nguy cơ thiếu máu hồng cầu to và tổn thương thần kinh' : lvl < 300 ? '200–300: vùng xám, nên làm thêm MMA hoặc homocystein' : lvl < 500 ? '300–500: y văn coi là đủ; theo mô hình của bác sĩ vẫn nên để ý' : 'trên 500: dồi dào';
      const tip = f2 < .5 ? 'Khâu “vệ sĩ dạ dày” nghẽn nặng: ăn thêm thịt cá không bù được, phải đi đường khác (liều cao hoặc tiêm theo chỉ định).' : f1 < .5 ? 'Thiếu ngay từ khâu ăn vào: người ăn chay trường cần nguồn B12 bổ sung.' : hd ? 'Liều cao đi đường thấm thụ động, không cần “vệ sĩ”.' : 'Kho dự trữ ở gan cạn chậm nên thiếu B12 thường lộ ra sau vài năm.';
      $('#brd').innerHTML = `<span>Năm ${H.fmt(Math.min(8, yr))}: <b>${Math.round(lvl)} pg/mL</b></span> ${z}. ${tip}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'mgnt', dim: '2D', cat: 'Vi chất', title: 'Đọc nhãn magie: 470 mg trên nhãn, thực uống được bao nhiêu magie',
  sub: 'Chọn dạng muối magie và con số in trên nhãn. Thanh màu tách phân tử thành phần magie và phần “xe chở” (gốc hữu cơ, nước kết tinh). Phép tam suất của bác sĩ tính ra magie nguyên tố mỗi viên và mỗi ngày, so với nhu cầu và mức trần.',
  y: ['Bác sĩ tính trên bảng: magie lactat dihydrat có khối lượng phân tử khoảng 238,5, trong đó magie chỉ 24; viên 470 mg chỉ có khoảng 47 mg magie, vì vậy hướng dẫn ghi uống 6–8 viên (0043).', 'Đọc nhãn (0122): xem kích thước khẩu phần trước (2, 3 hay 4 viên); có hai con số thì con số nhỏ là magie nguyên tố, con số lớn là cả hợp chất. Ví dụ “magnesium 144 mg (từ magnesium L-threonate 2.000 mg)” trong 3 viên thì mỗi viên chỉ khoảng 48 mg.', 'Y văn: nhu cầu magie người lớn khoảng 310–420 mg/ngày tính cả thức ăn; mức trần magie từ viên bổ sung ở người lớn 350 mg/ngày (dễ tiêu chảy khi vượt). Người bệnh thận phải hỏi bác sĩ trước khi bổ sung magie.', 'Phần trăm nguyên tố tính từ công thức hoá học chuẩn; nhãn từng hãng có thể khác chút do độ ngậm nước.'],
  build(root, P) {
    const S = [['lac', 'Magie lactat dihydrat', 238.5, 1, 'Mg(C₃H₅O₃)₂·2H₂O'], ['oxi', 'Magie oxit', 40.3, 1, 'MgO'], ['cit', 'Magie citrat', 451.1, 3, 'Mg₃(C₆H₅O₇)₂'], ['gly', 'Magie bisglycinat', 172.4, 1, 'Mg(C₂H₄NO₂)₂'], ['thr', 'Magie L-threonat', 294.5, 1, 'Mg(C₄H₇O₅)₂'], ['mal', 'Magie malat', 156.4, 1, 'MgC₄H₄O₅'], ['clo', 'Magie clorid hexahydrat', 203.3, 1, 'MgCl₂·6H₂O'], ['sul', 'Magie sulfat heptahydrat', 246.5, 1, 'MgSO₄·7H₂O']];
    root.innerHTML = `<div class="simctl">${SEL('gs', 'Dạng muối trên nhãn', S.map(s => [s[0], s[1]]), 'lac')}${H.range('gm', 'Con số in trên nhãn (cho 1 viên)', 50, 2000, 10, 470, 'mg')}${SEL('gk', 'Con số đó là', [['hc', 'Khối lượng cả hợp chất'], ['nt', 'Magie nguyên tố']], 'hc')}${H.range('gv', 'Số viên bạn uống mỗi ngày', 1, 10, 1, 2, 'viên')}</div><div class="simread" id="grd"></div><div class="simview" id="gvw"></div>`;
    const cv = H.canvas(root.querySelector('#gvw'), W => W < 560 ? 1.15 : .36, 360, 500), ctx = cv.ctx, $ = s => root.querySelector(s);
    const gm = H.bindRange(root, 'gm', 'mg'), gv = H.bindRange(root, 'gv', 'viên');
    let shown = 0;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); const nar = W < 560;
      const s = S.find(x => x[0] === $('#gs').value), mgM = 24.305 * s[3], frac = mgM / s[2], m = gm(), nt = $('#gk').value === 'nt';
      const per = nt ? m : m * frac, day = per * gv(); shown += (day - shown) * dt * 4;
      // thanh phân tử
      H.text(ctx, nar ? s[4] : `${s[1]} – ${s[4]}`, 20, 26, P.ink, 14, 700);
      H.text(ctx, nar ? `Phân tử ≈ ${H.fmt(s[2])} → ${H.fmt(frac * 100)}% là magie` : `Khối lượng phân tử ≈ ${H.fmt(s[2])}; magie ${s[3] > 1 ? s[3] + ' × 24,3 = ' + H.fmt(mgM) : '24,3'} → ${H.fmt(frac * 100)}% là magie`, 20, 46, P.mute, 12, 600);
      const bx = 20, bw = W - 40, by = 60;
      ctx.fillStyle = P.chip; H.rrect(ctx, bx, by, bw, 34, 10); ctx.fill(); ctx.fillStyle = P.g; H.rrect(ctx, bx, by, Math.max(10, bw * frac), 34, 10); ctx.fill();
      H.text(ctx, 'Mg', bx + Math.max(10, bw * frac) / 2, by + 22, '#fff', 13, 800, 'center'); H.text(ctx, nar ? '“xe chở”' : 'phần “xe chở”: gốc axit, nước kết tinh', bx + bw * frac + (bw * (1 - frac)) / 2, by + 22, P.mute, 12, 600, 'center');
      // phép tam suất
      const fy = by + 70;
      if (!nt) {
        H.text(ctx, 'Tam suất như trên bảng:', 20, fy, P.ink, 12, 700);
        H.text(ctx, `${H.fmt(s[2])} (phân tử)  ↔  ${m.toLocaleString('vi-VN')} mg (viên)`, 30, fy + 22, P.ink, 13, 600);
        H.text(ctx, `${H.fmt(mgM)} (magie)  ↔  x`, 30, fy + 42, P.ink, 13, 600);
        H.text(ctx, nar ? `x ≈ ${Math.round(per)} mg magie mỗi viên` : `x = ${H.fmt(mgM)} × ${m.toLocaleString('vi-VN')} ÷ ${H.fmt(s[2])} ≈ ${Math.round(per)} mg magie mỗi viên`, 30, fy + 66, P.g, 14, 800);
      } else {
        H.text(ctx, 'Nhãn ghi sẵn magie nguyên tố: dùng luôn con số này.', 20, fy, P.ink, 12, 700);
        H.text(ctx, `Hợp chất tương ứng ≈ ${Math.round(m / frac).toLocaleString('vi-VN')} mg${nar ? '' : ' ' + s[1].toLowerCase()} – con số lớn.`, 30, fy + 24, P.mute, 12, 600);
        H.text(ctx, `${Math.round(per)} mg magie mỗi viên`, 30, fy + 54, P.g, 14, 800);
      }
      // viên thuốc
      const py = fy + 92, n = gv(), pw = Math.min(46, (W - 40) / 10 - 6);
      for (let i = 0; i < n; i++) { const x = 20 + i * (pw + 6); ctx.save(); H.rrect(ctx, x, py, pw, 22, 11); ctx.fillStyle = P.chip; ctx.fill(); ctx.clip(); ctx.fillStyle = P.g; ctx.fillRect(x, py, pw * (nt ? 1 : frac), 22); ctx.restore(); }
      H.text(ctx, 'phần xanh trong mỗi viên là magie', 20, py + 40, P.mute, 11, 600);
      // thước mỗi ngày
      const ry = py + 84, rx0 = 20, rx1 = W - 20, mx = 800, X = v => rx0 + H.clamp(v, 0, mx) / mx * (rx1 - rx0);
      H.text(ctx, `Magie từ viên mỗi ngày: ${Math.round(shown)} mg`, rx0, ry - 10, P.ink, 12, 700);
      ctx.fillStyle = P.line; ctx.fillRect(rx0, ry, rx1 - rx0, 14); ctx.fillStyle = shown > 350 ? P.r : P.g; ctx.fillRect(rx0, ry, X(shown) - rx0, 14);
      ctx.fillStyle = P.r; ctx.fillRect(X(350), ry - 6, 2, 26); H.text(ctx, 'trần 350 (viên bổ sung)', X(350), ry + 34, P.r, 11, 700, 'center');
      ctx.fillStyle = P.blue2; ctx.fillRect(X(310), ry + 16, X(420) - X(310), 6); H.text(ctx, nar ? 'nhu cầu (cả ăn)' : 'nhu cầu 310–420 (tính cả thức ăn)', X(365), ry + 50, P.blue, 11, 600, 'center');
      const tip = day > 350 ? 'Vượt mức trần từ viên bổ sung: dễ tiêu chảy; chỉ dùng mức này khi bác sĩ chỉ định và theo dõi thận.' : day < 100 ? 'Rất ít magie thực sự: đây là lý do nhãn magie lactat hay hướng dẫn uống nhiều viên.' : 'Nhớ cộng phần magie từ rau xanh, hạt, đậu trong bữa ăn.';
      $('#grd').innerHTML = `<span>Mỗi viên: <b>${Math.round(per)} mg</b> magie</span> <span>Mỗi ngày: <b>${Math.round(day)} mg</b></span> ${tip}`;
    });
    return stop;
  }
});

SIMS.push({
  id: 'khungan', dim: '2D', cat: 'Ăn uống', title: 'Đồng hồ 24 giờ: khung ăn, giờ dùng đường và giờ đốt mỡ',
  sub: 'Kéo giờ bữa đầu và bữa cuối. Mặt đồng hồ chia ba cung: khung ăn (cam), thời gian cơ thể còn dùng đường máu và glycogen (vàng), phần còn lại là lúc chuyển sang dùng mỡ, tuỵ được nghỉ (xanh). Kim chạy để thấy một ngày trôi qua.',
  y: ['Bác sĩ vẽ đồng hồ 24 giờ: khung ăn nên khoảng 6–8 giờ, nhẹ nhàng hơn 8–10 giờ. Ví dụ ăn từ 12 giờ trưa đến 6 giờ tối thì có 18 giờ trống; khoảng 8–10 giờ đầu dùng hết bữa cuối và glycogen, còn 8–10 giờ để tiêu mỡ (0092).', 'Y văn: glycogen gan đủ dùng khoảng 12–24 giờ; cơ thể chuyển sang dùng mỡ rõ sau khoảng 12 giờ nhịn trở lên. Mô phỏng vẽ cả hai mốc: theo sóng (nét đứt) và theo y văn (cung vàng).', 'Thử nghiệm ngẫu nhiên cho thấy nhịn ăn gián đoạn giảm cân tương đương hạn chế calo thông thường; lợi ích riêng về trí nhớ chưa rõ. Không phù hợp với người gầy, thai phụ, trẻ em, người có rối loạn ăn uống.', 'Trong giờ trống chỉ uống nước lọc, trà, cà phê không đường. Người dùng thuốc tiểu đường, insulin phải hỏi bác sĩ trước vì dễ hạ đường huyết.'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('ka', 'Bữa đầu tiên', 5, 14, .5, 12, 'giờ')}${H.range('kb', 'Bữa cuối cùng', 13, 23, .5, 18, 'giờ')}${H.toggle('kd', 'Đang dùng thuốc tiểu đường hoặc insulin', false)}</div><div class="simread" id="krd"></div><div class="simview" id="kvw"></div>`;
    const cv = H.canvas(root.querySelector('#kvw'), W => W < 560 ? 1.55 : .5, 340, 680), ctx = cv.ctx, $ = s => root.querySelector(s);
    const fmtH = v => `${Math.floor(v)}:${v % 1 ? '30' : '00'}`;
    const ga = H.bindRange(root, 'ka', '', null, fmtH), gb = H.bindRange(root, 'kb', '', null, fmtH);
    let now = 8;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); now = (now + dt * 1.2) % 24; const nar = W < 560;
      let a = ga(), b = gb(); if (b <= a) b = a + .5;
      const eat = b - a, gap = 24 - eat, glyY = Math.min(12, gap), glyS = Math.min(9, gap), fat = Math.max(0, gap - 12), fatS = Math.max(0, gap - 9);
      const cx = nar ? W / 2 : W * .3, cy = nar ? Math.min(W * .4, 170) + 24 : Hh / 2, R = nar ? Math.min(W * .38, 150) : Math.min(Hh * .4, W * .24);
      const ang = h => (h / 24) * 6.2832 - Math.PI / 2;
      const arc = (h0, h1, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(cx, cy, R, ang(h0), ang(h1)); ctx.stroke(); };
      ctx.fillStyle = P.panel; ctx.beginPath(); ctx.arc(cx, cy, R + 18, 0, 7); ctx.fill();
      arc(a, b, P.o, 22); arc(b, b + glyY, P.yel, 22); if (fat > 0) arc(b + glyY, a + 24, P.g, 22);
      // mốc theo sóng (8–10 giờ sau bữa cuối)
      [8, 10].forEach(d => { if (d >= gap) return; const an = ang(b + d); ctx.strokeStyle = P.ink; ctx.setLineDash([3, 3]); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * (R - 16), cy + Math.sin(an) * (R - 16)); ctx.lineTo(cx + Math.cos(an) * (R + 16), cy + Math.sin(an) * (R + 16)); ctx.stroke(); ctx.setLineDash([]); });
      for (let h = 0; h < 24; h++) { const an = ang(h), r1 = R - 30, r2 = R - (h % 6 ? 36 : 42); ctx.strokeStyle = P.mute; ctx.lineWidth = h % 6 ? 1 : 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2); ctx.stroke(); if (h % 3 === 0) H.text(ctx, String(h), cx + Math.cos(an) * (R - 56), cy + Math.sin(an) * (R - 56) + 4, P.ink, 12, 700, 'center'); }
      const an = ang(now); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(an) * (R - 20), cy + Math.sin(an) * (R - 20)); ctx.stroke(); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
      const rel = ((now - a) % 24 + 24) % 24, phase = rel < eat ? ['Đang trong khung ăn', P.o] : rel < eat + glyY ? ['Đang dùng đường máu, glycogen', P.yel] : ['Đang dùng mỡ, tuỵ nghỉ tiết insulin', P.g];
      const lx0 = nar ? 20 : W * .6, ly0 = nar ? cy + R + 26 : Hh * .2 - 30; H.text(ctx, `${fmtH(Math.floor(now * 2) / 2)} – ${phase[0]}`, lx0, ly0, phase[1], 14, 800);
      // chú giải
      const lx = nar ? 20 : W * .6, ly = nar ? cy + R + 50 : Hh * .2;
      const sm = nar ? 11 : 12;
      [[P.o, `Khung ăn: ${H.fmt(eat)} giờ`], [P.yel, `Dùng đường, glycogen: ${H.fmt(glyY)} giờ (y văn: khoảng 12 giờ)`], [P.g, nar ? `Dùng mỡ: ${H.fmt(fat)} giờ (y văn) · ${H.fmt(fatS)} giờ (trên sóng)` : `Dùng mỡ: ${H.fmt(fat)} giờ theo y văn, ${H.fmt(fatS)} giờ theo cách tính trên sóng`]].forEach(([c, s], i) => { ctx.fillStyle = c; H.rrect(ctx, lx, ly + i * 30, 18, 14, 4); ctx.fill(); H.text(ctx, s, lx + 26, ly + i * 30 + 12, P.ink, sm, 600); });
      H.text(ctx, nar ? 'Vạch đứt: 8 và 10 giờ sau bữa cuối (bác sĩ)' : 'Vạch đứt: 8 và 10 giờ sau bữa cuối (mốc bác sĩ nêu)', lx, ly + 100, P.mute, 11, 600);
      const lv = eat <= 8 ? 'khung 6–8 giờ như bác sĩ gợi ý' : eat <= 10 ? 'khung nhẹ nhàng 8–10 giờ' : eat <= 12 ? 'ăn rải 10–12 giờ: thời gian dùng mỡ ngắn' : 'khung ăn dài: gần như không có giờ dùng mỡ';
      $('#krd').innerHTML = ($('#kd').checked ? '<span style="color:var(--r)"><b>Đang dùng thuốc tiểu đường: hỏi bác sĩ trước khi nhịn, dễ hạ đường huyết.</b></span> ' : '') + `<span>Trống <b>${H.fmt(gap)} giờ</b></span> ${lv}.`;
    });
    return stop;
  }
});

const CODES = {"capdo": ["0140-MH08", "0140-CD02"], "goctudo": ["0140-MH01", "0140-MH02", "0140-MH05", "0140-MH07"], "pellagra": ["0114-TO04", "0114-CD02"], "trung": ["0025-TD05", "0042-LH01", "0042-MH01"], "nuoc": ["0009-MH01", "0006-MH01"], "hap": ["0103-MH02", "0103-MH01", "0103-MH03", "0026-MH01"], "domo": ["0068-MH02", "0068-MH01", "0061-MH01"], "lactose": ["0038-MH01"], "tho": ["0117-MH01", "0117-MH02", "0117-MH03", "0108-MH01"], "bacua": ["0134-MH01", "0105-MH01", "0141-MH04"], "than": ["0006-MH01", "0006-MH02", "0009-MH01", "0076-MH02", "0101-MH02"], "vitd": ["0075-MH01", "0075-MH02", "0078-MH01", "0079-MH02", "0090-MH01", "0093-MH02", "0094-MH03"], "canxi": ["0002-MH01", "0045-MH01", "0059-MH01", "0079-MH02", "0112-MH02"], "insulin": ["0032-MH01", "0032-MH02", "0060-MH01", "0092-MH01", "0095-MH02", "0134-MH02"], "tithe": ["0019-MH01", "0061-MH01", "0065-MH04", "0067-MH01", "0068-MH01", "0087-MH01", "0114-MH02", "0115-MH02", "0118-MH02", "0137-MH01", "0137-MH02", "0137-MH03", "0138-MH01", "0138-MH02", "0139-MH02", "0139-MH03", "0140-MH03", "0140-MH06", "0140-MH09"], "tim": ["0026-MH01", "0026-MH02", "0054-MH02", "0077-MH02", "0077-MH04", "0103-MH01", "0103-MH02", "0141-MH01", "0141-MH02"], "mg": ["0045-MH01", "0079-MH01", "0079-MH02", "0084-MH01", "0141-MH04", "0141-MH02"], "lipo": ["0031-MH02", "0064-MH01", "0096-MH02", "0096-MH03", "0127-MH01"], "sot": ["0012-MH01", "0012-MH02", "0083-MH01"], "sat": ["0105-MH01", "0105-MH02", "0134-MH01", "0072-MH02"], "lectin": ["0116-MH01", "0116-MH02", "0116-MH03", "0081-MH02"], "uric": ["0037-MH01", "0048-MH01", "0048-MH02", "0049-MH01"], "gl": ["0032-MH01", "0032-MH02", "0060-MH01", "0095-MH01"], "diadem": ["0033-MH01", "0033-MH02", "0033-MH03", "0133-MH02"], "goi": ["0016-MH01", "0016-MH02", "0124-MH01", "0124-MH02", "0126-MH01", "0126-MH02"], "nhiptim": ["0041-MH01", "0041-MH02", "0041-MH03", "0041-MH04", "0049-MH02"], "cortisol": ["0108-MH01", "0108-MH02", "0117-MH01", "0120-MH01"], "thamchieu": ["0093-MH03", "0072-MH03", "0121-MH01", "0093-MH01"], "phu": ["0076-MH01", "0076-MH02", "0009-MH01"], "daday": ["0086-MH01", "0088-MH01", "0089-MH01", "0063-MH01"]};
const CAT0 = {"than": "Thận, nước", "vitd": "Vi chất", "canxi": "Vi chất", "insulin": "Đường huyết, chuyển hoá", "tithe": "Năng lượng tế bào", "tim": "Tim mạch", "mg": "Vi chất", "lipo": "Mỡ máu"};
Object.assign(CODES, {"haisatthu": ["0143-MH06", "0143-MH03", "0143-MH05"], "omega": ["0143-MH06", "0070-MH01", "0071-MH01"], "goctudo": ["0140-MH01", "0140-MH02", "0140-MH05", "0140-MH07", "0143-MH04", "0143-MH05"]});
Object.assign(CODES, {"thalas": ["0131-MH01"], "soi": ["0035-MH01", "0035-MH02", "0125-MH01"], "mengan": ["0073-MH01", "0074-MH01"], "b12": ["0110-MH03", "0112-MH01"], "mgnt": ["0043-MH01", "0122-MH01"], "khungan": ["0092-MH02"]});
/* nhịp riêng (rà 07/12/2026: những mô phỏng chạy nhanh khó quan sát được làm chậm lại) */
const PACE = {"nuoc": 0.3, "mg": 0.45, "insulin": 0.5, "tithe": 0.5, "tim": 0.5, "uric": 0.55, "canxi": 0.55, "than": 0.6, "tieungoi": 0.6, "thalas": 0.6, "daday": 0.6, "domo": 0.6, "hap": 0.6, "tho": 0.6, "nhiptim": 0.6, "goctudo": 0.6, "haisatthu": 0.7, "omega": 0.7, "lactose": 0.7, "bacua": 0.7, "mengan": 0.7, "trung": 0.7, "capdo": 0.7, "cortisol": 0.7, "phu": 0.7, "b12": 0.7, "sot": 0.8, "soi": 0.8, "khungan": 0.8, "lipo": 0.8, "sat": 0.8, "vitd": 0.8, "goi": 0.8, "diadem": 0.8, "mgnt": 0.8};
window.HK_SIMPACE = PACE;
SIMS.forEach(s => { s.codes = CODES[s.id] || []; s.cat = s.cat || CAT0[s.id] || 'Khác'; s.pace = s.pace || PACE[s.id] || .8; });
})();
