import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import App from "./App";
// The fonts come from this site and not from Google, which would otherwise be
// told the address of every visitor. Each package is a list of files, one per
// alphabet, and the browser fetches only the ones the page has letters from.
import "@fontsource/prata";
import "@fontsource-variable/golos-text";
import "@fontsource-variable/jetbrains-mono";
import "./styles/global.css";

// BrowserRouter must sit outside everything that needs to know about the URL.
// It listens to the browser's history and hands the current address down.
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);