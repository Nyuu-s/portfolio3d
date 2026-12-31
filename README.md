# portfolio3d

My portfolio as an interactive 3D room, made with Three.js, GSAP, Tailwind and Vite. No framework.

## Commands

```sh
npm ci          # install the exact versions of package-lock.json
npm run dev     # dev server on http://localhost:5173
npm run build   # production build in build/
npm run sync    # updates the projects from portfolio2d, see below
npm run videos  # makes the videos start faster, done by the sync (needs ffmpeg)
npm run check   # finds missing files and translations, also done by GitHub on each push
npm run preview # opens the production build
```

## Projects

They come from [portfolio2d](https://github.com/Nyuu-s/portfolio2d), which is the reference: add or
change a project there, then update this site.

```sh
npm run sync                      # from the main branch on GitHub
npm run sync -- ../portfolio2d    # from a folder, to try something that is not pushed
git diff --stat                   # what changed
```

Then commit the result. Only the new images and videos are downloaded, the ones that are not used
anymore are deleted. Never edit `src/data/synced` and `public/synced`, the next sync replaces them.

portfolio2d is only in english. The french texts are here, and are optional: what is missing is shown in
english. The sync tells which ones to check when the english text changed.

- `src/data/fr.json`: titles, summaries, tags and statuses
- `src/data/fr/<slug>.md`: text of a project, same format as its README in portfolio2d (sync again after a change)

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
| `src/scene/space.js` | the earth, the sun, the stars and the camera |
| `src/scene/ring.js` | the 4 pages of projects around the earth |
| `src/scene/card.js` | the hologram of a project |
| `src/scene/rocket.js`, `exhaust.js` | the rocket of the flight, shared by the room and space, and its fire |
| `src/ui` | the HTML parts: menu, scroll of the home page, filters and arrows, project pages, CV |
| `src/data/projects.js` | gives the projects in the current language |
| `scripts/sync.mjs` | copies the projects from portfolio2d |
| `src/data/age.js` | birth date, for the age in the About text |
| `src/translations.json` | the texts of the site, keep the same keys in `en` and `fr` |

Textures bigger than 4096 px don't load on many phones: resize them before adding them.

## Change the room

Export it from Blender to `src/assets/models` as a `.glb` with Draco compression. Everything in the
file is shown, no code to write. Only the objects used by an interaction are searched by name in
`room.js`: `Rocketv2`, `Cube.099`, `Cylinder.007` (gear), `MiniLampe`, `screen.001` and `arcadeScreen.001`.

Keep the file small, it is most of the loading time: resize the textures to 1024 px, use JPEG, and only
export the animation of the cube (the animations of the other objects weighed more than the room itself).
