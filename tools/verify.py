#!/usr/bin/env python3
"""🎁 기프티콘 보관함 — 모바일 뷰포트(390x844) 라이브 검증 스크립트
사용법: python3 tools/verify.py [--url https://byul1x4-cyber.github.io/gifticon-box/]
       (인자 없으면 로컬 http://127.0.0.1:8765/ 검증)
"""
import asyncio, json, os, sys, subprocess, time, urllib.request
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SHOTS = os.path.join(ROOT, "screenshots")
OUT = os.path.join(HERE, "out")
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(OUT, exist_ok=True)

URL = "http://127.0.0.1:8765/"
for i, a in enumerate(sys.argv):
    if a == "--url" and i + 1 < len(sys.argv):
        URL = sys.argv[i + 1]

results = []
def log(ok, label, detail=""):
    results.append({"ok": bool(ok), "label": label, "detail": str(detail)[:400]})
    print(("PASS " if ok else "FAIL ") + label + ((" — " + str(detail)[:300]) if detail else ""))


def ensure_server():
    try:
        urllib.request.urlopen(URL, timeout=2)
        return None
    except Exception:
        pass
    p = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"],
                         cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    return p


async def main():
    proc = ensure_server()
    console_errors, page_errors, failed_reqs = [], [], []
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(args=["--lang=ko-KR"])
            ctx = await browser.new_context(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
                locale="ko-KR",
                timezone_id="Asia/Seoul",
                user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 17_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.6 Mobile/15E148 Safari/604.1",
            )
            page = await ctx.new_page()
            page.on("console", lambda m: console_errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(str(e)))
            page.on("requestfailed", lambda r: failed_reqs.append(f"{r.url} :: {r.failure}") if r.url.startswith(URL) else None)
            page.on("response", lambda r: failed_reqs.append(f"{r.url} :: HTTP {r.status}") if r.url.startswith(URL) and r.status >= 400 else None)

            # OCR CDN은 1차 흐름에서 막아 비동기 대기 없이 빠르게 (실패해도 저장 가능해야 함)
            await ctx.route("**/cdn.jsdelivr.net/**", lambda route: asyncio.ensure_future(route.abort()))

            await page.goto(URL, wait_until="networkidle")
            await page.wait_for_timeout(700)

            # 1) 빈 상태
            empty_txt = await page.inner_text("#list")
            log("보관함이 비어 있어요" in empty_txt, "초기 빈 상태 안내(샘플 데이터 없음)", empty_txt[:60])
            n_cards = await page.locator(".gcard").count()
            log(n_cards == 0, "샘플 기프티콘 0개", n_cards)
            await page.screenshot(path=os.path.join(SHOTS, "01-empty.png"), full_page=False)

            # 2) 추가 — 사진 업로드 + 폼
            async def add_item(img, name, brand, cat, expiry, barcode, memo):
                await page.click("#btnAdd")
                await page.wait_for_timeout(450)
                await page.set_input_files("#photoInput", os.path.join(HERE, "fixtures", img))
                await page.wait_for_timeout(900)
                await page.fill("#fName", name)
                await page.fill("#fBrand", brand)
                await page.click(f'[data-fcat="{cat}"]')
                await page.fill("#fExpiry", expiry)
                await page.fill("#fBarcode", barcode)
                await page.fill("#fMemo", memo)
                preview_visible = await page.locator("#photoPreview").is_visible()
                return preview_visible

            pv = await add_item("sb-americano.png", "아이스 카페 아메리카노 T", "스타벅스", "카페·디저트",
                                "2026-12-02", "123456789012", "생일 선물 받은 것")
            log(pv, "사진 업로드 → 미리보기 표시")
            await page.wait_for_timeout(1400)
            await page.eval_on_selector("#formSheet .sheet-body", "e=>e.scrollTop=0")
            await page.wait_for_timeout(300)
            await page.screenshot(path=os.path.join(SHOTS, "02-form.png"))
            await page.click("#formSave")
            await page.wait_for_timeout(600)
            log(await page.locator(".gcard").count() == 1, "1장 등록 후 목록 반영", await page.locator(".gcard").count())

            # 3) 나머지 3장 (정렬 확인용 날짜)
            for args in [
                ("bhc-chicken.png", "후라이드 치킨 + 콜라 1.25L", "BHC", "치킨·외식", "2026-12-20", "8801234567890", "주말 저녁용"),
                ("gs25-giftcard.png", "모바일 상품권 1만원", "GS25", "편의점·마트", "2027-01-10", "94123456789012", ""),
                ("twosome.png", "카페 라떼 R 1잔", "투썸플레이스", "카페·디저트", "2026-12-04", "770555018822", "잔액 0원"),
            ]:
                await add_item(*args)
                await page.click("#formSave")
                await page.wait_for_timeout(550)
            await page.wait_for_timeout(400)
            names = await page.locator(".gcard .name").all_inner_texts()
            log(len(names) == 4, "총 4장 등록", names)
            log(names == ["아이스 카페 아메리카노 T", "카페 라떼 R 1잔", "후라이드 치킨 + 콜라 1.25L", "모바일 상품권 1만원"],
                "만료 임박(D-day) 오름차순 정렬", names)

            # 4) 요약 카드
            await page.wait_for_timeout(300)
            avail = await page.inner_text("#sumAvail")
            soon = await page.inner_text("#sumSoon")
            today = await page.inner_text("#sumToday")
            log(avail.strip() == "4", "요약: 사용 가능 4장", avail)
            log(soon.strip() == "2", "요약: 7일 내 임박 2장", soon)
            log(len(today.strip()) == 5, "요약: 오늘 날짜 표시", today + " / " + await page.inner_text("#sumTodayDow"))
            await page.wait_for_timeout(2400)
            await page.screenshot(path=os.path.join(SHOTS, "03-list.png"))

            # 5) D-day 배지 색상
            badges = await page.locator(".gcard .dday").all_inner_texts()
            classes = await page.eval_on_selector_all(".gcard .dday", "els=>els.map(e=>e.className)")
            log(badges[:1] == ["D-1"], "D-day 배지 표기", badges)
            log(classes[0] == "dday soon" and classes[1] == "dday soon" and classes[2] == "dday later", "D-1~3 빨강 / 그 외 차분한 색", classes)

            # 6) 검색
            await page.fill("#search", "GS25")
            await page.wait_for_timeout(450)
            log(await page.locator(".gcard").count() == 1, "검색(브랜드) 필터", await page.locator(".gcard").count())
            await page.click("#searchClear")
            await page.wait_for_timeout(350)
            log(await page.locator(".gcard").count() == 4, "검색어 지우면 전체 복귀", await page.locator(".gcard").count())

            # 7) 카테고리 칩
            await page.click('[data-cat="카페·디저트"]')
            await page.wait_for_timeout(350)
            log(await page.locator(".gcard").count() == 2, "카테고리 칩 필터", await page.locator(".gcard").count())
            await page.click('[data-cat="전체"]')
            await page.wait_for_timeout(350)

            # 8) 상세 + 복사 + 스캔 모드
            await page.locator(".gcard").first.click()
            await page.wait_for_timeout(600)
            detail = await page.inner_text("#detailBody")
            log("아이스 카페 아메리카노 T" in detail and "123456789012" in detail, "상세 모달: 상품/바코드 표시", detail[:120].replace("\n", " | "))
            await page.wait_for_timeout(600)
            await page.screenshot(path=os.path.join(SHOTS, "04-detail.png"))
            await page.click('[data-act="copy"]')
            await page.wait_for_timeout(350)
            toast_txt = await page.inner_text("#toast")
            log("복사" in toast_txt, "바코드 원터치 복사 토스트", toast_txt)

            await page.click('[data-act="scan"]')
            await page.wait_for_timeout(500)
            scan_vis = await page.locator("#scanView").is_visible()
            scan_bc = await page.inner_text("#scanBarcode")
            scan_bg = await page.eval_on_selector("#scanView", "e=>getComputedStyle(e).backgroundColor")
            log(scan_vis and scan_bc.strip() == "123456789012", "매장 스캔 모드 표시/바코드", scan_bc)
            log(scan_bg == "rgb(255, 255, 255)", "스캔 모드 흰 배경", scan_bg)
            await page.wait_for_timeout(2400)
            await page.screenshot(path=os.path.join(SHOTS, "05-scan.png"))
            await page.click("#scanClose")
            await page.wait_for_timeout(400)

            # 9) 사용 완료 처리
            await page.click('[data-act="toggle"]')
            await page.wait_for_timeout(600)
            detail2 = await page.inner_text("#detailBody")
            log("사용 완료 처리됨" in detail2, "사용 완료 토글 → 상세 상태 갱신")
            await page.click("#detailClose")
            await page.wait_for_timeout(500)
            log(await page.locator(".gcard").count() == 3, "사용 완료 항목은 '사용 가능'에서 빠짐", await page.locator(".gcard").count())
            await page.click('.tab[data-tab="used"]')
            await page.wait_for_timeout(450)
            log(await page.locator(".gcard").count() == 1, "'사용 완료' 탭에 1장", await page.locator(".gcard").count())
            await page.wait_for_timeout(2400)
            await page.screenshot(path=os.path.join(SHOTS, "06-used-tab.png"))

            # 10) 사용 취소(되돌리기)
            await page.locator(".gcard").first.click()
            await page.wait_for_timeout(500)
            await page.click('[data-act="toggle"]')
            await page.wait_for_timeout(500)
            await page.click("#detailClose")
            await page.wait_for_timeout(400)
            log(await page.locator(".gcard").count() == 0, "사용 취소 후 '사용 완료' 탭 비움", await page.locator(".gcard").count())
            await page.click('.tab[data-tab="active"]')
            await page.wait_for_timeout(400)

            # 11) 수정
            await page.locator(".gcard").first.click()
            await page.wait_for_timeout(500)
            await page.click('[data-act="edit"]')
            await page.wait_for_timeout(800)
            title = await page.inner_text("#formTitle")
            val = await page.input_value("#fName")
            log(title == "기프티콘 수정" and val == "아이스 카페 아메리카노 T", "수정 폼에 기존 값 로드", title + " / " + val)
            await page.fill("#fMemo", "생일 선물 받은 것 (수정 확인)")
            await page.click("#formSave")
            await page.wait_for_timeout(700)
            log(await page.locator(".gcard").count() == 4, "수정 저장 후 목록 4장 유지", await page.locator(".gcard").count())

            # 12) 사진 바꾸기(수정 중 재업로드)
            await page.locator(".gcard").nth(1).click()
            await page.wait_for_timeout(500)
            await page.click('[data-act="edit"]')
            await page.wait_for_timeout(700)
            await page.set_input_files("#photoInput", os.path.join(HERE, "fixtures", "twosome.png"))
            await page.wait_for_timeout(900)
            await page.click("#formSave")
            await page.wait_for_timeout(600)

            # 13) 백업 내보내기
            await page.click("#btnBackup")
            await page.wait_for_timeout(600)
            stats = await page.inner_text("#backupStats")
            log("4" in stats, "백업 시트 통계", stats.replace("\n", " "))
            async with page.expect_download() as dl_info:
                await page.click("#btnExport")
            dl = await dl_info.value
            backup_path = os.path.join(OUT, "backup.json")
            await dl.save_as(backup_path)
            data = json.load(open(backup_path, encoding="utf-8"))
            log(data.get("app") == "gifticon-box" and data.get("count") == 4 and len(data["items"]) == 4,
                "JSON 백업 다운로드", {"filename": dl.suggested_filename, "count": data.get("count")})
            has_photo = all(x.get("photo", "").startswith("data:image/") for x in data["items"])
            log(has_photo, "백업에 이미지 Base64 포함")
            await page.wait_for_timeout(2200)
            await page.screenshot(path=os.path.join(SHOTS, "07-backup.png"))
            await page.click("#backupClose")
            await page.wait_for_timeout(400)

            # 14) 백업 불러오기 (수정본 1장 추가)
            extra = json.load(open(backup_path, encoding="utf-8"))
            one = dict(extra["items"][0])
            one["id"] = "imported-test-001"
            one["name"] = "불러오기 테스트 기프티콘"
            one["expiry"] = "2026-12-31"
            imp_path = os.path.join(OUT, "import.json")
            json.dump({"app": "gifticon-box", "version": 1, "items": [one]}, open(imp_path, "w", encoding="utf-8"), ensure_ascii=False)
            await page.click("#btnBackup")
            await page.wait_for_timeout(500)
            await page.set_input_files("#importInput", imp_path)
            await page.wait_for_timeout(700)
            dlg_msg = await page.inner_text("#cfMsg")
            await page.click("#cfYes")
            await page.wait_for_timeout(1200)
            log(await page.locator(".gcard").count() == 5, "백업 가져오기 후 5장", await page.locator(".gcard").count())
            log("1장" in dlg_msg, "가져오기 확인 대화상자", dlg_msg.replace("\n", " "))

            # 15) 새로고침 후 유지 (IndexedDB 영속성)
            await page.reload(wait_until="networkidle")
            await page.wait_for_timeout(900)
            log(await page.locator(".gcard").count() == 5, "새로고침 후에도 5장 유지(IndexedDB)", await page.locator(".gcard").count())
            await page.screenshot(path=os.path.join(SHOTS, "08-list-after-reload.png"))

            # 16) 삭제 (확인 후)
            await page.locator(".gcard").first.click()
            await page.wait_for_timeout(500)
            await page.click('[data-act="delete"]')
            await page.wait_for_timeout(500)
            cf_title = await page.inner_text("#cfTitle")
            await page.screenshot(path=os.path.join(SHOTS, "09-delete-confirm.png"))
            await page.click("#cfNo")
            await page.wait_for_timeout(400)
            log(cf_title == "기프티콘 삭제", "삭제 전 확인 대화상자", cf_title)
            await page.click('[data-act="delete"]')
            await page.wait_for_timeout(400)
            await page.click("#cfYes")
            await page.wait_for_timeout(800)
            await page.click('.tab[data-tab="active"]')
            await page.wait_for_timeout(400)
            log(await page.locator(".gcard").count() == 4, "삭제 후 4장", await page.locator(".gcard").count())

            # 16-2) D-5 항목으로 주황 배지 확인 (수정으로 만료일 변경)
            await page.locator(".gcard").nth(3).click()
            await page.wait_for_timeout(500)
            await page.click('[data-act="edit"]')
            await page.wait_for_timeout(800)
            await page.fill("#fExpiry", "2026-12-06")
            await page.click("#formSave")
            await page.wait_for_timeout(700)
            idx = await page.eval_on_selector_all(".gcard .name", "els=>els.map(e=>e.textContent)")
            cls = await page.eval_on_selector_all(".gcard .dday", "els=>els.map(e=>e.className)")
            i5 = idx.index("모바일 상품권 1만원") if "모바일 상품권 1만원" in idx else -1
            log(i5 >= 0 and "warn" in cls[i5], "D-4~7 주황 배지(수정으로 만료일 변경)", {"names": idx, "classes": cls})

            # 17) 레이아웃/콘솔
            overflow = await page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
            log(overflow <= 1, "가로 스크롤 없음(390px)", overflow)

            # 18) OCR 실제 시도 (CDN 허용)
            await ctx.unroute("**/cdn.jsdelivr.net/**")
            await page.click("#btnAdd")
            await page.wait_for_timeout(450)
            await page.set_input_files("#photoInput", os.path.join(HERE, "fixtures", "bhc-chicken.png"))
            try:
                await page.wait_for_function(
                    "() => { const n = document.getElementById('ocrText'); return n && /채운 항목|건너뛰|찾은 값/.test(n.textContent); }",
                    timeout=90000)
            except Exception as e:
                print("OCR wait:", e)
            note = await page.inner_text("#ocrNote") if await page.locator("#ocrNote").is_visible() else "(없음)"
            ocr_fields = {
                "expiry": await page.input_value("#fExpiry"),
                "brand": await page.input_value("#fBrand"),
                "barcode": await page.input_value("#fBarcode"),
            }
            log("채운 항목" in note and ocr_fields["expiry"] == "2026-12-20" and ocr_fields["barcode"] == "8801234567890" and ocr_fields["brand"].startswith("BHC"),
                "OCR 자동 채우기(만료일·브랜드·바코드)", {"note": note, "fields": ocr_fields})
            cat_on = await page.inner_text("#fCats .cat-btn.is-on")
            log("치킨" in cat_on, "브랜드로 카테고리 자동 추천", cat_on)
            await page.screenshot(path=os.path.join(SHOTS, "10-ocr-filled.png"))
            await page.click("#formCancel")
            await page.wait_for_timeout(400)

            # 19) PWA 메타
            meta = await page.evaluate("""() => ({
                viewportFit: Array.from(document.querySelectorAll('meta[name=viewport]')).some(m => (m.getAttribute('content')||'').includes('viewport-fit=cover')),
                appleCapable: !!document.querySelector('meta[name=apple-mobile-web-app-capable]'),
                appleIcon: !!document.querySelector('link[rel=apple-touch-icon]'),
                manifest: document.querySelector('link[rel=manifest]')?.href,
                themeColor: document.querySelector('meta[name=theme-color]')?.content,
                standalone: (document.querySelector('link[rel=manifest]')?.href || '').length > 0
            })""")
            log(all([meta["viewportFit"], meta["appleCapable"], meta["appleIcon"], meta["manifest"]]), "PWA 메타 태그", meta)

            log(not page_errors, "페이지 JS 에러 없음", page_errors[:3])
            real_console = [c for c in console_errors if "Failed to load resource" not in c]
            log(not real_console, "콘솔 에러 없음(차단한 OCR CDN 네트워크 로그 제외)", {"errors": real_console[:5], "blockedCdnLogs": len(console_errors) - len(real_console)})
            log(not failed_reqs, "같은 출처 요청 실패 없음(404 등)", failed_reqs[:5])

            await browser.close()
    finally:
        if proc:
            proc.terminate()

    with open(os.path.join(OUT, "results.json"), "w", encoding="utf-8") as fp:
        json.dump({"url": URL, "results": results}, fp, ensure_ascii=False, indent=2)
    ok = sum(1 for r in results if r["ok"])
    print(f"\n=== {ok}/{len(results)} checks passed ===")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
