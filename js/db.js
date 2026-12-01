/* 로컬 저장소(IndexedDB) — 모든 데이터는 이 기기 브라우저 안에만 저장됩니다. */
(function (global) {
  'use strict';

  var DB_NAME = 'gifticon-box';
  var DB_VERSION = 1;
  var STORE = 'gifticons';
  var dbPromise = null;

  function open() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!('indexedDB' in global)) return reject(new Error('no-indexeddb'));
      var req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = function (e) {
        var db = e.target.result;
        if (!db.objectStoreNames.contains(STORE)) {
          var store = db.createObjectStore(STORE, { keyPath: 'id' });
          store.createIndex('expiry', 'expiry', { unique: false });
        }
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('db-open-failed')); };
      req.onblocked = function () { reject(new Error('db-blocked')); };
    });
    return dbPromise;
  }

  function tx(mode) {
    return open().then(function (db) {
      return db.transaction(STORE, mode).objectStore(STORE);
    });
  }

  function reqToPromise(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
  }

  var Store = {
    all: function () {
      return tx('readonly').then(function (store) { return reqToPromise(store.getAll()); })
        .then(function (list) { return list || []; });
    },
    put: function (item) {
      return tx('readwrite').then(function (store) { return reqToPromise(store.put(item)); });
    },
    putMany: function (items) {
      return open().then(function (db) {
        return new Promise(function (resolve, reject) {
          var t = db.transaction(STORE, 'readwrite');
          var store = t.objectStore(STORE);
          items.forEach(function (it) { store.put(it); });
          t.oncomplete = function () { resolve(items.length); };
          t.onerror = function () { reject(t.error); };
          t.onabort = function () { reject(t.error || new Error('aborted')); };
        });
      });
    },
    remove: function (id) {
      return tx('readwrite').then(function (store) { return reqToPromise(store.delete(id)); });
    },
    clear: function () {
      return tx('readwrite').then(function (store) { return reqToPromise(store.clear()); });
    }
  };

  /* 이미지 리사이즈: 긴 변 기준 최대 1200px, JPEG 0.85 */
  function readFile(file) {
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () { resolve(fr.result); };
      fr.onerror = function () { reject(fr.error); };
      fr.readAsDataURL(file);
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('image-load-failed')); };
      img.src = src;
    });
  }

  function resize(dataUrl, maxSide, quality) {
    maxSide = maxSide || 1200;
    quality = quality || 0.85;
    return loadImage(dataUrl).then(function (img) {
      var w = img.naturalWidth || img.width;
      var h = img.naturalHeight || img.height;
      if (!w || !h) throw new Error('bad-image');
      var scale = Math.min(1, maxSide / Math.max(w, h));
      var tw = Math.max(1, Math.round(w * scale));
      var th = Math.max(1, Math.round(h * scale));
      if (scale === 1 && dataUrl.length < 900000) return { dataUrl: dataUrl, w: tw, h: th, size: dataUrl.length };
      var canvas = document.createElement('canvas');
      canvas.width = tw; canvas.height = th;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, tw, th);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, tw, th);
      var out = canvas.toDataURL('image/jpeg', quality);
      return { dataUrl: out, w: tw, h: th, size: out.length };
    });
  }

  function fromFile(file) {
    return readFile(file).then(function (raw) { return resize(raw, 1200, 0.85); });
  }

  function usage() {
    if (navigator.storage && navigator.storage.estimate) {
      return navigator.storage.estimate().then(function (e) {
        return { usage: e.usage || 0, quota: e.quota || 0 };
      }).catch(function () { return { usage: 0, quota: 0 }; });
    }
    return Promise.resolve({ usage: 0, quota: 0 });
  }

  global.GBStore = Store;
  global.GBImage = { fromFile: fromFile, resize: resize, readFile: readFile };
  global.GBUsage = usage;
})(window);
