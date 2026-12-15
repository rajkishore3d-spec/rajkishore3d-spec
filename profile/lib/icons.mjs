// Logos from simple-icons; simple line icons where simple-icons has no logo. All drawn on a 24x24 box.
import * as si from "simple-icons";

const LINE = {
  cube: "M12 2.5l8.5 4.75v9.5L12 21.5l-8.5-4.75v-9.5z M12 12l8.5-4.75 M12 12v9.5 M12 12L3.5 7.25",
  sculpt: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M8 9.5c1.2-1.8 3.4-2.4 5.2-1.4 M8.5 15c2 1.4 4.4 1.2 6.2-.4 M12 8v8",
  layers: "M12 3l9 5-9 5-9-5z M3 12l9 5 9-5 M3 16l9 5 9-5",
  drop: "M12 3c4 4.6 6 7.8 6 10.8a6 6 0 0 1-12 0c0-3 2-6.2 6-10.8z M9 14a3 3 0 0 0 3 3",
  linkedin: "M4 4h16v16H4z M8 10.5V17 M8 7.2v.1 M12 17v-6.5 M12 13.5a3 3 0 0 1 6 0V17",
  globe: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18",
  store: "M4 9l1.5-5h13L20 9 M4 9v11h16V9 M4 9c0 2 3.3 2 4 0 .7 2 3.3 2 4 0 .7 2 3.3 2 4 0 .7 2 4 2 4 0 M10 20v-6h4v6",
};

/** Returns SVG markup for an icon placed with its top-left at (x, y) and the given pixel size. */
export function icon({ slug, line }, x, y, size, color) {
  const s = size / 24;
  if (slug && si[slug]) return `<path d="${si[slug].path}" fill="${color}" transform="translate(${x} ${y}) scale(${s})"/>`;
  return `<path d="${LINE[line] || LINE.cube}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" transform="translate(${x} ${y}) scale(${s})"/>`;
}
