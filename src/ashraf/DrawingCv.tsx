import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { VIEWS } from "../shared/views";
import { MiniBar, StatsRow } from "./charts";
import { ColumnSchedule, Donut, FigCaption } from "./drawings";
import { BuildingSection, HatchBand } from "./engineering";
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

const ACCENTS: readonly Accent[] = [
  { id: "rust", color: "#b8461d", label: "صدأ" },
  { id: "ink", color: "#14536f", label: "حبري" },
  { id: "green", color: "#3d6b3a", label: "أخضر" },
];

const SAR = new Intl.NumberFormat("en-US");

function TitleBlock({ sheet }: { sheet: string }) {
  return (
    <footer className="ds-titleblock">
      <div className="ds-tb">
        <small>Sheet</small>
        <b>{sheet}</b>
      </div>
      <div className="ds-tb">
        <small>Drawing</small>
        <b>Curriculum Vitae</b>
      </div>
      <div className="ds-tb">
        <small>Name</small>
        <b>Eng. Ashraf Lasheen</b>
      </div>
      <div className="ds-tb">
        <small>Discipline</small>
        <b>Civil · Technical Office · PM</b>
      </div>
      <div className="ds-tb">
        <small>Rev</small>
        <b>A</b>
      </div>
      <div className="ds-tb">
        <small>Date</small>
        <b>2026</b>
      </div>
    </footer>
  );
}

function Page({ sheet, children }: { sheet: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref);
  return (
    <section className="ds-page">
      <div className="ds-sheet" ref={ref}>
        <div className="ds-body">{children}</div>
        <TitleBlock sheet={sheet} />
      </div>
    </section>
  );
}

function Sec({ no, title, children }: { no: string; title: string; children: ReactNode }) {
  return (
    <section>
      <div className="ds-sec">
        <span className="ds-sec-no">{no}</span>
        <span className="ds-sec-title">{title}</span>
        <span className="ds-sec-line" />
      </div>
      {children}
    </section>
  );
}

function RailTitle({ children }: { children: ReactNode }) {
  return <div className="ds-rail-title">{children}</div>;
}

function PageOne() {
  return (
    <Page sheet="01 / 03">
      <header className="ds-head">
        <div>
          <div className="ds-head-label">Curriculum Vitae · Civil · Structural · Construction</div>
          <h1 className="ds-name">Ashraf Lasheen</h1>
          <div className="ds-roles">
            Technical Office Manager · Project Manager · Senior Civil Engineer
          </div>
          <div className="ds-disc">
            <span>Structural design</span>
            <span>Site supervision</span>
            <span>Technical office</span>
            <span>Contracts &amp; cost</span>
          </div>
        </div>
        <div className="ds-head-fig">
          <BuildingSection />
          <div className="ds-head-right">
            <b>Buraydah</b> · Qassim · KSA
            <br />
            16 years of practice · PMP
            <br />
            SCE · Egyptian Syndicate
          </div>
        </div>
      </header>

      <HatchBand />
      <div className="ds-systems">
        <b>Systems</b>
        RC frames · Flat slabs · Post-tension · Steel · Precast · Ray-shielded concrete
      </div>

      <div className="ds-cols">
        <main className="ds-main">
          <Sec no="01" title="Profile">
            <p className="ds-lead">
              <strong>Senior civil engineer with 16 years</strong> across contracting and engineering
              consultancy — technical-office management, parallel delivery of large projects,
              structural design and site supervision. Seeking a Project Manager, Technical Office
              Manager or General Civil Engineer role where site knowledge, contract sense and cost
              awareness carry projects from tender to handover.
            </p>
          </Sec>

          <Sec no="02" title="Experience">
            {experience.map((job) => (
              <article className="ds-job" key={job.company}>
                <div className="ds-job-dates">{job.period}</div>
                <div>
                  <div className="ds-job-company">{job.company}</div>
                  <div className="ds-job-role">{job.role}</div>
                  <div className="ds-job-place">{job.place}</div>
                  <ul className="ds-list">
                    {job.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
            <div className="dsg-inline">
              <div className="ds-dim" style={{ flex: 1, marginTop: 0 }}>
                <div className="ds-dim-seg" style={{ flex: 3 }}>
                  <span>2010 — 2013 · Arabia</span>
                </div>
                <div className="ds-dim-seg is-now" style={{ flex: 13 }}>
                  <span>2013 — 2026 · Msaken</span>
                </div>
              </div>
              <Donut
                id="career"
                slices={careerSlices}
                centerValue="16"
                centerLabel="YEARS"
                legend={false}
              />
            </div>
          </Sec>

          <Sec no="03" title="Education & certification">
            <div className="ds-edu">
              <div className="ds-edu-top">
                <div className="ds-edu-degree">{education.degree}</div>
                <div className="ds-edu-period">{education.period}</div>
              </div>
              <div className="ds-edu-sub">{education.school}</div>
              <div className="ds-edu-meta">
                {education.grade} · {education.project}
                <br />
                {education.supervisor}
              </div>
            </div>
            <div className="ds-edu">
              <div className="ds-edu-top">
                <div className="ds-edu-degree">Project Management Professional (PMP)</div>
                <div className="ds-edu-period">PMI</div>
              </div>
              <div className="ds-edu-sub">Self-study track</div>
            </div>
          </Sec>

          <Sec no="04" title="Core skills">
            <div className="ds-chips">
              {skills.map((s) => (
                <span className="ds-chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </Sec>
        </main>

        <aside className="ds-rail">
          <section>
            <RailTitle>Contact</RailTitle>
            <div className="ds-block">{profile.email1}</div>
            <div className="ds-block">{profile.email2}</div>
            <div className="ds-block">
              {profile.phone1}
              <br />
              {profile.phone2}
            </div>
            <div className="ds-block" style={{ marginTop: "0.3em" }}>
              {profile.location}
              <br />
              {profile.location2}
            </div>
          </section>

          <section>
            <RailTitle>Particulars</RailTitle>
            <dl>
              {personal.map((p) => (
                <div className="ds-row" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <RailTitle>Languages</RailTitle>
            {languages.map((l) => (
              <div className="ds-row" key={l.name}>
                <span>{l.name}</span>
                <span>{l.level}</span>
              </div>
            ))}
          </section>

          <section>
            <RailTitle>Software</RailTitle>
            <div className="ds-chips">
              {software.map((s) => (
                <span className="ds-chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </section>

          <section>
            <RailTitle>Membership</RailTitle>
            {memberships.map((m) => (
              <div className="ds-block" key={m}>
                {m}
              </div>
            ))}
          </section>
        </aside>
      </div>
    </Page>
  );
}

function PageTwo() {
  return (
    <Page sheet="02 / 03">
      <header className="ds-pagehead">
        <div>
          <div className="ds-head-label">Schedule 01 · Contracting</div>
          <h2 className="ds-h2">
            Contract <em>portfolio</em>
          </h2>
        </div>
        <div className="ds-meta">
          Msaken Aljazeera Contracting Est.
          <br />
          Qassim · 2013 — present
        </div>
      </header>

      <div className="ds-total">
        <span>Total portfolio value · {contractStats.count} contracts</span>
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

      <div className="dsg-row">
        <figure className="dsg-fig">
          <FigCaption no="01">Contract value by agreement · SAR</FigCaption>
          <ColumnSchedule items={contractValueSeries} captionUnit="SAR" />
        </figure>
        <figure className="dsg-fig">
          <FigCaption no="02">Value concentration</FigCaption>
          <Donut
            id="value"
            slices={valueConcentration}
            centerValue="212.3M"
            centerLabel="SAR"
          />
        </figure>
      </div>

      <table className="ds-sched">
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
              <td className="amount">
                {SAR.format(c.amount)}
                <MiniBar value={c.amount} max={contractStats.largest} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ds-note">
        Executed in parallel with the technical office — Qassim Municipality, Qassim University, Al
        Rajhi University housing, education, health and municipal facilities.
      </div>
    </Page>
  );
}

function PageThree() {
  return (
    <Page sheet="03 / 03">
      <header className="ds-pagehead">
        <div>
          <div className="ds-head-label">Schedule 02 · Design & supervision</div>
          <h2 className="ds-h2">
            Project <em>schedule</em>
          </h2>
        </div>
        <div className="ds-meta">
          Arabia for Design &amp; Engineering
          <br />
          Cairo · 2010 — 2013
        </div>
      </header>

      <StatsRow
        items={[
          { value: String(portfolioStats.projects), label: "Projects delivered" },
          { value: SAR.format(portfolioStats.area), suffix: "m²", label: "Built-up area" },
          { value: String(portfolioStats.countries), label: "Countries", hint: "KSA · Egypt · UAE · Zambia" },
          { value: String(portfolioStats.systems), label: "Structural systems" },
        ]}
      />

      <div className="dsg-row">
        <figure className="dsg-fig">
          <FigCaption no="03">Built-up area by country · m²</FigCaption>
          <Donut
            id="area"
            slices={areaByCountry}
            centerValue="171,910"
            centerLabel="M² TOTAL"
          />
        </figure>
        <figure className="dsg-fig">
          <FigCaption no="04">Largest projects</FigCaption>
          <div className="dsg-rows">
            {areaHighlightsShort.map((a) => (
              <div className="dsg-rowline" key={a.label}>
                <span>{a.label}</span>
                <i>
                  <b style={{ width: `${(a.value / 51600) * 100}%` }} />
                </i>
                <em>{SAR.format(a.value)}</em>
              </div>
            ))}
          </div>
        </figure>
      </div>

      <table className="ds-proj-sched">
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
                <em>{p.note}</em>
              </td>
              <td className="lvl">{p.levels}</td>
              <td className="area">{p.area}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="ds-also">
        <b>Also delivered</b>
        {alsoDelivered.join("  ·  ")}
      </div>
    </Page>
  );
}

export default function DrawingCv() {
  const [accent, setAccent] = useState("rust");

  return (
    <div className="ds-root" data-accent={accent}>
      <SheetStage className="ds-stage">
        <PageOne />
        <PageTwo />
        <PageThree />
      </SheetStage>
      <CvToolbar accents={ACCENTS} accent={accent} onAccent={setAccent} views={VIEWS} current="ashraf-4" />
    </div>
  );
}
