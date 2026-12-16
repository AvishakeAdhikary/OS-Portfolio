@AGENTS.md

## Claude Code specifics

- Live preview: `npm run dev` (Vite, port 5173) with a knowledge source (see AGENTS.md).
- Facts are read through `src/knowledge.js` only. If a fact is wrong or missing, report it for
  the knowledge base and ask the owner; do not hard-code it in a component.
- Photos, video and music live in `media/originals/` and are optimized into `src/assets/` by
  `npm run media:optimize`; never hand-edit generated assets. Icons are SVG source files edited in
  place (`src/assets/icons/`, UI icons in `src/assets/icons/ui/` via `UiIcon.vue`).
