import React from 'react';
import { RP_LADDER } from '@/components/reputation/rpUtils';
import { RANK_BADGE_IMAGES } from '@/components/reputation/rankBadges';
import { AFFILIATE_BADGE_IMAGES } from '@/components/reputation/affiliateBadges';
import { BADGE_INDEX, QUEST_BADGE_IMAGES } from '@/components/badges/badgesData';

const format = new Intl.NumberFormat('en-US');
const rows = {
  ranks: RP_LADDER.map(({ level, title, min, code }) => [
    `${level}. ${title}`, `${format.format(min)} RP${level === 1 ? ' milestone' : '+'}`, RANK_BADGE_IMAGES[code],
  ]),
  trust: [
    ['Getting Started', '0–19'], ['New Member', '20–39'], ['Building Trust', '40–59'],
    ['Trusted', '60–79'], ['Highly Trusted', '80–100'],
  ],
  badges: [
    [BADGE_INDEX.affiliate_bronze.label, 'Entry tier · under 5 paid referrals', AFFILIATE_BADGE_IMAGES.bronze],
    [BADGE_INDEX.affiliate_silver.label, '5 paid referrals', AFFILIATE_BADGE_IMAGES.silver],
    [BADGE_INDEX.affiliate_gold.label, '20 paid referrals', AFFILIATE_BADGE_IMAGES.gold],
  ],
};
const headings = { ranks: '9 reputation ranks', trust: 'Trust Score bands (out of 100)', badges: 'Affiliate badge tiers' };

export default function ProgressionLessonLevels({ topic }) {
  return <section aria-label={headings[topic]} tabIndex={0} className="min-h-0 min-w-0 space-y-4 overflow-y-auto border-b bg-card p-4 text-card-foreground md:border-b-0 sm:p-6">
    <h3 className="font-heading text-lg font-semibold">{headings[topic]}</h3>
    <dl className="divide-y divide-border border-y">
      {rows[topic].map(([label, value, image]) => <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0.5 py-2 text-sm">
        <dt className="flex min-w-0 items-center gap-2 font-medium">
          {image && <img src={image} alt="" loading="lazy" className="size-8 shrink-0 object-contain" />}{label}
        </dt>
        <dd className="tabular-nums">{value}</dd>
      </div>)}
    </dl>
    {topic === 'badges' && <>
      <h4 className="font-heading text-sm font-semibold">Individual badge examples</h4>
      <ul className="space-y-3 text-sm">
        {['first_meeting', 'trust_anchor', 'ascended_tier'].map(code => <li key={code} className="flex items-start gap-3">
          <img src={QUEST_BADGE_IMAGES[code]} alt="" loading="lazy" className="size-9 shrink-0 object-contain" />
          <div><strong>{BADGE_INDEX[code].label}</strong><p>{BADGE_INDEX[code].definition}</p></div>
        </li>)}
      </ul>
    </>}
  </section>;
}