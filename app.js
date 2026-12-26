(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const store = window.FrameStore;
  const shapes = {
    lock:'<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
    people:'<circle cx="9" cy="8" r="4"/><path d="M2 21c0-8 14-8 14 0M16 4a4 4 0 0 1 0 8m2 3a6 6 0 0 1 4 6"/>',
    refresh:'<path d="M20.6 10a9 9 0 1 0-2 8m2-15v7h-7"/>',
    search:'<circle cx="10.5" cy="10.5" r="7.5"/><path d="m16 16 5 5"/>',
    plus:'<path d="M5 12h14M12 5v14"/>',
    more:'<path stroke-width="3.2" d="M5 12h.01M12 12h.01M19 12h.01"/>',
    spark:'<path d="M10 3c.8 6.3 2.1 7.9 8.5 9.5C12 13.8 11 15 10 22c-1.1-6.5-2-8-8.5-9.5C8 11.1 9.2 9 10 3Z"/><path d="M19 2v6m-3-3h6"/>',
    left:'<path d="m15 5-7 7 7 7"/>', right:'<path d="m9 5 7 7-7 7"/>',
    arrow:'<path d="M3 12h17m-7-7 7 7-7 7"/>',
    down:'<path d="m6 9 6 6 6-6"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    grid:'<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/>',
    list:'<path d="M4 5.5h.5M4 12h.5M4 18.5h.5M9 5.5h12M9 12h12M9 18.5h12" stroke-width="2.1"/>',
    sort:'<path d="M3 6h18M3 12h12M3 18h6"/>',
    portrait:'<circle cx="12" cy="7.5" r="4.5"/><path d="M4 21a8 6.5 0 0 1 16 0"/>',
    nature:'<path d="M2 19 9 6l4 7 3-5 6 11H2Zm11-6 1.5 2.5"/><circle cx="17.5" cy="4.5" r="1.6"/>',
    street:'<path d="M4 6.5h3L9 4h6l2 2.5h3c1.1 0 2 .9 2 2V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8.5c0-1.1.9-2 2-2Z"/><circle cx="12" cy="13" r="4"/>',
    architecture:'<path d="M2 21h20M4 21V6l10-4v19m0-12 6 2v10M8 9h2m-2 4h2m-2 4h2"/>',
    still:'<path d="M3 7h14v7a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5Zm14 1h1.5a3.5 3.5 0 1 1 0 7H17M6 3h8M3 22h15"/>',
    folder:'<path d="M3 6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
    bookmark:'<path d="M5 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-4.5L5 21Z"/>',
    layers:'<rect x="7" y="3" width="14" height="14" rx="2.5"/><path d="M3 7v11a3 3 0 0 0 3 3h11"/>',
    check:'<path d="m4 12 5 5L20 6"/>',
    edit:'<path d="m14.5 5.5 4 4m-15 11 1-5L17 3a2.85 2.85 0 0 1 4 4L8.5 19.5Zm10.5 0h7"/>',
    trash:'<path d="M3 6h18M9 6V3h6v3m4 0-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6m5 4v7m4-7v7"/>',
    expand:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
    guides:'<rect x="2.5" y="3" width="19" height="18" rx="2"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18" stroke-width="1.3"/>',
    upload:'<path d="M12 16V3M6 9l6-6 6 6M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    download:'<path d="M12 3v13M6 10l6 6 6-6M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    picture:'<rect x="2.5" y="3" width="19" height="18" rx="3"/><circle cx="8" cy="8.5" r="1.5"/><path d="m3 18 5-5 4 4 4-6 5 6"/>'
  };
  const icon = name => `<svg viewBox="0 0 24 24" aria-hidden="true">${shapes[name]}</svg>`;
  const esc = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const ib = (symbol,label,attrs='',cls='icon-btn') => `<button type="button" class="${cls}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(symbol)}</button>`;
  const uid = () => 'f'+Array.from(crypto.getRandomValues(new Uint32Array(3)),s=>s.toString(36)).join('');
  const modal=$('#modal'), query=$('#search'), cards=$('#cards'), filters=$('#filters'), banner=$('#spotlight');
  const cloud=window.FrameCloud;
  const sample=window.FRAME_DATA;
  const original=new Set(sample.entries.map(e=>e.id));
  let local={data:sample,favorites:[]}, remote=null, user=null, connected=null;
  let mode='library', data=sample, favorites=[], section='', layout='grid', order=0, hero=0;
  let notifyTimer, beforeClose, locked=false, authenticating=false, generation=0, revision=0, refreshing=false;
  let pendingInvite='';
  const modes=['library','mine','friends','favorites'];
  const categoryName=id=>data.categories.find(c=>c.id===id)?.name||'';
  const entry=id=>data.entries.find(e=>e.id===id);
  const owned=e=>user ? e.owner_id===user.id : !original.has(e.id);
  const audience=e=>e.owner_id
    ? (e.owner_id===user?.id?(e.shared?'已共享':'仅自己'):(remote?.friends.find(f=>f.id===e.owner_id)?.name||'好友'))
    : original.has(e.id)?'示例':'仅本机';
  const myCategories=()=>user?data.categories.filter(c=>c.db):local.data.categories;
  const urls=new Map(), loading=new Map();
  const placeholder='data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==';
  function prune(keep=new Set()){
    for(const [path,url] of urls)if(!keep.has(path)){URL.revokeObjectURL(url);urls.delete(path);}
    for(const path of loading.keys())if(!keep.has(path))loading.delete(path);
  }
  async function srcFor(p){
    if(!p.path)return p.src;
    if(urls.has(p.path))return urls.get(p.path);
    if(!loading.has(p.path)){
      const task=cloud.download(p.path).then(blob=>{
        if(loading.get(p.path)!==task)throw Error('这张照片已不可见。');
        const src=URL.createObjectURL(blob);
        urls.set(p.path,src);return src;
      }).finally(()=>{if(loading.get(p.path)===task)loading.delete(p.path);});
      loading.set(p.path,task);
    }
    return loading.get(p.path);
  }
  function fillPhoto(el,p){
    const request=Symbol();el.request=request;
    el.classList.remove('unavailable');
    el.src=p.path?(urls.get(p.path)||placeholder):p.src;
    if(!p.path||urls.has(p.path))return;
    el.classList.add('loading');
    srcFor(p).then(src=>{if(el.request===request)el.src=src;})
      .catch(()=>{if(el.request===request){el.classList.add('unavailable');el.alt='图片暂不可用';el.removeAttribute('src');}})
      .finally(()=>{if(el.request===request)el.classList.remove('loading');});
  }
  const lazy=new IntersectionObserver(changes=>{
    for(const {isIntersecting,target} of changes)if(isIntersecting){
      lazy.unobserve(target);
      if(target.isConnected&&target.picture)fillPhoto(target,target.picture);
    }
  },{rootMargin:'220px'});
  function rebuild(){
    if(!remote){
      user=null;
      data=connected?sample:local.data;
      favorites=connected?[]:local.favorites;
      prune();
      return;
    }
    user=remote.user;
    favorites=remote.favorites;
    const categories=[];
    function add(name,db){
      let c=categories.find(item=>item.name===name);
      if(!c){
        c={name,id:sample.categories.find(k=>k.name===name)?.id||db||'extra-'+categories.length,db};
        categories.push(c);
      }
      return c.id;
    }
    remote.categories.forEach(c=>add(c.name,c.id));
    sample.categories.forEach(c=>add(c.name));
    const entries=remote.entries.map(e=>({...e,category:add(e.category)}));
    data={categories,entries:[...entries,...sample.entries]};
    prune(new Set(entries.flatMap(e=>e.photos.map(p=>p.path))));
    if(section&&!categoryName(section))section='';
  }
  function syncMessage(msg=''){
    const info=$('#sync-info');
    info.hidden=!msg;
    info.textContent=msg;
    if(msg&&connected){
      const retry=document.createElement('button');retry.textContent='重试';retry.onclick=()=>sync(true);info.append(retry);
      if(!user){const out=document.createElement('button');out.textContent='退出';out.onclick=signOut;info.append(out);}
    }
  }
  async function sync(manual=false){
    if(!connected||refreshing)return;
    const rev=++revision;
    refreshing=true;
    if(manual)$('#refresh')?.classList.add('spinning');
    try{
      const next=await cloud.getAll();
      if(rev!==revision||next.user.id!==connected)return;
      const changed=JSON.stringify(remote)!==JSON.stringify(next);
      syncMessage();
      if(!changed){if(manual)notify('已是最新内容');return;}
      remote=next;
      rebuild();redraw();
      if(modal.open&&modal.dataset.viewing){
        const viewing=entry(modal.dataset.viewing);
        if(!viewing){close();notify('这组灵感已不再共享');}
        else if(viewing.version!==Number(modal.dataset.version))gallery(viewing.id);
      }
      if(manual)notify('已更新灵感库');
    }catch(err){
      if(rev===revision){
        syncMessage('未能同步。'+err.message);
        if(modal.dataset.viewing&&modal.open&&!owned(entry(modal.dataset.viewing)||{}))close();
      }
    }finally{refreshing=false;$('#refresh')?.classList.remove('spinning');}
  }
  async function switchSession(id){
    if(id===connected&&(!id||user))return;
    if(modal.open)close();
    if($('#confirm').open)$('#confirm').close('cancel');
    ++generation;++revision;locked=false;
    remote=null;connected=id;
    refreshing=false;syncMessage();rebuild();navigate();
    if(id){syncMessage('正在读取个人灵感…');await sync();}
  }
  function update(){
    ++revision;
    rebuild();redraw();
  }
  function setEntry(item){
    remote.entries=[item,...remote.entries.filter(e=>e.id!==item.id)];
    update();
  }
  async function changeLocal(next,stars=local.favorites){
    if(connected)throw Error('账号已变更，请重新打开编辑器。');
    const filtered=stars.filter(id=>next.entries.some(e=>e.id===id));
    await store.save(next,filtered);
    local={data:next,favorites:filtered};
    update();
  }
  const sorts = ['最新添加','最早添加','名称排序','照片最多'];
  const blurb = e => e.description.match(/^[^。！？\n]+[。！？]?/)?.[0] || e.description;
  const pad = n => String(n).padStart(2,'0');
  function notify(message) {
    const target = $('#notice');
    (modal.open ? modal : document.body).append(target);
    target.textContent = message;
    target.hidden=false;
    clearTimeout(notifyTimer);
    notifyTimer=setTimeout(()=>target.hidden=true,3500);
  }
  function respond(error) {
    const err=$('#error');
    if(modal.open && err){err.textContent=error.message;err.scrollIntoView({block:'nearest'});}
    else notify(error.message);
  }
  function swipe(el, cb){
    let start;
    el.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
    el.ontouchend=e=>{
      if(!start) return;
      const t=e.changedTouches[0],dx=t.screenX-start.screenX,dy=t.screenY-start.screenY;
      if(Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.4)cb(dx<0?1:-1);
      start=null;
    };
  }
  function showFeature(delta=0) {
    const picks=['scale','space','turn','lines'].map(entry).filter(Boolean);
    if(!picks.length)picks.push(...data.entries.slice(0,4));
    banner.hidden=!!(mode!=='library' || query.value.trim() || section || !picks.length);
    if(banner.hidden)return;
    hero=(hero+delta+picks.length)%picks.length;
    const item=picks[hero], img=$('.scene');
    img.src=item.photos[0].src;
    img.alt=item.photos[0].alt;
    banner.dataset.item=item.id;
    $('#hero-title').textContent=item.title;
    $('#hero-text').textContent=blurb(item);
    $('#pages').innerHTML=`${pad(hero+1)}<i></i><span>${pad(picks.length)}</span>`;
    $('.carousel').hidden=picks.length<2;
    if(delta && !matchMedia('(prefers-reduced-motion: reduce)').matches)img.animate([{opacity:.45},{opacity:1}],{duration:300});
  }
  function renderFilters(){
    const scrollLeft=filters.scrollLeft;
    filters.innerHTML=[{id:'',name:'全部'},...data.categories].map(c=>{
      const sign=['portrait','nature','street','architecture','still'].includes(c.id)?c.id:(c.id?'folder':'grid');
      return `<button data-filter="${c.id}" aria-pressed="${section===c.id}">${icon(sign)}<span>${esc(c.name)}</span></button>`;
    }).join('')+ib('plus','新建分类','id="new-category"','newcat');
    filters.scrollLeft=scrollLeft;
    const active=filters.querySelector('[aria-pressed=true]');
    if(active){
      const p=active.getBoundingClientRect(),r=filters.getBoundingClientRect();
      if(p.left<r.left||p.right>r.right)filters.scrollLeft+=p.left-r.left-8;
    }
  }
  function showCards(){
    lazy.disconnect();
    const terms=query.value.trim().toLowerCase().split(/\s+/);
    const result=data.entries.filter(e=>{
      if(mode==='mine'&&!owned(e)||mode==='favorites'&&!favorites.includes(e.id)||mode==='friends'&&(!e.shared||!user))return false;
      if(section&&section!==e.category)return false;
      const haystack=[categoryName(e.category),audience(e),e.title,e.description,...e.photos.map(p=>p.alt)].join(' ').toLowerCase();
      return terms.every(term=>haystack.includes(term));
    });
    result.sort([(a,b)=>b.createdAt-a.createdAt,(a,b)=>a.createdAt-b.createdAt,
      (a,b)=>a.title.localeCompare(b.title,'zh-Hans-CN'),(a,b)=>b.photos.length-a.photos.length][order]);
    const searching=!!query.value.trim();
    $('#heading').hidden=mode==='library'&&!searching&&!section;
    $('#heading h2').textContent=({library:searching?'搜索结果':categoryName(section),mine:user?'我的灵感':'本机灵感',friends:'好友共享',favorites:'我的收藏'})[mode];
    $('#heading span').textContent=result.length+' 组';
    $('#space-tools').innerHTML=(user?ib('refresh','刷新灵感','id="refresh"'):'')+(mode==='friends'&&user?`<button class="soft" id="invite-friends">${icon('people')}好友管理</button>`:mode==='mine'&&!user?'<button class="soft" id="sign-in">登录同步</button>':'');
    if($('#refresh'))$('#refresh').onclick=()=>sync(true);
    if($('#invite-friends'))$('#invite-friends').onclick=people;
    if($('#sign-in'))$('#sign-in').onclick=()=>login();
    $('#order').textContent=sorts[order];
    cards.className=layout==='list'?'rows':'';
    cards.innerHTML=result.map(e=>{
      const saved=favorites.includes(e.id);
      return `<article class="card" data-id="${e.id}">
        <button class="open-card" aria-label="查看${esc(e.title)}，共 ${e.photos.length} 张">
          <span class="cover"><img alt="${esc(e.photos[0].alt)}">
          <span class="quantity">${icon('layers')}${e.photos.length}</span>
          ${!original.has(e.id)?`<span class="owner">${icon(e.shared?'people':'lock')}${esc(audience(e))}</span>`:''}</span>
          <span class="meta"><b>${esc(e.title)}</b><span class="tag">${esc(categoryName(e.category))}</span></span>
          <span class="summary clamp">${esc(e.description||'还没有拍摄说明')}</span>
        </button>
        ${ib('bookmark',(saved?'取消收藏':'收藏')+e.title,`aria-pressed="${saved}"`,'save')}
      </article>`;
    }).join('');
    all('.cover img').forEach((el,i)=>{
      const photo=result[i].photos[0];
      if(photo.path){el.picture=photo;lazy.observe(el);}
      else{el.loading=i<4?'eager':'lazy';el.src=photo.src;}
    });
    const empty=$('#empty');
    empty.hidden=result.length>0;
    if(!empty.hidden){
      const [symbol,title,desc,cta,action]=searching||section?['search','没有找到相关灵感','试试其他关键词，或清除筛选。','清除筛选',()=>navigate(mode)]:
        mode==='friends'&&!user?['people','和朋友一起积累灵感','通过好友邀请加入，只有你们主动共享的内容才会出现在这里。','登录或使用邀请',()=>login()]:
        mode==='friends'&&!remote.friends.length?['people','邀请第一位好友','将一次性邀请链接发给朋友。你们各自的私密照片依然只对本人可见。','邀请好友',people]:
        mode==='friends'?['people','还没有共享的灵感','记录时选「所有好友」，或在自己的图集中点「共享给好友」。','记录灵感',()=>editor()]:
        mode==='favorites'?['bookmark','还没有收藏的灵感','点照片右上角的书签，留到下次拍摄时看。','浏览灵感库',()=>navigate()]:
        ['picture','记录第一组灵感','先选一张喜欢的照片，说明可以稍后再写。','记录灵感',()=>editor()];
      empty.innerHTML=`${icon(symbol)}<h2>${title}</h2><p>${desc}</p><button class="solid">${cta}</button>`;
      $('#empty button').onclick=action;
    }
  }
  function redraw(){
    for(const m of modes)$('#'+m).setAttribute('aria-pressed',mode===m);
    $('#account').textContent=user?Array.from(user.name)[0]:'登录';
    $('#account').title=user?user.name+' · 账号与好友':'登录或接受邀请';
    $('#account').classList.toggle('avatar',!!user);
    $('#manage').title=user?'管理我的分类':'分类与本机备份';
    $('#storage').textContent=user?'账号与好友':'分类与本机备份';
    renderFilters();showFeature();showCards();
  }
  function navigate(next='library',category=''){
    mode=next;section=category;query.value='';
    $('.topbar').classList.remove('searching');
    redraw();window.scrollTo(0,0);
  }
  let savingStar=false;
  async function toggle(id){
    if(savingStar||!available())return;
    savingStar=true;
    const saved=!favorites.includes(id),changed=saved?[...favorites,id]:favorites.filter(k=>k!==id);
    try{
      if(user){await cloud.star(id,saved);remote.favorites=changed;}
      else{await store.saveFavorites(changed);local.favorites=changed;}
      revision++;favorites=changed;showCards();
      if($('.star')){
        $('.star').setAttribute('aria-pressed',saved);
        $('.star').title=saved?'取消收藏':'收藏';
        $('.star').setAttribute('aria-label',$('.star').title);
      }
      notify(saved?'已加入我的收藏':'已取消收藏');
    }catch(err){respond(err);}
    finally{savingStar=false;}
  }
  function available(){
    if(connected&&!user){notify('请等待个人灵感同步完成，或重试登录。');return false;}
    return true;
  }
  function ordering(open){
    $('#sort-items').hidden=!open;
    $('#sort').setAttribute('aria-expanded',open);
    if(open)$('#sort-items').innerHTML=sorts.map((s,i)=>`<button data-order="${i}">${s}${i===order?icon('check'):''}</button>`).join('');
  }
  function wire(){
    all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
    $('#home').onclick=e=>{e.preventDefault();hero=0;navigate();};
    for(const m of modes)$('#'+m).onclick=()=>{navigate(m);if(connected)sync();};
    $('#account').onclick=()=>{if(user)profile();else if(connected)sync(true);else if(pendingInvite)previewInvite();else login();};
    $('#add').onclick=()=>editor();
    $('#storage').onclick=()=>user?profile():manage();
    $('#manage').onclick=manage;
    document.addEventListener('paste',e=>{
      if(!modal.open&&[...e.clipboardData.files].some(f=>f.type.startsWith('image/'))&&available()){
        editor();
        if($('#files')){
          const dt=new DataTransfer();
          for(const file of e.clipboardData.files)if(file.type.startsWith('image/'))dt.items.add(file);
          $('#files').files=dt.files;$('#files').dispatchEvent(new Event('change'));
        }
      }
    });
    $('#mobile-search').onclick=()=>{
      const visible=$('.topbar').classList.toggle('searching');
      if(visible)query.focus();else{query.value='';redraw();}
    };
    query.oninput=()=>{showFeature();showCards();};
    $('#prev').onclick=()=>showFeature(-1);
    $('#next').onclick=()=>showFeature(1);
    $('#view').onclick=()=>gallery(banner.dataset.item);
    swipe(banner,showFeature);
    filters.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      if(btn.id==='new-category'){editCategory();return;}
      section=btn.dataset.filter;
      redraw();
    };
    $('#sort').onclick=()=>ordering($('#sort-items').hidden);
    $('#sort-items').onclick=e=>{
      const btn=e.target.closest('button');
      if(btn){order=+btn.dataset.order;showCards();ordering(false);}
    };
    document.addEventListener('click',e=>{if(!e.target.closest('.sort'))ordering(false);});
    for(const mode of ['grid','list'])$('#'+mode).onclick=()=>{
      layout=mode;
      for(const m of ['grid','list'])$('#'+m).setAttribute('aria-pressed',m===mode);
      showCards();
    };
    cards.onclick=e=>{
      const btn=e.target.closest('button');
      if(!btn)return;
      const id=btn.closest('article').dataset.id;
      if(btn.matches('.save'))toggle(id);else gallery(id);
    };
    document.addEventListener('keydown',e=>{
      if($('#confirm').open)return;
      if(modal.open){
        if(modal.classList.contains('viewer')){
          if(e.key==='ArrowRight')$('#forward').click();
          if(e.key==='ArrowLeft')$('#backward').click();
          if(e.key==='ArrowDown'&&$('#next-set')){e.preventDefault();$('#next-set').click();}
        }
        return;
      }
      if(e.key==='Escape')ordering(false);
      if(e.key==='/'&&e.target!==query&&!e.ctrlKey&&!e.metaKey){
        e.preventDefault();$('.topbar').classList.add('searching');query.focus();
      }
    });
    modal.addEventListener('cancel',e=>{e.preventDefault();requestClose();});
    let outside=false;
    const beyond=e=>{const r=modal.getBoundingClientRect();return e.target===modal&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom);};
    modal.addEventListener('pointerdown',e=>{outside=beyond(e);});
    modal.addEventListener('click',e=>{if(outside&&beyond(e))requestClose();outside=false;});
  }

  function frame(title,body,cls='panel',customHeader=''){
    beforeClose=null;
    document.body.append($('#notice'));
    $('#notice').hidden=true;
    delete modal.dataset.viewing;
    modal.className=cls;
    modal.innerHTML=(customHeader||`<div class="title-row"><h2 id="dialog-title">${esc(title)}</h2>${ib('close','关闭','id="close"')}</div>`)
      +body+'<div id="error" role="alert"></div>';
    $('#close').onclick=requestClose;
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
    modal.querySelector('[autofocus]')?.focus({preventScroll:true});
  }
  function close(){
    document.body.append($('#notice'));
    delete modal.dataset.viewing;
    modal.close();
    modal.replaceChildren();
    beforeClose=null;
  }
  async function requestClose(){
    if(locked)return;
    if(beforeClose && !(await beforeClose()))return;
    close();
  }
  function confirmAction(title,message,ok='确认',danger=false){
    const box=$('#confirm');
    $('#confirm-title').textContent=title;
    $('#confirm p').textContent=message;
    $('#ok-confirm').textContent=ok;
    $('#ok-confirm').className=danger?'solid danger':'solid';
    return new Promise(resolve=>{
      $('#cancel-confirm').onclick=()=>box.close('cancel');
      $('#ok-confirm').onclick=()=>box.close('ok');
      box.oncancel=e=>{e.preventDefault();box.close('cancel');};
      box.onclose=()=>resolve(box.returnValue==='ok');
      box.showModal();
    });
  }
  function gallery(id,index=0){
    const e=entry(id);
    if(!e)return;
    const current=all('#cards .card').map(card=>card.dataset.id);
    const nextId=current.length>1&&current.includes(id)?current[(current.indexOf(id)+1)%current.length]:null;
    const n=e.photos.length,saved=favorites.includes(id);
    frame('',`<div class="gallery">
        <div class="stage">
          <img id="full" alt=""><div id="guides" aria-hidden="true" hidden></div>
          ${ib('left','上一张','id="backward"'+(n===1?' hidden':''),'glass')}
          ${ib('right','下一张','id="forward"'+(n===1?' hidden':''),'glass')}
          ${ib('guides','三分线辅助构图','id="guides-toggle" aria-pressed="false"','glass')}
          ${ib('expand','放大查看','id="expand"','glass')}
          <span id="position" aria-live="polite"></span>
        </div>
        <div class="thumbs" ${n===1?'hidden':''}>${e.photos.map((p,i)=>`<button type="button" data-photo="${i}" aria-label="查看第 ${i+1} 张"><img alt="${esc(p.alt)}"></button>`).join('')}</div>
      </div>
      <div class="notes"><div class="title-row"><h3>${e.description?'拍摄说明':'灵感记录'}</h3><div class="row">${owned(e)&&user?'<button class="soft" id="change-sharing">'+icon(e.shared?'lock':'people')+(e.shared?'停止共享':'共享给好友')+'</button>':''}${nextId?'<button class="soft" id="next-set">下一组'+icon('arrow')+'</button>':''}</div></div><p>${esc(e.description)}</p>
      ${e.photos.some(p=>/^assets\/[\w-]+\.webp$/.test(p.src))?'<small>内置示例图由 AI 生成，供构图和姿势参考。</small>':''}</div>`,
      'viewer',`<div class="title-row">
        <div><span class="tag">${esc(categoryName(e.category))} · ${esc(audience(e))}</span><h2 id="dialog-title">${esc(e.title)}</h2></div>
        <div class="row">${ib('bookmark',saved?'取消收藏':'收藏',`aria-pressed="${saved}"`,'icon-btn star')}${owned(e)?ib('edit','编辑图集','id="edit-entry"'):''}${ib('close','关闭','id="close"')}</div>
      </div>`);
    if(e.owner_id){modal.dataset.viewing=id;modal.dataset.version=e.version;}
    all('[data-photo] img').forEach((el,i)=>{el.picture=e.photos[i];lazy.observe(el);});
    function show(i){
      index=(i+n)%n;
      const p=e.photos[index];
      fillPhoto($('#full'),p);
      $('#full').alt=p.alt||e.title+' 示范图 '+(index+1);
      $('#position').textContent=(index+1)+' / '+n;
      all('[data-photo]').forEach((b,k)=>{
        b.setAttribute('aria-pressed',k===index);
        if(k===index)b.parentElement.scrollLeft=b.offsetLeft-(b.parentElement.clientWidth-b.clientWidth)/2;
      });
    }
    // Match the guides to the displayed image, excluding any letterboxing.
    const guides=$('#guides'), full=$('#full');
    const positionGuides=()=>{
      if(!full.naturalWidth)return;
      const ratio=Math.min(full.clientWidth/full.naturalWidth,full.clientHeight/full.naturalHeight);
      guides.style.width=(full.naturalWidth*ratio)+'px';
      guides.style.height=(full.naturalHeight*ratio)+'px';
    };
    full.onload=positionGuides;
    const sizeObserver=new ResizeObserver(positionGuides);
    sizeObserver.observe(full);
    modal.addEventListener('close',()=>sizeObserver.disconnect(),{once:true});
    $('#guides-toggle').onclick=()=>{
      guides.hidden=!guides.hidden;
      $('#guides-toggle').setAttribute('aria-pressed',!guides.hidden);
      positionGuides();
    };
    show(index);
    $('.star').onclick=()=>toggle(id);
    if($('#edit-entry'))$('#edit-entry').onclick=()=>editor(e);
    if($('#change-sharing'))$('#change-sharing').onclick=()=>toggleSharing(e);
    if($('#next-set'))$('#next-set').onclick=()=>gallery(nextId);
    $('.thumbs').onclick=ev=>{const b=ev.target.closest('button');if(b)show(+b.dataset.photo);};
    $('#backward').onclick=()=>show(index-1);
    $('#forward').onclick=()=>show(index+1);
    swipe($('.stage'),step=>show(index+step));
    const zoom=()=>{
      const expanded=modal.classList.toggle('big');
      $('#expand').innerHTML=icon(expanded?'close':'expand');
      $('#expand').title=expanded?'退出放大':'放大查看';
      $('#expand').setAttribute('aria-label',$('#expand').title);
    };
    $('#expand').onclick=$('#full').onclick=zoom;
    beforeClose=()=>{if(!modal.classList.contains('big'))return true;zoom();return false;};
  }
  async function editor(item){
    if(!available()||locked||item&&!owned(item))return;
    const id=connected;
    let initial=item;
    if(item?.owner_id){
      try{
        locked=true;
        const photos=await Promise.all(item.photos.map(async p=>({...p,src:await srcFor(p)})));
        if(!modal.open||id!==connected)return;
        initial={...item,photos};
      }catch(err){respond(err);return;}
      finally{locked=false;}
    }
    const categories=myCategories();
    if(!categories.length){editCategory();return;}
    const selected=categories.find(c=>c.id===section)?.id||categories[0].id;
    let added;
    window.FrameQuick.open({
      item:initial,categories,section:selected,user,friends:remote?.friends||[],frame,confirmAction,
      notify,respond,close,setBeforeClose:fn=>beforeClose=fn,setLocked:b=>locked=b,icon,ib,esc,
      onSave:async fields=>{
        if(id!==connected)throw Error('账号已变更，请重新打开。');
        const {title,description,photos,shared,newCategory}=fields;
        let cat=categories.find(c=>c.id===fields.category);
        if(user){
          if(!cat){
            if(added?.name!==newCategory)added=await cloud.addCategory(newCategory);
            cat=added;
          }
          const saved=await cloud.save(item,{title,description,photos,shared,category:cat.name});
          if(added&&!remote.categories.some(c=>c.id===added.id))remote.categories.push(added);
          setEntry(saved);
        }else{
          cat=cat||{id:uid(),name:newCategory};
          const value={id:item?.id||uid(),category:cat.id,title,description,photos,createdAt:item?.createdAt||Date.now()};
          await changeLocal({categories:newCategory?[...categories,cat]:categories,
            entries:item?data.entries.map(e=>e.id===value.id?value:e):[value,...data.entries]});
        }
        close();order=0;navigate('mine');
        notify(user?(shared?'已保存并共享给好友':'已保存 · 仅自己可见'):'已保存到本机，可登录后导入个人空间');
      },
      onDelete:async()=>{
        if(id!==connected)throw Error('账号已变更。');
        if(user){
          await cloud.remove(item);
          remote.entries=remote.entries.filter(e=>e.id!==item.id);
          update();
        }else await changeLocal({...data,entries:data.entries.filter(e=>e.id!==item.id)});
        close();notify('已删除这组灵感');
      }
    });
  }
  async function toggleSharing(e){
    if(locked||!user||user.id!==e.owner_id)return;
    if(!e.shared&&!await confirmAction('共享给所有好友？','已添加和以后添加的直接好友都可以查看这组照片和说明。你随时可以停止共享。','共享给好友'))return;
    await run(async()=>{
      const changed=await cloud.setShared(e,!e.shared);
      setEntry(changed);gallery(e.id);notify(changed.shared?'已共享给好友':'已改为仅自己可见');
    });
  }
  async function run(action){
    if(locked)return;
    locked=true;
    const button=document.activeElement;
    if($('#error'))$('#error').textContent='';
    if(button?.matches('button'))button.disabled=true;
    modal.setAttribute('aria-busy','true');
    try{await action();}
    catch(err){respond(err);}
    finally{if(button?.matches('button'))button.disabled=false;modal.removeAttribute('aria-busy');locked=false;}
  }
  function editCategory(category,back=false){
    if(!available())return;
    frame(category?'重命名分类':'新建分类',`<form id="cat-form">
      <label>分类名称<input id="cat-name" maxlength="40" required autofocus value="${esc(category?.name||'')}" placeholder="例如，夜景"></label>
      <div class="actions"><button type="button" class="soft" id="cancel">取消</button><button class="solid">${category?'保存名称':'创建分类'}</button></div></form>`,'panel small');
    $('#cancel').onclick=()=>back?manage():close();
    $('#cat-form').onsubmit=ev=>{
      ev.preventDefault();
      run(async()=>{
        const name=$('#cat-name').value.trim();
        if(!name||name==='全部'||myCategories().some(c=>c.name.toLowerCase()===name.toLowerCase()&&c.id!==category?.id))
          throw Error('请填写尚未使用的分类名称。');
        if(user){
          if(category){
            const changed=await cloud.renameCategory(category.db,name);
            remote.categories=remote.categories.map(c=>c.id===category.db?changed:c);
            remote.entries=remote.entries.map(e=>e.owner_id===user.id&&e.category===category.name&&category.name!==name?{...e,category:name,version:e.version+1}:e);
          }else remote.categories.push(await cloud.addCategory(name));
          update();
        }else{
          const item={id:category?.id||uid(),name};
          await changeLocal({...data,categories:category?data.categories.map(c=>c.id===item.id?item:c):[...data.categories,item]});
        }
        if(back)manage();
        else{close();navigate('mine',myCategories().find(c=>c.name===name)?.id);}
        notify(category?'已更新分类名称':'已创建分类');
      });
    };
  }
  function manage(){
    if(!available())return;
    frame('管理灵感库',`<section>
      <div class="title-row"><h3>${user?'我的分类':'本机分类'}</h3><button id="create-cat">${icon('plus')}新建分类</button></div>
      <div class="category-table">${myCategories().map(c=>{
        const count=data.entries.filter(e=>e.category===c.id&&(!user||owned(e))).length;
        return `<div class="row" data-key="${c.id}"><span>${esc(c.name)}</span><small>${count} 组</small>
        ${ib('edit','重命名'+c.name,'data-rename')}${ib('trash',count?'请先移走该分类下的图集':'删除'+c.name,'data-delete'+(count||myCategories().length<2?' disabled':''))}</div>`;
      }).join('')}</div>
      </section>
      ${user?`<section><h3>个人空间</h3><p>照片和收藏自动同步。选择「所有好友」后，好友才能看到这组照片。</p>
        <div class="row buttons"><button id="profile" class="soft">账号与好友</button><button id="copy-device" class="soft">导入本机灵感</button></div></section>`:`
      <section>
        <h3>本机数据</h3>
        <p>未登录时，照片和收藏只保存在此浏览器。登录后可导入个人空间。清除网站数据前请备份。</p>
        <div class="row buttons"><button class="soft" id="export">${icon('download')}导出备份</button><button class="soft" id="import">${icon('upload')}导入备份</button>
        <input type="file" accept=".json,application/json" id="backup" hidden></div>
        ${store.dirty?'<button id="reset" class="destructive">清除本机修改</button>':''}
      </section><section><button id="profile" class="solid">登录个人空间</button></section>`}`,'panel manager');
    $('#create-cat').onclick=()=>editCategory(null,true);
    $('#profile').onclick=()=>user?profile():login();
    $('.category-table').onclick=async ev=>{
      const b=ev.target.closest('button');if(!b||b.disabled)return;
      const category=myCategories().find(c=>c.id===b.parentElement.dataset.key);
      if(b.hasAttribute('data-rename')){editCategory(category,true);return;}
      if(!await confirmAction('删除空分类？','将移除「'+category.name+'」。','删除分类',true))return;
      run(async()=>{
        if(user){
          await cloud.deleteCategory(category.db);
          remote.categories=remote.categories.filter(c=>c.id!==category.db);update();
        }else await changeLocal({...data,categories:data.categories.filter(c=>c.id!==category.id)});
        manage();
      });
    };
    if(user){$('#copy-device').onclick=importDevice;return;}
    $('#export').onclick=()=>{
      const a=document.createElement('a');
      const url=URL.createObjectURL(new Blob([store.exportBackup(data,favorites)],{type:'application/json'}));
      a.href=url;a.download='Framebook-'+new Date().toISOString().slice(0,10)+'.json';
      a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    };
    $('#import').onclick=()=>$('#backup').click();
    $('#backup').onchange=async ev=>{
      const file=ev.target.files[0];if(!file)return;ev.target.value='';
      try{
        const imported=store.importBackup(await file.text());
        if(!await confirmAction('导入备份？',`备份有 ${imported.data.categories.length} 个分类、${imported.data.entries.length} 组灵感，将覆盖本机图集和收藏，不影响云端。`,'确认导入'))return;
        await changeLocal(imported.data,imported.favorites);close();navigate();notify('备份已导入本机');
      }catch(err){respond(err);}
    };
    if($('#reset'))$('#reset').onclick=async()=>{
      if(!await confirmAction('清除本机修改？','会移除未登录时保存在此浏览器的本机灵感和分类，恢复内置图库。请先备份。','清除',true))return;
      run(async()=>{local=await store.reset();update();close();navigate();notify('已恢复内置图库');});
    };
  }
  function importDevice(){
    const candidates=local.data.entries.filter(e=>!original.has(e.id)||e.photos.some(p=>p.src.startsWith('data:')));
    frame('导入本机灵感',`<p>${candidates.length?'选择要复制到当前账号的图集，导入后仅自己可见。本机原件会保留。':'当前浏览器里没有待导入的记录。'}</p>
      <div class="imports">${candidates.map((e,i)=>`<label><input type="checkbox" value="${i}"><img alt="" src="${e.photos[0].src}"><span>${esc(e.title)}</span></label>`).join('')}</div>
      <div class="actions"><button id="back" class="soft">返回</button>${candidates.length?'<button class="solid" id="start-copy">导入所选</button>':''}</div>`);
    $('#back').onclick=profile;
    if(!candidates.length)return;
    $('#start-copy').onclick=()=>run(async()=>{
      const boxes=all('.imports input:checked');
      if(!boxes.length)throw Error('请先选择图集。');
      for(const box of boxes){
        const e=candidates[Number(box.value)];
        const category=local.data.categories.find(c=>c.id===e.category).name;
        if(!remote.categories.some(c=>c.name===category))remote.categories.push(await cloud.addCategory(category));
        const photos=await Promise.all(e.photos.map(async p=>{
          if(p.src.startsWith('data:'))return p;
          const res=await fetch(p.src);if(!res.ok)throw Error('有本机照片暂不可用。');
          const blob=await res.blob();
          const src=await new Promise((ok,fail)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=fail;r.readAsDataURL(blob);});
          return {src,alt:p.alt};
        }));
        const saved=await cloud.save(null,{...e,category,photos,shared:false});setEntry(saved);
        box.checked=false;box.disabled=true;
      }
      close();navigate('mine');notify('已导入个人空间，仅自己可见');
    });
  }
  const invitePattern=/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;
  function inviteFromURL(){
    const token=new URLSearchParams(location.hash.slice(1)).get('invite');
    if(token)history.replaceState(null,'',location.pathname+location.search);
    return invitePattern.test(token||'')?token:'';
  }
  function pasteInvite(){
    frame('使用邀请',`<p>请朋友在「好友管理」中生成邀请链接。每条链接限一人使用。</p><form id="use-invite">
      <label>邀请链接<input type="text" autocomplete="off" id="invite-value" autofocus required placeholder="粘贴好友发来的完整链接"></label>
      <button class="solid">查看邀请</button></form>`,'panel small');
    $('#use-invite').onsubmit=e=>{
      e.preventDefault();
      const token=$('#invite-value').value.trim().split('#invite=').pop();
      if(!invitePattern.test(token)){respond(Error('请粘贴完整的邀请链接。'));return;}
      pendingInvite=token;
      previewInvite();
    };
  }
  async function previewInvite(){
    const invite=pendingInvite;
    frame('正在核对邀请','<p id="waiting">请稍候…</p>','panel small');
    const box=$('#waiting');
    try{
      const info=await cloud.preview(invite);
      if(!box.isConnected)return;
      if(connected&&!user)throw Error('请先同步账号或退出后重新打开邀请。');
      if(!user){login(info,true);return;}
      if(info.owner)throw Error('请先退出当前账号，再打开首次启用链接。');
      frame('添加好友',`<p><strong>${esc(info.name)}</strong> 邀请你成为好友。请确认链接来源。你们将相互看到过去和今后设为「所有好友」的内容，私密记录不会共享。</p>
        <div class="actions"><button class="soft" id="decline">取消</button><button class="solid" id="accept">确认添加</button></div>`,'panel small');
      $('#decline').onclick=()=>{pendingInvite='';close();};
      $('#accept').onclick=()=>run(async()=>{
        await cloud.accept(invite);pendingInvite='';close();navigate('friends');await sync();notify('已添加好友');
      });
    }catch(err){
      if(!box.isConnected)return;
      frame('无法使用邀请',`<p>${esc(err.message)}</p><div class="actions"><button class="soft" id="retry-invite">重试</button><button class="solid" id="paste">换一个邀请</button></div>`,'panel small');
      $('#retry-invite').onclick=previewInvite;$('#paste').onclick=pasteInvite;
    }
  }
  function login(info=null,signup=false){
    const invite=info?pendingInvite:'';
    frame(signup?info.owner?'启用个人空间':'加入 Framebook':'登录 Framebook',
      `<p>${info&&!info.owner?`<strong>${esc(info.name)}</strong> 邀请你成为好友。${signup?'注册后将自动添加对方。':'登录后再确认是否添加。'}双方都能看到设为「所有好友」的记录。`:
        signup?'首次使用请设置账号和密码。新记录默认仅自己可见。':'登录后可跨设备查看私人记录、收藏和好友分享。'}</p>
      <form id="auth-form">
        ${signup?'<label>昵称<input id="nickname" maxlength="40" autocomplete="nickname" placeholder="给朋友看的名字" required autofocus></label>':''}
        <label>账号<input id="handle" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" maxlength="24" placeholder="3–24 位字母、数字或下划线" required ${signup?'':'autofocus'}></label>
        <label>密码<input id="pass" type="password" autocomplete="${signup?'new':'current'}-password" placeholder="${signup?'至少 10 位':'输入密码'}" required></label>
        ${signup?'<small>请妥善保存账号和密码。暂不支持邮箱找回，登录后可修改密码。</small>':''}
        <button class="solid" id="authenticate">${signup?(info.owner?'创建账号':'注册并添加好友'):'登录'}</button>
      </form>
      ${info?.owner?'':`<button class="alternate" id="alternate">${signup?'已有账号，去登录':invite?'新用户，使用此邀请注册':'新用户，使用邀请链接'}</button>`}`,
      'panel small auth-panel');
    if($('#alternate'))$('#alternate').onclick=()=>invite?login(info,!signup):pasteInvite();
    $('#auth-form').onsubmit=e=>{
      e.preventDefault();
      run(async()=>{
        const handle=$('#handle').value.trim().toLowerCase(),pw=$('#pass').value;
        if(!/^[a-z0-9][a-z0-9_]{2,23}$/.test(handle))throw Error('账号请用 3–24 位英文字母、数字或下划线，不能以下划线开头。');
        if(signup&&(!$('#nickname').value.trim()||pw.length<10||new TextEncoder().encode(pw).length>72))throw Error('请填写昵称。密码至少 10 位，最多 72 个字节。');
        authenticating=true;
        const submit=$('#authenticate');submit.disabled=true;
        try{
          await cloud.init(sessionChanged);
          const id=signup?await cloud.enroll(invite,handle,pw,$('#nickname').value.trim()):await cloud.login(handle,pw);
          if(signup)pendingInvite='';
          await switchSession(id);
          if(!user)return;
          if(invite&&!signup){await previewInvite();return;}
          if(signup&&!info.owner)navigate('friends');
          notify(signup?'已开通个人空间，记录默认仅自己可见':'已登录，欢迎回来');
        }finally{authenticating=false;submit.disabled=false;}
      });
    };
  }
  function profile(){
    frame('账号与好友',`<div class="identity"><span class="avatar">${esc(Array.from(user.name)[0])}</span><div><b>${esc(user.name)}</b><small>已登录 · ${remote.friends.length} 位好友</small></div></div>
      <div class="menu">
        <button id="people">${icon('people')}管理好友与邀请${icon('right')}</button>
        <button id="copy-device">${icon('upload')}导入本机灵感${icon('right')}</button>
        <button id="categories">${icon('folder')}管理我的分类${icon('right')}</button>
        <button id="password">${icon('lock')}修改密码${icon('right')}</button>
      </div><div class="actions"><button id="logout" class="soft">退出登录</button></div>`,'panel small');
    $('#people').onclick=people;
    $('#copy-device').onclick=importDevice;
    $('#categories').onclick=manage;
    $('#password').onclick=()=>{
      frame('修改密码',`<form id="pw-form"><label>新密码<input id="new-pass" type="password" required minlength="10" autocomplete="new-password" placeholder="至少 10 位"></label>
        <label>再次输入<input id="check-pass" type="password" required autocomplete="new-password"></label><button class="solid">保存新密码</button></form>`,'panel small');
      $('#pw-form').onsubmit=e=>{
        e.preventDefault();run(async()=>{
          const p=$('#new-pass').value;
          if(p!==$('#check-pass').value)throw Error('两次输入的密码不一致。');
          if(new TextEncoder().encode(p).length>72)throw Error('密码最多 72 个字节。');
          await cloud.changePassword(p);close();notify('密码已更新');
        });
      };
    };
    $('#logout').onclick=signOut;
  }
  async function signOut(){
    await run(async()=>{
      await cloud.logout();await switchSession(null);
      notify('已退出登录');
    });
  }
  function people(){
    if(!user)return login();
    frame('好友管理',`<p>直接好友可以互看标为「所有好友」的图集。邀请链接限一人使用，72 小时有效，请私下发给对方。</p>
      <div class="row buttons"><button class="solid" id="create-link">${icon('plus')}邀请好友</button><button class="soft" id="paste">使用邀请</button></div>
      <div class="linkbox" hidden><input readonly id="link-value" aria-label="一次性邀请链接"><button class="soft" id="copy-link">复制链接</button></div>
      <div id="open-invites"></div>
      <section><h3>我的好友 · ${remote.friends.length}</h3>
      ${remote.friends.map(f=>`<div class="friend-row"><span class="avatar">${esc(Array.from(f.name)[0])}</span><b>${esc(f.name)}</b><button class="soft" data-unlink="${f.id}">解除</button></div>`).join('')||'<p>好友接受邀请后会出现在这里。</p>'}
      </section>`,'panel manager people');
    const list=$('#open-invites');
    let serial=0;
    async function links(){
      const n=++serial;
      try{
        const invites=await cloud.invites();
        if(!list.isConnected||n!==serial)return;
        list.innerHTML=invites.map((i,k)=>`<div class="friend-row"><small>邀请 ${invites.length-k} · ${esc(new Date(i.expires_at).toLocaleString('zh-CN',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'}))} 到期</small>
        <button data-index="${k}">查看</button><button class="destructive" data-stop="${k}">撤销</button></div>`).join('');
        list.onclick=e=>{
          const btn=e.target.closest('button');if(!btn)return;
          if(btn.dataset.index!==undefined)showLink(invites[btn.dataset.index]);
          else run(async()=>{
            await cloud.cancelInvite(invites[btn.dataset.stop].token);
            $('.linkbox').hidden=true;$('#link-value').value='';await links();notify('已撤销邀请');
          });
        };
      }catch(err){if(list.isConnected)respond(err);}
    }
    function showLink(i){$('.linkbox').hidden=false;$('#link-value').value='https://azhangxy.github.io/framebook/#invite='+i.token;}
    $('#copy-link').onclick=async()=>{
      const link=$('#link-value');
      try{await navigator.clipboard.writeText(link.value);notify('已复制，发给一位好友即可');}
      catch{link.focus();link.select();notify('链接已选中，请手动复制');}
    };
    $('#create-link').onclick=()=>run(async()=>{showLink(await cloud.createInvite());await links();});
    $('#paste').onclick=pasteInvite;
    all('[data-unlink]').forEach(b=>b.onclick=async()=>{
      if(!await confirmAction('解除好友关系？','解除后，你们将无法再访问对方的共享灵感。已保存到设备的副本不会被收回。','解除关系',true))return;
      await run(async()=>{
        const id=b.dataset.unlink;
        await cloud.unlink(id);remote.friends=remote.friends.filter(f=>f.id!==id);
        remote.entries=remote.entries.filter(e=>e.owner_id!==id);update();people();notify('已解除好友关系');
      });
    });
    links();
  }
  function sessionChanged(id){
    if(!authenticating&&id!==connected)switchSession(id);
  }
  async function start(){
    pendingInvite=inviteFromURL();
    wire();
    try{local=await store.load();}
    catch(err){notify(err.message);}
    rebuild();redraw();
    try{
      const id=await cloud.init(sessionChanged);
      if(id)await switchSession(id);
    }catch{syncMessage('暂时无法连接云端，当前仅显示本机内容。');}
    if(pendingInvite)previewInvite();
    window.addEventListener('hashchange',()=>{const code=inviteFromURL();if(code){pendingInvite=code;if(!modal.open)previewInvite();}});
    window.addEventListener('framebook:cleanup',e=>notify(e.detail));
    const refresh=()=>{if(!document.hidden&&connected&&!locked&&!authenticating)sync();};
    window.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('online',refresh);
    setInterval(refresh,45000);
  }
  start();
})();
