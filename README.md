# Photo Book

A photo-book layout app built with React, TypeScript and Vite, with AI-written captions. It is a practice project: I built it to learn the problem space behind products like photo books, and to practice working with Claude Code using a project `CLAUDE.md`. It is not production software.

<!-- Add a screenshot or GIF here, e.g. ![Photo Book](docs/screenshot.png) and ![Page turn](docs/page-turn.gif) -->

## What it does

- **Lays out photos on book pages.** Choose a template (Grid, Hero, Mosaic, Single), photos per page and gap.
- **Shows an open book.** Two facing pages with a center fold, paper texture and a page-turn animation. Navigate with the arrow buttons or the keyboard.
- **Enlarges any photo.** Click a photo to open it in a larger view.
- **Writes captions with an AI model.** Claude looks at each photo and writes a short caption in a chosen tone (warm, playful or poetic). Captions can be edited, and your edits are saved in the browser.
- **Reorders by drag and drop.** Drag a photo onto another to swap them.
- **Styles the page.** Paper color swatches, paper texture, rounded corners, and a light or dark theme.
- **Handles failure.** If a photo fails to load or the caption server is down, the rest of the book keeps working.

## How it is built

- **Pure layout functions.** Every template is a pure function: `(photos, pageWidth, pageHeight, options) => placements`. There is no UI inside them, so they are easy to unit test (no overlaps, everything inside the page, one placement per photo, edge cases for 0 and 1 photos). Adding a template means adding one function and one registry entry.
- **Canvas rendering.** Pages are drawn on a canvas from the placements. Clicks and drags are resolved by hit-testing against the same placements.
- **Pagination.** A pure `paginate` function splits the photo list into pages, and each page goes through the same layout code.
- **Caption server.** A small Node server holds the API key, so it never reaches the browser. For each photo it downloads the image (https only, an allowlisted host, an image content type and a size limit), sends it to Claude and returns a short caption.
- **Caching.** Captions are cached in memory by photo, tone and in-flight request, so repeat requests do not call the model again and concurrent requests share one call. The cache is cleared when the server restarts.
- **Prompting.** The caption prompt asks for one concrete detail, a length cap, a banned list of stock phrases and example voices, and it forbids guessing names, ages or relationships.
- **Project rules.** A `CLAUDE.md` records the stack, conventions, commands and definition of done, and tests are written before features.

## Getting started

Requirements: a recent Node (22.18 or newer; the caption server runs its TypeScript directly) and an Anthropic API key.

```bash
# 1. Install dependencies
npm install

# 2. Configure the caption server
cp server/.env.example server/.env
# edit server/.env and set ANTHROPIC_API_KEY=your_key_here

# 3. Start the caption server (port 8787)
npm run server

# 4. In another terminal, start the app (port 5173)
npm run dev
```

Open http://localhost:5173. The dev server proxies `/api` to the caption server.

Other scripts:

| Command | What it does |
|---|---|
| `npm test` | Runs the unit tests once (Vitest) |
| `npm run lint` | Lints the code (ESLint) |
| `npm run build` | Type-checks and builds for production |
| `npm run preview` | Serves the production build locally |

> The `.env` file is ignored by git. Never commit an API key.

## Photos

The demo uses a fixed list of family photos from [Pexels](https://www.pexels.com). Photos are loaded from Pexels at runtime and are not stored in this repository. All photos belong to their photographers and are used under the [Pexels license](https://www.pexels.com/license/).

## What I would do next

- Store captions in Redis (or a database) with a TTL, instead of in memory.
- Generate captions in a background queue, so the page never waits on the model.
- Let users upload their own photos, with direct-to-storage uploads and a CDN.
- Save and reload books, and export pages at print resolution.
- Add end-to-end tests for dragging, page turns and the enlarged view.

## Tech

React, TypeScript, Vite, Canvas, Node, the Anthropic API, Vitest, ESLint.
