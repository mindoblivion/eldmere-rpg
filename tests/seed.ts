// Deterministic RNG for the headless suites.
//
// The engine rolls Math.random() for combat, loot and skilling, so an
// unseeded suite is a coin flip: a boss fight the probe hero wins 19 times
// in 20 will red-build CI roughly one run in twenty and teach everyone to
// ignore red. Import this FIRST (before any ../src import) so the shim is
// installed before the engine module loads.
//
// Default seed is fixed, so CI is reproducible. To hunt for balance
// variance on purpose, run unseeded or with another seed:
//   ELDMERE_TEST_SEED=random npm run test:balance
//   ELDMERE_TEST_SEED=12345  npm run test:balance
const raw = process.env.ELDMERE_TEST_SEED ?? "20261211";

if (raw !== "random") {
  let state = (Number.parseInt(raw, 10) || 0) >>> 0;
  // mulberry32: tiny, fast, good enough for game rolls.
  Math.random = () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
