# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project overview

This is a uni-app application named **还债人生 (debt-life)**. It targets WeChat Mini Program first and uses Vue 3 Composition API with `<script setup lang="ts">`, TypeScript, Vite, and SCSS. The product abstracts both loans and study goals as "debts" that users repay incrementally.

The backend is WeChat Cloud Development: cloud database collections `debts` and `records`, plus cloud functions under `cloudfunctions/`.

## Common commands

Run commands from the repository root.

```bash
npm install
npm run dev:mp-weixin     # develop WeChat Mini Program output in dist/dev/mp-weixin
npm run build:mp-weixin   # production WeChat Mini Program output in dist/build/mp-weixin
npm run dev:h5            # H5 development build
npm run build:h5          # H5 production build
npm run type-check        # vue-tsc --noEmit
```

There is no configured `npm test` script or automated test framework. Validate code changes with `npm run type-check`; validate UI/platform behavior by running the relevant `dev:*` target and testing in WeChat Developer Tools or H5.

Other platform targets follow the matching `dev:*` and `build:*` scripts in `package.json`.

## Architecture

- `src/main.ts` creates the Vue SSR app factory required by uni-app.
- `src/App.vue` initializes WeChat Cloud via `wx.cloud.init({ env: 'debt-life', traceUser: true })` and defines global page styles and reusable global utility classes.
- `src/pages.json` is the route and tabBar source of truth. Current routed pages are:
  - `pages/index/index` — debt pool home, overall progress, active/settled debt lists, repayment flow.
  - `pages/stats/stats` — progress statistics, calendar/records/export-oriented view.
  - `pages/add/add` — add debt form.
- `src/types/debt.ts` defines the domain model: `Debt`, `Record`, `DebtDisplay`, `StatsOverview`, and `DebtType`.
- `src/utils/helpers.ts` contains pure domain calculations and display formatting: progress, remaining days, stats aggregation, date formatting, and study-to-money conversion.
- `src/utils/cloud-db.ts` is the frontend database service layer. It wraps `wx.cloud.database()` access for `debts` and `records`, calls the `login` cloud function, performs cold-start initialization, and exports all data as JSON.
- `src/components/` contains reusable UI pieces such as the progress ring, debt cards, repayment modal, and confetti animation.
- `cloudfunctions/login` returns WeChat context identifiers, especially `OPENID`.
- `cloudfunctions/initDebts` seeds default debts for first use, though the frontend `checkAndInit()` also contains a client-side seeding path.
- `src/backup/` contains old page backups and should not be treated as active routing unless `src/pages.json` is changed.
- `dist/` is generated output; do not edit it by hand unless the user explicitly asks.

## Data model and cloud setup

The cloud database uses two collections:

- `debts`: `_id`, `_openid`, `name`, `type` (`loan` or `study`), `total`, `paid`, `deadline`, `remark`, `createTime`.
- `records`: `_id`, `_openid`, `debtId`, `debtName`, `amount`, `type`, `date`.

Collection permissions should be **仅创建者可读写** so `_openid` isolates user data. See `CLOUD_SETUP.md` for deployment details. WeChat Developer Tools imports `dist/dev/mp-weixin`; cloud functions may need separate upload/deploy and `cloudfunctionRoot: "cloudfunctions/"` configuration.

## Styling and product design constraints

The visual direction is documented in `.impeccable.md`: an industrial **Data Terminal / Command Center** style, not generic neon AI visuals. Preserve these constraints when changing UI:

- Warm dark backgrounds with amber as the dominant accent.
- Loan is semantic red; study is semantic green.
- Sharp rectangular panels with very small radii, not rounded card-heavy UI.
- Reusable `.panel` and `.panel-inner` corner L-line decorations in `src/App.vue` are a core differentiator.
- Use `rpx` units and scoped SCSS. Shared tokens live in `src/uni.scss`.
- WeChat Mini Program CSS constraints apply: avoid relying on unsupported modern CSS such as `oklch`, container queries, or external web fonts.
- Use the system font stack only and maintain readable contrast.

## Conventions

- Use `@/*` imports for files under `src`.
- Use uni-app APIs such as `uni.navigateTo`, `uni.showToast`, `uni.showModal`, and lifecycle hooks from `@dcloudio/uni-app` for platform interactions.
- Keep `src/pages.json`, `src/manifest.json`, root `manifest.json`, and cloud environment changes deliberate because they affect routing, platform metadata, permissions, and deployment.
- `AGENTS.md` exists but contains some stale page references; prefer the current `README.md`, `src/pages.json`, and actual `src/` tree for active architecture.
