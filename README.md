# SoftwareAtlas

An interactive learning workspace for understanding how software applications fit together. It currently includes representative e-commerce, social media and multiplayer game systems.

## Run locally

```sh
npm install
npm run dev
```

Create a production build with `npm run build`.

## Explore

- **Application explorer:** inspect components, change explanation depth, run example requests, and simulate component failures.
- **Architecture lab:** drag building blocks onto a canvas, connect them, review common gaps and animate a request.
- **Technology library:** search concepts, filter by category and follow links between technologies.

Educational diagrams are representative examples. Each module is structured in [`src/data/catalog.json`](src/data/catalog.json) so new categories can be added without changing the view components.

## Structure

- `src/data/catalog.json` — application architectures, scenarios, explanations and technology entries.
- `src/ArchitectureNode.tsx` — reusable React Flow node presentation.
- `src/App.tsx` — explorer, builder, library and shared navigation.
- `src/store.ts` — Zustand workspace state.
- `src/styles.css` — theme tokens, responsive layout and graph styles.

The MVP keeps the builder draft in component state and uses no backend. The data and state boundaries are ready for later progress tracking, accounts and additional content sources.
