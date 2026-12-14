import type { ReactNode, Ref } from "react";
import { CheckIcon, MailIcon, PhoneIcon, PinIcon, TrophyIcon } from "./Icons";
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
} from "./data";

function RailBlock({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rail-block">
      <h2 className="rail-title">{title}</h2>
      {children}
    </section>
  );
}

function ContactRow({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="contact-row">
      {icon}
      <div>
        <small>{label}</small>
        <span>{value}</span>
      </div>
    </div>
  );
}

function Section({
  title,
  num,
  children,
}: {
  title: string;
  num: string;
  children: ReactNode;
}) {
  return (
    <section>
      <div className="sec">
        <span className="sec-title">{title}</span>
        <span className="sec-num">{num}</span>
      </div>
      {children}
    </section>
  );
}

export default function CvPage({ innerRef }: { innerRef?: Ref<HTMLDivElement> }) {
  return (
    <div className="cv-page">
      <div className="cv-content" ref={innerRef}>
        {/* ---------------- rail ---------------- */}
        <aside className="cv-rail">
          <div>
            <div className="monogram">{profile.initials}</div>
            <div className="rail-brand">Curriculum Vitae</div>
          </div>

          <RailBlock title="Contact">
            <ContactRow icon={<PhoneIcon />} label="Mobile" value={profile.phone} />
            <ContactRow icon={<MailIcon />} label="Email" value={profile.email} />
            <ContactRow icon={<PinIcon />} label="Based in" value={profile.location} />
          </RailBlock>

          <RailBlock title="Languages">
            {languages.map((l) => (
              <div className="lang-row" key={l.name}>
                <div>
                  <span className="lang-name">{l.name}</span>
                  <span className="lang-level">{l.level}</span>
                </div>
                <div className="dots" aria-hidden>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <i key={i} className={i < l.dots ? "on" : ""} />
                  ))}
                </div>
              </div>
            ))}
          </RailBlock>

          <RailBlock title="Personal">
            <dl className="personal-list">
              {personal.map((p) => (
                <div className="personal-row" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
          </RailBlock>

          <RailBlock title="Education">
            <div className="edu-degree">{education.degree}</div>
            <div className="edu-school">{education.school}</div>
            <p className="edu-note">{education.note}</p>
          </RailBlock>

          <RailBlock title="Courses">
            {courses.map((c) => (
              <div className="course" key={c.title}>
                <div className="course-title">{c.title}</div>
                <div className="course-note">{c.note}</div>
              </div>
            ))}
          </RailBlock>

          <RailBlock title="Agencies handled">
            {agencies.map((a) => (
              <div className="agency-row" key={a.name}>
                <span className="agency-name">{a.name}</span>
                <span className="agency-focus">{a.focus}</span>
              </div>
            ))}
            <div className="agency-also">Also · {previousBrands.join(" · ")}</div>
          </RailBlock>

          <div className="rail-foot">References on request</div>
        </aside>

        {/* ---------------- main ---------------- */}
        <main className="cv-main">
          <header className="cv-header">
            <div className="kicker">Medical Sales · Cardiology · Interventional Radiology</div>
            <h1 className="cv-name">
              Mustafa Ezz Al-Arab <em>Mohammed</em>
            </h1>
            <div className="cv-role">
              <span>{profile.title}</span>
              <span className="sep" />
              <span>12+ Years</span>
              <span className="sep" />
              <span>Riyadh, KSA</span>
            </div>
            <div className="header-rule" />
          </header>

          <p className="summary">
            <strong>Sales professional with 12+ years of experience</strong> across medical devices,
            vascular and organ-surgery supplies, and FMCG distribution. Trusted by private and
            governmental hospitals in Riyadh to own the full commercial cycle — hospital access,
            product presentation, invoicing, collection and direct delivery to departments.
          </p>

          <aside className="award">
            <div className="award-badge">
              <TrophyIcon />
            </div>
            <div>
              <div className="award-title">{award.title}</div>
              <p className="award-text">{award.text}</p>
            </div>
          </aside>

          <Section title="Experience" num="01">
            <div className="timeline">
              {experience.map((job) => (
                <article className={`job${job.current ? " is-current" : ""}`} key={job.company + job.period}>
                  <div className="job-head">
                    <div>
                      <div className="job-company">{job.company}</div>
                      <div className="job-role">
                        {job.role}
                        {job.place ? <span className="where">{job.place}</span> : null}
                      </div>
                    </div>
                    <div className="job-date">{job.period}</div>
                  </div>
                  {job.text ? <p className="job-text">{job.text}</p> : null}
                  {job.bullets ? (
                    <ul className="bullets">
                      {job.bullets.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  ) : null}
                  {job.tags ? (
                    <div className="tags">
                      {job.tags.map((t) => (
                        <span className="tag" key={t}>
                          {t}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          </Section>

          <Section title="Core Strengths" num="02">
            <div className="strengths">
              {strengths.map((s) => (
                <div className="strength" key={s}>
                  <CheckIcon />
                  <span>{s}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Skills" num="03">
            <div className="chips">
              {skills.map((s) => (
                <span className="chip" key={s}>
                  {s}
                </span>
              ))}
            </div>
          </Section>

          <div className="coverage">
            <div className="coverage-label">Hospital coverage · Riyadh</div>
            <div className="coverage-list">
              {coverage.map((c) => (
                <span key={c}>{c}</span>
              ))}
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
