"use strict";
// Scores use persistent song IDs, independent of the playlist order.
function ScoreBoard({state,modal,save,home,toast}){
  const $=id=>document.getElementById(id);
  const limit=8;
  const remote=IceHost.ranks;
  const caps=Library.map(s=>s.cap||s.notes.reduce((n,note,i)=>
    n+100+5*Math.min(i,20)+(note.hold?100:0),0));
  const points=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",");
  const active=()=>state().player||0;
  const scores=(id=active())=>id?state().guests[id-1]:state().best;
  const slots=()=>1+(state().guests||[]).length;
  const player=id=>"玩家 "+(id+1);
  const online=()=>active()===0&&remote&&remote.enabled();
  let tab,page,size,canSwitch,request=0,world=null,notice="";

  function restore(){
    const d=state();
    function clean(raw){
      const map={};
      caps.forEach((cap,i)=>{
        const id=Library[i].recordId,n=raw&&raw[id];
        if(Number.isInteger(n)&&n>0&&n<=cap)map[id]=n;
      });
      return map;
    }
    d.best=clean(d.best);
    d.guests=Array.isArray(d.guests)?d.guests.slice(0,limit-1).map(clean):[];
    if(!Number.isInteger(d.player)||d.player<0||d.player>=slots())d.player=0;
  }
  function totals(id=active()){
    const map=scores(id);
    let sum=0,count=0;
    Library.forEach(s=>{if(map[s.recordId]>0){sum+=map[s.recordId];count++}});
    return {sum,count};
  }
  function header(index){
    const total=points(totals().sum),best=scores()[Library[index].recordId]||0;
    $("grandTotal").textContent=total;
    $("record").setAttribute("aria-label","打开排行榜，总分 "+total+"，本曲最高 "+best);
    $("bestLabel").textContent=slots()>1?player(active())+" · 本曲":"本曲最高";
    $("best").textContent=best;
  }
  function record(index,score){
    const id=Library[index].recordId,map=scores(),gain=score-(map[id]||0);
    if(gain<=0)return 0;
    map[id]=score;
    header(index);
    save();
    if(online())remote.submit(totals().sum).catch(()=>{});
    return gain;
  }
  function resultLink(gain){
    return '<button class="rankLink" data-action="rank"><svg><use href="#cup"/></svg>总分 '+
      '<b>'+points(totals().sum)+'</b>'+(gain?'<em>+'+points(gain)+'</em>':'')+
      '<span>排行榜 ›</span></button>';
  }
  function button(id,text,extra=""){
    return '<button data-board="'+id+'" '+extra+'>'+text+'</button>';
  }
  function open(fromHome){
    canSwitch=fromHome;
    const stats=totals();
    modal("rank","总分排行榜",
      '<div class="myTotal"><div><small>'+(slots()>1?player(active())+" 总分":"我的总分")+'</small>'+
      '<b id="scoreSum">'+points(stats.sum)+'</b></div>'+
      '<div><small>已得分曲目</small><b>'+stats.count+' <small>/ '+Library.length+'</small></b></div></div>'+
      '<div class="rankRule">每首歌只计最高分，重玩只加提高的分数</div>'+
      '<div id="rankTabs" class="shelves"></div>'+
      '<div id="rankBody" aria-live="polite"></div>');
    const curtain=$("curtain"),style=getComputedStyle(curtain);
    const room=curtain.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom);
    size=Math.max(3,Math.min(8,Math.floor((room*.90-265)/43)));
    choose(online()?"world":"local");
  }
  function close(){request++;world=null;notice=""}
  function clear(){close();if(remote)remote.reset()}
  function choose(next){
    close();
    tab=next;page=0;
    const id=request;
    const tabs=online()?[["world","公开榜"]]:[];
    tabs.push(["local","本机榜"],["detail","分数明细"]);
    $("rankTabs").innerHTML=tabs.map(t=>button(t[0],t[1],'aria-pressed="'+(tab===t[0])+'"')).join("");
    render();
    if(tab!=="world")return;
    remote.read(totals().sum).then(result=>{
      if(id!==request)return;
      world=result;render();
    },err=>{
      if(id!==request)return;
      if(!online()){
        choose("local");
        toast("公开榜暂未开放，已切换到本机榜");
        return;
      }
      notice=err.errCode===2002?"榜单正在更新，请稍后再试":
        err.errCode===2009?"访问较多，请稍后再试":"暂时无法读取公开榜";
      render();
    });
  }
  function localRows(){
    return Array.from({length:slots()},(_,id)=>{
      const t=totals(id);
      return {id,name:player(id),score:t.sum,count:t.count,me:id===active()};
    }).sort((a,b)=>b.score-a.score||a.id-b.id);
  }
  function personal(){
    const mine=world.mine;
    if(mine.status==="EXACT")return "我的排名 · 第 "+mine.rank+" 名　"+points(mine.score)+" 分";
    if(mine.status==="UNKNOWN")return "暂未取得个人名次";
    return "我还未上榜";
  }
  function render(){
    const body=$("rankBody"),local=tab==="local",detail=tab==="detail";
    let rows,head="",foot="";
    if(local){
      rows=localRows();
      if(canSwitch){
        foot='<div class="joinLocal"><span>'+(slots()>1?"点其他玩家切换":"同一设备可轮流挑战")+'</span>'+
          (slots()<limit?button("add","＋ 新玩家"):"")+'</div>';
      }else foot='<div class="myRank">返回选曲后可切换玩家</div>';
    }else if(detail){
      const map=scores();
      rows=Library.map((s,i)=>({name:s.name,score:map[s.recordId]||0,id:i}))
        .sort((a,b)=>b.score-a.score||a.id-b.id);
    }else{
      if(!world){
        body.innerHTML='<div class="rankNote">'+(notice?notice+button("refresh","重试"):"正在加载公开榜…")+'</div>';
        return;
      }
      rows=world.list.map(r=>({name:r.nickname||"冰上玩家",score:r.score,rank:r.rank,
        me:world.mine.status==="EXACT"&&r.rank===world.mine.rank}));
      head='<div class="myRank">'+personal()+'</div>';
      if(world.pending)foot+='<div class="rankRule">本机新分数尚未同步</div>';
    }
    const pages=Math.ceil(rows.length/size);
    page=Math.min(Math.max(0,pages-1),Math.max(0,page));
    const offset=page*size,visible=rows.slice(offset,offset+size);
    const lines=visible.map((r,i)=>{
      const rank=r.rank||offset+i+1;
      const change=local&&canSwitch&&!r.me;
      const tag=change?"button":"div";
      return '<'+tag+' class="rankRow'+(r.me?' mine':'')+'"'+(change?' data-board="player'+r.id+'"':'')+'>'+
        '<b class="position p'+rank+'">'+rank+'</b><span class="rowName"></span>'+
        (r.me?'<small>我</small>':'')+(local?'<small>'+r.count+' 首</small>':'')+
        '<b class="rowScore">'+(detail&&!r.score?"—":points(r.score))+'</b>'+
        (change?'<span class="switchMark">›</span>':'')+'</'+tag+'>';
    }).join("");
    const pager=pages>1?'<div class="pages">'+button("prev","上一页",page?"":"disabled")+
      '<span>'+(page+1)+' / '+pages+'</span>'+button("next","下一页",page+1<pages?"":"disabled")+'</div>':"";
    body.innerHTML=head+'<div class="rankRows">'+(lines||'<div class="rankNote">暂时还没有人上榜</div>')+'</div>'+pager+foot;
    // Platform nicknames are display-only, never HTML or stored profile data.
    body.querySelectorAll(".rowName").forEach((node,i)=>{node.textContent=visible[i].name});
  }
  function action(key){
    if(key==="world"||key==="local"||key==="detail"||key==="refresh"){
      choose(key==="refresh"?"world":key);
    }else if(key==="prev"||key==="next"){
      page+=key==="prev"?-1:1;render();
    }else if(canSwitch&&tab==="local"){
      const d=state();
      if(key==="add"&&slots()<limit){
        if(!d.guests)d.guests=[];
        d.guests.push({});
        d.player=d.guests.length;
      }else if(/^player\d+$/.test(key)&&Number(key.slice(6))<slots()){
        d.player=Number(key.slice(6));
      }else return;
      close();save();home();toast("当前为"+player(active()));
    }
  }
  return {restore,record,header,open,action,close,clear,resultLink};
}
