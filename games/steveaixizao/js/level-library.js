

const LEVEL_LIBRARY_KEY='croco-published-levels-v1';
function validateLibrary(data){
 if(!data||data.format!=='croco-level-library'||data.version!==1||!Array.isArray(data.entries)||data.entries.length>64)throw Error('关卡库格式无效');
 const used=new Set;const result={format:'croco-level-library',version:1,entries:data.entries.map(e=>{if(!e||!Number.isInteger(e.id)||e.id<0||e.id>1023||used.has(e.id)||!Number.isFinite(e.updatedAt))throw Error('关卡编号无效或重复');used.add(e.id);return{id:e.id,updatedAt:e.updatedAt,map:validateMap(e.map)};})};if(data.order!==undefined){if(!Array.isArray(data.order)||!data.order.length||data.order.length>64||new Set(data.order).size!==data.order.length||data.order.some(id=>!Number.isInteger(id)||id<0||id>1023||(!used.has(id)&&id>2))||!Number.isFinite(data.orderUpdatedAt))throw Error('关卡顺序无效');result.order=[...data.order];result.orderUpdatedAt=data.orderUpdatedAt;}if(data.watermark!==undefined){if(!Number.isFinite(data.watermarkUpdatedAt)||data.watermarkUpdatedAt<0)throw Error('水印保存时间无效');result.watermark=normalizeWatermark(data.watermark);result.watermarkUpdatedAt=data.watermarkUpdatedAt;}return result;
}
function mergeLibraries(base,incoming){const a=validateLibrary(base),b=validateLibrary(incoming),entries=new Map(a.entries.map(e=>[e.id,e]));for(const e of b.entries)if(!entries.has(e.id)||entries.get(e.id).updatedAt<e.updatedAt)entries.set(e.id,e);const chosen=(b.orderUpdatedAt||0)>(a.orderUpdatedAt||0)?b:a;const next={format:a.format,version:1,entries:[...entries.values()].sort((x,y)=>x.id-y.id)};if(chosen.order){next.order=[...chosen.order];next.orderUpdatedAt=chosen.orderUpdatedAt;for(const e of next.entries)if(e.updatedAt>next.orderUpdatedAt&&!next.order.includes(e.id))next.order.push(e.id);}const watermarkSource=(b.watermarkUpdatedAt??-1)>(a.watermarkUpdatedAt??-1)?b:a;if(watermarkSource.watermark){next.watermark=watermarkSource.watermark;next.watermarkUpdatedAt=watermarkSource.watermarkUpdatedAt;}return validateLibrary(next);}
class LevelLibrary{
 constructor(storage,embedded={format:'croco-level-library',version:1,entries:[]}){this.storage=storage;this.data=validateLibrary(embedded);this.loadError=null;try{const raw=storage.getItem(LEVEL_LIBRARY_KEY);if(raw){const saved=validateLibrary(JSON.parse(raw));this.data=mergeLibraries(this.data,saved);}}catch(e){this.loadError=e.message;}}
 get(id){const entry=this.data.entries.find(e=>e.id===id);return entry?structuredClone(entry.map):null;}
 ids(){return this.data.order?[...this.data.order]:[...new Set([0,1,2,...this.data.entries.map(e=>e.id)])].sort((a,b)=>a-b);}
 arrange(order){const current=this.ids();if(!Array.isArray(order)||!order.length||new Set(order).size!==order.length||order.some(id=>!current.includes(id)))throw Error('关卡顺序无效');const next=validateLibrary({...this.data,order,orderUpdatedAt:Math.max(Date.now(),(this.data.orderUpdatedAt||0)+1,...this.data.entries.map(e=>e.updatedAt+1))});this.storage.setItem(LEVEL_LIBRARY_KEY,JSON.stringify(next));this.data=next;}
 nextId(){return Math.max(2,...this.data.entries.map(e=>e.id))+1;}
 save(map,id=this.nextId()){
  const clean=validateMap(map),entry={id,updatedAt:Math.max(Date.now(),...this.data.entries.map(e=>e.updatedAt+1)),map:clean},entries=this.data.entries.filter(e=>e.id!==id);entries.push(entry);const next=validateLibrary({...this.data,entries,...(this.data.order&&!this.data.order.includes(id)?{order:[...this.data.order,id],orderUpdatedAt:entry.updatedAt}: {})});
  // Persist before publishing the new in-memory catalog: quota/errors cannot claim a save.
  this.storage.setItem(LEVEL_LIBRARY_KEY,JSON.stringify(next));this.data=next;return structuredClone(entry);
 }
 export(){return structuredClone(this.data);}
}
function portableGameHTML(shell,styles,code,catalog){const endTag='<'+ '/script>',data=JSON.stringify(validateLibrary(catalog)).replace(/</g,'\\u003c');return shell.replace('<!-- LEVEL_LIBRARY -->',()=>'<script id="authored-levels" type="application/json">'+data+endTag).replace('<!-- INLINE_CSS -->',()=>'<style>'+styles+'</style>').replace('<!-- INLINE_GAME -->',()=>'<script>'+code+endTag);}
function withEmbeddedLibrary(html,catalog){const data=JSON.stringify(validateLibrary(catalog)).replace(/</g,'\\u003c');return html.replace(/(<script id="authored-levels" type="application\/json">)[\s\S]*?(<\/script>)/,(_,open,end)=>open+data+end);}
