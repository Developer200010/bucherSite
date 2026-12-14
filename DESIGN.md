# Iqbal Foods Design Tokens

This file is the single reference for colour, type and theming. All tokens live in [src/index.css](src/index.css), at the top of the file. The site has **4 colour themes**. Users switch between them with the floating **Theme** button, which sets `data-theme` on `<html>` and saves the choice in localStorage under `iqbal-foods-theme`. A script in `index.html` applies the saved theme before first paint.

## Golden rules for any new page or component

1. **Never hard-code a colour** (`#hex`, `rgb()`, `rgba(r, g, b, a)`) in CSS or inline styles. Always use a token from this file.
2. For transparency, use the `-rgb` channel tokens: `rgba(var(--gold-rgb), 0.08)`, `rgba(var(--text-rgb), 0.1)`, `rgba(var(--bg-rgb), 0.85)`.
3. For shadows, use `rgba(var(--shadow-rgb), calc(0.4 * var(--shadow-k)))`. Light themes then get softer shadows automatically.
4. For a dark tint over a photo or a modal backdrop, use `rgba(var(--scrim-rgb), 0.5–0.85)`.
5. Text on an accent-coloured background must use `color: var(--on-accent)`, never `--ink`.
6. Any section with text over a photo, or anything that must stay dark in every theme, must join the **dark-surface scope** (see below).
7. `--gold` is the name of the *accent* token. Despite the name, it is red or oxblood in the light themes. Use it for every accent.
8. After adding UI, check it in **all 4 themes**, at minimum Heritage Noir and Market Fresh.

## Colour tokens

| Token | Purpose |
|---|---|
| `--bg` / `--bg-rgb` | Page background |
| `--bg-2` | Alternate section background |
| `--bg-deep` / `--bg-deep-rgb` | Top bar, scrolled header, mobile nav |
| `--panel` / `--panel-rgb` | Cards, dialogs, dropdowns |
| `--panel-2` | Nested panel, card footers |
| `--text` / `--text-rgb` | Body and heading text |
| `--muted` | Secondary text and labels |
| `--line` / `--line-2` | Hairline borders (10% and 18% of the text colour) |
| `--gold` / `--gold-rgb` | **Accent**: buttons, eyebrows, active states, links |
| `--gold-2` | Darker accent (gradients, pressed states) |
| `--gold-3` | Lighter accent (gradient highlight) |
| `--gold-hover` | Hover state of a solid accent button |
| `--on-accent` | Text or icons placed on `--gold` |
| `--cream` / `--ink` | Inverse surface pair: `--cream` is the background, `--ink` is the text (mosaic cards, toasts, carousel arrows) |
| `--inv-muted` / `--inv-accent` | Muted text and accent on the inverse surface |
| `--ok` `--warn` `--bad` `--info` | Status colours for badges, notices and KPIs |
| `--scrim-rgb` | Dark tint for photo overlays and modal backdrops |
| `--shadow-rgb` / `--shadow-k` | Shadow colour and strength multiplier |
| `--d-*` | Dark palette used inside the dark-surface scope |

### Theme values

| Token | Heritage Noir `noir` (default) | Zabiha Emerald `emerald` | Butcher's Paper `paper` | Market Fresh `market` |
|---|---|---|---|---|
| Mode | dark | dark | light | light |
| `--bg` | `#0f0d0b` | `#0c1612` | `#f6f1e8` | `#ffffff` |
| `--bg-2` | `#15120f` | `#101d18` | `#efe7da` | `#f6f6f3` |
| `--bg-deep` | `#0a0908` | `#08100d` | `#ebe2d3` | `#f2f2ef` |
| `--panel` | `#1b1714` | `#14241e` | `#fffdf9` | `#ffffff` |
| `--panel-2` | `#221d19` | `#1a2d26` | `#f4ede2` | `#f7f6f3` |
| `--text` | `#ece6dc` | `#e9efe9` | `#2a1f1a` | `#1c1c1c` |
| `--muted` | `#a49b8e` | `#9db0a6` | `#76675c` | `#6a6a6a` |
| `--gold` (accent) | `#c8a165` | `#c9a45c` | `#8e2a22` | `#d1253a` |
| `--gold-2` | `#ab8448` | `#a8843f` | `#6f1f19` | `#a91b2d` |
| `--gold-3` | `#e8cf9f` | `#e6d2a1` | `#c0574c` | `#f0778a` |
| `--gold-hover` | `#d6b27a` | `#d8b877` | `#a3352c` | `#b81f32` |
| `--on-accent` | `#1d1916` | `#0c1612` | `#fbf6ef` | `#ffffff` |
| `--cream` | `#f7f2ea` | `#f3efe4` | `#2a1f1a` | `#1c1c1c` |
| `--ink` | `#1d1916` | `#0f1d17` | `#f6f1e8` | `#ffffff` |
| `--inv-muted` | `#5c544a` | `#50605a` | `#cbbfb2` | `#bdbdbd` |
| `--inv-accent` | `#ab8448` | `#8a6a2c` | `#e8b48f` | `#ff8f9c` |
| `--ok` | `#7fb685` | `#86c79a` | `#2f7d4a` | `#1f8a4c` |
| `--warn` | `#e0a84f` | `#e3b25a` | `#a2650f` | `#b26a00` |
| `--bad` | `#d9705f` | `#e07b6a` | `#b0392a` | `#c62828` |
| `--info` | `#8fb1d6` | `#8fbcd6` | `#2f6496` | `#1e63b0` |
| `--scrim-rgb` | `10, 9, 8` | `6, 12, 10` | `24, 16, 12` | `14, 14, 16` |
| `--shadow-rgb` / `--shadow-k` | `0, 0, 0` / `1` | `0, 0, 0` / `1` | `70, 45, 30` / `0.35` | `20, 20, 30` / `0.3` |

### Dark-surface palette (`--d-*`)

| Token | Noir | Emerald | Paper | Market |
|---|---|---|---|---|
| `--d-bg` | `#0f0d0b` | `#0c1612` | `#1f1713` | `#161616` |
| `--d-bg-2` | `#15120f` | `#101d18` | `#261c17` | `#1c1c1c` |
| `--d-deep` | `#0a0908` | `#08100d` | `#1a1310` | `#121212` |
| `--d-panel` | `#1b1714` | `#14241e` | `#2a201b` | `#202020` |
| `--d-panel-2` | `#221d19` | `#1a2d26` | `#33271f` | `#282828` |
| `--d-text` | `#ece6dc` | `#e9efe9` | `#f6efe4` | `#f5f5f3` |
| `--d-muted` | `#a49b8e` | `#9db0a6` | `#c7b8a8` | `#b9b9b6` |
| `--d-accent` | `#c8a165` | `#c9a45c` | `#e8b48f` | `#ff6b7d` |
| `--d-accent-2` | `#ab8448` | `#a8843f` | `#d39a72` | `#e8566a` |
| `--d-on-accent` | `#1d1916` | `#0c1612` | `#2a1f1a` | `#1c1c1c` |

## Dark-surface scope (photo areas and the footer)

These selectors remap every token to the `--d-*` palette, so light text stays readable over photos in the light themes:

```css
.hero, .page-hero, .collection-banner, .cta, .auth-media, .onb-rail, .footer,
.gallery-thumb figcaption, .cat-pick, .img-fallback { /* uses --d-* tokens */ }
```

To give a new photo banner or overlay section the same treatment, **add its class to that selector list** in `index.css`. Don't override its colours by hand. The footer stays dark so that the Digital Heroes logo, which is light-coloured, stays visible.

## Typography

| Token | Default |
|---|---|
| `--serif` (display and headings) | `'Cormorant Garamond', Georgia, serif` |
| `--sans` (body and UI) | `'Jost', system-ui, sans-serif` |
| `--text-scale` | `1`, changed by the Text Size control (range 1–2) |

The **Font** picker swaps `--serif` and `--sans` between Heritage, Editorial, Modern, Warm and Couture. Always use `var(--serif)` and `var(--sans)`, never a font name.

Type style:
- Eyebrows and labels are uppercase, letter-spacing 0.14–0.22em, 0.68–0.75rem.
- Display headings use the serif, uppercase, with wide letter-spacing.

## Shape and layout

- `--radius: 2px`, for sharp, editorial corners. Avoid rounded "pill" UI except for avatars, dots and badges.
- `--header-h: 76px`, the sticky header height.
- Borders are hairlines: `1px solid var(--line)` or `var(--line-2)`.
- Reuse the existing classes: `.btn`, `.btn-gold`, `.btn-outline`, `.btn-ghost`, `.badge-*`, `.notice-*`, `.eyebrow`, `.muted`, `.display*`.

## Floating controls (bottom-right stack)

| Control | Position |
|---|---|
| Theme | `bottom: 128px` |
| Font | `bottom: 78px` |
| Text size | `bottom: 20px` |

On screens 640px wide or narrower, they move to 116px, 66px and 12px. Keep any new floating UI clear of this stack.
