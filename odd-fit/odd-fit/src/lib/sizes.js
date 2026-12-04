// Size charts (body measurements in cm). Shared by the product page drawer and /size-guide.
export const CHARTS = {
  tops: {
    label: 'Tops & outerwear',
    hint: 'T-shirts, shirts, polos, hoodies and jackets',
    cols: ['Size', 'Chest', 'Waist', 'Shoulder', 'Length'],
    rows: [['S', 92, 78, 43, 70], ['M', 98, 84, 45, 72], ['L', 104, 90, 47, 74], ['XL', 110, 96, 49, 76], ['XXL', 116, 102, 51, 78]],
  },
  bottoms: {
    label: 'Trousers & jeans',
    hint: 'Jeans, chinos, cargos and joggers',
    cols: ['Size', 'Waist', 'Hip', 'Inseam', 'EU'],
    rows: [['S', 76, 94, 78, '44'], ['M', 82, 100, 80, '46'], ['L', 88, 106, 81, '48'], ['XL', 94, 112, 82, '50'], ['XXL', 100, 118, 83, '52']],
    raw: [4],
  },
  dresses: {
    label: 'Dresses & abayas',
    hint: 'Dresses, abayas and long cuts',
    cols: ['Size', 'Bust', 'Waist', 'Hip', 'Length'],
    rows: [['S', 86, 70, 94, 138], ['M', 92, 76, 100, 140], ['L', 98, 82, 106, 142], ['XL', 104, 88, 112, 144], ['XXL', 110, 94, 118, 146]],
  },
  shoes: {
    label: 'Shoes',
    hint: 'Measure your foot from heel to longest toe',
    cols: ['EU', 'Foot length', 'UK', 'US'],
    rows: [['40', 25.4, '6.5', '7'], ['41', 26.0, '7', '8'], ['42', 26.7, '8', '9'], ['43', 27.3, '9', '10'], ['44', 28.0, '9.5', '10.5']],
    raw: [2, 3],
  },
  kids: {
    label: 'Kids',
    hint: 'Choose by height first',
    cols: ['Size', 'Height', 'Chest', 'Waist'],
    rows: [['4Y', 104, 56, 52], ['6Y', 116, 60, 55], ['8Y', 128, 65, 58], ['10Y', 140, 70, 62]],
  },
};

export const chartFor = p => {
  if (!p) return 'tops';
  if (p.cat === 'kids') return 'kids';
  if (p.cat === 'accessories') return null;
  if (p.type === 'shoes') return 'shoes';
  if (p.type === 'pants' || p.type === 'jeans') return 'bottoms';
  if (p.type === 'dress' || p.type === 'abaya') return 'dresses';
  return 'tops';
};

export const fmt = (v, unit) => (typeof v !== 'number' ? v : unit === 'in' ? (v / 2.54).toFixed(1) : String(v));

const ADULT = ['S', 'M', 'L', 'XL', 'XXL'];

/** Rough size estimate from height (cm) and weight (kg), adjusted for preferred fit. */
export function recommend(chart, {height, weight, foot, fit = 'regular'}) {
  if (chart === 'shoes') {
    const f = +foot;
    if (!f) return null;
    const row = CHARTS.shoes.rows.find(r => f <= r[1]) || CHARTS.shoes.rows.at(-1);
    return {size: row[0], note: f > CHARTS.shoes.rows.at(-1)[1] ? 'Our largest size' : null};
  }
  const h = +height, w = +weight;
  if (chart === 'kids') {
    if (!h) return null;
    const row = CHARTS.kids.rows.find(r => h <= r[1] + 4) || CHARTS.kids.rows.at(-1);
    return {size: row[0]};
  }
  if (!h || !w) return null;
  const bmi = w / ((h / 100) ** 2);
  let i = bmi < 20 ? 0 : bmi < 23 ? 1 : bmi < 26 ? 2 : bmi < 29.5 ? 3 : 4;
  if (h > 186 && i < 4) i += 1;
  if (h < 160 && i > 0) i -= 1;
  if (fit === 'relaxed') i = Math.min(4, i + 1);
  if (fit === 'fitted') i = Math.max(0, i - 1);
  return {size: ADULT[i]};
}
