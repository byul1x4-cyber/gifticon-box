#!/usr/bin/env python3
"""🎁 기프티콘 보관함 앱 아이콘 생성 (PNG: 512, 192, apple-touch 180, favicon 32)"""
from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")
os.makedirs(OUT, exist_ok=True)
S = 1024
img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(img)

# 배경: 코랄 그라데이션
for y in range(S):
    t = y / (S - 1)
    d.line([(0, y), (S, y)], fill=(255, int(122 + 28 * t), int(102 + 18 * t), 255))

mask = Image.new("L", (S, S), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=230, fill=255)
img.putalpha(mask)
d = ImageDraw.Draw(img)

WHITE = (255, 255, 255, 255)
CREAM = (255, 245, 241, 255)
MINT = (44, 193, 164, 255)


def rr(box, r, fill):
    d.rounded_rectangle(box, radius=r, fill=fill)


# 선물 상자: 몸통
rr([252, 512, 772, 826], 40, WHITE)
# 뚜껑
rr([210, 408, 814, 528], 36, CREAM)
# 세로 리본
rr([468, 408, 556, 826], 0, MINT)
# 리본 고리 두 개
d.ellipse([366, 246, 500, 392], outline=WHITE, width=46)
d.ellipse([524, 246, 658, 392], outline=WHITE, width=46)
# 매듭
d.ellipse([472, 312, 552, 392], fill=WHITE)
# 반짝임
d.ellipse([742, 288, 786, 332], fill=(255, 255, 255, 200))
d.ellipse([190, 636, 226, 672], fill=(255, 255, 255, 160))

for size, name in [(512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png"), (32, "favicon-32.png")]:
    img.resize((size, size), Image.LANCZOS).save(os.path.join(OUT, name))
    print("saved", name)
