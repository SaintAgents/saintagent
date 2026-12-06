// Deterministic mystical profile calculations — no LLM needed
import { getPlanetaryRulingCard } from '@/components/destiny/destinyCardsData';

const TAROT_MAJOR = [
  '0 - The Fool','I - The Magician','II - The High Priestess','III - The Empress',
  'IV - The Emperor','V - The Hierophant','VI - The Lovers','VII - The Chariot',
  'VIII - Strength','IX - The Hermit','X - Wheel of Fortune','XI - Justice',
  'XII - The Hanged Man','XIII - Death','XIV - Temperance','XV - The Devil',
  'XVI - The Tower','XVII - The Star','XVIII - The Moon','XIX - The Sun',
  'XX - Judgement','XXI - The World'
];

// Reduce a number to single digit (1-9) or keep master numbers (11, 22, 33)
function reduceToSingle(num, keepMasters = false) {
  while (num > 9) {
    if (keepMasters && (num === 11 || num === 22 || num === 33)) return num;
    num = String(num).split('').reduce((a, d) => a + parseInt(d), 0);
  }
  return num;
}

/**
 * Calculate Tarot Birth Cards using the two-card method.
 * Sum all digits of birthday (MMDDYYYY), reduce to ≤ 21 for Card 1,
 * then reduce Card 1's digits for Card 2.
 *
 * Example: June 6, 1978 → 0+6+0+6+1+9+7+8 = 37 → 3+7 = 10 → Card1 = X Wheel of Fortune
 *          Card2 = 1+0 = 1 → I The Magician
 * Special: If Card1 is 22, treat as 0 (The Fool) but card2 = 4 (2+2).
 *
 * Returns { birth_card, birth_card_2 } — both are Tarot Major Arcana.
 */
export function calcBirthCards(dateStr) {
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return null;

  // Sum ALL individual digits of MMDDYYYY
  const dateDigits = String(month).padStart(2,'0') + String(day).padStart(2,'0') + String(year);
  let sum = 0;
  for (const d of dateDigits) sum += parseInt(d);

  // Reduce until ≤ 21
  let card1Num = sum;
  while (card1Num > 21) {
    card1Num = String(card1Num).split('').reduce((a, d) => a + parseInt(d), 0);
  }

  // Card 2: reduce card1Num digits further (if > 9)
  let card2Num = card1Num;
  if (card2Num > 9) {
    card2Num = String(card2Num).split('').reduce((a, d) => a + parseInt(d), 0);
  }

  // Special case: if card1 = 22, map to The Fool (0), card2 = 4
  const birth_card = TAROT_MAJOR[card1Num] || '';
  const birth_card_2 = (card2Num !== card1Num) ? (TAROT_MAJOR[card2Num] || '') : '';

  return { birth_card, birth_card_2 };
}

/**
 * Cards of Destiny birth card (also called the Sun Card), calculated
 * from the calendar birthday: 55 minus twice the month minus the day.
 * https://www.russellrowe.com/the_playing_card_system.htm
 */
export function calcPlayingCards(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const date = new Date(`${dateStr}T00:00:00Z`);
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateStr) return null;
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();
  const index = 55 - 2 * month - day;
  const ranks = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'];
  const suits = ['Hearts', 'Clubs', 'Diamonds', 'Spades'];
  return {
    sun_card: index === 0 ? 'Joker' : `${ranks[(index - 1) % 13]} of ${suits[Math.floor((index - 1) / 13)]}`,
    planetary_ruling_card: getPlanetaryRulingCard(month, day),
  };
}

/**
 * Zodiac sun sign from birthday
 */
export function calcSunSign(dateStr) {
  if (!dateStr) return '';
  const [, month, day] = dateStr.split('-').map(Number);
  if (!month || !day) return '';
  const ranges = [
    [1,20,'Capricorn'],[1,31,'Aquarius'],
    [2,19,'Aquarius'],[2,29,'Pisces'],
    [3,20,'Pisces'],[3,31,'Aries'],
    [4,20,'Aries'],[4,30,'Taurus'],
    [5,21,'Taurus'],[5,31,'Gemini'],
    [6,21,'Gemini'],[6,30,'Cancer'],
    [7,22,'Cancer'],[7,31,'Leo'],
    [8,22,'Leo'],[8,31,'Virgo'],
    [9,22,'Virgo'],[9,30,'Libra'],
    [10,22,'Libra'],[10,31,'Scorpio'],
    [11,21,'Scorpio'],[11,30,'Sagittarius'],
    [12,21,'Sagittarius'],[12,31,'Capricorn']
  ];
  for (let i = 0; i < ranges.length; i += 2) {
    const [m1, d1, ] = ranges[i];
    const [m2, d2, sign] = ranges[i + 1];
    if (month === m1 && day <= d1) return ranges[i][2];
    if (month === m2 && day <= d2) return sign;
  }
  return '';
}

/**
 * Numerology Life Path from birthday (reduce each part separately then sum)
 */
export function calcLifePath(dateStr) {
  if (!dateStr) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  if (!year || !month || !day) return '';

  const reduceGroup = (n) => {
    while (n > 9 && n !== 11 && n !== 22 && n !== 33) {
      n = String(n).split('').reduce((a, d) => a + parseInt(d), 0);
    }
    return n;
  };

  const m = reduceGroup(month);
  const d = reduceGroup(day);
  const y = reduceGroup(year);
  let total = m + d + y;
  total = reduceGroup(total);
  return String(total);
}

/**
 * Pythagorean numerology letter values
 */
function letterValue(ch) {
  const c = ch.toUpperCase();
  if (c < 'A' || c > 'Z') return 0;
  return ((c.charCodeAt(0) - 65) % 9) + 1;
}

const VOWELS = new Set(['A','E','I','O','U']);

export function calcDestinyNumber(name) {
  if (!name) return '';
  let sum = 0;
  for (const ch of name) sum += letterValue(ch);
  if (sum === 0) return '';
  while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
    sum = String(sum).split('').reduce((a, d) => a + parseInt(d), 0);
  }
  return String(sum);
}

export function calcSoulUrge(name) {
  if (!name) return '';
  let sum = 0;
  for (const ch of name) {
    if (VOWELS.has(ch.toUpperCase())) sum += letterValue(ch);
  }
  if (sum === 0) return '';
  while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
    sum = String(sum).split('').reduce((a, d) => a + parseInt(d), 0);
  }
  return String(sum);
}

export function calcPersonalityNumber(name) {
  if (!name) return '';
  let sum = 0;
  for (const ch of name) {
    const upper = ch.toUpperCase();
    if (upper >= 'A' && upper <= 'Z' && !VOWELS.has(upper)) sum += letterValue(ch);
  }
  if (sum === 0) return '';
  while (sum > 9 && sum !== 11 && sum !== 22 && sum !== 33) {
    sum = String(sum).split('').reduce((a, d) => a + parseInt(d), 0);
  }
  return String(sum);
}