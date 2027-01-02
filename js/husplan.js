// The two rulers of Husmorgården, and the cars that stand there. Used by husmor.js and atriumute.js
export const HA0 = [-2182.3, -20161.4, 333], HB0 = [-2167.1, -20178.6, 71.5];
const P = ([x, z, hd]) => { const r = hd * Math.PI / 180, a = [Math.sin(r), -Math.cos(r)], b = [a[1], -a[0]]; return (s, t) => [x + a[0] * s + b[0] * t, z + a[1] * s + b[1] * t]; };
export const hA = P(HA0), hB = P(HB0);
const C = [[6.7, -3.2, 0, 1], [12.4, -3.3, 2, 1], [15.3, -3.1, 4, 0], [20.9, -3.3, 1, 1], [26.5, -3.2, 5, 0], [16.8, 9.3, 3, 0], [22, 9.2, 0, 1], [31.1, 9.3, 6, 0], [33.7, 9.1, 2, 0], [43.3, 9.2, 1, 1], [45.9, 9.3, 4, 0], [52.8, 9.2, 7, 0]];
export const HUSBIL = C.map(([s, t, k, v]) => { const p = hB(s, t), q = hB(s, t + (v ? 1 : -1)); return [...p, Math.atan2(q[0] - p[0], -(q[1] - p[1])), k]; });
// The same for the grocery in Bruvegen (slos.js) and the one by the road out of town (gjoker.js)
export const SL0 = [-2597.0, -19785.0, 92], GJ0 = [-1917.1, -21372.7, 14], slP = P(SL0), gjP = P(GJ0);
const bil = (f, C) => C.map(([s, t, k, v, r = 1]) => { const p = f(s, t), q = r ? f(s, t + (v ? 1 : -1)) : f(s + (v ? 1 : -1), t); return [...p, Math.atan2(q[0] - p[0], -(q[1] - p[1])), k]; });
export const SLBIL = bil(slP, [[6, 13.6, 1, 0], [11.4, 13.4, 4, 1], [38.9, 11.0, 2, 1], [44.5, 11.1, 0, 0], [51.9, 10.9, 6, 1], [57.5, 11.0, 3, 1]]);
export const GJBIL = bil(gjP, [[-24.9, -17.0, 3, 0], [-19.8, -17.6, 6, 1], [-17.2, -17.9, 1, 0], [-27.1, -2.3, 5, 1, 0], [-27.1, 2.8, 0, 0, 0], [-27.1, 5.3, 2, 1, 0]]);
