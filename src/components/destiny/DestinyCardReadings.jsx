import PlayingCardFace from '@/components/destiny/PlayingCardFace';
import { getDestinyCardMeaning } from '@/components/destiny/destinyCardsData';
import { calcPlayingCards } from '@/lib/mysticalCalc';

export default function DestinyCardReadings({ profile, className, showEmpty = false }) {
  const birth = calcPlayingCards(profile?.birthday)?.sun_card
    || [profile?.sun_card, profile?.birth_card].find(getDestinyCardMeaning);
  const cards = [['Birth Card (Sun Card)', birth], ['Planetary Ruling Card', profile?.planetary_ruling_card]]
    .map(([label, card]) => ({ label, card, reading: getDestinyCardMeaning(card) }))
    .filter(({ reading }) => reading);
  if (!cards.length && !showEmpty) return null;
  return (
    <section aria-label="Destiny Cards" className={className}>
      <h3 className="mb-2 text-sm font-semibold text-slate-900">Destiny Cards</h3>
      {cards.length ? <div className="grid gap-3 sm:grid-cols-2">
        {cards.map(({ label, card, reading }) => (
          <article key={label} className="flex min-w-0 items-start gap-3 rounded-lg border bg-slate-50 p-3">
            <PlayingCardFace card={card} />
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-600">{label}</p>
              <p className="text-sm font-semibold text-slate-900">{reading.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-700">{reading.meaning}</p>
            </div>
          </article>
        ))}
      </div> : <p className="text-sm text-slate-600">Add your birthday to calculate your Birth Card.</p>}
    </section>
  );
}