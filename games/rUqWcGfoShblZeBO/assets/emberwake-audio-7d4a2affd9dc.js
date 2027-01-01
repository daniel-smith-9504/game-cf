// Web Audio mixer. Recorded textures for the fleet, short synthesized cues for the interface.
const emberAudio=(()=>{
  const storageKey='emberwake-audio-muted';
  const volumeKey='emberwake-audio-volume';
  const fullVolume=.74;
  let volumePercent=100;
  let muted=false,context,master,deckBus,battleBus,noise,engine;
  let unavailable=false;
  let lastPhase,lastMixUpdate=-1,nextResume=0,nextMixerRetry=0;
  const mixerRetryInterval=10000;
  let initializationFailed=false,mixerRetryTimer;
  const recentCues=new Map();
  try{
    muted=localStorage.getItem(storageKey)==='1';
    const saved=Number(localStorage.getItem(volumeKey));
    if(Number.isInteger(saved)&&saved>0&&saved<=100)volumePercent=saved;
  }catch{}
  const outputLevel=()=>muted||document.hidden?0:fullVolume*volumePercent/100;
  const buffers=new Map(),voices=new Map(),lastCue=new Map(),battleVoices=new Set();
  const slotVoices=new Set();
  const slotBank=new Map();
  const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
  const profile=(make,length)=>({make,length});
  // Audio variation must not consume random values used by the simulation.
  let seed=0xa6c51f39;
  function variation(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }

  // Filtered transients supply the texture. Damped modes supply the weight and material.
  function builder(length){
    const rate=context.sampleRate,samples=new Float32Array(Math.ceil(length*rate));
    function layer(start,duration,generate){
      const first=Math.round(start*rate),count=Math.min(samples.length-first,Math.round(duration*rate));
      for(let i=0;i<count;i++)samples[first+i]+=generate(i/rate);
    }
    function dust(start,length,from,to,volume,q=.8,attack=.003,decay=3.8,type='bandpass'){
      let x1=0,x2=0,y1=0,y2=0,a1=0,a2=0,b0=0,b1=0,b2=0,step=0;
      layer(start,length,t=>{
        if((step++&31)===0){
          const frequency=clamp(from*(to/from)**(t/length),30,rate*.42);
          const w=2*Math.PI*frequency/rate,cos=Math.cos(w),alpha=Math.sin(w)/(2*q);
          const divisor=1+alpha;
          b0=(type==='lowpass'?(1-cos)*.5:alpha)/divisor;
          b1=type==='lowpass'?2*b0:0;
          b2=type==='lowpass'?b0:-b0;
          a1=-2*cos/divisor;a2=(1-alpha)/divisor;
        }
        const x=variation()*2-1;
        const y=b0*x+b1*x1+b2*x2-a1*y1-a2*y2;
        x2=x1;x1=x;y2=y1;y1=y;
        const envelope=Math.min(1,t/attack)*Math.exp(-decay*t/length)*Math.min(1,(length-t)/.025);
        return volume*y*envelope;
      });
    }
    function mode(start,length,from,to,volume,decay=5,attack=.004){
      let angle=0;
      layer(start,length,t=>{
        angle+=2*Math.PI*(to+(from-to)*Math.exp(-t*8/length))/rate;
        return Math.sin(angle)*volume*Math.min(1,t/attack)*Math.exp(-decay*t/length)*Math.min(1,(length-t)/.018);
      });
    }
    function brass(start,freq,strength,length=.29){
      mode(start,length,freq,freq,strength,4,.009);
      mode(start,length*.77,freq*2.41,freq*2.38,strength*.26,6);
      mode(start,length*.44,freq*4.03,freq*3.97,strength*.12,7);
    }
    function wood(start,strength=.28,pitch=1){
      dust(start,.09,2150*pitch,640*pitch,strength,.9);
      mode(start,.11,276*pitch,167*pitch,strength*.42,7);
      mode(start,.067,668*pitch,488*pitch,strength*.19,7);
    }
    function cloth(start,length,strength,from=780,to=1380){
      dust(start,length,from,to,strength,.68,length*.24,1.7);
      dust(start+.02,length*.85,2680,740,strength*.38,1.3,length*.18,2.2);
    }
    function water(start,length,strength){
      dust(start,length,1550,530,strength,.62,length*.056,3.5);
      dust(start+.047,length*.85,3600,1120,strength*.52,.74,length*.14,3.2);
      for(let i=0;i<7;i++){
        const at=start+.011+i*length*.054+variation()*.023;
        const pitch=420+variation()*950;
        mode(at,length*.16,pitch*.68,pitch,strength*(.16-i*.011),4,.004);
      }
    }
    return {samples,rate,layer,dust,mode,brass,wood,cloth,water};
  }
  // Overlap the edges of the noise bursts so the fire can loop without a pulse.
  function fireLoop({samples,rate},spray){
    const duration=samples.length/rate;
    const {samples:track,dust,mode}=builder(duration+.4);
    for(let i=0;i<15;i++){
      const at=(i+.42*variation())*duration/15;
      dust(at,.39,spray?760:510,spray?260:165,spray?.84:.56,.72,.042,1.8);
      dust(at,.21,spray?3400:2200,1040,.26,.68,.032,1.9);
    }
    for(let i=0;i<(spray?13:41);i++){
      const t=variation()*duration,p=.68+.64*variation();
      dust(t,.044,3200*p,690,.19*p,.8,.001,5);
      mode(t,.07,550*p,153*p,.064,6,.002);
    }
    samples.set(track.subarray(0,samples.length));
    for(let i=samples.length;i<track.length;i++)samples[i-samples.length]+=track[i];
  }
  const rigCues={
    torchOpen:profile(({mode,wood,dust})=>{
      wood(0,.26,1.22);mode(.016,.23,176,66,.33,4);
      dust(.008,.26,390,1670,.88,.67,.018,3);dust(.045,.29,2100,480,.48,.65,.04,3);
    },.35),
    torchFlow:profile(s=>fireLoop(s,true),1.8),
    oilFire:profile(s=>fireLoop(s,false),1.8),
    torchClose:profile(({mode,dust})=>{
      mode(0,.095,280,129,.18);dust(0,.20,1850,415,.56,.77,.004,3.6);
    },.22),
    oilSplash:profile(({water,dust})=>{
      water(0,.19,.38);dust(.016,.36,4900,1250,.56,.62,.017,3);
    },.39),
    chainTrack:profile(({dust,mode})=>{
      for(let i=0;i<20;i++){
        const at=.036*i,k=.78+.22*variation();
        dust(at,.036,2900*k,570,.58*k,.76,.001,2.6);
        mode(at,.036,i%4?416:248,158,.20*k,3,.001);
      }
    },.72),
    chainBreak:profile(({mode,dust,wood})=>{
      for(const [i,t] of [0,.047,.13,.21].entries()){
        const k=1-i*.21;
        dust(t,.14,3400,520,.67*k,.73,.001,4);wood(t,.47*k,.9);
        mode(t,.19,815*k,632*k,.16*k,5,.002);
      }
    },.42),
    deckGulp:profile(({dust,mode})=>{
      dust(0,.36,460,135,.42,.75,.018,3);
      mode(.004,.16,96,166,.29,4,.012);
      mode(.082,.12,148,246,.21,4,.009);
      mode(.183,.14,105,192,.17,4,.012);
    },.38),
    sawBite:profile(({wood,dust,mode})=>{
      wood(0,.74,.84);wood(.039,.48,1.18);
      dust(0,.18,2900,820,.68,.85);mode(.005,.17,186,88,.31);
    },.2),
    sawSteel:profile(({dust,mode})=>{
      dust(0,.18,3100,1050,.68,.7);mode(0,.17,275,154,.24);
      mode(.005,.23,1120,921,.12);mode(.026,.16,648,540,.13);
    },.24),
    // Uneven tooth intervals keep the cut granular without a new source per tooth.
    sawCut:profile(({dust,mode})=>{
      for(let i=0;i<24;i++){
        const t=i*.026+variation()*.004,k=.72+.28*variation();
        dust(t,.048,2500*k,610,.68*k,.9,.001,2.1);
        mode(t,.041,335*k,182*k,.24*k,3,.001);
        if(i%4===0)mode(t,.052,870*k,646*k,.085,3,.002);
      }
    },.624),
    sawRelease:profile(({dust,mode})=>{
      dust(0,.17,1850,830,.38,.92);mode(0,.14,297,446,.054,4);
    },.18),
    slideWake:profile(({water,dust})=>{
      water(0,.36,.56);dust(.03,.36,310,1350,.55,.73,.044,2.5);
    },.4),
    crestLift:profile(({water,cloth,mode})=>{
      water(0,.25,.42);cloth(.018,.32,.66,530,1900);mode(0,.23,140,265,.145);
    },.36),
    keelDrop:profile(({mode,dust})=>{
      mode(0,.46,153,49,.51,4.6);mode(.014,.29,306,109,.24,5);
      dust(0,.24,780,143,.76,.72,.005,3.3);
      dust(.035,.38,410,143,.52,1.32,.025,3.1);
    },.47),
    keelBearing:profile(({mode,dust})=>{
      // Stagger the two floats' flex harmonics. All partials end before the seam.
      for(const [at,p] of [[0,1],[.19,.83],[.54,.9],[.83,1.08],[1.04,.78],[1.35,.94]]){
        mode(at,.47,134*p,102*p,.16,2.9,.074);
        mode(at+.026,.4,231*p,272*p,.081,3.6,.058);
        dust(at,.57,440*p,182*p,.59,1.4,.055,2.4);
      }
    },1.93),
    keelScuff:profile(({dust,mode})=>{
      for(let i=0;i<21;i++){
        const at=.057*i,p=.72+.48*variation();
        dust(at,.18,1730*p,470*p,.43,.86,.03,2.7);
        mode(at,.088,640*p,325*p,.067,4,.014);
      }
    },1.33),
    // Effort travels up through the hull. The later release and splash are separate cues.
    riderMantle:profile(({mode,dust})=>{
      mode(0,.55,66,119,.34,3.1,.039);mode(.038,.55,156,92,.19,3.5,.05);
      dust(0,.43,290,1300,.74,.74,.072,3.2);dust(.075,.39,710,142,.62,.8,.029,3.3);
    },.60),
    riderArm:profile(({mode,dust})=>{
      dust(0,.19,440,2270,.74,.82,.04,2.8);dust(.047,.29,1840,263,.46,.89,.011,3.8);
      mode(.023,.31,239,89,.37,3.7,.016);mode(.064,.23,521,247,.11,4.1,.012);
    },.35),
    riderCrab:profile(({mode,dust})=>{
      for(const [t,p] of [[0,1.1],[.05,.79],[.082,.63]]){
        dust(t,.135,2210*p,560*p,.57,.96,.005,4);
        mode(t,.19,360*p,222*p,.16,4);
      }
      mode(.044,.44,121,58,.39,3.6,.027);dust(.061,.35,825,290,.67,.72,.042,3);
    },.50),
    riderShrimp:profile(({mode,dust})=>{
      dust(0,.17,3450,960,.52,.8,.003,4);mode(.006,.21,397,135,.19,4);
      mode(.025,.33,183,76,.45,3.7,.012);dust(.016,.31,440,2010,.81,.66,.044,3.6);
    },.37),
    riderWhale:profile(({mode,dust})=>{
      mode(0,.64,58,86,.38,3,.047);mode(.027,.52,112,145,.21,3.7,.064);
      dust(0,.51,230,880,.91,.82,.092,2.9);dust(.078,.49,1140,250,.53,.75,.07,3.2);
    },.66),
    keelLiftOff:profile(({mode,dust,water})=>{
      mode(0,.29,104,172,.24,3.7,.024);
      dust(0,.28,450,1480,.5,.77,.044,2.6);water(.074,.26,.28);
    },.35),
    hullLanding:profile(({water,mode,dust})=>{
      mode(0,.29,158,62,.40,5,.003);dust(0,.24,530,128,.76,.68,.003,3,'lowpass');
      water(.006,.64,.72);water(.072,.54,.41);
    },.67),
    skipWater:profile(({water,mode,dust})=>{
      // A flat slap followed by a short fan of spray, lighter than a plunge.
      mode(0,.072,375,146,.29,5,.001);
      dust(0,.078,2600,540,.84,.71,.001,4);
      water(.009,.19,.51);dust(.018,.125,970,3300,.31,.82,.012,3);
    },.23),
    jetOpen:profile(({wood,mode,dust})=>{
      wood(0,.35,.9);mode(.008,.24,116,256,.19,3);dust(.02,.24,510,2300,.56,.8,.04,1.7);
    },.27),
    jetStream:profile(({samples,rate,dust})=>{
      // Pump rotation and spray share a two-second period so the loop joins cleanly.
      for(let i=0;i<samples.length;i++){
        const t=2*Math.PI*i/rate;
        const pressure=1+.12*Math.sin(7*t)+.08*Math.sin(2.5*t);
        samples[i]=pressure*(.23*(variation()*2-1)+.035*Math.sin(127*t)+.017*Math.sin(254*t));
      }
      for(let i=0;i<12;i++)dust(.15*i,.24,3200,980,.21,.84,.028,2.7);
    },2),
    jetHit:profile(({water,wood})=>{wood(.067,.42,.74);water(.077,.35,.83);},.44),
    jetClose:profile(({mode,dust,water})=>{
      mode(0,.14,204,92,.19);dust(0,.16,2200,420,.48);water(.045,.24,.32);
    },.3),
  };
  // A moving fundamental, two resonant partials and a delayed underwater reflection.
  // Keep some energy above 200 Hz so the call survives a phone speaker.
  function whaleCall({layer,rate,dust},fall){
    const length=fall?2.08:1.72;
    for(const delay of [0,.145]){
      let phase=0;
      layer(delay,length,t=>{
        const u=t/length,swelling=Math.sin(Math.PI*u);
        const hz=(fall?138-77*u+14*Math.sin(6*u):84+54*swelling-7*u)+2.6*Math.sin(t*18);
        phase+=2*Math.PI*hz/rate;
        const voice=Math.sin(phase)+.66*Math.sin(phase*2+.6*swelling)+.35*Math.sin(phase*3+.4*Math.sin(9*t));
        return voice*(delay?.037:.185)*swelling**.8*(1-.38*u);
      });
    }
    dust(.02,length,420,118,.63,2,.19,2.3);
  }
  function undertow({dust,mode},fall){
    dust(0,1.48,315,74,1.12,1.4,.13,2);
    for(let i=0;i<3;i++){
      const at=i*.275,f=fall?133-22*i:85+8*i;
      mode(at,.85,f*1.38,f,.27,3,.075);
      mode(at,.74,f*2.7,f*2.08,.115,3,.065);
      dust(at,.54,840,230,.55,2,.043,3);
    }
  }
  function pin({mode,dust},t,p,g){
    dust(t,.18,2600*p,450*p,.85*g,.86);
    mode(t,.22,212*p,130*p,.29*g);
    for(const f of [351,612,976])mode(t,.47,f*p,f*p*.99,.083*g,5,.003);
  }
  // World raid. Movement, contact and release are triggered independently:
  // never bake a successful strike into the end of a wind-up.
  function strain({mode,dust},time,power,pitch){
    for(let i=0;i<6;i++){
      const t=time+.033*i+.012*variation(),f=pitch*(1+.064*i);
      mode(t,.135,f*.83,f,power*(.14+.04*variation()),3,.012);
      mode(t,.094,f*2.1,f*2.47,power*.062,4,.008);
      dust(t,.09,1100,315,power*.31,1.34);
    }
  }
  function oceanLoop({samples,rate,dust},jet){
    // Two seconds of periodic pressure and turbulence. The nozzle has
    // a broad spray band, the intake has a slower submerged beat.
    for(let i=0;i<samples.length;i++){
      const t=i*2*Math.PI/rate;
      const push=1+.23*Math.sin(t*2.5)+.14*Math.sin(t*6);
      const pitch=jet?152:79,phase=pitch*t+1.5*Math.sin(t*1.5);
      samples[i]=push*((jet?.38:.30)*(2*variation()-1)+.06*Math.sin(phase)+.034*Math.sin(phase*2));
    }
    for(let i=0;i<13;i++)dust(.14*i,.29,jet?3300:240,jet?990:770,.31,1,.026,2.4);
  }
  const raidCues={
    lashAir:profile(({dust})=>{
      dust(0,.28,330,2150,1.17,.63,.19,1.65);
      dust(.04,.24,860,117,.92,.89,.13,1.4);
    },.29),
    lashDeck:profile(({dust,mode,water})=>{
      dust(0,.12,4800,740,.95,.7,.001);mode(0,.37,191,49,.48,5);
      dust(.019,.47,520,90,1.23,.61);water(.052,.34,.51);
    },.52),
    lanceAir:profile(({dust})=>{
      dust(0,.19,840,3900,1.42,1.05,.102,1.7);
      dust(.056,.17,2810,480,.8,1.9,.042,2.4);
    },.24),
    lanceHull:profile(({mode,dust})=>{
      dust(0,.063,3350,820,1.32,.79,.001);
      mode(.002,.16,395,133,.33);mode(.035,.26,202,86,.25,5);
      dust(.041,.23,1150,205,.95,1.07);
    },.31),
    riseWake:profile(({mode,dust})=>{
      dust(0,.39,135,980,1.12,.72,.26,1.2);
      for(let i=0;i<9;i++){
        const f=91+22*i+44*variation();
        mode(i*.033,.091,f,f*1.66,.095,3,.011);
      }
    },.41),
    riseKeel:profile(({mode,dust})=>{
      mode(0,.61,105,46,.39,4);mode(.012,.32,218,119,.24);
      dust(.003,.61,460,112,1.46,.61);dust(.117,.38,730,320,.82,.84,.06);
    },.64),
    sweepWake:profile(({water,dust})=>{
      dust(0,.71,310,1740,1.12,.73,.27,1.52);
      dust(.26,.51,1280,220,.78,1.37,.12,1.81);
      water(.038,.42,.45);water(.32,.48,.48);
    },.81),
    sweepRub:profile(s=>{
      s.dust(0,.44,1310,283,.93,.77,.023,2.7);strain(s,0,1,160);
    },.45),
    coilLift:profile(s=>{
      strain(s,0,.81,114);strain(s,.31,.95,152);
      s.water(.075,.75,.5);s.dust(.04,.67,180,550,1.23,.93,.22,1.72);
    },.84),
    castHull:profile(({mode,dust,water})=>{
      dust(0,.68,350,1760,1.1,.76,.115,2.3);dust(.06,.62,1200,124,.93,.75,.085,1.85);
      mode(.025,.41,175,68,.26,3,.05);water(.103,.56,.47);
    },.72),
    hullDive:profile(({mode,dust,water})=>{
      mode(0,.67,139,36,.44,4.52);dust(.01,1,805,120,1.6,.68,.021,3);
      water(.07,.83,.93);water(.23,.89,.6);dust(.21,1.04,2300,550,.64,.8,.21,2.4);
    },1.27),
    hullClash:profile(s=>{
      s.mode(0,.61,165,49,.43);s.dust(.006,.49,1220,175,1,.81);
      s.wood(.019,.85,.6);s.wood(.077,.81,.87);pin(s,.11,.61,.65);
    },.64),
    counterTwist:profile(s=>{
      strain(s,0,.88,142);strain(s,.23,.78,110);
      s.mode(.02,.53,111,77,.24,3,.049);
    },.58),
    splitKeel:profile(s=>{
      for(const [i,t] of [0,.029,.075,.14,.228].entries())s.wood(t,.94-.09*i,1.21-.15*i);
      s.mode(.09,.63,163,38,.4);s.dust(.06,.65,1920,155,.95,.87,.039,3);
    },.75),
    heelLift:profile(s=>{
      s.mode(0,.74,61,146,.22,2.4,.18);s.dust(0,.89,184,950,1.04,.68,.25,2);
      strain(s,.11,.9,167);s.water(.34,.67,.57);
    },1.04),
    cageSurf:profile(({water,mode,dust})=>{
      dust(0,.76,108,1020,1.25,.63,.17,1.8);water(.061,.56,.72);
      mode(.039,.3,96,134,.19,3);mode(.168,.31,114,163,.124,4);
    },.78),
    catchRound:profile(s=>{
      s.mode(0,.194,280,76,.31);s.dust(.01,.13,1810,351,.75);
      pin(s,0,1.19,.63);s.mode(.064,.103,350,115,.19);
    },.49),
    slingRound:profile(({dust,mode})=>{
      dust(0,.24,430,3330,1.2,.8,.105,1.43);
      mode(.076,.12,165,370,.14);dust(.09,.19,2350,790,.92);
    },.3),
    pullUnder:profile(s=>oceanLoop(s,false),2),
    siphonOpen:profile(({dust,mode})=>{
      mode(0,.76,193,55,.27,2.7,.094);dust(.016,.83,1070,184,1.04,.73,.1,2.34);
    },.86),
    jetThroat:profile(s=>oceanLoop(s,true),2),
    jetSurge:profile(({dust,mode})=>{
      dust(0,.47,211,2640,1.27,.74,.158,1.72);
      mode(.011,.28,98,205,.21,3,.048);
    },.49),
    breaker:profile(({dust,mode,water})=>{
      mode(0,.67,126,43,.46,4);dust(.004,.56,485,104,1.37,.76,.009,2.5);
      water(.029,.63,.86);dust(.08,.88,3080,532,.68,.71,.089,2.73);
    },.99),
    gunRip:profile(s=>{
      strain(s,0,.79,189);s.wood(.077,.84,.94);pin(s,.084,.95,.95);pin(s,.195,1.32,.56);
    },.69),
    gunTumble:profile(s=>{
      s.dust(0,.43,310,1910,.79,.68,.11,1.6);
      for(const [i,t] of [0,.115,.274].entries())pin(s,t,1.24-i*.19,.56-i*.11);
    },.76),
    gunPlunge:profile(s=>{
      pin(s,0,.61,.71);s.mode(.013,.39,123,47,.31);s.water(.022,.62,.77);
    },.66)
  };
  const bossCues={
    ...raidCues,
    whaleCall:profile(s=>whaleCall(s,false),1.9),
    whaleFall:profile(s=>whaleCall(s,true),2.25),
    mantlePulse:profile(s=>undertow(s,false),1.51),
    mantleFall:profile(s=>undertow(s,true),1.51),
    // A strained mantle resonates through the water, with upper partials
    // that carry the descending pitch even on a small phone speaker.
    mantleGroan:profile(({layer,rate,dust})=>{
      for(const delay of [0,.17]){
        let phase=0;
        layer(delay,1.26,t=>{
          const f=92+34*Math.sin(t*4.2)-17*t+3*Math.sin(29*t);
          phase+=2*Math.PI*f/rate;
          const voice=Math.sin(phase)+.61*Math.sin(phase*2+.7*Math.sin(14*t))+.47*Math.sin(phase*3.01);
          return voice*(delay?.049:.20)*Math.sin(Math.PI*t/1.26)**.62*(.87+.13*Math.sin(39*t));
        });
      }
      dust(0,1.38,590,114,.87,1.3,.085,2.2);
      dust(.16,.83,1120,250,.42,2,.13,2);
    },1.45),
    breach:profile(({dust,water})=>{
      dust(0,1.05,124,630,1,.68,.21,2.2);
      dust(.12,.98,590,1840,.54,.7,.21,2.8);
      water(.32,.79,.45);
    },1.12),
    fluke:profile(({dust,mode,water})=>{
      mode(0,.5,177,49,.38,5);dust(0,.68,790,114,1.3,.69,.008,3);
      water(.023,.73,.78);dust(.085,.84,3150,825,.61,.83,.08,3);
    },.95),
    crush:profile(({dust,mode,wood})=>{
      mode(0,.71,119,39,.41,4);mode(.017,.42,233,81,.19);
      dust(.015,.66,505,90,1.3,.78,.01,3);wood(.052,.53,.52);wood(.12,.46,.62);
    },.74),
    hideHit:profile(({dust,mode})=>{
      dust(0,.105,1950,370,.87);mode(0,.21,210,68,.36);
      dust(.025,.29,620,180,1.05,.72);mode(.019,.15,341,153,.12);
    },.32),
    wrist:profile(({dust,mode,water})=>{
      dust(0,.15,2450,760,.86,.62);mode(.004,.22,255,77,.34);
      water(.014,.32,.49);
    },.35),
    suction:profile(({mode,dust})=>{
      dust(0,.28,1300,180,.64,1,.012,3);
      for(const [t,f] of [[0,330],[.045,267],[.123,208]])mode(t,.105,f*1.6,f*.52,.19,4);
    },.26),
    peel:profile(({mode,dust})=>{
      dust(0,.34,380,1660,.55,.84,.061,3);
      for(const [t,f] of [[0,115],[.082,167],[.129,131],[.164,260]])mode(t,.076,f,f*2.6,.17,4);
    },.35),
    linkStrain:profile(({dust,mode})=>{
      dust(0,.47,611,249,.52,1.37,.052,2.9);
      for(let i=0;i<6;i++){
        const f=175+12*i;
        mode(i*.044,.12,f,f*1.09,.109,3,.017);
        mode(i*.044,.095,f*2.4,f*2.54,.058,4,.009);
      }
    },.49),
    linkOpen:profile(s=>{pin(s,0,1.09,.74);pin(s,.12,.8,.65)},.6),
    linkLock:profile(s=>{pin(s,0,.76,.7);pin(s,.082,1,1.08)},.57),
    linkSnap:profile(s=>{
      s.dust(0,.53,340,2260,1.07,.84,.045,3);
      pin(s,.05,.68,1.2);pin(s,.11,1.22,.73);pin(s,.27,.88,.59);
    },.76),
    trainFall:profile(s=>{
      s.dust(0,1.65,425,96,1.14,.72,.07,2.8);
      for(const [i,t] of [0,.12,.31,.39,.62,.85,1.15].entries())pin(s,t,.62+i%3*.26,1-i*.085);
    },1.64),
    incoming:profile(({dust,mode})=>{
      dust(0,.63,2250,520,.61,2,.52,.5);
      mode(0,.63,1290,442,.072,.3,.56);
    },.64),
    wreckWash:profile(({dust,mode,water})=>{
      dust(0,1.35,510,105,1.1,.67,.13,2.3);water(.051,1.06,.57);
      for(let i=0;i<12;i++){
        const f=80+variation()*137;
        mode(.1+.078*i,.16,f,f*1.65,.09,3,.015);
      }
    },1.37),
    haul:profile(s=>{
      s.dust(0,1.57,360,630,.69,1,.14,1.4);
      s.mode(.05,1.45,86,121,.113,1.65,.22);
      for(let i=0;i<12;i++)pin(s,.012+i*.098,.78+i%3*.09,.33-.01*i);
    },1.58),
    chest:profile(s=>{s.water(0,.57,.62);s.wood(.047,.54,.79);pin(s,.11,.95,.45)},.6),
    catchLight:profile(({brass})=>brass(0,440,.205,.54),.55)
  };
  const bossGaps={mantleGroan:5,hideHit:.078,wrist:.13,suction:.19,peel:.18,crush:.43,linkSnap:.16,linkOpen:.12,linkLock:.12,linkStrain:.62};
  const palette={
    // The verdict seal lands at .30s. Keep the high end free for the result cue.
    verdictFlood:profile(({water,dust,mode})=>{
      dust(0,.94,1020,118,.79,.75,.085,2.7);
      water(.02,.67,.48);mode(.025,.88,131,48,.29,3.5,.021);
      for(let i=0;i<6;i++)mode(.17+i*.092,.18,158-i*13,271-i*21,.13-.014*i,4,.012);
    },.97),
    verdictCapsize:profile(({wood,mode,dust,water})=>{
      for(const t of [0,.078,.14,.184])wood(t,.36,1.15-t*2.8);
      mode(.015,.48,106,175,.19,2.6,.13);
      dust(.04,.38,390,1580,.48,1.4,.12,1.7);
      mode(.306,.56,166,54,.47,4);water(.323,.65,.75);
    },1),
    verdictDisabled:profile(({wood,brass,mode,dust})=>{
      for(const t of [0,.13,.21]){
        dust(t,.09,2750,590,.62,.86,.002,4);
        brass(t,464-950*t,.19,.23);wood(t,.34,.83);
      }
      mode(.21,.51,174,54,.36,4);dust(.236,.46,1310,250,.46,.7,.013,4);
    },.73),
    wireLock:profile(({brass,dust,mode})=>{
      dust(0,.21,1400,350,.38,.91,.003,3);
      mode(.025,.47,350,562,.19,4,.014);brass(.04,831,.078,.39);
    },.51),
    wirePart:profile(({dust,mode,wood})=>{
      wood(0,.37,1.2);dust(.01,.32,4800,470,.53,.81,.01,3.6);
      mode(.007,.26,746,411,.136,5);
    },.34),
    wireShear:profile(({dust,mode})=>{
      dust(0,1.23,1640,1940,.45,1.36,.012,.15);
      dust(0,1.23,3750,2930,.21,1.63,.016,.21);
      for(const t of [0,.153,.264,.495,.577,.861,.943]){
        const pitch=640+variation()*110;
        mode(t,.28,pitch,pitch*.92,.039,1.37,.074);
        dust(t,.21,pitch*2.9,pitch*1.8,.38,2.8,.036,1.85);
      }
    },1.23),
    // Keep the two beds distinct while the optional workboat bank decodes.
    cableDrum:profile(({wood,mode})=>{
      for(let i=0;i<12;i++){
        wood(i*.09,.21,.88);
        mode(i*.09,.082,145,106,.11);
      }
    },1.08),
    cableStrain:profile(({dust,mode})=>{
      for(let i=0;i<6;i++){
        dust(i*.16,.16,1260,680,.24,.8,.024,2);
        mode(i*.16,.16,320,355,.09,2.2,.028);
      }
    },.96),
    ...bossCues,
    ...rigCues,
    disabledHull:profile(({mode,dust,wood})=>{
      mode(0,.69,121,38,.32,3.5,.013);dust(0,.56,660,120,.64,.7,.009,3.7);
      wood(.041,.51,.72);wood(.15,.35,.61);wood(.32,.24,.73);
    },.72),
    repair:profile(({wood,mode,dust})=>{
      wood(0,.38,.78);dust(.016,.19,600,1920,.31,.82,.022,3);
      wood(.122,.43,1.1);mode(.13,.24,524,510,.14,5);
    },.38),
    teamMark:profile(({mode,wood})=>{
      wood(0,.2,1.1);mode(.01,.22,588,588,.21,4);mode(.106,.31,784,784,.18,4);
    },.43),
    recordGain:profile(({brass,mode})=>{
      brass(0,392,.21,.34);brass(.09,588,.17,.35);brass(.18,784,.14,.42);
      mode(.23,.28,1176,1176,.075,5);
    },.65),
    techOn:profile(({wood,brass})=>{
      wood(0,.29,.89);brass(.026,330,.17,.25);brass(.092,495,.14,.29);
    },.40),
    techOff:profile(({wood,mode})=>{
      mode(0,.19,460,392,.17,4);wood(.04,.28,.91);mode(.081,.23,294,262,.16,4);
    },.33),
    unfit:profile(({wood,dust,mode})=>{
      wood(0,.38,.82);dust(.015,.16,1300,430,.38,.71,.014,3);
      mode(.04,.17,350,171,.18,4);wood(.115,.22,.71);
    },.24),
    slotLatch:profile(({wood,brass})=>{
      wood(0,.49,.83);wood(.027,.26,1.16);brass(.01,414,.16,.16);
    },.19),
    slotRoll:profile(({wood,dust})=>{
      for(let i=0;i<8;i++){
        wood(i*.083,.18,.86+variation()*.17);
        dust(i*.083,.075,1470,410,.27,.79,.002,2);
      }
    },.664),
    slotCoins:profile(({brass})=>{
      for(const [i,f] of [986,1318,1175].entries())brass(i*.064,f,.15,.21);
    },.35),
    slotHorn:profile(({mode})=>{
      for(const f of [146,220,294])mode(0,.84,f*.96,f,.17,2.3,.08);
    },.85),
    bullet:profile(({dust,mode})=>{
      dust(0,.065,7000,1550,.85,.72,.001,6);
      dust(.002,.11,1450,270,.51,.75,.002,5);
      mode(.003,.085,340,125,.25,5,.003);
    },.12),
    cannon:profile(({dust,mode,wood})=>{
      dust(0,.21,4900,710,.86,.72,.001,5.6);
      dust(.004,.59,590,125,.64,.68,.009,4.2,'lowpass');
      mode(.008,.38,111,43,.41,4.7,.017);
      mode(.009,.21,182,67,.16,5.2,.011);
      wood(.036,.24,.86);
      dust(.087,.68,228,74,.44,.72,.042,3.3,'lowpass');
      dust(.188,.49,860,280,.26,.8,.036,3.4);
    },.8),
    woodBreak:profile(({dust,wood,mode})=>{
      wood(0,.49,.8); wood(.026,.29,1.27);
      dust(.005,.29,4100,520,.65,.81,.002,4.4);
      dust(.039,.19,2400,940,.25,.7,.006,5);
      mode(.012,.26,103,54,.36,5,.01);
    },.36),
    woodHit:profile(({wood,dust})=>{
      wood(0,.52,.74);dust(.014,.18,980,280,.28,.74,.005,4.2);
    },.22),
    iron:profile(({dust,mode,brass})=>{
      dust(0,.16,6200,1390,.7,.84,.001,6);
      mode(.005,.23,244,122,.20,6);
      brass(.004,745,.26,.26);mode(.016,.28,861,819,.115,4.8);
    },.31),
    ricochet:profile(({dust,brass,mode})=>{
      dust(0,.1,5200,2300,.56,.86);brass(.007,1180,.18,.17);
      mode(.022,.20,840,1450,.14,3,.012);
    },.24),
    collision:profile(({mode,dust,wood})=>{
      mode(0,.46,105,44,.49,4,.013);dust(.005,.47,1050,185,.63,.71,.011,3.9);
      wood(.034,.46,.65);wood(.092,.25,1.14);wood(.155,.17,.81);
    },.51),
    scrape:profile(({dust,wood,mode})=>{
      dust(0,.28,940,340,.43,1.15,.034,2.7);wood(.056,.12,.71);wood(.131,.14,1.04);
      mode(.043,.22,153,123,.11,3.9,.037);
    },.31),
    splash:profile(({water,mode,dust})=>{
      mode(0,.14,163,65,.28,5);water(.003,.58,.68);
      dust(.17,.48,1070,480,.25,.75,.048,2.7);
    },.67),
    versusPort:profile(({dust,cloth})=>{
      dust(0,.24,240,1750,.89,.78,.155,1.1);cloth(.05,.19,.29,780,3000);
    },.25),
    versusStarboard:profile(({dust,cloth})=>{
      dust(.016,.22,380,2300,.71,.95,.15,1);cloth(.08,.17,.34,490,1400);
    },.26),
    versusClash:profile(({dust,mode,brass})=>{
      dust(0,.14,4600,750,.63,1.2,.002,5);mode(0,.48,170,63,.52,4);
      brass(.008,293.66,.19,.65);brass(.026,440,.13,.77);
      mode(.006,.29,1190,1162,.075,5);dust(.035,.55,1800,230,.31,.72,.025,4);
    },.81),
    abyssFocus:profile(({mode,dust})=>{
      dust(0,1.22,220,1160,.55,.72,.72,1.45);
      mode(.04,1.16,129,67,.25,1.55,.43);
      mode(.21,.97,182,98,.11,2,.32);
    },1.23),
    abyssRise:profile(({mode,dust,water})=>{
      mode(0,2.15,48,104,.41,1.9,.28);
      dust(.04,1.85,1250,330,.44,.75,.26,2.1);
      water(.48,1.38,.64);
      mode(1.06,.95,155,43,.32,2,.08);
    },2.2),
    abyssGrip:profile(({mode,dust,wood})=>{
      // The frame twists against the coils before the keel gives way.
      mode(0,.81,94,137,.21,1.9,.32);mode(.11,.57,221,164,.12,2.2,.19);
      dust(.03,.66,390,1170,.61,1.3,.32,1.8);
      for(const [i,t] of [.04,.18,.31,.39,.445,.48].entries())wood(t,.21+i*.058,.98-i*.081);
    },.82),
    abyssPlunge:profile(({mode,dust,water,wood})=>{
      wood(0,.83,.62);wood(.054,.51,.81);mode(0,.93,174,47,.67,4.2);
      dust(0,.72,1150,98,.88,.65,.016,3);water(.035,.81,.84);
      mode(.135,1.03,116,49,.24,3,.084);
      dust(.2,1,580,87,.97,.84,.12,2.3,'lowpass');
      for(let i=0;i<8;i++){
        const f=163+variation()*180;
        mode(.33+i*.091,.17,f*.66,f,.085-i*.008,4,.008);
      }
    },1.21),
    sink:profile(({mode,wood,water,dust})=>{
      wood(.01,.52,.62);wood(.15,.34,.73);wood(.27,.31,.52);
      mode(.025,1.28,75,39,.38,3.2,.055);water(.19,1.19,.72);
      dust(.42,1.01,403,89,.51,1.1,.12,2.4,'lowpass');
    },1.49),
    turn:profile(({wood,cloth})=>{wood(0,.22,1.12);cloth(.009,.13,.13,570,820);},.16),
    cast:profile(({cloth,water,wood})=>{cloth(0,.26,.44);wood(.015,.22,.87);water(.13,.44,.57);},.60),
    winch:profile(({wood,brass})=>{wood(0,.28,1.09);brass(.011,660,.10,.072);},.11),
    catch:profile(({water,brass})=>{water(0,.32,.52);brass(.056,518,.155,.22);},.35),
    skill:profile(({wood,mode,brass})=>{
      wood(0,.26,.82);mode(.015,.32,111,224,.19,3.3,.035);brass(.052,294,.23);brass(.12,441,.18,.36);
    },.53),
    raidPing:profile(({mode,brass})=>{
      mode(0,.05,2240,880,.14,5,.001);
      mode(.014,.19,685,1160,.24,3.8,.005);
      brass(.078,1217,.18,.32);
      mode(.095,.39,1819,1785,.065,5,.008);
    },.51),
    ready:profile(({wood,brass})=>{wood(0,.15,1.23);brass(.027,588,.16,.22);},.26),
    countdown:profile(({wood,mode})=>{wood(0,.16,1.4);mode(0,.13,880,880,.27,4);},.15),
    click:profile(({wood,brass})=>{wood(0,.28,1.16);brass(.007,463,.11,.12);},.15),
    back:profile(({wood,brass})=>{wood(0,.26,.82);brass(.03,291,.11,.14);},.19),
    chart:profile(({cloth})=>{cloth(0,.20,.34,880,510);},.21),
    talent:profile(({dust,mode})=>{
      // A card brushing the table, then two soft, pitched taps.
      dust(0,.13,1150,420,.29,.72,.018,2.6);
      mode(.018,.14,308,294,.22,4,.008);
      mode(.066,.21,446,440,.15,4.5,.012);
    },.28),
    grab:profile(({wood,cloth})=>{wood(0,.32,.71);cloth(.006,.12,.18,510,810);},.17),
    fit:profile(({wood,brass,dust})=>{
      wood(0,.43,.77);dust(.026,.08,3700,1100,.33,.87);brass(.05,402,.25,.26);
    },.33),
    deny:profile(({wood,mode})=>{wood(0,.29,.7);mode(.012,.19,190,128,.27,3.5,.011);wood(.089,.13,.65);},.22),
    draw:profile(({cloth,wood})=>{
      cloth(0,.18,.43,790,2460);cloth(.055,.27,.51,1650,630);wood(.114,.23,1.15);
    },.34),
    card:profile(({cloth,wood,brass})=>{cloth(0,.14,.52,670,1820);wood(.054,.38,1.43);brass(.062,494,.17,.22);},.32),
    rare:profile(({cloth,wood,brass})=>{
      cloth(0,.18,.48,750,2080);wood(.055,.37,1.38);
      brass(.054,523,.22,.36);brass(.102,659,.24,.37);brass(.157,784,.20,.40);
    },.58),
    level:profile(({brass})=>{brass(0,392,.28);brass(.083,494,.27,.34);brass(.17,587,.26,.45);},.65),
    launch:profile(({brass,cloth,wood})=>{
      wood(0,.34,.66);cloth(.02,.35,.41,510,1230);brass(.043,196,.31,.52);brass(.17,294,.23,.54);
    },.74),
    wave:profile(({wood,brass})=>{wood(0,.29,.65);brass(.012,220,.34,.75);brass(.124,330,.19,.54);},.80),
    warning:profile(({brass,mode})=>{
      mode(0,.62,131,110,.21,2.9,.035);brass(.014,277,.30,.22);brass(.19,262,.27,.28);
    },.66),
    victory:profile(({brass})=>{
      brass(0,261.6,.31,.61);brass(.144,329.6,.26,.50);brass(.272,392,.27,.68);brass(.402,523.3,.21,.71);
    },1.15),
    loss:profile(({brass,mode})=>{
      mode(0,1.09,111,52,.24,2.8,.057);brass(.03,261.6,.24,.43);brass(.21,196,.24,.51);brass(.39,130.8,.22,.68);
    },1.13)
  };

  const recordings=new Map();
  const accents={perforate:'puncture',rend:'shred',skipHit:'ricochet',
    piercing:'pierceReport',ricochet:'skipReport',swell:'waveReport',
    explosive:'blastReport',heavy:'heavyReport',train:'trainGun'};
  const intervals={wirePart:.19,wireLock:.29,oilSplash:.38,chainBreak:.22,disabledHull:.42,teamMark:.45,repair:.21,
    skipWater:.055,chainPull:.38,hammerWood:.16,hammerSteel:.16,hammerHole:.18,
    allyGun:.14,dent:.09,puncture:.084,shred:.12,shellFracture:.15,armTear:.23,
    finTear:.26,clawLost:.24,trainShed:.3,trainFrame:.16,armHit:.085,eyeHit:.11,
    cupHit:.12,ventHit:.16,organHit:.085,gillHit:.084,shellHit:.08,whaleHide:.082,
    gunLost:.18,barrelLost:.125,fleshRam:.25,fleshBlade:.17,sawShell:.18,sawHide:.18,
    whaleBreath:1,crabFall:1};
  const fallback={clawArrival:'warning',opposingGun:'cannon',opposingBullet:'bullet',ironBreak:'iron',ramWood:'collision',ramIron:'iron',bladeWood:'woodBreak',bladeIron:'iron',
    skipReport:'ricochet',pierceReport:'bullet',heavyReport:'collision',blastReport:'woodBreak',waveReport:'splash',
    dent:'iron',puncture:'woodHit',shred:'woodBreak',chainPull:'winch',hammerHole:'woodBreak',
    finTear:'peel',armTear:'peel',whaleBreath:'jetOpen',diveWake:'splash',whaleRush:'sweepWake',tailLift:'crestLift',
    fleshRam:'crush',fleshBlade:'hideHit',sawHide:'hideHit',sawShell:'iron',trainGun:'linkStrain',
    claw_sweep:'sweepWake',claw_pinch:'linkOpen',claw_smash:'lashAir',claw_hook:'lanceAir',
    claw_shove:'riseWake',claw_disarm:'linkStrain',claw_breach:'wrist',
    metalScrape:'scrape',metalCrash:'collision',paddle:'splash',plunge:'splash',blast:'cannon',underwater:'sink',
    allyGun:'cannon',tube:'splash',hammerWood:'collision',hammerSteel:'iron',gunLost:'gunRip',
    barrelLost:'iron',whaleHide:'hideHit',eyeHit:'hideHit',armHit:'hideHit',organHit:'hideHit',
    gillHit:'hideHit',cupHit:'suction',ventHit:'peel',shellHit:'iron',shellFracture:'linkSnap',
    clawLost:'linkSnap',crabFall:'sink',trainJoint:'iron',trainFrame:'iron',trainPontoon:'iron',
    trainShed:'linkSnap',sprint:'skill',ballast:'deckGulp',smokeOpen:'skill',smokeClose:'back',
    liftBow:'skill',jumpBow:'crestLift',pushSea:'splash',boost:'skill',reloadFast:'skill'};
  // Keep the lazy placeholder for retries. Share the script request across
  // mixer restarts, but only publish buffers decoded for the current mixer.
  function bankLoader(id,available,decode){
    let request,loading,ready,retryTimer,failures=0,nextTry=0;
    function fetchScript(source){
      return new Promise((resolve,reject)=>{
        const script=document.createElement('script');
        script.src=source.dataset.src;
        if(id==='foley-bank')script.fetchPriority='low';
        script.onload=()=>available()?resolve():reject(new Error(id));
        script.onerror=()=>{script.remove();reject(new Error(id));};
        source.after(script);
      }).finally(()=>{request=null;});
    }
    async function load(){
      const mixer=context;
      if(!mixer||ready===mixer||loading===mixer||muted||document.hidden||performance.now()<nextTry)return;
      const source=document.getElementById(id);
      if(!source&&!available())return;
      clearTimeout(retryTimer);
      loading=mixer;
      try{
        if(!available())await (request??=fetchScript(source));
        if(context!==mixer)return;
        await decode(mixer);
        if(context!==mixer)return;
        ready=mixer;
        failures=nextTry=0;
      }catch(error){
        if(context!==mixer)return;
        // Two automatic retries. After that, rate-limit retries on later gestures.
        const delay=[350,1500][failures++];
        nextTry=performance.now()+(delay??15000);
        if(delay)retryTimer=setTimeout(()=>{
          if(context===mixer){nextTry=0;load();}
        },delay);
        else console.warn('Using fallback sounds for '+id,error);
      }finally{
        if(loading===mixer)loading=null;
      }
    }
    return {load,get ready(){return !!context&&ready===context;}};
  }
  const fleetBank=bankLoader('foley-bank',()=>typeof emberFoley!=='undefined',loadRecordings);
  const bioBank=bankLoader('bio-bank',()=>typeof emberBioFoley!=='undefined',m=>loadRecordings(m,emberBioFoley));
  const tackleBank=bankLoader('tackle-bank',()=>typeof emberTackleFoley!=='undefined',m=>loadRecordings(m,emberTackleFoley));
  let tackle=null;
  function warmTackle(){
    if(!globalThis.EmberwakeTackleAudio)return;
    tackle??=EmberwakeTackleAudio.create(emberAudio);
    tackleBank.load();
  }
  function resetTackle(retire=false,listener){
    if(!tackle)return;
    // A last-hit explosion can clear the wave before the visible frame mixes.
    if(listener)tackle.frame(0,[],listener);
    tackle.reset();
    if(retire)tackle=null;
    for(const ch of [rigSounds.cableDrum,rigSounds.cableStrain]){
      ch.level=0;
      if(ch.voice)releaseRigVoice(ch);
    }
  }
  // Web Audio resamples to the output device. The manifest uses seconds.
  async function loadRecordings(mixer,library=emberFoley){
    let bytes;
    if(Uint8Array.fromBase64)bytes=Uint8Array.fromBase64(library.mp3);
    else{
      const binary=atob(library.mp3);
      bytes=new Uint8Array(binary.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
    }
    const bank=await mixer.decodeAudioData(bytes.buffer);
    if(mixer!==context)return;
    const data=bank.getChannelData(0),rate=bank.sampleRate;
    for(const [name,ranges] of Object.entries(library.clips)){
      const clips=ranges.map(([offset,duration])=>{
        const start=Math.round(offset*rate),length=Math.round(duration*rate);
        if(start<0||length<=0||start+length>data.length)throw new Error('Incomplete audio clip: '+name);
        const clip=mixer.createBuffer(1,length,rate);
        clip.copyToChannel(data.subarray(start,start+length),0);
        return clip;
      });
      recordings.set(name,{clips,next:0});
    }
  }
  function bufferFor(name){
    const set=recordings.get(name);
    if(set){
      const clip=set.clips[set.next];
      set.next=(set.next+1)%set.clips.length;
      return clip;
    }
    name=fallback[name]??(name.startsWith('strike_')?'crush':name);
    if(buffers.has(name))return buffers.get(name);
    if(!Object.hasOwn(palette,name))return null;
    const {make,length}=palette[name];
    const sound=builder(length);
    make(sound);
    const buffer=context.createBuffer(1,sound.samples.length,sound.rate);
    buffer.getChannelData(0).set(sound.samples);
    buffers.set(name,buffer);
    return buffer;
  }
  // Isolated from the supplied recording. Keep the synthesized fallback until decoded.
  async function loadRaidPing(engine){
    const encoded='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';
    try{
      const bytes=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      const clip=await engine.decodeAudioData(bytes.buffer);
      if(context===engine)recordings.set('raidPing',{clips:[clip],next:0});
    }catch{ /* fallback in palette */ }
  }
  const init=guardAudio(()=>{
    const AudioEngine=window.AudioContext??window.webkitAudioContext;
    if(!AudioEngine||context||unavailable)return;
    context=new AudioEngine();
    const mixer=context;
    mixer.onstatechange=guardAudio(()=>{
      if(mixer!==context)return;
      window.dispatchEvent(new Event('emberwake-audio-state'));
      if(mixer.state==='running'){
        target(master.gain,outputLevel(),.022);
        const cues=[...recentCues];
        recentCues.clear();
        for(const [name,{expires,options}] of cues){
          if(expires>=performance.now())play(name,options);
        }
      }else resumeAudio();
    });
    master=context.createGain();
    master.gain.value=outputLevel();
    const compressor=context.createDynamicsCompressor();
    compressor.threshold.value=-15;compressor.knee.value=11;compressor.ratio.value=5;
    compressor.attack.value=.006;compressor.release.value=.19;
    compressor.connect(master).connect(context.destination);
    deckBus=context.createGain();deckBus.gain.value=.68;deckBus.connect(compressor);
    battleBus=context.createGain();battleBus.gain.value=.86;battleBus.connect(compressor);
    bioBus=context.createGain();
    bioBus.gain.value=.8;
    const limiter=context.createDynamicsCompressor();
    limiter.threshold.value=-15;
    limiter.ratio.value=5;limiter.attack.value=.004;limiter.release.value=.14;
    bioBus.connect(limiter).connect(battleBus);
    loadRaidPing(context);
  },true);
  function resumeAudio(gesture=false){
    if(!context||muted||document.hidden||['running','closed'].includes(context.state))return;
    const now=performance.now();
    if(!gesture&&now<nextResume)return;
    nextResume=now+500;
    context.resume().catch(()=>{});
  }
  function unlock(){
    if(muted||document.hidden)return;
    if(unavailable&&performance.now()<nextMixerRetry)return;
    retry();
  }
  function cancelMixerRetry(){
    clearTimeout(mixerRetryTimer);
    mixerRetryTimer=undefined;
  }
  function scheduleMixerRetry(){
    if(!initializationFailed||muted||document.hidden||mixerRetryTimer!==undefined)return;
    mixerRetryTimer=setTimeout(guardAudio(()=>{
      mixerRetryTimer=undefined;
      retry();
    }),mixerRetryInterval);
  }
  // Called from a user action or a timed retry after an initialization error.
  function retry(){
    if(muted||document.hidden)return;
    cancelMixerRetry();
    if(unavailable||context?.state==='closed'){
      unavailable=false;context=null;engine=null;noise=null;lastPhase=null;lastMixUpdate=-1;nextResume=0;
      recentCues.clear();
      buffers.clear();recordings.clear();slotBank.clear();lastCue.clear();voices.clear();
      bioLoops.clear();bioTimes.clear();bioVoices.clear();
      flights.clear();battleVoices.clear();rigHits.clear();slotVoices.clear();cinemaVoices.clear();
      for(const ch of channels){ch.voice=null;ch.level=0;}
    }
    init();
    if(!context){scheduleMixerRetry();return;}
    initializationFailed=false;
    resumeAudio(true);
    fleetBank.load();
    bioBank.load();
    if(tackle)tackleBank.load();
  }
  function setMuted(value){
    muted=value;
    try{localStorage.setItem(storageKey,muted?'1':'0');}catch{}
    if(!muted){unlock();scheduleMixerRetry();}
    else{cancelMixerRetry();recentCues.clear();resetBattle();stopSlot();}
    if(context)target(master.gain,outputLevel(),.022);
  }
  function setVolume(value){
    if(!Number.isFinite(value))return;
    const percent=clamp(Math.round(value),0,100);
    // Keep the last audible setting for the pause menu's unmute button.
    if(percent>0&&percent!==volumePercent){
      volumePercent=percent;
      try{localStorage.setItem(volumeKey,String(percent));}catch{}
    }
    if(muted!==(percent===0))setMuted(percent===0);
    else if(context)target(master.gain,outputLevel(),.022);
  }
  // The local sound check measures the master bus during a short existing cue.
  async function testOutput(){
    const report=peak=>({
      result:muted?'muted':document.hidden?'hidden':peak==null?'unavailable':
        context?.state!=='running'?'not-running':peak>=.001*volumePercent/100?'signal':'silent',
      state:unavailable||!(window.AudioContext??window.webkitAudioContext)?'unavailable':context?.state??'idle',
      volume:muted?0:volumePercent,fleet:fleetBank.ready,bio:bioBank.ready,
      hidden:document.hidden,focused:document.hasFocus(),peak:peak==null?null:+peak.toFixed(5)
    });
    if(muted||document.hidden)return report(0);
    if(!context||context.state!=='running')retry();
    const mixer=context,bus=master;
    if(!mixer)return report(null);
    const pause=()=>new Promise(resolve=>setTimeout(resolve,20));
    const start=performance.now();
    while(context===mixer&&mixer.state!=='running'&&!document.hidden&&performance.now()-start<800)await pause();
    if(context!==mixer||mixer.state!=='running'||muted||document.hidden)return report(0);
    let meter;
    try{
      meter=mixer.createAnalyser();
      bus.connect(meter);
      const samples=new Float32Array(meter.fftSize);
      play('card',{volume:.75});
      const until=performance.now()+480;
      let peak=0;
      do{
        await pause();
        meter.getFloatTimeDomainData(samples);
        for(const sample of samples)peak=Math.max(peak,Math.abs(sample));
      }while(context===mixer&&!muted&&!document.hidden&&performance.now()<until);
      return report(peak);
    }catch{
      return report(null);
    }finally{
      if(meter)try{bus.disconnect(meter);}catch{}
    }
  }
  const recoverOutput=guardAudio(()=>{
    if(document.hidden){cancelMixerRetry();recentCues.clear();stopFlights();mixRig(false);stopCinema();}
    else scheduleMixerRetry();
    if(context)target(master.gain,outputLevel(),.025);
    resumeAudio(true);
    fleetBank.load();
    bioBank.load();
    if(tackle)tackleBank.load();
  });
  document.addEventListener('visibilitychange',recoverOutput);
  window.addEventListener('pageshow',recoverOutput);
  window.addEventListener('focus',recoverOutput);
  const cinemaVoices=new Set();
  function stopCinema(){
    for(const [name,cue] of recentCues)if(cue.options.cinema)recentCues.delete(name);
    for(const source of cinemaVoices)source.stop();
    cinemaVoices.clear();
  }
  // Cross times on the animation clock, never queue timers past a closed scene.
  // Clips that resume directly at the crane skip the entire volley.
  function salvage(mode,prev,t){
    function cue(at,name,volume,rate=1,pan=0){
      if(prev<at&&t>=at)play(name,{volume,rate,pan,cinema:true});
    }
    if(mode===3){
      for(const [i,k] of [0,6,12,16].entries()){
        const at=.84+k*.048;
        cue(at,'blast',.61,1.06-.085*i);
        cue(at+.05,'linkSnap',.53,.96-.05*i);
      }
    }else{
      for(const [i,at] of [.92,1.15,1.38].entries()){
        const pan=[-.29,.29,0][i];
        cue(at-.64,'incoming',.52,1.02-.035*i,pan-.12);
        cue(at,'blast',i===2?.97:.75,1.04-.09*i,pan);
        cue(at+.036,mode?'hideHit':'ironBreak',.62,.82,pan);
      }
    }
    cue(1.87,'wreckWash',.91);
    cue(2.85,'haul',.76);
    for(let i=0;i<3;i++){
      const lift=2.93+.22*i,pan=(i-1)*.48;
      cue(lift+.65,'chest',.78,1-.06*i,pan);
      cue(lift+1.14,'catchLight',.72,[.75,.94,1.12][i],pan);
    }
  }
  function play(name,{volume=1,pan=0,distance=0,rate=1,battle=false,cinema=false,ammo,texture,wet=false}={}){
    if(!name||!context||muted||document.hidden||volume<.015)return;
    if(context.state!=='running'){
      if(context.state!=='closed'){
        if(recentCues.size>=4&&!recentCues.has(name))recentCues.delete(recentCues.keys().next().value);
        recentCues.set(name,{expires:performance.now()+180,options:{volume,pan,distance,rate,battle,cinema,ammo,texture,wet}});
        resumeAudio();
      }
      return;
    }
    const at=context.currentTime;
    // Treat a simultaneous broadside as one report. Preserve the quieter
    // distinct layers of an impact, even if they land in the same frame.
    const limit=battle?4:name==='rare'||name==='card'?5:2;
    const bladeIron=name==='bladeIron';
    const tooth=name==='sawSteel'||name==='sawBite';
    // Independent report groups keep both sides audible on simultaneous salvos.
    const automatic=name==='bullet'||name==='opposingBullet';
    const mainGun=name==='cannon'||name==='opposingGun';
    const minGap=name==='deckGulp'?.39:name==='jetHit'?.22:name==='paddle'?.28:(bladeIron||tooth)?.14:
      automatic?.068:mainGun?.045:battle?.022:.045;
    const gap=intervals[name]??(Object.hasOwn(raidCues,name)?(name==='cageSurf'?.31:.15):(bossGaps[name]??minGap));
    if((lastCue.get(name)??-Infinity)+gap>at)return;
    const count=voices.get(name)??0;
    if(count>=limit)return;
    const buffer=bufferFor(texture??name)??(texture&&bufferFor(name));
    if(!buffer)return;
    lastCue.set(name,at);
    voices.set(name,count+1);
    const mixer=context;
    const source=context.createBufferSource(),gain=context.createGain();
    const filter=context.createBiquadFilter(),stereo=context.createStereoPanner?.();
    source.buffer=buffer;
    source.playbackRate.value=name==='raidPing'?1:rate*(.955+variation()*.09);
    gain.gain.value=battle?volume/Math.sqrt(1+count*.65):volume;
    // The audition page can play loop samples once, with no hard cut at the seam.
    if(cinema&&['leakFlow','torpedoDrive','cutWet','cutShell','chainTrack','torchFlow','oilFire'].includes(name)){
      gain.gain.setTargetAtTime(0,at+Math.max(.1,buffer.duration/source.playbackRate.value-.15),.024);
    }
    filter.type='lowpass';filter.frequency.value=clamp(13500/(1+distance*.065),690,13500);filter.Q.value=.32;
    if(name==='opposingGun'||name==='opposingBullet'){
      // Keep distant reports readable over engine noise without a sharp attack.
      filter.frequency.value=Math.min(filter.frequency.value,4850);
      gain.gain.value*=1+Math.min(distance/90,.34);
    }
    if(bladeIron){
      // Keep the initial weight, then damp the ringing plate between contacts.
      source.playbackRate.value*=.89;
      filter.frequency.value=Math.min(filter.frequency.value,1750);
      filter.Q.value=-3;
      gain.gain.value*=.80;
      gain.gain.setTargetAtTime(0,at+.105,.17);
    }
    source.connect(filter).connect(gain);
    const bus=texture?bioBus:battle?battleBus:deckBus;
    if(texture){
      bioVoices.add(source);
      if(wet)filter.frequency.value=Math.min(filter.frequency.value,1760);
    }else if(battle&&(mainGun||name==='warning'||Object.hasOwn(raidCues,name))){
      const g=bioBus.gain;
      g.cancelScheduledValues(at);g.setTargetAtTime(mainGun?.54:.39,at,.009);
      g.setTargetAtTime(.80,at+(mainGun?.09:.22),.078);
    }
    if(battle)battleVoices.add(source);
    if(battle&&(Object.hasOwn(rigCues,name)||Object.hasOwn(bossCues,name)))rigHits.add(source);
    if(battle&&Object.hasOwn(raidCues,name))raidImpacts.add(source);
    if(cinema)cinemaVoices.add(source);
    if(stereo){stereo.pan.value=pan;gain.connect(stereo).connect(bus);}else gain.connect(bus);
    source.onended=()=>{
      bioVoices.delete(source);
      battleVoices.delete(source);
      cinemaVoices.delete(source);
      rigHits.delete(source);
      if(context===mixer)voices.set(name,(voices.get(name)??1)-1);
      source.disconnect();filter.disconnect();gain.disconnect();stereo?.disconnect();
    };
    source.start();
    if(name==='whaleCall'||name==='whaleFall'){
      play('whaleBreath',{volume:volume*.43,pan,distance,rate:name==='whaleFall'?.59:.92,battle,cinema});
    }
    // Layer a propellant / breach transient only on an accepted report.
    if(ammo&&accents[ammo])play(accents[ammo],{volume:volume*.68,pan,distance,rate,battle,cinema});
  }

  function makeNoise(){
    // Reuse the noise source for machinery and projectile air.
    const size=context.sampleRate*6;
    noise=context.createBuffer(1,size,context.sampleRate);
    const data=noise.getChannelData(0);
    for(let i=0;i<size;i++)data[i]=variation()*2-1;
    return noise;
  }
  function loop(bus,type,frequency,q=1,buffer=noise??makeNoise()){
    const source=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();
    const stereo=context.createStereoPanner?.();
    source.buffer=buffer;source.loop=true;
    filter.type=type;filter.frequency.value=frequency;filter.Q.value=q;
    gain.gain.value=0;
    source.connect(filter).connect(gain);
    if(stereo)gain.connect(stereo).connect(bus);else gain.connect(bus);
    source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();stereo?.disconnect();};
    source.start(context.currentTime,variation()*buffer.duration);
    return {source,filter,gain,stereo};
  }
  function target(parameter,value,time=.10){
    parameter.setTargetAtTime(value,context.currentTime,time);
  }
  // Mix only the strongest contact of each kind per simulation frame. A pair of
  // wheels or several nearby ships still share one continuous voice per kind.
  // One continuous bed per tool, shared across teeth, and two fire layers.
  // Only the strongest contact in each mix interval controls a bed.
  let bioBus,hotSites=new WeakMap(),bearings=new WeakMap();
  const bioLoops=new Map(),bioTimes=new Map(),bioVoices=new Set();
  const sat=x=>clamp(x,0,1);
  // Continue to give material feedback while the optional bank is loading.
  const bioFallback={tickPlate:'iron',tickBrittle:'dent',tickHide:'hideHit',tickSoft:'cupHit',
    tickCord:'armHit',bioPlate:'shellHit',bioBrittle:'shellHit',bioHide:'whaleHide',
    bioSoft:'organHit',bioCord:'armHit',bioSplit:'linkSnap',bioRip:'peel',bioDive:'deckGulp',
    bioBurst:'crush',bioSteam:'oilSplash',bioSnuff:'oilSplash',bioPull:'peel',bioVoice:'mantleGroan'};
  function bioCue(group,gap,texture,level,rate,pos,name=texture,critical=false){
    const now=context.currentTime;
    if(level*pos.volume<.015||bioVoices.size>=(critical?13:9)||(bioTimes.get(group)??-Infinity)+gap>now)return;
    bioTimes.set(group,now);
    const sample=recordings.has(texture)?texture:bioFallback[texture]??texture;
    play(name,{...pos,texture:sample,volume:level*pos.volume/Math.sqrt(1+bioVoices.size*.13),rate,battle:true});
  }
  function bioFade(ch){
    if(!ch.voice)return;
    target(ch.voice.gain.gain,0,.014);
    ch.voice.source.stop(context.currentTime+.072);
    ch.voice=null;
  }
  function bioFeed(key,clip,level,rate,pos,hold,release){
    if(level*pos.volume<.012)return;
    let ch=bioLoops.get(key);
    if(!ch)bioLoops.set(key,ch={});
    const volume=level*pos.volume;
    if(!ch.pending||volume>ch.pending.volume)ch.pending={clip,volume,rate,pos,hold,release};
  }
  function mixCreatures(active){
    for(const [key,ch] of bioLoops){
      if(!active){bioFade(ch);bioLoops.delete(key);continue;}
      const now=context.currentTime,hit=ch.pending;
      ch.pending=null;
      if(!hit){
        if(ch.follow&&!ch.follow())ch.until=0;
        // Successive teeth can skip individual solver steps. At a low render
        // rate do not treat one slow frame as an entire disengagement.
        if(now<ch.until||key==='chain'&&++ch.gap<=2&&now<ch.until+.16)continue;
        bioFade(ch);bioLoops.delete(key);
        if(ch.release)bioCue('out'+key,.14,ch.release,.35,.92,ch.pos);
        continue;
      }
      const {clip,volume,rate,pos,hold,release}=hit;
      ch.gap=0;ch.until=now+hold;ch.release=release;ch.pos=pos;ch.follow=pos.follow;
      const id=recordings.has(clip)||Object.hasOwn(palette,clip)?clip:({filePlate:'cutShell',wheelPlate:'cutShell',
        wheelSoft:'cutWet',fileSoft:'cutWet',bioDrag:'cutWet'})[clip]??'oilFire';
      if(id!==ch.id||!ch.voice){
        const buf=bufferFor(id)??bufferFor('sawCut');
        bioFade(ch);ch.id=id;
        ch.voice=loop(bioBus,'lowpass',4500,.6,buf);
      }
      const v=ch.voice;
      target(v.gain.gain,volume,.027);
      target(v.source.playbackRate,rate,.052);
      target(v.filter.frequency,pos.wet?1450:Math.max(2000,7800/(1+pos.distance*.065)),.037);
      if(v.stereo)target(v.stereo.pan,pos.pan,.045);
    }
  }
  const riderCycles=new WeakMap();
  const riderEffort={mantle:'riderMantle',arm:'riderArm',crab:'riderCrab',shrimp:'riderShrimp',whale:'riderWhale'};
  // fired stays true through the follow-through. Retain the cycle across contact
  // changes and pauses, even if muted when the impulse was applied.
  function riderKick(c,audible){
    const a=c.enemy.rider;
    if(!a?.fired||!(a.cycles>(riderCycles.get(a)??0)))return;
    riderCycles.set(a,a.cycles);
    const clip=riderEffort[a.kind];
    if(!audible||!clip)return;
    const force=sat((a.reach?.length()??4)/6);
    bioCue('riderKick',.10,clip,.53+.38*force,1.07-.13*force,
      {volume:1,distance:0,pan:-.24*c.side},clip,true);
  }
  // All wounds arrive once through creature().
  function ride(body,dt,vx,vz,canSplash){
    const audible=context?.state==='running'&&!muted&&!document.hidden;
    for(const c of body.contacts)riderKick(c,audible);
    if(!audible)return;
    let state=bearings.get(body);
    if(!state)bearings.set(body,state={gap:0,peak:0});
    if(state.frame===body.frame)return;
    state.frame=body.frame;
    const pos={volume:1,distance:0,pan:0};
    if(body.contacts.length){
      let strain=0,slip=0,side=0,hard=false,weight=0;
      for(const c of body.contacts){
        const v=c.surfaceVelocity,share=c.share;
        strain+=share*sat(.23+c.load*3+Math.max(0,c.closing)*.09+Math.sqrt(c.effectiveMass)*.05);
        slip+=share*Math.hypot(vx-v.x,vz-v.z);
        side+=share*c.side;
        if(share>weight){
          weight=share;
          const m=c.object.userData;
          hard=c.enemy.tailSwimmer?!m.anatomy&&!/^(gill|heart|eye)/.test(c.object.name):
            !m.tissueHost&&(m.region==='shell'||m.region==='guard'||!!m.binding);
        }
      }
      pos.pan=-.36*side;
      state.gap=0;state.loaded=true;state.peak=Math.max(state.peak,body.lift);
      bioFeed('bearing','keelBearing',.16+.26*strain,.98-.22*strain,pos,.055);
      if(slip>.22&&!bioLoops.has('chain')){
        const speed=sat((slip-.22)/4);
        bioFeed('skid',hard?'keelScuff':'bioDrag',(.12+.35*speed)*(.55+strain),.72+.46*speed,pos,.05);
      }
      return;
    }
    if(!state.loaded&&!state.peak)return;
    state.gap+=dt;
    // A rising animal can skip a support frame as the nearest triangle changes.
    // Wait for the solver's separation interval or a real drop back to float.
    const returned=!body.lift&&canSplash&&state.peak>.12&&state.gap>=.09;
    if(state.loaded&&(state.gap>=.18||returned)){
      state.loaded=false;
      if(state.peak>.08)bioCue('unload',.65,'keelLiftOff',.56,.94,pos);
    }
    if(!body.lift&&(!canSplash||state.gap>=.09)){
      if(returned)bioCue('returnWater',.47,'hullLanding',.36+.46*sat(state.peak/1.6),.88,pos);
      state.peak=0;
    }
  }
  function tissueTone(e){
    const part=e.tissue??'';
    if(/shell|plate|carapace|chitin|armor/i.test(part))
      return e.brittle>.16||e.breach>.26||e.depth-e.step>.07?'Brittle':'Plate';
    if(/arm|tendon|fin|ligament|connect|tentacle|fiber|sucker|fascia/i.test(part))return 'Cord';
    if(/hide|skin|mantle/i.test(part))return 'Hide';
    return 'Soft';
  }
  // A heat event describes the material. Playback follows live, attached fuel
  // patches, including residual fire between damage ticks and after shutoff.
  function creature(e,listener){
    if(!e?.point||!listener)return;
    if(e.family==='heat'&&e.mesh){
      let sites=hotSites.get(e.mesh);
      if(!sites)hotSites.set(e.mesh,sites=new Map());
      if(sites.size>=80)sites.delete(sites.keys().next().value);
      sites.set(e.anchor?.at??0,e);
    }
    if(!context||context.state!=='running'||muted||document.hidden)return;
    const dx=e.point.x-listener.x,dz=e.point.z-listener.z,distance=Math.hypot(dx,dz);
    const wet=!!(e.wet||e.submerged),far=e.remote?.56:1;
    const pos={volume:far/(1+(distance/35)**2),distance,pan:clamp(-dx/22,-.86,.86),wet,follow:e.follow};
    if(pos.volume<.035)return;
    const cue=(key,gap,clip,gain,pitch=1,name,priority)=>bioCue(key,gap,clip,gain,pitch,pos,name,priority);
    if(e.kind==='quench'){cue('snuff',.24,'bioSnuff',.67,.87);return;}
    if(e.kind==='reaction'){cue('voice',4.8,'bioVoice',.47,e.pitch??.92);return;}
    if(e.kind==='fire'){
      const patch=e.patch,site=patch?.site??patch?.anchor;
      const state=hotSites.get(e.mesh)?.get(site?.at??0)??e;
      const material=tissueTone(state),hard=material==='Plate'||material==='Brittle';
      // Use the same heat and oil window as the visible beads on the tissue.
      const heat=.035+.33*(state.temperature||0)+.87*(state.char||0);
      const smooth=(a,b)=>{const x=sat((heat-a)/(b-a));return x*x*(3-2*x);};
      const dry=smooth(.49,.98),oil=smooth(.085,.37)*(1-dry);
      const power=sat(e.level??1),volume=(.22+.19*power)*power;
      if(e.fresh)cue('steam',.29,'bioSteam',.48,hard?1.14:.9);
      bioFeed('surface',hard||dry>.69?'bioDry':'bioSizzle',volume,hard?1.26:1.04-.27*dry,pos,0);
      if(hard){
        if((state.temperature>.2||state.brittle>.08)&&context.currentTime>=(bioTimes.get('fissure')??0)){
          bioTimes.set('fissure',context.currentTime+.28+variation()*.57);
          cue('check',.23,'tickBrittle',.18+.11*variation(),.93+.35*variation());
        }
      }else if(oil>.05){
        bioFeed('oil','bioBubble',.41*power*oil*(state.whale?1:e.mesh?.userData.tissueHost?.userData.scan?1.15:.71),.78+.31*dry,pos,0);
      }
      return;
    }
    const tone=tissueTone(e),hard=tone==='Plate'||tone==='Brittle';
    const breach=hard&&e.breach>=1&&e.tissue!=='shellEdge';
    const torn=!hard&&(e.failed||e.residual>0||e.breach>=1||tone!=='Hide'&&(e.deepLoss>0||e.penetrated));
    const kind=e.kind,rapid=kind==='machine'||kind==='bullet';
    if(kind==='wire'){
      const clip=hard?'cutShell':'cutWet';
      bioFeed('wire',recordings.has(clip)?clip:'sawCut',hard?.39:.47,hard?1.54:1.26,pos,.086);
      cue('strand',torn?.33:.21,hard?'tickPlate':torn?'bioRip':'tickSoft',torn?.45:.33,1.14);
      if(breach||e.failed)cue('wireBreak',.21,hard?'bioSplit':'bioPull',.78,.96);
      return;
    }
    const blast=e.family==='blast'||kind==='torpedo'||kind==='explosive';
    const ram=kind==='ram'||kind==='collision';
    const cutter=kind==='chain'||kind==='saw';
    const graze=!blast&&!breach&&!torn&&e.incidence<.21;
    const weight=sat(Math.sqrt(Math.max(0,e.energy??e.force??9)/31));
    const scale=(e.whale?.8:1)*(wet?.86:1);
    const name=hard?'shellHit':/gill/i.test(e.part)?'gillHit':/eye/i.test(e.part)?'eyeHit':
      tone==='Cord'?'armHit':tone==='Hide'?'whaleHide':'organHit';
    if(breach)cue('open',.19,'bioSplit',.98,.89,undefined,true);
    if((e.failed||e.whale&&e.deepLoss>7)&&e.authority!=='room')cue('voice',4.8,'bioVoice',.48,scale*.96);
    if(e.family==='heat')return;
    if(e.keel==='landing'||e.keel==='plunge'){
      bioCue('keelDrop',.28,'keelDrop',.49+.47*weight,scale*(1.08-.29*weight),pos,'keelDrop',true);
      if(e.keel==='landing')cue('keelFace',.22,'bio'+tone,.46+.39*weight,scale*.87);
    }
    // checkArmBreak already voices the actual change in cut ring, including recuts.
    const armBreak=e.keel&&e.mesh?.userData?.arm!=null;
    if(e.keel&&e.failed&&!cutter&&!armBreak)cue('sever',.21,'bioPull',.89,.76,undefined,true);
    if(e.keel==='landing')return;
    if(cutter){
      const wheel=kind==='saw',prefix=wheel?'wheel':'file';
      const load=sat((e.hardness??1)*.27+.46*weight+(e.incidence??1)*.12);
      const prev=bioLoops.get(kind);
      const clip=prefix+(hard?'Plate':'Soft');
      if(!prev||prev.clip!==clip)cue('bite'+kind,.085,hard?'bioPlate':'bioRip',.73,scale*(wheel?1.16:.93));
      if(e.failed){
        if(prev){bioFade(prev);bioLoops.delete(kind);}
        if(!armBreak)cue('sever',.21,'bioPull',.89,.76,undefined,true);
      }else{
        bioFeed(kind,clip,.34+.26*load,(wheel?1.21:1.03)-.31*load+.09*sat((e.speed||0)/10),pos,wheel?.29:.19,'sawRelease');
        if(bioLoops.has(kind))bioLoops.get(kind).clip=clip;
      }
      return;
    }
    if(ram){
      const impulse=sat(.46*weight+.36*sat((e.speed||0)/9)+.18*sat(Math.sqrt(e.mass??1)/3));
      const bite=!graze&&(torn||breach||!hard&&e.step>.035);
      if(!bioLoops.has('ram'))cue('ram',.35,graze?'tick'+tone:'bio'+tone,.35+.64*impulse,scale*(1-.31*impulse));
      if(!graze)cue('press',.52,'bioBurst',.31+.46*impulse,.68);
      if(kind==='ram'&&bite){
        if(!bioLoops.has('ram'))cue('pierce',.32,'bioRip',.79,.78);
        bioFeed('ram','bioDrag',.24+.27*impulse,.76+.19*impulse,pos,.56,'bioPull');
      }
      return;
    }
    if(kind==='blade'){
      cue('blade',.115,hard?'bioBrittle':'bioRip',.4+.35*weight,1.11*scale);
      if(e.keel&&e.speed>.32&&!e.failed)
        bioFeed('skid',hard?'keelScuff':'bioDrag',.24+.17*weight,.96+.32*sat(e.speed/6),pos,.14);
    }else if(blast){
      const under=wet||kind==='torpedo'||e.submerged;
      cue('blastBody',.13,under?'bioDive':'bioBurst',kind==='torpedo'?.96:.68,kind==='torpedo'?.78:scale);
      if(!breach)cue('blastFace',.12,torn?'bioRip':'bio'+tone,.76,scale*.87);
    }else{
      const light=rapid||graze;
      const texture=(light?'tick':'bio')+tone;
      const pitch=scale*(graze?1.32:rapid?1.01+.21*variation():kind==='ricochet'?1.14:1.09-.21*weight);
      const level=graze?.31:rapid?.36+.14*variation():.65+.27*weight;
      cue(light?'tick':'shot'+name,light?.059:.051,texture,level,pitch,light?texture:name);
      if(torn&&!rapid)cue('rip',.128,'bioRip',.55+.18*weight,scale);
      if(graze&&hard)cue('glance',.15,'ricochet',.26,1.14);
    }
  }
  const rigSounds={
    wire:{stream:'wireShear',cutoff:4600,hold:.085,level:0},
    wireLift:{stream:'cableDrum',cutoff:2100,level:0},
    ...globalThis.EmberwakeTackleAudio?.channels(),
    torch:{stream:'torchFlow',start:'torchOpen',end:'torchClose',cutoff:3100,hold:.105,level:0},
    peerTorch:{stream:'torchFlow',start:'torchOpen',end:'torchClose',cutoff:2250,hold:.16,level:0},
    burning:{stream:'oilFire',cutoff:4400,level:0},
    chain:{stream:'chainTrack',start:'sawBite',end:'sawRelease',cutoff:2900,hold:.11,level:0},
    intake:{stream:'leakFlow',cutoff:3300,level:0},
    prop:{stream:'torpedoDrive',cutoff:1580,level:0},
    sawWet:{stream:'cutWet',cutoff:2900,start:'sawHide',level:0},
    sawHard:{stream:'cutShell',cutoff:3800,start:'sawShell',level:0},
    saw:{start:'sawBite',end:'sawRelease',level:0},
    jet:{start:'jetOpen',end:'jetClose',level:0},
    mantleJet:{start:'jetSurge',end:'jetClose',stream:'jetThroat',cutoff:3250,level:0},
    siphon:{start:'siphonOpen',end:'deckGulp',stream:'pullUnder',cutoff:870,level:0},
    slide:{start:'slideWake',level:0}
  };
  const channels=Object.values(rigSounds),rigHits=new Set(),raidImpacts=new WeakSet();
  function sustain(name,level,pan,rate,metal=false){
    if(context?.state!=='running'||muted||document.hidden)return;
    const ch=rigSounds[name];
    if(level<.015||ch.level>=level)return;
    ch.level=level;ch.pan=pan;ch.rate=rate;ch.metal=metal;
  }
  function releaseRigVoice(ch){
    target(ch.voice.gain.gain,0,.012);
    ch.voice.source.stop(context.currentTime+.06);
    ch.voice=null;
  }
  function mixRig(active,sinking=false){
    if(!active&&tackle)tackle.frame(0,null,null,false);
    if(!active&&bioLoops.size)bearings=new WeakMap();
    mixCreatures(active);
    if(!active&&rigHits.size){
      for(const source of rigHits){
        // The blow that breaks the keel may start the sinking phase in this frame.
        if(sinking&&raidImpacts.has(source))continue;
        source.stop(context.currentTime+.012);
        rigHits.delete(source);
      }
    }
    for(const ch of channels){
      const {pan,rate,metal}=ch;
      let level=ch.level;
      ch.level=0;
      // Fuel arrives in packets. Bridge the short gaps, but never bridge a pause.
      if(active&&ch.hold){
        if(level)ch.until=context.currentTime+ch.hold;
        else if(ch.voice&&context.currentTime<ch.until)level=ch.last;
      }
      if(!active||!level){
        if(!ch.voice)continue;
        releaseRigVoice(ch);
        if(active&&ch.end)play(ch.end,{battle:true,volume:(ch.stream?ch.peak:ch.last)*.72,pan});
        ch.peak=0;
        continue;
      }
      const saw=ch===rigSounds.saw||ch===rigSounds.chain,jet=ch===rigSounds.jet;
      const frequency=ch.cutoff??(saw?(metal?3160:1850):jet?2750:630);
      // A change of material needs a fresh impact, not a second loop.
      if((ch.start||!ch.stream)&&(!ch.voice||saw&&metal!==ch.lastMetal)){
        play(saw&&metal?'sawSteel':ch.start,{battle:true,volume:ch.stream?Math.sqrt(level):level,pan});
        ch.lastMetal=metal;
      }
      if(ch.voice?.fallback&&recordings.has(ch.stream)){
        target(ch.voice.gain.gain,0,.012);
        ch.voice.source.stop(context.currentTime+.06);
        ch.voice=null;
      }
      if(!ch.voice){
        const stream=ch.stream??(saw?'sawCut':jet?'jetStream':null);
        const clip=stream&&bufferFor(stream);
        ch.voice=stream?loop(battleBus,'lowpass',frequency,.55,clip??undefined):
          loop(battleBus,'bandpass',frequency,.65);
        ch.voice.fallback=stream&&(!clip||((ch===rigSounds.cableDrum||ch===rigSounds.cableStrain)&&!recordings.has(stream)));
      }
      const v=ch.voice;
      ch.last=level;
      if(ch.stream)ch.peak=Math.max(ch.peak||0,level);
      target(v.gain.gain,level*(saw ? 1 : (jet||ch.stream) ? .91 : .31),.025);
      target(v.filter.frequency,frequency*(saw?1:rate),.05);
      target(v.source.playbackRate,rate,.048);
      if(v.stereo)target(v.stereo.pan,pan,.045);
    }
  }
  const flights=new Map();
  function stopFlight(shell,voice){
    flights.delete(shell);
    target(voice.gain.gain,0,.008);
    voice.source.stop(context.currentTime+.04);
  }
  function stopFlights(){
    for(const [shell,voice] of flights)stopFlight(shell,voice);
  }
  // Follow the moving objects, never the stationary targeting marks. Keep
  // only the two closest audible passes and favour an already playing voice.
  function mixFlights(shells,listener){
    let first,second;
    for(const shell of shells){
      if(shell.bullet||shell.spent||shell.torpedo||shell.submerged!==undefined||shell.age>=shell.duration)continue;
      const pos=shell.object.position;
      const dx=pos.x-listener.x,dy=pos.y-listener.y,dz=pos.z-listener.z;
      const distance=Math.hypot(dx,dy,dz);
      const attack=clamp((shell.age-.055)/.18,0,1);
      const volume=attack*(shell.friendly?.22:.47)/(1+(distance/11)**2);
      if(volume<.024)continue;
      const score=volume*(flights.has(shell)?1.22:1);
      const entry={shell,dx,distance,volume,score};
      if(!first||score>first.score){second=first;first=entry;}
      else if(!second||score>second.score)second=entry;
    }
    for(const [shell,voice] of flights){
      if(shell!==first?.shell&&shell!==second?.shell)stopFlight(shell,voice);
    }
    for(const entry of [first,second]){
      if(!entry)break;
      const {shell,dx,distance,volume}=entry;
      let voice=flights.get(shell);
      if(!voice){
        const air=recordings.has('air')?bufferFor('air'):null;
        voice=air?loop(battleBus,'lowpass',2800,.52,air):loop(battleBus,'bandpass',760,1.3);
        voice.recorded=!!air;
        flights.set(shell,voice);
      }
      const elapsed=shell.age-(voice.age??shell.age);
      const approach=elapsed>0?clamp((voice.distance-distance)/elapsed/26,-1,1):0;
      const pitch=1.04-.23*shell.age/shell.duration+.16*approach-.08*clamp((shell.caliber??1)-1,-.5,1);
      voice.age=shell.age;voice.distance=distance;
      target(voice.gain.gain,volume*(second?.79:1),.029);
      target(voice.source.playbackRate,pitch,.045);
      target(voice.filter.frequency,voice.recorded?6200/(1+distance*.10):760*pitch,.038);
      if(voice.stereo)target(voice.stereo.pan,clamp(-dx/12,-.91,.91),.025);
    }
  }
  function updateBattle(phase,drive,speed,shells,listener,lines,seconds){
    if(tackle&&phase==='play')tackle.frame(seconds??0,lines??[],listener);
    if(phase==='play'&&listener&&shells?.length){
      for(const s of shells){
        if(!s.torpedo||s.detonated||s.spent||s.age>=s.duration)continue;
        const p=s.object.position,dx=p.x-listener.x,dz=p.z-listener.z;
        sustain('prop',(s.friendly?.16:.265)/(1+(dx*dx+dz*dz)/170),
          clamp(-dx/18,-.8,.8),s.torpedo.terminal?1.17:.92);
      }
    }
    mixRig(phase==='play'&&!muted&&!document.hidden&&context?.state==='running',phase==='sinking'&&!muted&&!document.hidden);
    if(context?.state!=='running')return;
    const at=context.currentTime;
    const flying=phase==='play'&&!muted&&!document.hidden&&shells?.length;
    if(!flying&&flights.size)stopFlights();
    if(phase===lastPhase&&at-lastMixUpdate<(flying?.025:.075))return;
    if(flying)mixFlights(shells,listener);
    lastPhase=phase;
    lastMixUpdate=at;
    const throttle=phase==='play'&&!muted&&!document.hidden?clamp(Math.abs(drive),0,1):0;
    const battle=phase==='play'||phase==='sinking';
    target(battleBus.gain,battle?.86:0,battle?.035:.014);
    if(!battle&&battleVoices.size){
      for(const voice of battleVoices)voice.stop(at+.055);
      battleVoices.clear();
    }
    if(throttle&&!engine){
      const motor=recordings.has('engine')?bufferFor('engine'):null;
      engine=motor?loop(battleBus,'lowpass',490,.48,motor):loop(battleBus,'bandpass',104,2.9);
      engine.recorded=!!motor;
    }
    if(!engine)return;
    target(engine.gain.gain,throttle*(engine.recorded?.092:.15),.085);
    if(engine.recorded)target(engine.source.playbackRate,.71+Math.min(speed,26)*.018,.18);
    else target(engine.filter.frequency,83+Math.min(speed,26)*2.8);
  }
  function resetBattle(){
    recentCues.clear();
    bioTimes.clear();
    hotSites=new WeakMap();
    bearings=new WeakMap();
    stopCinema();
    if(!context)return;
    mixRig(false);
    stopFlights();
    if(engine){
      target(engine.gain.gain,0,.012);
      engine.source.stop(context.currentTime+.06);
      engine=null;
    }
    battleBus.gain.setTargetAtTime(0,context.currentTime,.014);
    for(const source of battleVoices)source.stop(context.currentTime+.04);
    battleVoices.clear();
    lastPhase=null;
  }
  // A partially initialized mixer must never block launch, pause or simulation.
  // Retire it once per page, without changing the player's stored preferences.
  function guardAudio(fn,initializing=false){
    return (...args)=>{
      try{return fn(...args);}
      catch(error){
        if(unavailable)return;
        unavailable=true;
        if(initializing)initializationFailed=true;
        // One tap may dispatch several pointer and click events.
        nextMixerRetry=performance.now()+750;
        const failed=context;
        context=null;
        recentCues.clear();
        try{master?.disconnect();}catch{}
        try{failed?.close()?.catch(()=>{});}catch{}
        flights.clear();battleVoices.clear();engine=null;
        rigHits.clear();
        for(const ch of channels){ch.voice=null;ch.level=0;}
        console.warn('Game audio unavailable',error);
        window.dispatchEvent(new Event('emberwake-audio-unavailable'));
      }
    };
  }
  const slotFallback={mechanism:'slotLatch',reel:'slotRoll',coins:'slotCoins',jackpot:'rare',ship:'slotHorn',crew:'launch'};
  let slotDecodeStart,slotDecodeFinish;
  const slotRecordings=bankLoader('slot-sound-bank',()=>typeof emberSlotClips!=='undefined',async mixer=>{
    const results=await Promise.allSettled(Object.entries(emberSlotClips).map(async ([key,encoded])=>{
      if(slotBank.has(key))return;
      const decodeAt=slotDecodeStart?.();
      const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(encoded):Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      const decoded=mixer.decodeAudioData(bytes.buffer);
      if(decodeAt!=null)slotDecodeFinish?.(decodeAt);
      const clip=await decoded;
      if(context===mixer)slotBank.set(key,clip);
    }));
    const failure=results.find(result=>result.status==='rejected');
    if(failure)throw failure.reason;
  });
  function warmSlot(){
    unlock();
    slotRecordings.load();
  }
  function slotClip(key,{gain=.6,offset=0,seconds,delay=0,loop=false}={}){
    if(context?.state!=='running'||muted||document.hidden)return;
    // Decide at the animation cue. Never replay a late decode over the next stop.
    const clip=slotBank.get(key);
    const buffer=clip??bufferFor(slotFallback[key]);
    if(!clip)offset=0;
    const voice=context.createBufferSource(),level=context.createGain(),start=context.currentTime+delay;
    const end=start+(seconds??buffer.duration-offset);
    voice.buffer=buffer;voice.loop=loop;
    level.gain.setValueAtTime(gain,start);
    level.gain.setValueAtTime(gain,Math.max(start,end-.035));
    level.gain.linearRampToValueAtTime(0,end);
    voice.connect(level).connect(deckBus);
    slotVoices.add(voice);
    voice.onended=()=>{slotVoices.delete(voice);voice.disconnect();level.disconnect();};
    voice.start(start,offset);
    voice.stop(end);
  }
  function stopSlot(){
    for(const voice of slotVoices)voice.stop();
    slotVoices.clear();
  }
  function startSlot(duration){
    stopSlot();
    slotRecordings.load();
    slotClip('mechanism',{gain:.82,offset:.14,seconds:.31});
    slotClip('reel',{gain:.52,delay:.09,seconds:duration-.09,loop:true});
  }
  function landSlot(reward){
    slotRecordings.load();
    slotClip('mechanism',{gain:.48,offset:.152,seconds:.19});
    if(reward.owned==='ships')slotClip('ship',{gain:.62,delay:.4});
    else if(reward.owned==='crewUnlocked')slotClip('crew',{gain:.73,delay:.4});
    else if(reward.owned==='skins')slotClip('jackpot',{gain:.62,delay:.07,seconds:.75});
    else if(reward.coins>=16)slotClip('jackpot',{gain:.88,delay:.05,seconds:1.12});
    else if(reward.coins)slotClip('coins',{gain:.52,delay:.06,offset:.03,seconds:.48});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSlot();});
  return {unlock:guardAudio(unlock),play:guardAudio(play),salvage:guardAudio(salvage),stopCinema:guardAudio(stopCinema),sustain:guardAudio(sustain),updateBattle:guardAudio(updateBattle),
    warmTackle:guardAudio(warmTackle),resetTackle:guardAudio(resetTackle),get tackleReady(){return tackleBank.ready;},
    tackleEvent:guardAudio((kind,state)=>tackle?.event(kind,state)),
    warmSlot:guardAudio(warmSlot),startSlot:guardAudio(startSlot),landSlot:guardAudio(landSlot),stopSlot:guardAudio(stopSlot),
    setSlotDecodeTiming(start,finish){slotDecodeStart=start;slotDecodeFinish=finish;},
    creature:guardAudio(creature),ride:guardAudio(ride),get bioReady(){return bioBank.ready},
    retry:guardAudio(retry),get bankReady(){return fleetBank.ready},get state(){
      if(unavailable||!(window.AudioContext??window.webkitAudioContext))return 'unavailable';
      return context?.state??'idle';
    },
    resetBattle:guardAudio(resetBattle),setMuted:guardAudio(setMuted),get muted(){return muted;},
    setVolume:guardAudio(setVolume),testOutput,get volume(){return muted?0:volumePercent;}};
})();
