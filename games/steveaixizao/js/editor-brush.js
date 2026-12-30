// Editor-only raster brushes. Stroke interpolation prevents gaps on fast drags.
const brushMasks=new Map;
function brushMask({size=1,shape='square',fill='solid'}={}){
 if(!Number.isInteger(size)||size<1||size>15||size%2!==1||!['square','circle'].includes(shape)||!['solid','hollow'].includes(fill))throw Error('画笔需要1到15的奇数尺寸、圆形/方形与实心/空心');
 const key=[size,shape,fill].join(':');if(brushMasks.has(key))return brushMasks.get(key);
 const r=(size-1)/2,inside=(x,y)=>Math.abs(x)<=r&&Math.abs(y)<=r&&(shape==='square'||x*x+y*y<=(size/2)**2),cells=[];
 for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(inside(x,y)&&(fill==='solid'||[[-1,0],[1,0],[0,-1],[0,1]].some(([dx,dy])=>!inside(x+dx,y+dy))))cells.push(Object.freeze([x,y]));
 Object.freeze(cells);brushMasks.set(key,cells);return cells;
}
function gridStrokeLine(a,b){
 if(![a.x,a.y,b.x,b.y].every(Number.isInteger))throw Error('画笔坐标无效');
 const points=[];let x=a.x,y=a.y,dx=Math.abs(b.x-x),sx=x<b.x?1:-1,dy=-Math.abs(b.y-y),sy=y<b.y?1:-1,error=dx+dy;
 for(;;){points.push([x,y]);if(x===b.x&&y===b.y)break;const twice=2*error;if(twice>=dy){error+=dy;x+=sx;}if(twice<=dx){error+=dx;y+=sy;}}
 return points;
}
function brushStrokeCells(points,options={}){
 const mask=brushMask(options),cells=new Map;
 for(let n=0;n<points.length;n++)for(const[x,y]of gridStrokeLine(points[Math.max(0,n-1)],points[n]))for(const[dx,dy]of mask){const nx=x+dx,ny=y+dy;cells.set(nx+','+ny,[nx,ny]);}
 return[...cells.values()];
}
