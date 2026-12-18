const CommPlots=(()=>{
  const green='#66e3c1', orange='#ffbe76', muted='#9db4c2', grid='#27404e';
  function surface(canvas) {
    const {width:w,height:h}=canvas.getBoundingClientRect();
    if(!w||!h)return null;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
    const g=canvas.getContext('2d');g.scale(ratio,ratio);
    g.lineJoin='round';g.lineCap='round';g.font='12px system-ui,sans-serif';
    function line(points,color,width=1){
      if(!points.length)return;
      g.beginPath();points.forEach(([x,y],n)=>n?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function label(str,x,y,color=muted,align='center'){g.fillStyle=color;g.textAlign=align;g.fillText(str,x,y);}
    function dot(x,y,r,color){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=color;g.fill();}
    return {w,h,g,line,label,dot};
  }
  function beam(canvas,n,d,angle,bounds) {
    const p=surface(canvas);if(!p)return;
    const {w,h,g,line,label}=p,cx=w/2,cy=h-32,rad=Math.min(w/2-25,h-65);
    const polar=(deg,r)=>[cx+r*Math.sin(deg*Math.PI/180),cy-r*Math.cos(deg*Math.PI/180)];
    for(let db=-30;db<=0;db+=10){
      const r=(db+40)/40*rad;g.beginPath();g.arc(cx,cy,r,Math.PI,Math.PI*2);g.strokeStyle=grid;g.stroke();
      label(db+' dB',cx+4,cy-r+14,muted,'left');
    }
    for(let deg=-90;deg<=90;deg+=30){line([[cx,cy],polar(deg,rad)],grid);const [x,y]=polar(deg,rad+10);label(deg+'°',x,y+(Math.abs(deg)===90?14:0));}
    const points=[];
    for(let deg=-90;deg<=90;deg+=.25){
      const db=20*Math.log10(Math.max(1e-8,CommModel.factor(deg,n,d,angle)));
      points.push(polar(deg,rad*(1+Math.max(-40,db)/40)));
    }
    g.beginPath();g.moveTo(cx,cy);points.forEach(([x,y])=>g.lineTo(x,y));g.closePath();g.fillStyle='#49dfac16';g.fill();
    line(points,green,2.4);g.setLineDash([5,5]);line([[cx,cy],polar(angle,rad)],orange);g.setLineDash([]);
    for(const a of [bounds.left,bounds.right])if(a!==null){const [x,y]=polar(a,rad*(1-3.0103/40));p.dot(x,y,3.5,orange);}
  }
  function constellation(canvas,cloud,selected) {
    const p=surface(canvas);if(!p)return;
    const {w,h,g,line,label,dot}=p,cx=w/2,cy=h/2+4,limit=selected?1.45:Math.max(1.5,...cloud.map(([i,q])=>Math.max(Math.abs(i),Math.abs(q))))*1.08;
    const scale=Math.min(w-55,h-34)/(2*limit);
    for(const s of [-1,-.5,.5,1]){line([[cx+s*scale,14],[cx+s*scale,h-12]],grid);line([[18,cy+s*scale],[w-18,cy+s*scale]],grid);}
    line([[12,cy],[w-10,cy]],muted);line([[cx,8],[cx,h-9]],muted);label('I',w-10,cy-6);label('Q',cx+12,15);
    for(const [i,q,bad] of cloud)dot(cx+i*scale,cy-q*scale,2.2,bad?'#ffb273cc':'#63dabc9e');
    for(const pair of ['00','10','11','01']){
      const {i,q}=CommModel.symbol(pair), x=cx+i*scale,y=cy-q*scale;
      if(pair===selected){line([[cx,cy],[x,y]],orange,2);dot(x,y,7,orange);}
      g.beginPath();g.arc(x,y,5,0,2*Math.PI);g.strokeStyle=selected===pair?orange:'#d5f8ee';g.lineWidth=1.6;g.stroke();
      if(selected)label(pair,x+(i>0?12:-12),y-8,selected===pair?orange:muted,i>0?'left':'right');
    }
  }
  function wave(canvas,series,symbols=4){
    const p=surface(canvas);if(!p)return;
    const {w,h,line,label}=p,l=33,r=w-16,t=18,b=h-28,mid=(t+b)/2;
    const max=Math.max(.01,...series.flatMap(x=>x.data.map(Math.abs)))*1.08;
    for(let n=0;n<=symbols;n++){const x=l+(r-l)*n/symbols;line([[x,t],[x,b]],grid);label(n+'T',x,b+18);}
    line([[l,mid],[r,mid]],muted);label('0',l-7,mid+4,muted,'right');
    label(max.toFixed(1),l-4,t+5,muted,'right');label('−'+max.toFixed(1),l-4,b+3,muted,'right');
    for(const [i,item] of series.entries()){
      const last=item.data.length-(item.inclusive?1:0);
      const points=item.data.map((v,n)=>[l+(r-l)*n/last,mid-v/max*(b-t)/2]);
      p.g.setLineDash(item.dash?[4,4]:[]);line(points,item.color||(i?orange:green),i?1.3:2);p.g.setLineDash([]);
    }
  }
  return {beam,constellation,wave};
})();
