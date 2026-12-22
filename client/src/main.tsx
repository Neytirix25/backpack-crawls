import { spaceQueryClient } from "./sdk";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import sceneArena from "./assets/scene-arena.webp";
import sceneBg from "./assets/scene-bg.webp";
import sceneHero from "./assets/scene.webp";
import "./theme.css";

// The painted scenery, handed to theme.css as variables so the bundler
// owns the file paths. Resolved to absolute URLs first: a relative url()
// inside a custom property would otherwise resolve against the stylesheet
// that uses it, not the document, and miss.
const rootStyle = document.documentElement.style;
const asset = (src: string) => `url("${new URL(src, document.baseURI).href}")`;
rootStyle.setProperty("--scene-bg", asset(sceneBg));
rootStyle.setProperty("--scene-arena", asset(sceneArena));
rootStyle.setProperty("--scene-hero", asset(sceneHero));

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

// If you edit this file: keep `<QueryClientProvider client={spaceQueryClient}>`
// wrapping the app (every space shares the SDK's QueryClient), and keep
// BOTH the `hatch-space-root` class AND the `data-hatch-space-root`
// attribute on the outer div. The SDK styles select on
// `.hatch-space-root[data-hatch-space-root]` to apply mobile safe-area
// insets (notches, gesture bars, etc.), correct viewport sizing, and the
// hosting header/chrome offsets — dropping either breaks layout silently.
createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-hatch-space-root>
        <App />
      </div>
    </QueryClientProvider>
  </StrictMode>,
);
