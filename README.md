# Keep Notes

A premium, offline-first notes app inspired by **Google Keep** — built with vanilla HTML, CSS and JavaScript. No build step, no dependencies, no backend.

![Keep Notes](https://img.shields.io/badge/design-premium-6366f1) ![No dependencies](https://img.shields.io/badge/dependencies-0-8b5cf6) ![License: MIT](https://img.shields.io/badge/license-MIT-06b6d4)

## Features

- **Create & edit notes** — inline composer with title + body, plus a full-screen editor
- **Pin** important notes so they stay on top
- **12 note colors** — light & dark palette variants
- **Archive** and **Trash** with one-click restore and "delete forever"
- **Instant search** across every note
- **Grid / list** density toggle
- **Light & dark** themes (respects your system preference, remembers your choice)
- **Undo** toasts for archive & delete actions
- **Autosave** to `localStorage` — your notes persist between visits
- Fully **responsive** — collapsible sidebar, adaptive masonry columns
- `<kbd>/</kbd>` to jump to search · `Esc` to close · `Ctrl/⌘ + Enter` to save

## Getting started

Just open `index.html` in a browser — that's it.

Or serve it locally:

```bash
python3 -m http.server 5500
# then visit http://localhost:5500
```

## Project structure

```
index.html   # markup & SVG icons
styles.css   # design system: tokens, theming, layout, components
app.js       # state, rendering and interactions (vanilla JS)
```

## Tech

- Vanilla JavaScript (IIFE, no framework)
- CSS custom properties for theming, `column-count` masonry, `backdrop-filter` glassmorphism
- `localStorage` persistence

## License

MIT
