document.addEventListener('DOMContentLoaded', () => {
  // Mobile menu toggle
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Spotlight effect on cards
  document.querySelectorAll('.card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', `${x}px`);
      card.style.setProperty('--mouse-y', `${y}px`);
    });
  });

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }

  // Interactive Pixel XP Easter Egg
  const xpCard = document.getElementById('xp-card');
  const xpFill = document.getElementById('xp-fill');
  const xpLevelEl = document.getElementById('xp-level');
  const xpCounterEl = document.getElementById('xp-counter');
  const toast = document.getElementById('toast');

  let xp = 35;
  let level = 1;
  let toastTimer = null;

  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2200);
  };

  if (xpCard && xpFill && xpLevelEl && xpCounterEl) {
    const grantXp = () => {
      xp += 20;
      if (xp >= 100) {
        xp -= 100;
        level += 1;
        showToast(`LEVEL UP! Уровень ${level}`);
      } else {
        showToast('+20 XP за исследование!');
      }
      xpFill.style.width = `${xp}%`;
      xpLevelEl.textContent = `LVL ${level}`;
      xpCounterEl.textContent = `${xp} / 100 XP`;
    };

    xpCard.addEventListener('click', grantXp);
    xpCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        grantXp();
      }
    });
  }

  // Footer year
  const yearEl = document.getElementById('year');
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }
});
