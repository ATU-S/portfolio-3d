import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { resumeUrl, useSiteData } from '../data';

export default function Credits() {
  const { data, error } = useSiteData();

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'Credits, Ananthu S';
  }, []);

  if (error) {
    return <p className="state">The credits could not load. Refresh the page to try again.</p>;
  }
  if (!data) {
    return (
      <p className="state" role="status">
        Loading
      </p>
    );
  }

  const contact = data.sections.find((s) => s.kind === 'contact');

  return (
    <main className="proj" style={{ '--c': 'var(--butter)' }}>
      <nav className="proj-nav" aria-label="Page">
        <Link className="btn" to="/" state={{ section: contact?.id }}>
          Back to the desk
        </Link>
        <a className="btn" href={resumeUrl(data.profile)} download>
          Download CV
        </a>
      </nav>

      <header className="proj-head">
        <h1>Credits</h1>
        <p className="lede">{data.credits.intro}</p>
      </header>

      <ul className="credits-list">
        {data.credits.items.map((c) => (
          <li key={c.name}>
            <h2>{c.name}</h2>
            <div>
              <p>{c.by}</p>
              <p className="meta links">
                <a href={c.licenseUrl} target="_blank" rel="noreferrer">
                  Licence: {c.license}
                </a>
                <a href={c.source} target="_blank" rel="noreferrer">
                  View the original
                </a>
              </p>
              {c.note && <p className="meta">{c.note}</p>}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
