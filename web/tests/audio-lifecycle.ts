import { strict as assert } from "node:assert";
import { canPlayAudio } from "../src/audio";

assert.equal(canPlayAudio(false, false), true, "normal foreground audio should play");
assert.equal(canPlayAudio(true, false), false, "mute must suppress audio");
assert.equal(canPlayAudio(false, true), false, "background suspension must suppress one-shot audio");
assert.equal(canPlayAudio(true, true), false, "mute and background suspension both suppress audio");

console.log("Audio lifecycle gate: 4 assertions passed");
