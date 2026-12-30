// Both views use the same vessel calibration and the same in-flight dose.
window.ChemVessel=(()=>{
  const profile=[[.017,.224],[.03,.257],[.073,.271],[.13,.260],[.48,.109],[.515,.075],[.55,.070],[.755,.070]];
  const frustum=(a,b,h)=>Math.PI*h*(a*a+a*b+b*b)/3;
  function radius(y){
    for(let i=1;i<profile.length;i++){const [h,r]=profile[i],[h0,r0]=profile[i-1];if(y<=h)return r0+(r-r0)*Math.max(0,(y-h0)/(h-h0));}
    return .07;
  }
  function integral(y){let sum=0;for(let i=1;i<profile.length;i++){const [a,r]=profile[i-1],[b,s]=profile[i];if(y<=a)break;const h=Math.min(y,b)-a;sum+=frustum(r,r+(s-r)*h/(b-a),h);}return sum;}
  const calibration=250/integral(.47);
  function height(ml){let a=profile[0][0],b=profile.at(-1)[0];for(let i=0;i<20;i++){const m=(a+b)/2;if(integral(m)*calibration<ml)a=m;else b=m;}return (a+b)/2;}
  function visibleVolume(ml,p,dose) {
    if(!p)return ml;
    const t=p.t/p.dur, u=Math.max(0,Math.min(1,(t-.33)/.41));
    const delivered=p.method==='drop' ? (t >= .69 ? 1 : t >= .50 ? .5 : 0) : u*u*(3-2*u);
    return Math.max(0,ml+dose(p.r)*(delivered-(p.applied?1:0)));
  }
  return {profile,radius,height,visibleVolume};
})();
