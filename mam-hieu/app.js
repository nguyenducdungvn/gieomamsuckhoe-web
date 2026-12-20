{
/* ================= Mầm Hiểu ================= */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
const uid = () => Math.random().toString(36).slice(2, 9);
const pad = n => String(n).padStart(2, '0');
const todayKey = () => { const d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const toMin = t => { const [h, m] = String(t || '0:0').split(':').map(Number); return (h || 0) * 60 + (m || 0); };
const toHM = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return pad(Math.floor(m / 60)) + ':' + pad(m % 60); };
const LABEL = { yvan: 'Y văn xác nhận', quandiem: 'Quan điểm của BS. Phúc', tranhluan: 'Đang tranh luận', khac: 'Khác' };
const GROUP = { A: 'Đính chính', B: 'Đúng một phần', C: 'Chưa đủ bằng chứng', D: 'Ý kiến lâm sàng về liều' };

/* ---------- Tri thức vi chất (rút từ 03_Kien_thuc_cot_loi, mục 2) ---------- */
// slot: sang (B, C) | dau (sau bữa có dầu) | canxi (9h-15h-21h) | ngu (40' trước ngủ) | toi | doi (lúc đói) | xo
const NUT = {
  magie: { n: 'Magie', re: /magie|magnesium|\bmg\s*\(/i, ul: 350, u: 'mg', ulNote: 'UL 350 mg từ viên (NIH ODS). Bs. Phúc hay nói 400–600 mg: nhóm D, ý kiến lâm sàng, cần bác sĩ khi vượt UL.', slot: 'ngu', group: 1,
    forms: [[/oxide|oxit/i, 'bad', 'Magie oxit: chương trình xếp là nhuận tràng, không dùng để bổ sung'], [/citrate|citrat/i, 'mid', 'Citrat: hợp người táo bón, chương trình khuyên ≤ 6 tuần'], [/glycinate|bisglycinate|threonate|threonat|lactate|lactat|malate|taurate|chelate/i, 'good', 'Dạng hữu cơ/chelate: phù hợp tiêu chí']] },
  canxi: { n: 'Canxi', re: /canxi|calcium/i, ul: 2000, u: 'mg', ulNote: 'UL 2.000–2.500 mg mọi nguồn; mỗi lần ≤ 500 mg.', slot: 'canxi', group: 2,
    forms: [[/carbonate|cacbonat/i, 'mid', 'Cacbonat: uống cùng bữa ăn'], [/citrate|citrat/i, 'good', 'Citrat: uống lúc nào cũng được'], [/coral|san hô|oyster|vỏ sò/i, 'mid', 'Nguồn san hô/vỏ sò: hỏi kiểm định kim loại nặng']] },
  d3: { n: 'Vitamin D', re: /vitamin\s*d|cholecalciferol|ergocalciferol|\bd3\b/i, ul: 4000, u: 'IU', ulNote: 'UL 4.000 UI. Mục tiêu 50–70 ng/mL là quan điểm chương trình (nhóm C); y văn: 20–30 ng/mL là đủ.', slot: 'dau', group: 3,
    forms: [[/cholecalciferol|\bd3\b/i, 'good', 'D3 cholecalciferol'], [/ergocalciferol|\bd2\b/i, 'mid', 'D2: kém bền hơn D3']] },
  k2: { n: 'Vitamin K2', re: /vitamin\s*k|menaquinone|mk-?7|\bk2\b/i, ul: null, u: 'mcg', ulNote: 'Người dùng thuốc chống đông (warfarin) phải hỏi bác sĩ.', slot: 'dau', group: 9,
    forms: [[/mk-?7|menaquinone-7/i, 'good', 'MK-7'], [/mk-?4/i, 'mid', 'MK-4']] },
  b1: { n: 'B1', re: /\bb1\b|thiamin/i, u: 'mg', slot: 'sang', group: 4, forms: [[/benfotiamin|pyrophosphate|tpp/i, 'good', 'Benfotiamin/TPP dạng hoạt động'], [/thiamin/i, 'mid', 'Thiamin thường']] },
  b2: { n: 'B2', re: /\bb2\b|riboflavin/i, u: 'mg', slot: 'sang', group: 4, forms: [[/5.?phosphate|r5p|phosphat/i, 'good', 'R5P dạng hoạt động'], [/riboflavin/i, 'mid', 'Riboflavin thường']] },
  b3: { n: 'B3', re: /\bb3\b|niacin|nicotinamid|niacinamid|nicotinic/i, ul: 35, u: 'mg', ulNote: 'UL 35 mg áp cho niacin (axit nicotinic); nicotinamid khác niacin.', slot: 'sang', group: 4, forms: [[/nicotinamid|niacinamid/i, 'good', 'Nicotinamid'], [/nicotinic|niacin\b/i, 'mid', 'Niacin: dễ đỏ bừng mặt']] },
  b5: { n: 'B5', re: /\bb5\b|pantothen/i, u: 'mg', slot: 'sang', group: 4, forms: [[/d-?\s*pantothen|d-?calcium pantothen|dexpanthenol/i, 'good', 'D-pantothenat'], [/pantothen/i, 'mid', 'Ghi rõ D- tốt hơn']] },
  b6: { n: 'B6', re: /\bb6\b|pyridox/i, ul: 12, u: 'mg', ulNote: 'EFSA 2023: UL 12 mg; Mỹ 100 mg. Người dùng levodopa hỏi bác sĩ thần kinh (rủi ro cao).', slot: 'sang', group: 4, forms: [[/pyridoxal.?5|p5p|plp/i, 'good', 'P5P dạng hoạt động'], [/pyridoxine|pyridoxin/i, 'mid', 'Pyridoxin thường']] },
  b7: { n: 'Biotin', re: /biotin|\bb7\b/i, u: 'mcg', ulNote: 'Biotin liều cao làm sai xét nghiệm (tuyến giáp, tim): ngưng trước khi lấy máu theo dặn của bác sĩ.', slot: 'sang', group: 4, forms: [[/d-?biotin/i, 'good', 'D-biotin']] },
  b9: { n: 'Folat', re: /\bb9\b|folat|folic|folate|methylfolate|mthf/i, ul: 1000, u: 'mcg', ulNote: 'UL 1.000 µg áp cho axit folic; có thể che thiếu B12.', slot: 'sang', group: 4, forms: [[/5-?mthf|methylfolate|metafolin|quatrefolic/i, 'good', '5-MTHF dạng hoạt động'], [/folic/i, 'mid', 'Axit folic: nhiều bằng chứng nhất, vẫn hợp lý']] },
  b12: { n: 'B12', re: /\bb12\b|cobalamin/i, u: 'mcg', slot: 'sang', group: 4, forms: [[/methylcobalamin|adenosylcobalamin|hydroxocobalamin/i, 'good', 'Methyl/adenosyl dạng hoạt động'], [/cyanocobalamin/i, 'mid', 'Cyanocobalamin: bằng chứng nhiều, vẫn hợp lý']] },
  c: { n: 'Vitamin C', re: /vitamin\s*c\b|ascorbic|ascorbat/i, ul: 2000, u: 'mg', slot: 'sang', group: 5, forms: [[/l-?ascorbic|ascorbic acid/i, 'good', 'L-ascorbic acid (viên rẻ cũng như quả)'], [/ascorbat/i, 'good', 'Muối ascorbat']] },
  kem: { n: 'Kẽm', re: /kẽm|\bkem\b|zinc/i, ul: 40, u: 'mg', ulNote: 'UL 40 mg; thừa kẽm gây thiếu đồng.', slot: 'toi', group: 6, forms: [[/oxide|oxit|sulfate|sulphate/i, 'mid', 'Vô cơ: chương trình ưu tiên kẽm hữu cơ'], [/gluconate|picolinate|bisglycinate|citrate|glycinate|chelate/i, 'good', 'Kẽm hữu cơ']] },
  omega3: { n: 'Omega-3', re: /omega|epa|dha|fish oil|dầu cá/i, u: 'mg', slot: 'dau', group: 7, forms: [[/rtg|re-?esterified/i, 'good', 'Dạng rTG (tốt nhất theo chương trình)'], [/\bee\b|ethyl ester/i, 'mid', 'Dạng EE'], [/triglycerid|\btg\b/i, 'mid', 'Dạng TG tự nhiên']] },
  sat: { n: 'Sắt', re: /\bsắt\b|\bsat\b|iron|ferrous|ferric|fumarat/i, ul: 45, u: 'mg', ulNote: 'UL 45 mg. Chương trình: xét nghiệm (ferritin, sắt, CRP) trước khi bổ sung.', slot: 'doi', group: 9, forms: [[/bisglycinate|chelate/i, 'good', 'Sắt bisglycinate'], [/sulfate|fumarate|fumarat/i, 'mid', 'Sắt vô cơ: dễ táo bón']] },
  coq10: { n: 'CoQ10', re: /coq10|coenzyme q|ubiquinon|ubiquinol/i, u: 'mg', slot: 'dau', group: 9, forms: [[/ubiquinol/i, 'good', 'Ubiquinol'], [/ubiquinon/i, 'good', 'Ubiquinone: đủ nếu ruột khoẻ (chương trình)']] },
  e: { n: 'Vitamin E', re: /vitamin\s*e\b|tocopher/i, ul: 1000, u: 'mg', slot: 'dau', group: 9, forms: [[/\bd-?alpha|d-α/i, 'good', 'd-alpha tự nhiên'], [/dl-?alpha/i, 'mid', 'dl-alpha tổng hợp']] },
  a: { n: 'Vitamin A', re: /vitamin\s*a\b|retinyl|retinol|beta.?caroten/i, ul: 3000, u: 'mcg', ulNote: 'UL 3.000 µg RAE (10.000 UI) cho retinol; thai kỳ thận trọng.', slot: 'dau', group: 9, forms: [] },
  selen: { n: 'Selen', re: /selen/i, ul: 400, u: 'mcg', slot: 'sang', group: 9, forms: [] },
  iod: { n: 'Iốt', re: /iod|iốt/i, ul: 1100, u: 'mcg', slot: 'sang', group: 9, forms: [] },
  dong: { n: 'Đồng', re: /copper|\bđồng\b/i, ul: 10, u: 'mg', slot: 'toi', group: 9, forms: [] },
  xo: { n: 'Chất xơ', re: /chất xơ|fiber|fibre|psyllium|inulin|glucomannan/i, u: 'g', ulNote: 'Uống cách thuốc khoảng 2 giờ, đủ nước; tăng dần ~5 g/tuần (0142).', slot: 'xo', group: 9, forms: [] }
};
const GROUPS7 = { 1: 'I Magie', 2: 'II Canxi', 3: 'III D3 (+K2)', 4: 'IV Vitamin tổng hợp + nhóm B', 5: 'V Vitamin C', 6: 'VI Kẽm', 7: 'VII Omega-3' };

/* ---------- Phụ gia, tá dược ---------- */
const ADD = [
  { re: /titanium dioxide|titan dioxide|tio2|e\s?171/i, n: 'Titan dioxit (E171)', lv: 'warn', villain: true, note: 'Một trong 4 “phản diện” tá dược chương trình nêu (0122). EU cấm làm phụ gia thực phẩm từ 2022 (EFSA 2021), nhưng vẫn cho phép trong thuốc; Mỹ vẫn cho phép. Có lọ tương đương không TiO₂ thì chọn lọ đó; nếu đây là lọ phù hợp nhất bạn mua được thì vẫn có thể dùng, lợi ích bù vi chất thường lớn hơn (xem Cẩm nang, mục Phụ gia).' },
  { re: /\bbha\b|butylated hydroxyanisole|e\s?320/i, n: 'BHA (E320)', lv: 'bad', note: '“Phản diện” chống oxy hoá tổng hợp (0122); IARC xếp nhóm 2B.' },
  { re: /\bbht\b|butylated hydroxytoluene|e\s?321/i, n: 'BHT (E321)', lv: 'bad', note: '“Phản diện” chống oxy hoá tổng hợp (0122).' },
  { re: /tartrazine|e\s?102|sunset yellow|e\s?110|allura|e\s?129|ponceau|e\s?124|quinoline yellow|e\s?104|carmoisine|e\s?122|fd&c|phẩm màu|artificial colou?r/i, n: 'Phẩm màu tổng hợp', lv: 'bad', note: '“Phản diện” (0122). EU buộc ghi cảnh báo ảnh hưởng hành vi trẻ em với 6 màu nhóm Southampton.' },
  { re: /sucralose|e\s?955|aspartame|e\s?951|acesulfame|e\s?950|saccharin|e\s?954|cyclamate|e\s?952/i, n: 'Đường hoá học', lv: 'bad', note: '“Phản diện” (0122). Aspartame: IARC 2B (2023), WHO giữ ngưỡng ADI 40 mg/kg.' },
  { re: /sorbitol|e\s?420|maltitol|e\s?965|xylitol|e\s?967|mannitol|e\s?421|erythritol/i, n: 'Đường cồn (-itol)', lv: 'warn', note: 'Không bằng không (0018, 0082): vẫn có năng lượng, nhiều dễ đầy hơi, nhuận tràng.' },
  { re: /hydrogenated|hydro hoá|shortening/i, n: 'Dầu hydro hoá', lv: 'bad', note: 'Có thể chứa chất béo trans.' },
  { re: /\btalc|e\s?553/i, n: 'Talc', lv: 'warn', note: 'Tá dược trơn, nên ưu tiên sản phẩm không dùng.' },
  { re: /carrageenan|e\s?407/i, n: 'Carrageenan (E407)', lv: 'warn', note: 'Đang tranh luận về ảnh hưởng niêm mạc ruột.' },
  { re: /polysorbate|e\s?433/i, n: 'Polysorbate 80', lv: 'warn', note: 'Chất nhũ hoá, đang tranh luận về hệ vi sinh ruột.' },
  { re: /sucrose|glucose syrup|corn syrup|đường kính|cane sugar|\bsugar\b/i, n: 'Đường bổ sung', lv: 'warn', note: 'Hay gặp ở kẹo dẻo (gummy): “đường ẩn”.' },
  { re: /soy|đậu nành|lactose|gluten|peanut|shellfish|fish gelatin/i, n: 'Thành phần gây dị ứng', lv: 'info', note: 'Lưu ý nếu có dị ứng.' },
  { re: /magnesium stearate|stearic|cellulose|silicon dioxide|silica|gelatin|rice flour|hypromellose|hpmc/i, n: 'Tá dược thông thường', lv: 'ok', note: 'Thường được coi là an toàn ở lượng dùng trong viên.' }
];
const CERT = /\b(usp|nsf|ifos|informed[- ]?(sport|choice)|gmp|bscg)\b/i;

/* ---------- Thuốc cần lưu ý giờ uống ---------- */
const MEDS = [
  { re: /levothyrox|thyrox|berlthyrox|euthyrox/i, n: 'Thuốc tuyến giáp (levothyroxin)', gap: 240, hit: ['canxi', 'sat', 'magie', 'kem'], note: 'Uống lúc đói sáng sớm; canxi, sắt, magie, kẽm cách ít nhất 4 giờ.' },
  { re: /ciprofloxacin|levofloxacin|moxifloxacin|ofloxacin|quinolon/i, n: 'Kháng sinh quinolon', gap: 180, hit: ['canxi', 'sat', 'magie', 'kem'], note: 'Khoáng chất cách 2–4 giờ.' },
  { re: /tetracyclin|doxycyclin|minocyclin/i, n: 'Kháng sinh nhóm tetracyclin', gap: 180, hit: ['canxi', 'sat', 'magie', 'kem'], note: 'Khoáng chất cách 2–4 giờ.' },
  { re: /alendronat|risedronat|ibandronat|bisphosphonat|fosamax/i, n: 'Thuốc loãng xương nhóm bisphosphonat', gap: 120, hit: ['canxi', 'sat', 'magie', 'kem'], note: 'Uống lúc đói theo hướng dẫn; khoáng chất cách xa.' },
  { re: /levodopa|madopar|sinemet/i, n: 'Levodopa (Parkinson)', hi: true, note: 'Rủi ro cao: đạm, sắt, B6 liều cao có thể giảm tác dụng levodopa. Hỏi bác sĩ thần kinh trước khi dùng vi chất (Góp ý 0141, 0142).' },
  { re: /warfarin|sintrom|acenocoumarol/i, n: 'Thuốc chống đông kháng vitamin K', hi: true, note: 'Rủi ro cao: vitamin K/K2 làm thay đổi tác dụng thuốc. Chỉ dùng khi bác sĩ đồng ý.' },
  { re: /statin|atorvastatin|rosuvastatin|simvastatin/i, n: 'Statin', note: 'Không tự bỏ thuốc mỡ máu: statin giảm rõ biến cố tim mạch, vi chất chỉ hỗ trợ (Sổ đính chính 0031, nhóm A).' },
  { re: /metformin/i, n: 'Metformin', note: 'Dùng lâu có thể giảm B12: hỏi bác sĩ về xét nghiệm B12 định kỳ.' }
];

/* ---------- Triệu chứng -> từ khoá tra cứu ---------- */
const SYMPTOMS = ['mất ngủ', 'chuột rút', 'táo bón', 'trào ngược', 'đau khớp gối', 'tê bì chân tay', 'rụng tóc', 'mệt mỏi', 'hồi hộp', 'đau đầu', 'gan nhiễm mỡ', 'mỡ máu', 'tiểu đường', 'huyết áp', 'loãng xương', 'gout', 'đau lưng', 'lo âu căng thẳng', 'Parkinson', 'suy giảm trí nhớ'];
const NUT_CHIPS = ['magie', 'canxi', 'vitamin D', 'omega-3', 'kẽm', 'B12', 'nhóm B', 'CoQ10', 'NAD+', 'chất xơ', 'glutathione', 'sắt'];
const RED = [
  [/đau ngực|tức ngực/i, 'Đau, tức ngực'], [/khó thở/i, 'Khó thở'], [/sụt cân/i, 'Sụt cân không rõ lý do'], [/máu.*(phân|tiểu)|đi ngoài ra máu|nôn ra máu/i, 'Ra máu trong phân, nước tiểu hoặc nôn ra máu'],
  [/yếu (nửa|liệt)|méo miệng|nói ngọng/i, 'Dấu hiệu đột quỵ'], [/ngất|xỉu/i, 'Ngất'], [/sốt.*(kéo dài|tuần)/i, 'Sốt kéo dài'], [/vàng da/i, 'Vàng da'], [/hạch/i, 'Nổi hạch to dần']
];

/* ---------- Thời hạn dùng & nhắc đổi loại ---------- */
// days: sau bao nhiêu ngày thì nhắc; src: nguồn của quy tắc
const DUR = [
  { test: b => b.ing.some(i => i.k === 'magie' && /oxide|oxit/i.test(i.form)), days: 0, msg: 'Magie oxit chủ yếu gây nhuận tràng; chương trình khuyên chọn dạng khác (lactat, glycinate, threonat).', src: '0141' },
  { test: b => b.ing.some(i => i.k === 'magie' && /citrat/i.test(i.form)), days: 42, msg: 'Magie citrat đã quá 6 tuần: chương trình khuyên chuyển sang magie lactat hoặc dạng hữu cơ khác làm nền.', src: '0141' },
  { test: b => b.ing.some(i => i.k === 'sat'), days: 90, msg: 'Dùng sắt đã 3 tháng: xét nghiệm lại ferritin, sắt, CRP trước khi dùng tiếp.', src: '0105' },
  { test: b => b.ing.some(i => i.k === 'kem'), days: 90, msg: 'Kẽm nên dùng theo đợt: đã 3 tháng, cân nhắc nghỉ và theo dõi đồng (thừa kẽm gây thiếu đồng).', src: '0141' },
  { test: b => b.ing.some(i => i.k === 'd3'), days: 90, msg: 'Dùng vitamin D đã 3 tháng: đến lúc xét nghiệm lại 25-OH D để dò liều.', src: 'ứng dụng' },
  { test: b => b.ing.some(i => i.k === 'b6' && i.amt > 12), days: 90, msg: 'B6 trên 12 mg/ngày đã 3 tháng: EFSA 2023 đặt mức trần 12 mg, xem lại cùng bác sĩ.', src: 'EFSA 2023' },
  { test: b => /senna|phan tả diệp/i.test(b.name + b.other), days: 14, msg: 'Senna chỉ dùng ngắn ngày.', src: '0142' },
  { test: () => true, days: 84, msg: 'Đã hết một vòng 12 tuần: tự chấm lại phiếu 12 ô, mỗi lần chỉ thay đổi một thứ.', src: '0093, 0141' }
];
const BUY_ORDER = [1, 2, 3, 4, 5, 7, 6];
const BUY_TIP = {
  1: 'Magie: chọn lactat làm nền, glycinate/threonat cho giấc ngủ; tránh oxit (0141).',
  2: 'Canxi: cacbonat uống cùng bữa, citrat lúc nào cũng được; mỗi lần ≤ 500 mg (0141).',
  3: 'D3 (+K2): viên nén bền hơn viên dầu, không mua lọ trong suốt; cộng cả D “ẩn” trong viên tổng hợp (0141).',
  4: 'Vitamin tổng hợp (hoặc nhóm B riêng): hãng nhóm một, tên hoá học chuẩn, dạng hoạt động (P5P, 5-MTHF, methylcobalamin) (0122).',
  5: 'Vitamin C: viên L-ascorbic acid rẻ cũng tốt như đắt (0141).',
  6: 'Kẽm hữu cơ (gluconate, picolinate, bisglycinate), có thể dùng theo đợt (0141).',
  7: 'Omega-3: logo kiểm định tra được, (EPA+DHA) ÷ Total Fat ≥ 0,7, dạng rTG > EE > TG (0122).'
};

/* ---------- Trạng thái (lưu trong trình duyệt; khi kết nối thì đồng bộ Google Sheet) ---------- */
const KEY = 'hieukhoe.v3';
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const seed = () => ({
  people: [
    { id: 'me', name: 'Tôi', role: 'me', birth: 1980, sex: 'nam', h: 168, w: 70, wake: '06:00', sleep: '22:30', b: '06:45', l: '11:45', d: '18:45', meds: '', water: 2000,
      targets: { magie: 300, omega3: 1000, d3: 1000 }, use: { b7: { on: true, start: daysAgo(40) }, b6: { on: true, start: daysAgo(20) }, b3: { on: true, start: daysAgo(20) }, b5: { on: true, start: daysAgo(95) } } },
    { id: 'p1', name: 'Bố (nhắc)', role: 'nhac', birth: 1952, sex: 'nam', h: 165, w: 64, wake: '05:30', sleep: '21:30', b: '06:30', l: '11:30', d: '18:00', meds: 'Amlodipin 5 mg (huyết áp), Atorvastatin 10 mg', water: 1800,
      targets: { magie: 300 }, use: { b1: { on: true, start: daysAgo(50) }, b4: { on: true, start: daysAgo(20) } } },
    { id: 'p2', name: 'Mẹ (nhắc)', birth: 1966, sex: 'nữ', h: 153, w: 52, wake: '05:45', sleep: '22:30', b: '06:45', l: '11:45', d: '18:45', meds: 'Levothyroxin 50 mcg', water: 1800,
      role: 'nhac', targets: { canxi: 1000, magie: 250, d3: 800 }, use: { b2: { on: true, start: daysAgo(30) }, b6: { on: true, start: daysAgo(10) } } }
  ],
  bottles: [
    { id: 'b1', name: 'Magnesium Citrate', brand: 'Hãng A (mẫu)', serving: '2 viên', perServing: 2, count: 40, clear: false,
      ing: [{ k: 'magie', form: 'magnesium citrate', amt: 200, unit: 'mg' }], other: 'cellulose, magnesium stearate', certs: 'NSF', claims: '' },
    { id: 'b2', name: 'Calcium + D3', brand: 'Hãng B (mẫu)', serving: '1 viên', perServing: 1, count: 60, clear: false,
      ing: [{ k: 'canxi', form: 'calcium carbonate', amt: 500, unit: 'mg' }, { k: 'd3', form: 'cholecalciferol', amt: 400, unit: 'IU' }], other: 'microcrystalline cellulose, titanium dioxide, FD&C Yellow 6, talc', certs: '', claims: 'FDA approved' },
    { id: 'b3', name: 'Omega-3 Fish Oil 1000', brand: 'Hãng C (mẫu)', serving: '1 viên', perServing: 1, count: 90, clear: false,
      ing: [{ k: 'omega3', form: 'triglyceride', amt: 600, unit: 'mg', epa: 360, dha: 240, fat: 1000 }], other: 'gelatin, glycerin, water', certs: 'IFOS', claims: '' },
    { id: 'b4', name: 'B-Complex Active', brand: 'Hãng D (mẫu)', serving: '1 viên', perServing: 1, count: 60, clear: false,
      ing: [{ k: 'b1', form: 'benfotiamine', amt: 50, unit: 'mg' }, { k: 'b2', form: 'riboflavin 5-phosphate', amt: 20, unit: 'mg' }, { k: 'b3', form: 'niacinamide', amt: 50, unit: 'mg' }, { k: 'b6', form: 'pyridoxal 5-phosphate', amt: 10, unit: 'mg' }, { k: 'b9', form: 'L-5-MTHF', amt: 400, unit: 'mcg' }, { k: 'b12', form: 'methylcobalamin', amt: 500, unit: 'mcg' }, { k: 'd3', form: 'cholecalciferol', amt: 200, unit: 'IU' }], other: 'cellulose, vegetable capsule', certs: '', claims: '' },
    { id: 'b5', name: 'Vitamin D3 1000 IU', brand: 'Hãng E (mẫu)', serving: '1 viên', perServing: 1, count: 25, clear: false,
      ing: [{ k: 'd3', form: 'cholecalciferol', amt: 1000, unit: 'IU' }], other: 'olive oil, gelatin', certs: 'USP', claims: '' },
    { id: 'b6', name: 'Magnesium Lactate', brand: 'Hãng F (mẫu)', serving: '2 viên', perServing: 2, count: 100, clear: false,
      ing: [{ k: 'magie', form: 'magnesium lactate', amt: 100, unit: 'mg' }], other: 'cellulose', certs: '', claims: '' },
    { id: 'b7', name: 'Multivitamin người lớn', brand: 'Hãng G (mẫu)', serving: '1 viên', perServing: 1, count: 100, clear: false,
      ing: [{ k: 'a', form: 'beta-carotene', amt: 900, unit: 'mcg' }, { k: 'c', form: 'ascorbic acid', amt: 90, unit: 'mg' }, { k: 'd3', form: 'cholecalciferol', amt: 1000, unit: 'IU' }, { k: 'e', form: 'd-alpha tocopherol', amt: 15, unit: 'mg' }, { k: 'b1', form: 'thiamine mononitrate', amt: 1.2, unit: 'mg' }, { k: 'b2', form: 'riboflavin', amt: 1.3, unit: 'mg' }, { k: 'b3', form: 'niacinamide', amt: 16, unit: 'mg' }, { k: 'b6', form: 'pyridoxine HCl', amt: 1.7, unit: 'mg' }, { k: 'b9', form: 'folic acid', amt: 400, unit: 'mcg' }, { k: 'b12', form: 'cyanocobalamin', amt: 2.4, unit: 'mcg' }, { k: 'kem', form: 'zinc gluconate', amt: 11, unit: 'mg' }, { k: 'selen', form: 'L-selenomethionine', amt: 55, unit: 'mcg' }, { k: 'iod', form: 'potassium iodide', amt: 150, unit: 'mcg' }, { k: 'dong', form: 'copper gluconate', amt: 0.9, unit: 'mg' }, { k: 'magie', form: 'magnesium oxide', amt: 50, unit: 'mg' }],
      other: 'microcrystalline cellulose, croscarmellose sodium, magnesium stearate, hypromellose, titanium dioxide', certs: 'USP', claims: '' }
  ],
  labs: {
    me: [{ d: '2026-05-20', k: 'vitd', v: 19 }, { d: '2026-08-28', k: 'vitd', v: 26 }, { d: '2026-08-28', k: 'ldl', v: 3.5 }, { d: '2026-08-28', k: 'hba1c', v: 5.8 }],
    p1: [{ d: '2026-05-20', k: 'vitd', v: 18 }, { d: '2026-08-28', k: 'vitd', v: 24 }, { d: '2026-05-20', k: 'hba1c', v: 6.4 }, { d: '2026-08-28', k: 'hba1c', v: 6.1 }, { d: '2026-08-28', k: 'ldl', v: 3.6 }, { d: '2026-08-28', k: 'alt', v: 42 }],
    p2: [{ d: '2026-07-02', k: 'tsh', v: 2.4 }, { d: '2026-07-02', k: 'vitd', v: 31 }, { d: '2026-07-02', k: 'ferritin', v: 22 }]
  },
  labGoal: { me: { vitd: 30 } },
  profiles: {}, logs: {}, reports: {}, active: 'me', filesMeta: [],
  settings: { ai: 'claude', keyMode: 'owner', apiKey: '', model: 'claude-opus-5-5', sheetUrl: '', proxyUrl: '' }
});
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || seed(); } catch (e) { S = seed(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const P = () => S.people.find(p => p.id === S.active) || S.people[0];
const unitOk = i => (NUT[i.k].u || '').toLowerCase() === String(i.unit).toLowerCase();
const ulApplies = i => !(i.k === 'b3' && /nicotinamid|niacinamid/i.test(i.form || ''));
const isMulti = b => b.ing.length >= 6 && b.ing.some(i => i.k.startsWith('b')) && b.ing.some(i => ['c', 'a', 'e', 'kem', 'selen'].includes(i.k));
const perPill = (b, i) => i.amt / (b.perServing || 1);
const fmt = x => (Math.round(x * 10) / 10).toLocaleString('vi-VN');
const capColor = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const pillSVG = (b, n) => `<svg width="34" height="20" viewBox="0 0 34 20" aria-hidden="true"><rect x="1" y="3" width="32" height="14" rx="7" fill="hsl(${capColor(b.id)} 55% 92%)" stroke="hsl(${capColor(b.id)} 45% 40%)"/><path d="M17 3h9a7 7 0 0 1 0 14h-9z" fill="hsl(${capColor(b.id)} 60% 48%)"/></svg>`;

/* ---------- Kế hoạch: tích lọ + lượng cần mỗi ngày -> số viên ---------- */
const plan = p => {
  p.use = p.use || {}; p.targets = p.targets || {};
  const on = S.bottles.filter(b => p.use[b.id]?.on);
  const pills = {}, why = {}, sup = {};
  const add = b => b.ing.forEach(i => { if (!unitOk(i)) return; sup[i.k] = sup[i.k] || { amt: 0, ulAmt: 0, from: [] }; sup[i.k].amt += perPill(b, i) * pills[b.id]; if (ulApplies(i)) sup[i.k].ulAmt += perPill(b, i) * pills[b.id]; sup[i.k].from.push(b.name + ' (' + fmt(perPill(b, i) * pills[b.id]) + ' ' + NUT[i.k].u + ')'); });
  on.forEach(b => { const m = p.use[b.id].pills; if (m > 0) { pills[b.id] = m; why[b.id] = 'tự đặt'; add(b); } });
  const order = Object.keys(NUT);
  Object.entries(p.targets).filter(([k, t]) => NUT[k] && t > 0).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).forEach(([k, t]) => {
    const cands = on.filter(b => !(b.id in pills) && b.ing.some(i => i.k === k && unitOk(i))).sort((a, b) => a.ing.length - b.ing.length || perPill(b, b.ing.find(i => i.k === k)) - perPill(a, a.ing.find(i => i.k === k)));
    for (const b of cands) {
      const rem = t - (sup[k]?.amt || 0); if (rem <= 0) break;
      const per = perPill(b, b.ing.find(i => i.k === k));
      pills[b.id] = Math.max(1, Math.round(rem / per)); why[b.id] = 'tính từ ' + NUT[k].n + ' ' + fmt(t) + ' ' + NUT[k].u + '/ngày'; add(b);
    }
  });
  on.forEach(b => { if (!(b.id in pills)) { pills[b.id] = b.perServing || 1; why[b.id] = 'theo khẩu phần trên nhãn'; add(b); } });
  const warn = [];
  Object.entries(sup).forEach(([k, x]) => { const ul = NUT[k].ul; if (ul && x.ulAmt > ul) warn.push({ hi: true, t: NUT[k].n + ' tổng ' + fmt(x.ulAmt) + ' ' + NUT[k].u + ' vượt mức trần ' + ul + ' ' + NUT[k].u + '.', d: (NUT[k].ulNote || '') + ' Nguồn: ' + x.from.join(', ') }); });
  Object.entries(p.targets).forEach(([k, t]) => { if (t > 0 && !on.some(b => b.ing.some(i => i.k === k))) warn.push({ t: 'Chưa có lọ nào chứa ' + NUT[k].n + ' để đạt ' + fmt(t) + ' ' + NUT[k].u + '/ngày.', d: 'Tích chọn một lọ có chất này, hoặc xem gợi ý mua thêm.' }); });
  return { on, pills, why, sup, warn };
};
const dueAlerts = p => {
  const out = [], today = new Date();
  plan(p).on.forEach(b => {
    const st = p.use[b.id].start; const used = st ? Math.floor((today - new Date(st + 'T00:00')) / 864e5) : 0;
    const r = DUR.find(r => r.test(b)); if (r && used >= r.days) out.push({ b, used, msg: r.msg, src: r.src, hi: r.days === 0 });
  });
  return out;
};
const stockAlerts = p => { const pl = plan(p); return pl.on.map(b => { const per = S.people.reduce((a, pp) => a + (pp.use?.[b.id]?.on ? (plan(pp).pills[b.id] || 0) : 0), 0) || 1; return { b, days: Math.floor(b.count / per) }; }).filter(x => x.days < 21); };
const buyHints = p => {
  const have = new Set(Object.keys(plan(p).sup).map(k => NUT[k].group));
  return BUY_ORDER.filter(g => !have.has(g)).map(g => ({ g, n: GROUPS7[g], tip: BUY_TIP[g] }));
};

/* ---------- Lịch cá nhân hoá ---------- */
const buildSchedule = p => {
  const wake = toMin(p.wake), sleep = toMin(p.sleep) < wake ? toMin(p.sleep) + 1440 : toMin(p.sleep);
  const B = toMin(p.b), L = toMin(p.l), D = toMin(p.d);
  const pl = plan(p), items = [];
  const meds = MEDS.filter(m => m.re.test(p.meds || ''));
  const thyro = meds.find(m => m.gap === 240);
  if (thyro) items.push({ k: 'med-thyro', t: wake, kind: 'm', b: 'Thuốc tuyến giáp (theo đơn)', d: 'Lúc đói, trước ăn sáng 30–60 phút. Ứng dụng chỉ nhắc giờ, không thay đổi đơn.', doses: [] });
  const put = (t, b, n, why, nut) => items.push({ k: b.id + '@' + t, t, kind: 's', b: b.name, n, bottle: b, d: why, nut });
  pl.on.forEach(b => {
    const n = pl.pills[b.id]; if (!n) return;
    const ks = b.ing.map(i => i.k);
    if (isMulti(b)) { put(B + 15, b, n, 'Vitamin tổng hợp: uống ngay sau bữa sáng có chút dầu mỡ.', ks.filter(k => !['canxi', 'sat', 'kem', 'magie'].includes(k))); return; }
    if (ks.includes('canxi')) {
      const per = perPill(b, b.ing.find(i => i.k === 'canxi'));
      const slots = [9 * 60, 15 * 60, 21 * 60]; let left = n, si = 0, cap = Math.max(1, Math.floor(500 / per));
      while (left > 0 && si < 3) { const take = Math.min(left, cap); put(slots[si], b, take, 'Canxi mỗi lần ≤ 500 mg' + (/carbonat/i.test(b.ing[0].form) ? ', uống cùng bữa phụ' : '') + '. Giờ 9h – 15h – 21h theo chương trình.', ['canxi']); left -= take; si++; }
      if (left > 0) put(slots[2], b, left, 'Phần còn lại', ['canxi']);
      return;
    }
    if (ks.includes('magie')) { if (n >= 2) { const h = Math.floor(n / 2); put(L + 30, b, h, 'Chia liều magie: một phần sau bữa trưa.', ['magie']); put(sleep - 40, b, n - h, '~40 phút trước ngủ (“xuyên đêm”).', ['magie']); } else put(sleep - 40, b, n, '~40 phút trước ngủ.', ['magie']); return; }
    if (ks.includes('sat')) { put(B + 150, b, n, 'Lúc bụng tương đối đói, có thể kèm vitamin C; cách canxi, kẽm ~2 giờ.', ['sat']); return; }
    if (ks.includes('xo')) { put(D - 120, b, n, 'Cách thuốc khoảng 2 giờ, uống đủ nước.', ['xo']); return; }
    if (ks.some(k => ['omega3', 'coq10', 'e', 'a', 'k2'].includes(k)) || (ks.includes('d3') && !ks.some(k => k.startsWith('b')))) { put(L + 15, b, n, 'Sau bữa có dầu mỡ (chất tan trong dầu).', ks); return; }
    if (ks.includes('kem') && !ks.some(k => k.startsWith('b'))) { put(D + 30, b, n, 'Sau bữa tối; cách canxi, sắt ~2 giờ.', ['kem']); return; }
    put(B + 15, b, n, 'Buổi sáng sau ăn: nhóm B, C cho ngày làm việc.', ks);
  });
  meds.forEach(m => { if (m.gap === 240) items.filter(i => i.nut && i.nut.some(n => m.hit.includes(n)) && i.t - wake < 240).forEach(i => { i.t = wake + 240; i.d += ' Đã dời để cách thuốc tuyến giáp ≥ 4 giờ.'; i.k = i.bottle.id + '@' + i.t; }); });
  const tgt = +p.water || 2000, cups = Math.max(4, Math.round(tgt / 250)), end = sleep - 120, water = [];
  for (let i = 0; i < cups; i++) water.push({ k: 'w' + i, t: Math.round(wake + 15 + i * (end - wake - 15) / (cups - 1)), ml: Math.round(tgt / cups) });
  // gom theo giờ
  items.sort((a, b) => a.t - b.t);
  const slots = []; items.forEach(i => { let s = slots.find(x => x.t === i.t); if (!s) slots.push(s = { t: i.t, items: [] }); s.items.push(i); });
  return { slots, items, water, meds, wake, sleep, pl };
};

/* ---------- Khung tab ---------- */
/* TẠM ẨN MỜI CÀ PHÊ (11/12/2026, theo lời anh Dũng). BẬT LẠI: đổi AN_CAFE thành false. */
const AN_CAFE = true;
if (AN_CAFE) document.documentElement.classList.add('an-cafe');
const TABS = [['hom-nay', 'Hôm nay'], ['tu', 'Tủ vi chất'], ['soi-nhan', 'Soi nhãn lọ'], ['mua-gi', 'Mua gì trước'], ['xet-nghiem', 'Xét nghiệm'], ['hieu-dung', 'Đọc xét nghiệm & hiểu lầm'], ['ho-so', 'Hồ sơ sức khoẻ'], ['thu-vien', 'Thư viện'], ['mo-phong', 'Phòng mô phỏng'], ['chan-dung', 'Chân dung Bs. Phúc'], ['giao-duc', 'Giáo dục'], ['phuong-trinh', 'Phương trình'], ['ban-do', 'Bản đồ bệnh'], ['tra-cuu', 'Tra cứu & nghe lại'], ['lich', 'Lịch & thói quen'], ['ket-noi', 'Kết nối & cài đặt'], ['huong-dan', 'Hướng dẫn sử dụng'], ['gioi-thieu', AN_CAFE ? 'Giới thiệu' : 'Giới thiệu & mời cà phê']];
let tab = (location.hash || '').slice(1); if (tab.startsWith('tra-cuu/tim=')) { try { window.__qDeep = decodeURIComponent(tab.slice(12)); } catch (e) {} tab = 'tra-cuu'; } if (/^tra-cuu\/so-\d+$/.test(tab)) { window.__soDeep = tab.slice(11).padStart(4, '0'); tab = 'tra-cuu'; } if (tab.startsWith('mo-phong/')) { window.__simDeep = decodeURIComponent(tab.slice(9)); tab = 'mo-phong'; } if (tab.startsWith('phuong-trinh/')) { window.__eqDeep = tab.slice(13); tab = 'phuong-trinh'; } if (!TABS.find(t => t[0] === tab)) tab = 'hom-nay';
const renderTabs = () => { $('#tabs').innerHTML = TABS.map(([k, n]) => `<button role="tab" data-t="${k}" aria-selected="${k === tab}">${n}</button>`).join(''); };
const renderPeople = () => { $('#who').textContent = ME().name + (relatives().length ? ' · nhắc ' + relatives().length + ' người thân' : ''); };
const go = t => { tab = t; try { history.replaceState(null, '', '#' + t); } catch (e) {} renderTabs(); render(); window.scrollTo(0, 0); };
document.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) go(b.dataset.t); const h = e.target.closest('[data-hdx]'); if (h) { hdView.mode = h.dataset.hdx === 'pyc' ? 'pyc' : 'xn'; go('hieu-dung'); } });
window.addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t.startsWith('tra-cuu/tim=')) { try { window.__qDeep = decodeURIComponent(t.slice(12)); } catch (e) {} traView.mode = 'tu'; if (tab === 'tra-cuu') render(); else go('tra-cuu'); return; } if (t.startsWith('mo-phong/')) { openSim(decodeURIComponent(t.slice(9))); return; } if (t.startsWith('phuong-trinh/')) { window.__eqDeep = t.slice(13); if (tab === 'phuong-trinh') render(); else go('phuong-trinh'); return; } if (/^tra-cuu\/so-\d+$/.test(t)) { traView.mode = 'so'; traView.ep = t.slice(11).padStart(4, '0'); if (tab === 'tra-cuu') render(); else go('tra-cuu'); return; } if (TABS.find(x => x[0] === t) && t !== tab) go(t); });

let sample = null, downloads = null;
let simCleanup = null;
const render = () => { const v = $('#view'); if (!KB) return; if (simCleanup) { try { simCleanup(); } catch (e) {} simCleanup = null; } ({ 'hom-nay': vToday, 'soi-nhan': vLabel, 'mua-gi': vBuy, 'tu': vCabinet, 'xet-nghiem': vLabs, 'lich': vSchedule, 'ho-so': vProfile, 'tra-cuu': vSearch, 'thu-vien': vLibrary, 'mo-phong': vSim, 'ket-noi': vSettings, 'gioi-thieu': vAbout, 'hieu-dung': vHieuDung, 'huong-dan': vGuide, 'chan-dung': vPortrait, 'giao-duc': vEducation, 'phuong-trinh': vEquations, 'ban-do': vMatrix })[tab](v); };

/* ================= HÔM NAY ================= */
const vToday = v => {
  const p = ME(), dk = todayKey(); S.logs[dk] = S.logs[dk] || {};
  const L = S.logs[dk], key = i => p.id + '|' + i.k;
  const nm = new Date().getHours() * 60 + new Date().getMinutes();
  const sc = adjustToday(buildSchedule(p), L, key, nm);
  const tk = i => L[key(i)] && L[key(i)] !== 'skip';
  const sup = sc.items.filter(i => i.kind === 's'), pillsTotal = sup.reduce((a, i) => a + i.n, 0), pillsDone = sup.filter(tk).reduce((a, i) => a + i.n, 0);
  const wDone = sc.water.filter(w => L[p.id + '|' + w.k]).length;
  const next = sc.items.find(i => !L[key(i)] && i.t >= nm - 30);
  const week = [...Array(7)].map((_, n) => { const d = daysAgo(6 - n), lg = S.logs[d] || {}; const tot = sup.length, ok = sup.filter(i => lg[key(i)] && lg[key(i)] !== 'skip').length; return { d, r: tot ? ok / tot : 0 }; });
  const streak = (() => { let s = 0; for (let n = 0; n < 60; n++) { const lg = S.logs[daysAgo(n)] || {}; const ok = sup.length && sup.every(i => lg[key(i)] && lg[key(i)] !== 'skip'); if (ok) s++; else if (n > 0) break; } return s; })();
  const due = dueAlerts(p), stock = stockAlerts(p), labsDue = labDue(p).filter(x => x.days <= 14), buy = buyHints(p);
  const ring = (pillsDone / Math.max(1, pillsTotal)), C = 2 * Math.PI * 62;
  const doseBtn = i => { const st = L[key(i)], lb = i.kind === 'm' ? 'Đánh dấu' : 'Đã uống'; if (st === 'skip') return `<button class="btn sm ghost" data-k="${esc(key(i))}">Đã bỏ · hoàn tác</button>`; if (st) return `<button class="btn sm" data-k="${esc(key(i))}" aria-pressed="true">✓ ${typeof st === 'number' ? toHM(st) : 'Đã uống'}</button>`; return `<button class="btn sm ghost" data-k="${esc(key(i))}" aria-pressed="false">${lb}</button>`; };
  const doseNote = i => { const st = L[key(i)]; let h = ''; if (i.moved && !st) h += `<div class="dnote mv">↻ ${esc(i.moved)}</div>`; if (i.skipAdvice && !st) h += `<div class="dnote sk">${esc(i.skipAdvice)}</div>`;
    if (!st && i.t < nm - 30 && i.kind === 's') { const a = missedAdvice(i, sc, L, key, nm); h += `<div class="dnote miss"><b>Quên lần ${toHM(i.t)}?</b> ${esc(a.t)}<div class="row" style="margin-top:6px"><button class="btn sm ${a.skip ? 'ghost' : ''}" data-k="${esc(key(i))}">Uống bù bây giờ</button><button class="btn sm ${a.skip ? '' : 'ghost'}" data-skip="${esc(key(i))}">Bỏ lần này</button></div></div>`; }
    return h; };
  v.innerHTML = `
  ${S.seenGuide ? '' : `<div class="alert g guideban"><b>Mới dùng Mầm Hiểu?</b> Xem hướng dẫn 3 phút để bắt đầu. <button class="btn sm" data-t="huong-dan">Mở hướng dẫn</button> <button class="btn ghost sm" id="gban">Ẩn</button></div>`}
  <h1>Hôm nay của ${esc(p.name)}</h1>
  <p class="lede">${sup.length ? (next ? `Lần kế tiếp lúc <b>${toHM(next.t)}</b>: ${esc(next.kind === 's' ? next.n + ' viên ' + next.b : next.b)}.` : 'Hôm nay đã uống đủ các lần đã đến giờ.') : 'Chưa có lọ nào đang dùng. Vào Tủ vi chất, tích chọn lọ để ứng dụng xếp lịch.'}</p>
  <div class="today">
   <div>
    <h2 style="margin-top:0">Vi chất hôm nay · ${pillsTotal} viên, ${sc.slots.length} lần</h2>
    ${sc.slots.map(s => { const allDone = s.items.every(i => L[key(i)]); const late = !allDone && s.t < nm - 30; return `
      <div class="slot ${allDone ? 'done' : ''} ${late ? 'late' : ''}">
        <div class="stime"><b>${toHM(s.t)}</b>${s.items.some(i => i.moved && !L[key(i)]) ? '<span class="mv">đã dời</span>' : ''}${late ? '<span class="bad">quá giờ</span>' : allDone ? '<span class="ok">đã xong</span>' : ''}</div>
        <div class="sitems">${s.items.map(i => i.kind === 'm' ? `<div class="dose"><span class="dn">Thuốc</span><div><b>${esc(i.b)}</b><div class="note">${esc(i.d)}</div></div>${doseBtn(i)}</div>${doseNote(i)}` : `
          <div class="dose">${pillSVG(i.bottle)}<div><b>${i.n} viên · ${esc(i.b)}</b><div class="note">${i.bottle.ing.filter(x => unitOk(x)).map(x => esc(NUT[x.k].n) + ' ' + fmt(perPill(i.bottle, x) * i.n) + ' ' + esc(NUT[x.k].u)).join(' · ')}</div><div class="note">${esc(i.d)}</div></div>${doseBtn(i)}</div>${doseNote(i)}`).join('')}</div>
      </div>`; }).join('') || '<div class="card plain"><p>Chưa có lịch.</p><button class="btn" data-t="tu">Mở Tủ vi chất</button></div>'}
    ${sup.length ? `<div class="card plain notifc"><b>Nhắc giờ uống</b><p class="note" style="margin:4px 0 8px">Uống muộn thì canxi, sắt, kẽm, magie ở các lần sau tự dời giờ để giữ khoảng cách 2–3 giờ. Quên quá lâu thì ứng dụng khuyên bỏ, không uống gộp.</p><button class="btn sm ghost" id="notif">Bật nhắc trên máy này</button> <span class="note" id="notifst"></span></div>` : ''}
    <h2>Nước · ${wDone * (sc.water[0]?.ml || 250)} / ${esc(p.water || 2000)} ml</h2>
    <div class="cups">${sc.water.map(w => `<button class="cup ${L[p.id + '|' + w.k] ? 'on' : ''}" data-k="${esc(p.id + '|' + w.k)}" aria-pressed="${!!L[p.id + '|' + w.k]}"><svg viewBox="0 0 30 36" aria-hidden="true"><path d="M4 3h22l-3 30H7z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6.5 14h17l-2 18h-13z" class="fill"/></svg><span>${toHM(w.t)}</span></button>`).join('')}</div>
    <p class="note">Rải khoảng 250 ml mỗi lần, nhìn màu nước tiểu (0006, 0009). Suy tim, suy thận: lượng nước do bác sĩ quyết định.</p>
    ${relSection()}
   </div>
   <aside>
    <div class="card ring">
      <svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="62" fill="none" stroke="var(--chip)" stroke-width="14"/><circle cx="75" cy="75" r="62" fill="none" stroke="var(--g)" stroke-width="14" stroke-linecap="round" stroke-dasharray="${(C * ring).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 75 75)"/><text x="75" y="76" text-anchor="middle" font-size="30" font-weight="800" fill="var(--ink)">${pillsDone}/${pillsTotal}</text><text x="75" y="98" text-anchor="middle" font-size="13" fill="var(--mute)">viên đã uống</text></svg>
      <div class="week">${week.map(w => `<div><i style="--r:${w.r}"></i><span>${'CN T2 T3 T4 T5 T6 T7'.split(' ')[new Date(w.d + 'T00:00').getDay()]}</span></div>`).join('')}</div>
      <p class="note" style="margin:6px 0 0">${streak ? `Giữ đều <b>${streak} ngày</b> liền. ` : ''}Thói quen hình thành khi gắn viên uống với một việc cố định: sau bữa sáng, trước khi đánh răng tối.</p>
    </div>
    ${sc.meds.filter(m => m.hi).map(m => `<div class="alert r"><b>${esc(m.n)}</b><br><span class="note">${esc(m.note)}</span></div>`).join('')}
    ${sc.pl.warn.filter(w => w.hi).map(w => `<div class="alert r"><b>${esc(w.t)}</b><br><span class="note">${esc(w.d)}</span></div>`).join('')}
    ${due.map(x => `<div class="alert ${x.hi ? 'r' : 'o'}"><b>${esc(x.b.name)}</b> · đã dùng ${x.used} ngày<br><span class="note">${esc(x.msg)} (${esc(x.src)})</span></div>`).join('')}
    ${labsDue.map(x => `<div class="alert g"><b>Xét nghiệm ${esc(LAB[x.k].n)}</b> ${x.days < 0 ? 'đã quá hạn ' + (-x.days) + ' ngày' : 'còn ' + x.days + ' ngày'} (${esc(x.date)})<br><span class="note">Chuẩn bị: ${esc(LAB[x.k].prep)}</span></div>`).join('')}${labsDue.length ? '<div class="row" style="margin:-4px 0 10px"><button class="btn sm" data-hdx="pyc">Lập phiếu yêu cầu xét nghiệm để mang đi</button></div>' : ''}
    ${stock.map(x => `<div class="alert o"><b>Sắp hết ${esc(x.b.name)}</b>: còn khoảng ${x.days} ngày.</div>`).join('')}
    ${buy.length ? `<div class="card plain" style="margin-top:10px"><h3>Nên cân nhắc bổ sung</h3>${buy.slice(0, 3).map(x => `<p class="note" style="margin:6px 0"><b>${esc(x.n)}</b>: ${esc(x.tip)}</p>`).join('')}<button class="btn ghost sm" data-t="tu">Xem trong Tủ vi chất</button></div>` : ''}
   </aside>
  </div>`;
  v.querySelectorAll('[data-rk]').forEach(el => el.onclick = () => { const k = el.dataset.rk; L[k] = !L[k]; if (!L[k]) delete L[k]; save(); vToday(v); });
  v.querySelectorAll('[data-k]').forEach(el => el.onclick = () => { const k = el.dataset.k, it = sc.items.find(i => key(i) === k), was = L[k];
    if (was) { if (it && it.bottle && was !== 'skip') it.bottle.count += it.n; delete L[k]; }
    else { L[k] = it ? nm : true; if (it && it.bottle) it.bottle.count = Math.max(0, it.bottle.count - it.n); }
    save(); vToday(v); });
  v.querySelectorAll('[data-skip]').forEach(el => el.onclick = () => { L[el.dataset.skip] = 'skip'; save(); vToday(v); });
  const gb = $('#gban', v); if (gb) gb.onclick = () => { S.seenGuide = 1; save(); vToday(v); };
  const nb = $('#notif', v); if (nb) nb.onclick = () => scheduleNotifs(sc, L, key, $('#notifst', v));
};
const totals = pid => { const p = S.people.find(x => x.id === pid); return p ? plan(p).sup : {}; };
/* ---------- Dữ liệu tri thức ---------- */
let KB = null, CLIPS = [], VIDS = {}, EPI = {}, CODES = {};
const loadData = async () => {
  const [kb, clips, vids] = await Promise.all([
    fetch('data/kb.json').then(r => r.json()),
    fetch('data/clips.json').then(r => r.json()),
    fetch('data/videos.json').then(r => r.json()).catch(() => ({}))
  ]);
  KB = kb; CLIPS = clips; VIDS = vids; CODES = kb.excerptCodes || {};
  kb.episodes.forEach(e => {
    EPI[e.id] = e;
    e._n = norm([e.title, e.subtitle, (e.topics || []).join(' '), e.summary, (e.corePoints || []).map(c => c.text).join(' '), (e.keyPoints || []).join(' ')].join(' '));
    e._t = norm(e.title + ' ' + (e.topics || []).join(' '));
    e._corr = kb.corrections.filter(c => c.episode === e.id);
  });
  clips.forEach(c => { c.ep = c.c.slice(0, 4); c._n = norm(c.t + ' ' + c.s); c._t = norm(c.t); });
};

/* ---------- Tìm kiếm ---------- */
const search = (q, opt = {}) => {
  const terms = norm(q).split(/[\s,.;]+/).filter(t => t.length > 1);
  const phrase = norm(q).trim();
  if (!terms.length) return { eps: [], clips: [] };
  const sc = (n, t) => { let s = 0; terms.forEach(w => { if (n.includes(w)) s += 1; if (t.includes(w)) s += 2; }); if (phrase.length > 3 && n.includes(phrase)) s += 4; if (phrase.length > 3 && t.includes(phrase)) s += 6; return s; };
  const need = Math.max(1, Math.ceil(terms.length * 0.6));
  const hit = (n) => terms.filter(w => n.includes(w)).length >= need;
  const eps = KB.episodes.filter(e => hit(e._n)).map(e => [sc(e._n, e._t), e]).sort((a, b) => b[0] - a[0]).slice(0, opt.ne || 8).map(x => x[1]);
  let cl = CLIPS.filter(c => (!opt.g || c.g === opt.g) && hit(c._n)).map(c => [sc(c._n, c._t), c]).sort((a, b) => b[0] - a[0]).slice(0, opt.nc || 24).map(x => x[1]);
  return { eps, clips: cl };
};

/* ---------- Đọc nhãn: tách văn bản ---------- */
const parseLabel = txt => {
  const lines = txt.split(/\n+/).map(s => s.trim()).filter(Boolean);
  const b = { id: uid(), name: lines[0] || 'Lọ mới', brand: '', serving: '', perServing: 1, count: 60, clear: false, users: {}, ing: [], other: '', certs: '', claims: '' };
  const sv = txt.match(/(serving size|khẩu phần|liều dùng)\s*[:\-]?\s*([^\n]+)/i);
  if (sv) { b.serving = sv[2].trim(); const n = sv[2].match(/(\d+)/); if (n) b.perServing = +n[1]; }
  const ct = txt.match(/(\d+)\s*(viên|capsules|softgels|tablets|caps|gummies)/i); if (ct && (!sv || !sv[0].includes(ct[0]))) b.count = +ct[1];
  const spc = txt.match(/servings per container\s*:?\s*(\d+)|số lần dùng\s*:?\s*(\d+)/i); if (spc) b.count = +(spc[1] || spc[2]) * b.perServing;
  const oth = txt.match(/(other ingredients|thành phần khác|tá dược)\s*[:\-]?\s*([\s\S]+?)(\n\s*\n|$)/i); if (oth) b.other = oth[2].replace(/\n/g, ' ').trim();
  const cm = txt.match(CERT); if (cm) b.certs = cm[0].toUpperCase();
  if (/fda approved|fda chứng nhận|fda phê duyệt/i.test(txt)) b.claims = 'FDA approved';
  const omega = {};
  lines.forEach(l => {
    if (oth && oth[2].includes(l)) return;
    const am = l.match(/([\d.,]+)\s*(mg|mcg|µg|ug|iu|ui|g)\b/i);
    if (/\bepa\b/i.test(l) && am) omega.epa = parseFloat(am[1].replace(',', '.'));
    if (/\bdha\b/i.test(l) && am) omega.dha = parseFloat(am[1].replace(',', '.'));
    if (/total fat|tổng chất béo|total fish oil|fish oil/i.test(l) && am) omega.fat = Math.max(omega.fat || 0, parseFloat(am[1].replace(/[.,](?=\d{3})/g, '').replace(',', '.')) * (/\bg\b/i.test(am[2]) ? 1000 : 1));
    if (/proprietary blend|hỗn hợp độc quyền/i.test(l)) b.blend = true;
    for (const k in NUT) {
      if (k === 'omega3') continue;
      const prev = b.ing.find(i => i.k === k); if (NUT[k].re.test(l) && am && (!prev || (!prev.form && /\(/.test(l)))) { if (prev) b.ing.splice(b.ing.indexOf(prev), 1);
        const f = l.match(/\(([^)]+)\)/); let unit = am[2].toLowerCase().replace('µg', 'mcg').replace('ug', 'mcg').replace('ui', 'iu');
        let amt = parseFloat(am[1].replace(/[.,](?=\d{3})/g, '').replace(',', '.'));
        if (k === 'd3' && unit === 'mcg') { amt = amt * 40; unit = 'iu'; }
        b.ing.push({ k, form: f ? f[1].replace(/^as\s+|^dạng\s+/i, '') : '', amt, unit: unit.toUpperCase() === 'IU' ? 'IU' : unit }); break;
      }
    }
  });
  if (omega.epa || omega.dha) b.ing.push({ k: 'omega3', form: (txt.match(/rTG|re-esterified|ethyl ester|\bEE\b|triglyceride/i) || [''])[0], amt: (omega.epa || 0) + (omega.dha || 0), unit: 'mg', epa: omega.epa || 0, dha: omega.dha || 0, fat: omega.fat || 0 });
  return b;
};

/* ---------- Chấm tiêu chí một lọ ---------- */
const ingDaily = (b, i, perDay) => i.amt * (perDay ?? b.perServing) / (b.perServing || 1);
const evalBottle = b => {
  const C = [], add = (ok, t, d) => C.push({ ok, t, d });
  add(b.serving ? 'ok' : 'bad', 'Ghi rõ khẩu phần', b.serving ? 'Khẩu phần: ' + b.serving + '. Hàm lượng trên nhãn tính cho khẩu phần này, không phải cho một viên.' : 'Chưa thấy khẩu phần (Serving size).');
  const noAmt = b.ing.filter(i => !i.amt);
  add(b.blend ? 'bad' : noAmt.length ? 'warn' : b.ing.length ? 'ok' : 'bad', 'Ghi rõ hàm lượng từng chất', b.blend ? 'Có “proprietary blend”: không biết mỗi chất bao nhiêu.' : b.ing.length ? (noAmt.length ? 'Thiếu hàm lượng: ' + noAmt.map(i => NUT[i.k].n).join(', ') : 'Đủ hàm lượng ' + b.ing.length + ' chất.') : 'Chưa nhận ra hoạt chất nào.');
  const noForm = b.ing.filter(i => !i.form);
  add(!b.ing.length ? 'bad' : noForm.length ? 'warn' : 'ok', 'Ghi tên hoá học, dạng muối', noForm.length ? 'Không ghi dạng: ' + noForm.map(i => NUT[i.k].n).join(', ') : 'Có ghi dạng cho mọi chất.');
  const fr = b.ing.map(i => { const f = (NUT[i.k].forms || []).find(x => x[0].test(i.form || '')); return { i, lv: f ? f[1] : (i.form ? 'mid' : 'warn'), msg: f ? f[2] : (i.form ? 'Dạng ' + i.form : 'Chưa rõ dạng') }; });
  const badF = fr.filter(x => x.lv === 'bad'), midF = fr.filter(x => x.lv !== 'good');
  add(badF.length ? 'bad' : midF.length > fr.length / 2 ? 'warn' : 'ok', 'Dạng hoạt động / đồng phân phù hợp', fr.map(x => NUT[x.i.k].n + ': ' + x.msg).join(' · ') || '—');
  const adds = ADD.filter(a => a.re.test(b.other + ' ' + b.name));
  const villains = adds.filter(a => a.lv === 'bad');
  const softV = adds.filter(a => a.villain && a.lv === 'warn'), warnA = adds.filter(a => a.lv === 'warn');
  add(villains.length ? 'bad' : warnA.length ? 'warn' : 'ok', 'Tá dược sạch (không có 4 “phản diện”)', villains.length ? 'Có: ' + villains.map(a => a.n).join(', ') : softV.length ? 'Có ' + softV.map(a => a.n).join(', ') + ': nên cân nhắc, không bắt buộc loại nếu lọ đạt các tiêu chí khác.' : warnA.length ? 'Không có “phản diện”, có chất nên cân nhắc: ' + warnA.map(a => a.n).join(', ') + '.' : 'Không thấy titan dioxit, BHA/BHT, phẩm màu, đường hoá học.');
  const over = b.ing.filter(i => NUT[i.k].ul && unitOk(i) && ulApplies(i) && i.amt > NUT[i.k].ul);
  add(over.length ? 'bad' : 'ok', 'Mỗi khẩu phần không vượt mức trần y văn (UL)', over.length ? over.map(i => NUT[i.k].n + ' ' + i.amt + ' ' + i.unit + ' > UL ' + NUT[i.k].ul + ' ' + NUT[i.k].u).join('; ') : 'Trong mức trần.');
  const fda = /fda approved/i.test(b.claims);
  add(fda ? 'bad' : b.certs ? 'ok' : 'warn', 'Kiểm định độc lập tra được', fda ? '“FDA approved” trên vi chất là dấu hiệu đáng ngờ: FDA không phê duyệt thực phẩm bổ sung.' : b.certs ? 'Có ' + b.certs + ': hãy tra mã trên danh bạ của tổ chức đó.' : 'Không thấy logo USP/NSF/IFOS.');
  const om = b.ing.find(i => i.k === 'omega3');
  if (om) { const r = om.fat ? (om.epa + om.dha) / om.fat : null; add(r == null ? 'warn' : r >= 0.7 ? 'ok' : r >= 0.3 ? 'warn' : 'bad', 'Omega-3: (EPA+DHA) ÷ tổng, mục tiêu ≥ 0,7', r == null ? 'Thiếu Total Fat / Total Fish Oil để tính. Dùng máy tính omega-3 trong Cẩm nang bên dưới.' : 'Tỉ lệ ' + r.toFixed(2).replace('.', ',') + (r >= 0.7 ? ' (đạt mục tiêu)' : r >= 0.3 ? ' (trên mức tối thiểu 0,3, chưa tới 0,7)' : ' (dưới 0,3)') + (om.epa >= om.dha ? ' · EPA ≥ DHA' : ' · DHA > EPA') + '. Quy ước của chương trình (0091, 0141).'); }
  if (b.ing.some(i => ['d3', 'omega3', 'e', 'a', 'coq10', 'k2'].includes(i.k))) add(b.clear ? 'bad' : 'ok', 'Bao bì chắn sáng', b.clear ? 'Lọ trong suốt: chương trình dặn không mua lọ trong suốt cho D3, dầu.' : 'Không phải lọ trong suốt.');
  const pass = C.filter(c => c.ok === 'ok').length;
  return { C, pass, total: C.length, adds, fr };
};
/* ================= SOI NHÃN ================= */
const SAMPLE_LABEL = `Vitamin D3 + K2 5000 IU
Supplement Facts
Serving Size: 1 Softgel
Servings Per Container: 120
Vitamin D3 (as Cholecalciferol) 125 mcg (5000 IU)
Vitamin K2 (as Menaquinone-7) 100 mcg
Other ingredients: extra virgin olive oil, gelatin, glycerin, sunflower lecithin, BHT
FDA approved · GMP`;
let draft = null;
const vLabel = v => {
  v.innerHTML = `
  <h1>Soi nhãn lọ vi chất</h1>
  <p class="lede">Dán chữ trên mặt sau của lọ (bảng Supplement Facts và Other ingredients), hoặc chụp ảnh nhãn để AI đọc. Ứng dụng chấm theo 7 điểm soi nhãn của chương trình (0122, 0141), dò phụ gia nên cân nhắc và so với mức trần y văn. Bên dưới là <a href="#cam-nang-soi-nhan" data-snj="sn-buoc">Cẩm nang soi nhãn</a>: các bước kiểm tra, tiêu chí, từng vi chất, phụ gia, máy tính omega-3. Thứ tự mua theo ngân sách ở tab <a href="#mua-gi" data-t="mua-gi">Mua gì trước</a>.</p>
  <div class="grid2">
   <div class="card">
     <label for="lbtxt">Chữ trên nhãn</label>
     <textarea id="lbtxt" style="min-height:200px" placeholder="Dán bảng thành phần ở đây"></textarea>
     <div class="row" style="margin-top:10px">
       <button class="btn" id="lbgo">Chấm nhãn</button>
       <button class="btn ghost" id="lbsample">Dùng nhãn mẫu</button>
       <label class="btn ghost" style="margin:0;display:inline-flex;align-items:center" for="lbimg">Chụp / chọn ảnh nhãn</label>
       <input type="file" id="lbimg" accept="image/*" capture="environment" class="hide">
     </div>
     <p class="note" id="lbstat">Đọc ảnh cần AI: trong claude.ai dùng Claude của người xem; ở bản độc lập dùng API key trong tab Kết nối.</p>
     <label class="inl"><input type="checkbox" id="lbclear"> Lọ trong suốt (không chắn sáng)</label>
   </div>
   <div id="lbres"><div class="card plain"><h3>Kết quả sẽ hiện ở đây</h3><p class="note">Bấm “Dùng nhãn mẫu” rồi “Chấm nhãn” để xem ví dụ. Chấm xong có nút đưa lọ vào tủ.</p></div></div>
  </div>
  <div id="sncn"></div>`;
  snGuide($('#sncn', v));
  const lj = $('.lede [data-snj]', v); if (lj) lj.onclick = e => { e.preventDefault(); const d = $('#sn-buoc', v); if (d) d.open = true; const h = $('#cam-nang-soi-nhan', v); if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  $('#lbsample').onclick = () => { $('#lbtxt').value = SAMPLE_LABEL; };
  $('#lbgo').onclick = () => { const t = $('#lbtxt').value.trim(); if (!t) { $('#lbstat').textContent = 'Chưa có chữ trên nhãn.'; return; } draft = parseLabel(t); draft.clear = $('#lbclear').checked; showDraft(); };
  $('#lbimg').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (!aiReady()) { $('#lbstat').textContent = 'Chưa bật AI (tab Kết nối & cài đặt). Hãy dán chữ trên nhãn.'; return; }
    $('#lbstat').textContent = 'AI đang đọc ảnh nhãn…';
    try {
      const r = await aiJSON(`Đọc ảnh nhãn thực phẩm bổ sung. Trả về JSON đúng dạng: {"name":"","brand":"","serving":"","perServing":1,"count":0,"ingredients":[{"key":"một trong ${Object.keys(NUT).join('|')}","form":"dạng hoá học như ghi trên nhãn","amt":0,"unit":"mg|mcg|IU|g","epa":0,"dha":0,"fat":0}],"other":"nguyên văn Other ingredients","certs":"logo kiểm định thấy được","claims":"các tuyên bố như FDA approved"}. Vitamin D đổi sang IU. Chỉ ghi điều thấy trên ảnh, không đoán.`, [f]);
      draft = { id: uid(), name: r.name || 'Lọ mới', brand: r.brand || '', serving: r.serving || '', perServing: +r.perServing || 1, count: +r.count || 60, clear: $('#lbclear').checked, users: {}, ing: (r.ingredients || []).filter(i => NUT[i.key]).map(i => ({ k: i.key, form: i.form || '', amt: +i.amt || 0, unit: i.unit || NUT[i.key].u, epa: +i.epa || 0, dha: +i.dha || 0, fat: +i.fat || 0 })), other: r.other || '', certs: r.certs || '', claims: r.claims || '' };
      $('#lbstat').textContent = 'AI đã đọc xong. Hãy soát lại với nhãn thật.'; showDraft();
    } catch (err) { $('#lbstat').textContent = 'AI chưa đọc được ảnh (' + (err.code || 'lỗi') + '). Hãy dán chữ trên nhãn.'; }
  };
};
const bottleCard = (b, ev, actions) => `
  <div class="card plain">
    <div class="bottle">${jarSVG(ev.pass / ev.total)}
      <div><h3>${esc(b.name)}</h3><div class="note">${esc(b.brand || '')} ${b.serving ? '· khẩu phần ' + esc(b.serving) : ''} · ${esc(b.count)} viên/lọ</div>
      <div class="row" style="margin-top:6px"><span class="score ${ev.pass / ev.total >= .75 ? 'ok' : ev.pass / ev.total >= .5 ? 'warn' : 'bad'}">${ev.pass}/${ev.total}</span><span class="note">tiêu chí đạt</span></div></div>
    </div>
    <ul class="crit">${ev.C.map(c => `<li><span class="ic ${c.ok === 'ok' ? 'ok' : c.ok === 'warn' ? 'warn' : 'bad'}">${c.ok === 'ok' ? '✓' : c.ok === 'warn' ? '!' : '✕'}</span><div><b>${esc(c.t)}</b><br><span class="note">${esc(c.d)}</span></div></li>`).join('')}</ul>
    ${ev.adds.filter(a => a.lv !== 'ok').length ? `<h3 style="margin-top:12px">Phụ gia, tá dược nên cân nhắc</h3>${ev.adds.filter(a => a.lv !== 'ok').map(a => `<div class="corr ${a.lv === 'bad' ? 'hi' : ''}"><b>${esc(a.n)}</b>: ${esc(a.note)}</div>`).join('')}` : ''}
    ${b.ing.length ? `<div class="scroll" style="margin-top:10px"><table><thead><tr><th>Chất</th><th>Dạng</th><th>Mỗi khẩu phần</th><th>Mức trần</th></tr></thead><tbody>${b.ing.map(i => `<tr><td>${esc(NUT[i.k].n)}</td><td>${esc(i.form || '—')}</td><td class="n">${esc(i.amt)} ${esc(i.unit)}</td><td class="n">${NUT[i.k].ul ? esc(NUT[i.k].ul + ' ' + NUT[i.k].u) : '—'}</td></tr>`).join('')}</tbody></table></div>` : ''}
    ${actions || ''}
  </div>`;
const jarSVG = r => `<svg class="jar" viewBox="0 0 54 70" aria-hidden="true"><rect x="12" y="2" width="30" height="10" rx="3" fill="var(--o)"/><rect x="6" y="12" width="42" height="56" rx="9" fill="var(--g2)" stroke="var(--g)" stroke-width="2"/><rect x="6" y="${(12 + 56 * (1 - r)).toFixed(1)}" width="42" height="${(56 * r).toFixed(1)}" rx="9" fill="var(--g)" opacity=".85"/><rect x="11" y="30" width="32" height="18" rx="3" fill="var(--bg)" opacity=".9"/></svg>`;
const showDraft = () => {
  const ev = evalBottle(draft);
  $('#lbres').innerHTML = bottleCard(draft, ev, `<div class="card" style="margin-top:12px"><h3>Đưa vào tủ vi chất</h3>
    <div class="f2"><div><label for="dname">Tên lọ</label><input id="dname" value="${esc(draft.name)}"></div><div><label for="dcount">Số viên trong lọ</label><input id="dcount" type="number" value="${esc(draft.count)}"></div></div>
    <label>Ai bắt đầu dùng lọ này</label>${S.people.map(p => `<label class="inl"><input type="checkbox" data-u="${esc(p.id)}" ${p.id === S.active ? 'checked' : ''}> ${esc(p.name)}</label>`).join('')}
    <div class="row" style="margin-top:10px"><button class="btn" id="dadd">Thêm vào tủ</button></div><p class="note">Số viên mỗi ngày được tính trong Tủ vi chất từ lượng cần mỗi ngày mà người dùng nhập; chưa nhập thì theo khẩu phần trên nhãn.</p></div>`);
  $('#dadd').onclick = () => { draft.name = $('#dname').value; draft.count = +$('#dcount').value || draft.count; document.querySelectorAll('[data-u]').forEach(i => { if (i.checked) { const pp = S.people.find(x => x.id === i.dataset.u); pp.use = pp.use || {}; pp.use[draft.id] = { on: true, start: todayKey() }; } }); S.bottles.push(draft); save(); draft = null; go('tu'); };
};

/* ================= Bản 12: CẨM NANG SOI NHÃN (05/12/2026) =================
   Nội dung theo quan điểm Bs. Phúc (0122, 0141, 0139, 0142, 0091, 0093…) kèm mốc phút,
   có đối chiếu y văn. Chỉ để tham khảo. Ghép vào app.js ngay trước "TỦ VI CHẤT". */
const SN_CLIP = c => { const x = CLIPS.find(k => k.c === c); if (!x || !/^https:\/\//.test(x.u)) return ''; const t = (x.m || '').split(/\s*[–-]\s*/)[0]; return `<a class="play sm" href="${esc(x.u)}" target="_blank" rel="noopener" title="${esc(x.t)}">▶ Số ${esc(+c.slice(0, 4))}, ${esc(t)}</a>`; };
const SN_SRC = cs => cs && cs.length ? `<div class="row snsrc">${cs.map(SN_CLIP).join('')}</div>` : '';

/* 1. Quy trình kiểm tra một lọ (9 bước) */
const SN_STEPS = [
  ['Mặt trước: tìm đúng chữ pháp lý, bỏ qua số to', 'Mặt trước là “lời tỏ tình” của marketing, mặt sau mới là “lời thú tội”. Hàng Mỹ phải có chữ “Dietary Supplement”, hàng châu Âu “Food Supplement”, hàng Việt Nam “Thực phẩm bảo vệ sức khoẻ”. Không có các chữ này thường là hàng nhỏ lẻ, xách tay, thị trường ngách.', ['0142-TD05', '0122-VC04']],
  ['Khẩu phần (Serving Size)', 'Mọi con số trong bảng tính cho một khẩu phần, không phải một viên. “144 mg magie” có thể là cho 3 viên, tức 48 mg mỗi viên.', ['0122-TO01', '0141-TD03']],
  ['Hợp chất hay nguyên tố', 'Số lớn là khối lượng cả hợp chất (muối), số nhỏ là nguyên tố. Lượng cần luôn tính theo nguyên tố: 470 mg magie lactat dihydrat chỉ có khoảng 48 mg magie. Nhãn tốt ghi cả hai; tự kiểm tra con số để đánh giá nhà sản xuất (dùng máy tính nguyên tố bên dưới).', ['0141-TD02', '0118-TD01', '0076-TD01']],
  ['Tên hoá học chuẩn và dạng hoạt chất', 'Hãng tốt ghi tên theo danh pháp quốc tế, cụ thể từng dạng (methylcobalamin, pyridoxal-5-phosphat, magie bisglycinat…). Chỉ ghi “vitamin B6”, “vitamin B12” là dấu hiệu hàng phổ thông. Ghi lẫn chữ và công thức (“Mg L… · 2H₂O”) là dấu hiệu nhà sản xuất kém.', ['0141-TD06', '0139-TD02']],
  ['Hàng trộn: hữu cơ “độn” vô cơ', 'Đọc kỹ ngoặc đơn “(from …)”. Magie hữu cơ có lẫn magie oxit, magie sulfat; canxi hữu cơ có lẫn canxi cacbonat, vỏ sò, xương mà không ghi hàm lượng từng loại là hàng trộn: giá cao, ngấm kém.', ['0122-VC09', '0122-VC10']],
  ['Ô tá dược (Other ingredients)', 'Càng ngắn, càng rõ càng tốt. Dò 4 “phản diện”: titan dioxit (E171), BHA/BHT, phẩm màu, đường hoá học (xem mục Phụ gia). Ô tá dược dài dằng dặc thường là hàng cấp thấp.', ['0122-VC05', '0122-VC06', '0140-TD02']],
  ['Chất “ẩn” và cộng dồn', 'Vitamin D, kẽm, B6, A thường có mặt ở nhiều lọ cùng lúc (viên tổng hợp, viên D3, viên kẽm). Cộng tổng tất cả các lọ rồi so với mức trần. Tab Tủ vi chất làm việc này tự động.', ['0141-VC06']],
  ['Kiểm định độc lập tra được', 'Logo USP, NSF, IFOS, Informed Choice… chỉ có giá trị khi tra được đúng tên sản phẩm trên danh bạ của chính tổ chức đó (usp.org, nsf.org, nutrasource.ca cho IFOS). “FDA approved” trên vi chất là dấu hiệu đáng ngờ vì FDA không phê duyệt thực phẩm bổ sung. Ký hiệu ® và ™ chỉ là nhãn hiệu thương mại, không phải dấu chất lượng.', ['0122-VC07', '0141-TD07']],
  ['Nơi bán, bảo quản, số lô', 'Mua ở nhà thuốc đạt chuẩn hoặc website chính hãng; xem số lô, hạn dùng, tem. Vi chất sợ ánh sáng, ẩm, không khí: không mua lọ trong suốt cho D3 và dầu, không mua hàng bày dưới nắng; viên nén không để tủ lạnh.', ['0122-VC04', '0141-TD08']]
];

/* 2. Bảng tiêu chí đánh giá */
const SN_CRIT = [
  ['Nhãn đủ thông tin', 'Có khẩu phần, hàm lượng từng chất, không “proprietary blend”', 'Thiếu một vài hàm lượng', 'Có “hỗn hợp độc quyền” che hàm lượng'],
  ['Dạng hoạt chất', 'Dạng hữu cơ, chelate, dạng hoạt động ghi rõ', 'Dạng phổ thông nhưng có bằng chứng (cyanocobalamin, axit folic, canxi cacbonat)', 'Dạng kém cho mục đích bổ sung (magie oxit), hoặc hàng trộn không ghi tỉ lệ'],
  ['Liều so với mức trần', 'Trong mức trần y văn (UL), kể cả khi cộng các lọ', 'Gần UL, cần theo dõi', 'Vượt UL mà không có bác sĩ theo dõi'],
  ['Tá dược', 'Ngắn, chỉ tá dược cơ bản', 'Có một chất nên cân nhắc (ví dụ TiO₂ ở lớp bao)', 'Nhiều phẩm màu, đường hoá học, dầu hydro hoá'],
  ['Kiểm định', 'Logo độc lập tra được trên danh bạ', 'Chỉ có GMP, không có logo độc lập', '“FDA approved”, logo lạ không tra được'],
  ['Hãng', 'Nhóm một: tự sản xuất, có bằng sáng chế, thử nghiệm lâm sàng', 'Nhóm hai: thuê gia công, nhãn rõ ràng', 'Nhóm ba: chỉ dán nhãn, nhãn mơ hồ'],
  ['Bao bì, bảo quản', 'Lọ tối, kín, có túi hút ẩm', 'Vỉ nhôm, hộp giấy', 'Lọ trong suốt cho D3, dầu cá; bày dưới nắng']
];

/* 3. Từng vi chất */
const SN_NUT = [
  { k: 'magie', h: 'Magie: “vi chất số một”', tier: 'Nên mua hãng nhóm một (0139)', ul: 'Mức trần 350 mg/ngày từ viên (NIH ODS). Bs. Phúc hay nói 400–600 mg: ý kiến lâm sàng, vượt mức trần cần bác sĩ theo dõi. Người suy thận phải hỏi bác sĩ.',
    forms: [['Magie lactat dihydrat', 'good', 'Loại nền dùng hằng ngày, giá rẻ; hợp chuột rút, mỏi cơ. 470 mg hợp chất ≈ 48 mg magie.'], ['Magie L-threonat', 'good', 'Cho não, giấc ngủ, tâm trạng, kỳ ôn thi. Hàm lượng nguyên tố thấp (2.000 mg ≈ 144 mg magie).'], ['Magie glycinat / bisglycinat, malat, taurat', 'good', 'Magie hữu cơ, dịu dạ dày; glycinat hay dùng cho ngủ, lo âu.'], ['Magie citrat', 'mid', 'Táo bón, làm sạch ruột; theo chương trình dùng từng đợt, không quá khoảng 6 tuần.'], ['Magie oxit', 'bad', 'Ngấm rất ít, chủ yếu nhuận tràng; không dùng để bổ sung.'], ['Magie sulfat', 'bad', 'Còn kém hơn oxit khi uống; hay bị “độn” trong hàng trộn.']],
    tips: ['Bs. Phúc khuyên có sẵn 4 loại và đổi chỗ theo mục đích: lactat cho cơ, threonat cho não, citrat cho ruột.', 'Chia liều; một phần uống khoảng 40 phút trước ngủ.', 'Đổi sang magie hữu cơ mà đi ngoài phân xanh, phân sống: thường do nhu động ruột thay đổi, giảm liều rồi tăng dần (0141-HD03).'],
    yv: 'Dạng hữu cơ nhìn chung hấp thu tốt hơn oxit; bằng chứng riêng cho từng dạng (threonat cho trí nhớ, malat cho mệt mỏi) còn ít.', src: ['0122-VC09', '0141-VC01', '0141-VC02', '0141-TD02'] },
  { k: 'canxi', h: 'Canxi', tier: 'Nhóm hai chọn kỹ vẫn được; có tiền thì nâng lên nhóm một (0139, 0141)', ul: 'Mức trần 2.000–2.500 mg/ngày mọi nguồn; mỗi lần không quá 500 mg nguyên tố.',
    forms: [['Canxi hữu cơ, canxi cacbonat vô định hình', 'good', 'Loại dùng thường xuyên theo chương trình.'], ['Canxi citrat (21% nguyên tố)', 'good', 'Uống lúc nào cũng được, không cần axit dạ dày; hợp người sỏi thận, người lớn tuổi, người dùng thuốc giảm axit.'], ['Canxi cacbonat (40% nguyên tố)', 'mid', 'Rẻ, nhiều nguyên tố nhưng cần axit dạ dày: uống cùng bữa. Người đầy hơi, trào ngược, táo bón khi uống thì đổi loại.'], ['Vỏ sò, vỏ hàu, san hô, bột xương', 'mid', 'Bản chất là cacbonat hoặc phosphat; chỉ dùng khi có kiểm định kim loại nặng (chì).']],
    tips: ['Chia liều nhỏ: 9 giờ sáng, 3 giờ chiều, 9 giờ tối (lịch của chương trình).', 'Canxi hữu cơ có lẫn cacbonat mà không ghi tỉ lệ là hàng trộn.', 'Người cơ địa dị ứng chọn sản phẩm cao cấp, ít tá dược.'],
    yv: 'Y văn: thời điểm trong ngày không quan trọng bằng chia liều ≤ 500 mg. Lo ngại citrat làm tích nhôm chủ yếu ở người suy thận hoặc uống cùng thuốc dạ dày chứa nhôm.', src: ['0122-VC10', '0141-VC04', '0076-TD01', '0088-VC02'] },
  { k: 'd3', h: 'Vitamin D3 (+K2)', tier: 'Nhóm hai của nước phát triển là được (0139)', ul: 'Mức trần 4.000 UI/ngày. 1 mcg = 40 UI. Mục tiêu 50–70 ng/mL là quan điểm chương trình; y văn coi 20–30 ng/mL là đủ.',
    forms: [['Cholecalciferol (D3)', 'good', 'Dạng nên chọn.'], ['Ergocalciferol (D2)', 'mid', 'Kém bền, kém hiệu quả hơn D3.'], ['K2 dạng MK-7 (menaquinone-7)', 'good', 'Thời gian bán huỷ dài; chương trình khuyên mua D3 + K2.'], ['K2 dạng MK-4', 'mid', 'Phải uống nhiều lần trong ngày.']],
    tips: ['Viên nén bền hơn viên dầu; viên dầu ngấm tốt nhưng dễ hỏng, mua về nên để 2–8 °C (theo bác sĩ).', 'Không mua lọ trong suốt; tránh hàng bày dưới nắng.', 'Cộng cả D “ẩn” trong viên tổng hợp, canxi D3.', 'Người dùng thuốc chống đông warfarin không tự dùng K2.'],
    yv: 'Endocrine Society 2024: người khoẻ dưới 75 tuổi không cần xét nghiệm D thường quy.', src: ['0141-TD05', '0139-TD04', '0099-VC02'] },
  { k: 'b', h: 'Vitamin tổng hợp và nhóm B', tier: 'Bắt buộc hãng nhóm một, đọc kỹ dạng (0139, 0141)', ul: 'B6: EFSA 2023 đặt mức trần 12 mg/ngày (Mỹ 100 mg); folic acid 1.000 mcg; niacin 35 mg (nicotinamid khác niacin).',
    forms: [['B1: thiamin pyrophosphat (TPP), benfotiamin', 'good', 'TPP dùng thường; benfotiamin bác sĩ gợi ý cho người mỡ máu (y văn chủ yếu ở biến chứng thần kinh do đái tháo đường).'], ['B2: riboflavin-5-phosphat (R5P), FAD', 'good', ''], ['B3: nicotinamid', 'good', 'Không gây đỏ bừng như niacin.'], ['B5: D-pantothenat', 'good', 'Dạng nào cũng được, ghi rõ D- tốt hơn.'], ['B6: pyridoxal-5-phosphat (P5P)', 'good', 'Người dùng levodopa phải hỏi bác sĩ thần kinh.'], ['B7: D-biotin', 'good', 'Liều cao làm sai xét nghiệm tuyến giáp, tim: ngưng trước khi lấy máu.'], ['B9: 5-MTHF (L-methylfolat)', 'good', 'Axit folic vẫn có nhiều bằng chứng nhất, vẫn hợp lý.'], ['B12: methylcobalamin, adenosylcobalamin', 'good', 'Cyanocobalamin bền, rẻ, nhiều bằng chứng, vẫn dùng được.']],
    tips: ['Viên tổng hợp nên đủ 13 vitamin; nếu lượng nhóm B trong viên chưa đủ thì mua thêm nhóm B riêng.', 'Chỉ ghi “vitamin B1, B2…” mà không có tên hoá học là hàng phổ thông.', 'Uống buổi sáng.'],
    yv: 'Dạng hoạt động là lựa chọn hợp lý, không bắt buộc với người khoẻ.', src: ['0141-TD06', '0117-TD01', '0141-VC05', '0128-VC02'] },
  { k: 'c', h: 'Vitamin C', tier: 'Nhóm hai được, viên rẻ cũng tốt (0139, 0034)', ul: 'Mức trần 2.000 mg/ngày.',
    forms: [['L-ascorbic acid', 'good', 'Tự nhiên hay tổng hợp đều là một phân tử.'], ['Muối ascorbat (natri, canxi ascorbat)', 'good', 'Dịu dạ dày hơn.'], ['Viên nhai, viên sủi có đường, đường hoá học', 'mid', 'Đường ẩn; viên sủi nhiều natri.']],
    tips: ['Lọ 5.000 đồng và hộp 398.000 đồng: hoạt chất như nhau, khác là tá dược và đường (0034).', 'Bs. Phúc muốn nhãn ghi đủ “L-ascorbic acid”; nhãn thiếu chữ L không có nghĩa là hàng giả.'],
    yv: '', src: ['0034-TD01', '0034-TD02', '0141-TD06'] },
  { k: 'kem', h: 'Kẽm', tier: 'Nên mua hãng nhóm một (0139)', ul: 'Mức trần 40 mg/ngày; thừa kẽm lâu ngày gây thiếu đồng.',
    forms: [['Kẽm gluconat, picolinat, bisglycinat, citrat', 'good', 'Kẽm hữu cơ chương trình ưu tiên.'], ['Kẽm oxit, kẽm sulfat', 'mid', 'Vô cơ, rẻ; sulfat dễ cồn cào dạ dày.']],
    tips: ['Có thể dùng theo đợt; cộng kẽm “ẩn” trong viên tổng hợp.', 'Uống cách canxi, sắt khoảng 2 giờ.'],
    yv: '', src: ['0141-VC06'] },
  { k: 'omega3', h: 'Omega-3', tier: 'Bắt buộc nhóm một, logo kiểm định (0139, 0141)', ul: 'Liều cao EPA + DHA (trên khoảng 2–3 g/ngày) chỉ dùng khi bác sĩ chỉ định; người dùng thuốc chống đông hỏi bác sĩ.',
    forms: [['rTG (re-esterified triglyceride)', 'good', 'Vừa tinh chế vừa chuyển về dạng TG: khó ôi, ngấm tốt. Ưu tiên của chương trình.'], ['EE (ethyl ester)', 'mid', 'Đã tinh chế, khó ôi nhưng ngấm kém hơn; nên uống cùng bữa có chất béo.'], ['TG tự nhiên', 'mid', 'Dễ ngấm nhưng tỉ lệ EPA + DHA thường ≤ 0,3, dễ ôi, nhiều tạp chất.']],
    tips: ['Bốn bước: hãng nhóm một → logo kiểm định độc lập tra được → tính (EPA + DHA) ÷ tổng → dạng rTG.', 'Mỡ máu, gan, tim: chương trình ưu tiên EPA ≥ DHA.', 'Viên có mùi ôi, tanh mạnh là dầu đã oxy hoá.', 'Dùng máy tính omega-3 bên dưới.'],
    yv: 'Phép chia cho biết độ cô đặc; hiệu quả còn tuỳ tổng EPA + DHA mỗi ngày. Các ngưỡng 0,3 – 0,5 – 0,7 là quy ước của chương trình. Chuẩn ngành còn xét chỉ số oxy hoá (TOTOX) và kim loại nặng.', src: ['0141-TD07', '0091-TD01', '0142-MH03', '0137-VC02'] },
  { k: 'nangcap', h: 'Nhóm nâng cấp (chỉ khi nền đã đủ)', tier: 'Sau bảy nhóm cơ bản (0133)', ul: '',
    forms: [['Sắt bisglycinat', 'good', 'Chỉ bổ sung khi xét nghiệm (ferritin, sắt, CRP) cho thấy thiếu; dễ ngộ độc ở trẻ.'], ['CoQ10: ubiquinone / ubiquinol', 'good', 'Ubiquinone đủ nếu ruột khoẻ; ubiquinol cho người lớn tuổi, ruột kém (đừng “ném tiền qua cửa sổ”).'], ['Creatine monohydrate', 'good', 'Đi cùng tập kháng lực; làm creatinin máu tăng nhẹ.'], ['NAC (N-acetyl-L-cystein)', 'good', 'Tên ghi đủ chữ L, nhóm cao cấp, kiểm định độc lập, lọ tối.'], ['NMN, NR', 'mid', 'Thị trường “ma trận”: khảo sát 14/22 sản phẩm dưới 1% so với nhãn. Không cần thiết khi chưa đủ nền.'], ['Silic, bo', 'mid', 'Silic nguồn tự nhiên, bo hữu cơ; dùng theo nhãn, không hiệu quả thì dừng.']],
    tips: ['Mỗi lần chỉ thêm một thứ, theo dõi 4–8 tuần (lộ trình 12 tuần của chương trình).'],
    yv: '', src: ['0105-VC05', '0137-VC03', '0136-VC01', '0140-TD06', '0139-TD06', '0133-VC07'] }
];

/* 4. Phụ gia, tá dược */
const SN_ADD = [
  ['avoid', 'Nên tránh khi có lựa chọn khác', [
    ['Titan dioxit (TiO₂, E171)', 'Chất làm trắng lớp bao viên canxi, magie. Xem khung cân nhắc bên dưới: không phải lúc nào cũng tránh được.'],
    ['BHA (E320), BHT (E321)', 'Chất chống oxy hoá tổng hợp, hay gặp ở viên vitamin A, D, dầu. Thay thế tốt hơn: tocopherol hỗn hợp, chiết xuất hương thảo.'],
    ['Phẩm màu tổng hợp (E102, E110, E129, “FD&C”…)', 'Không có tác dụng gì cho sức khoẻ; EU buộc ghi cảnh báo ảnh hưởng hành vi trẻ em với 6 màu nhóm Southampton.'],
    ['Đường hoá học (sucralose, aspartame, acesulfame K, saccharin)', 'Bs. Phúc: “không phải tránh quá mức” nhưng là dấu hiệu hàng không cao cấp, hay gặp ở kẹo dẻo cho trẻ.'],
    ['Dầu hydro hoá', 'Có thể chứa chất béo trans.']]],
  ['warn', 'Cân nhắc', [
    ['Đường cồn (sorbitol, maltitol, xylitol…)', 'Vẫn có năng lượng; nhiều dễ đầy hơi, nhuận tràng (0018, 0082).'],
    ['Đường, siro glucose (viên dẻo gummy)', '“Đường ẩn”: vài viên mỗi ngày cộng dồn đáng kể.'],
    ['Talc, carrageenan (E407), polysorbate 80', 'Còn tranh luận; ưu tiên sản phẩm không dùng nếu giá tương đương.'],
    ['Đậu nành, lactose, gluten, gelatin cá', 'Chỉ quan trọng với người dị ứng, ăn chay.']]],
  ['ok', 'Thường vô hại (tá dược kỹ thuật)', [
    ['Cellulose vi tinh thể (MCC)', '“Xi măng” kết dính viên canxi, magie.'],
    ['Magie stearat, silic dioxit', '“Dầu nhớt” chống dính khuôn, giữ đúng hàm lượng.'],
    ['Croscarmellose natri', '“Kíp nổ” giúp viên rã trong dạ dày.'],
    ['HPMC (vỏ nang thực vật), gelatin, glycerin, lecithin hướng dương', 'Vỏ nang, chất nhũ hoá thông dụng.'],
    ['Tocopherol hỗn hợp, chiết xuất hương thảo', 'Chống oxy hoá tự nhiên cho dầu, thay cho BHA/BHT.']]]
];

/* 5. Thứ tự ưu tiên theo ngân sách */
const SN_BUDGET = [
  { n: 0, h: 'Chưa có ngân sách', items: ['Ăn đa dạng: rau lá xanh, đậu, hạt (magie); tôm cua cá nhỏ, rau (canxi); cá béo 2 bữa/tuần (omega-3); trứng, gan (B, kẽm).', 'Nắng sáng ngoài trời (nắng không xuyên kính) cho vitamin D.', 'Ngủ đủ, vận động, bớt đường và rượu: “NMN miễn phí” theo lời bác sĩ.'], why: 'Không có tiền thì điều chỉnh lối sống trước (0139); “hiểu biết trước, sản phẩm sau”.', src: ['0139-TD08'] },
  { n: 1, h: 'Chỉ mua được MỘT lọ', items: ['Vitamin nhóm B dạng hoạt động (hãng nhóm một).'], why: 'Bác sĩ nói nếu chỉ chọn một sản phẩm thì chọn nhóm B, vì canxi còn vay được từ xương, magie và D còn “lay lắt” từ ăn và nắng (0141).', src: ['0141-VC05'] },
  { n: 2, h: 'Ngân sách hạn chế: bộ khởi đầu', items: ['Magie (lactat dihydrat làm nền; hãng nhóm một).', 'Canxi (hữu cơ hoặc cacbonat vô định hình; nhóm hai chọn kỹ).', 'Vitamin D3 + K2 (nhóm hai của nước phát triển, viên nén).'], why: '“Tam giác vàng” là gợi ý bắt đầu cho người ít tiền (0141, 0093).', src: ['0141-VC05', '0108-VC01'] },
  { n: 3, h: 'Mở rộng bước 1', items: ['Vitamin tổng hợp và/hoặc nhóm B riêng dạng hoạt động.'], why: 'Sau tam giác vàng phải là nhóm B (0141).', src: ['0141-VC05'] },
  { n: 4, h: 'Đủ bảy nhóm nền', items: ['Vitamin C (viên L-ascorbic acid rẻ là đủ).', 'Kẽm hữu cơ (có thể theo đợt).', 'Omega-3 (nhóm một, tỉ lệ ≥ 0,3, mục tiêu 0,7, dạng rTG).'], why: 'Bảy nhóm cơ bản, gom thành 18 sản phẩm (0141).', src: ['0141-MH06', '0141-VC06', '0141-TD07'] },
  { n: 5, h: 'Có điều kiện: nâng chất lượng', items: ['Đổi sang hàng cao cấp theo thứ tự: omega-3 → magie → nhóm B → kẽm → canxi sau cùng.', 'Magie: có đủ 4 loại để đổi theo mục đích. Canxi: thêm canxi citrat.'], why: 'Thứ tự “nâng cấp” ở số 122: omega-3 trước vì mua sai thì uống mà hiệu quả thấp; canxi nâng sau vì dễ mua, có nguồn ăn và vay được từ xương. Số 139: magie, omega-3, nhóm B, kẽm ưu tiên hàng đầu; canxi, D3, C dùng nhóm hai được.', src: ['0122-VC08', '0139-TD04'] },
  { n: 6, h: 'Nâng cấp theo nhu cầu riêng', items: ['K2 riêng, CoQ10, creatine, NAC, chất xơ, silic – bo; sắt chỉ khi xét nghiệm thiếu.'], why: 'Chỉ khi nền đã đủ (0133), mỗi lần thêm một thứ.', src: ['0137-VC03', '0136-VC01', '0105-VC05'] }
];

/* 6. Tỉ lệ nguyên tố gần đúng (% khối lượng) */
const SN_ELEM = [
  ['Magie lactat dihydrat', 'Mg', 10.2], ['Magie L-threonat', 'Mg', 7.2], ['Magie bisglycinat', 'Mg', 14.1], ['Magie citrat (trimagie)', 'Mg', 16.2], ['Magie malat', 'Mg', 15.5], ['Magie taurat', 'Mg', 8.9], ['Magie oxit', 'Mg', 60.3], ['Magie clorua hexahydrat', 'Mg', 12.0],
  ['Canxi cacbonat', 'Ca', 40.0], ['Canxi citrat (tetrahydrat)', 'Ca', 21.1], ['Canxi lactat', 'Ca', 13.0], ['Canxi gluconat', 'Ca', 9.3],
  ['Kẽm gluconat', 'Zn', 14.3], ['Kẽm picolinat', 'Zn', 20.0], ['Kẽm bisglycinat', 'Zn', 27.0], ['Kẽm citrat', 'Zn', 31.0], ['Kẽm sulfat monohydrat', 'Zn', 36.4], ['Kẽm oxit', 'Zn', 80.3],
  ['Sắt bisglycinat', 'Fe', 20.0], ['Sắt fumarat', 'Fe', 32.9], ['Sắt sulfat heptahydrat', 'Fe', 20.1], ['Sắt gluconat', 'Fe', 12.0]
];

const snOmegaTier = r => r >= .9 ? ['ok', 'Rất tốt (≥ 0,9)'] : r >= .7 ? ['ok', 'Tốt: đạt mục tiêu 0,7 của chương trình'] : r >= .6 ? ['warn', 'Khá (0,6): bắt đầu cải thiện nhiều bệnh theo bác sĩ'] : r >= .5 ? ['warn', 'Trung bình (0,5)'] : r >= .3 ? ['warn', 'Tối thiểu (0,3): dầu cá tự nhiên tốt nhất chỉ tới mức này'] : ['bad', 'Dưới 0,3: tạp chất và axit béo không quan trọng còn nhiều; uống thử và theo dõi'];
const fmtVN = (x, d = 2) => (+x).toFixed(d).replace('.', ',');

const snGuide = box => {
  const PUB = !!window.MH_PUBLIC;
  box.innerHTML = `
  <h2 id="cam-nang-soi-nhan" style="margin-top:28px">Cẩm nang soi nhãn: kiểm tra, tìm hiểu và đánh giá</h2>
  <p class="note">Tổng hợp theo quan điểm Bs. Trần Văn Phúc trên chương trình (chủ yếu các số 122, 141, 139, 142, 91), có ghi chú đối chiếu y văn. Chỉ để tham khảo, không thay lời khuyên của bác sĩ điều trị; người có bệnh nền, đang dùng thuốc, mang thai hãy hỏi bác sĩ trước khi dùng. Bấm ▶ để nghe đúng đoạn bác sĩ nói.</p>
  <div class="chips sntoc">${[['sn-buoc', '1. Các bước kiểm tra'], ['sn-tieuchi', '2. Tiêu chí đánh giá'], ['sn-tim', '3. Tìm hiểu về hãng'], ['sn-vichat', '4. Từng vi chất, dạng hoạt chất'], ['sn-phugia', '5. Phụ gia nên tránh'], ['sn-omega', '6. Tính % omega-3'], ['sn-nguyento', '7. Đổi hợp chất ra nguyên tố']].map(([id, t]) => `<a class="chip sm" href="#${id}" data-snj="${id}">${t}</a>`).join('')}</div>

  <details id="sn-buoc" open><summary>1. Chín bước kiểm tra một lọ vi chất</summary>
   <ol class="snsteps">${SN_STEPS.map(([h, d, s]) => `<li><b>${esc(h)}</b><p class="note">${esc(d)}</p>${SN_SRC(s)}</li>`).join('')}</ol>
  </details>

  <details id="sn-tieuchi"><summary>2. Tiêu chí đánh giá: đạt, cân nhắc, loại</summary>
   <div class="scroll"><table class="sntbl"><thead><tr><th>Tiêu chí</th><th class="ok">✓ Đạt</th><th class="warn">! Cân nhắc</th><th class="bad">✕ Loại</th></tr></thead><tbody>${SN_CRIT.map(r => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join('')}</tbody></table></div>
   <p class="note">Cách dùng: một ô “Loại” ở các dòng Nhãn, Liều, Kiểm định là đủ để bỏ qua sản phẩm. Ô “Cân nhắc” thì so với sản phẩm khác cùng giá: lọ đạt nhiều tiêu chí quan trọng hơn vẫn đáng mua. Ô chấm nhãn ở trên chấm tự động các tiêu chí này.</p>
  </details>

  <details id="sn-tim"><summary>3. Tìm hiểu về hãng: ba nhóm và ba câu hỏi</summary>
   <div class="grid3 snfam">
    <div class="card plain"><h3>Nhóm một: cao cấp</h3><p class="note">Tự sản xuất, có trang trại nguyên liệu, bằng sáng chế, thử nghiệm lâm sàng. Bán ở nhà thuốc đạt chuẩn, website chính hãng. Nhãn ghi tên hoá học cụ thể, tá dược rất ngắn.</p></div>
    <div class="card plain"><h3>Nhóm hai: thương mại</h3><p class="note">Thuê nhà máy bên thứ ba gia công. Bán khắp nơi: siêu thị, sàn thương mại điện tử. Có hàng rẻ mà tốt, nhưng phải có kiến thức mới chọn được.</p></div>
    <div class="card plain"><h3>Nhóm ba: “logistics”</h3><p class="note">Mua nguyên liệu thô về dán nhãn, hay trộn hàng rẻ, tá dược dài, nhãn chung chung. Trôi nổi ở mọi nơi.</p></div>
   </div>
   <p><b>Câu hỏi gửi trí tuệ nhân tạo</b> (theo số 122, đã thêm yêu cầu dẫn nguồn):</p>
   <pre class="snprompt" id="snprompt">Tôi đang muốn mua sản phẩm vi chất của hãng "TÊN HÃNG". Bạn hãy đóng vai bên kiểm định độc lập thứ ba, cấm quảng cáo, và làm rõ ba nội dung sau, mỗi ý kèm đường link nguồn:
1. Hãng này tự sản xuất (công ty gốc, nhà máy riêng) hay thuê bên thứ ba sản xuất?
2. Hãng này có bằng sáng chế, công nghệ độc quyền hay nghiên cứu thử nghiệm lâm sàng trên sản phẩm không?
3. Sản phẩm thuộc phân khúc nào: đại chúng hay tinh khiết cao cấp? Sản phẩm có tên trong danh bạ của USP, NSF hay IFOS không?
Nếu không tìm được thông tin, hãy nói rõ là không tìm được, không suy đoán.</pre>
   <div class="row"><button class="btn sm" id="sncopy">Chép câu hỏi</button><span class="note" id="sncopyst"></span></div>
   <div class="corr"><b>Đối chiếu:</b> trí tuệ nhân tạo có thể bịa; luôn mở đường link để kiểm. Ký hiệu ® và ™ chỉ là nhãn hiệu, không chứng minh chất lượng (Sổ đính chính 0142, nhóm A). Hãng tốt chưa chắc hợp với bạn: còn tuỳ bệnh nền, thuốc đang dùng. Bs. Phúc: “nhóm một chỉ là điều kiện cần, kiến thức mới là điều kiện đủ”.</div>
   ${SN_SRC(['0122-VC02', '0122-VC03', '0142-TD04', '0139-TD04', '0141-TD04'])}
  </details>

  <details id="sn-vichat"><summary>4. Từng vi chất: dạng hoạt chất, ứng dụng, mẹo đọc nhãn</summary>
   <div class="chips" id="snnutchips">${SN_NUT.map((x, i) => `<button class="chip ${i === 0 ? 'on' : ''}" data-snn="${i}">${esc(x.h.split(':')[0])}</button>`).join('')}</div>
   <div id="snnut"></div>
  </details>

  <details id="sn-phugia"><summary>5. Phụ gia, tá dược: nên tránh, cân nhắc, vô hại</summary>
   ${SN_ADD.map(([lv, h, arr]) => `<h3 class="snadd ${lv}">${esc(h)}</h3><ul class="snlist">${arr.map(([a, b]) => `<li><b>${esc(a)}</b>: ${esc(b)}</li>`).join('')}</ul>`).join('')}
   <div class="card plain sntio2"><h3>Titan dioxit (E171): biết rủi ro, nhưng không cần cực đoan</h3>
    <p><b>Vì sao bị cảnh báo:</b> năm 2021 EFSA không còn coi E171 là an toàn khi làm phụ gia thực phẩm, vì chưa loại trừ được nguy cơ độc tính gen; EU cấm trong thực phẩm từ 2022, gồm cả thực phẩm bổ sung bán tại EU. Bs. Phúc xếp nó vào 4 “phản diện” của ô tá dược (0122).</p>
    <p><b>Mặt bên kia:</b> EU vẫn cho phép TiO₂ trong thuốc vì chưa có chất thay thế tương đương (Uỷ ban châu Âu xác nhận lại năm 2025); Mỹ vẫn cho phép trong thực phẩm ở mức ≤ 1% khối lượng. Lượng trong lớp bao một viên rất nhỏ so với tổng phơi nhiễm từ kẹo, bánh, kem đánh răng.</p>
    <p><b>Cách quyết định:</b> có hai lọ tương đương thì chọn lọ không có TiO₂. Nhưng nếu lọ phù hợp nhất mà bạn mua được (đúng dạng, đủ hàm lượng, có kiểm định, vừa túi tiền) chỉ có TiO₂ ở lớp bao, vẫn có thể dùng: lợi ích của việc bù thiếu vi chất thường lớn hơn nguy cơ từ lượng phụ gia rất nhỏ này. Thuốc bác sĩ kê có TiO₂ thì không tự ý bỏ thuốc.</p>
    <p class="note">Nguồn: EFSA Journal 2021;19(5):6585; Quy định (EU) 2022/63; EMA và Uỷ ban châu Âu về TiO₂ trong thuốc (2024–2025); FDA 21 CFR 73.575.</p>
   </div>
   ${SN_SRC(['0122-VC05', '0122-VC06', '0140-TD02'])}
  </details>

  <details id="sn-omega"><summary>6. Tính % tinh khiết omega-3 (EPA + DHA ÷ tổng)</summary>
   <p class="note">Một nhãn omega-3 đầy đủ có năm con số lồng nhau, từ nhỏ đến lớn: <b>DHA</b> &lt; <b>DHA + EPA</b> &lt; <b>tổng omega-3</b> (Total Omega-3) &lt; <b>tổng dầu cá</b> (Total Fish Oil) &lt; <b>tổng chất béo</b> (Total Fat). Lỗi hay gặp nhất là chia cho tổng omega-3: con số đẹp nhưng sai.</p>
   <div class="grid2">
    <div class="card">
     <div class="f2"><div><label for="om-epa">EPA (mg)</label><input id="om-epa" type="number" inputmode="decimal" placeholder="690"></div><div><label for="om-dha">DHA (mg)</label><input id="om-dha" type="number" inputmode="decimal" placeholder="310"></div></div>
     <div class="f2"><div><label for="om-o3">Tổng omega-3 (không bắt buộc)</label><input id="om-o3" type="number" inputmode="decimal" placeholder="1055"></div><div><label for="om-fo">Total Fish Oil (mg)</label><input id="om-fo" type="number" inputmode="decimal" placeholder="1250"></div></div>
     <div class="f2"><div><label for="om-fat">Total Fat</label><input id="om-fat" type="number" inputmode="decimal" placeholder="1.5"></div><div><label for="om-fatu">Đơn vị Total Fat</label><select id="om-fatu"><option value="g">g</option><option value="mg">mg</option></select></div></div>
     <label for="om-org">Nguồn gốc</label><select id="om-org"><option value="us">Mỹ (Dietary Supplement)</option><option value="eu">Châu Âu (Food Supplement)</option><option value="khac">Khác</option></select>
     <div class="row" style="margin-top:10px"><button class="btn" id="om-go">Tính</button><button class="btn ghost" id="om-ex">Ví dụ của số 142</button></div>
    </div>
    <div id="om-res" class="card plain"><h3>Kết quả</h3><p class="note">Nhập số trên nhãn rồi bấm Tính.</p></div>
   </div>
   <ul class="snlist">
    <li><b>Hàng Mỹ:</b> bắt buộc có Total Fat → công thức “phổ biến” (EPA + DHA) ÷ Total Fat. Nếu nhãn có thêm Total Fish Oil thì dùng công thức “chính xác” (EPA + DHA) ÷ Total Fish Oil.</li>
    <li><b>Hàng châu Âu:</b> dùng (EPA + DHA) ÷ Total Fish Oil; Total Fat chỉ để tham khảo.</li>
    <li><b>Total Fat được làm tròn</b> (Mỹ theo bậc 0,5 g; châu Âu một số thập phân) nên phép chia cho Total Fat chỉ là tương đối. Total Fat nhỏ hơn hẳn Total Fish Oil là nhãn có vấn đề.</li>
    <li><b>Thang của chương trình:</b> ≥ 0,3 tối thiểu · 0,5 · 0,6 cải thiện nhiều bệnh · 0,7 mục tiêu cho người Việt · 0,9 rất tốt.</li>
   </ul>
   <div class="corr"><b>Đối chiếu:</b> tỉ lệ cho biết độ cô đặc. Hiệu quả còn phụ thuộc tổng EPA + DHA bạn uống mỗi ngày (số viên × EPA + DHA mỗi viên) và độ tươi của dầu. Các ngưỡng là quy ước riêng của chương trình (Sổ đính chính 0091, nhóm C). Quy định ghi nhãn thực tế mềm hơn lời bác sĩ: Mỹ ghi Total Fat khi có lượng đáng kể, EU không bắt buộc ghi Total Fish Oil (0142, nhóm B).</div>
   ${SN_SRC(['0091-TD02', '0142-MH02', '0142-MH03', '0142-TD06', '0142-TD03', '0093-TD03'])}
  </details>

  <details id="sn-nguyento"><summary>7. Đổi hợp chất ra nguyên tố</summary>
   <p class="note">Dùng khi nhãn chỉ ghi khối lượng hợp chất. Tỉ lệ là gần đúng theo công thức hoá học; nhãn đã ghi nguyên tố thì lấy số trên nhãn.</p>
   <div class="f2"><div><label for="el-f">Dạng trên nhãn</label><select id="el-f">${SN_ELEM.map((e, i) => `<option value="${i}">${esc(e[0])} (~${fmtVN(e[2], 1)}% ${e[1]})</option>`).join('')}</select></div><div><label for="el-mg">Khối lượng hợp chất mỗi viên (mg)</label><input id="el-mg" type="number" inputmode="decimal" value="470"></div></div>
   <div class="f2"><div><label for="el-n">Số viên mỗi ngày</label><input id="el-n" type="number" value="1" min="1"></div><div><label>&nbsp;</label><div id="el-res" class="alert g" style="margin:0"></div></div></div>
   ${SN_SRC(['0141-TO01', '0122-TO01'])}
  </details>

  <div class="alert g" style="margin-top:16px"><b>Mua gì trước, nâng hạng ra sao?</b> Thứ tự mua theo ngân sách, gợi ý theo tủ của bạn và cách đọc dạng đồng phân khi mua đã chuyển sang tab riêng. <button class="btn sm" data-t="mua-gi">Mở tab Mua gì trước</button></div>`;

  // nhảy tới mục
  box.querySelectorAll('[data-snj]').forEach(a => a.onclick = e => { e.preventDefault(); const d = box.querySelector('#' + a.dataset.snj); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });
  // câu hỏi AI
  $('#sncopy', box).onclick = async () => { try { await navigator.clipboard.writeText($('#snprompt', box).textContent); $('#sncopyst', box).textContent = 'Đã chép. Thay TÊN HÃNG rồi dán vào trợ lý AI.'; } catch (e) { $('#sncopyst', box).textContent = 'Không chép được, hãy bôi đen và chép tay.'; } };
  // từng vi chất
  const LV = { good: ['ok', '✓'], mid: ['warn', '!'], bad: ['bad', '✕'] };
  const showNut = i => {
    const x = SN_NUT[i];
    $('#snnut', box).innerHTML = `<div class="card plain"><h3>${esc(x.h)}</h3><p><span class="sntier">Theo Bs. Phúc: ${esc(x.tier.charAt(0).toLowerCase() + x.tier.slice(1))}</span></p>
      <ul class="crit">${x.forms.map(([f, lv, d]) => `<li><span class="ic ${LV[lv][0]}">${LV[lv][1]}</span><div><b>${esc(f)}</b>${d ? `<br><span class="note">${esc(d)}</span>` : ''}</div></li>`).join('')}</ul>
      ${x.tips.length ? `<h3 style="margin-top:12px">Mẹo đọc nhãn, cách dùng</h3><ul class="snlist">${x.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
      ${x.ul ? `<p class="note"><b>Mức trần, an toàn:</b> ${esc(x.ul)}</p>` : ''}
      ${x.yv ? `<div class="corr"><b>Đối chiếu y văn:</b> ${esc(x.yv)}</div>` : ''}
      ${SN_SRC(x.src)}</div>`;
    box.querySelectorAll('[data-snn]').forEach(b => b.classList.toggle('on', +b.dataset.snn === i));
  };
  box.querySelectorAll('[data-snn]').forEach(b => b.onclick = () => showNut(+b.dataset.snn));
  showNut(0);
  // omega-3
  const num = id => { const v = String($(id, box).value).replace(',', '.').trim(); return v === '' ? null : +v; };
  const omCalc = () => {
    const epa = num('#om-epa') || 0, dha = num('#om-dha') || 0, o3 = num('#om-o3'), fo = num('#om-fo'); let fat = num('#om-fat'); const org = $('#om-org', box).value;
    if (fat != null && $('#om-fatu', box).value === 'g') fat *= 1000;
    const out = $('#om-res', box), s = epa + dha, warn = [];
    if (!s) { out.innerHTML = '<h3>Kết quả</h3><p class="note">Cần ít nhất EPA hoặc DHA.</p>'; return; }
    const rows = [];
    if (fat) rows.push(['(EPA + DHA) ÷ Total Fat', s / fat, org === 'eu' ? 'tham khảo với hàng châu Âu' : 'công thức phổ biến']);
    if (fo) rows.push(['(EPA + DHA) ÷ Total Fish Oil', s / fo, 'công thức chính xác']);
    if (!rows.length) { out.innerHTML = '<h3>Kết quả</h3><p class="note">Nhập Total Fat (hàng Mỹ) hoặc Total Fish Oil (hàng châu Âu) để chia. Không chia cho tổng omega-3.</p>'; return; }
    const main = rows.find(r => /Fish/.test(r[0])) || rows[0];
    if (o3 != null && o3 < s) warn.push('Tổng omega-3 nhỏ hơn EPA + DHA: có lẽ đã chép nhầm dòng (như ví dụ bạn K. ở số 142).');
    if (o3 != null && fo && fo < o3) warn.push('Total Fish Oil nhỏ hơn tổng omega-3: kiểm tra lại nhãn.');
    if (fat && fo && fat < fo * 0.9) warn.push('Total Fat nhỏ hơn hẳn Total Fish Oil: có thể do làm tròn, nếu chênh nhiều là nhãn có vấn đề.');
    if (org === 'us' && !fat) warn.push('Hàng Mỹ thường phải ghi Total Fat; thiếu là điểm trừ.');
    if (org === 'eu' && !fo) warn.push('Hàng châu Âu nên có Total Fish Oil; đang tạm chia cho Total Fat.');
    if (rows.some(r => r[1] > 1)) warn.push('Tỉ lệ vượt 1: chắc chắn có số nhập sai đơn vị (g và mg).');
    const [lv, txt] = snOmegaTier(main[1]);
    const wrong = o3 ? `<p class="note">Nếu chia nhầm cho tổng omega-3 sẽ ra ${fmtVN(s / o3)}: con số “đẹp” nhưng không dùng để đánh giá.</p>` : '';
    out.innerHTML = `<h3>Kết quả</h3>
      <p style="font-size:30px;margin:4px 0"><b>${fmtVN(main[1])}</b> <span class="note">(${fmtVN(main[1] * 100, 0)}%)</span></p>
      <p><span class="sntag ${lv}">${esc(txt)}</span></p>
      <ul class="snlist">${rows.map(r => `<li>${esc(r[0])} = <b>${fmtVN(r[1])}</b> <span class="note">(${esc(r[2])})</span></li>`).join('')}<li>EPA ${epa >= dha ? '≥' : '<'} DHA${epa >= dha ? ': hợp mục tiêu mỡ máu, gan, tim theo chương trình' : ''}.</li><li>EPA + DHA mỗi khẩu phần: <b>${s.toLocaleString('vi-VN')} mg</b>.</li></ul>
      ${wrong}${warn.map(w => `<div class="corr hi">${esc(w)}</div>`).join('')}`;
  };
  $('#om-go', box).onclick = omCalc;
  $('#om-ex', box).onclick = () => { $('#om-epa', box).value = 690; $('#om-dha', box).value = 310; $('#om-o3', box).value = 1055; $('#om-fo', box).value = 1250; $('#om-fat', box).value = 1.5; $('#om-fatu', box).value = 'g'; $('#om-org', box).value = 'us'; omCalc(); };
  // nguyên tố
  const elCalc = () => { const e = SN_ELEM[+$('#el-f', box).value], mg = num('#el-mg') || 0, n = num('#el-n') || 1, per = mg * e[2] / 100; $('#el-res', box).innerHTML = `≈ <b>${fmtVN(per, 0)} mg ${e[1]}</b> mỗi viên · <b>${fmtVN(per * n, 0)} mg</b>/ngày`; };
  ['#el-f', '#el-mg', '#el-n'].forEach(id => $(id, box).oninput = elCalc); elCalc();
};

/* ================= MUA GÌ TRƯỚC (tách khỏi Soi nhãn, bản 17) ================= */
const BUY_ISO = [
  ['Vitamin E', 'Ưu tiên "d-alpha-tocopherol" (dạng tự nhiên, RRR). "dl-alpha-tocopherol" là dạng tổng hợp (all-rac), chỉ một phần tám dạng trong đó giống dạng tự nhiên nên cần lượng nhiều hơn cho cùng tác dụng. Không có dạng nào "độc" ở mức thường dùng.', ['0144-TD02']],
  ['Vitamin C', '"L-ascorbic acid" chính là vitamin C cơ thể dùng. Chữ L ở đây là cấu hình phân tử, không có nghĩa là "kém" hay "quay trái".', ['0144-TD02']],
  ['Folat (B9)', '"L-methylfolate", "(6S)-5-MTHF" hay "L-5-MTHF" là dạng hoạt động; "folic acid" là dạng tổng hợp phải chuyển hoá. Cả hai đều dùng được; người có biến thể MTHFR hay được khuyên dạng hoạt động.', ['0144-TD02']],
  ['Vitamin B5', '"D-pantothenat" (calci D-pantothenat) là dạng có tác dụng; "DL-panthenol" là hỗn hợp, chỉ nửa có tác dụng.', ['0144-TD02']],
  ['Thuốc', 'Một số thuốc là một đồng phân tinh khiết (ví dụ esomeprazol, levocetirizin, levodopa). Đổi giữa dạng hỗn hợp và dạng tinh khiết là việc của bác sĩ, dược sĩ; không tự đổi. Bài học thalidomide cho thấy vì sao ngành dược chuyển dần sang một đồng phân.', ['0144-LS04']]
];
const vBuy = v => {
  const p = P(), buy = buyHints(p), pl = plan(p);
  v.innerHTML = `
  <h1>Mua gì trước</h1>
  <p class="lede">Ba câu hỏi trước khi mua một lọ vi chất: tủ nhà mình đang thiếu nhóm nào, ngân sách cho phép tới đâu, và mua dạng nào cho đúng. Thứ tự dưới đây là quan điểm của chương trình (chủ yếu các số 122, 139, 141, 144), có đối chiếu y văn; chỉ để tham khảo, không thay lời khuyên của bác sĩ điều trị.</p>
  <div class="chips sntoc">${[['mg-tu', '1. Tủ của bạn còn thiếu'], ['mg-ngansach', '2. Theo ngân sách'], ['mg-dongphan', '3. Đọc đúng dạng khi mua'], ['mg-hang', '4. Chọn hãng, nơi mua']].map(([id, t]) => `<a class="chip sm" href="#${id}" data-mgj="${id}">${t}</a>`).join('')}</div>

  <section id="mg-tu" class="card" style="margin-top:14px"><h2 style="margin-top:0">1. Tủ của ${esc(p.name)} còn thiếu nhóm nào</h2>
   <div class="kpis">${Object.entries(GROUPS7).map(([g, n]) => { const has = Object.keys(pl.sup).some(k => NUT[k].group === +g); return `<div class="kpi"><b class="${has ? 'ok' : 'note'}">${has ? '✓' : '○'}</b><span>${esc(n)}</span></div>`; }).join('')}</div>
   ${buy.length ? `<p class="note">Theo thứ tự ưu tiên của chương trình: tam giác vàng magie – canxi – D3 trước, rồi nhóm B, C, kẽm, omega-3 (0122, 0141).</p>${buy.map((x, n) => `<p style="margin:8px 0"><b>${n + 1}. ${esc(x.n)}</b><br><span class="note">${esc(x.tip)}</span></p>`).join('')}` : '<div class="alert g">Tủ đã đủ bảy nhóm nền. Bước tiếp theo là nâng chất lượng (mức 5 ở mục 2), không phải mua thêm.</div>'}
   <div class="row" style="margin-top:8px"><button class="btn ghost sm" data-t="tu">Mở Tủ vi chất</button><button class="btn ghost sm" data-t="soi-nhan">Soi nhãn trước khi mua</button></div>
   ${/levodopa|warfarin/i.test(p.meds || '') || (S.labs[p.id] || []).some(l => l.k === 'egfr' && l.v < 60) ? '<div class="alert r"><b>Cần bác sĩ duyệt trước khi mua thêm:</b> đang dùng thuốc hoặc có chỉ số thận thuộc nhóm rủi ro cao.</div>' : ''}
  </section>

  <section id="mg-ngansach" class="card" style="margin-top:14px"><h2 style="margin-top:0">2. Mua gì trước khi tài chính hạn chế, mở rộng ra sao</h2>
   <p class="note">Kéo thanh để chọn mức ngân sách; danh sách cộng dồn từ trên xuống (riêng mức 1 là lựa chọn khi chỉ mua được một lọ; từ mức 2 trở đi nhóm B vào ở mức 3). Thứ tự “mua gì trước” (0141) khác với thứ tự “nâng hạng chất lượng” (0122): mức 5 nói về việc đổi sang hàng tốt hơn.</p>
   <label for="bg-r">Mức ngân sách: <b id="bg-l"></b></label><input type="range" id="bg-r" min="0" max="6" value="2" style="width:100%">
   <div id="bg-out"></div>
   <div class="corr"><b>Đối chiếu:</b> người ăn uống đủ chất, khoẻ mạnh có thể không cần bổ sung nhiều. Nên xét nghiệm trước khi bổ sung sắt, vitamin D liều cao. Thứ tự trên là quan điểm của chương trình, không phải khuyến cáo của hội chuyên môn.</div>
  </section>

  <section id="mg-dongphan" class="card" style="margin-top:14px"><h2 style="margin-top:0">3. Đọc đúng dạng khi mua: “quay trái hay quay phải” (số 144)</h2>
   <p class="note">Nhiều phân tử có hai dạng như hai bàn tay (đồng phân quang học). Cơ thể là hệ “ổ khoá – chìa khoá” nên thường chỉ nhận đúng một dạng. Lưu ý quan trọng: chữ <b>D/L</b> (hay R/S) trên nhãn là ký hiệu <b>cấu hình</b> phân tử, <b>không</b> phải chiều quay ánh sáng (+)/(−); đừng né một sản phẩm chỉ vì thấy chữ “L”.</p>
   <ul class="snlist">${BUY_ISO.map(([h, d, src]) => `<li><b>${esc(h)}:</b> ${esc(d)}${SN_SRC(src)}</li>`).join('')}</ul>
   <div class="row"><button class="btn sm" data-sim="thutinh">Mô phỏng: hai bàn tay phân tử</button></div>
   <div class="corr"><b>Đối chiếu:</b> trên sóng có chỗ dùng lẫn D/L với chiều quay (+)/(−) (Góp ý số 144). Phần trên viết theo danh pháp IUPAC và NIH ODS (vitamin E, folat).</div>
  </section>

  <section id="mg-hang" class="card" style="margin-top:14px"><h2 style="margin-top:0">4. Chọn hãng, nơi mua</h2>
   <p class="note">Ba nhóm hãng (cao cấp tự sản xuất, thương mại thuê gia công, “logistics” dán nhãn), ba câu hỏi gửi trợ lý AI, chín bước kiểm tra một lọ và máy tính % omega-3 nằm ở tab Soi nhãn lọ.</p>
   <div class="row"><button class="btn ghost sm" data-snt="sn-tim">Ba nhóm hãng, ba câu hỏi</button><button class="btn ghost sm" data-snt="sn-buoc">Chín bước kiểm tra</button><button class="btn ghost sm" data-snt="sn-omega">Tính % omega-3</button></div>
  </section>`;
  const bg = () => { const lv = +$('#bg-r', v).value; $('#bg-l', v).textContent = SN_BUDGET[lv].h;
    $('#bg-out', v).innerHTML = SN_BUDGET.filter(b => b.n <= lv && (lv === 1 || b.n !== 1)).map(b => `<div class="snbud ${b.n === lv ? 'cur' : ''}"><span class="rn">${b.n}</span><div><b>${esc(b.h)}</b><ul class="snlist">${b.items.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="note">${esc(b.why)}</p>${SN_SRC(b.src)}</div></div>`).join(''); };
  $('#bg-r', v).oninput = bg; bg();
  v.querySelectorAll('[data-mgj]').forEach(a => a.onclick = e => { e.preventDefault(); const d = v.querySelector('#' + a.dataset.mgj); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  v.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => openSim(b.dataset.sim));
  v.querySelectorAll('[data-snt]').forEach(b => b.onclick = () => { const id = b.dataset.snt; go('soi-nhan'); setTimeout(() => { const d = document.getElementById(id); if (d) { d.open = true; d.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, 60); });
};

/* ================= TỦ VI CHẤT ================= */
const vCabinet = v => {
  const p = P(), pl = plan(p), buy = buyHints(p), due = dueAlerts(p);
  setTimeout(() => { if (!((S.status || {})[p.id] || []).some(e => e.st === 'truoc') && !v.querySelector('.stban')) { const d = document.createElement('div'); d.className = 'alert g stban'; d.innerHTML = '<b>Trước khi bắt đầu uống:</b> ghi lại tình trạng hiện tại (mệt, ngủ, chuột rút, cân nặng, huyết áp…) để sau 4–8 tuần so sánh xem vi chất có giúp gì không. <button class="btn sm" id="stgo">Ghi tình trạng của tôi</button>'; const h = v.querySelector('h1'); h ? h.after(d) : v.prepend(d); d.querySelector('#stgo').onclick = () => { S.profWho = p.id; S.goStatus = 1; go('ho-so'); }; } }, 0);
  const targetKeys = [...new Set([...Object.keys(p.targets || {}), ...Object.keys(pl.sup)])];
  const addable = Object.keys(NUT).filter(k => !targetKeys.includes(k));
  v.innerHTML = `
  <h1>Tủ vi chất</h1>
  <div class="chips"><span class="note">Xếp lịch cho:</span>${S.people.map(pp => `<button class="chip ${pp.id === p.id ? 'on' : ''}" data-who="${esc(pp.id)}">${esc(pp.name)}</button>`).join('')}</div>
  <p class="lede">Ba bước: tích những lọ đang dùng, nhập lượng cần uống mỗi ngày cho từng chất, ứng dụng đọc thành phần từng lọ để tính số viên, cộng dồn chất trùng giữa các lọ và xếp giờ uống.</p>
  <div class="grid2">
   <div>
    <h2 style="margin-top:0">1 · Lọ đang dùng</h2>
    ${S.bottles.map(b => { const u = p.use[b.id] || {}, ev = evalBottle(b); return `
    <div class="pick ${u.on ? 'on' : ''}">
      <label class="inl" style="margin:0;flex:1"><input type="checkbox" data-on="${esc(b.id)}" ${u.on ? 'checked' : ''}> ${pillSVG(b)} <span><b>${esc(b.name)}</b>${isMulti(b) ? ' <span class="tag t-yvan">Vitamin tổng hợp</span>' : ''}<br><span class="note">${b.ing.map(i => esc(NUT[i.k].n) + ' ' + fmt(perPill(b, i)) + ' ' + esc(i.unit)).join(' · ')} mỗi viên · ${esc(ev.pass)}/${esc(ev.total)} tiêu chí · còn ${esc(b.count)} viên</span></span></label>
      ${u.on ? `<div class="row" style="margin-top:8px;padding-left:30px"><span class="note">Mỗi ngày</span><b style="font-size:20px">${pl.pills[b.id]} viên</b><span class="note">(${esc(pl.why[b.id])})</span>
        <label class="note" style="margin:0;font-weight:500">Tự đặt <input type="number" min="0" style="width:70px;padding:5px" data-man="${esc(b.id)}" value="${esc(u.pills || '')}" placeholder="tự động"></label>
        <label class="note" style="margin:0;font-weight:500">Bắt đầu <input type="date" style="width:150px;padding:5px" data-start="${esc(b.id)}" value="${esc(u.start || todayKey())}"></label></div>` : ''}
    </div>`; }).join('')}
    <div class="row" style="margin-top:10px"><button class="btn" data-t="soi-nhan">+ Soi nhãn, thêm lọ mới</button></div>
   </div>
   <div>
    <h2 style="margin-top:0">2 · Lượng uống mỗi ngày</h2>
    <div class="chips"><button class="chip ${p.calc !== 2 ? 'on' : ''}" data-calc="1">Cách 1: từ số viên ra tổng lượng</button><button class="chip ${p.calc === 2 ? 'on' : ''}" data-calc="2">Cách 2: từ lượng cần ra số viên</button></div>
    <div class="card">
      <p class="note" style="margin-top:0">${p.calc === 2 ? 'Nhập lượng cần mỗi ngày cho từng chất (theo bác sĩ hoặc theo nhãn). Ứng dụng tính ngược số viên ở từng lọ trong tủ; tích lọ muốn dùng.' : 'Đặt số viên mỗi ngày ở từng lọ (cột trái, ô “Tự đặt”). Ứng dụng cộng dồn chất trùng giữa các lọ và so với khuyến nghị cho ' + esc(p.name) + ' (' + esc(p.sex || '') + ', ' + (new Date().getFullYear() - (+p.birth || 1980)) + ' tuổi).'}</p>
      <div class="scroll"><table><thead><tr><th>Chất</th>${p.calc === 2 ? '<th>Cần/ngày</th>' : ''}<th>Tổng từ viên</th><th>Khuyến nghị · mức trần</th><th>Đánh giá</th></tr></thead><tbody>
      ${targetKeys.map(k => { const x = pl.sup[k], t = p.targets?.[k], ul = NUT[k].ul, a = x?.amt || 0, r = RDA(k, p), vd = verdict(k, a, x?.ulAmt || 0, p); return `<tr><td><b>${esc(NUT[k].n)}</b>${x ? `<br><span class="note">${esc(x.from.join(' + '))}</span>` : ''}</td>${p.calc === 2 ? `<td><input type="number" min="0" step="any" data-tg="${esc(k)}" value="${esc(t || '')}" style="width:90px;padding:5px" aria-label="Lượng cần"> <span class="note">${esc(NUT[k].u)}</span></td>` : ''}<td class="n">${fmt(a)} ${esc(NUT[k].u)}${ul ? `<div class="bar"><i class="${(x?.ulAmt || 0) > ul ? 'over' : ''}" style="width:${Math.min(100, (x?.ulAmt || 0) / ul * 100).toFixed(0)}%"></i></div>` : ''}</td><td class="note">${r ? fmt(r) : '—'} · ${ul ? fmt(ul) : 'chưa có'} ${esc(NUT[k].u)}</td><td><span class="verd v-${vd.c}">${vd.t}</span><br><span class="note">${esc(vd.d)}</span></td></tr>`; }).join('') || '<tr><td colspan="5" class="note">Chưa có chất nào. Tích lọ ở cột trái hoặc thêm chất.</td></tr>'}
      </tbody></table></div>
      <div class="row" style="margin-top:8px"><select id="addt" style="width:auto">${addable.map(k => `<option value="${k}">${esc(NUT[k].n)}</option>`).join('')}</select><button class="btn ghost sm" id="addtb">+ Thêm chất${p.calc === 2 ? ' cần tính' : ' để theo dõi'}</button></div>
      <p class="note">Khuyến nghị là tổng nên có mỗi ngày từ ăn uống và viên (RDA/AI người lớn, NIH; omega-3 EPA+DHA theo EFSA), nên viên không cần đủ 100%. Mức trần tính riêng phần từ viên uống. Liều chương trình hay nói (ví dụ magie 400–600 mg) là ý kiến lâm sàng (nhóm D), chỉ để đối chiếu.</p>
    </div>
    ${p.calc === 2 ? `<div class="card" style="margin-top:12px"><h3>Số viên tính ngược ở từng lọ</h3>${reversePlan(p).map(r => `<p style="margin:10px 0 4px"><b>${esc(NUT[r.k].n)} ${fmt(r.t)} ${esc(NUT[r.k].u)}/ngày</b></p>${r.opts.length ? r.opts.map(o => `<label class="inl rv"><input type="checkbox" data-rvon="${esc(o.b.id)}" data-rvn="${o.n}" ${o.on ? 'checked' : ''}> ${pillSVG(o.b)} <span><b>${o.n} viên</b> ${esc(o.b.name)} <span class="note">= ${fmt(o.got)} ${esc(NUT[r.k].u)} (${Math.round(o.got / r.t * 100)}%)${o.extra.length ? ' · kèm ' + esc(o.extra.join(', ')) : ''}</span></span></label>`).join('') : '<p class="note">Trong tủ chưa có lọ nào chứa chất này. Xem gợi ý mua thêm bên dưới.</p>'}`).join('') || '<p class="note">Nhập lượng cần ở bảng trên để xem số viên.</p>'}<p class="note">Tích một lọ để dùng với số viên đã tính; nhiều lọ cùng chứa một chất thì tổng sẽ cộng dồn ở bảng trên.</p></div>` : ''}
    ${pl.warn.map(w => `<div class="alert ${w.hi ? 'r' : 'o'}"><b>${esc(w.t)}</b><br><span class="note">${esc(w.d)}</span></div>`).join('')}
    ${due.map(x => `<div class="alert ${x.hi ? 'r' : 'o'}"><b>${esc(x.b.name)}</b> · đã dùng ${x.used} ngày<br><span class="note">${esc(x.msg)} (${esc(x.src)})</span></div>`).join('')}
    <h2>3 · Lịch uống từ các lọ đã chọn</h2>
    <ul class="tl">${buildSchedule(p).items.map(i => `<li><span class="time">${toHM(i.t)}</span><span class="warn" style="font-weight:700">${i.kind === 's' ? i.n + ' v' : '—'}</span><div class="what"><b>${esc(i.b)}</b><span>${esc(i.d)}</span></div></li>`).join('')}</ul>
    <h2>Còn thiếu nhóm nào</h2>
    <div class="kpis">${Object.entries(GROUPS7).map(([g, n]) => { const has = Object.keys(pl.sup).some(k => NUT[k].group === +g); return `<div class="kpi"><b class="${has ? 'ok' : 'note'}">${has ? '✓' : '○'}</b><span>${esc(n)}</span></div>`; }).join('')}</div>
    ${buy.length ? `<div class="card plain"><h3>Gợi ý mua thêm, theo thứ tự ưu tiên của chương trình</h3><p class="note">Tam giác vàng magie – canxi – D3 trước, rồi nhóm B, C; có điều kiện thì nâng omega-3 (0122, 0141).</p>${buy.map((x, n) => `<p style="margin:8px 0"><b>${n + 1}. ${esc(x.n)}</b><br><span class="note">${esc(x.tip)}</span></p>`).join('')}<button class="btn ghost sm" data-t="soi-nhan">Soi nhãn trước khi mua</button></div>` : '<div class="alert g">Tủ đã đủ bảy nhóm nền.</div>'}
    ${careCard(p)}
    ${/levodopa|warfarin/i.test(p.meds || '') || (S.labs[p.id] || []).some(l => l.k === 'egfr' && l.v < 60) ? '<div class="alert r"><b>Cần bác sĩ duyệt trước khi mua thêm:</b> đang dùng thuốc hoặc có chỉ số thận thuộc nhóm rủi ro cao.</div>' : ''}
   </div>
  </div>`;
  const re = () => { save(); vCabinet(v); };
  v.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.active = b.dataset.who; re(); });
  v.querySelectorAll('[data-on]').forEach(i => i.onchange = () => { const id = i.dataset.on; p.use[id] = p.use[id] || {}; p.use[id].on = i.checked; if (i.checked && !p.use[id].start) p.use[id].start = todayKey(); re(); });
  v.querySelectorAll('[data-man]').forEach(i => i.onchange = () => { p.use[i.dataset.man].pills = +i.value || 0; re(); });
  v.querySelectorAll('[data-start]').forEach(i => i.onchange = () => { p.use[i.dataset.start].start = i.value; re(); });
  v.querySelectorAll('[data-tg]').forEach(i => i.onchange = () => { p.targets[i.dataset.tg] = +i.value || 0; re(); });
  const ab = $('#addtb'); if (ab) ab.onclick = () => { p.targets[$('#addt').value] = 0; p.targets = { ...p.targets }; re(); };
  v.querySelectorAll('[data-calc]').forEach(b => b.onclick = () => { p.calc = +b.dataset.calc; re(); });
  v.querySelectorAll('[data-rvon]').forEach(i => i.onchange = () => { const id = i.dataset.rvon; p.use[id] = p.use[id] || {}; p.use[id].on = i.checked; if (i.checked) { p.use[id].pills = +i.dataset.rvn; if (!p.use[id].start) p.use[id].start = todayKey(); } re(); });
};

/* ================= LỊCH NHẮC ================= */
const vSchedule = v => {
  const p = P(), sc = buildSchedule(p), ld = labDue(p);
  v.innerHTML = `
  <h1>Lịch & thói quen</h1>
  <div class="chips"><span class="note">Lịch của:</span>${S.people.map(pp => `<button class="chip ${pp.id === p.id ? 'on' : ''}" data-who="${esc(pp.id)}">${esc(pp.name)}</button>`).join('')}</div>
  <p class="lede">Giờ uống dựng theo nguyên tắc chương trình: sáng nhóm B, C · sau bữa có dầu D3, K2, omega-3, CoQ10 · canxi 9h – 15h – 21h, mỗi lần ≤ 500 mg · magie ~40 phút trước ngủ · khoáng chất cách xa thuốc tuyến giáp, kháng sinh quinolon. Đổi giờ sinh hoạt là lịch tự đổi theo.</p>
  <div class="grid2">
   <div class="card">
     <h3>Giờ sinh hoạt</h3>
     <div class="f2">
      ${[['wake', 'Thức dậy'], ['b', 'Ăn sáng'], ['l', 'Ăn trưa'], ['d', 'Ăn tối'], ['sleep', 'Đi ngủ']].map(([k, n]) => `<div><label for="s-${k}">${n}</label><input type="time" id="s-${k}" data-p="${k}" value="${esc(p[k])}"></div>`).join('')}
      <div><label for="s-water">Nước mỗi ngày (ml)</label><input type="number" step="250" id="s-water" data-p="water" value="${esc(p.water || 2000)}"></div>
     </div>
     <label for="s-meds">Thuốc đang dùng (để kiểm khoảng cách giờ uống)</label><input id="s-meds" data-p="meds" value="${esc(p.meds || '')}">
     <p class="note">Ứng dụng không khuyên bỏ hay đổi thuốc.</p>
     <h3 style="margin-top:14px">Lịch xét nghiệm lại</h3>
     ${ld.length ? ld.map(x => `<p style="margin:6px 0"><b>${esc(x.date)}</b> · ${esc(LAB[x.k].n)}<br><span class="note">${esc(LAB[x.k].prep)}</span></p>`).join('') : '<p class="note">Chưa có kết quả xét nghiệm nào. Thêm ở tab Xét nghiệm.</p>'}
   </div>
   <div>
     <ul class="tl">${sc.items.map(i => `<li><span class="time">${toHM(i.t)}</span><span class="warn" style="font-weight:700">${i.kind === 's' ? i.n + ' v' : 'Thuốc'}</span><div class="what"><b>${esc(i.b)}</b><span>${esc(i.d)}</span></div></li>`).join('')}</ul>
     <div class="row" style="margin-top:14px"><button class="btn o" id="ics">Tải lịch về điện thoại (.ics)</button><label class="inl"><input type="checkbox" id="icsw" checked> Kèm nhắc uống nước</label><label class="inl"><input type="checkbox" id="icsl" checked> Kèm hẹn xét nghiệm</label></div>
     <p class="note" id="icsst">Mở tệp .ics trên điện thoại để thêm vào Lịch Google / Apple: mỗi lần uống lặp hằng ngày và có chuông; hẹn xét nghiệm nhắc trước một ngày kèm việc cần kiêng.</p>
   </div>
  </div>`;
  v.querySelectorAll('[data-p]').forEach(i => i.onchange = () => { p[i.dataset.p] = i.type === 'number' ? +i.value : i.value; save(); vSchedule(v); });
  v.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.active = b.dataset.who; save(); vSchedule(v); });
  $('#ics').onclick = async () => {
    const d = new Date(), ymd = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
    const clean = s => String(s).replace(/[,;\\]/g, ' ').replace(/\n/g, ' ');
    const ev = sc.items.map(i => ['BEGIN:VEVENT', 'UID:hk-' + p.id + '-' + i.k.replace(/[^a-z0-9]/gi, '') + '@hieukhoe', 'DTSTAMP:' + ymd + 'T000000', 'DTSTART:' + ymd + 'T' + toHM(i.t).replace(':', '') + '00', 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:' + clean(i.kind === 's' ? i.n + ' viên ' + i.b : i.b), 'DESCRIPTION:' + clean(i.d), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + clean(i.b), 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    if ($('#icsw').checked) sc.water.forEach(w => ev.push(['BEGIN:VEVENT', 'UID:hk-' + p.id + '-' + w.k + '@hieukhoe', 'DTSTAMP:' + ymd + 'T000000', 'DTSTART:' + ymd + 'T' + toHM(w.t).replace(':', '') + '00', 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Uống ' + w.ml + ' ml nước', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Uống nước', 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT'].join('\r\n')));
    if ($('#icsl').checked) ld.forEach(x => ev.push(['BEGIN:VEVENT', 'UID:hk-' + p.id + '-lab-' + x.k + '@hieukhoe', 'DTSTAMP:' + ymd + 'T000000', 'DTSTART;VALUE=DATE:' + x.date.replace(/-/g, ''), 'SUMMARY:Xét nghiệm lại ' + clean(LAB[x.k].n), 'DESCRIPTION:' + clean(LAB[x.k].prep), 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Mai xét nghiệm: ' + clean(LAB[x.k].prep), 'TRIGGER:-PT12H', 'END:VALARM', 'END:VEVENT'].join('\r\n')));
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//HieuKhoe//VI', ...ev, 'END:VCALENDAR'].join('\r\n');
    await saveFile('lich-hieu-khoe-' + norm(p.name).replace(/[^a-z0-9]+/g, '-') + '.ics', ics, $('#icsst'));
  };
};
const saveFile = async (filename, data, st) => {
  if (downloads) { try { await downloads.save({ filename, data }); st.textContent = 'Đã gửi tệp ' + filename + ' để lưu.'; return; } catch (e) { if (e.code === 'declined') { st.textContent = 'Đã huỷ lưu tệp.'; return; } } }
  if (typeof data !== 'string') { try { const u = URL.createObjectURL(new Blob([data])); st.innerHTML = 'Bấm để tải: <a download="' + esc(filename) + '" href="' + u + '">' + esc(filename) + '</a>'; } catch (e) { st.textContent = 'Chế độ xem này không tải tệp được.'; } return; }
  st.innerHTML = 'Chế độ xem này không tải tệp được. Chép nội dung dưới đây vào tệp ' + esc(filename) + ':<pre>' + esc(data) + '</pre>';
};

/* ================= XÉT NGHIỆM ================= */
const LAB = {
  vitd: { n: 'Vitamin D 25-OH', u: 'ng/mL', re: /25.?oh|vitamin\s*d|25\(oh\)|calcidiol/i, lo: 20, hi: 100, every: 90, ref: 'Y văn: 20–30 là đủ, < 20 thiếu. Chương trình: 50–70 “lý tưởng” (quan điểm riêng, nhóm C).', prep: 'Không cần nhịn ăn. Uống vitamin D đều như mọi ngày, mang theo lọ đang dùng.' },
  b12: { n: 'Vitamin B12', u: 'pg/mL', re: /b\s?12|cobalamin/i, lo: 200, hi: 900, every: 180, ref: '200–900 thường gặp; 200–300 vùng giáp ranh.', prep: 'Báo bác sĩ nếu đang uống B12 hoặc biotin; biotin liều cao làm sai nhiều xét nghiệm, hỏi bác sĩ về việc ngưng vài ngày trước.' },
  ferritin: { n: 'Ferritin', u: 'ng/mL', re: /ferritin/i, lo: 30, hi: 300, every: 90, ref: 'Đọc theo “bộ tứ sắt + CRP” (0105): ferritin tăng khi viêm.', prep: 'Lấy máu buổi sáng, nhịn ăn; hỏi bác sĩ có ngưng viên sắt 24 giờ trước không; làm kèm CRP.' },
  hba1c: { n: 'HbA1c', u: '%', re: /hba1c|a1c/i, lo: 4, hi: 5.6, every: 90, ref: '< 5,7 bình thường; 5,7–6,4 tiền đái tháo đường; ≥ 6,5 ngưỡng chẩn đoán.', prep: 'Không cần nhịn ăn.' },
  glu: { n: 'Đường huyết đói', u: 'mmol/L', re: /glucose|đường huyết|glu\b/i, lo: 3.9, hi: 5.6, every: 90, ref: '3,9–5,6 bình thường lúc đói.', prep: 'Nhịn ăn 8 giờ, chỉ uống nước lọc; uống thuốc theo dặn của bác sĩ.' },
  ldl: { n: 'LDL-C', u: 'mmol/L', re: /ldl/i, lo: 0, hi: 3.4, every: 180, ref: '< 3,4 với người nguy cơ thấp; mục tiêu tuỳ nguy cơ tim mạch.', prep: 'Nhịn ăn 9–12 giờ; không rượu bia 24–48 giờ trước; uống thuốc mỡ máu như thường lệ.' },
  tg: { n: 'Triglycerid', u: 'mmol/L', re: /triglycerid|\btg\b/i, lo: 0, hi: 1.7, every: 180, ref: '< 1,7.', prep: 'Nhịn ăn 9–12 giờ; không rượu bia 24–48 giờ trước.' },
  hdl: { n: 'HDL-C', u: 'mmol/L', re: /hdl/i, lo: 1.0, hi: 3, every: 180, ref: '> 1,0 (nam), > 1,3 (nữ).', prep: 'Nhịn ăn 9–12 giờ.' },
  alt: { n: 'ALT (GPT)', u: 'U/L', re: /\balt\b|gpt|alat/i, lo: 0, hi: 40, every: 180, ref: '< 40 (nam), < 35 (nữ) tuỳ phòng xét nghiệm.', prep: 'Tránh rượu bia và tập nặng 1–2 ngày trước.' },
  creat: { n: 'Creatinin', u: 'µmol/L', re: /creatinin/i, lo: 50, hi: 110, every: 180, ref: 'So với lần trước: tăng > 20% nên hỏi bác sĩ (0128).', prep: 'Tránh tập nặng 24 giờ, không ăn quá nhiều thịt hôm trước; báo nếu dùng creatine (làm creatinin tăng nhẹ, 0136).' },
  egfr: { n: 'eGFR', u: 'mL/ph/1,73m²', re: /egfr|mức lọc cầu thận/i, lo: 60, hi: 200, every: 180, ref: '< 60: chức năng thận giảm, không tự dùng magie và khoáng chất.', prep: 'Như creatinin.' },
  uric: { n: 'Axit uric', u: 'µmol/L', re: /uric/i, lo: 150, hi: 420, every: 180, ref: '< 420 (nam), < 360 (nữ).', prep: 'Hôm trước tránh rượu bia, nội tạng, hải sản; nhịn ăn 4–8 giờ.' },
  tsh: { n: 'TSH', u: 'mIU/L', re: /tsh/i, lo: 0.4, hi: 4.5, every: 180, ref: '0,4–4,5 thường gặp.', prep: 'Lấy máu buổi sáng; uống levothyroxin sau khi lấy máu; báo nếu uống biotin.' },
  mg: { n: 'Magie máu', u: 'mmol/L', re: /magie|magnesium|\bmg\b/i, lo: 0.7, hi: 1.05, every: 180, ref: 'Dưới 1% magie nằm trong máu: magie máu bình thường chưa loại trừ thiếu (y văn).', prep: 'Không cần nhịn ăn; báo đang uống magie.' },
  ca: { n: 'Canxi máu', u: 'mmol/L', re: /canxi|calcium/i, lo: 2.1, hi: 2.6, every: 180, ref: '2,1–2,6 (canxi toàn phần).', prep: 'Buổi sáng, nhịn ăn càng tốt.' },
  crp: { n: 'CRP', u: 'mg/L', re: /crp/i, lo: 0, hi: 5, every: 180, ref: 'hs-CRP < 1 thấp, 1–3 trung bình, > 3 cao (nguy cơ tim mạch).', prep: 'Tránh làm khi đang ốm cấp.' }
};
const labSeries = (p, k) => (S.labs[p.id] || []).filter(l => l.k === k).sort((a, b) => a.d.localeCompare(b.d));
const labDue = p => Object.keys(LAB).map(k => { const s = labSeries(p, k); if (!s.length) return null; const last = s[s.length - 1]; const dt = new Date(last.d + 'T00:00'); dt.setDate(dt.getDate() + LAB[k].every); const date = dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()); return { k, date, days: Math.round((dt - new Date(todayKey() + 'T00:00')) / 864e5) }; }).filter(Boolean).sort((a, b) => a.days - b.days);
const spark = (s, L) => {
  if (!s.length) return '';
  const W = 220, H = 60, vals = s.map(x => x.v), lo = Math.min(L.lo, ...vals), hi = Math.max(Math.min(L.hi, Math.max(...vals) * 1.5), ...vals), X = i => s.length === 1 ? W / 2 : 8 + i * (W - 16) / (s.length - 1), Y = v => H - 8 - (v - lo) / ((hi - lo) || 1) * (H - 16);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" height="${H}" preserveAspectRatio="none" aria-hidden="true"><rect x="0" y="${Y(Math.min(L.hi, hi)).toFixed(1)}" width="${W}" height="${Math.max(0, Y(Math.max(L.lo, lo)) - Y(Math.min(L.hi, hi))).toFixed(1)}" fill="var(--g2)"/><polyline fill="none" stroke="var(--g)" stroke-width="2.5" points="${s.map((x, i) => X(i).toFixed(1) + ',' + Y(x.v).toFixed(1)).join(' ')}"/>${s.map((x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="4" fill="${x.v < L.lo || x.v > L.hi ? 'var(--o)' : 'var(--g)'}"/>`).join('')}</svg>`;
};
/* ================= NGƯỜI DÙNG CHÍNH & NGƯỜI THÂN ================= */
const ME = () => S.people[0];
const relatives = () => S.people.slice(1);
const relSection = () => {
  const rel = relatives(); if (!rel.length) return '';
  const dk = todayKey(), L = S.logs[dk] = S.logs[dk] || {}, nm = new Date().getHours() * 60 + new Date().getMinutes();
  return `<h2>Nhắc người thân</h2><p class="note">Người thân có ứng dụng riêng; ở đây chỉ để mình nhắc khi ở cạnh.</p><div class="grid3">${rel.map(p => { const sc = buildSchedule(p); const nx = sc.items.filter(i => i.kind === 's' && !L[p.id + '|' + i.k]); const due = nx.filter(i => i.t <= nm + 30); return `<div class="card plain"><h3>${esc(p.name)}</h3>${sc.items.filter(i => i.kind === 's').map(i => { const k = p.id + '|' + i.k; return `<div class="row" style="padding:4px 0;border-bottom:1px dashed var(--line)"><b style="width:52px">${toHM(i.t)}</b><span style="flex:1">${i.n} viên ${esc(i.b)}</span><button class="btn sm ${L[k] ? '' : 'ghost'}" data-rk="${esc(k)}">${L[k] ? '✓ Đã nhắc' : 'Nhắc'}</button></div>`; }).join('') || '<p class="note">Chưa xếp lọ nào.</p>'}${due.length ? `<p class="warn" style="margin:6px 0 0;font-weight:600">${due.length} lần đã đến giờ chưa nhắc</p>` : ''}</div>`; }).join('')}</div>`;
};

/* ================= THƯ VIỆN ĐỌC ================= */
const PUBLIC = !!window.MH_PUBLIC;
let LIB = null, libCache = {}, libView = { mode: 'so', q: '', ep: null, doc: 'dt', code: null, cat: '' };
const gunzipJSON = async url => {
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) { const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')); return JSON.parse(await new Response(s).text()); }
  return JSON.parse(new TextDecoder().decode(buf));
};
const libIndex = async () => LIB || (LIB = await gunzipJSON('lib/index.json'));
const libEp = async id => libCache[id] || (libCache[id] = await gunzipJSON('lib/' + id + '.json'));
const KIND = { cd: 'Chuyên đề', kg: 'Khán giả', mh: 'Minh hoạ – mô phỏng', hs: 'Hồ sơ ẩn danh' };
const CATVN = { 'Am nhac - nghe thuat': 'Âm nhạc – nghệ thuật', 'Benh tat': 'Bệnh tật', 'Cuoc doi bac si': 'Cuộc đời bác sĩ', 'Dong y - duong sinh': 'Đông y – dưỡng sinh', 'Giac ngu': 'Giấc ngủ', 'Giao duc': 'Giáo dục', 'Lich su': 'Lịch sử', 'Ly-hoa-sinh': 'Lý – hoá – sinh', 'Mon an - dinh duong': 'Món ăn – dinh dưỡng', 'Noi tiet - hormone': 'Nội tiết – hormone', 'Tieu dung thong minh': 'Tiêu dùng thông minh', 'Toan': 'Toán', 'Van dong - the duc': 'Vận động – thể dục', 'Van hoc - triet ly': 'Văn học – triết lý', 'Vi chat': 'Vi chất', 'Xet nghiem': 'Xét nghiệm', 'Y te cong dong': 'Y tế cộng đồng', 'Binh luan': 'Bình luận khán giả', 'Hoi dap': 'Hỏi đáp khán giả' };
const ytBase = id => (VIDS[id]?.u || '').replace('youtu.be/', 'www.youtube.com/watch?v=');
const secs = t => { const a = t.split(':').map(Number); return a.length === 3 ? a[0] * 3600 + a[1] * 60 + a[2] : a[0] * 60 + a[1]; };
const mdHTML = (md, epId) => {
  let h = window.marked ? window.marked.parse(md, { mangle: false, headerIds: false }) : '<pre>' + esc(md) + '</pre>';
  h = window.DOMPurify ? window.DOMPurify.sanitize(h) : esc(md);
  const base = ytBase(epId);
  if (base) h = h.replace(/(Thời điểm trong bản ghi:\s*)(\d{1,2}:\d{2}(?::\d{2})?)/g, (m, a, t) => `${a}<a class="play sm" href="${esc(base)}&amp;t=${secs(t)}s" target="_blank" rel="noopener">▶ ${t}</a>`);
  return h;
};
const vLibrary = async v => {
  v.innerHTML = '<h1>Thư viện</h1><p class="loading">Đang mở thư viện…</p>';
  let ix; try { ix = await libIndex(); } catch (e) { v.innerHTML = '<h1>Thư viện</h1><div class="alert r">Chưa mở được thư viện: ' + esc(e.message) + '</div>'; return; }
  const V = libView, cats = [...new Set(ix.ex.filter(x => x.k === 'cd').map(x => x.cat))];
  const modes = [['so', 'Theo số phát sóng'], ['cd', 'Chuyên đề'], ['kg', 'Phản hồi khán giả'], ['mh', 'Minh hoạ – mô phỏng'], ['hs', 'Hồ sơ ẩn danh'], ].concat(PUBLIC ? [] : [['th', 'Tổng hợp']]).concat([['tk', 'Thống kê phát sóng']]).concat(PUBLIC ? [] : [['sl', 'Chỗ chưa rõ [?]']]);
  if (V.ep || V.code) return libReader(v, ix);
  const q = norm(V.q);
  let list = '';
  if (V.mode === 'so') {
    const eps = KB.episodes.filter(e => !q || e._n.includes(q) || e.id.includes(q)).slice().reverse();
    list = `<div class="eplist">${eps.map(e => { const s = ix.eps[e.id] || {}; return `<button class="epi" data-open="${esc(e.id)}"><span class="code">${esc(e.id)}</span><span><b>${esc(e.title)}</b><span class="note">${esc(new Date(e.airDate + 'T00:00').toLocaleDateString('vi-VN'))} · ${PUBLIC ? 'Đối thoại (chép lời)' : 'Đối thoại · Cẩm nang · Góp ý'} · ${s.ex || 0} trích đoạn${s.hs ? ' · ' + s.hs + ' hồ sơ' : ''}</span></span></button>`; }).join('')}</div>`;
  } else if (V.mode === 'tk') { list = durChart();
  } else if (V.mode === 'sl') { list = '<div id="ucbox"></div>';
  } else if (V.mode === 'th') {
    list = `<div class="grid3">${[['tonghop', 'Tri thức tổng hợp', 'Toàn bộ tri thức đã hợp nhất theo chủ đề, 0001–0142.'], ['quandiem', 'Quan điểm cốt lõi của Bs. Phúc', 'Những quan điểm lặp lại qua nhiều số, có nhãn đối chiếu.'], ['viemman', 'Cẩm nang chuyên đề: Viêm mạn tính', 'Cẩm nang chuyên đề tổng hợp từ nhiều số.']].map(([k, n, d]) => `<button class="epi" data-th="${k}" style="display:block;text-align:left"><b>${esc(n)}</b><br><span class="note">${esc(d)}</span></button>`).join('')}</div>`;
  } else {
    const items = ix.ex.filter(x => x.k === V.mode && (!V.cat || x.cat === V.cat) && (!q || norm(x.t + ' ' + x.c).includes(q)));
    list = (V.mode === 'cd' || V.mode === 'kg' ? `<div class="chips"><button class="chip ${!V.cat ? 'on' : ''}" data-cat="">Tất cả</button>${(V.mode === 'cd' ? cats : ['Binh luan', 'Hoi dap']).map(c => `<button class="chip ${V.cat === c ? 'on' : ''}" data-cat="${esc(c)}">${esc(CATVN[c] || c)} · ${ix.ex.filter(x => x.k === V.mode && x.cat === c).length}</button>`).join('')}</div>` : '') +
      (V.mode === 'mh' ? `<div class="alert g simban"><span><b>Phòng mô phỏng:</b> ${SIMS().length} mô phỏng tương tác 2D và 3D giải thích cơ chế (thận giữ nước, vitamin D, canxi, insulin, ti thể, tim, magie, lipoprotein). Bài có nhãn mô phỏng mở được ngay.</span><button class="btn sm" data-t="mo-phong">Vào Phòng mô phỏng</button></div>` : '') +
      `<p class="note">${items.length} bài</p><div class="eplist">${items.slice(0, 300).map(x => { const sm = simFor(x.c); return `<button class="epi" data-code="${esc(x.c)}"><span class="code">${esc(x.c)}</span><span><b>${esc(x.t)}</b><span class="note">${esc(CATVN[x.cat] || x.cat)}${x.moc ? ' · ' + esc(x.moc) : ''}${sm ? ` · <span class="simtag">Mô phỏng ${esc(sm.dim)}</span>` : ''}</span></span></button>`; }).join('')}</div>${items.length > 300 ? '<p class="note">Gõ từ khoá để thu hẹp.</p>' : ''}`;
  }
  v.innerHTML = `<h1>Thư viện</h1>
   <p class="lede">${PUBLIC ? `Vừa nghe vừa đọc: bản chép lời ${KB.episodes.length} số phát sóng (đã biên tập chỉ mục, chia chương theo mốc) và ${ix.ex.length.toLocaleString('vi-VN')} trích đoạn theo chủ đề. Mỗi chương, mỗi đoạn có nút ▶ mở đúng giây trên YouTube; khi không xem được video vẫn có lời để đọc và ghi chép. Cẩm nang do người biên soạn viết lại nằm ở mục <a href="../cam-nang/">Cẩm nang</a> của trang Gieo Mầm Sức Khỏe.` : `Đọc thay vì nghe: ${KB.episodes.length} bản Đối thoại, ${KB.episodes.length} Cẩm nang, ${KB.episodes.length} Góp ý biên tập và ${ix.ex.length.toLocaleString('vi-VN')} bài trích đoạn (chuyên đề, phản hồi khán giả, minh hoạ, hồ sơ ẩn danh). Mỗi chương, mỗi đoạn có nút ▶ mở đúng giây trên YouTube.`}</p>
   <div class="chips">${modes.map(([k, n]) => `<button class="chip ${V.mode === k ? 'on' : ''}" data-mode="${k}">${n}</button>`).join('')}</div>
   ${!['th', 'tk', 'sl'].includes(V.mode) ? `<div class="sbox" style="margin:8px 0 12px"><input id="lq" placeholder="Lọc theo tên, mã số, từ khoá" value="${esc(V.q)}" aria-label="Lọc"></div>` : ''}
   ${list}`;
  v.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { V.mode = b.dataset.mode; V.cat = ''; vLibrary(v); });
  v.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { V.cat = b.dataset.cat; vLibrary(v); });
  v.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { V.ep = b.dataset.open; V.doc = 'dt'; V.code = null; vLibrary(v); window.scrollTo(0, 0); });
  v.querySelectorAll('[data-code]').forEach(b => b.onclick = () => openCode(b.dataset.code));
  v.querySelectorAll('[data-th]').forEach(b => b.onclick = () => { V.code = 'th:' + b.dataset.th; vLibrary(v); window.scrollTo(0, 0); });
  v.querySelectorAll('[data-ep]').forEach(b => b.addEventListener('click', () => { V.ep = b.dataset.ep; V.doc = 'dt'; V.code = null; vLibrary(v); window.scrollTo(0, 0); }));
  if (V.mode === 'sl') vUnclear($('#ucbox'));
  const lq = $('#lq'); if (lq) { lq.oninput = () => { clearTimeout(lq._t); lq._t = setTimeout(() => { V.q = lq.value; vLibrary(v).then(() => { const n = $('#lq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); }, 300); }; }
};
const openCode = code => { libView.code = code; libView.ep = code.slice(0, 4); libView.doc = 'ex'; if (tab !== 'thu-vien') go('thu-vien'); else vLibrary($('#view')); window.scrollTo(0, 0); };
const libReader = async (v, ix) => {
  const V = libView;
  if (V.code && V.code.startsWith('th:')) {
    v.innerHTML = '<p class="loading">Đang mở…</p>';
    const th = libCache.th || (libCache.th = await gunzipJSON('lib/tonghop.json'));
    const md = th[V.code.slice(3)] || '';
    v.innerHTML = `<button class="btn ghost sm" id="back">← Thư viện</button><div class="reader"><nav class="toc" id="toc"></nav><article class="md" id="art">${mdHTML(md, '')}</article></div>`;
    $('#back').onclick = () => { V.code = null; V.ep = null; vLibrary(v); }; buildToc(); return;
  }
  const e = EPI[V.ep]; v.innerHTML = '<p class="loading">Đang mở số ' + esc(V.ep) + '…</p>';
  let b; try { b = await libEp(V.ep); } catch (err) { v.innerHTML = '<div class="alert r">Chưa mở được: ' + esc(err.message) + '</div>'; return; }
  const docs = PUBLIC ? [['dt', 'Đối thoại (chép lời)'], ['ex', 'Trích đoạn (' + b.ex.length + ')']].concat(b.hs.length ? [['hs', 'Hồ sơ ẩn danh (' + b.hs.length + ')']] : []) : [['dt', 'Đối thoại'], ['cn', 'Cẩm nang'], ['gy', 'Góp ý biên tập'], ['ex', 'Trích đoạn (' + b.ex.length + ')']].concat(b.hs.length ? [['hs', 'Hồ sơ ẩn danh (' + b.hs.length + ')']] : []);
  const clipOf = c => CLIPS.find(x => x.c === c);
  let body = '';
  if (V.doc === 'ex' || V.doc === 'hs') {
    const arr = V.doc === 'ex' ? b.ex : b.hs; const cur = arr.find(x => x.c === V.code) || null;
    body = `<div class="reader"><nav class="toc">${arr.map(x => `<a href="#" data-c="${esc(x.c)}" class="${cur && cur.c === x.c ? 'on' : ''}"><b>${esc(x.c.slice(5))}</b> ${esc(x.t)}<span class="note"> · ${esc(KIND[x.k] || '')}</span></a>`).join('')}</nav><article class="md" id="art">${cur ? `<p class="note">${esc(KIND[cur.k])} · ${esc(CATVN[cur.cat] || cur.cat)}${cur.moc ? ' · ' + esc(cur.moc) : ''}</p>${clipOf(cur.c) && /^https:\/\//.test(clipOf(cur.c).u) ? `<p><a class="play" href="${esc(clipOf(cur.c).u)}" target="_blank" rel="noopener">▶ Nghe đoạn này</a></p>` : ''}${simFor(cur.c) ? `<p><button class="btn sm" data-sim="${esc(simFor(cur.c).id)}">Mở mô phỏng tương tác ${esc(simFor(cur.c).dim)}: ${esc(simFor(cur.c).title)}</button></p>` : ''}${mdHTML(cur.md, V.ep)}` : '<p class="note">Chọn một bài ở cột bên.</p>'}</article></div>`;
  } else {
    body = `<div class="reader"><nav class="toc" id="toc"></nav><article class="md" id="art">${b[V.doc] ? mdHTML(V.doc === 'dt' ? applyFixes(V.ep, 'dt', b.dt) : V.doc === 'cn' ? cnNoCafe(b.cn) : b[V.doc], V.ep) : '<p class="note">Số này chưa có bản này.</p>'}</article></div>`;
  }
  v.innerHTML = `<button class="btn ghost sm" id="back">← Thư viện</button>
   <h1 style="margin-top:10px">Số ${esc(V.ep)} · ${esc(e ? e.title : '')}</h1>
   <p class="lede">${e ? esc(new Date(e.airDate + 'T00:00').toLocaleDateString('vi-VN')) : ''} ${VIDS[V.ep] && /^https:\/\//.test(VIDS[V.ep].u) ? `· <a class="play" href="${esc(VIDS[V.ep].u)}" target="_blank" rel="noopener">▶ Cả số trên YouTube</a>` : ''}</p>
   <div class="chips">${docs.map(([k, n]) => `<button class="chip ${V.doc === k ? 'on' : ''}" data-doc="${k}">${n}</button>`).join('')}${PUBLIC ? `<a class="chip" href="../cam-nang/#so-${esc(V.ep)}">Cẩm nang số này ↗</a>` : ''}</div>
   ${PUBLIC && V.doc === 'dt' ? '<div class="alert g">Bản chép lời chương trình, đã biên tập chỉ mục (bỏ từ đệm, chia chương theo mốc, không sửa ý). Tên khán giả viết tắt; liều thuốc, vi chất cụ thể và chi tiết nhận dạng đã được lược. Nghe bản gốc bằng nút ▶ ở từng chương.</div>' : ''}
   ${V.doc === 'gy' ? '<div class="alert o">Góp ý là phần đối chiếu y văn của người biên tập, không phải lời Bs. Phúc.</div>' : ''}
   ${body}`;
  $('#back').onclick = () => { V.ep = null; V.code = null; vLibrary(v); };
  v.querySelectorAll('[data-doc]').forEach(x => x.onclick = () => { V.doc = x.dataset.doc; V.code = null; if (V.doc === 'ex' && b.ex[0]) V.code = b.ex[0].c; if (V.doc === 'hs' && b.hs[0]) V.code = b.hs[0].c; libReader(v, ix); });
  v.querySelectorAll('[data-c]').forEach(x => x.onclick = ev => { ev.preventDefault(); V.code = x.dataset.c; libReader(v, ix); $('#art').scrollIntoView({ block: 'start' }); });
  v.querySelectorAll('[data-sim]').forEach(x => x.onclick = () => openSim(x.dataset.sim));
  if (!(V.doc === 'ex' || V.doc === 'hs')) buildToc();
};
const buildToc = () => {
  const art = $('#art'), toc = $('#toc'); if (!art || !toc) return;
  const hs = [...art.querySelectorAll('h1,h2')]; hs.forEach((h, i) => h.id = 'h' + i);
  toc.innerHTML = hs.map((h, i) => `<a href="#" data-h="${i}" class="${h.tagName === 'H2' ? 'sub' : ''}">${esc(h.textContent)}</a>`).join('') || '<span class="note">Không có mục lục.</span>';
  toc.querySelectorAll('[data-h]').forEach(a => a.onclick = ev => { ev.preventDefault(); $('#h' + a.dataset.h).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
};


/* ================= PHÒNG MÔ PHỎNG ================= */
const SIMS = () => window.HK_SIMS || [];
const SIMSHORT = { omegadoc: 'Đọc nhãn dầu cá', muoian: 'Muối ẩn một ngày', chuky: 'Hormone chu kỳ 28 ngày', creatine: 'Quả pin creatine', thutinh: 'Thủ tính, phân cực', phanhoi: 'Phản hồi dương', bangquang: 'Đau bàng quang', lanhtay: 'Lạnh tay chân', thalas: 'Di truyền thalassemia', soi: 'Sỏi canxi oxalat', mengan: 'Bốn men gan', b12: 'Bốn khâu B12', mgnt: 'Magie nguyên tố', khungan: 'Đồng hồ khung ăn', capdo: 'Năm cấp độ bệnh', goctudo: 'Ba tuyến chống gốc tự do', pellagra: 'Thiếu B3, pellagra', than: 'Thận giữ nước', vitd: 'Vitamin D', canxi: 'Canxi máu', insulin: 'Đường và insulin', tithe: 'Ti thể', tim: 'Tim, điện tâm đồ', mg: 'Magie, kênh ion', lipo: 'Lipoprotein', sot: 'Cơn sốt', sat: 'Bộ tứ sắt', lectin: 'Lectin trong đậu', uric: 'Axit uric, gút', gl: 'GI và GL', diadem: 'Đĩa đệm', goi: 'Khớp gối', nhiptim: 'Nhịp tim khi tập', cortisol: 'Cortisol 24 giờ', thamchieu: 'Khoảng tham chiếu', phu: 'Albumin và phù', daday: 'pH tiêu hoá', nuoc: 'Hai cốc nước', hap: 'Bình nén khí, huyết áp', domo: 'Mỡ đi đâu', lactose: 'Lactose, lactase', tho: 'Hơi thở, nhân xanh', bacua: 'Ba cửa kẽm, đồng, sắt', trung: 'Trứng mới, trứng cũ' };
const simFor = code => SIMS().find(s => s.codes.includes(code));
let simView = { id: window.__simDeep || null };
const openSim = id => { simView.id = id; if (tab !== 'mo-phong') go('mo-phong'); else render(); window.scrollTo(0, 0); };
const SIMICON = { omegadoc: 'M8 30h32M8 30a4 4 0 0 1 0-8h32a4 4 0 0 1 0 8M14 22v-8h20v8M20 14v-6h8v6', muoian: 'M18 6h12l2 8H16zM16 14h16v26a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4zM21 24h.1M27 28h.1M23 33h.1', chuky: 'M4 36c6 0 8-26 14-26s6 20 10 20 6-10 10-10 4 16 6 16M4 42h40', creatine: 'M14 10h20v32H14zM20 6h8v4M18 34h12M18 28h12M18 22h12', thutinh: 'M24 6v36M14 12l-6 14 8 8M14 12l2 22M34 12l6 14-8 8M34 12l-2 22', phanhoi: 'M6 24c8-16 28-16 36 0M6 24c8 16 28 16 36 0M6 24a3 3 0 1 0 .1 0M42 24a3 3 0 1 0 .1 0', bangquang: 'M6 12h36M6 18h36M6 26h36M14 26l2 16M30 26l-2 16M22 32a3 3 0 1 0 .1 0', lanhtay: 'M10 40V22a3 3 0 0 1 6 0v-8a3 3 0 0 1 6 0v8a3 3 0 0 1 6 0v18M36 8v18a4 4 0 1 0 4 0V8', thalas: 'M14 10a4 4 0 1 0 .1 0M34 10a4 4 0 1 0 .1 0M8 24h32M24 24v8M12 32h24v12H12zM24 32v12', soi: 'M16 6c-8 4-10 20-2 30 6 6 16 4 18-4M30 20l4 4-4 4-4-4z', mengan: 'M10 16l14-8 14 8v16l-14 8-14-8zM24 20a4 4 0 1 0 .1 0M38 18h6M38 30h6', b12: 'M6 24h8M18 24h8M30 24h8M14 20v8M26 20v8M38 20v8M42 24h2', mgnt: 'M10 18h28v12H10zM10 18h8v12M8 38h32M8 38l4-4M40 38l-4-4', khungan: 'M24 6a18 18 0 1 0 .1 0M24 14v10l7 5', capdo: 'M8 40h32M12 32h24M16 24h16M20 16h8M24 6v6', goctudo: 'M10 24a3 3 0 1 0 .1 0M18 14a3 3 0 1 0 .1 0M18 34a3 3 0 1 0 .1 0M28 8v32M34 8v32M40 8v32', pellagra: 'M10 14h10v10H10zM28 14h10v10H28zM19 30h10v10H19zM15 24l6 6M33 24l-6 6', trung: 'M24 6c-8 0-14 12-14 22a14 14 0 0 0 28 0C38 18 32 6 24 6M16 30h16', nuoc: 'M10 10h12l-2 28h-8zM28 10h12l-2 28h-8M12 20h8M30 26h8', hap: 'M8 34h8l4-16 6 22 4-14h10M30 12a6 6 0 1 0 0.1 0', domo: 'M24 8a5 5 0 1 0 0.1 0M18 18h12l2 14H16zM34 10c4 0 6-3 6-6M38 16c3 0 5-2 5-4', lactose: 'M16 8h16v6l4 6v20H12V20l4-6zM12 26h24', tho: 'M16 12c-6 4-8 14-6 24h10V14M32 12c6 4 8 14 6 24H28V14M24 6v14', bacua: 'M6 14h36M12 14v6M24 14v6M36 14v6M8 22h32v16H8z', sot: 'M20 8a4 4 0 0 1 8 0v20a8 8 0 1 1-8 0zM24 18v14', sat: 'M8 30h28l4-8H12zM14 30a3 3 0 1 0 0 6a3 3 0 1 0 0-6M32 30a3 3 0 1 0 0 6a3 3 0 1 0 0-6M16 22v-6h8v6', lectin: 'M12 22c0-8 6-12 12-12s12 4 12 12-6 14-12 14-12-6-12-14M20 20c2 2 6 2 8 0', uric: 'M8 34c6-4 10-14 16-14s10 10 16 14M14 14l2 4M24 8v6M34 14l-2 4', gl: 'M6 38c8 0 8-26 16-26s8 26 20 26M6 38h36', diadem: 'M24 6v36M16 12h16M14 20h20M16 28h16M18 36h12', goi: 'M18 6v16l-4 4v16M30 6v16l4 4v16M14 24h20', nhiptim: 'M6 26h8l4-10 6 20 4-12 3 2h11', cortisol: 'M6 34c4-20 8-24 12-24s10 16 24 20M6 38h36', thamchieu: 'M6 36c8 0 10-26 18-26s10 26 18 26M16 36v-8M32 36v-8', phu: 'M6 18h36M6 28h36M14 30v6M24 30v8M34 30v6', daday: 'M16 8c0 8-6 10-6 18a12 12 0 0 0 24 0c0-6-4-6-4-12', than: 'M8 30c0-12 8-20 14-20s8 6 6 12-6 8-6 14 4 10 10 10', vitd: 'M24 6v6M24 36v6M6 24h6M36 24h6M11 11l4 4M33 33l4 4M11 37l4-4M33 15l4-4M24 16a8 8 0 1 0 0 16a8 8 0 1 0 0-16', canxi: 'M12 10c4 0 4 6 8 6h8c4 0 4-6 8-6s4 8 0 10c4 2 4 10 0 10s-4-6-8-6h-8c-4 0-4 6-8 6s-4-8 0-10c-4-2-4-10 0-10', insulin: 'M6 34c6 0 8-20 14-20s8 14 12 14 6-8 10-8', tithe: 'M6 24c0-8 8-14 18-14s18 6 18 14-8 14-18 14S6 32 6 24M12 24c2-4 4 4 6 0s4 4 6 0 4 4 6 0 4 4 6 0', tim: 'M24 40S8 30 8 18a8 8 0 0 1 16-2a8 8 0 0 1 16 2c0 12-16 22-16 22M10 24h8l3-6 4 12 3-6h10', mg: 'M24 8a16 16 0 1 0 0 32a16 16 0 1 0 0-32M24 8v6M40 24h-6M24 40v-6M8 24h6', lipo: 'M14 24a6 6 0 1 0 0.1 0M30 20a9 9 0 1 0 0.1 0M40 34a3 3 0 1 0 0.1 0' };
/* tốc độ hoạt hình: dùng chung cho mọi mô phỏng (đồng hồ H.clock trong sims.js) */
const SPEEDS = [[.25, 'Rất chậm'], [.5, 'Chậm'], [1, 'Vừa'], [1.5, 'Nhanh']];
const bindSimSpeed = s => {
  const C = window.HK_SIMH && window.HK_SIMH.clock; if (!C) return;
  C.pace = s.pace || (window.HK_SIMPACE || {})[s.id] || .8; C.paused = false; C.step = 0;
  const pb = $('#spause'), sb = $('#sstep'), note = $('#snote');
  const show = () => { pb.textContent = C.paused ? 'Chạy tiếp' : 'Tạm dừng'; pb.setAttribute('aria-pressed', C.paused ? 'true' : 'false'); pb.classList.toggle('on', C.paused); sb.disabled = !C.paused; document.querySelectorAll('#sspeed [data-sp]').forEach(b => b.classList.toggle('on', +b.dataset.sp === C.user)); note.textContent = C.paused ? 'Đang dừng: vẫn kéo thanh trượt được, hình cập nhật ngay.' : ''; };
  pb.onclick = () => { C.paused = !C.paused; show(); };
  sb.onclick = () => { if (C.paused) C.step = .5; };
  document.querySelectorAll('#sspeed [data-sp]').forEach(b => b.onclick = () => { window.HK_SIMH.setSpeed(+b.dataset.sp); show(); });
  show();
};
document.addEventListener('keydown', e => { if (tab !== 'mo-phong' || !simView.id || e.code !== 'Space' || /^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target.tagName) || e.target.isContentEditable) return; const b = $('#spause'); if (b) { e.preventDefault(); b.click(); } });
const simIcon = id => `<svg viewBox="0 0 48 48" aria-hidden="true" class="simico"><path d="${SIMICON[id] || ''}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const vSim = async v => {
  const list = SIMS();
  if (!list.length) { v.innerHTML = '<h1>Phòng mô phỏng</h1><div class="alert r">Chưa nạp được các mô phỏng.</div>'; return; }
  let ix = null; try { ix = await libIndex(); } catch (e) {}
  const T = c => { const x = ix && ix.ex.find(e => e.c === c); return x ? x.t : c; };
  const s = list.find(x => x.id === simView.id);
  if (!s) {
    v.innerHTML = `<h1>Phòng mô phỏng</h1>
     <p class="lede">Những cơ chế Bs. Phúc hay vẽ trên bảng, dựng lại thành mô phỏng tương tác để tự kéo, bấm và xem điều gì thay đổi. Mỗi mô phỏng nối với các bài Minh hoạ trong Thư viện và có ghi chú đối chiếu y văn.</p>
     <div class="kpis"><div class="kpi"><span>Mô phỏng</span><b>${list.length}</b><span>${list.filter(x => x.dim === '3D').length} mô phỏng 3D</span></div><div class="kpi"><span>Bài minh hoạ được nối</span><b>${new Set(list.flatMap(x => x.codes)).size}</b><span>trên ${ix ? ix.ex.filter(e => e.k === 'mh').length : 275} bài trong thư viện</span></div></div>
     <form class="sbox" id="simsearch" role="search"><input id="simq" type="search" placeholder="Tìm mô phỏng: khớp gối, mùi cơ thể, insulin, magie…" aria-label="Tìm mô phỏng" value="${esc(simView.q || '')}"></form><p class="note" id="simcount" aria-live="polite"></p>
     ${[...new Set(list.map(x => x.cat))].map(c => `<section class="simcat"><h2>${esc(c)}</h2><div class="simgrid">${list.filter(x => x.cat === c).map(x => `<button class="simcard" data-sid="${x.id}" data-sq="${esc(norm([x.title, x.sub, x.cat, SIMSHORT[x.id] || '', x.id, ...(x.codes || []), ...(x.y || []), (x.kw || '')].join(' ')))}" data-sk="${esc(norm([x.title, x.cat, SIMSHORT[x.id] || '', x.id, (x.kw || '')].join(' ')))}"><span class="simhead">${simIcon(x.id)}<span class="simtag">${x.dim}</span></span><b>${esc(x.title)}</b><span class="note">${esc(x.sub.split('. ')[0])}.</span><span class="note">${x.codes.length} bài minh hoạ liên quan</span></button>`).join('')}</div></section>`).join('')}
     <p class="note" style="margin-top:14px">Mô phỏng là mô hình giản lược để hiểu cơ chế, con số trên màn hình mang tính minh hoạ, không dùng để chẩn đoán hay chọn liều.</p>`;
    v.querySelectorAll('[data-sid]').forEach(b => b.onclick = () => openSim(b.dataset.sid));
    const loc = () => { const q = norm($('#simq').value.trim()); simView.q = $('#simq').value; const ws = q.split(/\s+/).filter(Boolean); let n = 0; const cards = [...v.querySelectorAll('.simcard')];
      const phrase = q && cards.some(b => b.dataset.sk.includes(q));   /* cụm từ khớp tên, từ khoá: chỉ hiện những mô phỏng đó */
      cards.forEach(b => { const ok = phrase ? b.dataset.sk.includes(q) : ws.every(w => b.dataset.sq.includes(w)); b.hidden = !ok; if (ok) n++; });
      v.querySelectorAll('.simcat').forEach(c => { c.hidden = !c.querySelector('.simcard:not([hidden])'); });
      $('#simcount').textContent = ws.length ? (n ? `Thấy ${n} mô phỏng.` : 'Không thấy mô phỏng nào. Thử từ khác, ví dụ tên bệnh, vi chất hay cơ quan.') : ''; };
    $('#simq').oninput = loc; $('#simsearch').onsubmit = e => { e.preventDefault(); const f = v.querySelector('.simcard:not([hidden])'); if (f) f.focus(); };
    if (simView.q) loc();
    return;
  }
  v.innerHTML = `<div class="row" style="justify-content:space-between"><button class="btn ghost sm" id="sback">← Phòng mô phỏng</button><label class="simsel"><span class="hide">Chọn mô phỏng</span><select id="simsel">${[...new Set(list.map(x => x.cat))].map(c => `<optgroup label="${esc(c)}">${list.filter(x => x.cat === c).map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${esc(SIMSHORT[x.id] || x.title)}</option>`).join('')}</optgroup>`).join('')}</select></label></div>
   <h1 style="margin-top:10px">${esc(s.title)} <span class="simtag">${s.dim}</span></h1>
   <p class="lede">${esc(s.sub)}</p>
   <div class="simspeed" role="group" aria-label="Điều khiển hoạt hình"><button type="button" class="chip" id="spause" aria-pressed="false">Tạm dừng</button><button type="button" class="chip" id="sstep" title="Đang dừng: chạy thêm nửa giây rồi dừng lại">Từng bước ›</button><span class="slab">Tốc độ</span><span class="chips simchips" id="sspeed">${SPEEDS.map(([v, n]) => `<button type="button" class="chip" data-sp="${v}">${n}</button>`).join('')}</span><span class="note" id="snote"></span></div>
   <div class="simbox" id="simroot"></div>
   <div class="grid2" style="margin-top:16px">
    <div class="card"><h3>Đối chiếu y văn</h3><ul class="simy">${s.y.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p class="note">Hình ảnh ví von (đập thuỷ điện, xe ôm cầm chìa khoá, con tàu…) lấy từ cách Bs. Phúc giảng trên chương trình; số liệu trong mô phỏng là minh hoạ.</p></div>
    <div class="card"><h3>Bài minh hoạ liên quan trong Thư viện</h3><div class="eplist">${s.codes.map(c => `<button class="epi" data-code="${esc(c)}"><span class="code">${esc(c)}</span><span><b>${esc(T(c))}</b></span></button>`).join('') || '<p class="note">Chưa có bài gắn với mô phỏng này.</p>'}</div></div>
   </div>`;
  $('#sback').onclick = () => { simView.id = null; render(); };
  $('#simsel').onchange = e => openSim(e.target.value);
  v.querySelectorAll('[data-sid]').forEach(b => b.onclick = () => openSim(b.dataset.sid));
  v.querySelectorAll('[data-code]').forEach(b => b.onclick = () => openCode(b.dataset.code));
  bindSimSpeed(s);
  const root = $('#simroot'), P = window.HK_SIMH.pal();
  try { const c = await s.build(root, P); if (tab === 'mo-phong' && simView.id === s.id) simCleanup = c; else c && c(); } catch (e) { root.innerHTML = '<div class="alert r">Mô phỏng gặp lỗi: ' + esc(e.message) + '</div>'; }
};

/* ================= KHO TỆP (IndexedDB trên máy, đồng bộ Drive ở bản độc lập) ================= */
const idb = (() => { let dbp; const open = () => dbp || (dbp = new Promise((res, rej) => { try { const r = indexedDB.open('hieukhoe', 1); r.onupgradeneeded = () => r.result.createObjectStore('files', { keyPath: 'id' }); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } })); const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('files', mode), st = t.objectStore('files'); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); }; return { put: o => tx('readwrite', s => s.put(o)), all: () => tx('readonly', s => s.getAll()), del: id => tx('readwrite', s => s.delete(id)) }; })();
const DOCTYPES = ['Xét nghiệm', 'Chẩn đoán hình ảnh', 'Đơn thuốc', 'Giấy ra viện, tóm tắt bệnh án', 'Khám sức khoẻ định kỳ', 'Khác'];
const storeFile = async (file, type, note) => { const o = { id: uid(), name: file.name, mime: file.type, size: file.size, type, note: note || '', date: todayKey(), blob: file, drive: null }; try { await idb.put(o); } catch (e) { (S.filesMeta = S.filesMeta || []).push({ ...o, blob: null }); save(); } return o; };
const toB64 = blob => new Promise(r => { const fr = new FileReader(); fr.onload = () => r(String(fr.result).split(',')[1]); fr.readAsDataURL(blob); });
const driveUpload = async (o, st) => {
  const url = S.settings.sheetUrl; if (!/^https:\/\/script\.google\.com\//.test(url)) { st.textContent = 'Chưa có URL Apps Script trong tab Kết nối, nên tệp mới lưu trên máy này.'; return; }
  try { await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ file: { name: o.date + ' ' + o.type + ' - ' + o.name, type: o.mime, data: await toB64(o.blob) } }) }); o.drive = 'đã gửi'; await idb.put(o); st.textContent = 'Đã gửi ' + o.name + ' lên thư mục “Mầm Hiểu – Hồ sơ” trong Drive của bạn.'; }
  catch (e) { st.textContent = 'Chưa gửi được tệp lên Drive; tệp đang được giữ trên máy này.'; }
};
const fileVault = async box => {
  let files = []; try { files = await idb.all(); } catch (e) { files = S.filesMeta || []; }
  files.sort((a, b) => b.date.localeCompare(a.date));
  box.innerHTML = `<div class="card"><h3>Kho hồ sơ sức khoẻ</h3>
   <p class="note">Tải lên phiếu xét nghiệm, phim chụp, đơn thuốc, giấy ra viện… Mỗi tệp lưu vào thư mục “Mầm Hiểu – Hồ sơ” trên Google Drive của chính bạn ; khi chưa kết nối Drive, tệp được giữ tạm trên máy này.</p>
   <div class="f2"><div><label for="vt">Loại hồ sơ</label><select id="vt">${DOCTYPES.map(t => `<option>${t}</option>`).join('')}</select></div><div><label for="vn">Ghi chú</label><input id="vn" placeholder="Bệnh viện, bác sĩ…"></div></div>
   <label class="drop" for="vf"><b>Chọn hoặc chụp tệp</b><span class="note">Ảnh, PDF; chọn được nhiều tệp</span></label><input type="file" id="vf" multiple accept="image/*,application/pdf" class="hide">
   <p class="note" id="vst"></p>
   <div class="vault">${files.map(f => `<div class="vfile">${f.blob && /^image\//.test(f.mime) ? `<img alt="" src="${URL.createObjectURL(f.blob)}">` : `<div class="ficon">${/pdf/.test(f.mime) ? 'PDF' : 'TỆP'}</div>`}<div><b>${esc(f.type)}</b><br><span class="note">${esc(f.date)} · ${esc(f.name)}${f.note ? ' · ' + esc(f.note) : ''}</span><br><span class="note ${f.drive ? 'ok' : ''}">${f.drive ? 'Drive: ' + esc(f.drive) : 'Chưa lên Drive'}</span></div><div class="row"><button class="btn ghost sm" data-fd="${esc(f.id)}">Lên Drive</button><button class="btn ghost sm" data-fx="${esc(f.id)}">Xoá</button></div></div>`).join('') || '<p class="note">Chưa có tệp nào.</p>'}</div></div>`;
  $('#vf', box).onchange = async e => { for (const f of e.target.files) { const o = await storeFile(f, $('#vt', box).value, $('#vn', box).value); await driveUpload(o, $('#vst', box)); } fileVault(box); };
  box.querySelectorAll('[data-fd]').forEach(b => b.onclick = async () => { const o = files.find(f => f.id === b.dataset.fd); if (o && o.blob) await driveUpload(o, $('#vst', box)); });
  box.querySelectorAll('[data-fx]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chắc chưa?'; return; } try { await idb.del(b.dataset.fx); } catch (e) {} fileVault(box); });
};

/* ================= HÌNH CƠ THỂ & HƯỚNG DẪN ĐO ================= */
const BODY = [
  ['h', 'Chiều cao', 'cm', 'Đứng chân trần, gót – mông – vai chạm tường, mắt nhìn thẳng; đặt thước vuông góc lên đỉnh đầu.', null],
  ['w', 'Cân nặng', 'kg', 'Cân buổi sáng sau khi đi vệ sinh, trước khi ăn, mặc đồ mỏng; mỗi lần cân cùng một chiếc cân.', null],
  ['neck', 'Vòng cổ', 'cm', 'Đo ngay dưới yết hầu (cục lồi ở cổ), thước vòng quanh cổ, giữ thẳng hàng, không siết.', 64],
  ['chest', 'Vòng ngực', 'cm', 'Đo ngang qua núm vú, thở ra nhẹ, thước song song mặt đất.', 108],
  ['arm', 'Vòng bắp tay', 'cm', 'Tay buông lỏng; đo ở điểm giữa đầu vai và khuỷu tay.', 118],
  ['waist', 'Vòng bụng', 'cm', 'Đứng thẳng, thở ra bình thường; đo ngang rốn như chương trình hay dùng (WHO đo ở điểm giữa xương sườn cuối và mào chậu). Không hóp bụng.', 150],
  ['wrist', 'Vòng cổ tay', 'cm', 'Đo vòng ngay trên mấu xương cổ tay, phía khuỷu tay.', 176],
  ['hip', 'Vòng mông', 'cm', 'Hai chân khép, đo ở chỗ mông nở nhất, thước song song mặt đất.', 182],
  ['thigh', 'Vòng đùi', 'cm', 'Đo ngay dưới nếp lằn mông, đứng dồn đều hai chân.', 214],
  ['calf', 'Vòng bắp chân', 'cm', 'Đo ở chỗ bắp chân to nhất, đứng thả lỏng.', 268],
  ['span', 'Sải tay', 'cm', 'Dang thẳng hai tay ngang vai, đo từ đầu ngón giữa bên này sang bên kia.', null],
  ['bp', 'Huyết áp', 'mmHg', 'Ngồi nghỉ 5 phút, lưng tựa, tay đặt ngang tim; đo 2 lần cách 1–2 phút, ghi trung bình. Không cà phê, thuốc lá 30 phút trước.', null]
];
const bodyFigure = f => {
  const lines = BODY.filter(x => x[4]), fem = (f.sex || '') === 'nữ';
  const X = fem ? { neck: [101, 119], chest: [76, 144], arm: [62, 79], waist: [84, 136], wrist: [54, 67], hip: [68, 152], thigh: [70, 106], calf: [76, 97] } : { neck: [100, 120], chest: [70, 150], arm: [55, 74], waist: [70, 150], wrist: [46, 58], hip: [72, 148], thigh: [78, 106], calf: [74, 98] };
  return `<div class="body">
   <svg viewBox="0 0 430 320" class="fig-body" data-sex="${fem ? 'nu' : 'nam'}" aria-label="Hình cơ thể ${fem ? 'nữ' : 'nam'} và vị trí đo">
    ${fem ? `<g fill="var(--g2)" stroke="var(--g)" stroke-width="1.5">
     <path d="M86 46 Q82 8 110 8 Q138 8 134 46 Q136 58 128 62 L92 62 Q84 58 86 46Z" fill="var(--g)" opacity=".5"/>
     <ellipse cx="110" cy="34" rx="19" ry="22"/><rect x="103" y="54" width="14" height="14" rx="4"/>
     <path d="M80 72 Q110 63 140 72 L146 100 Q150 118 140 134 Q134 146 136 158 Q150 176 156 196 L64 196 Q70 176 84 158 Q86 146 80 134 Q70 118 74 100 Z"/>
     <path d="M84 104 Q96 116 108 106 M112 106 Q124 116 136 104" fill="none"/>
     <path d="M80 74 L64 128 L54 178 L63 180 L72 132 L86 100Z"/><path d="M140 74 L156 128 L166 178 L157 180 L148 132 L134 100Z"/>
     <path d="M64 194 L70 260 L78 304 L96 304 L98 260 L108 198Z"/><path d="M156 194 L150 260 L142 304 L124 304 L122 260 L112 198Z"/>
    </g>` : `<g fill="var(--g2)" stroke="var(--g)" stroke-width="1.5">
     <circle cx="110" cy="34" r="22"/><rect x="101" y="54" width="18" height="14" rx="4"/>
     <path d="M70 72 Q110 62 150 72 L156 150 Q150 166 144 176 L146 196 L74 196 L76 176 Q70 166 64 150 Z"/>
     <path d="M70 74 L52 130 L46 178 L56 180 L64 134 L76 100Z"/><path d="M150 74 L168 130 L174 178 L164 180 L156 134 L144 100Z"/>
     <path d="M76 194 L72 260 L76 304 L96 304 L100 260 L108 198Z"/><path d="M144 194 L148 260 L144 304 L124 304 L120 260 L112 198Z"/>
    </g>`}
    <line x1="22" y1="12" x2="22" y2="304" stroke="var(--o)" stroke-width="1.5" marker-start="url(#ar)" marker-end="url(#ar)"/><defs><marker id="ar" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L8 4L0 8z" fill="var(--o)"/></marker></defs>
    <text x="28" y="160" font-size="13" fill="var(--o)" transform="rotate(-90 28 160)" text-anchor="middle">${esc(f.h || '…')} cm</text>
    ${lines.map(([k, n, u, g, y]) => { const xs = X[k]; const ly = { neck: 60, chest: 92, arm: 120, waist: 150, wrist: 178, hip: 206, thigh: 234, calf: 270 }[k]; return `<line x1="${xs[0]}" y1="${y}" x2="${xs[1]}" y2="${y}" stroke="var(--o)" stroke-width="2.5" stroke-dasharray="4 3"/><polyline points="${xs[1]},${y} 196,${y} 212,${ly} 222,${ly}" fill="none" stroke="var(--line)"/><text x="226" y="${ly + 5}" font-size="14" fill="var(--ink)"><tspan font-weight="700">${esc(f[k] || '…')}</tspan> ${u} · ${n}</text>`; }).join('')}
   </svg>
   <div class="binputs">${BODY.map(([k, n, u, g]) => `<div class="bin"><label for="f-${k}">${n} <span class="note">(${u})</span> <button type="button" class="qm" data-qm="${k}" aria-label="Cách đo ${n}">?</button></label><input id="f-${k}" name="${k}" ${k === 'bp' ? 'type="text" placeholder="130/85"' : 'type="number" step="any"'} value="${esc(f[k] ?? '')}"><div class="qtip" id="q-${k}" hidden>${esc(g)}</div></div>`).join('')}</div>
   <div class="kpis" id="bkpi" style="grid-column:1/-1"></div>
  </div>`;
};
const bodyKPI = () => {
  const g = k => parseFloat(($('#f-' + k) || {}).value), male = ($('#f-sex') || {}).value === 'nam';
  const h = g('h') / 100, w = g('w'), wa = g('waist'), hi = g('hip'), ne = g('neck'), out = [];
  if (h && w) { const b = w / h / h; out.push(['BMI', b.toFixed(1).replace('.', ','), b < 18.5 ? 'thiếu cân' : b < 23 ? 'bình thường (châu Á)' : b < 25 ? 'thừa cân (châu Á)' : 'béo phì (châu Á)', b >= 23 || b < 18.5]); }
  if (wa) out.push(['Vòng bụng', wa + ' cm', wa >= (male ? 90 : 80) ? 'vượt ngưỡng ' + (male ? '90' : '80') : 'trong ngưỡng', wa >= (male ? 90 : 80)]);
  if (wa && hi) { const r = wa / hi; out.push(['Eo / hông', r.toFixed(2).replace('.', ','), r > (male ? .9 : .85) ? 'cao hơn ngưỡng WHO' : 'trong ngưỡng WHO', r > (male ? .9 : .85)]); }
  if (wa && h) { const r = wa / h / 100; out.push(['Eo / chiều cao', r.toFixed(2).replace('.', ','), r > .5 ? 'trên 0,5' : 'dưới 0,5', r > .5]); }
  if (ne) out.push(['Vòng cổ', ne + ' cm', ne >= (male ? 37 : 34) ? 'khá lớn' : 'trong ngưỡng', ne >= (male ? 37 : 34)]);
  const box = $('#bkpi'); if (box) box.innerHTML = out.map(([n, val, d, bad]) => `<div class="kpi"><span>${n}</span><b class="${bad ? 'warn' : 'ok'}">${val}</b><span>${d}</span></div>`).join('');
};

/* ================= XÉT NGHIỆM (chụp/tải phiếu là chính) ================= */
let labDraft = [], labHypo = false;
const pdfToImages = async (file, max = 3) => {
  if (!window.pdfjsLib) throw { code: 'no_pdf', message: 'Chưa nạp được bộ đọc PDF' };
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
  const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise, out = [];
  for (let i = 1; i <= Math.min(max, pdf.numPages); i++) { const pg = await pdf.getPage(i), vp = pg.getViewport({ scale: 2 }), c = document.createElement('canvas'); c.width = vp.width; c.height = vp.height; await pg.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; out.push(await new Promise(r => c.toBlob(r, 'image/png'))); }
  return out;
};
const readLabFile = async (file, st) => {
  const o = await storeFile(file, 'Xét nghiệm', 'tải từ tab Xét nghiệm');
  if (!aiReady()) { st.textContent = 'Đã lưu tệp vào Kho hồ sơ. Chưa bật AI (tab Kết nối & cài đặt) để đọc số; có thể nhập tay bên dưới.'; return; }
  st.textContent = 'AI đang đọc phiếu xét nghiệm…';
  try {
    const r = await aiJSON('Đọc phiếu xét nghiệm trong ảnh. Trả về JSON {"date":"YYYY-MM-DD","lab":"tên nơi xét nghiệm","items":[{"name":"tên chỉ số như trên phiếu","value":0,"unit":"","ref":"khoảng tham chiếu trên phiếu"}]}. Chỉ ghi các dòng thấy rõ, không đoán. Dấu phẩy thập phân đổi thành dấu chấm.', [file]);
    labDraft = (r.items || []).map(it => { const k = Object.keys(LAB).find(k => LAB[k].re.test(it.name)); return { k, v: +it.value, d: r.date || todayKey(), raw: it.name, unit: it.unit || '', ref: it.ref || '' }; }).filter(x => !isNaN(x.v));
    st.textContent = 'AI đọc được ' + labDraft.length + ' dòng (' + labDraft.filter(x => x.k).length + ' chỉ số ứng dụng đang theo dõi). Soát lại đơn vị trước khi lưu. Tệp gốc đã vào Kho hồ sơ.';
  } catch (err) { st.textContent = 'AI chưa đọc được (' + (err.code || err.message || 'lỗi') + '). Tệp gốc đã vào Kho hồ sơ; có thể nhập tay.'; }
};
const vLabs = v => {
  const p = ME(), real = k => labSeries(p, k).filter(x => !x.hypo), have = Object.keys(LAB).filter(k => labSeries(p, k).length), goal = (S.labGoal[p.id] || {}).vitd || 30;
  const dS = real('vitd'), dLast = labSeries(p, 'vitd').slice(-1)[0], dDose = plan(p).sup.d3?.amt || 0;
  const delta = dLast ? goal - dLast.v : null, est = delta == null ? null : Math.max(0, Math.round((dDose + delta * 100) / 100) * 100), cap = Math.min(est ?? 0, 4000);
  v.innerHTML = `
  <div class="row" style="justify-content:space-between"><h1 style="margin:0">Xét nghiệm của tôi</h1><span class="row" style="gap:6px"><button class="btn sm" data-hdx="pyc">Lập phiếu yêu cầu xét nghiệm</button><button class="btn ghost sm" data-hdx="xn">Hướng dẫn đọc từng chỉ số →</button></span></div>
  <p class="lede">Đi khám về chỉ có tờ kết quả: chụp ảnh hoặc tải tệp lên, AI đọc các chỉ số, ứng dụng vẽ biểu đồ qua các lần, nhắc ngày xét nghiệm lại và việc cần kiêng trước khi lấy máu. Tệp gốc tự vào Kho hồ sơ.</p>
  <div class="grid2">
   <div>
    <label class="drop big" for="labimg"><b>Chụp ảnh hoặc tải phiếu kết quả</b><span class="note">Ảnh chụp, ảnh màn hình hoặc tệp PDF</span></label><input type="file" id="labimg" accept="image/*,application/pdf" class="hide">
    <p class="note" id="labst"></p>
    <div id="labdraft"></div>
    <h2>Các chỉ số đang theo dõi</h2>
    <div class="kpis">${have.map(k => { const s = labSeries(p, k), last = s[s.length - 1], L = LAB[k], out = last.v < L.lo || last.v > L.hi; return `<div class="kpi labk"><span>${esc(L.n)}</span><b class="${out ? 'warn' : 'ok'}">${esc(fmt(last.v))} <small style="font-size:13px;font-weight:500">${esc(L.u)}</small></b>${spark(s, L)}<span>${esc(last.d)}${last.hypo ? ' · giả định' : ''}</span></div>`; }).join('') || '<p class="note">Chưa có kết quả nào.</p>'}</div>
    <details open><summary>Chi tiết, lịch xét nghiệm lại và việc cần kiêng</summary>
     ${have.map(k => { const s = labSeries(p, k), L = LAB[k], due = labDue(p).find(x => x.k === k); return `<div style="padding:10px 0;border-bottom:1px solid var(--line)"><b>${esc(L.n)}</b> <span class="note">(${esc(L.u)})</span><br><span class="note">${esc(L.ref)}</span><div class="note">Lịch sử: ${s.map(x => esc(x.d) + ': <b>' + esc(fmt(x.v)) + '</b>' + (x.hypo ? ' (giả định)' : '')).join(' → ')}</div>${due ? `<div class="note">Xét nghiệm lại: <b>${esc(due.date)}</b>${due.days < 0 ? ' (đã quá hạn)' : ''}</div>` : ''}<div class="note">Trước khi đi: ${esc(L.prep)}</div></div>`; }).join('')}
    </details>
   </div>
   <div>
    <div class="card"><h3>Dò liều vitamin D theo mục tiêu</h3>
      ${dLast ? `<p style="margin:4px 0">Lần gần nhất <b>${esc(fmt(dLast.v))} ng/mL</b> (${esc(dLast.d)}${dLast.hypo ? ', giả định' : ''}). Đang uống tổng <b>${fmt(dDose)} IU/ngày</b> từ các lọ trong tủ.</p>` : '<p class="note">Chưa có kết quả vitamin D.</p>'}
      <label for="vgoal">Mức mục tiêu (ng/mL)</label>
      <div class="row"><input id="vgoal" type="number" value="${esc(goal)}" style="width:110px"><button class="chip ${goal === 30 ? 'on' : ''}" data-goal="30">30 · y văn</button><button class="chip ${goal === 50 ? 'on' : ''}" data-goal="50">50 · chương trình</button></div>
      ${dLast ? `<div class="alert ${delta > 0 ? 'o' : 'g'}">${delta > 0 ? `Cần tăng khoảng <b>${fmt(delta)} ng/mL</b>. Theo công thức kinh nghiệm (mỗi 100 IU/ngày nâng khoảng 0,7–1 ng/mL sau 8–12 tuần), tổng lượng tham khảo khoảng <b>${fmt(cap)} IU/ngày</b>${est > 4000 ? ' (đã chặn ở mức trần 4.000 IU; muốn cao hơn phải có bác sĩ)' : ''}.` : 'Đã đạt mục tiêu: giữ ổn định liều hiện tại, không tăng thêm.'}</div>
      <p class="note">Ước tính để mang đi hỏi bác sĩ, không phải chỉ định liều. Chương trình dặn giữ ổn định, dò liều nhỏ; mục tiêu 50–70 là quan điểm riêng (sổ đính chính nhóm C). Xét nghiệm lại sau khoảng 3 tháng.</p>
      ${delta > 0 ? `<button class="btn ghost sm" id="vset">Đặt lượng cần vitamin D = ${fmt(cap)} IU trong Tủ vi chất</button>` : ''}` : ''}
    </div>
    <details class="card" style="margin-top:14px"><summary>Nhập tay hoặc thử kết quả giả định</summary>
      <p class="note">Nhập một con số để xem ứng dụng đánh giá và dò liều ra sao. Kết quả giả định có ghi chú riêng, không tính vào lịch xét nghiệm lại.</p>
      <div class="f2"><div><label for="lk">Chỉ số</label><select id="lk">${Object.entries(LAB).map(([k, L]) => `<option value="${k}">${esc(L.n)} (${esc(L.u)})</option>`).join('')}</select></div><div><label for="lv">Giá trị</label><input id="lv" type="number" step="any"></div><div><label for="ld">Ngày</label><input id="ld" type="date" value="${todayKey()}"></div></div>
      <label class="inl"><input type="checkbox" id="lhypo" ${labHypo ? 'checked' : ''}> Đây là kết quả giả định</label>
      <div class="row"><button class="btn sm" id="ladd">Lưu</button><button class="btn ghost sm" id="lclr">Xoá mọi kết quả giả định</button></div>
    </details>
   </div>
  </div>`;
  const re = () => { save(); vLabs(v); };
  v.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => { S.labGoal[p.id] = { ...(S.labGoal[p.id] || {}), vitd: +b.dataset.goal }; re(); });
  $('#vgoal').onchange = e => { S.labGoal[p.id] = { ...(S.labGoal[p.id] || {}), vitd: +e.target.value || 30 }; re(); };
  const vs = $('#vset'); if (vs) vs.onclick = () => { p.targets.d3 = cap; S.active = p.id; save(); go('tu'); };
  $('#lhypo').onchange = e => { labHypo = e.target.checked; };
  $('#ladd').onclick = () => { const val = parseFloat($('#lv').value); if (isNaN(val)) return; (S.labs[p.id] = S.labs[p.id] || []).push({ d: $('#ld').value, k: $('#lk').value, v: val, hypo: $('#lhypo').checked || undefined }); re(); };
  $('#lclr').onclick = () => { S.labs[p.id] = (S.labs[p.id] || []).filter(x => !x.hypo); re(); };
  const showDraft = () => { $('#labdraft').innerHTML = labDraft.length ? `<div class="scroll"><table><thead><tr><th></th><th>Trên phiếu</th><th>Theo dõi là</th><th>Giá trị</th><th>Ngày</th></tr></thead><tbody>${labDraft.map((x, i) => `<tr><td><input type="checkbox" data-lx="${i}" ${x.k ? 'checked' : ''} aria-label="Lưu"></td><td>${esc(x.raw)}<br><span class="note">${esc(x.ref)}</span></td><td><select data-lkk="${i}" style="padding:4px"><option value="">— không theo dõi —</option>${Object.entries(LAB).map(([k, L]) => `<option value="${k}" ${x.k === k ? 'selected' : ''}>${esc(L.n)}</option>`).join('')}</select></td><td class="n">${esc(x.v)} ${esc(x.unit)}</td><td class="n">${esc(x.d)}</td></tr>`).join('')}</tbody></table></div><button class="btn sm" id="lsave">Lưu các dòng đã chọn</button>` : '';
    v.querySelectorAll('[data-lkk]').forEach(s => s.onchange = () => { labDraft[+s.dataset.lkk].k = s.value; });
    const b = $('#lsave'); if (b) b.onclick = () => { const keep = labDraft.filter((x, i) => x.k && $(`[data-lx="${i}"]`).checked); (S.labs[p.id] = S.labs[p.id] || []).push(...keep.map(x => ({ d: x.d, k: x.k, v: x.v }))); labDraft = []; re(); }; };
  showDraft();
  $('#labimg').onchange = async e => { const f = e.target.files[0]; if (!f) return; await readLabFile(f, $('#labst')); showDraft(); };
};

/* ================= HỒ SƠ & NHẬN XÉT ================= */
const PF = [
  ['Thông tin cá nhân', [['alias', 'Tên gọi (ẩn danh)', 'text'], ['birth', 'Năm sinh', 'number'], ['sex', 'Giới', 'sel:nữ|nam'], ['job', 'Nghề nghiệp', 'text'], ['place', 'Nơi sống', 'text']]],
  ['Chỉ số cơ thể', [['span', 'Sải tay (cm)', 'number'], ['chest', 'Vòng ngực (cm)', 'number'], ['h', 'Chiều cao (cm)', 'number'], ['w', 'Cân nặng (kg)', 'number'], ['waist', 'Vòng bụng ngang rốn (cm)', 'number'], ['hip', 'Vòng mông (cm)', 'number'], ['neck', 'Vòng cổ (cm)', 'number'], ['wrist', 'Vòng cổ tay (cm)', 'number'], ['arm', 'Vòng bắp tay (cm)', 'number'], ['thigh', 'Vòng đùi (cm)', 'number'], ['calf', 'Vòng bắp chân (cm)', 'number'], ['bp', 'Huyết áp (vd 130/85)', 'text']]],
  ['Xét nghiệm gần nhất (nếu có)', [['vitd', 'Vitamin D 25-OH (ng/mL)', 'number'], ['b12', 'B12 (pg/mL)', 'number'], ['ferritin', 'Ferritin (ng/mL)', 'number'], ['hba1c', 'HbA1c (%)', 'number'], ['glu', 'Đường huyết đói (mmol/L)', 'number'], ['ldl', 'LDL-C (mmol/L)', 'number'], ['tg', 'Triglycerid (mmol/L)', 'number'], ['alt', 'ALT (U/L)', 'number'], ['egfr', 'eGFR (mL/phút/1,73m²)', 'number'], ['uric', 'Axit uric (µmol/L)', 'number'], ['tsh', 'TSH (mIU/L)', 'number'], ['labs', 'Chỉ số khác, chẩn đoán hình ảnh', 'area']]],
  ['Bệnh sử, thuốc, triệu chứng', [['history', 'Tiền sử bệnh, phẫu thuật', 'area'], ['meds', 'Thuốc đang dùng', 'area'], ['symptoms', 'Triệu chứng hiện tại (tự mô tả)', 'area']]],
  ['Lối sống và câu chuyện', [['sleepq', 'Giấc ngủ (giờ ngủ, khó ngủ, thức giấc)', 'text'], ['food', 'Ăn uống mỗi ngày', 'area'], ['move', 'Vận động', 'text'], ['waterq', 'Uống nước', 'text'], ['story', 'Công việc, hoàn cảnh, điều trăn trở (không bắt buộc)', 'area']]]
];
const SAMPLE_PROFILE = { alias: 'Tôi (mẫu)', birth: 1980, sex: 'nam', job: 'Nhân viên văn phòng', span: 170, chest: 96, arm: 30, thigh: 54, calf: 37, place: 'Hà Nội', h: 165, w: 64, waist: 92, hip: 96, neck: 39, wrist: 17, bp: '138/86', vitd: 22, b12: 310, ferritin: 180, hba1c: 6.1, glu: 6.3, ldl: 3.6, tg: 2.1, alt: 42, egfr: 78, uric: 430, tsh: 2.1, labs: 'Siêu âm: gan nhiễm mỡ độ 1', history: 'Tăng huyết áp 5 năm', meds: 'Amlodipin 5 mg, Atorvastatin 10 mg', symptoms: 'Hay chuột rút bắp chân ban đêm, khó ngủ, đau khớp gối khi leo cầu thang', sleepq: 'Ngủ 23h, hay thức giấc lúc 3h', food: 'Ăn nhiều cơm trắng, thích đồ chiên, ít rau', move: 'Đi bộ 15 phút buổi sáng', waterq: 'Khoảng 1 lít/ngày, uống trà đặc', story: 'Công việc áp lực, hay lo lắng về sức khoẻ' };
const SYMAP = [[/chuột rút|vọp bẻ/i, 'chuột rút'], [/khó ngủ|mất ngủ|thức giấc/i, 'mất ngủ'], [/khớp|gối/i, 'đau khớp gối'], [/táo bón/i, 'táo bón'], [/trào ngược|ợ chua/i, 'trào ngược'], [/tê bì|tê tay|tê chân/i, 'tê bì'], [/rụng tóc/i, 'rụng tóc'], [/mệt/i, 'mệt mỏi'], [/hồi hộp|đánh trống ngực/i, 'hồi hộp'], [/gan nhiễm mỡ/i, 'gan nhiễm mỡ'], [/huyết áp/i, 'huyết áp'], [/lo lắng|lo âu|căng thẳng/i, 'căng thẳng cortisol'], [/đường huyết|tiểu đường|đái tháo đường/i, 'tiểu đường'], [/gout|gút|axit uric/i, 'gout axit uric']];

const vProfile = v => {
  const p = S.people.find(x => x.id === S.profWho) || ME(); const f = { sex: p.sex, ...(S.profiles[p.id] || {}) }, mine = p === ME();
  v.innerHTML = `
  <div class="pwho" role="tablist" aria-label="Chọn hồ sơ">${S.people.map((x, i) => `<button class="chip ${x === p ? 'on' : ''}" data-who="${esc(x.id)}" aria-selected="${x === p}">${avatarHTML(x, 26)} ${i ? esc(x.name) : 'Hồ sơ của tôi'}</button>`).join('')}<button class="chip ghost" data-t="ket-noi">+ Thêm người thân</button></div>
  <div class="phead"><button class="avabtn" id="avab" title="Bấm để tải ảnh và cắt khung">${avatarHTML(p, 84)}<span class="avaedit">Đổi ảnh</span></button><input type="file" id="avaf" accept="image/*" class="hide">
   <div><h1 style="margin:0">${mine ? 'Hồ sơ sức khoẻ của tôi' : 'Hồ sơ sức khoẻ của ' + esc(p.name)}</h1><p class="note" style="margin:4px 0 0">${esc(p.name)}${p.birth ? ' · sinh ' + esc(p.birth) : ''}${p.sex ? ' · ' + esc(p.sex) : ''}. Bấm vào ảnh tròn để tải ảnh lên và cắt khung.${(S.avatars || {})[p.id] ? ' <button class="btn ghost sm" id="avax">Bỏ ảnh</button>' : ''}</p></div></div>
  <p class="lede">Hồ sơ theo đúng các mục mà chuyên mục “Sức khoẻ của bạn” thường đọc: thông tin cá nhân, chỉ số cơ thể, xét nghiệm, bệnh sử, lối sống và câu chuyện. ${window.MH_PUBLIC ? 'Hồ sơ lưu trên máy của bạn để tự theo dõi và xuất ra khi cần gửi bác sĩ.' : 'Bản nhận xét đi theo khung của chương trình: chỉ số cơ thể → xét nghiệm → Thân – Tâm – Trí và bảy nhóm vi chất.'}</p>
  <p class="note">Chưa rõ cần chuẩn bị gì? Đọc <a href="https://gieomamsuckhoe.com/bai-viet/chuan-bi-ho-so-gui-bac-si.html" target="_blank" rel="noopener">Chuẩn bị hồ sơ để bác sĩ xem: tám mảng thông tin</a> · Thử mô phỏng <button class="lnk" type="button" data-simgo="docso">Một con số, nhiều cách đọc</button></p>
  <div class="alert o"><b>Chỉ để tham khảo.</b> ${window.MH_PUBLIC ? 'Hồ sơ do bạn tự lập, không thay khám bệnh. Ứng dụng không chẩn đoán, không kê liều, không khuyên bỏ hay đổi thuốc.' : 'Bản nhận xét do ứng dụng tạo từ bộ tri thức tổng hợp, không phải lời Bs. Phúc, không thay khám bệnh, không chẩn đoán, không kê liều, không khuyên bỏ hay đổi thuốc.'}</div>
  <div>
   <form class="card" id="pform">
     <div class="row"><button type="button" class="btn ghost sm" id="pfill">Điền hồ sơ mẫu</button><button type="button" class="btn ghost sm" id="ptpl">Tải hồ sơ mẫu (.csv) để điền</button><label class="btn ghost sm" for="pup" style="margin:0;display:inline-flex;align-items:center">Tải hồ sơ đã điền lên</label><input type="file" id="pup" accept=".csv,.json,text/csv" class="hide"></div>
     <p class="note" id="pst">Hồ sơ của ${esc(p.name)}. Tệp mẫu mở được bằng Excel, Google Sheets: điền cột “gia_tri” rồi tải lên. Xét nghiệm đã lưu ở tab Xét nghiệm được điền sẵn.</p>
     ${PF.map(([sec, fs], si) => si === 1 ? `<details open><summary>${sec}</summary>${bodyFigure(f)}<button type="button" class="btn ghost sm" id="bsave">Lưu số đo hôm nay vào lịch sử</button><span class="note" id="bst"></span></details>` : `<details ${si < 2 ? 'open' : ''}><summary>${sec}</summary><div class="f2">${fs.map(([k, n, t]) => t === 'area' ? `<div style="grid-column:1/-1"><label for="f-${k}">${n}</label><textarea id="f-${k}" name="${k}" style="min-height:70px">${esc(f[k] ?? '')}</textarea></div>` : t.startsWith('sel:') ? `<div><label for="f-${k}">${n}</label><select id="f-${k}" name="${k}">${t.slice(4).split('|').map(o => `<option ${f[k] === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>` : `<div><label for="f-${k}">${n}</label><input id="f-${k}" name="${k}" type="${t}" step="any" value="${esc(f[k] ?? '')}"></div>`).join('')}</div></details>`).join('')}
     <div class="row" style="margin-top:12px"><button class="btn" type="submit">${window.MH_PUBLIC ? 'Lưu hồ sơ' : 'Chạy tư vấn thử'}</button>${window.MH_PUBLIC ? '<span class="note" id="psaved" style="margin-left:8px"></span>' : ''}</div>
   </form>
   <div id="rep" style="margin-top:16px">${window.MH_PUBLIC ? '' : S.reports[p.id] ? S.reports[p.id] : '<div class="card plain"><h3>Bản nhận xét sẽ hiện ở đây</h3><p class="note">Bấm “Điền hồ sơ mẫu” rồi “Chạy tư vấn thử” để xem ví dụ.</p></div>'}</div>
  </div>
  <div id="statusbox" style="margin-top:20px"></div><div id="exportbox" style="margin-top:20px"></div><div id="vault" style="margin-top:20px"></div>
  <div id="anonbox" style="margin-top:20px"></div>`;
  fileVault2($('#vault'), p.id); anonCases($('#anonbox')); vStatus($('#statusbox'), p); vExport($('#exportbox'), p); if (S.goStatus) { S.goStatus = 0; setTimeout(() => $('#tinh-trang')?.scrollIntoView({ block: 'start' }), 50); }
  v.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { S.profWho = b.dataset.who; save(); vProfile(v); });
  v.querySelectorAll('[data-simgo]').forEach(b => b.onclick = () => openSim(b.dataset.simgo));
  $('#avab').onclick = () => $('#avaf').click();
  $('#avaf').onchange = e => { const fl = e.target.files[0]; if (fl) cropAvatar(fl, url => { (S.avatars = S.avatars || {})[p.id] = url; save(); vProfile(v); }); };
  const ax = $('#avax'); if (ax) ax.onclick = () => { delete S.avatars[p.id]; save(); vProfile(v); };
  v.querySelectorAll('[data-qm]').forEach(b => b.onclick = () => { const t = $('#q-' + b.dataset.qm); t.hidden = !t.hidden; });
  v.querySelectorAll('.binputs input, #f-sex').forEach(i => ['input', 'change'].forEach(ev => i.addEventListener(ev, () => { const fo = { sex: ($('#f-sex') || {}).value }; BODY.forEach(([k]) => fo[k] = ($('#f-' + k) || {}).value); const fig = v.querySelector('.fig-body'); const tmp = document.createElement('div'); tmp.innerHTML = bodyFigure(fo); fig.replaceWith(tmp.querySelector('.fig-body')); bodyKPI(); })));
  $('#bsave').onclick = () => { const snap = { d: todayKey() }; BODY.forEach(([k]) => { const x = ($('#f-' + k) || {}).value; if (x) snap[k] = x; }); (S.body = S.body || {})[p.id] = [...((S.body || {})[p.id] || []).filter(x => x.d !== snap.d), snap]; save(); $('#bst').textContent = ' Đã lưu ' + (S.body[p.id].length) + ' lần đo.'; };
  $('#pfill').onclick = () => { for (const k in SAMPLE_PROFILE) { const el = $('#f-' + k); if (el) { el.value = SAMPLE_PROFILE[k]; el.dispatchEvent(new Event('input')); } } };
  const fields = PF.flatMap(([sec, fs]) => fs.map(([k, n]) => [k, n, sec]));
  $('#ptpl').onclick = () => { const q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"'; const cur = (k) => { const el = $('#f-' + k); return el ? el.value : ''; }; saveFile('ho-so-mau-hieu-khoe.csv', '\ufeff' + ['ma,nhom,muc,gia_tri', ...fields.map(([k, n, sec]) => [k, sec, n, cur(k)].map(q).join(','))].join('\n'), $('#pst')); };
  $('#pup').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const txt = (await f.text()).replace(/^\ufeff/, ''); let o = {}; if (/\.json$/i.test(f.name)) o = JSON.parse(txt); else parseCSV(txt).slice(1).forEach(r => { if (r[0]) o[r[0].trim()] = r[3] ?? ''; }); let n = 0; for (const k in o) { const el = $('#f-' + k); if (el && o[k] !== '') { el.value = o[k]; n++; } } $('#pst').textContent = 'Đã nạp ' + n + ' mục từ ' + f.name + '. Soát lại rồi bấm Chạy tư vấn thử.'; } catch (err) { $('#pst').textContent = 'Không đọc được tệp: ' + err.message; } };
  const lk = { vitd: 'vitd', b12: 'b12', ferritin: 'ferritin', hba1c: 'hba1c', glu: 'glu', ldl: 'ldl', tg: 'tg', alt: 'alt', egfr: 'egfr', uric: 'uric', tsh: 'tsh' };
  for (const k in lk) { const s = labSeries(p, lk[k]), el = $('#f-' + k); if (s.length && el && !el.value) el.value = s[s.length - 1].v; }
  if (!$('#f-meds').value && p.meds) $('#f-meds').value = p.meds;
  if (!$('#f-birth').value && p.birth) $('#f-birth').value = p.birth;
  if (!$('#f-h').value && p.h) $('#f-h').value = p.h;
  if (!$('#f-w').value && p.w) $('#f-w').value = p.w;
  bodyKPI();
  $('#pform').onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target), o = {}; fd.forEach((val, k) => o[k] = val); S.profiles[p.id] = o; if (window.MH_PUBLIC) { save(); $('#psaved').textContent = 'Đã lưu hồ sơ trên máy này.'; return; } const html = localReport(o, p); S.reports[p.id] = html; save(); $('#rep').innerHTML = html; bindReport(o, p); $('#rep').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  if (S.reports[p.id] && !window.MH_PUBLIC) bindReport(f, p);
};

const parseCSV = t => { const rows = []; let r = [], f = '', q = false; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === '"' && t[i + 1] === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; } else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; r.push(f); rows.push(r); r = []; f = ''; } else f += c; } if (f || r.length) { r.push(f); rows.push(r); } return rows; };
const num = x => x === '' || x == null ? null : +x;
const localReport = (o, p) => {
  const out = [], age = o.birth ? new Date().getFullYear() - o.birth : null, male = o.sex === 'nam';
  const all = [o.symptoms, o.history, o.labs, o.sleepq, o.story].join(' ');
  const red = RED.filter(r => r[0].test(all)).map(r => r[1]);
  const h = num(o.h) / 100, w = num(o.w), waist = num(o.waist), hip = num(o.hip), neck = num(o.neck);
  const P1 = [];
  if (h && w) { const bmi = w / h / h; P1.push(`BMI ${bmi.toFixed(1).replace('.', ',')}: ${bmi < 18.5 ? 'thiếu cân' : bmi < 23 ? 'bình thường theo ngưỡng người châu Á' : bmi < 25 ? 'thừa cân theo ngưỡng người châu Á (23–24,9)' : 'béo phì theo ngưỡng người châu Á (≥ 25)'}.`); }
  if (waist) P1.push(`Vòng bụng ${waist} cm: ${waist >= (male ? 90 : 80) ? 'vượt ngưỡng béo bụng của người châu Á (' + (male ? '≥ 90' : '≥ 80') + ' cm), gợi ý mỡ nội tạng' : 'trong ngưỡng'}.`);
  if (waist && hip) { const r = waist / hip; P1.push(`Tỉ lệ eo/hông ${r.toFixed(2).replace('.', ',')}: ${r > (male ? 0.9 : 0.85) ? 'cao hơn ngưỡng WHO (' + (male ? '0,90' : '0,85') + '), liên quan nguy cơ chuyển hoá' : 'trong ngưỡng WHO'}.`); }
  if (waist && h) { const r = waist / (h * 100); P1.push(`Tỉ lệ eo/chiều cao ${r.toFixed(2).replace('.', ',')}: ${r > 0.5 ? 'trên 0,5, nên giảm vòng bụng' : 'dưới 0,5, tốt'}.`); }
  if (neck) P1.push(`Vòng cổ ${neck} cm: ${neck >= (male ? 37 : 34) ? 'khá lớn, nghiên cứu gắn với kháng insulin, ngưng thở khi ngủ (bản nhận xét 0138 cũng lưu ý vòng cổ)' : 'trong ngưỡng'}.`);
  if (o.bp) { const [s, d] = o.bp.split('/').map(Number); if (s) P1.push(`Huyết áp ${o.bp}: ${s >= 140 || d >= 90 ? 'ở mức tăng huyết áp, cần bác sĩ theo dõi' : s >= 130 || d >= 85 ? 'bình thường cao' : 'trong ngưỡng'}.`); }
  const P2 = [], L = (k) => num(o[k]);
  if (L('vitd') != null) P2.push(`Vitamin D ${L('vitd')} ng/mL: y văn coi 20–30 là đủ, dưới 20 là thiếu. Chương trình đặt “vùng lý tưởng” 50–70 ng/mL, đây là quan điểm riêng (Sổ đính chính nhóm C).`);
  if (L('b12') != null) P2.push(`B12 ${L('b12')} pg/mL: ${L('b12') < 200 ? 'thấp, nên hỏi bác sĩ' : L('b12') < 300 ? 'vùng giáp ranh, đặc biệt nếu dùng metformin' : 'ổn'}.`);
  if (L('ferritin') != null) P2.push(`Ferritin ${L('ferritin')}: ${L('ferritin') < 30 ? 'dự trữ sắt thấp' : L('ferritin') > 300 ? 'cao, cần đọc cùng CRP (ferritin tăng khi viêm)' : 'trong khoảng thường gặp'}. Chương trình dặn đọc theo “bộ tứ sắt + CRP”.`);
  if (L('hba1c') != null) P2.push(`HbA1c ${L('hba1c')}%: ${L('hba1c') >= 6.5 ? 'ở ngưỡng chẩn đoán đái tháo đường, cần bác sĩ' : L('hba1c') >= 5.7 ? 'vùng tiền đái tháo đường (5,7–6,4%)' : 'bình thường'}.`);
  if (L('glu') != null) P2.push(`Đường huyết đói ${L('glu')} mmol/L: ${L('glu') >= 7 ? 'cao, cần bác sĩ' : L('glu') >= 5.6 ? 'rối loạn đường huyết lúc đói' : 'bình thường'}.`);
  if (L('ldl') != null) P2.push(`LDL-C ${L('ldl')} mmol/L${L('ldl') >= 3.4 ? ': cao' : ''}. Không tự bỏ thuốc mỡ máu nếu đang dùng (Sổ đính chính 0031, nhóm A).`);
  if (L('tg') != null && L('tg') >= 1.7) P2.push(`Triglycerid ${L('tg')} mmol/L: cao (≥ 1,7), thường đi cùng đường, rượu, tinh bột tinh chế.`);
  if (L('alt') != null && L('alt') > (male ? 40 : 35)) P2.push(`ALT ${L('alt')} U/L: tăng nhẹ, hay gặp ở gan nhiễm mỡ; cần bác sĩ đánh giá.`);
  if (L('egfr') != null) P2.push(`eGFR ${L('egfr')}: ${L('egfr') < 60 ? 'chức năng thận giảm. Rủi ro cao: không tự dùng magie và khoáng chất, phải hỏi bác sĩ thận (Góp ý 0141)' : 'chức năng lọc thận ổn'}.`);
  if (L('uric') != null && L('uric') > (male ? 420 : 360)) P2.push(`Axit uric ${L('uric')} µmol/L: cao.`);
  if (L('tsh') != null && (L('tsh') < 0.4 || L('tsh') > 4.5)) P2.push(`TSH ${L('tsh')}: ngoài khoảng thường gặp, cần bác sĩ nội tiết.`);
  if (o.labs) P2.push('Ghi chú khác: ' + o.labs);
  const syms = SYMAP.filter(s => s[0].test(all)).map(s => s[1]);
  const recs = syms.slice(0, 5).map(s => { const r = search(s, { ne: 2, nc: 2 }); return { s, eps: r.eps, clips: r.clips }; });
  const t = totals(p.id), groups = new Set(Object.keys(t).map(k => NUT[k].group));
  const miss = Object.entries(GROUPS7).filter(([g]) => !groups.has(+g)).map(x => x[1]);
  const meds = MEDS.filter(m => m.re.test((o.meds || '') + ' ' + (p.meds || '')));
  const T = [
    'Ăn đa dạng – vừa phải – cân đối; “cân bàn tay” cho tinh bột, đạm, rau; thứ tự rau → đạm → cơm; muối < 5 g, dầu ≤ 3 thìa cà phê (0032, 0098).',
    /chiên|rán/i.test(o.food || '') ? 'Bớt đồ chiên rán; cái hại thật là dầu chiên lại, dầu ôi, chất béo trans (0046, 0096).' : null,
    /ít rau|không rau/i.test(o.food || '') || /táo bón/i.test(all) ? 'Chất xơ 25–30 g/ngày, tăng dần ~5 g mỗi tuần, đủ nước (0142).' : null,
    'Nước khoảng 2 lít, rải 250 ml mỗi lần, nhìn màu nước tiểu (0006, 0009)' + (/trà đặc|cà phê/i.test(o.waterq || '') ? '; trà đặc, cà phê không thay được nước lọc.' : '.'),
    'Vận động 150–300 phút/tuần, đứng dậy sau mỗi 30 phút ngồi; giữ cơ là giữ đường huyết (0033, 0136).'
  ].filter(Boolean);
  const sec = (title, arr) => arr.length ? `<h3>${title}</h3>${arr.map(x => `<p>${esc(x)}</p>`).join('')}` : '';
  return `<div class="card plain report" id="repcard">
   <div class="row"><h2 style="margin:0;flex:1">Bản nhận xét tham khảo · ${esc(o.alias || p.name)}</h2></div>
   <p class="note">Tạo ${new Date().toLocaleDateString('vi-VN')} theo khung bản nhận xét của chương trình. Không phải lời Bs. Phúc. Không thay khám bệnh.</p>
   ${red.length ? `<div class="alert r"><b>Nên đi khám sớm:</b> ${esc(red.join(', '))}. Các dấu hiệu này cần bác sĩ khám trực tiếp, đừng chờ bổ sung vi chất.</div>` : ''}
   ${meds.filter(m => m.hi).map(m => `<div class="alert r"><b>${esc(m.n)}</b>: ${esc(m.note)}</div>`).join('')}
   ${sec('Phần một – Chỉ số cơ thể', P1)}
   ${sec('Phần hai – Xét nghiệm và chẩn đoán hình ảnh', P2)}
   <h3>Phần ba – Thân, Tâm, Trí</h3>
   <p><b>Thân.</b></p>${T.map(x => `<p>• ${esc(x)}</p>`).join('')}
   <p><b>Tâm.</b> ${/ngủ|thức giấc/i.test(all) ? 'Giấc ngủ là “70 phần”: ngủ khoảng 21–23 giờ, sau 21 giờ không động não, thở 4-7-8 bốn chu kỳ trước ngủ (0023, 0121). ' : ''}Mỗi ngày hạ “báo động” cortisol: 5 phút thở chậm, một cuộc trò chuyện ấm, một trang sách thay một tràng video ngắn (0117).</p>
   <p><b>Trí.</b> “Viên thuốc tốt nhất cho sức khoẻ là hiểu biết”: nghe lại các đoạn dưới đây, tự viết tay sơ đồ trong 3 ngày (0097, 0108).</p>
   <p><b>Vi chất.</b> Chương trình lấy bảy nhóm nền làm gốc: magie, canxi, D3 (+K2), tổng hợp + nhóm B, C, kẽm, omega-3; ngân sách hạn chế thì “tam giác vàng” magie – canxi – D3 trước (0093, 0141). ${miss.length ? 'Tủ hiện chưa có: ' + esc(miss.join(', ')) + '. ' : 'Tủ đã có đủ bảy nhóm. '}Ứng dụng không ghi liều như chỉ định; liều chương trình nói cao hơn khuyến nghị chung (nhóm D) chỉ để đối chiếu, cần bác sĩ khi vượt mức trần.</p>
   ${meds.filter(m => !m.hi).map(m => `<div class="corr"><b>${esc(m.n)}</b>: ${esc(m.note)}</div>`).join('')}
   ${recs.length ? `<h3>Nên nghe lại</h3>${recs.map(r => `<p><b>${esc(r.s)}</b></p>${r.clips.map(c => clipRow(c)).join('')}${r.eps.map(e => `<p class="note">Số ${esc(e.id)} · ${esc(e.title)}</p>`).join('')}`).join('')}` : ''}
   <div class="row" style="margin-top:14px"><button class="btn o" id="aigo">Viết thành bản nhận xét văn xuôi bằng AI</button><button class="btn ghost" id="repdl">Tải bản nhận xét</button></div>
   <p class="note" id="aist"></p><div id="aiout"></div>
  </div>`;
};
const clipRow = c => `<div class="clip"><div><b>${esc(c.t)}</b><div class="m">${esc(c.c)} · ${esc(CODES[c.g] || c.g)} · ${esc(c.m)}</div>${c.s ? `<div class="note">${esc(c.s)}</div>` : ''}</div><div class="row" style="justify-content:flex-end">${/^https:\/\//.test(c.u) ? `<a class="play" href="${esc(c.u)}" target="_blank" rel="noopener">▶ ${esc((c.m || '').split(/\s*[–-]\s*/)[0])}</a>` : ''}<button class="btn ghost sm" data-read="${esc(c.c)}">Đọc</button></div></div>`;
document.addEventListener('click', e => { const b = e.target.closest('[data-read]'); if (b) openCode(b.dataset.read); const r = e.target.closest('[data-readep]'); if (r) { libView.ep = r.dataset.readep; libView.doc = 'dt'; libView.code = null; go('thu-vien'); } });

const bindReport = (o, p) => {
  const go = $('#aigo'); if (!go) return;
  $('#repdl').onclick = () => saveFile('nhan-xet-' + norm(o.alias || p.name).replace(/[^a-z0-9]+/g, '-') + '.txt', $('#repcard').innerText, $('#aist'));
  go.onclick = async () => {
    if (!aiReady()) { $('#aist').textContent = 'Chưa bật AI. Vào tab Kết nối & cài đặt để chọn cách dùng AI.'; return; }
    go.disabled = true; $('#aist').textContent = 'AI đang viết…';
    const all = [o.symptoms, o.history, o.labs, o.food].join(' ');
    const ctx = SYMAP.filter(s => s[0].test(all)).map(s => s[1]).concat(['bảy nhóm vi chất']).slice(0, 5).flatMap(s => search(s, { ne: 2, nc: 0 }).eps);
    const uniq = [...new Map(ctx.map(e => [e.id, e])).values()].slice(0, 6);
    const kb = uniq.map(e => `[${e.id}] ${e.title}\n` + (e.corePoints || []).map(c => `- (${(c.labels || []).map(l => LABEL[l]).join(', ')}) ${c.text}`).join('\n') + (e._corr.length ? '\nSổ đính chính:\n' + e._corr.slice(0, 4).map(c => `- [${c.group} ${GROUP[c.group]}${c.risk ? ', rủi ro cao' : ''}] ${c.claim} → ${c.evidence}`).join('\n') : '')).join('\n\n');
    const prompt = `Bạn là trợ lý biên soạn của ứng dụng "Mầm Hiểu", tổng hợp kiến thức từ kênh YouTube Bác sĩ Trần Văn Phúc Official. Hãy viết BẢN NHẬN XÉT THAM KHẢO bằng tiếng Việt, theo KHUNG của chuyên mục "Sức khoẻ của bạn":
1) Mở đầu: hai câu thơ hoặc một châm ngôn TỰ VIẾT gợi đúng hoàn cảnh người này (không gán cho Bs. Phúc), rồi một đoạn ngắn thấu cảm câu chuyện.
2) Phần một – Phân tích chỉ số cơ thể.
3) Phần hai – Phân tích xét nghiệm và chẩn đoán hình ảnh.
4) Phần ba – Hướng dẫn chăm sóc toàn diện Thân – Tâm – Trí; vi chất theo bảy nhóm nền (magie, canxi, D3+K2, tổng hợp + nhóm B, C, kẽm, omega-3).
5) Lời kết ấm áp và một phương châm sống.
Giọng văn: ấm áp, giàu hình ảnh, dùng ẩn dụ đời thường, nhưng chính xác.
QUY TẮC BẮT BUỘC: không chẩn đoán; không ghi liều như chỉ định; không khuyên bỏ, giảm hay đổi thuốc; dấu hiệu nguy hiểm thì khuyên đi khám ngay; ý nào là quan điểm riêng của chương trình hoặc nằm trong sổ đính chính thì nói rõ (vd "theo quan điểm chương trình", "y văn hiện hành cho rằng…"); trích mã số [0xxx] khi dùng ý từ bộ tri thức; không viết như thể Bs. Phúc đang nói. Kết thúc bằng dòng: "Bản nhận xét do ứng dụng tạo để tham khảo, không phải lời Bs. Phúc, không thay khám bệnh."
Độ dài khoảng 700–1000 từ.

HỒ SƠ (ẩn danh): ${JSON.stringify(o)}
VI CHẤT ĐANG DÙNG (tủ): ${JSON.stringify(totals(p.id))}
BẢN PHÂN TÍCH SỐ LIỆU CỦA ỨNG DỤNG: ${$('#repcard').innerText.slice(0, 3000)}

BỘ TRI THỨC LIÊN QUAN:
${kb}`;
    const box = $('#aiout'); box.innerHTML = '<div class="out" id="aitext"></div>';
    try { await aiText(prompt, ({ text }) => { $('#aitext').textContent = text; }, 'complex'); $('#aist').textContent = 'Xong. Nhớ đọc lại trước khi gửi cho ai.'; }
    catch (e) { $('#aist').textContent = 'AI chưa viết được (' + (e.code || 'lỗi') + ').'; }
    go.disabled = false;
  };
};

/* ================= TRA CỨU ================= */
let lastQ = '', lastG = '';
const traView = { mode: 'tu', ep: null };
/* Nghe lại theo số: các đoạn của một số theo thứ tự thời gian + đoạn liên quan ở số khác (đo bằng từ hiếm dùng chung) */
const STOPW = new Set('cua cac nhung mot nguoi khong duoc trong voi cho khi lam nhu the nao bac phuc benh suc khoe hay tai sao vay cung con rat qua tren duoi theo mien bang hon nhat nhieu biet can phai thi den giua sau truoc'.split(' '));
let RELIDX = null;
const relIndex = () => {
  if (RELIDX) return RELIDX;
  const df = new Map(), tok = new Map();
  CLIPS.forEach(c => { const t = new Set(norm(c.t + ' ' + (c.s || '')).split(/[^a-z0-9]+/).filter(w => w.length >= 3 && !STOPW.has(w))); tok.set(c, t); t.forEach(w => df.set(w, (df.get(w) || 0) + 1)); });
  const N = CLIPS.length, idf = w => { const d = df.get(w) || 1; return d < 3 || d > N * 0.04 ? 0 : Math.log(N / d); };
  return (RELIDX = { tok, idf });
};
const relatedTo = (words, notEp, n) => {
  const { tok, idf } = relIndex();
  return CLIPS.filter(c => c.ep !== notEp).map(c => { let sc = 0; const hit = []; words.forEach(([w, wt]) => { if (tok.get(c).has(w)) { sc += wt; hit.push(w); } }); return [sc, c, hit]; })
    .filter(x => x[0] > 0 && x[2].length >= 2).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
};
const clipWords = cs => { const { tok, idf } = relIndex(), sc = new Map(); cs.forEach(c => tok.get(c).forEach(w => { const v = idf(w); if (v) sc.set(w, (sc.get(w) || 0) + v); })); return [...sc].sort((a, b) => b[1] - a[1]); };
const vNgheLai = v => {
  const eps = KB.episodes.slice().sort((a, b) => b.id.localeCompare(a.id));
  if (window.__soDeep) { traView.ep = window.__soDeep; window.__soDeep = null; }
  const e = eps.find(x => x.id === traView.ep) || eps[0]; traView.ep = e.id;
  const vid = VIDS[e.id], cs = CLIPS.filter(c => c.ep === e.id).sort((a, b) => (a.st || 0) - (b.st || 0));
  const words = clipWords(cs).slice(0, 18), rel = relatedTo(words, e.id, 24);
  const relEps = [...new Set(rel.map(c => c.ep))].slice(0, 8);
  $('#nlbox').innerHTML = `
   <div class="card" style="margin-top:12px"><span class="code">Số ${esc(e.id)}</span> <span class="note">· ${esc(new Date(e.airDate + 'T00:00').toLocaleDateString('vi-VN'))}${vid && vid.d ? ' · ' + Math.round(vid.d / 60) + ' phút' : ''}${vid && vid.v ? ' · ' + vid.v.toLocaleString('vi-VN') + ' lượt xem' : ''}</span>
    <h2 style="margin:6px 0">${esc(e.title)}</h2><p class="note">${esc(e.summary || '')}</p>
    <div class="row">${vid && /^https:\/\//.test(vid.u) ? `<a class="play" href="${esc(vid.u)}" target="_blank" rel="noopener">▶ Cả số trên YouTube</a>` : ''}<a class="btn ghost sm" href="../khan-gia/#so-${parseInt(e.id, 10)}">Khán giả bình luận gì ở số này</a><button class="btn ghost sm" id="nlprev">‹ Số trước</button><button class="btn ghost sm" id="nlnext">Số sau ›</button></div></div>
   <div class="res" style="margin-top:12px">
    <div><h2>Các đoạn của số ${parseInt(e.id, 10)} (${cs.length})</h2><p class="note">Xếp theo thứ tự trong buổi phát. Bấm ▶ để nghe đúng giây; “Liên quan” mở các đoạn cùng ý ở số khác.</p>
     ${cs.map(c => clipRow(c).replace(/<\/div><\/div>$/, `<button class="btn ghost sm" data-rel="${esc(c.c)}">Liên quan</button></div></div><div class="relbox" id="rel-${esc(c.c)}" hidden></div>`)).join('') || '<p class="note">Số này chưa có trích đoạn.</p>'}</div>
    <div><h2>Đoạn liên quan ở các số khác</h2><p class="note">Tìm theo những từ đặc trưng của số này: ${words.slice(0, 8).map(w => esc(w[0])).join(', ')}.</p>
     ${relEps.length ? `<div class="chips">${relEps.map(x => `<button class="chip" data-nlso="${x}">Số ${parseInt(x, 10)}</button>`).join('')}</div>` : ''}
     ${rel.map(clipRow).join('') || '<p class="note">Chưa tìm thấy đoạn liên quan.</p>'}</div>
   </div>`;
  const ix = eps.indexOf(e);
  $('#nlprev').disabled = ix >= eps.length - 1; $('#nlnext').disabled = ix <= 0;
  $('#nlprev').onclick = () => pickEp(eps[ix + 1].id); $('#nlnext').onclick = () => pickEp(eps[ix - 1].id);
  v.querySelectorAll('[data-nlso]').forEach(b => b.onclick = () => pickEp(b.dataset.nlso));
  v.querySelectorAll('[data-rel]').forEach(b => b.onclick = () => {
    const box = document.getElementById('rel-' + b.dataset.rel); box.hidden = !box.hidden; if (box.hidden || box.dataset.done) return;
    const c = CLIPS.find(x => x.c === b.dataset.rel), r = relatedTo(clipWords([c]).slice(0, 10), c.ep, 5);
    box.innerHTML = r.length ? r.map(clipRow).join('') : '<p class="note">Chưa thấy đoạn cùng ý ở số khác.</p>'; box.dataset.done = 1;
  });
  $('#nlq').value = parseInt(e.id, 10) + ' · ' + e.title;
};
const pickEp = id => { traView.ep = id; try { history.replaceState(null, '', '#tra-cuu/so-' + id); } catch (e) {} vNgheLai($('#view')); window.scrollTo(0, 0); };
const vSearch = v => {
  if (window.__soDeep) traView.mode = 'so';
  if (window.__qDeep != null) { lastQ = window.__qDeep; window.__qDeep = null; traView.mode = 'tu'; window.__soDeep = null; }
  const modeBar = `<div class="chips" role="group" aria-label="Cách tra cứu"><button class="chip ${traView.mode !== 'so' ? 'on' : ''}" data-tm="tu">Tìm theo từ khoá</button><button class="chip ${traView.mode === 'so' ? 'on' : ''}" data-tm="so">Nghe lại theo từng số</button></div>`;
  if (traView.mode === 'so') {
    const eps = KB.episodes.slice().sort((a, b) => b.id.localeCompare(a.id));
    v.innerHTML = `<h1>Tra cứu & nghe lại</h1><p class="lede">Chọn một số để nghe lại từng đoạn theo thứ tự trong buổi phát, rồi mở các đoạn cùng ý ở những số khác.</p>${modeBar}
     <form class="sbox" id="nlform"><input id="nlq" list="nlds" placeholder="Gõ số (143) hoặc vài chữ trong tên số" aria-label="Chọn số phát sóng"><datalist id="nlds">${eps.map(e => `<option value="${parseInt(e.id, 10)} · ${esc(e.title)}"></option>`).join('')}</datalist><button class="btn">Mở</button></form><div id="nlbox"></div>`;
    const find = q => { q = norm(q.trim()); const m = q.match(/^(\d{1,4})/); if (m) return eps.find(e => +e.id === +m[1]); return eps.find(e => norm(e.title).includes(q)); };
    $('#nlform').onsubmit = ev => { ev.preventDefault(); const e = find($('#nlq').value); if (e) pickEp(e.id); };
    $('#nlq').onchange = () => { const e = find($('#nlq').value); if (e) pickEp(e.id); };
    $('#nlq').onfocus = function () { this.select(); };
    v.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { traView.mode = b.dataset.tm; try { history.replaceState(null, '', '#tra-cuu'); } catch (e) {} render(); });
    vNgheLai(v); return;
  }
  v.innerHTML = `
  <h1>Tra cứu & nghe lại</h1>
  <p class="lede">${KB.episodes.length} số phát sóng, ${CLIPS.length.toLocaleString('vi-VN')} trích đoạn có mốc thời gian. Gõ bệnh, triệu chứng, vi chất hay câu hỏi; bấm ▶ để mở YouTube đúng đoạn đó.</p>
  ${modeBar}
  <form class="sbox" id="sform"><input id="q" placeholder="Ví dụ: chuột rút ban đêm, magie oxit, gan nhiễm mỡ" value="${esc(lastQ)}" aria-label="Từ khoá"><button class="btn">Tìm</button></form>
  <div class="chips"><span class="note">Triệu chứng, bệnh:</span>${SYMPTOMS.map(s => `<button class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>
  <div class="chips"><span class="note">Vi chất:</span>${NUT_CHIPS.map(s => `<button class="chip" data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>
  <div class="chips"><span class="note">Lọc trích đoạn:</span><button class="chip ${!lastG ? 'on' : ''}" data-g="">Tất cả</button>${Object.entries(CODES).map(([k, n]) => `<button class="chip ${lastG === k ? 'on' : ''}" data-g="${esc(k)}">${esc(n)}</button>`).join('')}</div>
  <div id="sres"></div>`;
  const run = () => {
    const q = $('#q').value.trim(); lastQ = q;
    if (!q) { $('#sres').innerHTML = '<p class="note">Chọn một chủ đề ở trên để bắt đầu.</p>'; return; }
    const r = search(q, { g: lastG });
    $('#sres').innerHTML = `
     <div class="row" style="margin:6px 0 14px"><button class="btn o sm" id="ask">Hỏi AI tóm tắt từ các kết quả này</button><span class="note" id="askst"></span></div><div id="askout"></div>
     <div class="res">
      <div><h2>Số phát sóng liên quan (${r.eps.length})</h2>${r.eps.map(e => epCard(e)).join('') || '<p class="note">Không thấy số nào.</p>'}</div>
      <div><h2>Trích đoạn nghe lại (${r.clips.length})</h2>${r.clips.map(clipRow).join('') || '<p class="note">Không thấy trích đoạn nào.</p>'}</div>
     </div>`;
    v.querySelectorAll('[data-ep]').forEach(b => b.onclick = () => { const box = b.closest('.ep').querySelector('.more'); box.hidden = !box.hidden; b.textContent = box.hidden ? 'Xem ý cốt lõi, đính chính, các đoạn' : 'Thu gọn'; });
    $('#ask').onclick = () => askAI(q, r);
  };
  $('#sform').onsubmit = e => { e.preventDefault(); run(); };
  v.querySelectorAll('[data-tm]').forEach(b => b.onclick = () => { traView.mode = b.dataset.tm; if (b.dataset.tm === 'so') try { history.replaceState(null, '', '#tra-cuu/so-' + (traView.ep || KB.episodes.map(e => e.id).sort().pop())); } catch (e) {} render(); });
  v.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { $('#q').value = b.dataset.q; run(); });
  v.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { lastG = b.dataset.g; v.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); run(); });
  run();
};
const epCard = e => {
  const vid = VIDS[e.id], ec = CLIPS.filter(c => c.ep === e.id);
  return `<div class="ep"><span class="code">Số ${esc(e.id)}</span> <span class="note">· ${esc(new Date(e.airDate + 'T00:00').toLocaleDateString('vi-VN'))}${vid && vid.d ? ' · ' + Math.round(vid.d / 60) + ' phút' : ''}</span>
   <h3>${esc(e.title)}</h3><p class="note" style="margin:0 0 6px">${esc((e.summary || '').slice(0, 220))}${(e.summary || '').length > 220 ? '…' : ''}</p>
   <div class="row"><button class="btn ghost sm" data-ep="${esc(e.id)}">Xem ý cốt lõi, đính chính, các đoạn</button><button class="btn ghost sm" data-readep="${esc(e.id)}">Đọc Đối thoại, Cẩm nang</button>${vid && /^https:\/\//.test(vid.u) ? `<a class="play" href="${esc(vid.u)}" target="_blank" rel="noopener">▶ Cả số</a>` : ''}</div>
   <div class="more" hidden>
     <ul class="pts">${(e.corePoints || []).map(c => `<li>${(c.labels || []).map(l => `<span class="tag t-${esc(l)}">${esc(LABEL[l] || l)}</span>`).join('')} ${esc(c.text)}</li>`).join('')}</ul>
     ${e._corr.length ? `<h3 style="margin-top:10px">Sổ đính chính của số này</h3>${e._corr.map(c => `<div class="corr ${c.risk ? 'hi' : ''}"><b>${esc(c.group)} · ${esc(GROUP[c.group] || '')}${c.risk ? ' · rủi ro cao' : ''}</b><br>Bài giảng: ${esc(c.claim)}<br>Y văn: ${esc(c.evidence)}</div>`).join('')}` : ''}
     ${(e.actionsToday || []).length ? `<h3 style="margin-top:10px">Ba việc làm ngay</h3><ul class="pts">${e.actionsToday.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` : ''}
     ${(e.redFlags || []).length ? `<div class="alert r"><b>Dấu hiệu cần đi khám:</b> ${esc(e.redFlags.join('; '))}</div>` : ''}
     ${ec.length ? `<h3 style="margin-top:10px">${ec.length} trích đoạn của số này</h3>${ec.slice(0, 40).map(clipRow).join('')}` : ''}
   </div></div>`;
};
const askAI = async (q, r) => {
  if (!aiReady()) { $('#askst').textContent = 'Chưa bật AI (tab Kết nối & cài đặt).'; return; }
  $('#askst').textContent = 'AI đang đọc các kết quả…';
  const kb = r.eps.slice(0, 5).map(e => `[${e.id}] ${e.title}\n` + (e.corePoints || []).map(c => `- (${(c.labels || []).map(l => LABEL[l]).join(', ')}) ${c.text}`).join('\n') + (e._corr.length ? '\nSổ đính chính:\n' + e._corr.slice(0, 5).map(c => `- [${c.group}${c.risk ? ', rủi ro cao' : ''}] ${c.claim} → ${c.evidence}`).join('\n') : '')).join('\n\n');
  const cl = r.clips.slice(0, 15).map(c => `${c.c} | ${c.t} | ${c.m} | ${c.s}`).join('\n');
  $('#askout').innerHTML = '<div class="out" id="asktext"></div><div id="askclips"></div>';
  try {
    const res = await aiText(`Câu hỏi của người dùng: "${q}".\nChỉ dựa vào bộ tri thức dưới đây (tổng hợp từ kênh YouTube Bác sĩ Trần Văn Phúc Official), trả lời ngắn gọn bằng tiếng Việt (tối đa 250 từ), trích mã số [0xxx], giữ đúng nhãn (Y văn xác nhận / Quan điểm của BS. Phúc / Đang tranh luận), nêu điểm sổ đính chính nếu liên quan. Không ghi liều như chỉ định, không khuyên bỏ hay đổi thuốc, không viết như lời Bs. Phúc. Cuối cùng ghi "Nên nghe:" và 2–4 mã trích đoạn phù hợp nhất (dạng 0123-AB01).\n\nBỘ TRI THỨC:\n${kb}\n\nTRÍCH ĐOẠN:\n${cl}`, ({ text }) => { $('#asktext').textContent = text; }, 'default');
    const codes = [...new Set((res.text.match(/\d{4}-[A-Z]{2}\d{2}/g) || []))];
    $('#askclips').innerHTML = CLIPS.filter(c => codes.includes(c.c)).map(clipRow).join('');
    $('#askst').textContent = 'Câu trả lời do AI tóm tắt, hãy nghe lại đoạn gốc để chắc chắn.';
  } catch (e) { $('#askst').textContent = 'AI chưa trả lời được (' + (e.code || 'lỗi') + ').'; }
};

/* ================= KẾT NỐI & CÀI ĐẶT ================= */
const APPS_SCRIPT = `// Dán vào Google Sheet của bạn: Tiện ích mở rộng → Apps Script → Triển khai → Ứng dụng web (Bất kỳ ai có đường liên kết)
const SHEETS = ['NguoiDung','TuViChat','DangDung','XetNghiem','NhatKy','HoSo','DonThuoc','HoSoTep','SuaLoi'];
function doGet(e){ return out(readAll()); }
function doPost(e){
  const body = JSON.parse(e.postData.contents);   // {table:'NhatKy', rows:[{...}]} hoặc {file:{name,type,data(base64)}}
  if (body.file){ const it = DriveApp.getFoldersByName('Mầm Hiểu – Hồ sơ'); const fd = it.hasNext() ? it.next() : DriveApp.createFolder('Mầm Hiểu – Hồ sơ');
    const f = fd.createFile(Utilities.newBlob(Utilities.base64Decode(body.file.data), body.file.type, body.file.name)); return out({ok:true, url:f.getUrl()}); }
  const sh = sheet(body.table); const rows = body.rows || [];
  if (body.replace) sh.clear();
  if (rows.length){
    const head = sh.getLastRow() ? sh.getRange(1,1,1,sh.getLastColumn()).getValues()[0] : Object.keys(rows[0]);
    if (!sh.getLastRow()) sh.appendRow(head);
    rows.forEach(r => sh.appendRow(head.map(h => typeof r[h]==='object' ? JSON.stringify(r[h]) : (r[h] ?? ''))));
  }
  return out({ok:true, table: body.table, added: rows.length});
}
function sheet(n){ const ss = SpreadsheetApp.getActive(); return ss.getSheetByName(n) || ss.insertSheet(n); }
function readAll(){ const o={}; SHEETS.forEach(n=>{ const v=sheet(n).getDataRange().getValues(); const h=v.shift()||[]; o[n]=v.map(r=>Object.fromEntries(h.map((k,i)=>[k,r[i]]))); }); return o; }
function out(o){ return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }`;
const tables = () => ({
  NguoiDung: S.people.map(p => ({ id: p.id, ten: p.name, namSinh: p.birth, gioi: p.sex, canNang: p.w, thuc: p.wake, ngu: p.sleep, sang: p.b, trua: p.l, toi: p.d, thuoc: p.meds, nuoc: p.water, luongCan: JSON.stringify(p.targets || {}) })),
  TuViChat: S.bottles.map(b => ({ id: b.id, ten: b.name, hang: b.brand, khauPhan: b.serving, soVien: b.count, nguoiDung: S.people.filter(p => p.use?.[b.id]?.on).map(p => p.name).join(', '), thanhPhan: JSON.stringify(b.ing), taDuoc: b.other, kiemDinh: b.certs, diem: evalBottle(b).pass + '/' + evalBottle(b).total })),
  DangDung: S.people.flatMap(p => plan(p).on.map(b => ({ nguoi: p.name, lo: b.name, vienNgay: plan(p).pills[b.id], batDau: p.use[b.id].start }))),
  XetNghiem: Object.entries(S.labs).flatMap(([pid, a]) => a.map(l => ({ nguoi: pid, ngay: l.d, chiSo: l.k, giaTri: l.v }))),
  NhatKy: Object.entries(S.logs).flatMap(([d, o]) => Object.entries(o).filter(x => x[1]).map(([k]) => ({ ngay: d, nguoi: k.split('|')[0], muc: k.split('|')[1] }))),
  HoSo: Object.entries(S.profiles).map(([pid, o]) => ({ nguoi: pid, ...o }))
});
const toCSV = rows => { if (!rows.length) return ''; const h = Object.keys(rows[0]); const q = x => '"' + String(x ?? '').replace(/"/g, '""') + '"'; return '\ufeff' + [h.map(q).join(','), ...rows.map(r => h.map(k => q(r[k])).join(','))].join('\n'); };
const vSettings = v => {
  const st = S.settings;
  v.innerHTML = `
  <h1>Kết nối & cài đặt</h1>
  <p class="lede">Dữ liệu của mỗi người nằm trên Google Sheet của chính họ. AI dùng API key do chủ ứng dụng cấp hoặc key riêng của người dùng. Khi chưa kết nối, mọi thứ lưu trong trình duyệt của máy này.</p>
  <div class="grid2">
   <div>
    <div class="card"><h3>Tôi và người thân cần nhắc</h3><p class="note">Dòng đầu là bạn. Người thân có ứng dụng riêng; ở đây chỉ để nhắc họ uống.</p>
      <div class="scroll"><table><thead><tr><th>Tên</th><th>Năm sinh</th><th>Giới</th><th>Cân nặng</th><th></th></tr></thead><tbody>
      ${S.people.map(p => `<tr><td><input data-pp="${esc(p.id)}|name" value="${esc(p.name)}" aria-label="Tên"></td><td><input type="number" data-pp="${esc(p.id)}|birth" value="${esc(p.birth)}" style="width:90px" aria-label="Năm sinh"></td><td><select data-pp="${esc(p.id)}|sex" aria-label="Giới"><option ${p.sex === 'nữ' ? 'selected' : ''}>nữ</option><option ${p.sex === 'nam' ? 'selected' : ''}>nam</option></select></td><td><input type="number" data-pp="${esc(p.id)}|w" value="${esc(p.w)}" style="width:80px" aria-label="Cân nặng"></td><td>${p.role !== 'me' ? `<button class="btn ghost sm" data-pdel="${esc(p.id)}">Xoá</button>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <button class="btn ghost sm" id="padd" style="margin-top:8px">+ Thêm người thân cần nhắc</button>
    </div>
    <div class="card" style="margin-top:14px"><h3>Trí tuệ nhân tạo (đọc nhãn, phiếu xét nghiệm, hồ sơ)</h3>
      <label class="inl"><input type="radio" name="ai" value="claude" ${st.ai !== 'key' ? 'checked' : ''}> Claude trong claude.ai (chỉ chạy khi mở Mầm Hiểu bên trong claude.ai, không cần key)</label>
      <label class="inl"><input type="radio" name="ai" value="key" ${st.ai === 'key' ? 'checked' : ''}> API Anthropic (bản độc lập trên web, điện thoại)</label>
      <div id="keybox" ${st.ai === 'key' ? '' : 'hidden'}>
        <div class="chips"><button class="chip ${st.keyMode !== 'own' ? 'on' : ''}" data-km="owner">Dùng key của chủ ứng dụng</button><button class="chip ${st.keyMode === 'own' ? 'on' : ''}" data-km="own">Dùng key riêng của tôi</button></div>
        ${st.keyMode === 'own' ? `<label for="apikey">API key của bạn</label><input id="apikey" type="password" autocomplete="off" placeholder="sk-ant-…" value="${esc(st.apiKey)}">
        <details><summary>Cách lấy API key (khoảng 5 phút)</summary><ol class="simy">
          <li>Mở <b>console.anthropic.com</b>, đăng nhập bằng email.</li>
          <li>Vào <b>Billing</b>, nạp ít nhất 5 USD bằng thẻ quốc tế (Visa, Mastercard).</li>
          <li>Vào <b>API Keys → Create Key</b>, đặt tên “Mầm Hiểu”, bấm tạo và chép chuỗi bắt đầu bằng <code>sk-ant-</code> (chỉ hiện một lần).</li>
          <li>Dán vào ô trên. Nên đặt giới hạn chi tiêu tháng trong <b>Limits</b> (ví dụ 5 USD).</li>
          <li>Chi phí tham khảo: đọc một phiếu xét nghiệm khoảng 300–600 đồng với Opus 5.5, khoảng một nửa với Sonnet 5.5.</li></ol></details>
        <p class="note">Key chỉ lưu trong trình duyệt của máy này và gửi thẳng tới Anthropic, không qua máy chủ của ứng dụng.</p>` : `<label for="proxy">URL máy chủ trung gian của chủ ứng dụng</label><input id="proxy" placeholder="https://hieukhoe-ai.<ten>.workers.dev" value="${esc(st.proxyUrl || '')}">
        <p class="note">Key của chủ ứng dụng nằm trên máy chủ trung gian, người dùng không thấy; máy chủ chỉ nhận yêu cầu từ trang của ứng dụng và giới hạn mô hình, độ dài.</p>
        <details><summary>Mã máy chủ trung gian (Cloudflare Workers) cho chủ ứng dụng</summary><pre>${esc(PROXY_CODE)}</pre></details>`}
        <label for="model">Mô hình</label><select id="model">${AI_MODELS.map(([m, n]) => `<option value="${m}" ${st.model === m ? 'selected' : ''}>${n}</option>`).join('')}</select>
        <div class="row" style="margin-top:8px"><button class="btn ghost sm" id="aitest">Thử kết nối AI</button></div>
      </div>
      <p class="note">AI đang dùng: <b id="aistate">${esc(aiLabel())}</b></p>
    </div>
   </div>
   <div>
    <div class="card"><h3>Google Sheet của bạn</h3>
      <ol class="note" style="padding-left:18px;margin:6px 0">
        <li>Tạo một Google Sheet trống bằng tài khoản Google của bạn. Tệp hồ sơ sẽ vào thư mục “Mầm Hiểu – Hồ sơ” trong Drive của chính tài khoản đó.</li>
        <li>Tiện ích mở rộng → Apps Script, dán đoạn mã dưới đây, lưu.</li>
        <li>Triển khai → Ứng dụng web, quyền truy cập “Bất kỳ ai có đường liên kết”, chép URL.</li>
        <li>Dán URL vào ô dưới và bấm Đồng bộ.</li>
      </ol>
      <details><summary>Mã Apps Script</summary><pre id="gscode">${esc(APPS_SCRIPT)}</pre><button class="btn ghost sm" id="gscopy">Chép mã</button></details>
      <label for="sheet">URL ứng dụng web Apps Script</label><input id="sheet" placeholder="https://script.google.com/macros/s/…/exec" value="${esc(st.sheetUrl)}">
      <div class="row" style="margin-top:10px"><button class="btn" id="sync">Đồng bộ lên Sheet</button><button class="btn ghost" id="csv">Xuất CSV để nhập tay</button></div>
      <p class="note" id="syncst">Các trang tính: NguoiDung, TuViChat, DangDung, XetNghiem, NhatKy, HoSo, DonThuoc, HoSoTep (hồ sơ AI đã đọc), SuaLoi (chỗ chưa rõ đã sửa).</p>
    </div>
    <div class="card" style="margin-top:14px"><h3>Bộ tri thức</h3>
      <p class="note">Phiên bản ${esc(KB.version)} · cập nhật ${esc(KB.updated)} · ${KB.episodes.length} số · ${KB.corrections.length} điểm sổ đính chính · ${CLIPS.length.toLocaleString('vi-VN')} trích đoạn có mốc. Khi bộ tri thức có số mới, xuất bản lại ứng dụng để lấy bản mới.</p>
      <p class="note">${esc(KB.disclaimer)}</p>
      <div class="row"><button class="btn ghost sm" id="reset">Xoá dữ liệu, bắt đầu lại từ mẫu</button></div>
    </div>
   </div>
  </div>`;
  v.querySelectorAll('[data-pp]').forEach(i => i.onchange = () => { const [id, k] = i.dataset.pp.split('|'); const p = S.people.find(x => x.id === id); p[k] = i.type === 'number' ? +i.value : i.value; save(); renderPeople(); });
  v.querySelectorAll('[data-pdel]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chắc chưa?'; return; } S.people = S.people.filter(p => p.id !== b.dataset.pdel); if (!S.people.find(p => p.id === S.active)) S.active = S.people[0].id; save(); renderPeople(); vSettings(v); });
  $('#padd').onclick = () => { const id = uid(); S.people.push({ id, role: 'nhac', name: 'Người thân (nhắc)', birth: 1960, sex: 'nữ', w: 55, wake: '06:00', sleep: '22:30', b: '07:00', l: '12:00', d: '19:00', meds: '', water: 2000, targets: {}, use: {} }); save(); renderPeople(); vSettings(v); };
  v.querySelectorAll('[name=ai]').forEach(r => r.onchange = () => { st.ai = r.value; save(); $('#keybox').hidden = st.ai !== 'key'; $('#aistate').textContent = aiLabel(); });
  v.querySelectorAll('[data-km]').forEach(b => b.onclick = () => { st.keyMode = b.dataset.km; save(); vSettings(v); });
  const ak = $('#apikey'); if (ak) ak.onchange = e => { st.apiKey = e.target.value.trim(); save(); $('#aistate').textContent = aiLabel(); };
  const px = $('#proxy'); if (px) px.onchange = e => { st.proxyUrl = e.target.value.trim(); save(); $('#aistate').textContent = aiLabel(); };
  const at = $('#aitest'); if (at) at.onclick = async () => { at.textContent = 'Đang thử…'; try { const r = await aiJSON('Trả về JSON {"ok":true,"loi_chao":"xin chào bằng tiếng Việt, 5 từ"}'); at.textContent = 'Kết nối được: ' + (r.loi_chao || 'ok'); } catch (e) { at.textContent = 'Chưa kết nối được: ' + (e.message || e.code); } };
  $('#model').onchange = e => { st.model = e.target.value; save(); };
  $('#sheet').onchange = e => { st.sheetUrl = e.target.value.trim(); save(); };
  $('#gscopy').onclick = async () => { try { await navigator.clipboard.writeText(APPS_SCRIPT); $('#gscopy').textContent = 'Đã chép'; } catch (e) { $('#gscopy').textContent = 'Hãy bôi đen để chép'; } };
  $('#sync').onclick = async () => {
    const url = $('#sheet').value.trim(); if (!/^https:\/\/script\.google\.com\//.test(url)) { $('#syncst').textContent = 'URL phải bắt đầu bằng https://script.google.com/'; return; }
    $('#syncst').textContent = 'Đang gửi…';
    try { for (const [table, rows] of Object.entries(tables())) await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ table, rows, replace: true }) }); $('#syncst').textContent = 'Đã gửi 6 bảng. Mở Sheet để kiểm tra.'; }
    catch (e) { $('#syncst').textContent = 'Chưa gửi được dữ liệu nên chưa đồng bộ. Kiểm tra lại URL; tạm thời dùng “Xuất CSV”.'; }
  };
  $('#csv').onclick = async () => { const t = tables(); for (const [n, rows] of Object.entries(t)) { if (rows.length) await saveFile('hieukhoe-' + n + '.csv', toCSV(rows), $('#syncst')); } };
  $('#reset').onclick = () => { const b = $('#reset'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Bấm lần nữa để xoá hết'; return; } S = seed(); save(); renderPeople(); go('hom-nay'); };
};


/* ================= VÒNG 4 ================= */

/* ---------- AI: Claude trong claude.ai, key riêng, hoặc key chủ ứng dụng qua máy chủ trung gian ---------- */
const AI_MODELS = [['claude-opus-5-5', 'Claude Opus 5.5 (đọc chính xác nhất, mặc định)'], ['claude-sonnet-5-5', 'Claude Sonnet 5.5 (nhanh, rẻ hơn khoảng một nửa)'], ['claude-haiku-5-5', 'Claude Haiku 5.5 (rẻ nhất, hợp việc đơn giản)']];
const aiMode = () => { const st = S.settings; if (st.ai === 'key' && st.keyMode === 'own' && st.apiKey) return 'own'; if (st.ai === 'key' && st.keyMode === 'owner' && /^https:\/\//.test(st.proxyUrl || '')) return 'owner'; return sample ? 'claude' : null; };
const aiReady = () => !!aiMode();
const aiLabel = () => ({ own: 'key riêng của bạn (' + S.settings.model + ')', owner: 'key do chủ ứng dụng cấp (' + S.settings.model + ')', claude: 'Claude của người xem trên claude.ai' })[aiMode()] || 'chưa sẵn sàng';
/* files: mảng Blob/File ảnh hoặc PDF */
const aiJSON = async (prompt, files = []) => {
  const mode = aiMode(); if (!mode) throw { code: 'no_ai', message: 'Chưa bật AI (xem tab Kết nối & cài đặt)' };
  if (mode === 'claude') {
    const imgs = []; for (const f of files) { if (/pdf/i.test(f.type)) imgs.push(...await pdfToImages(f)); else imgs.push(f); }
    return sample.json(prompt, { images: imgs, modelTier: 'default' });
  }
  const content = [];
  for (const f of files) { const data = await toB64(f); content.push(/pdf/i.test(f.type) ? { type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } } : { type: 'image', source: { type: 'base64', media_type: f.type || 'image/jpeg', data } }); }
  content.push({ type: 'text', text: prompt + '\nChỉ trả về đúng một đối tượng JSON, không kèm lời giải thích.' });
  const body = { model: S.settings.model || 'claude-opus-5-5', max_tokens: 16000, messages: [{ role: 'user', content }] };
  const headers = { 'content-type': 'application/json' };
  if (mode === 'own') Object.assign(headers, { 'x-api-key': S.settings.apiKey, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' });
  const r = await fetch(mode === 'own' ? 'https://api.anthropic.com/v1/messages' : S.settings.proxyUrl, { method: 'POST', headers, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw { code: 'http_' + r.status, message: j.error?.message || ('Lỗi ' + r.status) };
  if (j.stop_reason === 'refusal') throw { code: 'refusal', message: 'AI từ chối đọc tệp này' };
  const txt = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('');
  const a = txt.indexOf('{'), b = txt.lastIndexOf('}'); if (a < 0) throw { code: 'parse', message: 'AI không trả về dữ liệu' };
  return JSON.parse(txt.slice(a, b + 1));
};
const PROXY_CODE = `// Máy chủ trung gian giữ API key của chủ ứng dụng (Cloudflare Workers, miễn phí 100.000 lượt/ngày)
// 1. dash.cloudflare.com → Workers → Create → dán mã này → Deploy
// 2. Settings → Variables → thêm biến bí mật ANTHROPIC_API_KEY = sk-ant-...
// 3. Chép URL https://<ten>.workers.dev vào ô "URL máy chủ trung gian" của ứng dụng
const ALLOWED_ORIGIN = 'https://ten-mien-cua-ung-dung';   // chỉ cho trang của bạn gọi
const MODELS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
export default {
  async fetch(req, env) {
    const cors = { 'Access-Control-Allow-Origin': ALLOWED_ORIGIN, 'Access-Control-Allow-Headers': 'content-type', 'Access-Control-Allow-Methods': 'POST' };
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (req.headers.get('origin') !== ALLOWED_ORIGIN) return new Response('forbidden', { status: 403 });
    const body = await req.json();
    const safe = { model: MODELS.includes(body.model) ? body.model : MODELS[0], max_tokens: Math.min(+body.max_tokens || 4000, 16000), messages: body.messages };
    const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2026-10-21' }, body: JSON.stringify(safe) });
    return new Response(r.body, { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
  }
};`;

/* ---------- Hàng đợi đồng bộ Google Sheet ---------- */
const queueRow = (table, row) => { (S.sheetQueue = S.sheetQueue || []).push({ table, row: { ...row, luc: new Date().toISOString() } }); save(); };
const syncQueue = async st => {
  const url = S.settings.sheetUrl, q = S.sheetQueue || [];
  if (!q.length) { st && (st.textContent = 'Không có dòng nào chờ đồng bộ.'); return; }
  if (!/^https:\/\/script\.google\.com\//.test(url)) { st && (st.textContent = q.length + ' dòng đang chờ. Dán URL Apps Script ở tab Kết nối để đồng bộ.'); return; }
  const by = {}; q.forEach(x => (by[x.table] = by[x.table] || []).push(x.row));
  try { for (const [table, rows] of Object.entries(by)) await fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ table, rows }) }); S.sheetQueue = []; save(); st && (st.textContent = 'Đã gửi ' + q.length + ' dòng lên Google Sheet.'); }
  catch (e) { st && (st.textContent = 'Chưa gửi được dữ liệu; ' + q.length + ' dòng vẫn chờ, sẽ gửi lại lần sau.'); }
};

/* ---------- Kho hồ sơ: AI đọc, nhận dạng, lưu số liệu ---------- */
const DOC_PROMPT = `Bạn đọc một hồ sơ y tế của người Việt (ảnh chụp hoặc PDF). Trả về JSON:
{"type":"một trong: ${DOCTYPES.join(' | ')}","date":"YYYY-MM-DD hoặc rỗng","place":"nơi khám, xét nghiệm","doctor":"",
"summary":"tóm tắt 1-2 câu tiếng Việt, không chẩn đoán thêm",
"labs":[{"name":"tên chỉ số như trên giấy","value":0,"unit":"","ref":"khoảng tham chiếu","flag":"H|L|"}],
"meds":[{"name":"","dose":"","how":""}],"diagnoses":["chẩn đoán ghi trên giấy"],"imaging":"kết luận chẩn đoán hình ảnh nếu có"}
Chỉ ghi điều thấy rõ trên tài liệu, không đoán. Dấu phẩy thập phân đổi thành dấu chấm. Che số điện thoại, số căn cước nếu có.`;
const readDoc = async (o, pid, st) => {
  if (!aiReady()) { st.textContent = 'Đã lưu ' + o.name + '. Bật AI ở tab Kết nối để ứng dụng tự đọc và lấy số liệu.'; return; }
  st.textContent = 'AI đang đọc ' + o.name + '…';
  try {
    const r = await aiJSON(DOC_PROMPT, [o.blob]);
    o.ai = r; if (r.type && DOCTYPES.includes(r.type)) o.type = r.type; if (r.date) o.docDate = r.date; o.pid = pid;
    const labs = (r.labs || []).map(it => ({ k: Object.keys(LAB).find(k => LAB[k].re.test(it.name)), v: +String(it.value).replace(',', '.'), d: r.date || todayKey(), raw: it.name, unit: it.unit || '', ref: it.ref || '' })).filter(x => !isNaN(x.v));
    const tracked = labs.filter(x => x.k);
    (S.labs[pid] = S.labs[pid] || []).push(...tracked.filter(x => !(S.labs[pid] || []).some(l => l.k === x.k && l.d === x.d)).map(x => ({ d: x.d, k: x.k, v: x.v, src: o.id })));
    labs.forEach(x => queueRow('XetNghiem', { nguoi: pid, ngay: x.d, chiSo: x.raw, ma: x.k || '', giaTri: x.v, donVi: x.unit, thamChieu: x.ref, tep: o.name }));
    (r.meds || []).forEach(m => queueRow('DonThuoc', { nguoi: pid, ngay: r.date || '', thuoc: m.name, lieu: m.dose, cach: m.how, tep: o.name }));
    queueRow('HoSoTep', { nguoi: pid, ngay: r.date || o.date, loai: o.type, noi: r.place || '', tomTat: r.summary || '', chanDoan: (r.diagnoses || []).join('; '), tep: o.name });
    try { await idb.put(o); } catch (e) {}
    save();
    st.textContent = 'AI nhận dạng: ' + o.type + (r.date ? ' ngày ' + r.date : '') + ' · ' + labs.length + ' chỉ số (' + tracked.length + ' đã vào tab Xét nghiệm) · ' + (r.meds || []).length + ' thuốc. Số liệu đã vào hàng chờ Google Sheet.';
  } catch (err) { st.textContent = 'AI chưa đọc được ' + o.name + ' (' + (err.message || err.code || 'lỗi') + '). Tệp vẫn được lưu.'; }
};
const fileVault2 = async (box, pid) => {
  let files = []; try { files = await idb.all(); } catch (e) { files = S.filesMeta || []; }
  files = files.filter(f => (f.pid || ME().id) === pid).sort((a, b) => (b.docDate || b.date).localeCompare(a.docDate || a.date));
  const q = (S.sheetQueue || []).length;
  box.innerHTML = `<div class="card"><h3>Kho hồ sơ sức khoẻ</h3>
   <p class="note">Tải lên phiếu xét nghiệm, phim chụp, đơn thuốc, giấy ra viện. AI đọc và nhận dạng loại giấy, ngày, các chỉ số, thuốc; số liệu ghi vào Google Sheet của bạn (bảng XetNghiem, DonThuoc, HoSoTep), tệp gốc vào thư mục “Mầm Hiểu – Hồ sơ” trên Drive. Khi chưa kết nối, tệp giữ trên máy này và số liệu xếp vào hàng chờ.</p>
   <div class="vflow"><span><b>1</b> Tải tệp</span><span><b>2</b> AI đọc, nhận dạng</span><span><b>3</b> Số liệu → Google Sheet</span><span><b>4</b> Tệp gốc → Drive</span></div>
   <div class="f2"><div><label for="vt">Loại hồ sơ (AI tự nhận nếu để “Tự nhận dạng”)</label><select id="vt"><option>Tự nhận dạng</option>${DOCTYPES.map(t => `<option>${t}</option>`).join('')}</select></div><div><label for="vn">Ghi chú</label><input id="vn" placeholder="Bệnh viện, bác sĩ…"></div></div>
   <label class="drop" for="vf"><b>Chọn hoặc chụp tệp</b><span class="note">Ảnh, PDF; chọn được nhiều tệp</span></label><input type="file" id="vf" multiple accept="image/*,application/pdf" class="hide">
   <p class="note" id="vst">AI: ${esc(aiLabel())}.</p>
   <div class="row"><span class="note">Hàng chờ Google Sheet: <b>${q}</b> dòng</span><button class="btn ghost sm" id="vsync">Đồng bộ ngay</button></div>
   <div class="vault">${files.map(f => `<div class="vfile">${f.blob && /^image\//.test(f.mime) ? `<img alt="" src="${URL.createObjectURL(f.blob)}">` : `<div class="ficon">${/pdf/.test(f.mime) ? 'PDF' : 'TỆP'}</div>`}<div><b>${esc(f.type)}</b>${f.docDate ? ' · ' + esc(f.docDate) : ''}<br><span class="note">${esc(f.name)}${f.note ? ' · ' + esc(f.note) : ''}</span>${f.ai ? `<br><span class="note">${esc(f.ai.summary || '')}${(f.ai.labs || []).length ? ' · ' + f.ai.labs.length + ' chỉ số' : ''}${(f.ai.meds || []).length ? ' · ' + f.ai.meds.length + ' thuốc' : ''}</span>` : ''}<br><span class="note ${f.drive ? 'ok' : ''}">${f.drive ? 'Drive: ' + esc(f.drive) : 'Chưa lên Drive'}</span></div><div class="row"><button class="btn ghost sm" data-fr="${esc(f.id)}">${f.ai ? 'Đọc lại' : 'AI đọc'}</button><button class="btn ghost sm" data-fd="${esc(f.id)}">Lên Drive</button><button class="btn ghost sm" data-fx="${esc(f.id)}">Xoá</button></div></div>`).join('') || '<p class="note">Chưa có tệp nào.</p>'}</div></div>`;
  $('#vf', box).onchange = async e => { const st = $('#vst', box); for (const f of e.target.files) { const t = $('#vt', box).value; const o = await storeFile(f, t === 'Tự nhận dạng' ? 'Khác' : t, $('#vn', box).value); o.pid = pid; try { await idb.put(o); } catch (er) {} await readDoc(o, pid, st); await driveUpload(o, { set textContent(s) { st.textContent += ' ' + s; } }); } const msg = st.textContent; await fileVault2(box, pid); $('#vst', box).textContent = msg; };
  $('#vsync', box).onclick = () => syncQueue($('#vst', box));
  box.querySelectorAll('[data-fr]').forEach(b => b.onclick = async () => { const o = files.find(f => f.id === b.dataset.fr); if (o && o.blob) { await readDoc(o, pid, $('#vst', box)); const msg = $('#vst', box).textContent; await fileVault2(box, pid); $('#vst', box).textContent = msg; } });
  box.querySelectorAll('[data-fd]').forEach(b => b.onclick = async () => { const o = files.find(f => f.id === b.dataset.fd); if (o && o.blob) await driveUpload(o, $('#vst', box)); });
  box.querySelectorAll('[data-fx]').forEach(b => b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Chắc chưa?'; return; } try { await idb.del(b.dataset.fx); } catch (e) {} fileVault2(box, pid); });
};

/* ---------- Ảnh đại diện: tải lên và cắt khung tròn ---------- */
const cropAvatar = (file, done) => {
  const url = URL.createObjectURL(file), img = new Image();
  img.onload = () => {
    const dlg = document.createElement('div'); dlg.className = 'cropdlg';
    dlg.innerHTML = `<div class="cropbox" role="dialog" aria-label="Cắt ảnh đại diện"><h3>Cắt ảnh đại diện</h3><canvas width="300" height="300"></canvas><label for="cz">Phóng to</label><input id="cz" type="range" min="1" max="4" step="0.01" value="1"><p class="note">Kéo ảnh để chọn khung, kéo thanh để phóng to.</p><div class="row"><button class="btn" id="cok">Lưu ảnh</button><button class="btn ghost" id="cno">Huỷ</button></div></div>`;
    document.body.appendChild(dlg);
    const cv = dlg.querySelector('canvas'), ctx = cv.getContext('2d'), S0 = 300, base = Math.max(S0 / img.width, S0 / img.height);
    let z = 1, ox = 0, oy = 0, drag = null;
    const draw = () => { const s = base * z, w = img.width * s, h = img.height * s; ox = Math.min(0, Math.max(S0 - w, ox)); oy = Math.min(0, Math.max(S0 - h, oy)); ctx.clearRect(0, 0, S0, S0); ctx.drawImage(img, ox, oy, w, h); ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.rect(0, 0, S0, S0); ctx.arc(S0 / 2, S0 / 2, S0 / 2 - 6, 0, Math.PI * 2, true); ctx.fill('evenodd'); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(S0 / 2, S0 / 2, S0 / 2 - 6, 0, 7); ctx.stroke(); };
    ox = (S0 - img.width * base) / 2; oy = (S0 - img.height * base) / 2; draw();
    dlg.querySelector('#cz').oninput = e => { const nz = +e.target.value, c = S0 / 2; ox = c - (c - ox) * nz / z; oy = c - (c - oy) * nz / z; z = nz; draw(); };
    cv.onpointerdown = e => { drag = [e.clientX, e.clientY, ox, oy]; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = e => { if (!drag) return; const k = cv.width / cv.getBoundingClientRect().width; ox = drag[2] + (e.clientX - drag[0]) * k; oy = drag[3] + (e.clientY - drag[1]) * k; draw(); };
    cv.onpointerup = () => drag = null;
    const close = () => { dlg.remove(); URL.revokeObjectURL(url); };
    dlg.querySelector('#cno').onclick = close;
    dlg.querySelector('#cok').onclick = () => { const o = document.createElement('canvas'); o.width = o.height = 240; const c2 = o.getContext('2d'), k = 240 / S0, s = base * z; c2.beginPath(); c2.arc(120, 120, 120, 0, 7); c2.clip(); c2.drawImage(img, ox * k, oy * k, img.width * s * k, img.height * s * k); done(o.toDataURL('image/jpeg', .86)); close(); };
  };
  img.src = url;
};
const avatarHTML = (p, size) => { const a = (S.avatars || {})[p.id]; return a ? `<img class="ava" src="${a}" alt="Ảnh ${esc(p.name)}" style="width:${size}px;height:${size}px">` : `<span class="ava ava0" style="width:${size}px;height:${size}px;font-size:${size * .4}px">${esc((p.name || '?').trim().slice(0, 1).toUpperCase())}</span>`; };

/* ---------- Hồ sơ ẩn danh từ chương trình ---------- */
const anonCases = async box => {
  let ix; try { ix = await libIndex(); } catch (e) { box.innerHTML = ''; return; }
  const hs = ix.ex.filter(x => x.k === 'hs').sort((a, b) => b.c.localeCompare(a.c));
  box.innerHTML = `<div class="card"><h3>Hồ sơ đã được phân tích trên chương trình · ${hs.length} ca</h3>
   <p class="note">Các hồ sơ khán giả gửi và được Bs. Phúc phân tích trên sóng, đã ẩn danh. Đọc để xem cách đọc một bộ xét nghiệm và cách nhận xét; mỗi ca có nút ▶ nghe lại đúng đoạn.</p>
   <div class="anon">${hs.map(x => `<button class="epi" data-code="${esc(x.c)}"><span class="code">${esc(x.c)}</span><span><b>${esc(x.t.replace(/^HỒ SƠ ẨN DANH:\s*/i, ''))}</b><span class="note">Số ${esc(+x.c.slice(0, 4))}${x.moc ? ' · ' + esc(x.moc) : ''}</span></span></button>`).join('')}</div></div>`;
  box.querySelectorAll('[data-code]').forEach(b => b.onclick = () => { const c = b.dataset.code; Object.assign(libView, { mode: 'hs', code: c, ep: c.slice(0, 4), doc: 'hs' }); go('thu-vien'); });
};

/* ---------- Thống kê thời lượng phát sóng ---------- */
const durChart = () => {
  const eps = KB.episodes.map(e => ({ id: e.id, t: e.title, date: e.airDate, d: (VIDS[e.id] || {}).d || 0, v: (VIDS[e.id] || {}).v || 0 })).filter(x => x.d);
  if (!eps.length) return '<p class="note">Chưa có dữ liệu thời lượng.</p>';
  const mins = eps.map(x => x.d / 60), tot = mins.reduce((a, b) => a + b, 0), sorted = [...mins].sort((a, b) => a - b), med = sorted[Math.floor(sorted.length / 2)];
  const mx = Math.max(...mins), longest = eps[mins.indexOf(mx)], shortest = eps[mins.indexOf(Math.min(...mins))];
  const hm = m => Math.floor(m / 60) + ' giờ ' + String(Math.round(m % 60)).padStart(2, '0') + ' phút';
  const W = 1000, H = 300, pl = 44, pb = 28, bw = (W - pl - 6) / eps.length, top = Math.ceil(mx / 60) * 60;
  const Y = m => H - pb - m / top * (H - pb - 10);
  const yrs = [...new Set(eps.map(x => x.date.slice(0, 4)))], ycol = y => ['var(--g)', 'var(--o)', '#3f7fd9', '#8a4fd1'][yrs.indexOf(y) % 4];
  const bars = eps.map((x, i) => `<rect data-ep="${esc(x.id)}" x="${(pl + i * bw + .5).toFixed(1)}" y="${Y(x.d / 60).toFixed(1)}" width="${Math.max(1, bw - 1).toFixed(1)}" height="${(H - pb - Y(x.d / 60)).toFixed(1)}" fill="${ycol(x.date.slice(0, 4))}"><title>Số ${x.id} · ${esc(x.t)} · ${hm(x.d / 60)}</title></rect>`).join('');
  const grid = [...Array(top / 60 + 1).keys()].map(h => `<line x1="${pl}" x2="${W}" y1="${Y(h * 60)}" y2="${Y(h * 60)}" stroke="var(--line)"/><text x="${pl - 6}" y="${Y(h * 60) + 4}" text-anchor="end" font-size="13" fill="var(--mute)">${h}g</text>`).join('');
  const xl = eps.map((x, i) => i % 20 === 0 ? `<text x="${pl + i * bw}" y="${H - 8}" font-size="13" fill="var(--mute)">${x.id}</text>` : '').join('');
  /* phân bố theo khoảng 30 phút */
  const B = 30, nb = Math.ceil(mx / B), hist = Array(nb).fill(0); mins.forEach(m => hist[Math.min(nb - 1, Math.floor(m / B))]++); const hmx = Math.max(...hist);
  const H2 = 220, bw2 = (W - pl - 6) / nb;
  const hbars = hist.map((n, i) => `<rect x="${pl + i * bw2 + 3}" y="${H2 - pb - n / hmx * (H2 - pb - 24)}" width="${bw2 - 6}" height="${n / hmx * (H2 - pb - 24)}" rx="4" fill="var(--g)"><title>${i * B}–${(i + 1) * B} phút: ${n} số</title></rect><text x="${pl + i * bw2 + bw2 / 2}" y="${H2 - pb - n / hmx * (H2 - pb - 24) - 6}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--ink)">${n || ''}</text><text x="${pl + i * bw2 + bw2 / 2}" y="${H2 - 8}" text-anchor="middle" font-size="13" fill="var(--mute)">${i * B / 60 >= 1 ? (i * B / 60).toLocaleString('vi-VN') + 'g' : i * B + 'p'}</text>`).join('');
  return `<div class="kpis"><div class="kpi"><span>Tổng thời lượng</span><b>${Math.round(tot / 60).toLocaleString('vi-VN')} giờ</b><span>${eps.length} số</span></div><div class="kpi"><span>Trung bình mỗi số</span><b>${hm(tot / eps.length)}</b><span>trung vị ${hm(med)}</span></div><div class="kpi"><span>Dài nhất</span><b>${hm(mx)}</b><span>Số ${esc(longest.id)}</span></div><div class="kpi"><span>Ngắn nhất</span><b>${hm(Math.min(...mins))}</b><span>Số ${esc(shortest.id)}</span></div></div>
   <h3>Thời lượng từng số</h3><p class="note">Mỗi cột là một số phát sóng, màu theo năm (${yrs.map(y => `<b style="color:${ycol(y)}">■</b> ${y}`).join(' ')}). Bấm vào cột để mở số đó.</p>
   <div class="chartbox"><svg viewBox="0 0 ${W} ${H}" class="durc" role="img" aria-label="Biểu đồ thời lượng từng số">${grid}${bars}${xl}<line x1="${pl}" x2="${W}" y1="${Y(med)}" y2="${Y(med)}" stroke="var(--r)" stroke-dasharray="6 4"/><text x="${W - 4}" y="${Y(med) - 6}" text-anchor="end" font-size="13" fill="var(--r)">trung vị ${hm(med)}</text></svg></div>
   <h3>Phân bố thời lượng</h3><p class="note">Số lượng số phát sóng theo từng khoảng 30 phút.</p>
   <div class="chartbox"><svg viewBox="0 0 ${W} ${H2}" role="img" aria-label="Biểu đồ phân bố thời lượng">${hbars}</svg></div>`;
};

/* ---------- Chỗ chưa rõ [?] trong bản chép lời ---------- */
let UNCLEAR = null;
const unclearList = async () => UNCLEAR || (UNCLEAR = PUBLIC ? [] : await gunzipJSON('lib/unclear.json'));
const applyFixes = (ep, doc, md) => { const fx = S.fixes || {}; let n = 0; return md.replace(/(\*\*)?\[\?\]/g, (m, b) => { if (b) return m; n++; const f = fx[ep + '-' + doc + '-' + n]; if (!f) return m; return f.ok ? '' : '⟨' + f.text + '⟩'; }); };
let ucView = { ep: '', show: 'todo', page: 0 };
const vUnclear = async box => {
  box.innerHTML = '<p class="loading">Đang nạp danh sách…</p>';
  let all; try { all = await unclearList(); } catch (e) { box.innerHTML = '<div class="alert r">Chưa nạp được danh sách: ' + esc(e.message) + '</div>'; return; }
  const fx = S.fixes || {}, done = all.filter(x => fx[x.id]).length;
  const list = all.filter(x => (!ucView.ep || x.e === ucView.ep) && (ucView.show === 'todo' ? !fx[x.id] : fx[x.id]));
  const per = 40, pages = Math.max(1, Math.ceil(list.length / per)); ucView.page = Math.min(ucView.page, pages - 1);
  const eps = [...new Set(all.map(x => x.e))];
  const link = x => { const u = (VIDS[x.e] || {}).u; return u && x.t != null ? u + (u.includes('?') ? '&' : '?') + 't=' + x.t : u; };
  box.innerHTML = `<div class="alert g">Bản chép lời đánh dấu <b>[?]</b> ở ${all.length.toLocaleString('vi-VN')} chỗ nghe chưa rõ. Bấm ▶ để nghe lại đúng đoạn (mở sớm hơn khoảng 15 giây), rồi gõ chữ đúng và bấm <b>Lưu sửa</b>, hoặc bấm <b>Đúng rồi, xoá dấu</b> nếu câu chữ đã đúng. Đã xử lý <b>${done}</b> chỗ.</div>
   <div class="row"><select id="ucep" style="width:auto"><option value="">Tất cả các số</option>${eps.map(e => `<option value="${e}" ${ucView.ep === e ? 'selected' : ''}>Số ${e} · ${all.filter(x => x.e === e && !fx[x.id]).length} chỗ còn lại</option>`).join('')}</select>
   <button class="chip ${ucView.show === 'todo' ? 'on' : ''}" data-ucs="todo">Chưa xử lý</button><button class="chip ${ucView.show === 'done' ? 'on' : ''}" data-ucs="done">Đã xử lý (${done})</button>
   <button class="btn ghost sm" id="ucexp">Xuất danh sách đã sửa (.csv)</button><button class="btn ghost sm" id="ucsync">Gửi lên Google Sheet</button></div>
   <p class="note" id="ucst">${list.length.toLocaleString('vi-VN')} chỗ · trang ${ucView.page + 1}/${pages}</p>
   <div class="uclist">${list.slice(ucView.page * per, ucView.page * per + per).map(x => { const f = fx[x.id]; const [a, b] = x.x.split('[?]'); return `<div class="ucitem" data-id="${esc(x.id)}"><div class="row" style="justify-content:space-between"><span class="note"><b>Số ${esc(x.e)}</b> · Đối thoại · chỗ thứ ${x.n}${x.t != null ? ' · khoảng ' + toHMS(x.t) : ''}</span>${link(x) ? `<a class="play sm" href="${esc(link(x))}" target="_blank" rel="noopener">▶ Nghe lại</a>` : ''}</div>
     <p class="uctx">…${esc(a)}<mark>${f ? (f.ok ? '✓' : esc(f.text)) : '[?]'}</mark>${esc(b || '')}…</p>
     ${f ? `<div class="row"><span class="note ok">${f.ok ? 'Đã xác nhận đúng, xoá dấu' : 'Đã sửa thành: ' + esc(f.text)} · ${esc(f.at)}</span><button class="btn ghost sm" data-ucundo="${esc(x.id)}">Hoàn tác</button></div>` : `<div class="row"><input data-uct="${esc(x.id)}" placeholder="Chữ nghe được thay cho [?]" style="flex:1 1 14em"><button class="btn sm" data-ucsave="${esc(x.id)}">Lưu sửa</button><button class="btn ghost sm" data-ucok="${esc(x.id)}">Đúng rồi, xoá dấu</button></div>`}</div>`; }).join('') || '<p class="note">Không còn chỗ nào trong mục này.</p>'}</div>
   ${pages > 1 ? `<div class="row"><button class="btn ghost sm" id="ucprev" ${ucView.page ? '' : 'disabled'}>← Trang trước</button><button class="btn ghost sm" id="ucnext" ${ucView.page < pages - 1 ? '' : 'disabled'}>Trang sau →</button></div>` : ''}`;
  const re = () => vUnclear(box);
  const mark = (id, o) => { const x = all.find(y => y.id === id); S.fixes = S.fixes || {}; S.fixes[id] = { ...o, at: todayKey() }; queueRow('SuaLoi', { so: x.e, ban: 'Đối thoại', choThu: x.n, giay: x.t, ngucanh: x.x, sua: o.ok ? '(đúng, xoá dấu)' : o.text }); save(); re(); };
  $('#ucep', box).onchange = e => { ucView.ep = e.target.value; ucView.page = 0; re(); };
  box.querySelectorAll('[data-ucs]').forEach(b => b.onclick = () => { ucView.show = b.dataset.ucs; ucView.page = 0; re(); });
  box.querySelectorAll('[data-ucsave]').forEach(b => b.onclick = () => { const t = box.querySelector(`[data-uct="${b.dataset.ucsave}"]`).value.trim(); if (!t) return; mark(b.dataset.ucsave, { text: t }); });
  box.querySelectorAll('[data-ucok]').forEach(b => b.onclick = () => mark(b.dataset.ucok, { ok: true }));
  box.querySelectorAll('[data-ucundo]').forEach(b => b.onclick = () => { delete S.fixes[b.dataset.ucundo]; save(); re(); });
  const pv = $('#ucprev', box), nx = $('#ucnext', box); if (pv) pv.onclick = () => { ucView.page--; re(); }; if (nx) nx.onclick = () => { ucView.page++; re(); };
  $('#ucexp', box).onclick = () => { const rows = all.filter(x => fx[x.id]).map(x => ({ so: x.e, ban: 'Doi thoai', cho_thu: x.n, giay: x.t, ngu_canh: x.x, sua: fx[x.id].ok ? '(dung, xoa dau)' : fx[x.id].text, ngay: fx[x.id].at })); if (!rows.length) { $('#ucst', box).textContent = 'Chưa có chỗ nào được xử lý.'; return; } saveFile('sua-cho-chua-ro.csv', '﻿' + toCSV(rows), $('#ucst', box)); };
  $('#ucsync', box).onclick = () => syncQueue($('#ucst', box));
};
const toHMS = s => { s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };

/* ---------- Tủ vi chất: khuyến nghị theo người dùng, đánh giá thừa/thiếu ---------- */
/* Lượng khuyến nghị hằng ngày cho người lớn (RDA/AI, NIH ODS; omega-3 theo EFSA EPA+DHA 250 mg). Đây là tổng từ ăn uống + viên. */
const RDA = (k, p) => {
  const age = new Date().getFullYear() - (+p.birth || 1980), m = p.sex === 'nam';
  const T = { magie: m ? 420 : 320, canxi: (m ? age > 70 : age > 50) ? 1200 : 1000, d3: age > 70 ? 800 : 600, k2: m ? 120 : 90, b1: m ? 1.2 : 1.1, b2: m ? 1.3 : 1.1, b3: m ? 16 : 14, b5: 5, b6: age > 50 ? (m ? 1.7 : 1.5) : 1.3, b7: 30, b9: 400, b12: 2.4, c: m ? 90 : 75, kem: m ? 11 : 8, omega3: 250, sat: m || age > 50 ? 8 : 18, e: 15, a: m ? 900 : 700, selen: 55, iod: 150, dong: .9, xo: m ? 38 : 25 };
  return T[k] ?? null;
};
const verdict = (k, amt, ulAmt, p) => {
  const r = RDA(k, p), ul = NUT[k].ul;
  if (ul && ulAmt > ul) return { c: 'r', t: 'Thừa', d: 'Vượt mức trần ' + fmt(ul) + ' ' + NUT[k].u + ' từ viên uống. Cần hỏi bác sĩ hoặc giảm.' };
  if (ul && ulAmt > ul * .8) return { c: 'o', t: 'Cân nhắc', d: 'Gần mức trần (' + Math.round(ulAmt / ul * 100) + '%). Chấp nhận được nếu có bác sĩ theo dõi, nhớ cộng cả thực phẩm tăng cường.' };
  if (r && amt < r * .5) return { c: 'o', t: 'Thấp', d: 'Từ viên mới đạt ' + Math.round(amt / r * 100) + '% khuyến nghị ' + fmt(r) + ' ' + NUT[k].u + '. Có thể vẫn đủ nếu ăn uống tốt; xét nghiệm nếu nghi thiếu.' };
  if (r && amt > r * 3 && !ul) return { c: 'o', t: 'Cân nhắc', d: 'Gấp ' + fmt(amt / r) + ' lần khuyến nghị; chưa có mức trần chính thức, nên có lý do rõ (theo bác sĩ).' };
  if (r) return { c: 'g', t: 'Chấp nhận', d: 'Khoảng ' + Math.round(amt / r * 100) + '% khuyến nghị' + (ul ? ', dưới mức trần.' : '.') };
  return { c: 'g', t: 'Chưa có chuẩn', d: 'Không có mức khuyến nghị chính thức; theo nhãn hoặc bác sĩ.' };
};
/* Cách 2: từ lượng cần tính ngược số viên ở từng lọ trong tủ */
const reversePlan = p => Object.entries(p.targets || {}).filter(([k, t]) => NUT[k] && t > 0).map(([k, t]) => ({ k, t, opts: S.bottles.filter(b => b.ing.some(i => i.k === k && unitOk(i))).map(b => { const per = perPill(b, b.ing.find(i => i.k === k)); const n = Math.max(1, Math.round(t / per)); return { b, per, n, got: per * n, on: !!p.use?.[b.id]?.on, extra: b.ing.filter(i => i.k !== k && unitOk(i)).map(i => NUT[i.k].n).slice(0, 4) }; }).sort((a, b) => Math.abs(a.got - t) - Math.abs(b.got - t)) }));

/* ---------- Bảo quản, sử dụng, vận chuyển ---------- */
const CARE_GENERAL = {
  bq: ['Để nơi khô, mát dưới 25–30 °C, tránh nắng; không để trong nhà tắm, cạnh bếp, trên nóc tủ lạnh (ẩm và nóng làm viên nhanh hỏng).', 'Giữ nguyên lọ gốc có nhãn, đóng chặt nắp ngay sau khi lấy; không bỏ gói hút ẩm trong lọ.', 'Để xa tầm tay trẻ em, nhất là viên có sắt: quá liều sắt ở trẻ nhỏ là cấp cứu.', 'Viết ngày mở nắp lên lọ; dùng hết trong thời hạn nhà sản xuất ghi sau khi mở.'],
  sd: ['Xem hạn dùng trước mỗi lần mua và mỗi tháng; viên đổi màu, chảy dầu, có mùi lạ thì bỏ.', 'Uống với một cốc nước đầy (150–200 ml), ngồi hoặc đứng, không nằm ngay sau khi uống.', 'Không bẻ, nghiền viên bao tan ở ruột hoặc viên giải phóng chậm, trừ khi nhãn cho phép.', 'Hộp chia thuốc theo tuần chỉ nên chia trước tối đa 7 ngày: viên ra khỏi lọ hút ẩm nhanh.', 'Mang theo danh sách viên đang uống mỗi khi đi khám, xét nghiệm.'],
  vc: ['Đi máy bay: để trong hành lý xách tay, giữ lọ gốc có nhãn; viên nang dầu, dạng nước tuân theo quy định chất lỏng.', 'Không để trong cốp xe hay xe đậu ngoài nắng: nhiệt độ trong xe có thể vượt 50 °C.', 'Mua online mùa nóng: nhận hàng ngay, không để hộp dưới nắng; viên dầu cá, men vi sinh bị hỏng khi nóng.', 'Đi xa ngắn ngày: chia vào túi zip có ghi tên viên và liều; bỏ kèm một gói hút ẩm.']
};
const careFor = b => {
  const ks = b.ing.map(i => i.k), txt = (b.name + ' ' + (b.other || '') + ' ' + (b.serving || '')).toLowerCase(), out = [];
  if (ks.includes('omega3') || /softgel|nang mềm|dầu/.test(txt)) out.push('Viên dầu: dễ ôi khi nóng, sáng. Sau khi mở nắp có thể để ngăn mát tủ lạnh nếu nhãn cho phép; ngửi hoặc cắn thử một viên, mùi khét, tanh nồng là đã ôi.');
  if (ks.includes('d3') || ks.includes('k2') || ks.includes('a') || ks.includes('e')) out.push('Vitamin tan trong dầu: tránh ánh sáng và nhiệt; uống sau bữa có chất béo.');
  if (ks.includes('c') || ks.some(k => k.startsWith('b'))) out.push('Vitamin C và nhóm B dễ hỏng vì ẩm: đóng chặt nắp, không để nhà tắm. Nước tiểu vàng tươi sau khi uống B2 là bình thường.');
  if (ks.includes('sat')) out.push('Viên sắt: cất cao, khoá kín, xa trẻ em. Có thể làm phân sẫm màu.');
  if (ks.includes('canxi')) out.push('Canxi viên to: có thể bẻ đôi nếu không phải viên bao tan ở ruột; canxi cacbonat uống cùng bữa.');
  if (ks.includes('magie')) out.push('Magie: hút ẩm, đóng nắp kỹ; tiêu chảy là dấu hiệu liều hoặc dạng chưa hợp.');
  if (/gummy|kẹo dẻo/.test(txt)) out.push('Kẹo dẻo: dễ chảy khi nóng, có đường; trẻ dễ nhầm với kẹo, cất xa.');
  if (/probiotic|men vi sinh|lợi khuẩn/.test(txt)) out.push('Men vi sinh: nhiều loại cần bảo quản lạnh, xem nhãn.');
  return out;
};
const careCard = p => { const on = plan(p).on; return `<details class="card" style="margin-top:14px"><summary><b>Lưu ý bảo quản, sử dụng và vận chuyển</b></summary>
  <div class="grid3" style="margin-top:10px">${[['bq', 'Bảo quản'], ['sd', 'Sử dụng'], ['vc', 'Vận chuyển, đi xa']].map(([k, n]) => `<div><h4 style="margin:4px 0">${n}</h4><ul class="simy">${CARE_GENERAL[k].map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('')}</div>
  ${on.length ? `<h4 style="margin:10px 0 4px">Riêng các lọ đang dùng</h4>${on.map(b => { const c = careFor(b); return c.length ? `<p style="margin:6px 0"><b>${esc(b.name)}</b><br><span class="note">${c.map(esc).join(' ')}</span></p>` : ''; }).join('')}` : ''}
  <p class="note">Hướng dẫn chung theo khuyến cáo bảo quản thuốc và thực phẩm bổ sung; nhãn của từng sản phẩm luôn được ưu tiên.</p></details>`; };

/* ---------- Lịch uống: quên hoặc lệch giờ thì nhắc và dời giờ các lần sau ---------- */
const MINERAL_GAP = { canxi: ['sat', 'kem'], sat: ['canxi', 'kem'], kem: ['canxi', 'sat'] };
const gapNeeded = (a, b) => { /* phút tối thiểu giữa hai lần uống */
  if (!a.nut || !b.nut) return 0; let g = 0;
  a.nut.forEach(x => b.nut.forEach(y => { if (x === y && ['canxi', 'magie', 'sat', 'kem'].includes(x)) g = Math.max(g, 180); if ((MINERAL_GAP[x] || []).includes(y)) g = Math.max(g, 120); }));
  if (a.bottle && b.bottle && a.bottle.id === b.bottle.id) g = Math.max(g, 180);
  return g;
};
const adjustToday = (sc, L, key, nm) => {
  sc.items.forEach(i => { i.orig = i.t; i.moved = ''; });
  const taken = sc.items.filter(i => typeof L[key(i)] === 'number');
  sc.items.forEach(i => {
    if (L[key(i)]) return;
    taken.forEach(j => { const g = gapNeeded(j, i); const at = L[key(j)]; if (g && at > j.orig + 20 && i.t < at + g) { i.t = Math.ceil((at + g) / 15) * 15; i.moved = 'Dời ' + toHM(i.orig) + ' → ' + toHM(i.t) + ' vì ' + j.b + ' uống muộn lúc ' + toHM(at) + ' (cần cách ' + g / 60 + ' giờ).'; } });
    if (i.t > sc.sleep - 20 && i.moved) { i.skipAdvice = 'Quá sát giờ ngủ: nên bỏ lần này, mai uống bình thường, không dồn liều.'; }
  });
  sc.items.sort((a, b) => a.t - b.t);
  const slots = []; sc.items.forEach(i => { let s = slots.find(x => x.t === i.t); if (!s) slots.push(s = { t: i.t, items: [] }); s.items.push(i); });
  sc.slots = slots; return sc;
};
const missedAdvice = (i, sc, L, key, nm) => {
  const next = sc.items.find(j => j !== i && j.bottle && i.bottle && j.bottle.id === i.bottle.id && j.t > i.t && !L[key(j)]);
  if (next && next.t - nm < 180) return { skip: true, t: 'Lần tới của lọ này lúc ' + toHM(next.t) + ', đã gần: nên bỏ lần quên, không uống gộp hai lần.' };
  if (i.t < sc.sleep && nm > sc.sleep - 60) return { skip: true, t: 'Đã gần giờ ngủ: bỏ lần này, mai uống bình thường.' };
  if (i.nut && i.nut.some(n => ['d3', 'omega3', 'coq10', 'k2', 'a', 'e'].includes(n))) return { skip: false, t: 'Chất tan trong dầu: uống bù cùng bữa ăn hoặc bữa phụ gần nhất.' };
  return { skip: false, t: 'Có thể uống bù ngay; các lần khoáng chất sau sẽ tự dời để giữ khoảng cách.' };
};
let notifTimers = [];
const scheduleNotifs = (sc, L, key, st) => {
  if (!('Notification' in window)) { st.textContent = 'Trình duyệt này không hỗ trợ thông báo; dùng tệp .ics ở tab Lịch.'; return; }
  Notification.requestPermission().then(perm => {
    if (perm !== 'granted') { st.textContent = 'Chưa được phép hiện thông báo. Dùng tệp .ics ở tab Lịch để điện thoại tự nhắc.'; return; }
    notifTimers.forEach(clearTimeout); notifTimers = [];
    const now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
    sc.items.filter(i => !L[key(i)] && i.t > nm).forEach(i => notifTimers.push(setTimeout(() => { try { new Notification('Mầm Hiểu: đến giờ uống', { body: (i.n ? i.n + ' viên ' : '') + i.b }); } catch (e) {} }, (i.t - nm) * 60000)));
    sc.items.filter(i => !L[key(i)] && i.t + 60 > nm).forEach(i => notifTimers.push(setTimeout(() => { if (!L[key(i)]) try { new Notification('Mầm Hiểu: hình như bạn quên', { body: i.b + ' (giờ hẹn ' + toHM(i.t) + '). Mở ứng dụng để uống bù hoặc bỏ qua.' }); } catch (e) {} }, (i.t + 60 - nm) * 60000)));
    st.textContent = 'Đã hẹn ' + notifTimers.length + ' thông báo hôm nay (khi trang đang mở). Để nhắc cả khi tắt máy, tải lịch .ics ở tab Lịch.';
  }).catch(() => { st.textContent = 'Chế độ xem này không hiện được thông báo; dùng tệp .ics ở tab Lịch.'; });
};

/* ---------- Giới thiệu, hướng dẫn, mời cà phê ---------- */
const COFFEE = { bank: 'SHB (Ngân hàng TMCP Sài Gòn – Hà Nội)', acct: '0983041223', name: 'NGUYEN DUC DUNG', paypal: 'ndd.phateco@gmail.com', qr: 'img/qr-shb.jpg', note: 'Moi ca phe Mam Hieu' };
const GUIDE = [
  ['Bắt đầu trong 3 phút', ['Vào Kết nối & cài đặt, sửa dòng đầu thành tên, năm sinh, giới, cân nặng của bạn.', 'Vào Soi nhãn lọ, chụp nhãn từng lọ đang có; lọ đạt tiêu chí thì thêm vào tủ.', 'Vào Tủ vi chất, tích những lọ đang uống. Chọn Cách 1 (tự đặt số viên) hoặc Cách 2 (nhập lượng cần, ứng dụng tính số viên).', 'Mở Hôm nay: bấm “Đã uống” mỗi lần uống. Tải lịch .ics ở tab Lịch để điện thoại tự nhắc.']],
  ['Hôm nay', ['Mỗi lần uống hiện giờ, số viên, lọ và lượng từng chất.', 'Quên uống: ứng dụng hiện “Uống bù” hoặc “Bỏ lần này” kèm lời khuyên; uống muộn thì các lần khoáng chất sau tự dời để giữ khoảng cách.', 'Mục Nhắc người thân để nhắc bố mẹ; người thân nên cài ứng dụng riêng.']],
  ['Tủ vi chất', ['Mỗi lọ hiện số tiêu chí đạt, số viên còn, thời gian đã dùng và nhắc đổi loại khi dùng quá lâu.', 'Bảng tổng lượng ghi rõ Thừa, Thấp, Cân nhắc hay Chấp nhận so với khuyến nghị theo tuổi, giới và mức trần.', 'Lưu ý bảo quản, sử dụng, vận chuyển ở cuối trang.']],
  ['Xét nghiệm và Hồ sơ sức khoẻ', ['Chụp hoặc tải phiếu; AI đọc các chỉ số, vẽ biểu đồ, nhắc ngày xét nghiệm lại và việc cần kiêng.', 'Kho hồ sơ: tải mọi giấy tờ, AI nhận dạng và ghi số liệu vào Google Sheet, tệp gốc vào Drive.', 'Chọn Hồ sơ của tôi hoặc của người thân; bấm vào ảnh tròn để đặt ảnh đại diện.']],
  ['Thư viện, Phòng mô phỏng, Tra cứu', ['Thư viện: đọc Đối thoại, Cẩm nang, Chuyên đề, phản hồi khán giả, hồ sơ ẩn danh; mục Thống kê có biểu đồ thời lượng.', 'Mục Chỗ chưa rõ: nghe lại những đoạn đánh dấu [?], sửa hoặc xác nhận đúng.', 'Phòng mô phỏng: kéo, bấm để xem cơ chế; Tra cứu: tìm theo bệnh, triệu chứng, vi chất rồi bấm ▶ nghe đúng giây.']],
  ['Dữ liệu và quyền riêng tư', ['Dữ liệu của bạn nằm trên máy và trên Google Sheet, Drive của chính bạn; chủ ứng dụng không xem được.', 'Khi dùng AI, ảnh hồ sơ được gửi tới dịch vụ AI để đọc; dùng key riêng nếu muốn tự quản lý.', 'Xoá dữ liệu: tab Kết nối & cài đặt → Xoá dữ liệu.']]
];
const vAbout = v => {
  v.innerHTML = `<h1>${AN_CAFE ? 'Giới thiệu' : 'Giới thiệu & mời cà phê'}</h1>${quoteHTML(true)}
  <div class="grid2">
   <div>
    <div class="card"><h3>Mầm Hiểu là gì</h3>
     <p>Sổ tay sức khoẻ gia đình giúp bạn hiểu và dùng vi chất đúng cách: soi nhãn lọ, xếp lịch uống, theo dõi xét nghiệm, lưu hồ sơ, và đọc lại kiến thức từ chương trình của Bác sĩ Trần Văn Phúc.</p>
     <p>Mầm Hiểu là một ứng dụng của <a href="https://gieomamsuckhoe.com" target="_blank" rel="noopener">Gieo Mầm Sức Khỏe</a>, theo tinh thần “Gieo – Chăm – Lớn”: mỗi ngày hiểu thêm một chút về cơ thể mình, từ tế bào đến sức khoẻ toàn diện (Thân khỏe · Tâm an · Trí sáng).</p>
     <p class="note">Ứng dụng tổng hợp từ ${KB.episodes.length} số phát sóng công khai, có đối chiếu y văn và sổ đính chính. Ứng dụng không phải sản phẩm chính thức của Bs. Phúc hay chương trình, không thay khám bệnh, không chẩn đoán, không kê liều.</p>
     <p class="note">${window.MH_PUBLIC ? 'Bản rút gọn' : 'Bản đầy đủ'} · bộ tri thức ${esc(KB.version)} · cập nhật ${esc(KB.updated)} · <b>đủ ${KB.stats?.withCard ?? KB.episodes.length}/${KB.episodes.length} số</b> (0001–${esc(KB.episodes[KB.episodes.length - 1].id)}), số mới được bổ sung hằng tuần.</p><p class="note">Người làm ứng dụng: ${OWNER.name} · <a href="mailto:${OWNER.email}">${OWNER.email}</a></p></div>${legalHTML()}
    ${AN_CAFE ? shareCardHTML() : coffeeCardHTML()}
   </div>
   <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Hướng dẫn nhanh</h3><button class="btn sm" data-t="huong-dan">Xem hướng dẫn đầy đủ</button></div>${GUIDE.map(([h, items], i) => `<details ${i === 0 ? 'open' : ''}><summary>${esc(h)}</summary><ol class="simy">${items.map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>`).join('')}</div>
  </div>`;
  v.querySelectorAll('[data-cp]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.cp); b.textContent = 'Đã chép'; } catch (e) { b.textContent = b.dataset.cp; } });
  if (!AN_CAFE) bindCoffee(v); else bindShare(v);
};
/* ================= CHIA SẺ (thay mời cà phê khi AN_CAFE) + BỘ ĐẾM (bản 17) ================= */
const SHARE_URL = 'https://gieomamsuckhoe.com/mam-hieu/';
const SHARE_TXT = 'Nếu bạn thấy Mầm Hiểu hữu ích, hãy chia sẻ cho bạn bè và người thân cùng xem.';
const shareCardHTML = () => `<div class="card share" id="chia-se" style="margin-top:14px"><h3>Chia sẻ Mầm Hiểu</h3>
  <p>${SHARE_TXT} Ứng dụng miễn phí, không quảng cáo.</p>
  <div class="row">${navigator.share ? '<button class="btn sm" data-sh="native">Chia sẻ qua Zalo, Messenger…</button>' : ''}<a class="btn ghost sm" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SHARE_URL)}">Facebook</a><a class="btn ghost sm" target="_blank" rel="noopener" href="https://sp.zalo.me/share_inline?url=${encodeURIComponent(SHARE_URL)}">Zalo</a><button class="btn ghost sm" data-sh="copy">Chép đường link</button></div>
  <p class="note" id="shst" role="status">Hoặc tìm trên Google: <b>Mầm Hiểu Gieo Mầm Sức Khỏe</b>.</p></div>`;
const bindShare = v => {
  v.querySelectorAll('[data-sh]').forEach(b => b.onclick = async () => {
    const st = $('#shst', v);
    if (b.dataset.sh === 'native') { try { await navigator.share({ title: 'Mầm Hiểu – Gieo Mầm Sức Khỏe', text: SHARE_TXT, url: SHARE_URL }); } catch (e) {} return; }
    try { await navigator.clipboard.writeText(SHARE_URL); st.textContent = 'Đã chép: ' + SHARE_URL; } catch (e) { st.textContent = SHARE_URL; }
  });
};
/* Bỏ phần mời người biên soạn một ly nước trong phụ lục Cẩm nang khi đang tạm ẩn mời cà phê */
const cnNoCafe = md => !AN_CAFE || !md ? md : md
  .replace(/^- \*\*Nếu muốn động viên người biên soạn\*\*[^\n]*\n/m, '- **Nếu thấy hữu ích, hãy chia sẻ** cho bạn bè và người thân cùng xem.\n')
  .replace(/^\[\[MA_QR\]\]\s*\n/m, '')
  .replace(/^> \*\*☕ MỜI NGƯỜI BIÊN SOẠN[^\n]*\n(?:>[^\n]*\n)*/m, '');
/* Bộ đếm: bản công khai đếm ở Worker dùng chung của các trang (site "mamhieu"); bản đầy đủ trên mạng đếm riêng;
   bản chạy trên máy (localhost, file) chỉ đếm số lần mở trên máy này và đọc số của bản công khai nếu có mạng. */
const COUNTER_API = 'https://hlv-dem.nddzungx.workers.dev';
const counterSite = () => /(^|\.)gieomamsuckhoe\.com$/.test(location.hostname) ? (location.hostname.startsWith('hieu.') ? 'mamhieu-daydu' : 'mamhieu') : null;
const counterVid = () => { let x = localStorage.getItem('nha_vid'); if (!x) { x = Date.now().toString(36) + Math.random().toString(36).slice(2, 10); try { localStorage.setItem('nha_vid', x); } catch (e) {} } return x; };
const renderCounter = () => {
  const el = $('#mhdem'); if (!el) return;
  const f = n => (+n || 0).toLocaleString('vi-VN');
  const paint = (d, note) => { el.innerHTML = `<span>Hôm nay <b>${f(d.today)}</b></span><span>Cộng dồn <b>${f(d.total)}</b></span>${d.online != null ? `<span><i class="live"></i>Đang xem <b>${f(d.online)}</b></span>` : ''}${note ? `<small>${note}</small>` : ''}`; };
  const site = counterSite();
  if (site) {
    /* Worker chỉ nhận các tên trang có trong danh sách SITES. Khi "mamhieu" chưa được thêm (Worker trả 400),
       tạm đếm chung với trang chủ ("gieomam") để vẫn có số; Worker cập nhật xong thì tự chuyển về số riêng. */
    const call = (p, s) => fetch(COUNTER_API + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ site: s, vid: counterVid() }) }).then(r => { if (!r.ok) throw r; return r.json(); });
    let s = site, note = 'Lượt truy cập Mầm Hiểu';
    call('/hit', s).catch(e => {
      if (!(e && e.status === 400)) throw e;
      s = 'gieomam'; note = 'Lượt truy cập Gieo Mầm Sức Khỏe (cả trang)';
      return call('/hit', s);
    }).then(d => {
      paint(d, note);
      setInterval(() => { if (document.visibilityState === 'visible') call('/ping', s).then(d => paint(d, note)).catch(() => {}); }, 120000);
    }).catch(() => { el.innerHTML = '<small>Chưa kết nối được bộ đếm</small>'; });
    return;
  }
  /* chạy trên máy: đếm tại chỗ */
  let L = {}; try { L = JSON.parse(localStorage.getItem('mh_dem_may') || '{}'); } catch (e) {}
  const day = new Date().toISOString().slice(0, 10);
  L.total = (L.total || 0) + 1; L.today = L.day === day ? (L.today || 0) + 1 : 1; L.day = day;
  try { localStorage.setItem('mh_dem_may', JSON.stringify(L)); } catch (e) {}
  paint({ today: L.today, total: L.total }, 'Số lần mở trên máy này');
  const st = s => fetch(COUNTER_API + '/stats?site=' + s).then(r => { if (!r.ok) throw r; return r.json(); });
  if (navigator.onLine) st('mamhieu').catch(() => st('gieomam')).then(d => el.insertAdjacentHTML('beforeend', `<small>Bản công khai trên mạng: hôm nay ${f(d.today)} · cộng dồn ${f(d.total)} lượt</small>`)).catch(() => {});
};

const aiText = async (prompt, onText, tier) => {
  const mode = aiMode(); if (!mode) throw { code: 'no_ai' };
  if (mode === 'claude') return sample(prompt, { modelTier: tier || 'default', onText });
  const headers = { 'content-type': 'application/json' };
  if (mode === 'own') Object.assign(headers, { 'x-api-key': S.settings.apiKey, 'anthropic-version': '2026-10-21', 'anthropic-dangerous-direct-browser-access': 'true' });
  const r = await fetch(mode === 'own' ? 'https://api.anthropic.com/v1/messages' : S.settings.proxyUrl, { method: 'POST', headers, body: JSON.stringify({ model: S.settings.model || 'claude-opus-5-5', max_tokens: 16000, messages: [{ role: 'user', content: prompt }] }) });
  const j = await r.json().catch(() => ({})); if (!r.ok) throw { code: 'http_' + r.status, message: j.error?.message };
  if (j.stop_reason === 'refusal') throw { code: 'refusal' };
  const text = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join(''); onText && onText({ text }); return { text };
};

/* ================= Bản 6: Đọc xét nghiệm, Hiểu lầm thường gặp, Hướng dẫn ================= */
/* ---------- Hướng dẫn đọc xét nghiệm ---------- */
const LAB_RULES = [
  ['Đọc đơn vị trước khi đọc con số', 'B12 150 pmol/L tương đương khoảng 203 pg/mL; vitamin D 30 ng/mL bằng 75 nmol/L. Nhầm đơn vị là đọc sai cả kết quả.', ['0112-XN01', '0090-XN03']],
  ['Khoảng tham chiếu là "thường gặp", không phải "tối ưu"', 'Đó là 95% ở giữa của một nhóm người khoẻ tại phòng xét nghiệm đó. 5% người khoẻ vẫn nằm ngoài; một số "bình thường" chưa loại trừ thiếu hụt khi có triệu chứng.', ['0124-XN01', '0093-XN01', '0074-XN02']],
  ['So với chính mình lần trước', 'Lưu giữ mọi tờ kết quả. Creatinin từ 76 lên 95 vẫn "trong ngưỡng" nhưng đã tăng 25%: thay đổi trên 10–20% đáng hỏi bác sĩ.', ['0030-XN04', '0030-XN06']],
  ['Một chỉ số không nói lên tất cả', 'Như một hôm mặt kém tươi không có nghĩa là hết xinh: một chỉ số lệch nhẹ chưa phải bệnh; nhiều chỉ số cùng lệch hoặc lệch nhiều mới đáng lo.', ['0072-XN08', '0072-XN07']],
  ['Chuẩn bị đúng để tránh "tăng ảo"', 'Nhịn ăn khi cần, tránh rượu bia và tập nặng 24–48 giờ, báo bác sĩ thuốc và thực phẩm bổ sung đang dùng. Người đi khám cũng là một mắt xích của kết quả.', ['0072-XN03', '0105-XN03', '0030-XN05']],
  ['Ngưng biotin trước khi xét nghiệm', 'Biotin liều miligam (viên tóc móng, vitamin tổng hợp liều cao) làm sai xét nghiệm tuyến giáp, troponin, hormone theo cả hai chiều. Hỏi bác sĩ, thường ngưng ít nhất 2–3 ngày.', ['0128-XN01']],
  ['Ghi danh mục ra giấy trước khi đi', 'Bộ xét nghiệm "lỗ chỗ" là chuyện hay gặp. Mang danh sách tối thiểu khi khám định kỳ hoặc gửi hồ sơ: công thức máu, đường huyết, HbA1c, mỡ máu, men gan, creatinin, axit uric, bộ tứ sắt, vitamin D, B12, magie.', ['0133-XN01', '0139-XN02', '0142-XN01']]
];
const LAB_PANELS = [
  { id: 'cbc', n: 'Công thức máu', vv: 'Ống máu hai phần: hồng cầu là "người shipper" chở oxy, bạch cầu là "lực lượng vũ trang", tiểu cầu là "anh thợ sửa chữa" lòng mạch.', items: [['Hồng cầu, Hb (huyết sắc tố)', 'Hb thấp là thiếu máu (thường < 130 g/L ở nam, < 120 g/L ở nữ). Đọc ba câu hỏi: bao nhiêu, to hay nhỏ, chở đủ không.'], ['MCV, MCH', 'Hồng cầu nhỏ, nhạt màu (MCV < 80 fL): thiếu sắt hoặc thalassemia. To (MCV > 100 fL): thiếu B12, folat, rượu, bệnh gan, tuyến giáp.'], ['RDW', 'Độ đồng đều kích thước hồng cầu. RDW cao + MCV nhỏ nghiêng về thiếu sắt; RDW bình thường + MCV rất nhỏ gợi ý thalassemia.'], ['Bạch cầu', 'Trung tính tăng hay gặp nhiễm khuẩn; lympho tăng trong nhiễm virus; ái toan tăng khi dị ứng, giun sán. Trong 12 giờ đầu bệnh, công thức máu có thể "bình thường giả".'], ['Tiểu cầu', '150–400 G/L. Thấp dễ chảy máu (sốt xuất huyết theo dõi tiểu cầu); cao dễ tắc mạch, cũng tăng khi thiếu sắt, viêm.']], prep: 'Không cần nhịn ăn.', codes: ['0072-XN04', '0072-XN05', '0072-XN06', '0072-XN07', '0072-XN09', '0072-XN10', '0072-MH03', '0131-XN01'], sim: 'thamchieu' },
  { id: 'iron', n: 'Bộ tứ chỉ số sắt', vv: 'Ferritin là kho, transferrin là ô tô, TIBC là số ghế ngồi, sắt huyết thanh là hành khách; hepcidin là "cảnh sát trưởng" khoá cổng.', items: [['Ferritin', '< 30 ng/mL gần như chắc chắn thiếu sắt. Ferritin cao cần đọc cùng CRP, men gan: viêm, gan nhiễm mỡ, rượu đều làm ferritin tăng.'], ['Transferrin, TIBC', 'Tăng khi kho rỗng (gan làm thêm xe, thêm ghế); giảm khi viêm hoặc thừa sắt.'], ['Sắt huyết thanh', 'Dao động mạnh trong ngày và sau bữa ăn; không đọc một mình.'], ['TSAT = sắt ÷ TIBC', '< 20%: không đủ sắt cho tạo máu. > 45% kéo dài: cần tìm thừa sắt (hemochromatosis).'], ['Ba bài toán', 'Thiếu sắt thật: ferritin ↓, transferrin ↑, TIBC ↑, sắt ↓. Viêm: ferritin ↑/=, transferrin ↓, TIBC ↓, sắt ↓. Nguyên bào sắt: ferritin ↑, sắt ↑. Chỉ bài toán 1 giải bằng viên sắt.']], prep: 'Lấy máu buổi sáng, nhịn ăn; ngưng viên sắt 24 giờ trước (hỏi bác sĩ) để tránh "tăng sắt ảo".', codes: ['0105-XN01', '0105-XN02', '0105-XN03', '0111-XN02', '0112-XN08', '0132-XN02', '0141-XN01', '0105-MH02'], sim: 'sat', tool: 'iron' },
  { id: 'glu', n: 'Đường huyết', vv: 'Insulin là "xe ôm cầm chìa khoá" mở cửa tế bào cho đường vào; HbA1c là "nhật ký" đường huyết 2–3 tháng.', items: [['Đường huyết lúc đói', '3,9–5,6 mmol/L bình thường; 5,6–6,9 rối loạn đường huyết lúc đói; ≥ 7,0 (hai lần) ngưỡng chẩn đoán đái tháo đường.'], ['HbA1c', '< 5,7% bình thường; 5,7–6,4% tiền đái tháo đường; ≥ 6,5% ngưỡng chẩn đoán. Thiếu máu, thalassemia, mất máu làm HbA1c sai lệch.'], ['Hạ đường huyết', '< 3,9 mmol/L là thấp, < 3,0 (bác sĩ hay nói 2,8) là nặng: run, vã mồ hôi, lú lẫn; cần ăn đường ngay.']], prep: 'Đường huyết đói: nhịn ăn 8 giờ. HbA1c: không cần nhịn.', codes: ['0054-XN01', '0032-MH01', '0092-MH01'], sim: 'insulin' },
  { id: 'lipid', n: 'Mỡ máu', vv: 'LDL là "xe đẩy hàng" chở cholesterol tới mô, HDL là "nhân viên dọn dẹp" gom về gan; triglycerid là "con mực" mỡ trung tính.', items: [['LDL-C', 'Mục tiêu tuỳ nguy cơ tim mạch: người nguy cơ thấp < 3,4 mmol/L; đã có bệnh tim mạch thường < 1,4–1,8. Không tự bỏ thuốc mỡ máu.'], ['HDL-C', '> 1,0 (nam), > 1,3 (nữ). HDL cao không bù được LDL cao.'], ['Triglycerid', '< 1,7 mmol/L. Trên 5,6 mmol/L có nguy cơ viêm tuỵ cấp, cần khám sớm. Rất nhạy với bữa ăn, rượu bia.'], ['Non-HDL, Lp(a), TG/HDL', 'Non-HDL = cholesterol toàn phần – HDL, hữu ích khi TG cao. Lp(a) do gen, đo một lần trong đời. TG/HDL cao gợi ý kháng insulin.']], prep: 'Nhịn ăn 9–12 giờ; không rượu bia 24–48 giờ; uống thuốc mỡ máu như thường.', codes: ['0031-XN01', '0031-XN02', '0031-XN03', '0031-XN04', '0031-XN06', '0092-XN01', '0096-XN01', '0064-XN01'], sim: 'lipo' },
  { id: 'liver', n: 'Men gan và chức năng gan', vv: 'ALT ở "phòng khách" (bào tương), AST ở "lò phản ứng" (ti thể); ALP và GGT là người gác "rãnh mật". Tế bào "ốm" thì rỉ ALT, tế bào "vỡ" thì ra cả AST.', items: [['ALT (GPT)', 'Đặc hiệu gan hơn; tăng nhẹ hay gặp gan nhiễm mỡ. Thường < 40 (nam), < 35 (nữ) tuỳ phòng xét nghiệm.'], ['AST (GOT)', 'Có cả ở cơ, tim: leo cầu thang, tập nặng, vận động viên làm AST tăng. AST/ALT > 2 hay gặp bệnh gan do rượu.'], ['ALP', 'Tăng khi tắc mật, bệnh xương, tuổi dậy thì, thai kỳ. ALP thấp có thể gợi ý thiếu kẽm, magie.'], ['GGT', 'Nhạy với rượu, thuốc, tắc mật. GGT tăng cùng ALP nghĩ tới đường mật.'], ['Albumin', '35–50 g/L. Thấp khi gan tổng hợp kém, thận mất đạm, suy dinh dưỡng, viêm kéo dài; giữ nước trong mạch nên thấp thì phù.']], prep: 'Tránh rượu bia và tập nặng 1–2 ngày trước.', codes: ['0073-XN01', '0073-XN02', '0073-XN03', '0073-XN04', '0073-XN05', '0074-XN04', '0074-XN05', '0076-XN03'], sim: 'phu' },
  { id: 'kidney', n: 'Thận: creatinin, eGFR, axit uric', vv: 'Creatinin là "khói" từ cơ bắp; thận lọc khói ra. Trong ngưỡng chưa chắc thận tốt, ngoài ngưỡng chưa chắc là bệnh.', items: [['Creatinin', 'Người nhiều cơ, ăn nhiều đạm, uống creatine có creatinin cao hơn; người gầy, ăn chay thấp hơn. Năm yếu tố "tăng ảo": tập nặng, ăn nhiều thịt, mất nước, thuốc, creatine.'], ['eGFR', '≥ 90 bình thường; 60–89 giảm nhẹ (người già hay gặp); < 60 kéo dài trên 3 tháng là bệnh thận mạn: không tự dùng magie, khoáng chất, thuốc giảm đau.'], ['Axit uric', '< 420 µmol/L (nam), < 360 (nữ). Vượt ~405 µmol/L (6,8 mg/dL) urat dễ kết tinh; gút cần bác sĩ điều trị.']], prep: 'Tránh tập nặng 24 giờ, không ăn quá nhiều thịt hôm trước; báo nếu dùng creatine. Axit uric: tránh rượu bia, nội tạng hôm trước.', codes: ['0030-XN01', '0030-XN03', '0030-XN05', '0030-XN06', '0030-XN08', '0136-XN02', '0048-XN01'], sim: 'uric' },
  { id: 'thyroid', n: 'Tuyến giáp', vv: 'Tuyến giáp là "ngã ba nội tiết"; trục hạ đồi – tuyến yên – tuyến giáp có vòng phản hồi: TSH cao khi giáp làm việc kém và ngược lại.', items: [['TSH', '0,4–4,5 mIU/L thường gặp. TSH cao, FT4 thấp: suy giáp; TSH thấp, FT4 cao: cường giáp.'], ['FT4, FT3', 'Đọc cùng TSH, không đọc riêng.'], ['Nhân giáp', 'Xét nghiệm máu không dùng để sàng lọc nhân giáp; siêu âm và thang TI-RADS mới là chính, quyết định chọc hút.']], prep: 'Lấy máu buổi sáng; uống levothyroxin sau khi lấy máu; ngưng biotin theo dặn.', codes: ['0014-XN03', '0014-XN05', '0014-XN06', '0080-XN01', '0128-XN01'], sim: null },
  { id: 'vit', n: 'Vitamin D và B12', vv: 'Vitamin D là tiền hormone cần giữ ổn định, tránh "lên voi xuống chó"; B12 cần "hàm hợp" bốn khâu mới hấp thu được.', items: [['Vitamin D 25(OH)D', 'Y văn: < 20 ng/mL thiếu, 20–30 chưa đủ, 30–100 đủ. Chương trình đặt 50–70 là "lý tưởng" (quan điểm riêng, còn tranh luận). Đổi đơn vị: ng/mL × 2,5 = nmol/L.'], ['B12', '200–900 pg/mL thường gặp; 200–300 vùng giáp ranh, nhất là người dùng metformin, thuốc giảm axit. Đổi đơn vị: pmol/L × 1,355 = pg/mL.'], ['B12 cao', 'Thường do đang uống B12; ngoài ra bệnh gan, thận, bệnh máu, tự miễn. Không vội nghĩ ung thư, nhưng cần bác sĩ đọc khi không uống bổ sung.']], prep: 'Báo bác sĩ đang uống vitamin D, B12, biotin; không cần nhịn ăn.', codes: ['0090-XN01', '0090-XN02', '0090-XN03', '0093-XN01', '0112-XN01', '0112-XN06', '0110-XN02', '0141-XN02'], sim: 'vitd' },
  { id: 'mineral', n: 'Khoáng chất: magie, canxi, kẽm', vv: 'Máu chỉ là "quầy giao dịch": phần lớn magie, canxi, kẽm nằm trong xương, cơ và tế bào.', items: [['Magie máu', '0,7–1,05 mmol/L. Chỉ dưới 1% magie cơ thể nằm trong máu, nên magie máu bình thường chưa loại trừ thiếu.'], ['Canxi máu', '2,1–2,6 mmol/L (toàn phần), đọc cùng albumin. Canxi máu được giữ rất chặt bằng PTH và vitamin D; thiếu canxi ăn vào thì xương "trả giá" trước.'], ['Kẽm máu, tóc', 'Khó phản ánh đúng dự trữ, chỉ tham khảo; dao động theo bữa ăn, giờ lấy máu, viêm.']], prep: 'Không cần nhịn ăn; báo đang uống magie, canxi.', codes: ['0008-XN01', '0068-XN01', '0087-XN01', '0132-XN01', '0084-XN01', '0112-XN09'], sim: 'mg' },
  { id: 'inflam', n: 'Viêm và chỉ điểm ung thư', vv: 'Chỉ điểm ung thư như "chuông báo cháy nhạy": kêu cả khi chỉ có khói bếp. Xét nghiệm sàng lọc ung thư khác sàng lọc ung thư.', items: [['CRP, hs-CRP', 'CRP tăng khi nhiễm khuẩn, viêm; hs-CRP < 1 thấp, 1–3 trung bình, > 3 cao về nguy cơ tim mạch (không đo khi đang ốm cấp).'], ['Chỉ điểm ung thư (CEA, CA 19-9, CA 72-4, CA 15-3, AFP…)', 'Dương tính giả nhiều: viêm, hút thuốc, bệnh gan, thận. Không dùng một mình để chẩn đoán; dao động nhẹ quanh ngưỡng thường không có ý nghĩa.'], ['Sàng lọc ung thư đúng cách', 'Theo tuổi, giới, nguy cơ: chụp tuyến vú, nội soi đại tràng, phết cổ tử cung, chụp CT liều thấp cho người hút thuốc lâu năm.']], prep: 'Không làm CRP khi đang ốm cấp nếu mục đích là đánh giá nguy cơ tim mạch.', codes: ['0050-XN01', '0112-XN03', '0112-XN05', '0028-XN01', '0130-XN02', '0112-XN02'], sim: null },
  { id: 'bp', n: 'Tự đo huyết áp tại nhà', vv: 'Động mạch như "bình nén khí": tâm thu là lúc tim bóp, tâm trương là lúc thành mạch đàn hồi đẩy máu đi tiếp.', items: [['Ngưỡng', 'Đo tại nhà ≥ 135/85 mmHg trung bình nhiều ngày là tăng huyết áp; ở phòng khám ≥ 140/90.'], ['Cách đo', 'Ngồi nghỉ 5 phút, lưng tựa, chân không bắt chéo, băng quấn ngang tim; đo 2 lần cách 1 phút, sáng và tối, 7 ngày liền.'], ['Chọn tay', 'Lần đầu đo cả hai tay, sau đó đo tay có số cao hơn.']], prep: 'Không cà phê, thuốc lá, tập luyện 30 phút trước khi đo; đi tiểu trước.', codes: ['0103-XN01', '0103-XN02', '0103-XN03'], sim: 'tim' }
];
const UNITS = [['Vitamin D', 'ng/mL', 'nmol/L', 2.496], ['B12', 'pmol/L', 'pg/mL', 1.355], ['Đường huyết', 'mmol/L', 'mg/dL', 18.016], ['Cholesterol, LDL, HDL', 'mmol/L', 'mg/dL', 38.67], ['Triglycerid', 'mmol/L', 'mg/dL', 88.57], ['Axit uric', 'µmol/L', 'mg/dL', 1 / 59.48], ['Creatinin', 'µmol/L', 'mg/dL', 1 / 88.4], ['Canxi', 'mmol/L', 'mg/dL', 4.008], ['Magie', 'mmol/L', 'mg/dL', 2.431]];
const ironPattern = (fer, sat, tibc, crp) => {
  if (!fer) return null; const ts = sat && tibc ? sat / tibc * 100 : null;
  if (fer < 30) return ['b', 'Gợi ý thiếu sắt (bài toán 1)', 'Kho cạn. Bác sĩ thường cho bổ sung sắt và tìm nguyên nhân mất máu, kém hấp thu.'];
  if (fer > 300 && ts != null && ts > 45) return ['r', 'Kho đầy và xe chở đầy khách', 'Cần đi khám tìm thừa sắt (hemochromatosis) hoặc nguyên bào sắt. Tuyệt đối không bổ sung sắt.'];
  if ((fer > 100 || (crp && crp > 5)) && ts != null && ts < 20) return ['o', 'Gợi ý thiếu sắt do viêm (bài toán 2)', 'Kho không cạn nhưng hepcidin khoá cổng. Uống sắt thường không giúp; cần tìm và điều trị viêm, bệnh mạn tính.'];
  if (fer > 300) return ['o', 'Ferritin cao, TSAT không cao', 'Thường do viêm, gan nhiễm mỡ, rượu, chuyển hoá; vẫn nên đi khám tìm nguyên nhân (0132).'];
  if (ts != null && ts < 20) return ['o', 'Kho tạm đủ nhưng xe chở ít khách', 'Có thể đang thiếu sớm hoặc viêm nhẹ; đọc cùng CRP, công thức máu và hỏi bác sĩ.'];
  return ['g', 'Bộ sắt trong khoảng thường gặp', 'Không có dấu hiệu thiếu hay thừa rõ.'];
};
let hdView = { mode: 'xn', panel: null, mcat: '', mq: '' };
const vLabGuide = (box, ix) => {
  const T = c => { const x = ix && ix.ex.find(e => e.c === c); return x ? x.t : c; };
  const p = ME(), mine = Object.keys(LAB).map(k => { const s = labSeries(p, k); return s.length ? [k, s[s.length - 1]] : null; }).filter(Boolean);
  box.innerHTML = `<p class="lede">Bảy quy tắc và mười một nhóm xét nghiệm hay gặp, tổng hợp từ ${ix ? ix.ex.filter(e => e.cat === 'Xet nghiem').length : 137} đoạn bác sĩ giảng về xét nghiệm. Mỗi mục có nút mở đúng đoạn trong Thư viện và mô phỏng liên quan.</p>
   <div class="alert o"><b>Để hiểu, không để tự chẩn đoán.</b> Kết quả cần bác sĩ đọc cùng triệu chứng, tiền sử và các lần trước.</div>
   <h2>Bảy quy tắc đọc phiếu xét nghiệm</h2>
   <div class="rules">${LAB_RULES.map(([h, d, cs], i) => `<div class="rule"><span class="rn">${i + 1}</span><div><b>${esc(h)}</b><p class="note" style="margin:4px 0">${esc(d)}</p><div class="row">${cs.map(c => `<button class="chip sm" data-code="${c}" title="${esc(T(c))}">▶ ${esc(c)}</button>`).join('')}</div></div></div>`).join('')}</div>
   ${mine.length ? `<h2>Kết quả đã lưu của ${esc(p.name)}</h2><div class="mylabs">${mine.map(([k, l]) => { const L = LAB[k], st = l.v < L.lo ? ['b', 'thấp'] : l.v > L.hi ? ['r', 'cao'] : ['g', 'trong khoảng']; return `<div class="mylab"><b>${esc(L.n)}</b><span class="big">${fmt(l.v)} <small>${esc(L.u)}</small></span><span class="verd v-${st[0] === 'b' ? 'o' : st[0]}">${st[1]}</span><span class="note">${esc(l.d)} · ${esc(L.ref)}</span></div>`; }).join('')}</div>` : ''}
   <h2>Nhóm xét nghiệm</h2>
   <div class="chips">${LAB_PANELS.map(x => `<button class="chip ${hdView.panel === x.id ? 'on' : ''}" data-pn="${x.id}">${esc(x.n)}</button>`).join('')}</div>
   <div id="pnbox">${LAB_PANELS.filter(x => !hdView.panel || x.id === hdView.panel).map(x => `<div class="card lpanel" id="pn-${x.id}"><h3>${esc(x.n)}</h3><p class="vv">“${esc(x.vv)}”</p>
     <dl class="litems">${x.items.map(([a, b]) => `<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>
     <p class="note"><b>Chuẩn bị:</b> ${esc(x.prep)}</p>
     ${x.tool === 'iron' ? `<div class="card plain tool"><b>Thử đọc bộ sắt của bạn</b><div class="f4"><div><label for="ir-f">Ferritin (ng/mL)</label><input id="ir-f" type="number" step="any" value="${(labSeries(p, 'ferritin').slice(-1)[0] || {}).v || ''}"></div><div><label for="ir-s">Sắt huyết thanh (µmol/L)</label><input id="ir-s" type="number" step="any"></div><div><label for="ir-t">TIBC (µmol/L)</label><input id="ir-t" type="number" step="any"></div><div><label for="ir-c">CRP (mg/L)</label><input id="ir-c" type="number" step="any" value="${(labSeries(p, 'crp').slice(-1)[0] || {}).v || ''}"></div></div><div id="ir-out" class="note">Nhập ferritin (và nếu có, sắt, TIBC, CRP).</div></div>` : ''}
     <div class="row" style="margin-top:8px">${x.sim ? `<button class="btn sm" data-sim="${x.sim}">Mở mô phỏng</button>` : ''}${x.codes.map(c => `<button class="chip sm" data-code="${c}" title="${esc(T(c))}">▶ ${esc(T(c)).slice(0, 48)}${T(c).length > 48 ? '…' : ''}</button>`).join('')}</div></div>`).join('')}</div>
   <h2>Đổi đơn vị</h2>
   <div class="card plain tool"><div class="f4"><div><label for="un-k">Chỉ số</label><select id="un-k">${UNITS.map((u, i) => `<option value="${i}">${esc(u[0])}</option>`).join('')}</select></div><div><label for="un-a" id="un-al">${UNITS[0][1]}</label><input id="un-a" type="number" step="any" value="30"></div><div><label for="un-b" id="un-bl">${UNITS[0][2]}</label><input id="un-b" type="number" step="any"></div></div></div>`;
  box.querySelectorAll('[data-code]').forEach(b => b.onclick = () => openCode(b.dataset.code));
  box.querySelectorAll('[data-sim]').forEach(b => b.onclick = () => openSim(b.dataset.sim));
  box.querySelectorAll('[data-pn]').forEach(b => b.onclick = () => { hdView.panel = hdView.panel === b.dataset.pn ? null : b.dataset.pn; vLabGuide(box, ix); });
  const irs = ['f', 's', 't', 'c'].map(k => $('#ir-' + k, box));
  if (irs[0]) { const upd = () => { const [f, s, t, c] = irs.map(i => parseFloat(String(i.value).replace(',', '.')) || 0); const r = ironPattern(f, s, t, c); const ts = s && t ? Math.round(s / t * 100) : null; $('#ir-out', box).innerHTML = r ? `${ts != null ? `TSAT ≈ <b>${ts}%</b> · ` : ''}<span class="verd v-${r[0] === 'b' ? 'o' : r[0]}">${esc(r[1])}</span> ${esc(r[2])} <span class="note">Chỉ để tham khảo, cần bác sĩ đọc.</span>` : 'Nhập ferritin (và nếu có, sắt, TIBC, CRP).'; }; irs.forEach(i => i.oninput = upd); upd(); }
  const uk = $('#un-k', box), ua = $('#un-a', box), ub = $('#un-b', box);
  const cvA = () => { const u = UNITS[+uk.value], a = parseFloat(ua.value); ub.value = isNaN(a) ? '' : +(a * u[3]).toFixed(2); }, cvB = () => { const u = UNITS[+uk.value], b = parseFloat(ub.value); ua.value = isNaN(b) ? '' : +(b / u[3]).toFixed(2); };
  uk.onchange = () => { const u = UNITS[+uk.value]; $('#un-al', box).textContent = u[1]; $('#un-bl', box).textContent = u[2]; cvA(); }; ua.oninput = cvA; ub.oninput = cvB; cvA();
};

/* ---------- Hiểu lầm thường gặp, bác sĩ giải đáp ---------- */
const MYTHS = [
  ['0002', 4, 'Ăn nhiều canxi dễ bị sỏi thận', 'Vi chất'], ['0003', 5, 'Ăn đồ kiềm, uống nước kiềm làm máu bớt axit, chống ung thư', 'Ăn uống'], ['0003', 2, '"Cứ 2 người thì 1 người bị ung thư"', 'Ung thư'],
  ['0001', 3, 'Ung thư là bản án tử', 'Ung thư'], ['0028', 1, 'Thịt nguội cùng nhóm 1 với thuốc lá nên độc ngang thuốc lá', 'Ung thư'], ['0004', 2, 'Hiến máu làm suy tuỷ, yếu người', 'Y tế cộng đồng'],
  ['0006', 0, 'Uống nhiều nước hại thận', 'Nước'], ['0009', 1, 'Trà, nước ép, trà sữa cũng là nước, thay nước lọc được', 'Nước'], ['0009', 5, 'Nước đun sôi nhiều lần, để nguội vài ngày gây ung thư', 'Nước'], ['0009', 3, 'Uống càng nhiều nước một lúc càng tốt', 'Nước'], ['0006', 5, 'Pha muối vào nước uống hằng ngày cho khoẻ', 'Nước'],
  ['0011', 0, 'Ngáy to là ngủ ngon', 'Giấc ngủ'], ['0012', 0, 'Sốt là kẻ thù, phải hạ bằng mọi giá', 'Bệnh thường gặp'], ['0012', 2, 'Sốt run lẩy bẩy là co giật', 'Bệnh thường gặp'], ['0050', 0, 'Cúm chỉ là cảm lạnh', 'Bệnh thường gặp'],
  ['0015', 0, 'Lú lẫn là lẽ thường của tuổi già', 'Bệnh thường gặp'], ['0017', 1, '"Vitamin B17", "B15" là vitamin quý', 'Vi chất'], ['0017', 5, 'Vitamin C ăn cùng tôm cua sinh thạch tín', 'Ăn uống'],
  ['0019', 4, 'Xyanua trong sắn, măng gây ung thư', 'Ăn uống'], ['0024', 1, 'Ngồi bồn cầu công cộng dễ lây giang mai, lậu, HIV', 'Y tế cộng đồng'], ['0026', 4, 'Ung thư là thứ giết người nhiều nhất', 'Tim mạch'],
  ['0029', 2, 'Bột ngọt là hoá chất tổng hợp độc hại', 'Ăn uống'], ['0033', 2, 'Đau lưng là do mang vác nặng', 'Xương khớp'], ['0034', 3, 'Uống vitamin theo mức "tối ưu" (ODA) càng cao càng tốt', 'Vi chất'], ['0036', 0, 'Cà chua có độc', 'Ăn uống'],
  ['0039', 2, 'Mỡ máu cao là do ăn nhiều trứng, ăn nhiều cholesterol', 'Mỡ máu'], ['0040', 3, 'Ngâm nước muối, nước vo gạo giải được thuốc trừ sâu', 'Ăn uống'], ['0042', 4, 'Trứng có trống bổ hơn, là "Viagra"', 'Ăn uống'],
  ['0043', 2, 'Viên "magie 470 mg" cho 470 mg magie', 'Vi chất'], ['0046', 1, 'Chỉ ăn dầu thực vật là hết lo cholesterol', 'Mỡ máu'], ['0051', 0, 'Đồng bạc đen khi cạo gió là hút được độc tố ra', 'Đông y, dân gian'], ['0051', 3, 'Đũa bạc thử được mọi chất độc', 'Đông y, dân gian'],
  ['0052', 5, 'Cắt túi mật thì thành nhát gan', 'Tiêu hoá'], ['0058', 4, 'Mổ lấy sỏi rồi giữ túi mật mới là tốt', 'Tiêu hoá'], ['0059', 4, 'Đậu phụ, đậu nành làm đàn ông yếu sinh lý, tăng ung thư vú', 'Ăn uống'], ['0060', 1, 'Thực phẩm chức năng chữa được bệnh', 'Tiêu dùng'],
  ['0061', 2, 'Chanh là quả giàu vitamin C nhất', 'Vi chất'], ['0061', 6, 'Nước chanh mật ong buổi sáng giúp giảm cân', 'Ăn uống'], ['0064', 6, 'Người gầy thì không bị gan nhiễm mỡ', 'Tiêu hoá'], ['0065', 0, 'Toát mồ hôi sụt cân là đã giảm béo', 'Vận động'],
  ['0066', 6, 'Uống viên nang là uống nhựa', 'Tiêu dùng'], ['0067', 2, 'Cắt sạch tinh bột là cách giảm mỡ tốt nhất', 'Ăn uống'], ['0069', 6, 'Có gạo nhựa; nồi cơm tách đường lọc được đường', 'Ăn uống'], ['0069', 5, 'Gạo màu đỏ, đen là tốt nhờ màu', 'Ăn uống'],
  ['0071', 1, 'Omega-6 là chất độc, nên bỏ dầu ăn', 'Mỡ máu'], ['0007', 4, 'Mướp đắng chữa khỏi tiểu đường', 'Đường huyết'], ['0007', 3, 'Đường huyết hạ càng thấp càng tốt', 'Đường huyết'], ['0008', 3, 'Xét nghiệm magie máu bình thường là đủ magie', 'Xét nghiệm'],
  ['0030', 3, 'Creatinin trong ngưỡng là thận khoẻ', 'Xét nghiệm'], ['0072', 6, 'Một chỉ số lệch là có bệnh', 'Xét nghiệm'], ['0112', 0, 'Khoảng tham chiếu là mức tối ưu', 'Xét nghiệm'], ['0073', 3, 'Tỉ số AST/ALT cho biết gan nặng hay ung thư', 'Xét nghiệm'],
  ['0136', 5, 'Uống creatine làm creatinin tăng là hỏng thận', 'Xét nghiệm'], ['0128', 4, 'Uống biotin không ảnh hưởng xét nghiệm', 'Xét nghiệm'], ['0132', 5, 'Ferritin cao là thừa sắt nguy hiểm', 'Xét nghiệm'], ['0105', 5, 'Thiếu máu thì cứ uống sắt', 'Vi chất'],
  ['0090', 3, 'Ngồi cạnh cửa kính có nắng cũng tạo được vitamin D', 'Vi chất'], ['0090', 2, 'Việt Nam nhiều nắng nên không ai thiếu vitamin D', 'Vi chất'], ['0078', 1, 'Vitamin D là "nhiên liệu" của não', 'Vi chất'], ['0084', 4, 'Uống thêm kẽm thì da tóc đẹp hơn', 'Vi chất'],
  ['0076', 5, 'Truyền albumin là thuốc bổ', 'Tiêu dùng'], ['0077', 5, 'Đau tim thì phải đau ngực trái', 'Tim mạch'], ['0081', 3, 'Gluten, lectin là thuốc độc, ai cũng nên kiêng', 'Ăn uống'], ['0086', 1, 'Axit dạ dày là kẻ thù, càng ít càng tốt', 'Tiêu hoá'],
  ['0095', 4, 'Chất xơ chỉ là "ăn độn"', 'Ăn uống'], ['0096', 0, 'Chất béo là kẻ thù', 'Ăn uống'], ['0098', 0, 'Viêm lúc nào cũng xấu', 'Bệnh thường gặp'], ['0106', 2, '"Ngày xưa ăn bẩn sống lâu"', 'Y tế cộng đồng'],
  ['0108', 0, 'Cortisol là hormone xấu', 'Giấc ngủ'], ['0114', 4, 'Uống niacin liều cao để tự chữa mỡ máu', 'Mỡ máu'], ['0120', 4, 'Thở chậm, giữ hơi làm giảm CO2 máu', 'Giấc ngủ'], ['0122', 5, 'Có ký hiệu ®, ™, "FDA" là sản phẩm đạt chuẩn', 'Tiêu dùng'],
  ['0123', 2, 'Testosterone cao, ham muốn cao thì dễ phì đại tiền liệt tuyến', 'Nội tiết'], ['0125', 0, 'Estrogen là của riêng phụ nữ', 'Nội tiết'], ['0126', 3, 'Chụp thấy rách sụn chêm là phải mổ', 'Xương khớp'], ['0016', 3, 'Đi bộ thì gối chỉ chịu đúng cân nặng của mình', 'Xương khớp'],
  ['0102', 6, 'Gừng, vừng đen, rượu ngâm chữa rụng tóc, bạc tóc', 'Đông y, dân gian'], ['0142', 4, 'Lá phan tả diệp là thuốc Đông y vô hại', 'Đông y, dân gian'], ['0142', 1, 'Chất xơ càng nhiều càng tốt', 'Ăn uống'], ['0134', 4, 'Thuốc GLP-1 là thực phẩm bổ sung giảm cân', 'Tiêu dùng'],
  ['0141', 6, 'Vi chất không phải thuốc nên uống bao nhiêu cũng được', 'Vi chất']
];
const mythItems = () => MYTHS.map(([ep, i, my, cat]) => { const e = EPI[ep]; const c = e && e.corePoints && e.corePoints[i]; return c ? { ep, my, cat, truth: c.text, lb: (c.labels || [])[0] || 'khac', title: e.title } : null; }).filter(Boolean);
const vMyths = box => {
  const all = mythItems(), cats = [...new Set(all.map(x => x.cat))].sort((a, b) => a.localeCompare(b, 'vi'));
  const q = norm(hdView.mq || ''), list = all.filter(x => (!hdView.mcat || x.cat === hdView.mcat) && (!q || norm(x.my + ' ' + x.truth).includes(q)));
  box.innerHTML = `<p class="lede">${all.length} hiểu lầm hay gặp mà chương trình đã giải đáp. Mỗi thẻ ghi nhãn đối chiếu y văn; bấm để đọc số đó hoặc nghe lại đoạn liên quan.</p>
   <div class="row"><input id="mq" type="search" placeholder="Tìm: canxi, nước, sốt…" value="${esc(hdView.mq || '')}" style="max-width:320px"></div>
   <div class="chips"><button class="chip ${!hdView.mcat ? 'on' : ''}" data-mc="">Tất cả (${all.length})</button>${cats.map(c => `<button class="chip ${hdView.mcat === c ? 'on' : ''}" data-mc="${esc(c)}">${esc(c)} (${all.filter(x => x.cat === c).length})</button>`).join('')}</div>
   <div class="myths">${list.map((x, k) => `<details class="myth"><summary><span class="mx">✗</span><span><b>${esc(x.my)}</b><span class="note">${esc(x.cat)} · Số ${+x.ep}</span></span></summary>
     <div class="mtruth"><span class="mo">✓</span><div><p>${esc(x.truth)}</p><p class="note"><span class="tag t-${esc(x.lb)}">${esc(LABEL[x.lb] || 'Khác')}</span> · Số ${esc(x.ep)}: ${esc(x.title)}</p><div class="row"><button class="btn ghost sm" data-readep="${esc(x.ep)}">Đọc số này</button><button class="btn ghost sm" data-mclip="${k}">Nghe đoạn liên quan</button></div><div id="mc-${k}"></div></div></div></details>`).join('') || '<p class="note">Không có mục khớp.</p>'}</div>
   <p class="note">Nhãn “Quan điểm của BS. Phúc” và “Đang tranh luận” nghĩa là y văn chưa thống nhất; xem Sổ đính chính trong Góp ý biên tập của từng số.</p>`;
  const mq = $('#mq', box); mq.oninput = () => { hdView.mq = mq.value; const pos = mq.selectionStart; vMyths(box); const n = $('#mq', box); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} };
  box.querySelectorAll('[data-mc]').forEach(b => b.onclick = () => { hdView.mcat = b.dataset.mc; vMyths(box); });
  box.querySelectorAll('[data-mclip]').forEach(b => b.onclick = () => { const x = list[+b.dataset.mclip], r = search(x.my, { ne: 0, nc: 6 }); const cl = r.clips.filter(c => c.ep === x.ep).concat(r.clips).slice(0, 2); $('#mc-' + b.dataset.mclip, box).innerHTML = cl.length ? cl.map(clipRow).join('') : `<p class="note">Chưa tìm thấy đoạn trích riêng; mở “Đọc số này” để đọc cả số.</p>`; });
};
const vHieuDung = async v => {
  let ix = null; try { ix = await libIndex(); } catch (e) {}
  v.innerHTML = `<h1>Đọc xét nghiệm & hiểu lầm thường gặp</h1>
   <div class="chips"><button class="chip ${hdView.mode === 'xn' ? 'on' : ''}" data-hm="xn">Hướng dẫn đọc xét nghiệm</button><button class="chip ${hdView.mode === 'hl' ? 'on' : ''}" data-hm="hl">Hiểu lầm bác sĩ đã giải đáp</button><button class="chip ${hdView.mode === 'pyc' ? 'on' : ''}" data-hm="pyc">Phiếu yêu cầu xét nghiệm</button></div><div id="hdbox"></div>`;
  v.querySelectorAll('[data-hm]').forEach(b => b.onclick = () => { hdView.mode = b.dataset.hm; vHieuDung(v); });
  if (hdView.mode === 'hl') vMyths($('#hdbox', v)); else if (hdView.mode === 'pyc') vLabOrder($('#hdbox', v)); else vLabGuide($('#hdbox', v), ix);
};

/* ---------- Hướng dẫn sử dụng (trang riêng) ---------- */
/* số liệu trong hướng dẫn lấy từ dữ liệu đang nạp, không ghi cứng */
const soLieu = s => s.replace(/\{(SO|TRICH|MP|PT|YT)\}/g, (_, k) => ({ SO: KB.episodes.length, TRICH: CLIPS.length, MP: SIMS().length, PT: EQS.length, YT: (MX && MX.f) || 21 })[k].toLocaleString('vi-VN'));
const GUIDE2 = [
  ['bat-dau', 'Bắt đầu trong 3 phút', null, ['Vào “Kết nối & cài đặt”, sửa dòng đầu thành tên, năm sinh, giới, cân nặng của bạn. Thêm người thân nếu muốn nhắc bố mẹ.', 'Vào “Soi nhãn lọ”, chụp nhãn từng lọ đang có; lọ đạt tiêu chí thì bấm thêm vào tủ.', 'Vào “Tủ vi chất”, tích những lọ đang uống; chọn Cách 1 (tự đặt số viên) hoặc Cách 2 (nhập lượng cần, ứng dụng tính số viên).', 'Mở “Hôm nay”: bấm “Đã uống” mỗi lần uống. Bấm “Bật nhắc trên máy này”, hoặc tải lịch .ics ở tab “Lịch & thói quen” để điện thoại tự nhắc.']],
  ['hom-nay', 'Hôm nay', 'hom-nay', ['Mỗi lần uống hiện giờ, số viên, lọ và lượng từng chất; vòng tròn bên phải đếm số viên đã uống.', 'Quá giờ 30 phút chưa uống: hiện “Uống bù bây giờ” hoặc “Bỏ lần này” kèm lời khuyên (gần lần sau, gần giờ ngủ thì nên bỏ, không uống gộp).', 'Uống muộn thì các lần canxi, sắt, kẽm, magie sau đó tự dời giờ để giữ khoảng cách 2–3 giờ; dòng “↻ dời” ghi rõ lý do.', 'Mục “Nhắc người thân” để nhắc bố mẹ khi ở cạnh.']],
  ['tu', 'Tủ vi chất', 'tu', ['Mỗi lọ hiện số tiêu chí đạt, số viên còn, thời gian đã dùng, nhắc đổi loại khi dùng lâu.', 'Bảng tổng lượng: Thừa, Thấp, Cân nhắc hay Chấp nhận so với khuyến nghị theo tuổi, giới và mức trần (UL).', 'Cách 2: nhập lượng cần mỗi ngày, ứng dụng tính ngược số viên ở từng lọ đang có để bạn tích chọn.', 'Cuối trang: lưu ý bảo quản, sử dụng, vận chuyển từng loại.']],
  ['mua-gi', 'Mua gì trước', 'mua-gi', ['Xem tủ của bạn còn thiếu nhóm nào trong bảy nhóm nền, theo thứ tự ưu tiên của chương trình.', 'Kéo thanh ngân sách: chỉ mua được một lọ, bộ khởi đầu, đủ bảy nhóm, rồi nâng hạng chất lượng.', 'Đọc đúng dạng đồng phân khi mua (số 144): d-alpha-tocopherol, L-ascorbic acid, L-methylfolate; chữ D/L không phải chiều quay ánh sáng.']],
  ['soi-nhan', 'Soi nhãn lọ', 'soi-nhan', ['Chụp mặt “Supplement Facts” hoặc dán chữ trên nhãn; AI hoặc bộ đọc có sẵn tách hoạt chất, dạng muối, hàm lượng, tá dược.', 'Mười tiêu chí của chương trình (khẩu phần, dạng hoạt động, tá dược “phản diện”, mức trần, kiểm định độc lập, omega-3…) chấm đạt hay chưa.', 'Cẩm nang soi nhãn ở cuối trang: 9 bước kiểm tra, bảng tiêu chí, ba câu hỏi về hãng, từng vi chất và dạng hoạt chất, phụ gia nên tránh, máy tính % omega-3, đổi hợp chất ra nguyên tố. Thứ tự mua theo ngân sách ở tab Mua gì trước.']],
  ['xet-nghiem', 'Xét nghiệm', 'xet-nghiem', ['Chụp hoặc tải phiếu; AI đọc các chỉ số, vẽ biểu đồ theo thời gian, nhắc ngày làm lại và việc cần chuẩn bị.', 'Muốn hiểu từng chỉ số: mở tab “Đọc xét nghiệm & hiểu lầm”.']],
  ['ho-so', 'Hồ sơ sức khoẻ', 'ho-so', ['Mục “Tình trạng của tôi”: ghi cảm nhận, triệu chứng (0–3), cân nặng, huyết áp, giấc ngủ trước khi bắt đầu uống vi chất, rồi 4 tuần một lần; biểu đồ và bảng so sánh trước – gần nhất.', 'Mục “Xuất hồ sơ”: tải Excel 7 trang tính hoặc in, lưu PDF để gửi chương trình, bác sĩ.', 'Chọn “Hồ sơ của tôi” hoặc từng người thân ở hàng trên cùng; bấm vào ảnh tròn để tải ảnh và cắt khung.', 'Điền hồ sơ theo mục của chuyên mục “Sức khoẻ của bạn” rồi bấm “Chạy tư vấn thử” để có bản nhận xét tham khảo.', 'Kho hồ sơ: tải phiếu, đơn thuốc, giấy ra viện; AI nhận dạng và ghi số liệu vào Google Sheet, tệp gốc vào Drive (bản độc lập).', 'Cuối trang: 32 hồ sơ ẩn danh đã được phân tích trên chương trình để tham khảo cách đọc.']],
  ['hieu-dung', 'Đọc xét nghiệm & hiểu lầm', 'hieu-dung', ['Bảy quy tắc đọc phiếu, mười một nhóm xét nghiệm (công thức máu, bộ tứ sắt, đường huyết, mỡ máu, men gan, thận, giáp, vitamin, khoáng chất, viêm, huyết áp), công cụ đọc bộ sắt và đổi đơn vị.', 'Hơn 80 hiểu lầm hay gặp đã được bác sĩ giải đáp, lọc theo chủ đề, có nhãn đối chiếu y văn và nút nghe lại.', 'Phiếu yêu cầu xét nghiệm: chọn bộ tối thiểu theo chương trình, khám định kỳ, vi chất hoặc “theo tủ vi chất của tôi”; in A4, lưu PDF, mở chữ lớn đưa nhân viên xem hoặc chép gửi Zalo. Có sẵn lời dặn chuẩn bị (nhịn ăn, biotin, sắt). Phiếu tự lập, không phải chỉ định của bác sĩ.']],
  ['thu-vien', 'Thư viện', 'thu-vien', ['Đọc Đối thoại, Cẩm nang, Chuyên đề, phản hồi khán giả, Minh hoạ, Hồ sơ ẩn danh của {SO} số; mỗi đoạn có nút ▶ mở đúng giây trên YouTube.', '“Thống kê phát sóng”: biểu đồ thời lượng từng số và phân bố.', '“Chỗ chưa rõ [?]”: nghe lại những đoạn đánh dấu [?], sửa lại hoặc bấm “Đúng rồi” để xoá dấu.']],
  ['mo-phong', 'Phòng mô phỏng', 'mo-phong', ['{MP} mô phỏng 2D, 3D theo các hình bác sĩ vẽ trên bảng: trứng mới hay cũ (nhìn vỏ, thả nước, đo lòng đỏ), hai cốc nước, bình nén khí huyết áp, mỡ đi đâu khi giảm cân, lactose, hơi thở và nhân xanh, ba cửa kẽm–đồng–sắt, thận, vitamin D, canxi, insulin, ti thể, tim, magie, lipoprotein, sốt, bộ tứ sắt, lectin, axit uric, GI/GL, đĩa đệm, khớp gối, nhịp tim, cortisol, khoảng tham chiếu, albumin, pH tiêu hoá, bốn cấp độ của bệnh, gốc tự do, bệnh pellagra, hai sát thủ vô hình (oxy hoá – viêm mạn – căng thẳng), ngôi nhà omega-3/omega-6, thoát vị đĩa đệm, tràn dịch khớp gối, mùi cơ thể.', 'Gõ vào ô tìm kiếm ở đầu Phòng mô phỏng (ví dụ: khớp gối, đau lưng, mùi cơ thể) để lọc nhanh. Kéo thanh trượt, bấm nút để thấy điều gì thay đổi; mô phỏng 3D kéo để xoay, chụm hai ngón để phóng to.']],
  ['chan-dung', 'Chân dung Bs. Phúc', 'chan-dung', ['Sáu ngã rẽ nghề nghiệp và tư duy của bác sĩ, so sánh lời giới thiệu ở số 1 với phần tự sự ở số 139–140, và dòng thời gian cuộc đời theo lời bác sĩ kể.', 'Bấm từng ngã rẽ trên sơ đồ để đọc; lọc dòng thời gian theo nhóm; mỗi mục có nút ▶ nghe lời gốc.']],
  ['phuong-trinh', 'Phương trình', 'phuong-trinh', ['{PT} công thức, định luật và mô hình toán mà bác sĩ nhắc tới trên chương trình, vẽ thành đồ thị.', 'Kéo thanh trượt để đổi thông số và xem đường cong thay đổi; phần dưới ghi bác sĩ dùng công thức đó để giải thích điều gì.']],
  ['ban-do', 'Bản đồ bệnh', 'ban-do', ['Ma trận {YT} yếu tố bệnh tật: hai yếu tố được bác sĩ nhắc cùng nhau bao nhiêu lần trong các đoạn trích.', 'Bấm tên một yếu tố để xem nó hay đi cùng gì; bấm một ô để xem danh sách đoạn nói về cả hai.']],
  ['tra-cuu', 'Tra cứu & nghe lại', 'tra-cuu', ['Gõ bệnh, triệu chứng, vi chất; kết quả gồm các số liên quan và {TRICH} đoạn trích có nút ▶ nghe đúng giây.', 'Chọn “Nghe lại theo từng số”: gõ số hoặc tên số để nghe lần lượt từng đoạn theo thứ tự trong buổi phát; nút “Liên quan” mở các đoạn cùng ý ở số khác.', 'Bấm “Đọc” để mở văn bản đoạn đó trong Thư viện.']],
  ['ket-noi', 'Kết nối & cài đặt', 'ket-noi', ['Dùng AI: bản mẫu trên claude.ai, key do chủ ứng dụng cấp (qua máy chủ trung gian) hoặc key bạn tự lấy; có hướng dẫn lấy key và ước tính chi phí.', 'Google Sheet, Drive: dán URL Apps Script theo hướng dẫn để lưu số liệu vào bảng của chính bạn.', 'Sao lưu, xoá dữ liệu trên máy.']],
  ['rieng-tu', 'Dữ liệu và quyền riêng tư', null, ['Dữ liệu nằm trên máy bạn và trên Google Sheet, Drive của chính bạn; chủ ứng dụng không xem được.', 'Khi dùng AI, ảnh và chữ bạn gửi được chuyển tới dịch vụ AI để đọc.', 'Ứng dụng tổng hợp kiến thức từ kênh, không phải lời Bs. Phúc, không thay khám bệnh.']]
];
const vGuide = v => {
  v.innerHTML = `<h1>Hướng dẫn sử dụng</h1>${quoteHTML()}<p class="lede">Mầm Hiểu có ${TABS.length} mục. Đọc phần “Bắt đầu” trước, các phần khác khi cần. Bấm “Mở” để tới đúng mục.</p>
   <nav class="gtoc">${GUIDE2.map(([id, h]) => `<a href="#g-${id}" data-gj="${id}">${esc(h)}</a>`).join('')}</nav>
   ${GUIDE2.map(([id, h, t, items], i) => `<section class="card gsec" id="g-${id}"><div class="row" style="justify-content:space-between"><h2 style="margin:0">${i + 1}. ${esc(h)}</h2>${t ? `<button class="btn ghost sm" data-t="${t}">Mở ${esc(h)}</button>` : ''}</div><ol class="simy">${items.map(x => `<li>${esc(soLieu(x))}</li>`).join('')}</ol></section>`).join('')}
   <p class="note">Còn thắc mắc? Xem tab “Giới thiệu” hoặc gửi góp ý cho người làm ứng dụng.</p>`;
  v.querySelectorAll('[data-gj]').forEach(a => a.onclick = e => { e.preventDefault(); $('#g-' + a.dataset.gj, v).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
};

const APP_NAME = 'Mầm Hiểu';
/* ================= PHIẾU YÊU CẦU XÉT NGHIỆM (vòng 6) ================= */
/* Danh mục theo chương trình: 0139-XN02 (bộ tối thiểu), 0127-XN01, 0105 (bộ tứ sắt + CRP). Không phải chỉ định của bác sĩ. */
const ORD_G = [
  ['I', 'Cơ bản (chuyên mục khuyên làm định kỳ)', [
    ['cbc', 'Công thức máu (tổng phân tích tế bào máu ngoại vi)', 'CBC', 0],
    ['ast', 'Men gan AST (GOT)', 'AST', 0], ['alt', 'Men gan ALT (GPT)', 'ALT', 0], ['ggt', 'GGT', 'GGT', 0], ['alp', 'Phosphatase kiềm', 'ALP', 0],
    ['bili', 'Bilirubin toàn phần, trực tiếp', 'Bilirubin T/D', 0], ['alb', 'Albumin, protein toàn phần', 'Albumin, Total protein', 0],
    ['ure', 'Ure máu', 'Urea/BUN', 0], ['creat', 'Creatinin máu và eGFR', 'Creatinine, eGFR', 0],
    ['chol', 'Cholesterol toàn phần', 'Total cholesterol', 1], ['tg', 'Triglycerid', 'Triglycerides', 1], ['hdl', 'HDL-cholesterol', 'HDL-C', 1], ['ldl', 'LDL-cholesterol', 'LDL-C', 1],
    ['uric', 'Axit uric máu', 'Uric acid', 0], ['glu', 'Glucose máu lúc đói', 'Fasting glucose', 1], ['hba1c', 'HbA1c', 'HbA1c', 0],
    ['urine', 'Tổng phân tích nước tiểu', 'Urinalysis', 0]]],
  ['II', 'Vi chất (chuyên mục nhấn mạnh, nhất là khi đang uống bổ sung)', [
    ['b9', 'Vitamin B9 (folate) máu', 'Folate', 0], ['b12', 'Vitamin B12 máu', 'Vitamin B12', 0], ['vitd', 'Vitamin D 25-OH', '25-OH Vitamin D', 0],
    ['fe', 'Sắt huyết thanh', 'Serum iron', 1], ['ferritin', 'Ferritin', 'Ferritin', 1], ['trf', 'Transferrin, độ bão hoà transferrin', 'Transferrin, TSAT', 1], ['tibc', 'Khả năng gắn sắt toàn phần', 'TIBC', 1],
    ['ca', 'Canxi máu (toàn phần, ion hoá)', 'Calcium total/ionized', 0], ['mg', 'Magie máu', 'Magnesium', 0], ['zn', 'Kẽm máu', 'Zinc', 0], ['cu', 'Đồng máu', 'Copper', 0], ['phos', 'Phospho máu', 'Phosphate', 0]]],
  ['III', 'Theo bệnh, theo tuổi (nên hỏi bác sĩ trước khi làm)', [
    ['tsh', 'TSH', 'TSH', 0], ['ft4', 'FT4', 'Free T4', 0], ['crp', 'CRP độ nhạy cao', 'hs-CRP', 0], ['elec', 'Điện giải đồ (Na, K, Cl)', 'Electrolytes', 0],
    ['ins', 'Insulin lúc đói (tính HOMA-IR)', 'Fasting insulin', 1], ['hcy', 'Homocystein', 'Homocysteine', 0], ['lpa', 'Lipoprotein (a)', 'Lp(a)', 0],
    ['pth', 'Hormon tuyến cận giáp', 'PTH', 0], ['psa', 'PSA (nam trên 50 tuổi)', 'PSA', 0], ['ck', 'CK (khi uống statin mà đau cơ)', 'CK', 0]]]
];
const ORD_ALL = Object.fromEntries(ORD_G.flatMap(g => g[2].map(x => [x[0], { id: x[0], n: x[1], en: x[2], fast: x[3], g: g[0] }])));
const ORD_IRON = ['fe', 'ferritin', 'trf', 'tibc', 'crp'];
const ORD_PRESET = [
  ['min', 'Bộ tối thiểu theo chương trình (I + II)', () => ORD_G.slice(0, 2).flatMap(g => g[2].map(x => x[0]))],
  ['basic', 'Khám định kỳ (I)', () => ORD_G[0][2].map(x => x[0])],
  ['micro', 'Theo dõi vi chất (II)', () => ORD_G[1][2].map(x => x[0])],
  ['mine', 'Theo tủ vi chất và lịch của tôi', p => ordFromMine(p)],
  ['none', 'Bỏ chọn hết', () => []]
];
/* Vi chất trong tủ → xét nghiệm nên theo dõi (0139: đang uống gì thì kiểm tra chất đó) */
const ORD_NUT = { d3: ['vitd', 'ca'], k2: ['vitd'], canxi: ['ca', 'vitd', 'phos'], magie: ['mg', 'creat'], sat: ORD_IRON, kem: ['zn', 'cu'], dong: ['cu', 'zn'], b9: ['b9', 'b12'], b12: ['b12', 'b9'], b6: ['b12'], omega3: ['tg', 'hdl', 'ldl'], iod: ['tsh', 'ft4'], selen: ['tsh'], a: ['alt', 'ast'], b3: ['alt', 'ast', 'glu'] };
const ORD_LAB = { vitd: ['vitd'], b12: ['b12'], ferritin: ORD_IRON, ldl: ['chol', 'tg', 'hdl', 'ldl'], hdl: ['hdl'], tg: ['tg'], hba1c: ['hba1c', 'glu'], glu: ['glu'], tsh: ['tsh', 'ft4'], alt: ['alt', 'ast', 'ggt'], egfr: ['creat', 'ure'], creat: ['creat'], crp: ['crp'], uric: ['uric'], ca: ['ca'], mg: ['mg'] };
const ordFromMine = p => {
  const s = new Set(['cbc', 'alt', 'ast', 'creat']);
  Object.keys(plan(p).sup || {}).forEach(k => (ORD_NUT[k] || []).forEach(x => s.add(x)));
  labDue(p).filter(x => x.days <= 30).forEach(x => (ORD_LAB[x.k] || []).forEach(y => s.add(y)));
  if (/levothyrox|thyrox|berlthyrox/i.test(p.meds || '')) ['tsh', 'ft4'].forEach(x => s.add(x));
  if (/statin/i.test(p.meds || '')) ['chol', 'tg', 'hdl', 'ldl', 'alt'].forEach(x => s.add(x));
  if (/metformin/i.test(p.meds || '')) ['glu', 'hba1c', 'b12', 'creat'].forEach(x => s.add(x));
  if (/amlodipin|losartan|lisinopril|captopril|thiazid|furosemid|huyết áp/i.test(p.meds || '')) ['elec', 'creat'].forEach(x => s.add(x));
  return [...s];
};
const ordWhy = (p, id) => {
  const sup = Object.keys(plan(p).sup || {}).filter(k => (ORD_NUT[k] || []).includes(id)).map(k => NUT[k]?.n || k);
  const due = labDue(p).filter(x => x.days <= 30 && (ORD_LAB[x.k] || []).includes(id)).map(x => LAB[x.k]?.n || x.k);
  return [sup.length ? 'đang uống ' + sup.join(', ') : '', due.length ? 'đến hạn làm lại ' + due.join(', ') : ''].filter(Boolean).join('; ');
};
const ordPrep = (p, ids) => {
  const has = a => a.some(x => ids.includes(x)), out = [];
  if (ids.some(x => ORD_ALL[x]?.fast)) out.push('Nhịn ăn 8–12 giờ trước khi lấy máu (được uống nước lọc); nên lấy máu buổi sáng.');
  if (has(['chol', 'tg', 'hdl', 'ldl'])) out.push('Không uống rượu bia 24–48 giờ trước; ăn uống như bình thường những ngày trước đó, không “ăn kiêng cho đẹp số”.');
  if (has(ORD_IRON)) out.push('Bộ sắt: lấy máu buổi sáng; hỏi bác sĩ có cần ngưng viên sắt 24 giờ trước không; đọc ferritin cùng CRP (0105).');
  const bio = Object.keys(plan(p).sup || {}).includes('b7') || S.bottles.some(b => p.use?.[b.id]?.on && b.ing.some(i => i.k === 'b7'));
  if (has(['tsh', 'ft4', 'vitd', 'b12', 'b9', 'ferritin', 'pth', 'psa'])) out.push((bio ? 'Bạn đang có biotin (B7) trong tủ: ' : 'Nếu đang uống biotin (B7) hoặc viên tổng hợp có biotin: ') + 'báo nhân viên; biotin liều cao làm sai TSH, FT4, vitamin D, ferritin… Hỏi bác sĩ về việc ngưng vài ngày trước.');
  if (has(['tsh', 'ft4']) && /levothyrox|thyrox/i.test(p.meds || '')) out.push('Đang uống thuốc tuyến giáp: hỏi bác sĩ nên lấy máu trước hay sau liều sáng.');
  if (has(['urine'])) out.push('Nước tiểu: lấy mẫu buổi sáng, giữa dòng, vào lọ sạch của phòng xét nghiệm.');
  if (has(['ck'])) out.push('CK: tránh tập nặng 48 giờ trước vì vận động làm CK tăng.');
  out.push('Mang theo danh sách thuốc và vi chất đang uống (in ở cuối phiếu) và kết quả lần trước để so sánh.');
  return out;
};
const ordSups = p => Object.entries(plan(p).sup || {}).map(([k, v]) => (NUT[k]?.n || k) + ' ' + fmt(v.amt) + ' ' + (NUT[k]?.u || '') + '/ngày');
const ordView = { sel: null, who: null, note: '', big: false };
const ordInit = p => { if (ordView.who !== p.id || !ordView.sel) { ordView.who = p.id; ordView.sel = new Set(ORD_PRESET[0][2](p)); } };
const ordAge = p => new Date().getFullYear() - (+p.birth || 1980);
const ordText = (p, ids) => {
  const L = [`PHIẾU YÊU CẦU XÉT NGHIỆM (người làm xét nghiệm tự chuẩn bị)`, `Họ tên: ${p.name}   Năm sinh: ${p.birth || ''} (${ordAge(p)} tuổi)   Giới: ${p.sex || ''}   Ngày: ${new Date().toLocaleDateString('vi-VN')}`, ''];
  ORD_G.forEach(g => { const it = g[2].filter(x => ids.includes(x[0])); if (it.length) { L.push(g[0] + '. ' + g[1]); it.forEach(x => L.push('  [ ] ' + x[1] + ' (' + x[2] + ')')); L.push(''); } });
  L.push('Chuẩn bị:'); ordPrep(p, ids).forEach(x => L.push('  - ' + x));
  L.push('', 'Thuốc đang dùng: ' + (p.meds || 'không'), 'Vi chất đang uống: ' + (ordSups(p).join('; ') || 'không'));
  if (ordView.note) L.push('Ghi chú: ' + ordView.note);
  L.push('', 'Phiếu do người làm xét nghiệm tự lập theo danh mục chương trình sức khoẻ đã phát sóng; không phải chỉ định của bác sĩ. Mong nhân viên tư vấn thêm.', 'Lập bằng ứng dụng ' + APP_NAME + ' · gieomamsuckhoe.com');
  return L.join('\n');
};
const ordSheet = (p, ids) => `<div class="slip">
  <div class="slh"><div><b>PHIẾU YÊU CẦU XÉT NGHIỆM</b><small>Người làm xét nghiệm tự chuẩn bị để đưa phòng xét nghiệm</small></div><div class="slbrand">${APP_NAME}<small>gieomamsuckhoe.com</small></div></div>
  <table class="slinfo"><tr><td>Họ tên: <b>${esc(p.name)}</b></td><td>Năm sinh: <b>${esc(p.birth || '')}</b> (${ordAge(p)} tuổi)</td><td>Giới: <b>${esc(p.sex || '')}</b></td><td>Ngày: <b>${new Date().toLocaleDateString('vi-VN')}</b></td></tr></table>
  ${ORD_G.map(g => { const it = g[2].filter(x => ids.includes(x[0])); return it.length ? `<h4>${g[0]}. ${esc(g[1])}</h4><ol class="slist">${it.map(x => `<li><span class="bx"></span>${esc(x[1])} <i>(${esc(x[2])})</i>${x[3] ? ' <span class="fz">nhịn ăn</span>' : ''}</li>`).join('')}</ol>` : ''; }).join('')}
  <p class="slcount">Tổng cộng: <b>${ids.length}</b> chỉ số.</p>
  <h4>Chuẩn bị trước khi lấy mẫu</h4><ul class="slprep">${ordPrep(p, ids).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
  <h4>Đang dùng</h4><p><b>Thuốc:</b> ${esc(p.meds || 'không')}<br><b>Vi chất:</b> ${esc(ordSups(p).join('; ') || 'không')}</p>
  ${ordView.note ? `<p><b>Ghi chú:</b> ${esc(ordView.note)}</p>` : ''}
  <p class="sldisc">Phiếu này do người làm xét nghiệm tự lập theo danh mục của chương trình sức khoẻ đã phát sóng, <b>không phải chỉ định của bác sĩ</b>. Kết quả cần được bác sĩ đọc cùng triệu chứng và tiền sử. Mong nhân viên phòng xét nghiệm tư vấn thêm chỉ số nào cần hay không cần.</p>
</div>`;
const ordPrint = (p, ids) => {
  let a = document.getElementById('printarea'); if (!a) { a = document.createElement('div'); a.id = 'printarea'; document.body.appendChild(a); }
  a.innerHTML = ordSheet(p, ids);
  try { window.print(); return true; } catch (e) { return false; }
};
const ordBig = (p, ids) => {
  const o = document.createElement('div'); o.className = 'bigslip';
  o.innerHTML = `<div class="bsh"><b>Tôi cần xét nghiệm ${ids.length} chỉ số sau</b><button class="btn" id="bsx">Đóng</button></div>
   <p class="bsn">${esc(p.name)} · ${esc(p.birth || '')} · ${esc(p.sex || '')}</p>
   ${ORD_G.map(g => { const it = g[2].filter(x => ids.includes(x[0])); return it.length ? `<h3>${g[0]}. ${esc(g[1].split(' (')[0])}</h3><ul>${it.map(x => `<li>${esc(x[1])} <span>${esc(x[2])}</span></li>`).join('')}</ul>` : ''; }).join('')}
   ${ids.some(x => ORD_ALL[x]?.fast) ? '<p class="bsf">Tôi đã nhịn ăn từ tối qua.</p>' : ''}
   <p class="bsd">Danh mục tự chuẩn bị, không phải chỉ định của bác sĩ.</p>`;
  document.body.appendChild(o); o.querySelector('#bsx').onclick = () => o.remove();
};
const vLabOrder = (box) => {
  const p = P(); ordInit(p); S.labOrders = S.labOrders || {};
  const ids = () => Object.keys(ORD_ALL).filter(k => ordView.sel.has(k));
  const hist = S.labOrders[p.id] || [];
  box.innerHTML = `<div class="card"><h3>Phiếu yêu cầu xét nghiệm cho <b>${esc(p.name)}</b></h3>
    <p class="note">Chọn sẵn theo danh mục chương trình (0139, 0127), hoặc theo tủ vi chất và lịch xét nghiệm của bạn. In ra, lưu PDF hoặc mở chữ lớn trên điện thoại để đưa nhân viên phòng xét nghiệm xem. Đổi người ở “Hồ sơ sức khoẻ” hoặc “Kết nối & cài đặt”.</p>
    <div class="chips">${S.people.map(x => `<button class="chip sm ${x.id === p.id ? 'on' : ''}" data-owho="${x.id}">${esc(x.name)}</button>`).join('')}</div>
    <div class="chips">${ORD_PRESET.map(x => `<button class="chip" data-op="${x[0]}">${esc(x[1])}</button>`).join('')}</div>
    <div class="ordg">${ORD_G.map(g => `<div class="ordcol"><h4>${g[0]}. ${esc(g[1])} <button class="lnk" data-og="${g[0]}">chọn cả nhóm</button></h4>${g[2].map(x => { const w = ordWhy(p, x[0]); return `<label class="ordi"><input type="checkbox" data-oi="${x[0]}" ${ordView.sel.has(x[0]) ? 'checked' : ''}> <span>${esc(x[1])} <i>${esc(x[2])}</i>${x[3] ? ' <span class="fz">nhịn ăn</span>' : ''}${w ? `<small>${esc(w)}</small>` : ''}</span></label>`; }).join('')}</div>`).join('')}</div>
    <label class="note" style="display:block;margin-top:10px">Ghi chú thêm cho phòng xét nghiệm (triệu chứng, lý do, bác sĩ đang theo dõi…)<textarea id="onote" rows="2" style="width:100%">${esc(ordView.note)}</textarea></label>
    <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn" id="obig">Mở chữ lớn để đưa nhân viên xem</button><button class="btn ghost" id="oprint">In hoặc lưu PDF</button><button class="btn ghost" id="ocopy">Chép danh sách</button><button class="btn ghost" id="ofile">Tải tệp phiếu (.html)</button><button class="btn ghost" id="osave">Lưu vào lịch sử</button></div>
    <p class="note" id="ost"></p></div>
    <div class="card"><h3>Xem trước phiếu (<span id="ocnt">${ids().length}</span> chỉ số)</h3><div id="oprev">${ordSheet(p, ids())}</div></div>
    ${hist.length ? `<div class="card"><h3>Phiếu đã lưu</h3>${hist.slice().reverse().map((h, i) => `<div class="mylab"><b>${esc(h.d)}</b> · ${h.ids.length} chỉ số${h.note ? ' · ' + esc(h.note) : ''} <button class="btn ghost sm" data-ol="${hist.length - 1 - i}">Dùng lại</button></div>`).join('')}</div>` : ''}
    <div class="alert"><b>Vì sao có phiếu này:</b> nhiều người ra phòng xét nghiệm không biết nói cần làm gì, hoặc được làm thiếu đúng chỉ số đang cần theo dõi (ví dụ chỉ làm ferritin mà không làm cả bộ sắt và CRP). Phiếu giúp bạn nói rõ, nhưng quyết định làm gì vẫn nên hỏi bác sĩ, nhất là nhóm III.</div>`;
  const upd = () => { $('#oprev', box).innerHTML = ordSheet(p, ids()); $('#ocnt', box).textContent = ids().length; };
  box.querySelectorAll('[data-oi]').forEach(c => c.onchange = () => { c.checked ? ordView.sel.add(c.dataset.oi) : ordView.sel.delete(c.dataset.oi); upd(); });
  box.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { ordView.sel = new Set(ORD_PRESET.find(x => x[0] === b.dataset.op)[2](p)); vLabOrder(box); });
  box.querySelectorAll('[data-og]').forEach(b => b.onclick = () => { ORD_G.find(g => g[0] === b.dataset.og)[2].forEach(x => ordView.sel.add(x[0])); vLabOrder(box); });
  box.querySelectorAll('[data-owho]').forEach(b => b.onclick = () => { S.active = b.dataset.owho; save(); ordView.sel = null; vLabOrder(box); });
  box.querySelectorAll('[data-ol]').forEach(b => b.onclick = () => { const h = hist[+b.dataset.ol]; ordView.sel = new Set(h.ids); ordView.note = h.note || ''; vLabOrder(box); });
  $('#onote', box).oninput = e => { ordView.note = e.target.value; upd(); };
  const st = $('#ost', box);
  $('#obig', box).onclick = () => { if (!ids().length) return st.textContent = 'Chưa chọn chỉ số nào.'; ordBig(p, ids()); };
  $('#oprint', box).onclick = () => { if (!ordPrint(p, ids())) st.textContent = 'Chế độ xem này không cho in. Hãy bấm “Tải tệp phiếu” rồi mở tệp để in, hoặc chụp màn hình phần xem trước.'; else st.textContent = 'Nếu hộp in không hiện, hãy bấm “Tải tệp phiếu” rồi mở tệp để in.'; };
  $('#ocopy', box).onclick = async () => { const t = ordText(p, ids()); try { await navigator.clipboard.writeText(t); st.textContent = 'Đã chép danh sách. Dán vào Zalo hoặc tin nhắn gửi phòng xét nghiệm.'; } catch (e) { st.innerHTML = '<pre style="white-space:pre-wrap">' + esc(t) + '</pre>'; } };
  $('#ofile', box).onclick = () => { const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n').match(/\/\* slip-start \*\/[\s\S]*?\/\* slip-end \*\//); saveFile('phieu-xet-nghiem-' + todayKey() + '.html', `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Phiếu yêu cầu xét nghiệm</title><style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;margin:20px;color:#12302A}${css ? css[0] : ''}</style></head><body>${ordSheet(p, ids())}<p style="text-align:center"><button onclick="print()">In phiếu</button></p></body></html>`, st); };
  $('#osave', box).onclick = () => { (S.labOrders[p.id] = S.labOrders[p.id] || []).push({ d: todayKey(), ids: ids(), note: ordView.note }); save(); vLabOrder(box); };
};

/* ================= VÒNG 7: tình trạng trước bổ sung, xuất hồ sơ, miễn trừ ================= */
const MOTTO = 'Viên thuốc tốt nhất cho sức khoẻ là hiểu biết';
const OWNER = { name: 'Nguyễn Đức Dũng', email: 'nddzungx@gmail.com', site: 'https://gieomamsuckhoe.com' };
const quoteHTML = (big) => `<figure class="motto${big ? ' big' : ''}"><blockquote>${MOTTO}.</blockquote><figcaption>Tinh thần bác sĩ nhắc nhiều lần trên chương trình: “viên thuốc tốt nhất chính là viên thuốc của trí tuệ” (số 0142; cũng ở 0113, 0133). <button class="lnk" data-readep="0142">Đọc số 0142</button></figcaption></figure>`;

/* ---------- Lưu ý và miễn trừ trách nhiệm ---------- */
const LEGAL = [
  ['Không phải sản phẩm của bác sĩ hay chương trình', 'Mầm Hiểu do người theo dõi kênh tự biên soạn, tổng hợp từ các số phát sóng công khai trên kênh YouTube “Bác sĩ Trần Văn Phúc Official”. Ứng dụng không đại diện, không được bảo trợ hay xác nhận bởi Bs. Trần Văn Phúc, ê-kíp chương trình hay bất kỳ cơ sở y tế nào.'],
  ['Chỉ để học và tham khảo', 'Nội dung giúp bạn hiểu cơ thể và chuẩn bị câu hỏi cho bác sĩ. Ứng dụng không khám, không chẩn đoán, không kê đơn, không ghi liều dùng như chỉ định, không khuyên bỏ hay đổi thuốc.'],
  ['Nhận định đối chiếu y văn là của người biên tập', 'Các nhãn “Y văn xác nhận”, “Quan điểm của BS. Phúc”, “Đang tranh luận”, sổ đính chính và mọi nhận xét do ứng dụng tạo là ý kiến biên tập, không phải lời bác sĩ. Có thể còn sai sót; bạn có thể báo để sửa.'],
  ['Phiếu và báo cáo do bạn tự lập', 'Phiếu yêu cầu xét nghiệm, bản nhận xét thử, hồ sơ xuất ra Excel hoặc PDF là tài liệu người dùng tự chuẩn bị, không phải chỉ định hay kết luận y khoa.'],
  ['Khi nào phải đi khám ngay', 'Đau ngực, khó thở, yếu liệt, nói khó, lú lẫn, co giật, nôn ra máu, đi ngoài phân đen, sốt cao kéo dài, phản ứng dị ứng nặng… hãy gọi 115 hoặc đến cơ sở y tế gần nhất, không chờ tra cứu.'],
  ['Thực phẩm bảo vệ sức khoẻ không phải là thuốc', 'Không có tác dụng thay thế thuốc chữa bệnh. Phụ nữ có thai, cho con bú, trẻ em, người bệnh gan, thận, tim mạch hoặc đang dùng thuốc cần hỏi bác sĩ trước khi dùng.'],
  ['Dữ liệu của bạn ở lại với bạn', 'Mầm Hiểu lưu trên trình duyệt của máy này; bản đồng bộ ghi vào Google Sheet và Drive của chính bạn. Người làm ứng dụng không thu thập hồ sơ sức khoẻ. Khi gửi hồ sơ cho chương trình hay bác sĩ, bạn tự quyết định gửi gì.'],
  ['Video và trích dẫn', 'Ứng dụng dẫn link về đúng giây trên YouTube thay vì sao chép video. Bản quyền video, hình ảnh và lời nói thuộc chương trình và bác sĩ.']
];
const legalHTML = () => `<div class="card" id="mien-tru"><h3>Lưu ý và miễn trừ trách nhiệm</h3><ol class="legal">${LEGAL.map(([t, d]) => `<li><b>${t}.</b> ${d}</li>`).join('')}</ol>
  <p class="note"><b>Bản quyền.</b> © 2026 ${OWNER.name} (<a href="mailto:${OWNER.email}">${OWNER.email}</a>). Mã nguồn, thiết kế và phần biên soạn của ứng dụng thuộc người làm ứng dụng; kiến thức gốc, video và lời nói thuộc chương trình và Bs. Trần Văn Phúc. Góp ý, báo lỗi: <a href="mailto:${OWNER.email}">${OWNER.email}</a>.</p></div>`;

/* ---------- Nút về đầu trang ---------- */
(() => { const b = document.getElementById('totop'); if (!b) return; const f = () => b.classList.toggle('on', scrollY > 500); addEventListener('scroll', f, { passive: true }); b.onclick = () => scrollTo({ top: 0, behavior: 'smooth' }); f(); })();

/* ---------- Tình trạng của tôi: trước và trong khi bổ sung ---------- */
const STSYM = [
  ['met', 'Mệt mỏi, thiếu năng lượng'], ['ngu', 'Khó ngủ, ngủ không sâu'], ['chuotrut', 'Chuột rút, giật mí mắt'], ['tebi', 'Tê bì tay chân'],
  ['taobon', 'Táo bón'], ['tieuhoa', 'Đầy bụng, khó tiêu, trào ngược'], ['rungtoc', 'Rụng tóc, móng giòn'], ['dakho', 'Da khô, nứt nẻ'],
  ['hayom', 'Hay ốm vặt, cảm cúm'], ['daukhop', 'Đau khớp, đau xương'], ['loau', 'Lo âu, căng thẳng'], ['trinho', 'Kém tập trung, hay quên'],
  ['chongmat', 'Chóng mặt, hoa mắt khi đứng dậy'], ['nhiet', 'Nhiệt miệng, nứt khoé môi'], ['hoihop', 'Hồi hộp, đánh trống ngực'], ['phu', 'Phù chân, nặng chân']
];
const STLV = ['Không', 'Nhẹ', 'Vừa', 'Nặng'];
const stList = pid => ((S.status = S.status || {})[pid] = S.status[pid] || []).sort((a, b) => a.d.localeCompare(b.d));
const stScore = e => Object.values(e.sym || {}).reduce((a, b) => a + (+b || 0), 0);
const stSups = p => Object.entries(plan(p).sup || {}).map(([k, v]) => (NUT[k]?.n || k) + ' ' + fmt(v.amt) + ' ' + (NUT[k]?.u || ''));
const stChart = list => { if (list.length < 2) return ''; const W = 560, H = 150, mx = Math.max(6, ...list.map(stScore)); const t0 = new Date(list[0].d), t1 = new Date(list[list.length - 1].d), sp = Math.max(1, t1 - t0);
  const pts = list.map(e => [30 + (new Date(e.d) - t0) / sp * (W - 50), H - 24 - stScore(e) / mx * (H - 44), e]);
  return `<svg viewBox="0 0 ${W} ${H}" class="stchart" role="img" aria-label="Tổng điểm triệu chứng theo thời gian"><line x1="30" y1="${H - 24}" x2="${W - 14}" y2="${H - 24}" stroke="var(--line)"/><polyline fill="none" stroke="var(--g)" stroke-width="2.5" points="${pts.map(p => p[0] + ',' + p[1]).join(' ')}"/>${pts.map(([x, y, e]) => `<circle cx="${x}" cy="${y}" r="5" fill="${e.st === 'truoc' ? 'var(--o)' : 'var(--g)'}"/><text x="${x}" y="${y - 9}" text-anchor="middle" font-size="11" fill="var(--ink)">${stScore(e)}</text><text x="${x}" y="${H - 8}" text-anchor="middle" font-size="10" fill="var(--mute)">${esc(e.d.slice(5))}</text>`).join('')}</svg><p class="note">Tổng điểm triệu chứng (0 = không, 3 = nặng; càng thấp càng tốt). Chấm cam là lần ghi trước khi bổ sung.</p>`; };
const vStatus = (box, p) => {
  const list = stList(p.id), base = list.find(e => e.st === 'truoc'), last = list[list.length - 1];
  const next = last ? (() => { const d = new Date(last.d + 'T00:00'); d.setDate(d.getDate() + 28); return d.toISOString().slice(0, 10); })() : null;
  const cmp = base && last && last !== base ? `<table class="sttab"><tr><th>Mục</th><th>Trước bổ sung<br><small>${esc(base.d)}</small></th><th>Gần nhất<br><small>${esc(last.d)}</small></th></tr>
    ${[['Cân nặng (kg)', 'w'], ['Huyết áp', 'bp'], ['Mạch lúc nghỉ', 'hr'], ['Giờ ngủ mỗi đêm', 'sl'], ['Năng lượng (1–10)', 'en'], ['Tâm trạng (1–10)', 'md']].map(([n, k]) => `<tr><td>${n}</td><td>${esc(base[k] ?? '')}</td><td>${esc(last[k] ?? '')}</td></tr>`).join('')}
    ${STSYM.filter(([k]) => (base.sym?.[k] || 0) + (last.sym?.[k] || 0) > 0).map(([k, n]) => { const a = +base.sym?.[k] || 0, b = +last.sym?.[k] || 0; return `<tr><td>${n}</td><td>${STLV[a]}</td><td class="${b < a ? 'better' : b > a ? 'worse' : ''}">${STLV[b]} ${b < a ? '↓' : b > a ? '↑' : ''}</td></tr>`; }).join('')}
    <tr><td><b>Tổng điểm triệu chứng</b></td><td><b>${stScore(base)}</b></td><td><b>${stScore(last)}</b></td></tr></table>` : '';
  box.innerHTML = `<div class="card" id="tinh-trang"><h3>Tình trạng của ${p === ME() ? 'tôi' : esc(p.name)}: trước và trong khi bổ sung vi chất</h3>
    <p class="note">Ghi lại cảm nhận và chỉ số <b>trước khi bắt đầu</b> uống vi chất, rồi ghi lại sau mỗi 4 tuần. Nhờ có mốc “trước”, bạn và bác sĩ thấy rõ cái gì thay đổi thật, cái gì không. ${next ? `Lần ghi tiếp theo nên vào khoảng <b>${esc(next)}</b>.` : ''}</p>
    ${base ? '' : '<div class="alert o"><b>Chưa có mốc “trước bổ sung”.</b> Nếu bạn chưa bắt đầu uống, hãy ghi ngay lần đầu. Nếu đã uống rồi, vẫn ghi để làm mốc từ hôm nay.</div>'}
    <form id="stform" class="stform">
      <div class="f4"><div><label>Ngày</label><input type="date" name="d" value="${todayKey()}"></div><div><label>Giai đoạn</label><select name="st"><option value="truoc" ${base ? '' : 'selected'}>Trước khi bổ sung</option><option value="theo-doi" ${base ? 'selected' : ''}>Đang bổ sung (theo dõi)</option><option value="ngung">Đã ngưng bổ sung</option></select></div>
      <div><label>Cân nặng (kg)</label><input name="w" inputmode="decimal" value="${esc(p.w || '')}"></div><div><label>Huyết áp</label><input name="bp" placeholder="vd 125/80"></div>
      <div><label>Mạch lúc nghỉ</label><input name="hr" inputmode="numeric" placeholder="lần/phút"></div><div><label>Giờ ngủ mỗi đêm</label><input name="sl" inputmode="decimal" placeholder="vd 6,5"></div>
      <div><label>Năng lượng (1–10)</label><input name="en" type="number" min="1" max="10"></div><div><label>Tâm trạng (1–10)</label><input name="md" type="number" min="1" max="10"></div></div>
      <p class="note" style="margin:10px 0 4px"><b>Triệu chứng</b>: chọn mức cho từng dòng (để “Không” nếu không có).</p>
      <div class="stsym">${STSYM.map(([k, n]) => `<div class="sts"><span>${n}</span><div class="seg">${STLV.map((l, i) => `<label><input type="radio" name="s_${k}" value="${i}" ${i === 0 ? 'checked' : ''}><i>${l}</i></label>`).join('')}</div></div>`).join('')}</div>
      <label class="note" style="display:block;margin-top:8px">Ghi chú (bệnh mới, thuốc mới, sự kiện ảnh hưởng: đi xa, ốm, thay đổi ăn uống…)<textarea name="note" rows="2" style="width:100%"></textarea></label>
      <p class="note">Vi chất đang uống sẽ được ghi kèm: ${esc(stSups(p).join('; ') || 'chưa có')}.</p>
      <div class="row"><button class="btn" type="submit">Lưu lần ghi này</button><span class="note" id="stst"></span></div>
    </form>
    ${stChart(list)}${cmp}
    ${list.length ? `<details><summary>Tất cả ${list.length} lần ghi</summary>${list.slice().reverse().map(e => `<div class="mylab"><b>${esc(e.d)}</b> · ${e.st === 'truoc' ? 'trước bổ sung' : e.st === 'ngung' ? 'đã ngưng' : 'đang bổ sung'} · điểm ${stScore(e)}${e.w ? ' · ' + esc(e.w) + ' kg' : ''}${e.bp ? ' · HA ' + esc(e.bp) : ''}${e.note ? '<br><span class="note">' + esc(e.note) + '</span>' : ''} <button class="btn ghost sm" data-stx="${esc(e.id)}">Xoá</button></div>`).join('')}</details>` : ''}
  </div>`;
  $('#stform', box).onsubmit = e => { e.preventDefault(); const fd = new FormData(e.target), o = { id: 's' + Date.now().toString(36), sym: {} };
    fd.forEach((v, k) => { if (k.startsWith('s_')) { if (+v) o.sym[k.slice(2)] = +v; } else if (v !== '') o[k] = v; });
    o.sups = stSups(p); stList(p.id).push(o); save(); vStatus(box, p); };
  box.querySelectorAll('[data-stx]').forEach(b => b.onclick = () => { if (!confirm('Xoá lần ghi này?')) return; S.status[p.id] = stList(p.id).filter(x => x.id !== b.dataset.stx); save(); vStatus(box, p); });
};

/* ---------- Xuất hồ sơ: Excel (.xlsx) và PDF ---------- */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = t[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }; })();
const zipStore = files => { const te = new TextEncoder(), parts = [], cen = []; let off = 0;
  const u16 = v => [v & 255, v >> 8 & 255], u32 = v => [v & 255, v >> 8 & 255, v >> 16 & 255, v >>> 24 & 255];
  files.forEach(([name, str]) => { const nm = te.encode(name), d = te.encode(str), c = CRC(d);
    const loc = new Uint8Array([...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0)]);
    parts.push(loc, nm, d);
    cen.push(new Uint8Array([...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21), ...u32(c), ...u32(d.length), ...u32(d.length), ...u16(nm.length), ...u16(0), ...u16(0), ...u16(0), ...u16(0), ...u32(0), ...u32(off)]), nm);
    off += loc.length + nm.length + d.length; });
  const cs = cen.reduce((a, b) => a + b.length, 0);
  const end = new Uint8Array([...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(files.length), ...u16(files.length), ...u32(cs), ...u32(off), ...u16(0)]);
  const all = [...parts, ...cen, end], out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; all.forEach(b => { out.set(b, p); p += b.length; }); return out; };
const xEsc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
const xlsx = sheets => { const col = i => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  const sheetXml = rows => { const w = []; rows.forEach(r => r.forEach((v, i) => w[i] = Math.min(60, Math.max(w[i] || 8, String(v ?? '').length + 2))));
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${w.map((x, i) => `<col min="${i + 1}" max="${i + 1}" width="${x}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r, ri) => `<row r="${ri + 1}">${r.map((v, ci) => { const ref = col(ci) + (ri + 1), st = ri === 0 ? ' s="1"' : ' s="2"'; if (v === null || v === undefined || v === '') return ''; if (typeof v === 'number' && isFinite(v)) return `<c r="${ref}"${st}><v>${v}</v></c>`; return `<c r="${ref}" t="inlineStr"${st}><is><t xml:space="preserve">${xEsc(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`; };
  const files = [
    ['[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s, i) => `<sheet name="${xEsc(s[0].slice(0, 31))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/styles.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF0F8A5F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((s, i) => [`xl/worksheets/sheet${i + 1}.xml`, sheetXml(s[1])])];
  return zipStore(files); };
const xnum = v => { const x = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(x) ? (v ?? '') : x; };
const exportSheets = p => {
  const f = S.profiles[p.id] || {}, st = stList(p.id), pl = plan(p);
  const info = [['Mục', 'Nội dung'], ['Họ tên / tên gọi', f.alias || p.name], ['Năm sinh', xnum(f.birth || p.birth)], ['Giới', f.sex || p.sex || ''], ['Chiều cao (cm)', xnum(f.h || p.h)], ['Cân nặng (kg)', xnum(f.w || p.w)], ['Thuốc đang dùng', f.meds || p.meds || ''], ['Ngày xuất', todayKey()], ['Lập bằng', 'Mầm Hiểu · ' + MOTTO], ['Lưu ý', 'Hồ sơ người dùng tự lập để bác sĩ tham khảo; không phải kết luận y khoa.']];
  PF.forEach(([sec, fs]) => fs.forEach(([k, n]) => { if (f[k] !== undefined && f[k] !== '' && !['alias', 'birth', 'sex', 'meds'].includes(k)) info.push([sec + ' – ' + n, xnum(f[k])]); }));
  const stat = [['Ngày', 'Giai đoạn', 'Cân nặng', 'Huyết áp', 'Mạch', 'Giờ ngủ', 'Năng lượng', 'Tâm trạng', ...STSYM.map(s => s[1]), 'Tổng điểm', 'Vi chất đang uống', 'Ghi chú'],
    ...st.map(e => [e.d, e.st === 'truoc' ? 'Trước bổ sung' : e.st === 'ngung' ? 'Đã ngưng' : 'Đang bổ sung', xnum(e.w), e.bp || '', xnum(e.hr), xnum(e.sl), xnum(e.en), xnum(e.md), ...STSYM.map(([k]) => STLV[+e.sym?.[k] || 0]), stScore(e), (e.sups || []).join('; '), e.note || ''])];
  const sup = [['Vi chất', 'Tổng mỗi ngày', 'Đơn vị', 'Từ các lọ'], ...Object.entries(pl.sup || {}).map(([k, v]) => [NUT[k]?.n || k, xnum(fmt(v.amt)), NUT[k]?.u || '', v.from.join('; ')])];
  const bot = [['Lọ', 'Hãng', 'Khẩu phần', 'Thành phần', 'Bắt đầu dùng', 'Còn (viên)'], ...S.bottles.filter(b => p.use?.[b.id]?.on).map(b => [b.name, b.brand, b.serving, b.ing.map(i => (NUT[i.k]?.n || i.k) + ' ' + i.amt + ' ' + i.unit + (i.form ? ' (' + i.form + ')' : '')).join('; '), p.use[b.id].start || '', b.count])];
  const labs = [['Ngày', 'Chỉ số', 'Giá trị', 'Đơn vị', 'Khoảng tham khảo', 'Ghi chú'], ...(S.labs[p.id] || []).slice().sort((a, b) => a.d.localeCompare(b.d)).map(l => [l.d, LAB[l.k]?.n || l.k, xnum(l.v), LAB[l.k]?.u || '', LAB[l.k]?.ref || '', l.hypo ? 'giả định' : ''])];
  const body = [['Ngày', ...BODY.map(b => b[1])], ...((S.body || {})[p.id] || []).map(s => [s.d, ...BODY.map(([k]) => xnum(s[k]))])];
  const days = [...Array(30)].map((_, n) => daysAgo(29 - n)), sc = buildSchedule(p).items.filter(i => i.kind === 's');
  const adh = [['Ngày', 'Số lần uống theo lịch', 'Đã uống', 'Bỏ', 'Tỉ lệ'], ...days.map(d => { const lg = S.logs[d] || {}, k = i => p.id + '|' + i.k, ok = sc.filter(i => lg[k(i)] && lg[k(i)] !== 'skip').length, sk = sc.filter(i => lg[k(i)] === 'skip').length; return [d, sc.length, ok, sk, sc.length ? Math.round(ok / sc.length * 100) / 100 : '']; })];
  return [['Thong tin', info], ['Tinh trang', stat], ['Vi chat moi ngay', sup], ['Lo dang dung', bot], ['Xet nghiem', labs], ['So do co the', body], ['Tuan thu 30 ngay', adh]];
};
const reportHTML = p => { const sh = exportSheets(p), f = S.profiles[p.id] || {}, st = stList(p.id), base = st.find(e => e.st === 'truoc'), last = st[st.length - 1];
  const tbl = (rows, max) => rows.length > 1 ? `<table class="rtab"><tr>${rows[0].map(h => `<th>${esc(h)}</th>`).join('')}</tr>${rows.slice(1, max ? max + 1 : undefined).map(r => `<tr>${r.map(c => `<td>${esc(c ?? '')}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="note">Chưa có dữ liệu.</p>';
  return `<div class="slip rep">
   <div class="slh"><div><b>HỒ SƠ SỨC KHOẺ CÁ NHÂN</b><small>Người dùng tự lập để gửi chương trình, bác sĩ tham khảo và tư vấn · ngày ${new Date().toLocaleDateString('vi-VN')}</small></div><div class="slbrand">Mầm Hiểu<small>gieomamsuckhoe.com</small></div></div>
   <h4>1. Thông tin</h4>${tbl(sh[0][1])}
   <h4>2. Tình trạng trước và trong khi bổ sung</h4>${base && last && last !== base ? `<p>Tổng điểm triệu chứng: <b>${stScore(base)}</b> (trước, ${esc(base.d)}) → <b>${stScore(last)}</b> (gần nhất, ${esc(last.d)}).</p>` : ''}${tbl([['Ngày', 'Giai đoạn', 'Cân nặng', 'Huyết áp', 'Ngủ', 'Năng lượng', 'Điểm', 'Triệu chứng có mặt', 'Ghi chú'], ...st.map(e => [e.d, e.st === 'truoc' ? 'Trước' : e.st === 'ngung' ? 'Ngưng' : 'Đang bổ sung', e.w || '', e.bp || '', e.sl || '', e.en || '', stScore(e), STSYM.filter(([k]) => +e.sym?.[k]).map(([k, n]) => n + ' (' + STLV[e.sym[k]].toLowerCase() + ')').join('; '), e.note || ''])])}
   <h4>3. Vi chất đang dùng mỗi ngày</h4>${tbl(sh[2][1])}${tbl(sh[3][1])}
   <h4>4. Xét nghiệm</h4>${tbl(sh[4][1])}
   <h4>5. Số đo cơ thể</h4>${tbl(sh[5][1])}
   <h4>6. Mức độ uống đúng lịch 30 ngày qua</h4><p>${(() => { const r = sh[6][1].slice(1).filter(x => x[1]); const ok = r.reduce((a, x) => a + x[2], 0), all = r.reduce((a, x) => a + x[1], 0); return all ? `Đã uống <b>${ok}/${all}</b> lần theo lịch (${Math.round(ok / all * 100)}%).` : 'Chưa có lịch uống.'; })()}</p>
   ${f.history || f.symptoms || f.story ? `<h4>7. Bệnh sử, triệu chứng, câu chuyện</h4><p>${esc(f.history || '')}</p><p>${esc(f.symptoms || '')}</p><p>${esc(f.story || '')}</p>` : ''}
   <h4>Câu hỏi muốn hỏi bác sĩ</h4><p class="lines">&nbsp;</p><p class="lines">&nbsp;</p>
   <p class="sldisc">Hồ sơ do người dùng tự lập bằng ứng dụng Mầm Hiểu (${MOTTO.toLowerCase()}). Đây không phải kết luận hay chỉ định y khoa. © 2026 ${OWNER.name} · ${OWNER.email}</p></div>`; };
const vExport = (box, p) => {
  box.innerHTML = `<div class="card" id="xuat-ho-so"><h3>Xuất hồ sơ để gửi chương trình và bác sĩ</h3>
    <p class="note">Gom thông tin, tình trạng trước và trong khi bổ sung, vi chất đang uống, xét nghiệm, số đo và mức uống đúng lịch 30 ngày qua của <b>${esc(p.name)}</b>. Excel có 7 trang tính để bác sĩ lọc, so sánh; PDF để đọc nhanh hoặc in ra mang theo.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" id="exx">Tải Excel (.xlsx)</button><button class="btn ghost" id="exp">In hoặc lưu PDF</button><button class="btn ghost" id="exh">Tải bản để in (.html)</button><button class="btn ghost" id="exv">Xem trước</button></div>
    <p class="note" id="exst"></p><div id="exprev"></div>
    <p class="note">Trước khi gửi, hãy xem lại và xoá những gì bạn không muốn chia sẻ. Ứng dụng không tự gửi đi đâu.</p></div>`;
  const st = $('#exst', box), fn = 'ho-so-' + (p.id === 'me' ? 'cua-toi' : p.id) + '-' + todayKey();
  $('#exx', box).onclick = () => saveFile(fn + '.xlsx', xlsx(exportSheets(p)), st);
  $('#exp', box).onclick = () => { let a = document.getElementById('printarea'); if (!a) { a = document.createElement('div'); a.id = 'printarea'; document.body.appendChild(a); } a.innerHTML = reportHTML(p); try { window.print(); st.textContent = 'Trong hộp in, chọn “Lưu thành PDF”. Nếu hộp in không hiện, bấm “Tải bản để in”.'; } catch (e) { st.textContent = 'Chế độ xem này không cho in. Hãy bấm “Tải bản để in” rồi mở tệp để in hoặc lưu PDF.'; } };
  $('#exh', box).onclick = () => { const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n').match(/\/\* slip-start \*\/[\s\S]*?\/\* slip-end \*\//); saveFile(fn + '.html', `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hồ sơ sức khoẻ</title><style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;margin:20px;color:#12302A}${css ? css[0] : ''}</style></head><body>${reportHTML(p)}<p style="text-align:center"><button onclick="print()">In hoặc lưu PDF</button></p></body></html>`, st); };
  $('#exv', box).onclick = () => { const pv = $('#exprev', box); pv.innerHTML = pv.innerHTML ? '' : reportHTML(p); };
};

/* ================= VÒNG 8: MỜI CÀ PHÊ CHỌN NGÂN HÀNG ================= */
const VQ_BIN = '970443';
const vqTLV = (id, v) => id + String(v.length).padStart(2, '0') + v;
const vqCRC = s => { let c = 0xFFFF; for (let i = 0; i < s.length; i++) { c ^= s.charCodeAt(i) << 8; for (let j = 0; j < 8; j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; } return c.toString(16).toUpperCase().padStart(4, '0'); };
const vqPayload = (amount, note) => {
  let s = vqTLV('00', '01') + vqTLV('01', amount ? '12' : '11')
    + vqTLV('38', vqTLV('00', 'A000000727') + vqTLV('01', vqTLV('00', VQ_BIN) + vqTLV('01', COFFEE.acct)) + vqTLV('02', 'QRIBFTTA'))
    + vqTLV('53', '704') + (amount ? vqTLV('54', String(amount)) : '') + vqTLV('58', 'VN') + (note ? vqTLV('62', vqTLV('08', note)) : '') + '6304';
  return s + vqCRC(s);
};
const vqImage = (amount, note) => { if (!window.qrcode) return null; const q = window.qrcode(0, 'M'); q.addData(vqPayload(amount, note)); q.make(); const n = q.getModuleCount(), sc = 8, pad = 4 * sc, c = document.createElement('canvas'); c.width = c.height = n * sc + pad * 2; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#000'; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(pad + k * sc, pad + r * sc, sc, sc); return c; };
/* Ứng dụng ngân hàng mở qua liên kết VietQR (dl.vietqr.io). fill = tự điền sẵn tài khoản, số tiền, nội dung. */
const CF_BANKS = [
  ['bidv', 'BIDV', 1, '#00726b'], ['icb', 'VietinBank', 1, '#005a9e'], ['mb', 'MB Bank', 1, '#1b3f94'], ['acb', 'ACB', 1, '#1a4b9b'], ['ocb', 'OCB', 1, '#2f8f3a'],
  ['vcb', 'Vietcombank', 0, '#0d6b3a'], ['tcb', 'Techcombank', 0, '#d0202a'], ['tpb', 'TPBank', 0, '#6b2c91']
];
const cfNote = () => COFFEE.note;
const cfLink = (app, am) => 'https://dl.vietqr.io/pay?app=' + app + '&ba=' + COFFEE.acct + '@shb' + (am ? '&am=' + am : '') + '&tn=' + encodeURIComponent(cfNote()) + '&bn=' + encodeURIComponent(COFFEE.name) + '&url=' + encodeURIComponent(OWNER.site);
const cfMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform || ''));
const coffeeCardHTML = () => `<div class="card coffee" id="moi-ca-phe" style="margin-top:14px"><h3>Mời người làm ứng dụng một ly cà phê</h3>
  <p class="note">Ứng dụng miễn phí. Nếu thấy hữu ích, bạn có thể mời một ly cà phê để duy trì máy chủ AI và cập nhật số mới hằng tuần. Chỉ ba bước: chọn mức, chọn ngân hàng, xác nhận trong ứng dụng ngân hàng của bạn.</p>
  <p class="cfstep"><b>1</b> Chọn mức mời</p>
  <div class="row cfamt"><button class="chip" data-cf="25000">25.000 đ · cà phê đen</button><button class="chip" data-cf="45000">45.000 đ · bạc xỉu</button><button class="chip" data-cf="99000">99.000 đ · cà phê cả tuần</button>
   <label class="cfown">Mức khác <input id="cfin" type="text" inputmode="numeric" placeholder="vd 50.000" aria-label="Tự nhập số tiền mời (đồng)"> đ</label></div>
  <div class="qrwrap"><img id="cfqr" src="${esc(COFFEE.qr)}" alt="Mã VietQR SHB, chủ tài khoản ${esc(COFFEE.name)}, số ${esc(COFFEE.acct)}" width="220" height="251"><p class="note" id="cfqrcap" style="margin:6px 0 0;text-align:center;max-width:320px">Mã gốc, chưa kèm số tiền. Chọn mức để có mã kèm sẵn số tiền.</p></div>
  <p class="cfstep"><b>2</b> Bấm ngân hàng bạn dùng để chuyển khoản luôn</p>
  <div class="cfbanks">${CF_BANKS.map(([id, n, fill, col]) => `<a class="cfbank" data-bank="${id}" href="${esc(cfLink(id, 0))}" target="_blank" rel="noopener" style="--bc:${col}"><span class="cfdot">${esc(n.slice(0, 2).toUpperCase())}</span><b>${esc(n)}</b><small>${fill ? 'điền sẵn' : 'mở ứng dụng'}</small></a>`).join('')}
   <button class="cfbank" type="button" id="cfsave" style="--bc:#7a6a55"><span class="cfdot">QR</span><b>Ngân hàng khác, MoMo, ZaloPay</b><small>lưu mã QR rồi quét</small></button></div>
  <p class="note" id="cfst">${cfMobile() ? 'Mở trên điện thoại có cài ứng dụng ngân hàng.' : 'Đang xem trên máy tính: nút ngân hàng chỉ mở được ứng dụng trên điện thoại. Trên máy tính, bạn mở app ngân hàng trên điện thoại và quét mã QR ở trên.'}</p>
  <details class="cfmore"><summary>Thông tin chuyển khoản thủ công và PayPal</summary>
   <div class="coffeebox"><svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true"><path d="M12 22h34v14a14 14 0 0 1-14 14h-6a14 14 0 0 1-14-14z" fill="var(--o2)" stroke="var(--o)" stroke-width="3"/><path d="M46 26h4a6 6 0 0 1 0 12h-4" fill="none" stroke="var(--o)" stroke-width="3"/><path d="M22 8c-2 4 2 6 0 10M30 8c-2 4 2 6 0 10M38 8c-2 4 2 6 0 10" fill="none" stroke="var(--mute)" stroke-width="2.5" stroke-linecap="round"/></svg>
    <div><p style="margin:2px 0">Ngân hàng: <b>${esc(COFFEE.bank)}</b></p><p style="margin:2px 0">Số tài khoản: <b>${esc(COFFEE.acct)}</b> <button class="chip sm" data-cp="${esc(COFFEE.acct)}">Chép</button></p><p style="margin:2px 0">Chủ tài khoản: <b>${esc(COFFEE.name)}</b></p><p style="margin:2px 0">Nội dung: <b>${esc(COFFEE.note)}</b> <button class="chip sm" data-cp="${esc(COFFEE.note)}">Chép</button></p><p style="margin:2px 0">PayPal: <b>${esc(COFFEE.paypal)}</b> <button class="chip sm" data-cp="${esc(COFFEE.paypal)}">Chép</button> <a class="chip sm" href="https://www.paypal.com/myaccount/transfer/homepage" target="_blank" rel="noopener">Mở PayPal</a></p></div></div></details>
  <p class="note" style="margin-top:8px">Nút ngân hàng dùng liên kết công khai của VietQR. Ứng dụng có nhãn “điền sẵn” tự điền số tài khoản, số tiền và nội dung; các ứng dụng còn lại chỉ mở app, khi đó số tài khoản đã được chép sẵn để bạn dán. Mầm Hiểu không xử lý hay lưu thông tin thanh toán của bạn.</p></div>`;
const bindCoffee = v => {
  let am = 0;
  const st = $('#cfst', v), img = $('#cfqr', v), cap = $('#cfqrcap', v), inp = $('#cfin', v);
  const vnd = n => n.toLocaleString('vi-VN') + ' đ';
  const refresh = () => {
    v.querySelectorAll('[data-cf]').forEach(b => b.classList.toggle('on', +b.dataset.cf === am));
    v.querySelectorAll('a[data-bank]').forEach(a => a.href = cfLink(a.dataset.bank, am));
    const c = am ? vqImage(am, cfNote()) : null;
    if (c) { img.src = c.toDataURL('image/png'); img.width = img.height = 220; img.alt = 'Mã VietQR kèm số tiền ' + vnd(am) + ' gửi ' + COFFEE.name; cap.textContent = 'Mã đã kèm ' + vnd(am) + ' và nội dung “' + cfNote() + '”. Trên điện thoại, nhấn giữ ảnh để lưu.'; }
    else { img.src = COFFEE.qr; img.width = 220; img.height = 251; cap.textContent = 'Mã gốc, chưa kèm số tiền. Chọn mức để có mã kèm sẵn số tiền.'; }
    if (am) st.textContent = 'Mức mời: ' + vnd(am) + '. Giờ bấm ngân hàng bạn dùng, hoặc quét mã QR.';
  };
  v.querySelectorAll('[data-cf]').forEach(b => b.onclick = () => { am = +b.dataset.cf; inp.value = ''; refresh(); });
  inp.oninput = () => { const n = parseInt(inp.value.replace(/\D/g, ''), 10) || 0; if (n) inp.value = n.toLocaleString('vi-VN'); am = n >= 1000 && n <= 500000000 ? n : 0; refresh(); if (n && !am) st.textContent = 'Nhập từ 1.000 đ trở lên.'; };
  v.querySelectorAll('a[data-bank]').forEach(a => a.addEventListener('click', () => {
    const b = CF_BANKS.find(x => x[0] === a.dataset.bank);
    try { navigator.clipboard.writeText(COFFEE.acct); } catch (e) {}
    st.textContent = b[2] ? 'Đang mở ' + b[1] + ' với số tiền ' + (am ? vnd(am) : '(bạn tự nhập)') + ' và nội dung đã điền sẵn. Kiểm tra tên người nhận ' + COFFEE.name + ' rồi xác nhận.' : 'Đang mở ' + b[1] + '. Đã chép số tài khoản ' + COFFEE.acct + ' (SHB, ' + COFFEE.name + '); chọn chuyển khoản, dán số tài khoản' + (am ? ', nhập ' + vnd(am) : '') + ', nội dung “' + cfNote() + '”.';
  }));
  $('#cfsave', v).onclick = async () => {
    const c = vqImage(am, cfNote());
    if (!c) { st.textContent = 'Nhấn giữ ảnh mã QR để lưu, rồi mở ứng dụng và chọn quét ảnh từ thư viện.'; return; }
    const blob = await new Promise(r => c.toBlob(r, 'image/png'));
    st.textContent = 'Lưu ảnh xong, mở MoMo, ZaloPay hoặc app ngân hàng, chọn Quét QR rồi chọn ảnh từ thư viện.';
    const s2 = document.createElement('span'); st.after(s2); s2.className = 'note';
    await saveFile('moi-ca-phe-mam-hieu' + (am ? '-' + am : '') + '.png', blob, s2);
  };
  if (location.hash === '#moi-ca-phe') setTimeout(() => $('#moi-ca-phe', v)?.scrollIntoView({ block: 'start' }), 80);
};
document.addEventListener('click', e => { const a = e.target.closest('[data-scroll]'); if (!a) return; e.preventDefault(); if (tab !== 'gioi-thieu' && a.dataset.t !== 'gioi-thieu') go('gioi-thieu'); setTimeout(() => document.getElementById(a.dataset.scroll)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 90); });

/* ================= VÒNG 9: CHÂN DUNG BS. PHÚC, PHƯƠNG TRÌNH, BẢN ĐỒ BỆNH ================= */
/* Toàn bộ chữ ở đây là lời người biên tập tóm lại, không chép nguyên văn; mỗi mục dẫn mã đoạn và mốc video để nghe lời gốc. */
const srcLink = async code => {
  let ix = null; try { ix = await libIndex(); } catch (e) {}
  const x = ix && ix.ex.find(e => e.c === code), base = ytBase(code.slice(0, 4));
  const moc = x && x.moc ? x.moc.split(/[–;,]| và /)[0].trim() : '';
  return { t: x ? x.t : '', moc, href: base && moc && /^\d/.test(moc) ? base + '&t=' + secs(moc) + 's' : base };
};
const fillSrc = async box => {
  for (const a of box.querySelectorAll('[data-src]')) {
    const s = await srcLink(a.dataset.src);
    a.innerHTML = `<a class="play sm" href="${esc(s.href || '#')}" target="_blank" rel="noopener">▶ Số ${esc(a.dataset.src.slice(0, 4).replace(/^0+/, ''))}${s.moc ? ', ' + esc(s.moc) : ''}</a> <button class="lnk sm" data-read="${esc(a.dataset.src)}" title="${esc(s.t)}">Đọc đoạn</button>`;
  }
};
const SRC = (...cs) => `<span class="srcs">${cs.map(c => `<span data-src="${c}"></span>`).join(' ')}</span>`;

/* ---------- Ngã rẽ nghề nghiệp ---------- */
const TURNS = [
  { k: 'dongy', n: 'Đông y', y: 'Thời sinh viên', d: 'Mơ làm bác sĩ Đông y: thấm văn hoá làng quê, mê triết học phương Đông; châm cứu năm thứ ba, bốc thuốc năm thứ năm thấy mình làm hiệu quả hơn bạn bè.', why: 'Đông y mênh mông và khó; ông muốn đi vào tận gốc tế bào, phân tử nên chuyển sang Tây y. Ở số 1 ông nói gọn hơn: muốn mang hơi thở của y học hiện đại đến người bệnh.', src: ['0001-CD02', '0139-CD01'] },
  { k: 'san', n: 'Sản khoa', y: 'Thời sinh viên', d: 'Thích trẻ con, đỡ đẻ nhiều, định theo sản khoa.', why: 'Sợ và ám ảnh việc phá thai, nhất là thai lớn, điều bác sĩ sản khoa khó tránh, nên bỏ hướng này.', src: ['0001-CD02', '0139-CD01'] },
  { k: 'ngoai', n: 'Ngoại khoa', y: 'Sau khi ra trường', d: 'Làm bác sĩ ngoại khoa tiêu hoá rồi tiết niệu; mổ được dạ dày, đại tràng, sỏi mật.', why: 'Số 1: chỉ mổ xẻ thì khó áp dụng kỹ thuật mới, chờ bệnh ra triệu chứng thì đã muộn. Số 139: ngoại khoa dần giống “người thợ khéo tay”, ông muốn nhìn sâu vào bản chất cơ thể.', src: ['0001-CD02', '0028-CD01', '0139-CD01'] },
  { k: 'cdha', n: 'Chẩn đoán hình ảnh', y: 'Khoảng năm 2000 về sau', d: 'Thành bác sĩ X-quang, chẩn đoán hình ảnh và can thiệp: dùng “con mắt thần” để thấy bệnh khi chưa có triệu chứng; làm các ca dẫn lưu áp xe gan qua da đầu tiên những năm 2001–2002.', why: 'Ở số 1 ông nói thấy “trọn vẹn” với nghề này. Vẫn tự gọi mình là “bác sĩ X-quang hạng ba”.', src: ['0001-CD02', '0027-CD03', '0081-CD01'] },
  { k: 'goc', n: 'Quay về nền tảng', y: 'Năm 2000 và 2012–2013', d: 'Năm 2000, một người bạn Úc dự báo bệnh mạn tính, ung thư sẽ tăng ở Đông Nam Á; ông bắt đầu học lại nền tảng ăn uống, sinh hoạt. Cuối 2012 sang 2013, chính sức khoẻ ông suy sụp vì làm quá sức và chỉ nhìn chuyên môn theo kiểu “thị trường hình ống”.', why: 'Từ đó chuyển từ chỉ lo mổ giỏi, chẩn đoán ca khó sang tìm gốc rễ bệnh tật: ăn uống, ngủ, làm việc, kiến thức y khoa toàn diện.', src: ['0094-CD02', '0102-CD02'] },
  { k: 'kenh', n: 'Bước ra khỏi cổng bệnh viện', y: 'Từ 16/3/2024', d: 'Mở kênh YouTube sau khoảng 13 năm ấp ủ, theo ý của Edison (1903): thầy thuốc tương lai hướng dẫn người ta chăm sóc cơ thể thay vì chỉ kê đơn. Gọi đó là “viên thuốc kiến thức”.', why: 'Đến số 140 ông tóm lại: trước đây đi từ trên xuống (chữa khi bệnh đã tới cơ quan), bây giờ đi từ dưới lên (phòng từ ăn uống, lối sống ở cấp phân tử).', src: ['0001-CD01', '0139-CD01', '0140-CD02'] },
  { k: 'binh', n: 'Bình bệnh án trên sóng', y: 'Từ năm 2026', d: 'Mở chuyên mục “Sức khoẻ của bạn”: chọn một hồ sơ khán giả gửi về, viết bản nhận xét sức khoẻ toàn diện rồi phân tích trên sóng. Trước đó ông thử hơn 30 bản với người không quen và hỏi lại người thân của họ.', why: 'Ông ví chương trình như học lâm sàng: chủ đề chính là lý thuyết, giao lưu khán giả là đi buồng bệnh, “Sức khoẻ của bạn” là bình bệnh án. Thiếu một tầng thì không thành người thầy thuốc.', src: ['0143-CD06', '0124-XN02'] }
];
const COMPARE = [
  ['Vì sao rẽ khỏi ngoại khoa', 'Lý do kỹ thuật: mổ xẻ khó áp dụng máy móc mới; cần “con mắt thần” để thấy bệnh trước khi có triệu chứng.', 'Thêm tầng triết lý: Tây y đi từ vi thể ra đại thể, Đông y từ vũ trụ ra con người; ngoại khoa giống người thợ khéo tay, ông muốn nhìn vào bản chất.', ['0001-CD02'], ['0139-CD01']],
  ['Mục tiêu của kênh', 'Câu của Edison: thầy thuốc tương lai không chỉ kê đơn; người bác sĩ phải “bước ra khỏi cổng bệnh viện” mang kiến thức đến người dân.', 'Phòng bệnh từ gốc theo bốn cấp độ phân tử, tế bào, cơ quan, thể trạng; “trước tôi đi từ trên xuống, bây giờ đi từ dưới lên”.', ['0001-CD01'], ['0140-MH08', '0140-CD02']],
  ['Với đồng nghiệp', 'Ba hạng mức bác sĩ và bốn phẩm chất người thầy thuốc: trái tim mẹ hiền, bộ não nhà khoa học, bàn tay nghệ nhân, tâm hồn nghệ sĩ.', 'Khác nhau ở tư duy, không phải bác sĩ ngoài kia sai; khi bệnh đã tới cơ quan thì phải theo bác sĩ, theo thuốc.', ['0001-CD04', '0001-CD05'], ['0140-CD02']],
  ['Thực phẩm chức năng, vi chất', 'Số đầu chưa bàn tới.', 'Số 100 kể từng tẩy chay thực phẩm chức năng nhiều năm, coi là trò lừa vì chưa hiểu; nay chủ trương hiểu để dùng đúng chỗ thiếu, như NAC ở số 140.', [], ['0100-CD03', '0139-CD05']],
  ['Đông y còn lại gì', 'Kể là thế mạnh thời sinh viên: châm cứu, bấm huyệt hiệu quả.', 'Điều giữ lại: “chỉ có người bệnh chứ không có căn bệnh”, nhìn con người toàn thể; ông nhắc lại khi kể bài học chữa người bệnh, không chỉ chữa bệnh.', ['0001-CD02'], ['0139-CD01', '0113-CD01']],
  ['Tự nhìn mình', '“Trọn vẹn” với nghề chẩn đoán hình ảnh.', 'Tự nhận xuất thân nông dân, không học hàm học vị, “bác sĩ X-quang hạng ba”; việc bây giờ là giúp người khác phòng bệnh từ ăn uống, lối sống.', ['0001-CD02'], ['0140-CD02', '0116-CD02']]
];

/* ---------- Dòng thời gian (theo lời bác sĩ kể, năm có khi là ước) ---------- */
const LIFE = [
  ['Lúc chào đời', 'tho', 'Con thứ ba, thiếu ăn từ trong bụng mẹ', 'Bố đã già, mẹ tàn tật; một tháng tuổi bị sặc nước cháo, ngừng thở, bố ôm chạy qua cánh đồng tìm nhà thương và cú xóc làm đường thở thông lại.', '0102-CD03'],
  ['Tuổi thơ', 'tho', 'Làng quê Sóc Sơn thời bao cấp', 'Khảo gạo, gạo mậu dịch, xe guột; chăn bò năm bảy, tám tuổi; nhiều lần ốm nặng.', '0114-CD01'],
  ['Khoảng 6 tuổi', 'tho', 'Bỏ đường từ năm sáu tuổi', 'Sau chuyện răng sún và chiếc kìm nhổ răng, cậu bé tự bỏ ăn đường.', '0099-CD03'],
  ['Lớp 3, lớp 4', 'tho', 'Ba lần “từ cõi chết trở về”', 'Viêm cầu thận cấp, viêm gan, rồi pellagra (thiếu B3): da rộp, tiêu chảy gần 6 tháng, trí nhớ sa sút, nghỉ học một năm.', '0114-CD02'],
  ['1985', 'hoc', 'Giải học sinh giỏi toán thành phố', 'Phần thưởng quý nhất là chiếc cặp nhựa.', '0062-CD02'],
  ['1986', 'hoc', 'Năm Đổi mới, nghèo và đau dạ dày', 'Mùa hè lên Tây Bắc gom rơm, gỗ làm nấm, mộc nhĩ; ngày 22/11/1986 lội sông xuống Hà Nội học trồng nấm.', '0089-CD03'],
  ['Thời phổ thông', 'tho', 'Mơ thành nhà khoa học, nghỉ hè đi kiếm tiền', 'Nhà chỉ có bữa thịt đêm 30 Tết. Cậu học trò mơ thành nhà khoa học, nhà toán học, nhà văn, nhạc sĩ, và tranh thủ nghỉ hè xuống Hà Nội, đi các tỉnh kiếm tiền nuôi cả nhà.', '0143-CD02'],
  ['Vào Đại học Y Hà Nội', 'hoc', '“Phúc gầy” 41 kg, rồi 39 kg', 'Cao khoảng 1,72 m mà nặng 41 kg; ăn suất cơm trường y nửa năm còn 39 kg. Thời sinh viên ba lần xuất huyết tiêu hoá.', '0092-CD02'],
  ['Thời sinh viên', 'suc', 'GS. Vũ Văn Đính xoá viện phí', 'Nằm Hồi sức cấp cứu Bạch Mai vì xuất huyết dạ dày mà không có tiền đóng viện phí theo quy định mới; GS. Vũ Văn Đính bảo không có lý do gì bắt cậu sinh viên này đóng. Bài học ông giữ: cứu người là trên hết, người trong ngành phải bảo vệ lấy nhau.', '0143-CD02'],
  ['Thời sinh viên', 'hoc', 'Mê Đông y, châm cứu, đỡ đẻ', 'Năm thứ ba châm cứu, năm thứ năm bốc thuốc; định theo Đông y, rồi sản khoa.', '0139-CD01'],
  ['Thời sinh viên', 'hoc', 'Mối tình đầu và phép “bắt mạch tình yêu”', 'Chuyện vui: vừa học xong bài tai biến mạch máu não, cậu sinh viên tưởng cô bạn ngả vào mình là bị “phải gió”. Về sau ông kết luận phụ nữ yêu bằng cả tấm lòng, không đo được bằng nhịp tim.', '0143-CD08'],
  ['Học xong', 'nghe', 'Bố mẹ mong con về làm bác sĩ trạm xá', 'Bố mẹ sợ con đi xa là “mất con”, mong con về trạm xá xã hay bệnh viện huyện. Ông kể để nói về tâm thế luôn đau đáu quê hương của thế hệ tha hương.', '0143-CD07'],
  ['Ra trường', 'nghe', 'Bạn bè đi làm trình dược viên', 'Nhiều bác sĩ trẻ không xin được việc ở bệnh viện; thực phẩm chức năng bắt đầu nở rộ và ông tẩy chay nó nhiều năm.', '0100-CD03'],
  ['Những năm đầu đi làm', 'nghe', 'Bác sĩ ngoại khoa tiêu hoá, tiết niệu', 'Mổ dạ dày, đại tràng, sỏi mật; khoảng hai năm sau thì chuyển hướng.', '0028-CD01'],
  ['Khoảng năm 2000', 'nghe', 'Sang chẩn đoán hình ảnh, làm website bệnh viện', 'Cùng một kỹ sư tin học dựng website bệnh viện khi Internet còn rất mới; bắt đầu chữa bệnh nhân bằng can thiệp, chủ trương không nhận phong bì.', '0062-CD01'],
  ['Năm 2000', 'hoc', 'Gia sư “trông như thợ sửa tivi”', 'Đi xe cuốc, quần bò vá, nhận dạy hai cháu lớp 12 yếu Văn, Toán; mấy tuần đầu chỉ kể vũ trụ, thơ, triết học, rồi giao bài tập rất nghiêm. Hai bác giảng viên đại học phản đối, hai cháu vẫn chọn học “chú Phúc”, về sau thi đỗ và được học bổng.', '0143-CD04'],
  ['2000', 're', 'Tiếng sáo bên Hồ Tây', 'Người bạn Úc nghe “Việt Nam quê hương tôi” rồi cảnh báo bệnh mạn tính sẽ tăng ở Đông Nam Á; ông bắt đầu học lại nền tảng ăn uống, sinh hoạt.', '0094-CD02'],
  ['2001–2002', 'nghe', 'Ca dẫn lưu áp xe gan qua da đầu tiên', 'Chiếc kim tự chế và hàng nghìn ca áp xe gan sau đó.', '0027-CD03'],
  ['Những năm làm siêu âm', 'nghe', 'Siêu âm cho nhóm phẫu thuật tạo hình', 'Tham gia từ thời kỳ đầu, khảo sát mạch máu trước mổ. Ông thấy nhiều phụ nữ chịu đau để đẹp trong mắt người khác, trong khi hỏi riêng thì người chồng không hề muốn vợ làm.', '0143-CD09'],
  ['2003', 'nghe', 'SARS và hai tuần cách ly', 'Ở trong bệnh viện, ăn cơm được đưa lên bằng cái sào.', '0050-CD01'],
  ['Từ 2007', 'suc', 'Đau khớp gối', 'Đau khớp từ 2007; về sau gần như hết đau lục cục.', '0079-CD02'],
  ['Cuối 2012 – 2013', 're', 'Sức khoẻ suy sụp, tóc rụng từng mảng', 'Ngoài 30 tuổi làm quá sức, ăn sai, chỉ nhìn chuyên môn hẹp; từ đây học y khoa toàn diện. Sau 2014–2015 tóc mọc dày trở lại.', '0102-CD02'],
  ['Một thời kỳ', 'suc', 'Từ 85 kg về lại', 'Từng trên 85 kg, gan nhiễm mỡ; về sau ăn một bữa mỗi ngày, thở 4-7-8 để dễ ngủ (trải nghiệm riêng, không phải khuyến cáo chung).', '0124-CD01'],
  ['Khoảng 2011', 'kenh', 'Ấp ủ làm kênh', 'Ý định làm kênh “thai nghén” từ khoảng 13 năm trước số đầu tiên.', '0001-CD01'],
  ['Đại dịch COVID-19', 'nghe', 'Khám bệnh nhân COVID từ những ngày đầu', 'Phòng xét nghiệm COVID ngay cửa phòng làm việc; ông kể không từ chối bệnh nhân nào.', '0006-CD01'],
  ['2023', 'kenh', 'Trại hè STEAM', 'Tự xây khẩu phần ăn cho các cháu và thấy trẻ thay đổi.', '0100-CD02'],
  ['16/3/2024', 'kenh', 'Số 1 lên sóng', 'Tuyên ngôn “bước ra khỏi cổng bệnh viện”.', '0001-CD01'],
  ['12/2024', 'kenh', 'Nút bạc 100.000 người theo dõi', 'Ê-kíp lần đầu xuất hiện trên sóng.', '0043-CD01'],
  ['7/2/2026', 'kenh', 'Số 100: cam kết 10 năm', 'Kênh không bán sản phẩm, không nhận quảng cáo; chương trình dài dần từ 40 phút lên hơn bốn tiếng.', '0100-CD01'],
  ['Trước khi mở chuyên mục', 'kenh', 'Hơn 30 bản nhận xét thử nghiệm', 'Trước khi có chuyên mục “Sức khoẻ của bạn”, ông viết gần 35 bản nhận xét sức khoẻ toàn diện cho người không quen, rồi hỏi lại vợ chồng, con cái, bạn bè họ để kiểm chứng.', '0143-CD06'],
  ['14/11/2026', 're', 'Số 140: “đi từ dưới lên”', 'Tóm lại ngã rẽ tư duy: từ chữa ở cấp cơ quan sang phòng từ cấp phân tử.', '0140-CD02'],
  ['5/12/2026', 'kenh', 'Số 143: bị chê “lôi toán lý hoá vào”', 'Có người chê bác sĩ đem toán, hoá, sinh, văn vào nói sức khoẻ. Ông giữ quan điểm sức khoẻ toàn diện phải đi từ nhiều môn và nên dạy từ mẫu giáo, tiểu học; hạnh phúc là bữa trưa 12 quả trứng cùng ê-kíp.', '0143-CD05'],
  ['Thời phổ thông', 'tho', 'Thầy cô và “niệu liệu pháp”', 'Thời học phổ thông, ông thấy có thầy cô uống nước tiểu theo phong trào lúc đó. Kể lại để nói về một thời thiếu hiểu biết và nhắc tuyệt đối không bắt chước.', '0144-CD03'],
  ['12/12/2026', 'kenh', 'Số 144: “tôi không kê đơn”', 'Ông nhắc bác sĩ không kê đơn, không điều trị qua kênh; viên thuốc quan trọng nhất là kiến thức của chính người bệnh. Trẻ cần được gieo ước mơ, thần tượng; quan niệm “bác sĩ chỉ cần nói y khoa” là sai.', '0144-CD02']
];
const LIFECAT = { tho: ['Tuổi thơ', '#c98a2b'], hoc: ['Học hành', '#3a7bd5'], nghe: ['Nghề y', '#0F8A5F'], re: ['Ngã rẽ', '#c0392b'], suc: ['Sức khoẻ bản thân', '#8e44ad'], kenh: ['Kênh và chương trình', '#16a085'] };
let pdView = { turn: 'binh', cat: '' };
const vPortrait = async v => {
  const T = TURNS.find(x => x.k === pdView.turn) || TURNS[5];
  const n = TURNS.length, Wd = 760, step = (Wd - 180) / (n - 1);
  const nodes = TURNS.map((x, i) => { const cx = 90 + i * step, cy = i % 2 ? 120 : 60; return { ...x, cx, cy }; });
  const path = nodes.map((p, i) => (i ? 'L' : 'M') + p.cx + ' ' + p.cy).join(' ');
  const items = LIFE.filter(x => !pdView.cat || x[1] === pdView.cat);
  v.innerHTML = `<h1>Chân dung Bs. Phúc qua lời ông kể</h1>
   <p class="lede">Tổng hợp từ các đoạn bác sĩ tự kể trên chương trình. Chữ trên trang là lời người biên tập tóm lại; bấm ▶ để nghe đúng lời gốc trên YouTube. Mốc năm theo lời kể, có chỗ là ước.</p>
   <div class="card"><h3>Các ngã rẽ nghề nghiệp</h3><p class="note">Bấm vào từng chặng để xem vì sao ông rẽ.</p>
    <div class="tmwrap"><svg class="turnmap" viewBox="0 0 ${Wd} 175" role="img" aria-label="Con đường nghề của bác sĩ qua ${n} chặng">
     <path d="${path}" fill="none" stroke="var(--line)" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/>
     ${nodes.map((p, i) => `<g class="tnode ${p.k === T.k ? 'on' : ''}" data-turn="${p.k}" tabindex="0" role="button" aria-label="${esc(p.n)}"><circle cx="${p.cx}" cy="${p.cy}" r="${p.k === T.k ? 19 : 15}"/><text x="${p.cx}" y="${p.cy + 5}" text-anchor="middle" class="tnum">${i + 1}</text><text x="${p.cx}" y="${i % 2 ? p.cy + 38 : p.cy - 26}" text-anchor="middle" class="tlab">${esc(p.n)}</text></g>`).join('')}
    </svg></div>
    <div class="turnbox"><p class="note" style="margin:0">${esc(T.y)}</p><h3 style="margin:2px 0 6px">${esc(T.n)}</h3><p>${esc(T.d)}</p><p><b>Vì sao rẽ:</b> ${esc(T.why)}</p>${SRC(...T.src)}</div>
   </div>
   <div class="card"><h3>Số 1 và số 139–140: cùng một người, hai cách kể</h3><p class="note">Số 1 (16/3/2024) là lời tự giới thiệu. Gần ba năm sau, ở số 139 và 140, ông kể lại con đường ấy kỹ hơn và gọi tên sự thay đổi trong tư duy.</p>
    <div class="cmpwrap"><table class="cmp"><thead><tr><th>Chủ đề</th><th>Số 1 nói</th><th>Các số sau nói</th></tr></thead><tbody>${COMPARE.map(([h, a, b, sa, sb]) => `<tr><th>${esc(h)}</th><td>${esc(a)}${sa.length ? SRC(...sa) : ''}</td><td>${esc(b)}${SRC(...sb)}</td></tr>`).join('')}</tbody></table></div>
    <div class="flip"><div><b>Trước: đi từ trên xuống</b><span>Chẩn đoán, mổ, can thiệp khi bệnh đã ở cơ quan.</span></div><div class="arr" aria-hidden="true">→</div><div><b>Nay: đi từ dưới lên</b><span>Ăn uống, lối sống, bổ sung đúng chỗ thiếu từ cấp phân tử.</span></div></div>
    <p class="note">Mô phỏng liên quan: <button class="lnk" data-simgo="capdo">Năm cấp độ bệnh</button> · <button class="lnk" data-simgo="goctudo">Ba tuyến chống gốc tự do</button></p>
   </div>
   <div class="card"><h3>Dòng thời gian cuộc đời</h3>
    <div class="chips">${[['', 'Tất cả']].concat(Object.entries(LIFECAT).map(([k, [n]]) => [k, n])).map(([k, n]) => `<button class="chip ${pdView.cat === k ? 'on' : ''}" data-lc="${k}">${k ? `<i class="dot" style="background:${LIFECAT[k][1]}"></i>` : ''}${esc(n)}</button>`).join('')}</div>
    <ol class="life">${items.map(([y, c, t, d, code]) => `<li style="--lc:${LIFECAT[c][1]}"><div class="ly">${esc(y)}</div><div class="lb"><span class="lk">${esc(LIFECAT[c][0])}</span><b>${esc(t)}</b><p>${esc(d)}</p>${SRC(code)}</div></li>`).join('')}</ol>
    <p class="note">Còn ${KB ? '' : ''}nhiều câu chuyện khác trong mục Thư viện, chuyên mục “Cuộc đời bác sĩ” (khoảng 300 đoạn).</p>
   </div>`;
  v.querySelectorAll('[data-turn]').forEach(g => { const f = () => { pdView.turn = g.dataset.turn; vPortrait(v); }; g.onclick = f; g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } }; });
  v.querySelectorAll('[data-lc]').forEach(b => b.onclick = () => { pdView.cat = b.dataset.lc; vPortrait(v); });
  v.querySelectorAll('[data-simgo]').forEach(b => b.onclick = () => openSim(b.dataset.simgo));
  fillSrc(v);
};

/* ---------- Phương trình ---------- */
const plotSVG = o => {
  const W = 560, Hh = 300, l = 48, r = 14, t = 16, b = 36, w = W - l - r, h = Hh - t - b;
  const X = x => l + (x - o.x0) / (o.x1 - o.x0) * w, Y = y => t + h - (y - o.y0) / (o.y1 - o.y0) * h, cl = y => Math.max(o.y0 - (o.y1 - o.y0) * .05, Math.min(o.y1 + (o.y1 - o.y0) * .05, y));
  const tk = (a, z, n) => Array.from({ length: n + 1 }, (_, i) => a + (z - a) * i / n);
  const fx = v => Math.abs(v) >= 100 ? Math.round(v) : Math.round(v * 100) / 100;
  let s = `<svg viewBox="0 0 ${W} ${Hh}" class="eqplot" role="img" aria-label="${esc(o.aria || 'Đồ thị')}">`;
  tk(o.y0, o.y1, 4).forEach(y => { s += `<line x1="${l}" x2="${W - r}" y1="${Y(y)}" y2="${Y(y)}" class="gl"/><text x="${l - 6}" y="${Y(y) + 4}" text-anchor="end" class="tk">${fx(y).toLocaleString('vi-VN')}</text>`; });
  tk(o.x0, o.x1, 5).forEach(x => { s += `<text x="${X(x)}" y="${Hh - b + 16}" text-anchor="middle" class="tk">${fx(x).toLocaleString('vi-VN')}</text>`; });
  s += `<line x1="${l}" x2="${l}" y1="${t}" y2="${t + h}" class="ax"/><line x1="${l}" x2="${W - r}" y1="${t + h}" y2="${t + h}" class="ax"/>`;
  if (o.x0 < 0 && o.x1 > 0) s += `<line x1="${X(0)}" x2="${X(0)}" y1="${t}" y2="${t + h}" class="ax"/>`;
  if (o.y0 < 0 && o.y1 > 0) s += `<line x1="${l}" x2="${W - r}" y1="${Y(0)}" y2="${Y(0)}" class="ax"/>`;
  (o.marks || []).forEach(m => { s += `<line x1="${X(m.x)}" x2="${X(m.x)}" y1="${t}" y2="${t + h}" class="mk"/><text x="${X(m.x) + 4}" y="${t + 12}" class="mkt">${esc(m.t)}</text>`; });
  (o.hl || []).forEach(m => { s += `<line x1="${l}" x2="${W - r}" y1="${Y(m.y)}" y2="${Y(m.y)}" class="mk"/><text x="${W - r - 4}" y="${Y(m.y) - 4}" text-anchor="end" class="mkt">${esc(m.t)}</text>`; });
  (o.curves || []).forEach((c, ci) => {
    let d = '', pen = false; const N = c.n || 240;
    for (let i = 0; i <= N; i++) { let px, py; if (c.p) { const u = c.t0 + (c.t1 - c.t0) * i / N; [px, py] = c.p(u); } else { px = o.x0 + (o.x1 - o.x0) * i / N; py = c.f(px); }
      if (!isFinite(py) || py == null) { pen = false; continue; } d += (pen ? 'L' : 'M') + X(px).toFixed(1) + ' ' + Y(cl(py)).toFixed(1); pen = true; }
    s += `<path d="${d}" class="cv c${ci}" ${c.dash ? 'stroke-dasharray="6 5"' : ''}/>`;
  });
  (o.pts || []).forEach(p => { s += `<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="4.5" class="pt"/>${p[2] ? `<text x="${X(p[0]) + 7}" y="${Y(p[1]) - 7}" class="mkt">${esc(p[2])}</text>` : ''}`; });
  s += `<text x="${l}" y="${t - 4}" class="axl">${esc(o.yl || '')}</text><text x="${W - r}" y="${Hh - 4}" text-anchor="end" class="axl">${esc(o.xl || '')}</text></svg>`;
  return s;
};
const fnum = (v, d = 2) => (Math.round(v * 10 ** d) / 10 ** d).toLocaleString('vi-VN');
/* mỗi phương trình: tham số [id, nhãn, min, max, bước, mặc định], vẽ(p) trả về {svg, read}, nguồn, lời bác sĩ dùng, ghi chú biên tập */
const EQS = [
  { id: 'mm', g: 'Sinh hoá', n: 'Michaelis – Menten', f: 'v = V<sub>max</sub>·[S] / (K<sub>m</sub> + [S])', src: ['0113-TO01'], use: 'Tốc độ phản ứng enzyme tăng theo cơ chất rồi chững lại ở V<sub>max</sub>. Bác sĩ dùng để nói: thêm mãi một thứ đến một mức thì không tăng nữa, cần hài hoà thân, tâm, trí.', note: 'K<sub>m</sub> là nồng độ cơ chất cho tốc độ bằng nửa V<sub>max</sub>. Phương trình công bố năm 1913.', ps: [['vm', 'V<sub>max</sub>', 10, 100, 1, 60], ['km', 'K<sub>m</sub>', 1, 50, 1, 10]],
    draw: p => ({ svg: plotSVG({ x0: 0, x1: 100, y0: 0, y1: 110, xl: 'nồng độ cơ chất [S]', yl: 'tốc độ v', curves: [{ f: s => p.vm * s / (p.km + s) }], hl: [{ y: p.vm, t: 'Vmax' }, { y: p.vm / 2, t: '½ Vmax' }], marks: [{ x: p.km, t: 'Km' }] }), read: `Ở [S] = K<sub>m</sub> = ${p.km}, tốc độ đạt ${fnum(p.vm / 2, 1)}, đúng nửa V<sub>max</sub>. Gấp đôi [S] từ 50 lên 100 chỉ tăng thêm ${fnum(p.vm * 100 / (p.km + 100) - p.vm * 50 / (p.km + 50), 1)}.` }) },
  { id: 'logi', g: 'Vi chất', n: 'Hàm logistic: điểm rơi axit folic', f: 'P(t) = K / (1 + A·e<sup>−rt</sup>)', src: ['0111-TO02'], use: 'Mức folat tăng hình chữ S, cần khoảng ba tháng mới “bão hoà”, nên phải bắt đầu trước khi định có thai.', note: 'WHO, CDC khuyên bắt đầu ít nhất một tháng trước khi thụ thai; sớm hơn là hợp lý. Điểm uốn của đường logistic ở K/2.', ps: [['r', 'Tốc độ r (mỗi tháng)', .5, 4, .1, 1.8], ['a', 'Hệ số A', 2, 60, 1, 20]],
    draw: p => { const f = t => 100 / (1 + p.a * Math.exp(-p.r * t)); const t90 = Math.log(p.a * 9) / p.r; return { svg: plotSVG({ x0: 0, x1: 6, y0: 0, y1: 110, xl: 'tháng', yl: '% mức bão hoà', curves: [{ f }], hl: [{ y: 90, t: '90%' }, { y: 50, t: 'điểm uốn K/2' }], marks: [{ x: Math.min(6, t90), t: '90%' }] }), read: `Với tham số này, cần khoảng <b>${fnum(t90, 1)} tháng</b> để đạt 90% mức bão hoà.` }; } },
  { id: 'decay', g: 'Vi chất', n: 'Phân huỷ hàm mũ (vitamin B2 dưới ánh sáng)', f: 'C(t) = C<sub>0</sub>·e<sup>−kt</sup>', src: ['0113-TO02', '0116-TO03'], use: 'Vitamin B2 để ngoài sáng mất rất nhanh lúc đầu rồi chậm dần, khác hẳn đường thẳng đi xuống. Ở số 116 cùng dạng hàm dùng cho lectin khi nấu bằng nồi áp suất.', note: 'Thời gian bán huỷ t½ = ln2 / k. Đường thẳng nét đứt để so sánh.', ps: [['k', 'Hằng số k (mỗi giờ)', .05, 2, .05, .5]],
    draw: p => ({ svg: plotSVG({ x0: 0, x1: 8, y0: 0, y1: 105, xl: 'giờ', yl: '% còn lại', curves: [{ f: t => 100 * Math.exp(-p.k * t) }, { f: t => 100 - 100 * p.k / 2 * t, dash: 1 }], marks: [{ x: Math.min(8, Math.LN2 / p.k), t: 't½' }] }), read: `Thời gian bán huỷ t½ = ln2 / k = <b>${fnum(Math.LN2 / p.k, 1)} giờ</b>. Sau 2 giờ còn ${fnum(100 * Math.exp(-p.k * 2), 0)}%.` }) },
  { id: 'nad', g: 'Tuổi tác', n: 'NAD⁺ và CoQ10 giảm theo tuổi', f: 'C(t) = C<sub>min</sub> + C<sub>0</sub>·e<sup>−k(t−20)</sup>, t ≥ 20', src: ['0138-TO01', '0137-TO01'], use: 'Đỉnh quanh tuổi 20 rồi giảm dần, tiệm cận mức tối thiểu. Các chấm là số liệu CoQ10 bác sĩ đưa ở số 137 (20 tuổi 100%, 40 tuổi 75%, 45 tuổi 65%, 80 tuổi 42%).', note: 'Mô hình minh hoạ; mức giảm khác nhau theo người, theo cơ quan. Số liệu CoQ10 gần nghiên cứu Kalén 1989 trên cơ tim. Chưa tổ chức y khoa nào khuyến cáo bổ sung CoQ10 đại trà từ 40 tuổi.', ps: [['k', 'Tốc độ giảm k', .005, .06, .001, .0144], ['m', 'Mức tối thiểu Cmin (%)', 0, 40, 1, 0]],
    draw: p => { const f = t => t < 20 ? null : p.m + (100 - p.m) * Math.exp(-p.k * (t - 20)); return { svg: plotSVG({ x0: 0, x1: 90, y0: 0, y1: 110, xl: 'tuổi', yl: '% so với tuổi 20', curves: [{ f }], pts: [[0, 70, 'sơ sinh 70%'], [20, 100], [40, 75], [45, 65], [80, 42]], marks: [{ x: 20, t: 'đỉnh' }] }), read: `Tuổi 50 còn khoảng <b>${fnum(f(50), 0)}%</b>, tuổi 70 còn ${fnum(f(70), 0)}%. Với k = 0,0144 đường cong đi gần đúng qua các chấm số liệu.` }; } },
  { id: 'dog', g: 'Tuổi tác', n: 'Tuổi chó quy ra tuổi người', f: 'Tuổi người = 16·ln(tuổi chó) + 31', src: ['0139-TO01', '0139-TO02'], use: 'Thay cho mẹo “nhân 7”, công thức theo đồng hồ methyl hoá ADN. Bác sĩ tự tính lại chó 16 tuổi: 16·ln16 + 31 ≈ 75.', note: 'Công thức của nhóm Đại học California San Diego (2020), làm trên chó Labrador. Đường nét đứt là “nhân 7”.', ps: [['d', 'Tuổi chó', 1, 18, 1, 16]],
    draw: p => ({ svg: plotSVG({ x0: 0.5, x1: 18, y0: 0, y1: 130, xl: 'tuổi chó', yl: 'tuổi người', curves: [{ f: x => 16 * Math.log(x) + 31 }, { f: x => 7 * x, dash: 1 }], pts: [[p.d, 16 * Math.log(p.d) + 31, fnum(16 * Math.log(p.d) + 31, 0) + ' tuổi']] }), read: `Chó ${p.d} tuổi tương đương người <b>${fnum(16 * Math.log(p.d) + 31, 0)} tuổi</b> (mẹo nhân 7 cho ${p.d * 7}).` }) },
  { id: 'wf', g: 'Thần kinh, cảm nhận', n: 'Định luật Weber – Fechner', f: 'S = k·ln(I / I<sub>0</sub>)', src: ['0120-TO01'], use: 'Cảm nhận tăng theo logarit của kích thích: lúc đầu thêm một chút đã thấy rõ, càng về sau thêm nhiều mới thấy khác. Bác sĩ gán các đoạn đồ thị cho các mức thiền như một ẩn dụ.', note: 'Weber 1834, Fechner 1860. Đạo hàm 1/I nên đồ thị dốc nhất khi I nhỏ.', ps: [['k', 'Hệ số k', .5, 3, .1, 1]],
    draw: p => ({ svg: plotSVG({ x0: 1, x1: 100, y0: 0, y1: 14, xl: 'cường độ kích thích I (I₀ = 1)', yl: 'cảm nhận S', curves: [{ f: i => p.k * Math.log(i) }] }), read: `Từ I = 1 lên 10, cảm nhận tăng ${fnum(p.k * Math.log(10), 1)}; từ 10 lên 100 (gấp mười lần nhiều hơn) cũng chỉ tăng thêm ${fnum(p.k * Math.log(10), 1)}.` }) },
  { id: 'ou', g: 'Cân bằng nội môi', n: 'Ornstein – Uhlenbeck: “dắt chó đi dạo”', f: 'dX = θ(μ − X)dt + σ·dW', src: ['0114-TO03', '0114-TO04'], use: 'Cơ thể luôn kéo một chỉ số về điểm cân bằng μ như người dắt chó: chó chạy lung tung (nhiễu σ) nhưng dây kéo về (θ). Thiếu chất kéo dài làm chính điểm μ tụt xuống.', note: 'θ là hằng số; lực kéo tỉ lệ với khoảng cách tới μ, không có lực đẩy ra khi lại gần. Đường đi được mô phỏng ngẫu nhiên, mỗi lần mỗi khác.', ps: [['th', 'Lực kéo θ', .1, 3, .1, 1], ['sg', 'Nhiễu σ', 0, 2, .1, .6], ['mu', 'Điểm cân bằng μ', -2, 2, .1, 0]],
    draw: p => { let x = 2, seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-9)) * Math.cos(2 * Math.PI * rnd()); const pts = []; const dt = .02; for (let i = 0; i <= 500; i++) { pts.push([i * dt, x]); x += p.th * (p.mu - x) * dt + p.sg * Math.sqrt(dt) * gs(); } const sd = p.sg / Math.sqrt(2 * p.th); return { svg: plotSVG({ x0: 0, x1: 10, y0: -4, y1: 4, xl: 'thời gian', yl: 'chỉ số X', curves: [{ p: u => pts[Math.round(u)], t0: 0, t1: 500, n: 500 }], hl: [{ y: p.mu, t: 'μ' }, { y: p.mu + 2 * sd, t: 'μ + 2 độ lệch' }, { y: p.mu - 2 * sd, t: '' }] }), read: `Độ dao động lâu dài quanh μ khoảng ±${fnum(2 * sd, 2)} (2 độ lệch chuẩn = 2σ/√(2θ)). Kéo mạnh hơn (θ lớn) thì chỉ số về cân bằng nhanh hơn và dao động hẹp hơn.` }; } },
  { id: 'sig', g: 'Ăn uống', n: 'Ngưỡng chịu lectin (hàm sigma)', f: 'P(L) = 1 / (1 + e<sup>−k(L − L₀)</sup>)', src: ['0116-TO02'], use: 'Mỗi người có một ngưỡng L₀: dưới ngưỡng là vùng an toàn, quanh ngưỡng là vùng phơi nhiễm, vượt xa là vùng “bùng nổ” triệu chứng.', note: 'Mô hình minh hoạ, chưa có số liệu L₀, k thật. Khi L = 0, P không bằng 0 mà bằng 1/(1 + e^(kL₀)).', ps: [['l0', 'Ngưỡng L₀', 1, 9, .1, 5], ['k', 'Độ dốc k', .3, 4, .1, 1.5]],
    draw: p => ({ svg: plotSVG({ x0: 0, x1: 10, y0: 0, y1: 1.05, xl: 'lượng lectin L', yl: 'khả năng có triệu chứng', curves: [{ f: L => 1 / (1 + Math.exp(-p.k * (L - p.l0))) }], marks: [{ x: p.l0, t: 'L₀' }], hl: [{ y: .5, t: '½' }] }), read: `Ở L = L₀ = ${fnum(p.l0, 1)}, khả năng là 50%. Giảm lượng ăn xuống ${fnum(Math.max(0, p.l0 - 2), 1)} thì còn ${fnum(100 / (1 + Math.exp(2 * p.k)), 0)}%.` }) },
  { id: 'vent', g: 'Hơi thở', n: 'Thông khí phế nang: thở chậm, sâu', f: 'V<sub>A</sub> = f·(V<sub>T</sub> − V<sub>D</sub>), với f·V<sub>T</sub> = 6 lít/phút', src: ['0117-TO01'], use: 'Cùng 6 lít khí mỗi phút: thở 30 nhịp thì chỉ khoảng 25% tới phế nang, thở 10 nhịp thì khoảng 75%, vì mỗi nhịp mất 150 ml ở khoảng chết (khí quản, phế quản).', note: 'Phép tính đúng với V<sub>D</sub> ≈ 0,15 lít. “Hiệu suất” là tỉ lệ thông khí phế nang trên thông khí phút, không có nghĩa mô nhận gấp ba oxy.', ps: [['f', 'Số nhịp thở mỗi phút', 4, 30, 1, 10], ['vd', 'Khoảng chết V<sub>D</sub> (ml)', 100, 250, 10, 150]],
    draw: p => { const e = f => Math.max(0, 1 - f * p.vd / 6000) * 100; return { svg: plotSVG({ x0: 4, x1: 30, y0: 0, y1: 100, xl: 'nhịp thở mỗi phút', yl: '% khí tới phế nang', curves: [{ f: e }], pts: [[p.f, e(p.f), fnum(e(p.f), 0) + '%']] }), read: `${p.f} nhịp mỗi phút: mỗi nhịp ${fnum(6000 / p.f, 0)} ml, trong đó ${p.vd} ml nằm ở khoảng chết; khí tới phế nang <b>${fnum(6 * e(p.f) / 100, 2)} lít/phút</b> (${fnum(e(p.f), 0)}%).` }; } },
  { id: 'heart', g: 'Toán vui', n: 'Phương trình trái tim', f: 'r = a(1 − sin θ) và x² − |x|y + y² = 3/2', src: ['0077-TO03', '0092-TO01', '0077-TO02'], use: 'Bác sĩ dùng toạ độ cực và một biến thể của elip để vẽ trái tim, kể chuyện học toán như một món quà.', note: 'Đường r = a(1 − sin θ) là đường cardioid (dựng ngược). Đường thứ hai là elip x² − xy + y² = 3/2 đối xứng qua trục tung.', ps: [['a', 'Bán kính a', .5, 2, .1, 1]],
    draw: p => ({ svg: plotSVG({ x0: -3, x1: 3, y0: -3, y1: 2, xl: 'x', yl: 'y', curves: [{ p: u => [p.a * (1 - Math.sin(u)) * Math.cos(u), p.a * (1 - Math.sin(u)) * Math.sin(u)], t0: 0, t1: 2 * Math.PI, n: 360 }, { p: u => { const s = Math.sign(Math.cos(u)) || 1, c = Math.cos(u), sn = Math.sin(u), rr = Math.sqrt(1.5 / (1 - Math.abs(c) * sn + 0 * s)); return [rr * c * .8, rr * sn * .8 - .2]; }, t0: 0, t1: 2 * Math.PI, n: 360, dash: 1 }] }), read: 'Đường liền: cardioid r = a(1 − sin θ). Đường nét đứt: x² − |x|y + y² = 3/2 (đã thu nhỏ để vẽ chung).' }) },
  { id: 'taylor', g: 'Toán vui', n: 'Chuỗi Taylor: “xem bói” giá trị tương lai', f: 'e<sup>x</sup> ≈ 1 + x + x²/2! + … + x<sup>n</sup>/n!', src: ['0101-TO03', '0103-TO01', '0111-TO01'], use: 'Biết giá trị và các đạo hàm ở hiện tại thì xấp xỉ được tương lai gần; càng nhiều số hạng càng sát, càng xa hiện tại càng lệch (phần dư Lagrange). Bác sĩ dùng để nói về giá củ khoai, huyết áp tương lai và chuỗi phản ứng của vitamin nhóm B.', note: 'Đường liền là eˣ thật, đường nét đứt là đa thức Taylor bậc n quanh 0.', ps: [['n', 'Số bậc n', 0, 8, 1, 2]],
    draw: p => { const T = x => { let s = 0, t = 1; for (let k = 0; k <= p.n; k++) { if (k) t *= x / k; s += t; } return s; }; return { svg: plotSVG({ x0: -3, x1: 3, y0: -2, y1: 20, xl: 'x', yl: 'y', curves: [{ f: Math.exp }, { f: T, dash: 1 }] }), read: `Tại x = 2: eˣ = ${fnum(Math.exp(2), 3)}, bậc ${p.n} cho ${fnum(T(2), 3)} (lệch ${fnum(Math.abs(Math.exp(2) - T(2)), 3)}).` }; } },
  { id: 'fourier', g: 'Toán vui', n: 'Chuỗi Fourier: sóng vuông từ các sóng sin', f: 'f(t) = (4/π)·Σ sin((2k−1)t)/(2k−1)', src: ['0108-TO02', '0114-TO02'], use: 'Một nhịp phức tạp (như nhịp cortisol, nhịp sinh học) ghép lại từ nhiều sóng đơn giản với các hệ số khác nhau.', note: 'Hiện tượng Gibbs: chỗ nhảy bậc luôn vọt khoảng 9% dù thêm bao nhiêu số hạng.', ps: [['n', 'Số sóng ghép', 1, 25, 1, 3]],
    draw: p => { const f = t => { let s = 0; for (let k = 1; k <= p.n; k++) s += Math.sin((2 * k - 1) * t) / (2 * k - 1); return 4 / Math.PI * s; }; return { svg: plotSVG({ x0: 0, x1: 2 * Math.PI, y0: -1.4, y1: 1.4, xl: 't', yl: 'f(t)', curves: [{ f: t => Math.sin(t) >= 0 ? 1 : -1, dash: 1 }, { f, n: 400 }] }), read: `Ghép ${p.n} sóng sin. Thêm sóng thì đường gần sóng vuông hơn.` }; } },
  { id: 'hand', g: 'Toán vui', n: 'Bài toán bắt tay và quy mô nhóm', f: 'R(n) = n(n − 1) / 2', src: ['0126-TO01'], use: 'Số mối quan hệ trong nhóm tăng nhanh hơn số người nhiều; bác sĩ dùng để nói về quy mô nhóm làm việc, nhóm bạn.', note: 'Tăng theo bình phương: gấp đôi số người thì số cặp gần gấp bốn.', ps: [['n', 'Số người n', 2, 30, 1, 8]],
    draw: p => ({ svg: plotSVG({ x0: 2, x1: 30, y0: 0, y1: 440, xl: 'số người', yl: 'số cặp quan hệ', curves: [{ f: n => n * (n - 1) / 2 }], pts: [[p.n, p.n * (p.n - 1) / 2, String(p.n * (p.n - 1) / 2)]] }), read: `${p.n} người có <b>${p.n * (p.n - 1) / 2}</b> cặp quan hệ.` }) },
  { id: 'bmi', g: 'Cơ thể', n: 'BMI của Quetelet', f: 'BMI = cân nặng (kg) / chiều cao (m)²', src: ['0127-TO01'], use: 'Chỉ số khối cơ thể chia cho bình phương chiều cao. Bác sĩ giải thích vì sao lại là bình phương và giới hạn của chỉ số.', note: 'Ngưỡng châu Á: 18,5 – 22,9 bình thường, từ 23 thừa cân, từ 25 béo phì. BMI không phân biệt cơ với mỡ.', ps: [['h', 'Chiều cao (cm)', 140, 195, 1, 165], ['w', 'Cân nặng (kg)', 35, 120, 1, 62]],
    draw: p => { const b = p.w / (p.h / 100) ** 2, h = p.h / 100; return { svg: plotSVG({ x0: 35, x1: 120, y0: 10, y1: 45, xl: 'cân nặng (kg) ở chiều cao đã chọn', yl: 'BMI', curves: [{ f: w => w / h / h }], hl: [{ y: 18.5, t: '18,5' }, { y: 23, t: '23' }, { y: 25, t: '25' }], pts: [[p.w, b, fnum(b, 1)]] }), read: `BMI = ${p.w} / ${fnum(h, 2)}² = <b>${fnum(b, 1)}</b>: ${b < 18.5 ? 'thiếu cân' : b < 23 ? 'bình thường (châu Á)' : b < 25 ? 'thừa cân (châu Á)' : 'béo phì (châu Á)'}.` }; } },
  { id: 'ell', g: 'Cơ thể', n: 'Thể tích túi mật, tuyến tiền liệt (ellipsoid)', f: 'V = (π/6)·a·b·c', src: ['0052-TO01', '0119-TO01'], use: 'Bác sĩ siêu âm đo ba chiều rồi dùng công thức khối elip để tính thể tích túi mật, tuyến tiền liệt.', note: 'Phương trình mặt ellipsoid là x²/a² + y²/b² + z²/c² = 1 (bậc hai). Ở đây a, b, c là ba đường kính. Túi mật bình thường y văn ghi khoảng 30 – 60 ml.', ps: [['a', 'Đường kính a (cm)', 1, 10, .1, 8], ['b', 'Đường kính b (cm)', 1, 6, .1, 3.5], ['c', 'Đường kính c (cm)', 1, 6, .1, 3.5]],
    draw: p => { const V = Math.PI / 6 * p.a * p.b * p.c; return { svg: plotSVG({ x0: 1, x1: 10, y0: 0, y1: 200, xl: 'đường kính a (cm), giữ b, c', yl: 'thể tích (ml)', curves: [{ f: a => Math.PI / 6 * a * p.b * p.c }], pts: [[p.a, V, fnum(V, 0) + ' ml']], hl: [{ y: 30, t: '30 ml' }, { y: 60, t: '60 ml' }] }), read: `V = π/6 × ${fnum(p.a, 1)} × ${fnum(p.b, 1)} × ${fnum(p.c, 1)} ≈ <b>${fnum(V, 0)} ml</b>.` }; } },
  { id: 'kelly', g: 'Đời sống', n: 'Công thức Kelly: đầu tư không bị lừa', f: 'f* = p − (1 − p) / b', src: ['0128-TO02'], use: 'Tỉ lệ vốn nên đặt khi biết xác suất thắng p và tỉ lệ ăn b; kỳ vọng âm thì không nên chơi. Bác sĩ dùng để cảnh báo các lời mời đầu tư “lãi chắc”.', note: 'Đường cong là tốc độ tăng vốn dài hạn theo tỉ lệ đặt; vượt quá f* thì tăng chậm lại rồi âm.', ps: [['p', 'Xác suất thắng p', .3, .8, .01, .55], ['b', 'Tỉ lệ ăn b', .5, 3, .1, 1]],
    draw: p => { const fs = p.p - (1 - p.p) / p.b, g = f => p.p * Math.log(1 + p.b * f) + (1 - p.p) * Math.log(1 - f); return { svg: plotSVG({ x0: 0, x1: .95, y0: -.3, y1: .3, xl: 'tỉ lệ vốn đặt mỗi lần', yl: 'tăng trưởng dài hạn', curves: [{ f: g }], marks: fs > 0 ? [{ x: fs, t: 'f*' }] : [] }), read: fs > 0 ? `Tỉ lệ tối ưu f* = <b>${fnum(fs * 100, 0)}%</b> vốn mỗi lần.` : 'Kỳ vọng âm hoặc bằng 0: <b>không nên tham gia</b>, đặt càng nhiều càng thua.' }; } }
];
(window.HK_EQS_THEM || []).forEach(f => { try { EQS.push(...f({ plotSVG, fnum, esc })); } catch (e) { console.warn('Phương trình bổ sung lỗi', e); } });
let eqView = { id: 'mm', p: {} };
const vEquations = v => {
  if (window.__eqDeep) { if (EQS.find(x => x.id === window.__eqDeep)) eqView.id = window.__eqDeep; window.__eqDeep = null; }
  const e = EQS.find(x => x.id === eqView.id) || EQS[0], P = eqView.p[e.id] || (eqView.p[e.id] = Object.fromEntries(e.ps.map(q => [q[0], q[5]])));
  const groups = [...new Set(EQS.map(x => x.g))];
  v.innerHTML = `<h1>Phương trình bác sĩ nhắc tới</h1>
   <p class="lede">${EQS.length} phương trình và công thức xuất hiện trên chương trình, vẽ thành đồ thị kéo thả được. Mỗi mục ghi bác sĩ dùng nó để nói gì, kèm ghi chú đối chiếu của người biên tập.</p>
   <div class="eqgrid"><nav class="eqlist" aria-label="Danh sách phương trình">${groups.map(g => `<p class="eqg">${esc(g)}</p>${EQS.filter(x => x.g === g).map(x => `<button class="eqi ${x.id === e.id ? 'on' : ''}" data-eq="${x.id}">${esc(x.n)}</button>`).join('')}`).join('')}</nav>
    <div class="card eqcard"><h2 style="margin:0 0 4px">${esc(e.n)}</h2><p class="eqf">${e.f}</p>
     <div class="eqctl">${e.ps.map(([id, lb, mn, mx, st]) => `<label class="eqr"><span>${lb}: <b id="eqo-${id}">${fnum(P[id], 3)}</b></span><input type="range" data-ep="${id}" min="${mn}" max="${mx}" step="${st}" value="${P[id]}"></label>`).join('')}${e.id === 'ou' ? '<button class="btn ghost sm" id="eqre">Chạy lại đường đi</button>' : ''}</div>
     <div id="eqplot"></div><p class="eqread" id="eqread"></p>
     <p><b>Bác sĩ dùng để nói:</b> ${e.use}</p><p class="note"><b>Ghi chú biên tập:</b> ${e.note}</p>${SRC(...e.src)}</div></div>`;
  let seedBump = 0;
  const redraw = () => { const r = e.draw(P, seedBump); $('#eqplot', v).innerHTML = r.svg; $('#eqread', v).innerHTML = r.read; };
  v.querySelectorAll('[data-ep]').forEach(i => i.oninput = () => { P[i.dataset.ep] = +i.value; $('#eqo-' + i.dataset.ep, v).textContent = fnum(+i.value, 3); redraw(); });
  v.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { eqView.id = b.dataset.eq; try { history.replaceState(null, '', '#phuong-trinh/' + eqView.id); } catch (e) {} vEquations(v); if (innerWidth < 760) $('.eqcard', v)?.scrollIntoView({ block: 'start' }); });
  const re = $('#eqre', v); if (re) re.onclick = () => { P.mu = P.mu + 1e-9 * Math.random(); EQS.find(x => x.id === 'ou')._s = (EQS.find(x => x.id === 'ou')._s || 7) + 13; redraw(); };
  redraw(); fillSrc(v);
};

/* ---------- Bản đồ liên quan giữa các yếu tố bệnh tật ---------- */
let MX = null, mxView = { a: null, b: null, mode: 'lift' };
const vMatrix = async v => {
  v.innerHTML = '<h1>Bản đồ liên quan bệnh tật</h1><p class="loading">Đang dựng bản đồ…</p>';
  try { MX = MX || await (await fetch('data/matrix.json')).json(); } catch (e) { v.innerHTML = '<h1>Bản đồ liên quan bệnh tật</h1><div class="alert r">Chưa nạp được dữ liệu bản đồ.</div>'; return; }
  const F = MX.f, K = F.map(x => x[0]), N = MX.n, C = MX.cnt;
  const pr = (a, b) => MX.pair[a + '|' + b] || MX.pair[b + '|' + a] || [];
  const lift = (a, b) => { const n = pr(a, b).length; return C[a] && C[b] ? n * N / (C[a] * C[b]) : 0; };
  const val = (a, b) => mxView.mode === 'n' ? pr(a, b).length : lift(a, b);
  const mxv = Math.max(...K.flatMap(a => K.filter(b => b !== a).map(b => val(a, b))));
  const col = x => { const t = Math.min(1, x / (mxView.mode === 'n' ? mxv : Math.min(mxv, 4))); return `color-mix(in srgb, var(--g) ${Math.round(t * 85)}%, var(--panel))`; };
  const name = k => F.find(x => x[0] === k)[1];
  const focus = mxView.a, rel = focus ? K.filter(b => b !== focus).map(b => [b, pr(focus, b).length, lift(focus, b)]).sort((x, y) => y[mxView.mode === 'n' ? 1 : 2] - x[mxView.mode === 'n' ? 1 : 2]) : [];
  const cell = mxView.a && mxView.b ? pr(mxView.a, mxView.b) : [];
  v.innerHTML = `<h1>Bản đồ liên quan bệnh tật</h1>
   <p class="lede">Máy đếm trong ${N.toLocaleString('vi-VN')} đoạn trích của ${KB.episodes.length} số phát sóng: hai yếu tố được bác sĩ nhắc cùng nhau trong một đoạn bao nhiêu lần. Ô càng đậm là càng hay đi cùng nhau. Bấm một ô để xem các đoạn bác sĩ nói về cả hai.</p>
   <div class="alert o">Đây là mức <b>cùng được nhắc</b> trên chương trình, không phải bằng chứng nguyên nhân – kết quả. Đếm tự động theo từ khoá nên có thể sót hoặc lẫn.</div>
   <div class="row" style="margin:8px 0"><div class="seg" role="tablist"><button class="${mxView.mode === 'lift' ? 'on' : ''}" data-mm="lift">Độ gắn (đã trừ yếu tố phổ biến)</button><button class="${mxView.mode === 'n' ? 'on' : ''}" data-mm="n">Số đoạn nhắc cùng</button></div></div>
   <div class="mxwrap"><table class="mxt" aria-label="Ma trận liên quan"><thead><tr><th></th>${K.map(k => `<th class="vh" title="${esc(name(k))}"><span>${esc(name(k))}</span></th>`).join('')}</tr></thead><tbody>
    ${K.map(a => `<tr><th class="rh ${focus === a ? 'on' : ''}" data-mxa="${a}">${esc(name(a))} <small>${C[a]}</small></th>${K.map(b => a === b ? '<td class="dg"></td>' : `<td data-mxc="${a}|${b}" class="${mxView.a === a && mxView.b === b ? 'sel' : ''}" style="background:${col(val(a, b))}" title="${esc(name(a))} × ${esc(name(b))}: ${pr(a, b).length} đoạn, độ gắn ${fnum(lift(a, b), 2)}"></td>`).join('')}</tr>`).join('')}
   </tbody></table></div>
   <p class="note">Độ gắn = số đoạn nhắc cùng × tổng số đoạn ÷ (số đoạn có yếu tố A × số đoạn có yếu tố B). Lớn hơn 1 nghĩa là hai yếu tố đi cùng nhau nhiều hơn mức ngẫu nhiên. Số nhỏ cạnh tên là số đoạn nhắc tới yếu tố đó.</p>
   ${focus ? `<div class="card"><h3>${esc(name(focus))} hay đi cùng</h3><div class="mxbars">${rel.slice(0, 8).map(([b, n, l]) => `<button class="mxbar" data-mxc="${focus}|${b}"><span>${esc(name(b))}</span><i style="width:${Math.round(100 * (mxView.mode === 'n' ? n / rel[0][1] : l / rel[0][2]))}%"></i><b>${mxView.mode === 'n' ? n + ' đoạn' : '×' + fnum(l, 1)}</b></button>`).join('')}</div></div>` : '<p class="note">Bấm tên một yếu tố ở cột trái để xem nó hay đi cùng những yếu tố nào.</p>'}
   ${cell.length ? `<div class="card" id="mxcell"><h3>${esc(name(mxView.a))} × ${esc(name(mxView.b))}: ${cell.length} đoạn</h3><ul class="mxlist">${cell.slice(0, 40).map(c => { const [t, m] = MX.ex[c] || ['', '']; const base = ytBase(c.slice(0, 4)), mm = (m || '').split(/[–;,]/)[0].trim(); return `<li><span class="code">${esc(c)}</span> <b>${esc(t)}</b> ${base && /^\d/.test(mm) ? `<a class="play sm" href="${esc(base + '&t=' + secs(mm) + 's')}" target="_blank" rel="noopener">▶ ${esc(mm)}</a>` : ''} <button class="lnk sm" data-read="${esc(c)}">Đọc</button></li>`; }).join('')}</ul>${cell.length > 40 ? `<p class="note">Hiện 40 trên ${cell.length} đoạn.</p>` : ''}</div>` : ''}`;
  v.querySelectorAll('[data-mm]').forEach(b => b.onclick = () => { mxView.mode = b.dataset.mm; vMatrix(v); });
  v.querySelectorAll('[data-mxa]').forEach(b => b.onclick = () => { mxView.a = b.dataset.mxa; mxView.b = null; vMatrix(v); });
  v.querySelectorAll('[data-mxc]').forEach(b => b.onclick = () => { const [a, c] = b.dataset.mxc.split('|'); mxView.a = a; mxView.b = c; vMatrix(v).then(() => $('#mxcell')?.scrollIntoView({ block: 'start', behavior: 'smooth' })); });
};

/* ================= Bản 13: GIÁO DỤC QUA LỜI BS. PHÚC (05/12/2026) =================
   Chữ trên trang là lời người biên tập tóm lại từ các đoạn bác sĩ kể; bấm ▶ để nghe đúng lời gốc. */
(() => { if (document.getElementById('edu-css')) return; const s = document.createElement('style'); s.id = 'edu-css'; s.textContent = `
.edugrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(17em,1fr));gap:12px;margin:10px 0}
.educ{border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:var(--panel)}
.educ h4{margin:0 0 4px;font-size:16px}.educ p{margin:4px 0;font-size:15px}
.educ .flag{display:inline-block;font-size:12px;font-weight:700;color:#fff;background:var(--g);border-radius:20px;padding:1px 9px;margin-bottom:4px}
.edunote{border-left:4px solid var(--o);padding:6px 10px;margin:6px 0;font-size:14px;background:var(--chip);border-radius:0 10px 10px 0}
.eduidea{margin:0;padding-left:20px}.eduidea li{margin:10px 0}.eduidea li p{margin:3px 0}
.edutoc{gap:6px;margin:6px 0 10px}.edutoc .chip{text-decoration:none}`; document.head.appendChild(s); })();

const EDU_LIFECAT = { hoc: ['Cậu học trò', '#c98a2b'], gs: ['Gia sư thời sinh viên', '#3a7bd5'], lop: ['Đứng lớp', '#0F8A5F'], nha: ['Dạy con, dạy cháu', '#8e44ad'], ythay: ['Thầy của bác sĩ trẻ', '#c0392b'] };
/* [mốc, nhóm, tiêu đề, tóm tắt của người biên tập, mã đoạn] */
const EDU_LIFE = [
  ['Cấp 1', 'hoc', 'Lời cô giáo và cái giá của “học sinh giỏi nhất trường”', 'Một câu khen của cô giáo cấp một khiến cậu bé phấn đấu suốt những năm phổ thông, trở thành học sinh giỏi nhất trường; nhưng ông kể tuổi thơ đã phải trả giá vì quá căng thẳng, nếu được quay lại sẽ sống là chính mình nhiều hơn.', '0013-CD02'],
  ['1985', 'hoc', 'Chiếc cặp nhựa phần thưởng học sinh giỏi toán', 'Phần thưởng học sinh giỏi toán thành phố năm 1985 là một chiếc cặp nhựa, quý đến mức không dám dùng.', '0062-CD02'],
  ['Phổ thông', 'hoc', 'Đêm chép sách và chuyến đạp xe trong mưa rét', 'Mượn thầy cuốn sách toán có nguyên lý Dirichlet, cậu học trò thức gần trắng đêm chép cho xong rồi đạp xe trong mưa rét để trả đúng hẹn: bài học giữ chữ tín với thầy.', '0099-CD01'],
  ['Lớp 10', 'hoc', 'Học lớp 10 đã dạy ôn thi đại học cho anh chị', 'Các anh chị lớp 11, 12 trong xã đến nhà nhờ cậu học trò lớp 10 dạy ôn thi đại học. Từ đó ông rút ra: một trong những cách học tốt nhất là đi dạy người khác, và khi hỏi thi thì hỏi điều mình chưa biết.', '0088-CD02'],
  ['Sinh viên Y', 'gs', 'Đi gia sư để kiếm sống: bài văn tả mẹ', 'Ông nói mình “không thích làm thầy” nhưng ra Hà Nội học Y phải đi gia sư để sống. Cậu học trò ghét môn văn được hướng dẫn tả mẹ qua hình ảnh con sông Hồng bên nhà: giáo dục phải xuất phát từ đời sống thật.', '0075-VH02'],
  ['Sinh viên Y', 'gs', 'Dạy trung tâm ôn thi đại học, “dạy toán hay mà làm thơ cũng hay”', 'Một học trò cũ viết rằng thời sinh viên ông dạy toán rất hay, lại giỏi văn; ông đáp các môn ấy bổ trợ cho nghề y, và “thiếu kiến thức cũng là một căn bệnh”.', '0039-KG01'],
  ['Sinh viên Y', 'gs', 'Ba câu chuyện cho hai học trò nhà giàu', 'Gia sư cho hai cháu nhà giàu, ông dạy bằng ba câu chuyện: chép sách trả thầy, anh em nhà Wright nhìn đàn ngỗng bay, con đại bàng lớn lên trong chuồng gà.', '0099-VH01'],
  ['Sinh viên Y', 'gs', 'Chiếc máy tính “bằng một ngôi nhà”', 'Thấy người gia sư trẻ đọc tiểu sử Bill Gates khi chờ học trò giải bài, ông chủ nhà tặng một chiếc máy tính có ổ cứng, đáng giá gần bằng một ngôi nhà ở Hà Nội thời đó.', '0099-CD02'],
  ['Năm thứ tư', 'lop', 'Đứng lớp giúp ở vùng núi: 103 cái quần, mỗi cái 97 nghìn', 'Đứng lớp thay cô giáo vùng cao, ông bắt đầu từ bài toán tính tiền hàng cho mẹ để học sinh lớp 7 tự tìm ra hằng đẳng thức a² − b² = (a + b)(a − b) và nhẩm 103 × 97.', '0075-TO01'],
  ['Năm thứ tư', 'lop', 'Con suối dẫn tới con sông Ngàn Phố', 'Học sinh lớp 4 miền núi chưa thấy sông nên không hiểu “con đò”. Ông đi từ con suối các em lội qua mỗi ngày tới dòng sông và chuyến đò đi xa: giáo dục là truyền cảm hứng.', '0075-VH03'],
  ['Làm bố', 'nha', 'Bài văn tả “con mèo sắt”', 'Đứa con nuôi ở thành phố chưa từng thấy con mèo nên tả con mèo sắt và bị một điểm vì lạc đề. Ông đặt câu hỏi: sao bắt trẻ tả thứ trẻ chưa được sờ, được chơi cùng?', '0098-CD04'],
  ['Làm bố', 'nha', 'Ngôi nhà đồ chơi nhỏ và phép cộng không cần dạy', 'Thay vì mua đồ chơi đắt tiền, ông chơi cùng con gái với ngôi nhà nhỏ và vài con thú bằng đầu ngón tay; các phép cộng trong phạm vi 10 đến qua câu chuyện sinh nhật, mua quà.', '0098-CD05'],
  ['Nghề y', 'ythay', 'Lớp chẩn đoán hình ảnh: không “há miệng chờ sung”', 'Dạy bác sĩ trẻ, ông rất nghiêm: giao ban bằng ca khó hôm trước, trình bày từ mô học tới điều trị, tự tìm tài liệu mới và kiểm tra độ tin cậy của nguồn.', '0117-CD02'],
  ['Nghề y', 'ythay', 'Dạy – học và ba chữ T: tay, tâm, trí', 'Mỗi bài học có ba mục tiêu: tay (làm được gì), tâm (chia sẻ được gì với người khác), trí (rút ra điều gì cho mình); đọc xong thì viết tay lại để nhớ lâu.', '0135-VH01']
];
/* giáo dục ở các nước qua lời kể */
const EDU_WORLD = [
  { f: 'Thuỵ Điển', t: 'Buổi học đầu tiên của lớp 1', d: 'Ông xin dự buổi học đầu năm của lớp 1: một giáo sư kể chuyện con chuột đi tìm “thủ phạm” bãi phân rơi trúng đầu, rồi mới dạy chữ, sau đó trao quyền chủ động cho học sinh.', c: ['0075-CD03'] },
  { f: 'Thuỵ Điển, Đan Mạch', t: 'Lớp 4 học dãy số tự nhiên', d: 'Ông kể một lớp 4 được để thảo luận cả những câu hỏi tưởng như “ngớ ngẩn” về thứ tự các số, đối lập với lối nhồi công thức và chạy theo thành tích mà ông cho là triệt tiêu sáng tạo.', c: ['0085-CD01'] },
  { f: 'Phương Tây và Đông Á', t: '“Giáo dục hạnh phúc” và chữ dictator', d: 'Ở cùng hai gia đình Thuỵ Điển có con đi học, ông gọi giáo dục Bắc Âu, Hà Lan, Phần Lan… là “giáo dục hạnh phúc”, còn Việt Nam, Trung Quốc, Nhật Bản, Hàn Quốc nặng học thuộc lòng: chữ dictator vừa là đọc chép chính tả, vừa là áp đặt.', c: ['0098-GD01'] },
  { f: 'Mỹ', t: 'Học trước: lợi thế đảo chiều ở lớp 3, lớp 4', d: 'Ông dẫn một nghiên cứu ở Mỹ (theo lời kể là 175 gia đình): trẻ được dạy chữ, dạy toán sớm từ mẫu giáo lúc đầu vượt trội, nhưng đến lớp 3, lớp 4 thì nhóm được chơi, học đúng tuổi lại vượt lên.', c: ['0098-GD02'], n: 'Bác sĩ không nêu tên nghiên cứu nên người biên tập chưa đối chiếu được con số 175 gia đình. Hiện tượng lợi thế học sớm “phai dần” sau vài năm (fade-out) có được ghi nhận trong nhiều nghiên cứu giáo dục, nhưng mức độ và nguyên nhân vẫn còn tranh luận.' },
  { f: 'Trung Quốc, Nhật Bản, Hàn Quốc, Singapore', t: 'Học để “cắt cỏ” hay học để thành nhà khoa học', d: 'Ông cho rằng phương Tây dạy dễ nếu chỉ cần học để làm việc phổ thông, nhưng con đường thành nhà khoa học ở đâu cũng rất khó; Trung Quốc, Nhật Bản, Hàn Quốc, Singapore áp lực học rất lớn và trình độ học sinh cao.', c: ['0079-VH01'], n: 'Quan điểm cá nhân về giáo dục. So sánh “toán lớp 11–12 phương Tây bằng lớp 6–7 Việt Nam” là khái quát hoá (ghi chú biên tập của Thư viện).' },
  { f: 'Nhật Bản', t: 'Truyện tranh “Khi tế bào làm việc” và chiếc ghế trên xe buýt', d: 'Ông giới thiệu bộ truyện tranh giúp học sinh Nhật hiểu hệ miễn dịch, và kể người cao tuổi Nhật thường từ chối ghế được nhường: phải có kiến thức thì mới đổi được văn hoá sống.', c: ['0085-AN01', '0033-VH01'] },
  { f: 'Các nước phát triển', t: 'Dạy hồi sức tim phổi từ mẫu giáo', d: 'Trong lộ trình đưa máy sốc điện tới cộng đồng, bước đầu tiên ông đề xuất là dạy hồi sức tim phổi, giáo dục “chuỗi sự sống” ngay từ mẫu giáo.', c: ['0077-YT03'] }
];
/* những ý giáo dục bác sĩ hay nhắc */
const EDU_IDEAS = [
  ['Ba lứa tuổi định hình một con người', 'Trước 7 tuổi cần người mẹ (tình thương), 8–12 tuổi cần người bố (mở ra thế giới), 13–18 tuổi cần cả gia đình và nhà trường định hướng; cha mẹ nên dành đủ thời gian để bữa cơm không thành “ba thứ ngôn ngữ”.', ['0019-GD01', '0019-GD02']],
  ['Đừng vội gắn mác “học dốt”', 'Ngoài bệnh thực thể thần kinh, học kém trước hết do gia đình chưa hiểu con, rồi đến nhà trường, cuối cùng mới là nội lực của trẻ; hãy tìm nguyên nhân trước khi dán nhãn.', ['0078-HD01']],
  ['Học từ đời sống thật', 'Tả mẹ qua dòng sông, tả con vật mình được sờ, đi từ con suối tới con đò: kiến thức phải bắt rễ từ trải nghiệm của chính đứa trẻ.', ['0075-VH02', '0098-CD04', '0075-VH03']],
  ['Trẻ cần được chơi', 'Thế hệ trước học một buổi, chiều về chơi và làm việc nhà; trẻ thành phố nay học cả ngày, thiếu chỗ chơi, áp lực học đường dễ thành trầm cảm.', ['0118-YT01', '0098-GD02']],
  ['Dạy người khác là cách học tốt nhất', 'Người thầy giỏi lên nhờ hỏi thi học trò; muốn nhớ thì giảng lại cho người khác và viết tay ra giấy.', ['0088-CD02', '0135-VH01']],
  ['Gia đình và nhà trường: hai tiêu điểm của một hình elip', 'Ông mượn hình elip để nói đứa trẻ chuyển động quanh hai điểm tựa là gia đình và nhà trường; thiếu một tiêu điểm thì quỹ đạo lệch.', ['0091-TO03']],
  ['Hơi thở, chánh niệm trong trường học', 'Trả lời một bạn lớp 7 muốn học tốt, ông đề xuất dạy thở chậm và sống chú tâm trong trường, thay vì chỉ chạy theo điểm số.', ['0121-YT01', '0121-HD01']],
  ['Muốn học tốt, trước hết chăm thân thể', 'Ông kể tuổi thơ suy dinh dưỡng của mình, khuyên học sinh ăn uống đúng, bớt calo rỗng, ngủ đủ và đọc mỗi ngày.', ['0135-CD01']],
  ['Uốn cây từ thuở còn non', 'Thói quen rèn trước khoảng 10 tuổi sẽ thành tự nhiên, sau đó phải ép mới làm; ông lấy ví dụ dạy con trai đi tiểu ngồi từ nhỏ.', ['0021-VH02'], 'tieungoi']
];
const EDU_KG = [['Cô giáo sinh hoá đưa bài giảng của bác sĩ vào lớp', '0092-KG01'], ['Giáo viên hoá học dùng nội dung chương trình làm tư liệu', '0097-KG02'], ['Cô giáo nghe mỗi video ba lần để truyền cho học trò', '0115-KG01'], ['Hai cô giáo sinh học 74 tuổi lan toả kiến thức vi chất', '0107-KG02'], ['Hai cô giáo dạy toán gắn đời sống: “1 + 1 = 3”', '0087-KG02'], ['Viên thuốc kiến thức được nhân lên qua cô giáo, chị bán gạo', '0140-KG01']];

const vEducation = v => {
  v.innerHTML = `<h1>Giáo dục qua lời Bs. Phúc</h1>
   <p class="lede">Bác sĩ nhiều lần kể chuyện làm gia sư, đứng lớp, dạy con và những lớp học ông thấy ở nước ngoài. Trang này gom các đoạn đó. Chữ trên trang là lời người biên tập tóm lại; bấm ▶ để nghe đúng lời gốc trên YouTube. Đây là trải nghiệm và quan điểm cá nhân của bác sĩ, không phải ý kiến chuyên gia giáo dục.</p>
   <div class="row edutoc"><a class="chip" href="#edu-thay">Người thầy bất đắc dĩ</a><a class="chip" href="#edu-nuoc">Lớp học ở các nước</a><a class="chip" href="#edu-y">Những ý hay nhắc</a><a class="chip" href="#edu-kg">Thầy cô trong khán giả</a></div>
   <div class="card" id="edu-thay"><h3>Người thầy bất đắc dĩ</h3><p class="note">“Tôi không thích làm thầy giáo… nhưng dường như số phận cứ bắt tôi phải làm” (số 75). Từ cậu học trò lớp 10 dạy ôn thi cho anh chị, đến gia sư thời sinh viên và người thầy của các bác sĩ trẻ.</p>
    <div class="chips">${[['', 'Tất cả']].concat(Object.entries(EDU_LIFECAT).map(([k, [n]]) => [k, n])).map(([k, n]) => `<button class="chip ${eduView.cat === k ? 'on' : ''}" data-ec="${k}">${k ? `<i class="dot" style="background:${EDU_LIFECAT[k][1]}"></i>` : ''}${esc(n)}</button>`).join('')}</div>
    <ol class="life">${EDU_LIFE.filter(x => !eduView.cat || x[1] === eduView.cat).map(([y, c, t, d, code]) => `<li style="--lc:${EDU_LIFECAT[c][1]}"><div class="ly">${esc(y)}</div><div class="lb"><span class="lk">${esc(EDU_LIFECAT[c][0])}</span><b>${esc(t)}</b><p>${esc(d)}</p>${SRC(code)}</div></li>`).join('')}</ol>
   </div>
   <div class="card" id="edu-nuoc"><h3>Lớp học ở các nước qua lời kể</h3><p class="note">Những điều bác sĩ tận mắt thấy (Thuỵ Điển, Đan Mạch) hoặc đọc được, đặt cạnh cách học ở Việt Nam.</p>
    <div class="edugrid">${EDU_WORLD.map(x => `<div class="educ"><span class="flag">${esc(x.f)}</span><h4>${esc(x.t)}</h4><p>${esc(x.d)}</p>${x.n ? `<div class="edunote"><b>Ghi chú biên tập.</b> ${esc(x.n)}</div>` : ''}${SRC(...x.c)}</div>`).join('')}</div>
   </div>
   <div class="card" id="edu-y"><h3>Những ý giáo dục bác sĩ hay nhắc</h3>
    <ol class="eduidea">${EDU_IDEAS.map(([h, d, cs, sim]) => `<li><b>${esc(h)}</b><p>${esc(d)}</p>${SRC(...cs)}${sim ? ` <button class="lnk sm" data-simgo="${sim}">Mô phỏng: ${esc(SIMSHORT[sim] || sim)}</button>` : ''}</li>`).join('')}</ol>
    <div class="edunote"><b>Ghi chú biên tập.</b> Mục “ba dấu hiệu nên đưa trẻ đi khám tâm lý” (đái dầm kéo dài, đốt phá, tàn ác với động vật, số 19) là lời khuyên thận trọng hợp lý; y văn hiện nay cho rằng bộ ba này không dự báo chắc chắn hành vi bạo lực về sau, nhưng mỗi dấu hiệu, nhất là tàn ác với động vật, vẫn đáng được chuyên gia đánh giá. ${SRC('0019-GD03')}</div>
   </div>
   <div class="card" id="edu-kg"><h3>Thầy cô trong khán giả</h3><p class="note">Nhiều thầy cô giáo nghe chương trình và đưa kiến thức vào lớp học (tên đã ẩn).</p>
    <ul class="eduidea">${EDU_KG.map(([t, c]) => `<li><b>${esc(t)}</b> ${SRC(c)}</li>`).join('')}</ul>
   </div>`;
  v.querySelectorAll('[data-ec]').forEach(b => b.onclick = () => { eduView.cat = b.dataset.ec; vEducation(v); });
  v.querySelectorAll('[data-simgo]').forEach(b => b.onclick = () => openSim(b.dataset.simgo));
  v.querySelectorAll('.edutoc a').forEach(a => a.onclick = e => { e.preventDefault(); $(a.getAttribute('href'))?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  fillSrc(v);
};
let eduView = { cat: '' };

/* mô phỏng mới (sims_tieungoi.js) và mục hướng dẫn cho tab Giáo dục */
Object.assign(SIMSHORT, { tieungoi: 'Đi tiểu đứng hay ngồi' });
Object.assign(SIMSHORT, { thoatvi: 'Thoát vị đĩa đệm', trandich: 'Đau, tràn dịch khớp gối', muicothe: 'Mùi cơ thể' });
Object.assign(SIMSHORT, { docso: 'Một con số, nhiều cách đọc' });
Object.assign(SIMICON, { docso: 'M8 6h22l10 10v26H8zM30 6v10h10M14 24h14M14 30h10M14 36h8M34 28a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM38 38l5 5' });
Object.assign(SIMICON, { thoatvi: 'M24 10c9 0 16 5 16 12s-7 12-16 12S8 29 8 22s7-12 16-12zM24 18c3 0 5 2 5 4s-2 5-5 9c-3-4-5-7-5-9s2-4 5-4M14 34l-4 8M34 34l4 8', trandich: 'M18 4v14M30 4v14M12 22c0-4 5-6 12-6s12 2 12 6-5 8-12 8-12-4-12-8zM20 30v14M28 30v14M24 20v4', muicothe: 'M6 34c6-3 12-3 18 0s12 3 18 0M12 26c-2-3 2-5 0-8M24 26c-2-3 2-5 0-8M36 26c-2-3 2-5 0-8M10 40h28' });
Object.assign(SIMICON, { tieungoi: 'M18 6a4 4 0 1 0 .1 0M18 12v14M18 26h10v14M12 40h22M30 18c4 2 8 2 12 0M36 22v6' });
Object.assign(SIMSHORT, { krebs: 'Chu trình Krebs', dotmo: 'Hành trình phân tử mỡ', giamcan: 'Giảm cân hay giảm mỡ' });
Object.assign(SIMICON, { krebs: 'M24 8a16 16 0 1 0 .1 0M24 4v8M36 12l-4 5M40 24h-6M12 12l4 5M18 40l3-5M30 40l-3-5', dotmo: 'M10 24a6 6 0 1 0 .1 0M16 24h8M28 18h12v12H28zM34 30v6M30 40h8', giamcan: 'M8 38h32M12 38l3-22h18l3 22M24 16v-6M20 10h8M18 26h12' });
(() => {
  const i = GUIDE2.findIndex(g => g[0] === 'chan-dung'), at = i < 0 ? GUIDE2.length : i + 1;
  GUIDE2.splice(at, 0, ['giao-duc', 'Giáo dục', 'giao-duc', ['Những lần bác sĩ kể chuyện làm gia sư, đứng lớp miền núi, dạy con, và các lớp học ở Thuỵ Điển, Mỹ, Nhật Bản…; mỗi mục có ▶ nghe đúng mốc phút.', 'Phần “Những ý hay nhắc”: ba lứa tuổi, đừng gắn mác học dốt, học từ đời sống, dạy người khác là cách học tốt nhất.', 'Có ghi chú biên tập ở chỗ bác sĩ dẫn nghiên cứu chưa rõ nguồn.']]);
  if (window.MH_PUBLIC) { const t = GUIDE2.find(x => x[0] === 'thu-vien'); if (t) t[3] = ['Vừa nghe vừa đọc: bản chép lời (đã biên tập chỉ mục) của {SO} số, chuyên đề, phản hồi khán giả, Minh hoạ, Hồ sơ ẩn danh; mỗi chương, mỗi đoạn có nút ▶ mở đúng giây trên YouTube.', 'Cẩm nang do người biên soạn viết lại nằm ở mục Cẩm nang của trang gieomamsuckhoe.com; trong Thư viện có nút “Cẩm nang số này ↗”.', '“Thống kê phát sóng”: biểu đồ thời lượng từng số và phân bố.']; }
  if (window.MH_PUBLIC) { const g = GUIDE2.find(x => x[0] === 'ho-so'); if (g) g[3] = g[3].filter(s => !/tư vấn thử/.test(s)).concat(['Điền hồ sơ theo mục của chuyên mục “Sức khoẻ của bạn” rồi bấm “Lưu hồ sơ”; hồ sơ nằm trên máy của bạn, xuất Excel hoặc PDF khi cần gửi bác sĩ.']); }
})();

/* ---------- Khởi động ---------- */
renderTabs(); renderPeople(); try { renderCounter(); } catch (e) {}
loadData().then(render).catch(err => { $('#view').innerHTML = '<div class="alert r">Không mở được bộ tri thức: ' + esc(err.message) + '</div>'; });
(async () => {
  try { sample = await window.claude?.use?.('sample'); } catch (e) { sample = null; }
  try { downloads = await window.claude?.use?.('downloads'); } catch (e) { downloads = null; }
  const s = $('#aistate'); if (s) s.textContent = aiLabel();
})();
}
