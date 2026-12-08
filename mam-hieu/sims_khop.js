/* ================= Bản 15: thoát vị đĩa đệm, đau – tràn dịch khớp gối, mùi cơ thể (số 0033, 0139, 0016, 0124, 0131) =================
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng). */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;
const chips = (key, label, items, on) => `<div class="sctl"><label>${label}</label><div class="row" role="group" aria-label="${label}">${items.map(([k, n]) => `<button class="chip ${k === on ? 'on' : ''}" type="button" data-${key}="${k}">${n}</button>`).join('')}</div></div>`;
const bindChips = (root, key, f) => { const bs = root.querySelectorAll(`[data-${key}]`); bs.forEach(b => b.onclick = () => { bs.forEach(x => x.classList.toggle('on', x === b)); f(b.dataset[key]); }); };
const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN');
const ell = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, 7); };

/* ---------- 1. THOÁT VỊ ĐĨA ĐỆM ----------
   Mô hình giản lược: tổn thương D (0–1) tăng khi ứng suất vượt sức chịu của vòng xơ, giảm chậm khi nghỉ.
   Ứng suất = áp lực tương đối theo tư thế (đứng = 100%, số Nachemson/Wilke); sức chịu = collagen vòng xơ × (1 − thoái hoá). */
SIMS.push({
  id: 'thoatvi', dim: '2D', cat: 'Xương khớp', title: 'Thoát vị đĩa đệm: nhân nhầy, vòng xơ và rễ thần kinh',
  sub: 'Mặt cắt ngang một đĩa đệm thắt lưng nhìn từ trên xuống, bụng ở trên, lưng ở dưới. Chọn tư thế, độ khoẻ của vòng xơ và mức thoái hoá rồi xem nhân nhầy bị đẩy về đâu, vòng xơ rách dần và lúc nào chạm rễ thần kinh.',
  kw: 'dia dem thoat vi dau lung that lung than kinh toa te chan cot song L4 L5 S1 glucosamin collagen',
  y: [
    'Đĩa đệm là chiếc “gối nước” giữa hai đốt sống: nhân nhầy dạng keo ở giữa, vòng xơ nhiều lớp bao quanh. Thoát vị là khi vòng xơ rách, nhân nhầy lồi ra chèn vào rễ thần kinh (0033-BT01). Giải phẫu học mô tả đúng như vậy: vòng xơ gồm 15–25 lớp sợi collagen đan chéo.',
    'Cúi lâu đẩy nhân nhầy ra phía sau (thoát vị trung tâm); vừa cúi vừa nghiêng đẩy ra sau – lệch bên, đúng chỗ rễ thần kinh chui ra (0033-MH02). Y văn: phần lớn thoát vị thắt lưng là sau – bên, chèn rễ gây đau lan theo mông xuống chân (đau thần kinh toạ).',
    'Vòng xơ collagen yếu là điều kiện cần, ngoại lực là điều kiện đủ; glucosamin hỗ trợ sụn khớp chứ không phải đĩa đệm (0139-HD04). Hiện chưa có thử nghiệm cho thấy glucosamin hay collagen uống vào chữa được thoát vị đĩa đệm.',
    'Ho, hắt hơi làm áp lực ổ bụng và đĩa đệm tăng vọt trong tích tắc; người đã thoái hoá đĩa nên đứng dậy khi ho, hắt hơi (0033-BT04). Đau tăng khi ho, hắt hơi là dấu hiệu quen thuộc của thoát vị chèn rễ.',
    'Thắt lưng, nhất là L4–L5 và L5–S1, gánh nặng nhất và chiếm khoảng 9/10 ca thoát vị (0033-BT03): khớp với y văn.',
    'Đọc phim cộng hưởng từ đừng bỏ qua chiều cao đĩa đệm; đĩa thoái hoá nặng có thể gây đau dù không thoát vị (0033-BT02).',
    'Phần lớn người thoát vị đĩa đệm thắt lưng đỡ dần trong vài tuần đến ba tháng; phần nhân nhầy thoát ra có thể được cơ thể hấp thu bớt. Yếu liệt chân, tê vùng quanh hậu môn – bẹn, rối loạn tiểu tiện, đại tiện là dấu hiệu cấp cứu (hội chứng chùm đuôi ngựa), cần đi viện ngay.',
    'Mô phỏng là mô hình giản lược để hiểu cơ chế; con số áp lực là tương đối, mức tổn thương là minh hoạ, không dùng để tự chẩn đoán.'
  ],
  codes: ['0033-MH02', '0033-BT01', '0033-BT02', '0033-BT03', '0033-BT04', '0139-HD04', '0133-HS01'],
  build(root, P) {
    const PO = { nam: ['Nằm nghỉ', 25, 0, 0], dung: ['Đứng thẳng', 100, 0, 0], cui: ['Cúi lâu', 165, 0, 1], nghieng: ['Cúi + nghiêng', 195, 1, 1], xoay: ['Cúi + xoay nâng vật', 275, 1, 1], ho: ['Ho, hắt hơi', 100, 0, 1] };
    root.innerHTML = `<div class="simctl">${chips('tvp', 'Tư thế, động tác', Object.entries(PO).map(([k, v]) => [k, v[0]]), 'dung')}${H.range('tvc', 'Vòng xơ (collagen) chắc khoẻ', 10, 100, 5, 50, '%')}${H.range('tvd', 'Thoái hoá, mất nước đĩa đệm', 0, 90, 5, 30, '%')}<div class="sctl"><label>&nbsp;</label><button class="btn ghost sm" type="button" id="tvr">Làm lại từ đĩa lành</button></div></div><div class="simread" id="tvrd"></div><div class="simview" id="tvv"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#tvv'), W => W < 600 ? 1.5 : .5, 330, 620), ctx = cv.ctx;
    let pose = 'dung', col = .5, deg = .3, D = 0, side = 1, p = 100, t = 0, lastRd = '';
    bindChips(root, 'tvp', k => { pose = k; if (PO[k][2]) side = -side; });
    H.bindRange(root, 'tvc', '%', v => { col = v / 100; });
    H.bindRange(root, 'tvd', '%', v => { deg = v / 100; });
    $('#tvr').onclick = () => { D = 0; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const po = PO[pose];
      let target = po[1];
      if (pose === 'ho') target = 100 + 170 * Math.max(0, Math.sin(t * 2.6)) ** 8;
      p += (target - p) * Math.min(1, dt * 6);
      const suc = 120 + 200 * col * (1 - .6 * deg);          // sức chịu của vòng xơ, cùng thang với áp lực
      const qua = p - suc;
      if (qua > 0) D = Math.min(1, D + dt * qua / 450 * (po[3] ? 1 : .35));
      else if (pose === 'nam' || pose === 'dung') D = Math.max(D > .55 ? .55 : 0, D - dt * (pose === 'nam' ? .05 : .015)); // nghỉ: bớt phù nề, phần đã rách không lành hẳn
      const lat = po[2] ? side : (pose === 'nam' || pose === 'dung' ? 0 : 0);
      const big = W >= 600, cx = big ? W * .3 : W / 2, cy = big ? Hh * .47 : Hh * .3;
      const R = Math.min(big ? W * .2 : W * .34, Hh * (big ? .3 : .19)), ry = R * .72 * (1 - .25 * deg);
      // thân đốt sống phía sau: ống sống và hai rễ
      const canY = cy + ry + R * .32, canR = R * .26;
      ctx.fillStyle = P.panel; ell(ctx, cx, canY, canR * 1.25, canR); ctx.fill(); ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = P.yel; ell(ctx, cx, canY, canR * .8, canR * .62); ctx.globalAlpha = .45; ctx.fill(); ctx.globalAlpha = 1;
      H.text(ctx, 'ống sống', cx, canY + 4, P.ink, 11, 600, 'center');
      const angle = Math.atan2(1, lat * .9);        // hướng nhân nhầy bị đẩy: ra sau (xuống), lệch bên nếu nghiêng
      const hitCentral = D > .78 && !lat, hitRoot = D > .78 && lat;
      [-1, 1].forEach(s => {
        const rx = cx + s * R * .62, ry2 = cy + ry * .95;
        const hot = hitRoot && s === Math.sign(lat);
        ctx.strokeStyle = hot ? P.r : P.yel; ctx.lineWidth = hot ? 7 : 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(cx + s * canR * .7, canY - canR * .2); ctx.quadraticCurveTo(rx, ry2, rx + s * R * .5, ry2 + R * .55); ctx.stroke();
        H.text(ctx, 'rễ thần kinh', rx + s * R * .5, ry2 + R * .55 + 16, hot ? P.r : P.mute, 11, hot ? 700 : 500, 'center');
      });
      // vòng xơ: 8 lớp, lớp bên trong rách dần theo hướng bị đẩy
      const rings = 8, broken = Math.floor(D * (rings + 1.5));
      for (let i = 0; i < rings; i++) {
        const k = 1 - i / rings * .58, inner = rings - 1 - i;      // i = 0 ngoài cùng
        ctx.strokeStyle = P.g; ctx.globalAlpha = .35 + .5 * col; ctx.lineWidth = 2.2 * (.6 + col);
        const torn = inner < broken, gap = torn ? .35 + .1 * inner / rings : 0;
        ctx.beginPath(); ctx.ellipse(cx, cy, R * k, ry * k, 0, angle + gap, angle + Math.PI * 2 - gap); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // nhân nhầy: lệch và kéo dài về hướng bị đẩy
      const off = D * R * 1.02 + (p - 100) / 900 * R * .15, nx = cx + Math.cos(angle) * off * .85, ny = cy + Math.sin(angle) * off * (ry / R);
      const nr = R * .33 * (1 - .35 * deg);
      ctx.fillStyle = P.blue; ctx.globalAlpha = .75 - .35 * deg;
      ctx.beginPath(); ctx.ellipse(cx, cy, nr, nr * .8, 0, 0, 7); ctx.fill();
      if (D > .05) { for (let k = 1; k <= 14; k++) { const f = k / 14; ell(ctx, cx + (nx - cx) * f, cy + (ny - cy) * f, nr * (1 - .55 * f), nr * .8 * (1 - .5 * f)); ctx.fill(); } }
      ctx.globalAlpha = 1;
      H.text(ctx, 'nhân nhầy', cx, cy - nr - 6, P.ink, 12, 700, 'center');
      H.text(ctx, '↑ phía bụng', cx, cy - ry - 12, P.mute, 11, 500, 'center');
      H.text(ctx, 'vòng xơ', cx + R * .98, cy - ry * .62, P.g, 12, 700, 'left');
      // thanh áp lực và mức tổn thương
      const gx = big ? W * .58 : 18, gy = big ? 40 : Hh * .7, gw = big ? W * .38 : W - 36;
      const bar = (y, lab, v, max, c, txt) => { H.text(ctx, lab, gx, y - 6, P.ink, 12, 600); ctx.fillStyle = P.line; H.rrect(ctx, gx, y, gw, 14, 7); ctx.fill(); ctx.fillStyle = c; H.rrect(ctx, gx, y, Math.max(8, gw * Math.min(1, v / max)), 14, 7); ctx.fill(); H.text(ctx, txt, gx + gw, y - 6, P.ink, 12, 700, 'right'); };
      bar(gy + 12, 'Áp lực lên đĩa (đứng thẳng = 100%)', p, 300, p > suc ? P.r : p > 140 ? P.o : P.g, fmt(p) + '%');
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; const sx = gx + gw * Math.min(1, suc / 300); ctx.beginPath(); ctx.moveTo(sx, gy + 8); ctx.lineTo(sx, gy + 30); ctx.stroke();
      H.text(ctx, 'sức chịu của vòng xơ', Math.min(sx, gx + gw - 4), gy + 44, P.mute, 11, 500, sx > gx + gw * .7 ? 'right' : 'left');
      bar(gy + (big ? 80 : 70), 'Tổn thương vòng xơ', D, 1, D > .78 ? P.r : D > .5 ? P.o : P.g, D < .2 ? 'lành' : D < .5 ? 'phồng' : D < .78 ? 'lồi, rách lớp trong' : 'thoát vị');
      if (big) {
        const st = [['Lành', 0], ['Phồng', .2], ['Lồi', .5], ['Thoát vị', .78]];
        st.forEach(([n, v], i) => { const y = gy + 140 + i * 26, on = D >= v && (i === 3 || D < st[i + 1][1]); ctx.fillStyle = on ? (i === 3 ? P.r : i === 2 ? P.o : P.g) : P.line; ell(ctx, gx + 8, y - 4, 6, 6); ctx.fill(); H.text(ctx, n, gx + 22, y, on ? P.ink : P.mute, 13, on ? 700 : 500); });
      }
      const cam = hitRoot ? `Nhân nhầy chạm <b>rễ thần kinh bên ${lat > 0 ? 'phải' : 'trái'}</b>: đau lan theo mông xuống chân, tê bì; ho, hắt hơi đau tăng.` : hitCentral ? 'Nhân nhầy dồn thẳng ra sau, chèn <b>ống sống</b>: đau lưng, có thể đau cả hai chân. Yếu chân, rối loạn tiểu tiện là dấu hiệu cấp cứu.' : D > .5 ? 'Lớp trong vòng xơ đã rách, nhân nhầy lồi về phía sau: thường đau lưng tại chỗ, mỏi khi ngồi lâu.' : D > .2 ? 'Đĩa phồng nhẹ, có thể chưa đau. Đổi tư thế, nghỉ ngơi thì đĩa còn hồi lại.' : 'Đĩa lành: nhân nhầy ở giữa, các lớp vòng xơ còn nguyên.';
      const rd = `<span>${PO[pose][0]}: áp lực <b>${fmt(p)}%</b></span><span>Sức chịu vòng xơ: <b>${fmt(suc)}%</b></span><span>${cam}</span>${pose === 'nam' && D >= .55 ? '<span>Nghỉ ngơi bớt phù nề, nhưng lớp vòng xơ đã rách không liền như cũ: tránh lặp lại cúi + xoay.</span>' : ''}`;
      if (rd !== lastRd) { $('#tvrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------- 2. ĐAU – TRÀN DỊCH KHỚP GỐI: dV/dt = R_in − R_out (số 0124) ----------
   R_in = tiết nền + viêm màng hoạt dịch + kích thích do lực cắt (tư thế, góc lệch θ);
   R_out = hệ số hấp thu × V, tăng khi tập vận động nhẹ (cơ bơm). Đơn vị ml/ngày, minh hoạ. */
SIMS.push({
  id: 'trandich', dim: '2D', cat: 'Xương khớp', title: 'Đau khớp gối: dịch vào, dịch ra và vòng xoắn viêm',
  sub: 'Phương trình bác sĩ vẽ trên bảng: dV/dt = R_in − R_out. Màng hoạt dịch vừa tiết dịch vào khớp vừa hút về; tiết nhanh hơn hút thì dịch dồn lại, bao khớp căng và đau. Chỉnh mức viêm, tư thế, góc lệch chân, thử tập phục hồi nhẹ hoặc chọc hút để thấy dịch lên xuống theo ngày.',
  kw: 'khop goi tran dich dau goi thoai hoa viem mang hoat dich sun chem gut chuoi xo quy goi bap benh xuong banh che phuong trinh',
  y: [
    'Bình thường khớp gối chỉ có vài ml dịch nhờn để bôi trơn; tràn dịch xảy ra khi màng hoạt dịch tiết nhanh hơn hút về (0124-MH01). Y văn: gối khoẻ có khoảng 1–4 ml dịch; siêu âm phát hiện được lượng dịch nhỏ, còn dấu “bập bềnh xương bánh chè” thường chỉ rõ khi dịch nhiều.',
    'Tư thế sai sinh “lực cắt”: xương đùi và xương chày lệch nhau một góc θ thì ngoài lực nén còn có lực cắt làm căng dây chằng, ép sụn chêm, kích thích màng hoạt dịch tiết dịch (0124-TO01). Ngồi xổm, quỳ gối, ngồi xếp bằng, xuống dốc là những lúc gối chịu tải lớn nhất.',
    'Đau gối có nhiều thủ phạm: viêm bao hoạt dịch, thoái hoá khớp với mỏ xương, chồi xương, gút và giả gút, viêm khớp dạng thấp, tổn thương sụn chêm – dây chằng, và bệnh ở háng, cột sống “dội” xuống gối (0016-BT01, 0016-BT02, 0016-BT05).',
    'Mọi trường hợp tràn dịch nên tập phục hồi nhẹ: gấp – duỗi cổ chân, nâng chân thẳng, mở – khép vỏ sò, vuốt dẫn lưu, đứng một chân có vịn (0124-VD03). Co cơ đều giúp tuần hoàn và bạch huyết đưa dịch về, mô phỏng thể hiện bằng R_out tăng.',
    'Chọc hút chỉ là giải pháp khi dịch căng nhiều (0124): nếu nguyên nhân làm R_in tăng vẫn còn, dịch sẽ đầy lại. Bấm “Chọc hút” để thấy điều đó.',
    'Sổ đính chính số 0124: ý “lectin trong thức ăn là nguyên nhân hàng đầu gây tràn dịch” chưa đủ bằng chứng; nguyên nhân thường gặp theo y văn là thoái hoá khớp, chấn thương sụn chêm – dây chằng, gút – giả gút, viêm khớp dạng thấp, nhiễm khuẩn.',
    'Gối sưng nóng đỏ kèm sốt, sưng to nhanh sau chấn thương, không gấp duỗi được hay không chịu được sức nặng cần đi khám ngay. Số ml và số ngày trong mô phỏng là minh hoạ.'
  ],
  codes: ['0124-MH01', '0124-TO01', '0124-BT03', '0124-VD03', '0016-BT01', '0016-BT02', '0016-BT05', '0016-BT07'],
  build(root, P) {
    const PO = { nghi: ['Nghỉ, kê cao chân', 0], di: ['Đi lại vừa sức', 1], xom: ['Ngồi xổm, quỳ gối', 4], doc: ['Xuống dốc, chạy nhảy', 6] };
    root.innerHTML = `<div class="simctl">${H.range('tdv', 'Viêm màng hoạt dịch (thoái hoá, gút, chấn thương…)', 0, 100, 5, 40, '%')}${chips('tdp', 'Gối làm việc thế nào', Object.entries(PO).map(([k, v]) => [k, v[0]]), 'di')}${H.range('tdt', 'Góc lệch θ giữa đùi và cẳng chân (chân O, X)', 0, 15, 1, 3, '°')}${H.toggle('tdx', 'Tập phục hồi nhẹ mỗi ngày', false)}<div class="sctl"><label>&nbsp;</label><button class="btn ghost sm" type="button" id="tdh">Chọc hút dịch</button></div></div><div class="simread" id="tdrd"></div><div class="simview" id="tdvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#tdvw'), W => W < 600 ? 1.25 : .48, 360, 600), ctx = cv.ctx;
    let infl = .4, pose = 'di', th = 3, tap = false, V = 4, day = 0, hist = [], lastRd = '', drops = [];
    H.bindRange(root, 'tdv', '%', v => { infl = v / 100; });
    bindChips(root, 'tdp', k => { pose = k; });
    H.bindRange(root, 'tdt', '°', v => { th = v; });
    $('#tdx').onchange = e => { tap = e.target.checked; };
    $('#tdh').onclick = () => { V = Math.min(V, 2); hist.push([day, null]); };
    const rates = () => {
      const shear = PO[pose][1] * (1 + th / 6) * .35 + th * .12;  // lực cắt kích thích màng hoạt dịch
      const Rin = 1.2 + 14 * infl ** 1.3 + shear * (.4 + infl);
      const k = .38 * (tap ? 1.55 : 1) * (pose === 'nghi' ? 1.15 : 1) / (1 + Math.max(0, V - 25) / 60);
      return { Rin, Rout: k * V, k, shear };
    };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const r = rates(), dd = dt * 1.4; day += dd;
      V = Math.max(.5, V + (r.Rin - r.Rout) * dd);
      if (!hist.length || day - hist[hist.length - 1][0] > .1) hist.push([day, V]);
      while (hist.length && hist[0][0] < day - 30) hist.shift();
      const big = W >= 600, kx = big ? W * .24 : W / 2, ky = big ? Hh * .5 : Hh * .3, s = Math.min(big ? W * .16 : W * .3, Hh * (big ? .36 : .22));
      // bao khớp phồng theo V
      const sw = Math.min(1.7, 1 + Math.max(0, V - 3) / 30);
      ctx.fillStyle = V > 20 ? P.r2 : V > 8 ? P.o2 : P.blue2; ctx.strokeStyle = V > 20 ? P.r : P.blue; ctx.lineWidth = 2;
      ell(ctx, kx, ky, s * .56 * sw, s * .4 * sw); ctx.fill(); ctx.stroke();
      // xương đùi (trên), xương chày (dưới, lệch góc θ), xương bánh chè
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2;
      ctx.save(); ctx.translate(kx, ky - s * .12); H.rrect(ctx, -s * .26, -s * 1.3, s * .52, s * 1.15, 12); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, -s * .12, s * .42, s * .17, 0, 0, Math.PI); ctx.fill(); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.translate(kx, ky + s * .14); ctx.rotate(th * Math.PI / 180);
      H.rrect(ctx, -s * .38, 0, s * .76, s * .2, 6); ctx.fill(); ctx.stroke(); H.rrect(ctx, -s * .22, s * .18, s * .44, s * 1.1, 10); ctx.fill(); ctx.stroke(); ctx.restore();
      // sụn: mỏng đi khi viêm, mỏ xương khi thoái hoá nặng
      ctx.strokeStyle = P.g; ctx.lineWidth = Math.max(1.5, 6 - 4 * infl); ctx.beginPath(); ctx.moveTo(kx - s * .36, ky + s * .08); ctx.lineTo(kx + s * .36, ky + s * .08); ctx.stroke();
      if (infl > .6) { ctx.fillStyle = P.ink; [-1, 1].forEach(q => { ctx.beginPath(); ctx.moveTo(kx + q * s * .37, ky + s * .14); ctx.lineTo(kx + q * s * .5, ky + s * .1); ctx.lineTo(kx + q * s * .38, ky + s * .24); ctx.fill(); }); H.text(ctx, 'mỏ xương', kx + s * .55, ky + s * .3, P.mute, 11, 500); }
      ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ell(ctx, kx - s * .02, ky - s * .05 - (V > 20 ? s * .08 * Math.sin(day * 9) : 0), s * .12, s * .19); ctx.fill(); ctx.stroke();
      H.text(ctx, '← bánh chè', kx + s * .16, ky - s * .02, P.ink, 11, 600, 'left'); H.text(ctx, 'bao khớp, dịch', kx - s * .56 * sw, ky - s * .4 * sw - 6, V > 20 ? P.r : P.blue, 11, 700, 'left');
      // giọt dịch: vào (màng hoạt dịch) và ra (hút về)
      if (Math.random() < r.Rin * dt * .9) drops.push({ a: Math.random() * 6.28, f: 0, in: 1 });
      if (Math.random() < r.Rout * dt * .9) drops.push({ a: Math.random() * 6.28, f: 0, in: 0 });
      drops = drops.filter(d => (d.f += dt * .8) < 1);
      drops.forEach(d => { const rr = (d.in ? 1.25 - .45 * d.f : .8 + .45 * d.f), x = kx + Math.cos(d.a) * s * .56 * sw * rr, y = ky + Math.sin(d.a) * s * .4 * sw * rr; ctx.fillStyle = d.in ? P.o : P.g; ctx.globalAlpha = 1 - d.f * .6; ell(ctx, x, y, 3.5, 3.5); ctx.fill(); });
      ctx.globalAlpha = 1;
      H.text(ctx, '● tiết vào', kx - s, ky + s * 1.45, P.o, 12, 700); H.text(ctx, '● hút về', kx + s * .2, ky + s * 1.45, P.g, 12, 700);
      // đồ thị V theo ngày
      const gx = big ? W * .52 : 48, gy = big ? 36 : Hh * .62, gw = big ? W * .44 : W - 64, gh = big ? Hh - 96 : Hh * .3;
      const line = hist.filter(h => h[1] != null).map(([a, b]) => [a - Math.max(0, day - 30), b]);
      H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: 30, y0: 0, y1: 50, ylab: 'Dịch trong khớp gối, ml', yt: [4, 8, 20, 40], xt: [[0, '30 ngày trước'], [30, 'hôm nay']],
        bands: [{ lo: 0, hi: 8, c: P.g2, t: 'bình thường' }, { lo: 8, hi: 20, c: P.o2, t: 'tràn dịch nhẹ' }, { lo: 20, hi: 50, c: P.r2, t: 'căng, bập bềnh bánh chè' }],
        lines: [{ d: line, c: P.blue, w: 3 }] });
      const Vss = r.Rin / r.k;
      const nn = V > 20 ? 'Dịch căng: bao khớp giãn, đau, khó gấp gối, ấn bánh chè thấy bập bềnh.' : V > 8 ? 'Tràn dịch nhẹ: gối nặng, mỏi; siêu âm thấy dịch.' : 'Lượng dịch bình thường, đủ bôi trơn.';
      const rd = `<span>R_in <b>${fmt(r.Rin, 1)}</b> − R_out <b>${fmt(r.Rout, 1)}</b> ml/ngày → dịch <b>${fmt(V, 1)} ml</b></span><span>Nếu giữ nguyên, dịch sẽ dừng ở khoảng <b>${fmt(Vss)} ml</b></span><span>${nn}</span>${r.shear > 2 ? '<span>Lực cắt cao: tư thế này kích thích màng hoạt dịch tiết thêm.</span>' : ''}`;
      if (rd !== lastRd) { $('#tdrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------- 3. MÙI CƠ THỂ: dây chuyền ba mắt xích (số 0131) ----------
   Nách: tuyến mồ hôi lớn tiết đạm – mỡ (nhiều hay ít do gen ABCC11) → vi khuẩn ăn → thioalcohol bay hơi.
   Bàn chân: tuyến nhỏ tiết nước, giày kín giữ ẩm → vi khuẩn ăn tế bào sừng chết → axit isovaleric.
   Hơi thở: vi khuẩn kỵ khí ở lưỡi, kẽ răng phân giải đạm → H₂S, methanethiol. Thời gian tính bằng giờ, số liệu minh hoạ. */
SIMS.push({
  id: 'muicothe', dim: '2D', cat: 'Bệnh thường gặp', title: 'Mùi cơ thể: dây chuyền ba mắt xích ở nách, bàn chân và hơi thở',
  sub: 'Bác sĩ ví mặt da như một nhà hàng ngoài trời: tuyến mồ hôi dọn món, gen ABCC11 là người phục vụ, vi khuẩn là khách ăn rồi thải ra chất có mùi. Chọn vùng, kiểu gen và các cách chăm sóc để thấy cắt mắt xích nào thì mùi giảm.',
  kw: 'mui co the hoi nach hoi chan hoi mieng hoi tho abcc11 ray tai muoi nhom phen chua vi khuan mo hoi khu mui cao luoi chi nha khoa',
  y: [
    'Mùi trên da là dây chuyền ba mắt xích: tuyến mồ hôi lớn (nách, vùng kín, quầng vú, ống tai) – gen ABCC11 – vi khuẩn trên da; cắt được một mắt xích là mùi giảm (0131-LH03, 0131-MH02). Y văn: mồ hôi tuyến lớn gần như không mùi, vi khuẩn Corynebacterium, Staphylococcus hominis biến tiền chất thành thioalcohol và axit béo bay hơi có mùi.',
    'Gen ABCC11 cùng lúc quyết định ráy tai ướt hay khô và mùi nách nhiều hay ít; kiểu gen AA (ráy tai khô, phổ biến ở người Đông Á) ít mùi (0131-LH03). Khớp với nghiên cứu: biến thể 538G>A làm protein vận chuyển ABCC11 mất chức năng, tuyến lớn gần như không tiết tiền chất gây mùi.',
    'Tuyến mồ hôi nhỏ phủ khắp da, kể cả bàn chân, tiết gần như toàn nước: tự nó không hôi nhưng làm ẩm để vi khuẩn sinh sôi, nhất là trong giày tất kín. Mùi chân chủ yếu do axit isovaleric khi vi khuẩn phân giải tế bào sừng và mồ hôi.',
    'Muối nhôm và phèn chua tạo Al(OH)₃ bít cổ tuyến mồ hôi, giảm ẩm và giảm thức ăn cho vi khuẩn (0131-LH04). Lăn chống mồ hôi bôi tối lên da khô có tác dụng tốt hơn, vì ban đêm tuyến tiết ít.',
    'Hôi miệng có năm nguồn: miệng bẩn, họng – amidan, răng (sâu răng, viêm lợi, nha chu), bệnh toàn thân (gan, thận, tiểu đường) và đường tiêu hoá; phần lớn xuất phát ngay trong khoang miệng. Mùi trứng thối do H₂S, mùi bắp cải thối do methanethiol (0131-BT06). Y văn: khoảng 8–9 phần 10 ca hôi miệng có nguồn trong miệng, nhiều nhất là mảng bám mặt lưng lưỡi.',
    'Hơi thở mùi khai gợi bệnh thận, mùi trái cây gợi rối loạn đường huyết, mùi “gan” gợi bệnh gan (0131-BT06): mùi lạ mới xuất hiện cần đi khám chứ không chỉ che mùi.',
    'Mô phỏng là mô hình giản lược, mức mùi là minh hoạ. Đổ mồ hôi nhiều bất thường, mùi thay đổi đột ngột, hôi miệng kéo dài dù vệ sinh tốt nên đi khám.'
  ],
  codes: ['0131-MH02', '0131-LH03', '0131-LH04', '0131-BT06', '0131-BT05', '0131-LH01'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('mv', 'Vùng', [['nach', 'Nách'], ['chan', 'Bàn chân'], ['mieng', 'Hơi thở']], 'nach')}<div id="mvc"></div><div class="sctl"><label>&nbsp;</label><button class="btn ghost sm" type="button" id="mwash">Tắm rửa, đánh răng ngay</button></div></div><div class="simread" id="mrd"></div><div class="simview" id="mvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#mvw'), W => W < 600 ? 1.15 : .48, 340, 560), ctx = cv.ctx;
    const ngayVN = n => String(n + 1);
    let vung = 'nach', gen = 'GG', o = {}, B = .15, M = .2, F = .3, odor = 0, hour = 7, hist = [], parts = [], puffs = [], lastRd = '';
    const ctlFor = v => v === 'nach' ? chips('mg', 'Kiểu gen ABCC11 (ráy tai)', [['GG', 'GG (ráy ướt)'], ['GA', 'GA (ráy ướt)'], ['AA', 'AA (ráy khô)']], gen) + H.toggle('m1', 'Lăn chống mồ hôi muối nhôm (tối hôm trước)', false) + H.toggle('m2', 'Áo cotton thoáng (bỏ áo bó, sợi tổng hợp)', false) + H.toggle('m3', 'Lau khô nách sau khi tắm', true)
      : v === 'chan' ? H.toggle('m1', 'Giày kín cả ngày', true) + H.toggle('m2', 'Hai đôi giày đi luân phiên, phơi khô', false) + H.toggle('m3', 'Tất cotton sạch, thay mỗi ngày', false) + H.toggle('m4', 'Lau khô kẽ ngón chân', false)
      : H.toggle('m1', 'Chải răng 3 phút + chỉ nha khoa', false) + H.toggle('m2', 'Cạo lưỡi', false) + H.toggle('m3', 'Uống nước từng ngụm suốt ngày', false) + H.toggle('m4', 'Hay thở bằng miệng, miệng khô', true);
    const bindCtl = () => { $('#mvc').innerHTML = ctlFor(vung); o = {}; ['m1', 'm2', 'm3', 'm4'].forEach(k => { const i = $('#' + k); if (i) { o[k] = i.checked; i.onchange = () => { o[k] = i.checked; }; } }); bindChips(root, 'mg', g => { gen = g; }); };
    bindChips(root, 'mv', v => { vung = v; B = .15; M = .2; F = .3; odor = 0; hour = 7; hist = []; parts = []; puffs = []; bindCtl(); });
    bindCtl();
    $('#mwash').onclick = () => { B *= vung === 'mieng' ? (o.m1 ? .25 : .5) : .2; M = .1; F *= .3; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const dh = dt * 1.6; hour += dh; const ngay = Math.floor(hour / 24), h = hour % 24;
      const active = h > 6 && h < 22, nong = active ? (.5 + .5 * Math.sin((h - 9) / 13 * Math.PI)) : .15;
      let sweatW, food, dry, foodK, clean, label;
      if (vung === 'nach') {
        const g = { GG: 1, GA: .8, AA: .08 }[gen];
        sweatW = nong * (o.m1 ? .4 : 1); food = g * nong * (o.m1 ? .65 : 1); dry = (o.m2 ? .9 : .45) + (o.m3 ? .15 : 0); clean = 0; label = 'thioalcohol';
        foodK = 1;
      } else if (vung === 'chan') {
        sweatW = nong * 1.1; food = .45; dry = o.m1 ? (o.m2 ? .3 : .12) : .9; if (o.m3) dry += .2; if (o.m4) dry += .15; clean = o.m3 ? .1 : 0; label = 'axit isovaleric'; foodK = .8;
      } else {
        sweatW = o.m3 ? .9 : .35; if (o.m4) sweatW *= .45;           // M = nước bọt, càng nhiều càng rửa trôi
        food = .55 * (o.m1 ? .45 : 1) * (o.m2 ? .5 : 1) * (h < 7 ? 1.3 : 1); dry = 0; clean = (o.m1 ? .15 : 0) + (o.m2 ? .15 : 0); label = 'H₂S, methanethiol'; foodK = 1;
      }
      if (vung === 'mieng') { M += (sweatW - M) * dh * .5; F += (food - F) * dh * .4; const r = .35 * F * (1.25 - M) - clean; B = H.clamp(B + B * r * dh - B * B * .2 * dh, .03, 1.2); odor += ((B * F * (1.3 - M) * 1.6) - odor) * dh * .8; }
      else { M = H.clamp(M + (sweatW * .3 - dry * M * .8) * dh, 0, 1); F = H.clamp(F + (food * .35 - F * .12 - B * F * .25) * dh, 0, 1.5); const r = .3 * (M + .1) * (F * foodK + .15) - clean; B = H.clamp(B + B * r * dh - B * B * .15 * dh, .03, 1.2); odor += ((B * F * foodK * 1.1 + (vung === 'chan' ? B * M * .5 : 0)) - odor) * dh * .9; }
      odor = H.clamp(odor, 0, 1.4);
      if (!hist.length || hour - hist[hist.length - 1][0] > .15) hist.push([hour, odor]);
      while (hist.length && hist[0][0] < hour - 48) hist.shift();
      // cảnh: mặt cắt da (nách, chân) hoặc lưỡi (hơi thở)
      const big = W >= 600, sx = 14, sw = big ? W * .46 : W - 28, sy = big ? Hh * .5 : Hh * .34, top = 24;
      ctx.fillStyle = vung === 'mieng' ? 'rgba(214,110,120,.28)' : 'rgba(222,170,130,.3)'; ctx.fillRect(sx, sy, sw, (big ? Hh - 30 : Hh * .26) - (sy - top) * 0);
      ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath();
      for (let x = 0; x <= sw; x += 6) { const y = sy + (vung === 'mieng' ? Math.sin(x / 9) * 3 : Math.sin(x / 30) * 2); x ? ctx.lineTo(sx + x, y) : ctx.moveTo(sx, y); } ctx.stroke();
      H.text(ctx, vung === 'mieng' ? 'mặt lưng lưỡi, kẽ răng' : vung === 'chan' ? 'da gan bàn chân' : 'da nách', sx + 6, sy + 18, P.ink, 12, 700);
      // tuyến
      const nG = 5, gl = [];
      for (let i = 0; i < nG; i++) {
        const x = sx + sw * (i + .5) / nG, apo = vung === 'nach' && i % 2 === 0;
        if (vung === 'mieng') { ctx.fillStyle = P.blue; ctx.globalAlpha = .25 + .5 * M; ell(ctx, x, sy + 46, 10, 6); ctx.fill(); ctx.globalAlpha = 1; gl.push([x, 0]); continue; }
        const dy = apo ? 70 : 42; ctx.strokeStyle = apo ? P.o : P.blue; ctx.lineWidth = apo ? 3 : 2;
        ctx.beginPath(); ctx.moveTo(x, sy); ctx.lineTo(x, sy + dy - 8); ctx.stroke(); ell(ctx, x, sy + dy, apo ? 12 : 7, apo ? 9 : 6); ctx.stroke();
        if (o.m1 && vung === 'nach') { ctx.fillStyle = P.mute; ctx.fillRect(x - 5, sy - 3, 10, 5); }
        gl.push([x, apo ? 1 : 0]);
      }
      H.text(ctx, vung === 'nach' ? '● tuyến lớn: đạm, mỡ  ● tuyến nhỏ: nước' : vung === 'chan' ? '● tuyến nhỏ: gần như toàn nước' : '● nước bọt rửa trôi, mang oxy', sx + 6, Math.min(Hh - 8, sy + 100), P.mute, 11, 600);
      // hạt: nước (xanh dương), "món ăn" đạm – mỡ – tế bào chết (cam), vi khuẩn (xanh lá), mùi (tím)
      gl.forEach(([x, apo]) => {
        if (Math.random() < dt * (apo ? food * 3 : sweatW * 2.2)) parts.push({ x: x + (Math.random() - .5) * 6, y: sy - 2, k: apo ? 'f' : 'w', a: 1 });
      });
      if (vung !== 'nach' && Math.random() < dt * food * 2.4) parts.push({ x: sx + Math.random() * sw, y: sy - 2, k: 'f', a: 1 });
      parts.forEach(p => { p.y -= dt * 4; p.x += (Math.random() - .5) * dt * 10; p.a -= dt * (p.k === 'w' ? .35 + dry * .5 : .15); });
      parts = parts.filter(p => p.a > 0).slice(-160);
      parts.forEach(p => { ctx.fillStyle = p.k === 'w' ? P.blue : P.o; ctx.globalAlpha = p.a * .8; ell(ctx, p.x, p.y - 4, p.k === 'w' ? 3 : 3.5, p.k === 'w' ? 4 : 3); ctx.fill(); });
      ctx.globalAlpha = 1;
      const nb = Math.round(4 + B * 46);
      for (let i = 0; i < nb; i++) { const x = sx + ((i * 97.3) % sw), y = sy - 6 - ((i * 37.1) % 22) + Math.sin(hour * 3 + i) * 1.5; ctx.fillStyle = P.g; ell(ctx, x, y, 4.5, 2.6); ctx.fill(); }
      if (Math.random() < dt * odor * 7) puffs.push({ x: sx + Math.random() * sw, y: sy - 24, a: 1 });
      puffs.forEach(p => { p.y -= dt * 22; p.a -= dt * .45; }); puffs = puffs.filter(p => p.a > 0 && p.y > top);
      ctx.strokeStyle = P.purple; ctx.lineWidth = 2; puffs.forEach(p => { ctx.globalAlpha = p.a; ctx.beginPath(); for (let k = 0; k < 4; k++) { const yy = p.y - k * 6; ctx.moveTo(p.x - 4, yy); ctx.quadraticCurveTo(p.x, yy - 3, p.x + 4, yy); } ctx.stroke(); });
      ctx.globalAlpha = 1;
      H.text(ctx, '≈ ' + label, sx + sw - 4, top + 14, P.purple, 12, 700, 'right');
      // đồng hồ mùi + đồ thị 48 giờ
      const gx = big ? W * .56 : 44, gw = big ? W * .4 : W - 60, gy = big ? 40 : Hh * .64, gh = big ? Hh - 100 : Hh * .26;
      const d = hist.map(([a, b]) => [a - (hour - 48), b * 100 / 1.4]);
      H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: 48, y0: 0, y1: 100, ylab: 'Mức mùi (minh hoạ)', yt: [25, 50, 75], xt: [[0, '48 giờ trước'], [48, 'bây giờ']],
        bands: [{ lo: 0, hi: 25, c: P.g2, t: 'gần như không mùi' }, { lo: 60, hi: 100, c: P.r2, t: 'người bên cạnh thấy' }], lines: [{ d, c: P.purple, w: 3 }] });
      const mu = odor * 100 / 1.4, mt = mu < 25 ? 'gần như không mùi' : mu < 60 ? 'có mùi khi lại gần' : 'mùi rõ, người bên cạnh thấy';
      const goi = vung === 'nach' ? (gen === 'AA' ? 'Kiểu gen AA: tuyến lớn gần như không tiết “món ăn”, mắt xích thứ hai đã đứt.' : !o.m1 ? 'Thử bật muối nhôm: bít bớt cổ tuyến, giảm cả nước lẫn “món ăn”.' : !o.m2 ? 'Áo thoáng làm da khô nhanh, vi khuẩn chậm sinh sôi.' : 'Ba mắt xích đều đã bị cắt bớt.')
        : vung === 'chan' ? (o.m1 && !o.m2 ? 'Giày kín cả ngày giữ ẩm: thử hai đôi luân phiên, tất cotton, lau khô kẽ chân.' : 'Chân khô thoáng thì vi khuẩn không sinh sôi kịp.')
          : (o.m4 ? 'Thở miệng làm khô nước bọt, vi khuẩn kỵ khí ở lưỡi phát triển.' : !o.m2 ? 'Mảng bám lưỡi là nguồn mùi lớn nhất: thử bật cạo lưỡi.' : 'Mùi lạ (khai, trái cây, mùi gan) dù vệ sinh tốt: nên đi khám.');
      const rd = `<span>Ngày ${ngayVN(ngay)} · <b>${String(Math.floor(h)).padStart(2, '0')}:00</b></span><span>Vi khuẩn (mức): <b>${fmt(B * 100)}</b> · độ ẩm: <b>${fmt(M * 100)}%</b></span><span>Mùi: <b>${mt}</b></span><span>${goi}</span>`;
      if (rd !== lastRd) { $('#mrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});
window.HK_SIMPACE = Object.assign(window.HK_SIMPACE || {}, { thoatvi: .7, trandich: .6, muicothe: .6 });
})();
