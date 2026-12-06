import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";

const root = createRoot(document.getElementById("root")!);

root.render(
  <StrictMode>
    <App />
  </StrictMode>
);

// Tell the boot splash in index.html that React is on screen.
requestAnimationFrame(() => {
  document.documentElement.setAttribute("data-app-ready", "1");
});
