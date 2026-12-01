#!/usr/bin/env python3
"""검증용 더미 기프티콘 이미지 생성 (실제 서비스와 무관한 테스트 자료)"""
from PIL import Image, ImageDraw, ImageFont
import os, random

OUT = os.path.join(os.path.dirname(__file__), "fixtures")
os.makedirs(OUT, exist_ok=True)
FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
FONT_B = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf"
if not os.path.exists(FONT_B):
    FONT_B = FONT
W, H = 640, 440


def f(size, bold=False):
    return ImageFont.truetype(FONT_B if bold else FONT, size)


def center(d, y, text, font, fill):
    w = d.textbbox((0, 0), text, font=font)[2]
    d.text(((W - w) / 2, y), text, font=font, fill=fill)


def barcode(d, y, digits, color=(20, 20, 20)):
    random.seed(digits)
    x = 62
    while x < W - 72:
        bw = random.choice([2, 3, 4, 6])
        h = 78 if random.random() > .12 else 62
        d.rectangle([x, y, x + bw - 1, y + h], fill=color)
        x += bw + random.choice([2, 3, 5])
    num = " ".join([digits[i:i + 4] for i in range(0, len(digits), 4)])
    w = d.textbbox((0, 0), num, font=f(20))[2]
    d.text(((W - w) / 2, y + 92), num, font=f(20), fill=color)


def make(name, brand, product, expiry, digits, bg, accent):
    img = Image.new("RGB", (W, H), "#ffffff")
    d = ImageDraw.Draw(img)
    # 상단 브랜드 띠
    d.rounded_rectangle([0, 0, W, 92], radius=0, fill=bg)
    d.text((36, 30), brand, font=f(34, True), fill="white")
    tag = "모바일 이용권"
    tw = d.textbbox((0, 0), tag, font=f(18))[2]
    d.rounded_rectangle([W - tw - 60, 32, W - 32, 66], radius=16, outline="white", width=2)
    d.text((W - tw - 46, 37), tag, font=f(18), fill="white")
    # 상품명
    center(d, 122, product, f(30, True), "#1d1d1d")
    center(d, 168, "교환 가능 매장: 전국 가맹점", f(17), "#8a8a8a")
    # 유효기간 박스
    d.rounded_rectangle([62, 212, W - 62, 268], radius=12, fill="#fdf4f0", outline=accent, width=2)
    center(d, 222, "유효기간 " + expiry + " 까지", f(23, True), accent)
    # 바코드
    barcode(d, 296, digits)
    img.save(os.path.join(OUT, name), quality=92)
    print("saved", name)


make("sb-americano.png", "STARBUCKS", "아이스 카페 아메리카노 T", "2026.12.02", "123456789012", "#036635", "#036635")
make("bhc-chicken.png", "BHC 치킨", "후라이드 치킨 + 콜라 1.25L", "2026.12.20", "8801234567890", "#b21f2d", "#b21f2d")
make("gs25-giftcard.png", "GS25", "모바일 상품권 1만원", "2027.01.10", "94123456789012", "#00a5de", "#0089bd")
make("twosome.png", "투썸플레이스", "카페 라떼 R 1잔", "2026.12.04", "770555018822", "#7b1e26", "#7b1e26")
