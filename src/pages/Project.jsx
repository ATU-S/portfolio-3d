import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { resumeUrl, useSiteData } from '../data';

export default function Project() {
  const { slug } = useParams();
  const { data, error } = useSiteData();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  const idx = data ? data.projects.findIndex((p) => p.slug === slug) : -1;
  const p = idx >= 0 ? data.projects[idx] : null;

  useEffect(() => {
    document.title = p ? `${p.name}, Ananthu S` : 'Ananthu S';
  }, [p]);

  if (error) {
    return <p className="state">The portfolio data could not load. Refresh the page to try again.</p>;
  }
  if (!data) {
    return (
      <p className="state" role="status">
        Loading
      </p>
    );
  }
  if (!p) {
    return (
      <main className="proj">
        <h1 className="proj-missing">That project is not on the desk.</h1>
        <Link className="btn solid" to="/">
          Back to the desk
        </Link>
      </main>
    );
  }

  const backId = (data.sections.find((s) => s.ref === p.slug) ?? data.sections.find((s) => s.kind === 'projects')).id;
  const prev = data.projects[(idx - 1 + data.projects.length) % data.projects.length];
  const next = data.projects[(idx + 1) % data.projects.length];

  return (
    <main className="proj" style={{ '--c': `var(--${p.color})` }}>
      <nav className="proj-nav" aria-label="Page">
        <Link className="btn" to="/" state={{ section: backId }}>
          Back to the desk
        </Link>
        <a className="btn" href={resumeUrl(data.profile)} download>
          Download CV
        </a>
      </nav>

      <header className="proj-head">
        <span className="chip">{p.status}</span>
        <h1>{p.name}</h1>
        <p className="lede">{p.summary}</p>
        <dl className="facts">
          <div>
            <dt>Year</dt>
            <dd>{p.year}</dd>
          </div>
          <div>
            <dt>Stack</dt>
            <dd>{p.domain}</dd>
          </div>
        </dl>
        {p.sourceUrl && (
          <a className="btn solid" href={p.sourceUrl} target="_blank" rel="noreferrer">
            View source code
          </a>
        )}
      </header>

      <div className="proj-grid">
        <article>
          <h2>Overview</h2>
          <p>{p.overview}</p>
          {p.problem && (
            <>
              <h2>The problem</h2>
              <p>{p.problem}</p>
            </>
          )}
          {p.challenges?.length > 0 && (
            <>
              <h2>What was hard</h2>
              <ul className="plain">
                {p.challenges.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </>
          )}
        </article>

        <aside>
          <h2>At a glance</h2>
          <ul className="plain">
            {p.glance.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
          {p.architecture?.length > 0 && (
            <>
              <h2>How it fits together</h2>
              <ol className="flow">
                {p.architecture.map((a) => (
                  <li key={a}>{a}</li>
                ))}
              </ol>
            </>
          )}
          {p.toolkit?.length > 0 && (
            <>
              <h2>Built with</h2>
              <ul className="plain">
                {p.toolkit.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </aside>
      </div>

      <footer className="pn">
        <Link to={`/projects/${prev.slug}`}>
          <small>Previous</small>
          {prev.name}
        </Link>
        <Link to={`/projects/${next.slug}`} className="right">
          <small>Next</small>
          {next.name}
        </Link>
      </footer>
    </main>
  );
}
