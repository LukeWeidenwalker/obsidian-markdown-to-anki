# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Dual-mode flashcard generation system that converts Obsidian Markdown notes into Anki flashcards via the AnkiConnect API. Ships as both an Obsidian plugin (TypeScript) and a standalone Python CLI.

## Commands

### TypeScript/Plugin

```bash
npm run build        # Build plugin (TypeScript → JS via Rollup)
npm run dev          # Watch mode for development
npm run copy         # Copy built files to test vault
```

### Python

```bash
npm run test-py      # Run pytest suite
pytest markdown_to_anki/tests  # Run tests directly
```

### End-to-End Tests (Docker required)

```bash
npm run test         # Run all tests (wdio + pytest)
npm run test-wdio    # WebDriver.io e2e tests in Docker container
```

## Architecture

### TypeScript Plugin (`main.ts` + `src/`)

Entry point: `main.ts` — `MyPlugin extends Plugin`

Data flow: User triggers scan → `FileManager` batches all `.md` files → each file parsed by `AbstractFile` → notes extracted as `Note`/`InlineNote`/`RegexNote` → `FormatConverter` converts markdown to HTML → AnkiConnect API requests batched and sent via XHR to port 8765.

Key modules:
- `src/anki.ts` — AnkiConnect API client (add/update/delete notes, store media, manage tags/decks)
- `src/file.ts` — `AbstractFile`: per-file markdown parsing and note ID tracking
- `src/files-manager.ts` — `FileManager`: multi-file batch coordination, folder→deck/tag routing
- `src/note.ts` — `Note`, `InlineNote`, `RegexNote`: parse note text into AnkiConnect format
- `src/format.ts` — `FormatConverter`: markdown→HTML, math (`$...$`/`$$...$$`), cloze, media embeds
- `src/settings.ts` — `SettingsTab`: Obsidian settings UI
- `src/interfaces/` — TypeScript interfaces for settings, notes, fields

### Python Module (`markdown_to_anki/`)

Standalone CLI equivalent to the plugin. Entry point: `markdown_to_anki/src/obsidian_to_anki.py`. Uses INI config files and direct HTTP to AnkiConnect. Tests in `markdown_to_anki/tests/anki/` use pytest and test against a live Anki collection via Docker.

### Testing Infrastructure

- **E2E (TypeScript):** WebDriver.io + Chrome + Docker (`tests/`, `wdio.conf.ts`) — runs Obsidian in a headless container
- **Python:** pytest in `markdown_to_anki/tests/anki/` — covers basic sync, folder decks, image sync, cloze variants
- **Docker:** `Dockerfile` sets up Anki 2.1.60 + Obsidian 1.8.9 + Qt6 for a full integration environment
