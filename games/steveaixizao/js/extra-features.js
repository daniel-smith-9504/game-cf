
const DEFAULT_EXTRAS=Object.freeze({extraAxe:false,extraWater:false,extraDirt:false,creativeMode:false});
const EXTRA_STORAGE_KEY='croco-extra-features-v1';
function normalizeExtras(value={}){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('额外功能设置无效');const result={};for(const key of Object.keys(DEFAULT_EXTRAS)){const v=value[key]??false;if(typeof v!=='boolean')throw Error('额外功能开关必须为布尔值');result[key]=v;}return result;}
function loadExtras(storage){try{return normalizeExtras(JSON.parse(storage.getItem(EXTRA_STORAGE_KEY)||'{}'));}catch{return{...DEFAULT_EXTRAS};}}
function saveExtras(storage,value){try{storage.setItem(EXTRA_STORAGE_KEY,JSON.stringify(normalizeExtras(value)));return true;}catch{return false;}}
function configureExtras(world,value){
 const next=normalizeExtras(value),inventory=world.testInventoryBackup??world.inventory;world.extraStock??={};
 for(const[id,key,count]of[['axe','extraAxe',1],['diamond_pickaxe','extraAxe',1],['water_bucket','extraWater',1],['dirt','extraDirt',5]]){const pool=world.extraStock[id]??={remaining:count,enabled:false};if(pool.enabled!==next[key]&&inventory[id]!==-1)inventory[id]=Math.max(0,inventory[id]+(next[key]?pool.remaining:-pool.remaining));pool.enabled=next[key];}
 world.extras=next;return next;
}
function spendWorldItem(world,id){if(!hasItem(world.inventory,id))return false;const pool=world.extraStock?.[id];if(pool?.enabled&&world.inventory[id]>0&&pool.remaining>0)pool.remaining--;return consumeItem(world.inventory,id);}
