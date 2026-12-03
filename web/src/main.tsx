import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/archivo/wdth.css";
import "@fontsource/barlow-condensed/latin-700.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/ui.css";
import "./styles/layout.css";
import "./styles/workouts.css";
import "./styles/site.css";
import "./styles/website-editor.css";
import { App } from "./App.tsx";
import { SessionProvider } from "./lib/session.tsx";
import { ToastProvider } from "./components/ui/Toast.tsx";
import { captureInstallPrompt } from "./lib/install.ts";
import { registerServiceWorker } from "./lib/push.ts";
import { startTheme } from "./lib/theme.ts";

startTheme();
captureInstallPrompt();
void registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <SessionProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </SessionProvider>
  </StrictMode>,
);
