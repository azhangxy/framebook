(() => {
  'use strict';

  const REPOSITORY = 'azhangxy/framebook';
  const DB_NAME = 'framebook/' + REPOSITORY;
  const BAD_DATA = '图集格式不正确，请使用本站导出的备份。';
  const TAB_CHANGED = '其他标签页已保存更改，请刷新后再试。';
  let database, seed, base, draft, dirty = false, pending = [];
  const revisions = {book: 0, stars: 0};

  function check(condition, message = BAD_DATA) {
    if (!condition) throw new Error(message);
  }

  function text(value, max, allowEmpty = false) {
    check(typeof value === 'string' && value.length <= max && (allowEmpty || value.trim()));
    return value;
  }

  function id(value) {
    check(/^[a-zA-Z0-9_-]+$/.test(text(value, 100)));
    return value;
  }

  function photo(item) {
    const src = item?.src;
    check(typeof src === 'string');
    if (src.startsWith('data:')) {
      check(src.length <= 12 * 1024 * 1024, '照片太大，请压缩后再添加。');
      const prefix = /^data:image\/(jpeg|webp|png);base64,/.exec(src);
      check(prefix, '只支持 JPEG、WebP 和 PNG 照片。');
      const encoded = src.slice(prefix[0].length);
      check(encoded.length % 4 === 0 && /^[A-Za-z0-9+/]+={0,2}$/.test(encoded));
      const signature = {jpeg: '/9j/', webp: 'UklGR', png: 'iVBORw0KGgo'};
      check(encoded.startsWith(signature[prefix[1]]));
    } else {
      check(src.length <= 300 && /^(?:assets|images|photos)\/(?:[\w-]+\/)*[\w.-]+\.(?:webp|jpe?g|png|avif)$/i.test(src));
    }
    return {src, alt: text(item.alt ?? '', 200, true)};
  }

  // Use the same whitelist for the editor, backups and the local catalog.
  function catalog(value) {
    check(Array.isArray(value?.categories) && Array.isArray(value.entries));
    const categoryIds = new Set(), names = new Set(), entryIds = new Set();
    const categories = value.categories.map(item => {
      const key = id(item?.id), name = text(item.name, 40).trim();
      check(!categoryIds.has(key) && !names.has(name), '分类重复，请换一个名称。');
      categoryIds.add(key);
      names.add(name);
      return {id: key, name};
    });
    const entries = value.entries.map(item => {
      const key = id(item?.id);
      check(!entryIds.has(key) && categoryIds.has(item.category));
      entryIds.add(key);
      check(Number.isSafeInteger(item.createdAt) && item.createdAt >= 0);
      check(Array.isArray(item.photos) && item.photos.length > 0 && item.photos.length <= 50,
        '每个图集需要 1 至 50 张照片。');
      return {
        id: key, category: item.category, title: text(item.title, 100),
        description: text(item.description, 5000, true), photos: item.photos.map(photo),
        createdAt: item.createdAt
      };
    });
    return {categories, entries};
  }

  function stars(items, data) {
    check(Array.isArray(items));
    const valid = new Set(data.entries.map(entry => entry.id));
    return [...new Set(items.map(id).filter(item => valid.has(item)))];
  }

  function exportBackup(data, favorites) {
    const clean = catalog(data);
    return JSON.stringify({version: 1, data: clean, favorites: stars(favorites, clean)}, null, 2);
  }

  function importBackup(source) {
    let backup;
    try { backup = JSON.parse(source); }
    catch { throw new Error(BAD_DATA); }
    check(backup?.version === 1, '无法识别备份版本，请选择本站导出的 JSON 文件。');
    const data = catalog(backup.data);
    return {data, favorites: stars(backup.favorites, data)};
  }

  function storageError(error) {
    return new Error(error?.name === 'QuotaExceededError'
      ? '浏览器存储空间不足，请先导出备份，腾出空间后再保存。'
      : '浏览器无法存储数据，请允许本站使用本地存储并退出隐私浏览。');
  }

  function openDB() {
    return new Promise((resolve, reject) => {
      let request;
      try { request = indexedDB.open(DB_NAME, 1); }
      catch (error) { reject(storageError(error)); return; }
      request.onupgradeneeded = () => request.result.createObjectStore('local');
      request.onerror = () => reject(storageError(request.error));
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => db.close();
        resolve(db);
      };
    });
  }

  // Revision checks and writes happen in one transaction, even across tabs.
  function transaction(changes, verifyBook = false) {
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = database.transaction('local', changes ? 'readwrite' : 'readonly'); }
      catch (error) { reject(storageError(error)); return; }
      const store = tx.objectStore('local'), result = {};
      let conflict = false;
      for (const key of verifyBook ? ['book'] : Object.keys(changes || revisions)) {
        const request = store.get(key);
        request.onsuccess = () => {
          if (conflict) return;
          const {rev = 0, value} = request.result || {};
          if ((changes || verifyBook) && rev !== revisions[key]) {
            conflict = true;
            tx.abort();
            return;
          }
          result[key] = changes ? {rev: rev + 1, value: changes[key]} : {rev, value};
          if (changes) store.put(result[key], key);
        };
      }
      tx.onabort = () => reject(conflict ? new Error(TAB_CHANGED) : storageError(tx.error));
      tx.oncomplete = () => {
        for (const key of Object.keys(result)) revisions[key] = result[key].rev;
        resolve(result);
      };
    });
  }

  // Serialize rapid edits. A failed write leaves the last good snapshot intact.
  let previous = Promise.resolve();
  function enqueue(action) {
    const next = previous.then(action);
    previous = next.catch(() => {});
    return next;
  }

  function remember(snapshot) {
    draft = snapshot?.data ?? JSON.parse(seed);
    base = snapshot?.base ?? seed;
    dirty = !!snapshot?.dirty;
    pending = snapshot?.pending ?? [];
  }

  function load(initial = window.FRAME_DATA) {
    return enqueue(async () => {
      seed = JSON.stringify(catalog(initial));
      database ||= await openDB();
      const {book, stars: savedStars} = await transaction();
      const saved = book.value;
      // Pages can serve the old version for a while, or indefinitely on file://.
      // Keep the inline photos until the new version has actually arrived.
      const waiting = saved && saved.base !== seed && saved.pending.includes(seed);
      remember(saved?.dirty || waiting ? saved : null);
      return {data: catalog(draft), favorites: stars(savedStars.value ?? [], draft), dirty};
    });
  }

  async function save(data, favorites) {
    const clean = catalog(data);
    const favoritesCopy = favorites === undefined ? undefined : stars(favorites, clean);
    return enqueue(async () => {
      const book = {data: clean, base, dirty: true, pending};
      await transaction(favoritesCopy ? {book, stars: favoritesCopy} : {book});
      remember(book);
    });
  }

  async function saveFavorites(favorites) {
    check(Array.isArray(favorites));
    const copy = favorites.map(id);
    return enqueue(async () => { await transaction({stars: stars(copy, draft)}); });
  }

  function reset() {
    return enqueue(async () => {
      await transaction({book: null});
      remember(null);
      const {stars: current} = await transaction();
      return {data: catalog(draft), favorites: stars(current.value ?? [], draft), dirty};
    });
  }

  window.FrameStore = Object.freeze({
    load, save, saveFavorites, reset, exportBackup, importBackup,
    get dirty() { return dirty; }
  });
})();
