    (function () {
      'use strict';

      const root = document.documentElement;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const yearEl = document.getElementById('year');
      if (yearEl) yearEl.textContent = new Date().getFullYear();

      /* Bascule clair (Coral Paper) / sombre (Gold Dark) */
      const themeToggle = document.getElementById('themeToggle');
      const themeColor = document.getElementById('themeColor');
      const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

      function storedTheme() {
        try {
          const t = localStorage.getItem('theme');
          return t === 'light' || t === 'dark' ? t : null;
        } catch (err) {
          return null;
        }
      }

      function applyTheme(theme) {
        root.setAttribute('data-theme', theme);
        if (themeColor) themeColor.setAttribute('content', theme === 'dark' ? '#222429' : '#e7e4dd');
        if (themeToggle) {
          const label = theme === 'dark' ? 'Activer le thème clair' : 'Activer le thème sombre';
          themeToggle.setAttribute('aria-label', label);
          themeToggle.setAttribute('title', label);
        }
      }

      applyTheme(root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

      if (themeToggle) {
        themeToggle.hidden = false;
        themeToggle.addEventListener('click', () => {
          const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
          try { localStorage.setItem('theme', next); } catch (err) { /* stockage indisponible */ }

          if (reduced || typeof document.startViewTransition !== 'function') {
            applyTheme(next);
            return;
          }

          const r = themeToggle.getBoundingClientRect();
          const x = r.left + r.width / 2;
          const y = r.top + r.height / 2;
          const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));

          const vt = document.startViewTransition(() => applyTheme(next));
          vt.ready.then(() => {
            root.animate(
              { clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radius + 'px at ' + x + 'px ' + y + 'px)'] },
              { duration: 480, easing: 'cubic-bezier(0.22, 1, 0.36, 1)', pseudoElement: '::view-transition-new(root)' }
            );
          }).catch(() => {});
        });
      }

      const onSystemTheme = e => { if (!storedTheme()) applyTheme(e.matches ? 'dark' : 'light'); };
      if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemTheme);

      /* Progression de lecture + indicateur glissant stable au resize */
      const scrollBar = document.getElementById('scrollBar');
      const navEl = document.querySelector('.nav');
      const navMenu = document.getElementById('navMenu');
      const navLinks = Array.from(document.querySelectorAll('#navMenu a[href^="#"]'));
      const tracked = navLinks.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
      let activeId = null;
      let resizeRaf = 0;

      function moveIndicator(instant) {
        if (!navMenu) return;
        const current = navMenu.querySelector('a[aria-current="true"]');
        if (!current) {
          navMenu.classList.remove('has-ind');
          return;
        }
        if (instant) navMenu.classList.add('is-resizing');
        const li = current.parentElement;
        const menuRect = navMenu.getBoundingClientRect();
        const itemRect = li.getBoundingClientRect();
        const x = itemRect.left - menuRect.left;
        const w = itemRect.width;
        navMenu.style.setProperty('--ind-x', x.toFixed(2) + 'px');
        navMenu.style.setProperty('--ind-w', w.toFixed(2) + 'px');
        navMenu.classList.add('has-ind');

        if (navEl && navEl.scrollWidth > navEl.clientWidth + 1) {
          const targetScroll = li.offsetLeft - (navEl.clientWidth - li.offsetWidth) / 2;
          navEl.scrollTo({
            left: Math.max(0, targetScroll),
            behavior: instant || reduced ? 'auto' : 'smooth'
          });
        }

        if (instant) {
          cancelAnimationFrame(resizeRaf);
          resizeRaf = requestAnimationFrame(() => navMenu.classList.remove('is-resizing'));
        }
      }

      function setActiveLink(nextId, instant) {
        if (!nextId || nextId === activeId) return;
        activeId = nextId;
        navLinks.forEach(a => {
          if (a.getAttribute('href') === '#' + activeId) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
        /* Recalcule après mise à jour éventuelle du label actif sur mobile */
        requestAnimationFrame(() => moveIndicator(instant));
      }

      function updateScrollUI() {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        if (scrollBar && max > 0) {
          scrollBar.style.width = Math.min(100, Math.max(0, (window.scrollY / max) * 100)).toFixed(1) + '%';
        }
        if (tracked.length) {
          const atBottom = window.innerHeight + window.scrollY >= doc.scrollHeight - 4;
          let nextId = tracked[0].id;
          if (atBottom) {
            nextId = tracked[tracked.length - 1].id;
          } else {
            const y = window.scrollY + 180;
            for (const sec of tracked) {
              if (sec.getBoundingClientRect().top + window.scrollY <= y) nextId = sec.id;
            }
          }
          setActiveLink(nextId, false);
        }
      }

      navLinks.forEach(a => {
        a.addEventListener('click', () => {
          const id = a.getAttribute('href').slice(1);
          setActiveLink(id, false);
        });
      });

      const onResize = () => {
        moveIndicator(true);
        updateScrollUI();
      };

      window.addEventListener('scroll', updateScrollUI, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('orientationchange', () => setTimeout(onResize, 120));
      updateScrollUI();
      moveIndicator(true);
      if (navMenu) {
        requestAnimationFrame(() => requestAnimationFrame(() => navMenu.classList.add('ind-ready')));
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => moveIndicator(true));
        if ('ResizeObserver' in window) new ResizeObserver(() => moveIndicator(true)).observe(navMenu);
      }

      /* Effet machine à écrire sur le titre en serif */
      const typed = document.getElementById('typed');
      if (typed && !reduced) {
        const roles = ['Développeur Web', 'Passionné d’IA', 'Étudiant IA & Big Data', 'Maker Arduino'];
        let roleIndex = 0;
        let pos = roles[0].length;
        let erasing = true;

        const tick = () => {
          const word = roles[roleIndex];
          pos += erasing ? -1 : 1;
          typed.textContent = word.slice(0, pos);
          let delay = erasing ? 42 : 86;
          if (!erasing && pos === word.length) {
            erasing = true;
            delay = 2200;
          } else if (erasing && pos === 0) {
            erasing = false;
            roleIndex = (roleIndex + 1) % roles.length;
            delay = 360;
          }
          setTimeout(tick, delay);
        };
        setTimeout(tick, 2600);
      }

      /* Tout déplier / replier pour les vitrines 04–08 */
      const toggleVitrines = document.getElementById('toggleVitrines');
      const vitrineRows = Array.from(document.querySelectorAll('#vitrinesList details'));

      function syncVitrineBtn() {
        if (!toggleVitrines || !vitrineRows.length) return;
        const allOpen = vitrineRows.every(d => d.open);
        toggleVitrines.setAttribute('aria-expanded', String(allOpen));
        toggleVitrines.textContent = allOpen ? 'Tout replier' : 'Tout déplier';
      }

      if (toggleVitrines && vitrineRows.length) {
        toggleVitrines.addEventListener('click', () => {
          const openAll = !vitrineRows.every(d => d.open);
          vitrineRows.forEach(d => { d.open = openAll; });
          syncVitrineBtn();
        });
        vitrineRows.forEach(d => d.addEventListener('toggle', syncVitrineBtn));
      }

      /* Filtres des compétences */
      const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
      const skillCards = Array.from(document.querySelectorAll('#skillsGrid .skill-card'));

      filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.dataset.skillFilter;
          filterBtns.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
          skillCards.forEach(card => {
            card.hidden = target !== 'all' && card.dataset.skillCat !== target;
          });
        });
      });

      /* Copie d'email */
      const copyBtn = document.getElementById('copyBtn');
      const copyLabel = document.getElementById('copyLabel');
      const copyFeedback = document.getElementById('copyFeedback');
      const email = 'pharelffoligan@gmail.com';
      let copyTimer = null;

      if (copyBtn && copyLabel && copyFeedback) {
        copyBtn.addEventListener('click', async () => {
          clearTimeout(copyTimer);
          try {
            if (navigator.clipboard && window.isSecureContext) {
              await navigator.clipboard.writeText(email);
            } else {
              const tmp = document.createElement('textarea');
              tmp.value = email;
              tmp.setAttribute('readonly', '');
              tmp.style.position = 'absolute';
              tmp.style.left = '-9999px';
              document.body.appendChild(tmp);
              tmp.select();
              const ok = document.execCommand('copy');
              document.body.removeChild(tmp);
              if (!ok) throw new Error('copy_failed');
            }
            copyLabel.textContent = 'Copié !';
            copyFeedback.textContent = 'Adresse pharelffoligan@gmail.com copiée dans le presse-papier.';
          } catch (err) {
            copyFeedback.textContent = 'Copie automatique bloquée : cliquez directement sur l’adresse email.';
          }
          copyTimer = setTimeout(() => {
            copyLabel.textContent = 'Copier l’email';
          }, 2400);
        });
      }

      /* Révélation douce au scroll (non bloquante) */
      const reveals = Array.from(document.querySelectorAll('.reveal'));
      if (!reduced && 'IntersectionObserver' in window && reveals.length) {
        reveals.forEach(el => {
          if (el.getBoundingClientRect().top > window.innerHeight * 0.95) {
            el.classList.add('is-pending');
          }
        });
        const io = new IntersectionObserver(entries => {
          entries.forEach(e => {
            if (e.isIntersecting) {
              e.target.classList.remove('is-pending');
              io.unobserve(e.target);
            }
          });
        }, { threshold: 0.05 });
        reveals.forEach(el => io.observe(el));
        setTimeout(() => reveals.forEach(el => el.classList.remove('is-pending')), 1400);
      }

      /* Assistant data and intent logic live in assets/js/assistant.js. */
      const assistant = window.PortfolioAssistant;
      const assistantFirstName = assistant ? assistant.profile.firstName : 'Pharel';

      const chatToggle = document.getElementById('chatToggle');
      const chatBox = document.getElementById('chatBox');
      const chatClose = document.getElementById('chatClose');
      const chatMsgs = document.getElementById('chatMsgs');
      const chatSugg = document.getElementById('chatSugg');
      const chatForm = document.getElementById('chatForm');
      const chatInput = document.getElementById('chatInput');
      let openedOnce = false;

      function addMsg(txt, cls) {
        const d = document.createElement('div');
        d.className = 'msg ' + cls;
        d.textContent = txt;
        chatMsgs.appendChild(d);
        chatMsgs.scrollTop = chatMsgs.scrollHeight;
      }

      function sendQ(q) {
        if (!q.trim()) return;
        addMsg(q, 'user');
        chatInput.value = '';
        setTimeout(() => addMsg(assistant ? assistant.respond(q) : 'Assistant momentanément indisponible.', 'bot'), 220);
      }

      function setChat(open) {
        if (!chatBox || !chatToggle) return;
        chatBox.hidden = !open;
        chatToggle.setAttribute('aria-expanded', String(open));
        const toggleLabel = open ? 'Fermer l’assistant du portfolio' : 'Ouvrir l’assistant du portfolio';
        chatToggle.setAttribute('aria-label', toggleLabel);
        chatToggle.setAttribute('title', toggleLabel);
        if (open) {
          if (!openedOnce) {
            openedOnce = true;
            addMsg("Bonjour. Je suis l’assistant du portfolio de " + assistantFirstName + ". Posez-moi une question sur son parcours, ses services, ses compétences ou ses projets.", 'bot');
            ["Quels sont ses projets ?", "Parle-moi de Liora", "Ses compétences ?", "Comment le contacter ?"].forEach(s => {
              const b = document.createElement('button');
              b.type = 'button';
              b.textContent = s;
              b.addEventListener('click', () => sendQ(s));
              chatSugg.appendChild(b);
            });
          }
          chatInput.focus();
        }
      }

      if (chatToggle && chatBox) {
        chatToggle.addEventListener('click', () => setChat(chatBox.hidden));
        if (chatClose) {
          chatClose.addEventListener('click', () => {
            setChat(false);
            chatToggle.focus();
          });
        }
        if (chatForm) {
          chatForm.addEventListener('submit', e => {
            e.preventDefault();
            sendQ(chatInput.value);
          });
        }
      }

      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && chatBox && !chatBox.hidden) {
          setChat(false);
          if (chatToggle) chatToggle.focus();
        }
      });
    })();
