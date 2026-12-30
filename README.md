# Fintech Dashboard

A live market dashboard built with Angular. A WebAssembly library generates the simulated data in a Web Worker.

Live demo: https://fintech-dashboard-5me.pages.dev

## Run

Requires Node.js 26 (the exact version is in `.nvmrc`).

```bash
npm ci
npm start
```

Open http://localhost:4200.

## Test

```bash
npm test                    # watch mode
npm test -- --watch=false   # single run
```

## Build

```bash
npm run build
```

The result is in `dist/fintech-dashboard/browser`.

## Wasm library

The source is in `wasm/assembly/index.ts` (AssemblyScript). `npm start`, `npm test` and `npm run build` compile it first, so use them instead of `ng serve`, `ng test` and `ng build`.

If you change it while `npm start` is running, run `npm run build:wasm` in another terminal.
