import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

const fail = (error, status = 400) => Response.json({ error }, { status });
const text = (v, max) => typeof v === 'string' && v.trim().length <= max ? v.trim() : null;
const objectId = v => typeof v === 'string' && /^[a-f0-9]{24}$/i.test(v);
const uuid = v => typeof v === 'string' && /^[a-f0-9-]{36}$/i.test(v);
const memberScope = member_id => ({ member_id, state: 'active' });
const rules = ({ credits_per_hour, allow_negative, categories }, user) => ({ credits_per_hour, allow_negative, categories, canManage: user.role === 'admin' });

async function totals(store, member) {
  const { rows } = await store.aggregate({ query: memberScope(member), groupBy: 'direction', sum: ['minutes', 'credit_cents'] });
  const given = rows.find(row => row.direction === 'given');
  const received = rows.find(row => row.direction === 'received');
  const earned = given?.sum_credit_cents ?? 0, spent = received?.sum_credit_cents ?? 0;
  return { earned, spent, balance: earned - spent, given: given?.sum_minutes ?? 0, received: received?.sum_minutes ?? 0 };
}

async function lock(policyStore, policy) {
  const now = Date.now();
  if (policy.lock_until > now) return null;
  const token = crypto.randomUUID();
  const result = await policyStore.updateMany({ id: policy.id, lock_token: policy.lock_token ?? null, lock_until: policy.lock_until ?? null }, { $set: { lock_token: token, lock_until: now + 420000 } });
  return result.updated === 1 ? token : null;
}

export default async function(req) {
  try {
    const app = createClientFromRequest(req);
    const user = await app.auth.me().catch(e => e.status === 401 ? null : Promise.reject(e));
    if (!user?.id) return fail('Sign in to open Time Bank.', 401);
    const input = await req.json().catch(() => null);
    if (!input || !['read', 'save', 'void', 'configure'].includes(input.action)) return fail('Choose a valid Time Bank action.');
    if (input.action === 'configure' && user.role !== 'admin') return fail('Only an administrator can change Time Bank rules.', 403);
    const store = app.asServiceRole.entities.TimeBankEntry;
    const policyStore = app.asServiceRole.entities.TimeBankPolicy;
    const [policy] = await policyStore.filter({ key: 'community' }, 'created_date', 1);
    if (!policy) return fail('Community-time rules are not available.', 503);
    if (input.action === 'read') {
      const cursor = typeof input.cursor === 'string' && input.cursor.length <= 4096 ? input.cursor : undefined;
      const [summary, page] = await Promise.all([
        totals(store, user.id), store.filter({ member_id: user.id }, { sort: '-created_date', limit: 20, ...(cursor ? { cursor } : {}) }),
      ]);
      return Response.json({ summary, entries: page.items, more: page.has_more ? page.next_cursor : null, policy: rules(policy, user) });
    }

    let record, configuration;
    if (input.action === 'save') {
      const { direction, exchange_type, minutes, date, request_key, link_type, link_id } = input;
      const [category, description, partner, organization] = [text(input.category, 80), text(input.description, 500), text(input.partner ?? '', 120), text(input.organization ?? '', 120)];
      const day = typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date) ? new Date(`${date}T00:00:00Z`) : null;
      if (!uuid(request_key) || !['given','received'].includes(direction) || !['community','professional','hybrid'].includes(exchange_type) || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440 || !category || !description || partner === null || organization === null || !day || !Number.isFinite(day.getTime()) || day.toISOString().slice(0, 10) !== date || day.getTime() > Date.now() + 86400000) return fail('Check your hours, category, description and date.');
      if (link_id || link_type) {
        if (!objectId(link_id) || !['project','mission'].includes(link_type)) return fail('Choose a valid project or mission link.');
        const entity = link_type === 'project' ? app.entities.Project : app.entities.Mission;
        const target = await entity.get(link_id).catch(e => [403,404].includes(e.status) ? null : Promise.reject(e));
        if (!target) return fail('That project or mission is not available to you.', 404);
      }
      record = { member_id: user.id, request_key, source: 'manual', direction, exchange_type, minutes, category, description, partner, organization, date, state: 'active', ...(link_id ? { link_id, link_type } : {}) };
    } else if (input.action === 'void') {
      if (!objectId(input.id)) return fail('Choose a valid entry.');
    } else {
      const { credits_per_hour, allow_negative, categories } = input;
      if (typeof credits_per_hour !== 'number' || !Number.isFinite(credits_per_hour) || credits_per_hour < .01 || credits_per_hour > 1000 || Math.abs(credits_per_hour * 100 - Math.round(credits_per_hour * 100)) > 1e-8 || typeof allow_negative !== 'boolean' || !Array.isArray(categories) || !categories.length || categories.length > 40 || categories.some(c => !text(c, 80))) return fail('Enter a valid rate and between 1 and 40 categories.');
      configuration = { credits_per_hour, allow_negative, categories: [...new Set(categories.map(c => c.trim()))] };
    }

    // Serialize balance-dependent writes with a compare-and-set on the policy row.
    // The recovery window exceeds the maximum function runtime.
    const token = await lock(policyStore, policy);
    if (!token) return fail('Time Bank is busy. Refresh and retry shortly.', 409);
    try {
      if (record) {
        const [saved] = await store.filter({ member_id: user.id, request_key: record.request_key }, 'created_date', 1);
        if (saved) return Response.json({ ok: true, duplicate: true });
        if (!policy.categories.includes(record.category)) return fail('That category changed. Refresh and choose a new category.', 409);
        const rate = record.exchange_type === 'community' ? policy.credits_per_hour : 0;
        if (input.preview_rate !== rate) return fail('The credit rate changed. Refresh and review before saving.', 409);
        const credit_cents = Math.round(record.minutes * Math.round(rate * 100) / 60);
        if (record.direction === 'received' && credit_cents > 0) {
          const { balance } = await totals(store, user.id);
          const owed = credit_cents - balance;
          if (owed > 0 && !policy.allow_negative) return fail('Not enough time credits to record this help.', 409);
          if (owed > (Number.isInteger(input.accepted_deficit) ? input.accepted_deficit : 0)) return fail('Your projected balance changed. Refresh and review the time owed.', 409);
        }
        await store.create({ ...record, rate, credit_cents, payment_method: rate > 0 ? 'time_credits' : 'none' });
      } else if (input.action === 'void') {
        const [entry] = await store.filter({ id: input.id, member_id: user.id, source: 'manual' }, '-created_date', 1);
        if (!entry) return fail('Manual entry not found.', 404);
        if (entry.state === 'voided') return Response.json({ ok: true, duplicate: true });
        if (entry.direction === 'given' && entry.credit_cents > 0) {
          const { balance } = await totals(store, user.id);
          const owed = entry.credit_cents - balance;
          if (owed > 0 && !policy.allow_negative) return fail('Voiding this entry would make your balance negative.', 409);
          if (owed > (Number.isInteger(input.accepted_deficit) ? input.accepted_deficit : 0)) return fail('Your projected balance changed. Refresh and review the time owed.', 409);
        }
        await store.update(entry.id, { state: 'voided', voided_at: new Date().toISOString(), voided_by: user.id });
      } else {
        const result = await policyStore.updateMany({ id: policy.id, lock_token: token }, { $set: configuration });
        if (result.updated !== 1) return fail('The settings changed. Refresh and retry.', 409);
      }
      return Response.json({ ok: true });
    } finally {
      await policyStore.updateMany({ id: policy.id, lock_token: token }, { $set: { lock_until: 0 } }).catch(() => {});
    }
  } catch (error) {
    console.error('Community time request could not be confirmed', error?.status ?? 'unknown');
    return fail('Could not confirm the operation. Refresh your history before retrying.', 500);
  }
}