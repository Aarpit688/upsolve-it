import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { Contributor } from "@/lib/contributors";
import Contributors from "../Contributors";

beforeAll(() => {
  global.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

const pull = (number: number) => ({
  number,
  title: `Change ${number}`,
  merged: "2026-12-23T10:00:00Z",
});
const people: Contributor[] = [
  {
    login: "ada",
    name: "Ada Code",
    photo: "https://avatars.githubusercontent.com/u/1",
    work: [9, 8, 7, 6, 5, 4, 3].map(pull),
  },
  {
    login: "ivy",
    name: "Ivy Next",
    photo: "https://avatars.githubusercontent.com/u/2",
    work: [pull(18)],
  },
];

it("opens a person's work from the keyboard and returns to the photo", async () => {
  const user = userEvent.setup();
  render(<Contributors people={people} />);
  expect(screen.queryByRole("dialog")).toBeNull();

  await user.tab();
  await user.keyboard("{Enter}");
  const card = screen.getByRole("dialog", { name: "Ada Code" });
  expect(
    within(card)
      .getByRole("link", { name: /Change 9/ })
      .getAttribute("href"),
  ).toBe("https://github.com/Mohamediibra7im/upsolve-it/pull/9");
  expect(within(card).getAllByText(/merged on 23 Dec 2026/)).toHaveLength(5);
  within(card).getByText("2 more on GitHub");

  await user.keyboard("{Escape}");
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.activeElement).toBe(
    screen.getByRole("button", { name: "Ada Code, 7 pull requests" }),
  );
});

it("opens on a tap and moves to the next person", async () => {
  const user = userEvent.setup();
  render(<Contributors people={people} />);
  const press = (name: string) =>
    user.pointer({
      keys: "[TouchA]",
      target: screen.getByRole("button", { name }),
    });
  await press("Ada Code, 7 pull requests");
  screen.getByRole("dialog", { name: "Ada Code" });
  await press("Ivy Next, 1 pull request");
  screen.getByRole("dialog", { name: "Ivy Next" });
  expect(screen.queryByRole("dialog", { name: "Ada Code" })).toBeNull();
});
