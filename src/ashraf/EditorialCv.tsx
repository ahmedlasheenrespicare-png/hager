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
  languages,
  memberships,
  personal,
  portfolioStats,
  profile,
  projects,
  skills,
  software,
  stats,
} from "./data";
import "./editorial.css";

const ACCENTS: readonly Accent[] = [
  { id: "terracotta", color: "#a4552f", label: "طيني" },
  { id: "olive", color: "#2f3b34", label: "زيتوني" },
  { id: "ink", color: "#2b3a52", label: "حبري" },
];

const SAR = new Intl.NumberFormat("en-US");

function Page({ num, children }: { num: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref);
  return (
    <section className="ed-page">
      <div className="ed-sheet" ref={ref}>
        {children}
      </div>
      <span className="ed-pageno">{num} — ENG. ASHRAF LASHEEN</span>
    </section>
  );
}

function Sec({ roman, title, children }: { roman: string; title: string; children: ReactNode }) {
  return (
    <section>
      <div className="ed-sec-title">
        <b>{roman}</b>
        {title}
      </div>
      {children}
    </section>
  );
}

function SideTitle({ children }: { children: ReactNode }) {
  return <div className="ed-side-title">{children}</div>;
}

function PageOne() {
  return (
    <Page num="01">
      <header className="ed-head">
        <div className="ed-eyebrow">
          <span>Curriculum Vitae</span>
          <span>Qassim · Saudi Arabia — 2026</span>
        </div>
        <h1 className="ed-name">
          Ashraf <span>Lasheen</span>
        </h1>
        <div className="ed-roles">Technical Office Manager · Project Manager · Senior Civil Engineer</div>
        <div className="ed-meta">
          <span>
            <i>E</i>
            {profile.email1}
          </span>
          <span>
            <i>T</i>
            {profile.phone1}
          </span>
          <span>
            <i>A</i>
            Buraydah, Qassim
          </span>
          <span>
            <i>·</i>PMP
          </span>
        </div>
      </header>

      <div className="ed-cols">
        <main className="ed-main">
          <Sec roman="I" title="Profile">
            <p className="ed-lead">
              <strong>Senior civil engineer with 16 years</strong> across contracting and engineering
              consultancy — technical-office management, parallel delivery of large projects,
              structural design and site supervision. Seeking a Project Manager, Technical Office
              Manager or General Civil Engineer role where site knowledge, contract sense and cost
              awareness carry projects from tender to handover.
            </p>
          </Sec>

          <Sec roman="II" title="Experience">
            {experience.map((job) => (
              <article className="ed-job" key={job.company}>
                <div className="ed-job-years">{job.period}</div>
                <div>
                  <div className="ed-job-role">{job.role}</div>
                  <div className="ed-job-company">{job.company}</div>
                  <div className="ed-job-place">{job.place}</div>
                  <ul className="ed-list">
                    {job.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </Sec>

          <Sec roman="III" title="Education & Certification">
            <div className="ed-edu">
              <div className="ed-edu-top">
                <div className="ed-edu-degree">{education.degree}</div>
                <div className="ed-edu-period">{education.period}</div>
              </div>
              <div className="ed-edu-sub">{education.school}</div>
              <div className="ed-edu-meta">
                {education.grade} · {education.project}
              </div>
            </div>
            <div className="ed-edu">
              <div className="ed-edu-top">
                <div className="ed-edu-degree">Project Management Professional (PMP)</div>
                <div className="ed-edu-period">PMI · self-study</div>
              </div>
            </div>
          </Sec>

          <Sec roman="IV" title="Core skills">
            <div className="ed-side-list">
              {skills.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </Sec>

          <div className="ed-note" style={{ marginTop: "auto", paddingTop: "1em" }}>
            References and the full 41-project list available on request.
          </div>
        </main>

        <aside className="ed-side">
          <section>
            <SideTitle>At a glance</SideTitle>
            <div className="ed-figures">
              {stats.map((s) => (
                <div className="ed-fig" key={s.label}>
                  <b>
                    {s.value}
                    {s.suffix ? <i>{s.suffix}</i> : null}
                  </b>
                  <small>{s.label}</small>
                </div>
              ))}
            </div>
          </section>

          <section>
            <SideTitle>Contact</SideTitle>
            <div className="ed-side-list">
              <span>{profile.email1}</span>
              <span>{profile.email2}</span>
              <span>{profile.phone1}</span>
              <span>{profile.phone2}</span>
              <span>{profile.location}</span>
              <span>{profile.location2}</span>
            </div>
          </section>

          <section>
            <SideTitle>Software</SideTitle>
            <div className="ed-side-list">
              {software.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </div>
          </section>

          <section>
            <SideTitle>Languages</SideTitle>
            <div className="ed-lang">
              {languages.map((l) => (
                <div className="ed-lang-row" key={l.name}>
                  <b>{l.name}</b>
                  <span>{l.level}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <SideTitle>Memberships</SideTitle>
            <div className="ed-side-list">
              {memberships.map((m) => (
                <span key={m}>{m}</span>
              ))}
            </div>
          </section>

          <section>
            <SideTitle>Personal</SideTitle>
            <dl className="ed-facts">
              {personal.map((p) => (
                <div className="ed-fact" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </aside>
      </div>
    </Page>
  );
}

function PageTwo() {
  return (
    <Page num="02">
      <header className="ed-head-sm">
        <div>
          <div className="ed-eyebrow">
            <span>Portfolio — selected contracts</span>
          </div>
          <h2 className="ed-h2">
            Contracting <span>portfolio</span>
          </h2>
        </div>
        <div className="right">
          Msaken Aljazeera
          <br />
          Qassim · 2013 — present
        </div>
      </header>

      <div className="ed-content">
        <div className="ed-total">
          <span>Total portfolio value · {contractStats.count} contracts</span>
          <b>SAR {SAR.format(contractTotal)}</b>
        </div>

        <div style={{ marginTop: "0.7em" }}>
          <StatsRow
            items={[
              { value: (contractStats.largest / 1e6).toFixed(1), suffix: "M", label: "Largest", hint: "Al Rajhi housing" },
              { value: (contractStats.average / 1e6).toFixed(1), suffix: "M", label: "Average" },
              { value: (contractStats.median / 1e6).toFixed(1), suffix: "M", label: "Median" },
              { value: (contractStats.smallest / 1e6).toFixed(1), suffix: "M", label: "Smallest" },
            ]}
          />
        </div>

        <table className="ed-table">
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
                  <div className="en">{c.en}</div>
                  <div className="sc">{c.scope}</div>
                </td>
                <td className="num">
                  {SAR.format(c.amount)}
                  <MiniBar value={c.amount} max={contractStats.largest} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="ed-note">
          Contracts executed in parallel with the technical office — Qassim Municipality, Qassim
          University, Al Rajhi University housing, education, health and municipal facilities.
        </div>
      </div>
    </Page>
  );
}

function PageThree() {
  return (
    <Page num="03">
      <header className="ed-head-sm">
        <div>
          <div className="ed-eyebrow">
            <span>Portfolio — design & supervision</span>
          </div>
          <h2 className="ed-h2">
            Selected <span>projects</span>
          </h2>
        </div>
        <div className="right">
          Arabia for Design
          <br />
          & Engineering · Cairo
        </div>
      </header>

      <div className="ed-content">
        <StatsRow
          items={[
            { value: String(portfolioStats.projects), label: "Projects delivered" },
            { value: SAR.format(portfolioStats.area), suffix: "m²", label: "Built-up area" },
            { value: String(portfolioStats.countries), label: "Countries", hint: "KSA · Egypt · UAE · Zambia" },
            { value: String(portfolioStats.systems), label: "Structural systems" },
          ]}
        />

        <HBars title="Largest projects by built-up area" items={areaHighlights} />

        <div className="ed-projects">
          {projects.map((p, i) => (
            <article className="ed-proj" key={p.name}>
              <div className="ed-proj-num">{String(i + 1).padStart(2, "0")}</div>
              <div>
                <div className="ed-proj-name">{p.name}</div>
                <div className="ed-proj-place">{p.place}</div>
                <div className="ed-proj-scope">{p.scope}</div>
                <div className="ed-proj-area">
                  {p.area} · {p.note}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="ed-also">
          <div className="ed-also-title">Also delivered</div>
          <div className="ed-also-list">
            {alsoDelivered.map((a) => (
              <div key={a}>{a}</div>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}

export default function EditorialCv() {
  const [accent, setAccent] = useState("terracotta");

  return (
    <div className="ed-root" data-accent={accent}>
      <SheetStage className="ed-stage">
        <PageOne />
        <PageTwo />
        <PageThree />
      </SheetStage>
      <CvToolbar accents={ACCENTS} accent={accent} onAccent={setAccent} views={VIEWS} current="ashraf-2" />
    </div>
  );
}
