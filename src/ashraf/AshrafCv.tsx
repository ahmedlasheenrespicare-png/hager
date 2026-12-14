import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { CareerTimeline, HBars, MiniBar, StatsRow } from "./charts";
import { CheckIcon, MailIcon, PhoneIcon, PinIcon } from "../cv/Icons";
import {
  alsoDelivered,
  areaHighlights,
  career,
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
import "./ashraf.css";

const ACCENTS: readonly Accent[] = [
  { id: "blueprint", color: "#1b4c73", label: "أزرق هندسي" },
  { id: "iron", color: "#3a4650", label: "رمادي حديد" },
  { id: "pine", color: "#2b5b50", label: "أخضر بترولي" },
];

const SAR = new Intl.NumberFormat("en-US");

/* Fit a page's typography so its content always lands inside one A4 sheet. */
function useFitPage(ref: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      const steps = [1, 0.98, 0.96, 0.94, 0.92, 0.9, 0.88, 0.86, 0.84, 0.82];
      let chosen = steps[steps.length - 1];
      for (const s of steps) {
        el.style.setProperty("--fs", String(s));
        if (el.scrollHeight <= el.clientHeight + 1) {
          chosen = s;
          break;
        }
      }
      el.style.setProperty("--fs", String(chosen));
    };

    fit();
    if (document.fonts?.ready) document.fonts.ready.then(fit).catch(() => undefined);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [ref]);
}

function Page({ num, children }: { num: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref);
  return (
    <section className="acv-page">
      <div className="acv-sheet" ref={ref}>
        {children}
      </div>
      <span className="acv-pageno">
        {num} · ENG. ASHRAF LASHEEN
      </span>
    </section>
  );
}

function SectionHead({ num, title }: { num: string; title: string }) {
  return (
    <div className="acv-sec">
      <span className="acv-sec-num">{num}</span>
      <span className="acv-sec-title">{title}</span>
    </div>
  );
}

function ContactRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="acv-contact-row">
      {icon}
      <div>
        <b>{label}</b>
        {value}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PageOne() {
  return (
    <Page num="01 / 03">
      <header className="acv-hero">
        <div className="acv-hero-top">
          <span className="acv-cv-label">Curriculum Vitae · 2026</span>
          <span className="acv-pmp">PMP · PMI</span>
        </div>

        <h1 className="acv-name">
          Ashraf <span>Lasheen</span>
        </h1>

        <div className="acv-role">
          Technical Office Manager
          <span className="dot" />
          Project Manager
          <span className="dot" />
          Senior Civil Engineer
        </div>

        <div className="acv-herostats">
          {stats.map((s) => (
            <div className="acv-stat" key={s.label}>
              <b>
                {s.value}
                {s.suffix ? <i>{s.suffix}</i> : null}
              </b>
              <small>{s.label}</small>
            </div>
          ))}
        </div>
      </header>

      <div className="acv-body">
        <main className="acv-main">
          <section>
            <SectionHead num="01" title="Profile" />
            <p className="acv-lead">
              <strong>Senior civil engineer with 16 years</strong> across contracting and engineering
              consultancy — technical-office management, parallel delivery of large projects,
              structural design and site supervision. Seeking a Project Manager, Technical Office
              Manager or General Civil Engineer role where site knowledge, contract sense and cost
              awareness carry projects from tender to handover.
            </p>
          </section>

          <section>
            <SectionHead num="02" title="Experience" />
            <CareerTimeline segments={career.segments} years={career.years} />
            {experience.map((job) => (
              <article className={`acv-job${job.current ? " is-current" : ""}`} key={job.company}>
                <div className="acv-job-head">
                  <div>
                    <div className="acv-job-company">{job.company}</div>
                    <div className="acv-job-role">{job.role}</div>
                  </div>
                  <div className="acv-job-period">{job.period}</div>
                </div>
                <div className="acv-job-place">{job.place}</div>
                <ul className="acv-list">
                  {job.bullets.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </article>
            ))}
          </section>

          <section>
            <SectionHead num="03" title="Education & Certification" />
            <div className="acv-edu">
              <div className="acv-edu-top">
                <div className="acv-edu-degree">{education.degree}</div>
                <div className="acv-edu-period">{education.period}</div>
              </div>
              <div className="acv-edu-school">{education.school}</div>
              <div className="acv-edu-meta">
                <span>{education.grade}</span>
                <span>{education.project}</span>
                <span>{education.supervisor}</span>
              </div>
            </div>
            <div className="acv-edu">
              <div className="acv-edu-top">
                <div className="acv-edu-degree">{education.pmp}</div>
              </div>
              <div className="acv-edu-meta">
                <span>Project Management Institute</span>
                <span>Self-study track</span>
              </div>
            </div>
          </section>

          <section>
            <SectionHead num="04" title="Core skills" />
            <div className="acv-skills">
              {skills.map((s) => (
                <div className="acv-skill" key={s}>
                  <CheckIcon />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </section>
        </main>

        <aside className="acv-rail">
          <section>
            <div className="acv-rail-title">Contact</div>
            <div className="acv-contact">
              <ContactRow icon={<MailIcon />} label="Email" value={profile.email1} />
              <ContactRow icon={<MailIcon />} label="Email" value={profile.email2} />
              <ContactRow icon={<PhoneIcon />} label="Mobile / WhatsApp" value={profile.phone1} />
              <ContactRow icon={<PhoneIcon />} label="Mobile / WhatsApp" value={profile.phone2} />
              <ContactRow icon={<PinIcon />} label="Based in" value={profile.location} />
              <ContactRow icon={<PinIcon />} label="Also" value={profile.location2} />
            </div>
          </section>

          <section>
            <div className="acv-rail-title">Personal</div>
            <dl className="acv-facts">
              {personal.map((p) => (
                <div className="acv-fact" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <div className="acv-rail-title">Languages</div>
            <div className="acv-lang">
              {languages.map((l) => (
                <div className="acv-lang-row" key={l.name}>
                  <div>
                    <span className="acv-lang-name">{l.name}</span>
                    <span className="acv-lang-level">{l.level}</span>
                  </div>
                  <div className="acv-dots" aria-hidden>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <i key={i} className={i < l.dots ? "on" : ""} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="acv-rail-title">Memberships</div>
            {memberships.map((m) => (
              <div className="acv-member" key={m}>
                {m}
              </div>
            ))}
          </section>

          <section>
            <div className="acv-rail-title">Software</div>
            <div className="acv-pills">
              {software.map((s) => (
                <span className="acv-pill" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </Page>
  );
}

function PageTwo() {
  return (
    <Page num="02 / 03">
      <header className="acv-head">
        <div className="acv-head-kicker">Portfolio · 02</div>
        <div className="acv-head-title">Contracting Portfolio</div>
        <div className="acv-head-sub">
          <span>Msaken Aljazeera Contracting Est. — Qassim, Saudi Arabia</span>
          <span className="chip">2013 — PRESENT</span>
          <span className="chip">{contracts.length} CONTRACTS</span>
          <span className="acv-head-total">
            <b>SAR {SAR.format(contractTotal)}</b>
            <small>Total portfolio value</small>
          </span>
        </div>
      </header>

      <div className="acv-content">
        <StatsRow
          items={[
            { value: String(contractStats.count), label: "Contracts executed" },
            {
              value: (contractStats.largest / 1e6).toFixed(1),
              suffix: "M",
              label: "Largest contract",
              hint: "Al Rajhi housing",
            },
            { value: (contractStats.average / 1e6).toFixed(1), suffix: "M", label: "Average contract" },
            { value: (contractStats.median / 1e6).toFixed(1), suffix: "M", label: "Median contract" },
          ]}
        />
        <table className="acv-table">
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
                  <div className="p-ar" dir="rtl">
                    {c.ar}
                  </div>
                  <div className="p-en">
                    {c.en}
                    <span className="p-scope">{c.scope}</span>
                  </div>
                </td>
                <td className="amount">
                  {SAR.format(c.amount)}
                  <MiniBar value={c.amount} max={contractStats.largest} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <td />
              <td className="label">Total portfolio value</td>
              <td className="amount">{SAR.format(contractTotal)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="acv-note">
          Contracts executed in parallel with the technical office — Qassim Municipality, Qassim
          University, Al Rajhi University housing, education, health and municipal facilities.
        </div>
      </div>
    </Page>
  );
}

function PageThree() {
  return (
    <Page num="03 / 03">
      <header className="acv-head">
        <div className="acv-head-kicker">Portfolio · 03</div>
        <div className="acv-head-title">Design &amp; Supervision</div>
        <div className="acv-head-sub">
          <span>Arabia for Design &amp; Engineering Consulting — Cairo, Egypt</span>
          <span className="chip">2010 — 2013</span>
          <span className="chip">41 PROJECTS</span>
          <span className="acv-head-total">
            <b>RC · PT · STEEL</b>
            <small>Structural systems</small>
          </span>
        </div>
      </header>

      <div className="acv-content">
        <StatsRow
          items={[
            { value: String(portfolioStats.projects), label: "Projects delivered" },
            { value: SAR.format(portfolioStats.area), suffix: "m²", label: "Built-up area" },
            {
              value: String(portfolioStats.countries),
              label: "Countries",
              hint: "KSA · Egypt · UAE · Zambia",
            },
            { value: String(portfolioStats.systems), label: "Structural systems" },
          ]}
        />
        <HBars title="Largest projects by built-up area" items={areaHighlights} />
        <div className="acv-projects">
          {projects.map((p) => (
            <article className="acv-card" key={p.name}>
              <div className="acv-card-top">
                <div className="acv-card-name">{p.name}</div>
                <div className="acv-card-area">{p.area}</div>
              </div>
              <div className="acv-card-place">{p.place}</div>
              <div className="acv-card-scope">{p.scope}</div>
              <div className="acv-card-note">{p.note}</div>
            </article>
          ))}
        </div>

        <div className="acv-also">
          <div className="acv-also-title">Also delivered</div>
          <div className="acv-also-list">
            {alsoDelivered.map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */

export default function AshrafCv() {
  const [accent, setAccent] = useState<string>("blueprint");
  const [scale, setScale] = useState(1);
  const [stageHeight, setStageHeight] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      const available = Math.min(window.innerWidth - 24, (210 / 25.4) * 96);
      setScale(Math.max(0.3, Math.min(1, available / ((210 / 25.4) * 96))));
      if (stageRef.current) setStageHeight(stageRef.current.offsetHeight);
    };
    update();
    window.addEventListener("resize", update);
    const t = window.setTimeout(update, 120);
    return () => {
      window.removeEventListener("resize", update);
      window.clearTimeout(t);
    };
  }, []);

  return (
    <div className="acv-root" data-accent={accent}>
      <div
        className="acv-scale-box"
        style={{ width: ((210 / 25.4) * 96) * scale, height: stageHeight * scale || undefined }}
      >
        <div
          className="acv-stage"
          ref={stageRef}
          style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}
        >
          <PageOne />
          <PageTwo />
          <PageThree />
        </div>
      </div>

      <CvToolbar accents={ACCENTS} accent={accent} onAccent={setAccent} current="ashraf" />
    </div>
  );
}
