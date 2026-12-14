// The apps that work with AnkiQuest: AnkiQuest's forks of third-party
// AnkiDroid companion apps. Read from an AnkiQuest/Infra checkout on every
// build, so the page follows Infra: the forks are the "Third-party app
// forks" of agents/shared.md, in that order; each one's sentence is its row
// of the repository table there, and its upstream comes from
// sync/forks.json. Pure functions; build.ts reads the files.

/** Infra's files the page is made from. */
export const INFRA_FILES = { forks: "sync/forks.json", shared: "agents/shared.md" };

/** The organization the forks live in. */
const ORG = "AnkiQuest";

/** One app on the page. */
export interface App {
  /** The fork's name in the organization, such as garmanki. */
  name: string;
  /** Upstream's owner/name. */
  upstream: string;
  /** What the app does, from the repository table. */
  purpose: string;
}

/** An entry of sync/forks.json. */
interface ForkEntry {
  fork: string;
  upstream: string;
}

/** The bullet in shared.md that lists the third-party app forks. */
const APP_FORKS = /^- \*\*Third-party app forks\*\* \(([^)]*)\)/m;

/** The forks the "Third-party app forks" bullet names, in its order. */
export function appForks(shared: string): string[] {
  const found = APP_FORKS.exec(shared);
  if (found === null) {
    throw new Error(`${INFRA_FILES.shared}: no "Third-party app forks" bullet`);
  }
  return found[1].split(",").map((name) => name.trim().replace(`${ORG}/`, ""));
}

/** The repository table's sentence for each repository, by name. */
export function purposes(shared: string): Map<string, string> {
  const rows = new Map<string, string>();
  for (const line of shared.split("\n")) {
    const cells = line.split("|").map((cell) => cell.trim());
    // A row is "| name | upstream | purpose |": five cells with the empty ends.
    if (cells.length !== 5 || cells[1] === "" || cells[1] === "Repository" || cells[1].startsWith("---")) {
      continue;
    }
    rows.set(cells[1], cells[3]);
  }
  return rows;
}

/** The apps, from forks.json and shared.md. Fails on a fork either lacks. */
export function apps(forksJson: string, shared: string): App[] {
  const forks = new Map((JSON.parse(forksJson) as ForkEntry[]).map((entry) => [entry.fork, entry.upstream]));
  const sentences = purposes(shared);
  return appForks(shared).map((name) => {
    const upstream = forks.get(`${ORG}/${name}`);
    if (upstream === undefined) {
      throw new Error(`${name}: not in ${INFRA_FILES.forks}`);
    }
    const purpose = sentences.get(name);
    if (purpose === undefined) {
      throw new Error(`${name}: no row in the repository table of ${INFRA_FILES.shared}`);
    }
    return { name, upstream, purpose };
  });
}

/** The fork's page on GitHub. */
export function forkUrl(app: App): string {
  return `https://github.com/${ORG}/${app.name}`;
}

/** The release the fork's nightly workflow replaces on every push to master. */
export function nightlyUrl(app: App): string {
  return `${forkUrl(app)}/releases/tag/nightly`;
}

/** Upstream's page on GitHub. */
export function upstreamUrl(app: App): string {
  return `https://github.com/${app.upstream}`;
}
