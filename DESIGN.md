# Design system

Portfolio of Ananthu S, ananthus.is-a.dev. The page is a quiet layer over one 3D desk scene, so the
interface borrows the desk's own colours and stays flat and outlined, like paper labels stuck onto the
scene. No shadows, no gradients, no icons: the 3D room does the showing.

**Basis.** Built from the existing site (its colours, fonts and components) and the reference you shared,
baptistebouault.com, seen in your screen recording. It was not compared against other real sites: the
UXKIN library was not connected when this was written, so nothing here is based on examples from it.

## Colour

One light theme. The last stop (contact) and the loading screen are lit by the desk lamp. That is a
scripted moment in the story, not a dark mode, so there is no `prefers-color-scheme` switch.

### Neutrals

| Token | Value | Role |
|---|---|---|
| `--mist` | `#ECE9E3` | Page ground. Same value as the wall in the 3D room. |
| `--paper` | `#FBFAF7` | Raised surfaces: panel body, stop labels, tick labels. Text on filled buttons. |
| `--ink` | `#1C2340` | Primary. Body text, 1.5px outlines, filled buttons. |
| `--ink2` | `#4A5273` | Secondary text: captions, row subtitles, leads inside the panel. |
| `--line` | ink at 16% | Hairline dividers between rows. |

### Accent (one)

| Token | Value | Role |
|---|---|---|
| `--accent` | `#2F4FD6` | The only interactive hue: focus ring, link hover, filled-button hover, the current stop tick. |

Chosen over a warm clay or lamp-amber accent on purpose. Warm cream plus terracotta is the stock "designed"
look, and blue ink is already this site's identity: the navy `--ink`, and the cobalt highlight on the
laptop screen in the scene (`C.cobalt`, same hex). `#2F4FD6` replaces the old `#3354FF`, which sat at
4.498:1 on the wall, a hair under the 4.5:1 text minimum.

### Tints

One per object on the desk. Same hex as `C` in `src/scene/parts.jsx`, so a label and the object it points
at match. Always used as a fill with an ink outline and ink text. Never as a text colour, never the only cue.

| Token | Value | Used by |
|---|---|---|
| `--sky` | `#A3C8E8` | Desk (first stop), Earlier builds and its three projects |
| `--butter` | `#F2D27C` | About, Contact, credits |
| `--mint` | `#AFD8BF` | PICO, availability marker |
| `--leaf` | `#78B079` | PlantIT |
| `--coral` | `#D9775B` | Experience |
| `--lilac` | `#BDB1DA` | Education |

### Status

No new hues. A status is a tint fill with an ink outline, ink text and words, never colour alone.

| Token | Value | Role |
|---|---|---|
| `--ok` | `--leaf` | Success, available |
| `--warn` | `--butter` | Warning, in progress |
| `--error` | `--coral` | Error, could not load |

### Night (loading screen and last stop)

| Token | Value | Role |
|---|---|---|
| `--night-bg` | `#121316` | Loading screen ground |
| `--night-text` | `#ECE8DF` | Text and header controls over dark |
| `--night-muted` | `#8F8B82` | Loader status line |
| `--lamp` | `#FFC982` | Lamp glow, loader progress when ready, focus ring on dark. Never text on a light surface. |

### Contrast (WCAG 2.1, measured)

| Pair | Ratio | Needs |
|---|---|---|
| `--ink` on `--mist` / `--paper` | 12.7 / 14.8 | 4.5 |
| `--ink2` on `--mist` / `--paper` | 6.3 / 7.3 | 4.5 |
| `--accent` on `--mist` / `--paper` | 5.4 / 6.3 | 4.5 |
| `--paper` on `--ink` / on `--accent` (filled buttons) | 14.8 / 6.3 | 4.5 |
| `--ink` on tints: mint, butter, coral, lilac, sky, leaf | 9.8, 10.5, 4.9, 7.7, 8.8, 6.1 | 4.5 |
| `--ink` on the detail card (tint at 42% over paper): same order | 12.5, 12.8, 9.6, 11.4, 12.0, 10.5 | 4.5 |
| `--night-text` / `--night-muted` / `--lamp` on `--night-bg` | 15.2 / 5.5 / 12.3 | 4.5 |
| Inactive stop tick (ink at 60%) on `--mist` | 3.9 | 3 (control) |
| Inactive stop tick at night (`--night-text` at 75%) over the lit wall, measured on the render | 3.6 or more | 3 (control) |
| Header text on its night backing (`--night-text` on `--night-bg` at 70%) | 12 or more | 4.5 |

## Typography

Two self-hosted variable families (`@fontsource-variable`), nothing loaded from a CDN.

- **Bricolage Grotesque** (`--display`): the name, titles, wordmark, sub-heads. Tight tracking, heavy weight.
- **Hanken Grotesk** (`--body`): running text, buttons, labels.

Eight sizes, each a whole `font` shorthand so a rule says `font: var(--type-h2)` and nothing else.

| Token | Size | Line height | Weight | Used for |
|---|---|---|---|---|
| `--type-hero` | 64 to 184px | 0.84 | 800 | The name on the first stop |
| `--type-h1` | 52 to 132px | 0.88 | 800 | Project and credits title |
| `--type-h2` | 26 to 36px | 1.05 | 800 | Panel title, previous and next links |
| `--type-h3` | 20 to 26px | 1.1 | 800 | Section heads on project pages, email link, credit names, loader name |
| `--type-lede` | 19 to 26px | 1.38 | 400 | First paragraph under the name or a project title |
| `--type-body` | 17px (16px under 760px) | 1.55 | 400 | Running text |
| `--type-small` | 15px | 1.4 | 400 | Metadata, row subtitles, buttons (at 600) |
| `--type-caption` | 14px | 1.3 | 500 | Tabs, chips, stop labels, loader status. The smallest size on the site. |

`--type-label` is the display face at body size (17px, 800): the header wordmark and the "Certificates"
sub-head. It shares the body size, so the scale stays at eight.

Tracking: `--track-display` −0.045em for the hero and h1, `--track-heading` −0.025em for every other
display line, 0 for body text. Weights in use: 800 display, 700 strong (row titles, chips, fact values),
600 UI (buttons, status), 500 caption, 400 body.

Line length: prose is capped at 60 characters (`--measure`), ledes at 30 to 32. The home panel is 470px
wide, which runs about 50 characters of body text.

## Spacing

One 4-based scale for padding, gaps and margins.

| Token | Value | Typical use |
|---|---|---|
| `--s-1` | 4px | Row detail offset, chip vertical padding |
| `--s-2` | 8px | Icon-to-text gaps, list gaps |
| `--s-3` | 12px | Button vertical padding, action gaps, row padding |
| `--s-4` | 16px | Button horizontal padding, block margins, mobile panel padding |
| `--s-5` | 24px | Panel padding, bullet indent, card padding |
| `--s-6` | 32px | Heading gaps on project pages |
| `--s-7` | 48px | Column gaps in fact lists |
| `--s-8` | 64px | Reserved for large breaks |
| `--s-9` | 96px | Bottom of a project page |

Page sections use three fluid steps: `--gap-s` (32 to 56px), `--gap-m` (40 to 80px) and `--gap-l` (56 to
104px). The page gutter is `--pad`, 16 to 48px. Widths: page 1120px (`--w-page`), home panel 470px
(`--w-panel`), skills label column 7rem, 6.5rem on phones (`--w-label`).

## Shape and depth

| Token | Value | Role |
|---|---|---|
| `--stroke` | 1.5px | Outline weight. One weight everywhere. |
| `--edge` | 1.5px solid `--ink` | Outline on buttons, panel, chips, cards |
| `--hair` | 1px solid `--line` | Dividers between rows |
| `--r-1` | 3px | Small squares: list bullets, availability marker, focus ring corners |
| `--r-2` | 12px | Panel and its tab |
| `--r-3` | 16px | Detail card on project pages |
| `--r-pill` | 999px | Buttons, chips, labels, tick bars |
| `--dot` | 12px | Bullet, availability square, stop dot |

Shadows: none. Depth comes from the 3D scene. In the interface, layers separate by outline and a paper
fill. The one exception is the header: the wordmark and "Download CV" float over the 3D scene, so each sits
on a paper backing at 90% (night backing at 70%), and detail in the scene never shows through the letters.

## Components

**Buttons.** Pill, 42px tall, 15px at weight 600, `--edge`.
- Primary (`.btn.solid`): ink fill, paper text. Hover: accent fill and border. One per view.
- Secondary (`.btn`): transparent, ink outline. Hover: ink fill, paper text.
- Quiet: a text link (see below), for the third action such as the credits link.
- Focus: a 3px accent ring, 3px offset, on every control (lamp amber over the dark last stop).
- Disabled: 45% opacity, `not-allowed`.
- Hover styles apply only where a pointer exists (`@media (hover: hover)`), so a tap on a phone does not
  leave a button inverted.

**Links.** Inherit text colour and stay underlined (offset 3px). Hover turns the text accent. A project row
is a link: the title turns accent and underlined on hover.

**Inputs.** None on the site: contact is a mail link and buttons. If a form is added: 44px tall, `--edge`,
`--r-2`, paper fill, label above, an error shown as a `--error` message with text.

**Cards.**
- Panel (home): paper fill, `--edge`, `--r-2` with a square top-left corner where the tab sits. The tab is
  a tint fill, `--edge`, 12px top radius, in the display face at 14px 700.
- Detail card (project pages): 42% tint mixed into paper, `--edge`, `--r-3`.
- Chip: tint fill, `--edge`, pill, 14px 700.
- Tip: paper fill, `--edge`, pill, with a 1.5px stem to the object.

**Lists.** Rows (`.rows`): a hairline above and between, the title at 700 and a detail line in `--type-small`
and `--ink2`. Skills (`.skills`, in the About panel): a bold label column (`--w-label`) and an items column in
`--ink2`, no separators, under the same `--type-label` sub-heading the Certificates list uses. A panel must not
scroll inside itself at common sizes, so: role text shows for current roles only; on phones the role text, the
Experience caption and the About bullets are hidden and rows are tighter; on laptops under 780px tall rows are
tighter too; and a panel may rise to 70px from the top, just under the wordmark.

**Navigation.** Header: wordmark on the left (hidden on the first stop), "Download CV" on the right, both on
a translucent paper backing, turning light over the dark last stop. Stop ticks on the right edge: a 16px bar, the current stop 36px in
accent (amber at night), a label chip on hover and focus. Each bar has a 1.5px keyline (paper, or the night
ground at night) so it stays visible when a dark object passes behind it. Project pages end with previous and next links in
`--type-h2`.

**Footer.** No site footer. The contact panel carries the credits link; project pages end on previous and
next.

**Motion.** Hover 150 ms (400 ms on the header controls, which also change with the day-to-night switch). The name and panel reveals ease out over 0.9 to 1.15 s, once. All
animation and transitions are off under `prefers-reduced-motion`.

## Imagery and icons

The 3D desk is the imagery: one scene, one lighting story (daylight through the window, lamp at the last
stop). No stock photos, no illustrations beyond the loader lamp. No icon set and no emoji: bullets are 12px
outlined squares, status and stop markers are 12px outlined circles, both in the section's tint. The
favicon is an ink tile with a mint peak.

## Where the values live

| File | What it holds |
|---|---|
| `src/styles.css` `:root` | Every token above as a CSS variable. Rules use names, not raw values. |
| `src/scene/parts.jsx` `C` | The 3D palette: the same neutrals, tints and accent. Change a colour here and in the CSS together. |
| `index.html` | `theme-color` (`--mist`) and the favicon colours (`--ink`, `--mint`). |

**Phone panels.** On phones (760px wide or less) About and Education show one part at a time behind a two-button switch (`.switch`, `.sw`). The pressed button takes the section tint. Phones 760px tall or less get a compact tier: an h3-size headline, tighter padding and rows. Intro lines that only restate the tab are hidden on phones. Desktop shows everything and has no switch.
