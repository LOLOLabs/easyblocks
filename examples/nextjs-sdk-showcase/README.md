# LOLOLabs Easyblocks SDK — Next.js 15 + React 19 Showcase

Standalone Next.js 15 App Router showcase consuming all 6 packages of the **LOLOLabs Easyblocks SDK**:

- `@lololabs/easyblocks-core` (`^1.0.0`)
- `@lololabs/easyblocks-canvas` (`^1.0.0`)
- `@lololabs/easyblocks-editor` (`^1.0.0`)
- `@lololabs/easyblocks-design-system` (`1.0.0` local `.tgz`, ready for npm publish)
- `@lololabs/easyblocks-utils` (`1.0.0` local `.tgz`, ready for npm publish)
- `@lololabs/easyblocks-reduce-css-calc` (`1.0.0` local `.tgz`, ready for npm publish)

## Routes

- **`/`** — Architecture overview, 6-package manifest, filterable **Original / `@swell/easyblocks` vs. LOLOLabs SDK** comparison matrix, and interactive code snippets.
- **`/studio`** — Full drag-and-drop Studio embedding `<EasyblocksEditor />` with custom color/space widgets (`@lololabs/easyblocks-design-system`), a 280px Left Components & Layers drawer (`@lololabs/easyblocks-utils` `deepClone`, `deepCompare`, `cleanString`, `uniqueId`), `heightMode="container"`, zero-reload page switching, `documentRevision` resets, and `theme="studio" | "classic"` toggling across 15 block definitions.
- **`/preview`** — Production renderer executing `buildDocument()` + `<Easyblocks />` on documents saved in `IndexedDBBackend`, with live `en-US` / `es-ES` locale switching and compiled Stitches CSS inspection.
- **`/packages`** — Live **Design System, Utils & CSS Calc Lab** demonstrating `@lololabs/easyblocks-design-system` controls, `@lololabs/easyblocks-reduce-css-calc` live expression evaluation, and `@lololabs/easyblocks-utils` path/comparison helpers.
- **`/canvas`** — Dedicated lightweight iframe runtime (`<EasyblocksCanvasRuntime />`) importing zero editor UI, `styled-components`, or `final-form`.

## Run Locally

```bash
cd examples/nextjs-sdk-showcase
pnpm install
pnpm run typecheck
pnpm run build
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000).
