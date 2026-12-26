import { strict as assert } from "node:assert";
import { canInitializeAudio, canPlayAudio, clampAudioVolume, shouldInitializeAudioOnResume, LANTERN_RELIGHT_NOTES, LANTERN_PLACE_NOTES } from "../src/audio";

assert.equal(canPlayAudio(false, false), true, "normal foreground audio should play");
assert.equal(canPlayAudio(true, false), false, "mute must suppress audio");
assert.equal(canPlayAudio(false, true), false, "background suspension must suppress one-shot audio");
assert.equal(canPlayAudio(true, true), false, "mute and background suspension both suppress audio");
assert.equal(canPlayAudio(false, false, 0), false, "zero SFX volume prevents scheduling silent effects that could replay later");
assert.equal(canPlayAudio(false, false, 0.01), true, "positive SFX volume permits effects");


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

// Lantern stinger data: short, quiet, and scheduled only through the
// canPlayAudio gate above (playLanternStinger -> blip), so mute / zero
// SFX volume / backgrounding silence it like every other one-shot.
for (const [name, notes] of [["relight", LANTERN_RELIGHT_NOTES], ["place", LANTERN_PLACE_NOTES]] as const) {
  const end = Math.max(...notes.map(n => n.delay + n.dur));
  assert.ok(end <= 1, `lantern ${name} stinger ends within 1s (got ${end.toFixed(2)}s)`);
  assert.ok(notes.every(n => n.vol > 0 && n.vol <= 0.2), `lantern ${name} stays quiet (vol <= 0.2)`);
  assert.ok(notes.every(n => Number.isFinite(n.f0) && n.f0 > 0 && n.delay >= 0),
    `lantern ${name} notes are well-formed`);
}
assert.ok(LANTERN_RELIGHT_NOTES.length > LANTERN_PLACE_NOTES.length,
  "relight is the fuller stinger, placing is a tap");
console.log("Lantern stinger shape: 7 assertions passed");
