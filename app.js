const DATA_URL = 'data/guide.json';
const STORE_KEY = 'llce_terminal_dossier_checklist_v1';
let data;
let activeTheme = 'all';

async function init() {
  bindMenu();
  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    data = await response.json();
    renderThemes();
    renderPremiereThemes();
    renderWholeWorks();
    renderFilters();
    renderIdeas();
    renderChecklist();
    bindSearchAndFilters();
  } catch (error) {
    const ideaBox = document.getElementById('ideas-list');
    ideaBox.innerHTML = '<p class="empty-state">Impossible de charger les pistes. Ouvre le site via un serveur local (par exemple <code>python -m http.server</code>) afin que le navigateur puisse lire le fichier JSON.</p>';
  }
}
function bindMenu() {
  const button = document.querySelector('.menu-toggle');
  const nav = document.getElementById('navigation');
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!open));
    nav.classList.toggle('is-open', !open);
    button.querySelector('span').textContent = open ? '＋' : '−';
  });
  nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open'); button.setAttribute('aria-expanded', 'false'); button.querySelector('span').textContent = '＋';
  }));
}
function renderThemes() {
  const root = document.getElementById('theme-overview');
  root.innerHTML = data.themes.map(theme => `<article class="theme-card" style="--theme:${theme.color}"><div class="theme-card-top"><span>${theme.number} / THÉMATIQUE</span><span class="theme-sigil">✳</span></div><h3>${escapeHTML(theme.title)}</h3><p class="theme-subtitle">${escapeHTML(theme.subtitle)}</p><p class="theme-desc">${escapeHTML(theme.description)}</p><div class="axis-list">${theme.axes.map((axis,i)=>`<span><b>0${i+1}</b>${escapeHTML(axis)}</span>`).join('')}</div><blockquote>${escapeHTML(theme.question)}</blockquote></article>`).join('');
}

function renderPremiereThemes() {
  const root = document.getElementById('premiere-theme-grid');
  root.innerHTML = data.premiereThemes.map(theme => `<article class="theme-card" style="--theme:${theme.color}"><div class="theme-card-top"><span>${escapeHTML(theme.number)} / PREMIÈRE</span><span class="theme-sigil">✳</span></div><h3>${escapeHTML(theme.title)}</h3><p class="theme-subtitle">${escapeHTML(theme.subtitle)}</p><p class="theme-desc">${escapeHTML(theme.description)}</p><div class="axis-list">${theme.axes.map((axis,i)=>`<span><b>0${i+1}</b>${escapeHTML(axis)}</span>`).join('')}</div></article>`).join('');
}
function renderWholeWorks() {
  const root = document.getElementById('whole-works');
  root.innerHTML = Object.values(data.wholeWorks).map(level => `<section class="works-level"><div class="works-level-heading"><div><p class="eyebrow">PROGRAMME LIMITATIF · ${escapeHTML(level.period)}</p><h3>${escapeHTML(level.label)}</h3></div><p>${escapeHTML(level.note)}</p></div><div class="works-columns">${[['literary','Œuvres littéraires'],['film','Œuvres filmiques']].map(([key,label])=>`<article class="works-type"><h4>${label}</h4><ol>${level[key].map(work=>`<li><span class="work-creator">${escapeHTML(work.creator)}</span>, <em>${escapeHTML(work.title)}</em> <span class="work-year">(${escapeHTML(work.year)})</span>${work.note?`<small>${escapeHTML(work.note)}</small>`:''}</li>`).join('')}</ol></article>`).join('')}</div><p class="works-source">Source officielle : <a href="${escapeHTML(level.source)}" target="_blank" rel="noopener">${escapeHTML(level.sourceLabel)} ↗</a></p></section>`).join('');
}
function renderFilters() {
  const root = document.getElementById('theme-tabs');
  root.innerHTML = `<button class="filter-chip active" data-theme="all" type="button" aria-pressed="true">Toutes</button>` + data.themes.map(theme => `<button class="filter-chip" data-theme="${theme.id}" type="button" aria-pressed="false">${escapeHTML(theme.title)}</button>`).join('');
}
function renderIdeas() {
  const query = document.getElementById('search-input').value.trim().toLocaleLowerCase();
  const filtered = data.ideas.filter(item => {
    const themeOk = activeTheme === 'all' || item.theme === activeTheme;
    const text = `${item.country} ${item.title} ${item.axis} ${item.question} ${item.hint}`.toLocaleLowerCase();
    return themeOk && (!query || text.includes(query));
  });
  const box = document.getElementById('ideas-list');
  if (!filtered.length) { box.innerHTML = '<p class="empty-state">Aucune piste trouvée. Essaie un autre mot-clé ou réinitialise le filtre.</p>'; return; }
  box.innerHTML = filtered.map((idea, i) => {
    const theme = data.themes.find(t => t.id === idea.theme);
    return `<article class="idea-row"><div class="idea-number">${String(i+1).padStart(2,'0')}</div><div class="idea-main"><p class="idea-kicker">${escapeHTML(theme.title)} <span>·</span> ${escapeHTML(idea.axis)}</p><h3>${escapeHTML(idea.title)}</h3><p class="idea-question">“${escapeHTML(idea.question)}”</p><p class="idea-hint">${escapeHTML(idea.hint)}</p></div><div class="idea-place">${escapeHTML(idea.country)}<span>PISTE À DÉVELOPPER</span></div></article>`;
  }).join('');
}
function getSaved() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; } }
function renderChecklist() {
  const root = document.getElementById('checklist-items');
  const saved = getSaved();
  root.innerHTML = data.checklist.map((item,i)=>`<label class="check-item ${saved.includes(i)?'is-checked':''}"><span class="check-square" aria-hidden="true">${saved.includes(i)?'✓':''}</span><input type="checkbox" data-check="${i}" ${saved.includes(i)?'checked':''}><span>${escapeHTML(item)}</span></label>`).join('');
  root.addEventListener('change', event => {
    if (!event.target.matches('input[data-check]')) return;
    const checked = [...root.querySelectorAll('input:checked')].map(input => Number(input.dataset.check));
    try { localStorage.setItem(STORE_KEY, JSON.stringify(checked)); } catch {}
    event.target.closest('.check-item').classList.toggle('is-checked', event.target.checked);
    event.target.closest('.check-item').querySelector('.check-square').textContent = event.target.checked ? '✓' : '';
    updateProgress(checked.length);
  });
  document.getElementById('reset-checklist').addEventListener('click', () => {
    try { localStorage.removeItem(STORE_KEY); } catch {}
    root.querySelectorAll('input').forEach(input => { input.checked = false; input.closest('.check-item').classList.remove('is-checked'); input.parentElement.querySelector('.check-square').textContent = ''; });
    updateProgress(0);
  });
  updateProgress(saved.length);
}
function updateProgress(count) {
  const total = data.checklist.length;
  document.getElementById('progress-fill').style.width = `${total ? count/total*100 : 0}%`;
  document.getElementById('progress-label').textContent = `${count} / ${total}`;
}
function bindSearchAndFilters() {
  document.getElementById('search-input').addEventListener('input', renderIdeas);
  document.getElementById('theme-tabs').addEventListener('click', event => {
    const button = event.target.closest('[data-theme]'); if (!button) return;
    activeTheme = button.dataset.theme;
    document.querySelectorAll('.filter-chip').forEach(chip => { const active = chip === button; chip.classList.toggle('active', active); chip.setAttribute('aria-pressed', String(active)); });
    renderIdeas();
  });
}
function escapeHTML(value) { return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
document.addEventListener('DOMContentLoaded', init);
