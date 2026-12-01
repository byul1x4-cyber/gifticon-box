/* 🎁 샛별 기프티콘 보관함 — app.js */
(function () {
  'use strict';

  var CATS = ['카페·디저트', '편의점·마트', '치킨·외식', '상품권·기타'];
  var BRANDS = ['스타벅스', '투썸플레이스', '배스킨라빈스', 'GS25', 'CU', '세븐일레븐', '이마트24',
    '교촌치킨', 'BHC', 'BBQ', '올리브영', '신세계', '이마트', '홈플러스', '롯데마트',
    '파리바게뜨', '뚜레쥬르', '던킨', '크리스피크림', '메가커피', '컴포즈커피', '이디야', '공차',
    '빽다방', '더벤티', '매머드커피', '설빙', '베스킨', '노브랜드', '코스트코', '쿠팡', '네이버',
    '카카오', '롯데시네마', 'CGV', '메가박스', '버거킹', '맥도날드', '롯데리아', '도미노피자',
    '미스터피자', '파파존스', '한솥도시락', '본죽', '김밥천국', '명가통닭', '처갓집', '페리카나',
    '네네치킨', '굽네치킨', '호식이두마리치킨', '지코바', '맘스터치', '써브웨이', '샐러디', '요기요', '배달의민족'];

  var CAT_PREFIX = {
    '카페·디저트': '☕',
    '편의점·마트': '🏪',
    '치킨·외식': '🍗',
    '상품권·기타': '🎫'
  };

  /* 브랜드 → 카테고리 자동 추천 (사용자가 직접 고르기 전에만 적용) */
  var BRAND_CAT = {
    '파리바게뜨': '카페·디저트', '뚜레쥬르': '카페·디저트', '던킨': '카페·디저트', '크리스피크림': '카페·디저트',
    '설빙': '카페·디저트', '빽다방': '카페·디저트', '더벤티': '카페·디저트', '매머드커피': '카페·디저트',
    '투썸플레이스': '카페·디저트', '배스킨라빈스': '카페·디저트', '메가커피': '카페·디저트',
    '컴포즈커피': '카페·디저트', '이디야': '카페·디저트', '공차': '카페·디저트', '스타벅스': '카페·디저트',
    'GS25': '편의점·마트', 'CU': '편의점·마트', '세븐일레븐': '편의점·마트', '이마트24': '편의점·마트',
    '이마트': '편의점·마트', '홈플러스': '편의점·마트', '롯데마트': '편의점·마트', '코스트코': '편의점·마트',
    '노브랜드': '편의점·마트', '올리브영': '편의점·마트',
    '교촌치킨': '치킨·외식', 'BHC': '치킨·외식', 'BBQ': '치킨·외식', '네네치킨': '치킨·외식',
    '굽네치킨': '치킨·외식', '호식이두마리치킨': '치킨·외식', '지코바': '치킨·외식',
    '페리카나': '치킨·외식', '처갓집': '치킨·외식', '명가통닭': '치킨·외식', '맘스터치': '치킨·외식',
    '버거킹': '치킨·외식', '맥도날드': '치킨·외식', '롯데리아': '치킨·외식', '도미노피자': '치킨·외식',
    '미스터피자': '치킨·외식', '파파존스': '치킨·외식', '한솥도시락': '치킨·외식', '본죽': '치킨·외식',
    '김밥천국': '치킨·외식', '써브웨이': '치킨·외식', '샐러디': '치킨·외식', '요기요': '치킨·외식',
    '배달의민족': '치킨·외식',
    '신세계': '상품권·기타', '롯데시네마': '상품권·기타', 'CGV': '상품권·기타', '메가박스': '상품권·기타',
    '쿠팡': '상품권·기타', '네이버': '상품권·기타', '카카오': '상품권·기타', '베스킨': '카페·디저트'
  };

  var state = {
    items: [],
    tab: 'active',
    usedFilter: 'all',
    cat: '전체',
    q: '',
    loaded: false,
    storeError: false
  };

  var form = {
    id: null,
    photo: null,
    ocrRun: 0,
    saving: false
  };

  /* ── helpers ─────────────────────────── */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function todayYmd() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function parseYmd(s) {
    if (!s || typeof s !== 'string') return null;
    var m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    var dt = new Date(y, mo - 1, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== mo - 1 || dt.getDate() !== d) return null;
    return dt;
  }
  function dayDiff(ymd) {
    var dt = parseYmd(ymd);
    if (!dt) return null;
    var t = parseYmd(todayYmd());
    return Math.round((Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()) -
      Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000);
  }
  function fmtYmd(ymd) {
    var dt = parseYmd(ymd);
    if (!dt) return ymd || '-';
    return dt.getFullYear() + '.' + pad(dt.getMonth() + 1) + '.' + pad(dt.getDate());
  }
  function fmtYmdDow(ymd) {
    var dt = parseYmd(ymd);
    if (!dt) return ymd || '-';
    return fmtYmd(ymd) + ' (' + DOW[dt.getDay()] + ')';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'g-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function nf(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function bytes(n) {
    if (!n) return '0KB';
    if (n < 1024 * 1024) return Math.max(1, Math.round(n / 1024)) + 'KB';
    return (n / 1024 / 1024).toFixed(1) + 'MB';
  }
  function isStandalone() {
    return window.navigator.standalone === true ||
      (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches);
  }

  /* ── toast / dialog ─────────────────── */
  var toastTimer = null;
  function toast(msg, ms) {
    var t = $('#toast');
    t.textContent = msg;
    t.hidden = false;
    requestAnimationFrame(function () { t.classList.add('show'); });
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      t.classList.remove('show');
      setTimeout(function () { t.hidden = true; }, 220);
    }, ms || 2100);
  }

  var confirmResolve = null;
  function askConfirm(opts) {
    return new Promise(function (resolve) {
      confirmResolve = resolve;
      $('#cfTitle').textContent = opts.title || '확인';
      $('#cfMsg').textContent = opts.message || '';
      $('#cfYes').textContent = opts.okText || '확인';
      $('#cfYes').style.color = opts.danger ? '#e33f3f' : '';
      openSheet('confirmDialog');
    });
  }
  $('#cfYes').addEventListener('click', function () {
    closeSheet('confirmDialog');
    if (confirmResolve) { confirmResolve(true); confirmResolve = null; }
  });
  $('#cfNo').addEventListener('click', function () {
    closeSheet('confirmDialog');
    if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
  });

  /* ── sheets ─────────────────────────── */
  var sheetTimers = {};
  function openSheet(id) {
    var root = document.getElementById(id);
    if (!root) return;
    clearTimeout(sheetTimers[id]);
    root.hidden = false;
    document.body.classList.add('locked');
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { root.classList.add('open'); });
    });
  }
  function closeSheet(id) {
    var root = document.getElementById(id);
    if (!root || root.hidden) return;
    root.classList.remove('open');
    clearTimeout(sheetTimers[id]);
    sheetTimers[id] = setTimeout(function () {
      root.hidden = true;
      if (!$('.sheet-root.open')) document.body.classList.remove('locked');
    }, 240);
  }
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest) return;
    var el = e.target.closest('[data-close]');
    if (!el) return;
    var id = el.getAttribute('data-close');
    if (id === 'form') { closeForm(); return; }
    if (id === 'detail') { closeSheet('detailSheet'); return; }
    if (id === 'backup') { closeSheet('backupSheet'); return; }
    if (id === 'confirm') {
      closeSheet('confirmDialog');
      if (confirmResolve) { confirmResolve(false); confirmResolve = null; }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = $$('.sheet-root.open').pop();
    if (open) {
      if (open.id === 'formSheet') closeForm();
      else if (open.id === 'confirmDialog') { closeSheet('confirmDialog'); if (confirmResolve) { confirmResolve(false); confirmResolve = null; } }
      else closeSheet(open.id);
    }
    if (!$('#scanView').hidden) closeScan();
  });

  /* ── 데이터 ─────────────────────────── */
  function loadItems() {
    return GBStore.all().then(function (list) {
      state.items = list || [];
      state.loaded = true;
      state.storeError = false;
    }).catch(function (err) {
      console.error('[gifticon] 저장소 열기 실패', err);
      state.items = [];
      state.loaded = true;
      state.storeError = true;
      toast('이 브라우저에서는 저장소를 열 수 없어요. 일반 사파리 창에서 열어 주세요.', 4200);
    });
  }

  function isExpired(it) { var d = dayDiff(it.expiry); return d !== null && d < 0; }
  function isActive(it) { return !it.used && !isExpired(it); }
  function isUsedTab(it) { return it.used || isExpired(it); }

  function ddayInfo(it) {
    if (it.used) return { label: '사용 완료', cls: 'done' };
    var d = dayDiff(it.expiry);
    if (d === null) return { label: '날짜 없음', cls: 'later' };
    if (d < 0) return { label: '만료', cls: 'expired' };
    if (d === 0) return { label: 'D-Day', cls: 'soon' };
    if (d <= 3) return { label: 'D-' + d, cls: 'soon' };
    if (d <= 7) return { label: 'D-' + d, cls: 'warn' };
    return { label: 'D-' + d, cls: 'later' };
  }

  function matchSearch(it) {
    if (!state.q) return true;
    var q = state.q;
    return (it.name || '').toLowerCase().indexOf(q) >= 0 ||
      (it.brand || '').toLowerCase().indexOf(q) >= 0 ||
      (it.barcode || '').indexOf(q) >= 0 ||
      (it.memo || '').toLowerCase().indexOf(q) >= 0;
  }
  function matchCat(it) { return state.cat === '전체' || it.category === state.cat; }

  function visibleItems() {
    var list = state.items.filter(function (it) { return matchSearch(it) && matchCat(it); });
    if (state.tab === 'active') {
      return list.filter(isActive).sort(function (a, b) {
        var da = dayDiff(a.expiry), db = dayDiff(b.expiry);
        if (da !== db) return da - db;
        return (a.expiry || '').localeCompare(b.expiry || '');
      });
    }
    var filtered = list.filter(function (it) {
      if (state.usedFilter === 'used') return !!it.used;
      if (state.usedFilter === 'expired') return !it.used && isExpired(it);
      return isUsedTab(it);
    });
    return filtered.sort(function (a, b) {
      var ta = a.used ? (a.usedAt || a.updatedAt || '') : (a.expiry || '');
      var tb = b.used ? (b.usedAt || b.updatedAt || '') : (b.expiry || '');
      if (ta !== tb) return tb.localeCompare(ta);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });
  }

  /* ── 렌더 ───────────────────────────── */
  function renderSummary() {
    var active = state.items.filter(isActive);
    var soon = active.filter(function (it) {
      var d = dayDiff(it.expiry);
      return d !== null && d >= 0 && d <= 7;
    });
    $('#sumAvail').textContent = active.length;
    $('#sumSoon').textContent = soon.length;
    $('#sumSoonCard').classList.toggle('has-soon', soon.length > 0);
    var t = parseYmd(todayYmd());
    $('#sumToday').textContent = pad(t.getMonth() + 1) + '.' + pad(t.getDate());
    $('#sumTodayDow').textContent = '오늘 ' + DOW[t.getDay()] + '요일';

    var usedCount = state.items.filter(isUsedTab).length;
    $('.tab[data-tab="active"]').innerHTML = '사용 가능<span class="cnt">' + active.length + '</span>';
    $('.tab[data-tab="used"]').innerHTML = '사용 완료<span class="cnt">' + usedCount + '</span>';
  }

  function renderChips() {
    var box = $('#chips');
    var opts = ['전체'].concat(CATS);
    var base = state.tab === 'active' ? isActive : isUsedTab;
    box.innerHTML = opts.map(function (c) {
      var n = c === '전체' ? state.items.filter(base).length : state.items.filter(function (it) { return base(it) && it.category === c; }).length;
      return '<button class="chip' + (state.cat === c ? ' is-on' : '') + '" data-cat="' + esc(c) + '" role="tab" aria-selected="' + (state.cat === c) + '">' +
        esc(c) + '<span style="opacity:.55;font-weight:600;margin-left:3px">' + n + '</span></button>';
    }).join('');
  }

  function cardHtml(it) {
    var dd = ddayInfo(it);
    var done = it.used || isExpired(it);
    var thumb = it.photo
      ? '<img src="' + it.photo + '" alt="' + esc(it.name) + ' 사진" loading="lazy">'
      : '<span class="noimg"><svg><use href="#i-gift"/></svg></span>';
    var brand = it.brand ? '<span class="brand">' + esc(it.brand) + '</span>' : '<span class="brand" style="color:#a29892">기프티콘</span>';
    return '<button class="gcard' + (done ? ' is-done' : '') + '" data-id="' + esc(it.id) + '" aria-label="' + esc(it.name) + ' 상세 보기">' +
      '<span class="thumb">' + thumb + '</span>' +
      '<span class="body">' +
        '<span class="row1">' + brand +
          (it.category ? '<span class="cat">' + esc(CAT_PREFIX[it.category] || '') + ' ' + esc(it.category) + '</span>' : '') +
        '</span>' +
        '<span class="name">' + esc(it.name) + '</span>' +
        '<span class="meta">' +
          '<span class="dday ' + dd.cls + '">' + dd.label + '</span>' +
          '<span class="exp">' + fmtYmd(it.expiry) + '까지</span>' +
          (it.barcode ? '<span class="bc">바코드</span>' : '') +
        '</span>' +
      '</span>' +
    '</button>';
  }

  function renderList() {
    var list = visibleItems();
    var box = $('#list');
    if (state.storeError) {
      box.innerHTML = '<div class="empty"><div class="gift">🔒</div><h3>저장소를 열 수 없어요</h3><p>사생활 보호 모드에서는 기프티콘을 저장할 수 없어요.<br>일반 사파리 창에서 다시 열어 주세요.</p></div>';
      return;
    }
    if (!state.items.length) {
      box.innerHTML = '<div class="empty"><div class="gift">🎁</div><h3>아직 보관함이 비어 있어요</h3>' +
        '<p>기프티콘 사진을 올려 첫 보관함을 채워 보세요.<br>만료일이 가까운 것부터 자동으로 정렬해 드려요.</p>' +
        '<button class="btn btn-primary" id="emptyAdd"><svg><use href="#i-plus"/></svg> 기프티콘 추가</button></div>';
      return;
    }
    if (!list.length) {
      var isFiltered = state.q || state.cat !== '전체' || (state.tab === 'used' && state.usedFilter !== 'all');
      box.innerHTML = '<div class="empty sub"><div class="gift">' + (state.tab === 'active' ? '🍃' : '🗂️') + '</div>' +
        '<h3>' + (state.tab === 'active' ? '쓸 수 있는 기프티콘이 없어요' : '해당하는 기프티콘이 없어요') + '</h3>' +
        '<p>' + (isFiltered ? '검색어나 카테고리를 바꿔 보세요.' : '기프티콘을 추가하면 여기에 모여요.') + '</p>' +
        (isFiltered ? '<button class="btn btn-ghost btn-sm" id="resetFilter" style="margin-top:14px;display:inline-flex;width:auto;padding:10px 18px">필터 초기화</button>' : '') +
        '</div>';
      return;
    }
    box.innerHTML = list.map(cardHtml).join('');
  }

  function renderFootnote() {
    var total = state.items.length;
    var photos = state.items.filter(function (it) { return it.photo; }).length;
    var f = $('#footnote');
    if (!total) { f.textContent = '사진과 번호는 이 기기 브라우저에만 저장돼요.'; return; }
    f.textContent = '기프티콘 ' + total + '장 · 사진 ' + photos + '장 — 모두 이 기기 브라우저에만 저장돼요.';
    GBUsage().then(function (u) {
      if (u.usage) f.textContent = '기프티콘 ' + total + '장 · 사진 ' + photos + '장 · ' + bytes(u.usage) + ' 사용 — 이 기기 브라우저에만 저장돼요.';
    });
  }

  function render() {
    renderSummary();
    renderChips();
    renderList();
    renderFootnote();
    $('#usedSeg').hidden = state.tab !== 'used';
    $('#searchClear').hidden = !state.q;
  }

  /* ── 상세 ───────────────────────────── */
  var detailId = null;
  $('#detailClose').addEventListener('click', function () { closeSheet('detailSheet'); });
  function openDetail(id) {
    var it = state.items.find(function (x) { return x.id === id; });
    if (!it) return;
    detailId = id;
    renderDetail(it);
    openSheet('detailSheet');
  }

  function renderDetail(it) {
    var dd = ddayInfo(it);
    var d = dayDiff(it.expiry);
    var leftTxt = it.used ? '사용 완료 처리됨'
      : d === null ? '-'
      : d < 0 ? Math.abs(d) + '일 지남'
      : d === 0 ? '오늘까지'
      : d + '일 남음';
    var photo = it.photo
      ? '<div class="dt-photo" id="dtPhoto"><img src="' + it.photo + '" alt="' + esc(it.name) + ' 사진"><span class="zoom-tag"><svg><use href="#i-sun"/></svg>밝게 크게 보기</span></div>'
      : '<div class="dt-photo" id="dtPhoto"><div class="noimg"><svg><use href="#i-gift"/></svg>등록된 사진이 없어요</div></div>';
    var barcodeBlock = it.barcode
      ? '<div class="dt-barcode"><span class="bc-num">' + esc(it.barcode) + '</span>' +
        '<button class="bc-copy" data-act="copy"><svg><use href="#i-copy"/></svg>복사</button></div>'
      : '<div class="dt-barcode empty-bc">등록된 바코드 번호가 없어요</div>';

    $('#detailHeadTitle').textContent = it.used ? '사용한 기프티콘' : '기프티콘 정보';
    $('#detailBody').innerHTML =
      photo +
      '<div class="dt-main">' +
        '<div class="dt-brandrow">' +
          (it.brand ? '<span class="dt-brand">' + esc(it.brand) + '</span>' : '') +
          (it.category ? '<span class="dt-cat">' + esc(CAT_PREFIX[it.category] || '') + ' ' + esc(it.category) + '</span>' : '') +
        '</div>' +
        '<h3 class="dt-name" id="dtName">' + esc(it.name) + '</h3>' +
        '<div class="dt-exprow"><span class="dday ' + dd.cls + '">' + dd.label + '</span>' +
          '<span class="dt-exp">' + fmtYmdDow(it.expiry) + '까지</span></div>' +
      '</div>' +
      '<div class="dt-rows">' +
        '<div class="dt-row"><span class="k">만료일</span><span class="v">' + fmtYmdDow(it.expiry) + '</span></div>' +
        '<div class="dt-row"><span class="k">남은 기간</span><span class="v">' + esc(leftTxt) + '</span></div>' +
        '<div class="dt-row"><span class="k">카테고리</span><span class="v">' + esc(it.category || '-') + '</span></div>' +
        (it.memo ? '<div class="dt-row"><span class="k">메모</span><span class="v">' + esc(it.memo) + '</span></div>' : '') +
      '</div>' +
      barcodeBlock +
      '<div class="dt-actions">' +
        '<button class="btn btn-mint" data-act="scan"><svg><use href="#i-sun"/></svg> 매장 스캔 모드로 크게 보기</button>' +
        '<div class="btn-row">' +
          '<button class="btn btn-ghost btn-sm" data-act="toggle">' +
            '<svg><use href="' + (it.used ? '#i-undo' : '#i-check') + '"/></svg>' + (it.used ? '사용 취소' : '사용 완료') +
          '</button>' +
          '<button class="btn btn-ghost btn-sm" data-act="edit"><svg><use href="#i-edit"/></svg>수정</button>' +
          '<button class="btn btn-danger btn-sm" data-act="delete"><svg><use href="#i-trash"/></svg>삭제</button>' +
        '</div>' +
      '</div>';
  }

  $('#detailBody').addEventListener('click', function (e) {
    var it = state.items.find(function (x) { return x.id === detailId; });
    if (!it) return;
    var photoEl = e.target.closest('#dtPhoto');
    var actEl = e.target.closest('[data-act]');
    var act = actEl ? actEl.getAttribute('data-act') : (photoEl ? 'scan' : null);
    if (!act) return;

    if (act === 'scan') { openScan(it); return; }
    if (act === 'copy') {
      copyText(it.barcode).then(function (ok) {
        toast(ok ? '바코드 번호를 복사했어요' : '복사하지 못했어요');
      });
      return;
    }
    if (act === 'toggle') {
      var next = !it.used;
      it.used = next;
      it.usedAt = next ? new Date().toISOString() : null;
      it.updatedAt = new Date().toISOString();
      GBStore.put(it).then(function () {
        renderDetail(it);
        render();
        toast(next ? '사용 완료로 정리했어요' : '사용 가능으로 되돌렸어요');
      }).catch(function () { toast('저장하지 못했어요'); });
      return;
    }
    if (act === 'edit') {
      closeSheet('detailSheet');
      setTimeout(function () { openForm(it); }, 220);
      return;
    }
    if (act === 'delete') {
      askConfirm({
        title: '기프티콘 삭제',
        message: '“' + it.name + '”을(를) 보관함에서 지울까요?\n지운 뒤에는 되돌릴 수 없어요.',
        okText: '삭제',
        danger: true
      }).then(function (ok) {
        if (!ok) return;
        GBStore.remove(it.id).then(function () {
          state.items = state.items.filter(function (x) { return x.id !== it.id; });
          closeSheet('detailSheet');
          render();
          toast('삭제했어요');
        }).catch(function () { toast('삭제하지 못했어요'); });
      });
    }
  });

  function copyText(text) {
    if (!text) return Promise.resolve(false);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return fallbackCopy(text); });
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  /* ── 매장 스캔 모드 ─────────────────── */
  var wakeLock = null;
  function openScan(it) {
    var scan = $('#scanView');
    var img = $('#scanImg');
    if (it.photo) {
      img.src = it.photo;
      img.style.display = '';
      $('#scanImgWrap').style.display = '';
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
    }
    $('#scanBarcode').textContent = it.barcode || '';
    scan.hidden = false;
    document.body.classList.add('locked');
    if ('wakeLock' in navigator) {
      navigator.wakeLock.request('screen').then(function (lock) { wakeLock = lock; }).catch(function () {});
    }
  }
  function closeScan() {
    $('#scanView').hidden = true;
    if (!$('.sheet-root.open')) document.body.classList.remove('locked');
    if (wakeLock) { wakeLock.release().catch(function () {}); wakeLock = null; }
  }
  $('#scanClose').addEventListener('click', closeScan);

  /* ── 추가 / 수정 폼 ─────────────────── */
  var formCat = '카페·디저트';

  function openForm(item) {
    form.id = item ? item.id : null;
    form.photo = item && item.photo ? item.photo : null;
    form.ocrRun++;
    $('#formTitle').textContent = item ? '기프티콘 수정' : '기프티콘 추가';
    $('#fName').value = item ? item.name || '' : '';
    $('#fBrand').value = item ? item.brand || '' : '';
    $('#fExpiry').value = item ? item.expiry || '' : '';
    $('#fBarcode').value = item ? item.barcode || '' : '';
    $('#fMemo').value = item ? item.memo || '' : '';
    formCat = item && CATS.indexOf(item.category) >= 0 ? item.category : '카페·디저트';
    form.catTouched = !!(item && item.category);
    renderCatPick();
    setPhoto(form.photo);
    $('#ocrNote').hidden = true;
    $('#ocrNote').className = 'ocr-note';
    $('#formWarn').hidden = true;
    updateExpiryHint();
    openSheet('formSheet');
    var body = $('#formSheet .sheet-body');
    if (body) body.scrollTop = 0;
  }
  function closeForm() {
    form.ocrRun++;
    closeSheet('formSheet');
    $('#photoInput').value = '';
  }
  function setPhoto(dataUrl) {
    form.photo = dataUrl || null;
    var prev = $('#photoPreview');
    if (dataUrl) {
      prev.src = dataUrl;
      prev.hidden = false;
      $('#photoEmpty').hidden = true;
      $('#photoChange').hidden = false;
      $('#photoPick').style.borderStyle = 'solid';
    } else {
      prev.removeAttribute('src');
      prev.hidden = true;
      $('#photoEmpty').hidden = false;
      $('#photoChange').hidden = true;
      $('#photoPick').style.borderStyle = 'dashed';
    }
  }
  function renderCatPick() {
    $('#fCats').innerHTML = CATS.map(function (c) {
      return '<button type="button" class="cat-btn' + (formCat === c ? ' is-on' : '') + '" data-fcat="' + esc(c) + '" role="radio" aria-checked="' + (formCat === c) + '">' +
        CAT_PREFIX[c] + ' ' + esc(c) + '</button>';
    }).join('');
  }
  $('#fCats').addEventListener('click', function (e) {
    var b = e.target.closest('[data-fcat]');
    if (!b) return;
    formCat = b.getAttribute('data-fcat');
    form.catTouched = true;
    renderCatPick();
  });

  function suggestCategory(brand) {
    if (form.catTouched || !brand) return;
    var hit = BRANDS.find(function (b) { return brand.replace(/\s+/g, '').indexOf(b.replace(/\s+/g, '')) === 0; });
    var cat = hit && BRAND_CAT[hit];
    if (cat && cat !== formCat) { formCat = cat; renderCatPick(); }
  }
  $('#fBrand').addEventListener('blur', function () { suggestCategory($('#fBrand').value.trim()); });
  function updateExpiryHint() {
    var v = $('#fExpiry').value;
    var hint = $('#expiryHint');
    if (!v) { hint.textContent = '기프티콘에 적힌 유효기간을 넣어 주세요.'; hint.className = 'hint'; return; }
    var d = dayDiff(v);
    if (d === null) { hint.textContent = '날짜를 다시 확인해 주세요.'; hint.className = 'hint warn'; return; }
    if (d < 0) { hint.textContent = '이미 ' + Math.abs(d) + '일 지난 날짜예요 (만료로 표시돼요).'; hint.className = 'hint warn'; }
    else if (d === 0) { hint.textContent = '오늘이 마지막 날이에요!'; hint.className = 'hint warn'; }
    else { hint.textContent = '오늘부터 ' + d + '일 남았어요.'; hint.className = 'hint'; }
  }
  $('#fExpiry').addEventListener('change', updateExpiryHint);
  $('#fExpiry').addEventListener('input', updateExpiryHint);

  $('#photoInput').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('사진 파일만 올릴 수 있어요'); return; }
    var runId = ++form.ocrRun;
    toast('사진을 준비하는 중…', 1200);
    GBImage.fromFile(file).then(function (res) {
      if (runId !== form.ocrRun) return;
      setPhoto(res.dataUrl);
      startOcr(res.dataUrl, runId);
    }).catch(function (err) {
      console.error('[gifticon] 이미지 처리 실패', err);
      toast('사진을 읽지 못했어요. 다른 사진으로 해보세요.', 2600);
    });
  });

  /* ── OCR (Tesseract.js, 실패하면 조용히 넘어감) ── */
  var tesseractPromise = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (tesseractPromise) return tesseractPromise;
    tesseractPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
      s.async = true;
      s.onload = function () { window.Tesseract ? resolve(window.Tesseract) : reject(new Error('no-tesseract')); };
      s.onerror = function () { reject(new Error('cdn-failed')); };
      document.head.appendChild(s);
      setTimeout(function () { reject(new Error('timeout-load')); }, 15000);
    });
    tesseractPromise.catch(function () { tesseractPromise = null; });
    return tesseractPromise;
  }

  function ocrStatus(kind, text) {
    var note = $('#ocrNote');
    note.hidden = false;
    note.className = 'ocr-note' + (kind === 'ok' ? ' ok' : kind === 'miss' ? ' miss' : '');
    var spinner = kind === 'run' ? '<span class="spinner" aria-hidden="true"></span>' : '';
    note.innerHTML = spinner + '<span id="ocrText">' + esc(text) + '</span>';
  }

  function startOcr(dataUrl, runId) {
    ocrStatus('run', '사진에서 글자를 읽는 중…');
    var timeout = new Promise(function (_, reject) { setTimeout(function () { reject(new Error('ocr-timeout')); }, 40000); });
    var prep = preprocessForOcr(dataUrl).catch(function () { return dataUrl; });
    Promise.race([prep.then(function (url) { return runTesseract(url); }), timeout]).then(function (text) {
      if (runId !== form.ocrRun) return;
      var found = parseOcr(text);
      var filled = [];
      if (found.expiry && !$('#fExpiry').value) {
        $('#fExpiry').value = found.expiry;
        updateExpiryHint();
        filled.push('만료일');
      }
      if (found.brand && !$('#fBrand').value) { $('#fBrand').value = found.brand; filled.push('브랜드'); suggestCategory(found.brand); }
      if (found.barcode && !$('#fBarcode').value) { $('#fBarcode').value = found.barcode; filled.push('바코드'); }
      if (filled.length) ocrStatus('ok', '사진에서 찾아서 채운 항목 — ' + filled.join(', ') + ' · 저장 전에 한 번 확인해 주세요.');
      else ocrStatus('miss', '자동으로 찾은 값이 없어요. 직접 입력해 주세요.');
    }).catch(function (err) {
      if (runId !== form.ocrRun) return;
      console.warn('[gifticon] OCR 건너뜀', err && err.message);
      ocrStatus('miss', '자동 인식은 건너뛰었어요. 직접 입력해 주세요.');
    });
  }

  /* OCR용 전처리: 2배 확대 + 회색조 + 자동 대비. 밝은 이미지는 글자만 남겨 이진화 */
  function preprocessForOcr(dataUrl) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () {
        try {
          var w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
          var scale = Math.min(2, Math.max(1, 1100 / Math.max(1, w0)));
          var w = Math.round(w0 * scale), h = Math.round(h0 * scale);
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
          ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, w, h);
          var data = ctx.getImageData(0, 0, w, h);
          var px = data.data, n = w * h, i, g;
          var hist = new Uint32Array(256);
          for (i = 0; i < px.length; i += 4) {
            g = (px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114) | 0;
            px[i] = px[i + 1] = px[i + 2] = g;
            hist[g]++;
          }
          // 2% / 98% 지점으로 명암 펼치기
          var lo = 0, hi = 255, acc = 0, loCut = n * 0.02, hiCut = n * 0.98;
          for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= loCut) { lo = i; break; } }
          acc = 0;
          for (i = 0; i < 256; i++) { acc += hist[i]; if (acc >= hiCut) { hi = i; break; } }
          var range = Math.max(1, hi - lo);
          var darkTotal = 0;
          for (i = 0; i < px.length; i += 4) {
            var v = Math.max(0, Math.min(255, Math.round((px[i] - lo) * 255 / range)));
            px[i] = px[i + 1] = px[i + 2] = v;
            if (v < 100) darkTotal++;
          }
          var darkRatio = darkTotal / n;
          // 대부분이 밝은 바탕이면(기프티콘 화면/종이) 글자를 또렷하게 이진화
          if (darkRatio < 0.35) {
            for (i = 0; i < px.length; i += 4) {
              var b = px[i] > 168 ? 255 : 0;
              px[i] = px[i + 1] = px[i + 2] = b;
            }
          }
          ctx.putImageData(data, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        } catch (e) { reject(e); }
      };
      img.onerror = function () { reject(new Error('preprocess-failed')); };
      img.src = dataUrl;
    });
  }

  function runTesseract(dataUrl) {
    return loadTesseract().then(function (T) {
      return T.createWorker('kor+eng', 1, {
        logger: function (m) {
          if (m.status === 'recognizing text' && $('#ocrText')) {
            $('#ocrText').textContent = '사진에서 글자를 읽는 중… ' + Math.round((m.progress || 0) * 100) + '%';
          }
        }
      });
    }).then(function (worker) {
      return worker.recognize(dataUrl).then(function (res) {
        var text = (res && res.data && res.data.text) || '';
        return worker.terminate().then(function () { return text; });
      }, function (e) {
        return worker.terminate().then(function () { throw e; });
      });
    });
  }

  function parseOcr(text) {
    var out = { expiry: null, brand: null, barcode: null };
    if (!text) return out;
    var flat = text.replace(/\u00a0/g, ' ').replace(/[|]/g, ' ');
    var comp = flat.replace(/\s+/g, '');

    // 1) 만료일
    var today = parseYmd(todayYmd());
    var cands = [];
    function pushDate(y, m, d) {
      y = +y; m = +m; d = +d;
      if (y < 100) y += 2000;
      if (y < 2018 || y > 2038) return;
      if (m < 1 || m > 12 || d < 1 || d > 31) return;
      var dt = new Date(y, m - 1, d);
      if (dt.getMonth() !== m - 1 || dt.getDate() !== d) return;
      cands.push(y + '-' + pad(m) + '-' + pad(d));
    }
    var re1 = /(20\d{2})\s*[.\-\/년]\s*(\d{1,2})\s*[.\-\/월]\s*(\d{1,2})\s*일?/g, m1;
    while ((m1 = re1.exec(flat))) pushDate(m1[1], m1[2], m1[3]);
    var re2 = /(^|[^\d])(2[0-9])\s*[.\-\/]\s*(\d{1,2})\s*[.\-\/]\s*(\d{1,2})(?!\d)/g, m2;
    while ((m2 = re2.exec(flat))) pushDate(m2[2], m2[3], m2[4]);
    if (cands.length) {
      var uniq = cands.filter(function (v, i, a) { return a.indexOf(v) === i; });
      var future = uniq.filter(function (s) { var dd = dayDiff(s); return dd >= -1; });
      out.expiry = future.length
        ? future.sort(function (a, b) { return dayDiff(a) - dayDiff(b); })[0]
        : uniq.sort(function (a, b) { return b.localeCompare(a); })[0];
    }

    // 2) 브랜드
    var brandHit = BRANDS.find(function (b) {
      return comp.indexOf(b.replace(/\s+/g, '')) >= 0 ||
        flat.toLowerCase().indexOf(b.toLowerCase()) >= 0;
    });
    if (brandHit) out.brand = brandHit === '베스킨' ? '배스킨라빈스' : brandHit;

    // 3) 바코드 (12~24자리) — 숫자만 있는 줄을 우선 찾고, 없으면 전체에서 찾기
    var best = null;
    var lines = flat.split(/\n+/);
    for (var li = 0; li < lines.length; li++) {
      var line = lines[li];
      var digitsLine = line.replace(/\D/g, '');
      if (digitsLine.length < 12 || digitsLine.length > 24) continue;
      var noise = line.replace(/[\d\s\-·]/g, '').length;
      if (noise > 2) continue;
      if (!best || digitsLine.length > best.length) best = digitsLine;
    }
    if (!best) {
      var re3 = /(?:\d[\s\-]?){12,24}/g, m3;
      while ((m3 = re3.exec(flat))) {
        var digits = m3[0].replace(/\D/g, '');
        if (digits.length >= 12 && digits.length <= 24 && (!best || digits.length > best.length)) best = digits;
      }
    }
    if (best) out.barcode = best;
    return out;
  }

  $('#formSave').addEventListener('click', saveForm);
  $('#formCancel').addEventListener('click', closeForm);

  function saveForm() {
    if (form.saving) return;
    var name = $('#fName').value.trim();
    var brand = $('#fBrand').value.trim();
    var expiry = $('#fExpiry').value;
    var barcode = $('#fBarcode').value.replace(/[^\d]/g, '');
    var memo = $('#fMemo').value.trim();
    var warn = $('#formWarn');
    if (!name) {
      warn.textContent = '상품명을 입력해 주세요.';
      warn.hidden = false;
      $('#fName').focus();
      return;
    }
    if (!expiry || !parseYmd(expiry)) {
      warn.textContent = '만료일을 골라 주세요.';
      warn.hidden = false;
      $('#fExpiry').focus();
      return;
    }
    warn.hidden = true;
    form.saving = true;

    var existing = form.id ? state.items.find(function (x) { return x.id === form.id; }) : null;
    var now = new Date().toISOString();
    var item = {
      id: form.id || uid(),
      name: name,
      brand: brand,
      category: formCat,
      expiry: expiry,
      barcode: barcode,
      memo: memo,
      photo: form.photo || null,
      used: existing ? !!existing.used : false,
      usedAt: existing ? existing.usedAt || null : null,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now
    };
    GBStore.put(item).then(function () {
      var i = state.items.findIndex(function (x) { return x.id === item.id; });
      if (i >= 0) state.items[i] = item; else state.items.push(item);
      form.saving = false;
      closeForm();
      if (state.tab === 'used' && isActive(item)) { state.tab = 'active'; syncTabs(); }
      render();
      var dd = dayDiff(item.expiry);
      if (!existing) {
        toast(dd >= 0 && dd <= 7 ? '담았어요 · ' + (dd === 0 ? '오늘까지예요!' : 'D-' + dd + ' 임박!') : '보관함에 담았어요');
      } else {
        toast('수정했어요');
      }
    }).catch(function (err) {
      form.saving = false;
      console.error('[gifticon] 저장 실패', err);
      warn.textContent = '저장하지 못했어요. 저장 공간이 가득 찼을 수 있어요.';
      warn.hidden = false;
    });
  }

  /* ── 백업 / 복원 ────────────────────── */
  function openBackup() {
    var total = state.items.length;
    var photos = state.items.filter(function (it) { return it.photo; }).length;
    var usedN = state.items.filter(function (it) { return it.used; }).length;
    $('#backupStats').innerHTML =
      '<div><b>' + total + '</b><span>전체</span></div>' +
      '<div><b>' + photos + '</b><span>사진</span></div>' +
      '<div><b>' + usedN + '</b><span>사용 완료</span></div>';
    $('#btnExport').disabled = false;
    $('#iosTip').hidden = !(!isStandalone() && /iphone|ipad|ipod/i.test(navigator.userAgent));
    GBUsage().then(function (u) {
      if (u.usage) {
        $('#backupStats').innerHTML =
          '<div><b>' + total + '</b><span>전체</span></div>' +
          '<div><b>' + photos + '</b><span>사진</span></div>' +
          '<div><b>' + bytes(u.usage) + '</b><span>사용 중</span></div>';
      }
    });
    openSheet('backupSheet');
  }

  $('#btnBackup').addEventListener('click', openBackup);
  $('#backupClose').addEventListener('click', function () { closeSheet('backupSheet'); });

  $('#btnExport').addEventListener('click', function () {
    if (!state.items.length) { toast('내보낼 기프티콘이 없어요'); return; }
    var now = new Date();
    var payload = {
      app: 'gifticon-box',
      version: 1,
      exportedAt: now.toISOString(),
      count: state.items.length,
      items: state.items
    };
    var blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = '기프티콘-백업-' + now.getFullYear() + pad(now.getMonth() + 1) + pad(now.getDate()) + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1500);
    toast('백업 파일을 내려받았어요', 2600);
  });

  $('#btnImport').addEventListener('click', function () { $('#importInput').click(); });
  $('#importInput').addEventListener('change', function (e) {
    var file = e.target.files && e.target.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        var raw = Array.isArray(data) ? data : (data && Array.isArray(data.items) ? data.items : null);
        if (!raw) throw new Error('no-items');
        var clean = raw.map(sanitizeImported).filter(Boolean);
        if (!clean.length) throw new Error('empty');
        askConfirm({
          title: '백업 불러오기',
          message: clean.length + '장을 불러올까요?\n같은 기프티콘은 덮어쓰고, 없는 것은 새로 담아요.',
          okText: '불러오기'
        }).then(function (ok) {
          if (!ok) return;
          var existingIds = {};
          state.items.forEach(function (it) { existingIds[it.id] = true; });
          var added = clean.filter(function (it) { return !existingIds[it.id]; }).length;
          GBStore.putMany(clean).then(function () {
            return loadItems();
          }).then(function () {
            closeSheet('backupSheet');
            render();
            toast(added + '장 새로 담고 ' + (clean.length - added) + '장 덮어썼어요', 2800);
            $('#importInput').value = '';
          }).catch(function () { toast('불러오지 못했어요'); });
        });
      } catch (err) {
        console.error('[gifticon] 가져오기 실패', err);
        toast('백업 파일을 읽지 못했어요. 이 앱에서 내보낸 JSON인지 확인해 주세요.', 3200);
        $('#importInput').value = '';
      }
    };
    reader.onerror = function () { toast('파일을 열지 못했어요'); };
    reader.readAsText(file);
  });

  function sanitizeImported(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = typeof raw.name === 'string' ? raw.name.trim() : '';
    var expiry = typeof raw.expiry === 'string' ? raw.expiry.trim() : '';
    if (!name || !parseYmd(expiry)) return null;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      name: name.slice(0, 120),
      brand: typeof raw.brand === 'string' ? raw.brand.trim().slice(0, 60) : '',
      category: CATS.indexOf(raw.category) >= 0 ? raw.category : '상품권·기타',
      expiry: expiry,
      barcode: typeof raw.barcode === 'string' ? raw.barcode.replace(/[^\d]/g, '').slice(0, 24) : '',
      memo: typeof raw.memo === 'string' ? raw.memo.slice(0, 500) : '',
      photo: typeof raw.photo === 'string' && /^data:image\//.test(raw.photo) ? raw.photo : null,
      used: !!raw.used,
      usedAt: typeof raw.usedAt === 'string' ? raw.usedAt : null,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  /* ── 이벤트 ─────────────────────────── */
  $('#btnAdd').addEventListener('click', function () { openForm(null); });
  $('#list').addEventListener('click', function (e) {
    var card = e.target.closest('.gcard');
    if (card) { openDetail(card.getAttribute('data-id')); return; }
    if (e.target.closest('#emptyAdd')) { openForm(null); return; }
    if (e.target.closest('#resetFilter')) {
      state.q = ''; state.cat = '전체'; state.usedFilter = 'all';
      $('#search').value = '';
      $$('.seg-btn').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-used') === 'all'); });
      syncTabs();
      render();
    }
  });
  $('#chips').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cat]');
    if (!b) return;
    state.cat = b.getAttribute('data-cat');
    renderChips();
    renderList();
  });
  $$('.tab').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tab = btn.getAttribute('data-tab');
      syncTabs();
      render();
    });
  });
  function syncTabs() {
    $$('.tab').forEach(function (b) {
      var on = b.getAttribute('data-tab') === state.tab;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  $$('.seg-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.usedFilter = btn.getAttribute('data-used');
      $$('.seg-btn').forEach(function (b) { b.classList.toggle('is-on', b === btn); });
      renderList();
    });
  });
  var searchTimer = null;
  $('#search').addEventListener('input', function (e) {
    clearTimeout(searchTimer);
    var v = e.target.value.trim().toLowerCase();
    $('#searchClear').hidden = !v;
    searchTimer = setTimeout(function () {
      state.q = v;
      renderList();
    }, 110);
  });
  $('#searchClear').addEventListener('click', function () {
    $('#search').value = '';
    state.q = '';
    $('#searchClear').hidden = true;
    renderList();
  });

  /* ── 시작 ───────────────────────────── */
  function init() {
    $('#brandList').innerHTML = BRANDS.map(function (b) { return '<option value="' + esc(b) + '">'; }).join('');
    $('#sumToday').textContent = todayYmd().slice(5).replace('-', '.');
    loadItems().then(function () {
      render();
      if (state.storeError) return;
      if (state.items.length === 0) $('#footnote').textContent = '사진과 번호는 이 기기 브라우저에만 저장돼요.';
    });
    // 하루가 바뀌면 D-day 갱신
    var day = todayYmd();
    setInterval(function () {
      if (todayYmd() !== day) {
        day = todayYmd();
        render();
      }
    }, 60000);

    // 서비스 워커(오프라인에서도 열리도록)
    if ('serviceWorker' in navigator && location.protocol === 'https:') {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function (e) {
          console.warn('[gifticon] 서비스워커 등록 실패', e && e.message);
        });
      });
    }
  }

  window.GBApp = { state: state, parseOcr: parseOcr, dayDiff: dayDiff };
  init();
})();
