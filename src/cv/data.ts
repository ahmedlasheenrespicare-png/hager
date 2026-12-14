export const profile = {
  name: "Mustafa Ezz Al-Arab",
  fullName: "Mustafa Ezz Al-Arab Mohammed",
  initials: "ME",
  title: "Medical Sales Representative",
  subtitle: "Vascular & Surgical Supplies · Riyadh, Saudi Arabia",
  summary:
    "Sales professional with 12+ years of experience across medical devices, vascular and organ-surgery supplies, and FMCG distribution. Trusted by private and governmental hospitals in Riyadh to manage the full cycle — from hospital access and product presentation to invoicing, collection and direct delivery to departments.",
  phone: "+966 568289825",
  email: "mostafaezz163@gmail.com",
  location: "Riyadh, Saudi Arabia",
};

export type Job = {
  company: string;
  role: string;
  period: string;
  place?: string;
  text?: string;
  bullets?: string[];
  tags?: string[];
  current?: boolean;
};

export const experience: Job[] = [
  {
    company: "Attiehmedico Ltd.",
    role: "Sales Person Assistant",
    period: "2022 — Present",
    place: "Riyadh, KSA",
    current: true,
    text: "Selling and supporting medical consumables with all private and governmental hospitals in Riyadh (NUPCO, King Faisal Hospital, Dr. Sulaiman Al Habib Group, NGHA, Military Hospital, King Fahad Hospital, Kingdom Hospital).",
    bullets: [
      "Building and maintaining daily relationships with purchasing departments, warehouses and clinical staff.",
      "Securing final receipts for all invoices and following up on payment and collection cycles.",
      "Managing direct delivery of orders to the requesting hospital departments.",
    ],
  },
  {
    company: "Arabian Food Trading",
    role: "Sales Representative",
    period: "2021 — 2022",
    place: "KSA",
    text: "Sales representative for The Arab Supply Company (United Sanabel Trading Division), covering retail and wholesale accounts.",
  },
  {
    company: "Al Arabi Medical",
    role: "Sales & Collection Representative — Operations Department",
    period: "2016 — 2020",
    place: "Egypt",
    text: "Responsible for vascular and organ-surgery supplies across hospitals and surgical departments.",
    tags: [
      "Lemaitre (USA) — vascular grafts & catheters",
      "EvenMore hemodialysis catheters",
      "AngioDynamics hemodialysis catheters",
    ],
  },
  {
    company: "Operations Department",
    role: "Delivery Representative — Vascular Surgery Consumables",
    period: "2012 — 2016",
    place: "Egypt",
    text: "Handled the logistics and delivery of vascular surgery consumables for Jotec (Germany) and Lemaitre (USA).",
  },
];

export const strengths = [
  "High motivation and strong accountability",
  "Excellent communication & negotiation",
  "Ability to work under pressure",
  "Team coaching towards high performance",
  "Overview and management of operations",
  "Adaptable to any work environment",
];

export const skills = [
  "Medical devices & consumables",
  "Hospital accounts",
  "Negotiation",
  "Collection & receivables",
  "Team coaching",
  "Governmental & private hospitals",
  "Computer skills",
  "FMCG distribution",
];

export const education = {
  degree: "Bachelor of Law",
  school: "Faculty of Law",
  note: "Legal background supporting contracts, tenders and negotiation.",
};

export const courses = [
  { title: "Human Development — Success Engineering", note: "Passed with distinction" },
  { title: "Professional Sales Training", note: "Certified" },
];

export const languages = [
  { name: "Arabic", level: "Native / Fluent", dots: 5 },
  { name: "English", level: "Good command", dots: 4 },
];

export const personal = [
  { label: "Nationality", value: "Egyptian" },
  { label: "Date of birth", value: "01 / 09 / 1994" },
  { label: "Marital status", value: "Single" },
  { label: "Driving licence", value: "KSA & Egypt" },
  { label: "Visa", value: "KSA residence" },
];

export const coverage = [
  "NUPCO",
  "King Faisal Hospital",
  "Dr. Sulaiman Al Habib",
  "NGHA",
  "Military Hospital",
  "King Fahad Hospital",
  "Kingdom Hospital",
];

export const brands = ["Lemaitre · USA", "Jotec · Germany", "AngioDynamics", "EvenMore"];
