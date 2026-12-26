// Kindled combat: Lantern Parry, Ember Rally, Poise Break, Oath Flask.
// One constants home; every printed number interpolates from here.
export const PARRY_WINDOW_TICKS=2, PARRY_WINDOW_WIDE_TICKS=3;
export const PARRY_WHIFF_COOLDOWN=10, PARRY_SUCCESS_COOLDOWN=6, PARRY_STAGGER_TICKS=3, PARRY_SPEC_GAIN=10;
export const KINDLED_BONUS=1.5, KINDLED_EXPIRY_TICKS=6;
export const RALLY_WINDOW_TICKS=6;
export const POISE_KNEEL_TICKS=4, POISE_GRACE_TICKS=8, POISE_DECAY_AFTER=12, POISE_MAX_BREAKS=3;
export const FLASK_BASE_CHARGES=3, FLASK_HEAL_FRACTION=0.4, FLASK_COOLDOWN_TICKS=3;
export const FLASK_UPGRADES=[{bosses:4,charges:4},{bosses:9,charges:5}] as const;
export interface KindledState{parryArmedUntilTick:number;parryArmedTick:number;parryReadyTick:number;kindledUntilTick:number;rallyPool:number;rallyUntilTick:number;flaskReadyTick:number;flashUntilMs:number;/** Sigil Art runtime (never saved): armed for next attack, cooldown ready tick. */artArmed:boolean;artReadyTick:number}
export const freshKindled=():KindledState=>({parryArmedUntilTick:-1,parryArmedTick:-1,parryReadyTick:0,kindledUntilTick:-1,rallyPool:0,rallyUntilTick:-1,flaskReadyTick:0,flashUntilMs:0,artArmed:false,artReadyTick:0});
export const poisePoolFor=(maxHp:number)=>Math.max(12,Math.min(120,Math.round(maxHp*0.35)));
export const poiseGainFor=(speed:number,applied:number,spec=false,kindled=false,spell=false)=>{
 const base=spell?6:(speed<=3?4:speed===4?6:speed===5?9:12);
 let g=base+Math.floor(Math.max(0,applied)/4); if(spec)g*=2; if(kindled)g+=6; return g;};
export const flaskMaxFor=(defeated:number)=>defeated>=9?5:defeated>=4?4:FLASK_BASE_CHARGES;
export const flaskHealFor=(maxHp:number)=>Math.max(5,Math.ceil(maxHp*FLASK_HEAL_FRACTION));
export const KINDLED_RULES_TEXT=
`Lantern Parry (F): the window covers the tick you tap and the following ${PARRY_WINDOW_TICKS} ticks (${PARRY_WINDOW_WIDE_TICKS} on Wide), so a hit landing the tick you tap is negated too. A hit landing in the window is negated, the attacker staggers ${PARRY_STAGGER_TICKS} ticks, you gain ${PARRY_SPEC_GAIN}% Special Attack and become Kindled: your next landed hit within ${KINDLED_EXPIRY_TICKS} ticks deals +50% damage. Whiff cooldown ${PARRY_WHIFF_COOLDOWN} ticks; success ${PARRY_SUCCESS_COOLDOWN}. Parry is never required — dodging telegraphs always works. `+
`Ember Rally: combat damage leaves ember HP for ${RALLY_WINDOW_TICKS} ticks (pool capped at half your max HP, rounded up); each landed attack wins back half the pool. `+
`Poise Break: bosses have a poise bar; break it and they kneel ${POISE_KNEEL_TICKS} ticks and you become Kindled (max ${POISE_MAX_BREAKS} breaks per spawn), then ${POISE_GRACE_TICKS} ticks of poise grace in which no poise can be gained — parry included. `+
`Oath Flask (Q): ${FLASK_BASE_CHARGES} charges healing 40% of max Hitpoints, with a ${FLASK_COOLDOWN_TICKS}-tick cooldown between drinks, refilled by shrine rest, inn rest, cottage hearth rest at Comfort 8 or more, and waking after death; +1 charge at 4 and 9 distinct Boss Codex bosses defeated. Auto-eat never spends flask charges.`;

/** Boss-bar target (B2): the targeted living boss always wins; otherwise
 *  the nearest living boss that is damaged or within 6 tiles. Never just
 *  the first boss in entity order (multi-boss zones showed the wrong bar). */
export function selectBossBarTarget<T extends {id:string;isBoss?:boolean;isDead:boolean;currentHp:number;maxHp:number;tileX:number;tileY:number}>(
 entities:readonly T[],combatTargetId:string|null|undefined,playerTileX:number,playerTileY:number):T|undefined{
 const bosses=entities.filter(e=>e.isBoss&&!e.isDead);
 const targeted=bosses.find(e=>e.id===combatTargetId);
 if(targeted)return targeted;
 const dist=(e:T)=>Math.max(Math.abs(e.tileX-playerTileX),Math.abs(e.tileY-playerTileY));
 return bosses
  .filter(e=>e.currentHp<e.maxHp||dist(e)<=6)
  .sort((a,b)=>dist(a)-dist(b))[0];
}

export type DifficultyId="story"|"oathsworn"|"ashen"|"nightmare";
export interface Difficulty{id:DifficultyId;name:string;blurb:string;damageTaken:number;damageDealt:number;loot:number;xp:number}
export const DIFFICULTIES:Difficulty[]=[
 {id:"story",name:"🌿 Story",blurb:"Relaxed. Enjoy the tale.",damageTaken:0.5,damageDealt:1.25,loot:1,xp:1},
 {id:"oathsworn",name:"🏮 Oathsworn",blurb:"The intended Eldmere.",damageTaken:1,damageDealt:1,loot:1,xp:1},
 {id:"ashen",name:"🔥 Ashen",blurb:"Hard. Better rewards.",damageTaken:1.5,damageDealt:1,loot:1.5,xp:1.5},
 {id:"nightmare",name:"🌑 Nightmare",blurb:"Brutal. Best rewards.",damageTaken:2,damageDealt:0.9,loot:2,xp:2},
];
export const difficultyFor=(id?:string|null):Difficulty=>DIFFICULTIES.find(d=>d.id===id)??DIFFICULTIES[1];
export const DIFFICULTY_RULES_TEXT="Difficulty (change any time in Settings, even mid-quest; it applies from the next hit): "+
 DIFFICULTIES.map(d=>`${d.name} — damage taken ×${d.damageTaken}, damage dealt ×${d.damageDealt}, non-coin kill loot drop chance ×${d.loot} and coin drop quantity ×${d.loot} (coin chance unchanged, so coins are multiplied once; always-drops and riddle scrolls are unchanged), all XP ×${d.xp}`).join("; ")+
 ". No achievements, quests or endings are locked by difficulty.";
