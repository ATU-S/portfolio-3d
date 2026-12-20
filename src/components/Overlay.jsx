import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { jumpTo, store } from '../store';
import { resumeUrl } from '../data';

function CopyEmail({ email }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };
  return (
    <button type="button" className="btn solid" onClick={copy}>
      {done ? 'Copied' : 'Copy email'}
    </button>
  );
}

function Rows({ children }) {
  return <ul className="rows">{children}</ul>;
}

function Detail({ sec, data }) {
  const { profile, projects, timeline, education, certificates } = data;
  switch (sec.kind) {
    case 'about':
      return (
        <>
          <div data-part="0">
            <p className="lede">{sec.body}</p>
            <ul className="points">
              {sec.points.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ul>
          </div>
          {profile.skills?.length > 0 && (
            <div data-part="1">
              <h3 className="sub">Skills</h3>
              <dl className="skills">
                {profile.skills.map((g) => (
                  <div key={g.label}>
                    <dt>{g.label}</dt>
                    <dd>{g.items.join(', ')}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </>
      );
    case 'project': {
      const p = projects.find((x) => x.slug === sec.ref);
      if (!p) return null;
      return (
        <>
          <p className="meta">
            <span className="chip">{p.status}</span>
            <span>{p.domain}</span>
          </p>
          <div className="actions">
            <Link className="btn solid" to={`/projects/${p.slug}`}>
              See project details
            </Link>
            {p.sourceUrl && (
              <a className="btn" href={p.sourceUrl} target="_blank" rel="noreferrer">
                Source code
              </a>
            )}
          </div>
        </>
      );
    }
    case 'projects':
      return (
        <Rows>
          {projects
            .filter((p) => p.slug !== 'pico' && p.slug !== 'plantit')
            .map((p) => (
              <li key={p.slug}>
                <Link className="row-link" to={`/projects/${p.slug}`}>
                  <span className="rt">{p.name}</span>
                  <span className="rs">
                    {p.year}, {p.domain}
                  </span>
                </Link>
              </li>
            ))}
        </Rows>
      );
    case 'timeline':
      return (
        <Rows>
          {timeline.map((t) => (
            <li key={t.role + t.org}>
              <span className="rt">{t.role}</span>
              <span className="rs">
                {t.org}, {t.date}
              </span>
              {t.current && <p className="rx">{t.text}</p>}
            </li>
          ))}
        </Rows>
      );
    case 'education':
      return (
        <>
          <div data-part="0">
          <Rows>
            {education.map((e) => (
              <li key={e.degree}>
                <span className="rt">{e.degree}</span>
                <span className="rs">{[e.institution, e.years, e.grade].filter(Boolean).join(', ')}</span>
              </li>
            ))}
          </Rows>
          </div>
          <div data-part="1">
          <h3 className="sub">Certificates</h3>
          <Rows>
            {certificates.map((c) => (
              <li key={c.title}>
                {c.url ? (
                  <a className="row-link" href={c.url} target="_blank" rel="noreferrer">
                    <span className="rt">{c.title}</span>
                    <span className="rs">{c.org}</span>
                  </a>
                ) : (
                  <>
                    <span className="rt">{c.title}</span>
                    <span className="rs">{c.org}</span>
                  </>
                )}
              </li>
            ))}
          </Rows>
          </div>
        </>
      );
    case 'contact':
      return (
        <>
          <a className="mail" href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <div className="actions">
            <CopyEmail email={profile.email} />
            <a className="btn" href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a className="btn" href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            <a className="btn" href={resumeUrl(profile)} download>
              Download CV
            </a>
          </div>
          <p className="phone">
            <a href={`tel:${profile.phone}`}>{profile.phoneDisplay}</a>
          </p>
          <p className="credit-note">
            <Link to="/credits">Credits for the 3D models</Link>
          </p>
        </>
      );
    default:
      return null;
  }
}

function PanelBody({ sec, data }) {
  const { profile, certificates } = data;
  const [view, setView] = useState(0);
  const labels = sec.kind === 'about' ? ['Intro', 'Skills'] : ['Degrees', 'Certificates'];
  const twoViews =
    (sec.kind === 'about' && profile.skills?.length > 0) || (sec.kind === 'education' && certificates?.length > 0);
  return (
    <div className="body" data-view={twoViews ? view : undefined}>
      <h2>{sec.title}</h2>
      {sec.kind !== 'about' && <p className="lede">{sec.body}</p>}
      {twoViews && (
        <div className="switch" role="group" aria-label="Choose what to show">
          {labels.map((label, i) => (
            <button key={label} type="button" className="sw" aria-pressed={view === i} onClick={() => setView(i)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <Detail sec={sec} data={data} />
    </div>
  );
}

export default function Overlay({ data }) {
  const { profile, sections } = data;
  const n = sections.length;
  const [active, setActive] = useState(() => Math.round(store.p * (n - 1)));
  const tipRef = useRef(null);
  const rootRef = useRef(null);

  useEffect(() => {
    // when scrolling stops between two stops, the camera drifts on to the nearest one
    let idle = 0;
    const settle = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (store.reduce || max <= 0 || n < 2) return;
      const f = (window.scrollY / max) * (n - 1);
      if (Math.abs(f - Math.round(f)) < 0.02) return;
      window.scrollTo({ top: (Math.round(f) / (n - 1)) * max, behavior: 'smooth' });
    };
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      store.p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 380);
    };
    onScroll();
    store.f = store.p * (n - 1);
    store.active = Math.round(store.f);
    setActive(store.active);
    store.onActive = setActive;
    store.tipEl = tipRef.current;
    store.rootEl = rootRef.current;
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.clearTimeout(idle);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      store.onActive = null;
      store.tipEl = null;
      store.rootEl = null;
    };
  }, [n]);

  const sec = sections[Math.min(active, n - 1)];
  const atHero = sec.kind === 'hero';

  return (
    <div className="overlay" ref={rootRef}>
      <h1 className="sr-only">{profile.name}, portfolio</h1>

      <header className={`top ${atHero ? 'at-hero' : ''} ${sec.kind === 'contact' ? 'at-night' : ''}`}>
        <button type="button" className="mark" onClick={() => jumpTo(0, n)}>
          {profile.name}
        </button>
        <a className="btn" href={resumeUrl(profile)} download>
          Download CV
        </a>
      </header>

      {atHero ? (
        <>
          <div className="hero" key="hero">
            <p className="name" aria-hidden="true">
              {[...profile.name].map((ch, i) => (
                <span className="ch" style={{ '--i': i }} key={i}>
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))}
            </p>
            <p className="lede">{profile.tagline}</p>
            <p className="status">
              <span className="sq" aria-hidden="true" />
              {profile.availability}
            </p>
          </div>
          <p className="hint">Scroll to look around the desk</p>
        </>
      ) : (
        <section className="panel" data-c={sec.color} data-kind={sec.kind} key={sec.id} aria-label="Current section" aria-live="polite">
          <div className="tab">
            <span className="count">
              {active + 1} of {n}
            </span>
            <span>{sec.label}</span>
          </div>
          <PanelBody sec={sec} data={data} />
        </section>
      )}

      <div className="tip" ref={tipRef} data-c={sec.color} aria-hidden="true">
        <i className="dot" />
        {sec.tip}
      </div>

      <nav className={`ticks ${sec.kind === 'contact' ? 'at-night' : ''}`} aria-label="Jump to a section">
        <ul>
          {sections.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className="tick"
                aria-label={s.label}
                aria-current={i === active ? 'step' : undefined}
                onClick={() => jumpTo(i, n)}
              >
                <span className="tl">{s.label}</span>
                <span className="bar" />
              </button>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
