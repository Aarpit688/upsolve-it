import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import DeleteAccountDialog from "../DeleteAccountDialog";

const post = jest.fn();
jest.mock("@/lib/apiClient", () => ({
  apiClient: { post: (...args: unknown[]) => post(...args) },
}));
const logout = jest.fn();
const replace = jest.fn();
jest.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
jest.mock("@/hooks/auth", () => ({
  useUser: () => ({ user: { username: "Petr" }, logout }),
}));

const open = () => {
  render(<DeleteAccountDialog />);
  fireEvent.click(screen.getByRole("button", { name: "Delete account" }));
  return {
    username: screen.getByLabelText(/Type your username/),
    password: screen.getByLabelText("Password"),
    confirm: screen.getByRole("button", { name: "Delete my account" }),
  };
};

beforeEach(() => jest.clearAllMocks());

it("stays locked until the username and a password are typed", () => {
  const { username, password, confirm } = open();
  expect(confirm).toBeDisabled();
  fireEvent.change(password, { target: { value: "Right-pass-1!" } });
  fireEvent.change(username, { target: { value: "Pet" } });
  expect(confirm).toBeDisabled();
  fireEvent.change(username, { target: { value: " petr " } });
  expect(confirm).toBeEnabled();
});

it("shows what the server said and keeps the account signed in", async () => {
  post.mockRejectedValueOnce(new Error("That password is not right."));
  const { username, password, confirm } = open();
  fireEvent.change(username, { target: { value: "Petr" } });
  fireEvent.change(password, { target: { value: "wrong" } });
  fireEvent.click(confirm);
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "That password is not right.",
  );
  expect(post).toHaveBeenCalledWith("/api/users/me/delete", {
    username: "Petr",
    password: "wrong",
  });
  expect(logout).not.toHaveBeenCalled();
});

it("signs out and clears what the browser kept once the account is gone", async () => {
  post.mockResolvedValueOnce({ message: "Account deleted" });
  const { username, password, confirm } = open();
  fireEvent.change(username, { target: { value: "Petr" } });
  fireEvent.change(password, { target: { value: "Right-pass-1!" } });
  fireEvent.click(confirm);
  await waitFor(() => expect(logout).toHaveBeenCalled());
  await waitFor(() => expect(localStorage.clear).toHaveBeenCalled());
  expect(replace).toHaveBeenCalledWith("/");
});
