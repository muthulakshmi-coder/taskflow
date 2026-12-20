# TaskFlow – Collaborative Sprint & Kanban Workspace

A colourful, responsive and keyboard-accessible Kanban board built with **vanilla HTML, CSS and JavaScript** during the SkillMe web development internship (Weeks 1-4).

**Live demo:** https://muthulakshmi-coder.github.io/taskflow/

![TaskFlow screenshot](screenshot.png)

## Features
- Add tasks with a title, priority and optional due date (empty titles are rejected)
- **Drag and drop** cards between To Do, In Progress and Done (native HTML Drag and Drop API)
- Target column is highlighted with a "Drop here" area while dragging
- **Keyboard friendly:** Tab to a card, then use the ← → buttons or **Shift + ← / →**; clear focus outlines and a skip link
- **Saved automatically** in `localStorage`, so tasks survive a refresh
- Import 5 sample tasks from a public API (loading state + friendly error message)
- Live search and priority filter, plus Clear board
- Overdue cards show a red warning; progress bar and ring show the % of tasks in Done
- Edit a title by double-clicking it
- 7 colour themes and light/dark mode (saved), confetti on completion
- Responsive layout: columns stack on phones (checked at 375px)

## How it works
- `tasks` array is the single source of truth; `render()` rebuilds the board from it.
- Every change calls `saveTasks()` then `render()`.
- `dragstart` stores the task id in `event.dataTransfer`; `dragover` calls `preventDefault()` so dropping is allowed; `drop` reads the id, updates `status`, saves and re-renders.
- One delegated click listener handles the move and delete buttons.

## Run locally
Open `index.html` in a browser. No build step or install needed.

## Deploy (GitHub Pages)
1. Push the files to your GitHub repo.
2. Go to **Settings -> Pages**.
3. Under **Branch**, choose `main` and `/ (root)`, then **Save**.
4. After a minute the site is live at `https://<username>.github.io/<repo>/`.

## Tech
HTML5, CSS3 (grid, flexbox, media queries, animations), vanilla JavaScript, localStorage, Fetch API
