






class CreativeView{
 constructor({shell,storage,platform=null,camera=null,assets,showWorld,playMap}){
  Object.assign(this,{shell,storage,platform,camera,assets,showWorld,playMap});
  this.shareName=this.readShareName();
  this.levels=new CreativeLevels(storage);
  this.root=document.getElementById('creative-ui');
  this.dialog=document.getElementById('creative-dialog');
  this.model=null;
  this.id=null;
  this.trial=false;
  this.tool='dirt';
  this.lastCell=null;
  this.previousCell=null;
  this.root.innerHTML=`
   <div class="creative-footer">
    <p id="creative-save-warning" role="status" hidden></p>
    <div class="creative-actions">
     <button class="mc-button" data-creative="undo">撤销</button>
     <button class="mc-button" data-creative="properties">关卡设置</button>
     <button class="mc-button" data-creative="import" title="Ctrl+Shift+V">导入关卡</button>
     <button class="mc-button" data-creative="export" title="Ctrl+Shift+C">分享图片</button>
    </div>
    <div class="creative-inventory">
     <div id="creative-hotbar" role="toolbar" aria-label="创造模式物品栏"></div>
     <button class="mc-button creative-catalog-button" data-creative="inventory" aria-label="打开全部物品"><span aria-hidden="true">▦</span>物品库</button>
    </div>
   </div>`;
  this.materials=[
   ['erase','橡皮擦','erase','tools'],['dirt','泥土','dirt','blocks'],['grass','草方块','grass_side_carried','blocks'],
   ['wood','木块','icon_wood','blocks'],['stone','石块','icon_stone','blocks'],['cobble','圆石','cobblestone','blocks'],
   ['obsidian','黑曜石','icon_obsidian','blocks'],['bedrock','基岩','bedrock','blocks'],
   ['water','清水','icon_water','liquids'],['lava','岩浆','icon_lava','liquids'],['poison','毒水','icon_water','liquids'],
   ['ice','冰','frost_ice','liquids'],['poison_ice','毒冰','frost_ice','liquids'],
   ['tnt','TNT','icon_tnt','devices'],['anvil','铁砧','anvil','devices'],['redstone_block','红石块','rs_redstone_block','devices'],
   ['redstone','红石粉','rs_redstone','devices'],['lever','拉杆','icon_lever','devices'],['button','石按钮','stone','devices'],
   ['piston','活塞','rs_piston_top','devices'],['sticky_piston','黏性活塞','rs_piston_top_sticky','devices'],['super_piston','超级活塞','rs_piston_top','devices'],['redstone_lamp','红石灯','rs_redstone_lamp_on','devices'],
   ['snow_golem','雪傀儡','golem','actors'],['zombie','僵尸','zombie','actors'],['baby_zombie','小僵尸','baby-zombie','actors'],
   ['fire_resistance_potion','抗火药剂','fire-potion','actors'],['jump_potion','跳跃药剂','jump-potion','actors'],['bath','浴池','bath','actors'],
   ['duck1','鸭子1','duck','actors'],['duck2','鸭子2','duck','actors'],['duck3','鸭子3','duck','actors']
  ];
  for(const surface of [this.root,this.dialog]){
   for(const [key,asset] of [['pumpkin','frost_carved_pumpkin'],['snow','frost_snow'],['sponge','sponge'],['steve','steve'],['zombie','zombie'],['potion','potion'],['potion-overlay','potion_overlay']]){
    surface.style.setProperty('--creative-'+key,'url("'+assets[asset]+'")');
   }
  }
  const hotbar=this.root.querySelector('#creative-hotbar');
  for(const material of this.materials)hotbar.append(this.itemButton(material));
  new ResizeObserver(()=>{
   if(!this.editing)return;
   hotbar.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'center',behavior:'auto'});
  }).observe(hotbar);
  hotbar.addEventListener('wheel',event=>{
   if(event.ctrlKey||event.deltaX||!event.deltaY)return;
   event.preventDefault();
   hotbar.scrollLeft+=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?hotbar.clientWidth:1);
  },{passive:false});
  this.selectMaterial(this.tool,false);
  for(const surface of [this.root,this.shell.root,this.dialog]){
   surface.addEventListener('click',event=>{
    const button=event.target.closest('[data-creative]');
    if(button&&!button.disabled)this.action(button);
   });
  }
  this.dialog.addEventListener('close',()=>{this.stopImageScan();clearTimeout(this.settingsSaveTimer);this.shareVersion=(this.shareVersion||0)+1;if(!this.dialog.open)this.dialog.replaceChildren();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.stopImageScan();});
  window.addEventListener('pagehide',()=>this.stopImageScan());
  this.dialog.addEventListener('change',event=>{if(this.dialog.open&&this.dialog.querySelector('#creative-name')&&event.target.matches('input,select'))this.action({dataset:{creative:'apply-properties'}});});
  const saveName=event=>{
   if(!event.target.matches('#creative-name'))return;clearTimeout(this.settingsSaveTimer);if(event.isComposing)return;
   const field=event.target;this.settingsSaveTimer=setTimeout(()=>{if(this.dialog.open&&field.isConnected&&this.dialog.querySelector('#creative-name')===field)this.action({dataset:{creative:'apply-properties'}});},300);
  };
  this.dialog.addEventListener('compositionstart',()=>clearTimeout(this.settingsSaveTimer));
  this.dialog.addEventListener('compositionend',saveName);
  window.addEventListener('pagehide',()=>{
   if(!this.editing)return;
   if(this.dialog.open&&this.dialog.querySelector('#creative-name')){try{this.applyProperties();}catch{}}
   this.endStroke();this.persist();
  });
  this.dialog.addEventListener('input',event=>{
   saveName(event);
   this.dialog.querySelector('.creative-dialog-notice').textContent='';
  if(event.target.matches('#creative-share-name')){this.shareName=normalizeLevelImageShareName(event.target.value);try{this.storage?.setItem('croco-level-share-name-v1',this.shareName);}catch{}if(this.imageSet)this.showImagePart();}
   if(event.target.matches('input[data-item]')){
    this.dialog.querySelector('button[data-item="'+event.target.dataset.item+'"]').setAttribute('aria-pressed',String(event.target.value==='-1'));
   }
  });
 }
 get editing(){return this.shell.phase==='creating';}
 itemButton([id,label,icon,category]){
  const button=document.createElement('button');
  button.className='creative-item';
  button.dataset.creative='material';
  button.dataset.tool=id;
  button.dataset.category=category;
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(id===this.tool));
  button.title=label;
  const picture=document.createElement('span');
  picture.className='creative-item-icon';
  if(['erase','golem','duck','bath','zombie','baby-zombie','fire-potion','jump-potion'].includes(icon)){
   picture.classList.add('creative-icon-'+icon);
   if(icon==='erase')picture.textContent='⌫';
  }else{
   const image=document.createElement('img');
   image.src=this.assets[icon];
   image.alt='';
   image.draggable=false;
   picture.append(image);
  }
  picture.setAttribute('aria-hidden','true');
  const name=document.createElement('span');
  name.className='creative-item-name';
  name.textContent=label;
  button.append(picture,name);
  return button;
 }
 selectMaterial(id,scroll=true){
  const material=this.materials.find(item=>item[0]===id);
  if(!material)return;
  this.tool=id;
  this.lastCell=this.previousCell=null;
  this.root.dataset.materialLabel=material[1];
  for(const surface of [this.root,this.dialog]){
   for(const button of surface.querySelectorAll('[data-creative=material]')){
    button.setAttribute('aria-pressed',String(button.dataset.tool===id));
   }
  }
  if(scroll)this.root.querySelector('[data-tool="'+id+'"]').scrollIntoView({block:'nearest',inline:'center',behavior:'auto'});
  const hint=id.endsWith('_potion')?'点空位放置，再点移除；僵尸接触后永久生效':['zombie','baby_zombie'].includes(id)?'点空位放置，再点移除；随机走动并捡鸭子':id==='bath'?'点按浴池左下角的新位置':id==='lever'||id==='button'?'点按实体方块安装开关':id.startsWith('duck')?'点按地图，移动这只鸭子到新位置':'点按绘制，长按拖动可连续绘制';
  this.notice(material[1]+' · '+hint);
 }
 inventory(category='all'){
  this.panel('创造物品栏','<div class="creative-categories" role="group" aria-label="物品分类"></div><div class="creative-item-grid" role="group" aria-label="全部创造物品"></div><p class="creative-inventory-tip">点击物品即可选中，选好后在地图上绘制。底部物品栏可左右滑动。</p>','<button class="mc-button" data-creative="close-dialog">返回编辑</button>');
  const categories=this.dialog.querySelector('.creative-categories');
  for(const [id,label] of [['all','全部'],['blocks','方块'],['liquids','液体与冰'],['devices','机关'],['actors','角色与浴池'],['tools','工具']]){
   const button=document.createElement('button');
   button.className='mc-button';
   button.dataset.creative='category';
   button.dataset.category=id;
   button.textContent=label;
   categories.append(button);
  }
  const grid=this.dialog.querySelector('.creative-item-grid');
  for(const material of this.materials)grid.append(this.itemButton(material));
  this.filterInventory(category);
 }
 filterInventory(category){
  for(const button of this.dialog.querySelectorAll('[data-creative=category]')){
   button.setAttribute('aria-pressed',String(button.dataset.category===category));
  }
  for(const button of this.dialog.querySelectorAll('[data-creative=material]')){
   button.hidden=category!=='all'&&button.dataset.category!==category;
  }
 }
 notice(message,error=false){
  this.status=message;
  const status=this.dialog.querySelector('#creative-status');if(status)status.textContent=message;
  if(error)this.saveWarning=message;
  const warning=this.root.querySelector('#creative-save-warning');if(warning){warning.hidden=!this.saveWarning;warning.textContent=this.saveWarning||'';}
 }
 syncPhase(){
  this.root.hidden=!this.editing;
  const canReturn=this.trial&&this.model!==null;
  document.body.dataset.creativeTrial=String(canReturn);
  document.getElementById('creative-return').hidden=!canReturn;
  document.getElementById('win-edit').hidden=!canReturn;
 }
 library(){
  if(this.editing){this.endStroke();this.persist();}
  this.shell.setPhase('creations');
  this.shell.root.setAttribute('aria-label','创造模式本地关卡');
  this.shell.root.innerHTML=`
   <div class="world-panel creative-library">
    <div class="screen-heading"><button class="mc-button" data-action="home">← 主菜单</button><h2>创造模式</h2></div>
    <p>制作和修改会自动保存到本地关卡，关卡图片可截图分享给其他人。</p>
    <div class="creative-library-actions">
     <button class="mc-button shell-primary" data-creative="new">＋ 新建关卡</button>
     <button class="mc-button" data-creative="import">导入关卡</button>
    </div>
    <p class="creative-library-notice" role="status"></p>
    <div class="creative-cards"></div>
   </div>`;
  const notice=this.shell.root.querySelector('.creative-library-notice');
  if(this.saveWarning)notice.textContent=this.saveWarning;
  else if(this.levels.loadError)notice.textContent='读取本地存档失败，已有存档内容仍保留。'+this.levels.loadError;
  const cards=this.shell.root.querySelector('.creative-cards');
  for(const entry of this.levels.entries()){
   const card=document.createElement('article');
   card.className='creative-card';
   card.innerHTML='<h3></h3><p></p><div class="creative-card-actions"></div>';
   card.querySelector('h3').textContent=entry.map.name;
   card.querySelector('p').textContent=entry.map.width+' × '+entry.map.height+' 格 · '+new Date(entry.updatedAt).toLocaleString();
   for(const [action,label] of [['edit-saved','编辑'],['play-saved','游玩'],['code-saved','分享图片'],['delete-saved','删除']]){
    const button=document.createElement('button');
    button.className='mc-button';
    button.dataset.creative=action;
    button.dataset.id=entry.id;
    button.textContent=label;
    card.querySelector('.creative-card-actions').append(button);
   }
   cards.append(card);
  }
  if(!cards.children.length){
   const empty=document.createElement('p');
   empty.textContent='还没有保存的本地关卡。新建一张地图开始制作吧。';
   cards.append(empty);
  }
  this.shell.focusFirst();
 }
 open(map,id=null){
  const model=new MapEditorModel(map);
  this.model=model;
  this.id=id;
  this.trial=false;
  this.resume();
 }
 resume(){
  if(!this.model)return;
  this.model.end();
  this.lastCell=this.previousCell=null;
  this.trial=false;
  this.shell.level=-1;
  this.shell.liveSession=true;
  this.shell.resumePhase='creating';
  this.shell.setPhase('creating');
  this.showWorld(this.model.world,true);
  this.updateUndo();
  this.persist();
 }
 persist(){
  const map=this.model.snapshot();
  try{
   const current=this.id&&this.levels.get(this.id),draft=this.levels.draft();
   if(!current||JSON.stringify(current.map)!==JSON.stringify(map)||draft?.id!==this.id||JSON.stringify(draft.map)!==JSON.stringify(map)){
    const entry=this.levels.save(map,this.id);this.id=entry.id;
   }
   this.saveWarning='';this.notice('已自动保存到本地关卡');return true;
  }catch(error){
   let backup=false;try{this.levels.saveDraft(map,this.id);backup=true;}catch{}
   this.notice((backup?'仅保存了草稿，关卡列表未更新。':'自动保存失败，修改暂存在本页。')+'请分享图片备份。'+error.message,true);return false;
  }
 }
 updateUndo(){
  this.root.querySelector('[data-creative=undo]').disabled=!this.model?.undoStack.length;
 }
 beginStroke(){
  this.lastCell=this.previousCell=null;
  this.model.begin();
 }
 paint(cell){
  if(!cell)return;
  const key=cell.x+','+cell.y;
  if(key===this.lastCell)return;
  this.lastCell=key;
  try{
   let changed;
   if(this.tool in EDITOR_TILES||['redstone','button'].includes(this.tool)){
    const point={x:cell.x,y:cell.y};
    const points=this.previousCell?[this.previousCell,point]:[point];
    changed=this.model.brush(this.tool,points,{size:1});
   }else changed=this.model.paint(this.tool,cell.x,cell.y);
   this.previousCell={x:cell.x,y:cell.y};
   if(changed)this.showWorld(this.model.world,false);
    else if(this.tool.endsWith('_potion'))this.notice('药剂需要空位，最多64瓶');else if(['zombie','baby_zombie'].includes(this.tool))this.notice('僵尸需要两格、小僵尸需要一格空位，合计最多16只。点已有僵尸可移除');
  }catch(error){
   this.notice(error.message);
  }
 }
 endStroke(){
  if(!this.model)return;
  const changed=!!this.model.pending;
  this.model.end();
  this.lastCell=this.previousCell=null;
  this.updateUndo();
  if(changed)this.persist();
 }
 play(){
  this.endStroke();
  this.trial=true;
  this.playMap(this.model.snapshot());
 }
 panel(title,markup,actions){
  this.stopImageScan();
  this.dialog.setAttribute('aria-labelledby','creative-dialog-title');
  this.dialog.innerHTML='<div class="creative-dialog-heading"><button class="mc-button" data-creative="close-dialog" aria-label="返回上一页">← 返回</button><h2 id="creative-dialog-title"></h2></div><div class="creative-dialog-body">'+markup+'</div><div class="creative-dialog-footer"><p class="creative-dialog-notice" role="status" aria-live="polite"></p><div class="creative-dialog-actions">'+actions+'</div></div>';
  this.dialog.querySelector('h2').textContent=title;
  this.dialog.showModal();
 }
 readShareName(){try{return normalizeLevelImageShareName(this.storage?.getItem('croco-level-share-name-v1')||'');}catch{return '';}}
 async code(map=null){
  this.imageImportMap=null;this.imageSet=null;this.imageDataURL=null;this.imageIndex=0;this.imageReceiver=this.imageReceiver||new LevelImageReceiver;
  const ticket=this.shareVersion=(this.shareVersion||0)+1;
  const actions=map?'<button class="mc-button shell-primary" data-creative="image-save" disabled>保存图片</button>':'<button class="mc-button" data-creative="import-edit" disabled>导入编辑</button><button class="mc-button shell-primary" data-creative="import-play" disabled>开始游玩</button>';
  this.panel(map?'分享关卡图片':'导入关卡',`<section class="share-images"><p class="image-share-info" role="status">${map?'正在生成分享图片…':'选择收到的关卡图片或截图'}</p>${map?'<label class="image-share-name">B站昵称<input id="creative-share-name" maxlength="48" autocomplete="nickname" placeholder="输入你的B站昵称"></label><div class="image-share-preview"></div>':'<input id="creative-image-input" type="file" accept="image/png,image/jpeg,image/webp,image/bmp" hidden><div class="image-import-methods"><button class="mc-button shell-primary" data-creative="image-pick">选择图片 / 截图</button><button class="mc-button" data-creative="image-scan">扫码导入</button></div><div class="image-camera" hidden><video autoplay muted playsinline aria-label="扫码取景画面"></video><p>对准关卡二维码；多码图片可逐个靠近扫描。</p><button class="mc-button" data-creative="image-scan-stop">停止扫码</button></div><p class="image-receive-progress" role="status" aria-live="polite"></p><button class="mc-button" data-creative="image-clear">清空识别结果</button>'}<p class="creative-field-help image-share-help">${map?'图片会显示B站昵称，昵称保存在本机。可保存或截图，请保留全部黑白码与白边。':'选择图片或直接扫码，识别完成后可导入编辑或游玩。'}</p></section>`,actions);
  const info=this.dialog.querySelector('.image-share-info');
  if(map){
   const field=this.dialog.querySelector('#creative-share-name');field.value=this.shareName;
   const initialName=this.shareName;
   this.platform?.shareProfile?.().then(async profile=>{
    const avatar=await loadLevelImageAvatar(profile.avatar);
    if(ticket!==this.shareVersion||!info.isConnected)return;
    this.shareAvatar=avatar;
    if(profile.nickname&&field.value===initialName){
     this.shareName=normalizeLevelImageShareName(profile.nickname);field.value=this.shareName;
     try{this.storage?.setItem('croco-level-share-name-v1',this.shareName);}catch{}
    }
    if(this.imageSet)await this.showImagePart();
   }).catch(()=>{});
   try{
    const prepared=await prepareLevelImages(map);
    if(!info.isConnected||ticket!==this.shareVersion)return;
    this.imageSet=prepared;await this.showImagePart();
   }catch(error){if(info.isConnected&&ticket===this.shareVersion)info.textContent=error.message;}
  }
  else{this.dialog.querySelector('#creative-image-input').addEventListener('change',e=>{const input=e.target,files=Array.from(input.files);if(files.length)this.inspectImages(files).finally(()=>{if(input.isConnected)input.value='';});});this.showImageProgress();if(this.imageReceiver.data){const map=await levelImageMap(this.imageReceiver.data);if(!info.isConnected||ticket!==this.shareVersion)return;this.imageImportMap=map;info.textContent=map.name+' · '+map.width+' × '+map.height+' 格 · 图片检查通过';for(const b of this.dialog.querySelectorAll('[data-creative^="import-"]'))b.disabled=false;}}
 }
 async showImagePart(){
  const prepared=this.imageSet,box=this.dialog.querySelector('.image-share-preview');if(!prepared||!box)return;
  this.imageDataURL=null;
  const info=this.dialog.querySelector('.image-share-info');info.textContent='正在准备图片…';info.hidden=false;
  const button=this.dialog.querySelector('[data-creative=image-save]');button.disabled=true;
  try{
   const canvas=renderLevelImage(prepared,this.imageIndex,undefined,this.shareName,this.shareAvatar);
   const dataURL=canvas.toDataURL('image/png'),image=document.createElement('img');
   image.src=dataURL;image.width=canvas.width;image.height=canvas.height;image.alt='关卡分享二维码';
   box.replaceChildren(image);this.imageDataURL=dataURL;
  }catch(error){info.textContent=error.message;return;}
  info.textContent='';info.hidden=true;
  this.dialog.querySelector('.image-share-help').textContent=this.platform?.toyContext?'点击保存图片，将原图保存到手机相册。':'点击保存图片下载原图，分享时请发送原图。';
  button.disabled=!!this.imageSaving;
 }

 showImageProgress(){
  const progress=this.imageReceiver.progress(),box=this.dialog.querySelector('.image-receive-progress');if(box)box.textContent=progress.total?(progress.missing.length?'图片部分区域不清晰，请选择更清晰的完整图片':'完整图片已识别'):'';return progress;
 }
 async inspectImages(files){
  const ticket=this.shareVersion=(this.shareVersion||0)+1,info=this.dialog.querySelector('.image-share-info');if(!info)return;
  this.imageImportMap=null;this.dialog.querySelector('.creative-dialog-notice').textContent='';for(const b of this.dialog.querySelectorAll('[data-creative^="import-"]'))b.disabled=true;info.textContent='正在识别图片…';
  try{
   if(files.length!==1)throw Error('请选择一张完整关卡图片');const packets=[];
   for(const file of files){packets.push(...await readLevelImage(file));if(!info.isConnected||ticket!==this.shareVersion)return;}
   this.imageReceiver=new LevelImageReceiver;const result=this.imageReceiver.add(packets);this.showImageProgress();
   if(!result.data){info.textContent='图片识别不完整，请保存原图或重新截图';return;}
   const map=await levelImageMap(result.data);if(!info.isConnected||ticket!==this.shareVersion)return;
   this.imageImportMap=map;info.textContent=map.name+' · '+map.width+' × '+map.height+' 格 · 图片检查通过';
   for(const b of this.dialog.querySelectorAll('[data-creative^="import-"]'))b.disabled=false;
  }catch(error){if(info.isConnected&&ticket===this.shareVersion){info.textContent='图片未能导入';this.dialog.querySelector('.creative-dialog-notice').textContent=error.message;this.showImageProgress();}}
 }
 stopImageScan(){
  this.imageScanner?.stop();this.imageScanner=null;
  const box=this.dialog.querySelector('.image-camera');if(box)box.hidden=true;
  const button=this.dialog.querySelector('[data-creative=image-scan]');if(button)button.disabled=!!this.camera?.pending;
 }
 async startImageScan(){
  this.stopImageScan();
  const info=this.dialog.querySelector('.image-share-info'),box=this.dialog.querySelector('.image-camera');
  if(!box||!this.camera)return;
  if(this.camera.pending){info.textContent='Toy 摄像头授权正在处理中，请完成授权后再扫码。';return;}
  const ticket=this.shareVersion=(this.shareVersion||0)+1;
  this.dialog.querySelector('.creative-dialog-notice').textContent='';
  if(this.imageImportMap){this.imageReceiver.clear();this.imageImportMap=null;this.showImageProgress();}
  for(const b of this.dialog.querySelectorAll('[data-creative^="import-"]'))b.disabled=true;
  info.textContent='正在开启摄像头…';box.hidden=false;
  this.dialog.querySelector('[data-creative=image-scan]').disabled=true;
  const scanner=this.imageScanner=new LevelCameraScanner({camera:this.camera,video:box.querySelector('video'),onError:error=>{
   if(ticket!==this.shareVersion||!info.isConnected)return;
   this.stopImageScan();info.textContent=/关卡|图片/.test(error.message)?error.message:levelCameraFailure(error);
  },onPackets:async packets=>{
   if(this.imageScanner!==scanner||ticket!==this.shareVersion)return;
   const result=this.imageReceiver.add(packets),progress=this.dialog.querySelector('.image-receive-progress');
   progress.textContent='已识别 '+result.received+' / '+result.total+' 个二维码';
   if(!result.data){info.textContent='请继续扫描其余二维码，可移动手机靠近识别。';return;}
   // Finish assembly and validate the entire map before enabling any import action.
   info.textContent='正在检查关卡…';
   const map=await levelImageMap(result.data);
   if(this.imageScanner!==scanner||ticket!==this.shareVersion||!info.isConnected)return;
   this.stopImageScan();
   this.imageImportMap=map;info.textContent=map.name+' · '+map.width+' × '+map.height+' 格 · 扫码完成';
   for(const b of this.dialog.querySelectorAll('[data-creative^="import-"]'))b.disabled=false;
  }});
  await scanner.start();
  if(this.imageScanner===scanner)info.textContent='对准关卡二维码，保持画面清晰。';
  else if(!this.imageScanner){const button=this.dialog.querySelector('[data-creative=image-scan]');if(button)button.disabled=false;}
 }
 async saveImage(){
  if(this.imageSaving)return;
  if(!this.imageDataURL)throw Error('请等待图片生成完成');
  const ticket=this.shareVersion,notice=this.dialog.querySelector('.creative-dialog-notice'),button=this.dialog.querySelector('[data-creative=image-save]');
  this.imageSaving=true;button.disabled=true;notice.textContent='正在保存图片…';
  try{
   // Invoke Toy before the first await so native permission retains the save gesture.
   if(this.platform?.toyContext)await this.platform.saveImageToAlbum(this.imageDataURL);
   else downloadLevelImage(this.imageDataURL);
   if(ticket===this.shareVersion&&notice.isConnected)notice.textContent=this.platform?.toyContext?'已保存到手机相册。':'已请求浏览器下载图片。';
  }catch(error){
   if(ticket===this.shareVersion&&notice.isConnected)notice.textContent=/cancel|abort|取消/i.test(error?.name+' '+error?.code+' '+error?.message)?'已取消保存。':'保存失败。'+(error?.message||'请检查相册权限后重试。');
  }finally{
   this.imageSaving=false;
   const current=this.dialog.querySelector('[data-creative=image-save]');if(current)current.disabled=!this.imageDataURL;
  }
 }
 properties(){
  this.endStroke();
  this.panel('关卡设置',`
   <label class="creative-name">关卡名称 <input id="creative-name" maxlength="80" aria-label="关卡名称" placeholder="我的关卡"></label>
   <p id="creative-status" role="status"></p>
   <div class="creative-settings-tabs" role="tablist" aria-label="关卡设置分类">
    <button id="creative-map-tab" class="mc-button" role="tab" aria-controls="creative-map-settings" aria-selected="true" data-creative="settings-tab" data-tab="map">地图设置</button>
    <button id="creative-loadout-tab" class="mc-button" role="tab" aria-controls="creative-loadout-settings" aria-selected="false" data-creative="settings-tab" data-tab="loadout">道具配给</button>
   </div>
   <section id="creative-map-settings" role="tabpanel" aria-labelledby="creative-map-tab">
    <div class="creative-size">
     <label>地图宽度 <input id="creative-width" type="number" inputmode="numeric" min="16" max="128" required></label>
     <label>地图高度 <input id="creative-height" type="number" inputmode="numeric" min="12" max="128" required></label>
    </div>
    <label class="creative-direction">机关朝向 <select id="creative-direction"><option value="right">向右 →</option><option value="left">向左 ←</option><option value="up">向上 ↑</option><option value="down">向下 ↓</option></select></label>
    <p class="creative-field-help">宽度16～128格，高度12～128格。缩小地图会裁掉范围外的内容，可用撤销恢复。</p>
   </section>
   <section id="creative-loadout-settings" role="tabpanel" aria-labelledby="creative-loadout-tab" hidden>
    <p class="creative-field-help">数量为0时不配给。点击“无限”可切换为无限使用。</p>
    <div class="creative-loadout"></div>
   </section>`,'<button class="mc-button" data-creative="library">← 退出创造</button><button class="mc-button shell-primary" data-creative="play">▶ 试玩</button>');
  this.dialog.querySelector('#creative-name').value=this.model.name;
  this.dialog.querySelector('#creative-status').textContent=this.saveWarning||'有效修改会自动保存到本地关卡';
  this.dialog.querySelector('#creative-width').value=this.model.world.width;
  this.dialog.querySelector('#creative-height').value=this.model.world.height;
  this.dialog.querySelector('#creative-direction').value=this.model.direction;
  const loadout=this.dialog.querySelector('.creative-loadout');
  for(const def of ITEM_DEFS){
   const label=document.createElement('label');
   const input=document.createElement('input');
   input.type='number';input.min=-1;input.max=9999;input.step=1;
   input.required=true;
   input.inputMode='numeric';
   input.value=this.model.world.loadout[def.id];
   input.dataset.item=def.id;
   input.setAttribute('aria-label',def.name+'数量');
   label.append(def.name,input);
   const row=document.createElement('div');
   row.className='creative-loadout-row';
   const infinite=document.createElement('button');
   infinite.className='mc-button';
   infinite.dataset.creative='infinite';
   infinite.dataset.item=def.id;
   infinite.textContent='无限';
   infinite.setAttribute('aria-label',def.name+'无限使用');
   infinite.setAttribute('aria-pressed',String(input.value==='-1'));
   row.append(label,infinite);
   loadout.append(row);
  }
 }
 applyProperties(){
  clearTimeout(this.settingsSaveTimer);
  const invalid=this.dialog.querySelector('input:invalid');
  if(invalid){
   const tab=invalid.dataset.item?'loadout':'map';
   this.dialog.querySelector('[data-tab="'+tab+'"]').click();
   throw Error('请输入范围内的整数，数量可填0或点击“无限”；无效输入尚未保存');
  }
  const loadout={};for(const input of this.dialog.querySelectorAll('input[data-item]'))loadout[input.dataset.item]=Number(input.value);
  const clean=normalizeLoadout(loadout),width=Number(this.dialog.querySelector('#creative-width').value),height=Number(this.dialog.querySelector('#creative-height').value),sameSize=width===this.model.world.width&&height===this.model.world.height;
  const before=this.model.snapshot(),next=sameSize?structuredClone(before):this.model.previewResize(width,height).map;
  next.name=this.dialog.querySelector('#creative-name').value.trim()||'我的关卡';next.loadout=clean;
  this.model.direction=this.dialog.querySelector('#creative-direction').value;
  if(JSON.stringify(before)!==JSON.stringify(next)){
   this.model.begin();this.model.restore(next);this.endStroke();this.showWorld(this.model.world,!sameSize);
  }else this.persist();
 }
 async action(button){
  const action=button.dataset.creative;
  const saved=button.dataset.id?this.levels.get(button.dataset.id):null;
  try{
   if(action==='material'){
    this.selectMaterial(button.dataset.tool);
    if(this.dialog.open)this.dialog.close();
   }else if(action==='inventory')this.inventory();
   else if(action==='category')this.filterInventory(button.dataset.category);
   else if(action==='settings-tab'){
    const tab=button.dataset.tab;
    for(const item of this.dialog.querySelectorAll('[data-creative=settings-tab]'))item.setAttribute('aria-selected',String(item.dataset.tab===tab));
    this.dialog.querySelector('#creative-map-settings').hidden=tab!=='map';
    this.dialog.querySelector('#creative-loadout-settings').hidden=tab!=='loadout';
   }else if(action==='infinite'){
    const input=this.dialog.querySelector('input[data-item="'+button.dataset.item+'"]');
    input.value=input.value==='-1'?'0':'-1';
    button.setAttribute('aria-pressed',String(input.value==='-1'));
    this.applyProperties();
   }
   else if(action==='library'){if(this.dialog.open&&this.dialog.querySelector('#creative-name'))this.applyProperties();if(this.dialog.open)this.dialog.close();this.library();}
   else if(action==='new'){
    const model=new MapEditorModel(mapFromWorld(new BathWorld,'我的关卡'));
    model.blank();
    this.open(model.snapshot());
   }else if(action==='edit-saved')this.open(saved.map,saved.id);
   else if(action==='play-saved'){this.open(saved.map,saved.id);this.play();}
   else if(action==='code-saved')await this.code(saved.map,true);
   else if(action==='delete-saved'){
    this.panel('删除本地关卡','<p>确认删除这个关卡？导出关卡图片可保留备份。</p>','<button class="mc-button" data-creative="close-dialog">保留关卡</button><button class="mc-button creative-danger" data-creative="confirm-delete">确认删除</button>');
    this.dialog.querySelector('[data-creative=confirm-delete]').dataset.id=saved.id;
   }else if(action==='confirm-delete'){
    this.levels.remove(saved.id);
    if(this.id===saved.id)this.id=null;
    this.dialog.close();
    this.library();
   }else if(action==='play'){if(this.dialog.open&&this.dialog.querySelector('#creative-name'))this.applyProperties();if(this.dialog.open)this.dialog.close();this.play();}
   else if(action==='undo'||action==='redo'){
    this.model[action]();
    this.showWorld(this.model.world,false);
    this.persist();
    this.updateUndo();
   }else if(action==='properties')this.properties();
   else if(action==='apply-properties')this.applyProperties();
   else if(action==='export'){this.endStroke();await this.code(this.model.snapshot());}
   else if(action==='import')await this.code();
   else if(action==='import-edit'||action==='import-play'){
    const map=this.imageImportMap;if(!map)throw Error('请先收齐关卡图片并通过检查');this.dialog.close();this.open(map);this.imageReceiver.clear();if(action==='import-play')this.play();
   }else if(action==='image-pick'){this.stopImageScan();this.dialog.querySelector('#creative-image-input').click();}
   else if(action==='image-scan')await this.startImageScan();
   else if(action==='image-scan-stop')this.stopImageScan();
   else if(action==='image-save')await this.saveImage();
   else if(action==='image-clear'){this.stopImageScan();this.shareVersion++;this.imageReceiver.clear();this.imageImportMap=null;this.showImageProgress();for(const b of this.dialog.querySelectorAll('[data-creative^="import-"]'))b.disabled=true;this.dialog.querySelector('.image-share-info').textContent='选择收到的关卡图片或截图';}
   else if(action==='close-dialog'){if(this.dialog.open&&this.dialog.querySelector('#creative-name'))this.applyProperties();this.dialog.close();}
  }catch(error){
   const message='操作未完成。'+error.message;
   if(this.dialog.open){const notice=this.dialog.querySelector('.creative-dialog-notice');if(notice)notice.textContent=message;}else if(this.editing)this.notice(message,true);else{const notice=this.shell.root.querySelector('.creative-library-notice');if(notice)notice.textContent=message;}
  }
 }
 key(event){
  const shortcut=(event.ctrlKey||event.metaKey)&&event.shiftKey&&!event.altKey&&['KeyC','KeyV'].includes(event.code);
  if(shortcut&&this.dialog.open&&this.dialog.querySelector('.share-images')){
   const button=this.dialog.querySelector('[data-creative='+(event.code==='KeyC'?'image-save':'image-pick')+']');if(button&&!button.disabled){event.preventDefault();this.action(button);}return true;
  }
  if(shortcut&&!this.dialog.open&&!event.target.matches('input,textarea,select,[contenteditable="true"]')&&(this.editing||this.shell.phase==='creations')){
   if(event.code==='KeyV'||this.editing){event.preventDefault();this.action({dataset:{creative:event.code==='KeyC'?'export':'import'}});return true;}
  }
  if(this.dialog.open){
   if(event.code==='Escape'){event.preventDefault();if(this.dialog.querySelector('#creative-name')){try{this.applyProperties();}catch(error){this.notice('无效设置未保存。'+error.message,true);}}this.dialog.close();}
   return true;
  }
  if(!this.editing||event.target.matches('input,textarea,select'))return false;
  if((event.ctrlKey||event.metaKey)&&['KeyZ','KeyY'].includes(event.code)){
   event.preventDefault();
   const redo=event.code==='KeyY'||event.shiftKey;
   this.action({dataset:{creative:redo?'redo':'undo'}});
   return true;
  }
  if(event.code==='Escape'){this.library();return true;}
  return false;
 }
}
