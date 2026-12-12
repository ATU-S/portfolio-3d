import { lazy, Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useSiteData } from '../data';
import { jumpTo, store } from '../store';
import Overlay from '../components/Overlay';

const Scene = lazy(() => import('../scene/Scene'));

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

export default function Home() {
  const { data, error } = useSiteData();
  const location = useLocation();
  const gl = useMemo(hasWebGL, []);

  useEffect(() => {
    document.title = 'Ananthu S, software and embedded systems';
    document.body.classList.add('home');
    return () => document.body.classList.remove('home');
  }, []);

  useLayoutEffect(() => {
    if (!data) return;
    const idx = data.sections.findIndex((s) => s.id === location.state?.section);
    const n = data.sections.length;
    if (idx > 0) {
      jumpTo(idx, n, false);
      store.p = idx / (n - 1);
      store.f = idx;
    } else {
      window.scrollTo(0, 0);
      store.p = 0;
      store.f = 0;
    }
  }, [data, location.state]);

  if (error) {
    return <p className="state">The portfolio data could not load. Refresh the page to try again.</p>;
  }
  if (!data) {
    return (
      <p className="state" role="status">
        Setting up the desk
      </p>
    );
  }

  return (
    <>
      {gl && (
        <Suspense fallback={null}>
          <Scene data={data} />
        </Suspense>
      )}
      <Overlay data={data} />
      <div className="spacer" style={{ '--n': data.sections.length }} />
    </>
  );
}
