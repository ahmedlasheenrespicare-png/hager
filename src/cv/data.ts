export const profile = {
  name: "Mustafa Ezz Al-Arab",
  fullName: "Mustafa Ezz Al-Arab Mohammed",
  initials: "ME",
  title: "Medical Sales Representative",
  subtitle: "Cardiology · Interventional Radiology · Riyadh, Saudi Arabia",
  summaryLead: "Medical sales professional with 12+ years",
  summary:
    " across vascular surgery, interventional cardiology and radiology. Today I own urgent transcatheter heart-valve supply to cath labs, NUPCO and health clusters across the Kingdom — direct to department or through the warehouse.",
  phone: "+966 568289825",
  email: "mostafaezz163@gmail.com",
  location: "Riyadh, Saudi Arabia",
};

export const award = {
  title: "Top Logistics Award — Attieh Medico, 2025",
  text: "Awarded at company level for the fastest supply and the most reliable supply mechanism across all hospitals — direct delivery to department or through the warehouse.",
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
    text: "Selling and supporting cardiology and vascular consumables to all private and governmental hospitals in Riyadh.",
    bullets: [
      "Urgent supply of transcatheter heart valves to all cath labs across the Kingdom.",
      "Supplying NUPCO (National Unified Procurement Company) and all health clusters.",
      "Running each hospital's supply mechanism — direct to department or via warehouse.",
      "Cath lab and interventional-radiology consumables, from order to final invoice.",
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
  "Cath lab & interventional radiology",
  "Urgent supply logistics",
  "Medical devices & consumables",
  "NUPCO & health clusters",
  "Negotiation",
  "Collection & receivables",
  "Team coaching",
  "Computer skills",
];

export const education = {
  degree: "Bachelor of Law",
  school: "Faculty of Law",
  note: "Legal background that supports contracts, tenders and negotiation.",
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
  "All health clusters",
  "King Faisal",
  "Dr. Sulaiman Al Habib",
  "NGHA",
  "Military Hospital",
  "King Fahad",
  "Kingdom Hospital",
];

export const agencies = [
  { name: "Edwards Lifesciences", focus: "Heart valves" },
  { name: "Cordis", focus: "Cardiology" },
  { name: "Argon Medical", focus: "Interventional" },
  { name: "Sterylab", focus: "Radiology" },
];

export const previousBrands = ["Lemaitre (USA)", "Jotec (Germany)", "AngioDynamics", "EvenMore"];

/** Every brand on the record — the two principals held today sit at the top. */
export type Brand = { name: string; focus: string; active: boolean };

export const brands: Brand[] = [
  { name: "Edwards Lifesciences", focus: "Heart valves", active: true },
  { name: "Cordis", focus: "Cardiology", active: true },
  { name: "Argon Medical", focus: "Interventional", active: true },
  { name: "Sterylab", focus: "Radiology", active: true },
  { name: "Lemaitre (USA)", focus: "Vascular grafts & catheters", active: false },
  { name: "Jotec (Germany)", focus: "Stent grafts", active: false },
  { name: "AngioDynamics", focus: "Dialysis catheters", active: false },
  { name: "EvenMore", focus: "Dialysis catheters", active: false },
];
