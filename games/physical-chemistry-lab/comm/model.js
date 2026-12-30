/* Dimensionless classroom models. Each passband symbol has unit discrete energy. */
const CommModel = (() => {
  const tau = 2 * Math.PI, k = Math.SQRT1_2;
  const samples = 32;
  const pulse = Math.sqrt(2 / samples);
  const carrier = Array.from({length:samples}, (_, t) => tau * 2 * t / samples);
  function symbol(pair) {
    return { i: pair[0] === '1' ? -k : k, q: pair[1] === '1' ? -k : k };
  }
  function factor(angle, count, spacing, steer) {
    const rad = Math.PI / 180;
    const x = Math.PI * spacing * (Math.sin(angle * rad) - Math.sin(steer * rad));
    return Math.abs(Math.sin(x)) < 1e-10 ? 1 : Math.abs(Math.sin(count*x) / (count*Math.sin(x)));
  }
  function beam(count, spacing, steer) {
    function crossing(sign) {
      let prev = steer;
      for (let next=steer+sign*.05; Math.abs(next)<=90.00001; next+=sign*.05) {
        const a=factor(prev,count,spacing,steer), b=factor(next,count,spacing,steer);
        if (b < k) return prev + (next-prev)*(k-a)/(b-a);
        prev=next;
      }
      return null;
    }
    const left=crossing(-1), right=crossing(1);
    const replicas=[];
    for(let order=-2;order<=2;order++) {
      const s = Math.sin(steer*Math.PI/180)+order/spacing;
      if (order && Math.abs(s)<=1+1e-12) replicas.push(Math.asin(Math.max(-1,Math.min(1,s)))*180/Math.PI);
    }
    return {left,right,replicas,step:-360*spacing*Math.sin(steer*Math.PI/180)};
  }
  function random(seed) {
    let n=seed>>>0;
    return () => { n=(Math.imul(1664525,n)+1013904223)>>>0;return (n+.5)/4294967296; };
  }
  function simulate({seed,db,phase,correct,noise,count=2048}) {
    const bits=random(seed), rand=random(seed^0xb3749241), sigma=noise ? Math.sqrt(.25/10**(db/10)) : 0;
    const angle=phase*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
    const tx=[],rx=[],cloud=[],sent=[],received=[], errorsAt=[];
    let errors=0, spare=null;
    function gaussian() {
      if(spare!==null){const v=spare;spare=null;return v;}
      const r=Math.sqrt(-2*Math.log(rand())), t=tau*rand();
      spare=r*Math.sin(t);return r*Math.cos(t);
    }
    for(let index=0;index<count;index++){
      const pair=String(Number(bits()>=.5))+Number(bits()>=.5);
      const {i,q}=symbol(pair);
      let u=0,v=0;
      for(let t=0;t<samples;t++){
        const a=carrier[t], clean=pulse*(i*Math.cos(a)-q*Math.sin(a));
        const value=pulse*(i*Math.cos(a+angle)-q*Math.sin(a+angle)) + sigma*gaussian();
        u+=value*pulse*Math.cos(a);v-=value*pulse*Math.sin(a);
        if(index<4){tx.push(clean);rx.push(value);}
      }
      const ri=correct?u*c+v*s:u, rq=correct?v*c-u*s:v;
      const decoded=String(Number(ri<0))+Number(rq<0);
      errors+=Number(decoded[0]!==pair[0])+Number(decoded[1]!==pair[1]);
      if(index<384)cloud.push([ri,rq,decoded!==pair]);
      if(index<16){sent.push(pair);received.push(decoded);errorsAt.push(decoded!==pair);}
    }
    return {tx,rx,cloud,sent,received,errorsAt,errors,total:2*count};
  }
  return {symbol,factor,beam,simulate};
})();
