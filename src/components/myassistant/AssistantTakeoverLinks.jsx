import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const targets = [['Members Area', '/Profiles'], ['Messages', '/Messages'], ['Submit a Project', '/ProjectCreate'], ['Funding', '/GaiaGlobalTreasury'], ['Projects', '/Projects'], ['Missions', '/Missions'], ['Observation Deck', '/ObservationDeck']];
export default function AssistantTakeoverLinks({ onNavigate }) {
  return <nav aria-label="Assistant takeover shortcuts" className="flex shrink-0 flex-wrap justify-center gap-2 border-b p-3">
    {targets.map(([label, path]) => <Button size="sm" variant="outline" asChild key={path}><Link to={path} onClick={onNavigate}>{label}</Link></Button>)}
  </nav>;
}