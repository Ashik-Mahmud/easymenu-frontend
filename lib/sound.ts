"use client";

const SOUND_MUTED_KEY = "easymenu_realtime_muted";

export function isDashboardSoundMuted() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SOUND_MUTED_KEY) === "true";
}

export function setDashboardSoundMuted(muted: boolean) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SOUND_MUTED_KEY, String(muted));
}

export function playDashboardChime() {
  if (typeof window === "undefined" || isDashboardSoundMuted()) return;

  const AudioContextClass =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return;

  const context = new AudioContextClass();
  const now = context.currentTime;
  [659.25, 830.61].forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now + index * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.12, now + index * 0.07 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + index * 0.07 + 0.28);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now + index * 0.07);
    oscillator.stop(now + index * 0.07 + 0.29);
  });
  window.setTimeout(() => void context.close(), 700);
}
