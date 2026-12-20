import { useEffect, useRef, useState } from 'react';
import { boot, bootTotal, store } from '../store';

// The only fixed delays. The bar itself waits for nothing but the real loading, so a fast load stays fast.
const HOLD_MS = 360; // the lamp is on and the room is still dark: a beat before the curtain lifts
const FADE_MS = 650; // handed to the CSS as --ld-fade, so the fade and this timer cannot drift apart
const CLICK_MS = 480; // the lamp's flicker, handed to the CSS as --ld-click
const CATCH_UP = 14; // how fast the bar closes the gap to the real progress, per second

/* Loading screen: a dark room with a desk lamp. Progress is real: fonts, data, the 3D code, the models
   and the first frames. At 100% the lamp clicks on, then the screen fades over the actual desk, where
   the same lamp clicks on and the daylight comes up. */
export default function Loader({ onDone }) {
  const bar = useRef(null);
  const num = useRef(null);
  const [state, setState] = useState('loading'); // loading | ready | out

  useEffect(() => {
    let raf = 0;
    let shown = 0;
    let last = performance.now();
    let leaving = false;
    let timer = 0;
    document.documentElement.classList.add('is-loading');

    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const real = bootTotal();
      const ready = real >= 0.999;
      // never run ahead of the real work: the last few percent wait for the first frames
      const target = ready ? 1 : Math.min(real, 0.96);
      shown += (target - shown) * (store.reduce ? 1 : 1 - Math.exp(-CATCH_UP * dt));
      const pct = Math.min(100, Math.round(shown * 100));
      if (bar.current) bar.current.style.transform = `scaleX(${shown.toFixed(4)})`;
      if (num.current) num.current.textContent = String(pct).padStart(2, '0');

      if (ready && shown > 0.985 && !leaving) {
        leaving = true;
        if (num.current) num.current.textContent = '100';
        if (bar.current) bar.current.style.transform = 'scaleX(1)';
        setState('ready');
        timer = window.setTimeout(
          () => {
            // the curtain lifts as the camera starts to move and the real lamp clicks on
            store.entered = true;
            document.body.classList.add('entered');
            setState('out');
            timer = window.setTimeout(() => {
              boot.done = true;
              onDone();
            }, store.reduce ? 50 : FADE_MS);
          },
          store.reduce ? 0 : HOLD_MS
        );
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      document.documentElement.classList.remove('is-loading');
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [onDone]);

  return (
    <div
      className={`loader is-${state}`}
      style={{ '--ld-fade': `${FADE_MS}ms`, '--ld-click': `${CLICK_MS}ms` }}
      role="status"
      aria-live="polite"
    >
      <div className="ld-glow ld-lit" aria-hidden="true" />

      <svg className="ld-lamp" viewBox="0 0 160 190" aria-hidden="true">
        <defs>
          <linearGradient id="ldCone" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#ffc982" stopOpacity="0.5" />
            <stop offset="1" stopColor="#ffc982" stopOpacity="0" />
          </linearGradient>
          <filter id="ldBlur" x="-100%" y="-100%" width="300%" height="300%">
            <feGaussianBlur stdDeviation="7" />
          </filter>
        </defs>

        {/* light, only visible once the lamp is on */}
        <path className="ld-cone ld-lit" d="M45 68H87L134 176H-2Z" fill="url(#ldCone)" />
        <ellipse className="ld-pool ld-lit" cx="66" cy="176" rx="64" ry="6" />

        {/* the lamp, dark */}
        <path className="ld-desk" d="M2 177.5H158" />
        <ellipse className="ld-base" cx="64" cy="173" rx="34" ry="5.5" />
        <path className="ld-arm" d="M64 170L100 88L66 40" />
        <circle className="ld-joint" cx="100" cy="88" r="5" />
        <path className="ld-shade" d="M56 34H76L92 66H40Z" />
        <circle className="ld-bulb" cx="66" cy="68" r="6.5" />

        {/* the lamp, lit */}
        <path className="ld-shade-on ld-lit" d="M56 34H76L92 66H40Z" />
        <circle className="ld-halo ld-lit" cx="66" cy="68" r="15" filter="url(#ldBlur)" />
        <circle className="ld-bulb-on ld-lit" cx="66" cy="68" r="6.5" />
      </svg>

      <p className="ld-name">Ananthu S</p>

      <div className="ld-meter">
        <div className="ld-track" aria-hidden="true">
          <span ref={bar} className="ld-fill" />
        </div>
        <p className="ld-msg">
          <span>{state === 'loading' ? 'Setting up the desk' : 'Lights on'}</span>
          <span className="ld-pct" aria-hidden="true">
            <b ref={num}>00</b>%
          </span>
        </p>
      </div>
    </div>
  );
}
