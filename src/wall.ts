// Geometry of the rendered wall (assets/wall.jpg) in stage pixels, 1600 x 900.
// The points come from the renderer (render/RT.java writes them next to the image).

export const STAGE_W = 1600;
export const STAGE_H = 900;

export const COLORS = {
  solar: "#ffd54f",
  import: "#f06a7a",
  export: "#81c995",
  battery: "#b9a6f2",
  load: "#6ec6ff",
  heat: "#ff9f5a",
  return: "#d98d6a",
  water: "#4c9bff",
  bad: "#ff6b5e",
} as const;
export type ColorName = keyof typeof COLORS;

/** Conduits from one cable gland to the other. */
export const LINES = {
  solar: "M411 247H499",
  battery: "M583 331V516",
  ac: "M666 247H919",
  grid: "M1051 247H1319",
  house: "M985 327V446",
  sockets: "M912 529H815",
  wallbox: "M984 611V650",
  cable: "M983.4 748L983.3 764 982.5 776 981 789 979.3 801 977 810 974.8 817 972.8 826 971 838 970.6 852 971.9 869 975.3 888 980 906",
  heat_pump: "M1056 529Q1076 529 1076 509V408Q1076 388 1096 388H1404Q1424 388 1424 408V574",
  heat_flow: "M1311 676H1233",
  heat_return: "M1233 702H1310",
  water: "M0 589H271A16.5 16.5 0 0 1 287.5 605.5V799",
} as const;
export type LineName = keyof typeof LINES;

/** Pipe clamps [x, y, vertical conduit]: the light runs behind them. */
export type Clamp = [number, number, boolean];
export const CLAMPS: Clamp[] = [
  [453, 247, false], [746, 247, false], [843, 247, false], [1125, 247, false], [1245, 247, false],
  [583, 425, true], [984, 388, true], [876, 529, false], [984, 631, true], [1076, 457, true],
  [1180, 388, false], [1310, 388, false], [1424, 490, true],
];

/** Valve, meter and filter [x, y, w, h]: the water runs through them unseen. */
export const FITTINGS: [number, number, number, number][] = [
  [15, 570, 5, 38], [30.5, 570, 55.5, 38], [91.5, 540, 116, 98], [212.5, 570, 7.5, 38], [223, 565, 33, 45], [258, 570, 9, 38], [276, 700.5, 26, 6],
];

/** Battery windows, top to bottom: upper edge of each. */
export const WINDOWS = [586, 659, 732];

/** Tap areas [x, y, w, h]. */
export const AREAS = {
  solar: [12, 60, 372, 310],
  inverter: [500, 90, 260, 250],
  battery: [330, 560, 332, 245],
  backup: [925, 90, 250, 235],
  grid: [1325, 64, 250, 325],
  house: [690, 400, 360, 205],
  wallbox: [945, 655, 160, 130],
  heat_pump: [1240, 408, 330, 400],
  water: [1112, 510, 116, 295],
  water_meter: [12, 430, 306, 385],
} as const;
export type AreaName = keyof typeof AREAS;
