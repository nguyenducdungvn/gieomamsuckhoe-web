/* ================= Bản 19 (26/12/2026): bốn mô phỏng của số 0146 =================
   dopamin – con sóng phim AI và năm đỉnh núi phim truyền thống (0146-MH08, MH09) · khosat – hiến máu và nhà kho sắt (0146-YT05, MH07)
   neuron – bể nước, chiếc van và ba người gác cửa AND, OR, NOT (0146-MH01, MH02) · xuongnui – người bịt mắt xuống núi (0146-MH03)
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng). */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;
const chips = (key, label, items, on) => `<div class="sctl"><label>${label}</label><div class="row" role="group" aria-label="${label}">${items.map(([k, n]) => `<button class="chip ${k === on ? 'on' : ''}" type="button" data-${key}="${k}">${n}</button>`).join('')}</div></div>`;
const bindChips = (root, key, f) => root.querySelectorAll(`[data-${key}]`).forEach(b => b.onclick = () => { root.querySelectorAll(`[data-${key}]`).forEach(x => x.classList.toggle('on', x === b)); f(b.dataset[key]); });
const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN');
/* dòng chữ tự xuống hàng trong khung vẽ; trả về y của dòng cuối */
const para = (ctx, s, x, y, w, col, size, weight, lh) => {
  ctx.font = `${weight || 500} ${size || 12}px "Be Vietnam Pro",system-ui,sans-serif`;
  let line = ''; const out = [];
  s.split(' ').forEach(t => { const n = line ? line + ' ' + t : t; if (ctx.measureText(n).width > w && line) { out.push(line); line = t; } else line = n; }); out.push(line);
  out.forEach((l, i) => H.text(ctx, l, x, y + i * (lh || size * 1.4), col, size, weight)); return y + (out.length - 1) * (lh || size * 1.4);
};

/* ---------------------------------------------------------------------------------------------
   1. Hai đường kích thích trong một giờ xem phim (hình minh hoạ theo sơ đồ bác sĩ vẽ, không phải số đo dopamin)
   --------------------------------------------------------------------------------------------- */
const nhieu = i => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const DINH = [8, 20, 31, 43, 55];
const duongTT = m => .34 + DINH.reduce((s, d) => s + .5 * Math.exp(-((m - d) ** 2) / 5), 0);
const duongAI = m => .84 + .1 * Math.sin(m * 9) + .07 * (nhieu(Math.floor(m * 6)) - .5);
const NEN = .4;
const muc = (loai, m, dung) => { // m: phút hiện tại; dung: phút tắt máy
  if (m <= dung) return loai === 'ai' ? H.lerp(NEN, duongAI(m), Math.min(1, m / .6)) : duongTT(m);
  const q = m - dung;
  if (loai === 'tt') return H.lerp(duongTT(dung), NEN, 1 - Math.exp(-q / 3));
  const day = NEN - .3 * Math.min(1, dung / 40);
  return q < 3 ? H.lerp(duongAI(dung), day, q / 3) : H.lerp(day, NEN, 1 - Math.exp(-(q - 3) / 22));
};
SIMS.push({
  id: 'dopamin', dim: '2D', cat: 'Thần kinh, stress', title: 'Con sóng phim AI và năm đỉnh núi phim truyền thống',
  sub: 'Chọn lúc tắt máy rồi bấm Xem phim. Hai đường vẽ lại sơ đồ bác sĩ vẽ trên bảng: phim AI giữ cảm xúc luôn sát đỉnh, phim truyền thống chỉ lên cao vài lần, giữa hai đỉnh có khoảng lặng để nghĩ. Đây là hình minh hoạ một ý tưởng, không phải số đo dopamin trong não.',
  y: [
    'Trong 60 phút, theo ước tính của bác sĩ, phim AI có khoảng 400–500 tình huống đẩy lên cao trào, cứ vài giây một lần; phim truyền thống chỉ 5–6 lần, còn lại là diễn biến nội tâm và khoảng lặng (0146-MH09).',
    'Phim truyền thống giống bữa cơm: phải nấu, phải chờ, phải tiêu hoá. Phim AI giống viên kẹo đường hoá học: cắn vào là bùng nổ, ăn xong thấy trống, lại phải ăn tiếp (0146-BT01).',
    'Dopamin không hẳn là “hormone hạnh phúc”: nó thiên về động lực và săn tìm phần thưởng (0146-LH01). Y văn đồng thuận: nơ-ron dopamin mã hoá sai lệch giữa phần thưởng nhận được và phần thưởng chờ đợi (Schultz và cộng sự, Science 1997, doi 10.1126/science.275.5306.1593).',
    'Dopamin có tăng khi chơi trò chơi điện tử: đo bằng chụp PET ở người (Koepp và cộng sự, Nature 1998, doi 10.1038/30498). Chưa có nghiên cứu nào đo riêng dopamin khi xem phim AI, nên hai đường ở đây chỉ để hiểu ý.',
    'Cách dùng: đặt giờ tắt trước khi mở máy, tắt tự phát tập kế tiếp, và chừa một khoảng lặng sau khi xem. Mất ngủ, buồn chán kéo dài trên hai tuần hoặc bỏ bê việc học, việc nhà thì nên đi khám tâm lý, tâm thần.'
  ],
  codes: ['0146-MH08', '0146-MH09', '0146-LH01', '0146-BT01', '0146-GN01', '0146-YT04'],
  kw: 'dopamin dopamine phim ai phim ngan nghien man hinh dien thoai tiktok reels ma tuy so keo duong bua com cao trao 40 phut',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('dpt', 'Tắt máy sau', 5, 60, 5, 40, 'phút')}<div class="sctl"><button class="btn sm" id="dpgo" type="button">Xem phim</button></div>${H.toggle('dptt', 'Hiện phim truyền thống', true)}${H.toggle('dpai', 'Hiện phim AI', true)}</div>
      <div class="simread" id="dprd"></div><div class="simview" id="dpvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#dpvw'), W => W < 600 ? 1.25 : .46, 380, 520), ctx = cv.ctx;
    const END = 90; let dung = 40, m = 0, lastRd = '';
    H.bindRange(root, 'dpt', 'phút', v => { dung = v; });
    $('#dpgo').onclick = () => { m = 0; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); m = Math.min(END, m + dt * 5);
      const nar = W < 600, x = 16, w = W - 32, gap = 58, gh = (Hh - 40 - gap - 34) / 2;
      const X = t => x + t / END * w;
      const ve = (loai, y, ten, c, hien) => {
        H.text(ctx, ten, x, y - 10, hien ? c : P.mute, 13, 800);
        const Y = v => y + gh - H.clamp(v, 0, 1.05) / 1.05 * gh;
        ctx.fillStyle = P.r2; ctx.fillRect(x, Y(1.05), w, Y(.78) - Y(1.05));
        H.text(ctx, 'sát đỉnh', x + w - 4, Y(1.05) + 13, P.mute, 10.5, 600, 'right');
        ctx.strokeStyle = P.line; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y + gh); ctx.lineTo(x + w, y + gh); ctx.stroke();
        ctx.setLineDash([3, 4]); ctx.strokeStyle = P.mute; ctx.beginPath(); ctx.moveTo(x, Y(NEN)); ctx.lineTo(x + w, Y(NEN)); ctx.stroke(); ctx.setLineDash([]);
        H.text(ctx, 'mức nền', x + w - 4, Y(NEN) - 4, P.mute, 10.5, 600, 'right');
        ctx.strokeStyle = P.ink; ctx.setLineDash([5, 4]); ctx.beginPath(); ctx.moveTo(X(dung), y); ctx.lineTo(X(dung), y + gh); ctx.stroke(); ctx.setLineDash([]);
        if (!hien) return;
        ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.lineJoin = 'round'; ctx.beginPath();
        for (let t = 0; t <= m; t += .12) { const v = muc(loai, t, dung); t ? ctx.lineTo(X(t), Y(v)) : ctx.moveTo(X(t), Y(v)); } ctx.stroke();
        const v = muc(loai, m, dung); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(X(m), Y(v), 5, 0, 7); ctx.fill();
        if (loai === 'tt') DINH.filter(d => d < Math.min(m, dung)).forEach((d, i) => H.text(ctx, String(i + 1), X(d), Y(duongTT(d)) - 6, P.ink, 11, 700, 'center'));
        if (loai === 'ai' && m > dung + 4) H.text(ctx, 'tắt máy: hụt hẫng', X(Math.min(dung + 5, nar ? 48 : 70)), y + gh - 8, P.r, 11.5, 700);
      };
      ve('ai', 34, nar ? 'Phim AI: cứ vài giây một cao trào' : 'Phim AI: cứ vài giây một cao trào, không có lúc nghỉ để nghĩ', P.r, $('#dpai').checked);
      ve('tt', 34 + gh + gap, nar ? 'Phim truyền thống: 5–6 đỉnh' : 'Phim truyền thống: 5–6 đỉnh, giữa hai đỉnh là khoảng lặng', P.g, $('#dptt').checked);
      const by = Hh - 14; for (let t = 0; t <= END; t += 15) H.text(ctx, t + (nar ? '′' : ' phút'), X(t), by, P.mute, 11, 600, t === 0 ? 'left' : t === END ? 'right' : 'center');
      const xem = Math.min(m, dung), lan = Math.round(xem * 7.5), l2 = DINH.filter(d => d < xem).length;
      const rd = `<span>Đã xem <b>${fmt(xem)} phút</b>: phim AI khoảng <b>${fmt(lan)}</b> lần kích thích, phim truyền thống <b>${l2}</b> lần.</span>` +
        (m > dung ? `<span>Đã tắt máy <b>${fmt(m - dung)} phút</b>. ${dung > 40 ? 'Bác sĩ khuyên đừng để vượt quá khoảng 40 phút mỗi ngày.' : 'Lúc này nên đứng dậy, uống nước, nói chuyện với người bên cạnh, đừng mở lại máy.'}</span>` : '<span>Đường nét đứt đứng là lúc bạn tắt máy.</span>') + '<span class="note">Hình minh hoạ, không phải số đo.</span>';
      if (rd !== lastRd) { $('#dprd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   2. Hiến máu và nhà kho sắt
   Mô hình đơn giản: sắt mất mỗi lần ≈ 0,5 mg cho 1 ml máu; phần thiếu được bù dần theo hàm mũ.
   Hằng số thời gian chọn để khớp thử nghiệm Kiss 2015: không uống sắt, 67% chưa đầy lại kho sau 168 ngày; có uống, trung vị 76 ngày.
   --------------------------------------------------------------------------------------------- */
const KHO = { nam: { n: 'Nam', s: 800 }, nu: { n: 'Nữ còn kinh', s: 350 } };
const BU = { an: { n: 'Ăn uống bình thường', t: 170 }, bs: { n: 'Bù sắt theo bác sĩ', t: 50 } };
SIMS.push({
  id: 'khosat', dim: '2D', cat: 'Vi chất', title: 'Hiến máu đều và nhà kho sắt: bao lâu thì đầy lại?',
  sub: 'Chọn người hiến, khoảng cách giữa hai lần và cách bù sắt, rồi xem ba năm trôi qua. Nhà kho là ferritin, đoàn xe là transferrin, hành khách là sắt huyết thanh. Kho có thể cạn trong khi công thức máu vẫn đẹp.',
  y: [
    'Ferritin là nhà kho sắt; transferrin là những chiếc xe; TIBC là tổng số ghế; sắt huyết thanh là hành khách đang ngồi. Kho cạn thì cơ thể phái thêm xe, ghế nhiều lên mà khách ít đi (0146-MH07, 0146-XN01).',
    'Hiến máu là việc đẹp, nhưng phải lấp đầy kho sắt trước lần kế tiếp (0146-YT05).',
    'Thử nghiệm ngẫu nhiên trên 215 người hiến 500 ml máu: không uống thêm sắt thì 67% chưa đầy lại kho sau 168 ngày; có uống sắt liều thấp, thời gian đầy lại trung vị là 76 ngày (Kiss và cộng sự, JAMA 2015, doi 10.1001/jama.2015.119).',
    'Mỗi ml máu mang theo khoảng 0,5 mg sắt. Kho sắt của phụ nữ còn kinh nguyệt thường chỉ bằng khoảng một nửa nam giới, nên cạn nhanh hơn.',
    'Người hiến máu thường xuyên nên thử ferritin định kỳ. Không tự uống sắt dài ngày khi chưa xét nghiệm: thừa sắt cũng có hại. Kho cạn mà không rõ lý do, hoặc bù mãi không lên, cần khám tìm chỗ mất máu.'
  ],
  codes: ['0146-YT05', '0146-MH07', '0146-XN01'],
  kw: 'hien mau sat ferritin transferrin tibc thieu sat thieu mau nha kho doan xe rung toc met moi hien mau nhan dao',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('ksn', 'Người hiến', Object.entries(KHO).map(([k, v]) => [k, v.n]), 'nam')}${chips('ksb', 'Sau mỗi lần hiến', Object.entries(BU).map(([k, v]) => [k, v.n]), 'an')}
      ${H.range('ksk', 'Khoảng cách hai lần hiến', 3, 12, 1, 3, 'tháng')}${H.range('ksv', 'Lượng máu mỗi lần', 250, 450, 100, 350, 'ml')}<div class="sctl"><button class="btn sm" id="ksgo" type="button">Chạy lại</button></div></div>
      <div class="simread" id="ksrd"></div><div class="simview" id="ksvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#ksvw'), W => W < 600 ? 1.45 : .5, 400, 560), ctx = cv.ctx;
    let ng = 'nam', bu = 'an', kc = 3, ml = 350, d = 0, pts = [], xe = 0, lastRd = '';
    const END = 1095;
    const tinh = () => { // mức kho theo ngày, phần trăm sức chứa
      const S = KHO[ng].s, tau = BU[bu].t; let thieu = 0; pts = [];
      for (let i = 0; i <= END; i++) { if (i % Math.round(kc * 30.4) === 0 && i > 0) thieu = Math.min(S, thieu + ml * .5); pts.push(1 - thieu / S); thieu *= Math.exp(-1 / tau); }
      d = 0;
    };
    bindChips(root, 'ksn', k => { ng = k; tinh(); }); bindChips(root, 'ksb', k => { bu = k; tinh(); });
    H.bindRange(root, 'ksk', 'tháng', v => { kc = v; tinh(); }); H.bindRange(root, 'ksv', 'ml', v => { ml = v; tinh(); });
    $('#ksgo').onclick = tinh; tinh();
    const mau = v => v > .6 ? P.g : v > .3 ? P.o : P.r;
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); d = Math.min(END, d + dt * 75); xe += dt * .12;
      const nar = W < 600, v = pts[Math.floor(d)], lan = Math.floor(d / Math.round(kc * 30.4));
      /* nhà kho */
      const kx = 16, kw = nar ? W * .36 : W * .24, ky = 62, kh = nar ? 120 : Hh * .34;
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(kx, ky); ctx.lineTo(kx + kw / 2, ky - 30); ctx.lineTo(kx + kw, ky); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.strokeRect(kx + 4, ky, kw - 8, kh); ctx.fillStyle = mau(v); ctx.globalAlpha = .8; ctx.fillRect(kx + 6, ky + 2 + (kh - 4) * (1 - v), kw - 12, (kh - 4) * v); ctx.globalAlpha = 1;
      H.text(ctx, fmt(v * 100) + '%', kx + kw / 2, ky + kh / 2 + 6, P.ink, 18, 800, 'center'); H.text(ctx, 'Nhà kho (ferritin)', kx + kw / 2, ky + kh + 18, P.ink, 12, 700, 'center');
      /* đoàn xe: kho càng cạn càng nhiều xe, càng ít khách */
      const rx = kx + kw + 14, rw = W - rx - 12, n = nar ? (v > .6 ? 2 : 3) : (v > .6 ? 3 : v > .3 ? 4 : 5), ry = ky + kh * .62, cw = Math.min(nar ? 54 : 88, rw / n - 8), ghe = 3, khach = v > .6 ? 1 : v > .3 ? .6 : .3;
      H.text(ctx, 'Đoàn xe (transferrin)', rx, ky - 14, P.ink, 12, 700); H.text(ctx, v > .6 ? 'vừa đủ xe, nhiều khách' : v > .3 ? 'thêm xe, bớt khách' : 'nhiều xe, chạy gần như rỗng', rx, ky + 4, mau(v), 12, 700);
      ctx.fillStyle = P.line; ctx.fillRect(rx, ry + 32, rw, 5);
      ctx.save(); ctx.beginPath(); ctx.rect(rx, ky, rw, kh + 6); ctx.clip();
      for (let i = 0; i < n; i++) {
        const xx = rx - cw + ((i / n + xe) % 1) * (rw + cw); ctx.fillStyle = P.blue2; ctx.strokeStyle = P.blue; ctx.lineWidth = 1.8; H.rrect(ctx, xx, ry, cw, 24, 6); ctx.fill(); ctx.stroke();
        for (let j = 0; j < ghe; j++) { const co = ((i * ghe + j) * .37) % 1 < khach; ctx.beginPath(); ctx.arc(xx + cw * (j + .5) / ghe, ry + 11, cw * .1, 0, 7); if (co) { ctx.fillStyle = P.r; ctx.fill(); } else { ctx.strokeStyle = P.mute; ctx.lineWidth = 1.2; ctx.stroke(); } }
        ctx.fillStyle = P.ink; [.22, .78].forEach(k => { ctx.beginPath(); ctx.arc(xx + cw * k, ry + 27, 5, 0, 7); ctx.fill(); });
      } ctx.restore();
      H.text(ctx, 'Chấm đỏ: sắt huyết thanh', rx, ky + kh + 18, P.mute, 11, 600);
      /* đồ thị ba năm */
      const gx = 44, gy = ky + kh + 50, gw = W - gx - 16, gh = Hh - gy - 26;
      H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: END, y0: 0, y1: 1, yt: [0, .5, 1], bands: [{ lo: 0, hi: .3, c: P.r2, t: 'kho cạn' }], xt: [[0, 'bắt đầu'], [365, '1 năm'], [730, '2 năm'], [END, '3 năm']], ylab: '', lines: [{ d: pts.slice(0, Math.floor(d) + 1).map((y, i) => [i, y]).filter((q, i) => i % 3 === 0), c: mau(v), w: 2.5 }] });
      const dau = pts[Math.round(kc * 30.4) * 2 - 1] || v, cuoi = pts.slice(-Math.round(kc * 30.4)); const thap = Math.min(...cuoi);
      const rd = `<span>Đã hiến <b>${lan}</b> lần. Kho hiện còn khoảng <b>${fmt(v * 100)}%</b>.</span><span>Theo cách này, sau ba năm kho xuống thấp nhất khoảng <b>${fmt(thap * 100)}%</b>: ${thap > .6 ? 'vẫn đủ dự trữ.' : thap > .3 ? 'nên thử ferritin và giãn khoảng cách.' : 'nên tạm nghỉ hiến, thử ferritin và gặp bác sĩ để bù sắt.'}</span><span class="note">Mô hình trung bình, mỗi người một khác; không thay xét nghiệm.</span>`;
      if (rd !== lastRd) { $('#ksrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   3. Bể nước, chiếc van và ba người gác cửa: một neuron nhân tạo
   --------------------------------------------------------------------------------------------- */
const CUA = {
  and: { n: 'AND: cửa phòng mổ', x: ['Bác sĩ gây mê', 'Bác sĩ phẫu thuật'], w: [1, 1], t: 1.5, noi: 'Phải đủ cả hai người thì cửa phòng mổ mới mở.' },
  or: { n: 'OR: cửa cấp cứu', x: ['Đau ngực', 'Khó thở'], w: [1, 1], t: .5, noi: 'Chỉ cần một dấu hiệu là cửa cấp cứu mở ngay.' },
  not: { n: 'NOT: no rồi, dừng', x: ['Thấy món ngon', 'Đã no bụng'], w: [1, -2], t: .5, noi: 'Tín hiệu “đã no” là chiếc van hút nước ra: có nó thì cửa đóng lại.' },
  tin: { n: 'Tin lời ai?', x: ['Lời người lạ trên mạng', 'Lời người có chuyên môn'], w: [.3, 1.4], t: 1, noi: 'Trọng số là mức độ mình tin mỗi nguồn. Van của người có chuyên môn mở to hơn.' }
};
SIMS.push({
  id: 'neuron', dim: '2D', cat: 'Cách nhìn bệnh', title: 'Bể nước và ba người gác cửa: một neuron của trí tuệ nhân tạo',
  sub: 'Bật tắt từng đường ống, vặn van to nhỏ và kéo vạch ngưỡng. Nước trong bể vượt vạch thì cửa ra mở. Chỉ đổi van và vạch, cùng một bể nước trở thành người gác cửa AND, OR hay NOT.',
  y: [
    'Đường ống là tín hiệu đầu vào x, chiếc van là trọng số ω, mực nước là tổng x nhân ω, vạch là ngưỡng θ. Nước vượt vạch thì cửa ra mở (0146-MH01).',
    'AND là người gác cửa phòng mổ: thiếu một trong hai bác sĩ là không mở. OR là người gác cửa cấp cứu: một dấu hiệu là đủ. NOT là tín hiệu chặn lại, như “no bụng rồi, đừng ăn nữa” (0146-MH02).',
    'Mô hình McCulloch và Pitts năm 1943 có ngưỡng nhưng chưa có trọng số tự học; trọng số học được đến từ perceptron cuối thập niên 1950. Van âm (hút nước ra) là cách ngày nay diễn tả tín hiệu ức chế.',
    'Đời thường: đau ngực hoặc khó thở đột ngột là tình huống OR, gọi 115 ngay, đừng chờ đủ cả hai dấu hiệu.',
    'Hiểu được chiếc van thì bớt sợ AI và cũng bớt tin AI: nó mở cửa theo những chiếc van người ta đã vặn, không phải vì nó hiểu mình.'
  ],
  codes: ['0146-MH01', '0146-MH02', '0146-TO02', '0146-LS01'],
  kw: 'neuron nhan tao tri tue nhan tao ai trong so nguong and or not mcculloch pitts be nuoc van cong logic toan',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('nrc', 'Người gác cửa', Object.entries(CUA).map(([k, v]) => [k, v.n]), 'and')}
      ${H.toggle('nr1', '<span id="nr1n"></span>', true)}${H.toggle('nr2', '<span id="nr2n"></span>', false)}
      ${H.range('nw1', 'Van 1 (trọng số ω₁)', -2, 2, .1, 1, '')}${H.range('nw2', 'Van 2 (trọng số ω₂)', -2, 2, .1, 1, '')}${H.range('nth', 'Vạch ngưỡng θ', 0, 3, .1, 1.5, '')}</div>
      <div class="simread" id="nrrd"></div><div class="simview" id="nrvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#nrvw'), W => W < 600 ? 1.15 : .5, 380, 480), ctx = cv.ctx;
    let k = 'and', w = [1, 1], th = 1.5, lv = 0, cua = 0, ph = 0, lastRd = '';
    const setR = (id, v) => { const i = $('#' + id); i.value = v; i.dispatchEvent(new Event('input')); };
    const f1 = v => fmt(v, 1);
    H.bindRange(root, 'nw1', '', v => { w[0] = v; }, f1); H.bindRange(root, 'nw2', '', v => { w[1] = v; }, f1); H.bindRange(root, 'nth', '', v => { th = v; }, f1);
    const nap = q => { k = q; const c = CUA[q]; $('#nr1n').textContent = c.x[0]; $('#nr2n').textContent = c.x[1]; setR('nw1', c.w[0]); setR('nw2', c.w[1]); setR('nth', c.t); };
    bindChips(root, 'nrc', nap); nap('and');
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); ph += dt;
      const nar = W < 600, c = CUA[k], x = [$('#nr1').checked ? 1 : 0, $('#nr2').checked ? 1 : 0], tong = x[0] * w[0] + x[1] * w[1], mo = tong > th;
      lv = H.lerp(lv, H.clamp(tong, 0, 4), Math.min(1, dt * 2.5)); cua = H.lerp(cua, mo && lv > th - .05 ? 1 : 0, Math.min(1, dt * 4));
      const tw = nar ? W * .42 : W * .28, tx = nar ? W * .22 : W * .34, ty = 110, thh = Hh - ty - 84, Y = v => ty + thh - v / 4 * thh;
      /* bể */
      ctx.fillStyle = P.blue2; ctx.fillRect(tx, Y(lv), tw, ty + thh - Y(lv)); ctx.strokeStyle = P.blue; ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i <= tw; i += 6) { const yy = Y(lv) + Math.sin(i * .09 + ph * 4) * 2; i ? ctx.lineTo(tx + i, yy) : ctx.moveTo(tx, yy); } ctx.stroke();
      ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + thh); ctx.lineTo(tx + tw, ty + thh); ctx.lineTo(tx + tw, ty); ctx.stroke();
      /* hai ống */
      [0, 1].forEach(i => {
        const px = tx + tw * (i ? .78 : .22), c1 = w[i] < 0 ? P.r : P.blue, day = Math.max(3, Math.abs(w[i]) * 6);
        H.text(ctx, c.x[i], i ? Math.min(px - 20, W - 12) : px + 20, 20, x[i] ? P.ink : P.mute, nar ? 11 : 12.5, 700, i ? 'left' : 'right');
        ctx.strokeStyle = P.line; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(px, 28); ctx.lineTo(px, ty - 6); ctx.stroke();
        if (x[i] && Math.abs(w[i]) > .05) { ctx.strokeStyle = c1; ctx.lineWidth = day; ctx.setLineDash([10, 6]); ctx.lineDashOffset = (w[i] < 0 ? 1 : -1) * ph * 40; ctx.beginPath(); ctx.moveTo(px, 28); ctx.lineTo(px, w[i] < 0 ? Y(lv) : Math.max(ty, Y(lv))); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
        ctx.fillStyle = P.panel; ctx.strokeStyle = c1; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, 62, 14, 0, 7); ctx.fill(); ctx.stroke();
        ctx.save(); ctx.translate(px, 62); ctx.rotate(w[i] * Math.PI / 4); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.moveTo(0, -10); ctx.lineTo(0, 10); ctx.stroke(); ctx.restore();
        H.text(ctx, (i ? 'ω₂ = ' : 'ω₁ = ') + f1(w[i]) + (w[i] < 0 ? ' (hút ra)' : ''), i ? px + 20 : px - 20, 66, c1, 11.5, 700, i ? 'left' : 'right');
      });
      /* vạch ngưỡng và cửa ra */
      ctx.strokeStyle = P.o; ctx.lineWidth = 2.5; ctx.setLineDash([7, 5]); ctx.beginPath(); ctx.moveTo(tx - 10, Y(th)); ctx.lineTo(tx + tw + 10, Y(th)); ctx.stroke(); ctx.setLineDash([]);
      H.text(ctx, (nar ? 'θ = ' : 'vạch θ = ') + f1(th), tx - 14, Y(th) + 4, P.o, 11.5, 800, 'right');
      const dx = tx + tw + 14, dw = nar ? W - dx - 12 : 120, dh = Math.min(120, thh * .7), dy = ty + thh - dh;
      ctx.fillStyle = mo ? P.g2 : P.chip; ctx.strokeStyle = mo ? P.g : P.mute; ctx.lineWidth = 2.5; H.rrect(ctx, dx, dy, dw, dh, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = mo ? P.g : P.mute; ctx.globalAlpha = .55; const dd = (dw - 8) * (1 - cua * .82); ctx.fillRect(dx + 4, dy + 4, dd, dh - 8); ctx.globalAlpha = 1;
      H.text(ctx, mo ? 'CỬA MỞ' : 'CỬA ĐÓNG', dx + dw / 2, dy - 10, mo ? P.g : P.r, 13, 800, 'center');
      const cy = para(ctx, `Mực nước = ${x[0]} × (${f1(w[0])}) + ${x[1]} × (${f1(w[1])}) = ${f1(tong)}`, 14, Hh - 48, W - 28, P.ink, nar ? 12 : 13.5, 700, 18);
      H.text(ctx, mo ? `Lớn hơn vạch ${f1(th)}: mở` : `Chưa qua vạch ${f1(th)}: đóng`, 14, cy + 20, mo ? P.g : P.r, 13, 800);
      const bang = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([a, b]) => `${a ? 'có' : 'không'} / ${b ? 'có' : 'không'} → <b>${a * w[0] + b * w[1] > th ? 'mở' : 'đóng'}</b>`).join(' · ');
      const rd = `<span>${c.noi}</span><span>Bốn trường hợp (ống 1 / ống 2): ${bang}.</span>`;
      if (rd !== lastRd) { $('#nrrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------------------------------------------------------------------------------------------
   4. Người bịt mắt xuống núi: hạ dốc theo đạo hàm. ŷ = ω·x với x = 1, đáp án y = 1, L = ½(y − ŷ)², dL/dω = (ŷ − y)·x
   --------------------------------------------------------------------------------------------- */
const BUOC = { nho: { n: 'Bước ngắn (η = 0,1)', e: .1 }, vua: { n: 'Bước vừa (η = 0,5)', e: .5 }, dai: { n: 'Bước dài (η = 1,8)', e: 1.8 }, qua: { n: 'Quá dài (η = 2,1)', e: 2.1 } };
SIMS.push({
  id: 'xuongnui', dim: '2D', cat: 'Cách nhìn bệnh', title: 'Người bịt mắt xuống núi: máy sửa sai như thế nào?',
  sub: 'Học trò đọc phim X-quang, trả lời “khả năng có u 10%” trong khi thầy biết chắc là có. Độ cao của núi là cái sai. Mỗi bước, người bịt mắt chọc gậy xem dốc nghiêng về đâu rồi bước theo hướng thấp hơn. Chọn độ dài bước chân và xem có xuống được chân núi không.',
  y: [
    'Ba bước: lan truyền tiến (đọc phim, đưa ra câu trả lời ŷ), tính cái sai L, rồi lan truyền ngược để biết phải vặn chiếc van nào (0146-MH03).',
    'Công thức trên bảng: L = ½(y − ŷ)², ω mới = ω cũ − η·dL/dω. Viết đủ dấu và đủ đầu vào: dL/dω = (ŷ − y)·x khi hàm ra là đường thẳng (sổ đính chính số 0146).',
    'Bình phương không làm 0,9 to lên (0,9² = 0,81); nó làm sai số lớn bị phạt nặng hơn nhiều so với sai số nhỏ: sai gấp ba thì phạt gấp chín.',
    'η là độ dài bước chân, do người lập trình đặt. Bước quá ngắn thì lâu, bước quá dài thì nhảy qua nhảy lại, có khi càng đi càng lên cao.',
    'Bài học cho người học: biết mình sai ở đâu rồi sửa từng bước vừa sức, lặp lại nhiều lần, tốt hơn là đổi hết trong một ngày.'
  ],
  codes: ['0146-MH03', '0146-LS06', '0146-VH05'],
  kw: 'lan truyen nguoc backpropagation gradient ha doc ham mat mat hoc may tri tue nhan tao ai x quang u phoi eta toc do hoc xuong nui bit mat',
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('xnb', 'Độ dài bước chân', Object.entries(BUOC).map(([k, v]) => [k, v.n]), 'vua')}<div class="sctl"><button class="btn sm" id="xnb1" type="button">Bước một bước</button> <button class="btn ghost sm" id="xnau" type="button">Tự đi</button> <button class="btn ghost sm" id="xnre" type="button">Lên lại đỉnh</button></div></div>
      <div class="simread" id="xnrd"></div><div class="simview" id="xnvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#xnvw'), W => W < 600 ? 1 : .46, 360, 480), ctx = cv.ctx;
    let eta = .5, o = .1, hien = .1, n = 0, vet = [.1], tu = false, cho = 0, lastRd = '';
    const L = q => .5 * (1 - q) ** 2, dL = q => q - 1;
    const lai = () => { o = hien = .1; n = 0; vet = [.1]; };
    const buoc = () => { if (Math.abs(o - 1) < .004 || Math.abs(o - 1) > 1.6) { tu = false; $('#xnau').textContent = 'Tự đi'; return; } o = o - eta * dL(o); n++; vet.push(o); if (vet.length > 40) vet.shift(); };
    bindChips(root, 'xnb', k => { eta = BUOC[k].e; lai(); });
    $('#xnb1').onclick = buoc; $('#xnre').onclick = lai; $('#xnau').onclick = () => { tu = !tu; $('#xnau').textContent = tu ? 'Dừng' : 'Tự đi'; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      if (tu) { cho += dt; if (cho > .9) { cho = 0; buoc(); } }
      hien = H.lerp(hien, o, Math.min(1, dt * 5));
      const nar = W < 600, gx = 20, gw = W - 40, gy = 50, gh = Hh - gy - 62, X = q => gx + (q + .7) / 3.4 * gw, Y = v => gy + gh - H.clamp(v, 0, 1.5) / 1.5 * gh;
      ctx.fillStyle = P.g2; ctx.beginPath(); ctx.moveTo(gx, gy + gh + 8); for (let q = -.7; q <= 2.7; q += .02) ctx.lineTo(X(q), Y(L(q))); ctx.lineTo(gx + gw, gy + gh + 8); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = P.g; ctx.lineWidth = 3; ctx.beginPath(); for (let q = -.7; q <= 2.7; q += .02) q === -.7 ? ctx.moveTo(X(q), Y(L(q))) : ctx.lineTo(X(q), Y(L(q))); ctx.stroke();
      H.text(ctx, 'Độ cao = cái sai L', gx, 22, P.mute, 12, 700); H.text(ctx, 'chân núi: ŷ = 1 (thầy: “có khối u”)', X(1), gy + gh + 26, P.g, 11.5, 700, 'center');
      vet.forEach((q, i) => { if (i) { ctx.strokeStyle = P.o; ctx.globalAlpha = .25 + .6 * i / vet.length; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(X(vet[i - 1]), Y(L(vet[i - 1])) - 4); ctx.lineTo(X(q), Y(L(q)) - 4); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; } ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(X(q), Y(L(q)), 3.5, 0, 7); ctx.fill(); });
      /* người bịt mắt và cây gậy */
      const px = X(H.clamp(hien, -.65, 2.65)), py = Y(L(hien)), hd = dL(hien) < 0 ? 1 : -1, xong = Math.abs(o - 1) < .01;
      ctx.strokeStyle = P.ink; ctx.fillStyle = P.panel; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px - 6, py - 2); ctx.lineTo(px, py - 18); ctx.lineTo(px + 6, py - 2); ctx.moveTo(px, py - 18); ctx.lineTo(px, py - 36); ctx.moveTo(px, py - 30); ctx.lineTo(px + hd * 14, py - 24); ctx.stroke();
      ctx.beginPath(); ctx.arc(px, py - 44, 8, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = P.r; ctx.fillRect(px - 9, py - 48, 18, 5);
      const q2 = H.clamp(hien + hd * .16, -.7, 2.7); ctx.strokeStyle = P.o; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(px + hd * 14, py - 24); ctx.lineTo(X(q2), Y(L(q2))); ctx.stroke(); ctx.lineCap = 'butt';
      const tx = nar ? 20 : W * .56, ty = nar ? 40 : 34;
      if (!nar) { H.text(ctx, `Trả lời ŷ = ${fmt(o * 100)}%`, tx, ty, P.ink, 14, 800); H.text(ctx, `Cái sai L = ½ × (1 − ${fmt(o, 2)})² = ${fmt(L(o), 3)}`, tx, ty + 22, P.ink, 12.5, 700); H.text(ctx, `Độ dốc dL/dω = ${fmt(dL(o), 2)}`, tx, ty + 42, P.o, 12.5, 700); }
      else H.text(ctx, `ŷ = ${fmt(o * 100)}% · L = ${fmt(L(o), 3)} · dốc ${fmt(dL(o), 2)}`, W - 16, 40, P.ink, 12, 700, 'right');
      H.text(ctx, `Bước thứ ${n}`, gx, Hh - 12, P.mute, 12, 700);
      const troi = Math.abs(o - 1) > 1.5;
      const rd = `<span>Bước <b>${n}</b>: học trò tin <b>${fmt(o * 100)}%</b> là có khối u${o > 1.005 ? ' (vượt quá 100%: đã bước lố qua chân núi)' : ''}.</span><span>${xong ? '<b>Đã xuống chân núi.</b> Trả lời khớp với thầy.' : troi ? '<b>Càng bước càng lên cao</b>: bước chân quá dài nên học mãi không vào.' : eta > 1 ? 'Bước dài: nhảy qua nhảy lại hai bên chân núi.' : eta < .2 ? 'Bước ngắn: chắc chân nhưng lâu.' : 'Mỗi bước giảm một nửa cái sai còn lại.'}</span><span class="note">Mô hình một chiếc van, hàm ra tuyến tính; mạng thật có hàng triệu đến hàng nghìn tỷ van.</span>`;
      if (rd !== lastRd) { $('#xnrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* hai mô phỏng cũ có thêm nguồn từ số 0146 */
const ck = SIMS.find(s => s.id === 'chuky'); if (ck && !ck.codes.includes('0146-MH06')) ck.codes.push('0146-MH06', '0146-HD01');

window.HK_SIMPACE = Object.assign(window.HK_SIMPACE || {}, { dopamin: .7, khosat: .7, neuron: .8, xuongnui: .8 });
})();
