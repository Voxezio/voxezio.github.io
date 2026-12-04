document.addEventListener('DOMContentLoaded', () => {
  const POSTS_PER_PAGE = 2;
  const POSTS_OVERRIDE_KEY = 'voxezio_blog_posts_override_v1';

  const postsContainer = document.getElementById('blog-posts');
  const paginationEl = document.getElementById('blog-pagination');
  const blogSubtitleEl = document.getElementById('blog-subtitle');

  let allPosts = [];

  /* =========================================================
   * 1. Mobile Navbar Menu & Player Head Avatar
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
   * 2. URL State & Rendering (List Pages + Single Post View)
   * ========================================================= */
  const getQueryState = () => {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get('post');
    const pageNum = Math.max(1, parseInt(params.get('page') || '1', 10) || 1);
    return { postId, pageNum };
  };

  const navigateTo = (paramsObj) => {
    const params = new URLSearchParams();
    if (paramsObj.post) params.set('post', paramsObj.post);
    else if (paramsObj.page && paramsObj.page > 1) params.set('page', String(paramsObj.page));
    const qs = params.toString();
    const newUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    history.pushState(null, '', newUrl);
    renderBlog();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const buildPostMeta = (post) => {
    const meta = document.createElement('div');
    meta.className = 'blog-post-meta';

    const dateBadge = document.createElement('span');
    dateBadge.className = 'blog-post-date';
    dateBadge.textContent = post.date;
    meta.appendChild(dateBadge);

    (post.tags || []).forEach((tag) => {
      const tagEl = document.createElement('span');
      tagEl.className = 'mc-tag';
      tagEl.textContent = tag;
      meta.appendChild(tagEl);
    });

    return meta;
  };

  const renderCommentsBlock = (post) => {
    const section = document.createElement('section');
    section.className = 'mc-panel blog-comments-panel';
    section.setAttribute('aria-label', 'Комментарии через GitHub Discussions');

    const title = document.createElement('h3');
    title.textContent = 'Комментарии (GitHub Discussions)';

    const hint = document.createElement('p');
    hint.className = 'blog-post-body';
    hint.style.marginBottom = '6px';
    hint.textContent = 'Все комментарии хранятся в GitHub Discussions репозитория Voxezio/voxezio.github.io. Авторизуйтесь через GitHub ниже, чтобы оставить комментарий.';

    const giscusWrap = document.createElement('div');
    giscusWrap.className = 'giscus';

    const script = document.createElement('script');
    script.src = 'https://giscus.app/client.js';
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.setAttribute('data-repo', 'Voxezio/voxezio.github.io');
    script.setAttribute('data-repo-id', 'R_kgDOKqryIw');
    script.setAttribute('data-category', 'General');
    script.setAttribute('data-category-id', 'DIC_kwDOKqryI84DMnth');
    script.setAttribute('data-mapping', 'specific');
    script.setAttribute('data-term', `blog:${post.id}`);
    script.setAttribute('data-strict', '0');
    script.setAttribute('data-reactions-enabled', '1');
    script.setAttribute('data-emit-metadata', '0');
    script.setAttribute('data-input-position', 'top');
    script.setAttribute('data-theme', 'https://voxezio.github.io/blog/giscus-mc.css');
    script.setAttribute('data-lang', 'ru');

    section.append(title, hint, giscusWrap, script);
    return section;
  };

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

  const renderMarkdownBody = (container, contentInput) => {
    const raw = Array.isArray(contentInput) ? contentInput.join('\n\n') : String(contentInput || '');
    const lines = raw.split('\n');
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

  const renderSinglePost = (post) => {
    if (!postsContainer || !paginationEl) return;
    postsContainer.innerHTML = '';
    paginationEl.innerHTML = '';

    if (blogSubtitleEl) {
      blogSubtitleEl.textContent = `Запись от ${post.date}`;
    }

    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'slot-btn blog-back-btn';
    backBtn.textContent = '← Ко всем страницам блога';
    backBtn.addEventListener('click', () => navigateTo({ page: 1 }));
    postsContainer.appendChild(backBtn);

    const article = document.createElement('article');
    article.className = 'mc-panel blog-post-card';

    const h2 = document.createElement('h2');
    h2.textContent = post.title;

    const body = document.createElement('div');
    body.className = 'blog-post-body';
    renderMarkdownBody(body, post.content || [post.summary]);

    article.append(buildPostMeta(post), h2, body);
    postsContainer.appendChild(article);
    postsContainer.appendChild(renderCommentsBlock(post));
  };

  const renderBlog = () => {
    if (!postsContainer || !paginationEl) return;
    const { postId, pageNum } = getQueryState();

    if (postId) {
      const found = allPosts.find((p) => p.id === postId);
      if (found) {
        renderSinglePost(found);
        return;
      }
    }

    const totalPages = Math.max(1, Math.ceil(allPosts.length / POSTS_PER_PAGE));
    const currentPage = Math.min(pageNum, totalPages);
    const startIdx = (currentPage - 1) * POSTS_PER_PAGE;
    const pagePosts = allPosts.slice(startIdx, startIdx + POSTS_PER_PAGE);

    if (blogSubtitleEl) {
      blogSubtitleEl.textContent = `Страница ${currentPage} из ${totalPages} • Записей: ${allPosts.length}`;
    }

    postsContainer.innerHTML = '';
    if (!pagePosts.length) {
      const empty = document.createElement('div');
      empty.className = 'releases-empty';
      empty.textContent = 'Записей пока нет.';
      postsContainer.appendChild(empty);
      paginationEl.innerHTML = '';
      return;
    }

    pagePosts.forEach((post) => {
      const card = document.createElement('article');
      card.className = 'mc-panel blog-post-card';

      const h2 = document.createElement('h2');
      const titleLink = document.createElement('a');
      titleLink.href = `?post=${encodeURIComponent(post.id)}`;
      titleLink.className = 'blog-title-link';
      titleLink.textContent = post.title;
      titleLink.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo({ post: post.id });
      });
      h2.appendChild(titleLink);

      const body = document.createElement('div');
      body.className = 'blog-post-body';
      const p = document.createElement('p');
      p.textContent = post.summary;
      body.appendChild(p);

      const footerRow = document.createElement('div');
      footerRow.className = 'blog-card-footer';

      const readLink = document.createElement('a');
      readLink.href = `?post=${encodeURIComponent(post.id)}`;
      readLink.className = 'mc-link';
      readLink.textContent = 'Читать и комментировать →';
      readLink.addEventListener('click', (e) => {
        e.preventDefault();
        navigateTo({ post: post.id });
      });

      const countBadge = document.createElement('span');
      countBadge.className = 'mc-tag';
      countBadge.textContent = 'Discussions';

      footerRow.append(readLink, countBadge);
      card.append(buildPostMeta(post), h2, body, footerRow);
      postsContainer.appendChild(card);
    });

    // Render Pagination Controls
    paginationEl.innerHTML = '';
    if (totalPages > 1) {
      const prevBtn = document.createElement('button');
      prevBtn.type = 'button';
      prevBtn.className = 'slot-btn page-btn';
      prevBtn.textContent = '← Назад';
      prevBtn.disabled = currentPage <= 1;
      prevBtn.addEventListener('click', () => navigateTo({ page: currentPage - 1 }));
      paginationEl.appendChild(prevBtn);

      for (let i = 1; i <= totalPages; i++) {
        const numBtn = document.createElement('button');
        numBtn.type = 'button';
        numBtn.className = `slot-btn page-btn${i === currentPage ? ' active' : ''}`;
        numBtn.textContent = String(i);
        numBtn.addEventListener('click', () => navigateTo({ page: i }));
        paginationEl.appendChild(numBtn);
      }

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'slot-btn page-btn';
      nextBtn.textContent = 'Вперёд →';
      nextBtn.disabled = currentPage >= totalPages;
      nextBtn.addEventListener('click', () => navigateTo({ page: currentPage + 1 }));
      paginationEl.appendChild(nextBtn);
    }
  };

  window.addEventListener('popstate', renderBlog);

  const initPosts = async () => {
    let loaded = [];
    try {
      const res = await fetch('posts.json', { cache: 'no-cache' });
      const posts = res.ok ? await res.json() : [];
      if (Array.isArray(posts)) loaded = posts;
    } catch (_) {}

    if (!loaded.length) {
      try {
        const overrideRaw = localStorage.getItem(POSTS_OVERRIDE_KEY);
        if (overrideRaw) {
          const parsed = JSON.parse(overrideRaw);
          if (Array.isArray(parsed)) loaded = parsed;
        }
      } catch (_) {}
    }

    allPosts = loaded.filter((p) => p.status !== 'draft');
    renderBlog();
  };

  initPosts();

  /* =========================================================
   * 4. Voxel Stars Background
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

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});
