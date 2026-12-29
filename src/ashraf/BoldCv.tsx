import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { VIEWS } from "../shared/views";
import { HBars, MiniBar, StatsRow } from "./charts";
import { SheetStage, useFitPage } from "./sheet";
import {
  alsoDelivered,
  areaHighlights,
  contractStats,
  contractTotal,
  contracts,
  education,
  experience,
  memberships,
  personal,
  portfolioStats,
  profile,
  projects,
  skills,
  software,
} from "./data";
import "./bold.css";

const ACCENTS: readonly Accent[] = [
  { id: "orange", color: "#e2601b", label: "برتقالي" },
  { id: "red", color: "#c8321f", label: "أحمر" },
  { id: "steel", color: "#2f6f8f", label: "أزرق فولاذي" },
];

const SAR = new Intl.NumberFormat("en-US");

function Page({ num, children }: { num: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref);
  return (
    <section className="bd-page">
      <div className="bd-sheet" ref={ref}>
        {children}
      </div>
      <span className="bd-pageno">{num} / 03 · ASHRAF LASHEEN</span>
    </section>
  );
}

function Sec({ num, title, children }: { num: string; title: string; children?: ReactNode }) {
  return (
    <section>
      <div className="bd-sec">
        <span className="bd-sec-num">{num}</span>
        <span className="bd-sec-title">{title}</span>
      </div>
      {children}
    </section>
  );
}

function PageOne() {
  const big = [
    { value: "16", suffix: "yrs", label: "Experience" },
    { value: "15", suffix: "", label: "Contracts executed" },
    { value: "41", suffix: "", label: "Projects designed" },
    { value: "212", suffix: "M", label: "SAR portfolio value" },
  ];

  return (
    <Page num="01">
      <header className="bd-hero">
        <div className="bd-hero-top">
          <span>Curriculum Vitae — 2026</span>
          <span className="bd-badge">PMP · PMI</span>
        </div>
        <h1 className="bd-name">
          Ashraf <em>Lasheen</em>
        </h1>
        <div className="bd-role">
          <span>Technical Office Manager</span>
          <i />
          <span>Project Manager</span>
          <i />
          <span>Senior Civil Engineer</span>
        </div>
      </header>

      <div className="bd-stats">
        {big.map((s) => (
          <div className="bd-stat" key={s.label}>
            <b>
              {s.value}
              {s.suffix ? <i>{s.suffix}</i> : null}
            </b>
            <small>{s.label}</small>
          </div>
        ))}
      </div>

      <div className="bd-body">
        <Sec num="01" title="Profile">
          <p className="bd-lead">
            <strong>Senior civil engineer with 16 years</strong> across contracting and engineering
            consultancy — technical-office management, parallel delivery of large projects, structural
            design and site supervision. Seeking a Project Manager, Technical Office Manager or
            General Civil Engineer role where site knowledge, contract sense and cost awareness carry
            projects from tender to handover.
          </p>
        </Sec>

        <Sec num="02" title="Experience">
          {experience.map((job) => (
            <article className={`bd-job${job.current ? " is-current" : ""}`} key={job.company}>
              <div className="bd-job-head">
                <div className="bd-job-company">{job.company}</div>
                <div className="bd-job-period">{job.period}</div>
              </div>
              <div className="bd-job-role">{job.role}</div>
              <div className="bd-job-place">{job.place}</div>
              <ul className="bd-list">
                {job.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </article>
          ))}
        </Sec>

        <div className="bd-split">
          <Sec num="03" title="Education">
            <div className="bd-edu">
              <div className="bd-edu-degree">{education.degree}</div>
              <div className="bd-edu-sub">{education.school}</div>
              <div className="bd-edu-meta">
                {education.period} · {education.grade}
                <br />
                {education.project} · {education.supervisor}
              </div>
            </div>
            <div className="bd-edu">
              <div className="bd-edu-degree">Project Management Professional (PMP)</div>
              <div className="bd-edu-sub">Project Management Institute — self-study</div>
            </div>
          </Sec>

          <Sec num="04" title="Core skills">
            <div className="bd-skills">
              {skills.map((s) => (
                <span className="bd-skill" key={s}>
                  {s}
                </span>
              ))}
            </div>
            <div className="bd-chips">
              {software.map((s) => (
                <span className="bd-chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </Sec>
        </div>
      </div>

      <footer className="bd-bar">
        <div className="bd-bar-group">
          <small>Contact</small>
          <span>{profile.email1}</span>
          <span>{profile.email2}</span>
          <span>
            {profile.phone1} · {profile.phone2}
          </span>
        </div>
        <div className="bd-bar-group">
          <small>Based in</small>
          <span>{profile.location}</span>
          <span>{profile.location2}</span>
          <span>
            {personal[0].value} · married · licence to 2028
          </span>
        </div>
        <div className="bd-bar-group">
          <small>Languages & membership</small>
          <span>Arabic — native · English — professional</span>
          <span>{memberships[0]}</span>
          <span>{memberships[1]}</span>
        </div>
      </footer>
    </Page>
  );
}

function PageTwo() {
  return (
    <Page num="02">
      <header className="bd-head">
        <div className="bd-head-kicker">Portfolio · 02</div>
        <div className="bd-head-title">Contracting portfolio</div>
        <div className="bd-head-meta">
          <span>
            <b>Msaken Aljazeera Contracting Est.</b> — Qassim, Saudi Arabia
          </span>
          <span>2013 → present</span>
          <span>{contractStats.count} CONTRACTS</span>
        </div>
      </header>

      <div className="bd-content">
        <div className="bd-total">
          <span>Total portfolio value</span>
          <b>
            <em>SAR</em>
            {SAR.format(contractTotal)}
          </b>
        </div>

        <StatsRow
          items={[
            { value: (contractStats.largest / 1e6).toFixed(1), suffix: "M", label: "Largest", hint: "Al Rajhi housing" },
            { value: (contractStats.average / 1e6).toFixed(1), suffix: "M", label: "Average" },
            { value: (contractStats.median / 1e6).toFixed(1), suffix: "M", label: "Median" },
            { value: (contractStats.smallest / 1e6).toFixed(1), suffix: "M", label: "Smallest" },
          ]}
        />

        <table className="bd-table">
          <thead>
            <tr>
              <th>#</th>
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
                <td className="amount">
                  {SAR.format(c.amount)}
                  <MiniBar value={c.amount} max={contractStats.largest} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="bd-note">
          Executed in parallel with the technical office — Qassim Municipality, Qassim University, Al
          Rajhi University housing, education, health and municipal facilities.
        </div>
      </div>
    </Page>
  );
}

function PageThree() {
  return (
    <Page num="03">
      <header className="bd-head">
        <div className="bd-head-kicker">Portfolio · 03</div>
        <div className="bd-head-title">Design &amp; supervision</div>
        <div className="bd-head-meta">
          <span>
            <b>Arabia for Design &amp; Engineering Consulting</b> — Cairo, Egypt
          </span>
          <span>2010 → 2013</span>
          <span>{portfolioStats.projects} PROJECTS</span>
        </div>
      </header>

      <div className="bd-content">
        <StatsRow
          items={[
            { value: String(portfolioStats.projects), label: "Projects delivered" },
            { value: SAR.format(portfolioStats.area), suffix: "m²", label: "Built-up area" },
            { value: String(portfolioStats.countries), label: "Countries", hint: "KSA · Egypt · UAE · Zambia" },
            { value: String(portfolioStats.systems), label: "Structural systems" },
          ]}
        />

        <HBars title="Largest projects by built-up area" items={areaHighlights} />

        <div className="bd-projects">
          {projects.map((p, i) => (
            <article className="bd-card" key={p.name}>
              <div className="bd-card-num">{String(i + 1).padStart(2, "0")}</div>
              <div>
                <div className="bd-card-name">{p.name}</div>
                <div className="bd-card-place">{p.place}</div>
                <div className="bd-card-scope">{p.scope}</div>
                <div className="bd-card-area">
                  <b>{p.area}</b> · {p.note}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="bd-also-title">Also delivered</div>
        <div className="bd-also">
          {alsoDelivered.map((a) => (
            <span key={a}>{a}</span>
          ))}
        </div>
      </div>
    </Page>
  );
}

export default function BoldCv() {
  const [accent, setAccent] = useState("orange");

  return (
    <div className="bd-root" data-accent={accent}>
      <SheetStage className="bd-stage">
        <PageOne />
        <PageTwo />
        <PageThree />
      </SheetStage>
      <CvToolbar accents={ACCENTS} accent={accent} onAccent={setAccent} views={VIEWS} current="ashraf-3" />
    </div>
  );
}
