export const egp = n => 'EGP ' + Number(n || 0).toLocaleString('en-US');

/** Swatch colours used by the catalogue (must match the test artwork fills). */
export const SW = {
  Black: '#1a1a1a', Cream: '#F3F0E8', Stone: '#8d8a7d', Grey: '#6b6b70',
  Navy: '#1d2a44', Olive: '#5b5f3a', Blue: '#3b5b8c', Brown: '#6b4a32',
};

/** Swatch for any colour name: our palette first, then CSS colour names (e.g. "Red"), else neutral grey. */
const EXTRA = {Clay: '#b5654a', Ocean: '#2c6e8f', Sand: '#d8c7a5', Beige: '#d9c8a9', Khaki: '#a59a6e', Charcoal: '#36373b', Burgundy: '#6d1f2c', Mint: '#9fd3bd'};
export const swatch = c => SW[c] || EXTRA[c] || (typeof CSS !== 'undefined' && CSS.supports?.('color', c) ? c : '#888');

export const CATEGORIES = [
  {id: 'women', name: 'Women', blurb: 'Abayas, dresses, denim and knitwear'},
  {id: 'men', name: 'Men', blurb: 'Tees, shirts, denim and outerwear'},
  {id: 'kids', name: 'Kids', blurb: 'Everyday and school essentials'},
  {id: 'shoes', name: 'Shoes', blurb: 'Sneakers, sandals and loafers'},
  {id: 'accessories', name: 'Accessories', blurb: 'Bags, belts and caps'},
];

export const TYPE_LABEL = {
  tee: 'T-shirts', hoodie: 'Hoodies & sweatshirts', shirt: 'Shirts', polo: 'Polos', jeans: 'Jeans',
  pants: 'Trousers', jacket: 'Jackets', shoes: 'Shoes', dress: 'Dresses', abaya: 'Abayas',
  cap: 'Caps', bag: 'Bags', belt: 'Belts',
};

export const SHIPPING_FEE = 40;
export const isEmail = s => /^\S+@\S+\.\S+$/.test(s);
export const isPhone = s => /^01\d{9}$/.test(s);
export const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
