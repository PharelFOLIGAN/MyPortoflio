const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const assistantProfile = require('../assets/js/assistant.js').profile;

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const assistantScript = fs.readFileSync(path.join(root, 'assets/js/assistant.js'), 'utf8');
const portfolioScript = fs.readFileSync(path.join(root, 'assets/js/portfolio.js'), 'utf8');

function bootPage(initialTheme = null) {
  const dom = new JSDOM(html, {
    url: 'https://portfolio.test/',
    runScripts: 'dangerously',
    pretendToBeVisual: true,
    beforeParse(window) {
      window.matchMedia = query => ({
        media: query,
        matches: query === '(prefers-reduced-motion: reduce)',
        addEventListener() {},
        removeEventListener() {},
        addListener() {},
        removeListener() {}
      });
      Object.defineProperty(window, 'isSecureContext', { configurable: true, value: true });
      Object.defineProperty(window.navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async text => { window.__copiedText = text; }
        }
      });
      if (initialTheme) window.localStorage.setItem('theme', initialTheme);
    }
  });
  dom.window.eval(assistantScript);
  dom.window.eval(portfolioScript);
  return dom;
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

test('local fragments, scripts, styles, and social image resolve to repository assets', () => {
  const dom = new JSDOM(html, { url: 'https://portfolio.test/' });
  const { document } = dom.window;
  const ids = new Set(Array.from(document.querySelectorAll('[id]'), element => element.id));
  const idCounts = new Map();
  document.querySelectorAll('[id]').forEach(element => idCounts.set(element.id, (idCounts.get(element.id) || 0) + 1));
  assert.deepEqual(Array.from(idCounts).filter(([, count]) => count > 1), []);

  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    assert.ok(ids.has(anchor.getAttribute('href').slice(1)), `Missing target for ${anchor.getAttribute('href')}`);
  });
  document.querySelectorAll('use[href^="#"]').forEach(use => {
    assert.ok(ids.has(use.getAttribute('href').slice(1)), `Missing SVG symbol for ${use.getAttribute('href')}`);
  });

  for (const element of document.querySelectorAll('link[href], script[src]')) {
    const attribute = element.tagName === 'LINK' ? 'href' : 'src';
    const value = element.getAttribute(attribute);
    if (/^(?:[a-z]+:|\/\/|#)/i.test(value)) continue;
    const assetPath = path.join(root, decodeURIComponent(value.split(/[?#]/, 1)[0]));
    assert.ok(fs.existsSync(assetPath), `Missing local asset ${value}`);
  }
  for (const anchor of document.querySelectorAll('a[href]')) {
    const value = anchor.getAttribute('href');
    if (/^(?:[a-z]+:|\/\/|#)/i.test(value)) continue;
    const linkPath = path.join(root, decodeURIComponent(value.split(/[?#]/, 1)[0]));
    assert.ok(fs.existsSync(linkPath), `Missing local link target ${value}`);
  }
  const cssPath = path.join(root, 'assets/css/portfolio.css');
  const css = fs.readFileSync(cssPath, 'utf8');
  for (const font of ['manrope-latin-wght-normal.woff2', 'playfair-display-latin-wght-normal.woff2']) {
    assert.ok(css.includes(`url("../fonts/${font}")`), `CSS should resolve ${font} from its asset directory`);
    assert.ok(fs.existsSync(path.join(path.dirname(cssPath), '../fonts', font)), `Missing font ${font}`);
  }
  const imageUrl = new URL(document.querySelector('meta[property="og:image"]').content);
  assert.ok(fs.existsSync(path.join(root, imageUrl.pathname.slice(1))), 'Missing Open Graph image asset');
  assert.equal(document.querySelector('meta[name="twitter:card"]').content, 'summary_large_image');
  assert.equal(document.querySelector('meta[name="twitter:image"]').content, document.querySelector('meta[property="og:image"]').content);
  assert.equal(document.querySelector('link[rel="canonical"]').href, document.querySelector('meta[property="og:url"]').content);
  dom.window.close();
});

test('the skip link target is focusable and the education copy has one current status', () => {
  const dom = new JSDOM(html);
  const { document } = dom.window;
  const main = document.querySelector('main#contenu');
  assert.equal(main.getAttribute('tabindex'), '-1');
  assert.match(document.querySelector('.about-text').textContent, /étudiant en deuxième année/i);
  assert.match(assistantProfile.level, /Licence 2/);
  assert.match(document.querySelector('.timeline').textContent, /2026\s*—\s*en cours/i);
  assert.doesNotMatch(document.body.textContent, /admis en deuxième année pour la rentrée 2026/i);
  assert.equal(document.getElementById('emailLink').textContent.trim(), assistantProfile.email);
  dom.window.close();
});

test('phone number, call links, and WhatsApp links use the same updated number', () => {
  const dom = new JSDOM(html);
  const { document } = dom.window;
  const e164 = assistantProfile.phone.replace(/[^0-9+]/g, '');
  const digits = e164.replace('+', '');
  const phoneLink = document.querySelector('a[href^="tel:"]');
  const whatsappLinks = Array.from(document.querySelectorAll('a[href^="https://wa.me/"]'));

  assert.equal(phoneLink.getAttribute('href'), `tel:${e164}`);
  assert.equal(phoneLink.textContent.replace(/\s+/g, ' ').trim().endsWith(assistantProfile.phone), true);
  assert.equal(whatsappLinks.length, 2);
  assert.ok(whatsappLinks.every(link => link.getAttribute('href') === `https://wa.me/${digits}`));
  dom.window.close();
});

test('theme toggle persists, restores its choice, and updates its accessible label', t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document, localStorage } = dom.window;
  const toggle = document.getElementById('themeToggle');

  assert.equal(document.documentElement.getAttribute('data-theme'), 'light');
  toggle.click();
  assert.equal(document.documentElement.getAttribute('data-theme'), 'dark');
  assert.equal(localStorage.getItem('theme'), 'dark');
  assert.equal(toggle.getAttribute('aria-label'), 'Activer le thème clair');

  const restored = bootPage(localStorage.getItem('theme'));
  t.after(() => restored.window.close());
  assert.equal(restored.window.document.documentElement.getAttribute('data-theme'), 'dark');
});

test('skill filter exposes only the selected programming and desktop category', t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document } = dom.window;
  document.querySelector('[data-skill-filter="programmation"]').click();

  const cards = Array.from(document.querySelectorAll('#skillsGrid .skill-card'));
  assert.equal(cards.find(card => card.dataset.skillCat === 'programmation').hidden, false);
  assert.ok(cards.filter(card => card.dataset.skillCat !== 'programmation').every(card => card.hidden));
  assert.equal(document.querySelector('[data-skill-filter="programmation"]').getAttribute('aria-pressed'), 'true');
  assert.match(cards.find(card => card.dataset.skillCat === 'programmation').textContent, /Tkinter[\s\S]*C\+\+/);
});

test('visible skill cards stay in sync with the assistant profile', t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document } = dom.window;
  const categories = {
    mastered: 'maitrise',
    web: 'web',
    data: 'data',
    programming: 'programmation',
    learning: 'apprentissage'
  };

  for (const [profileKey, cardKey] of Object.entries(categories)) {
    const card = document.querySelector(`[data-skill-cat="${cardKey}"]`);
    const cardText = card.textContent.toLowerCase().replace(/\s+/g, ' ');
    for (const skill of assistantProfile.skills[profileKey]) {
      assert.ok(cardText.includes(skill.toLowerCase()), `Missing visible ${skill} in ${cardKey} category`);
    }
  }
});

test('expand-all control opens each showcase and synchronizes its state', t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document } = dom.window;
  const button = document.getElementById('toggleVitrines');
  button.click();

  assert.ok(Array.from(document.querySelectorAll('#vitrinesList details')).every(row => row.open));
  assert.equal(button.getAttribute('aria-expanded'), 'true');
  assert.equal(button.textContent, 'Tout replier');
});

test('chat dialog announces its state and answers CV requests correctly', async t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document, KeyboardEvent, Event } = dom.window;
  const toggle = document.getElementById('chatToggle');
  const box = document.getElementById('chatBox');

  toggle.click();
  assert.equal(box.hidden, false);
  assert.equal(toggle.getAttribute('aria-expanded'), 'true');
  assert.equal(toggle.getAttribute('aria-label'), 'Fermer l’assistant du portfolio');

  const input = document.getElementById('chatInput');
  input.value = 'Comment télécharger le CV ?';
  document.getElementById('chatForm').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  await delay(250);
  const messages = Array.from(document.querySelectorAll('#chatMsgs .msg.bot'));
  assert.match(messages.at(-1).textContent, /CV PDF/);
  assert.doesNotMatch(messages.at(-1).textContent, /Liora/);

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  assert.equal(box.hidden, true);
  assert.equal(toggle.getAttribute('aria-expanded'), 'false');
  assert.equal(toggle.getAttribute('aria-label'), 'Ouvrir l’assistant du portfolio');
  assert.equal(document.activeElement, toggle);
});

test('copy email uses the clipboard and announces success', async t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document } = dom.window;
  document.getElementById('copyBtn').click();
  await delay(0);

  assert.equal(dom.window.__copiedText, 'pharelffoligan@gmail.com');
  assert.equal(document.getElementById('copyLabel').textContent, 'Copié !');
  assert.match(document.getElementById('copyFeedback').textContent, /copiée dans le presse-papier/);
});

test('copy email falls back to execCommand when the Clipboard API is unavailable', async t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document, navigator } = dom.window;
  delete navigator.clipboard;
  Object.defineProperty(dom.window, 'isSecureContext', { configurable: true, value: false });
  document.execCommand = command => {
    dom.window.__execCommand = command;
    return true;
  };

  document.getElementById('copyBtn').click();
  await delay(0);
  assert.equal(dom.window.__execCommand, 'copy');
  assert.equal(document.getElementById('copyLabel').textContent, 'Copié !');
});

test('navigation updates the current-section state on activation', t => {
  const dom = bootPage();
  t.after(() => dom.window.close());
  const { document } = dom.window;
  document.querySelector('#navMenu a[href="#contact"]').click();
  assert.equal(document.querySelector('#navMenu a[href="#contact"]').getAttribute('aria-current'), 'true');
  assert.equal(document.querySelector('#navMenu a[href="#accueil"]').hasAttribute('aria-current'), false);
});
