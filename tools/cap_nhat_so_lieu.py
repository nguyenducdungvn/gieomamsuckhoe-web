#!/usr/bin/env python3
"""Cập nhật số liệu giới thiệu trên gieomamsuckhoe.com từ chính dữ liệu Mầm Hiểu.

Chạy sau mỗi lần thay dữ liệu (số mới, mô phỏng mới):
    python3 tools/cap_nhat_so_lieu.py            # ghi data/so-lieu.json và sửa các trang
    python3 tools/cap_nhat_so_lieu.py --kiem-tra  # chỉ báo trang nào đang lệch (thoát mã 1 nếu lệch)

Trong HTML, đánh dấu chỗ cần tự cập nhật bằng:
    <b data-so="so">143</b>                       -> chữ bên trong được thay
    <meta name="description" data-so-mau="... {trich} trích đoạn từ {so} số ..." content="...">
                                                  -> thuộc tính content dựng lại từ mẫu
Các khoá: so, so_moi, ngay_moi, trich, chuyen_muc, mo_phong, phuong_trinh, yeu_to, hoi_dap.
Mọi chữ ghi ra đều chuẩn hoá NFC.
"""
import json, os, re, sys, unicodedata, html

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TRANG = ['index.html', 'mam-hieu/index.html', 'khan-gia/index.html'] + sorted(
    'bai-viet/' + f for f in os.listdir(os.path.join(GOC, 'bai-viet')) if f.endswith('.html'))


def doc(p):
    with open(os.path.join(GOC, p), encoding='utf-8') as f:
        return f.read()


def vn(n):
    return f'{n:,}'.replace(',', '.')


def tinh():
    v = json.loads(doc('mam-hieu/data/videos.json'))
    c = json.loads(doc('mam-hieu/data/clips.json'))
    sims = ''.join(doc('mam-hieu/' + f) for f in sorted(os.listdir(os.path.join(GOC, 'mam-hieu'))) if re.match(r'^sims.*\.js$', f))  # sims.js + các tệp sims_*.js
    app = doc('mam-hieu/app.js')
    m = json.loads(doc('mam-hieu/data/matrix.json'))
    moi = max(v)
    eqs = re.search(r'const EQS = \[(.*?)\n\];', app, re.S)
    # phương trình bổ sung ở tệp riêng mam-hieu/phuong_trinh*.js (EQS.push)
    them_pt = sum(len(re.findall(r"^    \{ id: '", doc('mam-hieu/' + f), re.M)) for f in sorted(os.listdir(os.path.join(GOC, 'mam-hieu'))) if re.match(r'^phuong_trinh.*\.js$', f))
    try:
        hd = json.loads(doc('khan-gia/data/hoi_dap.json'))
        hoi_dap = len(hd.get('faq', []))
    except Exception:
        hoi_dap = 0
    return {
        'so': len(v),
        'so_moi': int(moi),
        'ngay_moi': v[moi].get('date', ''),
        'trich': len(c),
        'chuyen_muc': len({x['g'] for x in c}),
        'mo_phong': len(re.findall(r'\bSIMS\.push\(\{', sims)),
        'phuong_trinh': (len(re.findall(r"\{\s*id:\s*'", eqs.group(1))) if eqs else 0) + them_pt,
        'yeu_to': m.get('f', 0) if isinstance(m.get('f'), int) else len(m.get('f', [])),
        'hoi_dap': hoi_dap,
    }


def hien(k, s):
    x = s[k]
    if k == 'ngay_moi' and x:
        y, mo, d = x.split('-')
        return f'{d}/{mo}/{y}'
    return vn(x) if isinstance(x, int) else str(x)


def sua(t, s):
    nfc = lambda x: unicodedata.normalize('NFC', x)
    # 1) <tag ... data-so="khoa" ...>chữ</tag>
    t = re.sub(r'(<(\w+)\b[^>]*?\bdata-so="(\w+)"[^>]*>)[^<]*(</\2>)',
               lambda mm: mm.group(1) + hien(mm.group(3), s) + mm.group(4), t)
    # 2) data-so-mau="mẫu" content="..."
    def r2(mm):
        mau = html.unescape(mm.group(2))
        noi = re.sub(r'\{(\w+)\}', lambda q: hien(q.group(1), s), mau)
        tag = mm.group(0)
        return re.sub(r'\bcontent="[^"]*"', 'content="' + html.escape(noi, quote=True) + '"', tag)
    t = re.sub(r'<(\w+)\b[^>]*\bdata-so-mau="([^"]*)"[^>]*>', r2, t)
    return nfc(t)


def main():
    kiem = '--kiem-tra' in sys.argv
    s = tinh()
    lech = []
    for p in TRANG:
        if not os.path.exists(os.path.join(GOC, p)):
            continue
        cu = doc(p)
        moi = sua(cu, s)
        if moi != cu:
            lech.append(p)
            if not kiem:
                with open(os.path.join(GOC, p), 'w', encoding='utf-8') as f:
                    f.write(moi)
    out = os.path.join(GOC, 'data', 'so-lieu.json')
    if not kiem:
        os.makedirs(os.path.dirname(out), exist_ok=True)
        with open(out, 'w', encoding='utf-8') as f:
            json.dump(s, f, ensure_ascii=False, indent=1)
    print(json.dumps(s, ensure_ascii=False))
    print(('Đang lệch: ' if kiem else 'Đã sửa: ') + (', '.join(lech) or 'không có trang nào'))
    if kiem and lech:
        sys.exit(1)


if __name__ == '__main__':
    main()
