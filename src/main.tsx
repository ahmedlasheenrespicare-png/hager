import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import AshrafCv from "./ashraf/AshrafCv";
import EditorialCv from "./ashraf/EditorialCv";
import BoldCv from "./ashraf/BoldCv";
import MustafaCv from "./cv/CvApp";

const TITLES = {
  ashraf: "Eng. Ashraf Lasheen — CV · Engineering",
  "ashraf-2": "Eng. Ashraf Lasheen — CV · Editorial",
  "ashraf-3": "Eng. Ashraf Lasheen — CV · Bold",
  mustafa: "Mustafa Ezz Al-Arab — Curriculum Vitae",
};

function currentView(): keyof typeof TITLES {
  const hash = window.location.hash.replace("#", "");
  return hash in TITLES ? (hash as keyof typeof TITLES) : "ashraf";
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

  if (view === "mustafa") return <MustafaCv />;
  if (view === "ashraf-2") return <EditorialCv />;
  if (view === "ashraf-3") return <BoldCv />;
  return <AshrafCv />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
