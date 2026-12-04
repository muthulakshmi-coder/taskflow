# TaskFlow – Kanban Board (Week 2)

A vanilla HTML/CSS/JavaScript Kanban board built during the SkillMe web development internship.

## Features
- Add tasks (empty titles rejected) with a priority
- Move tasks left/right across To Do → In Progress → Done
- Delete tasks with a confirmation prompt
- Live column counts
- Double-click a title to edit it (stretch goal)

## How it works
- All data lives in a `tasks` array of `{ id, title, priority, status }` objects.
- `render()` clears every column and rebuilds the cards from that array.
- One click listener on the board uses event delegation (`event.target` + `data-id`) to handle move and delete buttons on dynamically created cards.

## Run
Open `index.html` in a browser. No build step needed.

## Tech
HTML5, CSS3, vanilla JavaScript
