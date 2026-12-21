const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lum = (hex) => {
  const [r, g, b] = rgb(hex).map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export function contrast(a, b) {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** Escurece a cor até o texto branco ficar legível sobre ela. */
export function readableBrand(hex, min = 7) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return '';
  let color = hex;
  while (contrast(color, '#ffffff') < min) color = '#' + rgb(color).map((v) => Math.floor(v * 0.94).toString(16).padStart(2, '0')).join('');
  return color;
}
