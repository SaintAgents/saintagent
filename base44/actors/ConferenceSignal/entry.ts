import { Actor, ActorError } from 'base44:runtime/actors';
import { allows, digest, newToken, passwordHash } from './guest.ts';

const LIMIT = 6;
export default class ConferenceSignal extends Actor {
  static callable = ['initialize', 'guestInfo', 'brainstormVoice'];
  room = null;
  peers = new Map();
  async handleStart() {
    this.room = (await this.storage.get('room')) || null;
    const saved = (await this.storage.get('peers')) || [];
    const live = new Set(this.getConnections().map(conn => conn.id));
    this.peers = new Map(saved.filter(([id]) => live.has(id)));
    if (this.peers.size !== saved.length) await this.clearBrainstorm();
  }
  async initialize({code,title,host,recipient}, {identity}) {
    if (identity.type !== 'service' || this.room) throw new ActorError(403, 'Not allowed');
    const startedAt = new Date().toISOString();
    const members = recipient ? [host.id, recipient.id] : [host.id];
    const names = Object.fromEntries((recipient ? [host,recipient] : [host]).map(person => [person.id,person.name]));
    const { id } = await this.client.asServiceRole.entities.ConferenceRoom.create({code,title,host_id:host.id,host_name:host.name,member_ids:members,status:'active',started_at:startedAt});
    this.room = {id, code, title, host, members, names, startedAt, answered:false, ended:false};
    await this.save();
    if (recipient) await this.schedule('unanswered', Date.now() + 35000);
    await this.schedule('expiry', Date.now() + 2 * 60 * 60 * 1000);
    if (recipient) await this.notify(recipient.email);
    return { ok:true };
  }
  save() { return this.storage.put('room', this.room); }
  savePeers() { return this.storage.put('peers', [...this.peers]); }
  async notify(email) {
    await this.client.asServiceRole.entities.Notification.create({user_id:email,type:'meeting',priority:'urgent',title:`${this.room.host.name} invited you to an audio call`,message:this.room.title,action_label:'Open invitation',action_url:`/ConferencePortal?call=${this.room.code}`}).catch(() => console.warn('Could not send call notification'));
  }
  async guestInfo(args) {
    const invite = this.room?.guestInvite;
    if (!this.room || this.room.ended || !await allows(invite, args?.token) || this.room.ended || this.room.guestInvite !== invite) return {available:false};
    return {available:true, title:this.room.title, passwordRequired:!!this.room.guestInvite?.password};
  }
  identityKey(conn) {
    const who = conn.identity;
    return who?.type === 'authenticated' ? `member:${who.userId}` : who?.type === 'anonymous' ? `visitor:${who.anonymousId}` : null;
  }
  async handleConnect(conn) {
    const id = conn.identity?.type === 'authenticated' ? conn.identity.userId : null;
    if (!this.room || this.room.ended || !this.identityKey(conn)) { conn.reject(4003,'Call is closed or unavailable'); return; }
    if (id && this.room.members.includes(id)) { await this.admit(conn, {id, name:this.room.names[id]}); return; }
    if (!(this.room.guestInvite?.expires > Date.now())) { conn.reject(4003,'Call is closed or unavailable'); return; }
    conn.send({type:'guest-proof'});
  }
  async admit(conn, {id, name, guest = false}) {
    const identity = this.identityKey(conn);
    const current = this.peers.get(conn.id);
    if (!identity || this.room.ended || (current && this.peerFor(conn) !== current)) { conn.reject(4003,'Call is unavailable'); return; }
    if ((!current && this.peers.size >= LIMIT) || (!guest && [...this.peers].some(([key, peer]) => key !== conn.id && peer.id === id))) {
      conn.send({type:'rejected',text:'The call is full or already open in another tab.'}); conn.reject(4001,'Call is full or already open'); return;
    }
    const seat = crypto.randomUUID();
    this.peers.set(conn.id,{id,seat,name,guest,identity});
    await this.clearBrainstorm();
    if (id === this.room.host.id) await this.cancelSchedule('hostGone');
    else if (!this.room.answered) { this.room.answered = true; await this.save(); await this.cancelSchedule('unanswered'); }
    await this.savePeers();
    conn.send({type:'admitted',seat,chat:this.room.chat || [], video:this.room.video || null, guestLinkActive:!guest && id === this.room.host.id && !!(this.room.guestInvite?.expires > Date.now())});
    this.roster();
  }
  roster() {
    if (!this.room || this.room.ended) return;
    const peers = [...this.peers.values()].map(({id,seat,name,guest}) => ({id:seat,seat,name:name || this.room.names[id],guest:!!guest}));
    for (const conn of this.getConnections()) if (this.peerFor(conn)) conn.send({type:'roster',peers});
  }
  peerFor(conn) {
    const peer = this.peers.get(conn.id);
    if (!peer) return null;
    const key = this.identityKey(conn);
    return key && (peer.identity ? peer.identity === key : key === `member:${peer.id}`) ? peer : null;
  }
  sendToPeers(event) {
    for (const conn of this.getConnections()) if (this.peerFor(conn)) conn.send(event);
  }
  async handleMessage(conn, msg) {
    if (!this.room || this.room.ended || !msg || typeof msg !== 'object') return;
    const peer = this.peerFor(conn);
    if (!peer) {
      if (msg.type !== 'guest-join' || !this.identityKey(conn) || this.peers.has(conn.id)) return;
      const invite = this.room.guestInvite;
      const deny = text => { conn.send({type:'rejected',text}); conn.reject(4003,'Guest admission denied'); };
      if (!await allows(invite, msg.token) || typeof msg.name !== 'string' || !msg.name.trim() || msg.name.length > 60 || typeof msg.password !== 'string' || msg.password.length > 128) return deny('This guest link is no longer available.');
      if (invite.password) {
        const now = Date.now();
        if (!(invite.attemptsUntil > now)) { invite.attemptsUntil = now + 60000; invite.attempts = 0; }
        if (invite.attempts >= 12) return deny('Too many attempts. Wait a minute and try again.');
        invite.attempts++;
        await this.save();
        if (await passwordHash(msg.password, invite.salt) !== invite.password) return deny('Incorrect password.');
      }
      if (this.room.guestInvite !== invite || invite.expires <= Date.now() || !this.getConnections().some(c => c.id === conn.id)) return deny('This guest link is no longer available.');
      return this.admit(conn, {id:crypto.randomUUID(),name:msg.name.trim(),guest:true});
    }
    const host = !peer.guest && peer.id === this.room.host.id;
    if (msg.type === 'brainstorm-request' && host && !this.room.brainstorm) {
      this.room.brainstorm = { id: crypto.randomUUID(), phase: 'consent', seats: [...this.peers.values()].map(p => p.seat), approved: [] };
      await this.save();
      this.sendBrainstorm();
      return;
    }
    const round = this.room.brainstorm;
    if (msg.type === 'brainstorm-stop' && round?.id === msg.id) return this.clearBrainstorm();
    if (msg.type === 'brainstorm-allow' && round?.id === msg.id && round?.phase === 'consent' && round.seats.includes(peer.seat)) {
      if (!round.approved.includes(peer.seat)) round.approved.push(peer.seat);
      await this.save();
      this.sendBrainstorm();
      return;
    }
    if (msg.type === 'guest-link' && host) {
      if (typeof msg.password !== 'string' || msg.password.length > 128) return;
      const token = newToken(), salt = crypto.randomUUID();
      const [hash, password] = await Promise.all([digest(token), msg.password ? passwordHash(msg.password, salt) : '']);
      if (this.room.ended || !this.peerFor(conn)) return;
      const expires = Math.min(Date.now() + 60 * 60 * 1000, Date.parse(this.room.startedAt) + 2 * 60 * 60 * 1000);
      this.room.guestInvite = {hash, salt, password, expires};
      await this.save();
      await this.cancelSchedule('unanswered');
      if (!this.room.ended && this.room.guestInvite?.hash === hash) conn.send({type:'guest-link',token,expires});
      return;
    }
    if (msg.type === 'guest-revoke' && host) {
      this.room.guestInvite = null;
      await this.save();
      conn.send({type:'guest-revoked'});
      return;
    }
    if (msg.type === 'chat' && typeof msg.text === 'string' && msg.text.trim() && msg.text.length <= 1000) {
      if (Date.now() - (peer.lastChat || 0) < 750) { conn.send({type:'notice',text:'Wait a moment before sending another message.'}); return; }
      peer.lastChat = Date.now();
      const entry = {id:crypto.randomUUID(),name:peer.name || this.room.names[peer.id],guest:!!peer.guest,text:msg.text.trim()};
      this.room.chat = [...(this.room.chat || []),entry].slice(-20);
      await this.save();
      this.sendToPeers({type:'chat',entry});
      return;
    }
    if (msg.type === 'video' && host) {
      this.room.video ||= `SaintAgent-${crypto.randomUUID()}`;
      await this.save();
      this.sendToPeers({type:'video',room:this.room.video});
      return;
    }
    if (msg.type === 'end' && host) { await this.end('The host ended the call.'); return; }
    if (msg.type === 'invite' && host) {
      if (typeof msg.email !== 'string' || msg.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email.trim())) { conn.send({type:'notice',text:'Enter a valid member email.'}); return; }
      const [target] = await this.client.asServiceRole.entities.User.filter({email:msg.email.trim().toLowerCase()}, '-created_date', 1);
      if (this.room.ended || !this.peers.has(conn.id)) return;
      if (!target || this.room.members.includes(target.id) || this.room.members.length >= LIMIT) { conn.send({type:'notice',text:'That member could not be invited. Calls allow up to six members.'}); return; }
      this.room.members.push(target.id); this.room.names[target.id] = target.full_name || 'Member';
      await this.save();
      await this.client.asServiceRole.entities.ConferenceRoom.update(this.room.id,{member_ids:[...this.room.members]});
      await this.notify(target.email);
      conn.send({type:'notice',text:'Invitation added.'});
      return;
    }
    if (msg.type !== 'signal' || typeof msg.to !== 'string' || msg.to === peer.seat) return;
    const target = [...this.peers].find(([,entry]) => entry.seat === msg.to)?.[0];
    if (!target) return;
    const signal = msg.signal;
    if (!signal || typeof signal !== 'object') return;
    let value;
    if (signal.type === 'retry') value = {type:'retry'};
    if (['offer','answer'].includes(signal.type) && typeof signal.sdp === 'string' && signal.sdp.length <= 24000) value = {type:signal.type,sdp:signal.sdp};
    if (signal.type === 'ice' && typeof signal.candidate?.candidate === 'string' && signal.candidate.candidate.length <= 2048 && JSON.stringify(signal.candidate).length <= 3000) value = {type:'ice',candidate:signal.candidate};
    if (value) this.getConnections().find(c => c.id === target && this.peerFor(c))?.send({type:'signal',from:peer.seat,signal:value});
  }
  async handleClose(conn) {
    const peer = this.peerFor(conn);
    if (!peer) return;
    this.peers.delete(conn.id);
    await this.clearBrainstorm();
    await this.savePeers();
    this.roster();
    if (!this.room.ended && peer.id === this.room.host.id && ![...this.peers.values()].some(p => p.id === this.room.host.id)) await this.schedule('hostGone', Date.now() + 45000);
  }
  sendBrainstorm() {
    const round = this.room?.brainstorm;
    for (const conn of this.getConnections()) {
      const peer = this.peerFor(conn);
      if (peer) conn.send({type:'brainstorm', state: round ? { id:round.id, phase:round.phase, approved:round.approved.length, total:round.seats.length, allowed:round.approved.includes(peer.seat) } : null});
    }
  }
  async clearBrainstorm() {
    if (!this.room?.brainstorm) return;
    this.room.brainstorm = null;
    await this.save();
    this.sendBrainstorm();
  }
  async brainstormVoice({ userId, id, action, sessionId }, { identity }) {
    if (identity.type !== 'service' || this.room?.host.id !== userId) throw new ActorError(403, 'Host only');
    const key = `brainstorm-session:${id}`;
    const round = this.room.brainstorm;
    if (action === 'end') {
      const session = await this.storage.get(key);
      if (!session || session !== sessionId) return null;
      if (round?.id === id) await this.clearBrainstorm();
      await this.storage.delete(key);
      return session;
    }
    if (this.room.ended || !round || round.id !== id) throw new ActorError(409, 'Ask the room for consent again.');
    if (action === 'claim' && round.phase === 'consent' && round.approved.length === round.seats.length && round.seats.length === this.peers.size) round.phase = 'connecting';
    else if (action === 'activate' && round.phase === 'connecting') {
      await this.storage.put(key, sessionId);
      if (this.room.brainstorm !== round || this.room.ended) {
        await this.storage.delete(key);
        throw new ActorError(409, 'The room changed.');
      }
      round.phase = 'active';
    } else throw new ActorError(409, 'The room is not ready.');
    await this.save();
    this.sendBrainstorm();
    return true;
  }
  async handleWake(key) {
    if (!this.room || this.room.ended) return;
    if (key === 'unanswered' && !this.room.answered && !this.room.guestInvite) await this.end('No one answered the call.');
    if (key === 'hostGone' && ![...this.peers.values()].some(p => p.id === this.room.host.id)) await this.end('The host disconnected.');
    if (key === 'expiry') await this.end('The call reached its two-hour limit.');
  }
  async end(text) {
    if (this.room.ended) return;
    this.room.ended = true;
    this.room.brainstorm = null;
    this.room.guestInvite = null;
    this.room.chat = [];
    this.room.video = null;
    await this.save();
    for (const conn of this.getConnections()) if (this.peerFor(conn)) conn.send({type:'ended',text});
    await this.client.asServiceRole.entities.ConferenceRoom.update(this.room.id,{status:'ended',ended_at:new Date().toISOString()});
  }
}