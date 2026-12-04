import {useEffect, useState} from 'react';
import {AnimatePresence, motion} from 'framer-motion';
import {Ruler, Sparkles} from 'lucide-react';
import {CHARTS, fmt, recommend} from '../lib/sizes.js';
import {EASE} from './motion.jsx';

const HOW = {
  tops: [['Chest', 'Around the fullest part of your chest, under the arms.'], ['Waist', 'Around your natural waistline.'], ['Shoulder', 'From one shoulder seam to the other across the back.']],
  bottoms: [['Waist', 'Where you normally wear your trousers.'], ['Hip', 'Around the fullest part of your hips.'], ['Inseam', 'From the crotch to the ankle on the inside leg.']],
  dresses: [['Bust', 'Around the fullest part of the bust.'], ['Waist', 'Around your natural waistline.'], ['Hip', 'Around the fullest part of your hips.']],
  shoes: [['Foot length', 'Stand on paper, mark heel and longest toe, measure the distance.']],
  kids: [['Height', 'Barefoot, back against a wall.'], ['Chest', 'Under the arms, around the chest.']],
};

function Figure({chart}) {
  // Simple measuring illustration; lines highlight what each chart measures.
  if (chart === 'shoes') {
    return (
      <svg viewBox="0 0 200 120" className="sg-fig" aria-hidden="true">
        <path d="M30 80 Q30 45 70 48 L100 62 Q135 56 165 70 Q182 76 178 90 L30 90Z" className="sg-body" />
        <path d="M30 104 L178 104" className="sg-line" /><path d="M30 98 L30 110 M178 98 L178 110" className="sg-line" />
        <text x="104" y="118" className="sg-txt">foot length</text>
      </svg>
    );
  }
  const bottoms = chart === 'bottoms';
  return (
    <svg viewBox="0 0 200 200" className="sg-fig" aria-hidden="true">
      <circle cx="100" cy="26" r="14" className="sg-body" />
      <path d="M70 48 Q100 40 130 48 L142 64 L136 118 L128 120 L124 178 L104 178 L100 130 L96 178 L76 178 L72 120 L64 118 L58 64Z" className="sg-body" />
      {!bottoms && <path d="M66 70 Q100 80 134 70" className="sg-line" />}
      <path d="M70 98 Q100 106 130 98" className="sg-line" />
      {(bottoms || chart === 'dresses') && <path d="M68 122 Q100 132 132 122" className="sg-line" />}
      {chart === 'tops' && <path d="M72 50 L128 50" className="sg-line dash" />}
      {bottoms && <path d="M104 132 L108 176" className="sg-line dash" />}
    </svg>
  );
}

/**
 * Size chart with unit switch, measuring tips and a fit finder.
 * `chart` picks the starting table; `onPick(size)` (optional) lets the finder select a size on the product.
 */
export default function SizeGuide({chart: initial = 'tops', sizes, onPick, lockChart = false}) {
  const [chart, setChart] = useState(initial);
  const [unit, setUnit] = useState('cm');
  const [f, setF] = useState({height: '', weight: '', foot: '', fit: 'regular'});
  const [hi, setHi] = useState(null);
  useEffect(() => setChart(initial), [initial]);
  const c = CHARTS[chart];
  const rec = recommend(chart, f);
  const available = !sizes || !rec || sizes.includes(rec.size);
  useEffect(() => { setHi(rec?.size || null); }, [rec?.size]);
  const up = k => e => setF({...f, [k]: e.target.value});

  return (
    <div className="sg">
      {!lockChart && (
        <div className="sg-tabs" role="tablist" aria-label="Size chart">
          {Object.entries(CHARTS).map(([k, v]) => (
            <button key={k} role="tab" aria-selected={chart === k} className={chart === k ? 'on' : ''} onClick={e => { setChart(k); e.currentTarget.scrollIntoView({inline: 'center', block: 'nearest', behavior: 'smooth'}); }}>
              <span>{v.label}</span>
            </button>
          ))}
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div key={chart} initial={{opacity: 0, y: 12}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: -8}} transition={{duration: 0.35, ease: EASE}} className="sg-body-wrap">
          <div className="sg-head">
            <div><h3 className="h3">{c.label}</h3><p className="muted small">{c.hint}. Body measurements.</p></div>
            <div className="unit" role="group" aria-label="Units">
              {['cm', 'in'].map(u => <button key={u} aria-pressed={unit === u} className={unit === u ? 'on' : ''} onClick={() => setUnit(u)}>{u}</button>)}
            </div>
          </div>

          <div className="sg-table-wrap">
            <table className="sg-table">
              <thead><tr>{c.cols.map((h, i) => <th key={h} scope="col">{h}{i > 0 && !(c.raw || []).includes(i) && <small> ({unit})</small>}</th>)}</tr></thead>
              <tbody>
                {c.rows.map(r => (
                  <tr key={r[0]} className={(hi === r[0] ? 'hi ' : '') + (sizes && !sizes.includes(r[0]) ? 'na' : '')} onMouseEnter={() => setHi(r[0])} onMouseLeave={() => setHi(rec?.size || null)}>
                    {r.map((v, i) => i === 0 ? <th key={i} scope="row">{v}</th> : <td key={i}>{(c.raw || []).includes(i) ? v : fmt(v, unit)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="sg-grid">
            <section className="sg-finder" aria-label="Find your size">
              <p className="sg-kicker"><Sparkles size={15} /> Fit finder</p>
              {chart === 'shoes' ? (
                <label className="field"><span className="field-label">Foot length (cm)</span><input className="input" inputMode="decimal" value={f.foot} onChange={up('foot')} placeholder="e.g. 26.5" /></label>
              ) : (
                <div className="sg-inputs">
                  <label className="field"><span className="field-label">Height (cm)</span><input className="input" inputMode="numeric" value={f.height} onChange={up('height')} placeholder="175" /></label>
                  {chart !== 'kids' && <label className="field"><span className="field-label">Weight (kg)</span><input className="input" inputMode="numeric" value={f.weight} onChange={up('weight')} placeholder="72" /></label>}
                </div>
              )}
              {!['shoes', 'kids'].includes(chart) && (
                <div className="fit-pref" role="radiogroup" aria-label="Preferred fit">
                  {[['fitted', 'Fitted'], ['regular', 'Regular'], ['relaxed', 'Relaxed']].map(([k, l]) => (
                    <button key={k} role="radio" aria-checked={f.fit === k} className={f.fit === k ? 'on' : ''} onClick={() => setF({...f, fit: k})}>{l}</button>
                  ))}
                </div>
              )}
              <AnimatePresence mode="wait">
                {rec ? (
                  <motion.div key={rec.size} className="sg-result" initial={{opacity: 0, scale: 0.92}} animate={{opacity: 1, scale: 1}} exit={{opacity: 0}} transition={{duration: 0.3, ease: EASE}}>
                    <span className="muted small">We recommend</span>
                    <b className="sg-size">{rec.size}</b>
                    {rec.note && <small className="muted">{rec.note}</small>}
                    {!available && <small className="field-err">Not available for this product</small>}
                    {onPick && available && <button className="btn btn-sm" onClick={() => onPick(rec.size)}>Select {rec.size}</button>}
                  </motion.div>
                ) : (
                  <motion.p key="empty" className="muted small" initial={{opacity: 0}} animate={{opacity: 1}} exit={{opacity: 0}}>
                    Enter your measurements for a size suggestion. It’s an estimate — check the chart too.
                  </motion.p>
                )}
              </AnimatePresence>
            </section>

            <section className="sg-how" aria-label="How to measure">
              <p className="sg-kicker"><Ruler size={15} /> How to measure</p>
              <Figure chart={chart} />
              <ol>{(HOW[chart] || []).map(([t, d]) => <li key={t}><b>{t}</b><span className="muted">{d}</span></li>)}</ol>
            </section>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
