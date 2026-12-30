// Lossless terrain compiler. A frozen per-map palette and adaptive arithmetic
// models describe colors directly, or condition them on already decoded cells.
const SEED_RANGE_HALF=0x80000000,SEED_RANGE_QUARTER=0x40000000,SEED_RANGE_THREE=0xc0000000;
function seedCompilerSize(width,height){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>128||height>128)throw Error('编译地图尺寸无效');return width*height;}
function seedCompilerModel(colors,mode){
 if(![6,7,8].includes(mode))throw Error('编译模式无效');
 const contexts=mode===6?1:mode===7?colors+1:(colors+1)**2;
 return{frequencies:new Uint16Array(contexts*colors).fill(1),totals:new Uint16Array(contexts).fill(colors),colors};
}
function seedCompilerContext(symbols,index,width,colors,mode){const left=index%width?symbols[index-1]:colors;return mode===6?0:mode===7?left:left*(colors+1)+(index>=width?symbols[index-width]:colors);}
function seedCompilerUpdate(model,context,symbol){
 const {frequencies,totals,colors}=model,offset=context*colors;frequencies[offset+symbol]++;
 if(++totals[context]>=4096){let total=0;for(let i=0;i<colors;i++){const value=(frequencies[offset+i]+1)>>1;frequencies[offset+i]=value;total+=value;}totals[context]=total;}
}
function compileSeedTerrain(blocks,width,height,mode){
 const size=seedCompilerSize(width,height);if(blocks.length!==size)throw Error('编译地形长度无效');
 const palette=[...new Set(blocks)].sort((a,b)=>a-b);if(palette.some(t=>!Number.isInteger(t)||t<0||t>18))throw Error('编译方块类型无效');
 const lookup=new Int8Array(19).fill(-1);palette.forEach((tile,i)=>lookup[tile]=i);
 const colors=palette.length,symbols=Uint8Array.from(blocks,t=>lookup[t]),model=seedCompilerModel(colors,mode),bytes=[colors,...palette];
 let low=0,high=0xffffffff,pending=0,byte=0,bits=0;
 const put=bit=>{byte=(byte<<1)|bit;if(++bits===8){bytes.push(byte);byte=bits=0;}};
 const emit=bit=>{put(bit);while(pending){put(1-bit);pending--;}};
 for(let index=0;index<size;index++){
  const symbol=symbols[index],context=seedCompilerContext(symbols,index,width,colors,mode),offset=context*colors,total=model.totals[context];let before=0;
  for(let i=0;i<symbol;i++)before+=model.frequencies[offset+i];
  const range=high-low+1;high=low+Math.floor(range*(before+model.frequencies[offset+symbol])/total)-1;low+=Math.floor(range*before/total);
  while(true){
   if(high<SEED_RANGE_HALF)emit(0);
   else if(low>=SEED_RANGE_HALF){emit(1);low-=SEED_RANGE_HALF;high-=SEED_RANGE_HALF;}
   else if(low>=SEED_RANGE_QUARTER&&high<SEED_RANGE_THREE){pending++;low-=SEED_RANGE_QUARTER;high-=SEED_RANGE_QUARTER;}
   else break;low*=2;high=high*2+1;
  }
  seedCompilerUpdate(model,context,symbol);
 }
 pending++;emit(low<SEED_RANGE_QUARTER?0:1);if(bits)bytes.push(byte<<(8-bits));return Uint8Array.from(bytes);
}
function decompileSeedTerrain(bytes,width,height,mode,maxTile=18){
 const size=seedCompilerSize(width,height),colors=bytes[0];if(!colors||colors>19||bytes.length<colors+2||bytes.length>size*2+64)throw Error('编译地形数据无效');
 const palette=Array.from(bytes.subarray(1,colors+1));if(new Set(palette).size!==colors||palette.some((t,i)=>t>maxTile||i&&t<=palette[i-1]))throw Error('编译地形色表无效');
 const model=seedCompilerModel(colors,mode),symbols=new Uint8Array(size),stream=bytes.subarray(colors+1);let position=0,low=0,high=0xffffffff,value=0;
 const get=()=>{if(position>=stream.length*8+32)throw Error('编译地形不完整');const bit=position<stream.length*8?(stream[position>>3]>>(7-(position&7)))&1:0;position++;return bit;};
 for(let i=0;i<32;i++)value=value*2+get();
 for(let index=0;index<size;index++){
  const context=seedCompilerContext(symbols,index,width,colors,mode),offset=context*colors,total=model.totals[context],range=high-low+1,scaled=Math.floor(((value-low+1)*total-1)/range);let symbol=0,before=0;
  while(symbol<colors&&before+model.frequencies[offset+symbol]<=scaled){before+=model.frequencies[offset+symbol];symbol++;}
  if(symbol===colors||scaled<0)throw Error('编译地形区间无效');
  symbols[index]=symbol;high=low+Math.floor(range*(before+model.frequencies[offset+symbol])/total)-1;low+=Math.floor(range*before/total);
  while(true){
   if(high<SEED_RANGE_HALF){}
   else if(low>=SEED_RANGE_HALF){value-=SEED_RANGE_HALF;low-=SEED_RANGE_HALF;high-=SEED_RANGE_HALF;}
   else if(low>=SEED_RANGE_QUARTER&&high<SEED_RANGE_THREE){value-=SEED_RANGE_QUARTER;low-=SEED_RANGE_QUARTER;high-=SEED_RANGE_QUARTER;}
   else break;low*=2;high=high*2+1;value=value*2+get();
  }
  seedCompilerUpdate(model,context,symbol);
 }
 if(stream.length*8-position>32)throw Error('编译地形含多余数据');return Array.from(symbols,s=>palette[s]);
}
