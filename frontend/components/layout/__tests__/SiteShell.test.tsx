import { Suspense, useEffect } from "react";
import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import SiteShell from "@/components/layout/SiteShell";

const order: string[] = [];

jest.mock("@/components/layout/NavBar", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/layout/Footer", () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock("@/components/shared/AnnouncementPopup", () => ({
  __esModule: true,
  default: function Popup() {
    useEffect(() => void order.push("pop-up"), []);
    return null;
  },
}));

function Page() {
  useEffect(() => void order.push("page"), []);
  return <p>Page</p>;
}

// An open dialog marks the page behind it as hidden. On a page React has yet
// to take over from the server's HTML, that is a hydration error.
it("takes the page over before the pop-up that can cover it", async () => {
  // react-dom/server needs these, and jsdom has neither
  const { TextEncoder } = await import("node:util");
  const { MessageChannel } = await import("node:worker_threads");
  Object.assign(globalThis, { TextEncoder, MessageChannel });
  const { renderToString } = await import("react-dom/server");

  // what a route with a loading.tsx is: the page in a boundary of its own
  const app = (
    <SiteShell>
      <Suspense fallback="Loading">
        <Page />
      </Suspense>
    </SiteShell>
  );
  const container = document.createElement("div");
  container.innerHTML = renderToString(app);
  await act(async () => {
    hydrateRoot(container, app);
  });
  expect(order).toEqual(["page", "pop-up"]);
});
