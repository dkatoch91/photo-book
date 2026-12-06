cd ~/Documents/projects/photo-book/app
cat > CLAUDE.md << 'EOF'
# Photo Book Layout Mini-App

## What this is
A small app where users pick photos and see them arranged on a page
with a live canvas preview. Practice project for a Shutterfly-style role.

## Stack
React + TypeScript (Vite), GraphQL (graphql-yoga) later, Vitest for tests.

## Rules
- TypeScript strict mode; no `any`.
- Layout logic lives in `src/layout/` as pure functions (no React inside).
- Every function in `src/layout/` gets a unit test next to it.
- Small functions, descriptive names, no comments that just repeat the code.
- Use function components and hooks only.

## Commands
- `npm run dev` start the app
- `npm test` run tests
- `npm run lint` lint

## Definition of done
- Types compile, tests pass, lint is clean.
- Run npm test and npm run lint before saying a task is done.
EOF
