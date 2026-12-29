import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { VIEWS } from "../shared/views";
import { SheetStage, useFitPage } from "../ashraf/sheet";
import {
  agencies,
  award,
  brands,
  courses,
  coverage,
  education,
  experience,
  languages,
  personal,
  profile,
  skills,
  strengths,
} from "../cv/data";
import { Ecg, Valve } from "./figures";
import "./medfusion.css";

const ACCENTS: readonly Accent[] = [
  { id: "teal", color: "#0e6f68", label: "أخضر طبي" },
  { id: "maroon", color: "#8c3029", label: "نبيتي طبي" },
  { id: "indigo", color: "#274a6d", label: "أزرق كحلي" },
];

function Page({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref, 0.8);
  return (
    <section className="mfx-page">
      <div className="mfx-sheet" ref={ref}>
        {children}
      </div>
    </section>
  );
}

function Mast({ folio }: { folio: string }) {
  return (
    <header className="mfx-mast">
      <span className="mfx-mark">
        <i>ME</i>
        <b>The clinical record</b> · filed
      </span>
      <span className="mfx-mast-right">
        Riyadh · KSA · <b>Vol. 12 · 2026</b> · p. {folio}
      </span>
    </header>
  );
}

function Sec({ no, title, meta }: { no: string; title: string; meta?: string }) {
  return (
    <div className="mfx-sec">
      <span className="mfx-sec-no">{no}</span>
      <span className="mfx-sec-title">{title}</span>
      {meta ? <span className="mfx-sec-meta">{meta}</span> : null}
    </div>
  );
}

function Foot({ folio, left }: { folio: string; left: string }) {
  return (
    <footer className="mfx-foot">
      <span>{left}</span>
      <span>
        <b>{folio}</b> / 2
      </span>
      <span>{profile.email}</span>
    </footer>
  );
}

/* ------------------------------------------------------------------ */

function PageOne() {
  return (
    <Page>
      <Mast folio="1" />

      <header className="mfx-title">
        <div>
          <h1>
            Mustafa <em>Ezz Al-Arab</em>
          </h1>
          <div className="mfx-sub">
            Medical sales representative — cardiology, interventional radiology and vascular surgery
          </div>
          <div className="mfx-chips">
            <span className="mfx-chip">Transcatheter heart valves</span>
            <span className="mfx-chip">Cath lab consumables</span>
            <span className="mfx-chip">NUPCO &amp; clusters</span>
            <span className="mfx-chip">Urgent supply</span>
          </div>
          <div className="mfx-byline">
            <span>
              <b>Riyadh</b> · Saudi Arabia
            </span>
            <span>12+ years in the field</span>
            <span>{profile.phone}</span>
          </div>
        </div>
        <figure style={{ margin: 0 }}>
          <Valve className="mfx-valve" />
          <figcaption className="mfx-valve-cap">Fig. 0 — TAVI valve, end-on</figcaption>
        </figure>
      </header>

      <Ecg className="mfx-ecg" beats={5} />

      <div className="mfx-kpis">
        <div className="mfx-kpi">
          <b>
            12<i>yrs</i>
          </b>
          <small>Field experience</small>
        </div>
        <div className="mfx-kpi">
          <b>
            All<i>KSA</i>
          </b>
          <small>Cath labs supplied</small>
        </div>
        <div className="mfx-kpi">
          <b>
            4<i>lines</i>
          </b>
          <small>Principal agencies</small>
        </div>
        <div className="mfx-kpi">
          <b>
            2025<i>★</i>
          </b>
          <small>Top logistics award</small>
        </div>
      </div>

      <div className="mfx-cols">
        <main className="mfx-main">
          <section>
            <Sec no="1" title="Clinical appointments" meta="2012 — present" />
            <div className="mfx-entries">
              {experience.map((job) => (
                <article className="mfx-entry" key={job.company + job.period}>
                  <div className="mfx-entry-period">{job.period}</div>
                  <div>
                    <div className="mfx-entry-co">{job.company}</div>
                    <div className="mfx-entry-role">
                      {job.role}
                      {job.place ? ` · ${job.place}` : ""}
                    </div>
                    {job.text ? <p>{job.text}</p> : null}
                    {job.bullets ? (
                      <ul className="mfx-bullets">
                        {job.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                    {job.tags ? (
                      <div className="mfx-tags">
                        {job.tags.map((t) => (
                          <span key={t}>{t}</span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section>
            <Sec no="2" title="Therapeutic portfolio" meta="four principals" />
            <div className="mfx-caption">
              <b>Table 1</b> — agencies held and the therapy each one serves
            </div>
            <table className="mfx-table">
              <thead>
                <tr>
                  <th>Principal</th>
                  <th>Therapeutic focus</th>
                </tr>
              </thead>
              <tbody>
                {agencies.map((a) => (
                  <tr key={a.name}>
                    <td>
                      <b>{a.name}</b>
                    </td>
                    <td>{a.focus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </main>

        <aside className="mfx-notes">
          <section>
            <div className="mfx-note-title">Correspondence</div>
            <div className="mfx-note">
              <span>Mobile</span>
              <span>{profile.phone}</span>
            </div>
            <div className="mfx-note">
              <span>Email</span>
              <span style={{ wordBreak: "break-all" }}>{profile.email}</span>
            </div>
            <div className="mfx-note">
              <span>Based</span>
              <span>{profile.location}</span>
            </div>
          </section>

          <section>
            <div className="mfx-note-title">Particulars</div>
            {personal.slice(0, 4).map((p) => (
              <div className="mfx-note" key={p.label}>
                <span>{p.label}</span>
                <span>{p.value}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="mfx-note-title">Languages</div>
            {languages.map((l) => (
              <div className="mfx-note" key={l.name}>
                <span>{l.name}</span>
                <span>{l.level}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="mfx-note-title">Recognition</div>
            <div className="mfx-award">
              <b>{award.title}</b>
              <p>{award.text}</p>
            </div>
          </section>
        </aside>
      </div>

      <Foot folio="1" left="Mostafa Ezz Al-Arab — curriculum vitae" />
    </Page>
  );
}

function PageTwo() {
  return (
    <Page>
      <Mast folio="2" />

      <header className="mfx-title" style={{ gridTemplateColumns: "minmax(0, 1fr) 34mm" }}>
        <div>
          <h1 style={{ fontSize: "2.45em" }}>
            Territory, coverage <em>and capability</em>
          </h1>
          <div className="mfx-sub">
            How the Kingdom&rsquo;s cath labs, procurement offices and warehouses are served
          </div>
        </div>
        <figure style={{ margin: 0 }}>
          <Ecg className="mfx-ecg" beats={2} />
        </figure>
      </header>

      <div className="mfx-cols">
        <main className="mfx-main">
          <section>
            <Sec no="3" title="Territory" meta="the Kingdom" />
            <p className="mfx-para">
              Supply runs from <strong>NUPCO</strong> and the health clusters down to individual
              departments: every account keeps its own mechanism — direct release to the cath lab or
              delivery through the hospital warehouse — and the loop closes with the final invoice.
            </p>
            <div className="mfx-chips">
              {coverage.map((c) => (
                <span className="mfx-chip" key={c}>
                  {c}
                </span>
              ))}
            </div>
            <figure className="mfx-figure">
              <div className="mfx-caption">
                <b>Figure 1</b> — the supply mechanism, first request to final invoice
              </div>
              <div className="mfx-figure-grid">
                {[
                  { k: "i", t: "Urgent request from the cath lab" },
                  { k: "ii", t: "Product release and consignment check" },
                  { k: "iii", t: "Delivery to department or warehouse" },
                  { k: "iv", t: "Invoice, collection and follow-up" },
                ].map((step) => (
                  <div className="mfx-figure-step" key={step.k}>
                    <b>{step.k}</b>
                    {step.t}
                  </div>
                ))}
              </div>
            </figure>
          </section>

          <section>
            <Sec no="4" title="Capability" meta="strengths & skills" />
            <div className="mfx-two">
              <div>
                <div className="mfx-list-title">Strengths</div>
                <ul className="mfx-list">
                  {strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="mfx-list-title">Skills</div>
                <ul className="mfx-list">
                  {skills.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section>
            <Sec no="5" title="Education & training" />
            <div className="mfx-entry">
              <div className="mfx-entry-period">Degree</div>
              <div>
                <div className="mfx-entry-co">
                  {education.degree} — {education.school}
                </div>
                <p>{education.note}</p>
                <ul className="mfx-bullets">
                  {courses.map((c) => (
                    <li key={c.title}>
                      {c.title} — {c.note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <div className="mfx-quote">
            “The fastest supply and the most reliable supply mechanism across all hospitals.”
            <em>Attieh Medico · 2025</em>
          </div>
        </main>

        <aside className="mfx-notes">
          <section>
            <div className="mfx-note-title">Brands handled</div>
            {brands.map((b) => (
              <div className={`mfx-brand${b.active ? " is-active" : ""}`} key={b.name}>
                <b>{b.name}</b>
                <span>{b.focus}</span>
              </div>
            ))}
          </section>

          <section>
            <div className="mfx-note-title">Career span</div>
            <div className="mfx-note">
              <span>2012 – 2016</span>
              <span>Vascular consumables</span>
            </div>
            <div className="mfx-note">
              <span>2016 – 2020</span>
              <span>Al Arabi Medical</span>
            </div>
            <div className="mfx-note">
              <span>2021</span>
              <span>Arabian Food Trading</span>
            </div>
            <div className="mfx-note">
              <span>2022 →</span>
              <span>Attiehmedico</span>
            </div>
          </section>

          <section>
            <div className="mfx-note-title">Therapy lines</div>
            <p className="mfx-note-text">
              Transcatheter heart valves (TAVI / TAVR) · coronary and peripheral intervention ·
              interventional radiology consumables.
            </p>
          </section>

          <section>
            <div className="mfx-note-title">Field note</div>
            <p className="mfx-note-text">
              Works inside the cath lab with clinicians and procurement alike: product selection,
              urgent release, consignment tracking and the final invoice.
            </p>
          </section>
        </aside>
      </div>

      <Foot folio="2" left="Mostafa Ezz Al-Arab — curriculum vitae" />
    </Page>
  );
}

export default function MedFusionCv() {
  const [accent, setAccent] = useState("teal");

  return (
    <div className="mfx-root" data-accent={accent}>
      <SheetStage className="mfx-stage">
        <PageOne />
        <PageTwo />
      </SheetStage>
      <CvToolbar
        accents={ACCENTS}
        accent={accent}
        onAccent={setAccent}
        views={VIEWS}
        current="mustafa-5"
      />
    </div>
  );
}
