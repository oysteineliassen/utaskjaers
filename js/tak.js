// How high the roof rises over the walls: small houses are steep, wide ones shallow. The same rule near and far.
export const roofH = (d, H) => Math.min(d / 2 * (d <= 9 ? .8 : Math.max(.26, .8 - (d - 9) * .06)), Math.max(.35, H - 2.15));
export const floors = h => Math.max(1, Math.floor((h - .2) / 3.05));
