// Stand-ins for the Muse space SDK pieces the game used, so the game runs as
// a plain static site (GitHub Pages). Behaviour matches what a solo crawler
// saw in Muse: one full-height column, nobody else "present", full access.
import { QueryClient } from "@tanstack/react-query";
import type { CSSProperties, ReactNode } from "react";

export const spaceQueryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false, staleTime: Infinity },
  },
});

/** A single phone-shaped screen: the full viewport height, centered, capped
 *  at `maxWidth`. Header and footer rows sit around one `Fill` area. */
function OneScreenRoot({
  maxWidth,
  className = "",
  children,
}: {
  maxWidth?: string;
  className?: string;
  children?: ReactNode;
}) {
  const style: CSSProperties = { maxWidth, height: "100dvh" };
  return (
    <div
      className={`mx-auto flex w-full flex-col ${className}`}
      style={{
        ...style,
        paddingTop: "env(safe-area-inset-top)",
        paddingBottom: "env(safe-area-inset-bottom)",
        paddingLeft: "env(safe-area-inset-left)",
        paddingRight: "env(safe-area-inset-right)",
      }}
    >
      {children}
    </div>
  );
}

function Fill({ scroll = false, children }: { scroll?: boolean; children?: ReactNode }) {
  return (
    <div
      className={`relative min-h-0 flex-1 ${scroll ? "overflow-y-auto overscroll-contain" : "overflow-hidden"}`}
      style={scroll ? { WebkitOverflowScrolling: "touch" } : undefined}
    >
      {children}
    </div>
  );
}

export const OneScreen = Object.assign(OneScreenRoot, { Fill });

interface Viewer {
  you: { role: "owner" | "use" | "view" };
  present: unknown[];
}

/** On a static site every visitor plays their own copy, alone. */
export function useSpaceViewer(): Viewer | null {
  return null;
}

/** The input limits the server's profile schema enforced. */
export const PROFILE_FIELDS = {
  name: { maxLength: 24, required: true, name: "name" },
  motto: { maxLength: 80, name: "motto" },
} as const;
