export function waitForIce(pc, signal) {
  if (signal.aborted) return Promise.reject(signal.reason);
  if (pc.iceGatheringState === 'complete') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); pc.removeEventListener('icegatheringstatechange', check); signal.removeEventListener('abort', cancel); };
    const cancel = () => { cleanup(); reject(signal.reason); };
    const check = () => { if (pc.iceGatheringState === 'complete') { cleanup(); resolve(); } };
    const timer = setTimeout(() => { cleanup(); reject(new Error('The AI audio connection timed out.')); }, 12000);
    pc.addEventListener('icegatheringstatechange', check);
    signal.addEventListener('abort', cancel, {once:true});
  });
}

export function makeBrainstormMedia(mic, streams) {
  const ctx = new AudioContext();
  const input = ctx.createMediaStreamDestination(), output = ctx.createMediaStreamDestination();
  input.channelCount = 1;
  output.channelCount = 1;
  const source = stream => ctx.createMediaStreamSource(stream);
  const micNode = source(new MediaStream([mic]));
  micNode.connect(input);
  micNode.connect(output);
  const remoteNodes = Object.values(streams).map(stream => {
    const node = source(stream);
    node.connect(input);
    return node;
  });
  const inputTrack = input.stream.getAudioTracks()[0];
  const outputTrack = output.stream.getAudioTracks()[0];
  inputTrack.enabled = false;
  let voiceNode;
  return {
    ctx, inputTrack, outputTrack,
    async speak(track, relay, play) {
      voiceNode = source(new MediaStream([track]));
      await relay(outputTrack);
      voiceNode.connect(output);
      play(track);
    },
    close() {
      voiceNode?.disconnect(); micNode.disconnect(); remoteNodes.forEach(node => node.disconnect());
      inputTrack.stop(); outputTrack.stop();
      void ctx.close().catch(() => {});
    },
  };
}