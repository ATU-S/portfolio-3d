/* Camera waypoints. pos = camera position, look = target, tip = anchor for the floating label.
   wide = establishing shot (pulled back further on portrait screens).
   shift = how much the scene slides right to clear the text panel (1 = full). */
export const STOPS = {
  hero: { pos: [0.2, 3.6, 9.0], look: [0.1, 1.3, 0], wide: true, shift: 0.25, my: -0.13 },
  about: { pos: [-2.45, 1.25, 2.83], look: [-3.0, 0.7, -0.8], tip: [-3.0, 1.5, -0.8] },
  pico: { pos: [-1.21, 1.2, 3.85], look: [-1.55, 0.55, 0.15], tip: [-1.55, 1.3, 0.2] },
  plantit: { pos: [0.95, 1.45, 3.9], look: [0.25, 0.7, 0.2], tip: [0.0, 1.55, 0.2] },
  laptop: { pos: [2.2, 1.3, 3.9], look: [1.85, 0.65, -0.1], tip: [1.85, 1.3, -0.2] },
  board: { pos: [3.3, 1.7, 2.7], look: [3.45, 1.6, -1.3], tip: [3.45, 2.4, -1.3] },
  books: { pos: [2.44, 1.2, 3.26], look: [3.0, 0.55, -0.1], tip: [3.0, 1.05, -0.1] },
  contact: { pos: [0.1, 2.4, 7.6], look: [0.3, 0.6, 0], wide: true, shift: 0.6, tip: [1.2, 2.1, -0.6] },
};
