import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import CvApp from "./cv/CvApp";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CvApp />
  </StrictMode>
);
