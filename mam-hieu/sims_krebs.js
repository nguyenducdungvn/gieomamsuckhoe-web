/* ================= Bản 14 (07/12/2026): chu trình Krebs và nguyên lý giảm béo (số 0064, 0065, 0067, 0068) =================
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng).
   Ba mô phỏng: krebs (xa lộ tám bước, ba trạm thu phí, bập bênh đường – mỡ), dotmo (hành trình một phân tử mỡ),
   giamcan (bàn cân và thực chất qua 16 tuần). Số liệu là mô hình minh hoạ, không dùng để tính khẩu phần. */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;
const vn = (x, d) => (+x).toLocaleString('vi-VN', { maximumFractionDigits: d == null ? 1 : d, minimumFractionDigits: 0 });
const chips = (id, label, items, val) => `<div class="sctl"><span class="slab">${label}</span><div class="chips simchips" id="${id}">${items.map(([k, n]) => `<button type="button" class="chip ${k === val ? 'on' : ''}" data-v="${k}">${n}</button>`).join('')}</div></div>`;
const bindChips = (root, id, f) => { const box = root.querySelector('#' + id); let cur = box.querySelector('.on').dataset.v; const set = v => { cur = v; box.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x.dataset.v === v)); }; box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { set(b.dataset.v); f && f(cur); }); return { get: () => cur, set }; };
const readout = (root, id, html) => { const el = root.querySelector('#' + id); if (el && el._h !== html) { el.innerHTML = html; el._h = html; } };
const dot = (ctx, x, y, r, c) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };
const pill = (ctx, x, y, s, bg, fg, size) => { ctx.font = `700 ${size || 11}px "Be Vietnam Pro",system-ui,sans-serif`; const w = ctx.measureText(s).width + 12, h = (size || 11) + 8; ctx.fillStyle = bg; H.rrect(ctx, x - w / 2, y - h / 2, w, h, h / 2); ctx.fill(); H.text(ctx, s, x, y + (size || 11) * .36, fg, size || 11, 700, 'center'); return w; };
const cloud = (ctx, x, y, s, a, c) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x - s * .5, y, s * .55, 0, 7); ctx.arc(x + s * .5, y, s * .55, 0, 7); ctx.arc(x, y - s * .35, s * .65, 0, 7); ctx.fill(); ctx.globalAlpha = 1; };

/* ---------------------------------------------------------------------------------------------
   1. CHU TRÌNH KREBS: xa lộ vòng tròn tám bước, ba trạm thu phí
   --------------------------------------------------------------------------------------------- */
const NODES = [['Oxaloacetat', 4], ['Citrat', 6], ['Isocitrat', 6], ['α-ketoglutarat', 5], ['Succinyl-CoA', 4], ['Succinat', 4], ['Fumarat', 4], ['Malat', 4]];
/* bước k (1–8) đi từ NODES[k-1] tới NODES[k % 8] */
const STEPS = [
  { e: 'Citrat synthase', one: 1, out: [], inn: 'acetyl-CoA + H₂O', txt: 'Oxaloacetat (4 cacbon) đón gốc acetyl (2 cacbon) của acetyl-CoA thành citrat (6 cacbon), nhả CoA ra để đi đón mẩu khác. Đây là cổng vào: trạm thu phí thứ nhất, phản ứng một chiều. Không có oxaloacetat thì acetyl-CoA từ mỡ phải đứng chờ ngoài cổng (0067-LH05).', co: 'Enzyme là đạm; được hãm lại khi tế bào đã dư ATP, NADH, citrat.' },
  { e: 'Aconitase', one: 0, out: [], inn: '', txt: 'Citrat đổi chỗ một nhóm OH để thành isocitrat, đi qua chất trung gian aconitat (tách nước rồi hợp nước lại). Phản ứng hai chiều, như đoạn đường có thể đi lại (0067-LH04).', co: 'Aconitase có cụm sắt – lưu huỳnh: thiếu sắt thì khâu này yếu.' },
  { e: 'Isocitrat dehydrogenase', one: 1, out: ['CO₂', 'NADH'], inn: '', txt: 'Isocitrat bị oxy hoá, thải ra một CO₂ (ra phổi, thở ra) và một NADH, còn lại α-ketoglutarat 5 cacbon. Trạm thu phí thứ hai, cũng là trạm điều tốc quan trọng nhất: ADP nhiều (tế bào “hết tiền”) thì trạm mở nhanh, ATP và NADH dư thì trạm chậm lại (0068-LH03).', co: 'Cần vitamin B3 (NAD⁺), magie hoặc mangan.' },
  { e: 'Phức hợp α-ketoglutarat dehydrogenase', one: 1, out: ['CO₂', 'NADH'], inn: '', txt: 'Thải CO₂ thứ hai và NADH thứ hai, gắn CoA thành succinyl-CoA 4 cacbon. Trạm thu phí thứ ba. Succinyl-CoA còn là nguyên liệu đầu để làm nhân hem của hồng cầu (0115).', co: 'Phức hợp “ngốn” nhiều vi chất nhất: B1 (TPP), B2 (FAD), B3 (NAD⁺), B5 (CoA) và axit lipoic.' },
  { e: 'Succinyl-CoA synthetase', one: 0, out: ['GTP/ATP'], inn: '', txt: 'Liên kết giàu năng lượng của succinyl-CoA được đổi thẳng thành một GTP (tương đương một ATP): đồng tiền duy nhất chu trình trả ngay tại chỗ (0067-LH04).', co: 'Phản ứng hai chiều.' },
  { e: 'Succinat dehydrogenase', one: 0, out: ['FADH₂'], inn: '', txt: 'Succinat thành fumarat, tạo một FADH₂. Enzyme này nằm ngay trên màng trong ti thể và cũng là phức hợp II của chuỗi hô hấp: chỗ chu trình Krebs “bắt tay” với dây chuyền tạo ATP.', co: 'Cần vitamin B2 (FAD) và sắt.' },
  { e: 'Fumarase', one: 0, out: [], inn: 'H₂O', txt: 'Fumarat hợp thêm một phân tử nước thành malat. Hai chiều.', co: 'Chu trình cần nước ở bước 1, 2 và 7: uống đủ nước cũng là một điều kiện (0067-LH05).' },
  { e: 'Malat dehydrogenase', one: 0, out: ['NADH'], inn: '', txt: 'Malat thành oxaloacetat, tạo NADH thứ ba. Oxaloacetat quay về cổng để đón mẩu acetyl tiếp theo: vòng khép kín. Nếu oxaloacetat bị rút đi để làm đường (khi thiếu tinh bột), chu trình phải được bù từ ngoài vào.', co: 'Cần vitamin B3 (NAD⁺).' }
];
const MODES = { nghi: { lab: 'Ngồi nghỉ', dem: .45, fat: .6, lac: 0 }, dibo: { lab: 'Đi bộ nhanh 30 phút (hiếu khí)', dem: 1, fat: .7, lac: 0 }, chay: { lab: 'Chạy 100 m (kỵ khí)', dem: 1.25, fat: .12, lac: .55 } };

SIMS.push({
  id: 'krebs', dim: '2D', cat: 'Năng lượng tế bào', title: 'Chu trình Krebs: xa lộ tám bước, ba trạm thu phí và cái bập bênh đường – mỡ',
  sub: 'Đường, mỡ, đạm đều quy về acetyl-CoA rồi vào một vòng phản ứng trong ti thể. Mỗi “xe” oxaloacetat đón một mẩu acetyl ở cổng, chạy hết tám bước, nhả CO₂, NADH, FADH₂, GTP rồi quay về. Bấm vào một bước trên vòng để xem enzyme và vi chất của bước đó; đổi kiểu vận động, lượng tinh bột, vi chất để xem trạm thu phí mở nhanh hay ngáp vặt.',
  y: [
    'Chu trình Krebs (chu trình axit citric, chu trình axit tricarboxylic) diễn ra trong chất nền ti thể; Hans Krebs mô tả năm 1937, nhận giải Nobel năm 1953 cùng Fritz Lipmann (0067).',
    'Mỗi vòng (mỗi acetyl-CoA): 2 CO₂, 3 NADH, 1 FADH₂, 1 GTP hoặc ATP. Sau chuỗi hô hấp, mỗi NADH cho khoảng 2,5 ATP và mỗi FADH₂ khoảng 1,5 ATP, nên một vòng cho khoảng 10 ATP (sách hoá sinh hiện hành; con số cũ 12 ATP dùng tỉ lệ 3 và 2).',
    'Ba phản ứng một chiều (citrat synthase, isocitrat dehydrogenase, α-ketoglutarat dehydrogenase) là ba điểm điều hoà, bác sĩ ví là ba trạm thu phí trên xa lộ (0067-LH06, 0068-LH02). Tốc độ trạm do nhu cầu năng lượng quyết định: ADP, Ca²⁺ tăng khi vận động thì trạm mở; ATP, NADH dư thì trạm chậm (0068-LH03).',
    'Về số lượng, hai CO₂ mỗi vòng bằng đúng hai cacbon của gốc acetyl vừa vào; về nguyên tử cụ thể, hai CO₂ ở bước 3 và 4 đến từ phần oxaloacetat cũ, cacbon của acetyl rời đi ở các vòng sau. Mô phỏng tô đỏ để đếm cho dễ.',
    'Oxaloacetat được tái tạo mỗi vòng, nên cơ thể chỉ cần bù phần bị rút đi (để làm đường mới, làm axit amin). Nguồn bù chính là pyruvat từ đường (pyruvat carboxylase), một phần từ axit amin. Bác sĩ gọi đó là “mỡ cháy trong ngọn lửa của đường” và khuyên không cắt bỏ hoàn toàn tinh bột (0067-LH05, 0068-LH05). Sổ đính chính: oxaloacetat là axit hữu cơ 4 cacbon, không phải “đường”.',
    'Khi thiếu oxaloacetat, gan chuyển acetyl-CoA dư thành thể ceton. Não dùng thêm ceton khi đói kéo dài nên nhu cầu phá cơ để làm đường giảm dần; mức mất cơ phụ thuộc chủ yếu tổng lượng đạm và tập sức mạnh (sổ đính chính 0068).',
    'Cái bập bênh đường – mỡ là mô hình minh hoạ của bác sĩ (0068-MH01), gần với chu trình Randle trong y văn: cơ dùng nhiều đường thì đốt ít mỡ và ngược lại. Mười giây đầu khi chạy nước rút năng lượng chủ yếu từ ATP – creatin phosphat, sau đó là đường phân kỵ khí sinh axit lactic.',
    'Vi chất cho enzyme của chu trình: B1, B2, B3, B5 (coenzyme), sắt (aconitase, succinat dehydrogenase, chuỗi hô hấp), magie, mangan (0067, 0115). Thiếu vi chất làm chậm, nhưng bổ sung dư không làm chu trình chạy nhanh hơn nhu cầu.'
  ],
  codes: ['0067-MH01', '0067-LH02', '0067-LH04', '0067-LH05', '0067-LH06', '0067-LH07', '0068-LH02', '0068-LH03', '0068-MH01', '0068-VD01', '0068-LH05', '0115-MH02', '0128-MH03'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('kbm', 'Bạn đang làm gì', Object.entries(MODES).map(([k, m]) => [k, m.lab]), 'dibo')}${H.range('kbc', 'Tinh bột trong khẩu phần (nguồn oxaloacetat)', 0, 100, 5, 60, '%')}${H.range('kbv', 'Vi chất cho enzyme (B1, B2, B3, B5, sắt, magie)', 0, 100, 5, 100, '%')}<div class="sctl">${H.toggle('kbe', 'Hiện tên enzyme trên vòng', false)}<button type="button" class="btn ghost sm" id="kbr" style="margin-top:6px">Đặt lại bộ đếm</button></div></div><div class="simread" id="kbrd"></div><div class="simview" id="kbvw" style="cursor:pointer"></div><div class="card" id="kbinfo" style="margin-top:10px" aria-live="polite"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#kbvw'), W => W < 640 ? 1.32 : .6, 460, 700), ctx = cv.ctx;
    const mode = bindChips(root, 'kbm'), carb = H.bindRange(root, 'kbc', '%'), vit = H.bindRange(root, 'kbv', '%');
    let sel = 0, geo = null;
    const info = () => { const s = STEPS[sel], a = NODES[sel], b = NODES[(sel + 1) % 8];
      $('#kbinfo').innerHTML = `<h3 style="margin-top:0">Bước ${sel + 1}: ${a[0]} → ${b[0]} ${s.one ? '<span class="simtag">trạm thu phí, một chiều</span>' : '<span class="simtag">hai chiều</span>'}</h3><p><b>Enzyme (chìa khoá):</b> ${s.e}. ${s.inn ? '<b>Cần thêm:</b> ' + s.inn + '. ' : ''}${s.out.length ? '<b>Nhả ra:</b> ' + s.out.join(', ') + '.' : ''}</p><p>${s.txt}</p><p class="note">${s.co}</p><p class="note">Mẹo: bấm lên vòng tròn, gần chữ của từng chất, để chuyển bước.</p>`; };
    info();
    cv.c.addEventListener('click', e => { if (!geo) return; const r = cv.c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; let best = -1, bd = 1e9; for (let k = 0; k < 8; k++) { const a = geo.ang(k + .5), px = geo.cx + Math.cos(a) * geo.R, py = geo.cy + Math.sin(a) * geo.R, d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = k; } } if (bd < geo.R * .9) { sel = best; info(); } });
    /* trạng thái */
    let cars = [], acq = 0, acTok = [], fx = [], tot = { turn: 0, nadh: 0, fadh: 0, gtp: 0, co2: 0, ket: 0, mus: 0 }, accA = 0, accFat = 0, t = 0;
    const booth = { 0: { w: 0 }, 2: { w: 0 }, 3: { w: 0 } };
    const reset = () => { cars = []; acq = 3; acTok = []; fx = []; tot = { turn: 0, nadh: 0, fadh: 0, gtp: 0, co2: 0, ket: 0, mus: 0 }; for (let i = 0; i < 4; i++) cars.push({ s: i * 2 + .2, c: [0, 0, 0, 0], wait: 0 }); };
    reset(); $('#kbr').onclick = reset;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 640, M = MODES[mode.get()], cb = carb() / 100, vv = vit() / 100, showE = $('#kbe').checked;
      const cx = nar ? W * .5 : W * .5, cy = nar ? Hh * .45 : Hh * .54, R = nar ? Math.min(W * .25, Hh * .2) : Math.min(W * .16, Hh * .32);
      const ang = k => -Math.PI / 2 - Math.PI / 8 + k * Math.PI / 4; /* node k ở góc này; bước k+1 ở giữa node k và k+1 (bước 1 ở đỉnh) */
      geo = { cx, cy, R, ang };
      /* --- nhu cầu, trạm thu phí --- */
      const dem = M.dem, svc = 1.1 / (.35 + dem) * (1 + 2.2 * (1 - vv)); /* giây mỗi xe qua trạm */
      const targetCars = Math.max(1, Math.round(1 + cb * 5));
      /* acetyl-CoA sinh ra theo nhu cầu; tỉ lệ từ mỡ theo bập bênh */
      accA += dt * dem * .9; while (accA > 1) { accA--; acq++; const fromFat = Math.random() < M.fat * (cb < .15 ? 1.15 : 1); acTok.push({ f: fromFat, a: 0 }); }
      if (acTok.length > 14) acTok.splice(0, acTok.length - 14);
      /* thiếu xe oxaloacetat: acetyl-CoA dồn ứ, gan làm ceton; cơ bị lấy đạm bù oxaloacetat/đường */
      if (acq > 6) { const over = acq - 6; acq = 6; tot.ket += over; fx.push({ k: 'ket', a: 0 }); }
      if (cars.length < targetCars && Math.random() < dt * .5) cars.push({ s: 0, c: [0, 0, 0, 0], wait: 0 });
      if (cars.length > targetCars && Math.random() < dt * .25) { const i = cars.findIndex(c => c.s > 7.2); if (i >= 0) { cars.splice(i, 1); fx.push({ k: 'rut', a: 0 }); } }
      if (cb < .2 && Math.random() < dt * (.2 - cb) * 2.5) { tot.mus++; fx.push({ k: 'mus', a: 0 }); }
      Object.values(booth).forEach(b => b.w = Math.max(0, b.w - dt));
      /* --- xe chạy --- */
      cars.sort((a, b) => a.s - b.s);
      const vRing = .55;
      cars.forEach((c, i) => {
        const ahead = cars[(i + 1) % cars.length]; let gap = ahead === c ? 9 : ((ahead.s - c.s) + 8) % 8;
        let ns = c.s + vRing * dt;
        if (gap < .55) ns = c.s;
        /* trạm thu phí đặt ở giữa bước 1, 3, 4 (vị trí s = k + .5) */
        for (const k of [0, 2, 3]) { const pos = k + .5; if (c.s < pos && ns >= pos) {
          const needAc = k === 0;
          if (booth[k].w > 0 || (needAc && acq <= 0)) { ns = pos - .001; c.wait += dt; }
          else { booth[k].w = svc; c.wait = 0;
            if (k === 0) { acq--; c.c = [0, 0, 0, 0, 1, 1]; acTok.shift(); }
            if (k === 2 || k === 3) { c.c.splice(c.c.indexOf(0) >= 0 ? c.c.indexOf(0) : 0, 1); tot.co2++; tot.nadh++; fx.push({ k: 'co2', s: pos, a: 0 }, { k: 'nadh', s: pos, a: 0 }); }
          } } }
        if (c.s < 4.5 && ns >= 4.5) { tot.gtp++; fx.push({ k: 'gtp', s: 4.5, a: 0 }); }
        if (c.s < 5.5 && ns >= 5.5) { tot.fadh++; fx.push({ k: 'fadh', s: 5.5, a: 0 }); }
        if (c.s < 7.5 && ns >= 7.5) { tot.nadh++; fx.push({ k: 'nadh', s: 7.5, a: 0 }); }
        if (ns >= 8) { ns -= 8; tot.turn++; c.c = [0, 0, 0, 0]; }
        c.s = ns;
      });
      /* --- vẽ: vòng xa lộ --- */
      ctx.lineCap = 'round';
      ctx.strokeStyle = P.line; ctx.lineWidth = nar ? 20 : 26; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      ctx.strokeStyle = P.chip; ctx.lineWidth = nar ? 14 : 20; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke();
      ctx.setLineDash([6, 8]); ctx.strokeStyle = P.mute; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke(); ctx.setLineDash([]);
      const at = s => { const a = ang(s); return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, a]; };
      /* chiều đi */
      for (let k = 0; k < 8; k++) { const [x, y, a] = at(k + .78); H.arrow(ctx, x - Math.cos(a + Math.PI / 2) * 8, y - Math.sin(a + Math.PI / 2) * 8, x + Math.cos(a + Math.PI / 2) * 2, y + Math.sin(a + Math.PI / 2) * 2, P.mute, 1.4); }
      /* bước được chọn */
      ctx.strokeStyle = P.o; ctx.globalAlpha = .35; ctx.lineWidth = nar ? 20 : 26; ctx.beginPath(); ctx.arc(cx, cy, R, ang(sel), ang(sel + 1)); ctx.stroke(); ctx.globalAlpha = 1;
      /* nút chất */
      NODES.forEach(([n0, c], k) => { const n = nar && n0 === 'α-ketoglutarat' ? 'α-KG' : nar && n0 === 'Succinyl-CoA' ? 'Succ-CoA' : nar && n0 === 'Oxaloacetat' ? 'OAA' : n0; const [x, y, a] = at(k); const ox = Math.cos(a) * (nar ? 30 : 40), oy = Math.sin(a) * (nar ? 26 : 32);
        dot(ctx, x, y, nar ? 6 : 7, P.ink);
        H.text(ctx, n, x + ox, y + oy, P.ink, nar ? 11 : 13, 800, Math.abs(Math.cos(a)) < .3 ? 'center' : (Math.cos(a) > 0 ? 'left' : 'right'));
        H.text(ctx, c + ' C', x + ox, y + oy + (nar ? 13 : 15), P.mute, nar ? 10 : 11, 600, Math.abs(Math.cos(a)) < .3 ? 'center' : (Math.cos(a) > 0 ? 'left' : 'right')); });
      /* số bước + enzyme */
      for (let k = 0; k < 8; k++) { const a = ang(k + .5), rx = cx + Math.cos(a) * (R - (nar ? 26 : 34)), ry = cy + Math.sin(a) * (R - (nar ? 26 : 34));
        dot(ctx, rx, ry, nar ? 9 : 11, k === sel ? P.o : P.panel); ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(rx, ry, nar ? 9 : 11, 0, 7); ctx.stroke();
        H.text(ctx, String(k + 1), rx, ry + 4, k === sel ? '#fff' : P.ink, nar ? 10 : 12, 800, 'center');
        if (showE && !nar) H.text(ctx, STEPS[k].e.replace('Phức hợp ', ''), cx + Math.cos(a) * (R - 62), cy + Math.sin(a) * (R - 62) + 4, P.purple, 10, 600, 'center'); }
      /* trạm thu phí */
      [0, 2, 3].forEach((k, j) => { const [x, y, a] = at(k + .5), bx = x + Math.cos(a) * (nar ? 18 : 24), by = y + Math.sin(a) * (nar ? 18 : 24);
        const open = booth[k].w <= 0, slow = vv < .6;
        ctx.fillStyle = slow ? P.o2 : P.g2; H.rrect(ctx, bx - 13, by - 10, 26, 20, 4); ctx.fill(); ctx.strokeStyle = slow ? P.o : P.g; ctx.lineWidth = 1.5; H.rrect(ctx, bx - 13, by - 10, 26, 20, 4); ctx.stroke();
        H.text(ctx, 'T' + (j + 1), bx, by + 4, slow ? P.o : P.g, 10, 800, 'center');
        /* thanh chắn */
        const gx = x - Math.cos(a) * 14, gy = y - Math.sin(a) * 14, la = open ? a - 1.25 : a + Math.PI / 2;
        ctx.strokeStyle = open ? P.g : P.r; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(la) * 22, gy + Math.sin(la) * 22); ctx.stroke(); });
      /* xe */
      cars.forEach(c => { const [x, y, a] = at(c.s); ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
        const L = nar ? 26 : 32; ctx.fillStyle = P.blue; H.rrect(ctx, -L / 2, -7, L, 14, 5); ctx.fill();
        c.c.forEach((r, i) => dot(ctx, -L / 2 + 4 + i * ((L - 8) / Math.max(1, c.c.length - 1)), 0, 2.6, r ? P.r : '#fff'));
        ctx.restore(); if (c.wait > 1.2) H.text(ctx, 'chờ', x, y - 14, P.r, 10, 700, 'center'); });
      /* hàng acetyl-CoA chờ ở cổng (đầu vào trên đỉnh) */
      const [gx0, gy0, ga0] = at(.5), gx = gx0 + Math.cos(ga0) * (nar ? 44 : 64), gy = gy0 + Math.sin(ga0) * (nar ? 44 : 64);
      H.arrow(ctx, gx, gy - 6, gx0 + Math.cos(ga0) * 16, gy0 + Math.sin(ga0) * 16, P.r, 2.2);
      pill(ctx, gx, gy - 16, 'acetyl-CoA chờ: ' + acq, acq >= 5 ? P.r : P.panel, acq >= 5 ? '#fff' : P.r, nar ? 10 : 11);
      for (let i = 0; i < Math.min(acq, 6); i++) { const tk = acTok[acTok.length - 1 - i]; dot(ctx, gx - 30 + i * 12, gy - 34, 4.5, tk && tk.f ? P.yel : P.r); }
      /* --- nguồn vào (trái hoặc trên) --- */
      const srcs = [['Mỡ: axit béo', 'cây tre 8 đốt → 8 acetyl-CoA', P.yel, M.fat], ['Đường: glucose → pyruvat', M.lac ? 'phần lớn ra axit lactic (kỵ khí)' : 'vào ti thể thành acetyl-CoA', P.g, 1 - M.fat], ['Đạm: axit amin', cb < .2 ? 'bị lấy từ cơ để bù' : 'một phần nhỏ', P.purple, cb < .2 ? .4 : .08]];
      if (!nar) { srcs.forEach(([n, d, c, w], i) => { const x = 18, y = 30 + i * 66; ctx.fillStyle = c; ctx.globalAlpha = .16 + .5 * Math.min(1, w); H.rrect(ctx, x, y, W * .25, 52, 10); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = c; ctx.lineWidth = 1.5; H.rrect(ctx, x, y, W * .25, 52, 10); ctx.stroke();
          H.text(ctx, n, x + 10, y + 21, P.ink, 13, 800); H.text(ctx, d, x + 10, y + 40, P.mute, 11, 600);
          ctx.globalAlpha = .4 + .6 * Math.min(1, w); H.arrow(ctx, x + W * .25 + 4, y + 26, gx - 40, gy - 30, c, 1 + 3 * Math.min(1, w)); ctx.globalAlpha = 1; });
        /* đường còn bổ sung oxaloacetat */
        const [ox, oy] = at(0); ctx.setLineDash([5, 4]); H.arrow(ctx, 18 + W * .25 + 4, 30 + 66 + 40, ox - 34, oy + 10, P.g, 1 + 2.5 * cb); ctx.setLineDash([]);
        H.text(ctx, 'pyruvat → bù oxaloacetat', (18 + W * .25 + ox) / 2, (30 + 66 + 40 + oy) / 2 + 22, P.g, 11, 700, 'center');
        if (M.lac) { const y = 30 + 66 + 26; H.arrow(ctx, 18 + W * .25 + 4, y, 18 + W * .25 + 4, y + 120, P.r, 2.5); H.text(ctx, 'axit lactic', 18 + W * .25 + 10, y + 112, P.r, 12, 700); }
      } else {
        srcs.forEach(([n, , c, w], i) => { const bw = (W - 24) / 3, x = 8 + i * (bw + 4), y = 8; ctx.fillStyle = c; ctx.globalAlpha = .16 + .5 * Math.min(1, w); H.rrect(ctx, x, y, bw, 34, 8); ctx.fill(); ctx.globalAlpha = 1; H.text(ctx, n.split(':')[0], x + bw / 2, y + 22, P.ink, 12, 800, 'center'); });
      }
      /* --- cái bập bênh đường – mỡ --- */
      { const bx = nar ? W * .5 : 18 + W * .125, by = nar ? Hh - 46 : Hh - 70, bw = nar ? W * .5 : W * .22, tilt = (M.fat - .5) * .5;
        ctx.fillStyle = P.mute; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - 9, by + 16); ctx.lineTo(bx + 9, by + 16); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(bx - Math.cos(tilt) * bw / 2, by + Math.sin(tilt) * bw / 2); ctx.lineTo(bx + Math.cos(tilt) * bw / 2, by - Math.sin(tilt) * bw / 2); ctx.stroke();
        pill(ctx, bx - Math.cos(tilt) * bw / 2, by + Math.sin(tilt) * bw / 2 - 12, 'đường ' + Math.round((1 - M.fat) * 100) + '%', P.g, '#fff', 11);
        pill(ctx, bx + Math.cos(tilt) * bw / 2, by - Math.sin(tilt) * bw / 2 - 12, 'mỡ ' + Math.round(M.fat * 100) + '%', P.yel, '#222', 11);
        H.text(ctx, 'Bập bênh: bên này xuống thì bên kia bị ức chế', bx, by + 32, P.mute, 11, 600, 'center'); }
      /* --- đầu ra (phải hoặc dưới) --- */
      const atp = tot.gtp + tot.nadh * 2.5 + tot.fadh * 1.5;
      const outs = [['NADH', tot.nadh, P.purple], ['FADH₂', tot.fadh, P.blue], ['GTP/ATP', tot.gtp, P.g], ['CO₂ thở ra', tot.co2, P.mute]];
      if (!nar) { const x = W * .78, y0 = 34; outs.forEach(([n, v, c], i) => { const y = y0 + i * 44; pill(ctx, x + 36, y, n, c, '#fff', 12); H.text(ctx, vn(v, 0), x + 84, y + 5, P.ink, 15, 800); });
        const y = y0 + 4 * 44 + 10; ctx.fillStyle = P.chip; H.rrect(ctx, x - 6, y, W * .21, 82, 10); ctx.fill();
        H.text(ctx, 'Chuỗi hô hấp (cần oxy)', x + 4, y + 20, P.ink, 12, 800); H.text(ctx, 'NADH × 2,5 + FADH₂ × 1,5 + GTP', x + 4, y + 40, P.mute, 11, 600);
        H.text(ctx, '≈ ' + vn(atp, 0) + ' ATP', x + 4, y + 66, P.g, 18, 800); }
      else { outs.forEach(([n, v, c], i) => { const bw = (W - 24) / 4, x = 8 + i * (bw + 2) + bw / 2; pill(ctx, x, Hh - 108, n.replace(' thở ra', '') + ' ' + vn(v, 0), c, '#fff', 10); }); H.text(ctx, 'Chuỗi hô hấp: ≈ ' + vn(atp, 0) + ' ATP', W / 2, Hh - 80, P.g, 13, 800, 'center'); }
      /* --- hiệu ứng bay ra --- */
      for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.a += dt * .55; if (f.a > 1) { fx.splice(i, 1); continue; }
        if (f.s != null) { const [x, y, a] = at(f.s), d = 26 + f.a * 60, X = x + Math.cos(a) * d * (f.k === 'co2' ? 1.1 : .9) + (f.k === 'nadh' ? 10 : 0), Y = y + Math.sin(a) * d - (f.k === 'co2' ? f.a * 20 : 0);
          if (f.k === 'co2') { cloud(ctx, X, Y, 12, 1 - f.a, P.mute); H.text(ctx, 'CO₂', X, Y + 4, '#fff', 10, 800, 'center'); }
          else { ctx.globalAlpha = 1 - f.a; pill(ctx, X, Y, f.k === 'nadh' ? 'NADH' : f.k === 'fadh' ? 'FADH₂' : 'GTP', f.k === 'nadh' ? P.purple : f.k === 'fadh' ? P.blue : P.g, '#fff', 10); ctx.globalAlpha = 1; } }
        else if (f.k === 'ket') { ctx.globalAlpha = 1 - f.a; pill(ctx, gx + 60, gy - 30 - f.a * 30, 'gan: thể ceton', P.o, '#fff', 10); ctx.globalAlpha = 1; }
        else if (f.k === 'mus') { ctx.globalAlpha = 1 - f.a; pill(ctx, nar ? W * .5 : 18 + W * .125, (nar ? 100 : 30 + 2 * 66 + 26) + f.a * 20, 'đạm từ cơ → đường', P.r, '#fff', 10); ctx.globalAlpha = 1; }
        else if (f.k === 'rut') { ctx.globalAlpha = 1 - f.a; pill(ctx, cx, cy, 'oxaloacetat bị rút đi làm đường', P.o, '#fff', 10); ctx.globalAlpha = 1; } }
      /* tâm vòng */
      H.text(ctx, 'Chất nền ti thể', cx, cy - 10, P.mute, nar ? 11 : 12, 700, 'center');
      H.text(ctx, 'vòng thứ ' + vn(tot.turn, 0), cx, cy + 10, P.ink, nar ? 13 : 15, 800, 'center');
      /* --- đọc kết quả --- */
      const warn = cb < .2 ? '<span style="color:var(--r)"><b>Thiếu tinh bột:</b> ít xe oxaloacetat, acetyl-CoA từ mỡ phải chờ ngoài cổng; gan làm ceton, cơ thể lấy đạm từ cơ để bù.</span>' : vv < .6 ? '<span style="color:var(--o)"><b>Thiếu vi chất:</b> nhân viên trạm thu phí “ngáp vặt”, xe xếp hàng.</span>' : M.lac ? '<span>Chạy nước rút: năng lượng chủ yếu từ đường, phần lớn đi đường kỵ khí ra axit lactic; mỡ gần như đứng ngoài.</span>' : mode.get() === 'nghi' ? '<span>Ngồi nghỉ: tế bào còn nhiều ATP nên trạm thu phí mở chậm.</span>' : '<span>Đi bộ nhanh: tế bào “hết tiền ATP”, ADP tăng nên ba trạm mở nhanh; mỡ chiếm phần lớn nhiên liệu.</span>';
      readout(root, 'kbrd', `<span>Xe oxaloacetat trên vòng: <b>${cars.length}</b></span><span>Mỗi xe qua trạm mất khoảng <b>${vn(svc, 1)} giây</b> (minh hoạ)</span><span>ATP thu được: <b>≈ ${vn(atp, 0)}</b> sau ${vn(tot.turn, 0)} vòng</span>${tot.mus ? `<span>Lần phải lấy đạm từ cơ: <b style="color:var(--r)">${tot.mus}</b></span>` : ''}${warn}`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   2. HÀNH TRÌNH MỘT PHÂN TỬ MỠ: kéo lipase → xe albumin → cơ đang chạy → magie → tàu L-carnitin → cây tre 8 đốt → Krebs
   --------------------------------------------------------------------------------------------- */
const HORM = { ngot: { lab: 'Vừa ăn ngọt (insulin cao)', lip: .12 }, can: { lab: 'Bữa cân đối, 3–4 giờ sau', lip: .5 }, doi: { lab: 'Hơi đói một chút, adrenalin tăng', lip: 1 } };
SIMS.push({
  id: 'dotmo', dim: '2D', cat: 'Năng lượng tế bào', title: 'Hành trình một phân tử mỡ: từ tế bào mỡ đến hơi thở',
  sub: 'Theo đúng các hình bác sĩ vẽ ở chuỗi Giảm béo: cái kéo lipase cắt con mực ba chân, xe albumin chở axit béo đi, cơ đang hoạt động đón khách, máy biến áp magie huấn luyện phi hành gia, tàu L-carnitin đưa qua hai lớp màng ti thể, cây tre tám đốt bị chặt thành tám acetyl-CoA rồi vào chu trình Krebs. Tắc ở bước nào, mỡ cũng không mất đi.',
  y: [
    'Ba bước: cắt ra (phân giải), chở đi (vận chuyển), đốt trong ti thể (tiêu thụ). Tắc ở bước nào mỡ cũng không mất (0065).',
    'Cái kéo là lipase trong tế bào mỡ (ATGL, HSL). Adrenalin, noradrenalin thúc kéo làm việc; insulin bảo kéo nghỉ (0065-MH01). Sổ đính chính: ở người, tác dụng trực tiếp của glucagon lên mô mỡ yếu, glucagon tác động chủ yếu ở gan.',
    'Glycerol (thân con mực) về gan làm đường; axit béo đi trên xe albumin, điểm đến lớn nhất là cơ đang hoạt động (0065). Axit béo không được dùng sẽ quay lại tế bào mỡ và được gắn lại thành triglycerid (chu trình triglycerid – axit béo).',
    'Hoạt hoá axit béo thành acyl-CoA dùng ATP gắn magie (“máy biến áp magie”), rồi hệ con thoi carnitin đưa qua màng trong ti thể (0065-MH03). Người khoẻ tự làm đủ L-carnitin; uống thêm không giúp giảm cân rõ rệt. Câu “uống magie để giảm cân” không có bằng chứng (sổ đính chính 0065).',
    'Beta oxy hoá cắt mỗi lần hai cacbon: axit palmitic 16 cacbon qua 7 vòng cắt cho 8 acetyl-CoA, “tám tiểu yêu” (0065-MH04). Axit béo chuỗi ngắn và trung bình vào ti thể không cần tàu carnitin.',
    'Đốt hết, phần lớn khối lượng mỡ rời cơ thể dưới dạng CO₂ qua hơi thở, phần còn lại là nước (0068-MH02; Meerman và Brown, BMJ 2014).'
  ],
  codes: ['0064-MH01', '0064-MH02', '0065-MH01', '0065-MH03', '0065-MH04', '0065-LH04', '0065-LH05', '0065-LH06', '0065-NT01', '0068-MA04', '0096-LH02'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('dmh', 'Trạng thái hormone', Object.entries(HORM).map(([k, m]) => [k, m.lab]), 'can')}${chips('dmv', 'Cơ bắp', [['ngoi', 'Ngồi yên'], ['dibo', 'Đi bộ nhanh']], 'ngoi')}<div class="sctl">${H.toggle('dmg', 'Thiếu magie', false)}</div></div><div class="simread" id="dmrd"></div><div class="simview" id="dmvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#dmvw'), W => W < 640 ? 1.55 : .38, 400, 720), ctx = cv.ctx;
    const zero = () => { cnt.cut = cnt.burn = cnt.back = cnt.co2 = 0; };
    const hm = bindChips(root, 'dmh', () => zero()), mv = bindChips(root, 'dmv', () => zero()); $('#dmg').onchange = zero;
    let acc = 0, fas = [], gly = [], acs = [], puffs = [], cnt = { cut: 0, burn: 0, back: 0, co2: 0 }, shuttle = { x: 0, dir: 1, load: null }, chops = [], t = 0, mgQ = 0;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const nar = W < 640, lip = HORM[hm.get()].lip, act = mv.get() === 'dibo', lowMg = $('#dmg').checked;
      /* bố cục: rộng = một hàng ngang; hẹp = tế bào mỡ ở trên, tế bào cơ chiếm nửa dưới */
      const st = nar ? [[W * .2, Hh * .14], [W * .55, Hh * .1], [W * .8, Hh * .41], [W * .44, Hh * .69], [0, 0]] : [[W * .09, Hh * .47], [W * .23, Hh * .3], [W * .36, Hh * .52], [W * .71, Hh * .52], [0, 0]];
      /* 1. tế bào mỡ (quả bóng) */
      const [fx0, fy0] = st[0], fr = nar ? 40 : Math.min(62, W * .07);
      ctx.fillStyle = P.yel; ctx.globalAlpha = .3; ctx.beginPath(); ctx.arc(fx0, fy0, fr, 0, 7); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = P.yel; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(fx0, fy0, fr, 0, 7); ctx.stroke();
      H.text(ctx, 'Tế bào mỡ', fx0, fy0 - fr - 10, P.ink, 13, 800, 'center');
      /* con mực: thân glycerol + 3 chân */
      const sq = (x, y, s, legs) => { ctx.fillStyle = P.o; ctx.beginPath(); ctx.ellipse(x, y, 7 * s, 10 * s, 0, 0, 7); ctx.fill(); ctx.strokeStyle = P.yel; ctx.lineWidth = 2.2 * s; for (let i = 0; i < legs; i++) { ctx.beginPath(); ctx.moveTo(x - 4 * s + i * 4 * s, y + 8 * s); for (let k = 1; k <= 5; k++) ctx.lineTo(x - 4 * s + i * 4 * s + (k % 2 ? 3 : -3) * s, y + 8 * s + k * 5 * s); ctx.stroke(); } };
      sq(fx0 - 18, fy0 - 6, .9, 3); sq(fx0 + 16, fy0 + 4, .9, 3);
      /* kéo lipase */
      const snip = Math.sin(t * 5 * lip) * .35 * lip; ctx.strokeStyle = lip > .3 ? P.g : P.mute; ctx.lineWidth = 3;
      const kx = fx0 + fr * .55, ky = fy0 - fr * .55; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(-.6 + snip) * 22, ky + Math.sin(-.6 + snip) * 22); ctx.moveTo(kx, ky); ctx.lineTo(kx + Math.cos(-.6 - snip) * 22, ky + Math.sin(-.6 - snip) * 22); ctx.stroke();
      H.text(ctx, 'kéo lipase', kx + 26, ky - 8, lip > .3 ? P.g : P.mute, 11, 700, 'left');
      pill(ctx, fx0, fy0 + fr + 14, hm.get() === 'ngot' ? 'insulin: kéo nghỉ' : hm.get() === 'doi' ? 'adrenalin: kéo chạy' : 'kéo làm vừa phải', hm.get() === 'ngot' ? P.blue : hm.get() === 'doi' ? P.r : P.mute, '#fff', 10);
      /* cắt: sinh 1 glycerol + 3 axit béo */
      acc += dt * lip * .45; while (acc > 1) { acc--; cnt.cut++; gly.push({ a: 0 }); for (let i = 0; i < 3; i++) fas.push({ ph: 'bus', a: -i * .12, back: false }); }
      /* 2. mạch máu + xe albumin; điểm 2 là ngã ba: cơ hay quay về */
      const [bx1, by1] = st[1], [mx, my] = st[2], [tx, iy] = st[3];
      const tw = nar ? W * .72 : W * .44, th = nar ? 116 : Math.min(150, Hh * .44), side = mx > tx ? 1 : -1;
      ctx.strokeStyle = P.r; ctx.globalAlpha = .25; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(fx0 + fr, fy0); ctx.lineTo(bx1, by1 - 10); ctx.lineTo(mx - 46, my - 22); ctx.stroke(); ctx.globalAlpha = 1;
      H.text(ctx, 'mạch máu: xe albumin', nar ? W - 8 : bx1, nar ? 16 : by1 - 36, P.r, 12, 700, nar ? 'right' : 'center');
      /* glycerol về gan */
      const glx = nar ? fx0 + fr + 8 : fx0, gly0 = nar ? fy0 + fr + 4 : fy0 - fr - 30;
      H.text(ctx, 'glycerol → gan làm đường', glx, gly0, P.o, 11, 700, nar ? 'left' : 'center');
      for (let i = gly.length - 1; i >= 0; i--) { const g = gly[i]; g.a += dt * .45; if (g.a > 1) { gly.splice(i, 1); continue; } ctx.globalAlpha = 1 - g.a; if (nar) dot(ctx, fx0 + fr * .5 + g.a * fr * .7, fy0 + fr * .3 + g.a * fr * .3, 5, P.o); else dot(ctx, fx0 - 14, fy0 - fr * .3 - g.a * fr * 1.1, 5, P.o); ctx.globalAlpha = 1; }
      /* 3. tế bào cơ (chứa ti thể) */
      const cx0 = nar ? 10 : mx - 50, cx1 = nar ? W - 10 : tx + tw / 2 + 26, cy0 = nar ? Hh * .3 : iy - th / 2 - 46, cy1 = nar ? Hh * .94 : iy + th / 2 + 52;
      ctx.fillStyle = act ? P.g2 : P.chip; H.rrect(ctx, cx0, cy0, cx1 - cx0, cy1 - cy0, 16); ctx.fill(); ctx.strokeStyle = act ? P.g : P.line; ctx.lineWidth = 2; H.rrect(ctx, cx0, cy0, cx1 - cx0, cy1 - cy0, 16); ctx.stroke();
      H.text(ctx, act ? 'Tế bào cơ đang chạy' : 'Tế bào cơ đang nghỉ', cx0 + 14, cy0 + 20, act ? P.g : P.mute, 12, 800);
      /* máy biến áp magie */
      ctx.fillStyle = lowMg ? P.r2 : P.panel; H.rrect(ctx, mx - 18, my - 16, 36, 32, 6); ctx.fill(); ctx.strokeStyle = lowMg ? P.r : P.purple; ctx.lineWidth = 2; H.rrect(ctx, mx - 18, my - 16, 36, 32, 6); ctx.stroke();
      H.text(ctx, 'Mg', mx, my + 6, lowMg ? P.r : P.purple, 14, 800, 'center'); H.text(ctx, 'biến áp', mx, my + 30, P.mute, 10, 600, 'center');
      /* 4. ti thể: hai màng + tàu carnitin */
      ctx.fillStyle = P.panel; ctx.beginPath(); ctx.ellipse(tx, iy, tw / 2 + 14, th / 2 + 10, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = P.o; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(tx, iy, tw / 2 + 14, th / 2 + 10, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(tx, iy, tw / 2, th / 2, 0, 0, 7); ctx.stroke();
      H.text(ctx, 'Ti thể (hai lớp màng)', tx, iy - th / 2 - 18, P.o, 12, 800, 'center');
      const memX = tx + side * (tw / 2 + 7);
      /* tàu L-carnitin con thoi qua màng */
      const shX0 = memX + side * 26, shX1 = tx + side * (tw / 2 - 30);
      shuttle.x += dt * shuttle.dir * (1 / .9); if (shuttle.x > 1) { shuttle.x = 1; if (shuttle.load) { shuttle.load.forEach(() => acs.push({ a: 0 })); shuttle.load = null; } shuttle.dir = -1; } if (shuttle.x < 0) { shuttle.x = 0; shuttle.dir = shuttle.load ? 1 : 0; }
      const sx = H.lerp(shX0, shX1, shuttle.x); ctx.fillStyle = P.blue; ctx.beginPath(); ctx.moveTo(sx - 14, iy + 8); ctx.lineTo(sx + 14, iy + 8); ctx.lineTo(sx + 18, iy); ctx.lineTo(sx + 14, iy - 8); ctx.lineTo(sx - 14, iy - 8); ctx.fill();
      if (shuttle.load) shuttle.load.forEach((_, j) => dot(ctx, sx - 6 + j * 6, iy - 13, 4, P.purple));
      H.text(ctx, 'tàu L-carnitin', sx, nar ? iy - 24 : iy + 26, P.blue, 10, 700, nar ? 'right' : 'center');
      H.text(ctx, 'acyl-CoA', mx, my - 34, P.purple, 10, 700, 'center');
      /* axit béo di chuyển */
      const busPath = H.path([[fx0 + fr, fy0], [bx1, by1 - 10], [mx - 46, my - 22]]);
      for (let i = fas.length - 1; i >= 0; i--) { const f = fas[i];
        if (f.ph === 'bus') { f.a += dt * .32; if (f.a < 0) continue; if (f.a >= 1) { /* tới cửa tế bào cơ */ const use = act ? .85 : .28; if (Math.random() < use) { f.ph = 'mg'; f.a = 0; mgQ++; } else { f.ph = 'back'; f.a = 0; cnt.back++; } continue; }
          const [x, y] = busPath.at(f.a); ctx.fillStyle = P.r; H.rrect(ctx, x - 9, y - 6, 18, 12, 4); ctx.fill(); ctx.strokeStyle = P.yel; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x - 7, y - 9); ctx.lineTo(x - 3, y - 13); ctx.lineTo(x + 1, y - 9); ctx.lineTo(x + 5, y - 13); ctx.stroke(); }
        else if (f.ph === 'back') { f.a += dt * .35; if (f.a >= 1) { fas.splice(i, 1); continue; } const [x, y] = busPath.at(1 - f.a); ctx.globalAlpha = .55; dot(ctx, x, y + 12, 4, P.yel); ctx.globalAlpha = 1; }
        else if (f.ph === 'mg') { f.a += dt / (lowMg ? 3.2 : .9); const qx = mx - 30 + Math.min(f.a, 1) * 30; dot(ctx, qx, my - 22, 4.5, f.a >= 1 ? P.purple : P.yel); if (f.a >= 1) { f.ph = 'wait'; mgQ--; } }
        else if (f.ph === 'wait') { if (shuttle.dir === 0 && shuttle.x === 0) { if (!shuttle.load) shuttle.load = []; if (shuttle.load.length < 3) { shuttle.load.push(f); fas.splice(i, 1); continue; } } dot(ctx, shX0 + side * (10 + (i % 4) * 9), iy - 13, 4.5, P.purple); }
      }
      if (shuttle.load && shuttle.dir === 0) shuttle.dir = 1;
      if (fas.length > 60) fas.splice(0, fas.length - 60);
      /* 5. cây tre 8 đốt → 8 acetyl-CoA → Krebs → CO2 */
      const seg = tw * .4 / 8, bxT = side < 0 ? tx - tw * .4 : tx - tw * .16, byT = iy - 4;
      for (let i = Math.min(0, acs.length - 1); i >= 0; i--) { const a = acs[i]; a.a += dt * 1.1; const cuts = Math.min(7, Math.floor(a.a * 7 / .8));
        if (a.a < .9) { for (let k = 0; k < 8; k++) { const gap = k >= 8 - cuts ? (k - (8 - cuts) + 1) * 3 : 0; ctx.fillStyle = k >= 8 - cuts ? P.r : P.yel; ctx.fillRect(bxT + k * seg + gap, byT - 5, seg - 2, 10); } }
        else { chops.push(...Array.from({ length: 8 }, (_, k) => ({ x: bxT + k * seg, y: byT, a: 0, d: k * .07 }))); acs.splice(i, 1); cnt.burn++; } }
      if (acs.length > 1) pill(ctx, bxT + seg * 4, byT - 22, 'chờ cắt: ' + (acs.length - 1), P.chip, P.ink, 10);
      if (!acs.length) { H.text(ctx, 'cây tre 8 đốt', bxT + seg * 4, byT + 4, P.mute, 10, 600, 'center'); }
      H.text(ctx, '7 lần cắt → 8 acetyl-CoA', bxT + seg * 4, byT + 26, P.mute, 10, 600, 'center');
      /* vòng Krebs nhỏ */
      const kxr = tx - side * tw * .33, kr = nar ? 20 : 26; ctx.strokeStyle = P.g; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(kxr, iy, kr, 0, 7); ctx.stroke(); H.arrow(ctx, kxr + kr, iy - 2, kxr + kr - 1, iy + 6, P.g, 2); H.text(ctx, 'Krebs', kxr, iy + 4, P.g, 10, 800, 'center');
      for (let i = chops.length - 1; i >= 0; i--) { const c = chops[i]; c.a += dt * .7; const k = Math.max(0, c.a - c.d); if (k > 1) { chops.splice(i, 1); cnt.co2++; puffs.push({ a: 0, w: Math.random() < .84 ? 'c' : 'h', dx: (Math.random() - .5) * 40, lab: cnt.co2 % 6 === 0 }); continue; } dot(ctx, H.lerp(c.x, kxr - kr * Math.cos(k * 6), Math.min(1, k * 1.4)), H.lerp(c.y, iy - kr * Math.sin(k * 6), Math.min(1, k * 1.4)), 3.5, P.r); }
      for (let i = puffs.length - 1; i >= 0; i--) { const q = puffs[i]; q.a += dt * .4; if (q.a > 1) { puffs.splice(i, 1); continue; }
        if (q.w === 'c') { const X = kxr + q.dx + q.a * 30, Y = iy - kr - 10 - q.a * 50; cloud(ctx, X, Y, 8, (1 - q.a) * .7, P.mute); if (q.lab && q.a < .6) H.text(ctx, 'CO₂', X, Y + 4, '#fff', 9, 800, 'center'); }
        else { ctx.globalAlpha = 1 - q.a; dot(ctx, kxr + 10, iy + 30 + q.a * 40, 4, P.blue); ctx.globalAlpha = 1; } }
      H.text(ctx, 'CO₂ ra phổi (84%), nước (16%)', nar ? tx : kxr, iy + th / 2 + 32, P.mute, 11, 700, 'center');
      /* đọc */
      const used = cnt.burn, tot3 = cnt.burn + cnt.back;
      const msg = hm.get() === 'ngot' ? '<span style="color:var(--blue)">Insulin cao: kéo lipase gần như nghỉ, rất ít mỡ được cắt ra dù bạn có vận động.</span>' : !act ? '<span>Cơ đang nghỉ nên ít “khách” được đón: phần lớn axit béo đi một vòng rồi <b>quay về kho mỡ</b>.</span>' : lowMg ? '<span style="color:var(--r)">Thiếu magie: khâu huấn luyện phi hành gia chậm, axit béo xếp hàng ở cửa ti thể.</span>' : '<span style="color:var(--g)"><b>Hơi đói, cơ đang chạy, đủ vi chất:</b> mỡ đi trọn hành trình và rời cơ thể qua hơi thở.</span>';
      readout(root, 'dmrd', `<span>Con mực đã cắt: <b>${cnt.cut}</b></span><span>Axit béo được đốt: <b>${used}</b></span><span>Quay về kho: <b>${cnt.back}</b>${tot3 ? ` (${Math.round(cnt.back / Math.max(1, tot3) * 100)}%)` : ''}</span>${msg}`);
    });
    return () => { stop(); cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   3. BÀN CÂN VÀ THỰC CHẤT: 16 tuần giảm cân, mỡ – cơ – nước (mô hình minh hoạ)
   Năng lượng: mô mỡ ~7.700 kcal/kg, khối nạc ~1.800 kcal/kg (Hall 2008). Chuyển hoá cơ bản theo khối nạc (Katch–McArdle 370 + 21,6 × FFM) × 1,4.
   Tỉ lệ mất nạc nền 25% (Forbes), giảm khi đủ đạm và tập sức mạnh, tăng khi thâm hụt lớn, cắt hết tinh bột, thiếu ngủ.
   Thích nghi chuyển hoá: thâm hụt càng lớn, cơ thể càng “tiết kiệm” (cơ thể tưởng có nạn đói, 0068-MA03).
   --------------------------------------------------------------------------------------------- */
const PRESET = {
  nhin: { lab: 'Nhịn cấp tốc', d: 1000, p: '0.8', c: 'cat', w: 0, s: 0, ng: false },
  it: { lab: 'Ăn ít, đi bộ', d: 600, p: '1.0', c: 'vua', w: 30, s: 0, ng: true },
  phuc: { lab: 'Theo lời khuyên của bác sĩ', d: 400, p: '1.4', c: 'vua', w: 30, s: 3, ng: true }
};
const model = o => {
  let F = 24, L = 51, G = 0, A = 0; const W0 = F + L, TEE0 = 1.4 * (370 + 21.6 * L);
  const pr = +o.p, out = [{ w: 0, F, L, G, A, B: 0, TEE: TEE0 }];
  for (let wk = 1; wk <= o.N; wk++) {
    const reb = o.reb && wk > 16, I = reb ? TEE0 : TEE0 - o.d;
    const Atar = reb ? 0 : .18 * Math.max(0, o.d - 300) + (o.ng ? 0 : 60);
    A += (Atar - A) * (reb ? 1 / 10 : 1 / 3);
    const ex = (o.w * 3.5 + o.s * 200 / 7) * (reb ? .5 : 1);
    const TEE = 1.4 * (370 + 21.6 * L) + ex - A, B = I - TEE;
    let pL;
    if (B < 0) { pL = .25 + (pr < .9 ? .06 : pr < 1.15 ? .02 : pr < 1.5 ? -.04 : -.08) - .05 * o.s + (o.c === 'cat' ? .04 : 0) + .05 * Math.max(0, (-B - 500) / 500) + (o.ng ? 0 : .05) - (o.w >= 30 ? .01 : 0); pL = H.clamp(pL, .03, .45); }
    else pL = H.clamp(.15 + .04 * o.s * (reb ? .5 : 1), .1, .35);
    const E = B * 7, dM = E / ((1 - pL) * 7700 + pL * 1800);
    F += (1 - pL) * dM; L += pL * dM;
    if (!reb && o.s >= 2 && pr >= 1.2 && o.d <= 550) L += .025 * o.s * Math.exp(-wk / 10);
    const Gt = reb ? (o.c === 'cat' ? 0 : G) : (o.c === 'cat' ? -2 : o.d > 700 ? -1 : -.5); G += (Gt - G) * (reb ? .6 : .7);
    out.push({ w: wk, F, L, G, A, B, TEE, W: F + L + G - W0 });
  }
  out.forEach(r => r.W = r.F + r.L + r.G - W0); out.W0 = W0; out.F0 = 24; out.L0 = 51; out.TEE0 = TEE0; return out;
};
SIMS.push({
  id: 'giamcan', dim: '2D', cat: 'Năng lượng tế bào', title: 'Giảm cân hay giảm mỡ: bàn cân và thực chất qua 16 tuần',
  sub: 'Chọn một cách giảm cân rồi chỉnh mức ăn bớt, lượng đạm, tinh bột, đi bộ và tập sức mạnh. Đồ thị chạy từng tuần, tách số cân giảm thành ba phần: mỡ, khối nạc (cơ) và nước – đường dự trữ. Bật “ăn lại như cũ” để xem vì sao giảm nhanh dễ tăng lại.',
  y: [
    'Giảm béo là giảm mỡ, không phải giảm nước, cũng không phải giảm cơ (0065, 0068). Vài ngày đầu cân tụt nhanh chủ yếu do mất glycogen và nước đi kèm; cắt hết tinh bột thì phần này lớn hơn và quay lại ngay khi ăn tinh bột lại.',
    'Ăn vào ít hơn tiêu hao là điều kiện quan trọng nhất, nhưng không phải duy nhất (0065-HD01): đủ đạm, tập sức mạnh, ngủ đủ, giữ đường huyết êm quyết định phần mất đi là mỡ hay cơ.',
    'Mô hình dùng mật độ năng lượng mô mỡ khoảng 7.700 kcal/kg và khối nạc khoảng 1.800 kcal/kg (Hall, Int J Obes 2008); tỉ lệ mất nạc nền khoảng một phần tư (quy tắc Forbes), giảm khi đạm 1,2–1,6 g/kg và tập sức mạnh 2–3 buổi mỗi tuần (Cava 2017, Morton 2018).',
    'Ăn quá ít, giảm quá nhanh: cơ thể “tưởng có nạn đói”, tiết kiệm năng lượng (thích nghi chuyển hoá) và mất nhiều cơ hơn; dừng ăn kiêng thì cân dễ tăng lại, chủ yếu thành mỡ (0068-MA03, 0068-BT01). Mỡ vẫn giảm, nhưng tỉ lệ mất cơ cao hơn.',
    'Cơ tiêu năng lượng, mỡ gần như không: mô mỡ khoảng 4,5 kcal/kg/ngày, cơ xương khoảng 13 kcal/kg/ngày (0068-LH07). Mất cơ là mất “lò đốt”.',
    'Lời khuyên của bác sĩ trong chuỗi Giảm béo: giảm từ từ để chỉ “hơi đói một chút” (adrenalin tăng, insulin giảm), không cắt bỏ hoàn toàn tinh bột, ăn đủ đạm, làm vài động tác gắng sức ngắn trước khi đi bộ nhanh khoảng 30 phút (0068-MA04, 0068-VD02). Sổ đính chính: tập lúc đói thỉnh thoảng không gây mất cơ đáng kể ở người ăn đủ đạm; tổng lượng đạm và tập sức mạnh mới là yếu tố quyết định.',
    'Người 75 kg, 24 kg mỡ trong mô phỏng là ví dụ. Con số chỉ để thấy xu hướng, không dùng để tính khẩu phần; người có bệnh nền, đang dùng thuốc tiểu đường, phụ nữ mang thai, cho con bú cần bác sĩ, chuyên gia dinh dưỡng hướng dẫn.'
  ],
  codes: ['0065-BT01', '0065-HD01', '0065-MA04', '0067-MA01', '0067-MA02', '0067-VD01', '0068-BT01', '0068-LH05', '0068-LH07', '0068-MA03', '0068-MA04', '0068-VD02', '0068-MH02'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('gcp', 'Cách giảm cân', Object.entries(PRESET).map(([k, m]) => [k, m.lab]), 'it')}${H.range('gcd', 'Ăn bớt so với nhu cầu', 0, 1200, 50, 600, 'kcal/ngày')}${chips('gcpr', 'Đạm mỗi ngày (g/kg cân nặng)', [['0.8', '0,8'], ['1.0', '1,0'], ['1.4', '1,4'], ['1.6', '1,6']], '1.0')}${chips('gcc', 'Tinh bột', [['cat', 'Cắt hết'], ['vua', 'Vừa đủ, ưu tiên nguyên hạt']], 'vua')}${H.range('gcw', 'Đi bộ nhanh', 0, 60, 5, 30, 'phút/ngày')}${H.range('gcs', 'Tập sức mạnh, gắng sức ngắn', 0, 3, 1, 0, 'buổi/tuần')}<div class="sctl">${H.toggle('gcn', 'Ngủ đủ 7–8 giờ', true)}${H.toggle('gcr', 'Sau 16 tuần ăn lại như cũ (8 tuần)', false)}<button type="button" class="btn ghost sm" id="gcplay" style="margin-top:6px">▶ Xem lại từng tuần</button></div></div><div class="simread" id="gcrd"></div><div class="simview" id="gcvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#gcvw'), W => W < 640 ? 1.2 : .5, 400, 620), ctx = cv.ctx;
    let rows = [], cur = 0, lock = false;
    const opt = () => ({ d: +$('#gcd').value, p: pr.get(), c: cc.get(), w: +$('#gcw').value, s: +$('#gcs').value, ng: $('#gcn').checked, reb: $('#gcr').checked, N: $('#gcr').checked ? 24 : 16 });
    const recalc = replay => { rows = model(opt()); if (replay) cur = 0; else cur = Math.min(cur, rows.length - 1) || 0; };
    const custom = () => { if (lock) return; pre.set('__'); recalc(true); };
    const pre = bindChips(root, 'gcp', k => { const p = PRESET[k]; lock = true; const setR = (id, v) => { const i = $('#' + id); i.value = v; i.oninput(); }; setR('gcd', p.d); pr.set(p.p); cc.set(p.c); setR('gcw', p.w); setR('gcs', p.s); $('#gcn').checked = p.ng; lock = false; recalc(true); });
    const pr = bindChips(root, 'gcpr', custom), cc = bindChips(root, 'gcc', custom);
    lock = true; H.bindRange(root, 'gcd', 'kcal/ngày', custom); H.bindRange(root, 'gcw', 'phút/ngày', custom); H.bindRange(root, 'gcs', 'buổi/tuần', custom); lock = false;
    $('#gcn').onchange = custom; $('#gcr').onchange = () => recalc(true); $('#gcplay').onclick = () => recalc(true);
    recalc(true);
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const nar = W < 640, N = rows.length - 1; cur = Math.min(N, cur + dt * 1.1);
      const k = Math.floor(cur), r = rows[k], r0 = rows[0];
      /* đồ thị thay đổi (kg) */
      const minY = Math.min(-2, Math.floor(Math.min(...rows.map(x => Math.min(x.W, x.F - r0.F, x.L - r0.L, x.G))) - 1)), maxY = Math.max(1, Math.ceil(Math.max(...rows.map(x => Math.max(x.W, x.F - r0.F, x.L - r0.L)))) + 1);
      const gx = nar ? 44 : 56, gy = 30, gw = nar ? W - gx - 16 : W * .6 - gx, gh = nar ? Hh * .5 : Hh - 80;
      const sh = rows.slice(0, k + 1).concat(cur > k && k < N ? [Object.fromEntries(Object.keys(r).map(q => [q, H.lerp(r[q], rows[k + 1][q], cur - k)]))] : []);
      const yt = []; for (let v = Math.ceil(minY / 2) * 2; v <= maxY; v += 2) yt.push(v);
      H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: N, y0: minY, y1: maxY, yt, xt: Array.from({ length: N / 4 + 1 }, (_, i) => [i * 4, 'tuần ' + i * 4]), ylab: 'Thay đổi so với ban đầu (kg)',
        bands: rows.length > 17 ? [] : [],
        marks: rows.length > 17 ? [{ x: 16, t: 'ăn lại như cũ', c: P.o }] : [],
        lines: [{ d: sh.map(x => [x.w, x.W]), c: P.ink, w: 3.2, t: 'Bàn cân' }, { d: sh.map(x => [x.w, x.F - r0.F]), c: P.yel, w: 3, t: 'Mỡ' }, { d: sh.map(x => [x.w, x.L - r0.L]), c: P.r, w: 2.6, t: 'Cơ, khối nạc' }, { d: sh.map(x => [x.w, x.G]), c: P.blue, w: 2, dash: [5, 4], t: 'Nước, glycogen' }] });
      /* bảng phân rã */
      const last = sh[sh.length - 1], dF = last.F - r0.F, dL = last.L - r0.L, dG = last.G, dW = last.W;
      const px = nar ? 16 : W * .64, py = nar ? gy + gh + 40 : 40, pw = nar ? W - 32 : W * .33;
      H.text(ctx, 'Tuần ' + vn(last.w, 0) + ': bàn cân ' + (dW <= 0 ? 'giảm ' : 'tăng ') + vn(Math.abs(dW), 1) + ' kg', px, py, P.ink, nar ? 14 : 16, 800);
      const parts = [['Mỡ', dF, P.yel], ['Cơ, khối nạc', dL, P.r], ['Nước, glycogen', dG, P.blue]], tot = parts.reduce((s, q) => s + Math.abs(q[1]), 0) || 1;
      let bx = px; parts.forEach(([n, v, c]) => { const w = pw * Math.abs(v) / tot; ctx.fillStyle = c; ctx.fillRect(bx, py + 12, Math.max(0, w - 2), 18); bx += w; });
      parts.forEach(([n, v, c], i) => { const y = py + 52 + i * 22; dot(ctx, px + 6, y - 4, 5, c); H.text(ctx, n + ': ' + (Math.abs(v) < .05 ? '' : v < 0 ? '−' : '+') + vn(Math.abs(v), 1) + ' kg', px + 18, y, P.ink, 13, 700); });
      const fatShare = dW < -.2 ? Math.round(-dF / -dW * 100) : null;
      const y2 = py + 52 + 3 * 22 + 6;
      if (fatShare != null) H.text(ctx, 'Phần mỡ trong số cân giảm: ' + fatShare + '%', px, y2, fatShare >= 75 ? P.g : fatShare >= 55 ? P.o : P.r, 13, 800);
      H.text(ctx, 'Tiêu hao lúc này: ' + vn(Math.round(last.TEE / 10) * 10, 0) + ' kcal/ngày', px, y2 + 22, P.mute, 12, 600);
      if (last.A > 40) H.text(ctx, 'Cơ thể “tiết kiệm” khoảng ' + vn(Math.round(last.A / 10) * 10, 0) + ' kcal/ngày', px, y2 + 42, P.o, 12, 700);
      if (dF < 0) H.text(ctx, 'Mỡ đã thở ra: khoảng ' + vn(-dF * .84, 1) + ' kg CO₂', px, y2 + 62, P.mute, 12, 600);
      /* lời bình */
      const o = opt(), msgs = [];
      if (o.d >= 800) msgs.push('<span style="color:var(--r)">Ăn bớt quá nhiều: cơ thể “tưởng có nạn đói”, tiết kiệm năng lượng và lấy cả cơ.</span>');
      if (o.c === 'cat') msgs.push('<span style="color:var(--o)">Cắt hết tinh bột: tuần đầu cân tụt nhanh chủ yếu là nước và glycogen; thiếu nguồn oxaloacetat, cơ dễ bị đem đi làm đường.</span>');
      if (+o.p < 1.2) msgs.push('<span>Đạm dưới 1,2 g/kg khi giảm cân: phần cơ mất đi lớn hơn.</span>');
      if (o.s >= 2 && +o.p >= 1.2) msgs.push('<span style="color:var(--g)">Đủ đạm và có tập sức mạnh: cơ được “nhắc” phải giữ lại, phần giảm chủ yếu là mỡ.</span>');
      if (o.reb && k > 16) msgs.push(last.W > rows[16].W + .3 ? '<span style="color:var(--r)">Ăn lại như cũ: tiêu hao đã thấp hơn lúc đầu (mất cơ, còn “tiết kiệm”), cân tăng lại, phần lớn thành mỡ.</span>' : '<span style="color:var(--g)">Ăn lại như cũ mà không tăng cân trở lại: cơ được giữ nên “lò đốt” vẫn như lúc đầu, cơ thể không phải “tiết kiệm”.</span>');
      readout(root, 'gcrd', msgs.join('') || '<span>Chỉnh các thanh để thấy phần mỡ, cơ, nước thay đổi thế nào.</span>');
    });
    return () => { stop(); cv.stop(); };
  }
});

window.HK_SIMPACE = Object.assign(window.HK_SIMPACE || {}, { krebs: .8, dotmo: .7, giamcan: 1 });
})();
