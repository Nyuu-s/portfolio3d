# portfolio3d

My portfolio as an interactive 3D room, made with React, Three.js (react-three-fiber) and GSAP.

## Commands

```sh
npm ci          # install the exact versions of package-lock.json
npm start       # dev server on http://localhost:3000
npm run build   # production build in build/
npm run videos  # makes the videos start faster, to run after adding one (needs ffmpeg)
npm run analyze # what takes space in the bundle (after a build)
```

## Deployment

- The site must be served from the root of a domain (`homepage` is `/`).
- The routes (`/projects`, `/projects/:id`) only exist in the browser, so the host has to
  return `index.html` for unknown paths ("single page application" or "SPA fallback" setting).

## Where things are

| Path | Content |
| --- | --- |
| `src/App.js` | 3D canvas and its routes |
| `src/Pages` | HTML part: menu, About, CV, Contact |
| `src/Components/Room` | the room and its interactions (rocket, cube, lamp) |
| `src/Components/SolarSystem.jsx` | earth and grid of projects |
| `src/data/project.js` | list of projects |
| `src/translations.json` | all the texts, keep the same keys in `en` and `fr` |
| `public/draco` | decoder of the 3D model, copied from `three/examples/js/libs/draco/gltf` |
| `public/pdfjs` | PDF worker, copied from `pdfjs-dist/build`. Copy it again when `react-pdf` is updated |

Textures bigger than 4096 px don't load on many phones: resize them before adding them.
