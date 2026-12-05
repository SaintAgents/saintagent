import { useId } from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { normalizeCardName } from '@/components/destiny/destinyCardsData';

const SUITS = ['Hearts', 'Diamonds', 'Clubs', 'Spades'];
const RANKS = ['Ace', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jack', 'Queen', 'King'];
const CARDS = [...SUITS.flatMap(suit => RANKS.map(rank => `${rank} of ${suit}`)), 'Joker'];

export default function PlanetaryRulingCardSelect({ value, onChange }) {
  const id = useId();
  const selected = CARDS.find(card => normalizeCardName(card) === normalizeCardName(value));
  return (
    <div>
      <Label htmlFor={id}>Planetary Ruling Card (optional)</Label>
      <Select value={selected || 'none'} onValueChange={card => onChange(card === 'none' ? '' : card)}>
        <SelectTrigger id={id} className="mt-2"><SelectValue /></SelectTrigger>
        <SelectContent className="max-h-64">
          <SelectItem value="none">None</SelectItem>
          {CARDS.map(card => <SelectItem key={card} value={card}>{card}</SelectItem>)}
        </SelectContent>
      </Select>
    </div>
  );
}