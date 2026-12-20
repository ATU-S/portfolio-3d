import { lazy, Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { preloadData, useSiteData } from '../data';
import { bootSet, jumpTo, store } from '../store';
import { fetchAssets } from '../assets';
import Overlay from '../components/Overlay';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

const GL = hasWebGL();

// Start fetching the 3D code right away, in parallel with the data, instead of after it.
const sceneImport = GL
  ? import('../scene/Scene').then((m) => {
      bootSet('chunk');
      return m;
    })
  : null;
const Scene = GL ? lazy(() => sceneImport) : null;

// models and the environment map download in parallel with the 3D code
if (GL) {
  fetchAssets();
} else {
  bootSet('chunk');
  bootSet('assets');
  bootSet('scene');
}

// the site data downloads now, in parallel with the 3D code, not after the first render
preloadData();

const fontsLoaded = document.fonts?.load
  ? Promise.all([
      document.fonts.load('800 20px "Bricolage Grotesque Variable"'),
      document.fonts.load('500 20px "Hanken Grotesk Variable"'),
    ])
  : Promise.resolve();
// a slow font file should not block the portfolio: swap in the font when it arrives
Promise.race([fontsLoaded, new Promise((resolve) => setTimeout(resolve, 2500))])
  .catch(() => {})
  .then(() => bootSet('fonts'));

export default function Home() {
  const { data, error } = useSiteData();
  const location = useLocation();

  useEffect(() => {
    document.title = 'Ananthu S, software and embedded systems';
    document.body.classList.add('home');
    document.body.classList.add('entered');
    if (!GL) document.documentElement.classList.add('no-webgl');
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

  // Loading the data does not block the rest of the app from rendering.
  useEffect(() => {
    if (data) bootSet('data');
  }, [data]);

  const scene = useMemo(() => (GL && data ? <Scene data={data} /> : null), [data]);

  if (error) {
    return <p className="state">The portfolio data could not load. Refresh the page to try again.</p>;
  }

  return (
    <>
      {data && (
        <>
          {scene && <Suspense fallback={null}>{scene}</Suspense>}
          <Overlay data={data} />
          <div className="spacer" style={{ '--n': data.sections.length }} />
        </>
      )}
    </>
  );
}
