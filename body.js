// Front and back body map. Every shape is the right half and gets mirrored.
const NS = 'http://www.w3.org/2000/svg';
const HALF = 'M100 50 L110 50 Q111 66 118 70 L136 76 Q150 82 152 102 L156 138 Q164 160 167 192 L172 212 Q170 226 162 222 L155 198 Q144 170 140 142 L135 118 Q136 150 130 172 Q132 192 137 206 Q141 246 134 284 Q130 300 133 326 Q132 356 124 386 L132 402 Q130 408 108 406 L110 384 Q104 340 107 304 Q105 260 101 224 L100 224 Z';
const FRONT = {
  traps: 'M111 62 Q113 69 128 74 L106 77 Q104 70 106 62 Z',
  shoulders: 'M131 78 Q148 80 150 104 L149 114 Q139 108 134 96 Q132 86 126 81 Z',
  chest: 'M102 82 L124 82 Q131 90 133 104 Q128 118 114 119 Q104 118 102 113 Z',
  biceps: 'M137 108 Q148 114 151 126 L152 142 Q146 148 142 140 Q136 124 137 108 Z',
  forearms: 'M143 147 Q149 151 154 146 Q162 166 164 192 L157 194 Q146 170 143 147 Z',
  abs: 'M102 122 Q116 124 122 120 Q129 140 125 166 Q122 190 102 204 Z',
  adductors: 'M103 216 Q110 220 114 234 Q114 256 107 268 Q104 240 103 216 Z',
  quads: 'M112 214 Q124 206 133 204 Q139 246 131 284 Q122 296 112 288 Q108 278 117 252 Q120 232 112 214 Z',
  calves: 'M111 308 Q120 302 128 306 Q132 334 122 370 L114 370 Q107 338 111 308 Z',
};
const BACK = {
  traps: 'M101 58 L108 60 Q112 70 128 76 L112 90 Q106 112 101 124 Z',
  shoulders: 'M131 78 Q148 80 150 104 L149 113 Q140 108 134 100 Q128 92 118 90 Z',
  midback: 'M115 93 Q126 95 132 104 Q130 114 120 116 L105 118 Q110 106 115 93 Z',
  lats: 'M133 108 Q136 140 124 164 Q112 150 103 126 L121 119 Q130 116 133 108 Z',
  triceps: 'M137 107 Q148 114 151 126 L152 142 Q146 148 142 140 Q136 124 137 107 Z',
  forearms: 'M143 147 Q149 151 154 146 Q162 166 164 192 L157 194 Q146 170 143 147 Z',
  lowback: 'M102 131 Q110 150 122 167 L124 178 Q112 178 102 188 Z',
  glutes: 'M102 191 Q112 181 126 182 Q136 194 136 210 Q130 226 112 226 Q103 222 102 214 Z',
  hams: 'M113 230 Q128 230 136 220 Q138 254 130 288 Q120 292 111 288 Q108 258 113 230 Z',
  adductors: 'M103 226 L110 230 Q106 250 107 268 Q103 246 103 226 Z',
  calves: 'M110 304 Q120 296 130 304 Q136 328 124 362 L115 362 Q104 332 110 304 Z',
};
const make = (tag, at) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); return n; };

function figure(shapes, title, selected, onPick) {
  const svg = make('svg', { viewBox: '24 0 152 414', class: 'figure', role: 'group', 'aria-label': title });
  const flip = 'translate(200 0) scale(-1 1)';
  svg.append(make('ellipse', { cx: 100, cy: 30, rx: 15, ry: 20, class: 'skin' }), make('path', { d: HALF, class: 'skin' }), make('path', { d: HALF, class: 'skin', transform: flip }));
  for (const [m, d] of Object.entries(shapes)) {
    // The muscle menu next to the map does the same for keyboards and screen readers.
    const g = make('g', { class: 'muscle' + (m === selected ? ' on' : ''), 'data-m': m });
    g.append(make('path', { d }), make('path', { d, transform: flip }));
    g.addEventListener('click', () => onPick(m));
    svg.append(g);
  }
  return svg;
}
export const bodyMap = (selected, onPick) => [figure(FRONT, 'Front of the body', selected, onPick), figure(BACK, 'Back of the body', selected, onPick)];
