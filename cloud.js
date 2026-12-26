(() => {
  'use strict';

  const {url, key} = window.FRAME_CLOUD || {};
  const FIELDS = 'id,owner_id,title,description,category,photos,shared,version,created_at';
  const BUCKET = 'framebook';
  const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const photoKey = new RegExp(`^${UUID}/${UUID}/${UUID}\\.(?:jpg|png|webp)$`);
  const conflict = '这组灵感已被修改或删除，请刷新后重试。';
  const expired = '登录状态已改变，请重新登录后操作。';
  const network = '无法连接云端，请检查网络后重试。';

  let auth, active, ready, notify;
  function noCache(target, options) {
    if (String(target).startsWith(url+'/storage/v1/object/') && (!options?.method || options.method==='GET')) {
      const fresh=new URL(String(target));
      fresh.searchParams.set('cacheNonce',crypto.randomUUID());
      target=fresh.href;
    }
    return fetch(target, {
      ...options, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', redirect:'error'
    });
  }
  class Feedback extends Error {}
  function requireValid(ok, message) { if (!ok) throw new Feedback(message); }

  // Never expose raw database messages, auth details, object paths or request URLs.
  function friendly(e) {
    if (e instanceof Feedback) return e;
    const code = e?.code, status = Number(e?.status || e?.statusCode);
    let message = '云端操作未完成，请刷新后重试。';
    if (code === 'invalid_credentials' || code === 'email_not_confirmed') message = '账号或密码不正确。';
    else if (code === 'weak_password') message = '请使用更长、更安全的密码。';
    else if (code === 'same_password') message = '新密码不能与原密码相同。';
    else if (status === 401 || code === 'PGRST301' || code === 'PGRST303' || code === 'session_not_found') message = expired;
    else if (status === 429 || code === 'over_request_rate_limit') message = '尝试次数过多，请稍后再试。';
    else if (status === 403 || code === '42501') message = '没有权限访问或修改这项内容。';
    else if (status === 413 || code === 'EntityTooLarge') message = '有照片过大，请压缩后再试。';
    else if (code === '23505') message = '名称或记录已存在，请确认后重试。';
    else if (code === '23503') message = '分类不存在或仍在使用中，请刷新后检查。';
    else if (code === 'PGRST116') message = conflict;
    else if (code === '23514' || code === '22001') message = '请检查图集内容和字数。';
    else if (e instanceof TypeError || !code || /network|failed to fetch|abort|timeout/i.test(e?.message)) message = network;
    return new Feedback(message);
  }
  function unwrap(result) {
    if (result.error) throw result.error;
    return result.data;
  }

  function observe(id, emit) {
    if (id === (active?.id || null)) return;
    const current = active = id ? {id} : null;
    // Supabase runs auth handlers inside its auth lock. Reenter on a later turn.
    if (emit) setTimeout(() => { if (current === active) notify?.(id); }, 0);
  }
  async function init(callback) {
    notify = callback;
    if (!ready) ready = (async () => {
      requireValid(url && key && window.supabase?.createClient, '云端服务尚未配置。');
      auth = window.supabase.createClient(url, key, {
        auth: {persistSession:true, autoRefreshToken:true, detectSessionInUrl:false},
        global: {fetch:noCache}
      }).auth;
      const {session} = unwrap(await auth.getSession());
      observe(session?.user.id || null, false);
      auth.onAuthStateChange((event, next) => {
        if (event === 'SIGNED_OUT') observe(null, true);
        else if (event === 'SIGNED_IN') observe(next?.user.id || null, true);
      });
    })().catch(error => {ready = null; throw error;});
    await ready;
    return active?.id || null;
  }
  function assertCurrent(user) {
    requireValid(user && active === user, expired);
  }
  async function access(user) {
    assertCurrent(user);
    const {session} = unwrap(await auth.getSession());
    assertCurrent(user);
    requireValid(session?.user.id === user.id && session.access_token, expired);
    return session.access_token;
  }
  function context() {
    const user = active;
    assertCurrent(user);
    // Bind all requests, even later steps of multi-photo saves, to this login.
    // The accessToken provider gets a refreshed token from the one Auth client.
    if (!user.api) user.api = window.supabase.createClient(url, key, {
      accessToken:()=>access(user), global:{fetch:noCache}
    });
    return user;
  }
  async function login(account, password) {
    const email = `${account.trim().toLowerCase()}@login.framebook.invalid`;
    const {user} = unwrap(await auth.signInWithPassword({email,password}));
    observe(user.id, true);
    return user.id;
  }
  async function enrollRequest(body, jwt) {
    const headers = {'Content-Type':'application/json', apikey:key};
    if (jwt) headers.Authorization = 'Bearer ' + jwt;
    const response = await noCache(url + '/functions/v1/enroll', {
      method:'POST', headers, body:JSON.stringify(body), signal:AbortSignal.timeout(45000)
    });
    const result = await response.json().catch(()=>null);
    const message = typeof result?.error === 'string' && /[\u4e00-\u9fa5]/.test(result.error)
      ? result.error : '无法使用邀请链接，请确认链接完整、有效且尚未使用。';
    requireValid(response.ok && result?.ok, message);
    return result;
  }
  async function enroll(invite, account, password, name) {
    requireValid(!active, '请先退出当前账号。');
    await enrollRequest({invite,account:account.trim().toLowerCase(),password,name:name.trim()});
    try { return await login(account, password); }
    catch { throw new Feedback('注册已完成，请使用刚才设置的账号和密码登录。'); }
  }
  async function accept(user, invite) {
    await enrollRequest({invite,existing:true}, await access(user));
    return user.id;
  }
  async function logout() {
    unwrap(await auth.signOut({scope:'local'}));
    observe(null, true);
  }
  async function changePassword(user, password) {
    await access(user);
    unwrap(await auth.updateUser({password}));
  }

  async function pages(query) {
    const all = [], size = 200;
    for (let start=0; ; start+=size) {
      const results = unwrap(await query().range(start,start+size-1));
      all.push(...results);
      if (results.length < size) return all;
    }
  }
  function entry(row) {
    requireValid(row, conflict);
    const {created_at, ...item} = row;
    return {...item,createdAt:Date.parse(created_at)};
  }
  async function getAll({id,api}) {
    // Profiles and entries are filtered by RLS to the account and direct friends.
    const [profiles, categories, entries, stars] = await Promise.all([
      pages(()=>api.from('fb_profiles').select('id,name').order('id')),
      pages(()=>api.from('fb_categories').select('id,name').eq('owner_id',id).order('created_at').order('id')),
      pages(()=>api.from('fb_entries').select(FIELDS).order('created_at',{ascending:false}).order('id')),
      pages(()=>api.from('fb_stars').select('entry_id').eq('user_id',id).order('entry_id'))
    ]);
    const user = profiles.find(p=>p.id === id);
    requireValid(user,'该账号尚未加入灵感库，请使用有效的邀请链接。');
    return {user, friends:profiles.filter(p=>p.id !== id), categories, entries:entries.map(entry),
      favorites:stars.map(s=>s.entry_id)};
  }
  async function createInvite({id,api}) {
    return unwrap(await api.from('fb_invites').insert({inviter:id}).select('token,expires_at').single());
  }
  async function invites({id,api}) {
    const now = new Date().toISOString();
    return pages(()=>api.from('fb_invites').select('token,expires_at').eq('inviter',id)
      .gt('expires_at',now).order('expires_at',{ascending:false}).order('token'));
  }
  async function cancelInvite({id,api}, token) {
    const row = unwrap(await api.from('fb_invites').delete().eq('inviter',id).eq('token',token).select('token').maybeSingle());
    requireValid(row,'该邀请已被使用或撤销，请刷新好友列表。');
  }
  async function unlink({id,api}, friendId) {
    const [a,b] = [id,friendId].sort();
    unwrap(await api.from('fb_links').delete().eq('user_a',a).eq('user_b',b));
  }
  async function addCategory({api}, name) {
    return unwrap(await api.from('fb_categories').insert({name}).select('id,name').single());
  }
  async function renameCategory({id,api}, categoryId, name) {
    const row = unwrap(await api.from('fb_categories').update({name}).eq('owner_id',id)
      .eq('id',categoryId).select('id,name').maybeSingle());
    requireValid(row,'未找到此分类，请刷新后重试。');
    return row;
  }
  async function deleteCategory({id,api}, categoryId) {
    unwrap(await api.from('fb_categories').delete().eq('owner_id',id).eq('id',categoryId));
  }
  async function star({id,api}, entryId, enabled) {
    if (enabled) {
      const {error} = await api.from('fb_stars').insert({entry_id:entryId});
      if (error && error.code !== '23505') throw error;
    } else {
      unwrap(await api.from('fb_stars').delete().eq('user_id',id).eq('entry_id',entryId));
    }
  }

  function photoBlob(src) {
    const match = /^data:image\/(webp|jpeg|png);base64,/.exec(src);
    requireValid(match, '请选择有效的 JPG、PNG 或 WebP 照片。');
    const raw = atob(src.slice(match[0].length));
    requireValid(raw.length && raw.length <= 10*1024*1024,'每张照片不能超过 10 MB。');
    const bytes = new Uint8Array(raw.length);
    for (let i=0; i<raw.length; i++) bytes[i]=raw.charCodeAt(i);
    return {ext:match[1] === 'jpeg'?'jpg':match[1],blob:new Blob([bytes],{type:'image/'+match[1]})};
  }
  async function download({api}, path) {
    requireValid(photoKey.test(path),'照片路径无效。');
    const result = await api.storage.from(BUCKET).download(path);
    requireValid(!result.error && result.data,'暂时无法读取照片，请刷新检查共享权限或网络。');
    return result.data;
  }
  async function purge(user, id, paths) {
    const safe = [...new Set(paths.filter(p=>photoKey.test(p) && p.startsWith(`${user.id}/${id}/`)))];
    if (!safe.length || user !== active) return;
    // The row is already committed. Cleanup failures must not cause duplicate saves.
    try {
      const {error} = await user.api.storage.from(BUCKET).remove(safe);
      if (error) throw error;
    } catch {
      window.dispatchEvent(new CustomEvent('framebook:cleanup', {
        detail:'图集已更改，但部分旧照片未能从私有存储中清理。'
      }));
    }
  }
  function owned(user, item) {
    requireValid(item?.owner_id === user.id && Number.isInteger(item.version),'只能修改自己的云端灵感。');
  }
  function exact(query, item) {
    return query.eq('id',item.id).eq('owner_id',item.owner_id).eq('version',item.version);
  }
  async function save(user, item, fields) {
    if (item) owned(user, item);
    const id = item?.id || crypto.randomUUID();
    const old = (item?.photos || []).map(p=>p.path);
    const photos = [], staged = [], storage = user.api.storage.from(BUCKET);
    requireValid(fields.photos?.length >= 1 && fields.photos.length <= 50,'每组灵感需要 1 至 50 张照片。');
    let submitted = false, saved;
    try {
      for (const photo of fields.photos) {
        assertCurrent(user);
        let path = photo.path;
        if (path) {
          requireValid(old.includes(path) && photoKey.test(path) && path.startsWith(`${user.id}/${id}/`),
            '无法引用其他图集的照片，请重新选择。');
        } else {
          const {ext,blob} = photoBlob(photo.src);
          path = `${user.id}/${id}/${crypto.randomUUID()}.${ext}`;
          unwrap(await storage.upload(path,blob,{upsert:false,contentType:blob.type,cacheControl:'0'}));
          staged.push(path);
        }
        photos.push({path,alt:photo.alt || ''});
      }
      assertCurrent(user);
      const values = {title:fields.title,description:fields.description || '',category:fields.category,
        photos,shared:fields.shared === true};
      const table = user.api.from('fb_entries');
      const write = item ? exact(table.update(values), item) : table.insert({id,...values});
      submitted = true;
      const result = await write.select(FIELDS).maybeSingle();
      // A dropped response may mask a successful commit. Never purge in that case.
      if ((!result.error && !result.data) || (result.status >= 400 && result.status < 500)) submitted=false;
      saved = entry(unwrap(result));
    } catch (error) {
      if (!submitted) await purge(user,id,staged);
      throw error;
    }
    const kept = new Set(saved.photos.map(p=>p.path));
    await purge(user,id,old.filter(p=>!kept.has(p)));
    return saved;
  }
  async function remove(user, item) {
    owned(user,item);
    const result = unwrap(await exact(user.api.from('fb_entries').delete(),item).select('id').maybeSingle());
    requireValid(result,conflict);
    await purge(user,item.id,item.photos.map(p=>p.path));
  }
  async function setShared(user, item, enabled) {
    owned(user,item);
    const row = unwrap(await exact(user.api.from('fb_entries').update({shared:enabled === true}), item)
      .select(FIELDS).maybeSingle());
    return entry(row);
  }

  function api(operation, scoped=true) {
    return async (...args) => {
      try {
        if (!scoped) return await operation(...args);
        const user = context();
        const value = await operation(user,...args);
        assertCurrent(user);
        return value;
      } catch (error) { throw friendly(error); }
    };
  }
  window.FrameCloud = Object.freeze({
    preview:api(invite=>enrollRequest({invite,preview:true}),false),
    init:api(init,false), login:api(login,false), enroll:api(enroll,false), logout:api(logout,false),
    accept:api(accept), changePassword:api(changePassword), getAll:api(getAll),
    createInvite:api(createInvite), invites:api(invites), cancelInvite:api(cancelInvite), unlink:api(unlink),
    addCategory:api(addCategory), renameCategory:api(renameCategory), deleteCategory:api(deleteCategory),
    star:api(star), save:api(save), remove:api(remove), setShared:api(setShared), download:api(download)
  });
})();

