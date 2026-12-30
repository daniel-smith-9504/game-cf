

// Shared authoring contract and runtime rules. -1 means unlimited; zero means absent.
const ITEM_DEFS=[
 {id:'shovel',name:'铲子',icon:'iron_shovel',kind:'tool',hint:'挖泥土和草方块'},
 {id:'axe',name:'铁斧',icon:'iron_axe',kind:'tool',hint:'挖木块'},
 {id:'pickaxe',name:'铁镐',icon:'iron_pickaxe',kind:'tool',hint:'可挖石头和圆石'},
 {id:'diamond_pickaxe',name:'钻石镐',icon:'diamond_pickaxe',kind:'tool',hint:'还可挖黑曜石'},
 {id:'wood',name:'木块',icon:'icon_wood',kind:'block',tile:2,hint:'搭建平台、支撑和挡板'},
 {id:'stone',name:'石块',icon:'icon_stone',kind:'block',tile:3,hint:'搭建平台、改变水路'},
 {id:'dirt',name:'泥土块',icon:'dirt',kind:'block',tile:1,hint:'可放置，也可用铲子挖开'},
 {id:'cobble',name:'圆石',icon:'cobblestone',kind:'block',tile:9,hint:'可堆叠的平台方块'},
 {id:'obsidian',name:'黑曜石',icon:'icon_obsidian',kind:'block',tile:4,hint:'耐爆挡板，钻石镐可挖'},
 {id:'anvil',name:'铁砧',icon:'anvil',kind:'block',tile:ANVIL,hint:'失去支撑会下坠并砸开水面'},
 {id:'tnt',name:'炸药',icon:'icon_tnt',kind:'block',tile:5,hint:'靠岩浆、火焰或拉杆点燃'},
 {id:'water_bucket',name:'水桶',icon:'icon_water',kind:'bucket',liquid:'water',hint:'倒出一格有限清水'},
 {id:'lava_bucket',name:'岩浆桶',icon:'icon_lava',kind:'bucket',liquid:'lava',hint:'倒出一格有限岩浆'},
 {id:'poison_bucket',name:'毒水桶',icon:'bucket_water',kind:'bucket',liquid:'poison',hint:'倒出一格毒水，会污染接触的清水'},
 {id:'lever',name:'拉杆',icon:'icon_lever',kind:'lever',hint:'安装到实体方块，点按持续供电'},
 {id:'redstone_block',name:'红石块',icon:'rs_redstone_block',kind:'block',tile:REDSTONE_BLOCK,hint:'持续给四邻供电'},
 {id:'redstone',name:'红石粉',icon:'rs_redstone',kind:'redstone',device:'wire',hint:'相邻连线，信号最多传递15格'},
 {id:'button',name:'石按钮',icon:'stone',kind:'redstone',device:'button',hint:'安装到实体方块，点按输出1秒脉冲'},
 {id:'piston',name:'活塞',icon:'rs_piston_top',kind:'redstone',device:'piston',hint:'通电推方块，断电缩回；Q旋转朝向'},
 {id:'sticky_piston',name:'黏性活塞',icon:'rs_piston_top_sticky',kind:'redstone',device:'sticky_piston',hint:'断电拉回前方一块；Q旋转朝向'},
 {id:'super_piston',name:'超级活塞',icon:'rs_piston_top',kind:'redstone',device:'super_piston',hint:'5倍推水，最多推5块、伸出5格；铁砧额外击飞8格；Q旋转朝向'},
 {id:'redstone_lamp',name:'红石灯',icon:'rs_redstone_lamp_on',kind:'redstone',device:'lamp',hint:'接到信号时点亮'}
];
function defaultLoadout(){return{shovel:-1,axe:0,pickaxe:0,diamond_pickaxe:0,wood:0,stone:0,dirt:0,cobble:0,obsidian:0,anvil:0,tnt:0,water_bucket:0,lava_bucket:0,poison_bucket:0,lever:0,redstone_block:0,redstone:0,button:0,piston:0,sticky_piston:0,super_piston:0,redstone_lamp:0};}
function normalizeLoadout(input){if(input===undefined)return defaultLoadout();if(!input||typeof input!=='object'||Array.isArray(input))throw Error('玩家道具配给无效');const valid=new Set(ITEM_DEFS.map(d=>d.id));for(const id of Object.keys(input))if(!valid.has(id))throw Error('未知道具：'+id);const result={};for(const def of ITEM_DEFS){const value=input[def.id]??0;if(!Number.isInteger(value)||value< -1||value>9999)throw Error(def.name+'的数量/耐久必须是-1到9999的整数');result[def.id]=value;}return result;}
const hasItem=(inventory,id)=>inventory[id]===-1||inventory[id]>0;
function consumeItem(inventory,id){if(!hasItem(inventory,id))return false;if(inventory[id]>0)inventory[id]--;return true;}
function setUnlimitedInventory(world,enabled){
 if(enabled){world.testInventoryBackup??=world.inventory;world.inventory=Object.fromEntries(ITEM_DEFS.map(d=>[d.id,-1]));}
 else if(world.testInventoryBackup){world.inventory=world.testInventoryBackup;delete world.testInventoryBackup;}
}
function canMine(tool,tile){if(tool==='shovel')return tile===1||tile===7;if(tool==='axe')return tile===2;if(tool==='pickaxe')return[1,3,7,9,10,11,13,14,15,REDSTONE_BLOCK,ANVIL,SUPER_PISTON].includes(tile);if(tool==='diamond_pickaxe')return[1,3,4,7,9,10,11,13,14,15,REDSTONE_BLOCK,ANVIL,SUPER_PISTON].includes(tile);return false;}

