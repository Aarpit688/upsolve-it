import { linkError, normalizeLink, profileLinkList } from "../profileLinks";

it("reduces a pasted profile URL to the username", () => {
  expect(normalizeLink("github", "https://github.com/octocat")).toBe("octocat");
  expect(normalizeLink("github", " github.com/octocat/ ")).toBe("octocat");
  expect(
    normalizeLink("github", "https://github.com/octocat/hello-world"),
  ).toBe("octocat");
  expect(
    normalizeLink("linkedin", "https://www.linkedin.com/in/mona-adel-1a2b3c/"),
  ).toBe("mona-adel-1a2b3c");
  expect(
    normalizeLink("linkedin", "https://eg.linkedin.com/in/mona-adel?trk=x"),
  ).toBe("mona-adel");
  expect(normalizeLink("x", "https://twitter.com/@jack")).toBe("jack");
  expect(normalizeLink("atcoder", "https://atcoder.jp/users/tourist")).toBe(
    "tourist",
  );
  expect(normalizeLink("leetcode", "leetcode.com/u/lee215/")).toBe("lee215");
});

it("keeps plain usernames, without a leading @", () => {
  expect(normalizeLink("github", "  octocat ")).toBe("octocat");
  expect(normalizeLink("x", "@jack")).toBe("jack");
  expect(linkError("github", "octo-cat")).toBeNull();
  expect(linkError("linkedin", "mona-adel-1a2b3c")).toBeNull();
  expect(linkError("github", "")).toBeNull();
});

it("leaves a URL of another platform alone and says what is expected", () => {
  const pasted = "https://www.linkedin.com/in/mona-adel";
  expect(normalizeLink("github", pasted)).toBe(pasted);
  expect(linkError("github", pasted)).toMatch(/GitHub username/);
  expect(normalizeLink("github", "https://evilgithub.com/octocat")).toMatch(
    /^https:/,
  );
  expect(linkError("github", "-octocat")).not.toBeNull();
  expect(linkError("x", "a".repeat(16))).not.toBeNull();
});

it("accepts only https addresses for the website", () => {
  expect(normalizeLink("website", "your-site.com")).toBe(
    "https://your-site.com",
  );
  expect(linkError("website", "https://your-site.com/about")).toBeNull();
  for (const bad of [
    "http://your-site.com",
    "javascript:alert(1)",
    "data:text/html,hi",
    "https://user:pass@your-site.com",
    "https://localhost",
    "https://your-site.com/<script>",
  ]) {
    expect(linkError("website", normalizeLink("website", bad))).not.toBeNull();
  }
});

it("builds hrefs from usernames and drops anything that is not one", () => {
  expect(
    profileLinkList({
      github: "octocat",
      linkedin: "",
      x: "javascript:alert(1)",
      website: "https://your-site.com/",
      atcoder: "tourist",
    }),
  ).toEqual([
    {
      key: "github",
      label: "GitHub",
      username: "octocat",
      href: "https://github.com/octocat",
    },
    {
      key: "website",
      label: "Website",
      username: "your-site.com",
      href: "https://your-site.com/",
    },
    {
      key: "atcoder",
      label: "AtCoder",
      username: "tourist",
      href: "https://atcoder.jp/users/tourist",
    },
  ]);
  expect(profileLinkList(undefined)).toEqual([]);
});

it("accepts accented letters in LinkedIn usernames and encodes the href", () => {
  expect(linkError("linkedin", "josé-garcía-123")).toBeNull();
  expect(linkError("linkedin", "a/b")).not.toBeNull();
  expect(profileLinkList({ linkedin: "josé-garcía-123" })).toEqual([
    {
      key: "linkedin",
      label: "LinkedIn",
      username: "josé-garcía-123",
      href: "https://www.linkedin.com/in/jos%C3%A9-garc%C3%ADa-123",
    },
  ]);
});

it("decodes a pasted LinkedIn link with percent-encoded letters", () => {
  const username = normalizeLink(
    "linkedin",
    "https://www.linkedin.com/in/jos%C3%A9-garc%C3%ADa-123",
  );
  expect(username).toBe("josé-garcía-123");
  expect(linkError("linkedin", username)).toBeNull();
  expect(
    normalizeLink(
      "linkedin",
      "https://www.linkedin.com/in/jos%C3%A9-garc%C3%ADa-123/?trk=x",
    ),
  ).toBe("josé-garcía-123");
});

it("returns usernames in NFC form, so é stored as e + U+0301 becomes one letter", () => {
  const composed = "jos\u00e9-garc\u00eda-123";
  const decomposed = "jose\u0301-garci\u0301a-123";
  expect(decomposed).not.toBe(composed);
  expect(normalizeLink("linkedin", decomposed)).toBe(composed);
  expect(
    normalizeLink(
      "linkedin",
      "https://www.linkedin.com/in/jose%CC%81-garci%CC%81a-123",
    ),
  ).toBe(composed);
  expect(
    linkError("linkedin", normalizeLink("linkedin", decomposed)),
  ).toBeNull();
});

it("keeps a malformed percent-encoded link as typed and rejects it", () => {
  const pasted = "https://www.linkedin.com/in/%E0%A4%A";
  expect(() => normalizeLink("linkedin", pasted)).not.toThrow();
  const value = normalizeLink("linkedin", pasted);
  expect(value).toBe("%E0%A4%A");
  expect(linkError("linkedin", value)).toMatch(/LinkedIn username/);
});

it("leaves plain usernames and unencoded links unchanged", () => {
  expect(normalizeLink("linkedin", "mona-adel-1a2b3c")).toBe(
    "mona-adel-1a2b3c",
  );
  expect(normalizeLink("linkedin", "josé-garcía-123")).toBe("josé-garcía-123");
  expect(normalizeLink("github", "https://github.com/octocat")).toBe("octocat");
  expect(normalizeLink("x", "@jack")).toBe("jack");
});
