import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./fonts.css";
import "./index.css";
import AshrafCv from "./ashraf/AshrafCv";
import EditorialCv from "./ashraf/EditorialCv";
import BoldCv from "./ashraf/BoldCv";
import DrawingCv from "./ashraf/DrawingCv";
import FusionCv from "./ashraf/FusionCv";
import DashboardCv from "./ashraf/DashboardCv";
import AshrafCvAr from "./ashraf/AshrafCvAr";
import MustafaCv from "./cv/CvApp";
import MustafaClinicalCv from "./mustafa/ClinicalCv";
import MustafaTheatreCv from "./mustafa/TheatreCv";
import MustafaJournalCv from "./mustafa/JournalCv";
import MustafaMedFusionCv from "./mustafa/MedFusionCv";

const TITLES = {
  ashraf: "Eng. Ashraf Lasheen — CV · Engineering",
  "ashraf-2": "Eng. Ashraf Lasheen — CV · Editorial",
  "ashraf-3": "Eng. Ashraf Lasheen — CV · Bold",
  "ashraf-4": "Eng. Ashraf Lasheen — CV · Drawing Sheet",
  "ashraf-5": "Eng. Ashraf Lasheen — CV · Bold Plate",
  "ashraf-6": "Eng. Ashraf Lasheen — CV · Bold Plate (Spine)",
  "ashraf-7": "Eng. Ashraf Lasheen — CV · Bold Plate (Board)",
  "ashraf-8": "Eng. Ashraf Lasheen — CV · Control Room",
  "ashraf-9": "Eng. Ashraf Lasheen — CV · Control Room (Paper)",
  "ashraf-ar": "م. أشرف لاشين — السيرة الذاتية (عربي)",
  mustafa: "Mustafa Ezz Al-Arab — Curriculum Vitae",
  "mustafa-2": "Mustafa Ezz Al-Arab — CV · Clinical File",
  "mustafa-3": "Mustafa Ezz Al-Arab — CV · Theatre",
  "mustafa-4": "Mustafa Ezz Al-Arab — CV · The Clinical Record",
  "mustafa-5": "Mustafa Ezz Al-Arab — CV · Clinical Record, filed",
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
  if (view === "mustafa-2") return <MustafaClinicalCv />;
  if (view === "mustafa-3") return <MustafaTheatreCv />;
  if (view === "mustafa-4") return <MustafaJournalCv />;
  if (view === "mustafa-5") return <MustafaMedFusionCv />;
  if (view === "ashraf-2") return <EditorialCv />;
  if (view === "ashraf-3") return <BoldCv />;
  if (view === "ashraf-4") return <DrawingCv />;
  if (view === "ashraf-5") return <FusionCv />;
  if (view === "ashraf-6") return <FusionCv variant="spine" current="ashraf-6" />;
  if (view === "ashraf-7") return <FusionCv variant="board" current="ashraf-7" />;
  if (view === "ashraf-8") return <DashboardCv />;
  if (view === "ashraf-9") return <DashboardCv theme="light" current="ashraf-9" />;
  if (view === "ashraf-ar") return <AshrafCvAr />;
  return <AshrafCv />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>
);
