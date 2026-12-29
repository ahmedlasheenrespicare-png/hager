import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { FONTS, useCvFont } from "../shared/fonts";
import { VIEWS } from "../shared/views";
import { MiniBar, StatsRow } from "./charts";
import { ColumnSchedule, Donut, FigCaption } from "./drawings";
import { BuildingSection, HatchBand } from "./engineering";
import { SheetStage, useFitPage } from "./sheet";
import {
  alsoDelivered,
  areaByCountry,
  areaHighlightsShort,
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
import "./fusion.css";
import "./fusion-variants.css";

const ACCENTS: readonly Accent[] = [
  { id: "orange", color: "#e2601b", label: "برتقالي" },
  { id: "red", color: "#c8321f", label: "أحمر" },
  { id: "steel", color: "#2f6f8f", label: "أزرق فولاذي" },
];

const SAR = new Intl.NumberFormat("en-US");

export type FusionVariant = "plate" | "spine" | "board";

function Page({
  children,
  variant,
  no,
  label,
}: {
  children: ReactNode;
  variant: FusionVariant;
  no: string;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref);
  return (
    <section className="fx-page">
      {variant === "spine" ? (
        <aside className="fx-spine">
          <span className="fx-spine-mark">A / L</span>
          <span className="fx-spine-name">{label}</span>
          <span className="fx-spine-rule" />
          <span className="fx-spine-no">{no}</span>
        </aside>
      ) : null}
      <div className="fx-sheet" ref={ref}>
        {children}
      </div>
    </section>
  );
}

function Sec({ no, title, children }: { no: string; title: string; children: ReactNode }) {
  return (
    <section>
      <div className="fx-sec">
        <span className="fx-sec-no">{no}</span>
        <span className="fx-sec-title">{title}</span>
      </div>
      {children}
    </section>
  );
}

function RailTitle({ children }: { children: ReactNode }) {
  return <div className="fx-rail-title">{children}</div>;
}

function TitleBlock({
  sheet,
  drawing,
}: {
  sheet: string;
  drawing: string;
}) {
  return (
    <footer className="fx-titleblock">
      <div className="fx-tb">
        <small>Contact</small>
        <b>{profile.email1}</b>
        <em>{profile.email2}</em>
      </div>
      <div className="fx-tb">
        <small>Mobile</small>
        <b>{profile.phone1}</b>
        <em>{profile.phone2}</em>
      </div>
      <div className="fx-tb">
        <small>{drawing}</small>
        <b>Civil · Structural · Construction</b>
        <em>PMP · Saudi Council of Engineers</em>
      </div>
      <div className="fx-tb">
        <small>Sheet</small>
        <b>{sheet}</b>
        <em>Rev A · 2026</em>
      </div>
    </footer>
  );
}

function PageOne({ variant }: { variant: FusionVariant }) {
  const big = [
    { value: "16", suffix: "yrs", label: "Experience" },
    { value: "15", suffix: "", label: "Contracts executed" },
    { value: "41", suffix: "", label: "Projects designed" },
    { value: "212", suffix: "M", label: "SAR portfolio value" },
  ];

  return (
    <Page variant={variant} no="01" label="Ashraf Lasheen · Curriculum Vitae">
      <header className="fx-hero">
        <div className="fx-hero-top">
          <span>Curriculum Vitae — 2026</span>
          <span className="fx-badge">PMP · SCE</span>
        </div>

        <div className="fx-hero-main">
          <div>
            <h1 className="fx-name">
              Ashraf <em>Lasheen</em>
            </h1>
            <div className="fx-role">
              <span>Technical Office Manager</span>
              <i />
              <span>Project Manager</span>
              <i />
              <span>Senior Civil Engineer</span>
            </div>
            <div className="fx-disc">
              <b>Systems</b> · RC frames · Flat slabs · Post-tension · Steel · Precast · Ray-shielded
            </div>
          </div>
          <BuildingSection className="fx-section" />
        </div>
      </header>

      <div className="fx-stats">
        {big.map((s) => (
          <div className="fx-stat" key={s.label}>
            <b>
              {s.value}
              {s.suffix ? <i>{s.suffix}</i> : null}
            </b>
            <small>{s.label}</small>
          </div>
        ))}
      </div>

      <div className="fx-body">
        <main className="fx-main">
          <Sec no="01" title="Profile">
            <p className="fx-lead">
              <strong>Senior civil engineer with 16 years</strong> across contracting and engineering
              consultancy — technical-office management, parallel delivery of large projects,
              structural design and site supervision. Seeking a Project Manager, Technical Office
              Manager or General Civil Engineer role where site knowledge, contract sense and cost
              awareness carry projects from tender to handover.
            </p>
          </Sec>

          <Sec no="02" title="Experience">
            {experience.map((job) => (
              <article className={`fx-job${job.current ? " is-current" : ""}`} key={job.company}>
                <div className="fx-job-head">
                  <div className="fx-job-company">{job.company}</div>
                  <div className="fx-job-period">{job.period}</div>
                </div>
                <div className="fx-job-role">{job.role}</div>
                <div className="fx-job-place">{job.place}</div>
                <ul className="fx-list">
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </article>
            ))}
          </Sec>

          <div className="fx-split">
            <Sec no="03" title="Education">
              <div className="fx-edu">
                <div className="fx-edu-degree">{education.degree}</div>
                <div className="fx-edu-sub">{education.school}</div>
                <div className="fx-edu-meta">
                  {education.period} · {education.grade}
                  <br />
                  {education.project}
                </div>
              </div>
              <div className="fx-edu">
                <div className="fx-edu-degree">PMP — Project Management Professional</div>
                <div className="fx-edu-sub">Project Management Institute · self-study</div>
              </div>
            </Sec>

            <Sec no="04" title="Skills & software">
              <div className="fx-skills">
                {skills.map((s) => (
                  <span className="fx-skill" key={s}>
                    {s}
                  </span>
                ))}
              </div>
              <div className="fx-chips">
                {software.map((s) => (
                  <span className="fx-chip" key={s}>
                    {s}
                  </span>
                ))}
              </div>
            </Sec>
          </div>
        </main>

        <aside className="fx-rail">
          <section>
            <RailTitle>Particulars</RailTitle>
            {personal.map((p) => (
              <div className="fx-row" key={p.label}>
                <span>{p.label}</span>
                <span>{p.value}</span>
              </div>
            ))}
          </section>

          <section>
            <RailTitle>Languages</RailTitle>
            {languages.map((l) => (
              <div className="fx-row" key={l.name}>
                <span>{l.name}</span>
                <span>{l.level}</span>
              </div>
            ))}
          </section>

          <section>
            <RailTitle>Membership</RailTitle>
            {memberships.map((m) => (
              <div className="fx-block" key={m}>
                {m}
              </div>
            ))}
          </section>

          <section>
            <RailTitle>Based in</RailTitle>
            <div className="fx-block">{profile.location}</div>
            <div className="fx-block">{profile.location2}</div>
          </section>
        </aside>
      </div>

      <TitleBlock sheet="01 / 03" drawing="Discipline" />
    </Page>
  );
}

function PageTwo({ variant }: { variant: FusionVariant }) {
  return (
    <Page variant={variant} no="02" label="Contract portfolio">
      <header className="fx-head">
        <div className="fx-head-kicker">Schedule 01 · Contracting</div>
        <div className="fx-head-title">Contract portfolio</div>
        <div className="fx-head-meta">
          <span>
            <b>Msaken Aljazeera Contracting Est.</b> — Qassim, Saudi Arabia
          </span>
          <span>2013 → present</span>
          <span>{contractStats.count} contracts</span>
        </div>
      </header>
      <HatchBand />

      <div className="fx-content">
        <div className="fx-total">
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

        <div className="dsg-row">
          <figure className="dsg-fig">
            <FigCaption no="01">Contract value by agreement · SAR</FigCaption>
            <ColumnSchedule items={contractValueSeries} captionUnit="SAR" />
          </figure>
          <figure className="dsg-fig">
            <FigCaption no="02">Value concentration</FigCaption>
            <Donut id="fx-value" slices={valueConcentration} centerValue="212.3M" centerLabel="SAR" />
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

        <div className="fx-note">
          Executed in parallel with the technical office — Qassim Municipality, Qassim University, Al
          Rajhi University housing, education, health and municipal facilities.
        </div>
      </div>

      <TitleBlock sheet="02 / 03" drawing="Portfolio" />
    </Page>
  );
}

function PageThree({ variant }: { variant: FusionVariant }) {
  return (
    <Page variant={variant} no="03" label="Project schedule">
      <header className="fx-head">
        <div className="fx-head-kicker">Schedule 02 · Design &amp; supervision</div>
        <div className="fx-head-title">Project schedule</div>
        <div className="fx-head-meta">
          <span>
            <b>Arabia for Design &amp; Engineering Consulting</b> — Cairo, Egypt
          </span>
          <span>2010 → 2013</span>
          <span>{portfolioStats.projects} projects</span>
        </div>
      </header>
      <HatchBand />

      <div className="fx-content">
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
            <Donut id="fx-area" slices={areaByCountry} centerValue="171,910" centerLabel="M² TOTAL" />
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

        <div className="fx-also">
          <b>Also delivered</b>
          {alsoDelivered.join("  ·  ")}
        </div>
      </div>

      <TitleBlock sheet="03 / 03" drawing="Design" />
    </Page>
  );
}

export default function FusionCv({
  variant = "plate",
  current = "ashraf-5",
}: {
  variant?: FusionVariant;
  current?: string;
}) {
  const [accent, setAccent] = useState("orange");
  const [font, chooseFont] = useCvFont();

  return (
    <div className="fx-root" data-accent={accent} data-variant={variant} data-font={font}>
      <SheetStage className="fx-stage">
        <PageOne variant={variant} />
        <PageTwo variant={variant} />
        <PageThree variant={variant} />
      </SheetStage>
      <CvToolbar
        accents={ACCENTS}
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
