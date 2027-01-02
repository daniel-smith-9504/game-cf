'use strict';
// Bilibili Toy adapter. Only this entry knows the SDK, creator and board IDs.
const platform=(()=>{
  const creator='3546801286154803';
  const hosted=/(^|\.)(bilibili|bilibilitoy)\.com$/i.test(location.hostname);
  let loading;
  function bounded(request,ms=8000){
    let timer;
    const timeout=new Promise((_,reject)=>{timer=setTimeout(()=>reject({type:'timeout'}),ms)});
    return Promise.race([request,timeout]).finally(()=>clearTimeout(timer))
  }
  async function sdk(){
    if(window.toy?.isSupport)return window.toy;
    if(!hosted)throw {type:'offline'};
    if(!loading){
      const script=document.createElement('script');
      script.src='./_ext/s1.hdslb.com/bfs/seed/toy/app/sdk/toy-sdk.js';
      loading=bounded(new Promise((resolve,reject)=>{
        script.onload=()=>window.toy?.isSupport?resolve(window.toy):reject({type:'unsupported'});
        script.onerror=()=>reject({type:'network'});
        document.head.append(script)
      })).finally(()=>{loading=null;script.remove()})
    }
    return loading
  }
  async function followed(){
    const api=await sdk();
    if(typeof api.getAuthorRelation!=='function'||await bounded(api.isSupport('getAuthorRelation'))!==true)
      throw {type:'unsupported'};
    const r=await bounded(api.getAuthorRelation());
    if(r?.status!=='ok'||(r.code!=null&&r.code!==0&&r.code!=='0')||typeof r.data?.isFollowing!=='boolean')
      throw r||{type:'invalid'};
    return r.data.isFollowing
  }
  async function navigate(){
    const r=await bounded(window.toy.navigate({type:'space',id:creator}));
    if(r===false||r?.code&&Number(r.code)!==0||r?.status&&r.status!=='ok')throw r
  }
  function explain(e){
    if(Number(e?.code)===-101||/login|unauth/.test(e?.status))return '请先登录 B 站，再核验关注状态。';
    if(e?.type==='offline'||e?.type==='unsupported')return '请在 B 站 Toy 作品页打开游戏，核验对 UP 主的关注。';
    if(e?.type==='timeout')return '核验超时，请检查网络后重试。';
    if(Number(e?.code)===307044)return '请求频繁，请稍后再试。';
    return '暂时无法核验关注状态，请稍后重试。'
  }
  // Rankings have their own permissions. Reading or submitting never checks follow status.
  async function rankCall(name,params){
    const api=await sdk();
    if(typeof api[name]!=='function'||await bounded(api.isSupport(name))!==true)throw {type:'unsupported'};
    const r=await bounded(api[name](params),name==='submitScore'?30000:8000);
    if(!r||r.code!=null&&Number(r.code)!==0||r.status&&r.status!=='ok')throw r||{type:'invalid'};
    return r
  }
  // Toy board 1 is reserved for the original 守山门 game.
  const boards={power:2,wins:3,ascent:4};
  const available=()=>hosted||!!window.toy;
  const ranks=Object.freeze({
    name:'B 站',host:'B 站 Toy 作品页',periods:['all','week','day'],available,
    async list(key,period){
      const rows=await rankCall('getRankList',{board:boards[key],period,limit:30});
      if(!Array.isArray(rows))throw {type:'invalid'};
      return rows.map(r=>({...r,id:r?.toyOpenId||r?.mid||r?.uid}))
    },
    mine:(key,period)=>rankCall('getMyRank',{board:boards[key],period}),
    submit:(key,score)=>rankCall('submitScore',{board:boards[key],score})
  });
  return Object.freeze({id:'toy',ranks,
    follow:Object.freeze({followed,navigate,explain,available}),
    reserveTop:/bili(?:bili|droid|app)/i.test(globalThis.navigator?.userAgent||''),
    container:hosted||window.toy?.getContainerState||window.toy?.onContainerChange?()=>window.toy||sdk():null
  })
})();

;
'use strict';
// A permission belongs to this session, never a world, URL or local save.
function createFollowAccess(bridge){
  let enabled=false,pending=null,revision=0;
  const listeners=new Set();
  function verify(){
    if(pending)return pending;
    const id=++revision;
    // A platform adapter may coalesce queries, but a new revision must not
    // attach to an answer still in flight from a previous account.
    pending=Promise.resolve().then(()=>bridge.followed(id)).then(
      value=>({ok:value===true}),error=>({ok:false,error})
    ).then(result=>{
      if(id!==revision)return null;
      pending=null;
      if(enabled!==result.ok){
        enabled=result.ok;
        for(const notify of [...listeners])notify(enabled)
      }
      return result
    });
    return pending
  }
  return Object.freeze({
    verify,
    invalidateRequest(){revision++;pending=null},
    onChange(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    get enabled(){return enabled},
    rate(value){return enabled?value:1},
    lawIndex(key,index){return !enabled&&(key==='qi'||key==='growth'||key==='life')?2:index}
  })
}
if(typeof module!=='undefined')module.exports=createFollowAccess;
const followAccess=typeof module==='undefined'?createFollowAccess(platform.follow):null;

;
'use strict';
const hamletNames=['稻香村','松溪村','白鹭村','杏雨村','青石村','望潮村','云田村','榆林村','陶家渡','南风里'];
const temperaments=[
  ['勤勉','劳作更快，优先承担采药任务'],
  ['好奇','更愿探索秘境，行路时修炼更快'],
  ['勇烈','主动迎战，斗法伤害提高一成'],
  ['谨慎','重伤时撤回家园，优先保命'],
  ['重情','更愿追寻仇敌，对仇敌伤害额外提高两成'],
  ['进取','更积极争夺灵脉，更愿投师入门']
];
const occupations={farm:'农夫',grove:'樵夫',shore:'渔夫'};
const wares={米糕:{food:16,wood:0},木器:{food:0,wood:8}};
const villageDist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const estateProjects=[
  {name:'藏书阁',food:8,wood:5,benefit:'全宗修炼加快 10%'},
  {name:'练武场',food:12,wood:10,benefit:'全宗斗法伤害提高 8%'},
  {name:'护山阵',food:18,wood:15,benefit:'守山时抵消 25% 攻山压力'}
];
class Society {
  // Reserve room for a three-wave crossing and reinforcements. Deliberate
  // player placements still have the ordinary hard cap of 400 per map.
  get growthLimit(){return this.realms?380:400}
  temperament(p){
    let x=Math.imul((p.soul||p.uid)^this.seed,0x9e3779b1);
    return ((x^(x>>>16))>>>0)%temperaments.length
  }
  initSociety(){
    this.villages??=[];
    for(const v of this.villages)this.initMarket(v);
    for(const s of this.sects)this.initEstate(s);
    for(const p of this.people)if(!p.beast)p.nature??=this.temperament(p)
  }
  initEstate(s){
    s.food??=0;s.timber??=0;s.stage??=0;s.deliveries??=0;s.feast??=false;
    s.coins??=0;s.budget??='开宴';s.grandFeast??=false;s.extraPills??=0
  }
  initMarket(v){
    v.craft??=(v.id===3||v.id%2===0)?'木器':'米糕';
    v.coins??=0;v.fairs??=0;v.students??=0;v.lastClass??=0;v.nextTrip??=0
  }
  village(id){return this.villages[id-1]}
  villagers(v){return this.people.filter(p=>p.home===v.id&&p.hp>0)}
  villageCapacity(v){return 8+v.level*5}
  patronChoices(v){
    return this.sects.filter(s=>!s.ruin&&villageDist(v,s)<=64&&this.reachable(v,s)&&
      (s.id===v.patron||this.villages.filter(t=>t.patron===s.id).length<2))
      .sort((a,b)=>villageDist(a,v)-villageDist(b,v))
  }
  villageNews(v,msg){
    v.news.unshift({year:this.year,msg});if(v.news.length>12)v.news.pop()
  }
  // Layout is chosen only at foundation. All work sites and houses must be on land.
  villagePlot(pos){
    const x=Math.floor(pos.x)+.5,y=Math.floor(pos.y)+.5,c={x,y};
    if(!this.dry(x,y)||this.villages.some(v=>villageDist(c,v)<26)||
       this.sects.some(s=>villageDist(c,s)<29)||this.springs.some(a=>villageDist(c,a)<16)||
       this.sites.some(a=>villageDist(c,a)<15))return;
    for(let i=-8;i<=8;i++)for(let j=-6;j<=6;j++)if(!this.dry(x+i,y+j))return;
    return {x,y,farm:{x:x-6,y:y+4},grove:{x:x+7,y:y-4}}
  }
  findShore(v){
    let best=null,d=20;
    for(let i=-19;i<=19;i++)for(let j=-19;j<=19;j++){
      const x=v.x+i,y=v.y+j;
      if(i*i+j*j>=d*d||!this.dry(x,y))continue;
      if(this.dry(x+1,y)&&this.dry(x-1,y)&&this.dry(x,y+1)&&this.dry(x,y-1))continue;
      if(!this.reachable(v,{x,y}))continue;
      best={x,y};d=Math.hypot(i,j)
    }
    v.shore=best
  }
  findVillagePlot(origin,fromSect=false){
    let fallback;
    for(let r=fromSect?31:0;r<=(fromSect?48:15);r+=3){
      for(let i=0;i<(r?24:1);i++){
        const angle=(i+(origin.id||0)*5)*Math.PI/12;
        const plot=this.villagePlot({x:origin.x+r*Math.cos(angle),y:origin.y+r*Math.sin(angle)});
        if(plot&&this.reachable(origin,plot)){
          if(!fromSect)return plot;
          this.findShore(plot);
          if(plot.shore)return plot;
          fallback??=plot
        }
      }
      if(fallback&&r>=37)return fallback
    }
    return fallback
  }
  moveIn(p,v){
    p.team=0;p.home=v.id;p.goal=null;p.raid=false;p.job=null;p.duty=null;
    p.action=p.age<12?'村中成长':'安家';
    this.story(p,'定居'+v.name);
    if(!this.reachable(p,v)){p.x=v.x;p.y=v.y}
  }
  leaveHome(p){
    const v=this.village(p.home);
    if(!v)return;
    p.hometown=v.id;p.visitAfter=this.year+5;
    // Interrupted shipments have to return first. Cargo carried by a dead
    // or departing resident is lost and never credited to either warehouse.
    p.home=0;p.duty=null;p.goal=null;p.raid=false;p.trade=null
  }
  foundVillage(plot,settlers=[],patron=0){
    const location=plot&&this.villagePlot(plot);
    if(!location||this.villages.length>=hamletNames.length)return;
    const id=this.villages.length+1;
    const v={...location,id,name:hamletNames[id-1],village:true,year:this.year,
      food:32,timber:5,trees:15,level:0,patron:0,policy:'均衡',independent:false,
      shortage:0,lastGift:0,lastStudent:0,news:[],harvest:0,logged:0,
      lastFood:0,lastWood:0,deliveries:0};
    this.initMarket(v);this.findShore(v);this.villages.push(v);
    for(const p of settlers)this.moveIn(p,v);
    const s=this.patronChoices(v).find(q=>q.id===patron)||this.patronChoices(v)[0];
    if(s)v.patron=s.id;
    const msg=v.name+'建村'+(s?'，奉'+s.name+'为庇护宗门':'');
    this.history(msg,v);this.villageNews(v,msg);this.count('建村');this.revision++;
    return v
  }
  seedVillages(migrate=false){
    for(const s of this.sects){
      if(s.ruin||this.villages.length>=(this.kingdoms?5:3))continue;
      const plot=this.findVillagePlot(s,true);
      if(!plot)continue;
      let settlers=this.people.filter(p=>p.team===s.id&&!p.rank&&!p.blessed&&!p.previous&&!p.job&&p.age>=14).slice(0,6);
      if(migrate){
        if(this.people.length+6>this.growthLimit)continue;
        settlers=Array.from({length:6},()=>this.spawn(plot))
      }
      if(settlers.length<4)continue;
      settlers.forEach((p,i)=>{p.x=plot.x+(i%3-1)*5;p.y=plot.y+1+Math.floor(i/3)*4});
      this.foundVillage(plot,settlers,s.id)
    }
  }
  settleGroup(a,group){
    const adults=group.filter(p=>!p.beast&&!p.home&&!p.team&&!p.rank&&!p.blessed&&!p.job&&p.age>=14);
    if(adults.length<4||this.villages.length>=10)return;
    const plot=this.findVillagePlot(a);
    if(!plot||adults.some(p=>!this.reachable(p,plot)))return;
    return this.foundVillage(plot,adults.slice(0,6))
  }
  setPatron(v,id,manual=true){
    if(id&&!this.patronChoices(v).some(s=>s.id===id))return false;
    v.patron=id;v.independent=manual&&!id;this.revision++;
    this.villageNews(v,id?'归附'+this.sect(id).name:'不再向宗门纳贡');
    for(const p of this.villagers(v)){
      if(p.duty?.to&&p.duty.to!==id)p.duty.returning=true
    }
    for(const p of this.people)if(p.job?.guard===v.id&&p.team!==id)this.endJob(p);
    return true
  }
  estateLost(s){
    for(const v of this.villages)if(v.patron===s.id)this.setPatron(v,0,false);
    s.food=0;s.timber=0;s.stage=0;s.feast=false;
    s.coins=0;s.grandFeast=false;s.budget='开宴'
  }
  // Market income can only be spent after reserving the next building.
  fundWorkshop(s){
    const reserve=estateProjects[s.stage]?.wood||0;
    if(s.coins<3||s.timber<reserve+12)return false;
    s.coins-=3;s.timber-=12;return true
  }
  estateName(stage){return estateProjects[stage]?.name}
  estateYear(s){
    if(s.ruin)return;
    const project=estateProjects[s.stage];
    if(project&&!(s.rebuildAfter>this.year)&&s.food>=project.food&&s.timber>=project.wood){
      s.food-=project.food;s.timber-=project.wood;s.stage++;this.revision++;
      this.history(s.name+'建成'+project.name,s);this.count(project.name);this.effect(s,project.name)
    }
    s.feast=s.budget==='开宴'&&s.food>=3+(estateProjects[s.stage]?.food||0);
    s.grandFeast=s.feast&&this.fundWorkshop(s);
    if(s.feast)s.food-=3;
    if(s.grandFeast)this.count('灵宴')
  }
  teachVillage(v,residents){
    if(v.coins<3||this.year-v.lastClass<4)return;
    const child=residents.filter(p=>!p.schooled&&p.age>=5&&p.age<16&&p.gift<2.2)
      .sort((a,b)=>b.age-a.age)[0];
    if(!child)return;
    v.coins-=3;v.students++;v.lastClass=this.year;child.schooled=true;
    child.gift=Math.min(2.2,child.gift+.15);
    this.story(child,'在'+v.name+'的村塾启蒙，资质提升');
    this.villageNews(v,'花费三串市钱，供'+child.name+'入塾读书');
    this.count('村塾启蒙');this.effect(child,'启蒙','#a6ffdf')
  }
  marketBlock(v,n){
    const batch=wares[v.craft];
    if(!batch)return '已休市';
    if(n<5)return '不足五人';
    if(v.shortage||v.food<2*n+batch.food)return '需留两年口粮';
    if(v.timber<5+batch.wood)return '需留五木';
    return ''
  }
  setCraft(v,craft){
    if(v.craft===craft||(!Object.prototype.hasOwnProperty.call(wares,craft)&&craft!=='休市'))return;
    v.craft=craft;this.revision++;
    this.villageNews(v,craft==='休市'?'乡集休市':'作坊改制'+craft);
    for(const p of this.people){
      const d=p.duty;
      if(!d?.market||d.returning||p.home!==v.id&&d.market!==v.id)continue;
      this.cancelMarket(p)
    }
  }
  cancelMarket(p){
    if(p.duty.pickup){p.duty=null;p.action='待工';return}
    p.duty.returning=true;p.action='撤市退货'
  }
  tradeAllowed(v,t){
    return v.craft!=='休市'&&t.craft!=='休市'&&v.craft!==t.craft&&
      this.relation(v.patron,t.patron)!=='交战'&&this.reachable(v,t)
  }
  planMarkets(){
    // Lock both endpoints until the merchant gets home. Older requests go first.
    const busy=new Set();
    for(const p of this.people)if(p.duty?.market){busy.add(p.home);busy.add(p.duty.market)}
    const ready=[];
    for(const v of this.villages){
      if(busy.has(v.id)||v.nextTrip>this.year)continue;
      const list=this.villagers(v);
      if(this.marketBlock(v,list.length))continue;
      const trader=list.find(p=>p.age>=16&&p.age<60&&p.hp>=60&&
        (!p.duty||p.duty.work&&!p.duty.returning));
      ready.push({v,trader})
    }
    ready.sort((a,b)=>a.v.nextTrip-b.v.nextTrip);
    for(const {v,trader} of ready){
      if(!trader||busy.has(v.id))continue;
      let target,best=Infinity;
      for(const {v:t} of ready){
        if(busy.has(t.id)||!this.tradeAllowed(v,t))continue;
        const distance=villageDist(v,t);
        if(distance>96)continue;
        const cost=distance+Math.max(0,t.nextTrip-this.year+12)*5;
        if(cost<best){target=t;best=cost}
      }
      if(!target)continue;
      busy.add(v.id);busy.add(target.id);
      trader.duty={market:target.id,pickup:true,good:v.craft,order:target.craft,deadline:this.time+240};
      trader.action='回村备货'
    }
  }
  marketStock(good){
    const batch=wares[good];
    return batch.food?{food:batch.food}:{timber:batch.wood}
  }
  marketLoad(v,good){
    const batch=wares[good];
    v.food-=batch.food;v.timber-=batch.wood
  }
  marketSale(v,good){
    v.coins+=9;v.fairs++;this.count('集市开张');
    this.villageNews(v,'赶集售出'+good+'，收市钱九串');
    this.effect(v,'开市 +9','#ffe590')
  }
  marketStep(p,v,d,move){
    const t=this.village(d.market);
    // Changing policy can cancel an order, never an exchange already completed.
    if(!d.returning&&(!t||v.craft!==d.good||t.craft!==d.order||
        !this.tradeAllowed(v,t)||this.time>=d.deadline)){
      this.cancelMarket(p);if(!p.duty)return
    }
    if(d.pickup){
      p.action='回村备货';
      if(!move(v))return;
      if(this.marketBlock(v,this.villagers(v).length)){p.duty=null;return}
      this.marketLoad(v,d.good);d.pickup=false;
      v.nextTrip=this.year+6;this.count('行商出发');
      this.villageNews(v,p.name+'带'+d.good+'前往'+t.name+'换'+d.order);
      p.action='行商赴'+t.name;return
    }
    if(!d.returning){
      p.action='行商赴'+t.name;
      if(!move(t,.95))return;
      if(this.marketBlock(t,this.villagers(t).length)){this.cancelMarket(p);return}
      d.returning=true;
      this.marketLoad(t,d.order);this.marketSale(t,d.good);
      t.nextTrip=this.year+6;d.exchanged=true;d.good=d.order;
      this.story(p,'在'+t.name+'换得'+d.good+'，动身返乡');
      p.action='运'+d.good+'回村';return
    }
    p.action=d.exchanged?'运'+d.good+'回村':'撤市退货';
    if(!move(v,.95))return;
    if(d.exchanged){
      this.marketSale(v,d.good);this.count('行商归来');
      if(this.records['行商归来']===1)this.history(v.name+'与'+t.name+'首次通商，市钱可兴办村塾',v)
    }else{
      const batch=wares[d.good];
      v.food=Math.min(144,v.food+batch.food);v.timber=Math.min(80,v.timber+batch.wood);
      this.count('行商退货');this.villageNews(v,'交易未成，'+p.name+'带货返乡')
    }
    p.duty=null;p.action='返乡'
  }
  // A full village can fund a second settlement. The founders keep their
  // identities, family ties and age, and must walk to the new site together.
  prepareColony(v,workers,n){
    if(n<17||v.level<2||v.food<82||v.timber<24||v.policy==='厚贡'||
       this.year<(v.nextColony||v.year+25)||this.people.length>355||
       this.villages.length>=8||this.villages.some(a=>a.colony))return;
    const crew=workers.filter(p=>!p.duty?.to&&!p.duty?.returning&&p.age>=16&&p.age<=46&&
      villageDist(p,v)<10).slice(0,4);
    if(crew.length<4)return;
    v.nextColony=this.year+15;
    for(let i=0;i<36;i++){
      const angle=(i*7+v.id+this.year)*Math.PI/18,r=30+(i%4)*5;
      const site=this.villagePlot({x:v.x+r*Math.cos(angle),y:v.y+r*Math.sin(angle)});
      if(!site||!this.reachable(v,site))continue;
      v.colony={x:site.x,y:site.y,limit:this.time+208,crew:crew.map(p=>p.uid)};
      v.food-=32;v.timber-=5;v.nextColony=this.year+65;
      for(const p of crew){p.duty={migrate:true};this.story(p,'随乡亲离开'+v.name+'，寻找新家')}
      this.count('拓村');this.villageNews(v,'四人携带粮木出发，在外开村');return
    }
  }
  settleColonies(){
    for(const v of this.villages){
      const c=v.colony;if(!c)continue;
      const crew=c.crew.map(id=>this.person(id)).filter(p=>p?.home===v.id&&p.duty?.migrate);
      const failed=crew.length<3||this.time>=c.limit||!this.dry(c.x,c.y)||!this.reachable(v,c);
      if(!failed&&crew.some(p=>villageDist(p,c)>2))continue;
      const next=!failed&&this.foundVillage(c,crew);
      if(next){
        this.assignLabor(next);this.count('拓村落成');
        this.villageNews(v,'乡亲已在'+next.name+'落脚');
        this.villageNews(next,'从'+v.name+'迁来的'+crew.length+'人开垦家园')
      }else{
        for(const p of crew)p.duty={empty:true};
        this.villageNews(v,'拓村受阻，幸存者返回故里')
      }
      v.colony=null
    }
  }
  villageYear(v){
    const residents=this.villagers(v),n=residents.length;
    const workers=residents.filter(p=>p.age>=12&&!p.duty?.trip&&!p.duty?.clinic&&!p.duty?.army&&!p.duty?.migrate&&!p.duty?.market);
    v.lastFood=v.harvest;v.lastWood=v.logged;v.harvest=v.logged=0;
    v.trees=Math.min(20,v.trees+4);
    if(!n){
      if(v.patron)this.setPatron(v,0,false);
      return
    }
    if(v.shore&&!this.reachable(v,v.shore))this.findShore(v);
    const patron=this.sect(v.patron);
    if(v.patron&&(!patron||patron.ruin||!this.reachable(v,patron)))this.setPatron(v,0,false);
    if(!v.patron&&!v.independent){
      const next=this.patronChoices(v)[0];
      if(next)this.setPatron(v,next.id,false)
    }
    if(v.food<n){
      v.shortage++;
      if(v.shortage===1)this.villageNews(v,'存粮不足，暂停扩建和纳贡');
      if(v.shortage>=3){
        const victim=workers.find(p=>!p.duty?.to)||residents[0];
        victim.hp=0;this.villageNews(v,victim.name+'因饥荒离世');this.count('饥荒');
        this.reap()
      }
    }else v.shortage=0;
    v.food=Math.max(0,v.food-n);
    if(v.shortage)return;
    this.teachVillage(v,residents);
    if(v.level<2&&n>=6+v.level*4&&v.timber>=10+v.level*6&&v.food>=n+5){
      v.timber-=10+v.level*6;v.food-=5;v.level++;this.revision++;
      this.villageNews(v,'民居扩建，可住'+this.villageCapacity(v)+'人');this.count('民居扩建');
      this.effect(v,'扩建','#ffe4a5')
    }
    const parents=workers.filter(p=>p.age>=18&&p.age<59);
    if(parents.length>=2&&n<this.villageCapacity(v)&&this.people.length<this.growthLimit&&v.food>=n+3&&
       this.r()<.54*this.law('growth')){
      const child=this.bornAt(v,0,parents),parent=this.person(child.parent);
      child.x+=((child.uid*7)%13)-6;child.y+=1+child.uid%5;
      this.moveIn(child,v);v.food-=3;this.villageNews(v,parent.name+'的后人'+child.name+'出生');this.count('村民降生')
    }
    this.prepareColony(v,workers,n);
    const s=this.sect(v.patron);
    if(!s||v.policy==='休养')return;
    if(n>=10&&workers.length>=6&&this.year-v.lastStudent>=6&&s.food>=2&&
      this.people.filter(p=>p.team===s.id).length<35){
      const score=p=>p.gift+(p.nature===5?.5:0);
      const p=workers.filter(q=>q.age<=30&&!q.study&&!q.mate&&!q.duty?.migrate&&!q.duty?.to&&!q.duty?.returning).sort((a,b)=>score(b)-score(a))[0];
      if(p)this.invite(v,s,p)
    }
    if(this.year-v.lastGift<(v.policy==='厚贡'?2:4)||workers.some(p=>p.duty?.to))return;
    const food=Math.min(v.policy==='厚贡'?18:12,v.food-(v.policy==='厚贡'?n:2*n));
    const wood=Math.min(8,v.timber-3);
    const p=workers.filter(p=>p.home===v.id&&!p.duty?.trip&&!p.duty?.migrate&&!p.duty?.to&&!p.duty?.returning&&p.age>=16)
      .sort((a,b)=>Math.abs(a.age-28)-Math.abs(b.age-28))[0];
    if(!p||food<6||wood<4)return;
    p.duty={to:s.id,food:0,wood:0,pickup:true}
  }
  societyYear(){
    for(const v of this.villages)this.villageYear(v);
    this.planMarkets();
    for(const s of this.sects)this.estateYear(s);
    if(this.year%3===0&&this.villages.length<10){
      const free=this.people.filter(p=>!p.team&&!p.home&&!p.beast&&!p.rank&&!p.previous&&!p.job&&p.age>=14&&!p.blessed);
      for(const p of free)if(this.settleGroup(p,free.filter(q=>villageDist(q,p)<13)))break
    }
  }
  assignLabor(v){
    const workers=this.villagers(v).filter(p=>p.age>=12&&!p.duty?.to&&!p.duty?.migrate&&!p.duty?.market);
    let woodcutters=0,fishers=0;
    for(const p of workers){
      const wood=v.timber<60&&v.trees&&woodcutters<Math.floor(workers.length/3)&&!v.shortage;
      const fish=v.shore&&fishers<Math.ceil(workers.length/4);
      p.trade=wood?'grove':fish?'shore':'farm';
      if(wood)woodcutters++;else if(fish)fishers++
    }
  }
  requestGuards(){
    const beasts=this.people.filter(p=>p.beast&&p.hp>0);
    if(!beasts.length)return;
    for(const v of this.villages){
      if(!v.patron||!beasts.some(p=>villageDist(v,p)<21)||this.people.some(p=>p.job?.guard===v.id))continue;
      let best,score=0;
      for(const p of this.people){
        if(p.team!==v.patron||p.job||p.hp<60||p.rank<1||p.goal?.siege||!this.reachable(p,v))continue;
        const value=100-villageDist(p,v)+p.rank*12+(p.nature===2?10:0);
        if(value>score){best=p;score=value}
      }
      if(!best)continue;
      best.job={guard:v.id,until:this.time+112};best.goal=null;best.raid=false;
      this.count('护村');this.villageNews(v,this.sect(v.patron).name+'派'+best.name+'赶来护村');
      this.story(best,'驰援遭妖兽侵袭的'+v.name)
    }
  }
  lostGoods(p){
    if(p.duty?.market&&!p.duty.pickup){
      this.count('行商折损');
      this.villageNews(this.village(p.home),p.name+'途中遗失一批'+p.duty.good);return
    }
    if(!p.duty?.to||!p.duty.food)return;
    this.count('失贡');this.villageNews(this.village(p.home),p.name+'途中失去贡品，折损粮'+p.duty.food+'、木'+p.duty.wood+'、钱'+(p.duty.coins||0))
  }
  villageStep(p){
    const v=this.village(p.home);
    if(!v)return;
    if(p.age<12){p.action='村中成长';return}
    let d=p.duty;
    const move=(a,pace=.68)=>{
      if(villageDist(p,a)<1.35)return true;
      this.go(p,a,pace,true);return false
    };
    if(!d){
      const work=p.trade==='shore'&&!v.shore?'farm':p.trade||'farm';
      d=p.duty={work,progress:0}
    }
    if(d.migrate){
      if(!v.colony){p.duty=null;return}
      p.action=move(v.colony,.8)?'等候乡亲':'外出拓村';return
    }
    if(d.empty){
      p.action='返乡';if(move(v))p.duty=null;return
    }
    if(d.market)return this.marketStep(p,v,d,move);
    if(d.to){
      const s=this.sect(d.to);
      if(!s||s.ruin||v.patron!==d.to||!this.reachable(v,s))d.returning=true;
      if(d.pickup){
        if(d.returning||v.policy==='休养'){p.duty=null;return}
        p.action='回村装货';
        if(!move(v))return;
        const reserve=this.villagers(v).length*(v.policy==='厚贡'?1:2);
        const food=Math.min(v.policy==='厚贡'?18:12,v.food-reserve);
        const wood=Math.min(8,v.timber-3);
        if(food<6||wood<4){p.duty=null;return}
        v.food-=food;v.timber-=wood;v.lastGift=this.year;
        d.coins=Math.min(3,Math.max(0,v.coins-3));v.coins-=d.coins;
        d.food=food;d.wood=wood;d.pickup=false;p.action='运粮赴'+s.name;this.count('发贡');
        this.villageNews(v,p.name+'运送粮'+food+'、木'+wood+'、钱'+d.coins+'前往'+s.name);return
      }
      if(!d.returning){
        p.action='运粮赴'+s.name;
        if(!move(s,.92))return;
        s.food=Math.min(120,s.food+d.food);s.timber=Math.min(100,s.timber+d.wood);
        s.coins+=d.coins||0;
        s.deliveries++;v.deliveries++;this.count('贡品入库');
        this.villageNews(v,s.name+'收贡，粮'+d.food+'、木'+d.wood+'、钱'+(d.coins||0));
        this.story(p,'护送贡品抵达'+s.name);this.effect(s,'收贡','#ffde84');
        d.coins=d.food=d.wood=0;d.returning=true;p.action='返乡';return
      }
      p.action=d.food?'退贡回村':'返乡';
      if(move(v,.92)){
        if(d.food)this.count('退贡');
        v.coins+=d.coins||0;
        v.food=Math.min(144,v.food+d.food);v.timber=Math.min(80,v.timber+d.wood);p.duty=null
      }
      return
    }
    if(!d.returning){
      const a=v[d.work];
      if(!a||!this.reachable(p,a)){p.duty=null;p.trade='farm';return}
      const name={farm:'耕作',grove:'伐木',shore:'捕鱼'}[d.work];
      p.action='前往'+name;
      // Farms and woodlots share a clear footprint. Let workers approach
      // different rows directly instead of stacking on one pathfinding cell.
      if(d.work==='shore'){
        if(!move(a))return
      }else{
        const pos={x:a.x+(p.uid%4-1.5)*1.25,y:a.y+((p.uid*7)%5-2)*.85};
        if(villageDist(p,pos)>1){
          this.go(p,pos,.68,Math.abs(p.x-v.x)>8||Math.abs(p.y-v.y)>6);return
        }
      }
      p.action=name;
      if(++d.progress<(p.nature===0?3:5))return;
      if(d.work==='grove'){
        if(!v.trees){p.trade='farm';p.duty=null;return}
        v.trees--;d.wood=5
      }else{
        d.food=d.work==='farm'?7:13;
        if(d.work==='farm'&&v.rainCrop>0){
          const n=Math.min(2,v.rainCrop);d.food+=n;v.rainCrop-=n;
          this.count('甘霖增收');this.effect(p,'甘霖')
        }
      }
      d.returning=true;return
    }
    p.action=d.wood?'运木回村':'运粮回村';
    if(d.work==='shore'){
      if(!move(v))return
    }else{
      const home={x:v.x+(p.uid%5-2)*1.5,y:v.y+p.uid%3};
      if(villageDist(p,home)>1){this.go(p,home,.68,Math.abs(p.x-v.x)>8||Math.abs(p.y-v.y)>6);return}
    }
    let next;
    if(d.wood){v.logged+=d.wood;v.timber=Math.min(80,v.timber+d.wood)}
    else{
      v.harvest+=d.food;
      next=this.saveHarvest(p,v,d);
      v.food=Math.min(144,v.food+d.food)
    }
    this.count({farm:'收割',grove:'伐木',shore:'捕鱼'}[d.work]);p.duty=next||null;
    if(next)p.action=next.trip
  }
}
if(typeof module!=='undefined')module.exports=Society;

;
'use strict';
// Simulation data only. Site and job references are stable ids, never object copies.
const laws={
  qi:{name:'修炼速度',values:[.5,.75,1,1.5,2]},
  life:{name:'寿元',values:[.6,.8,1,1.5,2]},
  growth:{name:'门人增长',values:[0,.5,1,1.25,1.5]},
  luck:{name:'野外机缘上限',values:[0,1,3,5,7]},
  herb:{name:'灵脉年产药量',values:[0,1,2,3,5]}
};
const journeysDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const siteNames={rift:'星落秘境',cave:'洞府',legacy:'遗府',immortal:'仙府'};
const resolveLawIndex=typeof module==='undefined'?followAccess.lawIndex:(_,index)=>index;
const siteTitle=a=>a.ownerName?a.ownerName+'的'+siteNames[a.kind]:
  ['照雪','听泉','栖霞','沉星','鸣沙','流萤','问月','揽云','无相','归雁','浮光','惊澜'][(a.id-1)%12]+'秘境';
class Journey extends (typeof module==='undefined'?Society:require('./village.js')) {
  initJourney(){
    this.laws??={};
    for(const key of Object.keys(laws)){
      if(!Number.isInteger(this.laws[key])||this.laws[key]<0||this.laws[key]>4)this.laws[key]=2
    }
    this.sites??=[];this.siteId??=0;this.dispatches??=[];
    for(const s of this.sects)this.initHall(s);
    for(const v of this.springs)v.herbs??=6
  }
  // Keep the original selection in the save. Free sessions use the baseline
  // multipliers even when opening a different world or resuming an old save.
  lawIndex(key){return resolveLawIndex(key,this.laws[key])}
  law(key){return laws[key].values[this.lawIndex(key)]}
  setLaws(changes){
    const entries=Object.entries(changes);
    if(entries.some(([key,i])=>!Object.prototype.hasOwnProperty.call(laws,key)||!Number.isInteger(i)||
      laws[key].values[i]===undefined||resolveLawIndex(key,i)!==i))return false;
    Object.assign(this.laws,changes);return true
  }
  canExhibit(p){return p&&!p.beast&&!p.job?.captive&&p.age>=12&&p.rank>0&&this.person(p.uid)===p}
  contenders(){
    return this.people.filter(p=>this.canExhibit(p))
      .sort((p,q)=>q.rank-p.rank||q.wins-p.wins||q.gift-p.gift).slice(0,8)
  }
  debate(){
    const entrants=this.contenders();
    if(entrants.length<8)return [];
    const rounds=[];
    let lineup=[0,7,3,4,1,6,2,5].map(i=>entrants[i]);
    while(lineup.length>1){
      const matches=[];
      for(let i=0;i<lineup.length;i+=2){
        matches.push(this.duel(lineup[i],lineup[i+1]))
      }
      rounds.push(matches);lineup=matches.map(m=>m.winner)
    }
    return rounds
  }
  initHall(s){
    this.initEstate(s);
    s.herbs??=0;s.pills??=0;s.brewEnd??=0;s.chief??=0;s.alchemist??=0
  }
  post(p){
    const s=this.sect(p.team);
    return s?.chief===p.uid?'掌门':s?.alchemist===p.uid?'丹师':''
  }
  elect(s,members){
    // A stable appointment lasts until departure or a decisive gap in cultivation.
    const eligible=members.filter(p=>p.age>=16&&p.rank>0&&p.hp>0&&!p.ascended);
    const choose=(key,label,score,list)=>{
      const current=list.find(p=>p.uid===s[key]);
      if(current&&key==='chief'&&s.tenure>this.year)return;
      let best=current;
      for(const p of list)if(!best||score(p)>score(best))best=p;
      if(current&&score(best)<score(current)+18)best=current;
      if(s[key]===(best?.uid||0))return;
      s[key]=best?.uid||0;
      if(best){
        this.story(best,'出任'+s.name+label);this.count(label+'任命');
        if(key==='chief'&&this.time)this.log(best.name+'接掌'+s.name,best)
      }
    };
    if(this.kingdoms&&s.folk)this.electCrown(s,members);
    else choose('chief','掌门',p=>p.rank*25+Math.min(15,p.wins)+p.gift,eligible);
    choose('alchemist','丹师',p=>p.rank*6+p.gift*5+(['木','火'].includes(p.root)?12:0),eligible.filter(p=>p.uid!==s.chief))
  }
  brew(s){
    if(!s.alchemist)return;
    if(s.brewEnd&&this.year>=s.brewEnd){
      const extra=s.budget==='丹房'&&this.fundWorkshop(s)?2:0;
      s.brewEnd=0;s.pills+=3+extra;this.count('炼丹');
      if(extra){s.extraPills+=extra;this.count('丹房增产')}
      this.effect(s,'丹成','#ffe292');
      this.story(this.person(s.alchemist),extra?'得宗库资助，炼成五枚凝窍丹':'炼成三枚凝窍丹')
    }
    if(!s.brewEnd&&s.herbs>=5&&s.pills<=6){
      s.herbs-=5;s.brewEnd=this.year+2
    }
  }
  pillReady(p){
    return p.rank>=2&&p.rank<=5&&this.sect(p.team)?.pills>0&&this.odds(p)<.99
  }
  attempt(p,aid=0){
    let odds=this.odds(p)+aid;
    if(this.pillReady(p)){
      this.sect(p.team).pills--;this.count('服丹');
      this.story(p,'服下宗门凝窍丹，冲击下一境');odds=Math.min(.99,odds+.12)
    }
    return this.r()<=Math.min(.99,odds)
  }
  canPlaceSite(pos,placed=false){
    return !!pos&&this.dry(pos.x,pos.y)&&(!placed||this.sites.filter(a=>a.placed).length<3)&&
      !this.villages.some(v=>journeysDistance(v,pos)<13||v.colony&&journeysDistance(v.colony,pos)<15)&&
      !this.sites.some(a=>journeysDistance(a,pos)<9)&&!this.springs.some(a=>journeysDistance(a,pos)<8)&&
      !this.sects.some(a=>journeysDistance(a,pos)<13)
  }
  addSite(pos,owner=null,placed=false,ancient=false){
    if(!this.canPlaceSite(pos,placed))return;
    const a={id:++this.siteId,kind:owner?'cave':'rift',x:pos.x,y:pos.y,
      opened:this.year,expires:owner?0:this.time+160,placed};
    if(ancient){
      Object.assign(a,{ancient:true,kind:'immortal',ownerName:'上古仙尊',book:this.pick([0,1,2,3,4])});
      const msg='上古仙府现世，仙门弟子争夺传承';
      this.count('上古传承');this.history(msg,a);this.recordTale('仙府现世',msg,a,[],2);
      this.effect(a,'上古传承','#ffda65')
    }else if(owner){
      Object.assign(a,{owner:owner.uid,ownerName:owner.name,book:owner.book});
      this.story(owner,'开辟洞府，留下传承');this.count('开府')
    }else{
      this.log(placed?'天道开启'+siteTitle(a):siteTitle(a)+'现世，附近修士闻讯而来',a);
      this.effect(a,'秘境','#ffda65')
    }
    this.sites.push(a);return a
  }
  seedSite(p,owner=false,ancient=false){
    for(let i=0;i<10;i++){
      const angle=this.r()*Math.PI*2,r=owner?6+this.r()*12:14+this.r()*17;
      const pos=this.near(p.x+Math.cos(angle)*r,p.y+Math.sin(angle)*r,5);
      if(pos&&this.reachable(p,pos)&&this.addSite(pos,owner?p:null,false,ancient))return true
    }
    return false
  }
  unlock(p,displaced=false,rising=p.ascended,departure){
    const a=this.sites.find(a=>a.owner===p.uid&&a.kind==='cave');
    if(!a)return;
    a.kind=rising?'immortal':'legacy';a.book=p.book;a.opened=this.year;
    a.founder={uid:p.uid,soul:p.soul,name:p.name,rank:p.rank,team:p.team};
    if(this.edition(p))a.volume=p.volume;
    a.expires=this.time+(rising?288:192);
    this.history(p.name+(departure||(rising?'飞升':displaced?'被夺舍':'陨落'))+'，'+siteNames[a.kind]+'禁制解除',a);
    this.count('启府');this.effect(a,'启封','#ffeabb')
  }
  planYear(initial=false){
    if(!initial)for(const v of this.springs)if(!v.dormant)v.herbs=Math.min(12,v.herbs+this.law('herb'));
    for(const s of this.sects)if(!s.ruin){
      this.elect(s,this.people.filter(p=>p.team===s.id));
      if(!initial)this.brew(s)
    }
    const adults=this.people.filter(p=>!p.beast&&!p.home&&!p.job?.captive&&p.age>=12);
    if(!adults.length)return;
    const open=this.sites.filter(a=>a.kind==='rift'&&!a.placed).length;
    if(open<this.law('luck')&&(initial||this.year%2===0)){
      for(let i=0;i<(initial?this.law('luck'):1);i++)this.seedSite(this.pick(adults))
    }
    if(this.sites.filter(a=>a.kind!=='rift').length<7){
      const founders=adults.filter(p=>p.rank>=3&&!p.passage&&!p.visit&&!this.sites.some(a=>a.owner===p.uid));
      if(founders.length)this.seedSite(this.pick(founders),true)
    }
  }
  assignJobs(){
    this.requestGuards();
    const claiming=this.springs.filter(v=>v.progress>0);
    const available=this.people.filter(p=>!p.beast&&!p.home&&p.age>=12&&p.hp>=55&&!p.job&&!p.ascended&&!(p.race&&this.tribes?.active)&&
      !(p.raid&&p.goal?.siege)&&!(p.restUntil>this.time)&&
      !claiming.some(v=>v.claim===p.team&&journeysDistance(p,v)<9));
    const jobs=this.people.filter(p=>p.job);
    for(const s of this.sects){
      if(s.ruin||s.herbs>=12||jobs.some(p=>p.team===s.id&&p.job.hall))continue;
      let best,vein,cost=Infinity;
      for(const v of this.springs){
        if(v.herbs<3||v.owner&&!this.access(v,s.id)||journeysDistance(v,s)>60)continue;
        for(const p of available){
          if(p.team!==s.id||p.job||this.post(p)||p.rank<1)continue;
          const d=journeysDistance(p,v)+journeysDistance(s,v)+(v.owner?0:10)-(p.nature===0?9:0);
          if(d<cost&&this.reachable(p,v)&&this.reachable(p,s)){best=p;vein=v;cost=d}
        }
      }
      if(best){
        best.job={hall:s.id,vein:this.springs.indexOf(vein),until:this.time+280};
        best.goal=null;best.raid=false
      }
    }
    for(const a of this.sites){
      if(a.kind==='cave'||a.expires<=this.time)continue;
      let free=4-jobs.filter(p=>p.job.site===a.id).length;
      if(free<=0)continue;
      const score=p=>journeysDistance(p,a)/(p.rank>=3?1.6:1)-p.gift*3-(p.nature===1?12:0);
      const nearby=available.filter(p=>!p.job&&journeysDistance(p,a)<(p.rank>=3?74:39)&&this.reachable(p,a));
      nearby.sort((p,q)=>score(p)-score(q));
      for(const p of nearby.slice(0,free)){
        p.job={site:a.id,until:a.expires};p.goal=null;p.raid=false
      }
    }
  }
  endJob(p){
    p.job=null;p.goal=null;p.restUntil=this.time+24
  }
  jobTarget(p){
    const j=p.job;
    if(!j)return;
    if(j.guard)return this.village(j.guard);
    if(j.site)return this.sites.find(a=>a.id===j.site);
    return j.load?this.sect(j.hall):this.springs[j.vein]
  }
  work(p){
    const j=p.job,a=this.jobTarget(p);
    if(!a||this.time>=j.until||j.hall&&p.team!==j.hall||!this.reachable(p,a)){
      this.endJob(p);return false
    }
    const arrived=journeysDistance(p,a)<2;
    if(j.guard){
      const beast=this.people.find(q=>q.beast&&q.hp>0&&journeysDistance(q,a)<22&&this.reachable(p,q));
      if(a.patron!==p.team||!beast){
        this.endJob(p);return false
      }
      if(j.engaged||journeysDistance(p,a)<12){
        j.engaged=true;p.action='守护村落';this.go(p,beast,p.rank>=3?1.24:.9);return true
      }
      p.action='驰援'+a.name
    }else if(j.site){
      if(arrived){
        p.action='参悟'+siteNames[a.kind];
        if(!a.settle)a.settle=this.time+16
      }else p.action='赶赴'+(a.kind==='rift'?'秘境':siteNames[a.kind])
    }else if(j.load){
      p.action='携药归山';
      if(arrived){
        a.herbs+=j.load;this.count('交药');this.effect(a,'灵草 +'+j.load,'#acff99');
        this.story(p,'送回'+j.load+'株灵草');this.endJob(p)
      }
    }else{
      if(!a.herbs||a.owner&&!this.access(a,p.team)){this.endJob(p);return false}
      p.action=arrived?'采集灵草':'前往灵脉采药';
      if(arrived&&(j.progress=(j.progress||0)+1)>=5){
        j.load=Math.min(5,a.herbs);a.herbs-=j.load;this.count('采药')
      }
    }
    if(!arrived)this.go(p,a,p.rank>=3?1.24:.57,true);
    this.cultivate(p,p.gift*.32*this.training(p));
    return true
  }
  hideRelic(a,item,from){
    delete item.stored;a.relic=item;a.relicSource=from;
    this.count('机缘藏宝');
    this.log(from+'留下的'+this.relicName(item)+'藏入'+siteTitle(a),a);
    this.effect(a,'藏宝','#ffdb8c')
  }
  resolveSites(){
    for(let i=this.sites.length-1;i>=0;i--){
      const a=this.sites[i];
      if(a.kind==='cave'||(a.settle||Infinity)>this.time&&a.expires>this.time)continue;
      const group=this.people.filter(p=>p.job?.site===a.id);
      const contenders=group.filter(p=>journeysDistance(p,a)<2&&p.hp>0&&!p.ascended&&p.action.startsWith('参悟'));
      if(!contenders.length&&a.expires>this.time){delete a.settle;continue}
      if(contenders.length){
        let best=-1,winner;
        for(const p of contenders){
          const value=p.rank*1.3+p.gift+p.hp*.01+this.r()*4;
          if(value>best){best=value;winner=p}
          p.xp+=12
        }
        const legacy=a.kind!=='rift';
        if(legacy&&a.book!=null&&winner.book==null)winner.book=a.book;
        if(legacy)this.inheritVolume(winner,a);
        winner.xp+=this.need(winner)*(a.kind==='immortal'?.65:legacy?.42:.25);
        if(legacy)winner.material+=4;
        else if(!a.relic)this.adventure(winner);
        const title=siteTitle(a),relic=a.relic?.id;
        const msg=winner.name+(legacy?'继承':'夺得')+title+(a.relic?this.takeSiteRelic(a,winner,title):'');
        this.count(legacy?'继府':'夺缘');this.history(msg,winner);
        if(legacy){
          const prior=a.founder&&this.saga.news.find(e=>e.victim?.uid===a.owner&&e.victim.soul===a.founder.soul);
          this.recordTale('继府',msg,a,[winner,a.founder],1,{cause:prior?.id})
        }
        this.story(winner,msg+'，共'+contenders.length+'人参悟');
        this.effect(winner,legacy?'传承':'得缘','#ffdc70');
        // Observers can still hold the site after it leaves the map.
        a.result={year:this.year,msg,uid:winner.uid,x:a.x,y:a.y,n:contenders.length};
        if(relic&&!a.salvaged)a.result.relic=relic;
        this.dispatches.unshift(a.result);
        this.dispatches.length=Math.min(16,this.dispatches.length)
      }else if(a.relic){
        this.count('灵宝散失');
        a.result={msg:siteTitle(a)+'关闭，'+this.relicName(a.relic)+'随之散失'};
        this.log(a.result.msg,a)
      }
      for(const p of group)this.endJob(p);
      this.sites.splice(i,1)
    }
  }
}
if(typeof module!=='undefined')module.exports=Journey;

;
'use strict';
// The simulation owns all rolls. Display code never advances its random stream.
const ages=[
  {name:'灵气复苏',years:18,qi:1.48,text:'修炼加快，灵脉容易凝出炼材，散修更容易获得奇遇。'},
  {name:'太平盛世',years:20,qi:1,text:'人口兴旺，各宗广收门人。'},
  {name:'末法时代',years:16,qi:.52,text:'灵气枯竭，门人招收减慢，异道宗门争抢灵脉。'},
  {name:'天地大劫',years:6,qi:.78,text:'每年雷劫落在人群附近，妖兽随劫降世。'}
];
const books=[
  {name:'归元诀',text:'修炼速度 +22%',qi:1.22},
  {name:'赤霄经',text:'斗法伤害 +24%',attack:1.24},
  {name:'长春录',text:'每刻额外恢复 0.38 气血',heal:.38},
  {name:'照心篇',text:'突破与渡劫成功率 +12%',luck:.12},
  {name:'玄岩功',text:'所受斗法伤害 -22%',guard:.78}
];
const treasures=[
  {name:'聚灵珠',text:'修炼加快',stat:'qi',power:12},
  {name:'流火印',text:'斗法增强',stat:'attack',power:12},
  {name:'镇岳钟',text:'斗法减伤',stat:'guard',power:10},
  {name:'渡厄镜',text:'突破成功率',stat:'luck',power:6}
];
const bloodlines=['通玄','坚骨','福缘','灵泉'];
const bloodText=['修炼加快 12%','斗法减伤 12%','突破成功率 +6%','每刻额外恢复 0.2 气血'];
const apart=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const alive=p=>p.hp>0&&!p.ascended;
const remember=(list,v,n=12)=>{list.unshift(v);if(list.length>n)list.length=n};
class Lore extends (typeof module==='undefined'?Journey:require('./journey.js')) {
  initLore(){
    if(this.version===2)return;
    this.version=2;this.families={};this.souls=[];this.annals=[];this.records={};
    this.ageId=0;this.nextAge=this.year+ages[0].years;this.relicId=0;
    this.warUntil=0;this.pinned=0;
    this.records['飞升']=this.immortals.length;
    for(const s of this.sects)this.newSect(s);
    for(const p of this.people)if(!p.beast)this.register(p)
  }
  get era(){return ages[this.ageId]}
  count(event){this.records[event]=(this.records[event]||0)+1}
  history(msg,obj){
    this.log(msg,obj);remember(this.annals,this.events[0],100)
  }
  story(p,msg){remember(p.life,{year:this.year,msg},16)}
  indexPeople(){
    // Derived lookup only. A save is the complete ordered people array.
    Object.defineProperty(this,'roster',{value:new Map(this.people.map(p=>[p.uid,p])),configurable:true})
  }
  person(uid){
    const p=this.roster.get(uid);
    return p&&alive(p)?p:undefined
  }
  kin(name){return this.people.filter(p=>p.clan===name&&alive(p))}
  familyOf(p){
    return this.families[p.clan]??={founder:p.name,blood:p.uid%4,born:0,peak:0,glory:0,generation:1,history:[],size:0}
  }
  register(p,parent){
    this.inheritRoot(p,parent);
    if(parent){
      p.name=parent.clan+p.name.slice(1);
      p.generation=parent.generation+1;p.parent=parent.uid;p.parentName=parent.name;
      p.ancestors=[parent.name,...parent.ancestors].slice(0,5);
      p.age=0;
      p.gift=Math.min(2.2,p.gift*.5+parent.gift*.5+(this.r()<.045?.42:0));
      p.blood=this.r()<.92?parent.blood:Math.floor(this.r()*4);
      p.book=parent.book!=null&&this.r()<.55?parent.book:null;
      this.story(parent,'后人'+p.name+'降生，'+p.root+'灵根');
      this.count('血脉传承')
    }
    p.clan=p.name[0];p.generation??=1;p.ancestors??=[];
    const f=this.familyOf(p);
    p.blood??=f.blood;p.soul=p.uid;p.nature=this.temperament(p);p.life=[];p.material=0;p.book??=null;p.item=null;
    if(f.born&&!f.size)this.history(p.clan+'氏再现山海',p);
    f.born++;f.size++;f.peak=Math.max(f.peak,f.size);f.generation=Math.max(f.generation,p.generation);
    this.story(p,parent?'承'+parent.name+'一脉，'+(p.birthRoot==='合生'?'双亲合生':p.birthRoot==='变灵'?'灵根变异为':'生而具')+p.root+'灵根'+(p.book!=null?'，家传《'+books[p.book].name+'》':''):'初入山海，身怀'+bloodlines[p.blood]+'血脉');
    if(parent||f.born===1)this.familyEvent(p,'第'+p.generation+'代 · '+p.name+(parent?'承自'+parent.name:'立族'));
    if(!parent&&p.rank>=2&&p.team)p.book=this.sect(p.team).book
  }
  familyEvent(p,msg){remember(this.families[p.clan].history,{year:this.year,msg},20)}
  census(){
    const sizes={};
    for(let p of this.people)if(p.clan&&alive(p))sizes[p.clan]=(sizes[p.clan]||0)+1;
    for(let [name,f] of Object.entries(this.families)){
      const n=sizes[name]||0;
      if(f.size&&!n)this.history(name+'氏最后一位族人离世，族谱封存');
      f.size=n;f.peak=Math.max(f.peak,n)
    }
  }
  newSect(s){
    this.initHall(s);
    s.side=s.id%3===2?'魔':'正';s.book=(s.id-1)%books.length;
    s.ties={};s.fort=100;s.founded=this.year;s.victories=0
  }
  relation(a,b){
    if(!a||!b||a===b)return '中立';
    const pact=this.sects[a-1]?.ties[b];
    return pact&&pact.until>this.year?pact.type:'中立'
  }
  pact(a,b,type,years=16,announce=true){
    if(!a||!b||a===b||a.ruin||b.ruin)return;
    if(type==='交战'&&(a.safeUntil>this.year||b.safeUntil>this.year))return;
    const old=this.relation(a.id,b.id);
    const value={type,until:this.year+years};
    a.ties[b.id]={...value};b.ties[a.id]={...value};
    if(type!==old){
      this.count(type);
      if(announce)this.history(a.name+'与'+b.name+({结盟:'缔结盟约',交战:'爆发战争',停战:'休战'}[type]),a)
    }
  }
  setAge(id){
    this.ageId=id;this.nextAge=this.year+this.era.years;
    this.history(this.era.name+'到来，天地灵气 '+Math.round(this.era.qi*100)+'%');
    this.count(this.era.name);
    if(id===3)this.disaster()
  }
  // Legacy actions have no effect. Cultivation paths no longer set diplomacy.
  holyWar(){return false}
  diplomacy(){
    const teams=this.sects.filter(s=>!s.ruin);
    if(this.year%4!==0)return;
    for(let a of teams){
      const neutral=teams.filter(b=>b!==a&&this.relation(a.id,b.id)==='中立').sort((b,c)=>apart(a,b)-apart(a,c));
      const friend=neutral[1];
      if(friend&&!teams.some(s=>this.relation(a.id,s.id)==='结盟'))this.pact(a,friend,'结盟',20);
      const enemy=neutral[0];
      if(enemy&&!teams.some(s=>this.relation(a.id,s.id)==='交战')&&(this.ageId===2||this.r()<.35)){
        this.pact(a,enemy,'交战',14);
        for(const ally of teams)if(this.relation(ally.id,a.id)==='结盟'&&this.relation(ally.id,enemy.id)==='中立')this.pact(ally,enemy,'交战',14)
      }
    }
  }
  ruin(s,winner){
    if(s.ruin)return;
    this.estateLost(s);
    s.chief=s.alchemist=s.herbs=s.pills=s.brewEnd=0;
    s.ruin=true;s.fort=0;s.end=this.year;s.conqueror=winner?.id||0;
    s.tenure=s.council=0;
    s.circles=[];delete s.circle;delete s.splitAfter;
    for(let v of this.springs){
      if(v.owner===s.id)v.owner=winner?.id||0;
      if(v.claim===s.id){v.claim=0;v.progress=0}
    }
    for(let other of this.sects)delete other.ties[s.id];
    s.ties={};this.revision++;
    let remnants=0;
    for(let p of this.people)if(p.team===s.id&&alive(p)){
      if(p.job)this.endJob(p);
      p.team=winner&&this.r()<.68?winner.id:0;p.goal=null;p.raid=false;
      if(p.team)remnants++;
      this.story(p,s.name+'覆灭，'+(p.team?'归入'+winner.name:'流落为散修'))
    }
    if(winner){winner.victories++;this.count('吞并')}
    if(!s.folk)this.count('灭宗');this.effect(s,s.folk?'破城':'破宗','#ff9271');
    if(!s.folk)this.history(winner?winner.name+'攻破'+s.name+'，收编'+remnants+'人':s.name+'传承断绝',s)
  }
  siege(){
    for(let s of this.sects){
      if(s.ruin)continue;
      let defense=0,forces={},members=0,visitors=0;
      const capital=s.folk&&s.kingdom===s.id;
      const guard=this.officer(s,'warden');
      if(guard&&apart(guard,s)<11&&(!this.kingdoms||this.siegeSide(guard,s)===s.id))defense+=guard.rank+2;
      for(let p of this.people){
        if(p.demon&&alive(p)&&apart(p,s)<11)visitors+=p.rank+1;
        if((p.passage||p.visit)&&alive(p)&&apart(p,s)<11&&!(p.safePass>this.time)){
          if((p.visit||p.passage).side===s.side)defense+=p.rank+1;
          else visitors+=p.rank+1
        }
        if(!alive(p)||!p.team&&!p.job?.protectCountry)continue;
        if(p.team===s.id)members++;
        if(p.job?.ransom||p.job?.talk||p.safePass>this.time)continue;
        if(apart(s,p)>(capital?18:11))continue;
        if(this.kingdoms){
          const side=this.siegeSide(p,s);
          if(side===s.id)defense+=p.rank+.35;
          else if(side&&p.rank>=1)forces[side]=(forces[side]||0)+p.rank+1;
          continue
        }
        const relation=this.relation(p.team,s.id);
        if(p.team===s.id||relation==='结盟')defense+=p.rank+.35;
        else if(relation==='交战'&&p.rank>=1&&!s.ties[p.team]?.borderOnly)forces[p.team]=(forces[p.team]||0)+p.rank+1
      }
      const attackers=Object.keys(forces).sort((a,b)=>forces[b]-forces[a]);
      const winner=this.sect(+attackers[0]);
      if(this.kingdoms&&capital)for(const id of attackers){
        const foe=this.sect(+id),tie=this.warTie(foe,s);
        if(tie&&!tie.invader&&!tie.borderOnly&&foe.folk!==s.folk&&s.ties[id]){
          tie.invader=s.ties[id].invader=foe.id;
          this.uniteDefenders(s,foe)
        }
      }
      const attack=Object.values(forces).reduce((a,b)=>a+b,visitors);
      // Besiegers must reach the capital. Defenders slow a siege, but a
      // single high-rank resident cannot make their walls invulnerable.
      const pressure=capital?attack*4/(1+defense*.025):attack-defense*.75;
      if(!members){this.ruin(s,winner);continue}
      if(pressure>0){
        s.fort=Math.max(0,s.fort-Math.min(16,pressure*1.45)*(s.breachUntil>this.time?1.25:s.stage>=3?.75:1));
        this.effect(s,capital?'攻城':'攻山','#ff9462');
        if(s.fort<55&&!(s.lastSiege+6>this.year)){
          s.lastSiege=this.year;
          const h=this.scorch(s,s.folk?'攻城战火':'攻山战火',2,s.id);
          const e=this.recordTale('围城',(winner?.name||'裂隙来敌')+'攻入'+s.name+(s.folk?'，城门起火':'，山门起火'),s,[],1);
          if(h)h.tale=e.id
        }
        if(!s.fort&&(capital||this.kingdoms&&winner&&this.civilWar(s,winner)||!this.spareGate(s,winner,members)))this.ruin(s,winner)
      }else if(!capital||!this.sects.some(q=>this.relation(s.id,q.id)==='交战'))s.fort=Math.min(100,s.fort+(capital ? .5 : 2))
    }
  }
  // A relic changes owners as one object, never as a cloned inventory entry.
  transfer(p,item,why){
    if(!item)return;
    if(p.item&&p.item.level>=item.level)return false;
    if(p.item?.sigil)this.retireRelic(p);
    remember(item.chain,p.name,6);p.item=item;
    this.story(p,why+treasures[item.type].name+' · '+item.level+'品');this.count(why);return true
  }
  forge(p,rare=false){
    if(p.item?.level>=3)return;
    const old=p.item;
    if(old){
      old.level++;
      (old.refined??=[]).push({year:this.year,uid:p.uid,name:p.name,level:old.level,rare});
      this.story(p,(rare?'借遗迹之力':'亲手')+'将'+this.relicName(old)+'淬至'+old.level+'品');
      this.count('法宝升品');this.count(rare?'奇遇得宝':'炼制')
    }else{
      const item={id:++this.relicId,type:Math.floor(this.r()*treasures.length),level:1,chain:[],
        maker:rare?'上古遗迹':p.name,born:this.year};
      this.transfer(p,item,rare?'奇遇得宝':'炼制')
    }
    if(p.item.level===3||rare){this.effect(p,'灵宝');this.log(p.name+(old?'淬炼':'探得')+this.relicName(p.item)+'至'+p.item.level+'品',p)}
  }
  relicName(item){return treasures[item.type].name}
  bonus(p,stat){
    if(!p.item)return 0;
    const t=treasures[p.item.type];return t.stat===stat?t.power*p.item.level/100:0
  }
  bookName(id){return books[id]?.name||'无名残卷'}
  bloodName(id){return bloodlines[id]}
  // A secondary method is only used for the discipline it teaches.
  technique(p,stat){
    const primary=books[p.book];
    if(primary?.[stat]||!p.readings)return primary;
    return books[p.readings.find(k=>books[k]?.[stat])]||primary
  }
  healing(p){return (p.blood===3?.2:0)+(this.technique(p,'heal')?.heal||0)}
  training(p){
    const s=this.sects[p.team-1];
    return this.law('qi')*this.era.qi*(p.blood===0?1.12:1)*(this.technique(p,'qi')?.qi||1)*(1+this.bonus(p,'qi'))*
      (s?.stage>=1?1.1:1)*(s?.grandFeast?1.12:s?.feast?1.06:1)
  }
  odds(p){
    if(p.rank<2)return 1;
    return Math.min(.99,(p.blessed?.96:p.rank===5?.54:p.rank===9?.58:p.rank===15?.52:p.rank===19?.40:p.rank>=6?.79:.82)+(p.blood===2?.06:0)+(this.technique(p,'luck')?.luck||0)+this.bonus(p,'luck'))
  }
  battleRank(p){return p.rank<=5?p.rank:5+(p.rank-5)*.28}
  damage(p,q){
    let attack=p.beast?21:(6+this.battleRank(p)*6)*(p.root==='金'?1.25:1)*(p.blessed?1.45:1)*
      (this.technique(p,'attack')?.attack||1)*(1+this.bonus(p,'attack'))*(p.enemy===q.uid?(p.nature===4?1.5:1.3):1)*
      (p.nature===2?1.1:1)*(this.sects[p.team-1]?.stage>=2?1.08:1);
    let guard=q.beast?1:(q.root==='土'?.8:1)*(q.blood===1?.88:1)*(this.technique(q,'guard')?.guard||1)*(1-this.bonus(q,'guard'));
    return Math.max(3,attack-this.battleRank(q)*2)*guard
  }
  kill(p,q){
    p.wins++;p.xp+=28;q.killer=p.uid;
    if(!p.beast){
      this.story(p,'击败'+q.name+(p.enemy===q.uid?'，大仇得报':''));
      if(p.enemy===q.uid){this.clearDebt(p,q);p.enemy=null;p.enemyName=p.cause=null}
      if(q.item&&this.transfer(p,q.item,'夺宝')){q.item=null;this.effect(p,'夺宝');this.log(p.name+'夺走了'+q.name+'的法宝',p)}
      if(q.book!=null&&p.book==null){p.book=q.book;this.story(p,'缴获《'+books[p.book].name+'》')}
      this.inheritVolume(p,q);
      p.material+=q.beast?3:1
    }
    if(!q.beast){
      for(let r of this.people)if(r!==p&&r!==q&&alive(r)&&!r.beast&&(r.master===q.uid||r.parent===q.uid||r.second===q.uid||r.mate===q.uid||r.uid===q.second||r.uid===q.parent||r.uid===q.master)){
        this.rememberDeed(r,p,-6,q.name+'遇害');r.enemy=p.uid;r.enemyName=p.name;r.cause=q.name+'遇害';this.story(r,'因'+q.name+'之死，与'+p.name+'结仇');this.count('结仇')
      }
    }
    this.log(p.name+'击败了'+q.name,p)
  }
  adventure(p){
    this.count('奇遇');
    if(this.r()<.45&&!(p.item?.level>=3))this.forge(p,true);
    else if(p.book==null){
      p.book=Math.floor(this.r()*books.length);this.story(p,'山洞悟得《'+books[p.book].name+'》');this.effect(p,'悟道')
    }else{p.xp+=55;p.material+=2;this.story(p,'误入洞天，得修为与两份灵材');this.effect(p,'奇遇')}
  }
  educate(p,group){
    if(p.age<5)return;
    if(!p.master&&p.rank<3){
      let mentors=group.filter(q=>q.rank>p.rank&&q.rank>=2&&!q.job?.captive&&q.age>=16&&alive(q));
      if(mentors.length){
        const m=this.pick(mentors);p.master=m.uid;p.masterName=m.name;
        this.story(p,'拜'+m.name+'为师');this.story(m,'收'+p.name+'为徒');this.count('拜师');
        if(m.book!=null&&p.book==null){p.book=m.book;this.story(p,'师授《'+books[p.book].name+'》');this.count('传功')}
        this.inheritVolume(p,m)
      }
    }
    if(p.book==null&&p.rank&&p.team&&this.r()<.32){
      p.book=this.sect(p.team).book;this.story(p,'研习宗门《'+books[p.book].name+'》')
    }
    if(p.rank>=1&&this.springs.some(v=>apart(v,p)<10))p.material+=this.ageId===0?2:1;
    const cost=4+(p.item?.level||0)*4;
    if(p.material>=cost&&p.rank>=2&&!(p.item?.level>=3)&&!p.job?.smithUid){p.material-=cost;this.forge(p)}
    p.material=Math.min(30,p.material)
  }
  passOn(p){
    this.lostGoods(p);
    this.unlock(p);
    const f=this.families[p.clan];
    const child=q=>q.parent===p.uid||q.second===p.uid;
    const heir=this.people.filter(q=>alive(q)&&(child(q)||q.master===p.uid))
      .sort((a,b)=>child(b)-child(a)||b.rank-a.rank)[0];
    if(heir){
      if(p.item&&this.transfer(heir,p.item,'继承')){this.familyEvent(p,p.name+'传宝于'+heir.name);p.item=null}
      if(heir.book==null&&p.book!=null){heir.book=p.book;this.story(heir,'继承'+p.name+'的《'+books[p.book].name+'》');this.count('传功')}
      this.inheritVolume(heir,p)
    }
    if(p.ascended){f.glory++;this.familyEvent(p,p.name+'飞升');this.count('飞升');return}
    if(p.blessed||p.rank>=3)this.familyEvent(p,p.name+'陨落');
    if(p.blessed)this.log('天眷者'+p.name+'陨落',p);
    const sealed=!!p.mind?.sealed;
    if(!sealed&&p.rank>=3&&this.sect(p.team)?.side==='魔'&&this.r()<(p.rank>=4?.8:.32)){
      const host=this.people.find(q=>alive(q)&&!q.beast&&!q.passage&&!q.visit&&!q.job?.captive&&!q.job?.duelField&&!q.blessed&&!q.previous&&!q.mind?.sealed&&q.age>=16&&q.rank<3&&q.team!==p.team&&apart(q,p)<40);
      if(host&&!this.wardMind(host,'夺舍')){
        const old=host.name;
        this.unlock(host,true);this.separate(host,'遭人夺舍');
        if(host.job)this.endJob(host);
        this.lostGoods(host);this.leaveHome(host);
        if(this.kingdoms)this.preparePossession(host,p);
        host.previous=p.name;host.soul=p.soul;host.nature=p.nature;host.rank=3;delete host.breakYears;host.xp=0;this.takeMemory(host,p);
        host.gift=Math.max(p.gift,host.gift);host.blessed=p.blessed;host.goal=null;
        // A gate can fall between the fatal hit and this tick's soul transfer.
        const former=this.sect(p.team);
        host.team=former&&!former.ruin?former.id:0;
        if(this.kingdoms&&former?.ruin&&former.folk===this.allegiance(host))host.exileFrom=former.id;
        host.master=null;host.masterName=null;host.enemy=p.enemy??null;host.enemyName=p.enemyName??null;
        const text=p.name+'夺舍'+old+'，重返金丹境';
        this.story(host,'被'+p.name+'夺舍，保留肉身灵根');this.history(text,host);
        if(!this.kingdoms)this.recordTale('夺舍',text,host,[p,host],2);
        this.count('夺舍');this.effect(host,'夺舍','#ef8eff');return
      }
    }
    if(sealed||(p.blessed||p.rank>=3&&this.r()<.32)&&this.soulRoom()){
      const level=Math.max(0,(p.mind?.level||0)-(sealed?0:1));
      if(sealed){delete p.mind.sealed;this.count('轮回印生效')}
      this.souls.push({year:this.year+2+Math.floor(this.r()*4),name:p.name,book:p.book,volume:this.edition(p),
        dreamArt:p.arts?.slice().sort((a,b)=>b.casts-a.casts)[0]?.kind,soul:p.soul,mindLevel:level,sealed,
        blessed:p.blessed,gift:p.gift,x:p.x,y:p.y,
        lives:this.kingdoms?this.lifeHistory(p):undefined});
      this.log(p.name+(sealed?'凭印守住魂境，归入轮回':'魂入轮回'),p)
    }
  }
  reap(){
    if(!this.people.some(p=>!alive(p)))return;
    for(const p of this.people)if(!alive(p)&&!p.beast)this.passOn(p);
    for(const p of this.people)if(!alive(p))this.roster.delete(p.uid);
    this.people=this.people.filter(alive);this.census();
    for(const s of this.sects)if(!s.ruin){
      if(s.chief&&this.person(s.chief)?.team!==s.id)s.chief=0;
      if(s.alchemist&&this.person(s.alchemist)?.team!==s.id)s.alchemist=0
    }
  }
  rebirth(){
    this.souls=this.souls.filter(s=>{
      if(s.year>this.year||this.people.length>=this.growthLimit)return true;
      const pool=this.people.filter(q=>!q.beast&&!q.job?.captive&&q.age>=20&&alive(q)&&this.dry(q.x,q.y)&&
        !(q.race&&this.tribes?.active&&this.tribes.championsOnly));
      const family=this.kingdoms?pool.filter(q=>this.nativeLife(q)):pool;
      const parent=family.length?this.pick(family):null;
      if(this.kingdoms&&!parent)return true;
      const a=parent||this.near(s.x,s.y,50);
      if(!a)return true;
      const p=this.spawn(a,parent?.team||0,false,parent);
      if(s.mindLevel)p.mind={level:s.mindLevel,points:0};
      if(s.sealed){
        p.mind.returned=this.year;
        this.story(p,'轮回印散去，保留前世魂境')
      }
      if(s.dreamArt)p.dreamArt=s.dreamArt;
      if(s.volume)p.volume=s.volume;else delete p.volume;
      p.previous=s.name;p.soul=s.soul;p.nature=this.temperament(p);p.book=s.book??null;
      p.gift=Math.max(p.gift,this.kingdoms?Math.min(2.7,s.gift*.9):s.gift*.9);p.blessed=s.blessed;
      if(this.kingdoms){
        p.lives=s.lives||[{name:s.name}];p.rebornAt=this.year;
        const village=this.village(parent.home);
        if(village&&this.villagers(village).length<this.villageCapacity(village))this.moveIn(p,village);
        this.recordTale('转世',s.name+'转世为'+p.folk+'族'+p.name,p,[p],2,{folk:p.folk})
      }else if(s.blessed||s.sealed)this.recordTale('转世',s.name+'转世为'+p.name,p,[p],2);
      this.story(p,'前世为'+s.name+'，觉醒宿慧');this.history(s.name+'转世为'+p.name,p);
      this.effect(p,'转世');this.count('转世');return false
    })
  }
  disaster(){
    const people=this.people.filter(p=>!p.beast&&alive(p));
    if(!people.length)return;
    let a=this.pick(people);
    for(let p of people)if(apart(p,a)<11)p.hp-=Math.max(10,52-p.rank*7)*(p.blessed?.5:1);
    const site=this.near(a.x,a.y,16);
    if(site&&this.people.length<this.growthLimit)this.spawn(site,0,true);
    this.effect(a,'天雷');this.count('劫雷');this.log('劫雷落在'+a.name+'附近',a);this.reap()
  }
  newYear(){
    if(this.year>=this.nextAge)this.setAge((this.ageId+1)%ages.length);
    else if(this.ageId===3)this.disaster();
    this.diplomacy();this.rebirth();
    this.rebuildYear()
  }
}
if(typeof module!=='undefined')module.exports=Lore;

;
﻿'use strict';
// Scheduled group activities use stable actor ids. Combat and deliveries retain priority.
const lifeDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const schoolTitles=['未入学','童生','秀才','举人','大儒'];
class Living extends (typeof module==='undefined'?Lore:require('./lore.js')){
  lifeNews(kind,p,msg){
    this.count(kind);
    const list=this.lifeLog??=[];
    list.unshift({year:this.year,id:p.uid,x:p.x,y:p.y,msg,kind});
    if(list.length>50)list.pop();
    if(this.records[kind]===1||p.blessed||p.soul===this.pinned)this.history(msg,p)
  }
  // Compare both lines, including grandparents no longer alive.
  closeKin(a,b){
    const line=p=>[p.uid,p.parent,p.second,...(p.grands||[])].filter(Boolean);
    const ids=line(a);
    return a.clan===b.clan||line(b).some(n=>ids.includes(n))
  }
  partner(p){
    const q=p.mate&&this.person(p.mate);
    if(q&&q.mate===p.uid&&p.age>=18&&q.age>=18&&q.home===p.home&&q.team===p.team&&lifeDistance(p,q)<28)return q
  }
  familyYear(group){
    const single=group.filter(p=>!p.mate&&p.age>=18&&p.age<65&&(!p.previous||this.kingdoms)&&!p.job&&!(p.mourn>this.year));
    for(const a of single){
      if(a.mate)continue;
      const b=single.filter(b=>!b.mate&&a!==b&&Math.abs(a.age-b.age)<=16&&
        a.master!==b.uid&&b.master!==a.uid&&a.enemy!==b.uid&&b.enemy!==a.uid&&
        lifeDistance(a,b)<15&&!this.closeKin(a,b)&&this.reachable(a,b))
        .sort((x,y)=>lifeDistance(a,x)-lifeDistance(a,y))[0];
      if(!b)continue;
      if(a.crush!==b.uid){a.crush=b.uid;continue}
      if(b.crush!==a.uid&&this.year%3)continue;
      a.mate=b.uid;b.mate=a.uid;a.crush=b.crush=0;
      this.story(a,'与'+b.name+'结为道侣');this.story(b,'与'+a.name+'结为道侣');
      this.lifeNews('结缘',a,a.name+'与'+b.name+'结为道侣');this.effect(a,'结缘','#ffb3bd');
      break
    }
  }
  bornAt(pos,team,parents){
    const paired=parents.filter(p=>this.partner(p));
    const parent=this.pick(paired.length?paired:parents);
    return this.spawn(pos,team,false,parent)
  }
  register(p,parent){
    super.register(p,parent);
    if(!parent)return;
    const q=this.partner(parent);
    p.grands=[parent.parent,parent.second,q?.parent,q?.second].filter(Boolean);
    if(!q)return;
    p.second=q.uid;p.secondName=q.name;
    p.gift=Math.min(2.2,(p.gift*3+q.gift)/4);
    if(p.book==null&&q.book!=null&&p.uid%2===0)p.book=q.book;
    this.story(q,'与'+parent.name+'育有'+p.name);
    this.story(p,'双亲为'+parent.name+'、'+q.name);
    this.lifeNews('双亲育子',parent,parent.name+'与'+q.name+'迎来孩子'+p.name)
  }
  separate(p,why){
    const q=p.mate&&this.person(p.mate);
    if(q&&q.mate===p.uid){
      q.mate=0;q.mourn=this.year+3;
      this.story(q,'道侣'+p.name+why);
      this.lifeNews('离别',q,p.name+why+'，'+q.name+'独守旧约三年')
    }
    p.mate=0
  }
  passOn(p){
    this.separate(p,p.ascended?'飞升':'离世');
    super.passOn(p)
  }
  // The village school keeps some educated children in their home economy.
  schoolYear(v,group){
    const teacher=group.filter(p=>p.study>=2&&p.age>=18).sort((a,b)=>b.study-a.study)[0];
    const learner=group.find(p=>p.age>=6&&p.age<=15&&!p.schooled);
    if(teacher&&learner&&this.year%5===v.id%5){
      learner.schooled=true;learner.gift=Math.max(learner.gift,Math.min(2.2,learner.gift+.12));
      this.story(learner,'蒙'+teacher.name+'启蒙，留乡读书');
      this.lifeNews('乡学授业',teacher,teacher.name+'在'+v.name+'教'+learner.name+'识字');
      this.effect(teacher,'授业')
    }
    for(const p of group){
      if(!p.schooled||p.age<10)continue;
      if(!p.study){
        if(p.nature!==1&&p.nature!==4&&p.uid%4!==0)continue;
        p.study=1;this.story(p,'入乡学成为童生')
      }
      if(p.study===4||p.age<12||!p.lessons||p.lessons<p.study*3||(this.year+p.uid)%4)continue;
      p.study++;p.lessons=0;
      this.story(p,'乡试晋为'+schoolTitles[p.study]);
      this.lifeNews('乡试',p,v.name+'的'+p.name+'考取'+schoolTitles[p.study]);this.effect(p,schoolTitles[p.study])
    }
  }
  villageStep(p){
    if(p.study&&!p.duty&&p.age>=12&&!(p.nextRead>this.time)){
      const v=this.village(p.home);
      if(v&&!v.shortage&&v.food>8){
        p.action=p.study>=3?'编修农书':'村塾研读';
        if(lifeDistance(p,v)>3){this.go(p,v,.8,true);return}
        p.reading=(p.reading||0)+1;
        if(p.reading>=6){
          p.reading=0;p.nextRead=this.time+40;p.lessons=(p.lessons||0)+1;
          if(p.study>=3){v.food=Math.min(144,v.food+p.study);this.count('劝农')}
          if(p.study===4){v.coins++;this.count('修志')}
        }
        return
      }
    }
    super.villageStep(p)
  }
  kill(p,q){
    super.kill(p,q);
    if(!q.beast||p.beast)return;
    const hunters=this.people.filter(h=>h.hp>0&&h.job?.hunt===q.uid&&lifeDistance(h,q)<18);
    if(!hunters.length)return;
    for(const h of hunters){
      h.material+=2;this.story(h,'围猎'+q.name+'，分得灵材两份');
      this.endJob(h)
    }
    this.lifeNews('围猎得胜',p,p.name+'斩杀'+q.name+'，到场猎手分得灵材')
  }
  // A meeting can only settle after both sides reach the same place.
  schedule(p,type,a,extra={}){
    p.job={social:type,x:a.x,y:a.y,name:a.name,until:this.time+96,team:p.team,...extra};
    p.goal=null;p.raid=false;p.action=type
  }
  planLife(){
    const groups=new Map();
    for(const p of this.people)if(!p.beast&&p.hp>0){
      const key=p.home?-p.home:p.team;
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(p)
    }
    for(const [id,group] of groups){
      if(id)this.familyYear(group);
      if(id<0)this.schoolYear(this.village(-id),group)
    }
    for(const p of this.people){
      if(!p.hometown||p.home||p.previous&&!this.kingdoms||p.job||p.hp<70||p.rank<2||p.visitAfter>this.year||
        p.goal?.siege||p.restUntil>this.time)continue;
      const v=this.village(p.hometown);
      if(!v||!this.reachable(p,v)||this.people.some(q=>q.job?.visit===v.id))continue;
      const residents=this.villagers(v);
      if(!residents.length||(!v.shortage&&this.year%4!==p.uid%4))continue;
      this.schedule(p,v.shortage?'回乡救荒':'返乡探亲',v,{visit:v.id,until:this.time+224});
      p.visitAfter=this.year+12
    }
    if(this.year%6===0&&this.people.length<this.growthLimit-5&&this.people.filter(p=>p.beast).length<5){
      const wild=this.springs.filter(a=>this.dry(a.x,a.y)&&this.villages.every(v=>lifeDistance(v,a)>26)&&
        this.sects.some(s=>!s.ruin&&lifeDistance(s,a)<70&&this.reachable(s,a)));
      if(wild.length){
        const spot=wild[(this.year/6)%wild.length],b=this.spawn(spot,0,true);
        this.lifeNews('兽迹',b,b.name+'循灵气出没，惊动附近宗门')
      }
    }
    for(const s of this.sects){
      const members=groups.get(s.id);
      if(s.ruin||!members||members.length<5)continue;
      const free=members.filter(p=>p.age>=14&&!p.job&&p.hp>=65&&!p.goal?.siege&&!(p.restUntil>this.time)&&this.reachable(p,s));
      const nearest=(a,b)=>lifeDistance(a,s)-lifeDistance(b,s);
      free.sort(nearest);
      const beast=this.people.find(b=>b.beast&&b.hp>0&&lifeDistance(b,s)<72&&!this.people.some(p=>p.job?.hunt===b.uid));
      if(beast){
        const team=free.filter(p=>p.rank>=2&&this.reachable(p,beast)).slice(0,2);
        if(team.length===2){
          for(const p of team)this.schedule(p,'结队猎妖',beast,{hunt:beast.uid});
          this.lifeNews('组队猎妖',team[0],s.name+'派'+team[0].name+'、'+team[1].name+'追猎'+beast.name)
        }
      }
      const idle=free.filter(p=>!p.job&&lifeDistance(p,s)<40);
      if(idle.length<3)continue;
      const season=(s.id+this.year)%5;
      if(season===0||season===3){
        const teacher=this.officer(s,'teacher');
        const master=teacher&&idle.includes(teacher)&&teacher.book!=null?teacher:idle.find(p=>p.rank>=2&&p.book!=null&&p.age>=18);
        if(!master)continue;
        const students=idle.filter(q=>q.rank<master.rank&&q!==master&&q.mate!==master.uid)
          .sort((a,b)=>Number(b.master===master.uid)-Number(a.master===master.uid)||a.rank-b.rank).slice(0,3);
        if(!students.length)continue;
        this.schedule(master,'开坛讲法',s,{pupils:students.map(q=>q.uid)});
        for(const q of students)this.schedule(q,'上山听讲',s,{mentor:master.uid});
      }else if(season===1){
        const vein=this.springs.find(a=>this.access(a,s.id)&&lifeDistance(a,s)<50);
        if(!vein)continue;
        for(const p of idle.filter(p=>p.rank>0&&p.rank<4&&this.reachable(p,vein)).slice(0,2))
          this.schedule(p,'巡守灵脉',vein,{name:s.name+'灵脉'})
      }else{
        // On one of the two sparring seasons, let idle seniors meet a
        // peer. Keep the normal match if the sect cannot field a pair.
        const seniors=season===2?idle.filter(p=>this.sovereign(p)&&p.age>=18):[];
        const challenger=seniors.find(p=>seniors.some(q=>p!==q&&q.uid!==p.mate));
        const a=challenger||idle.find(p=>p.age>=18&&idle.some(q=>q.uid===p.mate))||idle.find(p=>p.rank>=1);
        if(!a)continue;
        const b=challenger?seniors.filter(q=>q!==a&&q.uid!==a.mate)
          .sort((x,y)=>Math.abs(x.rank-a.rank)-Math.abs(y.rank-a.rank))[0]:
          idle.find(q=>q.uid===a.mate)||idle.find(q=>a!==q&&q.rank>=1&&Math.abs(a.rank-q.rank)<=1);
        if(!b)continue;
        const type=a.mate===b.uid?'道侣合修':'同门切磋';
        this.schedule(a,type,s,{peer:b.uid});this.schedule(b,type,s,{peer:a.uid})
      }
    }
  }
  jobTarget(p){
    const j=p.job;
    if(j?.social)return j.hunt?this.person(j.hunt):j;
    return super.jobTarget(p)
  }
  work(p){
    const j=p.job;
    if(!j.social)return super.work(p);
    const a=this.jobTarget(p),other=(j.peer||j.mentor)&&this.person(j.peer||j.mentor);
    if(!a||this.time>=j.until||j.team!==p.team||!this.reachable(p,a)||
       j.mentor&&!other?.job?.pupils?.includes(p.uid)||j.peer&&other?.job?.peer!==p.uid||
       j.peer&&j.social==='道侣合修'&&p.mate!==j.peer){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(lifeDistance(p,a)>2.4){
      this.go(p,a,p.rank>=3?1.24:.88,!j.hunt);return true
    }
    if(j.hunt||j.mentor)return true;
    if(j.visit){
      if((j.wait=(j.wait||0)+1)<10)return true;
      const v=this.village(j.visit),group=this.villagers(v);
      if(!group.length){this.endJob(p);return false}
      const kin=group.filter(q=>q.uid===p.parent||q.uid===p.second||q.parent===p.uid||q.second===p.uid);
      const pupil=group.filter(q=>q.age>=5&&q.age<16&&!q.visitor).sort((a,b)=>a.age-b.age)[0];
      let msg=p.name+'回到'+v.name;
      for(const q of kin){q.hp=100;this.story(q,p.name+'归家探望，调养气血')}
      if(kin.length)msg+='探望'+kin.map(q=>q.name).join('、');
      if(v.shortage||v.food<group.length*2){
        v.food=Math.min(144,v.food+24);msg+='，施雨催熟田粮';this.count('救荒')
      }else if(pupil){
        pupil.visitor=p.uid;pupil.gift=Math.max(pupil.gift,Math.min(2.2,pupil.gift+.18));
        if(pupil.book==null)pupil.book=p.book;
        this.inheritVolume(pupil,p);
        this.story(pupil,'得返乡的'+p.name+'指点，资质提升');msg+='，指点'+pupil.name;this.count('返乡传艺')
      }else{
        v.trees=Math.min(20,v.trees+8);msg+='，催生林木'
      }
      this.story(p,msg);this.villageNews(v,msg);this.lifeNews('返乡',p,msg);this.effect(p,'还乡')
    }else if(j.pupils){
      const present=j.pupils.map(uid=>this.person(uid)).filter(q=>q?.job?.mentor===p.uid&&lifeDistance(q,a)<=2.4);
      if(!present.length){j.wait=0;return true}
      if((j.wait=(j.wait||0)+1)<12)return true;
      const appointed=this.officer(this.sect(p.team),'teacher')===p;
      if(appointed){this.credit(p);this.count('长老授业')}
      for(const q of present){
        if(!q.master||!this.person(q.master)){q.master=p.uid;q.masterName=p.name;this.count('拜师')}
        if(q.book==null){q.book=p.book;this.count('传功')}
        this.impart(p,q);
        q.xp+=appointed?50:35;q.material++;this.story(q,'听'+p.name+'开坛讲法，得修为与灵材');this.endJob(q)
      }
      this.story(p,'开坛为'+present.map(q=>q.name).join('、')+'讲法');
      this.lifeNews('开坛',p,p.name+'在'+j.name+'讲法，'+present.length+' 人悟道');this.effect(p,'讲法');
    }else if(j.peer){
      if(lifeDistance(other,a)>2.4||p.uid>other.uid){j.wait=0;return true}
      if((j.wait=(j.wait||0)+1)<10)return true;
      if(p.mate===other.uid){
        for(const q of [p,other]){q.xp+=48;q.hp=100;this.story(q,'与道侣合修，气血尽复')}
        this.lifeNews('合修',p,p.name+'与'+other.name+'合修，互助破境')
      }else{
        const winner=this.sparWinner(p,other,'同门切磋')||(this.damage(p,other)*(1+this.r())>this.damage(other,p)*(1+this.r())?p:other);
        const loser=winner===p?other:p;
        winner.material+=2;loser.xp+=45;
        this.story(winner,'切磋胜过'+loser.name+'，获灵材');this.story(loser,'切磋不敌'+winner.name+'，有所领悟');
        this.lifeNews('切磋',winner,winner.name+'与'+loser.name+'点到为止，胜者得材，败者悟道')
      }
      this.effect(p,j.social);this.endJob(other)
    }else{
      if((j.wait=(j.wait||0)+1)<14)return true;
      if(!j.returning){
        const s=this.sect(p.team);
        Object.assign(j,{returning:true,x:s.x,y:s.y,name:s.name,social:'巡山回报',wait:0,until:this.time+96});
        return true
      }
      const s=this.sect(p.team);
      s.fort=Math.min(100,s.fort+6);p.xp+=32;
      this.lifeNews('巡山',p,p.name+'巡脉归山，整修'+s.name+'山防')
    }
    this.endJob(p);return true
  }
}
if(typeof module!=='undefined')module.exports=Living;

;
'use strict';
// One shared reservoir per 8×8 map square. Only the fixed simulation step consumes qi.
const qiSide=8,qiCols=40,qiRows=24,qiMax=600;
const qiCell=a=>Math.max(0,Math.min(qiRows-1,Math.floor(a.y/qiSide)))*qiCols+
  Math.max(0,Math.min(qiCols-1,Math.floor(a.x/qiSide)));
const qiPos=i=>({x:(i%qiCols+.5)*qiSide,y:(Math.floor(i/qiCols)+.5)*qiSide});
const qiBound=n=>Math.max(0,Math.min(qiMax,n));
const commentaries={
  金:['破锋','斗法伤害',4],木:['长生','每刻回血',.06],水:['听潮','修炼速度',5],
  火:['明心','破境概率',2],土:['镇岳','斗法减伤',4]
};
const limits=[0,1,3,6,12];
class Cultivation extends (typeof module==='undefined'?Living:require('./living.js')){
  initDao(){
    const n=qiCols*qiRows;
    if(!this.dao){
      const qi=Array.from({length:n},(_,i)=>this.ambientQi(i));
      this.dao={qi,flow:true,limit:0,serial:0,returns:[]};
      for(const v of this.springs)this.pourQi(v,330)
    }
    // Scratch data is not part of a save. Old worlds keep their existing random stream.
    Object.defineProperty(this,'qiDelta',{value:new Int16Array(n),configurable:true})
  }
  ambientQi(i){return 92+this.elevation(qiPos(i))*10}
  qiAt(a){return this.dao.qi[qiCell(a)]}
  drawQi(a,cost){
    const k=qiCell(a);
    if(this.dao.qi[k]<cost)return false;
    this.dao.qi[k]-=cost;return true
  }
  breathingPlace(p,preferred,allowed){
    if(this.qiAt(preferred)>=60)return preferred;
    // Only divert a resting cultivator to a nearby, accessible alternative.
    let best=preferred,score=0;
    for(const v of allowed){
      const d=Math.hypot(v.x-p.x,v.y-p.y);
      if(d>48||this.qiAt(v)<160)continue;
      const weight=this.qiAt(v)-d*3;
      if(weight>score&&this.reachable(p,v)){best=v;score=weight}
    }
    return best
  }
  qiRate(a,vein=false){
    const value=this.qiAt(a);
    return (.72+Math.min(540,value)/500+(vein?.32*Math.min(1,value/120):0))*Math.min(1,value/80)
  }
  cultivate(p,amount,vein=false){
    const k=qiCell(p),q=this.dao.qi;
    const rate=this.qiRate(p,vein),cost=1+Math.floor(p.rank/2);
    const spent=Math.min(q[k],cost);
    q[k]-=spent;p.xp+=amount*rate*spent/cost;
    if(vein&&spent){
      const v=this.springs.find(v=>Math.hypot(v.x-p.x,v.y-p.y)<9);
      if(v&&!v.dormant){
        v.reserve=Math.max(0,this.sourceLevel(v)-spent);
        if(!v.reserve)this.exhaust(v)
      }
    }
  }
  pourQi(a,amount){
    const i=qiCell(a),x=i%qiCols,y=Math.floor(i/qiCols),q=this.dao.qi;
    let change=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(x+dx<0||x+dx>=qiCols||y+dy<0||y+dy>=qiRows)continue;
      const k=i+dx+dy*qiCols,before=q[k];
      q[k]=qiBound(before+Math.trunc(amount/[1,2,4][Math.abs(dx)+Math.abs(dy)]));
      change+=q[k]-before
    }
    return change
  }
  tendQi(a,add){
    if(!Number.isFinite(a?.x)||!Number.isFinite(a?.y)||a.x<0||a.y<0||a.x>=qiCols*qiSide||a.y>=qiRows*qiSide)return false;
    if(!this.pourQi(a,add?300:-300))return false;
    const name=add?'降灵雨':'引灵散去';
    this.count(name);this.effect(a,add?'灵雨':'散灵',add?'#8ffff2':'#ffc08a');return true
  }
  circulateQi(){
    const q=this.dao.qi,d=this.qiDelta;
    d.fill(0);
    // Exchange against the old field; every transfer has an equal opposite entry.
    if(this.dao.flow)for(let i=0;i<q.length;i++){
      if(i%qiCols){
        const f=Math.trunc((q[i]-q[i-1])/12);
        d[i]-=f;d[i-1]+=f
      }
      if(i>=qiCols){
        const f=Math.trunc((q[i]-q[i-qiCols])/12);
        d[i]-=f;d[i-qiCols]+=f
      }
    }
    for(let i=0;i<q.length;i++){
      const diff=this.ambientQi(i)-q[i];
      q[i]=qiBound(q[i]+d[i]+Math.sign(diff)*Math.min(Math.abs(diff),diff>0?4:2))
    }
    const pulse=[40,28,12,20][this.ageId];
    for(const v of this.springs){
      if(v.dormant){
        this.pourQi(v,-80);this.refill(v,6)
      }else{
        this.pourQi(v,pulse);
        if(v.reserve!=null)this.refill(v,12)
      }
    }
  }
  passOn(p){
    if(!p.ascended&&p.rank>=2){
      const gain=this.pourQi(p,[0,0,50,130,240,420][Math.min(5,p.rank)]);
      if(gain>0){
        this.count('灵归天地');
        if(p.rank>=3){
          this.effect(p,'归灵','#66ffdb');
          this.dao.returns.unshift({x:p.x,y:p.y,year:this.year,name:p.name,rank:p.rank,gain});
          if(this.dao.returns.length>8)this.dao.returns.pop()
        }
      }
    }
    if(p.rank===5||p.ascended){
      if(this.dao.limit)this.history(p.name+(p.ascended?'飞升':'陨落')+'，化神腾出一席',p)
    }
    super.passOn(p)
  }
  setDaoLaw(key,value){
    if(key==='limit'? !limits.includes(value) : key!=='flow'||typeof value!=='boolean')return false;
    this.dao[key]=value;return true
  }
  summitCount(){
    let count=0;
    for(const p of this.people)if(!p.beast&&p.hp>0&&!p.ascended&&p.rank===5)count++;
    return count
  }
  summitFull(p){return p.rank===4&&this.dao.limit>0&&this.summitCount()>=this.dao.limit}
  waitForSummit(p){
    p.xp=this.need(p);p.action='静候化神空位';
    if(!p.waitingSince){
      p.waitingSince=this.year;this.story(p,'化神席满，保留修为等候空位');this.count('候位')
    }
  }
  // Revised manuscripts are immutable snapshots. A new editor never rewrites a sibling's copy.
  edition(p){return p?.volume?.book===p?.book?p?.volume:undefined}
  priorEditions(v){return [v.id,...(v.prior||[])].slice(0,6)}
  volumeAuthor(v){return v.authors[v.authors.length-1].name}
  volumeTitle(v){return this.bookName(v.book)+'·'+commentaries[v.element][0]+' '+['初注','再编','定本'][v.authors.length-1]}
  volumeBonus(p,root){
    const v=this.edition(p);
    return v?.element===root?v.authors.length*commentaries[root][2]:0
  }
  // A scribe can leave one technique they actually know. Older editions keep
  // the original folios, even if a later editor has to drop the oldest one.
  folios(v){return v?v.authors.filter(a=>a.art).slice(-2):[]}
  manuscriptEntry(p,v){
    const entry={name:p.name,year:this.year};
    if(!p.arts?.length)return entry;
    const pages=this.folios(v);
    const art=p.arts.filter(a=>!pages.some(b=>b.art===a.kind)).sort((a,b)=>b.casts-a.casts)[0];
    if(art){
      entry.art=art.kind;this.count('录术入卷');
      if(this.artPath(art)){
        Object.assign(entry,{branch:art.branch,uid:p.uid,soul:p.soul});
        this.count('心诀入卷')
      }
    }
    return entry
  }
  writeVolume(p,founding=false){
    if(p.beast||p.home||p.rank<3||p.rank>5&&![10,15,20].includes(p.rank))return;
    const old=this.edition(p);
    if(old?.authors.length>=3)return;
    if(p.book==null)p.book=['水','火','木','金','土'].indexOf(p.root);
    const authors=[...(old?.authors||[]),this.manuscriptEntry(p,old)];
    const v=p.volume={id:++this.dao.serial,book:p.book,authors,element:old?.element||p.root};
    if(old)v.prior=this.priorEditions(old);
    if(old?.seal)v.seal=old.seal;
    const kind=old?'续写功法':'开创功法';
    const msg=p.name+(old?'续写':'撰成')+'《'+this.volumeTitle(v)+'》';
    this.count(kind);this.story(p,msg);this.familyEvent(p,msg);
    if(!founding){
      this.effect(p,old?'续篇':'著经','#f5d991');
      if(authors.length===3)this.history(msg,p)
    }
    return v
  }
  inheritVolume(p,source){
    const v=this.edition(source),current=this.edition(p);
    if(!v||p.book!=null&&v.book!==p.book||current?.authors.length>v.authors.length||
       current?.authors.length===v.authors.length&&(!v.seal||current.seal))return false;
    p.book=v.book;p.volume=v;this.count('传本');
    this.story(p,'承得'+this.volumeAuthor(v)+'所撰《'+this.volumeTitle(v)+'》');return true
  }
  register(p,parent){
    super.register(p,parent);
    if(!parent)return;
    const second=this.person(p.second);
    const donor=(this.edition(second)?.authors.length||0)>(this.edition(parent)?.authors.length||0)?second:parent;
    if(this.edition(donor)){
      p.book=donor.book;this.inheritVolume(p,donor)
    }
  }
  volumeList(){
    const list=new Map();
    function row(v){
      if(!list.has(v.id))list.set(v.id,{v,owners:[],shelves:[]});
      return list.get(v.id)
    }
    for(const p of this.people){
      const v=this.edition(p);
      if(!v||p.hp<=0||p.ascended||p.beast)continue;
      row(v).owners.push(p)
    }
    // A lost chest or a courier's pack is not a usable library.
    for(const s of this.sects)if(!s.ruin&&s.copies)for(const v of Object.values(s.copies))row(v).shelves.push(s);
    return [...list.values()].sort((a,b)=>b.owners.length-a.owners.length||b.v.authors.length-a.v.authors.length||b.v.id-a.v.id)
  }
  grantVolume(p,id){
    const v=this.volumeList().find(row=>row.v.id===id)?.v;
    if(!v||this.person(p.uid)!==p||p.beast||p.home||p.job?.captive||this.edition(p)?.id===id)return false;
    this.switchManual(p,v.book);p.volume=v;
    this.story(p,'天授《'+this.volumeTitle(v)+'》');this.count('赐卷');this.effect(p,'赐卷');return true
  }
  healing(p){return super.healing(p)+this.volumeBonus(p,'木')}
  training(p){return super.training(p)*(1+this.volumeBonus(p,'水')/100)}
  odds(p){return p.rank<2?1:Math.min(.99,super.odds(p)+this.volumeBonus(p,'火')/100)}
  damage(p,q){return super.damage(p,q)*(1+this.volumeBonus(p,'金')/100)*(1-this.volumeBonus(q,'土')/100)}
}
if(typeof module!=='undefined')module.exports=Cultivation;

;
'use strict';
// The four old blood traits keep their existing stats. A negative id is one of
// those original traits. A positive id belongs to a particular founding body.
class Ancestry extends (typeof module==='undefined'?Cultivation:require('./cultivation.js')){
  bloodSources(p){
    if(!p||p.beast)return [];
    return p.lines||[{id:-1-p.blood,kind:p.blood,share:100}]
  }
  mixBlood(a,b,preferred){
    const pool=new Map();
    for(const parent of [a,b])for(const line of this.bloodSources(parent)){
      const old=pool.get(line.id);
      if(old)old.share+=line.share;
      else pool.set(line.id,{...line})
    }
    // Keep at most four sources. Scale the remainder back to exactly 100%,
    // breaking ties by the inherited trait and then by parent order.
    const lines=[...pool.values()].sort((x,y)=>y.share-x.share||
      Number(y.kind===preferred)-Number(x.kind===preferred));
    const kept=lines.filter(l=>l.share>=(b?10:5)).slice(0,4);
    const total=kept.reduce((n,l)=>n+l.share,0);
    let left=100;
    for(const l of kept){l.share=Math.floor(100*l.share/total);left-=l.share}
    for(let i=0;i<left;i++)kept[i].share++;
    return kept
  }
  register(p,parent){
    super.register(p,parent);
    if(!parent)return;
    const second=this.person(p.second);
    if(!second&&!parent.lines)return;
    const lines=this.mixBlood(parent,second,p.blood);
    p.blood=lines[0].kind;
    if(lines.length===1&&lines[0].id<0)return;
    p.lines=lines;
    if(lines.length>1){
      this.count('血脉交融');
      this.story(p,'承得'+lines.length+'支血脉，主脉占'+lines[0].share+'%')
    }else this.story(p,'承得'+lines[0].name+'所立祖脉')
  }
  establishLine(p){
    if(p.beast||p.home||p.rank!==5||p.lines?.[0].id===p.uid)return;
    if(p.lines?.[0]?.crest&&p.lines[0].share>=50){
      this.story(p,'化神时承续'+p.lines[0].name+'所立帝脉');return
    }
    p.lines=[{id:p.uid,kind:p.blood,share:100,name:p.name,year:this.year}];
    delete p.lineAim;
    const msg=p.name+'化神立脉，后人可承其祖脉';
    this.count('化神立脉');this.familyEvent(p,msg);this.story(p,msg);
    this.effect(p,'立脉','#ffc883')
  }
  // Derived on demand. A line can survive under another surname long after
  // its founder has left the world. Identical names do not imply shared blood.
  ancestralLines(){
    const groups=new Map();
    for(const p of this.people){
      if(p.beast||!p.lines||p.hp<=0||p.ascended)continue;
      for(const l of p.lines){
        if(l.id<=0)continue;
        if(!groups.has(l.id))groups.set(l.id,{id:l.id,name:l.name,kind:l.kind,year:l.year,crest:l.crest,heirs:[]});
        const row=groups.get(l.id);
        if(p.uid===l.id)row.founder=p;
        else row.heirs.push({p,share:l.share,main:l===p.lines[0]})
      }
    }
    for(const row of groups.values())row.heirs.sort((a,b)=>b.share-a.share||a.p.uid-b.p.uid);
    return [...groups.values()].sort((a,b)=>b.heirs.length-a.heirs.length||b.year-a.year||b.id-a.id)
  }
  // The body owns these shares. Neither a sibling nor a parent is modified.
  strengthenLine(p,step){
    const lines=p.lines;
    if(!lines||lines.length<2)return 0;
    const prior=lines[0],target=lines.find(l=>l.id===p.lineAim)||prior;
    const n=Math.min(75-target.share,step);
    if(n<=0)return 0;
    let moved=0;
    while(moved<n){
      let donor;
      for(const l of lines)if(l!==target&&l.share>5&&(!donor||l.share>donor.share))donor=l;
      if(!donor)break;
      donor.share--;target.share++;moved++
    }
    lines.sort((x,y)=>y.share-x.share);
    p.blood=lines[0].kind;
    if(prior!==lines[0]){
      this.count('主脉更替');
      this.story(p,'主脉转为'+this.bloodName(p.blood)+(lines[0].name?'，承自'+lines[0].name:''))
    }
    if(moved&&target.share===75){
      const msg=p.name+'返祖，'+(target.name||this.bloodName(p.blood))+'一脉占七成五';
      this.count('返祖');this.story(p,msg);this.familyEvent(p,msg);this.effect(p,'返祖','#ffd287')
    }
    return moved
  }
  lineYear(p){
    if(p.lines?.length>1&&(!p.home||p.martial||p.schooled||p.lineAim!=null))this.strengthenLine(p,p.lines.length===2?2:1)
  }
  honorAncestor(p){
    if(!p.lines||p.lines.length<2)return;
    // A conscious choice takes precedence over the family's inclination.
    if(p.lineAim==null){
      const founder=p.lines.find(l=>l.name?.startsWith(p.clan));
      const ancestral=founder||p.lines.find(l=>l.kind===this.families[p.clan].blood);
      if(ancestral&&this.focusLine(p,ancestral.id)){
        this.count('祭祖归脉');
        this.familyEvent(p,p.name+'祭祖，转修'+this.bloodName(ancestral.kind)+'一脉');
        return
      }
    }
    const gain=this.strengthenLine(p,12);
    if(gain)this.story(p,'祭祖感应，所修血脉提升'+gain+'个百分点')
  }
  ancestryRegen(p){
    const main=p.lines?.[0];
    return !main?1:main.share>=75?(main.id>0?2:1):0
  }
}
if(typeof module!=='undefined')module.exports=Ancestry;

;
'use strict';
// Fixed save order. The dominant kind remains p.root for all existing bonuses.
const elementOrder=['金','木','水','火','土'];
const feeding={金:'土',木:'水',水:'金',火:'木',土:'火'};
const suppressing={金:'火',木:'金',水:'土',火:'水',土:'木'};
const singleRoots=elementOrder.map((_,i)=>Object.freeze(elementOrder.map((_,j)=>i===j?100:0)));
class Elements extends (typeof module==='undefined'?Ancestry:require('./ancestry.js')){
  rootParts(p){
    const i=elementOrder.indexOf(p.root),v=p.elements;
    // Old saves, and actors whose root was set directly, keep the root they had.
    return v?.length===5&&v[i]>=Math.max(...v)?v:singleRoots[i]
  }
  nativeRoot(p){
    // Draw variation independently of terrain, names and the simulation's random stream.
    let state=(this.seed^Math.imul(p.uid,0x9e3779b1))>>>0;
    const roll=n=>{
      state=(Math.imul(state,1664525)+1013904223)>>>0;
      return Math.floor(state/4294967296*n)
    };
    const i=elementOrder.indexOf(p.root),others=[0,1,2,3,4].filter(j=>j!==i),n=roll(100);
    if(n<22)return singleRoots[i].slice();
    const v=[0,0,0,0,0];
    let shares;
    if(n<62){const other=30+roll(21);shares=[100-other,other]}
    else if(n<82)shares=[45,30,25];
    else if(n<94)shares=[40,20,15,15,10];
    else shares=[20,20,20,20,20];
    v[i]=shares[0];
    for(const part of shares.slice(1))v[others.splice(roll(others.length),1)[0]]=part;
    return v
  }
  blendRoots(a,b,first){
    const x=this.rootParts(a),y=this.rootParts(b);
    const total=x.map((n,i)=>n+y[i]),v=total.map(n=>Math.floor(n/2));
    // Allocate the odd halves in rotating order. Five traits must still sum to 100.
    let left=100-v.reduce((sum,n)=>sum+n,0);
    for(let k=0;k<5&&left;k++){
      const i=(first+k)%5;
      if(total[i]%2){v[i]++;left--}
    }
    return v
  }
  inheritRoot(p,parent){
    if(!parent){p.elements=this.nativeRoot(p);return}
    const other=this.partner(parent),roll=this.r();
    if(other&&roll>=.30){
      const first=p.uid%5,v=p.elements=this.blendRoots(parent,other,first);
      const top=Math.max(...v);
      for(let i=0;i<5;i++)if(v[(first+i)%5]===top){p.root=elementOrder[(first+i)%5];break}
      p.birthRoot='合生';this.count('双亲合根')
    }else if(!other&&roll<.76){
      p.root=parent.root;p.elements=this.rootParts(parent).slice();p.birthRoot='承根'
    }else{
      p.elements=this.nativeRoot(p);p.birthRoot='变灵';this.count('灵根变异')
    }
  }
  resonance(p,kind){
    if(p.chaos)return 80;
    const v=this.rootParts(p),part=k=>v[elementOrder.indexOf(k)];
    return Math.max(0,Math.min(100,Math.round(part(kind)+(part(feeding[kind])-part(suppressing[kind]))/2)))
  }
  rootChoices(p){
    const v=this.rootParts(p);
    return elementOrder.filter((kind,i)=>v[i]>=20&&!p.arts?.some(a=>a.kind===kind))
      .sort((a,b)=>Number(b===p.root)-Number(a===p.root)||this.resonance(p,b)-this.resonance(p,a))
  }
  practiceChoice(p,kind){
    if(!p||this.person(p.uid)!==p||p.beast)return '此人已离开';
    if(p.job?.captive)return '脱困后方能静修';
    if(kind===null)return p.rootAim?'':'尚未择术';
    if(p.home||!p.rank||p.age<5)return '入道炼气后方能择术';
    if(p.rootAim===kind)return '正在参悟此术';
    if(!elementOrder.includes(kind)||this.rootParts(p)[elementOrder.indexOf(kind)]<20)return '此行未满两成';
    if(p.arts?.some(a=>a.kind===kind))return '已习此术';
    if((p.arts?.length||0)>=this.capacity(p))return '术位已满';
    return ''
  }
  choosePractice(p,kind){
    if(this.practiceChoice(p,kind))return false;
    if(kind===null){
      delete p.rootAim;
      if(p.job?.rootStudy)this.endJob(p)
    }else{
      p.rootAim=kind;
      if(!p.job)this.beginPractice(p)
    }
    return true
  }
  beginPractice(p){
    this.schedule(p,'择术静修',p,{rootStudy:true,until:this.time+240})
  }
  work(p){
    const j=p.job;
    if(!j.rootStudy)return super.work(p);
    if(!p.rootAim||j.team!==p.team||this.time>=j.until||!p.rank||p.home){
      this.endJob(p);return false
    }
    p.action='择术静修';
    const vein=this.springs.some(v=>!v.dormant&&Math.hypot(v.x-p.x,v.y-p.y)<9);
    this.meditate(p,vein);
    this.cultivate(p,p.gift*this.training(p),vein);
    return true
  }
}
if(typeof module!=='undefined')module.exports=Elements;

;
'use strict';
// Soul identity (p.soul) and combat mana (p.spirit) already have separate jobs.
// Only p.mind follows the cultivator when a new body is taken.
const soulSteps=[
  {name:'未凝',max:24},
  {name:'凝神',max:54},
  {name:'守真',max:96,ward:.3},
  {name:'明心',max:144,ward:.5}
];
const mindCost={focus:12,study:18,ward:36,seal:72};
class SoulPath extends (typeof module==='undefined'?Elements:require('./elements.js')){
  mindStep(p){return soulSteps[p.mind?.level||0]}
  mindRegen(p){return 1+this.ancestryRegen(p)+(p.home&&(p.martial||p.schooled)?1:0)}
  mindCycle(p,year){
    const period=(p.mind?.level||0)+1;
    return year+(period-(year+p.soul)%period)%period
  }
  mindInfo(p){
    const level=p.mind?.level||0,step=soulSteps[level];
    return {level,name:step.name,points:p.mind?.points||0,max:step.max,sealed:!!p.mind?.sealed,
      need:Math.ceil(step.max*.95),next:soulSteps[level+1]?.name}
  }
  gainMind(p,amount){
    if(p.beast||p.hp<=0||p.ascended||amount<=0)return 0;
    const m=p.mind??={level:0,points:0};
    const gain=Math.min(soulSteps[m.level].max-m.points,amount);
    m.points+=gain;return gain
  }
  quietMind(p){
    // A quarter's worth of stillness at most, regardless of speed or job type.
    if(p.age<12||p.beast||p.job?.captive)return;
    const season=Math.floor(this.time/4);
    if(p.mind?.season===season)return;
    if(this.gainMind(p,1))p.mind.season=season
  }
  mindYear(p){
    if(p.beast||p.age<12||p.hp<=0||p.ascended||p.job?.captive)return;
    this.lineYear(p);
    this.gainMind(p,this.mindRegen(p));
    const m=p.mind,step=soulSteps[m.level];
    if(!soulSteps[m.level+1]||m.points<Math.ceil(step.max*.95))return;
    // A personal cycle instead of drawing from the world's event stream.
    if(this.mindCycle(p,this.year)!==this.year)return;
    m.level++;
    const name=soulSteps[m.level].name;
    this.count('魂修进阶');this.story(p,'元神修至'+name);
    if(m.level===3||p.blessed||p.soul===this.pinned){
      this.effect(p,'明魂','#a7f7ff');
      if(p.soul===this.pinned||!this.records['初入'+name]){
        this.count('初入'+name);this.history(p.name+'魂修已至'+name,p)
      }
    }
  }
  kill(p,q){
    super.kill(p,q);
    if(p.beast||q.beast||!q.mind?.points)return;
    const gain=this.gainMind(p,Math.floor(q.mind.points*.7));
    if(gain){
      q.mind.points-=gain;
      this.count('摄取余魂');this.story(p,'斗法后收拢'+q.name+'的余魂，元神 +'+gain)
    }
  }
  wardChance(p){return this.mindStep(p).ward||0}
  wardMind(p,threat){
    const m=p.mind;
    if(!m||m.level<2||m.points<mindCost.ward||this.r()>=this.wardChance(p))return false;
    m.points-=mindCost.ward;
    this.count('元神抵御'+threat);
    this.story(p,'耗'+mindCost.ward+'点元神抵御'+threat);this.effect(p,'护心','#b1f7fc');
    return true
  }
  afterPossession(host,old){
    if(!old.mind){delete host.mind;return}
    host.mind={level:old.mind.level,points:Math.floor(old.mind.points/2)}
  }
  // Reserve queue places for living bearers of a rebirth seal.
  soulRoom(){
    let seats=60-this.souls.length;
    for(const p of this.people)if(p.mind?.sealed&&!p.ascended)seats--;
    return seats>0
  }
  // Recheck immutable ids and current slot contents at confirmation time.
  mindChoice(p,action){
    const cost=mindCost[action?.type];
    const blocked=reason=>({ok:false,reason,cost});
    if(!p||this.person(p.uid)!==p||p.beast)return blocked('此人已无法修魂');
    if(p.job?.captive)return blocked('恢复自由后可用');
    if(p.age<12)return blocked('年满十二后可用');
    const m=this.mindInfo(p);
    if(action?.type==='study'){
      if(p.home||p.rank<1)return blocked('炼气后可悟术');
      const v=this.edition(p);
      if(!v||v.id!==action.volume||!this.folios(v).some(f=>f.art===action.art))return blocked('当前注本未载此术');
      if(p.arts?.some(a=>a.kind===action.art))return blocked('已习得此术');
      if(this.reservedArt(p,action.art))return blocked('末位已留给静修，可先取消择术');
      const full=(p.arts?.length||0)>=this.capacity(p);
      if(full&&!p.arts.some(a=>a.kind===action.replace))return blocked('请指定要替换的术法');
      if(!full&&action.replace!=null)return blocked('仍有空位，无需替换');
      if(m.level<1)return blocked('达到凝神后可用')
    }else if(action?.type==='focus'){
      const line=p.lines?.find(l=>l.id===action.id);
      if(!line||p.lines.length<2)return blocked('此人没有这支血脉');
      if((p.lineAim??p.lines[0].id)===line.id)return blocked('已在修炼此脉');
      if(p.lineYear===this.year)return blocked('本年已引脉')
    }else if(action?.type==='seal'){
      if(m.sealed)return blocked('已结轮回印');
      if(m.level<3)return blocked('达到明心后可用');
      if(!this.soulRoom())return blocked('暂无可用轮回名额')
    }else return blocked('无此修行方式');
    if(m.points<cost)return blocked('还需 '+(cost-m.points)+' 点元神');
    return {ok:true,cost}
  }
  // Rituals and explicit choices draw on the same allowance and cooldown.
  focusLine(p,id){
    const choice=this.mindChoice(p,{type:'focus',id});
    if(!choice.ok)return false;
    const l=p.lines.find(l=>l.id===id);
    p.lineAim=id;p.lineYear=this.year;
    this.story(p,'引'+(l.name||'')+this.bloodName(l.kind)+'一脉入体');
    this.strengthenLine(p,12);this.count('引脉');this.effect(p,'引脉','#ffc681');
    p.mind.points-=choice.cost;
    return true
  }
  invokeMind(p,action){
    if(action?.type==='focus')return this.focusLine(p,action.id);
    const choice=this.mindChoice(p,action);
    if(!choice.ok)return false;
    if(action.type==='study'){
      const i=p.arts?.findIndex(a=>a.kind===action.replace)??-1;
      const old=i>=0?p.arts.splice(i,1)[0]:null;
      if(!this.learnArt(p,action.art,'神悟《'+this.volumeTitle(p.volume)+'》')){
        if(old)p.arts.splice(i,0,old);
        return false
      }
      this.count('神悟卷中术')
    }else{
      p.mind.sealed=true;
      this.count('结轮回印');this.story(p,'结轮回印，身陨后携记忆转世');
      this.effect(p,'结印','#b4f5ff')
    }
    p.mind.points-=choice.cost;
    return true
  }
}
if(typeof module!=='undefined')module.exports=SoulPath;

;
﻿'use strict';
const courtDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const martialTitles=['乡勇','拳师','武师','宗师','武圣'];
const realmNames=['梁','越','齐','楚','晋','燕','秦','吴','蜀','赵'];
class Dynasty extends (typeof module==='undefined'?SoulPath:require('./soulpath.js')){
  capital(v){return v&&this.village(v.realm)}
  nation(v){const c=this.capital(v);return c?realmNames[c.id-1]+'国':'乡里自治'}
  report(kind,p,msg){
    this.lifeNews(kind,p,msg);this.story(p,msg);
    if(['和解','赠材','育兽','灵兽托孤','结交'].includes(kind))this.effect(p,kind);
    const list=this.affairs??=[];
    list.unshift({kind,year:this.year,msg,x:p.x,y:p.y,id:p.uid});
    if(list.length>48)list.pop()
  }
  opposed(v,t){
    if(this.kingdoms&&this.relation(this.villageCountry(v),this.villageCountry(t))==='交战')return true;
    return !!this.campaigns?.some(c=>c.from===v.realm&&c.against===t.realm||c.from===t.realm&&c.against===v.realm)
  }
  tradeAllowed(v,t){return !this.opposed(v,t)&&super.tradeAllowed(v,t)}
  power(p){return 3+2*(p.martial||0)+(p.pet?3:0)+Math.min(3,p.merit||0)}
  drill(p){
    if((p.martial||0)>=4)return;
    p.practice=(p.practice||0)+1;
    if(p.practice<3+(p.martial||0)*2)return;
    p.practice=0;p.martial=(p.martial||0)+1;
    this.report('武道晋阶',p,p.name+'练成'+martialTitles[p.martial]);this.effect(p,'武进')
  }
  villageStep(p){
    const v=this.village(p.home),d=p.duty;
    if(d?.army){
      const war=this.campaigns?.find(c=>c.id===d.army);
      const t=war&&!d.returning?this.village(war.target):v;
      if(!this.reachable(p,t)){d.returning=true;return}
      p.action=t===v?'卸甲归乡':'进军'+t.name;
      if(courtDistance(p,t)>3)this.go(p,t,.97,true);
      else if(t===v)p.duty=null;
      else{p.action='列阵攻城';war.clash??=this.time+18}
      return
    }
    if(p.age>=16&&!p.study&&!d&&!v.shortage&&v.food>10&&!(p.trainAfter>this.time)&&
      (p.martial||p.nature===2||p.uid%4===1)){
      p.action='村口练武';
      if(courtDistance(p,v)>4){this.go(p,v,.8,true);return}
      p.moves=(p.moves||0)+1;
      if(p.moves>=6){p.moves=0;p.trainAfter=this.time+48;this.drill(p)}
      return
    }
    super.villageStep(p)
  }
  courtYear(){
    this.campaigns??=[];
    if(this.kingdoms)return; // Villages belong to their patron's country.
    const groups=this.villages.map(v=>this.villagers(v));
    for(const v of this.villages){
      const people=groups[v.id-1],cap=this.capital(v);
      if(!people.length){v.realm=v.king=0;continue}
      if(!cap||!groups[cap.id-1].length||cap.realm!==cap.id)v.realm=0;
      const eligible=people.filter(p=>p.age>=18).sort((a,b)=>this.power(b)+(b.study||0)*2-this.power(a)-(a.study||0)*2);
      if(!eligible.length)continue;
      if((this.year+v.id)%6===0){
        const pair=eligible.filter(p=>p.martial&&p.hp>=55&&courtDistance(p,v)<9&&!p.duty?.army).slice(0,2);
        if(pair.length===2){
          const [a,b]=pair.sort((a,b)=>this.power(b)-this.power(a));
          this.drill(a);this.drill(b);this.story(b,'与'+a.name+'比武，精进拳法');
          this.report('乡里比武',a,a.name+'与'+b.name+'在'+v.name+'比武，互授拳法')
        }
      }
      if(v.realm&&v.realm!==v.id&&v.occupied+18<=this.year&&
        !this.campaigns.some(c=>c.target===v.id||c.from===v.realm||c.against===v.realm)){
        const leader=eligible.find(p=>p.martial>=2&&(p.enemy||p.merit||v.shortage));
        if(leader&&people.length>=8){
          const former=this.nation(v);
          v.realm=v.id;v.king=leader.uid;v.peace=this.year+6;
          this.report('复国',leader,leader.name+'带领乡勇脱离'+former+'，复立'+this.nation(v))
        }
      }
      if(!v.realm&&people.length>=8&&v.level>=1&&v.food>=12){
        v.realm=v.id;v.peace=this.year+5;v.king=eligible[0].uid;
        this.report('建国',eligible[0],eligible[0].name+'在'+v.name+'立'+this.nation(v));this.effect(v,'立国')
      }
      if(v.realm!==v.id){
        if(v.realm&&this.year%4===0&&v.food>people.length*3&&cap.food<138){
          v.food-=6;cap.food+=6;this.count('国赋')
        }
        continue
      }
      if(!people.some(p=>p.uid===v.king)){
        const heir=eligible.find(p=>p.parent===v.king||p.second===v.king)||eligible[0];
        v.king=heir.uid;this.report('继位',heir,heir.name+'接掌'+this.nation(v))
      }
      const busy=id=>this.campaigns.some(c=>c.from===id||c.against===id);
      if(busy(v.id)||v.peace>this.year||v.food<people.length*2+10||this.year%4!==v.id%4)continue;
      const army=eligible.filter(p=>p.uid!==v.king&&p.hp>=70&&(!p.duty||p.duty.work&&!p.duty.returning))
        .sort((a,b)=>this.power(b)-this.power(a)).slice(0,3);
      if(army.length<2)continue;
      const score=t=>courtDistance(v,t)-(this.relation(v.patron,t.patron)==='交战'?45:0)-Math.min(30,t.food*.2);
      const target=this.villages.filter(t=>t.realm&&t.realm!==v.id&&!busy(t.realm)&&this.capital(t)?.realm===t.realm&&
        this.capital(t).peace<=this.year&&this.relation(v.patron,t.patron)!=='结盟'&&
        courtDistance(v,t)<155&&this.reachable(v,t)).sort((a,b)=>score(a)-score(b))[0];
      if(!target)continue;
      const id=this.time*16+v.id;
      v.food-=10;
      this.campaigns.push({id,from:v.id,against:target.realm,target:target.id,until:this.time+340});
      for(const p of army){p.duty={army:id};this.story(p,'随军出征'+target.name)}
      this.report('国战',army[0],this.nation(v)+'耗粮十石，'+army[0].name+'率乡勇攻打'+this.nation(target)+target.name)
    }
  }
  settleWars(){
    if(!this.campaigns?.length)return;
    this.campaigns=this.campaigns.filter(c=>{
      const v=this.village(c.from),t=this.village(c.target),r=this.village(c.against);
      const squad=this.people.filter(p=>p.duty?.army===c.id&&!p.duty.returning);
      const valid=squad.length&&v.realm===c.from&&t.realm===c.against&&r.realm===c.against;
      if(valid&&this.time<c.until&&!(c.clash<=this.time))return true;
      v.peace=r.peace=this.year+8;
      for(const p of squad)p.duty.returning=true;
      const attackers=squad.filter(p=>courtDistance(p,t)<=4);
      if(!valid||!attackers.length){this.count('撤军');return false}
      const defenders=this.villagers(t).filter(p=>p.age>=16&&courtDistance(p,t)<15).sort((a,b)=>this.power(b)-this.power(a)).slice(0,2);
      const force=team=>team.reduce((n,p)=>n+this.power(p),0);
      const aid=this.garrison(c,v,t);
      if(aid.peace)return false;
      const attack=force(attackers)+aid.attack+this.r()*7;
      const defense=force(defenders)+t.level*2+aid.defense+this.r()*6;
      const won=attack>defense;
      const victor=won?attackers[0]:defenders[0],loser=won?defenders[0]:attackers[0];
      const msg=this.nation(v)+(won?'攻占':'败退于')+this.nation(t)+t.name+
        (aid.guard?'，'+aid.guard.name+'护城':'')+(aid.escort?'，'+aid.escort.name+'护军':'');
      if(won){
        for(const q of this.villages)if(q===t||q.realm===t.id&&t===r){q.realm=v.id;q.king=0;q.occupied=this.year}
        this.count('易主')
      }
      for(const p of [...attackers,...defenders]){
        p.hp=Math.max(1,p.hp-(attackers.includes(p)===won?10:32));this.drill(p)
      }
      this.careForTown(aid.escort,attackers);this.careForTown(aid.guard,defenders);
      const afflicted=won?t:v;
      for(const p of won?defenders:attackers)if(p.hp<82){
        p.woundUntil=this.time+192;this.count('负伤归养')
      }
      afflicted.recoverUntil=this.year+6;
      const h=this.scorch(afflicted,'国战烽火',2);
      const e=this.recordTale('国战',msg,afflicted,[victor,loser],2);
      if(h)h.tale=e.id;
      this.requestRelief(afflicted);this.requestMedic(afflicted);
      if(victor)victor.merit=(victor.merit||0)+1;
      if(loser&&victor)this.grudge(loser,victor,'国战受挫');
      this.report('国战结算',victor||attackers[0],msg);this.villageNews(t,msg);this.effect(t,won?'易主':'守住');
      return false
    })
  }
  grudge(p,q,why){
    p.enemy=q.uid;p.enemyName=q.name;p.cause=why;
    this.story(p,why+'，记恨'+q.name);this.count('积怨')
  }
  damage(p,q){
    return super.damage(p,q)*(1+.16*(p.martial||0)+.09*(p.pet?.level||0))*(q.pet?.kind==='守'?.84:1)
  }
  kill(p,q){
    if(q.beast&&!q.riftOrigin&&!p.beast&&!p.pet&&p.age>=16&&(p.rank>=2||p.martial)&&
      (p.nature===4||(p.uid+q.uid)%3===0)){
      p.pet={name:q.name,kind:q.name==='赤焰虎'?'攻':'守',level:1,bond:0};
      this.report('驯兽',p,p.name+'降服'+q.name+'，结下灵契');this.effect(p,'结契');
      return
    }
    if(p.enemy===q.uid)this.report('雪恨',p,p.name+'击败宿敌'+q.name);
    super.kill(p,q);
    if(q.friend&&!p.beast){
      const f=this.person(q.friend);
      if(f&&f!==p)this.grudge(f,p,'挚友遇害')
    }
  }
  passOn(p){
    if(p.pet){
      const heir=this.people.find(q=>!q.pet&&q.hp>0&&!q.ascended&&(q.parent===p.uid||q.second===p.uid||q.master===p.uid||q.uid===p.mate));
      if(heir){heir.pet=p.pet;this.report('灵兽托孤',heir,p.name+'的'+p.pet.name+'转而守护'+heir.name)}
      p.pet=null
    }
    const f=p.friend&&this.person(p.friend);
    if(f?.friend===p.uid){f.friend=0;this.story(f,'挚友'+p.name+(p.ascended?'飞升':'离世'))}
    super.passOn(p)
  }
  politics(){
    for(const s of this.sects){
      if(s.ruin||this.kingdoms&&s.folk||s.tenure>this.year||s.council>this.year)continue;
      const chief=this.person(s.chief);
      if(!chief||chief.job||chief.hp<65||!this.reachable(chief,s))continue;
      const rivals=this.people.filter(p=>p.team===s.id&&p!==chief&&p.rank>=2&&p.age>=18&&!p.job&&p.hp>=65&&
        (p.nature===5||p.nature===2||p.enemy===chief.uid||p.wins>1)&&this.reachable(p,s));
      const rival=rivals.sort((a,b)=>b.rank-a.rank||b.wins-a.wins)[0];
      if(!rival||rival.mate===chief.uid||rival.friend===chief.uid)continue;
      s.council=this.year+11;
      this.schedule(chief,'山门应争',s,{contest:rival.uid});
      this.schedule(rival,'争夺掌门',s,{contest:chief.uid,claim:true});
      this.report('宗门内斗',rival,rival.name+'不服'+chief.name+'，召集同门争掌'+s.name)
    }
  }
  work(p){
    const j=p.job;
    if(!j.contest&&!j.exile)return super.work(p);
    const s=this.sect(j.team),other=this.person(j.contest);
    if(!s||s.ruin||p.team!==s.id||this.time>=j.until||!this.reachable(p,j)||
      j.contest&&(this.kingdoms&&s.folk||other?.job?.contest!==p.uid||s.chief!==(j.claim?other.uid:p.uid))){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(courtDistance(p,j)>3){this.go(p,j,1,true);return true}
    if(j.exile){
      const target=this.sect(j.exile);
      if(!target.ruin&&target.side==='魔'){
        if(s.alchemist===p.uid)s.alchemist=0;
        if(s.chief===p.uid)s.chief=0;
        this.offense(s,target,3,'收留叛逃门人'+p.name);
        p.team=target.id;p.outcast=s.id;this.switchManual(p,target.book);p.material+=3;
        this.report('叛逃入魔',p,p.name+'叛出'+s.name+'，携旧怨投奔'+target.name);
        this.pact(s,target,'交战',8);this.effect(p,'入魔')
      }
      this.endJob(p);return true
    }
    if(!j.claim||courtDistance(other,j)>3)return true;
    if((j.wait=(j.wait||0)+1)<8)return true;
    const votes=q=>this.people.filter(h=>h.team===s.id&&(h.master===q.uid||h.friend===q.uid||h.mate===q.uid)).length;
    const score=q=>q.rank*3+Math.min(5,q.wins)+votes(q)*2+(q.pet?2:0)+this.backing(q)+
      Math.min(4,q.riftMerit||0)-(q.disgrace>this.year?6:0)+this.r()*10;
    const winner=score(p)>score(other)?p:other,loser=winner===p?other:p;
    this.endJob(p);this.endJob(other);
    s.chief=winner.uid;s.tenure=this.year+6;s.fort=Math.max(1,s.fort-12);
    for(const c of s.circles||[])c.mandate=0;
    if(s.circle)s.circle.mandate=0;
    if(s.alchemist===s.chief)s.alchemist=0;
    this.grudge(loser,winner,'争掌失利');
    this.report('争掌决胜',winner,winner.name+'在'+s.name+'压过'+loser.name+'，山防受损');
    const refuge=this.sects.filter(t=>!t.ruin&&t.side==='魔'&&this.reachable(loser,t)).sort((a,b)=>courtDistance(a,s)-courtDistance(b,s))[0];
    if(s.side==='正'&&refuge&&loser.nature!==4){
      this.schedule(loser,'出走投魔',refuge,{exile:refuge.id,until:this.time+380});
      this.story(loser,'离开山门，准备投奔'+refuge.name)
    }
    return true
  }
  planLife(){
    this.courtYear();
    this.politics();
    super.planLife();
    for(const p of this.people){
      if(p.beast)continue;
      if(p.pet&&p.pet.level<3&&p.age>=12){
        const v=this.village(p.home);
        if(v?v.food>28:p.material>0){
          if(v)v.food--;else p.material--;
          if(++p.pet.bond>=4*p.pet.level){p.pet.level++;this.report('育兽',p,p.name+'喂养的'+p.pet.name+'升至'+p.pet.level+'阶')}
        }
      }
      if(p.age<16||p.job||this.year%3!==p.uid%3)continue;
      const enemy=p.enemy&&this.person(p.enemy);
      if(enemy&&courtDistance(p,enemy)<12&&p.team===enemy.team&&p.cause&&p.nature!==2){
        this.clearDebt(p,enemy);this.report('和解',p,p.name+'与'+enemy.name+'当面解怨');p.enemy=0;p.enemyName=p.cause=null;continue
      }
      if(!p.friend){
        const q=this.people.find(q=>q!==p&&!q.beast&&!q.friend&&q.age>=16&&q.team===p.team&&q.home===p.home&&
          p.enemy!==q.uid&&q.enemy!==p.uid&&p.mate!==q.uid&&courtDistance(p,q)<6);
        if(q){p.friend=q.uid;q.friend=p.uid;this.story(q,'与'+p.name+'结交');this.report('结交',p,p.name+'与'+q.name+'结为挚友')}
      }else{
        const q=this.person(p.friend);
        if(q&&p.material>=3&&q.material<2&&courtDistance(p,q)<10&&this.relation(p.team,q.team)!=='交战'){
          p.material-=2;q.material+=2;this.rememberDeed(q,p,1,'挚友赠材');this.story(q,'受'+p.name+'赠材');this.report('赠材',p,p.name+'赠挚友'+q.name+'两份灵材')
        }
      }
    }
  }
}
if(typeof module!=='undefined')module.exports=Dynasty;


;
﻿'use strict';
const trekDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const villageStage=(v,right)=>({x:v.x+(right?4:-4),y:v.y+5});
class Travels extends (typeof module==='undefined'?Dynasty:require('./dynasty.js')){
  invite(v,s,p){
    if(this.people.some(q=>q.job?.recruit===v.id))return;
    const elder=this.people.filter(q=>q.team===s.id&&q.age>=18&&q.rank>=2&&q.hp>60&&!q.job&&!q.goal?.siege&&
      q.uid!==s.chief&&this.reachable(q,v)).sort((a,b)=>trekDistance(a,v)-trekDistance(b,v))[0];
    if(!elder)return;
    this.schedule(elder,'下山收徒',v,{recruit:v.id,student:p.uid,until:this.time+192});
    Object.assign(elder.job,villageStage(v,false));
    p.duty={trip:'拜师',teacher:elder.uid,until:elder.job.until};
    this.story(p,'等候'+s.name+'的'+elder.name+'前来试灵')
  }
  work(p){
    const j=p.job;
    if(!j.recruit&&!j.escort)return super.work(p);
    const s=this.sect(j.team),v=this.village(j.recruit),q=this.person(j.student);
    if(!s||s.ruin||p.team!==j.team||this.time>=j.until||!this.reachable(p,j)||
      j.recruit&&(!q||q.home!==v.id||q.duty?.teacher!==p.uid||v.patron!==s.id||v.policy==='休养'||s.food<2)){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(trekDistance(p,j)>2){this.go(p,j,.93,true);return true}
    if(j.escort){
      if(j.student&&q?.job?.escort&&trekDistance(q,s)>3){p.action='山门候徒';return true}
      if(!j.student){p.xp+=24;this.effect(p,'入门');this.count('抵达山门')}
      this.endJob(p);return true
    }
    if(trekDistance(q,villageStage(v,true))>2)return true;
    p.left=false;q.left=true;
    p.action='开坛试灵';
    if((j.wait=(j.wait||0)+1)<20)return true;
    this.leaveHome(q);q.team=s.id;q.master=p.uid;q.masterName=p.name;
    if(q.book==null&&p.book!=null){q.book=p.book;this.count('传功')}
    this.inheritVolume(q,p);
    v.lastStudent=this.year;s.food-=2;this.count('拜师');this.count('村中收徒');
    const msg=p.name+'在'+v.name+'收'+q.name+'为徒，同行回'+s.name;
    this.story(q,msg);this.report('下山收徒',p,msg);this.villageNews(v,msg);this.effect(q,'拜师');
    this.schedule(q,'随师入门',s,{escort:true,until:this.time+192});
    this.schedule(p,'领徒归山',s,{escort:true,student:q.uid,until:this.time+192});
    return true
  }
  planLife(){
    super.planLife();
    for(const v of this.villages){
      if(v.shortage||v.food<14)continue;
      const list=this.villagers(v);
      if(list.length<6)continue;
      const free=p=>p.age>=16&&p.hp>65&&p.uid!==v.king&&(!p.duty||p.duty.work&&!p.duty.returning);
      if((this.year+v.id)%5===0){
        const fighter=list.find(p=>p.martial&&free(p));
        const dest=this.villages.filter(t=>t!==v&&!this.opposed(v,t)&&this.reachable(v,t)&&trekDistance(v,t)<120&&
          this.villagers(t).some(q=>q.martial&&free(q))).sort((a,b)=>trekDistance(v,a)-trekDistance(v,b))[0];
        if(fighter&&dest){
          const defender=this.villagers(dest).find(q=>q.martial&&free(q));
          fighter.duty={trip:'踢馆',dest:dest.id,peer:defender.uid,until:this.time+224};
          this.story(fighter,'前往'+dest.name+'挑战'+defender.name)
        }
      }
      if((this.year+v.id)%6||!v.patron||this.people.some(p=>p.home===v.id&&p.duty?.mine))continue;
      const p=list.find(free);
      if(!p)continue;
      if(!v.mine||!this.reachable(v,v.mine)){
        v.mine=null;
        for(let i=0;i<16;i++){
          const a={x:v.x+Math.round(14*Math.cos(i*2.4)),y:v.y+Math.round(14*Math.sin(i*2.4))};
          if(!this.reachable(v,a)||this.sects.some(s=>trekDistance(a,s)<10)||this.springs.some(t=>trekDistance(t,a)<6))continue;
          if(!v.mine||this.elevation(a)>this.elevation(v.mine))v.mine=a
        }
      }
      if(v.mine)p.duty={trip:'采矿',mine:true,hall:v.patron,until:this.time+280}
    }
  }
  tripTarget(p){
    const d=p.duty,v=this.village(p.home);
    if(!d?.trip)return;
    if(d.returning)return v;
    if(d.teacher||d.challenger)return {...villageStage(v,true),name:v.name};
    if(d.mine)return d.cargo?this.sect(d.hall):v.mine;
    const dest=this.village(d.dest);
    return {...villageStage(dest,false),name:dest.name}
  }
  villageStep(p){
    const d=p.duty;
    if(!d?.trip)return super.villageStep(p);
    const v=this.village(p.home),a=this.tripTarget(p);
    if(d.challenger){
      const visitor=this.person(d.challenger);
      if(!visitor||visitor.duty?.peer!==p.uid||visitor.duty.returning||!this.reachable(p,v)){p.duty=null;return}
      p.action='擂台应战';if(trekDistance(p,a)>1.8)this.go(p,a,.9,true);else p.left=true;return
    }
    if(this.time>=d.until||!a||!this.reachable(p,a)||d.teacher&&this.person(d.teacher)?.job?.student!==p.uid||
      d.mine&&v.patron!==d.hall||d.peer&&this.opposed(v,this.village(d.dest))){
      p.duty={empty:true};return
    }
    p.action=d.returning?'返乡':d.teacher?'候师试灵':d.mine?d.cargo?'送矿上山':'前往矿场':'登门挑战';
    if(trekDistance(p,a)>1.8){this.go(p,a,.9,true);return}
    if(d.returning){p.duty=null;return}
    if(d.teacher)return;
    if(d.mine){
      if(!d.cargo){
        p.action='开采玄铁';
        if((d.workTicks=(d.workTicks||0)+1)<24)return;
        d.cargo=true;this.count('开矿');this.effect(p,'玄铁');return
      }
      a.iron=(a.iron||0)+1;v.coins+=2;
      this.report('运矿',p,p.name+'将玄铁送至'+a.name+'，'+v.name+'得两串市钱');this.effect(p,'交矿')
    }else{
      const q=this.person(d.peer);
      if(!q||q.home!==d.dest||q.duty&&!q.duty.work&&q.duty.challenger!==p.uid){d.returning=true;return}
      if(q.duty?.returning)return;
      q.duty={trip:'应战',challenger:p.uid,until:d.until};
      p.action='擂台比武';p.left=false;
      if(trekDistance(q,villageStage(this.village(d.dest),true))>2|| (d.round=(d.round||0)+1)<18)return;
      const win=this.power(p)+this.r()*7>this.power(q)+this.r()*7?p:q,lose=win===p?q:p;
      win.merit=(win.merit||0)+1;this.drill(p);this.drill(q);
      if(lose.nature===2)this.grudge(lose,win,'比武落败');
      else if(!p.friend&&!q.friend){p.friend=q.uid;q.friend=p.uid;this.count('以武会友')}
      const msg=p.name+'登门挑战'+q.name+'，'+win.name+'夺魁';
      this.report('登门挑战',win,msg);this.story(lose,msg);this.effect(win,'夺魁');q.duty=null
    }
    d.returning=true
  }
  forge(p,rare=false){
    const hall=this.sect(p.team),use=!rare&&p.rank>=2&&!p.item?.iron&&!(p.item?.level>=3)&&this.freeIron(hall)>0;
    super.forge(p,rare);
    if(use&&p.item){hall.iron--;p.item.iron=true;this.report('玄铁炼器',p,p.name+'用宗库玄铁淬炼法宝，伤害提升一成');this.effect(p,'淬炼')}
  }
  damage(p,q){return super.damage(p,q)*(p.item?.iron?1.1:1)}
}
if(typeof module!=='undefined')module.exports=Travels;

;
﻿'use strict';
// Paths are tile indices. The ocean mask and the completed road lookup are derived, not saved.
const routesCache=new WeakMap();
const goodsNames=['海盐','山茶','灵芝','青瓷'];
const gatheringNames={海盐:'山门灵宴',山茶:'春茶论道',灵芝:'百草丹会',青瓷:'鉴宝雅集'};
class Routes extends (typeof module==='undefined'?Travels:require('./travels.js')){
  tile(a){return Math.floor(a.y)*this.columns+Math.floor(a.x)}
  point(i){return {x:i%this.columns+.5,y:Math.floor(i/this.columns)+.5}}
  pavedRoads(){
    let cache=routesCache.get(this);
    if(!cache){
      const paved=new Uint8Array(this.land.length);
      for(const r of this.roads||[])for(let i=0;i<r.built;i++)paved[r.path[i]]=1;
      cache={paved};routesCache.set(this,cache)
    }
    return cache.paved
  }
  network(){
    // Land travellers and the map never need the ocean flood fill.
    this.pavedRoads();
    const cache=routesCache.get(this);
    if(cache.sea)return cache;
    const n=this.land.length,W=this.columns,sea=new Uint8Array(n),q=new Int32Array(n);
    let end=0;
    for(let i=0;i<n;i++)if(this.land[i]<3&&(i<W||i>=n-W||i%W===0||i%W===W-1)){sea[i]=1;q[end++]=i}
    for(let h=0;h<end;h++){
      const k=q[h];
      for(const j of [k-1,k+1,k-W,k+W])if(!sea[j]&&this.land[j]<3){sea[j]=1;q[end++]=j}
    }
    cache.sea=sea;return cache
  }
  // Search reachable dry land for a pier, then find shortest four-way routes at sea.
  navigate(start,finish){
    const W=this.columns,n=this.land.length,{sea}=this.network(),pier=finish==null;
    const q=new Int32Array(n),prev=new Int32Array(n).fill(-1);
    let end=1;q[0]=start;prev[start]=start;
    for(let h=0;h<end;h++){
      const at=q[h];
      if(!pier&&at===finish){
        const path=[at];
        let k=at;
        while(k!==start){k=prev[k];path.push(k)}
        return path.reverse()
      }
      for(const k of [at+1,at-1,at-W,at+W]){
        if(k<W||k>=n-W||k%W===0||k%W===W-1||prev[k]!==-1)continue;
        if(pier&&sea[k])return {...this.point(at),water:k};
        if(pier?this.land[k]<3:!sea[k])continue;
        prev[k]=at;q[end++]=k
      }
    }
    return null
  }
  preparePort(v){
    if(v.pier!==undefined)return;
    v.pier=this.navigate(this.tile(v));
    if(!v.pier)return;
    v.pier.name=v.name+'渡口';
    let hill=0,coast=0;
    for(let i=-14;i<=14;i++)for(let j=-14;j<=14;j++){
      const h=this.elevation({x:v.x+i,y:v.y+j});
      if(h===6)hill++;
      if(h===3)coast++
    }
    v.special??=coast>55?'海盐':hill>210?'灵芝':hill>70?'山茶':'青瓷';
    v.stock??=0;v.imports??={};v.portReady??=false
  }
  buildRoute(v,t){
    const field=this.field(t),path=[this.tile(v)],W=this.columns;
    if(!field[path[0]]||field[path[0]]>145)return;
    let k=path[0];
    while(field[k]>1){
      k=[k-1,k+1,k-W,k+W].find(i=>field[i]===field[k]-1);
      path.push(k)
    }
    const r={from:v.id,to:t.id,path,built:0};
    this.roads.push(r);return r
  }
  // Pick a paved neighbour on equal-length routes, including the return leg.
  // Split the faster stride so neither a bend nor a strip of water can be skipped.
  go(p,a,pace,shared=false,ground=false){
    if(!a)return;
    const paved=shared&&!p.beast&&(p.rank<3||ground)&&this.roads?.length?this.pavedRoads():null;
    if(!paved?.[this.tile(p)])return this.stepToward(p,a,pace,shared,ground,paved);
    this.stepToward(p,a,pace*.78,true,ground,paved);
    if(Math.hypot(p.x-a.x,p.y-a.y)>1.6)this.stepToward(p,a,pace*.78,true,ground,paved)
  }
  freeTrader(v){
    return this.villagers(v).find(p=>p.age>=16&&p.hp>=55&&p.uid!==v.king&&(!p.duty||p.duty.work&&!p.duty.returning))
  }
  openTrade(v,t){
    return !!(v&&t&&v.craft!=='休市'&&t.craft!=='休市'&&!this.opposed(v,t)&&this.relation(v.patron,t.patron)!=='交战')
  }
  // The village keeps the goods until a courier arrives. An injured resident
  // gets priority over a fair for the last local dose of lingzhi.
  forSale(v,k){
    if(!v?.imports?.[k])return false;
    return k!=='灵芝'||v.imports[k]>1||v.special==='灵芝'&&v.stock>0||!this.villagers(v).some(p=>this.injured(p))
  }
  sendBuyer(host,v,team){
    const reach=p=>Math.hypot(p.x-v.x,p.y-v.y)/(p.rank>=3?1.6:1)-(p.hometown===v.id?24:0);
    const p=team.filter(a=>a!==host&&a.hp>0&&a.team===host.team&&a.job?.host===host.uid&&this.reachable(a,v))
      .sort((a,b)=>reach(a)-reach(b))[0];
    if(!p)return false;
    const j=p.job;
    host.job.buyer=p.uid;
    Object.assign(j,{pickFair:'fetch',x:v.x,y:v.y,name:v.name,manifest:v.manifests?.[j.goods]||0});
    p.action='下山取'+j.goods;
    this.story(p,'为'+gatheringNames[j.goods]+'下山，到'+v.name+'取'+j.goods);
    return true
  }
  buyForFair(p,j,host,s,v){
    if(host.job.buyer!==p.uid||!this.reachable(p,j)){
      this.endJob(p);return false
    }
    const fetching=j.pickFair==='fetch',k=j.goods;
    const spoiled=fetching&&(!this.forSale(v,k)||j.manifest&&j.manifest!==v.manifests?.[k]);
    if(spoiled){
      this.story(p,k==='灵芝'&&this.villagers(v).some(q=>this.injured(q))?'把最后一份灵芝留给村中伤者':'会市订下的'+k+'已被动用，取消取货');
      this.endJob(p);return false
    }
    if(Math.hypot(p.x-j.x,p.y-j.y)>2.4){
      j.wait=0;p.action=fetching?'下山取'+k:'携'+k+'返山';
      this.go(p,j,p.rank>=3?1.48:1.08,true);return true
    }
    if(!fetching&&Math.hypot(p.x-host.x,p.y-host.y)>4.5){
      if(Math.hypot(s.x-host.x,s.y-host.y)<11&&this.reachable(p,host)){j.x=host.x;j.y=host.y}
      p.action='候主事收货';j.wait=0;return true
    }
    p.action=fetching?'验货装箱':'当面交货';
    if((j.wait=(j.wait||0)+1)<6)return true;
    if(fetching){
      j.fairLot={goods:k,vendor:v.id,manifest:v.manifests?.[k]||0,carrier:p.uid};
      v.imports[k]--;delete v.manifests?.[k];
      Object.assign(j,{pickFair:'carry',wait:0,x:s.x+5,y:s.y+5,name:s.name});
      // A coastal hall can stand right against the water.
      if(!this.dry(j.x,j.y)||!this.reachable(p,j)){j.x=s.x;j.y=s.y}
      this.report('会市领货',p,p.name+'在'+v.name+'领到'+k+'，带回'+s.name+'筹办'+gatheringNames[k]);
      this.effect(p,'领货');return true
    }
    host.job.fairLot=j.fairLot;
    delete j.fairLot;
    j.handed=true;v.coins+=3;
    this.report('会市交货',p,p.name+'将'+v.name+'的'+k+'交给主事'+host.name+'，村里得三钱');
    this.effect(host,'交镖');
    this.schedule(p,'赴'+gatheringNames[k],s,{fair:s.id,place:j.place,host:host.uid,goods:k,vendor:v.id,until:j.until});
    return true
  }
  routeYear(){
    this.roads??=[];this.boats??=[];
    const towns=this.villages.filter(v=>this.villagers(v).length>=5);
    for(const v of towns){
      this.preparePort(v);
      if(!v.special){v.special='山茶';v.stock=0;v.imports={}}
      if(v.shortage||v.food<12)continue;
      if(v.stock<6&&this.year%3===v.id%3){v.stock++;this.count('特产入库')}
      if(this.people.some(p=>p.home===v.id&&p.duty?.route))continue;
      const p=this.freeTrader(v);
      if(!p)continue;
      const assign=(trip,extra={})=>{p.duty={trip,route:true,...extra};p.action=trip};
      if(v.pier&&!v.portReady&&v.timber>=5){
        v.timber-=4;assign('修建渡口');continue
      }
      let road=this.roads.find(r=>r.from===v.id&&r.built<r.path.length);
      if(!road&&v.timber>=8&&this.roads.filter(r=>r.from===v.id).length<1){
        const targets=towns.filter(t=>t!==v&&this.openTrade(v,t)&&!this.roads.some(r=>r.from===t.id&&r.to===v.id))
          .sort((a,b)=>this.field(a)[this.tile(v)]-this.field(b)[this.tile(v)]);
        for(const t of targets){road=this.buildRoute(v,t);if(road)break}
      }
      const unloading=this.boats.find(b=>b.to===v.id&&b.moored&&!b.back&&!this.people.some(q=>q.duty?.unload===b.from));
      if(unloading){
        assign('渡口接货',{unload:unloading.from});continue
      }
      if(road&&v.timber>=4&&this.openTrade(v,this.village(road.to))&&
        !(road.built>=36&&!v.sentSea&&v.stock&&v.portReady&&!(v.nextCargo>this.year)&&towns.some(t=>t.portReady&&t.special!==v.special&&this.openTrade(v,t)))){
        v.timber-=3;assign('铺设驿道',{road:road.to,budget:36});continue
      }
      if(!v.stock||v.craft==='休市'||v.nextCargo>this.year)continue;
      const others=towns.filter(t=>v!==t&&t.special&&t.special!==v.special&&this.openTrade(v,t));
      const sea=others.filter(t=>v.portReady&&t.portReady&&v.pier.water!==t.pier.water&&
        !this.boats.some(b=>b.from===v.id||b.to===t.id));
      const land=others.filter(t=>this.roads.some(r=>r.built===r.path.length&&
        (r.from===v.id&&r.to===t.id||r.from===t.id&&r.to===v.id)));
      const sendBoat=sea.length&&(!land.length||!v.sentSea);
      const list=sendBoat?sea:land;
      if(!list.length)continue;
      const dest=list[(v.sales||0)%list.length];
      v.stock--;v.nextCargo=this.year+4;v.sentSea=!!sendBoat;
      assign(sendBoat?'渡口装船':'驿道送货',{sea:!!sendBoat,toTown:dest.id,goods:v.special,pickup:true})
    }
    for(const s of this.sects){
      if(s.ruin||s.nextFair>this.year||this.people.some(p=>p.job?.fair===s.id))continue;
      const village=towns.find(v=>v.patron===s.id&&goodsNames.some(k=>this.forSale(v,k)));
      if(!village)continue;
      const members=this.people.filter(p=>p.team===s.id&&!p.job&&p.age>=16&&p.hp>=65&&this.reachable(p,s))
        .sort((a,b)=>b.rank-a.rank);
      if(members.length<3)continue;
      const goods=goodsNames.find(k=>this.forSale(village,k));
      const team=members.slice(0,5);
      if(!team.slice(1).some(p=>this.reachable(p,village)))continue;
      for(const [place,p] of team.entries())this.schedule(p,'赴'+gatheringNames[goods],s,{fair:s.id,place,host:team[0].uid,goods,vendor:village.id,until:this.time+260});
      this.sendBuyer(team[0],village,team);
      s.nextFair=this.year+7
    }
  }
  planLife(){super.planLife();this.routeYear()}
  tripTarget(p){
    const d=p.duty;
    if(!d?.route)return super.tripTarget(p);
    const v=this.village(p.home);
    if(d.pickup||d.returning||d.unload&&d.goods)return v;
    if(d.road){
      const r=this.roads.find(r=>r.from===v.id&&r.to===d.road);
      if(r&&r.built<r.path.length)return {...this.point(r.path[r.built]),name:'驿道工地'};
      return
    }
    return d.sea||!d.toTown?v.pier:this.village(d.toTown)
  }
  receive(v,t,goods,bySea,trader){
    if(trader?.duty){
      const id=this.manifestSeq=(this.manifestSeq||0)+1;
      trader.duty.receipt={id,goods,destination:t.id,at:this.time};
      (t.manifests??={})[goods]=id;
      this.story(trader,'把'+v.name+'的'+goods+'送到'+t.name)
    }
    t.imports[goods]=(t.imports[goods]||0)+1;v.coins+=bySea?5:3;
    v.sales=(v.sales||0)+1;
    if(goods==='海盐')t.food=Math.min(144,t.food+10);
    if(goods==='山茶')t.coins+=2;
    if(goods==='灵芝'&&this.sect(t.patron))this.sect(t.patron).herbs+=3;
    if(goods==='青瓷')t.coins+=4;
    this.count(bySea?'航运抵达':'驿道通商');
    this.villageNews(t,v.name+'送来'+goods);this.effect(t,goods)
  }
  villageStep(p){
    const d=p.duty;
    if(!d?.route)return super.villageStep(p);
    const v=this.village(p.home),t=this.village(d.toTown||d.road);
    if(!d.returning&&t&&!this.openTrade(v,t))d.returning=true;
    const a=this.tripTarget(p);
    if(!a||!this.reachable(p,a)){p.duty={empty:true};return}
    p.action=d.returning?'沿路返乡':d.unload&&d.goods?'运'+d.goods+'入村':d.pickup?'领取'+d.goods:d.trip;
    if(Math.hypot(p.x-a.x,p.y-a.y)>1.35){this.go(p,a,.86,true);return}
    if(d.returning){if(d.goods)v.stock++;p.duty=null;return}
    if(d.pickup){d.pickup=false;return}
    if(d.unload){
      if(d.goods){this.receive(this.village(d.unload),v,d.goods,true,p);p.duty=null;return}
      const i=this.boats.findIndex(b=>b.from===d.unload&&b.to===v.id&&b.moored&&!b.back);
      if(i<0){d.returning=true;return}
      if((d.hits=(d.hits||0)+1)<10)return;
      const boat=this.boats.splice(i,1)[0];
      boat.handler=p.uid;d.goods=boat.goods;p.action='运'+d.goods+'入村';this.effect(p,'卸货');return
    }
    if(d.road){
      const r=this.roads.find(r=>r.from===v.id&&r.to===d.road);
      this.pavedRoads()[r.path[r.built++]]=1;
      if(r.built===r.path.length){
        this.report('驿道落成',p,v.name+'与'+t.name+'驿道贯通');this.effect(p,'通路');d.returning=true
      }else if(--d.budget<=0)d.returning=true;
      return
    }
    if(!d.toTown){
      if((d.hits=(d.hits||0)+1)<18)return;
      v.portReady=true;this.report('建渡口',p,p.name+'建成'+v.pier.name);this.effect(p,'开渡')
    }else if(d.sea){
      if((d.hits=(d.hits||0)+1)<12)return;
      const path=t.portReady&&this.navigate(v.pier.water,t.pier.water);
      if(!path){d.returning=true;return}
      const boat={from:v.id,to:t.id,goods:d.goods,path,i:0,...this.point(path[0]),name:v.name+'商船'};
      this.boats.push(boat);this.report('起航',p,p.name+'装载'+d.goods+'，发往'+t.pier.name);
      const guest=this.people.find(q=>q.team&&q.team===v.patron&&q.rank>=3&&!q.job&&q.hp>60&&!q.goal?.siege);
      if(guest){
        boat.guest=guest.uid;boat.wait=this.time+72;
        this.schedule(guest,'赶赴渡口',v.pier,{ferry:v.id,until:this.time+600})
      }
    }else this.receive(v,t,d.goods,false,p);
    d.goods=null;d.returning=true
  }
  work(p){
    const j=p.job;
    if(j.ferry){
      const b=this.boats.find(a=>a.guest===p.uid);
      if(!b){this.endJob(p);return false}
      if(Math.hypot(p.x-j.x,p.y-j.y)>1.6){p.action='赶赴渡口';this.go(p,j,1.25);return true}
      b.boarded=true;j.aboard=true;p.x=b.x;p.y=b.y;p.action='乘舟游学';return true
    }
    if(!j.fair)return super.work(p);
    const host=this.person(j.host),s=this.sect(j.fair),v=this.village(j.vendor);
    const leave=()=>{this.endJob(p);return false};
    if(!s||s.ruin||p.team!==j.fair||host?.job?.fair!==j.fair||host.uid!==host.job.host||
       host.job.goods!==j.goods||host.job.vendor!==j.vendor||!v||v.patron!==s.id||this.time>=j.until)return leave();
    const order=host.job;
    // A gathering from an earlier save may not yet have assigned a buyer.
    if(!order.buyer&&!order.fairLot&&!this.sendBuyer(host,v,this.people))return leave();
    if(!order.fairLot&&this.person(order.buyer)?.job?.host!==host.uid)return leave();
    if(j.pickFair)return this.buyForFair(p,j,host,s,v);
    const slot=j.place*Math.PI*.4,x=s.x+Math.cos(slot)*5,y=s.y+5+Math.sin(slot)*3;
    const a=this.dry(x,y)&&this.reachable(p,{x,y})?{x,y}:s;
    if(Math.hypot(p.x-a.x,p.y-a.y)>1.8){p.action=j.social;this.go(p,a,1,true);return true}
    if(!order.fairLot){p.action='布置会场';return true}
    p.action=gatheringNames[j.goods];
    if(p!==host)return true;
    const crowd=this.people.filter(q=>q.job?.host===host.uid&&q.job.fair===s.id&&q.action===p.action&&Math.hypot(q.x-s.x,q.y-s.y)<11);
    if(crowd.length<3||(j.wait=(j.wait||0)+1)<24)return true;
    delete order.fairLot;
    for(const q of crowd){
      q.xp+=j.goods==='山茶'?65:24;q.material+=j.goods==='青瓷'?3:1;
      this.story(q,'参加'+s.name+'会市，品鉴'+j.goods)
    }
    if(j.goods==='灵芝')s.pills+=3;
    if(j.goods==='海盐')s.food=Math.min(120,s.food+18);
    this.count(p.action);this.report('山门会市',p,s.name+'用'+v.name+'运来的'+j.goods+'举办'+p.action+'，'+crowd.length+' 名门人到场');this.effect(s,'会市');
    this.endJob(p);return true
  }
  sail(){
    if(!this.boats?.length)return;
    for(let i=this.boats.length-1;i>=0;i--){
      const b=this.boats[i],v=this.village(b.from),t=this.village(b.to);
      const guest=b.guest&&this.person(b.guest);
      if(!this.openTrade(v,t)||b.moored&&this.time-b.moored>192)b.back=true;
      if(b.moored&&!b.back)continue;
      if(guest?.job?.ferry&&!b.boarded&&this.time<b.wait)continue;
      if(guest?.job?.ferry&&!b.boarded){this.endJob(guest);b.guest=0}
      if(this.time%2)continue;
      b.i=Math.max(0,b.i+(b.back?-1:1));
      Object.assign(b,this.point(b.path[b.i]));
      if(b.boarded&&guest?.job?.ferry){guest.x=b.x;guest.y=b.y}
      if(b.back?b.i>0:b.i<b.path.length-1)continue;
      if(b.back){v.stock++;this.count('商船返航')}
      else b.moored=this.time;
      if(guest?.job?.ferry){
        const port=b.back?v.pier:t.pier;
        Object.assign(guest,{x:port.x,y:port.y});
        this.endJob(guest);
        if(!b.back){guest.xp+=55;this.report('渡海游学',guest,guest.name+'乘船抵达'+t.name+'，游学得悟')}
        else this.report('随船折返',guest,guest.name+'遇航路中断，随'+b.goods+'商船返回'+v.name)
      }
      b.guest=0;b.boarded=false;
      if(b.back)this.boats.splice(i,1)
    }
  }
  resetRoutes(){
    routesCache.delete(this);
    for(const v of this.villages)if(v.pier){
      if(!this.dry(v.pier.x,v.pier.y)||this.land[v.pier.water]>=3||!this.reachable(v,v.pier)){delete v.pier;v.portReady=false}
    }else delete v.pier;
    this.roads=this.roads?.filter(r=>r.path.every(i=>this.land[i]>=3));
    if(this.boats)this.boats=this.boats.filter(b=>{
      if(this.village(b.from).pier&&this.village(b.to).pier&&b.path.every(i=>this.land[i]<3))return true;
      const guest=this.person(b.guest);
      if(guest?.job?.ferry)this.endJob(guest);
      this.village(b.from).stock++;return false
    })
  }
}
if(typeof module!=='undefined')module.exports=Routes;

;
'use strict';
// Rank is the sole source of progression. The history stores dates, never a
// parallel level. Rank zero is a mortal, 1..20 use the same ids in all views.
const realms=[
  ['凡人',48,76],['炼气',116,110],['筑基',205,160],['金丹',340,270],['元婴',600,450],
  ['化神',900,750],['炼虚',1020,840],['合体',1170,940],['大乘',1350,1050],['渡劫',1560,1170],
  ['登仙',1800,1300],['地仙',2050,1440],['真仙',2320,1590],['玄仙',2620,1750],['灵仙',2950,1920],
  ['金仙',3300,2100],['太乙金仙',3680,2300],['大罗金仙',4100,2520],['仙王',4560,2760],
  ['仙尊',5100,3020],['仙帝',6000,3600]
];
const ranks=realms.map(a=>a[0]);
const peaks={
  4:{title:'化神雷劫',waves:3,hurt:32,color:'#8ffcff'},
  5:{title:'炼虚风劫',waves:4,hurt:55,color:'#86f6cd'},
  9:{title:'登仙雷劫',waves:6,hurt:100,color:'#f5caff'},
  15:{title:'太乙火劫',waves:7,hurt:80,color:'#ff9c68'},
  19:{title:'九重帝劫',waves:9,hurt:100,color:'#ffdf7d'}
};
const protections={
  press:{cost:36,title:'凝神冲关',bonus:.12},
  safe:{cost:60,title:'守住道基',bonus:0}
};
class Ascension extends (typeof module==='undefined'?Routes:require('./routes.js')){
  realm(p){return ranks[p.rank]}
  need(p){return realms[p.rank][1]}
  lifespan(p){return Math.floor(realms[p.rank][2]*this.law('life'))}
  trialRule(p){return peaks[p.rank]}
  // A continuous yearly breath allows high cultivators who serve a sect
  // to keep progressing. Busy actors still need to leave their work to ascend.
  celestialYear(p){
    if(p.rank<5||p.beast||p.home||p.job?.captive||p.job?.aboard||p.job?.trial)return;
    if(p.xp<this.need(p)){
      // Settled masters draw a stronger annual breath on living veins.
      const vein=this.springs.some(v=>!v.dormant&&Math.hypot(v.x-p.x,v.y-p.y)<9);
      const amount=this.need(p)*.085*p.gift*this.training(p);
      this.cultivate(p,vein?amount*1.5:amount,vein)
    }
    if(p.rank!==20||p.xp<this.need(p))return;
    const group=this.people.filter(q=>q!==p&&!q.home&&!q.beast&&q.rank<20&&q.age>=5&&
      !q.job?.captive&&!q.job?.aboard&&this.person(q.uid)===q&&
      (q.master===p.uid||q.team&&q.team===p.team||q.parent===p.uid||q.second===p.uid)&&
      Math.hypot(q.x-p.x,q.y-p.y)<=28).sort((a,b)=>a.rank-b.rank||a.uid-b.uid).slice(0,5);
    if(!group.length){p.xp=this.need(p);return}
    for(const q of group){
      q.xp+=Math.max(0,Math.min(this.need(q)-q.xp,this.need(q)*.2));
      if(this.edition(p)?.seal&&this.inheritVolume(q,p))this.count('讲道传篆');
      this.gainMind(q,12);this.story(q,'聆听仙帝'+p.name+'讲道')
    }
    p.lastHearers=group.map(q=>({uid:q.uid,soul:q.soul,name:q.name,rank:q.rank}));
    p.xp=0;p.lastSermon=this.year;this.pourQi(p,180);this.effect(p,'帝泽','#ffe483');
    this.report('仙帝讲道',p,p.name+'开坛讲道，'+group.length+' 人受益，灵气回流')
  }
  trialGuards(p){
    return this.people.filter(q=>q.job?.ward===p.uid&&q.hp>0&&Math.hypot(q.x-p.x,q.y-p.y)<7&&
      this.relation(p.team,q.team)!=='交战'&&q.action==='布阵护法')
  }
  trialInfo(p,j=p.job,allies=this.trialGuards(p)){
    const rule=this.trialRule(p),choice=protections[j.protection];
    const aid=allies.length*.05+(j.high?.04:0)+(choice?.bonus||0);
    const pill=this.pillReady(p);
    const shelter=(this.families[p.clan]?.reserve||0)>=4&&allies.some(q=>q.clan===p.clan);
    return {rule,aid,pill,shelter,choice,guards:allies.length,
      chance:Math.min(.99,this.odds(p)+aid+(pill?.12:0))}
  }
  protectTrial(p,j,key){
    const choice=protections[key];
    if(typeof key!=='string'||!Object.prototype.hasOwnProperty.call(protections,key)||!p||p.beast||this.person(p.uid)!==p||
       !j?.trial||p.job!==j||j.protection||!this.trialRule(p)||p.job.team!==p.team||
       j.until<=this.time||!(p.mind?.points>=choice.cost))return false;
    if(choice.bonus&&this.trialInfo(p,j).chance>=.99)return false;
    p.mind.points-=choice.cost;j.protection=key;
    this.story(p,'渡'+this.trialRule(p).title+'，耗'+choice.cost+'元神'+choice.title);
    this.count(choice.title);this.effect(p,choice.title,'#c6c3ff');return true
  }
  // The register stays where the breakthrough happened, even if its owner moves.
  ascentRecord(p){
    for(const m of this.realms?.maps||[this]){
      const a=m.immortals.find(e=>e.uid===p.uid&&e.soul===p.soul);
      if(a)return a
    }
  }
  // Preserve the records of living immortals, even after two hundred ascents.
  recordAscent(p){
    const list=this.immortals;
    list.unshift({name:p.name,year:this.year,team:p.team,uid:p.uid,soul:p.soul});
    for(let i=list.length-1;i>=0&&list.length>200;i--){
      const a=list[i],actor=this.realms?this.realmResident(a)?.p:this.person(a.uid);
      if(!actor||actor.soul!==a.soul||actor.rank<10)list.splice(i,1)
    }
  }
  advanceRealm(p,j){
    if(p.rank>=20)return;
    const old=p.rank,rank=++p.rank,name=ranks[rank];
    (p.breakYears??={})[rank]=this.year;
    // From 炼虚 onwards, keep half the old threshold on success, stopping at 仙帝.
    p.xp=old<6||rank===20?0:Math.floor(realms[old][1]/2);
    this.effect(p,name,rank>=16?'#ffe583':rank>=10?'#d9bcff':'#9eeaff');
    let msg=p.name+(j?'渡过'+peaks[old].title+'，':'')+'突破至'+name;
    if(rank===5){
      this.learnFolio(p);this.writeVolume(p);this.establishLine(p)
    }
    if(rank===6&&this.dao.limit)msg+='，化神腾出一席';
    if(rank===10&&!this.realms){
      this.recordAscent(p);
      const s=this.sect(p.team);if(s)s.glory++;
      this.families[p.clan].glory++;this.count('飞升');
      this.effect(p,'飞升','#fff6bb');
      msg+='，飞升留世，继续修行'
    }
    if(rank===10||rank===16)this.learnFolio(p);
    if(rank===10||rank===15||rank===20)this.writeVolume(p);
    if(rank===10||rank===15||rank===20){
      const a=this.affinityArt(p);
      if(a)this.sealVolume(p,a.rank,this.edition(p),true);
      if(rank===10&&!this.realms)this.unlock(p,false,true);
      if(rank===20)this.crownLine(p)
    }
    if(rank===20)msg=p.name+'渡过九重帝劫，证道仙帝';
    this.report(name,p,msg);
    if(j||rank===15||rank===18||rank===19){
      this.familyEvent(p,msg);
      if(this.events[0]?.msg!==msg)this.history(msg,p)
    }
    if(rank>=10){
      const record=this.ascentRecord(p);
      if(record){record.rank=rank;record.reached=this.year}
    }
  }
  seekRealm(p){
    if(p.rank===20){p.xp=this.need(p);return}
    if(this.trialRule(p)){this.seekSummit(p);return}
    if(this.attempt(p))this.advanceRealm(p);
    else{
      p.xp=Math.floor(this.need(p)*.5);p.hp=Math.max(1,p.hp-24);
      this.report('破境受阻',p,p.name+'冲击'+ranks[p.rank+1]+'受阻，保留半数修为')
    }
  }
}
if(typeof module!=='undefined')module.exports=Ascension;

;
﻿'use strict';
const kinDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Heritage extends (typeof module==='undefined'?Ascension:require('./ascension.js')){
  familyNews(p,kind,msg){
    this.report(kind,p,msg);this.familyEvent(p,msg)
  }
  personalFoe(p,q){
    if(q.job?.foe===p.uid||p.job?.backup&&p.job.foe===q.uid)return true;
    return !p.job?.retreat&&(p.job?.foe===q.uid||p.enemy===q.uid)&&this.willFight(p,q)
  }
  willFight(p,q){
    if(p.nature===2||p.hp>=60&&this.damage(p,q)*p.hp>=this.damage(q,p)*q.hp*.95)return true;
    return !!this.people.find(a=>a.job?.backup===p.uid&&a.hp>0&&kinDistance(a,p)<10)
  }
  seekSummit(p){
    const rule=this.trialRule(p);if(!rule)return;
    if(this.summitFull(p)){this.waitForSummit(p);return}
    if(p.waitingSince){delete p.waitingSince;this.story(p,'化神席空，动身登峰')}
    let best=-Infinity,peak;
    for(let i=-24;i<=24;i++)for(let k=-24;k<=24;k++){
      const a={x:Math.floor(p.x)+i+.5,y:Math.floor(p.y)+k+.5};
      if(!this.dry(a.x,a.y))continue;
      const score=this.elevation(a)*14-kinDistance(p,a);
      if(score>best){best=score;peak=a}
    }
    peak??=this.near(p.x,p.y,80)||{x:p.x,y:p.y};
    const high=this.elevation(peak)===6;
    this.schedule(p,'登峰渡劫',peak,{trial:true,name:high?'雷鸣峰':'渡劫台',high,pulse:0,until:this.time+220});
    this.report('登峰',p,p.name+'动身前往'+p.job.name+'，准备渡'+rule.title);
    const guards=this.people.filter(q=>q!==p&&!q.job&&!q.beast&&!q.home&&q.rank>=2&&q.hp>=60&&q.age>=16&&
      (q.master===p.uid||p.master===q.uid||q.mate===p.uid||p.friend===q.uid||p.clan===q.clan||p.team&&q.team===p.team)&&
      q.enemy!==p.uid&&p.enemy!==q.uid&&this.relation(p.team,q.team)!=='交战'&&kinDistance(q,peak)<45&&this.reachable(q,peak))
      .sort((a,b)=>kinDistance(a,peak)-kinDistance(b,peak));
    for(const [i,q] of guards.slice(0,2).entries()){
      const flank={x:peak.x+(i?4:-4),y:peak.y+2};
      this.schedule(q,'赴峰护法',this.dry(flank.x,flank.y)&&this.reachable(q,flank)?flank:peak,
        {ward:p.uid,name:p.name,until:p.job.until})
    }
  }
  finishTrial(p,j){
    // Two contenders can reach the peak together. Check the last seat before charging pills.
    if(this.summitFull(p)){
      for(const q of this.people)if(q.job?.ward===p.uid)this.endJob(q);
      this.endJob(p);this.waitForSummit(p);return
    }
    const house=this.families[p.clan],allies=this.trialGuards(p);
    const {rule,aid,shelter}=this.trialInfo(p,j,allies);
    for(const q of allies){
      q.xp+=38;this.story(q,'为'+p.name+'护法，感悟天劫');this.count('护法')
    }
    for(const q of this.people)if(q.job?.ward===p.uid)this.endJob(q);
    this.endJob(p);p.xp=0;
    if(this.attempt(p,aid)){this.advanceRealm(p,j);return}
    if(j.protection==='safe'||shelter){
      if(j.protection==='safe')this.report('守基免劫',p,p.name+'渡'+rule.title+'受阻，元神守住道基，保留半数修为');
      else{
        house.reserve-=4;
        this.familyNews(p,'祖祠救劫',p.clan+'氏耗四份族产护住'+p.name+'，保留半数修为')
      }
      p.hp=Math.max(1,p.hp-24);p.xp=Math.floor(this.need(p)/2);this.effect(p,'护命');return
    }
    p.hp-=rule.hurt;
    this.report('劫败',p,p.name+'未渡过'+rule.title+(p.hp<=0?'，身陨道消':'，修为受损'))
  }
  clanYear(){
    for(const [name,f] of Object.entries(this.families)){
      if(f.size<4)continue;
      const group=this.kin(name),champions=group.filter(p=>!p.home&&p.rank>=2&&p.age>=18);
      if(!champions.length)continue;
      if(!f.seat){
        const elder=group.find(q=>q.home&&q.age>=18&&!this.village(q.home).lineage);
        if(!elder)continue;
        const village=this.village(elder.home);
        village.lineage=name;f.seat=village.id;f.reserve=0;
        this.familyNews(elder,'立祠',name+'氏在'+village.name+'立祠，族人可归乡祭祖')
      }
      const v=this.village(f.seat),a={x:v.x-5,y:v.y-4,name:name+'氏祖祠'};
      let chief=this.person(f.head);
      if(!chief){
        chief=champions.sort((a,b)=>b.rank-a.rank||b.age-a.age)[0];f.head=chief.uid;
        this.familyNews(chief,'族长继任',chief.name+'继任族长')
      }
      if(v.shortage&&f.reserve>=2){
        f.reserve-=2;v.food=Math.min(144,v.food+20);
        this.familyNews(chief,'开仓济民',name+'氏开仓接济'+v.name+'，补粮二十')
      }
      if(group.some(p=>p.job?.hallVisit)||f.meeting>this.year)continue;
      const free=p=>!p.job&&p.hp>=65&&!p.goal?.siege&&this.reachable(p,a)&&kinDistance(p,a)<85;
      const contender=champions.find(p=>p!==chief&&free(p)&&p.generation>chief.generation&&
        p.rank+p.wins*.25>=chief.rank&&this.relation(p.team,chief.team)!=='交战');
      if(contender&&free(chief)&&!(f.challenge>this.year)){
        for(const [i,p] of [chief,contender].entries()){
          this.schedule(p,'归祠争嫡',{...a,x:a.x+(i?4:-3),y:a.y+3},
            {hallVisit:true,rival:i?chief.uid:contender.uid,heir:!!i,until:this.time+190})
        }
        f.challenge=this.year+16;f.meeting=this.year+6;continue
      }
      const visitor=champions.filter(q=>free(q)&&q.material>=2).sort((a,b)=>b.material-a.material)[0];
      if(visitor){
        const kiln=!!(f.reserve>=8&&v.timber>=12&&v.imports&&!v.imports.青瓷&&v.patron);
        this.schedule(visitor,'归乡祭祖',a,{hallVisit:true,kiln,until:this.time+180});
        f.meeting=this.year+5
      }
    }
  }
  privateFeuds(){
    let slots=4-this.people.filter(p=>p.job?.revenge).length;
    for(const p of this.people){
      if(slots<=0)break;
      if(p.beast||p.home||p.job||!p.enemy||p.rank<2||p.age<16||p.hp<65||p.nextFeud>this.year)continue;
      const enemy=this.person(p.enemy);
      if(!enemy||enemy.job?.captive||enemy.home||enemy.beast||!enemy.rank||enemy.team===p.team||enemy.job?.aboard||
        this.relation(p.team,enemy.team)!=='中立'||kinDistance(p,enemy)>78||!this.reachable(p,enemy))continue;
      p.nextFeud=this.year+10;
      let helper;
      if(!this.willFight(p,enemy)){
        helper=this.people.find(q=>q!==p&&!q.job&&q.team===p.team&&!q.home&&!q.beast&&q.rank>=2&&q.age>=16&&q.hp>=65&&
          (p.friend===q.uid||p.mate===q.uid||p.master===q.uid||q.master===p.uid||q.clan===p.clan)&&
          kinDistance(q,p)<20&&this.reachable(q,enemy));
        if(!helper){
          this.schedule(p,'避仇闭关',this.sect(p.team)||p,{retreat:true,until:this.time+124});
          this.report('隐忍',p,p.name+'自知不敌'+enemy.name+'，暂避锋芒，闭关三年');continue
        }
        this.schedule(helper,'助拳',enemy,{backup:p.uid,foe:enemy.uid,until:this.time+104});
        this.report('求援',p,p.name+'请'+helper.name+'相助，共寻'+enemy.name)
      }
      this.schedule(p,'追索宿敌',enemy,{revenge:true,foe:enemy.uid,until:this.time+104});
      slots--
    }
  }
  planLife(){
    this.clanYear();this.privateFeuds();super.planLife()
  }
  jobTarget(p){
    if(p.job?.foe)return this.person(p.job.foe);
    return super.jobTarget(p)
  }
  work(p){
    const j=p.job;
    if(!j.trial&&!j.ward&&!j.hallVisit&&!j.foe&&!j.retreat)return super.work(p);
    const a=this.jobTarget(p),ward=j.ward&&this.person(j.ward),partner=j.rival&&this.person(j.rival);
    if(!a||j.team!==p.team||this.time>=j.until||!this.reachable(p,a)||
      j.ward&&(!ward?.job?.trial||this.relation(p.team,ward.team)==='交战')||
      j.rival&&partner?.job?.rival!==p.uid||j.foe&&(a.team===p.team||a.job?.aboard||this.relation(p.team,a.team)==='结盟'||
        j.backup&&this.person(j.backup)?.job?.foe!==j.foe||j.revenge&&p.enemy!==j.foe)){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(j.foe){
      if(!this.willFight(p,a)&&j.revenge){p.action='等待援手';return true}
      this.go(p,a,p.rank>=3?1.3:.96);return true
    }
    if(kinDistance(p,a)>1.7){this.go(p,a,p.rank>=3?1.28:.9,true);return true}
    if(j.retreat){
      p.action='静室闭关';
      if(p.rootAim)this.meditate(p,false);else this.quietMind(p);
      this.cultivate(p,2*p.gift*this.training(p));
      if((j.wait=(j.wait||0)+1)>=48)this.endJob(p);
      return true
    }
    if(j.ward){p.action='布阵护法';return true}
    if(j.trial){
      const rule=this.trialRule(p);
      p.action='渡'+rule.title;j.pulse++;
      if(j.pulse%16===0)this.effect(p,rule.title,rule.color);
      if(j.pulse>=rule.waves*16)this.finishTrial(p,j);
      return true
    }
    const f=this.families[p.clan],v=this.village(f.seat);
    if(j.rival){
      p.action='祠前比试';
      if(!j.heir||kinDistance(partner,partner.job)>2||partner.action!=='祠前比试')return true;
      if((j.round=(j.round||0)+1)<22)return true;
      const winner=this.sparWinner(p,partner,'祠前比试')||(this.damage(p,partner)*(1+this.r()*.5)>this.damage(partner,p)*(1+this.r()*.5)?p:partner);
      const loser=winner===p?partner:p;
      f.head=winner.uid;winner.xp+=52;
      if(loser.nature===2||loser.nature===5)this.grudge(loser,winner,'争嫡失利');
      this.familyNews(winner,'争嫡',winner.name+'祠前胜过'+loser.name+'，执掌'+p.clan+'氏');
      this.story(loser,'祠前争嫡失利');this.endJob(partner)
    }else{
      j.wait=(j.wait||0)+1;p.action=j.kiln&&j.wait>18?'族窑烧瓷':'焚香祭祖';
      if(j.wait<(j.kiln?42:18))return true;
      this.honorAncestor(p);
      if(j.kiln&&v.timber>=4&&f.reserve>=3){
        f.reserve-=3;v.timber-=4;v.imports.青瓷=(v.imports.青瓷||0)+1;
        this.familyNews(p,'族窑开炉',p.name+'耗三份族产、四木烧成青瓷，供山门鉴宝');this.effect(p,'出窑')
      }
      const n=Math.min(3,p.material,40-f.reserve);p.material-=n;f.reserve+=n;
      const child=this.villagers(v).find(q=>q.clan===p.clan&&q.age<16&&!q.instructed);
      if(child){child.instructed=true;child.gift=Math.max(child.gift,Math.min(2.3,child.gift+.15));this.story(child,'祭祖时受'+p.name+'传授家学')}
      this.familyNews(p,'祭祖',p.name+'返祠献灵材'+n+'份'+(child?'，指点'+child.name:''))
    }
    this.endJob(p);return true
  }
}
if(typeof module!=='undefined')module.exports=Heritage;

;
﻿'use strict';
const courtRange=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
class Intrigue extends (typeof module==='undefined'?Heritage:require('./heritage.js')){
  chroniclePlot(kind,p,msg){
    this.report(kind,p,msg);
    const list=this.plotLog??=[];
    list.unshift({year:this.year,kind,msg,id:p.uid,x:p.x,y:p.y});
    if(list.length>48)list.pop()
  }
  // Wild beasts keep their identity. A former companion gets its own body only on success.
  awaken(p,owner){
    const species=owner?owner.pet.name:p.name;
    const root=species==='赤焰虎'?'火':species==='噬灵狼'?'水':'金';
    const name=({火:'赤',水:'霜',金:'玄'})[root]+['照夜','归岚','怀风','听月','拂雪','明川'][p.uid%6];
    if(owner){
      p=this.spawn(owner,owner.team,false,null,name);owner.pet=null;
      p.bonded=owner.uid;p.bondName=owner.name;
      this.story(owner,species+'化作'+name+'，解去灵契');
      p.book=owner.book;p.sideWith=owner.sideWith
      this.inheritVolume(p,owner)
    }else{
      for(const h of this.people)if(h.job?.hunt===p.uid)this.endJob(h);
      p.beast=false;p.name=name;p.goal=null;p.job=null;p.rank=4;
      this.register(p)
    }
    p.origin=species;p.root=root;p.elements=this.nativeRoot(p);p.age=Math.max(18,p.age);p.rank=4;p.xp=0;p.hp=100;p.gift=Math.max(1.32,p.gift);
    p.action='化形初醒';p.awakeUntil=this.time+22;
    this.chroniclePlot('妖兽化形',p,species+'化形为'+name+(owner?'，追随'+owner.name:'，以散修之身入世'));
    this.count(owner?'灵宠化形':'野兽化形');this.effect(p,'化形','#85ffda')
  }
  spiritStep(p){
    if(!p.molt){
      const vein=this.springs.find(a=>courtRange(a,p)<7);
      if(!vein)return false;
      p.action='吞吐灵气';this.cultivate(p,p.gift*(p.uid%3===1?26:8));
      if(p.xp>=this.need(p)){
        p.xp=0;p.rank++;
        if(p.rank===4){p.molt=1;this.count('化形劫')}
      }
      return true
    }
    p.action='渡化形劫';
    if(++p.molt===14)this.effect(p,'天雷');
    if(p.molt>=28){
      delete p.molt;
      if((p.uid+this.year)%5===0){
        p.rank=3;p.hp=30;p.xp=0;p.recover=this.time+96;this.count('化形受挫');this.effect(p,'劫伤')
      }else this.awaken(p)
    }
    return true
  }
  // A faction is re-evaluated from living members, so allegiance cannot cross sects.
  circles(s){
    if(!s||s.ruin)return [];
    // Old saves store a single circle. Keep one authoritative list after the next annual review.
    return (s.circles??(s.circle?[s.circle]:[])).filter(c=>c.leader!==s.chief&&this.person(c.leader)?.team===s.id)
  }
  camp(p){
    const s=this.sect(p.team);
    if(!s||!p.sideWith||s.ruin)return '';
    return p.sideWith===s.chief?'掌门一脉':this.circles(s).find(c=>c.leader===p.sideWith)?.name||''
  }
  backing(p){
    const s=this.sect(p.team),cs=this.circles(s);
    if(!cs.length)return 0;
    const members=this.people.filter(q=>q!==p&&q.team===p.team&&q.sideWith===p.uid&&q.hp>0);
    return Math.min(6,members.length)+(cs.some(c=>c.mandate===p.uid)?3:0)
  }
  councilYear(s,members,chief){
    const loyal=(q,p)=>q.mate===p.uid||q.master===p.uid||p.master===q.uid||q.friend===p.uid||q.bonded===p.uid||q.benefactor===p.uid;
    const cs=s.circles=this.circles(s).filter(c=>members.some(m=>m.uid===c.leader));
    delete s.circle;
    const cap=Math.min(3,Math.floor(members.length/5));
    if(cs.length<cap){
      const leader=members.filter(q=>q!==chief&&q.rank>=2&&q.age>=18&&!loyal(q,chief)&&
        !cs.some(c=>c.leader===q.uid)&&!(q.pledgeUntil>this.year))
        .sort((a,b)=>(b.envy||0)-(a.envy||0)||b.rank-a.rank||b.wins-a.wins)[0];
      if(leader){
        const slot=[0,1,2].find(n=>!cs.some(c=>(c.slot||0)===n));
        const name=leader.name.slice(1)+['会','盟','堂'][slot];
        cs.push({leader:leader.uid,name,slot,since:this.year,next:this.year+2});
        this.chroniclePlot('结派',leader,leader.name+'在'+s.name+'结成'+name);
        if(cs.length===2)this.count('多派并立')
      }
    }
    const heads=[chief,...cs.map(c=>this.person(c.leader))];
    for(const q of members){
      if(heads.includes(q))q.sideWith=q.uid;
      else if(q.pledgeUntil>this.year&&heads.some(h=>h.uid===q.pledge))q.sideWith=q.pledge;
      else{
        const score=h=>(loyal(q,h)?10:0)+(q.enemy===h.uid?-18:0)+(q.sideWith===h.uid?2:0)+
          (q.clan===h.clan?3:0)+this.feeling(q,h.uid)+(h===chief?(q.envy>=2||q.nature===5||q.origin?-4:3):
          (q.root===h.root?3:0)+(q.nature===h.nature?3:0)+(q.enemy&&h.enemy===q.enemy?5:0))-
          (h.disgrace>this.year?4:0);
        q.sideWith=heads.reduce((a,b)=>score(b)>score(a)?b:a).uid
      }
    }
    if(chief.job||members.some(q=>q.job?.meeting||q.job?.branch))return;
    for(const c of [...cs].sort((a,b)=>a.next-b.next)){
      const leader=this.person(c.leader);
      if(c.next>this.year||leader.job||!this.reachable(leader,s))continue;
      const followers=members.filter(q=>q!==leader&&q.sideWith===leader.uid&&!q.job&&q.hp>=45&&this.reachable(q,s)).slice(0,4);
      if(followers.length<2)continue;
      c.next=this.year+9;
      for(const [index,p] of [leader,...followers].entries()){
        const a={x:s.x+(index-2)*3,y:s.y+7,name:s.name};
        this.schedule(p,'赴派系密会',this.dry(a.x,a.y)&&this.reachable(p,a)?a:s,{meeting:leader.uid,until:this.time+148})
      }
      break
    }
  }
  branchSite(a){
    return this.sects.length<18&&this.dry(a.x,a.y)&&this.sects.every(t=>courtRange(t,a)>27)&&
      this.villages.every(v=>courtRange(v,a)>24&&(!v.colony||courtRange(v.colony,a)>20))&&
      this.sites.every(v=>courtRange(v,a)>12)&&this.springs.every(v=>courtRange(v,a)>7)
  }
  startBranch(s,c,crowd){
    if(this.circles(s).length<2||s.splitAfter>this.year||this.people.filter(p=>p.team===s.id).length<12)return false;
    const choices=[];
    for(const v of this.springs){
      if(v.owner&&v.owner!==s.id)continue;
      for(const dx of [-11,11]){
        const a={x:v.x+dx,y:v.y-4,name:'新山址'};
        if(this.branchSite(a)&&crowd.every(q=>this.reachable(q,a)))choices.push(a)
      }
    }
    // The original disciples have first claim. A later schism can revive an empty gate.
    const ruins=this.sects.filter(t=>t.ruin&&!t.folk&&this.year-t.end>=9&&courtRange(t,s)<155&&
      !this.people.some(p=>p.job?.restore===t.id||p.job?.reclaim===t.id)&&
      crowd.every(p=>this.reachable(p,t)));
    for(const t of ruins)choices.push({x:t.x,y:t.y,name:t.name+'旧址',reclaim:t.id});
    // Only a young world needs new frontier sites. Preserve room for independent founders.
    if(!choices.length&&this.sects.length<10&&this.year-c.since>=10&&
       this.choice(c.leader,s.id,64)<.26){
      for(let r=38;r<=88&&!choices.length;r+=12)for(let i=0;i<16;i++){
        const angle=(i+s.id)*Math.PI/8;
        const pos=this.near(s.x+Math.cos(angle)*r,s.y+Math.sin(angle)*r,5);
        if(pos&&this.branchSite(pos)&&crowd.every(p=>this.reachable(p,pos)))choices.push({...pos,name:'边地新山址'})
      }
    }
    const place=choices.sort((a,b)=>courtRange(a,s)-courtRange(b,s))[0];
    if(!place)return false;
    s.splitAfter=this.year+24;
    for(const q of crowd)this.schedule(q,'携旗分家',place,{branch:c.leader,reclaim:place.reclaim,until:this.time+360});
    this.chroniclePlot('携旗分家',this.person(c.leader),c.name+'率'+crowd.length+'人离开'+s.name+'，前往'+place.name+'开山');
    return true
  }
  branchWork(p,j,s){
    const head=this.person(j.branch),ruin=this.sect(j.reclaim);
    if(!s||s.ruin||head?.job?.branch!==j.branch||head.team!==s.id||
      (j.reclaim?!ruin?.ruin:!this.branchSite(j))||
      !this.circles(s).some(c=>c.leader===j.branch)){
      this.endJob(p);return false
    }
    p.action='携旗分家';
    if(courtRange(p,j)>2){this.go(p,j,1.1,true);return true}
    p.action='搭建山门';j.wait=(j.wait||0)+1;
    if(p!==head||j.wait<28)return true;
    const crew=this.people.filter(q=>q.hp>0&&q.team===s.id&&q.job?.branch===p.uid&&courtRange(q,j)<=2);
    if(crew.length<3)return true;
    const child=ruin||this.found(j);
    this.inheritCountry(child,p,s);
    this.openGate(child,p,55,8);
    const library=new Set([...(p.readings||[]),...(ruin?[ruin.book]:[])]);
    if(!ruin)child.side=s.side;
    child.book=s.book;library.delete(child.book);
    child.library=[...library];
    if(ruin){
      this.count('分家复宗');this.count('复宗');this.history(p.name+'率同门重开'+child.name+'，承续两宗所学',child)
    }
    child.pills=Math.floor(s.pills/4);s.pills-=child.pills;
    for(const q of crew){
      this.changeAllegiance(q,child,p);
      this.story(q,'随'+p.name+'分家，立'+child.name)
    }
    s.circles=this.circles(s);
    this.pact(s,child,s.side===child.side?'结盟':'停战',12);
    this.chroniclePlot('分家立宗',p,p.name+'自'+s.name+'分出，率'+crew.length+(ruin?'人重开':'人建')+child.name);
    this.effect(child,'开山');return true
  }
  settleMeeting(leader,s,crowd){
    const chief=this.person(s.chief),c=this.circles(s).find(a=>a.leader===leader.uid);
    if(!chief||!c||c.leader!==leader.uid){this.endJob(leader);return}
    const msg=c.name+'在'+s.name+'集议，';
    for(const p of crowd)this.endJob(p);
    if((c.slot===1||leader.disgrace>this.year||s.pills<crowd.length)&&this.startBranch(s,c,crowd)){
      this.count('派系密会');return
    }
    if(s.pills>=crowd.length&&chief.nature!==2){
      s.pills-=crowd.length;
      for(const p of crowd){p.xp+=55;p.envy=0;this.story(p,'分得凝窍丹一枚，服丹静心')}
      this.chroniclePlot('分丹安抚',leader,msg+chief.name+'让出'+crowd.length+'枚丹药平息争端')
    }else if(!chief.job&&!(s.tenure>this.year)){
      c.mandate=leader.uid;
      this.schedule(leader,'逼宫争掌',s,{contest:chief.uid,claim:true});
      this.schedule(chief,'山门应争',s,{contest:leader.uid});
      this.chroniclePlot('派系逼宫',leader,msg+leader.name+'率众向掌门发难')
    }else{
      c.mandate=leader.uid;leader.envy=Math.min(6,(leader.envy||0)+2);
      this.chroniclePlot('派系蓄势',leader,msg+'推举'+leader.name+'为下任掌门人选')
    }
    this.count('派系密会');this.effect(leader,'议事')
  }
  politics(){
    for(const s of this.sects){
      const chief=this.person(s.chief);
      if(s.ruin||!chief)continue;
      const members=this.people.filter(p=>p.team===s.id&&p.rank&&p.age>=16&&p.hp>0);
      for(const q of members)if(q.proof&&(q.proof.until<=this.year||this.person(q.proof.id)?.team!==s.id))q.proof=null;
      if(members.length>=5&&!(this.kingdoms&&s.folk))this.councilYear(s,members,chief);
      else {s.circles=[];delete s.circle}
      if(s.side!=='正')continue;
      for(const p of members){
        if(p===chief||p.blessed||p.rank<2||p.calmUntil>this.year)continue;
        const rival=members.find(q=>q.age<p.age&&q.rank>p.rank)||
          members.find(q=>q.rank===p.rank&&q.gift>p.gift+.42&&q.uid!==p.mate);
        if(!rival){p.envy=Math.max(0,(p.envy||0)-1);continue}
        p.envy=Math.min(6,(p.envy||0)+(p.nature===5?2:1));p.rivalName=rival.name;p.jealousOf=rival.uid;
        if(p.envy>=4&&!p.job&&p.hp>=55&&!members.some(q=>q.job?.demon)){
          this.schedule(p,'心魔缠身',p,{demon:rival.uid,until:this.time+88});
          const helper=members.find(q=>q!==p&&!q.job&&(q.uid===p.mate||q.uid===p.friend||q.uid===p.master||q.bonded===p.uid)&&
            q.enemy!==p.uid&&this.reachable(q,p)&&courtRange(q,p)<30);
          if(helper)this.schedule(helper,'赶赴护心',p,{comfort:p.uid,until:this.time+88});
          this.chroniclePlot('妒生心魔',p,p.name+'见'+rival.name+'崭露头角，心魔渐起')
        }
      }
    }
    super.politics()
  }
  planLife(){
    super.planLife();
    let free=5-this.people.filter(p=>p.job?.plot||p.job?.leverage).length;
    for(const p of this.people){
      if(p.beast||p.home||p.job||p.age<16||p.hp<55)continue;
      if(p.pet?.level===3&&this.people.length<this.growthLimit&&this.dry(p.x,p.y)&&!(p.pet.rest>this.year)){
        p.pet.years=(p.pet.years||0)+1;
        if(p.pet.years>=3){
          this.schedule(p,'助灵宠化形',p,{shift:true,until:this.time+84});continue
        }
      }
      if(!p.team||!p.rank||free<=0||p.intrigueAfter>this.year)continue;
      const s=this.sect(p.team);
      if(p.proof){
        const accused=this.person(p.proof.id);
        if(!accused||accused.team!==p.team||p.proof.until<=this.year){p.proof=null;continue}
        const demand=accused.item&&(accused.item.level>(p.item?.level||0))&&p.uid!==s.chief;
        const leverage=this.circles(s).length>0&&p.sideWith!==accused.sideWith&&accused.uid!==s.chief&&
          !this.circles(s).some(c=>c.leader===accused.uid);
        this.schedule(p,demand?'持证索宝':leverage?'持证拉拢':'呈证告发',demand?accused:s,
          {leverage:accused.uid,demand:!!demand,coerce:leverage,until:this.time+136});
        free--;continue
      }
      const target=[p.enemy,p.jealousOf].map(id=>this.person(id)).find(q=>q&&q!==p&&q.team===p.team&&q.uid!==p.mate&&
        (q.uid===p.enemy||p.envy>=2));
      if(!target||!s||s.ruin||!this.reachable(p,s)||p.uid===s.chief)continue;
      const friend=this.person(target.friend),options=[];
      if(target.item&&target.item.level>(p.item?.level||0)&&this.reachable(p,target))
        options.push(['窃取法宝',target,target.uid]);
      if(friend&&friend.team===s.id&&friend!==p&&this.reachable(p,friend))
        options.push(['离间挚友',friend,friend.uid]);
      if(target.uid===s.chief||target.sideWith!==p.sideWith||p.enemy===target.uid)
        options.push(['暗破山防',{x:s.x-9,y:s.y+3,name:s.name+'阵眼'}]);
      if(s.pills||!options.length)options.push(['盗丹嫁祸',{x:s.x+6,y:s.y-2,name:s.name+'丹房'}]);
      const [scheme,spot,seek]=options[(p.uid+this.year)%options.length];
      this.schedule(p,scheme==='盗丹嫁祸'?'潜入丹房':scheme,this.dry(spot.x,spot.y)&&this.reachable(p,spot)?spot:s,
        {plot:target.uid,scheme,seek,until:this.time+115});
      p.intrigueAfter=this.year+12;free--
    }
  }
  exposed(p,q,s,j){
    const scheme=j.scheme||'盗丹嫁祸';
    // Only a witness physically present at the attempt can acquire evidence.
    const stealth=(p.uid*31+q.uid*17+this.year*13+this.time)%10;
    const guard=this.officer(s,'warden');
    const witness=this.people.filter(h=>h.team===p.team&&h!==p&&h.uid!==j.seek&&h.age>=16&&!h.proof&&h.hp>0&&
      courtRange(h,p)<(h.origin?23:h===guard?16:h.uid===s.chief?13:j.seek?6:9)&&
      (h.sideWith!==p.sideWith||h===guard&&j.pardon)&&
      stealth<Math.min(9,5+h.rank-p.rank+(h.origin?3:h===guard||h.uid===s.chief?2:0)))
      .sort((a,b)=>Number(!!b.origin)-Number(!!a.origin)||b.rank-a.rank)[0];
    if(!witness)return false;
    witness.proof={scheme,id:p.uid,name:p.name,until:this.year+14};witness.intrigueAfter=this.year+1;
    this.chroniclePlot('掌握把柄',witness,witness.name+'撞见'+p.name+scheme+'，留下证据');
    this.story(p,scheme+'时被'+witness.name+'撞见');this.effect(witness,'识破');
    if(j.pardon)this.count('劫囚败露');
    return true
  }
  work(p){
    const j=p.job;
    if(!j.branch&&!j.demon&&!j.comfort&&!j.shift&&!j.meeting&&!j.plot&&!j.leverage)return super.work(p);
    const s=this.sect(p.team),leader=j.meeting&&this.person(j.meeting);
    if(j.demand||j.seek){
      const mark=this.person(j.seek||j.leverage);
      if(!mark||mark.team!==p.team||mark.job?.aboard||mark.hp<=0||
        j.scheme==='离间挚友'&&mark.friend!==j.plot){this.endJob(p);return false}
      j.x=mark.x;j.y=mark.y;
      if(courtRange(p,j)>4)j.wait=0
    }
    if((j.meeting||j.branch||j.plot||j.leverage)&&(!s||s.ruin)){this.endJob(p);return false}
    if(j.team!==p.team||j.until<=this.time||!this.reachable(p,j)||
      j.meeting&&(leader?.job?.meeting!==j.meeting||!this.circles(s).some(c=>c.leader===j.meeting))||
      j.comfort&&!this.person(j.comfort)?.job?.demon||j.shift&&!p.pet){
      this.endJob(p);return false
    }
    if(j.branch)return this.branchWork(p,j,s);
    p.action=j.social;
    if(courtRange(p,j)>1.7){this.go(p,j,p.rank>=3?1.24:.92,true);return true}
    j.wait=(j.wait||0)+1;
    if(j.shift){
      if(j.wait===15)this.effect(p,'天雷');
      if(j.wait<30)return true;
      if(this.people.length<this.growthLimit&&this.dry(p.x,p.y))this.awaken(p,p);
      this.endJob(p);return true
    }
    if(j.comfort){p.action='为友护心';return true}
    if(j.demon){
      if(j.wait<36)return true;
      const help=this.people.find(q=>q.job?.comfort===p.uid&&q.hp>0&&courtRange(p,q)<4);
      const rival=this.person(j.demon);
      this.endJob(p);p.calmUntil=this.year+10;
      if(help||p.nature===3||!rival||this.wardMind(p,'心魔')){
        p.envy=0;p.jealousOf=0;p.xp+=42;
        if(help){this.owed(p,help,'护持心境');this.story(help,'助'+p.name+'平息心魔');this.endJob(help)}
        this.chroniclePlot('化解心魔',p,(help?help.name+'护持，':'')+p.name+'斩断妒念，心境精进')
      }else{
        p.envy=2;this.grudge(p,rival,'妒火攻心');p.hp=Math.max(1,p.hp-18);
        const refuge=this.sects.find(a=>!a.ruin&&a.side==='魔'&&this.reachable(p,a));
        if(refuge&&(p.nature===2||p.nature===5||p.uid%4===0)){
          this.schedule(p,'妒极投魔',refuge,{exile:refuge.id,until:this.time+380});
          this.chroniclePlot('心魔出走',p,p.name+'决意投奔'+refuge.name)
        }else this.chroniclePlot('心魔结怨',p,p.name+'因妒恨与'+rival.name+'反目')
      }
      return true
    }
    if(j.meeting){
      p.action='派系密会';
      if(p!==leader||j.wait<24)return true;
      const crowd=this.people.filter(q=>q.job?.meeting===p.uid&&q.hp>0&&q.action==='派系密会'&&courtRange(q,s)<13);
      if(crowd.length>=3)this.settleMeeting(p,s,crowd);
      return true
    }
    p.action=j.plot?(j.scheme&&j.scheme!=='盗丹嫁祸'?j.scheme:'暗取丹药'):j.social;
    if(j.wait<(j.seek||j.demand?8:20))return true;
    const q=this.person(j.plot||j.leverage);
    this.endJob(p);
    if(!q||q.team!==p.team||!s||s.ruin)return true;
    if(j.plot){
      const scheme=j.scheme||'盗丹嫁祸';
      if(j.appointment&&q.job?.until!==j.appointment){
        this.chroniclePlot('密谋落空',p,p.name+'错过下手机会，'+scheme+'未遂');return true
      }
      if(this.exposed(p,q,s,j))return true;
      if(j.appointment){
        this.intercept(p,q,j)
      }else if(scheme==='窃取法宝'){
        if(this.transfer(p,q.item,'暗取')){
          q.item=null;this.grudge(q,p,'法宝被窃');this.effect(p,'得宝');
          this.chroniclePlot(scheme,p,p.name+'趁'+q.name+'不备，窃走随身法宝')
        }else this.chroniclePlot('密谋落空',p,p.name+'未找到可用的法宝')
      }else if(scheme==='离间挚友'){
        const friend=this.person(j.seek);
        if(!friend||q.friend!==friend.uid)return true;
        friend.friend=q.friend=0;this.grudge(friend,q,'误信谗言');this.story(q,'因谣言与'+friend.name+'绝交');
        friend.envy=Math.min(6,(friend.envy||0)+2);this.effect(friend,'决裂');
        this.chroniclePlot(scheme,p,p.name+'挑拨'+friend.name+'与'+q.name+'反目')
      }else if(scheme==='暗破山防'){
        s.fort=Math.max(1,s.fort-18);q.disgrace=this.year+6;this.story(q,'被指看守阵眼不力');
        this.effect(p,'破阵');this.chroniclePlot(scheme,p,p.name+'损毁'+s.name+'阵眼，令'+q.name+'背责')
      }else if(s.pills){
        s.pills--;p.xp+=52;q.disgrace=this.year+8;
        this.chroniclePlot('盗丹嫁祸',p,p.name+'暗取一丹，嫁祸'+q.name);this.story(q,'蒙受盗丹之嫌，八年内争掌失势')
      }else this.chroniclePlot('密谋落空',p,p.name+'夜探丹房，丹炉已空')
    }else if(p.proof?.id===q.uid&&p.proof.until>this.year){
      const secret=p.proof.scheme||'盗丹嫁祸';
      p.proof=null;
      if(j.demand&&this.transfer(p,q.item,'交宝')){
        q.item=null;this.grudge(q,p,'被迫交宝');this.effect(p,'得宝');
        this.chroniclePlot('持证索宝',p,p.name+'以'+secret+'的证据迫使'+q.name+'交出法宝')
      }else if(j.coerce&&this.circles(s).length){
        q.pledge=p.sideWith||s.chief;q.pledgeUntil=this.year+8;q.sideWith=q.pledge;
        this.chroniclePlot('把柄拉拢',p,p.name+'以'+secret+'把柄迫使'+q.name+'转而支持己方八年')
      }else{
        q.disgrace=this.year+8;this.grudge(q,p,'被告发'+secret);
        this.chroniclePlot('告发',p,p.name+'将证据呈交山门，'+q.name+'声望受损八年')
      }
      this.story(q,p.name+'动用了'+secret+'把柄')
    }
    return true
  }
}
if(typeof module!=='undefined')module.exports=Intrigue;

;
﻿'use strict';
// Office holders and foreign contacts are actors, not modifiers attached to a sect.
const officeNames={warden:'护山长老',envoy:'外务长老',deputy:'副掌门',teacher:'传功长老'};
const officeKeys=Object.keys(officeNames);
const hallRange=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
class Ministry extends (typeof module==='undefined'?Intrigue:require('./intrigue.js')){
  // A decision at one post must not advance the stream used by terrain, births or combat.
  choice(a,b,salt=0){
    let n=Math.imul(this.seed^this.year,0x9e3779b1)^Math.imul(a,73856093)^Math.imul(b,19349663)^salt;
    n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);
    return ((n^(n>>>16))>>>0)/4294967296
  }
  courtNews(kind,p,msg){
    this.report(kind,p,msg);
    const log=this.courtLog??=[];
    log.unshift({kind,year:this.year,msg,x:p.x,y:p.y,id:p.uid,team:p.team||p.job?.from,other:p.job?.by||p.job?.foreign||p.mole?.patron});
    if(log.length>64)log.length=64
  }
  // Place staffed sites on connected ground, away from the central teaching and council platforms.
  openGround(s,offsets,avoid=[],wide=false){
    let best=s,high=-Infinity;
    for(const [i,[dx,dy]] of offsets.entries()){
      const q=this.near(s.x+dx,s.y+dy,3);
      if(!q||!this.reachable(s,q))continue;
      let score=-i;
      for(const a of [...this.villages,...this.sects,...this.springs,...avoid])
        score-=Math.max(0,(wide?12:10)-hallRange(a,q))*6;
      if(wide)for(const d of [-10,-5,5,10]){
        const post={x:q.x+d,y:q.y};
        if(!this.dry(post.x,post.y)||!this.reachable(s,post))score-=13
      }
      if(score>high){best=q;high=score}
    }
    return best
  }
  officer(s,key){
    const id=s?.offices?.[key]?.uid;
    if(!id||s.ruin||id===s.chief||id===s.alchemist)return;
    const p=this.person(id);
    if(p?.team===s.id&&p.age>=18&&p.rank>=2&&!(p.disgrace>this.year))return p
  }
  post(p){
    const base=super.post(p),s=this.sect(p.team);
    if(base||!s?.offices)return base;
    const key=officeKeys.find(k=>s.offices[k]?.uid===p.uid&&this.officer(s,k)===p);
    return officeNames[key]||''
  }
  credit(p,amount=1){p.service=Math.min(15,(p.service||0)+amount)}
  officeScore(p,key,s){
    const kin=p.sideWith===s.chief&&s.chief?3:0;
    const special=key==='warden'?Math.min(12,p.wins*2)+(p.pet?4:0)+(p.nature===2?5:0):
      key==='envoy'?(p.rank>=3?9:0)+(p.nature===4?6:0)+(p.friend?3:0):
      key==='teacher'?(p.book!=null?8:0)+p.gift*4+Math.min(6,this.people.filter(q=>q.master===p.uid&&q.team===s.id).length):
      this.backing(p)*2+Math.min(8,p.wins)+kin;
    return p.rank*7+special+(p.service||0)+kin-(p.disgrace>this.year?20:0)
  }
  elect(s,members){
    const deputy=this.officer(s,'deputy');
    if(!(this.kingdoms&&s.folk)&&deputy&&!members.some(p=>p.uid===s.chief&&p.hp>0)){
      s.chief=deputy.uid;s.tenure=this.year+5;delete s.offices.deputy;
      this.courtNews('副掌继位',deputy,deputy.name+'接过掌门印，继掌'+s.name);this.effect(deputy,'继位')
    }
    super.elect(s,members);
    const eligible=members.filter(q=>q.rank>=2&&q.age>=18&&q.hp>0&&q.uid!==s.chief&&q.uid!==s.alchemist&&!(q.disgrace>this.year));
    const offices=s.offices??={},taken=new Set();
    for(const key of officeKeys){
      const holder=this.officer(s,key);
      if(!holder||taken.has(holder.uid))delete offices[key];
      else taken.add(holder.uid)
    }
    // Small schools still need ordinary collectors. Vacancies are filled before a review.
    const limit=Math.min(officeKeys.length,Math.max(0,eligible.length-1));
    let reviewing=members.some(p=>p.job?.office);
    for(const key of officeKeys){
      const current=offices[key],incumbent=current&&this.person(current.uid);
      if(current&&(current.review>this.year||reviewing||incumbent.job||incumbent.hp<55))continue;
      if(!current&&taken.size>=limit)continue;
      const candidates=eligible.filter(q=>!taken.has(q.uid)&&!q.job?.office&&
        (key!=='teacher'||q.book!=null)&&(!current||!q.job&&q.hp>=55&&this.reachable(q,s)));
      let best,score=-Infinity;
      for(const q of candidates){
        const n=this.officeScore(q,key,s);
        if(n>score){best=q;score=n}
      }
      if(!best)continue;
      if(!current){
        offices[key]={uid:best.uid,since:this.year,review:this.year+6};
        taken.add(best.uid);this.story(best,'受任'+s.name+officeNames[key]);this.count('长老受任');
        continue
      }
      if(!this.reachable(incumbent,s))continue;
      current.review=this.year+5;
      if(score+3<this.officeScore(incumbent,key,s)||best.sideWith===incumbent.sideWith&&score<=this.officeScore(incumbent,key,s))continue;
      for(const [a,b,defend] of [[incumbent,best,true],[best,incumbent,false]]){
        const spot=this.near(s.x+(defend?-4:4),s.y-6,3);
        this.schedule(a,defend?'守印答辩':'竞逐长老',spot&&this.reachable(a,spot)?{...spot,name:s.name+'议事台'}:s,
          {office:key,opponent:b.uid,defend,until:this.time+156})
      }
      reviewing=true;this.courtNews('争印',best,best.name+'向'+incumbent.name+'挑战，争任'+s.name+officeNames[key])
    }
  }
  contestOffice(p,j,s){
    const other=this.person(j.opponent),title=officeNames[j.office];
    if(!s||s.ruin||p.team!==j.team||other?.team!==s.id||other.job?.opponent!==p.uid||
      this.officer(s,j.office)!==(j.defend?p:other)||this.time>=j.until||!this.reachable(p,j)||
      this.post(j.defend?other:p)||(j.defend?other:p).disgrace>this.year){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(hallRange(p,j)>1.7){this.go(p,j,1.15,true);return true}
    p.action='堂前争印';p.left=!j.defend;
    if(j.defend||other.action!=='堂前争印'||hallRange(other,other.job)>2)return true;
    if((j.wait=(j.wait||0)+1)<24)return true;
    const score=q=>this.officeScore(q,j.office,s)+this.backing(q)+this.choice(q.uid,s.id,117)*9;
    const win=score(p)>score(other)+2?p:other,lose=win===p?other:p;
    s.offices[j.office]={uid:win.uid,since:win===other?s.offices[j.office].since:this.year,review:this.year+8};
    this.endJob(p);this.endJob(other);this.credit(win,2);
    lose.envy=Math.min(6,(lose.envy||0)+2);lose.jealousOf=win.uid;lose.rivalName=win.name;
    this.story(lose,'争任'+title+'不敌'+win.name);
    if(lose.nature===5||lose.enemy===win.uid)this.grudge(lose,win,'失印生怨');
    this.courtNews(win===other?'守印':'易印',win,win.name+'胜过'+lose.name+'，'+(win===other?'留任':'接任')+s.name+title);
    this.effect(win,'掌印');return true
  }
  // Point on dry land shared by two travellers. No teleport or unreachable assignment.
  rendezvous(a,b,name){
    const mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    const spots=[this.near(mid.x,mid.y,26),...this.springs,...this.villages,a,b];
    const pos=spots.filter(v=>v&&this.dry(v.x,v.y)&&this.reachable(a,v)&&this.reachable(b,v))
      .sort((p,q)=>hallRange(p,mid)-hallRange(q,mid))[0];
    return pos&&{x:pos.x,y:pos.y,name}
  }
  spyYear(){
    const live=this.people;
    for(const p of live)if(p.mole){
      const m=p.mole;
      if(this.kingdoms&&this.protectedAgent(p,m.patron)||p.team!==m.home||m.until<=this.year||this.sect(m.patron)?.ruin||this.relation(m.home,m.patron)==='结盟'||
        this.sect(p.team)?.chief===p.uid){delete p.mole;continue}
      if(p.job||p.hp<50||m.after>this.year||this.relation(m.home,m.patron)!=='交战')continue;
      const s=this.sect(m.home);
      if(!this.reachable(p,s))continue;
      this.sendToGate(p,s,m)
    }
    this.findContacts(live)
  }
  sendToGate(p,s,m){
      const gate=this.near(s.x-6,s.y+4,3);
      this.schedule(p,'潜往阵眼',gate&&this.reachable(p,gate)?{...gate,name:s.name+'西阵眼'}:s,
        {spy:'gate',patron:m.patron,until:this.time+152});m.after=this.year+5
  }
  findContacts(live){
    let slots=4-live.filter(p=>p.mole||p.job?.spy==='meet').length;
    for(const s of this.sects){
      if(slots<=0)break;
      if(s.ruin||s.contactsAfter>this.year||live.some(p=>p.team===s.id&&(p.mole||p.job?.spy==='meet')))continue;
      const enemies=this.sects.filter(t=>!t.ruin&&this.relation(s.id,t.id)==='交战');
      if(!enemies.length)continue;
      const agent=live.filter(p=>p.team===s.id&&p.uid!==s.chief&&!p.job&&!p.blessed&&p.rank>=2&&p.age>=18&&p.hp>=55&&
        (p.enemy===s.chief||p.disgrace>this.year||p.envy>=3||p.enemy&&p.sideWith!==s.chief))
        .sort((a,b)=>(b.envy||0)-(a.envy||0)||b.rank-a.rank)[0];
      if(!agent)continue;
      const handler=live.filter(p=>enemies.some(t=>t.id===p.team)&&p.rank>=2&&p.age>=18&&p.hp>=55&&!p.job&&
        p.uid!==this.sect(p.team).chief&&p.enemy!==agent.uid&&!p.mole&&hallRange(p,agent)<145)
        .sort((a,b)=>hallRange(a,agent)-hallRange(b,agent)||b.rank-a.rank)[0];
      if(!handler)continue;
      const point=this.rendezvous(agent,handler,'接头处');if(!point)continue;
      this.schedule(agent,'暗通外宗',point,{spy:'meet',link:handler.uid,until:this.time+144});
      this.schedule(handler,'接引内应',point,{spy:'contact',link:agent.uid,until:this.time+144});
      s.contactsAfter=this.year+10;slots--;
      this.courtNews('密约',agent,agent.name+'不满'+s.name+'，约'+this.sect(handler.team).name+'的'+handler.name+'私下相见')
    }
  }
  spyWork(p,j,s){
    const q=this.person(j.link),patron=this.sect(j.patron);
    const expire=()=>{this.endJob(p);return false};
    if(!s||s.ruin||p.team!==j.team||this.time>=j.until||!this.reachable(p,j))return expire();
    if(this.kingdoms&&this.protectedAgent(p,j.patron||q?.team)){delete p.mole;return expire()}
    if(j.spy==='gate'){
      if(!p.mole||!patron||this.relation(s.id,j.patron)!=='交战')return expire()
    }else if(!q||q.job?.link!==p.uid||!q.team||q.team===s.id||this.relation(s.id,q.team)==='结盟')return expire();
    p.action=j.social;
    if(hallRange(p,j)>1.7){this.go(p,j,p.rank>=3?1.36:.94,true);return true}
    if(j.spy!=='gate'){
      p.action='竹林接头';
      if(j.spy==='contact'||hallRange(q,j)>2||q.action!=='竹林接头')return true;
      if((j.wait=(j.wait||0)+1)<16)return true;
      p.mole={home:s.id,patron:q.team,until:this.year+16,after:this.year+1,handler:q.uid};
      this.story(q,'策反'+p.name+'，约定见青烟为号');
      this.courtNews('潜伏内应',p,p.name+'接受'+q.name+'的暗令，潜伏于'+s.name);
      this.effect(p,'密令');this.endJob(q);this.endJob(p);
      if(this.relation(s.id,p.mole.patron)==='交战'&&this.reachable(p,s)&&hallRange(p,s)>8)this.sendToGate(p,s,p.mole);
      return true
    }
    p.action='内应拆阵';
    if((j.wait=(j.wait||0)+1)<24)return true;
    const guard=this.officer(s,'warden'),chief=this.person(s.chief);
    const witness=[guard,chief].find(h=>h&&h!==p&&hallRange(h,p)<(h===guard?18:11)&&h.enemy!==s.chief);
    if(witness&&this.choice(p.uid,witness.uid,405)<.68+.1*(witness.rank-p.rank)){
      p.disgrace=this.year+8;delete p.mole;
      witness.proof={scheme:'暗通外宗',id:p.uid,name:p.name,until:this.year+14};witness.intrigueAfter=this.year+1;
      this.credit(witness,2);this.grudge(p,witness,'密谋被破');
      this.courtNews('识破内应',witness,witness.name+'在阵眼截住'+p.name+'，掌握其通敌证据');this.effect(witness,'识破')
    }else{
      this.offense(s,patron,4,'勾结内应破阵');
      s.fort=Math.max(1,s.fort-22);s.breachUntil=this.time+60;
      const raiders=this.people.filter(h=>h.team===patron.id&&!h.job&&h.rank>=2&&h.hp>=50&&this.reachable(h,s))
        .sort((a,b)=>hallRange(a,s)-hallRange(b,s)).slice(0,3);
      for(const h of raiders){h.goal={x:s.x,y:s.y,shared:true,siege:true};h.raid=true}
      this.courtNews('里应外合',p,p.name+'拆开'+s.name+'护阵，燃青烟为'+patron.name+'引路');this.effect(p,'破阵')
    }
    this.endJob(p);return true
  }
  planLife(){
    this.spyYear();
    for(const s of this.sects){
      const guard=this.officer(s,'warden');
      if(!guard||guard.job||guard.hp<48||s.guardAfter>this.year||!this.reachable(guard,s))continue;
      if(!this.people.some(p=>p.team&&p.team!==s.id&&p.rank>=1&&hallRange(p,s)<48&&this.relation(p.team,s.id)==='交战')&&
        !this.people.some(p=>p.team===s.id&&p.job?.spy==='gate'))continue;
      this.schedule(guard,'镇守山门',s,{watch:true,until:this.time+84});
      s.guardAfter=this.year+5
    }
    super.planLife()
  }
  work(p){
    const j=p.job;
    if(j.office)return this.contestOffice(p,j,this.sect(j.team));
    if(j.spy)return this.spyWork(p,j,this.sect(j.team));
    if(!j.watch)return super.work(p);
    const s=this.sect(j.team);
    if(this.officer(s,'warden')!==p||this.time>=j.until||!this.reachable(p,s)){this.endJob(p);return false}
    p.action='镇守山门';
    if(hallRange(p,s)>3){this.go(p,s,1.2,true);return true}
    if((j.wait=(j.wait||0)+1)>=28){
      if(s.timber>=2&&s.fort<100){
        s.timber-=2;s.fort=Math.min(100,s.fort+10);
        this.credit(p);this.effect(p,'补阵');this.count('修补山防')
      }
      if(s.breachUntil>this.time)s.breachUntil=this.time;
      this.endJob(p)
    }
    return true
  }
}
if(typeof module!=='undefined')module.exports=Ministry;

;
﻿'use strict';
// A war is recorded on the two existing ties. Only signed terms survive the front.
const treatyRange=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const supplies={coins:'串市钱',pills:'枚凝窍丹',herbs:'株灵草',iron:'份玄铁',timber:'份木材',food:'份粮食'};
class Accord extends (typeof module==='undefined'?Ministry:require('./ministry.js')){
  treaty(a,b){
    return this.accords?.find(c=>c.until>this.year&&(c.from===a&&c.to===b||c.from===b&&c.to===a))
  }
  pact(a,b,type,years=16,announce=true){
    if(!a||!b||a===b||a.ruin||b.ruin||this.treaty(a.id,b.id))return;
    const beforeA=a.ties[b.id],beforeB=b.ties[a.id];
    super.pact(a,b,type,years,announce);
    if(type!=='交战'||this.relation(a.id,b.id)!=='交战')return;
    for(const [s,t,old] of [[a,b,beforeA],[b,a,beforeB]]){
      const tie=s.ties[t.id];
      if(old?.type==='交战'&&old.until>this.year){
        Object.assign(tie,{since:old.since??this.year,loss:old.loss||0,next:old.next||0});
        if(old.plea?.until>this.time)tie.plea=old.plea
      }else Object.assign(tie,{since:this.year,loss:0,next:0})
    }
  }
  decreePact(a,b,type,years,vanguard){
    if(!a||!b||a.ruin||b.ruin||type==='交战'&&(!this.clashKind(a,b)||this.kingdoms&&this.warBlock(a,b)||a.safeUntil>this.year||b.safeUntil>this.year))return;
    const c=this.treaty(a.id,b.id);
    if(c)this.endTerms(c,'天道改约');
    this.pact(a,b,type,years,true,{decree:true,vanguard})
  }
  endTerms(c,reason){
    const from=this.sect(c.from),to=this.sect(c.to);
    this.accords=this.accords.filter(a=>a!==c);
    for(const p of this.people)if(p.job?.levy===c.id)this.recallCourier(p);
    if(from.ties[to.id]?.type==='停战'&&from.ties[to.id].until===c.until){
      delete from.ties[to.id];delete to.ties[from.id]
    }
    if(reason){
      this.count(reason);
      this.log(from.name+'与'+to.name+' · '+reason,from)
    }
  }
  offer(s,t){
    if(this.treaty(s.id,t.id)||this.relation(s.id,t.id)!=='交战')return;
    const a=s.ties[t.id],b=t.ties[s.id];
    const years=this.year-(a.since??this.year),sum=(a.loss||0)+(b.loss||0);
    if(a.next>this.year||b.next>this.year||years<1)return;
    const debt=(a.loss||0)-(b.loss||0)+(t.fort-s.fort)/16;
    const loser=debt>=0?s:t,winner=debt>=0?t:s;
    if(this.people.some(p=>p.job?.talk&&(p.team===s.id||p.team===t.id)))return;
    const pair=this.peacePair(loser,winner),appeal=this.appeal(s,t);
    if(!pair&&!appeal&&(sum<2&&s.fort>55&&t.fort>55||Math.abs(debt)<2&&years<5))return;
    const [one,other]=pair?.delegates||[this.messenger(loser,winner),this.messenger(winner,loser)];
    if(!one||!other)return;
    const point=this.rendezvous(one,other,'会盟台');
    if(!point)return;
    a.next=b.next=this.year+5;
    for(const [p,q,ask] of [[one,other,true],[other,one,false]]){
      this.schedule(p,ask?'持节求和':'赴约议和',point,{talk:q.uid,ask,foreign:q.team,reunion:pair?.debtor||0,until:this.time+192})
    }
    if(pair)this.report('旧恩说和',one,one.name+'与'+other.name+'念及旧恩，相约出面罢兵');
    else if(appeal)this.report('旧恩说和',one,one.name+'应伤俘与医者之请，赴会盟台议和');
    this.courtNews('遣使求和',one,loser.name+'派'+one.name+'举白幡赴约，请'+winner.name+'罢兵换俘')
  }
  messenger(s,t){
    const qualified=q=>q.team===s.id&&q.age>=18&&q.rank>=1&&q.hp>=45&&!q.job&&!q.mole&&this.reachable(q,t);
    const envoy=this.officer(s,'envoy');
    if(envoy&&qualified(envoy))return envoy;
    return this.people.filter(qualified).sort((a,b)=>Number(b.rank>=3)-Number(a.rank>=3)||b.rank-a.rank||
      treatyRange(a,t)-treatyRange(b,t))[0]
  }
  signTerms(loser,winner,tribute,signer,capitulation=false){
    if(!loser||!winner||loser.ruin||winner.ruin||this.relation(loser.id,winner.id)!=='交战')return;
    const accords=this.accords??=[];
    // There is at most one overlord, and no chains or reciprocal tributaries.
    if(accords.some(c=>c.tribute&&c.until>this.year&&(c.from===loser.id||c.to===loser.id||c.from===winner.id)))tribute=false;
    const years=tribute?22+Math.ceil(treatyRange(loser,winner)/8):10;
    super.pact(loser,winner,'停战',years,false);
    const c={id:(this.treatySeq=(this.treatySeq||0)+1),from:loser.id,to:winner.id,
      since:this.year,until:this.year+years,tribute,next:this.year+1,due:0,paid:0,arrears:0};
    accords.push(c);
    const a=this.treatyPrisoners(loser,winner),b=this.treatyPrisoners(winner,loser);
    let traded=0;
    while(a.length&&b.length){
      this.release(a.pop(),'换俘');this.release(b.pop(),'换俘');traded++
    }
    for(const q of [...a,...b]){
      if(!tribute||(q.job.warFrom||q.job.from)===winner.id)this.release(q,'和议放归')
    }
    if(capitulation)loser.fort=Math.max(22,loser.fort);
    for(const p of this.people)if((p.team===loser.id||p.team===winner.id)&&p.goal?.siege){
      const target=p.team===loser.id?winner:loser;
      if(treatyRange(p.goal,target)<2){p.goal=null;p.raid=false}
    }
    const msg=loser.name+'与'+winner.name+'停战'+years+'年'+(traded?'，交换'+traded+'对俘虏':'')+
      (tribute?'，'+loser.name+'按约进贡':'，各自休养');
    const who=signer||this.person(loser.chief)||this.person(winner.chief);
    if(who)this.courtNews(capitulation?'城下之盟':'议和',who,msg);
    else {this.count(capitulation?'城下之盟':'议和');this.history(msg,loser)}
    if(tribute)this.count('纳入附庸');
    this.effect(who||loser,'和约');return c
  }
  talkWork(p,j){
    const q=this.person(j.talk),s=this.sect(j.team),t=this.sect(j.foreign);
    if(!s||!t||p.team!==j.team||q?.job?.talk!==p.uid||q.team!==t.id||
       this.time>=j.until||!this.reachable(p,j)||this.relation(s.id,t.id)!=='交战'){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(treatyRange(p,j)>2){this.go(p,j,p.rank>=3?1.5:1,true);return true}
    p.action='会盟议和';p.left=!j.ask;
    if(!j.ask||q.action!=='会盟议和'||treatyRange(q,j)>2)return true;
    if((j.wait=(j.wait||0)+1)<20)return true;
    const debt=(s.ties[t.id].loss||0)-(t.ties[s.id].loss||0)+(t.fort-s.fort)/16;
    const loser=debt>=0?s:t,winner=debt>=0?t:s;
    const appeal=this.appeal(s,t);
    const tilt=Number(this.officer(loser,'envoy')===(loser===s?p:q))+Number(!!j.reunion||!!appeal);
    const tribute=Math.abs(debt)>=3+tilt||loser.fort<55;
    this.credit(p,2);this.credit(q,2);
    this.endJob(q);this.endJob(p);
    this.story(q,'与'+p.name+'在会盟台签订和约');
    if(j.reunion){
      if(j.reunion===p.uid)this.repayBond(p,q);else this.repayBond(q,p);
      this.count('旧恩罢兵')
    }
    if(appeal){
      const patient=this.person(appeal.debtor),healer=this.person(appeal.healer);
      if(!j.reunion){
        this.repayBond(patient,healer);this.count('旧恩罢兵')
      }
      this.courtNews('和书获准',healer,patient.name+'的止战书送达，两宗签约时减轻贡约条件');
      if(patient.job?.jailed&&patient.job.by===healer.team)this.release(patient,'和书放归')
    }
    this.signTerms(loser,winner,tribute,p);return true
  }
  // A depleted, outnumbered gate can surrender instead of being erased.
  spareGate(s,t,n){
    if(!t||n<4||this.treaty(s.id,t.id)||this.relation(s.id,t.id)!=='交战')return false;
    const chief=this.person(s.chief);
    if(!chief||chief.nature===2||this.choice(s.id,t.id,849)>.58)return false;
    return !!this.signTerms(s,t,true,chief,true)
  }
  prisoners(home,host){
    return this.people.filter(p=>p.hp>0&&p.job?.captive&&(!home||p.job.from===home)&&(!host||p.job.by===host))
  }
  // The jail and the prisoner's own school stay on the physical map.
  // Only the two signatories use the campaign's original sides for exchanges.
  treatyPrisoners(home,host){
    if(!this.kingdoms||!home.folk||!host.folk)return this.prisoners(home.id,host.id);
    return this.prisoners().filter(({job:j})=>(j.warFrom||j.from)===home.id&&(j.warBy||j.by)===host.id)
  }
  // Captivity replaces a lethal hit for some combatants. The same actor and belongings persist.
  defeat(p,q){
    if(!p.team||!q.team)return false;
    const engagement=this.kingdoms&&this.engagement(p,q);
    if(!engagement&&this.relation(p.team,q.team)!=='交战')return false;
    const s=this.sect(p.team),t=this.sect(q.team),tie=engagement?engagement[1].ties[engagement[0].id]:t.ties[s.id];
    tie.loss=(tie.loss||0)+1;
    // A combatant already committed to a challenge cannot leave the fight
    // to escort a third party to prison. Enemies may still capture them.
    if(p.job?.duelField||p.job?.front===p.uid||p.job?.cargo||q.blessed||q.rank>4||q.age<18||p.age<18||p.rank<2||q.uid===t.chief||p.enemy===q.uid||
      p.job?.gaoler||p.job?.levy||p.job?.ransom||p.job?.talk||p.job?.ferry||p.job?.trial||p.job?.branch||
      q.job?.ferry||q.job?.trial||q.job?.gaoler||q.job?.ransom||q.job?.levy||q.job?.talk||
      this.choice(p.uid,q.uid,201)>.24||!this.reachable(q,s)||!this.reachable(p,s)||this.prisoners(0,s.id).length>=2)return false;
    if(q.rank<3&&(!this.dry(p.x,p.y)||!this.reachable(q,p)))return false;
    this.capture(p,q);return true
  }
  capture(p,q){
    const s=this.sect(p.team),t=this.sect(q.team);
    const pair=this.kingdoms&&this.engagement(p,q);
    const cells=this.prisoners(0,s.id).map(a=>a.job);
    const spot=this.openGround(s,[[14,1],[13,-9],[4,-13],[-13,-8],[-15,0],[10,6]],cells);
    const cell=spot&&this.reachable(q,spot)&&this.reachable(p,spot)?{...spot,name:s.name+'囚舍'}:s;
    if(p.job)this.endJob(p);if(q.job)this.endJob(q);
    if(t.alchemist===q.uid)t.alchemist=0;
    for(const key of Object.keys(t.offices||{}))if(t.offices[key].uid===q.uid)delete t.offices[key];
    q.hp=28;q.team=0;q.sideWith=0;delete q.mole;
    this.schedule(q,'被俘押行',cell,{captive:true,from:t.id,by:s.id,keeper:p.uid,caught:this.time,until:this.time+400});
    if(pair?.[0]?.folk){q.job.warBy=pair[0].id;q.job.warFrom=pair[1].id}
    this.schedule(p,'押送战俘',cell,{gaoler:q.uid,until:this.time+224});
    this.story(q,'与'+s.name+'交战不敌，被'+p.name+'生擒');
    this.courtNews('生擒',p,p.name+'生擒'+t.name+'的'+q.name+'，押往'+s.name);
    p.wins++;p.xp+=14;this.credit(p);this.effect(q,'俘')
  }
  release(q,why,join=false){
    const j=q.job;if(!j?.captive)return;
    const home=this.sect(j.from),host=this.sect(j.by),keeper=this.person(j.keeper);
    if(keeper?.job?.gaoler===q.uid)this.endJob(keeper);
    if(!host||host.ruin)join=false;
    this.endJob(q);q.team=join?host.id:home&&!home.ruin?home.id:0;
    q.hp=Math.max(45,q.hp);q.safePass=this.time+40;
    const base=this.sect(q.team);
    if(join){q.surrendered=j.from;this.switchManual(q,base.book);q.enemy=0;q.enemyName=q.cause=null}
    if(base&&this.reachable(q,base))this.schedule(q,join?'归降入门':'获释归山',base,{homeward:true,until:this.time+240});
    this.courtNews(why,q,q.name+'在'+(host?.name||'囚舍')+'获释，'+(join?'归降留任':base?'归往'+base.name:'从此成为散修'));
    this.effect(q,join?'归降':'脱困')
  }
  prisonerStep(q){
    const j=q.job,home=this.sect(j.from),host=this.sect(j.by);
    if(!host||host.ruin||!home||home.ruin||this.time>=j.until){
      this.release(q,'放归');return
    }
    if(j.jailed!=null){q.action='囚舍待赎';return}
    const p=this.person(j.keeper);
    if(!p||p.team!==host.id||p.job?.gaoler!==q.uid||!this.reachable(q,j)||this.time>=p.job.until){
      this.release(q,'脱逃');return
    }
    q.action='被俘押行';
    if(treatyRange(p,q)>1.45)this.go(q,p,1.25,false);
    if(treatyRange(p,j)<2&&treatyRange(q,j)<4){
      j.jailed=Math.max(1,this.time);q.action='囚舍待赎';this.endJob(p);
      this.courtNews('押入囚舍',p,p.name+'将'+q.name+'押入'+host.name+'囚舍');this.effect(q,'入囚')
    }
  }
  guardWork(p,j){
    const q=this.person(j.gaoler);
    if(!q?.job?.captive||q.job.keeper!==p.uid||p.team!==j.team||this.time>=j.until||!this.reachable(p,j)){
      this.endJob(p);return false
    }
    p.action='押送战俘';
    if(treatyRange(p,q)<3.6&&treatyRange(p,j)>=2)this.go(p,j,1.03,true,q.rank<3);
    return true
  }
  // The price is chosen at pickup from what this school actually has.
  supplyName(key){return supplies[key]}
  deposit(s,key,n){
    const cap=key==='food'?120:key==='timber'?100:Infinity;
    const total=(s[key]||0)+n;
    s[key]=Math.min(total,cap);
    if(total<=cap)return;
    // Excess is used at the gate once. It cannot be sent out in a second shipment.
    if(key==='timber')s.fort=Math.min(100,s.fort+Math.min(6,total-cap));
    else for(const p of this.people)if(p.team===s.id&&p.hp>0&&treatyRange(p,s)<9)
      p.hp=Math.min(100,p.hp+Math.min(6,total-cap));
    this.count(key==='timber'?'余木补阵':'余粮犒军')
  }
  quote(s,ransom=false){
    const amounts=ransom?[['pills',2],['coins',3],['herbs',4],['iron',2],['timber',8],['food',12]]:
      [['coins',2],['herbs',3],['pills',1],['iron',1],['food',8],['timber',5]];
    for(const [key,n] of amounts)if((key==='iron'?this.freeIron(s):s[key])>=n)return {key,n}
  }
  dispatchCourier(p,s,t,data){
    // A paid ransom is an offer for this capture only. An intervening
    // release makes the courier return with the original goods.
    const caught=data.ransom?this.person(data.ransom)?.job?.caught:undefined;
    this.schedule(p,data.levy?'入库请贡':'筹集赎金',s,{...data,caught,foreign:t.id,until:this.time+272});
    return p
  }
  recallCourier(p){
    const j=p.job,s=this.sect(j.team);
    if(!j.cargo||!s||s.ruin||s.id!==p.team||!this.reachable(p,s)){
      this.endJob(p);return
    }
    this.schedule(p,'携物返库',s,{returnCargo:true,cargo:j.cargo,until:this.time+272})
  }
  deliver(p,j){
    const s=this.sect(j.team),t=this.sect(j.foreign);
    const c=j.levy&&this.accords?.find(a=>a.id===j.levy);
    const q=j.ransom&&this.person(j.ransom);
    if(!s||s.ruin||p.team!==j.team||!this.reachable(p,j)||this.time>=j.until||
      !j.returnCargo&&(!t||t.ruin||j.levy&&(!c||c.until<=this.year)||j.ransom&&
        (!q?.job?.jailed||q.job.by!==t.id||q.job.from!==p.team||j.caught!=null&&q.job.caught!==j.caught))){
      if(j.returnCargo)this.endJob(p);else this.recallCourier(p);
      return false
    }
    p.action=j.social;
    if(treatyRange(p,j)>2){this.go(p,j,p.rank>=3?1.4:.98,true);return true}
    if(!j.cargo){
      const cargo=this.quote(s,!!j.ransom);
      if(!cargo||!this.reachable(p,t)){this.endJob(p);return false}
      s[cargo.key]-=cargo.n;
      const dest=q?q.job:t;
      Object.assign(j,{cargo,x:dest.x,y:dest.y,name:dest.name,social:q?'携赎金赴囚舍':'护送岁贡',until:this.time+260});
      this.count(q?'携金赎人':'岁贡启程');p.action=j.social;return true
    }
    const {key,n}=j.cargo,name=n+supplies[key];
    if(j.returnCargo){this.deposit(s,key,n);delete j.cargo;this.endJob(p);this.count('返库');return true}
    p.action=q?'当面赎人':'交接贡物';
    if((j.wait=(j.wait||0)+1)<14)return true;
    if(q&&treatyRange(q,p)>7){this.recallCourier(p);return true}
    this.deposit(t,key,n);delete j.cargo;this.credit(p,2);this.endJob(p);
    if(q){
      this.release(q,'赎回');
      this.story(q,p.name+'送来'+name+'相赎，记下此恩');
      this.owed(q,p,'筹金赎回');
      this.courtNews('赎俘',p,p.name+'以'+name+'从'+t.name+'赎回'+q.name);
      p.safePass=this.time+40;this.schedule(p,'护送归山',s,{homeward:true,until:this.time+240})
    }else{
      c.paid++;c.arrears=0;c.next=this.year+3;
      this.courtNews('岁贡入库',p,p.name+'将'+s.name+'的'+name+'送入'+t.name+'宗库');
      this.effect(t,'纳贡');
      if(c.paid>=3){
        this.endTerms(c,'贡约履清');this.pact(s,t,'结盟',10);
        this.courtNews('解贡结盟',p,s.name+'三次如约交付，与'+t.name+'改订盟约')
      }
    }
    return true
  }
  tributeYear(){
    for(const c of [...(this.accords||[])]){
      const s=this.sect(c.from),t=this.sect(c.to);
      if(s.ruin||t.ruin||this.year>=c.until){this.endTerms(c,'和约期满');continue}
      if(!c.tribute||this.year<c.next||this.people.some(p=>p.job?.levy===c.id))continue;
      const envoy=this.quote(s)&&this.messenger(s,t);
      if(envoy){
        c.due++;c.next=this.year+4;
        this.dispatchCourier(envoy,s,t,{levy:c.id});
        continue
      }
      c.arrears++;c.next=this.year+2;
      const head=this.person(s.chief);
      if(head)this.courtNews('欠贡',head,s.name+'未能备齐贡物与人手，已欠贡'+c.arrears+'次');
      if(c.arrears>=3){
        this.endTerms(c);this.pact(s,t,'交战',12);
        if(this.relation(s.id,t.id)==='交战'){
          this.count('毁约再战');this.history(s.name+'三度欠贡，'+t.name+'再举兵攻山',s)
        }
      }
    }
  }
  captivityYear(){
    for(const q of this.prisoners()){
      const j=q.job,s=this.sect(j.from),t=this.sect(j.by);
      if(!s||!t||s.ruin||t.ruin){this.release(q,'放归');continue}
      if(this.people.some(p=>(p.job?.ransom===q.uid||p.job?.rescue===q.uid||p.job?.writ===q.uid)&&
        (p.job.caught==null||p.job.caught===j.caught)))continue;
      const near=this.people.filter(p=>p.team===s.id&&!p.job&&p.hp>=55&&p.rank>=1&&p.age>=18&&
        (q.friend===p.uid||p.mate===q.uid||p.master===q.uid||q.master===p.uid||this.feeling(p,q.uid)>=3||q.parent===p.uid||
          p.parent===q.uid||q.bonded===p.uid||p.bonded===q.uid||q.benefactor===p.uid||p.benefactor===q.uid));
      const rescuer=near.find(p=>treatyRange(p,q)<65&&this.reachable(p,q)&&p.rank>=2);
      if(rescuer&&(!j.jailed||!this.quote(s,true)||rescuer.nature===2)){
        this.schedule(rescuer,'寻踪救人',q,{rescue:q.uid,caught:j.caught,foreign:t.id,until:this.time+136});
        this.courtNews('亲友驰援',rescuer,rescuer.name+'得知'+q.name+'被擒，动身营救');continue
      }
      if(j.jailed==null)continue;
      const held=this.time-j.jailed;
      if(held>=96&&q.disgrace>this.year&&q.enemy&&this.person(q.enemy)?.team===s.id&&q.nature!==4){
        this.release(q,'劝降',true);continue
      }
      if(held>=64&&this.choice(q.uid,j.by,122)<(this.officer(t,'warden')?.job?.watch ? .08 : .27)){
        this.release(q,'越狱');continue
      }
      if(held>=160||this.relation(s.id,t.id)==='结盟'){this.release(q,'放归');continue}
      const emissary=this.quote(s,true)&&(near.find(p=>this.reachable(p,s)&&this.reachable(p,t))||this.messenger(s,t));
      if(emissary)this.dispatchCourier(emissary,s,t,{ransom:q.uid})
    }
  }
  rescueWork(p,j){
    const q=this.person(j.rescue);
    if(!q?.job?.captive||q.job.from!==p.team||q.job.by!==j.foreign||
       j.caught!=null&&q.job.caught!==j.caught||!this.reachable(p,q)||this.time>=j.until){
      this.endJob(p);return false
    }
    j.x=q.x;j.y=q.y;p.action=j.social;
    if(treatyRange(p,q)>3){this.go(p,q,p.rank>=3?1.65:1.18,true);return true}
    p.action='解开缚灵索';
    if((j.wait=(j.wait||0)+1)<8)return true;
    const home=this.sect(p.team);
    this.release(q,'救出');this.owed(q,p,'冒险营救');
    this.credit(p,3);this.story(p,'拼死解救'+q.name);this.effect(p,'救援');
    this.endJob(p);this.schedule(p,'护送归山',home,{homeward:true,until:this.time+240});
    return true
  }
  planLife(){
    this.tributeYear();this.captivityYear();
    for(const a of this.sects)if(!a.ruin)for(const b of this.sects)if(b.id>a.id&&!b.ruin)this.offer(a,b);
    super.planLife()
  }
  work(p){
    const j=p.job;
    if(j.gaoler)return this.guardWork(p,j);
    if(j.talk)return this.talkWork(p,j);
    if(j.levy||j.ransom||j.returnCargo)return this.deliver(p,j);
    if(j.rescue)return this.rescueWork(p,j);
    if(j.homeward){
      if(p.team!==j.team||this.time>=j.until||!this.reachable(p,j)||treatyRange(p,j)<3){
        this.endJob(p);return false
      }
      p.action=j.social;this.go(p,j,p.rank>=3?1.4:1,true);return true
    }
    return super.work(p)
  }
  ruin(s,winner){
    if(s.ruin)return;
    for(const c of [...(this.accords||[])])if(c.from===s.id||c.to===s.id)this.endTerms(c);
    const prisoners=this.prisoners().filter(p=>p.job.by===s.id||p.job.from===s.id);
    s.offices={};delete s.sortieAfter;delete s.breachUntil;delete s.guardAfter;delete s.contactsAfter;
    super.ruin(s,winner);
    for(const p of prisoners)this.release(p,'山门破囚')
  }
}
if(typeof module!=='undefined')module.exports=Accord;

;
﻿'use strict';
// Supplies always have one owner: a warehouse, a courier or a recoverable chest.
const cacheRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Spoils extends (typeof module==='undefined'?Accord:require('./accord.js')){
  loseChest(relics){
    this.count('遗物散失');
    for(const item of relics||[])if(item.sigil)this.count('灵宝散失')
  }
  packChest(pos,home,stock,manuals,claim,expires){
    return {id:(this.chestSeq=(this.chestSeq||0)+1),x:pos.x,y:pos.y,home,claim,stock,manuals,
      name:this.sect(home).name+(manuals.length?'遗库':'失物'),expires}
  }
  leaveChest(at,home,stock,manuals=[],claim=home,expires=this.time+176,copies,relics){
    if(!Object.values(stock).some(n=>n>0)&&!manuals.length&&!relics?.length)return;
    const pos=this.dry(at.x,at.y)?at:this.near(at.x,at.y,40);
    if(!pos||expires<=this.time){this.loseChest(relics);return}
    const list=this.chests??=[];
    const box=this.packChest(pos,home,stock,manuals,claim,expires);
    if(copies)box.copies=copies;
    if(relics?.length)box.relics=relics;
    list.push(box);if(list.length>36)this.loseChest(list.shift().relics);
    this.count(manuals.length?'山门遗库':'遗落货箱');this.effect(pos,'遗箱');return box
  }
  loseShipment(p){
    const j=p.job;
    if(j?.fairLot){
      const box=this.leaveChest(p,j.fair,this.haulValue(j.fairLot));
      if(box)box.name=this.village(j.vendor).name+'的'+j.fairLot.goods;
      delete j.fairLot;this.count('会市失货')
    }
    if(j?.cargo){
      const {key,n}=j.cargo;
      this.leaveChest(p,j.team,{[key]:n});
      this.count(j.levy?'岁贡失落':j.ransom?'赎金失落':'返程失货');
      delete j.cargo
    }
    if(j?.haul){
      const a=j.haul;
      const box=this.leaveChest(p,a.home,a.stock,a.manuals,a.stolenFrom?a.home:j.team,Math.max(this.time+40,a.expires),a.copies,a.relics);
      if(box&&a.stolenFrom){box.stolenFrom=a.stolenFrom;box.name=a.name}
      delete j.haul
    }
  }
  endJob(p){
    this.loseShipment(p);super.endJob(p)
  }
  passOn(p){
    this.loseShipment(p);super.passOn(p)
  }
  ruin(s,winner){
    if(s.ruin)return;
    const stock={};
    for(const k of ['herbs','pills','food','timber','coins','iron'])if(s[k]>0){
      stock[k]=s[k];s[k]=0
    }
    const manuals=[...new Set([s.book,...(s.library||[])])];
    s.library=[];
    this.leaveChest(s,s.id,stock,manuals,winner?.id||0,this.time+224,s.copies,s.relics);
    delete s.copies;delete s.relics;
    super.ruin(s,winner)
  }
  seekChests(){
    if(!this.chests?.length)return;
    for(let i=this.chests.length-1;i>=0;i--){
      const a=this.chests[i];
      if(a.expires<=this.time||!this.dry(a.x,a.y)){
        this.chests.splice(i,1);this.loseChest(a.relics);continue
      }
      const reserved=this.people.filter(p=>p.job?.cache===a.id);
      if(reserved.length>=2)continue;
      const crew=this.people.filter(p=>p.team&&!p.job&&p.rank>=1&&p.age>=16&&p.hp>=50&&
        !reserved.some(h=>h.team===p.team)&&cacheRange(p,a)<(p.team===a.claim?115:65)&&
        this.reachable(p,a)&&this.reachable(p,this.sect(p.team)));
      const cost=p=>cacheRange(p,a)/(p.rank>=3?1.45:1)-(p.team===a.claim?36:0);
      const lead=crew.sort((a,b)=>cost(a)-cost(b))[0];
      if(!lead)continue;
      this.schedule(lead,lead.team===a.claim?'寻回失物':'争夺遗库',a,{cache:a.id,until:a.expires})
    }
  }
  assignJobs(){this.seekChests();super.assignJobs()}
  work(p){
    const j=p.job;
    if(!j.cache&&!j.haul)return super.work(p);
    const s=this.sect(j.team),chest=j.cache&&this.chests?.find(a=>a.id===j.cache);
    if(!s||s.ruin||p.team!==s.id||j.cache&&!chest||this.time>=j.until||!this.reachable(p,j)){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(cacheRange(p,j)>2){this.go(p,j,p.rank>=3?1.4:.92,true);return true}
    if(chest){
      p.action='开箱清点';
      if((j.wait=(j.wait||0)+1)<14)return true;
      this.chests.splice(this.chests.indexOf(chest),1);
      for(const rival of this.people)if(rival!==p&&rival.job?.cache===chest.id){
        if(cacheRange(rival,p)<10&&rival.team!==p.team)this.grudge(rival,p,'争箱失手');
        this.endJob(rival)
      }
      this.schedule(p,'护送遗物',s,{haul:chest,until:this.time+320});
      this.courtNews('收取遗箱',p,p.name+'取得'+chest.name+'，运往'+s.name);return true
    }
    const a=j.haul;
    for(const [key,n] of Object.entries(a.stock))this.deposit(s,key,n);
    s.library??=[];
    for(const book of a.manuals)if(book!==s.book&&!s.library.includes(book)){
      s.library.push(book);this.count('收录功法')
    }
    if(a.copies)for(const v of Object.values(a.copies))this.fileVolume(s,v);
    if(a.relics)for(const item of a.relics)this.keepRelic(s,item);
    delete j.haul;this.endJob(p);this.credit(p,2);
    if(a.stolenFrom)this.count(p.team===a.home?'夺回货物':'赃物入库');
    this.courtNews('遗物入库',p,p.name+'带回'+a.name+'，交入'+s.name+'宗库');
    this.effect(p,'入库');return true
  }
}
if(typeof module!=='undefined')module.exports=Spoils;

;
﻿'use strict';
const lineageRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Lineage extends (typeof module==='undefined'?Spoils:require('./spoils.js')){
  ruin(s,winner){
    if(s.ruin)return;
    const members=this.people.filter(p=>p.hp>0&&!p.ascended&&(p.team===s.id||p.job?.captive&&p.job.from===s.id));
    super.ruin(s,winner);
    for(const p of members){
      p.remnant={sect:s.id,end:s.end};p.sideWith=0;p.pledgeUntil=0;p.proof=null;delete p.mole;
      if(p.book==null&&p.rank)p.book=s.book
    }
    s.recall=this.year+6;delete s.studyAfter;delete s.scribeAfter
  }
  openGate(s,head,fort,grace){
    if(s.ruin)this.revision++;
    s.ruin=false;s.founded=this.year;s.fort=fort;s.safeUntil=this.year+grace;
    s.end=0;s.conqueror=0;s.chief=head.uid;s.tenure=this.year+6;delete s.recall
  }
  changeAllegiance(q,s,head){
    const source=this.sect(q.team);
    if(source){
      if(source.alchemist===q.uid)source.alchemist=0;
      if(source.chief===q.uid)source.chief=0;
      for(const key of Object.keys(source.offices||{}))if(source.offices[key].uid===q.uid)delete source.offices[key]
    }
    this.endJob(q);q.team=s.id;q.sideWith=head.uid;q.pledgeUntil=0;q.proof=null;
    delete q.remnant;delete q.mole;
    if(q.book==null)q.book=s.book
  }
  rebuildYear(){
    if(this.year%3!==0||this.people.filter(p=>p.job?.restore&&p.job.founder===p.uid).length>=2)return;
    const ruins=this.sects.filter(s=>s.ruin&&!s.vanished&&this.year-s.end>=6&&!(s.recall>this.year)&&
      !this.people.some(p=>p.job?.restore===s.id||p.job?.reclaim===s.id)).sort((a,b)=>a.end-b.end);
    for(const s of ruins){
      const ready=this.people.filter(p=>!p.race&&!p.beast&&!p.home&&!p.job&&!p.mole&&p.age>=16&&p.hp>=55&&p.rank>=1&&
        p.uid!==this.sect(p.team)?.chief&&this.reachable(p,s)&&(!this.kingdoms||this.allegiance(p)===this.schoolFolk(s)&&!p.possessed));
      const old=ready.filter(p=>p.remnant?.sect===s.id&&p.remnant.end===s.end||this.kingdoms&&p.exileFrom===s.id);
      const founder=old.filter(p=>p.rank>=2).sort((p,q)=>Number(!!p.team)-Number(!!q.team)||q.rank-p.rank||q.wins-p.wins)[0];
      let crew=[];
      if(founder){
        const loyal=ready.filter(p=>p!==founder&&!old.includes(p)&&!p.team&&
          (p.master===founder.uid||p.friend===founder.uid||p.book===s.book||p.clan===founder.clan));
        crew=[founder,...old.filter(p=>p!==founder),...loyal].slice(0,5)
      }
      if(crew.length<2&&this.year-s.end>=18){
        const free=ready.filter(p=>!p.team&&!crew.includes(p)).sort((a,b)=>b.rank-a.rank||lineageRange(a,s)-lineageRange(b,s));
        crew.push(...free.slice(0,4-crew.length));
        // A wandering teacher can bring apprentices from outside a depopulated world.
        if(!this.kingdoms&&crew.length<2&&this.people.length+4<=this.growthLimit&&this.people.some(p=>!p.beast)){
          const start=this.near(s.x+(s.id%2?19:-19),s.y+13,12);
          if(start&&this.reachable(start,s))for(let i=0;i<3;i++){
            const p=this.spawn(start);p.age=Math.max(19,p.age);p.rank=i?1:3;p.book=s.book;
            p.remnant={sect:s.id,end:s.end};crew.push(p)
          }
        }
      }
      if(crew.length<2||!crew.some(p=>p.rank>=2))continue;
      if(crew[0].rank<2)crew.sort((a,b)=>b.rank-a.rank);
      const head=crew[0];
      for(const [i,p] of crew.entries()){
        const a=this.near(s.x+(i-2)*3,s.y+5,2);
        this.schedule(p,'重返故山',a&&this.reachable(p,a)?{...a,name:s.name+'遗址'}:s,
          {restore:s.id,founder:head.uid,until:this.time+288})
      }
      s.recall=this.year+12;
      this.courtNews('召集遗众',head,head.name+'召集'+crew.length+'人，前往'+s.name+'遗址重燃香火');return
    }
  }
  restoreWork(p,j){
    const s=this.sect(j.restore),head=this.person(j.founder);
    if(!s?.ruin||head?.job?.restore!==s.id||p.team!==j.team||!this.reachable(p,j)||this.time>=j.until){
      this.endJob(p);return false
    }
    p.action='重返故山';
    if(lineageRange(p,j)>1.8){this.go(p,j,p.rank>=3?1.3:.94,true);return true}
    p.action='重立祖庭';
    if(p!==head)return true;
    const crew=this.people.filter(q=>q.hp>0&&q.job?.restore===s.id&&q.job.founder===head.uid&&
      q.action==='重立祖庭'&&lineageRange(q,s)<13);
    if(crew.length<2||(j.wait=(j.wait||0)+1)<26)return true;
    this.openGate(s,head,60,12);
    for(const q of crew){
      this.changeAllegiance(q,s,head);
      const gift=Math.min(2,q.material);q.material-=gift;s.herbs+=gift;
      this.story(q,'于故址重建'+s.name+'，以灵材换来'+gift+'株灵草')
    }
    if(this.kingdoms&&s.folk){
      this.electCrown(s,crew);
      const active=s.kingdom===s.id;
      const kind=active?'复国':'重建立府';
      const text=head.name+'率'+crew.length+'名遗民重建'+s.name+'，受推举为'+(active?'国主':'府主');
      this.courtNews(kind,head,text);this.recordTale(kind,text,s,[head],2,{folk:s.folk});
      this.effect(head,kind);this.recordPeoples();return true
    }
    this.effect(head,'复宗');
    const text=head.name+'率'+crew.length+'人重建'+s.name+'，受推举为掌门';
    this.courtNews('复宗',head,text);this.recordTale('复宗',text,s,[head],2);
    this.history(s.name+'在旧址重开山门',s);return true
  }
  // The old title index remains the one source of known secondary manuals.
  // Shelved copies add at most one annotated version for each of the five titles.
  copyScore(v){return v?3*this.folios(v).length+v.authors.length:0}
  improvesShelf(s,v){return !!v&&this.copyScore(v)>this.copyScore(s.copies?.[v.book])}
  fileVolume(s,v){
    if(!this.improvesShelf(s,v))return false;
    (s.copies??={})[v.book]=v;
    this.count('注本入阁');return true
  }
  bookDesk(s,p){
    const a=this.openGround(s,[[-13,3],[-13,-6],[-10,9],[12,-10]],this.prisoners(0,s.id).map(p=>p.job));
    return {...(a&&this.reachable(p,a)?a:s),name:s.name+(s.stage?'藏书阁':'旧书案')}
  }
  studyTicks(s){return s?.stage?25:45}
  studyName(p){
    const j=p.job;
    const v=j.scribe?this.edition(p):this.sect(j.studyScroll)?.copies?.[j.title];
    return v?.book===j.title?this.volumeTitle(v):this.bookName(j.title)
  }
  copyStatus(p){
    const s=this.sect(p?.team),v=this.edition(p);
    if(!s||s.ruin||!v||this.person(p.uid)!==p||p.beast||p.home)return '需本宗持卷人';
    if(!this.improvesShelf(s,v))return s.copies[v.book].id===v.id?'本宗已有此卷':'本宗已有同等或更全的注本';
    if(p.job?.scribe)return '正在抄书';
    if(p.job||this.people.some(q=>q.job?.studyScroll===s.id))return '请等待人和书案空闲';
    if(p.rank<2||p.age<16||p.hp<65||p.disgrace>this.year)return '需年满十六、筑基且气血至少 65，未受处分';
    if(s.scribeAfter>this.year)return '可于 '+s.scribeAfter+' 年再抄录';
    return ''
  }
  sendScribe(s,p,title){
    const v=this.edition(p);
    const job={studyScroll:s.id,scribe:true,title,until:this.time+192};
    if(v?.book===title)job.edition=v.id;
    this.schedule(p,'携卷入阁',this.bookDesk(s,p),job);s.scribeAfter=this.year+6
  }
  requestCopy(p,id){
    if(this.copyStatus(p)||this.edition(p).id!==id)return false;
    const s=this.sect(p.team);
    if(!this.reachable(p,s))return false;
    this.sendScribe(s,p,p.book);return true
  }
  studyTitle(s,p){
    if(p.book!=null&&!this.edition(p)&&s.copies?.[p.book])return p.book;
    const title=s.library?.find(k=>k!==p.book&&!p.readings?.includes(k));
    if(title!=null)return title;
    if(p.book==null&&s.copies?.[s.book])return s.book
  }
  readVolume(p,s,title){
    const v=s?.copies?.[title];
    if(p.book==null)p.book=title;
    else if(p.book!==title&&!p.readings?.includes(title))(p.readings??=[]).push(title);
    if(v&&p.book===title)this.inheritVolume(p,{book:title,volume:v});
    if(!v||!this.learnFolio(p,v))this.studyArt(p,title);
    if(v)this.count('研读注本')
  }
  studyYear(){
    for(const s of this.sects){
      if(s.ruin||this.people.some(p=>p.job?.studyScroll===s.id))continue;
      if(!(s.scribeAfter>this.year)){
        const scribes=this.people.filter(p=>p.team===s.id&&!p.job&&p.hp>=65&&p.rank>=2&&p.age>=16&&
          this.reachable(p,s)&&!(p.disgrace>this.year));
        const unfamiliar=p=>[p.book,...(p.readings||[])].find(k=>k!=null&&k!==s.book&&!s.library?.includes(k));
        const author=scribes.find(p=>unfamiliar(p)!=null)||scribes.find(p=>this.improvesShelf(s,this.edition(p)));
        if(author){
          this.sendScribe(s,author,unfamiliar(author)??author.book);continue
        }
      }
      if(s.studyAfter>this.year)continue;
      if(!s.library?.length&&!s.copies)continue;
      const candidates=this.people.filter(p=>p.team===s.id&&!p.job&&p.hp>=55&&p.rank>=1&&p.age>=14&&
        this.reachable(p,s)&&this.studyTitle(s,p)!=null);
      const scholar=candidates.sort((a,b)=>(b.service||0)-(a.service||0)||a.rank-b.rank||b.gift-a.gift)[0];
      if(!scholar)continue;
      const title=this.studyTitle(s,scholar);
      this.schedule(scholar,s.stage?'入阁研读':'整理残卷',this.bookDesk(s,scholar),
        {studyScroll:s.id,title,until:this.time+168});
      s.studyAfter=this.year+(s.stage?3:8)
    }
  }
  studyWork(p,j){
    const s=this.sect(j.studyScroll);
    const v=j.scribe?this.edition(p):s?.copies?.[j.title];
    const valid=j.edition?s&&v?.id===j.edition&&this.improvesShelf(s,v):
      j.scribe?(p.book===j.title||p.readings?.includes(j.title))&&!s?.library?.includes(j.title):
      s?.library?.includes(j.title)||!!v;
    if(!s||s.ruin||p.team!==s.id||!valid||this.time>=j.until||!this.reachable(p,j)){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(lineageRange(p,j)>1.8){this.go(p,j,p.rank>=3?1.2:.9,true);return true}
    p.action=j.scribe?'著书传法':'研读遗卷';
    if((j.wait=(j.wait||0)+1)<this.studyTicks(s))return true;
    this.endJob(p);
    if(j.scribe){
      if(j.title!==s.book&&!s.library?.includes(j.title)){(s.library??=[]).push(j.title);this.count('收录功法')}
      const filed=v?.book===j.title&&this.fileVolume(s,v);
      this.credit(p,2);
      this.courtNews('著书传法',p,p.name+'在'+j.name+'抄录《'+(filed?this.volumeTitle(v):this.bookName(j.title))+'》，留待门人研习');
      this.effect(p,'著书');return true
    }
    if(p.book===j.title&&(!v||this.edition(p))||p.readings?.includes(j.title))return true;
    this.readVolume(p,s,j.title);p.xp+=44;this.credit(p);
    this.courtNews('研读遗卷',p,p.name+'在'+j.name+'研习《'+(v?this.volumeTitle(v):this.bookName(j.title))+'》');
    this.effect(p,'悟道');return true
  }
  planLife(){this.studyYear();super.planLife()}
  work(p){
    const j=p.job;
    if(j.restore)return this.restoreWork(p,j);
    if(j.studyScroll)return this.studyWork(p,j);
    return super.work(p)
  }
}
if(typeof module!=='undefined')module.exports=Lineage;

;
'use strict';
// A delayed strike must still be legal when it lands. In particular, neither a
// prisoner nor someone retreating under safe passage may be killed by old fire.
class Conditions extends (typeof module==='undefined'?Lineage:require('./lineage.js')){
  combatPace(p,pace){
    return p.vines?.until>this.time?0:p.frostUntil>this.time?pace*.54:pace
  }
  canFightHuman(p,q){
    const a=p.job,b=q.job;
    if(p.team===q.team||!q.rank||!p.rank||a?.border===q.uid||b?.border===p.uid||
       p.safePass>this.time||q.safePass>this.time||a?.link===q.uid||b?.link===p.uid||
       (a?.talk||a?.ransom)&&a.foreign===q.team||(b?.talk||b?.ransom)&&b.foreign===p.team)return false;
    const relation=this.relation(p.team,q.team);
    return relation==='交战'||relation==='中立'&&this.personalFoe(p,q)
  }
  effectSource(q,status){
    const p=this.person(status.source);
    if(!p||q.hp<=0||q.ascended||q.job?.captive||p.job?.captive||p.job?.aboard||q.job?.aboard||
       p.safePass>this.time||q.safePass>this.time)return;
    if(q.beast!==p.beast||!q.beast&&this.canFightHuman(p,q))return p
  }
  statusStep(q){
    if(q.vines&&(q.vines.until<=this.time||!this.effectSource(q,q.vines)))delete q.vines;
    const burn=q.ember;
    if(!burn)return;
    const caster=this.effectSource(q,burn);
    if(!caster){delete q.ember;return}
    if(this.time<burn.next)return;
    burn.next+=3;
    if(--burn.left===0)delete q.ember;
    this.count('余焰灼伤');
    this.hit(caster,q,burn.power,false,true,!!burn.trueFire,true,'余焰');
    return caster
  }
  ignite(p,q,damage,trueFire=false){
    // One fire at a time. Repeated hits cannot stack the damage or defer a pulse.
    const old=q.ember,left=2+Math.min(2,Math.floor(q.wins/3));
    if(trueFire){
      q.ember={source:p.uid,next:old?.next??this.time+3,left:3,power:damage,trueFire:true};return
    }
    if(!old||!old.trueFire&&damage>=old.power)q.ember={source:p.uid,next:old?.next??this.time+3,left,power:damage};
    this.count('流萤余焰')
  }
  tangle(p,q,stage){
    if(q.vines||q.unboundUntil>this.time)return;
    q.vines={until:this.time+4+stage,source:p.uid};
    q.unboundUntil=q.vines.until+6;
    this.count('灵藤缚足')
  }
  canAid(p,q){
    return q!==p&&p.team&&q.team===p.team&&q.hp>0&&!q.ascended&&!q.job?.aboard&&!q.job?.captive&&
      Math.hypot(q.x-p.x,q.y-p.y)<=8
  }
  aidTarget(p,allies,key){
    const affected=q=>key==='ember'?!!q.ember:q.vines?.until>this.time;
    if(affected(p))return p;
    let ally;
    if(p.team||p.race||p.job?.protectCountry)for(const q of allies||[]){
      if(affected(q)&&(!ally||q.hp<ally.hp)&&this.canAid(p,q))ally=q
    }
    return ally
  }
  freeAlly(p,q,key){
    const name=key==='ember'?'寒汐灭火':'飞刃解缚';
    delete q[key];this.count(name);
    if(p!==q)this.count(this.kingdoms&&p.team!==q.team?'友军解围':'同门解围');
    this.effect(q,key==='ember'?'灭火':'解缚','#8df9ea');
    p.spellTrace.aid={name,target:q.uid,who:q.name}
  }
}
if(typeof module!=='undefined')module.exports=Conditions;

;
'use strict';
// Two mutually exclusive paths per spell. First the practitioner finds a style,
// then learns its final move. An imprint only steers a choice, never grants it.
const artPaths={
  金:[
    {id:'pierce',name:'裂甲',text:'飞刃斩碎余盾',final:'照隙',finish:'再令敌人破绽外露 5 刻'},
    {id:'return',name:'回锋',text:'飞刃回护，结 7 点剑盾',final:'归鞘',finish:'再为附近最虚弱的友军结盾，独行时缩短调息'}
  ],
  木:[
    {id:'thorn',name:'荆棘',text:'缚足满 6 刻，藤下露出破绽',final:'千丝',finish:'再缠住近旁一名敌人'},
    {id:'bloom',name:'回春',text:'疗伤时再恢复 9 点气血，出击时自疗 4 点',final:'花雨',finish:'再为附近两位伤者各疗 9 点'}
  ],
  水:[
    {id:'frost',name:'凝霜',text:'寒气延长 5 刻',final:'冰牢',finish:'结冰禁足 3 刻，尊重解缚后的豁免'},
    {id:'rain',name:'甘霖',text:'灭火后再为自身或友军解缚',final:'净泉',finish:'自身和受救者获 7 刻法术减伤'}
  ],
  火:[
    {id:'spread',name:'引燃',text:'溅出一簇火星，点燃邻敌',final:'燎原',finish:'最多点燃两名邻敌，停战后余焰熄灭'},
    {id:'heart',name:'温灯',text:'引火入心，恢复 7 点气血',final:'不灭',finish:'危急时再以灯火结 12 点护盾'}
  ],
  土:[
    {id:'quake',name:'地涌',text:'震退目标 2 格，遇水止步',final:'断岳',finish:'再打断蓄势，延后敌方施法与神通 5 刻'},
    {id:'wall',name:'连壁',text:'为最虚弱友军结 12 点岩盾，独行加固自身',final:'山城',finish:'再护两位友军，岩盾持续更久'}
  ]
};
const branchGoal=84,finalGoal=196;
class Branches extends (typeof module==='undefined'?Conditions:require('./conditions.js')){
  artPaths(kind){return artPaths[kind]||[]}
  artPath(a){return a?.branch&&!a.relic?this.artPaths(a.kind||a.art).find(r=>r.id===a.branch):undefined}
  branchName(a){const r=this.artPath(a);return r?(a.perfected?r.final:r.name):''}
  artTitle(a){
    const move=this.branchName(a);
    return this.artName(a.kind||a.art)+(move?'·'+move:'')
  }
  branchNeed(a){return a.branch?finalGoal:branchGoal}
  branchChoice(p,a){
    const pair=this.artPaths(a.kind),guided=pair.find(r=>r.id===a.hint);
    if(guided)return {route:guided,why:a.hintFrom};
    if((a.care||0)>(a.strikes||0))return {route:pair[1],why:'多次疗伤、解围或负伤施法'};
    if((a.strikes||0)>(a.care||0))return {route:pair[0],why:'迎敌时以攻为主'};
    const guard=p.nature===1||p.nature===3||p.nature===0&&!p.wins;
    return {route:pair[guard?1:0],why:guard?'静修中悟得护持之道':'静修中悟得制敌之道'}
  }
  branchTip(a,route,from,who){
    if(!a||a.relic||a.hint||a.branch||!this.artPaths(a.kind).some(r=>r.id===route))return false;
    a.hint=route;a.hintFrom=from;
    if(who){a.guide=who.uid;a.guideSoul=who.soul;a.guideName=who.name}
    return true
  }
  readBranch(p,a,v=this.edition(p)){
    if(!v||a.hint||a.branch)return;
    const page=this.folios(v).find(b=>b.art===a.kind&&b.branch);
    if(page&&this.branchTip(a,page.branch,'研读'+page.name+'的《'+this.volumeTitle(v)+'》',page))
      this.count('读卷得诀')
  }
  teachBranches(teacher,pupil){
    for(const a of pupil.arts||[]){
      const old=teacher.arts?.find(b=>b.kind===a.kind&&this.artPath(b));
      if(!old||!this.branchTip(a,old.branch,teacher.name+'当面传诀',teacher))continue;
      const msg=teacher.name+'传给'+pupil.name+'「'+this.artPath(old).name+'」心诀';
      this.story(pupil,msg);this.story(teacher,msg);this.count('亲传心诀');
      if(this.starOf(pupil)||this.starOf(teacher))
        this.recordTale('传诀',msg,pupil,[teacher,pupil],1,{cause:this.branchOrigin(teacher,old)})
    }
  }
  // A starred life may generate extra news. Keep those ids out of spell and book data.
  branchOrigin(p,a){
    if(!p)return;
    const move=this.artPath(a)?.name;
    if(!move)return;
    const match=e=>e.move===move&&e.actors[0]?.uid===p.uid&&e.actors[0].soul===p.soul;
    return (this.saga.news.find(match)||this.starOf(p)?.notes.find(match)||this.saga.history.find(match))?.id
  }
  // Only real meditation and casts count. Reading the tree and sparring have no side effects.
  ponderArt(p){
    if(!p.arts?.length||this.qiAt(p)<60)return;
    let next;
    for(const a of p.arts){
      if(a.perfected||a.relic||a.study>=finalGoal&&p.rank<3)continue;
      if(!next||(a.study||0)<(next.study||0))next=a
    }
    if(next)this.studyBranch(p,next,1)
  }
  studyBranch(p,a,gain){
    if(!a||a.relic||a.perfected||!p.rank||p.home||p.beast||p.hp<=0||p.ascended)return;
    if(!a.branch&&!a.hint)this.readBranch(p,a);
    a.study=Math.min(finalGoal,(a.study||0)+gain);
    if(a.study<this.branchNeed(a)||a.branch&&p.rank<3)return;
    const first=!a.branch;
    if(first){
      const {route,why}=this.branchChoice(p,a);
      a.branch=route.id;a.why=why;a.branchYear=this.year
    }else{a.perfected=true;a.finalYear=this.year}
    const move=this.branchName(a),name=this.artName(a.kind);
    const founders=this.saga.moves??={},debut=!founders[move];
    const from=a.guide&&{uid:a.guide,soul:a.guideSoul,name:a.guideName};
    const teacher=from&&(this.livingRef(from)||from);
    const verb=first?'悟出':'练成',line=first&&a.guideName?'承'+a.guideName+'所传，':'';
    const msg=p.name+line+(debut?'首度':'')+verb+name+'·'+move;
    this.story(p,msg);this.effect(p,move,first?'#9df8da':'#ffdf90');this.count(first?'术法分支':'绝式大成');
    if(first&&a.guideName)this.count('心诀传承');
    if(debut||this.starOf(p)||teacher&&this.starOf(teacher)||first&&a.guideName&&!founders[move]?.heir){
      const e=this.recordTale(first?'悟招':'绝式',msg,p,[p,teacher],debut?2:1,
        {cause:this.branchOrigin(first?teacher:p,a),art:a.kind,move});
      if(debut)founders[move]={name:p.name,uid:p.uid,soul:p.soul,year:this.year,event:e.id};
      if(first&&a.guideName)founders[move].heir??=p.name
    }
  }
  practiceCast(p,a){
    const t=p.spellTrace;
    if(!a.branch){
      if(t?.heal||t?.aid||p.hp<50)a.care=(a.care||0)+1;
      else a.strikes=(a.strikes||0)+1
    }
    this.studyBranch(p,a,12)
  }
  applyBranch(p,a,q,patient,allies){
    const route=this.artPath(a);
    if(!route)return;
    const top=!!a.perfected,now=this.time,t=p.spellTrace;
    const hurt=()=>q.hp>0&&!q.ascended&&!q.job?.captive&&!q.job?.aboard&&!(q.safePass>now);
    const peers=()=>(allies||[]).filter(h=>this.canAid(p,h)&&!h.beast&&!h.home).sort((x,y)=>x.hp-y.hp);
    // powerTargets starts with the original target. Never reapply a pulse to a downed foe.
    const neighbours=()=>this.powerTargets(p,q,5).filter(h=>h!==q);
    const shield=(h,n,time)=>{
      const old=h.rock?.until>now?h.rock:null;
      h.rock={hp:Math.max(n,old?.hp||0),until:Math.max(now+time,old?.until||0)}
    };
    const heal=(h,n)=>{if(h.hp>0)h.hp=Math.min(100,h.hp+n)};
    const ward=h=>h.wardUntil=Math.max(now+7,h.wardUntil||0);
    this.count('分支施法');this.count(t.branch);
    this.effect(p,t.branch,top?'#ffdf90':'#9df8da');
    switch(route.id){
      case 'pierce':
        if(hurt()){
          if(q.rock?.until>now){delete q.rock;this.effect(q,'破盾')}
          if(top)q.exposedUntil=Math.max(q.exposedUntil||0,now+5)
        }
        break;
      case 'return':
        shield(p,7,10);
        if(top){const h=peers()[0];if(h)shield(h,7,10);else p.castAt-=3}
        break;
      case 'thorn':
        if(!patient&&hurt()&&q.vines?.source===p.uid&&q.vines.until===now+4+a.stage){
          q.vines.until=now+6;q.unboundUntil=now+12;q.exposedUntil=Math.max(q.exposedUntil||0,now+3)
        }
        if(!patient&&top){const h=neighbours()[0];if(h)this.tangle(p,h,a.stage)}
        break;
      case 'bloom':
        heal(patient||p,patient?9:4);
        if(top)for(const h of peers().filter(h=>h!==patient&&h.hp<100).slice(0,2))heal(h,9);
        break;
      case 'frost':
        if(hurt()){
          q.frostUntil+=5;
          if(top&&!q.vines&&!(q.unboundUntil>now)){
            q.vines={until:now+3,source:p.uid};q.unboundUntil=now+9
          }
        }
        break;
      case 'rain':{
        const saved=t.aid&&this.person(t.aid.target),bound=this.aidTarget(p,allies,'vines');
        if(bound){delete bound.vines;this.effect(bound,'解缚','#8df9ea');this.count('甘霖解缚')}
        if(top){ward(p);if(saved)ward(saved);if(bound)ward(bound)}
        break
      }
      case 'spread':
        for(const h of neighbours().slice(0,top?2:1))this.ignite(p,h,Math.max(1,this.damage(p,h)*.045));
        break;
      case 'heart':{
        const danger=p.hp<50;heal(p,7);if(top&&danger)shield(p,12,10);break
      }
      case 'quake':
        if(hurt()){
          this.displace(q,p.x,p.y,2);
          if(top){q.castAt=Math.max(q.castAt||0,now+5);q.powerAt=Math.max(q.powerAt||0,now+5)}
        }
        break;
      case 'wall':{
        const group=peers().slice(0,top?3:1);
        if(!group.length)p.rock.hp+=7;
        for(const h of group)shield(h,12,top?18:12);
        if(top)p.rock.until=now+18;break
      }
    }
  }
}
if(typeof module!=='undefined')module.exports=Branches;

;
﻿'use strict';
// Manuals grant passive traits. Techniques require practice, a target, and spirit.
const spells={
  金:{name:'飞鸿刃',beat:'木',text:'穿透半数护盾，兼为自己或友军斩藤'},
  木:{name:'灵藤引',beat:'土',text:'疗伤，无伤者时攻敌缚足'},
  水:{name:'寒汐诀',beat:'火',text:'减速敌人，兼为自己或友军灭火'},
  火:{name:'流萤焰',beat:'金',text:'重击后留下余焰，对手胜场越多灼烧越久'},
  土:{name:'镇岳符',beat:'水',text:'结成岩盾护体，同时震击敌人'}
};
const bookElements=['水','火','木','金','土'];
const artStages=['初悟','小成','大成'];
const artMilestones=[8,28];
class Arts extends (typeof module==='undefined'?Branches:require('./branches.js')){
  nextMastery(stage){return artMilestones[stage]}
  switchManual(p,title){
    if(title==null||p.book===title)return;
    delete p.volume;
    const learned=new Set(p.readings);
    if(p.book!=null)learned.add(p.book);
    learned.delete(title);p.book=title;p.readings=[...learned]
  }
  takeMemory(host,old){
    this.afterPossession(host,old);
    if(old.book!=null){
      const v=this.edition(old);if(v)host.volume=v;else delete host.volume
    }
    host.book=old.book??host.book;
    host.readings=(old.readings||[]).filter(k=>k!==host.book);
    host.arts=(old.arts||[]).slice().sort((a,b)=>b.casts-a.casts).slice(0,this.capacity(host)).map(a=>({...a}));
    delete host.pathArt;delete host.powerAt;delete host.lastPower;delete host.stone;
    delete host.reactionAt;delete host.reply;delete host.lastAttack;delete host.featherUntil;delete host.vortex;delete host.decree;
    delete host.exposedUntil;delete host.wardUntil;
    host.spirit=0;host.insight=0;host.breath=0;delete host.dreamArt;delete host.spellTrace;delete host.rootAim
  }
  capacity(p){return p.rank<1?0:p.rank<3?1:p.rank<5?2:p.rank<10?3:p.rank<16?4:5}
  spiritLimit(p){return this.capacity(p)+2}
  artName(kind){return spells[kind].name}
  reservedArt(p,kind){
    return p.rootAim&&kind!==p.rootAim&&(p.arts?.length||0)+1>=this.capacity(p)
  }
  learnArt(p,kind,source){
    if(p.beast||p.home||!spells[kind]||this.reservedArt(p,kind)||(p.arts?.length||0)>=this.capacity(p)||p.arts?.some(a=>a.kind===kind))return false;
    if(p.rootAim===kind){
      delete p.rootAim;this.count('择术有成');
      if(p.job?.rootStudy)this.endJob(p)
    }
    const learned={kind,stage:0,casts:0,source};
    (p.arts??=[]).push(learned);
    this.readBranch(p,learned);
    p.spirit=Math.min(this.spiritLimit(p),(p.spirit||0)+2);
    this.count('悟法');this.story(p,source+'，悟得'+kind+'行术法「'+spells[kind].name+'」');
    this.effect(p,'悟法','#bcffd3');return true
  }
  studyArt(p,k){
    const kind=bookElements[k];
    if(this.learnArt(p,kind,'研读《'+this.bookName(k)+'》'))this.count('书中悟法')
  }
  learnFolio(p,v=this.edition(p)){
    if(!v||(p.arts?.length||0)>=this.capacity(p))return false;
    for(const a of this.folios(v).reverse()){
      if(this.learnArt(p,a.art,a.name+'留于《'+this.volumeTitle(v)+'》')){
        this.count('传卷悟术');return true
      }
    }
    return false
  }
  impart(teacher,pupil){
    this.inheritVolume(pupil,teacher);
    if(!pupil.rank||pupil.beast)return;
    const other=teacher.readings?.find(k=>k!==pupil.book&&!pupil.readings?.includes(k));
    if(other!=null){
      (pupil.readings??=[]).push(other);this.count('传授兼修');
      this.story(pupil,'得'+teacher.name+'指点，兼修《'+this.bookName(other)+'》')
    }
    const art=teacher.arts?.filter(a=>!pupil.arts?.some(k=>k.kind===a.kind)&&!this.reservedArt(pupil,a.kind))
      .sort((a,b)=>Number(b.kind===pupil.rootAim)-Number(a.kind===pupil.rootAim)||this.resonance(pupil,b.kind)-this.resonance(pupil,a.kind)||b.stage-a.stage)[0];
    if(art&&this.learnArt(pupil,art.kind,teacher.name+'亲授'))this.count('师授术法');
    this.teachBranches(teacher,pupil)
  }
  meditate(p,spring){
    if(!p.rank||p.beast||p.home)return;
    this.quietMind(p);
    this.ponderArt(p);
    const gain=this.qiAt(p)<60?.5:spring||this.qiAt(p)>=320?2:1;
    if(this.canChannel(p)&&(p.spirit||0)<this.spiritLimit(p)){
      p.breath=(p.breath||0)+gain;
      if(p.breath>=6){p.breath=0;p.spirit=(p.spirit||0)+1}
    }
    if((p.arts?.length||0)>=this.capacity(p))return;
    p.insight=(p.insight||0)+gain*Math.min(2,p.gift)*(1+this.resonance(p,p.rootAim||p.root)/400);
    if(p.insight<this.insightNeeded(p))return;
    p.insight=0;
    if(p.rootAim&&this.learnArt(p,p.rootAim,'循灵根择术'))return;
    if(p.dreamArt){
      const kind=p.dreamArt;delete p.dreamArt;
      if(this.learnArt(p,kind,'梦回前世')){this.count('宿慧悟法');return}
    }
    if(this.learnFolio(p))return;
    if(this.learnArt(p,p.root,spring?'灵脉吐纳':'静坐参悟'))return;
    for(const title of [...(p.readings||[]),p.book]){
      if(this.learnArt(p,bookElements[title],'参透《'+this.bookName(title)+'》'))return
    }
    if(p.pet&&this.learnArt(p,p.pet.kind==='守'?'土':'火','与灵兽同修'))return;
    const other=this.rootChoices(p)[0];
    if(other&&this.learnArt(p,other,'兼悟支灵根'))this.count('兼悟灵根')
  }
  insightNeeded(p){return p.arts?.length?58:18}
  hit(p,q,amount,pierce=false,magic=false,trueFire=false,ongoing=false){
    if(!ongoing&&p.featherUntil>this.time&&amount>0)this.ignite(p,q,3);
    if(q.exposedUntil>this.time)amount*=1.3;
    if(magic&&!trueFire&&q.wardUntil>this.time)amount*=.5;
    const guard=q.rock;
    if(!trueFire&&guard?.until>this.time&&guard.hp>0){
      const absorb=Math.min(guard.hp,amount*(pierce?.5:1));
      amount-=absorb;guard.hp-=absorb;
      if(guard.hp<=0){this.effect(q,'破盾','#ffcf91');delete q.rock}
    }
    if(!trueFire&&q.rank>=5&&q.spirit>0&&!q.beast&&!q.home&&amount>0)amount=this.defendPower(p,q,amount,magic,ongoing);
    q.hp-=amount;
    if(q.hp<=0){
      delete q.vines;delete q.ember;delete q.decree;
      if(!this.defeat(p,q))this.kill(p,q)
    }
  }
  spendArt(p,art,target,heal,counter=false){
    const k=art.kind;
    p.spirit--;p.castAt=this.time+15-art.stage;
    p.spellTrace={kind:k,target:target.uid,name:target.name,heal:!!heal,counter,until:this.time+6};
    if(art.branch&&!art.relic)p.spellTrace.branch=this.branchName(art);
    if(art.relic)p.spellTrace.relic=art.relic;
    this.fx.push({type:'术',kind:k,source:p.uid,targetId:target.uid,fromX:p.x,fromY:p.y,x:target.x,y:target.y,heal:!!heal,counter,t:0});
    this.count('施法');this.count(spells[k].name);if(counter)this.count('五行相克')
  }
  practiceArt(p,art){
    if(art.relic){this.practiceRelic(p,art);return}
    this.practiceCast(p,art);
    if(++art.casts===this.nextMastery(art.stage)){
      art.stage++;this.count('术法精进');this.story(p,spells[art.kind].name+'练至'+artStages[art.stage]);this.effect(p,'精进')
    }
  }
  cast(p,foe,range,allies,opening){
    if(p.beast||p.home||!p.rank||!p.spirit||p.castAt>this.time||range>7.6)return false;
    const available=this.castableArts(p);
    if(!available.length)return false;
    let patient;
    if(available.some(a=>a.kind==='木')){
      if(p.hp<76)patient=p;
      if(p.team||p.race||p.job?.protectCountry)for(const q of allies||[]){
        if(q.hp>=(patient?.hp||76)||!this.canAid(p,q))continue;
        patient=q
      }
    }
    const bound=available.some(a=>a.kind==='金')&&this.aidTarget(p,allies,'vines');
    const burning=available.some(a=>a.kind==='水')&&this.aidTarget(p,allies,'ember');
    // Opening preferences are confined to the exhibition ring. In the world,
    // heal and rescue first, then prefer attacks that counter the enemy.
    const value=a=>a.stage+(a.kind===opening?30:0)+(spells[a.kind].beat===foe.root?4:0)+(a.kind==='木'&&patient?12:0)+
      (a.kind==='金'&&bound||a.kind==='水'&&burning?7:0)+
      (a.kind==='土'&&p.hp<61&&!(p.rock?.until>this.time)?5:0)+(a.kind==='火'&&foe.hp<32?2:0);
    const art=available.reduce((a,b)=>value(b)>value(a)?b:a),k=art.kind;
    const heal=k==='木'&&patient,target=heal||foe;
    const counter=!heal&&spells[k].beat===foe.root;
    this.spendArt(p,art,target,heal,counter);
    if(heal){
      patient.hp=Math.min(100,patient.hp+13+Math.floor(2*this.battleRank(p))+art.stage*4);
      if(patient!==p){
        this.count(this.kingdoms&&p.team!==patient.team?'援护友军':'援护同门');
        if(patient.hp<50&&!patient.benefactor){this.owed(patient,p,'灵藤续命');this.story(patient,'斗法危急时，'+p.name+'以灵藤续命')}
      }
    }else{
      if(k==='金'&&bound)this.freeAlly(p,bound,'vines');
      if(k==='木')this.tangle(p,foe,art.stage);
      if(k==='水'){
        foe.frostUntil=this.time+7+art.stage*2;
        if(burning)this.freeAlly(p,burning,'ember')
      }
      if(k==='土')p.rock={hp:9+Math.floor(2*this.battleRank(p))+art.stage*3,until:this.time+13};
      const power=k==='火'?1.02:k==='金'?1.04:k==='土'?.65:.82;
      const damage=this.damage(p,foe)*(counter?1.22:1)*(1+art.stage*.1);
      if(k==='火')this.ignite(p,foe,damage*.07);
      this.hit(p,foe,damage*power,k==='金',true)
    }
    this.applyBranch(p,art,foe,heal,allies);
    this.practiceArt(p,art);
    return true
  }
}
if(typeof module!=='undefined')module.exports=Arts;


;
'use strict';
// The realm number is shared with the road. Two milestones pass techniques
// down instead of adding another attack. Every cast spends ordinary spirit.
const artsOfHeaven=[
  [6,'五行遁法','水',2,'守','无差事且未被缚足时，挡住致命一击，遁回山门或远离敌人。'],
  [7,'玄武之甲','土',1,'守','重击将使气血跌至四成时，化解六成伤害。'],
  [8,'卷云风','木',2,'攻','卷起阵风，推开目标周围的敌人，吹散身边友军的余焰。'],
  [9,'五雷正法','金',3,'攻','雷光击中主敌，再跳向附近两敌。对受寒的目标破冰增伤。'],
  [10,'仙篆传法','',0,'传','在原功法上题一门神通。主修者从炼虚起，最多可提前两境施展。'],
  [11,'移山印','土',3,'攻','落岳震碎主敌的岩盾，击退落点附近的敌人。'],
  [12,'三昧真火','火',3,'攻','点燃穿透岩盾的真火，灼烧三次。寒汐仍可灭火。'],
  [13,'凝石咒','土',2,'攻','石化对手三刻，封住移动、近击和施法。停战即解除。'],
  [14,'青龙之鳞','木',2,'援','为自己及附近两名受伤或被缚友军疗伤解缚。受击陷入险境时也可发动。'],
  [15,'九幽冥焰','火',3,'攻','焚去对手两点灵息。对手胜场越多，冥焰伤害越高。'],
  [16,'朱雀之羽','火',2,'攻','出手点燃对手，十二刻内攻击附火。也可在近身受重击时化去三成伤害并反燃。'],
  [17,'虚无之火','火',3,'攻','聚拢最多三敌，六刻内火心反复牵引中招者，方便友军接上群攻。'],
  [18,'麒麟灵域','水',3,'援','自己和附近最多三位友军十六刻内术伤减半。三境交手时，域内石化缩至一刻，冥焰最多夺一息。'],
  [19,'白虎破军','金',3,'攻','破岩盾，十二刻内目标受到的近击和术伤增加三成。仙尊、仙帝命中仙王以上对手时，若自身境界不低于对手，还可击碎其灵域。'],
  [20,'帝脉留真','',0,'传','留一式给祖脉占比至少五成的后人，化神起可用。仙帝对仙王以上用攻式，灵息足时多耗一息，三刻后帝印再击。']
].map(([rank,name,kind,cost,role,text])=>({rank,name,kind,cost,role,text}));
const heavenByRank=new Map(artsOfHeaven.map(a=>[a.rank,a]));
const mysticDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Powers extends (typeof module==='undefined'?Arts:require('./arts.js')){
  powerRule(rank){return heavenByRank.get(rank)}
  imperialArt(p){
    const line=p.lines?.[0];
    return line&&line.id!==p.uid&&line.share>=50?line.crest?.rank:undefined
  }
  powerOrigin(p,rank){
    if(!p||p.beast||p.home||p.rank<5||!this.powerRule(rank)?.cost)return '';
    if(p.rank>=rank)return '已悟';
    if(this.imperialArt(p)===rank)return '帝脉';
    if(p.rank>=6&&p.rank+2>=rank&&this.edition(p)?.seal?.rank===rank)return '仙篆';
    return ''
  }
  powers(p){return artsOfHeaven.filter(a=>this.powerOrigin(p,a.rank))}
  chosenPower(p){
    return p.pathArt&&this.powerOrigin(p,p.pathArt)?this.powerRule(p.pathArt):undefined
  }
  choosePower(p,rank){
    if(!p||this.person(p.uid)!==p||p.beast||p.home||p.job?.captive||p.job?.aboard||
       (rank!==0&&!this.powerOrigin(p,rank))||rank===(p.pathArt||0))return false;
    if(rank)p.pathArt=rank;else delete p.pathArt;
    this.story(p,rank?'专修神通「'+this.powerRule(rank).name+'」':'神通恢复临阵自选');
    return true
  }
  // The same elemental affinity as ordinary arts. A higher realm widens the
  // pool without erasing the personality of a lower-realm fighter.
  affinityArt(p){
    const score=a=>this.resonance(p,a.kind)+a.rank*3+(p.arts?.find(k=>k.kind===a.kind)?.stage||0)*7;
    return this.chosenPower(p)||this.powers(p).filter(a=>a.role==='攻').sort((a,b)=>score(b)-score(a)||b.rank-a.rank)[0]
  }
  sealVolume(p,rank,expected,automatic=false){
    const v=this.edition(p),rule=this.powerRule(rank);
    if(!p||p.rank<10||!v||v!==expected||v.seal?.rank===rank||!rule?.cost||p.rank<rank||
       this.person(p.uid)!==p||p.home||p.beast||p.job?.captive||p.job?.aboard)return false;
    if(!automatic){
      if(!(p.mind?.points>=24))return false;
      p.mind.points-=24
    }
    // Copy the current edition. A library, sibling or cave can still hold the old copy.
    p.volume={...v,id:++this.dao.serial,prior:this.priorEditions(v),seal:{rank,name:p.name,year:this.year}};
    this.story(p,'以仙篆留「'+rule.name+'」于《'+this.volumeTitle(v)+'》');this.count('仙篆传法');
    return true
  }
  crownLine(p){
    const a=this.affinityArt(p);
    if(p.rank!==20||p.beast||!a)return;
    let own=p.lines?.find(l=>l.id===p.uid);
    if(own?.crest)return;
    if(!own){
      own={id:p.uid,kind:p.blood,share:100,name:p.name,year:this.year};
      p.lines=[own];delete p.lineAim
    }
    const crest={rank:a.rank,year:this.year};
    for(const q of this.people){
      const line=q.lines?.find(l=>l.id===p.uid);
      if(line)line.crest=crest
    }
    this.count('帝脉留真');
    const msg=p.name+'证道，祖脉传下「'+a.name+'」';
    this.story(p,msg);this.familyEvent(p,msg)
  }
  powerReady(p,rule,react=false){
    return p.hp>0&&!p.ascended&&!p.job?.captive&&!p.job?.aboard&&!((react?p.reactionAt:p.powerAt)>this.time)&&
      p.spirit>=rule.cost&&!this.stoned(p)&&this.powerOrigin(p,rule.rank)
  }
  stoned(p){return p.stone?.until>this.time&&!!this.effectSource(p,p.stone)}
  combatPace(p,pace){return this.stoned(p)?0:super.combatPace(p,pace)}
  usePower(p,rule,q,detail,mode='',incoming){
    p.spirit-=rule.cost;
    if(rule.rank===6)p.powerAt=p.reactionAt=this.time+96;
    else if(mode)p.reactionAt=this.time+32;
    else p.powerAt=this.time+32;
    const heal=p===q;
    if(!heal)p.lastAttack=rule.rank;
    if(mode){
      detail=mode+' · '+detail;this.count('神通'+mode);
      delete p.reply
    }else p.castAt=this.time+15;
    const kind=rule.rank===6?p.root:rule.kind;
    p.spellTrace={power:rule.rank,kind,target:q.uid,name:q.name,heal,detail,until:this.time+7};
    const cast={type:'术',source:p.uid,targetId:q.uid,actor:p.uid,power:rule.rank,kind,fromX:p.x,fromY:p.y,x:q.x,y:q.y,heal,t:0,
      at:this.time,caster:p.name,realm:p.rank,target:q.name,detail,spirit:p.spirit,
      against:incoming?.name,opponent:incoming?.uid??q.uid,origin:this.powerOrigin(p,rule.rank),opponentRank:incoming?.rank??q.rank};
    this.fx.push(cast);
    this.count('施法');this.count('神通');this.count(rule.name);
    if(heal)this.reportPower(p,q,rule,detail);
    return cast
  }
  reportPower(p,q,rule,detail){
    if(this.openings)return;
    p.lastPower={rank:rule.rank,year:this.year,at:this.time,target:q.name,detail};
    const msg=p.name+'施展'+rule.name+(p===q?'':' → '+q.name)+'，'+detail;
    this.story(p,msg);
    if(this.records[rule.name]===1||p.soul===this.pinned)this.history(msg,p)
  }
  // Match this tick only, never an old effect still being animated.
  powerMoment(rank){
    if(rank==='clash'){
      const direct=a=>a.power&&a.at===this.time&&!a.heal&&a.realm>=18&&a.opponentRank>=18;
      return this.fx.find(a=>a.seal&&direct(a))||this.fx.find(direct)
    }
    return this.fx.find(a=>a.power&&a.at===this.time&&(!rank||a.power===rank))
  }
  // Only join the direct strike and its response. Nearby combatants may
  // cast on the same tick without participating in this exchange.
  exchangeFor(fx){
    if(!fx||fx.at!==this.time||fx.heal&&!fx.against)return;
    const other=this.fx.find(a=>a.power&&a.at===fx.at&&a.source===fx.opponent&&a.opponent===fx.source&&
      (fx.heal?!a.heal:a.against));
    if(other)return fx.heal?[other,fx]:[fx,other]
  }
  // Escape is a reaction to a hit, never a way to leave captivity, escape
  // a tribulation or teleport a shipment. The ring has its own retreat point.
  escapePoint(q,p){
    if(q.job||q.duty||q.vines?.until>this.time)return;
    const s=this.sect(q.team);
    if(s&&!s.ruin&&mysticDistance(s,p)>9&&this.dry(s.x,s.y))return s;
    const angle=Math.atan2(q.y-p.y,q.x-p.x);
    for(const turn of [0,1,-1,2,-2]){
      const x=q.x+Math.cos(angle+turn)*13,y=q.y+Math.sin(angle+turn)*13;
      if(this.dry(x,y))return {x,y}
    }
  }
  // The defensive window is independent from the opening attack. A single
  // impact can buy one response. Repeated burns never cause a spell exchange.
  defendPower(p,q,n,magic,ongoing){
    if(q.reactionAt>this.time||this.stoned(q))return n;
    const focus=this.chosenPower(q),ready=rank=>(!focus||focus.rank===rank)&&this.powerReady(q,this.powerRule(rank),true);
    if(n>=q.hp&&ready(6)){
      const point=this.escapePoint(q,p);
      if(point){
        this.usePower(q,this.powerRule(6),q,point.name?'遁回'+point.name:'遁出险境','应招',p);
        q.x=point.x;q.y=point.y;q.goal=null;delete q.ember;delete q.vortex;delete q.decree;
        if(!this.openings)q.safePass=this.time+8;
        return Math.max(0,q.hp-1)
      }
    }
    if(n>=12&&q.hp-n<=40&&ready(7)){
      this.usePower(q,this.powerRule(7),q,'减伤六成','应招',p);return n*.4
    }
    if(ongoing)return n;
    if(magic&&!(q.wardUntil>this.time)&&ready(18)){
      this.invokePower(q,p,this.powerRule(18),this.people,'应招');
      return n*.5
    }
    if(n>=22&&mysticDistance(p,q)<=3&&!(q.featherUntil>this.time)&&ready(16)){
      this.usePower(q,this.powerRule(16),q,'减伤三成，反燃'+p.name,'应招',p);
      q.featherUntil=this.time+12;this.ignite(q,p,3);return n*.7
    }
    if(n<q.hp&&q.hp-n<58&&(q.hp<=80||q.vines?.until>this.time)&&ready(14)){
      this.invokePower(q,p,this.powerRule(14),this.people,'应招');return n
    }
    // Resolve a possible counter on the defender's next action, never inside
    // hit(). Retargeting, a truce or leaving range cancels the opportunity.
    if(q.rank>=10&&q.spirit>=2&&n>=12&&n<q.hp&&q.powerAt>this.time&&
       (!focus||focus.role==='攻')&&this.tacticRoll(q,p,0)<30)
      q.reply={source:p.uid,at:this.time};
    return n
  }
  statusStep(p){
    const v=p.vortex;
    if(v){
      if(v.until<this.time||!this.effectSource(p,v))delete p.vortex;
      else if(v.until-this.time<6&&(v.until-this.time)%2===0)this.displace(p,v.x,v.y,-1.6)
    }
    return super.statusStep(p)
  }
  // Additional targets must still be hostile at the time of the hit.
  powerTargets(p,foe,radius){
    const list=[foe];
    if(this.openings)return list;
    const cap=p.rank>=5?Math.min(16,3+Math.floor((p.rank-4)*.85)):3;
    for(const q of this.people){
      if(q===foe||q===p||q.home||q.job?.aboard||q.job?.captive||q.safePass>this.time||
         q.hp<=0||q.ascended||q.age<5||Math.abs(q.x-foe.x)>radius||mysticDistance(q,foe)>radius)continue;
      if(q.beast?!q.prowl?.hidden:this.canFightHuman(p,q))list.push(q);
      if(list.length>=cap)break
    }
    return list
  }
  displace(q,x,y,strength){
    const d=Math.hypot(q.x-x,q.y-y);
    if(!d||q.vines?.until>this.time||this.stoned(q))return;
    const ratio=Math.max(-.8,strength/d),nx=q.x+(q.x-x)*ratio,ny=q.y+(q.y-y)*ratio;
    if(this.dry(nx,ny)){q.x=nx;q.y=ny}
  }

  // Local variation only. Replays and inspections must not advance the world RNG.
  tacticRoll(p,q,n){
    let x=Math.imul(p.uid,65537)^Math.imul(q.uid,319993)^Math.imul(this.time,2654435761)^Math.imul(n,1597334677);
    x=Math.imul(x^(x>>>16),0x45d9f3b);
    return ((x^(x>>>16))>>>0)%100
  }
  pickPower(p,foe,allies,opening,reply=false){
    const choice=this.chosenPower(p);
    if(opening){
      if(!/^power[0-9]+$/.test(opening))return;
      const a=this.powerRule(+opening.slice(5));
      return a?.role==='攻'&&this.powerReady(p,a)?a:undefined
    }
    const ready=n=>this.powerReady(p,this.powerRule(n),reply);
    const needs=(q,hp)=>q.hp<hp||q.vines?.until>this.time;
    const patient=hp=>needs(p,hp)||allies?.some(q=>!q.home&&!q.beast&&needs(q,hp)&&this.canAid(p,q));
    if(choice){
      if(choice.role==='守'||reply&&choice.role!=='攻'||!ready(choice.rank))return;
      if(choice.rank===14&&!patient(77)||choice.rank===16&&p.featherUntil>this.time||choice.rank===18&&p.wardUntil>this.time)return;
      return choice
    }
    if(!reply){
      if(ready(14)&&patient(58))return this.powerRule(14);
      if(ready(18)&&!(p.wardUntil>this.time)&&foe.spirit&&allies?.some(q=>!q.beast&&!q.home&&
         !(q.wardUntil>this.time)&&this.canAid(p,q)))return this.powerRule(18)
    }
    const page=this.edition(p)?.seal?.rank,crest=this.imperialArt(p);
    const shield=foe.rock?.until>this.time&&foe.rock.hp>0;
    const danger=foe.spirit>=2&&!(foe.castAt>this.time);
    const burning=this.aidTarget(p,allies,'ember');
    const crowd=ready(17)&&this.powerTargets(p,foe,6).length>1;
    let best,score=-Infinity;
    for(const a of artsOfHeaven){
      const n=a.rank;
      if(a.role!=='攻'||!ready(n))continue;
      if(n===13&&this.stoned(foe)||n===16&&p.featherUntil>this.time||n===19&&foe.exposedUntil>this.time)continue;
      let bias=(page===n?32:0)+(crest===n?32:0)-(p.lastAttack===n?42:0);
      if(n===8&&burning)bias+=130;
      if(n===9&&foe.frostUntil>this.time)bias+=130;
      if(n===11)bias+=shield?85:p.hp<58?40:0;
      if(n===12)bias+=foe.ember?.trueFire?-80:shield?72:0;
      if(n===13&&danger)bias+=25;
      if(n===15)bias+=foe.spirit>=2?52:foe.wins>=3?14:-48;
      if(n===16)bias+=foe.ember?-65:12;
      if(n===17)bias+=crowd?130:foe.vines||foe.vortex?-60:0;
      if(n===19)bias+=shield||foe.wardUntil>this.time&&p.rank>=19&&p.rank>=foe.rank?140:foe.hp>=75?28:0;
      const value=.45*this.resonance(p,a.kind)+n*3+bias+this.tacticRoll(p,foe,n)*.52+
        (p.arts?.find(k=>k.kind===a.kind)?.stage||0)*5;
      if(value>score){best=a;score=value}
    }
    return best
  }
  // Only the top three realms add a multiplier to the initial spell hit.
  // An inherited technique keeps the actual caster's realm.
  sovereign(p){return p.rank>=18&&!p.beast&&!p.home}
  spellForce(p,q){
    const a=this.sovereign(p),b=this.sovereign(q);
    const gap=(a?p.rank-18:0)-(b?q.rank-18:0);
    return gap?Math.pow(a&&b?1.2:1.1,gap):1
  }
  // One delayed impact, with no spell reroll or double application of status.
  // The same check cancels old burns and seals after peace or a capture.
  resolveDecree(q){
    const mark=q.decree;
    if(!mark)return;
    const p=this.effectSource(q,mark);
    if(!p||p.rank!==20||p.soul!==mark.soul){delete q.decree;return}
    if(mark.at>this.time)return;
    delete q.decree;
    this.fx.push({type:'术',echo:true,source:p.uid,targetId:q.uid,actor:p.uid,realm:20,kind:'金',fromX:p.x,fromY:p.y,x:q.x,y:q.y,t:0});
    this.hit(p,q,mark.damage,false,true,false,true,'帝印追击');
    this.count('帝印落下');
    return p
  }
  invokePower(p,q,rule,allies,mode=''){
    const n=rule.rank;
    if(rule.role==='援'){
      const heal=n===14;
      const group=[p,...(allies||[]).filter(a=>this.canAid(p,a)&&!a.beast&&!a.home&&
        (heal?a.hp<100||a.vines?.until>this.time:!(a.wardUntil>this.time)))
        .sort((a,b)=>a.hp-b.hp||a.uid-b.uid).slice(0,heal?2:3)];
      const cast=this.usePower(p,rule,p,group.length+(heal?' 人疗伤解缚':' 人术伤减半'),mode,mode?q:null);
      if(this.sovereign(p))cast.targets=group.slice(1).map(a=>({x:a.x,y:a.y}));
      for(const a of group){
        if(heal){a.hp=Math.min(100,a.hp+26);delete a.vines}
        else a.wardUntil=this.time+16;
        if(a!==p)this.effect(a,heal?'回春':'护域',heal?'#98ffc8':'#a2dfff')
      }
      return
    }
    const targets=[8,9,11,17].includes(n)?this.powerTargets(p,q,n===17?6:5):[q];
    const count=targets.length+' 敌',frozen=q.frostUntil>this.time;
    const detail={8:'风卷'+count,9:count+(frozen?' · 破冰':' · 雷击'),11:'落岳推退'+count,12:'真火透盾三次',
      13:'石化三刻',15:'焚去 '+Math.min(2,q.spirit||0)+' 灵息',16:'附火十二刻',17:'牵引 '+count+' · 六刻',19:'破甲十二刻'};
    const seal=p.rank===20&&this.sovereign(q)&&p.spirit>rule.cost&&!q.decree;
    if(seal)p.spirit--;
    const cast=this.usePower(p,rule,q,detail[n],mode);
    const trace=p.spellTrace;
    if(this.sovereign(p)||this.sovereign(q)){
      cast.force=trace.force=this.spellForce(p,q);
      if(targets.length>1)cast.targets=targets.slice(1).map(t=>({x:t.x,y:t.y}))
    }
    if(n===16)p.featherUntil=this.time+12;
    if(n===8){
      for(const a of [p,...(allies||[]).filter(a=>a.ember&&this.canAid(p,a))]){
        if(a.ember){delete a.ember;this.count('卷云灭火');this.effect(a,'灭火')}
      }
    }
    const x=q.x,y=q.y;
    for(const t of targets){
      let ratio=t===q?.86:.46+Math.min(.3,Math.max(0,p.rank-t.rank-3)*.03);
      if(n===9){
        if(t.frostUntil>this.time){delete t.frostUntil;ratio+=.4;this.count('五雷破冰')}
        else ratio+=.16
      }
      if(n===11||n===19)delete t.rock;
      if(n===12){ratio=.68;this.ignite(p,t,5,true)}
      // A king can raise the domain before stone or spirit loss takes effect.
      const contest=this.sovereign(t)&&this.sovereign(p);
      if(n===13){
        if(!contest)t.stone={source:p.uid,until:this.time+4};
        ratio=.72
      }
      if(n===15){
        if(!contest)t.spirit=Math.max(0,(t.spirit||0)-2);
        ratio+=Math.min(.42,(t.wins||0)*.035)
      }
      if(n===19){t.exposedUntil=this.time+12;ratio=.88}
      if(n===8)this.displace(t,p.x,p.y,2);
      if(n===11)this.displace(t,t===q?p.x:x,t===q?p.y:y,4);
      if(n===17){
        t.vortex={source:p.uid,x,y,until:this.time+6};
        if(t!==q)this.displace(t,x,y,-4)
      }
      const power=this.damage(p,t)*ratio*this.spellForce(p,t),before=t.hp;
      const reaction=t.spellTrace;
      this.hit(p,t,power,false,true);
      if(t!==q||!cast.force)continue;
      cast.loss=trace.loss=Math.max(0,before-Math.max(0,t.hp));
      if(!contest||t.spellTrace!==reaction&&t.spellTrace?.power===6||!this.effectSource(t,{source:p.uid}))continue;
      const ward=t.wardUntil>this.time;
      if(n===13)t.stone={source:p.uid,until:this.time+(ward?2:4)};
      if(n===15){
        const drain=Math.min(t.spirit||0,ward?1:2);
        t.spirit=(t.spirit||0)-drain;detail[n]='焚去 '+drain+' 灵息'
      }
      if(ward&&n===13)detail[n]='灵域护身 · 石化一刻';
      if(ward&&n===19&&p.rank>=19&&p.rank>=t.rank){
        delete t.wardUntil;this.count('白虎破域');
        cast.broken=trace.broken=true;detail[n]='破甲十二刻 · 击碎灵域'
      }
      if(seal){
        t.decree={source:p.uid,soul:p.soul,at:this.time+3,damage:power*.28};
        cast.seal=trace.seal=true;this.count('帝印');
        detail[n]+=' · 三刻后帝印追击'
      }
      cast.detail=trace.detail=(mode?mode+' · ':'')+detail[n];
    }
    this.reportPower(p,q,rule,cast.detail)
  }
  cast(p,foe,range,allies,opening){
    if(this.stoned(p))return false;
    if(p.rank>=5&&!p.beast&&!p.home&&p.spirit>=2&&range<=7.6&&foe.hp>0&&!p.job?.captive&&!p.job?.aboard){
      const counter=p.reply;
      if(counter&&this.time>counter.at){
        delete p.reply;
        if(!opening&&this.time<=counter.at+4&&counter.source===foe.uid&&this.effectSource(p,counter)===foe){
          const rule=this.pickPower(p,foe,allies,null,true);
          if(rule){this.invokePower(p,foe,rule,allies,'还击');return true}
        }
      }
      if(!(p.powerAt>this.time)&&!(p.castAt>this.time)){
        const rule=this.pickPower(p,foe,allies,opening);
        if(rule){this.invokePower(p,foe,rule,allies);return true}
      }
    }
    return super.cast(p,foe,range,allies,opening)
  }
}
if(typeof module!=='undefined')module.exports=Powers;

;
'use strict';
// A sigil belongs to a single physical item. Never put it in the holder's arts,
// a book, a reincarnation record, or another smith's list of techniques.
const kilnRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const kilnTicks=12;
const relicSlots=6;
class Artifice extends (typeof module==='undefined'?Powers:require('./powers.js')){
  canChannel(p){return !!(p.arts?.length||p.rank>=6&&!p.beast&&!p.home||p.item?.sigil&&p.rank&&!p.beast&&!p.home)}
  relicTraining(a){
    return Math.max(a.stage,a.casts>=this.nextMastery(1)?2:a.casts>=this.nextMastery(0)?1:0)
  }
  relicStage(p,item){
    const a=item.sigil,training=this.relicTraining(a);
    return Math.min(item.level-1,training+(this.resonance(p,a.kind)>=40?1:0))
  }
  borrowedArt(p){
    const item=p.item,a=item?.sigil;
    if(!a||!p.rank||p.home||p.beast||p.arts?.some(k=>k.kind===a.kind))return;
    return {kind:a.kind,stage:this.relicStage(p,item),casts:a.casts,relic:item.id}
  }
  castableArts(p){
    const extra=this.borrowedArt(p),known=p.arts||[];
    return extra?[...known,extra]:known
  }
  practiceRelic(p,art){
    const item=p.item;
    if(item?.id!==art.relic||item.sigil?.kind!==art.kind)return;
    const a=item.sigil;
    a.casts++;this.count('借宝施术');
    if(a.casts===1||this.relicStage(p,item)>art.stage){
      this.story(p,'借'+this.relicName(item)+'施展'+this.artName(a.kind)+(a.casts===1?'，器纹初显':'，器术精进'));
      this.effect(p,a.casts===1?'借术':'器悟','#ffcd7c')
    }
  }
  etch(item,master,art,mirror){
    item.sigil={kind:art.kind,by:master.name,uid:master.uid,year:this.year,stage:art.stage,casts:0,mirror}
  }
  recordMirror(p){
    const item=p.item;
    if(p.hp>0||p.ascended||item?.type!==3||item.sigil||!p.arts?.length)return;
    const art=p.arts.reduce((a,b)=>b.casts>a.casts?b:a);
    this.etch(item,p,art,true);
    this.report('渡厄留术',p,p.name+'临终，渡厄镜留住一式'+this.artName(art.kind))
  }
  kill(p,q){
    this.recordMirror(q); // The winner may take the mirror before the reaper runs.
    super.kill(p,q)
  }
  passOn(p){
    this.recordMirror(p);
    if(p.job?.smithUid)this.endJob(p);
    super.passOn(p);
    if(p.item?.sigil)this.retireRelic(p)
  }
  // Reuse pending expeditions. A site has room for one real object, which
  // replaces the random treasure roll. A settled contest cannot be changed.
  openRifts(from){
    return this.sites.filter(a=>a.kind==='rift'&&!a.relic&&!a.settle&&a.expires>this.time+16&&
      kilnRange(from,a)<=74&&this.reachable(from,a))
      .sort((a,b)=>kilnRange(from,a)-kilnRange(from,b)||a.id-b.id)
  }
  canDedicate(s,item){
    return !!(s&&!s.ruin&&this.sect(s.id)===s&&item?.sigil&&s.relics?.includes(item)&&item.given!==this.year)
  }
  newRiftPlace(s){
    if(!s||s.ruin||this.sites.filter(a=>a.placed).length>=3)return;
    for(let r=14;r<=32;r+=3)for(let i=0;i<24;i++){
      const pos={x:s.x+Math.round(r*Math.cos(i*Math.PI/12)),y:s.y+Math.round(r*Math.sin(i*Math.PI/12))};
      if(this.canPlaceSite(pos,true)&&this.reachable(s,pos))return pos
    }
  }
  openTreasureRift(s,item,pos){
    if(!this.canDedicate(s,item)||!pos||!this.canPlaceSite(pos,true)||kilnRange(s,pos)>74||!this.reachable(s,pos))return false;
    const a=this.addSite(pos,null,true);
    s.relics.splice(s.relics.indexOf(item),1);
    this.hideRelic(a,item,s.name);this.assignJobs();return a
  }
  dedicateRelic(s,item,a){
    if(!this.canDedicate(s,item)||!this.openRifts(s).includes(a))return false;
    s.relics.splice(s.relics.indexOf(item),1);
    this.hideRelic(a,item,s.name);return true
  }
  takeSiteRelic(a,p,title){
    const item=a.relic,s=this.sect(p.team),name=this.relicName(item)+'（器号 '+item.id+'）';
    item.found={year:this.year,by:p.name,site:title,from:a.relicSource};
    delete a.relic;
    if(this.transfer(p,item,'秘境得宝'))return '，取得'+name;
    if(s&&!s.ruin&&(s.relics?.length||0)<relicSlots){
      this.keepRelic(s,item);this.count('寻宝入库');
      return '，将'+name+'交入'+s.name+'宗库'
    }
    // Neither the winner nor the home hall can hold it. Do not evict
    // another item and restart the same contest indefinitely.
    a.salvaged=true;p.material+=2;this.count('遗宝化材');
    return '，'+name+'化为两份灵材'
  }
  keepRelic(s,item,excluding){
    const list=s.relics??=[];
    if(list.length>=relicSlots){
      if(!this.placeRelic(s,list[0],true,excluding)){
        const lost=list.shift(),a=this.openRifts(s)[0];
        if(a)this.hideRelic(a,lost,s.name);
        else{
          this.count('灵宝散失');this.log(s.name+'宗库已满，失去旧藏'+this.relicName(lost),s)
        }
      }
    }
    item.stored=this.year;list.push(item);this.count('灵宝入库')
  }
  retireRelic(p){
    const item=p.item,s=this.sect(p.team);
    p.item=null;
    if(s&&!s.ruin){
      // On a successful equipment upgrade the outgoing item is retired
      // before the incoming one is worn. This is not a free recipient slot.
      this.keepRelic(s,item,p);
      this.report('遗宝归宗',p,p.name+'留下的'+this.relicName(item)+'归入'+s.name+'宗库')
    }else{
      const a=this.sites.find(site=>site.owner===p.uid&&site.kind!=='cave'&&!site.relic&&site.expires>this.time)||this.openRifts(p)[0];
      if(a)this.hideRelic(a,item,p.name);
      else this.count('灵宝散失')
    }
  }
  awardReason(s,item,recipient,holder){
    if(!s||s.ruin||this.sect(s.id)!==s)return '宗门已散';
    if(!item)return '法宝已易主';
    if(holder){
      if(this.person(holder.uid)!==holder||holder.team!==s.id||holder.item!==item||holder.home||holder.beast)return '持宝人已离开';
      if(holder.job?.captive||holder.job?.aboard||holder.job?.smithUid)return '持宝人暂无法交宝'
    }else if(!s.relics?.includes(item))return '已从宗库取出';
    if(!recipient||this.person(recipient.uid)!==recipient||recipient.team!==s.id||recipient.beast||recipient.home||!recipient.rank||recipient.age<5)return '须为同门修士';
    const old=recipient.item;
    if(old&&(holder||!item.sigil||old.level>=item.level||old.sigil||old.iron||old.type===3||
       old.chain.length>1||old.given===this.year))return '已有不可替换的法宝';
    if(recipient.job?.captive||recipient.job?.aboard||recipient.job?.smithUid)return '受赠者暂无法接宝';
    if(item.given===this.year)return '此宝今年已授出';
    return ''
  }
  awardRelic(s,item,recipient,holder){
    if(this.awardReason(s,item,recipient,holder))return false;
    const old=recipient.item;
    if(!this.transfer(recipient,item,'授宝'))return false;
    if(old){
      recipient.material+=old.level;this.count('旧器回炼');
      this.story(recipient,'将原有的'+this.relicName(old)+'回炼为'+old.level+'份灵材')
    }
    if(holder){
      holder.item=null;this.story(holder,'将'+this.relicName(item)+'交给同门'+recipient.name)
    }else s.relics.splice(s.relics.indexOf(item),1);
    delete item.stored;item.given=this.year;
    this.courtNews('同门传宝',recipient,(holder?.name||s.name+'宗库')+'将'+this.relicName(item)+'传给'+recipient.name);
    this.effect(recipient,'承宝','#ffd489');return true
  }
  placeRelic(s,item,urgent=false,excluding){
    const choices=this.people.filter(p=>p!==excluding&&p.team===s.id&&(!p.item||urgent)&&!p.job&&!this.awardReason(s,item,p)&&
      (urgent||kilnRange(p,s)<22&&(!item.sigil||!p.arts?.some(a=>a.kind===item.sigil.kind))));
    const score=p=>(item.sigil?this.resonance(p,item.sigil.kind)+(p.master===item.sigil.uid?60:0):0)+p.rank*2-(p.item?200:0);
    const pupil=choices.sort((a,b)=>score(b)-score(a)||a.uid-b.uid)[0];
    return pupil&&this.awardRelic(s,item,pupil)
  }
  // A commission uses both existing jobs and their actual coordinates. Costs
  // are checked at the start and charged only after twelve ticks together.
  kilnOrder(s){
    return this.people.find(p=>p.team===s.id&&p.job?.smithUid===p.uid&&this.person(p.uid)===p)
  }
  freeIron(s){
    if(!s?.iron)return 0;
    return s.iron-Number(this.kilnOrder(s)?.job.fuel==='iron')
  }
  kilnFuel(p,s,fuel){
    if(fuel==='iron')return p.item?.iron?'已经玄铁淬炼':s.iron>=1?'':'宗库缺少玄铁';
    if(fuel==='material')return p.material>=2?'':'持宝人需两份灵材';
    return '未选炼材'
  }
  kilnReason(p,smith,item,kind,fuel,running=false){
    const s=this.sect(p?.team);
    if(!s||s.ruin)return '须有宗门';
    if(this.person(p.uid)!==p||!item||p.item!==item)return '法宝已易主';
    if(item.sigil)return '每件法宝只能刻一术';
    if(!smith||smith===p||this.person(smith.uid)!==smith||smith.team!==s.id)return '须另一位同门掌炉';
    if(p.beast||p.home||p.rank<1||p.age<12||smith.beast||smith.home||smith.rank<2||smith.age<16||smith.disgrace>this.year)return '持宝人须年满十二并入道，炼器师须年满十六并筑基';
    if(!running){
      if(p.job||smith.job)return '两人均须得闲';
      if(this.kilnOrder(s))return '本宗已有一炉在炼';
      if(p.hp<50||smith.hp<50)return '至少需五成气血'
    }
    if(!smith.arts?.some(a=>a.kind===kind))return '掌炉者须亲自习得此术';
    if(p.arts?.some(a=>a.kind===kind))return '持宝人已会此术';
    return this.kilnFuel(p,s,fuel)
  }
  kilnPlans(p,group=this.people){
    const s=this.sect(p.team),item=p.item;
    if(!s||s.ruin||!item||item.sigil||p.job||p.hp<50||p.home||!p.rank||p.age<12||this.kilnOrder(s))return [];
    const fuels=['material','iron'].filter(f=>!this.kilnFuel(p,s,f));
    if(!fuels.length)return [];
    const options=[];
    for(const h of group){
      if(h.team!==p.team||h.job||h===p||h.hp<50||h.rank<2||!h.arts?.length)continue;
      let linked;
      for(const a of h.arts){
        // Both jobs, health and the shared furnace were already checked above.
        // Do not rescan the entire population for each of a smith's spells.
        if(this.kilnReason(p,h,item,a.kind,fuels[0],true))continue;
        linked??=this.reachable(p,s)&&this.reachable(h,s);
        if(!linked)break;
        const score=this.resonance(p,a.kind)+a.stage*35+(p.master===h.uid?25:0)+item.level*12-
          (kilnRange(p,s)+kilnRange(h,s))*.25;
        options.push({p,smith:h,item,kind:a.kind,stage:a.stage,fuels,score})
      }
    }
    return options.sort((a,b)=>b.score-a.score||a.smith.uid-b.smith.uid)
  }
  startKiln(p,smith,item,kind,fuel){
    if(this.kilnReason(p,smith,item,kind,fuel))return false;
    const s=this.sect(p.team),j=this.openGround(s,[[-11,7],[12,7],[0,-12],[-10,-7],[10,-7],[0,12]]);
    if(!this.reachable(p,j)||!this.reachable(smith,j))return false;
    const order={smithUid:smith.uid,bearer:p.uid,relic:item.id,rune:kind,fuel,wait:0,started:this.time,until:this.time+168};
    const site={x:j.x,y:j.y,name:s.name+'器炉'};
    this.schedule(smith,'赴炉铭术',site,order);
    this.schedule(p,'携宝赴炉',site,order);
    this.courtNews('开炉铭术',smith,smith.name+'为'+p.name+'开炉，拟在'+this.relicName(item)+'刻下'+this.artName(kind));
    return true
  }
  sameKiln(j,k){
    return !!j?.smithUid&&j.smithUid===k?.smithUid&&j.bearer===k.bearer&&j.relic===k.relic&&j.started===k.started
  }
  endJob(p){
    const j=p.job;
    if(j?.smithUid){
      const partner=this.roster.get(j.smithUid===p.uid?j.bearer:j.smithUid);
      // A camera may still point at this job when fresh events arrive in the
      // same frame. Give both observers the terminal result before detaching.
      j.kilnResult??={kind:'停炉',msg:'铭术中断，未扣炼材'};
      if(this.sameKiln(j,partner?.job)){
        partner.job.kilnResult=j.kilnResult;super.endJob(partner)
      }
    }
    super.endJob(p)
  }
  cancelKiln(p,j){
    if(!j?.smithUid||p?.job!==j||this.person(p.uid)!==p)return false;
    this.endJob(p);this.count('撤炉');return true
  }
  kilnWork(actor,j){
    const smith=this.person(j.smithUid),p=this.person(j.bearer),item=p?.item;
    if(!this.sameKiln(j,smith?.job)||!this.sameKiln(j,p?.job)||item?.id!==j.relic||p.team!==j.team||
       this.time>=j.until||!this.dry(j.x,j.y)||!this.reachable(actor,j)||this.kilnReason(p,smith,item,j.rune,j.fuel,true)){
      this.endJob(actor);this.count('炼器中断');return false
    }
    if(kilnRange(actor,j)>2){
      actor.action=j.social;this.go(actor,j,actor.rank>=3?1.24:.9,true);return true
    }
    if(kilnRange(smith,j)>2||kilnRange(p,j)>2){actor.action='炉边等候';return true}
    actor.action=actor===smith?'锻火铭术':'守炉温养';
    if(actor!==smith)return true;
    p.job.wait=++j.wait;
    if(j.wait<kilnTicks)return true;
    if(j.fuel==='iron'){this.sect(j.team).iron--;item.iron=true;this.count('玄铁炼器');this.count('玄铁铭术')}
    else p.material-=2;
    this.etch(item,smith,smith.arts.find(a=>a.kind===j.rune),false);
    const msg=smith.name+'在'+p.name+'的'+this.relicName(item)+'刻下'+this.artName(j.rune);
    j.kilnResult={kind:'铭术完成',msg};
    this.endJob(smith);this.credit(smith,2);
    this.courtNews('法宝铭术',p,msg);this.story(smith,msg);this.effect(p,'铭术','#ffc472');return true
  }
  kilnYear(){
    for(const s of this.sects){
      if(s.ruin)continue;
      // Try other old holdings if the first spell has no eligible pupil.
      s.relics?.some(a=>this.year-a.stored>=3&&this.placeRelic(s,a));
      const iron=s.iron>0;
      if(!iron&&this.year%4!==s.id%4||s.fireAfter>this.year||this.kilnOrder(s))continue;
      const group=this.people.filter(p=>p.team===s.id&&!p.job&&p.rank&&!p.home&&p.hp>=65&&p.age>=16&&
        !(p.restUntil>this.time)&&!(p.disgrace>this.year)&&kilnRange(s,p)<52);
      let best;
      for(const p of group){
        if(!p.item||p.item.sigil||iron&&p.item.iron)continue;
        const option=this.kilnPlans(p,group)[0];
        if(option&&(!best||option.score>best.score))best=option
      }
      if(best&&this.startKiln(best.p,best.smith,best.item,best.kind,iron?'iron':'material'))s.fireAfter=this.year+3
    }
  }
  planLife(){super.planLife();this.kilnYear()}
  work(p){if(p.job.smithUid)return this.kilnWork(p,p.job);return super.work(p)}
}
if(typeof module!=='undefined')module.exports=Artifice;

;
'use strict';
// A tournament match owns two fresh bodies and no reference to either real
// inventory. It runs the ordinary spell, defense and status methods.
class Exhibition extends (typeof module==='undefined'?Artifice:require('./artifice.js')){
  constructor(world,a,b,openings=[],study=false){
    super();
    this.openings=openings;
    this.seed=study?12588:(world.seed^Math.imul(world.year,2654435761)^Math.imul(a.uid+b.uid,1597334677))>>>0;
    this.time=0;this.fx=[];this.records={};
    this.power=[world.damage(a,b),world.damage(b,a)];
    this.people=[a,b].map((p,side)=>{
      const c={uid:p.uid,soul:p.soul,name:p.name,side,rank:p.rank,wins:p.wins,root:p.root,hp:100,x:side?8:1,y:0,
        pathArt:p.pathArt,book:p.book,volume:p.volume,lines:p.lines,
        elements:world.rootParts(p).slice(),arts:(p.arts||[]).map(k=>({...k}))};
      // Omitting the loan in a trial leaves the actual equipment bonus in
      // this.power. The source character and the other fighter are untouched.
      if(p.item?.sigil&&openings[side]!=='own')c.item={id:p.item.id,level:p.item.level,type:p.item.type,sigil:{...p.item.sigil}};
      c.spirit=this.canChannel(c)?this.spiritLimit(c):0;
      return c
    });
    this.indexPeople();
    this.frames=[{at:0,actors:this.snapshot()}]
  }
  // Neither surrender, training nor a visual effect may reach the source world.
  dry(x,y){return x>=0&&x<=9&&y===0}
  escapePoint(q,p){return {x:q.x<p.x?0:9,y:0}}
  canFightHuman(){return true}
  defeat(){return true}
  practiceArt(){}
  effect(){}
  damage(p){return this.power[p.side]}
  snapshot(){
    return this.people.map(p=>({hp:Math.max(0,p.hp),spirit:p.spirit,x:p.x,
      ward:p.wardUntil>this.time,mark:!!p.decree,exposed:p.exposedUntil>this.time,stone:this.stoned(p),
      shield:p.rock?.until>this.time?p.rock.hp:0,fire:p.ember?.left||0,ice:p.frostUntil>this.time,
      bound:p.vines?.until>this.time,cooldown:Math.max(0,(p.castAt||0)-this.time)}))
  }
  record(p,kind,trace){
    const actors=this.snapshot(),prev=this.frames[this.frames.length-1].actors;
    const side=p.side,victim=trace?.heal?side:1-side;
    this.frames.push({at:this.time,side,kind,power:trace?.power,detail:trace?.detail,force:trace?.force,seal:trace?.seal,broken:trace?.broken,reaction:this.reaction?.power,spell:trace?.kind,relic:trace?.relic,counter:!!trace?.counter,
      heal:!!trace?.heal,aid:trace?.aid?.name,branch:trace?.branch,actors,
      change:actors[victim].hp-prev[victim].hp,absorbed:Math.max(0,this.absorbed||0)});
    this.absorbed=0;this.reaction=null
  }
  hit(p,q,n,pierce,magic,trueFire,ongoing){
    const shield=q.rock?.until>this.time?q.rock.hp:0;
    const before=q.spellTrace;
    super.hit(p,q,n,pierce,magic,trueFire,ongoing);
    if(q.spellTrace!==before)this.reaction=q.spellTrace;
    this.absorbed=shield-(q.rock?.until>this.time?q.rock.hp:0)
  }
  play(){
    const [a,b]=this.people;
    const first=(a.uid<b.uid?0:1)^(this.seed&1);
    const seen=[false,false];
    // Rolls are keyed by tick and person so choosing a different opening does
    // not reshuffle the opponent's luck or advance the simulation's RNG.
    while(a.hp>0&&b.hp>0&&this.time<180){
      const start=first^(this.time%2);
      this.time++;
      for(const i of [start,1-start]){
        const p=this.people[i],q=this.people[1-i];
        const burn=this.statusStep(p);
        if(burn)this.record(burn,'burn');
        if(p.hp<=0)break;
        const echo=this.resolveDecree(p);
        if(echo)this.record(echo,'echo');
        if(p.hp<=0)break;
        if(this.stoned(p))continue;
        const range=Math.abs(p.x-q.x),opening=seen[i]?null:this.openings[i];
        if((opening!=='wait'||this.time>5)&&this.cast(p,q,range,[],opening)){
          seen[i]=true;this.record(p,'spell',p.spellTrace)
        }else if(range>2.7){
          p.x+=Math.sign(q.x-p.x)*this.combatPace(p,.68)
        }else if((this.time+p.uid)%5===0){
          const roll=(Math.imul(this.seed^Math.imul(p.uid,65537)^Math.imul(this.time,319993),1664525)>>>0)/4294967296;
          this.hit(p,q,this.damage(p)*(.86+roll*.28));this.record(p,'strike')
        }
        if(q.hp<=0)break
      }
    }
    const side=a.hp===b.hp?first:a.hp>b.hp?0:1;
    return {side,turn:Math.ceil(this.time/5),ticks:this.time,frames:this.frames}
  }
}
if(typeof module!=='undefined')module.exports=Exhibition;

;
﻿'use strict';
const borderDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Access to a spring is a temporary right to train and gather, never a second title.
class Disputes extends (typeof module==='undefined'?Artifice:require('./artifice.js')){
  tenant(v){
    const c=v.lease;
    return c&&c.owner===v.owner&&this.year<c.until&&!this.sect(c.team)?.ruin&&
      !this.enemyCountries(c.team,v.owner)&&this.relation(c.team,v.owner)!=='交战'?c.team:0
  }
  access(v,id){return !!id&&(id===v.owner||!!v.lease&&id===this.tenant(v))}
  resentment(s,t){
    const a=s?.injuries?.[t?.id];
    return a?Math.max(0,a.amount-Math.floor((this.year-a.year)/6)):0
  }
  offense(s,t,amount,cause){
    if(!s||!t||s===t||s.ruin||t.ruin)return;
    const n=Math.min(9,this.resentment(s,t)+amount);
    if(n>0)(s.injuries??={})[t.id]={amount:n,year:this.year,cause};
    else if(s.injuries)delete s.injuries[t.id]
  }
  kill(p,q){
    const victim=this.sect(q.team),slayer=this.sect(p.team);
    if(victim&&slayer&&victim!==slayer){
      const cost=q.uid===victim.chief?5:this.relation(q.team,p.team)==='交战'?1:3;
      this.offense(victim,slayer,cost,slayer.name+'门人击杀'+q.name)
    }
    super.kill(p,q)
  }
  ruin(s,winner){
    if(s.ruin)return;
    for(const v of this.springs)if(v.lease&&(v.owner===s.id||v.lease.team===s.id))delete v.lease;
    for(const t of this.sects)if(t.injuries)delete t.injuries[s.id];
    delete s.injuries;delete s.boundaryAfter;
    super.ruin(s,winner)
  }
  signTerms(loser,winner,tribute,signer,capitulation=false){
    const terms=super.signTerms(loser,winner,tribute,signer,capitulation);
    if(terms){
      this.offense(loser,winner,-5,'战后议和');this.offense(winner,loser,-5,'战后议和')
    }
    return terms
  }
  borderYear(){
    for(const v of this.springs)if(v.lease&&!this.tenant(v))delete v.lease;
    if(this.year%2||this.year<12)return;
    const closed=new Set(),reserved=new Set();
    for(const p of this.people)if(p.job?.border){
      closed.add(p.team);reserved.add(p.job.spring)
    }
    if(reserved.size>=2)return;
    const teams=this.sects.filter(s=>!s.ruin&&!closed.has(s.id)&&!(s.safeUntil>this.year)&&
      !this.sects.some(t=>this.relation(s.id,t.id)==='交战'));
    // A village may supply timber and medicine while its patron still has no place to cultivate.
    const claims=teams.filter(s=>!(s.boundaryAfter>this.year)&&!this.springs.some(v=>!v.dormant&&this.access(v,s.id))&&
      this.people.filter(p=>p.team===s.id&&p.rank>=1&&p.hp>0).length>=4);
    for(const s of claims.sort((a,b)=>(a.boundaryAfter||0)-(b.boundaryAfter||0))){
      const cost=v=>borderDistance(s,v)+this.resentment(s,this.sect(v.owner))*2;
      const near=this.springs.filter((v,i)=>!v.dormant&&v.owner&&v.owner!==s.id&&!v.lease&&!reserved.has(i)&&teams.includes(this.sect(v.owner))&&
        borderDistance(s,v)<114&&this.relation(s.id,v.owner)!=='停战')
        .sort((v,a)=>cost(v)-cost(a));
      for(const v of near)if(this.openBorder(s,v))return
    }
  }
  openBorder(s,v){
    const t=this.sect(v.owner),spring=this.springs.indexOf(v);
    if(!t||t===s||s.ruin||t.ruin||this.tenant(v)||spring===-1||this.enemyCountries(s.id,t.id)||
      ['交战','停战'].includes(this.relation(s.id,t.id)))return false;
    const p=this.messenger(s,v),q=this.messenger(t,v);
    if(!p||!q||!this.reachable(p,s))return false;
    const post=(who,dx)=>{
      const a=this.near(v.x+dx,v.y+4,3);
      return a&&this.reachable(who,a)?a:v
    };
    const guest=post(p,-3),host=post(q,3),until=this.time+336;
    this.schedule(p,'回山取礼',s,{border:q.uid,foreign:t.id,pickup:true,request:true,spring,
      postX:guest.x,postY:guest.y,until});
    this.schedule(q,'赴灵脉划界',{...host,name:'界碑'},{border:p.uid,foreign:s.id,spring,until});
    s.boundaryAfter=this.year+14;
    this.courtNews('求借灵脉',p,s.name+'缺少修炼之地，遣'+p.name+'与'+t.name+'商议借脉');return true
  }
  borderWork(p,j){
    const s=this.sect(j.team),t=this.sect(j.foreign),v=this.springs[j.spring],q=this.person(j.border);
    const cancel=()=>{this.recallCourier(p);return !!p.job};
    if(!s||!t||s.ruin||t.ruin||s.id!==p.team||!v||this.tenant(v)||this.enemyCountries(s.id,t.id)||q?.job?.border!==p.uid||
      q.team!==t.id||this.time>=j.until||v.owner!==(j.request?t.id:s.id)||!this.reachable(p,j)||
      ['交战','停战'].includes(this.relation(s.id,t.id)))return cancel();
    p.action=j.social;
    if(borderDistance(p,j)>1.8){this.go(p,j,p.rank>=3?1.4:.96,true);return true}
    if(j.pickup){
      const price=this.quote(s);
      if(price){s[price.key]-=price.n;j.cargo=price}
      Object.assign(j,{pickup:false,x:j.postX,y:j.postY,name:'界碑',social:price?'携礼借脉':'空手借脉'});
      p.action=j.social;return true
    }
    p.action='界碑议事';p.left=!j.request;
    if(!j.request||q.action!=='界碑议事'||borderDistance(q,q.job)>2)return true;
    if((j.wait=(j.wait||0)+1)<22)return true;
    this.settleBorder(p,q,s,t,v);return true
  }
  settleBorder(p,q,s,t,v){
    const j=p.job,price=j.cargo,ally=this.relation(s.id,t.id)==='结盟';
    const leader=this.person(s.chief),ruler=this.person(t.chief);
    const bond=p.friend===q.uid||p.master===q.uid||q.master===p.uid||p.benefactor===q.uid||q.benefactor===p.uid;
    const anger=this.resentment(s,t)+this.resentment(t,s);
    const surplus=this.springs.filter(a=>a.owner===t.id).length>1;
    const trust=.30+(price?.26:0)+(surplus?.16:0)+(bond?.42:0)+(p===this.officer(s,'envoy')?.08:0)-
      (ruler?.nature===2?.18:0)-(this.ageId===2?.15:0)-anger*.065;
    const agree=ally||this.choice(p.uid,q.uid,108)<trust;
    if(agree){
      const duration=price||ally?14:8;
      v.lease={team:s.id,owner:t.id,until:this.year+duration};
      this.credit(p,2);this.credit(q);
      this.offense(s,t,-4,'共用灵脉');this.offense(t,s,-4,'共用灵脉');
      this.courtNews('共用灵脉',p,t.name+'允许'+s.name+'在此采药修炼'+duration+'年'+(price?'，收下'+price.n+this.supplyName(price.key):''));
      if(price){
        // The host must take the gift all the way back to its own store.
        this.schedule(q,'携礼返库',t,{returnCargo:true,cargo:price,until:this.time+260});
        delete j.cargo
      }else this.endJob(q);
      this.endJob(p);this.effect(v,'共脉');return
    }
    this.offense(s,t,3,'被拒于灵脉之外');
    const angered=anger>=2||leader?.nature===2||leader?.nature===4||this.ageId===2||
      this.choice(s.id,t.id,296)<.36;
    if(angered&&!(s.safeUntil>this.year||t.safeUntil>this.year))this.pact(s,t,'交战',11,false,this.kingdoms?{spring:j.spring}:undefined);
    if(this.relation(s.id,t.id)==='交战'){
      s.ties[t.id].spring=t.ties[s.id].spring=j.spring;
      this.grudge(p,q,'灵脉借用遭拒');
      this.courtNews('争脉开战',p,t.name+'拒绝借脉，'+s.name+'召集门人争夺此地');
      this.effect(v,'争脉')
    }else this.courtNews('借脉受拒',p,t.name+'拒绝借出灵脉，'+p.name+'无功而返');
    this.endJob(q);this.recallCourier(p)
  }
  springTaken(v,old,p){
    const a=this.sect(old),b=this.sect(v.owner);
    delete v.lease;
    if(!a||!b||a===b)return;
    this.offense(a,b,3,'灵脉易主');
    if(a.ties[b.id]?.spring===this.springs.indexOf(v)&&this.relation(old,b.id)==='交战'){
      this.count('争脉得胜');this.signTerms(a,b,false,p)
    }
  }
  planLife(){this.borderYear();super.planLife()}
  work(p){if(p.job.border)return this.borderWork(p,p.job);return super.work(p)}
}
if(typeof module!=='undefined')module.exports=Disputes;


;
﻿'use strict';
// A campaign lives on the marching characters. No synthetic units or detached troop counts.
const columnRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class WarParty extends (typeof module==='undefined'?Disputes:require('./disputes.js')){
  frontParty(head){
    if(!head?.job?.front||head.job.front!==head.uid)return [];
    return (head.job.party||[]).map(id=>this.person(id)).filter(p=>p?.job?.front===head.uid&&(head.job.nation?this.countryOf(p)===head.job.nation:p.team===head.team))
  }
  frontPost(p,a,dx,dy){
    const point=this.near(a.x+dx,a.y+dy,3);
    const spot=point&&this.reachable(p,point)?point:a;
    return {x:spot.x,y:spot.y,name:a.name||'灵脉'}
  }
  muster(s,t){
    if(!s||!t||s.ruin||t.ruin||s.sortieAfter>this.year)return false;
    const court=this.frontTarget(s,t);
    if(!court||this.relation(court.id,t.id)!=='交战')return false;
    const tie=court.ties[t.id];
    if(tie.borderOnly&&court!==s)return false;
    const v=this.springs[tie.spring],target=v||t;
    const members=this.people.filter(p=>p.team===s.id&&p.hp>0&&!p.ascended);
    if(members.length<7||members.some(p=>p.job?.front||p.job?.talk))return false;
    const reserve=this.officer(s,'warden'),deputy=this.officer(s,'deputy');
    const ready=members.filter(p=>!p.job&&!p.mole&&p!==reserve&&p.uid!==s.chief&&p.age>=16&&p.rank>=1&&
      p.hp>=63&&this.canServe(p,court,t)&&this.reachable(p,s)&&this.reachable(p,target)&&columnRange(p,s)<75);
    const lead=ready.includes(deputy)?deputy:ready.filter(p=>p.rank>=2)
      .sort((a,b)=>b.rank-a.rank||b.wins-a.wins||(b.service||0)-(a.service||0))[0];
    if(!lead||ready.length<3)return false;
    const order=q=>(q.master===lead.uid||q.friend===lead.uid?3:0)+q.rank+(q.sideWith===lead.uid?2:0)-columnRange(q,s)/12;
    const party=[lead,...ready.filter(q=>q!==lead).sort((a,b)=>order(b)-order(a))].slice(0,Math.min(6,2+Math.floor(members.length/7)));
    const until=this.time+100;
    const busy=this.people.filter(p=>p.job?.by===s.id||p.job?.studyScroll===s.id).map(p=>p.job);
    const ground=this.openGround(s,[[0,15],[-6,15],[7,15],[0,-15],[-16,4],[16,4]],busy,true);
    for(const [i,p] of party.entries()){
      const dx=i?(i%2?1:-1)*Math.ceil(i/2)*5:0;
      const post=this.frontPost(p,ground,dx,i?-1:2);post.name=s.name+'校场';
      this.schedule(p,'山前点兵',post,{front:lead.uid,nation:court.folk?court.id:undefined,foreign:t.id,station:i,rally:true,until})
    }
    lead.job.party=party.map(q=>q.uid);
    s.sortieAfter=this.year+4;
    this.courtNews('点兵',lead,s.name+'命'+lead.name+'点兵，准备'+(v?'争夺灵脉':'进攻'+t.name));
    return true
  }
  warParties(){
    for(const s of this.sects){
      if(s.ruin||s.sortieAfter>this.year||s.fort<42)continue;
      const targets=this.sects.filter(t=>!t.ruin&&this.relation(this.frontTarget(s,t)?.id,t.id)==='交战');
      if(!targets.length)continue;
      const priority=t=>columnRange(s,t)-(this.frontTarget(s,t).ties[t.id].spring!=null?170:0)-
        (t.breachUntil>this.time?90:0)-this.resentment(s,t)*5;
      for(const t of targets.sort((a,b)=>priority(a)-priority(b)))if(this.muster(s,t))break
    }
  }
  marchOrder(lead,team,s,t){
    const court=this.frontTarget(s,t),spring=court.ties[t.id].spring,v=this.springs[spring],destination=v||t;
    const directX=destination.x-s.x,directY=destination.y-s.y,length=Math.max(1,Math.hypot(directX,directY));
    const dx=directX/length,dy=directY/length;
    const old=this.frontParty(lead);
    for(const p of old)if(!team.includes(p))this.endJob(p);
    for(const [i,p] of team.entries()){
      const side=i?(i%2?1:-1)*Math.ceil(i/2)*3.2:0,depth=i?Math.ceil(i/2)*2.5:0;
      const point=this.frontPost(p,destination,-side*dy-depth*dx,side*dx-depth*dy);
      this.schedule(p,v?'结队争脉':'列阵出征',point,{front:lead.uid,nation:court.folk?court.id:undefined,foreign:t.id,station:i,
        dx:-side*dy-depth*dx,dy:side*dx-depth*dy,spring:v?spring:undefined,
        until:this.time+Math.ceil(length*1.6)+120})
    }
    lead.job.party=team.map(p=>p.uid);
    // Draw and return supplies at the carrier's actual home storehouse.
    const carrier=team[team.length-1],store=this.sect(carrier.team);
    const stock=store.food>=team.length*2?{key:'food',n:team.length*2}:store.herbs>=team.length?{key:'herbs',n:team.length}:null;
    if(stock){
      store[stock.key]-=stock.n;
      carrier.job.cargo=stock;carrier.job.social='随军运粮';
      this.count('随军携粮')
    }
    if(this.officer(s,'deputy')===lead)this.count('副掌领兵');
    this.courtNews('结阵出征',lead,lead.name+'领'+team.length+'人出征'+(v?'争脉':t.name)+
      (stock?'，带上'+stock.n+this.supplyName(stock.key):'，轻装上阵'))
  }
  fieldRations(p,j){
    if(!this.frontOrder(p,j))return;
    const team=this.frontParty(this.person(j.front));
    if(team.some(q=>columnRange(q,p)<13&&(q.hp<75||!q.spirit&&this.canChannel(q))))this.feedColumn(p,team)
  }
  feedColumn(p,team){
    const stock=p.job.cargo;
    if(!stock)return;
    const near=team.filter(q=>q.hp>0&&columnRange(p,q)<13);
    if(near.length<2)return;
    if(!near.some(q=>q.hp<100||this.canChannel(q)&&(q.spirit||0)<this.spiritLimit(q)))return;
    for(const q of near){
      q.hp=Math.min(100,q.hp+(stock.key==='food'?13:8));
      if(this.canChannel(q))q.spirit=Math.min(this.spiritLimit(q),(q.spirit||0)+(stock.key==='herbs'?2:1))
    }
    delete p.job.cargo;p.job.social='随队出征';this.credit(p);
    this.courtNews('阵前补给',p,p.name+'向身边'+near.length+'名同袍分发'+stock.n+this.supplyName(stock.key));this.effect(p,'补给')
  }
  leaveFront(p){
    const j=p.job,s=this.sect(p.team);
    if(j.cargo){this.recallCourier(p);return}
    this.endJob(p);
    if(s&&!s.ruin&&this.reachable(p,s)&&columnRange(p,s)>9)
      this.schedule(p,(p.hp<35?'负伤归':'收兵回')+(s.folk?'城':'山'),s,{homeward:true,until:this.time+260})
  }
  frontWork(p,j){
    const lead=this.person(j.front),s=this.sect(j.team),t=this.sect(j.foreign);
    if(p.team!==j.team||lead?.job?.front!==j.front||(!j.nation&&lead.team!==p.team)||!s||!t||s.ruin||t.ruin||
      !this.frontOrder(p,j)||!this.reachable(p,j)||this.time>=j.until||
      (j.spring!=null&&this.springs[j.spring]?.owner!==s.id&&this.springs[j.spring]?.owner!==t.id)){
      this.leaveFront(p);return !!p.job
    }
    if(j.rally){
      p.action=j.social;
      if(columnRange(p,j)>1.8){this.go(p,j,p.rank>=3?1.38:.95,true);return true}
      p.action='山前列队';
      if(p!==lead)return true;
      const party=this.frontParty(lead);
      if(party.length<3){this.leaveFront(p);return true}
      const present=party.filter(q=>q.action==='山前列队'&&columnRange(q,q.job)<2);
      if(present.length>=3&&(j.wait=(j.wait||0)+1)>=12&&(present.length===party.length||j.wait>=28))
        this.marchOrder(lead,present,s,t);
      return true
    }
    const d=columnRange(p,j);
    if(j.cargo&&d<21)this.feedColumn(p,this.frontParty(lead));
    if(p===lead){
      const party=this.frontParty(p);
      if(party.length<2&&d>12){this.leaveFront(p);return true}
      if(d>12&&party.some(q=>columnRange(p,q)>15)&&(j.regroup=(j.regroup||0)+1)<=15){
        p.action='整队待援';return true
      }
    }
    p.action=j.social;
    if(d<=2.5){
      p.action=j.cargo?'守护辎重':j.spring!=null?'列阵护脉':t.folk?'围攻城门':'围攻山门';
      if(!j.arrived){j.arrived=this.time;this.credit(p)}
      return true
    }
    if(p===lead||d<12||columnRange(lead,lead.job)<4||columnRange(lead,p)>24){
      this.go(p,j,p===lead?.94:1.24,true);return true
    }
    const spot={x:lead.x+j.dx,y:lead.y+j.dy},beforeX=p.x,beforeY=p.y;
    if(columnRange(p,spot)<.8)return true;
    this.go(p,spot,1.27);
    if(beforeX===p.x&&beforeY===p.y)this.go(p,j,1.05,true);
    return true
  }
  planLife(){super.planLife();this.warParties()}
  work(p){if(p.job.front)return this.frontWork(p,p.job);return super.work(p)}
}
if(typeof module!=='undefined')module.exports=WarParty;


;
﻿'use strict';
const villageRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Protection extends (typeof module==='undefined'?WarParty:require('./warparty.js')){
  // Villages can call their own graduates home. A guardian who arrives late has no effect.
  responder(home,target){
    const patron=this.sect(home.patron);
    const eligible=this.people.filter(p=>!p.beast&&!p.home&&!p.job&&!p.mole&&p.rank>=1&&p.age>=16&&p.hp>=58&&
      (p.team===patron?.id||p.hometown===home.id&&(!p.team||this.relation(p.team,home.patron)!=='交战'))&&
      p.uid!==this.sect(p.team)?.chief&&villageRange(p,target)<125&&this.reachable(p,target)&&
      !(this.sect(p.team)?.fort<48)&&!(p.wardAfter>this.year));
    const value=p=>(p.hometown===home.id?30:0)+(p.root==='木'||p.root==='土'?6:0)+
      p.rank*5-villageRange(p,target)/(p.rank>=3?1.6:1);
    return eligible.sort((a,b)=>value(b)-value(a))[0]
  }
  callGuardians(c){
    const attacker=this.village(c.from),town=this.village(c.target);
    if(!attacker||!town)return;
    const common=town.patron&&town.patron===attacker.patron;
    for(const side of [town,attacker]){
      const defense=side===town;
      if(!defense&&(common||!attacker.patron||this.relation(attacker.patron,town.patron)!=='交战'&&
          this.choice(c.from,c.target,44)>.4))continue;
      const p=this.responder(side,town);
      if(!p)continue;
      const spot=this.frontPost(p,town,defense?6:-6,4);
      this.schedule(p,common?'下山劝和':defense?'驰援护城':'随军护法',spot,
        {campaign:c.id,homeSide:side.id,defense,until:c.until});
      p.wardAfter=this.year+6;
      this.courtNews('护国出山',p,p.name+(p.hometown===side.id?'念及故乡':'响应'+side.name+'求援')+'，赶赴'+town.name+(common?'劝和':defense?'护城':'护阵'));
      this.villageNews(side,p.name+'应召，前往'+town.name)
    }
  }
  wardTown(p,j){
    const campaign=this.campaigns?.find(c=>c.id===j.campaign),home=this.village(j.homeSide);
    if(!campaign||p.team!==j.team||!home||p.hometown!==home.id&&p.team!==home.patron||
       this.time>=j.until||!this.reachable(p,j)){
      this.leaveFront(p);return !!p.job
    }
    p.action=j.social;
    if(villageRange(p,j)>1.9){this.go(p,j,p.rank>=3?1.52:1.04,true);return true}
    p.action=j.social==='下山劝和'?'竖幡止戈':j.defense?'结阵护城':'军前护阵';
    if(!j.arrived){j.arrived=this.time;this.effect(p,j.defense?'护城':'护军')}
    return true
  }
  garrison(c,attacker,town){
    const present=this.people.filter(p=>p.job?.campaign===c.id&&p.hp>0&&!p.ascended&&p.job.arrived!=null&&
      this.time-p.job.arrived>=4&&villageRange(p,p.job)<=2&&p.team===p.job.team&&
      (p.team===this.village(p.job.homeSide).patron||p.hometown===p.job.homeSide)&&
      ['竖幡止戈','结阵护城','军前护阵'].includes(p.action));
    const guard=present.find(p=>p.job.defense),escort=present.find(p=>!p.job.defense);
    for(const p of present)this.credit(p,2);
    const common=guard&&town.patron&&town.patron===attacker.patron;
    const friends=guard&&escort&&this.relation(guard.team,escort.team)!=='交战'&&
      (guard.friend===escort.uid||guard.mate===escort.uid||guard.master===escort.uid||
        escort.master===guard.uid||guard.benefactor===escort.uid||escort.benefactor===guard.uid);
    if(friends||common&&guard.nature!==2&&this.choice(guard.uid,town.id,141)<.77){
      this.courtNews('两国罢兵',guard,guard.name+(friends?'与故交'+escort.name+'相认':'持同门令符调停')+'，两军在'+town.name+'前停战');
      for(const v of [town,attacker])this.villageNews(v,'经'+guard.name+'调停，两国休兵');
      this.effect(guard,'止戈');return {peace:true}
    }
    if(guard)this.count('仙门护城');
    if(escort)this.count('仙门护军');
    const strength=p=>p?Math.min(5,1+p.rank*.65+(p.pet?1:0)+(p.rock?.until>this.time?.5:0)):0;
    return {guard,escort,attack:strength(escort),defense:strength(guard)}
  }
  careForTown(ward,unit){
    if(!ward||!unit.length)return;
    const healer=ward.spirit>0&&!(ward.castAt>this.time)&&this.castableArts(ward).find(a=>a.kind==='木');
    const patient=unit.slice().sort((a,b)=>a.hp-b.hp)[0];
    if(healer){
      this.spendArt(ward,healer,patient,true);this.practiceArt(ward,healer);
      patient.hp=Math.min(100,patient.hp+16+healer.stage*3);
      this.count('战地救治')
    }
    if(ward.hometown===patient.home||healer){
      this.owed(patient,ward,'国战相助');
      this.story(patient,'国战时承蒙'+ward.name+'相助');
      this.story(ward,'在国战中救护'+patient.name)
    }
  }
  requestRelief(v){
    const s=this.sect(v.patron);
    if(!s||s.ruin||s.food<5||v.aidAfter>this.year||this.people.some(p=>p.job?.relief===v.id))return false;
    const people=this.villagers(v);
    if(!people.length||(!v.shortage&&!(v.recoverUntil>this.year&&v.food<people.length*3)))return false;
    const free=this.people.filter(p=>p.team===s.id&&!p.job&&p.hp>=55&&p.age>=16&&p.rank>=1&&
      p.uid!==s.chief&&this.reachable(p,s)&&this.reachable(p,v));
    const score=p=>villageRange(p,s)-(p.hometown===v.id?50:0)-(p.rank>=3?20:0);
    const helper=free.sort((a,b)=>score(a)-score(b))[0];
    if(!helper)return false;
    this.schedule(helper,'开仓领粮',s,{relief:v.id,until:this.time+248});
    v.aidAfter=this.year+5;
    this.courtNews('下山赈济',helper,s.name+'派'+helper.name+'领粮前往'+v.name+'赈济乡里');return true
  }
  reliefWork(p,j){
    const v=this.village(j.relief),s=this.sect(j.team);
    if(!v||!s||s.ruin||v.patron!==j.team||p.team!==j.team||!this.reachable(p,j)||this.time>=j.until){
      this.recallCourier(p);return !!p.job
    }
    p.action=j.social;
    if(villageRange(p,j)>2.3){this.go(p,j,p.rank>=3?1.45:.94,true);return true}
    if(!j.cargo){
      const n=Math.min(18,s.food,Math.max(0,144-v.food));
      if(n<5||!this.reachable(p,v)){this.endJob(p);return false}
      s.food-=n;
      Object.assign(j,{cargo:{key:'food',n},x:v.x,y:v.y,name:v.name,social:'运粮救荒',until:this.time+240});
      this.count('领赈粮');return true
    }
    p.action='开棚施粥';
    if((j.wait=(j.wait||0)+1)<16)return true;
    const n=Math.min(j.cargo.n,Math.max(0,144-v.food));
    if(n>0){
      v.food+=n;j.cargo.n-=n;this.credit(p,2);
      const people=this.villagers(v);
      if(v.food>=people.length)v.shortage=0;
      for(const a of people)if(villageRange(a,v)<13)a.hp=Math.min(100,a.hp+10);
      const msg=p.name+'向'+v.name+'交付赈粮'+n+'石';
      this.courtNews('赈粮抵村',p,msg);this.villageNews(v,msg);this.effect(p,'赈济')
    }
    if(j.cargo.n)this.recallCourier(p);
    else {delete j.cargo;this.endJob(p)}
    return true
  }
  courtYear(){
    super.courtYear();
    for(const c of this.campaigns)if(!c.summoned){c.summoned=true;this.callGuardians(c)}
    for(const v of this.villages)this.requestRelief(v)
  }
  work(p){
    const j=p.job;
    if(j.campaign)return this.wardTown(p,j);
    if(j.relief)return this.reliefWork(p,j);
    return super.work(p)
  }
}
if(typeof module!=='undefined')module.exports=Protection;


;
﻿'use strict';
const clinicRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// A field hospital is active while a healer has a village assignment. The wounded must return from the front.
class Clinic extends (typeof module==='undefined'?Protection:require('./protection.js')){
  injured(p){return p.home&&p.hp>0&&p.hp<94&&p.woundUntil>this.time}
  localRemedy(v){return v.imports?.灵芝>0||v.special==='灵芝'&&v.stock>0}
  requestMedic(v){
    const patients=this.villagers(v).filter(p=>this.injured(p));
    if(!patients.length||this.people.some(p=>p.job?.clinic===v.id))return false;
    const patron=this.sect(v.patron),local=this.localRemedy(v);
    const options=[];
    for(const p of this.people){
      if(p.beast||p.home||p.job||p.mole||p.age<16||p.rank<1||p.hp<55||p.uid===this.sect(p.team)?.chief)continue;
      const native=p.hometown===v.id;
      if(!(p.team&&p.team===v.patron)&&(!native||this.relation(p.team,v.patron)==='交战'))continue;
      if(!this.reachable(p,v))continue;
      const art=p.spirit>0&&this.castableArts(p).some(a=>a.kind==='木');
      const pickup=!local&&!art;
      if(pickup&&(!patron||patron.ruin||patron.herbs<1||p.team!==v.patron||!this.reachable(p,patron)))continue;
      const route=pickup?clinicRange(p,patron)+clinicRange(patron,v):clinicRange(p,v);
      const eta=route/(p.rank>=3?1.45:.96);
      if(eta+10>Math.max(...patients.map(q=>q.woundUntil))-this.time)continue;
      options.push({p,pickup,cost:eta-(native?38:0)-(art?12:0)})
    }
    const best=options.sort((a,b)=>a.cost-b.cost)[0];
    if(!best)return false;
    const {p,pickup}=best;
    const tent=this.frontPost(p,v,7,6);tent.name=v.name+'药棚';
    this.schedule(p,pickup?'回山取药':'赶赴义诊',pickup?patron:tent,{
      clinic:v.id,tent,pickup,until:this.time+204
    });
    this.courtNews('战后义诊',p,p.name+(p.hometown===v.id?'赶回故乡':'受托前往')+v.name+'，救治负伤乡勇');
    this.villageNews(v,p.name+'正赶来义诊，伤者可往村口药棚');return true
  }
  clinicWork(p,j){
    const v=this.village(j.clinic),s=this.sect(j.team);
    const native=v&&p.hometown===v.id&&this.relation(p.team,v.patron)!=='交战';
    const valid=v&&p.team===j.team&&((p.team&&p.team===v.patron)||native&&!j.cargo&&!j.pickup);
    const wounded=valid&&this.villagers(v).filter(q=>this.injured(q));
    if(!wounded?.length||this.time>=j.until||!this.reachable(p,j)){
      this.recallCourier(p);return !!p.job
    }
    p.action=j.social;
    if(clinicRange(p,j)>1.7){this.go(p,j,p.rank>=3?1.45:.96,true);return true}
    if(j.pickup){
      if(!s||s.ruin||!s.herbs||!this.reachable(p,j.tent)){this.endJob(p);return false}
      const n=Math.min(s.herbs,wounded.length,3);
      s.herbs-=n;
      Object.assign(j,j.tent,{pickup:false,social:'携药下山',cargo:{key:'herbs',n}});
      this.count('领药下山');return true
    }
    j.open=true;
    const q=wounded.filter(h=>h.duty?.clinic===p.uid&&clinicRange(h,p)<=5)
      .sort((a,b)=>a.hp-b.hp||a.uid-b.uid)[0];
    if(!q){p.action='搭棚候诊';j.patient=0;j.wait=0;return true}
    if(j.patient!==q.uid){j.patient=q.uid;j.wait=0}
    const art=p.spirit>0&&this.castableArts(p).find(a=>a.kind==='木');
    if(!j.cargo&&!this.localRemedy(v)&&!art){this.endJob(p);return false}
    p.action=j.cargo||!art?'熬药疗伤':'灵藤疗伤';
    if(++j.wait<12)return true;
    const remedy=j.cargo?'灵草':art?'灵藤引':'灵芝';
    if(j.cargo){
      if(--j.cargo.n===0)delete j.cargo
    }else if(art){
      if(p.castAt>this.time)return true;
      this.spendArt(p,art,q,true);this.practiceArt(p,art)
    }else{
      if(v.imports?.灵芝>0){v.imports.灵芝--;delete v.manifests?.灵芝}else v.stock--;
      this.count('灵芝入药')
    }
    q.hp=Math.min(100,q.hp+36);delete q.woundUntil;q.duty=null;q.action='伤愈还乡';
    this.owed(q,p,'战后疗伤');this.credit(p);
    this.story(q,'在'+v.name+'药棚得到'+p.name+'救治');
    const msg=p.name+'用'+remedy+'治好'+q.name+'的战伤';
    this.courtNews('伤愈还乡',p,msg);this.villageNews(v,msg);this.effect(q,'痊愈');
    j.patient=0;j.wait=0;return true
  }
  villageStep(p){
    if(p.woundUntil){
      if(!this.injured(p)){
        delete p.woundUntil;if(p.duty?.clinic)p.duty=null
      }else if(!p.duty||p.duty.clinic||p.duty.work&&!p.duty.returning){
        const medic=this.people.find(h=>h.job?.clinic===p.home&&h.hp>0);
        if(medic){
          const tent=medic.job.tent;
          if(this.reachable(p,tent)){
            if(p.duty?.clinic!==medic.uid)p.duty={clinic:medic.uid};
            if(clinicRange(p,tent)>2.6){p.action='前往药棚';this.go(p,tent,.8,true)}
            else p.action=medic.job.patient===p.uid?'接受医治':'药棚候诊';
            return
          }
        }
        if(p.duty?.clinic)p.duty=null
      }
    }
    return super.villageStep(p)
  }
  courtYear(){
    super.courtYear();
    for(const v of this.villages)if(v.recoverUntil+6>this.year)this.requestMedic(v)
  }
  work(p){
    if(p.job.clinic)return this.clinicWork(p,p.job);
    return super.work(p)
  }
}
if(typeof module!=='undefined')module.exports=Clinic;


;
﻿'use strict';
const favorRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Keep several personal reasons for acting, even if a later incident changes the current enemy.
class Favors extends (typeof module==='undefined'?Clinic:require('./clinic.js')){
  feeling(p,id){
    const entry=p?.deeds?.find(e=>e.id===id);
    if(!entry)return 0;
    return Math.sign(entry.value)*Math.max(0,Math.abs(entry.value)-Math.floor((this.year-entry.year)/12))
  }
  rememberDeed(p,q,delta,reason){
    if(!p||!q||p===q||q.beast||p.beast)return;
    const value=Math.max(-8,Math.min(8,this.feeling(p,q.uid)+delta));
    const list=(p.deeds||[]).filter(e=>e.id!==q.uid&&this.feeling(p,e.id));
    if(value)list.push({id:q.uid,name:q.name,year:this.year,value,reason});
    p.deeds=list.sort((a,b)=>Math.abs(b.value)-Math.abs(a.value)||b.year-a.year).slice(0,6)
  }
  owed(p,q,reason){
    if(!p||!q||p===q||p.beast||q.beast)return;
    p.benefactor=q.uid;p.benefactorName=q.name;
    this.rememberDeed(p,q,5,reason);
    if(p.enemy===q.uid&&this.feeling(p,q.uid)>=0){
      p.enemy=0;p.enemyName=p.cause=null;this.report('以德解怨',p,p.name+'受'+q.name+'搭救，放下旧怨')
    }
  }
  grudge(p,q,why){
    super.grudge(p,q,why);this.rememberDeed(p,q,why.includes('遇害')?-6:-3,why)
  }
  clearDebt(p,q){
    if(p.deeds)p.deeds=p.deeds.filter(e=>e.id!==q.uid)
  }
  kinship(p,q){
    return p.mate===q.uid||p.friend===q.uid||p.master===q.uid||q.master===p.uid||
      p.parent===q.uid||q.parent===p.uid||p.second===q.uid||q.second===p.uid||p.bonded===q.uid||q.bonded===p.uid
  }
  favorYear(){
    let available=3-this.people.filter(p=>p.job?.repay).length;
    for(const p of this.people){
      if(p.beast||p.hp<=0||!p.deeds?.length||p.job?.captive)continue;
      if(p.enemy&&!this.person(p.enemy)){
        let worst=-2,other;
        for(const e of p.deeds){
          const value=this.feeling(p,e.id);
          if(value>=worst||!this.person(e.id))continue;
          worst=value;other=e
        }
        if(other){p.enemy=other.id;p.enemyName=other.name;p.cause=other.reason}
      }
      if(available<=0||p.job||p.home||p.age<16||p.hp<60||p.material<2||p.repayAfter>this.year||
        this.year%3!==p.uid%3)continue;
      for(const e of p.deeds){
        if(this.feeling(p,e.id)<4)continue;
        const q=this.person(e.id);
        if(!q||q.job?.captive||q.job?.aboard||q.home||q.enemy===p.uid||p.enemy===q.uid||
          favorRange(p,q)>70||!this.reachable(p,q)||this.relation(p.team,q.team)==='交战')continue;
        p.repayAfter=this.year+6;
        this.schedule(p,'携材报恩',q,{repay:q.uid,until:this.time+144});available--;break
      }
    }
  }
  repay(p,j){
    const q=this.person(j.repay);
    if(!q||q.job?.captive||q.job?.aboard||p.team!==j.team||p.material<2||this.relation(p.team,q.team)==='交战'||
       p.enemy===q.uid||q.enemy===p.uid||this.time>=j.until||!this.reachable(p,q)){
      this.endJob(p);return false
    }
    p.action='携材报恩';j.x=q.x;j.y=q.y;
    if(favorRange(p,q)>3){this.go(p,q,p.rank>=3?1.58:1.07,true);return true}
    p.action='当面谢恩';
    if((j.wait=(j.wait||0)+1)<6)return true;
    p.material-=2;q.material+=2;
    this.repayBond(p,q);
    this.endJob(p);this.story(q,p.name+'专程送来两份灵材答谢');
    this.report('知恩图报',p,p.name+'给'+q.name+'送去两份灵材，答谢当年援手');
    this.effect(p,'谢恩');return true
  }
  // A farm or fishing trip may spare two units from the carried harvest before it enters storage.
  canThank(p,q,v){
    if(!q||q.hp<=0||q.ascended||q.beast||q.job?.captive||q.job?.aboard||p.enemy===q.uid||q.enemy===p.uid||
       q.meal?.until>this.time||this.feeling(p,q.uid)<4||!this.reachable(p,q))return false;
    const to=this.village(q.home);
    return !(to&&this.opposed(v,to))&&this.relation(v.patron,to?.patron||q.team)!=='交战'
  }
  saveHarvest(p,v,d){
    if(!p.deeds?.length||p.age<16||p.hp<68||this.injured(p)||p.repayAfter>this.year||v.shortage||
       v.policy==='休养'||v.food<2*this.villagers(v).length||d.food<2)return;
    for(const e of p.deeds){
      if(e.year>=this.year||this.feeling(p,e.id)<4)continue;
      const q=this.person(e.id);
      if(!q||favorRange(p,q)>74||!this.canThank(p,q,v))continue;
      if(this.people.some(h=>h.duty?.thank&&(h.home===p.home||h.duty.thank===q.uid)))continue;
      d.food-=2;p.repayAfter=this.year+3;
      this.story(p,'记着'+q.name+'的'+e.reason+'，从收成里留了两份干粮');
      this.count('备粮谢恩');
      return {trip:'提篮报恩',thank:q.uid,parcel:2,until:this.time+152}
    }
  }
  thanksStep(p,d){
    const q=this.person(d.thank),v=this.village(p.home);
    if(!d.returning&&(this.time>=d.until||!this.canThank(p,q,v))){
      d.returning=true;d.wait=0
    }
    if(d.returning){
      p.action='退礼还粮';
      if(favorRange(p,v)>2){this.go(p,v,.88,true);return}
      v.food=Math.min(144,v.food+d.parcel);p.duty=null;this.count('退礼还粮');return
    }
    if(favorRange(p,q)>3){
      p.action='提篮报恩';d.wait=0;this.go(p,q,.99,true);return
    }
    p.action='当面谢恩';
    if((d.wait=(d.wait||0)+1)<6)return;
    q.meal={from:p.uid,name:p.name,until:this.time+16*8};
    p.duty={empty:true};p.repayAfter=this.year+6;
    this.repayBond(p,q);
    this.story(q,p.name+'送来一包干粮，留作受伤时补给');
    this.report('乡里报恩',p,p.name+'把自家收成做成干粮，亲手交给'+q.name);
    this.effect(p,'谢恩')
  }
  repayBond(p,q){
    this.rememberDeed(p,q,-3,'已还恩情');this.rememberDeed(q,p,2,'收下谢礼');
    if(!p.friend&&!q.friend){p.friend=q.uid;q.friend=p.uid;this.count('结交')}
  }
  eatMeal(p){
    if(p.meal.until<=this.time){delete p.meal;return}
    if(p.hp>62&&(!this.canChannel(p)||p.spirit))return;
    const from=p.meal.name;delete p.meal;
    p.hp=Math.min(100,p.hp+18);
    if(this.canChannel(p))p.spirit=Math.min(this.spiritLimit(p),(p.spirit||0)+1);
    this.story(p,'靠'+from+'赠的干粮恢复体力');this.count('食用谢礼');this.effect(p,'补给')
  }
  tripTarget(p){
    if(p.duty?.thank)return p.duty.returning?this.village(p.home):this.person(p.duty.thank);
    return super.tripTarget(p)
  }
  villageStep(p){
    if(p.duty?.thank)return this.thanksStep(p,p.duty);
    return super.villageStep(p)
  }
  lostGoods(p){
    if(p.duty?.thank&&p.duty.parcel){this.count('谢礼失落');p.duty.parcel=0}
    super.lostGoods(p)
  }
  // Only the defeated fighter's actual kin, teacher, friend or debtor can intervene.
  // The third party must see the blow and be able to leave their present post.
  lifeTie(h,q){
    if(h.enemy===q.uid||this.feeling(h,q.uid)<0)return;
    if(this.feeling(h,q.uid)>=4)return '恩人';
    if(q.enemy===h.uid||this.feeling(q,h.uid)<0||q.mercyAfter>this.year)return;
    if(h.mate===q.uid)return '道侣';
    if(h.friend===q.uid)return '挚友';
    if(h.master===q.uid)return '师父';
    if(q.master===h.uid)return '弟子';
    if(h.parent===q.uid||h.second===q.uid)return '至亲';
    if(q.parent===h.uid||q.second===h.uid)return '孩子';
    if(h.bonded===q.uid||q.bonded===h.uid)return '旧伴'
  }
  intercessor(p,q){
    let best,distance=8;
    for(const h of this.people){
      if(h===p||h.team!==p.team||h.hp<55||!h.rank||h.age<16||h.ascended||h.safePass>this.time||
        h.job&&(!h.job.front||h.job.front===h.uid||h.job.cargo||h.job.rally))continue;
      const d=favorRange(h,q);
      if(d>distance||!this.lifeTie(h,q)||!this.reachable(h,q))continue;
      best=h;distance=d
    }
    return best
  }
  defeat(p,q){
    if(!p.team||!q.team||p.team===q.team||p.enemy===q.uid||q.job?.captive||
       this.relation(p.team,q.team)!=='交战')return super.defeat(p,q);
    const v=this.sect(q.team);
    if(!v||v.ruin||!this.reachable(q,v))return super.defeat(p,q);
    const h=this.lifeTie(p,q)?p:this.intercessor(p,q);
    if(!h)return super.defeat(p,q);
    const link=this.lifeTie(h,q),debt=this.feeling(h,q.uid)>=4;
    const reason=debt?'念及'+q.name+'当年'+h.deeds.find(e=>e.id===q.uid).reason:'认出'+link+q.name;
    if(q.job)this.endJob(q);
    this.clearDebt(h,q);this.owed(q,h,'阵前留命');
    q.hp=18;q.safePass=this.time+40;q.mercyAfter=this.year+10;
    this.schedule(q,'受恩撤离',v,{homeward:true,sparedBy:h.uid,until:this.time+180});
    if(h===p){
      this.story(q,'落败时'+p.name+'收招，放我归山');
      this.report('阵前留命',h,h.name+reason+'，收招放人')
    }else{
      if(h.job)this.endJob(h);
      h.hp-=18;h.safePass=this.time+21;
      this.schedule(h,'拦剑救人',q,{shieldMate:q.uid,foreign:q.team,attacker:p.uid,link,
        startX:q.x,startY:q.y,until:this.time+22});
      q.job.aidUntil=this.time+8;
      this.story(q,h.name+'替我挡下了'+p.name+'的致命一击');
      this.story(p,h.name+'突然出手，救下敌营的'+q.name);
      this.report('阵前留命',h,h.name+reason+'，替其挡下同门'+p.name+'的一剑');
      this.effect(h,'挡剑');this.count('拦剑救人');
      if(!p.proof&&!this.kinship(h,p)&&(p.enemy===h.uid||p.jealousOf===h.uid||
          p.sideWith&&h.sideWith&&p.sideWith!==h.sideWith)){
        p.proof={scheme:'阵前私护敌手',id:h.uid,name:h.name,until:this.year+14};p.intrigueAfter=this.year+1;
        this.chroniclePlot('掌握把柄',p,p.name+'记下'+h.name+'放走敌修'+q.name+'的证据')
      }
    }
    this.effect(q,'留手');return true
  }
  shieldWork(h,j){
    const q=this.person(j.shieldMate);
    if(h.team!==j.team||!q||q.team!==j.foreign||q.job?.sparedBy!==h.uid||h.hp<24||
       this.time>=j.until||!this.reachable(h,q)||h.enemy===q.uid||q.enemy===h.uid){
      this.endJob(h);return false
    }
    const d=favorRange(h,q);
    j.x=q.x;j.y=q.y;
    if(j.met&&d<=4.5&&Math.hypot(q.x-j.startX,q.y-j.startY)>10){
      this.endJob(h);this.report('护送出阵',h,h.name+'护着'+q.name+'离开战圈，折身归队');
      return true
    }
    if(d>3){
      h.action=j.met?'护送撤离':'赶去接应';this.go(h,q,h.rank>=3?1.68:1.15,true);return true
    }
    if(!j.met){j.met=true;delete q.job.aidUntil;this.effect(q,'护军')}
    h.action='护送撤离';h.left=q.x<h.x;return true
  }
  planCare(q){
    const cell=q.job;
    if(!cell?.jailed||cell.caredBy||q.hp>=45||cell.careAfter>this.time||this.time-cell.jailed>=80)return;
    const s=this.sect(cell.by);
    if(!s||s.ruin||s.herbs<1||this.people.some(p=>p.job?.care===q.uid||p.job?.care&&p.team===s.id))return;
    const healer=p=>p.team===s.id&&p.rank&&p.age>=16&&p.hp>55&&!p.job&&!p.mole&&p.uid!==s.chief&&
      p.enemy!==q.uid&&this.feeling(p,q.uid)>=0&&this.reachable(p,s)&&this.reachable(p,q)&&favorRange(p,s)<45&&
      (p.root==='木'||p.uid===s.alchemist||p.nature===1||p.uid===cell.keeper||this.kinship(p,q));
    const cost=p=>favorRange(p,s)-(p.uid===cell.keeper?12:0)-(p.uid===s.alchemist?8:0);
    const p=this.people.filter(healer).sort((a,b)=>cost(a)-cost(b))[0];
    if(!p)return;
    cell.careAfter=this.time+90;
    this.schedule(p,'为俘领药',s,{care:q.uid,caught:cell.caught,foreign:cell.from,until:this.time+104});
    this.story(p,'见'+q.name+'伤重，回库取药探视');this.count('为俘领药');return p
  }
  careWork(p,j){
    const q=this.person(j.care),cell=q?.job,s=this.sect(j.team);
    if(!cell?.jailed||cell.caught!==j.caught||cell.caredBy||q.hp>=45||!s||s.ruin||cell.by!==p.team||
       p.team!==j.team||p.enemy===q.uid||this.time>=j.until||!this.reachable(p,j)){
      this.recallCourier(p);return !!p.job
    }
    p.action=j.social;
    if(favorRange(p,j)>2.5){this.go(p,j,p.rank>=3?1.45:1.02,true);return true}
    if(!j.cargo){
      if(s.herbs<1||!this.reachable(p,q)){this.endJob(p);return false}
      s.herbs--;
      Object.assign(j,{x:q.x,y:q.y,name:q.name,social:'探监送药',cargo:{key:'herbs',n:1}});return true
    }
    if(favorRange(p,q)>3){j.x=q.x;j.y=q.y;return true}
    p.action='包扎俘伤';
    if((j.wait=(j.wait||0)+1)<10)return true;
    delete j.cargo;this.endJob(p);cell.caredBy=p.uid;q.hp=Math.min(100,q.hp+38);
    this.owed(q,p,'囚中送药');this.story(q,'身陷囚舍，幸得'+p.name+'拿来灵草疗伤');
    this.courtNews('囚中送药',p,p.name+'给敌俘'+q.name+'疗伤，两人从此有了交情');
    this.effect(q,'痊愈');
    const t=this.sect(cell.from);
    if(this.relation(s.id,t.id)==='交战'&&this.year>s.ties[t.id].since&&this.feeling(q,p.uid)>=4&&
       !this.appeal(s,t)&&this.reachable(p,s)&&!this.people.some(h=>h.job?.petition&&h.team===s.id&&h.job.foreign===t.id)){
      this.schedule(p,'携书请和',s,{petition:q.uid,caught:cell.caught,foreign:t.id,since:s.ties[t.id].since,until:this.time+82});
      this.story(q,'托'+p.name+'将止战书带往山门');this.count('囚中托书')
    }
    return true
  }
  petitionWork(p,j){
    const q=this.person(j.petition),s=this.sect(j.team),t=this.sect(j.foreign);
    if(!q||!s||!t||p.team!==s.id||this.time>=j.until||!this.reachable(p,s)||
       this.relation(s.id,t.id)!=='交战'||s.ties[t.id].since!==j.since||this.feeling(q,p.uid)<4||
       q.team!==t.id&&!(q.job?.from===t.id&&q.job.by===s.id&&(j.caught==null||j.caught===q.job.caught))){
      this.story(p,'未及呈上止战书，形势已有变');this.endJob(p);return false
    }
    p.action=j.social;
    if(favorRange(p,s)>2){this.go(p,s,p.rank>=3?1.5:1.08,true);return true}
    p.action='呈递和书';
    if((j.wait=(j.wait||0)+1)<6)return true;
    this.endJob(p);
    if(this.appeal(s,t))return true;
    const letter={healer:p.uid,debtor:q.uid,until:this.time+16*8};
    s.ties[t.id].plea=letter;
    // The court can still deal with a delivered letter when a war lapses.
    // Keep the case in this particular cell, never on the person's next life.
    if(q.job?.jailed)q.job.letter={healer:p.uid,until:letter.until,since:j.since};
    this.courtNews('递书请和',p,p.name+'带回'+q.name+'的止战书，劝两宗从轻议和');
    this.effect(p,'止戈');this.offer(s,t);return true
  }
  appeal(s,t){
    for(const m of [s.ties[t.id]?.plea,t.ties[s.id]?.plea]){
      if(!m||this.time>=m.until)continue;
      const p=this.person(m.healer),q=this.person(m.debtor);
      if(!p||!q||p.hp<=0||q.hp<=0||p.enemy===q.uid||q.enemy===p.uid||this.feeling(q,p.uid)<4)continue;
      const other=q.team||q.job?.from;
      if(p.team===s.id&&other===t.id||p.team===t.id&&other===s.id)return m
    }
  }
  // The original healer gets first refusal. Any substitute must be able to
  // collect a seal at the gate and carry it to this cell on foot or in flight.
  writCase(q){
    const c=q?.job,m=c?.letter;
    if(!m||!c.jailed||this.time>=m.until||this.time>=c.until)return;
    const s=this.sect(c.by),t=this.sect(c.from),h=this.person(m.healer);
    // Once sealed, fading memories cannot annul a lawful release. A new
    // vendetta, another war, expiry or a different prisoner still can.
    const order=this.person(m.runner)?.job;
    const signed=order?.sealed&&order.writ===q.uid&&order.caught===c.caught;
    if(!s||!t||s.ruin||t.ruin||h?.team!==s.id||h.enemy===q.uid||q.enemy===h.uid||
       !signed&&this.feeling(q,h.uid)<4)return;
    if(this.relation(s.id,t.id)==='交战'){
      if(s.ties[t.id].since!==m.since)delete c.letter;
      return
    }
    return {s,t,h,c,m}
  }
  sendWrit(q){
    const a=this.writCase(q);
    if(!a)return false;
    const {s,t,h,c,m}=a;
    const old=this.person(m.runner);
    if(old?.job?.writ===q.uid&&old.job.caught===c.caught)return true;
    const free=p=>p&&p.team===s.id&&!p.job&&!p.mole&&p.age>=18&&p.hp>=45&&p.rank&&p.enemy!==q.uid&&
      this.reachable(p,s)&&this.reachable(p,q);
    const p=[h,this.officer(s,'warden'),this.officer(s,'envoy')].find(free)||
      this.people.filter(free).sort((l,r)=>favorRange(l,s)-favorRange(r,s)||l.uid-r.uid)[0];
    if(!p)return false;
    m.runner=p.uid;
    this.schedule(p,'回山领令',s,{writ:q.uid,healer:h.uid,caught:c.caught,foreign:t.id,wait:0,until:Math.min(m.until,c.until)});
    this.courtNews('领令放人',p,s.name+'与'+t.name+'已停战，'+p.name+'去山门替'+q.name+'领取放行令');
    return true
  }
  writWork(p,j){
    const q=this.person(j.writ),a=this.writCase(q);
    if(!a||a.c.caught!==j.caught||a.m.runner!==p.uid||a.h.uid!==j.healer||
       p.team!==j.team||a.s.id!==p.team||a.t.id!==j.foreign||p.enemy===q.uid||
       this.time>=j.until||!this.reachable(p,j)){
      this.endJob(p);this.courtNews('放行令作废',p,p.name+'未能凭原令放人，回山复命');return false
    }
    p.action=j.social;
    if(favorRange(p,j)>2){
      j.wait=0;this.go(p,j,p.rank>=3?1.5:1.06,true);return true
    }
    p.action=j.sealed?'验令开锁':'加盖宗印';
    if(++j.wait<(j.sealed?8:5))return true;
    if(!j.sealed){
      if(!this.reachable(p,q)){this.endJob(p);return false}
      Object.assign(j,{x:q.x,y:q.y,name:a.s.name+'囚舍',wait:0,sealed:true,social:'持令放人'});
      this.story(p,'取到'+q.name+'的放行令，赶往囚舍');this.effect(p,'和约');return true
    }
    if(favorRange(p,q)>3){j.wait=0;j.x=q.x;j.y=q.y;return true}
    this.endJob(p);
    this.release(q,'和书放归');
    if(q.job?.homeward){q.job.writFrom=p.uid;q.job.healer=a.h.uid;q.job.caught=j.caught}
    this.credit(p,1);
    if(a.h!==p)this.owed(q,p,'持令开锁');
    this.courtNews('战后放归',p,p.name+'持令打开囚舍，'+(a.h!==p?'应'+a.h.name+'之请，':'')+'送'+q.name+'归山');
    this.story(a.h,q.name+'已经获释，所托止战书终有回音');
    this.effect(p,'脱困');return true
  }
  peacePair(s,t){
    const free=p=>p&&(!p.job||p.job.homeward)&&!p.mole&&p.hp>=45&&p.rank>=1&&p.age>=18;
    for(const p of this.people){
      if((p.team!==s.id&&p.team!==t.id)||!free(p)||!p.deeds)continue;
      for(const e of p.deeds){
        if(!['囚中送药','阵前留命','私放出狱'].includes(e.reason)||this.feeling(p,e.id)<4)continue;
        const q=this.person(e.id);
        if(!free(q)||q.team!==(p.team===s.id?t.id:s.id)||p.enemy===e.id||q.enemy===p.uid||!this.reachable(p,q))continue;
        return {delegates:p.team===s.id?[p,q]:[q,p],debtor:p.uid}
      }
    }
  }
  planPardon(q){
    const cell=q.job;
    if(!cell?.jailed||cell.pardonAfter>this.time||this.people.some(p=>p.job?.pardon===q.uid))return false;
    const s=this.sect(cell.by);
    if(!s||s.ruin)return false;
    const motive=p=>{
      if(this.kinship(p,q)||this.feeling(p,q.uid)>=3||p.benefactor===q.uid)return 6;
      if(p.mole?.patron===cell.from)return 5;
      if(p.remnant?.sect===cell.from||p.surrendered===cell.from)return 4;
      if(p.clan===q.clan&&(p.nature===1||p.nature===3||p.disgrace>this.year||p.enemy===s.chief))return 3;
      if(p.enemy===s.chief&&p.nature===5)return 2;
      return 0
    };
    const friends=this.people.filter(p=>p.team===s.id&&!p.job&&p.hp>=55&&p.age>=16&&p.rank&&p.uid!==s.chief&&
      p.uid!==cell.keeper&&p.enemy!==q.uid&&!(p.secretAfter>this.year)&&this.reachable(p,q)&&
      favorRange(p,q)<62&&motive(p));
    const rescuer=friends.sort((a,b)=>motive(b)-motive(a)||favorRange(a,q)-favorRange(b,q))[0];
    if(!rescuer)return false;
    this.schedule(rescuer,'夜探囚舍',q,{pardon:q.uid,caught:cell.caught,foreign:cell.from,scheme:'私放战俘',until:this.time+92});
    cell.pardonAfter=this.time+96;rescuer.secretAfter=this.year+12;
    this.story(rescuer,'欲趁守备松懈，私放'+q.name);this.count('夜探囚舍');return true
  }
  pardonWork(p,j){
    const q=this.person(j.pardon),s=this.sect(j.team);
    if(!s||s.ruin||p.team!==s.id||!q?.job?.jailed||q.job.by!==s.id||q.job.from!==j.foreign||
      j.caught!=null&&j.caught!==q.job.caught||this.time>=j.until||!this.reachable(p,q)){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(favorRange(p,q)>2){this.go(p,q,p.rank>=3?1.42:1.06,true);return true}
    p.action='私开囚锁';
    if((j.wait=(j.wait||0)+1)<14)return true;
    this.endJob(p);
    if(this.exposed(p,q,s,j))return true;
    this.release(q,'私放战俘');this.owed(q,p,'私放出狱');
    this.chroniclePlot('私开囚锁',p,p.name+'冒险放走'+q.name+'，两人约定他日相报');
    this.effect(p,'救援');return true
  }
  intrigueFor(s,members){
    if(!s||s.ruin||s.schemeAfter>this.year||members.some(p=>p.job?.plot))return;
    // Disgruntled rivals can act on a live departure or a real book appointment.
    for(const target of members){
      const task=target.job;
      const order=task?.front===target.uid&&task.rally;
      const atDesk=task?.studyScroll&&!task.scribe;
      if(!order&&!atDesk)continue;
      const willing=p=>p!==target&&!p.job&&!p.proof&&p.uid!==s.chief&&p.age>=16&&p.hp>=60&&p.rank>=1&&
        p.mate!==target.uid&&!(p.intrigueAfter>this.year)&&this.reachable(p,target)&&
        (p.enemy===target.uid||p.jealousOf===target.uid||p.envy>=2&&p.sideWith&&p.sideWith!==target.sideWith);
      const conspirator=members.filter(willing).sort((a,b)=>favorRange(a,target)-favorRange(b,target))[0];
      if(!conspirator||favorRange(conspirator,target)>30)continue;
      if(atDesk&&(conspirator.book===task.title||conspirator.readings?.includes(task.title)))continue;
      const scheme=order?'矫令撤军':'掉包经卷';
      this.schedule(conspirator,scheme,target,{plot:target.uid,seek:target.uid,scheme,appointment:task.until,until:this.time+76});
      conspirator.intrigueAfter=this.year+13;s.schemeAfter=this.year+9;return true
    }
  }
  intrigueYear(){
    let space=2-this.people.filter(p=>p.job?.appointment).length;
    if(space<1)return;
    for(const s of this.sects){
      if(s.ruin||s.schemeAfter>this.year)continue;
      if(this.intrigueFor(s,this.people.filter(p=>p.team===s.id))&&--space<=0)break
    }
  }
  intercept(p,q,j){
    const target=q.job;
    if(j.scheme==='矫令撤军'&&target?.front===q.uid&&target.until===j.appointment){
      const party=this.frontParty(q);for(const h of party)this.leaveFront(h);
      q.disgrace=this.year+4;this.grudge(q,p,'出征受阻');
      this.chroniclePlot(j.scheme,p,p.name+'伪造撤令，'+q.name+'带领的'+party.length+'人被迫散队');
      this.effect(q,'撤令')
    }else if(j.scheme==='掉包经卷'&&target?.studyScroll&&!target.scribe&&target.until===j.appointment&&
      p.book!==target.title&&!p.readings?.includes(target.title)){
      const title=target.title;this.endJob(q);
      this.readVolume(p,this.sect(target.studyScroll),title);
      this.grudge(q,p,'经卷被换');q.envy=Math.min(6,(q.envy||0)+2);
      this.chroniclePlot(j.scheme,p,p.name+'调换'+q.name+'的书匣，私习《'+this.bookName(title)+'》');
      this.effect(p,'得卷')
    }else this.chroniclePlot('密谋落空',p,p.name+'赶到时，'+q.name+'已离开')
  }
  planLife(){
    for(const q of this.prisoners())if(q.job.jailed){
      if(!this.sendWrit(q)&&!this.planPardon(q))this.planCare(q)
    }
    this.favorYear();super.planLife();this.intrigueYear()
  }
  work(p){
    if(p.job.shieldMate)return this.shieldWork(p,p.job);
    if(p.job.sparedBy){
      const h=this.person(p.job.sparedBy),j=p.job;
      if(h?.job?.shieldMate===p.uid&&this.time<j.until&&j.team===p.team&&this.reachable(p,j)&&favorRange(p,j)>=3){
        if(j.aidUntil>this.time||h.job.met&&favorRange(p,h)>4.2){
          p.action='等待接应';return true
        }
        if(p.rank>=3&&h.rank<3&&this.reachable(h,j)&&this.dry(p.x,p.y)){
          p.action='结伴撤离';this.go(p,j,.92,true,true);return true
        }
      }
    }
    if(p.job.writ)return this.writWork(p,p.job);
    if(p.job.petition)return this.petitionWork(p,p.job);
    if(p.job.care)return this.careWork(p,p.job);
    if(p.job.pardon)return this.pardonWork(p,p.job);
    if(p.job.repay)return this.repay(p,p.job);
    return super.work(p)
  }
}
if(typeof module!=='undefined')module.exports=Favors;


;
﻿'use strict';
const convoyRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Cargo stays on the original trader until a handover. Every escort and raider is a live resident.
class Convoys extends (typeof module==='undefined'?Favors:require('./favors.js')){
  roadFreight(d){
    return !!d&&!d.pickup&&!d.returning&&(d.to&&d.food>0||d.market&&d.good||d.route&&d.toTown&&!d.sea&&d.goods)
  }
  roadEnd(d){return d.to?this.sect(d.to):this.village(d.market||d.toTown)}
  shippingOpen(p,d){
    const v=this.village(p.home),to=this.roadEnd(d);
    return !!v&&!!to&&this.reachable(p,to)&&(d.to?!to.ruin&&v.patron===to.id:d.market?
      v.craft===d.good&&to.craft===d.order&&this.time<d.deadline&&this.tradeAllowed(v,to):this.openTrade(v,to))
  }
  convoyGuard(p){
    const q=this.person(p.duty?.convoy?.guard);
    if(q?.duty?.guardFor===p.uid&&q.hp>0&&!q.duty.returning)return q
  }
  reserveEscort(p,d){
    const v=this.village(p.home),to=this.roadEnd(d);
    if(!to||!this.shippingOpen(p,d)||convoyRange(v,to)<14)return;
    const danger=v.unsafeUntil>this.year;
    // Peaceful short deliveries seldom tie up an extra worker.
    if(!danger&&d.to&&this.choice(p.uid,v.id,415)>.43)return;
    const c=d.convoy={start:this.time,source:v.id,cargo:d.goods||d.good||'贡品',destination:to.name,patron:v.patron};
    const free=this.villagers(v).filter(h=>h!==p&&h.age>=16&&h.hp>=66&&!this.injured(h)&&h.uid!==v.king&&
      (!h.duty||h.duty.work&&!h.duty.returning)&&(h.martial||h.merit||h.pet||this.kinship(p,h)||danger||h.nature===2||h.nature===4)&&
      this.reachable(h,p)&&convoyRange(h,p)<22);
    const skill=h=>this.power(h)+(this.kinship(p,h)?3:0)+(this.feeling(h,p.uid)>0?4:0)-convoyRange(p,h)*.16;
    const guard=free.sort((a,b)=>skill(b)-skill(a))[0];
    if(danger)c.alert=true;
    if(guard&&!(v.shortage&&!danger)){
      c.guard=guard.uid;
      guard.duty={trip:'护送商队',guardFor:p.uid,start:c.start,until:this.time+320};
      this.story(guard,'为'+p.name+'护送'+c.cargo+'前往'+to.name);
      this.report('接镖',p,v.name+'的'+guard.name+'为'+p.name+'押镖，运送'+c.cargo+'去'+to.name)
    }else this.count('独行商旅');
    this.seekRaider(p,d)
  }
  mayRaid(p,h,v){
    if(!v||!h||!h.team||h.team===v.patron||h.hometown===v.id||this.kinship(h,p)||this.feeling(h,p.uid)>0)return false;
    const s=this.sect(h.team),tie=this.relation(v.patron,h.team);
    if(!s||s.ruin||tie==='停战'||tie==='结盟')return false;
    const patron=this.sect(v.patron);
    const enemy=this.person(h.enemy);
    return !!v.patron&&enemy?.team===v.patron&&h.nature===4||
      this.resentment(s,patron)>=3&&h.nature===5||h.outcast===v.patron&&!!v.patron||h.enemy===p.uid||s.side==='魔'&&
      (tie==='交战'||h.nature===2||h.nature===5||h.outcast||h.disgrace>this.year)||
      tie==='交战'&&(h.nature===5||this.resentment(s,patron)>=4)
  }
  seekRaider(p,d){
    const c=d.convoy,v=this.village(p.home),to=this.roadEnd(d);
    if(c.raider||v.raidAfter>this.year||!this.roadFreight(d)||!this.shippingOpen(p,d)||
       this.people.filter(h=>h.job?.rob).length>=2)return;
    const mid={x:(p.x+to.x)/2,y:(p.y+to.y)/2};
    const span=convoyRange(p,to);
    if(span<12)return;
    const candidates=this.people.filter(h=>h.team&&!h.job&&h.rank>=1&&h.age>=16&&h.hp>=60&&
      !(h.raidAfter>this.year)&&this.sect(h.team)?.chief!==h.uid&&this.mayRaid(p,h,v)&&
      convoyRange(h,mid)<Math.min(70,span*(h.rank>=3?.8:.55)+14)&&this.reachable(h,p)&&this.reachable(h,this.sect(h.team)));
    const cost=h=>(convoyRange(h,mid)+convoyRange(h,p)*.35)/(h.rank>=3?1.6:1)-(h.outcast===v.patron?18:0);
    const r=candidates.sort((a,b)=>cost(a)-cost(b))[0];
    if(!r)return;
    c.raider=r.uid;v.raidAfter=this.year+7;r.raidAfter=this.year+16;
    this.schedule(r,'追踪商队',p,{rob:p.uid,start:c.start,foreign:v.patron,until:this.time+120});
    this.report('盯梢',r,r.name+'盯上'+v.name+'发往'+c.destination+'的'+c.cargo)
  }
  assignJobs(){
    for(const p of this.people){
      const c=p.duty?.convoy;
      if(c&&!c.raider&&this.time-c.start>7)this.seekRaider(p,p.duty)
    }
    super.assignJobs()
  }
  guardStep(p,d){
    const merchant=this.person(d.guardFor),c=merchant?.duty?.convoy;
    if(!merchant||c?.start!==d.start||c.guard!==p.uid||this.time>=d.until||!this.reachable(p,merchant)){
      p.duty={empty:true};p.action='收镖返村';return
    }
    const thief=this.person(c.raider),near=thief?.job?.rob===merchant.uid&&convoyRange(thief,merchant)<4;
    p.action=near?'迎战劫匪':merchant.duty.returning?'护商返乡':'随行押镖';
    if(convoyRange(p,merchant)>2.5)this.go(p,merchant,1.16,true);
    if(near)p.left=thief.x<p.x;
    if(convoyRange(p,merchant)<5)c.together=(c.together||0)+1
  }
  tripTarget(p){
    if(p.duty?.guardFor)return this.person(p.duty.guardFor)||this.village(p.home);
    return super.tripTarget(p)
  }
  stopCart(p,d){
    const c=d.convoy;
    if(!this.roadFreight(d)||!this.shippingOpen(p,d))return false;
    const guard=this.convoyGuard(p),thief=this.person(c.raider);
    if(guard&&this.time-c.start<15&&convoyRange(p,guard)>4&&(c.wait=(c.wait||0)+1)<=15){
      p.action='村口候镖';return true
    }
    if(thief?.job?.rob===p.uid&&thief.job.start===c.start&&convoyRange(thief,p)<3.7&&
       !['斗法','降妖','寻仇'].includes(thief.action)&&this.time<thief.job.until&&(c.held=(c.held||0)+1)<=24){
      p.action='守住货担';return true
    }
    return false
  }
  arriveConvoy(p,d,success){
    const c=d.convoy,q=this.convoyGuard(p);
    if(success&&q&&c.together>=4&&convoyRange(q,p)<7){
      this.drill(q);q.merit=(q.merit||0)+1;
      this.rememberDeed(p,q,1,'平安护送');
      this.report('交镖',q,q.name+'护送'+p.name+'将'+c.cargo+'送到'+c.destination);
      this.effect(q,'交镖')
    }
    if(q&&!d.market){q.duty={empty:true};q.action='收镖返村'}
    if(!d.market||!success)delete d.convoy;
    else {c.cargo=d.good;c.destination=this.village(p.home).name}
  }
  villageStep(p){
    const d=p.duty;
    if(d?.guardFor){this.guardStep(p,d);return}
    if(d?.convoy&&this.stopCart(p,d))return;
    const freight=this.roadFreight(d);
    super.villageStep(p);
    if(d&&d===p.duty){
      if(d.convoy&&freight&&!this.roadFreight(d)){
        this.arriveConvoy(p,d,d.market?!!d.exchanged:d.to?d.food===0:!d.goods)
      }else if(!d.convoy&&!freight&&this.roadFreight(d))this.reserveEscort(p,d)
    }
  }
  haulValue(d){
    if(d.to)return {food:d.food,timber:d.wood,...(d.coins?{coins:d.coins}:{})};
    if(d.market)return this.marketStock(d.good);
    // Value of one shipment when seized outside the legitimate village market.
    return {海盐:{food:10},灵芝:{herbs:3},山茶:{coins:2},青瓷:{coins:4}}[d.goods]
  }
  seizeCart(h,p,d){
    const c=d.convoy,v=this.village(p.home),s=this.sect(h.team),stock=this.haulValue(d);
    const haul=this.packChest(h,v.patron||h.team,stock,[],h.team,this.time+300);
    haul.name=v.name+'的'+c.cargo;haul.stolenFrom=v.id;
    if(d.route)this.count('特产失落');else this.lostGoods(p);
    p.duty={empty:true};p.action='失镖返村';p.hp=Math.max(1,p.hp-14);
    this.grudge(p,h,'途中遭劫');this.offense(this.sect(v.patron),s,3,'商路遭劫');
    this.schedule(h,'携赃归山',s,{haul,until:haul.expires});
    const msg=h.name+'从'+p.name+'手中劫走'+c.cargo+'，准备运回'+s.name;
    this.courtNews('夺镖',h,msg);this.villageNews(v,msg);this.effect(h,'劫货');
    if(v.patron&&v.patron!==h.team)this.trackCargo(v,p,h,haul)
  }
  trackCargo(v,merchant,h,haul){
    const s=this.sect(v.patron);
    if(!s||s.ruin||s.fort<38)return;
    const score=p=>convoyRange(p,h)/(p.rank>=3?1.6:1)-(p.hometown===v.id||this.kinship(p,merchant)?25:0)-p.rank*3;
    const avenger=this.people.filter(p=>p.team===s.id&&p.uid!==s.chief&&!p.job&&!p.mole&&p.age>=16&&p.hp>=60&&
      p.rank>=1&&convoyRange(p,h)<68&&this.reachable(p,h)&&this.reachable(p,s)).sort((a,b)=>score(a)-score(b))[0];
    if(!avenger)return;
    haul.pursuer=avenger.uid;
    this.schedule(avenger,'追索失镖',h,{recoverGoods:h.uid,box:haul.id,merchant:merchant.uid,foreign:h.team,until:this.time+126});
    this.courtNews('追赃',avenger,avenger.name+'为'+v.name+'追索货物，赶去拦截'+h.name)
  }
  recoverCargo(p,j){
    const h=this.person(j.recoverGoods),haul=h?.job?.haul,s=this.sect(p.team);
    if(!s||s.ruin||p.team!==j.team||!haul||haul.id!==j.box||h.team!==j.foreign||
       this.time>=j.until||!this.reachable(p,h)||!this.reachable(p,s)){
      this.endJob(p);return false
    }
    j.x=h.x;j.y=h.y;
    if(convoyRange(p,h)>3.4){
      j.wait=0;p.action=j.social;this.go(p,h,p.rank>=3?1.82:1.21,true);return true
    }
    p.action='拦截索镖';
    if((j.wait=(j.wait||0)+1)<9)return true;
    const resolve=a=>a.rank*2+(a.pet?2:0)+(a.item?.level||0)+a.hp/18;
    const success=resolve(p)+(p.hometown===haul.stolenFrom?3:0)+this.choice(p.uid,h.uid,971)*6>=resolve(h)+2;
    if(success){
      delete h.job.haul;delete haul.pursuer;
      this.endJob(h);this.grudge(h,p,'失去赃物');h.disgrace=this.year+5;
      this.schedule(p,'护镖回山',s,{haul,until:this.time+260});
      this.courtNews('截回失镖',p,p.name+'在半路截回'+haul.name+'，正护送回山');
      this.effect(p,'守镖');
      const merchant=this.person(j.merchant);if(merchant)this.owed(merchant,p,'追还失镖')
    }else{
      p.hp=Math.max(1,p.hp-14);this.grudge(p,h,'追赃受挫');
      this.courtNews('追赃受挫',p,p.name+'拦截不成，负伤返山');this.leaveFront(p)
    }
    return true
  }
  robWork(h,j){
    const p=this.person(j.rob),d=p?.duty,c=d?.convoy,v=this.village(p?.home);
    if(!p||!this.roadFreight(d)||!c||c.start!==j.start||c.raider!==h.uid||h.team!==j.team||
       j.until<=this.time||!this.mayRaid(p,h,v)||!this.shippingOpen(p,d)||!this.reachable(h,p)){
      this.endJob(h);return false
    }
    j.x=p.x;j.y=p.y;
    if(convoyRange(p,h)>3.2){
      h.action='追踪商队';j.wait=0;this.go(h,p,h.rank>=3?1.72:1.28,true);return true
    }
    h.action='拦路夺货';h.left=p.x<h.x;
    const guard=this.convoyGuard(p);
    const q=guard&&convoyRange(guard,p)<6?guard:p;
    if(!j.stopped){
      j.stopped=true;
      v.unsafeUntil=this.year+12;
      this.report('拦路劫镖',h,h.name+'拦住'+p.name+(q===p?'的车马':'，'+q.name+'拔刀护镖'));
      this.villageNews(v,'驿路不靖，优先派武修随行')
    }
    if((j.wait=(j.wait||0)+1)%4!==0)return true;
    const attack=2+2*h.rank+(h.pet?2:0)+(h.outcast===v.patron?2:0)+(h.item?.level||0);
    const defense=this.power(q)+(q!==p?4+Math.floor((p.martial||0)/2):0)+(this.kinship(q,p)?2:0)+(c.alert?2:0);
    const parried=defense+this.choice(q.uid,h.uid,j.wait+312)*8>attack+this.choice(h.uid,q.uid,j.wait+771)*8;
    j.parries=(j.parries||0)+Number(parried);
    const loser=parried?h:q;
    loser.hp=Math.max(1,loser.hp-7);this.effect(loser,'击','#ffaa66');
    if(j.wait<12&&loser.hp>=30)return true;
    this.endJob(h);
    if(h.hp<30||q.hp>=30&&j.parries>=2){
      this.drill(q);q.merit=(q.merit||0)+1;this.grudge(h,q,'劫镖失手');
      if(p!==q){this.owed(p,q,'拔刀护镖');this.story(p,'遭劫时得'+q.name+'相救')}
      this.report('护镖得胜',q,q.name+'击退'+h.name+'，保住'+v.name+'的'+c.cargo);
      this.effect(q,'守镖');
      const s=this.sect(h.team);
      if(s&&!s.ruin&&this.reachable(h,s))this.schedule(h,'负伤退走',s,{homeward:true,until:this.time+168})
    }else{
      if(q!==p)this.grudge(q,h,'护镖失利');
      this.seizeCart(h,p,d)
    }
    return true
  }
  work(p){
    if(p.job.recoverGoods)return this.recoverCargo(p,p.job);
    const pursuer=p.job.haul?.pursuer&&this.person(p.job.haul.pursuer);
    if(pursuer&&pursuer.job?.box===p.job.haul.id&&pursuer.job.wait&&convoyRange(p,pursuer)<=3.4){
      p.action='护赃对峙';return true
    }
    if(p.job.rob)return this.robWork(p,p.job);
    return super.work(p)
  }
}
if(typeof module!=='undefined')module.exports=Convoys;


;
﻿'use strict';
const lightRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// A local custom is chosen by what just happened. Any number of villages can
// follow the same custom, regardless of what goes on elsewhere in the world.
const lampCustoms=new Map();
for(const [name,region,element,events] of [
  ['归途','乡里','火',['交镖','护镖得胜','驿道落成']],
  ['药香','乡里','木',['伤愈还乡','赈粮抵村']],
  ['引潮','渡口','水',['渡海游学','起航']],
  ['炉心','山门','金',['运矿','玄铁炼器']],
  ['安城','乡里','土',['国战结算','两国罢兵','复国']],
  ['传剑','山门','金',['开坛','登门挑战']],
  ['栖灵','灵脉','水',['驯兽','围猎得胜','妖兽化形']],
  ['故里','乡里','木',['祭祖','知恩图报','返乡']],
  ['守山','山门','土',['识破内应','守印','阵前补给']],
  ['问天','灵脉','火',['化神','祖祠救劫','化解心魔']],
  ['藏墨','山门','金',['研读遗卷','著书传法']],
  ['长明','山门','水',['复宗','议和','城下之盟','分家立宗']]
])for(const kind of events)lampCustoms.set(kind,{name:name+'灯台',region,element});
// A completed deed nominates the actual witness. A relative, fellow villager or sect member can finish a broken journey.
class Waylights extends (typeof module==='undefined'?Convoys:require('./convoys.js')){
  initWaylights(){
    // Only actual map objects and their carriers survive the old side activity.
    // An unfinished trip never owned a real villager or reserved real goods.
    const old=this.mortal;
    this.lanterns??=old?.lights||{};
    this.lampSerial??=Math.max(0,...Object.keys(this.lanterns).map(Number));
    if(!old)return;
    for(const a of Object.values(this.lanterns)){
      const custom=lampCustoms.get(a.kind);
      a.element=custom?.element||'火';a.region=custom?.region||'乡里'
    }
    // Remove obsolete notices from the live feed without removing ordinary
    // world events, possessions, learned techniques or the time already elapsed.
    const updateLog=list=>{
      if(!Array.isArray(list))return;
      for(let i=list.length-1;i>=0;i--){
        const e=list[i],msg=e.msg;
        if(typeof msg!=='string')continue;
        if(msg.startsWith('人界 · ')){
          if(msg.includes('切磋，'))e.msg=msg.slice('人界 · '.length);
          else list.splice(i,1)
        }else if(msg.startsWith('分神远行，追查'))list.splice(i,1);
        else if(msg.endsWith('世，十二盏人间灯火齐明'))e.msg='各处的灯火一度齐明';
        else if(msg.includes('点亮')&&msg.endsWith('」带来援助'))
          e.msg=msg.replace(/，为「.*」带来援助$/,'，灯火滋养了周围的土地')
      }
    };
    for(const p of this.people){
      for(const d of [p.job,p.duty])if(d?.torch){
        if(d.round!==old.round||this.lanterns[d.torch]?.carrier!==p.uid){
          if(d===p.job)this.endJob(p);else p.duty={empty:true}
        }else delete d.round
      }
      updateLog(p.life)
    }
    for(const list of [this.events,this.annals,this.lifeLog,this.affairs])updateLog(list);
    delete this.records['十二灯明'];
    delete this.mortal
  }
  carrier(a){
    const p=this.person(a?.carrier),d=p?.job||p?.duty;
    if(a&&!a.lit&&d?.torch===a.id)return p
  }
  lampSite(p,id,region,placing=false){
    const towns=this.villages.filter(v=>this.people.some(q=>q.home===v.id));
    const bases=region==='渡口'?towns.filter(v=>v.portReady).map(v=>v.pier).filter(Boolean):
      region==='乡里'?towns:region==='山门'?this.sects.filter(s=>!s.ruin):this.springs;
    const near=bases.filter(a=>lightRange(p,a)<95&&this.reachable(p,a))
      .sort((a,b)=>lightRange(p,a)-lightRange(p,b))[0]||p;
    const existing=Object.values(this.lanterns);
    if(placing&&existing.some(a=>lightRange(a,near)<22))return;
    const avoid=[...towns,...this.sects,...this.springs,...existing];
    let best,score=-Infinity;
    for(let i=0;i<12;i++){
      const angle=(i+id)*Math.PI/6;
      const q=this.near(near.x+Math.cos(angle)*14,near.y+Math.sin(angle)*14,3);
      if(!q||!this.reachable(p,q))continue;
      if(placing&&existing.some(a=>lightRange(q,a)<19))continue;
      const value=Math.min(18,...avoid.map(a=>lightRange(q,a)))-Math.abs(lightRange(p,q)-24)*.18;
      if(value>score){best=q;score=value}
    }
    return best
  }
  lifeNews(kind,p,msg){
    super.lifeNews(kind,p,msg);
    const custom=lampCustoms.get(kind);
    if(!custom||!this.lanterns||p.beast||!p.uid||p.hp<=0||p.ascended)return;
    const id=this.lampSerial+1;
    const site=this.lampSite(p,id,custom.region,true);
    if(!site)return;
    this.lampSerial=id;
    this.lanterns[id]={id,...site,...custom,kind,year:this.year,
      witness:p.uid,witnessName:p.name,clan:p.clan,home:p.home||0,team:p.team,carrier:0}
  }
  relocateLamps(){
    for(const a of Object.values(this.lanterns)){
      if(this.dry(a.x,a.y))continue;
      const p=this.carrier(a);
      let land=this.near(a.x,a.y,32);
      if(p&&(!land||!this.reachable(p,land)))land=this.lampSite(p,a.id,a.region);
      if(!land){
        const anchor=[...this.sects,...this.villages,...this.springs].filter(q=>this.dry(q.x,q.y))
          .sort((u,v)=>lightRange(a,u)-lightRange(a,v))[0];
        if(anchor)land=this.lampSite(anchor,a.id,a.region)||{x:anchor.x,y:anchor.y}
      }
      if(!land)continue;
      Object.assign(a,land);
      if(p?.job?.torch)Object.assign(p.job,land)
    }
  }
  lampYear(){
    const lights=this.lanterns;
    let space=2-Object.values(lights).filter(a=>this.carrier(a)).length;
    for(const a of Object.values(lights)){
      // The next generation can raise a new lantern after the old one goes out.
      if(a.lit){
        if(this.year-a.lit>=32)delete lights[a.id];
        continue
      }
      if(this.carrier(a))continue;
      if(!this.dry(a.x,a.y)){delete lights[a.id];continue}
      if(space<1)continue;
      const witness=this.person(a.witness);
      const free=p=>p&&!p.job&&(!p.duty||p.duty.work&&!p.duty.returning)&&!p.beast&&p.hp>=55&&p.age>=14&&
        !this.injured(p)&&!p.mole&&!p.ascended&&this.reachable(p,a)&&lightRange(p,a)<125;
      let helper=free(witness)?witness:null;
      if(!helper&&(!witness||this.year-a.year>=3)){
        const tie=p=>witness&&this.kinship(p,witness)?5:p.clan===a.clan?4:p.home&&p.home===a.home?3:p.team&&p.team===a.team?2:0;
        helper=this.people.filter(p=>tie(p)&&free(p))
          .sort((p,q)=>(tie(q)-tie(p))*18+lightRange(p,a)-lightRange(q,a))[0]
      }
      if(!helper){
        if(this.year>a.year+18)delete lights[a.id];
        continue
      }
      const extra={torch:a.id,until:this.time+220};
      a.carrier=helper.uid;
      if(helper.home){
        helper.duty={...extra,trip:'提灯赴约'};helper.action='提灯赴约'
      }else this.schedule(helper,'提灯赴约',a,extra);
      this.count('提灯赴约');
      this.story(helper,(helper===witness?'因'+a.kind:'接过'+a.witnessName+'的心愿')+'，前去点亮'+a.name);
      space--
    }
  }
  tendLamp(p,d){
    const a=this.lanterns[d.torch];
    const finish=()=>{if(p.home)p.duty={empty:true};else this.endJob(p)};
    if(!a||a.lit||this.time>=d.until||a.carrier!==p.uid||
       !this.dry(a.x,a.y)||!this.reachable(p,a)||!p.home&&p.team!==d.team){
      finish();return true
    }
    p.action='提灯赴约';
    if(lightRange(p,a)>2){this.go(p,a,p.rank>=3?1.42:p.home?.83:1.02,true);return true}
    p.action='点亮心灯';
    if((d.wait=(d.wait||0)+1)<20)return true;
    a.lit=this.year;a.keeper=p.name;a.keeperId=p.uid;a.carrier=0;
    finish();p.action='心灯长明';this.pourQi(a,80);this.gainMind(p,6);
    if(p.team)this.credit(p);
    this.effect(a,'燃灯');
    const witness=this.person(a.witness);
    if(witness&&witness!==p){
      this.story(witness,p.name+'帮我点亮了'+a.name);
      this.rememberDeed(witness,p,2,'代为掌灯');this.count('接力传灯')
    }
    this.report('点亮心灯',p,p.name+'点亮'+a.name+'，灯火滋养了周围的土地');
    return true
  }
  tripTarget(p){
    if(p.duty?.torch)return this.lanterns[p.duty.torch];
    return super.tripTarget(p)
  }
  villageStep(p){
    if(p.duty?.torch)return this.tendLamp(p,p.duty);
    return super.villageStep(p)
  }
  work(p){
    if(p.job.torch)return this.tendLamp(p,p.job);
    return super.work(p)
  }
  planLife(){this.lampYear();super.planLife()}
}
if(typeof module!=='undefined')module.exports=Waylights;

;
﻿'use strict';
const hillRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// A raider, the people raising the alarm and any recovered sack all have real positions.
class Highlands extends (typeof module==='undefined'?Waylights:require('./waylights.js')){
  denFor(v){
    for(let i=0;i<12;i++){
      const angle=(i+v.id+this.year)*Math.PI/6;
      const a=this.near(v.x+32*Math.cos(angle),v.y+32*Math.sin(angle),5);
      if(!a||hillRange(v,a)<26||!this.reachable(v,a))continue;
      if(this.sects.some(s=>!s.ruin&&hillRange(a,s)<20)||this.villages.some(t=>hillRange(t,a)<23))continue;
      return a
    }
  }
  mountainYear(){
    if(this.year%12!==8||this.people.length>=this.growthLimit||this.people.some(b=>b.prowl))return;
    const stores=this.villages.filter(v=>!v.alarm&&!(v.quietUntil>this.year)&&!v.shortage&&this.year-v.year>4&&
      v.food>=28&&this.villagers(v).length>=5).sort((a,b)=>b.food-a.food);
    for(const v of stores){
      const den=this.denFor(v);if(!den)continue;
      const b=this.spawn(den,0,true);
      this.beginForay(v,b,den);
      this.lifeNews('山兽下山',b,b.name+'循着谷香下山，正向'+v.name+'靠近');return
    }
  }
  scentTrail(b){
    // Opportunistic raiders only approach a stocked, populated village on their own island.
    if(b.molt||b.recover>this.time||b.hp<60||b.riceDebt||b.rank>3||this.time%4!==b.uid%4)return;
    for(const v of this.villages){
      if(v.alarm||v.quietUntil>this.year||v.food<12||hillRange(v,b)>20||!this.reachable(b,v)||
         this.people.some(q=>q.prowl?.village===v.id)||this.villagers(v).length<3)continue;
      const den=this.denFor(v);
      if(den){this.beginForay(v,b,den);return}
    }
  }
  beginForay(v,b,den){
    if(v.alarm||b.prowl||b.molt||!b.beast||!this.reachable(b,v))return false;
    const dx=b.x-v.x,dy=b.y-v.y,len=Math.hypot(dx,dy)||1;
    const base=this.near(v.x+dx*6/len,v.y+dy*6/len,3);
    const store=base&&this.reachable(v,base)?base:{x:v.x,y:v.y};
    const hidden=b.name==='噬灵狼'&&!this.villagers(v).some(p=>p.pet&&hillRange(p,v)<16);
    b.prowl={hidden,village:v.id,den:{x:den.x,y:den.y},store,until:this.time+158,fear:0,grain:0};
    b.goal=null;return true
  }
  alarmBeast(v){
    if(!v?.alarm)return;
    const b=this.person(v.alarm);
    if(b?.beast&&b.prowl?.village===v.id)return b
  }
  warnVillage(v,b){
    if(v.alarm)return;
    v.alarm=b.uid;v.quietUntil=this.year+21;
    b.prowl.hidden=false;
    const a=b.prowl;
    const dx=v.x-a.store.x,dy=v.y-a.store.y,len=Math.hypot(dx,dy)||1;
    const cover=this.near(v.x+dx*9/len,v.y+dy*9/len,3);
    a.cover=cover&&this.reachable(v,cover)?cover:{x:v.x,y:v.y};
    const residents=this.villagers(v);
    const volunteers=residents.filter(p=>p.age>=16&&p.hp>=60&&p.uid!==v.king&&
      !this.injured(p)&&(!p.duty||p.duty.work&&!p.duty.returning)&&hillRange(v,p)<18&&this.reachable(p,b));
    volunteers.sort((p,q)=>this.power(q)-this.power(p)||hillRange(p,b)-hillRange(q,b));
    const unit=volunteers.slice(0,volunteers[0]?.martial||volunteers[0]?.pet?2:1);
    for(const [i,p] of unit.entries()){
      p.duty={trip:'举火驱兽',repel:b.uid,flank:i};p.action='举火驱兽';
      this.story(p,'听见锣声，赶去拦住'+b.name)
    }
    const msg=v.name+'敲响警锣，'+(unit.length?unit.map(p=>p.name).join('、')+'持火把护仓':'乡人紧急避险');
    this.villageNews(v,msg);this.lifeNews('鸣锣避兽',unit[0]||b,msg);this.effect(v,'警锣')
  }
  forayStep(b){
    const a=b.prowl,v=this.village(a.village);
    if(!v||this.time>=a.until||v.alarm&&v.alarm!==b.uid||!this.dry(a.store.x,a.store.y)||
      !this.dry(a.den.x,a.den.y)||!this.reachable(b,a.store)||!this.reachable(b,a.den)||
      a.cover&&(!this.dry(a.cover.x,a.cover.y)||!this.reachable(v,a.cover))){
      this.endForay(b,false);return
    }
    if(!v.alarm&&hillRange(b,v)<(a.hidden?11:23))this.warnVillage(v,b);
    if(!a.back&&(b.hp<38||a.fear>=36)){
      a.back=true;a.fled=true
    }
    if(a.back){
      b.action=a.grain?'衔粮逃山':'受惊退山';
      if(hillRange(b,a.den)<2){this.endForay(b,true);return}
      this.go(b,a.den,a.grain&&b.name!=='噬灵狼'?.78:1.08,true);return
    }
    if(hillRange(b,a.store)>2){
      b.action='循香下山';this.go(b,a.store,.91,true);return
    }
    b.action='扒窃村仓';
    if((a.wait=(a.wait||0)+1)<10)return;
    a.grain=Math.min(8,v.food);v.food-=a.grain;a.back=true;
    if(a.grain){
      b.action='衔粮逃山';
      this.lifeNews('山兽盗粮',b,b.name+'从'+v.name+'衔走'+a.grain+'份粮，正逃回山中');
      this.villageNews(v,'村仓失去'+a.grain+'粮，乡勇正在追赶')
    }
  }
  refuge(p,v,b){
    const d=p.duty,a=b.prowl;
    if(d?.repel===b.uid)return this.repelStep(p,b);
    if(p.age<5||d&&!d.work||hillRange(p,v)>22||!a.cover||!this.reachable(p,a.cover))return false;
    const post={x:a.cover.x+(p.uid%3-1)*2,y:a.cover.y+(p.uid%5-2)*1.1};
    const to=this.dry(post.x,post.y)&&this.reachable(p,post)?post:a.cover;
    if(hillRange(p,to)>1.5){
      p.action=p.age<14?'躲避山兽':'赶往避险';
      this.go(p,to,.97,true)
    }else p.action='暂避兽患';
    if(!a.fledBy){
      a.fledBy=p.uid;this.count('乡人避险');this.story(p,'村中响锣，暂避山兽')
    }
    return true
  }
  repelStep(p,b){
    const a=b.prowl,d=p.duty;
    if(!a||p.hp<35||!this.reachable(p,b)){p.duty={empty:true};return true}
    const distance=hillRange(p,b);
    if(distance>4.1){
      p.action=a.grain?'循迹追粮':'举火驱兽';
      this.go(p,b,1.05,true);return true
    }
    p.action=a.grain?'截回村粮':'挥火护仓';p.left=b.x<p.x;
    if(!d.stood){d.stood=true;this.count('乡勇护仓')}
    const weight=1+(p.martial||0)+(p.pet?2:0);
    a.fear+=a.grain?weight*.5:weight;
    if((this.time+p.uid)%(a.grain?10:6)===0){
      b.hp-=3+(p.martial||0)*2+(p.pet?3:0);
      this.effect(b,'击','#fff2ab');
      if(b.hp<=0){this.kill(p,b);return true}
      if(!a.back){
        p.hp=Math.max(1,p.hp-(p.pet?.kind==='守'?7:12));this.effect(p,'击','#ff9065');
        if(p.hp<64)p.woundUntil=this.time+120
      }
    }
    if(a.grain&&a.fear>=36){
      d.grain=a.grain;a.grain=0;
      this.report('截回村粮',p,p.name+'拦下'+b.name+'，夺回'+d.grain+'粮');
      this.recoverSack(p,d.grain)
    }
    return true
  }
  recoverSack(p,grain){
    this.drill(p);p.merit=(p.merit||0)+1;
    p.duty={trip:'送粮归仓',grain,source:p.duty.repel};p.action='送粮归仓'
  }
  endForay(b,atDen){
    const a=b.prowl;if(!a)return;
    delete b.prowl;
    const v=this.village(a.village);
    if(!v||v.alarm!==b.uid)return;
    delete v.alarm;
    const town=this.villagers(v),unit=town.filter(p=>p.duty?.repel===b.uid);
    const leader=unit.find(p=>p.duty.stood&&hillRange(p,b)<6);
    const witness=this.person(a.fledBy);
    for(const h of town)if(['躲避山兽','赶往避险','暂避兽患'].includes(h.action))h.action='重返乡里';
    if(a.grain&&leader&&!atDen){
      this.report('截回村粮',leader,leader.name+'在山路上拾回失粮');
      this.recoverSack(leader,a.grain);a.grain=0
    }
    for(const p of unit)if(p.duty.repel===b.uid){
      if(p.duty.stood){
        this.drill(p);p.merit=(p.merit||0)+1;
        if(!a.grain&&witness&&p!==witness&&witness.home===v.id)this.owed(witness,p,'举火护村')
      }
      p.duty={empty:true};p.action='收队归村'
    }
    if(a.grain&&atDen&&b.hp>0){
      b.rank=4;b.molt=1;b.riceDebt={village:v.id,grain:a.grain};
      // The meal sustains one transformation attempt. A strong hunting party can still break through.
      b.hp=Math.min(100,b.hp+a.grain*6);
      b.rock={hp:a.grain*12,until:this.time+28};
      this.count('化形劫');this.lifeNews('衔粮入山',b,b.name+'带着'+v.name+'的粮回到山中，借谷气渡化形劫')
    }else if(!a.grain){
      const guard=leader||unit[0]||witness;
      if(guard)this.report('村仓解围',guard,v.name+'兽患已平，乡人重返田间')
    }else this.count('村粮失落');
    if(town.some(p=>this.injured(p))){
      v.recoverUntil=Math.max(v.recoverUntil||0,this.year+2);this.requestMedic(v)
    }
    this.villageNews(v,'警锣止，乡人回村')
  }
  awaken(p,owner){
    super.awaken(p,owner);
    if(owner||!p.riceDebt)return;
    delete p.rock;
    const v=this.village(p.riceDebt.village);
    if(!v)return;
    const farm={...v.farm,name:v.name+'田畴'};
    this.schedule(p,'还粮行雨',farm,{rain:v.id,until:this.time+200});
    this.story(p,'记得化形前取过'+v.name+'的粮，愿为乡人行雨')
  }
  work(p){
    const j=p.job;
    if(!j.rain)return super.work(p);
    const v=this.village(j.rain);
    if(!v||!p.riceDebt||j.until<=this.time||p.team!==j.team||!this.reachable(p,j)){
      this.endJob(p);return false
    }
    if(hillRange(p,j)>2){
      j.wait=0;p.action='还粮行雨';this.go(p,j,1.32,true);return true
    }
    p.action='润泽乡田';
    if((j.wait=(j.wait||0)+1)<24)return true;
    const n=p.riceDebt.grain;
    v.rainCrop=(v.rainCrop||0)+n;
    delete p.riceDebt;this.endJob(p);
    this.pourQi(v.farm,48);this.effect(v.farm,'甘霖');
    this.report('化形还愿',p,p.name+'为'+v.name+'行雨，农户收割时可多得'+n+'粮');
    this.villageNews(v,p.name+'化形后来田间还愿');return true
  }
  planLife(){super.planLife();this.mountainYear()}
  tripTarget(p){
    if(p.duty?.repel)return this.person(p.duty.repel)||this.village(p.home);
    if(p.duty?.grain)return this.village(p.home);
    return super.tripTarget(p)
  }
  lostGoods(p){
    if(p.duty?.grain){this.count('村粮失落');delete p.duty.grain}
    return super.lostGoods(p)
  }
  villageStep(p){
    const d=p.duty;
    if(d?.repel){
      const b=this.person(d.repel);
      if(b?.prowl)return this.repelStep(p,b);
      p.duty={empty:true}
    }
    if(d?.grain){
      const v=this.village(p.home);
      if(hillRange(p,v)>1.8){p.action='送粮归仓';this.go(p,v,.97,true);return}
      v.food=Math.min(144,v.food+d.grain);p.duty=null;
      this.report('村粮归仓',p,p.name+'把'+d.grain+'粮送回'+v.name);this.effect(v,'交镖');return
    }
    return super.villageStep(p)
  }
  kill(p,q){
    super.kill(p,q);
    if(q.prowl)this.endForay(q,false)
  }
  reap(){
    for(const v of this.villages)if(v.alarm){
      const b=this.roster.get(v.alarm);
      if(!b?.prowl)delete v.alarm;else if(b.hp<=0)this.endForay(b,false)
    }
    super.reap()
  }
}
if(typeof module!=='undefined')module.exports=Highlands;

;
'use strict';
// A provocation uses the map's actual people, combat rules and diplomatic ties.
// Each side sends a vanguard to the same pass before it can press the gate.
const clashDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Clashes extends (typeof module==='undefined'?Highlands:require('./highlands.js')){
  clashBetween(a,b){
    return this.clashes?.find(c=>c.a===a&&c.b===b||c.a===b&&c.b===a)
  }
  clashPoint(a,b){
    // Look around the middle of a walkable route. The preview owns its own
    // path field and has no effect on routing order in the running world.
    let near={x:(a.x+b.x)/2,y:(a.y+b.y)/2};
    if(this.reachable(a,b)){
      let at=this.tile(a);
      const path=this.field(b,at,new Map());
      for(let i=Math.floor(path[at]/2);i>0;i--)at=this.nextLandCell(at,path);
      near=this.point(at)
    }
    let best,high=-Infinity;
    for(let y=-12;y<=12;y+=2)for(let x=-12;x<=12;x+=2){
      const q={x:Math.floor(near.x)+x+.5,y:Math.floor(near.y)+y+.5};
      if(!this.dry(q.x,q.y))continue;
      const score=(this.reachable(a,q)?25:0)+(this.reachable(b,q)?25:0)-Math.hypot(x,y)
        +[[0,4],[4,0],[0,-4],[-4,0]].filter(([u,v])=>this.dry(q.x+u,q.y+v)).length*2;
      if(score>high){best=q;high=score}
    }
    return best||{x:a.x,y:a.y}
  }
  readyForClash(p,point){
    const j=p.job;
    if(p.hp<45||p.age<16||p.safePass>this.time||p.mole||p.ascended||this.injured(p)||!this.reachable(p,point))return false;
    // Only interrupt work with no reserved goods or partner obligation.
    return !j||!!(j.site||j.vein!=null&&!j.load&&j.hall||j.patrol||j.mentor)&&
      !j.cargo&&!j.haul&&!j.fairLot&&!j.levy&&!j.ransom&&!j.aboard&&!j.captive&&!j.gaoler
  }
  clashKind(a,b){
    if(!a||!b||a===b||a.ruin||b.ruin)return null;
    if(!this.kingdoms||!a.folk&&!b.folk)return '宗战';
    return a.folk&&b.folk&&a.kingdom===a.id&&b.kingdom===b.id?'国战':null
  }
  clashPlan(a,b,picks=[]){
    if(!a||!b||a===b||a.ruin||b.ruin||this.sect(a.id)!==a||this.sect(b.id)!==b)return null;
    const kind=this.clashKind(a,b);
    if(!kind)return null;
    const point=this.clashPoint(a,b),relation=this.relation(a.id,b.id);
    const borderOnly=kind==='国战'&&relation==='交战'&&!!a.ties[b.id]?.borderOnly;
    const sides=[a,b].map((s,i)=>{
      const other=i?a:b,national=kind==='国战';
      const members=this.people.filter(p=>(national?p.team&&this.countryOf(p)===s.id:p.team===s.id)&&
        p.hp>0&&!p.ascended&&!p.beast&&(!this.kingdoms||this.canServe(p,s,other)));
      const pool=members.filter(p=>this.canExhibit(p)).sort((p,q)=>q.rank-p.rank||
        (q.item?.level||0)-(p.item?.level||0)||q.wins-p.wins||p.uid-q.uid);
      const ready=pool.filter(p=>this.readyForClash(p,point));
      const hero=pool.find(p=>p.uid===picks[i])||ready[0]||pool[0];
      const team=ready.includes(hero)?[hero,...ready.filter(p=>p!==hero)]:ready;
      return {s,pool,hero,ready,team:team.slice(0,Math.min(5,2+Math.floor(members.length/9))),n:members.length}
    });
    const active=this.clashBetween(a.id,b.id);
    let reason='',canDeclare=false;
    if(this.kingdoms&&this.warBlock(a,b))reason=this.warBlock(a,b);
    else if(active&&!active.end)reason='双方已在交战';
    else if(a.safeUntil>this.year||b.safeUntil>this.year)reason=(kind==='国战'?'立国':'复宗')+'休养至 '+Math.max(a.safeUntil||0,b.safeUntil||0)+' 年';
    else{
      const short=sides.find(d=>!d.team.length);
      if(short){
        reason=this.reachable(a,b)?short.s.name+'暂无可出征的成年修士':'隔海难行，可先造陆连通两地';
        canDeclare=relation!=='交战'||borderOnly
      }
      else if(sides.some((d,i)=>picks[i]&&d.hero?.uid!==picks[i]||!d.ready.includes(d.hero)))reason='所选门人有要事或伤病，请换将';
    }
    return {sides,point,kind,relation,reason,canDeclare,borderOnly,signed:!!this.treaty(a.id,b.id),active}
  }
  provoke(a,b,picks=[],allowDeclaration=false){
    const plan=this.clashPlan(a,b,picks);
    if(!plan||plan.reason&&!(allowDeclaration&&plan.canDeclare))return;
    const {sides,point,relation,kind,canDeclare}=plan;
    const national=kind==='国战',declare=relation!=='交战'||plan.borderOnly;
    // A limited vein dispute is already marked as hostile. Replace only this
    // pair's terms, and only when the player actually confirms escalation.
    // Keep the selected vanguard out of the simultaneous call for relief.
    // Each defender receives exactly one order and one entry in the chronicle.
    if(declare){
      const vanguard=national&&!canDeclare?new Set(sides[1].team):undefined;
      this.decreePact(a,b,'交战',16,vanguard)
    }
    if(this.relation(a.id,b.id)!=='交战')return;
    const list=this.clashes??=[];
    this.clashSeq=(this.clashSeq||0)+1;
    const c={id:this.clashSeq,a:a.id,b:b.id,x:point.x,y:point.y,at:this.time,kind,
      stage:canDeclare?kind:'赴战',sides:[],events:[],until:this.time+240};
    list.unshift(c);
    for(let i=0;i<2;i++){
      const s=sides[i].s,team=canDeclare?[]:sides[i].team,t=sides[1-i].s,head=team[0],tie=s.ties[t.id];
      const row={team:s.id,name:s.name,ids:team.map(p=>p.uid),captain:head?.name||'待征召',damage:0,fallen:0,taken:0,peak:0};
      c.sides.push(row);
      if(declare){
        this.offense(s,t,relation==='结盟'?4:2,relation==='结盟'?'反目毁盟':national?'两国受挑拨':'山门受挑拨');
        tie.next=this.year+5
      }
      if(!head)continue;
      for(const [station,p] of team.entries()){
        if(p.job)this.endJob(p);
        this.schedule(p,'赴战',{...point,name:national?'两国交锋处':'两宗交锋处'},{clash:c.id,front:head.uid,nation:national?s.id:undefined,foreign:t.id,station,until:c.until});
        this.story(p,s.name+'与'+t.name+'交锋，'+(station?'随'+head.name+'出战':'领队出战'));
      }
      head.job.party=row.ids.slice();
      s.sortieAfter=Math.max(s.sortieAfter||0,this.year+3);
    }
    this.count('挑拨'+kind);
    this.history(a.name+'与'+b.name+'战书已下，'+(canDeclare?'等候征召':c.sides[0].captain+'对阵'+c.sides[1].captain),c);
    return c
  }
  clashFighters(c,side){
    return side.ids.map(id=>this.person(id)).filter(p=>p&&(c.kind==='国战'?this.countryOf(p)===side.team:p.team===side.team)&&p.hp>0&&!p.ascended&&
      (p.job?.clash===c.id||c.goal&&p.job?.front&&p.job.foreign===(side.team===c.a?c.b:c.a)))
  }
  work(p){
    const j=p.job;
    if(!j.clash)return super.work(p);
    if((this.kingdoms?!this.frontOrder(p,j):p.team!==j.team||this.relation(p.team,j.foreign)!=='交战')||this.time>=j.until||!this.reachable(p,j)){
      this.leaveFront(p);return !!p.job
    }
    p.action='赴战';
    const d=clashDistance(p,j);
    if(d>1.7){
      this.go(p,j,p.rank>=3?1.65:1.1,true);
      if(p.rank<3&&d>4)this.go(p,j,1.1,true)
    }else{
      p.action='据守战场';
      if(!j.arrived){j.arrived=this.time;this.credit(p)}
    }
    return true
  }
  hit(p,q,...args){
    if(this.kingdoms&&!p.beast&&!q.beast){
      const pair=this.engagement(p,q);
      if(pair){
        const [left,right]=pair,before=q.hp,c=this.clashes?.length&&this.clashBetween(left.id,right.id);
        const result=super.hit(p,q,...args);
        if(before>q.hp&&(q.hp<=0||q.job?.captive)){
          p.warMerit=(p.warMerit||0)+1;this.credit(p);
          const home=this.sect(p.team);
          if(home)home.warMerit=(home.warMerit||0)+1;
          if(left.folk)left.battleWins=(left.battleWins||0)+1
        }
        if(c&&!c.end)this.noteClash(c,p,q,Number(c.b===left.id),before,args);
        return result
      }
      return super.hit(p,q,...args)
    }
    const c=this.clashes?.length&&p.team&&q.team&&p.team!==q.team&&this.clashBetween(p.team,q.team);
    if(!c||c.end||this.relation(p.team,q.team)!=='交战')return super.hit(p,q,...args);
    const before=q.hp,from=Number(c.b===p.team),result=super.hit(p,q,...args);
    this.noteClash(c,p,q,from,before,args);
    return result
  }
  noteClash(c,p,q,from,before,args){
    const source=c.sides[from],other=c.sides[1-from];
    const vanguard=p.job?.clash===c.id||q.job?.clash===c.id;
    const fell=q.hp<=0,caught=q.job?.captive,spared=q.job?.sparedBy;
    const damage=Math.max(0,before-Math.max(q.hp,0));
    if(!damage&&!caught&&!spared)return;
    source.damage+=damage;
    if(fell||caught){other.fallen++;if(caught)other.taken++}
    const event={at:this.time,from,uid:p.uid,targetId:q.uid,name:p.name,target:q.name,damage:Math.ceil(damage),x:q.x,y:q.y,
      verb:caught?'生擒':spared?'留手':fell?'斩落':'击中'};
    const [,,magic,,ongoing]=args;
    if(magic&&!ongoing&&p.spellTrace?.until===this.time+6&&p.spellTrace.target===q.uid)
      event.art=this.artName(p.spellTrace.kind);
    if((vanguard||!source.ids.length)&&!c.contact)c.contact=event;
    if(vanguard||c.goal||c.stage==='宗战'||c.stage==='国战')c.last=event;
    if(event.damage>source.peak){source.peak=event.damage;source.star=p.name}
    if(fell||caught||spared||event.art||c.contact===event){
      c.events.unshift(event);
      if(c.events.length>8)c.events.pop()
    }
  }
  resolveClashes(){
    for(const c of this.clashes){
      if(c.end)continue;
      const a=this.sect(c.a),b=this.sect(c.b),war=!a.ruin&&!b.ruin&&this.relation(c.a,c.b)==='交战';
      if(war&&(c.stage==='宗战'||c.stage==='国战'||c.goal))continue;
      const national=c.kind==='国战',kind=c.kind||'宗战';
      const parties=c.sides.map(d=>this.clashFighters(c,d));
      if(!war||this.time>=c.until||parties.some(group=>!group.length)){
        let victor;
        if(war&&c.contact&&parties.filter(group=>group.length).length===1){
          const i=parties[0].length?0:1,s=i?b:a,t=i?a:b,team=parties[i];
          victor=s;
          c.fieldWin=s.id;c.fieldAt=this.time;
          const v=this.springs[s.ties[t.id].spring],goal=v||t;
          if(team.every(p=>this.reachable(p,goal))){
            c.stage=v?'争脉':national?'攻城':'攻山';c.goal={x:goal.x,y:goal.y,name:v?'灵脉':t.name};
            this.history(s.name+'赢下遭遇战，'+team[0].name+'率余部压向'+c.goal.name,goal);
            this.marchOrder(team[0],team,s,t)
          }else c.stage=kind
        }
        for(const team of parties)for(const p of team)if(!war||p.job?.clash===c.id)this.leaveFront(p);
        if(war){
          if(!victor)c.stage=kind;
          continue
        }
        const winner=a.ruin&&a.conqueror===b.id?b:b.ruin&&b.conqueror===a.id?a:null;
        const deal=this.treaty(c.a,c.b);
        c.end=this.time||1;c.stage='收兵';c.gates=[a.fort,b.fort];
        c.remaining=c.sides.map(d=>this.people.filter(p=>(national?this.countryOf(p)===d.team:p.team===d.team)&&p.hp>0&&!p.ascended).length);
        const pair=national?'两国':'两宗';
        c.result=c.outcome?c.outcome:winner?winner.name+(national?'攻破都城':'攻破山门'):a.ruin||b.ruin?(national?'一国覆灭':'一方宗门覆灭'):
          deal?.tribute?this.sect(deal.from).name+'纳贡求和':deal?pair+'签下和约':this.relation(c.a,c.b)==='停战'?pair+'停战':'战期结束';
        this.history(a.name+'与'+b.name+' · '+c.result,c);
        continue
      }
      if(c.contact)c.stage='交锋';
      for(const team of parties)if(team.length&&team[0].job.front!==team[0].uid){
        for(const p of team)p.job.front=team[0].uid;
        team[0].job.party=team.map(p=>p.uid)
      }
    }
    if(this.clashes.length>6){
      let ended=0;
      this.clashes=this.clashes.filter(c=>!c.end||++ended<=6)
    }
  }
  haltClash(c){
    if(!c||c.end||!this.clashes?.includes(c)||this.relation(c.a,c.b)!=='交战')return false;
    this.decreePact(this.sect(c.a),this.sect(c.b),'停战',6);
    this.resolveClashes();return !!c.end
  }
}
if(typeof module!=='undefined')module.exports=Clashes;

;
'use strict';
// The same living characters, inventory and combat methods as the rest of the map.
const schools=[
  {name:'剑修',root:'金',book:1,arts:'金水火',nature:2,trait:'引地气御剑，拉开距离施法，断灵怕近身'},
  {name:'体修',root:'土',book:4,arts:'土木金',nature:1,trait:'硬扛术伤，突进重拳，压制剑修'},
  {name:'魂修',root:'火',book:1,arts:'火木土',nature:4,trait:'穿盾摄魂，斩敌叠魂，残血反扑'},
  {name:'化形大妖',root:'木',book:2,arts:'木水土',nature:5,trait:'近身再生，半血兽化，横扫群敌'}
];
const packMembers=new WeakMap();
const giftRoots=['金','木','水','火','土'];
const faceOf=p=>({uid:p.uid,soul:p.soul,name:p.name,rank:p.rank,school:p.school,team:p.team,root:p.root});
class Rivals extends (typeof module==='undefined'?Clashes:require('./clashes.js')){
  schoolList(){return schools}
  styleOf(p){
    return p.school??(p.origin?3:p.martial||p.blood===1?1:p.nature===4||p.blood===2?2:0)
  }
  rootName(p){return p.chaos?'混沌':p.root}
  // A neutral opponent makes the estimate independent of the current target.
  might(p){
    const dummy={rank:p.rank,team:0,uid:-1,root:'水',nature:1,blood:0};
    const guard=this.damage(dummy,dummy)/this.damage(dummy,p);
    const training=this.castableArts(p).reduce((v,a)=>v+1+a.stage,0);
    return Math.round((this.damage(p,dummy)*10+training*8+this.spiritLimit(p)*4)*guard*(1+p.rank*.035)*(1+(p.harvest||0)*.09))
  }
  leaders(key='power',all=false){
    const scores={power:p=>this.might(p),wins:p=>p.wins,rank:p=>p.rank,root:p=>p.chaos?120:Math.max(...this.rootParts(p))};
    const score=scores[key]||scores.power;
    return this.people.filter(p=>!p.beast&&p.hp>0&&!p.ascended&&(all||!p.home&&p.rank))
      .map(p=>({p,value:score(p)})).sort((a,b)=>b.value-a.value||b.p.rank-a.p.rank||b.p.wins-a.p.wins||a.p.uid-b.p.uid)
  }
  bookRanks(){
    const rows=Array.from({length:5},(_,id)=>({id,name:this.bookName(id),kills:this.bookKills?.[id]||0,owners:[]}));
    for(const p of this.people)if(!p.beast&&p.hp>0&&p.book!=null&&rows[p.book])rows[p.book].owners.push(p);
    return rows.sort((a,b)=>b.kills-a.kills||b.owners.length-a.owners.length||a.id-b.id)
  }
  volumeRanks(){
    const map=new Map();
    for(const {v,owners,shelves} of this.volumeList()){
      const rec=this.volumeKills?.[v.id];
      map.set(v.id,{id:v.id,book:v.book,title:this.volumeTitle(v),author:this.volumeAuthor(v),tier:v.authors.length,
        kills:rec?.kills||0,owners,shelves,v,rare:owners.length===1})
    }
    for(const rec of Object.values(this.volumeKills||{})){
      if(!map.has(rec.id))map.set(rec.id,{...rec,owners:[],shelves:[],v:null,rare:false})
    }
    return [...map.values()].sort((a,b)=>b.kills-a.kills||b.tier-a.tier||b.owners.length-a.owners.length||b.id-a.id)
  }
  kill(p,q){
    const book=p.book,v=this.edition(p);
    const r=this.rival;
    if(r&&this.inRing(q)){
      if(this.opposedRivals(p,q)){
        if(p.uid===r.pair[0].uid)r.slain=(r.slain||0)+1
      }else{
        r.interference={killer:p.name,target:q.name,at:this.time};
        if(!r.pack||q.uid===r.pair[0].uid||r.breach?.king.uid===q.uid)r.interrupted=true
      }
    }
    super.kill(p,q);
    if(!p.beast&&!q.beast&&q.killer===p.uid&&this.styleOf(p)===2){
      p.harvest=Math.min(6,(p.harvest||0)+1);
      this.gainMind(p,8);this.count('炼魂');this.effect(p,'摄魂','#e9a6ff');
      this.story(p,'摄取'+q.name+'残魂，魂力叠至'+p.harvest+'层')
    }
    if(!p.beast&&q.killer===p.uid&&book!=null)(this.bookKills??=[0,0,0,0,0])[book]++;
    if(!p.beast&&q.killer===p.uid&&v){
      const map=this.volumeKills??={};
      const row=map[v.id]??={id:v.id,book:v.book,title:this.volumeTitle(v),author:this.volumeAuthor(v),tier:v.authors.length,kills:0};
      row.kills++
    }
  }
  floodQi(a){
    if(!Number.isFinite(a.x+a.y)||a.x<0||a.y<0||a.x>=320||a.y>=192)return;
    this.pourQi(a,2400);
    let n=0;
    for(const p of this.people){
      if(p.beast||p.home||p.hp<=0||p.ascended||p.job?.captive||p.job?.aboard||p.job?.trial||p.job?.duelField||
        Math.hypot(p.x-a.x,p.y-a.y)>12)continue;
      p.xp=Math.max(p.xp,this.need(p));p.hp=100;
      if(this.canChannel(p))p.spirit=this.spiritLimit(p);
      this.effect(p,'帝流浆','#ffe27e');n++
    }
    this.effect(a,'灵雨','#ffc75d');this.count('帝流浆');return n
  }
  // Backward-compatible entry point for old scenario scripts.
  setThrone(){
    if(this.dao.single||this.people.some(p=>p.claimThrone))this.retireThrone();
    return false
  }
  emperors(){return this.people.filter(p=>p.rank===20&&!p.beast&&p.hp>0&&!p.ascended)}
  crownChallenger(p){
    const claim=p.claimThrone;
    if(!claim)return;
    delete p.claimThrone;
    if(p.rank===19&&p.soul===claim.soul&&this.person(p.uid)===p)super.advanceRealm(p)
  }
  giftTo(p,kind,value){
    if(!p||p.beast||this.person(p.uid)!==p)return false;
    let msg='';
    if(kind==='name'){
      if(typeof value!=='string'||!/^([\p{Script=Han}a-zA-Z0-9·]){1,8}$/u.test(value))return false;
      msg=p.name+'改名为'+value;p.name=value;
      const entry=this.ascentRecord(p);
      if(entry)entry.name=value
    }else if(kind==='root'){
      if(value!=='混沌'&&!giftRoots.includes(value))return false;
      // Keep a valid elemental affinity for existing counters and inherited arts.
      if(value==='混沌'){p.chaos=true;p.elements=[20,20,20,20,20]}
      else{delete p.chaos;p.root=value;p.elements=giftRoots.map(k=>k===value?100:0)}
      p.gift=Math.max(2.7,p.gift);
      if(p.job?.rootStudy)this.endJob(p);
      delete p.rootAim;msg=p.chaos?'洗为混沌灵根，五行皆可参悟':'洗为纯'+value+'灵根'
    }else if(kind==='rank'){
      if(!Number.isInteger(value)||value<=p.rank||value>20||p.job?.trial||p.job?.aboard||p.job?.captive)return false;
      if(p.home){this.lostGoods(p);this.leaveHome(p)}
      // Keep lineage, learned arts, ascent records and an emperor's crest intact.
      const start=p.rank;
      while(p.rank<value){
        if(p.rank<4){
          p.rank++;p.xp=0;(p.breakYears??={})[p.rank]=this.year;
          if(p.rank>=3){this.learnFolio(p);this.writeVolume(p)}
        }else this.advanceRealm(p)
      }
      if(p.rank>start&&!p.arts?.length)this.learnArt(p,p.root,'天授');
      msg='天授境界 · '+this.realm(p)
    }else if(kind==='relic'){
      if(![0,1,2,3].includes(value)||p.job?.smithUid)return false;
      if(p.item?.type!==value){
        if(p.item?.sigil)this.retireRelic(p);
        else if(p.item){
          p.material+=p.item.level;this.count('旧器回炼');
          this.story(p,'将旧'+this.relicName(p.item)+'回炼为'+p.item.level+'份灵材')
        }
        p.item=null;
        this.transfer(p,{id:++this.relicId,type:value,level:3,chain:[],maker:'天授',born:this.year},'天赐灵宝')
      }
      p.item.level=3;
      if(!p.item.sigil){
        const kind=giftRoots.find(k=>!p.arts?.some(a=>a.kind===k))||p.root;
        this.etch(p.item,p,{kind,stage:2},false)
      }
      msg='得三品'+this.relicName(p.item)
    }else if(kind==='book'){
      if(![0,1,2,3,4].includes(value))return false;
      p.book=value;if(p.readings)p.readings=p.readings.filter(k=>k!==value);
      const element=['水','金','木','火','土'][value];
      const authors=['太初','玄微','无极'].map((name,i)=>({name,year:this.year,...(i===2?{art:element}:{})}));
      p.volume={id:++this.dao.serial,book:value,authors,element};
      this.learnFolio(p);msg='得《'+this.volumeTitle(p.volume)+'》'
    }else if(kind==='school'){
      if(!Number.isInteger(value)||value<0||value>=schools.length)return false;
      p.school=value;
      if(value===3&&!p.origin)p.origin='青木妖王';
      msg='改修正统 · '+schools[value].name
    }else if(kind==='restore'){
      p.hp=100;p.spirit=this.canChannel(p)?this.spiritLimit(p):0;msg='气血灵息尽复'
    }else return false;
    if(['root','rank','relic','book'].includes(kind)&&this.canChannel(p))p.spirit=this.spiritLimit(p);
    this.story(p,msg);this.count('天赐');this.effect(p,'天赐','#ffda70');return msg
  }
  releaseFighter(a,i,rank){
    const s=schools[i];
    if(!s||!Number.isInteger(i)||![3,5,10,18,19,20].includes(rank)||!this.dry(a.x,a.y)||this.people.length>=400)return;
    const p=this.spawn(a);
    Object.assign(p,{age:Math.max(18,p.age),school:i,blood:[0,1,2,3][i],nature:s.nature,book:s.book,root:s.root,
      elements:giftRoots.map(k=>k===s.root?100:0)});
    delete p.lines;
    if(i===3)p.origin='青木妖王';
    this.giftTo(p,'rank',rank);
    const mindTier=rank>=18?[3,120]:rank>=10?[2,72]:rank>=5?[1,40]:[0,18];
    if(!p.mind||p.mind.level<mindTier[0]||p.mind.level===mindTier[0]&&p.mind.points<mindTier[1]){
      p.mind={level:mindTier[0],points:Math.max(p.mind?.points||0,mindTier[1])}
    }
    for(const k of s.arts)this.learnArt(p,k,s.name+'入世');
    p.spirit=this.spiritLimit(p);
    this.count('流派入世');this.log(s.name+p.name+'入世 · '+this.realm(p),p);return p
  }
  ringEligible(p){
    return !!p&&this.person(p.uid)===p&&!p.beast&&!p.home&&p.age>=12&&p.rank>0
  }
  ringReason(p){
    if(!this.ringEligible(p))return '需年满十二、已入道的在世修士';
    const j=p.job;
    if(j?.trial)return '正在渡劫';
    if(p.safePass>this.time||j?.talk||j?.ransom||j?.border||j?.link)return '正在履行契约';
    if(j?.captive)return '身陷囚牢';
    if(j?.aboard)return '尚未下船';
    if(j?.duelField||j?.rival||j?.clash)return '正在交手';
    if(j?.cargo)return '正在押运';
    if(j?.smithUid)return '正在炼器';
    if(j?.front||p.duty)return '有要务在身';
    return ''
  }
  // Pick two walkable endpoints on one strip of land, even for grounded fighters.
  fieldAt(at){
    if(!at||!this.dry(at.x,at.y))return;
    for(const n of [7,5,3,1])for(const [dx,dy] of [[1,0],[0,1]]){
      for(let j=0;j<=n;j++){
        const x=at.x-j*dx,y=at.y-j*dy;
        let k=0;while(k<=n&&this.dry(x+k*dx,y+k*dy))k++;
        if(k>n)return [{x,y},{x:x+n*dx,y:y+n*dy}]
      }
    }
  }
  lowRanks(p){
    return this.people.filter(a=>a!==p&&a.rank<=4&&!this.ringReason(a)&&(this.reachable(p,a)||this.reachable(a,p)))
      .sort((a,b)=>Math.hypot(p.x-a.x,p.y-a.y)-Math.hypot(p.x-b.x,p.y-b.y)||a.uid-b.uid).slice(0,100)
  }
  rivalSites(p,q,at){
    if(at)return this.fieldAt(at);
    for(const a of [p,q,...this.springs,...this.sects]){
      const sites=this.fieldAt(a);
      if(sites)return sites
    }
  }
  startRival(p,q,at,kind='生死斗',extra=[]){
    const people=[p,q,...extra];
    if(this.rival||extra.length>99||new Set(people).size!==people.length||people.some(a=>this.ringReason(a)))return false;
    // The marks on the map are a rendezvous, never spawn points. Direct
    // challenges have no destination other than the actual moving opponent.
    if(at&&(!Number.isFinite(at.x+at.y)||!this.dry(at.x,at.y)))return false;
    if(people.slice(1).some(a=>!this.reachable(p,a)&&!this.reachable(a,p)))return false;
    if(at&&people.some(a=>!this.reachable(a,at)))return false;
    const sites=[p,q].map(a=>({x:a.x,y:a.y}));
    const far=Math.max(...people.map(a=>Math.hypot(p.x-a.x,p.y-a.y)));
    const limit=Math.max(180+extra.length*4,Math.ceil(far*1.35)+100,at?320:0);
    this.rival={kind,at:this.time,limit,pair:[p,q].map(faceOf),hits:[],hp:[p.hp,q.hp],sites,open:true};
    if(at)this.rival.meet={x:at.x,y:at.y};
    if(extra.length)Object.assign(this.rival,{pack:[q,...extra].map(faceOf),total:extra.length+1,slain:0});
    else for(const [i,a] of people.entries()){
      // Keep what the player saw before loot, soul absorption or a promotion
      // changes the winner's stats. Never rerun a battle to explain it.
      Object.assign(this.rival.pair[i],{power:this.might(a),style:this.styleOf(a),start:a.hp,low:a.hp,
        qi:this.qiAt(sites[i]),grudge:a.enemy===people[1-i].uid,favorite:this.favoriteActor()===a,wild:this.wild(a)})
    }
    for(const a of people){
      if(a.job)this.endJob(a);
      a.goal=null;a.action='赴战';
      a.job={duelField:true,type:kind,until:this.time+limit+1,x:a.x,y:a.y}
    }
    this.history(p.name+'与'+q.name+(extra.length?'等'+(extra.length+1)+'人':'')+'展开'+kind,p);return true
  }
  inRing(p){
    if(!p?.job?.duelField||!this.rival)return false;
    const r=this.rival,same=a=>a.uid===p.uid&&a.soul===p.soul;
    if(same(r.pair[0]))return true;
    if(!r.pack)return same(r.pair[1]);
    // The active list is replaced when a participant leaves or dies.
    let souls=packMembers.get(r.pack);
    if(!souls){
      souls=new Map(r.pack.map(a=>[a.uid,a.soul]));
      packMembers.set(r.pack,souls)
    }
    return souls.has(p.uid)&&souls.get(p.uid)===p.soul
  }
  rivalActor(a){const p=this.person(a.uid);return p?.soul===a.soul?p:null}
  // An invitation only adds a hostile pair. Wars, beasts, aid and other
  // inhabitants keep their normal rules, including during a challenge.
  opposedRivals(p,q){
    return p!==q&&this.inRing(p)&&this.inRing(q)&&
      (p.uid===this.rival.pair[0].uid||q.uid===this.rival.pair[0].uid)
  }
  canFightHuman(p,q){
    if(p.job?.duelField&&!this.inRing(p)||q.job?.duelField&&!this.inRing(q))return false;
    if(this.opposedRivals(p,q))return !(p.safePass>this.time||q.safePass>this.time);
    return super.canFightHuman(p,q)
  }
  canAid(p,q){return !this.opposedRivals(p,q)&&super.canAid(p,q)}
  defeat(p,q){return this.opposedRivals(p,q)?false:super.defeat(p,q)}
  packTargets(p,q,radius,cap=4){
    return this.powerTargets(p,q,radius).slice(0,cap)
  }
  rivalTarget(p){
    const r=this.rival;
    if(!this.inRing(p))return;
    if(!r.pack||r.pair[0].uid!==p.uid)return this.rivalActor(r.pair[Number(r.pair[0].uid===p.uid)]);
    let target,min=Infinity;
    for(const ref of r.pack){
      const a=this.rivalActor(ref);
      if(!this.inRing(a)||a.safePass>this.time)continue;
      const d=Math.hypot(p.x-a.x,p.y-a.y);
      if(d<min){target=a;min=d}
    }
    return target
  }
  hit(p,q,n,pierce,magic,trueFire,ongoing,technique){
    const ring=this.opposedRivals(p,q);
    if((p.job?.duelField||q.job?.duelField)&&!p.beast&&!q.beast&&!this.canFightHuman(p,q))return;
    if(q.hp<=0)return;
    const hp=q.hp,defense=q.spellTrace,own=p.hp;
    // Inferred schools apply in real conflicts between cultivators. Beast
    // hunts, scripted damage, sparring and spell reactions keep their rules.
    const native=!ring&&!this.openings&&!p.beast&&!q.beast&&this.canFightHuman(p,q);
    const style=ring||native&&!p.home&&p.rank>=2?this.styleOf(p):p.school;
    const guarded=q.wardUntil>this.time||q.rank>=6&&q.spirit>=2;
    const target=ring||native&&!guarded&&!q.home&&q.rank>=2?this.styleOf(q):q.school;
    if(!ongoing){
      if(style===0&&magic&&(ring||p.school===0))n*=1.18;
      if(style===1&&!magic)n*=1.42;
      if(style===2)n*=(p.hp<50?(ring?1.38:1.34):1)*(1+(p.harvest||0)*.09);
      if(ring){
        if(style===0&&!magic)n*=.52;
        if(style===3&&p.job.feral)n*=1.65;
        if(target===1&&!trueFire)n*=magic?.56:.78;
        if(style===2&&target===1)n*=1.28;
        if(target===3&&style===2)n*=.46;
        if(target===0&&!magic)n*=1.26;
        // Slow close, evenly matched exchanges enough to see a counter.
        if(Math.abs(q.rank-p.rank)<=2)n=90*n/(90+n)
      }else{
        if(target===1&&!trueFire)n*=magic?.65:.85;
        if(style===3&&p.feralUntil>this.time&&!magic)n*=1.45;
        if(target===3&&style===2)n*=.75
      }
    }
    super.hit(p,q,n,pierce,magic,trueFire,ongoing);
    const actual=Math.max(0,hp-Math.max(0,q.hp));
    if(style===2&&p.hp>0&&actual>0)p.hp=Math.min(100,p.hp+actual*(ring?.14:.16));
    if(!ring)return;
    if(actual>0)this.rival.lastWound=this.time;
    if(!this.rival.pack){
      const face=this.rival.pair[q.uid===this.rival.pair[0].uid?0:1];
      if(q.hp<(face.low??hp))this.rival.lastLow=this.time;
      face.low=Math.min(face.low??hp,Math.max(0,q.hp));
      if(q.hp>0&&q.hp<=25&&p.hp>=q.hp+10)face.behind=true
    }
    const move=p.spellTrace;
    const name=ongoing?'余焰':
      !magic?'近击':move?.power?this.powerRule(move.power).name:move?.branch||(move?this.artName(move.kind):'术法');
    const guard=q.spellTrace!==defense&&q.spellTrace?.power?this.powerRule(q.spellTrace.power).name:'';
    this.rivalLog(p,technique||name,actual,guard,q,p.hp-own)
  }
  rivalLog(p,name,damage,guard='',q,heal=0){
    const r=this.rival,side=Number(r.pair[0].uid!==p.uid);
    r.hits.unshift({side,name,damage,guard,at:this.time,actor:p.name,uid:p.uid,target:q?.uid});
    if(heal>0)r.hits[0].heal=heal;
    r.hits.length=Math.min(r.hits.length,10)
  }
  travellingRival(p){
    const r=this.rival,a=r?.meet;
    if(!a||r.met!=null||!this.inRing(p))return false;
    if(this.stoned(p)){p.action='石化';return true}
    if(Math.hypot(a.x-p.x,a.y-p.y)>2.4){
      p.action='赴约';this.go(p,a,p.rank>=3?1.9:.95,true);return true
    }
    p.job.arrived=true;
    const q=this.rivalTarget(p);
    if(!q||Math.hypot(a.x-q.x,a.y-q.y)>2.4){
      p.action='等候应战';return true
    }
    r.met=this.time;return false
  }
  rivalStep(p){
    if(!this.inRing(p)){this.endJob(p);return}
    if(this.travellingRival(p))return
    const r=this.rival,side=Number(r.pair[0].uid!==p.uid),age=this.time-r.at;
    const q=this.rivalTarget(p);
    if(!q||!this.inRing(q))return;
    if(this.stoned(p)){p.action='石化';return}
    const style=this.styleOf(p),d=Math.hypot(p.x-q.x,p.y-q.y);
    if(d>9||q.safePass>this.time||p.safePass>this.time){
      p.action='赴战';
      if(d>3)this.go(p,q,p.rank>=3?1.92:.98,true);
      return
    }
    r.met??=this.time;
    p.action='斗法';
    const first=(r.at^p.uid^q.uid)&1;
    if(this.time===r.met&&side!==first)return;
    // Break a shield lock or a healing loop, not an active exchange just
    // because it lasted forty ticks. Keep alternating attacks for a stalemate.
    const stalled=this.time-(r.lastWound??r.met)>=12||this.time-r.met>=40&&this.time-(r.lastLow??r.met)>=16;
    if(!r.pack&&!r.breakAt&&stalled){
      r.breakAt=this.time;
      this.rivalLog(p,'久战不下 · 近身破盾',0)
    }
    if(r.breakAt){
      p.action='破盾近击';
      if(d>2.7){this.go(p,q,1.38,true);return}
      const elapsed=this.time-r.breakAt;
      if(elapsed%4!==(side===first?0:2))return;
      delete q.rock;
      this.effect(q,'击','#ffac73');
      this.hit(p,q,this.damage(p,q)*(1.5+elapsed/10),true,false,false,false,'破盾近击');
      return
    }
    if(style===0){
      const cost=12+p.rank,rich=this.qiAt(p)>=320;
      const regenStep=5;
      if(!p.spirit&&this.canChannel(p)&&age%regenStep===0&&this.drawQi(p,cost))p.spirit=1;
      if(p.spirit&&this.qiAt(p)>=cost){
        const hp=p.hp;
        if(this.cast(p,q,d,[])){
          this.drawQi(p,cost);
          p.castAt=Math.min(p.castAt||Infinity,this.time+(rich?4:7));
          if(p.powerAt>this.time+12)p.powerAt=this.time+12;
          const move=p.spellTrace;
          if(move?.heal)this.rivalLog(p,move.power?this.powerRule(move.power).name:move.branch||this.artName(move.kind),0,'',p,p.hp-hp);
          else if(p.rank>=5&&![8,9,11,17].includes(move?.power)){
            for(const t of this.packTargets(p,q,4.5,3).slice(1)){
              this.hit(p,t,this.damage(p,t)*.85,false,true,false,false,'御剑扫荡')
            }
          }
          return
        }
        if(d<5.6&&d>0&&!p.vines){
          const x=p.x,y=p.y;
          this.displace(p,q.x,q.y,this.combatPace(p,.88));
          if(x!==p.x||y!==p.y){p.action='御剑退避';return}
        }
        if(d>=5.6&&d<=7.6&&p.castAt>this.time){p.action='御剑蓄势';return}
      }else p.action=this.qiAt(p)<cost?'断灵':'息尽'
    }else if(style===2&&d<=6.4&&!(p.castAt>this.time)){
      // Soul attacks consume the victim's actual mind pool and bypass stone shields.
      const targets=p.rank>=5?this.packTargets(p,q,5,4):[q];
      p.castAt=this.time+6;
      for(const t of targets){
        const drain=Math.min(t.mind?.points||0,8+Math.floor(p.rank/2));
        if(drain){t.mind.points-=drain;this.gainMind(p,drain)}
        this.fx.push({type:'术',kind:'火',source:p.uid,targetId:t.uid,fromX:p.x,fromY:p.y,x:t.x,y:t.y,t:0});
        this.hit(p,t,this.damage(p,t)*.78+drain*.70,true,true,true,false,drain?'噬魂 · 元神−'+drain:'噬魂')
      }
      return
    }else if(style===3){
      if(p.hp<=50&&!p.job.feral){
        p.job.feral=true;this.rivalLog(p,'兽化',0);this.count('兽化')
      }
      p.hp=Math.min(100,p.hp+.85)
    }
    if(d>2.7){
      if(style===1)p.action='冲拳';
      this.go(p,q,style===1?1.62:style===3?1.26:.72,true)
    }else if(!(p.job.punchAt>this.time)&&!(style===2&&p.castAt>this.time+3)){
      p.job.punchAt=this.time+(p.job.feral?3:5);
      const targets=style===3||style===1&&p.rank>=5?this.powerTargets(p,q,4):[q];
      for(const t of targets){
        this.effect(t,'击','#ffac73');
        this.hit(p,t,this.damage(p,t),false,false,false,false,
          style===1?'崩山拳':style===3?(p.job.feral?'兽化横扫':'爪击'):style===0&&p.action==='息尽'?'息尽近击':style===0&&p.action==='断灵'?'断灵近击':'近击')
      }
    }
  }
  upset(r){
    if(!r||r.pack||!(r.won>=0))return '';
    const winner=r.pair[r.won],loser=r.pair[1-r.won];
    const upset=winner.power<loser.power&&winner.start<=loser.start+5;
    if(upset&&winner.wild&&loser.favorite)return '黑马逆袭';
    // A vendetta follows a known death. Keep the payoff visible even for a weaker disciple.
    if(winner.grudge)return '大仇得报';
    if(upset&&winner.power<=loser.power*.9)return '以弱胜强';
    if(winner.behind&&winner.start>25)return '残血反杀';
    if(winner.wild&&loser.favorite)return '主角陨落';
    if(winner.low<=20)return '险胜';
    return ''
  }
  packLosses(r){
    const lost=r.total-r.pack.length-(r.withdrawn||0);
    return r.slain==null?'减员 '+lost+' 人':'主将斩 '+r.slain+(lost>r.slain?' · 另亡 '+(lost-r.slain):'')+
      (r.withdrawn?' · 退出 '+r.withdrawn:'')
  }
  settleRival(){
    const r=this.rival;if(!r)return;
    if(r.pack){
      const active=r.pack.filter(a=>{
        const actor=this.rivalActor(a);
        if(actor&&!this.inRing(actor))r.withdrawn=(r.withdrawn||0)+1;
        return this.inRing(actor)
      });
      if(active.length!==r.pack.length)r.pack=active;
      if(r.pack.length){
        const killer=this.fallen?.find(e=>e.uid===r.pair[0].uid)?.killer;
        r.pair[1]=r.pack.find(a=>a.uid===killer?.uid)||r.pack[0]
      }
    }
    const pair=r.pair.map(a=>this.rivalActor(a));
    r.hp=pair.map(p=>p?.hp||0);
    if(pair.every(p=>this.inRing(p))&&this.time-r.at<(r.limit||180))return;
    if(!r.pack&&pair.some(p=>p&&!this.inRing(p)))r.withdrawn=1;
    const won=!r.interrupted&&!r.withdrawn&&pair.filter(Boolean).length===1?pair.findIndex(Boolean):-1;
    for(const p of r.pack?[pair[0],...r.pack.map(a=>this.rivalActor(a))]:pair)
      if(p?.job?.duelField)this.endJob(p);
    r.end=this.time;r.won=won;this.lastRival=r;delete this.rival;
    const winner=pair[won];
    if(winner){
      const loser=r.pair[1-won];
      // An equal or better equipped survivor may have left the relic for an heir.
      if(!r.pack&&winner.item){
        const fall=this.fallen?.find(e=>e.uid===loser.uid&&e.soul===loser.soul);
        if(fall?.killer?.uid===winner.uid&&fall.item?.id===winner.item.id)r.loot=fall.item
      }
      winner.streak=(winner.streak||0)+1;
      const upset=this.upset(r);
      const msg=(upset?upset+' · ':'')+winner.name+'胜，'+(r.pack&&won===0?this.packLosses(r):loser.name+'陨落')+' · '+winner.streak+' 连胜';
      this.story(winner,r.kind+' · '+msg);this.history(msg,winner);
      if(!r.breach&&(upset&&upset!=='险胜'||r.pack&&won===0||winner.streak===3||winner.streak%10===0))
        this.recordTale(r.kind,msg,winner,[winner,loser],2);
      this.count(r.kind+'胜')
    }else{
      r.reason=r.interrupted?r.interference.target+'被'+r.interference.killer+'截杀':'未分胜负';
      this.history(r.kind+'结束，'+r.reason,r.sites[0]);this.rivalRest=this.time+64
    }
  }
  seekRival(){
    if(this.rival||this.rivalRest>this.time)return;
    if(!this.records.流派入世)return;
    const free=this.people.filter(p=>!p.race&&p.school!=null&&!p.job&&!this.ringReason(p));
    for(const p of free){
      const q=free.find(q=>q.school!==p.school&&Math.hypot(q.x-p.x,q.y-p.y)<=36);
      if(q&&this.startRival(p,q,null,'流派争锋'))return
    }
  }
  schoolFieldStep(p,foe,range,allies){
    if(p.school==null&&(foe.beast||p.rank>=6&&p.spirit>=2))return false;
    const s=p.school??this.styleOf(p);
    if(s===0){
      const rich=this.qiAt(p)>=320;
      if(this.cast(p,foe,range,allies)){
        if(rich&&this.drawQi(p,8))p.castAt=Math.max(this.time+1,(p.castAt||0)-3);
        return true
      }
      if(range<5.6&&range>0&&!p.vines){
        const x=p.x,y=p.y;
        this.displace(p,foe.x,foe.y,this.combatPace(p,.88));
        if(x!==p.x||y!==p.y){p.action='御剑退避';return true}
      }
      return false
    }
    if(s===1&&range>2.7){
      p.action='冲拳';this.go(p,foe,1.05,true);return true
    }
    if(s===2&&(p.school!=null||p.mind?.points>0)&&!foe.beast&&range<=6.4&&!(p.castAt>this.time)){
      const drain=Math.min(foe.mind?.points||0,6+Math.floor(p.rank/3));
      if(drain){foe.mind.points-=drain;this.gainMind(p,drain)}
      p.castAt=this.time+9;p.action='噬魂';
      this.fx.push({type:'术',kind:'火',source:p.uid,targetId:foe.uid,fromX:p.x,fromY:p.y,x:foe.x,y:foe.y,t:0});
      this.hit(p,foe,this.damage(p,foe)*.67+drain*.7,true,true,true,false,drain?'噬魂 · 元神−'+drain:'噬魂');
      return true
    }
    if(s===3){
      if(p.hp<=50&&!(p.feralUntil>this.time)){
        p.feralUntil=this.time+24;this.count('兽化');this.effect(p,'兽化','#ff9e66')
      }
      if(p.feralUntil>this.time)p.hp=Math.min(100,p.hp+.7);
      if(p.feralUntil>this.time&&range<=2.7&&(this.time+p.uid)%5===0){
        const targets=[foe];
        for(const q of this.people){
          if(targets.length>=3)break;
          if(q===p||q===foe||q.hp<=0||q.ascended||q.age<5||q.job?.aboard||q.job?.captive)continue;
          if(Math.hypot(foe.x-q.x,foe.y-q.y)>3.5)continue;
          if(q.beast||this.canFightHuman(p,q))targets.push(q)
        }
        for(const t of targets){
          this.effect(t,'击','#ffac73');this.hit(p,t,this.damage(p,t))
        }
        return true
      }
    }
    return false
  }
  afterPossession(host,old){
    super.afterPossession(host,old);
    delete host.claimThrone;delete host.streak;delete host.school;delete host.harvest;delete host.feralUntil
  }
}
if(typeof module!=='undefined')module.exports=Rivals;

;
'use strict';
// Keep identities and provenance in the world. All ranks, loot and heirs are
// resolved from the current roster, including after loading an older save.
const legendRef=p=>({uid:p.uid,soul:p.soul,name:p.name});
class Legends extends (typeof module==='undefined'?Rivals:require('./rivals.js')){
  favoriteActor(){return this.favorite&&this.rivalActor(this.favorite)}
  chooseFavorite(p){
    if(!p||p.beast||this.person(p.uid)!==p)return false;
    if(this.favoriteActor()!==p){
      this.favorite=legendRef(p);
      this.recordRise(true)
    }
    return true
  }
  giftTo(p,kind,value){
    if(p?.job?.duelField)return false;
    if(kind==='favor'){
      // Validate the entire package before replacing any possessions.
      if(!p||p.beast||this.person(p.uid)!==p||p.job?.smithUid||p.job?.trial||p.job?.aboard||p.job?.captive)return false;
      super.giftTo(p,'root','混沌');
      super.giftTo(p,'book',1);
      if(p.rank<5)super.giftTo(p,'rank',5);
      super.giftTo(p,'relic',1);
      this.floodQi(p);
      this.chooseFavorite(p);p.endowed=true;
      this.history('旧神偏爱'+p.name+'，赐混沌灵根、赤霄经与流火印',p);
      return '已赐混沌灵根、赤霄定本、三品流火印，脚下降下帝流浆'
    }
    const msg=super.giftTo(p,kind,value);
    if(!msg)return msg;
    if(kind==='name'){
      if(this.favoriteActor()===p)this.favorite.name=p.name;
      for(const q of this.people){
        const line=q.lines?.find(l=>l.id===p.uid);
        if(line)line.name=p.name
      }
    }else{
      p.endowed=true;
      if(p.school==null&&kind!=='restore')this.chooseFavorite(p)
    }
    return msg
  }
  wild(p){return !p.endowed&&!p.blessed&&p.school==null&&p!==this.favoriteActor()}
  riseOf(p){
    const a=this.climbs?this.climbs[p.uid]:this.rising;
    return a&&a.uid===p.uid&&a.soul===p.soul&&this.year-a.year<=8&&this.wild(p)?a:null
  }
  recordRise(reset=false){
    // Compare actual year-end standings. Never roll, spawn or buff a challenger.
    const rows=this.leaders(),before=this.standings||{},now={},climbs={};
    let best;
    rows.forEach(({p,value},i)=>{
      const pos=i+1,old=before[p.uid];
      now[p.uid]=[p.soul,pos,p.rank,p.wins,value,p.awakenedLine||0];
      if(reset||pos>10||!old||old[0]!==p.soul||!this.wild(p))return;
      const last=this.riseOf(p);
      if(last&&last.from>pos)climbs[p.uid]=last;
      if(old[1]<=pos)return;
      const kills=p.wins-old[3],gain=p.rank-old[2];
      const awake=p.awakenedLine&&old[5]!==p.awakenedLine;
      if(!kills&&!gain&&!awake&&!(value>=old[4]*1.15))return;
      const score=Math.min(15,old[1]-pos)+5*kills+gain*2+2*(10-pos);
      const event={...legendRef(p),score,pos,from:old[1],kills,gain,year:this.year};
      if(awake)event.awake=true;
      climbs[p.uid]=event;
      if(!best||score>best.score)best=event
    });
    this.standings=now;this.climbs=climbs;
    if(reset)delete this.rising;
    if(!best)return;
    this.rising=best;
    const p=this.rivalActor(best);
    const text='黑马'+p.name+'从第'+best.from+'冲到天榜第'+best.pos+
      (best.awake?'，祖脉觉醒':best.kills?'，一年胜'+best.kills+'场':best.gain?'，晋入'+this.realm(p):'，战力大涨');
    this.story(p,text);this.log(text,p);
    if(best.pos===1)this.recordTale('天榜登顶',text,p,[p],2)
  }
  challenger(rows){
    const star=this.favoriteActor(),target=star&&this.styleOf(star);
    const field=target===2&&this.fieldAt(star);
    const vsSoul=target===2?[field&&this.qiAt(field[1])>=320 ? .4 : 0,-.22,0,.8]:null;
    let top,high=0;
    // Rank contenders by their actual condition and matchup. A fast climber
    // can edge out a close rival, but cannot displace a much stronger one.
    for(const {p,value} of rows){
      if(top&&value*2<high)break;
      if(this.ringReason(p)||!this.wild(p))continue;
      const style=this.styleOf(p),up=this.riseOf(p);
      // A transformed beast resists more than half of soul damage. A sword
      // cultivator can cast faster on rich terrain. These weights only sort
      // invitations and never change either fighter's stats or simulate a fight.
      const counter=(target===0||target===3)&&style===1||target===1&&style===2;
      const matchup=vsSoul?vsSoul[style]:(counter ? .22 : 0);
      const form=(up ? .12 : 0)+Math.min(4,p.wins)*.04+matchup+(star&&p.enemy===star.uid ? .25 : 0);
      const score=value*(.25+.75*p.hp/100)*Math.min(2,1+form);
      if(score>high){top=p;high=score}
    }
    return top
  }
  // An inherited crest already grants a real power via Powers.imperialArt.
  // A mature descendant can awaken it once, even if the founder is gone.
  mindYear(p){
    super.mindYear(p);
    const line=p.lines?.[0];
    if(!line?.crest||line.id===p.uid||line.share<75||p.age<12||p.home||!p.rank||
      p.beast||p.hp<=0||p.job?.captive||p.awakenedLine)return;
    p.awakenedLine=line.id;p.gift=Math.max(2.3,p.gift);
    this.gainMind(p,36);p.xp=Math.max(this.need(p),p.xp);
    const text=p.name+'返祖，觉醒'+line.name+'帝脉，修为盈满';
    this.story(p,text);this.familyEvent(p,text);this.history(text,p);
    this.recordTale('帝脉返祖',text,p,[p],2);
    this.count('帝脉返祖');this.effect(p,'帝脉返祖','#ffdc89')
  }
  kill(p,q){
    // The ordinary kill can transfer the actual item before passOn runs.
    if(!q.beast){
      q.fellTo=legendRef(p);
      if(q.item)q.lostRelic={id:q.item.id,type:q.item.type}
    }
    super.kill(p,q)
  }
  passOn(p){
    const notable=!p.ascended&&(p.rank>=18||p.job?.duelField||p.streak||p.endowed||
      p.uid===this.favorite?.uid||p.awakenedLine);
    const book=this.edition(p);
    let entry;
    if(notable){
      entry={...legendRef(p),year:this.year,x:p.x,y:p.y,team:p.team,rank:p.rank,wins:p.wins,
        killer:p.fellTo,item:p.lostRelic||(p.item&&{id:p.item.id,type:p.item.type}),
        volume:book?.id,title:book&&this.volumeTitle(book)};
    }
    super.passOn(p);
    if(!entry)return;
    const chosen=p.uid===this.favorite?.uid||this.destined?.(p);
    if(p.rank===20||p.rank>=5&&(chosen||p.rank>=18)&&book){
      const at=this.dry(p.x,p.y)?p:this.near(p.x,p.y,12);
      if(at){
        const radius=p.rank===20?9:16;
        let vein=this.springs.find(v=>Math.hypot(v.x-at.x,v.y-at.y)<radius);
        if(!vein&&this.springs.length<48&&(p.rank===20||chosen)){
          vein=this.spring(at);entry.newSpring=true
        }
        // Earlier saves only recorded inscriptions from emperors.
        const keepEmp=p.rank<20&&vein?.inscription&&(vein.founder?.rank??20)===20;
        if(vein&&!keepEmp){
          entry.spring=this.springs.indexOf(vein);
          vein.founder={...legendRef(p),rank:p.rank};
          // A rubbing of one edition, never a duplicate of the physical relic.
          if(book)vein.inscription=book;else delete vein.inscription;
          const msg=p.rank===20?
            p.name+'帝陨，'+(entry.newSpring?'战场化为灵脉':'灵气归入旧脉')+(book?'，留下《'+entry.title+'》':''):
            p.name+'陨落，'+(entry.newSpring?'灵气凝为新脉':'遗泽归入旧脉')+(book?'，留下《'+entry.title+'》':'');
          this.history(msg,vein)
        }
      }
    }
    const list=this.fallen??=[];
    list.unshift(entry);
    if(list.length>24){
      // A single swarm should not displace every emperor from the archive.
      let i=list.length-1;
      const keep=this.favorite?.uid;
      while(i>=0&&(list[i].uid===keep||list[i].rank===20))i--;
      if(i<0)i=list[list.length-1].uid===keep?list.length-2:list.length-1;
      list.splice(i,1)
    }
  }
  meditate(p,spring){
    super.meditate(p,spring);
    const v=spring?.inscription;
    if(!v||!p.rank||p.beast||p.home||p.rank>=10||this.edition(p)?.id===v.id||
      (this.edition(p)&&p.book!==v.book))return;
    if(p.book!==v.book)this.switchManual(p,v.book);
    if(!this.inheritVolume(p,{book:v.book,volume:v}))return;
    this.learnFolio(p);
    const entry=this.fallen?.find(e=>e.uid===spring.founder.uid&&e.soul===spring.founder.soul&&e.volume===v.id);
    if(entry)entry.reader={...legendRef(p),year:this.year};
    delete spring.inscription;
    this.history(p.name+'在'+spring.founder.name+'陨落之地悟得《'+this.volumeTitle(v)+'》',p);
    this.effect(p,entry&&entry.rank<20?'悟遗卷':'得帝书','#ffd986')
  }
  traces(entry){
    const rows=[];
    for(const p of this.people){
      if(p.beast||p.hp<=0||p.ascended)continue;
      const tags=[];
      if(p.soul===entry.soul)tags.push(p.possessed?'夺舍':'转世');
      if(p.parent===entry.uid||p.second===entry.uid)tags.push('子嗣');
      if(p.master===entry.uid)tags.push('亲传');
      if(entry.reader?.uid===p.uid&&entry.reader.soul===p.soul)tags.push('灵脉悟卷');
      const line=p.lines?.find(l=>l.id===entry.uid);
      if(line)tags.push((line.crest?'帝脉':'祖脉')+line.share+'%');
      const book=this.edition(p);
      if(entry.volume&&book?.id===entry.volume)tags.push('持原卷');
      else if(entry.volume&&book?.prior?.includes(entry.volume))tags.push('承续改本');
      if(entry.item&&entry.item.id===p.item?.id)tags.push('持'+this.relicName(p.item));
      if(tags.length)rows.push({p,tags})
    }
    return rows.sort((a,b)=>b.tags.length-a.tags.length||b.p.rank-a.p.rank||a.p.uid-b.p.uid)
  }
  avenger(entry,heirs=this.traces(entry)){
    const killer=entry.killer&&this.rivalActor(entry.killer);
    if(!this.ringEligible(killer))return;
    // A stolen book or relic alone does not make its holder a grieving heir.
    const kin=heirs.filter(({p})=>p!==killer&&p.enemy===killer.uid&&this.ringEligible(p)&&
      (p.parent===entry.uid||p.second===entry.uid||p.master===entry.uid));
    return (kin.find(({p})=>!this.ringReason(p))||kin[0])?.p
  }
}
if(typeof module!=='undefined')module.exports=Legends;

;
'use strict';
// An opt-in lifetime, keyed to BOTH the body and its soul. No second character
// sheet: rank, progress, wounds, skills and possessions all live on the map.
const threadOf=p=>({uid:p.uid,soul:p.soul,name:p.name});
const sameLife=(a,b)=>!!a&&!!b&&a.uid===b.uid&&a.soul===b.soul;
const mandateCuts=[
  {name:'万剑归宗',tip:'汲取地气，飞剑贯穿群敌',color:'#65efff'},
  {name:'撼天神拳',tip:'突进破盾，拳罡护身',color:'#ffb551'},
  {name:'黄泉引渡',tip:'噬魂穿盾，残血反扑',color:'#dca0ff'},
  {name:'白虎裂天',tip:'化兽横扫，半血狂暴',color:'#97ffb7'}
];
class Mandate extends (typeof module==='undefined'?Legends:require('./legends.js')){
  static ref=threadOf;
  static same=sameLife;
  destined(p){return sameLife(this.mandate,p)&&!this.mandate.end}
  chosenOne(){return this.mandate&&!this.mandate.end?this.rivalActor(this.mandate):null}
  mandateArt(p){return mandateCuts[this.styleOf(p)]}
  mandateFall(d=this.mandate){return d&&(this.fallen?.find(f=>sameLife(d,f))||d.fall)}
  mandateHeirs(entry=this.mandateFall()){
    if(!entry)return [];
    return this.traces(entry).filter(({p,tags})=>!sameLife(p,entry.killer)&&
      tags.some(tag=>!tag.startsWith('持')||tag==='持原卷'))
  }
  // Follow actual succession links when an entire generation has no one
  // eligible. Unrelated past favorites do not join this family tree.
  succession(){
    let d=this.mandate;
    const fall=this.mandateFall(d);
    if(!fall)return;
    const first={entry:fall,rows:this.mandateHeirs(fall),no:d.no};
    const available=({p})=>!this.mandateReason(p);
    if(first.rows.some(available))return first;
    for(const a of this.mandateHistory||[]){
      if(!sameLife(d.predecessor,a)||d.predecessor.no&&d.predecessor.no!==a.no)continue;
      d=a;
      const entry=this.mandateFall(d);
      if(!entry)continue;
      const rows=this.mandateHeirs(entry);
      if(rows.some(available))return {entry,rows,no:d.no}
    }
    return first
  }
  mandateReason(p){
    if(!p||p.beast||this.person(p.uid)!==p)return '此人已不在人间';
    if(p.age<12)return '年满十二方可承命';
    if(this.destined(p))return '此人已承天命';
    if(this.rival&&this.inRing(this.chosenOne()))return '先等天命之战结束';
    const j=p.job;
    if(j?.trial)return '渡劫结束后可承命';
    if(j?.duelField||j?.rival||j?.clash||j?.front||j?.captive||j?.aboard||j?.cargo||
      j?.smithUid||p.duty&&!p.home||p.duty?.convoy||p.duty?.guardFor||p.duty?.aboard)return '身负要务，暂不能承命';
    return ''
  }
  // All requests from the page and the HUD enter here. Commands re-check
  // identity and eligibility against the live roster, including mid-battle.
  mandateCommand(key,args={}){
    const p=this.chosenOne();
    if(key==='choose'){
      const a=args.actor,style=args.style??this.styleOf(a||{});
      const why=this.mandateReason(a);
      if(why)return why;
      if(!Number.isInteger(style)||!mandateCuts[style])return '请重新选择流派';
      if(args.name!=null&&(typeof args.name!=='string'||!/^[\p{Script=Han}a-zA-Z0-9·]{1,8}$/u.test(args.name)))return '名字限一至八个汉字、字母、数字或间隔号';
      return this.bestowMandate(a,style,args.name)
    }
    if(!p)return '天命已断，请另选传人';
    if(key==='stop'){
      delete this.mandate.expedition;return ''
    }
    if(key==='gate')return this.openSkyGate(args.gate,!!args.chain);
    if(this.inRing(p))return '真身交手中，天道不可插手';
    if(key==='rain'){
      if(p.job?.captive||p.job?.aboard)return '受困时不能降下帝流浆';
      const n=this.floodQi(p);
      if(p.job?.trial&&p.job.mandate){
        p.job.rain=true;
        this.effect(p,'天雨护道','#ffe796')
      }
      this.mandate.lastRain={at:this.time,n};
      return ''
    }
    if(key==='release'){
      this.endMandate('归隐',p);
      return ''
    }
    return '未知天命操作'
  }
  // A bounded chronicle survives the ordinary 16-entry personal history.
  verse(kind,text,extra={}){
    const d=this.mandate;
    const row={at:this.time,year:this.year,kind,text,...extra};
    d.chapters.unshift(row);
    if(d.chapters.length>56)d.chapters.pop();
    return row
  }
  endMandate(why,p){
    const d=this.mandate;
    if(!d||d.end)return;
    delete d.expedition;
    if(p){
      if(p.job?.mandate&&!p.job.trial)this.endJob(p);
      if(p.job?.mandate)delete p.job.mandate;
      d.rank=p.rank;d.wins=p.wins;d.name=p.name;
      delete p.cutAt
    }
    d.end=why;d.until=this.year;
    this.verse('end',d.name+' · '+why)
  }
  bestowMandate(p,style,name){
    const prev=this.mandate;
    const lineage=prev&&this.succession(),kin=lineage?.entry;
    const ties=lineage?.rows.find(row=>row.p===p)?.tags;
    if(prev){
      if(!prev.end)this.endMandate('天命易主',this.chosenOne());
      const history=this.mandateHistory??=[];
      history.unshift({...prev,chapters:prev.chapters.slice(0,12)});
      if(history.length>16)history.pop()
    }
    if(p.job)this.endJob(p);
    if(p.home){this.lostGoods(p);this.leaveHome(p)}
    if(name&&name!==p.name)this.giftTo(p,'name',name);
    if(p.school!==style)this.giftTo(p,'school',style);
    this.chooseFavorite(p);
    const d=this.mandate={...threadOf(p),year:this.year,at:this.time,no:(prev?.no||0)+1,
      first:p.rank,rank:p.rank,style,base:p.wins,wins:p.wins,chapters:[],seals:[],rounds:0};
    if(ties){
      d.predecessor={...threadOf(kin),no:lineage.no};
      if(kin.killer)d.foe=kin.killer;
      if(kin.item)d.heirloom=kin.item
    }
    this.giftTo(p,'root','混沌');
    // Preserve the player's physical item, edition number and inscriptions.
    if(!this.edition(p))this.giftTo(p,'book',p.book??1);
    this.giftTo(p,'relic',p.item?.type??1);
    this.floodQi(p);
    this.gainMind(p,24);
    p.hp=100;
    this.count('天命加身');
    const text=(ties?kin.name+'的'+ties[0]+'，':'')+this.realm(p)+p.name+'承天命，入'+this.schoolList()[style].name+'一道';
    this.verse('chosen',text,{rank:p.rank});
    this.history(text,p);this.story(p,text);
    if(p.rank>=5)this.passTorch(p);
    this.mandatePractice(p);
    return ''
  }
  giftTo(p,kind,value){
    const result=super.giftTo(p,kind,value);
    if(result&&this.destined(p)){
      const d=this.mandate;
      d.name=p.name;d.style=this.styleOf(p);
      if(p.rank!==d.rank)this.newMandateRank(p)
    }
    return result
  }
  // Give a real student a chance to carry the book. Never replace somebody
  // else's master. Children and existing disciples have priority.
  passTorch(p){
    const d=this.mandate;
    if(d.student&&this.rivalActor(d.student))return;
    const priority=a=>a.parent===p.uid||a.second===p.uid?0:a.master===p.uid?1:2;
    const q=this.people.filter(a=>a!==p&&!a.beast&&!a.home&&a.hp>0&&!a.ascended&&a.age>=12&&
      a.rank<p.rank&&!a.job?.captive&&!a.job?.aboard&&!a.job?.duelField&&a.enemy!==p.uid&&
      (priority(a)<2||!a.master&&(a.team===p.team||!a.team)&&Math.hypot(a.x-p.x,a.y-p.y)<=42))
      .sort((a,b)=>priority(a)-priority(b)||Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)||a.uid-b.uid)[0];
    if(!q)return;
    if(!q.master){q.master=p.uid;q.masterName=p.name;this.count('拜师')}
    this.impart(p,q);
    d.student=threadOf(q);
    const msg=p.name+'传道于'+q.name+(this.edition(q)?.id===this.edition(p)?.id?'，授予《'+this.bookName(p.book)+'》':'');
    this.verse('student',msg);this.story(p,msg);this.story(q,msg)
  }
  newMandateRank(p){
    const d=this.mandate;
    d.rank=p.rank;
    if(p.rank&&!p.arts?.length)this.learnArt(p,p.root,'天命初醒');
    if(p.rank&&this.canChannel(p))p.spirit=this.spiritLimit(p);
    if(p.rank>=5&&[5,10,16,20].includes(p.rank))this.passTorch(p);
    const name=this.realm(p);
    const lead=p.rank===20?'证道仙帝':p.rank===10?'飞升登仙':'突破至'+name;
    this.verse('rank',p.name+lead+(p.rank===5?'，悟得'+this.mandateArt(p).name:''),{rank:p.rank});
    if(p.rank===20)this.history('天命所归，'+p.name+'证道仙帝，三界门户尽开',p)
  }
  odds(p){
    const base=super.odds(p);
    if(!this.destined(p)||p.rank<2)return base;
    // Still use the world's normal breakthrough roll, pill, shrine and ward.
    const peak=this.trialRule(p);
    return Math.max(base,Math.min(.99,(peak?(p.rank===19?.90:.94):.975)+this.qiAt(p)/10000))
  }
  damage(p,q){
    const n=super.damage(p,q);
    if(!this.mandate||this.mandate.end)return n;
    if(this.destined(p))return n*(1+.013*p.rank+.05*this.mandate.seals.length);
    if(this.destined(q))return n*(1-.008*q.rank);
    return n
  }
  mandatePractice(p){
    if(!p||p.rank>=20||p.job||p.claimThrone||p.home||p.duty||p.age<12)return;
    this.schedule(p,'天命修行',p,{mandate:true,until:this.time+512})
  }
  // Only this one body can concentrate years of training into a few breaths.
  // Hostile encounters, captivity and ordinary jobs can interrupt the practice.
  work(p){
    const j=p.job;
    if(!j.mandate)return super.work(p);
    if(!this.destined(p)||j.team!==p.team||p.rank>=20||p.claimThrone){this.endJob(p);return false}
    if(j.trial){
      const rule=this.trialRule(p);
      if(!rule){this.endJob(p);return false}
      p.action='渡'+rule.title;
      j.pulse+=8;
      if(j.pulse%16===0)this.effect(p,rule.title,rule.color);
      if(j.pulse>=rule.waves*16){
        this.finishTrial(p,j);
        if(p.hp<=0)this.mandate.failedTrial=rule.title;
        if(p.hp>0&&p.rank===this.mandate.rank&&!p.claimThrone&&!this.summitFull(p))
          this.verse('fail',rule.title+'受阻，重聚灵气')
      }
      return true
    }
    if(this.summitFull(p)&&p.xp>=this.need(p)){this.waitForSummit(p);return true}
    p.action='天命修行';
    this.meditate(p,this.springs.find(v=>!v.dormant&&Math.hypot(p.x-v.x,p.y-v.y)<9));
    const need=this.need(p),rich=this.qiAt(p)>=320;
    const gain=need*(p.rank<6?.06:.032);
    if(this.qiAt(p)<60){
      if(!(p.retreatAfter>this.time))this.seekRetreat(p);
      if(p.goal?.retreat&&Math.hypot(p.x-p.goal.x,p.y-p.goal.y)>1.6){
        p.action='避荒寻灵';this.go(p,p.goal,p.rank>=3?1.25:.9,true);return true
      }
    }
    this.cultivate(p,gain,rich);
    if(p.xp>=need){
      if(this.trialRule(p)){
        if(this.summitFull(p)){this.waitForSummit(p);return true}
        const rule=this.trialRule(p);
        this.schedule(p,'原地渡劫',p,{trial:true,mandate:true,pulse:0,high:this.elevation(p)===6,until:this.time+220,name:'天命台'});
        this.verse('trial',p.name+'引来'+rule.title,{rank:p.rank});
        this.report('登峰',p,p.name+'在原地引动'+rule.title)
      }else if(p.rank>=4)this.seekRealm(p);
      else if(this.attempt(p)){
        p.xp=0;p.rank++;(p.breakYears??={})[p.rank]=this.year;
        if(p.rank>=3){this.learnFolio(p);this.writeVolume(p)}
        this.story(p,'突破至'+this.realm(p));this.effect(p,this.realm(p))
      }else{
        p.xp=0;p.hp=Math.max(1,p.hp-32);this.verse('fail','破境受阻，气血受损')
      }
    }
    return true
  }
  trialInfo(p,j=p.job,allies=this.trialGuards(p)){
    const info=super.trialInfo(p,j,allies);
    if(j.rain&&j.mandate&&this.destined(p)){
      info.aid+=.08;info.chance=Math.min(.99,info.chance+.08)
    }
    return info
  }
  // The world's end-of-tick hook runs even with the page closed or at high speed.
  settleMandate(){
    const d=this.mandate;
    if(d.end)return;
    const p=this.chosenOne();
    if(!p){this.endMandate('神魂离体');return}
    if(d.rank!==p.rank)this.newMandateRank(p);
    d.wins=p.wins;d.style=this.styleOf(p);
    if(d.foe&&!this.rivalActor(d.foe)&&!d.avenged)d.foeGone=true;
    if(p.rank>=20&&p.job?.mandate)this.endJob(p);
    if(d.expedition&&!this.rival&&this.time>=d.expedition.next){
      const k=this.nextSkyGate(),preview=k>=0&&this.gateInfo(k),trip=d.expedition;
      // Allies can ask a living emperor to carry a treaty between gates.
      // Honour the protected trip, and keep only an already confirmed chain.
      if(preview?.why&&preview.waitable){
        if(trip.waiting!==preview.why)this.verse('hold',preview.why+'，待命续闯'+preview.name);
        trip.waiting=preview.why;
        trip.next=this.time+4
      }else{
        const why=k<0?'':this.openSkyGate(k,true);
        if(why||k<0){
          delete d.expedition;
          if(why)this.verse('hold',why+'，连战中止')
        }
      }
    }
    this.mandatePractice(p)
  }
  // When an heir wins the original relic back, first find a safe home for
  // the outgoing item. Never delete or duplicate gear just to force a swap.
  recoverHeirloom(p,q){
    const d=this.mandate;
    if(!sameLife(d.foe,q)||!q.item||q.item.id!==d.heirloom?.id||!p.item||p.item.level<q.item.level)return;
    const student=d.student&&this.rivalActor(d.student);
    const free=a=>a&&a!==p&&a!==q&&!a.item&&!a.beast&&!this.ringReason(a);
    const pupil=free(student)?student:this.people.find(a=>free(a)&&
      (a.master===p.uid||a.parent===p.uid||a.second===p.uid||p.team&&p.team===a.team));
    const s=this.sect(p.team);
    if(pupil&&this.transfer(pupil,p.item,'传宝')){
      this.verse('student',p.name+'将'+this.relicName(p.item)+'传给'+pupil.name);
      p.item=null
    }else if(s&&!s.ruin&&!s.relics?.length||(!s||s.ruin)&&this.openRifts(p).length)this.retireRelic(p)
  }
  kill(p,q){
    if(this.destined(p)&&this.mandate.heirloom)this.recoverHeirloom(p,q);
    super.kill(p,q);
    if(this.destined(p)&&q.killer===p.uid){
      const d=this.mandate,revenge=sameLife(d.foe,q);
      if(revenge)d.avenged=true;
      const got=q.lostRelic&&q.lostRelic.id===p.item?.id;
      if(revenge&&got&&p.item.id===d.heirloom?.id)d.recovered=p.item.id;
      this.verse('kill',(revenge?'替'+d.predecessor.name+'报仇，':'')+'斩杀'+q.name+
        (got?(revenge&&d.recovered?'，夺回遗宝':'，夺得')+this.relicName(p.item):''),{victim:threadOf(q)});
      d.wins=p.wins
    }
  }
  passOn(p){
    const chosen=this.destined(p);
    super.passOn(p);
    if(!chosen)return;
    const d=this.mandate;
    const fall=this.mandateFall(d);
    if(fall)d.fall={...fall};
    const cause=d.fall?.killer?'败于'+d.fall.killer.name:d.failedTrial?'未渡过'+d.failedTrial:
      p.age>this.lifespan(p)?'寿元耗尽':'身陨道消';
    this.endMandate(cause,p);
    this.history('天命陨落，'+p.name+cause,p)
  }
}
if(typeof module!=='undefined')module.exports=Mandate;

;
'use strict';
// Previewing a gate never consumes randomness or creates a resident. Once a
// lord crosses, the same UID stays in this world until that person dies.
const skyGates=[
  {name:'人界 · 万妖山',title:'群妖围山',style:3,open:5,base:5,cap:10,years:4,
    kings:['焚山君','赤犀王','烛荒','赤城君'],threat:'群妖围攻，妖王半血兽化'},
  {name:'魔界 · 九幽渊',title:'百魔夜行',style:2,open:10,base:11,cap:17,years:5,
    kings:['夜无赦','冥烛','渡魂使','白骨侯'],threat:'魔主吸魂穿盾，残血杀意更盛'},
  {name:'仙界 · 凌霄殿',title:'天外有天',style:0,open:18,base:19,cap:20,years:12,
    kings:['太微帝君','玄穹上尊','执天君','北辰仙尊'],threat:'帝剑裂甲，在灵地出招更快'}
];
const gateArts=['焚山踏','夺魂灯','天门一剑'];
class SkyGates extends (typeof module==='undefined'?Mandate:require('./mandate.js')){
  // When the third seal falls, a real climber from the year-end standings
  // can absorb the spilled qi. There is no new spawn, fixed rank or forced war.
  skyChallenger(){
    const d=this.mandate;
    if(!d||d.end||!d.echo||d.echo.end)return;
    const q=this.rivalActor(d.echo);
    return q&&this.wild(q)&&q
  }
  isChallenger(p){
    const d=this.mandate;
    return !!d?.echo&&!d.end&&!d.echo.end&&SkyGates.same(d.echo,p)&&this.wild(p)
  }
  cultivate(p,amount,vein=false){
    if(this.isChallenger(p)&&p.rank<20&&this.qiAt(p)>0){
      // The contender still has to find time to train, travel to peaks,
      // survive tribulations and obey any limit on available seats.
      amount=Math.max(amount,this.need(p)*.085)
    }
    return super.cultivate(p,amount,vein)
  }
  odds(p){
    const base=super.odds(p);
    if(!this.isChallenger(p)||this.qiAt(p)<=0)return base;
    return Math.max(base,this.trialRule(p)?.86:.94)
  }
  settleMandate(){
    super.settleMandate();
    const d=this.mandate;
    if(d.end||!d.rounds)return;
    const prev=d.echo,q=this.skyChallenger();
    if(q){
      if(prev.rank!==q.rank){
        prev.rank=q.rank;
        if([5,10,15,19,20].includes(q.rank)){
          const msg='黑马'+q.name+'借破界灵潮踏入'+this.realm(q)+'，已胜 '+q.wins+' 场';
          this.verse('rise',msg);this.history(msg,q)
        }
      }
      return
    }
    if(prev&&!prev.end){
      prev.end=this.rivalActor(prev)?'另得天眷':'陨落';
      this.verse('rise','黑马'+prev.name+prev.end+'，破界灵潮消散')
    }
    if(prev?.round===d.rounds||this.time!==d.bout?.end&&this.time%16)return;
    let best,actor;
    for(const row of Object.values(this.climbs||{})){
      const a=this.rivalActor(row);
      if(!a||!a.rank||a.rank===20||a.home||!this.riseOf(a))continue;
      if(!best||row.score>best.score||row.score===best.score&&row.pos<best.pos){best=row;actor=a}
    }
    if(!best)return;
    d.echo={...best,round:d.rounds,start:actor.rank,rank:actor.rank,since:this.year};
    const msg=actor.name+'从天榜第'+best.from+'冲至第'+best.pos+'，接住三界散落的灵潮';
    this.verse('rise',msg);this.history(msg,actor);this.story(actor,msg);this.effect(actor,'破界灵潮','#88fdec')
  }
  nextSkyGate(){return skyGates.findIndex((_,i)=>!this.mandate.seals.includes(i))}
  gateInfo(i){
    const g=skyGates[i],d=this.mandate,p=this.chosenOne();
    if(!g||!d)return;
    const record=this.gateKings?.[i],resident=record&&this.rivalActor(record);
    // A surviving lord can become the player's next champion. The vacant
    // throne then goes to a successor, without removing the former lord.
    const lord=resident===p?null:resident;
    const tier=d.rounds+(d.seals.length===3?0:1);
    const count=record?.count||0;
    const elapsed=this.year-(record?.year??d.year);
    const won=d.seals.includes(i);
    const past=won&&d.conquests?.[i];
    const name=past?.name||lord?.name||g.kings[(count+(this.seed%4))%4];
    const growth=Math.floor(Math.max(0,elapsed)/g.years);
    const rank=past?.rank||lord?.rank||Math.min(20,g.cap,g.base+growth+Math.min(6,d.rounds*2));
    const minions=past?past.minions:lord?0:i===0?Math.min(12,5+2*d.rounds,Math.max(0,399-this.people.length)):0;
    let why='',waitable=false;
    if(!p)why='请先选定天命之人';
    else if(won)why='此界已破';
    else if(p.rank<g.open)why='境界未至';
    else if(this.rival){why='已有生死斗';waitable=!this.inRing(p)}
    else if(this.ringReason(p)){why=this.ringReason(p);waitable=true}
    else if(lord&&this.ringReason(lord)){why=lord.name+this.ringReason(lord);waitable=true}
    else if(!lord&&this.people.length+minions+1>400){why='本界已满';waitable=true}
    else if(!this.rivalSites(p,lord||p))why='请先造出一片陆地';
    const threat=i===0&&!minions?'妖王独战，半血兽化':g.threat;
    return {...g,i,tier,name:g.name,enemy:name,rank,minions,won,lord,why,waitable,threat}
  }
  gateSoldier(where,style,rank,name,boss=-1){
    const rule=this.schoolList()[style],p=this.spawn(where,0,false,null,name);
    Object.assign(p,{age:Math.max(18,p.age),school:style,blood:[0,1,2,3][style],
      nature:rule.nature,book:rule.book,root:rule.root,elements:['金','木','水','火','土'].map(k=>k===rule.root?100:0)});
    if(this.kingdoms){p.outworld=true;delete p.folk}
    if(style===3)p.origin='青木妖王';
    if(boss>=0)p.gateOrigin=boss;
    this.giftTo(p,'rank',rank);
    for(const k of rule.arts)this.learnArt(p,k,'破界入世');
    p.spirit=this.spiritLimit(p);
    if(boss>=0){
      p.mind=rank>=18?{level:3,points:112}:rank>=10?{level:2,points:68}:{level:1,points:38};
      this.story(p,'自'+skyGates[boss].name+'跨入山海');
      if(style===2)p.harvest=Math.min(6,2+this.mandate.rounds)
    }
    return p
  }
  openSkyGate(i,chain=false){
    const d=this.mandate,p=this.chosenOne();
    if(!p||!Number.isInteger(i)||!skyGates[i])return '界门未开';
    if(chain&&(p.rank<20||i!==this.nextSkyGate()))return '证道仙帝后，可自第一道未破的界门连战';
    const preview=this.gateInfo(i);
    if(preview.why)return preview.why;
    // Complete validation before recruiting anyone or consuming a serial.
    const points=this.rivalSites(p,preview.lord||p);
    const at=points.slice().sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).pop();
    const king=preview.lord||this.gateSoldier(at,preview.style,preview.rank,preview.enemy,i);
    if(!preview.lord){
      const kings=this.gateKings??=[null,null,null];
      kings[i]={...SkyGates.ref(king),count:(kings[i]?.count||0)+1,year:this.year}
    }
    const foes=[];
    for(let k=0;k<preview.minions;k++){
      const theta=2*Math.PI*k/preview.minions;
      const place={x:at.x+Math.cos(theta)*2.5,y:at.y+Math.sin(theta)*2.5};
      foes.push(this.gateSoldier(this.dry(place.x,place.y)?place:at,3,Math.min(5,1+Math.floor(k/2)+d.rounds)))
    }
    foes.push(king);
    if(!this.startRival(p,foes[0],null,'破界 · '+preview.name,foes.slice(1)))return '暂时无法开战';
    const r=this.rival;
    r.breach={i,king:{...SkyGates.ref(king),rank:king.rank},tier:d.rounds+1,hero:SkyGates.ref(p),foes:foes.map(SkyGates.ref),at:this.time};
    if(chain)d.expedition={next:this.time};else delete d.expedition;
    this.verse('gate',p.name+'破开'+preview.name+'，迎战'+king.name,{gate:i});
    this.count('破界');return ''
  }
  mandateCommand(key,args={}){
    if(key==='next'){
      const d=this.mandate;
      if(!this.chosenOne()||d.seals.length!==3||this.rival)return '需先破尽三界';
      d.seals=[];delete d.conquests;this.verse('round','第 '+(d.rounds+1)+' 重天，界主将更强');
      return ''
    }
    if(key==='duel'){
      const p=this.chosenOne(),q=args.actor;
      if(!p||!q||p===q||!this.ringEligible(q)||this.rival)return '此人暂不能应战';
      const why=this.ringReason(p)||this.ringReason(q);
      if(why)return why;
      if(!this.startRival(p,q,null,SkyGates.same(this.mandate.foe,q)?'血债血偿':'天榜争锋'))return '此地无法开战';
      this.verse('duel',p.name+'对阵'+q.name);
      return ''
    }
    return super.mandateCommand(key,args)
  }
  startRival(a,b,...args){
    const ok=super.startRival(a,b,...args);
    if(ok&&this.mandate){
      const r=this.rival,p=this.chosenOne();
      if(p&&(p===a||p===b)&&this.inRing(p)){
        delete p.cutAt;
        const side=Number(a!==p);
        r.chosen={...SkyGates.ref(p),side,start:p.wins,style:this.styleOf(p)};
        // Record appearances before any kill can replace the front rank.
        r.chosen.faces=r.pair.map((ref,i)=>{
          const q=i?b:a;
          return {...ref,style:this.styleOf(q),boss:q.gateOrigin}
        })
      }
    }
    return ok
  }
  // Accurate skill names and target ids travel with the damage result. The
  // effects layer never rolls for combat or invents a hit while catching up.
  rivalLog(p,name,damage,guard,q,heal){
    super.rivalLog(p,name,damage,guard,q,heal);
    const r=this.rival;
    if(!r.chosen)return;
    const h=r.hits[0];
    h.seq=r.sequence=(r.sequence||0)+1;
    h.targetName=q?.name;h.style=this.styleOf(p);
    if(q?.hp<=0)h.fatal=true
  }
  hit(p,q,n,...args){
    const b=this.rival?.breach;
    if(b){
      if(SkyGates.same(b.king,q)){
        n*=[.19,.46,.47][b.i]
      }else if(SkyGates.same(b.king,p))n*=[.72,.51,.42][b.i]
    }
    return super.hit(p,q,n,...args)
  }
  useMandateArt(p,q,pack,surge=false){
    const style=this.styleOf(p),ring=this.opposedRivals(p,q);
    if(p.rank<5||!surge&&p.cutAt>this.time||this.stoned(p)||q.hp<=0||p.hp<=0)return false;
    const range=Math.hypot(p.x-q.x,p.y-q.y);
    if(range>9)return false;
    if(surge?!this.drawQi(p,96):style===0&&(!p.spirit||!this.drawQi(p,24)))return false;
    const name=(surge?'帝威 · ':'')+this.mandateArt(p).name,magic=style===0||style===2;
    const foes=pack?this.packTargets(p,q,6,[6,3,4,5][style]):ring?[q]:this.powerTargets(p,q,4);
    let damage=0,hits=0,kills=0;
    p.cutAt=this.time+(p.rank===20?9:p.rank>=10?12:15);
    p.action=name;
    if(style===0&&!surge)p.spirit--;
    if(style===1){
      if(range>2.7)this.go(p,q,range-1.6,true);
      p.rock={hp:9+p.rank*.55,until:this.time+8}
    }
    if(style===3&&range>2.7)this.go(p,q,range-1.5,true);
    for(const t of foes){
      if(t.hp<=0||t===p)continue;
      let n=this.damage(p,t)*[1.28,1.25,.81,1.06][style];
      if(surge)n*=1.4;
      if(style===1)delete t.rock;
      if(style===2){
        const drain=Math.min(18,t.mind?.points||0);
        if(drain){t.mind.points-=drain;this.gainMind(p,drain)}
        n+=drain*.75
      }
      if(style===3&&p.hp<=50)n*=1.4;
      const before=t.hp;
      this.hit(p,t,n,style!==3,magic,style===2,false,name);
      if(t.hp<before){
        damage+=before-Math.max(0,t.hp);hits++;
        if(t.hp<=0&&t.killer===p.uid)kills++
      }
    }
    this.count(name);
    // The map and the close-up consume one result. Keep the presentation
    // snapshot detached from the roster and out of persistent world data.
    const burst={type:'命技',actor:p.uid,style,x:p.x,y:p.y,tx:q.x,ty:q.y,t:0,at:this.time};
    if(!ring){
      const {uid,name,beast,school,rank,blood,root,team,origin,gateOrigin}=q;
      burst.field={uid,name,beast,school,rank,blood,root,team,origin,gateOrigin,style:this.styleOf(q),
        damage,hits,kills,fallen:q.hp<=0,remaining:Math.max(0,q.hp)}
    }
    this.fx.push(burst);
    return true
  }
  schoolFieldStep(p,foe,range,allies){
    if(this.destined(p)&&this.useMandateArt(p,foe,false))return true;
    return super.schoolFieldStep(p,foe,range,allies)
  }
  rivalStep(p){
    const r=this.rival,c=r?.chosen;
    if(!c||!this.inRing(p))return super.rivalStep(p);
    const age=this.time-r.at,gate=r.breach;
    const target=this.rivalTarget(p);
    if(!target||Math.hypot(p.x-target.x,p.y-target.y)>9||p.safePass>this.time||target.safePass>this.time)return super.rivalStep(p);
    if(gate&&age<=2){p.action='破界';return}
    if(SkyGates.same(c,p)&&!r.breakAt){
      const q=target;
      // One counter per breach. A depleted battlefield cannot fuel it.
      if(gate&&q&&p.rank===20&&p.hp<=48&&!c.surge&&this.useMandateArt(p,q,r.pack&&!c.side,true)){
        c.surge=this.time;return
      }
      if(q&&this.useMandateArt(p,q,r.pack&&!c.side))return
    }
    if(gate&&SkyGates.same(gate.king,p)){
      const q=this.chosenOne();
      if(gate.i===2&&!gate.castAt)gate.castAt=r.at+8;
      if(q&&!r.breakAt&&!this.stoned(p)&&!(gate.castAt>this.time)&&age>=4){
        const i=gate.i;
        gate.castAt=this.time+[10,9,8][i];
        if(i===0)this.go(p,q,6,true);
        const drain=i===1?Math.min(22,q.mind?.points||0):0;
        if(drain){q.mind.points-=drain;this.gainMind(p,drain)}
        if(i===2)delete q.rock;
        this.hit(p,q,this.damage(p,q)*[1.1,.82,1.22][i]+drain*.5,true,i>0,i===1,false,gateArts[i]);
        this.count(gateArts[i]);return
      }
    }
    super.rivalStep(p)
  }
  damage(p,q){
    const n=super.damage(p,q);
    const b=this.rival?.breach;
    if(!b||!SkyGates.same(b.king,p))return n;
    return n*(1+Math.min(1.4,.17*(b.tier-1)))
  }
  settleRival(){
    const r=this.rival;
    super.settleRival();
    if(!r?.chosen||this.rival||!SkyGates.same(this.mandate,r.chosen))return;
    const d=this.mandate,b=r.breach,p=this.chosenOne();
    const win=r.won===r.chosen.side;
    const text=r.won<0?'未分胜负':win?'胜 · '+Math.ceil(p?.hp||0)+' 血':'陨落';
    d.bout={at:r.at,end:r.end,kind:r.kind,won:r.won,win,gate:b?.i,foe:b?.king||r.pair[1-r.chosen.side],
      kills:(p?.wins??d.wins)-r.chosen.start,hero:r.chosen,hp:r.hp,loot:r.loot,upset:this.upset(r)};
    if(!b||!win||!p){
      delete d.expedition;
      if(p)this.verse('endFight',r.kind+' · '+text);
      return
    }
    if(!d.seals.includes(b.i))d.seals.push(b.i);
    (d.conquests??={})[b.i]={...b.king,minions:b.foes.length-1,kills:d.bout.kills,year:this.year};
    this.pourQi(p,260);
    const heal=Math.min(100-p.hp,36);
    p.hp+=heal;this.gainMind(p,18);
    if(this.canChannel(p))p.spirit=this.spiritLimit(p);
    d.bout.heal=heal;
    const all=d.seals.length===3;
    if(all){d.rounds++;this.count('杀穿三界')}
    const msg=p.name+'斩破'+skyGates[b.i].name+(all?'，杀穿三界 · 第 '+d.rounds+' 重天':'');
    this.verse('victory',msg,{gate:b.i});this.history(msg,p);this.story(p,msg);
    this.recordTale(all?'杀穿三界':'破界',msg,p,[p],2);
    if(all)delete d.expedition;
    else if(d.expedition)d.expedition.next=this.time+18
  }
}
if(typeof module!=='undefined')module.exports=SkyGates;

;
'use strict';
// Capacity of a vein is distinct from the free qi diffusing across the map.
const wildDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const deepReserve=360;
class Wilds extends (typeof module==='undefined'?SkyGates:require('./skygates.js')){
  pursue(p,foe){
    const detour=p.riverBend;
    const path=!!p.job?.clash&&this.dry(foe.x,foe.y)||
      detour?.foe===foe.uid&&detour.until>this.time&&this.dry(foe.x,foe.y);
    if(detour&&(!path||detour.until<=this.time))delete p.riverBend;
    const x=p.x,y=p.y;
    this.go(p,foe,.68,path);
    if(path||p.x!==x||p.y!==y||p.rank>=3&&!p.beast||!this.combatPace(p,.68))return;
    // A direct pursuit can get stuck facing an inlet for years. Use the same
    // land field as travellers until clear of the bend. Never jump over water.
    if(this.reachable(p,foe)){
      p.riverBend={foe:foe.uid,until:this.time+32};
      this.go(p,foe,.68,true)
    }else p.farBank={foe:foe.uid,until:this.time+32}
  }
  releaseMortals(a){
    // The player may use the seats reserved from natural growth.
    if(!this.dry(a.x,a.y)||this.people.length+5>400)return;
    const first=!this.people.some(p=>!p.beast)&&!this.sects.length&&!this.villages.length;
    if(first)this.frontier=true;
    const group=[this.spawn(a)];
    for(let i=1;i<5;i++)group.push(this.spawn(this.near(a.x+this.r()*14-7,a.y+this.r()*12-6,10)||a));
    let village=this.villages.find(v=>wildDistance(a,v)<12&&this.reachable(a,v)&&this.villagers(v).length+5<=this.villageCapacity(v));
    const movingIn=!!village;
    if(village){
      for(const p of group)this.moveIn(p,village);
      this.villageNews(village,'五人迁居本村')
    }else if(!this.springs.some(v=>wildDistance(a,v)<12))village=this.settleGroup(a,group);
    // A narrow island can have a valid village plot between the usual radial samples.
    if(first&&!village&&!this.springs.length){
      for(let r=1;r<=10&&!village;r++)for(let y=-r;y<=r&&!village;y++)for(let x=-r;x<=r&&!village;x++){
        if(Math.max(Math.abs(x),Math.abs(y))!==r)continue;
        const plot=this.villagePlot({x:a.x+x,y:a.y+y});
        if(plot&&group.every(p=>this.reachable(p,plot)))village=this.foundVillage(plot,group)
      }
    }
    if(village)this.assignLabor(village);
    else this.log('五名凡人降临山海',a);
    if(village&&!movingIn&&!this.frontier&&!this.sects.some(s=>!s.ruin&&wildDistance(s,village)<64&&this.reachable(s,village)))
      village.pioneers=true;
    if(this.frontier||village?.pioneers){
      this.discoverVeins(village||a);
      if(village)this.sendSeeker(village);
      else for(const p of group.slice(0,2))this.seekWildVein(p)
    }
    return {village,group}
  }
  scatterMortals(){
    if(this.people.length||this.sects.length||this.villages.length)return false;
    for(const [x,y] of this.foundingSites()){
      const a=this.near(x,y,20,true);
      if(a)this.releaseMortals(a)
    }
    return !!this.people.length
  }
  discoverVeins(a){
    // Deterministic search along the coast or inland, never across a sea.
    let n=this.springs.filter(v=>wildDistance(v,a)<65&&this.reachable(a,v)).length;
    const start=(this.seed+Math.floor(a.x*17+a.y*23))%24;
    for(const r of [43,54,34,25,16,15,14,13,12])for(let i=0;i<24;i++){
      if(n>=2||this.springs.length>=14||r<16&&n)return;
      const t=(start+i*11)*Math.PI/12;
      const b={x:Math.floor(a.x+r*Math.cos(t))+.5,y:Math.floor(a.y+r*Math.sin(t))+.5};
      if(!this.dry(b.x,b.y)||this.springs.some(v=>wildDistance(b,v)<36)||
        this.sects.some(s=>wildDistance(b,s)<15)||this.villages.some(v=>wildDistance(b,v)<(r<16&&v===a?11:18))||
        this.sites.some(v=>wildDistance(b,v)<10)||!this.reachable(a,b))continue;
      this.spring(b);n++
    }
  }
  frontierSite(p,v){
    // Before the first sect, give a coastal spring more than one facing.
    if(!this.frontier||this.sects.length)return;
    for(const r of [12,17,9])for(let i=0;i<16;i++){
      const t=i*Math.PI/8;
      const a={x:Math.floor(v.x+r*Math.cos(t))+.5,y:Math.floor(v.y+r*Math.sin(t))+.5};
      if(this.branchSite(a)&&this.reachable(p,a)&&this.reachable(v,a)&&this.elevation(a)>=4)return a
    }
  }
  crossSea(p){
    if(p.rank<3||p.team||p.home||p.job||p.beast)return false;
    const viable=v=>!v.owner&&!v.dormant&&this.frontierSite(p,v);
    let v=this.springs.find(viable);
    if(!v&&this.springs.length<14){
      // Only a cultivator who already knows how to fly may discover an overseas spring.
      for(let r=32;r<=160&&!v;r+=16)for(let i=0;i<24;i++){
        const t=i*Math.PI/12,a={x:Math.floor(p.x+r*Math.cos(t))+.5,y:Math.floor(p.y+r*Math.sin(t))+.5};
        if(this.dry(a.x,a.y)&&this.elevation(a)>=5&&!this.reachable({x:p.x,y:p.y},a)&&
            !this.springs.some(q=>wildDistance(q,a)<25)&&this.branchSite(a)&&viable(a)){
          v=this.spring(a);break
        }
      }
    }
    if(!v)return false;
    this.walkToVein(p,v,'御剑寻山',p,[p],p.veinTale);return true
  }
  seekWildVein(p,home){
    const options=this.springs.filter(v=>!v.owner&&!v.dormant&&this.reachable(p,v));
    const score=v=>wildDistance(v,p)+this.people.filter(q=>q.job?.journeyVein===this.springs.indexOf(v)).length*38;
    const v=options.sort((a,b)=>score(a)-score(b))[0];
    if(!v)return false;
    if(home){
      this.leaveHome(p);home.seekerYear=this.year;
      this.villageNews(home,p.name+'辞别乡亲，循灵气入山')
    }
    this.walkToVein(p,v,'入山寻道',home);
    return true
  }
  sendSeeker(v){
    if(v.seekerYear&&this.year-v.seekerYear<8||v.shortage||v.policy==='休养')return;
    const residents=this.villagers(v);
    if(residents.length<(v.seekerYear?8:5))return;
    const adults=residents.filter(p=>p.age>=14&&!p.job&&p.hp>0&&!p.duty&&!p.mate);
    if(!v.seekerYear&&adults.length<3)return;
    const p=adults.sort((a,b)=>b.gift-a.gift)[0];
    if(p)this.seekWildVein(p,v)
  }
  walkToVein(p,v,kind,from,party=[p],cause){
    const id=this.springs.indexOf(v);
    this.schedule(p,kind,v,{journeyVein:id,until:this.time+Math.max(300,Math.ceil(wildDistance(p,v)*3)+190)});
    const who=this.sect(p.team)?.name||from?.name||'散修';
    const to=this.springName(v);
    this.story(p,kind+'，奔赴'+to);
    if(p===party[0]){
      const partyText=party.length>1?'等'+party.length+'人':'';
      const msg=kind==='御剑寻山'?p.name+'已入金丹，御剑寻访'+to:
        kind==='入山寻道'?(from?who+'的'+p.name+'离乡寻仙，前往':'散修'+p.name+'入山寻道，前往')+to:
        who+'灵脉枯竭，'+p.name+partyText+(kind==='越境夺脉'?'越境争夺':'迁往')+to;
      const e=this.recordTale(kind,msg,p,party,1,{to:id,from:from?.x!=null?[from.x,from.y]:null,cause});
      for(const member of party)member.veinTale=e.id
    }
    this.count(kind)
  }
  seekRefuge(v){
    const s=this.sect(v.owner);
    if(!s||s.ruin||v.nextMove>this.year)return;
    const people=this.people.filter(p=>p.team===s.id&&p.hp>0&&p.age>=14&&!p.job&&!p.duty&&!p.home&&!p.beast&&!this.destined(p)&&!p.claimThrone)
      .sort((a,b)=>wildDistance(a,v)-wildDistance(b,v));
    if(!people.length)return;
    const targets=this.springs.filter(a=>a!==v&&!a.dormant&&this.qiAt(a)>=90&&wildDistance(a,v)<=145);
    const cost=a=>wildDistance(a,v)-this.qiAt(a)/10+(this.access(a,s.id)?-80:a.owner?40:0);
    for(const a of targets.sort((a,b)=>cost(a)-cost(b))){
      const able=people.filter(p=>this.reachable(p,a)).slice(0,3);
      if(!able.length)continue;
      const t=this.sect(a.owner);
      let cause=v.drought;
      if(t&&!this.access(a,s.id)&&this.relation(s.id,t.id)!=='交战'){
        if(s.safeUntil>this.year||t.safeUntil>this.year||
           this.treaty(s.id,t.id)||this.relation(s.id,t.id)==='停战'||a.lease)continue;
        if(this.relation(s.id,t.id)==='结盟'){
          a.lease={team:s.id,owner:t.id,until:this.year+8};
          cause=this.recordTale('借脉',t.name+'借出灵脉，接纳'+s.name+'门人',a,able,1,{cause}).id
        }else{
          if(this.year-v.dormant<2||this.people.some(p=>p.job?.border&&p.team===s.id))continue;
          this.pact(s,t,'交战',12,false);
          if(this.relation(s.id,t.id)!=='交战')continue;
          s.ties[t.id].spring=t.ties[s.id].spring=this.springs.indexOf(a);
          this.offense(t,s,2,'枯竭后越境夺脉');
          this.count('枯脉开战');
          cause=this.recordTale('争脉',s.name+'灵脉枯竭，向'+t.name+'宣战，争夺第'+(this.springs.indexOf(a)+1)+'脉',a,able,2,
            {cause,to:this.springs.indexOf(a),from:[v.x,v.y]}).id
        }
      }
      for(const p of able)this.walkToVein(p,a,t&&!this.access(a,s.id)?'越境夺脉':'逐灵迁徙',v,able,cause);
      v.nextMove=this.year+9;
      return
    }
  }
  wildYear(){
    if(!this.frontier)for(const v of this.villages)if(v.pioneers)this.sendSeeker(v);
    if(this.frontier){
      for(const v of this.villages)this.sendSeeker(v);
      if(!this.sects.some(s=>!s.ruin)&&!this.people.some(p=>p.job?.journeyVein!=null)){
        const p=this.people.find(p=>!p.race&&!p.beast&&!p.home&&!p.team&&!p.job&&p.age>=14);
        const scout=!this.sects.length&&this.people.find(q=>!q.race&&q.rank>=3&&!q.job&&!q.team&&!q.home&&!q.beast);
        if(!(scout&&this.crossSea(scout))&&p)this.seekWildVein(p)
      }
    }
    for(const v of this.springs)if(v.dormant)this.seekRefuge(v);
    this.restoreLand()
  }
  seekRetreat(p){
    // Sample the surrounding hills, including unclaimed patches away from roads.
    p.retreatAfter=this.time+32;
    let best,score=0;
    for(let dx=-24;dx<=24;dx+=8)for(let dy=-24;dy<=24;dy+=8){
      const a={x:p.x+dx,y:p.y+dy};
      if(!this.dry(a.x,a.y)||this.qiAt(a)<100||!this.reachable(p,a))continue;
      const v=this.springs.find(v=>wildDistance(a,v)<9);
      if(v&&(v.dormant||v.owner&&!this.access(v,p.team)))continue;
      const value=this.qiAt(a)+this.elevation(a)*10-wildDistance(p,a)*3;
      if(value>score){best=a;score=value}
    }
    if(best){
      p.goal={...best,shared:true,retreat:true};p.raid=false;
      this.count('避荒修行')
    }
  }
  work(p){
    const j=p.job;
    if(j.journeyVein==null)return super.work(p);
    const v=this.springs[j.journeyVein];
    if(!v||v.dormant||this.time>=j.until||j.team!==p.team||!this.reachable(p,v)||
       p.team&&v.owner&&!this.access(v,p.team)&&this.relation(p.team,v.owner)!=='交战'){
      this.endJob(p);return false
    }
    p.action=j.social;
    if(wildDistance(p,v)>2.2){this.go(p,v,p.rank>=3?1.25:.95,true);return true}
    if(!j.arrived){
      j.arrived=this.time;this.count('抵达新脉');
      this.story(p,'抵达灵脉，结庐修行');this.effect(p,'结庐','#ffde96');
      const trip=this.taleById(p.veinTale);
      if(trip?.actors[0]?.uid===p.uid||this.starOf(p)){
        this.recordTale('抵达',p.name+'抵达'+this.springName(v)+(v.owner&&p.team&&!this.access(v,p.team)?'，准备夺脉':'，结庐修行'),v,[p],1,
          {cause:p.veinTale,to:j.journeyVein})
      }
    }
    if(!p.team&&(v.owner||p.rank>=2)||this.time-j.arrived>=108||p.xp>=this.need(p)){
      this.endJob(p);p.goal={x:v.x,y:v.y,shared:true};return false
    }
    p.action='结庐修行';this.meditate(p,v);
    this.cultivate(p,p.gift*this.training(p),true);
    return true
  }
  springName(v){return (this.sect(v.owner)?.name||'野外')+'第'+(this.springs.indexOf(v)+1)+'脉'}
  sourceLevel(v){return v.reserve??deepReserve}
  scorch(a,kind,power,team=0){
    if(!this.dry(a.x,a.y))return;
    const scars=this.scars??=[];
    const old=scars.find(h=>wildDistance(a,h)<Math.max(6,h.r));
    if(old&&old.power>=power&&this.year-old.year<4)return old;
    if(old)this.healScar(old);
    if(scars.length>=42)this.healScar(scars[0]);
    const h={x:Math.floor(a.x)+.5,y:Math.floor(a.y)+.5,kind,power,team,year:this.year,
      r:3+power*2,until:this.year+8+power*6,cells:[]};
    const width=this.columns;
    const taken=new Set();
    for(const t of scars)if(wildDistance(h,t)<h.r+t.r+12)for(const [k] of t.cells)taken.add(k);
    for(let j=-h.r;j<=h.r;j++)for(let i=-h.r;i<=h.r;i++){
      const x=h.x+i,y=h.y+j,k=Math.floor(y)*width+Math.floor(x);
      if(!this.dry(x,y)||Math.hypot(i,j)>h.r-((k*17+this.seed)%5)*.34)continue;
      if(taken.has(k))continue;
      h.cells.push([k,this.land[k]]);
      // Scorched ridges lose their high-ground bonus. Leave routes walkable.
      this.land[k]=Math.min(3+(Math.abs(i)+Math.abs(j)>power*2?1:0),this.land[k])
    }
    if(!h.cells.length)return;
    scars.push(h);
    this.pourQi(h,-power*105);this.revision++;
    for(const v of this.springs)if(!v.dormant&&wildDistance(v,h)<h.r+2){
      v.reserve=Math.max(0,this.sourceLevel(v)-power*90);
      if(!v.reserve)this.exhaust(v)
    }
    for(const v of this.villages)if(wildDistance(v,h)<h.r+6){
      const loss=Math.min(v.food,3*power);
      v.food-=loss;
      this.villageNews(v,kind+'殃及村庄，损粮'+loss+'石')
    }
    this.effect(h,kind,'#ffb376');this.count('战地遗迹');
    return h
  }
  healScar(h){
    for(const [i,n] of h.cells)this.land[i]=n;
    this.scars.splice(this.scars.indexOf(h),1);
    this.revision++
  }
  restoreLand(){
    if(!this.scars?.length)return;
    for(const h of this.scars.slice()){
      if(this.year>=h.until){
        this.healScar(h);
        this.pourQi(h,100);this.effect(h,'草木重生','#80ffbe');
        this.count('山林复苏');continue
      }
      if(h.year===this.year)continue;
      if(h.until-this.year===4)this.revision++;
      this.pourQi(h,-12*h.power);
      if(h.salvaged)continue;
      const p=this.people.find(p=>!p.beast&&!p.home&&!p.duty&&!p.job&&p.age>=12&&p.hp>0&&wildDistance(h,p)<h.r);
      if(!p)continue;
      h.salvaged=p.name;p.material+=h.power+1;
      p.xp+=h.power*14;
      this.story(p,'在'+h.kind+'遗址拾得灵材和残存剑意');
      this.count('遗迹拾荒');this.effect(p,'拾遗');
      this.recordTale('拾遗',p.name+'在'+h.kind+'遗址悟得前人剑意',h,[p],1,{cause:h.tale})
    }
  }
  thunder(a){
    if(!a||!Number.isFinite(a.x+a.y))return;
    let n=0;
    for(const p of this.people)if(wildDistance(a,p)<10){p.hp-=Math.max(35,115-p.rank*14);n++}
    for(const p of this.ecology.creatures)if(wildDistance(a,p)<10){
      p.hp-=Math.max(35,115-p.rank*14);n++;
      if(p.hp<=0)this.fadeSpirit(p,'死于天雷')
    }
    this.ecology.creatures=this.ecology.creatures.filter(p=>p.hp>0);
    const h=this.scorch(a,'雷击',3);
    for(const s of this.sects)if(!s.ruin&&wildDistance(s,a)<10){
      s.fort=Math.max(0,s.fort-55);
      if(!s.fort)this.ruin(s)
    }
    this.reap();this.effect(a,'天雷');
    this.log('天雷降世，波及 '+n+' 名生灵',a);
    const e=this.recordTale('天雷','天雷击落，波及'+n+'人'+(h?'，山林化为焦土':''),a,[],1);
    if(h&&!h.tale)h.tale=e.id
  }
  ruin(s,winner){
    if(s.ruin)return;
    const witness=this.person(s.chief);
    super.ruin(s,winner);
    if(!s.ruin||this.kingdoms&&s.folk)return;
    const h=this.scorch(s,'山门崩塌',4,s.id);
    const e=this.recordTale('灭宗',s.name+(winner?'被'+winner.name+'攻破':'传承断绝')+'，旧址只余残垣',s,witness?[witness]:[],2);
    if(h)h.tale=e.id
  }
  exhaust(v){
    if(v.dormant)return;
    v.dormant=this.year;v.reserve=0;v.herbs=0;delete v.nextMove;
    this.pourQi(v,-520);this.count('灵脉枯竭');
    this.effect(v,'枯竭','#ff945b');
    v.drought=this.recordTale('枯竭',this.springName(v)+'枯竭，灵草凋零'+(v.owner?'，门人另寻修行地':''),v,[],1).id
  }
  refill(v,amount){
    v.reserve=Math.min(deepReserve,(v.reserve??deepReserve)+amount);
    if(v.dormant&&v.reserve>=180){
      delete v.dormant;delete v.nextMove;
      this.pourQi(v,220);this.count('灵脉复苏');
      this.effect(v,'复苏','#8bffd2');
      this.recordTale('复苏',this.springName(v)+'重涌灵泉，修士可再入山',v,[],1,{cause:v.drought});
      delete v.drought
    }
  }
  feedSource(a){
    for(const v of this.springs)if(wildDistance(v,a)<10)this.refill(v,225)
  }
  tendQi(a,add){
    if(!a||!Number.isFinite(a.x+a.y)||a.x<0||a.y<0||a.x>=this.columns||a.y>=this.land.length/this.columns)return false;
    const nearby=this.springs.filter(v=>wildDistance(v,a)<10);
    const changed=super.tendQi(a,add);
    for(const v of nearby)if(add)this.refill(v,225);else this.exhaust(v);
    return changed||!!nearby.length
  }
  floodQi(a){
    const n=super.floodQi(a);
    if(n!=null)this.feedSource(a);
    return n
  }
  springTaken(v,old,p){
    super.springTaken(v,old,p);
    const id=this.springs.indexOf(v);
    const trip=this.saga.news.find(e=>e.to===id&&e.actors[0]?.team===v.owner&&['越境夺脉','逐灵迁徙','争脉'].includes(e.kind));
    this.recordTale('夺脉',this.sect(v.owner).name+'从'+(this.sect(old)?.name||'荒野')+'夺得第'+(id+1)+'脉',v,p?[p]:[],1,
      {cause:trip?.id,to:id})
  }
}
if(typeof module!=='undefined')module.exports=Wilds;

;
'use strict';
// Portraits are snapshots, never actor references. A possession starts a new life.
const sagaRef=p=>({uid:p.uid,soul:p.soul??p.uid,name:p.name,rank:p.rank,team:p.team});
const sagaSame=(a,b)=>a&&b&&a.uid===b.uid&&(a.soul??a.uid)===(b.soul??b.uid);
class Saga extends (typeof module==='undefined'?Wilds:require('./wilds.js')){
  initSaga(){
    if(!this.saga){
      this.saga={seq:0,stars:[],news:[],history:[],summits:{},chiefs:{}};
      // Old saves may already have immortals. Do not invent a second first ascent.
      for(const p of this.people)if(!p.beast)for(let rank=3;rank<=p.rank;rank++)this.saga.summits[rank]=this.year
    }
    this.scars??=[]
  }
  livingRef(ref){
    const p=ref&&this.person(ref.uid);
    return sagaSame(p,ref)&&p.hp>0&&!p.ascended?p:null
  }
  starOf(p){return this.saga.stars.find(a=>sagaSame(a,p))}
  starCommand(p){
    const star=this.starOf(p);
    if(star){this.saga.stars.splice(this.saga.stars.indexOf(star),1);return '已取消收藏'}
    if(!p||!this.livingRef(p))return '此人已离场';
    const notes=this.saga.news.filter(e=>e.actors.some(a=>sagaSame(a,p))).slice(0,16);
    this.saga.stars.unshift({...sagaRef(p),since:this.year,notes,low:false,master:p.master});
    return '已收藏'+p.name+'，可从风云录追看'
  }
  lifeNews(kind,p,msg){
    const result=super.lifeNews(kind,p,msg);
    // Follow village lives too. The farming loop itself remains out of the news feed.
    if(!p||!this.saga.stars.length)return result;
    const partner=kind==='结缘'&&this.person(p.mate);
    if((this.starOf(p)||partner&&this.starOf(partner))&&
      ['结缘','离别','返乡','乡试','围猎得胜','乡学授业'].includes(kind))
      this.recordTale(kind,msg,p,[p,partner]);
    return result
  }
  bornAt(a,team,parents){
    const child=super.bornAt(a,team,parents);
    if(this.saga.stars.length&&child){
      const parent=this.person(child.parent),partner=this.person(child.second);
      if(parent&&(this.starOf(parent)||this.starOf(partner)))
        this.recordTale('添丁',parent.name+(partner?'与'+partner.name:'')+'迎来孩子'+child.name,a,[parent,partner,child])
    }
    return child
  }
  recordTale(kind,msg,at,cast=[],level=1,extra={}){
    const a=this.saga,actors=cast.filter(Boolean).map(sagaRef);
    const stars=a.stars.filter(s=>actors.some(p=>sagaSame(p,s))||extra.cause&&s.fall?.event===extra.cause);
    const e={id:++a.seq,kind,msg,year:this.year,tick:this.time,level,x:at?.x,y:at?.y,actors,...extra};
    if(e.cause){
      const source=this.taleById(e.cause);
      if(source)e.before={id:source.id,msg:source.msg,year:source.year,kind:source.kind}
    }
    if(stars.length)e.star=true;
    if(level===2)a.history.unshift(e);
    a.news.unshift(e);if(a.news.length>96)a.news.pop();
    for(const s of stars){
      s.notes.unshift(e);
      if(s.notes.length>16)s.notes.pop()
    }
    return e
  }
  // Record the first ascent even if the cultivator dies before the next new year.
  acclaim(p){
    if(!p.rank||p.beast)return;
    const first=p.rank>=3&&!this.saga.summits[p.rank];
    const star=this.starOf(p);
    if(first)this.saga.summits[p.rank]=this.year;
    if(first||star||[5,10,16,20].includes(p.rank)){
      this.recordTale('破境',p.name+(first?'成为天下首位':'突破至')+this.realm(p)+(first?'修士':''),p,[p],first||p.rank===20?2:1)
    }
    if(star)star.rank=p.rank
  }
  advanceRealm(p,j){
    const old=p.rank;
    super.advanceRealm(p,j);
    if(p.rank>old)this.acclaim(p)
  }
  hit(p,q,n,...args){
    const before=q.hp;
    const result=super.hit(p,q,n,...args);
    if(before>=35&&q.hp<35&&q.hp>0&&this.starOf(q))this.danger(q,p);
    if(args[1]&&!args[3]&&before>q.hp&&p.rank>=5&&!p.beast&&!(p.calamityAfter>this.time)){
      p.calamityAfter=this.time+128;
      const kind=p.root==='火'?'焚林':p.root==='水'?'冰裂':'剑痕';
      const h=this.scorch(q,kind,p.rank>=18?4:3,p.team);
      if(h&&h.kind===kind&&!h.tale)
        h.tale=this.recordTale('斗法',this.realm(p)+p.name+'与'+q.name+'交手，留下'+kind+'遗迹',q,[p,q],1).id
    }
    return result
  }
  danger(p,enemy){
    const star=this.starOf(p);
    if(!star||star.low)return;
    star.low=true;
    this.recordTale('遇险',p.name+(enemy?'遭'+enemy.name+'重创':'命悬一线')+'，仅余'+Math.ceil(p.hp)+'气血',p,[p,enemy],1)
  }
  kill(p,q){
    const revenge=p.enemy===q.uid,cause=p.cause,chief=this.sect(q.team)?.chief===q.uid;
    const item=q.item&&{id:q.item.id,name:this.relicName(q.item)};
    super.kill(p,q);
    if(q.killer!==p.uid)return;
    // Whether the blow changes the land must be independent of the viewer's stars.
    const salient=chief||q.rank>=3||p.rank>=4||revenge;
    const scar=salient&&!q.beast&&!p.beast&&!(p.unleashed===this.time)&&Math.max(p.rank,q.rank)>=3&&
      this.scorch(q,'斗法焦土',2,p.team);
    if(!salient&&!this.starOf(p)&&!this.starOf(q)&&!this.saga.stars.some(s=>this.livingRef(s)?.enemy===p.uid))return;
    const took=item&&p.item?.id===item.id;
    const msg=p.name+(revenge?'斩杀宿敌':'斩杀')+(chief?this.sect(q.team).name+'掌门':'')+q.name+
      (revenge&&cause?'，了结「'+cause+'」之仇':took?'，夺得'+item.name:'');
    const kin=this.people.filter(h=>h!==p&&h!==q&&h.hp>0&&h.enemy===p.uid&&
      (h.parent===q.uid||h.second===q.uid||h.master===q.uid||h.mate===q.uid||h.uid===q.parent||h.uid===q.second||h.uid===q.master));
    const kinRefs=kin.filter((h,i)=>i<3||this.starOf(h));
    const after=kin.length?'，'+kin[0].name+(kin.length>1?'等人':'')+'记下此仇':'';
    const source=revenge&&p.debtEvent?.enemy===q.uid?p.debtEvent.id:undefined;
    const chosen=this.destined(q);
    const e=this.recordTale(chosen?'天命陨落':revenge?'雪恨':'陨落',msg+after,q,[p,q,...kinRefs],chosen||q.rank>=18?2:1,
      {victim:sagaRef(q),cause:source,item,kin:kin.length});
    if(scar&&!scar.tale)scar.tale=e.id;
    if(revenge)delete p.debtEvent;
    for(const h of kin)h.debtEvent={id:e.id,enemy:p.uid}
  }
  passOn(p){
    const star=this.starOf(p),ref=sagaRef(p),item=p.lostRelic||p.item,book=this.edition(p),killer=p.fellTo;
    const chief=this.sect(p.team)?.chief===p.uid;
    const old=sagaSame(this.saga.news[0]?.victim,p)?this.saga.news[0]:
      this.saga.news.find(e=>e.tick===this.time&&sagaSame(e.victim,p));
    const chosen=this.destined(p),keep=chosen||star||old||chief||p.rank>=5;
    const fall=keep?{...ref,year:this.year,x:p.x,y:p.y,killer,
      item:item&&{id:item.id,type:item.type},volume:book?.id,title:book&&this.volumeTitle(book)}:null;
    super.passOn(p);
    if(!keep||p.ascended)return;
    if(star){star.fall=fall;star.rank=p.rank;star.name=p.name}
    const heir=item&&this.people.find(q=>q!==p&&q.hp>0&&q.item?.id===item.id);
    const note=heir&&heir.uid!==killer?.uid?'，'+heir.name+'承得'+this.relicName(heir.item):'';
    const msg=(killer?killer.name+'斩杀':this.realm(p))+p.name+(killer?'':p.age>this.lifespan(p)?'寿尽':'陨落');
    const event=old||this.recordTale(chosen?'天命陨落':'陨落',msg,p,[p,heir],chosen||p.rank>=18?2:1,{victim:ref});
    fall.event=event.id;
    event.fall=fall;
    if(note)event.msg+=note;
    if(p.rank>=10){
      const h=this.scorch(p,p.rank===20?'帝陨':'仙陨',4,p.team);
      if(h)h.tale=event.id;
      const spring=this.springs.find(v=>sagaSame(v.founder,p));
      if(spring){
        this.refill(spring,360);this.pourQi(spring,300);
        event.to=this.springs.indexOf(spring);event.msg+='，遗泽化为灵泉'
      }
    }
  }
  sagaStep(annual){
    const a=this.saga;
    for(const s of a.stars){
      if(s.fall)continue;
      const p=this.livingRef(s);
      if(!p){
        s.fall={uid:s.uid,soul:s.soul,name:s.name,rank:s.rank,year:this.year};
        this.recordTale('离世',s.name+'的此世已结束',null,[s]);continue
      }
      if(s.name!==p.name)s.name=p.name;
      if(s.team!==p.team){
        const t=this.sect(p.team),old=this.sect(s.team);
        if(!a.news.some(e=>e.tick===this.time&&e.kind==='开山'&&sagaSame(p,e.actors[0])))
          this.recordTale('归属',p.name+(t?'拜入'+t.name:'离开'+(old?.name||'宗门')+'，独行山野'),p,[p]);
        s.team=p.team
      }
      if(p.master!==s.master){
        const teacher=this.person(p.master);
        if(teacher)this.recordTale('拜师',p.name+'拜'+teacher.name+'为师',p,[p,teacher]);
        s.master=p.master
      }
      if(p.hp>=55)s.low=false;
      if(p.hp<35&&!s.low)this.danger(p);
      if(p.rank>s.rank)this.acclaim(p);
      s.rank=p.rank;
      if(p.job?.trial&&!s.trial)this.recordTale('渡劫',p.name+'引动'+(this.trialRule(p)?.title||'天劫'),p,[p]);
      s.trial=!!p.job?.trial
    }
    if(!annual)return;
    for(const s of this.sects){
      if(s.ruin||!s.chief)continue;
      const p=this.person(s.chief),last=a.chiefs[s.id];
      if(!p||sagaSame(last,p))continue;
      if(last){
        const title=last.uid===p.master?'弟子':p.parent===last.uid||p.second===last.uid?'后人':'';
        this.recordTale('易主',p.name+'接掌'+s.name+'，前任为'+last.name+
          (title?'，由其'+title+'继位':''),s,[p,last])
      }
      a.chiefs[s.id]=sagaRef(p)
    }
  }
  taleById(id){
    if(!id)return;
    const e=this.saga.news.find(e=>e.id===id)||this.saga.history.find(e=>e.id===id);
    if(e)return e;
    for(const s of this.saga.stars){
      const note=s.notes.find(n=>n.id===id&&(!n.plane||n.plane===this.plane));
      if(note)return note
    }
  }
  taleHeir(loss){
    const rows=this.traces(loss),killer=this.livingRef(loss.killer);
    const kin=r=>r.p!==killer&&r.tags.some(t=>['亲传','子嗣','转世'].includes(t));
    const heir=rows.find(r=>killer&&kin(r)&&r.p.enemy===killer.uid)||rows.find(kin)||
      rows.find(r=>r.p!==killer&&r.tags.some(t=>['持原卷','承续改本','灵脉悟卷'].includes(t)));
    if(heir)return {p:heir.p,role:heir.tags[0]};
    if(killer)return {p:killer,role:'仇家'};
    const carrier=loss.item&&this.people.find(p=>p.hp>0&&p.item?.id===loss.item.id);
    if(carrier)return {p:carrier,role:'遗宝现主'}
  }
  taleSuccessor(e){
    if(!e)return;
    if(e.fall)return this.taleHeir(e.fall)?.p;
    return e.actors.map(a=>this.livingRef(a)).find(Boolean)
  }
}
if(typeof module!=='undefined')module.exports=Saga;

;
'use strict';
// The five wild forms have a separate habitat and population. They are visible
// to person()/the camera, but are neither monster targets nor villagers.
const spiritKinds={
  fox:{name:'赤尾狐',root:'火',clan:'胡',path:'heart',place:'林地',deed:'林中寻药，凝丹后衔芝入村救伤',color:'#ffa16d'},
  pine:{name:'青松精',root:'木',clan:'松',path:'bloom',place:'林地',deed:'扎根护林，催生林木，加快附近战地复绿',color:'#92e886'},
  carp:{name:'锦鳞鲤',root:'水',clan:'江',path:'rain',place:'近岸水域',deed:'沿岸游弋，行雨补脉，无枯脉时润田增粮',color:'#84dcff'},
  stone:{name:'山岩灵',root:'土',clan:'岩',path:'wall',place:'高山',deed:'采石下山，修补山门或将灵材交给匠人',color:'#efc388'},
  blade:{name:'残剑灵',root:'金',clan:'白',path:'pierce',place:'战地遗迹',deed:'从战场余威中醒来，寻人传授剑诀',color:'#ffe990'}
};
const spiritNames=['望舒','折柳','映雪','寻舟','听松','知秋','鸣泉','抱月','照溪','长生','栖云','归岫','雨歇','南星','闻笛','见山'];
const spiritRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const spiritLimit=10;
class Spirits extends (typeof module==='undefined'?Saga:require('./saga.js')){
  indexPeople(){
    super.indexPeople();
    this.ecology??={serial:0,creatures:[],first:{},forms:{}};
    for(const p of this.ecology.creatures)this.roster.set(p.uid,p)
  }
  spiritKinds(){return spiritKinds}
  spiritKind(p){return spiritKinds[p?.species||p?.spiritLine]}
  spiritLimitWild(){return spiritLimit}
  realm(p){
    return p.wildForm?(p.shaping?'化形劫':['初醒','通灵','凝丹'][p.rank]):super.realm(p)
  }
  register(p,parent){
    super.register(p,parent);
    if(!parent)return;
    const ancestor=[parent,this.person(p.second)].find(a=>a?.species||a?.spiritLine&&a.spiritGen<2);
    if(!ancestor)return;
    p.spiritLine=ancestor.species||ancestor.spiritLine;p.spiritGen=(ancestor.spiritGen||0)+1;
    p.spiritAncestor=ancestor.spiritAncestor||ancestor.name;
    this.count('灵裔降生');
    this.story(p,'承'+p.spiritAncestor+'一脉，身有'+this.spiritKind(p).name+'血缘');
    if(this.starOf(ancestor))this.recordTale('灵裔',ancestor.name+'的后人'+p.name+'继承了'+this.spiritKind(p).name+'血缘',p,[ancestor,p])
  }
  learnArt(p,kind,source){
    if(!super.learnArt(p,kind,source))return false;
    const kin=this.spiritKind(p);
    if(kin?.root===kind)this.branchTip(p.arts[p.arts.length-1],kin.path,p.species?kin.name+'化形时的本命感悟':'祖上'+p.spiritAncestor+'的'+kin.name+'血缘');
    return true
  }
  awaken(p,owner){
    super.awaken(p,owner);
    const q=owner?this.people[this.people.length-1]:p;
    if(q?.origin)this.rememberShape(q,owner)
  }
  spiritCause(p){
    if(!p.species)return;
    const same=e=>e.species===p.species&&e.actors[0]?.uid===p.uid&&e.actors[0].soul===p.soul;
    return (this.saga.news.find(same)||this.starOf(p)?.notes.find(same)||this.saga.history.find(same))?.id
  }
  rememberShape(p,friend){
    const forms=this.ecology.forms,debut=!forms[p.origin];
    const msg=p.origin+'化形为'+p.name+(friend?'，与'+friend.name+'结缘':'')+(p.team?'，入'+this.sect(p.team).name:'，成为散修');
    this.recordTale('化形',msg,p,[p,friend],debut?2:1,{cause:this.spiritCause(p),species:p.species});
    if(debut)forms[p.origin]={name:p.name,year:this.year}
  }
  spiritWater(a){
    return a.x>=1&&a.y>=1&&a.x<this.columns-1&&a.y<this.land.length/this.columns-1&&this.elevation(a)<3
  }
  // Habitat selection and behaviour never roll on the stream used for human decisions.
  habitat(code,at,radius=8){
    if(!spiritKinds[code]||!at||!Number.isFinite(at.x+at.y))return;
    if(code==='blade'){
      const h=this.scars.find(h=>!h.hasSpirit&&spiritRange(at,h)<=h.r+radius);
      if(h)return {x:h.x,y:h.y,scar:h};
      return
    }
    const x=Math.floor(at.x)+.5,y=Math.floor(at.y)+.5;
    for(let r=0;r<=radius;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++){
      if(Math.abs(j)!==r&&Math.abs(i)!==r)continue;
      const a={x:x+i,y:y+j};
      if(code==='carp'){
        if(this.spiritWater(a)&&this.near(a.x,a.y,2))return a
      }else if(this.dry(a.x,a.y)&&this.elevation(a)>=(code==='stone'?6:5))return a
    }
  }
  seedSpirit(code,at,radius=8){
    const eco=this.ecology,k=spiritKinds[code];
    if(eco.creatures.length>=spiritLimit)return;
    const site=this.habitat(code,at,radius);
    if(!site||eco.creatures.some(p=>p.species===code&&spiritRange(p,site)<8))return;
    const uid=0x10000000+(++eco.serial),{x,y,scar}=site;
    const p={uid,soul:uid,name:k.name,species:code,wildForm:true,beast:true,team:0,root:k.root,rank:0,age:0,
      gift:1.05+this.choice(uid,3)*.55,hp:100,xp:0,wins:0,x,y,nest:{x,y},awoke:this.year,
      action:'初开灵智',deedsDone:0,goal:null,blessed:false};
    if(scar){scar.hasSpirit=true;p.battle=scar.kind}
    eco.creatures.push(p);this.roster.set(uid,p);
    const debut=!eco.first[code],where=scar?scar.kind+'遗址':k.place;
    this.recordTale('开灵',where+'中有'+p.name+'初开灵智，'+k.deed,p,[p],debut?2:1,{cause:scar?.tale,species:code});
    if(debut)eco.first[code]={year:this.year};
    this.count('万物开灵');this.count(k.name+'开灵');this.effect(p,'开灵',k.color);
    return p
  }
  kindleWildlife(){
    const eco=this.ecology;
    if(eco.creatures.length>=spiritLimit||!this.people.some(p=>!p.beast&&p.hp>0&&!p.ascended))return;
    const scar=this.scars.find(h=>!h.hasSpirit&&h.tale&&this.year-h.year<9);
    const has=code=>eco.creatures.filter(p=>p.species===code).length;
    if(scar&&!has('blade')&&(!eco.first.blade||this.year%4===0)&&this.seedSpirit('blade',scar,0))return;
    if(this.year<8||(this.year-8)%3)return;
    const choices=['fox','pine','carp','stone'].sort((a,b)=>has(a)-has(b)||
      Number(!!eco.first[a])-Number(!!eco.first[b])||this.choice(eco.serial,a.length,a.charCodeAt(0))-this.choice(eco.serial,b.length,b.charCodeAt(0)));
    for(const code of choices){
      const homes=this.villages.map(v=>(code==='carp'?v.shore:v.grove)||v);
      if(code==='stone')homes.unshift(...this.sects.filter(s=>!s.ruin));
      if(!homes.length)homes.push(...this.springs,...this.people.slice(0,4));
      const start=Math.floor(this.choice(eco.serial,47)*homes.length);
      for(let i=0;i<Math.min(6,homes.length);i++){
        const home=homes[(start+i)%homes.length];
        if(this.seedSpirit(code,home,code==='carp'?30:18))return
      }
    }
  }
  closestSpiritSite(p,sites,range,accept){
    let target;
    for(const a of sites){
      const d=spiritRange(a,p);
      if(d<=range&&(!accept||accept(a))){target=a;range=d}
    }
    return target
  }
  spiritDeed(p,verb,msg,q,team){
    p.deedsDone++;p.xp+=8;p.lastDeed=msg;p.lastGift=this.time;p.action=verb;
    if(q)p.friendMet={uid:q.uid,soul:q.soul,name:q.name};
    if(team)p.host=team;
    this.count(verb);this.effect(p,verb,spiritKinds[p.species].color);
    if(q)this.story(q,msg);
    if(p.deedsDone===1||this.starOf(p)||q&&this.starOf(q)){
      this.recordTale('结缘',msg,p,[p,q],1,{cause:this.spiritCause(p),species:p.species})
    }
  }
  swimSpirit(p){
    if(!p.goal||spiritRange(p,p.goal)<.4||this.time%12===0){
      const options=[];
      for(let i=0;i<8;i++){
        const a=(i+Math.floor(this.time/8)+p.uid)*Math.PI/4;
        const t={x:p.x+Math.cos(a)*3,y:p.y+Math.sin(a)*3};
        if(spiritRange(t,p.nest)<13&&this.spiritWater(t)&&this.near(t.x,t.y,4))options.push(t)
      }
      p.goal=options[Math.floor(this.choice(p.uid,this.time,14)*options.length)]||p.nest
    }
    const dx=p.goal.x-p.x,dy=p.goal.y-p.y,d=Math.hypot(dx,dy);
    const f=Math.min(1,.32/(d||1)),step={x:p.x+dx*f,y:p.y+dy*f};
    if(this.spiritWater(step)){Object.assign(p,step);p.left=dx<0}else p.goal=null;
    p.action='沿岸巡游'
  }
  rainSpirit(p){
    const spring=this.closestSpiritSite(p,this.springs,24,v=>v.dormant||this.sourceLevel(v)<135);
    if(spring){
      this.refill(spring,48);
      this.spiritDeed(p,'鲤跃行雨',p.name+'为'+this.springName(spring)+'行雨，脉源回升',this.person(this.sect(spring.owner)?.chief),spring.owner);
      return
    }
    const v=this.closestSpiritSite(p,this.villages,27,v=>v.food<141);
    if(!v)return;
    v.food+=4;const msg=p.name+'跃出水面，润泽'+v.name+'的稻田，收粮四石';
    this.villageNews(v,msg);this.spiritDeed(p,'润田',msg,this.villagers(v).find(q=>q.trade==='shore')||this.villagers(v)[0],v.patron)
  }
  tendGrove(p){
    const h=this.closestSpiritSite(p,this.scars,20,h=>h.until>this.year+1);
    if(h){
      h.until=Math.max(this.year+1,h.until-4);this.revision++;
      this.spiritDeed(p,'催生',p.name+'将根系伸入'+h.kind+'遗址，山林将提前复绿');return
    }
    const v=this.closestSpiritSite(p,this.villages,20,v=>v.trees<20);
    if(!v)return;
    v.trees=Math.min(20,v.trees+5);const msg=p.name+'护住'+v.name+'林场，新木抽芽';
    this.villageNews(v,msg);this.spiritDeed(p,'护林',msg,this.villagers(v).find(q=>q.trade==='grove')||this.villagers(v)[0],v.patron)
  }
  carrySpirit(p){
    const fox=p.species==='fox',ready=!p.lastGift||this.time-p.lastGift>=48;
    if(fox&&p.rank<2){
      if(!p.goal||this.time%12===0){
        const theta=this.choice(p.uid,this.time)*Math.PI*2;
        const a=this.near(p.nest.x+Math.cos(theta)*4,p.nest.y+Math.sin(theta)*4,4,true);
        p.goal=a&&spiritRange(p.nest,a)<7&&this.reachable(p,a)?a:p.nest
      }
      this.go(p,p.goal,.46,true);p.action=p.rank?'嗅香寻芝':'林间嬉行';
      return
    }
    const deliver=p.cargo;
    if(!deliver){
      if(spiritRange(p,p.nest)>1.5){
        p.action=fox?'归林采药':'回山采石';p.goal=p.nest;this.go(p,p.nest,.54,true)
      }else{
        p.action=fox?'林间寻芝':'凝聚山石';p.goal=null;
        if(ready&&this.qiAt(p)>=60&&this.drawQi(p,8))p.cargo=fox?'灵芝':'山石'
      }
      return
    }
    let target;
    const onLand=v=>this.reachable(p,v);
    if(fox){
      target=this.closestSpiritSite(p,this.villages,48,v=>onLand(v)&&(v.imports?.灵芝||0)<2);
    }else{
      target=this.closestSpiritSite(p,this.sects,58,v=>!v.ruin&&(v.fort<100||this.person(v.chief))&&onLand(v))
    }
    if(!target){
      p.action=fox?'怀芝候人':'抱石听风';p.goal=null;return
    }
    p.goal={x:target.x,y:target.y};p.action=(fox?'衔芝赴':'运石赴')+target.name;
    if(spiritRange(p,target)>3){this.go(p,target,fox?.62:.43,true);return}
    if(fox){
      const people=this.villagers(target),q=people.find(h=>this.injured(h))||people[0];
      target.imports??={};target.imports.灵芝=(target.imports.灵芝||0)+1;
      const msg=p.name+'为'+target.name+'送来灵芝'+(q&&this.injured(q)?'，可救治'+q.name:'，存入村库');
      this.villageNews(target,msg);this.spiritDeed(p,'衔芝',msg,q,target.patron)
    }else{
      const repair=target.fort<100,q=this.person(target.chief);
      if(repair)target.fort=Math.min(100,target.fort+12);
      else if(q)q.material+=2;
      else{p.goal=null;return}
      this.spiritDeed(p,'运石',p.name+(repair?'为'+target.name+'修补山门':'给'+q.name+'送去两份灵材'),q,target.id)
    }
    delete p.cargo;p.goal=null
  }
  passSword(p){
    if(p.lastGift&&this.time-p.lastGift<80){p.action='温养残剑';return}
    const canLearn=q=>q&&!q.beast&&!q.home&&q.rank&&q.hp>0&&!q.ascended&&!q.job?.captive&&!q.job?.aboard&&
      q.uid!==p.friendMet?.uid&&this.reachable(p,q)&&
      (q.arts?.some(a=>a.kind==='金'&&!a.hint&&!a.branch)||(!q.arts?.some(a=>a.kind==='金')&&
        (q.arts?.length||0)<this.capacity(q)&&!this.reservedArt(q,'金')));
    let q=this.person(p.seeker);
    if(!canLearn(q)||spiritRange(p,q)>52){
      if((this.time+p.uid)%8)return;
      q=this.closestSpiritSite(p,this.people,42,canLearn);p.seeker=q?.uid;
      if(!q){p.action='守着旧战场';p.goal=null;return}
    }
    p.goal={x:q.x,y:q.y};p.action='寻传人·'+q.name;
    if(spiritRange(p,q)>3){this.go(p,p.goal,.75,true);return}
    if(!q.arts?.some(a=>a.kind==='金'))this.learnArt(q,'金','战场残剑相授');
    const a=q.arts?.find(a=>a.kind==='金');
    if(a){
      this.branchTip(a,'pierce','残剑灵亲授',p);
      this.spiritDeed(p,'授剑',p.name+'从'+p.battle+'遗址寻到'+q.name+'，传下飞鸿刃',q,q.team)
    }
    delete p.seeker;p.goal=null
  }
  wildMove(p){
    const due=!p.lastGift||this.time-p.lastGift>=48;
    switch(p.species){
      case 'carp':
        this.swimSpirit(p);
        if(p.age&&due&&this.time%8===0&&this.qiAt(p)>=60)this.rainSpirit(p);
        break;
      case 'pine':
        p.action='扎根吸露';
        if(p.age&&due&&this.time%8===0&&this.qiAt(p)>=60)this.tendGrove(p);
        break;
      case 'blade':this.passSword(p);break;
      default:this.carrySpirit(p)
    }
  }
  wildNeed(p){return [72,100,138][p.rank]}
  wildChance(p){
    if(this.qiAt(p)<40)return 0;
    const vitality=Math.min(.2,p.deedsDone*.04);
    return Math.max(0,Math.min(.97,.63+vitality+(this.qiAt(p)>=160?.1:0)-(100-p.hp)*.005))
  }
  growSpirit(p){
    if(this.qiAt(p)<40||!this.drawQi(p,3)){
      p.action='灵气不足';p.hp-=2;return
    }
    p.hp=Math.min(100,p.hp+1);
    p.xp+=Math.round((this.qiAt(p)>=220?4:3)*p.gift);
    if(p.xp<this.wildNeed(p))return;
    if(p.rank<2){
      p.xp-=this.wildNeed(p);p.rank++;
      this.effect(p,this.realm(p),spiritKinds[p.species].color);
      if(this.starOf(p))this.recordTale('灵修',p.name+'修至'+this.realm(p),p,[p],1,{cause:this.spiritCause(p),species:p.species});
      return
    }
    p.xp=this.wildNeed(p);
    if(this.people.length>=this.growthLimit){p.action='等候入世';return}
    p.shaping=1;p.goal=null;p.action='引雷化形';this.count('万灵渡劫');
    this.recordTale('化形劫',p.name+'聚起一身灵气，欲渡劫化形',p,[p],1,{cause:this.spiritCause(p),species:p.species});
    this.effect(p,'化形劫','#ffd782')
  }
  finishShape(p){
    if(this.people.length>=this.growthLimit){p.action='等候入世';return}
    const land=p.species==='carp'?this.near(p.x,p.y,14):p;
    if(!land||this.qiAt(p)<40||this.choice(p.uid,p.awoke,81)>=this.wildChance(p)){
      p.hp=0;this.fadeSpirit(p,'化形劫未过，灵气散归山海');return
    }
    const k=spiritKinds[p.species],friend=this.livingRef(p.friendMet);
    const team=this.sect(friend?.team||p.host);
    p.team=team&&!team.ruin?team.id:0;
    p.x=land.x;p.y=land.y;p.beast=false;p.origin=k.name;p.rank=3;p.age=Math.max(18,p.age);
    p.name=k.clan+spiritNames[Math.floor(this.choice(p.uid,61)*spiritNames.length)];
    p.xp=0;p.hp=100;p.action='化形初醒';p.awakeUntil=this.time+22;p.shaped=this.year;
    for(const key of ['wildForm','shaping','nest','cargo','seeker','host','lastGift'])delete p[key];
    this.register(p);
    this.people.push(p);
    this.story(p,'本是'+p.origin+'，修行'+(this.year-p.awoke)+'年后渡劫化形');
    if(p.lastDeed)this.story(p,p.lastDeed);
    if(friend){
      this.rememberDeed(p,friend,4,'化形前结缘');this.rememberDeed(friend,p,4,'昔日相助');
      this.story(friend,'昔日的'+k.name+'已化作'+p.name);
      if(!friend.friend&&friend.age>=16){
        p.friend=friend.uid;friend.friend=p.uid;
        this.report('结交',p,p.name+'与'+friend.name+'再续旧缘，结为挚友')
      }
    }
    this.learnArt(p,k.root,'化形时悟得本命术法');
    this.count('万灵化形');this.count(k.name+'化形');this.effect(p,'化形',k.color);
    this.rememberShape(p,friend);this.log(k.name+'化形为'+p.name,p)
  }
  fadeSpirit(p,why){
    if(!this.roster.delete(p.uid))return;
    p.hp=0;this.count('灵归山海');this.pourQi(p,36);
    const e=this.recordTale('灵散',p.name+why,p,[p],1,{cause:this.spiritCause(p),species:p.species});
    const star=this.starOf(p);
    if(star)star.fall={name:p.name,uid:p.uid,soul:p.soul,rank:p.rank,year:this.year,event:e.id,x:p.x,y:p.y};
    this.effect(p,'灵散',spiritKinds[p.species].color)
  }
  scatterSpirits(){
    for(const p of this.ecology.creatures){
      const fish=p.species==='carp';
      if(fish?this.spiritWater(p):this.dry(p.x,p.y)){
        if(fish?!this.spiritWater(p.nest):!this.dry(p.nest.x,p.nest.y))p.nest={x:p.x,y:p.y};
        continue
      }
      const safe=fish?this.habitat('carp',p,14):this.near(p.x,p.y,14);
      if(safe&&p.species!=='pine'){Object.assign(p,safe);p.nest=safe;p.goal=null}
      else this.fadeSpirit(p,'失去栖身之地，灵气散尽')
    }
    this.ecology.creatures=this.ecology.creatures.filter(p=>p.hp>0)
  }
  stepSpirits(annual){
    const eco=this.ecology;
    if(annual)this.kindleWildlife();
    for(const p of eco.creatures){
      if(annual)p.age=this.year-p.awoke;
      if(p.shaping){
        p.shaping=Math.min(32,p.shaping+1);
        if(p.shaping===32)this.finishShape(p);
        else if(p.shaping%9===0)this.effect(p,'劫雷','#ecf6ff')
      }else{
        this.wildMove(p);
        if((this.time+p.uid)%4===0)this.growSpirit(p)
      }
      if(p.wildForm&&(p.age>=48||p.hp<=0))this.fadeSpirit(p,'未能入世，灵气散归山海')
    }
    if(eco.creatures.some(p=>p.hp<=0||!p.wildForm))eco.creatures=eco.creatures.filter(p=>p.hp>0&&p.wildForm)
  }
}
if(typeof module!=='undefined')module.exports=Spirits;

;
'use strict';
// Live battles run on the same tiles and clock as travel, farming and sieges.
// A wind-up belongs to its caster. Its centre is fixed, so people can escape,
// enter the circle, save a friend or negotiate a truce before impact.
const fieldArts=[
  {name:'万剑归宗',scar:'剑冢',cast:4,power:1.18,reach:1},
  {name:'九霄雷海',scar:'雷泽',cast:5,power:1.12,reach:2},
  {name:'焚山真火',scar:'焚山',cast:5,power:1.02,reach:1},
  {name:'天陨星落',scar:'陨坑',cast:6,power:1.36,reach:0}
];
const fieldDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const fieldActive=p=>p&&p.hp>0&&!p.ascended&&!p.job?.captive&&!p.job?.aboard;
class Battlefield extends (typeof module==='undefined'?Spirits:require('./spirits.js')){
  damage(p,q){
    const n=super.damage(p,q);
    // Relative pressure leaves equal-rank styles, fixed damage, healing,
    // defence and retaliation intact. No dependence on a favourite or a bet.
    if(p.beast||q.beast||!p.rank||!q.rank||Math.max(p.rank,q.rank)<5)return n;
    const gap=p.rank-q.rank,over=Math.abs(gap)-2;
    if(over<=0)return n;
    return gap>0?n*(1+.115*over+.003*over*over):n/(1+.19*over+.023*over*over+.012*over**3)
  }
  stormRule(p){
    const art=p.root==='土'?3:p.root==='火'?2:p.root==='金'?0:p.root==='水'?1:(p.uid%4);
    const rule=fieldArts[art];
    return {...rule,art,radius:4+Math.floor(p.rank*.45)+rule.reach,cost:p.rank>=14?3:2}
  }
  stormFoe(p,q){
    if(!fieldActive(q)||p===q||q.home||q.age<5||q.safePass>this.time)return false;
    return q.beast?!q.prowl?.hidden:!!q.rank&&this.canFightHuman(p,q)
  }
  stormGate(p,s){
    return s&&!s.ruin&&s.id!==p.team&&this.relation(p.team,s.id)==='交战'&&!s.ties[p.team]?.borderOnly
  }
  tryStorm(p,foe,distance,gate){
    if(p.rank<5||p.beast||p.home||p.conjure||p.stormAt>this.time||p.safePass>this.time||
      p.castAt>this.time||p.job?.trial||p.job?.talk||p.job?.ransom||this.stoned(p)||distance>9+p.rank*.45)return false;
    const rule=this.stormRule(p),target=gate||foe;
    if(!target||!fieldActive(p)||gate&&!this.stormGate(p,gate)||foe&&!this.stormFoe(p,foe))return false;
    const fuel=(p.spirit||0)>=rule.cost;
    if(!fuel&&this.qiAt(p)<rule.cost*32)return false;
    let count=0;
    if(!gate){
      if(foe.beast)return false;
      for(const q of this.people){
        if(Math.abs(q.x-target.x)>rule.radius||fieldDist(q,target)>rule.radius||!this.stormFoe(p,q))continue;
        if(++count>=4)break
      }
      if(count<4&&!(count>=2&&this.sects.some(s=>this.stormGate(p,s)&&fieldDist(s,target)<rule.radius+3)))return false
    }
    if(fuel)p.spirit-=rule.cost;
    else if(!this.drawQi(p,rule.cost*32))return false;
    const cast=p.conjure={soul:p.soul,team:p.team,art:rule.art,radius:rule.radius,x:target.x,y:target.y,
      gate:gate?.id,at:this.time,land:this.time+rule.cast};
    p.stormAt=this.time+Math.max(21,48-p.rank);
    p.castAt=cast.land+3;p.action='蓄势 · '+rule.name;
    this.count('大神通蓄势');
    return true
  }
  channelStorm(p){
    const a=p.conjure;
    if(!a)return false;
    if(!fieldActive(p)||p.soul!==a.soul||p.team!==a.team||p.safePass>this.time||this.stoned(p)||
       fieldDist(p,a)>13+p.rank*.45||a.gate&&!this.stormGate(p,this.sect(a.gate))){
      delete p.conjure;return false
    }
    const rule=fieldArts[a.art];
    if(a.land>this.time){p.action='蓄势 · '+rule.name;return true}
    delete p.conjure;
    const gates=this.sects.filter(s=>this.stormGate(p,s)&&fieldDist(s,a)<=a.radius+2);
    const foes=this.people.filter(q=>Math.abs(q.x-a.x)<=a.radius&&fieldDist(q,a)<=a.radius&&this.stormFoe(p,q));
    if(!foes.length&&!gates.length){p.action='收势';return true}
    const impact={type:'神通',actor:p.uid,name:p.name,rank:p.rank,fromX:p.x,fromY:p.y,...a,
      at:this.time,t:0,hits:0,kills:0,targets:[]};
    p.unleashed=this.time;p.calamityAfter=this.time+80;p.action=rule.name;
    let victim;
    for(const q of foes){
      if(!fieldActive(p)||!this.stormFoe(p,q))continue;
      const hp=q.hp,point={x:q.x,y:q.y};
      const power=this.damage(p,q)*rule.power*(1-.24*fieldDist(q,a)/a.radius);
      if(a.art===1)delete q.rock;
      this.hit(p,q,power,a.art===0,true,a.art===2,false,rule.name);
      if(hp<=q.hp)continue;
      if(impact.targets.length<20)impact.targets.push(point);
      impact.hits++;
      if(q.killer===p.uid){
        impact.kills++;
        if(!victim||victim.rank<q.rank)victim=q
      }else if(fieldActive(q)&&this.stormFoe(p,q)){
        if(a.art===2)this.ignite(p,q,Math.max(3,power*.12),true);
        if(a.art===3)this.displace(q,a.x,a.y,3.4);
        this.frighten(q,p)
      }
    }
    const h=this.scorch(a,rule.scar,Math.min(5,2+Math.floor(p.rank/6)),p.team);
    const losses=[];
    for(const s of gates){
      if(!this.stormGate(p,s))continue;
      const loss=this.smashGate(p,s,Math.round((19+p.rank*2.2)*(a.art===3?1.28:1)));
      if(loss)losses.push(loss)
    }
    const msg=this.realm(p)+p.name+'祭出'+rule.name+
      (impact.hits?'，击中'+impact.hits+'敌'+(impact.kills?'、斩'+impact.kills+'人':''):'')+
      (losses.length?'，'+losses.join('，'):'');
    const e=this.recordTale('神通',msg,a,[p,victim||foes[0]],impact.kills>=4||losses.length?2:1,
      {hits:impact.hits,kills:impact.kills,art:a.art,cause:p.job?.quest?.tale});
    if(h&&h.kind===rule.scar)h.tale=e.id;
    impact.losses=losses;this.fx.push(impact);
    p.lastStorm={year:this.year,art:a.art,hits:impact.hits,kills:impact.kills,tale:e.id};
    this.count(rule.name);this.count('大神通');this.story(p,msg);
    return true
  }
  smashGate(p,s,n){
    if(!this.stormGate(p,s))return;
    const before=s.fort;
    if(s.stage>=3&&!(s.breachUntil>this.time))n=Math.round(n*.7);
    s.fort=Math.max(0,before-n);
    s.breachUntil=this.time+48;
    const lost=s.stage>0&&n>=22?this.estateName(--s.stage):'';
    if(lost){
      s.rebuildAfter=this.year+4;
      this.revision++;this.count('摧毁建筑');
      this.history(p.name+'击毁'+s.name+lost,s)
    }
    if(!s.fort){
      this.ruin(s,this.kingdoms&&s.folk?this.standing(this.countryOf(p)):this.sect(p.team));
      return s.name+(s.ruin?(s.folk?'城破':'山门尽碎'):s.folk?'归附':'服输')
    }
    return s.name+(lost?lost+'崩塌，':'')+'山门余'+Math.ceil(s.fort)
  }
  frighten(p,q){
    if(!p.rank||p.rank+5>q.rank||p.beast||q.beast||p.home||p.job?.trial||p.job?.ward||
       p.dread||p.courageUntil>this.time||p.nature===2&&p.hp>45||!this.canFightHuman(p,q))return false;
    p.dread={uid:q.uid,soul:q.soul,until:this.time+6+Math.min(10,q.rank-p.rank)};
    p.courageUntil=p.dread.until+28;
    this.count('望风而逃');return true
  }
  shrinkBack(p,q,d){
    if(d>10||!this.frighten(p,q))return false;
    return this.retreatFrom(p)
  }
  retreatFrom(p){
    const a=p.dread,q=this.person(a.uid);
    if(!q||q.soul!==a.soul||this.time>=a.until||!fieldActive(p)||!this.canFightHuman(p,q)||
       fieldDist(p,q)>19){delete p.dread;return false}
    if(this.stoned(p)){p.action='石化';return true}
    p.action='惊退';p.goal=null;
    const angle=fieldDist(q,p)<.05?p.uid*2.4:Math.atan2(p.y-q.y,p.x-q.x);
    for(const turn of [0,.72,-.72,1.43,-1.43]){
      const a={x:p.x+Math.cos(angle+turn)*1.14,y:p.y+Math.sin(angle+turn)*1.14};
      if(this.dry(a.x,a.y)){this.go(p,a,1.14);return true}
    }
    return false
  }
  afterPossession(p,old){
    super.afterPossession(p,old);
    for(const key of ['dread','courageUntil','conjure','stormAt','unleashed','lastStorm'])delete p[key]
  }
}
if(typeof module!=='undefined')module.exports=Battlefield;

;
'use strict';
// Ambitions use existing jobs, bodies, diplomacy and unique items. The only
// long-lived references are identities (including soul), not copied actors.
const questDistance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
const questTitle={avenge:'千里寻仇',raid:'独闯山门',relic:'追夺至宝',found:'寻山立派',hunt:'合围追讨'};
class Champions extends (typeof module==='undefined'?Battlefield:require('./battlefield.js')){
  freeChampion(p){
    return !p.home&&!p.beast&&!p.duty&&!p.job&&p.age>=16&&p.hp>=62&&!p.ascended&&
      !p.conjure&&!p.claimThrone&&!p.mole&&!this.destined(p)&&!(p.safePass>this.time)&&
      !(p.journeyAfter>this.year)&&!this.stoned(p)
  }
  canPursue(p,q){
    if(!q||q===p||p.team&&p.team===q.team||!q.rank||q.beast||q.home||q.age<12||q.hp<=0||q.ascended||
       q.safePass>this.time||q.job?.trial||q.job?.captive||q.job?.aboard||q.job?.ransom||q.job?.talk||
       q.job?.link===p.uid||q.job?.border===p.uid)return false;
    const relation=this.relation(p.team,q.team);
    return relation==='交战'||relation==='中立'&&!this.treaty(p.team,q.team)&&
      !(this.sect(q.team)?.safeUntil>this.year||this.sect(p.team)?.safeUntil>this.year)
  }
  questEnemy(p,q){
    const j=p.job,f=j?.quest;
    if(!f||j.foe!==q.uid||f.soul!==q.soul||j.until<=this.time||j.team!==p.team||
       p.safePass>this.time||!this.canPursue(p,q))return false;
    if(f.kind==='relic')return q.item?.id===f.item&&this.valuableTo(p,q.item);
    return f.kind==='hunt'||f.kind==='avenge'&&p.enemy===q.uid
  }
  canFightHuman(p,q){
    // A hunter may be intercepted by the exact person he is hunting. Encounters
    // between strangers do not make their entire sects go to war.
    if(p.job?.quest&&p.job.foe===q.uid||q.job?.quest&&q.job.foe===p.uid){
      if(this.questEnemy(p,q)||this.questEnemy(q,p))return true;
      return this.relation(p.team,q.team)==='交战'&&super.canFightHuman(p,q)
    }
    return super.canFightHuman(p,q)
  }
  travelFor(p,kind,at,text,extra={},target=null,cause){
    const title=questTitle[kind];
    const entry=this.recordTale(title,text,p,[p,target],kind==='raid'||kind==='avenge'?2:1,{cause});
    this.schedule(p,title,at,{quest:{kind,tale:entry.id,soul:target?.soul,...extra},
      foe:target?.uid,until:this.time+Math.max(128,Math.ceil(questDistance(p,at)*1.15)+72)});
    this.story(p,text);this.count(title);
    p.journeyAfter=this.year+(kind==='hunt'?15:kind==='raid'?14:10)
  }
  startVendetta(p){
    const q=this.person(p.enemy);
    if(!this.canPursue(p,q)||p.rank+1<q.rank&&p.nature!==2)return false;
    const motive=p.cause?'因'+p.cause+'，':'';
    this.travelFor(p,'avenge',q,p.name+motive+'御剑追杀'+q.name,{},q,p.debtEvent?.enemy===q.uid?p.debtEvent.id:undefined);
    return true
  }
  stormMountain(p){
    const here=this.sect(p.team);
    if(!here||here.ruin||here.fort<45||here.sentAfter>this.year)return false;
    const s=this.sects.filter(s=>this.stormGate(p,s)&&!(s.raidedAfter>this.year)&&
      !this.people.some(q=>q.job?.quest?.gate===s.id))
      .sort((a,b)=>questDistance(p,a)-questDistance(p,b))[0];
    if(!s)return false;
    this.travelFor(p,'raid',s,this.realm(p)+p.name+'独自离开'+here.name+'，直奔'+s.name+'山门',{gate:s.id});
    s.raidedAfter=this.year+12;here.sentAfter=this.year+9;
    return true
  }
  valuableTo(p,item){
    if(!item||item.level<2)return false;
    if(!p.item||item.level>p.item.level)return true;
    // At the top tier a rune attuned to the robber's root can displace
    // an ordinary weapon. Require a real treasury for the outgoing item.
    if(item.level!==3||!p.team||!item.sigil||p.item.sigil?.kind===p.root)return false;
    const s=this.sect(p.team);
    return s&&!s.ruin&&(!p.item.sigil||item.sigil.kind===p.root)
  }
  seekTreasure(p){
    if(p.lootAfter>this.year)return false;
    const q=this.people.filter(q=>this.valuableTo(p,q.item)&&q.rank<=p.rank+1&&this.canPursue(p,q)&&!this.lifeTie(p,q)&&
      (this.relation(p.team,q.team)==='交战'||p.nature===2||p.nature===5||p.harvest>=2||p.nature===4&&q.item.sigil)&&
      !q.job?.smithUid&&!this.people.some(h=>h.job?.quest?.item===q.item.id))
      .sort((a,b)=>b.item.level-a.item.level||questDistance(p,a)-questDistance(p,b))[0];
    if(!q)return false;
    const item=this.relicName(q.item);
    this.travelFor(p,'relic',q,p.name+'听闻'+item+'落在'+q.name+'手中，动身夺宝',{item:q.item.id,treasure:item},q);
    p.lootAfter=this.year+24;return true
  }
  seekMountain(p){
    const s=this.sect(p.team);
    if(p.foundedGate||this.nextFounding>this.year||s&&(s.chief===p.uid||s.fort<75||
      this.people.filter(q=>q.team===p.team&&q.hp>0).length<7)||this.people.some(q=>q.job?.quest?.kind==='found'))return false;
    const veins=this.springs.filter(v=>!v.owner&&!v.dormant).sort((a,b)=>questDistance(a,p)-questDistance(b,p));
    for(const v of veins){
      for(let i=0;i<12;i++){
        const angle=(i+p.uid)*Math.PI/6;
        const a={x:Math.floor(v.x+12*Math.cos(angle))+.5,y:Math.floor(v.y+12*Math.sin(angle))+.5};
        if(!this.branchSite(a)||!this.reachable(v,a))continue;
        this.travelFor(p,'found',a,p.name+'寻得无主灵脉，欲在此另立山门',{spring:this.springs.indexOf(v)});
        return true
      }
    }
    // Mature worlds rarely have a vacant vein. After a generation, an
    // abandoned mountain can host a new lineage without adding a new tile.
    const ruin=this.sects.filter(t=>t.ruin&&!t.folk&&t.end+12<=this.year&&this.dry(t.x,t.y)&&
      !this.people.some(a=>a.job?.restore===t.id||a.job?.reclaim===t.id))
      .sort((a,b)=>questDistance(p,a)-questDistance(p,b))[0];
    if(!ruin)return false;
    this.travelFor(p,'found',ruin,p.name+'前往'+ruin.name+'旧址，欲重开山门',{ruin:ruin.id});
    p.job.reclaim=ruin.id;
    return true
  }
  summonHunters(champions){
    const marked=this.people.filter(p=>p.hp>0&&p.rank>=5&&p.bloodDebt>=4&&
      !(p.huntedAfter>this.year)&&p.bloodYear+12>this.year&&!p.job?.captive&&!p.job?.aboard)
      .sort((a,b)=>b.bloodDebt-a.bloodDebt||b.rank-a.rank)[0];
    if(!marked||this.people.some(p=>p.job?.quest?.kind==='hunt'))return;
    const teams=new Set(),hunters=[];
    for(const p of champions){
      if(!p.team||teams.has(p.team)||!this.canPursue(p,marked)||this.lifeTie(p,marked)||
        p.rank+7<marked.rank&&p.enemy!==marked.uid)continue;
      teams.add(p.team);hunters.push(p);
      if(hunters.length===3)break
    }
    if(hunters.length<2)return;
    const names=hunters.map(p=>this.sect(p.team).name).join('、');
    const e=this.recordTale('天下围剿',marked.name+'连斩'+marked.bloodDebt+'名修士，'+names+'联手追讨',marked,[marked,...hunters],2,
      {cause:marked.lastStorm?.tale});
    for(const p of hunters)this.travelFor(p,'hunt',marked,p.name+'奉命截杀'+marked.name,{},marked,e.id);
    marked.huntedAfter=this.year+22;this.count('天下围剿')
  }
  planChampions(){
    const eligible=this.people.filter(p=>p.rank>=3&&this.freeChampion(p)).sort((p,q)=>q.rank-p.rank||q.wins-p.wins||p.uid-q.uid);
    if(!eligible.length)return;
    this.summonHunters(eligible);
    let room=4-this.people.filter(p=>p.job?.quest&&p.job.quest.kind!=='hunt').length;
    for(const p of eligible){
      if(room<=0||p.rank<5)break;
      if(p.job)continue;
      if(p.enemy&&this.startVendetta(p)){room--;continue}
      // Use a stable, staggered decision, independent of the camera or frame rate.
      const season=(p.uid+this.year)%9;
      if(season===0&&this.seekTreasure(p)||(!p.team||season===3&&p.rank>=7)&&this.seekMountain(p)||
        this.stormMountain(p))room--
    }
  }
  questDestination(p){
    const j=p.job,f=j?.quest;
    if(!f||j.team!==p.team||j.until<=this.time)return;
    if(f.kind==='raid'){
      const s=this.sect(f.gate);
      if(this.stormGate(p,s))return s
    }else if(f.kind==='found'){
      if(f.ruin){
        const s=this.sect(f.ruin);
        if(s?.ruin&&this.dry(s.x,s.y))return s;
        return
      }
      const v=this.springs[f.spring];
      if(v&&!v.owner&&!v.dormant&&this.branchSite(j))return j
    }else{
      const q=this.person(j.foe);
      if(q&&this.questEnemy(p,q))return q
    }
  }
  jobTarget(p){return p.job?.quest?this.questDestination(p):super.jobTarget(p)}
  foundMountain(p,j){
    const f=j.quest,v=this.springs[f.spring],old=this.sect(p.team);
    const s=this.sect(f.ruin)||this.found(j);
    this.inheritCountry(s,p,old);
    this.openGate(s,p,65,8);this.changeAllegiance(p,s,p);p.foundedGate=s.id;
    this.nextFounding=this.year+16;
    if(v){v.owner=s.id;v.claim=0;v.progress=0}
    if(old)this.pact(s,old,'停战',10);
    const followers=this.people.filter(q=>q.master===p.uid&&!q.job&&!q.home&&!q.duty&&q.hp>0&&
      q.team===(old?.id||0)&&q.uid!==old?.chief&&!q.beast&&q.age>=16&&this.reachable(q,s)).slice(0,3);
    for(const q of followers){
      this.changeAllegiance(q,s,p);q.goal={x:s.x,y:s.y,shared:true};this.story(q,'随师父'+p.name+'入'+s.name)
    }
    const text=p.name+(f.ruin?'在旧址重开':'在灵脉旁创立')+s.name+(followers.length?'，'+followers.length+'位亲传随行':'');
    this.recordTale('开山',text,s,[p,...followers],2,{cause:f.tale});this.story(p,text);this.count('强者开山')
  }
  work(p){
    const j=p.job,f=j?.quest;
    if(!f)return super.work(p);
    const a=this.questDestination(p);
    if(!a){this.endJob(p);return false}
    const d=questDistance(p,a);
    p.action=questTitle[f.kind];
    if(f.kind==='raid'&&d<10){
      if(!f.arrived){
        f.arrived=this.time;
        this.recordTale('叩关',p.name+'抵达'+a.name+'，山门前只身叫阵',p,[p,this.person(a.chief)],1,{cause:f.tale})
      }
      if(this.tryStorm(p,null,d,a))return true;
      if(d<=3){
        p.action='破阵';
        if(!(f.punch>this.time)&&!this.stoned(p)){
          f.punch=this.time+7;
          const text=this.smashGate(p,a,4+p.rank*.5);
          this.effect(a,'破阵','#ffba6d');
          if(a.ruin)this.recordTale('破山',p.name+'一人攻破'+a.name,p,[p],2,{cause:f.tale});
          if(text&&a.ruin)this.endJob(p)
        }
        return true
      }
    }
    if(f.kind==='found'&&d<2){
      p.action='搭建山门';f.built=(f.built||0)+1;
      if(f.built>=14)this.foundMountain(p,j);
      return true
    }
    this.go(p,a,p.rank>=5?1.72:1.33,true);
    return true
  }
  kill(p,q){
    const j=p.job,f=j?.quest,personal=f&&j.foe===q.uid&&f.soul===q.soul;
    // Store the outgoing weapon before the standard kill/loot transaction.
    if(personal&&f.kind==='relic'&&q.item?.id===f.item&&p.item&&
       p.item.level===q.item.level&&this.valuableTo(p,q.item))this.retireRelic(p);
    super.kill(p,q);
    if(q.killer!==p.uid||p.beast||q.beast||!q.rank)return;
    p.bloodDebt=(p.bloodYear+12>this.year?p.bloodDebt:0)+1;p.bloodYear=this.year;
    if(personal){
      const loot=f.kind==='relic'&&p.item?.id===f.item;
      const text=p.name+'斩杀'+q.name+(loot?'，夺得'+f.treasure:f.kind==='hunt'?'，平息追讨':f.kind==='avenge'?'，血仇已报':'');
      this.recordTale(loot?'夺宝':f.kind==='hunt'?'伏诛':'了愿',text,q,[p,q],2,{cause:f.tale});
      this.count(loot?'追夺得手':f.kind==='hunt'?'围剿得手':'远行雪恨');
      if(p.job===j)this.endJob(p)
    }
  }
  afterPossession(p,old){
    super.afterPossession(p,old);
    for(const key of ['bloodDebt','bloodYear','huntedAfter','journeyAfter','foundedGate','lootAfter'])delete p[key]
  }
}
if(typeof module!=='undefined')module.exports=Champions;

;
'use strict';
// A banner is a settlement on the world map. It owns no copies of people.
// Roster, terrain, flight, spells, age, inheritance and deaths belong to World.
// Keys are save IDs (including old flags, claims, heirs and exiles). A banner,
// an army's home plane and a cultivator's rank are independent identities.
const tribeKinds=[
  {key:'人',name:'人族',mark:'人',plane:'人',title:'剑阁',color:'#65eaff',ink:'#126183',school:0,arts:'金水',duty:'御剑牵制，近身防弱',trait:'御剑拉开距离，传功快、添丁快，近身吃亏'},
  {key:'妖',name:'妖族',mark:'妖',plane:'人',title:'兽巢',color:'#acf272',ink:'#31672c',school:3,arts:'木金',duty:'长寿耐战，半血兽化',trait:'长寿，半血兽化横扫，子嗣稀少'},
  {key:'魔',name:'血魔',mark:'血',plane:'魔',title:'血寨',color:'#ff8878',ink:'#962f32',arts:'火金',duty:'燃血突袭，杀敌叠煞回血',trait:'燃血突袭，杀敌叠煞回血，争功会内耗'},
  {key:'巫',name:'仙族',mark:'仙',plane:'仙',title:'仙台',color:'#ffd465',ink:'#905117',school:1,arts:'土火',duty:'金身破敌，结阵护体',trait:'结阵护体，金身破敌，落单失去阵法'},
  {key:'冥',name:'魂魔',mark:'魂',plane:'魔',title:'魂殿',color:'#deb1ff',ink:'#633b96',school:2,arts:'火水',duty:'噬魂穿盾，附近战死者补灵',trait:'噬魂穿盾，借战死者补灵，离开阴地会衰弱'}
];
const tribeByKey=new Map(tribeKinds.map(t=>[t.key,t]));
const bannerName=key=>tribeByKey.get(key).name;
const tribeChiefs={
  妖:['白玄麟','苍九尾','金逐日','狐千月','熊撼山','赤重霄'],
  魔:['厉千劫','烛焚天','殷无赦','罗血衣','燕绝心','戚断魂'],
  巫:['巫九歌','石镇岳','祝问火','黎开山','苗逐风','刑听雷'],
  冥:['夜渡川','墨离魂','幽沉舟','阴长明','阎知归','冥忘尘']
};
const tribeDist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const tribeLiving=p=>p.race&&!p.team&&!p.beast&&!p.home&&p.hp>0&&!p.ascended;
const tribeSoldier=p=>tribeLiving(p)&&p.age>=12&&p.rank>0;
const tribeReady=p=>tribeSoldier(p)&&!p.job?.aboard&&!p.job?.captive&&!p.job?.trial;
const tribeClosest=(a,list)=>list.reduce((best,b)=>!best||tribeDist(a,b)<tribeDist(a,best)?b:best,null);
class Tribes extends (typeof module==='undefined'?Champions:require('./champions.js')){
  tribeList(){return tribeKinds}
  tribeOf(p){return tribeByKey.get(p?.race||p?.legion)}
  bannerMatch(keys){return keys.length===tribeKinds.length?'五旗争霸':keys.map(k=>tribeByKey.get(k).mark).join('')+'对战'}
  // This read model also supplies one shared list of allies per race per tick.
  tribeField(){
    const sides=new Map();
    if(!this.tribes)return sides;
    for(const [key,data] of Object.entries(this.tribes.clans)){
      sides.set(key,{...tribeByKey.get(key),...data,people:[],army:[],flags:[],hero:null})
    }
    for(const f of this.tribes.flags)sides.get(f.owner)?.flags.push(f);
    for(const p of this.people){
      if(!tribeLiving(p))continue;
      const side=sides.get(p.race);
      side.people.push(p);
      if(!tribeSoldier(p))continue;
      side.army.push(p);
      const h=side.hero;
      if(!h||p.rank>h.rank||p.rank===h.rank&&p.wins>h.wins)side.hero=p
    }
    return sides
  }
  tribeNews(kind,msg,a,cast=[]){
    const entries=this.tribes.news;
    entries.unshift({kind,msg,year:this.year,x:a.x,y:a.y});
    if(entries.length>36)entries.length=36;
    this.count(kind);
    if(kind!=='阵斩'){
      this.recordTale(kind,msg,a,cast,kind==='一统'||kind==='夺旗'?2:1);
      this.log(msg,a)
    }
  }
  tribeSite(a,more=[]){
    return a&&Number.isFinite(a.x)&&Number.isFinite(a.y)&&this.dry(a.x,a.y)&&
      !this.sects.some(s=>tribeDist(s,a)<10)&&!this.villages.some(v=>tribeDist(v,a)<9)&&
      !this.springs.some(v=>tribeDist(v,a)<5)&&
      !this.tribes?.flags.some(f=>tribeDist(f,a)<14)&&!more.some(f=>tribeDist(f,a)<17)
  }
  // Try rotated, equally spaced starts. Failed placement cannot consume RNG,
  // create a partial army or write into a running save.
  tribeSites(n){
    const turn=this.choice(this.serial,n,931)*2*Math.PI;
    for(const span of [29,23,19]){
      for(let i=0;i<120;i++){
        const x=38+this.choice(this.serial,i,403)*244,y=37+this.choice(this.serial,i,727)*118;
        const points=[];
        for(let j=0;j<n;j++){
          const angle=turn+i*2.4+j*Math.PI*2/n;
          const a=this.near(x+Math.cos(angle)*span,y+Math.sin(angle)*span,3);
          if(!this.tribeSite(a,points))break;
          points.push(a)
        }
        if(points.length===n)return points
      }
    }
  }
  startTribes(keys,size=8,at=null){
    const fail=reason=>({ok:false,reason});
    if(!Array.isArray(keys)||!keys.length||keys.some(k=>!tribeByKey.has(k))||new Set(keys).size!==keys.length||
       ![1,8,16].includes(size)||!!at!==(keys.length===1))return fail('请选择族群和人数');
    if(this.people.length+size*keys.length>400)return fail('人口不足以容纳这批族人，可减少人数或新开世界');
    if((this.tribes?.flags.length||0)+keys.length>20)return fail('这片山海已有太多族地，最多可立二十旗');
    const sites=at?[{x:Math.floor(at.x)+.5,y:Math.floor(at.y)+.5}]:this.tribeSites(keys.length);
    if(!sites||!sites.every(a=>this.tribeSite(a)))return fail(at?'请在陆地落旗，避开宗门、村落、灵脉和其他族旗':'没有足够的空地，可单独落旗或另开世界');
    const war=this.tribes??={clans:{},flags:[],news:[],serial:0};
    // Randomize the first actor too. Simultaneous starts must not give the
    // first race in the menu every opening move.
    const order=keys.map((key,i)=>({key,...sites[i],roll:this.r()})).sort((a,b)=>a.roll-b.roll);
    const flags=[];
    for(const {key,x,y} of order){
      const data=war.clans[key]??={kills:0,taken:0,born:0};
      const f={id:++war.serial,x,y,origin:key,owner:key,raised:this.year,progress:0};
      war.flags.push(f);flags.push(f);
      data.nextBirth=this.year+3;
      const t=tribeByKey.get(key);
      for(let i=0;i<size;i++){
        const radius=2.6+Math.sqrt(i)*1.28;
        const a=this.near(x+Math.cos(i*2.4)*radius,y+Math.sin(i*2.4)*radius,4)||f;
        const names=tribeChiefs[key];
        const name=!i&&names?names[Math.floor(this.choice(f.id,this.serial,522)*names.length)]:null;
        const p=this.spawn(a,0,false,null,name);
        this.joinTribe(p,key,f);
        p.age=i?20+i:32;p.rank=i?3:4;p.gift=i?1.25:1.7;
        p.mind={level:0,points:18};
        const fxStart=this.fx.length;
        this.trainTribe(p,t);
        this.fx.length=fxStart; // These arts predate arrival. No mass study popups.
        if(!i){f.founder=p.uid;this.story(p,'率'+t.name+'在此立旗')}
      }
      this.tribeNews('立旗',t.name+'立起'+t.title+'，'+size+'人入世',f,[this.person(f.founder)])
    }
    if(new Set(war.flags.map(f=>f.owner)).size>1){
      war.championsOnly=size===1&&Object.keys(war.clans).every(k=>this.people.filter(p=>p.race===k).length<=1);
      if(!war.active)war.start=this.time;
      war.active=true;delete war.win;delete war.draw;
      this.tribeNews('族战','各族举兵，争夺山海'+war.flags.length+'面族旗',flags[0])
    }
    this.revision++;
    return {ok:true,flags}
  }
  joinTribe(p,key,flag){
    p.race=key;p.banner=flag.id;
    const t=tribeByKey.get(key);
    this.story(p,'生于'+t.plane+'界'+t.name+'的'+t.title+'，与同袍共守此地')
  }
  trainTribe(p,t){
    const school=this.schoolList()[t.school],root=t.arts[0];
    Object.assign(p,{school:t.school,nature:school?.nature??2,blood:t.school??0,book:p.book??school?.book??1,root,
      elements:['金','木','水','火','土'].map(k=>k===root?100:0)});
    delete p.lines;
    for(const k of t.arts)this.learnArt(p,k,t.title+'传承');
    p.spirit=this.spiritLimit(p)
  }
  // Kin have no sect membership. Explicit ring challenges still respect the
  // ring, and neither children nor travellers under safe passage are targets.
  canFightHuman(p,q){
    if(!p.race||!q.race||p.job?.duelField||q.job?.duelField)return super.canFightHuman(p,q);
    return p.race!==q.race&&tribeReady(p)&&tribeReady(q)&&!(p.safePass>this.time||q.safePass>this.time)
  }
  canAid(p,q){
    if(!p.race||!q.race)return super.canAid(p,q);
    return p!==q&&p.race===q.race&&!this.opposedRivals(p,q)&&tribeReady(q)&&tribeDist(p,q)<=8
  }
  freeChampion(p){return !p.race&&super.freeChampion(p)}
  afterPossession(host,old){
    super.afterPossession(host,old);
    if(host.race){
      host.exile=host.race;delete host.race;delete host.banner;delete host.fury;delete host.formation
    }
  }
  passOn(p){
    if(p.race&&this.tribes?.active&&!p.killer&&p.rank){
      const end=p.ascended?'飞升离界':p.job?.trial?'渡劫陨落':p.age>this.lifespan(p)?'寿尽':'陨落';
      this.tribeNews('离阵',bannerName(p.race)+p.name+end,p,[p])
    }
    super.passOn(p)
  }
  lifespan(p){return Math.floor(super.lifespan(p)*((p.race||p.legion)==='妖'?1.6:1))}
  cultivate(p,n,vein){
    return super.cultivate(p,n*(p.race==='人'?1.42:p.race==='妖'?.82:1),vein)
  }
  schoolFieldStep(p,q,d,allies){
    if((p.race||p.legion)==='人'&&!p.spirit){
      // With no qi left, close and fight instead of kiting another swordsman forever.
      if((this.time+p.uid)%24===0&&this.drawQi(p,5))p.spirit=1;
      else return false
    }
    if((p.race||p.legion)!=='魔')return super.schoolFieldStep(p,q,d,allies);
    if(p.hp>20&&d<9&&!(p.bloodRush>this.time)){
      p.bloodRush=this.time+21;p.hp-=6;p.action='燃血突袭';
      if(d>2.7)this.go(p,q,d-1.6,true);
      if(tribeDist(p,q)<=2.7){
        this.effect(p,'燃血','#ff755b');this.hit(p,q,this.damage(p,q)*1.2,true)
      }
      return true
    }
    return false
  }
  lineageDamage(p,q,n){
    const source=p.race||p.legion,target=q.race||q.legion;
    if(target==='人'&&tribeDist(p,q)<=3)n*=1.12;
    if(target==='妖')n*=.82;
    // Earth root, blood and body cultivation already stack three reductions.
    if(target==='巫')n*=q.formation>this.time?1.38:1.74;
    if(source==='巫')n*=.84;
    if(source==='魔')n*=1+(p.fury||0)*.13;
    if(source==='冥'&&!(p.nether>this.time)&&this.elevation(p)>4)n*=.83;
    return n
  }
  hit(p,q,n,...args){
    if(p.race&&q.race&&!p.job?.duelField&&!q.job?.duelField){
      if(!this.canFightHuman(p,q))return;
      // A disciplined formation absorbs part of an even-rank volley. Leave
      // actual armour, shields, status effects and overpowering blows intact.
      if(Math.abs(p.rank-q.rank)<=2)n*=.53;
      n=this.lineageDamage(p,q,n)
    }
    const before=q.hp,result=super.hit(p,q,n,...args);
    if(p.race&&q.race&&q.hp<before&&!args[1]&&!args[3]&&!p.job?.duelField){
      this.fx.push({type:'族击',x:q.x,y:q.y,fromX:p.x,fromY:p.y,color:this.tribeOf(p).color,t:0})
    }
    return result
  }
  kill(p,q){
    super.kill(p,q);
    if(!this.tribes||!q.race||q.killer!==p.uid)return;
    for(const spirit of this.people)if(spirit.race==='冥'&&tribeReady(spirit)&&tribeDist(spirit,q)<9){
      spirit.nether=this.time+32;
      spirit.spirit=Math.min(this.spiritLimit(spirit),(spirit.spirit||0)+1)
    }
    if(!p.race||p.race===q.race)return;
    this.tribes.clans[p.race].kills++;
    if(p.race==='魔'){
      p.fury=Math.min(5,(p.fury||0)+1);p.hp=Math.min(100,p.hp+14);
      this.effect(p,'煞气+'+p.fury,'#ff9582')
    }
    this.tribeNews('阵斩',bannerName(p.race)+p.name+'斩杀'+bannerName(q.race)+q.name,q)
  }
  // Use the combat grid for short-range separation and the ancestral shield.
  // Steering changes actual positions, so a visible gap is a real gap in range.
  tribeFormation(p,buckets){
    let dx=0,dy=0;
    const cell=(p.y>>3)*64+(p.x>>3)+260;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const nearby=buckets[cell+j*64+i];
      if(!nearby)continue;
      for(const q of nearby){
        if(p===q)continue;
        if(p.legion){
          if(q.legion!==p.legion||q.originPlane!==p.originPlane||q.hp<=0||q.ascended)continue
        }else if(q.race!==p.race||!tribeReady(q))continue;
        const x=p.x-q.x,y=p.y-q.y,d2=x*x+y*y;
        if((p.race||p.legion)==='巫'&&d2<36)p.formation=this.time+4;
        if(d2>=10||p.job&&!p.job.garrison||p.rank<3||p.conjure||p.dread)continue;
        if(!d2){dx+=Math.cos(p.uid*2.4);dy+=Math.sin(p.uid*2.4);continue}
        const d=Math.sqrt(d2),push=(3.17-d)*.32/d;
        dx+=x*push;dy+=y*push
      }
    }
    const length=Math.hypot(dx,dy);
    if(!length||this.stoned(p))return;
    const move=this.combatPace(p,Math.min(.56,length))/length;
    p.x=Math.max(1,Math.min(this.columns-1,p.x+dx*move));
    p.y=Math.max(1,Math.min(this.land.length/this.columns-1,p.y+dy*move))
  }
  musterTribes(buckets){
    const field=this.tribeField(),war=this.tribes;
    if(war.draw){
      const heir=[...field.values()].find(s=>s.hero)?.hero;
      if(heir){
        delete war.draw;war.active=true;war.start=this.time;
        this.tribeNews('复旗',bannerName(heir.race)+'后人'+heir.name+'重举战旗',heir,[heir])
      }
    }
    for(const side of field.values()){
      const army=side.army,enemyFlags=war.flags.filter(f=>f.owner!==side.key);
      const rivals=war.active&&!enemyFlags.length?[...field.values()].filter(t=>t!==side).flatMap(t=>t.army):[];
      const orders=new Map();
      for(const f of side.flags)orders.set(f,tribeClosest(f,enemyFlags));
      for(let i=0;i<army.length;i++){
        const p=army[i];
        if(tribeReady(p))this.tribeFormation(p,buckets);
        if(p.job)continue;
        const home=side.flags.find(f=>f.id===p.banner)||tribeClosest(p,side.flags);
        if(home)p.banner=home.id;
        const guard=home&&army.length>=6&&i%5===4;
        let target=guard?null:home?orders.get(home):tribeClosest(p,enemyFlags);
        if(!target&&rivals.length)target=tribeClosest(p,rivals);
        if(target&&!this.reachable(p,target))target=null;
        if(!home&&!target)continue;
        if(target){
          const turn=p.uid*2.4,r=target.id&&p.rank>=3?2.6:0;
          p.raid=true;p.goal={x:target.x+Math.cos(turn)*r,y:target.y+Math.sin(turn)*r,shared:true,siege:true,banner:target.id||0}
        }else if(p.raid||!p.goal?.patrol||this.time%48===p.uid%48){
          const turn=this.choice(p.uid,home.id,876)*Math.PI*2;
          p.raid=false;p.goal={x:home.x+Math.cos(turn)*4,y:home.y+Math.sin(turn)*4,shared:true,patrol:true}
        }
      }
    }
    return field
  }
  tribeYear(side){
    const war=this.tribes,data=war.clans[side.key];
    if(!side.flags.length||!side.army.length)return;
    this.familyYear(side.people);
    const adults=side.army.filter(p=>p.age>=18&&p.hp>0);
    if(side.key==='魔'&&this.year%4===0){
      const rivals=adults.filter(p=>p.fury&&p.hp>20);
      if(rivals.length>1){
        for(const p of rivals){p.hp-=10;p.fury--}
        this.tribeNews('内斗','血魔争功，'+rivals.length+'名战将折损气血与煞气',rivals[0])
      }
    }
    if(this.people.length>=this.growthLimit||!adults.length||side.people.length>=Math.min(64,16+side.flags.length*8)||
       war.active&&war.championsOnly||
       this.year<data.nextBirth||war.active&&side.people.length<2||!this.law('growth'))return;
    const f=side.flags[data.born%side.flags.length];
    const p=this.bornAt(f,0,adults);
    if(!p.race)this.joinTribe(p,side.key,f);
    data.born++;
    const interval=side.key==='妖'?5:side.key==='人'?1:3;
    data.nextBirth=this.year+Math.max(1,Math.round(interval/this.law('growth')));
    if(side.key==='人'&&side.hero?.book!=null)p.book=side.hero.book;
    if(!war.active&&side.army.length>=12&&side.flags.length<3&&war.flags.length<20){
      for(let i=0;i<12;i++){
        const angle=this.choice(f.id,i,224)*Math.PI*2;
        const a=this.near(f.x+Math.cos(angle)*25,f.y+Math.sin(angle)*25,5);
        if(!this.tribeSite(a))continue;
        const flag={...a,id:++war.serial,origin:side.key,owner:side.key,raised:this.year,progress:0};
        war.flags.push(flag);
        for(const q of side.army.slice(-4))q.banner=flag.id;
        this.tribeNews('拓土',side.name+'迁出四人，开辟新族地',flag);
        break
      }
    }
  }
  settleTribes(field,annual){
    const war=this.tribes;
    if(annual){
      field=this.tribeField();
      for(const side of field.values())this.tribeYear(side)
    }
    if(!war.active||this.time%2)return;
    // Occupation is physical. A cross-map kill cannot capture a flag, and
    // empty or contested ground cannot keep adding to a previous raid.
    let survivors=0;
    // Travelling to a summit takes a fighter off the field, not out of the war.
    for(const side of field.values())if(side.army.some(tribeSoldier))survivors++;
    if(!survivors){
      war.active=false;war.draw={year:this.year,time:this.time};
      for(const f of war.flags){f.progress=0;delete f.claim}
      this.tribeNews('休战','各族已无战将，残旗静待后人',war.flags[0]);return
    }
    for(const f of war.flags){
      let first=0,second=0,claim=null,leader;
      for(const side of field.values()){
        let power=0,strongest;
        for(const p of side.army){
          if(!tribeReady(p)||p.job?.duelField||p.safePass>this.time||tribeDist(p,f)>7)continue;
          power+=p.rank+1;
          if(!strongest||p.rank>strongest.rank)strongest=p
        }
        if(power>first){second=first;first=power;claim=side.key;leader=strongest}
        else if(power>second)second=power
      }
      if(!claim||claim===f.owner||second>=first){
        f.progress=Math.max(0,f.progress-6);if(!f.progress)delete f.claim;
        continue
      }
      if(f.claim!==claim){f.claim=claim;f.progress=0}
      f.progress+=Math.min(12,3+(first-second)*.45);
      if(f.progress<100)continue;
      const former=f.owner;
      f.owner=claim;f.progress=0;delete f.claim;
      war.clans[claim].taken++;
      this.effect(f,'夺旗',tribeByKey.get(claim).color);
      this.tribeNews('夺旗',bannerName(claim)+leader.name+'夺下'+bannerName(former)+'的'+tribeByKey.get(f.origin).title,f,[leader]);
      this.story(leader,'为'+bannerName(claim)+'夺下第'+f.id+'面旗')
    }
    const owner=war.flags[0].owner;
    if(survivors!==1||!war.flags.every(f=>f.owner===owner))return;
    const side=field.get(owner),hero=side.army.filter(tribeSoldier).sort((a,b)=>b.wins-a.wins||b.rank-a.rank)[0];
    if(!hero)return;
    war.active=false;
    // Orphans of a fallen settlement keep their ancestry and enter ordinary
    // life. They are not a hidden second army waiting to undo the result.
    for(const p of this.people)if(tribeLiving(p)&&p.race!==owner){
      p.exile=p.race;delete p.race;delete p.banner;p.raid=false;p.goal=null;
      this.story(p,bannerName(p.exile)+'失去最后的族地，流落山海')
    }
    war.win={key:owner,time:this.time,year:this.year,hero:hero.name,uid:hero.uid,kills:war.clans[owner].kills,flags:war.flags.length};
    this.tribeNews('一统',bannerName(owner)+'一统'+war.flags.length+'处族地，战功第一 '+hero.name,hero,[hero]);
    this.effect(hero,'一统山海',side.color)
  }
}
if(typeof module!=='undefined')module.exports=Tribes;

;
'use strict';
// In the human kingdoms, folk is the body (and the only inheritable species).
// A sovereign seat has .folk, a school keeps .originFolk across occupations.
// The unrelated five-banner game still uses .race and never enters this system.
class Peoples extends (typeof module==='undefined'?Tribes:require('./realmlife.js')){
  allegiance(p){return p?.soulFolk||p?.folk}
  schoolFolk(s){return s?.folk||s?.originFolk||this.sect(s?.kingdom)?.folk}
  standing(id){
    const s=this.sect(id);
    return s?.folk&&!s.ruin&&s.id===s.kingdom?s:undefined
  }
  villageCountry(v){return this.standing(v?.kingdom||this.sect(v?.patron)?.kingdom)?.id||0}
  countryOf(p){
    if(!p)return 0;
    if(p.home)return this.villageCountry(this.village(p.home));
    const origin=p.job?.captive?p.job.from:p.team;
    return this.standing(origin?this.sect(origin)?.kingdom:p.citizen)?.id||0
  }
  nation(v){
    if(!this.kingdoms)return super.nation(v);
    return this.sect(this.villageCountry(v))?.name||'乡里自治'
  }
  // A village can lose its patron without losing its territory. A cultivator
  // leaving the village retains citizenship even when they have no teacher.
  foundVillage(...args){
    const v=super.foundVillage(...args);
    if(v&&this.kingdoms)v.kingdom=this.sect(v.patron)?.kingdom||this.nearestKingdom(v)?.id||0;
    return v
  }
  setPatron(v,id,manual=true){
    if(!super.setPatron(v,id,manual))return false;
    if(this.kingdoms&&id)v.kingdom=this.sect(id).kingdom||0;
    return true
  }
  leaveHome(p){
    if(this.kingdoms&&p.home)p.citizen=this.countryOf(p);
    super.leaveHome(p)
  }
  inheritCountry(s,founder,parent){
    if(!this.kingdoms||s.folk)return;
    s.originFolk=this.schoolFolk(parent)||this.allegiance(founder)||this.schoolFolk(s);
    s.kingdom=parent?.kingdom??(this.countryOf(founder)||s.kingdom||0);
    if(s.kingdom)s.color=this.sect(s.kingdom).color
  }
  register(p,parent){
    super.register(p,parent);
    if(!this.kingdoms)return;
    const other=this.person(p.second);
    // Registration knows both parents, including the second parent's body
    // after possession. Ancestral cultivation shares do not make a new race.
    if(parent?.folk){
      p.folk=other?.folk&&parent.folk!==other.folk&&this.choice(p.uid,parent.uid,601)<.5?other.folk:parent.folk;
      if(!p.team)p.citizen=this.countryOf(parent);
      if(parent.exileFrom&&this.sect(parent.exileFrom)?.folk===p.folk)p.exileFrom=parent.exileFrom;
      else if(other?.exileFrom&&this.sect(other.exileFrom)?.folk===p.folk)p.exileFrom=other.exileFrom
    }else{
      const s=this.sect(p.team);
      const native=p.origin?'妖':this.schoolFolk(s);
      const living=key=>key&&!this.kingdoms.ancestry?.[key]?.extinctSince;
      const homeland=this.nearestKingdom(p)?.folk;
      p.folk??=living(native)?native:living(homeland)?homeland:this.people.find(q=>q.folk&&q.hp>0)?.folk||'人'
    }
  }
  awaken(p,owner){
    // Shapeshifting cannot bypass the rare return of an extinct people.
    if(this.kingdoms?.ancestry?.妖?.extinctSince)return;
    super.awaken(p,owner);
    if(this.kingdoms){
      const q=owner?this.people[this.people.length-1]:p;
      if(q?.origin)q.folk='妖'
    }
  }
  // Each people has one school that can survive the fall of its capital.
  // Keep a dry route and enough space around both the village and the court.
  foundingSchool(crown,settled=false){
    const sites=[];
    for(const r of [22,28,17])for(let i=0;i<16;i++){
      const a=i*Math.PI/8,point=this.near(crown.x+r*Math.cos(a),crown.y+r*Math.sin(a),4);
      if(!point||!this.reachable(crown,point)||this.nearestKingdom(point)!==crown)continue;
      const space=Math.min(...[...this.sects,...this.villages].map(s=>Math.hypot(s.x-point.x,s.y-point.y)));
      if(space<14||this.springs.some(v=>Math.hypot(v.x-point.x,v.y-point.y)<7))continue;
      sites.push({point,space})
    }
    const at=sites.sort((a,b)=>b.space-a.space)[0]?.point;
    if(!at)return;
    const members=this.people.filter(p=>p.team===crown.id&&p.uid!==crown.chief);
    const take=(rank,n)=>members.filter(p=>p.rank===rank).sort((a,b)=>b.age-a.age||a.uid-b.uid).slice(0,n);
    let crew;
    if(settled){
      // In older worlds only volunteers can leave the court. Never move a
      // ruler, official, protected journey, delivery or a player's protagonist.
      if(members.length<16||this.sects.length>=18||crown.safeUntil>this.year||
         this.sects.some(t=>this.warTie(crown,t))||this.underAttack(crown.folk))return;
      const volunteers=members.filter(p=>p.hp>=55&&!p.ascended&&!p.beast&&!p.home&&!p.possessed&&
        this.allegiance(p)===crown.folk&&p.age>=16&&!p.job&&!p.mole&&!p.duty&&!p.conjure&&
        !this.post(p)&&!this.destined(p)&&p!==this.favoriteActor()&&this.reachable(p,at));
      const lead=volunteers.find(p=>p.rank>=2);
      if(!lead||volunteers.length<8||volunteers.filter(p=>p.rank).length<4)return;
      crew=[lead,...volunteers.filter(p=>p!==lead&&p.rank).slice(0,3)];
      crew.push(...volunteers.filter(p=>!crew.includes(p)).sort((p,q)=>p.rank-q.rank).slice(0,4))
    }else crew=[...take(2,1),...take(1,3),...take(0,4)];
    if(crew.length<8)return;
    const school=this.found(at,crown.side);
    Object.assign(school,{kingdom:crown.id,originFolk:crown.folk,side:crown.side,book:crown.book,color:crown.color});
    for(const [i,p] of crew.entries()){
      const point=this.near(at.x+i%3*2-2,at.y+Math.floor(i/3)*2-2,2)||at;
      if(settled){
        this.changeAllegiance(p,school,crew[0]);
        this.schedule(p,'赴新山门',school,{homeward:true,until:this.time+180})
      }else{p.team=school.id;p.x=point.x;p.y=point.y}
      this.story(p,'入'+school.name+'修行')
    }
    if(settled){
      this.elect(school,crew);
      this.recordTale('开山',crown.name+'旧部自立山门，创立'+school.name,school,crew.slice(0,3),2,{folk:crown.folk})
    }
    return school
  }
  post(p){
    const s=this.sect(p.team);
    if(this.kingdoms&&s?.folk&&p.uid===s.chief)return s.id===s.kingdom?'国主':'府主';
    return super.post(p)
  }
  // A court keeps its ruler for life. A son or daughter with the right
  // allegiance comes first, then kin, then the most accomplished resident.
  electCrown(s,members){
    const title=s.kingdom===s.id?'国主':'府主',house=s.house;
    const eligible=members.filter(p=>p.hp>0&&!p.ascended&&!p.job?.captive&&!p.beast&&
      p.age>=16&&p.rank&&this.allegiance(p)===s.folk&&!p.possessed);
    const score=p=>((house&&(p.parent===house.uid||p.second===house.uid))?2000:
      house&&p.clan===house.clan?1000:0)+p.rank*20+Math.min(p.wins,15)+(p.service||0)+p.gift;
    const head=eligible.find(p=>p.uid===s.chief)||eligible.sort((a,b)=>score(b)-score(a))[0];
    s.chief=head?.uid||0;
    if(head&&house?.uid!==head.uid){
      s.house={uid:head.uid,clan:head.clan,name:head.name,soul:head.soul,year:this.year};
      if(this.time){
        this.count(title+'继位');this.story(head,'出任'+s.name+title);
        this.history(head.name+'继任'+s.name+title,head)
      }
    }
  }
  lifeHistory(p){
    return [{uid:p.uid,name:p.name,folk:this.allegiance(p),body:p.folk,year:this.year,rank:p.rank,
      country:this.sect(this.countryOf(p))?.name,talent:!!p.talentAt,chosen:!!p.chosenAt,
      enemy:p.enemyName},...(p.lives||[])].slice(0,8)
  }
  preparePossession(host,old){
    // A change of soul keeps the body's parents, roots and ancestral shares.
    // Offices and a divine mandate are bound to the old life (body + soul).
    const s=this.sect(host.team);
    if(s){
      if(s.chief===host.uid)s.chief=0;
      if(s.alchemist===host.uid)s.alchemist=0;
      for(const key in s.offices)if(s.offices[key].uid===host.uid)delete s.offices[key]
    }
    host.possessed=this.year;host.soulFolk=this.allegiance(old);host.lives=this.lifeHistory(old);
    host.citizen=this.countryOf(old);host.warMerit=0;
    for(const k of ['talentAt','chosenAt','rebornAt','mole','remnant','exileFrom','grievance','conjure','sideWith','foundedGate'])delete host[k];
    this.recordTale('夺舍',old.name+'夺舍'+host.name+'，神魂归'+host.soulFolk+'族，肉身为'+host.folk+'族',host,[old,host],2)
  }
  retireThrone(){
    if(this.dao.single)this.dao.single=false;
    if(this.rival?.kind==='帝位之争'){
      for(const p of this.people)if(p.job?.duelField)this.endJob(p);
      delete this.rival
    }
    for(const p of this.people)if(p.claimThrone)this.crownChallenger(p);
    if(this.mandate)delete this.mandate.claim
  }
  restorePeoples(){
    this.retireThrone();
    if(this.warUntil){
      // Remove only old global alliances and wars, not unrelated truces.
      if(this.warUntil>=this.year)for(const s of this.sects)for(const [id,t] of Object.entries(s.ties)){
        if(t.until===this.warUntil&&!t.decree&&t.type!=='停战')delete s.ties[id]
      }
      this.warUntil=0
    }
    if(!this.kingdoms)return;
    for(const s of this.sects){
      if(!s.folk&&!s.vanished)s.originFolk??=this.allegiance(this.person(s.chief))||this.schoolFolk(s);
      if(s.folk&&s.chief&&!s.house){
        const p=this.person(s.chief);
        if(p)s.house={uid:p.uid,clan:p.clan,name:p.name,soul:p.soul,year:s.founded}
      }
    }
    if(!this.kingdoms.ancestry){
      const pending=this.capitals().filter(s=>!this.sects.some(t=>!t.folk&&t.kingdom===s.id&&!t.vanished));
      if(pending.length)this.kingdoms.schoolSeeds=pending.map(s=>s.id)
    }
    for(const v of this.villages)if(v.kingdom==null||v.kingdom&&!this.standing(v.kingdom))
      v.kingdom=this.standing(this.sect(v.patron)?.kingdom)?.id||this.nearestKingdom(v)?.id||0;
    for(const p of this.people)if(!p.beast&&!p.riftOrigin&&!p.demon&&!p.outworld){
      if(this.sect(p.team)?.ruin){p.exileFrom=p.team;p.team=0;p.goal=null;p.raid=false}
      p.folk??=this.person(p.parent)?.folk||this.schoolFolk(this.sect(p.team))||this.nearestKingdom(p)?.folk||'人'
    }
  }
}
if(typeof module!=='undefined')module.exports=Peoples;

;
'use strict';
// Natural traits belong to a life, independent of bestowed mandate, blessing,
// inherited bloodline and the eight-person simulated tournament.
const humanPeoples=['人','妖','魔','巫','冥'];
const fortuneRules=Object.freeze({chosen:.005,prodigy:.05,weak:1.25,homeless:1.6});
class Talents extends (typeof module==='undefined'?Peoples:require('./peoples.js')){
  nativeLife(p){return !!p&&!p.beast&&!p.demon&&!p.riftOrigin&&!p.outworld&&p.hp>0&&!p.ascended&&!!p.folk}
  folkReport(){
    if(!this.kingdoms)return [];
    const rows=humanPeoples.map(folk=>({folk,countries:[],schools:[],people:[],talents:[],chosen:[],prodigies:[],emperors:[],exiles:[]}));
    const byFolk=new Map(rows.map(r=>[r.folk,r]));
    for(const s of this.sects)if(!s.ruin&&!s.vanished){
      if(s.folk&&s.id===s.kingdom)byFolk.get(s.folk)?.countries.push(s);
      if(!s.folk)byFolk.get(this.schoolFolk(s))?.schools.push(s)
    }
    for(const p of this.people)if(this.nativeLife(p)){
      const row=byFolk.get(p.folk);
      if(!row)continue;
      row.people.push(p);
      if(p.talentAt)row.talents.push(p);
      if(p.chosenAt)row.chosen.push(p);
      if(p.prodigy)row.prodigies.push(p);
      if(p.rank===20)byFolk.get(this.allegiance(p))?.emperors.push(p);
      if(p.exileFrom)row.exiles.push(p)
    }
    const largest=Math.max(...rows.map(r=>r.people.length));
    for(const r of rows){
      const n=r.people.length;
      r.extinctSince=this.kingdoms.ancestry?.[r.folk]?.extinctSince;
      r.status=!n?'绝迹':!r.countries.length?'无国':n<largest*.45?'式微':'兴盛';
      r.chance=r.status==='无国'?fortuneRules.homeless:r.status==='式微'?fortuneRules.weak:1
    }
    return rows
  }
  lifeTags(p){
    return [p.chosenAt&&'神选之子',p.prodigy&&'修炼奇才',p.talentAt&&'天骄',p.blessed&&'天眷者',
      this.destined(p)&&'天命之人',p.awakenedLine&&'帝脉返祖',p.possessed?'夺舍':p.previous&&'转世重修'].filter(Boolean)
  }
  naturalBirth(p){
    if(!this.kingdoms||!this.nativeLife(p))return;
    const factor=this.kingdoms.ancestry?.[p.folk]?.chance||1;
    const roll=this.choice(p.uid,p.folk.charCodeAt(0),7797);
    let title;
    if(roll<fortuneRules.chosen*factor){
      p.chosenAt=this.year;title='神选之子';p.gift=Math.max(p.gift,2.35)
    }else if(roll<(fortuneRules.chosen+fortuneRules.prodigy)*factor){
      p.prodigy=true;title='修炼奇才';p.gift=Math.max(p.gift,1.9)
    }
    if(!title)return;
    const text=p.folk+'族'+p.name+(p.age?'初入山海，显露':'降生，显露')+title+'之资';
    this.count(title);this.story(p,text);
    if(p.chosenAt){
      this.history(text,p);this.effect(p,'神选');
      this.recordTale('神选之子',text,p,[p],2,{folk:p.folk})
    }
  }
  talentYear(rows){
    for(const r of rows){
      // Rank in the same generation. A weak people still needs a real
      // cultivator. No slot is granted for opening another capital.
      const contenders=r.people.filter(p=>p.age>=12&&p.age<=70&&!p.home&&!p.job?.captive&&!p.possessed&&
        (p.rank>=2||p.rank===1&&(p.chosenAt||p.prodigy))&&!p.talentAt);
      const score=p=>p.rank*8+Math.min(4,p.wins)+p.gift*5+(p.chosenAt?5:p.prodigy?3:0)-p.age*.18;
      contenders.sort((p,q)=>score(q)-score(p)||p.uid-q.uid);
      const base=Math.max(2,Math.ceil(r.people.length/28));
      const winners=contenders.slice(0,Math.max(0,base-r.talents.filter(p=>p.age<=70).length));
      for(const p of winners){
        if(score(p)<15/r.chance)continue;
        p.talentAt=this.year;this.count('天骄');
        const msg=(this.sect(p.team)?.name||'散修')+p.name+'崭露头角，成为'+r.folk+'族天骄';
        this.history(msg,p);this.story(p,msg);this.effect(p,'天骄');
        this.recordTale('天骄',msg,p,[p],2,{folk:p.folk})
      }
    }
  }
  naturalBonus(p){
    if(!this.kingdoms||p.blessed||this.destined(p))return 0;
    return p.chosenAt?.24:p.talentAt?.16:p.prodigy?.08:0
  }
  training(p){return super.training(p)*(1+this.naturalBonus(p))}
  odds(p){
    const base=super.odds(p);
    return this.kingdoms&&p.rank>=2?Math.min(.99,base+this.naturalBonus(p)/2):base
  }
  passOn(p){
    if(this.kingdoms&&(p.chosenAt||p.talentAt)&&!p.ascended){
      const msg=p.folk+'族'+(p.chosenAt?'神选之子':'天骄')+p.name+'陨落';
      this.recordTale('天骄陨落',msg,p,[p],2,{folk:p.folk});this.count('天骄陨落')
    }
    super.passOn(p)
  }
}
if(typeof module!=='undefined')module.exports=Talents;

;
'use strict';
// A capital is a normal sect. Its people keep their ancestry when they
// change allegiance. A lineage is independent of the old banner-war AI.
const humanHouses=[
  ['人','大夏国','沈云舟',0],['妖','万妖国','白玄麟',2],['魔','血月国','厉千劫',1],
  ['巫','九黎国','巫九歌',4],['冥','幽冥国','夜渡川',3]
];
const newDynasties=['苍梧国','北辰国','云泽国','赤霄国','长离国','东越国','玄川国','扶桑国',
  '南楚国','天衡国','昭阳国','朔风国','青丘国','昆吾国','丹霞国','太华国'];
const foundingPeace=24,contestMin=90,contestMax=120;
const isCapital=s=>!!s?.folk&&s.id===s.kingdom&&!s.ruin;
const seatDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
class Kingdoms extends (typeof module==='undefined'?Talents:require('./talents.js')){
  countryName(){
    const names=newDynasties.filter(n=>!this.sects.some(t=>t.name===n||t.oldName===n));
    return names.length?this.pick(names):'云州'+this.sects.length+'国'
  }
  capitals(){
    return this.sects.filter(isCapital)
  }
  nearestKingdom(a){
    return this.capitals().sort((b,c)=>seatDistance(a,b)-seatDistance(a,c))[0]
  }
  startKingdoms(){
    if(this.people.length||this.sects.length||this.tribes||this.realms)throw Error('五国需要在新世界开局');
    this.kingdoms={pick:0,winner:0,borders:true};
    const sites=this.mapVersion?this.foundingSites():[[78,74],[133,47],[218,62],[198,132],[115,115]];
    // Rotate the seats independently from the turn order on new maps.
    const shift=this.mapVersion?Math.floor(this.r()*5):0;
    for(let i=0;i<5;i++){
      const [folk,name,king,book]=humanHouses[i],t=this.tribeOf({race:folk});
      const [x,y]=sites[(i+shift)%5],a=this.near(x,y,20,true);
      const s=this.found(a);
      Object.assign(s,{name,folk,book,kingdom:s.id,color:t.color,side:'魔冥'.includes(folk)?'魔':'正'});
      this.history(folk+'族在此建立'+name,s);
      const spring=this.near(a.x+(a.x<150?14:-14),a.y+6,14,true);
      this.spring(spring,s.id);
      for(let j=0;j<26;j++){
        const at=this.near(a.x+this.r()*26-13,a.y+this.r()*18-9,9)||a;
        const p=this.spawn(at,s.id,false,null,j?null:king);
        p.rank=j===0?3:j<4?2:j<10?1:0;
        if(p.rank)p.book=book;
        if(!j){
          p.gift=1.75;p.age=38;this.forge(p);p.mind={level:1,points:30};
          this.learnArt(p,p.root,'开国前修成');this.writeVolume(p,true);
          s.chief=p.uid;s.tenure=this.year+6
        }
      }
    }
    this.seedVillages();
    for(const v of this.villages)this.assignLabor(v);
    // Unclaimed veins between neighbours give the first expeditions a goal.
    const seats=this.capitals();
    for(const s of seats){
      const q=seats.filter(t=>t!==s).sort((a,b)=>seatDistance(s,a)-seatDistance(s,b))[0];
      const a=this.near((s.x+q.x)/2,(s.y+q.y)/2,12);
      if(a&&this.springs.every(v=>seatDistance(a,v)>13)&&this.villages.every(v=>seatDistance(a,v)>15))this.spring(a)
    }
    // The first schools are made of existing subjects, never extra troops.
    for(const s of seats)this.foundingSchool(s);
    this.saga.summits[3]=1;
    this.planYear(true);this.assignJobs();this.events=[];this.fx=[];
    this.recordPeoples(undefined,true);
    this.history('点国名扶持，再点跟拍国主',seats[0])
  }
  // Rivalries here follow neighbours, not the cross-plane factions.
  nationalTruce(a,b){
    return a?.kingdom&&b?.kingdom&&a.kingdom!==b.kingdom&&super.relation(a.kingdom,b.kingdom)==='停战'
  }
  enemyCountries(id,other){
    if(!this.kingdoms||!id||!other||id===other)return false;
    const a=this.sect(id)?.kingdom,b=this.sect(other)?.kingdom;
    return !!a&&!!b&&a!==b&&this.relation(a,b)==='交战'
  }
  protectedSects(a,b){
    return a.kingdom&&a.kingdom===b.kingdom||this.nationalTruce(a,b)
  }
  relation(a,b){
    const state=super.relation(a,b);
    // Siege, gate strikes and delayed attacks also read old saves' ties.
    if(this.kingdoms&&state==='交战'&&!this.clashKind(this.sect(a),this.sect(b)))return '中立';
    return state
  }
  pact(a,b,type,years,announce,source){
    if(!a||!b||a===b||a.ruin||b.ruin)return;
    const ordered=source?.decree;
    if(this.kingdoms&&type==='交战'&&(this.warBlock(a,b)||a.safeUntil>this.year||b.safeUntil>this.year))return;
    const before=this.kingdoms&&a.ties[b.id],active=before?.type==='交战'&&before.until>this.year;
    if(!ordered&&this.relation(a.id,b.id)==='停战'&&(this.kingdoms||a.ties[b.id].decree))return;
    if(this.kingdoms&&type==='交战'){
      const kind=this.clashKind(a,b);
      if(!kind)return;
      if(!ordered){
        if(kind==='宗战'&&this.protectedSects(a,b))return;
        if(kind==='国战'&&this.kingdoms.contest&&source?.spring==null)return
      }
    }
    super.pact(a,b,type,years,announce);
    if(this.relation(a.id,b.id)!==type||this.kingdoms&&a.ties[b.id]===before)return;
    if(ordered&&(type==='停战'||this.kingdoms&&type==='交战'&&!a.folk)){
      a.ties[b.id].decree=b.ties[a.id].decree=true
    }
    if(this.kingdoms&&type==='交战'&&a.folk&&b.folk){
      const invader=active&&!(before.borderOnly&&ordered)&&before.invader||a.id;
      for(const t of [a.ties[b.id],b.ties[a.id]]){
        t.invader=invader;
        if(source?.spring!=null){t.borderOnly=true;t.spring=source.spring}
      }
      if(a.folk!==b.folk&&!a.ties[b.id].borderOnly&&(!active||before.borderOnly)){
        this.uniteDefenders(invader===a.id?b:a,invader===a.id?a:b,source?.vanguard)
      }
    }
    if(this.kingdoms&&type!=='交战'){
      if(isCapital(a)&&isCapital(b))this.freeWarPrisoners(a,b);
      this.reconcileWars(a.id,b.id)
    }
  }
  signTerms(...args){
    const terms=super.signTerms(...args);
    if(terms&&this.kingdoms)this.reconcileWars(terms.from,terms.to);
    return terms
  }
  reconcileWars(from,to){
    // Recall only the affected fronts. Restoring a save must not advance
    // an unrelated party that is already winding down a valid campaign.
    const key=(a,b)=>a<b?a+':'+b:b+':'+a;
    const closed=new Set();
    if(from&&to)closed.add(key(from,to));
    const recall=(a,b)=>!this.warTie(this.sect(a),this.sect(b))||closed.has(key(a,b));
    // Inspect raw ties in both directions, including pre-kingdom saves with
    // no decree flag. A player-ordered sect feud survives a change of border.
    for(const a of this.sects)for(const [id,tie] of Object.entries(a.ties)){
      if(tie.type!=='交战')continue;
      const b=this.sect(+id),kind=this.clashKind(a,b);
      if(kind==='国战'&&!this.warBlock(a,b))continue;
      if(kind==='宗战'&&!this.warBlock(a,b)){
        if(!this.protectedSects(a,b))continue;
        const c=this.clashBetween(a.id,b.id);
        if(tie.decree||c&&!c.end)continue
      }
      closed.add(key(a.id,+id));
      delete a.ties[id];
      if(b?.ties[a.id]?.type==='交战')delete b.ties[a.id]
    }
    if(this.clashes?.some(c=>!c.end&&recall(c.a,c.b)))this.resolveClashes();
    this.cleanupOrders()
  }
  offer(s,t){
    // Keep player truces. The last two capitals stop sending automatic peace envoys.
    if(this.kingdoms?.final&&s.folk&&t.folk&&s.id===s.kingdom&&t.id===t.kingdom)return;
    return super.offer(s,t)
  }
  resumeKingdomWar(){
    const state=this.kingdoms;
    if(state.winner){
      state.lastVictor=state.winner;
      state.winner=0;state.pick=0;delete state.year;delete state.defeatedPick
    }
    delete state.final
  }
  provinceStatus(s){
    if(!this.kingdoms||!s?.folk||this.sect(s.id)!==s||s.kingdom===s.id)return;
    const crown=this.sect(s.kingdom);
    if(!crown?.folk||crown.ruin||crown.kingdom!==crown.id)return;
    const head=this.person(s.chief);
    const leader=head?.team===s.id&&head.hp>0&&!head.ascended?head:null;
    const locals=this.people.filter(p=>p.team===s.id&&this.nativeLife(p)&&!p.job?.captive&&this.allegiance(p)===s.folk);
    const fighters=locals.filter(p=>p.rank>0&&p.age>=16).length;
    const needs=[];
    if(this.underAttack(s.folk)&&s.folk===crown.folk)needs.push('外敌入侵，本族共同抗敌');
    if(s.ruin)needs.push('故都尚未重建，须等遗众回来立府');
    else{
      if(s.safeUntil>this.year)needs.push('属府休养至灵历 '+s.safeUntil+' 年');
      if(crown.safeUntil>this.year)needs.push('主国休养至灵历 '+crown.safeUntil+' 年');
      if(!leader)needs.push('等待府主就任');
      else if(this.allegiance(leader)!==s.folk||leader.possessed)needs.push('须由本族府主领兵');
      else if(leader.job?.captive)needs.push('府主被俘');
      else if(leader.rank<2)needs.push('府主须达到筑基');
      if(locals.length<8)needs.push('还缺 '+(8-locals.length)+' 名府民');
      if(fighters<3)needs.push('还缺 '+(3-fighters)+' 名成年修士')
    }
    return {s,crown,leader,locals:locals.length,fighters,reason:needs.join('，')}
  }
  // Compute changes before renaming any seat. Only the new capitals can draw
  // away dependents; other neighbours cannot gain land from a rebellion.
  divisionSupport(crown,rebels,natural=false){
    const seats=new Set(rebels.map(r=>r.s));
    const capitals=this.sects.filter(s=>seats.has(s)||s.folk&&!s.ruin&&s.kingdom===s.id);
    const localCapital=a=>{
      const seat=capitals.reduce((near,s)=>seatDistance(a,s)<seatDistance(a,near)?s:near);
      return seats.has(seat)&&(natural||seatDistance(a,seat)<=42)?seat:null
    };
    const holdings=new Map(),veins=new Map(),followers=new Map();
    for(const t of this.sects)if(t!==crown&&t.kingdom===crown.id&&!seats.has(t)){
      const next=localCapital(t);
      if(next)holdings.set(t,next)
    }
    const available=this.springs.filter(v=>v.owner===crown.id&&!v.lease&&!v.progress&&(natural||!v.dormant));
    // Exhausted veins recover. In a drought, keep one local site per court
    // rather than returning the whole region to the old ruler on recovery.
    const reserved=new Set();
    if(natural)for(const s of [crown,...seats]){
      if(s!==crown&&this.springs.some(v=>v.owner===s.id&&!v.dormant&&this.reachable(s,v)))continue;
      const near=available.filter(v=>!reserved.has(v)&&this.reachable(s,v))
        .sort((a,b)=>Number(!!a.dormant)-Number(!!b.dormant)||seatDistance(a,s)-seatDistance(b,s))[0];
      if(!near)continue;
      reserved.add(near);
      if(s!==crown)veins.set(near,s)
    }
    for(const v of available)if(!reserved.has(v)){
      const next=localCapital(v);
      if(next)veins.set(v,next)
    }
    // Keep posts, journeys and chosen protagonists intact.
    const court=this.people.filter(p=>p.team===crown.id&&p.hp>0&&!p.ascended&&!p.beast);
    const room=Math.floor(court.length*.4);
    for(const p of court){
      if(followers.size>=room)break;
      if(!p.rank||this.post(p)||!this.freeChampion(p))continue;
      const home=rebels.find(r=>r.s.folk===this.allegiance(p)&&(r.s.id===p.exileFrom||r.s.id===p.remnant?.sect));
      const next=home?.s||localCapital(p);
      if(next&&next.folk!==this.allegiance(p))continue;
      if(next&&this.reachable(p,next))followers.set(p,next)
    }
    if(natural){
      // A weak governor can rally uncommitted officers. Keep the same 40% cap
      // and never reassign an official, a travelling party or a chosen hero.
      const power=new Map(capitals.map(s=>[s,0]));
      for(const p of this.people){
        const seat=followers.get(p)||this.sect(p.team);
        if(power.has(seat)&&p.hp>0&&!p.ascended&&!p.beast&&!p.job?.captive&&p.age>=16)
          power.set(seat,power.get(seat)+p.rank)
      }
      const willing=court.filter(p=>p.rank&&!followers.has(p)&&!this.post(p)&&this.freeChampion(p))
        .sort((a,b)=>b.rank-a.rank);
      for(const p of willing){
        if(followers.size>=room)break;
        const next=[...seats].filter(s=>this.allegiance(p)===s.folk&&power.get(s)<(power.get(crown)-p.rank)*.8&&this.reachable(p,s))
          .sort((a,b)=>power.get(a)-power.get(b))[0];
        if(!next)continue;
        followers.set(p,next);
        power.set(next,power.get(next)+p.rank);power.set(crown,power.get(crown)-p.rank)
      }
    }
    return {holdings,veins,followers}
  }
  rebellionPlan(s){
    const data=this.provinceStatus(s);
    if(!data||data.reason)return data;
    const {crown}=data,support=this.divisionSupport(crown,[data]);
    let total=0,population=0;
    for(const p of this.people){
      if(p.beast||p.ascended||p.hp<=0||this.countryOf(p)!==crown.id)continue;
      total++;
      const home=this.sect(p.team||this.village(p.home)?.patron);
      if(home===s||support.holdings.has(home)||support.followers.has(p))population++
    }
    return {...data,population,share:Math.round(100*population/Math.max(1,total)),
      followers:support.followers.size,veins:support.veins.size}
  }
  inciteRebellion(s,crown,leader){
    // Recheck ownership and the governor after the confirmation screen.
    const data=this.provinceStatus(s);
    if(!data||data.reason||data.crown!==crown||data.leader!==leader)return;
    const active=this.clashBetween(s.id,crown.id);
    if(active&&!active.end)return;
    this.divideKingdom(crown,[data],true);
    const battle=this.provoke(s,crown,[],true);
    if(battle)battle.uprising=this.kingdoms.split;
    return battle
  }
  divideKingdom(crown,rebels,manual=false){
    const state=this.kingdoms,origin=rebels[0].s.name;
    const revival=rebels.some(({s})=>!this.capitals().some(t=>t.folk===s.folk));
    const kind=revival?'种族复兴':rebels.some(({s})=>s.fallen)?'复国':'属府自立';
    const unified=!!state.winner;
    const openWager=!!state.winner||this.canPredictKingdom();
    const support=this.divisionSupport(crown,rebels,!manual);
    this.resumeKingdomWar();
    if(!manual&&unified)state.contest=this.year;
    for(const {s,leader} of rebels){
      const province=s.name;
      // The new country reuses a seat, not an eliminated country's wager.
      if(state.pick===s.id)state.defeatedPick??=s.oldName||province;
      s.name=s.oldName||this.countryName();delete s.oldName;delete s.annexed;delete s.fallen;
      s.kingdom=s.id;s.color=this.countryColor(s);
      for(const p of this.people)if(p.team===s.id)delete p.exileFrom;
      s.founded=this.year;s.safeUntil=manual?this.year:this.year+foundingPeace;s.tenure=this.year+6;
      this.story(leader,'率'+province+'脱离'+crown.name+'，建立'+s.name);
      this.effect(s,'自立',s.color)
    }
    for(const [t,next] of support.holdings){t.kingdom=next.id;t.color=next.color}
    for(const v of this.villages)if(v.kingdom===crown.id&&v.patron)v.kingdom=this.sect(v.patron)?.kingdom||v.kingdom;
    for(const [v,next] of support.veins){v.owner=next.id;v.claim=0}
    for(const [p,next] of support.followers){
      this.changeAllegiance(p,next,this.person(next.chief));p.raid=false;
      this.story(p,'响应'+next.name+'，脱离'+crown.name)
    }
    this.reconcileWars();
    this.revision++;
    const nations=rebels.map(r=>r.s.name).join('、'),at=rebels[0].s;
    const msg=manual?origin+'之主'+rebels[0].leader.name+'举兵反抗'+crown.name+'，建立'+nations:
      nations+'脱离'+crown.name+'，'+at.folk+'族'+(revival?'复兴':'另立朝廷');
    this.history(msg,at);this.count(kind);
    state.split=this.recordTale(kind,msg,at,rebels.map(r=>r.leader),2,
      {former:crown.name,nations,contenders:this.capitals().length,manual,closed:!openWager,folk:at.folk,
       limited:!manual&&unified}).id;
    this.recordPeoples()
  }
  restoreKingdomContest(){
    // Old saves from before the first war retain their original founding date.
    const state=this.kingdoms;
    if(!state?.split||state.winner||state.final||state.contest)return;
    const e=this.taleById(state.split);
    if(!e||e.manual||e.local||e.limited===false||this.year-e.year>=contestMin)return;
    const seats=this.capitals();
    if(seats.some(s=>this.sects.some(t=>this.relation(s.id,t.id)==='交战')))return;
    state.contest=e.year;
    for(const s of seats)if(s.founded===e.year)s.safeUntil=Math.max(s.safeUntil||0,e.year+foundingPeace)
  }
  contestYear(){
    const state=this.kingdoms,age=this.year-state.contest;
    if(age<foundingPeace)return;
    const seats=this.capitals(),counts=new Map(seats.map(s=>[s.id,0]));
    const veins=this.springs.filter(v=>!v.dormant&&counts.has(this.sect(v.owner)?.kingdom));
    for(const v of veins){
      const id=this.sect(v.owner).kingdom;
      counts.set(id,counts.get(id)+1)
    }
    // A decisive lead can end the standoff, but never cut a campaign short.
    const dominant=seats.find(s=>counts.get(s.id)>=Math.max(2,veins.length*.6));
    const busy=s=>seats.some(t=>this.relation(s.id,t.id)==='交战');
    if(age>=contestMax||age>=contestMin&&dominant&&!seats.some(busy)){
      delete state.contest;
      this.history((dominant?dominant.name+'占据灵脉优势':'列国对峙已久')+'，诸国开始争夺天下',dominant||seats[0]);
      return
    }
    if((age-foundingPeace)%18)return;
    // Only send the normal war parties. Prefer contesting a rich neighbour's
    // frontier vein, never a leased vein or a partner under a signed truce.
    const ready=seats.filter(s=>!busy(s)&&!(s.safeUntil>this.year))
      .sort((a,b)=>counts.get(a.id)-counts.get(b.id));
    for(const a of ready){
      const targets=ready.filter(b=>a!==b&&this.relation(a.id,b.id)==='中立'&&!this.treaty(a.id,b.id));
      const v=veins.filter(v=>!v.lease&&targets.includes(this.sect(v.owner))&&this.reachable(a,v))
        .sort((x,y)=>counts.get(y.owner)-counts.get(x.owner)||seatDistance(x,a)-seatDistance(y,a))[0];
      if(!v)continue;
      const b=this.sect(v.owner),spring=this.springs.indexOf(v);
      this.pact(a,b,'交战',Math.min(10,contestMax-age),false,{spring});
      if(this.relation(a.id,b.id)!=='交战')continue;
      for(const tie of [a.ties[b.id],b.ties[a.id]])Object.assign(tie,{spring,borderOnly:true});
      const msg=a.name+'与'+b.name+'争夺第'+(spring+1)+'处灵脉，双方约定不攻都城';
      this.history(msg,v);this.recordTale('争脉',msg,v);
      return
    }
  }
  diplomacy(){
    if(!this.kingdoms)return super.diplomacy();
    if(this.revivalYear()||this.kingdoms.winner)return;
    if(this.kingdoms.contest){
      this.contestYear();
      if(this.kingdoms.contest)return
    }
    if(this.year%3!==0)return;
    const seats=this.capitals();
    if(seats.length===2){
      const [a,b]=seats;
      if(a.safeUntil>this.year||b.safeUntil>this.year)return;
      const ready=['中立','交战'].includes(this.relation(a.id,b.id))&&!this.treaty(a.id,b.id);
      if(!ready)return;
      if(!this.kingdoms.final){
        this.kingdoms.final=this.year;
        this.history(a.name+'与'+b.name+'决战，金丹修士御剑出征',a)
      }
      this.pact(a,b,'交战',16);
      return
    }
    const busy=s=>seats.some(q=>this.relation(s.id,q.id)==='交战');
    const ready=seats.filter(s=>!busy(s)&&!(s.safeUntil>this.year));
    while(ready.length>1){
      const a=ready.splice(Math.floor(this.r()*ready.length),1)[0];
      const b=ready.filter(q=>this.relation(a.id,q.id)==='中立'&&!this.treaty(a.id,q.id))
        .sort((x,y)=>seatDistance(a,x)-seatDistance(a,y))[0];
      if(!b)continue;
      this.pact(a,b,'交战',16);
      ready.splice(ready.indexOf(b),1)
    }
  }
  canPredictKingdom(){
    const state=this.kingdoms;
    if(!state||state.winner||state.pick)return false;
    const split=this.taleById(state.split);
    if(split?.closed)return false;
    const startingCount=split?.contenders??this.sects.filter(s=>s.folk).length;
    return this.capitals().length===startingCount
  }
  predictKingdom(id){
    if(!this.canPredictKingdom()||!this.capitals().some(s=>s.id===id))return false;
    this.kingdoms.pick=id;
    return true
  }
  kingdomReport(){
    const rows=this.capitals().map(s=>({s,count:0,cultivators:0,candidate:null}));
    const byId=new Map(rows.map(r=>[r.s.id,r]));
    for(const p of this.people){
      if(p.beast||p.ascended||p.hp<=0)continue;
      const row=byId.get(this.countryOf(p));
      if(!row)continue;
      row.count++;
      if(p.rank>0)row.cultivators++;
      if(p.team===row.s.id&&!p.blessed&&p.age>=14&&!p.job?.captive&&!p.job?.duelField&&
        (!row.candidate||p.rank<row.candidate.rank||p.rank===row.candidate.rank&&p.gift>row.candidate.gift))row.candidate=p
    }
    rows.sort((a,b)=>b.count-a.count||a.s.id-b.s.id);
    for(const r of rows){
      const deficit=rows[0].count-r.count;
      const short=deficit>=5&&r.count<rows[0].count*.7;
      const recruits=Math.min(5,400-this.people.length);
      r.alert=r.s.fort<60?'城防告急':short?'人手不足':'';
      if(r.s.fort<60)r.aid='修复城防';
      else if(short&&recruits>0){r.aid='招募凡人';r.recruits=recruits}
      else if(r.candidate)r.aid='赐福';
      else if(r.s.fort<100)r.aid='修复城防'
    }
    return rows
  }
  helpKingdom(id,action){
    // Recheck the current owner and the requested action at the moment of the tap.
    const r=this.kingdomReport().find(row=>row.s.id===id);
    if(!r||!r.aid||r.aid!==action)return;
    const {s}=r;
    let message;
    if(action==='修复城防'){
      s.fort=Math.min(100,s.fort+30);message=s.name+'城防恢复到 '+Math.ceil(s.fort);
      this.effect(s,'修城',s.color)
    }else if(action==='招募凡人'){
      for(let i=0;i<r.recruits;i++)this.spawn(this.near(s.x+i-2,s.y+4,5)||s,s.id);
      message=s.name+'迎来 '+r.recruits+' 名凡人';this.effect(s,'招募',s.color)
    }else{
      this.bless(r.candidate);message=s.name+'的'+r.candidate.name+'获得天灵根'
    }
    this.log(message,s);
    return message
  }
  restoreKingdoms(){
    const state=this.kingdoms;
    if(!state)return;
    const vacant=!this.sects.some(isCapital);
    // A destroyed last court leaves no overlord. Old saves may already have
    // rebuilt one or more of its former provinces under a dead or empty id.
    const orphan=s=>!isCapital(this.sect(s.kingdom));
    for(const s of this.sects)if(s.folk&&!s.ruin&&orphan(s)){
      s.kingdom=s.id;s.color=this.tribeOf({race:s.folk}).color;
      s.name=s.oldName||s.name.replace(/府$/,'国');delete s.oldName
    }
    const seats=this.capitals();
    if(vacant||state.winner&&(seats.length!==1||seats[0].id!==state.winner)){
      this.resumeKingdomWar();
      state.pick=0;delete state.defeatedPick;delete state.year;
      delete state.split;delete state.contest
    }
    // Leave former capitals free to rebuild until at least two rivals exist.
    for(const s of this.sects)if(!s.vanished&&orphan(s)&&s.kingdom!==0){
      const crown=s.folk&&seats.length<2&&!state.winner?null:this.nearestKingdom(s);
      s.kingdom=crown?.id||0;
      if(crown)s.color=crown.color
    }
    this.restoreInvaders();this.reconcileWars();this.settleSovereignty()
  }
  openGate(s,head,fort,grace){
    super.openGate(s,head,fort,grace);
    if(this.kingdoms&&s.folk)this.electCrown(s,[head]);
    if(this.kingdoms&&s.folk&&!isCapital(this.sect(s.kingdom))){
      this.restoreKingdoms();
      this.history(s.name+'在故都复国',s);
      return
    }
    if(s.folk&&s.kingdom!==s.id){
      s.oldName??=s.name;
      s.name=s.oldName.slice(0,-1)+'府'
    }
  }
  endHostilities(s){
    for(const deal of [...(this.accords||[])])if(deal.from===s.id||deal.to===s.id)this.endTerms(deal);
    for(const t of this.sects)delete t.ties[s.id];
    s.ties={};
    for(const p of this.prisoners())if(p.job.by===s.id||p.job.from===s.id)this.release(p,'战后放归')
  }
  submitSchool(s,winner){
    const c=this.clashBetween(s.id,winner.id);
    if(c&&!c.end)c.outcome=s.name+'服输，保留传承';
    const payment=Math.min(s.coins||0,4);
    s.coins=(s.coins||0)-payment;winner.coins=(winner.coins||0)+payment;
    const spring=this.springs.find(v=>v.owner===s.id&&!v.lease&&!v.dormant);
    if(spring&&this.springs.filter(v=>v.owner===s.id&&!v.dormant).length>1){
      spring.owner=winner.id;spring.claim=spring.progress=0
    }
    s.fort=45;s.safeUntil=this.year+6;s.submittedTo=winner.id;
    delete s.breachUntil;
    if(!this.signTerms(s,winner,true,this.person(s.chief),true))this.decreePact(s,winner,'停战',10);
    this.count('宗门服输');
    const msg=s.name+'向'+winner.name+'服输'+(payment?'，赔付'+payment+'串市钱':'')+'，保留山门传承';
    this.history(msg,s);this.recordTale('服输',msg,s,[this.person(s.chief)],1);
    this.effect(s,'服输');this.revision++
  }
  settleSovereignty(){
    const state=this.kingdoms,seats=this.capitals();
    if(seats.length!==1){
      if(state.winner)this.resumeKingdomWar();
      if(!seats.length){
        state.pick=0;delete state.year;delete state.defeatedPick;
        delete state.split;delete state.final;delete state.contest
      }
      return
    }
    const heir=seats[0];
    if(state.winner===heir.id)return;
    delete state.split;delete state.contest;delete state.final;
    state.winner=heir.id;state.year=this.year;this.count('一统');
    const result=state.pick?(!state.defeatedPick&&state.pick===heir.id?'，你押中了！':'，你看好的国家已落败'):'';
    this.history(heir.name+'统一人界'+result,heir);
    this.recordTale('一统',heir.name+'统一人界'+result,heir,[],2);
    this.effect(heir,'一统',heir.color)
  }
  ruin(s,winner){
    if(!this.kingdoms)return super.ruin(s,winner);
    if(!s||s.ruin||winner&&!this.clashKind(s,winner))return;
    if(!isCapital(s)){
      if(winner&&(this.civilWar(s,winner)||s.kingdom&&s.kingdom===winner.kingdom))
        return this.submitSchool(s,winner);
      return super.ruin(s,winner)
    }
    const former=s.name,head=this.person(s.chief),annex=winner&&this.civilWar(s,winner);
    const residents=this.people.filter(p=>this.countryOf(p)===s.id);
    const prisoners=this.prisoners().filter(p=>p.job.warBy===s.id||p.job.warFrom===s.id||
      this.sect(p.job.by)?.kingdom===s.id||this.sect(p.job.from)?.kingdom===s.id);
    const dependents=this.villages.filter(v=>v.kingdom===s.id||v.patron===s.id);
    const c=winner&&this.clashBetween(s.id,winner.id);
    if(annex){
      if(c&&!c.end)c.outcome=winner.name+'兼并'+former+'，原国改为属府';
      this.endHostilities(s);
      s.oldName=former;s.name=former.replace(/国$/,'')+'府';s.fort=55;
      s.safeUntil=this.year+12;s.annexed=this.year;delete s.breachUntil;
      winner.victories++;this.revision++;this.count('同族兼并')
    }else{
      for(const p of residents)if(this.allegiance(p)===s.folk)p.exileFrom=s.id;
      super.ruin(s,winner);
      s.fallen=this.year;this.count('亡国')
    }
    const heir=winner||this.nearestKingdom(s);
    for(const seat of this.sects)if(seat.kingdom===s.id){
      seat.kingdom=heir?.id||0;
      if(heir)seat.color=heir.color
    }
    for(const p of this.people)if(p.citizen===s.id)p.citizen=heir?.id||0;
    for(const v of dependents){
      if(heir&&!v.patron&&!v.independent)this.setPatron(v,heir.id,false);
      v.kingdom=heir?.id||0
    }
    for(const p of prisoners)if(p.job?.captive)this.release(p,'战后放归');
    if(!heir)this.restoreKingdoms();
    this.reconcileWars();
    const msg=annex?heir.name+'兼并'+former+'，保留'+s.name:
      former+'覆灭'+(heir?'，'+heir.name+'接管故土':'，遗众等待复国');
    this.history(msg,s);this.recordTale(annex?'兼并':'亡国',msg,s,[head],2,{nation:s.id,folk:s.folk});
    this.settleSovereignty();this.recordPeoples()
  }
}
if(typeof module!=='undefined')module.exports=Kingdoms;

;
'use strict';
// The diplomatic tie stays between two crowns. Regiments keep their own
// school, posts, stores and teachers. Aid is local to the invaded country.
class Campaigns extends (typeof module==='undefined'?Kingdoms:require('./kingdoms.js')){
  warTie(a,b){
    if(!a||!b||a===b)return;
    const tie=a.ties[b.id];
    if(tie?.type==='交战'&&tie.until>this.year&&!a.ruin&&!b.ruin&&this.clashKind(a,b))return tie
  }
  invasion(a,b){
    const tie=this.warTie(a,b);
    return !!(tie&&!tie.borderOnly&&a.folk&&b.folk&&a.folk!==b.folk&&tie.invader===a.id)
  }
  // Early saves did not label the aggressor. Recover a declaration only
  // from its contemporary record, never from the order of seat IDs.
  restoreInvaders(){
    const seats=this.capitals(),defenses=[];
    for(const a of seats)for(const b of seats){
      if(a.id>=b.id)continue;
      const t=this.warTie(a,b),other=this.warTie(b,a);
      if(!t||!other||t.borderOnly||t.invader&&other.invader)continue;
      const fight=this.clashBetween(a.id,b.id);
      let id=t.invader||other.invader;
      if(!id){
        const declaration=this.annals.find(e=>e.year===t.since&&
          (e.msg===a.name+'与'+b.name+'爆发战争'||e.msg===b.name+'与'+a.name+'爆发战争'));
        if(declaration)id=declaration.msg.startsWith(a.name+'与')?a.id:b.id;
        else if(fight&&!fight.end&&Math.floor(fight.at/16)+1===t.since)id=fight.a
      }
      if(id!==a.id&&id!==b.id)continue;
      t.invader=other.invader=id;
      if(a.folk!==b.folk)defenses.push(id===a.id?[b,a]:[a,b])
    }
    for(const [home,enemy] of defenses)this.uniteDefenders(home,enemy)
  }
  underAttack(folk){
    if(!this.kingdoms||!folk)return false;
    for(const b of this.sects)if(b.folk===folk&&!b.ruin&&b.id===b.kingdom){
      for(const id in b.ties)if(this.invasion(this.sect(+id),b))return true
    }
    return false
  }
  civilWar(a,b){
    const folk=this.schoolFolk(a);
    return !!folk&&folk===this.schoolFolk(b)
  }
  warBlock(a,b){
    if(!this.kingdoms||!a||!b)return '';
    if(this.civilWar(a,b)&&this.underAttack(this.schoolFolk(a)))return '外敌入侵，先与同族合力退敌';
    if(!a.folk&&!b.folk){
      if(this.nationalTruce(a,b))return '两国已停战，所属宗门须遵守停战约定';
      if(a.kingdom&&a.kingdom===b.kingdom&&this.underAttack(this.sect(a.kingdom).folk))return '国难当头，暂缓境内宗战'
    }
    return ''
  }
  protectedAgent(p,patron){
    const s=this.sect(p.team),other=this.sect(patron),folk=this.allegiance(p);
    return this.schoolFolk(s)===folk&&this.schoolFolk(other)!==folk&&this.underAttack(folk)
  }
  // Both automatic marching and player-issued orders use this eligibility.
  canServe(p,a,b){
    if(!this.kingdoms)return true;
    if(!a||!b||p.beast||p.ascended||p.job?.captive||p.job?.duelField)return false;
    if(this.civilWar(a,b))return p.rank!==20;
    return this.allegiance(p)!==this.schoolFolk(b)
  }
  commandOf(p){return p.job?.protectCountry||this.sect(p.team)?.kingdom||0}
  frontOrder(p,j){
    if(!j||p.team!==j.team)return false;
    const a=this.sect(j.nation||j.team),b=this.sect(j.foreign);
    return !!(this.warTie(a,b)&&(!j.nation||this.countryOf(p)===j.nation)&&this.canServe(p,a,b))
  }
  frontTarget(s,t){
    if(!this.kingdoms||!t.folk)return s;
    return this.standing(s.kingdom)
  }
  // Local fights retain their own report. A march under a national banner
  // does not leak casualties from unrelated challenges or revenge quests.
  engagement(p,q){
    if(this.opposedRivals(p,q)||p.job?.quest?.kind==='avenge'||q.job?.quest?.kind==='avenge')return;
    const a=this.sect(p.team),b=this.sect(q.team);
    const left=this.standing(this.commandOf(p)),right=this.standing(this.commandOf(q));
    if(this.warTie(left,right)&&this.canServe(p,left,right)&&this.canServe(q,right,left))return [left,right];
    if(!p.job?.protectCountry&&!q.job?.protectCountry&&!a?.folk&&!b?.folk&&this.warTie(a,b))return [a,b]
  }
  canPursue(p,q){
    if(!super.canPursue(p,q))return false;
    if(!this.kingdoms)return true;
    if(this.allegiance(p)===this.allegiance(q)&&this.underAttack(this.allegiance(p)))return false;
    if(p.job?.protectCountry||q.job?.protectCountry)return false;
    const a=this.sect(p.team),b=this.sect(q.team);
    if(a&&b&&(this.nationalTruce(a,b)||a.kingdom&&a.kingdom===b.kingdom&&(a.folk||b.folk)))return false;
    const left=this.standing(this.commandOf(p)),right=this.standing(this.commandOf(q));
    if(this.warTie(left,right))return this.canServe(p,left,right)&&this.canServe(q,right,left)&&!left.ties[right.id].borderOnly;
    return !this.warTie(a,b)||this.canServe(p,a,b)&&this.canServe(q,b,a)
  }
  canFightHuman(p,q){
    if(!this.kingdoms||this.opposedRivals(p,q))return super.canFightHuman(p,q);
    if(!p.rank||!q.rank||p.age<5||q.age<5||p.safePass>this.time||q.safePass>this.time||
      p.job?.captive||q.job?.captive||p.job?.aboard||q.job?.aboard||p.job?.talk||q.job?.talk||
      p.job?.ransom||q.job?.ransom||p.job?.border===q.uid||q.job?.border===p.uid||
      p.job?.link===q.uid||q.job?.link===p.uid)return false;
    const a=this.sect(p.team),b=this.sect(q.team);
    const left=this.standing(this.commandOf(p)),right=this.standing(this.commandOf(q));
    const local=!a?.folk&&!b?.folk&&this.warTie(a,b);
    if(this.warTie(left,right)){
      if(!this.canServe(p,left,right)||!this.canServe(q,right,left))return false;
      const tie=left.ties[right.id];
      if(tie.borderOnly&&!p.job?.front&&!q.job?.front)return false;
      return true
    }
    if(p.job?.protectCountry||q.job?.protectCountry)return false;
    if(a&&b&&(this.nationalTruce(a,b)||a.kingdom&&a.kingdom===b.kingdom&&(a.folk||b.folk)))return false;
    if(local)return this.canServe(p,a,b)&&this.canServe(q,b,a);
    return super.canFightHuman(p,q)&&!(this.allegiance(p)===this.allegiance(q)&&this.underAttack(this.allegiance(p)))
  }
  // A relief party serves the host during an invasion even if its members
  // were born in, or still belong to a school in, the opposing country.
  canAid(p,q){
    if(!this.kingdoms)return super.canAid(p,q);
    if(p.team&&p.team===q.team&&!p.job?.protectCountry&&!q.job?.protectCountry)return super.canAid(p,q);
    const side=this.commandOf(p);
    if(!side||side!==this.commandOf(q)||p===q||q.hp<=0||q.ascended||q.beast||q.home||
      q.job?.aboard||q.job?.captive||q.job?.duelField||p.job?.duelField||
      !p.job?.protectCountry&&!q.job?.protectCountry&&this.warTie(this.sect(p.team),this.sect(q.team)))return false;
    return Math.hypot(q.x-p.x,q.y-p.y)<=8
  }
  // Reuse the encounter grid so joint healing and dispels need only the
  // nine adjacent cells. Mastery, education and supplies remain local.
  fieldAllies(p,foe,buckets,local){
    const side=this.standing(this.commandOf(p)),other=this.standing(this.commandOf(foe));
    if(!this.warTie(side,other)||this.opposedRivals(p,foe))return local;
    const key=(p.y>>3)*64+(p.x>>3)+260,allies=[];
    for(let y=-1;y<=1;y++)for(let x=-1;x<=1;x++){
      const group=buckets[key+y*64+x];
      if(group)for(const q of group){
        if(this.commandOf(q)===side.id&&this.canServe(q,side,other)&&this.canAid(p,q))allies.push(q)
      }
    }
    return allies
  }
  stormGate(p,s){
    if(!this.kingdoms)return super.stormGate(p,s);
    if(!p.team||!s||s.ruin||p.job?.protectCountry)return false;
    const a=s.folk?this.standing(this.countryOf(p)):this.sect(p.team),tie=this.warTie(a,s);
    return !!(tie&&!tie.borderOnly&&this.canServe(p,a,s))
  }
  canDefend(p,s){
    return p.rank!==20||!s||!this.sects.some(t=>this.warTie(s,t)&&this.civilWar(s,t))||this.underAttack(this.schoolFolk(s))
  }
  siegeSide(p,s){
    if(p.job?.duelField||p.job?.captive||p.safePass>this.time)return 0;
    if(p.job?.protectCountry)return p.job.protectCountry===s.id&&this.reliefActive(p)?s.id:0;
    const a=this.sect(p.team);
    if(!a)return 0;
    const side=s.folk?this.standing(a.kingdom):a;
    if(!side)return 0;
    if(side===s||this.relation(side.id,s.id)==='结盟'){
      return this.canDefend(p,s)?s.id:0
    }
    return this.stormGate(p,s)?side.id:0
  }
  springSide(p,v,index){
    if(!p.team||p.job?.protectCountry||p.job?.captive||p.job?.duelField||p.safePass>this.time)return 0;
    if(!v.owner)return p.team;
    const s=this.sect(p.team),owner=this.sect(v.owner);
    if(p.rank===20&&owner&&(!this.canDefend(p,owner)||!this.canDefend(p,this.standing(owner.kingdom))))return 0;
    if(v.owner===p.team)return p.team;
    if(!s||!owner)return 0;
    const local=this.warTie(s,owner);
    if(local&&this.canServe(p,s,owner))return !local.borderOnly||local.spring===index?s.id:0;
    const a=this.standing(s.kingdom),b=this.standing(owner.kingdom);
    if(a&&a===b)return v.owner;
    const war=this.warTie(a,b);
    return war&&(!war.borderOnly||war.spring===index)&&this.canServe(p,a,b)?a.id:0
  }
  freeWarPrisoners(a,b){
    for(const q of [...this.treatyPrisoners(a,b),...this.treatyPrisoners(b,a)])this.release(q,'停战放归')
  }
  uniteDefenders(home,enemy,vanguard){
    // Pause internal conflicts, never manufacture a second offensive war.
    for(const a of this.sects)for(const id of Object.keys(a.ties)){
      const b=this.sect(+id);
      if(!b||a.id>=b.id||!this.warTie(a,b))continue;
      if(this.schoolFolk(a)===home.folk&&this.schoolFolk(b)===home.folk||
         a.kingdom===home.id&&b.kingdom===home.id){
        for(const [s,t] of [[a,b],[b,a]])s.ties[t.id]={type:'停战',until:this.year+6};
        this.freeWarPrisoners(a,b);
        const c=this.clashBetween(a.id,b.id);
        if(c&&!c.end)c.outcome='外敌入侵，同族休战'
      }
    }
    for(const p of this.people)if(p.job?.quest&&p.job.foe&&this.allegiance(p)===home.folk&&
      this.allegiance(this.person(p.job.foe))===home.folk)this.endJob(p);
    this.reconcileWars();
    if(this.clashes?.length)this.resolveClashes();
    const msg=enemy.name+'入侵'+home.name+'，'+home.folk+'族休战御敌';
    this.history(msg,home);this.recordTale('共同抗敌',msg,home,[this.person(home.chief)],2);
    this.count('共同抗敌');this.callRelief(home,enemy,vanguard)
  }
  reliefActive(p){
    const j=p.job,home=this.standing(j?.protectCountry),invader=this.standing(j?.foreign);
    return !!(home&&invader&&this.allegiance(p)===home.folk&&j.team===p.team&&
      j.until>this.time&&this.invasion(invader,home))
  }
  callRelief(home,enemy,vanguard){
    const sent=new Map(),pool=[];
    for(const p of this.people){
      if(vanguard?.has(p)||this.allegiance(p)!==home.folk||!p.rank||p.beast||p.hp<35||p.age<16||p.ascended||p.home)continue;
      const id=this.countryOf(p);
      if(p.job?.protectCountry===home.id){sent.set(id,(sent.get(id)||0)+1);continue}
      if(p.mole&&this.protectedAgent(p,p.mole.patron))delete p.mole;
      if(p.job?.spy&&this.protectedAgent(p,p.job.patron||this.person(p.job.link)?.team))this.endJob(p);
      if(p.rank!==20&&(id===enemy.id||id&&this.sect(id)?.folk!==home.folk||p.mole))continue;
      const j=p.job;
      if(p.duty||p.safePass>this.time||!this.reachable(p,home)||j&&
        !(j.patrol||j.mentor||j.homeward||j.mandate&&!j.trial||j.vein!=null&&!j.load&&j.hall))continue;
      if(p.rank===20||!id||id!==home.id||p.team!==home.id)pool.push(p)
    }
    pool.sort((a,b)=>b.rank-a.rank||a.uid-b.uid);
    for(const p of pool){
      const id=this.countryOf(p),n=sent.get(id)||0;
      if(p.rank!==20&&n>=(id?3:2))continue;
      if(p.job)this.endJob(p);
      const emperor=p.rank===20;
      this.schedule(p,emperor?'仙帝护族':'同族驰援',home,{protectCountry:home.id,foreign:enemy.id,until:this.time+256});
      sent.set(id,n+1);
      this.story(p,'应'+home.folk+'族之召，驰援'+home.name);this.count(emperor?'仙帝护族':'同族驰援');
      if(emperor)this.recordTale('仙帝护族',p.name+'驰援'+home.name+'，抵御'+enemy.name,p,[p],2)
    }
  }
  cleanupOrders(){
    for(const p of this.people){
      const j=p.job;
      if(j?.front&&!this.frontOrder(p,j))this.leaveFront(p);
      if(j?.protectCountry&&!this.reliefActive(p))this.endJob(p);
      if(j?.quest?.gate&&!this.stormGate(p,this.sect(j.quest.gate)))this.endJob(p);
      if(p.conjure?.gate&&!this.stormGate(p,this.sect(p.conjure.gate)))delete p.conjure;
      if(p.goal?.siege){
        const t=p.goal.capital?this.sect(p.goal.capital):this.sects.find(s=>Math.hypot(p.goal.x-s.x,p.goal.y-s.y)<2);
        if(!this.stormGate(p,t)){p.raid=false;p.goal=null}
      }
    }
  }
  defeat(p,q){
    if(this.kingdoms&&!this.opposedRivals(p,q)&&!p.beast&&!q.beast&&q.team){
      const a=this.sect(p.team),b=this.sect(q.team);
      const x=this.standing(this.commandOf(p)),y=this.standing(this.commandOf(q));
      if((this.warTie(a,b)&&this.civilWar(a,b)||this.warTie(x,y)&&this.civilWar(x,y))&&
          !this.people.some(r=>r!==q&&r.team===q.team&&r.hp>0&&!r.ascended)){
        q.hp=18;q.safePass=this.time+64;
        if(q.job)this.endJob(q);
        this.schedule(q,'退守祖庭',b,{homeward:true,sparedBy:p.uid,until:this.time+120});
        this.count('保全传承');return true
      }
    }
    return super.defeat(p,q)
  }
  mobilize(){
    for(const p of this.people)if(p.job?.protectCountry&&!this.reliefActive(p))this.endJob(p);
    for(const home of this.capitals())for(const id in home.ties){
      const enemy=this.sect(+id);
      if(this.invasion(enemy,home))this.callRelief(home,enemy)
    }
  }
  work(p){
    const j=p.job;
    if(!this.kingdoms||!j?.protectCountry)return super.work(p);
    if(!this.reliefActive(p)){this.endJob(p);return false}
    p.action=j.social;
    if(Math.hypot(p.x-j.x,p.y-j.y)>5)this.go(p,j,p.rank>=3?2.2:.96,true);
    else p.action=p.rank===20?'仙帝护族':'协防都城';
    return true
  }
}
if(typeof module!=='undefined')module.exports=Campaigns;

;
'use strict';
// Population, political independence and the founding of a dynasty are three
// different transitions. Only an independent capital counts for unification.
class Restoration extends (typeof module==='undefined'?Campaigns:require('./campaigns.js')){
  recordPeoples(rows=this.folkReport(),silent=false){
    const registry=this.kingdoms.ancestry??={};
    for(const r of rows){
      const rec=registry[r.folk]??={peak:0};
      const n=r.people.length;
      rec.peak=Math.max(rec.peak,n);rec.chance=r.chance;
      if(r.countries.length)delete rec.stateless;
      else rec.stateless??=this.year;
      if(!n&&!rec.extinctSince){
        rec.extinctSince=this.year;
        if(!silent){
          const msg=r.folk+'族最后一名族人离世，族谱封存';
          this.history(msg);this.recordTale('种族绝迹',msg,null,[],2,{folk:r.folk});this.count('种族绝迹')
        }
      }
      if(n&&rec.extinctSince){
        const years=this.year-rec.extinctSince,first=r.people[0];
        rec.returned=this.year;delete rec.extinctSince;
        if(!silent){
          const msg=r.folk+'族绝迹'+years+'年后重现，'+first.name+'重续香火';
          this.history(msg,first);this.recordTale('种族重现',msg,first,[first],2,{folk:r.folk});this.count('种族重现')
        }
      }
    }
    return rows
  }
  reap(){
    const total=this.people.length;
    super.reap();
    if(this.kingdoms&&total!==this.people.length)this.recordPeoples()
  }
  restoreExtinct(r){
    const rec=this.kingdoms.ancestry[r.folk];
    if(r.people.length||!rec.extinctSince||this.year<=rec.extinctSince||
       this.people.length+2>this.growthLimit||rec.attempt===this.year)return false;
    rec.attempt=this.year;
    if(this.choice(r.folk.charCodeAt(0),rec.extinctSince,11117)>=0.0005)return false;
    const seat=this.sects.find(s=>s.folk===r.folk),where=seat||{x:150,y:90};
    const at=this.near(where.x,where.y,90,true);
    if(!at||this.people.some(p=>this.nativeLife(p)&&p.folk===r.folk))return false;
    // Parentless arrivals only. Never assign a third species to a couple,
    // reuse the soul of a living actor, or grant a country on arrival.
    for(let i=0;i<2;i++){
      const p=this.spawn(at,0,false,null,null,null,r.folk);
      p.age=18+i;p.rank=1;p.resurgent=this.year;
      if(seat)p.exileFrom=seat.id;
      this.story(p,'灵气复苏，'+r.folk+'族重现山海')
    }
    this.recordPeoples();return true
  }
  localSite(s){
    const offsets=[[12,0],[0,12],[-12,0],[0,-12],[10,10],[-10,10],[10,-10],[-10,-10],[17,0],[0,17],[-17,0],[0,-17]];
    for(const [x,y] of offsets){
      const at=this.near(s.x+x,s.y+y,4);
      if(at&&this.reachable(s,at)&&[...this.sects,...this.villages].every(t=>Math.hypot(at.x-t.x,at.y-t.y)>=9))return at
    }
  }
  localPlan(s){
    if(!this.kingdoms||!s||this.sect(s.id)!==s||s.folk||s.ruin||s.vanished)return;
    const crown=this.standing(s.kingdom),folk=this.schoolFolk(s),leader=this.person(s.chief);
    const members=this.people.filter(p=>p.team===s.id&&this.nativeLife(p)&&this.allegiance(p)===folk&&!p.job?.captive);
    const fighters=members.filter(p=>p.age>=16&&p.rank&&!p.possessed);
    const free=p=>!p.duty&&!p.conjure&&!p.claimThrone&&p.hp>=55&&!this.destined(p)&&this.readyForClash(p,s);
    const crew=fighters.filter(p=>p!==leader&&free(p)).sort((a,b)=>a.rank-b.rank||a.uid-b.uid);
    const old=this.sect(s.foundedSeat),needs=[];
    if(!folk||old)needs.push(old?'已有故都，可由属府自立或召集遗民复国':'尚无立国族群');
    if(this.underAttack(folk))needs.push('本族正在共同抗敌');
    if(s.safeUntil>this.year||crown?.safeUntil>this.year)needs.push('仍在休养');
    if(this.sects.some(t=>this.warTie(t,s)))needs.push('宗战尚未结束');
    if(!leader||!fighters.includes(leader)||leader.rank<2)needs.push('须有本族筑基以上掌门');
    else if(!free(leader))needs.push('掌门正有要务或伤病');
    if(members.length<8)needs.push('还缺 '+(8-members.length)+' 位本族门人');
    if(crew.length<2)needs.push('须有两名空闲成年修士随行');
    const at=needs.length?null:this.localSite(s);
    if(!needs.length&&!at)needs.push('附近没有合适的建都之地');
    const revival=!this.capitals().some(t=>t.folk===folk);
    return {s,crown,folk,leader,crew:crew.slice(0,2),at,locals:members.length,fighters:fighters.length,
      revival,reason:needs.join('，')}
  }
  countryColor(s){
    const peers=this.capitals().filter(t=>t!==s&&t.folk===s.folk);
    const primary=this.tribeOf({race:s.folk}).color;
    const palette=[primary,'#f7a15c','#4ccbb7','#e58fff','#79a0ff','#e6649d','#d7e958','#9bc6ca'];
    return palette.find(color=>!peers.some(t=>t.color===color))||primary
  }
  foundLocal(s,leader,manual=true){
    const plan=this.localPlan(s);
    if(!plan||plan.reason||plan.leader!==leader)return;
    const {crown,folk,crew,at,revival}=plan,state=this.kingdoms;
    const name=this.countryName(),open=!!state.winner||this.canPredictKingdom();
    const country=this.found(at,s.side,true);
    Object.assign(country,{name,folk,kingdom:country.id,side:s.side,book:s.book,chief:leader.uid,
      safeUntil:this.year+12,foundingSchool:s.id,tenure:this.year+6});
    country.color=this.countryColor(country);
    s.foundedSeat=country.id;s.kingdom=country.id;s.color=country.color;
    for(const p of [leader,...crew]){
      this.changeAllegiance(p,country,leader);
      p.raid=false;delete p.exileFrom;this.story(p,'自'+s.name+'开国，立'+name)
    }
    this.electCrown(country,[leader,...crew]);
    this.elect(s,this.people.filter(p=>p.team===s.id));
    for(const v of this.villages)if(v.patron===s.id)v.kingdom=country.id;
    const spring=this.springs.filter(v=>!v.owner&&!v.lease&&!v.progress&&this.reachable(country,v))
      .sort((a,b)=>Math.hypot(a.x-at.x,a.y-at.y)-Math.hypot(b.x-at.x,b.y-at.y))[0];
    if(spring&&Math.hypot(spring.x-at.x,spring.y-at.y)<48)spring.owner=country.id;
    const former=crown?.name||'无主之地';
    const kind=revival?'种族复兴':'地方建国',msg=leader.name+'率'+s.name+'门人建立'+name+'，'+folk+'族'+(revival?'复兴':'再立新国');
    this.resumeKingdomWar();delete state.contest;
    this.history(msg,country);this.count(kind);
    state.split=this.recordTale(kind,msg,country,[leader],2,{former,nations:name,contenders:this.capitals().length,
      manual,closed:!open,folk,local:true}).id;
    this.effect(country,'立国',country.color);this.reconcileWars();this.settleSovereignty();this.recordPeoples();
    return country
  }
  // Check real local strength even before a first unification. An occupied
  // homeland has priority over founding a second country of the same people.
  revivalYear(){
    const state=this.kingdoms;
    if(state.checked===this.year)return false;
    state.checked=this.year;
    const rows=this.recordPeoples();
    for(const r of rows)if(!r.people.length)this.restoreExtinct(r);
    if(this.year%3!==0)return false;
    if(state.schoolSeeds){
      state.schoolSeeds=state.schoolSeeds.filter(id=>{
        const s=this.standing(id);
        return s&&!this.sects.some(t=>!t.folk&&t.kingdom===id&&!t.vanished)&&!this.foundingSchool(s,true)
      });
      if(!state.schoolSeeds.length||this.sects.length>=18)delete state.schoolSeeds
    }
    const ready=[];
    for(const r of rows){
      const returning=!r.countries.length;
      for(const seat of this.sects){
        if(seat.folk!==r.folk||seat.ruin||seat.id===seat.kingdom)continue;
        const data=this.provinceStatus(seat);
        if(!data||data.reason||this.year-seat.founded<9)continue;
        const {leader,fighters}=data;
        const hero=leader.chosenAt||leader.talentAt||leader.previous||r.emperors.length;
        const chance=(returning?.13:.022)+(hero?.08:0)+Math.min(.12,fighters*.004);
        if(this.choice(seat.id,leader.uid,1573)<chance)ready.push({...data,returning})
      }
    }
    if(ready.length){
      const best=ready.sort((a,b)=>Number(b.returning)-Number(a.returning)||b.fighters-a.fighters)[0];
      this.divideKingdom(best.crown,[best]);return true
    }
    for(const r of rows)for(const s of r.schools){
      if(s.foundedSeat||this.year-s.founded<15)continue;
      const data=this.localPlan(s);
      if(!data||data.reason)continue;
      const rate=data.revival?.18:.025;
      if(this.choice(s.id,data.leader.uid,1757)<rate&&this.foundLocal(s,data.leader,false))return true
    }
    return false
  }
}
if(typeof module!=='undefined')module.exports=Restoration;

;
'use strict';
// Portals are terrain events, never seats, teams or contenders for the throne.
const riftHosts=[
  {key:'ember',label:'魔族',name:'狱火之门',guard:'魔将',pet:'狱火獒',gate:11,skin:13,beast:5,color:'#ff984c'},
  {key:'shade',label:'异族',name:'幽冥之门',guard:'魂使',pet:'噬魂蝠',gate:9,skin:12,beast:16,color:'#65f5df'}
];
const riftRange=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
// Sixteen simulation steps are one year. Age and growth diverge when lives
// are lost or a wave is wiped out. Sealing freezes both clocks.
const riftStages=[
  {name:'空间裂缝',years:0,rank:1,need:6},
  {name:'小型裂隙',years:5,rank:2,need:9},
  {name:'中型裂隙',years:15,rank:3,need:14},
  {name:'大型裂隙',years:30,rank:4,need:32},
  {name:'灭世裂隙',years:50,rank:5,need:90}
];
class RiftPortals extends (typeof module==='undefined'?Restoration:require('./restoration.js')){
  riftTypes(){return riftHosts}
  riftGate(key){return this.riftGates?.find(g=>g.key===key)}
  riftHost(g){return riftHosts.find(t=>t.key===g.key)}
  riftStage(g){return riftStages[g.stage]}
  riftNext(g){return riftStages[g.stage+1]?.years}
  riftNews(g,msg,people=[],level=1){
    this.history(msg,g);
    this.recordTale('裂隙',msg,g,people,level)
  }
  naturalRiftYear(){
    if(this.realms||this.plane||this.tribes||this.noNaturalRifts||this.time<160)return;
    this.nextNaturalRift??=160+Math.floor(this.choice(0,1,824)*6)*16;
    if(this.time<this.nextNaturalRift)return;
    this.nextNaturalRift=this.time+32;
    const types=riftHosts.filter(h=>!this.riftGate(h.key));
    if(!types.length)return;
    const homes=[...this.sects.filter(s=>!s.ruin),...this.villages];
    if(!homes.length)return;
    let site,score=-1;
    // A few seeded samples near settlements favour scars and rich veins.
    for(let i=0;i<36;i++){
      const home=this.pick(homes),angle=this.r()*Math.PI*2,r=23+this.r()*24;
      const a=this.near(home.x+Math.cos(angle)*r,home.y+Math.sin(angle)*r,4);
      if(!a||this.riftSiteError(a)||!this.reachable(home,a))continue;
      const value=this.r()+this.qiAt(a)/580+(this.scars.some(h=>riftRange(h,a)<h.r+12)?.6:0);
      if(value>score){score=value;site=a}
    }
    if(!site)return;
    const host=this.pick(types),g=this.addRift(host.key,site);
    g.natural=true;g.next=this.time+24;
    this.nextNaturalRift=this.time+16*(15+Math.floor(this.r()*11));
    const home=homes.sort((a,b)=>riftRange(a,g)-riftRange(b,g))[0];
    this.riftNews(g,home.name+'附近天裂，'+host.name+'即将开启');
    this.effect(g,'天现异象',host.color)
  }
  riftSiteError(a){
    if(!a||!Number.isFinite(a.x)||!Number.isFinite(a.y)||!this.dry(a.x,a.y))return '请在陆地上开裂隙';
    if(this.riftGates?.some(g=>riftRange(g,a)<15))return '两扇传送门离得太近';
    if(this.sects.some(s=>!s.vanished&&riftRange(s,a)<12)||this.villages.some(v=>riftRange(v,a)<10)||
        this.springs.some(v=>riftRange(v,a)<7)||this.sites.some(v=>riftRange(v,a)<8))return '请避开城池、村落、灵脉和秘境';
    return ''
  }
  openRift(key,at){
    const host=riftHosts.find(t=>t.key===key);
    if(!host||this.realms||this.tribes)return {error:'此世界不支持空间裂隙'};
    if(this.riftGate(key))return {error:host.name+'已存在'};
    const error=this.riftSiteError(at);
    if(error)return {error};
    const gate=this.addRift(key,at);
    this.riftNews(gate,host.name+'在人界开启，门后传来异响');
    this.effect(gate,'裂隙开启',host.color);
    return {gate}
  }
  addRift(key,at){
    const gate={key,x:Math.floor(at.x)+.5,y:Math.floor(at.y)+.5,flow:true,wave:0,
      arrived:0,opened:this.time,next:this.time+12,left:0,age:0,growth:0,stage:0,
      qi:0,deaths:0,cleared:0,seal:0,waves:{},callAt:this.time+16};
    (this.riftGates??=[]).push(gate);
    return gate
  }
  setRiftFlow(g,enabled){
    if(!g||this.riftGate(g.key)!==g||typeof enabled!=='boolean'||g.flow===enabled)return false;
    this.releaseRift(g);
    g.flow=enabled;g.next=this.time+12;g.left=0;g.seal=0;g.callAt=this.time+16;
    const host=riftHosts.find(t=>t.key===g.key);
    this.history(host.name+(enabled?'重新开启':'被封印，异族来路已断'),g);
    return true
  }
  closeRift(g,sealed=false){
    if(!g||this.riftGate(g.key)!==g)return false;
    this.releaseRift(g);
    this.riftGates.splice(this.riftGates.indexOf(g),1);
    if(!sealed)this.history(this.riftHost(g).name+'消散',g);
    return true
  }
  riftCount(g){return this.people.filter(p=>p.riftOrigin===g.key&&p.hp>0).length}
  // Until the lord arrives the sixteenth place is reserved. The world limit
  // still applies to every arrival, including a lord.
  riftFull(g){return this.people.length>=this.growthLimit||this.riftCount(g)>=(g.lordId?16:15)}
  growRift(g){
    g.age++;g.growth++;
    if(g.age%16===0){
      const n=Math.min(32,Math.floor(this.qiAt(g)/7));
      if(n&&this.drawQi(g,n))g.qi+=n
    }
    const next=this.riftNext(g);
    if(next&&g.growth>=next*16){
      g.stage++;g.callAt=this.time;
      const title=this.riftStage(g).name;
      this.effect(g,title,'#ff8563');
      this.riftNews(g,this.riftHost(g).name+'扩为'+title+(g.stage===4?'，天下共接讨魔令':g.stage===3?'，附近各宗求援':''),[],g.stage>=3?2:1)
    }
    if(g.stage===4&&!g.lordId&&this.people.length<this.growthLimit&&this.riftCount(g)<16)this.summonRiftLord(g)
  }
  reap(){
    const before=this.people;
    super.reap();
    if(!this.riftGates?.length||before===this.people)return;
    for(const p of before)if(p.hp<=0&&!p.ascended){
      for(const g of this.riftGates){
        if(!g.flow)continue;
        if(riftRange(p,g)<26){
          g.deaths++;g.growth+=p.riftOrigin?2:9;
          if(p.job?.rift===g.key&&p.job.role==='seal'&&g.seal>0){
            g.seal=Math.max(0,g.seal-24);
            this.effect(g,'阵脚失守','#ff9474')
          }
        }
      }
    }
  }
  checkRiftWaves(g){
    for(const wave of Object.keys(g.waves)){
      if(g.left&&g.wave===+wave)continue;
      if(this.people.some(p=>p.riftOrigin===g.key&&p.portalTime===g.opened&&p.fromWave===+wave&&p.hp>0))continue;
      delete g.waves[wave];g.cleared++;
      g.growth=Math.max(this.riftStage(g).years*16,g.growth-16);
      this.effect(g,'入侵平息','#96ffdc')
    }
  }
  stepRifts(){
    for(const g of this.riftGates){
      if(!g.flow)continue;
      if(this.time%4===0)this.checkRiftWaves(g);
      this.growRift(g);
      if(this.time>=g.callAt)this.callRiftParty(g);
      if(this.time<g.next||this.riftFull(g))continue;
      const h=this.riftHost(g);
      if(!g.left){
        g.wave++;g.left=3+(g.wave-1)%3;
        this.log(h.name+' · 第'+g.wave+'波入侵',g);
        this.effect(g,'异族来袭',h.color)
      }
      // Stagger the arrivals so each body actually emerges from the gate.
      const guard=g.left===1||g.left===4;
      const p=this.spawn(g,0,true,null,guard?h.guard:h.pet);
      p.riftOrigin=g.key;p.riftSkin=guard?h.skin:h.beast;
      p.fromWave=g.wave;p.portalTime=g.opened;g.waves[g.wave]=true;
      p.rank=this.riftStage(g).rank+(guard?1:0);p.root=g.key==='ember'?'火':'水';
      p.action='穿越裂隙';p.emerged=this.time;
      const angle=[.2,2.9,1.55,-.6,-2.54][g.arrived%5];
      p.goal=this.near(g.x+Math.cos(angle)*8,g.y+Math.sin(angle)*8,3);
      g.arrived++;g.left--;
      g.next=this.time+(g.left?2:64+Math.floor(this.r()*33))
    }
  }
  raidFromRift(p){
    if(!p.goal?.raid||this.time>=p.goal.until||riftRange(p,p.goal)<2){
      let target,range=Infinity;
      const seats=p.demon?this.sects.filter(s=>!s.ruin):null;
      for(const a of seats?.length?seats:[...this.villages,...this.sects]){
        if(a.ruin||riftRange(p,a)<2||riftRange(p,a)>=range||!this.reachable(p,a))continue;
        range=riftRange(p,a);target=a
      }
      if(!target){
        for(const q of this.people){
          if(q.beast||q.hp<=0||q.ascended||q.job?.aboard||riftRange(p,q)>=range||!this.reachable(p,q))continue;
          target=q;range=riftRange(p,q)
        }
      }
      const a=target||this.near(p.x+this.r()*20-10,p.y+this.r()*20-10,5)||p;
      p.goal={x:a.x,y:a.y,raid:true,until:this.time+48}
    }
    p.action='侵袭人界';
    this.go(p,p.goal,.84,true)
  }
  // Keep old seat indices stable: other archives, people and events reference them.
  migrateRiftCamps(){
    for(const g of this.riftGates||[])if(g.stage==null){
      const age=g.flow?Math.max(0,this.time-g.opened):0;
      Object.assign(g,{age,growth:age,stage:riftStages.filter(s=>age>=s.years*16).length-1,
        qi:0,deaths:0,cleared:0,seal:0,waves:{},callAt:this.time+16})
    }
    const old=this.sects.filter(s=>s.rift&&riftHosts.some(h=>h.key===s.rift.key));
    if(!old.length&&!this.pendingRifts)return;
    const removed=new Set(old.map(s=>s.id));
    for(const s of old){
      const r=s.rift;
      if(!s.ruin&&!r.lost&&!this.riftGate(r.key)){
        const g=this.addRift(r.key,r.entrance&&this.dry(r.entrance.x,r.entrance.y)?r.entrance:s);
        g.flow=r.flow!==false;g.arrived=r.arrived||0
      }
      for(const p of this.people){
        if(p.job?.restore===s.id||p.job?.reclaim===s.id)this.endJob(p);
        if(p.team!==s.id)continue;
        if(p.job)this.endJob(p);
        p.team=0;p.goal=null;p.raid=false;
        if(p.riftSkin!=null&&!p.home){
          p.beast=true;p.riftOrigin=r.key;p.rank=Math.min(3,p.rank);delete p.mind
        }
      }
      for(const t of this.sects)delete t.ties[s.id];
      Object.assign(s,{vanished:true,ruin:true,fort:0,chief:0,ties:{},kingdom:0});
      delete s.end;delete s.folk;delete s.rift
    }
    for(const q of this.pendingRifts||[])if(!this.riftGate(q.key))this.addRift(q.key,q);
    delete this.pendingRifts;
    for(const v of this.springs){
      if(removed.has(v.owner))v.owner=0;
      if(removed.has(v.claim)){v.claim=0;v.progress=0}
    }
    for(const v of this.villages)if(removed.has(v.patron))this.setPatron(v,0,false);
    if(this.kingdoms&&old.length){
      for(const t of this.sects)if(removed.has(t.kingdom)&&t.folk&&!t.ruin)t.kingdom=t.id;
      for(const t of this.sects)if(removed.has(t.kingdom)){
        const crown=this.nearestKingdom(t);
        t.kingdom=crown?.id||0;if(crown)t.color=crown.color
      }
      const state=this.kingdoms,seats=this.capitals();
      if(removed.has(state.pick))state.pick=0;
      if(removed.has(state.winner))state.winner=0;
      if(seats.length!==2)delete state.final;
      if(seats.length===1&&!state.winner){state.winner=seats[0].id;state.year=this.year}
    }
    this.revision++
  }
}
if(typeof module!=='undefined')module.exports=RiftPortals;

;
'use strict';
const portalDistance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const sealPower=rank=>[0,1,3,7,16,36][rank]??(36+(rank-5)*12);
const demonNames={
  ember:['焚天魔尊','赤烬魔尊','离火魔尊'],
  shade:['九幽魔尊','蚀月魔尊','吞魂魔尊']
};
class RiftWar extends (typeof module==='undefined'?RiftPortals:require('./rifts.js')){
  // Use real, available people. Existing escorts, duels, tribulations and
  // the player's chosen protagonist are not interrupted by a summons.
  callRiftParty(g){
    g.callAt=this.time+32;
    const tier=g.stage,radius=[52,65,85,122,400][tier],max=[4,5,7,10,15][tier];
    const party=this.people.filter(p=>p.job?.rift===g.key);
    let seals=party.filter(p=>p.job.role==='seal').length;
    const teams=this.sects.filter(s=>!s.ruin&&portalDistance(s,g)<=radius)
      .sort((a,b)=>portalDistance(a,g)-portalDistance(b,g));
    const able=p=>p.rank&&this.freeChampion(p)&&!(p.riftRest>this.time)&&
      portalDistance(p,g)<radius+36&&this.reachable(p,g);
    const send=(p,role)=>{
      const angle=party.length*2.4+g.opened,ring=role==='guard'?11:7;
      const station=this.near(g.x+Math.cos(angle)*ring,g.y+Math.sin(angle)*ring,3);
      const at=station&&this.reachable(p,station)?station:g;
      const job=role==='guard'?'护卫法阵':role==='seal'?'赶赴封印':'窃取魔气';
      this.schedule(p,job,at,{rift:g.key,role,name:this.riftHost(g).name,until:this.time+224});
      party.push(p);if(role==='seal')seals++
    };
    for(const s of teams){
      if(party.length>=max)break;
      const war=Object.values(s.ties).some(t=>t.type==='交战'&&t.until>this.year);
      const local=portalDistance(s,g)<38,roll=this.choice(s.id,g.opened,361);
      // A besieged or distant court is less likely to answer. Some demonic
      // sects send one opportunist until the threat reaches their own gates.
      if(s.fort<35||roll<(war?.51:local?.06:.28)+(s.side==='魔'?.13:0)-tier*.06)continue;
      const attending=party.filter(p=>p.team===s.id).length;
      const limit=Math.min(max,tier>=2?4:max,war?2:5);
      if(attending>=limit)continue;
      const group=this.people.filter(p=>p.team===s.id&&able(p)&&(tier>=3||p.uid!==s.chief));
      group.sort((a,b)=>tier>=2?b.rank-a.rank||portalDistance(a,g)-portalDistance(b,g):
        Math.abs(a.rank-2)-Math.abs(b.rank-2)||portalDistance(a,g)-portalDistance(b,g));
      if(!group.length)continue;
      const steal=s.side==='魔'&&tier<4&&this.choice(s.id,g.opened,870)<(local?.15:.44);
      if(steal&&(attending||party.some(p=>p.job.role==='steal')))continue;
      const size=Math.min(group.length,limit-attending,max-party.length,steal?1:5);
      for(const p of group.slice(0,size)){
        const guard=seals>=Math.ceil(max*.62)||party.length===1&&seals===1;
        send(p,steal?'steal':guard?'guard':'seal')
      }
      if(!attending){
        const leader=group[0],task=steal?'潜往裂隙窃取魔气':(size>1?'等'+size+'人':'')+'前去镇压'+this.riftHost(g).name;
        this.riftNews(g,s.name+'派'+leader.name+task,[leader])
      }
    }
    if(!party.some(p=>!p.team)){
      const rogue=this.people.find(p=>!p.team&&able(p));
      if(rogue)send(rogue,seals?'guard':'seal')
    }
  }
  leaveRift(p){
    this.endJob(p);p.riftRest=this.time+48;p.action='撤离裂隙'
  }
  releaseRift(g){
    for(const p of this.people)if(p.job?.rift===g.key)this.leaveRift(p);
    g.links=[];g.force=0;g.disrupt=0
  }
  riftWork(p){
    const j=p.job,g=this.riftGate(j.rift);
    if(!g?.flow||j.team!==p.team||j.until<=this.time||p.hp<22||!this.reachable(p,g)){
      this.leaveRift(p);return true
    }
    if(portalDistance(p,j)>1.6){
      p.action=j.social;this.go(p,j,p.rank>=3?1.64:1.08,true);return true
    }
    p.action=j.role==='guard'?'护卫法阵':j.role==='steal'?'窃取魔气':'结阵封印';
    p.left=g.x<p.x;j.present=this.time;
    if(j.role==='steal'&&this.time%4===0){
      const n=Math.min(4,g.qi);
      g.qi-=n;p.xp+=n;
      if(!j.exposed&&g.seal>0){
        j.exposed=true;this.effect(p,'破阵','#fe88b0');
        this.riftNews(g,p.name+'暗中牵走阵眼灵气，封印受阻',[p])
      }
    }
    return true
  }
  resolveSeals(){
    for(const g of this.riftGates.slice()){
      if(!g.flow)continue;
      const present=[];
      let power=0,disrupt=0;
      for(const p of this.people){
        const j=p.job;
        if(j?.rift!==g.key)continue;
        if(j.team!==p.team||j.until<=this.time){this.leaveRift(p);continue}
        if(j.present!==this.time||p.hp<=0||p.ascended||portalDistance(p,j)>1.6)continue;
        present.push(p);
        if(j.role==='seal')power+=sealPower(p.rank);
        if(j.role==='steal')disrupt+=sealPower(p.rank)+3
      }
      g.links=present.map(p=>p.uid);g.force=power;g.disrupt=disrupt;
      const ratio=(power-disrupt)/this.riftStage(g).need;
      const rate=ratio>=1?Math.min(1.55,ratio)*100/(54+12*g.stage):disrupt?-.85:power?-.12:-.55;
      g.seal=Math.max(0,g.seal+rate);
      if(g.seal<100)continue;
      const defenders=present.filter(p=>p.job.role!=='steal');
      const head=defenders.find(p=>p.job.role==='seal');
      for(const p of defenders){
        p.riftMerit=(p.riftMerit||0)+g.stage+1;p.merit=(p.merit||0)+1;
        p.xp+=Math.ceil(this.need(p)*.17);
        this.story(p,'合力封印'+this.riftHost(g).name+'，获得'+(g.stage+1)+'点功德');
        this.effect(p,'功德 +'+(g.stage+1),'#ffe888')
      }
      this.riftNews(g,head.name+(defenders.length>1?'等'+defenders.length+'人':'')+'封印'+this.riftHost(g).name+
        (this.person(g.lordId)?.demon?'，魔尊仍在人界':''),defenders,2);
      this.count('封印裂隙');this.effect(g,'封印成功','#fff196');
      this.lastRiftSeal={x:g.x,y:g.y,time:this.time};
      this.closeRift(g,true)
    }
  }
  // No dependence on the current strongest resident. Only the simulation
  // rolls once, at the instant the lord can enter the world.
  riftLordRank(g){
    const age=g.age/16;
    const power=age/22+g.qi/285+g.deaths/8;
    return Math.min(20,5+Math.floor(power*(.5+.55*this.r())+this.r()**3*5))
  }
  summonRiftLord(g){
    const h=this.riftHost(g);
    const p=this.spawn(g,0,true,null,this.pick(demonNames[g.key]));
    p.rank=this.riftLordRank(g);p.riftOrigin=g.key;p.riftSkin=h.skin;p.root=g.key==='ember'?'火':'水';
    p.demon={born:this.time,skill:g.key==='ember'?'焚天魔焰':'万魂噬心',cast:this.time+8,
      summon:this.time+64,call:this.time,qi:g.qi,deaths:g.deaths,age:g.age};
    p.action='降临人界';g.lordId=p.uid;g.arrived++;
    this.lastRiftLord={x:p.x,y:p.y,time:this.time,uid:p.uid};
    this.riftNews(g,this.realm(p)+'境的'+p.name+'自'+h.name+'降临，天下共讨之',[p],2);
    this.count('魔尊降临');this.effect(p,'魔尊降临','#ff996a')
  }
  callLordHunters(p){
    p.demon.call=this.time+64;
    let total=this.people.filter(q=>q.job?.lordHunt===p.uid).length;
    for(const s of this.sects){
      if(total>=9)break;
      if(s.ruin||s.fort<35||this.choice(s.id,p.uid,422)<.25)continue;
      const aid=this.people.filter(q=>q.team===s.id&&q.rank>=2&&this.freeChampion(q)&&this.reachable(q,p))
        .sort((a,b)=>b.rank-a.rank).slice(0,Math.min(2,9-total));
      for(const q of aid){
        this.schedule(q,'讨伐魔尊',p,{lordHunt:p.uid,until:this.time+240});total++
      }
    }
  }
  pursueLord(p){
    const q=this.person(p.job.lordHunt);
    if(!q?.demon||p.job.until<=this.time||p.hp<25||!this.reachable(p,q)){this.endJob(p);return true}
    p.action='讨伐魔尊';p.job.x=q.x;p.job.y=q.y;
    this.go(p,q,p.rank>=3?1.75:1.1,true);return true
  }
  demonStep(p){
    const d=p.demon;
    if(this.time>=d.call)this.callLordHunters(p);
    if(this.time>=d.summon&&!this.riftFull(this.riftGate(p.riftOrigin)||{key:p.riftOrigin,lordId:p.uid})){
      const h=this.riftTypes().find(t=>t.key===p.riftOrigin);
      const q=this.spawn(p,0,true,null,h.guard);
      q.rank=Math.min(6,Math.max(3,Math.floor(p.rank/2)));q.riftOrigin=p.riftOrigin;q.riftSkin=h.skin;
      d.summon=this.time+96;this.effect(p,'唤魔','#e598ff')
    }
    if(!d.retreat&&p.rank<20&&this.time%8===0){
      const source=this.springs.find(v=>!v.dormant&&portalDistance(v,p)<8);
      if(source&&this.drawQi(source,18)){
        p.xp+=Math.ceil(this.need(p)*.035);
        if(p.xp>=this.need(p)){
          p.xp=0;p.rank++;this.effect(p,this.realm(p),'#fd91eb');
          this.riftNews(p,p.name+'吞噬灵脉，突破至'+this.realm(p),[p])
        }
      }
    }
    if(p.hp<38&&!(d.rest>this.time)&&!d.retreat){
      const spring=this.springs.filter(v=>!v.dormant&&this.qiAt(v)>=12&&this.reachable(p,v))
        .sort((a,b)=>portalDistance(p,a)-portalDistance(p,b))[0];
      if(spring){
        d.retreat={x:spring.x,y:spring.y,until:this.time+64};d.rest=this.time+160;
        this.effect(p,'遁走','#ec9fee')
      }
    }
    if(d.retreat){
      const a=d.retreat;
      if(a.until<=this.time||p.hp>=86){delete d.retreat;return false}
      if(portalDistance(p,a)>3){p.action='遁向灵脉';this.go(p,a,1.7,true)}
      else if(this.drawQi(a,8)){p.hp=Math.min(100,p.hp+4);p.action='吞灵疗伤'}
      else delete d.retreat;
      return true
    }
    return false
  }
  cast(p,foe,range,...args){
    const d=p.demon;
    if(!d)return super.cast(p,foe,range,...args);
    if(range>10||d.cast>this.time)return false;
    d.cast=this.time+Math.max(14,30-Math.floor(p.rank*.7));p.action=d.skill;
    this.effect(p,d.skill,'#ffb37e');
    const victims=this.people.filter(q=>!q.beast&&q.hp>0&&!q.ascended&&!q.job?.aboard&&!q.job?.captive&&
      q.age>=5&&portalDistance(q,foe)<5).slice(0,5);
    for(const q of victims){
      this.fx.push({type:'术',kind:p.root,source:p.uid,targetId:q.uid,fromX:p.x,fromY:p.y,x:q.x,y:q.y,t:0});
      this.hit(p,q,12+p.rank*1.65,false,true)
    }
    return true
  }
  damage(p,q){
    const n=super.damage(p,q);
    return p.demon?n*(1+p.rank*.065):p.riftOrigin?n*(.84+p.rank*.12):n
  }
  hit(p,q,n,...args){
    if(q.demon)n/=2.8+q.rank*.32+Math.max(0,q.rank-p.rank)*.5;
    return super.hit(p,q,n,...args)
  }
  kill(p,q){
    super.kill(p,q);
    if(q.killer!==p.uid)return;
    if(p.demon){p.hp=Math.min(100,p.hp+12);this.effect(p,'噬魂','#f68bc8')}
    if(!q.riftOrigin||p.beast)return;
    const boost=q.demon ? .6 : .05;
    p.xp+=Math.ceil(this.need(p)*boost);
    p.riftSlain=(p.riftSlain||0)+1;
    if(p.riftSlain===1||q.demon){
      this.story(p,'炼化'+q.name+'的异界内丹，修为精进');
      this.effect(p,'炼化内丹','#ffdf86')
    }
    if(q.demon||this.r()<.12){
      this.learnArt(p,q.root,'参悟异界传承');p.material=(p.material||0)+(q.demon?10:2);
      this.effect(p,'异界灵材','#ffdf86')
    }
    if(!q.demon)return;
    p.riftMerit=(p.riftMerit||0)+10;
    this.story(p,'斩杀'+q.name+'，功德加身');
    this.riftNews(q,p.name+'斩杀'+this.realm(q)+'境的'+q.name+'，人间浩劫平息',[p,q],2);
    this.count('讨灭魔尊');
    for(const t of this.people)if(t.job?.lordHunt===q.uid)this.endJob(t)
  }
}
if(typeof module!=='undefined')module.exports=RiftWar;

;
'use strict';
const W=320,H=192,N=W*H;
const roots=['金','木','水','火','土'];
const affinities={金:'斗法伤害 +25%',木:'脱战恢复加快',水:'灵脉内修炼 +25%',火:'游历修炼 +20%',土:'受到伤害 -20%'};
const colors=['#4ae1de','#ff9662','#ce9aff','#f7d755','#92eb70','#ff95ae','#77aeff'];
const sectNames=['碧霄宗','丹霞谷','紫微宫','长明观','松风门','落英阁','沧溟派','太虚宗','凌云殿','青城派','浮生阁','问道宫'];
const sectCourts={
  仙:['太微仙宫','玉衡道院','长生天阙','瑶池仙府','紫霄雷庭','凌霄剑台','云阙仙宗','玄都玉京','九华仙阁','金阙天宫','蓬莱仙岛','太清道场'],
  魔:['烬狱魔宫','万魂殿','血海魔宗','幽冥鬼府','白骨山','焚心魔窟','修罗血殿','九幽魔城','天煞宫','玄阴魔宗','噬日魔殿','轮回魔狱'],
  邪:['玄煞宗','赤血谷','阴罗殿','噬心教','炼魂门','枯骨阁','黑莲教','合欢宫','万蛊堂','幽泉门','断魂岭','伏阴教']
};
const realmNamesets={
  仙:['玄凌霁瑶洛素霄白玉云顾苏池清','静拂流景飞怀含听扶凝映问归照','霄羽雪月霞尘华音星岚微真虚璇'],
  魔:['厉阎殷幽冥戚罗夜烛墨赤奚乌魇','无绝弑千断惊葬烬蚀噬焚沉裂凌','劫煞尘天魂渊月影霜骨冥血心狱'],
  人:['沈林许陆姬顾楚叶季李洛云唐方','青清若问晚怀知长昭子玄照灵','云舟遥安山川月尘雪真风宁岚']
};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const index=(x,y)=>Math.floor(y)*W+Math.floor(x);
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function randomStream(seed){
  let x=seed>>>0;
  return ()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
}
function noise(seed){
  let rand=randomStream(seed),v=Float32Array.from({length:65536},rand);
  return (x,y)=>{
    let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;
    a=a*a*(3-2*a);b=b*b*(3-2*b);
    let k=(i+256*j)&65535;
    return (v[k]*(1-a)+v[(k+1)&65535]*a)*(1-b)+(v[(k+256)&65535]*(1-a)+v[(k+257)&65535]*a)*b
  }
}
const realmSeedMask={仙:0x3b59a2f3,魔:0x75126eb9};
function originalMap(seed,plane){
  return ((seed^(realmSeedMask[plane]||0))>>>0)===12589
}
function islandLayout(seed,plane){
  // Keep the original scenario map for the recordings and their camera paths.
  if(originalMap(seed,plane))return plane==='仙'?[
    [157,95,49,39],[80,48,36,25],[230,40,39,24],[68,140,41,26],[245,143,41,29],
    [37,91,14,16],[127,25,17,14],[188,161,23,16],[281,86,18,17],[102,97,13,11]
  ]:plane==='魔'?[
    [145,95,62,54],[60,63,56,23],[45,95,27,45],[76,152,46,20],[157,29,27,19],
    [219,75,22,63],[272,40,33,26],[273,118,29,53],[213,157,34,24],[145,165,30,12]
  ]:[[91,78,60,51],[206,62,71,42],[177,127,70,40],[126,39,35,23],[59,133,29,21],[268,126,30,32],[27,47,17,19],[290,55,13,14]];
  // Use a separate stream so generating islands never consumes character or event rolls.
  const roll=randomStream(Math.imul(seed,0x9e3779b1)),range=(lo,hi)=>lo+roll()*(hi-lo);
  const islands=[],small=[];
  const spread=plane==='仙'?0.72:plane==='魔'?1.06:range(.88,1.18);
  // Stagger the continents independently. The opposite shores can join up
  // into one land mass, enclose an inland sea, or form separate archipelagos.
  for(let i=0;i<3;i++){
    const x=65+i*95+range(-15,15),north=roll()<.5;
    const y=north?range(47,84):range(108,145);
    const tilt=range(-.68,.68);
    islands.push([x,y,range(52,72)*spread,range(36,48)*spread,tilt]);
    small.push([65+i*95+range(-31,31),north?range(136,159):range(33,56),
      range(26,45)*spread,range(21,34)*spread,range(-1,1)])
  }
  islands.push(...small);
  const count=plane==='仙'?10:4+Math.floor(roll()*5);
  for(let i=0;i<count;i++)islands.push([range(18,W-18),range(18,H-18),range(12,35),range(9,21),range(-1.5,1.5)]);
  return islands
}
function terrain(seed,plane,islands){
  const f=noise(seed),land=new Uint8Array(N);
  const varied=!originalMap(seed,plane);
  // Precompute the rotation once per island, then evaluate the squared
  // distances in the hot loop. Warp the shoreline, not the rendered image.
  const shapes=islands.map(([x,y,w,h,angle=0])=>{
    const a=Math.cos(angle),b=Math.sin(angle);
    return {x,y,u:a/w,v:b/w,s:-b/h,t:a/h}
  });
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const px=varied?x+18*(f(x/41+8,y/36+17)-.5):x;
    const py=varied?y+18*(f(x/36+21,y/41+3)-.5):y;
    let d=4;
    for(const a of shapes){
      const dx=px-a.x,dy=py-a.y,u=dx*a.u+dy*a.v,v=dx*a.s+dy*a.t;
      d=Math.min(d,u*u+v*v)
    }
    const value=1-Math.sqrt(d);
    let n=value+(f(x/29,y/29)-.5)*.72+(f(x/11,y/11)-.5)*.32+(f(x/4,y/4)-.5)*.17+(f(x,y)-.5)*.062;
    if(varied)n=Math.min(n,Math.min(x,y,W-1-x,H-1-y)/16-.7+(f(x/15+27,y/15)-.5)*.65);
    if(plane==='魔'){
      // Basalt ridges are split by sinuous lava trenches. Leave a plateau
      // in the middle so that a new citadel always has a walkable approach.
      const seam=Math.abs((x+19*Math.sin(y/18)+13*f(x/10,y/8)+52)%63-31);
      if(Math.hypot(x-145,y-95)>29&&seam<6)n-=.9*(1-seam/6)
    }
    land[y*W+x]=n<-.25?0:n<-.11?1:n<0?2:n<.068?3:n<.27?4:n<.58?5:6;
  }
  return land
}
const ringSystem=typeof module==='undefined'?Exhibition:require('./duel.js');
// The playable sandbox runs one world. Node keeps the archived campaign tools available.
class World extends (typeof module==='undefined'?RiftWar:require('./riftwar.js')) {
  duel(a,b,openingA,openingB){
    if(!this.canExhibit(a)||!this.canExhibit(b)||a===b)return;
    return this.exhibit(a,b,openingA,openingB)
  }
  // Equal equipment, roots and training. Neither comparison body enters the roster.
  compareRealms(left,right,openingA,openingB){
    if(![18,19,20].includes(left)||![18,19,20].includes(right))return;
    const body=(rank,uid)=>{
      const p={rank,uid,team:0,root:'水',elements:[20,20,20,20,20],wins:0,
        arts:['火','木','土','金','水'].map(kind=>({kind,stage:0,casts:0}))};
      p.name=this.realm(p)+(left===right?(uid===1?' · 甲':' · 乙'):'');
      return p
    };
    return this.exhibit(body(left,1),body(right,2),openingA,openingB,true)
  }
  exhibit(a,b,openingA,openingB,study=false){
    const bout=new ringSystem(this,a,b,[openingA,openingB],study).play();
    if(study)bout.study=true;
    return {...bout,a,b,winner:bout.side===0?a:b}
  }
  // Only the last high-realm spar is retained. Store frame values and
  // portraits, never live actors or a second copy of their inventories.
  sparWinner(a,b,kind){
    if(!this.sovereign(a)||!this.sovereign(b))return;
    const bout=this.duel(a,b);
    if(!bout)return;
    const portrait=({uid,name,team,rank,root,blessed,school,origin})=>({uid,name,team,rank,root,blessed,school,origin});
    const {frames,side,ticks,turn}=bout;
    this.lastSpar={kind,year:this.year,a:portrait(a),b:portrait(b),frames,side,ticks,turn};
    this.count('三境切磋');
    return bout.winner
  }
  get columns(){return W}
  constructor(seed=12589,empty=false,plane){
    super();
    this.seed=seed>>>0;this.state=this.seed;
    // Saves without a map version keep the original climate and settlement sites.
    if(!originalMap(this.seed,plane))this.mapVersion=2;
    const islands=islandLayout(this.seed,plane);
    this.land=terrain(this.seed,plane,islands);
    this.time=0;this.serial=0;this.people=[];this.sects=[];this.springs=[];this.events=[];this.immortals=[];
    this.fx=[];this.paths=new Map();this.revision=0;
    this.initSaga();this.indexPeople();this.initLore();this.initJourney();this.initSociety();this.initDao();this.initWaylights();
    if(empty)return;
    if(plane==='人')this.plane='人';
    for(const [x,y] of islands.slice(0,3)){
      const home=this.near(x,y,15,true),s=this.found(home);
      this.spring(this.near(home.x+16,home.y+7,14,true),s.id);
      for(let i=0;i<15;i++){
        let p=this.spawn(this.near(home.x+this.r()*36-18,home.y+this.r()*22-11),s.id,false,null,!i?['沈云舟',plane==='人'?'厉千劫':'陆丹青','柳知微'][s.id-1]:null);
        p.rank=i===0?3:i<3?2:i<7?1:0;
        if(!i){
          p.gift=1.75;p.age=38;p.book=s.book;this.forge(p);
          p.mind={level:1,points:30};
          this.learnArt(p,p.root,'开山前修成');this.writeVolume(p,true)
        }
      }
    }
    const wild=!this.mapVersion?[[140,46],[242,94],[105,124],[62,130],[260,132]]:
      [...islands.slice(3,6),...islands.slice(0,2).map(([x,y])=>[x-27,y+9])];
    for(const [x,y] of wild){
      let a=this.near(x,y,28,true);this.spring(a);
      for(let j=0;j<3;j++)this.spawn(this.near(a.x+j*4,a.y+5))
    }
    this.events=[];this.seedVillages();
    this.saga.summits[3]=1;
    for(const v of this.villages)this.assignLabor(v);
    this.planYear(true);this.assignJobs();
    this.log('三宗开山，'+this.villages.length+' 座村落落成。')
  }
  foundingSites(){
    if(!this.mapVersion)return [[91,78],[206,62],[177,127],[126,39],[59,133],[267,127]];
    return islandLayout(this.seed,this.plane).slice(0,6)
  }
  r(){this.state=(Math.imul(this.state,1664525)+1013904223)>>>0;return this.state/4294967296}
  pick(s){return s[Math.floor(this.r()*s.length)]}
  get year(){return Math.floor(this.time/16)+1}
  elevation(a){return this.land[index(a.x,a.y)]}
  dry(x,y){return x>=1&&x<W-1&&y>=1&&y<H-1&&this.land[index(x,y)]>=3}
  near(x,y,r=30,green=false){
    x=clamp(Math.round(x),1,W-2);y=clamp(Math.round(y),1,H-2);
    for(let t=0;t<=r;t++)for(let j=-t;j<=t;j++)for(let i=-t;i<=t;i++){
      if(Math.abs(j)!==t&&Math.abs(i)!==t)continue;
      if(this.dry(x+i,y+j)&&(!green||this.land[index(x+i,y+j)]>=5))return {x:x+i+.5,y:y+j+.5}
    }
    return green?this.near(x,y,70):null
  }
  log(msg,obj){this.events.unshift({year:this.year,msg,x:obj?.x,y:obj?.y,id:obj?.uid});this.events.length=Math.min(90,this.events.length)}
  effect(a,type,color='#fff2a0'){this.fx.push({x:a.x,y:a.y,actor:a.uid,type,color,t:0})}
  sect(id){return this.sects[id-1]}
  applyCourt(s,side){
    const plane=this.plane;
    if(!plane)return;
    s.side=plane==='魔'?'魔':plane==='仙'?'正':side||s.side;
    const style=plane==='人'&&s.side==='魔'?'邪':plane;
    const list=sectCourts[style]||sectNames;
    const old=sectNames[s.id-1]||'云山宗·'+s.id;
    if(s.name===old)s.name=list[s.id-1]||list[(s.id-1)%list.length]+'·'+s.id;
    if(plane!=='人')s.color=(plane==='仙'?['#ffe495','#98eeff','#c1acff']:['#ff8867','#dc92ff','#ff6284'])[(s.id-1)%3]
  }
  found(a,side,royal=false){
    const id=this.sects.length+1;
    const s={id,x:a.x,y:a.y,name:sectNames[id-1]||'云山宗·'+id,color:colors[(id-1)%colors.length],glory:0};
    this.newSect(s);this.applyCourt(s,side);
    if(this.kingdoms&&id>5){
      const seat=this.nearestKingdom(a);
      if(seat){s.kingdom=seat.id;s.originFolk=seat.folk;s.color=seat.color}
    }
    this.sects.push(s);this.revision++;
    if(!royal&&(!this.kingdoms||id>5))this.history(s.name+'开山立派',s);
    return s
  }
  spring(a,owner=0){let v={x:a.x,y:a.y,owner,claim:0,progress:0,herbs:6};this.springs.push(v);this.pourQi(v,330);this.revision++;this.effect(v,'灵脉','#6cfaff');return v}
  spawn(a,team=0,beast=false,parent=null,name=null,style,folk){
    const path=this.sect(team)?.side||parent?.pathSide||((this.serial+1)%3===2?'魔':'正');
    const names=realmNamesets[style||(this.plane==='人'&&path==='魔'?'魔':this.plane)]||realmNamesets.人;
    let p={uid:++this.serial,x:a.x,y:a.y,team,beast,rank:beast?2:0,
      name:beast?this.pick(['赤焰虎','噬灵狼','玄爪兽']):this.pick(names[0])+this.pick(names[1])+this.pick(names[2]),
      gift:.6+this.r()**2*1.15,root:this.pick(roots),xp:0,age:14+Math.floor(this.r()*12),hp:100,action:'游历',goal:null,blessed:false,wins:0};
    if(name)p.name=name;
    if(folk&&this.kingdoms&&!parent&&!beast)p.folk=folk;
    if(this.plane==='人'&&!beast&&!style)p.pathSide=path;
    if(!beast)this.register(p,parent);
    if(this.kingdoms&&!beast&&!name)this.naturalBirth(p);
    if(parent?.race&&!team&&!beast)this.joinTribe(p,parent.race,{id:parent.banner});
    this.people.push(p);this.roster.set(p.uid,p);return p
  }
  bless(p){
    if(p.home){this.villageNews(this.village(p.home),p.name+'得天眷，离村修行');this.lostGoods(p);this.leaveHome(p)}
    p.blessed=true;p.gift=2.7;p.hp=100;p.xp=Math.max(p.xp,this.need(p)*.94);
    this.story(p,'得天道赐福，凝成天灵根');this.effect(p,'天眷');this.log(p.name+'得天道赐福，凝成天灵根',p)
  }
  reachable(p,a){
    if(p.rank>=3&&!p.beast)return true;
    if(!this.dry(p.x,p.y)||!this.dry(a.x,a.y))return false;
    if(!this.islands){
      const labels=this.islands=new Uint16Array(N),q=new Int32Array(N);
      let tag=0;
      for(let k=W;k<N-W;k++){
        if(labels[k]||this.land[k]<3||k%W===0||k%W===W-1)continue;
        let end=1;labels[k]=++tag;q[0]=k;
        for(let h=0;h<end;h++){
          const at=q[h];
          for(const n of [at+1,at-1,at+W,at-W]){
            if(!labels[n]&&this.land[n]>=3&&n%W>0&&n%W<W-1&&n>=W&&n<N-W){labels[n]=tag;q[end++]=n}
          }
        }
      }
    }
    return this.islands[index(p.x,p.y)]===this.islands[index(a.x,a.y)]
  }
  // A shared flood field per destination keeps grounded agents on connected terrain.
  field(target,stop=-1,cache=this.paths,limit=48){
    const k=index(target.x,target.y);
    let f=cache.get(k);
    if(!f){
      // A field is only borrowed for a synchronous path query. Reuse evicted scratch
      // space instead of allocating two full terrain buffers for every moving target.
      if(cache.size>=limit){
        // Moving targets should not continually evict the expensive shared
        // routes to towns and springs. Prefer a small frontier among the
        // oldest entries. The field count and its memory budget stay fixed.
        let victim,checked=0;
        for(const [id,candidate] of cache){
          if(!f||candidate.end<f.end){victim=id;f=candidate}
          if(++checked===12||f.end<64)break
        }
        cache.delete(victim);
        if(f.end<1024){
          for(let i=0;i<f.end;i++)f.d[f.q[i]]=0
        }else f.d.fill(0)
      }else f={d:new Uint16Array(N),q:new Uint16Array(N)};
      f.start=0;f.end=1;f.at=this.time;f.q[0]=k;f.d[k]=1;cache.set(k,f)
    }else if(f.at!==this.time){
      f.at=this.time;cache.delete(k);cache.set(k,f)
    }
    const {d,q}=f;
    if(f.start===f.end||d[stop])return d;
    // Only expand the breadth-first frontier to the traveller's cell. Every shorter
    // neighbour is already labelled then, preserving the original tie-breaking order.
    const land=this.land;
    let start=f.start,end=f.end;
    while(start<end){
      const at=q[start++],level=d[at]+1,x=at%W;
      let n=at+1;
      if(!d[n]&&land[n]>=3&&x<W-2&&n>=W&&n<N-W){d[n]=level;q[end++]=n}
      n=at-1;
      if(!d[n]&&land[n]>=3&&x>1&&n>=W&&n<N-W){d[n]=level;q[end++]=n}
      n=at+W;
      if(!d[n]&&land[n]>=3&&x>0&&x<W-1&&n<N-W){d[n]=level;q[end++]=n}
      n=at-W;
      if(!d[n]&&land[n]>=3&&x>0&&x<W-1&&n>=W){d[n]=level;q[end++]=n}
      if(stop>=0&&d[stop])break
    }
    f.start=start;f.end=end;
    return d
  }
  // The observer uses this same tie-breaker with its own scratch field.
  nextLandCell(k,f,paved){
    let best=k;
    for(const i of [k-1,k+1,k-W,k+W])if(f[i]&&(f[i]<f[best]||
        paved&&f[i]===f[best]&&paved[i]&&!paved[best]))best=i;
    return best
  }
  stepToward(p,a,pace,shared=false,ground=false,paved=null){
    if(!a)return;
    pace=this.combatPace(p,pace);
    if(!pace)return;
    let x=a.x,y=a.y,fly=!ground&&p.rank>=3&&!p.beast;
    if(!fly&&shared&&dist(p,a)>1.6){
      const k=index(p.x,p.y),f=this.field(a,k);
      if(!f[k]){p.goal=null;return}
      const best=this.nextLandCell(k,f,paved);
      x=best%W+.5;y=Math.floor(best/W)+.5
    }
    let dx=x-p.x,dy=y-p.y,len=Math.hypot(dx,dy);
    if(!len)return;
    let m=Math.min(1,pace/len),nx=p.x+dx*m,ny=p.y+dy*m;
    if(fly||this.dry(nx,ny)){p.x=nx;p.y=ny;p.left=dx<0}
    else p.goal=null
  }
  paint(x,y,raise){
    if(!raise&&this.realms&&this.realmReserved({x,y},10))return false;
    if(!raise&&([...this.sects,...this.springs,...this.sites,...(this.riftGates||[])].some(a=>!a.vanished&&dist(a,{x,y})<10)||
       this.villages.some(v=>dist(v,{x,y})<19)||this.tribes?.flags.some(f=>dist(f,{x,y})<10)))return false;
    for(let j=-8;j<=8;j++)for(let i=-8;i<=8;i++){
      let a=Math.floor(x+i),b=Math.floor(y+j),r=Math.hypot(i,j);
      if(a<1||b<1||a>=W-1||b>=H-1||r>8)continue;
      const k=b*W+a;
      this.land[k]=raise?Math.max(this.land[k],r>7?3:r>5?4:5):Math.min(this.land[k],r>6?2:1)
    }
    // Player terraforming takes precedence over natural regrowth.
    this.scars=this.scars.filter(h=>{
      if(dist(h,{x,y})>=h.r+10)return true;
      h.cells=h.cells.filter(([k])=>Math.hypot(k%W-Math.floor(x),Math.floor(k/W)-Math.floor(y))>8);
      if(!h.cells.length)return false;
      if(!h.cells.some(([k])=>k===index(h.x,h.y))){
        // Keep any surviving fragments, but place the marker on the remaining ground.
        const [k]=h.cells[Math.floor(h.cells.length/2)];
        h.x=k%W+.5;h.y=Math.floor(k/W)+.5
      }
      return true
    });
    for(const p of this.people)if(!this.dry(p.x,p.y)&&(p.rank<3||p.beast)){
      let safe=this.near(p.x,p.y,12);if(safe)Object.assign(p,safe);else p.hp=0
    }
    this.reap();this.paths.clear();this.islands=null;
    this.scatterSpirits();
    this.resetRoutes();
    this.relocateLamps();
    for(const v of this.villages){
      if(dist(v,{x,y})<30)this.findShore(v);
      for(const p of this.villagers(v))if(!this.reachable(p,v)){
        this.lostGoods(p);const safe=this.near(v.x,v.y,6);Object.assign(p,safe);p.duty=null
      }
    }
    this.revision++;return true
  }
  // Young sects without a training ground foster children of the founding
  // household in their ancestral village, until the age of instruction.
  bornAt(at,team,parents){
    const p=super.bornAt(at,team,parents),s=this.sect(team);
    if(s&&s.stage<2&&p.parent===s.chief){
      const v=this.village(this.person(p.parent)?.hometown);
      if(v&&v.patron===team&&v.level===0){
        p.cradle={x:p.x,y:p.y};p.birthVillage=v.id;p.x=v.x;p.y=v.y;
        this.story(p,'降生于'+v.name+'，五岁回山启蒙')
      }
    }
    return p
  }
  // Legacy three-plane summaries use the senior emperor as their representative.
  imperialSeat(){
    let first;
    for(const p of this.people)if(p.rank===20&&!p.ascended&&p.hp>0&&!p.beast&&
      (!first||p.breakYears?.[20]<first.breakYears?.[20]||
      p.breakYears?.[20]===first.breakYears?.[20]&&p.uid<first.uid))first=p;
    return first
  }
  kill(p,q){
    const teacher=q.master&&this.person(q.master);
    super.kill(p,q);
    if(q.killer!==p.uid||!teacher||teacher.rank!==20||
       teacher.enemy!==p.uid||!this.stormGate(teacher,this.sect(p.team))||p.beast)return;
    teacher.grievance={pupil:q.name,killer:p.uid,soul:p.soul,gate:p.team,
      cause:teacher.debtEvent?.id,until:this.time+96}
  }
  answerLoss(p){
    const a=p.grievance,s=this.sect(a.gate),killer=this.person(a.killer);
    if(this.time>=a.until||p.rank!==20||!this.stormGate(p,s)||!killer||
       killer.soul!==a.soul||killer.team!==a.gate||p.enemy!==killer.uid){
      delete p.grievance;return
    }
    if(p.job?.ferry&&!p.job.aboard){
      const boat=this.boats.find(b=>b.guest===p.uid&&!b.boarded);
      if(boat)boat.guest=0;
      this.endJob(p)
    }
    if(!this.freeChampion(p)||!this.canPursue(p,killer))return;
    this.travelFor(p,'raid',s,p.name+'为亲传'+a.pupil+'之死，向'+s.name+'讨还血债',
      {gate:s.id,reckoning:a},null,a.cause);
    delete p.grievance;
    // A threatened sect can buy missing provisions from its treasury to
    // finish an existing ward. Construction uses the ordinary annual check.
    const cost=18-s.food;
    if(s.stage===2&&s.timber>=15&&cost>0&&s.coins>=cost&&!(s.rebuildAfter>this.year)){
      s.coins-=cost;s.food+=cost
    }
    const guards=this.people.filter(q=>q.team===s.id&&q.hp>0&&q.rank&&q.age>=12&&!q.home&&!q.beast&&
      !q.ascended&&!q.job?.captive&&!q.job?.aboard&&!q.job?.talk&&!q.job?.ransom&&!q.job?.trial&&
      !q.job?.ward&&!q.job?.duelField&&!(q.safePass>this.time)&&dist(q,s)<84);
    s.muster={attacker:p.uid,soul:p.soul,tale:p.job.quest.tale,guards:guards.map(q=>q.uid)};
    this.recordTale('护山',s.name+'敲响警钟，召回'+guards.length+'名修士',s,guards.slice(0,3),2,{cause:p.job.quest.tale})
  }
  // Guards run back to separate stations in front of the gate, then sortie.
  // Temporary defence does not overwrite anyone's equipment, job or target.
  rallyOnGate(q,s,i,p){
    const d=dist(p,s),angle=Math.atan2(p.y-s.y,p.x-s.x);
    const launch=d<28,front=launch?Math.min(10,d*.5):1.5+Math.floor(i/8)*2.6;
    const side=((i%8)-3.5)*2.5;
    const x=s.x+front*Math.cos(angle)-side*Math.sin(angle);
    const y=s.y+front*Math.sin(angle)+side*Math.cos(angle);
    const dest=q.rank>=3?{x,y}:this.near(x,y,8)||s;
    if(dist(q,dest)>.5)this.go(q,dest,q.rank>=3?1.48:.98,true);
    q.action=launch?'出门迎战':'回援山门'
  }
  work(p){
    if(p.job?.rift)return this.riftWork(p);
    if(p.job?.lordHunt)return this.pursueLord(p);
    const s=this.sect(p.team),m=s?.muster;
    if(m){
      const lead=this.person(m.attacker),i=m.guards.indexOf(p.uid);
      if(i>=0&&lead?.job?.quest?.tale===m.tale&&!p.job?.captive&&!p.job?.aboard&&!p.job?.trial&&!p.job?.ward){
        this.rallyOnGate(p,s,i,lead);return true
      }
    }
    return super.work(p)
  }
  go(p,target,pace,...args){
    // An emperor flying to a gate can outrun an ordinary cultivator.
    if(p.job?.quest?.reckoning&&target===this.sect(p.job.quest.gate))pace*=1.65;
    return super.go(p,target,pace,...args)
  }
  tryStorm(p,foe,d,gate){
    // An attacker marching against a ward saves their storm for the gate.
    const f=p.job?.quest;
    if(f?.reckoning&&this.stormGate(p,this.sect(f.gate))){
      const s=this.sect(f.gate),r=dist(s,p);
      if(r>=12){
        this.go(p,s,1.72,true);p.action='御剑叩关';return true
      }
      return super.tryStorm(p,null,r,s)
    }
    return super.tryStorm(p,foe,d,gate)
  }
  findFoe(p,buckets,wild,pursued,passages=false){
    let foe=null;
    const beast=p.beast,team=p.team,px=p.x,py=p.y,uid=p.uid;
    const task=p.job,race=p.race,skip=p.farBank?.foe;
    let range=beast?19:p.rank>=5?Math.min(19,13+Math.floor(p.rank/3)):p.rank>=1?(p.nature===2?14:11):5;
    // Read current ties and tribal allegiance at encounter time
    // because a decree, betrayal or truce earlier in this tick may have changed them.
    const invasion=passages||this.realms?.war.fronts.some(r=>r.to===this.plane);
    // Vanguard captains push through to the gate. Their escort engages
    // nearby defenders without chasing distant wanderers across the map.
    if(p.passage||p.visit)range=15;
    else if(invasion&&p.legion&&p.originPlane!==this.plane&&dist(p,this.citadel)>6)
      range=Math.min(range,p.captain?3.6:10);
    let versus=beast||p.rank>=1&&!!(invasion||p.job?.protectCountry||p.race||p.enemy||p.job?.foe||p.job?.duelField||pursued.has(uid));
    if(!versus&&team&&p.rank>=1){
      const source=this.sect(team),ties=source.ties,year=this.year;
      for(const id in ties)if(ties[id].type==='交战'&&ties[id].until>year){versus=true;break}
      if(!versus&&this.kingdoms&&source.kingdom&&source.id!==source.kingdom){
        const wars=this.sect(source.kingdom)?.ties;
        for(const id in wars)if(wars[id].type==='交战'&&wars[id].until>year){versus=true;break}
      }
    }
    if(!versus){
      for(const entry of wild){
        const q=entry.p;
        if(!q.beast||q.hp<=0||q.age<5||q.ascended||q.prowl&&p.home&&p.rank<1||q.uid===skip)continue;
        const d=Math.hypot(px-q.x,py-q.y);
        if(q.prowl?.hidden&&d>4&&!p.job?.hunt&&!p.job?.guard&&!p.pet)continue;
        if(d<range){foe=q;range=d}
      }
    }else{
      const key=(py>>3)*64+(px>>3)+260,radius=Math.ceil(range/8);
      for(let j=-radius;j<=radius;j++)for(let i=-radius;i<=radius;i++){
        const set=buckets[key+i+j*64];if(!set)continue;
        for(const q of set){
          const dx=px-q.x;
          if(Math.abs(dx)>=range)continue;
          const dy=py-q.y;
          if(Math.abs(dy)>=range)continue;
          const same=beast===q.beast;
          if(same&&(beast||q.rank<1||team===q.team&&!task?.protectCountry&&!q.job?.protectCountry&&!(invasion&&(p.legion||q.legion||p.visit||q.visit))&&!(race&&q.race&&race!==q.race)&&
             !task?.duelField&&(team||!task?.quest&&!q.job?.quest)))continue;
          if(q.uid===skip||q.hp<=0||q.ascended||q.age<5)continue;
          const other=q.job;
          if(other?.aboard||other?.captive)continue;
          const d=Math.hypot(dx,dy);
          if(d>=range||same&&!this.canFightHuman(p,q))continue;
          if(q.prowl?.hidden&&d>4&&!task?.hunt&&!task?.guard&&!p.pet)continue;
          foe=q;range=d
        }
      }
    }
    return foe
  }
  connectRealms(){
    if(!this.establishRealms)return '当前版本只开放人界';
    if(this.realms)return '三界已相通';
    const at=this.citadelSite(150,95);
    if(!at)return '请先在人界造出一片空地';
    const sky=new World(this.seed^realmSeedMask.仙,true,'仙');
    const abyss=new World(this.seed^realmSeedMask.魔,true,'魔');
    return this.establishRealms(sky,abyss,at)
  }
  tick(campaign){
    // Only the coordinator passes the shared link. Keep the local live
    // loops in tick so the native runtime can still yield between actors.
    if(this.realms&&campaign!==this.realms)return this.stepRealms();
    if((this.time+1)%16===0)for(const p of this.people)if(p.cradle&&p.age>=4){
      p.x=p.cradle.x;p.y=p.cradle.y;delete p.cradle
    }
    for(const p of this.people)if(p.grievance)this.answerLoss(p);
    this.time++;
    if(this.time%16===0)this.naturalRiftYear();
    if(this.riftGates?.length)this.stepRifts();
    if(this.records.流派入世)this.seekRival();
    this.sail();
    const annual=this.time%16===0;
    if(this.time%4===0)this.circulateQi();
    if(annual){
      if(this.kingdoms)this.talentYear(this.folkReport());
      this.newYear();this.societyYear();this.wildYear();this.planChampions();this.planYear();this.planLife();
      for(const v of this.villages)this.assignLabor(v)
    }
    if(this.kingdoms&&this.time%8===0)this.mobilize();
    if(this.time%8===0)this.assignJobs();
    const live=this.people,groups=new Map(),buckets=new Array(64*32),wild=[],pursued=new Set();
    for(const p of live){
      if(!groups.has(p.team))groups.set(p.team,[]);
      groups.get(p.team).push(p);
      const k=(p.y>>3)*64+(p.x>>3)+260;
      (buckets[k]??=[]).push(p);
      if(p.beast)wild.push({p,k});
      if(p.job?.foe)pursued.add(p.job.foe)
    }
    if(wild.length>1)wild.sort((a,b)=>a.k-b.k);
    const tribes=this.tribes&&this.musterTribes(buckets);
    const hosts=this.realms&&this.realmForces(buckets);
    const passages=!!this.realms&&live.some(p=>p.passage||p.visit);
    const factions=this.sects.map(s=>({...s,members:groups.get(s.id)||[],veins:this.springs.filter(v=>!v.dormant&&this.access(v,s.id))}));
    for(const s of factions){
      const c=s.members.length;
      if(s.ruin)continue;
      if(annual&&c&&c<22+s.veins.length*8&&live.length<this.growthLimit&&this.r()<[.85,.96,.52,.45][this.ageId]*this.law('growth')){
        let a=this.near(s.x+this.r()*16-8,s.y+this.r()*12-6,10);
        let adults=s.members.filter(p=>p.age>=20);
        if(a){
          if(adults.length&&this.r()<.76)this.bornAt(a,s.id,adults);
          else this.spawn(a,s.id)
        }
      }
      s.enemy=this.sects.filter(q=>!q.ruin&&this.relation(s.id,q.id)==='交战').sort((a,b)=>dist(s,a)-dist(s,b))[0];
      if(this.kingdoms&&s.kingdom&&s.id!==s.kingdom){
        const crown=this.standing(s.kingdom);
        const target=crown&&this.sects.find(q=>q.folk&&this.warTie(crown,q)&&!crown.ties[q.id].borderOnly);
        if(target)s.enemy=target
      }
      const tie=s.enemy&&this.frontTarget(s,s.enemy)?.ties[s.enemy.id];
      // Limited border wars mobilise only the party raised by WarParty.muster.
      if(tie?.borderOnly)s.enemy=null;
      else if(this.springs[tie?.spring])s.enemy=this.springs[tie.spring];
      if(this.kingdoms?.final&&s.kingdom===s.id&&!this.kingdoms.winner){
        const target=this.sects.find(t=>t.folk&&t.id===t.kingdom&&!t.ruin&&this.relation(s.id,t.id)==='交战');
        if(target)s.enemy=target
      }
      s.target=this.springs.filter(v=>!v.dormant&&(!v.owner||!s.ties[v.owner]?.borderOnly&&this.relation(s.id,v.owner)==='交战')).sort((a,b)=>(dist(a,s)+60*!!a.owner)-(dist(b,s)+60*!!b.owner))[0];
    }
    for(const p of live){
      if(p.hp<=0)continue;
      if(p.ember||p.vines||p.vortex){
        this.statusStep(p);
        if(p.hp<=0)continue
      }
      if(p.decree){this.resolveDecree(p);if(p.hp<=0)continue}
      let s=factions[p.team-1];
      if(annual){
        p.age++;
        if(p.age>this.lifespan(p)){p.hp=0;continue}
        if(p.race&&p.age===12){
          p.rank=Math.max(3,p.rank);this.trainTribe(p,this.tribeOf(p));this.story(p,'成年接旗，习得本族战法')
        }
        this.mindYear(p);
        if(p.legion)this.drillGuard(p);
        else if(p.rank>=5&&!p.visit)this.celestialYear(p);
        if(!p.beast&&!p.home&&!p.job?.captive)this.educate(p,(p.race?tribes.get(p.race)?.army:s?.members)||[]);
      }
      if(p.conjure&&this.channelStorm(p))continue;
      if(p.job?.aboard)continue;
      if(p.job?.quest&&!this.questDestination(p))this.endJob(p);
      if(p.job?.front&&p.job.cargo)this.fieldRations(p,p.job);
      if(p.job?.captive){this.prisonerStep(p);continue}
      if(p.meal)this.eatMeal(p);
      if(p.job?.gaoler&&this.guardWork(p,p.job))continue;
      if(p.demon&&this.demonStep(p))continue;
      if(p.riftOrigin&&p.goal&&this.time-p.emerged<8){
        this.go(p,p.goal,.94);continue
      }
      if(p.beast&&!p.riftOrigin&&!p.prowl)this.scentTrail(p);
      if(p.prowl){this.forayStep(p);continue}
      if(p.home){
        const v=this.village(p.home),beast=v?.alarm&&this.alarmBeast(v);
        if(beast&&this.refuge(p,v,beast))continue
      }
      if(p.beast&&!p.riftOrigin&&(p.uid%3!==0||p.molt||p.riceDebt)&&!(p.recover>this.time)&&this.spiritStep(p))continue;
      if(p.awakeUntil>this.time){p.action='化形初醒';continue}
      if(!p.beast&&p.age<5){p.action='幼年';continue}
      if(p.race&&p.age<12){p.action='族学';continue}
      if(p.farBank&&(p.farBank.until<=this.time||p.rank>=3&&!p.beast))delete p.farBank;
      if(p.dread&&this.retreatFrom(p))continue;
      const foe=this.findFoe(p,buckets,wild,pursued,passages),range=foe?dist(p,foe):0;
      if(p.job?.rift&&p.job.role!=='guard'&&(!foe||range>4)&&!this.stoned(p)&&this.riftWork(p))continue;
      if(p.job?.duelField&&(!foe||this.opposedRivals(p,foe))){
        if(this.travellingRival(p))continue;
        if(foe&&this.tryStorm(p,foe,range))continue;
        this.rivalStep(p);continue
      }
      if(foe){
        if(this.stoned(p)){p.action='石化';continue}
        if(this.tryStorm(p,foe,range)||this.shrinkBack(p,foe,range))continue;
        const refuge=p.home?this.village(p.home):s;
        if(p.nature===3&&p.hp<36&&refuge&&dist(p,refuge)>3&&this.reachable(p,refuge)){
          p.action='退避疗伤';this.go(p,refuge,.88,true);continue
        }
        p.action=p.beast?'袭击':foe.beast?'降妖':p.enemy===foe.uid?'寻仇':'斗法';
        if(this.realms)this.faceOpponent(p,foe);
        const allies=p.legion?hosts.get(this.realmSide(p)||p.originPlane):p.race?tribes.get(p.race)?.army:
          this.kingdoms&&!p.beast&&!foe.beast?this.fieldAllies(p,foe,buckets,s?.members):s?.members;
        if(!p.beast&&!p.home&&(p.school!=null||p.rank>=2)&&this.schoolFieldStep(p,foe,range,allies))continue;
        if(this.cast(p,foe,range,allies))continue;
        if(range>2.7)this.pursue(p,foe);
        else if((this.time+p.uid)%5===0){
          this.effect(foe,'击','#ffac73');
          this.hit(p,foe,this.damage(p,foe))
        }
        continue
      }
      const recovery=(!p.beast&&p.root==='木'?.85:.46)+this.healing(p);
      p.hp=Math.min(100,p.hp+(p.home&&p.woundUntil>this.time?recovery*.14:recovery));
      if(p.riftOrigin){this.raidFromRift(p);continue}
      if(p.legion||p.visit){this.marchRealm(p);continue}
      if(p.home){this.villageStep(p);continue}
      if(p.rootAim&&!p.job)this.beginPractice(p);
      if(p.job&&this.work(p))continue;
      if(!p.race&&p.rank>=4&&!p.beast&&!this.destined(p)&&p.xp<this.need(p)&&
        this.qiAt(p)<60&&!(p.retreatAfter>this.time))this.seekRetreat(p);
      // An envoy may have signed peace after this tick's targets were chosen.
      if(this.kingdoms&&s?.enemy){
        const target=s.enemy.id?s.enemy:this.sect(s.enemy.owner);
        const court=target&&this.frontTarget(s,target);
        if(!this.warTie(court,target)||!this.canServe(p,court,target)){
          s={...s,enemy:null,target:null};
          if(p.goal?.siege||p.raid){p.goal=null;p.raid=false}
        }
      }
      const expedition=this.kingdoms?.final&&!this.kingdoms.winner&&s?.enemy?.folk&&p.rank>=3&&
        p.hp>=50&&!p.mole&&p.uid!==s.chief&&p.uid!==s.offices?.warden?.uid&&!this.destined(p);
      if(expedition){
        p.raid=true;
        if(p.goal?.capital!==s.enemy.id)p.goal={x:s.enemy.x,y:s.enemy.y,shared:true,siege:true,capital:s.enemy.id}
      }else if(!p.race&&(this.time+p.uid)%40===0&&!(p.goal?.retreat&&p.retreatAfter>this.time)||!p.goal||p.goal?.capital){
        const defend=s?.enemy&&s.fort<60&&p.rank>=1;
        const march=!defend&&s?.enemy&&(this.kingdoms&&s.folk?
          p.rank>=1&&p.hp>=55&&p.uid%3!==0&&s.members.length>=4:
          p.rank>=2&&p.uid%5===0&&s.members.length>=7)&&
          !p.mole&&p.uid!==s.chief&&p.uid!==s.offices?.warden?.uid;
        p.raid=!!(march||!defend&&s&&p.rank>=2&&s.target&&(!s.enemy||!s.target.owner)&&
          (p.uid%3!==1||p.nature===5)&&s.members.length>=5);
        let a=defend?s:march?s.enemy:p.raid?s.target:null;
        if(p.enemy&&(p.rank>=3||p.nature===4&&p.rank>=2)){
          const enemy=this.person(p.enemy);
          if(enemy&&enemy.team!==p.team&&['中立','交战'].includes(this.relation(p.team,enemy.team))&&this.reachable(p,enemy)&&this.willFight(p,enemy))a=enemy
        }
        if(!a&&!p.beast&&this.springs.length){
          const list=s?s.veins:this.springs.filter(v=>!v.dormant);
          if(list.length&&this.r()<.58){
            const preferred=s?this.pick(list):list.reduce((a,b)=>dist(a,p)<dist(b,p)?a:b);
            a=this.breathingPlace(p,preferred,list)
          }
        }
        if(a)p.goal={x:a.x,y:a.y,shared:true,siege:!!march};
        else{
          let b=s||p;
          p.goal=this.near(b.x+this.r()*50-25,b.y+this.r()*34-17,10)||{x:b.x,y:b.y,shared:!!s}
        }
      }
      const px=p.x,py=p.y;
      const v=this.springs.find(a=>!a.dormant&&Math.abs(px-a.x)<9&&Math.abs(py-a.y)<9&&dist(p,a)<9);
      let travel=dist(p,p.goal)>(p.race?1.8:(p.uid%5)+1.4);
      p.action=p.beast?'游荡':p.goal.siege?'攻山':travel?(p.raid?'争夺灵脉':p.rank>=3?'御空':'游历'):v?'汲取灵气':'打坐';
      if(this.kingdoms&&s?.enemy?.folk&&p.goal.siege)p.action=travel?'出征':'攻城';
      if(p.race)p.action=p.goal.siege?(travel?'出征':'夺旗'):travel?'巡守':'驻旗修炼';
      if(p.goal.retreat&&travel)p.action='避荒寻灵';
      if(travel)this.go(p,p.goal,expedition?2.5:p.beast?.58:p.rank>=3?1.24:.52,p.goal.shared);
      if(p.beast)continue;
      if(!p.race&&!s&&v&&v.owner&&this.sect(v.owner)){p.team=v.owner;p.goal=null}
      else if(!p.race&&!s&&p.rank>=2&&v&&!v.owner&&this.sects.length<18&&this.sects.every(t=>dist(t,v)>30)){
        let place=this.near(v.x-11,v.y-4,10,true);
        if(!place||this.villages.some(h=>dist(h,place)<=24)||!this.reachable(v,place))
          place=this.frontierSite(p,v)||place;
        if(place&&this.sects.every(t=>dist(t,place)>24)&&this.villages.every(v=>dist(v,place)>24)){
          const school=this.found(place);this.inheritCountry(school,p);
          p.team=school.id;v.owner=p.team;p.goal=null;
          this.recordTale('开山','散修'+p.name+'在第'+(this.springs.indexOf(v)+1)+'脉旁开山，创立'+this.sect(p.team).name,place,[p],2,{cause:p.veinTale})
        }
      }
      if(!travel&&!p.goal?.siege)this.meditate(p,v);
      if(p.rank===20)continue;
      let affinity=v&&p.root==='水'?1.25:travel&&p.root==='火'?1.2:1;
      if(p.rank===4&&p.xp>=this.need(p)&&this.summitFull(p)){this.waitForSummit(p);continue}
      this.cultivate(p,p.gift*affinity*(travel?(p.nature===1?.68:.57):1)*(1+(s?.veins.length||0)*.09)*this.training(p),!!v);
      if(p.xp>=this.need(p)){
        if(p.rank>=4){this.seekRealm(p);continue}
        if(p.rank>=2&&!this.attempt(p)){
          p.xp=0;p.hp-=32;
          this.log(p.name+'破境受阻，修为受损',p)
        }else{
          p.xp=0;p.rank++;(p.breakYears??={})[p.rank]=this.year;
          this.story(p,'突破至'+this.realm(p));this.acclaim(p);
          if(p.rank>=3){this.learnFolio(p);this.writeVolume(p)}
          if(p.rank>=2||p.blessed)this.effect(p,this.realm(p));
          if(p.rank>=3||p.blessed)this.log(p.name+'突破至'+this.realm(p),p);
        }
      }
    }
    // Index spring occupants in roster order. A captured spring may change
    // allegiance immediately, so defer the actual claim checks until settlement.
    const near=this.springs.map(()=>[]);
    for(const p of live){
      const x=p.x,y=p.y;
      for(let i=0;i<this.springs.length;i++){
        const a=this.springs[i];
        if(Math.abs(x-a.x)<9&&Math.abs(y-a.y)<9&&dist(p,a)<9)near[i].push(p)
      }
    }
    for(let i=0;i<this.springs.length;i++){
      const v=this.springs[i],power=new Map();
      if(v.dormant){v.progress=0;continue}
      for(const p of near[i])if(p.team&&p.hp>0&&!p.ascended&&p.age>=5&&!p.job?.ransom&&!p.job?.talk&&
        (this.kingdoms||!v.owner||p.team===v.owner||this.relation(p.team,v.owner)==='交战')){
        if(this.kingdoms){
          const side=this.springSide(p,v,i);
          if(side)power.set(side,(power.get(side)||0)+p.rank+1);
          continue
        }
        const tie=this.sect(v.owner)?.ties[p.team];
        if(tie?.borderOnly&&tie.spring!==i)continue;
        power.set(p.team,(power.get(p.team)||0)+p.rank+1)
      }
      let best=0,max=0;
      for(const [team,n] of power)if(n>max){best=team;max=n}
      if(!best||best===v.owner){v.progress=0;continue}
      if(v.claim!==best){v.claim=best;v.progress=0}
      if(++v.progress>=20){
        const former=v.owner;
        v.owner=best;v.progress=0;
        this.springTaken(v,former,near[i].find(p=>p.hp>0&&(p.team===best||this.kingdoms&&this.countryOf(p)===best)));
        this.log(this.sect(best).name+'占据了一处灵脉',v);this.effect(v,'占领',this.sect(best).color)
      }
    }
    this.reap();
    if(this.riftGates?.length)this.resolveSeals();
    this.settleWars();this.resolveSites();
    if(tribes)this.settleTribes(tribes,annual);
    if(this.rival)this.settleRival();
    if(annual&&this.favorite)this.recordRise();
    if(this.time%4===0)this.settleColonies();
    if(this.time%4===0)this.siege();
    if(this.kingdoms)this.cleanupOrders();
    if(this.clashes?.length)this.resolveClashes();
    if(this.mandate)this.settleMandate();
    this.stepSpirits(annual);this.sagaStep(annual);
    // Keep the big impact on screen even when a hundred hits spawn in one tick.
    if(this.fx.length>100){
      const high=f=>f.type==='神通'||f.type==='命技'||f.type==='天雷';
      const keep=this.fx.filter(high).slice(-32);
      this.fx=this.fx.filter(f=>!high(f)).slice(keep.length-100).concat(keep)
    }
    for(const s of this.sects)if(s.muster){
      const m=s.muster,p=this.person(m.attacker);
      if(!p||p.soul!==m.soul||p.job?.quest?.tale!==m.tale||!this.stormGate(p,s)||p.unleashed===this.time)
        delete s.muster;
    }
  }
  localSnapshot(){return {...this,land:Array.from(this.land),fx:[],paths:undefined,islands:undefined}}
  save(){
    const data=this.localSnapshot();
    if(this.realms)data.three=this.realmSnapshot();
    return JSON.stringify(data)
  }
  static load(raw){
    let data=JSON.parse(raw);
    if(data.lz1!==undefined){
      if(!World.unpackSlot)throw Error('缺少本地存档解码器');
      data=JSON.parse(World.unpackSlot(data))
    }
    if(!World.prototype.restoreRealms&&(data.three||data.plane||data.citadel))throw Error('请在原版本读取三界存档');
    const three=data.three;
    if(!three){
      if(data.citadel||data.plane)throw Error('三界存档不完整');
      return World.revive(data)
    }
    delete data.three;
    const w=World.revive(data);
    if(!three.war||three.others?.length!==2)throw Error('三界存档不完整');
    w.restoreRealms(three.others.map(m=>World.revive(m)),three.war);
    return w
  }
  static revive(data){
    if(data.land.length!==N||!data.people||!data.sects)throw Error('存档不完整');
    const w=Object.assign(Object.create(World.prototype),data,{land:Uint8Array.from(data.land),paths:new Map(),fx:[]});
    const legacy=!data.villages;
    w.initSaga();w.indexPeople();w.initLore();w.initJourney();w.initSociety();w.initDao();w.initWaylights();
    w.migrateRiftCamps();
    w.restorePeoples();w.restoreKingdoms();
    if(w.kingdoms&&!w.kingdoms.ancestry)w.recordPeoples(undefined,true);
    w.restoreKingdomContest();
    for(const p of w.people)if(p.rank===20&&!p.beast)w.crownLine(p);
    if(legacy&&w.sects.length&&w.people.some(p=>!p.beast)){
      w.seedVillages(true);
      for(const v of w.villages)w.assignLabor(v)
    }
    return w
  }
}
if(typeof module!=='undefined'){
  World.unpackSlot=require('./realmstore.js').decode;
  module.exports={World,W,H,dist}
}
