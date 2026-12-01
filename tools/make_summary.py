#!/usr/bin/env python3
"""보고용 요약 이미지: 목록·상세·스캔 3장을 한 장에"""
from PIL import Image, ImageDraw, ImageFont
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "screenshots")
FONT = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf"
FONT_B = "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf"
if not os.path.exists(FONT_B):
    FONT_B = FONT

items = [("03-list.png", "보관함 — 만료 임박 순"), ("04-detail.png", "상세 — 사진·바코드"), ("05-scan.png", "매장 스캔 모드")]
scale = 0.55
imgs = [(Image.open(os.path.join(SHOTS, f)).convert("RGB"), cap) for f, cap in items]
w, h = int(imgs[0][0].width * scale), int(imgs[0][0].height * scale)
pad, top = 34, 132
W = pad * (len(imgs) + 1) + w * len(imgs)
H = top + h + 64 + pad
canvas = Image.new("RGB", (W, H), "#faf7f4")
d = ImageDraw.Draw(canvas)

d.text((pad, 36), "샛별 기프티콘 보관함", font=ImageFont.truetype(FONT_B, 44), fill="#2a2321")
d.text((pad, 92), "byul1x4-cyber.github.io/gifticon-box  ·  사진과 번호는 이 폰 브라우저에만 저장", font=ImageFont.truetype(FONT, 22), fill="#8a7f79")

for i, (im, cap) in enumerate(imgs):
    x = pad + i * (w + pad)
    im = im.resize((w, h), Image.LANCZOS)
    # 폰 프레임 느낌의 둥근 테두리
    frame = Image.new("RGB", (w + 12, h + 12), "#ffffff")
    fd = ImageDraw.Draw(frame)
    fd.rounded_rectangle([0, 0, w + 11, h + 11], radius=26, fill="#ffffff", outline="#e9e0d9", width=2)
    frame.paste(im, (6, 6))
    canvas.paste(frame, (x, top))
    tw = d.textbbox((0, 0), cap, font=ImageFont.truetype(FONT_B, 22))[2]
    d.text((x + (w - tw) // 2, top + h + 22), cap, font=ImageFont.truetype(FONT_B, 22), fill="#6d625d")

out = os.path.join(SHOTS, "summary.png")
canvas.save(out, quality=92)
print(out, canvas.size)
