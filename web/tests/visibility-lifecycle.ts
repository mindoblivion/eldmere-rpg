import { strict as assert } from "node:assert";
import { shouldResumeAfterVisibilityChange } from "../src/visibilityLifecycle";

assert.equal(shouldResumeAfterVisibilityChange(false, "visible"), false, "visible notification after blur is not a hidden-to-visible transition");
assert.equal(shouldResumeAfterVisibilityChange(true, "hidden"), false, "hidden state must not resume audio");
assert.equal(shouldResumeAfterVisibilityChange(true, "visible"), true, "a real hidden-to-visible transition resumes audio");
assert.equal(shouldResumeAfterVisibilityChange(true, "prerender"), true, "any non-hidden state after hidden may restore foreground audio");

console.log("Visibility lifecycle gate: 4 assertions passed");
