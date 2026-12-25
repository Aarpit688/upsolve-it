"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import * as Popover from "@radix-ui/react-popover";
import { GitMerge } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Contribution, Contributor } from "@/lib/contributors";
import { cn } from "@/lib/utils";

const REPO = "https://github.com/Mohamediibra7im/upsolve-it";
/** How many lines a card lists before it points to GitHub for the rest. */
const SHOWN = 5;
const out = { target: "_blank", rel: "noopener noreferrer" };

const day = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

const summary = (work: Contribution[]) =>
  `${work.length} pull request${work.length === 1 ? "" : "s"}`;

/** What one person made, in the manner of GitHub's own lists. */
function Card({ person }: { person: Contributor }) {
  const rest = person.work.length - SHOWN;
  return (
    <>
      <a
        href={`https://github.com/${person.login}`}
        {...out}
        className="group flex items-baseline justify-between gap-4 px-4 pb-1 pt-3.5"
      >
        <span className="truncate font-heading text-[24px] font-bold uppercase leading-7 text-ink group-hover:text-accent-ink">
          {person.name}
        </span>
        <span className="t-sm t-muted shrink-0">{summary(person.work)}</span>
      </a>
      <ul className="px-2 pb-2">
        {person.work.slice(0, SHOWN).map((item) => (
          <li key={item.number}>
            <a
              href={`${REPO}/pull/${item.number}`}
              {...out}
              className="flex gap-3 rounded-sm p-2 hover:bg-surface-sunk"
            >
              <GitMerge
                aria-hidden="true"
                className="mt-0.5 size-4 shrink-0 text-accent-ink"
              />
              <span className="min-w-0">
                <span className="block text-[15px] leading-5 text-ink">
                  {item.title}
                </span>
                <span className="t-sm t-muted block">
                  #{item.number} merged on {day.format(new Date(item.merged))}
                </span>
              </span>
            </a>
          </li>
        ))}
        {rest > 0 && (
          <li>
            <a
              href={`${REPO}/pulls?q=${encodeURIComponent(`is:pr is:merged author:${person.login}`)}`}
              {...out}
              className="block rounded-sm py-2 pl-9 pr-2 text-[14px] font-semibold leading-5 text-ink hover:bg-surface-sunk"
            >
              {rest} more on GitHub
            </a>
          </li>
        )}
      </ul>
    </>
  );
}

/** Everyone who helped, as small round photos. Point at one, tap it or press
 *  Enter on it, and a card comes out of the photo with what they made. */
export default function Contributors({ people }: { people: Contributor[] }) {
  const [active, setActive] = useState<string | null>(null);
  const [align, setAlign] = useState<"start" | "end">("start");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Set only when the keyboard opened the card: then focus moves into it, and
  // back to the photo when it closes.
  const keyboardFrom = useRef<HTMLButtonElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const open = (login: string, photo: HTMLButtonElement, keyboard: boolean) => {
    clearTimeout(timer.current);
    keyboardFrom.current = keyboard ? photo : null;
    // Towards the middle of the screen, where there is room.
    const { left, width } = photo.getBoundingClientRect();
    setAlign(left + width / 2 > window.innerWidth / 2 ? "end" : "start");
    setActive(login);
  };
  // Mouse only: a finger opens the card with its tap. The short waits let the
  // pointer cross other photos, and the gap between a photo and its card.
  const wait = (event: PointerEvent, ms: number, then: () => void) => {
    if (event.pointerType !== "mouse") return;
    clearTimeout(timer.current);
    timer.current = setTimeout(then, ms);
  };
  const leave = (event: PointerEvent) =>
    wait(event, 180, () => setActive(null));

  const few = people.length <= 12;
  return (
    <ul className={cn("flex flex-wrap", few ? "gap-3" : "gap-2")}>
      {people.map((person) => (
        <li key={person.login}>
          <Popover.Root
            open={active === person.login}
            onOpenChange={(next) => {
              if (next) return;
              clearTimeout(timer.current);
              setActive((now) => (now === person.login ? null : now));
            }}
          >
            <Popover.Anchor asChild>
              <button
                type="button"
                aria-label={`${person.name}, ${summary(person.work)}`}
                aria-haspopup="dialog"
                aria-expanded={active === person.login}
                onPointerEnter={(event) => {
                  const photo = event.currentTarget;
                  wait(event, 90, () => open(person.login, photo, false));
                }}
                onPointerLeave={leave}
                // A click made by the keyboard has no click count.
                onClick={(event) =>
                  open(person.login, event.currentTarget, event.detail === 0)
                }
                className={cn(
                  "group block overflow-hidden rounded-full outline-offset-2 aria-expanded:outline aria-expanded:outline-2 aria-expanded:outline-accent-ink",
                  few ? "size-16 sm:size-[72px]" : "size-11 sm:size-12",
                )}
              >
                <Avatar className="size-full border-0">
                  <AvatarImage
                    src={person.photo}
                    alt=""
                    className="grayscale transition group-hover:grayscale-0 group-focus-visible:grayscale-0 group-aria-expanded:grayscale-0"
                  />
                  <AvatarFallback>
                    {person.name.slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </button>
            </Popover.Anchor>
            <Popover.Portal>
              <Popover.Content
                side="top"
                align={align}
                sideOffset={3}
                collisionPadding={16}
                aria-label={person.name}
                onOpenAutoFocus={(event) => {
                  if (!keyboardFrom.current) event.preventDefault();
                }}
                onCloseAutoFocus={(event) => {
                  event.preventDefault();
                  keyboardFrom.current?.focus();
                }}
                onPointerEnter={() => clearTimeout(timer.current)}
                onPointerLeave={leave}
                className="z-50 w-[380px] max-w-[calc(100vw-32px)] origin-[var(--radix-popover-content-transform-origin)] rounded-lg border border-line-strong bg-surface shadow-pop outline-none duration-200 animate-in fade-in-0 zoom-in-90 motion-reduce:animate-none"
              >
                <Card person={person} />
                <Popover.Arrow asChild>
                  <svg
                    width="22"
                    height="12"
                    viewBox="0 0 22 12"
                    className="-mt-px fill-surface stroke-line-strong"
                  >
                    <path d="M0 0.5 11 11.5 22 0.5" />
                  </svg>
                </Popover.Arrow>
              </Popover.Content>
            </Popover.Portal>
          </Popover.Root>
        </li>
      ))}
    </ul>
  );
}
