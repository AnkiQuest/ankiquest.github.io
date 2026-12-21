# AnkiQuest companions

The gallery at <https://ankiquest.github.io>: the art matrix of every companion by every item of the pose list (Art's `poses.json`), each cell drawn, empty (naming the fallback the apps show) or missing; a page per companion with what it is missing, why and the issue tracking it; the archive, apart from current art; and the apps that work with AnkiQuest, the third-party app forks AnkiQuest/Infra lists. Every picture card shows who made it, its author and its licence, from Art's `manifest.json` ([art/](art/README.md)):

- Shigeyuki's original art: files of his Anki-tan asset pack, unchanged. Each companion page lists them apart from the art we made; the archive page links his own Anki-tan page instead of showing his pack, and names the pack files the apps use;
- art we made: derivatives of Shigeyuki's Anki-tan (CC BY-SA 4.0) and AnkiQuest's own companions (AGPL-3.0-or-later), in use (the masters, on the matrix and companion pages) or retired (Art's archive, on the archive page; Anki-tan's retired art is not shown).

Anki-tan chibi has her own column and page as a future companion.

The gallery reads pack IDs and display names from Art's `packs.json`, poses and fallbacks from `poses.json`, and original pictures and credits from `manifest.json`. AnkiQuest-Server's `tests/fixtures/companion_unlock.json` lists the live and planned companions. The two sources must agree on companion IDs before a build can replace the published gallery. `src/manifest.ts` copies each picture to `files/<Art path>` and the gallery generates two WebP previews. Unlisted pictures and unknown licences fail the build.

`src/art-release.ts` downloads the release pinned in `ankiquest-art.json` and verifies each file's SHA-256. It stages the pack index as `companions.json`, the catalogue name in an Art checkout. AnkiQuest/Infra updates the release pin. The daily Pages workflow picks up Server changes.

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/AnkiQuest/AnkiQuest-Server server
git -C server sparse-checkout set tests/fixtures  # server master's fixtures
node src/art-release.ts ankiquest-art.json .art   # stage into a new or empty directory
node src/build.ts server .art _site                # from that data
node src/build.ts server .art _site coverage.json  # or trusts a matrix JSON
node src/build.ts server .art _site --infra infra  # with an AnkiQuest/Infra checkout: the apps page
```

Run it in the dev shell (`nix develop`), which has Node 22 and `cwebp`. `npm test` checks how the JSON and Art's manifest become pages, and the mapping tool. The `pages` workflow builds and deploys on every push to `master` and daily.

## Mapping tool

`mapping.html` chooses which picture of Art each companion shows for every slot: the core moods, extensions, launcher icons and moment and notification pictures of Art's `poses.json`, and the monochrome launcher icon the exporter makes. A slot without a picture shows its fallback, or for a core mood its `core_fallbacks` entry (happy and streak show hopeful while undrawn). Each row says in plain words where the apps show the slot (`src/slots.ts`; a new pose without a note there fails the build) and its framing rule: head only for the face and launcher icons, full body for the rest, warned about, not blocked, when a master's `framing` in `manifest.json` disagrees. A click on a cell opens a picker of every picture in Art, archive and Shigeyuki's pack included. Changes stay in the page, with a draft in the browser's storage; the page lists them against `manifest.json` and exports JSON in the shape of its `masters` (`from` names an archive picture to copy to `file`), to attach to a pull request or issue changing `art/` or hand to an agent. The build writes its data to `mapping.json` (`src/mapping.ts`); `site/mapping.ts` is the page's script.

## Wiring map

`wiring.html` shows how the AnkiQuest repositories, their upstreams and packages feed each other (submodules, Maven, Cargo, flake inputs, reusable workflows, pinned Server data, `AGENTS.md`, upstream merges, watched sources) and which pins are out of date. Its data, `wiring.json`, comes from `src/wiring.ts`, which reads every repository's default branch with git and the GitHub API:

```sh
node src/wiring.ts wiring.json
npm ci
node src/wiring-mermaid.ts
```

`src/wiring-mermaid.ts` writes the same map as Mermaid, `wiring.mmd` (one subgraph per lane, for agents), and renders it with mermaid-cli to `wiring.svg` and `wiring-dark.svg`, which the page shows. The site serves `wiring.json`, `wiring.mmd` and both SVGs at its root. `npm test` checks that the committed files match `wiring.json` and needs `npm ci` first; set `PUPPETEER_EXECUTABLE_PATH` to use a Chromium already installed. Every edge joins one pair of nodes and lists each kind of link between them (a Cargo pin and a watched source of the same repository are one edge), with each fact's pin and file.

The `wiring` workflow runs both daily and opens a pull request when the map changes. Private repositories are never read: the page shows them only as nodes with their links to AnkiQuest repositories.

The page lays the map out by hand: `LAYOUT` in `site/wiring.ts` places every node in a lane (upstreams, core, clients, app forks, server and web, shared infrastructure), so the picture stays the same between regenerations. A new node is placed at the bottom of its lane until it gets an entry there.

## Licence

AGPL-3.0-or-later ([LICENSE](LICENSE)). The pictures under `art/` keep their own licence ([art/LICENSE](art/LICENSE), and [art/anki-tan/LICENSE](art/anki-tan/LICENSE) for Anki-tan); the gallery shows each picture's author and licence from its manifest, and each companion page its licence and credit.
