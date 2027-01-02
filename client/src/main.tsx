import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
// The fonts come from this site and not from Google, which would otherwise be
// told the address of every visitor. Each package is a list of files, one per
// alphabet, and the browser fetches only the ones the page has letters from.
import "@fontsource/prata";
import "@fontsource-variable/golos-text";
import "./styles/global.css";
import { SiteProvider } from "./site/SiteProvider";

// The admin arrives in pieces, and after a deployment the pieces an open page
// knows by name are gone. Loading the page again brings the new names. Not
// twice in a row: then it is the connection, and the page says what it can.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("gp.reloaded") ?? 0);
  if (Date.now() - last < 20_000) return;

  sessionStorage.setItem("gp.reloaded", String(Date.now()));
  event.preventDefault();
  window.location.reload();
});

// BrowserRouter must sit outside everything that needs to know about the URL.
// It listens to the browser's history and hands the current address down.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <SiteProvider>
        <App />
      </SiteProvider>
    </BrowserRouter>
  </StrictMode>,
);