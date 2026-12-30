// Orthographic graduations. Every tick and fluid boundary uses the same calibration.
window.labInstrumentDetail=function(readout){
  const {kind,value}=readout;
  if(kind==='lens-view')return window.lensReadout(readout);
  if(kind==='ph')return window.phReadout(readout);
  const text=(x,y,t,anchor='start',size=12)=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="'+size+'">'+t+'</text>';
  const line=(x,y,xx,yy,color='#445951',width=1)=>'<path d="M'+x+' '+y+'L'+xx+' '+yy+'" stroke="'+color+'" stroke-width="'+width+'" fill="none"/>';
  let title='',body='',height=116;
  if(kind==='thermometer'){
    title='温度计 · 刻度放大';height=148;
    const low=85,high=105,toY=t=>132-(t-low)*6;
    body='<rect x="87" y="8" width="12" height="130" rx="6" fill="#eaf0e8" stroke="#677f72"/><rect x="90" y="'+toY(Math.max(low,Math.min(high,value)))+'" width="6" height="'+(138-toY(Math.max(low,Math.min(high,value))))+'" rx="2" fill="#ba4937"/>';
    for(let t=low;t<=high;t++){const y=toY(t);body+=line(100,y,t%5?111:121,y);if(!(t%5))body+=text(126,y+4,t);}
    body+=text(160,28,'℃')+text(160,70,'每小格 1 ℃')+text(160,91,'读液柱顶端');
  }else if(kind==='filter-tip'){
    title='管口与烧杯内壁 · 局部示意';height=90;
    const wall=35+60*Math.max(0,Math.min(1,value));
    body=line(wall,11,wall,81,'#367b80',2)+text(wall-4,79,'内壁','end',11)
      +'<path d="M95 8V52L109 43V8" stroke="#546b62" stroke-width="2" fill="#d9eae4"/>'
      +text(124,34,'漏斗管下口')+text(124,61,value>=1?'已轻靠内壁':'管口与内壁有空隙');
    if(value>=1)body+='<circle cx="95" cy="52" r="3" fill="#17634c"/>';
  }else if(kind==='volume'){
    title='量筒 · 平视液面';height=125;
    const div=readout.division||1, max=readout.max||100,span=6*div;
    const mid=Math.max(3*div,Math.min(max-3*div,Math.floor(value/div)*div));
    const y=v=>62+(mid-v)*(84/span),h=y(value);
    body='<path d="M56 12v96m92-96v96" stroke="#62796d" fill="none"/><path d="M57 '+(h-7)+'Q102 '+(h+7)+' 147 '+(h-7)+'V109H57Z" fill="#b1d8d6"/><path d="M57 '+(h-7)+'Q102 '+(h+7)+' 147 '+(h-7)+'" fill="none" stroke="#347c83" stroke-width="2"/>';
    for(let i=-3;i<=3;i++){const t=mid+i*div;body+=line(128,y(t),148,y(t))+text(153,y(t)+4,Number(t.toFixed(2)));}
    body+='<path d="M25 '+h+'H115" stroke="#376361" stroke-dasharray="3 3"/>'+text(189,30,'mL')+text(189,65,'读凹面底部');
  }else if(kind==='rider'){
    title='天平 · 游码标尺';height=112;
    const x=v=>23+v*43;
    for(let i=0;i<=25;i++){const x0=x(i/5),major=i%5===0;body+=line(x0,52,x0,major?34:43);if(major)body+=text(x0,69,i/5,'middle');}
    body+=line(23,52,238,52)+'<path d="M'+x(value)+' 20h12v13l-12 17z" fill="#a28a53" stroke="#514b36"/>'+line(x(value),21,x(value),52,'#332e21',2);
    body+=text(243,66,'g')+text(20,94,'右盘砝码  '+(readout.weights?.length?readout.weights.map(n=>n+' g').join(' ＋ '):'空盘'));
  }else return '';
  return '<figure class="instrument-detail"><figcaption>'+title+'</figcaption><svg viewBox="0 0 266 '+height+'" role="img" aria-label="'+title+'"><g font-family="sans-serif" fill="#344f46">'+body+'</g></svg></figure>';
};
