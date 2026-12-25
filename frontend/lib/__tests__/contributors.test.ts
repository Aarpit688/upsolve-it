import {
  groupContributors,
  plainTitle,
  type MergedPull,
} from "../contributors";

jest.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));

const pull = (
  number: number,
  login: string,
  title = "fix: a thing",
  type = "User",
): MergedPull => ({
  number,
  title,
  user: { login, type, avatar_url: `https://example.com/${login}` },
  pull_request: { merged_at: "2026-12-23T10:00:00Z" },
});

it("drops the commit prefix from a title and keeps the rest", () => {
  expect(plainTitle("fix(profile): decode links")).toBe("Decode links");
  expect(plainTitle("feat!: new queue")).toBe("New queue");
  expect(plainTitle("Rooms: push updates")).toBe("Rooms: push updates");
  expect(plainTitle("Add light mode")).toBe("Add light mode");
});

describe("groupContributors", () => {
  it("puts the most merged work first, then whoever came first", () => {
    const people = groupContributors([
      pull(9, "late"),
      pull(7, "busy"),
      pull(3, "early"),
      pull(8, "busy"),
    ]);
    expect(people.map((person) => person.login)).toEqual([
      "busy",
      "early",
      "late",
    ]);
    expect(people[0].work.map((item) => item.number)).toEqual([8, 7]);
  });

  it("leaves out bots, the owner and deleted accounts", () => {
    expect(
      groupContributors([
        pull(1, "dependabot[bot]", "chore: bump", "Bot"),
        pull(2, "Mohamediibra7im"),
        { ...pull(3, "gone"), user: null },
      ]),
    ).toEqual([]);
  });
});
