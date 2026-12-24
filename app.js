const DATA_URL = "data/guide.json";
const STORAGE_KEY = "llce_terminal_dossier_checklist_v2";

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
    '<button class="tab active" data-theme="all" aria-pressed="true">Toutes les thématiques</button>';

  const themesForLevel = getAllThemes().filter(
    (t) => activeLevel === "all" || t.niveau === activeLevel
  );

  themesForLevel.forEach((theme) => {
    const btn = document.createElement("button");
    btn.className = "tab";
    btn.dataset.theme = theme.id;
    btn.setAttribute("aria-pressed", "false");
    const levelLabel = formatLevelLabel(theme.niveau);
    btn.textContent = `${levelLabel} • ${theme.title}`;
    tabsContainer.appendChild(btn);
  });
}

function renderIdeas() {
  const container = document.getElementById("ideas-list");
  const normalizeSearch = (value) => String(value).normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
  const query = normalizeSearch(searchQuery.trim());
  let visibleIdeaCount = 0;
  const allThemes = getAllThemes();

  const visibleThemes = allThemes.filter((theme) => {
    const levelOk = activeLevel === "all" || theme.niveau === activeLevel;
    const themeOk = activeTheme === "all" || theme.id === activeTheme;
    return levelOk && themeOk;
  });

  const blocksHtml = visibleThemes
    .map((theme) => {
      const ideasForTheme = appData.ideas.filter((item) => {
        if (item.theme !== theme.id) return false;
        if (!query) return true;
        const searchableText = `${formatLevelLabel(item.niveau)} ${theme.title} ${item.country} ${item.title} ${item.axis} ${item.question} ${item.hint} ${(item.keywords || []).join(" ")}`;
        return normalizeSearch(searchableText).includes(query);
      });

      if (!ideasForTheme.length) return "";
      visibleIdeaCount += ideasForTheme.length;

      const levelLabel = formatLevelLabel(theme.niveau);

      return `
        <div class="theme-block">
          <div class="theme-header">
            <h3>${escapeHtml(levelLabel)} — ${escapeHtml(theme.title)}</h3>
            <p>${escapeHtml(theme.description)}</p>
          </div>
          <div class="sujets-grid">
            ${ideasForTheme
              .map(
                (idea) => `
              <article class="sujet-card">
                <div class="sujet-meta">
                  <span class="badge badge-country">${escapeHtml(idea.axis)}</span>
                  <span class="badge badge-theme">${escapeHtml(idea.country)}</span>
                </div>
                <h4 class="sujet-title">${escapeHtml(idea.title)}</h4>
                <p class="sujet-question">«\u00A0${escapeHtml(idea.question)}\u00A0»</p>
                <p class="sujet-conseil">${escapeHtml(idea.hint)}</p>
                ${(idea.keywords && idea.keywords.length) ? `<p class="sujet-keywords"><strong>Keywords:</strong> ${idea.keywords.map((keyword) => `<span class="keyword-chip">${escapeHtml(keyword)}</span>`).join(" ")}</p>` : ""}
              </article>
            `
              )
              .join("")}
          </div>
        </div>
      `;
    })
    .filter(Boolean)
    .join("");

  const countLabel = visibleIdeaCount === 1 ? "piste affichée" : "pistes affichées";
  document.getElementById("results-count").textContent = `${visibleIdeaCount} ${countLabel}`;

  if (!blocksHtml) {
    container.innerHTML = `<p>Aucune piste ne correspond à «\u00A0${escapeHtml(searchQuery)}\u00A0». Essaie un autre mot-clé ou réinitialise le filtre.</p>`;
    return;
  }

  container.innerHTML = blocksHtml;
}

function getSavedChecklist() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveChecklist(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Impossible d’enregistrer la checklist dans le stockage local.", error);
  }
}

function renderChecklist() {
  const container = document.getElementById("checklist-container");
  const saved = getSavedChecklist();

  container.innerHTML = appData.checklist
    .map((item) => {
      const checked = Boolean(saved[item.id]);
      return `
        <label class="check-item ${checked ? "done" : ""}" for="chk-${item.id}">
          <input id="chk-${item.id}" type="checkbox" data-id="${item.id}" ${checked ? "checked" : ""} />
          <div>
            <strong>${escapeHtml(item.titre)}</strong>
            <span>${escapeHtml(item.texte)}</span>
          </div>
        </label>
      `;
    })
    .join("");

  updateChecklistCount();
}

function updateChecklistCount() {
  const total = appData.checklist.length;
  const saved = getSavedChecklist();
  const done = appData.checklist.filter((item) => saved[item.id]).length;
  document.getElementById("checklist-count").textContent = `${done} / ${total}`;
}

function bindEvents() {
  document.getElementById("level-tabs").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (!btn) return;

    document.querySelectorAll("#level-tabs .tab").forEach((t) => {
      t.classList.remove("active");
      t.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");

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
      t.setAttribute("aria-pressed", "false");
    });
    btn.classList.add("active");
    btn.setAttribute("aria-pressed", "true");

    activeTheme = btn.dataset.theme;
    renderIdeas();
  });

  document.getElementById("reset-filters").addEventListener("click", () => {
    activeLevel = "all";
    activeTheme = "all";
    searchQuery = "";
    document.getElementById("search-input").value = "";
    document.querySelectorAll("#level-tabs .tab").forEach((button) => {
      const active = button.dataset.level === "all";
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    renderThemeTabs();
    renderIdeas();
  });

  document.getElementById("search-input").addEventListener("input", (e) => {
    searchQuery = e.target.value;
    renderIdeas();
  });

  document.getElementById("checklist-container").addEventListener("change", (e) => {
    const input = e.target;
    if (input.type !== "checkbox") return;
    const saved = getSavedChecklist();
    saved[input.dataset.id] = input.checked;
    saveChecklist(saved);
    input.closest(".check-item").classList.toggle("done", input.checked);
    updateChecklistCount();
  });

  document.getElementById("reset-checklist").addEventListener("click", () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      console.warn("Impossible de supprimer la checklist du stockage local.", error);
    }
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
