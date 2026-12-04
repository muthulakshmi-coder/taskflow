// ---- Data: single source of truth ----
const STATUSES = ['todo', 'doing', 'done'];

let tasks = [
  { id: 1, title: 'Design board layout', priority: 'high', status: 'done' },
  { id: 2, title: 'Write JavaScript logic', priority: 'high', status: 'doing' },
  { id: 3, title: 'Record demo video', priority: 'medium', status: 'todo' },
  { id: 4, title: 'Write README', priority: 'low', status: 'todo' }
];

const form = document.getElementById('task-form');
const titleInput = document.getElementById('task-title');
const priorityInput = document.getElementById('task-priority');
const errorEl = document.getElementById('error');
const board = document.getElementById('board');

// ---- Render: rebuild the board from data ----
function render() {
  STATUSES.forEach(status => {
    const column = document.getElementById(status);
    column.innerHTML = '';
    const items = tasks.filter(t => t.status === status);

    items.forEach(task => column.appendChild(createCard(task)));

    if (items.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'empty';
      empty.textContent = 'No tasks';
      column.appendChild(empty);
    }
    document.getElementById('count-' + status).textContent = items.length;
  });
}

function createCard(task) {
  const index = STATUSES.indexOf(task.status);
  const card = document.createElement('article');
  card.className = 'card ' + task.priority;
  card.dataset.id = task.id;

  const title = document.createElement('p');
  title.className = 'title';
  title.textContent = task.title;          // textContent avoids HTML injection
  title.title = 'Double-click to edit';

  const meta = document.createElement('span');
  meta.className = 'meta';
  meta.textContent = task.priority + ' priority';

  const actions = document.createElement('div');
  actions.className = 'actions';
  actions.innerHTML = `
    <button data-action="left" data-id="${task.id}" aria-label="Move left" ${index === 0 ? 'disabled' : ''}>←</button>
    <button data-action="right" data-id="${task.id}" aria-label="Move right" ${index === STATUSES.length - 1 ? 'disabled' : ''}>→</button>
    <button class="delete" data-action="delete" data-id="${task.id}" aria-label="Delete task">🗑</button>`;

  card.append(title, meta, actions);
  return card;
}

// ---- Add task ----
form.addEventListener('submit', event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    errorEl.textContent = 'Please enter a task title.';
    titleInput.focus();
    return;
  }
  errorEl.textContent = '';
  tasks.push({ id: Date.now(), title, priority: priorityInput.value, status: 'todo' });
  form.reset();
  priorityInput.value = 'medium';
  render();
});

// ---- Event delegation: one listener for move / delete ----
board.addEventListener('click', event => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  const task = tasks.find(t => t.id === id);
  if (!task) return;

  const action = btn.dataset.action;
  if (action === 'delete') {
    if (confirm(`Delete "${task.title}"?`)) {
      tasks = tasks.filter(t => t.id !== id);
    }
  } else {
    const index = STATUSES.indexOf(task.status);
    const next = action === 'right' ? index + 1 : index - 1;
    if (next >= 0 && next < STATUSES.length) task.status = STATUSES[next];
  }
  render();
});

// ---- Stretch goal: double-click to edit title ----
board.addEventListener('dblclick', event => {
  const titleEl = event.target.closest('.title');
  if (!titleEl) return;
  const task = tasks.find(t => t.id === Number(titleEl.closest('.card').dataset.id));
  const input = document.createElement('input');
  input.className = 'edit-input';
  input.value = task.title;
  titleEl.replaceWith(input);
  input.focus();
  input.select();

  let finished = false;
  const save = () => {
    if (finished) return;
    finished = true;
    const value = input.value.trim();
    if (value) task.title = value;       // empty edit keeps old title
    render();
  };
  input.addEventListener('blur', save);
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') { input.value = task.title; save(); }
  });
});

render();