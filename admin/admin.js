document.addEventListener('DOMContentLoaded', () => {
  const POSTS_OVERRIDE_KEY = 'voxezio_blog_posts_override_v1';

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
   * 2. Tabs Switching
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
   * 3. Posts Management (Create, Edit, Delete, Export)
   * ========================================================= */
  let posts = [];
  let idTouched = false;

  const postForm = document.getElementById('post-form');
  const postFormTitle = document.getElementById('post-form-title');
  const origIdInput = document.getElementById('post-edit-original-id');
  const titleInput = document.getElementById('post-title');
  const idInput = document.getElementById('post-id');
  const dateInput = document.getElementById('post-date');
  const tagsInput = document.getElementById('post-tags');
  const summaryInput = document.getElementById('post-summary');
  const contentInput = document.getElementById('post-content');
  const cancelBtn = document.getElementById('post-cancel-btn');
  const postsListEl = document.getElementById('admin-posts-list');
  const postsCountEl = document.getElementById('posts-count');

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

  titleInput?.addEventListener('input', () => {
    if (!idTouched && !origIdInput.value && idInput) {
      idInput.value = slugify(titleInput.value);
    }
  });

  idInput?.addEventListener('input', () => {
    idTouched = true;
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
    if (tagsInput) tagsInput.value = '';
    if (summaryInput) summaryInput.value = '';
    if (contentInput) contentInput.value = '';
    if (postFormTitle) postFormTitle.textContent = 'Создать пост';
    cancelBtn?.classList.add('admin-hidden');
    idTouched = false;
  };

  cancelBtn?.addEventListener('click', resetPostForm);

  const renderAdminPosts = () => {
    if (!postsListEl) return;
    if (postsCountEl) postsCountEl.textContent = String(posts.length);
    postsListEl.innerHTML = '';

    if (!posts.length) {
      const empty = document.createElement('div');
      empty.className = 'releases-empty';
      empty.textContent = 'Постов пока нет.';
      postsListEl.appendChild(empty);
      return;
    }

    posts.forEach((post) => {
      const card = document.createElement('div');
      card.className = 'admin-item-card';

      const head = document.createElement('div');
      head.className = 'admin-item-head';

      const title = document.createElement('div');
      title.className = 'admin-item-title';
      title.textContent = post.title;

      const meta = document.createElement('div');
      meta.className = 'admin-item-meta';
      meta.textContent = `${post.date} • #${post.id}`;

      head.append(title, meta);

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
        if (tagsInput) tagsInput.value = (post.tags || []).join(', ');
        if (summaryInput) summaryInput.value = post.summary;
        if (contentInput) contentInput.value = (post.content || []).join('\n\n');
        if (postFormTitle) postFormTitle.textContent = `Редактирование: ${post.id}`;
        cancelBtn?.classList.remove('admin-hidden');
        idTouched = true;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });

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

      btns.append(editBtn, delBtn);
      card.append(head, summary, btns);
      postsListEl.appendChild(card);
    });
  };

  postForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const origId = origIdInput?.value.trim();
    const newId = idInput?.value.trim() || slugify(titleInput?.value || '');
    const title = titleInput?.value.trim();
    const date = dateInput?.value.trim() || todayFormatted();
    const tags = (tagsInput?.value || '')
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const summary = summaryInput?.value.trim();
    const content = (contentInput?.value || '')
      .split(/\n\s*\n/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (!title || !summary || !content.length) return;

    const newPost = { id: newId, date, tags, title, summary, content };

    if (origId) {
      const idx = posts.findIndex((p) => p.id === origId);
      if (idx !== -1) posts[idx] = newPost;
      else posts.unshift(newPost);
      showToast('Пост обновлён');
    } else {
      posts = posts.filter((p) => p.id !== newId);
      posts.unshift(newPost);
      showToast('Пост создан');
    }

    savePostsOverride();
    renderAdminPosts();
    resetPostForm();
  });

  document.getElementById('publish-gh-btn')?.addEventListener('click', async () => {
    if (!window.VoxezioGitHub?.getToken()) {
      showToast('Сначала войдите через GitHub');
      return;
    }
    try {
      await window.VoxezioGitHub.publishPostsJson(posts);
      showToast('posts.json опубликован в GitHub!');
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
    showToast('Восстановлены посты из posts.json');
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
   * 4. Comment Moderation (GitHub Discussions via GraphQL)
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
   * 5. Voxel Stars Background & Init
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

  loadPosts();
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
