# Iqbal Foods — project instructions

React + Vite + TypeScript halal butchery site (hash routing in `src/App.tsx`, global state in `src/state.tsx`, styles in `src/index.css`, GSAP for animation).

## Design system — mandatory for every change

@DESIGN.md

- Every new page, component or style MUST use the theme tokens from DESIGN.md. No hard-coded colours, in CSS or inline styles.
- New UI must work in all 4 themes (noir, emerald, paper, market). Photo or overlay sections must be added to the dark-surface scope selector in `src/index.css`.
- If a new token or theme is added, update DESIGN.md in the same change.
