/* ================= Bản 18 (18/12/2026): bốn mô phỏng mới =================
   omegadoc – đọc nhãn dầu cá (0091, 0128, 0141, 0142) · muoian – muối ẩn trong một ngày ăn (0026, 0029, 0032, 0063, 0103)
   chuky – hai đường hormone trong chu kỳ 28 ngày (0052, 0125) · creatine – quả pin creatine khi chạy nước rút (0136)
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng). */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;
const chips = (key, label, items, on) => `<div class="sctl"><label>${label}</label><div class="row" role="group" aria-label="${label}">${items.map(([k, n]) => `<button class="chip ${k === on ? 'on' : ''}" type="button" data-${key}="${k}">${n}</button>`).join('')}</div></div>`;
const bindChips = (root, key, f) => root.querySelectorAll(`[data-${key}]`).forEach(b => b.onclick = () => { root.querySelectorAll(`[data-${key}]`).forEach(x => x.classList.toggle('on', x === b)); f(b.dataset[key]); });
const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN');

/* ---------------------------------------------------------------------------------------------
   1. Đọc nhãn dầu cá: trục năm tầng, phép chia và liều EPA + DHA mỗi ngày
   --------------------------------------------------------------------------------------------- */
const OMEGA_MAU = {
  tn: { n: 'Dầu cá tự nhiên', fat: 1000, fish: 1000, o3: 330, epa: 180, dha: 120, note: 'Ví dụ bác sĩ dùng ở số 91: 180 + 120 = 300 mg trên 1.000 mg tổng chất béo.' },
  ee: { n: 'Dầu cá cô đặc', fat: 1000, fish: 1000, o3: 720, epa: 400, dha: 200, note: 'Dầu cá đã cô đặc (dạng EE hoặc rTG): phép chia vượt 30%.' },
  cao: { n: 'Loại cô đặc cao', fat: 1100, fish: 1000, o3: 900, epa: 500, dha: 250, note: 'Hàm lượng cao, viên to hơn; số viên mỗi ngày ít hơn.' },
  thieu: { n: 'Nhãn thiếu số (số 142)', fat: 0, fish: 1055, o3: 650, epa: 0, dha: 310, note: 'Nhãn khán giả gửi ở số 142: có DHA 310, tổng omega-3 650, tổng dầu cá 1.055, nhưng không ghi EPA và không ghi tổng chất béo.' }
};
SIMS.push({
  id: 'omegadoc', dim: '2D', cat: 'Vi chất', title: 'Đọc nhãn dầu cá: trục năm tầng, phép chia và liều mỗi ngày',
  sub: 'Chọn một nhãn mẫu hoặc tự nhập số trên nhãn lọ của bạn. Mô phỏng vẽ lại trục năm tầng bác sĩ vẽ trên bảng (DHA, EPA, tổng omega-3, tổng dầu cá, tổng chất béo), làm phép chia (EPA + DHA) / tổng chất béo, rồi cộng ra lượng EPA + DHA bạn thật sự uống mỗi ngày.',
  y: [
    'Hai thứ “vàng” cần đọc trên nhãn là EPA và DHA; các omega-3 khác, các omega khác và phần chất béo còn lại là phần đi kèm (0128-MH01, 0142-MH02).',
    'Phép chia trên nhãn: (EPA + DHA) / tổng chất béo. Dầu cá tự nhiên chỉ ép ra thường cho tỉ lệ khoảng 30% trở xuống; cao hơn là dầu đã cô đặc (0091-TD01, 0091-TD02). Đây là cách đọc nhãn thực hành, không phải tiêu chuẩn chính thức (sổ đính chính số 0091, nhóm C).',
    'Sản phẩm Mỹ (Dietary Supplement) bắt buộc ghi Total Fat; sản phẩm châu Âu (Food Supplement) thường ghi Total Fish Oil. Có tổng dầu cá thì có thể chia thêm cách thứ hai (0142-MH03).',
    'Điều quyết định hiệu quả là tổng EPA + DHA mỗi ngày (mg/viên × số viên), không phải tỉ lệ. Phân tích gộp 71 thử nghiệm (Zhang và cộng sự, J Am Heart Assoc 2022, doi 10.1161/JAHA.121.025071): mức hạ huyết áp tốt nhất ở khoảng 2–3 g EPA + DHA mỗi ngày, tâm thu giảm trung bình khoảng 2,6 mmHg, tâm trương khoảng 1,6–1,8 mmHg; ở người tăng huyết áp, mỡ máu cao và người cao tuổi tác dụng rõ hơn.',
    'Omega-3 là thực phẩm bổ sung, không thay thuốc huyết áp hay thuốc mỡ máu. Liều từ 3 g mỗi ngày trở lên, người đang dùng thuốc chống đông, chống ngưng tập tiểu cầu hoặc sắp phẫu thuật cần hỏi bác sĩ; có rung nhĩ cần thận trọng với liều cao.'
  ],
  codes: ['0128-MH01', '0142-MH02', '0142-MH03', '0091-TD01', '0091-TD02', '0091-VC02', '0141-TD07', '0142-TD03'],
  kw: 'omega 3 dau ca epa dha total fat total fish oil nhan lo ti le tinh khiet vien rtg ee huyet ap mo mau trigly',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('om', 'Nhãn mẫu', Object.entries(OMEGA_MAU).map(([k, v]) => [k, v.n]), 'tn')}
      ${H.range('omf', 'Tổng chất béo (Total Fat) mỗi viên', 0, 1500, 10, 1000, 'mg')}${H.range('ome', 'EPA mỗi viên', 0, 800, 10, 180, 'mg')}${H.range('omd', 'DHA mỗi viên', 0, 600, 10, 120, 'mg')}${H.range('omn', 'Số viên mỗi ngày', 1, 6, 1, 2, 'viên')}</div>
      <div class="simread" id="omrd"></div><div class="simview" id="omvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#omvw'), W => W < 600 ? 1.5 : .3, 340, 640), ctx = cv.ctx;
    let L = Object.assign({}, OMEGA_MAU.tn), n = 2, key = 'tn', lastRd = '', show = 0;
    const setR = (id, v) => { const i = $('#' + id); i.value = v; i.dispatchEvent(new Event('input')); };
    bindChips(root, 'om', k => { key = k; L = Object.assign({}, OMEGA_MAU[k]); setR('omf', L.fat); setR('ome', L.epa); setR('omd', L.dha); show = 0; });
    H.bindRange(root, 'omf', 'mg', v => { L.fat = v; if (v && L.fish > v) L.fish = v; });
    H.bindRange(root, 'ome', 'mg', v => { L.epa = v; });
    H.bindRange(root, 'omd', 'mg', v => { L.dha = v; });
    H.bindRange(root, 'omn', 'viên', v => { n = v; });
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); show = Math.min(1, show + dt * .9);
      const nar = W < 600, pad = 16;
      const ed = L.epa + L.dha, o3 = Math.max(L.o3 || 0, ed), fish = Math.max(L.fish || 0, o3), fat = L.fat || 0;
      const top = Math.max(fat, fish, ed, 1);
      /* ---- trục năm tầng ---- */
      const ax = pad + (nar ? 0 : 6), aw = W - 2 * pad - (nar ? 0 : 12), ay = 40, rowH = nar ? 36 : 34;
      H.text(ctx, 'Trục năm tầng trên một viên (độ dài theo mg)', ax, ay - 16, P.mute, 12, 700);
      const rows = [
        ['DHA', L.dha, P.yel, 'vàng thứ nhất'], ['DHA + EPA', ed, P.o, 'hai thứ “vàng”'], ['Tổng omega-3', L.o3 ? o3 : null, P.g, 'thêm ALA, DPA…'],
        ['Tổng dầu cá (Total Fish Oil)', L.fish ? fish : null, P.blue, 'nhãn châu Âu'], ['Tổng chất béo (Total Fat)', fat || null, P.mute, 'nhãn Mỹ bắt buộc']];
      rows.forEach(([nm, v, c, note], i) => {
        const y = ay + i * rowH, tw = aw * (nar ? .78 : .62), bw = v == null ? 0 : Math.max(6, tw * v / top * show), bx = ax + (nar ? 0 : aw * .36);
        H.text(ctx, nm, nar ? ax : ax + aw * .34, y + (nar ? 2 : 15), P.ink, 12, 700, nar ? 'left' : 'right');
        const yy = nar ? y + 8 : y + 3;
        ctx.fillStyle = P.line; H.rrect(ctx, bx, yy, tw, 14, 7); ctx.fill();
        if (v == null || v === 0) { H.text(ctx, nm.startsWith('DHA +') && !L.epa ? 'EPA: nhãn không ghi' : 'nhãn không ghi', bx + 8, yy + 11, P.r, 11, 700); return; }
        ctx.fillStyle = c; ctx.globalAlpha = .85; H.rrect(ctx, bx, yy, bw, 14, 7); ctx.fill(); ctx.globalAlpha = 1;
        const lb = fmt(v) + ' mg' + (nar ? '' : ' · ' + note); ctx.font = '600 11px system-ui'; const lw = ctx.measureText(lb).width + 12;
        if (bx + bw + lw < bx + tw + (nar ? 0 : aw * .02)) H.text(ctx, lb, bx + bw + 6, yy + 11, P.ink, 11, 600); else H.text(ctx, lb, bx + bw - 8, yy + 11, '#fff', 11, 700, 'right');
      });
      /* ---- phép chia ---- */
      const py = ay + rows.length * rowH + (nar ? 22 : 18), ratio = fat ? ed / fat : null, ratio2 = L.fish ? ed / fish : null;
      const pw = nar ? aw : aw * .44;
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.line; ctx.lineWidth = 1; H.rrect(ctx, ax, py, pw, 92, 10); ctx.fill(); ctx.stroke();
      H.text(ctx, 'Phép chia trên nhãn', ax + 12, py + 20, P.mute, 12, 700);
      H.text(ctx, `(EPA + DHA) / Total Fat = ${fat ? fmt(ed) + ' / ' + fmt(fat) : 'thiếu số'}`, ax + 12, py + 42, P.ink, 13, 700);
      H.text(ctx, ratio == null ? 'Không chia được: nhãn thiếu tổng chất béo' : `= ${fmt(ratio * 100)}%  ${ratio <= .3 ? '→ mức dầu cá tự nhiên' : '→ dầu đã cô đặc'}`, ax + 12, py + 62, ratio == null ? P.r : ratio <= .3 ? P.g : P.o, 13, 800);
      if (ratio2 != null) H.text(ctx, `Cách hai: (EPA + DHA) / Total Fish Oil = ${fmt(ratio2 * 100)}%`, ax + 12, py + 82, P.mute, 11, 600);
      /* ---- liều mỗi ngày trên trục 0–5 g ---- */
      const dx = nar ? ax : ax + pw + 24, dy = nar ? py + 116 : py, dw = nar ? aw : aw - pw - 24, day = ed * n / 1000;
      H.text(ctx, `EPA + DHA mỗi ngày: ${fmt(ed)} mg × ${n} viên = ${fmt(day, 2)} g`, dx, dy + 14, P.ink, 13, 800);
      const gx = dx + 4, gw = dw - 12, gy = dy + 36, X = g => gx + gw * Math.min(g, 5) / 5;
      [[0, 1, P.line, nar ? '' : 'dưới 1 g'], [1, 2, P.o2, ''], [2, 3, P.g2, nar ? '2–3 g' : '2–3 g: hạ HA tốt nhất'], [3, 5, P.r2, nar ? 'hỏi bác sĩ' : 'trên 3 g: hỏi bác sĩ']].forEach(([a, b, c, t]) => {
        ctx.fillStyle = c; ctx.fillRect(X(a), gy, X(b) - X(a), 18); if (t) H.text(ctx, t, (X(a) + X(b)) / 2, gy + 34, P.mute, 10.5, 600, 'center'); });
      for (let g = 0; g <= 5; g++) H.text(ctx, g + ' g', X(g), gy - 4, P.mute, 10.5, 600, 'center');
      const mx = X(day * show); ctx.fillStyle = P.ink; ctx.beginPath(); ctx.moveTo(mx, gy + 20); ctx.lineTo(mx - 6, gy + 30); ctx.lineTo(mx + 6, gy + 30); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(mx, gy - 2); ctx.lineTo(mx, gy + 20); ctx.stroke();
      const eff = day >= 2 && day <= 3.2 ? 'Vùng phân tích gộp ghi nhận hạ trung bình khoảng 2,6 / 1,7 mmHg.' : day < 1 ? 'Liều này hợp để duy trì; với mục tiêu huyết áp, các thử nghiệm dùng 2–3 g.' : day < 2 ? 'Có tác dụng nhỏ; 2–3 g mỗi ngày cho mức hạ rõ hơn.' : 'Liều cao: chỉ dùng khi bác sĩ chỉ định (ví dụ hạ triglycerid).';
      H.text(ctx, eff, dx, gy + 56, day > 3.2 ? P.r : P.mute, 11.5, 600);
      const vien = ed ? Math.ceil(2000 / ed) : null;
      H.text(ctx, vien ? `Cần khoảng ${vien} viên loại này để đủ 2 g EPA + DHA.` : 'Chưa có EPA + DHA để tính.', dx, gy + 74, P.ink, 11.5, 700);
      const rd = `<span>${OMEGA_MAU[key] ? OMEGA_MAU[key].note : ''}</span>` + (!L.epa || !fat ? '<span style="color:var(--r)">Nhãn thiếu EPA hoặc Total Fat: chưa đủ dữ liệu để đánh giá, nên hỏi lại nơi bán hoặc chọn sản phẩm ghi đủ.</span>' : '') +
        `<span>Mỗi ngày bạn uống <b>${fmt(day, 2)} g EPA + DHA</b>${ratio != null ? `, tỉ lệ trên nhãn <b>${fmt(ratio * 100)}%</b>` : ''}.</span>`;
      if (rd !== lastRd) { $('#omrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   2. Muối ẩn trong một ngày ăn
   Lượng muối mỗi món là ước tính trung bình cho một khẩu phần thường gặp (muối = natri × 2,54), mỗi nơi nấu một khác.
   --------------------------------------------------------------------------------------------- */
const MUOI = [
  ['mam', 'Nước mắm nguyên chất, 1 thìa cà phê', 1.2, 'nêm'], ['muoi', 'Muối hạt, 1 nhúm (khoảng 1 g)', 1, 'nêm'], ['nem', 'Hạt nêm, 1 thìa cà phê', 2, 'nêm'],
  ['bn', 'Bột ngọt, 1 thìa cà phê (3 g)', .95, 'nêm'], ['xi', 'Xì dầu, 1 thìa canh', 2.3, 'nêm'],
  ['pho', 'Bát phở, bún bò ăn ngoài (cả nước dùng)', 5, 'món'], ['mi', 'Gói mì ăn liền kèm gói gia vị', 4.5, 'món'], ['bm', 'Ổ bánh mì pa tê, giò chả', 2.5, 'món'],
  ['gio', 'Giò lụa, chả, xúc xích 100 g', 2, 'món'], ['dua', 'Bát nhỏ dưa, cà muối', 2.5, 'món'], ['ca', 'Cá khô, mắm tép, ruốc 1 thìa', 1.5, 'món'], ['com', 'Một bữa cơm nhà nêm vừa (canh, rau, mặn)', 2, 'món']
];
SIMS.push({
  id: 'muoian', dim: '2D', cat: 'Ăn uống', title: 'Muối ẩn trong một ngày ăn: bao nhiêu thì vượt 5 g?',
  sub: 'Bấm + và − để ghép một ngày ăn của bạn. Cột muối dâng lên theo từng món; vạch xanh là 5 g mà Tổ chức Y tế Thế giới khuyến cáo (khoảng một thìa cà phê). Bên phải là mức huyết áp có thể giảm nếu bạn kéo lượng muối về 5 g, theo phân tích gộp các thử nghiệm giảm muối.',
  y: [
    'Người lớn ăn không quá 5 g muối mỗi ngày, khoảng một thìa cà phê, tính cả muối trong nước mắm, bột nêm (0026-MA02, 0032-MA07).',
    'Bột ngọt là mononatri glutamat: khoảng 1/3 khối lượng quy ra muối là “muối ẩn” (0029-MA06). Đúng theo hoá học: natri chiếm khoảng 12% bột ngọt, quy ra muối ăn khoảng 31%. Hạt nêm, nước cốt gà thì phần lớn là muối (0029-TD01).',
    'Dưa, cà muối nhiều muối; người tăng huyết áp, bệnh thận nên ăn ít (0063-MA03).',
    'Người Việt Nam trưởng thành ăn trung bình 9,4 g muối mỗi ngày năm 2015 và 8,1 g năm 2020 theo điều tra STEPS (Lan và cộng sự, Int J Public Health 2025, doi 10.3389/ijph.2025.1608065): vẫn gần gấp rưỡi mức khuyến cáo.',
    'Giảm khoảng 4,4 g muối mỗi ngày trong ít nhất 4 tuần làm huyết áp giảm trung bình 5,4 / 2,8 mmHg ở người tăng huyết áp và 2,4 / 1,0 mmHg ở người huyết áp bình thường (He, Li, MacGregor, BMJ 2013, doi 10.1136/bmj.f1325). Mô phỏng tính theo tỉ lệ đó và chỉ trong khoảng giảm đến 6 g mà các thử nghiệm đã đo.',
    'Thay muối bằng vị chua (giấm, chanh, me), thảo mộc, ăn nhiều rau quả giàu kali (0026-MA02). Người bệnh thận mạn hoặc đang dùng thuốc giữ kali không tự dùng muối kali thay muối ăn khi chưa hỏi bác sĩ.'
  ],
  codes: ['0026-MA02', '0029-MA06', '0029-TD01', '0029-MA05', '0032-MA07', '0063-MA03', '0103-VD01'],
  kw: 'muoi an man natri huyet ap cao nuoc mam bot ngot hat nem mi chinh pho mi tom dua muoi gio cha 5 gam kali',
  build(root, P) {
    const MAU = { mam: 1, pho: 1, com: 1 }, cnt = Object.assign({}, MAU);
    root.innerHTML = `<div class="simctl">${chips('mtha', 'Bạn thuộc nhóm', [['0', 'Huyết áp bình thường'], ['1', 'Đang tăng huyết áp']], '1')}
      <div class="sctl"><button class="btn ghost sm" type="button" id="mreset">Ngày ăn mẫu</button> <button class="btn ghost sm" type="button" id="mclear">Xoá hết</button></div></div>
      <div class="mlist" id="mlist" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:6px;margin:8px 0">${MUOI.map(([k, n, g]) => `<div style="display:flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:10px;padding:4px 8px"><button class="btn ghost sm" type="button" data-mm="${k}" aria-label="Bớt ${n}">−</button><b id="mc_${k}" style="min-width:1.4em;text-align:center">0</b><button class="btn ghost sm" type="button" data-mp="${k}" aria-label="Thêm ${n}">+</button><span style="font-size:13px;line-height:1.25">${n} <span class="note">≈ ${fmt(g, 1)} g</span></span></div>`).join('')}</div>
      <div class="simread" id="mrd"></div><div class="simview" id="mvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#mvw'), W => W < 600 ? .95 : .44, 300, 460), ctx = cv.ctx;
    let tha = 1, shown = 0, lastRd = '';
    const sync = () => MUOI.forEach(([k]) => { $('#mc_' + k).textContent = cnt[k] || 0; });
    root.querySelectorAll('[data-mp]').forEach(b => b.onclick = () => { const k = b.dataset.mp; cnt[k] = Math.min(9, (cnt[k] || 0) + 1); sync(); });
    root.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { const k = b.dataset.mm; cnt[k] = Math.max(0, (cnt[k] || 0) - 1); sync(); });
    $('#mreset').onclick = () => { Object.keys(cnt).forEach(k => delete cnt[k]); Object.assign(cnt, MAU); sync(); };
    $('#mclear').onclick = () => { Object.keys(cnt).forEach(k => delete cnt[k]); sync(); };
    bindChips(root, 'mtha', v => { tha = +v; });
    sync();
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const items = MUOI.filter(([k]) => cnt[k]).map(([k, n, g]) => ({ k, n, g: g * cnt[k], c: cnt[k] }));
      const total = items.reduce((s, x) => s + x.g, 0); shown = H.lerp(shown, total, Math.min(1, dt * 3));
      const nar = W < 600, top = Math.max(12, Math.ceil(total / 2) * 2 + 2);
      /* cột muối xếp chồng */
      const cx = nar ? 30 : 46, cw = nar ? Math.min(110, W * .3) : 130, cy = 26, ch = Hh - 64, Y = g => cy + ch - ch * g / top;
      ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.strokeRect(cx, cy, cw, ch);
      for (let g = 0; g <= top; g += 2) H.text(ctx, g + ' g', cx - 6, Y(g) + 4, P.mute, 10.5, 600, 'right');
      const cols = [P.o, P.yel, P.blue, P.purple, P.g, P.r];
      let acc = 0; const k0 = shown / Math.max(total, .001);
      items.forEach((x, i) => { const h0 = Y(acc * k0), h1 = Y((acc + x.g) * k0); ctx.fillStyle = cols[i % cols.length]; ctx.globalAlpha = .75; ctx.fillRect(cx + 1, h1, cw - 2, h0 - h1); ctx.globalAlpha = 1;
        if (h0 - h1 > 13) H.text(ctx, fmt(x.g, 1) + ' g', cx + cw / 2, (h0 + h1) / 2 + 4, P.ink, 11, 700, 'center'); acc += x.g; });
      [[5, P.g, 'khuyến cáo 5 g'], [8.1, P.o, 'trung bình người Việt 8,1 g (2020)']].forEach(([g, c, t]) => { if (g > top) return; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.moveTo(cx - 4, Y(g)); ctx.lineTo(cx + cw + 8, Y(g)); ctx.stroke(); ctx.setLineDash([]); H.text(ctx, t, cx + cw + 12, Y(g) + 4, c, 11, 700); });
      H.text(ctx, 'Tổng: ' + fmt(shown, 1) + ' g muối', cx, Hh - 14, total > 5 ? P.r : P.g, 14, 800);
      /* hiệu quả nếu giảm về 5 g */
      const rx = nar ? cx + cw + 12 : cx + cw + 230, rw = W - rx - 14, ry = nar ? cy + ch * .45 : cy + 10;
      if (rw > 120) {
        const giam = Math.max(0, total - 5), dung = Math.min(giam, 6), s = dung / 4.4;
        const sys = s * (tha ? 5.39 : 2.42), dia = s * (tha ? 2.82 : 1.0);
        H.text(ctx, giam > 0 ? `Nếu bớt ${fmt(giam, 1)} g để về 5 g:` : 'Đã ở mức khuyến cáo', rx, ry + 4, P.ink, 13, 800);
        if (giam > 0) {
          const bw = rw - 10, bar = (lbl, v, mx, c, y) => { H.text(ctx, lbl, rx, y, P.mute, 11.5, 700); ctx.fillStyle = P.line; H.rrect(ctx, rx, y + 6, bw, 14, 7); ctx.fill(); ctx.fillStyle = c; H.rrect(ctx, rx, y + 6, Math.max(6, bw * v / mx), 14, 7); ctx.fill(); H.text(ctx, '−' + fmt(v, 1) + ' mmHg', rx + bw, y, c, 12, 800, 'right'); };
          bar('Huyết áp tâm thu (số trên)', sys, 9, P.g, ry + 30); bar('Huyết áp tâm trương (số dưới)', dia, 9, P.blue, ry + 66);
          H.text(ctx, giam > 6 ? 'Phần bớt quá 6 g ngoài khoảng các thử nghiệm đã đo nên không tính thêm.' : 'Ước tính trung bình từ thử nghiệm ≥ 4 tuần; mỗi người một khác.', rx, ry + 104, P.mute, 11, 600);
        }
      }
      const thuPham = items.slice().sort((a, b) => b.g - a.g)[0];
      const rd = `<span>Tổng muối hôm nay: <b>${fmt(total, 1)} g</b> (${fmt(total / 5 * 100)}% mức khuyến cáo).</span>` + (thuPham && total > 5 ? `<span>Góp nhiều nhất: <b>${thuPham.n}</b> (${fmt(thuPham.g, 1)} g).</span>` : '') +
        (cnt.bn ? `<span>Bột ngọt: ${cnt.bn} thìa ≈ ${fmt(.95 * cnt.bn, 1)} g muối ẩn.</span>` : '') + (cnt.pho ? '<span>Mẹo: để lại nửa bát nước dùng là bớt được khoảng một nửa lượng muối của bát phở, bún.</span>' : '');
      if (rd !== lastRd) { $('#mrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   3. Hai đường hormone trong chu kỳ 28 ngày (vẽ theo sinh lý chuẩn, có thể bật hình sin giản lược như trên bảng)
   Đơn vị tương đối (0–1): estradiol hai đỉnh (ngày 13 và ~21), progesteron đỉnh ~21, LH vọt ngày 13–14.
   --------------------------------------------------------------------------------------------- */
const g = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
const E2 = d => .12 + .88 * g(d, 13, 2.2) + .45 * g(d, 21.5, 3.2) - .05 * g(d, 15, 1);
const PRG = d => .04 + .96 * g(d, 21.5, 3.6) / (1 + Math.exp(-(d - 14.5) * 1.6));
const LH = d => .1 + .9 * g(d, 13.6, .7);
const NOIMAC = d => d <= 5 ? 4 - 2.2 * (d - 1) / 4 : d <= 14 ? 1.8 + 8.2 * (d - 5) / 9 : Math.min(13, 10 + 3 * (d - 14) / 7) - (d > 26 ? (d - 26) * 1.4 : 0);
const PHA = d => d <= 5 ? ['Hành kinh', 'Estrogen và progesteron đều thấp: lớp nội mạc cũ bong ra.'] : d < 13 ? ['Pha nang noãn', 'Nang trứng lớn dần và tiết estrogen: nội mạc dày lên, chất nhầy cổ tử cung trong dần.'] : d < 15.5 ? ['Rụng trứng', 'Estrogen lên đỉnh kích hoạt cơn vọt LH; khoảng 1–1,5 ngày sau trứng rụng.'] : d < 25 ? ['Pha hoàng thể', 'Thể vàng tiết nhiều progesteron (và estrogen đỉnh thứ hai): nội mạc “chín” chờ phôi, thân nhiệt nền nhích lên 0,3–0,5 °C.'] : ['Cuối chu kỳ', 'Không có thai, thể vàng thoái hoá: hai hormone cùng rơi, sắp hành kinh.'];
SIMS.push({
  id: 'chuky', dim: '2D', cat: 'Nội tiết', title: 'Hai đường hormone trong chu kỳ 28 ngày: estrogen và progesteron',
  sub: 'Kéo ngày hoặc bấm Chạy để đi hết một chu kỳ. Đồ thị vẽ estrogen, progesteron và cơn vọt LH theo sinh lý; bên dưới là lớp nội mạc tử cung dày lên rồi bong ra. Bật “Hình sin trên bảng” để so với cách vẽ giản lược trong chương trình.',
  y: [
    'Chu kỳ tạm tính 28 ngày, ngày 1 là ngày đầu hành kinh; estrogen tăng dần đến khoảng giữa chu kỳ rồi giảm (0125-MH03, 0052-MH02).',
    'Trên sóng, đường estrogen được vẽ như hình sin đỉnh ngày 14, còn progesteron vẽ ngược lại. Theo sinh lý chuẩn: estrogen có đỉnh cao ngay trước rụng trứng (ngày 12–13) và đỉnh thứ hai thấp hơn quanh ngày 21; progesteron thấp suốt nửa đầu, chỉ tăng sau rụng trứng, đỉnh quanh ngày 21 (ghi chú biên tập 0125-MH03, Góp ý số 0052 điểm 5).',
    'Estrogen là “cô em” lo xây đắp: làm dày nội mạc, giữ xương, mạch máu mềm mại; ở gan, estrogen làm mật bão hoà cholesterol hơn, progesteron làm túi mật co bóp chậm: một lý do phụ nữ hay bị sỏi túi mật hơn (0052-NT02, 0125-LH04).',
    'Sau rụng trứng progesteron làm thân nhiệt nền nhích lên khoảng 0,3–0,5 °C; đây cũng là lúc nhiều người thấy tay chân dễ lạnh hơn (xem mô phỏng Lạnh tay chân).',
    'Chu kỳ thật dài 21–35 ngày đều là bình thường; ngày rụng trứng xê dịch theo độ dài chu kỳ. Đồ thị dùng đơn vị tương đối để thấy hình dạng, không dùng để tính ngày tránh thai hay xem kết quả xét nghiệm.'
  ],
  codes: ['0125-MH03', '0052-MH02', '0125-MH02', '0125-LH04', '0052-NT02'],
  kw: 'estrogen progesteron estradiol chu ky kinh nguyet 28 ngay rung trung LH noi mac tu cung hoang the nang noan than nhiet soi tui mat',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('ckd', 'Ngày trong chu kỳ', 1, 28, .5, 3, '')}<div class="sctl"><button class="btn sm" id="ckgo" type="button">Chạy</button></div>${H.toggle('cksin', 'Hình sin trên bảng (giản lược)', false)}${H.toggle('cklh', 'Hiện cơn vọt LH', true)}</div>
      <div class="simread" id="ckrd"></div><div class="simview" id="ckvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#ckvw'), W => W < 600 ? 1.1 : .42, 330, 500), ctx = cv.ctx;
    let day = 3, run = false, lastRd = '';
    const getD = H.bindRange(root, 'ckd', '', v => { day = v; }, v => 'ngày ' + fmt(v, 1));
    $('#ckgo').onclick = () => { run = !run; $('#ckgo').textContent = run ? 'Dừng' : 'Chạy'; if (run && day >= 28) day = 1; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      if (run) { day += dt * 2.2; if (day > 28) { day = 28; run = false; $('#ckgo').textContent = 'Chạy'; } const i = $('#ckd'); i.value = day; $('#ckdo').textContent = 'ngày ' + fmt(day, 1); }
      const sin = $('#cksin').checked, lh = $('#cklh').checked, nar = W < 600;
      const gx = 44, gw = W - 60, gy = 26, gh = (Hh - 30) * .58;
      const line = f => { const d = []; for (let x = 1; x <= 28; x += .25) d.push([x, f(x)]); return d; };
      const lines = [{ d: line(E2), c: P.o, w: 3 }, { d: line(PRG), c: P.purple, w: 3 }];
      if (lh) lines.push({ d: line(LH), c: P.blue, w: 1.8, dash: [5, 4] });
      if (sin) { lines.push({ d: line(x => .5 - .42 * Math.cos(2 * Math.PI * (x - 1) / 26)), c: P.o, w: 1.5, dash: [2, 5] }); lines.push({ d: line(x => .5 + .42 * Math.cos(2 * Math.PI * (x - 1) / 26)), c: P.purple, w: 1.5, dash: [2, 5] }); }
      const ch = H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 1, x1: 28, y0: 0, y1: 1.08, ylab: 'nồng độ (tương đối)', xt: [[1, '1'], [5, '5'], [10, '10'], [14, '14'], [21, '21'], [28, '28']],
        bands: [{ lo: 0, hi: 1.08, c: 'rgba(0,0,0,0)' }], lines, marks: [{ x: 14, c: P.mute, t: 'rụng trứng' }] });
      if (lh) H.text(ctx, 'LH', ch.X(13.6) + 6, ch.Y(.96), P.blue, 11, 700);
      [['estrogen', P.o], ['progesteron', P.purple]].concat(lh ? [['LH (nét đứt)', P.blue]] : []).forEach(([t, c], i) => { const lx = nar ? gx + 8 : gx + gw - 120, ly = gy + (nar ? 14 : 30) + i * 17; ctx.fillStyle = c; ctx.fillRect(lx, ly - 8, 14, 4); H.text(ctx, t, lx + 20, ly - 3, c, 11.5, 700); });
      if (sin) H.text(ctx, 'chấm chấm: hình sin trên bảng', nar ? gx + 8 : gx + gw - 120, gy + (nar ? 70 : 86), P.mute, 11, 600);
      const x = ch.X(day); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + gh); ctx.stroke();
      [[E2(day), P.o], [PRG(day), P.purple]].forEach(([v, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, ch.Y(v), 5, 0, 7); ctx.fill(); });
      /* nội mạc tử cung theo ngày */
      const uy = gy + gh + 30, uh = Hh - uy - 8;
      H.text(ctx, 'Nội mạc tử cung', gx, uy - 6, P.mute, 11, 700);
      for (let d = 1; d <= 28; d += .5) { const th = NOIMAC(d) / 13 * uh * .9, xx = ch.X(d); ctx.fillStyle = d <= 5 ? P.r : d < 14 ? P.o : P.purple; ctx.globalAlpha = Math.abs(d - day) < .3 ? .95 : .35; ctx.fillRect(xx - gw / 112, uy + uh - th, gw / 56 + .5, th); }
      ctx.globalAlpha = 1;
      const th = NOIMAC(day); H.text(ctx, `${fmt(Math.max(1, th), 0)} mm`, Math.min(x + 8, gx + gw - 40), uy + 12, P.ink, 12, 800);
      const [ten, ly] = PHA(day);
      const rd = `<span>Ngày <b>${fmt(day, 1)}</b>: <b>${ten}</b>.</span><span>${ly}</span>${sin ? '<span>Hình sin trên bảng giúp nhớ “lên rồi xuống”, nhưng progesteron thật không cao ở đầu chu kỳ và estrogen có hai đỉnh.</span>' : ''}`;
      if (rd !== lastRd) { $('#ckrd').innerHTML = rd; lastRd = rd; }
      void nar; void getD;
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   4. Quả pin creatine: xả khi chạy nước rút, sạc lại khi nghỉ
   Mô hình đơn giản: kho phosphocreatine (PCr) cạn trong ~10 giây gắng sức tối đa, hồi phục theo hàm mũ (nửa thời gian ~30–40 giây);
   nạp creatine làm tổng creatine trong cơ tăng khoảng 20% (Harris 1992, Hultman 1996), người ăn chay có kho thấp hơn.
   --------------------------------------------------------------------------------------------- */
SIMS.push({
  id: 'creatine', dim: '2D', cat: 'Năng lượng tế bào', title: 'Quả pin creatine: xả khi chạy nước rút, sạc lại khi nghỉ',
  sub: 'Bấm “Chạy hết sức” để xem quả pin phosphocreatine trong cơ xả điện giữ cho ATP gần như không đổi, rồi bấm “Nghỉ” để thấy anh kỹ sư CK (creatine kinase) sạc pin trở lại. Đổi kho creatine để so người ăn chay, người bình thường và người đã nạp creatine.',
  y: [
    'Creatine là “quả pin dự phòng”: khi gắn thêm gốc phosphat nó thành phosphocreatine, tức pin đã sạc; ATP là “đồng tiền”, ADP là “đồng tiền rách” (0136-MH02, 0136-LH01).',
    'Anh kỹ sư sạc pin là CK (creatine kinase): lúc thừa ATP thì sạc creatine thành phosphocreatine; lúc gắng sức, phản ứng chạy ngược, phosphocreatine trả phosphat cho ADP để có ATP ngay tức khắc (0136-LH06). Đúng với sinh hoá: đây là hệ cung cấp năng lượng nhanh nhất, chủ lực trong khoảng 10 giây đầu, sau đó đường phân và ti thể gánh tiếp.',
    'Khoảng 95% creatine của cơ thể nằm trong cơ, phần còn lại ở não, tim và các mô khác; lúc nghỉ khoảng 2/3 ở dạng đã sạc (0136-LH04).',
    'Cơ thể tự tổng hợp creatine qua thận, tuỵ (bước một) và gan (bước hai, methionine gắn CH₃), ngoài ra lấy từ thịt cá; người ăn chay có kho thấp hơn (0136-MH01, 0136-MA01). Uống creatine monohydrat làm tổng creatine trong cơ tăng khoảng 20%, rõ nhất ở người có kho thấp.',
    'Người đang uống creatine thì creatinine máu có thể tăng nhẹ mà không phải suy thận: báo bác sĩ khi xét nghiệm, có thể đo thêm cystatin C (sổ đính chính số 0136). Người có bệnh thận cần hỏi bác sĩ trước khi dùng.'
  ],
  codes: ['0136-MH02', '0136-MH01', '0136-LH01', '0136-LH04', '0136-LH06', '0136-VC01', '0136-XN02'],
  kw: 'creatine phosphocreatine pin du phong ATP ADP creatine kinase chay nuoc rut 100 met teo co an chay creatinine monohydrat',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('crk', 'Kho creatine trong cơ', [['chay', 'Ăn chay (thấp)'], ['tb', 'Bình thường'], ['nap', 'Đã nạp creatine (+20%)']], 'tb')}
      <div class="sctl"><button class="btn sm" id="crrun" type="button">Chạy hết sức</button> <button class="btn ghost sm" id="crrest" type="button">Nghỉ</button></div></div>
      <div class="simread" id="crrd"></div><div class="simview" id="crvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#crvw'), W => W < 600 ? 1.25 : .36, 330, 520), ctx = cv.ctx;
    const KHO = { chay: .82, tb: 1, nap: 1.2 };
    let kho = 1, pcr = 2 / 3, mode = 'rest', t = 120, tRun = 0, hist = [], lastRd = '', sparks = [];
    const fill0 = () => { hist = []; for (let i = 0; i <= 120; i += 2) hist.push([i, pcr / 1.2, 'rest']); t = 120; }; fill0();
    bindChips(root, 'crk', k => { kho = KHO[k]; pcr = kho * 2 / 3; mode = 'rest'; fill0(); });
    $('#crrun').onclick = () => { mode = 'run'; tRun = 0; };
    $('#crrest').onclick = () => { mode = 'rest'; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const s = dt * 4; t += s;                                   // 1 giây thật ≈ 4 giây mô phỏng
      const cap = kho;                                            // dung lượng tối đa (tương đối)
      let atp = .97;
      if (mode === 'run') {
        tRun += s;
        pcr = Math.max(0, pcr - s * .067);                        // cạn từ mức nghỉ (2/3 sức chứa) sau khoảng 10 giây × kho
        atp = pcr > .08 * cap ? .97 : H.clamp(.97 - (tRun - 10 * cap) * .01, .72, .97);
        if (pcr <= 0 && tRun > 10 * cap + 3) mode = 'tired';
        if (Math.random() < .5) sparks.push({ k: 0, d: -1 });
      } else {
        const tau = 45;                                           // nửa thời gian hồi khoảng 30 giây
        pcr += (cap * 2 / 3 - pcr) * (1 - Math.exp(-s / tau)); if (mode === 'tired') atp = .85;
        if (pcr > cap * .55 && mode === 'tired') mode = 'rest';
        if (Math.random() < .25) sparks.push({ k: 0, d: 1 });
      }
      hist.push([t, pcr / 1.2, mode]); hist = hist.filter(h => h[0] > t - 120);
      const nar = W < 600;
      /* quả pin */
      const bx = nar ? 20 : 30, by = 34, bw = nar ? W * .38 : W * .22, bh = nar ? 120 : Hh * .62;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 3; H.rrect(ctx, bx, by, bw, bh, 12); ctx.stroke(); ctx.fillStyle = P.ink; ctx.fillRect(bx + bw * .35, by - 9, bw * .3, 9);
      const lv = H.clamp(pcr / 1.2, 0, 1), capLv = cap / 1.2;
      ctx.fillStyle = P.line; ctx.fillRect(bx + 4, by + 4 + (bh - 8) * (1 - capLv), bw - 8, (bh - 8) * capLv);
      ctx.fillStyle = lv > .35 ? P.g : lv > .15 ? P.o : P.r; ctx.fillRect(bx + 4, by + 4 + (bh - 8) * (1 - lv), bw - 8, (bh - 8) * lv);
      H.text(ctx, 'phosphocreatine', bx + bw / 2, by + bh + 18, P.mute, 11.5, 700, 'center');
      H.text(ctx, fmt(pcr / cap * 100) + '% sức chứa', bx + bw / 2, by + bh / 2 + 5, P.ink, 14, 800, 'center');
      H.text(ctx, 'vỏ màu xám: sức chứa theo kho creatine', bx, by + bh + 34, P.mute, 10.5, 600);
      /* ATP – đồng tiền */
      const ax = bx + bw + (nar ? 20 : 40), ay = by + 16;
      H.text(ctx, 'ATP trong cơ (đồng tiền)', ax, ay, P.mute, 11.5, 700);
      ctx.fillStyle = P.line; H.rrect(ctx, ax, ay + 8, nar ? W - ax - 16 : 160, 14, 7); ctx.fill(); ctx.fillStyle = atp > .9 ? P.yel : P.o; H.rrect(ctx, ax, ay + 8, (nar ? W - ax - 16 : 160) * atp, 14, 7); ctx.fill();
      H.text(ctx, fmt(atp * 100) + '%', ax + (nar ? W - ax - 16 : 160) + (nar ? -4 : 8), ay + 20, P.ink, 12, 700, nar ? 'right' : 'left');
      H.text(ctx, mode === 'run' ? 'CK: PCr + ADP → creatine + ATP (xả pin)' : mode === 'tired' ? 'Pin cạn: phải chậm lại, cơ mỏi' : 'CK: creatine + ATP → PCr + ADP (sạc pin)', nar ? bx : ax, nar ? by + bh + 56 : ay + 46, mode === 'run' ? P.o : mode === 'tired' ? P.r : P.g, 12, 700);
      sparks.forEach(p => p.k += dt * 1.4); sparks = sparks.filter(p => p.k < 1);
      sparks.forEach(p => { const x0 = bx + bw + 4, x1 = ax - 4, xx = p.d < 0 ? H.lerp(x0, x1, p.k) : H.lerp(x1, x0, p.k), yy = by + 24; ctx.fillStyle = p.d < 0 ? P.yel : P.g; ctx.globalAlpha = 1 - p.k; ctx.beginPath(); ctx.arc(xx, yy, 2.6, 0, 7); ctx.fill(); ctx.globalAlpha = 1; });
      /* đồ thị 2 phút gần nhất */
      const gx = nar ? bx + 30 : ax + 10, gy = nar ? by + bh + 90 : ay + 76, gw = W - gx - 16, gh = Math.max(80, (nar ? Hh - gy - 26 : by + bh - gy));
      if (gw > 120) {
        const d = hist.map(h => [h[0] - t + 120, h[1]]);
        hist.forEach(h => { if (h[2] === 'run') { ctx.fillStyle = P.o2; ctx.fillRect(gx + (h[0] - t + 120) / 120 * gw - 1.5, gy, 4, gh); } });
        H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: 120, y0: 0, y1: 1, yt: [0, 1], ylab: 'mức pin (2 phút gần nhất; nền cam: lúc chạy)', xt: [[0, '−120 s'], [60, '−60 s'], [120, 'bây giờ']], lines: [{ d, c: P.g, w: 2.5 }] });
      }
      const rd = `<span>${mode === 'run' ? `Đang chạy hết sức: giây thứ <b>${fmt(tRun)}</b>. ATP gần như không đổi vì pin đang xả bù.` : mode === 'tired' ? 'Pin gần cạn sau khoảng 10–15 giây: cơ phải chuyển sang đường phân và ti thể, tốc độ giảm.' : 'Đang nghỉ: ti thể làm ra ATP, CK dùng ATP dư để sạc pin; khoảng 30 giây hồi được một nửa, vài phút gần đầy.'}</span>` +
        `<span>Kho creatine: <b>${kho < 1 ? 'thấp (ăn chay)' : kho > 1 ? 'đã nạp, cao hơn khoảng 20%' : 'bình thường'}</b>: pin to hơn thì chạy được lâu hơn vài giây và sạc lại nhanh hơn giữa các lượt.</span>`;
      if (rd !== lastRd) { $('#crrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

window.HK_SIMPACE = Object.assign(window.HK_SIMPACE || {}, { omegadoc: .8, muoian: .8, chuky: .6, creatine: .6 });
})();
