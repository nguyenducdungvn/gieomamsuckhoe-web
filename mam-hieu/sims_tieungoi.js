/* ================= Bản 13: đàn ông nên đi tiểu ngồi (số 0021) =================
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng). */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;

/* Mô hình: p = mức triệu chứng đường tiểu dưới do phì đại tiền liệt tuyến (0 khoẻ mạnh, 1 nặng).
   Đứng: Qmax 20 → 9 ml/s, tồn dư 5 → 80 ml. Ngồi: chênh theo phân tích gộp de Jong 2014 (PLoS One):
   tồn dư −24,96 ml (có ý nghĩa thống kê), Qmax +1,23 ml/s, thời gian −0,62 s (chưa có ý nghĩa). Người khoẻ: không khác. */
const model = (p, sit, vol) => {
  let q = 20 - 11 * p, pvr = 5 + 75 * p;
  if (sit) { q += 1.23 * p; pvr = Math.max(5, pvr - 24.96 * p); }
  pvr = Math.min(pvr, vol * .6);
  const a = 1 - .45 * p;                       // dạng đường dòng chảy: khoẻ thì nhọn, phì đại thì bè, kéo dài
  let c = 0; for (let i = 1; i < 200; i++) c += Math.pow(Math.sin(Math.PI * i / 200), a); c /= 200;
  const vv = vol - pvr, T = vv / (q * c);
  return { q, pvr, T, a, vv, f: t => t <= 0 || t >= T ? 0 : q * Math.pow(Math.sin(Math.PI * t / T), a) };
};

SIMS.push({
  id: 'tieungoi', dim: '2D', cat: 'Bệnh thường gặp', title: 'Đàn ông nên đi tiểu ngồi: ba thông số khi đứng và khi ngồi',
  sub: 'Chọn tư thế và mức phì đại tiền liệt tuyến, rồi bấm “Đi tiểu”. Bàng quang là chiếc ấm tích, niệu đạo là cái vòi dài 16–22 cm chui qua tuyến tiền liệt. Đồ thị bên phải so ba thông số bác sĩ dặn tự theo dõi: thời gian đi tiểu, sức mạnh dòng tiểu và nước tiểu còn lại trong bàng quang.',
  y: [
    'Bác sĩ ví bàng quang như chiếc ấm tích, niệu đạo nam như cái vòi dài 16–22 cm, khi giãn rộng nhất khoảng 5–7 mm, bình thường xẹp lại như van đóng (0021-LH01). Giải phẫu học ghi niệu đạo nam dài khoảng 18–20 cm: khớp.',
    'Ba thông số tự đánh giá: thời gian đi tiểu, sức mạnh dòng tiểu, nước tiểu tồn dư (0021-XN01). Đây đúng là ba chỉ số của đo niệu dòng đồ và siêu âm tồn dư: thời gian tiểu (TQ), lưu lượng đỉnh (Qmax) và thể tích tồn dư sau tiểu (PVR).',
    'Người trẻ, khoẻ mạnh: đứng hay ngồi không khác nhau (0021-BT02). Phân tích gộp 11 nghiên cứu (de Jong và cộng sự, PLoS One 2014, doi 10.1371/journal.pone.0101320) xác nhận: ở nam khoẻ mạnh, Qmax, thời gian tiểu và tồn dư khi ngồi và khi đứng tương đương.',
    'Người phì đại tiền liệt tuyến: ngồi tiểu thì tiểu nhanh hơn, dòng mạnh hơn, còn ít nước tiểu hơn; bác sĩ đo tồn dư trước và sau khi cho ngồi, thấy giảm rõ (0021-BT03, 0081-BT01). Cùng phân tích gộp trên: ở nam có triệu chứng đường tiểu dưới, ngồi làm tồn dư giảm trung bình khoảng 25 ml (có ý nghĩa thống kê); Qmax tăng khoảng 1,2 ml/s và thời gian tiểu ngắn khoảng 0,6 giây nhưng hai mức này chưa đạt ý nghĩa thống kê. Mô phỏng dùng đúng các mức chênh trung bình đó.',
    'Vì sao ngồi lại dễ hơn: giả thuyết thường nêu là khi ngồi, cơ sàn chậu và cơ quanh hông thả lỏng hơn nên đường ra bớt cản. Cơ chế này chưa được chứng minh đầy đủ.',
    'Người nằm tại giường nên lật nghiêng hoặc nằm sấp khi tiểu, tránh nằm ngửa (0021-BT05). Ngồi tiểu còn tránh ngã khi ngất lúc đi tiểu ở nam giới (0054-BT02); ngất khi đi tiểu là hiện tượng có thật, hay gặp ở nam đứng tiểu ban đêm.',
    'Sổ đính chính số 0021: con số “84% đàn ông Đức ngồi tiểu” lấy từ khảo sát dư luận, không phải nghiên cứu y khoa; ý “ngồi xổm, đùi ép bụng để rửa trôi vi khuẩn khi viêm tiết niệu” chưa có bằng chứng, điều trị chính vẫn là thuốc theo chỉ định bác sĩ.',
    'Ngồi tiểu là thói quen hỗ trợ, không chữa được phì đại tiền liệt tuyến. Tiểu khó, tiểu đêm nhiều lần, tiểu ra máu, bí tiểu cần đi khám (siêu âm, đo tồn dư, PSA theo chỉ định). Số liệu trong mô phỏng là minh hoạ theo mức trung bình, mỗi người một khác.'
  ],
  codes: ['0021-LH01', '0021-XN01', '0021-BT02', '0021-BT03', '0081-BT01', '0123-BT06'],
  build(root, P) {
    root.innerHTML = `<div class="simctl"><div class="sctl"><label>Tư thế</label><div class="row" role="group" aria-label="Tư thế đi tiểu"><button class="chip on" type="button" data-tp="0">Đứng</button><button class="chip" type="button" data-tp="1">Ngồi</button></div></div>${H.range('tpp', 'Mức phì đại tiền liệt tuyến', 0, 100, 5, 60, '%')}${H.range('tpv', 'Nước tiểu trong bàng quang', 150, 500, 10, 300, 'ml')}<div class="sctl"><button class="btn sm" id="tpgo" type="button">Đi tiểu</button></div></div><div class="simread" id="tprd"></div><div class="simview" id="tpvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#tpvw'), W => W < 600 ? 1.75 : .5, 360, 760), ctx = cv.ctx;
    let sit = 0, t = -0.6, tt = 0, vol = 300, p = .6, M = [], drops = [];
    const calc = () => { M = [model(p, 0, vol), model(p, 1, vol)]; };
    const restart = () => { t = -0.6; drops = []; };
    root.querySelectorAll('[data-tp]').forEach(b => b.onclick = () => { sit = +b.dataset.tp; root.querySelectorAll('[data-tp]').forEach(x => x.classList.toggle('on', x === b)); restart(); });
    H.bindRange(root, 'tpp', '%', v => { p = v / 100; calc(); restart(); });
    H.bindRange(root, 'tpv', 'ml', v => { vol = v; calc(); restart(); });
    $('#tpgo').onclick = restart;
    const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN');
    let lastRd = '';

    /* hình người nhỏ: đứng hoặc ngồi bệt */
    const figure = (x, y, s, seated) => {
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(x, y - s * 1.55, s * .2, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - s * 1.33); ctx.lineTo(x, y - s * .6); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y - s * 1.15); ctx.lineTo(x + s * .35, y - s * .85); ctx.stroke();
      if (!seated) { ctx.beginPath(); ctx.moveTo(x, y - s * .6); ctx.lineTo(x - s * .15, y); ctx.moveTo(x, y - s * .6); ctx.lineTo(x + s * .15, y); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(x, y - s * .6); ctx.lineTo(x + s * .45, y - s * .6); ctx.lineTo(x + s * .45, y); ctx.stroke();
        ctx.fillStyle = P.line; H.rrect(ctx, x - s * .25, y - s * .55, s * .6, s * .55, 4); ctx.fill(); }
    };

    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); tt += dt;
      const m = M[sit], o = M[1 - sit], nar = W < 600;
      t += dt * 3;                                // tua nhanh gấp 3 lần
      const tc = H.clamp(t, 0, m.T), run = t > 0 && t < m.T;
      let voided = 0; for (let i = 0; i < 60; i++) voided += m.f(tc * (i + .5) / 60) * tc / 60;
      const inB = vol - voided, qNow = run ? m.f(t) : 0;

      /* ---------- giải phẫu (trái hoặc trên) ---------- */
      const aw = nar ? W : W * .44, ah = nar ? Hh * .46 : Hh;
      const cx = aw * .42, by = ah * .3, br = Math.min(aw, ah) * .2;
      figure(aw * .1 + 10, ah * .3, Math.min(42, ah * .12), sit);
      H.text(ctx, sit ? 'Ngồi' : 'Đứng', aw * .1 + 10, ah * .3 + 18, P.mute, 12, 700, 'center');
      // bàng quang – ấm tích
      const fill = H.clamp(inB / 500, 0, 1);
      ctx.save(); ctx.beginPath(); ctx.ellipse(cx, by, br, br * .86, 0, 0, 7); ctx.clip();
      ctx.fillStyle = P.yel; ctx.globalAlpha = .55; ctx.fillRect(cx - br, by + br * .86 - fill * br * 1.72, br * 2, fill * br * 1.72); ctx.restore(); ctx.globalAlpha = 1;
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(cx, by, br, br * .86, 0, 0, 7); ctx.stroke();
      H.text(ctx, 'bàng quang (ấm tích)', cx, by - br * .86 - 8, P.mute, 12, 600, 'center');
      H.text(ctx, fmt(inB) + ' ml', cx, by + 5, P.ink, 15, 800, 'center');
      // tuyến tiền liệt + niệu đạo (cái vòi)
      const py = by + br * .86 + br * .32, pr = br * (.36 + .3 * p), lum = 7 - 4.2 * p;
      ctx.fillStyle = p > .35 ? P.o2 : P.g2; ctx.strokeStyle = p > .35 ? P.o : P.g; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(cx, py, pr, pr * .75, 0, 0, 7); ctx.fill(); ctx.stroke();
      H.text(ctx, 'tuyến tiền liệt', cx + pr + 8, py + 4, P.mute, 12, 600);
      // cơ sàn chậu: căng khi đứng (với người có triệu chứng), thả lỏng khi ngồi
      const fy = py + pr * .75 + 12, tense = !sit;
      ctx.strokeStyle = tense ? P.r : P.g; ctx.lineWidth = tense ? 5 : 3; ctx.setLineDash(tense ? [] : [6, 5]);
      ctx.beginPath(); ctx.moveTo(cx - br * 1.1, fy + (tense ? 0 : 6)); ctx.quadraticCurveTo(cx, fy + (tense ? -4 : 14), cx + br * 1.1, fy + (tense ? 0 : 6)); ctx.stroke(); ctx.setLineDash([]);
      H.text(ctx, tense ? 'cơ sàn chậu còn gồng' : 'cơ sàn chậu thả lỏng', cx - 10, fy + 24, tense ? P.r : P.g, 11, 700, 'right');
      // đường niệu đạo
      const pts = sit ? [[cx, by + br * .86], [cx, fy + 10], [cx + br * .25, fy + br * .9], [cx + br * .4, Math.min(ah - 14, fy + br * 1.5)]]
                      : [[cx, by + br * .86], [cx, fy + 10], [cx + br * .5, fy + br * .55], [cx + br * 1.25, fy + br * .55]];
      const path = H.path(pts);
      ctx.strokeStyle = P.line; ctx.lineWidth = 7 + 2; ctx.lineCap = 'round'; ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
      ctx.strokeStyle = run ? P.yel : P.panel; ctx.lineWidth = Math.max(2, lum * (run ? .4 + .6 * qNow / 21 : .4)); ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
      // hạt nước chạy theo dòng
      if (run && Math.random() < qNow / 12) drops.push({ s: 0 });
      drops.forEach(d => d.s += dt * (.25 + qNow / 14)); drops = drops.filter(d => d.s < 1);
      ctx.fillStyle = P.o; drops.forEach(d => { const [x, y] = path.at(d.s); ctx.beginPath(); ctx.arc(x, y, 2.6, 0, 7); ctx.fill(); });
      H.text(ctx, 'niệu đạo 16–22 cm (cái vòi)', sit ? pts[3][0] + 10 : Math.min(pts[3][0], aw - 6), pts[3][1] + (sit ? 0 : 22), P.mute, 11, 600, sit ? 'left' : 'right');
      if (p > .35) H.text(ctx, 'tuyến to bóp hẹp lòng ống', cx + pr + 8, py + 20, P.o, 11, 600);

      /* ---------- đồ thị dòng chảy (phải hoặc dưới) ---------- */
      const gx = nar ? 46 : aw + 50, gy = nar ? ah + 34 : 40, gw = nar ? W - 66 : W - aw - 74, gh = nar ? Hh - ah - 80 : Hh - 110;
      const T1 = Math.max(30, Math.ceil(Math.max(M[0].T, M[1].T) / 10) * 10 + 5);
      const line = (mm, n) => { const d = []; for (let i = 0; i <= n; i++) { const x = mm.T * i / n; d.push([x, mm.f(x)]); } return d; };
      const g = H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: T1, y0: 0, y1: 25, yt: [0, 5, 10, 15, 20, 25], xt: Array.from({ length: Math.floor(T1 / 10) + 1 }, (_, i) => [i * 10, i * 10 + ' s']), ylab: 'dòng tiểu (ml/giây)',
        lines: [{ d: line(o, 120), c: P.mute, w: 1.6, dash: [5, 4] }, { d: line(m, 120), c: sit ? P.g : P.blue, w: 3 }] });
      if (t > 0) { const x = g.X(tc), y = g.Y(m.f(tc)); ctx.fillStyle = sit ? P.g : P.blue; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); }
      const qx = m.T / 2; H.text(ctx, 'Qmax ' + fmt(m.q, 1), g.X(qx), g.Y(Math.max(m.q, o.q)) - 12, sit ? P.g : P.blue, 12, 700, 'center');
      H.text(ctx, (sit ? 'liền: ngồi · đứt: đứng' : 'liền: đứng · đứt: ngồi'), gx + gw, gy - 6, P.mute, 11, 600, 'right');
      // thanh tồn dư
      const ry = gy + gh + 30, rw = gw;
      H.text(ctx, 'Nước tiểu còn lại sau khi tiểu xong:', gx, ry, P.mute, 12, 700);
      [[M[0], 'Đứng', P.blue], [M[1], 'Ngồi', P.g]].forEach(([mm, nm, col], i) => {
        const yy = ry + 10 + i * 18, bw = rw * .62 * mm.pvr / 100;
        ctx.fillStyle = P.line; H.rrect(ctx, gx + 46, yy, rw * .62, 10, 5); ctx.fill(); ctx.fillStyle = col; H.rrect(ctx, gx + 46, yy, Math.max(4, bw), 10, 5); ctx.fill();
        H.text(ctx, nm, gx, yy + 9, P.ink, 12, 700); H.text(ctx, fmt(mm.pvr) + ' ml', gx + 52 + rw * .62, yy + 9, P.ink, 12, 600);
      });

      const d0 = M[0], d1 = M[1];
      const rd = `<span>Thời gian tiểu: <b>${fmt(m.T, 1)} giây</b></span><span>Dòng mạnh nhất: <b>${fmt(m.q, 1)} ml/giây</b></span><span>Còn lại: <b>${fmt(m.pvr)} ml</b></span>` +
        (p < .05 ? '<span>Người khoẻ mạnh: đứng hay ngồi như nhau.</span>' : `<span>Ngồi so với đứng: tồn dư <b>−${fmt(d0.pvr - d1.pvr)} ml</b>, dòng <b>+${fmt(d1.q - d0.q, 1)} ml/giây</b></span>`) +
        (t >= m.T ? '<span>Xong. Bấm “Đi tiểu” để xem lại.</span>' : '');
      if (rd !== lastRd) { $('#tprd').innerHTML = rd; lastRd = rd; }
    });
    calc();
    return () => { stop(); cv.stop && cv.stop(); };
  }
});
const s = SIMS[SIMS.length - 1]; s.cat = s.cat || 'Bệnh thường gặp';
})();
