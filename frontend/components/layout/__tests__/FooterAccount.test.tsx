import { render, screen } from "@testing-library/react";
import FooterAccount from "@/components/layout/FooterAccount";

let user: { username: string } | null = null;
jest.mock("@/hooks/auth", () => ({
  useUser: () => ({ user, isLoading: false }),
}));

const links = () =>
  screen
    .getAllByRole("link")
    .map((a) => [a.textContent, a.getAttribute("href")]);

describe("FooterAccount", () => {
  it("offers a visitor the ways in", () => {
    user = null;
    render(<FooterAccount />);
    expect(links()).toEqual([
      ["Log in", "/login"],
      ["Create an account", "/signup"],
      ["Reset password", "/reset-password"],
    ]);
  });

  it("offers a signed-in member their own pages instead", () => {
    user = { username: "mona" };
    render(<FooterAccount />);
    expect(links()).toEqual([
      ["Dashboard", "/dashboard"],
      ["Profile", "/profile"],
      ["Settings", "/settings"],
    ]);
  });
});
