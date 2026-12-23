"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  FormError,
  PasswordField,
  TextField,
} from "@/components/features/auth";
import { useUser } from "@/hooks/auth";
import { apiClient } from "@/lib/apiClient";

/**
 * Deletes the signed-in account for good. The username and the password are
 * both typed again, so it cannot happen by a slip or from an open tab.
 */
export default function DeleteAccountDialog() {
  const { user, logout } = useUser();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!user) return null;

  const matches = username.trim().toLowerCase() === user.username.toLowerCase();

  const onOpenChange = (next: boolean) => {
    if (busy) return;
    setOpen(next);
    if (next) return;
    setUsername("");
    setPassword("");
    setError(null);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!matches) {
      setError("Type your username exactly as it is shown.");
      return;
    }
    if (!password) {
      setError("Enter your password.");
      return;
    }
    setBusy(true);
    try {
      await apiClient.post("/api/users/me/delete", {
        username: username.trim(),
        password,
      });
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : "We could not reach the server. Try again in a minute.",
      );
      setBusy(false);
      return;
    }
    // The account is gone: drop what this browser kept for it, then leave.
    await logout();
    localStorage.clear();
    router.replace("/");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button variant="destructive">
          <Trash2 />
          Delete account
        </Button>
      </DialogTrigger>
      <DialogContent className="gap-5 sm:max-w-md">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="t-h2">Delete your account</DialogTitle>
          <DialogDescription className="t-muted">
            This removes your account, sessions, upsolve queue, streaks, friends
            and profile. It cannot be undone, and we cannot bring it back.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-5">
          <TextField
            id="delete-username"
            label={`Type your username, ${user.username}, to confirm`}
            icon={<UserIcon />}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder={user.username}
            autoComplete="off"
          />
          <PasswordField
            id="delete-password"
            label="Password"
            placeholder="Your current password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
          {error && <FormError>{error}</FormError>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={busy}
            >
              Keep my account
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={busy || !matches || !password}
            >
              {busy ? "Deleting…" : "Delete my account"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
