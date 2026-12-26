(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const store = window.FrameStore;
  const shapes = {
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
  let data=window.FRAME_DATA, favorites=[], section='', savedOnly=false, layout='grid', order=0, hero=0;
  let notifyTimer, beforeClose, locked=false;
  const categoryName = id => data.categories.find(c=>c.id===id)?.name || '';
  const entry = id => data.entries.find(e=>e.id===id);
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
    banner.hidden=!!(savedOnly || query.value.trim() || section || !picks.length);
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
  function showCards() {
    const terms=query.value.trim().toLowerCase().split(/\s+/);
    const result=data.entries.filter(e=>{
      if((savedOnly&&!favorites.includes(e.id)) || (section&&section!==e.category))return false;
      const haystack=[categoryName(e.category),e.title,e.description,...e.photos.map(p=>p.alt)].join(' ').toLowerCase();
      return terms.every(term=>haystack.includes(term));
    });
    result.sort([(a,b)=>b.createdAt-a.createdAt,(a,b)=>a.createdAt-b.createdAt,
      (a,b)=>a.title.localeCompare(b.title,'zh-Hans-CN'),(a,b)=>b.photos.length-a.photos.length][order]);
    const searching=!!query.value.trim();
    $('#heading').hidden=!(searching||savedOnly||section);
    $('#heading h2').textContent=savedOnly?'我的收藏':searching?'搜索结果':categoryName(section);
    $('#heading span').textContent=result.length+' 组灵感';
    $('#order').textContent=sorts[order];
    cards.className=layout==='list'?'rows':'';
    cards.innerHTML=result.map((e,i)=>{
      const p=e.photos[0], saved=favorites.includes(e.id);
      return `<article class="card" data-id="${e.id}">
        <button class="open-card" aria-label="查看${esc(e.title)}，共 ${e.photos.length} 张">
          <span class="cover"><img src="${p.src}" alt="${esc(p.alt)}" loading="${i<4?'eager':'lazy'}">
          <span class="quantity">${icon('layers')}${e.photos.length}</span></span>
          <span class="meta"><b>${esc(e.title)}</b><span class="tag">${esc(categoryName(e.category))}</span></span>
          <span class="summary clamp">${esc(e.description)}</span>
        </button>
        ${ib('bookmark',(saved?'取消收藏':'收藏')+e.title,`aria-pressed="${saved}"`,'save')}
      </article>`;
    }).join('');
    const empty=$('#empty');
    empty.hidden=result.length>0;
    if(!result.length){
      const addHere=!savedOnly&&!searching;
      empty.innerHTML=`${icon(searching?'search':savedOnly?'bookmark':'picture')}
      <h2>${searching?'没有找到相关灵感':savedOnly?'还没有收藏的灵感':'还没有图集'}</h2>
      <p>${searching?'换一个关键词，或清除当前筛选。':savedOnly?'点按照片右上角的书签，把喜欢的图集放在这里。':'从一组参考照片和一段拍摄说明开始。'}</p>
      <button class="solid">${addHere?'添加灵感':searching?'清除筛选':'浏览灵感库'}</button>`;
      $('#empty button').onclick=()=>addHere?editor():navigate(false);
    }
  }
  function redraw(){
    $('#library').setAttribute('aria-pressed',!savedOnly);
    $('#favorites').setAttribute('aria-pressed',savedOnly);
    $('#manage').classList.toggle('dirty',store.dirty);
    $('#storage').textContent=store.dirty?'有本地修改 · 备份与发布':'备份与发布';
    renderFilters();showFeature();showCards();
  }
  function navigate(only=false,category=''){
    savedOnly=only;section=category;query.value='';
    $('.topbar').classList.remove('searching');
    redraw();
    window.scrollTo(0,0);
  }
  async function toggle(id) {
    const saved=!favorites.includes(id), changed=saved?[...favorites,id]:favorites.filter(k=>k!==id);
    try{
      await store.saveFavorites(changed);
      favorites=changed;
      showCards();
      if($('.star')){
        $('.star').setAttribute('aria-pressed',saved);
        $('.star').title=saved?'取消收藏':'收藏';
        $('.star').setAttribute('aria-label',$('.star').title);
      }
      notify(saved?'已加入我的收藏':'已取消收藏');
    }catch(err){respond(err);}
  }
  function ordering(open){
    $('#sort-items').hidden=!open;
    $('#sort').setAttribute('aria-expanded',open);
    if(open)$('#sort-items').innerHTML=sorts.map((s,i)=>`<button data-order="${i}">${s}${i===order?icon('check'):''}</button>`).join('');
  }
  function wire(){
    all('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
    $('#home').onclick=e=>{e.preventDefault();hero=0;navigate();};
    $('#library').onclick=()=>navigate();
    $('#favorites').onclick=()=>navigate(true);
    $('#add').onclick=()=>editor();
    $('#storage').onclick=$('#manage').onclick=manage;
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
        <div class="thumbs" ${n===1?'hidden':''}>${e.photos.map((p,i)=>`<button type="button" data-photo="${i}" aria-label="查看第 ${i+1} 张"><img src="${p.src}" alt="${esc(p.alt)}"></button>`).join('')}</div>
      </div>
      <div class="notes"><h3>拍摄说明</h3><p>${esc(e.description)}</p>
      ${e.photos.some(p=>/^assets\/[\w-]+\.webp$/.test(p.src))?'<small>内置示例图由 AI 生成，供构图和姿势参考。</small>':''}</div>`,
      'viewer',`<div class="title-row">
        <div><span class="tag">${esc(categoryName(e.category))}</span><h2 id="dialog-title">${esc(e.title)}</h2></div>
        <div class="row">${ib('bookmark',saved?'取消收藏':'收藏',`aria-pressed="${saved}"`,'icon-btn star')}${ib('edit','编辑图集','id="edit-entry"')}${ib('close','关闭','id="close"')}</div>
      </div>`);
    function show(i){
      index=(i+n)%n;
      const p=e.photos[index];
      $('#full').src=p.src;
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
    $('#edit-entry').onclick=()=>editor(e);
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
  function newName(name,exceptId=null){
    if(!name||name==='全部'||data.categories.some(c=>c.name.toLowerCase()===name.toLowerCase()&&c.id!==exceptId))
      throw Error('请填写一个尚未使用的分类名称。');
    return name;
  }
  function editCategory(category,back=false){
    frame(category?'重命名分类':'新建分类',`<form id="cat-form">
      <label>分类名称<input id="cat-name" maxlength="40" required autofocus value="${esc(category?.name||'')}" placeholder="例如，夜景"></label>
      <div class="actions"><button type="button" class="soft" id="cancel">取消</button><button class="solid">${category?'保存名称':'创建分类'}</button></div></form>`,'panel small');
    $('#cancel').onclick=()=>back?manage():close();
    $('#cat-form').onsubmit=async ev=>{
      ev.preventDefault();
      try{
        const name=newName($('#cat-name').value.trim(),category?.id);
        const item={id:category?.id||uid(),name};
        const next={...data,categories:category?data.categories.map(c=>c.id===item.id?item:c):[...data.categories,item]};
        await store.save(next);
        data=next;
        if(back){redraw();manage();}else{close();navigate(false,item.id);}
        notify(category?'分类名称已保存到本机':'已在本机创建分类');
      }catch(err){respond(err);}
    };
  }
  async function convertPhoto(file){
    if(!/^image\/(png|jpeg|webp|avif|heic|heif)$/i.test(file.type))throw Error('请选择浏览器支持的静态照片，建议使用 JPG、PNG 或 WebP。');
    const url=URL.createObjectURL(file);
    try{
      const img=new Image();
      img.src=url;
      await img.decode();
      const scale=Math.min(1,1920/Math.max(img.naturalWidth,img.naturalHeight));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));
      canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
      const ctx=canvas.getContext('2d');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.drawImage(img,0,0,canvas.width,canvas.height);
      return {src:canvas.toDataURL('image/webp',.87),alt:''};
    }catch{throw Error('有照片无法读取，请转为 JPG、PNG 或 WebP 后再试。');}
    finally{URL.revokeObjectURL(url);}
  }
  function editor(item){
    let photos=item?[...item.photos]:[], modified=false;
    const selected=item?.category||section||data.categories[0]?.id||'';
    frame(item?'编辑图集':'添加灵感',`<form id="editor">
      <div class="pair">
        <label>名称<input id="title" maxlength="100" value="${esc(item?.title||'')}" autofocus required placeholder="例如，俯拍人像"></label>
        <label>分类<select id="category">
          ${data.categories.map(c=>`<option value="${c.id}" ${c.id===selected?'selected':''}>${esc(c.name)}</option>`).join('')}
          <option value="">＋ 新建分类</option>
        </select></label>
      </div>
      <label id="inline-cat" ${selected?'hidden':''}>新分类名称<input id="inline-name" maxlength="40" placeholder="输入分类名称"></label>
      <div>
        <div class="title-row"><b>示例照片</b><span id="count"></span></div>
        <div class="uploads"></div>
        <input type="file" id="files" accept="image/jpeg,image/webp,image/png,image/avif,image/heic,image/heif" multiple hidden>
        <button type="button" id="pick">${icon('picture')}<span>选择照片或拖放到这里</span></button>
        <small id="photo-tip">可多选，第一张作为封面。照片会自动压缩。</small>
      </div>
      <label>拍摄说明<textarea id="description" required maxlength="5000" rows="4" placeholder="记录机位、构图方法，或给模特的动作提示…">${esc(item?.description||'')}</textarea></label>
      <div class="actions">
        ${item?ib('trash','删除图集','id="delete"','icon-btn destructive'):''}
        <button type="button" class="soft" id="cancel">取消</button>
        <button type="submit" class="solid" id="save-entry">保存到本机</button>
      </div>
    </form>`);
    beforeClose=()=>!modified||confirmAction('放弃未保存的内容？','此次填写的文字和选择的照片将不会保存。','放弃修改',true);
    function previews(){
      $('#count').textContent=photos.length+' / 50';
      $('.uploads').innerHTML=photos.map((p,i)=>`<div>
        <button type="button" data-cover="${i}" title="设为封面" aria-label="将第 ${i+1} 张设为封面"><img src="${p.src}" alt="${esc(p.alt)}">${i===0?'<span>封面</span>':''}</button>
        ${ib('close',`移除第 ${i+1} 张`,`data-remove="${i}"`,'remove')}
      </div>`).join('');
      $('#photo-tip').textContent=photos.length?'点按照片可设为封面。每组最多 50 张。':'可多选，第一张作为封面。照片会自动压缩。';
    }
    previews();
    $('.uploads').onclick=ev=>{
      const b=ev.target.closest('button');
      if(!b||locked)return;
      if(b.hasAttribute('data-cover'))photos.unshift(...photos.splice(+b.dataset.cover,1));
      else photos.splice(+b.dataset.remove,1);
      modified=true;previews();
    };
    async function addFiles(files){
      if(locked || !files.length)return;
      if(photos.length+files.length>50){respond(Error('每组最多 50 张照片。'));return;}
      locked=true;
      const pick=$('#pick');
      $('#error').textContent='';
      $('#save-entry').disabled=pick.disabled=true;
      try{
        for(const [i,f] of files.entries()){
          $('#pick span').textContent='正在处理 '+(i+1)+' / '+files.length;
          photos.push(await convertPhoto(f));modified=true;
        }
      }catch(err){respond(err);}
      finally{
        previews();$('#files').value='';$('#pick span').textContent='选择照片或拖放到这里';
        $('#save-entry').disabled=pick.disabled=locked=false;
      }
    }
    $('#pick').onclick=()=>$('#files').click();
    $('#files').onchange=ev=>addFiles([...ev.target.files]);
    $('#pick').ondragover=e=>{e.preventDefault();$('#pick').classList.add('over');};
    $('#pick').ondragleave=()=>$('#pick').classList.remove('over');
    $('#pick').ondrop=e=>{e.preventDefault();$('#pick').classList.remove('over');addFiles([...e.dataTransfer.files]);};
    $('#category').onchange=()=>{$('#inline-cat').hidden=!!$('#category').value;};
    $('#editor').oninput=()=>modified=true;
    $('#cancel').onclick=requestClose;
    if(item)$('#delete').onclick=async()=>{
      if(locked||!(await confirmAction('删除这组灵感？','将从本机图集中移除「'+item.title+'」。已发布的版本会保留到下次发布。','删除图集',true)))return;
      const next={...data,entries:data.entries.filter(e=>e.id!==item.id)}, stars=favorites.filter(id=>id!==item.id);
      try{await store.save(next,stars);data=next;favorites=stars;close();redraw();notify('已从本机删除图集');}catch(err){respond(err);}
    };
    $('#editor').onsubmit=async ev=>{
      ev.preventDefault();
      if(locked)return;
      try{
        const title=$('#title').value.trim(),description=$('#description').value.trim();
        if(!title||!description)throw Error('请填写名称和拍摄说明。');
        if(!photos.length)throw Error('请至少添加一张照片。');
        const categories=[...data.categories];
        let category=$('#category').value;
        if(!category){category=uid();categories.push({id:category,name:newName($('#inline-name').value.trim())});}
        const value={id:item?.id||uid(),category,title,description,photos,createdAt:item?.createdAt||Date.now()};
        const next={categories,entries:item?data.entries.map(e=>e.id===item.id?value:e):[value,...data.entries]};
        locked=true;
        await store.save(next);
        data=next;
        close();
        if(!item)order=0;
        navigate(false,category);
        notify('已保存到本机，可从右上角「···」发布');
      }catch(err){respond(err);}
      finally{locked=false;}
    };
  }

  function manage(){
    frame('管理灵感库',`
      <section>
        <div class="title-row"><h3>分类</h3><button id="create-cat">${icon('plus')}新建分类</button></div>
        <div class="category-table">${data.categories.map(c=>{
          const count=data.entries.filter(e=>e.category===c.id).length;
          return `<div class="row" data-key="${c.id}"><span>${esc(c.name)}</span><small>${count} 组</small>
          ${ib('edit','重命名'+c.name,'data-rename')}${ib('trash',count?'请先移走该分类下的图集':'删除'+c.name,'data-delete'+(count?' disabled':''))}</div>`;
        }).join('')}</div>
      </section>
      <section>
        <h3>本机数据</h3>
        <p>收藏和未发布的修改只保存在此浏览器。清除网站数据或更换设备前，请先导出备份。</p>
        <div class="row buttons"><button class="soft" id="export">${icon('download')}导出备份</button><button class="soft" id="import">${icon('upload')}导入备份</button>
        <input type="file" accept=".json,application/json" id="backup" hidden></div>
      </section>
      <section><h3>发布到 GitHub</h3>
        <p>${store.dirty?'有尚未发布的修改。发布后，所有人都能查看图集和照片。':'当前没有待发布的修改。保存图集或分类后，可在这里发布到公开网站。'}</p>
        <div class="row buttons"><button class="solid" id="publish" ${store.dirty?'':'disabled'}>发布更改${icon('arrow')}</button>
        ${store.dirty?'<button id="reset">放弃本地修改</button>':''}</div>
      </section>
    `,'panel manager');
    $('#create-cat').onclick=()=>editCategory(null,true);
    $('.category-table').onclick=async ev=>{
      const b=ev.target.closest('button');
      if(!b||b.disabled)return;
      const key=b.parentElement.dataset.key,category=data.categories.find(c=>c.id===key);
      if(b.hasAttribute('data-rename')){editCategory(category,true);return;}
      if(!await confirmAction('删除空分类？','将从本机移除「'+category.name+'」分类。','删除分类',true))return;
      const next={...data,categories:data.categories.filter(c=>c.id!==key)};
      try{await store.save(next);data=next;if(section===key)section='';redraw();manage();}
      catch(err){respond(err);}
    };
    $('#export').onclick=()=>{
      const a=document.createElement('a');
      const url=URL.createObjectURL(new Blob([store.exportBackup(data,favorites)],{type:'application/json'}));
      a.href=url;a.download='Framebook-'+new Date().toISOString().slice(0,10)+'.json';
      a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
    };
    $('#import').onclick=()=>$('#backup').click();
    $('#backup').onchange=async ev=>{
      const file=ev.target.files[0];
      if(!file)return;
      ev.target.value='';
      try{
        const imported=store.importBackup(await file.text());
        if(!await confirmAction('导入备份？',`备份包含 ${imported.data.categories.length} 个分类、${imported.data.entries.length} 组灵感。导入将覆盖本机的图集和收藏，线上内容保持不变。`,'确认导入'))return;
        await store.save(imported.data,imported.favorites);
        ({data,favorites}=imported);close();navigate();notify('备份已导入本机');
      }catch(err){respond(err);}
    };
    if($('#reset'))$('#reset').onclick=async()=>{
      if(!await confirmAction('放弃本地修改？','将恢复为打开本页时的网站版本。未发布的图集、照片和分类将被移除，请先导出备份。','放弃修改',true))return;
      try{({data,favorites}=await store.reset());close();navigate();notify('已恢复网站版本');}
      catch(err){respond(err);}
    };
    $('#publish').onclick=publish;
  }
  function publish(){
    const photos=data.entries.flatMap(e=>e.photos).filter(p=>p.src.startsWith('data:')).length;
    frame('发布到 GitHub',`<p>将把 ${data.categories.length} 个分类、${data.entries.length} 组灵感${photos?'（含 '+photos+' 张本机照片）':''}提交至 <strong>azhangxy/framebook</strong>。收藏仅保留在本机。</p>
      <p class="warning">所有发布的文字和照片都会公开，并保留在 Git 历史中。请确认有权公开展示全部内容。</p>
      <form id="publish-form" autocomplete="off">
        <label>GitHub 细粒度访问令牌<input type="password" autofocus id="token" required autocomplete="off" spellcheck="false" placeholder="github_pat_…"></label>
        <small>仅供站长发布。<a href="https://github.com/settings/personal-access-tokens/new?name=Framebook&amp;target_name=azhangxy&amp;contents=write" target="_blank" rel="noreferrer">创建令牌 ↗</a> 时仅选择 framebook 仓库，授予 Contents 读写权限。令牌只用于本次 GitHub API 请求，本站不会保存。</small>
        <label class="consent"><input type="checkbox" id="agree" required>我确认以上图集和照片可以公开</label>
        <div class="actions"><button type="button" id="cancel" class="soft">返回</button><button class="solid" type="submit">确认发布</button></div>
        <small id="progress" role="status"></small>
      </form>`,'panel publisher');
    $('#cancel').onclick=manage;
    $('#publish-form').onsubmit=async ev=>{
      ev.preventDefault();
      if(locked)return;
      let token=$('#token').value.trim();
      $('#token').value='';
      if(!token.startsWith('github_pat_')){respond(Error('请使用仅授权此仓库的 GitHub 细粒度访问令牌。'));return;}
      locked=true;
      $('#error').textContent='';
      all('#modal button, #modal input').forEach(b=>b.disabled=true);
      try{
        const published=await store.publish(token,msg=>$('#progress').textContent=msg);
        data=published.data;
        redraw();
        frame('已提交到 GitHub','<p>网站会在 GitHub Pages 部署完成后更新。你可以继续浏览，稍后刷新查看。</p><div class="actions"><button class="solid" id="done">完成</button></div>','panel publisher');
        $('#done').onclick=close;
      }catch(err){$('#progress').textContent='';respond(err);}
      finally{token='';locked=false;all('#modal button, #modal input').forEach(b=>b.disabled=false);}
    };
  }
  async function start(){
    wire();
    try{({data,favorites}=await store.load());}
    catch(err){respond(err);}
    redraw();
  }
  start();
})();

