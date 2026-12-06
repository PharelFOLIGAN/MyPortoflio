const test = require('node:test');
const assert = require('node:assert/strict');
const assistant = require('../assets/js/assistant.js');

test('general CV requests are not mistaken for the Liora project', () => {
  const answer = assistant.respond('Comment télécharger le CV ?');
  assert.match(answer, /CV PDF/);
  assert.doesNotMatch(answer, /Liora/);
});

test('a greeting does not swallow a short CV request', () => {
  const answer = assistant.respond('Salut, mon CV ?');
  assert.match(answer, /CV PDF/);
});

test('a React skills question returns the skills summary, not a project description', () => {
  const answer = assistant.respond('Quelles sont ses compétences en React ?');
  assert.match(answer, /Notions — Web/);
  assert.match(answer, /React/);
  assert.doesNotMatch(answer, /Liora/);
});

test('an explicit project name takes precedence over generic keywords', () => {
  const answer = assistant.respond('Le CV de Liora utilise quelle technologie ?');
  assert.match(answer, /^Liora :/);
  assert.match(answer, /Gemini/);
});

test('project mentions use whole phrases instead of accidental substrings', () => {
  assert.equal(assistant.hasAny(assistant.normalize('réaction'), ['react']), false);
  assert.equal(assistant.hasAny(assistant.normalize('couvrir'), ['cv']), false);
});

test('education answer reports the current L2 status without stale admission wording', () => {
  const answer = assistant.respond('Quelle formation suit Pharel ?');
  assert.match(answer, /Licence 2/);
  assert.match(answer, /validation de la L1/);
  assert.doesNotMatch(answer, /admis.*rentrée 2026/i);
});

test('Folder Compressor response makes the public repository owner explicit', () => {
  const answer = assistant.respond('Parle-moi de Folder Compressor');
  assert.match(answer, /github\.com\/arielleEi\/Folder-Compressor/);
});

test('the assistant profile contains all eight listed projects and separate skill categories', () => {
  assert.equal(assistant.profile.projects.length, 8);
  assert.deepEqual(assistant.profile.skills.programming, ['Tkinter', 'C++']);
  assert.ok(assistant.profile.skills.web.includes('JWT'));
  assert.ok(!assistant.profile.skills.web.includes('Tkinter'));
});
