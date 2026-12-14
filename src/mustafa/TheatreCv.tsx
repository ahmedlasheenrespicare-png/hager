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
import { Ecg, Ruler, Valve } from "./figures";
import "./theatre.css";

const ACCENTS: readonly Accent[] = [
  { id: "signal", color: "#37e6c9", label: "إشارة خضراء" },
  { id: "electric", color: "#4aa8ff", label: "أزرق كهربي" },
  { id: "critical", color: "#ff5d6c", label: "أحمر حرج" },
];

function Page({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref, 0.78);
  return (
    <section className="th-page">
      <div className="th-sheet" ref={ref}>
        {children}
      </div>
    </section>
  );
}

function Top() {
  return (
    <header className="th-top">
      <span>
        <b>M. EZZ AL-ARAB</b> · field record
      </span>
      <span className="th-status">
        <i />
        Active · Riyadh
      </span>
    </header>
  );
}

function Sec({ no, title }: { no: string; title: string }) {
  return (
    <div className="th-sec">
      <span className="th-sec-no">{no}</span>
      <span className="th-sec-title">{title}</span>
    </div>
  );
}

function Foot({ page, note }: { page: string; note: string }) {
  return (
    <footer className="th-foot">
      <span>
        <b>{profile.name}</b> · {note}
      </span>
      <span className="on">Sheet {page} / 02</span>
      <span>{profile.email}</span>
    </footer>
  );
}

/* ------------------------------------------------------------------ */

function PageOne() {
  return (
    <Page>
      <Top />

      <header className="th-hero">
        <div>
          <h1 className="th-name">
            Mustafa <span>Ezz Al-Arab</span>
          </h1>
          <div className="th-role">Medical sales representative</div>
          <div className="th-role-sub">Cardiology · Interventional radiology · Vascular surgery</div>

          <div className="th-specs">
            <div className="th-spec">
              <small>Territory</small>
              <b>Riyadh &amp; the Kingdom</b>
            </div>
            <div className="th-spec">
              <small>Call points</small>
              <b>Cath lab · IR · procurement</b>
            </div>
            <div className="th-spec">
              <small>Lines held</small>
              <b>4 principals</b>
            </div>
          </div>
        </div>
        <Valve className="th-valve" />
      </header>

      <Ecg className="th-ecg" beats={5} />

      <div className="th-vitals">
        <div className="th-vital">
          <b>
            12<i>yrs</i>
          </b>
          <small>Field experience</small>
        </div>
        <div className="th-vital">
          <b>
            All<i>KSA</i>
          </b>
          <small>Cath labs supplied</small>
        </div>
        <div className="th-vital">
          <b>
            4<i>lines</i>
          </b>
          <small>Principal agencies</small>
        </div>
        <div className="th-vital">
          <b>
            2025<i>★</i>
          </b>
          <small>Top logistics award</small>
        </div>
      </div>

      <div className="th-body">
        <main className="th-main">
          <section>
            <Sec no="01" title="Territory" />
            <div className="th-chips">
              {coverage.map((c) => (
                <span className="th-chip" key={c}>
                  {c}
                </span>
              ))}
            </div>
            <p className="th-note">
              Every hospital&rsquo;s supply mechanism is run end to end — direct release to the
              department or through the warehouse, for urgent valve requests and routine cath-lab
              consumables alike.
            </p>
          </section>

          <section>
            <Sec no="02" title="Therapy lines" />
            <div className="th-lines">
              {[
                { name: "Transcatheter heart valves", sub: "TAVI / TAVR", tag: "Edwards" },
                { name: "Coronary intervention", sub: "Diagnostic & guiding", tag: "Cordis" },
                { name: "Peripheral & vascular access", sub: "Interventional", tag: "Argon" },
                { name: "Interventional radiology", sub: "Consumables", tag: "Sterylab" },
              ].map((l) => (
                <div className="th-line" key={l.name}>
                  <div className="th-line-name">
                    {l.name}
                    <em>{l.sub}</em>
                  </div>
                  <span className="th-line-tag">{l.tag}</span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <Sec no="03" title="Supply chain" />
            <div className="th-flow">
              {[
                { k: "01", t: "Urgent request from the cath lab" },
                { k: "02", t: "Release and consignment check" },
                { k: "03", t: "Department or warehouse" },
                { k: "04", t: "Invoice and collection" },
              ].map((step) => (
                <div className="th-flow-step" key={step.k}>
                  <b>{step.k}</b>
                  {step.t}
                </div>
              ))}
            </div>
          </section>

          <section>
            <Sec no="04" title="Field note" />
            <p className="th-note" style={{ borderLeft: "2px solid var(--accent)" }}>
              Works inside the cath lab with clinicians and procurement alike: product selection,
              urgent release, consignment tracking and the final invoice — the same loop, every order.
            </p>
          </section>
        </main>

        <aside className="th-rail">
          <section>
            <div className="th-block-title">Contact</div>
            <div className="th-row">
              <span>Mobile</span>
              <span>{profile.phone}</span>
            </div>
            <div className="th-row">
              <span>Email</span>
              <span style={{ fontSize: "0.9em" }}>{profile.email}</span>
            </div>
            <div className="th-row">
              <span>Based</span>
              <span>{profile.location}</span>
            </div>
          </section>

          <section>
            <div className="th-block-title">Languages</div>
            {languages.map((l) => (
              <div className="th-row" key={l.name}>
                <span>{l.name}</span>
                <span>{l.level}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="th-block-title">Personal</div>
            {personal.slice(0, 4).map((p) => (
              <div className="th-row" key={p.label}>
                <span>{p.label}</span>
                <span>{p.value}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="th-block-title">Principals</div>
            <div className="th-lines-mini">
              {agencies.map((a) => (
                <div className="th-line-mini" key={a.name}>
                  <span>{a.name}</span>
                  <em>{a.focus}</em>
                </div>
              ))}
            </div>
          </section>

          <section>
            <div className="th-block-title">Commendation</div>
            <div className="th-commend">
              <b>{award.title}</b>
              <p>{award.text}</p>
            </div>
          </section>

          <section style={{ position: "relative" }}>
            <div className="th-block-title">Career span</div>
            <div style={{ display: "flex", gap: "0.5em", alignItems: "stretch" }}>
              <Ruler className="th-ruler" />
              <div style={{ flex: 1 }}>
                <div className="th-row">
                  <span>2012 – 2016</span>
                  <span>Vascular consumables</span>
                </div>
                <div className="th-row">
                  <span>2016 – 2020</span>
                  <span>Al Arabi Medical</span>
                </div>
                <div className="th-row">
                  <span>2021</span>
                  <span>Arabian Food Trading</span>
                </div>
                <div className="th-row">
                  <span>2022 →</span>
                  <span>Attiehmedico</span>
                </div>
              </div>
            </div>
          </section>
        </aside>
      </div>

      <Foot page="01" note="medical sales · cardiology" />
    </Page>
  );
}

function PageTwo() {
  return (
    <Page>
      <Top />

      <header className="th-hero" style={{ gridTemplateColumns: "minmax(0, 1fr) 40mm" }}>
        <div>
          <div className="th-role" style={{ marginTop: 0 }}>
            Operations log
          </div>
          <h1 className="th-name" style={{ fontSize: "1.95em", marginTop: "0.2em" }}>
            Twelve years <span>in the field</span>
          </h1>
          <div className="th-role-sub">Appointments · principals · training</div>
        </div>
        <Ecg className="th-ecg" beats={2} />
      </header>

      <div className="th-body">
        <main className="th-main">
          <section>
            <Sec no="05" title="Appointments" />
            <div className="th-log">
              {experience.map((job) => (
                <article
                  className={`th-entry${job.current ? " is-current" : ""}`}
                  key={job.company + job.period}
                >
                  <div className="th-entry-year">{job.period}</div>
                  <div className="th-entry-body">
                    <div className="th-entry-co">{job.company}</div>
                    <div className="th-entry-role">
                      {job.role}
                      {job.place ? ` · ${job.place}` : ""}
                    </div>
                    {job.text ? <p>{job.text}</p> : null}
                    {job.bullets ? (
                      <ul className="th-bullets">
                        {job.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                    {job.tags ? (
                      <div className="th-tags">
                        {job.tags.map((t) => (
                          <span className="th-tag" key={t}>
                            {t}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <Sec no="06" title="Signal" />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1em" }}>
              <div>
                <div className="th-block-title">Strengths</div>
                <ul className="th-bullets">
                  {strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="th-block-title">Skills</div>
                <ul className="th-bullets">
                  {skills.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </main>

        <aside className="th-rail">
          <section>
            <div className="th-block-title">Principals</div>
            <div className="th-lines-mini">
              {agencies.map((a) => (
                <div className="th-line-mini" key={a.name}>
                  <span>{a.name}</span>
                  <em>{a.focus}</em>
                </div>
              ))}
            </div>
            <div className="th-block-title" style={{ marginTop: "0.55em" }}>
              Previous
            </div>
            <div className="th-tags">
              {previousBrands.map((b) => (
                <span className="th-tag" key={b}>
                  {b}
                </span>
              ))}
            </div>
          </section>

          <section>
            <div className="th-block-title">Education</div>
            <div className="th-row">
              <span>Degree</span>
              <span>{education.degree}</span>
            </div>
            <div className="th-row">
              <span>Faculty</span>
              <span>{education.school}</span>
            </div>
            <p className="th-note">{education.note}</p>
          </section>

          <section>
            <div className="th-block-title">Training</div>
            {courses.map((c) => (
              <div className="th-row" key={c.title}>
                <span style={{ whiteSpace: "normal" }}>{c.title}</span>
                <span>{c.note}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="th-block-title">Coverage</div>
            <div className="th-chips">
              {coverage.slice(0, 5).map((c) => (
                <span className="th-chip" key={c}>
                  {c}
                </span>
              ))}
            </div>
          </section>
        </aside>
      </div>

      <Foot page="02" note="appointments & portfolio" />
    </Page>
  );
}

export default function TheatreCv() {
  const [accent, setAccent] = useState("signal");

  return (
    <div className="th-root" data-accent={accent}>
      <SheetStage className="th-stage">
        <PageOne />
        <PageTwo />
      </SheetStage>
      <CvToolbar
        accents={ACCENTS}
        accent={accent}
        onAccent={setAccent}
        views={VIEWS}
        current="mustafa-3"
      />
    </div>
  );
}
