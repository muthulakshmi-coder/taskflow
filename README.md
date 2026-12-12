# TaskFlow – Collaborative Sprint & Kanban Workspace (Week 3)

A colourful vanilla HTML/CSS/JavaScript Kanban board built during the SkillMe web development internship.

## Features
- Add, move (← →), drag & drop, edit (double-click) and delete tasks
- **Saves to localStorage** so tasks stay after a refresh (safe fallback when storage is empty)
- **Import sample tasks** from the JSONPlaceholder API with "Importing..." state and friendly error message
- **Live search** by title plus **priority filter** and **Clear board** (stretch goals)
- Dashboard layout with sidebar, light/dark mode, 7 colour themes (saved), intro splash, mouse spotlight, keyboard shortcuts (N, /), animated aurora + stars, rotating neon column borders, 3D tilt cards, live stats counters, progress ring, toasts and confetti on completion

## How it works
- `tasks` is the single source of truth and `render()` rebuilds the board from it.
- `saveTasks()` / `loadTasks()` use `JSON.stringify` / `JSON.parse`.
- Import uses `fetch` with `async/await` and `try/catch/finally`.
- One delegated click listener on the board handles move and delete buttons.

## Run
Open `index.html` in a browser. No build step needed.

## Tech
HTML5, CSS3 (glassmorphism, animations), vanilla JavaScript
