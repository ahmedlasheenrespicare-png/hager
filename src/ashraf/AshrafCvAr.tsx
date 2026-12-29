import { useRef, useState, type ReactNode } from "react";
import CvToolbar, { type Accent } from "../shared/CvToolbar";
import { useFitPage, SheetStage } from "./sheet";
import { CareerTimeline, HBars, MiniBar, StatsRow } from "./charts";
import { CheckIcon, MailIcon, PhoneIcon, PinIcon } from "../cv/Icons";
import { VIEWS } from "../shared/views";
import { FONTS_AR, useCvFont } from "../shared/fonts";
import { contractStats, contractTotal, portfolioStats, profile, software, contracts } from "./data";
import {
  alsoDeliveredAr,
  areaHighlightsAr,
  careerAr,
  contractScopesAr,
  educationAr,
  experienceAr,
  languagesAr,
  membershipsAr,
  personalAr,
  profileAr,
  projectsAr,
  skillsAr,
  statsAr,
} from "./data-ar";
import "./ashraf.css";
import "./ashraf-ar.css";

const ACCENTS: readonly Accent[] = [
  { id: "blueprint", color: "#1b4c73", label: "أزرق هندسي" },
  { id: "iron", color: "#3a4650", label: "رمادي حديد" },
  { id: "pine", color: "#2b5b50", label: "أخضر بترولي" },
];

const SAR = new Intl.NumberFormat("en-US");

function Page({ num, children }: { num: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useFitPage(ref, 0.76);
  return (
    <section className="acv-page">
      <div className="acv-sheet" ref={ref}>
        {children}
      </div>
      <span className="acv-pageno">{num} · م. أشرف لاشين</span>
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
          <span className="acv-cv-label">{profileAr.cvLabel}</span>
          <span className="acv-pmp">{profileAr.badge}</span>
        </div>

        <h1 className="acv-name">
          {profileAr.nameFirst} <span>{profileAr.nameLast}</span>
        </h1>

        <div className="acv-role">
          {profileAr.roles.map((r, i) => (
            <span key={r} className="acv-role-part">
              {i > 0 ? <span className="dot" /> : null}
              {r}
            </span>
          ))}
        </div>

        <div className="adisc">
          {profileAr.chips.map((c) => (
            <span key={c}>{c}</span>
          ))}
        </div>

        <div className="acv-herostats">
          {statsAr.map((s) => (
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
            <SectionHead num="01" title="الملف المهني" />
            <p className="acv-lead">
              <strong>{profileAr.summaryStrong}</strong>
              {profileAr.summary.slice(profileAr.summaryStrong.length)}
            </p>
          </section>

          <section>
            <SectionHead num="02" title="الخبرة العملية" />
            <CareerTimeline segments={careerAr.segments} years={careerAr.years} yearUnit="سنة" />
            {experienceAr.map((job) => (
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
            <SectionHead num="03" title="التعليم والشهادات" />
            <div className="acv-edu">
              <div className="acv-edu-top">
                <div className="acv-edu-degree">{educationAr.degree}</div>
                <div className="acv-edu-period">{educationAr.period}</div>
              </div>
              <div className="acv-edu-school">{educationAr.school}</div>
              <div className="acv-edu-meta">
                <span>{educationAr.grade}</span>
                <span>{educationAr.project}</span>
                <span>{educationAr.supervisor}</span>
              </div>
            </div>
            <div className="acv-edu">
              <div className="acv-edu-top">
                <div className="acv-edu-degree">{educationAr.pmpTitle}</div>
              </div>
              <div className="acv-edu-meta">
                {educationAr.pmpMeta.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>
          </section>

          <section>
            <SectionHead num="04" title="المهارات الأساسية" />
            <div className="acv-skills">
              {skillsAr.map((s) => (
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
            <div className="acv-rail-title">التواصل</div>
            <div className="acv-contact">
              <ContactRow icon={<MailIcon />} label="البريد الإلكتروني" value={profile.email1} />
              <ContactRow icon={<MailIcon />} label="بريد بديل" value={profile.email2} />
              <ContactRow icon={<PhoneIcon />} label="موبايل / واتساب" value={profile.phone1} />
              <ContactRow icon={<PhoneIcon />} label="موبايل بديل" value={profile.phone2} />
              <ContactRow icon={<PinIcon />} label="مقر الإقامة" value={profileAr.location} />
              <ContactRow icon={<PinIcon />} label="وعنوان آخر" value={profileAr.location2} />
            </div>
          </section>

          <section>
            <div className="acv-rail-title">البيانات الشخصية</div>
            <dl className="acv-facts">
              {personalAr.map((p) => (
                <div className="acv-fact" key={p.label}>
                  <dt>{p.label}</dt>
                  <dd>{p.value}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <div className="acv-rail-title">اللغات</div>
            <div className="acv-lang">
              {languagesAr.map((l) => (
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
            <div className="acv-rail-title">العضويات</div>
            {membershipsAr.map((m) => (
              <div className="acv-member" key={m}>
                {m}
              </div>
            ))}
          </section>

          <section>
            <div className="acv-rail-title">البرامج</div>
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
        <div className="acv-head-kicker">المحفظة · 02</div>
        <div className="acv-head-title">محفظة المقاولات</div>
        <div className="acv-head-sub">
          <span>مساكن الجزيرة للمقاولات — القصيم، السعودية</span>
          <span className="chip">2013 — حتى الآن</span>
          <span className="chip">{contracts.length} عقدًا</span>
          <span className="acv-head-total">
            <b>{SAR.format(contractTotal)}</b>
            <small>ريال · إجمالي قيمة المحفظة</small>
          </span>
        </div>
      </header>

      <div className="acv-content">
        <StatsRow
          items={[
            { value: String(contractStats.count), label: "عقود منفّذة" },
            {
              value: (contractStats.largest / 1e6).toFixed(1),
              suffix: "مليون",
              label: "أكبر عقد",
              hint: "إسكان الراجحي",
            },
            {
              value: (contractStats.average / 1e6).toFixed(1),
              suffix: "مليون",
              label: "متوسط العقد",
            },
            {
              value: (contractStats.median / 1e6).toFixed(1),
              suffix: "مليون",
              label: "وسيط العقود",
            },
          ]}
        />
        <table className="acv-table">
          <thead>
            <tr>
              <th>#</th>
              <th>المشروع / نطاق الأعمال</th>
              <th className="num">القيمة · ريال</th>
            </tr>
          </thead>
          <tbody>
            {contracts.map((c, i) => (
              <tr key={c.ar}>
                <td className="idx">{String(i + 1).padStart(2, "0")}</td>
                <td>
                  <div className="p-ar">{c.ar}</div>
                  <div className="p-ar-sub">{contractScopesAr[c.en] ?? c.scope}</div>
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
              <td className="label">إجمالي قيمة المحفظة</td>
              <td className="amount">{SAR.format(contractTotal)}</td>
            </tr>
          </tfoot>
        </table>

        <div className="acv-note">
          عقود نُفّذت بالتوازي مع أعمال المكتب الفني — أمانة منطقة القصيم، وجامعة القصيم، وإسكان
          جامعة سليمان الراجحي، ومبانٍ تعليمية وصحية وبلدية.
        </div>
      </div>
    </Page>
  );
}

function PageThree() {
  return (
    <Page num="03 / 03">
      <header className="acv-head">
        <div className="acv-head-kicker">المحفظة · 03</div>
        <div className="acv-head-title">التصميم والإشراف</div>
        <div className="acv-head-sub">
          <span>عربية للتصميم والاستشارات الهندسية — القاهرة، مصر</span>
          <span className="chip">2010 — 2013</span>
          <span className="chip">41 مشروعًا</span>
          <span className="acv-head-total">
            <b>RC · PT · STEEL</b>
            <small>الأنظمة الإنشائية</small>
          </span>
        </div>
      </header>

      <div className="acv-content">
        <StatsRow
          items={[
            { value: String(portfolioStats.projects), label: "مشروعات منفّذة" },
            { value: SAR.format(portfolioStats.area), suffix: "م²", label: "المساحة المبنية" },
            {
              value: String(portfolioStats.countries),
              label: "دول",
              hint: "السعودية · مصر · الإمارات · زامبيا",
            },
            { value: String(portfolioStats.systems), label: "أنظمة إنشائية" },
          ]}
        />
        <HBars title="أكبر المشروعات بالمساحة المبنية" items={areaHighlightsAr} unit="م²" />
        <div className="acv-projects">
          {projectsAr.map((p) => (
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
          <div className="acv-also-title">أعمال أخرى منفّذة</div>
          <div className="acv-also-list">
            {alsoDeliveredAr.map((a) => (
              <span key={a}>{a}</span>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------------ */

export default function AshrafCvAr() {
  const [accent, setAccent] = useState<string>("blueprint");
  const [font, chooseFont] = useCvFont("ashraf-cv-font-ar", "cairo");

  return (
    <div className="acv-root acv-ar" data-accent={accent} data-font={font} dir="rtl" lang="ar">
      <SheetStage className="acv-stage">
        <PageOne />
        <PageTwo />
        <PageThree />
      </SheetStage>

      <CvToolbar
        accents={ACCENTS}
        accent={accent}
        onAccent={setAccent}
        views={VIEWS}
        current="ashraf-ar"
        fonts={FONTS_AR}
        font={font}
        onFont={chooseFont}
      />
    </div>
  );
}
