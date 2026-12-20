/* Mầm Hiểu – Phương trình bổ sung (Bản 19, 20/12/2026).
   17 công thức, mô hình định lượng bác sĩ Phúc nói trên chương trình, vẽ thành đồ thị kéo thả.
   Tệp nạp TRƯỚC app.js: đăng ký vào window.HK_EQS_THEM; app.js gọi hàm với { plotSVG, fnum, esc } rồi nối vào EQS.
   Liên kết sâu: #phuong-trinh/<id> (ví dụ #phuong-trinh/tim), xử lý trong app.js. */
(window.HK_EQS_THEM = window.HK_EQS_THEM || []).push(({ plotSVG, fnum, esc }) => {
  const W = 560, Hh = 300, L = 48, R = 14, T = 16, B = 36;
  /* tô vùng dưới đường cong f trên [a, b] (cùng khung toạ độ với plotSVG) */
  const area = (o, f, a, b, cls) => {
    const w = W - L - R, h = Hh - T - B, X = x => L + (x - o.x0) / (o.x1 - o.x0) * w, Y = y => T + h - (Math.max(o.y0, Math.min(o.y1, y)) - o.y0) / (o.y1 - o.y0) * h;
    let d = `M${X(a).toFixed(1)} ${Y(0).toFixed(1)}`; for (let i = 0; i <= 120; i++) { const x = a + (b - a) * i / 120; d += `L${X(x).toFixed(1)} ${Y(f(x)).toFixed(1)}`; }
    return `<path d="${d}L${X(b).toFixed(1)} ${Y(0).toFixed(1)}Z" fill="${cls}" stroke="none"/>`;
  };
  const withArea = (o, areas) => plotSVG(o).replace('<path', areas.map(z => area(o, z[0], z[1], z[2], z[3])).join('') + '<path');
  /* biểu đồ cột ngang đơn giản */
  const bars = (rows, max, unit) => {
    const bw = 330, rh = 38;
    let s = `<svg viewBox="0 0 ${W} ${rows.length * rh + 20}" class="eqplot" role="img" aria-label="Biểu đồ cột">`;
    rows.forEach((r, i) => {
      const y = 10 + i * rh, w = Math.max(1, Math.min(1, r.v / max) * bw);
      s += `<text x="160" y="${y + 21}" text-anchor="end" class="axl">${esc(r.t)}</text><rect x="170" y="${y + 6}" width="${bw}" height="22" rx="5" fill="var(--line)"/><rect x="170" y="${y + 6}" width="${w}" height="22" rx="5" fill="${r.c || 'var(--g)'}"/>${w > bw - 70 ? `<text x="${164 + w}" y="${y + 22}" class="mkt" text-anchor="end" style="fill:#fff">` : `<text x="${176 + w}" y="${y + 22}" class="mkt">`}${esc(r.lab != null ? r.lab : fnum(r.v, 1) + (unit || ''))}</text>`;
    });
    return s + '</svg>';
  };
  const lgC = (n, k) => { let s = 0; for (let i = 0; i < k; i++) s += Math.log10(n - i) - Math.log10(i + 1); return s; };
  const sci = e => { const m = 10 ** (e - Math.floor(e)); return `${fnum(m, 2)} × 10<sup>${Math.floor(e)}</sup>`; };
  const deg = Math.PI / 180;

  return [
    /* ---------- Ăn uống ---------- */
    { id: 'gi', g: 'Ăn uống', n: 'Chỉ số đường huyết GI là một tích phân', f: 'GI = ∫<sub>0</sub><sup>120</sup> G<sub>món ăn</sub>(t) dt ÷ ∫<sub>0</sub><sup>120</sup> G<sub>glucose</sub>(t) dt × 100', src: ['0032-TO01'],
      use: 'Bác sĩ vẽ đường đường huyết G(t) sau khi ăn, rồi nói GI chính là diện tích dưới đường cong từ 0 đến 120 phút, so với diện tích của glucose (quy ước bằng 100). Món nào có diện tích nhỏ hơn glucose thì GI dưới 100.',
      note: 'Theo chuẩn quốc tế, diện tích chỉ tính phần đường huyết tăng thêm so với lúc đói, đo trong 2 giờ sau khi ăn lượng thức ăn chứa 50 g bột đường. GI ≤ 55 là thấp, 56 – 69 trung bình, từ 70 là cao. Đường cong ở đây là mô hình minh hoạ.',
      ps: [['a', 'Đỉnh đường huyết tăng thêm (mmol/L)', .5, 4, .1, 1.8], ['tp', 'Thời điểm đạt đỉnh (phút)', 15, 90, 5, 45]],
      draw: p => { const g = (A, tp) => t => A * (t / tp) * Math.exp(1 - t / tp), G0 = g(3, 35), G1 = g(p.a, p.tp); const I = f => { let s = 0; for (let i = 0; i < 240; i++) s += f((i + .5) * .5) * .5; return s; }; const gi = I(G1) / I(G0) * 100; const o = { x0: 0, x1: 120, y0: 0, y1: 4.5, xl: 'phút sau khi ăn', yl: 'đường huyết tăng thêm (mmol/L)', curves: [{ f: G1 }, { f: G0, dash: 1 }] };
        return { svg: withArea(o, [[G1, 0, 120, 'rgba(15,138,95,.18)']]), read: `Diện tích món ăn (vùng tô xanh) bằng <b>${fnum(gi, 0)}%</b> diện tích của glucose (đường cam đứt) → GI ≈ <b>${fnum(gi, 0)}</b>: ${gi <= 55 ? 'thấp' : gi < 70 ? 'trung bình' : 'cao'}. Đỉnh thấp và đến muộn thì diện tích nhỏ, đường lên xuống êm hơn.` }; } },
    { id: 'caf', g: 'Ăn uống', n: 'LD50 của cafein: bao nhiêu ly là quá nhiều', f: 'Số ly = LD50 × cân nặng ÷ cafein mỗi ly, với LD50 ≈ 200 mg/kg', src: ['0009-TO01'],
      use: 'Bác sĩ giải thích LD50 là liều làm một nửa số cá thể thử nghiệm tử vong, rồi tính ra phải uống khoảng 80 ly cà phê một lúc mới tới liều đó. Ý chính: lấy cà phê, trà thay nước lọc thì phải uống rất nhiều, mà uống nhiều cafein thì không an toàn; mức nên giữ khoảng 350 mg cafein mỗi ngày.',
      note: 'LD50 xác định trên động vật thí nghiệm, chỉ để hình dung độ lớn. Các cơ quan an toàn thực phẩm (FDA, EFSA) coi khoảng 400 mg cafein mỗi ngày là an toàn với người lớn khoẻ mạnh, phụ nữ mang thai khoảng 200 mg. Một ly cà phê phin thường có 80 – 150 mg.',
      ps: [['w', 'Cân nặng (kg)', 40, 100, 1, 60], ['c', 'Cafein mỗi ly (mg)', 50, 200, 5, 100]],
      draw: p => { const n = w => 200 * w / p.c; return { svg: plotSVG({ x0: 40, x1: 100, y0: 0, y1: 420, xl: 'cân nặng (kg)', yl: 'số ly tới LD50', curves: [{ f: n }], pts: [[p.w, n(p.w), fnum(n(p.w), 0) + ' ly']] }), read: `Người ${p.w} kg: LD50 ≈ ${fnum(200 * p.w / 1000, 1)} g cafein ≈ <b>${fnum(n(p.w), 0)} ly</b> loại ${p.c} mg. Mức an toàn hằng ngày 350 – 400 mg chỉ là khoảng <b>${fnum(350 / p.c, 1)} – ${fnum(400 / p.c, 1)} ly</b>.` }; } },

    /* ---------- Vận động ---------- */
    { id: 'tim', g: 'Vận động', n: 'Quỹ 900.000 nhịp tim mỗi tuần', f: 'Lãi (phút) = [900.000 − (r + q)·60·h − (168 − r − q)·60·n] ÷ n', src: ['0041-TO01'],
      use: 'Bác sĩ giả định mỗi người được “cấp” 900.000 nhịp tim mỗi tuần. Ba anh em sinh ba: anh A chạy 10 km (2 giờ, 130 nhịp/phút, nghỉ 1 giờ) lãi 413 phút; anh C chạy full marathon (6,5 giờ, 180 nhịp, nghỉ 1,5 giờ) lỗ 28 phút. Bí quyết của tập luyện và sống lâu nằm ở nhịp tim: tập vừa sức thì lãi, gắng sức quá thì lỗ.',
      note: '“Quỹ nhịp tim cố định” là hình ảnh để dễ hình dung. Tính đúng theo giả thiết, anh B (4 giờ, 130 nhịp, nghỉ 1 giờ) lãi khoảng 349 phút. Kéo thanh “nhịp tim lúc nghỉ” để thấy: người tập đều đặn có nhịp tim nghỉ thấp hơn, đó là phần “lãi” lớn nhất.',
      ps: [['r', 'Giờ chạy mỗi tuần', .5, 8, .5, 2], ['h', 'Nhịp tim khi chạy (lần/phút)', 100, 190, 5, 130], ['q', 'Giờ để nhịp tim hồi lại', .5, 2, .5, 1], ['n', 'Nhịp tim lúc nghỉ (lần/phút)', 55, 90, 1, 85]],
      draw: p => { const lai = (r, h, q, n) => (900000 - (r + q) * 60 * h - (168 - r - q) * 60 * n) / n; const v = lai(p.r, p.h, p.q, p.n);
        return { svg: plotSVG({ x0: 0, x1: 8, y0: Math.min(-300, v * 1.2), y1: Math.max(900, v * 1.2), xl: 'giờ chạy mỗi tuần (nhịp tim đã chọn)', yl: 'phút lãi (+) hay lỗ (−) mỗi tuần', curves: [{ f: r => lai(r, p.h, p.q, p.n) }], hl: [{ y: 0, t: 'hoà vốn' }], pts: [[p.r, v, fnum(v, 0) + ' phút'], [2, lai(2, 130, 1, 85), 'A'], [4, lai(4, 130, 1, 85), 'B'], [6.5, lai(6.5, 180, 1.5, 85), 'C']] }),
          read: `Chạy ${fnum(p.r, 1)} giờ ở ${p.h} nhịp/phút, nghỉ ${fnum(p.q, 1)} giờ, nhịp nghỉ ${p.n}: <b>${v >= 0 ? 'lãi' : 'lỗ'} ${fnum(Math.abs(v), 0)} phút</b> mỗi tuần (≈ ${fnum(Math.abs(v) / 60, 1)} giờ). Ba chấm A, B, C là ví dụ của bác sĩ (tính đúng: 413, 349, −28).` }; } },
    { id: 'khop', g: 'Vận động', n: 'Lực nén và lực cắt ở khớp gối', f: 'F<sub>cắt</sub> = F·sin θ,  F<sub>nén</sub> = F·cos θ', src: ['0124-TO01'],
      use: 'Đứng, đi, leo cầu thang đúng tư thế thì lực dồn lên gối chủ yếu là lực nén. Sai tư thế (chân xoay vào, đứng quá rộng, quá hẹp) làm xương chày lệch với xương đùi một góc θ, sinh ra lực cắt theo quy tắc hình bình hành. Lực cắt mới là lực làm tổn thương khớp và gây tràn dịch; θ = 0 thì lực cắt bằng 0.',
      note: 'Mô hình hai thành phần lực trong mặt phẳng, để hiểu vì sao góc lệch nhỏ cũng quan trọng. Khi leo cầu thang, lực lên khớp gối có thể gấp 3 – 4 lần trọng lượng cơ thể.',
      ps: [['f', 'Tổng lực lên gối (× trọng lượng)', 1, 5, .5, 3], ['t', 'Góc lệch θ (độ)', 0, 30, 1, 10]],
      draw: p => { const c = p.f * Math.sin(p.t * deg), n = p.f * Math.cos(p.t * deg); return { svg: plotSVG({ x0: 0, x1: 30, y0: 0, y1: 2.6, xl: 'góc lệch θ (độ)', yl: 'lực cắt (× trọng lượng)', curves: [{ f: t => p.f * Math.sin(t * deg) }], pts: [[p.t, c, fnum(c, 2)]] }),
          read: `θ = ${p.t}°: lực nén ${fnum(n, 2)}, lực cắt <b>${fnum(c, 2)} lần trọng lượng</b>${p.t ? ` (người 60 kg ≈ ${fnum(c * 60, 0)} kg lực xé ngang khớp)` : ' – tư thế chuẩn, không có lực cắt'}.` }; } },

    /* ---------- Vitamin B12 ---------- */
    { id: 'b12hop', g: 'Vitamin B12', n: 'Hấp thu B12 là hàm hợp: tích của bốn khâu', f: 'F = F<sub>1</sub> · F<sub>2</sub> · F<sub>3</sub> · F<sub>4</sub>', src: ['0110-TO01', '0145-VC04'],
      use: 'Bác sĩ chia đường đi của B12 thành bốn hàm: F1 B12 trong thức ăn, F2 “vệ sĩ” do dạ dày tiết ra, F3 “cửa khẩu” ở ruột, F4 vận chuyển và chuyển hoá trong cơ thể. Đó là phép nhân: chỉ cần một khâu bằng 0 thì cả hàm bằng 0, ăn nhiều B12 đến đâu cũng vô nghĩa. Thiếu B12 không phải cứ “thiếu gì uống nấy”, mà phải xem khâu nào hỏng.',
      note: '“Vệ sĩ” F2 là yếu tố nội tại (IF) do tế bào thành ở thân và đáy dạ dày tiết ra; “cửa khẩu” F3 là thụ thể ở đoạn cuối ruột non (hồi tràng). Viêm teo dạ dày, dùng lâu thuốc giảm axit, metformin, cắt dạ dày, bệnh hồi tràng thường làm hỏng F2 hoặc F3.',
      ps: [['a', 'F1 – B12 trong bữa ăn (%)', 0, 100, 5, 100], ['b', 'F2 – vệ sĩ dạ dày (%)', 0, 100, 5, 90], ['c', 'F3 – cửa khẩu ruột (%)', 0, 100, 5, 80], ['d', 'F4 – vận chuyển, chuyển hoá (%)', 0, 100, 5, 90]],
      draw: p => { const F = p.a * p.b * p.c * p.d / 1e6; const col = v => v < 30 ? 'var(--r)' : v < 60 ? 'var(--o)' : 'var(--g)';
        return { svg: bars([{ t: 'F1 thức ăn', v: p.a, c: col(p.a) }, { t: 'F2 vệ sĩ', v: p.b, c: col(p.b) }, { t: 'F3 cửa khẩu', v: p.c, c: col(p.c) }, { t: 'F4 vận chuyển', v: p.d, c: col(p.d) }, { t: 'Tích F', v: F, c: '#3a7bd5' }], 100, '%'),
          read: `Bốn khâu ${p.a}% × ${p.b}% × ${p.c}% × ${p.d}% = <b>${fnum(F, 1)}%</b>. ${Math.min(p.a, p.b, p.c, p.d) === 0 ? 'Một khâu bằng 0 nên cả tích bằng 0.' : 'Kéo một khâu xuống thấp: tăng F1 (ăn, uống thêm) không bù được khâu hỏng.'}` }; } },
    { id: 'tre', g: 'Vitamin B12', n: 'Hệ có độ trễ: kho B12 cạn dần trong 5 năm', f: 'y(t) = f(t − τ),  τ ≈ kho ÷ (hao − vào) = 5.000 µg ÷ 2,4 µg/ngày ≈ 5,7 năm', src: ['0110-TO02'],
      use: 'Bác sĩ nói cơ thể sợ nhất “hệ có độ trễ”. Thiếu magie thì có triệu chứng ngay (hàm thời gian thực). Thiếu B12 thì khác: kho trong gan khoảng 5.000 microgam, mỗi ngày hao 2,4 microgam, nên người chuyển sang ăn chay cực đoan có thể 4 – 5 năm không thấy gì, rồi đồ thị “rơi gần như thẳng đứng” khi tổn thương thần kinh, máu đã âm thầm tích luỹ.',
      note: 'Con số kho 2 – 5 mg và nhu cầu 2,4 µg/ngày khớp y văn. Thực tế lượng mất mỗi ngày tỉ lệ với kho (khoảng 0,1% mỗi ngày) nên kho giảm chậm dần, thời gian có thể dài hơn, nhưng ý “im lặng nhiều năm rồi mới lộ” là đúng. Đường “biểu hiện” ở đây là mô hình minh hoạ.',
      ps: [['s', 'Kho B12 ban đầu (µg)', 1000, 5000, 100, 5000], ['l', 'Hao mỗi ngày (µg)', 1, 5, .1, 2.4], ['i', 'Hấp thu được mỗi ngày (µg)', 0, 3, .1, 0]],
      draw: p => { const net = p.l - p.i, k = t => Math.max(0, 100 * (1 - net * 365 * t / p.s)), tau = net > 0 ? p.s / net / 365 : Infinity, bh = t => Math.min(100, k(t) / 20 * 100);
        return { svg: plotSVG({ x0: 0, x1: 10, y0: 0, y1: 105, xl: 'năm', yl: '% (kho B12 / cảm giác khoẻ)', curves: [{ f: k }, { f: bh, dash: 1 }], marks: isFinite(tau) && tau <= 10 ? [{ x: tau, t: 'τ' }] : [] }),
          read: net <= 0 ? `Hấp thu bù đủ phần hao: kho không cạn.` : `Kho cạn sau <b>τ ≈ ${fnum(tau, 1)} năm</b>. Đường đứt (biểu hiện bên ngoài) gần như nằm ngang tới khi kho còn khoảng 20%, tức năm thứ <b>${fnum(tau * .8, 1)}</b>, rồi mới rơi nhanh.` }; } },
    { id: 'b12hap', g: 'Vitamin B12', n: 'Vì sao có viên B12 hàm lượng “khổng lồ”', f: 'Hấp thu ≈ min(D; 1,5 µg)·k<sub>IF</sub> + 1%·D', src: ['0145-VC07', '0145-MH04'],
      use: 'Đường chính đưa B12 vào máu cần “người có visa” là yếu tố nội tại IF, mỗi bữa chỉ dẫn được một lượng rất nhỏ. Khi IF kém (người có tuổi, bệnh dạ dày) thì nhà sản xuất dựa vào đường thụ động: uống hàm lượng rất cao để khoảng 1% tự thấm qua niêm mạc. Vì vậy mới có viên 500, 1.000 µg dù nhu cầu chỉ 2,4 µg mỗi ngày.',
      note: 'Y văn: đường IF bão hoà ở khoảng 1,5 – 2 µg mỗi bữa; khoảng 1% liều lớn được hấp thu thụ động không cần IF. Bác sĩ khuyên bổ sung từ từ, theo dõi bằng xét nghiệm, không tự dùng liều rất cao kéo dài.',
      ps: [['d', 'Hàm lượng viên D (µg)', 1, 1000, 1, 500], ['k', 'IF còn hoạt động (%)', 0, 100, 5, 100]],
      draw: p => { const a = D => Math.min(D, 1.5) * p.k / 100 + .01 * D, v = a(p.d); return { svg: plotSVG({ x0: 0, x1: 1000, y0: 0, y1: 12, xl: 'hàm lượng viên (µg)', yl: 'B12 vào máu (µg)', curves: [{ f: a }, { f: D => .01 * D, dash: 1 }], hl: [{ y: 2.4, t: 'nhu cầu 2,4 µg/ngày' }], pts: [[p.d, v, fnum(v, 1) + ' µg']] }),
          read: `Viên ${p.d} µg: qua IF ${fnum(Math.min(p.d, 1.5) * p.k / 100, 2)} µg, thụ động ${fnum(.01 * p.d, 2)} µg, tổng <b>${fnum(v, 2)} µg</b> (≈ ${fnum(v / p.d * 100, 1)}% hàm lượng ghi trên nhãn).` }; } },
    { id: 'b12xe', g: 'Vitamin B12', n: 'B12 trên hai loại xe: vì sao tăng cao mà vẫn thiếu', f: 'B12 toàn phần = B12 trên “vệ sĩ” haptocorrin + B12 trên “ô tô” transcobalamin (holoTC)', src: ['0145-XN05', '0145-MH06', '0145-XN06'],
      use: 'Máy xét nghiệm đếm mọi B12 đang nằm trên xe trong máu. Khoảng 70 – 90% nằm trên “vệ sĩ” haptocorrin, phần này không đưa vào tế bào được; chỉ 10 – 30% nằm trên “ô tô” transcobalamin (holoTC) chở vào tế bào. Khi vệ sĩ tăng (bệnh máu, viêm, bệnh gan, thận, một số ung thư), con số tổng vọt lên dù xe ô tô vẫn vơi: phiếu ghi B12 cao mà tế bào vẫn thiếu. Muốn biết, cần bộ ba holoTC, homocystein, MMA.',
      note: 'Số trên thanh là đơn vị quy ước để so sánh tỉ lệ, không phải ngưỡng xét nghiệm thật (holoTC thường đo bằng pmol/L). B12 cao kéo dài không rõ lý do nên đi khám để tìm nguyên nhân.',
      ps: [['h', 'Vệ sĩ haptocorrin tăng (lần)', 1, 6, .5, 1], ['t', 'B12 trên ô tô holoTC (quy ước)', 20, 200, 5, 100]],
      draw: p => { const hc = 400 * p.h, tot = hc + p.t, pct = p.t / tot * 100; return { svg: bars([{ t: 'Phiếu ghi (tổng)', v: tot, c: tot > 900 ? 'var(--r)' : 'var(--g)', lab: fnum(tot, 0) + (tot > 900 ? ' – “cao”' : '') }, { t: 'Trên vệ sĩ', v: hc, c: 'var(--o)', lab: fnum(hc, 0) }, { t: 'Trên ô tô (holoTC)', v: p.t, c: p.t < 50 ? 'var(--r)' : '#3a7bd5', lab: fnum(p.t, 0) + (p.t < 50 ? ' – xe vơi' : '') }], 2600),
          read: `Phần tế bào dùng được chỉ chiếm <b>${fnum(pct, 0)}%</b> con số trên phiếu. ${tot > 900 && p.t < 50 ? '<b>Phiếu ghi cao mà tế bào vẫn thiếu</b>: đúng tình huống của số 145.' : 'Thử tăng “vệ sĩ” và giảm “ô tô” để thấy con số tổng đánh lừa thế nào.'}` }; } },

    /* ---------- Cơ thể ---------- */
    { id: 'mo', g: 'Cơ thể', n: 'Tế bào mỡ phình to: đường kính ×8, thể tích ×512', f: 'V = (4/3)·π·r³  ⇒  V<sub>mới</sub> / V<sub>cũ</sub> = k³', src: ['0129-TO01'],
      use: 'Một tế bào mỡ chứa khoảng 30.000 tỷ phân tử triglycerid và có thể phình gấp 500 – 1.000 lần. Nghe vô lý, nhưng đó là tăng về thể tích: đường kính chỉ tăng 8 lần thì thể tích tăng 8³ = 512 lần. Người béo có những tế bào mỡ khổng lồ là vì vậy.',
      note: 'Phép tính đúng. Trong thực tế đường kính tế bào mỡ dao động khoảng 20 – 200 µm, tức thể tích có thể chênh hàng trăm lần giữa tế bào nhỏ và tế bào lớn.',
      ps: [['k', 'Đường kính tăng gấp k lần', 1, 12, .1, 8]],
      draw: p => ({ svg: plotSVG({ x0: 1, x1: 12, y0: 0, y1: 1800, xl: 'đường kính tăng (lần)', yl: 'thể tích tăng (lần)', curves: [{ f: k => k ** 3 }, { f: k => k, dash: 1 }], hl: [{ y: 500, t: '500' }, { y: 1000, t: '1.000' }], pts: [[p.k, p.k ** 3, fnum(p.k ** 3, 0) + ' lần']] }),
        read: `Đường kính ×${fnum(p.k, 1)} → thể tích <b>×${fnum(p.k ** 3, 0)}</b>. Muốn gấp 1.000 lần chỉ cần đường kính ×10; gấp đôi thể tích chỉ cần đường kính ×∛2 ≈ 1,26.` }) },
    { id: 'tru', g: 'Cơ thể', n: 'Cân voi kiểu Tào Xung cho từng phần cơ thể', f: 'V = 0,7854 · d² · h  (= π/4 · d² · h)', src: ['0033-TO01'],
      use: 'Muốn biết chân, tay mình nặng bao nhiêu thì nhúng vào thùng nước hình trụ, đo mực nước dâng h và đường kính thùng d rồi tính thể tích nước tràn. Bác sĩ dùng để nói cột sống thắt lưng phải gánh phần lớn trọng lượng phía trên, chưa kể ứng suất khi cúi, vặn.',
      note: 'Công thức cho thể tích; nhân với khối lượng riêng của mô (khoảng 1,05 kg/lít) mới ra khối lượng. Theo bảng nhân trắc, hai chân chiếm khoảng 32% trọng lượng, nên phần trên cột sống thắt lưng chịu khoảng 60 – 65%.',
      ps: [['d', 'Đường kính thùng d (cm)', 10, 50, 1, 30], ['h', 'Mực nước dâng h (cm)', .5, 20, .5, 8]],
      draw: p => { const v = .7854 * p.d ** 2 * p.h / 1000; return { svg: plotSVG({ x0: 0, x1: 20, y0: 0, y1: 40, xl: 'mực nước dâng h (cm)', yl: 'thể tích (lít)', curves: [{ f: h => .7854 * p.d ** 2 * h / 1000 }], pts: [[p.h, v, fnum(v, 1) + ' lít']] }), read: `V = 0,7854 × ${p.d}² × ${fnum(p.h, 1)} = ${fnum(v * 1000, 0)} cm³ ≈ <b>${fnum(v, 2)} lít</b>, tức phần cơ thể nhúng vào nặng khoảng <b>${fnum(v * 1.05, 1)} kg</b>.` }; } },
    { id: 'thai', g: 'Cơ thể', n: 'Ước tính cân nặng thai nhi từ siêu âm', f: 'log<sub>10</sub>(cân nặng) = 1,326 − 0,00326·AC·FL + 0,0107·HC + 0,0438·AC + 0,158·FL', src: ['0099-TO01'],
      use: 'Thời máy siêu âm chưa có phần mềm sản khoa, bác sĩ tự tính chu vi elip của vòng đầu, đo xương đùi, vòng bụng rồi dùng phương trình hồi quy để ước tính cân nặng thai. Nhờ vậy bác sĩ thấy thai đang nhẹ cân (2,5 – 2,6 kg) trong khi nơi khác dự đoán trên 3,5 kg. Toán học giúp nhìn ra điều mắt thường bỏ sót.',
      note: 'Đây là công thức Hadlock (1985) dùng vòng đầu HC, vòng bụng AC, chiều dài xương đùi FL (cm); bác sĩ không nêu công thức cụ thể nào. Sai số siêu âm thường ±10 – 15%. Chỉ để hiểu cách tính, không dùng để tự đánh giá thai. Nhẹ cân khi sinh là dưới 2.500 g.',
      ps: [['bpd', 'Đường kính lưỡng đỉnh BPD (cm)', 6, 10.5, .1, 9.2], ['ofd', 'Đường kính trán chẩm OFD (cm)', 8, 12.5, .1, 11.4], ['ac', 'Vòng bụng AC (cm)', 20, 40, .5, 33], ['fl', 'Xương đùi FL (cm)', 4, 8, .1, 7.2]],
      draw: p => { const a = p.ofd / 2, b = p.bpd / 2, hc = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))), w = ac => 10 ** (1.326 - .00326 * ac * p.fl + .0107 * hc + .0438 * ac + .158 * p.fl), v = w(p.ac);
        return { svg: plotSVG({ x0: 20, x1: 40, y0: 0, y1: 5000, xl: 'vòng bụng AC (cm)', yl: 'cân nặng ước tính (g)', curves: [{ f: w }], hl: [{ y: 2500, t: '2.500 g' }, { y: 3500, t: '3.500 g' }], pts: [[p.ac, v, fnum(v, 0) + ' g']] }),
          read: `Vòng đầu tính theo chu vi elip (Ramanujan): HC ≈ ${fnum(hc, 1)} cm. Cân nặng ước tính ≈ <b>${fnum(v, 0)} g</b> (khoảng ${fnum(v * .87, 0)} – ${fnum(v * 1.13, 0)} g nếu sai số ±13%).` }; } },

    /* ---------- Đọc con số ---------- */
    { id: 'tuoi', g: 'Đọc con số', n: 'So số ca ung thư giữa các nước: phải tính theo tuổi', f: 'Tỉ lệ thô = (1 − a)·r<sub>trẻ</sub> + a·r<sub>già</sub>,  a = tỉ lệ người cao tuổi', src: ['0003-TO02', '0003-TO01'],
      use: 'Mỹ, Nhật có số ca ung thư mới nhiều hơn Việt Nam nhiều lần, nhưng không có nghĩa sống ở Việt Nam an toàn hơn. Bác sĩ chỉ ra: hai nước đó có nhiều người già hơn hẳn, mà ung thư tăng mạnh theo tuổi. Đừng chỉ nhìn con số tuyệt đối, phải so cùng cơ cấu tuổi.',
      note: 'Đồ thị giả định hai nước có nguy cơ theo tuổi như nhau (100 ca/100.000 người dưới 65 tuổi, 1.500 ca/100.000 người từ 65 tuổi) để tách riêng ảnh hưởng của cơ cấu dân số. Đây là lý do thống kê dùng “tỉ lệ chuẩn hoá theo tuổi”.',
      ps: [['a', 'Nước A: % dân từ 65 tuổi', 3, 35, 1, 8], ['b', 'Nước B: % dân từ 65 tuổi', 3, 35, 1, 29]],
      draw: p => { const r = a => (1 - a / 100) * 100 + a / 100 * 1500; return { svg: plotSVG({ x0: 0, x1: 35, y0: 0, y1: 650, xl: '% dân số từ 65 tuổi', yl: 'ca mới / 100.000 dân (tỉ lệ thô)', curves: [{ f: r }], pts: [[p.a, r(p.a), 'A'], [p.b, r(p.b), 'B']] }),
          read: `Nguy cơ ở từng lứa tuổi giống hệt nhau, nhưng tỉ lệ thô của B (${fnum(r(p.b), 0)}) gấp <b>${fnum(r(p.b) / r(p.a), 1)} lần</b> A (${fnum(r(p.a), 0)}), chỉ vì B có nhiều người già hơn. Chuẩn hoá theo tuổi thì hai nước bằng nhau.` }; } },

    /* ---------- Cân bằng nội môi ---------- */
    { id: 'agnesi', g: 'Cân bằng nội môi', n: 'Đường cong Agnesi – “quả chuông” của sự cân bằng', f: 'y = a³ / (a² + x²),  đường tròn x² + (y − a/2)² = a²/4', src: ['0114-TO01'],
      use: 'Nhân ngày sinh nhà toán học Maria Agnesi (16/5), bác sĩ dựng đường cong từ một đường tròn đường kính a tiếp xúc trục hoành: đồ thị đối xứng như quả chuông, tiệm cận y = 0, giống hàm phân phối chuẩn dùng nhiều trong y học. Bác sĩ ví nó với hằng số nội môi: đối xứng, ổn định, hài hoà.',
      note: 'Công thức đúng. Agnesi (1718 – 1799) là phụ nữ đầu tiên viết một giáo trình giải tích lớn và được bổ nhiệm giáo sư toán đại học. Đường đứt là đường cong chuẩn (Gauss) cùng đỉnh để so: đuôi Agnesi “dày” hơn nhiều.',
      ps: [['a', 'Đường kính a', .5, 2, .1, 1]],
      draw: p => ({ svg: plotSVG({ x0: -5, x1: 5, y0: 0, y1: 2.2, xl: 'x', yl: 'y', curves: [{ f: x => p.a ** 3 / (p.a ** 2 + x * x) }, { f: x => p.a * Math.exp(-x * x / (2 * p.a * p.a)), dash: 1 }, { p: u => [p.a / 2 * Math.cos(u), p.a / 2 + p.a / 2 * Math.sin(u)], t0: 0, t1: 2 * Math.PI, n: 120 }], hl: [{ y: p.a, t: 'đỉnh a' }] }),
        read: `Tại x = ±a = ±${fnum(p.a, 1)} đường cong cao đúng nửa đỉnh (${fnum(p.a / 2, 2)}). Ở x = 4a, Agnesi còn ${fnum(100 / 17, 1)}% đỉnh, đường chuẩn chỉ còn ${fnum(100 * Math.exp(-8), 2)}%.` }) },

    /* ---------- Thần kinh, cảm nhận ---------- */
    { id: 'khuu', g: 'Thần kinh, cảm nhận', n: '350 thụ thể khứu giác: con người ngửi được bao nhiêu mùi', f: '2<sup>n</sup> = 10<sup>n·log 2</sup>,  C(n, k) = n! / (k!(n − k)!)', src: ['0134-TO01'],
      use: 'Con người có khoảng 350 loại thụ thể khứu giác. Nếu mỗi thụ thể chỉ “bật – tắt” thì số tổ hợp là 2³⁵⁰ ≈ 10¹⁰⁵, lớn hơn cả số nguyên tử trong vũ trụ quan sát được (khoảng 10⁸⁰). Mỗi mùi là một “mã vạch” riêng nên không mùi nào giống mùi nào.',
      note: 'Số đúng: 2³⁵⁰ ≈ 2,29 × 10¹⁰⁵. C(350, 3) ≈ 7,08 triệu, C(350, 5) ≈ 42,5 tỷ. Thực nghiệm ước tính người phân biệt được ít nhất hàng nghìn tỷ mùi, nhỏ hơn con số lý thuyết vì não không dùng hết mọi tổ hợp.',
      ps: [['n', 'Số loại thụ thể n', 10, 400, 10, 350], ['k', 'Số thụ thể kết hợp cho một mùi k', 1, 10, 1, 3]],
      draw: p => { const pts = Array.from({ length: 10 }, (_, i) => [i + 1, lgC(p.n, i + 1)]); return { svg: plotSVG({ x0: 1, x1: 10, y0: 0, y1: 22, xl: 'số thụ thể kết hợp k', yl: 'log₁₀ số tổ hợp', curves: [{ f: k => lgC(p.n, Math.round(k)), n: 360 }], hl: [{ y: Math.min(22, p.n * Math.LOG10E * Math.LN2), t: '2ⁿ' }], pts: [[p.k, lgC(p.n, p.k), '']] }),
          read: `Bật – tắt: 2<sup>${p.n}</sup> ≈ <b>${sci(p.n * Math.log10(2))}</b>. Chọn đúng ${p.k} thụ thể: C(${p.n}, ${p.k}) ≈ <b>${sci(lgC(p.n, p.k))}</b> mùi.` }; } },
    { id: 'xoay', g: 'Thần kinh, cảm nhận', n: 'Sóng não nhanh “tốn” gấp bội: tỉ lệ bình phương tần số', f: 'P = K<sub>e</sub>·B<sub>max</sub>²·f²·t²·V  ⇒  P<sub>2</sub> / P<sub>1</sub> = (f<sub>2</sub> / f<sub>1</sub>)²', src: ['0121-TO01'],
      use: 'Bác sĩ mượn phương trình dòng điện xoáy: công suất tỉ lệ với bình phương tần số. Thiền sâu (sóng delta khoảng 1 Hz) so với căng thẳng cao (beta 30 Hz) thì 30² : 1² = 900 lần. Ý bác sĩ: để não căng thẳng liên tục là “đốt cháy” não, thiền và thở chậm giúp não nghỉ và mát lại.',
      note: 'Công thức gốc mô tả tổn hao dòng xoáy trong lõi thép của máy biến áp; ở đây bác sĩ dùng làm hình ảnh so sánh, không phải số đo năng lượng não. Đo thực tế, mức tiêu thụ năng lượng của não giữa nghỉ và tập trung chỉ chênh vài đến vài chục phần trăm.',
      ps: [['a', 'Trạng thái 1: tần số (Hz)', .5, 8, .5, 1], ['b', 'Trạng thái 2: tần số (Hz)', 4, 40, 1, 30]],
      draw: p => ({ svg: plotSVG({ x0: 0, x1: 40, y0: 0, y1: 1700, xl: 'tần số sóng não (Hz)', yl: 'P tương đối (so với 1 Hz)', curves: [{ f: f => f * f }], pts: [[p.a, p.a ** 2, 'delta/theta'], [p.b, p.b ** 2, 'beta']] }), read: `Theo hình ảnh f²: ${p.b} Hz so với ${fnum(p.a, 1)} Hz là <b>${fnum((p.b / p.a) ** 2, 0)} lần</b>.` }) },

    /* ---------- Vi sinh ---------- */
    { id: 'virus', g: 'Vi sinh', n: 'Vì sao virus chọn khối 20 mặt', f: 'Chỉ số đẳng chu Q = 36π·V² / S³ (hình cầu Q = 1)', src: ['0129-TO03', '0129-TO02'],
      use: 'Trong năm khối đa diện đều, virus (như adenovirus) chọn vỏ khối 20 mặt vì đó là lời giải tối ưu: chứa được nhiều vật liệu di truyền nhất trong khi tốn ít “gạch” làm vỏ nhất, lại kín hoàn toàn và lắp từ các mảnh giống nhau.',
      note: 'Cách so đúng là cùng diện tích vỏ: khi đó khối 20 mặt chứa nhiều nhất (Q ≈ 0,83). Nếu so cùng độ dài cạnh thì khối 12 mặt có V/S lớn nhất – chỗ dễ nhầm. Kéo thanh để đổi lượng vỏ và xem thể tích từng khối.',
      ps: [['s', 'Diện tích vỏ S (đơn vị²)', 10, 100, 5, 60]],
      draw: p => { const Q = [['Tứ diện (4)', .3023], ['Lập phương (6)', .5236], ['Bát diện (8)', .6046], ['12 mặt', .7547], ['20 mặt', .8288], ['Hình cầu', 1]]; const V = q => Math.sqrt(q * p.s ** 3 / (36 * Math.PI)), vm = V(1);
        return { svg: bars(Q.map(([t, q], i) => ({ t, v: V(q), c: i === 4 ? 'var(--g)' : i === 5 ? 'var(--mute)' : 'var(--o)', lab: fnum(V(q), 1) + ' (' + fnum(q * 100, 0) + '%)' })), vm), read: `Cùng ${p.s} đơn vị² vỏ, khối 20 mặt chứa <b>${fnum(V(.8288), 1)}</b>, gấp ${fnum(V(.8288) / V(.3023), 1)} lần tứ diện và bằng ${fnum(Math.sqrt(.8288) * 100, 0)}% hình cầu – gần tối ưu mà vẫn lắp được từ các tam giác giống hệt nhau.` }; } },

    /* ---------- Toán vui ---------- */
    { id: 'dua', g: 'Toán vui', n: 'Xe dưa hấu qua sa mạc: 99% nước còn 98%', f: 'M<sub>sau</sub> = M<sub>trước</sub> · (1 − p<sub>trước</sub>) / (1 − p<sub>sau</sub>)', src: ['0081-TO01'],
      use: '100 kg dưa hấu 99% nước, qua sa mạc còn 98% nước thì còn bao nhiêu? Trực giác bảo 99 kg, đáp án là 50 kg, vì phần “khô” 1 kg không đổi, giờ phải chiếm 2%. Bác sĩ dùng bài toán dễ này để nói trực giác rất hay đánh lừa, phải tính lại cho chắc, nhất là khi đọc con số sức khoẻ.',
      note: 'Bài toán “phần không đổi”. Cùng kiểu suy luận dùng khi tính cân nặng mất do mất nước, hay nồng độ một chất khi thể tích thay đổi.',
      ps: [['p0', 'Tỉ lệ nước lúc mua (%)', 90, 99.5, .5, 99], ['p1', 'Tỉ lệ nước khi tới nơi (%)', 80, 99.5, .5, 98]],
      draw: p => { const m = q => q >= 100 ? null : 100 * (100 - p.p0) / (100 - q), v = p.p1 > p.p0 ? null : m(p.p1); return { svg: plotSVG({ x0: 80, x1: 99.5, y0: 0, y1: 110, xl: '% nước khi tới nơi', yl: 'khối lượng còn lại (kg)', curves: [{ f: q => q > p.p0 ? null : m(q) }], pts: v != null ? [[p.p1, v, fnum(v, 1) + ' kg']] : [] }), read: v == null ? 'Tỉ lệ nước không thể tăng khi dưa chỉ mất nước.' : `Phần khô ${fnum(100 - p.p0, 1)} kg giữ nguyên, giờ chiếm ${fnum(100 - p.p1, 1)}% → còn <b>${fnum(v, 1)} kg</b> dưa.` }; } }
  ];
});
