
const EXTRA_ACCESS=Object.freeze([
 {key:'extraAxe',name:'额外铁斧和钻石镐',requirement:'点赞',description:'每次重来或换关获得1把额外铁斧和1把钻石镐，可分别挖开木块与黑曜石。'},
 {key:'extraWater',name:'额外1桶水',requirement:'投币',description:'每次重来或换关获得1桶额外清水。'},
 {key:'creativeMode',name:'解锁创造模式',requirement:'关注',description:'开放本地关卡制作、保存、试玩和关卡代码分享。'},
 {key:'extraDirt',name:'额外5个泥土',requirement:'收藏',description:'每次重来或换关获得5个额外泥土方块。'}
]);
const openExtras=()=>Object.fromEntries(EXTRA_ACCESS.map(d=>[d.key,true])),closedExtras=()=>Object.fromEntries(EXTRA_ACCESS.map(d=>[d.key,false]));
function loadExtraPreferences(storage){try{const d=JSON.parse(storage.getItem('croco-extra-preferences-v2')||'null');return Object.fromEntries(EXTRA_ACCESS.map(({key})=>[key,typeof d?.[key]==='boolean'?d[key]:true]));}catch{return openExtras();}}
function saveExtraPreferences(storage,value){try{storage.setItem('croco-extra-preferences-v2',JSON.stringify(Object.fromEntries(EXTRA_ACCESS.map(({key})=>[key,typeof value[key]==='boolean'?value[key]:true]))));return true;}catch{return false;}}
function allowedExtras(preferences,access){return Object.fromEntries(EXTRA_ACCESS.map(({key})=>[key,!!preferences[key]&&!!access[key]]));}
function toyNickname(value){const name=String(value??'').replace(/[\r\n\t]+/g,' ').replace(/\s{2,}/g,' ').trim();return Array.from(name).slice(0,48).join('');}
function toyFailure(error){const message=String(error?.message||error||'');if(/login|登录|unauthorized|not_login/i.test(message))return'请先登录哔哩哔哩，再重试。';if(/cancel|reject|denied|拒绝|取消/i.test(message))return'已取消本次操作，游戏记录保持不变。';if(/unsupported|不支持/i.test(message))return'当前环境不支持此功能，请在哔哩哔哩 Toy 内打开。';if(/timeout/i.test(message))return'请求超时，请稍后重试。';return'暂时无法连接 Toy，请稍后重试。';}
class ToyPlatform{
 constructor({sdk=null,config=TOY_GAME_CONFIG,location=globalThis.location,document=globalThis.document,timeout=6000}={}){this.sdk=sdk;this.config=config;this.location=location;this.document=document;this.timeout=timeout;this.toyContext=!!sdk||/^\/toy\/[^/]+\//.test(location?.pathname||'');this.preview=!this.toyContext&&config.localUnlockAll;this.access=this.preview?openExtras():closedExtras();this.status=this.preview?'preview':'pending';this.message=this.preview?'本地体验：四项开关默认开放。Toy 内按实际互动状态解锁。':'正在连接 Toy…';this.supported={};this.sequence=0;this.pending=null;this.nicknameValue='';this.avatarValue='';this.nicknamePending=null;this.profileAttempted=false;this.startupPending=null;}
 timed(promise){let timer;return Promise.race([Promise.resolve(promise),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('timeout')),this.timeout);})]).finally(()=>clearTimeout(timer));}
 async init(){if(this.status==='ready'||this.preview)return this;if(this.pending)return this.pending;this.pending=this.connect().finally(()=>{this.pending=null;});return this.pending;}
 async connect(){
  if(this.preview)return this;
  try{if(!this.sdk){if(!this.toyContext)throw Error('unsupported');await this.timed(new Promise((resolve,reject)=>{const script=this.document.createElement('script');script.src=this.config.sdkURL;script.async=true;script.onload=resolve;script.onerror=()=>reject(Error('SDK load'));this.document.head.append(script);}));this.sdk=globalThis.toy;if(!this.sdk)throw Error('SDK unavailable');}
   const abilities=['getUserProfile','getVideoUserActions','getAuthorRelation','getRankList','getMyRank','submitScore','navigate','requestCamera','stopMedia','saveImageToAlbum'];await Promise.all(abilities.map(async name=>{try{this.supported[name]=await this.timed(this.sdk.isSupport(name))===true;}catch{this.supported[name]=false;}}));this.status='ready';this.message='Toy 已连接';
  }catch(error){this.status='unavailable';this.message=toyFailure(error);}
  return this;
 }
 async prepare(){
  if(!this.startupPending)this.startupPending=(async()=>{
   await this.init();
   if(this.preview)return this;
   await this.nickname();
   await this.refreshAccess();
   return this;
  })();
  return this.startupPending;
 }
 async refreshAccess(){
  if(this.preview)return{access:this.access,message:this.message};
  const token=++this.sequence;this.access=closedExtras();await this.init();if(token!==this.sequence)return{access:this.access,message:this.message};
  if(this.status!=='ready')return{access:this.access,message:this.message};
  const [video,relation]=await Promise.allSettled([
   this.supported.getVideoUserActions&&this.config.videoBvid?this.timed(this.sdk.getVideoUserActions({videos:[{bvid:this.config.videoBvid}]})):Promise.reject(Error('unsupported')),
   this.supported.getAuthorRelation?this.timed(this.sdk.getAuthorRelation()):Promise.reject(Error('unsupported'))
  ]);
  if(token!==this.sequence)return{access:this.access,message:this.message};
  const item=video.status==='fulfilled'?video.value?.items?.find(i=>i.bvid===this.config.videoBvid||i.ref?.bvid===this.config.videoBvid):null;
  if(item?.status==='ok'){this.access.extraAxe=item.liked===true;this.access.extraWater=Number.isFinite(item.coinCount)&&item.coinCount>0;this.access.extraDirt=item.favorited===true;}
  if(relation.status==='fulfilled'&&relation.value?.status==='ok')this.access.creativeMode=relation.value.data?.isFollowing===true;
  const verifiedVideo=item?.status==='ok',verifiedRelation=relation.status==='fulfilled'&&relation.value?.status==='ok';
  this.message=verifiedVideo&&verifiedRelation?'已按当前账号的真实互动状态更新。':!this.config.videoBvid?'视频尚未配置，视频互动暂不能验证。':'部分互动暂未验证，请登录后重试；未验证的开关保持锁定。';
  return{access:{...this.access},message:this.message};
 }
 async nickname(){return(await this.shareProfile()).nickname;}
 async shareProfile(){
  if(this.nicknameValue)return{nickname:this.nicknameValue,avatar:this.avatarValue};
  if(this.nicknamePending)return this.nicknamePending;
  this.nicknamePending=(async()=>{
   await this.init();
   if(this.status!=='ready')return{nickname:'',avatar:''};
   if(this.supported.getUserProfile&&typeof this.sdk.getUserProfile==='function'){
    if(this.profileAttempted)return{nickname:this.nicknameValue,avatar:this.avatarValue};
    this.profileAttempted=true;
    try{
     const profile=await this.sdk.getUserProfile();
     this.nicknameValue=toyNickname(profile?.nickname);
     this.avatarValue=typeof profile?.avatar==='string'?profile.avatar:'';
     return{nickname:this.nicknameValue,avatar:this.avatarValue};
    }catch{return{nickname:'',avatar:''};}
   }
   if(!this.supported.getMyRank)return{nickname:'',avatar:''};
   let mine;try{mine=await this.timed(this.sdk.getMyRank({board:this.config.board,period:'all'}));}catch{return{nickname:'',avatar:''};}
   let name=toyNickname(mine?.nickname||mine?.user?.nickname||mine?.profile?.nickname||mine?.data?.nickname);
   let avatar=mine?.avatar||mine?.user?.avatar||mine?.profile?.avatar||mine?.data?.avatar||'';
   if((!name||!avatar)&&this.supported.getRankList&&mine?.ranked!==false&&Number.isInteger(mine?.rank)&&mine.rank>0){
    try{
     const list=await this.timed(this.sdk.getRankList({board:this.config.board,period:'all',limit:50}));
     const row=Array.isArray(list)?list.find(item=>item?.rank===mine.rank):null;
     name=name||toyNickname(row?.nickname);avatar=avatar||row?.avatar||'';
    }catch{}
   }
   this.nicknameValue=name;this.avatarValue=typeof avatar==='string'?avatar:'';
   return{nickname:name,avatar:this.avatarValue};
  })().finally(()=>{this.nicknamePending=null;});
  return this.nicknamePending;
 }

 async leaderboard(){await this.init();if(!this.supported.getRankList)throw Error('unsupported');const list=await this.timed(this.sdk.getRankList({board:this.config.board,period:'all',limit:50}));if(!Array.isArray(list))throw Error('invalid rank response');let mine=null;try{if(this.supported.getMyRank)mine=await this.timed(this.sdk.getMyRank({board:this.config.board,period:'all'}));}catch{}const rows=list.filter(r=>Number.isInteger(r.rank)&&r.rank>0&&Number.isInteger(r.score)&&r.score>=-16777216&&r.score<=16777215).slice(0,50).map(r=>({rank:r.rank,score:r.score,nickname:toyNickname(r.nickname||'方块玩家'),avatar:typeof r.avatar==='string'?r.avatar:''}));if(mine&&typeof mine.ranked==='boolean'){const row=rows.find(r=>r.rank===mine.rank);if(!toyNickname(mine.nickname)&&row)mine={...mine,nickname:row.nickname};}return{list:rows,mine:mine&&typeof mine.ranked==='boolean'?mine:null};}
 saveImageToAlbum(dataURL){
  if(!this.toyContext||!this.supported.saveImageToAlbum||typeof this.sdk?.saveImageToAlbum!=='function'){
   throw Error('当前 Toy 版本不支持保存到相册，请更新哔哩哔哩客户端后重试');
  }
  if(typeof dataURL!=='string'||!dataURL.startsWith('data:image/png;base64,'))throw Error('保存的图片数据无效');
  if(dataURL.length>5*1024*1024)throw Error('图片超过 Toy 相册接口的 5MB 限制，请使用关卡图片截图保存');
  // Called directly in the save click stack with the already prepared PNG.
  return this.sdk.saveImageToAlbum({base64Data:dataURL});
 }

 // Invoked directly by the submit button. Profile consent is owned by Toy.
 async submit(score){if(!Number.isInteger(score)||score<0||score>16777215)throw Error('invalid score');if(!this.supported.submitScore)throw Error('unsupported');const result=await this.sdk.submitScore({board:this.config.board,score});if(!Number.isInteger(result?.score))throw Error('invalid score response');return result.score;}
 navigateVideo(){if(!this.config.videoBvid)return Promise.reject(Error('video not configured'));if(this.supported.navigate)return this.sdk.navigate({type:'video',id:this.config.videoBvid});return null;}
 navigateHub(){if(this.supported.navigate)return this.sdk.navigate({type:'toy',id:'GameHub',extra:{spm_id_from:'333.40250.home.section_toy.click'}});return null;}
}
