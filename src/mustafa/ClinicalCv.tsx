import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { VIEWS } from "../shared/views";
import { SheetStage, useFitPage } from "../ashraf/sheet";
import {
  agencies,
  award,
  courses,
  coverage,
  education,
  experience,
  languages,
  personal,
  previousBrands,
  profile,
  skills,
  strengths,
} from "../cv/data";
import "./clinical.css";

const ACCENTS: readonly Accent[] = [
  { id: "teal", color: "#0b6f6a", label: "أخضر طبي" },
  { id: "coral", color: "#c9354f", label: "أحمر قلبي" },
  { id: "indigo", color: "#2b4c8c", label: "أزرق كحلي" },
];

function Page({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref, 0.8);
  return (
    <section className="mc-page">
      <div className="mc-sheet" ref={ref}>
        {children}
      </div>
    </section>
  );
}

/** One ECG strip — four beats, drawn as a single polyline. */
function Ecg() {
  const beat = "h26 l3 0 l3 -14 l3 27 l3 -13 h26";
  const d = `M0 22 ${Array.from({ length: 4 }).map(() => beat).join(" ")}`;
  return (
    <svg className="mc-ecg" viewBox="0 0 340 44" preserveAspectRatio="none" aria-hidden>
      <line x1="0" y1="22" x2="340" y2="22" stroke="currentColor" strokeWidth="0.4" opacity="0.25" strokeDasharray="2 3" />
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  );
}

/** Transcatheter valve seen end-on: three leaflets inside two rings. */
function Valve() {
  const cx = 50;
  const cy = 50;
  const inner = 16;
  const outer = 27;
  const angles = [-90, 30, 150];

  const point = (a: number, r: number) => {
    const rad = (a * Math.PI) / 180;
    return [cx + Math.cos(rad) * r, cy + Math.sin(rad) * r] as const;
  };

  const leaflets = angles.map((a, i) => {
    const [x1, y1] = point(a, inner);
    const [x2, y2] = point(angles[(i + 1) % 3], inner);
    const mid = (a + 60) % 360;
    const [mx, my] = point(mid, outer - 2);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)} Q${mx.toFixed(2)} ${my.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  });

  return (
    <svg viewBox="0 0 100 100" className="mc-valve" role="img" aria-label="Transcatheter heart valve, end-on view">
      <circle cx={cx} cy={cy} r={38} fill="none" stroke="currentColor" strokeWidth="0.9" />
      <circle cx={cx} cy={cy} r={33} fill="none" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1.4 2.4" opacity="0.7" />
      <circle cx={cx} cy={cy} r={inner} fill="none" stroke="currentColor" strokeWidth="0.7" opacity="0.85" />
      {angles.map((a) => {
        const [x, y] = point(a, inner);
        return <line key={a} x1={cx} y1={cy} x2={x} y2={y} stroke="currentColor" strokeWidth="0.5" opacity="0.55" />;
      })}
      {leaflets.map((d) => (
        <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      ))}
      <circle cx={cx} cy={cy} r={1.6} fill="currentColor" />
      <line x1="50" y1="4" x2="50" y2="9" stroke="currentColor" strokeWidth="0.8" />
      <line x1="50" y1="91" x2="50" y2="96" stroke="currentColor" strokeWidth="0.8" />
      <line x1="4" y1="50" x2="9" y2="50" stroke="currentColor" strokeWidth="0.8" />
      <line x1="91" y1="50" x2="96" y2="50" stroke="currentColor" strokeWidth="0.8" />
    </svg>
  );
}

function Top() {
  return (
    <header className="mc-top">
      <span className="mc-mark">
        <i>ME</i>
        Mustafa Ezz Al-Arab
      </span>
      <span className="mc-top-meta">
        <b>Riyadh · Saudi Arabia</b>
        <br />
        Cardiology &amp; interventional radiology
      </span>
    </header>
  );
}

function Sec({ no, title }: { no: string; title: string }) {
  return (
    <div className="mc-sec">
      <span className="mc-sec-no">{no}</span>
      <span className="mc-sec-title">{title}</span>
    </div>
  );
}

function Foot({ page }: { page: string }) {
  return (
    <footer className="mc-foot">
      <span>
        <b>Mostafa Ezz Al-Arab</b> — medical sales, cardiology
      </span>
      <span className="is-accent">Sheet {page} / 02</span>
      <span>{profile.email}</span>
    </footer>
  );
}

function LangRow({ name, level, dots }: { name: string; level: string; dots: number }) {
  return (
    <div className="mc-row">
      <span>{name}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: "0.5em" }}>
        <span className="mc-dots" aria-hidden>
          {Array.from({ length: 5 }).map((_, i) => (
            <i key={i} className={i < dots ? "on" : ""} />
          ))}
        </span>
        {level}
      </span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function PageOne() {
  const focus = [
    {
      title: "Transcatheter heart valves",
      text: "Urgent TAVI / TAVR valve supply to cath labs across the Kingdom — direct to the department or through the hospital warehouse.",
      tag: "Edwards Lifesciences",
      key: true,
    },
    {
      title: "Coronary intervention",
      text: "Cardiology consumables for diagnostic and interventional procedures, from order to final invoice.",
      tag: "Cordis",
      key: false,
    },
    {
      title: "Peripheral & vascular access",
      text: "Devices for peripheral intervention and vascular access, supported inside the cath lab.",
      tag: "Argon Medical",
      key: false,
    },
    {
      title: "Interventional radiology",
      text: "Radiology consumables supplied to governmental and private hospitals across Riyadh.",
      tag: "Sterylab",
      key: false,
    },
  ];

  return (
    <Page>
      <Top />

      <header className="mc-hero">
        <div className="mc-hero-row">
          <div>
            <h1 className="mc-name">
              Mustafa <span>Ezz Al-Arab</span>
            </h1>
            <div className="mc-role">{profile.title}</div>
            <div className="mc-role-sub">Cardiology · Interventional radiology · Vascular surgery</div>
            <div className="mc-chips">
              <span className="mc-chip">Transcatheter heart valves</span>
              <span className="mc-chip">Cath lab consumables</span>
              <span className="mc-chip">NUPCO &amp; health clusters</span>
              <span className="mc-chip">Urgent supply</span>
            </div>
          </div>
          <figure className="mc-valve-fig" style={{ margin: 0 }}>
            <Valve />
            <figcaption>TAVI valve · end-on</figcaption>
          </figure>
        </div>
        <Ecg />
      </header>

      <div className="mc-kpis">
        <div className="mc-kpi">
          <b>
            12<i>+</i>
          </b>
          <small>Years in the field</small>
        </div>
        <div className="mc-kpi">
          <b>All</b>
          <small>Kingdom cath labs supplied</small>
        </div>
        <div className="mc-kpi">
          <b>
            4<i>lines</i>
          </b>
          <small>Active principal agencies</small>
        </div>
        <div className="mc-kpi">
          <b>
            2025<i>award</i>
          </b>
          <small>Top logistics recognition</small>
        </div>
      </div>

      <div className="mc-body">
        <main className="mc-main">
          <section>
            <Sec no="01" title="Clinical focus" />
            <div className="mc-focus">
              {focus.map((f) => (
                <article className={`mc-focus-card${f.key ? " is-key" : ""}`} key={f.title}>
                  <h4>{f.title}</h4>
                  <p>{f.text}</p>
                  <em>{f.tag}</em>
                </article>
              ))}
            </div>
          </section>

          <section>
            <Sec no="02" title="Coverage" />
            <div className="mc-cover-chips">
              {coverage.map((c) => (
                <span className="mc-cover-chip" key={c}>
                  {c}
                </span>
              ))}
            </div>
            <p className="mc-note">
              Each hospital&rsquo;s supply mechanism is run end to end — direct delivery to the
              department or through the warehouse — covering urgent valve requests as well as routine
              cath-lab and interventional-radiology consumables.
            </p>
          </section>

          <section>
            <Sec no="03" title="Supply mechanism" />
            <div className="mc-flow">
              {[
                { k: "01", t: "Urgent request from the cath lab" },
                { k: "02", t: "Product release and consignment check" },
                { k: "03", t: "Delivery to department or warehouse" },
                { k: "04", t: "Invoice, collection and follow-up" },
              ].map((step) => (
                <div className="mc-flow-step" key={step.k}>
                  <b>{step.k}</b>
                  {step.t}
                </div>
              ))}
            </div>
          </section>
        </main>

        <aside className="mc-side">
          <section>
            <div className="mc-side-title">Contact</div>
            <div className="mc-contact">
              <span>
                <b>Mobile</b>
                <a href={`tel:${profile.phone.replace(/\s/g, "")}`}>{profile.phone}</a>
              </span>
              <span>
                <b>Email</b>
                <a href={`mailto:${profile.email}`}>{profile.email}</a>
              </span>
              <span>
                <b>Based</b>
                {profile.location}
              </span>
            </div>
          </section>

          <section>
            <div className="mc-side-title">Languages</div>
            {languages.map((l) => (
              <LangRow key={l.name} name={l.name} level={l.level} dots={l.dots} />
            ))}
          </section>

          <section>
            <div className="mc-side-title">Personal</div>
            <dl style={{ margin: 0 }}>
              {personal.slice(0, 4).map((p) => (
                <div className="mc-row" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <div className="mc-side-title">Recognition</div>
            <div className="mc-award">
              <span className="mc-award-icon">★</span>
              <div>
                <h4>{award.title}</h4>
                <p>{award.text}</p>
                <em>Company-level recognition</em>
              </div>
            </div>
          </section>

          <section>
            <div className="mc-side-title">Career at a glance</div>
            <div className="mc-row">
              <span>2022 →</span>
              <span>Attiehmedico</span>
            </div>
            <div className="mc-row">
              <span>2021</span>
              <span>Arabian Food Trading</span>
            </div>
            <div className="mc-row">
              <span>2016 – 2020</span>
              <span>Al Arabi Medical</span>
            </div>
            <div className="mc-row">
              <span>2012 – 2016</span>
              <span>Vascular consumables</span>
            </div>
          </section>
        </aside>
      </div>

      <Foot page="01" />
    </Page>
  );
}

function PageTwo() {
  return (
    <Page>
      <Top />

      <header className="mc-head">
        <div className="mc-kicker">Experience &amp; portfolio</div>
        <h2 className="mc-h2">
          Twelve years on the <span>clinical front line</span>
        </h2>
      </header>

      <div className="mc-body">
        <main className="mc-main">
          <section>
            <Sec no="04" title="Experience" />
            <div className="mc-jobs">
              {experience.map((job) => (
                <article className={`mc-job${job.current ? " is-current" : ""}`} key={job.company + job.period}>
                  <div className="mc-job-top">
                    <span className="mc-job-co">{job.company}</span>
                    <span className="mc-job-period">{job.period}</span>
                  </div>
                  <div className="mc-job-role">{job.role}</div>
                  {job.place ? <div className="mc-job-place">{job.place}</div> : null}
                  {job.text ? <p>{job.text}</p> : null}
                  {job.bullets ? (
                    <ul className="mc-bullets">
                      {job.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  ) : null}
                  {job.tags ? (
                    <div className="mc-tags">
                      {job.tags.map((t) => (
                        <span className="mc-tag" key={t}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </section>

          <section>
            <Sec no="05" title="Strengths & skills" />
            <div className="mc-split">
              <div>
                <div className="mc-mini-title">Strengths</div>
                <ul className="mc-mini-list">
                  {strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mc-mini-title">Skills</div>
                <ul className="mc-mini-list">
                  {skills.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </main>

        <aside className="mc-side">
          <section>
            <div className="mc-side-title">Principal agencies</div>
            <div className="mc-principals">
              {agencies.map((a) => (
                <div className="mc-principal" key={a.name}>
                  <b>{a.name}</b>
                  <span>{a.focus}</span>
                </div>
              ))}
            </div>
            <div className="mc-mini-title" style={{ marginTop: "0.6em" }}>
              Previous brands
            </div>
            <div className="mc-pills">
              {previousBrands.map((b) => (
                <span className="mc-pill" key={b}>
                  {b}
                </span>
              ))}
            </div>
          </section>

          <section>
            <div className="mc-side-title">Education</div>
            <div className="mc-row">
              <span>{education.degree}</span>
              <span>{education.school}</span>
            </div>
            <p className="mc-note">{education.note}</p>
          </section>

          <section>
            <div className="mc-side-title">Training</div>
            {courses.map((c) => (
              <div className="mc-row" key={c.title}>
                <span style={{ whiteSpace: "normal" }}>{c.title}</span>
                <span>{c.note}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="mc-side-title">Field notes</div>
            <p className="mc-note" style={{ borderLeft: 0, paddingLeft: 0 }}>
              Works inside the cath lab with clinicians and procurement alike: product selection,
              urgent release, consignment tracking and final invoice.
            </p>
          </section>
        </aside>
      </div>

      <Foot page="02" />
    </Page>
  );
}

export default function ClinicalCv() {
  const [accent, setAccent] = useState("teal");

  return (
    <div className="mc-root" data-accent={accent}>
      <SheetStage className="mc-stage">
        <PageOne />
        <PageTwo />
      </SheetStage>
      <CvToolbar
        accents={ACCENTS}
        accent={accent}
        onAccent={setAccent}
        views={VIEWS}
        current="mustafa-2"
      />
    </div>
  );
}
