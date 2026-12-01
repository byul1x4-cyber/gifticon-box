#!/usr/bin/env python3
"""추가 확인: 큰 사진 리사이즈(≤1200px JPEG), 긴 상품명, 잘못된 백업 파일 처리"""
import asyncio, os, sys, json, subprocess, time, urllib.request
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(ROOT, "screenshots")
URL = "https://byul1x4-cyber.github.io/gifticon-box/"

big = os.path.join(HERE, "fixtures", "big-photo.png")
if not os.path.exists(big):
    im = Image.new("RGB", (3000, 2000), "#ffffff")
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype("/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", 90)
    d.text((100, 200), "큰 사진 테스트 기프티콘", font=f, fill="#222222")
    im.save(big)

async def main():
    out = []
    def log(ok, label, detail=""):
        out.append({"ok": bool(ok), "label": label, "detail": str(detail)[:300]})
        print(("PASS " if ok else "FAIL ") + label + " — " + str(detail)[:200])

    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--lang=ko-KR"])
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True, locale="ko-KR", timezone_id="Asia/Seoul")
        page = await ctx.new_page()
        errs = []
        page.on("pageerror", lambda e: errs.append(str(e)))
        await ctx.route("**/cdn.jsdelivr.net/**", lambda r: asyncio.ensure_future(r.abort()))
        await page.goto(URL, wait_until="networkidle")
        await page.wait_for_timeout(600)

        # 1) 3000x2000 사진 → 1200px 이하로 저장되는지
        await page.click("#btnAdd")
        await page.wait_for_timeout(400)
        await page.set_input_files("#photoInput", big)
        await page.wait_for_timeout(1800)
        await page.fill("#fName", "아주 긴 상품명 테스트 — 아이스 카페 아메리카노 톨 사이즈 두 잔 세트 (선물용 패키지)")
        await page.fill("#fExpiry", "2026-12-31")
        await page.click("#formSave")
        await page.wait_for_timeout(800)
        info = await page.evaluate("""() => new Promise(res => {
            const r = indexedDB.open('gifticon-box');
            r.onsuccess = () => {
              const tx = r.result.transaction('gifticons','readonly');
              const req = tx.objectStore('gifticons').getAll();
              req.onsuccess = () => {
                const it = req.result[0];
                const img = new Image();
                img.onload = () => res({w: img.naturalWidth, h: img.naturalHeight,
                                        bytes: it.photo.length, jpeg: it.photo.startsWith('data:image/jpeg'),
                                        name: it.name});
                img.src = it.photo;
              };
            };
          })""")
        log(info["w"] <= 1200 and info["h"] <= 1200, "큰 사진(3000x2000) → 긴 변 1200px 이하로 축소", info)
        log(info["jpeg"], "JPEG로 압축 저장", info["bytes"])

        # 2) 긴 상품명 카드/상세 레이아웃
        await page.wait_for_timeout(500)
        await page.screenshot(path=os.path.join(SHOTS, "11-long-name.png"))
        overflow = await page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        log(overflow <= 1, "긴 상품명에서도 가로 넘침 없음", overflow)

        # 3) 잘못된 백업 파일
        bad = os.path.join(HERE, "out", "bad.json")
        open(bad, "w").write("{not json")
        await page.click("#btnBackup")
        await page.wait_for_timeout(500)
        await page.set_input_files("#importInput", bad)
        await page.wait_for_timeout(900)
        toast = await page.inner_text("#toast")
        log("읽지 못했" in toast, "깨진 JSON은 조용히 안내만 하고 데이터 유지", toast)

        await page.click("#backupClose")
        await page.wait_for_timeout(400)
        log(not errs, "JS 에러 없음", errs[:3])
        await b.close()

    # 정리: 테스트 항목이 남은 IndexedDB는 브라우저 프로필과 함께 사라짐
    print("\n=== %d/%d ===" % (sum(1 for r in out if r["ok"]), len(out)))

asyncio.run(main())
