export const profile = {
  name: "Ashraf Lasheen",
  fullName: "Eng. Ashraf Abdel-Haleem Ibraheem Lasheen",
  title: "Technical Office Manager · Project Manager",
  subtitle: "Senior Civil Engineer — 16 Years",
  email1: "Ashraf.Lashiin@gmail.com",
  email2: "LasheenAshraf@yahoo.com",
  phone1: "+966 564 618 026",
  phone2: "+966 593 978 698",
  location: "Buraydah, Qassim — Saudi Arabia",
  location2: "Obour City, Cairo — Egypt",
  objective:
    "Senior civil engineer and project manager with 16 years across contracting and engineering consultancy — technical-office management, parallel delivery of large projects, structural design and site supervision. Seeking a Project Manager, Technical Office Manager or General Civil Engineer role where wide site knowledge, contract sense and cost awareness can carry projects from tender to handover, efficiently and cost-effectively.",
};

export const stats = [
  { value: "16", suffix: "yrs", label: "Experience" },
  { value: "15", suffix: "", label: "Contracts executed" },
  { value: "41", suffix: "", label: "Design & supervision jobs" },
  { value: "212", suffix: "M", label: "SAR portfolio value" },
];

export type Job = {
  company: string;
  role: string;
  period: string;
  place: string;
  bullets: string[];
  years: number;
  current?: boolean;
};

export const experience: Job[] = [
  {
    company: "Msaken Aljazeera Contracting Est.",
    years: 13,
    role: "Technical Office Manager & Project Manager",
    period: "06/2013 — Present",
    place: "Qassim, Saudi Arabia · 13 years",
    current: true,
    bullets: [
      "Running the technical office end to end — inventory, quantity extracts, pricing, contracts and everything between.",
      "Manager of several key projects in parallel with the daily work of the technical office.",
      "Full-time management of large projects for successful delivery and for upgrading the company's classification.",
      "Contract portfolio for Qassim Municipality, Qassim University, Al Rajhi University housing, centres and schools.",
    ],
  },
  {
    company: "Arabia for Design & Engineering Consulting",
    years: 3,
    role: "Structural Engineer (Design) & Site Engineer",
    period: "07/2010 — 03/2013",
    place: "Cairo, Egypt · 3 years",
    bullets: [
      "Structural design of buildings, towers, banks and factories inside and outside Egypt.",
      "Site supervision of contractors on multiple buildings, matching executive and workshop drawings to the architectural design.",
      "Preparing quantity extracts, reviewing contracts and issuing construction drawings.",
    ],
  },
];

export const education = {
  degree: "B.Sc. Civil Engineering",
  school: "Faculty of Engineering — El Shorouk City, Cairo",
  period: "09/2005 — 07/2010",
  grade: "Cumulative grade: Very Good — 81.15%",
  project: "Graduation project: Reinforced Concrete — Excellent",
  supervisor: "Supervised by Dr. Sherif El-Zeiny",
  pmp: "Project Management Professional (PMP) — self-study",
};

export const skills = [
  "Project management & technical-office control",
  "Main construction operations and procedures",
  "Recent construction technologies",
  "Roads and landscape projects",
  "Carpentry, metalwork, sewage and finishing works",
  "Tender engineering & contract review",
];

export const software = [
  "SAP",
  "ETABS",
  "SAFE",
  "CSI Column",
  "AutoCAD 2D",
  "Primavera",
  "Revit Structure",
  "MS Office",
];

export const languages = [
  { name: "Arabic", level: "Native / bilingual", dots: 5 },
  { name: "English", level: "Professional working", dots: 4 },
];

export const personal = [
  { label: "Nationality", value: "Egyptian" },
  { label: "Date of birth", value: "20 Dec 1988" },
  { label: "Place of birth", value: "El-Gharbia, Egypt" },
  { label: "Marital status", value: "Married" },
  { label: "Military status", value: "Exempted" },
  { label: "Driving licence", value: "Valid to 2028" },
  { label: "Passport", value: "Valid" },
];

export const memberships = [
  "Saudi Council of Engineers",
  "Egyptian Syndicate for Engineers",
];

/* ------------------------------------------------------------------ */
/* Contracting portfolio — Msaken Aljazeera (source CV, page 3)        */
/* ------------------------------------------------------------------ */

export type Contract = {
  ar: string;
  en: string;
  scope: string;
  amount: number;
};

export const contracts: Contract[] = [
  {
    ar: "إنشاء مبنى ضيافة أمانة القصيم",
    en: "Qassim Municipality Guest House",
    scope: "Guest building, guest villa, swimming pool and boundary wall",
    amount: 10056830,
  },
  {
    ar: "مبنى جمعية رعاية وتأهيل ذوي الإعاقة (بريدة)",
    en: "Rehabilitation Centre for People with Disabilities",
    scope: "Structure completion, full finishes and façades",
    amount: 27500000,
  },
  {
    ar: "كافة التشطيبات لعمارة جامعة سليمان الراجحي — نموذج (ج) A1+B2+C3",
    en: "Al Rajhi University Housing — Model C",
    scope: "Structure completion, full finishes and façades",
    amount: 68780000,
  },
  {
    ar: "شقق البساتين 2",
    en: "Basateen 2 Apartments",
    scope: "Finishing and completion of 3 residential buildings — 153 apartments",
    amount: 23580056,
  },
  {
    ar: "تطوير مركز الملك خالد الحضاري",
    en: "King Khalid Civilisation Centre",
    scope: "Interior halls and the hexagonal corridor",
    amount: 7303840,
  },
  {
    ar: "سكن عمال أمانة القصيم",
    en: "Qassim Municipality Workers' Housing",
    scope: "Five two-storey buildings with full site works",
    amount: 10329825,
  },
  {
    ar: "استكمال تنفيذ مبنى بلدية الصفراء",
    en: "Al Safra Municipality Building",
    scope: "Site works, boundary wall, archive and service rooms, CCTV",
    amount: 3187246,
  },
  {
    ar: "تطوير وتأهيل مباني ومرافق موقع الكليات التابعة لجامعة القصيم",
    en: "Qassim University Colleges — Facilities Upgrade",
    scope: "Finishing and maintenance of scattered buildings across three locations",
    amount: 9856050,
  },
  {
    ar: "استكمال الأعمال الداخلية لكلية الاقتصاد والإدارة (طالبات)",
    en: "College of Economics & Administration (Female)",
    scope: "Lighting, HVAC, site works and finishes",
    amount: 3685308,
  },
  {
    ar: "صيانة مباني تابعة لأمانة القصيم",
    en: "Qassim Municipality Buildings — Maintenance",
    scope: "General finishes: old HQ, services agency, maintenance buildings",
    amount: 11908206,
  },
  {
    ar: "تأهيل وتطوير واجهات مدارس بريدة",
    en: "Buraydah Schools — Façade Upgrade",
    scope: "Shades, external façade cladding, door and boundary-wall painting",
    amount: 2971215,
  },
  {
    ar: "تأهيل وترميم مبنى وكالة الخدمات بالأمانة (مراحل عدة)",
    en: "Services Agency Building — Restoration",
    scope: "Stone façade cladding and interior restoration, in phases",
    amount: 4251800,
  },
  {
    ar: "إنشاء مغسلة جامع الخليج ببريدة",
    en: "Al Khaleej Mosque Mortuary — Buraydah",
    scope: "Mortuary, lecture halls, Qur'an memorisation and training halls",
    amount: 5654325,
  },
  {
    ar: "ترميم وصيانة الممر السداسي بمركز الملك خالد الحضاري",
    en: "King Khalid Centre — Hexagonal Corridor",
    scope: "Waterjet marble flooring and wood wall cladding",
    amount: 3945000,
  },
  {
    ar: "صيانة أرصفة وشوارع جنوب غرب بريدة",
    en: "South-West Buraydah Roads & Sidewalks",
    scope: "Construction and maintenance of sidewalks and streets",
    amount: 19256428,
  },
];

export const contractTotal = contracts.reduce((sum, c) => sum + c.amount, 0);

/* ------------------------------------------------------------------ */
/* Design & supervision portfolio — Arabia Consulting (pages 4–8)      */
/* ------------------------------------------------------------------ */

export type Project = {
  name: string;
  place: string;
  area: string;
  scope: string;
  note: string;
  levels: string;
};

export const projects: Project[] = [
  {
    name: "Life Residence Complex",
    levels: "Villas & blocks",
    place: "New Cairo · IC Group",
    area: "51,600 m²",
    scope: "10 blocks + 12 easy-life blocks + 25 villas, mall, two health clubs, gates",
    note: "All RC slab systems",
  },
  {
    name: "Riyadh Heights Residential Complex",
    levels: "B+G+3",
    place: "Riyadh, Saudi Arabia · Tabarak Holding",
    area: "14,000 m²",
    scope: "Basement + ground + 3 typical floors",
    note: "Hollow-block & solid slabs",
  },
  {
    name: "KIA Motors Headquarters",
    levels: "2B+G+5",
    place: "Cairo–Alexandria desert road",
    area: "7,250 m²",
    scope: "Two basements + five typical floors",
    note: "Flat slabs with drop panels",
  },
  {
    name: "Maadi Tower",
    levels: "2B+G+11",
    place: "Maadi, Cairo",
    area: "1,000 m²",
    scope: "Two basements + ground + 11 floors",
    note: "Post-tensioned slabs & PT raft",
  },
  {
    name: "Nkana Shopping Mall",
    levels: "B+G+2",
    place: "Kitwe, Zambia",
    area: "7,120 m²",
    scope: "Basement slab, columns, retaining walls for two steel floors",
    note: "With Zamel Steel",
  },
  {
    name: "Union Aire Warehouse",
    levels: "G",
    place: "Egypt",
    area: "33,800 m²",
    scope: "Warehouse slab and foundations",
    note: "Post-tensioned slab",
  },
  {
    name: "IMC Radiotherapy Centre",
    levels: "G",
    place: "Global Medical Centre",
    area: "570 m²",
    scope: "Bunker design for radiotherapy machines",
    note: "Ray-resistant concrete walls",
  },
  {
    name: "Mobile Radiotherapy Bunker",
    levels: "G",
    place: "IEC Medical Systems",
    area: "170 m²",
    scope: "Prefabricated bunker units",
    note: "Ray-resistant RC slab, walls, foundation",
  },
  {
    name: "Second Technical School",
    levels: "G+2",
    place: "Umm Al Quwain, UAE",
    area: "31,000 m²",
    scope: "School buildings and facilities",
    note: "Precast hollow-core & flat slabs",
  },
  {
    name: "Industrial Development & Workers' Bank",
    levels: "2B+G+6",
    place: "New Cairo",
    area: "6,300 m²",
    scope: "Two basements + ground + 6 floors",
    note: "Flat slabs, panelled beams, PT",
  },
  {
    name: "North Cairo Mills Upgrade",
    levels: "G+5",
    place: "Al Salam City",
    area: "4,000 m²",
    scope: "New 5-storey steel building over an existing RC building",
    note: "Slab upgrade for new mechanical loads",
  },
  {
    name: "Ahmed Orabi Bridge Landing",
    levels: "—",
    place: "Mohandessin, Cairo",
    area: "—",
    scope: "Bridge landing executed by lift-slab / sliding methods",
    note: "With ECC — Lift Slab Misr",
  },
  {
    name: "Bantu Park Residential Complex",
    levels: "Villas + centre",
    place: "Lusaka, Zambia",
    area: "12,000 m²",
    scope: "Villas and a sales-centre administration building",
    note: "Multiple building types",
  },
  {
    name: "Moon Valley 02 Mall",
    levels: "B+G+2",
    place: "New Cairo · Arabia for Development",
    area: "2,200 m²",
    scope: "Basement + ground + two typical floors",
    note: "Hollow-block slabs",
  },
  {
    name: "Pyramisa Blue Lagoon Services Building",
    levels: "G+2",
    place: "Hurghada · Misr Real Estate",
    area: "900 m²",
    scope: "Heightening of an existing services building",
    note: "Flat slab system",
  },
];

export const alsoDelivered = [
  "Union Aire warehouse — 33,800 m²",
  "Industrial Development & Workers' Bank — 6,300 m²",
  "Bantu Park complex — Lusaka, Zambia",
  "Ganin Facility Center — HGA Architects, USA",
  "Moon Valley 02 Mall — New Cairo",
  "Pyramisa Blue Lagoon building — Hurghada",
  "Cardboard factory — 10th of Ramadan City",
  "Strengthening & retrofit of 10+ buildings",
];

/* ------------------------------------------------------------------ */
/* Statistics derived from the portfolio data above                    */
/* ------------------------------------------------------------------ */

const amounts = contracts.map((c) => c.amount).sort((a, b) => a - b);

export const contractStats = {
  count: contracts.length,
  total: contractTotal,
  largest: Math.max(...amounts),
  smallest: Math.min(...amounts),
  average: Math.round(contractTotal / contracts.length),
  median: amounts[Math.floor(amounts.length / 2)],
};

const allAreas = [
  51600, 33800, 31000, 14000, 12000, 7250, 7120, 6300, 4000, 2200, 1000, 900, 570, 170,
];

export const areaHighlights = [
  { label: "Life Residence Complex", value: 51600 },
  { label: "Union Aire warehouse", value: 33800 },
  { label: "Second Technical School", value: 31000 },
  { label: "Riyadh Heights complex", value: 14000 },
  { label: "Bantu Park — Lusaka", value: 12000 },
  { label: "KIA Motors HQ", value: 7250 },
  { label: "Nkana Mall — Zambia", value: 7120 },
  { label: "Industrial Development Bank", value: 6300 },
];

/* series for the drawn figures */
export const contractValueSeries = contracts.map((c, i) => ({
  label: String(i + 1).padStart(2, "0"),
  value: c.amount,
  title: c.en,
}));

const nextFour = 27500000 + 23580056 + 19256428 + 11908206;

export const valueConcentration = [
  { label: "Al Rajhi housing", value: 68780000, tone: "accent" as const },
  { label: "Next 4 contracts", value: nextFour, tone: "hatch" as const },
  { label: "Remaining 10", value: contractTotal - 68780000 - nextFour, tone: "light" as const },
];

export const areaByCountry = [
  { label: "Egypt", value: 107790, tone: "solid" as const },
  { label: "U.A.E.", value: 31000, tone: "hatch" as const },
  { label: "Zambia", value: 19120, tone: "light" as const },
  { label: "Saudi Arabia", value: 14000, tone: "accent" as const },
];

export const careerSlices = [
  { label: "Arabia — 3 yrs", value: 3, tone: "light" as const },
  { label: "Msaken — 13 yrs", value: 13, tone: "accent" as const },
];

export const areaHighlightsShort = [
  { label: "Life Residence", value: 51600 },
  { label: "Union Aire", value: 33800 },
  { label: "Technical School", value: 31000 },
  { label: "Riyadh Heights", value: 14000 },
  { label: "Bantu Park", value: 12000 },
  { label: "KIA Motors HQ", value: 7250 },
  { label: "Nkana Mall", value: 7120 },
  { label: "Industrial Bank", value: 6300 },
];

export const portfolioStats = {
  projects: 41,
  area: allAreas.reduce((a, b) => a + b, 0),
  countries: 4,
  systems: 6,
};

export const career = {
  years: 16,
  segments: [
    { label: "Arabia Consulting", hint: "Design & supervision", years: 3, from: 2010, to: 2013 },
    { label: "Msaken Aljazeera", hint: "Technical office & PM", years: 13, from: 2013, to: 2026 },
  ],
};
