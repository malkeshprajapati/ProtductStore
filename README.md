# Product Store

A product catalogue: log in, search, filter and sort products, and view product and profile details.
Data comes from [DummyJSON](https://dummyjson.com).

**Stack:** React 19, TypeScript, Vite, React Router, TanStack Query, Tailwind CSS, Vitest.

## Getting started

Requires Node 22.22.2 or later.

```sh
npm install
npm run dev        # http://localhost:3000
```

The API defaults to `https://dummyjson.com`. To use another, copy `.env.example` to `.env` and set
`VITE_API_BASE_URL`.

| Command             | Purpose                                |
| ------------------- | -------------------------------------- |
| `npm run dev`       | Development server                     |
| `npm run build`     | Type-check and build into `build/`     |
| `npm run preview`   | Serve the production build             |
| `npm test`          | Run the tests                          |
| `npm run lint`      | Lint                                   |
| `npm run typecheck` | Type-check only                        |

## Structure

```
src/
  app/          Providers, routes, global styles and design tokens
  components/   Shared UI and the page layout
  features/     One folder per domain: auth, products, profile
  lib/          API client, session store, environment, formatting
  test/         Test setup and helpers
```

- **Server data** lives in TanStack Query. Components never call `fetch` directly.
- **Filters** live in the URL, so views can be shared and the back button works.
- **The session** lives in `lib/session.ts`. The API client renews expired access tokens and ends the
  session when renewal is rejected.
- **Colours and fonts** are defined once, in `src/app/styles.css`.
