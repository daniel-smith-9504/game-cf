const crewAssets={"module":"./crew-sim-017577e46d16.js","integrity":"sha256-AXV35G0WM4Ka74dPd4tCXHyvNTZib7JxuJ0VB/K0bqw=","scripts":["assets/emberwake-skills-fc2d9ed2d729.js","assets/emberwake-terrain-f0231d5fcc27.js","assets/emberwake-racer-bd294fd5795c.js","assets/emberwake-launches-ca1195535fef.js","assets/emberwake-dorsal-blade-7ef966efaefe.js","assets/emberwake-flame-rig-cb830bf8e881.js","assets/emberwake-ship-art-c1884b6d9b95.js","assets/emberwake-impact-tuning-1997c56a8798.js","assets/emberwake-damage-8d099b6bbd52.js","assets/emberwake-saw-work-e58c41224fbb.js","assets/emberwake-fuel-dc06c8e1e204.js","assets/emberwake-bio-bb47a4bfc437.js","assets/emberwake-utility-boat-skills-c2169b325341.js"],"policy":"assets/emberwake-ranked-policy-71396046a488.js"};
// Each Worker has its own global objects. Install before loading the game module.
(function () {
  // Some embedded browsers support modules and top-level await, but lack
  // these methods used by hull construction, input and cloud synchronization.
  function at(index) {
    const n = Math.trunc(index) || 0;
    const i = n < 0 ? this.length + n : n;
    return i < 0 || i >= this.length ? undefined : this[i];
  }
  for (const proto of [Array.prototype, String.prototype]) {
    if (!proto.at) Object.defineProperty(proto, 'at', {value: at, writable: true, configurable: true});
  }
  if (!Object.hasOwn) Object.defineProperty(Object, 'hasOwn', {
    value: (obj, key) => Object.prototype.hasOwnProperty.call(obj, key), writable: true, configurable: true
  });

  // Chromium 88 supports dynamic imports but rejects top-level await. Only
  // after a parse failure, run the identical packaged module in an async scope.
  // Blob modules have no relative base, so keep the real build and engine URLs.
  self.emberwakeAsyncModule=async function(path,integrity){
    const url=new URL(path,self.location.href);
    if(url.origin!==self.location.origin||!/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity))
      throw Error('Invalid Toy module');
    const response=await fetch(url.href,{integrity,mode:'same-origin',redirect:'error',cache:'force-cache'});
    if(!response.ok)throw Error('Toy module unavailable');
    const source=(await response.text())
      .replace(/\bimport\.meta\.url\b/g,()=>JSON.stringify(url.href))
      .replace(/import\('(\.\/assets\/three\.module\.js(?:\?retry=1)?)'\)/g,
        (_,file)=>'import('+JSON.stringify(new URL(file,url).href)+')');
    const blob=URL.createObjectURL(new Blob(['export default (async()=>{',source,'\n})();'],{type:'text/javascript'}));
    try{return await (await import(blob)).default;}
    finally{URL.revokeObjectURL(blob);}
  };
})();

// Only shared initializers still need these inert controls. Nothing is copied
// from index.html and neither Three nor the support scripts see a fake DOM.
function crewSurface(){
  const noop=()=>{};
  class Element {
    constructor(tag='div'){
      this.tagName=tag.toUpperCase();
      this.dataset={};
      this.style={setProperty:noop,removeProperty:noop,getPropertyValue:()=>''};
      this.classList={add:noop,remove:noop,toggle:noop,contains:()=>false};
      this.attributes=new Map();
      this.children=[];
      this.selectors=new Map();
      this.clientWidth=this.offsetWidth=this.width=800;
      this.clientHeight=this.offsetHeight=this.height=450;
      this.textContent=this.innerHTML=this.value='';
      this.hidden=false;
    }
    get childNodes(){return this.children;}
    get firstChild(){return this.children[0]??null;}
    get firstElementChild(){return this.children[0]??this.querySelector(':first-child');}
    get lastElementChild(){return this.children.at(-1)??this.firstElementChild;}
    getAttribute(name){return this.attributes.get(name)??null;}
    setAttribute(name,value){this.attributes.set(name,String(value));}
    removeAttribute(name){this.attributes.delete(name);}
    hasAttribute(name){return this.attributes.has(name);}
    toggleAttribute(name,force=!this.hasAttribute(name)){
      if(force)this.setAttribute(name,'');
      else this.removeAttribute(name);
      return force;
    }
    querySelector(selector){
      if(!this.selectors.has(selector))this.selectors.set(selector,new Element());
      return this.selectors.get(selector);
    }
    querySelectorAll(){return [];}
    appendChild(child){this.append(child);return child;}
    append(...children){this.children.push(...children);}
    prepend(...children){this.children.unshift(...children);}
    replaceChildren(...children){this.children=children;}
    cloneNode(){return new Element(this.tagName);}
    getBoundingClientRect(){
      return {x:0,y:0,top:0,left:0,right:this.clientWidth,bottom:this.clientHeight,
        width:this.clientWidth,height:this.clientHeight};
    }
    getContext(type){
      if(!this.canvas)this.canvas=new OffscreenCanvas(this.width,this.height);
      return this.canvas.getContext(type);
    }
    addEventListener(){}
    removeEventListener(){}
    insertAdjacentHTML(){}
    before(){}
    after(){}
    replaceWith(){}
    scrollIntoView(){}
    focus(){}
    blur(){}
    click(){}
    matches(){return false;}
    remove(){}
    showModal(){}
    close(){}
  }
  const nodes=Object.create(null);
  const control=id=>nodes[id]??=Object.assign(new Element(),{id});
  const ui=new Proxy(nodes,{get:(target,key)=>typeof key==='string'?control(key):target[key]});
  const observer=class{observe(){} unobserve(){} disconnect(){}};
  const body=new Element('body');
  const root=new Element('html');
  function createElement(tag){
    if(tag!=='canvas')return new Element(tag);
    const canvas=new OffscreenCanvas(1,1);
    canvas.style={};
    return canvas;
  }
  const document={
    body,documentElement:root,head:new Element('head'),hasFocus:()=>!document.hidden,
    get hidden(){return self.emberwakeCrewWorker.hidden;},
    addEventListener:noop,removeEventListener:noop,
    createElement,createElementNS:(_namespace,tag)=>createElement(tag),
    getElementById:control,
    querySelectorAll:()=>[],
    querySelector:selector=>/^#[\w-]+$/.test(selector)?control(selector.slice(1)):body.querySelector(selector),
    createDocumentFragment:()=>new Element('fragment'),
  };
  // In an iframe these two names are provided by classic script bindings
  // (not necessarily properties on window). Supply them only in the Worker.
  self.emberwakeViewport={automaticTouchView:{matches:false,addEventListener:noop},readMode:()=> 'auto',
    layout:()=>({gameWidth:800,gameHeight:450,turned:false,viewScale:1})};
  self.emberAudio={muted:true,volume:0,play:noop,sustain:noop,updateBattle:noop,resetBattle:noop,creature:noop,
    salvage:noop,stopCinema:noop,stopSlot:noop,warmSlot:noop,setMuted:noop,setVolume:noop,unlock:noop};
  return {
    ui,document,frameElement:null,innerWidth:800,innerHeight:450,devicePixelRatio:1,
    ResizeObserver:observer,MutationObserver:observer,
    matchMedia:()=>({matches:false,addEventListener:noop,removeEventListener:noop}),
    getComputedStyle:()=>({}),
  };
}

// The document provides only the lease and visibility. Paths are generated from
// the same submission ZIP as the game, independently of messages from the room.
self.addEventListener('message',async ({data})=>{
  if(data?.kind!=='crew-init')return;
  const {lease,ranked,hidden,perf,pace}=data;
  self.emberwakeCrewWorker={lease,ranked,hidden,perf,pace,timing:data.timing===true};
  const stage=(value,asset,type)=>self.postMessage({kind:'team-crew-startup',lease,stage:value,asset,type});
  stage('document');
  try{
    // Legacy support scripts export their APIs on window.
    self.window=self;
    self.emberwakeCrewSurface=crewSurface();
    for(const file of crewAssets.scripts){
      try{importScripts(file);}
      catch(error){stage('script_error','support_script',error?.name);return;}
    }
    if(ranked&&crewAssets.policy)try{importScripts(crewAssets.policy);}catch{}
    stage('module');
    try{await import(crewAssets.module);}
    catch(error){
      if(self.emberwakeCrewBegan||error?.name!=='SyntaxError')throw error;
      await self.emberwakeAsyncModule(crewAssets.module,crewAssets.integrity);
    }
  }catch(error){
    const missing=error?.name==='TypeError'&&
      /dynamically imported module/i.test(error.message);
    stage(missing?'script_error':'runtime_error','simulation_module',error?.name);
  }
},{once:true});
