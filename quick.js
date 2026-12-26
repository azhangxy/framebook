(() => {
  'use strict';

  const privateIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="11" rx="2.5"/><path d="M7.5 10.5V7a4.5 4.5 0 0 1 9 0v3.5M12 15v2.2"/></svg>';
  const friendsIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9.5" cy="8" r="3.8"/><path d="M2.5 20a7 5.5 0 0 1 14 0M16 4.5a3.6 3.6 0 0 1 0 7M17.5 15a5.5 5.5 0 0 1 4 5"/></svg>';
  const deviceIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="2" width="13" height="20" rx="2.5"/><path d="M11 18.5h2"/></svg>';

  // Draw only image pixels. Never send the source file, its name or its metadata.
  async function convertPhoto(file) {
    if (!/^image\/(png|jpeg|webp|avif|heic|heif)$/i.test(file.type)) {
      throw Error('请选择 JPG、PNG、WebP 或浏览器支持的其他静态照片。');
    }
    const url = URL.createObjectURL(file);
    const canvas = document.createElement('canvas');
    const img = new Image();
    try {
      img.src = url;
      await img.decode();
      const scale = Math.min(1, 1920 / Math.max(img.naturalWidth, img.naturalHeight));
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const encode = type => new Promise(resolve => canvas.toBlob(resolve, type, .86));
      let blob = await encode('image/webp');
      // Browsers without WebP encoders may return a PNG instead.
      if (blob?.type !== 'image/webp') blob = await encode('image/jpeg');
      if (!blob) throw Error();
      const src = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reader.onabort = reject;
        reader.readAsDataURL(blob);
      });
      return {src, alt: ''};
    } catch {
      throw Error('无法读取这张照片，请尝试转为 JPG 或 PNG。');
    } finally {
      canvas.width = canvas.height = 0;
      img.removeAttribute('src');
      URL.revokeObjectURL(url);
    }
  }

  function open({item, categories, section, user, friends = [], frame, confirmAction,
                 respond, close, setBeforeClose, setLocked, onSave, onDelete, icon, ib,
                 esc, maxPhotos = 50}) {
    const photos = item ? [...item.photos] : [];
    let changed = false, busy = false;
    const selected = item?.category || section || categories[0]?.id || '';
    const day = new Date(item?.createdAt || Date.now());
    const initialShared = !!(user && item?.shared);
    frame(item ? '编辑图集' : '记录灵感', `<form id="editor" autocomplete="off">
      <div class="quick-media">
        <div class="uploads" role="group" aria-label="已选照片"></div>
        <div class="quick-pickers">
          <input id="files" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" hidden>
          <input id="camera-file" type="file" capture="environment" accept="image/*" hidden>
          <button id="pick" type="button" autofocus>${icon('picture')}<span>选择照片</span><small>可多选、拖放或粘贴</small></button>
          <button id="camera" type="button">${icon('street')}拍照</button>
        </div>
        <div class="quick-hint" hidden>
          <small id="photo-tip">点按照片设为封面</small>
          <span id="count" aria-live="polite"></span>
        </div>
      </div>
      <div class="pair">
        <label>分类
          <select id="category">
            ${categories.map(c => `<option value="${esc(c.id)}" ${c.id === selected ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            <option value="">＋ 新建分类</option>
          </select>
        </label>
        <label><span>名称 <em>选填</em></span>
          <input id="title" maxlength="100" value="${esc(item?.title || '')}">
        </label>
      </div>
      <label id="inline-cat" hidden>新分类名称
        <input id="inline-name" maxlength="40" placeholder="例如，运动">
      </label>
      <label><span>拍摄说明 <em>选填</em></span>
        <textarea id="description" rows="2" maxlength="5000" placeholder="记下喜欢的光线、机位或动作…">${esc(item?.description || '')}</textarea>
      </label>
      ${user ? `<div class="quick-audience">
        <div class="title-row">
          <b id="audience-title">谁可以看</b>
          <div class="quick-options" role="radiogroup" aria-labelledby="audience-title" aria-describedby="audience-tip">
            <label><input type="radio" name="audience" value="private" id="private" ${initialShared ? '' : 'checked'}><span>${privateIcon}仅自己</span></label>
            <label><input type="radio" name="audience" value="friends" id="shared" ${initialShared ? 'checked' : ''}><span>${friendsIcon}所有好友</span></label>
          </div>
        </div>
        <small id="audience-tip" aria-live="polite"></small>
      </div>` : `<small class="quick-local">${deviceIcon}仅保存在此浏览器，不会上传。</small>`}
      <div class="actions">
        ${item ? ib('trash', '删除图集', 'id="delete"', 'icon-btn destructive') : ''}
        <button type="button" class="soft" id="cancel">取消</button>
        <button type="submit" class="solid" id="save-entry"></button>
      </div>
    </form>`, 'panel quick-panel');
    const form = document.getElementById('editor');
    const modal = form.closest('dialog');
    const $ = sel => form.querySelector(sel);
    const category = $('#category'), pick = $('#pick'), thumbs = $('.uploads');
    const submit = $('#save-entry'), name = $('#inline-name');
    const active = () => form.isConnected && modal.open;
    const shared = () => !!$('#shared')?.checked;
    const clearError = () => {
      const alert = modal.querySelector('#error');
      if (alert) alert.textContent = '';
    };
    function updateTitle() {
      const inline = !category.value;
      $('#inline-cat').hidden = !inline;
      name.required = inline;
      const label = inline ? name.value.trim() : category.selectedOptions[0].textContent;
      $('#title').placeholder = `${label || '灵感'} · ${day.getMonth() + 1} 月 ${day.getDate()} 日`;
    }
    function audience() {
      if (user) {
        $('#audience-tip').textContent = shared()
          ? (friends.length ? '目前和以后添加的好友都能看到这组图和说明。' : '你还没有好友，以后添加的好友都能看到这组图和说明。')
          : (initialShared ? '保存后，好友将无法再查看这组灵感。' : '只有你可以查看，之后随时可以分享。');
      }
      submit.textContent = !user ? '保存到本机'
        : (shared() && !initialShared ? '保存并分享' : (item ? '保存更改' : '保存'));
    }
    function lock(value, saving = false) {
      busy = value;
      setLocked(value);
      if (!active()) return;
      form.setAttribute('aria-busy', String(value));
      for (const control of form.elements) {
        control.disabled = value && (saving || control.tagName === 'BUTTON');
      }
      modal.querySelector('#close').disabled = value;
      if (!value) {
        pick.disabled = $('#camera').disabled = photos.length >= maxPhotos;
        audience();
      }
    }
    function previews() {
      const hasPhotos = !!photos.length;
      $('.quick-media').classList.toggle('has-photos', hasPhotos);
      $('.quick-hint').hidden = !hasPhotos;
      $('#count').textContent = `${photos.length} / ${maxPhotos}`;
      $('#pick span').textContent = hasPhotos ? '继续添加' : '选择照片';
      thumbs.innerHTML = photos.map((p, i) => `<div>
        <button type="button" data-cover="${i}" aria-pressed="${i === 0}" aria-label="${i === 0 ? '封面照片' : '将第 ' + (i+1) + ' 张设为封面'}" title="设为封面">
          <img src="${esc(p.src)}" alt="${esc(p.alt || '')}">
          ${i === 0 ? '<span>封面</span>' : ''}
        </button>
        ${ib('close', '移除第 ' + (i+1) + ' 张', `data-remove="${i}"`, 'remove')}
      </div>`).join('');
      pick.disabled = $('#camera').disabled = photos.length >= maxPhotos;
    }
    updateTitle();
    audience();
    previews();

    form.oninput = () => { changed = true; clearError(); };
    form.onkeydown = event => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        if (!busy) form.requestSubmit();
      }
    };
    category.onchange = () => { updateTitle(); if (!category.value) name.focus(); };
    name.oninput = updateTitle;
    if (user) $('.quick-options').onchange = audience;
    const mayLeave = () => !busy && (!changed ||
      confirmAction('放弃未保存的内容？', '这次选择的照片和填写的内容不会保存。', '放弃修改', true));
    setBeforeClose(mayLeave);
    $('#cancel').onclick = async () => { if (await mayLeave()) close(); };
    thumbs.onclick = event => {
      const button = event.target.closest('button');
      if (!button || busy) return;
      if ('cover' in button.dataset) {
        if (button.dataset.cover === '0') return;
        photos.unshift(...photos.splice(+button.dataset.cover, 1));
        thumbs.scrollLeft = 0;
      } else photos.splice(+button.dataset.remove, 1);
      changed = true;
      previews();
    };

    async function addFiles(files) {
      if (!files.length || busy || !active()) return;
      clearError();
      if (photos.length + files.length > maxPhotos) {
        respond(Error(`每组可放 ${maxPhotos} 张照片，目前还能添加 ${maxPhotos - photos.length} 张。`));
        return;
      }
      lock(true);
      const failed = [];
      try {
        for (const [i, file] of files.entries()) {
          if (!active()) return;
          $('#pick span').textContent = `处理中 ${i+1} / ${files.length}`;
          try {
            photos.push(await convertPhoto(file));
            changed = true;
          } catch (err) { failed.push(err); }
        }
        if (!active()) return;
        previews();
        thumbs.scrollLeft = thumbs.scrollWidth;
        if (failed.length) {
          respond(failed.length === 1 ? failed[0] : Error(`${failed.length} 张照片未能添加，请转为 JPG 或 PNG 后重试。`));
        }
      } finally { lock(false); }
    }
    for (const [button, input] of [[pick, $('#files')], [$('#camera'), $('#camera-file')]]) {
      button.onclick = () => input.click();
      input.onchange = () => {
        const files = [...input.files];
        input.value = '';
        addFiles(files);
      };
    }
    form.ondragover = event => { event.preventDefault(); pick.classList.add('over'); };
    form.ondragleave = event => {
      if (!form.contains(event.relatedTarget)) pick.classList.remove('over');
    };
    form.ondrop = event => {
      event.preventDefault();
      pick.classList.remove('over');
      addFiles([...event.dataTransfer.files]);
    };
    function onPaste(event) {
      const files = [...(event.clipboardData?.files || [])].filter(file => file.type.startsWith('image/'));
      if (!active() || !files.length) return;
      event.preventDefault();
      addFiles(files);
    }
    function cleanup() {
      // A close event can arrive after the same dialog has already reopened.
      if (active()) return;
      modal.removeEventListener('paste', onPaste);
      modal.removeEventListener('close', cleanup);
    }
    modal.addEventListener('paste', onPaste);
    modal.addEventListener('close', cleanup);

    if (item) $('#delete').onclick = async () => {
      if (busy || !await confirmAction('删除这组灵感？',
        `将删除「${item.title}」和其中的 ${item.photos.length} 张照片。${initialShared ? '好友也将无法查看。' : ''}`, '删除图集', true)) return;
      lock(true, true);
      try { await onDelete(); }
      catch (err) { if (active()) respond(err); }
      finally { lock(false); }
    };
    form.onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      clearError();
      if (!photos.length) { respond(Error('请至少添加一张照片。')); return; }
      const newCategory = category.value ? '' : name.value.trim();
      if (!category.value && (!newCategory || newCategory === '全部' ||
          categories.some(c => c.name.toLowerCase() === newCategory.toLowerCase()))) {
        respond(Error('请填写一个尚未使用的分类名称。'));
        name.focus();
        return;
      }
      const fields = {
        title: $('#title').value.trim() || $('#title').placeholder,
        category: category.value,
        description: $('#description').value.trim(),
        photos: [...photos],
        shared: shared(),
        newCategory
      };
      lock(true, true);
      submit.textContent = '保存中…';
      try { await onSave(fields); }
      catch (err) { if (active()) respond(err); }
      finally { lock(false); }
    };
  }
  window.FrameQuick = Object.freeze({open});
})();
