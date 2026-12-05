import { normalizeCardName } from '@/components/destiny/destinyCardsData';

export default function PlayingCardFace({ card }) {
  const code = normalizeCardName(card);
  const joker = code === 'Joker';
  const rank = joker ? '★' : code.slice(0, -1);
  const suit = joker ? '★' : code.slice(-1);
  const ink = /[♥♦]/.test(suit) ? '#b91c35' : '#17243c';
  if (!joker && !/^(A|[2-9]|10|J|Q|K)[♥♦♣♠]$/.test(code)) return null;
  const corner = `<text x="12" y="16">${rank}</text>${joker ? '' : `<text x="12" y="28">${suit}</text>`}`;
  const face = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 88"><rect x="1" y="1" width="62" height="86" rx="7" fill="#fffdf7" stroke="#aeb6c4"/><g fill="${ink}" font-family="serif" text-anchor="middle" font-weight="700"><g font-size="12">${corner}<g transform="rotate(180 32 44)">${corner}</g></g><text x="32" y="55" font-size="${joker ? 27 : 34}">${suit}</text>${joker ? '<text x="32" y="68" font-size="8">JOKER</text>' : ''}</g></svg>`;
  return <img alt="" width={60} height={82} className="shrink-0" src={`data:image/svg+xml,${encodeURIComponent(face)}`} />;
}