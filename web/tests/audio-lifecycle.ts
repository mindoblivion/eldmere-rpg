import { strict as assert } from "node:assert";
import { canInitializeAudio, canPlayAudio, clampAudioVolume, shouldInitializeAudioOnResume, stopScheduledAudioNodes } from "../src/audio";

assert.equal(canPlayAudio(false, false), true, "normal foreground audio should play");
assert.equal(canPlayAudio(true, false), false, "mute must suppress audio");
assert.equal(canPlayAudio(false, true), false, "background suspension must suppress one-shot audio");
assert.equal(canPlayAudio(true, true), false, "mute and background suspension both suppress audio");


assert.equal(clampAudioVolume(0.4), 0.4, "valid slider volume is preserved");
assert.equal(clampAudioVolume(-2), 0, "negative slider volume clamps to zero");
assert.equal(clampAudioVolume(3), 1, "high slider volume clamps to one");
assert.equal(clampAudioVolume(Number.NaN, 0.35), 0.35, "non-finite slider volume preserves the last safe value");
assert.equal(clampAudioVolume(Number.POSITIVE_INFINITY, 0.2), 0.2, "infinite slider volume preserves the last safe value");

console.log("Audio lifecycle and volume gates: 9 assertions passed");


assert.equal(canInitializeAudio(false, "visible"), true, "foreground may initialize audio");
assert.equal(canInitializeAudio(true, "visible"), false, "lifecycle pause prevents audio allocation");
assert.equal(canInitializeAudio(false, "hidden"), false, "hidden document prevents audio allocation");
assert.equal(canInitializeAudio(true, "hidden"), false, "both background guards prevent audio allocation");

console.log("Audio initialization lifecycle gate: 4 assertions passed");


assert.equal(shouldInitializeAudioOnResume(true, false), true, "requested unmuted music initializes after foreground return");
assert.equal(shouldInitializeAudioOnResume(false, false), false, "manually stopped music does not initialize on resume");
assert.equal(shouldInitializeAudioOnResume(true, true), false, "muted music does not initialize on resume");

console.log("Lazy audio resume initialization gate: 3 assertions passed");


const scheduledSfx = new Set<{ stop: () => void }>();
let stoppedSfx = 0;
scheduledSfx.add({ stop: () => { stoppedSfx += 1; } });
scheduledSfx.add({ stop: () => { stoppedSfx += 1; throw new Error("already ended"); } });
stopScheduledAudioNodes(scheduledSfx);
assert.equal(stoppedSfx, 2, "background suspension stops all previously scheduled one-shot sources");
assert.equal(scheduledSfx.size, 0, "stopped one-shot source references are released");
console.log("Scheduled SFX cancellation: 2 assertions passed");

const mutedSfx = new Set<{ stop: () => void }>();
let stoppedOnMute = 0;
mutedSfx.add({ stop: () => { stoppedOnMute += 1; } });
stopScheduledAudioNodes(mutedSfx);
assert.equal(stoppedOnMute, 1, "muting cancels pending one-shot SFX instead of replaying them after unmute");
assert.equal(mutedSfx.size, 0, "mute transition releases pending SFX references");
console.log("Mute transition SFX cancellation: 2 assertions passed");
