// The plan of the lot in front of EKSTREM in Vennesla: where the painted lines run and where the cars stand. Measured from the air. s runs east along the front of the shop, t north.
const HD = 87.4 * Math.PI / 180, D = [Math.sin(HD), -Math.cos(HD)], E = [D[1], -D[0]];
export const EKS0 = [-2246.0, -20230.6], eksP = (s, t) => [EKS0[0] + D[0] * s + E[0] * t, EKS0[1] + D[1] * s + E[1] * t];
const U = [.924, .382], N = [1.87, -4.5], B = 2.53;
export const RAD = { a: [[5.0, -26.5], 19], b: [[4.3, -13.6], 12] }, merke = (o, i) => [o[0] + U[0] * B * i, o[1] + U[1] * B * i];
export const STREK = [...Object.values(RAD).flatMap(([o, n]) => Array.from({ length: n + 1 }, (_, i) => { const p = merke(o, i); return [p, [p[0] + N[0], p[1] + N[1]]]; })),
  [[4.3, -13.6], [33.2, -1.65]], [[0, -1.2], [0, -18.3]], [[0, -18.3], [1.2, -19.4]], [[1.2, -19.4], [2.6, -19.4]], [[7.6, -1.4], [7.6, -11.4]], [[7, -21.5], [37.5, -8.9]], [[34.5, -5.7], [42, -2.6]], [[54.2, -7.0], [55.7, -11.6]], [[57.0, -6.2], [58.7, -10.6]], [[59.9, -5.2], [61.5, -9.4]]];
// stall, colour, nose toward the shop or away from it
const BIL = [['a', 0, 4, 1], ['a', 2, 0, 0], ['a', 3, 6, 0], ['a', 5, 3, 1], ['a', 8, 1, 0], ['a', 9, 5, 0], ['a', 11, 2, 1], ['a', 14, 7, 0], ['a', 15, 0, 0], ['a', 17, 4, 1], ['b', 0, 2, 0], ['b', 1, 6, 1], ['b', 3, 0, 0], ['b', 5, 5, 0], ['b', 6, 1, 1], ['b', 9, 3, 0]];
export const EKSBIL = BIL.map(([r, i, k, v]) => { const p = merke(RAD[r][0], i + .5), c = eksP(p[0] + N[0] * .5, p[1] + N[1] * .5), q = eksP(p[0] + N[0], p[1] + N[1]), o = eksP(...p), w = v ? [q[0] - o[0], q[1] - o[1]] : [o[0] - q[0], o[1] - q[1]]; return [c[0], c[1], Math.atan2(w[0], -w[1]), k]; });
