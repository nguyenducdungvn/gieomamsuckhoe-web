/* =====================================================================
   NHÀ CHUNG – bộ phận dùng chung cho Gieo Mầm Sức Khỏe, HLV, Bếp Cô Kỹ,
   Xưởng của Dũng. Bản 1.1 (01/12/2026): thêm thời tiết, chế độ bản dự phòng.
   ---------------------------------------------------------------------
   Gắn vào trang:  <link rel="stylesheet" href="/nha-chung/nha-chung.css">
                   <script src="/nha-chung/nha-chung.js" defer></script>
   Cài đặt riêng từng trang: window.NHA_CONFIG = { ... } (xem cuối tệp).
   Chỗ đặt khối trong HTML:
     <nav data-nha="chuoi"></nav>  dải ba nhà Hiểu → Làm → Chơi (đánh dấu nhà đang xem)
     <div data-nha="ngay"></div>   ngày dương, âm lịch, nghỉ lễ gần nhất, thời tiết nơi người xem
                                    (thêm data-khong-thoi-tiet để ẩn phần thời tiết)
     <div data-nha="thoi-tiet"></div>, <div data-nha="le"></div>  dùng riêng thời tiết / nghỉ lễ
                                    (cho trang đã có tờ lịch riêng, như Bếp Cô Kỹ)
     <div data-nha="dem"></div>    bộ đếm Hôm nay · Cộng dồn · Đang xem
     <div data-nha="tim" data-slug="ten-bai" data-title="Tên bài"></div>
                                    nút thả tim + chia sẻ cho một bài
     <div data-nha="cafe"></div>   mời cà phê: VietQR theo mức + PayPal
     [data-mo="id-phong"]           bấm vào thì phòng có id đó "toả ra"
   Nút "lên đầu trang" tự thêm, không cần đặt.
   ===================================================================== */
(function () {
  'use strict';
  var C = window.NHA_CONFIG || {};
  /* TẠM ẨN MỜI CÀ PHÊ (11/12/2026, theo lời anh Dũng). BẬT LẠI: đổi true thành false ở dòng AN_CAFE dưới
     (hoặc đặt NHA_CONFIG.anCafe = false cho riêng một trang). Khi ẩn: khối [data-nha="cafe"], phòng #cafe,
     đồ vật [data-mo="cafe"] và liên kết tới #cafe đều không hiện (xem .an-cafe trong nha-chung.css). */
  var AN_CAFE = C.anCafe !== undefined ? !!C.anCafe : true;
  if (AN_CAFE) document.documentElement.classList.add('an-cafe');
  /* Bản dự phòng: nguyenducdungvn.github.io/<nhà>/ – không đếm thêm, liên kết giữa các nhà đi trong bản dự phòng */
  var DU_PHONG = /(^|\.)nguyenducdungvn\.github\.io$/.test(location.hostname);
  var GOC = { gieomam: 'https://gieomamsuckhoe.com', bepcoky: 'https://bepcoky.com', hlv: 'https://hlvsuckhoe.com' };
  if (DU_PHONG) { GOC = { gieomam: '/gieomam/', bepcoky: '/bepcoky/', hlv: '/hlv/' }; }
  function lk(k) { return (C.lienKet && C.lienKet[k]) || GOC[k]; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Âm lịch (thuật toán Hồ Ngọc Đức, múi giờ +7) ---------- */
  var INT = Math.floor, PI = Math.PI, TZ = 7;
  function jdFromDate(d, m, y) { var a = INT((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3; var jd = d + INT((153 * mm + 2) / 5) + 365 * yy + INT(yy / 4) - INT(yy / 100) + INT(yy / 400) - 32045; if (jd < 2299161) jd = d + INT((153 * mm + 2) / 5) + 365 * yy + INT(yy / 4) - 32083; return jd; }
  function jdToDate(jd) { var a, b, c; if (jd > 2299160) { a = jd + 32044; b = INT((4 * a + 3) / 146097); c = a - INT(b * 146097 / 4); } else { b = 0; c = jd + 32082; } var d = INT((4 * c + 3) / 1461), e = c - INT(1461 * d / 4), m = INT((5 * e + 2) / 153); return [e - INT((153 * m + 2) / 5) + 1, m + 3 - 12 * INT(m / 10), b * 100 + d - 4800 + INT(m / 10)]; }
  function newMoon(k) { var T = k / 1236.85, T2 = T * T, T3 = T2 * T, dr = PI / 180, s = Math.sin; var Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3 + 0.00033 * s((166.56 + 132.87 * T - 0.009173 * T2) * dr); var M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3, Mp = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3, F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3; var C1 = (0.1734 - 0.000393 * T) * s(M * dr) + 0.0021 * s(2 * dr * M) - 0.4068 * s(Mp * dr) + 0.0161 * s(dr * 2 * Mp) - 0.0004 * s(dr * 3 * Mp) + 0.0104 * s(dr * 2 * F) - 0.0051 * s(dr * (M + Mp)) - 0.0074 * s(dr * (M - Mp)) + 0.0004 * s(dr * (2 * F + M)) - 0.0004 * s(dr * (2 * F - M)) - 0.0006 * s(dr * (2 * F + Mp)) + 0.0010 * s(dr * (2 * F - Mp)) + 0.0005 * s(dr * (2 * Mp + M)); var dt = T < -11 ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3 : -0.000278 + 0.000265 * T + 0.000262 * T2; return Jd1 + C1 - dt; }
  function nmDay(k) { return INT(newMoon(k) + 0.5 + TZ / 24); }
  function sunLong(jdn) { var T = (jdn - 2451545.0) / 36525, T2 = T * T, dr = PI / 180; var M = 357.52910 + 35999.05030 * T - 0.0001559 * T2 - 0.00000048 * T * T2; var L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2; var DL = (1.914600 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M) + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.000290 * Math.sin(dr * 3 * M); var L = (L0 + DL) * dr; return L - PI * 2 * INT(L / (PI * 2)); }
  function sunSeg(d) { return INT(sunLong(d - 0.5 - TZ / 24) / PI * 6); }
  function month11(y) { var k = INT((jdFromDate(31, 12, y) - 2415021) / 29.530588853), nm = nmDay(k); return sunSeg(nm) >= 9 ? nmDay(k - 1) : nm; }
  function leapOffset(a11) { var k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5), last, i = 1, arc = sunSeg(nmDay(k + i)); do { last = arc; i++; arc = sunSeg(nmDay(k + i)); } while (arc !== last && i < 14); return i - 1; }
  function toLunar(d, m, y) {
    var dn = jdFromDate(d, m, y), k = INT((dn - 2415021.076998695) / 29.530588853), ms = nmDay(k + 1); if (ms > dn) ms = nmDay(k);
    var a11 = month11(y), b11 = a11, ly; if (a11 >= ms) { ly = y; a11 = month11(y - 1); } else { ly = y + 1; b11 = month11(y + 1); }
    var ld = dn - ms + 1, diff = INT((ms - a11) / 29), leap = 0, lm = diff + 11;
    if (b11 - a11 > 365) { var lo = leapOffset(a11); if (diff >= lo) { lm = diff + 10; if (diff === lo) leap = 1; } }
    if (lm > 12) lm -= 12; if (lm >= 11 && diff < 4) ly -= 1;
    return { d: ld, m: lm, y: ly, leap: leap, jd: dn };
  }
  function toSolar(ld, lm, ly) {
    var a11, b11; if (lm < 11) { a11 = month11(ly - 1); b11 = month11(ly); } else { a11 = month11(ly); b11 = month11(ly + 1); }
    var k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853), off = lm - 11; if (off < 0) off += 12;
    if (b11 - a11 > 365) { var lo = leapOffset(a11); if (off >= lo) off += 1; }
    return jdToDate(nmDay(k + off) + ld - 1);
  }
  var CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
  var CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  var THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  function vnNow() { var n = new Date(Date.now() + 7 * 3600000); return { d: n.getUTCDate(), m: n.getUTCMonth() + 1, y: n.getUTCFullYear(), w: n.getUTCDay() }; }

  /* Ngày nghỉ lễ hưởng nguyên lương (Bộ luật Lao động; 24/11 Ngày Văn hóa Việt Nam từ 2026).
     DOT: kỳ nghỉ thực tế theo thông báo Bộ Nội vụ (cán bộ, công chức) – thêm khi có thông báo mới. */
  var DOT = (C.dotNghi || []).concat([
    { ten: 'Tết Dương lịch', tu: '2027-01-01', den: '2027-01-03' },
    { ten: 'Tết Nguyên đán Đinh Mùi', tu: '2027-02-04', den: '2027-02-10' },
    { ten: 'Quốc khánh', tu: '2027-09-02', den: '2027-09-05' }
  ]);
  function holidays(y) {
    var t = toSolar(1, 1, y), g = toSolar(10, 3, y);
    return [
      { ten: 'Tết Dương lịch', d: [1, 1, y] }, { ten: 'Tết Nguyên đán', d: t, am: 'mùng 1 Tết' },
      { ten: 'Giỗ Tổ Hùng Vương', d: g, am: '10/3 âm lịch' }, { ten: 'Ngày Giải phóng miền Nam', d: [30, 4, y] },
      { ten: 'Quốc tế Lao động', d: [1, 5, y] }, { ten: 'Quốc khánh', d: [2, 9, y] }, { ten: 'Ngày Văn hóa Việt Nam', d: [24, 11, y] }
    ];
  }
  function iso(a) { return a[2] + '-' + ('0' + a[1]).slice(-2) + '-' + ('0' + a[0]).slice(-2); }
  function nextHoliday(n) {
    var today = jdFromDate(n.d, n.m, n.y), best = null;
    [n.y, n.y + 1].forEach(function (y) { holidays(y).forEach(function (h) { var j = jdFromDate(h.d[0], h.d[1], h.d[2]); if (j >= today && (!best || j < best.j)) best = { ten: h.ten, j: j, d: h.d, am: h.am }; }); });
    if (best) { var k = iso(best.d); DOT.forEach(function (x) { if (k >= x.tu && k <= x.den) best.dot = x; }); best.con = best.j - today; }
    return best;
  }

  /* ---------- Thời tiết (Open-Meteo, không cần khoá) ----------
     Mặc định Hà Nội; người xem bấm "Nơi tôi đang ở" (hỏi quyền vị trí) hoặc "Đổi nơi" (tìm tên).
     Vị trí chỉ lưu trên máy người xem, gửi thẳng tới Open-Meteo để lấy dự báo. */
  var WMO = { 0: ['Trời quang', 'nang'], 1: ['Ít mây', 'nang'], 2: ['Có mây', 'may'], 3: ['Nhiều mây', 'may'], 45: ['Sương mù', 'mu'], 48: ['Sương mù', 'mu'], 51: ['Mưa phùn nhẹ', 'mua'], 53: ['Mưa phùn', 'mua'], 55: ['Mưa phùn dày', 'mua'], 56: ['Mưa phùn lạnh', 'mua'], 57: ['Mưa phùn lạnh', 'mua'], 61: ['Mưa nhỏ', 'mua'], 63: ['Mưa vừa', 'mua'], 65: ['Mưa to', 'mua'], 66: ['Mưa lạnh', 'mua'], 67: ['Mưa lạnh to', 'mua'], 71: ['Tuyết nhẹ', 'mu'], 73: ['Tuyết', 'mu'], 75: ['Tuyết dày', 'mu'], 77: ['Mưa tuyết', 'mu'], 80: ['Mưa rào nhẹ', 'mua'], 81: ['Mưa rào', 'mua'], 82: ['Mưa rào to', 'mua'], 85: ['Mưa tuyết', 'mu'], 86: ['Mưa tuyết', 'mu'], 95: ['Dông', 'dong'], 96: ['Dông kèm mưa đá', 'dong'], 99: ['Dông kèm mưa đá', 'dong'] };
  var ICON = {
    nang: '<circle cx="12" cy="12" r="5" fill="#F2A93B"/><g stroke="#F2A93B" stroke-width="2" stroke-linecap="round"><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/></g>',
    may: '<circle cx="9" cy="9" r="4" fill="#F2A93B"/><path d="M7 19h10a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 7 19z" fill="#cfd8e3" stroke="#8a97a8"/>',
    mu: '<g stroke="#8a97a8" stroke-width="2" stroke-linecap="round"><path d="M3 9h18M5 13h14M3 17h18"/></g>',
    mua: '<path d="M6 14h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 6 14z" fill="#cfd8e3" stroke="#8a97a8"/><g stroke="#3b82c4" stroke-width="2" stroke-linecap="round"><path d="M8 17l-1 3M12 17l-1 3M16 17l-1 3"/></g>',
    dong: '<path d="M6 13h11a4 4 0 0 0 0-8 5.5 5.5 0 0 0-10.5 1.5A3.3 3.3 0 0 0 6 13z" fill="#aab4c3" stroke="#6b778a"/><path d="M12 14l-3 5h3l-1 4 4-6h-3l1-3z" fill="#F2A93B"/>'
  };
  var NOI_MD = { ten: 'Hà Nội', lat: 21.0285, lon: 105.8542 };
  function noiDaChon() { try { return JSON.parse(ls.get('nha_noi')) || NOI_MD; } catch (e) { return NOI_MD; } }
  function layThoiTiet(noi, xong, loi) {
    var k = 'nha_tt_' + noi.lat.toFixed(2) + '_' + noi.lon.toFixed(2), c = null;
    try { c = JSON.parse(ls.get(k)); } catch (e) {}
    if (c && Date.now() - c.t < 30 * 60000) return xong(c.d);
    fetch('https://api.open-meteo.com/v1/forecast?latitude=' + noi.lat + '&longitude=' + noi.lon + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max&timezone=auto&forecast_days=1')
      .then(function (r) { if (!r.ok) throw r; return r.json(); })
      .then(function (d) { ls.set(k, JSON.stringify({ t: Date.now(), d: d })); xong(d); }).catch(loi);
  }
  function loiKhuyen(t, mua, uv) {
    if (t >= 35) return 'Nắng nóng: uống nước rải rác, tránh ra nắng 11–15 giờ.';
    if (uv >= 8) return 'Tia UV rất cao: đội mũ, che chắn khi ra ngoài.';
    if (t <= 12) return 'Trời rét: giữ ấm cổ, ngực, bàn chân; khởi động kỹ trước khi vận động.';
    if (mua >= 60) return 'Dễ có mưa: mang áo mưa, đi chậm đường trơn.';
    return '';
  }
  function veThoiTiet(box) {
    var noi = noiDaChon();
    box.innerHTML = '<div class="nha-tt-l" title="Thời tiết">Đang tải thời tiết…</div>' +
      '<form class="nha-tt-tim" hidden><input type="search" placeholder="Tên tỉnh, thành phố…" aria-label="Tìm nơi xem thời tiết"><button type="submit">Tìm</button><button type="button" data-tt="gps">Nơi tôi đang ở</button><div class="nha-tt-kq" role="list"></div></form>';
    var l = $('.nha-tt-l', box), form = $('form', box), kq = $('.nha-tt-kq', box);
    function hien(d) {
      var c = d.current || {}, dy = d.daily || {}, w = WMO[c.weather_code] || ['—', 'may'];
      var mx = dy.temperature_2m_max && dy.temperature_2m_max[0], mn = dy.temperature_2m_min && dy.temperature_2m_min[0], mua = dy.precipitation_probability_max && dy.precipitation_probability_max[0], uv = dy.uv_index_max && dy.uv_index_max[0];
      var tip = loiKhuyen(c.temperature_2m, mua || 0, uv || 0);
      l.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICON[w[1]] + '</svg><b class="nha-do">' + Math.round(c.temperature_2m) + '°</b><span class="nha-tt-chu">' + w[0] + (mua >= 40 ? ', mưa ' + mua + '%' : '') + ' · ' + esc(noi.ten) + '</span><button type="button" class="nha-tt-doi" data-tt="doi" aria-expanded="false" aria-label="Đổi nơi xem thời tiết">đổi</button>' + (tip ? '<em>' + esc(tip) + '</em>' : '');
      l.title = 'Cảm giác ' + Math.round(c.apparent_temperature) + '°, ' + (mn != null ? Math.round(mn) + '–' + Math.round(mx) + '°, ' : '') + 'độ ẩm ' + c.relative_humidity_2m + '%';
    }
    function tai() { noi = noiDaChon(); l.textContent = 'Đang tải thời tiết…'; layThoiTiet(noi, hien, function () { l.innerHTML = '<span class="nha-tt-chu">Chưa lấy được thời tiết</span><button type="button" class="nha-tt-doi" data-tt="doi">đổi nơi</button>'; }); }
    function chon(n) { ls.set('nha_noi', JSON.stringify(n)); form.hidden = true; tai(); }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-tt]'); if (b && b.dataset.tt === 'doi') { form.hidden = !form.hidden; b.setAttribute('aria-expanded', !form.hidden); if (!form.hidden) $('input', form).focus(); }
      if (b && b.dataset.tt === 'gps') {
        if (!navigator.geolocation) { l.textContent = 'Trình duyệt không cho lấy vị trí, hãy dùng Đổi nơi.'; return; }
        l.textContent = 'Đang hỏi vị trí…';
        navigator.geolocation.getCurrentPosition(function (p) {
          var n = { ten: 'Nơi bạn đang ở', lat: +p.coords.latitude.toFixed(3), lon: +p.coords.longitude.toFixed(3) };
          fetch('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + n.lat + '&longitude=' + n.lon + '&localityLanguage=vi').then(function (r) { return r.json(); })
            .then(function (g) { n.ten = g.city || g.locality || g.principalSubdivision || n.ten; chon(n); }).catch(function () { chon(n); });
        }, function () { l.textContent = 'Không lấy được vị trí. Bấm Đổi nơi để chọn tên.'; }, { timeout: 10000, maximumAge: 3600000 });
      }
      var o = e.target.closest('[data-lat]'); if (o) chon({ ten: o.dataset.ten, lat: +o.dataset.lat, lon: +o.dataset.lon });
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault(); var q = $('input', form).value.trim(); if (!q) return; kq.textContent = 'Đang tìm…';
      fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=vi&format=json&name=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (d) {
        var r = d.results || []; kq.innerHTML = r.length ? r.map(function (x) { var ten = x.name + (x.admin1 && x.admin1 !== x.name ? ', ' + x.admin1 : '') + (x.country_code !== 'VN' ? ', ' + x.country : ''); return '<button type="button" role="listitem" data-ten="' + esc(x.name) + '" data-lat="' + x.latitude + '" data-lon="' + x.longitude + '">' + esc(ten) + '</button>'; }).join('') : 'Không thấy nơi này, thử tên khác (không dấu cũng được).';
      }).catch(function () { kq.textContent = 'Chưa tìm được (cần mạng).'; });
    });
    tai();
  }

  function veNgay(el) {
    var n = vnNow(), L = toLunar(n.d, n.m, n.y), h = nextHoliday(n);
    var canChiNgay = CAN[(L.jd + 9) % 10] + ' ' + CHI[(L.jd + 1) % 12];
    var amTxt = (L.d === 1 ? 'Mùng 1' : L.d === 15 ? 'Rằm' : 'Ngày ' + L.d) + ' tháng ' + L.m + (L.leap ? ' (nhuận)' : '') + ' năm ' + CAN[(L.y + 6) % 10] + ' ' + CHI[(L.y + 8) % 12];
    var hTxt = '';
    if (h) {
      var dd = ('0' + h.d[0]).slice(-2) + '/' + ('0' + h.d[1]).slice(-2);
      hTxt = '<div class="nha-le"><span class="nha-nhan">Nghỉ lễ gần nhất</span><b>' + esc(h.ten) + '</b> · ' + dd + (h.am ? ' (' + esc(h.am) + ')' : '') +
        '<span class="nha-con">' + (h.con === 0 ? 'Hôm nay' : 'còn ' + h.con + ' ngày') + '</span>' +
        (h.dot ? '<small>Công chức nghỉ ' + h.dot.tu.slice(8) + '/' + h.dot.tu.slice(5, 7) + ' – ' + h.dot.den.slice(8) + '/' + h.dot.den.slice(5, 7) + '</small>' : '') + '</div>';
    }
    el.classList.add('nha-ngay');
    el.innerHTML = '<div class="nha-to"><span class="nha-thu">' + THU[n.w] + '</span><span class="nha-so">' + n.d + '</span><span class="nha-thang">tháng ' + n.m + ', ' + n.y + '</span></div>' +
      '<div class="nha-am"><span class="nha-nhan">Âm lịch</span><b>' + amTxt + '</b><small>Ngày ' + canChiNgay + '</small></div>' + hTxt +
      (el.hasAttribute('data-khong-thoi-tiet') ? '' : '<div class="nha-tt"></div>');
    var tt = $('.nha-tt', el); if (tt) veThoiTiet(tt);
  }

  /* ---------- 2. Bộ đếm và tim (Cloudflare Worker sẵn có: /hit /ping /post/*) ---------- */
  var API = (C.counterUrl || '').replace(/\/$/, '');
  function vid() { var v = ls.get('nha_vid') || ls.get('hlv_vid'); if (!v) { v = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); ls.set('nha_vid', v); } return v; }
  function post(p, b) { return fetch(API + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { if (!r.ok) throw r; return r.json(); }); }
  function fmt(n) { return (+n || 0).toLocaleString('vi-VN'); }
  function veDem(el) {
    el.classList.add('nha-dem');
    el.innerHTML = '<span>Hôm nay<b data-k="today">–</b></span><span>Cộng dồn<b data-k="total">–</b></span><span><i class="nha-live"></i>Đang xem<b data-k="online">–</b></span>';
    if (!API) { el.insertAdjacentHTML('beforeend', '<small>Bộ đếm sẽ chạy khi trang lên mạng</small>'); return; }
    var paint = function (d) { ['today', 'total', 'online'].forEach(function (k) { var b = el.querySelector('[data-k="' + k + '"]'); if (b) b.textContent = fmt(d[k]); }); };
    var site = C.site || 'home';
    var dau = DU_PHONG ? fetch(API + '/stats?site=' + encodeURIComponent(site)).then(function (r) { if (!r.ok) throw r; return r.json(); }) : post('/hit', { site: site, vid: vid() });
    dau.then(paint).catch(function () { el.insertAdjacentHTML('beforeend', '<small>Chưa kết nối được bộ đếm</small>'); });
    if (!DU_PHONG) setInterval(function () { if (document.visibilityState === 'visible') post('/ping', { site: site, vid: vid() }).then(paint).catch(function () {}); }, 120000);
  }
  function veTim(el) {
    var slug = el.getAttribute('data-slug') || 'trang-chu', title = el.getAttribute('data-title') || document.title;
    var url = el.getAttribute('data-url') || (location.origin + location.pathname + (el.getAttribute('data-hash') || ''));
    var key = 'nha_tim_' + slug, on = ls.get(key) === '1';
    el.classList.add('nha-tim');
    el.innerHTML = '<button type="button" class="nha-heart" aria-pressed="' + on + '"><span aria-hidden="true">♥</span> <span class="n">Thả tim</span></button>' +
      '<button type="button" class="nha-share" aria-expanded="false">Chia sẻ</button>' +
      '<div class="nha-menu" hidden>' + (navigator.share ? '<button type="button" data-a="native">Zalo, Messenger…</button>' : '') +
      '<a target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + encodeURIComponent(url) + '">Facebook</a>' +
      '<a target="_blank" rel="noopener" href="https://sp.zalo.me/share_inline?url=' + encodeURIComponent(url) + '">Zalo</a>' +
      '<button type="button" data-a="copy">Chép liên kết</button></div><span class="nha-toast" role="status"></span>';
    var hb = $('.nha-heart', el), n = $('.n', el), menu = $('.nha-menu', el), sb = $('.nha-share', el), toast = $('.nha-toast', el);
    var likes = null;
    function show() { n.textContent = likes == null ? (on ? 'Đã thả tim' : 'Thả tim') : fmt(likes); hb.setAttribute('aria-pressed', on); hb.setAttribute('aria-label', (on ? 'Bỏ tim' : 'Thả tim') + (likes == null ? '' : ', ' + likes + ' tim')); }
    function say(t) { toast.textContent = t; setTimeout(function () { toast.textContent = ''; }, 2200); }
    show();
    if (API && !DU_PHONG) post('/post/view', { slug: slug, vid: vid() }).then(function (d) { likes = d.likes; on = !!d.liked; show(); }).catch(function () {});
    hb.addEventListener('click', function () {
      on = !on; ls.set(key, on ? '1' : '0'); if (likes != null) likes += on ? 1 : -1; show(); if (on) { hb.classList.remove('pop'); void hb.offsetWidth; hb.classList.add('pop'); }
      if (API) post('/post/like', { slug: slug, vid: vid(), on: on }).then(function (d) { if (d && d.likes != null) { likes = d.likes; show(); } }).catch(function () {});
    });
    sb.addEventListener('click', function (e) { e.stopPropagation(); var o = menu.hidden; $$('.nha-menu').forEach(function (m) { m.hidden = true; }); menu.hidden = !o; sb.setAttribute('aria-expanded', o); });
    menu.addEventListener('click', function (e) {
      var a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'native') navigator.share({ title: title, url: url }).catch(function () {});
      if (a.dataset.a === 'copy') { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { say('Đã chép liên kết'); }, function () { say(url); }); }
      menu.hidden = true;
    });
  }
  document.addEventListener('click', function (e) { if (!e.target.closest('.nha-tim')) $$('.nha-menu').forEach(function (m) { m.hidden = true; }); });

  /* ---------- 3. Mời cà phê: VietQR theo mức + PayPal ---------- */
  function veCafe(el) {
    var k = C.cafe || {}; var muc = k.muc || [20000, 50000, 100000];
    el.classList.add('nha-cafe');
    el.innerHTML = '<div class="nha-cafe-l"><h3>' + esc(k.tieuDe || 'Mời một ly cà phê') + '</h3><p>' + esc(k.loi || 'Trang miễn phí, không quảng cáo. Thấy hữu ích thì mời một ly nhé.') + '</p>' +
      '<div class="nha-muc" role="group" aria-label="Chọn mức">' + muc.map(function (m, i) { return '<button type="button" aria-pressed="' + (i === 1) + '" data-v="' + m + '">' + fmt(m) + 'đ</button>'; }).join('') + '<button type="button" aria-pressed="false" data-v="0">Tuỳ tâm</button></div>' +
      '<p class="nha-tk"><b>' + esc(k.ten || '') + '</b><br>' + esc(k.nganHang || '') + ' · <b>' + esc(k.soTk || '') + '</b></p>' +
      '<div class="nha-nut"><button type="button" data-copy="' + esc(k.soTk || '') + '">Chép số tài khoản</button>' +
      (k.paypal ? '<a class="nha-pp" target="_blank" rel="noopener" href="https://www.paypal.com/paypalme/' + esc(k.paypalMe || '') + '"' + (k.paypalMe ? '' : ' hidden') + '>PayPal</a><button type="button" data-copy="' + esc(k.paypal) + '">Chép email PayPal</button>' : '') + '</div>' +
      (k.paypal ? '<p class="nha-nho">Ở nước ngoài: PayPal → Gửi tiền → <b>' + esc(k.paypal) + '</b></p>' : '') + '<span class="nha-toast" role="status"></span></div>' +
      '<div class="nha-qr"><img alt="Mã VietQR" width="220" height="220"><span class="nha-qr-du" hidden>Mở ứng dụng ngân hàng, chuyển tới số tài khoản bên cạnh.</span></div>';
    var img = $('img', el), du = $('.nha-qr-du', el), toast = $('.nha-toast', el);
    function qr(v) {
      if (!k.maNH || !k.soTk) { img.hidden = true; du.hidden = false; return; }
      img.hidden = false; du.hidden = true;
      img.src = 'https://img.vietqr.io/image/' + encodeURIComponent(k.maNH + '-' + k.soTk) + '-compact2.png?accountName=' + encodeURIComponent(k.ten || '') + '&addInfo=' + encodeURIComponent(k.noiDung || 'Moi ca phe') + (v > 0 ? '&amount=' + v : '');
    }
    img.addEventListener('error', function () { img.hidden = true; du.hidden = false; });
    $$('.nha-muc button', el).forEach(function (b) { b.addEventListener('click', function () { $$('.nha-muc button', el).forEach(function (x) { x.setAttribute('aria-pressed', x === b); }); qr(+b.dataset.v); }); });
    $$('[data-copy]', el).forEach(function (b) { b.addEventListener('click', function () { var t = b.getAttribute('data-copy'); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { toast.textContent = 'Đã chép: ' + t; }, function () { toast.textContent = t; }); setTimeout(function () { toast.textContent = ''; }, 2500); }); });
    qr(muc[1]);
  }

  /* ---------- 4. Phòng "toả ra" từ chỗ bấm ---------- */
  var mo = null, nguon = null;
  function moPhong(id, from) {
    var p = document.getElementById(id); if (!p || !p.classList.contains('nha-phong')) return false;
    if (mo && mo !== p) dongPhong(true);
    var r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 2, width: 0, height: 0 };
    p.style.setProperty('--x', (r.left + r.width / 2) + 'px'); p.style.setProperty('--y', (r.top + r.height / 2) + 'px');
    nguon = from || null; mo = p; p.hidden = false; document.documentElement.classList.add('nha-dang-mo');
    requestAnimationFrame(function () { p.classList.add('mo'); });
    var x = $('.nha-dong', p); if (!x) { p.insertAdjacentHTML('afterbegin', '<button type="button" class="nha-dong" aria-label="Đóng, về căn phòng">×</button>'); x = $('.nha-dong', p); x.addEventListener('click', function () { dongPhong(); }); }
    setTimeout(function () { x.focus({ preventScroll: true }); }, reduce ? 0 : 60);
    p.scrollTop = 0;
    if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
    return true;
  }
  function dongPhong(nhanh) {
    if (!mo) return; var p = mo; mo = null; p.classList.remove('mo'); document.documentElement.classList.remove('nha-dang-mo');
    setTimeout(function () { p.hidden = true; }, nhanh || reduce ? 0 : 380);
    history.replaceState(null, '', location.pathname + location.search);
    if (nguon && nguon.focus) nguon.focus({ preventScroll: true });
  }
  document.addEventListener('click', function (e) { var t = e.target.closest('[data-mo]'); if (t) { e.preventDefault(); moPhong(t.getAttribute('data-mo'), t); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && mo) dongPhong();
    var t = e.target.closest && e.target.closest('[data-mo]'); if (t && (e.key === 'Enter' || e.key === ' ') && t.tagName !== 'BUTTON' && t.tagName !== 'A') { e.preventDefault(); moPhong(t.getAttribute('data-mo'), t); }
  });
  function theoHash() { var h = location.hash.slice(1); if (h && document.getElementById(h) && document.getElementById(h).classList.contains('nha-phong')) moPhong(h, null); }
  window.addEventListener('hashchange', theoHash);

  /* ---------- 5. Nút lên đầu trang ---------- */
  function nutLen() {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'nha-len'; b.setAttribute('aria-label', 'Lên đầu trang'); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l-7 7h4.5v7h5v-7H19z"/></svg>';
    document.body.appendChild(b);
    var cuon = function () { var top = mo ? mo.scrollTop : window.scrollY; b.classList.toggle('hien', top > 480); };
    window.addEventListener('scroll', cuon, { passive: true }); document.addEventListener('scroll', cuon, { capture: true, passive: true });
    b.addEventListener('click', function () { var o = { top: 0, behavior: reduce ? 'auto' : 'smooth' }; if (mo) mo.scrollTo(o); else window.scrollTo(o); });
  }


  /* ---------- 6. Dải "ba nhà": Hiểu (Gieo Mầm) → Làm (Bếp Cô Kỹ) → Chơi (HLV) ---------- */
  var NHA3 = [
    { k: 'gieomam', ten: 'Gieo Mầm Sức Khỏe', viec: 'Hiểu', url: 'https://gieomamsuckhoe.com', mau: '#0F8A5F' },
    { k: 'bepcoky', ten: 'Bếp Cô Kỹ', viec: 'Làm', url: 'https://bepcoky.com', mau: '#B5462E' },
    { k: 'hlv', ten: 'HLV · Hiểu Luật, Vào Sân', viec: 'Chơi', url: 'https://hlvsuckhoe.com', mau: '#1D4E9E' }
  ];
  function veChuoi(el) {
    el.classList.add('nha-chuoi'); el.setAttribute('aria-label', 'Ba ngôi nhà');
    el.innerHTML = NHA3.map(function (h, i) { var la = h.k === C.site || (h.k === 'hlv' && C.site === 'home'); return (i ? '<span class="nha-mui" aria-hidden="true">→</span>' : '') + '<a href="' + (la ? '#' : lk(h.k)) + '" style="--m:' + h.mau + '"' + (la ? ' aria-current="page"' : '') + '><i>' + h.viec + '</i>' + esc(h.ten) + '</a>'; }).join('');
    if (DU_PHONG) el.insertAdjacentHTML('beforeend', '<span class="nha-dp">Bản dự phòng</span>');
  }

  function doiLienKetDuPhong() {
    if (!DU_PHONG) return;
    var map = [['https://gieomamsuckhoe.com', '/gieomam'], ['https://bepcoky.com', '/bepcoky'], ['https://hlvsuckhoe.com', '/hlv']];
    $$('a[href^="https://"]').forEach(function (a) { var h = a.getAttribute('href'); map.forEach(function (m) { if (h === m[0] || h.indexOf(m[0] + '/') === 0) a.setAttribute('href', m[1] + (h.slice(m[0].length) || '/')); }); });
  }

  /* ---------- 7. Miễn trừ: <p data-nha="mien-tru"></p>; NHA_CONFIG.mienTru là lời của từng trang.
     NHA_CONFIG.mienTruPhong = true thì mỗi phòng toả ra tự có một dòng miễn trừ ở cuối. ---------- */
  function veMienTru(el) { if (!C.mienTru) return; el.classList.add('nha-mien-tru'); el.textContent = C.mienTru; }

  /* ---------- Khởi động ---------- */
  function chay() {
    $$('[data-nha="chuoi"]').forEach(veChuoi); $$('[data-nha="ngay"]').forEach(veNgay); $$('[data-nha="dem"]').forEach(veDem);
    $$('[data-nha="thoi-tiet"]').forEach(function (el) { el.classList.add('nha-tt', 'nha-rieng'); veThoiTiet(el); });
    $$('[data-nha="le"]').forEach(function (el) { var h = nextHoliday(vnNow()); if (!h) return; el.classList.add('nha-le', 'nha-rieng'); el.innerHTML = '<span class="nha-nhan">Nghỉ lễ gần nhất</span><b>' + esc(h.ten) + '</b> · ' + ('0' + h.d[0]).slice(-2) + '/' + ('0' + h.d[1]).slice(-2) + '<span class="nha-con">' + (h.con === 0 ? 'Hôm nay' : 'còn ' + h.con + ' ngày') + '</span>' + (h.dot ? '<small>Công chức nghỉ ' + h.dot.tu.slice(8) + '/' + h.dot.tu.slice(5, 7) + ' – ' + h.dot.den.slice(8) + '/' + h.dot.den.slice(5, 7) + '</small>' : ''); });
    $$('[data-nha="tim"]').forEach(veTim); if (!AN_CAFE) $$('[data-nha="cafe"]').forEach(veCafe);
    $$('[data-nha="mien-tru"]').forEach(veMienTru);
    if (C.mienTru && C.mienTruPhong) $$('.nha-phong').forEach(function (p) { if (!p.querySelector('.nha-mien-tru')) { var m = document.createElement('p'); m.className = 'nha-mien-tru'; m.textContent = C.mienTru; p.appendChild(m); } });
    $$('.nha-phong').forEach(function (p) { p.hidden = true; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); });
    doiLienKetDuPhong(); nutLen(); theoHash();
  }
  window.NHA = { amLich: toLunar, duongLich: toSolar, leGanNhat: function () { return nextHoliday(vnNow()); }, mo: moPhong, dong: dongPhong, veTim: veTim };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})();

/* Ví dụ cài đặt cho từng trang (đặt TRƯỚC thẻ script nha-chung.js):
window.NHA_CONFIG = {
  site: 'gieomam',                                   // tên trang trong bộ đếm
  counterUrl: 'https://hlv-dem.nddzungx.workers.dev', // Worker dùng chung
  cafe: { tieuDe: 'Mời Dũng một ly cà phê', ten: 'NGUYEN DUC DUNG', nganHang: 'SHB', maNH: 'SHB',
          soTk: '0983041223', noiDung: 'Moi Dung ca phe', paypal: 'ndd.phateco@gmail.com', paypalMe: '' }
};
*/
