document.addEventListener('DOMContentLoaded', () => {
  const DEFAULT_STORY_URL = 'story.ink';
  const AUTOSAVE_KEY = 'voxezio_ink_autosave';
  const SAVES_KEY = 'voxezio_ink_saves';

  let story = null;
  let currentStoryUrl = DEFAULT_STORY_URL;
  let toastTimer = null;
  let isTransitioning = false;

  const scenePanel = document.getElementById('scene-panel');
  const sceneTextContainer = document.getElementById('scene-text-container');
  const sceneTextEl = document.getElementById('scene-text');
  const buttonsEl = document.getElementById('buttons');
  const sceneIdEl = document.getElementById('scene-id');
  const toastEl = document.getElementById('mc-toast');

  const statHpEl = document.getElementById('stat-hp');
  const statEmEl = document.getElementById('stat-emeralds');
  const statRepEl = document.getElementById('stat-rep');
  const statLocEl = document.getElementById('stat-loc');
  const inventoryEl = document.getElementById('hud-inventory');

  const showToast = (msg) => {
    if (!toastEl) return;
    toastEl.textContent = `★ ${msg}`;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
  };

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  /* =========================================================
   * 1. HUD & Tags Sync (inkjs variablesState & currentTags)
   * ========================================================= */
  const updateHud = () => {
    if (!story) return;
    const vars = story.variablesState;

    if (statHpEl) statHpEl.textContent = vars['hp'] ?? 10;
    if (statEmEl) statEmEl.textContent = vars['emeralds'] ?? 0;
    if (statRepEl) statRepEl.textContent = vars['reputation'] ?? 0;
    if (statLocEl) statLocEl.textContent = vars['location'] || 'Неизвестно';

    if (inventoryEl) {
      const items = [];
      if (vars['has_torch']) items.push('🔥 Факел');
      if (vars['has_pickaxe']) items.push('⛏ Железная кирка');
      if (vars['has_key']) items.push('🗝 Ржавый ключ');
      if (vars['has_eye']) items.push('🟢 Око Эндера');

      inventoryEl.innerHTML = items.length
        ? items.map((item) => `<span class="inv-item">${item}</span>`).join('')
        : '<span class="inv-empty">Рюкзак пуст</span>';
    }
  };

  const applyTags = (tags) => {
    if (!tags || !tags.length) return;
    tags.forEach((rawTag) => {
      const tag = rawTag.trim();
      if (tag.startsWith('mood:') && scenePanel) {
        const mood = tag.slice(5).trim();
        scenePanel.classList.remove('mood-forest', 'mood-village', 'mood-cave', 'mood-nether', 'mood-end');
        scenePanel.classList.add(`mood-${mood}`);
      } else if (tag.startsWith('toast:')) {
        showToast(tag.slice(6).trim());
      }
    });
  };

  /* =========================================================
   * 2. Render Current inkjs Beat & Choices
   * ========================================================= */
  const renderStep = async (instant = false) => {
    if (!story || isTransitioning) return;
    isTransitioning = true;

    if (!instant) {
      sceneTextEl.classList.remove('visible');
      buttonsEl.classList.remove('visible');
      await wait(220);
    }

    const paragraphs = [];
    const collectedTags = [];

    while (story.canContinue) {
      const line = story.Continue().trim();
      if (line) paragraphs.push(line);
      if (story.currentTags && story.currentTags.length) {
        collectedTags.push(...story.currentTags);
      }
    }

    applyTags(collectedTags);
    updateHud();

    sceneTextEl.textContent = paragraphs.join('\n\n') || 'История завершена.';
    buttonsEl.innerHTML = '';
    if (sceneTextContainer) sceneTextContainer.scrollTop = 0;
    buttonsEl.scrollTop = 0;

    story.currentChoices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mc-btn choice-btn';
      btn.style.transitionDelay = `${idx * 60}ms`;
      btn.textContent = `▸ ${choice.text}`;
      btn.addEventListener('click', () => {
        if (isTransitioning) return;
        story.ChooseChoiceIndex(choice.index);
        renderStep(false);
      });
      buttonsEl.appendChild(btn);
    });

    if (sceneIdEl) {
      const loc = story.variablesState['location'] || 'Квест';
      sceneIdEl.textContent = `Хроники Изумрудного Края • ${loc} • движок inkjs`;
    }

    try {
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify({
        url: currentStoryUrl,
        state: story.state.toJson()
      }));
    } catch (_) {
      // Ignore storage quota errors
    }

    void sceneTextEl.offsetWidth;
    sceneTextEl.classList.add('visible');
    buttonsEl.classList.add('visible');
    isTransitioning = false;
  };

  /* =========================================================
   * 3. Load & Compile Ink (.ink or compiled .json)
   * ========================================================= */
  const loadStory = async (url = DEFAULT_STORY_URL, restoreAutosave = true) => {
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rawText = await res.text();

      if (url.endsWith('.json') || rawText.trim().startsWith('{')) {
        story = new inkjs.Story(rawText);
      } else {
        const compiler = new inkjs.Compiler(rawText);
        story = compiler.Compile();
      }

      currentStoryUrl = url;

      if (restoreAutosave) {
        const savedRaw = localStorage.getItem(AUTOSAVE_KEY);
        if (savedRaw) {
          try {
            const parsed = JSON.parse(savedRaw);
            if (parsed.url === url && parsed.state) {
              story.state.LoadJson(parsed.state);
            }
          } catch (_) {
            // Ignore corrupted autosave
          }
        }
      }

      await renderStep(true);
    } catch (err) {
      console.error(err);
      sceneTextEl.textContent = `Ошибка загрузки истории (${url}): ${err.message}`;
      sceneTextEl.classList.add('visible');
    }
  };

  /* =========================================================
   * 4. Save / Load / Export / Restart Controls
   * ========================================================= */
  const saveModal = document.getElementById('save-modal');
  const settingsModal = document.getElementById('settings-modal');
  const saveListEl = document.getElementById('save-list');

  const updateSaveList = () => {
    const saves = JSON.parse(localStorage.getItem(SAVES_KEY) || '[]');
    saveListEl.innerHTML = '';

    if (!saves.length) {
      const li = document.createElement('li');
      li.textContent = 'Нет сохранённых игр';
      li.style.cursor = 'default';
      saveListEl.appendChild(li);
      return;
    }

    saves.forEach((s) => {
      const li = document.createElement('li');
      li.textContent = `${s.location || 'Сцена'} • HP ${s.hp} • ${s.date}`;
      li.addEventListener('click', async () => {
        if (!story) return;
        story.state.LoadJson(s.state);
        saveModal.classList.add('hidden');
        await renderStep(false);
        showToast('Сохранение загружено');
      });
      saveListEl.appendChild(li);
    });
  };

  document.getElementById('save-btn')?.addEventListener('click', () => {
    if (!story) return;
    const saves = JSON.parse(localStorage.getItem(SAVES_KEY) || '[]');
    saves.unshift({
      date: new Date().toLocaleString('ru-RU'),
      location: story.variablesState['location'] || 'Путь',
      hp: story.variablesState['hp'] ?? 10,
      state: story.state.toJson()
    });
    localStorage.setItem(SAVES_KEY, JSON.stringify(saves.slice(0, 20)));
    showToast('Игра сохранена!');
  });

  document.getElementById('load-btn')?.addEventListener('click', () => {
    updateSaveList();
    saveModal?.classList.remove('hidden');
  });

  document.getElementById('close-save-modal')?.addEventListener('click', () => {
    saveModal?.classList.add('hidden');
  });

  document.getElementById('newgame-btn')?.addEventListener('click', () => {
    localStorage.removeItem(AUTOSAVE_KEY);
    loadStory(currentStoryUrl, false);
    showToast('Начата новая игра');
  });

  document.getElementById('settings-btn')?.addEventListener('click', () => {
    settingsModal?.classList.remove('hidden');
  });

  document.getElementById('close-settings-modal')?.addEventListener('click', () => {
    settingsModal?.classList.add('hidden');
  });

  [saveModal, settingsModal].forEach((modal) => {
    modal?.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.add('hidden');
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      saveModal?.classList.add('hidden');
      settingsModal?.classList.add('hidden');
    }
  });

  document.getElementById('load-json-btn')?.addEventListener('click', () => {
    const urlInput = document.getElementById('game-url')?.value.trim();
    if (!urlInput) return;
    settingsModal?.classList.add('hidden');
    loadStory(urlInput, false);
  });

  document.getElementById('export-saves-btn')?.addEventListener('click', () => {
    const data = localStorage.getItem(SAVES_KEY) || '[]';
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'voxezio_quest_saves.json';
    a.click();
    URL.revokeObjectURL(a.href);
  });

  document.getElementById('clear-saves-btn')?.addEventListener('click', () => {
    localStorage.removeItem(SAVES_KEY);
    localStorage.removeItem(AUTOSAVE_KEY);
    updateSaveList();
    showToast('Сохранения очищены');
  });

  /* =========================================================
   * 5. Matching Minecraft 3D Voxel Background & Cursor
   * ========================================================= */
  let mouseX = 0.5;
  let mouseY = 0.5;
  let smoothMouseX = 0.5;
  let smoothMouseY = 0.5;
  const hasFineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cursorGlow = document.getElementById('cursor-glow');

  if (hasFineHover) {
    window.addEventListener('mousemove', (e) => {
      mouseX = e.clientX / window.innerWidth;
      mouseY = e.clientY / window.innerHeight;
      document.documentElement.style.setProperty('--mx', mouseX.toFixed(4));
      document.documentElement.style.setProperty('--my', mouseY.toFixed(4));
      if (cursorGlow) {
        cursorGlow.classList.add('active');
        cursorGlow.style.left = `${e.clientX}px`;
        cursorGlow.style.top = `${e.clientY}px`;
      }
    });

    document.addEventListener('mouseleave', () => {
      if (cursorGlow) cursorGlow.classList.remove('active');
    });
  }

  const canvas = document.getElementById('mc-bg-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const particles = [];
  const colors = ['#55ff55', '#55ffff', '#ffaa00', '#c084fc', '#4caf50'];

  if (canvas && ctx) {
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < 45; i++) {
      particles.push({
        x: (Math.random() - 0.5) * 1800,
        y: (Math.random() - 0.5) * 1800,
        z: Math.random() * 1300 + 120,
        size: Math.random() * 12 + 5,
        color: colors[i % colors.length],
        speed: Math.random() * 0.45 + 0.15
      });
    }

    const drawBg = () => {
      smoothMouseX += (mouseX - smoothMouseX) * 0.08;
      smoothMouseY += (mouseY - smoothMouseY) * 0.08;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const cx = canvas.width / 2 + (smoothMouseX - 0.5) * -100;
      const cy = canvas.height / 2 + (smoothMouseY - 0.5) * -100;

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
      requestAnimationFrame(drawBg);
    };
    requestAnimationFrame(drawBg);
  }

  loadStory(DEFAULT_STORY_URL, true);
});
