document.addEventListener('DOMContentLoaded', () => {
  const POSTS_OVERRIDE_KEY = 'voxezio_blog_posts_override_v1';
  const FORM_DRAFT_KEY = 'voxezio_admin_draft_v1';

  const toastEl = document.getElementById('mc-toast');
  let toastTimer = null;
  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
  };

  /* =========================================================
   * 1. Navbar Menu & 2-Layer Minecraft Head Avatar
   * ========================================================= */
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');
  if (menuToggle && navLinks) {
    const closeMenu = () => {
      navLinks.classList.remove('open');
      menuToggle.setAttribute('aria-expanded', 'false');
    };
    menuToggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', (e) => {
      if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !menuToggle.contains(e.target)) {
        closeMenu();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  const avatarCanvas = document.getElementById('mc-avatar-canvas');
  if (avatarCanvas) {
    const actx = avatarCanvas.getContext('2d');
    const cachedRaw = localStorage.getItem('voxezio_mc_head_v1');
    if (cachedRaw && actx) {
      try {
        const parsed = JSON.parse(cachedRaw);
        if (parsed?.url) {
          const img = new Image();
          img.onload = () => {
            actx.imageSmoothingEnabled = false;
            actx.drawImage(img, 0, 0, 32, 32);
          };
          img.src = parsed.url;
        }
      } catch (_) {}
    }
  }

  /* =========================================================
   * 2. GitHub Auth Bar & Main Tabs
   * ========================================================= */
  const tabPosts = document.getElementById('tab-posts');
  const tabComments = document.getElementById('tab-comments');
  const panelPosts = document.getElementById('panel-posts');
  const panelComments = document.getElementById('panel-comments');
  const ghAuthBar = document.getElementById('gh-auth-bar');

  const renderAuthBar = () => {
    if (!ghAuthBar || !window.VoxezioGitHub) return;
    ghAuthBar.innerHTML = '';
    const user = window.VoxezioGitHub.getUser();

    const row = document.createElement('div');
    row.className = 'mod-toolbar';
    row.style.marginBottom = '0';

    if (user) {
      const info = document.createElement('div');
      info.className = 'admin-item-head';
      info.style.alignItems = 'center';
      info.style.gap = '10px';

      const text = document.createElement('span');
      text.className = 'admin-item-title';
      text.style.color = 'var(--mc-green)';
      text.textContent = `GitHub: @${user.login}`;
      info.appendChild(text);

      const logoutBtn = document.createElement('button');
      logoutBtn.type = 'button';
      logoutBtn.className = 'slot-btn btn-xs btn-danger';
      logoutBtn.textContent = 'Выйти';
      logoutBtn.addEventListener('click', () => {
        window.VoxezioGitHub.logout();
        renderAuthBar();
        showToast('Вышли из GitHub');
      });

      row.append(info, logoutBtn);
    } else {
      const form = document.createElement('form');
      form.className = 'admin-actions-row';
      form.style.width = '100%';
      form.style.alignItems = 'center';

      const tokenInput = document.createElement('input');
      tokenInput.type = 'password';
      tokenInput.className = 'mc-input';
      tokenInput.style.flex = '1 1 220px';
      tokenInput.placeholder = 'GitHub Token (для публикации постов и модерации)';

      const loginBtn = document.createElement('button');
      loginBtn.type = 'submit';
      loginBtn.className = 'mc-btn mc-btn-green btn-xs';
      loginBtn.textContent = 'Войти через GitHub';

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          loginBtn.disabled = true;
          const profile = await window.VoxezioGitHub.loginWithToken(tokenInput.value);
          renderAuthBar();
          showToast(`Вход выполнен: @${profile.login}`);
        } catch (err) {
          showToast(err.message);
        } finally {
          loginBtn.disabled = false;
        }
      });

      form.append(tokenInput, loginBtn);
      row.appendChild(form);
    }

    ghAuthBar.appendChild(row);
  };
  renderAuthBar();

  const switchTab = (tab) => {
    const isPosts = tab === 'posts';
    tabPosts?.classList.toggle('active', isPosts);
    tabComments?.classList.toggle('active', !isPosts);
    tabPosts?.setAttribute('aria-selected', String(isPosts));
    tabComments?.setAttribute('aria-selected', String(!isPosts));
    panelPosts?.classList.toggle('admin-hidden', !isPosts);
    panelComments?.classList.toggle('admin-hidden', isPosts);
  };

  tabPosts?.addEventListener('click', () => switchTab('posts'));
  tabComments?.addEventListener('click', () => {
    switchTab('comments');
    renderCommentsModeration();
  });

  /* =========================================================
   * 3. Safe Markdown Renderer (matches blog/blog.js)
   * ========================================================= */
  const renderInlineMd = (parent, text) => {
    const tokenRe = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|!\[[^\]]*\]\([^)]+\)|\[[^\]]+\]\([^)]+\))/g;
    let lastIdx = 0;
    let match;
    while ((match = tokenRe.exec(text)) !== null) {
      if (match.index > lastIdx) {
        parent.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
      }
      const tok = match[0];
      if (tok.startsWith('**') && tok.endsWith('**')) {
        const strong = document.createElement('strong');
        strong.textContent = tok.slice(2, -2);
        parent.appendChild(strong);
      } else if (tok.startsWith('*') && tok.endsWith('*')) {
        const em = document.createElement('em');
        em.textContent = tok.slice(1, -1);
        parent.appendChild(em);
      } else if (tok.startsWith('`') && tok.endsWith('`')) {
        const code = document.createElement('code');
        code.textContent = tok.slice(1, -1);
        parent.appendChild(code);
      } else if (tok.startsWith('![')) {
        const m = /^!\[([^\]]*)\]\(([^)]+)\)$/.exec(tok);
        if (m && /^https?:\/\/|^\.\.?\/|^\/[^/]/.test(m[2])) {
          const img = document.createElement('img');
          img.alt = m[1];
          img.crossOrigin = 'anonymous';
          img.addEventListener('load', () => {
            try {
              const c = document.createElement('canvas');
              const w = Math.min(64, img.naturalWidth || 64);
              const h = Math.min(64, img.naturalHeight || 64);
              c.width = w;
              c.height = h;
              const cx = c.getContext('2d');
              cx.drawImage(img, 0, 0, w, h);
              const data = cx.getImageData(0, 0, w, h).data;
              for (let k = 3; k < data.length; k += 4) {
                if (data[k] < 250) {
                  img.classList.add('img-transparent');
                  break;
                }
              }
            } catch (_) {}
          });
          img.src = m[2];
          parent.appendChild(img);
        } else {
          parent.appendChild(document.createTextNode(tok));
        }
      } else if (tok.startsWith('[')) {
        const m = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(tok);
        if (m && /^https?:\/\/|^\.\.?\/|^\/[^/]|^#/.test(m[2])) {
          const a = document.createElement('a');
          a.textContent = m[1];
          a.href = m[2];
          if (m[2].startsWith('http')) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          parent.appendChild(a);
        } else {
          parent.appendChild(document.createTextNode(tok));
        }
      }
      lastIdx = tokenRe.lastIndex;
    }
    if (lastIdx < text.length) {
      parent.appendChild(document.createTextNode(text.slice(lastIdx)));
    }
  };

  const renderMarkdownBody = (container, raw) => {
    container.innerHTML = '';
    const lines = String(raw || '').split('\n');
    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.trim()) {
        i++;
        continue;
      }
      if (line.trim().startsWith('```')) {
        const codeLines = [];
        i++;
        while (i < lines.length && !lines[i].trim().startsWith('```')) {
          codeLines.push(lines[i]);
          i++;
        }
        i++;
        const pre = document.createElement('pre');
        const code = document.createElement('code');
        code.textContent = codeLines.join('\n');
        pre.appendChild(code);
        container.appendChild(pre);
        continue;
      }
      if (/^---+$/.test(line.trim())) {
        container.appendChild(document.createElement('hr'));
        i++;
        continue;
      }
      if (line.startsWith('### ')) {
        const h4 = document.createElement('h4');
        renderInlineMd(h4, line.slice(4));
        container.appendChild(h4);
        i++;
        continue;
      }
      if (line.startsWith('## ')) {
        const h3 = document.createElement('h3');
        renderInlineMd(h3, line.slice(3));
        container.appendChild(h3);
        i++;
        continue;
      }
      if (line.startsWith('> ')) {
        const bq = document.createElement('blockquote');
        renderInlineMd(bq, line.slice(2));
        container.appendChild(bq);
        i++;
        continue;
      }
      if (/^[-*]\s+/.test(line)) {
        const ul = document.createElement('ul');
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          const li = document.createElement('li');
          renderInlineMd(li, lines[i].replace(/^[-*]\s+/, ''));
          ul.appendChild(li);
          i++;
        }
        container.appendChild(ul);
        continue;
      }
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !lines[i].trim().startsWith('```') &&
        !/^---+$/.test(lines[i].trim()) &&
        !lines[i].startsWith('## ') &&
        !lines[i].startsWith('### ') &&
        !lines[i].startsWith('> ') &&
        !/^[-*]\s+/.test(lines[i])
      ) {
        paraLines.push(lines[i]);
        i++;
      }
      const p = document.createElement('p');
      renderInlineMd(p, paraLines.join(' '));
      container.appendChild(p);
    }
  };

  /* =========================================================
   * 4. Rich Blog Editor (Toolbar, Live Preview, Drafts, Publish)
   * ========================================================= */
  let posts = [];
  let idTouched = false;
  let postFilter = 'all';
  let postSearchQuery = '';

  const postForm = document.getElementById('post-form');
  const postFormTitle = document.getElementById('post-form-title');
  const origIdInput = document.getElementById('post-edit-original-id');
  const titleInput = document.getElementById('post-title');
  const idInput = document.getElementById('post-id');
  const dateInput = document.getElementById('post-date');
  const statusSelect = document.getElementById('post-status');
  const tagsInput = document.getElementById('post-tags');
  const summaryInput = document.getElementById('post-summary');
  const contentInput = document.getElementById('post-content');
  const cancelBtn = document.getElementById('post-cancel-btn');
  const postsListEl = document.getElementById('admin-posts-list');
  const postsCountEl = document.getElementById('posts-count');
  const previewTitleEl = document.getElementById('preview-title');
  const previewBodyEl = document.getElementById('preview-body');
  const editorStatsEl = document.getElementById('editor-stats');
  const editorWorkspaceEl = document.getElementById('editor-workspace');
  const editorPreviewEl = document.getElementById('editor-preview');
  const searchPostsInput = document.getElementById('admin-posts-search');

  const todayFormatted = () => new Date().toLocaleDateString('ru-RU');
  if (dateInput && !dateInput.value) dateInput.value = todayFormatted();

  const slugify = (str) =>
    str
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9а-яё\s-]/gi, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .slice(0, 48) || `post-${Date.now()}`;

  const updateEditorPreviewAndStats = () => {
    const rawText = contentInput?.value || '';
    if (previewTitleEl) {
      previewTitleEl.textContent = titleInput?.value.trim() || 'Предпросмотр статьи';
    }
    if (previewBodyEl) {
      if (rawText.trim()) {
        renderMarkdownBody(previewBodyEl, rawText);
      } else {
        previewBodyEl.innerHTML = '';
        const p = document.createElement('p');
        p.textContent = 'Здесь в реальном времени отобразится оформленный текст вашей статьи.';
        previewBodyEl.appendChild(p);
      }
    }
    if (editorStatsEl) {
      const words = rawText.trim() ? rawText.trim().split(/\s+/).length : 0;
      const mins = Math.max(1, Math.ceil(words / 180));
      editorStatsEl.textContent = `Слов: ${words} • ~${mins} мин чтения`;
    }
  };

  const saveFormDraft = () => {
    try {
      localStorage.setItem(
        FORM_DRAFT_KEY,
        JSON.stringify({
          origId: origIdInput?.value || '',
          title: titleInput?.value || '',
          id: idInput?.value || '',
          date: dateInput?.value || '',
          status: statusSelect?.value || 'published',
          tags: tagsInput?.value || '',
          summary: summaryInput?.value || '',
          content: contentInput?.value || ''
        })
      );
    } catch (_) {}
  };

  const restoreFormDraft = () => {
    try {
      const raw = localStorage.getItem(FORM_DRAFT_KEY);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (!d || (!d.title && !d.content && !d.summary)) return;
      if (origIdInput) origIdInput.value = d.origId || '';
      if (titleInput) titleInput.value = d.title || '';
      if (idInput) idInput.value = d.id || '';
      if (dateInput && d.date) dateInput.value = d.date;
      if (statusSelect && d.status) statusSelect.value = d.status;
      if (tagsInput) tagsInput.value = d.tags || '';
      if (summaryInput) summaryInput.value = d.summary || '';
      if (contentInput) contentInput.value = d.content || '';
      if (d.origId && postFormTitle) {
        postFormTitle.textContent = `Редактирование: ${d.origId}`;
        cancelBtn?.classList.remove('admin-hidden');
        idTouched = true;
      }
    } catch (_) {}
  };

  // Editor Mode Switcher (edit / split / preview)
  document.querySelectorAll('.editor-mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.editor-mode-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      const mode = btn.dataset.mode;
      editorWorkspaceEl?.classList.toggle('split', mode === 'split');
      contentInput?.classList.toggle('admin-hidden', mode === 'preview');
      editorPreviewEl?.classList.toggle('admin-hidden', mode === 'edit');
    });
  });

  // Markdown Toolbar
  const applyMarkdownAction = (action) => {
    if (!contentInput) return;
    const start = contentInput.selectionStart || 0;
    const end = contentInput.selectionEnd || 0;
    const val = contentInput.value;
    const selected = val.slice(start, end);

    let replacement = '';
    let cursorOffset = 0;

    if (action === 'bold') {
      const inner = selected || 'жирный текст';
      replacement = `**${inner}**`;
      cursorOffset = selected ? replacement.length : 2;
    } else if (action === 'italic') {
      const inner = selected || 'курсив';
      replacement = `*${inner}*`;
      cursorOffset = selected ? replacement.length : 1;
    } else if (action === 'h2') {
      replacement = `\n## ${selected || 'Заголовок'}\n`;
    } else if (action === 'h3') {
      replacement = `\n### ${selected || 'Подзаголовок'}\n`;
    } else if (action === 'code') {
      replacement = `\`${selected || 'код'}\``;
    } else if (action === 'codeblock') {
      replacement = `\n\`\`\`\n${selected || 'console.log("Hello");'}\n\`\`\`\n`;
    } else if (action === 'quote') {
      replacement = `\n> ${selected || 'Цитата'}\n`;
    } else if (action === 'list') {
      const lines = (selected || 'Пункт 1\nПункт 2')
        .split('\n')
        .map((l) => `- ${l}`)
        .join('\n');
      replacement = `\n${lines}\n`;
    } else if (action === 'link') {
      replacement = `[${selected || 'Текст ссылки'}](https://example.com)`;
    } else if (action === 'image') {
      replacement = `![${selected || 'Описание'}](https://example.com/image.png)`;
    } else if (action === 'hr') {
      replacement = `\n---\n`;
    }

    contentInput.value = val.slice(0, start) + replacement + val.slice(end);
    const nextPos = cursorOffset ? start + cursorOffset : start + replacement.length;
    contentInput.focus();
    contentInput.setSelectionRange(nextPos, nextPos);
    updateEditorPreviewAndStats();
    saveFormDraft();
  };

  document.querySelectorAll('#editor-toolbar .tb-btn').forEach((btn) => {
    btn.addEventListener('click', () => applyMarkdownAction(btn.dataset.md));
  });

  titleInput?.addEventListener('input', () => {
    if (!idTouched && !origIdInput.value && idInput) {
      idInput.value = slugify(titleInput.value);
    }
    updateEditorPreviewAndStats();
    saveFormDraft();
  });

  idInput?.addEventListener('input', () => {
    idTouched = true;
    saveFormDraft();
  });

  [dateInput, statusSelect, tagsInput, summaryInput, contentInput].forEach((el) => {
    el?.addEventListener('input', () => {
      updateEditorPreviewAndStats();
      saveFormDraft();
    });
  });

  const savePostsOverride = () => {
    try {
      localStorage.setItem(POSTS_OVERRIDE_KEY, JSON.stringify(posts));
    } catch (_) {}
  };

  const resetPostForm = () => {
    if (origIdInput) origIdInput.value = '';
    if (titleInput) titleInput.value = '';
    if (idInput) idInput.value = '';
    if (dateInput) dateInput.value = todayFormatted();
    if (statusSelect) statusSelect.value = 'published';
    if (tagsInput) tagsInput.value = '';
    if (summaryInput) summaryInput.value = '';
    if (contentInput) contentInput.value = '';
    if (postFormTitle) postFormTitle.textContent = 'Новая запись';
    cancelBtn?.classList.add('admin-hidden');
    idTouched = false;
    localStorage.removeItem(FORM_DRAFT_KEY);
    updateEditorPreviewAndStats();
  };

  cancelBtn?.addEventListener('click', resetPostForm);

  const renderAdminPosts = () => {
    if (!postsListEl) return;
    const q = postSearchQuery.trim().toLowerCase();
    const filtered = posts.filter((p) => {
      const st = p.status || 'published';
      const statusOk = postFilter === 'all' || st === postFilter;
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.tags || []).join(' ').toLowerCase().includes(q);
      return statusOk && searchOk;
    });

    if (postsCountEl) postsCountEl.textContent = String(posts.length);
    postsListEl.innerHTML = '';

    if (!filtered.length) {
      const empty = document.createElement('div');
      empty.className = 'releases-empty';
      empty.textContent = 'Постов по выбранным параметрам нет.';
      postsListEl.appendChild(empty);
      return;
    }

    filtered.forEach((post) => {
      const realIdx = posts.indexOf(post);
      const st = post.status || 'published';
      const card = document.createElement('div');
      card.className = 'admin-item-card';

      const head = document.createElement('div');
      head.className = 'admin-item-head';

      const title = document.createElement('div');
      title.className = 'admin-item-title';
      title.textContent = post.title;

      const rightMeta = document.createElement('div');
      rightMeta.className = 'admin-item-btns';

      const badge = document.createElement('span');
      badge.className = `status-badge ${st === 'draft' ? 'status-pending' : 'status-approved'}`;
      badge.textContent = st === 'draft' ? 'Черновик' : 'Опубликован';

      const meta = document.createElement('span');
      meta.className = 'admin-item-meta';
      meta.textContent = `${post.date} • #${post.id}`;

      rightMeta.append(meta, badge);
      head.append(title, rightMeta);

      const summary = document.createElement('div');
      summary.className = 'admin-item-meta';
      summary.textContent = post.summary;

      const btns = document.createElement('div');
      btns.className = 'admin-item-btns';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'slot-btn btn-xs';
      editBtn.textContent = 'Редактировать';
      editBtn.addEventListener('click', () => {
        if (origIdInput) origIdInput.value = post.id;
        if (titleInput) titleInput.value = post.title;
        if (idInput) idInput.value = post.id;
        if (dateInput) dateInput.value = post.date;
        if (statusSelect) statusSelect.value = st;
        if (tagsInput) tagsInput.value = (post.tags || []).join(', ');
        if (summaryInput) summaryInput.value = post.summary;
        if (contentInput) {
          contentInput.value = Array.isArray(post.content) ? post.content.join('\n\n') : String(post.content || '');
        }
        if (postFormTitle) postFormTitle.textContent = `Редактирование: ${post.id}`;
        cancelBtn?.classList.remove('admin-hidden');
        idTouched = true;
        updateEditorPreviewAndStats();
        saveFormDraft();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

      const dupBtn = document.createElement('button');
      dupBtn.type = 'button';
      dupBtn.className = 'slot-btn btn-xs';
      dupBtn.textContent = 'Дублировать';
      dupBtn.addEventListener('click', () => {
        const copy = {
          ...post,
          id: `${post.id}-copy`,
          title: `${post.title} (копия)`,
          status: 'draft'
        };
        posts.splice(realIdx + 1, 0, copy);
        savePostsOverride();
        renderAdminPosts();
        showToast('Создана копия (черновик)');
      });

      const upBtn = document.createElement('button');
      upBtn.type = 'button';
      upBtn.className = 'slot-btn btn-xs';
      upBtn.textContent = '↑';
      upBtn.title = 'Выше';
      upBtn.disabled = realIdx <= 0;
      upBtn.addEventListener('click', () => {
        if (realIdx <= 0) return;
        [posts[realIdx - 1], posts[realIdx]] = [posts[realIdx], posts[realIdx - 1]];
        savePostsOverride();
        renderAdminPosts();
      });

      const downBtn = document.createElement('button');
      downBtn.type = 'button';
      downBtn.className = 'slot-btn btn-xs';
      downBtn.textContent = '↓';
      downBtn.title = 'Ниже';
      downBtn.disabled = realIdx >= posts.length - 1;
      downBtn.addEventListener('click', () => {
        if (realIdx >= posts.length - 1) return;
        [posts[realIdx + 1], posts[realIdx]] = [posts[realIdx], posts[realIdx + 1]];
        savePostsOverride();
        renderAdminPosts();
      });

      const openLink = document.createElement('a');
      openLink.href = `../blog/?post=${encodeURIComponent(post.id)}`;
      openLink.target = '_blank';
      openLink.rel = 'noopener noreferrer';
      openLink.className = 'slot-btn btn-xs';
      openLink.style.textDecoration = 'none';
      openLink.textContent = 'Открыть ↗';

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'slot-btn btn-xs btn-danger';
      delBtn.textContent = 'Удалить';
      delBtn.addEventListener('click', () => {
        posts = posts.filter((p) => p.id !== post.id);
        savePostsOverride();
        renderAdminPosts();
        showToast('Пост удалён');
      });

      btns.append(editBtn, dupBtn, upBtn, downBtn, openLink, delBtn);
      card.append(head, summary, btns);
      postsListEl.appendChild(card);
    });
  };

  searchPostsInput?.addEventListener('input', (e) => {
    postSearchQuery = e.target.value;
    renderAdminPosts();
  });

  document.querySelectorAll('.post-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.post-filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      postFilter = btn.dataset.filter || 'all';
      renderAdminPosts();
    });
  });

  postForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const origId = origIdInput?.value.trim();
    const newId = idInput?.value.trim() || slugify(titleInput?.value || '');
    const title = titleInput?.value.trim();
    const date = dateInput?.value.trim() || todayFormatted();
    const status = statusSelect?.value || 'published';
    const tags = (tagsInput?.value || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const summary = summaryInput?.value.trim();
    const rawBody = (contentInput?.value || '').trim();

    if (!title || !summary || !rawBody) return;

    const newPost = {
      id: newId,
      date,
      status,
      tags,
      title,
      summary,
      content: rawBody.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
    };

    if (origId) {
      const idx = posts.findIndex((p) => p.id === origId);
      if (idx !== -1) posts[idx] = newPost;
      else posts.unshift(newPost);
      showToast('Запись обновлена');
    } else {
      posts = posts.filter((p) => p.id !== newId);
      posts.unshift(newPost);
      showToast('Запись сохранена');
    }

    savePostsOverride();
    renderAdminPosts();
    resetPostForm();
  });

  document.getElementById('publish-gh-btn')?.addEventListener('click', async () => {
    if (!window.VoxezioGitHub?.getToken()) {
      showToast('Сначала войдите через GitHub вверху страницы');
      return;
    }
    try {
      await window.VoxezioGitHub.publishPostsJson(posts);
      localStorage.removeItem(POSTS_OVERRIDE_KEY);
      showToast('Блог опубликован в GitHub!');
    } catch (err) {
      showToast(`Ошибка: ${err.message}`);
    }
  });

  document.getElementById('export-posts-btn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(posts, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'posts.json';
    a.click();
    URL.revokeObjectURL(a.href);
    showToast('Файл posts.json скачан');
  });

  document.getElementById('reset-posts-btn')?.addEventListener('click', async () => {
    localStorage.removeItem(POSTS_OVERRIDE_KEY);
    await loadPosts();
    resetPostForm();
    showToast('Загружены посты с GitHub');
  });

  const loadPosts = async () => {
    try {
      const overrideRaw = localStorage.getItem(POSTS_OVERRIDE_KEY);
      if (overrideRaw) {
        const parsed = JSON.parse(overrideRaw);
        if (Array.isArray(parsed)) {
          posts = parsed;
          renderAdminPosts();
          return;
        }
      }
    } catch (_) {}

    try {
      const res = await fetch('../blog/posts.json');
      posts = res.ok ? await res.json() : [];
    } catch (_) {
      posts = [];
    }
    renderAdminPosts();
  };

  /* =========================================================
   * 5. Comment Moderation (GitHub Discussions via GraphQL)
   * ========================================================= */
  const commentsListEl = document.getElementById('admin-comments-list');

  document.getElementById('refresh-gh-comments-btn')?.addEventListener('click', () => {
    renderCommentsModeration();
  });

  const renderCommentsModeration = async () => {
    if (!commentsListEl) return;

    if (!window.VoxezioGitHub?.getToken()) {
      commentsListEl.innerHTML = '';
      const empty = document.createElement('div');
      empty.className = 'releases-empty';
      empty.textContent = 'Войдите через GitHub выше, чтобы просматривать и модерировать комментарии в Discussions.';
      commentsListEl.appendChild(empty);
      return;
    }

    commentsListEl.innerHTML = '';
    const loading = document.createElement('div');
    loading.className = 'releases-empty';
    loading.textContent = 'Загрузка комментариев из GitHub Discussions...';
    commentsListEl.appendChild(loading);

    try {
      const comments = await window.VoxezioGitHub.fetchAllDiscussionComments();
      commentsListEl.innerHTML = '';

      if (!comments.length) {
        const empty = document.createElement('div');
        empty.className = 'releases-empty';
        empty.textContent = 'Комментариев в GitHub Discussions пока нет.';
        commentsListEl.appendChild(empty);
        return;
      }

      comments.forEach((comment) => {
        const card = document.createElement('div');
        card.className = 'admin-item-card';

        const head = document.createElement('div');
        head.className = 'admin-item-head';

        const author = document.createElement('div');
        author.className = 'admin-item-title';
        author.textContent = `@${comment.author} • ${comment.discussionTitle}`;

        const badge = document.createElement('span');
        badge.className = 'status-badge status-approved';
        badge.textContent = `Discussion #${comment.discussionNumber}`;

        head.append(author, badge);

        const dateEl = document.createElement('div');
        dateEl.className = 'admin-item-meta';
        dateEl.textContent = comment.date;

        const textEl = document.createElement('p');
        textEl.className = 'comment-text';
        textEl.style.color = 'var(--text-main)';
        textEl.style.fontSize = '0.88rem';
        textEl.style.marginBottom = '4px';
        textEl.textContent = comment.text;

        const btns = document.createElement('div');
        btns.className = 'admin-item-btns';

        const openLink = document.createElement('a');
        openLink.href = comment.url;
        openLink.target = '_blank';
        openLink.rel = 'noopener noreferrer';
        openLink.className = 'slot-btn btn-xs';
        openLink.style.textDecoration = 'none';
        openLink.textContent = 'Открыть на GitHub ↗';

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'slot-btn btn-xs btn-danger';
        delBtn.textContent = 'Удалить из GitHub';
        delBtn.addEventListener('click', async () => {
          try {
            await window.VoxezioGitHub.deleteDiscussionComment(comment.id);
            renderCommentsModeration();
            showToast('Комментарий удалён из Discussions');
          } catch (err) {
            showToast(err.message);
          }
        });

        btns.append(openLink, delBtn);
        card.append(head, dateEl, textEl, btns);
        commentsListEl.appendChild(card);
      });
    } catch (err) {
      commentsListEl.innerHTML = '';
      const errBox = document.createElement('div');
      errBox.className = 'releases-empty';
      errBox.textContent = `Ошибка загрузки Discussions: ${err.message}`;
      commentsListEl.appendChild(errBox);
    }
  };

  /* =========================================================
   * 6. Voxel Stars Background & Init
   * ========================================================= */
  const canvas = document.getElementById('mc-bg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  if (canvas && ctx) {
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    const colors = ['#55ff55', '#55ffff', '#ffaa00', '#c084fc', '#4caf50'];
    const particles = Array.from({ length: window.innerWidth <= 680 ? 30 : 50 }, (_, i) => ({
      x: (Math.random() - 0.5) * 1800,
      y: (Math.random() - 0.5) * 1800,
      z: Math.random() * 1300 + 120,
      size: Math.random() * 12 + 5,
      color: colors[i % colors.length],
      speed: Math.random() * 0.45 + 0.15
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      particles.forEach((p) => {
        p.z -= p.speed;
        if (p.z <= 20) p.z = 1400;
        const scale = 300 / p.z;
        const sx = cx + p.x * scale;
        const sy = cy + p.y * scale;
        const sz = p.size * scale;
        if (sx < -30 || sx > canvas.width + 30 || sy < -30 || sy > canvas.height + 30) return;
        ctx.globalAlpha = Math.min(0.55, scale * 0.4);
        ctx.fillStyle = p.color;
        ctx.fillRect(Math.round(sx), Math.round(sy), Math.max(2, Math.round(sz)), Math.max(2, Math.round(sz)));
      });
      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  }

  restoreFormDraft();
  updateEditorPreviewAndStats();
  loadPosts();

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
