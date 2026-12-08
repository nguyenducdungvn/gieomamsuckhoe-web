/* ================= Bản 16: một con số, nhiều cách đọc (số 0030, 0031, 0105, 0112, 0124, 0126–0128, 0133, 0142, 0143) =================
   Tệp độc lập, nạp SAU sims.js: dùng window.HK_SIMH (bộ vẽ) và window.HK_SIMS (danh sách mô phỏng).
   Ý chính: con số trên tờ xét nghiệm = giá trị thật × (các yếu tố làm lệch). Người đọc chỉ trừ được những yếu tố
   mà hồ sơ có ghi; hồ sơ càng đủ thì nhận định càng gần sự thật. Hệ số là minh hoạ có định hướng theo y văn. */
(() => {
const H = window.HK_SIMH, SIMS = window.HK_SIMS;
if (!H || !SIMS) return;
const fmt = (x, d = 0) => (Math.round(x * 10 ** d) / 10 ** d).toLocaleString('vi-VN');

/* tám mảng thông tin của một hồ sơ, theo danh mục bác sĩ nhắc nhiều lần (0124-XN02, 0126-YT01, 0127-XN01, 0128-XN02) */
const HS = [
  ['ns', 'Ngày tháng năm sinh đủ', 14, 'Ngày sinh đủ'], ['gt', 'Giới, mang thai, kinh nguyệt', 12, 'Giới, thai, kinh'], ['nn', 'Nghề nghiệp, nơi ở, quê quán', 10, 'Nghề, nơi ở, quê'],
  ['sd', 'Số đo cơ thể (cao, nặng, ba vòng, tay, đùi)', 12, 'Số đo cơ thể'], ['ts', 'Tiền sử, bệnh nền, đã mổ', 14, 'Tiền sử, bệnh nền'], ['th', 'Thuốc, vi chất đang dùng (ảnh nhãn)', 14, 'Thuốc, vi chất'],
  ['hc', 'Hoàn cảnh lấy máu (giờ, nhịn ăn, ốm, vừa tập)', 12, 'Hoàn cảnh lấy máu'], ['an', 'Ảnh chụp phiếu kết quả gốc', 12, 'Ảnh phiếu gốc']
];
/* kind: nh = con số lệch nhưng cơ thể không đổi; tt = cơ thể đổi thật nhưng tạm thời; td = thay đổi thật, kéo dài */
const CHEP = { k: 'chep', n: 'Chép tay lại kết quả, lỡ thừa một số 0', s: 'chép thừa số 0', m: 10, kind: 'nh', c: 'an' };
const T = {
  fer: { n: 'Ferritin (kho sắt)', u: 'ng/mL', d: 0, x0: 0, x1: 400, tv: 25, tmin: 5, tmax: 300, ts: 1,
    paper: nu => nu ? [15, 150] : [30, 400],
    f: [{ k: 'viem', n: 'Đang viêm, nhiễm trùng (CRP tăng)', s: 'đang viêm', m: 2.6, kind: 'tt', c: 'hc' }, { k: 'gan', n: 'Gan nhiễm mỡ, uống rượu nhiều', s: 'bệnh gan', m: 1.7, kind: 'td', c: 'ts' }, { k: 'thai', n: 'Đang mang thai (máu loãng hơn)', s: 'mang thai', m: .75, kind: 'td', c: 'gt', nu: 1 }, CHEP],
    ctx(v, K) { const lo = K.viem ? 70 : 15; return v < lo ? ['Thiếu sắt, kho đã cạn' + (K.viem ? ' (có viêm thì dưới 70 vẫn có thể thiếu, theo WHO 2020)' : ''), 'r'] : v < 30 && !K.viem ? ['Kho sắt thấp, nên xem đủ bốn chỉ số sắt', 'o'] : v > (K.nu ? 150 : 400) ? ['Cao: cần tìm nguyên nhân (viêm, gan, quá tải sắt)', 'o'] : ['Kho sắt ổn', 'g']; } },
  glu: { n: 'Đường huyết lúc đói', u: 'mmol/L', d: 1, x0: 3, x1: 11, tv: 5.3, tmin: 3.5, tmax: 10, ts: .1,
    paper: () => [3.9, 5.5],
    f: [{ k: 'an', n: 'Chưa nhịn ăn đủ 8 giờ (ăn sáng, uống sữa)', s: 'chưa nhịn ăn', a: 1.8, kind: 'nh', c: 'hc' }, { k: 'ca', n: 'Làm ca đêm, thức trắng, căng thẳng', s: 'ca đêm, căng thẳng', a: .5, kind: 'tt', c: 'nn' }, { k: 'corti', n: 'Đang dùng corticoid', s: 'corticoid', a: 1.2, kind: 'tt', c: 'th' }, { k: 'cho', n: 'Mẫu máu để lâu mới chạy (lấy ở xa)', s: 'mẫu để lâu', a: -.6, kind: 'nh', c: 'hc' }, CHEP],
    ctx: v => v < 3.9 ? ['Thấp, cần hỏi triệu chứng hạ đường huyết', 'o'] : v < 5.6 ? ['Bình thường', 'g'] : v < 7 ? ['Rối loạn đường huyết lúc đói (tiền đái tháo đường)', 'o'] : ['Ở ngưỡng chẩn đoán đái tháo đường nếu lặp lại', 'r'] },
  a1c: { n: 'HbA1c (đường trung bình 2–3 tháng)', u: '%', d: 1, x0: 4, x1: 9, tv: 5.5, tmin: 4.5, tmax: 8.5, ts: .1,
    paper: () => [4, 5.6],
    f: [{ k: 'tsat', n: 'Thiếu máu thiếu sắt chưa điều trị', s: 'thiếu sắt', a: .5, kind: 'nh', c: 'ts' }, { k: 'mau', n: 'Vừa mất máu, tán huyết, truyền máu trong 3 tháng', s: 'mất máu, truyền máu', a: -.8, kind: 'nh', c: 'ts' }, { k: 'thai', n: 'Đang mang thai', s: 'mang thai', a: -.3, kind: 'td', c: 'gt', nu: 1 }, { k: 'thal', n: 'Thalassemia, huyết sắc tố bất thường', s: 'thalassemia', u: .8, kind: 'nh', c: 'ts' }, CHEP],
    ctx: v => v < 5.7 ? ['Bình thường', 'g'] : v < 6.5 ? ['Tiền đái tháo đường', 'o'] : ['Ở ngưỡng đái tháo đường, cần xác nhận', 'r'] },
  cre: { n: 'Creatinin máu (chức năng thận)', u: 'µmol/L', d: 0, x0: 30, x1: 200, tv: 80, tmin: 40, tmax: 180, ts: 1,
    paper: nu => nu ? [44, 80] : [62, 106],
    f: [{ k: 'co', n: 'Nhiều cơ bắp, đang tập tạ tăng cơ', s: 'nhiều cơ', m: 1.22, kind: 'nh', c: 'sd' }, { k: 'itco', n: 'Gầy, ít cơ, nằm nhiều', s: 'ít cơ', m: .75, kind: 'nh', c: 'sd' }, { k: 'thit', n: 'Bữa trước ăn nhiều thịt nấu chín', s: 'ăn nhiều thịt', m: 1.15, kind: 'nh', c: 'hc' }, { k: 'crea', n: 'Đang uống creatine', s: 'creatine', m: 1.2, kind: 'nh', c: 'th' }, { k: 'nuoc', n: 'Thiếu nước, vừa nôn hay tiêu chảy', s: 'thiếu nước', m: 1.2, kind: 'tt', c: 'hc' }, { k: 'tap', n: 'Vừa tập rất nặng hôm trước', s: 'vừa tập nặng', m: 1.1, kind: 'tt', c: 'hc' }, CHEP],
    ctx(v, K) { if (K.age == null || K.nu == null) return ['Chưa tính được mức lọc cầu thận: thiếu tuổi hoặc giới', 'o']; const e = egfr(v, K.age, K.nu); return e >= 90 ? [`Mức lọc ước tính ${fmt(e)}: bình thường`, 'g'] : e >= 60 ? [`Mức lọc ước tính ${fmt(e)}: giảm nhẹ, thường gặp khi lớn tuổi; cần thêm nước tiểu`, 'o'] : [`Mức lọc ước tính ${fmt(e)}: giảm, nên đi khám thận`, 'r']; } },
  tsh: { n: 'TSH (tuyến giáp)', u: 'mIU/L', d: 2, x0: 0, x1: 8, tv: 2, tmin: .2, tmax: 7, ts: .05,
    paper: () => [.4, 4],
    f: [{ k: 'bio', n: 'Uống biotin liều cao (viên tóc, da, móng) 2–3 ngày trước', s: 'biotin liều cao', m: .3, kind: 'nh', c: 'th' }, { k: 'sang', n: 'Lấy máu sáng sớm sau đêm thức khuya', s: 'giờ lấy máu', m: 1.25, kind: 'nh', c: 'hc' }, { k: 'thai', n: 'Mang thai 3 tháng đầu', s: 'mang thai', m: .65, kind: 'td', c: 'gt', nu: 1 }, CHEP],
    ctx(v, K) { const hi = K.thai ? 4 : K.age >= 70 ? 6 : 4, lo = K.thai ? .1 : .4; return v < lo ? ['TSH thấp: cần xét nghiệm thêm FT4, FT3', 'o'] : v > hi ? ['TSH cao: nghĩ tới suy giáp, cần làm lại kèm FT4', 'o'] : [`Bình thường${K.age >= 70 ? ' với người trên 70 tuổi' : K.thai ? ' với thai 3 tháng đầu' : ''}`, 'g']; } },
  b12: { n: 'Vitamin B12', u: 'pg/mL', d: 0, x0: 0, x1: 2000, tv: 450, tmin: 120, tmax: 1500, ts: 10,
    paper: () => [200, 900],
    f: [{ k: 'bo', n: 'Đang uống viên B12 liều cao', s: 'đang uống B12', m: 2.6, kind: 'tt', c: 'th' }, { k: 'gan', n: 'Bệnh gan, bệnh máu, viêm tự miễn', s: 'bệnh nền', m: 1.9, kind: 'td', c: 'ts' }, { k: 'met', n: 'Uống metformin nhiều năm', s: 'metformin', m: .7, kind: 'td', c: 'th' }, CHEP],
    ctx: v => v < 200 ? ['Thiếu B12', 'r'] : v < 300 ? ['Vùng xám: nên kiểm tra thêm homocystein hoặc MMA', 'o'] : v > 900 ? ['Cao: hỏi xem có đang uống bổ sung; không uống mà cao thì nên đi khám', 'o'] : ['Bình thường', 'g'] }
};
/* CKD-EPI 2021, creatinin µmol/L */
const egfr = (cr, age, nu) => { const s = cr / 88.4, k = nu ? .7 : .9, a = nu ? -.241 : -.302; return 142 * Math.min(s / k, 1) ** a * Math.max(s / k, 1) ** -1.2 * .9938 ** age * (nu ? 1.012 : 1); };

SIMS.push({
  id: 'docso', dim: '2D', cat: 'Xét nghiệm', title: 'Một con số, nhiều cách đọc: điều gì làm lệch nhận định sức khoẻ',
  sub: 'Chọn một xét nghiệm, đặt “giá trị thật” trong cơ thể, rồi bật những điều hay xảy ra trước khi lấy máu: chưa nhịn ăn, đang viêm, uống biotin, nhiều cơ bắp, chép tay nhầm một số 0… Bên dưới, bật dần tám mảng thông tin của hồ sơ để thấy người đọc chỉ trừ được những gì hồ sơ có ghi.',
  kw: 'doc xet nghiem ho so suc khoe gui ho so khoang tham chieu sai so bien do ferritin duong huyet hba1c creatinin tsh b12 biotin nhin an tuoi gioi nghe nghiep danh gia nhan dinh',
  y: [
    'Khoảng tham chiếu in trên tờ xét nghiệm là khoảng của 95% người trong một quần thể được khảo sát, không phải mục tiêu sức khoẻ; mỗi nơi một khác vì máy, hoá chất và quần thể khác nhau (0124-XN01, 0030-XN01, 0074-XN02). Đọc kết quả theo khoảng của chính nơi đã làm.',
    'Creatinin tăng “ảo” khi nhiều cơ bắp, ăn nhiều đạm, uống creatine, vừa tập nặng, thiếu nước (0030-XN05, 0136-XN02). Người ít cơ thì ngược lại: creatinin thấp có thể che một quả thận đã yếu. Vì thế bác sĩ cần số đo vòng cánh tay, vòng đùi, tuổi và giới; mức lọc cầu thận ở đây tính theo công thức CKD-EPI 2021.',
    'Biotin (vitamin B7) liều cao trong viên tóc, da, móng có thể làm sai các xét nghiệm miễn dịch dùng cặp avidin – biotin, ví dụ TSH thấp giả, FT4 cao giả (0128-XN01). FDA cảnh báo từ 2017: hãy báo cho phòng xét nghiệm, nhiều nơi khuyên ngừng vài ngày trước khi lấy máu.',
    'Ferritin là “kho sắt” nhưng cũng tăng khi đang viêm (0105-XN01, 0132-XN02). WHO 2020: ở người khoẻ, ferritin dưới 15 là cạn kho; khi có viêm, dưới 70 vẫn có thể thiếu sắt. Bác sĩ luôn đòi đủ bốn chỉ số: ferritin, transferrin, TIBC, sắt huyết thanh.',
    'HbA1c phản ánh đường trung bình qua tuổi thọ hồng cầu: thiếu máu thiếu sắt làm HbA1c cao giả, mất máu hay tán huyết làm thấp giả; người có thalassemia nên đọc kèm đường huyết (0136-BT02, 0129-HS01).',
    'B12 cao trên giấy có thể do đang uống bổ sung, do bệnh gan, bệnh máu, hoặc do chép nhầm: bác sĩ từng nghi con số 30.000 thực ra là 3.000 và khuyên gửi ảnh chụp phiếu gốc (0133-XN02, 0112-XN06, 0112-XN01).',
    'Thiếu tuổi thì không đọc được mãn kinh, nội tiết, mức lọc cầu thận; thiếu nghề nghiệp, quê quán thì mất một nửa câu chuyện về lối sống và mô hình bệnh tật (0142-NT01, 0128-XN02, 0136-CD01). Một bệnh nền quên khai, như ung thư vú đã mổ, có thể đổi hẳn hướng nhận xét (0130-BT03).',
    'Đường huyết lúc đói cần nhịn ăn ít nhất 8 giờ; mỡ máu sau ăn làm huyết thanh đục (0031-XN02). Ngưỡng ADA: dưới 5,6 mmol/L bình thường, 5,6–6,9 rối loạn đường huyết lúc đói, từ 7,0 trở lên (lặp lại) là ngưỡng chẩn đoán.',
    'Mô phỏng dùng hệ số minh hoạ để thấy hướng lệch, không phải con số chính xác cho từng người; không dùng để tự chẩn đoán hay tự chỉnh thuốc.'
  ],
  codes: ['0124-XN02', '0126-YT01', '0127-XN01', '0128-XN02', '0124-XN01', '0030-XN01', '0030-XN05', '0128-XN01', '0105-XN01', '0133-XN02', '0112-XN06', '0142-NT01', '0130-BT03', '0031-XN02', '0143-CD06'],
  build(root, P) {
    const st = { test: 'cre', nu: false, age: 62, on: {}, hs: { gt: 1, ts: 1 }, tv: {} };
    Object.keys(T).forEach(k => { st.on[k] = {}; st.tv[k] = T[k].tv; });
    st.on.cre.co = 1; st.on.cre.thit = 1;
    root.innerHTML = `<div class="simctl">
      <div class="sctl"><label>Xét nghiệm</label><div class="row" role="group" aria-label="Xét nghiệm">${Object.entries(T).map(([k, t]) => `<button class="chip ${k === st.test ? 'on' : ''}" type="button" data-dxt="${k}">${t.n.split(' (')[0]}</button>`).join('')}</div></div>
      <div class="sctl"><label>Người làm xét nghiệm</label><div class="row" role="group" aria-label="Giới"><button class="chip" type="button" data-dxg="0">Nam</button><button class="chip" type="button" data-dxg="1">Nữ</button></div></div>
      ${H.range('dxa', 'Tuổi', 18, 90, 1, st.age, 'tuổi')}
      <div id="dxdyn" style="display:contents"></div>
    </div>
    <div class="sctl" style="margin:6px 0 2px"><label>Hồ sơ gửi đi có những gì? Bấm để bật, tắt từng mảng</label><div class="row" role="group" aria-label="Các mảng của hồ sơ" style="flex-wrap:wrap;gap:6px">${HS.map(([k, n]) => `<button class="chip sm" type="button" data-dxh="${k}" aria-pressed="false">${n}</button>`).join('')}</div></div>
    <div class="simread" id="dxrd"></div><div class="simview" id="dxv"></div>`;
    const $ = s => root.querySelector(s);
    const paintHS = () => root.querySelectorAll('[data-dxh]').forEach(b => { const on = !!st.hs[b.dataset.dxh]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
    const paintG = () => root.querySelectorAll('[data-dxg]').forEach(b => b.classList.toggle('on', +b.dataset.dxg === +st.nu));
    const dyn = () => {
      const t = T[st.test], fs = t.f.filter(f => !f.nu || st.nu);
      $('#dxdyn').innerHTML = H.range('dxv0', `Giá trị thật trong cơ thể (giả định)`, t.tmin, t.tmax, t.ts, st.tv[st.test], t.u) + fs.map(f => H.toggle('dxf_' + f.k, f.n, !!st.on[st.test][f.k])).join('');
      H.bindRange(root, 'dxv0', t.u, v => { st.tv[st.test] = v; }, v => fmt(v, t.d));
      fs.forEach(f => { $('#dxf_' + f.k).onchange = e => { st.on[st.test][f.k] = e.target.checked ? 1 : 0; }; });
    };
    root.querySelectorAll('[data-dxt]').forEach(b => b.onclick = () => { st.test = b.dataset.dxt; root.querySelectorAll('[data-dxt]').forEach(x => x.classList.toggle('on', x === b)); dyn(); });
    root.querySelectorAll('[data-dxg]').forEach(b => b.onclick = () => { st.nu = !!+b.dataset.dxg; paintG(); dyn(); });
    root.querySelectorAll('[data-dxh]').forEach(b => b.onclick = () => { const k = b.dataset.dxh; st.hs[k] = st.hs[k] ? 0 : 1; paintHS(); });
    H.bindRange(root, 'dxa', 'tuổi', v => { st.age = v; });
    paintHS(); paintG(); dyn();

    const cv = H.canvas($('#dxv'), W => W < 640 ? 1.72 : .36, 380, 720), ctx = cv.ctx;
    const sm = { pap: null, tru: null, est: null };
    let lastRd = '';
    const stop = H.anim(dt => {
      const { W, H: Hh } = cv; ctx.clearRect(0, 0, W, Hh);
      const t = T[st.test], tv = st.tv[st.test], fs = t.f.filter(f => (!f.nu || st.nu) && st.on[st.test][f.k]);
      // con số trên giấy và con số sau khi trừ những yếu tố mà hồ sơ có ghi
      let pap = tv, est = tv, unc = 0; const known = [], unknown = [];
      fs.forEach(f => {
        const kn = !!st.hs[f.c];
        (kn ? known : unknown).push(f);
        if (f.u) { unc = Math.max(unc, f.u); return; }
        const ap = v => f.m ? v * f.m : v + f.a;
        pap = ap(pap);
        if (!kn || f.kind === 'td') est = ap(est);
      });
      const uKnown = known.some(f => f.u);
      const age = st.hs.ns ? st.age : null, nu = st.hs.gt ? st.nu : null;
      const K = { age, nu, viem: known.some(f => f.k === 'viem'), thai: known.some(f => f.k === 'thai') };
      const pr = t.paper(st.nu);
      const kE = .9 * Math.min(1, dt * 8 + .02);
      ['pap', 'tru', 'est'].forEach((k, i) => { const v = [pap, tv, est][i]; sm[k] = sm[k] == null ? v : sm[k] + (v - sm[k]) * kE; });
      const big = W >= 640, L = 16, Rw = big ? W * .63 : W - 8;
      const X = v => L + 10 + (H.clamp(v, t.x0, t.x1) - t.x0) / (t.x1 - t.x0) * (Rw - L - 20);
      // ---- thước đo ----
      const ay = 74;
      H.text(ctx, `${t.n} (${t.u})`, L, 22, P.ink, 14, 700);
      ctx.fillStyle = P.g2; ctx.fillRect(X(pr[0]), ay - 13, X(pr[1]) - X(pr[0]), 26);
      ctx.strokeStyle = P.mute; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(L + 10, ay); ctx.lineTo(Rw - 10, ay); ctx.stroke();
      for (let i = 0; i <= 4; i++) { const v = t.x0 + (t.x1 - t.x0) * i / 4, x = X(v); ctx.beginPath(); ctx.moveTo(x, ay - 4); ctx.lineTo(x, ay + 4); ctx.stroke(); H.text(ctx, fmt(v, t.x1 < 20 ? 1 : 0), x, ay + 50, P.mute, 11, 500, i ? i === 4 ? 'right' : 'center' : 'left'); }
      H.text(ctx, 'khoảng in trên giấy', H.clamp((X(pr[0]) + X(pr[1])) / 2, L + 60, Rw - 70), ay + 34, P.g, 11, 600, 'center');
      // giá trị thật: vòng rỗng; trên giấy: chấm cam; ước sau khi đọc theo hồ sơ: hình thoi xanh
      const xT = X(sm.tru), xP = X(sm.pap), xE = X(sm.est);
      if (Math.abs(xP - xT) > 8) H.arrow(ctx, xT, ay - 24, xP, ay - 24, P.o, 2);
      if (pap > t.x1) H.text(ctx, 'trên giấy ghi ' + fmt(pap, t.d) + ' »', Rw - 10, ay - 34, P.r, 12, 700, 'right');
      ctx.strokeStyle = P.g; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(xT, ay, 9, 0, 7); ctx.stroke();
      ctx.fillStyle = P.o; ctx.beginPath(); ctx.arc(xP, ay, 7, 0, 7); ctx.fill();
      if (unc) { const u = Math.max(unc, .3); ctx.fillStyle = P.blue2; ctx.fillRect(X(est - u), ay + 10, X(est + u) - X(est - u), 10); }
      ctx.fillStyle = P.blue; ctx.beginPath(); ctx.moveTo(xE, ay + 8); ctx.lineTo(xE + 7, ay + 15); ctx.lineTo(xE, ay + 22); ctx.lineTo(xE - 7, ay + 15); ctx.closePath(); ctx.fill();
      // chú giải
      let ly = ay + 76, lx = L;
      [['tru', 'giá trị thật', P.g], ['pap', 'con số trên giấy', P.o], ['est', 'ước lượng khi đọc theo hồ sơ', P.blue]].forEach(([k, n, c]) => {
        ctx.font = '500 12px "Be Vietnam Pro",system-ui,sans-serif'; const tw = ctx.measureText(n).width;
        if (lx + 16 + tw > Rw) { lx = L; ly += 20; }
        ctx.fillStyle = c; ctx.strokeStyle = c; ctx.lineWidth = 2.5;
        if (k === 'tru') { ctx.beginPath(); ctx.arc(lx + 6, ly - 4, 5, 0, 7); ctx.stroke(); } else if (k === 'pap') { ctx.beginPath(); ctx.arc(lx + 6, ly - 4, 5, 0, 7); ctx.fill(); } else { ctx.beginPath(); ctx.moveTo(lx + 6, ly - 10); ctx.lineTo(lx + 12, ly - 4); ctx.lineTo(lx + 6, ly + 2); ctx.lineTo(lx, ly - 4); ctx.fill(); }
        H.text(ctx, n, lx + 16, ly, P.ink, 12, 500); lx += 16 + tw + 18;
      });
      // ---- các yếu tố đang đẩy con số ----
      let fy = ly + 36;
      H.text(ctx, fs.length ? 'Yếu tố đang làm lệch con số' : 'Chưa bật yếu tố nào: con số trên giấy đúng bằng giá trị thật', L, fy, P.ink, 13, 700);
      const bw = big ? Math.min(170, (Rw - L) * .3) : 96, bx = Rw - 10 - bw;
      fs.forEach(f => {
        fy += big ? 28 : 38; const kn = !!st.hs[f.c];
        const eff = f.u ? 0 : f.m ? Math.log(f.m) / Math.log(3) : f.a / (t.x1 - t.x0) * 4;   // đủ thanh = gấp 3 lần
        H.text(ctx, (kn ? '✓ ' : '? ') + f.s, L, fy, kn ? P.g : P.r, 12.5, 700);
        H.text(ctx, f.kind === 'nh' ? 'con số lệch, cơ thể không đổi' : f.kind === 'tt' ? 'thay đổi thật, tạm thời' : 'thay đổi thật, kéo dài', big ? L + 150 : L + 14, big ? fy : fy + 15, P.mute, 11, 500);
        const cx = bx + bw / 2; ctx.fillStyle = P.line; H.rrect(ctx, bx, fy - 10, bw, 10, 5); ctx.fill();
        if (f.u) { ctx.fillStyle = P.blue; ctx.globalAlpha = .55; H.rrect(ctx, cx - bw * .3, fy - 10, bw * .6, 10, 5); ctx.fill(); ctx.globalAlpha = 1; H.text(ctx, 'sai số ±', bx - 6, fy, P.mute, 11, 600, 'right'); }
        else { const w = H.clamp(eff, -1, 1) * bw / 2; ctx.fillStyle = f.kind === 'nh' ? P.o : P.purple; ctx.fillRect(Math.min(cx, cx + w), fy - 10, Math.max(2, Math.abs(w)), 10); const lab = f.m ? (f.m >= 1 ? '+' : '−') + fmt(Math.abs(f.m - 1) * 100) + '%' : (f.a > 0 ? '+' : '−') + fmt(Math.abs(f.a), 1); H.text(ctx, f.m === 10 ? '×10' : lab, bx - 6, fy, P.ink, 11, 700, 'right'); }
        ctx.fillStyle = P.mute; ctx.fillRect(cx - 1, fy - 13, 2, 16);
      });
      if (fs.length) { fy += big ? 26 : 32; H.text(ctx, '✓ hồ sơ có ghi, người đọc trừ được', L, fy, P.g, 11, 500); H.text(ctx, '? hồ sơ không ghi, dễ đọc nhầm', big ? L + 210 : L, big ? fy : fy + 16, P.r, 11, 500); }
      // ---- vòng tròn hồ sơ và danh sách tám mảng ----
      const tot = HS.reduce((a, h) => a + h[2], 0), got = HS.reduce((a, h) => a + (st.hs[h[0]] ? h[2] : 0), 0), pct = got / tot;
      const rr = big ? Math.min(78, W * .075) : 58, ox = big ? W * .67 : L, oy = big ? 46 : Hh - 2 * rr - 46;
      const rcx = ox + rr + 4, rcy = oy + rr + 22;
      H.text(ctx, 'Tám mảng của một hồ sơ', ox, oy + 6, P.ink, 13, 700);
      let a0 = -Math.PI / 2;
      HS.forEach(([k, n, w]) => {
        const a1 = a0 + w / tot * Math.PI * 2;
        ctx.beginPath(); ctx.arc(rcx, rcy, rr, a0 + .035, a1 - .035); ctx.arc(rcx, rcy, rr * .6, a1 - .035, a0 + .035, true); ctx.closePath();
        ctx.fillStyle = st.hs[k] ? P.g : P.line; ctx.fill();
        a0 = a1;
      });
      H.text(ctx, fmt(pct * 100) + '%', rcx, rcy + 7, P.ink, Math.round(rr * .34), 700, 'center');
      const lx2 = rcx + rr + 16;
      HS.forEach(([k, n, w, sh], i) => { const y = rcy - rr + 8 + i * (2 * rr - 4) / 7; H.text(ctx, (st.hs[k] ? '■ ' : '□ ') + sh, lx2, y, st.hs[k] ? P.g : P.mute, 12, st.hs[k] ? 700 : 500); });
      // ---- lời đọc ----
      const raw = pap < pr[0] ? 'thấp' : pap > pr[1] ? 'cao' : 'trong khoảng tham chiếu';
      const [cv1, cc] = unknown.length && !known.length && !st.hs.ns && !st.hs.gt ? ['Chưa đủ thông tin để nhận định', 'o'] : t.ctx(est, { ...K, nu: K.nu == null ? st.nu : K.nu, age: st.test === 'cre' ? age : (age == null ? 40 : age) });
      const col = { g: 'var(--g)', o: 'var(--o)', r: 'var(--r)' }[cc];
      const tru = t.ctx(tv, { age: st.age, nu: st.nu, viem: fs.some(f => f.k === 'viem'), thai: fs.some(f => f.k === 'thai') })[0];
      const rd = `<span>Trên giấy: <b>${fmt(pap, t.d)} ${t.u}</b>, so với khoảng in sẵn là <b>${raw}</b></span><span>Đọc theo hồ sơ: ước <b>${fmt(est, t.d)}</b>${uKnown ? ' (hồ sơ ghi có thalassemia: HbA1c kém tin cậy, nên đọc kèm đường huyết)' : ''} → <b style="color:${col}">${cv1}</b></span>${known.filter(f => f.kind !== 'td' && !f.u).length ? `<span>Đã trừ: ${known.filter(f => f.kind !== 'td' && !f.u).map(f => f.s).join(', ')}${known.some(f => f.kind === 'tt') ? ' (nên làm lại khi hết yếu tố tạm thời)' : ''}</span>` : ''}${unknown.length ? `<span style="color:var(--r)">Hồ sơ không ghi nên chưa trừ được: <b>${unknown.map(f => f.s).join(', ')}</b></span>` : ''}${st.test === 'cre' && pap ? `<span>Nếu chỉ nhìn giấy: mức lọc ước ${age != null && nu != null ? '<b>' + fmt(egfr(pap, age, nu)) + '</b>' : 'không tính được (thiếu tuổi, giới)'}</span>` : ''}<span>Sự thật trong mô phỏng: ${tru}</span>`;
      if (rd !== lastRd) { $('#dxrd').innerHTML = rd; lastRd = rd; }
    });
    return () => { stop(); cv.stop && cv.stop(); };
  }
});
window.HK_SIMPACE = Object.assign(window.HK_SIMPACE || {}, { docso: .8 });
})();
