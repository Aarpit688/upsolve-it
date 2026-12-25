"use client";

import Link from "next/link";
import { useUser } from "@/hooks/auth";

const guest = [
  { label: "Log in", href: "/login" },
  { label: "Create an account", href: "/signup" },
  { label: "Reset password", href: "/reset-password" },
];
const member = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Profile", href: "/profile" },
  { label: "Settings", href: "/settings" },
];

/** The footer's Account links: the ways in, or a member's own pages. */
export default function FooterAccount() {
  const { user } = useUser();
  return (
    <nav aria-label="Account">
      <h2>Account</h2>
      <ul>
        {(user ? member : guest).map((link) => (
          <li key={link.href}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
