(() => {
  'use strict';

  const REPOSITORY = 'azhangxy/framebook';
  const BRANCH = 'main';
  const DB_NAME = 'framebook/' + REPOSITORY;
  const CATALOG = 'data.js';
  const BAD_DATA = '图集格式不正确，请使用本站导出的备份。';
  const STALE = 'GitHub 上的图集已更新。请先导出本地备份，刷新并恢复线上版本后再编辑。';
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

  // Use the same whitelist for the editor, backups and the published catalog.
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
        description: text(item.description, 5000), photos: item.photos.map(photo),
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

  function github(token) {
    return async (path, method = 'GET', body, raw = false) => {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 90000);
      try {
        const response = await fetch('https://api.github.com/repos/' + REPOSITORY + path, {
          method, credentials: 'omit', cache: 'no-store', redirect: 'error',
          referrerPolicy: 'no-referrer', signal: controller.signal,
          headers: {
            Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
            Authorization: 'Bearer ' + token,
            ...(body && {'Content-Type': 'application/json'})
          },
          body: body && JSON.stringify(body)
        });
        if (!response.ok) {
          const limited = response.status === 429 || response.headers.get('x-ratelimit-remaining') === '0';
          const messages = {
            401: 'GitHub 令牌无效或已过期，请重新创建令牌。',
            403: '请检查令牌是否有此仓库的 Contents 读写权限及分支写入权限。',
            404: '找不到 GitHub 仓库或分支，请检查仓库和令牌权限。',
            409: STALE,
            422: method === 'PATCH' ? STALE : 'GitHub 拒绝了此次更改，请检查文件大小和仓库规则。'
          };
          throw new Error(limited ? 'GitHub 请求已达上限，请稍后再试。'
            : (messages[response.status] || 'GitHub 暂时不可用，请稍后再试。'));
        }
        return await (raw ? response.text() : response.json());
      } catch (error) {
        if (error.name === 'Error') throw error;
        throw new Error('连接 GitHub 失败，请检查网络和仓库的提交记录后重试。');
      } finally { clearTimeout(timeout); }
    };
  }

  async function imagePath(src) {
    const format = src.slice(11, src.indexOf(';'));
    const bytes = Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), c => c.charCodeAt(0));
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hash = Array.from(digest, b => b.toString(16).padStart(2, '0')).join('');
    return 'assets/uploads/' + hash + '.' + (format === 'jpeg' ? 'jpg' : format);
  }

  // Parse data.js as JSON only. Never execute a script retrieved from the API.
  function readRemote(source) {
    try {
      const json = /^\s*window\.FRAME_DATA\s*=\s*(\{[\s\S]*\})\s*;?\s*$/.exec(source);
      if (json) return JSON.stringify(catalog(JSON.parse(json[1])));
    } catch { /* Refuse to overwrite an unexpected file. */ }
    throw new Error('GitHub 上的 data.js 格式已变化，已停止发布。');
  }

  async function publish(token, progress = () => {}) {
    check(window.isSecureContext && crypto.subtle, '发布需要 HTTPS 或本机安全环境。');
    check(typeof token === 'string' && token.trim(), '请输入 GitHub 令牌。');
    const api = github(token.trim());
    return enqueue(async () => {
      check(dirty, '当前没有待发布的修改。');
      await transaction(null, true);
      progress('正在检查 GitHub 版本…');
      const {object: head} = await api('/git/ref/heads/' + BRANCH);
      const parent = await api('/git/commits/' + head.sha);
      const root = await api('/git/trees/' + parent.tree.sha + '?recursive=1');
      check(!root.truncated, '仓库文件过多，无法安全核对照片。');
      const files = new Map(root.tree.filter(file => file.type === 'blob').map(file => [file.path, file.sha]));
      check(files.has(CATALOG), '仓库根目录缺少 data.js，无法发布。');
      const remote = readRemote(await api('/git/blobs/' + files.get(CATALOG), 'GET', undefined, true));
      const data = catalog(draft), uploads = new Map();
      for (const entry of data.entries) {
        for (const picture of entry.photos) {
          if (picture.src.startsWith('data:')) {
            const path = await imagePath(picture.src);
            if (!files.has(path)) uploads.set(path, picture.src.split(',')[1]);
            picture.src = path;
          } else {
            check(files.has(picture.src), 'GitHub 仓库缺少图集中的照片，请先恢复原文件。');
          }
        }
      }
      const next = JSON.stringify(data);
      // A previous PATCH might have succeeded despite a dropped connection.
      check(remote === base || remote === next, STALE);
      let url = parent.html_url;
      if (remote !== next || uploads.size) {
        const tree = [];
        for (const [path, content] of uploads) {
          progress('正在上传照片 ' + (tree.length + 1) + ' / ' + uploads.size);
          const blob = await api('/git/blobs', 'POST', {content, encoding: 'base64'});
          tree.push({path, type: 'blob', mode: '100644', sha: blob.sha});
          if (uploads.size > 3) await new Promise(resolve => setTimeout(resolve, 1000));
        }
        progress('正在提交图集…');
        tree.push({path: CATALOG, type: 'blob', mode: '100644',
          content: 'window.FRAME_DATA = ' + JSON.stringify(data, null, 2) + ';\n'});
        const updated = await api('/git/trees', 'POST', {base_tree: parent.tree.sha, tree});
        const commit = await api('/git/commits', 'POST', {
          message: '更新摄影图集', tree: updated.sha, parents: [head.sha]
        });
        // Publish the catalog and all images together. Never force-push.
        await transaction(null, true);
        await api('/git/refs/heads/' + BRANCH, 'PATCH', {sha: commit.sha, force: false});
        url = commit.html_url;
      }
      const book = {
        data: draft, dirty: false, base: next,
        pending: [...new Set([...pending, seed, base])]
      };
      try { await transaction({book}); }
      catch { throw new Error('GitHub 已发布，但本地记录未更新。请先导出备份再刷新。'); }
      remember(book);
      return {data: catalog(draft), url};
    });
  }

  window.FrameStore = Object.freeze({
    load, save, saveFavorites, reset, exportBackup, importBackup, publish,
    get dirty() { return dirty; }
  });
})();
