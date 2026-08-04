/**
 * script.js – Task List App
 *
 * Responsibilities:
 *  - CRUD operations: Create, Read, Update, Delete tasks
 *  - Toggle task completion (Active / Completed)
 *  - Filter tasks: All | Active | Completed
 *  - Persist tasks to localStorage
 *  - Render / update the UI reactively
 */

"use strict";

/* ============================================================
   1. STATE
   ============================================================ */

/**
 * @typedef {{ id: string, text: string, completed: boolean, createdAt: number }} Task
 */

/** @type {Task[]} */
let tasks = [];

/** @type {"all" | "active" | "completed"} */
let currentFilter = "all";

/** ID of the task currently being edited (null when modal is closed) */
let editingTaskId = null;

/* ============================================================
   2. DOM REFERENCES
   ============================================================ */
const taskForm          = document.getElementById("task-form");
const taskInput         = document.getElementById("task-input");
const formError         = document.getElementById("form-error");
const taskList          = document.getElementById("task-list");
const emptyState        = document.getElementById("empty-state");
const emptyMessage      = document.getElementById("empty-message");
const taskCount         = document.getElementById("task-count");
const clearCompletedBtn = document.getElementById("clear-completed-btn");
const filterBtns        = document.querySelectorAll(".filter-btn");

// Modal elements
const editModal   = document.getElementById("edit-modal");
const editInput   = document.getElementById("edit-input");
const editError   = document.getElementById("edit-error");
const modalCancel = document.getElementById("modal-cancel");
const modalSave   = document.getElementById("modal-save");

/* ============================================================
   3. PERSISTENCE HELPERS
   ============================================================ */

const STORAGE_KEY = "tasklist_tasks";

/** Load tasks from localStorage. Returns empty array if nothing stored. */
function loadTasks() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

/** Persist current tasks array to localStorage. */
function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

/* ============================================================
   4. TASK UTILITIES
   ============================================================ */

/**
 * Generate a simple unique ID (timestamp + random suffix).
 * @returns {string}
 */
function generateId() {
  return `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Filter the tasks array based on the current filter tab.
 * @returns {Task[]}
 */
function getFilteredTasks() {
  if (currentFilter === "active")    return tasks.filter(t => !t.completed);
  if (currentFilter === "completed") return tasks.filter(t =>  t.completed);
  return tasks; // "all"
}

/* ============================================================
   5. RENDER
   ============================================================ */

/**
 * Re-render the whole task list and update all summary UI.
 * Called after every state change.
 */
function render() {
  const filtered = getFilteredTasks();

  // ── Clear list ──
  taskList.innerHTML = "";

  // ── Empty state ──
  if (filtered.length === 0) {
    emptyState.classList.remove("hidden");
    emptyState.classList.add("flex");

    const messages = {
      all:       "No tasks yet. Add one above!",
      active:    "No active tasks. Great job!",
      completed: "No completed tasks yet.",
    };
    emptyMessage.textContent = messages[currentFilter];
  } else {
    emptyState.classList.add("hidden");
    emptyState.classList.remove("flex");
    filtered.forEach(task => taskList.appendChild(createTaskElement(task)));
  }

  // ── Footer summary ──
  const activeCount = tasks.filter(t => !t.completed).length;
  taskCount.textContent = `${activeCount} task${activeCount !== 1 ? "s" : ""} left`;

  const hasCompleted = tasks.some(t => t.completed);
  clearCompletedBtn.classList.toggle("hidden", !hasCompleted);
}

/**
 * Build and return a <li> DOM element for a given task.
 * @param {Task} task
 * @returns {HTMLLIElement}
 */
function createTaskElement(task) {
  const li = document.createElement("li");
  li.className = `task-item task-enter ${task.completed ? "is-completed" : ""}`;
  li.dataset.id = task.id;

  li.innerHTML = `
    <!-- Toggle checkbox -->
    <input
      type="checkbox"
      class="task-checkbox"
      ${task.completed ? "checked" : ""}
      aria-label="Mark task as ${task.completed ? "active" : "completed"}"
    />

    <!-- Task label -->
    <span class="task-text">${escapeHtml(task.text)}</span>

    <!-- Action buttons -->
    <div class="task-actions" role="group" aria-label="Task actions">
      <!-- Edit -->
      <button class="btn-icon btn-edit" data-action="edit" aria-label="Edit task">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"
             aria-hidden="true">
          <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
        </svg>
      </button>

      <!-- Delete -->
      <button class="btn-icon btn-delete" data-action="delete" aria-label="Delete task">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"
             aria-hidden="true">
          <polyline points="3 6 5 6 21 6"/>
          <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
          <path d="M10 11v6M14 11v6"/>
          <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
        </svg>
      </button>
    </div>
  `;

  return li;
}

/**
 * Escape user-supplied text to prevent XSS when injecting via innerHTML.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/* ============================================================
   6. CRUD OPERATIONS
   ============================================================ */

/**
 * Add a new task to the list.
 * @param {string} text
 */
function addTask(text) {
  const trimmed = text.trim();
  if (!trimmed) return;

  /** @type {Task} */
  const newTask = {
    id:        generateId(),
    text:      trimmed,
    completed: false,
    createdAt: Date.now(),
  };

  tasks.unshift(newTask); // newest first
  saveTasks();
  render();
}

/**
 * Toggle the completed state of a task by its ID.
 * @param {string} id
 */
function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.completed = !task.completed;
  saveTasks();
  render();
}

/**
 * Delete a task by its ID.
 * @param {string} id
 */
function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  render();
}

/**
 * Update the text of a task by its ID.
 * @param {string} id
 * @param {string} newText
 */
function updateTask(id, newText) {
  const trimmed = newText.trim();
  if (!trimmed) return;

  const task = tasks.find(t => t.id === id);
  if (!task) return;

  task.text = trimmed;
  saveTasks();
  render();
}

/**
 * Remove all tasks that are marked as completed.
 */
function clearCompleted() {
  tasks = tasks.filter(t => !t.completed);
  saveTasks();
  render();
}

/* ============================================================
   7. MODAL HELPERS
   ============================================================ */

/**
 * Open the edit modal pre-filled with the task's current text.
 * @param {string} id
 */
function openEditModal(id) {
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  editingTaskId   = id;
  editInput.value = task.text;
  hideError(editError);

  editModal.classList.remove("hidden");
  editInput.focus();
  editInput.select();
}

/** Close the edit modal and reset state. */
function closeEditModal() {
  editModal.classList.add("hidden");
  editingTaskId   = null;
  editInput.value = "";
  hideError(editError);
}

/* ============================================================
   8. VALIDATION HELPERS
   ============================================================ */

/**
 * Show an inline error message.
 * @param {HTMLElement} el
 * @param {string} msg
 */
function showError(el, msg) {
  el.textContent = msg;
  el.classList.remove("hidden");
}

/** Hide an inline error message. */
function hideError(el) {
  el.textContent = "";
  el.classList.add("hidden");
}

/* ============================================================
   9. FILTER
   ============================================================ */

/**
 * Update the active filter and refresh the UI.
 * @param {"all" | "active" | "completed"} filter
 */
function setFilter(filter) {
  currentFilter = filter;

  // Update active tab styling
  filterBtns.forEach(btn => {
    const isActive = btn.dataset.filter === filter;
    btn.classList.toggle("active-filter", isActive);
  });

  render();
}

/* ============================================================
   10. EVENT LISTENERS
   ============================================================ */

// ── Add task form submit ──
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const value = taskInput.value;

  if (!value.trim()) {
    showError(formError, "Please enter a task description.");
    taskInput.focus();
    return;
  }

  hideError(formError);
  addTask(value);
  taskInput.value = "";
  taskInput.focus();
});

// Clear form error as user types
taskInput.addEventListener("input", () => {
  if (taskInput.value.trim()) hideError(formError);
});

// ── Task list – delegated events (toggle, edit, delete) ──
taskList.addEventListener("click", (e) => {
  // Find closest task item
  const li = e.target.closest("[data-id]");
  if (!li) return;

  const id     = li.dataset.id;
  const action = e.target.closest("[data-action]")?.dataset.action;

  if (action === "edit") {
    openEditModal(id);
  } else if (action === "delete") {
    deleteTask(id);
  } else if (e.target.classList.contains("task-checkbox")) {
    toggleTask(id);
  }
});

// ── Filter tabs ──
filterBtns.forEach(btn => {
  btn.addEventListener("click", () => setFilter(btn.dataset.filter));
});

// ── Clear completed button ──
clearCompletedBtn.addEventListener("click", clearCompleted);

// ── Modal – Save ──
modalSave.addEventListener("click", () => {
  const newText = editInput.value;

  if (!newText.trim()) {
    showError(editError, "Task description cannot be empty.");
    editInput.focus();
    return;
  }

  updateTask(editingTaskId, newText);
  closeEditModal();
});

// ── Modal – Cancel ──
modalCancel.addEventListener("click", closeEditModal);

// ── Modal – Close on backdrop click ──
editModal.addEventListener("click", (e) => {
  if (e.target === editModal) closeEditModal();
});

// ── Modal – Close on Escape key ──
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !editModal.classList.contains("hidden")) {
    closeEditModal();
  }
});

// ── Modal edit input – Save on Enter ──
editInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") modalSave.click();
});

/* ============================================================
   11. INIT
   ============================================================ */

/** Bootstrap the application. */
function init() {
  tasks = loadTasks();
  render();
}

init();
