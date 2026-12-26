import "@fontsource/fraunces/400.css";
import "@fontsource/fraunces/600.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "./index.css";

import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { contentFor, pickLang } from "./helpers/content.ts";
import { installErrorReporting } from "./helpers/errorReporting.ts";
import { startVisits } from "./helpers/visits.ts";
import App from "./views/App.tsx";
import ErrorBoundary from "./views/ErrorBoundary.tsx";
import Ready from "./views/Ready.tsx";

installErrorReporting();

const lang = pickLang(location.pathname, navigator.languages ?? []);
document.documentElement.lang = lang;
const content = contentFor(lang);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary text={content.common.error}>
      <App content={content} />
    </ErrorBoundary>
    <Ready />
  </StrictMode>,
);

startVisits();
