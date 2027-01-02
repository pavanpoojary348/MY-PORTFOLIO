// ===== PARTICLE BACKGROUND (BATTERY, 30FPS CAP & BATCHED CANVAS OPTIMIZED) =====
(function() {
  const canvas = document.getElementById('particles-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let W, H;
  const particles = [];
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let isRunning = !reducedMotion;
  let animFrameId = null;
  let lastFrameTime = 0;
  const FRAME_INTERVAL = 1000 / 30; // 30fps ambient background cap to keep UI & scroll 60-120fps smooth

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize, { passive: true });

  const COLORS = ['#38bdf8', '#3b82f6', '#6366f1'];
  const isMobile = window.innerWidth <= 768;
  const PARTICLE_COUNT = isMobile ? 14 : Math.min(24, Math.max(16, Math.floor(window.innerWidth / 55)));
  const buckets = [[], [], []];

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const colorIdx = i % COLORS.length;
    const p = {
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.3 + 0.5,
      dx: (Math.random() - 0.5) * 0.35,
      dy: (Math.random() - 0.5) * 0.35
    };
    particles.push(p);
    buckets[colorIdx].push(p);
  }

  function renderFrame(advance) {
    ctx.clearRect(0, 0, W, H);

    // 1. Batch all particles into just 3 draw calls (1 per color)
    ctx.globalAlpha = 0.45;
    for (let c = 0; c < COLORS.length; c++) {
      const group = buckets[c];
      ctx.beginPath();
      ctx.fillStyle = COLORS[c];
      for (let i = 0; i < group.length; i++) {
        const p = group[i];
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        if (advance) {
          p.x += p.dx;
          p.y += p.dy;
          if (p.x < 0) p.x = W;
          else if (p.x > W) p.x = 0;
          if (p.y < 0) p.y = H;
          else if (p.y > H) p.y = 0;
        }
      }
      ctx.fill();
    }

    // 2. Single batched stroke pass for desktop connecting lines (skip on mobile for touch scroll smoothness)
    if (W > 768) {
      ctx.beginPath();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 0.5;
      ctx.globalAlpha = 0.055;
      for (let i = 0; i < particles.length; i++) {
        const pi = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const pj = particles[j];
          const dx = pi.x - pj.x;
          const dy = pi.y - pj.y;
          if (Math.abs(dx) > 90 || Math.abs(dy) > 90) continue;
          if (dx * dx + dy * dy < 8100) {
            ctx.moveTo(pi.x, pi.y);
            ctx.lineTo(pj.x, pj.y);
          }
        }
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  function draw(now) {
    if (!isRunning) return;
    animFrameId = requestAnimationFrame(draw);
    if (now - lastFrameTime < FRAME_INTERVAL) return;
    lastFrameTime = now;
    renderFrame(true);
  }

  // Battery / CPU Saver: Pause animation when browser tab is inactive
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      animFrameId = null;
    } else if (isRunning && !animFrameId) {
      lastFrameTime = performance.now();
      animFrameId = requestAnimationFrame(draw);
    }
  });

  // Global toggle for Command Palette
  window.__toggleParticles = function() {
    isRunning = !isRunning;
    if (isRunning) {
      lastFrameTime = performance.now();
      animFrameId = requestAnimationFrame(draw);
    } else {
      if (animFrameId) cancelAnimationFrame(animFrameId);
      animFrameId = null;
      ctx.clearRect(0, 0, W, H);
    }
    return isRunning;
  };

  renderFrame(false);
  if (isRunning) {
    animFrameId = requestAnimationFrame(draw);
  }
})();

// ===== NAVBAR SCROLL =====
const navbar = document.querySelector('.navbar');
if (navbar) {
  let navTicking = false;
  window.addEventListener('scroll', () => {
    if (!navTicking) {
      window.requestAnimationFrame(() => {
        navbar.classList.toggle('scrolled', window.scrollY > 20);
        navTicking = false;
      });
      navTicking = true;
    }
  }, { passive: true });
}

// ===== HAMBURGER MENU =====
const hamburger = document.getElementById('hamburger');
const navLinks   = document.querySelector('.nav-links');
if (hamburger && navLinks) {
  const setMenuOpen = (isOpen) => {
    hamburger.classList.toggle('open', isOpen);
    navLinks.classList.toggle('open', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };

  hamburger.addEventListener('click', () => {
    setMenuOpen(!navLinks.classList.contains('open'));
  });
  hamburger.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setMenuOpen(!navLinks.classList.contains('open'));
    }
  });
  navLinks.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => setMenuOpen(false));
  });

  // Close menu when tapping outside or pressing Escape or resizing to desktop
  document.addEventListener('click', (e) => {
    if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !hamburger.contains(e.target)) {
      setMenuOpen(false);
    }
  });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navLinks.classList.contains('open')) {
      setMenuOpen(false);
    }
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 768 && navLinks.classList.contains('open')) {
      setMenuOpen(false);
    }
  }, { passive: true });
}

// ===== SCROLL REVEAL =====
const fadeEls = document.querySelectorAll('.fade-up');
if (fadeEls.length > 0) {
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          observer.unobserve(e.target);
        }
      });
    }, { threshold: 0.05, rootMargin: '0px 0px 40px 0px' });
    fadeEls.forEach(el => observer.observe(el));
  } else {
    fadeEls.forEach(el => el.classList.add('visible'));
  }

  // Safety fallback: ensure no content remains hidden if observer delays or fails
  setTimeout(() => {
    document.querySelectorAll('.fade-up:not(.visible)').forEach(el => el.classList.add('visible'));
  }, 1200);
}

// ===== CLIPBOARD HELPER (WITH ROBUST CROSS-BROWSER FALLBACK) =====
async function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch (_) {
      // Fall through to fallback
    }
  }
  const textArea = document.createElement('textarea');
  textArea.value = text;
  textArea.style.position = 'fixed';
  textArea.style.left = '-999999px';
  textArea.style.top = '-999999px';
  document.body.appendChild(textArea);
  textArea.focus();
  textArea.select();
  let successful = false;
  try {
    successful = document.execCommand('copy');
  } catch (e) {
    console.error('Fallback clipboard copy failed:', e);
  }
  textArea.remove();
  return successful;
}

// ===== TYPED.JS INIT (WITH DEFENSIVE CDN & VANILLA FALLBACK) =====
function initTyped() {
  const typedEl = document.getElementById('typed');
  if (!typedEl) return;
  const strings = ['Web Developer', 'Python Enthusiast', 'ML Explorer', 'UI/UX Lover', 'Open Source Fan'];

  if (typeof Typed !== 'undefined') {
    try {
      new Typed('#typed', {
        strings: strings,
        typeSpeed: 60,
        backSpeed: 35,
        backDelay: 1800,
        loop: true
      });
      return;
    } catch (e) {
      console.warn('Typed.js initialization failed, falling back to vanilla animation:', e);
    }
  }

  // Pure vanilla JavaScript typing animation fallback
  let strIdx = 0, charIdx = 0, isDeleting = false;
  function typeFallback() {
    const current = strings[strIdx];
    if (isDeleting) {
      typedEl.textContent = current.substring(0, charIdx - 1);
      charIdx--;
    } else {
      typedEl.textContent = current.substring(0, charIdx + 1);
      charIdx++;
    }
    let delay = isDeleting ? 40 : 80;
    if (!isDeleting && charIdx === current.length) {
      delay = 1800;
      isDeleting = true;
    } else if (isDeleting && charIdx === 0) {
      isDeleting = false;
      strIdx = (strIdx + 1) % strings.length;
      delay = 400;
    }
    setTimeout(typeFallback, delay);
  }
  typeFallback();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTyped);
} else {
  initTyped();
}

// ===== CONTACT FORM & CHARACTER COUNTER =====
const form         = document.getElementById('contactForm');
const popup        = document.getElementById('popup');
const popupMessage = document.getElementById('popup-message');
const messageInput = document.getElementById('message');
const charCounter  = document.getElementById('msgCharCount');
const charWrap     = document.querySelector('.char-count-wrap');

if (messageInput && charCounter) {
  messageInput.addEventListener('input', () => {
    const len = messageInput.value.length;
    charCounter.textContent = len;
    if (charWrap) {
      charWrap.classList.toggle('limit-near', len >= 480);
    }
  });
}

if (form) {
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    }

    const data = Object.fromEntries(new FormData(form));
    // Silent honeypot trap check for automated bot scrapers
    if (data.website || data.honeypot || data.phone_number) {
      if (popupMessage) popupMessage.textContent = '✅ Message sent! Pavan will get back to you soon.';
      if (popup) popup.classList.add('show');
      setTimeout(() => popup && popup.classList.remove('show'), 4000);
      form.reset();
      if (charCounter) charCounter.textContent = '0';
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
      return;
    }
    try {
      let sent = false;
      if (typeof emailjs !== 'undefined') {
        try {
          if (typeof emailjs.init === 'function') {
            try {
              emailjs.init({ publicKey: '7NWrqSOVj2yLaUgWW' });
            } catch (_) {
              emailjs.init('7NWrqSOVj2yLaUgWW');
            }
          }
          await emailjs.send('service_4jvfl0g', 'template_hbl59ji', {
            name: data.name,
            email: data.email,
            message: data.message,
            time: new Date().toLocaleString()
          });
          sent = true;
        } catch (emailJsErr) {
          console.warn('EmailJS attempt failed, falling back to backend:', emailJsErr);
        }
      }

      let backendMsg = '';
      if (!sent) {
        try {
          const res = await fetch('/contact', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/x-www-form-urlencoded',
              'Accept': 'application/json',
              'X-Requested-With': 'XMLHttpRequest'
            },
            body: new URLSearchParams(data).toString()
          });
          const resData = await res.json().catch(() => null);
          if (res.ok) {
            sent = true;
            backendMsg = (resData && resData.message) ? resData.message : 'Message sent successfully! Pavan will get back to you soon.';
          } else {
            backendMsg = (resData && resData.message) ? resData.message : 'Message not sent. Please try again.';
          }
        } catch (fetchErr) {
          console.warn('Backend fetch error:', fetchErr);
        }
      }

      if (sent) {
        popupMessage.textContent = '✅ ' + (backendMsg || 'Message sent! Pavan will get back to you soon.');
        if (submitBtn) submitBtn.innerHTML = '<i class="fas fa-check"></i> Message Sent!';
        form.reset();
        if (charCounter) charCounter.textContent = '0';
        if (charWrap) charWrap.classList.remove('limit-near');
        setTimeout(() => {
          if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalBtnHtml;
          }
        }, 2500);
      } else {
        popupMessage.textContent = '❌ ' + (backendMsg || 'Message not sent. Please try again.');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnHtml;
        }
      }
      popup.classList.add('show');
      setTimeout(() => popup && popup.classList.remove('show'), 4000);
    } catch (err) {
      popupMessage.textContent = '❌ Something went wrong!';
      popup.classList.add('show');
      setTimeout(() => popup && popup.classList.remove('show'), 4000);
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnHtml;
      }
    }
  });
}

// ===== COPY EMAIL TO CLIPBOARD =====
const copyEmailBtn = document.getElementById('copyEmailBtn');
if (copyEmailBtn) {
  copyEmailBtn.addEventListener('click', async () => {
    const success = await copyToClipboard('poojaryp379@gmail.com');
    if (success) {
      const text = document.getElementById('copyEmailText');
      const icon = copyEmailBtn.querySelector('i');
      copyEmailBtn.classList.add('copied');
      if (text) text.textContent = 'Copied!';
      if (icon) icon.className = 'fas fa-check';
      setTimeout(() => {
        copyEmailBtn.classList.remove('copied');
        if (text) text.textContent = 'Copy';
        if (icon) icon.className = 'far fa-copy';
      }, 2000);
    }
  });
}

// ===== FLOATING SCROLL TO TOP ROCKET BUTTON =====
(function initScrollTop() {
  let btn = document.getElementById('scrollTopBtn');
  if (!btn) {
    btn = document.createElement('button');
    btn.id = 'scrollTopBtn';
    btn.className = 'scroll-top-btn';
    btn.setAttribute('aria-label', 'Scroll to top');
    btn.setAttribute('title', 'Back to top');
    btn.innerHTML = '<i class="fas fa-arrow-up"></i>';
    document.body.appendChild(btn);
  }

  let scrollBtnTicking = false;
  window.addEventListener('scroll', () => {
    if (!scrollBtnTicking) {
      window.requestAnimationFrame(() => {
        if (window.scrollY > 300) {
          btn.classList.add('visible');
        } else {
          btn.classList.remove('visible');
        }
        scrollBtnTicking = false;
      });
      scrollBtnTicking = true;
    }
  }, { passive: true });

  btn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();

// ===== DEVELOPER COMMAND PALETTE (CTRL + K) =====
(function initCommandPalette() {
  if (!document.getElementById('cmdPaletteOverlay')) {
    const overlay = document.createElement('div');
    overlay.id = 'cmdPaletteOverlay';
    overlay.className = 'cmd-palette-overlay';
    overlay.innerHTML = `
      <div class="cmd-palette" role="dialog" aria-modal="true" aria-label="Command Palette">
        <div class="cmd-header">
          <i class="fas fa-terminal"></i>
          <input type="text" id="cmdInput" class="cmd-input" placeholder="Type a command or jump to page... (e.g. projects, resume)" autocomplete="off" />
          <span class="cmd-badge">ESC</span>
        </div>
        <div class="cmd-results" id="cmdResults">
          <a href="/" class="cmd-item" data-keywords="home main hero">
            <div class="cmd-item-left"><i class="fas fa-home"></i> <span>Home</span></div>
            <span class="cmd-item-hint">Go to Home</span>
          </a>
          <a href="/about" class="cmd-item" data-keywords="about who am i education experience bio nmamit">
            <div class="cmd-item-left"><i class="fas fa-user"></i> <span>About Me</span></div>
            <span class="cmd-item-hint">Education &amp; Experience</span>
          </a>
          <a href="/projects" class="cmd-item" data-keywords="projects chainsentinel spam flask web ml code">
            <div class="cmd-item-left"><i class="fas fa-rocket"></i> <span>Projects</span></div>
            <span class="cmd-item-hint">Featured Web &amp; AI Builds</span>
          </a>
          <a href="/skills" class="cmd-item" data-keywords="skills stack python c++ java react flask ml tools">
            <div class="cmd-item-left"><i class="fas fa-code"></i> <span>Skills &amp; Tech Stack</span></div>
            <span class="cmd-item-hint">Languages &amp; Frameworks</span>
          </a>
          <a href="/certificates" class="cmd-item" data-keywords="certificates resume achievements credly ibm coursera">
            <div class="cmd-item-left"><i class="fas fa-award"></i> <span>Certificates &amp; Achievements</span></div>
            <span class="cmd-item-hint">Verified Credentials</span>
          </a>
          <a href="/contact" class="cmd-item" data-keywords="contact hire email connect message">
            <div class="cmd-item-left"><i class="fas fa-envelope"></i> <span>Contact</span></div>
            <span class="cmd-item-hint">Get in Touch</span>
          </a>
          <a href="/static/Pavan_Poojary_Resume.pdf" class="cmd-item" download="Pavan_Poojary_Resume.pdf" data-keywords="resume cv pdf download">
            <div class="cmd-item-left"><i class="fas fa-file-pdf"></i> <span>Download Resume (PDF)</span></div>
            <span class="cmd-item-hint">PDF Download</span>
          </a>
          <a href="https://github.com/pavanpoojary348" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="github code repos source">
            <div class="cmd-item-left"><i class="fab fa-github"></i> <span>GitHub Profile</span></div>
            <span class="cmd-item-hint">External Link &rarr;</span>
          </a>
          <a href="https://www.linkedin.com/in/pavanlpoojary/" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="linkedin network social connect">
            <div class="cmd-item-left"><i class="fab fa-linkedin"></i> <span>LinkedIn Profile</span></div>
            <span class="cmd-item-hint">External Link &rarr;</span>
          </a>
          <a href="https://leetcode.com/u/pavanlpoojary/" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="leetcode dsa algorithms problems coding">
            <div class="cmd-item-left"><svg class="leetcode-icon-svg" viewBox="0 0 24 24" width="16" height="16"><path d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 5.83 5.83 0 0 0 .349 1.017 5.938 5.938 0 0 0 1.271 1.818l4.277 4.193.039.038c2.248 2.165 5.852 2.133 8.063-.074l2.396-2.392c.54-.54.54-1.414.003-1.955a1.378 1.378 0 0 0-1.951-.003l-2.396 2.392a3.021 3.021 0 0 1-4.205.038l-.02-.019-4.276-4.193c-.652-.64-.972-1.469-.948-2.263a2.68 2.68 0 0 1 .066-.523 2.545 2.545 0 0 1 .619-1.164L9.13 8.114c1.058-1.134 3.204-1.27 4.43-.278l3.501 2.831c.593.48 1.461.387 1.94-.207a1.384 1.384 0 0 0-.207-1.943l-3.5-2.831c-.8-.647-1.766-1.045-2.774-1.202l2.015-2.158A1.384 1.384 0 0 0 13.483 0zm-2.866 12.815a1.38 1.38 0 0 0-1.38 1.382 1.38 1.38 0 0 0 1.38 1.382H20.79a1.38 1.38 0 0 0 1.38-1.382 1.38 1.38 0 0 0-1.38-1.382z"/></svg> <span>LeetCode Profile</span></div>
            <span class="cmd-item-hint">55 Solved &rarr;</span>
          </a>
          <div class="cmd-item" id="cmdToggleParticles" data-keywords="toggle particles pause background animation battery power">
            <div class="cmd-item-left"><i class="fas fa-magic"></i> <span>Toggle Particles Animation</span></div>
            <span class="cmd-item-hint" id="cmdParticleStatus">Active</span>
          </div>
          <a href="https://openquil.vercel.app/" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="openquil paraphraser grammar summarizer onnx transformers.js t5 writing tool live demo vercel pwa">
            <div class="cmd-item-left"><i class="fas fa-feather-alt"></i> <span>OpenQuil (Live App)</span></div>
            <span class="cmd-item-hint">Live Demo &rarr;</span>
          </a>
          <a href="https://github.com/pavanpoojary348/OpenQuil" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="openquil github repo t5 onnx transformers.js fastapi pytorch nlp">
            <div class="cmd-item-left"><i class="fas fa-feather-alt"></i> <span>OpenQuil (Repo)</span></div>
            <span class="cmd-item-hint">GitHub Repo &rarr;</span>
          </a>
          <a href="https://distributed-task-orchestrator-five.vercel.app/" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="distributed task orchestrator live demo app vercel telemetry command center">
            <div class="cmd-item-left"><i class="fas fa-network-wired"></i> <span>Distributed Task Orchestrator (Live App)</span></div>
            <span class="cmd-item-hint">Live Demo &rarr;</span>
          </a>
          <a href="https://github.com/pavanpoojary348/distributed-task-orchestrator" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="distributed task orchestrator fastapi websockets leader election queue worker python fault tolerance repo pytest">
            <div class="cmd-item-left"><i class="fas fa-network-wired"></i> <span>Distributed Task Orchestrator (Repo)</span></div>
            <span class="cmd-item-hint">GitHub Repo &rarr;</span>
          </a>
          <a href="https://github.com/pavanpoojary348/retinal-vessel-segmentation" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="morph vit retinal vessel segmentation image processing morphology pytorch drive">
            <div class="cmd-item-left"><i class="fas fa-eye"></i> <span>Morph-ViT: Retinal Vessel Segmentation</span></div>
            <span class="cmd-item-hint">GitHub Repo &rarr;</span>
          </a>
          <a href="https://github.com/pavanpoojary348/ML-mini-project" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="music genre classification audio dsp pytorch gtzan se-cnn mobilenetv2">
            <div class="cmd-item-left"><i class="fas fa-music"></i> <span>Music Genre Classification (GTZAN)</span></div>
            <span class="cmd-item-hint">GitHub Repo &rarr;</span>
          </a>
          <a href="https://github.com/pavanpoojary348/leetcode" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="leetcode c++ python dsa algorithms solutions github">
            <div class="cmd-item-left"><i class="fas fa-code"></i> <span>C++ / Python LeetCode Solutions (GitHub)</span></div>
            <span class="cmd-item-hint">43 Synced &rarr;</span>
          </a>
          <a href="https://chainsentinel-app-eta.vercel.app" target="_blank" rel="noopener noreferrer" class="cmd-item" data-keywords="chainsentinel ibm telum linuxone datathon live demo">
            <div class="cmd-item-left"><i class="fas fa-shield-alt"></i> <span>ChainSentinel (IBM Z AI Demo)</span></div>
            <span class="cmd-item-hint">Live Demo &rarr;</span>
          </a>
          <div class="cmd-item" id="cmdCopyEmail" data-keywords="copy email poojary mail address">
            <div class="cmd-item-left"><i class="far fa-copy"></i> <span>Copy Email Address</span></div>
            <span class="cmd-item-hint" id="cmdCopyHint">poojaryp379@gmail.com</span>
          </div>
        </div>
        <div class="cmd-footer">
          <span>Navigate with <kbd>Ctrl</kbd> + <kbd>K</kbd></span>
          <span>Pavan Poojary &bull; Portfolio</span>
        </div>
      </div>
    `;
    document.body.appendChild(overlay);
  }

  const overlay = document.getElementById('cmdPaletteOverlay');
  const input = document.getElementById('cmdInput');
  const results = document.getElementById('cmdResults');
  const items = Array.from(results.querySelectorAll('.cmd-item'));
  let activeIndex = -1;

  function getVisibleItems() {
    return items.filter(item => item.style.display !== 'none');
  }

  function updateActiveHighlight(visible) {
    visible.forEach((item, idx) => {
      if (idx === activeIndex) {
        item.classList.add('selected');
        item.scrollIntoView({ block: 'nearest' });
      } else {
        item.classList.remove('selected');
      }
    });
  }

  function openPalette() {
    overlay.classList.add('open');
    input.value = '';
    filterItems('');
    setTimeout(() => input.focus(), 60);
  }

  function closePalette() {
    overlay.classList.remove('open');
    activeIndex = -1;
    items.forEach(item => item.classList.remove('selected'));
  }

  function filterItems(query) {
    const q = query.toLowerCase().trim();
    items.forEach(item => {
      const text = (item.textContent + ' ' + (item.getAttribute('data-keywords') || '')).toLowerCase();
      if (!q || text.includes(q)) {
        item.style.display = 'flex';
      } else {
        item.style.display = 'none';
      }
    });
    const visible = getVisibleItems();
    activeIndex = visible.length > 0 ? 0 : -1;
    updateActiveHighlight(visible);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (overlay.classList.contains('open')) {
        closePalette();
      } else {
        openPalette();
      }
    } else if (e.key === 'Escape' && overlay.classList.contains('open')) {
      closePalette();
    }
  });

  input.addEventListener('keydown', (e) => {
    const visible = getVisibleItems();
    if (visible.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      activeIndex = (activeIndex + 1) % visible.length;
      updateActiveHighlight(visible);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      activeIndex = (activeIndex - 1 + visible.length) % visible.length;
      updateActiveHighlight(visible);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = (activeIndex >= 0 && activeIndex < visible.length) ? visible[activeIndex] : visible[0];
      if (target) {
        if (target.tagName.toLowerCase() === 'a') {
          if (target.getAttribute('target') === '_blank') {
            window.open(target.href, '_blank', 'noopener,noreferrer');
          } else {
            window.location.href = target.href;
          }
        } else {
          target.click();
        }
        closePalette();
      }
    }
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closePalette();
  });

  input.addEventListener('input', (e) => {
    filterItems(e.target.value);
  });

  items.forEach(item => {
    item.addEventListener('click', () => {
      closePalette();
    });
  });

  const cmdCopy = document.getElementById('cmdCopyEmail');
  if (cmdCopy) {
    cmdCopy.addEventListener('click', async () => {
      try {
        const success = await copyToClipboard('poojaryp379@gmail.com');
        const hint = document.getElementById('cmdCopyHint');
        if (success && hint) {
          hint.textContent = 'Copied to clipboard!';
          setTimeout(() => {
            hint.textContent = 'poojaryp379@gmail.com';
            closePalette();
          }, 1200);
        }
      } catch (err) {
        console.error(err);
      }
    });
  }

  const cmdTogglePart = document.getElementById('cmdToggleParticles');
  if (cmdTogglePart) {
    cmdTogglePart.addEventListener('click', () => {
      if (typeof window.__toggleParticles === 'function') {
        const active = window.__toggleParticles();
        const hint = document.getElementById('cmdParticleStatus');
        if (hint) hint.textContent = active ? 'Active' : 'Paused';
        setTimeout(() => closePalette(), 600);
      }
    });
  }

  // Also bind any buttons with [data-open-cmd]
  document.querySelectorAll('[data-open-cmd]').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      openPalette();
    });
  });
})();

// ===== TOP SCROLL PROGRESS BAR =====
(function initScrollProgress() {
  let bar = document.getElementById('scroll-progress-bar');
  if (!bar) {
    bar = document.createElement('div');
    bar.id = 'scroll-progress-bar';
    document.body.prepend(bar);
  }

  let progressTicking = false;
  window.addEventListener('scroll', () => {
    if (!progressTicking) {
      window.requestAnimationFrame(() => {
        const winScroll = document.documentElement.scrollTop || document.body.scrollTop;
        const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
        const ratio = height > 0 ? Math.min(1, Math.max(0, winScroll / height)) : 0;
        if (bar) bar.style.transform = 'scaleX(' + ratio + ')';
        progressTicking = false;
      });
      progressTicking = true;
    }
  }, { passive: true });
})();

// ===== RESUME PREVIEW MODAL =====
(function initResumeModal() {
  const openBtn  = document.getElementById('openResumeModalBtn');
  const modal    = document.getElementById('resumeModal');
  const closeBtn = document.getElementById('closeResumeModalBtn');

  if (!modal) return;

  const openModal = () => {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  };

  if (openBtn) {
    openBtn.addEventListener('click', (e) => {
      e.preventDefault();
      openModal();
    });
  }

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      closeModal();
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });
})();

// ===== ACHIEVEMENT & CERTIFICATE LIGHTBOX MODAL =====
(function initAchievementModal() {
  const modal = document.getElementById('achievementModal');
  if (!modal) return;

  const imgEl = document.getElementById('achievementModalImg');
  const pdfEl = document.getElementById('achievementModalPdf');
  const openFileBtn = document.getElementById('achievementModalOpenBtn');
  const titleEl = document.getElementById('achievementModalTitle');
  const captionEl = document.getElementById('achievementModalCaption');
  const closeBtn = document.getElementById('closeAchievementModalBtn');
  const switchBtns = modal.querySelectorAll('.achievement-switch-btn');
  const triggers = document.querySelectorAll('.achievement-trigger');
  const certTriggers = document.querySelectorAll('.cert-preview-trigger');

  const items = [
    {
      src: '/static/achievements/nitte_achievers_trophy.jpg',
      alt: "Achievers' Round Table December 2026 Trophy awarded to Pavan L Poojary",
      title: "Achievers' Round Table — Trophy (Dec 2026)",
      caption: "Achievers' Round Table ('Where excellence finds its voice') trophy awarded to Mr. Pavan L Poojary, NMAM Institute of Technology, December 2026."
    },
    {
      src: '/static/achievements/nitte_achievers_certificate.jpg',
      alt: 'Nitte University Certificate of Appreciation awarded to Pavan L Poojary on 18th December 2026',
      title: 'Nitte (Deemed to be University) — Certificate of Appreciation',
      caption: "Certificate of Appreciation awarded to Mr. Pavan L Poojary (NMAMIT) for participating in the NitteDU Achievers' Round Table - Edition 10 held on 18th December 2026."
    }
  ];

  const renderMedia = ({ src, alt = '', title, caption, type = 'image', showSwitchers = false }) => {
    if (titleEl) titleEl.textContent = title || 'Certificate Preview';
    if (captionEl) captionEl.textContent = caption || '';

    switchBtns.forEach(btn => {
      btn.style.display = showSwitchers ? '' : 'none';
    });

    if (type === 'pdf') {
      if (imgEl) imgEl.style.display = 'none';
      if (pdfEl) {
        pdfEl.src = src;
        pdfEl.style.display = 'block';
      }
      if (openFileBtn) {
        openFileBtn.href = src;
        openFileBtn.style.display = 'inline-flex';
      }
    } else {
      if (pdfEl) {
        pdfEl.style.display = 'none';
        pdfEl.src = 'about:blank';
      }
      if (imgEl) {
        imgEl.src = src;
        imgEl.alt = alt || title || 'Certificate preview';
        imgEl.style.display = 'block';
      }
      if (openFileBtn) {
        openFileBtn.href = src;
        openFileBtn.style.display = showSwitchers ? 'none' : 'inline-flex';
      }
    }
  };

  const showItem = (index) => {
    const item = items[index] || items[0];
    renderMedia({ ...item, type: 'image', showSwitchers: true });
    switchBtns.forEach(btn => {
      const btnIdx = Number(btn.getAttribute('data-ach-index'));
      btn.classList.toggle('active-tab', btnIdx === index);
    });
  };

  const openModal = () => {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    modal.classList.remove('open');
    document.body.style.overflow = '';
    if (pdfEl) pdfEl.src = 'about:blank';
  };

  triggers.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const idx = Number(btn.getAttribute('data-ach-index') || 0);
      showItem(idx);
      openModal();
    });
  });

  certTriggers.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      renderMedia({
        src: btn.getAttribute('data-cert-src'),
        type: btn.getAttribute('data-cert-type') || 'image',
        title: btn.getAttribute('data-cert-title'),
        caption: btn.getAttribute('data-cert-caption'),
        showSwitchers: false
      });
      openModal();
    });
  });

  switchBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-ach-index') || 0);
      showItem(idx);
    });
  });

  if (closeBtn) {
    closeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      closeModal();
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeModal();
    }
  });
})();

