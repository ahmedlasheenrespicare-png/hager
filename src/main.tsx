import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import AshrafCv from "./ashraf/AshrafCv";
import MustafaCv from "./cv/CvApp";

const TITLES = {
  ashraf: "Eng. Ashraf Lasheen — Curriculum Vitae",
  mustafa: "Mustafa Ezz Al-Arab — Curriculum Vitae",
};

function currentView(): keyof typeof TITLES {
  return window.location.hash.replace("#", "") === "mustafa" ? "mustafa" : "ashraf";
}

function Root() {
  const [view, setView] = useState<keyof typeof TITLES>(currentView);

  useEffect(() => {
    const sync = () => setView(currentView());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);

  useEffect(() => {
    document.title = TITLES[view];
  }, [view]);

  return view === "mustafa" ? <MustafaCv /> : <AshrafCv />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
