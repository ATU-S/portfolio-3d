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
| `profile.json` | name, email, links, CV file, photo for the frame, the skills list |
| `sections.json` | the eight stops and their text |
| `projects.json` | PICO, PlantIT and the earlier builds |
| `timeline.json` | the Experience list; the corkboard shows the first four, and only roles marked `current` show their text in the list |
| `education.json`, `certificates.json` | the books stop |
| `credits.json` | the credits page |

To show your photo in the frame, put the image in `public/` and set `photo` in `profile.json`.

Skills: each group in `skills` (in `profile.json`) has a `label` and a list of `items`. They show under the About text.

To update the CV, replace `public/Ananthu S.pdf` and keep the file name, so the Download CV links keep working.

## Design

`DESIGN.md` holds the design system: colours, type scale, spacing, shape and components, each with its value and role. The values are CSS variables at the top of `src/styles.css`; the 3D palette in `src/scene/parts.jsx` mirrors the colours, so change both together.

## 3D models

The plant, teacup, vase of flowers and the window-light environment are free models. Credits and licences are on the `/credits` page and in `public/data/credits.json`. Keep that page if you keep the plant, which needs attribution (CC BY 4.0).

The files are in `public/models/` and `public/hdri/`. To use a different model:

1. Optimise it: `node tools/optimize-model.mjs in.glb out.glb` (run `npm i --no-save @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions sharp meshoptimizer` first).
2. Put the result in `public/models/` and list it in `src/assets.js`.
3. Wire it into `src/scene/objects.jsx` (`RealPlant`, `Teacup`, `Vase`).

If a model file is missing, the scene falls back to a built-in shape.

## Loading screen

The bar shows real progress: fonts, site data, the 3D code, the models and the first frames. All of them start at
once, and the only fixed delays are about 1 s at the end (the lamp clicks on, then the screen fades). A fast
connection or a cached visit takes roughly a second and a half.

`npm run dev` is much slower than the real site because it serves unbundled code with development checks on. To judge
the loading time, run `npm run build` and then `npm run preview`.

`public/models/laptop.glb` and `desk.glb` are not loaded yet. Add them to `src/assets.js` and `src/scene/loadAssets.js`
when the scene uses them.

## Deploy to GitHub Pages

1. Push this folder to a GitHub repository on the `main` branch.
2. In the repository settings, open Pages and set the source to GitHub Actions.

`.github/workflows/pages.yml` builds and publishes on every push. `public/CNAME` points to `ananthus.is-a.dev`.

## URL options

- `?fx=0` turns the heavy effects off, `?fx=1` forces them on.
- `?still` skips the opening sequence, handy for screenshots.
