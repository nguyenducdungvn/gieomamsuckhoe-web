/* ================= Bản 17: thủ tính, phản hồi dương, đau bàng quang, lạnh tay chân (số 0144, phát 12/12/2026) =================
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng).
   Mô phỏng theo y văn; chỗ chương trình nói lẫn được ghi đối chiếu ở mảng y. Không ghi liều thuốc, vi chất. */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;
const chips = (key, label, items, on) => `<div class="sctl"><label>${label}</label><div class="row" role="group" aria-label="${label}">${items.map(([k, n]) => `<button class="chip ${k === on ? 'on' : ''}" type="button" data-${key}="${k}">${n}</button>`).join('')}</div></div>`;
const bindChips = (root, key, f) => { const bs = root.querySelectorAll(`[data-${key}]`); bs.forEach(b => b.onclick = () => { bs.forEach(x => x.classList.toggle('on', x === b)); f(b.dataset[key]); }); };
const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
const sgn = (x, d = 1) => (x > 0.0001 ? '+' : x < -0.0001 ? '−' : '') + fmt(Math.abs(x), d);
const ell = (ctx, x, y, rx, ry) => { ctx.beginPath(); ctx.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, 7); };
const circ = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, Math.max(.5, r), 0, 7); };

/* ---------- 1. THỦ TÍNH: HAI BÀN TAY PHÂN TỬ, PHÂN CỰC KẾ, Ổ KHOÁ ----------
   Phân tử alanin: cacbon bất đối với 4 nhóm H, COOH, CH3, NH2 ở 4 đỉnh tứ diện.
   Dạng L dựng theo quy tắc “CORN”: nhìn với H hướng về phía mắt, COOH → CH3 → NH2 đi theo chiều kim đồng hồ.
   Dạng D = ảnh gương (x → −x). Góc quay α = [α] × l × c × (2p − 1), p = phần đồng phân (+). */
const TT_G = [{ n: 'H', c: 'mute', r: .5 }, { n: 'COOH', c: 'r', r: .82 }, { n: 'CH₃', c: 'g', r: .74 }, { n: 'NH₂', c: 'blue', r: .74 }];
const TT_L = (() => { const s = Math.sqrt(8 / 9), z = -1 / 3, a = d => d * Math.PI / 180; return [[0, 0, 1], [s * Math.cos(a(90)), s * Math.sin(a(90)), z], [s * Math.cos(a(-30)), s * Math.sin(a(-30)), z], [s * Math.cos(a(210)), s * Math.sin(a(210)), z]]; })();
const TT_D = TT_L.map(([x, y, z]) => [-x, y, z]);
const rot3 = ([x, y, z], yaw, pit, rol) => {
  let c = Math.cos(yaw), s = Math.sin(yaw); [x, z] = [x * c + z * s, -x * s + z * c];
  c = Math.cos(pit); s = Math.sin(pit); [y, z] = [y * c - z * s, y * s + z * c];
  c = Math.cos(rol); s = Math.sin(rol); [x, y] = [x * c - y * s, x * s + y * c];
  return [x, y, z];
};
const TT_SUB = {
  asc: { n: 'Vitamin C', a: 21, p: 'L-ascorbic acid', m: 'D-ascorbic acid', nat: 1, t: 'Vitamin C thật là L-ascorbic acid và nó quay PHẢI (+). Chữ L là cấu hình, không phải “quay trái”.' },
  glu: { n: 'Glucose', a: 52.7, p: 'D-glucose', m: 'L-glucose', nat: 1, t: 'D-glucose quay phải (+). L-glucose quay trái và cơ thể không dùng được làm năng lượng.' },
  fru: { n: 'Fructose', a: 92, p: 'L-fructose', m: 'D-fructose', nat: -1, t: 'D-fructose (đường trái cây) quay TRÁI (−) rất mạnh mà vẫn là đường dinh dưỡng bình thường: chữ D không có nghĩa “quay phải”.' },
  ala: { n: 'Alanin', a: 2, p: 'L-alanin', m: 'D-alanin', nat: 1, t: 'L-alanin quay phải nhẹ trong nước dù là “L-axit amin”: cách gọi tắt “axit amin quay trái” không dùng để đọc nhãn được.' }
};
/* các mặt tam giác của tứ diện: mặt đối diện đỉnh v, ba nhóm xếp ngược chiều kim đồng hồ khi nhìn từ ngoài vào */
const ttFaces = P3 => [0, 1, 2, 3].map(v => { let [a, b, c] = [0, 1, 2, 3].filter(i => i !== v); const u = P3[b].map((x, i) => x - P3[a][i]), w = P3[c].map((x, i) => x - P3[a][i]); const cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (-(P3[v][0] * cr[0] + P3[v][1] * cr[1] + P3[v][2] * cr[2]) < 0) [b, c] = [c, b]; return { v, tri: [a, b, c] }; });
const TT_SITES = ttFaces(TT_L)[0].tri;   // ổ khoá: ba túi bám đúng thứ tự của dạng L (mặt đối diện H)
const ttOrients = P3 => { const out = []; ttFaces(P3).forEach(f => [0, 1, 2].forEach(r => { const at = [0, 1, 2].map(i => f.tri[(i + r) % 3]); out.push({ up: f.v, at, sc: at.filter((g, i) => g === TT_SITES[i]).length }); })); return out; };

SIMS.push({
  id: 'thutinh', dim: '2D', cat: 'Vi chất', title: 'Hai bàn tay phân tử: thủ tính và ánh sáng phân cực',
  sub: 'Ba góc nhìn về đồng phân quang học. Xoay hai phân tử gương soi để thấy chúng không bao giờ chồng khít; pha hai đồng phân trong ống phân cực kế để thấy góc quay đổi theo tỉ lệ, 50/50 thì bằng 0; rồi đưa từng dạng vào “ổ khoá” thụ thể. Lưu ý: chữ D/L trên nhãn là cấu hình, không phải chiều quay.',
  kw: 'thu tinh dong phan quang hoc doi quang quay trai quay phai anh sang phan cuc phan cuc ke Pasteur Malus raxemic racemic chirality ban tay o khoa chia khoa thu the L-ascorbic vitamin C vitamin E d-alpha dl-alpha RRR all-rac methylfolate 6S folate alanin fructose glucose nhan vi chat',
  y: [
    'Pasteur (1848) tách tay từng tinh thể muối tartrat thành hai lọ: hai dung dịch quay mặt phẳng ánh sáng phân cực những góc bằng nhau nhưng ngược chiều; trộn 1:1 thì góc quay bằng 0 (0144-MH01). Y văn xác nhận: hỗn hợp raxemic không làm quay ánh sáng, góc quay tỉ lệ thuận với độ dư đối quang (định luật Biot). Đá băng lan nổi bật vì lưỡng chiết (khúc xạ kép) mạnh, không phải vì “phản xạ tốt nhất”.',
    'Năm 1874 van ’t Hoff và Le Bel (độc lập) đề xuất mô hình cacbon tứ diện; Kelvin đặt tên chirality trong bài giảng 1893, in năm 1894: vật không chồng khít được lên ảnh gương của nó, như hai bàn tay (0144-MH02). Chương trình có lúc nói “1974”: đúng là 1874.',
    'Sổ đính chính 0144: D/L (cấu hình theo glyceraldehyd, Fischer) và R/S (Cahn–Ingold–Prelog) KHÔNG cho biết chiều quay; (+)/(−) phải đo bằng máy (IUPAC). Ví dụ: L-ascorbic acid quay phải, D-fructose quay trái, L-alanin quay phải. Đừng né L-ascorbic acid hay L-methylfolate vì tưởng “quay trái là kém”.',
    'Vitamin E: d-alpha-tocopherol (RRR, chữ “d” thường là ký hiệu cũ của quay phải) là dạng tự nhiên; dl-alpha-tocopherol (all-rac) là hỗn hợp 8 đồng phân, theo khối lượng có hoạt tính khoảng một nửa, kém hiệu lực chứ không “độc” (IOM 2000; NIH ODS). Folate hoạt động là (6S)-5-MTHF, tức L-methylfolate; dạng (6R) không có hoạt tính.',
    'Ổ khoá – chìa khoá là mô hình của Emil Fischer (1894); mô hình “ba điểm bám” (Easson và Stedman, 1933) giải thích vì sao thụ thể chỉ khớp đủ với một đối quang, ảnh gương nhiều nhất bám được hai điểm. Nobel Hoá học 2001 và 2021 là giải về xúc tác bất đối, không phải giải y học về ổ khoá. Mô phỏng là mô hình giản lược, góc quay trên hình được phóng to cho dễ thấy.'
  ],
  codes: ['0144-MH01', '0144-MH02', '0144-LS02', '0144-LS03', '0144-TD02', '0144-LH08'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('ttv', 'Xem', [['tay', 'Hai bàn tay phân tử'], ['pck', 'Phân cực kế'], ['khoa', 'Ổ khoá thụ thể']], 'tay')}
      <div id="ttc1" style="display:contents">${H.range('tty', 'Xoay phân tử bên phải (hoặc kéo trên hình)', 0, 360, 5, 200, '°')}${H.toggle('ttov', 'Thử chồng lên phân tử bên trái', false)}<div class="sctl"><label>&nbsp;</label><button class="btn ghost sm" type="button" id="ttbest">Tìm góc khớp nhất</button></div></div>
      <div id="ttc2" style="display:none">${chips('tts', 'Chất trong ống', Object.entries(TT_SUB).map(([k, v]) => [k, v.n]), 'asc')}${H.range('ttp', 'Tỉ lệ đồng phân quay phải (+) trong hỗn hợp', 0, 100, 1, 100, '%')}</div>
      <div id="ttc3" style="display:none">${chips('ttk', 'Đưa chìa vào ổ', [['L', 'Dạng L (đúng tay)'], ['D', 'Dạng D (ảnh gương)']], 'L')}<div class="sctl"><label>&nbsp;</label><button class="btn ghost sm" type="button" id="ttre">Thử lại từ đầu</button></div></div>
    </div><div class="simread" id="ttrd"></div><div class="simview" id="ttvw"></div>
    <div class="simread" style="margin-top:10px"><span><b>Đọc nhãn cho đúng</b></span><span>L-ascorbic acid: cấu hình L, quay <b>phải (+)</b></span><span>D-fructose: cấu hình D, quay <b>trái (−)</b></span><span>L-alanin: quay <b>phải (+)</b></span><span>d-alpha-tocopherol = <b>RRR</b>, dạng tự nhiên</span><span>dl-alpha-tocopherol = <b>all-rac</b>, 8 đồng phân, hoạt tính ≈ ½</span><span>L-methylfolate = <b>(6S)</b>-5-MTHF, dạng hoạt động</span></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#ttvw'), W => W < 600 ? 1.5 : .5, 420, 600), ctx = cv.ctx;
    let view = 'tay', yaw = 200 * Math.PI / 180, pit = 0, rol = 0, ov = false, anim = null, sub = 'asc', pp = 1, ppS = 1, key = 'L', kt = 0, lastRd = '', t = 0;
    const PIT0 = -1.15, YAW0 = -.35;
    bindChips(root, 'ttv', k => { view = k; ['tay', 'pck', 'khoa'].forEach((v, i) => { $('#ttc' + (i + 1)).style.display = v === k ? 'contents' : 'none'; }); });
    const yawIn = $('#tty');
    H.bindRange(root, 'tty', '°', v => { yaw = v * Math.PI / 180; anim = null; });
    const setYawUI = () => { const d = ((Math.round(yaw * 180 / Math.PI / 5) * 5) % 360 + 360) % 360; yawIn.value = d; $('#ttyo').textContent = d + ' °'; };
    $('#ttov').onchange = e => { ov = e.target.checked; };
    $('#ttbest').onclick = () => {
      let best = null;
      for (let i = 0; i < 36; i++) for (let j = 0; j < 36; j++) for (let k = 0; k < 36; k++) {
        const y = i * Math.PI / 18, p = j * Math.PI / 18, r = k * Math.PI / 18;
        let m = 0, d = 0;
        TT_D.forEach((q, g) => { const a = rot3(q, y, p, r), b = TT_L[g]; const e = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); d += e; if (e < .3) m++; });
        const sc = m * 100 - d; if (!best || sc > best.sc) best = { sc, y, p, r };
      }
      anim = { y: best.y, p: best.p, r: best.r }; ov = true; $('#ttov').checked = true;
    };
    bindChips(root, 'tts', k => { sub = k; });
    H.bindRange(root, 'ttp', '%', v => { pp = v / 100; });
    bindChips(root, 'ttk', k => { key = k; kt = 0; });
    $('#ttre').onclick = () => { kt = 0; };
    // kéo để xoay phân tử bên phải
    let drag = null; cv.c.style.touchAction = 'pan-y';
    cv.c.addEventListener('pointerdown', e => { if (view !== 'tay') return; drag = [e.clientX, e.clientY, yaw, pit]; anim = null; });
    cv.c.addEventListener('pointermove', e => { if (!drag || (e.pointerType === 'mouse' && !e.buttons)) return; yaw = drag[2] + (e.clientX - drag[0]) * .012; pit = H.clamp(drag[3] + (e.clientY - drag[1]) * .01, -1.4, 1.4); setYawUI(); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => cv.c.addEventListener(n, () => { drag = null; }));

    const drawMol = (P3, cx, cy, R, ya, pi, ro, alpha, lab, nolab) => {
      const pts = P3.map((q, g) => { const a = rot3(rot3(q, ya, pi, ro), YAW0, PIT0, 0); return { g, x: cx + a[0] * R, y: cy - a[1] * R, z: a[2] }; });
      ctx.globalAlpha = alpha;
      pts.slice().sort((a, b) => a.z - b.z).forEach(p => {
        ctx.strokeStyle = P.mute; ctx.lineWidth = 3 + p.z * 1.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(p.x, p.y); ctx.stroke();
        if (p.z < 0) drawAtom(p, R, nolab);
      });
      ctx.fillStyle = P.ink; circ(ctx, cx, cy, R * .13); ctx.fill();
      H.text(ctx, 'C*', cx, cy + 4, P.bg, 11, 700, 'center');
      pts.filter(p => p.z >= 0).sort((a, b) => a.z - b.z).forEach(p => drawAtom(p, R, nolab));
      ctx.globalAlpha = 1;
      if (lab) H.text(ctx, lab, cx, cy + R * 1.35, P.ink, 13, 700, 'center');
      return pts;
    };
    const drawAtom = (p, R, nolab) => { const g = TT_G[p.g], r = R * .2 * g.r * (1 + p.z * .18); ctx.fillStyle = P[g.c]; circ(ctx, p.x, p.y, r); ctx.fill(); ctx.strokeStyle = P.bg; ctx.lineWidth = 1.5; ctx.stroke(); if (!nolab) H.text(ctx, g.n, p.x, p.y + 4, g.c === 'mute' ? P.bg : '#fff', Math.max(10, Math.round(r * .75)), 700, 'center'); };

    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const big = W >= 600;
      let rd = '';
      if (view === 'tay') {
        if (anim) { const k = Math.min(1, dt * 3 + .02); const d = (a, b) => { let x = (b - a) % (2 * Math.PI); if (x > Math.PI) x -= 2 * Math.PI; if (x < -Math.PI) x += 2 * Math.PI; return x; }; yaw += d(yaw, anim.y) * k; pit += d(pit, anim.p) * k; rol += d(rol, anim.r) * k; setYawUI(); }
        else rol += (0 - rol) * Math.min(1, dt * 3);
        const R = Math.min(big ? W * .16 : W * .32, Hh * (big ? .3 : .2));
        const cyA = big ? Hh * .48 : Hh * .26, cxL = big ? W * .27 : W / 2, cxR = big ? W * .73 : W / 2, cyR = big ? cyA : Hh * .7;
        // gương soi
        ctx.strokeStyle = P.blue; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath();
        if (big) { ctx.moveTo(W / 2, 30); ctx.lineTo(W / 2, Hh - 30); } else { ctx.moveTo(20, Hh * .48); ctx.lineTo(W - 20, Hh * .48); }
        ctx.stroke(); ctx.setLineDash([]);
        H.text(ctx, 'gương', big ? W / 2 + 6 : W - 22, big ? 44 : Hh * .48 - 6, P.blue, 11, 600, big ? 'left' : 'right');
        const pL = drawMol(TT_L, cxL, cyA, R, 0, 0, 0, 1, 'Dạng L (giữ nguyên)');
        if (ov) {
          const pD = drawMol(TT_D, cxL, cyA, R, yaw, pit, rol, .5, '', true);
          let m = 0; pL.forEach((p, i) => { if (Math.hypot(p.x - pD[i].x, p.y - pD[i].y) < R * .3 && Math.abs(p.z - pD[i].z) < .3) { m++; ctx.strokeStyle = P.g; ctx.lineWidth = 3; circ(ctx, p.x, p.y, R * .24); ctx.stroke(); } });
          drawMol(TT_D, cxR, cyR, R, yaw, pit, rol, .35, 'Dạng D (đang chồng sang trái)');
          rd = `<span>Chồng thử: khớp <b>${m}/4</b> nhóm</span><span>${m >= 2 ? 'Khớp tối đa là 2: hai nhóm còn lại luôn đổi chỗ cho nhau, như úp hai lòng bàn tay vào nhau.' : 'Thử xoay tiếp, hoặc bấm “Tìm góc khớp nhất”.'}</span>`;
        } else {
          drawMol(TT_D, cxR, cyR, R, yaw, pit, rol, 1, 'Dạng D (ảnh gương, xoay được)');
          rd = '<span>Hai phân tử có cùng 4 nhóm, cùng khối lượng, cùng điểm sôi; chỉ khác cách xếp trong không gian.</span><span>Bật “Thử chồng” để đặt dạng D lên dạng L.</span>';
        }
        H.text(ctx, big ? 'Cacbon bất đối C* nối 4 nhóm khác nhau ở 4 đỉnh tứ diện' : 'C* nối 4 nhóm khác nhau (tứ diện)', 12, 20, P.mute, 12, 500);
      } else if (view === 'pck') {
        const S = TT_SUB[sub]; ppS += (pp - ppS) * Math.min(1, dt * 6);
        const ee = 2 * ppS - 1, alpha = S.a * 1 * .1 * ee;           // ống 1 dm, nồng độ 0,1 g/mL
        const vis = H.clamp(ee * 60, -60, 60) * Math.PI / 180;       // góc vẽ (phóng to)
        const y0 = big ? Hh * .36 : Hh * .25, x0 = 14, x1 = W - 14, L = x1 - x0;
        const xs = big ? [x0 + L * .05, x0 + L * .17, x0 + L * .3, x0 + L * .7, x0 + L * .84, x0 + L * .96] : [x0 + L * .04, x0 + L * .14, x0 + L * .25, x0 + L * .75, x0 + L * .86, x0 + L * .96];
        // chùm sáng
        ctx.fillStyle = P.yel; ctx.globalAlpha = .18; ctx.fillRect(xs[0], y0 - 10, xs[5] - xs[0], 20); ctx.globalAlpha = 1;
        ctx.fillStyle = P.yel; circ(ctx, xs[0], y0, 12); ctx.fill();
        H.text(ctx, 'đèn', xs[0], y0 + 34, P.mute, 11, 600, 'center');
        const disk = (x, ang, lab) => { ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ell(ctx, x, y0, 9, 26); ctx.fill(); ctx.stroke(); ctx.strokeStyle = P.blue; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + Math.sin(ang) * 6, y0 - Math.cos(ang) * 20); ctx.lineTo(x - Math.sin(ang) * 6, y0 + Math.cos(ang) * 20); ctx.stroke(); H.text(ctx, lab, x, y0 + 44, P.mute, 11, 600, 'center'); };
        disk(xs[1], 0, big ? 'kính phân cực' : 'phân cực');
        // ống dung dịch với các phân tử (+) và (−)
        ctx.fillStyle = P.blue2; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; H.rrect(ctx, xs[2], y0 - 24, xs[3] - xs[2], 48, 10); ctx.fill(); ctx.stroke();
        const N = 48; for (let i = 0; i < N; i++) { const px = xs[2] + 8 + ((i * .5698403 + .3) % 1) * (xs[3] - xs[2] - 16), py = y0 - 16 + ((i * .7548777 + .6) % 1) * 32 + Math.sin(t * 2 + i) * 1.5; const plus = ((i * .4142136 + .1) % 1) < ppS; ctx.fillStyle = plus ? P.g : P.purple; circ(ctx, px, py, 3.2); ctx.fill(); }
        H.text(ctx, 'ống 1 dm, dung dịch 0,1 g/mL', (xs[2] + xs[3]) / 2, y0 + (big ? 44 : 60), P.mute, 11, 600, 'center');
        disk(xs[4], vis, big ? 'kính phân tích' : 'phân tích');
        // mắt + mặt đồng hồ đọc góc
        ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ell(ctx, xs[5], y0, 11, 6); ctx.stroke(); ctx.fillStyle = P.ink; circ(ctx, xs[5], y0, 3); ctx.fill(); H.text(ctx, 'mắt', xs[5], y0 + 34, P.mute, 11, 600, 'center');
        // cửa sổ nhìn dọc chùm sáng: mặt phẳng dao động xoay dần khi đi qua ống
        const wy = y0 - (big ? 78 : 62), wr = big ? 18 : 13;
        for (let i = 0; i <= 4; i++) { const x = xs[2] + (xs[3] - xs[2]) * i / 4, a = vis * i / 4; ctx.strokeStyle = P.line; ctx.lineWidth = 1.5; circ(ctx, x, wy, wr); ctx.stroke(); ctx.strokeStyle = P.blue; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + Math.sin(a) * wr * .85, wy - Math.cos(a) * wr * .85); ctx.lineTo(x - Math.sin(a) * wr * .85, wy + Math.cos(a) * wr * .85); ctx.stroke(); }
        H.text(ctx, big ? 'mặt phẳng dao động của ánh sáng, nhìn dọc chùm sáng (góc vẽ phóng to)' : 'mặt phẳng dao động (vẽ phóng to)', (xs[2] + xs[3]) / 2, wy - wr - 8, P.mute, 11, 500, 'center');
        // mặt số lớn
        const dx = big ? W * .2 : W / 2, dy = big ? Hh * .76 : Hh * .66, dr = Math.min(big ? Hh * .19 : W * .26, 90);
        ctx.strokeStyle = P.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(dx, dy, dr, Math.PI, 2 * Math.PI); ctx.stroke();
        for (let k = -6; k <= 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 12; ctx.beginPath(); ctx.moveTo(dx + Math.cos(a) * dr, dy + Math.sin(a) * dr); ctx.lineTo(dx + Math.cos(a) * (dr - (k % 3 ? 5 : 10)), dy + Math.sin(a) * (dr - (k % 3 ? 5 : 10))); ctx.stroke(); }
        H.arrow(ctx, dx, dy, dx + Math.sin(vis) * dr * .9, dy - Math.cos(vis) * dr * .9, Math.abs(ee) < .02 ? P.mute : ee > 0 ? P.g : P.purple, 3);
        H.text(ctx, 'trái (−)', dx - dr, dy + 16, P.purple, 11, 600, 'center'); H.text(ctx, 'phải (+)', dx + dr, dy + 16, P.g, 11, 600, 'center');
        H.text(ctx, sgn(alpha, alpha && Math.abs(alpha) < 1 ? 2 : 1) + '°', dx, dy + 22, P.ink, 20, 700, 'center');
        // thanh tỉ lệ
        const bx = big ? W * .44 : 18, bw = big ? W * .5 : W - 36, by = big ? Hh * .66 : Hh * .86;
        H.text(ctx, `${S.p} (+) và ${S.m} (−)`, bx, by - 10, P.ink, 12, 700);
        ctx.fillStyle = P.purple; H.rrect(ctx, bx, by, bw, 16, 8); ctx.fill(); ctx.fillStyle = P.g; H.rrect(ctx, bx, by, Math.max(8, bw * ppS), 16, 8); ctx.fill();
        ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(bx + bw / 2, by - 4); ctx.lineTo(bx + bw / 2, by + 20); ctx.stroke();
        H.text(ctx, fmt(ppS * 100) + '% (+)', bx, by + 34, P.g, 12, 700); H.text(ctx, fmt(100 - ppS * 100) + '% (−)', bx + bw, by + 34, P.purple, 12, 700, 'right');
        H.text(ctx, '50/50', bx + bw / 2, by + 34, P.mute, 11, 600, 'center');
        const rac = Math.abs(ee) < .015;
        rd = `<span>${S.n}: độ quay riêng của ${S.nat > 0 ? S.p : S.m} khoảng <b>${S.nat > 0 ? '+' : '−'}${fmt(S.a, S.a % 1 ? 1 : 0)}°</b></span><span>Dư đối quang: <b>${fmt(Math.abs(ee) * 100)}%</b> → góc đo được <b>${sgn(alpha, Math.abs(alpha) < 1 ? 2 : 1)}°</b>${rac ? ' (hỗn hợp raxemic: hai bên triệt tiêu nhau)' : ''}</span><span>${S.t}</span>`;
      } else {
        // ổ khoá: thụ thể có ba túi bám; chìa khoá lần lượt thử các hướng
        const seq = (() => { const o = ttOrients(key === 'L' ? TT_L : TT_D); if (key === 'L') return [o.find(x => x.up === 0 && x.sc === 0), o.find(x => x.up === 0 && x.sc === 3)]; const a = o.filter(x => x.up === 0); const b = o.filter(x => x.up !== 0 && x.sc === 2)[0]; return [...a, b]; })();
        kt += dt; const PH = 1.9, idx = Math.min(seq.length - 1, Math.floor(kt / PH)), ph = kt - idx * PH, cur = seq[idx];
        if (key === 'D' && kt > PH * seq.length + 1.6) kt = 0;
        const done = idx === seq.length - 1 && ph > .6;
        const cx = W / 2, sr = big ? Math.min(150, Hh * .3) : Math.min(W * .36, Hh * .27), rcy = big ? Hh * .44 : Hh * .52, pr = big ? 28 : 22, ar = pr * .8;
        const pos = [-150, -30, 90].map(d => { const a = d * Math.PI / 180; return [cx + Math.cos(a) * sr * .9, rcy + Math.sin(a) * sr * .62]; });
        // thân thụ thể
        ctx.fillStyle = P.panel; ctx.strokeStyle = P.line; ctx.lineWidth = 2; H.rrect(ctx, cx - sr * 1.35, rcy - sr * .78, sr * 2.7, sr * 1.78, 24); ctx.fill(); ctx.stroke();
        H.text(ctx, 'Thụ thể / enzyme (dựng từ L-axit amin)', cx, rcy + sr + 18, P.mute, 12, 600, 'center');
        const drop = H.clamp(1 - ph / .6, 0, 1), oy = -drop * sr * 1.4, cy0 = rcy + oy;
        pos.forEach(([x, y], i) => { const g = TT_G[TT_SITES[i]]; ctx.setLineDash([4, 3]); ctx.strokeStyle = P[g.c]; ctx.lineWidth = 2; circ(ctx, x, y, pr); ctx.stroke(); ctx.setLineDash([]); H.text(ctx, 'túi ' + g.n, x, y + (i === 2 ? pr + 16 : -pr - 8), P[g.c], 11, 700, 'center'); });
        // chìa khoá
        ctx.globalAlpha = .92;
        ctx.strokeStyle = P.mute; ctx.lineWidth = 3; pos.forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(cx, cy0); ctx.lineTo(x, y + oy); ctx.stroke(); });
        cur.at.forEach((g, i) => { const [x, y] = pos[i], G = TT_G[g]; ctx.fillStyle = P[G.c]; circ(ctx, x, y + oy, ar * (G.r + .2)); ctx.fill(); H.text(ctx, G.n, x, y + oy + 4, G.c === 'mute' ? P.bg : '#fff', big ? 12 : 11, 700, 'center'); });
        const up = TT_G[cur.up]; ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy0); ctx.lineTo(cx, cy0 - 22); ctx.stroke();
        ctx.fillStyle = P[up.c]; circ(ctx, cx, cy0 - 30, up.c === 'mute' ? 11 : 16); ctx.fill();
        H.text(ctx, up.n, cx, cy0 - 26, up.c === 'mute' ? P.bg : '#fff', 10, 700, 'center');
        ctx.fillStyle = P.ink; circ(ctx, cx, cy0, 7); ctx.fill();
        H.text(ctx, '↑ chĩa ra ngoài: ' + up.n, cx, cy0 - 52, P.mute, 11, 600, 'center');
        ctx.globalAlpha = 1;
        if (!drop) cur.at.forEach((g, i) => { const [x, y] = pos[i], ok = g === TT_SITES[i]; ctx.strokeStyle = ok ? P.g : P.r; ctx.lineWidth = 3; circ(ctx, x, y, pr + 4); ctx.stroke(); if (!ok) { const q = x + pr * .75, r2 = y - pr * .75; ctx.beginPath(); ctx.moveTo(q - 5, r2 - 5); ctx.lineTo(q + 5, r2 + 5); ctx.moveTo(q + 5, r2 - 5); ctx.lineTo(q - 5, r2 + 5); ctx.stroke(); } });
        if (done && cur.sc === 3) { ctx.strokeStyle = P.g; ctx.lineWidth = 3; ctx.globalAlpha = .4 + .4 * Math.sin(t * 6) ** 2; for (let k = 1; k <= 3; k++) { ctx.beginPath(); ctx.arc(cx, rcy + sr + 26, k * 12, .2 * Math.PI, .8 * Math.PI); ctx.stroke(); } ctx.globalAlpha = 1; H.text(ctx, 'tín hiệu', cx + 48, rcy + sr + 50, P.g, 11, 700, 'left'); }
        H.text(ctx, key === 'L' ? 'Chìa dạng L' : 'Chìa dạng D (ảnh gương)', 12, 20, P.ink, 13, 700);
        H.text(ctx, `Lượt thử ${idx + 1}/${seq.length}: bám ${drop ? '…' : cur.sc + '/3'} điểm`, 12, 38, drop ? P.mute : cur.sc === 3 ? P.g : P.o, 12, 700);
        const msg = drop ? 'Chìa đang hạ xuống ổ…' : cur.sc === 3 ? 'Ba nhóm vào đúng ba túi: ổ khoá mở, thụ thể phát tín hiệu.' : key === 'L' ? 'Chìa đúng tay nhưng đang xoay lệch hướng: chỉ cần xoay cho đúng là ba nhóm vào đủ ba túi.' : cur.up === 0 ? 'Thứ tự ba nhóm bị đảo như bàn tay trái đeo găng tay phải: xoay kiểu gì cũng chỉ bám 1 điểm.' : `Lật mặt thì bám được 2 điểm, nhưng ${up.n} phải chĩa ra ngoài còn H chiếm chỗ một túi: không đủ để mở khoá.`;
        rd = `<span>${msg}</span><span>Mô hình ba điểm bám: thụ thể khớp đủ với một dạng; dạng gương có thể vô dụng, kém tác dụng, tác dụng khác hoặc gây hại (bài học thalidomide).</span>`;
      }
      if (rd !== lastRd) { $('#ttrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------- 2. PHẢN HỒI DƯƠNG: TỪ 50/50 ĐẾN GẦN 100/0 ----------
   Mô hình cầu đôi của Deneubourg và Goss (1989–1990): mỗi lượt một cá thể chọn đường A với xác suất
   P_A = (k + A)^n / ((k + A)^n + (k + B)^n), k = 20, n = 2; A, B là dấu vết (pheromone, khách đã vào) bay hơi theo tỉ lệ ρ mỗi lượt.
   Có xác suất ε chọn ngẫu nhiên (nhiễu). */
SIMS.push({
  id: 'phanhoi', dim: '2D', cat: 'Cách nhìn bệnh', title: 'Vì sao tự nhiên chọn một chiều: phản hồi dương',
  sub: 'Đàn kiến đứng trước hai con đường giống hệt nhau (hoặc khách chọn giữa hai quán phở giống hệt nhau). Ban đầu 50/50; mỗi lượt, bên nào nhiều dấu vết hơn thì dễ được chọn hơn, và người được chọn lại để thêm dấu vết. Chỉnh độ nhiễu, độ bay hơi rồi chạy lại nhiều lần: bên thắng là ngẫu nhiên, nhưng gần như lần nào cũng nghiêng hẳn về một bên.',
  kw: 'phan hoi duong khuech dai bat doi kien pheromone duong di quan pho Soai Kagan Nobel hoa hoc 2026 tu xuc tac hieu ung phi tuyen 50 50 100 0 pha vo doi xung thu tinh sinh hoc',
  y: [
    'Thí nghiệm “cầu đôi” với kiến Argentina (Goss, Aron, Deneubourg và Pasteels, 1989): hai nhánh dài bằng nhau thì sau một thời gian đàn kiến dồn về một nhánh, nhánh nào thắng là ngẫu nhiên; mô phỏng dùng đúng công thức chọn đường của nhóm này (0144-MH08). Con số “kiến đi xa 20–50 vạn lần thân” trên sóng tính lại chỉ khoảng 2–25 vạn lần.',
    'Phản ứng Soai (1995): sản phẩm thủ tính tự làm chất xúc tác cho chính nó, nên một lượng dư đồng phân rất nhỏ được khuếch đại thành gần như tinh khiết sau vài vòng; Kagan (1986) mô tả hiệu ứng phi tuyến: cặp khác chiều “khoá” nhau, phần đa số còn lại làm việc mạnh hơn (0144-MH03). Nobel Hoá học 2026 trao cho Henri Kagan và Kenso Soai (công bố 7/10/2026, đã kiểm chứng).',
    'Sơ đồ F0 → F3 “tách D50 ra, đưa L50 quay lại làm xúc tác” và ví dụ sản xuất L-DOPA trên sóng là mô hình hoá để dễ hiểu, không phải quy trình thật; phản ứng Soai thật dùng một rượu chứa vòng pyrimidin. Ý tưởng khuếch đại tự phát đã có từ mô hình của Frank (1953).',
    'Hai quán phở giống hệt nhau, một quán đông khách thêm vì tình cờ, khách sau thấy đông lại vào (0144-VH05): cùng một cơ chế phản hồi dương. Bay hơi mạnh (dấu vết mất nhanh, khách quên nhanh) thì hệ không “chốt” được về một bên; nhiễu lớn thì tỉ lệ dừng ở mức thấp hơn 100%.',
    'Mô phỏng là mô hình xác suất giản lược để thấy cơ chế, không mô tả động học hoá học thật.'
  ],
  codes: ['0144-MH03', '0144-MH08', '0144-LH06', '0144-LH07', '0144-VH05', '0144-LH05'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${chips('phc', 'Câu chuyện', [['kien', 'Đàn kiến, hai con đường'], ['pho', 'Hai quán phở']], 'kien')}${chips('phl', 'Hai bên', [['0', 'Giống hệt nhau'], ['1', 'B nhỉnh hơn 10%']], '0')}${H.range('phn', 'Độ nhiễu (chọn ngẫu nhiên, không theo dấu vết)', 0, 50, 1, 5, '%')}${H.range('phe', 'Độ bay hơi của dấu vết mỗi lượt', 0, 5, .25, .5, '%')}<div class="sctl"><label>&nbsp;</label><button class="btn ghost sm" type="button" id="phr">Chạy lại</button></div></div><div class="simread" id="phrd"></div><div class="simview" id="phv"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#phv'), W => W < 600 ? 1.45 : .52, 400, 600), ctx = cv.ctx;
    const K = 20, NEXP = 2, TMAX = 1600;
    let story = 'kien', adv = 0, eps = .05, rho = .005, A = 0, B = 0, n = 0, acc = 0, hist = [], runs = [], wins = { A: 0, B: 0 }, lockAt = null, ants = [], lastRd = '';
    bindChips(root, 'phc', k => { story = k; });
    bindChips(root, 'phl', k => { adv = +k; });
    H.bindRange(root, 'phn', '%', v => { eps = v / 100; });
    H.bindRange(root, 'phe', '%', v => { rho = v / 100; }, v => fmt(v, 2));
    const reset = () => { if (hist.length > 20) { runs.push(hist); if (runs.length > 6) runs.shift(); } A = B = 0; n = 0; hist = [[0, 50]]; lockAt = null; ants = []; };
    $('#phr').onclick = reset; reset();
    const pA = () => { const a = (K + A) ** NEXP, b = (K + B) ** NEXP; return a / (a + b); };
    const bez = (p0, p1, p2, t) => [(1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * p1[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * p1[1] + t * t * p2[1]];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const big = W >= 600;
      // các lượt chọn
      if (n < TMAX) {
        acc += dt * 50;
        while (acc >= 1 && n < TMAX) {
          acc -= 1; n++;
          const p = pA(), goA = Math.random() < eps ? Math.random() < .5 : Math.random() < p;
          A *= 1 - rho; B *= 1 - rho;
          if (goA) A += 1; else B += adv ? 1.1 : 1;
          if (ants.length < 90) ants.push({ a: goA, s: 0, v: .55 + Math.random() * .25 });
          if (n % 4 === 0) hist.push([n, pA() * 100]);
          const pc = pA();
          if (lockAt == null && (pc > .9 || pc < .1)) { lockAt = n; wins[pc > .5 ? 'A' : 'B']++; }
        }
      }
      // cảnh: tổ / đầu phố bên trái, hai đường
      const sh = big ? Hh * .82 : Hh * .44, sx0 = big ? 40 : 30, sx1 = big ? W * .5 : W - 34, sy = sh / 2 + 8;
      const N0 = [sx0, sy], FA = story === 'kien' ? [sx1, sy] : [sx1, sy - sh * .3], FB = story === 'kien' ? [sx1, sy] : [sx1, sy + sh * .3];
      const CA = [(sx0 + sx1) / 2, sy - sh * (story === 'kien' ? .78 : .5)], CB = [(sx0 + sx1) / 2, sy + sh * (story === 'kien' ? .78 : .5)];
      const tot = A + B + 1e-9, fa = A / tot, fb = B / tot;
      [[CA, FA, fa, 'A'], [CB, FB, fb, 'B']].forEach(([C, F, f, nm]) => {
        ctx.strokeStyle = P.line; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...N0); ctx.quadraticCurveTo(...C, ...F); ctx.stroke();
        ctx.strokeStyle = story === 'kien' ? P.purple : P.o; ctx.globalAlpha = .15 + .75 * f; ctx.lineWidth = 2 + 12 * f; ctx.beginPath(); ctx.moveTo(...N0); ctx.quadraticCurveTo(...C, ...F); ctx.stroke(); ctx.globalAlpha = 1;
        const m = bez(N0, C, F, .5); H.text(ctx, (story === 'kien' ? 'Đường ' : 'Quán ') + nm, m[0], m[1] + (nm === 'A' ? -14 : 24), P.ink, 13, 700, 'center');
      });
      ants.forEach(o => { o.s += dt * o.v; });
      ants = ants.filter(o => o.s < (story === 'kien' ? 2 : 1));
      ants.forEach(o => { const s = o.s <= 1 ? o.s : 2 - o.s, C = o.a ? CA : CB, F = o.a ? FA : FB, [x, y] = bez(N0, C, F, s); ctx.fillStyle = story === 'kien' ? P.ink : (o.a ? P.blue : P.g); if (story === 'kien') { ell(ctx, x, y, 3.2, 2.2); ctx.fill(); circ(ctx, x + 3, y, 1.6); ctx.fill(); } else { circ(ctx, x, y, 3.4); ctx.fill(); } });
      const node = (p, lab, c) => { ctx.fillStyle = c; circ(ctx, p[0], p[1], 13); ctx.fill(); H.text(ctx, lab, p[0], p[1] + 30, P.ink, 12, 700, 'center'); };
      if (story === 'kien') { node(N0, 'Tổ', P.o); node(FA, 'Mồi', P.g); }
      else { node(N0, 'Đầu phố', P.mute); [[FA, 'A'], [FB, 'B']].forEach(([p, nm]) => { ctx.fillStyle = P.panel; ctx.strokeStyle = P.o; ctx.lineWidth = 2; H.rrect(ctx, p[0] - 22, p[1] - 16, 44, 32, 6); ctx.fill(); ctx.stroke(); H.text(ctx, 'Phở ' + nm, p[0], p[1] + 4, P.ink, 11, 700, 'center'); }); }
      // đồ thị
      const gx = big ? W * .58 : 40, gw = big ? W * .38 : W - 56, gy = big ? 40 : Hh * .56, gh = big ? Hh - 100 : Hh * .32;
      const lines = runs.map(r => ({ d: r, c: P.line, w: 1.5 })).concat([{ d: hist, c: story === 'kien' ? P.purple : P.o, w: 3 }]);
      H.chart(ctx, gx, gy, gw, gh, { pal: P, x0: 0, x1: TMAX, y0: 0, y1: 100, ylab: '% chọn ' + (story === 'kien' ? 'đường A' : 'quán A'), yt: [10, 50, 90], xt: [[0, '0'], [TMAX / 2, fmt(TMAX / 2) + ' lượt'], [TMAX, fmt(TMAX)]],
        bands: [{ lo: 90, hi: 100, c: P.g2, t: 'nghiêng hẳn về A' }, { lo: 0, hi: 10, c: P.g2, t: 'nghiêng hẳn về B' }], lines });
      const pc = pA() * 100;
      const st = lockAt != null ? `Đã nghiêng hẳn về <b>${pc > 50 ? 'A' : 'B'}</b> sau khoảng <b>${fmt(lockAt)}</b> lượt` : n >= TMAX ? 'Chưa chốt được về bên nào: dấu vết bay hơi quá nhanh hoặc nhiễu quá lớn' : 'Đang giằng co quanh 50/50…';
      const rd = `<span>Lượt <b>${fmt(n)}</b>: ${fmt(pc)}% chọn A, ${fmt(100 - pc)}% chọn B</span><span>${st}</span><span>Các lần chạy: A thắng <b>${wins.A}</b>, B thắng <b>${wins.B}</b></span><span>Giống phản ứng Soai: sản phẩm làm xúc tác cho chính nó, dư một chút thành gần 100%.</span>`;
      if (rd !== lastRd) { $('#phrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------- 3. HỘI CHỨNG ĐAU BÀNG QUANG: BỐN TẦNG ----------
   Rò rỉ = (1 − 0,85·GAG) × (1 − 0,8·hàng rào uroplakin); mast hoạt hoá theo rò rỉ; viêm làm tăng đau;
   sợi C tăng nhạy cảm nhân hệ số khuếch đại. Thể tích bắt đầu mót: U = khuếch đại × V/300 × (1 + 2·viêm) = 1. Hệ số minh hoạ. */
SIMS.push({
  id: 'bangquang', dim: '2D', cat: 'Bệnh thường gặp', title: 'Bốn tầng của hội chứng đau bàng quang',
  sub: 'Lát cắt thành bàng quang từ lòng bàng quang xuống lớp cơ: lớp nhầy GAG, lớp biểu mô có uroplakin néo các tế bào, tế bào mast và sợi thần kinh C. Bật hỏng từng tầng để thấy chất kích thích trong nước tiểu thấm xuống, viêm lan ra và tín hiệu đau, mót tiểu được khuếch đại; kéo thanh thể tích để thấy đau tăng khi bàng quang đầy.',
  kw: 'dau bang quang viem bang quang ke hoi chung dau bang quang IC BPS tieu buot tieu rat mot tieu GAG glycosaminoglycan uroplakin te bao mast duong bao histamin than kinh C san chau Kegel AUA 2022 vat ly tri lieu',
  y: [
    'Mặt trong bàng quang phủ lớp GAG tích điện âm, ngậm nước thành lớp gel chắn chất kích thích trong nước tiểu (0144-MH04, 0144-BT01). Giả thuyết “lớp GAG khiếm khuyết” (Parsons) được nhiều nghiên cứu ủng hộ nhưng không phải cơ chế duy nhất; hội chứng đau bàng quang được xem là bệnh nhiều cơ chế.',
    'Tế bào mast tăng và hoạt hoá được ghi nhận ở một phần người bệnh, nhất là thể có tổn thương Hunner (Theoharides và cộng sự, 2001). Vai trò tự miễn với uroplakin mới có bằng chứng chủ yếu trên mô hình chuột (2012); vai trò của lectin là quan điểm riêng của chương trình, chưa có bằng chứng ở người.',
    'Sổ đính chính 0144: hướng dẫn AUA 2022 khuyên vật lý trị liệu sàn chậu kiểu THẢ LỎNG (giải phóng điểm đau cơ – mạc) do người được đào tạo thực hiện, và TRÁNH bài tập tăng cường sàn chậu kiểu Kegel ở người bệnh này; chương trình khuyên tập Kegel là chưa đúng.',
    'AUA 2022 không còn xếp điều trị thành các “bậc” cứng mà đa mô thức, cá thể hoá: tự chăm sóc và giảm căng thẳng, thuốc uống, bơm thuốc vào bàng quang, xử trí tổn thương Hunner, botulinum, kích thích thần kinh; phẫu thuật lớn là lựa chọn cuối. Con số “thuốc thần kinh ổn 90–95%” trên sóng cao hơn nhiều so với y văn (thường đáp ứng ở khoảng 30–60%). Người dùng pentosan cần khám mắt định kỳ.',
    'Đây là chẩn đoán loại trừ: cần bác sĩ tiết niệu loại trừ nhiễm khuẩn, sỏi, u bàng quang, lao, bệnh tuyến tiền liệt. Mô phỏng là mô hình giản lược; mức đau và số ml là minh hoạ.'
  ],
  codes: ['0144-MH04', '0144-BT01', '0144-BT02', '0144-HD02'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.toggle('bq1', 'Tầng 1 hỏng: lớp nhầy GAG mỏng', false)}${H.toggle('bq2', 'Tầng 2 hỏng: tế bào mast tăng, dễ “nổ”', false)}${H.toggle('bq3', 'Tầng 3 hỏng: uroplakin tổn thương, hàng rào hở', false)}${H.toggle('bq4', 'Tầng 4 hỏng: sợi thần kinh C tăng nhạy cảm', false)}${H.range('bqv', 'Lượng nước tiểu trong bàng quang', 50, 450, 10, 200, 'ml')}</div><div class="simread" id="bqrd"></div><div class="simview" id="bqvw"></div>
    <div class="simread" style="margin-top:10px"><span><b>Điều trị phân tầng (AUA 2022), do bác sĩ quyết định</b></span><span>Tự chăm sóc: nhật ký đi tiểu, tránh thức ăn – đồ uống làm nặng (cà phê, rượu, đồ cay, chua), chườm ấm, giảm căng thẳng</span><span>Vật lý trị liệu sàn chậu kiểu <b>thả lỏng</b>; <b>tránh tự tập Kegel</b></span><span>Thuốc uống: nhóm tác động thần kinh, kháng histamin, pentosan (khám mắt định kỳ)</span><span>Bơm thuốc vào bàng quang, trong đó có chế phẩm bổ sung lớp GAG</span><span>Tổn thương Hunner: đốt hoặc tiêm tại chỗ qua nội soi</span><span>Kháng trị: botulinum, kích thích thần kinh; phẫu thuật lớn là lựa chọn cuối</span></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#bqvw'), W => W < 600 ? 1.75 : .52, 420, 700), ctx = cv.ctx;
    const L = [false, false, false, false];
    [1, 2, 3, 4].forEach(i => { $('#bq' + i).onchange = e => { L[i - 1] = e.target.checked; }; });
    let vol = 200; H.bindRange(root, 'bqv', 'ml', v => { vol = v; });
    let leakS = 0, mastS = 0, inflS = 0, painS = 0, t = 0, lastRd = '';
    let parts = [], hist = [], pulses = [];
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const big = W >= 600;
      const gag = L[0] ? .25 : 1, bar = L[2] ? .3 : 1, gain = L[3] ? 2.4 : 1, fill = vol / 400;
      const leak = H.clamp((1 - .85 * gag) * (1 - .8 * bar) / .57, 0, 1);
      const mast = H.clamp(leak * (L[1] ? 1 : .35) + (L[1] ? .2 : 0), 0, 1);
      const infl = H.clamp(.6 * mast + .3 * leak + (L[2] ? .2 : 0), 0, 1);
      const k = Math.min(1, dt * 1.2);
      leakS += (leak - leakS) * k; mastS += (mast - mastS) * k; inflS += (infl - inflS) * k * .7;
      const pain = H.clamp(10 * gain * inflS * (.45 + fill * .6) + (fill > .9 ? (fill - .9) * 20 : 0), 0, 10);
      painS += (pain - painS) * k;
      const urgeMl = H.clamp(300 / (gain * (1 + 2 * inflS)), 20, 450);
      // khung lát cắt
      const X0 = 10, X1 = big ? W * .62 : W - 10, sw = X1 - X0, top = 26, bot = big ? Hh - 16 : Hh * .62;
      const yG = top + (bot - top) * .2, gT = (bot - top) * .07 * gag, yU = yG + Math.max(3, gT), yLP = yU + (bot - top) * .16, yM = top + (bot - top) * .82;
      // lòng bàng quang
      ctx.fillStyle = P.yel; ctx.globalAlpha = .14; ctx.fillRect(X0, top, sw, yG - top); ctx.globalAlpha = 1;
      H.text(ctx, 'Lòng bàng quang: nước tiểu có chất kích thích (kali, axit…)', X0 + 6, top - 8, P.mute, 11, 600);
      // GAG
      ctx.fillStyle = P.blue; ctx.globalAlpha = .35; ctx.fillRect(X0, yG, sw, yU - yG); ctx.globalAlpha = 1;
      if (gag > .5) for (let x = X0 + 6; x < X1; x += 14) { ctx.strokeStyle = P.blue; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, yU); ctx.quadraticCurveTo(x + 4 + Math.sin(t + x) * 2, (yG + yU) / 2, x + 2, yG + 2); ctx.stroke(); }
      // biểu mô: các tế bào “viên gạch” và uroplakin
      const nc = big ? 9 : 6, cw = sw / nc;
      for (let i = 0; i < nc; i++) {
        const gap = L[2] ? 4 + 3 * Math.sin(i * 2.1 + t * .8) ** 2 : 1;
        ctx.fillStyle = P.panel; ctx.strokeStyle = P.ink; ctx.lineWidth = 1.3; H.rrect(ctx, X0 + i * cw + gap, yU + 1, cw - 2 * gap, yLP - yU - 2, 8); ctx.fill(); ctx.stroke();
        ctx.fillStyle = P.purple; ell(ctx, X0 + i * cw + cw / 2, (yU + yLP) / 2 + 2, cw * .13, (yLP - yU) * .17); ctx.fill();
        if (!L[2] || i % 3 === 1) for (let j = 0; j < 4; j++) { ctx.fillStyle = P.o; ctx.fillRect(X0 + i * cw + gap + 6 + j * (cw - 2 * gap - 14) / 3, yU + 1, 4, 4); }
        if (i < nc - 1 && !L[2]) { ctx.strokeStyle = P.o; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(X0 + (i + 1) * cw - 5, yU + 7); ctx.lineTo(X0 + (i + 1) * cw + 5, yU + 7); ctx.stroke(); }
      }
      // lớp đệm, cơ
      ctx.fillStyle = P.o2; ctx.globalAlpha = .45 + .4 * inflS; ctx.fillRect(X0, yLP, sw, yM - yLP); ctx.globalAlpha = 1;
      ctx.fillStyle = P.r2; ctx.fillRect(X0, yM, sw, bot - yM);
      ctx.strokeStyle = P.r; ctx.globalAlpha = .35; ctx.lineWidth = 1.5; for (let y = yM + 6; y < bot; y += 7) { ctx.beginPath(); ctx.moveTo(X0, y); ctx.bezierCurveTo(X0 + sw * .3, y - 3, X0 + sw * .6, y + 3, X1, y); ctx.stroke(); } ctx.globalAlpha = 1;
      // sợi thần kinh C
      const nf = big ? 4 : 3, nervC = L[3] ? P.r : P.yel;
      const fibers = [];
      for (let i = 0; i < nf; i++) {
        const fx = X0 + sw * (i + .5) / nf + sw * .06;
        const pts = [[fx, bot], [fx - 8, yM + (bot - yM) * .3], [fx + 6, (yLP + yM) / 2], [fx - 4, yLP + 6]];
        fibers.push(pts);
        ctx.strokeStyle = nervC; ctx.lineWidth = L[3] ? 3.5 : 2.5; ctx.beginPath(); pts.forEach((p, j) => j ? ctx.lineTo(...p) : ctx.moveTo(...p)); ctx.stroke();
        const br = L[3] ? 4 : 2; for (let b = 0; b < br; b++) { const sx = pts[3][0], sy = pts[3][1]; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (b - (br - 1) / 2) * 9, sy - 7 - (L[3] ? 4 : 0)); ctx.stroke(); }
      }
      // tế bào mast
      const nm = L[1] ? (big ? 7 : 5) : (big ? 3 : 2), masts = [];
      for (let i = 0; i < nm; i++) {
        const mx = X0 + sw * ((i + .3) / nm), my = yLP + (yM - yLP) * (.35 + .3 * ((i * .37) % 1)), r = 12;
        masts.push([mx, my]);
        ctx.fillStyle = P.panel; ctx.strokeStyle = P.purple; ctx.lineWidth = 2; circ(ctx, mx, my, r); ctx.fill(); ctx.stroke();
        for (let g = 0; g < 7; g++) { const a = g * .9, rr = (g % 3 + 1) * 3; const out = mastS * (1 + Math.sin(t * 3 + g + i)) * 6; ctx.fillStyle = P.purple; circ(ctx, mx + Math.cos(a) * (rr + out), my + Math.sin(a) * (rr + out), 1.8); ctx.fill(); }
      }
      // hạt chất kích thích
      if (parts.length < 60 && Math.random() < dt * 30) parts.push({ x: X0 + Math.random() * sw, y: top + 4 + Math.random() * (yG - top - 8), z: 0, vx: 0, vy: 0 });
      parts.forEach(p => {
        p.vx += (Math.random() - .5) * 140 * dt; p.vy += (Math.random() - .45) * 140 * dt; p.vx *= .9; p.vy *= .9;
        let ny = p.y + p.vy * dt * 3; p.x = H.clamp(p.x + p.vx * dt * 3, X0 + 3, X1 - 3);
        if (p.z === 0 && ny > yG) { if (Math.random() < (1 - .9 * gag) * .25) p.z = 1; else { ny = yG - 1; p.vy = -Math.abs(p.vy); } }
        if (p.z === 1 && ny > yU + 2) { if (Math.random() < (1 - .9 * bar) * .3) p.z = 2; else { ny = yU; p.vy = -Math.abs(p.vy) * .5; } }
        if (p.z === 2 && ny > yLP) p.z = 3;
        if (p.z === 3) { if (ny > yM - 4) { ny = yM - 4; p.vy = -Math.abs(p.vy); } if (ny < yLP + 2) { ny = yLP + 2; p.vy = Math.abs(p.vy); } }
        if (p.z < 2 && ny < top + 2) { ny = top + 2; p.vy = Math.abs(p.vy); }
        if (p.z === 1 && ny < yG - 6) p.z = 0;
        p.y = ny; if (p.z === 3) p.life = (p.life || 5) - dt;
      });
      parts = parts.filter(p => p.z < 3 || p.life > 0);
      parts.forEach(p => { ctx.fillStyle = p.z >= 2 ? P.r : P.o; circ(ctx, p.x, p.y, 2.6); ctx.fill(); });
      // xung thần kinh đi lên tuỷ sống
      const rate = (painS / 10 * 3 + Math.max(0, vol / urgeMl - .6) * 1.2) * (L[3] ? 1.4 : 1);
      if (Math.random() < dt * rate * nf) pulses.push({ f: Math.floor(Math.random() * nf), s: 0 });
      pulses.forEach(q => { q.s += dt * 1.6; }); pulses = pulses.filter(q => q.s < 1);
      pulses.forEach(q => { const pts = fibers[q.f]; if (!pts) return; const pth = H.path(pts.slice().reverse()); const [x, y] = pth.at(q.s); ctx.fillStyle = P.r; circ(ctx, x, y, 4); ctx.fill(); });
      // nhãn lớp
      const lab = (s, y, c) => { ctx.font = '700 11px "Be Vietnam Pro",system-ui,sans-serif'; const w = ctx.measureText(s).width; ctx.fillStyle = P.bg; ctx.globalAlpha = .85; H.rrect(ctx, X1 - w - 12, y - 12, w + 10, 16, 5); ctx.fill(); ctx.globalAlpha = 1; H.text(ctx, s, X1 - 7, y, c, 11, 700, 'right'); };
      lab('1 · lớp nhầy GAG' + (L[0] ? ' (mỏng)' : ''), yG - 4, P.blue);
      lab('3 · biểu mô, uroplakin' + (L[2] ? ' (hở)' : ''), yLP - 6, P.ink);
      lab('2 · tế bào mast', yLP + 16, P.purple);
      lab('4 · sợi thần kinh C', yM - 6, L[3] ? P.r : P.yel);
      lab('cơ bàng quang', bot - 6, P.r);
      // thanh chỉ số
      const gx = big ? W * .66 : 18, gw = big ? W * .31 : W - 36; let gy = big ? 50 : Hh * .68;
      const barF = (lb, v, c, txt) => { H.text(ctx, lb, gx, gy - 6, P.ink, 12, 600); H.text(ctx, txt, gx + gw, gy - 6, P.ink, 12, 700, 'right'); ctx.fillStyle = P.line; H.rrect(ctx, gx, gy, gw, 12, 6); ctx.fill(); ctx.fillStyle = c; H.rrect(ctx, gx, gy, Math.max(6, gw * H.clamp(v, 0, 1)), 12, 6); ctx.fill(); gy += big ? 52 : 40; };
      barF('Chất kích thích thấm xuống', leakS, leakS > .5 ? P.r : leakS > .2 ? P.o : P.g, fmt(leakS * 100) + '%');
      barF('Viêm (histamin, cytokine)', inflS, inflS > .5 ? P.r : inflS > .2 ? P.o : P.g, fmt(inflS * 100) + '%');
      barF('Mức đau (0–10)', painS / 10, painS > 6 ? P.r : painS > 3 ? P.o : P.g, fmt(painS, 1));
      barF('Bắt đầu mót tiểu khi có', 1 - urgeMl / 450, urgeMl < 120 ? P.r : urgeMl < 220 ? P.o : P.g, '≈ ' + fmt(Math.round(urgeMl / 10) * 10) + ' ml');
      if (big) { H.text(ctx, 'Bình thường: thấy đầy rõ khi khoảng 250–300 ml.', gx, gy, P.mute, 11, 500); }
      const on = L.map((v, i) => v ? i + 1 : 0).filter(Boolean);
      const tgt = { 1: 'tầng 1 → bơm chế phẩm bổ sung GAG vào bàng quang', 2: 'tầng 2 → kháng histamin', 3: 'tầng 3 → giảm viêm, xử trí tổn thương tại chỗ', 4: 'tầng 4 → thuốc tác động thần kinh, giảm căng thẳng' };
      const rd = `<span>${on.length ? 'Đang hỏng: tầng <b>' + on.join(', ') + '</b>' : 'Bốn tầng còn nguyên: lớp GAG chặn chất kích thích, đau gần như không có'}</span><span>Đau <b>${fmt(painS, 1)}/10</b> · mót tiểu từ khoảng <b>${fmt(Math.round(urgeMl / 10) * 10)} ml</b></span>${vol >= 350 && painS > 3 ? '<span>Đau tăng khi bàng quang đầy, đỡ sau khi đi tiểu: dấu hiệu gợi ý của bệnh.</span>' : ''}${on.length ? '<span>Hướng nhắm (bác sĩ chọn): ' + on.map(i => tgt[i]).join('; ') + '</span>' : ''}`;
      if (rd !== lastRd) { $('#bqrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});

/* ---------- 4. VÌ SAO PHỤ NỮ HAY LẠNH TAY CHÂN ----------
   Co mạch ngoại vi vc (0–1) = độ nhạy × (lạnh − bù nhiệt từ cơ) + dịch ngưỡng do progesteron (+ Raynaud).
   Nhiệt ngón ≈ T_mt + (T_lõi − T_mt) × (0,1 + 0,75·(1 − vc)). Lõi gần như hằng định; nữ chỉ cao hơn nam vài phần mười độ. Hệ số minh hoạ. */
SIMS.push({
  id: 'lanhtay', dim: '2D', cat: 'Bệnh thường gặp', title: 'Vì sao phụ nữ hay lạnh tay chân',
  sub: 'Cơ thể giữ lõi (não, tim, nội tạng) quanh 37 °C và hy sinh tay chân khi lạnh bằng cách co mạch ngoại vi. Chỉnh nhiệt độ phòng, khối cơ (“nhà máy sinh nhiệt”), lớp mỡ (“áo bông”) và giai đoạn chu kỳ để xem dòng máu tới ngón tay và nhiệt độ ngón thay đổi thế nào; bật Raynaud để thấy cơn đổi màu cần đi khám.',
  kw: 'lanh tay chan lanh tay lanh chan phu nu than nhiet nhiet do trung tam ngoai vi co mach estrogen progesteron chu ky kinh nguyet rung trung mo co Raynaud suy giap thieu mau tuan hoan',
  y: [
    'Nhiệt độ lõi được giữ gần như hằng định; khi lạnh, cơ thể co mạch ở da và đầu chi để giữ nhiệt cho nội tạng, nên tay chân luôn lạnh hơn lõi (0144-MH05). Đúng theo sinh lý điều nhiệt.',
    'Sổ đính chính 0144: chương trình nói thân nhiệt trung tâm nữ “cao hơn nam khoảng 1,2 °C”. Thực tế chênh lệch chỉ vài phần mười độ, khoảng 0,2–0,4 °C tuỳ giai đoạn chu kỳ; còn tay nữ lạnh hơn rõ (Kim và cộng sự, Lancet 1998: lõi nữ cao hơn khoảng 0,2 °C nhưng tay lạnh hơn khoảng 1,5 °C).',
    'Progesteron sau rụng trứng làm thân nhiệt nền tăng khoảng 0,3–0,5 °C và dời ngưỡng giãn mạch lên cao; estrogen làm mạch nhỏ ở da nhạy hơn với tín hiệu co mạch khi lạnh (Charkoudian và Stachenfeld, 2014; Eid và cộng sự, 2007). Khối cơ ít hơn thì sinh nhiệt ít hơn (Kaciuba-Uscilko và Grucza, 2001).',
    'Mỡ là “áo bông” giữ ấm lõi, nhưng chính vì cách nhiệt nên da phía ngoài lớp mỡ lạnh hơn; ngón tay hầu như không có lớp mỡ này, nên lạnh ngón chủ yếu do co mạch. Cách giải thích “nam giới nóng nảy nên ấm hơn” trên sóng là đơn giản hoá.',
    'Cần đi khám khi ngón đổi màu trắng → tím → đỏ khi lạnh hay xúc động (hiện tượng Raynaud, Wigley và Flavahan, NEJM 2016), có vết loét đầu ngón, lạnh một bên, hoặc kèm mệt, tăng cân, da khô (gợi ý suy giáp), xanh xao, hụt hơi (gợi ý thiếu máu). Số liệu trong mô phỏng là minh hoạ.'
  ],
  codes: ['0144-MH05', '0144-HD01'],
  build(root, P) {
    root.innerHTML = `<div class="simctl">${H.range('ltt', 'Nhiệt độ môi trường (mặc áo bình thường)', 0, 34, 1, 15, '°C')}${chips('ltg', 'Người', [['nu', 'Nữ'], ['nam', 'Nam']], 'nu')}${H.range('ltc', 'Khối cơ (% cân nặng)', 24, 46, 1, 31, '%')}${H.range('ltm', 'Tỉ lệ mỡ cơ thể (“áo bông”)', 10, 42, 1, 30, '%')}<div id="ltcy" style="display:contents">${chips('ltk', 'Giai đoạn', [['dau', 'Nửa đầu chu kỳ'], ['sau', 'Sau rụng trứng'], ['mk', 'Sau mãn kinh']], 'dau')}</div>${H.toggle('ltv', 'Đang vận động nhẹ (đi bộ, xoa tay)', false)}${H.toggle('ltr', 'Có hiện tượng Raynaud', false)}</div><div class="simread" id="ltrd"></div><div class="simview" id="ltvw"></div>`;
    const $ = s => root.querySelector(s);
    const cv = H.canvas($('#ltvw'), W => W < 600 ? 1.6 : .5, 420, 640), ctx = cv.ctx;
    let Ta = 15, sex = 'nu', mus = 31, fat = 30, cyc = 'dau', ex = false, ray = false, Tf = 26, Tc = 36.9, flowS = .5, t = 0, rt = 0, lastRd = '';
    H.bindRange(root, 'ltt', '°C', v => { Ta = v; });
    H.bindRange(root, 'ltc', '%', v => { mus = v; });
    H.bindRange(root, 'ltm', '%', v => { fat = v; });
    const setR = (id, v) => { const i = $('#' + id); i.value = v; i.oninput(); };
    bindChips(root, 'ltg', k => { sex = k; $('#ltcy').style.display = k === 'nu' ? 'contents' : 'none'; setR('ltc', k === 'nu' ? 31 : 40); setR('ltm', k === 'nu' ? 30 : 18); });
    bindChips(root, 'ltk', k => { cyc = k; });
    $('#ltv').onchange = e => { ex = e.target.checked; };
    $('#ltr').onchange = e => { ray = e.target.checked; rt = 0; };
    const C3 = [[52, 104, 214], [196, 186, 226], [222, 70, 52]];
    const tcol = T => { const k = H.clamp((T - 12) / (37 - 12), 0, 1), j = k < .5 ? 0 : 1, f = k < .5 ? k * 2 : k * 2 - 1; const c = C3[j].map((v, i) => Math.round(v + (C3[j + 1][i] - v) * f)); return `rgb(${c})`; };
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh); t += dt;
      const big = W >= 600, fem = sex === 'nu';
      const pre = fem && cyc !== 'mk';
      const lut = fem && cyc === 'sau';
      const gainE = pre ? 1.25 : 1;
      const heat = .5 + (mus - 30) / 30 + (ex ? .35 : 0);
      const cold = H.clamp((28 - Ta) / 28, 0, 1.1);
      let vc = H.clamp(gainE * (cold * 1.1 - (heat - .5) * .6) + (lut ? .12 : 0), 0, 1);
      // Raynaud: cơn co thắt khi lạnh: trắng → tím → đỏ
      let phase = '';
      if (ray && Ta < 20) { rt += dt; const c = rt % 12; phase = c < 4 ? 'trang' : c < 8 ? 'tim' : 'do'; vc = phase === 'do' ? 0 : 1; } else rt = 0;
      const coreT = (fem ? (cyc === 'sau' ? 37.15 : cyc === 'mk' ? 36.75 : 36.85) : 36.7) - .3 * H.clamp(cold - heat * .9 - fat / 80, 0, 1);
      const flow = phase === 'do' ? 1.2 : 1 - vc;
      const TfT = Ta + (coreT - Ta) * (.1 + .75 * H.clamp(flow, 0, 1)) + (phase === 'do' ? 1 : 0);
      const k = Math.min(1, dt * .9);
      Tf += (TfT - Tf) * k; Tc += (coreT - Tc) * k; flowS += (flow - flowS) * Math.min(1, dt * 2);
      const Tlimb = Ta + (Tc - Ta) * (.5 + .3 * (1 - vc)) - (fat - 20) * .05;
      const Tskin = Ta + (Tc - Ta) * .72 - (fat - 20) * .08;
      // ---- cơ thể ----
      const bx = big ? W * .22 : W * .36, by = big ? Hh * .1 : 24, s = big ? Math.min(Hh * .8, W * .3) : Math.min(Hh * .42, W * .6);
      const u = s / 10;
      const limb = (x1, y1, x2, y2, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); };
      // tay, chân (ngoài → trong)
      [[-1], [1]].forEach(([d]) => {
        limb(bx + d * u * 1.6, by + u * 2.6, bx + d * u * 2.6, by + u * 4.4, u * .9, tcol(Tlimb));
        limb(bx + d * u * 2.6, by + u * 4.4, bx + d * u * 3, by + u * 5.9, u * .75, tcol((Tlimb + Tf) / 2));
        ctx.fillStyle = phase === 'trang' ? '#f2f2f2' : phase === 'tim' ? '#7b6fd6' : tcol(Tf); circ(ctx, bx + d * u * 3.05, by + u * 6.3, u * .48); ctx.fill();
        limb(bx + d * u * .7, by + u * 6.2, bx + d * u * .9, by + u * 8, u * 1.05, tcol(Tlimb));
        limb(bx + d * u * .9, by + u * 8, bx + d * u * 1, by + u * 9.4, u * .8, tcol((Tlimb + Tf) / 2 - .5));
        ctx.fillStyle = tcol(Tf - .8); ell(ctx, bx + d * u * 1.3, by + u * 9.7, u * .55, u * .28); ctx.fill();
      });
      // thân: lớp mỡ (áo bông) bao quanh lõi
      const fw = u * (.15 + fat / 42 * .55);
      ctx.fillStyle = tcol(Tskin); H.rrect(ctx, bx - u * 1.7 - fw, by + u * 2.1 - fw * .5, u * 3.4 + 2 * fw, u * 4.5 + fw, u * .9); ctx.fill();
      ctx.fillStyle = P.yel; ctx.globalAlpha = .45; H.rrect(ctx, bx - u * 1.7 - fw, by + u * 2.1 - fw * .5, u * 3.4 + 2 * fw, u * 4.5 + fw, u * .9); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = tcol(Tc); H.rrect(ctx, bx - u * 1.6, by + u * 2.2, u * 3.2, u * 4.2, u * .8); ctx.fill();
      ctx.fillStyle = tcol(Tc); circ(ctx, bx, by + u * 1.1, u * .95); ctx.fill();
      H.text(ctx, 'lõi ' + fmt(Tc, 1) + ' °C', bx, by + u * 4.4, '#fff', 13, 700, 'center');
      H.text(ctx, '← áo bông mỡ', bx + u * 1.7 + fw + 4, by + u * 3, P.mute, 11, 600, 'left');
      // thang màu
      const lx = big ? 14 : 12, ly = big ? Hh - 30 : by + s + 14, lw = big ? W * .38 : W - 24;
      for (let i = 0; i < 40; i++) { ctx.fillStyle = tcol(12 + 25 * i / 39); ctx.fillRect(lx + lw * i / 40, ly, lw / 40 + 1, 8); }
      H.text(ctx, '12 °C', lx, ly + 22, P.mute, 11, 500); H.text(ctx, '37 °C', lx + lw, ly + 22, P.mute, 11, 500, 'right');
      // ---- ngón tay phóng to ----
      const fx = big ? W * .5 : 18, fy = big ? 40 : ly + 60, fwid = big ? W * .46 : W - 36, fh = big ? Math.min(Hh * .26, 130) : Math.min(Hh * .14, 90);
      H.text(ctx, 'Ngón tay phóng to: mạch máu nhỏ dưới da', fx, fy - 10, P.ink, 13, 700);
      const fcol = phase === 'trang' ? '#eeeeee' : phase === 'tim' ? '#8a7fe0' : tcol(Tf);
      ctx.fillStyle = fcol; H.rrect(ctx, fx, fy, fwid, fh, fh / 2); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = P.bg; ctx.globalAlpha = .55; H.rrect(ctx, fx + fwid - fh * .95, fy + fh * .18, fh * .7, fh * .64, fh * .2); ctx.fill(); ctx.globalAlpha = 1;
      const vw = Math.max(1.5, fh * .32 * H.clamp(flowS, .04, 1.1)), vy = fy + fh / 2;
      ctx.strokeStyle = P.r; ctx.lineWidth = vw; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(fx + 10, vy); ctx.bezierCurveTo(fx + fwid * .35, vy - fh * .15, fx + fwid * .6, vy + fh * .15, fx + fwid - fh * .3, vy); ctx.stroke();
      // cơ trơn co mạch
      ctx.strokeStyle = P.purple; ctx.lineWidth = 2; ctx.globalAlpha = .3 + .7 * vc;
      for (let i = 1; i < 8; i++) { const x = fx + fwid * i / 9; ctx.beginPath(); ctx.ellipse(x, vy + Math.sin(i) * fh * .05, 3, vw / 2 + 4, 0, 0, 7); ctx.stroke(); }
      ctx.globalAlpha = 1;
      const nDot = Math.round(6 + 10 * H.clamp(flowS, 0, 1));
      for (let i = 0; i < nDot; i++) { const s0 = ((t * (.05 + .35 * H.clamp(flowS, 0, 1.2)) + i / nDot) % 1), x = fx + 10 + (fwid - fh * .3 - 10) * s0; ctx.fillStyle = '#fff'; circ(ctx, x, vy + Math.sin(s0 * 6) * fh * .06, Math.max(1.2, vw * .22)); ctx.fill(); }
      // thanh nhiệt độ
      let gy = fy + fh + 34; const gw = fwid;
      const barT = (lb, T, c) => { H.text(ctx, lb, fx, gy - 6, P.ink, 12, 600); H.text(ctx, fmt(T, 1) + ' °C', fx + gw, gy - 6, P.ink, 12, 700, 'right'); ctx.fillStyle = P.line; H.rrect(ctx, fx, gy, gw, 10, 5); ctx.fill(); ctx.fillStyle = c; H.rrect(ctx, fx, gy, Math.max(6, gw * H.clamp((T - 0) / 40, 0, 1)), 10, 5); ctx.fill(); gy += big ? 42 : 34; };
      barT('Nhiệt độ lõi', Tc, tcol(Tc)); barT('Nhiệt độ ngón tay', Tf, tcol(Tf));
      H.text(ctx, 'Dòng máu tới ngón: ' + fmt(H.clamp(flowS, 0, 1.2) * 100) + '% · co mạch: ' + fmt(vc * 100) + '%', fx, gy - 6, P.mute, 12, 600);
      // lời đọc
      const why = phase ? { trang: 'Cơn Raynaud pha trắng: mạch ngón co thắt gần như hoàn toàn.', tim: 'Pha tím: máu ứ lại, thiếu oxy.', do: 'Pha đỏ: mạch giãn trở lại, ngón đỏ, rần rật.' }[phase]
        : vc < .15 ? 'Ấm: mạch ngón mở, máu ấm chảy ra tận đầu ngón.'
          : mus < 33 && !ex ? 'Ít cơ thì “nhà máy nhiệt” nhỏ: cơ thể dồn nhiệt cho lõi, co mạch tay chân. Thử bật vận động hoặc tăng khối cơ.'
            : lut ? 'Sau rụng trứng, progesteron đẩy thân nhiệt nền lên khoảng 0,3–0,5 °C và ngưỡng giãn mạch lên cao: tay chân dễ lạnh hơn.'
              : 'Trời lạnh: cơ thể co mạch ngoại vi để giữ ấm lõi.';
      const rd = `<span>Lõi <b>${fmt(Tc, 1)} °C</b> · ngón tay <b>${fmt(Tf, 1)} °C</b></span><span>${why}</span>${pre && !phase ? '<span>Estrogen làm mạch nhỏ ở da nhạy hơn với tín hiệu co mạch khi lạnh.</span>' : ''}${fem ? '<span>Lõi nữ chỉ cao hơn nam khoảng 0,2–0,4 °C tuỳ giai đoạn, không phải 1,2 °C.</span>' : ''}${ray ? `<span style="color:var(--r)">${Ta < 20 ? 'Ngón đổi màu trắng → tím → đỏ' : 'Hạ nhiệt độ phòng dưới 20 °C để thấy cơn'}: nên đi khám để tìm nguyên nhân (bệnh tự miễn, thuốc…), nhất là khi có loét đầu ngón.</span>` : ''}`;
      if (rd !== lastRd) { $('#ltrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});
window.HK_SIMPACE = Object.assign(window.HK_SIMPACE || {}, { thutinh: .7, phanhoi: .6, bangquang: .6, lanhtay: .6 });
})();
