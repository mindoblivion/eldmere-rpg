const store:Record<string,string>={};
(globalThis as any).localStorage={getItem:(k:string)=>store[k]??null,setItem:(k:string,v:string)=>{store[k]=v;},removeItem:(k:string)=>{delete store[k];}};
(globalThis as any).window=globalThis;
import "./seed";
import {createInitialState,armParry,damagePlayer,drinkOathFlask,refillOathFlask,gainPoise,setDifficulty,addXp,saveGameState,ensureKindled} from "../src/engine";
import {DIFFICULTIES,difficultyFor,poisePoolFor,poiseGainFor,flaskMaxFor,flaskHealFor,KINDLED_RULES_TEXT,DIFFICULTY_RULES_TEXT} from "../src/kindled";
import {sanitizeSettings} from "../src/settings";
let f=0;const check=(n:string,ok:boolean,d="")=>{console.log(`${ok?"PASS":"FAIL"}  ${n}${d?" ("+d+")":""}`);if(!ok)f++;};
const fresh=()=>{for(const k of Object.keys(store))delete store[k];const s=createInitialState();s.player.tutorialStep=7;if(s.player.lantern)s.player.lantern.taught=true;s.player.maxHp=50;s.player.hp=50;return s;};
// difficulty exact
check("4 tiers",DIFFICULTIES.length===4);
check("story multipliers",difficultyFor("story").damageTaken===0.5&&difficultyFor("story").damageDealt===1.25);
check("nightmare multipliers",difficultyFor("nightmare").damageTaken===2&&difficultyFor("nightmare").loot===2&&difficultyFor("nightmare").xp===2);
check("unknown difficulty defaults oathsworn",difficultyFor("junk").id==="oathsworn");
check("rules text prints multipliers",DIFFICULTY_RULES_TEXT.includes("×2")&&KINDLED_RULES_TEXT.includes("PARRY")===false&&KINDLED_RULES_TEXT.includes("Lantern Parry"));
{const s=fresh();setDifficulty(s,"story");const a=damagePlayer(s,10,null);check("story damage taken half",a===5&&s.player.hp===45,`${a}`);}
{const s=fresh();setDifficulty(s,"nightmare");const a=damagePlayer(s,10,null);check("nightmare damage taken double",a===20&&s.player.hp===30);}
{const s=fresh();setDifficulty(s,"ashen");const before=s.player.skills.attack.xp;addXp(s.player,"attack",100);check("ashen XP x1.5 (plus lore bonus>=150)",s.player.skills.attack.xp-before>=150,`${s.player.skills.attack.xp-before}`);}
// parry
{const s=fresh();check("arm parry",armParry(s));s.tick+=1;const boss:any={id:"b",name:"B",isBoss:true,isDead:false,currentHp:100,maxHp:100,tileX:1,tileY:1,frozenTicks:0};
 const a=damagePlayer(s,10,boss,"slam");check("parry negates+staggers+kindled",a===0&&s.player.hp===50&&boss.frozenTicks===3&&ensureKindled(s).kindledUntilTick>=s.tick);
 check("parry poise gain",boss.poise===25);}
{const s=fresh();armParry(s);s.tick+=3;check("parry window expires standard",damagePlayer(s,10,null)===10);}
{const s=fresh();armParry(s,true);s.tick+=3;check("wide parry window",damagePlayer(s,10,null)===0);}
// rally pool
{const s=fresh();damagePlayer(s,20,null);check("rally pool recorded",ensureKindled(s).rallyPool===20);}
// poise
check("poise pools",poisePoolFor(9)===12&&poisePoolFor(800)===120);
check("poise gain speed table",poiseGainFor(3,0)===4&&poiseGainFor(6,0)===12&&poiseGainFor(4,8,true)===16);
{const s=fresh();const boss:any={id:"b",name:"Snag",isBoss:true,isDead:false,currentHp:9,maxHp:9,tileX:1,tileY:1,frozenTicks:0};
 gainPoise(s,boss,6);const broke=gainPoise(s,boss,6);check("poise break kneels",broke&&boss.frozenTicks===4&&boss.poiseBreaks===1);}
// flask
check("flask formula",flaskHealFor(10)===5&&flaskHealFor(50)===20&&flaskMaxFor(0)===3&&flaskMaxFor(4)===4&&flaskMaxFor(9)===5);
{const s=fresh();s.player.hp=10;s.player.oathFlaskCharges=3;check("flask heals 40%",drinkOathFlask(s)&&s.player.hp===30&&s.player.oathFlaskCharges===2);
 check("flask cooldown no waste",!drinkOathFlask(s)&&s.player.oathFlaskCharges===2);
 s.tick+=3;s.player.hp=50;check("flask full HP no waste",!drinkOathFlask(s)&&s.player.oathFlaskCharges===2);
 refillOathFlask(s);check("flask refill",s.player.oathFlaskCharges===3);}
// save add-only + settings sanitize
{const s=fresh();setDifficulty(s,"ashen");s.player.oathFlaskCharges=1;saveGameState(s);
 const raw=Object.values(store).join("");check("save has difficulty+flask, no kindled runtime",raw.includes('"difficulty":"ashen"')&&raw.includes('"oathFlaskCharges":1')&&!raw.includes("rallyPool"));}
check("settings sanitize difficulty/parry/haptics",sanitizeSettings({difficulty:"junk",parryWindow:"wide",haptics:false}).difficulty==="oathsworn"&&sanitizeSettings({parryWindow:"wide"}).parryWindow==="wide"&&sanitizeSettings({haptics:false}).haptics===false);
console.log(f?`\n${f} FAILURES`:"\nALL PASS");process.exit(f?1:0);
