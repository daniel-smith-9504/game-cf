/* Runtime scripts and artwork are separate files in the minimal game package. */
(async()=>{
 const $=id=>document.getElementById(id),canvas=$('world'),images={},textures={};
 const preventBrowserGesture=e=>e.preventDefault();
 for(const type of['gesturestart','gesturechange','gestureend'])document.addEventListener(type,preventBrowserGesture,{passive:false});
 document.addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault();},{passive:false});
 const hotbar=$('hotbar'),playDock=document.querySelector('.play-dock');
 const gameHeader=document.querySelector('header.game-only'),playTools=playDock.querySelector('.play-tools');
 const portraitLayout=matchMedia('(max-width:720px) and (orientation:portrait)');
 const desktopLayout=matchMedia('(min-width:721px) and (hover:hover) and (pointer:fine)');
 let viewInsets={top:0,bottom:0};
 const touchControls=matchMedia('(pointer:coarse)').matches||new URLSearchParams(location.search).has('touch');
 if(touchControls)$('rotate-device').textContent='朝向 →';
 applyMinecraftUI(MC_ASSETS,MC_FONT_URL);
 const platform=new ToyPlatform({sdk:globalThis.toy||null});let extraPreferences=loadExtraPreferences(localStorage),extraOptions=allowedExtras(extraPreferences,platform.access),community=null,operationSteps=0;const audio=new GameAudio(MC_SOUNDS);const soundButton=$('sound');function soundLabel(){soundButton.textContent=audio.enabled?'♫':'♪';soundButton.setAttribute('aria-pressed',String(audio.enabled));soundButton.setAttribute('aria-label',audio.enabled?'关闭声音':'开启声音');soundButton.title=audio.enabled?'关闭声音':'开启声音';}soundLabel();soundButton.onclick=()=>{audio.setEnabled(!audio.enabled);soundLabel();};document.addEventListener('pointerdown',()=>audio.unlock(),{capture:true,passive:true});document.addEventListener('keydown',()=>audio.unlock(),{capture:true});document.addEventListener('click',e=>{if(e.target.closest('button'))audio.play('click',{volume:.28,group:'ui',cooldown:.06});});document.addEventListener('change',e=>{if(e.target.matches('select'))audio.play('click',{volume:.28,group:'ui',cooldown:.06});});
 const toyStartup=platform.prepare().catch(()=>{});const levelCamera=new LevelCameraAccess(platform);
 const library=new LevelLibrary({getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)},EMBEDDED_LEVEL_LIBRARY);
 let watermark=library.data.watermark;try{const preview=new URLSearchParams(location.search).get('watermark');if(preview&&location.hash.startsWith('#trial='))watermark=normalizeWatermark(JSON.parse(preview));}catch{}renderWatermark($('version-watermark'),watermark,GAME_VERSION);
 const progress=new CampaignProgress(localStorage,library.ids()),options=loadGameOptions(localStorage);
 if(!TESTING_FEATURES_ENABLED){options.unlockAll=false;options.unlimitedItems=false;}
 let playbackSpeed=1;const speedButton=$('speed');canvas.dataset.speed='1';speedButton.onclick=()=>{playbackSpeed=nextPlaybackSpeed(playbackSpeed);speedButton.textContent=playbackSpeed+'×';speedButton.setAttribute('aria-label','切换倍速，当前'+playbackSpeed+'倍');canvas.dataset.speed=String(playbackSpeed);};
 let modalOrigin=null,creative=null,shell=null,gameGestures=null,scheduled=false,redrawRequested=true,tipUntil=0,renderFrames=0,simulationSteps=0;
 const required=['fire_0','sponge','sponge_wet','dirt','stone','cobblestone','obsidian','bedrock','planks_oak','log_oak','grass_top','grass_side_carried','tnt_side','tnt_top','tnt_bottom','water_still','lava_still','iron_block','gold_block','diamond_block','wool_colored_lime','wool_colored_green','wool_colored_white','wool_colored_black','wool_colored_yellow','iron_pickaxe','anvil','bucket_water','bucket_lava','steve','zombie','potion','potion_overlay',...REDSTONE_TEXTURES,...FROST_TEXTURES,...FX_TEXTURES];
 await Promise.all(required.map(async name=>{if(!MC_ASSETS[name])throw Error('缺少内置材质：'+name);const img=new Image;img.src=MC_ASSETS[name];await img.decode();images[name]=img;if(name.startsWith('fx_'))return;const c=document.createElement('canvas');c.width=c.height=img.width;const ctx=c.getContext('2d');ctx.imageSmoothingEnabled=false;ctx.drawImage(img,0,0,img.width,img.width,0,0,img.width,img.width);const t=new THREE.CanvasTexture(c);t.magFilter=THREE.NearestFilter;t.minFilter=THREE.NearestFilter;t.colorSpace=THREE.SRGBColorSpace;textures[name]=t;}));
 for(const[k,n]of Object.entries({'stone-texture':'stone','wood-texture':'planks_oak','dirt-texture':'dirt','obsidian-texture':'obsidian'}))document.documentElement.style.setProperty('--'+k,`url("${MC_ASSETS[n]}")`);
 $('brand-icon').src=MC_ASSETS.grass_side_carried;
 const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});function resizeRenderer(){renderer.setPixelRatio(renderProfile(options.quality,innerWidth,innerHeight,devicePixelRatio));renderer.setSize(innerWidth,innerHeight);}resizeRenderer();renderer.setSize(innerWidth,innerHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.NoToneMapping;
 // Keep magnified texels crisp, but filter detail smaller than a screen pixel.
 for(const texture of Object.values(textures)){texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());}
 const scene=new THREE.Scene;scene.background=new THREE.Color('#c5a787');
 const camera=new THREE.OrthographicCamera(-22,22,17,-17,.1,160);camera.position.set(18,14.8,60);camera.lookAt(16,14,0);
 scene.add(new THREE.AmbientLight('#e7eeef',1.9));const sun=new THREE.DirectionalLight('#fff2cb',2.1);sun.position.set(-8,30,35);scene.add(sun);
 const material=(name,color='#ffffff',options={})=>new THREE.MeshLambertMaterial({map:textures[name],color,...options});
 const mats={1:material('dirt'),2:material('planks_oak'),3:material('stone'),4:material('obsidian'),5:[material('tnt_side'),material('tnt_side'),material('tnt_top'),material('tnt_bottom'),material('tnt_side'),material('tnt_side')],6:material('bedrock'),7:[material('grass_side_carried'),material('grass_side_carried'),material('grass_top','#8cb65b'),material('dirt'),material('grass_side_carried'),material('grass_side_carried')],8:material('iron_block'),9:material('cobblestone'),10:material('rs_piston_side'),11:material('rs_piston_side'),13:material('rs_redstone_lamp'),14:iceMaterial(THREE,textures),15:iceMaterial(THREE,textures,true),[T.REDSTONE_BLOCK]:material('rs_redstone_block'),[T.ANVIL]:material('anvil'),[T.SUPER_PISTON]:material('rs_piston_side','#68e5f5')};
 let mapWidth=W,mapHeight=H,mapSize=N;const mapAt=(x,y)=>y*mapWidth+x;
 const geo=new THREE.BoxGeometry(1,1,.88),anvilGeometry=createAnvilGeometry(THREE),matrix=new THREE.Matrix4,pose=new THREE.Object3D,blocks=new THREE.Group,anvilFlight=new THREE.Group,decor=new THREE.Group;scene.add(blocks,anvilFlight,decor);const feedback=new FeedbackView(THREE,scene,images);
 const skyClouds=new THREE.Group,cloudShape=new THREE.PlaneGeometry(1,1),cloudMaterial=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.48,depthWrite:false});for(let i=0;i<4;i++){const group=new THREE.Group;for(const [x,y,w,h] of [[0,0,3.8,.7],[-.7,.45,2.1,.65],[1.2,.28,1.3,.45]]){const piece=new THREE.Mesh(cloudShape,cloudMaterial);piece.position.set(x,y,0);piece.scale.set(w,h,1);group.add(piece);}skyClouds.add(group);}scene.add(skyClouds);function layoutSky(){skyClouds.children.forEach((cloud,i)=>{cloud.position.set(mapWidth*(.1+i*.27),mapHeight*(.35+(i%2)*.34),-2);cloud.scale.setScalar(Math.max(.8,mapWidth/32));});}layoutSky();
 const circuitView=new RedstoneView(THREE,scene,textures),snowView=new SnowGolemView(THREE,scene,textures),zombieView=new ZombieView(THREE,scene,textures),potionView=new PotionView(THREE,scene,textures);
 const fluidView=new FluidView(THREE,scene,textures.water_still,textures.lava_still,mapWidth,mapHeight);
 const fireMesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.13,1.55),new THREE.MeshBasicMaterial({map:textures.fire_0,transparent:true,alphaTest:.1,depthWrite:false,side:THREE.DoubleSide}),MAX_MAP_SIDE*MAX_MAP_SIDE);fireMesh.frustumCulled=false;fireMesh.count=0;scene.add(fireMesh);let woodMesh=null,woodCells=[];const charColor=new THREE.Color;
 function fireView(){let count=0;for(const[i,fire]of world.fires){pose.position.set(i%mapWidth+.5,Math.floor(i/mapWidth)+.82,1.08);pose.rotation.set(0,0,0);pose.scale.set(1,1,1);pose.updateMatrix();fireMesh.setMatrixAt(count++,pose.matrix);}fireMesh.count=count;fireMesh.instanceMatrix.needsUpdate=true;if(woodMesh){let changed=false;for(let n=0;n<woodCells.length;n++){const fire=world.fires.get(woodCells[n]),shade=fire?Math.max(.25,1-fire.age*.07):1;charColor.setRGB(shade,shade,shade);woodMesh.setColorAt(n,charColor);changed=true;}if(changed)woodMesh.instanceColor.needsUpdate=true;}canvas.dataset.burningWood=world.fires.size;canvas.dataset.fireSprites=fireMesh.count;}
 const leverGroup=new THREE.Group;scene.add(leverGroup);let leverVersion=-1;
 const fuseMesh=new THREE.InstancedMesh(new THREE.BoxGeometry(.99,.99,.9),new THREE.MeshBasicMaterial({color:'#fff1cc',transparent:true,opacity:.8}),MAX_MAP_SIDE*MAX_MAP_SIDE);fuseMesh.frustumCulled=false;scene.add(fuseMesh);
 const outline=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.02,1.02,.94)),new THREE.LineBasicMaterial({color:'#ffffff'}));scene.add(outline);outline.visible=false;
 const creativeGrid=new THREE.LineSegments(new THREE.BufferGeometry,new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.16,depthWrite:false}));
 creativeGrid.visible=false;
 creativeGrid.userData.size='';
 scene.add(creativeGrid);
 function updateCreativeGrid(){
  const size=mapWidth+'x'+mapHeight;
  if(creativeGrid.userData.size===size)return;
  const vertices=[];
  for(let x=0;x<=mapWidth;x++)vertices.push(x,0,.5,x,mapHeight,.5);
  for(let y=0;y<=mapHeight;y++)vertices.push(0,y,.5,mapWidth,y,.5);
  creativeGrid.geometry.dispose();
  creativeGrid.geometry=new THREE.BufferGeometry;
  creativeGrid.geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  creativeGrid.userData.size=size;
 }
 let world=new BathWorld(0),level=0,revision=-1,ended=false,time=0,simulationTime=0,elapsed=0,selected=0,tools=[],placementDirection='right',zoom=1,overviewMode=false,pan={x:16,y:13.3},held=new Set,toastTime=0,shownTip=false,winTimer=0;
 let activeCustomMap=null;
 const names={0:'空格',1:'泥土',2:'木块',3:'石块',4:'黑曜石',5:'TNT 炸药',6:'基岩',7:'草方块',8:'浴池铁块',9:'圆石',10:'活塞',11:'黏性活塞',12:'活塞头',13:'红石灯',14:'冰',15:'毒冰',[T.REDSTONE_BLOCK]:'红石块',[T.ANVIL]:'铁砧',[T.SUPER_PISTON]:'超级活塞'};
 function cube(w,h,d,name,x,y,z,parent=decor){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(name));m.position.set(x,y,z);parent.add(m);return m;}
 const crocView=new SteveView(THREE,scene,textures),bathProgressView=new BathProgressView(THREE,scene,textures);
 function batchCubes(parent){const grouped=new Map,unit=new THREE.BoxGeometry(1,1,1);for(const mesh of [...parent.children]){if(!mesh.isMesh)continue;const key=mesh.material.map.uuid+mesh.material.color.getHexString();if(!grouped.has(key))grouped.set(key,[]);grouped.get(key).push(mesh);}for(const members of grouped.values()){const instances=new THREE.InstancedMesh(unit,members[0].material,members.length);members.forEach((mesh,n)=>{mesh.updateMatrix();const shape=mesh.geometry.parameters;matrix.makeScale(shape.width,shape.height,shape.depth);matrix.premultiply(mesh.matrix);instances.setMatrixAt(n,matrix);parent.remove(mesh);mesh.geometry.dispose();if(n)mesh.material.dispose();});instances.computeBoundingSphere();parent.add(instances);}}
 const duckView=new DuckView(THREE,scene,textures),duckAirflow=new DuckAirflowView(THREE,scene,textures);let displayedStars=-1;
 function starRating(){const n=world.stars;canvas.dataset.stars=n;canvas.dataset.ducksCollected=world.ducks.filter(d=>d.collected).length;canvas.dataset.duckProgress=JSON.stringify(world.ducks.map(duck=>duckHydration(duck)));canvas.dataset.specialDucks=world.ducks.filter(d=>d.collected).length;if(displayedStars!==n){displayedStars=n;$('duck-stars').textContent='★'.repeat(n)+'☆'.repeat(3-n);$('duck-stars').setAttribute('aria-label','小鸭子收集 '+n+' / 3');shell?.updateRating(n);}if(ended&&!testingRun&&!world.failed&&lastSavedRating!==n){progress.rate(level,n,operationSteps);lastSavedRating=n;resultStats();}}
 let lastSavedRating=-1,testingRun=false;

 // Decorative clouds also use Minecraft wool; the level itself remains a single readable cutaway.
 for(const[x,y]of[[4,29],[16,28.6],[28,29.2]]){cube(4,.75,1,'wool_colored_white',x,y,-1.5);cube(2,1.2,1,'wool_colored_white',x+.5,y+.3,-1.5);}
 batchCubes(decor);
 function viewHeight(width,height){
  const {top,bottom}=viewInsets;
  const available=Math.max(innerHeight/3,innerHeight-top-bottom);
  if(desktopLayout.matches)return Math.max(height*innerHeight/Math.max(innerHeight/3,available-2*viewPadding()),width*innerHeight/Math.max(1,innerWidth-32));
  return Math.max((height+6)*innerHeight/available,(width+7)*innerHeight/innerWidth);
 }
 function viewPadding(){return Math.max(10,Math.min(20,innerHeight*.018));}
 function overviewZoom(){return viewHeight(W,H)/viewHeight(mapWidth,mapHeight);}
 function frame(){
  redrawRequested=true;
  wake();
  const aspect=innerWidth/innerHeight;
  const {top,bottom}=viewInsets;
  if(overviewMode)zoom=overviewZoom();
  const height=viewHeight(W,H)/zoom;let offset=(top-bottom)*height/(2*innerHeight);
  // In a tall desktop window width may limit the map size. Keep its lower edge
  // near the dock instead of putting the unavoidable free space underneath it.
  if(desktopLayout.matches)offset+=Math.max(0,height*(innerHeight-top-bottom-2*viewPadding())/innerHeight-mapHeight)/2;
  camera.left=-height*aspect/2;
  camera.right=height*aspect/2;
  camera.top=height/2+offset;
  camera.bottom=-height/2+offset;
  camera.updateProjectionMatrix();
  const focusY=pan.y+(desktopLayout.matches ? .7 : 0);
  camera.position.set(pan.x+2,focusY+.8,60);
  camera.lookAt(pan.x,focusY,0);
 }
 const hudResize=new ResizeObserver(updateHudInsets);
 function updateHudInsets(){
  if(!shell?.running)return;
  const top=creative?.editing?0:gameHeader.getBoundingClientRect().bottom;
  const stacked=portraitLayout.matches||(desktopLayout.matches&&innerWidth/innerHeight<=4/3);
  const footer=creative?.editing?creative.root.querySelector('.creative-footer'):stacked?playDock:playTools;
  if(creative?.editing)document.body.style.setProperty('--creative-footer-height',footer.getBoundingClientRect().height+'px');
  const footerTop=creative?.editing?Math.min(footer.getBoundingClientRect().top,playDock.getBoundingClientRect().top):footer.getBoundingClientRect().top;
  const bottom=innerHeight-footerTop;
  $('version-watermark').style.setProperty('--watermark-control-bottom',Math.max(12,innerHeight-Math.min(footerTop,playDock.getBoundingClientRect().top)+8)+'px');
  if(top===viewInsets.top&&bottom===viewInsets.bottom)return;
  viewInsets={top,bottom};
  frame();
 }
 hudResize.observe(gameHeader);
 hudResize.observe(playDock);
 hudResize.observe(playTools);
 desktopLayout.addEventListener('change',()=>{updateHudInsets();frame();});
 function center(){pan={x:mapWidth/2,y:mapHeight/2-.7};frame();}
 function rebuild(){woodMesh=null;woodCells=[];for(const m of [...blocks.children]){blocks.remove(m);m.dispose();}for(let t=1;t<=T.SUPER_PISTON;t++){if(t===12)continue;const cells=[];for(let i=0;i<mapSize;i++)if(world.blocks[i]===t&&!(t===T.IRON&&bathProgressView.frameIndices.has(i)))cells.push(i);if(!cells.length)continue;const m=new THREE.InstancedMesh(t===T.ANVIL?anvilGeometry:geo,mats[t],cells.length);for(let j=0;j<cells.length;j++){const i=cells[j];matrix.makeTranslation(i%mapWidth+.5,Math.floor(i/mapWidth)+.5,0);m.setMatrixAt(j,matrix);}m.computeBoundingSphere();if(t===T.ANVIL){m.userData.anvilCells=cells;m.frustumCulled=false;}blocks.add(m);if(t===T.WOOD){woodMesh=m;woodCells=cells;}}revision=world.revision;}
 function updateAnvilView(){
  const mesh=blocks.children.find(m=>m.userData.anvilCells);
  if(mesh){const cells=mesh.userData.anvilCells;for(let i=0;i<cells.length;i++){const cell=cells[i],fall=world.anvils.cells.get(cell);matrix.makeTranslation(cell%mapWidth+.5,Math.floor(cell/mapWidth)+.5-(fall?.offset||0),0);mesh.setMatrixAt(i,matrix);}mesh.instanceMatrix.needsUpdate=true;}
  const flights=world.anvils.flying||[];while(anvilFlight.children.length<flights.length){const m=new THREE.Mesh(anvilGeometry,mats[T.ANVIL]);m.position.z=.12;anvilFlight.add(m);}for(let i=0;i<anvilFlight.children.length;i++){const m=anvilFlight.children[i],f=flights[i];m.visible=!!f;if(f){m.position.set(f.x,f.y,.12);m.rotation.z=f.rotation;}}
 }
 function rebuildLevers(){for(const m of [...leverGroup.children]){leverGroup.remove(m);m.geometry.dispose();m.material.dispose();}for(const[i,on]of world.levers){const x=i%mapWidth,y=Math.floor(i/mapWidth);const base=cube(.46,.24,.18,'cobblestone',x+.5,y+.44,.62,leverGroup),handle=cube(.11,.52,.13,'planks_oak',x+.5+(on?.13:-.13),y+.69,.78,leverGroup);handle.rotation.z=on?-.58:.58;base.userData.leverOwner=handle.userData.leverOwner=i;}leverVersion=world.leverRevision;}
 function toast(s){$('toast').textContent=s;$('toast').classList.add('show');toastTime=time+3.2;}
 function select(i){
  if(!tools[i]){
   if(tools.length)return;
   selected=-1;
   $('rotate-device').hidden=true;
   $('tool-title').textContent='本关未配给道具';
   return;
  }
  selected=i;
  $('rotate-device').hidden=!['piston','sticky_piston','super_piston'].includes(tools[i].id);
  const slots=hotbar.querySelectorAll('.slot');
  slots.forEach((button,j)=>{
   button.classList.toggle('active',i===j);
   button.setAttribute('aria-pressed',String(i===j));
  });
  const bounds=hotbar.getBoundingClientRect(),slot=slots[i].getBoundingClientRect();
  if(slot.left<bounds.left)hotbar.scrollLeft+=slot.left-bounds.left;
  else if(slot.right>bounds.right)hotbar.scrollLeft+=slot.right-bounds.right;
  $('tool-title').textContent=tools[i].name;
  if(shell?.running)showOperationTip();
  canvas.style.cursor='url("'+MC_ASSETS.ui_crosshair+'") 7 7, crosshair';
 }
 function rotateDevice(){const dirs=Object.keys(RS_DIRECTIONS);placementDirection=dirs[(dirs.indexOf(placementDirection)+1)%4];$('rotate-device').textContent='朝向 '+({right:'→',up:'↑',left:'←',down:'↓'}[placementDirection])+(touchControls?'':' · Q');} $('rotate-device').onclick=rotateDevice;
 function inventory(){document.querySelectorAll('.slot').forEach((b,i)=>{const d=tools[i],n=world.inventory[d.id];b.querySelector('.stock').textContent=n===-1?'∞':n;b.disabled=n===0;});}
 function rebuildHotbar(){tools=ITEM_DEFS.filter(d=>world.loadout[d.id]!==0||world.inventory[d.id]!==0);$('hotbar').replaceChildren();tools.forEach((d,i)=>{const b=document.createElement('button');b.className='slot';b.dataset.item=d.id;b.setAttribute('aria-label',d.name);b.title=d.name+' · '+d.hint;b.innerHTML='<span class="number" aria-hidden="true">'+(i<10?(i+1)%10:'')+'</span><span class="stock"></span><img src="'+MC_ASSETS[d.icon]+'" alt=""><span class="name">'+d.name+'</span>';b.onclick=()=>select(i);$('hotbar').append(b);});for(let i=tools.length;i<9;i++){const empty=document.createElement('span');empty.className='empty-slot';empty.setAttribute('aria-hidden','true');$('hotbar').append(empty);}select(0);inventory();}
 function load(i){audio.stop();feedback.clear();wasBurning=false;clearTimeout(winTimer);if(i===-1&&!activeCustomMap)i=0;const saved=i===-1?activeCustomMap:library.get(i);world=saved?worldFromMap(saved):new BathWorld(i);configureExtras(world,extraOptions);setUnlimitedInventory(world,options.unlimitedItems);testingRun=!!(options.unlockAll||options.unlimitedItems||i>=0&&progress.unlocked?.(i)===false);duckAirflow.clear(world);mapWidth=world.width;mapHeight=world.height;mapSize=world.size;layoutSky();fluidView.resize(mapWidth,mapHeight);crocView.reset(world);bathProgressView.reset(world);level=i;displayedStars=lastSavedRating=-1;revision=leverVersion=-1;ended=false;simulationTime=0;elapsed=0;operationSteps=0;$('toast').classList.remove('show');toastTime=0;$('completion').hidden=true;canvas.dataset.completed='false';canvas.dataset.failed='false';$('completion').dataset.state='playing';$('completion-message').textContent='史蒂夫洗上澡了！';acc=0;rebuildHotbar();held.clear();$('level-title').textContent=(testingRun?'测试 · ':'')+(i<0?'关卡试运行':String(progress.ids.indexOf(i)+1).padStart(2,'0')+' · '+(library.get(i)?.name||LEVELS[i]?.name||'方块水路'));canvas.dataset.mode=i===-1?'trial':'level';canvas.dataset.levelId=i;$('modal').hidden=true;zoom=1;overviewMode=false;center();rebuild();rebuildLevers();fireView();fireViewTime=0;wasBurning=world.fires.size>0;fuseMesh.count=0;hud();showOperationTip();audio.startMusic?.();}
 function hud(){bathProgressView.update(world);canvas.dataset.bathProgress=JSON.stringify(bathProgressView.diagnostics());const wv=world.fluidEngine.volume('water'),lv=world.fluidEngine.volume('lava'),g=world.goal||{x:21,y:2};canvas.dataset.operationSteps=operationSteps;canvas.dataset.totalScore=campaignScore(progress).score;canvas.dataset.mapSize=mapWidth+'×'+mapHeight;canvas.dataset.zombies=JSON.stringify(world.zombies.actors.map(z=>({x:+z.x.toFixed(3),y:+z.y.toFixed(3),alive:z.alive,burning:z.burning,grounded:z.grounded,kind:z.kind,duckIndex:z.duckIndex,direction:z.direction,walkState:z.walkState,jumpTrials:z.jumpTrials,turns:z.turns,swimming:z.swimming,buffs:z.buffs})));canvas.dataset.potions=JSON.stringify(world.zombies.potions);canvas.dataset.carriedDucks=JSON.stringify(world.ducks.map((d,i)=>({index:i,carrier:d.carrier??null,x:+d.x.toFixed(3),y:+d.y.toFixed(3),collected:d.collected})));canvas.dataset.failureReason=world.failureReason||'';canvas.dataset.snowGolems=JSON.stringify(world.frost.golems.map(g=>({x:+g.x.toFixed(3),y:+g.y.toFixed(3),direction:g.direction,grounded:g.grounded,stalled:+(g.stalled||0).toFixed(3)})));canvas.dataset.iceBlocks=world.frost.ice.size;canvas.dataset.frozenWater=world.frost.volume('water').toFixed(3);canvas.dataset.frozenPoison=world.frost.volume('poison').toFixed(3);canvas.dataset.collected=world.collected.toFixed(3);canvas.dataset.circuitDevices=world.circuit.devices.size;canvas.dataset.redstonePowered=[...world.circuit.power].filter(n=>n>0).length;canvas.dataset.pistonsExtended=[...world.circuit.devices.values()].filter(d=>d.extended).length;canvas.dataset.lampsLit=[...world.circuit.devices.values()].filter(d=>d.kind==='lamp'&&d.powered).length;
  canvas.dataset.steveHealth=JSON.stringify(world.steveHealth);canvas.dataset.character='steve';canvas.dataset.testing=String(testingRun);canvas.dataset.crocodile=JSON.stringify(crocView.diagnostics());canvas.dataset.poisonRemaining=world.fluidEngine.volume('poison').toFixed(3);canvas.dataset.poisonConverted=world.fluidEngine.stats.convertedWater.toFixed(3);canvas.dataset.extras=JSON.stringify(world.extras);canvas.dataset.extraStock=JSON.stringify(world.extraStock);canvas.dataset.waterRemaining=wv.toFixed(3);canvas.dataset.lavaRemaining=lv.toFixed(3);canvas.dataset.fluidParticles=world.fluidEngine.particles.length;canvas.dataset.inventory=JSON.stringify(world.inventory);canvas.dataset.digs=world.digs;canvas.dataset.panX=pan.x.toFixed(3);canvas.dataset.panY=pan.y.toFixed(3);starRating();
 }
 function showCreativeWorld(next,resetCamera){

  world=next;
  level=-1;
  ended=false;
  operationSteps=0;
  acc=0;
  world.events=[];
  audio.stop();
  feedback.clear();
  duckAirflow.clear(world);
  mapWidth=world.width;mapHeight=world.height;mapSize=world.size;
  updateCreativeGrid();
  layoutSky();
  fluidView.resize(mapWidth,mapHeight);
  crocView.reset(world);
  bathProgressView.reset(world);
  revision=leverVersion=-1;
  rebuild();rebuildLevers();fireView();
  fuseMesh.count=0;
  canvas.dataset.mode='creating';
  canvas.dataset.completed='false';
  canvas.dataset.failed='false';
  $('operation-tip').hidden=true;
  if(resetCamera){zoom=1;overviewMode=false;center();}
  hud();
  redrawRequested=true;
  wake();
 }
 function activePlay(){return !!shell?.running&&$('modal').hidden&&!document.hidden;}
 function syncAudio(){
  audio.setPaused(!activePlay(),{pauseMusic:false});
  audio.setScene(shell?.phase||'home',{hidden:document.hidden,modal:!$('modal').hidden,fromLevel:shell?.settingsFrom==='paused'});
  canvas.dataset.musicTrack=audio.musicName;canvas.dataset.musicPlaying=String(!!audio.musicVoice);
 }
 function wake(){if(!scheduled&&!document.hidden){scheduled=true;last=performance.now();nextDraw=last;requestAnimationFrame(animate);}}
 function showOperationTip(){$('operation-tip').hidden=true;}
 function dialog(html){modalOrigin=document.activeElement;$('modal-body').innerHTML=html;$('modal-actions').replaceChildren();const action=$('modal-body').querySelector('#guide-close');if(action){action.textContent=shell.running?'返回游戏':'返回上一页';action.classList.add('shell-primary');$('modal-actions').append(action);}$('modal').hidden=false;held.clear();gameGestures?.cancel();shell.root.inert=true;syncAudio();wake();$('close').focus({preventScroll:true});}
 function closeDialog(){$('modal').hidden=true;shell.root.inert=false;modalOrigin?.focus({preventScroll:true});modalOrigin=null;syncAudio();redrawRequested=true;wake();}
 function fail(){ended=true;canvas.dataset.failed='true';canvas.dataset.completed='false';hud();shell.result({won:false,level,stars:world.stars,seconds:elapsed,reason:world.failureReason,testing:testingRun});if(world.failureReason!=='zombie')audio.play('fizz',{group:'ui',volume:.5,cooldown:0});}
 function finish(){ended=true;canvas.dataset.completed='true';const outcome=testingRun?{first:false,unlocked:null,trial:level<0,testing:true}:progress.complete(level,world.stars,elapsed,operationSteps);hud();shell.result({won:true,level,stars:world.stars,seconds:elapsed,outcome,testing:testingRun});audio.play('levelup',{group:'ui',volume:.55,cooldown:0});}
 function applyExtraPreferences(persist=false){extraOptions=allowedExtras(extraPreferences,platform.access);if(persist)saveExtraPreferences(localStorage,extraPreferences);if(shell?.phase==='modes')shell.modes();if(creative?.editing||creative?.trial)return;configureExtras(world,extraOptions);const id=tools[selected]?.id;rebuildHotbar();const n=tools.findIndex(t=>t.id===id);if(n>=0)select(n);hud();}
 function applyTestingOptions(){
  if(canvas.dataset.mode!=='creating'){
   const id=tools[selected]?.id;setUnlimitedInventory(world,options.unlimitedItems);if(options.unlockAll||options.unlimitedItems)testingRun=true;
   rebuildHotbar();const index=tools.findIndex(t=>t.id===id);if(index>=0)select(index);
   const title=level<0?'关卡试运行':String(progress.ids.indexOf(level)+1).padStart(2,'0')+' · '+(library.get(level)?.name||LEVELS[level]?.name||'方块水路');$('level-title').textContent=(testingRun?'测试 · ':'')+title;hud();
  }
  shell?.syncProgress();canvas.dataset.testing=String(testingRun);
 }
 function openExtras(){community.open('extras');}
 function openCreative(resume=false){if(!extraOptions.creativeMode){community.open('extras');return;}if(resume)creative.resume();else creative.library();}
 function recordOperation(){operationSteps++;canvas.dataset.operationSteps=operationSteps;}
 function resultStats(){$('run-summary').textContent=testingRun?'测试游玩 · '+operationSteps+' 步':'本局 '+operationSteps+' 步 · 累计 ★ '+campaignScore(progress).stars;}
 function guide(){dialog('<p>僵尸和小僵尸朝一边持续游走，遇障碍先跳再转向，会浮水游泳。可拿起未激活鸭子；钻石鸭发光且不能拾取。碰到抗火/跳跃药剂会获得永久增益，跳跃可越过5格障碍；普通僵尸碰岩浆约3秒后死亡。可用岩浆、TNT或从10格及以上高度摔落消灭它；接触史蒂夫会导致本局失败。</p><h2>给水流找一条路</h2><p>关卡有三只海绵小鸭子，鸭子身体内部的水位表示吸水进度，点按鸭子查看百分比，吸满后变成钻石鸭并计入评分，最多三星通关。岩浆不会收集星星。岩浆比清水更黏稠，流动更慢。</p><p>水源由普通泥土封住，选择铲子挖开泥土，水就会自然流出。点按交互，长按持续交互，方向按钮移动镜头，双指缩放；方向键移动，滚轮或按钮缩放。双指缩放不会挖方块。</p><p>铲子挖泥土和草方块，铁斧挖木块；铁镐还能挖石头、圆石；钻石镐可以挖黑曜石。工具耐久和方块数量由关卡配给，∞表示无限。只有成功使用才消耗。</p><p>方块可以堆叠成平台、支撑和挡板；水桶/岩浆桶每次倒出一格有限液体。铁砧失去支撑后会加速下坠，砸开水面，可用镐移除。木板接触岩浆会持续燃烧10秒后烧毁，火会蔓延到相邻木板和上方近处的木板，也会引燃TNT；木板旁有水不防火；上方有水也不能阻断邻近火焰蔓延；失去岩浆及邻近持续火源后，覆盖火焰的水才会灭火。TNT由岩浆、木板火或拉杆点燃，4秒后爆炸。黑曜石耐爆，基岩和浴池铁块不能挖。</p><p>雪傀儡会像僵尸一样持续左右巡逻，遇到台阶或墙先尝试跳跃，无法通过时转向；点按它可以转向，被新冰块挤住会就近脱困。身体周围1.5格内各方向的清水会结冰，毒水会结成毒冰。点按冰或按住拖过冰块可融化它们，还原原有液体。接触岩浆也会融化。选用铁镐或钻石镐可连续移除冰，每格消耗一次耐久。冻结期间清水暂时不能进入浴池。</p><p>紫色毒水会把实际接触的清水污染成毒水，接触史蒂夫会立即变红躺倒并死亡；岩浆同样立即触发死亡。浴池内可以倒液体、筑墙、挖除自放方块和使用红石机关，隔开危险液体即可避免接触。普通鸭子只吸清水；鸭子只吸收接触到的清水，不会主动拉动远处液体，也不吸收毒水或岩浆。额外铁斧和钻石镐各有1次、水桶有1次、泥土有5次本局额度，关卡原始配给不变。</p><p>红石电路：红石块持续给上下左右供电，可用镐挖除。拉杆安装在实体方块上持续供电，石按钮输出1秒脉冲。剖面红石粉按上下左右相邻连线，首格信号15、逐格减1，亮线表示通电，可点亮红石灯或引爆TNT。水与岩浆能冲坏空气格中的红石粉。普通活塞最多推动12块，黏性活塞断电拉回前方一块；超级活塞推水冲量5倍，最多推动5块、伸出5格，遇阻缩短行程，断电只收回活塞臂；铁砧会被额外击飞8格；黑曜石、基岩、浴池铁块不能推动。放置活塞时点击朝向按钮或按Q旋转；编辑器同样可选朝向。本作是剖面电路，不包含原版3D布线与准连接。</p><p>水与不足一格岩浆同格接触变石头，满格岩浆碰水变黑曜石。水到浴池后显示结算，可选择继续观察。R重来，Esc暂停。右上角音符按钮开关原版音效。</p><button id="guide-close" class="mc-button reset">继续游戏 →</button>');$('guide-close').onclick=closeDialog;}
 const ray=new THREE.Raycaster,plane=new THREE.Plane(new THREE.Vector3(0,0,1),-.46),point=new THREE.Vector3;let hover=null;
 function mapPoint(e,target){
  const r=canvas.getBoundingClientRect();
  camera.updateMatrixWorld();
  ray.setFromCamera({x:(e.clientX-r.left)/r.width*2-1,y:1-(e.clientY-r.top)/r.height*2},camera);
  return ray.ray.intersectPlane(plane,target);
 }
 function cell(e){if(!mapPoint(e,point))return null;const hit=ray.intersectObjects(leverGroup.children,false)[0];if(hit&&hit.distance<=ray.ray.origin.distanceTo(point)+.1){const i=hit.object.userData.leverOwner;return{x:i%mapWidth,y:Math.floor(i/mapWidth),lever:true};}const x=Math.floor(point.x),y=Math.floor(point.y),i=mapAt(x,y);const zombie=world.get(x,y)===0?world.zombies.actors.findIndex(z=>z.alive&&Math.abs(z.x-point.x)<.35&&point.y>=z.y&&point.y<=z.y+zombieHeight(z.kind)):-1;const golem=world.get(x,y)===0?world.frost.golems.findIndex(g=>Math.abs(g.x-point.x)<.45&&point.y>=g.y&&point.y<=g.y+1.96):-1;const duck=world.get(x,y)===0?world.ducks.findIndex(d=>Math.abs(d.x-point.x)<.65&&Math.abs(d.y-point.y)<.6):-1;const potion=world.zombies.potions.findIndex(p=>p.active&&Math.abs(p.x-point.x)<.4&&Math.abs(p.y-point.y)<.4);return world.valid(x,y)?{x,y,duck,golem,zombie,potion,lever:world.levers.has(i),button:world.circuit.devices.get(i)?.kind==='button'}:null;}
 function hoverAt(e){const c=cell(e);hover=c;if(!c){outline.visible=false;$('hover-label').hidden=true;return;}outline.visible=true;outline.position.set(c.x+.5,c.y+.5,.02);const t=world.get(c.x,c.y),i=mapAt(c.x,c.y),item=tools[selected];let label=names[t];if(!creative?.editing&&c.potion>=0){$('hover-label').textContent=world.zombies.potions[c.potion].kind==='fire_resistance'?'抗火药剂 · 僵尸碰到后永久抗火':'跳跃药剂 · 僵尸碰到后永久跳5格';$('hover-label').hidden=false;$('hover-label').style.left=Math.min(innerWidth-250,e.clientX+17)+'px';$('hover-label').style.top=Math.min(innerHeight-100,e.clientY+19)+'px';return;}if(!creative?.editing&&c.zombie>=0){$('hover-label').textContent=(world.zombies.actors[c.zombie].kind==='adult'?'僵尸':'小僵尸')+' · 随机游走，可捡起鸭子';$('hover-label').hidden=false;$('hover-label').style.left=Math.min(innerWidth-250,e.clientX+17)+'px';$('hover-label').style.top=Math.min(innerHeight-100,e.clientY+19)+'px';return;}if(!creative?.editing&&(c.golem>=0||c.duck>=0)){if(c.golem>=0)label='雪傀儡 · 点按转向';else{const progress=duckHydration(world.ducks[c.duck]);label=(progress.special?'钻石鸭':'鸭子 '+(c.duck+1))+' · 吸水 '+progress.percent+'%';}$('hover-label').textContent=label;$('hover-label').hidden=false;$('hover-label').style.left=Math.min(innerWidth-175,e.clientX+17)+'px';$('hover-label').style.top=Math.min(innerHeight-100,e.clientY+19)+'px';return;}const device=world.circuit.devices.get(i);if(device)label=RS_NAMES[device.kind]+(device.kind==='wire'?' · 信号 '+world.circuit.power[i]:device.kind==='button'?' · 点按脉冲':device.extended?' · 已伸出':'');if(c.lever)label='拉杆 · 点按拨动';else if(isIceTile(t))label+=' · '+(['pickaxe','diamond_pickaxe'].includes(item?.id)?'用镐移除，不返还液体':'点按或按住拖动融化');else if(t===5)label=world.fuses.has(i)?'TNT已点燃':'TNT · 岩浆、火焰或拉杆点燃';else if(!device&&!t&&(world.water[i]||world.lava[i]||world.poison[i]))label=world.poison[i]?'毒水 '+world.poison[i].toFixed(2)+' 格':world.lava[i]?'岩浆 '+world.lava[i].toFixed(2)+' 格':'清水 '+world.water[i].toFixed(2)+' 格';else if(t&&item?.kind==='tool')label+=canMine(item.id,t)?' · 可挖掘':' · 需要其他工具';if(creative?.editing)label=names[t]+' · 已选'+creative.root.dataset.materialLabel;$('hover-label').textContent=label;$('hover-label').hidden=false;$('hover-label').style.left=Math.min(innerWidth-175,e.clientX+17)+'px';$('hover-label').style.top=Math.min(innerHeight-100,e.clientY+19)+'px';}
 let meltingStroke=false;
 function use(c,repeat=false){
  if(!repeat)meltingStroke=false;
  if(!c||!activePlay())return;
  if(c.potion>=0){if(!repeat)toast('让僵尸碰到药剂即可获得永久增益');return;}
  if(c.zombie>=0){if(!repeat)toast('僵尸遇障碍先跳再转向，只捡未激活鸭子。抗火/跳跃药剂碰到后永久生效');return;}
  const item=tools[selected];
  if(isIceTile(world.get(c.x,c.y))&&!['pickaxe','diamond_pickaxe'].includes(item?.id)){
   meltingStroke=true;
   if(world.frost.meltCell(c.x,c.y)){
    recordOperation();
    hud();
   }
   return;
  }
  if(meltingStroke)return;
  if(c.golem>=0&&(!item||item.kind==='tool')){if(!repeat&&world.frost.turnGolem(c.golem)){recordOperation();toast('雪傀儡已转向');}hud();return;}if(c.duck>=0&&(!item||item.kind==='tool')){if(!repeat)toast('鸭子 '+(c.duck+1)+' · 吸水 '+duckHydration(world.ducks[c.duck]).percent+'%');return;}if(c.button){if(!repeat&&world.circuit.press(c.x,c.y))recordOperation();hud();return;}if(c.lever){if(repeat)return;if(world.toggleLever(c.x,c.y))recordOperation();hud();return;}if(!item){toast('本关没有可用道具');return;}if(!hasItem(world.inventory,item.id)){if(!repeat)toast(item.name+'已用完');return;}if(world.fuses.has(mapAt(c.x,c.y))){toast('TNT已点燃，无法取消倒计时');return;}if(!world.useItem(item.id,c.x,c.y,placementDirection)){if(!repeat)toast(item.kind==='tool'?'该方块不能用'+item.name+'挖掘':item.kind==='lever'?'拉杆需要安装到实体方块上':'请放在空格，避开史蒂夫身体');}else recordOperation();inventory();hud();}
 gameGestures=bindSceneInteractions(canvas,{enabled:activePlay,immediateMouse:()=>!!creative?.editing,onStrokeStart:()=>{if(creative?.editing)creative.beginStroke();},onStrokeEnd:point=>{if(creative?.model?.pending){if(creative.editing&&point)creative.paint(cell(point));creative.endStroke();}},onInteract:(e,state)=>{if(creative?.editing)creative.paint(cell(e));else use(cell(e),state.repeat);},onZoom:pinchZoom,onHover:e=>{if(activePlay())hoverAt(e);},onLeave:()=>{$('hover-label').hidden=true;outline.visible=false;}});
 function boundPan(){pan.x=Math.max(1,Math.min(mapWidth-1,pan.x));pan.y=Math.max(0,Math.min(mapHeight,pan.y));}
 const pinchAnchor=new THREE.Vector3,pinchTarget=new THREE.Vector3;
 function pinchZoom(ratio,before,after){
  if(!activePlay())return;
  const anchor=mapPoint(before,pinchAnchor);
  setZoom(zoom*ratio);
  const target=mapPoint(after,pinchTarget);
  if(!anchor||!target)return;
  pan.x+=anchor.x-target.x;
  pan.y+=anchor.y-target.y;
  boundPan();
  frame();
 }
 function setZoom(n){
  overviewMode=false;
  zoom=Math.max(Math.min(.65,overviewZoom()),Math.min(3.5,n));
  frame();
 }
 canvas.addEventListener('wheel',e=>{e.preventDefault();if(!activePlay())return;setZoom(zoom*(e.deltaY<0?1.12:.89));},{passive:false});
 document.querySelectorAll('[data-pan]').forEach(b=>{const d=b.dataset.pan;b.addEventListener('pointerdown',e=>{if(!activePlay())return;held.add(d);b.setPointerCapture(e.pointerId);});b.addEventListener('pointerup',()=>held.delete(d));b.addEventListener('pointercancel',()=>held.delete(d));b.addEventListener('lostpointercapture',()=>held.delete(d));});
 const direction={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'};
 document.addEventListener('keydown',e=>{
  if(creative?.key(e))return;
  if(e.code==='Escape'){
   e.preventDefault();
   if(!$('modal').hidden)closeDialog();
   else if(['leaderboard','extras','more'].includes(shell?.phase))community.back();
   else shell?.escape();
   return;
  }
  if(!activePlay()||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('select,input,textarea,[contenteditable="true"]'))return;
  if(direction[e.code]){
   e.preventDefault();
   held.add(direction[e.code]);
   return;
  }
  if(!creative?.editing&&/^Digit[0-9]$/.test(e.code))select((Number(e.code.at(-1))+9)%10);
  if(!creative?.editing&&e.code==='KeyR'&&!e.repeat)$('reset').click();
  if(!creative?.editing&&e.code==='KeyQ'&&!e.repeat)rotateDevice();
  if(e.code==='Equal'||e.code==='NumpadAdd')$('zoom-in').click();
  if(e.code==='Minus'||e.code==='NumpadSubtract')$('zoom-out').click();
  if(e.code==='Home'){e.preventDefault();$('overview').click();}
 });document.addEventListener('keyup',e=>held.delete(direction[e.code]));window.addEventListener('blur',()=>{held.clear();gameGestures?.cancel();if(shell?.running)shell.pause();});document.addEventListener('visibilitychange',()=>{held.clear();gameGestures?.cancel();if(document.hidden){audio.stop();if(shell?.running)shell.pause();}else{redrawRequested=true;wake();}syncAudio();});
 shell=new GameShell({progress,options,images,assets:MC_ASSETS,getName:id=>library.get(id)?.name||LEVELS[id]?.name||'方块水路',getMap:id=>library.get(id)||mapFromWorld(new BathWorld(id)),callbacks:{creative:()=>openCreative(),canCreate:()=>!!extraOptions.creativeMode,creativeUnlocked:()=>!!platform.access.creativeMode,creativeLocked:()=>community.open('extras'),start:id=>{if(id>=0&&creative)creative.trial=false;load(id);if(creative?.trial){configureExtras(world,DEFAULT_EXTRAS);rebuildHotbar();hud();$('level-title').textContent=(testingRun?'测试 · ':'')+'自制关卡 · '+activeCustomMap.name;}},community:page=>community.open(page),runSteps:()=>operationSteps,resultStats,change:()=>{creative?.syncPhase();creativeGrid.visible=!!creative?.editing;held.clear();gameGestures?.cancel();outline.visible=false;$('hover-label').hidden=true;$('toast').classList.remove('show');canvas.dataset.paused=String(!activePlay());syncAudio();updateHudInsets();redrawRequested=true;wake();},help:guide,extras:openExtras,sound:()=>soundButton.onclick(),soundEnabled:()=>audio.enabled,volumes:()=>audio.getVolumes(),volume:(channel,value)=>audio.setVolume(channel,value),options:()=>{saveGameOptions(localStorage,options);applyTestingOptions();resizeRenderer();frame();if(options.hints)showOperationTip();else $('operation-tip').hidden=true;}}});
 creative=new CreativeView({shell,storage:localStorage,platform,camera:levelCamera,assets:MC_ASSETS,showWorld:showCreativeWorld,playMap:map=>{activeCustomMap=map;shell.start(-1);}});
 hudResize.observe(creative.root.querySelector('.creative-footer'));
 $('creative-return').onclick=()=>creative.resume();$('win-edit').onclick=()=>creative.resume();
 community=new CommunityView({shell,platform,progress,preferences:extraPreferences,onPreferences:()=>applyExtraPreferences(true)});
 $('next-level').onclick=()=>shell.next();$('win-retry').onclick=()=>shell.start(level);$('win-continue').onclick=()=>shell.observe();$('win-home').onclick=()=>shell.home();$('pause').onclick=()=>shell.pause();$('level-open').onclick=()=>shell.levels();$('center').onclick=center;$('zoom-in').onclick=()=>setZoom(zoom*1.2);$('zoom-out').onclick=()=>setZoom(zoom/1.2);$('overview').onclick=()=>{overviewMode=true;center();};$('reset').onclick=()=>{shell.start(level);toast('已重来：地形、水源、炸药和工具全部恢复');};$('help').onclick=guide;$('extras-button').onclick=openExtras;$('close').onclick=closeDialog;$('dismiss-tip').onclick=()=>$('operation-tip').hidden=true;
 hotbar.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.deltaX||!e.deltaY||hotbar.scrollWidth<=hotbar.clientWidth)return;
  e.preventDefault();
  hotbar.scrollLeft+=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?hotbar.clientWidth:1);
 },{passive:false});
 if(touchControls)$('control-hint').textContent='点按 / 长按操作 · 方向按钮移镜头 · 双指缩放';
 function advanceSimulation(dt){
  // Bound both catch-up debt and work per display frame. A dense custom map
  // must not accumulate seconds of synchronous work after a slow frame.
  acc=Math.min(acc+dt*playbackSpeed,1/40+.05*playbackSpeed);
  const steps=Math.min(Math.floor((acc+1e-10)*40),Math.max(4,Math.ceil(playbackSpeed*4)));
  const started=globalThis.performance?.now()??0;let completed=0;
  for(let count=0;count<steps;count++){
   if(count&&((globalThis.performance?.now()??started)-started)>=8)break;
   for(const p of world.fluidEngine.particles){p.previousX=p.x;p.previousY=p.y;}
   world.step();simulationSteps++;completed++;acc=Math.max(0,acc-1/40);
  }
  // Timers and effects follow completed physics, including when overloaded.
  // The requested speed is a target; we never enlarge the physics timestep.
  const advanced=completed/40;elapsed+=advanced;simulationTime+=advanced;
  canvas.dataset.simulationSteps=simulationSteps;canvas.dataset.simulationLimited=String(completed<steps);
  return advanced;
 }
 let last=performance.now(),nextDraw=last,acc=0,hudTime=0,lastFluidFrame=-1,fireViewTime=1,ambientTime=0,wasBurning=false;const frameSamples=[],simSamples=[],drawSamples=[];let perfTime=0,perfWallTime=0,perfSimulationTime=0;
 function animate(now){scheduled=false;canvas.dataset.paused=String(!activePlay());if(!activePlay()){syncAudio();if(redrawRequested&&!document.hidden){renderer.render(scene,camera);renderFrames++;canvas.dataset.renderFrames=renderFrames;redrawRequested=false;}return;}scheduled=true;requestAnimationFrame(animate);if(now<nextDraw-.5)return;nextDraw=Math.max(nextDraw+1000/60,now);const frameMs=now-last,dt=Math.min(.05,frameMs/1000);last=now;time+=dt;syncAudio();const simStart=performance.now();
  let simDt=0;if($('modal').hidden){let dx=(held.has('right')?1:0)-(held.has('left')?1:0),dy=(held.has('up')?1:0)-(held.has('down')?1:0);if(dx||dy){pan.x+=dx*dt*10/zoom;pan.y+=dy*dt*10/zoom;boundPan();frame();}if(!creative?.editing){simDt=advanceSimulation(dt);if(world.failed&&canvas.dataset.failed!=='true')fail();else if(world.goalReached&&!ended)finish();}}
  const events=world.events.splice(0);for(const ev of events){audio.event(ev);feedback.event(ev);duckAirflow.event(ev);if(ev.type==='steve-danger')toast(ev.cause==='lava'?'岩浆碰到史蒂夫，已倒下死亡':'毒水碰到史蒂夫，已倒下死亡');if(ev.type==='potion-pickup')toast(ev.kind==='fire_resistance'?'僵尸获得永久抗火：不怕岩浆':'僵尸获得永久跳跃：可跳5格');if(ev.type==='melt'&&ev.cause==='click')toast(ev.poison?'毒冰融化，还原毒水':'冰融化，还原清水');if(ev.type==='piston')toast(ev.extended?(ev.kind==='super_piston'?'超级活塞伸出 '+ev.stroke+' 格':'活塞伸出，推动前方方块'):'活塞缩回'+(world.circuit.devices.get(mapAt(ev.x,ev.y))?.kind==='sticky_piston'?'，尝试拉回一块方块':''));if(ev.type==='fire'&&ev.cause==='lava')toast('木板着火了！火会蔓延，旁边有水也不能防火');if(ev.type==='extinguish')toast('清水覆盖火焰，木板上的火熄灭了');if(ev.type==='duck-star'){starRating();toast('小鸭子吸水100%，变成钻石鸭！（'+world.stars+' / 3）');}if(ev.type==='lever')toast(ev.on?'拉杆已通电':'拉杆已关闭；已点燃的 TNT 不会熄灭');if(ev.type==='fuse')toast(ev.cause==='redstone'?'红石信号点燃 TNT，4 秒后爆破':ev.cause==='lava'?'岩浆引燃了 TNT！4 秒后爆破':ev.cause==='chain'?'爆炸引燃邻近 TNT，短引信连锁爆破':ev.cause==='fire'?'木板上的火引燃了 TNT！4 秒后爆破':'拉杆通电，TNT 已点燃！4 秒后爆破');if(ev.type==='explosion'){toast('轰！黑曜石和基岩挡住了爆炸');}if(ev.type==='steam'){toast('水与岩浆接触，生成了'+names[ev.material]);}}
  const simMs=performance.now()-simStart,drawStart=performance.now();if(revision!==world.revision)rebuild();if(world.anvils.cells.size||world.anvils.flying?.length)updateAnvilView();if(leverVersion!==world.leverRevision)rebuildLevers();circuitView.update(world);fireViewTime+=simDt;if(fireViewTime>=.1){if(world.fires.size||wasBurning){fireView();wasBurning=world.fires.size>0;}fireViewTime=0;}snowView.update(world,simDt,Math.min(1,acc*40));zombieView.update(world,simulationTime,Math.min(1,acc*40));potionView.update(world,simulationTime,Math.min(1,acc*40));crocView.update(world,simDt);duckView.update(world,simulationTime,camera,canvas,Math.min(1,acc*40));duckAirflow.update(simDt,world);canvas.dataset.duckWindStreaks=duckAirflow.mesh.count;canvas.dataset.duckWindActive=duckAirflow.activeDucks;canvas.dataset.duckWindPeak=duckAirflow.peak;fluidView.update(simulationTime,world,Math.min(1,acc*40),renderer);let f=0;for(const[i,t]of world.fuses){if(t%.4<.2){matrix.makeTranslation(i%mapWidth+.5,Math.floor(i/mapWidth)+.5,.02);fuseMesh.setMatrixAt(f++,matrix);}}fuseMesh.count=f;fuseMesh.instanceMatrix.needsUpdate=true;
  const fi=Math.floor(simulationTime*7);if(fi!==lastFluidFrame){for(const name of['water_still','lava_still','fire_0']){if(name==='fire_0'?!(world.fires.size||world.steveHealth.contact==='lava'||world.zombies.actors.some(z=>z.alive&&z.burning)):name==='lava_still'?!world.fluidEngine.lavaCount:!world.fluidEngine.particles.some(p=>p.kind!==1))continue;const img=images[name],frames=Math.floor(img.height/img.width),n=fi%frames,ctx=textures[name].image.getContext('2d');ctx.clearRect(0,0,img.width,img.width);ctx.drawImage(img,0,n*img.width,img.width,img.width,0,0,img.width,img.width);textures[name].needsUpdate=true;}lastFluidFrame=fi;}
  feedback.update(simDt,world,innerHeight*renderer.getPixelRatio());ambientTime+=dt;if(ambientTime>.35){ambientTime=0;audio.ambience('water',feedback.flowing>1,Math.min(.26,.07+feedback.flowing*.008),'water-flow',1);audio.ambience('fire',world.fires.size>0,.18,'burning',1.5);audio.ambience('lava',world.fluidEngine.lavaCount>0,.12,'lava-ambient',2.5);if(feedback.splashes)audio.play('splash',{volume:.13,group:'splash',cooldown:1.3,ambient:true});if(feedback.lavaPops)audio.play('lavapop',{volume:.2,group:'lava-pop',cooldown:2,ambient:true});}
  hudTime+=dt;if(hudTime>.1){hud();hudTime=0;}if(time>toastTime)$('toast').classList.remove('show');renderer.render(scene,camera);renderFrames++;canvas.dataset.renderFrames=renderFrames;redrawRequested=false;if(time>tipUntil)$('operation-tip').hidden=true;if(frameMs>0&&!document.hidden){frameSamples.push(frameMs);simSamples.push(simMs);drawSamples.push(performance.now()-drawStart);if(frameSamples.length>180){frameSamples.shift();simSamples.shift();drawSamples.shift();}}perfTime+=dt;perfWallTime+=frameMs/1000;perfSimulationTime+=simDt;if(perfTime>1&&frameSamples.length>30){const p95=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length*.95)];canvas.dataset.effectiveSpeed=(perfSimulationTime/Math.max(.001,perfWallTime)).toFixed(2);speedButton.title=Number(canvas.dataset.effectiveSpeed)<playbackSpeed*.85?'目标'+playbackSpeed+'倍 · 当前约'+canvas.dataset.effectiveSpeed+'倍，计算满载时优先保持操作响应':'切换游戏倍速';canvas.dataset.frameP95=p95(frameSamples).toFixed(2);canvas.dataset.simP95=p95(simSamples).toFixed(2);canvas.dataset.drawP95=p95(drawSamples).toFixed(2);canvas.dataset.longFrames=frameSamples.filter(n=>n>50).length;canvas.dataset.build='4.20.0-fire-frost';canvas.dataset.effectParticles=feedback.pool.count;canvas.dataset.drawCalls=renderer.info.render.calls;canvas.dataset.audioLoaded=audio.buffers.size;canvas.dataset.audioPlayed=audio.played;canvas.dataset.audioFailed=audio.failed;canvas.dataset.audioVoices=audio.active.size;canvas.dataset.burningWood=world.fires.size;canvas.dataset.pixelRatio=renderer.getPixelRatio().toFixed(2);canvas.dataset.surfaceHz=(1000/(frameSamples.reduce((a,b)=>a+b,0)/frameSamples.length)).toFixed(1);perfTime=perfWallTime=perfSimulationTime=0;}
 }
 window.addEventListener('resize',()=>{resizeRenderer();updateHudInsets();frame();});try{const params=new URLSearchParams(location.hash.slice(1));if(params.has('trial')){activeCustomMap=await decodeLevelCode(params.get('trial'));}}catch(e){toast('试运行地图无效：'+e.message);}await toyStartup;extraOptions=allowedExtras(extraPreferences,platform.access);load(activeCustomMap?-1:progress.recommended());frame();if(activeCustomMap)shell.enterTrial();else shell.home();$('loading').hidden=true;wake();
})().catch(error=>{
 console.error(error);
 const loading=document.getElementById('loading'),title=document.createElement('strong'),detail=document.createElement('p');
 title.textContent='游戏未能启动';detail.textContent=error?.message||String(error);
 detail.style.cssText='max-width:85vw;white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;color:#f3d9c6';
 loading.hidden=false;loading.dataset.startupError=detail.textContent;loading.replaceChildren(title,detail);
});



