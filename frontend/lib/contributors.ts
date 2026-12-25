import { unstable_cache } from "next/cache";

/** Everyone else whose pull request was merged, read from GitHub. */

const OWNER = "Mohamediibra7im";

export type Contribution = {
  number: number;
  title: string;
  /** When it was merged. */
  merged: string;
};
export type Contributor = {
  login: string;
  name: string;
  photo: string;
  work: Contribution[];
};

/** The part of GitHub's search answer that is used here. */
export type MergedPull = {
  number: number;
  title: string;
  user: { login: string; type: string; avatar_url: string } | null;
  pull_request: { merged_at: string };
};

/** "fix(profile): decode links" reads "Decode links". */
export function plainTitle(title: string) {
  const text = title.replace(/^[a-z]+(\([^)]*\))?!?:\s*/, "").trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** One entry per person, newest work first inside it. People with the most
 *  merged work lead, then whoever came first. */
export function groupContributors(pulls: MergedPull[]): Contributor[] {
  const people = new Map<string, Contributor>();
  for (const pull of [...pulls].sort((a, b) => b.number - a.number)) {
    const { number, title, user, pull_request } = pull;
    if (user?.type !== "User" || user.login === OWNER) continue;
    const { login, avatar_url: photo } = user;
    const person = people.get(login) ?? { login, name: login, photo, work: [] };
    person.work.push({
      number,
      title: plainTitle(title),
      merged: pull_request.merged_at,
    });
    people.set(login, person);
  }
  return [...people.values()].sort(
    (a, b) =>
      b.work.length - a.work.length ||
      a.work[a.work.length - 1].number - b.work[b.work.length - 1].number,
  );
}

async function github<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: "application/vnd.github+json" },
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
  return res.json();
}

// A failed read throws, so the last good answer stays in the cache.
const mergedPulls = unstable_cache(
  async () => {
    const q = `repo:${OWNER}/upsolve-it is:pr is:merged -author:${OWNER}`;
    const pulls: MergedPull[] = [];
    // GitHub search stops at 1,000 results, ten pages.
    for (let page = 1; page <= 10; page++) {
      const { items } = await github<{ items: MergedPull[] }>(
        `/search/issues?q=${encodeURIComponent(q)}&sort=created&per_page=100&page=${page}`,
      );
      // Only what is shown: the full answer can outgrow the cache's 2 MB.
      for (const { number, title, user, pull_request } of items)
        pulls.push({
          number,
          title,
          user: user && {
            login: user.login,
            type: user.type,
            avatar_url: user.avatar_url,
          },
          pull_request: { merged_at: pull_request.merged_at },
        });
      if (items.length < 100) break;
    }
    return pulls;
  },
  ["contributors-pulls-v1"],
  { revalidate: 86400 },
);

// ponytail: one request per person without a token, 60 an hour. Past that a
// new face shows their login until the next day; add a token if it matters.
const displayName = unstable_cache(
  async (login: string) => {
    const { name } = await github<{ name: string | null }>(`/users/${login}`);
    return name?.trim() || login;
  },
  ["contributors-name-v1"],
  { revalidate: 604800 },
);

/** Null when GitHub cannot answer and nothing is cached yet. */
export async function fetchContributors(): Promise<Contributor[] | null> {
  try {
    const people = groupContributors(await mergedPulls());
    return await Promise.all(
      people.map(async (person) => ({
        ...person,
        name: await displayName(person.login).catch(() => person.login),
      })),
    );
  } catch {
    return null;
  }
}
