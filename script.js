// ===== Data: single source of truth =====
const STATUSES = ['todo', 'doing', 'done'];
const PRIORITIES = ['low', 'medium', 'high'];
const STORAGE_KEY = 'taskflow-tasks';
let tasks = loadTasks();
const animateIds = new Set();   // cards that should play the "pop" animation

// ===== Elements =====
const $ = id => document.getElementById(id);
const form = $('task-form'), titleInput = $('task-title'), priorityInput = $('task-priority');
const errorEl = $('error'), statusEl = $('status'), board = $('board');
const searchInput = $('search');
let levelFilter = 'all';
const importBtn = $('import-btn'), importText = $('import-text'), clearBtn = $('clear-btn');

// ===== Storage (localStorage) =====
function saveTasks() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks)); }
  catch (err) { console.error('Could not save tasks', err); }
}

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return [];            // nothing saved yet
    return saved.filter(t => t && typeof t.title === 'string' &&
      STATUSES.includes(t.status) && PRIORITIES.includes(t.priority));
  } catch (err) {
    return [];                                        // corrupted data: start fresh
  }
}

// ===== Small helpers =====
function setStatus(msg, type = '') { statusEl.textContent = msg; statusEl.className = 'status ' + type; }

function toast(msg, type = 'ok') {
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  $('toasts').appendChild(t);
  setTimeout(() => t.remove(), 3100);
}

function burst(el) {
  if (!el) return;
  const r = el.getBoundingClientRect();
  const colors = ['#8b5cf6', '#ec4899', '#06b6d4', '#10b981', '#fbbf24', '#f43f5e', '#a3e635', '#38bdf8'];
  for (let i = 0; i < 20; i++) {
    const c = document.createElement('i');
    c.className = 'confetti';
    c.style.left = r.left + r.width / 2 + 'px';
    c.style.top = r.top + r.height / 2 + 'px';
    c.style.background = colors[i % colors.length];
    c.style.setProperty('--dx', Math.random() * 260 - 130 + 'px');
    c.style.setProperty('--dy', -(Math.random() * 150 + 30) + 'px');
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 950);
  }
}

// ===== Render: rebuild the board from data =====
function render() {
  const query = searchInput.value.trim().toLowerCase();
  const level = levelFilter;

  STATUSES.forEach(status => {
    const column = $(status);
    column.innerHTML = '';
    const items = tasks.filter(t => t.status === status &&
      t.title.toLowerCase().includes(query) &&
      (level === 'all' || t.priority === level));

    items.forEach(task => column.appendChild(createCard(task)));

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = tasks.length === 0 ? 'Nothing here yet ✨ Add a task or import samples'
                                             : 'No matching tasks';
      column.appendChild(empty);
    }
    const badge = $('count-' + status);
    if (badge.textContent !== String(items.length)) {
      badge.textContent = items.length;
      badge.classList.remove('bump'); void badge.offsetWidth; badge.classList.add('bump');
    }
  });
  animateIds.clear();
  updateProgress();
}

function createCard(task) {
  const index = STATUSES.indexOf(task.status);
  const card = document.createElement('article');
  card.className = `card ${task.priority}` + (task.status === 'done' ? ' done-card' : '') +
                   (animateIds.has(task.id) ? ' pop' : '');
  card.dataset.id = task.id;
  card.draggable = true;
  card.tabIndex = 0;                              // keyboard users can focus a card
  card.setAttribute('aria-label', `${task.title}, ${task.priority} priority, in ${task.status}`);

  const title = document.createElement('p');
  title.className = 'title';
  title.textContent = task.title;                 // textContent keeps it safe from HTML injection
  title.title = 'Double-click to edit';

  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = task.priority;

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.innerHTML = `
    <button data-action="left" data-id="${task.id}" aria-label="Move left" ${index === 0 ? 'disabled' : ''}>←</button>
    <button data-action="right" data-id="${task.id}" aria-label="Move right" ${index === STATUSES.length - 1 ? 'disabled' : ''}>→</button>
    <button class="delete" data-action="delete" data-id="${task.id}" aria-label="Delete task">🗑</button>`;

  const age = document.createElement('small');
  age.className = 'age';
  age.textContent = timeAgo(task.id);
  const row = document.createElement('div');
  row.className = 'row';
  row.append(meta, age);

  const state = dueState(task);
  if (state) {
    const due = document.createElement('span');
    due.className = 'due ' + state;
    due.textContent = (state === 'overdue' ? '⚠ Overdue · ' : state === 'today' ? '⏰ Due today · ' : '📅 ') + formatDue(task.due);
    row.append(due);
    if (state === 'overdue') card.classList.add('overdue');
  }
  actions.querySelectorAll('button').forEach(b =>
    b.setAttribute('aria-label', b.getAttribute('aria-label') + ': ' + task.title));
  card.append(title, row, actions);
  return card;
}

function countTo(el, to) {
  const from = Number(el.dataset.v || 0);
  el.dataset.v = to;
  const t0 = performance.now();
  const step = t => {
    const p = Math.min((t - t0) / 500, 1);
    el.textContent = Math.round(from + (to - from) * p);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ===== Due dates (stretch goal) =====
function todayString() {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function dueState(task) {
  if (!task.due) return '';
  if (task.status === 'done') return 'ok';
  const today = todayString();
  return task.due < today ? 'overdue' : task.due === today ? 'today' : 'soon';
}
function formatDue(due) {
  return new Date(due + 'T00:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

function updateProgress() {
  const count = s => tasks.filter(t => t.status === s).length;
  const done = count('done');
  const pct = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  $('progress-label').textContent = `${done} of ${tasks.length} done`;
  $('progress-pct').textContent = pct + '%';
  $('ring-fill').style.strokeDashoffset = 213.6 * (1 - pct / 100);
  $('bar-fill').style.width = pct + '%';
  $('bar-pct').textContent = pct + '%';
  $('bar').setAttribute('aria-valuenow', pct);
  countTo($('stat-total'), tasks.length);
  STATUSES.forEach(s => countTo($('stat-' + s), count(s)));
}

// ===== Change data, then save + render =====
// Put keyboard focus back on the moved card (render() rebuilds the DOM)
function focusCard(id, action) {
  if (!action) return;
  const card = board.querySelector(`.card[data-id="${id}"]`);
  if (!card) return;
  (card.querySelector(`button[data-action="${action}"]:not(:disabled)`) || card).focus();
}

function moveTask(id, newStatus, focusAction) {
  const task = tasks.find(t => t.id === id);
  if (!task || !STATUSES.includes(newStatus) || task.status === newStatus) return;
  task.status = newStatus;
  animateIds.add(id);
  saveTasks();
  render();
  focusCard(id, focusAction);
  if (newStatus === 'done') {
    burst(board.querySelector(`.card[data-id="${id}"]`));
    toast('🎉 Task completed!');
  }
}

// ===== Add task =====
form.addEventListener('submit', event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    errorEl.textContent = 'Please enter a task title.';
    titleInput.classList.remove('shake'); void titleInput.offsetWidth; titleInput.classList.add('shake');
    titleInput.focus();
    return;
  }
  errorEl.textContent = '';
  const task = { id: Date.now(), title, priority: priorityInput.value, status: 'todo', due: $('task-due').value };
  tasks.push(task);
  animateIds.add(task.id);
  form.reset();
  setSeg('medium');
  saveTasks();
  render();
  toast('✅ Task added');
});

// ===== Event delegation: move + delete buttons =====
board.addEventListener('click', event => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  if (btn.dataset.action === 'delete') {
    if (!confirm(`Delete "${task.title}"?`)) return;
    btn.closest('.card').classList.add('removing');
    setTimeout(() => {
      tasks = tasks.filter(t => t.id !== id);
      saveTasks();
      render();
      toast('🗑 Task deleted', 'bad');
    }, 250);
  } else {
    const next = STATUSES.indexOf(task.status) + (btn.dataset.action === 'right' ? 1 : -1);
    moveTask(id, STATUSES[next], btn.dataset.action);
  }
});

// ===== Drag & drop between columns =====
board.addEventListener('dragstart', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  e.dataTransfer.setData('text/plain', card.dataset.id);
  e.dataTransfer.effectAllowed = 'move';
  card.classList.add('dragging');
});
board.addEventListener('dragend', () =>
  document.querySelectorAll('.dragging, .over').forEach(el => el.classList.remove('dragging', 'over')));
board.addEventListener('dragover', e => {
  const col = e.target.closest('.column');
  if (!col) return;
  e.preventDefault();                       // REQUIRED, otherwise drop never fires
  e.dataTransfer.dropEffect = 'move';
  col.classList.add('over');
});
board.addEventListener('dragleave', e => {
  const col = e.target.closest('.column');
  if (col && !col.contains(e.relatedTarget)) col.classList.remove('over');
});
board.addEventListener('drop', e => {
  const col = e.target.closest('.column');
  if (!col) return;
  e.preventDefault();
  col.classList.remove('over');
  moveTask(Number(e.dataTransfer.getData('text/plain')), col.dataset.status);
});

// ===== Keyboard alternative: Shift + Arrow moves the focused card =====
board.addEventListener('keydown', e => {
  if (!e.shiftKey || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
  const card = e.target.closest('.card');
  if (!card || e.target.tagName === 'INPUT') return;
  e.preventDefault();
  const id = Number(card.dataset.id);
  const task = tasks.find(t => t.id === id);
  if (!task) return;
  const next = STATUSES.indexOf(task.status) + (e.key === 'ArrowRight' ? 1 : -1);
  if (next >= 0 && next < STATUSES.length) moveTask(id, STATUSES[next], 'card');
});

// ===== Double-click a title to edit =====
board.addEventListener('dblclick', event => {
  const titleEl = event.target.closest('.title');
  if (!titleEl) return;
  const task = tasks.find(t => t.id === Number(titleEl.closest('.card').dataset.id));
  if (!task) return;
  const input = document.createElement('input');
  input.className = 'edit-input';
  input.value = task.title;
  titleEl.replaceWith(input);
  input.focus(); input.select();

  let finished = false;
  const save = () => {
    if (finished) return;
    finished = true;
    const value = input.value.trim();
    if (value) task.title = value;                // empty edit keeps the old title
    saveTasks();
    render();
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') { input.value = task.title; save(); }
  });
});

// ===== Search + priority filter (view only, saved data is untouched) =====
searchInput.addEventListener('input', render);
$('chips').addEventListener('click', e => {
  const b = e.target.closest('button[data-level]');
  if (!b) return;
  levelFilter = b.dataset.level;
  document.querySelectorAll('#chips button').forEach(x => x.classList.toggle('active', x === b));
  render();
});

// ===== Import sample tasks from a public API =====
importBtn.addEventListener('click', async () => {
  importBtn.disabled = true;
  importBtn.classList.add('loading');
  importText.textContent = 'Importing...';
  setStatus('');
  try {
    const response = await fetch('https://jsonplaceholder.typicode.com/todos?_limit=5');
    if (!response.ok) throw new Error('Server error ' + response.status);
    const data = await response.json();

    const imported = data.map((item, i) => ({
      id: Date.now() + i,
      title: item.title,
      priority: PRIORITIES[i % 3],                // spread priorities so colours show off
      status: item.completed ? 'done' : 'todo'
    }));
    imported.forEach(t => animateIds.add(t.id));
    tasks.push(...imported);
    saveTasks();
    render();
    setStatus(`Imported ${imported.length} sample tasks.`, 'ok');
    toast(`⬇ Imported ${imported.length} tasks`);
  } catch (err) {
    console.error(err);
    setStatus('Could not import tasks. Please check your internet connection and try again.', 'bad');
    toast('Import failed', 'bad');
  } finally {
    importBtn.disabled = false;
    importBtn.classList.remove('loading');
    importText.textContent = '⬇ Import sample tasks';
  }
});

// ===== Clear board =====
clearBtn.addEventListener('click', () => {
  if (tasks.length === 0) return toast('Board is already empty', 'bad');
  if (!confirm('Delete ALL tasks? This cannot be undone.')) return;
  tasks = [];
  saveTasks();
  render();
  setStatus('Board cleared.');
});

// ===== Priority selector (segmented buttons) =====
function setSeg(p) {
  priorityInput.value = p;
  document.querySelectorAll('#seg button').forEach(b => b.classList.toggle('active', b.dataset.p === p));
}
$('seg').addEventListener('click', e => {
  const b = e.target.closest('button[data-p]');
  if (b) setSeg(b.dataset.p);
});

// ===== "x min ago" label (task ids are creation timestamps) =====
function timeAgo(id) {
  if (id < 1e12) return '';
  const m = Math.floor((Date.now() - id) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + ' h ago';
  return Math.floor(h / 24) + ' d ago';
}

// ===== Light / dark mode (saved) =====
function setMode(mode) {
  document.documentElement.dataset.mode = mode;
  $('mode-btn').textContent = mode === 'dark' ? '🌙' : '☀️';
  try { localStorage.setItem('taskflow-mode', mode); } catch (err) { /* ignore */ }
}
$('mode-btn').addEventListener('click', () =>
  setMode(document.documentElement.dataset.mode === 'dark' ? 'light' : 'dark'));
let savedMode = 'dark';
try { savedMode = localStorage.getItem('taskflow-mode') || 'dark'; } catch (err) { /* ignore */ }
setMode(savedMode);

// ===== Mouse spotlight + keyboard shortcuts + intro splash =====
document.addEventListener('mousemove', e => {
  document.body.style.setProperty('--mx', e.clientX + 'px');
  document.body.style.setProperty('--my', e.clientY + 'px');
});
document.addEventListener('keydown', e => {
  if (/^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName) || e.ctrlKey || e.metaKey) return;
  if (e.key === '/') { e.preventDefault(); searchInput.focus(); }
  if (e.key.toLowerCase() === 'n') { e.preventDefault(); titleInput.focus(); }
});
setTimeout(() => $('splash').classList.add('hide'), 1100);

// ===== Themes (saved in localStorage) =====
function setTheme(name) {
  document.documentElement.dataset.theme = name;
  document.querySelectorAll('.themes button').forEach(b => b.classList.toggle('active', b.dataset.theme === name));
  try { localStorage.setItem('taskflow-theme', name); } catch (err) { /* ignore */ }
}
document.querySelector('.themes').addEventListener('click', e => {
  const b = e.target.closest('button[data-theme]');
  if (b) { setTheme(b.dataset.theme); toast('🎨 Theme: ' + b.title); }
});
let savedTheme = 'aurora';
try { savedTheme = localStorage.getItem('taskflow-theme') || 'aurora'; } catch (err) { /* ignore */ }
setTheme(savedTheme);

// ===== Greeting =====
const hour = new Date().getHours();
$('greeting').textContent = (hour < 12 ? 'Good morning ☀️' : hour < 17 ? 'Good afternoon 🌤️' : 'Good evening 🌙') + ' – let’s get things done';

// ===== 3D tilt on cards =====
board.addEventListener('mousemove', e => {
  const card = e.target.closest('.card');
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 10 + 'deg');
  card.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 8 + 'deg');
});
board.addEventListener('mouseout', e => {
  const card = e.target.closest('.card');
  if (card) { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); }
});

render();