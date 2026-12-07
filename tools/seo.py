#!/usr/bin/env python3
"""Chỉ mục cho Google/Facebook: dữ liệu cấu trúc (JSON-LD) + sitemap.xml.

Chạy lại mỗi khi thêm hoặc sửa trang:
    python3 tools/seo.py              # ghi JSON-LD vào các trang + dựng lại sitemap.xml
    python3 tools/seo.py --kiem-tra   # chỉ báo trang nào thiếu thẻ chia sẻ / JSON-LD / sitemap

- Bài viết (bai-viet/*.html): JSON-LD Article lấy từ thẻ <title>, description, og:image, canonical
  và ngày trong dòng chú thích đầu tệp "(dd/mm/yyyy)".
- Trang chủ, Mầm Hiểu, Khán giả: JSON-LD viết sẵn ở dưới (WebSite, WebApplication, CollectionPage).
- Trang đã có khối JSON-LD chứa FAQPage (chuỗi Khán giả hỏi, dựng riêng) được giữ nguyên.
- JSON-LD nằm giữa hai dấu <!-- seo:jsonld --> … <!-- /seo:jsonld --> nên chạy lại không bị nhân đôi.
- sitemap.xml: mọi trang trên + lastmod = ngày commit git gần nhất của tệp (hoặc hôm nay nếu chưa commit).
"""
import html, json, re, subprocess, sys, datetime
from pathlib import Path

GOC = Path(__file__).resolve().parent.parent
TEN_MIEN = 'https://gieomamsuckhoe.com'
TAC_GIA = {'@type': 'Person', 'name': 'Nguyễn Đức Dũng', 'url': TEN_MIEN + '/'}
WEBSITE_ID = TEN_MIEN + '/#website'
MO, DONG = '<!-- seo:jsonld -->', '<!-- /seo:jsonld -->'

TRANG_CO_DINH = {
    'index.html': {
        '@context': 'https://schema.org',
        '@graph': [
            {'@type': 'WebSite', '@id': WEBSITE_ID, 'url': TEN_MIEN + '/', 'name': 'Gieo Mầm Sức Khỏe',
             'alternateName': ['Gieo Mam Suc Khoe', 'gieomamsuckhoe'], 'inLanguage': 'vi',
             'description': 'Hiểu sức khoẻ từ cấp độ tế bào: Thân khoẻ, Tâm an, Trí sáng. Sổ ghi chép cá nhân, '
                            'chỉ mục nghe lại chương trình sức khoẻ của BS. Trần Văn Phúc và ứng dụng Mầm Hiểu.',
             'publisher': TAC_GIA},
        ],
    },
    'mam-hieu/index.html': {
        '@context': 'https://schema.org',
        '@type': 'WebApplication', 'name': 'Mầm Hiểu', 'url': TEN_MIEN + '/mam-hieu/',
        'applicationCategory': 'HealthApplication', 'operatingSystem': 'Web, Android, iOS', 'inLanguage': 'vi',
        'description': 'Sổ tay hiểu vi chất và sức khoẻ gia đình: soi nhãn lọ, lịch uống vi chất, đọc xét nghiệm, '
                       'mô phỏng cơ chế, tra cứu và nghe lại đúng phút. Tổng hợp cá nhân từ kiến thức chương trình '
                       'BS. Trần Văn Phúc; chỉ để tham khảo, không thay bác sĩ.',
        'image': TEN_MIEN + '/img/og/mam-hieu-vien-thuoc-hieu-biet.jpg',
        'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'VND'},
        'author': TAC_GIA, 'isPartOf': {'@id': WEBSITE_ID},
    },
    'khan-gia/index.html': {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage', 'name': 'Khán giả hỏi – Bác sĩ đáp · Tác động thực tế',
        'url': TEN_MIEN + '/khan-gia/', 'inLanguage': 'vi',
        'description': 'Câu hỏi thường gặp gom từ bình luận YouTube (đã ẩn danh) kèm đoạn bác sĩ trả lời đúng phút. '
                       'Trang ghi chép cá nhân, không phải trang chính thức của bác sĩ.',
        'image': TEN_MIEN + '/img/og/khan-gia.jpg',
        'author': TAC_GIA, 'isPartOf': {'@id': WEBSITE_ID},
    },
}


def meta(s, attr, key):
    m = re.search(r'<meta\s+%s="%s"\s+content="([^"]*)"' % (attr, re.escape(key)), s)
    return html.unescape(m.group(1)) if m else ''


def jsonld_bai(path, s):
    title = html.unescape(re.search(r'<title>([^<]*)</title>', s).group(1)).split(' | ')[0].strip()
    m = re.search(r'\((\d{2})/(\d{2})/(\d{4})\)', s[:600])
    ngay = f'{m.group(3)}-{m.group(2)}-{m.group(1)}' if m else datetime.date.today().isoformat()
    url = re.search(r'<link rel="canonical" href="([^"]+)"', s).group(1)
    d = {'@context': 'https://schema.org', '@type': 'Article', 'headline': title[:110],
         'description': meta(s, 'name', 'description'), 'inLanguage': 'vi', 'url': url,
         'mainEntityOfPage': url, 'datePublished': ngay, 'dateModified': ngay,
         'author': TAC_GIA, 'publisher': TAC_GIA, 'isPartOf': {'@id': WEBSITE_ID}}
    img = meta(s, 'property', 'og:image')
    if img:
        d['image'] = img
    return d


def ghi_jsonld(s, d):
    khoi = (MO + '\n<script type="application/ld+json">\n' + json.dumps(d, ensure_ascii=False, indent=1)
            + '\n</script>\n' + DONG)
    if MO in s:
        return re.sub(re.escape(MO) + '.*?' + re.escape(DONG), lambda _: khoi, s, flags=re.S)
    return s.replace('</head>', khoi + '\n</head>', 1)


def ngay_git(p):
    try:
        out = subprocess.run(['git', 'log', '-1', '--format=%cs', '--', str(p)], cwd=GOC,
                             capture_output=True, text=True).stdout.strip()
        if subprocess.run(['git', 'diff', '--quiet', 'HEAD', '--', str(p)], cwd=GOC).returncode:
            return datetime.date.today().isoformat()
        return out or datetime.date.today().isoformat()
    except Exception:
        return datetime.date.today().isoformat()


def ds_trang():
    trang = list(TRANG_CO_DINH)
    trang += sorted(str(p.relative_to(GOC)) for p in (GOC / 'bai-viet').glob('*.html'))
    return trang


def url_cua(rel):
    return TEN_MIEN + '/' + (rel[:-len('index.html')] if rel.endswith('index.html') else rel)


def sitemap():
    dong = ['<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for rel in ds_trang():
        dong.append(f'  <url><loc>{url_cua(rel)}</loc><lastmod>{ngay_git(GOC / rel)}</lastmod></url>')
    dong.append('</urlset>')
    return '\n'.join(dong) + '\n'


def kiem_tra():
    loi = []
    sm = (GOC / 'sitemap.xml').read_text(encoding='utf-8')
    for rel in ds_trang():
        s = (GOC / rel).read_text(encoding='utf-8')
        for k in ('og:title', 'og:description', 'og:image', 'og:url'):
            if f'property="{k}"' not in s:
                loi.append(f'{rel}: thiếu {k}')
        for k in ('name="description"', 'rel="canonical"', 'name="twitter:card"', MO):
            if k not in s:
                loi.append(f'{rel}: thiếu {k}')
        if f'<loc>{url_cua(rel)}</loc>' not in sm:
            loi.append(f'{rel}: chưa có trong sitemap.xml')
    print('\n'.join(loi) if loi else 'Sạch: mọi trang đủ thẻ chia sẻ, JSON-LD và có trong sitemap.')
    return not loi


def main():
    if '--kiem-tra' in sys.argv:
        sys.exit(0 if kiem_tra() else 1)
    for rel in ds_trang():
        p = GOC / rel
        s = p.read_text(encoding='utf-8')
        if rel not in TRANG_CO_DINH and MO in s and '"FAQPage"' in s.split(MO, 1)[1].split(DONG, 1)[0]:
            continue  # trang tự dựng JSON-LD riêng (Article + FAQPage), giữ nguyên
        d = TRANG_CO_DINH.get(rel) or jsonld_bai(p, s)
        moi = ghi_jsonld(s, d)
        if moi != s:
            p.write_text(moi, encoding='utf-8')
            print('JSON-LD:', rel)
    (GOC / 'sitemap.xml').write_text(sitemap(), encoding='utf-8')
    print('Đã dựng lại sitemap.xml')
    kiem_tra()


if __name__ == '__main__':
    main()
