import { useEffect, useState } from 'react';

const FILES = ['profile', 'sections', 'projects', 'timeline', 'education', 'certificates', 'credits'];
const base = import.meta.env.BASE_URL || './';

let cache = null;
let pending = null;

function load() {
  if (!pending) {
    pending = Promise.all(
      FILES.map((name) =>
        fetch(`${base}data/${name}.json`).then((res) => {
          if (!res.ok) throw new Error(`Could not load ${name}.json`);
          return res.json();
        })
      )
    ).then((all) => {
      cache = Object.fromEntries(FILES.map((name, i) => [name, all[i]]));
      return cache;
    });
  }
  return pending;
}

/* Starts the downloads right away, without waiting for a component to ask. A failure is still reported
   to whoever calls useSiteData; this call only warms the request. */
export function preloadData() {
  load().catch(() => {});
}

export function useSiteData() {
  const [data, setData] = useState(cache);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (data) return undefined;
    let live = true;
    load()
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e));
    return () => {
      live = false;
    };
  }, [data]);

  return { data, error };
}

export const resumeUrl = (profile) => `${base}${profile.resumePdf}`;
