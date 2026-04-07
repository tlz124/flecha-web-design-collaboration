/* ═══════════════════════════════════════════════════════════════════════════
   FLECHA FLOW — JavaScript
   Task_Manager.js
   ═══════════════════════════════════════════════════════════════════════════ */

// ─── CONSTANTS ───────────────────────────────────────────────────────────────

const CATEGORIES = [
  'Discovery', 'Sitemap', 'Wireframe', 'Design',
  'Development', 'Content', 'QA/Testing',
  'Client Review', 'Launch', 'Post-Launch'
];

const STATUSES = ['empty', 'ghost', 'in-progress', 'done'];

const STATUS_LABELS = {
  empty:       'Not Started',
  ghost:       'Planned',
  'in-progress': 'In Progress',
  done:        'Done'
};

// ─── STATE ────────────────────────────────────────────────────────────────────

let currentMode      = 'puzzle';
let currentProjectId = null;

// ─── STORAGE ──────────────────────────────────────────────────────────────────

function loadData() {
  try {
    return JSON.parse(localStorage.getItem('flecha-task-manager') || 'null') || { projects: [] };
  } catch {
    return { projects: [] };
  }
}

function saveData(data) {
  localStorage.setItem('flecha-task-manager', JSON.stringify(data));
}

function getData() {
  return loadData();
}

// ─── UTILITIES ────────────────────────────────────────────────────────────────

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function pct(project) {
  if (!project.tasks.length) return 0;
  const done = project.tasks.filter(t => t.status === 'done').length;
  return Math.round((done / project.tasks.length) * 100);
}

function defaultTasks() {
  return CATEGORIES.map(cat => ({
    id:       uid(),
    name:     cat,
    category: cat,
    status:   'empty'
  }));
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────

function renderDashboard() {
  const data     = getData();
  const grid     = document.getElementById('projects-grid');
  const allTasks = data.projects.flatMap(p => p.tasks);

  // Update global stats
  document.getElementById('stat-projects').textContent = data.projects.length;
  document.getElementById('stat-tasks').textContent    = allTasks.length;
  document.getElementById('stat-done').textContent     = allTasks.filter(t => t.status === 'done').length;

  // Empty state
  if (!data.projects.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-state-icon">◈</div>
        <div class="empty-state-title">NO PROJECTS YET</div>
        <div class="empty-state-sub">Click + New Project to get started</div>
      </div>`;
    return;
  }

  // Render cards
  grid.innerHTML = data.projects.map(p => renderCard(p)).join('');

  // Bind card events
  grid.querySelectorAll('.open-link').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      openDetail(btn.dataset.id);
    });
  });

  grid.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      deleteProject(btn.dataset.id);
    });
  });

  grid.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('click', () => openDetail(card.dataset.id));
  });
}

// ─── CARD RENDERING ───────────────────────────────────────────────────────────

function renderCard(p) {
  const completion = pct(p);
  const visual     = renderCardVisual(p);
  return `
    <div class="project-card" data-id="${p.id}">
      <div class="card-top">
        <div>
          <div class="project-name">${p.name}</div>
          <div class="project-client">${p.client || 'No Client'}</div>
        </div>
        <div class="card-actions">
          <button class="icon-btn delete-btn" data-id="${p.id}" title="Delete project">✕</button>
        </div>
      </div>
      ${visual}
      <div class="card-footer">
        <span class="pct-text">${completion}% COMPLETE</span>
        <button class="open-link" data-id="${p.id}">MANAGE TASKS →</button>
      </div>
    </div>
  `;
}

function renderCardVisual(p) {
  switch (currentMode) {
    case 'puzzle':    return renderPuzzleVisual(p);
    case 'chip':      return renderChipVisual(p);
    case 'blueprint': return renderBlueprintVisual(p);
    case 'timeline':  return renderTimelineVisual(p);
    default:          return renderPuzzleVisual(p);
  }
}

// Puzzle Mode
function renderPuzzleVisual(p) {
  const tasks = p.tasks;
  const total = Math.max(tasks.length, 10);
  const pieces = [];
  for (let i = 0; i < total; i++) {
    const t   = tasks[i];
    const cls = t ? t.status : 'empty';
    pieces.push(`<div class="puzzle-piece ${cls}" title="${t ? t.name : ''}"></div>`);
  }
  return `<div class="puzzle-grid">${pieces.join('')}</div>`;
}

// Chip Away Mode
function renderChipVisual(p) {
  const completion = pct(p);
  const remaining  = p.tasks.filter(t => t.status !== 'done').length;
  return `
    <div class="chip-block">
      <div class="chip-fill" style="width:${completion}%"></div>
      <div class="chip-label">${completion === 100 ? 'COMPLETE' : 'CHIPPING AWAY'}</div>
      <div class="chip-remaining">${remaining} LEFT</div>
    </div>`;
}

// Blueprint Mode
function renderBlueprintVisual(p) {
  const tasks = p.tasks.slice(0, 8);
  const lines = tasks.map(t => {
    const segCls = t.status === 'done'        ? 'drawn'
                 : t.status === 'in-progress' ? 'drawing'
                 : 'undrawn';
    const dotCls = t.status !== 'empty' ? 'lit' : '';
    return `
      <div class="blueprint-line">
        <div class="blueprint-dot ${dotCls}"></div>
        <div class="blueprint-seg ${segCls}"></div>
        <div class="blueprint-dot ${dotCls}"></div>
      </div>`;
  }).join('');
  return `<div class="blueprint-lines">${lines}</div>`;
}

// Timeline Mode
function renderTimelineVisual(p) {
  const tasks = p.tasks;
  const segs  = tasks.map(t =>
    `<div class="timeline-segment ${t.status}" title="${t.name}"></div>`
  ).join('');
  const lbls  = tasks.map(t =>
    `<div class="timeline-lbl">${t.name.substring(0, 4)}</div>`
  ).join('');
  return `
    <div class="timeline-track">
      <div class="timeline-bar-bg">
        ${segs || '<div class="timeline-segment empty" style="flex:1"></div>'}
      </div>
      <div class="timeline-labels">${lbls}</div>
    </div>`;
}

// ─── DETAIL VIEW ──────────────────────────────────────────────────────────────

function openDetail(id) {
  currentProjectId = id;
  const data = getData();
  const p    = data.projects.find(pr => pr.id === id);
  if (!p) return;

  document.getElementById('dashboard-view').classList.remove('active');
  document.getElementById('detail-view').classList.add('active');
  document.getElementById('detail-project-name').textContent   = p.name;
  document.getElementById('detail-project-client').textContent = p.client || '';

  renderDetailTasks(p);
}

function renderDetailTasks(p) {
  const container = document.getElementById('detail-tasks-container');

  // Group tasks by category
  const tasksByCategory = {};
  CATEGORIES.forEach(c => (tasksByCategory[c] = []));
  const uncategorized = [];

  p.tasks.forEach(t => {
    if (tasksByCategory[t.category] !== undefined) {
      tasksByCategory[t.category].push(t);
    } else {
      uncategorized.push(t);
    }
  });

  let html = '';

  CATEGORIES.forEach(cat => {
    const tasks = tasksByCategory[cat];
    if (!tasks.length) return;
    html += `
      <div class="tasks-section">
        <div class="tasks-section-title">${cat}</div>
        <div class="tasks-list">
          ${tasks.map(t => renderTaskRow(t)).join('')}
        </div>
      </div>`;
  });

  if (uncategorized.length) {
    html += `
      <div class="tasks-section">
        <div class="tasks-section-title">OTHER</div>
        <div class="tasks-list">
          ${uncategorized.map(t => renderTaskRow(t)).join('')}
        </div>
      </div>`;
  }

  // Add task form
  html += `
    <div class="tasks-section">
      <div class="tasks-section-title">ADD TASK</div>
      <div class="add-task-row">
        <input type="text" class="add-task-input" id="newTaskName" placeholder="Task name...">
        <select class="category-select" id="newTaskCategory">
          ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
          <option value="Other">Other</option>
        </select>
        <button class="add-task-btn" id="addTaskBtn">+ ADD</button>
      </div>
    </div>`;

  container.innerHTML = html;

  // Bind task events
  container.querySelectorAll('.task-cycle-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      cycleTaskStatus(currentProjectId, btn.dataset.id);
    });
  });

  container.querySelectorAll('.task-delete-btn').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      deleteTask(currentProjectId, btn.dataset.id);
    });
  });

  document.getElementById('addTaskBtn').addEventListener('click', () => {
    const name = document.getElementById('newTaskName').value.trim();
    const cat  = document.getElementById('newTaskCategory').value;
    if (!name) return;
    addTask(currentProjectId, name, cat);
  });

  document.getElementById('newTaskName').addEventListener('keydown', e => {
    if (e.key === 'Enter') document.getElementById('addTaskBtn').click();
  });
}

function renderTaskRow(t) {
  const nextStatus = STATUSES[(STATUSES.indexOf(t.status) + 1) % STATUSES.length];
  return `
    <div class="task-row status-${t.status}" data-task-id="${t.id}">
      <div class="task-status-indicator ${t.status}"></div>
      <div class="task-name">${t.name}</div>
      <div class="task-category-tag">${t.category}</div>
      <button class="task-cycle-btn" data-id="${t.id}">→ ${STATUS_LABELS[nextStatus]}</button>
      <button class="task-delete-btn" data-id="${t.id}" title="Delete task">✕</button>
    </div>`;
}

// ─── ACTIONS ──────────────────────────────────────────────────────────────────

function addProject(name, client) {
  const data = getData();
  data.projects.push({ id: uid(), name, client, tasks: defaultTasks() });
  saveData(data);
  renderDashboard();
}

function deleteProject(id) {
  const data = getData();
  data.projects = data.projects.filter(p => p.id !== id);
  saveData(data);
  renderDashboard();
}

function addTask(projectId, name, category) {
  const data = getData();
  const p    = data.projects.find(pr => pr.id === projectId);
  if (!p) return;
  p.tasks.push({ id: uid(), name, category, status: 'empty' });
  saveData(data);
  renderDetailTasks(p);
}

function deleteTask(projectId, taskId) {
  const data = getData();
  const p    = data.projects.find(pr => pr.id === projectId);
  if (!p) return;
  p.tasks = p.tasks.filter(t => t.id !== taskId);
  saveData(data);
  renderDetailTasks(p);
}

function cycleTaskStatus(projectId, taskId) {
  const data = getData();
  const p    = data.projects.find(pr => pr.id === projectId);
  if (!p) return;
  const t = p.tasks.find(tk => tk.id === taskId);
  if (!t) return;

  const idx = STATUSES.indexOf(t.status);
  t.status  = STATUSES[(idx + 1) % STATUSES.length];
  saveData(data);

  if (t.status === 'done') flashCompletion();
  renderDetailTasks(p);
}

function flashCompletion() {
  const el      = document.createElement('div');
  el.className  = 'completion-flash';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 700);
}

// ─── EVENT LISTENERS ──────────────────────────────────────────────────────────

// Mode switcher
document.querySelectorAll('.mode-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentMode = btn.dataset.mode;
    renderDashboard();
  });
});

// Back button
document.getElementById('backBtn').addEventListener('click', () => {
  document.getElementById('detail-view').classList.remove('active');
  document.getElementById('dashboard-view').classList.add('active');
  currentProjectId = null;
  renderDashboard();
});

// Add project modal — open
document.getElementById('addProjectBtn').addEventListener('click', () => {
  document.getElementById('addProjectModal').classList.add('open');
  document.getElementById('newProjectName').focus();
});

// Add project modal — cancel
document.getElementById('cancelProject').addEventListener('click', () => {
  document.getElementById('addProjectModal').classList.remove('open');
});

// Add project modal — confirm
document.getElementById('confirmProject').addEventListener('click', () => {
  const name   = document.getElementById('newProjectName').value.trim();
  const client = document.getElementById('newProjectClient').value.trim();
  if (!name) return;
  addProject(name, client);
  document.getElementById('newProjectName').value   = '';
  document.getElementById('newProjectClient').value = '';
  document.getElementById('addProjectModal').classList.remove('open');
});

// Add project modal — Enter key
document.getElementById('newProjectName').addEventListener('keydown', e => {
  if (e.key === 'Enter') document.getElementById('confirmProject').click();
});

// Add project modal — click outside to close
document.getElementById('addProjectModal').addEventListener('click', e => {
  if (e.target === document.getElementById('addProjectModal')) {
    document.getElementById('addProjectModal').classList.remove('open');
  }
});

// ─── INIT ─────────────────────────────────────────────────────────────────────

renderDashboard();
