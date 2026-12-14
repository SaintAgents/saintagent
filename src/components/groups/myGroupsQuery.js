export function myGroupsFilter(email) {
  return { $or: [{ owner_id: email }, { member_ids: { $in: [email] } }] };
}

export function visibleGroupsFilter(email) {
  return { $or: [{ visibility: 'public' }, ...(email ? myGroupsFilter(email).$or : [])] };
}