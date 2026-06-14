// ============================================================
//  AUDIO — fully disabled.
//  All sound has been removed from the site. These no-op stubs
//  keep existing call sites harmless without creating any
//  AudioContext or playing anything.
// ============================================================

const noop = () => {};

export const sfx = {
  jump: noop,
  coin: noop,
  bump: noop,
  stomp: noop,
  powerup: noop,
  pipe: noop,
  oneUp: noop,
  fanfare: noop,
  select: noop,
};

export function unlockAudio() {}
export function startMusic() {}
export function stopMusic() {}
export function toggleMute() {
  return true;
}
export function isMuted() {
  return true;
}
