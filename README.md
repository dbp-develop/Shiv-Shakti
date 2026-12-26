# Shiv-Shakti

An interactive 3D map of the Shakti Peethas and Jyotirlingas, with grouped lists, region pages, temple pages, and a visit plan saved in the browser. A static site built with Vite, TypeScript and Preact, deployed to GitHub Pages at https://dbp-develop.github.io/Shiv-Shakti/. No backend and no API keys.

The map is the home view (`#/`). Temple pages stay at `#/<temple-id>`. Browse, regions and the planner are `#/browse`, `#/regions`, `#/region/<region>` and `#/planner`.

## Scripts

- `npm run dev` - start the dev server
- `npm run build` - production build into `dist/` (base `/Shiv-Shakti/`, override with `VITE_BASE`)
- `npm run preview` - serve the built site
- `npm test` - run unit and content tests (Vitest)
- `npm run typecheck` - `tsc --noEmit`
- `npm run check` - typecheck + tests
- `npm run test:e2e` - Playwright end-to-end tests
- `npm run credits` - generate photo credits

## Licence

Apache-2.0, see `LICENSE`.
