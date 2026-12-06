import DestinyCardPreview from '@/components/destiny/DestinyCardPreview';
import { getDestinyCardMeaning } from '@/components/destiny/destinyCardsData';
import { calcPlayingCards } from '@/lib/mysticalCalc';

export default function DestinyCardReadings({ profile, className, showEmpty = false }) {
  const calculated = calcPlayingCards(profile?.birthday);
  const birth = calculated?.sun_card || [profile?.sun_card, profile?.birth_card].find(getDestinyCardMeaning);
  const ruling = calculated?.planetary_ruling_card || profile?.planetary_ruling_card;
  const cards = [['Birth Card (Sun Card)', birth], ['Planetary Ruling Card', ruling]]
    .map(([label, card]) => ({ label, card, reading: getDestinyCardMeaning(card) }))
    .filter(({ reading }) => reading);
  if (!cards.length && !showEmpty) return null;
  return (
    <section aria-label="Destiny Cards" className={className}>
      <h3 className="mb-2 text-sm font-semibold text-slate-900">Destiny Cards</h3>
      {cards.length ? <div className="flex flex-wrap gap-2">
        {cards.map(({ label, card, reading }) => (
          <DestinyCardPreview key={label} label={label} card={card} reading={reading} />
        ))}
      </div> : <p className="text-sm text-slate-600">Add your birthday to calculate your Birth Card.</p>}
    </section>
  );
}