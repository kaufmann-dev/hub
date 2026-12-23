/*
 * Shared script from the design-system skill. Do not edit it in an app: the skill replaces this file.
 */

const SIZE = 20; // the logo is read at this size
const STOPS = 12; // directions around the logo

/** @param {number} value */
const linear = (value) =>
  value <= 10.31475 ? value / 3294.6 : ((value / 255 + 0.055) / 1.055) ** 2.4;

/**
 * The two color axes of OKLab for an sRGB color.
 * @param {number} red
 * @param {number} green
 * @param {number} blue
 */
function colorAxes(red, green, blue) {
  const [r, g, b] = [linear(red), linear(green), linear(blue)];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * The background image for the end of a card that holds this logo: the hues of the logo, spreading out
 * from it, all in the lightness and strength that theme.css sets. Null if the end stays gray, because
 * the logo is black, white, or gray, or cannot be read, as from another origin.
 * @param {HTMLImageElement} logo a loaded image
 * @returns {string | null}
 */
export function logoColors(logo) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return null;

  let data;
  try {
    context.drawImage(logo, 0, 0, SIZE, SIZE);
    ({ data } = context.getImageData(0, 0, SIZE, SIZE));
  } catch {
    return null;
  }

  /** @type {{ x: number, y: number, a: number, b: number }[]} */
  const pixels = [];
  for (let index = 0; index < SIZE * SIZE; index += 1) {
    const [red, green, blue, alpha] = data.subarray(index * 4, index * 4 + 4);
    const [a, b] = colorAxes(red, green, blue);
    const chroma = Math.hypot(a, b);
    if (alpha < 77 || chroma < 0.045) continue;
    const weight = (alpha / 255) * Math.min(chroma, 0.15);
    pixels.push({
      x: (index % SIZE) + 0.5 - SIZE / 2,
      y: Math.floor(index / SIZE) + 0.5 - SIZE / 2,
      a: (a / chroma) * weight,
      b: (b / chroma) * weight,
    });
  }
  if (pixels.length < SIZE * SIZE * 0.02) return null;

  const colors = Array.from({ length: STOPS }, (_, stop) => {
    const angle = (stop / STOPS) * 2 * Math.PI;
    const x = Math.sin(angle) * SIZE * 0.4;
    const y = -Math.cos(angle) * SIZE * 0.4;
    let [a, b] = [0, 0];
    for (const pixel of pixels) {
      const nearness = Math.exp(-((pixel.x - x) ** 2 + (pixel.y - y) ** 2) / 24);
      a += pixel.a * nearness;
      b += pixel.b * nearness;
    }
    const hue = Math.round((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
    return `oklch(var(--logo-lightness) var(--logo-chroma) ${hue})`;
  });
  return `conic-gradient(in oklab, ${[...colors, colors[0]].join(", ")})`;
}
