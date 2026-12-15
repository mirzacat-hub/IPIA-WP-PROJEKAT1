// ======= Kanban ploca =======
const STORAGE_KEY = "ipiKanbanBoard";
const STATUSES = ["todo", "progress", "done"];

const modal = document.getElementById("taskModal");
const taskInput = document.getElementById("taskInput");
const clearModal = document.getElementById("clearModal");

const DEFAULT_STATE = {
  todo: [],
  progress: [],
  done: []
};

let state = loadState();

function loadState() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (raw && STATUSES.every(s => Array.isArray(raw[s]))) return raw;
  } catch (e) { /* neispravni podaci - krecemo ispocetka */ }
  return structuredClone(DEFAULT_STATE);
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

// Procitaj stanje iz DOM-a (nakon drag & drop) i snimi
function syncStateFromDom() {
  STATUSES.forEach(status => {
    const list = document.querySelector(`[data-status="${status}"] .taskList`);
    state[status] = [...list.querySelectorAll(".task")].map(t => t.dataset.text);
  });
  saveState();
  updateCounts();
}

function updateCounts() {
  STATUSES.forEach(status => {
    document.querySelector(`[data-status="${status}"] .count`).textContent = "(" + state[status].length + ")";
  });
}

function createTask(text) {
  const task = document.createElement("div");
  task.className = "task";
  task.dataset.text = text;
  task.draggable = true;

  const label = document.createElement("span");
  label.textContent = text;
  task.appendChild(label);

  const del = document.createElement("button");
  del.type = "button";
  del.className = "del";
  del.textContent = "\u2715";
  del.setAttribute("aria-label", "Obriši zadatak");
  del.addEventListener("click", () => { task.remove(); syncStateFromDom(); });
  task.appendChild(del);

  task.addEventListener("dragstart", e => {
    task.classList.add("dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", text); // Firefox zahtijeva podatke
  });
  task.addEventListener("dragend", () => {
    task.classList.remove("dragging");
    document.querySelectorAll(".taskList.over").forEach(l => l.classList.remove("over"));
    syncStateFromDom();
  });
  return task;
}

function render() {
  STATUSES.forEach(status => {
    const list = document.querySelector(`[data-status="${status}"] .taskList`);
    list.innerHTML = "";
    state[status].forEach(text => list.appendChild(createTask(text)));
  });
  updateCounts();
}

// ----- Dodavanje zadatka -----
function openModal(m) { m.style.display = "block"; }
function closeModal(m) { m.style.display = "none"; }

function addTaskFromModal() {
  const text = taskInput.value.trim();
  if (text === "") { taskInput.focus(); return; }
  state.todo.push(text);
  saveState();
  render();
  closeModal(modal);
}

document.getElementById("addTaskBtn").addEventListener("click", () => {
  taskInput.value = "";
  openModal(modal);
  taskInput.focus();
});
document.getElementById("modalAdd").addEventListener("click", addTaskFromModal);
document.getElementById("modalCancel").addEventListener("click", () => closeModal(modal));
taskInput.addEventListener("keydown", e => {
  if (e.key === "Enter") addTaskFromModal();
  if (e.key === "Escape") closeModal(modal);
});

// ----- Drag & drop (uz mjesto spustanja unutar kolone) -----
function getElementAfter(list, y) {
  const others = [...list.querySelectorAll(".task:not(.dragging)")];
  let closest = { offset: Number.NEGATIVE_INFINITY, element: null };
  others.forEach(child => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) closest = { offset, element: child };
  });
  return closest.element;
}

document.querySelectorAll(".taskList").forEach(list => {
  list.addEventListener("dragover", e => {
    e.preventDefault();
    const dragging = document.querySelector(".dragging");
    if (!dragging) return;
    list.classList.add("over");
    const after = getElementAfter(list, e.clientY);
    if (after) list.insertBefore(dragging, after);
    else list.appendChild(dragging);
  });
  list.addEventListener("dragleave", () => list.classList.remove("over"));
  list.addEventListener("drop", e => e.preventDefault());
});

// ----- Ocisti plocu -----
document.getElementById("clearBoardBtn").addEventListener("click", () => openModal(clearModal));
document.getElementById("clearYes").addEventListener("click", () => {
  state = structuredClone(DEFAULT_STATE);
  saveState();
  render();
  closeModal(clearModal);
});
document.getElementById("clearNo").addEventListener("click", () => closeModal(clearModal));

// Zatvori klikom van modala
window.addEventListener("click", e => {
  if (e.target === clearModal) closeModal(clearModal);
  if (e.target === modal) closeModal(modal);
});
window.addEventListener("keydown", e => {
  if (e.key === "Escape") { closeModal(clearModal); closeModal(modal); }
});

// ----- Izvoz: ploca se crta na canvas (bez vanjskih biblioteka) -----
const COL_NAMES = { todo: "To Do", progress: "In Progress", done: "Done" };
const COL_COLORS = { todo: "#c30f10", progress: "#e08a00", done: "#2e8b57" };

function boardCanvas() {
  const W = 900, pad = 20, gap = 16, colW = (W - 2 * pad - 2 * gap) / 3;
  const font = "bold 14px 'Segoe UI', Arial, sans-serif";
  const probe = document.createElement("canvas").getContext("2d");
  probe.font = font;

  const layout = STATUSES.map(st => state[st].map(text => IPI.wrapText(probe, text, colW - 36)));
  const heights = layout.map(col => 60 + col.reduce((sum, lines) => sum + lines.length * 18 + 28, 0));
  const H = Math.max(300, Math.max(...heights) + 2 * pad);

  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);

  STATUSES.forEach((st, i) => {
    const x = pad + i * (colW + gap);
    ctx.fillStyle = "#f0f0f0";
    IPI.roundRect(ctx, x, pad, colW, H - 2 * pad, 8);
    ctx.fill();
    ctx.fillStyle = COL_COLORS[st];
    ctx.fillRect(x, pad, colW, 5);

    ctx.fillStyle = "#484645";
    ctx.font = "bold 17px 'Segoe UI', Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(COL_NAMES[st] + " (" + state[st].length + ")", x + colW / 2, pad + 32);

    ctx.textAlign = "left";
    ctx.font = font;
    let y = pad + 50;
    layout[i].forEach(lines => {
      const h = lines.length * 18 + 18;
      ctx.fillStyle = "#fff7a8";
      IPI.roundRect(ctx, x + 10, y, colW - 20, h, 6);
      ctx.fill();
      ctx.fillStyle = "#333";
      lines.forEach((line, k) => ctx.fillText(line, x + 18, y + 22 + k * 18));
      y += h + 10;
    });
  });
  return c;
}

function boardText() {
  return STATUSES.map(st => COL_NAMES[st] + ":\n" + (state[st].length ? state[st].map(t => "- " + t).join("\n") : "(prazno)")).join("\n\n");
}

document.getElementById("saveBoardBtn").addEventListener("click", () => IPI.png(boardCanvas(), "kanban_ploca.png"));
document.getElementById("pdfBtn").addEventListener("click", () => IPI.pdf(boardCanvas(), "kanban_ploca.pdf", "IPI Akademija - Kanban ploca"));
document.getElementById("mailBtn").addEventListener("click", () => IPI.mail({
  subject: "Moja Kanban ploča",
  body: "Pozdrav,\n\nstanje moje Kanban ploče:\n\n" + boardText() + "\n"
}));

render();
