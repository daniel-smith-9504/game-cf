


// Keep the lower-left origin. Expanding removes the former side wall;
// shrinking clips outside cells, while essential actors stay inside the new map.
function planMapResize(data,width,height,fill='erase'){
 const old=validateMap(data),size=validateMapSize(width,height);if(!['erase','dirt'].includes(fill))throw Error('新增区域只能填空白或泥土');
 const next={...old,width,height,blocks:new Array(size.size).fill(fill==='dirt'?1:0)},inside=(x,y)=>x>=1&&x<width-1&&y>=1&&y<height-1,index=(x,y)=>y*width+x;
 let clippedBlocks=0,clippedLiquid=0;
 for(let y=1;y<old.height;y++)for(let x=1;x<old.width-1;x++){const tile=old.blocks[y*old.width+x];if(inside(x,y))next.blocks[index(x,y)]=tile;else if(tile)clippedBlocks++;}
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(!x||x===width-1||!y)next.blocks[index(x,y)]=6;
 const g=old.bath,bath={...g,x:Math.min(g.x,width-g.width-2),y:Math.min(g.y,height-g.height-1)},bathMoved=g.x!==bath.x||g.y!==bath.y;next.bath=bath;
 if(bathMoved){
  for(let y=g.y-1;y<g.y+g.height;y++)for(let x=g.x-1;x<=g.x+g.width;x++)if(inside(x,y)&&(x===g.x-1||x===g.x+g.width||y===g.y-1)&&next.blocks[index(x,y)]===8)next.blocks[index(x,y)]=0;
  for(let y=bath.y-1;y<bath.y+bath.height;y++)for(let x=bath.x-1;x<=bath.x+bath.width;x++)next.blocks[index(x,y)]=y===bath.y-1||x===bath.x-1||x===bath.x+bath.width?8:0;
 }
 for(const field of['water','lava','poison'])next[field]=old[field].filter(([x,y,v])=>{const keep=inside(x,y)&&!next.blocks[index(x,y)];if(!keep)clippedLiquid+=v;return keep;}).map(p=>[...p]);
 const inBath=(x,y)=>x>=bath.x&&x<bath.x+bath.width&&y>=bath.y&&y<bath.y+bath.height;
 next.redstone=old.redstone.filter(d=>inside(d.x,d.y)&&!inBath(d.x,d.y)&&(!(d.kind==='button')||next.blocks[index(d.x,d.y)])&&(!bathMoved||next.blocks[index(d.x,d.y)]===old.blocks[d.y*old.width+d.x]));
 next.levers=old.levers.filter(([x,y])=>inside(x,y)&&next.blocks[index(x,y)]>0&&(!bathMoved||next.blocks[index(x,y)]===old.blocks[y*old.width+x]));
 // A moved bath can overwrite a device body. No stale orientation records remain.
 const deviceCells=new Set(next.redstone.map(d=>index(d.x,d.y)));for(let i=0;i<next.blocks.length;i++)if([10,11,13,18].includes(next.blocks[i])&&!deviceCells.has(i))next.blocks[i]=0;
 const used=new Set;let movedDucks=0;next.ducks=old.ducks.map(([x,y])=>{let nx=Math.max(1.5,Math.min(width-1.5,x)),ny=Math.max(1.5,Math.min(height-1.5,y));if(used.has(Math.floor(nx)+','+Math.floor(ny))){let found=false;for(let r=1;!found&&r<width+height;r++)for(let dy=-r;dy<=r&&!found;dy++)for(const dx of[-(r-Math.abs(dy)),r-Math.abs(dy)]){const xx=Math.floor(nx)+dx,yy=Math.floor(ny)+dy;if(inside(xx,yy)&&!used.has(xx+','+yy)){nx=xx+.5;ny=yy+.5;found=true;break;}}}used.add(Math.floor(nx)+','+Math.floor(ny));if(nx!==x||ny!==y)movedDucks++;return[nx,ny];});
 if(next.version>=7){next.ice=(old.ice||[]).filter(([x,y,wa,po])=>{const keep=inside(x,y)&&[14,15].includes(next.blocks[index(x,y)]);if(!keep)clippedLiquid+=wa+po;return keep;});const occupied=new Set;next.snowGolems=(old.snowGolems||[]).map(([x,y])=>{let nx=Math.max(1.5,Math.min(width-1.5,x)),ny=Math.max(1,Math.min(height-2,y));while(occupied.has(Math.floor(nx)+','+Math.floor(ny))&&nx>1.5)nx-=1;if(occupied.has(Math.floor(nx)+','+Math.floor(ny)))throw Error('缩小后雪傀儡位置重叠，请先移开部分雪傀儡');occupied.add(Math.floor(nx)+','+Math.floor(ny));return[nx,ny];});}
 if(next.version>=10){
  const occupiedZombies=new Set;
  next.zombies=old.zombies.map(([x,y,kind='baby'])=>{
   let nx=Math.max(1.5,Math.min(width-1.5,x)),ny=Math.max(1,Math.min(height-Math.ceil(zombieHeight(kind))-.001,y));
   const available=(x,y)=>y+zombieHeight(kind)<height&&!zombieBlocked(next,x,y,kind)&&!occupiedZombies.has(Math.floor(x)+','+Math.floor(y));
   if(!available(nx,ny)){
    let best=null,distance=Infinity;
    for(let yy=1;yy<height;yy++)for(let xx=1;xx<width-1;xx++){
     const d=(xx+.5-nx)**2+(yy-ny)**2;
     if(d<distance&&available(xx+.5,yy)){distance=d;best=[xx+.5,yy];}
    }
    if(!best)throw Error('缩小后没有小僵尸的空位，请先移除部分小僵尸');
    [nx,ny]=best;
   }
   occupiedZombies.add(Math.floor(nx)+','+Math.floor(ny));
   return next.version>=11?[nx,ny,kind]:[nx,ny];
  });
 }
 if(next.version>=12){
  const usedPotions=new Set;
  next.potions=old.potions.map(([x,y,kind])=>{
   let nx=Math.max(1.5,Math.min(width-1.5,x)),ny=Math.max(1.4,Math.min(height-1.6,y));
   const free=(x,y)=>inside(Math.floor(x),Math.floor(y))&&!next.blocks[index(Math.floor(x),Math.floor(y))]&&!usedPotions.has(Math.floor(x)+','+Math.floor(y));
   if(!free(nx,ny)){
    let best=null,distance=Infinity;
    for(let yy=1;yy<height-1;yy++)for(let xx=1;xx<width-1;xx++){const d=(xx+.5-nx)**2+(yy+.4-ny)**2;if(d<distance&&free(xx+.5,yy+.4)){best=[xx+.5,yy+.4];distance=d;}}
    if(!best)throw Error('缩小后没有药剂的空位');[nx,ny]=best;
   }
   usedPotions.add(Math.floor(nx)+','+Math.floor(ny));return[nx,ny,kind];
  });
 }
 return{map:validateMap(next),clippedBlocks,clippedLiquid,bathMoved,movedDucks};
}
