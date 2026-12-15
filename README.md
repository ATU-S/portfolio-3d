# Ananthu S, portfolio

One 3D desk scene. Scrolling moves the camera through eight stops: hero, about, PICO, PlantIT, earlier builds, experience, education and contact. Built with Vite, React, react-three-fiber and three.js.

## Run it

Needs Node.js 20 or newer.

```
npm install
npm run dev
```

Open the address it prints, usually http://localhost:5173.

```
npm run build     # production files go to dist/
npm run preview   # serve dist/ locally
```

## Change the content

Everything you read on the site lives in `public/data/`:

| File | What it holds |
| --- | --- |
| `profile.json` | name, email, links, CV file, photo for the frame |
| `sections.json` | the eight stops and their text |
| `projects.json` | PICO, PlantIT and the earlier builds |
| `timeline.json` | the sticky notes on the corkboard |
| `education.json`, `certificates.json` | the books stop |
| `credits.json` | the credits page |

To show your photo in the frame, put the image in `public/` and set `photo` in `profile.json`.

## Design

`DESIGN.md` holds the design system: colours, type scale, spacing, shape and components, each with its value and role. The values are CSS variables at the top of `src/styles.css`; the 3D palette in `src/scene/parts.jsx` mirrors the colours, so change both together.

## 3D models

The plant, teacup, vase of flowers and the window-light environment are free models. Credits and licences are on the `/credits` page and in `public/data/credits.json`. Keep that page if you keep the plant, which needs attribution (CC BY 4.0).

The files are in `public/models/` and `public/hdri/`. To use a different model:

1. Optimise it: `node tools/optimize-model.mjs in.glb out.glb` (run `npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions sharp meshoptimizer` first).
2. Put the result in `public/models/` and list it in `src/assets.js`.
3. Wire it into `src/scene/objects.jsx` (`RealPlant`, `Teacup`, `Vase`).

If a model file is missing, the scene falls back to a built-in shape.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository on the `main` branch.
2. In the repository settings, open Pages and set the source to GitHub Actions.

`.github/workflows/pages.yml` builds and publishes on every push. `public/CNAME` points to `ananthus.is-a.dev`.

## URL options

- `?fx=0` turns the heavy effects off, `?fx=1` forces them on.
- `?still` skips the opening sequence, handy for screenshots.
