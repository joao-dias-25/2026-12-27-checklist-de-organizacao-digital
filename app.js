const STORAGE_KEY = "organizacao-digital-v1";
const defaultCategories = ["Arquivos", "Contas", "Segurança"];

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

let storageReadable = true;
let state = loadState();
let activeCategory = "Todos";
let editingReminderId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return { ...structuredClone(defaultState), categories: [...defaultCategories] };
    const saved = JSON.parse(raw);
    if (!Array.isArray(saved?.items) || !Array.isArray(saved?.reminders) ||
        (saved.categories !== undefined && !Array.isArray(saved.categories))) {
      throw new Error("Formato de dados inválido.");
    }
    return {
      ...saved,
      categories: [...new Set([...defaultCategories, ...(saved.categories || []),
        ...saved.items.map((item) => item.category).filter((category) => typeof category === "string")])],
    };
  } catch (error) {
    storageReadable = false;
    console.error("Não foi possível carregar os dados locais.", error);
    alert("Não foi possível carregar os dados guardados. As alterações desta sessão não serão salvas, para proteger os dados existentes.");
    return { ...structuredClone(defaultState), categories: [...defaultCategories] };
  }
}

function saveState() {
  if (!storageReadable) return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Não foi possível salvar os dados locais.", error);
    alert("Não foi possível salvar os dados neste navegador. As alterações poderão ser perdidas ao sair da página.");
  }
}

function uid(prefix = "") {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function escapeHtml(value) {
  const node = document.createElement("div");
  node.textContent = String(value);
  return node.innerHTML.replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function formatDate(dateString) {
  if (!dateString) return "Sem data";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "short", year: "numeric" }).format(new Date(`${dateString}T12:00:00`));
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
  const categories = ["Todos", ...state.categories];
  document.getElementById("categoryFilters").innerHTML = categories.map((category) => `
    <button class="filter-button ${activeCategory === category ? "active" : ""}" type="button" data-category="${escapeHtml(category)}">
      ${escapeHtml(category)}
    </button>
  `).join("");
}

function renderChecklist() {
  renderProgress();
  renderFilters();

  const categories = activeCategory === "Todos"
    ? state.categories
    : [activeCategory];

  const grid = document.getElementById("checklistGrid");
  const visibleCategories = categories.map((category) => {
    const items = state.items.filter((item) => item.category === category);
    return `
      <section class="category-section" data-category="${escapeHtml(category)}">
        <header class="category-header">
          <div class="category-title"><span class="category-dot"></span>${escapeHtml(category)}</div>
          <span class="category-count">${items.filter((item) => item.done).length}/${items.length}</span>
        </header>
        <ul class="item-list">
          ${items.map((item) => `
            <li class="check-item">
              <input id="item-${escapeHtml(item.id)}" type="checkbox" ${item.done ? "checked" : ""} data-toggle="${escapeHtml(item.id)}" aria-label="${item.done ? "Marcar como pendente" : "Marcar como concluído"}: ${escapeHtml(item.title)}" />
              <label class="check-control" for="item-${escapeHtml(item.id)}"></label>
              <span class="item-title">${escapeHtml(item.title)}</span>
              <button class="delete-button" type="button" data-delete-item="${escapeHtml(item.id)}" aria-label="Excluir ${escapeHtml(item.title)}">×</button>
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
          <span class="recurrence-tag">${reminder.recurrence === "Personalizada" ? `A cada ${escapeHtml(reminder.intervalDays)} dias` : escapeHtml(reminder.recurrence)}</span>
          <h3>${escapeHtml(reminder.title)}</h3>
        </div>
        <div class="reminder-actions">
          <button class="edit-button" type="button" data-edit-reminder="${escapeHtml(reminder.id)}" aria-label="Editar ${escapeHtml(reminder.title)}">Editar</button>
          <button class="delete-button" type="button" data-delete-reminder="${escapeHtml(reminder.id)}" aria-label="Excluir ${escapeHtml(reminder.title)}">×</button>
        </div>
      </div>
      <div class="reminder-meta">
        <button class="reminder-complete" type="button" data-toggle-reminder="${escapeHtml(reminder.id)}" aria-label="${reminder.done ? "Reabrir" : "Concluir"} ${escapeHtml(reminder.title)}">${reminder.done ? "Reabrir" : "Concluir"}</button>
        <span>${reminder.done ? "Concluído" : `Próxima vez: ${escapeHtml(formatDate(reminder.date))}`}</span>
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
  const form = document.querySelector(`#${id} form`);
  form?.reset();
  form?.querySelectorAll("input").forEach((input) => input.setCustomValidity(""));
}

function setReminderRecurrenceFields() {
  const form = document.getElementById("reminderForm");
  const custom = form.elements.recurrence.value === "Personalizada";
  document.getElementById("customIntervalLabel").classList.toggle("hidden", !custom);
  form.elements.intervalDays.required = custom;
  form.elements.intervalDays.disabled = !custom;
}

function openReminderModal(reminder = null) {
  const form = document.getElementById("reminderForm");
  form.reset();
  editingReminderId = reminder?.id || null;
  document.getElementById("reminderModalTitle").textContent = reminder ? "Editar lembrete" : "Novo lembrete";
  document.getElementById("saveReminderButton").textContent = reminder ? "Salvar" : "Adicionar";
  form.elements.title.value = reminder?.title || "";
  form.elements.recurrence.value = reminder?.recurrence || "Semanal";
  form.elements.intervalDays.value = reminder?.intervalDays || 30;
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  form.elements.date.value = reminder?.date || localToday;
  setReminderRecurrenceFields();
  openModal("reminderModal");
}

document.getElementById("addItemButton").addEventListener("click", () => {
  const select = document.querySelector("#itemForm select[name='category']");
  select.innerHTML = state.categories.map((category) => `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`).join("");
  if (activeCategory !== "Todos") select.value = activeCategory;
  openModal("itemModal");
});
document.getElementById("addCategoryButton").addEventListener("click", () => openModal("categoryModal"));
document.getElementById("addReminderButton").addEventListener("click", () => {
  openReminderModal();
});
document.querySelector("#reminderForm select[name='recurrence']").addEventListener("change", setReminderRecurrenceFields);

document.querySelectorAll(".modal input").forEach((input) => {
  input.addEventListener("input", () => input.setCustomValidity(""));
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
  if (!form.get("title").trim()) {
    event.currentTarget.elements.title.setCustomValidity("Informe um título.");
    event.currentTarget.elements.title.reportValidity();
    return;
  }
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

document.getElementById("categoryForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const input = event.currentTarget.elements.namedItem("name");
  const name = input.value.trim();
  if (!name || ["Todos", ...state.categories].some((category) => category.localeCompare(name, "pt-BR", { sensitivity: "base" }) === 0)) {
    input.setCustomValidity(name ? "Esta categoria já existe ou é reservada." : "Informe um nome.");
    input.reportValidity();
    return;
  }
  state.categories.push(name);
  activeCategory = name;
  saveState();
  closeModal("categoryModal");
  renderChecklist();
});

document.getElementById("reminderForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const title = form.get("title").trim();
  if (!title) {
    event.currentTarget.elements.title.setCustomValidity("Informe um título.");
    event.currentTarget.elements.title.reportValidity();
    return;
  }
  const existing = state.reminders.find((entry) => entry.id === editingReminderId);
  const reminder = {
    id: existing?.id || uid("r"),
    title,
    recurrence: form.get("recurrence"),
    date: form.get("date"),
    intervalDays: Number(form.get("intervalDays")),
    anchorDay: existing?.date === form.get("date") && existing?.anchorDay
      ? existing.anchorDay : Number(form.get("date").split("-")[2]),
    done: existing?.done || false,
  };
  try {
    nextReminderDate(reminder.date, reminder.recurrence, reminder.intervalDays, reminder.anchorDay);
  } catch (error) {
    alert(error.message);
    return;
  }
  if (existing) Object.assign(existing, reminder);
  else state.reminders.push(reminder);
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
  const edit = event.target.closest("[data-edit-reminder]");
  if (edit) {
    const reminder = state.reminders.find((entry) => entry.id === edit.dataset.editReminder);
    if (reminder) openReminderModal(reminder);
    return;
  }
  const toggle = event.target.closest("[data-toggle-reminder]");
  if (toggle) {
    const reminder = state.reminders.find((entry) => entry.id === toggle.dataset.toggleReminder);
    if (reminder?.done) {
      reminder.done = false;
    } else if (reminder) {
      try {
        const anchorDay = reminder.anchorDay || Number(reminder.date.split("-")[2]);
        reminder.date = nextReminderDate(reminder.date, reminder.recurrence, reminder.intervalDays, anchorDay);
        reminder.anchorDay = anchorDay;
      } catch (error) {
        alert(error.message);
        return;
      }
    }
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
    closeModal("categoryModal");
    closeModal("reminderModal");
  }
});

renderDate();
renderChecklist();
renderReminders();
