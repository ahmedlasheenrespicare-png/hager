import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { FONTS, useCvFont } from "../shared/fonts";
import { VIEWS } from "../shared/views";
import { ColumnSchedule, Donut } from "./drawings";
import { SheetStage, useFitPage } from "./sheet";
import {
  alsoDelivered,
  areaByCountry,
  areaHighlightsShort,
  careerSlices,
  contractStats,
  contractTotal,
  contractValueSeries,
  contracts,
  education,
  experience,
  languages,
  memberships,
  personal,
  portfolioStats,
  profile,
  projects,
  skills,
  software,
  valueConcentration,
} from "./data";
import "./drawing.css";
import "./dashboard.css";

const ACCENTS_DARK: readonly Accent[] = [
  { id: "teal", color: "#19c2a5", label: "أخضر مائي" },
  { id: "sky", color: "#3d8bff", label: "أزرق" },
  { id: "amber", color: "#f0a63a", label: "كهرماني" },
];

const ACCENTS_LIGHT: readonly Accent[] = [
  { id: "teal", color: "#0f8f7c", label: "أخضر مائي" },
  { id: "sky", color: "#2563c9", label: "أزرق" },
  { id: "amber", color: "#b57a12", label: "كهرماني" },
];

const NUM = new Intl.NumberFormat("en-US");

function Page({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref);
  return (
    <section className="db-page">
      <div className="db-sheet" ref={ref}>
        {children}
      </div>
    </section>
  );
}

function TopBar({ note }: { note: string }) {
  return (
    <header className="db-top">
      <span className="db-brand">
        AL<span>·</span>Civil / Structural
      </span>
      <span>{note}</span>
      <span className="db-live">
        <i />
        Open to PM roles · 2026
      </span>
    </header>
  );
}

function Tile({
  value,
  unit,
  label,
  hint,
}: {
  value: string;
  unit?: string;
  label: string;
  hint?: string;
}) {
  return (
    <div className="db-tile">
      <b>
        {value}
        {unit ? <i>{unit}</i> : null}
      </b>
      <small>{label}</small>
      {hint ? <em>{hint}</em> : null}
    </div>
  );
}

function Card({
  title,
  meta,
  children,
  className = "",
}: {
  title: string;
  meta?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`db-card ${className}`.trim()}>
      <div className="db-card-head">
        <h3>{title}</h3>
        {meta ? <span>{meta}</span> : null}
      </div>
      {children}
    </section>
  );
}

function Foot({ page }: { page: string }) {
  return (
    <footer className="db-foot">
      <span>
        Eng. <b>Ashraf Lasheen</b> · Technical Office Manager
      </span>
      <span className="on">Sheet {page} / 03</span>
      <span>{profile.email1}</span>
    </footer>
  );
}

function PageOne() {
  const stops = [
    {
      period: "2005 — 2010",
      co: "B.Sc. Civil Engineering",
      role: "El Shorouk · Very Good 81.15%",
      tenure: "5 yrs",
      now: false,
    },
    {
      period: "2010 — 2013",
      co: "Arabia for Design & Engineering",
      role: "Structural design · supervision",
      tenure: "3 yrs",
      now: false,
    },
    {
      period: "2013 — 2026",
      co: "Msaken Aljazeera Contracting",
      role: "Technical office · site management",
      tenure: "13 yrs",
      now: true,
    },
  ];

  return (
    <Page>
      <TopBar note="Curriculum vitae · instrument panel" />

      <section className="db-id">
        <div>
          <h1 className="db-name">
            Ashraf <em>Lasheen</em>
          </h1>
          <div className="db-role">
            <span>Technical Office Manager</span>
            <i />
            <span>Project Manager</span>
            <i />
            <span>Senior Civil Engineer</span>
          </div>
          <div className="db-chips">
            {[
              "RC frames",
              "Flat slabs",
              "Post-tension",
              "Steel",
              "Precast",
              "Ray-shielded",
            ].map((c) => (
              <span className="db-chip" key={c}>
                {c}
              </span>
            ))}
          </div>
        </div>
        <div className="db-tiles">
          <Tile value="16" unit="yrs" label="Experience" />
          <Tile value="41" label="Projects designed" />
          <Tile value="15" label="Contracts executed" />
          <Tile value="212" unit="M SAR" label="Portfolio value" />
        </div>
      </section>

      <div className="db-body">
        <main className="db-main">
          <Card title="01 · Profile">
            <p className="db-text">
              <strong>Senior civil engineer with 16 years</strong> across contracting and engineering
              consultancy — technical-office management, parallel delivery of large projects,
              structural design and site supervision. Seeking a Project Manager, Technical Office
              Manager or General Civil Engineer role where site knowledge, contract sense and cost
              awareness carry projects from tender to handover.
            </p>
          </Card>

          <Card title="02 · Experience" meta={`${experience.length} positions`}>
            {experience.map((job) => (
              <article className="db-job" key={job.company}>
                <div className="db-job-head">
                  <span className="db-job-co">{job.company}</span>
                  <span className="db-job-period">{job.period}</span>
                </div>
                <div className="db-job-role">{job.role}</div>
                <div className="db-tenure">
                  <i style={{ width: `${(job.years / 16) * 100}%` }} />
                </div>
                <ul className="db-list">
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </article>
            ))}
          </Card>

          <Card title="03 · Selected agreements" meta="top four">
            <div className="db-rank">
              {[...contracts]
                .sort((a, b) => b.amount - a.amount)
                .slice(0, 4)
                .map((c) => (
                  <div className="db-rank-row" key={c.en}>
                    <div className="db-rank-label">
                      <span>{c.en}</span>
                      <b>{NUM.format(c.amount)}</b>
                    </div>
                    <div className="db-rank-track">
                      <i style={{ width: `${(c.amount / contractStats.largest) * 100}%` }} />
                    </div>
                  </div>
                ))}
            </div>
          </Card>

          <Card title="04 · Capability" meta="skills & software">
            <div className="db-chips">
              {skills.map((s) => (
                <span className="db-chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
            <div className="db-chips">
              {software.map((s) => (
                <span className="db-chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </Card>

          <Card title="05 · Education & credentials">
            <div className="db-row">
              <span>{education.degree}</span>
              <span>{education.period}</span>
            </div>
            <div className="db-row">
              <span>Graduation grade</span>
              <span>Very Good · 81.15%</span>
            </div>
            <div className="db-row">
              <span>Graduation project</span>
              <span>Reinforced Concrete · Excellent</span>
            </div>
            <div className="db-row">
              <span>Credentials</span>
              <span>PMP · Saudi Council of Engineers</span>
            </div>
          </Card>
        </main>

        <aside className="db-rail">
          <Card title="Career split" meta="16 yrs">
            <div className="db-ring">
              <Donut
                id="db-career"
                slices={careerSlices}
                centerValue="16"
                centerLabel="YEARS"
                legend={false}
              />
            </div>
            <div className="db-row">
              <span>Design office</span>
              <span>3 yrs</span>
            </div>
            <div className="db-row">
              <span>Contracting</span>
              <span>13 yrs</span>
            </div>
          </Card>

          <Card title="Highlights">
            <p className="db-note">
              <strong>SAR 212.3M</strong> executed across 15 contracts — Qassim Municipality, Qassim
              University and Al Rajhi housing.
            </p>
            <p className="db-note" style={{ marginTop: "0.4em" }}>
              <strong>171,910 m²</strong> designed across 41 projects in KSA, Egypt, UAE and Zambia.
            </p>
            <p className="db-note" style={{ marginTop: "0.4em" }}>
              <strong>Six structural systems</strong> — RC frames, flat slabs, post-tension, steel,
              precast, ray-shielded.
            </p>
          </Card>

          <Card title="Contact">
            <div className="db-row">
              <span>Mobile</span>
              <span>{profile.phone1}</span>
            </div>
            <div className="db-row">
              <span>Alt. mobile</span>
              <span>{profile.phone2}</span>
            </div>
            <div className="db-row">
              <span>Email</span>
              <span>{profile.email1}</span>
            </div>
            <div className="db-row">
              <span>Alt. email</span>
              <span>{profile.email2}</span>
            </div>
            <p className="db-note" style={{ marginTop: "0.45em" }}>
              {profile.location} · {profile.location2}
            </p>
          </Card>

          <Card title="Particulars">
            {personal.slice(0, 4).map((p) => (
              <div className="db-row" key={p.label}>
                <span>{p.label}</span>
                <span>{p.value}</span>
              </div>
            ))}
          </Card>

          <Card title="Languages">
            {languages.map((l) => (
              <div className="db-row" key={l.name}>
                <span>{l.name}</span>
                <span>{l.level}</span>
              </div>
            ))}
          </Card>

          <Card title="Membership">
            {memberships.map((m) => (
              <p className="db-note" key={m}>
                {m}
              </p>
            ))}
          </Card>
        </aside>
      </div>

      <Card title="Career timeline" meta="2010 → 2026" className="db-tl-card">
        <div className="db-tl">
          {stops.map((s) => (
            <div className={`db-tl-stop${s.now ? " is-now" : ""}`} key={s.co}>
              <div className="db-tl-period">
                {s.period} · {s.tenure}
              </div>
              <div className="db-tl-node" />
              <div className="db-tl-co">{s.co}</div>
              <div className="db-tl-role">{s.role}</div>
            </div>
          ))}
        </div>
      </Card>

      <Foot page="01" />
    </Page>
  );
}

function PageTwo() {
  const top = [...contracts].sort((a, b) => b.amount - a.amount).slice(0, 5);

  return (
    <Page>
      <TopBar note="Schedule 01 · contracting" />

      <header className="db-head">
        <div>
          <div className="db-kicker">Msaken Aljazeera Contracting Est. · Qassim</div>
          <h2 className="db-h2">
            Contract <em>portfolio</em>
          </h2>
        </div>
        <div className="db-head-meta">
          <b>2013 → 2026</b>
          <br />
          {contractStats.count} agreements · SAR
        </div>
      </header>

      <div className="db-tiles is-row">
        <Tile value={NUM.format(contractTotal)} unit="SAR" label="Total value" />
        <Tile value={(contractStats.largest / 1e6).toFixed(1)} unit="M" label="Largest" hint="Al Rajhi housing" />
        <Tile value={(contractStats.average / 1e6).toFixed(1)} unit="M" label="Average" />
        <Tile value={(contractStats.median / 1e6).toFixed(1)} unit="M" label="Median" />
      </div>

      <Card
        title="Contract value by agreement"
        meta={`peak ${(contractStats.largest / 1e6).toFixed(1)}M`}
        className="db-tl-card is-chart"
      >
        <ColumnSchedule items={contractValueSeries} captionUnit="SAR" />
      </Card>

      <div className="dsg-row">
        <Card title="Value concentration" meta="212.3M SAR">
          <Donut id="db-value" slices={valueConcentration} centerValue="212.3M" centerLabel="SAR" />
        </Card>
        <Card title="Top five agreements" meta="SAR">
          <div className="db-rank">
            {top.map((c) => (
              <div className="db-rank-row" key={c.en}>
                <div className="db-rank-label">
                  <span>{c.en}</span>
                  <b>{NUM.format(c.amount)}</b>
                </div>
                <div className="db-rank-track">
                  <i style={{ width: `${(c.amount / contractStats.largest) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <table className="db-sched">
        <thead>
          <tr>
            <th>No.</th>
            <th>Project / المشروع</th>
            <th className="num">Value · SAR</th>
          </tr>
        </thead>
        <tbody>
          {contracts.map((c, i) => (
            <tr key={c.ar}>
              <td className="idx">{String(i + 1).padStart(2, "0")}</td>
              <td>
                <div className="ar" dir="rtl">
                  {c.ar}
                </div>
                <div className="en">
                  {c.en} <span className="sc">· {c.scope}</span>
                </div>
              </td>
              <td className="amount">{NUM.format(c.amount)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="db-also" style={{ marginTop: "0.6em" }}>
        <b>Note</b>
        Executed in parallel with the technical office — Qassim Municipality, Qassim University, Al
        Rajhi University housing, education, health and municipal facilities.
      </div>

      <Foot page="02" />
    </Page>
  );
}

function PageThree() {
  return (
    <Page>
      <TopBar note="Schedule 02 · design & supervision" />

      <header className="db-head">
        <div>
          <div className="db-kicker">Arabia for Design &amp; Engineering Consulting · Cairo</div>
          <h2 className="db-h2">
            Project <em>schedule</em>
          </h2>
        </div>
        <div className="db-head-meta">
          <b>2010 → 2013</b>
          <br />
          {portfolioStats.projects} projects · 4 countries
        </div>
      </header>

      <div className="db-tiles is-row">
        <Tile value={String(portfolioStats.projects)} label="Projects delivered" />
        <Tile value={NUM.format(portfolioStats.area)} unit="m²" label="Built-up area" />
        <Tile value={String(portfolioStats.countries)} label="Countries" hint="KSA · Egypt · UAE · Zambia" />
        <Tile value={String(portfolioStats.systems)} label="Structural systems" />
      </div>

      <div className="dsg-row">
        <Card title="Built-up area by country" meta="m²">
          <Donut id="db-area" slices={areaByCountry} centerValue="171,910" centerLabel="M² TOTAL" />
        </Card>
        <Card title="Largest projects" meta="m²">
          <div className="db-rank">
            {areaHighlightsShort.map((a) => (
              <div className="db-rank-row" key={a.label}>
                <div className="db-rank-label">
                  <span>{a.label}</span>
                  <b>{NUM.format(a.value)}</b>
                </div>
                <div className="db-rank-track">
                  <i style={{ width: `${(a.value / 51600) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <table className="db-sched">
        <thead>
          <tr>
            <th>No.</th>
            <th>Project / location</th>
            <th>Scope of work</th>
            <th className="num">Levels</th>
            <th className="num">Area</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((p, i) => (
            <tr key={p.name}>
              <td className="idx">{String(i + 1).padStart(2, "0")}</td>
              <td>
                <div className="nm">{p.name}</div>
                <div className="pl">{p.place}</div>
              </td>
              <td className="sp">
                {p.scope}
                {p.note ? <div className="pl">{p.note}</div> : null}
              </td>
              <td className="lvl">{p.levels}</td>
              <td className="area">{p.area}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="db-also">
        <b>Also delivered</b>
        {alsoDelivered.join("  ·  ")}
      </div>

      <Foot page="03" />
    </Page>
  );
}

export type DashboardTheme = "dark" | "light";

export default function DashboardCv({
  theme = "dark",
  current = "ashraf-8",
}: {
  theme?: DashboardTheme;
  current?: string;
}) {
  const [accent, setAccent] = useState("teal");
  const [font, chooseFont] = useCvFont();

  return (
    <div className="db-root" data-accent={accent} data-theme={theme} data-font={font}>
      <SheetStage className="db-stage">
        <PageOne />
        <PageTwo />
        <PageThree />
      </SheetStage>
      <CvToolbar
        accents={theme === "light" ? ACCENTS_LIGHT : ACCENTS_DARK}
        accent={accent}
        onAccent={setAccent}
        views={VIEWS}
        current={current}
        fonts={FONTS}
        font={font}
        onFont={chooseFont}
      />
    </div>
  );
}
