

const CREATIVE_STORAGE_KEY='croco-creative-levels-v1';
// All seeds are self-contained; field and enum order are part of the wire format.
// Flags 0/1 are original, 2/3 enhanced, 4/5 scaled, 6/7 arithmetic terrain.
// Bit 0 selects raw DEFLATE, bit 1 selects enhanced lossless coding.
const LEVEL_CODE_PREFIX='VB2.',MAX_LEVEL_CODE_LENGTH=350000,MAX_SEED_BYTES=262144;
const DENSE_CODE_PREFIX='VB3.';
// 32768 visible BMP letters: CJK Extension A, unified CJK and Hangul syllables.
// No combining marks, surrogates, whitespace or normalization-sensitive symbols.
function seedDenseSymbol(value){return String.fromCharCode(value<6592?0x3400+value:value<27584?0x4e00+value-6592:0xac00+value-27584);}
function seedDenseValue(symbol){const c=symbol.charCodeAt(0);if(c>=0x3400&&c<=0x4dbf)return c-0x3400;if(c>=0x4e00&&c<=0x9fff)return c-0x4e00+6592;if(c>=0xac00&&c<=0xc03f)return c-0xac00+27584;throw Error('种子字符无效');}
function seedDenseEncode(bytes){
 let bits=0,count=0,text=DENSE_CODE_PREFIX;
 for(const byte of bytes){bits=(bits<<8)|byte;count+=8;if(count>=15){count-=15;text+=seedDenseSymbol(bits>>>count);bits&=(1<<count)-1;}}
 if(count)text+=seedDenseSymbol(bits<<(15-count));return text+String.fromCharCode(65+count);
}
function seedDenseDecode(text){
 const tail=text.charCodeAt(text.length-1)-65,body=text.slice(0,-1);if(tail<0||tail>14||!body.length)throw Error('种子结尾无效');
 const length=body.length*15-(tail?15-tail:0);if(length%8||length/8>MAX_SEED_BYTES+5)throw Error('种子长度无效');
 const bytes=new Uint8Array(length/8);let bits=0,count=0,offset=0;
 for(const symbol of body){bits=(bits<<15)|seedDenseValue(symbol);count+=15;while(count>=8&&offset<bytes.length){count-=8;bytes[offset++]=(bits>>>count)&255;}bits&=(1<<count)-1;}
 if(offset!==bytes.length||bits)throw Error('种子末尾数据无效');return bytes;
}
// Frozen Unicode alphabet and block radix metadata are initialized lazily.
// All symbols occupy one UTF-16 code unit; supplementary-plane symbols cost two.
// Unicode 17.0; 50925 assigned, normalization-stable single-unit symbols.
const SEED_RADIX_RANGES="21-2d,2f-7e,a1-a7,a9,ab-ac,ae,b0-b1,b6-b7,bb,bf-131,134-13e,141-148,14a-17e,180-1c3,1cd-1f0,1f4-2af,2b9-2d7,2de-2df,2e5-2ff,370-373,375-377,37b-37d,37f,386,388-38a,38c,38e-3a1,3a3-3cf,3d7-3ef,3f3,3f6-3f8,3fa-482,48a-52f,531-556,559-586,588-58a,58d-58f,5be,5c0,5c3,5c6,5d0-5ea,5ef-5f4,606-60f,61b,61d-64a,660-66f,671-674,679-6d5,6de,6e5-6e6,6e9,6ee-70d,710,712-72f,74d-7a5,7b1,7c0-7ea,7f4-7fa,7fe-815,81a,824,828,830-83e,840-858,85e,860-86a,870-88f,8a0-8c9,904-939,93d,950,960-961,964-980,985-98c,98f-990,993-9a8,9aa-9b0,9b2,9b6-9b9,9bd,9ce,9e0-9e1,9e6-9fd,a05-a0a,a0f-a10,a13-a28,a2a-a30,a32,a35,a38-a39,a5c,a66-a6f,a72-a74,a76,a85-a8d,a8f-a91,a93-aa8,aaa-ab0,ab2-ab3,ab5-ab9,abd,ad0,ae0-ae1,ae6-af1,af9,b05-b0c,b0f-b10,b13-b28,b2a-b30,b32-b33,b35-b39,b3d,b5f-b61,b66-b77,b83,b85-b8a,b8e-b90,b92-b95,b99-b9a,b9c,b9e-b9f,ba3-ba4,ba8-baa,bae-bb9,bd0,be6-bfa,c05-c0c,c0e-c10,c12-c28,c2a-c39,c3d,c58-c5a,c5c-c5d,c60-c61,c66-c6f,c77-c80,c84-c8c,c8e-c90,c92-ca8,caa-cb3,cb5-cb9,cbd,cdc-cde,ce0-ce1,ce6-cef,cf1-cf2,d04-d0c,d0e-d10,d12-d3a,d3d,d4e-d4f,d54-d56,d58-d61,d66-d7f,d85-d96,d9a-db1,db3-dbb,dbd,dc0-dc6,de6-def,df4,e01-e30,e32,e3f-e46,e4f-e5b,e81-e82,e84,e86-e8a,e8c-ea3,ea5,ea7-eb0,eb2,ebd,ec0-ec4,ec6,ed0-ed9,ede-edf,f00-f0b,f0d-f17,f1a-f34,f36,f38,f3a-f3d,f40-f42,f44-f47,f49-f4c,f4e-f51,f53-f56,f58-f5b,f5d-f68,f6a-f6c,f85,f88-f8c,fbe-fc5,fc7-fcc,fce-fda,1000-102a,103f-1055,105a-105d,1061,1065-1066,106e-1070,1075-1081,108e,1090-1099,109e-10c5,10c7,10cd,10d0-10fb,10fd-10ff,1200-1248,124a-124d,1250-1256,1258,125a-125d,1260-1288,128a-128d,1290-12b0,12b2-12b5,12b8-12be,12c0,12c2-12c5,12c8-12d6,12d8-1310,1312-1315,1318-135a,1360-137c,1380-1399,13a0-13f5,13f8-13fd,1400-167f,1681-169c,16a0-16f8,1700-1711,171f-1731,1735-1736,1740-1751,1760-176c,176e-1770,1780-17b3,17d4-17dc,17e0-17e9,17f0-17f9,1800-180a,1810-1819,1820-1878,1880-1884,1887-18a8,18aa,18b0-18f5,1900-191e,1940,1944-196d,1970-1974,1980-19ab,19b0-19c9,19d0-19da,19de-1a16,1a1e-1a54,1a80-1a89,1a90-1a99,1aa0-1aad,1b05-1b33,1b45-1b4c,1b4e-1b6a,1b74-1b7f,1b83-1ba0,1bae-1be5,1bfc-1c23,1c3b-1c49,1c4d-1c8a,1c90-1cba,1cbd-1cc7,1cd3,1ce9-1cec,1cee-1cf3,1cf5-1cf6,1cfa,1d00-1d2b,1d2f,1d3b,1d4e,1d6b-1d77,1d79-1d9a,1e00-1e99,1e9c-1f15,1f18-1f1d,1f20-1f45,1f48-1f4d,1f50-1f57,1f59,1f5b,1f5d,1f5f-1f70,1f72,1f74,1f76,1f78,1f7a,1f7c,1f80-1fb4,1fb6-1fba,1fbc,1fc2-1fc4,1fc6-1fc8,1fca,1fcc,1fd0-1fd2,1fd6-1fda,1fe0-1fe2,1fe4-1fea,1fec,1ff2-1ff4,1ff6-1ff8,1ffa,1ffc,2010,2012-2016,2018-2023,2027,2030-2032,2035,2038-203b,203d,203f-2046,204a-2056,2058-205e,20a0-20a7,20a9-20c1,2104,2108,2114,2117-2118,211e-211f,2123,2125,2127,2129,212e,2132,213a,2141-2144,214a-214f,2180-2188,218a-218b,2190-222b,222e,2231-2328,232b-2429,2440-244a,24eb-27ff,2801-2a0b,2a0d-2a73,2a77-2adb,2add-2b73,2b76-2c7b,2c7e-2cee,2cf2-2cf3,2cf9-2d25,2d27,2d2d,2d30-2d67,2d70,2d80-2d96,2da0-2da6,2da8-2dae,2db0-2db6,2db8-2dbe,2dc0-2dc6,2dc8-2dce,2dd0-2dd6,2dd8-2dde,2e00-2e5d,2e80-2e99,2e9b-2e9e,2ea0-2ef2,2ff0-2fff,3001-3029,3030-3035,3037,303b-303f,3041-3096,309d-309e,30a0-30fe,3105-312f,3190-3191,31a0-31e5,31ef-31ff,3248-324f,327f,3400-a48c,a490-a4c6,a4d0-a62b,a640-a66e,a673,a67e-a69b,a6a0-a6ef,a6f2-a6f7,a700-a76f,a771-a7dc,a7f5-a7f7,a7fa-a801,a803-a805,a807-a80a,a80c-a822,a828-a82b,a830-a839,a840-a877,a882-a8b3,a8ce-a8d9,a8f2-a8fe,a900-a925,a92e-a946,a95f,a984-a9b2,a9c1-a9cd,a9cf-a9d9,a9de-a9e4,a9e6-a9fe,aa00-aa28,aa40-aa42,aa44-aa4b,aa50-aa59,aa5c-aa7a,aa7e-aaaf,aab1,aab5-aab6,aab9-aabd,aac0,aac2,aadb-aaea,aaf0-aaf4,ab01-ab06,ab09-ab0e,ab11-ab16,ab20-ab26,ab28-ab2e,ab30-ab5b,ab60-ab68,ab6a-ab6b,ab70-abe2,abeb,abf0-abf9,ac00-d7a3,fa0e-fa0f,fa11,fa13-fa14,fa1f,fa21,fa23-fa24,fa27-fa29,fbb2-fbd2,fd3e-fd4f,fd90-fd91,fdc8-fdcf,fdfd-fdff,fe45-fe46,fe73,fffc-fffd";
let seedRadixCache;
function seedRadixAlphabet(){
 if(seedRadixCache)return seedRadixCache;
 const symbols=[],indices=new Int32Array(65536).fill(-1);
 for(const range of SEED_RADIX_RANGES.split(',')){const [start,end=start]=range.split('-').map(n=>parseInt(n,16));for(let c=start;c<=end;c++){indices[c]=symbols.length;symbols.push(String.fromCharCode(c));}}
 const radix=BigInt(symbols.length),sizes=[0];
 for(let count=1;count<=256;count++){const limit=1n<<BigInt(count*8);let capacity=1n,digits=0;while(capacity<limit){capacity*=radix;digits++;}sizes.push(digits);}
 return seedRadixCache={symbols,indices,radix,sizes};
}
function seedRadixEncode(bytes){
 const {symbols,radix,sizes}=seedRadixAlphabet(),parts=[];
 for(let start=0;start<bytes.length;start+=256){const count=Math.min(256,bytes.length-start),digits=new Array(sizes[count]);let value=0n;for(let i=0;i<count;i++)value=(value<<8n)|BigInt(bytes[start+i]);for(let i=digits.length-1;i>=0;i--){digits[i]=symbols[Number(value%radix)];value/=radix;}parts.push(digits.join(''));}
 // The final symbol records the last block's byte count. The envelope CRC
 // provides identification and integrity without spending a text prefix.
 return parts.join('')+symbols[(bytes.length-1)%256];
}
function seedRadixDecode(text){
 const {indices,radix,sizes}=seedRadixAlphabet(),bodyLength=text.length-1,last=indices[text.charCodeAt(bodyLength)]+1;
 if(bodyLength<1||last<1||last>256)throw Error('种子结尾无效');
 const groups=Math.floor((bodyLength-1)/sizes[256]),remaining=bodyLength-groups*sizes[256],length=groups*256+last;
 if(remaining!==sizes[last]||length>MAX_SEED_BYTES+5)throw Error('种子长度无效');
 const bytes=new Uint8Array(length);let offset=0;
 for(let block=0;block<=groups;block++){const count=block===groups?last:256,digits=sizes[count];let value=0n;for(let i=0;i<digits;i++){const index=indices[text.charCodeAt(offset++)];if(index<0)throw Error('种子字符无效');value=value*radix+BigInt(index);}for(let i=count-1;i>=0;i--){bytes[block*256+i]=Number(value&255n);value>>=8n;}if(value)throw Error('种子区块数值超出范围');}
 return bytes;
}
const SEED_KINDS=['wire','button','piston','sticky_piston','lamp','super_piston'],SEED_DIRECTIONS=['right','up','left','down'];
const SEED_ITEMS=['shovel','axe','pickaxe','diamond_pickaxe','wood','stone','dirt','cobble','obsidian','anvil','tnt','water_bucket','lava_bucket','poison_bucket','lever','redstone_block','redstone','button','piston','sticky_piston','redstone_lamp','super_piston'];
const SEED_POTIONS=['fire_resistance','jump_boost'];
const SEED_STEPS=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
const seedCRC=bytes=>{let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;};
function seedWriter(compact=false){
 const bytes=[];
 const uint=value=>{do{const next=value%128;value=Math.floor(value/128);bytes.push(next|(value?128:0));}while(value);};
 const number=value=>{
  if(compact){for(const[scale,tag]of[[10,1],[100,2],[1000,3]]){const n=Math.round(value*scale);if(Number.isSafeInteger(n)&&n/scale===value){uint((n>=0?n*2:-n*2-1)*4+tag);return;}}}
  else if(Number.isSafeInteger(value*2)&&value>=0){uint(value*2+1);return;}
  uint(0);const data=new DataView(new ArrayBuffer(8));data.setFloat64(0,value,true);bytes.push(...new Uint8Array(data.buffer));
 };
 return{bytes,uint,number,sint:value=>uint(value>=0?value*2:-value*2-1)};
}
function seedReader(bytes,compact=false){
 let offset=0;
 const take=count=>{if(!Number.isSafeInteger(count)||count<0||offset+count>bytes.length)throw Error('种子内容不完整');const part=bytes.subarray(offset,offset+count);offset+=count;return part;};
 const uint=(max=0xffffffff)=>{let value=0,scale=1;for(let i=0;i<5;i++){const byte=take(1)[0];value+=(byte&127)*scale;if(!(byte&128)){if(value>max)throw Error('种子数值超出范围');return value;}scale*=128;}throw Error('种子数值无效');};
 const number=()=>{const n=uint();if(n){if(!compact)return(n-1)/2;const tag=n%4,q=Math.floor(n/4);if(!tag)throw Error('种子坐标类型无效');return(q%2?-(q+1)/2:q/2)/(tag===1?10:tag===2?100:1000);}const part=take(8);const n64=new DataView(part.buffer,part.byteOffset,8).getFloat64(0,true);if(!Number.isFinite(n64))throw Error('种子坐标无效');return n64;};
 return{take,uint,number,sint:max=>{const n=uint(max);return n%2?-(n+1)/2:n/2;},done:()=>offset===bytes.length};
}
// Structured terrain retains every cell while describing strokes and solid areas.
function seedStructuredTerrain(blocks,width,height,mode){
 const counts=new Uint32Array(19);for(const tile of blocks)counts[tile]++;let background=0;for(let i=1;i<counts.length;i++)if(counts[i]>counts[background])background=i;
 const groups=new Map,writer=seedWriter(),add=(tile,shape)=>{if(!groups.has(tile))groups.set(tile,[]);groups.get(tile).push(shape);};
 if(mode===4){
  const seen=new Uint8Array(blocks.length),inside=(x,y)=>x>=0&&y>=0&&x<width&&y<height;
  for(let start=0;start<blocks.length;start++){
   const tile=blocks[start];if(tile===background||seen[start])continue;const shape={start,runs:[]};add(tile,shape);seen[start]=1;let current=start,previous=-1;
   while(true){
    const x=current%width,y=Math.floor(current/width);let chosen=-1,next=-1,bestDegree=9;
    for(let dir=0;dir<8;dir++){
     const[dx,dy]=SEED_STEPS[dir],nx=x+dx,ny=y+dy,index=nx+ny*width;if(!inside(nx,ny)||seen[index]||blocks[index]!==tile)continue;
     if(dir===previous){chosen=dir;next=index;break;}
     let degree=0;for(const[ex,ey]of SEED_STEPS){const xx=nx+ex,yy=ny+ey;if(inside(xx,yy)&&!seen[xx+yy*width]&&blocks[xx+yy*width]===tile)degree++;}
     if(degree<bestDegree){chosen=dir;next=index;bestDegree=degree;}
    }
    if(chosen<0)break;const last=shape.runs.at(-1);if(last&&last[0]===chosen)last[1]++;else shape.runs.push([chosen,1]);seen[next]=1;current=next;previous=chosen;
   }
  }
 }else{
  const remaining=blocks.slice();
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
   const tile=remaining[y*width+x];if(tile===background||tile<0)continue;let w=1,h=1;while(x+w<width&&remaining[y*width+x+w]===tile)w++;
   outer:while(y+h<height){for(let xx=x;xx<x+w;xx++)if(remaining[(y+h)*width+xx]!==tile)break outer;h++;}
   for(let yy=y;yy<y+h;yy++)for(let xx=x;xx<x+w;xx++)remaining[yy*width+xx]=-1;add(tile,{start:x+y*width,w,h});
  }
 }
 writer.uint(background);writer.uint(groups.size);
 for(const[tile,shapes]of [...groups].sort((a,b)=>a[0]-b[0])){
  writer.uint(tile);writer.uint(shapes.length);let previous=0;
  if(mode===4){for(const shape of shapes){writer.uint(shape.start-previous);previous=shape.start+1;writer.uint(shape.runs.length);for(const[direction,length]of shape.runs)writer.uint((length-1)*8+direction);}}
  else{for(const shape of shapes){writer.uint(shape.start-previous);previous=shape.start+1;}for(const shape of shapes)writer.uint(shape.w-1);for(const shape of shapes)writer.uint(shape.h-1);}
 }
 return Uint8Array.from(writer.bytes);
}
function seedReadStructuredTerrain(bytes,width,height,mode,maxTile=17){
 const reader=seedReader(bytes),size=width*height,background=reader.uint(maxTile),blocks=new Array(size).fill(background),written=new Uint8Array(size),tiles=new Set;
 const put=(x,y,tile)=>{if(x<0||y<0||x>=width||y>=height)throw Error('种子笔画超出地图');const index=y*width+x;if(written[index])throw Error('种子地形重复');written[index]=1;blocks[index]=tile;};
 const layers=reader.uint(maxTile);for(let layer=0;layer<layers;layer++){
  const tile=reader.uint(maxTile);if(tile===background||tiles.has(tile))throw Error('种子地形图层重复');tiles.add(tile);const count=reader.uint(size);let previous=0;
  if(mode===4){
   for(let i=0;i<count;i++){
    const start=previous+reader.uint(size-1);if(start>=size)throw Error('种子笔画起点无效');previous=start+1;let x=start%width,y=Math.floor(start/width);put(x,y,tile);const runs=reader.uint(size-1);
    for(let j=0;j<runs;j++){const token=reader.uint(size*8-1),[dx,dy]=SEED_STEPS[token%8],length=Math.floor(token/8)+1;if(length>Math.max(width,height))throw Error('种子笔画过长');for(let k=0;k<length;k++){x+=dx;y+=dy;put(x,y,tile);}}
   }
  }else{
   const shapes=[];for(let i=0;i<count;i++){const start=previous+reader.uint(size-1);if(start>=size)throw Error('种子区域起点无效');previous=start+1;shapes.push({x:start%width,y:Math.floor(start/width)});}
   for(const shape of shapes)shape.w=reader.uint(width-1)+1;for(const shape of shapes)shape.h=reader.uint(height-1)+1;
   for(const shape of shapes){if(shape.x+shape.w>width||shape.y+shape.h>height)throw Error('种子区域超出地图');for(let y=shape.y;y<shape.y+shape.h;y++)for(let x=shape.x;x<shape.x+shape.w;x++)put(x,y,tile);}
  }
 }
 if(!reader.done())throw Error('种子地形含多余数据');return blocks;
}
function seedWriteDeltas(writer,values){let previous=0;for(const value of values){writer.sint(value-previous);previous=value;}}
function seedReadDeltas(reader,count,limit){const values=[];let previous=0;for(let i=0;i<count;i++){const value=previous+reader.sint(limit*2);if(value<0||value>=limit)throw Error('种子位置差分无效');values.push(value);previous=value;}return values;}
function seedWriteNumbers(writer,values,efficient=false){
 if(efficient){
  const choices=[];for(const [index,scale]of [1,2,10,100,1000].entries()){const ints=values.map(v=>Math.round(v*scale));if(!ints.every((v,i)=>Number.isSafeInteger(v)&&v/scale===values[i]))continue;const w=seedWriter(true);w.uint(index+1);seedWriteDeltas(w,ints);choices.push(w.bytes);}
  if(choices.length){writer.bytes.push(...choices.reduce((a,b)=>a.length<=b.length?a:b));return;}writer.uint(0);
 }
 const differences=values.map((value,i)=>value-(i?values[i-1]:0)),delta=differences.every((value,i)=>(i?values[i-1]:0)+value===values[i]);writer.uint(Number(delta));for(const value of delta?differences:values)writer.number(value);
}
function seedReadNumbers(reader,count,efficient=false){if(efficient){const tag=reader.uint(5);if(tag){const scale=[1,2,10,100,1000][tag-1];return seedReadDeltas(reader,count,128*scale+1).map(v=>v/scale);}}const delta=reader.uint(1),values=[];for(let i=0;i<count;i++){const value=reader.number()+(delta&&i?values[i-1]:0);if(!Number.isFinite(value))throw Error('种子坐标差分无效');values.push(value);}return values;}
function seedWritePositions(writer,map,rows){
 const choices=[0,1,2].map(style=>{const w=seedWriter(true);w.uint(style);if(style===2){seedWriteDeltas(w,rows.map(r=>r[0]));seedWriteDeltas(w,rows.map(r=>r[1]));}else seedWriteDeltas(w,rows.map(r=>style?r[0]*map.height+r[1]:r[1]*map.width+r[0]));return w.bytes;});writer.bytes.push(...choices.reduce((a,b)=>a.length<=b.length?a:b));
}
function seedReadPositions(reader,count,width,height){
 const style=reader.uint(2);if(style===2){const xs=seedReadDeltas(reader,count,width),ys=seedReadDeltas(reader,count,height);return xs.map((x,i)=>[x,ys[i]]);}return seedReadDeltas(reader,count,width*height).map(i=>style?[Math.floor(i/height),i%height]:[i%width,Math.floor(i/width)]);
}
function seedWriteSection(writer,map,kind,list,efficient=false){
 const cell=(x,y)=>y*map.width+x,{uint}=writer;
 if(kind<=3||kind===6){if(efficient)seedWritePositions(writer,map,list);else seedWriteDeltas(writer,list.map(r=>cell(r[0],r[1])));if(kind<=2)for(const r of list)uint(Math.round(r[2]*9));else if(kind===3)for(const r of list)uint(Number(r[2]));else{for(const r of list)uint(Math.round(r[2]*9));for(const r of list)uint(Math.round(r[3]*9));}}
 else if(kind===4){
  const bodies=[];map.blocks.forEach((tile,i)=>{if([10,11,13,18].includes(tile))bodies.push(i);});const index=new Map(bodies.map((value,i)=>[value,i])),inferred=list.every(r=>index.has(cell(r.x,r.y))),style=inferred?(list.every(r=>r.direction==='right')?0:1):2;uint(style);
  seedWriteDeltas(writer,list.map(r=>inferred?index.get(cell(r.x,r.y)):cell(r.x,r.y)));if(style===1)for(const r of list)uint(SEED_DIRECTIONS.indexOf(r.direction));else if(style===2)for(const r of list)uint(SEED_KINDS.indexOf(r.kind)*4+SEED_DIRECTIONS.indexOf(r.direction));
 }else if(kind===5){for(const r of list){uint(r[0]);uint(r[1]+1);}}
 else{seedWriteNumbers(writer,list.map(r=>r[0]),efficient);seedWriteNumbers(writer,list.map(r=>r[1]),efficient);if(kind===8&&map.version>=11)for(const r of list)uint(r[2]==='adult'?1:0);if(kind===9)for(const r of list)uint(SEED_POTIONS.indexOf(r[2]));}
}
function seedReadSection(reader,blocks,width,kind,count,version,efficient=false){
 const xy=cell=>[cell%width,Math.floor(cell/width)];
 if(kind<=3||kind===6){const rows=efficient?seedReadPositions(reader,count,width,blocks.length/width):seedReadDeltas(reader,count,blocks.length).map(xy);if(kind<=2)for(const row of rows)row.push(reader.uint(36)/9);else if(kind===3)for(const row of rows)row.push(!!reader.uint(1));else{for(const row of rows)row.push(reader.uint(blocks.length*9)/9);for(const row of rows)row.push(reader.uint(blocks.length*9)/9);}return rows;}
 if(kind===4){
  const style=reader.uint(2),bodies=[];if(style<2)blocks.forEach((tile,i)=>{if([10,11,13,18].includes(tile))bodies.push(i);});const indices=seedReadDeltas(reader,count,style<2?bodies.length:blocks.length),rows=indices.map(i=>{const cell=style<2?bodies[i]:i,[x,y]=xy(cell);return{x,y,kind:blocks[cell]===10?'piston':blocks[cell]===11?'sticky_piston':blocks[cell]===18?'super_piston':'lamp',direction:'right'};});
  if(style===1)for(const row of rows)row.direction=SEED_DIRECTIONS[reader.uint(3)];else if(style===2)for(const row of rows){const value=reader.uint(version>=13?23:19);row.kind=SEED_KINDS[Math.floor(value/4)];row.direction=SEED_DIRECTIONS[value%4];}return rows;
 }
 if(kind===5)return Array.from({length:count},()=>[reader.uint(SEED_ITEMS.length-1),reader.uint(10000)-1]);
 const xs=seedReadNumbers(reader,count,efficient),ys=seedReadNumbers(reader,count,efficient),rows=xs.map((x,i)=>[x,ys[i]]);if(kind===8&&version>=11)for(const row of rows)row.push(reader.uint(1)?'adult':'baby');if(kind===9)for(const row of rows)row.push(SEED_POTIONS[reader.uint(1)]);return rows;
}
function seedTerrain(blocks,width,height,mode,radix=18){
 if(mode>=6)return compileSeedTerrain(blocks,width,height,mode);
 if(mode>=4)return seedStructuredTerrain(blocks,width,height,mode);
 if(mode===0)return Uint8Array.from(blocks);
 const writer=seedWriter();
 if(mode===3){let bits=0,count=0;for(const tile of blocks){bits|=tile<<count;count+=5;while(count>=8){writer.bytes.push(bits&255);bits>>>=8;count-=8;}}if(count)writer.bytes.push(bits);}
 else{const value=i=>mode===2?blocks[(i%height)*width+Math.floor(i/height)]:blocks[i];let i=0;while(i<blocks.length){const tile=value(i);let end=i+1;while(end<blocks.length&&value(end)===tile)end++;writer.uint((end-i-1)*radix+tile);i=end;}}
 return Uint8Array.from(writer.bytes);
}
function seedPayload(map,mode,compact=false,efficient=false){
 const w=seedWriter(compact),{uint,number}=w,name=new TextEncoder().encode(JSON.stringify(map.name)),terrain=seedTerrain(map.blocks,map.width,map.height,mode,map.version>=13?19:18);
 uint(map.version);uint(map.width);uint(map.height);uint(name.length);w.bytes.push(...name);uint(mode);uint(terrain.length);w.bytes.push(...terrain);
 const cell=(x,y)=>y*map.width+x,lists=[map.water,map.lava,map.poison,map.levers,map.redstone,SEED_ITEMS.flatMap((id,index)=>map.loadout[id]?[[index,map.loadout[id]]]:[]),map.ice||[],map.snowGolems||[],map.zombies||[],map.potions||[]];
 let mask=0;lists.forEach((list,i)=>{if(list.length)mask|=1<<i;});uint(mask);
 for(let kind=0;kind<lists.length;kind++){
  const list=lists[kind];if(!list.length)continue;uint(list.length);
  if(compact){seedWriteSection(w,map,kind,list,efficient);continue;}
  for(const r of list){
   if(kind<=2){uint(cell(r[0],r[1]));uint(Math.round(r[2]*9));}
   else if(kind===3)uint(cell(r[0],r[1])*2+Number(r[2]));
   else if(kind===4)uint(cell(r.x,r.y)*(map.version>=13?24:20)+SEED_KINDS.indexOf(r.kind)*4+SEED_DIRECTIONS.indexOf(r.direction));
   else if(kind===5){uint(r[0]);uint(r[1]+1);}
   else if(kind===6){uint(cell(r[0],r[1]));uint(Math.round(r[2]*9));uint(Math.round(r[3]*9));}
   else{number(r[0]);number(r[1]);if(kind===8&&map.version>=11)uint(r[2]==='adult'?1:0);if(kind===9)uint(SEED_POTIONS.indexOf(r[2]));}
  }
 }
 for(const duck of map.ducks){number(duck[0]);number(duck[1]);}uint(map.bath.x);uint(map.bath.y);
 return Uint8Array.from(w.bytes);
}
function seedMap(bytes,compact=false,efficient=false,compiled=false){
 const r=seedReader(bytes,compact),version=r.uint(13),width=r.uint(128),height=r.uint(128);if(version<6||width<16||height<12)throw Error('种子地图规格无效');
 const name=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(r.take(r.uint(640)))),mode=r.uint(compiled?8:compact?5:3),terrain=r.take(r.uint(MAX_SEED_BYTES)),blocks=new Array(width*height),t=seedReader(terrain);
 if(compiled&&mode<6)throw Error('编译地形模式无效');
 if(mode>=6)blocks.splice(0,blocks.length,...decompileSeedTerrain(terrain,width,height,mode,version>=13?18:17));
 else if(mode>=4)blocks.splice(0,blocks.length,...seedReadStructuredTerrain(terrain,width,height,mode,version>=13?18:17));
 else if(mode===0){if(terrain.length!==blocks.length)throw Error('种子地形长度无效');blocks.splice(0,blocks.length,...terrain);}
 else if(mode===3){if(terrain.length!==Math.ceil(blocks.length*5/8))throw Error('种子地形长度无效');let bits=0,count=0,offset=0;for(let i=0;i<blocks.length;i++){while(count<5){bits|=terrain[offset++]<<count;count+=8;}blocks[i]=bits&31;bits>>>=5;count-=5;}}
 else{let i=0;while(!t.done()){const radix=version>=13?19:18,token=t.uint(blocks.length*radix+radix-1),tile=token%radix,count=Math.floor(token/radix)+1;if(i+count>blocks.length)throw Error('种子地形过长');for(let end=i+count;i<end;i++)blocks[mode===2?(i%height)*width+Math.floor(i/height):i]=tile;}if(i!==blocks.length)throw Error('种子地形不完整');}
 const lists=Array.from({length:10},()=>[]),mask=r.uint(1023),xy=cell=>[cell%width,Math.floor(cell/width)];
 if((version<7&&(mask&192))||(version<10&&(mask&256))||(version<12&&(mask&512)))throw Error('种子地图版本与内容不匹配');
 for(let kind=0;kind<lists.length;kind++){
  if(!(mask&(1<<kind)))continue;const limit=kind===5?SEED_ITEMS.length:kind===7?8:kind===8?16:kind===9?64:blocks.length,count=r.uint(limit);
  if(compact){lists[kind]=seedReadSection(r,blocks,width,kind,count,version,efficient);continue;}
  for(let i=0;i<count;i++){
   if(kind<=2)lists[kind].push([...xy(r.uint(blocks.length-1)),r.uint(36)/9]);
   else if(kind===3){const v=r.uint(blocks.length*2-1);lists[kind].push([...xy(Math.floor(v/2)),!!(v%2)]);}
   else if(kind===4){const radix=version>=13?24:20,v=r.uint(blocks.length*radix-1),[x,y]=xy(Math.floor(v/radix));lists[kind].push({x,y,kind:SEED_KINDS[Math.floor(v%radix/4)],direction:SEED_DIRECTIONS[v%4]});}
   else if(kind===5)lists[kind].push([r.uint(SEED_ITEMS.length-1),r.uint(10000)-1]);
   else if(kind===6)lists[kind].push([...xy(r.uint(blocks.length-1)),r.uint(blocks.length*9)/9,r.uint(blocks.length*9)/9]);
   else{const row=[r.number(),r.number()];if(kind===8&&version>=11)row.push(r.uint(1)?'adult':'baby');if(kind===9)row.push(SEED_POTIONS[r.uint(1)]);lists[kind].push(row);}
  }
 }
 const loadout={};for(const[index,value]of lists[5]){if(Object.hasOwn(loadout,SEED_ITEMS[index]))throw Error('种子道具重复');loadout[SEED_ITEMS[index]]=value;}
 const ducks=Array.from({length:3},()=>[r.number(),r.number()]),bath={x:r.uint(127),y:r.uint(127),width:8,height:4};if(!r.done())throw Error('种子含多余数据');
 return validateMap({format:'croco-mc-map',version,width,height,name,blocks,water:lists[0],lava:lists[1],poison:lists[2],levers:lists[3],redstone:lists[4],loadout,ducks,bath,...(version>=7?{ice:lists[6],snowGolems:lists[7]}:{}),...(version>=10?{zombies:lists[8]}:{}),...(version>=12?{potions:lists[9]}:{})});
}
async function seedTransform(bytes,compress){
 const Stream=compress?globalThis.CompressionStream:globalThis.DecompressionStream;
 if(!Stream)throw Error('当前浏览器不支持压缩种子，请更新浏览器');
 const reader=new Blob([bytes]).stream().pipeThrough(new Stream('deflate-raw')).getReader(),parts=[];let length=0;
 try{while(true){const {value,done}=await reader.read();if(done)break;length+=value.length;if(length>MAX_SEED_BYTES)throw Error('种子展开后过大');parts.push(value);}}finally{await reader.cancel().catch(()=>{});}
 const result=new Uint8Array(length);let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}return result;
}
async function encodeLevelCode(map,{ascii=false,legacy=false,compiler=true}={}){
 const clean=validateMap(map),formats=[...[0,1,2,3].map(mode=>({mode,compact:false})),...[0,1,2,3,4,5].map(mode=>({mode,compact:true}))];
 if(!ascii&&!legacy)formats.push(...[0,1,2,3,4,5].map(mode=>({mode,compact:true,efficient:true})));
 if(!ascii&&!legacy&&compiler)formats.push(...[6,7,8].map(mode=>({mode,compact:true,efficient:true,compiled:true})));
 const candidates=await Promise.all(formats.map(async({mode,compact,efficient=false,compiled=false})=>{const payload=seedPayload(clean,mode,compact,efficient);let packed=payload,flags=compiled?6:efficient?4:compact?2:0;try{const bytes=await seedTransform(payload,true);if(bytes.length<payload.length){packed=bytes;flags++;}}catch{}return{payload,packed,flags};}));
 const envelope=best=>{const bytes=new Uint8Array(best.packed.length+5);bytes[0]=best.flags;bytes.set(best.packed,1);new DataView(bytes.buffer).setUint32(bytes.length-4,seedCRC(best.payload),true);return bytes;};
 const best=candidates.reduce((a,b)=>a.packed.length<=b.packed.length?a:b);
 if(!ascii&&!legacy){
  const {sizes}=seedRadixAlphabet(),length=n=>Math.floor(n/256)*sizes[256]+sizes[n%256]+1,minimum=length(best.packed.length+5),encoder=new TextEncoder;
  return candidates.filter(c=>length(c.packed.length+5)===minimum).map(c=>seedRadixEncode(envelope(c))).reduce((a,b)=>encoder.encode(a).length<=encoder.encode(b).length?a:b);
 }
 const bytes=envelope(best);if(!ascii)return seedDenseEncode(bytes);
 let binary='';for(const byte of bytes)binary+=String.fromCharCode(byte);
 return LEVEL_CODE_PREFIX+btoa(binary).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function encodeLevelImageData(map){return seedRadixDecode(await encodeLevelCode(map));}
async function decodeLevelImageData(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length<6||bytes.length>MAX_SEED_BYTES+5||bytes[0]>7)throw Error('关卡图片数据无效');
 const packed=bytes.subarray(1,-4),payload=bytes[0]&1?await seedTransform(packed,false):packed;if(payload.length>MAX_SEED_BYTES)throw Error('关卡图片内容过大');
 if(seedCRC(payload)!==new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getUint32(bytes.length-4,true))throw Error('关卡图片校验失败');
 return seedMap(payload,bytes[0]>=2,bytes[0]>=4,bytes[0]>=6);
}
async function decodeLevelCode(value){
 if(typeof value!=='string'||!value.trim()||value.length>MAX_LEVEL_CODE_LENGTH)throw Error('请粘贴完整关卡种子');
 const code=value.replace(/\s/g,'').normalize('NFC');
 try{
  const ascii=code.startsWith(LEVEL_CODE_PREFIX),dense=code.startsWith(DENSE_CODE_PREFIX),text=code.slice(4);if(ascii&&!/^[A-Za-z0-9_-]+$/.test(text))throw Error('种子字符无效');
  const bytes=ascii?Uint8Array.from(atob(text.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0)):dense?seedDenseDecode(text):seedRadixDecode(code);if(bytes.length<6||bytes[0]>(ascii||dense?3:7))throw Error('种子格式无效');
  const packed=bytes.subarray(1,-4),payload=bytes[0]&1?await seedTransform(packed,false):packed;if(payload.length>MAX_SEED_BYTES)throw Error('种子内容过大');
  if(seedCRC(payload)!==new DataView(bytes.buffer).getUint32(bytes.length-4,true))throw Error('种子校验失败，请重新复制');
  return seedMap(payload,bytes[0]>=2,bytes[0]>=4,bytes[0]>=6);
 }catch(error){throw Error('关卡种子无效或不完整。'+error.message);}
}

const LEVEL_CODE_PART_LIMIT=800;
const MAX_LEVEL_CODE_PARTS=512,seedPartCRC=text=>seedCRC(new TextEncoder().encode(text)).toString(16).padStart(8,'0');
const seedPartClean=value=>{if(typeof value!=='string'||value.length>MAX_LEVEL_CODE_LENGTH*3+MAX_LEVEL_CODE_PARTS*64)throw Error('粘贴内容过大');return value.replace(/\s/g,'').normalize('NFC');};
function splitLevelCode(value){
 const code=seedPartClean(value);if(!code||code.length>MAX_LEVEL_CODE_LENGTH)throw Error('关卡种子长度无效');
 if(code.length<=LEVEL_CODE_PART_LIMIT)return[code];
 const id=seedPartCRC(code);let total=Math.ceil(code.length/LEVEL_CODE_PART_LIMIT),capacity;
 while(true){capacity=LEVEL_CODE_PART_LIMIT-`VBP1.${id}.${total}/${total}.00000000:`.length;const count=Math.ceil(code.length/capacity);if(count===total)break;total=count;}
 if(total>MAX_LEVEL_CODE_PARTS)throw Error('关卡种子分段过多');
 return Array.from({length:total},(_,i)=>{const body=code.slice(i*capacity,(i+1)*capacity);return`VBP1.${id}.${i+1}/${total}.${seedPartCRC(body)}:${body}`;});
}
class LevelCodeParts{
 constructor(){this.clear();}
 clear(){this.id=null;this.total=0;this.parts=new Map;this.code='';}
 progress(){return{received:this.parts.size,total:this.total,missing:Array.from({length:this.total},(_,i)=>i+1).filter(i=>!this.parts.has(i)),code:this.code,segmented:!!this.total};}
 add(value){
  const text=seedPartClean(value);if(!text)throw Error('请粘贴关卡种子或分段');
  if(!text.startsWith('VBP1.')){if(this.total&&text!==this.code)throw Error('正在收集分段，粘贴其他关卡前请先清空分段');return this.total?this.progress():{received:1,total:1,missing:[],code:text,segmented:false};}
  const headers=[...text.matchAll(/VBP1\.([0-9a-f]{8})\.([1-9]\d{0,2})\/([1-9]\d{0,2})\.([0-9a-f]{8}):/g)];
  if(!headers.length||headers[0].index!==0||headers.length>MAX_LEVEL_CODE_PARTS)throw Error('分段编号无效，请重新复制');
  const staged=new Map(this.parts);let id=this.id,total=this.total,duplicates=0;
  for(let i=0;i<headers.length;i++){
   const h=headers[i],index=Number(h[2]),count=Number(h[3]),end=headers[i+1]?.index??text.length,body=text.slice(h.index+h[0].length,end);
   if(count<2||count>MAX_LEVEL_CODE_PARTS||index>count||!body||end-h.index>LEVEL_CODE_PART_LIMIT||body.includes('VBP1.'))throw Error('分段编号或长度无效，请重新复制');
   if(seedPartCRC(body)!==h[4])throw Error('第'+index+'段内容不完整，请重新复制这一段');
   if(id&&(id!==h[1]||total!==count))throw Error('这段来自其他关卡，请先清空分段再粘贴');
   id=h[1];total=count;
   if(staged.has(index)){if(staged.get(index)!==body)throw Error('第'+index+'段与已收集内容不同，请重新复制');duplicates++;}else staged.set(index,body);
  }
  if([...staged.values()].reduce((n,s)=>n+s.length,0)>MAX_LEVEL_CODE_LENGTH)throw Error('分段合并内容过大');
  let code='';if(staged.size===total){code=Array.from({length:total},(_,i)=>staged.get(i+1)).join('');if(seedPartCRC(code)!==id)throw Error('分段合并校验失败，请重新复制分段');}
  this.id=id;this.total=total;this.parts=staged;this.code=code;return{...this.progress(),duplicates};
 }
}

function validateCreativeData(value){
 if(!value||value.version!==1||!Array.isArray(value.entries)||value.entries.length>64)throw Error('本地关卡存档格式无效');
 const ids=new Set();
 const entries=value.entries.map(entry=>{
  if(!entry||typeof entry.id!=='string'||entry.id.length>80||ids.has(entry.id)||!Number.isFinite(entry.updatedAt))throw Error('本地关卡编号无效');
  ids.add(entry.id);
  return{id:entry.id,updatedAt:entry.updatedAt,map:validateMap(entry.map)};
 });
 let draft=null;
 if(value.draft){
  if(value.draft.id!==null&&!ids.has(value.draft.id))throw Error('草稿对应的关卡不存在');
  draft={id:value.draft.id,map:validateMap(value.draft.map)};
 }
 return{version:1,entries,draft};
}

class CreativeLevels{
 constructor(storage){
  this.storage=storage;
  this.data={version:1,entries:[],draft:null};
  this.loadError=null;
  try{
   const raw=storage.getItem(CREATIVE_STORAGE_KEY);
   if(raw)this.data=validateCreativeData(JSON.parse(raw));
  }catch(error){
   this.loadError=error.message;
  }
 }
 write(next){
  const clean=validateCreativeData(next);
  this.storage.setItem(CREATIVE_STORAGE_KEY,JSON.stringify(clean));
  this.data=clean;
  this.loadError=null;
 }
 entries(){return structuredClone(this.data.entries).sort((a,b)=>b.updatedAt-a.updatedAt);}
 get(id){return structuredClone(this.data.entries.find(entry=>entry.id===id)||null);}
 draft(){return structuredClone(this.data.draft);}
 saveDraft(map,id=null){
  this.write({...this.data,draft:{id,map:validateMap(map)}});
 }
 save(map,id=null){
  const clean=validateMap(map);
  if(id!==null&&!this.get(id))throw Error('该本地关卡已不存在，请另存为新关卡');
  const entry={id:id||crypto.randomUUID(),updatedAt:Date.now(),map:clean};
  const entries=this.data.entries.filter(item=>item.id!==id);
  entries.push(entry);
  if(entries.length>64)throw Error('最多保存64个本地关卡，请先删除一个或复制代码备份');
  this.write({...this.data,entries,draft:{id:entry.id,map:clean}});
  return structuredClone(entry);
 }
 remove(id){
  const entries=this.data.entries.filter(entry=>entry.id!==id);
  const draft=this.draft();
  if(draft?.id===id)draft.id=null;
  this.write({...this.data,entries,draft});
 }
}
