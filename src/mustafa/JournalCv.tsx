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
import "./journal.css";

const ACCENTS: readonly Accent[] = [
  { id: "maroon", color: "#7b2b26", label: "نبيتي طبي" },
  { id: "teal", color: "#1f4a44", label: "أخضر داكن" },
  { id: "navy", color: "#23395d", label: "أزرق كحلي" },
];

function Page({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref, 0.8);
  return (
    <section className="jr-page">
      <div className="jr-sheet" ref={ref}>
        {children}
      </div>
    </section>
  );
}

function Masthead({ folio }: { folio: string }) {
  return (
    <header className="jr-masthead">
      <span>
        <b>The clinical record</b> — a working CV
      </span>
      <span>Vol. 12 · No. 1 · Riyadh · 2026 · p. {folio}</span>
    </header>
  );
}

function Sec({ no, title, meta }: { no: string; title: string; meta?: string }) {
  return (
    <div className="jr-sec">
      <span className="jr-sec-no">{no}.</span>
      <span className="jr-sec-title">{title}</span>
      {meta ? <span className="jr-sec-meta">{meta}</span> : null}
    </div>
  );
}

function Foot({ folio, left }: { folio: string; left: string }) {
  return (
    <footer className="jr-foot">
      <span>{left}</span>
      <span>
        <b>{folio}</b> / 2
      </span>
      <span>{profile.email}</span>
    </footer>
  );
}

function Note({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="jr-note-title">{title}</div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ */

function PageOne() {
  return (
    <Page>
      <Masthead folio="1" />

      <header className="jr-title">
        <h1>
          Mustafa <em>Ezz Al-Arab</em>
        </h1>
        <div className="jr-sub">
          Medical sales representative — cardiology, interventional radiology and vascular surgery
        </div>
        <div className="jr-byline">
          <span>
            <b>Riyadh</b> · Saudi Arabia
          </span>
          <span>12+ years in the field</span>
          <span>{profile.email}</span>
          <span>{profile.phone}</span>
        </div>
      </header>

      <section className="jr-abstract">
        <div className="jr-abstract-label">Abstract</div>
        <p>
          {profile.summaryLead}
          {profile.summary}
        </p>
      </section>

      <div className="jr-cols">
        <main className="jr-main">
          <section>
            <Sec no="1" title="Clinical appointments" meta="2012 — present" />
            <div className="jr-entries">
              {experience.map((job) => (
                <article className="jr-entry" key={job.company + job.period}>
                  <div className="jr-entry-year">{job.period}</div>
                  <div>
                    <div className="jr-entry-co">{job.company}</div>
                    <div className="jr-entry-role">
                      {job.role}
                      {job.place ? ` · ${job.place}` : ""}
                    </div>
                    {job.text ? <p>{job.text}</p> : null}
                    {job.bullets ? (
                      <ul className="jr-bullets">
                        {job.bullets.map((b) => (
                          <li key={b}>{b}</li>
                        ))}
                      </ul>
                    ) : null}
                    {job.tags ? (
                      <div className="jr-tags">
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
            <div className="jr-caption">
              <b>Table 1</b> — agencies held and the therapy each one serves
            </div>
            <table className="jr-table">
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

        <aside className="jr-notes">
          <Note title="Correspondence">
            <div className="jr-note">
              <span>Mobile</span>
              <span>{profile.phone}</span>
            </div>
            <div className="jr-note">
              <span>Email</span>
              <span style={{ wordBreak: "break-all" }}>{profile.email}</span>
            </div>
            <div className="jr-note">
              <span>Based</span>
              <span>{profile.location}</span>
            </div>
          </Note>

          <Note title="Particulars">
            {personal.slice(0, 4).map((p) => (
              <div className="jr-note" key={p.label}>
                <span>{p.label}</span>
                <span>{p.value}</span>
              </div>
            ))}
          </Note>

          <Note title="Languages">
            {languages.map((l) => (
              <div className="jr-note" key={l.name}>
                <span>{l.name}</span>
                <span>{l.level}</span>
              </div>
            ))}
          </Note>

          <Note title="Recognition">
            <p className="jr-credit">{award.title}</p>
            <p className="jr-note-text" style={{ marginTop: "0.3em" }}>
              {award.text}
            </p>
          </Note>
        </aside>
      </div>

      <Foot folio="1" left="Mostafa Ezz Al-Arab — curriculum vitae" />
    </Page>
  );
}

function PageTwo() {
  return (
    <Page>
      <Masthead folio="2" />

      <header className="jr-title" style={{ paddingBottom: "0.55em" }}>
        <h1 style={{ fontSize: "2.55em" }}>
          Territory, coverage <em>and capability</em>
        </h1>
        <div className="jr-sub">
          How the Kingdom&rsquo;s cath labs, procurement offices and warehouses are served
        </div>
      </header>

      <div className="jr-cols">
        <main className="jr-main">
          <section>
            <Sec no="3" title="Territory" meta="the Kingdom" />
            <p className="jr-para">
              Supply runs from <strong>NUPCO</strong> and the health clusters down to individual
              departments: every account keeps its own mechanism — direct release to the cath lab or
              delivery through the hospital warehouse — and the loop closes with the final invoice.
            </p>
            <div className="jr-coverage">
              {coverage.map((c) => (
                <span key={c}>
                  <em>{c}</em>
                </span>
              ))}
            </div>

            <figure className="jr-figure" style={{ margin: "0.55em 0 0" }}>
              <div className="jr-caption">
                <b>Figure 1</b> — the supply mechanism, first request to final invoice
              </div>
              <div className="jr-figure-grid">
                {[
                  { k: "i", t: "Urgent request from the cath lab" },
                  { k: "ii", t: "Product release and consignment check" },
                  { k: "iii", t: "Delivery to department or warehouse" },
                  { k: "iv", t: "Invoice, collection and follow-up" },
                ].map((step) => (
                  <div className="jr-figure-step" key={step.k}>
                    <b>{step.k}</b>
                    {step.t}
                  </div>
                ))}
              </div>
            </figure>
          </section>

          <section>
            <Sec no="4" title="Capability" meta="strengths & skills" />
            <p className="jr-para" style={{ marginBottom: "0.5em" }}>
              The legal degree is not a footnote: tenders, contracts and receivables are read the same
              way as a clinical brief — terms first, then the procedure.
            </p>
            <div className="jr-two">
              <div>
                <div className="jr-list-title">Strengths</div>
                <ul className="jr-list">
                  {strengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="jr-list-title">Skills</div>
                <ul className="jr-list">
                  {skills.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section>
            <Sec no="5" title="Education & training" />
            <div className="jr-entry" style={{ gridTemplateColumns: "20mm minmax(0, 1fr)" }}>
              <div className="jr-entry-year">Degree</div>
              <div>
                <div className="jr-entry-co">
                  {education.degree} — {education.school}
                </div>
                <p>{education.note}</p>
                <ul className="jr-bullets">
                  {courses.map((c) => (
                    <li key={c.title}>
                      {c.title} — {c.note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <div className="jr-quote">
            “The fastest supply and the most reliable supply mechanism across all hospitals.”
            <em>Attieh Medico · 2025</em>
          </div>
        </main>

        <aside className="jr-notes">
          <Note title="Brands handled">
            {brands.map((b) => (
              <div className={`jr-brand${b.active ? " is-active" : ""}`} key={b.name}>
                <b>{b.name}</b>
                <span>{b.focus}</span>
              </div>
            ))}
          </Note>

          <Note title="Career span">
            <div className="jr-note">
              <span>2012 – 2016</span>
              <span>Vascular consumables</span>
            </div>
            <div className="jr-note">
              <span>2016 – 2020</span>
              <span>Al Arabi Medical</span>
            </div>
            <div className="jr-note">
              <span>2021</span>
              <span>Arabian Food Trading</span>
            </div>
            <div className="jr-note">
              <span>2022 →</span>
              <span>Attiehmedico</span>
            </div>
          </Note>

          <Note title="Therapy lines">
            <p className="jr-note-text">
              Transcatheter heart valves (TAVI / TAVR) · coronary and peripheral intervention ·
              interventional radiology consumables.
            </p>
          </Note>

          <Note title="Field note">
            <p className="jr-note-text">
              Works inside the cath lab with clinicians and procurement alike: product selection,
              urgent release, consignment tracking and the final invoice.
            </p>
          </Note>
        </aside>
      </div>

      <Foot folio="2" left="Mostafa Ezz Al-Arab — curriculum vitae" />
    </Page>
  );
}

export default function JournalCv() {
  const [accent, setAccent] = useState("maroon");

  return (
    <div className="jr-root" data-accent={accent}>
      <SheetStage className="jr-stage">
        <PageOne />
        <PageTwo />
      </SheetStage>
      <CvToolbar
        accents={ACCENTS}
        accent={accent}
        onAccent={setAccent}
        views={VIEWS}
        current="mustafa-4"
      />
    </div>
  );
}
