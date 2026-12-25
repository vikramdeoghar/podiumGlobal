// ===== PodiumGlobal Public Speaking Club — shared script =====
// Wrapped so its names never clash with other scripts on the page.
(() => {
const CLUB_EMAIL = 'vikramdeoghar@gmail.com';

// Light / dark theme switch (light is the default; choice is remembered)
const root = document.documentElement;
const setTheme = (theme) => {
  if (theme === 'dark') root.setAttribute('data-theme', 'dark');
  else root.removeAttribute('data-theme');
  const btn = document.querySelector('.theme-toggle');
  if (btn) {
    btn.innerHTML = theme === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    btn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
};
const navBar = document.querySelector('.nav-bar');
if (navBar) {
  const themeBtn = document.createElement('button');
  themeBtn.className = 'theme-toggle';
  themeBtn.type = 'button';
  navBar.appendChild(themeBtn);
  themeBtn.addEventListener('click', () => {
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('pg-theme', next); } catch (e) { /* storage unavailable */ }
  });
}
let savedTheme = 'light';
try { savedTheme = localStorage.getItem('pg-theme') || 'light'; } catch (e) { /* storage unavailable */ }
setTheme(savedTheme);

// Mobile menu toggle
const menuToggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');
menuToggle?.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(open));
});

// Highlight the current page in the top menu
// (works for "about.html" and for hosts that use clean URLs like "/about")
const pageName = (p) => (p.split('/').pop() || 'index').replace(/\.html?$/, '') || 'index';
const current = pageName(location.pathname);
document.querySelectorAll('.main-nav a').forEach((link) => {
  if (pageName(link.getAttribute('href')) === current) link.classList.add('active');
});

// Footer year
document.querySelectorAll('.year').forEach((el) => (el.textContent = new Date().getFullYear()));

// Reveal sections on scroll (content stays visible if this can't run)
const revealEls = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.05, rootMargin: '0px 0px -40px 0px' });
  revealEls.forEach((el) => observer.observe(el));
  root.classList.add('js-reveal');
}

// ===== Home hero slider =====
const slider = document.querySelector('.hero-slider');
if (slider) {
  const slides = [...slider.querySelectorAll('.slide')];
  const dotsBox = slider.querySelector('.slider-dots');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = 0;
  let timer;

  const dots = slides.map((_, i) => {
    const dot = document.createElement('button');
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-label', `Go to slide ${i + 1}`);
    dot.addEventListener('click', () => { goTo(i); restart(); });
    dotsBox.appendChild(dot);
    return dot;
  });

  function goTo(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach((s, n) => {
      s.classList.toggle('active', n === current);
      s.setAttribute('aria-hidden', String(n !== current));
    });
    dots.forEach((d, n) => d.setAttribute('aria-selected', String(n === current)));
  }
  function restart() {
    clearInterval(timer);
    if (!reduceMotion) timer = setInterval(() => goTo(current + 1), 6000);
  }

  slider.querySelector('.prev').addEventListener('click', () => { goTo(current - 1); restart(); });
  slider.querySelector('.next').addEventListener('click', () => { goTo(current + 1); restart(); });

  // Pause while the mouse is over the slider
  slider.addEventListener('mouseenter', () => clearInterval(timer));
  slider.addEventListener('mouseleave', restart);

  // Swipe on phones
  let startX = null;
  slider.addEventListener('touchstart', (e) => { startX = e.touches[0].clientX; }, { passive: true });
  slider.addEventListener('touchend', (e) => {
    if (startX === null) return;
    const dx = e.changedTouches[0].clientX - startX;
    if (Math.abs(dx) > 50) { goTo(current + (dx < 0 ? 1 : -1)); restart(); }
    startX = null;
  });

  goTo(0);
  restart();
}

// Spotlight glow that follows the mouse on cards
document.querySelectorAll('.card').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', `${e.clientX - r.left}px`);
    card.style.setProperty('--my', `${e.clientY - r.top}px`);
  });
});

// Forms open the visitor's email app with the details filled in
function mailtoForm(formId, subjectFn) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const body = [...data.entries()].map(([k, v]) => `${k}: ${v}`).join('\n');
    location.href = `mailto:${CLUB_EMAIL}?subject=${encodeURIComponent(subjectFn(data))}&body=${encodeURIComponent(body)}`;
    const msg = form.querySelector('.form-msg');
    if (msg) msg.textContent = 'Thank you! Your email app is opening with your message.';
    form.reset();
  });
}
mailtoForm('contact-form', (d) => `Club enquiry from ${d.get('Name')}`);
mailtoForm('recommend-form', (d) => `New recommendation from ${d.get('Name')}`);

// ===== Photo gallery: filters + lightbox =====
const items = [...document.querySelectorAll('.gallery-item')];
document.querySelectorAll('.filter-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    const f = btn.dataset.filter;
    items.forEach((item) => item.classList.toggle('hidden', f !== 'all' && item.dataset.category !== f));
  });
});

const lightbox = document.querySelector('.lightbox');
if (lightbox && items.length) {
  const lbMedia = lightbox.querySelector('.lb-media');
  const lbCap = lightbox.querySelector('.lightbox-caption');
  let index = 0;
  const visible = () => items.filter((i) => !i.classList.contains('hidden'));
  const show = (i) => {
    const list = visible();
    index = (i + list.length) % list.length;
    const item = list[index];
    const thumb = item.querySelector('img, video');
    const img = { src: thumb.tagName === 'IMG' ? thumb.src : '', alt: thumb.alt || thumb.getAttribute('aria-label') || '' };
    const video = item.dataset.video;
    lbMedia.innerHTML = '';
    if (video && /youtube\.com|youtu\.be|vimeo\.com/.test(video)) {
      const frame = document.createElement('iframe');
      frame.src = video + (video.includes('?') ? '&' : '?') + 'autoplay=1';
      frame.allow = 'autoplay; fullscreen; picture-in-picture';
      frame.allowFullscreen = true;
      frame.title = img.alt;
      lbMedia.appendChild(frame);
    } else if (video) {
      const v = document.createElement('video');
      v.src = video;
      v.controls = true;
      v.autoplay = true;
      v.playsInline = true;
      if (img.src) v.poster = img.src;
      lbMedia.appendChild(v);
    } else {
      const big = document.createElement('img');
      big.src = img.src;
      big.alt = img.alt;
      lbMedia.appendChild(big);
    }
    lbCap.textContent = item.querySelector('figcaption').firstChild.textContent.trim();
  };
  // Silent preview when hovering over a video tile
  items.forEach((item) => {
    const preview = item.querySelector('video');
    if (!preview) return;
    item.addEventListener('mouseenter', () => preview.play().catch(() => {}));
    item.addEventListener('mouseleave', () => preview.pause());
  });
  items.forEach((item) => item.addEventListener('click', () => {
    item.querySelector('video')?.pause();
    show(visible().indexOf(item));
    lightbox.classList.add('open');
  }));
  const close = () => {
    lightbox.classList.remove('open');
    lbMedia.innerHTML = ''; // stops any playing video
  };
  lightbox.querySelector('.lb-close').addEventListener('click', close);
  lightbox.querySelector('.lb-prev').addEventListener('click', () => show(index - 1));
  lightbox.querySelector('.lb-next').addEventListener('click', () => show(index + 1));
  lightbox.addEventListener('click', (e) => { if (e.target === lightbox) close(); });
  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(index - 1);
    if (e.key === 'ArrowRight') show(index + 1);
  });
}
})();
