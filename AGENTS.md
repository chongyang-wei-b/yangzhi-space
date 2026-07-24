# Repository Guidelines

## Project Structure & Module Organization

This repository is a uni-app application built with Vue 3, TypeScript, Vite, and Sass. Application code lives in `src/`:

- `src/pages/` contains route-level pages: `index`, `calendar`, `counter`, and `note`.
- `src/App.vue` and `src/main.ts` provide application bootstrapping and global lifecycle behavior.
- `src/pages.json` defines routes and navigation; `src/manifest.json` defines uni-app platform settings.
- `src/uni.scss` contains shared design variables, and `src/static/` stores image assets.
- `dist/` is generated output and should not be edited by hand.

The primary target is WeChat Mini Program, with H5, App, and other mini-program targets supported by the existing npm scripts.

## Build, Test, and Development Commands

Run these from the repository root after `npm install`:

```bash
npm run dev:mp-weixin   # develop the WeChat Mini Program
npm run dev:h5          # develop the H5 build
npm run build:mp-weixin # create a production WeChat build in dist/build/mp-weixin
npm run type-check      # run vue-tsc without emitting files
```

Import `dist/dev/mp-weixin` into WeChat Developer Tools for mini-program testing. Other platforms follow the matching `dev:*` and `build:*` scripts in `package.json`.

## Coding Style & Naming Conventions

Use `<script setup lang="ts">` in Vue components, two-space indentation, and the existing TypeScript/Vue style. Use PascalCase for reusable component names and lowercase directory names for pages. Keep page files named `index.vue` or after their page feature. Use the `@/*` alias for imports from `src`, `rpx` for dimensions, and scoped SCSS with variables from `uni.scss` for page styles. Use uni-app APIs such as `uni.navigateTo` and `uni.showModal` for platform interactions.

## Testing Guidelines

No automated test framework or `npm test` script is configured. Every change should pass `npm run type-check`; UI changes should also be exercised in the relevant H5 or platform developer tool, including navigation and empty/error states.

## Commit & Pull Request Guidelines

This checkout has no readable Git history, so no existing commit convention can be verified. Use short imperative subjects with a focused scope, for example `feat: add note editing` or `fix: correct counter reset`. Pull requests should explain the behavior change, list validation commands, identify target platforms, and include screenshots or recordings for visible UI changes. Keep generated `dist/` output and unrelated refactors out of the change unless explicitly required.

## Configuration & Security

Do not commit secrets, local IDE settings, or generated platform output. Review changes to `manifest.json`, `src/manifest.json`, and `pages.json` carefully because they affect platform permissions, app metadata, and routing.
