import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe2, MapPin } from 'lucide-react';
import SpinningGlobe from '@/components/geo/SpinningGlobe';

const located = row => Number.isFinite(row.lat) && Math.abs(row.lat) <= 90 && Number.isFinite(row.lng) && Math.abs(row.lng) <= 180;
export default function CommandRadar({ result }) {
  const [layer, setLayer] = useState(true), [mode, setMode] = useState('Globe'), [id, setId] = useState(null);
  const rows = (result.data?.rows || []).filter(located);
  const selected = layer ? rows.find(row => row.id === id) : null;
  const circles = layer ? rows.map(row => ({ id:row.id, name:row.label, latitude:row.lat, longitude:row.lng })) : [];
  return <section id="cc-radar" className="cc-panel cc-radar" aria-label="Global Mission Radar">
    <header className="cc-panel-head"><h2><Globe2 size={17} /> Global Mission Radar</h2><small>{result.isPending ? 'Loading…' : `${rows.length} located in this view`}</small></header>
    <div className="cc-radar-field">
      {mode === 'Globe' ? <SpinningGlobe size={420} circles={circles} autoRotate={false} onCircleClick={item => setId(item.id)} /> : <svg className="cc-flat" viewBox="0 0 360 180" aria-hidden="true">
        <path d="M33 33 62 22 100 27 119 50 97 64 91 82 73 78 61 60ZM94 83 119 91 139 107 124 143 111 157 104 129ZM134 15 159 13 151 35 137 39ZM164 51 181 38 212 37 227 22 294 26 335 43 319 66 290 71 279 103 260 98 247 74 221 67 194 71ZM169 77 195 70 219 85 206 115 192 130 176 110 163 92ZM274 120 300 111 323 127 311 141 282 138Z" />
        {circles.map(circle => <circle key={circle.id} cx={circle.longitude+180} cy={90-circle.latitude} r={id === circle.id ? 5 : 3} onClick={() => setId(circle.id)} />)}
      </svg>}
      {(!circles.length || result.isPending) && <p className="cc-radar-message">{result.isPending ? 'Loading circle locations…' : !result.data?.rows ? 'Circle locations unavailable' : !layer ? 'Circles layer is off' : 'No located circles in this view'}</p>}
    </div>
    <div className="cc-actions cc-pad"><button className="cc-control" aria-pressed={layer} onClick={() => setLayer(!layer)}>Circles</button>{['Globe','Map'].map(view => <button key={view} className="cc-control" aria-pressed={mode === view} onClick={() => setMode(view)}>{view}</button>)}</div>
    {layer && !!rows.length && <div className="cc-actions cc-pad">{rows.map(row => <button className="cc-control" key={row.id} aria-pressed={id === row.id} onClick={() => setId(row.id)}><MapPin size={13} />{row.label}</button>)}</div>}
    {selected && <div className="cc-pad"><strong>{selected.label}</strong><p>{selected.lat.toFixed(2)}°, {selected.lng.toFixed(2)}°</p><Link className="cc-record" to={selected.link}>Open circle</Link></div>}
  </section>;
}