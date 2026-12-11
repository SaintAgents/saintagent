export default function conferenceMesh({ send, changed, receiveTrack, removed, failed, getTrack }) {
  const peers = new Map();
  let self;
  function drop(seat) { peers.get(seat)?.pc.close(); peers.delete(seat); removed(seat); }
  function make(seat) {
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    const {sender} = pc.addTransceiver('audio', {direction:'sendrecv'});
    const peer = {pc,sender, pending:[], queue:Promise.resolve()};
    peers.set(seat, peer);
    sender.replaceTrack(getTrack()).catch(failed);
    pc.ontrack = e => receiveTrack(seat, e.streams[0] || new MediaStream([e.track]));
    pc.onicecandidate = e => { if (e.candidate) send(seat, {type:'ice',candidate:e.candidate.toJSON()}); };
    pc.onconnectionstatechange = () => changed([...peers.values()].map(p => p.pc.connectionState));
    return peer;
  }
  const queue = (peer, run) => { peer.queue = peer.queue.then(() => { if (peer.pc.signalingState !== 'closed') return run(peer.pc); }).catch(() => { if (peer.pc.signalingState !== 'closed') failed(); }); };
  const offer = (seat, peer, restart = false) => queue(peer, async pc => {
    if (restart && pc.signalingState === 'have-local-offer') await pc.setLocalDescription({type:'rollback'});
    if (pc.signalingState !== 'stable') return;
    await pc.setLocalDescription(await pc.createOffer(restart ? {iceRestart:true} : undefined));
    if (pc.localDescription) send(seat, pc.localDescription.toJSON());
  });
  return {
    admit(seat) { for (const id of peers.keys()) drop(id); self = seat; changed([]); },
    roster(members) {
      const local = members.find(p => p.seat === self);
      if (!local) return;
      for (const id of peers.keys()) if (!members.some(p => p.seat === id)) drop(id);
      for (const {seat,id} of members) {
        if (seat === self || peers.has(seat)) continue;
        const peer = make(seat);
        if (local.id < id) offer(seat, peer);
      }
      changed([...peers.values()].map(p => p.pc.connectionState));
    },
    signal(seat, signal) {
      if (!self) return;
      if (signal.type === 'retry') { const existing = peers.get(seat); if (existing && self < seat) offer(seat, existing, true); return; }
      const peer = peers.get(seat) || make(seat);
      queue(peer, async pc => {
        const matchesGeneration = candidate => pc.remoteDescription && (!candidate.usernameFragment || pc.remoteDescription.sdp.split(/\r?\n/).includes(`a=ice-ufrag:${candidate.usernameFragment}`));
        if (signal.type === 'ice') {
          if (!matchesGeneration(signal.candidate)) { if (peer.pending.length < 128) peer.pending.push(signal.candidate); }
          else await pc.addIceCandidate(signal.candidate);
          return;
        }
        if (signal.type === 'answer' && pc.signalingState !== 'have-local-offer') return;
        await pc.setRemoteDescription(signal);
        for (const candidate of peer.pending.splice(0)) if (matchesGeneration(candidate)) await pc.addIceCandidate(candidate).catch(() => {});
        if (signal.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); send(seat, pc.localDescription.toJSON()); }
      });
    },
    track(next) { return Promise.all([...peers.values()].map(p => p.sender.replaceTrack(next))); },
    retry() {
      for (const [seat, peer] of peers) {
        if (peer.pc.connectionState === 'connected') continue;
        if (self < seat) offer(seat, peer, true);
        else send(seat, {type:'retry'});
      }
    },
    stats() {
      return Promise.all([...peers].map(async ([seat,{pc}]) => {
        const result = {seat,state:pc.connectionState,received:0,sent:0,path:'Not selected',level:null};
        const reports = await pc.getStats();
        reports.forEach(row => {
          if (row.type === 'transport' && row.selectedCandidatePairId) {
            const pair = reports.get(row.selectedCandidatePairId);
            if (pair) result.path = [pair.localCandidateId,pair.remoteCandidateId].some(id => reports.get(id)?.candidateType === 'relay') ? 'Relayed' : 'Direct';
          }
          if ((row.kind || row.mediaType) !== 'audio') return;
          if (row.type === 'inbound-rtp') result.received += row.packetsReceived || 0;
          if (row.type === 'outbound-rtp') result.sent += row.packetsSent || 0;
          if (row.type === 'media-source' && typeof row.audioLevel === 'number') result.level = row.audioLevel;
        });
        return result;
      }));
    },
    dispose() { for (const id of peers.keys()) drop(id); }
  };
}