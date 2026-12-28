# portfolio3d

My portfolio as an interactive 3D room, made with Three.js, GSAP, Tailwind and Vite. No framework.

## Commands

```sh
npm ci          # install the exact versions of package-lock.json
npm run dev     # dev server on http://localhost:5173
npm run build   # production build in build/
npm run videos  # makes the videos start faster, to run after adding one (needs ffmpeg)
npm run check   # finds missing files and translations, also done by GitHub on each push
npm run preview # opens the production build
```

## Deployment

- The site must be served from the root of a domain.
- The routes (`/projects`, `/projects/:id`) only exist in the browser, so the host has to
  return `index.html` for unknown paths ("single page application" or "SPA fallback" setting).

## Where things are

| Path | Content |
| --- | --- |
| `index.html` | the page: menu, About, CV and Contact |
| `src/main.js` | entry point: what to show for each address |
| `src/scene/stage.js` | renderer, animation loop, mouse on 3D objects |
| `src/scene/room.js` | the room and its interactions (rocket, cube, lamp) |
| `src/scene/space.js` | the earth, the stars and the grid of projects |
| `src/scene/rocket.js`, `exhaust.js` | the rocket of the flight, shared by the room and space, and its fire |
| `src/ui` | the HTML parts: menu, scroll of the home page, filters, project pages, CV |
| `src/data/projects.js` | list of projects |
| `src/data/age.js` | birth date, for the age in the About text |
| `src/translations.json` | all the texts, keep the same keys in `en` and `fr` |

Textures bigger than 4096 px don't load on many phones: resize them before adding them.

## Change the room

Export it from Blender to `src/assets/models` as a `.glb` with Draco compression. Everything in the
file is shown, no code to write. Only the objects used by an interaction are searched by name in
`room.js`: `Rocketv2`, `Cube.099`, `Cylinder.007` (gear), `MiniLampe`, `screen.001` and `arcadeScreen.001`.

Keep the file small, it is most of the loading time: resize the textures to 1024 px, use JPEG, and only
export the animation of the cube (the animations of the other objects weighed more than the room itself).
