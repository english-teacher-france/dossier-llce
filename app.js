const DATA_URL = "data/guide.json";
const STORAGE_KEY = "llce_terminal_dossier_checklist_v1";

let appData = null;
let activeLevel = "all";
let activeTheme = "all";
let searchQuery = "";

async function init() {
  initScrollSpy();

  try {
    const response = await fetch(DATA_URL);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    appData = await response.json();

    renderPremiereThemes();
    renderThemes();
    renderWholeWorks();
    renderThemeTabs();
    renderIdeas();
    renderChecklist();
    bindEvents();
  } catch (error) {
    console.error(error);
    document.getElementById("ideas-list").innerHTML =
      "<p>Erreur lors du chargement des pistes. Vérifie que <code>data/guide.json</code> est bien présent.</p>";
  }
}

function initScrollSpy() {
  const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
  if (!navLinks.length) return;

  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  const setActiveLink = (id) => {
    navLinks.forEach((link) => {
      link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
    });
  };

  navLinks.forEach((link) => {
    link.addEventListener("click", () => {
      const id = link.getAttribute("href").slice(1);
      setActiveLink(id);
    });
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          setActiveLink(entry.target.id);
        }
      });
    },
    {
      rootMargin: "-25% 0px -60% 0px",
      threshold: 0,
    }
  );

  sections.forEach((section) => observer.observe(section));
}

function formatLevelLabel(niveau) {
  return niveau === "premiere" ? "Première" : "Terminale";
}

function getAllThemes() {
  return [...(appData.premiereThemes || []), ...(appData.themes || [])];
}

function renderThemes() {
  const root = document.getElementById("theme-overview");
  root.innerHTML = appData.themes
    .map(
      (theme) => `
      <article class="card">
        <div class="card-num">${escapeHtml(theme.number)}</div>
        <h3>${escapeHtml(theme.title)}</h3>
        <p>${escapeHtml(theme.description)}</p>
        <ul class="axis-list">
          ${theme.axes
            .map((axis, i) => `<li><strong>0${i + 1}</strong>${escapeHtml(axis)}</li>`)
            .join("")}
        </ul>
      </article>
    `
    )
    .join("");
}

function renderPremiereThemes() {
  const root = document.getElementById("premiere-theme-grid");
  root.innerHTML = appData.premiereThemes
    .map(
      (theme) => `
      <article class="card">
        <div class="card-num">${escapeHtml(theme.number)}</div>
        <h3>${escapeHtml(theme.title)}</h3>
        <p>${escapeHtml(theme.description)}</p>
        <ul class="axis-list">
          ${theme.axes
            .map((axis, i) => `<li><strong>0${i + 1}</strong>${escapeHtml(axis)}</li>`)
            .join("")}
        </ul>
      </article>
    `
    )
    .join("");
}

function renderWholeWorks() {
  const root = document.getElementById("whole-works");
  root.innerHTML = Object.values(appData.wholeWorks)
    .map(
      (level) => `
      <section class="works-level">
        <div class="works-level-header">
          <h3>${escapeHtml(level.label)}</h3>
          <span class="works-period">${escapeHtml(level.period)}</span>
        </div>
        <p class="works-note">${escapeHtml(level.note)}</p>
        <div class="works-columns">
          ${[
            ["literary", "Œuvres littéraires"],
            ["film", "Œuvres filmiques"],
          ]
            .map(
              ([key, label]) => `
            <div class="works-type">
              <h4>${label}</h4>
              <ol>
                ${level[key]
                  .map(
                    (work) => `
                  <li>
                    <strong>${escapeHtml(work.creator)}</strong>, <em>${escapeHtml(work.title)}</em> (${escapeHtml(work.year)})
                    ${work.note ? `<small>${escapeHtml(work.note)}</small>` : ""}
                  </li>
                `
                  )
                  .join("")}
              </ol>
            </div>
          `
            )
            .join("")}
        </div>
        <p class="works-source">
          Source officielle : <a class="sujet-link" href="${escapeHtml(level.source)}" target="_blank" rel="noopener noreferrer">${escapeHtml(level.sourceLabel)} ↗</a>
        </p>
      </section>
    `
    )
    .join("");
}

function renderThemeTabs() {
  const tabsContainer = document.getElementById("theme-tabs");
  tabsContainer.innerHTML =
    '<button class="tab active" data-theme="all" role="tab" aria-selected="true">Toutes les thématiques</button>';

  const themesForLevel = getAllThemes().filter(
    (t) => activeLevel === "all" || t.niveau === activeLevel
  );

  themesForLevel.forEach((theme) => {
    const btn = document.createElement("button");
    btn.className = "tab";
    btn.dataset.theme = theme.id;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", "false");
    const levelLabel = formatLevelLabel(theme.niveau);
    btn.textContent = `${levelLabel} • ${theme.title}`;
    tabsContainer.appendChild(btn);
  });
}

function renderIdeas() {
  const container = document.getElementById("ideas-list");
  const query = searchQuery.trim().toLowerCase();
  const allThemes = getAllThemes();

  const filtered = appData.ideas.filter((item) => {
    const levelOk = activeLevel === "all" || item.niveau === activeLevel;
    const themeOk = activeTheme === "all" || item.theme === activeTheme;
    if (!levelOk || !themeOk) return false;
    if (!query) return true;
    const theme = allThemes.find((t) => t.id === item.theme);
    const haystack = `${formatLevelLabel(item.niveau)} ${theme ? theme.title : ""} ${item.country} ${item.title} ${item.axis} ${item.question} ${item.hint}`.toLowerCase();
    return haystack.includes(query);
  });

  if (!filtered.length) {
    container.innerHTML = `<p>Aucune piste ne correspond à «\u00A0${escapeHtml(searchQuery)}\u00A0». Essaie un autre mot-clé ou réinitialise le filtre.</p>`;
    return;
  }

  container.innerHTML = filtered
    .map((idea) => {
      const theme = allThemes.find((t) => t.id === idea.theme);
      const levelLabel = formatLevelLabel(idea.niveau);
      return `
        <article class="sujet-card">
          <div class="sujet-meta">
            <span class="badge badge-country">${escapeHtml(levelLabel)}</span>
            <span class="badge badge-theme">${escapeHtml(theme ? theme.title : "")} • ${escapeHtml(idea.axis)}</span>
            <span class="badge badge-theme">${escapeHtml(idea.country)}</span>
          </div>
          <h3 class="sujet-title">${escapeHtml(idea.title)}</h3>
          <p class="sujet-question">«\u00A0${escapeHtml(idea.question)}\u00A0»</p>
          <p class="sujet-conseil">${escapeHtml(idea.hint)}</p>
        </article>
      `;
    })
    .join("");
}

function getSavedChecklist() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveChecklist(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderChecklist() {
  const container = document.getElementById("checklist-container");
  const saved = getSavedChecklist();

  container.innerHTML = appData.checklist
    .map((item, index) => {
      const checked = saved.includes(index);
      return `
        <label class="check-item ${checked ? "done" : ""}" for="chk-${index}">
          <input id="chk-${index}" type="checkbox" data-index="${index}" ${checked ? "checked" : ""} />
          <span>${escapeHtml(item)}</span>
        </label>
      `;
    })
    .join("");

  updateChecklistCount();
}

function updateChecklistCount() {
  const total = appData.checklist.length;
  const saved = getSavedChecklist();
  document.getElementById("checklist-count").textContent = `${saved.length} / ${total}`;
}

function bindEvents() {
  document.getElementById("level-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;

    document.querySelectorAll("#level-tabs .tab").forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");

    activeLevel = btn.dataset.level;
    activeTheme = "all";
    renderThemeTabs();
    renderIdeas();
  });

  document.getElementById("theme-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;

    document.querySelectorAll("#theme-tabs .tab").forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-selected", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-selected", "true");

    activeTheme = btn.dataset.theme;
    renderIdeas();
  });

  document.getElementById("search-input").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderIdeas();
  });

  document.getElementById("checklist-container").addEventListener("change", (e) => {
    const input = e.target;
    if (input.type !== "checkbox") return;

    const index = Number(input.dataset.index);
    const saved = new Set(getSavedChecklist());
    if (input.checked) {
      saved.add(index);
    } else {
      saved.delete(index);
    }
    saveChecklist(Array.from(saved));
    input.closest(".check-item").classList.toggle("done", input.checked);
    updateChecklistCount();
  });

  document.getElementById("reset-checklist").addEventListener("click", () => {
    localStorage.removeItem(STORAGE_KEY);
    renderChecklist();
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

init();
