#!/usr/bin/env python3
"""Quet gia thegioididong.com, dienmayxanh.com va topzone.vn bang chinh API cong khai cua ba trang.
Chi dung thu vien co san cua Python, khong can token, khong ton phi.
Ket qua: data/tgdd.json, data/dmx.json, data/tz.json (ban moi nhat).
"""
import argparse, concurrent.futures, threading, datetime, gzip, json, os, re, sys, time, urllib.request

SITES = {
    'tgdd': {'api': 'https://api.thegioididong.com/gw/bus-tgdd-tmdt/api', 'web': 'https://www.thegioididong.com'},
    'dmx': {'api': 'https://api.dienmayxanh.com/gw/bus-dmx-tmdt/api', 'web': 'https://www.dienmayxanh.com'},
    'tz': {'api': 'https://api.topzone.vn/gw/bus-topzone-tmdt/api', 'web': 'https://www.topzone.vn'},
}
PROVINCE = int(os.environ.get('PROVINCE_ID', '1020'))  # 1020 = Da Nang (1027 = TP.HCM)
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'
SKIP = re.compile(r'khuyen-mai|chuong-trinh|flashsale|bao-hanh|hoi-dap|thong-tin|dich-vu|tien-ich|sim-so-dep|the-cao|ve-may-bay|tra-gop|tra-cham|he-thong|kinh-nghiem|lien-he|b2b|tin-tuc|tuyen-dung|danh-muc|sam-do|esim|dat-ve|thanh-toan|nap-|may-doi-tra|sieu-thi|qua-tang|-ldp$|^gia-soc|hang-moi|moi-ve|uu-dai|sale|giam-gia|^tin|^video|^huong-dan|dieu-khoan|chinh-sach|quy-che|quy-dinh|noi-quy|chat-luong|thoa-thuan')
# Cac danh muc chinh luon quet (phong khi menu thay doi)
EXTRA = {
    'tgdd': ['dtdd', 'laptop', 'may-tinh-bang', 'dong-ho-thong-minh', 'dong-ho', 'phu-kien', 'sac-dtdd', 'sac-cap', 'tai-nghe', 'loa', 'chuot-may-tinh', 'ban-phim', 'the-nho', 'usb', 'pc-may-in', 'man-hinh-may-tinh', 'may-in', 'camera', 'op-lung-dien-thoai', 'mieng-dan-man-hinh'],
    'dmx': ['tivi', 'tu-lanh', 'may-giat', 'may-lanh', 'may-say-quan-ao', 'may-loc-nuoc', 'noi-com-dien', 'may-loc-khong-khi', 'bep-dien', 'quat', 'gia-dung', 'may-nuoc-nong', 'tu-dong', 'robot-hut-bui', 'laptop', 'dien-thoai', 'dong-ho', 'phu-kien', 'loa-ldp'],
    'tz': ['iphone', 'mac-apple', 'mac', 'imac', 'ipad', 'apple-watch', 'tai-nghe', 'loa', 'phu-kien', 'am-thanh', 'camera-hanh-trinh-hanh-dong', 'flycam', 'adapter-sac', 'sac-du-phong', 'airtag', 'phim-but', 'op-lung-iphone'],
}
# Ten nhom tren topzone.vn doi sang ten nhom cua thegioididong.com
NHOM_TZ = {'iPhone': '\u0110i\u1ec7n tho\u1ea1i', 'iPad': 'M\u00e1y t\u00ednh b\u1ea3ng', 'Mac': 'Laptop', 'MacBook': 'Laptop', 'iMac, Mac mini': 'M\u00e1y t\u00ednh \u0111\u1ec3 b\u00e0n', 'Watch': '\u0110\u1ed3ng h\u1ed3 th\u00f4ng minh', 'iMac': 'M\u00e1y t\u00ednh \u0111\u1ec3 b\u00e0n'}
VN = datetime.timezone(datetime.timedelta(hours=7))


def http(url, body=None, site=None, tries=2, timeout=16):
    web = SITES[site]['web']
    hdr = {'User-Agent': UA, 'Origin': web, 'Referer': web + '/', 'Accept': 'application/json, text/plain, */*'}
    data = None
    if body is not None:
        data = json.dumps(body).encode('utf-8')
        hdr['Content-Type'] = 'application/json; charset=utf-8'
    last = None
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=data, headers=hdr)
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.loads(r.read().decode('utf-8'))
        except Exception as e:  # noqa
            last = e
            time.sleep(1.5 * (k + 1))
    raise RuntimeError(str(last))


def menu_urls(site):
    out = set(EXTRA[site])
    try:
        j = http(SITES[site]['api'] + '/Static/GetMenu', site=site)
        def walk(x):
            if isinstance(x, dict):
                u = x.get('url')
                if isinstance(u, str) and re.fullmatch(r'[a-z0-9\-]+', u) and not SKIP.search(u):
                    out.add(u)
                for v in x.values():
                    walk(v)
            elif isinstance(x, list):
                for v in x:
                    walk(v)
        walk(j.get('data'))
    except Exception as e:  # noqa
        print('  menu loi:', e)
    return sorted(out)


def parse_sold(s):
    if not s:
        return 0
    m = re.search(r'([\d.,]+)\s*(k\b|tr\b)?', str(s), re.I)
    if not m:
        return 0
    num, k = m.group(1), m.group(2)
    if k:
        return int(round(float(num.replace(',', '.')) * (1000 if k.lower() == 'k' else 1000000)))
    return int(re.sub(r'\D', '', num) or 0)


def dang_ban(pps, luc=None):
    """Muc gia web dang hien. Muc dau la gia thuong; cac muc sau la chuong trinh online theo khung gio.
    Web hien muc chuong trinh dang chay (ke ca khi cao hon gia thuong), khong co thi hien gia thuong."""
    luc = luc or datetime.datetime.now(VN).strftime('%Y-%m-%dT%H:%M:%S')
    for x in pps[1:]:
        if x.get('isCanBuy') and (x.get('startDate') or '') <= luc <= (x.get('endDate') or '9'):
            return x
    return pps[0]


def compact(p, site):
    pps = [x for x in (p.get('productPrices') or []) if x.get('price')]
    if not pps or p.get('hiddenPrice'):
        return None
    pp = dang_ban(pps)
    promo = ''
    try:
        pr = pp.get('promotions') or {}
        box = pr.get('boxTitle') or ''
        gift = ''
        for g in pr.get('giftPromotions') or []:
            for it in g.get('lstGift') or []:
                gift = it.get('displayName') or it.get('name') or ''
                break
            if gift:
                break
        promo = (box + (' \u00b7 ' if box and gift else '') + gift)[:140]
    except Exception:  # noqa
        pass
    end = (pp.get('endDate') or '')[:10]
    br = (p.get('brand') or {}).get('brandName') or ''
    im = str(p.get('avatar') or '').replace('https://cdn.tgdd.vn/', '')
    row = {
        'i': str(p.get('id')), 'c': p.get('productPEId') or '', 'n': p.get('name') or p.get('modelName') or '',
        'u': p.get('url') or '', 'b': br, 'g': p.get('cateName') or '',
        'p': int(pp.get('price') or 0), 'l': int(pp.get('sysPrice') or pp.get('price') or 0),
        'd': int(pp.get('discountPercent') or 0), 'st': pp.get('stock'), 'ok': 1 if pp.get('isCanBuy') else 0,
        'sd': parse_sold(p.get('totalSold')), 'r': p.get('rate') or 0, 'rn': p.get('totalRate') or 0,
        'q': promo, 'e': end,
    }
    if int(pps[0]['price']) != row['p']:
        row['pt'] = int(pps[0]['price'])  # gia thuong, khi web dang hien gia online khac
    if im and row['p'] >= 500000:
        row['im'] = im
    return row


def scan_site(site, limit=0, delay=0.15, workers=6):
    api = SITES[site]['api'] + '/Cate/GetproductCateV2'
    # do nhanh: bi chan thi bao ngay, khong cho het tung danh muc
    probe = {'pageIndex': 0, 'pageSize': 5, 'provinceId': PROVINCE, 'urlCate': EXTRA[site][0], 'cateId': '',
             'filters': [{'filterId': 1, 'filterTypeId': 6, 'sortName': 'FEATURED_PRODUCTS', 'url': ''}]}
    t0 = time.time()
    try:
        http(api, probe, site, tries=2, timeout=20)
    except Exception as e:  # noqa
        raise RuntimeError(f'khong ket noi duoc sau {time.time() - t0:.0f}s ({e}); may chu nay co the bi chan')
    cats = menu_urls(site)
    if limit:
        cats = cats[:limit]
    print(f'[{site}] {len(cats)} danh muc')
    items, ok_cats = {}, [0]
    lock = threading.Lock()

    # Trang danh so tu 0. Hang dang ban nam o cac trang dau, het hang nam cuoi:
    # hai trang lien tiep khong con mon nao mua duoc thi dung.
    loc = [{'filterId': 1, 'filterTypeId': 6, 'sortName': 'FEATURED_PRODUCTS', 'url': ''}]

    def do_cate(cate):
        got_cate, trong, thay, hong = 0, 0, set(), 0
        for page in range(0, 80):
            body = {'pageIndex': page, 'pageSize': 100, 'provinceId': PROVINCE, 'urlCate': cate, 'cateId': '', 'filters': loc}
            try:
                j = http(api, body, site, tries=3)
            except Exception as e:  # noqa
                print(f'  {cate} trang {page}: loi {str(e)[:80]}')
                hong += 1  # mot trang loi thi qua trang sau, ba trang lien tiep loi moi dung
                if hong >= 3:
                    break
                continue
            hong = 0
            prods = ((j or {}).get('data') or {}).get('products') or []
            khoa = {f"{p.get('id')}-{p.get('productPEId') or ''}": p for p in prods}
            if not set(khoa) - thay:
                break
            thay |= set(khoa)
            mua = 0
            with lock:
                for key, p in khoa.items():
                    c = compact(p, site)
                    mua += bool(c and c['ok'])
                    if c and (key not in items or (c['ok'] and not items[key]['ok'])):
                        got_cate += key not in items
                        items[key] = dict(c, i=key)
            trong = 0 if mua else trong + 1
            if trong >= 2:
                break
            time.sleep(delay)
        if got_cate:
            with lock:
                ok_cats[0] += 1
                print(f'  {cate}: +{got_cate} (tong {len(items)})', flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        list(ex.map(do_cate, cats))
    print(f'[{site}] xong: {len(items)} san pham, {sum(1 for w in items.values() if w["ok"])} dang ban, {ok_cats[0]} danh muc co hang')
    return list(items.values())


