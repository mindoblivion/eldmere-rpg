// Mobile optimization checks: DPR caps, frame cap, dynamic resolution,
// particle scaling, text zoom, layout breakpoints, touch floor.
import { TOUCH_MIN, FRAME_CAP_MS, shouldDrawFrame, dprForQuality, adaptiveRenderScale, particleCount, textZoomPercent, layoutMode } from "../src/mobile";

let pass = 0, fail = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
  if (ok) pass++; else fail++;
}
check("touch floor is 44px", TOUCH_MIN === 44);
check("frame cap is 60fps", Math.abs(FRAME_CAP_MS - 16.667) < 0.01);
check("120Hz panel skips alternate frames", !shouldDrawFrame(0, 8.3) && shouldDrawFrame(0, 16.7));
check("60Hz jitter does not halve to 30fps", shouldDrawFrame(0, 16));
check("low quality renders 1x on DPR3 phone", dprForQuality("low", 3) === 1);
check("medium caps at 1.5", dprForQuality("medium", 3) === 1.5);
check("high (default) caps at 2, not 3", dprForQuality("high", 3) === 2);
check("ultra opts into 2.5", dprForQuality("ultra", 3) === 2.5);
check("DPR below cap passes through", dprForQuality("high", 1.5) === 1.5);
check("bad DPR falls back to 1", dprForQuality("high", NaN) === 1 && dprForQuality("high", 0) === 1);
check("slow frames step render scale down", adaptiveRenderScale(28, 1) === 0.85);
check("render scale floors at 0.6", adaptiveRenderScale(40, 0.6) === 0.6);
check("fast frames recover scale", adaptiveRenderScale(9, 0.7) === 0.85);
check("dead band holds scale (no oscillation)", adaptiveRenderScale(16.7, 0.85) === 0.85);
check("bad frame time holds scale", adaptiveRenderScale(NaN, 0.85) === 0.85);
check("360x640 title particles reduced", particleCount(360, 640, false) < 45, `${particleCount(360, 640, false)}`);
check("desktop particles capped at 45", particleCount(1920, 1080, false) === 45);
check("reduced motion = no particles", particleCount(1920, 1080, true) === 0);
check("system font scale respected", textZoomPercent(1.15) === 115);
check("font scale capped at 130 for HUD fit", textZoomPercent(2) === 130);
check("font scale never shrinks game text", textZoomPercent(0.85) === 100);
check("360 portrait is compact+tiny", layoutMode(360, 640).compact && layoutMode(360, 640).tiny && !layoutMode(360, 640).short);
check("740x360 landscape is short, not compact", layoutMode(740, 360).short && !layoutMode(740, 360).compact);
check("desktop is neither", !layoutMode(1280, 800).compact && !layoutMode(1280, 800).short);
// 844x390 (Dec 25 playtest phone landscape) explicit checks.
check("844x390 is short, not compact/tiny", layoutMode(844, 390).short && !layoutMode(844, 390).compact && !layoutMode(844, 390).tiny);
check("844x390 touch floor still 44px", TOUCH_MIN === 44 && 390 / TOUCH_MIN > 8);
check("844x390 title particles reduced vs desktop", particleCount(844, 390, false) < particleCount(1920, 1080, false), `${particleCount(844, 390, false)}`);
check("844x390 reduced motion = no particles", particleCount(844, 390, true) === 0);
check("text zoom honours 115% and caps at 130%", textZoomPercent(1.15) === 115 && textZoomPercent(1.3) === 130 && textZoomPercent(2) === 130);
console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
