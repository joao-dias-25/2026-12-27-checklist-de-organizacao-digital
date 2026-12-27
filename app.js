const STORAGE_KEY = "organizacao-digital-v1";

const defaultState = {
  items: [
    { id: "1", title: "Organizar fotos e vídeos", category: "Arquivos", done: false },
    { id: "2", title: "Limpar downloads", category: "Arquivos", done: false },
    { id: "3", title: "Fazer backup em nuvem", category: "Arquivos", done: false },
    { id: "4", title: "Atualizar dados bancários", category: "Contas", done: false },
    { id: "5", title: "Cancelar assinaturas antigas", category: "Contas", done: false },
    { id: "6", title: "Listar assinaturas digitais", category: "Contas", done: false },
    { id: "7", title: "Trocar senhas antigas", category: "Segurança", done: false },
    { id: "8", title: "Ativar autenticação em dois fatores", category: "Segurança", done: false },
  ],
  reminders: [
    { id: "r1", title: "Backup das fotos", recurrence: "Mensal", date: "2026-12-30", done: false },
  ],
};

let state = loadState();
let activeCategory = "Todos";

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved?.items && saved?.reminders ? saved : structuredClone(defaultState);
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function uid(prefix = "") {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function escapeHtml(value) {
  const node = document.createElement("div");
  node.textContent = value;
  return node.innerHTML;
}

function formatDate(dateString) {
  if (!dateString) return "Sem data";
  const [year, month, day] = dateString.split("-").map(Number);
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short" }).format(new Date(year, month - 1, day));
}

function renderDate() {
  document.getElementById("currentDate").textContent = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());
}

function renderProgress() {
  const total = state.items.length;
  const done = state.items.filter((item) => item.done).length;
  const percent = total ? Math.round((done / total) * 100) : 0;
  document.getElementById("progressPercent").textContent = `${percent}%`;
  document.getElementById("progressBar").style.width = `${percent}%`;
  document.getElementById("progressText").textContent = total
    ? `${done} de ${total} itens concluídos`
    : "Adicione o primeiro item.";
}

function renderFilters() {
  const categories = ["Todos", "Arquivos", "Contas", "Segurança"];
  document.getElementById("categoryFilters").innerHTML = categories.map((category) => `
    <button class="filter-button ${activeCategory === category ? "active" : ""}" type="button" data-category="${category}">
      ${category}
    </button>
  `).join("");
}

function renderChecklist() {
  renderProgress();
  renderFilters();

  const categories = activeCategory === "Todos"
    ? ["Arquivos", "Contas", "Segurança"]
    : [activeCategory];

  const grid = document.getElementById("checklistGrid");
  const visibleCategories = categories.map((category) => {
    const items = state.items.filter((item) => item.category === category);
    return `
      <section class="category-section" data-category="${category}">
        <header class="category-header">
          <div class="category-title"><span class="category-dot"></span>${category}</div>
          <span class="category-count">${items.filter((item) => item.done).length}/${items.length}</span>
        </header>
        <ul class="item-list">
          ${items.map((item) => `
            <li class="check-item">
              <input id="item-${item.id}" type="checkbox" ${item.done ? "checked" : ""} data-toggle="${item.id}" />
              <label class="check-control" for="item-${item.id}" aria-label="${item.done ? "Marcar como pendente" : "Marcar como concluído"}"></label>
              <span class="item-title">${escapeHtml(item.title)}</span>
              <button class="delete-button" type="button" data-delete-item="${item.id}" aria-label="Excluir ${escapeHtml(item.title)}">×</button>
            </li>
          `).join("")}
        </ul>
      </section>
    `;
  }).join("");

  grid.innerHTML = visibleCategories || '<div class="empty-state"><p>Nenhum item encontrado.</p></div>';
}

function renderReminders() {
  const grid = document.getElementById("reminderGrid");
  if (!state.reminders.length) {
    grid.innerHTML = '<div class="empty-state"><p>Nenhum lembrete criado.</p></div>';
    return;
  }

  grid.innerHTML = state.reminders.map((reminder) => `
    <article class="reminder-card ${reminder.done ? "done" : ""}">
      <div class="reminder-card-top">
        <div>
          <span class="recurrence-tag">${reminder.recurrence}</span>
          <h3>${escapeHtml(reminder.title)}</h3>
        </div>
        <button class="delete-button" type="button" data-delete-reminder="${reminder.id}" aria-label="Excluir lembrete">×</button>
      </div>
      <div class="reminder-meta">
        <button class="check-control" type="button" data-toggle-reminder="${reminder.id}" aria-label="${reminder.done ? "Reabrir lembrete" : "Concluir lembrete"}" style="${reminder.done ? "border-color:var(--green);background:var(--green)" : ""}"></button>
        <span>${reminder.done ? "Concluído" : `Próxima vez: ${formatDate(reminder.date)}`}</span>
      </div>
    </article>
  `).join("");
}

function openModal(id) {
  document.getElementById(id).classList.remove("hidden");
  document.querySelector(`#${id} input, #${id} select`)?.focus();
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
  document.querySelector(`#${id} form`)?.reset();
}

document.getElementById("addItemButton").addEventListener("click", () => openModal("itemModal"));
document.getElementById("addReminderButton").addEventListener("click", () => {
  const dateInput = document.querySelector("#reminderForm input[name='date']");
  dateInput.value = new Date().toISOString().slice(0, 10);
  openModal("reminderModal");
});

document.querySelectorAll("[data-close]").forEach((button) => {
  button.addEventListener("click", () => closeModal(button.dataset.close));
});

document.querySelectorAll(".modal-backdrop").forEach((backdrop) => {
  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop) closeModal(backdrop.id);
  });
});

document.getElementById("itemForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  state.items.push({
    id: uid("i"),
    title: form.get("title").trim(),
    category: form.get("category"),
    done: false,
  });
  saveState();
  closeModal("itemModal");
  renderChecklist();
});

document.getElementById("reminderForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  state.reminders.push({
    id: uid("r"),
    title: form.get("title").trim(),
    recurrence: form.get("recurrence"),
    date: form.get("date"),
    done: false,
  });
  saveState();
  closeModal("reminderModal");
  renderReminders();
});

document.getElementById("categoryFilters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  activeCategory = button.dataset.category;
  renderChecklist();
});

document.getElementById("checklistGrid").addEventListener("change", (event) => {
  if (!event.target.matches("[data-toggle]")) return;
  const item = state.items.find((entry) => entry.id === event.target.dataset.toggle);
  if (item) item.done = event.target.checked;
  saveState();
  renderChecklist();
});

document.getElementById("checklistGrid").addEventListener("click", (event) => {
  const button = event.target.closest("[data-delete-item]");
  if (!button) return;
  state.items = state.items.filter((item) => item.id !== button.dataset.deleteItem);
  saveState();
  renderChecklist();
});

document.getElementById("reminderGrid").addEventListener("click", (event) => {
  const toggle = event.target.closest("[data-toggle-reminder]");
  if (toggle) {
    const reminder = state.reminders.find((entry) => entry.id === toggle.dataset.toggleReminder);
    if (reminder) reminder.done = !reminder.done;
  }

  const remove = event.target.closest("[data-delete-reminder]");
  if (remove) {
    state.reminders = state.reminders.filter((entry) => entry.id !== remove.dataset.deleteReminder);
  }

  if (toggle || remove) {
    saveState();
    renderReminders();
  }
});

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll("[data-view]").forEach((item) => item.classList.remove("active"));
    button.classList.add("active");
    const reminders = button.dataset.view === "reminders";
    document.getElementById("checklistView").classList.toggle("hidden", reminders);
    document.getElementById("remindersView").classList.toggle("hidden", !reminders);
  });
});

document.getElementById("menuButton").addEventListener("click", () => {
  document.querySelector(".nav-item.active")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal("itemModal");
    closeModal("reminderModal");
  }
});

renderDate();
renderChecklist();
renderReminders();
