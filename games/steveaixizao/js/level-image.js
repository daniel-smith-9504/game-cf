
// VBI1 images transport binary map envelopes in independently corrected QR symbols.
// Each image is self-identifying; map CRC and bounded assembly reject mixed/damaged sets.
const LEVEL_IMAGE_PART_BYTES=900,LEVEL_IMAGE_MAX_BYTES=262149;
const LEVEL_IMAGE_SHARE_NAME_MAX=48;
function normalizeLevelImageShareName(value){return Array.from(String(value??'').replace(/[\r\n\t]+/g,' ').replace(/\s{2,}/g,' ').trim()).slice(0,LEVEL_IMAGE_SHARE_NAME_MAX).join('');}
const IMAGE_PACKET_HEADER=24;
function levelImageCRC(bytes){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let n=0;n<8;n++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;}
function levelImagePackets(bytes){
 if(!(bytes instanceof Uint8Array)||!bytes.length||bytes.length>LEVEL_IMAGE_MAX_BYTES)throw Error('关卡图片数据大小无效');
 const count=Math.ceil(bytes.length/LEVEL_IMAGE_PART_BYTES),checksum=levelImageCRC(bytes),packets=[];
 for(let index=0;index<count;index++){
  const body=bytes.subarray(index*LEVEL_IMAGE_PART_BYTES,(index+1)*LEVEL_IMAGE_PART_BYTES),packet=new Uint8Array(IMAGE_PACKET_HEADER+body.length),v=new DataView(packet.buffer);
  packet.set([86,66,73,49,1,0]);v.setUint16(6,index);v.setUint16(8,count);v.setUint32(10,bytes.length);v.setUint32(14,checksum);v.setUint32(18,levelImageCRC(body));v.setUint16(22,body.length);packet.set(body,IMAGE_PACKET_HEADER);packets.push(packet);
 }
 return packets;
}
function parseLevelImagePacket(input){
 const bytes=Uint8Array.from(input),v=new DataView(bytes.buffer);
 if(bytes.length<IMAGE_PACKET_HEADER||bytes[0]!==86||bytes[1]!==66||bytes[2]!==73||bytes[3]!==49||bytes[4]!==1||bytes[5]!==0)throw Error('不是本游戏的关卡分享图片');
 const index=v.getUint16(6),total=v.getUint16(8),length=v.getUint32(10),crc=v.getUint32(14),size=v.getUint16(22),body=bytes.slice(IMAGE_PACKET_HEADER);
 if(!length||length>LEVEL_IMAGE_MAX_BYTES||total!==Math.ceil(length/LEVEL_IMAGE_PART_BYTES)||index>=total||size!==body.length||size!==Math.min(LEVEL_IMAGE_PART_BYTES,length-index*LEVEL_IMAGE_PART_BYTES)||levelImageCRC(body)!==v.getUint32(18))throw Error('图片数据损坏，请重新截图或发送原图');
 return{index,total,length,crc,body,key:length+':'+crc};
}
class LevelImageReceiver{
 constructor(){this.clear();}
 clear(){this.key=null;this.parts=new Map;this.total=0;this.length=0;this.crc=0;this.data=null;}
 progress(){return{received:this.parts.size,total:this.total,missing:Array.from({length:this.total},(_,i)=>i).filter(i=>!this.parts.has(i)).map(i=>i+1)};}
 add(packets){
  const records=packets.map(parseLevelImagePacket);if(!records.length)throw Error('图片中没有可识别的关卡编码');
  const first=records[0],key=this.key||first.key,staged=new Map(this.parts);
  for(const r of records){if(r.key!==key||r.total!==first.total)throw Error('图片来自不同关卡，请先清空已收集图片');const old=staged.get(r.index);if(old&&(old.length!==r.body.length||old.some((b,i)=>b!==r.body[i])))throw Error('图片编号重复但内容不同');staged.set(r.index,r.body);}
  let data=null;
  if(staged.size===first.total){data=new Uint8Array(first.length);for(const[i,body]of staged)data.set(body,i*LEVEL_IMAGE_PART_BYTES);if(levelImageCRC(data)!==first.crc)throw Error('关卡图片整体校验失败，请重新发送');}
  this.key=key;this.parts=staged;this.total=first.total;this.length=first.length;this.crc=first.crc;this.data=data;
  return{...this.progress(),data};
 }
}
async function prepareLevelImages(map){const bytes=await encodeLevelImageData(map);return{map,packets:levelImagePackets(bytes),bytes:bytes.length};}
function levelImageQR(packet,factory=globalThis.qrcode,version=0){
 if(!factory)throw Error('图片编码模块未加载');const qr=factory(version,'M');let binary='';for(const b of packet)binary+=String.fromCharCode(b);qr.addData(binary,'Byte');qr.make();return qr;
}
// Avatars are loaded with CORS before drawing so PNG remains available.
function loadLevelImageAvatar(url){
 if(!url||typeof Image==='undefined')return Promise.resolve(null);
 let address;try{address=new URL(url,globalThis.location?.href);if(address.protocol!=='https:')return Promise.resolve(null);}catch{return Promise.resolve(null);}
 return new Promise(resolve=>{
  const image=new Image;
  const finish=value=>{clearTimeout(timer);image.onload=image.onerror=null;resolve(value);};
  const timer=setTimeout(()=>finish(null),4000);
  image.crossOrigin='anonymous';image.referrerPolicy='no-referrer';
  image.onload=()=>finish(image);image.onerror=()=>finish(null);image.src=address.href;
 });
}
function renderLevelImage(prepared,index=0,canvas=document.createElement('canvas'),shareName='',avatar=null){
 const first=levelImageQR(prepared.packets[0]),modules=first.getModuleCount(),version=(modules-17)/4;
 const columns=Math.ceil(Math.sqrt(prepared.packets.length)),rows=Math.ceil(prepared.packets.length/columns);
 // Preserve five-module quiet zones and the twelve-module stride used by the reader.
 const stride=modules+12,wide=columns*stride+2;
 const name=normalizeLevelImageShareName(shareName)||'方块玩家',nameWidth=wide-18;
 const header=14,tall=rows*stride+header+2;
 const preferredScale=Math.max(4,Math.ceil(600/wide));
 const scale=Math.max(1,Math.min(preferredScale,Math.floor(Math.sqrt(20000000/(wide*tall)))));
 canvas.width=wide*scale;canvas.height=tall*scale;
 const ctx=canvas.getContext('2d');
 const rect=(color,x,y,w,h)=>{ctx.fillStyle=color;ctx.fillRect(x*scale,y*scale,w*scale,h*scale);};
 rect('#353b38',0,0,wide,tall);
 rect('#a1aca0',0,0,wide,1);rect('#202724',0,tall-1,wide,1);
 rect('#53664e',1,1,wide-2,header-1);
 // Player avatar and nickname share one compact row above the QR sheet.
 rect('#242a29',2,2,11,11);
 if(avatar){
  const width=avatar.naturalWidth||avatar.width,height=avatar.naturalHeight||avatar.height,side=Math.min(width,height);
  ctx.drawImage(avatar,(width-side)/2,(height-side)/2,side,side,2*scale,2*scale,11*scale,11*scale);
 }else{
  // A Bilibili-style profile placeholder is used until the player's avatar loads.
  rect('#e77b9e',2,2,11,11);rect('#ffffff',3.5,5,8,6);rect('#e77b9e',4.5,6,6,4);
  rect('#ffffff',5,7,1,2);rect('#ffffff',9,7,1,2);
  rect('#ffffff',5,3,1,2);rect('#ffffff',9,3,1,2);
 }
 ctx.font=(5.5*scale)+'px "MC Unifont UI","Microsoft YaHei",sans-serif';
 const namePixels=ctx.measureText?ctx.measureText(name).width:Array.from(name).length*5.5*scale;
 const nameSize=5.5*scale*Math.min(1,nameWidth*scale/Math.max(1,namePixels));
 ctx.font=nameSize+'px "MC Unifont UI","Microsoft YaHei",sans-serif';
 ctx.fillStyle='#ffffff';
 ctx.textBaseline='middle';ctx.fillText(name,16*scale,9*scale,nameWidth*scale);ctx.textBaseline='alphabetic';
 ctx.font=(3.3*scale)+'px "MC Unifont UI","Microsoft YaHei",sans-serif';
 ctx.fillStyle='#d3decf';ctx.fillText('史蒂夫爱洗澡',(wide-23)*scale,4.5*scale,21*scale);
 for(let part=0;part<prepared.packets.length;part++){
  const qr=levelImageQR(prepared.packets[part],globalThis.qrcode,version);
  const left=7+(part%columns)*stride,top=header+7+Math.floor(part/columns)*stride;
  rect('#a1aca0',left-6,top-6,modules+12,modules+12);
  rect('#f4f4ee',left-5,top-5,modules+10,modules+10);
  ctx.fillStyle='#000000';
  for(let y=0;y<modules;y++)for(let x=0;x<modules;x++)if(qr.isDark(y,x))ctx.fillRect((left+x)*scale,(top+y)*scale,scale,scale);
 }
 canvas.dataset.total='1';canvas.dataset.blocks=String(prepared.packets.length);return canvas;
}
function levelImageCards(data,width,height){
 const w=Math.ceil(width/2),h=Math.ceil(height/2),labels=new Uint8Array(w*h),candidates=[],queue=new Int32Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(Math.min(height-1,y*2)*width+Math.min(width-1,x*2))*4;labels[y*w+x]=data[i]>235&&data[i+1]>235&&data[i+2]>235?1:0;}
 for(let index=0;index<labels.length;index++){
  if(!labels[index])continue;labels[index]=0;let count=1,left=w,right=0,top=h,bottom=0;queue[0]=index;
  for(let cursor=0;cursor<count;cursor++){const i=queue[cursor],x=i%w,y=Math.floor(i/w);left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);for(const j of [x?i-1:-1,x<w-1?i+1:-1,y?i-w:-1,y<h-1?i+w:-1])if(j>=0&&labels[j]){labels[j]=0;queue[count++]=j;}}
  const bw=(right-left+1)*2,bh=(bottom-top+1)*2;
  if(bw<120||bh<120||Math.abs(bw/bh-1)>.025||count<300)continue;
  // Require all four paper edges, excluding the rounded-off screenshot pixels.
  let white=0,total=0;for(let t=.05;t<.96;t+=.05)for(const [x,y]of [[left+(right-left)*t,top+1],[left+(right-left)*t,bottom-1],[left+1,top+(bottom-top)*t],[right-1,top+(bottom-top)*t]]){const i=(Math.round(y)*2*width+Math.round(x)*2)*4;white+=data[i]>235&&data[i+1]>235&&data[i+2]>235?1:0;total++;}
  if(white/total>.95)candidates.push({x:left*2,y:top*2,width:bw,height:bh});
 }
 return candidates.sort((a,b)=>b.width*b.height-a.width*a.height).slice(0,292);
}
function scanLevelImagePixels(data,width,height,reader=globalThis.jsQR){
 if(!reader)throw Error('图片识别模块未加载');if(width<32||height<32||width*height>24000000||data.length!==width*height*4)throw Error('图片尺寸无效');
 const cards=levelImageCards(data,width,height),cardPackets=[],cardSeen=new Set;
 // Full binary packets use version 25 (117 modules). Sample their centers using
 // the paper boundaries, which survive scaling/JPEG without colored anchors.
 for(const card of cards){
  // Half-resolution paper detection can shift a scaled/rotated edge by a pixel.
  // Retry neighboring sample centers only when the first QR decode fails.
  for(const [offsetX,offsetY]of [[0,0],[.5,0],[0,.5],[.5,.5],[-.5,0],[0,-.5],[-.5,-.5]]){
   const side=375,sample=new Uint8ClampedArray(side*side*4).fill(255);
   for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const sx=Math.max(0,Math.min(width-1,Math.floor(card.x-.5+offsetX+(1+Math.floor(x/3)+.5)*card.width/127)));
    const sy=Math.max(0,Math.min(height-1,Math.floor(card.y-.5+offsetY+(1+Math.floor(y/3)+.5)*card.height/127)));
    sample.set(data.subarray((sy*width+sx)*4,(sy*width+sx)*4+4),(y*side+x)*4);
   }
   const code=reader(sample,side,side,{inversionAttempts:'attemptBoth'});if(!code)continue;
   try{
    const bytes=Uint8Array.from(code.binaryData),part=parseLevelImagePacket(bytes),key=part.key+':'+part.index;
    if(!cardSeen.has(key)){cardSeen.add(key);cardPackets.push(bytes);}
    if(cardPackets.filter(b=>parseLevelImagePacket(b).key===part.key).length===part.total)return cardPackets;
    break;
   }catch{}
  }
 }
 const packets=cardPackets,seen=cardSeen;
 const extract=(pixels,w,h,limit,originX=0,originY=0)=>{
  for(let attempt=0;attempt<limit;attempt++){
   const result=reader(pixels,w,h,{inversionAttempts:'attemptBoth'});if(!result)break;
   try{const bytes=Uint8Array.from(result.binaryData),part=parseLevelImagePacket(bytes),key=part.key+':'+part.index;if(!seen.has(key)){seen.add(key);packets.push(bytes);}
    if(part.total>1){
     const modules=result.version*4+17,stride=modules+12,columns=Math.ceil(Math.sqrt(part.total)),localOrigin=result.location.topLeftCorner,origin={x:localOrigin.x+originX,y:localOrigin.y+originY},ux={x:(result.location.topRightCorner.x-localOrigin.x)/modules,y:(result.location.topRightCorner.y-localOrigin.y)/modules},uy={x:(result.location.bottomLeftCorner.x-localOrigin.x)/modules,y:(result.location.bottomLeftCorner.y-localOrigin.y)/modules},side=(modules+8)*3;
     for(let index=0;index<part.total;index++){
      if(seen.has(part.key+':'+index))continue;const dx=(index%columns-part.index%columns)*stride,dy=(Math.floor(index/columns)-Math.floor(part.index/columns))*stride,sample=new Uint8ClampedArray(side*side*4).fill(255);
      for(let y=0;y<side;y++)for(let x=0;x<side;x++){const mx=dx+Math.floor(x/3)-4+.5,my=dy+Math.floor(y/3)-4+.5,sx=Math.floor(origin.x+ux.x*mx+uy.x*my),sy=Math.floor(origin.y+ux.y*mx+uy.y*my);if(sx>=0&&sx<width&&sy>=0&&sy<height)sample.set(data.subarray((sy*width+sx)*4,(sy*width+sx)*4+4),(y*side+x)*4);}
      const other=reader(sample,side,side,{inversionAttempts:'attemptBoth'});if(!other)continue;try{const record=parseLevelImagePacket(other.binaryData),identity=record.key+':'+record.index;if(record.key===part.key&&!seen.has(identity)){seen.add(identity);packets.push(Uint8Array.from(other.binaryData));}}catch{}
     }
    }
    if(packets.filter(b=>parseLevelImagePacket(b).key===part.key).length===part.total)break;
   }catch{}
   const points=[result.location.topLeftCorner,result.location.topRightCorner,result.location.bottomLeftCorner,result.location.bottomRightCorner],x0=Math.max(0,Math.floor(Math.min(...points.map(p=>p.x)))-3),x1=Math.min(w,Math.ceil(Math.max(...points.map(p=>p.x)))+3),y0=Math.max(0,Math.floor(Math.min(...points.map(p=>p.y)))-3),y1=Math.min(h,Math.ceil(Math.max(...points.map(p=>p.y)))+3);
   for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++)pixels.fill(255,(y*w+x)*4,(y*w+x)*4+4);
  }
 };
 const working=new Uint8ClampedArray(data);extract(working,width,height,24);
 if(!packets.length||(packets.length===1&&parseLevelImagePacket(packets[0]).total>1&&(width>height*1.25||height>width*1.8))){
  // Several adjacent codes can confuse finder-pattern selection. Inspect overlapping
  // halves independently, so a screenshot containing two cards still works.
  for(const [x0,y0,x1,y1]of [[0,0,Math.ceil(width*.58),height],[Math.floor(width*.42),0,width,height],[0,0,width,Math.ceil(height*.58)],[0,Math.floor(height*.42),width,height]]){
   const w=x1-x0,h=y1-y0,pixels=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)pixels.set(working.subarray(((y+y0)*width+x0)*4,((y+y0)*width+x1)*4),y*w*4);extract(pixels,w,h,12,x0,y0);for(let y=0;y<h;y++)working.set(pixels.subarray(y*w*4,(y+1)*w*4),((y+y0)*width+x0)*4);
  }
 }
 if(!packets.length){
  // Find one complete top-left tile in a dense sheet, then use its finder geometry
  // to read every other tile from the original image at the correct scale.
  for(let divisions=2;divisions<=18&&!packets.length;divisions++){
   for(const aspect of [1.15,1.25,1.3,1.35,1.4,1.5]){const w=Math.min(width,Math.ceil(width/divisions*1.04)),h=Math.min(height,Math.ceil(w*aspect)),pixels=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)pixels.set(data.subarray(y*width*4,(y*width+w)*4),y*w*4);extract(pixels,w,h,4);if(packets.length)break;}
  }
 }
 if(!packets.length)throw Error('未识别到关卡图片。请保留完整黑白码和白边，或选择更清晰的截图');return packets;
}
async function readLevelImage(file){
 if(!file||file.size>24000000||!/^image\/(png|jpeg|webp|bmp)$/.test(file.type))throw Error('请选择PNG、JPG或WebP关卡图片（24MB以内）');
 let bytes;try{bytes=await file.arrayBuffer();}catch{throw Error('无法读取图片文件，请重新选择或保存图片后再试');}if(bytes.byteLength<16)throw Error('图片文件为空或已损坏，请重新选择');
 const blob=new Blob([bytes],{type:file.type}),source=await new Promise((resolve,reject)=>{const reader=new FileReader;reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(Error('无法读取图片文件'));reader.readAsDataURL(blob);}),image=new Image;
 image.src=source;try{await image.decode();}catch{throw Error('图片内容无法打开，请重新选择PNG或JPG原图');}
 const {naturalWidth:width,naturalHeight:height}=image;if(width>8192||height>8192||width*height>24000000)throw Error('图片过大，请选择完整关卡图片');const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);return scanLevelImagePixels(ctx.getImageData(0,0,width,height).data,width,height);
}
async function levelImageMap(data){return decodeLevelImageData(data);}
function levelImageBlob(canvas){return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(Error('无法生成图片')),'image/png'));}
function saveLevelImage(prepared,index,shareName='',avatar=null){
 const canvas=renderLevelImage(prepared,index,undefined,shareName,avatar);
 return downloadLevelImage(canvas.toDataURL('image/png'));
}
function downloadLevelImage(dataURL){
 if(typeof dataURL!=='string'||!dataURL.startsWith('data:image/png;base64,'))throw Error('保存的图片数据无效');
 const link=document.createElement('a');
 link.href=dataURL;link.download='史蒂夫爱洗澡.png';link.rel='noopener';
 document.body.append(link);link.click();link.remove();
 return dataURL;
}
