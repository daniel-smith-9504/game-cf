(()=>{var Xo="shanhai-devour.render.v1",Is=0,Ar=0;try{let i=JSON.parse(localStorage.getItem(Xo));(i==null?void 0:i.until)>Date.now()&&[1,2].includes(i.level)&&(Is=i.level)}catch{}var qn={get level(){return Is},reset(){Ar=0},set(i){Ar=0,Is=i;try{i?localStorage.setItem(Xo,JSON.stringify({level:Is,until:Date.now()+864e5})):localStorage.removeItem(Xo)}catch{}},sample(i){return Is===2||!(i>0)||(Ar=Math.max(0,Ar+(i>=100?4:i>=45?1:-2)),Ar<12)?!1:(this.set(Is+1),!0)}};var dd=[{bpm:86,root:50,bass:[0,-5,-3,-7,0,-5,2,-5],lead:[12,16,19,0,21,19,16,0,14,0,16,14,12,9,0,0,9,12,14,16,0,14,12,0,7,9,12,0,9,0,7,0,12,0,16,19,24,21,19,0,16,14,12,14,0,16,0,0,19,21,19,16,14,0,9,0,7,9,14,0,12,0,0,0]},{bpm:110,root:45,bass:[0,0,-2,-5,3,0,-5,-2],lead:[12,0,12,15,19,0,17,15,12,0,7,10,12,0,0,7,10,12,15,0,17,15,12,10,7,0,10,12,0,7,5,0,15,0,19,22,24,0,22,19,17,15,12,0,15,0,10,0,7,10,12,0,17,0,15,12,10,0,7,0,10,12,0,0]},{bpm:70,root:48,bass:[0,-3,-5,-7,-3,0,2,-5],lead:[19,0,0,16,21,0,19,0,24,0,0,0,21,0,16,0,14,0,19,0,16,0,0,0,12,0,0,9,14,0,0,0,21,0,24,0,28,0,26,0,24,0,0,19,21,0,16,0,14,0,16,0,19,0,0,0,9,0,14,0,12,0,0,0]}],da=i=>440*2**((i-69)/12);function Hh(i,t){let e,n,s,r,a=0,o=0,l=-1,c=-1,h;function d(S,v,m,A,C,R="sine",U=1,b=.012){let y=e.createOscillator(),L=e.createGain();y.type=R,y.frequency.setValueAtTime(m,v),U!==1&&y.frequency.exponentialRampToValueAtTime(m*U,v+A),L.gain.setValueAtTime(1e-5,v),L.gain.linearRampToValueAtTime(C,v+b),L.gain.exponentialRampToValueAtTime(1e-5,v+A),y.connect(L),L.connect(S),y.start(v),y.stop(v+A+.01)}function f(S,v,m,A,C){let R=e.createBufferSource(),U=e.createBiquadFilter(),b=e.createGain();R.buffer=r,U.type="bandpass",U.frequency.setValueAtTime(A,v),U.frequency.exponentialRampToValueAtTime(A*.18,v+m),b.gain.setValueAtTime(1e-4,v),b.gain.linearRampToValueAtTime(C,v+m*.18),b.gain.exponentialRampToValueAtTime(1e-4,v+m),R.connect(U),U.connect(b),b.connect(S),R.start(v),R.stop(v+m)}function p(){if(!e)return;let{stage:S,quiet:v}=t(),m=S<4?0:S<8?1:2,A=e.currentTime;if(m!==l&&(l=m,o=0,a=A+.03),n.gain.setTargetAtTime(i.music?v?.19:.65:0,A,.06),s.gain.setTargetAtTime(i.sound?.85:0,A,.012),document.hidden||!i.music||e.state!=="running")return;let{bpm:C,root:R,bass:U,lead:b}=dd[m],y=30/C;for(a<A&&(a=A+.025);a<A+.32;){let L=o%64,H=Math.floor(L/8),z=R+U[H],E=L%8;if(!E){d(n,a,da(z-12),y*9,.118,"sine",1,.12);for(let I of[0,7,12])d(n,a,da(z+I),y*10,m===2?.048:.031,"sine",1,.46)}if(E%2===0){let I=da(z+[0,7,12,7][E/2]);d(n,a,I,.85,.042,"triangle"),(m===1||!E)&&d(n,a,124,.31,m===1?.104:.056,"sine",.39)}if(m===1&&E%4===2&&f(n,a,.15,2600,.09),b[L]){let I=da(R+b[L]),w=m===2?2.6:b[(L+1)%64]?.68:1.28;d(n,a,I,w,.082,"sine",1.001,.018),d(n,a,I*(m===2?3.002:2.003),.37,.021),d(n,a+y*1.5,I,w,.018)}a+=y,o++}}function _(){if(!(document.hidden||!i.music&&!i.sound))try{if(!e){e=new(window.AudioContext||window.webkitAudioContext),n=e.createGain(),s=e.createGain(),n.connect(e.destination),s.connect(e.destination),r=e.createBuffer(1,e.sampleRate,e.sampleRate);let S=r.getChannelData(0);for(let v=0;v<S.length;v++)S[v]=Math.random()*2-1;h=setInterval(p,110)}e.state!=="running"&&e.resume().then(p).catch(()=>{}),p()}catch{}}function x(S,v=.22,m=0,A=1.5){e&&i.sound&&d(s,e.currentTime+m,S,v,.076,"sine",A)}function g(S,v=0){if(!e||!i.sound)return;let m=e.currentTime;if(S==="eat"){if(m-c<.076)return;c=m,x(232+v*29,.165,0,2.1),x(138,.18,.044,.58)}else S==="dash"?(f(s,m,.52,4100,.25),x(155,.31,0,3)):S==="bump"?(f(s,m,.31,1100,.31),x(169,.39,0,.24),x(844,.27,.17,.87)):S==="talent"?(x(493,.35,0,1.01),x(740,.48,.072,1.01)):S==="end"?(f(s,m,.94,2700,.22),x(130,3.6,0,.28)):S==="choice"?(x(523,.32,0,1),x(784,.45,.114,1)):S==="click"&&d(s,m,744,.08,.036,"triangle",.68)}function u(){e&&(document.hidden?(clearInterval(h),h=null,e.suspend().catch(()=>{})):(h||(h=setInterval(p,110)),_()))}return document.addEventListener("visibilitychange",u),document.addEventListener("pointerdown",_,!0),document.addEventListener("keydown",_,!0),{unlock:_,sync:p,play:g,tone:x}}var pa="BV1diUfzYEMB",pd="3706971379206933",Ps=/^BV1[0-9A-Za-z]{9}$/.test(pa),wn=i=>document.getElementById(i),Wh=()=>{var i;return window.toy||((i=window.Toy)==null?void 0:i.toy)};async function Gh(i,t){let e,n=Wh();if(typeof(n==null?void 0:n[i])!="function")throw new Error("\u8BF7\u4ECE B \u7AD9 Toy \u6253\u5F00\u540E\u91CD\u8BD5");try{return await Promise.race([t?n[i](t):n[i](),new Promise((s,r)=>{e=setTimeout(()=>r(new Error("\u9A8C\u8BC1\u8D85\u65F6")),6500)})])}finally{clearTimeout(e)}}function Xh({pause:i,backHome:t,resume:e,onUnlock:n,disabled:s=!1}){let r=wn("support-veil"),a=wn("visit-author"),o=wn("visit-video"),l=wn("support-check"),c=wn("support-back"),h=m=>{wn("support-status").textContent=m},d=!1,f=0,p=0,_=s;Ps?(wn("video-note").textContent="\u524D\u5F80\u89C6\u9891\u9875\u957F\u6309\u70B9\u8D5E\u5B8C\u6210\u4E09\u8FDE",o.disabled=!1,o.textContent="\u53BB\u4E09\u8FDE"):(wn("video-note").textContent="\u5BA3\u4F20\u89C6\u9891\u5373\u5C06\u4E0A\u7EBF",o.disabled=!0,o.textContent="\u5F85\u4E0A\u7EBF");function x(m=!1){if(++f,clearTimeout(p),r.hidden=!0,m){e(),n==null||n();return}d&&!_?t():e()}async function g(){var N,D;let m=++f;l.disabled=!0,h("\u6B63\u5728\u6838\u5BF9 B \u7AD9\u4E92\u52A8\u72B6\u6001\u2026");let[A,C]=await Promise.allSettled([Gh("getAuthorRelation"),Ps?Gh("getVideoUserActions",{videos:[{bvid:pa}]}):Promise.resolve(null)]);if(r.hidden||f!==m)return;l.disabled=!1;let R=((N=A.value)==null?void 0:N.status)==="ok"?A.value.data:null,U=(R==null?void 0:R.isAuthor)===!0,b=(R==null?void 0:R.isFollowing)===!0,y=(D=C.value)==null?void 0:D.items,L=Array.isArray(y)&&y.find(X=>(X==null?void 0:X.bvid)===pa&&X.status==="ok"),H=typeof(L==null?void 0:L.liked)=="boolean"&&typeof L.favorited=="boolean"&&Number.isInteger(L.coinCount)&&L.coinCount>=0,z=H?(L.liked?1:0)+(L.coinCount>=1?1:0)+(L.favorited?1:0):0,E=Ps&&z>=2;a.textContent=U?"\u4F5C\u8005\u672C\u4EBA":b?"\u5DF2\u5173\u6CE8 \u2713":"\u53BB\u5173\u6CE8";let I=wn("home-follow");if(I&&(I.textContent=U?"\u4F5C\u8005\u672C\u4EBA":b?"\u5DF2\u5173\u6CE8 \u2713":"+ \u5173\u6CE8"),Ps&&(o.textContent=E?"\u5DF2\u4E09\u8FDE \u2713":"\u53BB\u4E09\u8FDE"),U||b&&E){_=!0,h(U?"\u5DF2\u786E\u8BA4\u4F5C\u8005\u8EAB\u4EFD\uFF0C\u611F\u8C22\u652F\u6301\uFF01":"\u5173\u6CE8\u4E0E\u4E09\u8FDE\u9A8C\u8BC1\u901A\u8FC7\uFF0C\u611F\u8C22\u652F\u6301\uFF01"),d&&x(!0);return}let w=A.reason||C.reason;(w==null?void 0:w.code)===-101||(w==null?void 0:w.type)==="not_logged_in"?h("\u8BF7\u5148\u767B\u5F55 B \u7AD9\uFF0C\u518D\u91CD\u65B0\u9A8C\u8BC1\u3002"):(w==null?void 0:w.code)===307044?h("\u9A8C\u8BC1\u6B21\u6570\u8FC7\u591A\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"):(w==null?void 0:w.message)==="\u8BF7\u4ECE B \u7AD9 Toy \u6253\u5F00\u540E\u91CD\u8BD5"?h("\u8BF7\u4ECE B \u7AD9 Toy \u6253\u5F00\u540E\u518D\u9A8C\u8BC1\u89E3\u9501\u3002"):(w==null?void 0:w.message)==="\u9A8C\u8BC1\u8D85\u65F6"?h("\u9A8C\u8BC1\u8D85\u65F6\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002"):typeof(R==null?void 0:R.isFollowing)!="boolean"?h("\u6682\u65F6\u65E0\u6CD5\u786E\u8BA4\u5173\u6CE8\u72B6\u6001\uFF0C\u8BF7\u5728 B \u7AD9\u767B\u5F55\u540E\u91CD\u8BD5\u3002"):h(Ps?H?!b&&E?"\u89C6\u9891\u4E09\u8FDE\u5DF2\u786E\u8BA4\uFF0C\u8FD8\u9700\u5173\u6CE8\u4F5C\u8005\u3002":b&&!E?"\u5DF2\u5173\u6CE8\u4F5C\u8005\uFF0C\u8FD8\u9700\u7ED9\u89C6\u9891\u4E00\u952E\u4E09\u8FDE\u3002":"\u8BF7\u5173\u6CE8\u4F5C\u8005\uFF0C\u5E76\u7ED9\u89C6\u9891\u4E00\u952E\u4E09\u8FDE\u3002":"\u6682\u65F6\u67E5\u4E0D\u5230\u89C6\u9891\u4E92\u52A8\u72B6\u6001\uFF0C\u8BF7\u7A0D\u540E\u91CD\u8BD5\u3002":(b?"\u5DF2\u5173\u6CE8\u4F5C\u8005\u3002":"\u8BF7\u5148\u5173\u6CE8\u4F5C\u8005\u3002")+"\u5BA3\u4F20\u89C6\u9891\u4E0A\u7EBF\u540E\u5373\u53EF\u5B8C\u6210\u4E00\u952E\u4E09\u8FDE\u89E3\u9501\uFF01")}function u(m=!1){if(!r.hidden)return;d=m;let A=i();wn("support-title").textContent=m?"\u89E3\u9501\u4E0B\u4E00\u73AF\u5C71\u6D77":"\u652F\u6301\u4F5C\u8005",wn("support-desc").textContent=m?(A?"\u8FDB\u5EA6\u5DF2\u81EA\u52A8\u4FDD\u5B58\uFF01":"\u672C\u673A\u4FDD\u5B58\u5931\u8D25\uFF0C\u8BF7\u52FF\u5173\u95ED\u9875\u9762\u3002")+"\u5173\u6CE8\u4F5C\u8005\u5E76\u7ED9\u89C6\u9891\u4E00\u952E\u4E09\u8FDE\uFF0C\u5373\u53EF\u7A7F\u8FC7\u91D1\u73AF\u8E0F\u5165\u82CD\u72FC\u6797\uFF0C\u7EE7\u7EED\u541E\u566C\u8FDB\u5316\u5230\u661F\u7A7A\uFF01":"\u559C\u6B22\u8FD9\u6B3E\u6E38\u620F\u7684\u8BDD\uFF0C\u6B22\u8FCE\u5173\u6CE8\u4F5C\u8005\u5E76\u7ED9\u89C6\u9891\u4E00\u952E\u4E09\u8FDE\u652F\u6301\u4E00\u4E0B\uFF01",c.textContent=m?"\u8FD4\u56DE\u9996\u9875":"\u8FD4\u56DE",r.hidden=!1,g()}function S(m,A){let C=()=>h(m==="space"?"\u8BF7\u5728 B \u7AD9\u641C\u7D22\u300CAI\u7F16\u7A0B\u5927\u72EE\u5B50\u300D\u5E76\u5173\u6CE8\u3002":"\u8BF7\u5728 B \u7AD9\u641C\u7D22 "+A+"\uFF0C\u957F\u6309\u70B9\u8D5E\u5B8C\u6210\u4E00\u952E\u4E09\u8FDE\u3002");try{Promise.resolve(Wh().navigate({type:m,id:A})).then(R=>{R!=null&&R.status&&R.status!=="ok"&&C()},C)}catch{C()}}a.onclick=()=>S("space",pd),o.onclick=()=>{Ps&&S("video",pa)},wn("support-close").onclick=c.onclick=()=>x(!1),l.onclick=g;function v(){r.hidden||document.hidden||(clearTimeout(p),p=setTimeout(()=>{r.hidden||g()},350))}return document.addEventListener("visibilitychange",v),window.addEventListener("focus",v),{get unlocked(){return _},get visible(){return!r.hidden},needsGate:m=>!_&&m>=1,open:u,close:()=>x(!1),verify:g}}/**
 * @license
 * Copyright 2010-2024 Three.js Authors
 * SPDX-License-Identifier: MIT
 */var Vc="170";var md=0,qh=1,gd=2;var Qu=1,_d=2,ui=3,zi=0,an=1,rn=2,Oi=0,Ys=1,Or=2,Yh=3,Zh=4,xd=5,rs=100,vd=101,yd=102,Md=103,bd=104,Sd=200,wd=201,Td=202,Ed=203,wl=204,Tl=205,Ad=206,Cd=207,Rd=208,Id=209,Pd=210,Ld=211,Dd=212,Ud=213,Nd=214,El=0,Al=1,Cl=2,Ks=3,Rl=4,Il=5,Pl=6,Ll=7,go=0,Fd=1,Od=2,Bi=0,Bd=1,zd=2,kd=3,Vd=4,Hd=5,Gd=6,Wd=7;var tf=300,js=301,Qs=302,Dl=303,Ul=304,_o=306,Nl=1e3,ls=1001,Fl=1002,Bn=1003,Xd=1004;var ma=1005;var Zn=1006,qo=1007;var cs=1008;var _i=1009,ef=1010,nf=1011,Br=1012,Hc=1013,hs=1014,di=1015,Xr=1016,Gc=1017,Wc=1018,tr=1020,sf=35902,rf=1021,af=1022,On=1023,of=1024,lf=1025,Zs=1026,er=1027,cf=1028,Xc=1029,hf=1030,qc=1031;var Yc=1033,Va=33776,Ha=33777,Ga=33778,Wa=33779,Ol=35840,Bl=35841,zl=35842,kl=35843,Vl=36196,Hl=37492,Gl=37496,Wl=37808,Xl=37809,ql=37810,Yl=37811,Zl=37812,Jl=37813,$l=37814,Kl=37815,jl=37816,Ql=37817,tc=37818,ec=37819,nc=37820,ic=37821,Xa=36492,sc=36494,rc=36495,uf=36283,ac=36284,oc=36285,lc=36286;var qa=2300,cc=2301,Yo=2302,Jh=2400,$h=2401,Kh=2402;var qd=3200,Yd=3201;var Zc=0,Zd=1,Fi="",En="srgb",lr="srgb-linear",xo="linear",re="srgb";var Ls=7680;var jh=519,Jd=512,$d=513,Kd=514,ff=515,jd=516,Qd=517,tp=518,ep=519,Qh=35044;var tu="300 es",pi=2e3,Ya=2001,ki=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;let n=this._listeners;return n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;let n=this._listeners[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t);t.target=null}}},Ge=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Zo=Math.PI/180,hc=180/Math.PI;function qr(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(Ge[i&255]+Ge[i>>8&255]+Ge[i>>16&255]+Ge[i>>24&255]+"-"+Ge[t&255]+Ge[t>>8&255]+"-"+Ge[t>>16&15|64]+Ge[t>>24&255]+"-"+Ge[e&63|128]+Ge[e>>8&255]+"-"+Ge[e>>16&255]+Ge[e>>24&255]+Ge[n&255]+Ge[n>>8&255]+Ge[n>>16&255]+Ge[n>>24&255]).toLowerCase()}function sn(i,t,e){return Math.max(t,Math.min(e,i))}function np(i,t){return(i%t+t)%t}function Jo(i,t,e){return(1-e)*i+e*t}function Cr(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function nn(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var jt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(sn(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,a=this.y-t.y;return this.x=r*n-a*s+t.x,this.y=r*s+a*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ft=class i{constructor(t,e,n,s,r,a,o,l,c){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,l,c)}set(t,e,n,s,r,a,o,l,c){let h=this.elements;return h[0]=t,h[1]=s,h[2]=o,h[3]=e,h[4]=r,h[5]=l,h[6]=n,h[7]=a,h[8]=c,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[3],l=n[6],c=n[1],h=n[4],d=n[7],f=n[2],p=n[5],_=n[8],x=s[0],g=s[3],u=s[6],S=s[1],v=s[4],m=s[7],A=s[2],C=s[5],R=s[8];return r[0]=a*x+o*S+l*A,r[3]=a*g+o*v+l*C,r[6]=a*u+o*m+l*R,r[1]=c*x+h*S+d*A,r[4]=c*g+h*v+d*C,r[7]=c*u+h*m+d*R,r[2]=f*x+p*S+_*A,r[5]=f*g+p*v+_*C,r[8]=f*u+p*m+_*R,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8];return e*a*h-e*o*c-n*r*h+n*o*l+s*r*c-s*a*l}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],d=h*a-o*c,f=o*l-h*r,p=c*r-a*l,_=e*d+n*f+s*p;if(_===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/_;return t[0]=d*x,t[1]=(s*c-h*n)*x,t[2]=(o*n-s*a)*x,t[3]=f*x,t[4]=(h*e-s*l)*x,t[5]=(s*r-o*e)*x,t[6]=p*x,t[7]=(n*l-c*e)*x,t[8]=(a*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,a,o){let l=Math.cos(r),c=Math.sin(r);return this.set(n*l,n*c,-n*(l*a+c*o)+a+t,-s*c,s*l,-s*(-c*a+l*o)+o+e,0,0,1),this}scale(t,e){return this.premultiply($o.makeScale(t,e)),this}rotate(t){return this.premultiply($o.makeRotation(-t)),this}translate(t,e){return this.premultiply($o.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},$o=new Ft;function df(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function Za(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function ip(){let i=Za("canvas");return i.style.display="block",i}var eu={};function Ur(i){i in eu||(eu[i]=!0,console.warn(i))}function sp(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}function rp(i){let t=i.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function ap(i){let t=i.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}var $t={enabled:!0,workingColorSpace:lr,spaces:{},convert:function(i,t,e){return this.enabled===!1||t===e||!t||!e||(this.spaces[t].transfer===re&&(i.r=gi(i.r),i.g=gi(i.g),i.b=gi(i.b)),this.spaces[t].primaries!==this.spaces[e].primaries&&(i.applyMatrix3(this.spaces[t].toXYZ),i.applyMatrix3(this.spaces[e].fromXYZ)),this.spaces[e].transfer===re&&(i.r=Js(i.r),i.g=Js(i.g),i.b=Js(i.b))),i},fromWorkingColorSpace:function(i,t){return this.convert(i,this.workingColorSpace,t)},toWorkingColorSpace:function(i,t){return this.convert(i,t,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Fi?xo:this.spaces[i].transfer},getLuminanceCoefficients:function(i,t=this.workingColorSpace){return i.fromArray(this.spaces[t].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,t,e){return i.copy(this.spaces[t].toXYZ).multiply(this.spaces[e].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}};function gi(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Js(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var nu=[.64,.33,.3,.6,.15,.06],iu=[.2126,.7152,.0722],su=[.3127,.329],ru=new Ft().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),au=new Ft().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);$t.define({[lr]:{primaries:nu,whitePoint:su,transfer:xo,toXYZ:ru,fromXYZ:au,luminanceCoefficients:iu,workingColorSpaceConfig:{unpackColorSpace:En},outputColorSpaceConfig:{drawingBufferColorSpace:En}},[En]:{primaries:nu,whitePoint:su,transfer:re,toXYZ:ru,fromXYZ:au,luminanceCoefficients:iu,outputColorSpaceConfig:{drawingBufferColorSpace:En}}});var Ds,uc=class{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement=="undefined")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{Ds===void 0&&(Ds=Za("canvas")),Ds.width=t.width,Ds.height=t.height;let n=Ds.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),e=Ds}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement!="undefined"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&t instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&t instanceof ImageBitmap){let e=Za("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let a=0;a<r.length;a++)r[a]=gi(r[a]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(gi(e[n]/255)*255):e[n]=gi(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},op=0,Ja=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:op++}),this.uuid=qr(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let a=0,o=s.length;a<o;a++)s[a].isDataTexture?r.push(Ko(s[a].image)):r.push(Ko(s[a]))}else r=Ko(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function Ko(i){return typeof HTMLImageElement!="undefined"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&i instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&i instanceof ImageBitmap?uc.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var lp=0,xn=class i extends ki{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=ls,s=ls,r=Zn,a=cs,o=On,l=_i,c=i.DEFAULT_ANISOTROPY,h=Fi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:lp++}),this.uuid=qr(),this.name="",this.source=new Ja(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=a,this.anisotropy=c,this.format=o,this.internalFormat=null,this.type=l,this.offset=new jt(0,0),this.repeat=new jt(1,1),this.center=new jt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Ft,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==tf)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Nl:t.x=t.x-Math.floor(t.x);break;case ls:t.x=t.x<0?0:1;break;case Fl:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Nl:t.y=t.y-Math.floor(t.y);break;case ls:t.y=t.y<0?0:1;break;case Fl:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};xn.DEFAULT_IMAGE=null;xn.DEFAULT_MAPPING=tf;xn.DEFAULT_ANISOTROPY=1;var be=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,a=t.elements;return this.x=a[0]*e+a[4]*n+a[8]*s+a[12]*r,this.y=a[1]*e+a[5]*n+a[9]*s+a[13]*r,this.z=a[2]*e+a[6]*n+a[10]*s+a[14]*r,this.w=a[3]*e+a[7]*n+a[11]*s+a[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,l=t.elements,c=l[0],h=l[4],d=l[8],f=l[1],p=l[5],_=l[9],x=l[2],g=l[6],u=l[10];if(Math.abs(h-f)<.01&&Math.abs(d-x)<.01&&Math.abs(_-g)<.01){if(Math.abs(h+f)<.1&&Math.abs(d+x)<.1&&Math.abs(_+g)<.1&&Math.abs(c+p+u-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let v=(c+1)/2,m=(p+1)/2,A=(u+1)/2,C=(h+f)/4,R=(d+x)/4,U=(_+g)/4;return v>m&&v>A?v<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(v),s=C/n,r=R/n):m>A?m<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(m),n=C/s,r=U/s):A<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(A),n=R/r,s=U/r),this.set(n,s,r,e),this}let S=Math.sqrt((g-_)*(g-_)+(d-x)*(d-x)+(f-h)*(f-h));return Math.abs(S)<.001&&(S=1),this.x=(g-_)/S,this.y=(d-x)/S,this.z=(f-h)/S,this.w=Math.acos((c+p+u-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},fc=class extends ki{constructor(t=1,e=1,n={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new be(0,0,t,e),this.scissorTest=!1,this.viewport=new be(0,0,t,e);let s={width:t,height:e,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:Zn,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);let r=new xn(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];let a=n.count;for(let o=0;o<a;o++)this.textures[o]=r.clone(),this.textures[o].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let n=0,s=t.textures.length;n<s;n++)this.textures[n]=t.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;let e=Object.assign({},t.texture.image);return this.texture.source=new Ja(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},xi=class extends fc{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},$a=class extends xn{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Bn,this.minFilter=Bn,this.wrapR=ls,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var dc=class extends xn{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=Bn,this.minFilter=Bn,this.wrapR=ls,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var Jn=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,a,o){let l=n[s+0],c=n[s+1],h=n[s+2],d=n[s+3],f=r[a+0],p=r[a+1],_=r[a+2],x=r[a+3];if(o===0){t[e+0]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d;return}if(o===1){t[e+0]=f,t[e+1]=p,t[e+2]=_,t[e+3]=x;return}if(d!==x||l!==f||c!==p||h!==_){let g=1-o,u=l*f+c*p+h*_+d*x,S=u>=0?1:-1,v=1-u*u;if(v>Number.EPSILON){let A=Math.sqrt(v),C=Math.atan2(A,u*S);g=Math.sin(g*C)/A,o=Math.sin(o*C)/A}let m=o*S;if(l=l*g+f*m,c=c*g+p*m,h=h*g+_*m,d=d*g+x*m,g===1-o){let A=1/Math.sqrt(l*l+c*c+h*h+d*d);l*=A,c*=A,h*=A,d*=A}}t[e]=l,t[e+1]=c,t[e+2]=h,t[e+3]=d}static multiplyQuaternionsFlat(t,e,n,s,r,a){let o=n[s],l=n[s+1],c=n[s+2],h=n[s+3],d=r[a],f=r[a+1],p=r[a+2],_=r[a+3];return t[e]=o*_+h*d+l*p-c*f,t[e+1]=l*_+h*f+c*d-o*p,t[e+2]=c*_+h*p+o*f-l*d,t[e+3]=h*_-o*d-l*f-c*p,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,a=t._order,o=Math.cos,l=Math.sin,c=o(n/2),h=o(s/2),d=o(r/2),f=l(n/2),p=l(s/2),_=l(r/2);switch(a){case"XYZ":this._x=f*h*d+c*p*_,this._y=c*p*d-f*h*_,this._z=c*h*_+f*p*d,this._w=c*h*d-f*p*_;break;case"YXZ":this._x=f*h*d+c*p*_,this._y=c*p*d-f*h*_,this._z=c*h*_-f*p*d,this._w=c*h*d+f*p*_;break;case"ZXY":this._x=f*h*d-c*p*_,this._y=c*p*d+f*h*_,this._z=c*h*_+f*p*d,this._w=c*h*d-f*p*_;break;case"ZYX":this._x=f*h*d-c*p*_,this._y=c*p*d+f*h*_,this._z=c*h*_-f*p*d,this._w=c*h*d+f*p*_;break;case"YZX":this._x=f*h*d+c*p*_,this._y=c*p*d+f*h*_,this._z=c*h*_-f*p*d,this._w=c*h*d-f*p*_;break;case"XZY":this._x=f*h*d-c*p*_,this._y=c*p*d-f*h*_,this._z=c*h*_+f*p*d,this._w=c*h*d+f*p*_;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],a=e[1],o=e[5],l=e[9],c=e[2],h=e[6],d=e[10],f=n+o+d;if(f>0){let p=.5/Math.sqrt(f+1);this._w=.25/p,this._x=(h-l)*p,this._y=(r-c)*p,this._z=(a-s)*p}else if(n>o&&n>d){let p=2*Math.sqrt(1+n-o-d);this._w=(h-l)/p,this._x=.25*p,this._y=(s+a)/p,this._z=(r+c)/p}else if(o>d){let p=2*Math.sqrt(1+o-n-d);this._w=(r-c)/p,this._x=(s+a)/p,this._y=.25*p,this._z=(l+h)/p}else{let p=2*Math.sqrt(1+d-n-o);this._w=(a-s)/p,this._x=(r+c)/p,this._y=(l+h)/p,this._z=.25*p}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<Number.EPSILON?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(sn(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,a=t._w,o=e._x,l=e._y,c=e._z,h=e._w;return this._x=n*h+a*o+s*c-r*l,this._y=s*h+a*l+r*o-n*c,this._z=r*h+a*c+n*l-s*o,this._w=a*h-n*o-s*l-r*c,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,a=this._w,o=a*t._w+n*t._x+s*t._y+r*t._z;if(o<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,o=-o):this.copy(t),o>=1)return this._w=a,this._x=n,this._y=s,this._z=r,this;let l=1-o*o;if(l<=Number.EPSILON){let p=1-e;return this._w=p*a+e*this._w,this._x=p*n+e*this._x,this._y=p*s+e*this._y,this._z=p*r+e*this._z,this.normalize(),this}let c=Math.sqrt(l),h=Math.atan2(c,o),d=Math.sin((1-e)*h)/c,f=Math.sin(e*h)/c;return this._w=a*d+this._w*f,this._x=n*d+this._x*f,this._y=s*d+this._y*f,this._z=r*d+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},G=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(ou.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(ou.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,a=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*a,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*a,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*a,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,a=t.y,o=t.z,l=t.w,c=2*(a*s-o*n),h=2*(o*e-r*s),d=2*(r*n-a*e);return this.x=e+l*c+a*d-o*h,this.y=n+l*h+o*c-r*d,this.z=s+l*d+r*h-a*c,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,a=e.x,o=e.y,l=e.z;return this.x=s*l-r*o,this.y=r*a-n*l,this.z=n*o-s*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return jo.copy(this).projectOnVector(t),this.sub(jo)}reflect(t){return this.sub(jo.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(sn(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},jo=new G,ou=new Jn,us=class{constructor(t=new G(1/0,1/0,1/0),e=new G(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Un.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Un.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Un.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let a=0,o=r.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Un):Un.fromBufferAttribute(r,a),Un.applyMatrix4(t.matrixWorld),this.expandByPoint(Un);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),ga.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),ga.copy(n.boundingBox)),ga.applyMatrix4(t.matrixWorld),this.union(ga)}let s=t.children;for(let r=0,a=s.length;r<a;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Un),Un.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Rr),_a.subVectors(this.max,Rr),Us.subVectors(t.a,Rr),Ns.subVectors(t.b,Rr),Fs.subVectors(t.c,Rr),Ii.subVectors(Ns,Us),Pi.subVectors(Fs,Ns),ji.subVectors(Us,Fs);let e=[0,-Ii.z,Ii.y,0,-Pi.z,Pi.y,0,-ji.z,ji.y,Ii.z,0,-Ii.x,Pi.z,0,-Pi.x,ji.z,0,-ji.x,-Ii.y,Ii.x,0,-Pi.y,Pi.x,0,-ji.y,ji.x,0];return!Qo(e,Us,Ns,Fs,_a)||(e=[1,0,0,0,1,0,0,0,1],!Qo(e,Us,Ns,Fs,_a))?!1:(xa.crossVectors(Ii,Pi),e=[xa.x,xa.y,xa.z],Qo(e,Us,Ns,Fs,_a))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Un).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Un).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(ai[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),ai[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),ai[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),ai[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),ai[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),ai[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),ai[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),ai[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(ai),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},ai=[new G,new G,new G,new G,new G,new G,new G,new G],Un=new G,ga=new us,Us=new G,Ns=new G,Fs=new G,Ii=new G,Pi=new G,ji=new G,Rr=new G,_a=new G,xa=new G,Qi=new G;function Qo(i,t,e,n,s){for(let r=0,a=i.length-3;r<=a;r+=3){Qi.fromArray(i,r);let o=s.x*Math.abs(Qi.x)+s.y*Math.abs(Qi.y)+s.z*Math.abs(Qi.z),l=t.dot(Qi),c=e.dot(Qi),h=n.dot(Qi);if(Math.max(-Math.max(l,c,h),Math.min(l,c,h))>o)return!1}return!0}var cp=new us,Ir=new G,tl=new G,fs=class{constructor(t=new G,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):cp.setFromPoints(t).getCenter(n);let s=0;for(let r=0,a=t.length;r<a;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ir.subVectors(t,this.center);let e=Ir.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Ir,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(tl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ir.copy(t.center).add(tl)),this.expandByPoint(Ir.copy(t.center).sub(tl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}},oi=new G,el=new G,va=new G,Li=new G,nl=new G,ya=new G,il=new G,zr=class{constructor(t=new G,e=new G(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,oi)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=oi.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(oi.copy(this.origin).addScaledVector(this.direction,e),oi.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){el.copy(t).add(e).multiplyScalar(.5),va.copy(e).sub(t).normalize(),Li.copy(this.origin).sub(el);let r=t.distanceTo(e)*.5,a=-this.direction.dot(va),o=Li.dot(this.direction),l=-Li.dot(va),c=Li.lengthSq(),h=Math.abs(1-a*a),d,f,p,_;if(h>0)if(d=a*l-o,f=a*o-l,_=r*h,d>=0)if(f>=-_)if(f<=_){let x=1/h;d*=x,f*=x,p=d*(d+a*f+2*o)+f*(a*d+f+2*l)+c}else f=r,d=Math.max(0,-(a*f+o)),p=-d*d+f*(f+2*l)+c;else f=-r,d=Math.max(0,-(a*f+o)),p=-d*d+f*(f+2*l)+c;else f<=-_?(d=Math.max(0,-(-a*r+o)),f=d>0?-r:Math.min(Math.max(-r,-l),r),p=-d*d+f*(f+2*l)+c):f<=_?(d=0,f=Math.min(Math.max(-r,-l),r),p=f*(f+2*l)+c):(d=Math.max(0,-(a*r+o)),f=d>0?r:Math.min(Math.max(-r,-l),r),p=-d*d+f*(f+2*l)+c);else f=a>0?-r:r,d=Math.max(0,-(a*f+o)),p=-d*d+f*(f+2*l)+c;return n&&n.copy(this.origin).addScaledVector(this.direction,d),s&&s.copy(el).addScaledVector(va,f),p}intersectSphere(t,e){oi.subVectors(t.center,this.origin);let n=oi.dot(this.direction),s=oi.dot(oi)-n*n,r=t.radius*t.radius;if(s>r)return null;let a=Math.sqrt(r-s),o=n-a,l=n+a;return l<0?null:o<0?this.at(l,e):this.at(o,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,a,o,l,c=1/this.direction.x,h=1/this.direction.y,d=1/this.direction.z,f=this.origin;return c>=0?(n=(t.min.x-f.x)*c,s=(t.max.x-f.x)*c):(n=(t.max.x-f.x)*c,s=(t.min.x-f.x)*c),h>=0?(r=(t.min.y-f.y)*h,a=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,a=(t.min.y-f.y)*h),n>a||r>s||((r>n||isNaN(n))&&(n=r),(a<s||isNaN(s))&&(s=a),d>=0?(o=(t.min.z-f.z)*d,l=(t.max.z-f.z)*d):(o=(t.max.z-f.z)*d,l=(t.min.z-f.z)*d),n>l||o>s)||((o>n||n!==n)&&(n=o),(l<s||s!==s)&&(s=l),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,oi)!==null}intersectTriangle(t,e,n,s,r){nl.subVectors(e,t),ya.subVectors(n,t),il.crossVectors(nl,ya);let a=this.direction.dot(il),o;if(a>0){if(s)return null;o=1}else if(a<0)o=-1,a=-a;else return null;Li.subVectors(this.origin,t);let l=o*this.direction.dot(ya.crossVectors(Li,ya));if(l<0)return null;let c=o*this.direction.dot(nl.cross(Li));if(c<0||l+c>a)return null;let h=-o*Li.dot(il);return h<0?null:this.at(h/a,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},xe=class i{constructor(t,e,n,s,r,a,o,l,c,h,d,f,p,_,x,g){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,a,o,l,c,h,d,f,p,_,x,g)}set(t,e,n,s,r,a,o,l,c,h,d,f,p,_,x,g){let u=this.elements;return u[0]=t,u[4]=e,u[8]=n,u[12]=s,u[1]=r,u[5]=a,u[9]=o,u[13]=l,u[2]=c,u[6]=h,u[10]=d,u[14]=f,u[3]=p,u[7]=_,u[11]=x,u[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/Os.setFromMatrixColumn(t,0).length(),r=1/Os.setFromMatrixColumn(t,1).length(),a=1/Os.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*a,e[9]=n[9]*a,e[10]=n[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,a=Math.cos(n),o=Math.sin(n),l=Math.cos(s),c=Math.sin(s),h=Math.cos(r),d=Math.sin(r);if(t.order==="XYZ"){let f=a*h,p=a*d,_=o*h,x=o*d;e[0]=l*h,e[4]=-l*d,e[8]=c,e[1]=p+_*c,e[5]=f-x*c,e[9]=-o*l,e[2]=x-f*c,e[6]=_+p*c,e[10]=a*l}else if(t.order==="YXZ"){let f=l*h,p=l*d,_=c*h,x=c*d;e[0]=f+x*o,e[4]=_*o-p,e[8]=a*c,e[1]=a*d,e[5]=a*h,e[9]=-o,e[2]=p*o-_,e[6]=x+f*o,e[10]=a*l}else if(t.order==="ZXY"){let f=l*h,p=l*d,_=c*h,x=c*d;e[0]=f-x*o,e[4]=-a*d,e[8]=_+p*o,e[1]=p+_*o,e[5]=a*h,e[9]=x-f*o,e[2]=-a*c,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){let f=a*h,p=a*d,_=o*h,x=o*d;e[0]=l*h,e[4]=_*c-p,e[8]=f*c+x,e[1]=l*d,e[5]=x*c+f,e[9]=p*c-_,e[2]=-c,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){let f=a*l,p=a*c,_=o*l,x=o*c;e[0]=l*h,e[4]=x-f*d,e[8]=_*d+p,e[1]=d,e[5]=a*h,e[9]=-o*h,e[2]=-c*h,e[6]=p*d+_,e[10]=f-x*d}else if(t.order==="XZY"){let f=a*l,p=a*c,_=o*l,x=o*c;e[0]=l*h,e[4]=-d,e[8]=c*h,e[1]=f*d+x,e[5]=a*h,e[9]=p*d-_,e[2]=_*d-p,e[6]=o*h,e[10]=x*d+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(hp,t,up)}lookAt(t,e,n){let s=this.elements;return gn.subVectors(t,e),gn.lengthSq()===0&&(gn.z=1),gn.normalize(),Di.crossVectors(n,gn),Di.lengthSq()===0&&(Math.abs(n.z)===1?gn.x+=1e-4:gn.z+=1e-4,gn.normalize(),Di.crossVectors(n,gn)),Di.normalize(),Ma.crossVectors(gn,Di),s[0]=Di.x,s[4]=Ma.x,s[8]=gn.x,s[1]=Di.y,s[5]=Ma.y,s[9]=gn.y,s[2]=Di.z,s[6]=Ma.z,s[10]=gn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,a=n[0],o=n[4],l=n[8],c=n[12],h=n[1],d=n[5],f=n[9],p=n[13],_=n[2],x=n[6],g=n[10],u=n[14],S=n[3],v=n[7],m=n[11],A=n[15],C=s[0],R=s[4],U=s[8],b=s[12],y=s[1],L=s[5],H=s[9],z=s[13],E=s[2],I=s[6],w=s[10],N=s[14],D=s[3],X=s[7],Z=s[11],nt=s[15];return r[0]=a*C+o*y+l*E+c*D,r[4]=a*R+o*L+l*I+c*X,r[8]=a*U+o*H+l*w+c*Z,r[12]=a*b+o*z+l*N+c*nt,r[1]=h*C+d*y+f*E+p*D,r[5]=h*R+d*L+f*I+p*X,r[9]=h*U+d*H+f*w+p*Z,r[13]=h*b+d*z+f*N+p*nt,r[2]=_*C+x*y+g*E+u*D,r[6]=_*R+x*L+g*I+u*X,r[10]=_*U+x*H+g*w+u*Z,r[14]=_*b+x*z+g*N+u*nt,r[3]=S*C+v*y+m*E+A*D,r[7]=S*R+v*L+m*I+A*X,r[11]=S*U+v*H+m*w+A*Z,r[15]=S*b+v*z+m*N+A*nt,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],a=t[1],o=t[5],l=t[9],c=t[13],h=t[2],d=t[6],f=t[10],p=t[14],_=t[3],x=t[7],g=t[11],u=t[15];return _*(+r*l*d-s*c*d-r*o*f+n*c*f+s*o*p-n*l*p)+x*(+e*l*p-e*c*f+r*a*f-s*a*p+s*c*h-r*l*h)+g*(+e*c*d-e*o*p-r*a*d+n*a*p+r*o*h-n*c*h)+u*(-s*o*h-e*l*d+e*o*f+s*a*d-n*a*f+n*l*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],a=t[4],o=t[5],l=t[6],c=t[7],h=t[8],d=t[9],f=t[10],p=t[11],_=t[12],x=t[13],g=t[14],u=t[15],S=d*g*c-x*f*c+x*l*p-o*g*p-d*l*u+o*f*u,v=_*f*c-h*g*c-_*l*p+a*g*p+h*l*u-a*f*u,m=h*x*c-_*d*c+_*o*p-a*x*p-h*o*u+a*d*u,A=_*d*l-h*x*l-_*o*f+a*x*f+h*o*g-a*d*g,C=e*S+n*v+s*m+r*A;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let R=1/C;return t[0]=S*R,t[1]=(x*f*r-d*g*r-x*s*p+n*g*p+d*s*u-n*f*u)*R,t[2]=(o*g*r-x*l*r+x*s*c-n*g*c-o*s*u+n*l*u)*R,t[3]=(d*l*r-o*f*r-d*s*c+n*f*c+o*s*p-n*l*p)*R,t[4]=v*R,t[5]=(h*g*r-_*f*r+_*s*p-e*g*p-h*s*u+e*f*u)*R,t[6]=(_*l*r-a*g*r-_*s*c+e*g*c+a*s*u-e*l*u)*R,t[7]=(a*f*r-h*l*r+h*s*c-e*f*c-a*s*p+e*l*p)*R,t[8]=m*R,t[9]=(_*d*r-h*x*r-_*n*p+e*x*p+h*n*u-e*d*u)*R,t[10]=(a*x*r-_*o*r+_*n*c-e*x*c-a*n*u+e*o*u)*R,t[11]=(h*o*r-a*d*r-h*n*c+e*d*c+a*n*p-e*o*p)*R,t[12]=A*R,t[13]=(h*x*s-_*d*s+_*n*f-e*x*f-h*n*g+e*d*g)*R,t[14]=(_*o*s-a*x*s-_*n*l+e*x*l+a*n*g-e*o*g)*R,t[15]=(a*d*s-h*o*s+h*n*l-e*d*l-a*n*f+e*o*f)*R,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,a=t.x,o=t.y,l=t.z,c=r*a,h=r*o;return this.set(c*a+n,c*o-s*l,c*l+s*o,0,c*o+s*l,h*o+n,h*l-s*a,0,c*l-s*o,h*l+s*a,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,a){return this.set(1,n,r,0,t,1,a,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,a=e._y,o=e._z,l=e._w,c=r+r,h=a+a,d=o+o,f=r*c,p=r*h,_=r*d,x=a*h,g=a*d,u=o*d,S=l*c,v=l*h,m=l*d,A=n.x,C=n.y,R=n.z;return s[0]=(1-(x+u))*A,s[1]=(p+m)*A,s[2]=(_-v)*A,s[3]=0,s[4]=(p-m)*C,s[5]=(1-(f+u))*C,s[6]=(g+S)*C,s[7]=0,s[8]=(_+v)*R,s[9]=(g-S)*R,s[10]=(1-(f+x))*R,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=Os.set(s[0],s[1],s[2]).length(),a=Os.set(s[4],s[5],s[6]).length(),o=Os.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],Nn.copy(this);let c=1/r,h=1/a,d=1/o;return Nn.elements[0]*=c,Nn.elements[1]*=c,Nn.elements[2]*=c,Nn.elements[4]*=h,Nn.elements[5]*=h,Nn.elements[6]*=h,Nn.elements[8]*=d,Nn.elements[9]*=d,Nn.elements[10]*=d,e.setFromRotationMatrix(Nn),n.x=r,n.y=a,n.z=o,this}makePerspective(t,e,n,s,r,a,o=pi){let l=this.elements,c=2*r/(e-t),h=2*r/(n-s),d=(e+t)/(e-t),f=(n+s)/(n-s),p,_;if(o===pi)p=-(a+r)/(a-r),_=-2*a*r/(a-r);else if(o===Ya)p=-a/(a-r),_=-a*r/(a-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return l[0]=c,l[4]=0,l[8]=d,l[12]=0,l[1]=0,l[5]=h,l[9]=f,l[13]=0,l[2]=0,l[6]=0,l[10]=p,l[14]=_,l[3]=0,l[7]=0,l[11]=-1,l[15]=0,this}makeOrthographic(t,e,n,s,r,a,o=pi){let l=this.elements,c=1/(e-t),h=1/(n-s),d=1/(a-r),f=(e+t)*c,p=(n+s)*h,_,x;if(o===pi)_=(a+r)*d,x=-2*d;else if(o===Ya)_=r*d,x=-1*d;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return l[0]=2*c,l[4]=0,l[8]=0,l[12]=-f,l[1]=0,l[5]=2*h,l[9]=0,l[13]=-p,l[2]=0,l[6]=0,l[10]=x,l[14]=-_,l[3]=0,l[7]=0,l[11]=0,l[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Os=new G,Nn=new xe,hp=new G(0,0,0),up=new G(1,1,1),Di=new G,Ma=new G,gn=new G,lu=new xe,cu=new Jn,vn=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],a=s[4],o=s[8],l=s[1],c=s[5],h=s[9],d=s[2],f=s[6],p=s[10];switch(e){case"XYZ":this._y=Math.asin(sn(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-h,p),this._z=Math.atan2(-a,r)):(this._x=Math.atan2(f,c),this._z=0);break;case"YXZ":this._x=Math.asin(-sn(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(o,p),this._z=Math.atan2(l,c)):(this._y=Math.atan2(-d,r),this._z=0);break;case"ZXY":this._x=Math.asin(sn(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-d,p),this._z=Math.atan2(-a,c)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-sn(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(f,p),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-a,c));break;case"YZX":this._z=Math.asin(sn(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,c),this._y=Math.atan2(-d,r)):(this._x=0,this._y=Math.atan2(o,p));break;case"XZY":this._z=Math.asin(-sn(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(f,c),this._y=Math.atan2(o,r)):(this._x=Math.atan2(-h,p),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return lu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(lu,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return cu.setFromEuler(this),this.setFromQuaternion(cu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};vn.DEFAULT_ORDER="XYZ";var Ka=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},fp=0,hu=new G,Bs=new Jn,li=new xe,ba=new G,Pr=new G,dp=new G,pp=new Jn,uu=new G(1,0,0),fu=new G(0,1,0),du=new G(0,0,1),pu={type:"added"},mp={type:"removed"},zs={type:"childadded",child:null},sl={type:"childremoved",child:null},Oe=class i extends ki{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:fp++}),this.uuid=qr(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new G,e=new vn,n=new Jn,s=new G(1,1,1);function r(){n.setFromEuler(e,!1)}function a(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new xe},normalMatrix:{value:new Ft}}),this.matrix=new xe,this.matrixWorld=new xe,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Ka,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Bs.setFromAxisAngle(t,e),this.quaternion.multiply(Bs),this}rotateOnWorldAxis(t,e){return Bs.setFromAxisAngle(t,e),this.quaternion.premultiply(Bs),this}rotateX(t){return this.rotateOnAxis(uu,t)}rotateY(t){return this.rotateOnAxis(fu,t)}rotateZ(t){return this.rotateOnAxis(du,t)}translateOnAxis(t,e){return hu.copy(t).applyQuaternion(this.quaternion),this.position.add(hu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(uu,t)}translateY(t){return this.translateOnAxis(fu,t)}translateZ(t){return this.translateOnAxis(du,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(li.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?ba.copy(t):ba.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Pr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?li.lookAt(Pr,ba,this.up):li.lookAt(ba,Pr,this.up),this.quaternion.setFromRotationMatrix(li),s&&(li.extractRotation(s.matrixWorld),Bs.setFromRotationMatrix(li),this.quaternion.premultiply(Bs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(pu),zs.child=t,this.dispatchEvent(zs),zs.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(mp),sl.child=t,this.dispatchEvent(sl),sl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),li.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),li.multiply(t.parent.matrixWorld)),t.applyMatrix4(li),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(pu),zs.child=t,this.dispatchEvent(zs),zs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let a=this.children[n].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Pr,t,dp),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Pr,pp,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,a=s.length;r<a;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(o=>({boxInitialized:o.boxInitialized,boxMin:o.box.min.toArray(),boxMax:o.box.max.toArray(),sphereInitialized:o.sphereInitialized,sphereRadius:o.sphere.radius,sphereCenter:o.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let c=0,h=l.length;c<h;c++){let d=l[c];r(t.shapes,d)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,c=this.material.length;l<c;l++)o.push(r(t.materials,this.material[l]));s.material=o}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let o=0;o<this.children.length;o++)s.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];s.animations.push(r(t.animations,l))}}if(e){let o=a(t.geometries),l=a(t.materials),c=a(t.textures),h=a(t.images),d=a(t.shapes),f=a(t.skeletons),p=a(t.animations),_=a(t.nodes);o.length>0&&(n.geometries=o),l.length>0&&(n.materials=l),c.length>0&&(n.textures=c),h.length>0&&(n.images=h),d.length>0&&(n.shapes=d),f.length>0&&(n.skeletons=f),p.length>0&&(n.animations=p),_.length>0&&(n.nodes=_)}return n.object=s,n;function a(o){let l=[];for(let c in o){let h=o[c];delete h.metadata,l.push(h)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};Oe.DEFAULT_UP=new G(0,1,0);Oe.DEFAULT_MATRIX_AUTO_UPDATE=!0;Oe.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Fn=new G,ci=new G,rl=new G,hi=new G,ks=new G,Vs=new G,mu=new G,al=new G,ol=new G,ll=new G,cl=new be,hl=new be,ul=new be,as=class i{constructor(t=new G,e=new G,n=new G){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Fn.subVectors(t,e),s.cross(Fn);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Fn.subVectors(s,e),ci.subVectors(n,e),rl.subVectors(t,e);let a=Fn.dot(Fn),o=Fn.dot(ci),l=Fn.dot(rl),c=ci.dot(ci),h=ci.dot(rl),d=a*c-o*o;if(d===0)return r.set(0,0,0),null;let f=1/d,p=(c*l-o*h)*f,_=(a*h-o*l)*f;return r.set(1-p-_,_,p)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,hi)===null?!1:hi.x>=0&&hi.y>=0&&hi.x+hi.y<=1}static getInterpolation(t,e,n,s,r,a,o,l){return this.getBarycoord(t,e,n,s,hi)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(r,hi.x),l.addScaledVector(a,hi.y),l.addScaledVector(o,hi.z),l)}static getInterpolatedAttribute(t,e,n,s,r,a){return cl.setScalar(0),hl.setScalar(0),ul.setScalar(0),cl.fromBufferAttribute(t,e),hl.fromBufferAttribute(t,n),ul.fromBufferAttribute(t,s),a.setScalar(0),a.addScaledVector(cl,r.x),a.addScaledVector(hl,r.y),a.addScaledVector(ul,r.z),a}static isFrontFacing(t,e,n,s){return Fn.subVectors(n,e),ci.subVectors(t,e),Fn.cross(ci).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Fn.subVectors(this.c,this.b),ci.subVectors(this.a,this.b),Fn.cross(ci).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,a,o;ks.subVectors(s,n),Vs.subVectors(r,n),al.subVectors(t,n);let l=ks.dot(al),c=Vs.dot(al);if(l<=0&&c<=0)return e.copy(n);ol.subVectors(t,s);let h=ks.dot(ol),d=Vs.dot(ol);if(h>=0&&d<=h)return e.copy(s);let f=l*d-h*c;if(f<=0&&l>=0&&h<=0)return a=l/(l-h),e.copy(n).addScaledVector(ks,a);ll.subVectors(t,r);let p=ks.dot(ll),_=Vs.dot(ll);if(_>=0&&p<=_)return e.copy(r);let x=p*c-l*_;if(x<=0&&c>=0&&_<=0)return o=c/(c-_),e.copy(n).addScaledVector(Vs,o);let g=h*_-p*d;if(g<=0&&d-h>=0&&p-_>=0)return mu.subVectors(r,s),o=(d-h)/(d-h+(p-_)),e.copy(s).addScaledVector(mu,o);let u=1/(g+x+f);return a=x*u,o=f*u,e.copy(n).addScaledVector(ks,a).addScaledVector(Vs,o)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},pf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ui={h:0,s:0,l:0},Sa={h:0,s:0,l:0};function fl(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Tt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=En){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,$t.toWorkingColorSpace(this,e),this}setRGB(t,e,n,s=$t.workingColorSpace){return this.r=t,this.g=e,this.b=n,$t.toWorkingColorSpace(this,s),this}setHSL(t,e,n,s=$t.workingColorSpace){if(t=np(t,1),e=sn(e,0,1),n=sn(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,a=2*n-r;this.r=fl(a,r,t+1/3),this.g=fl(a,r,t),this.b=fl(a,r,t-1/3)}return $t.toWorkingColorSpace(this,s),this}setStyle(t,e=En){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,a=s[1],o=s[2];switch(a){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(o))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],a=r.length;if(a===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=En){let n=pf[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=gi(t.r),this.g=gi(t.g),this.b=gi(t.b),this}copyLinearToSRGB(t){return this.r=Js(t.r),this.g=Js(t.g),this.b=Js(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=En){return $t.fromWorkingColorSpace(We.copy(this),t),Math.round(sn(We.r*255,0,255))*65536+Math.round(sn(We.g*255,0,255))*256+Math.round(sn(We.b*255,0,255))}getHexString(t=En){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=$t.workingColorSpace){$t.fromWorkingColorSpace(We.copy(this),e);let n=We.r,s=We.g,r=We.b,a=Math.max(n,s,r),o=Math.min(n,s,r),l,c,h=(o+a)/2;if(o===a)l=0,c=0;else{let d=a-o;switch(c=h<=.5?d/(a+o):d/(2-a-o),a){case n:l=(s-r)/d+(s<r?6:0);break;case s:l=(r-n)/d+2;break;case r:l=(n-s)/d+4;break}l/=6}return t.h=l,t.s=c,t.l=h,t}getRGB(t,e=$t.workingColorSpace){return $t.fromWorkingColorSpace(We.copy(this),e),t.r=We.r,t.g=We.g,t.b=We.b,t}getStyle(t=En){$t.fromWorkingColorSpace(We.copy(this),t);let e=We.r,n=We.g,s=We.b;return t!==En?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(Ui),this.setHSL(Ui.h+t,Ui.s+e,Ui.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Ui),t.getHSL(Sa);let n=Jo(Ui.h,Sa.h,e),s=Jo(Ui.s,Sa.s,e),r=Jo(Ui.l,Sa.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},We=new Tt;Tt.NAMES=pf;var gp=0,$n=class extends ki{static get type(){return"Material"}get type(){return this.constructor.type}set type(t){}constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:gp++}),this.uuid=qr(),this.name="",this.blending=Ys,this.side=zi,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=wl,this.blendDst=Tl,this.blendEquation=rs,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Tt(0,0,0),this.blendAlpha=0,this.depthFunc=Ks,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=jh,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ls,this.stencilZFail=Ls,this.stencilZPass=Ls,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==Ys&&(n.blending=this.blending),this.side!==zi&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==wl&&(n.blendSrc=this.blendSrc),this.blendDst!==Tl&&(n.blendDst=this.blendDst),this.blendEquation!==rs&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==Ks&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==jh&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ls&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Ls&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Ls&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let a=[];for(let o in r){let l=r[o];delete l.metadata,a.push(l)}return a}if(e){let r=s(t.textures),a=s(t.images);r.length>0&&(n.textures=r),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},Kn=class extends $n{static get type(){return"MeshBasicMaterial"}constructor(t){super(),this.isMeshBasicMaterial=!0,this.color=new Tt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new vn,this.combine=go,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var Ae=new G,wa=new jt,on=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Qh,this.updateRanges=[],this.gpuType=di,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)wa.fromBufferAttribute(this,e),wa.applyMatrix3(t),this.setXY(e,wa.x,wa.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ae.fromBufferAttribute(this,e),Ae.applyMatrix3(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ae.fromBufferAttribute(this,e),Ae.applyMatrix4(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ae.fromBufferAttribute(this,e),Ae.applyNormalMatrix(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ae.fromBufferAttribute(this,e),Ae.transformDirection(t),this.setXYZ(e,Ae.x,Ae.y,Ae.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=Cr(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=nn(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=Cr(e,this.array)),e}setX(t,e){return this.normalized&&(e=nn(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=Cr(e,this.array)),e}setY(t,e){return this.normalized&&(e=nn(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=Cr(e,this.array)),e}setZ(t,e){return this.normalized&&(e=nn(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=Cr(e,this.array)),e}setW(t,e){return this.normalized&&(e=nn(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=nn(e,this.array),n=nn(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=nn(e,this.array),n=nn(n,this.array),s=nn(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=nn(e,this.array),n=nn(n,this.array),s=nn(s,this.array),r=nn(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==Qh&&(t.usage=this.usage),t}};var ja=class extends on{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Qa=class extends on{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var we=class extends on{constructor(t,e,n){super(new Float32Array(t),e,n)}},_p=0,Tn=new xe,dl=new Oe,Hs=new G,_n=new us,Lr=new us,Le=new G,De=class i extends ki{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:_p++}),this.uuid=qr(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(df(t)?Qa:ja)(t,1):this.index=t,this}setIndirect(t){return this.indirect=t,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Ft().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Tn.makeRotationFromQuaternion(t),this.applyMatrix4(Tn),this}rotateX(t){return Tn.makeRotationX(t),this.applyMatrix4(Tn),this}rotateY(t){return Tn.makeRotationY(t),this.applyMatrix4(Tn),this}rotateZ(t){return Tn.makeRotationZ(t),this.applyMatrix4(Tn),this}translate(t,e,n){return Tn.makeTranslation(t,e,n),this.applyMatrix4(Tn),this}scale(t,e,n){return Tn.makeScale(t,e,n),this.applyMatrix4(Tn),this}lookAt(t){return dl.lookAt(t),dl.updateMatrix(),this.applyMatrix4(dl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Hs).negate(),this.translate(Hs.x,Hs.y,Hs.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let s=0,r=t.length;s<r;s++){let a=t[s];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new we(n,3))}else{for(let n=0,s=e.count;n<s;n++){let r=t[n];e.setXYZ(n,r.x,r.y,r.z||0)}t.length>e.count&&console.warn("THREE.BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new us);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new G(-1/0,-1/0,-1/0),new G(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];_n.setFromBufferAttribute(r),this.morphTargetsRelative?(Le.addVectors(this.boundingBox.min,_n.min),this.boundingBox.expandByPoint(Le),Le.addVectors(this.boundingBox.max,_n.max),this.boundingBox.expandByPoint(Le)):(this.boundingBox.expandByPoint(_n.min),this.boundingBox.expandByPoint(_n.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new fs);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new G,1/0);return}if(t){let n=this.boundingSphere.center;if(_n.setFromBufferAttribute(t),e)for(let r=0,a=e.length;r<a;r++){let o=e[r];Lr.setFromBufferAttribute(o),this.morphTargetsRelative?(Le.addVectors(_n.min,Lr.min),_n.expandByPoint(Le),Le.addVectors(_n.max,Lr.max),_n.expandByPoint(Le)):(_n.expandByPoint(Lr.min),_n.expandByPoint(Lr.max))}_n.getCenter(n);let s=0;for(let r=0,a=t.count;r<a;r++)Le.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(Le));if(e)for(let r=0,a=e.length;r<a;r++){let o=e[r],l=this.morphTargetsRelative;for(let c=0,h=o.count;c<h;c++)Le.fromBufferAttribute(o,c),l&&(Hs.fromBufferAttribute(t,c),Le.add(Hs)),s=Math.max(s,n.distanceToSquared(Le))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new on(new Float32Array(4*n.count),4));let a=this.getAttribute("tangent"),o=[],l=[];for(let U=0;U<n.count;U++)o[U]=new G,l[U]=new G;let c=new G,h=new G,d=new G,f=new jt,p=new jt,_=new jt,x=new G,g=new G;function u(U,b,y){c.fromBufferAttribute(n,U),h.fromBufferAttribute(n,b),d.fromBufferAttribute(n,y),f.fromBufferAttribute(r,U),p.fromBufferAttribute(r,b),_.fromBufferAttribute(r,y),h.sub(c),d.sub(c),p.sub(f),_.sub(f);let L=1/(p.x*_.y-_.x*p.y);isFinite(L)&&(x.copy(h).multiplyScalar(_.y).addScaledVector(d,-p.y).multiplyScalar(L),g.copy(d).multiplyScalar(p.x).addScaledVector(h,-_.x).multiplyScalar(L),o[U].add(x),o[b].add(x),o[y].add(x),l[U].add(g),l[b].add(g),l[y].add(g))}let S=this.groups;S.length===0&&(S=[{start:0,count:t.count}]);for(let U=0,b=S.length;U<b;++U){let y=S[U],L=y.start,H=y.count;for(let z=L,E=L+H;z<E;z+=3)u(t.getX(z+0),t.getX(z+1),t.getX(z+2))}let v=new G,m=new G,A=new G,C=new G;function R(U){A.fromBufferAttribute(s,U),C.copy(A);let b=o[U];v.copy(b),v.sub(A.multiplyScalar(A.dot(b))).normalize(),m.crossVectors(C,b);let L=m.dot(l[U])<0?-1:1;a.setXYZW(U,v.x,v.y,v.z,L)}for(let U=0,b=S.length;U<b;++U){let y=S[U],L=y.start,H=y.count;for(let z=L,E=L+H;z<E;z+=3)R(t.getX(z+0)),R(t.getX(z+1)),R(t.getX(z+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new on(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,p=n.count;f<p;f++)n.setXYZ(f,0,0,0);let s=new G,r=new G,a=new G,o=new G,l=new G,c=new G,h=new G,d=new G;if(t)for(let f=0,p=t.count;f<p;f+=3){let _=t.getX(f+0),x=t.getX(f+1),g=t.getX(f+2);s.fromBufferAttribute(e,_),r.fromBufferAttribute(e,x),a.fromBufferAttribute(e,g),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),o.fromBufferAttribute(n,_),l.fromBufferAttribute(n,x),c.fromBufferAttribute(n,g),o.add(h),l.add(h),c.add(h),n.setXYZ(_,o.x,o.y,o.z),n.setXYZ(x,l.x,l.y,l.z),n.setXYZ(g,c.x,c.y,c.z)}else for(let f=0,p=e.count;f<p;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),a.fromBufferAttribute(e,f+2),h.subVectors(a,r),d.subVectors(s,r),h.cross(d),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Le.fromBufferAttribute(t,e),Le.normalize(),t.setXYZ(e,Le.x,Le.y,Le.z)}toNonIndexed(){function t(o,l){let c=o.array,h=o.itemSize,d=o.normalized,f=new c.constructor(l.length*h),p=0,_=0;for(let x=0,g=l.length;x<g;x++){o.isInterleavedBufferAttribute?p=l[x]*o.data.stride+o.offset:p=l[x]*h;for(let u=0;u<h;u++)f[_++]=c[p++]}return new on(f,h,d)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let o in s){let l=s[o],c=t(l,n);e.setAttribute(o,c)}let r=this.morphAttributes;for(let o in r){let l=[],c=r[o];for(let h=0,d=c.length;h<d;h++){let f=c[h],p=t(f,n);l.push(p)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let c=a[o];e.addGroup(c.start,c.count,c.materialIndex)}return e}toJSON(){let t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let l=this.parameters;for(let c in l)l[c]!==void 0&&(t[c]=l[c]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let c=n[l];t.data.attributes[l]=c.toJSON(t.data)}let s={},r=!1;for(let l in this.morphAttributes){let c=this.morphAttributes[l],h=[];for(let d=0,f=c.length;d<f;d++){let p=c[d];h.push(p.toJSON(t.data))}h.length>0&&(s[l]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere={center:o.center.toArray(),radius:o.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone(e));let s=t.attributes;for(let c in s){let h=s[c];this.setAttribute(c,h.clone(e))}let r=t.morphAttributes;for(let c in r){let h=[],d=r[c];for(let f=0,p=d.length;f<p;f++)h.push(d[f].clone(e));this.morphAttributes[c]=h}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let c=0,h=a.length;c<h;c++){let d=a[c];this.addGroup(d.start,d.count,d.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},gu=new xe,ts=new zr,Ta=new fs,_u=new G,Ea=new G,Aa=new G,Ca=new G,pl=new G,Ra=new G,xu=new G,Ia=new G,Se=class extends Oe{constructor(t=new De,e=new Kn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,a=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let o=this.morphTargetInfluences;if(r&&o){Ra.set(0,0,0);for(let l=0,c=r.length;l<c;l++){let h=o[l],d=r[l];h!==0&&(pl.fromBufferAttribute(d,t),a?Ra.addScaledVector(pl,h):Ra.addScaledVector(pl.sub(e),h))}e.add(Ra)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),Ta.copy(n.boundingSphere),Ta.applyMatrix4(r),ts.copy(t.ray).recast(t.near),!(Ta.containsPoint(ts.origin)===!1&&(ts.intersectSphere(Ta,_u)===null||ts.origin.distanceToSquared(_u)>(t.far-t.near)**2))&&(gu.copy(r).invert(),ts.copy(t.ray).applyMatrix4(gu),!(n.boundingBox!==null&&ts.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,ts)))}_computeIntersections(t,e,n){let s,r=this.geometry,a=this.material,o=r.index,l=r.attributes.position,c=r.attributes.uv,h=r.attributes.uv1,d=r.attributes.normal,f=r.groups,p=r.drawRange;if(o!==null)if(Array.isArray(a))for(let _=0,x=f.length;_<x;_++){let g=f[_],u=a[g.materialIndex],S=Math.max(g.start,p.start),v=Math.min(o.count,Math.min(g.start+g.count,p.start+p.count));for(let m=S,A=v;m<A;m+=3){let C=o.getX(m),R=o.getX(m+1),U=o.getX(m+2);s=Pa(this,u,t,n,c,h,d,C,R,U),s&&(s.faceIndex=Math.floor(m/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let _=Math.max(0,p.start),x=Math.min(o.count,p.start+p.count);for(let g=_,u=x;g<u;g+=3){let S=o.getX(g),v=o.getX(g+1),m=o.getX(g+2);s=Pa(this,a,t,n,c,h,d,S,v,m),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}else if(l!==void 0)if(Array.isArray(a))for(let _=0,x=f.length;_<x;_++){let g=f[_],u=a[g.materialIndex],S=Math.max(g.start,p.start),v=Math.min(l.count,Math.min(g.start+g.count,p.start+p.count));for(let m=S,A=v;m<A;m+=3){let C=m,R=m+1,U=m+2;s=Pa(this,u,t,n,c,h,d,C,R,U),s&&(s.faceIndex=Math.floor(m/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let _=Math.max(0,p.start),x=Math.min(l.count,p.start+p.count);for(let g=_,u=x;g<u;g+=3){let S=g,v=g+1,m=g+2;s=Pa(this,a,t,n,c,h,d,S,v,m),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}}};function xp(i,t,e,n,s,r,a,o){let l;if(t.side===an?l=n.intersectTriangle(a,r,s,!0,o):l=n.intersectTriangle(s,r,a,t.side===zi,o),l===null)return null;Ia.copy(o),Ia.applyMatrix4(i.matrixWorld);let c=e.ray.origin.distanceTo(Ia);return c<e.near||c>e.far?null:{distance:c,point:Ia.clone(),object:i}}function Pa(i,t,e,n,s,r,a,o,l,c){i.getVertexPosition(o,Ea),i.getVertexPosition(l,Aa),i.getVertexPosition(c,Ca);let h=xp(i,t,e,n,Ea,Aa,Ca,xu);if(h){let d=new G;as.getBarycoord(xu,Ea,Aa,Ca,d),s&&(h.uv=as.getInterpolatedAttribute(s,o,l,c,d,new jt)),r&&(h.uv1=as.getInterpolatedAttribute(r,o,l,c,d,new jt)),a&&(h.normal=as.getInterpolatedAttribute(a,o,l,c,d,new G),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a:o,b:l,c,normal:new G,materialIndex:0};as.getNormal(Ea,Aa,Ca,f.normal),h.face=f,h.barycoord=d}return h}var kr=class i extends De{constructor(t=1,e=1,n=1,s=1,r=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:a};let o=this;s=Math.floor(s),r=Math.floor(r),a=Math.floor(a);let l=[],c=[],h=[],d=[],f=0,p=0;_("z","y","x",-1,-1,n,e,t,a,r,0),_("z","y","x",1,-1,n,e,-t,a,r,1),_("x","z","y",1,1,t,n,e,s,a,2),_("x","z","y",1,-1,t,n,-e,s,a,3),_("x","y","z",1,-1,t,e,n,s,r,4),_("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(l),this.setAttribute("position",new we(c,3)),this.setAttribute("normal",new we(h,3)),this.setAttribute("uv",new we(d,2));function _(x,g,u,S,v,m,A,C,R,U,b){let y=m/R,L=A/U,H=m/2,z=A/2,E=C/2,I=R+1,w=U+1,N=0,D=0,X=new G;for(let Z=0;Z<w;Z++){let nt=Z*L-z;for(let _t=0;_t<I;_t++){let Gt=_t*y-H;X[x]=Gt*S,X[g]=nt*v,X[u]=E,c.push(X.x,X.y,X.z),X[x]=0,X[g]=0,X[u]=C>0?1:-1,h.push(X.x,X.y,X.z),d.push(_t/R),d.push(1-Z/U),N+=1}}for(let Z=0;Z<U;Z++)for(let nt=0;nt<R;nt++){let _t=f+nt+I*Z,Gt=f+nt+I*(Z+1),$=f+(nt+1)+I*(Z+1),it=f+(nt+1)+I*Z;l.push(_t,Gt,it),l.push(Gt,$,it),D+=6}o.addGroup(p,D,b),p+=D,f+=N}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function nr(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function je(i){let t={};for(let e=0;e<i.length;e++){let n=nr(i[e]);for(let s in n)t[s]=n[s]}return t}function vp(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function mf(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:$t.workingColorSpace}var yp={clone:nr,merge:je},Mp=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,bp=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,ln=class extends $n{static get type(){return"ShaderMaterial"}constructor(t){super(),this.isShaderMaterial=!0,this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Mp,this.fragmentShader=bp,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=nr(t.uniforms),this.uniformsGroups=vp(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let a=this.uniforms[s].value;a&&a.isTexture?e.uniforms[s]={type:"t",value:a.toJSON(t).uuid}:a&&a.isColor?e.uniforms[s]={type:"c",value:a.getHex()}:a&&a.isVector2?e.uniforms[s]={type:"v2",value:a.toArray()}:a&&a.isVector3?e.uniforms[s]={type:"v3",value:a.toArray()}:a&&a.isVector4?e.uniforms[s]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?e.uniforms[s]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?e.uniforms[s]={type:"m4",value:a.toArray()}:e.uniforms[s]={value:a}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},to=class extends Oe{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new xe,this.projectionMatrix=new xe,this.projectionMatrixInverse=new xe,this.coordinateSystem=pi}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Ni=new G,vu=new jt,yu=new jt,Xe=class extends to{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=hc*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(Zo*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return hc*2*Math.atan(Math.tan(Zo*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Ni.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Ni.x,Ni.y).multiplyScalar(-t/Ni.z),Ni.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Ni.x,Ni.y).multiplyScalar(-t/Ni.z)}getViewSize(t,e){return this.getViewBounds(t,vu,yu),e.subVectors(yu,vu)}setViewOffset(t,e,n,s,r,a){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(Zo*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,a=this.view;if(this.view!==null&&this.view.enabled){let l=a.fullWidth,c=a.fullHeight;r+=a.offsetX*s/l,e-=a.offsetY*n/c,s*=a.width/l,n*=a.height/c}let o=this.filmOffset;o!==0&&(r+=t*o/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},Gs=-90,Ws=1,pc=class extends Oe{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new Xe(Gs,Ws,t,e);s.layers=this.layers,this.add(s);let r=new Xe(Gs,Ws,t,e);r.layers=this.layers,this.add(r);let a=new Xe(Gs,Ws,t,e);a.layers=this.layers,this.add(a);let o=new Xe(Gs,Ws,t,e);o.layers=this.layers,this.add(o);let l=new Xe(Gs,Ws,t,e);l.layers=this.layers,this.add(l);let c=new Xe(Gs,Ws,t,e);c.layers=this.layers,this.add(c)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,a,o,l]=e;for(let c of e)this.remove(c);if(t===pi)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),o.up.set(0,1,0),o.lookAt(0,0,1),l.up.set(0,1,0),l.lookAt(0,0,-1);else if(t===Ya)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),o.up.set(0,-1,0),o.lookAt(0,0,1),l.up.set(0,-1,0),l.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let c of e)this.add(c),c.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,a,o,l,c,h]=this.children,d=t.getRenderTarget(),f=t.getActiveCubeFace(),p=t.getActiveMipmapLevel(),_=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,a),t.setRenderTarget(n,2,s),t.render(e,o),t.setRenderTarget(n,3,s),t.render(e,l),t.setRenderTarget(n,4,s),t.render(e,c),n.texture.generateMipmaps=x,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(d,f,p),t.xr.enabled=_,n.texture.needsPMREMUpdate=!0}},eo=class extends xn{constructor(t,e,n,s,r,a,o,l,c,h){t=t!==void 0?t:[],e=e!==void 0?e:js,super(t,e,n,s,r,a,o,l,c,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},mc=class extends xi{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new eo(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:Zn}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},s=new kr(5,5,5),r=new ln({name:"CubemapFromEquirect",uniforms:nr(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:an,blending:Oi});r.uniforms.tEquirect.value=e;let a=new Se(s,r),o=e.minFilter;return e.minFilter===cs&&(e.minFilter=Zn),new pc(1,10,this).update(t,a),e.minFilter=o,a.geometry.dispose(),a.material.dispose(),this}clear(t,e,n,s){let r=t.getRenderTarget();for(let a=0;a<6;a++)t.setRenderTarget(this,a),t.clear(e,n,s);t.setRenderTarget(r)}},ml=new G,Sp=new G,wp=new Ft,fi=class{constructor(t=new G(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=ml.subVectors(n,e).cross(Sp.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(ml),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||wp.getNormalMatrix(t),s=this.coplanarPoint(ml).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},es=new fs,La=new G,Vr=class{constructor(t=new fi,e=new fi,n=new fi,s=new fi,r=new fi,a=new fi){this.planes=[t,e,n,s,r,a]}set(t,e,n,s,r,a){let o=this.planes;return o[0].copy(t),o[1].copy(e),o[2].copy(n),o[3].copy(s),o[4].copy(r),o[5].copy(a),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=pi){let n=this.planes,s=t.elements,r=s[0],a=s[1],o=s[2],l=s[3],c=s[4],h=s[5],d=s[6],f=s[7],p=s[8],_=s[9],x=s[10],g=s[11],u=s[12],S=s[13],v=s[14],m=s[15];if(n[0].setComponents(l-r,f-c,g-p,m-u).normalize(),n[1].setComponents(l+r,f+c,g+p,m+u).normalize(),n[2].setComponents(l+a,f+h,g+_,m+S).normalize(),n[3].setComponents(l-a,f-h,g-_,m-S).normalize(),n[4].setComponents(l-o,f-d,g-x,m-v).normalize(),e===pi)n[5].setComponents(l+o,f+d,g+x,m+v).normalize();else if(e===Ya)n[5].setComponents(o,d,x,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),es.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),es.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(es)}intersectsSprite(t){return es.center.set(0,0,0),es.radius=.7071067811865476,es.applyMatrix4(t.matrixWorld),this.intersectsSphere(es)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(La.x=s.normal.x>0?t.max.x:t.min.x,La.y=s.normal.y>0?t.max.y:t.min.y,La.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(La)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};function gf(){let i=null,t=!1,e=null,n=null;function s(r,a){e(r,a),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function Tp(i){let t=new WeakMap;function e(o,l){let c=o.array,h=o.usage,d=c.byteLength,f=i.createBuffer();i.bindBuffer(l,f),i.bufferData(l,c,h),o.onUploadCallback();let p;if(c instanceof Float32Array)p=i.FLOAT;else if(c instanceof Uint16Array)o.isFloat16BufferAttribute?p=i.HALF_FLOAT:p=i.UNSIGNED_SHORT;else if(c instanceof Int16Array)p=i.SHORT;else if(c instanceof Uint32Array)p=i.UNSIGNED_INT;else if(c instanceof Int32Array)p=i.INT;else if(c instanceof Int8Array)p=i.BYTE;else if(c instanceof Uint8Array)p=i.UNSIGNED_BYTE;else if(c instanceof Uint8ClampedArray)p=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+c);return{buffer:f,type:p,bytesPerElement:c.BYTES_PER_ELEMENT,version:o.version,size:d}}function n(o,l,c){let h=l.array,d=l.updateRanges;if(i.bindBuffer(c,o),d.length===0)i.bufferSubData(c,0,h);else{d.sort((p,_)=>p.start-_.start);let f=0;for(let p=1;p<d.length;p++){let _=d[f],x=d[p];x.start<=_.start+_.count+1?_.count=Math.max(_.count,x.start+x.count-_.start):(++f,d[f]=x)}d.length=f+1;for(let p=0,_=d.length;p<_;p++){let x=d[p];i.bufferSubData(c,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}l.clearUpdateRanges()}l.onUploadCallback()}function s(o){return o.isInterleavedBufferAttribute&&(o=o.data),t.get(o)}function r(o){o.isInterleavedBufferAttribute&&(o=o.data);let l=t.get(o);l&&(i.deleteBuffer(l.buffer),t.delete(o))}function a(o,l){if(o.isInterleavedBufferAttribute&&(o=o.data),o.isGLBufferAttribute){let h=t.get(o);(!h||h.version<o.version)&&t.set(o,{buffer:o.buffer,type:o.type,bytesPerElement:o.elementSize,version:o.version});return}let c=t.get(o);if(c===void 0)t.set(o,e(o,l));else if(c.version<o.version){if(c.size!==o.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(c.buffer,o,l),c.version=o.version}}return{get:s,remove:r,update:a}}var vi=class i extends De{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,a=e/2,o=Math.floor(n),l=Math.floor(s),c=o+1,h=l+1,d=t/o,f=e/l,p=[],_=[],x=[],g=[];for(let u=0;u<h;u++){let S=u*f-a;for(let v=0;v<c;v++){let m=v*d-r;_.push(m,-S,0),x.push(0,0,1),g.push(v/o),g.push(1-u/l)}}for(let u=0;u<l;u++)for(let S=0;S<o;S++){let v=S+c*u,m=S+c*(u+1),A=S+1+c*(u+1),C=S+1+c*u;p.push(v,m,C),p.push(m,A,C)}this.setIndex(p),this.setAttribute("position",new we(_,3)),this.setAttribute("normal",new we(x,3)),this.setAttribute("uv",new we(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}},Ep=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ap=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Cp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Rp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Ip=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Pp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Lp=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Dp=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Up=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec3 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 ).rgb;
	}
#endif`,Np=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Fp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Op=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Bp=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,zp=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,kp=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Vp=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,Hp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Gp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Wp=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Xp=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,qp=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,Yp=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,Zp=`#if defined( USE_COLOR_ALPHA )
	vColor = vec4( 1.0 );
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec3( 1.0 );
#endif
#ifdef USE_COLOR
	vColor *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.xyz *= instanceColor.xyz;
#endif
#ifdef USE_BATCHING_COLOR
	vec3 batchingColor = getBatchingColor( getIndirectIndex( gl_DrawID ) );
	vColor.xyz *= batchingColor.xyz;
#endif`,Jp=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
mat3 transposeMat3( const in mat3 m ) {
	mat3 tmp;
	tmp[ 0 ] = vec3( m[ 0 ].x, m[ 1 ].x, m[ 2 ].x );
	tmp[ 1 ] = vec3( m[ 0 ].y, m[ 1 ].y, m[ 2 ].y );
	tmp[ 2 ] = vec3( m[ 0 ].z, m[ 1 ].z, m[ 2 ].z );
	return tmp;
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,$p=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,Kp=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,jp=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Qp=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,tm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,em=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,nm="gl_FragColor = linearToOutputTexel( gl_FragColor );",im=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,sm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
	#else
		vec4 envColor = vec4( 0.0 );
	#endif
	#ifdef ENVMAP_BLENDING_MULTIPLY
		outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_MIX )
		outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
	#elif defined( ENVMAP_BLENDING_ADD )
		outgoingLight += envColor.xyz * specularStrength * reflectivity;
	#endif
#endif`,rm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,am=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,om=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,lm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,cm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,hm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,um=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,fm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,dm=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,pm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,mm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,gm=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,_m=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,xm=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, roughness * roughness) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,vm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ym=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Mm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,bm=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Sm=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb * ( 1.0 - metalnessFactor );
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = mix( min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = mix( vec3( 0.04 ), diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.07, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,wm=`struct PhysicalMaterial {
	vec3 diffuseColor;
	float roughness;
	vec3 specularColor;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return saturate(v);
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColor;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transposeMat3( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float a = roughness < 0.25 ? -339.2 * r2 + 161.4 * roughness - 25.9 : -8.48 * r2 + 14.3 * roughness - 9.95;
	float b = roughness < 0.25 ? 44.0 * r2 - 23.7 * roughness + 3.26 : 1.97 * r2 - 3.27 * roughness + 0.72;
	float DG = exp( a * dotNV + b ) + ( roughness < 0.25 ? 0.0 : 0.1 * ( roughness - 0.25 ) );
	return saturate( DG * RECIPROCAL_PI );
}
vec2 DFGApprox( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	const vec4 c0 = vec4( - 1, - 0.0275, - 0.572, 0.022 );
	const vec4 c1 = vec4( 1, 0.0425, 1.04, - 0.04 );
	vec4 r = roughness * c0 + c1;
	float a004 = min( r.x * r.x, exp2( - 9.28 * dotNV ) ) * r.x + r.y;
	vec2 fab = vec2( - 1.04, 1.04 ) * a004 + r.zw;
	return fab;
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	vec2 fab = DFGApprox( normal, viewDir, roughness );
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColor * t2.x + ( vec3( 1.0 ) - material.specularColor ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseColor * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
	#endif
	vec3 singleScattering = vec3( 0.0 );
	vec3 multiScattering = vec3( 0.0 );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnel, material.roughness, singleScattering, multiScattering );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScattering, multiScattering );
	#endif
	vec3 totalScattering = singleScattering + multiScattering;
	vec3 diffuse = material.diffuseColor * ( 1.0 - max( max( totalScattering.r, totalScattering.g ), totalScattering.b ) );
	reflectedLight.indirectSpecular += radiance * singleScattering;
	reflectedLight.indirectSpecular += multiScattering * cosineWeightedIrradiance;
	reflectedLight.indirectDiffuse += diffuse * cosineWeightedIrradiance;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Tm=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnel = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Em=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD ) && defined( ENVMAP_TYPE_CUBE_UV )
		iblIrradiance += getIBLIrradiance( geometryNormal );
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Am=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Cm=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Rm=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Im=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Pm=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Lm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Dm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Um=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,Nm=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Fm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Om=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Bm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,zm=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,km=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Vm=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,Hm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Gm=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,Wm=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Xm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,qm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Ym=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Zm=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Jm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,$m=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Km=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,jm=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Qm=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,tg=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return depth * ( near - far ) - near;
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	return ( near * far ) / ( ( far - near ) * depth - far );
}`,eg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ng=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,ig=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,sg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,rg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,ag=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,og=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform sampler2D pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	float texture2DCompare( sampler2D depths, vec2 uv, float compare ) {
		return step( compare, unpackRGBAToDepth( texture2D( depths, uv ) ) );
	}
	vec2 texture2DDistribution( sampler2D shadow, vec2 uv ) {
		return unpackRGBATo2Half( texture2D( shadow, uv ) );
	}
	float VSMShadow (sampler2D shadow, vec2 uv, float compare ){
		float occlusion = 1.0;
		vec2 distribution = texture2DDistribution( shadow, uv );
		float hard_shadow = step( compare , distribution.x );
		if (hard_shadow != 1.0 ) {
			float distance = compare - distribution.x ;
			float variance = max( 0.00000, distribution.y * distribution.y );
			float softness_probability = variance / (variance + distance * distance );			softness_probability = clamp( ( softness_probability - 0.3 ) / ( 0.95 - 0.3 ), 0.0, 1.0 );			occlusion = clamp( max( hard_shadow, softness_probability ), 0.0, 1.0 );
		}
		return occlusion;
	}
	float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
		float shadow = 1.0;
		shadowCoord.xyz /= shadowCoord.w;
		shadowCoord.z += shadowBias;
		bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
		bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
		if ( frustumTest ) {
		#if defined( SHADOWMAP_TYPE_PCF )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx0 = - texelSize.x * shadowRadius;
			float dy0 = - texelSize.y * shadowRadius;
			float dx1 = + texelSize.x * shadowRadius;
			float dy1 = + texelSize.y * shadowRadius;
			float dx2 = dx0 / 2.0;
			float dy2 = dy0 / 2.0;
			float dx3 = dx1 / 2.0;
			float dy3 = dy1 / 2.0;
			shadow = (
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy2 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx2, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx3, dy3 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( 0.0, dy1 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, shadowCoord.xy + vec2( dx1, dy1 ), shadowCoord.z )
			) * ( 1.0 / 17.0 );
		#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
			vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
			float dx = texelSize.x;
			float dy = texelSize.y;
			vec2 uv = shadowCoord.xy;
			vec2 f = fract( uv * shadowMapSize + 0.5 );
			uv -= f * texelSize;
			shadow = (
				texture2DCompare( shadowMap, uv, shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( dx, 0.0 ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + vec2( 0.0, dy ), shadowCoord.z ) +
				texture2DCompare( shadowMap, uv + texelSize, shadowCoord.z ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, 0.0 ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 0.0 ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( -dx, dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, dy ), shadowCoord.z ),
					 f.x ) +
				mix( texture2DCompare( shadowMap, uv + vec2( 0.0, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( 0.0, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( texture2DCompare( shadowMap, uv + vec2( dx, -dy ), shadowCoord.z ),
					 texture2DCompare( shadowMap, uv + vec2( dx, 2.0 * dy ), shadowCoord.z ),
					 f.y ) +
				mix( mix( texture2DCompare( shadowMap, uv + vec2( -dx, -dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, -dy ), shadowCoord.z ),
						  f.x ),
					 mix( texture2DCompare( shadowMap, uv + vec2( -dx, 2.0 * dy ), shadowCoord.z ),
						  texture2DCompare( shadowMap, uv + vec2( 2.0 * dx, 2.0 * dy ), shadowCoord.z ),
						  f.x ),
					 f.y )
			) * ( 1.0 / 9.0 );
		#elif defined( SHADOWMAP_TYPE_VSM )
			shadow = VSMShadow( shadowMap, shadowCoord.xy, shadowCoord.z );
		#else
			shadow = texture2DCompare( shadowMap, shadowCoord.xy, shadowCoord.z );
		#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	vec2 cubeToUV( vec3 v, float texelSizeY ) {
		vec3 absV = abs( v );
		float scaleToCube = 1.0 / max( absV.x, max( absV.y, absV.z ) );
		absV *= scaleToCube;
		v *= scaleToCube * ( 1.0 - 2.0 * texelSizeY );
		vec2 planar = v.xy;
		float almostATexel = 1.5 * texelSizeY;
		float almostOne = 1.0 - almostATexel;
		if ( absV.z >= almostOne ) {
			if ( v.z > 0.0 )
				planar.x = 4.0 - v.x;
		} else if ( absV.x >= almostOne ) {
			float signX = sign( v.x );
			planar.x = v.z * signX + 2.0 * signX;
		} else if ( absV.y >= almostOne ) {
			float signY = sign( v.y );
			planar.x = v.x + 2.0 * signY + 2.0;
			planar.y = v.z * signY - 2.0;
		}
		return vec2( 0.125, 0.25 ) * planar + vec2( 0.375, 0.75 );
	}
	float getPointShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		
		float lightToPositionLength = length( lightToPosition );
		if ( lightToPositionLength - shadowCameraFar <= 0.0 && lightToPositionLength - shadowCameraNear >= 0.0 ) {
			float dp = ( lightToPositionLength - shadowCameraNear ) / ( shadowCameraFar - shadowCameraNear );			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			vec2 texelSize = vec2( 1.0 ) / ( shadowMapSize * vec2( 4.0, 2.0 ) );
			#if defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_PCF_SOFT ) || defined( SHADOWMAP_TYPE_VSM )
				vec2 offset = vec2( - 1, 1 ) * shadowRadius * texelSize.y;
				shadow = (
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yyx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxy, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.xxx, texelSize.y ), dp ) +
					texture2DCompare( shadowMap, cubeToUV( bd3D + offset.yxx, texelSize.y ), dp )
				) * ( 1.0 / 9.0 );
			#else
				shadow = texture2DCompare( shadowMap, cubeToUV( bd3D, texelSize.y ), dp );
			#endif
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
#endif`,lg=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,cg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,hg=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,ug=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,fg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,dg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,pg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,mg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,gg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,_g=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,xg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,vg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseColor, material.specularColor, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,yg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
		
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
		
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		
		#else
		
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Mg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,bg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Sg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,wg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Tg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Eg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ag=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Cg=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Rg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ig=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Pg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Lg=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	float fragCoordZ = 0.5 * vHighPrecisionZW[0] / vHighPrecisionZW[1] + 0.5;
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Dg=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Ug=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = packDepthToRGBA( dist );
}`,Ng=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Fg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Og=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Bg=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,zg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,kg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Vg=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Hg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Gg=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,Wg=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,qg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <packing>
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( packNormalToRGB( normal ), diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Yg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Zg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Jg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,$g=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
		float sheenEnergyComp = 1.0 - 0.157 * max3( material.sheenColor );
		outgoingLight = outgoingLight * sheenEnergyComp + sheenSpecularDirect + sheenSpecularIndirect;
	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kg=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,jg=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <packing>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Qg=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,t0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,e0=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,n0=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <packing>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,i0=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,s0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Bt={alphahash_fragment:Ep,alphahash_pars_fragment:Ap,alphamap_fragment:Cp,alphamap_pars_fragment:Rp,alphatest_fragment:Ip,alphatest_pars_fragment:Pp,aomap_fragment:Lp,aomap_pars_fragment:Dp,batching_pars_vertex:Up,batching_vertex:Np,begin_vertex:Fp,beginnormal_vertex:Op,bsdfs:Bp,iridescence_fragment:zp,bumpmap_pars_fragment:kp,clipping_planes_fragment:Vp,clipping_planes_pars_fragment:Hp,clipping_planes_pars_vertex:Gp,clipping_planes_vertex:Wp,color_fragment:Xp,color_pars_fragment:qp,color_pars_vertex:Yp,color_vertex:Zp,common:Jp,cube_uv_reflection_fragment:$p,defaultnormal_vertex:Kp,displacementmap_pars_vertex:jp,displacementmap_vertex:Qp,emissivemap_fragment:tm,emissivemap_pars_fragment:em,colorspace_fragment:nm,colorspace_pars_fragment:im,envmap_fragment:sm,envmap_common_pars_fragment:rm,envmap_pars_fragment:am,envmap_pars_vertex:om,envmap_physical_pars_fragment:xm,envmap_vertex:lm,fog_vertex:cm,fog_pars_vertex:hm,fog_fragment:um,fog_pars_fragment:fm,gradientmap_pars_fragment:dm,lightmap_pars_fragment:pm,lights_lambert_fragment:mm,lights_lambert_pars_fragment:gm,lights_pars_begin:_m,lights_toon_fragment:vm,lights_toon_pars_fragment:ym,lights_phong_fragment:Mm,lights_phong_pars_fragment:bm,lights_physical_fragment:Sm,lights_physical_pars_fragment:wm,lights_fragment_begin:Tm,lights_fragment_maps:Em,lights_fragment_end:Am,logdepthbuf_fragment:Cm,logdepthbuf_pars_fragment:Rm,logdepthbuf_pars_vertex:Im,logdepthbuf_vertex:Pm,map_fragment:Lm,map_pars_fragment:Dm,map_particle_fragment:Um,map_particle_pars_fragment:Nm,metalnessmap_fragment:Fm,metalnessmap_pars_fragment:Om,morphinstance_vertex:Bm,morphcolor_vertex:zm,morphnormal_vertex:km,morphtarget_pars_vertex:Vm,morphtarget_vertex:Hm,normal_fragment_begin:Gm,normal_fragment_maps:Wm,normal_pars_fragment:Xm,normal_pars_vertex:qm,normal_vertex:Ym,normalmap_pars_fragment:Zm,clearcoat_normal_fragment_begin:Jm,clearcoat_normal_fragment_maps:$m,clearcoat_pars_fragment:Km,iridescence_pars_fragment:jm,opaque_fragment:Qm,packing:tg,premultiplied_alpha_fragment:eg,project_vertex:ng,dithering_fragment:ig,dithering_pars_fragment:sg,roughnessmap_fragment:rg,roughnessmap_pars_fragment:ag,shadowmap_pars_fragment:og,shadowmap_pars_vertex:lg,shadowmap_vertex:cg,shadowmask_pars_fragment:hg,skinbase_vertex:ug,skinning_pars_vertex:fg,skinning_vertex:dg,skinnormal_vertex:pg,specularmap_fragment:mg,specularmap_pars_fragment:gg,tonemapping_fragment:_g,tonemapping_pars_fragment:xg,transmission_fragment:vg,transmission_pars_fragment:yg,uv_pars_fragment:Mg,uv_pars_vertex:bg,uv_vertex:Sg,worldpos_vertex:wg,background_vert:Tg,background_frag:Eg,backgroundCube_vert:Ag,backgroundCube_frag:Cg,cube_vert:Rg,cube_frag:Ig,depth_vert:Pg,depth_frag:Lg,distanceRGBA_vert:Dg,distanceRGBA_frag:Ug,equirect_vert:Ng,equirect_frag:Fg,linedashed_vert:Og,linedashed_frag:Bg,meshbasic_vert:zg,meshbasic_frag:kg,meshlambert_vert:Vg,meshlambert_frag:Hg,meshmatcap_vert:Gg,meshmatcap_frag:Wg,meshnormal_vert:Xg,meshnormal_frag:qg,meshphong_vert:Yg,meshphong_frag:Zg,meshphysical_vert:Jg,meshphysical_frag:$g,meshtoon_vert:Kg,meshtoon_frag:jg,points_vert:Qg,points_frag:t0,shadow_vert:e0,shadow_frag:n0,sprite_vert:i0,sprite_frag:s0},at={common:{diffuse:{value:new Tt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Ft}},envmap:{envMap:{value:null},envMapRotation:{value:new Ft},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Ft}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Ft}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Ft},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Ft},normalScale:{value:new jt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Ft},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Ft}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Ft}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Ft}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Tt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Tt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0},uvTransform:{value:new Ft}},sprite:{diffuse:{value:new Tt(16777215)},opacity:{value:1},center:{value:new jt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Ft},alphaMap:{value:null},alphaMapTransform:{value:new Ft},alphaTest:{value:0}}},Yn={basic:{uniforms:je([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.fog]),vertexShader:Bt.meshbasic_vert,fragmentShader:Bt.meshbasic_frag},lambert:{uniforms:je([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.fog,at.lights,{emissive:{value:new Tt(0)}}]),vertexShader:Bt.meshlambert_vert,fragmentShader:Bt.meshlambert_frag},phong:{uniforms:je([at.common,at.specularmap,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.fog,at.lights,{emissive:{value:new Tt(0)},specular:{value:new Tt(1118481)},shininess:{value:30}}]),vertexShader:Bt.meshphong_vert,fragmentShader:Bt.meshphong_frag},standard:{uniforms:je([at.common,at.envmap,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.roughnessmap,at.metalnessmap,at.fog,at.lights,{emissive:{value:new Tt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Bt.meshphysical_vert,fragmentShader:Bt.meshphysical_frag},toon:{uniforms:je([at.common,at.aomap,at.lightmap,at.emissivemap,at.bumpmap,at.normalmap,at.displacementmap,at.gradientmap,at.fog,at.lights,{emissive:{value:new Tt(0)}}]),vertexShader:Bt.meshtoon_vert,fragmentShader:Bt.meshtoon_frag},matcap:{uniforms:je([at.common,at.bumpmap,at.normalmap,at.displacementmap,at.fog,{matcap:{value:null}}]),vertexShader:Bt.meshmatcap_vert,fragmentShader:Bt.meshmatcap_frag},points:{uniforms:je([at.points,at.fog]),vertexShader:Bt.points_vert,fragmentShader:Bt.points_frag},dashed:{uniforms:je([at.common,at.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Bt.linedashed_vert,fragmentShader:Bt.linedashed_frag},depth:{uniforms:je([at.common,at.displacementmap]),vertexShader:Bt.depth_vert,fragmentShader:Bt.depth_frag},normal:{uniforms:je([at.common,at.bumpmap,at.normalmap,at.displacementmap,{opacity:{value:1}}]),vertexShader:Bt.meshnormal_vert,fragmentShader:Bt.meshnormal_frag},sprite:{uniforms:je([at.sprite,at.fog]),vertexShader:Bt.sprite_vert,fragmentShader:Bt.sprite_frag},background:{uniforms:{uvTransform:{value:new Ft},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Bt.background_vert,fragmentShader:Bt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Ft}},vertexShader:Bt.backgroundCube_vert,fragmentShader:Bt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Bt.cube_vert,fragmentShader:Bt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Bt.equirect_vert,fragmentShader:Bt.equirect_frag},distanceRGBA:{uniforms:je([at.common,at.displacementmap,{referencePosition:{value:new G},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Bt.distanceRGBA_vert,fragmentShader:Bt.distanceRGBA_frag},shadow:{uniforms:je([at.lights,at.fog,{color:{value:new Tt(0)},opacity:{value:1}}]),vertexShader:Bt.shadow_vert,fragmentShader:Bt.shadow_frag}};Yn.physical={uniforms:je([Yn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Ft},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Ft},clearcoatNormalScale:{value:new jt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Ft},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Ft},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Ft},sheen:{value:0},sheenColor:{value:new Tt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Ft},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Ft},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Ft},transmissionSamplerSize:{value:new jt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Ft},attenuationDistance:{value:0},attenuationColor:{value:new Tt(0)},specularColor:{value:new Tt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Ft},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Ft},anisotropyVector:{value:new jt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Ft}}]),vertexShader:Bt.meshphysical_vert,fragmentShader:Bt.meshphysical_frag};var Da={r:0,b:0,g:0},ns=new vn,r0=new xe;function a0(i,t,e,n,s,r,a){let o=new Tt(0),l=r===!0?0:1,c,h,d=null,f=0,p=null;function _(S){let v=S.isScene===!0?S.background:null;return v&&v.isTexture&&(v=(S.backgroundBlurriness>0?e:t).get(v)),v}function x(S){let v=!1,m=_(S);m===null?u(o,l):m&&m.isColor&&(u(m,1),v=!0);let A=i.xr.getEnvironmentBlendMode();A==="additive"?n.buffers.color.setClear(0,0,0,1,a):A==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,a),(i.autoClear||v)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function g(S,v){let m=_(v);m&&(m.isCubeTexture||m.mapping===_o)?(h===void 0&&(h=new Se(new kr(1,1,1),new ln({name:"BackgroundCubeMaterial",uniforms:nr(Yn.backgroundCube.uniforms),vertexShader:Yn.backgroundCube.vertexShader,fragmentShader:Yn.backgroundCube.fragmentShader,side:an,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(A,C,R){this.matrixWorld.copyPosition(R.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),ns.copy(v.backgroundRotation),ns.x*=-1,ns.y*=-1,ns.z*=-1,m.isCubeTexture&&m.isRenderTargetTexture===!1&&(ns.y*=-1,ns.z*=-1),h.material.uniforms.envMap.value=m,h.material.uniforms.flipEnvMap.value=m.isCubeTexture&&m.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(r0.makeRotationFromEuler(ns)),h.material.toneMapped=$t.getTransfer(m.colorSpace)!==re,(d!==m||f!==m.version||p!==i.toneMapping)&&(h.material.needsUpdate=!0,d=m,f=m.version,p=i.toneMapping),h.layers.enableAll(),S.unshift(h,h.geometry,h.material,0,0,null)):m&&m.isTexture&&(c===void 0&&(c=new Se(new vi(2,2),new ln({name:"BackgroundMaterial",uniforms:nr(Yn.background.uniforms),vertexShader:Yn.background.vertexShader,fragmentShader:Yn.background.fragmentShader,side:zi,depthTest:!1,depthWrite:!1,fog:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(c)),c.material.uniforms.t2D.value=m,c.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,c.material.toneMapped=$t.getTransfer(m.colorSpace)!==re,m.matrixAutoUpdate===!0&&m.updateMatrix(),c.material.uniforms.uvTransform.value.copy(m.matrix),(d!==m||f!==m.version||p!==i.toneMapping)&&(c.material.needsUpdate=!0,d=m,f=m.version,p=i.toneMapping),c.layers.enableAll(),S.unshift(c,c.geometry,c.material,0,0,null))}function u(S,v){S.getRGB(Da,mf(i)),n.buffers.color.setClear(Da.r,Da.g,Da.b,v,a)}return{getClearColor:function(){return o},setClearColor:function(S,v=1){o.set(S),l=v,u(o,l)},getClearAlpha:function(){return l},setClearAlpha:function(S){l=S,u(o,l)},render:x,addToRenderList:g}}function o0(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,a=!1;function o(y,L,H,z,E){let I=!1,w=d(z,H,L);r!==w&&(r=w,c(r.object)),I=p(y,z,H,E),I&&_(y,z,H,E),E!==null&&t.update(E,i.ELEMENT_ARRAY_BUFFER),(I||a)&&(a=!1,m(y,L,H,z),E!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(E).buffer))}function l(){return i.createVertexArray()}function c(y){return i.bindVertexArray(y)}function h(y){return i.deleteVertexArray(y)}function d(y,L,H){let z=H.wireframe===!0,E=n[y.id];E===void 0&&(E={},n[y.id]=E);let I=E[L.id];I===void 0&&(I={},E[L.id]=I);let w=I[z];return w===void 0&&(w=f(l()),I[z]=w),w}function f(y){let L=[],H=[],z=[];for(let E=0;E<e;E++)L[E]=0,H[E]=0,z[E]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:L,enabledAttributes:H,attributeDivisors:z,object:y,attributes:{},index:null}}function p(y,L,H,z){let E=r.attributes,I=L.attributes,w=0,N=H.getAttributes();for(let D in N)if(N[D].location>=0){let Z=E[D],nt=I[D];if(nt===void 0&&(D==="instanceMatrix"&&y.instanceMatrix&&(nt=y.instanceMatrix),D==="instanceColor"&&y.instanceColor&&(nt=y.instanceColor)),Z===void 0||Z.attribute!==nt||nt&&Z.data!==nt.data)return!0;w++}return r.attributesNum!==w||r.index!==z}function _(y,L,H,z){let E={},I=L.attributes,w=0,N=H.getAttributes();for(let D in N)if(N[D].location>=0){let Z=I[D];Z===void 0&&(D==="instanceMatrix"&&y.instanceMatrix&&(Z=y.instanceMatrix),D==="instanceColor"&&y.instanceColor&&(Z=y.instanceColor));let nt={};nt.attribute=Z,Z&&Z.data&&(nt.data=Z.data),E[D]=nt,w++}r.attributes=E,r.attributesNum=w,r.index=z}function x(){let y=r.newAttributes;for(let L=0,H=y.length;L<H;L++)y[L]=0}function g(y){u(y,0)}function u(y,L){let H=r.newAttributes,z=r.enabledAttributes,E=r.attributeDivisors;H[y]=1,z[y]===0&&(i.enableVertexAttribArray(y),z[y]=1),E[y]!==L&&(i.vertexAttribDivisor(y,L),E[y]=L)}function S(){let y=r.newAttributes,L=r.enabledAttributes;for(let H=0,z=L.length;H<z;H++)L[H]!==y[H]&&(i.disableVertexAttribArray(H),L[H]=0)}function v(y,L,H,z,E,I,w){w===!0?i.vertexAttribIPointer(y,L,H,E,I):i.vertexAttribPointer(y,L,H,z,E,I)}function m(y,L,H,z){x();let E=z.attributes,I=H.getAttributes(),w=L.defaultAttributeValues;for(let N in I){let D=I[N];if(D.location>=0){let X=E[N];if(X===void 0&&(N==="instanceMatrix"&&y.instanceMatrix&&(X=y.instanceMatrix),N==="instanceColor"&&y.instanceColor&&(X=y.instanceColor)),X!==void 0){let Z=X.normalized,nt=X.itemSize,_t=t.get(X);if(_t===void 0)continue;let Gt=_t.buffer,$=_t.type,it=_t.bytesPerElement,gt=$===i.INT||$===i.UNSIGNED_INT||X.gpuType===Hc;if(X.isInterleavedBufferAttribute){let ot=X.data,Rt=ot.stride,Dt=X.offset;if(ot.isInstancedInterleavedBuffer){for(let kt=0;kt<D.locationSize;kt++)u(D.location+kt,ot.meshPerAttribute);y.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=ot.meshPerAttribute*ot.count)}else for(let kt=0;kt<D.locationSize;kt++)g(D.location+kt);i.bindBuffer(i.ARRAY_BUFFER,Gt);for(let kt=0;kt<D.locationSize;kt++)v(D.location+kt,nt/D.locationSize,$,Z,Rt*it,(Dt+nt/D.locationSize*kt)*it,gt)}else{if(X.isInstancedBufferAttribute){for(let ot=0;ot<D.locationSize;ot++)u(D.location+ot,X.meshPerAttribute);y.isInstancedMesh!==!0&&z._maxInstanceCount===void 0&&(z._maxInstanceCount=X.meshPerAttribute*X.count)}else for(let ot=0;ot<D.locationSize;ot++)g(D.location+ot);i.bindBuffer(i.ARRAY_BUFFER,Gt);for(let ot=0;ot<D.locationSize;ot++)v(D.location+ot,nt/D.locationSize,$,Z,nt*it,nt/D.locationSize*ot*it,gt)}}else if(w!==void 0){let Z=w[N];if(Z!==void 0)switch(Z.length){case 2:i.vertexAttrib2fv(D.location,Z);break;case 3:i.vertexAttrib3fv(D.location,Z);break;case 4:i.vertexAttrib4fv(D.location,Z);break;default:i.vertexAttrib1fv(D.location,Z)}}}}S()}function A(){U();for(let y in n){let L=n[y];for(let H in L){let z=L[H];for(let E in z)h(z[E].object),delete z[E];delete L[H]}delete n[y]}}function C(y){if(n[y.id]===void 0)return;let L=n[y.id];for(let H in L){let z=L[H];for(let E in z)h(z[E].object),delete z[E];delete L[H]}delete n[y.id]}function R(y){for(let L in n){let H=n[L];if(H[y.id]===void 0)continue;let z=H[y.id];for(let E in z)h(z[E].object),delete z[E];delete H[y.id]}}function U(){b(),a=!0,r!==s&&(r=s,c(r.object))}function b(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:o,reset:U,resetDefaultState:b,dispose:A,releaseStatesOfGeometry:C,releaseStatesOfProgram:R,initAttributes:x,enableAttribute:g,disableUnusedAttributes:S}}function l0(i,t,e){let n;function s(c){n=c}function r(c,h){i.drawArrays(n,c,h),e.update(h,n,1)}function a(c,h,d){d!==0&&(i.drawArraysInstanced(n,c,h,d),e.update(h,n,d))}function o(c,h,d){if(d===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,c,0,h,0,d);let p=0;for(let _=0;_<d;_++)p+=h[_];e.update(p,n,1)}function l(c,h,d,f){if(d===0)return;let p=t.get("WEBGL_multi_draw");if(p===null)for(let _=0;_<c.length;_++)a(c[_],h[_],f[_]);else{p.multiDrawArraysInstancedWEBGL(n,c,0,h,0,f,0,d);let _=0;for(let x=0;x<d;x++)_+=h[x]*f[x];e.update(_,n,1)}}this.setMode=s,this.render=r,this.renderInstances=a,this.renderMultiDraw=o,this.renderMultiDrawInstances=l}function c0(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let R=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(R.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function a(R){return!(R!==On&&n.convert(R)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function o(R){let U=R===Xr&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(R!==_i&&n.convert(R)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&R!==di&&!U)}function l(R){if(R==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";R="mediump"}return R==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let c=e.precision!==void 0?e.precision:"highp",h=l(c);h!==c&&(console.warn("THREE.WebGLRenderer:",c,"not supported, using",h,"instead."),c=h);let d=e.logarithmicDepthBuffer===!0,f=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control"),p=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),_=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),u=i.getParameter(i.MAX_VERTEX_ATTRIBS),S=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),v=i.getParameter(i.MAX_VARYING_VECTORS),m=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),A=_>0,C=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:l,textureFormatReadable:a,textureTypeReadable:o,precision:c,logarithmicDepthBuffer:d,reverseDepthBuffer:f,maxTextures:p,maxVertexTextures:_,maxTextureSize:x,maxCubemapSize:g,maxAttributes:u,maxVertexUniforms:S,maxVaryings:v,maxFragmentUniforms:m,vertexTextures:A,maxSamples:C}}function h0(i){let t=this,e=null,n=0,s=!1,r=!1,a=new fi,o=new Ft,l={value:null,needsUpdate:!1};this.uniform=l,this.numPlanes=0,this.numIntersection=0,this.init=function(d,f){let p=d.length!==0||f||n!==0||s;return s=f,n=d.length,p},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(d,f){e=h(d,f,0)},this.setState=function(d,f,p){let _=d.clippingPlanes,x=d.clipIntersection,g=d.clipShadows,u=i.get(d);if(!s||_===null||_.length===0||r&&!g)r?h(null):c();else{let S=r?0:n,v=S*4,m=u.clippingState||null;l.value=m,m=h(_,f,v,p);for(let A=0;A!==v;++A)m[A]=e[A];u.clippingState=m,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=S}};function c(){l.value!==e&&(l.value=e,l.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(d,f,p,_){let x=d!==null?d.length:0,g=null;if(x!==0){if(g=l.value,_!==!0||g===null){let u=p+x*4,S=f.matrixWorldInverse;o.getNormalMatrix(S),(g===null||g.length<u)&&(g=new Float32Array(u));for(let v=0,m=p;v!==x;++v,m+=4)a.copy(d[v]).applyMatrix4(S,o),a.normal.toArray(g,m),g[m+3]=a.constant}l.value=g,l.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,g}}function u0(i){let t=new WeakMap;function e(a,o){return o===Dl?a.mapping=js:o===Ul&&(a.mapping=Qs),a}function n(a){if(a&&a.isTexture){let o=a.mapping;if(o===Dl||o===Ul)if(t.has(a)){let l=t.get(a).texture;return e(l,a.mapping)}else{let l=a.image;if(l&&l.height>0){let c=new mc(l.height);return c.fromEquirectangularTexture(i,a),t.set(a,c),a.addEventListener("dispose",s),e(c.texture,a.mapping)}else return null}}return a}function s(a){let o=a.target;o.removeEventListener("dispose",s);let l=t.get(o);l!==void 0&&(t.delete(o),l.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var no=class extends to{constructor(t=-1,e=1,n=1,s=-1,r=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=a,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,a=n+t,o=s+e,l=s-e;if(this.view!==null&&this.view.enabled){let c=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=c*this.view.offsetX,a=r+c*this.view.width,o-=h*this.view.offsetY,l=o-h*this.view.height}this.projectionMatrix.makeOrthographic(r,a,o,l,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},qs=4,Mu=[.125,.215,.35,.446,.526,.582],os=20,gl=new no,bu=new Tt,_l=null,xl=0,vl=0,yl=!1,ss=(1+Math.sqrt(5))/2,Xs=1/ss,Su=[new G(-ss,Xs,0),new G(ss,Xs,0),new G(-Xs,0,ss),new G(Xs,0,ss),new G(0,ss,-Xs),new G(0,ss,Xs),new G(-1,1,-1),new G(1,1,-1),new G(-1,1,1),new G(1,1,1)],io=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100){_l=this._renderer.getRenderTarget(),xl=this._renderer.getActiveCubeFace(),vl=this._renderer.getActiveMipmapLevel(),yl=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,n,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Eu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Tu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(_l,xl,vl),this._renderer.xr.enabled=yl,t.scissorTest=!1,Ua(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===js||t.mapping===Qs?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),_l=this._renderer.getRenderTarget(),xl=this._renderer.getActiveCubeFace(),vl=this._renderer.getActiveMipmapLevel(),yl=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:Zn,minFilter:Zn,generateMipmaps:!1,type:Xr,format:On,colorSpace:lr,depthBuffer:!1},s=wu(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=wu(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=f0(r)),this._blurMaterial=d0(r,t,e)}return s}_compileMaterial(t){let e=new Se(this._lodPlanes[0],t);this._renderer.compile(e,gl)}_sceneToCubeUV(t,e,n,s){let o=new Xe(90,1,e,n),l=[1,-1,1,1,1,1],c=[1,1,1,-1,-1,-1],h=this._renderer,d=h.autoClear,f=h.toneMapping;h.getClearColor(bu),h.toneMapping=Bi,h.autoClear=!1;let p=new Kn({name:"PMREM.Background",side:an,depthWrite:!1,depthTest:!1}),_=new Se(new kr,p),x=!1,g=t.background;g?g.isColor&&(p.color.copy(g),t.background=null,x=!0):(p.color.copy(bu),x=!0);for(let u=0;u<6;u++){let S=u%3;S===0?(o.up.set(0,l[u],0),o.lookAt(c[u],0,0)):S===1?(o.up.set(0,0,l[u]),o.lookAt(0,c[u],0)):(o.up.set(0,l[u],0),o.lookAt(0,0,c[u]));let v=this._cubeSize;Ua(s,S*v,u>2?v:0,v,v),h.setRenderTarget(s),x&&h.render(_,o),h.render(t,o)}_.geometry.dispose(),_.material.dispose(),h.toneMapping=f,h.autoClear=d,t.background=g}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===js||t.mapping===Qs;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Eu()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Tu());let r=s?this._cubemapMaterial:this._equirectMaterial,a=new Se(this._lodPlanes[0],r),o=r.uniforms;o.envMap.value=t;let l=this._cubeSize;Ua(e,0,0,3*l,2*l),n.setRenderTarget(e),n.render(a,gl)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let a=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),o=Su[(s-r-1)%Su.length];this._blur(t,r-1,r,a,o)}e.autoClear=n}_blur(t,e,n,s,r){let a=this._pingPongRenderTarget;this._halfBlur(t,a,e,n,s,"latitudinal",r),this._halfBlur(a,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,a,o){let l=this._renderer,c=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,d=new Se(this._lodPlanes[s],c),f=c.uniforms,p=this._sizeLods[n]-1,_=isFinite(r)?Math.PI/(2*p):2*Math.PI/(2*os-1),x=r/_,g=isFinite(r)?1+Math.floor(h*x):os;g>os&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${os}`);let u=[],S=0;for(let R=0;R<os;++R){let U=R/x,b=Math.exp(-U*U/2);u.push(b),R===0?S+=b:R<g&&(S+=2*b)}for(let R=0;R<u.length;R++)u[R]=u[R]/S;f.envMap.value=t.texture,f.samples.value=g,f.weights.value=u,f.latitudinal.value=a==="latitudinal",o&&(f.poleAxis.value=o);let{_lodMax:v}=this;f.dTheta.value=_,f.mipInt.value=v-n;let m=this._sizeLods[s],A=3*m*(s>v-qs?s-v+qs:0),C=4*(this._cubeSize-m);Ua(e,A,C,3*m,2*m),l.setRenderTarget(e),l.render(d,gl)}};function f0(i){let t=[],e=[],n=[],s=i,r=i-qs+1+Mu.length;for(let a=0;a<r;a++){let o=Math.pow(2,s);e.push(o);let l=1/o;a>i-qs?l=Mu[a-i+qs-1]:a===0&&(l=0),n.push(l);let c=1/(o-2),h=-c,d=1+c,f=[h,h,d,h,d,d,h,h,d,d,h,d],p=6,_=6,x=3,g=2,u=1,S=new Float32Array(x*_*p),v=new Float32Array(g*_*p),m=new Float32Array(u*_*p);for(let C=0;C<p;C++){let R=C%3*2/3-1,U=C>2?0:-1,b=[R,U,0,R+2/3,U,0,R+2/3,U+1,0,R,U,0,R+2/3,U+1,0,R,U+1,0];S.set(b,x*_*C),v.set(f,g*_*C);let y=[C,C,C,C,C,C];m.set(y,u*_*C)}let A=new De;A.setAttribute("position",new on(S,x)),A.setAttribute("uv",new on(v,g)),A.setAttribute("faceIndex",new on(m,u)),t.push(A),s>qs&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function wu(i,t,e){let n=new xi(i,t,e);return n.texture.mapping=_o,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Ua(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function d0(i,t,e){let n=new Float32Array(os),s=new G(0,1,0);return new ln({name:"SphericalGaussianBlur",defines:{n:os,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Jc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:Oi,depthTest:!1,depthWrite:!1})}function Tu(){return new ln({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Jc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:Oi,depthTest:!1,depthWrite:!1})}function Eu(){return new ln({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Jc(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:Oi,depthTest:!1,depthWrite:!1})}function Jc(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}function p0(i){let t=new WeakMap,e=null;function n(o){if(o&&o.isTexture){let l=o.mapping,c=l===Dl||l===Ul,h=l===js||l===Qs;if(c||h){let d=t.get(o),f=d!==void 0?d.texture.pmremVersion:0;if(o.isRenderTargetTexture&&o.pmremVersion!==f)return e===null&&(e=new io(i)),d=c?e.fromEquirectangular(o,d):e.fromCubemap(o,d),d.texture.pmremVersion=o.pmremVersion,t.set(o,d),d.texture;if(d!==void 0)return d.texture;{let p=o.image;return c&&p&&p.height>0||h&&p&&s(p)?(e===null&&(e=new io(i)),d=c?e.fromEquirectangular(o):e.fromCubemap(o),d.texture.pmremVersion=o.pmremVersion,t.set(o,d),o.addEventListener("dispose",r),d.texture):null}}}return o}function s(o){let l=0,c=6;for(let h=0;h<c;h++)o[h]!==void 0&&l++;return l===c}function r(o){let l=o.target;l.removeEventListener("dispose",r);let c=t.get(l);c!==void 0&&(t.delete(l),c.dispose())}function a(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:a}}function m0(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&Ur("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function g0(i,t,e,n){let s={},r=new WeakMap;function a(d){let f=d.target;f.index!==null&&t.remove(f.index);for(let _ in f.attributes)t.remove(f.attributes[_]);for(let _ in f.morphAttributes){let x=f.morphAttributes[_];for(let g=0,u=x.length;g<u;g++)t.remove(x[g])}f.removeEventListener("dispose",a),delete s[f.id];let p=r.get(f);p&&(t.remove(p),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function o(d,f){return s[f.id]===!0||(f.addEventListener("dispose",a),s[f.id]=!0,e.memory.geometries++),f}function l(d){let f=d.attributes;for(let _ in f)t.update(f[_],i.ARRAY_BUFFER);let p=d.morphAttributes;for(let _ in p){let x=p[_];for(let g=0,u=x.length;g<u;g++)t.update(x[g],i.ARRAY_BUFFER)}}function c(d){let f=[],p=d.index,_=d.attributes.position,x=0;if(p!==null){let S=p.array;x=p.version;for(let v=0,m=S.length;v<m;v+=3){let A=S[v+0],C=S[v+1],R=S[v+2];f.push(A,C,C,R,R,A)}}else if(_!==void 0){let S=_.array;x=_.version;for(let v=0,m=S.length/3-1;v<m;v+=3){let A=v+0,C=v+1,R=v+2;f.push(A,C,C,R,R,A)}}else return;let g=new(df(f)?Qa:ja)(f,1);g.version=x;let u=r.get(d);u&&t.remove(u),r.set(d,g)}function h(d){let f=r.get(d);if(f){let p=d.index;p!==null&&f.version<p.version&&c(d)}else c(d);return r.get(d)}return{get:o,update:l,getWireframeAttribute:h}}function _0(i,t,e){let n;function s(f){n=f}let r,a;function o(f){r=f.type,a=f.bytesPerElement}function l(f,p){i.drawElements(n,p,r,f*a),e.update(p,n,1)}function c(f,p,_){_!==0&&(i.drawElementsInstanced(n,p,r,f*a,_),e.update(p,n,_))}function h(f,p,_){if(_===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,p,0,r,f,0,_);let g=0;for(let u=0;u<_;u++)g+=p[u];e.update(g,n,1)}function d(f,p,_,x){if(_===0)return;let g=t.get("WEBGL_multi_draw");if(g===null)for(let u=0;u<f.length;u++)c(f[u]/a,p[u],x[u]);else{g.multiDrawElementsInstancedWEBGL(n,p,0,r,f,0,x,0,_);let u=0;for(let S=0;S<_;S++)u+=p[S]*x[S];e.update(u,n,1)}}this.setMode=s,this.setIndex=o,this.render=l,this.renderInstances=c,this.renderMultiDraw=h,this.renderMultiDrawInstances=d}function x0(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,a,o){switch(e.calls++,a){case i.TRIANGLES:e.triangles+=o*(r/3);break;case i.LINES:e.lines+=o*(r/2);break;case i.LINE_STRIP:e.lines+=o*(r-1);break;case i.LINE_LOOP:e.lines+=o*r;break;case i.POINTS:e.points+=o*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",a);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function v0(i,t,e){let n=new WeakMap,s=new be;function r(a,o,l){let c=a.morphTargetInfluences,h=o.morphAttributes.position||o.morphAttributes.normal||o.morphAttributes.color,d=h!==void 0?h.length:0,f=n.get(o);if(f===void 0||f.count!==d){let b=function(){R.dispose(),n.delete(o),o.removeEventListener("dispose",b)};f!==void 0&&f.texture.dispose();let p=o.morphAttributes.position!==void 0,_=o.morphAttributes.normal!==void 0,x=o.morphAttributes.color!==void 0,g=o.morphAttributes.position||[],u=o.morphAttributes.normal||[],S=o.morphAttributes.color||[],v=0;p===!0&&(v=1),_===!0&&(v=2),x===!0&&(v=3);let m=o.attributes.position.count*v,A=1;m>t.maxTextureSize&&(A=Math.ceil(m/t.maxTextureSize),m=t.maxTextureSize);let C=new Float32Array(m*A*4*d),R=new $a(C,m,A,d);R.type=di,R.needsUpdate=!0;let U=v*4;for(let y=0;y<d;y++){let L=g[y],H=u[y],z=S[y],E=m*A*4*y;for(let I=0;I<L.count;I++){let w=I*U;p===!0&&(s.fromBufferAttribute(L,I),C[E+w+0]=s.x,C[E+w+1]=s.y,C[E+w+2]=s.z,C[E+w+3]=0),_===!0&&(s.fromBufferAttribute(H,I),C[E+w+4]=s.x,C[E+w+5]=s.y,C[E+w+6]=s.z,C[E+w+7]=0),x===!0&&(s.fromBufferAttribute(z,I),C[E+w+8]=s.x,C[E+w+9]=s.y,C[E+w+10]=s.z,C[E+w+11]=z.itemSize===4?s.w:1)}}f={count:d,texture:R,size:new jt(m,A)},n.set(o,f),o.addEventListener("dispose",b)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)l.getUniforms().setValue(i,"morphTexture",a.morphTexture,e);else{let p=0;for(let x=0;x<c.length;x++)p+=c[x];let _=o.morphTargetsRelative?1:1-p;l.getUniforms().setValue(i,"morphTargetBaseInfluence",_),l.getUniforms().setValue(i,"morphTargetInfluences",c)}l.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),l.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function y0(i,t,e,n){let s=new WeakMap;function r(l){let c=n.render.frame,h=l.geometry,d=t.get(l,h);if(s.get(d)!==c&&(t.update(d),s.set(d,c)),l.isInstancedMesh&&(l.hasEventListener("dispose",o)===!1&&l.addEventListener("dispose",o),s.get(l)!==c&&(e.update(l.instanceMatrix,i.ARRAY_BUFFER),l.instanceColor!==null&&e.update(l.instanceColor,i.ARRAY_BUFFER),s.set(l,c))),l.isSkinnedMesh){let f=l.skeleton;s.get(f)!==c&&(f.update(),s.set(f,c))}return d}function a(){s=new WeakMap}function o(l){let c=l.target;c.removeEventListener("dispose",o),e.remove(c.instanceMatrix),c.instanceColor!==null&&e.remove(c.instanceColor)}return{update:r,dispose:a}}var so=class extends xn{constructor(t,e,n,s,r,a,o,l,c,h=Zs){if(h!==Zs&&h!==er)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===Zs&&(n=hs),n===void 0&&h===er&&(n=tr),super(null,s,r,a,o,l,h,n,c),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=o!==void 0?o:Bn,this.minFilter=l!==void 0?l:Bn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},_f=new xn,Au=new so(1,1),xf=new $a,vf=new dc,yf=new eo,Cu=[],Ru=[],Iu=new Float32Array(16),Pu=new Float32Array(9),Lu=new Float32Array(4);function cr(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=Cu[s];if(r===void 0&&(r=new Float32Array(s),Cu[s]=r),t!==0){n.toArray(r,0);for(let a=1,o=0;a!==t;++a)o+=e,i[a].toArray(r,o)}return r}function Re(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Ie(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function vo(i,t){let e=Ru[t];e===void 0&&(e=new Int32Array(t),Ru[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function M0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function b0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Re(e,t))return;i.uniform2fv(this.addr,t),Ie(e,t)}}function S0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(Re(e,t))return;i.uniform3fv(this.addr,t),Ie(e,t)}}function w0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Re(e,t))return;i.uniform4fv(this.addr,t),Ie(e,t)}}function T0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Re(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Ie(e,t)}else{if(Re(e,n))return;Lu.set(n),i.uniformMatrix2fv(this.addr,!1,Lu),Ie(e,n)}}function E0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Re(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Ie(e,t)}else{if(Re(e,n))return;Pu.set(n),i.uniformMatrix3fv(this.addr,!1,Pu),Ie(e,n)}}function A0(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(Re(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Ie(e,t)}else{if(Re(e,n))return;Iu.set(n),i.uniformMatrix4fv(this.addr,!1,Iu),Ie(e,n)}}function C0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function R0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Re(e,t))return;i.uniform2iv(this.addr,t),Ie(e,t)}}function I0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Re(e,t))return;i.uniform3iv(this.addr,t),Ie(e,t)}}function P0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Re(e,t))return;i.uniform4iv(this.addr,t),Ie(e,t)}}function L0(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function D0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(Re(e,t))return;i.uniform2uiv(this.addr,t),Ie(e,t)}}function U0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(Re(e,t))return;i.uniform3uiv(this.addr,t),Ie(e,t)}}function N0(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(Re(e,t))return;i.uniform4uiv(this.addr,t),Ie(e,t)}}function F0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(Au.compareFunction=ff,r=Au):r=_f,e.setTexture2D(t||r,s)}function O0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||vf,s)}function B0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||yf,s)}function z0(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||xf,s)}function k0(i){switch(i){case 5126:return M0;case 35664:return b0;case 35665:return S0;case 35666:return w0;case 35674:return T0;case 35675:return E0;case 35676:return A0;case 5124:case 35670:return C0;case 35667:case 35671:return R0;case 35668:case 35672:return I0;case 35669:case 35673:return P0;case 5125:return L0;case 36294:return D0;case 36295:return U0;case 36296:return N0;case 35678:case 36198:case 36298:case 36306:case 35682:return F0;case 35679:case 36299:case 36307:return O0;case 35680:case 36300:case 36308:case 36293:return B0;case 36289:case 36303:case 36311:case 36292:return z0}}function V0(i,t){i.uniform1fv(this.addr,t)}function H0(i,t){let e=cr(t,this.size,2);i.uniform2fv(this.addr,e)}function G0(i,t){let e=cr(t,this.size,3);i.uniform3fv(this.addr,e)}function W0(i,t){let e=cr(t,this.size,4);i.uniform4fv(this.addr,e)}function X0(i,t){let e=cr(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function q0(i,t){let e=cr(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function Y0(i,t){let e=cr(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function Z0(i,t){i.uniform1iv(this.addr,t)}function J0(i,t){i.uniform2iv(this.addr,t)}function $0(i,t){i.uniform3iv(this.addr,t)}function K0(i,t){i.uniform4iv(this.addr,t)}function j0(i,t){i.uniform1uiv(this.addr,t)}function Q0(i,t){i.uniform2uiv(this.addr,t)}function t_(i,t){i.uniform3uiv(this.addr,t)}function e_(i,t){i.uniform4uiv(this.addr,t)}function n_(i,t,e){let n=this.cache,s=t.length,r=vo(e,s);Re(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));for(let a=0;a!==s;++a)e.setTexture2D(t[a]||_f,r[a])}function i_(i,t,e){let n=this.cache,s=t.length,r=vo(e,s);Re(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));for(let a=0;a!==s;++a)e.setTexture3D(t[a]||vf,r[a])}function s_(i,t,e){let n=this.cache,s=t.length,r=vo(e,s);Re(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));for(let a=0;a!==s;++a)e.setTextureCube(t[a]||yf,r[a])}function r_(i,t,e){let n=this.cache,s=t.length,r=vo(e,s);Re(n,r)||(i.uniform1iv(this.addr,r),Ie(n,r));for(let a=0;a!==s;++a)e.setTexture2DArray(t[a]||xf,r[a])}function a_(i){switch(i){case 5126:return V0;case 35664:return H0;case 35665:return G0;case 35666:return W0;case 35674:return X0;case 35675:return q0;case 35676:return Y0;case 5124:case 35670:return Z0;case 35667:case 35671:return J0;case 35668:case 35672:return $0;case 35669:case 35673:return K0;case 5125:return j0;case 36294:return Q0;case 36295:return t_;case 36296:return e_;case 35678:case 36198:case 36298:case 36306:case 35682:return n_;case 35679:case 36299:case 36307:return i_;case 35680:case 36300:case 36308:case 36293:return s_;case 36289:case 36303:case 36311:case 36292:return r_}}var gc=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=k0(e.type)}},_c=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=a_(e.type)}},xc=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,a=s.length;r!==a;++r){let o=s[r];o.setValue(t,e[o.id],n)}}},Ml=/(\w+)(\])?(\[|\.)?/g;function Du(i,t){i.seq.push(t),i.map[t.id]=t}function o_(i,t,e){let n=i.name,s=n.length;for(Ml.lastIndex=0;;){let r=Ml.exec(n),a=Ml.lastIndex,o=r[1],l=r[2]==="]",c=r[3];if(l&&(o=o|0),c===void 0||c==="["&&a+2===s){Du(e,c===void 0?new gc(o,i,t):new _c(o,i,t));break}else{let d=e.map[o];d===void 0&&(d=new xc(o),Du(e,d)),e=d}}}var $s=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),a=t.getUniformLocation(e,r.name);o_(r,a,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,a=e.length;r!==a;++r){let o=e[r],l=n[o.id];l.needsUpdate!==!1&&o.setValue(t,l.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let a=t[s];a.id in e&&n.push(a)}return n}};function Uu(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var l_=37297,c_=0;function h_(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let a=s;a<r;a++){let o=a+1;n.push(`${o===t?">":" "} ${o}: ${e[a]}`)}return n.join(`
`)}var Nu=new Ft;function u_(i){$t._getMatrix(Nu,$t.workingColorSpace,i);let t=`mat3( ${Nu.elements.map(e=>e.toFixed(4))} )`;switch($t.getTransfer(i)){case xo:return[t,"LinearTransferOETF"];case re:return[t,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space: ",i),[t,"LinearTransferOETF"]}}function Fu(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),s=i.getShaderInfoLog(t).trim();if(n&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let a=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+h_(i.getShaderSource(t),a)}else return s}function f_(i,t){let e=u_(t);return[`vec4 ${i}( vec4 value ) {`,`	return ${e[1]}( vec4( value.rgb * ${e[0]}, value.a ) );`,"}"].join(`
`)}function d_(i,t){let e;switch(t){case Bd:e="Linear";break;case zd:e="Reinhard";break;case kd:e="Cineon";break;case Vd:e="ACESFilmic";break;case Gd:e="AgX";break;case Wd:e="Neutral";break;case Hd:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var Na=new G;function p_(){$t.getLuminanceCoefficients(Na);let i=Na.x.toFixed(4),t=Na.y.toFixed(4),e=Na.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function m_(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Nr).join(`
`)}function g_(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function __(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),a=r.name,o=1;r.type===i.FLOAT_MAT2&&(o=2),r.type===i.FLOAT_MAT3&&(o=3),r.type===i.FLOAT_MAT4&&(o=4),e[a]={type:r.type,location:i.getAttribLocation(t,a),locationSize:o}}return e}function Nr(i){return i!==""}function Ou(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Bu(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var x_=/^[ \t]*#include +<([\w\d./]+)>/gm;function vc(i){return i.replace(x_,y_)}var v_=new Map;function y_(i,t){let e=Bt[t];if(e===void 0){let n=v_.get(t);if(n!==void 0)e=Bt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return vc(e)}var M_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function zu(i){return i.replace(M_,b_)}function b_(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function ku(i){let t=`precision ${i.precision} float;
	precision ${i.precision} int;
	precision ${i.precision} sampler2D;
	precision ${i.precision} samplerCube;
	precision ${i.precision} sampler3D;
	precision ${i.precision} sampler2DArray;
	precision ${i.precision} sampler2DShadow;
	precision ${i.precision} samplerCubeShadow;
	precision ${i.precision} sampler2DArrayShadow;
	precision ${i.precision} isampler2D;
	precision ${i.precision} isampler3D;
	precision ${i.precision} isamplerCube;
	precision ${i.precision} isampler2DArray;
	precision ${i.precision} usampler2D;
	precision ${i.precision} usampler3D;
	precision ${i.precision} usamplerCube;
	precision ${i.precision} usampler2DArray;
	`;return i.precision==="highp"?t+=`
#define HIGH_PRECISION`:i.precision==="mediump"?t+=`
#define MEDIUM_PRECISION`:i.precision==="lowp"&&(t+=`
#define LOW_PRECISION`),t}function S_(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===Qu?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===_d?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===ui&&(t="SHADOWMAP_TYPE_VSM"),t}function w_(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case js:case Qs:t="ENVMAP_TYPE_CUBE";break;case _o:t="ENVMAP_TYPE_CUBE_UV";break}return t}function T_(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case Qs:t="ENVMAP_MODE_REFRACTION";break}return t}function E_(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case go:t="ENVMAP_BLENDING_MULTIPLY";break;case Fd:t="ENVMAP_BLENDING_MIX";break;case Od:t="ENVMAP_BLENDING_ADD";break}return t}function A_(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),7*16)),texelHeight:n,maxMip:e}}function C_(i,t,e,n){let s=i.getContext(),r=e.defines,a=e.vertexShader,o=e.fragmentShader,l=S_(e),c=w_(e),h=T_(e),d=E_(e),f=A_(e),p=m_(e),_=g_(r),x=s.createProgram(),g,u,S=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,_].filter(Nr).join(`
`),g.length>0&&(g+=`
`),u=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,_].filter(Nr).join(`
`),u.length>0&&(u+=`
`)):(g=[ku(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,_,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Nr).join(`
`),u=[ku(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,_,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+c:"",e.envMap?"#define "+h:"",e.envMap?"#define "+d:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+l:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Bi?"#define TONE_MAPPING":"",e.toneMapping!==Bi?Bt.tonemapping_pars_fragment:"",e.toneMapping!==Bi?d_("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",Bt.colorspace_pars_fragment,f_("linearToOutputTexel",e.outputColorSpace),p_(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Nr).join(`
`)),a=vc(a),a=Ou(a,e),a=Bu(a,e),o=vc(o),o=Ou(o,e),o=Bu(o,e),a=zu(a),o=zu(o),e.isRawShaderMaterial!==!0&&(S=`#version 300 es
`,g=[p,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,u=["#define varying in",e.glslVersion===tu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===tu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+u);let v=S+g+a,m=S+u+o,A=Uu(s,s.VERTEX_SHADER,v),C=Uu(s,s.FRAGMENT_SHADER,m);s.attachShader(x,A),s.attachShader(x,C),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function R(L){if(i.debug.checkShaderErrors){let H=s.getProgramInfoLog(x).trim(),z=s.getShaderInfoLog(A).trim(),E=s.getShaderInfoLog(C).trim(),I=!0,w=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(I=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,x,A,C);else{let N=Fu(s,A,"vertex"),D=Fu(s,C,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+L.name+`
Material Type: `+L.type+`

Program Info Log: `+H+`
`+N+`
`+D)}else H!==""?console.warn("THREE.WebGLProgram: Program Info Log:",H):(z===""||E==="")&&(w=!1);w&&(L.diagnostics={runnable:I,programLog:H,vertexShader:{log:z,prefix:g},fragmentShader:{log:E,prefix:u}})}s.deleteShader(A),s.deleteShader(C),U=new $s(s,x),b=__(s,x)}let U;this.getUniforms=function(){return U===void 0&&R(this),U};let b;this.getAttributes=function(){return b===void 0&&R(this),b};let y=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return y===!1&&(y=s.getProgramParameter(x,l_)),y},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=c_++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=A,this.fragmentShader=C,this}var R_=0,yc=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),a=this._getShaderCacheForMaterial(t);return a.has(s)===!1&&(a.add(s),s.usedTimes++),a.has(r)===!1&&(a.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new Mc(t),e.set(t,n)),n}},Mc=class{constructor(t){this.id=R_++,this.code=t,this.usedTimes=0}};function I_(i,t,e,n,s,r,a){let o=new Ka,l=new yc,c=new Set,h=[],d=s.logarithmicDepthBuffer,f=s.vertexTextures,p=s.precision,_={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function x(b){return c.add(b),b===0?"uv":`uv${b}`}function g(b,y,L,H,z){let E=H.fog,I=z.geometry,w=b.isMeshStandardMaterial?H.environment:null,N=(b.isMeshStandardMaterial?e:t).get(b.envMap||w),D=N&&N.mapping===_o?N.image.height:null,X=_[b.type];b.precision!==null&&(p=s.getMaxPrecision(b.precision),p!==b.precision&&console.warn("THREE.WebGLProgram.getParameters:",b.precision,"not supported, using",p,"instead."));let Z=I.morphAttributes.position||I.morphAttributes.normal||I.morphAttributes.color,nt=Z!==void 0?Z.length:0,_t=0;I.morphAttributes.position!==void 0&&(_t=1),I.morphAttributes.normal!==void 0&&(_t=2),I.morphAttributes.color!==void 0&&(_t=3);let Gt,$,it,gt;if(X){let ne=Yn[X];Gt=ne.vertexShader,$=ne.fragmentShader}else Gt=b.vertexShader,$=b.fragmentShader,l.update(b),it=l.getVertexShaderID(b),gt=l.getFragmentShaderID(b);let ot=i.getRenderTarget(),Rt=i.state.buffers.depth.getReversed(),Dt=z.isInstancedMesh===!0,kt=z.isBatchedMesh===!0,_e=!!b.map,Zt=!!b.matcap,Te=!!N,k=!!b.aoMap,bn=!!b.lightMap,Xt=!!b.bumpMap,qt=!!b.normalMap,Et=!!b.displacementMap,ue=!!b.emissiveMap,wt=!!b.metalnessMap,P=!!b.roughnessMap,M=b.anisotropy>0,W=b.clearcoat>0,Q=b.dispersion>0,et=b.iridescence>0,j=b.sheen>0,Mt=b.transmission>0,ct=M&&!!b.anisotropyMap,dt=W&&!!b.clearcoatMap,Jt=W&&!!b.clearcoatNormalMap,st=W&&!!b.clearcoatRoughnessMap,pt=et&&!!b.iridescenceMap,At=et&&!!b.iridescenceThicknessMap,Pt=j&&!!b.sheenColorMap,mt=j&&!!b.sheenRoughnessMap,Yt=!!b.specularMap,Ot=!!b.specularColorMap,ce=!!b.specularIntensityMap,F=Mt&&!!b.transmissionMap,lt=Mt&&!!b.thicknessMap,J=!!b.gradientMap,tt=!!b.alphaMap,ft=b.alphaTest>0,ht=!!b.alphaHash,Ut=!!b.extensions,Me=Bi;b.toneMapped&&(ot===null||ot.isXRRenderTarget===!0)&&(Me=i.toneMapping);let He={shaderID:X,shaderType:b.type,shaderName:b.name,vertexShader:Gt,fragmentShader:$,defines:b.defines,customVertexShaderID:it,customFragmentShaderID:gt,isRawShaderMaterial:b.isRawShaderMaterial===!0,glslVersion:b.glslVersion,precision:p,batching:kt,batchingColor:kt&&z._colorsTexture!==null,instancing:Dt,instancingColor:Dt&&z.instanceColor!==null,instancingMorph:Dt&&z.morphTexture!==null,supportsVertexTextures:f,outputColorSpace:ot===null?i.outputColorSpace:ot.isXRRenderTarget===!0?ot.texture.colorSpace:lr,alphaToCoverage:!!b.alphaToCoverage,map:_e,matcap:Zt,envMap:Te,envMapMode:Te&&N.mapping,envMapCubeUVHeight:D,aoMap:k,lightMap:bn,bumpMap:Xt,normalMap:qt,displacementMap:f&&Et,emissiveMap:ue,normalMapObjectSpace:qt&&b.normalMapType===Zd,normalMapTangentSpace:qt&&b.normalMapType===Zc,metalnessMap:wt,roughnessMap:P,anisotropy:M,anisotropyMap:ct,clearcoat:W,clearcoatMap:dt,clearcoatNormalMap:Jt,clearcoatRoughnessMap:st,dispersion:Q,iridescence:et,iridescenceMap:pt,iridescenceThicknessMap:At,sheen:j,sheenColorMap:Pt,sheenRoughnessMap:mt,specularMap:Yt,specularColorMap:Ot,specularIntensityMap:ce,transmission:Mt,transmissionMap:F,thicknessMap:lt,gradientMap:J,opaque:b.transparent===!1&&b.blending===Ys&&b.alphaToCoverage===!1,alphaMap:tt,alphaTest:ft,alphaHash:ht,combine:b.combine,mapUv:_e&&x(b.map.channel),aoMapUv:k&&x(b.aoMap.channel),lightMapUv:bn&&x(b.lightMap.channel),bumpMapUv:Xt&&x(b.bumpMap.channel),normalMapUv:qt&&x(b.normalMap.channel),displacementMapUv:Et&&x(b.displacementMap.channel),emissiveMapUv:ue&&x(b.emissiveMap.channel),metalnessMapUv:wt&&x(b.metalnessMap.channel),roughnessMapUv:P&&x(b.roughnessMap.channel),anisotropyMapUv:ct&&x(b.anisotropyMap.channel),clearcoatMapUv:dt&&x(b.clearcoatMap.channel),clearcoatNormalMapUv:Jt&&x(b.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:st&&x(b.clearcoatRoughnessMap.channel),iridescenceMapUv:pt&&x(b.iridescenceMap.channel),iridescenceThicknessMapUv:At&&x(b.iridescenceThicknessMap.channel),sheenColorMapUv:Pt&&x(b.sheenColorMap.channel),sheenRoughnessMapUv:mt&&x(b.sheenRoughnessMap.channel),specularMapUv:Yt&&x(b.specularMap.channel),specularColorMapUv:Ot&&x(b.specularColorMap.channel),specularIntensityMapUv:ce&&x(b.specularIntensityMap.channel),transmissionMapUv:F&&x(b.transmissionMap.channel),thicknessMapUv:lt&&x(b.thicknessMap.channel),alphaMapUv:tt&&x(b.alphaMap.channel),vertexTangents:!!I.attributes.tangent&&(qt||M),vertexColors:b.vertexColors,vertexAlphas:b.vertexColors===!0&&!!I.attributes.color&&I.attributes.color.itemSize===4,pointsUvs:z.isPoints===!0&&!!I.attributes.uv&&(_e||tt),fog:!!E,useFog:b.fog===!0,fogExp2:!!E&&E.isFogExp2,flatShading:b.flatShading===!0,sizeAttenuation:b.sizeAttenuation===!0,logarithmicDepthBuffer:d,reverseDepthBuffer:Rt,skinning:z.isSkinnedMesh===!0,morphTargets:I.morphAttributes.position!==void 0,morphNormals:I.morphAttributes.normal!==void 0,morphColors:I.morphAttributes.color!==void 0,morphTargetsCount:nt,morphTextureStride:_t,numDirLights:y.directional.length,numPointLights:y.point.length,numSpotLights:y.spot.length,numSpotLightMaps:y.spotLightMap.length,numRectAreaLights:y.rectArea.length,numHemiLights:y.hemi.length,numDirLightShadows:y.directionalShadowMap.length,numPointLightShadows:y.pointShadowMap.length,numSpotLightShadows:y.spotShadowMap.length,numSpotLightShadowsWithMaps:y.numSpotLightShadowsWithMaps,numLightProbes:y.numLightProbes,numClippingPlanes:a.numPlanes,numClipIntersection:a.numIntersection,dithering:b.dithering,shadowMapEnabled:i.shadowMap.enabled&&L.length>0,shadowMapType:i.shadowMap.type,toneMapping:Me,decodeVideoTexture:_e&&b.map.isVideoTexture===!0&&$t.getTransfer(b.map.colorSpace)===re,decodeVideoTextureEmissive:ue&&b.emissiveMap.isVideoTexture===!0&&$t.getTransfer(b.emissiveMap.colorSpace)===re,premultipliedAlpha:b.premultipliedAlpha,doubleSided:b.side===rn,flipSided:b.side===an,useDepthPacking:b.depthPacking>=0,depthPacking:b.depthPacking||0,index0AttributeName:b.index0AttributeName,extensionClipCullDistance:Ut&&b.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ut&&b.extensions.multiDraw===!0||kt)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:b.customProgramCacheKey()};return He.vertexUv1s=c.has(1),He.vertexUv2s=c.has(2),He.vertexUv3s=c.has(3),c.clear(),He}function u(b){let y=[];if(b.shaderID?y.push(b.shaderID):(y.push(b.customVertexShaderID),y.push(b.customFragmentShaderID)),b.defines!==void 0)for(let L in b.defines)y.push(L),y.push(b.defines[L]);return b.isRawShaderMaterial===!1&&(S(y,b),v(y,b),y.push(i.outputColorSpace)),y.push(b.customProgramCacheKey),y.join()}function S(b,y){b.push(y.precision),b.push(y.outputColorSpace),b.push(y.envMapMode),b.push(y.envMapCubeUVHeight),b.push(y.mapUv),b.push(y.alphaMapUv),b.push(y.lightMapUv),b.push(y.aoMapUv),b.push(y.bumpMapUv),b.push(y.normalMapUv),b.push(y.displacementMapUv),b.push(y.emissiveMapUv),b.push(y.metalnessMapUv),b.push(y.roughnessMapUv),b.push(y.anisotropyMapUv),b.push(y.clearcoatMapUv),b.push(y.clearcoatNormalMapUv),b.push(y.clearcoatRoughnessMapUv),b.push(y.iridescenceMapUv),b.push(y.iridescenceThicknessMapUv),b.push(y.sheenColorMapUv),b.push(y.sheenRoughnessMapUv),b.push(y.specularMapUv),b.push(y.specularColorMapUv),b.push(y.specularIntensityMapUv),b.push(y.transmissionMapUv),b.push(y.thicknessMapUv),b.push(y.combine),b.push(y.fogExp2),b.push(y.sizeAttenuation),b.push(y.morphTargetsCount),b.push(y.morphAttributeCount),b.push(y.numDirLights),b.push(y.numPointLights),b.push(y.numSpotLights),b.push(y.numSpotLightMaps),b.push(y.numHemiLights),b.push(y.numRectAreaLights),b.push(y.numDirLightShadows),b.push(y.numPointLightShadows),b.push(y.numSpotLightShadows),b.push(y.numSpotLightShadowsWithMaps),b.push(y.numLightProbes),b.push(y.shadowMapType),b.push(y.toneMapping),b.push(y.numClippingPlanes),b.push(y.numClipIntersection),b.push(y.depthPacking)}function v(b,y){o.disableAll(),y.supportsVertexTextures&&o.enable(0),y.instancing&&o.enable(1),y.instancingColor&&o.enable(2),y.instancingMorph&&o.enable(3),y.matcap&&o.enable(4),y.envMap&&o.enable(5),y.normalMapObjectSpace&&o.enable(6),y.normalMapTangentSpace&&o.enable(7),y.clearcoat&&o.enable(8),y.iridescence&&o.enable(9),y.alphaTest&&o.enable(10),y.vertexColors&&o.enable(11),y.vertexAlphas&&o.enable(12),y.vertexUv1s&&o.enable(13),y.vertexUv2s&&o.enable(14),y.vertexUv3s&&o.enable(15),y.vertexTangents&&o.enable(16),y.anisotropy&&o.enable(17),y.alphaHash&&o.enable(18),y.batching&&o.enable(19),y.dispersion&&o.enable(20),y.batchingColor&&o.enable(21),b.push(o.mask),o.disableAll(),y.fog&&o.enable(0),y.useFog&&o.enable(1),y.flatShading&&o.enable(2),y.logarithmicDepthBuffer&&o.enable(3),y.reverseDepthBuffer&&o.enable(4),y.skinning&&o.enable(5),y.morphTargets&&o.enable(6),y.morphNormals&&o.enable(7),y.morphColors&&o.enable(8),y.premultipliedAlpha&&o.enable(9),y.shadowMapEnabled&&o.enable(10),y.doubleSided&&o.enable(11),y.flipSided&&o.enable(12),y.useDepthPacking&&o.enable(13),y.dithering&&o.enable(14),y.transmission&&o.enable(15),y.sheen&&o.enable(16),y.opaque&&o.enable(17),y.pointsUvs&&o.enable(18),y.decodeVideoTexture&&o.enable(19),y.decodeVideoTextureEmissive&&o.enable(20),y.alphaToCoverage&&o.enable(21),b.push(o.mask)}function m(b){let y=_[b.type],L;if(y){let H=Yn[y];L=yp.clone(H.uniforms)}else L=b.uniforms;return L}function A(b,y){let L;for(let H=0,z=h.length;H<z;H++){let E=h[H];if(E.cacheKey===y){L=E,++L.usedTimes;break}}return L===void 0&&(L=new C_(i,y,b,r),h.push(L)),L}function C(b){if(--b.usedTimes===0){let y=h.indexOf(b);h[y]=h[h.length-1],h.pop(),b.destroy()}}function R(b){l.remove(b)}function U(){l.dispose()}return{getParameters:g,getProgramCacheKey:u,getUniforms:m,acquireProgram:A,releaseProgram:C,releaseShaderCache:R,programs:h,dispose:U}}function P_(){let i=new WeakMap;function t(a){return i.has(a)}function e(a){let o=i.get(a);return o===void 0&&(o={},i.set(a,o)),o}function n(a){i.delete(a)}function s(a,o,l){i.get(a)[o]=l}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function L_(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Vu(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Hu(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function a(d,f,p,_,x,g){let u=i[t];return u===void 0?(u={id:d.id,object:d,geometry:f,material:p,groupOrder:_,renderOrder:d.renderOrder,z:x,group:g},i[t]=u):(u.id=d.id,u.object=d,u.geometry=f,u.material=p,u.groupOrder=_,u.renderOrder=d.renderOrder,u.z=x,u.group=g),t++,u}function o(d,f,p,_,x,g){let u=a(d,f,p,_,x,g);p.transmission>0?n.push(u):p.transparent===!0?s.push(u):e.push(u)}function l(d,f,p,_,x,g){let u=a(d,f,p,_,x,g);p.transmission>0?n.unshift(u):p.transparent===!0?s.unshift(u):e.unshift(u)}function c(d,f){e.length>1&&e.sort(d||L_),n.length>1&&n.sort(f||Vu),s.length>1&&s.sort(f||Vu)}function h(){for(let d=t,f=i.length;d<f;d++){let p=i[d];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:o,unshift:l,finish:h,sort:c}}function D_(){let i=new WeakMap;function t(n,s){let r=i.get(n),a;return r===void 0?(a=new Hu,i.set(n,[a])):s>=r.length?(a=new Hu,r.push(a)):a=r[s],a}function e(){i=new WeakMap}return{get:t,dispose:e}}function U_(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new G,color:new Tt};break;case"SpotLight":e={position:new G,direction:new G,color:new Tt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new G,color:new Tt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new G,skyColor:new Tt,groundColor:new Tt};break;case"RectAreaLight":e={color:new Tt,position:new G,halfWidth:new G,halfHeight:new G};break}return i[t.id]=e,e}}}function N_(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new jt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var F_=0;function O_(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function B_(i){let t=new U_,e=N_(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let c=0;c<9;c++)n.probe.push(new G);let s=new G,r=new xe,a=new xe;function o(c){let h=0,d=0,f=0;for(let b=0;b<9;b++)n.probe[b].set(0,0,0);let p=0,_=0,x=0,g=0,u=0,S=0,v=0,m=0,A=0,C=0,R=0;c.sort(O_);for(let b=0,y=c.length;b<y;b++){let L=c[b],H=L.color,z=L.intensity,E=L.distance,I=L.shadow&&L.shadow.map?L.shadow.map.texture:null;if(L.isAmbientLight)h+=H.r*z,d+=H.g*z,f+=H.b*z;else if(L.isLightProbe){for(let w=0;w<9;w++)n.probe[w].addScaledVector(L.sh.coefficients[w],z);R++}else if(L.isDirectionalLight){let w=t.get(L);if(w.color.copy(L.color).multiplyScalar(L.intensity),L.castShadow){let N=L.shadow,D=e.get(L);D.shadowIntensity=N.intensity,D.shadowBias=N.bias,D.shadowNormalBias=N.normalBias,D.shadowRadius=N.radius,D.shadowMapSize=N.mapSize,n.directionalShadow[p]=D,n.directionalShadowMap[p]=I,n.directionalShadowMatrix[p]=L.shadow.matrix,S++}n.directional[p]=w,p++}else if(L.isSpotLight){let w=t.get(L);w.position.setFromMatrixPosition(L.matrixWorld),w.color.copy(H).multiplyScalar(z),w.distance=E,w.coneCos=Math.cos(L.angle),w.penumbraCos=Math.cos(L.angle*(1-L.penumbra)),w.decay=L.decay,n.spot[x]=w;let N=L.shadow;if(L.map&&(n.spotLightMap[A]=L.map,A++,N.updateMatrices(L),L.castShadow&&C++),n.spotLightMatrix[x]=N.matrix,L.castShadow){let D=e.get(L);D.shadowIntensity=N.intensity,D.shadowBias=N.bias,D.shadowNormalBias=N.normalBias,D.shadowRadius=N.radius,D.shadowMapSize=N.mapSize,n.spotShadow[x]=D,n.spotShadowMap[x]=I,m++}x++}else if(L.isRectAreaLight){let w=t.get(L);w.color.copy(H).multiplyScalar(z),w.halfWidth.set(L.width*.5,0,0),w.halfHeight.set(0,L.height*.5,0),n.rectArea[g]=w,g++}else if(L.isPointLight){let w=t.get(L);if(w.color.copy(L.color).multiplyScalar(L.intensity),w.distance=L.distance,w.decay=L.decay,L.castShadow){let N=L.shadow,D=e.get(L);D.shadowIntensity=N.intensity,D.shadowBias=N.bias,D.shadowNormalBias=N.normalBias,D.shadowRadius=N.radius,D.shadowMapSize=N.mapSize,D.shadowCameraNear=N.camera.near,D.shadowCameraFar=N.camera.far,n.pointShadow[_]=D,n.pointShadowMap[_]=I,n.pointShadowMatrix[_]=L.shadow.matrix,v++}n.point[_]=w,_++}else if(L.isHemisphereLight){let w=t.get(L);w.skyColor.copy(L.color).multiplyScalar(z),w.groundColor.copy(L.groundColor).multiplyScalar(z),n.hemi[u]=w,u++}}g>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=at.LTC_FLOAT_1,n.rectAreaLTC2=at.LTC_FLOAT_2):(n.rectAreaLTC1=at.LTC_HALF_1,n.rectAreaLTC2=at.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=d,n.ambient[2]=f;let U=n.hash;(U.directionalLength!==p||U.pointLength!==_||U.spotLength!==x||U.rectAreaLength!==g||U.hemiLength!==u||U.numDirectionalShadows!==S||U.numPointShadows!==v||U.numSpotShadows!==m||U.numSpotMaps!==A||U.numLightProbes!==R)&&(n.directional.length=p,n.spot.length=x,n.rectArea.length=g,n.point.length=_,n.hemi.length=u,n.directionalShadow.length=S,n.directionalShadowMap.length=S,n.pointShadow.length=v,n.pointShadowMap.length=v,n.spotShadow.length=m,n.spotShadowMap.length=m,n.directionalShadowMatrix.length=S,n.pointShadowMatrix.length=v,n.spotLightMatrix.length=m+A-C,n.spotLightMap.length=A,n.numSpotLightShadowsWithMaps=C,n.numLightProbes=R,U.directionalLength=p,U.pointLength=_,U.spotLength=x,U.rectAreaLength=g,U.hemiLength=u,U.numDirectionalShadows=S,U.numPointShadows=v,U.numSpotShadows=m,U.numSpotMaps=A,U.numLightProbes=R,n.version=F_++)}function l(c,h){let d=0,f=0,p=0,_=0,x=0,g=h.matrixWorldInverse;for(let u=0,S=c.length;u<S;u++){let v=c[u];if(v.isDirectionalLight){let m=n.directional[d];m.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),m.direction.sub(s),m.direction.transformDirection(g),d++}else if(v.isSpotLight){let m=n.spot[p];m.position.setFromMatrixPosition(v.matrixWorld),m.position.applyMatrix4(g),m.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),m.direction.sub(s),m.direction.transformDirection(g),p++}else if(v.isRectAreaLight){let m=n.rectArea[_];m.position.setFromMatrixPosition(v.matrixWorld),m.position.applyMatrix4(g),a.identity(),r.copy(v.matrixWorld),r.premultiply(g),a.extractRotation(r),m.halfWidth.set(v.width*.5,0,0),m.halfHeight.set(0,v.height*.5,0),m.halfWidth.applyMatrix4(a),m.halfHeight.applyMatrix4(a),_++}else if(v.isPointLight){let m=n.point[f];m.position.setFromMatrixPosition(v.matrixWorld),m.position.applyMatrix4(g),f++}else if(v.isHemisphereLight){let m=n.hemi[x];m.direction.setFromMatrixPosition(v.matrixWorld),m.direction.transformDirection(g),x++}}}return{setup:o,setupView:l,state:n}}function Gu(i){let t=new B_(i),e=[],n=[];function s(h){c.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function a(h){n.push(h)}function o(){t.setup(e)}function l(h){t.setupView(e,h)}let c={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:c,setupLights:o,setupLightsView:l,pushLight:r,pushShadow:a}}function z_(i){let t=new WeakMap;function e(s,r=0){let a=t.get(s),o;return a===void 0?(o=new Gu(i),t.set(s,[o])):r>=a.length?(o=new Gu(i),a.push(o)):o=a[r],o}function n(){t=new WeakMap}return{get:e,dispose:n}}var bc=class extends $n{static get type(){return"MeshDepthMaterial"}constructor(t){super(),this.isMeshDepthMaterial=!0,this.depthPacking=qd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},Sc=class extends $n{static get type(){return"MeshDistanceMaterial"}constructor(t){super(),this.isMeshDistanceMaterial=!0,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}},k_=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,V_=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
#include <packing>
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = unpackRGBATo2Half( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ) );
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = unpackRGBAToDepth( texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ) );
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( squared_mean - mean * mean );
	gl_FragColor = pack2HalfToRGBA( vec2( mean, std_dev ) );
}`;function H_(i,t,e){let n=new Vr,s=new jt,r=new jt,a=new be,o=new bc({depthPacking:Yd}),l=new Sc,c={},h=e.maxTextureSize,d={[zi]:an,[an]:zi,[rn]:rn},f=new ln({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new jt},radius:{value:4}},vertexShader:k_,fragmentShader:V_}),p=f.clone();p.defines.HORIZONTAL_PASS=1;let _=new De;_.setAttribute("position",new on(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new Se(_,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Qu;let u=this.type;this.render=function(C,R,U){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||C.length===0)return;let b=i.getRenderTarget(),y=i.getActiveCubeFace(),L=i.getActiveMipmapLevel(),H=i.state;H.setBlending(Oi),H.buffers.color.setClear(1,1,1,1),H.buffers.depth.setTest(!0),H.setScissorTest(!1);let z=u!==ui&&this.type===ui,E=u===ui&&this.type!==ui;for(let I=0,w=C.length;I<w;I++){let N=C[I],D=N.shadow;if(D===void 0){console.warn("THREE.WebGLShadowMap:",N,"has no shadow.");continue}if(D.autoUpdate===!1&&D.needsUpdate===!1)continue;s.copy(D.mapSize);let X=D.getFrameExtents();if(s.multiply(X),r.copy(D.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/X.x),s.x=r.x*X.x,D.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/X.y),s.y=r.y*X.y,D.mapSize.y=r.y)),D.map===null||z===!0||E===!0){let nt=this.type!==ui?{minFilter:Bn,magFilter:Bn}:{};D.map!==null&&D.map.dispose(),D.map=new xi(s.x,s.y,nt),D.map.texture.name=N.name+".shadowMap",D.camera.updateProjectionMatrix()}i.setRenderTarget(D.map),i.clear();let Z=D.getViewportCount();for(let nt=0;nt<Z;nt++){let _t=D.getViewport(nt);a.set(r.x*_t.x,r.y*_t.y,r.x*_t.z,r.y*_t.w),H.viewport(a),D.updateMatrices(N,nt),n=D.getFrustum(),m(R,U,D.camera,N,this.type)}D.isPointLightShadow!==!0&&this.type===ui&&S(D,U),D.needsUpdate=!1}u=this.type,g.needsUpdate=!1,i.setRenderTarget(b,y,L)};function S(C,R){let U=t.update(x);f.defines.VSM_SAMPLES!==C.blurSamples&&(f.defines.VSM_SAMPLES=C.blurSamples,p.defines.VSM_SAMPLES=C.blurSamples,f.needsUpdate=!0,p.needsUpdate=!0),C.mapPass===null&&(C.mapPass=new xi(s.x,s.y)),f.uniforms.shadow_pass.value=C.map.texture,f.uniforms.resolution.value=C.mapSize,f.uniforms.radius.value=C.radius,i.setRenderTarget(C.mapPass),i.clear(),i.renderBufferDirect(R,null,U,f,x,null),p.uniforms.shadow_pass.value=C.mapPass.texture,p.uniforms.resolution.value=C.mapSize,p.uniforms.radius.value=C.radius,i.setRenderTarget(C.map),i.clear(),i.renderBufferDirect(R,null,U,p,x,null)}function v(C,R,U,b){let y=null,L=U.isPointLight===!0?C.customDistanceMaterial:C.customDepthMaterial;if(L!==void 0)y=L;else if(y=U.isPointLight===!0?l:o,i.localClippingEnabled&&R.clipShadows===!0&&Array.isArray(R.clippingPlanes)&&R.clippingPlanes.length!==0||R.displacementMap&&R.displacementScale!==0||R.alphaMap&&R.alphaTest>0||R.map&&R.alphaTest>0){let H=y.uuid,z=R.uuid,E=c[H];E===void 0&&(E={},c[H]=E);let I=E[z];I===void 0&&(I=y.clone(),E[z]=I,R.addEventListener("dispose",A)),y=I}if(y.visible=R.visible,y.wireframe=R.wireframe,b===ui?y.side=R.shadowSide!==null?R.shadowSide:R.side:y.side=R.shadowSide!==null?R.shadowSide:d[R.side],y.alphaMap=R.alphaMap,y.alphaTest=R.alphaTest,y.map=R.map,y.clipShadows=R.clipShadows,y.clippingPlanes=R.clippingPlanes,y.clipIntersection=R.clipIntersection,y.displacementMap=R.displacementMap,y.displacementScale=R.displacementScale,y.displacementBias=R.displacementBias,y.wireframeLinewidth=R.wireframeLinewidth,y.linewidth=R.linewidth,U.isPointLight===!0&&y.isMeshDistanceMaterial===!0){let H=i.properties.get(y);H.light=U}return y}function m(C,R,U,b,y){if(C.visible===!1)return;if(C.layers.test(R.layers)&&(C.isMesh||C.isLine||C.isPoints)&&(C.castShadow||C.receiveShadow&&y===ui)&&(!C.frustumCulled||n.intersectsObject(C))){C.modelViewMatrix.multiplyMatrices(U.matrixWorldInverse,C.matrixWorld);let z=t.update(C),E=C.material;if(Array.isArray(E)){let I=z.groups;for(let w=0,N=I.length;w<N;w++){let D=I[w],X=E[D.materialIndex];if(X&&X.visible){let Z=v(C,X,b,y);C.onBeforeShadow(i,C,R,U,z,Z,D),i.renderBufferDirect(U,null,z,Z,C,D),C.onAfterShadow(i,C,R,U,z,Z,D)}}}else if(E.visible){let I=v(C,E,b,y);C.onBeforeShadow(i,C,R,U,z,I,null),i.renderBufferDirect(U,null,z,I,C,null),C.onAfterShadow(i,C,R,U,z,I,null)}}let H=C.children;for(let z=0,E=H.length;z<E;z++)m(H[z],R,U,b,y)}function A(C){C.target.removeEventListener("dispose",A);for(let U in c){let b=c[U],y=C.target.uuid;y in b&&(b[y].dispose(),delete b[y])}}}var G_={[El]:Al,[Cl]:Pl,[Rl]:Ll,[Ks]:Il,[Al]:El,[Pl]:Cl,[Ll]:Rl,[Il]:Ks};function W_(i,t){function e(){let F=!1,lt=new be,J=null,tt=new be(0,0,0,0);return{setMask:function(ft){J!==ft&&!F&&(i.colorMask(ft,ft,ft,ft),J=ft)},setLocked:function(ft){F=ft},setClear:function(ft,ht,Ut,Me,He){He===!0&&(ft*=Me,ht*=Me,Ut*=Me),lt.set(ft,ht,Ut,Me),tt.equals(lt)===!1&&(i.clearColor(ft,ht,Ut,Me),tt.copy(lt))},reset:function(){F=!1,J=null,tt.set(-1,0,0,0)}}}function n(){let F=!1,lt=!1,J=null,tt=null,ft=null;return{setReversed:function(ht){if(lt!==ht){let Ut=t.get("EXT_clip_control");lt?Ut.clipControlEXT(Ut.LOWER_LEFT_EXT,Ut.ZERO_TO_ONE_EXT):Ut.clipControlEXT(Ut.LOWER_LEFT_EXT,Ut.NEGATIVE_ONE_TO_ONE_EXT);let Me=ft;ft=null,this.setClear(Me)}lt=ht},getReversed:function(){return lt},setTest:function(ht){ht?ot(i.DEPTH_TEST):Rt(i.DEPTH_TEST)},setMask:function(ht){J!==ht&&!F&&(i.depthMask(ht),J=ht)},setFunc:function(ht){if(lt&&(ht=G_[ht]),tt!==ht){switch(ht){case El:i.depthFunc(i.NEVER);break;case Al:i.depthFunc(i.ALWAYS);break;case Cl:i.depthFunc(i.LESS);break;case Ks:i.depthFunc(i.LEQUAL);break;case Rl:i.depthFunc(i.EQUAL);break;case Il:i.depthFunc(i.GEQUAL);break;case Pl:i.depthFunc(i.GREATER);break;case Ll:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}tt=ht}},setLocked:function(ht){F=ht},setClear:function(ht){ft!==ht&&(lt&&(ht=1-ht),i.clearDepth(ht),ft=ht)},reset:function(){F=!1,J=null,tt=null,ft=null,lt=!1}}}function s(){let F=!1,lt=null,J=null,tt=null,ft=null,ht=null,Ut=null,Me=null,He=null;return{setTest:function(ne){F||(ne?ot(i.STENCIL_TEST):Rt(i.STENCIL_TEST))},setMask:function(ne){lt!==ne&&!F&&(i.stencilMask(ne),lt=ne)},setFunc:function(ne,Ln,si){(J!==ne||tt!==Ln||ft!==si)&&(i.stencilFunc(ne,Ln,si),J=ne,tt=Ln,ft=si)},setOp:function(ne,Ln,si){(ht!==ne||Ut!==Ln||Me!==si)&&(i.stencilOp(ne,Ln,si),ht=ne,Ut=Ln,Me=si)},setLocked:function(ne){F=ne},setClear:function(ne){He!==ne&&(i.clearStencil(ne),He=ne)},reset:function(){F=!1,lt=null,J=null,tt=null,ft=null,ht=null,Ut=null,Me=null,He=null}}}let r=new e,a=new n,o=new s,l=new WeakMap,c=new WeakMap,h={},d={},f=new WeakMap,p=[],_=null,x=!1,g=null,u=null,S=null,v=null,m=null,A=null,C=null,R=new Tt(0,0,0),U=0,b=!1,y=null,L=null,H=null,z=null,E=null,I=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),w=!1,N=0,D=i.getParameter(i.VERSION);D.indexOf("WebGL")!==-1?(N=parseFloat(/^WebGL (\d)/.exec(D)[1]),w=N>=1):D.indexOf("OpenGL ES")!==-1&&(N=parseFloat(/^OpenGL ES (\d)/.exec(D)[1]),w=N>=2);let X=null,Z={},nt=i.getParameter(i.SCISSOR_BOX),_t=i.getParameter(i.VIEWPORT),Gt=new be().fromArray(nt),$=new be().fromArray(_t);function it(F,lt,J,tt){let ft=new Uint8Array(4),ht=i.createTexture();i.bindTexture(F,ht),i.texParameteri(F,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(F,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Ut=0;Ut<J;Ut++)F===i.TEXTURE_3D||F===i.TEXTURE_2D_ARRAY?i.texImage3D(lt,0,i.RGBA,1,1,tt,0,i.RGBA,i.UNSIGNED_BYTE,ft):i.texImage2D(lt+Ut,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ft);return ht}let gt={};gt[i.TEXTURE_2D]=it(i.TEXTURE_2D,i.TEXTURE_2D,1),gt[i.TEXTURE_CUBE_MAP]=it(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),gt[i.TEXTURE_2D_ARRAY]=it(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),gt[i.TEXTURE_3D]=it(i.TEXTURE_3D,i.TEXTURE_3D,1,1),r.setClear(0,0,0,1),a.setClear(1),o.setClear(0),ot(i.DEPTH_TEST),a.setFunc(Ks),Xt(!1),qt(qh),ot(i.CULL_FACE),k(Oi);function ot(F){h[F]!==!0&&(i.enable(F),h[F]=!0)}function Rt(F){h[F]!==!1&&(i.disable(F),h[F]=!1)}function Dt(F,lt){return d[F]!==lt?(i.bindFramebuffer(F,lt),d[F]=lt,F===i.DRAW_FRAMEBUFFER&&(d[i.FRAMEBUFFER]=lt),F===i.FRAMEBUFFER&&(d[i.DRAW_FRAMEBUFFER]=lt),!0):!1}function kt(F,lt){let J=p,tt=!1;if(F){J=f.get(lt),J===void 0&&(J=[],f.set(lt,J));let ft=F.textures;if(J.length!==ft.length||J[0]!==i.COLOR_ATTACHMENT0){for(let ht=0,Ut=ft.length;ht<Ut;ht++)J[ht]=i.COLOR_ATTACHMENT0+ht;J.length=ft.length,tt=!0}}else J[0]!==i.BACK&&(J[0]=i.BACK,tt=!0);tt&&i.drawBuffers(J)}function _e(F){return _!==F?(i.useProgram(F),_=F,!0):!1}let Zt={[rs]:i.FUNC_ADD,[vd]:i.FUNC_SUBTRACT,[yd]:i.FUNC_REVERSE_SUBTRACT};Zt[Md]=i.MIN,Zt[bd]=i.MAX;let Te={[Sd]:i.ZERO,[wd]:i.ONE,[Td]:i.SRC_COLOR,[wl]:i.SRC_ALPHA,[Pd]:i.SRC_ALPHA_SATURATE,[Rd]:i.DST_COLOR,[Ad]:i.DST_ALPHA,[Ed]:i.ONE_MINUS_SRC_COLOR,[Tl]:i.ONE_MINUS_SRC_ALPHA,[Id]:i.ONE_MINUS_DST_COLOR,[Cd]:i.ONE_MINUS_DST_ALPHA,[Ld]:i.CONSTANT_COLOR,[Dd]:i.ONE_MINUS_CONSTANT_COLOR,[Ud]:i.CONSTANT_ALPHA,[Nd]:i.ONE_MINUS_CONSTANT_ALPHA};function k(F,lt,J,tt,ft,ht,Ut,Me,He,ne){if(F===Oi){x===!0&&(Rt(i.BLEND),x=!1);return}if(x===!1&&(ot(i.BLEND),x=!0),F!==xd){if(F!==g||ne!==b){if((u!==rs||m!==rs)&&(i.blendEquation(i.FUNC_ADD),u=rs,m=rs),ne)switch(F){case Ys:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Or:i.blendFunc(i.ONE,i.ONE);break;case Yh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Zh:i.blendFuncSeparate(i.ZERO,i.SRC_COLOR,i.ZERO,i.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",F);break}else switch(F){case Ys:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case Or:i.blendFunc(i.SRC_ALPHA,i.ONE);break;case Yh:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case Zh:i.blendFunc(i.ZERO,i.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",F);break}S=null,v=null,A=null,C=null,R.set(0,0,0),U=0,g=F,b=ne}return}ft=ft||lt,ht=ht||J,Ut=Ut||tt,(lt!==u||ft!==m)&&(i.blendEquationSeparate(Zt[lt],Zt[ft]),u=lt,m=ft),(J!==S||tt!==v||ht!==A||Ut!==C)&&(i.blendFuncSeparate(Te[J],Te[tt],Te[ht],Te[Ut]),S=J,v=tt,A=ht,C=Ut),(Me.equals(R)===!1||He!==U)&&(i.blendColor(Me.r,Me.g,Me.b,He),R.copy(Me),U=He),g=F,b=!1}function bn(F,lt){F.side===rn?Rt(i.CULL_FACE):ot(i.CULL_FACE);let J=F.side===an;lt&&(J=!J),Xt(J),F.blending===Ys&&F.transparent===!1?k(Oi):k(F.blending,F.blendEquation,F.blendSrc,F.blendDst,F.blendEquationAlpha,F.blendSrcAlpha,F.blendDstAlpha,F.blendColor,F.blendAlpha,F.premultipliedAlpha),a.setFunc(F.depthFunc),a.setTest(F.depthTest),a.setMask(F.depthWrite),r.setMask(F.colorWrite);let tt=F.stencilWrite;o.setTest(tt),tt&&(o.setMask(F.stencilWriteMask),o.setFunc(F.stencilFunc,F.stencilRef,F.stencilFuncMask),o.setOp(F.stencilFail,F.stencilZFail,F.stencilZPass)),ue(F.polygonOffset,F.polygonOffsetFactor,F.polygonOffsetUnits),F.alphaToCoverage===!0?ot(i.SAMPLE_ALPHA_TO_COVERAGE):Rt(i.SAMPLE_ALPHA_TO_COVERAGE)}function Xt(F){y!==F&&(F?i.frontFace(i.CW):i.frontFace(i.CCW),y=F)}function qt(F){F!==md?(ot(i.CULL_FACE),F!==L&&(F===qh?i.cullFace(i.BACK):F===gd?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):Rt(i.CULL_FACE),L=F}function Et(F){F!==H&&(w&&i.lineWidth(F),H=F)}function ue(F,lt,J){F?(ot(i.POLYGON_OFFSET_FILL),(z!==lt||E!==J)&&(i.polygonOffset(lt,J),z=lt,E=J)):Rt(i.POLYGON_OFFSET_FILL)}function wt(F){F?ot(i.SCISSOR_TEST):Rt(i.SCISSOR_TEST)}function P(F){F===void 0&&(F=i.TEXTURE0+I-1),X!==F&&(i.activeTexture(F),X=F)}function M(F,lt,J){J===void 0&&(X===null?J=i.TEXTURE0+I-1:J=X);let tt=Z[J];tt===void 0&&(tt={type:void 0,texture:void 0},Z[J]=tt),(tt.type!==F||tt.texture!==lt)&&(X!==J&&(i.activeTexture(J),X=J),i.bindTexture(F,lt||gt[F]),tt.type=F,tt.texture=lt)}function W(){let F=Z[X];F!==void 0&&F.type!==void 0&&(i.bindTexture(F.type,null),F.type=void 0,F.texture=void 0)}function Q(){try{i.compressedTexImage2D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function et(){try{i.compressedTexImage3D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function j(){try{i.texSubImage2D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Mt(){try{i.texSubImage3D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function ct(){try{i.compressedTexSubImage2D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function dt(){try{i.compressedTexSubImage3D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Jt(){try{i.texStorage2D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function st(){try{i.texStorage3D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function pt(){try{i.texImage2D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function At(){try{i.texImage3D.apply(i,arguments)}catch(F){console.error("THREE.WebGLState:",F)}}function Pt(F){Gt.equals(F)===!1&&(i.scissor(F.x,F.y,F.z,F.w),Gt.copy(F))}function mt(F){$.equals(F)===!1&&(i.viewport(F.x,F.y,F.z,F.w),$.copy(F))}function Yt(F,lt){let J=c.get(lt);J===void 0&&(J=new WeakMap,c.set(lt,J));let tt=J.get(F);tt===void 0&&(tt=i.getUniformBlockIndex(lt,F.name),J.set(F,tt))}function Ot(F,lt){let tt=c.get(lt).get(F);l.get(lt)!==tt&&(i.uniformBlockBinding(lt,tt,F.__bindingPointIndex),l.set(lt,tt))}function ce(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),a.setReversed(!1),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),h={},X=null,Z={},d={},f=new WeakMap,p=[],_=null,x=!1,g=null,u=null,S=null,v=null,m=null,A=null,C=null,R=new Tt(0,0,0),U=0,b=!1,y=null,L=null,H=null,z=null,E=null,Gt.set(0,0,i.canvas.width,i.canvas.height),$.set(0,0,i.canvas.width,i.canvas.height),r.reset(),a.reset(),o.reset()}return{buffers:{color:r,depth:a,stencil:o},enable:ot,disable:Rt,bindFramebuffer:Dt,drawBuffers:kt,useProgram:_e,setBlending:k,setMaterial:bn,setFlipSided:Xt,setCullFace:qt,setLineWidth:Et,setPolygonOffset:ue,setScissorTest:wt,activeTexture:P,bindTexture:M,unbindTexture:W,compressedTexImage2D:Q,compressedTexImage3D:et,texImage2D:pt,texImage3D:At,updateUBOMapping:Yt,uniformBlockBinding:Ot,texStorage2D:Jt,texStorage3D:st,texSubImage2D:j,texSubImage3D:Mt,compressedTexSubImage2D:ct,compressedTexSubImage3D:dt,scissor:Pt,viewport:mt,reset:ce}}function Wu(i,t,e,n){let s=X_(n);switch(e){case rf:return i*t;case of:return i*t;case lf:return i*t*2;case cf:return i*t/s.components*s.byteLength;case Xc:return i*t/s.components*s.byteLength;case hf:return i*t*2/s.components*s.byteLength;case qc:return i*t*2/s.components*s.byteLength;case af:return i*t*3/s.components*s.byteLength;case On:return i*t*4/s.components*s.byteLength;case Yc:return i*t*4/s.components*s.byteLength;case Va:case Ha:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Ga:case Wa:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Bl:case kl:return Math.max(i,16)*Math.max(t,8)/4;case Ol:case zl:return Math.max(i,8)*Math.max(t,8)/2;case Vl:case Hl:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Gl:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Wl:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Xl:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case ql:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case Yl:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Zl:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case Jl:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case $l:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Kl:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case jl:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case Ql:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case tc:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case ec:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case nc:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case ic:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case Xa:case sc:case rc:return Math.ceil(i/4)*Math.ceil(t/4)*16;case uf:case ac:return Math.ceil(i/4)*Math.ceil(t/4)*8;case oc:case lc:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function X_(i){switch(i){case _i:case ef:return{byteLength:1,components:1};case Br:case nf:case Xr:return{byteLength:2,components:1};case Gc:case Wc:return{byteLength:2,components:4};case hs:case Hc:case di:return{byteLength:4,components:1};case sf:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}function q_(i,t,e,n,s,r,a){let o=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,l=typeof navigator=="undefined"?!1:/OculusBrowser/g.test(navigator.userAgent),c=new jt,h=new WeakMap,d,f=new WeakMap,p=!1;try{p=typeof OffscreenCanvas!="undefined"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function _(P,M){return p?new OffscreenCanvas(P,M):Za("canvas")}function x(P,M,W){let Q=1,et=wt(P);if((et.width>W||et.height>W)&&(Q=W/Math.max(et.width,et.height)),Q<1)if(typeof HTMLImageElement!="undefined"&&P instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&P instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&P instanceof ImageBitmap||typeof VideoFrame!="undefined"&&P instanceof VideoFrame){let j=Math.floor(Q*et.width),Mt=Math.floor(Q*et.height);d===void 0&&(d=_(j,Mt));let ct=M?_(j,Mt):d;return ct.width=j,ct.height=Mt,ct.getContext("2d").drawImage(P,0,0,j,Mt),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+et.width+"x"+et.height+") to ("+j+"x"+Mt+")."),ct}else return"data"in P&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+et.width+"x"+et.height+")."),P;return P}function g(P){return P.generateMipmaps}function u(P){i.generateMipmap(P)}function S(P){return P.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:P.isWebGL3DRenderTarget?i.TEXTURE_3D:P.isWebGLArrayRenderTarget||P.isCompressedArrayTexture?i.TEXTURE_2D_ARRAY:i.TEXTURE_2D}function v(P,M,W,Q,et=!1){if(P!==null){if(i[P]!==void 0)return i[P];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+P+"'")}let j=M;if(M===i.RED&&(W===i.FLOAT&&(j=i.R32F),W===i.HALF_FLOAT&&(j=i.R16F),W===i.UNSIGNED_BYTE&&(j=i.R8)),M===i.RED_INTEGER&&(W===i.UNSIGNED_BYTE&&(j=i.R8UI),W===i.UNSIGNED_SHORT&&(j=i.R16UI),W===i.UNSIGNED_INT&&(j=i.R32UI),W===i.BYTE&&(j=i.R8I),W===i.SHORT&&(j=i.R16I),W===i.INT&&(j=i.R32I)),M===i.RG&&(W===i.FLOAT&&(j=i.RG32F),W===i.HALF_FLOAT&&(j=i.RG16F),W===i.UNSIGNED_BYTE&&(j=i.RG8)),M===i.RG_INTEGER&&(W===i.UNSIGNED_BYTE&&(j=i.RG8UI),W===i.UNSIGNED_SHORT&&(j=i.RG16UI),W===i.UNSIGNED_INT&&(j=i.RG32UI),W===i.BYTE&&(j=i.RG8I),W===i.SHORT&&(j=i.RG16I),W===i.INT&&(j=i.RG32I)),M===i.RGB_INTEGER&&(W===i.UNSIGNED_BYTE&&(j=i.RGB8UI),W===i.UNSIGNED_SHORT&&(j=i.RGB16UI),W===i.UNSIGNED_INT&&(j=i.RGB32UI),W===i.BYTE&&(j=i.RGB8I),W===i.SHORT&&(j=i.RGB16I),W===i.INT&&(j=i.RGB32I)),M===i.RGBA_INTEGER&&(W===i.UNSIGNED_BYTE&&(j=i.RGBA8UI),W===i.UNSIGNED_SHORT&&(j=i.RGBA16UI),W===i.UNSIGNED_INT&&(j=i.RGBA32UI),W===i.BYTE&&(j=i.RGBA8I),W===i.SHORT&&(j=i.RGBA16I),W===i.INT&&(j=i.RGBA32I)),M===i.RGB&&W===i.UNSIGNED_INT_5_9_9_9_REV&&(j=i.RGB9_E5),M===i.RGBA){let Mt=et?xo:$t.getTransfer(Q);W===i.FLOAT&&(j=i.RGBA32F),W===i.HALF_FLOAT&&(j=i.RGBA16F),W===i.UNSIGNED_BYTE&&(j=Mt===re?i.SRGB8_ALPHA8:i.RGBA8),W===i.UNSIGNED_SHORT_4_4_4_4&&(j=i.RGBA4),W===i.UNSIGNED_SHORT_5_5_5_1&&(j=i.RGB5_A1)}return(j===i.R16F||j===i.R32F||j===i.RG16F||j===i.RG32F||j===i.RGBA16F||j===i.RGBA32F)&&t.get("EXT_color_buffer_float"),j}function m(P,M){let W;return P?M===null||M===hs||M===tr?W=i.DEPTH24_STENCIL8:M===di?W=i.DEPTH32F_STENCIL8:M===Br&&(W=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):M===null||M===hs||M===tr?W=i.DEPTH_COMPONENT24:M===di?W=i.DEPTH_COMPONENT32F:M===Br&&(W=i.DEPTH_COMPONENT16),W}function A(P,M){return g(P)===!0||P.isFramebufferTexture&&P.minFilter!==Bn&&P.minFilter!==Zn?Math.log2(Math.max(M.width,M.height))+1:P.mipmaps!==void 0&&P.mipmaps.length>0?P.mipmaps.length:P.isCompressedTexture&&Array.isArray(P.image)?M.mipmaps.length:1}function C(P){let M=P.target;M.removeEventListener("dispose",C),U(M),M.isVideoTexture&&h.delete(M)}function R(P){let M=P.target;M.removeEventListener("dispose",R),y(M)}function U(P){let M=n.get(P);if(M.__webglInit===void 0)return;let W=P.source,Q=f.get(W);if(Q){let et=Q[M.__cacheKey];et.usedTimes--,et.usedTimes===0&&b(P),Object.keys(Q).length===0&&f.delete(W)}n.remove(P)}function b(P){let M=n.get(P);i.deleteTexture(M.__webglTexture);let W=P.source,Q=f.get(W);delete Q[M.__cacheKey],a.memory.textures--}function y(P){let M=n.get(P);if(P.depthTexture&&(P.depthTexture.dispose(),n.remove(P.depthTexture)),P.isWebGLCubeRenderTarget)for(let Q=0;Q<6;Q++){if(Array.isArray(M.__webglFramebuffer[Q]))for(let et=0;et<M.__webglFramebuffer[Q].length;et++)i.deleteFramebuffer(M.__webglFramebuffer[Q][et]);else i.deleteFramebuffer(M.__webglFramebuffer[Q]);M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer[Q])}else{if(Array.isArray(M.__webglFramebuffer))for(let Q=0;Q<M.__webglFramebuffer.length;Q++)i.deleteFramebuffer(M.__webglFramebuffer[Q]);else i.deleteFramebuffer(M.__webglFramebuffer);if(M.__webglDepthbuffer&&i.deleteRenderbuffer(M.__webglDepthbuffer),M.__webglMultisampledFramebuffer&&i.deleteFramebuffer(M.__webglMultisampledFramebuffer),M.__webglColorRenderbuffer)for(let Q=0;Q<M.__webglColorRenderbuffer.length;Q++)M.__webglColorRenderbuffer[Q]&&i.deleteRenderbuffer(M.__webglColorRenderbuffer[Q]);M.__webglDepthRenderbuffer&&i.deleteRenderbuffer(M.__webglDepthRenderbuffer)}let W=P.textures;for(let Q=0,et=W.length;Q<et;Q++){let j=n.get(W[Q]);j.__webglTexture&&(i.deleteTexture(j.__webglTexture),a.memory.textures--),n.remove(W[Q])}n.remove(P)}let L=0;function H(){L=0}function z(){let P=L;return P>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+P+" texture units while this GPU supports only "+s.maxTextures),L+=1,P}function E(P){let M=[];return M.push(P.wrapS),M.push(P.wrapT),M.push(P.wrapR||0),M.push(P.magFilter),M.push(P.minFilter),M.push(P.anisotropy),M.push(P.internalFormat),M.push(P.format),M.push(P.type),M.push(P.generateMipmaps),M.push(P.premultiplyAlpha),M.push(P.flipY),M.push(P.unpackAlignment),M.push(P.colorSpace),M.join()}function I(P,M){let W=n.get(P);if(P.isVideoTexture&&Et(P),P.isRenderTargetTexture===!1&&P.version>0&&W.__version!==P.version){let Q=P.image;if(Q===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(Q.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{$(W,P,M);return}}e.bindTexture(i.TEXTURE_2D,W.__webglTexture,i.TEXTURE0+M)}function w(P,M){let W=n.get(P);if(P.version>0&&W.__version!==P.version){$(W,P,M);return}e.bindTexture(i.TEXTURE_2D_ARRAY,W.__webglTexture,i.TEXTURE0+M)}function N(P,M){let W=n.get(P);if(P.version>0&&W.__version!==P.version){$(W,P,M);return}e.bindTexture(i.TEXTURE_3D,W.__webglTexture,i.TEXTURE0+M)}function D(P,M){let W=n.get(P);if(P.version>0&&W.__version!==P.version){it(W,P,M);return}e.bindTexture(i.TEXTURE_CUBE_MAP,W.__webglTexture,i.TEXTURE0+M)}let X={[Nl]:i.REPEAT,[ls]:i.CLAMP_TO_EDGE,[Fl]:i.MIRRORED_REPEAT},Z={[Bn]:i.NEAREST,[Xd]:i.NEAREST_MIPMAP_NEAREST,[ma]:i.NEAREST_MIPMAP_LINEAR,[Zn]:i.LINEAR,[qo]:i.LINEAR_MIPMAP_NEAREST,[cs]:i.LINEAR_MIPMAP_LINEAR},nt={[Jd]:i.NEVER,[ep]:i.ALWAYS,[$d]:i.LESS,[ff]:i.LEQUAL,[Kd]:i.EQUAL,[tp]:i.GEQUAL,[jd]:i.GREATER,[Qd]:i.NOTEQUAL};function _t(P,M){if(M.type===di&&t.has("OES_texture_float_linear")===!1&&(M.magFilter===Zn||M.magFilter===qo||M.magFilter===ma||M.magFilter===cs||M.minFilter===Zn||M.minFilter===qo||M.minFilter===ma||M.minFilter===cs)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(P,i.TEXTURE_WRAP_S,X[M.wrapS]),i.texParameteri(P,i.TEXTURE_WRAP_T,X[M.wrapT]),(P===i.TEXTURE_3D||P===i.TEXTURE_2D_ARRAY)&&i.texParameteri(P,i.TEXTURE_WRAP_R,X[M.wrapR]),i.texParameteri(P,i.TEXTURE_MAG_FILTER,Z[M.magFilter]),i.texParameteri(P,i.TEXTURE_MIN_FILTER,Z[M.minFilter]),M.compareFunction&&(i.texParameteri(P,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(P,i.TEXTURE_COMPARE_FUNC,nt[M.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(M.magFilter===Bn||M.minFilter!==ma&&M.minFilter!==cs||M.type===di&&t.has("OES_texture_float_linear")===!1)return;if(M.anisotropy>1||n.get(M).__currentAnisotropy){let W=t.get("EXT_texture_filter_anisotropic");i.texParameterf(P,W.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(M.anisotropy,s.getMaxAnisotropy())),n.get(M).__currentAnisotropy=M.anisotropy}}}function Gt(P,M){let W=!1;P.__webglInit===void 0&&(P.__webglInit=!0,M.addEventListener("dispose",C));let Q=M.source,et=f.get(Q);et===void 0&&(et={},f.set(Q,et));let j=E(M);if(j!==P.__cacheKey){et[j]===void 0&&(et[j]={texture:i.createTexture(),usedTimes:0},a.memory.textures++,W=!0),et[j].usedTimes++;let Mt=et[P.__cacheKey];Mt!==void 0&&(et[P.__cacheKey].usedTimes--,Mt.usedTimes===0&&b(M)),P.__cacheKey=j,P.__webglTexture=et[j].texture}return W}function $(P,M,W){let Q=i.TEXTURE_2D;(M.isDataArrayTexture||M.isCompressedArrayTexture)&&(Q=i.TEXTURE_2D_ARRAY),M.isData3DTexture&&(Q=i.TEXTURE_3D);let et=Gt(P,M),j=M.source;e.bindTexture(Q,P.__webglTexture,i.TEXTURE0+W);let Mt=n.get(j);if(j.version!==Mt.__version||et===!0){e.activeTexture(i.TEXTURE0+W);let ct=$t.getPrimaries($t.workingColorSpace),dt=M.colorSpace===Fi?null:$t.getPrimaries(M.colorSpace),Jt=M.colorSpace===Fi||ct===dt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Jt);let st=x(M.image,!1,s.maxTextureSize);st=ue(M,st);let pt=r.convert(M.format,M.colorSpace),At=r.convert(M.type),Pt=v(M.internalFormat,pt,At,M.colorSpace,M.isVideoTexture);_t(Q,M);let mt,Yt=M.mipmaps,Ot=M.isVideoTexture!==!0,ce=Mt.__version===void 0||et===!0,F=j.dataReady,lt=A(M,st);if(M.isDepthTexture)Pt=m(M.format===er,M.type),ce&&(Ot?e.texStorage2D(i.TEXTURE_2D,1,Pt,st.width,st.height):e.texImage2D(i.TEXTURE_2D,0,Pt,st.width,st.height,0,pt,At,null));else if(M.isDataTexture)if(Yt.length>0){Ot&&ce&&e.texStorage2D(i.TEXTURE_2D,lt,Pt,Yt[0].width,Yt[0].height);for(let J=0,tt=Yt.length;J<tt;J++)mt=Yt[J],Ot?F&&e.texSubImage2D(i.TEXTURE_2D,J,0,0,mt.width,mt.height,pt,At,mt.data):e.texImage2D(i.TEXTURE_2D,J,Pt,mt.width,mt.height,0,pt,At,mt.data);M.generateMipmaps=!1}else Ot?(ce&&e.texStorage2D(i.TEXTURE_2D,lt,Pt,st.width,st.height),F&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,st.width,st.height,pt,At,st.data)):e.texImage2D(i.TEXTURE_2D,0,Pt,st.width,st.height,0,pt,At,st.data);else if(M.isCompressedTexture)if(M.isCompressedArrayTexture){Ot&&ce&&e.texStorage3D(i.TEXTURE_2D_ARRAY,lt,Pt,Yt[0].width,Yt[0].height,st.depth);for(let J=0,tt=Yt.length;J<tt;J++)if(mt=Yt[J],M.format!==On)if(pt!==null)if(Ot){if(F)if(M.layerUpdates.size>0){let ft=Wu(mt.width,mt.height,M.format,M.type);for(let ht of M.layerUpdates){let Ut=mt.data.subarray(ht*ft/mt.data.BYTES_PER_ELEMENT,(ht+1)*ft/mt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,J,0,0,ht,mt.width,mt.height,1,pt,Ut)}M.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,J,0,0,0,mt.width,mt.height,st.depth,pt,mt.data)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,J,Pt,mt.width,mt.height,st.depth,0,mt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Ot?F&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,J,0,0,0,mt.width,mt.height,st.depth,pt,At,mt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,J,Pt,mt.width,mt.height,st.depth,0,pt,At,mt.data)}else{Ot&&ce&&e.texStorage2D(i.TEXTURE_2D,lt,Pt,Yt[0].width,Yt[0].height);for(let J=0,tt=Yt.length;J<tt;J++)mt=Yt[J],M.format!==On?pt!==null?Ot?F&&e.compressedTexSubImage2D(i.TEXTURE_2D,J,0,0,mt.width,mt.height,pt,mt.data):e.compressedTexImage2D(i.TEXTURE_2D,J,Pt,mt.width,mt.height,0,mt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Ot?F&&e.texSubImage2D(i.TEXTURE_2D,J,0,0,mt.width,mt.height,pt,At,mt.data):e.texImage2D(i.TEXTURE_2D,J,Pt,mt.width,mt.height,0,pt,At,mt.data)}else if(M.isDataArrayTexture)if(Ot){if(ce&&e.texStorage3D(i.TEXTURE_2D_ARRAY,lt,Pt,st.width,st.height,st.depth),F)if(M.layerUpdates.size>0){let J=Wu(st.width,st.height,M.format,M.type);for(let tt of M.layerUpdates){let ft=st.data.subarray(tt*J/st.data.BYTES_PER_ELEMENT,(tt+1)*J/st.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,tt,st.width,st.height,1,pt,At,ft)}M.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,st.width,st.height,st.depth,pt,At,st.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Pt,st.width,st.height,st.depth,0,pt,At,st.data);else if(M.isData3DTexture)Ot?(ce&&e.texStorage3D(i.TEXTURE_3D,lt,Pt,st.width,st.height,st.depth),F&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,st.width,st.height,st.depth,pt,At,st.data)):e.texImage3D(i.TEXTURE_3D,0,Pt,st.width,st.height,st.depth,0,pt,At,st.data);else if(M.isFramebufferTexture){if(ce)if(Ot)e.texStorage2D(i.TEXTURE_2D,lt,Pt,st.width,st.height);else{let J=st.width,tt=st.height;for(let ft=0;ft<lt;ft++)e.texImage2D(i.TEXTURE_2D,ft,Pt,J,tt,0,pt,At,null),J>>=1,tt>>=1}}else if(Yt.length>0){if(Ot&&ce){let J=wt(Yt[0]);e.texStorage2D(i.TEXTURE_2D,lt,Pt,J.width,J.height)}for(let J=0,tt=Yt.length;J<tt;J++)mt=Yt[J],Ot?F&&e.texSubImage2D(i.TEXTURE_2D,J,0,0,pt,At,mt):e.texImage2D(i.TEXTURE_2D,J,Pt,pt,At,mt);M.generateMipmaps=!1}else if(Ot){if(ce){let J=wt(st);e.texStorage2D(i.TEXTURE_2D,lt,Pt,J.width,J.height)}F&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,pt,At,st)}else e.texImage2D(i.TEXTURE_2D,0,Pt,pt,At,st);g(M)&&u(Q),Mt.__version=j.version,M.onUpdate&&M.onUpdate(M)}P.__version=M.version}function it(P,M,W){if(M.image.length!==6)return;let Q=Gt(P,M),et=M.source;e.bindTexture(i.TEXTURE_CUBE_MAP,P.__webglTexture,i.TEXTURE0+W);let j=n.get(et);if(et.version!==j.__version||Q===!0){e.activeTexture(i.TEXTURE0+W);let Mt=$t.getPrimaries($t.workingColorSpace),ct=M.colorSpace===Fi?null:$t.getPrimaries(M.colorSpace),dt=M.colorSpace===Fi||Mt===ct?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,M.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,M.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,M.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,dt);let Jt=M.isCompressedTexture||M.image[0].isCompressedTexture,st=M.image[0]&&M.image[0].isDataTexture,pt=[];for(let tt=0;tt<6;tt++)!Jt&&!st?pt[tt]=x(M.image[tt],!0,s.maxCubemapSize):pt[tt]=st?M.image[tt].image:M.image[tt],pt[tt]=ue(M,pt[tt]);let At=pt[0],Pt=r.convert(M.format,M.colorSpace),mt=r.convert(M.type),Yt=v(M.internalFormat,Pt,mt,M.colorSpace),Ot=M.isVideoTexture!==!0,ce=j.__version===void 0||Q===!0,F=et.dataReady,lt=A(M,At);_t(i.TEXTURE_CUBE_MAP,M);let J;if(Jt){Ot&&ce&&e.texStorage2D(i.TEXTURE_CUBE_MAP,lt,Yt,At.width,At.height);for(let tt=0;tt<6;tt++){J=pt[tt].mipmaps;for(let ft=0;ft<J.length;ft++){let ht=J[ft];M.format!==On?Pt!==null?Ot?F&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft,0,0,ht.width,ht.height,Pt,ht.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft,Yt,ht.width,ht.height,0,ht.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Ot?F&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft,0,0,ht.width,ht.height,Pt,mt,ht.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft,Yt,ht.width,ht.height,0,Pt,mt,ht.data)}}}else{if(J=M.mipmaps,Ot&&ce){J.length>0&&lt++;let tt=wt(pt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,lt,Yt,tt.width,tt.height)}for(let tt=0;tt<6;tt++)if(st){Ot?F&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,0,0,pt[tt].width,pt[tt].height,Pt,mt,pt[tt].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,Yt,pt[tt].width,pt[tt].height,0,Pt,mt,pt[tt].data);for(let ft=0;ft<J.length;ft++){let Ut=J[ft].image[tt].image;Ot?F&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft+1,0,0,Ut.width,Ut.height,Pt,mt,Ut.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft+1,Yt,Ut.width,Ut.height,0,Pt,mt,Ut.data)}}else{Ot?F&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,0,0,Pt,mt,pt[tt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,0,Yt,Pt,mt,pt[tt]);for(let ft=0;ft<J.length;ft++){let ht=J[ft];Ot?F&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft+1,0,0,Pt,mt,ht.image[tt]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+tt,ft+1,Yt,Pt,mt,ht.image[tt])}}}g(M)&&u(i.TEXTURE_CUBE_MAP),j.__version=et.version,M.onUpdate&&M.onUpdate(M)}P.__version=M.version}function gt(P,M,W,Q,et,j){let Mt=r.convert(W.format,W.colorSpace),ct=r.convert(W.type),dt=v(W.internalFormat,Mt,ct,W.colorSpace),Jt=n.get(M),st=n.get(W);if(st.__renderTarget=M,!Jt.__hasExternalTextures){let pt=Math.max(1,M.width>>j),At=Math.max(1,M.height>>j);et===i.TEXTURE_3D||et===i.TEXTURE_2D_ARRAY?e.texImage3D(et,j,dt,pt,At,M.depth,0,Mt,ct,null):e.texImage2D(et,j,dt,pt,At,0,Mt,ct,null)}e.bindFramebuffer(i.FRAMEBUFFER,P),qt(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,Q,et,st.__webglTexture,0,Xt(M)):(et===i.TEXTURE_2D||et>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&et<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,Q,et,st.__webglTexture,j),e.bindFramebuffer(i.FRAMEBUFFER,null)}function ot(P,M,W){if(i.bindRenderbuffer(i.RENDERBUFFER,P),M.depthBuffer){let Q=M.depthTexture,et=Q&&Q.isDepthTexture?Q.type:null,j=m(M.stencilBuffer,et),Mt=M.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,ct=Xt(M);qt(M)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,ct,j,M.width,M.height):W?i.renderbufferStorageMultisample(i.RENDERBUFFER,ct,j,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,j,M.width,M.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,Mt,i.RENDERBUFFER,P)}else{let Q=M.textures;for(let et=0;et<Q.length;et++){let j=Q[et],Mt=r.convert(j.format,j.colorSpace),ct=r.convert(j.type),dt=v(j.internalFormat,Mt,ct,j.colorSpace),Jt=Xt(M);W&&qt(M)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Jt,dt,M.width,M.height):qt(M)?o.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Jt,dt,M.width,M.height):i.renderbufferStorage(i.RENDERBUFFER,dt,M.width,M.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function Rt(P,M){if(M&&M.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,P),!(M.depthTexture&&M.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");let Q=n.get(M.depthTexture);Q.__renderTarget=M,(!Q.__webglTexture||M.depthTexture.image.width!==M.width||M.depthTexture.image.height!==M.height)&&(M.depthTexture.image.width=M.width,M.depthTexture.image.height=M.height,M.depthTexture.needsUpdate=!0),I(M.depthTexture,0);let et=Q.__webglTexture,j=Xt(M);if(M.depthTexture.format===Zs)qt(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,et,0,j):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,et,0);else if(M.depthTexture.format===er)qt(M)?o.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,et,0,j):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,et,0);else throw new Error("Unknown depthTexture format")}function Dt(P){let M=n.get(P),W=P.isWebGLCubeRenderTarget===!0;if(M.__boundDepthTexture!==P.depthTexture){let Q=P.depthTexture;if(M.__depthDisposeCallback&&M.__depthDisposeCallback(),Q){let et=()=>{delete M.__boundDepthTexture,delete M.__depthDisposeCallback,Q.removeEventListener("dispose",et)};Q.addEventListener("dispose",et),M.__depthDisposeCallback=et}M.__boundDepthTexture=Q}if(P.depthTexture&&!M.__autoAllocateDepthBuffer){if(W)throw new Error("target.depthTexture not supported in Cube render targets");Rt(M.__webglFramebuffer,P)}else if(W){M.__webglDepthbuffer=[];for(let Q=0;Q<6;Q++)if(e.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer[Q]),M.__webglDepthbuffer[Q]===void 0)M.__webglDepthbuffer[Q]=i.createRenderbuffer(),ot(M.__webglDepthbuffer[Q],P,!1);else{let et=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,j=M.__webglDepthbuffer[Q];i.bindRenderbuffer(i.RENDERBUFFER,j),i.framebufferRenderbuffer(i.FRAMEBUFFER,et,i.RENDERBUFFER,j)}}else if(e.bindFramebuffer(i.FRAMEBUFFER,M.__webglFramebuffer),M.__webglDepthbuffer===void 0)M.__webglDepthbuffer=i.createRenderbuffer(),ot(M.__webglDepthbuffer,P,!1);else{let Q=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,et=M.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,et),i.framebufferRenderbuffer(i.FRAMEBUFFER,Q,i.RENDERBUFFER,et)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function kt(P,M,W){let Q=n.get(P);M!==void 0&&gt(Q.__webglFramebuffer,P,P.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),W!==void 0&&Dt(P)}function _e(P){let M=P.texture,W=n.get(P),Q=n.get(M);P.addEventListener("dispose",R);let et=P.textures,j=P.isWebGLCubeRenderTarget===!0,Mt=et.length>1;if(Mt||(Q.__webglTexture===void 0&&(Q.__webglTexture=i.createTexture()),Q.__version=M.version,a.memory.textures++),j){W.__webglFramebuffer=[];for(let ct=0;ct<6;ct++)if(M.mipmaps&&M.mipmaps.length>0){W.__webglFramebuffer[ct]=[];for(let dt=0;dt<M.mipmaps.length;dt++)W.__webglFramebuffer[ct][dt]=i.createFramebuffer()}else W.__webglFramebuffer[ct]=i.createFramebuffer()}else{if(M.mipmaps&&M.mipmaps.length>0){W.__webglFramebuffer=[];for(let ct=0;ct<M.mipmaps.length;ct++)W.__webglFramebuffer[ct]=i.createFramebuffer()}else W.__webglFramebuffer=i.createFramebuffer();if(Mt)for(let ct=0,dt=et.length;ct<dt;ct++){let Jt=n.get(et[ct]);Jt.__webglTexture===void 0&&(Jt.__webglTexture=i.createTexture(),a.memory.textures++)}if(P.samples>0&&qt(P)===!1){W.__webglMultisampledFramebuffer=i.createFramebuffer(),W.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,W.__webglMultisampledFramebuffer);for(let ct=0;ct<et.length;ct++){let dt=et[ct];W.__webglColorRenderbuffer[ct]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,W.__webglColorRenderbuffer[ct]);let Jt=r.convert(dt.format,dt.colorSpace),st=r.convert(dt.type),pt=v(dt.internalFormat,Jt,st,dt.colorSpace,P.isXRRenderTarget===!0),At=Xt(P);i.renderbufferStorageMultisample(i.RENDERBUFFER,At,pt,P.width,P.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+ct,i.RENDERBUFFER,W.__webglColorRenderbuffer[ct])}i.bindRenderbuffer(i.RENDERBUFFER,null),P.depthBuffer&&(W.__webglDepthRenderbuffer=i.createRenderbuffer(),ot(W.__webglDepthRenderbuffer,P,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(j){e.bindTexture(i.TEXTURE_CUBE_MAP,Q.__webglTexture),_t(i.TEXTURE_CUBE_MAP,M);for(let ct=0;ct<6;ct++)if(M.mipmaps&&M.mipmaps.length>0)for(let dt=0;dt<M.mipmaps.length;dt++)gt(W.__webglFramebuffer[ct][dt],P,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,dt);else gt(W.__webglFramebuffer[ct],P,M,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+ct,0);g(M)&&u(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(Mt){for(let ct=0,dt=et.length;ct<dt;ct++){let Jt=et[ct],st=n.get(Jt);e.bindTexture(i.TEXTURE_2D,st.__webglTexture),_t(i.TEXTURE_2D,Jt),gt(W.__webglFramebuffer,P,Jt,i.COLOR_ATTACHMENT0+ct,i.TEXTURE_2D,0),g(Jt)&&u(i.TEXTURE_2D)}e.unbindTexture()}else{let ct=i.TEXTURE_2D;if((P.isWebGL3DRenderTarget||P.isWebGLArrayRenderTarget)&&(ct=P.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(ct,Q.__webglTexture),_t(ct,M),M.mipmaps&&M.mipmaps.length>0)for(let dt=0;dt<M.mipmaps.length;dt++)gt(W.__webglFramebuffer[dt],P,M,i.COLOR_ATTACHMENT0,ct,dt);else gt(W.__webglFramebuffer,P,M,i.COLOR_ATTACHMENT0,ct,0);g(M)&&u(ct),e.unbindTexture()}P.depthBuffer&&Dt(P)}function Zt(P){let M=P.textures;for(let W=0,Q=M.length;W<Q;W++){let et=M[W];if(g(et)){let j=S(P),Mt=n.get(et).__webglTexture;e.bindTexture(j,Mt),u(j),e.unbindTexture()}}}let Te=[],k=[];function bn(P){if(P.samples>0){if(qt(P)===!1){let M=P.textures,W=P.width,Q=P.height,et=i.COLOR_BUFFER_BIT,j=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Mt=n.get(P),ct=M.length>1;if(ct)for(let dt=0;dt<M.length;dt++)e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+dt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+dt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Mt.__webglFramebuffer);for(let dt=0;dt<M.length;dt++){if(P.resolveDepthBuffer&&(P.depthBuffer&&(et|=i.DEPTH_BUFFER_BIT),P.stencilBuffer&&P.resolveStencilBuffer&&(et|=i.STENCIL_BUFFER_BIT)),ct){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,Mt.__webglColorRenderbuffer[dt]);let Jt=n.get(M[dt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,Jt,0)}i.blitFramebuffer(0,0,W,Q,0,0,W,Q,et,i.NEAREST),l===!0&&(Te.length=0,k.length=0,Te.push(i.COLOR_ATTACHMENT0+dt),P.depthBuffer&&P.resolveDepthBuffer===!1&&(Te.push(j),k.push(j),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,k)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Te))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),ct)for(let dt=0;dt<M.length;dt++){e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+dt,i.RENDERBUFFER,Mt.__webglColorRenderbuffer[dt]);let Jt=n.get(M[dt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,Mt.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+dt,i.TEXTURE_2D,Jt,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,Mt.__webglMultisampledFramebuffer)}else if(P.depthBuffer&&P.resolveDepthBuffer===!1&&l){let M=P.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[M])}}}function Xt(P){return Math.min(s.maxSamples,P.samples)}function qt(P){let M=n.get(P);return P.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&M.__useRenderToTexture!==!1}function Et(P){let M=a.render.frame;h.get(P)!==M&&(h.set(P,M),P.update())}function ue(P,M){let W=P.colorSpace,Q=P.format,et=P.type;return P.isCompressedTexture===!0||P.isVideoTexture===!0||W!==lr&&W!==Fi&&($t.getTransfer(W)===re?(Q!==On||et!==_i)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",W)),M}function wt(P){return typeof HTMLImageElement!="undefined"&&P instanceof HTMLImageElement?(c.width=P.naturalWidth||P.width,c.height=P.naturalHeight||P.height):typeof VideoFrame!="undefined"&&P instanceof VideoFrame?(c.width=P.displayWidth,c.height=P.displayHeight):(c.width=P.width,c.height=P.height),c}this.allocateTextureUnit=z,this.resetTextureUnits=H,this.setTexture2D=I,this.setTexture2DArray=w,this.setTexture3D=N,this.setTextureCube=D,this.rebindTextures=kt,this.setupRenderTarget=_e,this.updateRenderTargetMipmap=Zt,this.updateMultisampleRenderTarget=bn,this.setupDepthRenderbuffer=Dt,this.setupFrameBufferTexture=gt,this.useMultisampledRTT=qt}function Y_(i,t){function e(n,s=Fi){let r,a=$t.getTransfer(s);if(n===_i)return i.UNSIGNED_BYTE;if(n===Gc)return i.UNSIGNED_SHORT_4_4_4_4;if(n===Wc)return i.UNSIGNED_SHORT_5_5_5_1;if(n===sf)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===ef)return i.BYTE;if(n===nf)return i.SHORT;if(n===Br)return i.UNSIGNED_SHORT;if(n===Hc)return i.INT;if(n===hs)return i.UNSIGNED_INT;if(n===di)return i.FLOAT;if(n===Xr)return i.HALF_FLOAT;if(n===rf)return i.ALPHA;if(n===af)return i.RGB;if(n===On)return i.RGBA;if(n===of)return i.LUMINANCE;if(n===lf)return i.LUMINANCE_ALPHA;if(n===Zs)return i.DEPTH_COMPONENT;if(n===er)return i.DEPTH_STENCIL;if(n===cf)return i.RED;if(n===Xc)return i.RED_INTEGER;if(n===hf)return i.RG;if(n===qc)return i.RG_INTEGER;if(n===Yc)return i.RGBA_INTEGER;if(n===Va||n===Ha||n===Ga||n===Wa)if(a===re)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===Va)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Ha)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Ga)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===Wa)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===Va)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Ha)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Ga)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===Wa)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Ol||n===Bl||n===zl||n===kl)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Ol)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Bl)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===zl)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===kl)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Vl||n===Hl||n===Gl)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Vl||n===Hl)return a===re?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Gl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Wl||n===Xl||n===ql||n===Yl||n===Zl||n===Jl||n===$l||n===Kl||n===jl||n===Ql||n===tc||n===ec||n===nc||n===ic)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Wl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Xl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===ql)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Yl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Zl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Jl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===$l)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Kl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===jl)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Ql)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===tc)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===ec)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===nc)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===ic)return a===re?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Xa||n===sc||n===rc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===Xa)return a===re?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===sc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===rc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===uf||n===ac||n===oc||n===lc)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===Xa)return r.COMPRESSED_RED_RGTC1_EXT;if(n===ac)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===oc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===lc)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===tr?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var wc=class extends Xe{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}},mi=class extends Oe{constructor(){super(),this.isGroup=!0,this.type="Group"}},Z_={type:"move"},Fr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new mi,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new mi,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new G,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new G),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new mi,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new G,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new G),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,a=null,o=this._targetRay,l=this._grip,c=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(c&&t.hand){a=!0;for(let x of t.hand.values()){let g=e.getJointPose(x,n),u=this._getHandJoint(c,x);g!==null&&(u.matrix.fromArray(g.transform.matrix),u.matrix.decompose(u.position,u.rotation,u.scale),u.matrixWorldNeedsUpdate=!0,u.jointRadius=g.radius),u.visible=g!==null}let h=c.joints["index-finger-tip"],d=c.joints["thumb-tip"],f=h.position.distanceTo(d.position),p=.02,_=.005;c.inputState.pinching&&f>p+_?(c.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!c.inputState.pinching&&f<=p-_&&(c.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else l!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(l.matrix.fromArray(r.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,r.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(r.linearVelocity)):l.hasLinearVelocity=!1,r.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(r.angularVelocity)):l.hasAngularVelocity=!1));o!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(o.matrix.fromArray(s.transform.matrix),o.matrix.decompose(o.position,o.rotation,o.scale),o.matrixWorldNeedsUpdate=!0,s.linearVelocity?(o.hasLinearVelocity=!0,o.linearVelocity.copy(s.linearVelocity)):o.hasLinearVelocity=!1,s.angularVelocity?(o.hasAngularVelocity=!0,o.angularVelocity.copy(s.angularVelocity)):o.hasAngularVelocity=!1,this.dispatchEvent(Z_)))}return o!==null&&(o.visible=s!==null),l!==null&&(l.visible=r!==null),c!==null&&(c.visible=a!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new mi;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},J_=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,$_=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`,Tc=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,n){if(this.texture===null){let s=new xn,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=n.depthNear||e.depthFar!=n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new ln({vertexShader:J_,fragmentShader:$_,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new Se(new vi(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},Ec=class extends ki{constructor(t,e){super();let n=this,s=null,r=1,a=null,o="local-floor",l=1,c=null,h=null,d=null,f=null,p=null,_=null,x=new Tc,g=e.getContextAttributes(),u=null,S=null,v=[],m=[],A=new jt,C=null,R=new Xe;R.viewport=new be;let U=new Xe;U.viewport=new be;let b=[R,U],y=new wc,L=null,H=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let it=v[$];return it===void 0&&(it=new Fr,v[$]=it),it.getTargetRaySpace()},this.getControllerGrip=function($){let it=v[$];return it===void 0&&(it=new Fr,v[$]=it),it.getGripSpace()},this.getHand=function($){let it=v[$];return it===void 0&&(it=new Fr,v[$]=it),it.getHandSpace()};function z($){let it=m.indexOf($.inputSource);if(it===-1)return;let gt=v[it];gt!==void 0&&(gt.update($.inputSource,$.frame,c||a),gt.dispatchEvent({type:$.type,data:$.inputSource}))}function E(){s.removeEventListener("select",z),s.removeEventListener("selectstart",z),s.removeEventListener("selectend",z),s.removeEventListener("squeeze",z),s.removeEventListener("squeezestart",z),s.removeEventListener("squeezeend",z),s.removeEventListener("end",E),s.removeEventListener("inputsourceschange",I);for(let $=0;$<v.length;$++){let it=m[$];it!==null&&(m[$]=null,v[$].disconnect(it))}L=null,H=null,x.reset(),t.setRenderTarget(u),p=null,f=null,d=null,s=null,S=null,Gt.stop(),n.isPresenting=!1,t.setPixelRatio(C),t.setSize(A.width,A.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){r=$,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){o=$,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return c||a},this.setReferenceSpace=function($){c=$},this.getBaseLayer=function(){return f!==null?f:p},this.getBinding=function(){return d},this.getFrame=function(){return _},this.getSession=function(){return s},this.setSession=async function($){if(s=$,s!==null){if(u=t.getRenderTarget(),s.addEventListener("select",z),s.addEventListener("selectstart",z),s.addEventListener("selectend",z),s.addEventListener("squeeze",z),s.addEventListener("squeezestart",z),s.addEventListener("squeezeend",z),s.addEventListener("end",E),s.addEventListener("inputsourceschange",I),g.xrCompatible!==!0&&await e.makeXRCompatible(),C=t.getPixelRatio(),t.getSize(A),s.renderState.layers===void 0){let it={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:r};p=new XRWebGLLayer(s,e,it),s.updateRenderState({baseLayer:p}),t.setPixelRatio(1),t.setSize(p.framebufferWidth,p.framebufferHeight,!1),S=new xi(p.framebufferWidth,p.framebufferHeight,{format:On,type:_i,colorSpace:t.outputColorSpace,stencilBuffer:g.stencil})}else{let it=null,gt=null,ot=null;g.depth&&(ot=g.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,it=g.stencil?er:Zs,gt=g.stencil?tr:hs);let Rt={colorFormat:e.RGBA8,depthFormat:ot,scaleFactor:r};d=new XRWebGLBinding(s,e),f=d.createProjectionLayer(Rt),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),S=new xi(f.textureWidth,f.textureHeight,{format:On,type:_i,depthTexture:new so(f.textureWidth,f.textureHeight,gt,void 0,void 0,void 0,void 0,void 0,void 0,it),stencilBuffer:g.stencil,colorSpace:t.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(l),c=null,a=await s.requestReferenceSpace(o),Gt.setContext(s),Gt.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function I($){for(let it=0;it<$.removed.length;it++){let gt=$.removed[it],ot=m.indexOf(gt);ot>=0&&(m[ot]=null,v[ot].disconnect(gt))}for(let it=0;it<$.added.length;it++){let gt=$.added[it],ot=m.indexOf(gt);if(ot===-1){for(let Dt=0;Dt<v.length;Dt++)if(Dt>=m.length){m.push(gt),ot=Dt;break}else if(m[Dt]===null){m[Dt]=gt,ot=Dt;break}if(ot===-1)break}let Rt=v[ot];Rt&&Rt.connect(gt)}}let w=new G,N=new G;function D($,it,gt){w.setFromMatrixPosition(it.matrixWorld),N.setFromMatrixPosition(gt.matrixWorld);let ot=w.distanceTo(N),Rt=it.projectionMatrix.elements,Dt=gt.projectionMatrix.elements,kt=Rt[14]/(Rt[10]-1),_e=Rt[14]/(Rt[10]+1),Zt=(Rt[9]+1)/Rt[5],Te=(Rt[9]-1)/Rt[5],k=(Rt[8]-1)/Rt[0],bn=(Dt[8]+1)/Dt[0],Xt=kt*k,qt=kt*bn,Et=ot/(-k+bn),ue=Et*-k;if(it.matrixWorld.decompose($.position,$.quaternion,$.scale),$.translateX(ue),$.translateZ(Et),$.matrixWorld.compose($.position,$.quaternion,$.scale),$.matrixWorldInverse.copy($.matrixWorld).invert(),Rt[10]===-1)$.projectionMatrix.copy(it.projectionMatrix),$.projectionMatrixInverse.copy(it.projectionMatrixInverse);else{let wt=kt+Et,P=_e+Et,M=Xt-ue,W=qt+(ot-ue),Q=Zt*_e/P*wt,et=Te*_e/P*wt;$.projectionMatrix.makePerspective(M,W,Q,et,wt,P),$.projectionMatrixInverse.copy($.projectionMatrix).invert()}}function X($,it){it===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(it.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(s===null)return;let it=$.near,gt=$.far;x.texture!==null&&(x.depthNear>0&&(it=x.depthNear),x.depthFar>0&&(gt=x.depthFar)),y.near=U.near=R.near=it,y.far=U.far=R.far=gt,(L!==y.near||H!==y.far)&&(s.updateRenderState({depthNear:y.near,depthFar:y.far}),L=y.near,H=y.far),R.layers.mask=$.layers.mask|2,U.layers.mask=$.layers.mask|4,y.layers.mask=R.layers.mask|U.layers.mask;let ot=$.parent,Rt=y.cameras;X(y,ot);for(let Dt=0;Dt<Rt.length;Dt++)X(Rt[Dt],ot);Rt.length===2?D(y,R,U):y.projectionMatrix.copy(R.projectionMatrix),Z($,y,ot)};function Z($,it,gt){gt===null?$.matrix.copy(it.matrixWorld):($.matrix.copy(gt.matrixWorld),$.matrix.invert(),$.matrix.multiply(it.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(it.projectionMatrix),$.projectionMatrixInverse.copy(it.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=hc*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return y},this.getFoveation=function(){if(!(f===null&&p===null))return l},this.setFoveation=function($){l=$,f!==null&&(f.fixedFoveation=$),p!==null&&p.fixedFoveation!==void 0&&(p.fixedFoveation=$)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(y)};let nt=null;function _t($,it){if(h=it.getViewerPose(c||a),_=it,h!==null){let gt=h.views;p!==null&&(t.setRenderTargetFramebuffer(S,p.framebuffer),t.setRenderTarget(S));let ot=!1;gt.length!==y.cameras.length&&(y.cameras.length=0,ot=!0);for(let Dt=0;Dt<gt.length;Dt++){let kt=gt[Dt],_e=null;if(p!==null)_e=p.getViewport(kt);else{let Te=d.getViewSubImage(f,kt);_e=Te.viewport,Dt===0&&(t.setRenderTargetTextures(S,Te.colorTexture,f.ignoreDepthValues?void 0:Te.depthStencilTexture),t.setRenderTarget(S))}let Zt=b[Dt];Zt===void 0&&(Zt=new Xe,Zt.layers.enable(Dt),Zt.viewport=new be,b[Dt]=Zt),Zt.matrix.fromArray(kt.transform.matrix),Zt.matrix.decompose(Zt.position,Zt.quaternion,Zt.scale),Zt.projectionMatrix.fromArray(kt.projectionMatrix),Zt.projectionMatrixInverse.copy(Zt.projectionMatrix).invert(),Zt.viewport.set(_e.x,_e.y,_e.width,_e.height),Dt===0&&(y.matrix.copy(Zt.matrix),y.matrix.decompose(y.position,y.quaternion,y.scale)),ot===!0&&y.cameras.push(Zt)}let Rt=s.enabledFeatures;if(Rt&&Rt.includes("depth-sensing")){let Dt=d.getDepthInformation(gt[0]);Dt&&Dt.isValid&&Dt.texture&&x.init(t,Dt,s.renderState)}}for(let gt=0;gt<v.length;gt++){let ot=m[gt],Rt=v[gt];ot!==null&&Rt!==void 0&&Rt.update(ot,it,c||a)}nt&&nt($,it),it.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:it}),_=null}let Gt=new gf;Gt.setAnimationLoop(_t),this.setAnimationLoop=function($){nt=$},this.dispose=function(){}}},is=new vn,K_=new xe;function j_(i,t){function e(g,u){g.matrixAutoUpdate===!0&&g.updateMatrix(),u.value.copy(g.matrix)}function n(g,u){u.color.getRGB(g.fogColor.value,mf(i)),u.isFog?(g.fogNear.value=u.near,g.fogFar.value=u.far):u.isFogExp2&&(g.fogDensity.value=u.density)}function s(g,u,S,v,m){u.isMeshBasicMaterial||u.isMeshLambertMaterial?r(g,u):u.isMeshToonMaterial?(r(g,u),d(g,u)):u.isMeshPhongMaterial?(r(g,u),h(g,u)):u.isMeshStandardMaterial?(r(g,u),f(g,u),u.isMeshPhysicalMaterial&&p(g,u,m)):u.isMeshMatcapMaterial?(r(g,u),_(g,u)):u.isMeshDepthMaterial?r(g,u):u.isMeshDistanceMaterial?(r(g,u),x(g,u)):u.isMeshNormalMaterial?r(g,u):u.isLineBasicMaterial?(a(g,u),u.isLineDashedMaterial&&o(g,u)):u.isPointsMaterial?l(g,u,S,v):u.isSpriteMaterial?c(g,u):u.isShadowMaterial?(g.color.value.copy(u.color),g.opacity.value=u.opacity):u.isShaderMaterial&&(u.uniformsNeedUpdate=!1)}function r(g,u){g.opacity.value=u.opacity,u.color&&g.diffuse.value.copy(u.color),u.emissive&&g.emissive.value.copy(u.emissive).multiplyScalar(u.emissiveIntensity),u.map&&(g.map.value=u.map,e(u.map,g.mapTransform)),u.alphaMap&&(g.alphaMap.value=u.alphaMap,e(u.alphaMap,g.alphaMapTransform)),u.bumpMap&&(g.bumpMap.value=u.bumpMap,e(u.bumpMap,g.bumpMapTransform),g.bumpScale.value=u.bumpScale,u.side===an&&(g.bumpScale.value*=-1)),u.normalMap&&(g.normalMap.value=u.normalMap,e(u.normalMap,g.normalMapTransform),g.normalScale.value.copy(u.normalScale),u.side===an&&g.normalScale.value.negate()),u.displacementMap&&(g.displacementMap.value=u.displacementMap,e(u.displacementMap,g.displacementMapTransform),g.displacementScale.value=u.displacementScale,g.displacementBias.value=u.displacementBias),u.emissiveMap&&(g.emissiveMap.value=u.emissiveMap,e(u.emissiveMap,g.emissiveMapTransform)),u.specularMap&&(g.specularMap.value=u.specularMap,e(u.specularMap,g.specularMapTransform)),u.alphaTest>0&&(g.alphaTest.value=u.alphaTest);let S=t.get(u),v=S.envMap,m=S.envMapRotation;v&&(g.envMap.value=v,is.copy(m),is.x*=-1,is.y*=-1,is.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(is.y*=-1,is.z*=-1),g.envMapRotation.value.setFromMatrix4(K_.makeRotationFromEuler(is)),g.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=u.reflectivity,g.ior.value=u.ior,g.refractionRatio.value=u.refractionRatio),u.lightMap&&(g.lightMap.value=u.lightMap,g.lightMapIntensity.value=u.lightMapIntensity,e(u.lightMap,g.lightMapTransform)),u.aoMap&&(g.aoMap.value=u.aoMap,g.aoMapIntensity.value=u.aoMapIntensity,e(u.aoMap,g.aoMapTransform))}function a(g,u){g.diffuse.value.copy(u.color),g.opacity.value=u.opacity,u.map&&(g.map.value=u.map,e(u.map,g.mapTransform))}function o(g,u){g.dashSize.value=u.dashSize,g.totalSize.value=u.dashSize+u.gapSize,g.scale.value=u.scale}function l(g,u,S,v){g.diffuse.value.copy(u.color),g.opacity.value=u.opacity,g.size.value=u.size*S,g.scale.value=v*.5,u.map&&(g.map.value=u.map,e(u.map,g.uvTransform)),u.alphaMap&&(g.alphaMap.value=u.alphaMap,e(u.alphaMap,g.alphaMapTransform)),u.alphaTest>0&&(g.alphaTest.value=u.alphaTest)}function c(g,u){g.diffuse.value.copy(u.color),g.opacity.value=u.opacity,g.rotation.value=u.rotation,u.map&&(g.map.value=u.map,e(u.map,g.mapTransform)),u.alphaMap&&(g.alphaMap.value=u.alphaMap,e(u.alphaMap,g.alphaMapTransform)),u.alphaTest>0&&(g.alphaTest.value=u.alphaTest)}function h(g,u){g.specular.value.copy(u.specular),g.shininess.value=Math.max(u.shininess,1e-4)}function d(g,u){u.gradientMap&&(g.gradientMap.value=u.gradientMap)}function f(g,u){g.metalness.value=u.metalness,u.metalnessMap&&(g.metalnessMap.value=u.metalnessMap,e(u.metalnessMap,g.metalnessMapTransform)),g.roughness.value=u.roughness,u.roughnessMap&&(g.roughnessMap.value=u.roughnessMap,e(u.roughnessMap,g.roughnessMapTransform)),u.envMap&&(g.envMapIntensity.value=u.envMapIntensity)}function p(g,u,S){g.ior.value=u.ior,u.sheen>0&&(g.sheenColor.value.copy(u.sheenColor).multiplyScalar(u.sheen),g.sheenRoughness.value=u.sheenRoughness,u.sheenColorMap&&(g.sheenColorMap.value=u.sheenColorMap,e(u.sheenColorMap,g.sheenColorMapTransform)),u.sheenRoughnessMap&&(g.sheenRoughnessMap.value=u.sheenRoughnessMap,e(u.sheenRoughnessMap,g.sheenRoughnessMapTransform))),u.clearcoat>0&&(g.clearcoat.value=u.clearcoat,g.clearcoatRoughness.value=u.clearcoatRoughness,u.clearcoatMap&&(g.clearcoatMap.value=u.clearcoatMap,e(u.clearcoatMap,g.clearcoatMapTransform)),u.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=u.clearcoatRoughnessMap,e(u.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),u.clearcoatNormalMap&&(g.clearcoatNormalMap.value=u.clearcoatNormalMap,e(u.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(u.clearcoatNormalScale),u.side===an&&g.clearcoatNormalScale.value.negate())),u.dispersion>0&&(g.dispersion.value=u.dispersion),u.iridescence>0&&(g.iridescence.value=u.iridescence,g.iridescenceIOR.value=u.iridescenceIOR,g.iridescenceThicknessMinimum.value=u.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=u.iridescenceThicknessRange[1],u.iridescenceMap&&(g.iridescenceMap.value=u.iridescenceMap,e(u.iridescenceMap,g.iridescenceMapTransform)),u.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=u.iridescenceThicknessMap,e(u.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),u.transmission>0&&(g.transmission.value=u.transmission,g.transmissionSamplerMap.value=S.texture,g.transmissionSamplerSize.value.set(S.width,S.height),u.transmissionMap&&(g.transmissionMap.value=u.transmissionMap,e(u.transmissionMap,g.transmissionMapTransform)),g.thickness.value=u.thickness,u.thicknessMap&&(g.thicknessMap.value=u.thicknessMap,e(u.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=u.attenuationDistance,g.attenuationColor.value.copy(u.attenuationColor)),u.anisotropy>0&&(g.anisotropyVector.value.set(u.anisotropy*Math.cos(u.anisotropyRotation),u.anisotropy*Math.sin(u.anisotropyRotation)),u.anisotropyMap&&(g.anisotropyMap.value=u.anisotropyMap,e(u.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=u.specularIntensity,g.specularColor.value.copy(u.specularColor),u.specularColorMap&&(g.specularColorMap.value=u.specularColorMap,e(u.specularColorMap,g.specularColorMapTransform)),u.specularIntensityMap&&(g.specularIntensityMap.value=u.specularIntensityMap,e(u.specularIntensityMap,g.specularIntensityMapTransform))}function _(g,u){u.matcap&&(g.matcap.value=u.matcap)}function x(g,u){let S=t.get(u).light;g.referencePosition.value.setFromMatrixPosition(S.matrixWorld),g.nearDistance.value=S.shadow.camera.near,g.farDistance.value=S.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function Q_(i,t,e,n){let s={},r={},a=[],o=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function l(S,v){let m=v.program;n.uniformBlockBinding(S,m)}function c(S,v){let m=s[S.id];m===void 0&&(_(S),m=h(S),s[S.id]=m,S.addEventListener("dispose",g));let A=v.program;n.updateUBOMapping(S,A);let C=t.render.frame;r[S.id]!==C&&(f(S),r[S.id]=C)}function h(S){let v=d();S.__bindingPointIndex=v;let m=i.createBuffer(),A=S.__size,C=S.usage;return i.bindBuffer(i.UNIFORM_BUFFER,m),i.bufferData(i.UNIFORM_BUFFER,A,C),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,v,m),m}function d(){for(let S=0;S<o;S++)if(a.indexOf(S)===-1)return a.push(S),S;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(S){let v=s[S.id],m=S.uniforms,A=S.__cache;i.bindBuffer(i.UNIFORM_BUFFER,v);for(let C=0,R=m.length;C<R;C++){let U=Array.isArray(m[C])?m[C]:[m[C]];for(let b=0,y=U.length;b<y;b++){let L=U[b];if(p(L,C,b,A)===!0){let H=L.__offset,z=Array.isArray(L.value)?L.value:[L.value],E=0;for(let I=0;I<z.length;I++){let w=z[I],N=x(w);typeof w=="number"||typeof w=="boolean"?(L.__data[0]=w,i.bufferSubData(i.UNIFORM_BUFFER,H+E,L.__data)):w.isMatrix3?(L.__data[0]=w.elements[0],L.__data[1]=w.elements[1],L.__data[2]=w.elements[2],L.__data[3]=0,L.__data[4]=w.elements[3],L.__data[5]=w.elements[4],L.__data[6]=w.elements[5],L.__data[7]=0,L.__data[8]=w.elements[6],L.__data[9]=w.elements[7],L.__data[10]=w.elements[8],L.__data[11]=0):(w.toArray(L.__data,E),E+=N.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,H,L.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function p(S,v,m,A){let C=S.value,R=v+"_"+m;if(A[R]===void 0)return typeof C=="number"||typeof C=="boolean"?A[R]=C:A[R]=C.clone(),!0;{let U=A[R];if(typeof C=="number"||typeof C=="boolean"){if(U!==C)return A[R]=C,!0}else if(U.equals(C)===!1)return U.copy(C),!0}return!1}function _(S){let v=S.uniforms,m=0,A=16;for(let R=0,U=v.length;R<U;R++){let b=Array.isArray(v[R])?v[R]:[v[R]];for(let y=0,L=b.length;y<L;y++){let H=b[y],z=Array.isArray(H.value)?H.value:[H.value];for(let E=0,I=z.length;E<I;E++){let w=z[E],N=x(w),D=m%A,X=D%N.boundary,Z=D+X;m+=X,Z!==0&&A-Z<N.storage&&(m+=A-Z),H.__data=new Float32Array(N.storage/Float32Array.BYTES_PER_ELEMENT),H.__offset=m,m+=N.storage}}}let C=m%A;return C>0&&(m+=A-C),S.__size=m,S.__cache={},this}function x(S){let v={boundary:0,storage:0};return typeof S=="number"||typeof S=="boolean"?(v.boundary=4,v.storage=4):S.isVector2?(v.boundary=8,v.storage=8):S.isVector3||S.isColor?(v.boundary=16,v.storage=12):S.isVector4?(v.boundary=16,v.storage=16):S.isMatrix3?(v.boundary=48,v.storage=48):S.isMatrix4?(v.boundary=64,v.storage=64):S.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",S),v}function g(S){let v=S.target;v.removeEventListener("dispose",g);let m=a.indexOf(v.__bindingPointIndex);a.splice(m,1),i.deleteBuffer(s[v.id]),delete s[v.id],delete r[v.id]}function u(){for(let S in s)i.deleteBuffer(s[S]);a=[],s={},r={}}return{bind:l,update:c,dispose:u}}var ro=class{constructor(t={}){let{canvas:e=ip(),context:n=null,depth:s=!0,stencil:r=!1,alpha:a=!1,antialias:o=!1,premultipliedAlpha:l=!0,preserveDrawingBuffer:c=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:d=!1,reverseDepthBuffer:f=!1}=t;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext!="undefined"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;let _=new Uint32Array(4),x=new Int32Array(4),g=null,u=null,S=[],v=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=En,this.toneMapping=Bi,this.toneMappingExposure=1;let m=this,A=!1,C=0,R=0,U=null,b=-1,y=null,L=new be,H=new be,z=null,E=new Tt(0),I=0,w=e.width,N=e.height,D=1,X=null,Z=null,nt=new be(0,0,w,N),_t=new be(0,0,w,N),Gt=!1,$=new Vr,it=!1,gt=!1,ot=new xe,Rt=new xe,Dt=new G,kt=new be,_e={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},Zt=!1;function Te(){return U===null?D:1}let k=n;function bn(T,O){return e.getContext(T,O)}try{let T={alpha:!0,depth:s,stencil:r,antialias:o,premultipliedAlpha:l,preserveDrawingBuffer:c,powerPreference:h,failIfMajorPerformanceCaveat:d};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${Vc}`),e.addEventListener("webglcontextlost",tt,!1),e.addEventListener("webglcontextrestored",ft,!1),e.addEventListener("webglcontextcreationerror",ht,!1),k===null){let O="webgl2";if(k=bn(O,T),k===null)throw bn(O)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(T){throw console.error("THREE.WebGLRenderer: "+T.message),T}let Xt,qt,Et,ue,wt,P,M,W,Q,et,j,Mt,ct,dt,Jt,st,pt,At,Pt,mt,Yt,Ot,ce,F;function lt(){Xt=new m0(k),Xt.init(),Ot=new Y_(k,Xt),qt=new c0(k,Xt,t,Ot),Et=new W_(k,Xt),qt.reverseDepthBuffer&&f&&Et.buffers.depth.setReversed(!0),ue=new x0(k),wt=new P_,P=new q_(k,Xt,Et,wt,qt,Ot,ue),M=new u0(m),W=new p0(m),Q=new Tp(k),ce=new o0(k,Q),et=new g0(k,Q,ue,ce),j=new y0(k,et,Q,ue),Pt=new v0(k,qt,P),st=new h0(wt),Mt=new I_(m,M,W,Xt,qt,ce,st),ct=new j_(m,wt),dt=new D_,Jt=new z_(Xt),At=new a0(m,M,W,Et,j,p,l),pt=new H_(m,j,qt),F=new Q_(k,ue,qt,Et),mt=new l0(k,Xt,ue),Yt=new _0(k,Xt,ue),ue.programs=Mt.programs,m.capabilities=qt,m.extensions=Xt,m.properties=wt,m.renderLists=dt,m.shadowMap=pt,m.state=Et,m.info=ue}lt();let J=new Ec(m,k);this.xr=J,this.getContext=function(){return k},this.getContextAttributes=function(){return k.getContextAttributes()},this.forceContextLoss=function(){let T=Xt.get("WEBGL_lose_context");T&&T.loseContext()},this.forceContextRestore=function(){let T=Xt.get("WEBGL_lose_context");T&&T.restoreContext()},this.getPixelRatio=function(){return D},this.setPixelRatio=function(T){T!==void 0&&(D=T,this.setSize(w,N,!1))},this.getSize=function(T){return T.set(w,N)},this.setSize=function(T,O,q=!0){if(J.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}w=T,N=O,e.width=Math.floor(T*D),e.height=Math.floor(O*D),q===!0&&(e.style.width=T+"px",e.style.height=O+"px"),this.setViewport(0,0,T,O)},this.getDrawingBufferSize=function(T){return T.set(w*D,N*D).floor()},this.setDrawingBufferSize=function(T,O,q){w=T,N=O,D=q,e.width=Math.floor(T*q),e.height=Math.floor(O*q),this.setViewport(0,0,T,O)},this.getCurrentViewport=function(T){return T.copy(L)},this.getViewport=function(T){return T.copy(nt)},this.setViewport=function(T,O,q,Y){T.isVector4?nt.set(T.x,T.y,T.z,T.w):nt.set(T,O,q,Y),Et.viewport(L.copy(nt).multiplyScalar(D).round())},this.getScissor=function(T){return T.copy(_t)},this.setScissor=function(T,O,q,Y){T.isVector4?_t.set(T.x,T.y,T.z,T.w):_t.set(T,O,q,Y),Et.scissor(H.copy(_t).multiplyScalar(D).round())},this.getScissorTest=function(){return Gt},this.setScissorTest=function(T){Et.setScissorTest(Gt=T)},this.setOpaqueSort=function(T){X=T},this.setTransparentSort=function(T){Z=T},this.getClearColor=function(T){return T.copy(At.getClearColor())},this.setClearColor=function(){At.setClearColor.apply(At,arguments)},this.getClearAlpha=function(){return At.getClearAlpha()},this.setClearAlpha=function(){At.setClearAlpha.apply(At,arguments)},this.clear=function(T=!0,O=!0,q=!0){let Y=0;if(T){let B=!1;if(U!==null){let rt=U.texture.format;B=rt===Yc||rt===qc||rt===Xc}if(B){let rt=U.texture.type,ut=rt===_i||rt===hs||rt===Br||rt===tr||rt===Gc||rt===Wc,xt=At.getClearColor(),vt=At.getClearAlpha(),Lt=xt.r,Nt=xt.g,yt=xt.b;ut?(_[0]=Lt,_[1]=Nt,_[2]=yt,_[3]=vt,k.clearBufferuiv(k.COLOR,0,_)):(x[0]=Lt,x[1]=Nt,x[2]=yt,x[3]=vt,k.clearBufferiv(k.COLOR,0,x))}else Y|=k.COLOR_BUFFER_BIT}O&&(Y|=k.DEPTH_BUFFER_BIT),q&&(Y|=k.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),k.clear(Y)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",tt,!1),e.removeEventListener("webglcontextrestored",ft,!1),e.removeEventListener("webglcontextcreationerror",ht,!1),dt.dispose(),Jt.dispose(),wt.dispose(),M.dispose(),W.dispose(),j.dispose(),ce.dispose(),F.dispose(),Mt.dispose(),J.dispose(),J.removeEventListener("sessionstart",Uh),J.removeEventListener("sessionend",Nh),Ki.stop()};function tt(T){T.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),A=!0}function ft(){console.log("THREE.WebGLRenderer: Context Restored."),A=!1;let T=ue.autoReset,O=pt.enabled,q=pt.autoUpdate,Y=pt.needsUpdate,B=pt.type;lt(),ue.autoReset=T,pt.enabled=O,pt.autoUpdate=q,pt.needsUpdate=Y,pt.type=B}function ht(T){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",T.statusMessage)}function Ut(T){let O=T.target;O.removeEventListener("dispose",Ut),Me(O)}function Me(T){He(T),wt.remove(T)}function He(T){let O=wt.get(T).programs;O!==void 0&&(O.forEach(function(q){Mt.releaseProgram(q)}),T.isShaderMaterial&&Mt.releaseShaderCache(T))}this.renderBufferDirect=function(T,O,q,Y,B,rt){O===null&&(O=_e);let ut=B.isMesh&&B.matrixWorld.determinant()<0,xt=hd(T,O,q,Y,B);Et.setMaterial(Y,ut);let vt=q.index,Lt=1;if(Y.wireframe===!0){if(vt=et.getWireframeAttribute(q),vt===void 0)return;Lt=2}let Nt=q.drawRange,yt=q.attributes.position,Kt=Nt.start*Lt,he=(Nt.start+Nt.count)*Lt;rt!==null&&(Kt=Math.max(Kt,rt.start*Lt),he=Math.min(he,(rt.start+rt.count)*Lt)),vt!==null?(Kt=Math.max(Kt,0),he=Math.min(he,vt.count)):yt!=null&&(Kt=Math.max(Kt,0),he=Math.min(he,yt.count));let fe=he-Kt;if(fe<0||fe===1/0)return;ce.setup(B,Y,xt,q,vt);let en,te=mt;if(vt!==null&&(en=Q.get(vt),te=Yt,te.setIndex(en)),B.isMesh)Y.wireframe===!0?(Et.setLineWidth(Y.wireframeLinewidth*Te()),te.setMode(k.LINES)):te.setMode(k.TRIANGLES);else if(B.isLine){let bt=Y.linewidth;bt===void 0&&(bt=1),Et.setLineWidth(bt*Te()),B.isLineSegments?te.setMode(k.LINES):B.isLineLoop?te.setMode(k.LINE_LOOP):te.setMode(k.LINE_STRIP)}else B.isPoints?te.setMode(k.POINTS):B.isSprite&&te.setMode(k.TRIANGLES);if(B.isBatchedMesh)if(B._multiDrawInstances!==null)te.renderMultiDrawInstances(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount,B._multiDrawInstances);else if(Xt.get("WEBGL_multi_draw"))te.renderMultiDraw(B._multiDrawStarts,B._multiDrawCounts,B._multiDrawCount);else{let bt=B._multiDrawStarts,ri=B._multiDrawCounts,ee=B._multiDrawCount,Dn=vt?Q.get(vt).bytesPerElement:1,Rs=wt.get(Y).currentProgram.getUniforms();for(let mn=0;mn<ee;mn++)Rs.setValue(k,"_gl_DrawID",mn),te.render(bt[mn]/Dn,ri[mn])}else if(B.isInstancedMesh)te.renderInstances(Kt,fe,B.count);else if(q.isInstancedBufferGeometry){let bt=q._maxInstanceCount!==void 0?q._maxInstanceCount:1/0,ri=Math.min(q.instanceCount,bt);te.renderInstances(Kt,fe,ri)}else te.render(Kt,fe)};function ne(T,O,q){T.transparent===!0&&T.side===rn&&T.forceSinglePass===!1?(T.side=an,T.needsUpdate=!0,fa(T,O,q),T.side=zi,T.needsUpdate=!0,fa(T,O,q),T.side=rn):fa(T,O,q)}this.compile=function(T,O,q=null){q===null&&(q=T),u=Jt.get(q),u.init(O),v.push(u),q.traverseVisible(function(B){B.isLight&&B.layers.test(O.layers)&&(u.pushLight(B),B.castShadow&&u.pushShadow(B))}),T!==q&&T.traverseVisible(function(B){B.isLight&&B.layers.test(O.layers)&&(u.pushLight(B),B.castShadow&&u.pushShadow(B))}),u.setupLights();let Y=new Set;return T.traverse(function(B){if(!(B.isMesh||B.isPoints||B.isLine||B.isSprite))return;let rt=B.material;if(rt)if(Array.isArray(rt))for(let ut=0;ut<rt.length;ut++){let xt=rt[ut];ne(xt,q,B),Y.add(xt)}else ne(rt,q,B),Y.add(rt)}),v.pop(),u=null,Y},this.compileAsync=function(T,O,q=null){let Y=this.compile(T,O,q);return new Promise(B=>{function rt(){if(Y.forEach(function(ut){wt.get(ut).currentProgram.isReady()&&Y.delete(ut)}),Y.size===0){B(T);return}setTimeout(rt,10)}Xt.get("KHR_parallel_shader_compile")!==null?rt():setTimeout(rt,10)})};let Ln=null;function si(T){Ln&&Ln(T)}function Uh(){Ki.stop()}function Nh(){Ki.start()}let Ki=new gf;Ki.setAnimationLoop(si),typeof self!="undefined"&&Ki.setContext(self),this.setAnimationLoop=function(T){Ln=T,J.setAnimationLoop(T),T===null?Ki.stop():Ki.start()},J.addEventListener("sessionstart",Uh),J.addEventListener("sessionend",Nh),this.render=function(T,O){if(O!==void 0&&O.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(A===!0)return;if(T.matrixWorldAutoUpdate===!0&&T.updateMatrixWorld(),O.parent===null&&O.matrixWorldAutoUpdate===!0&&O.updateMatrixWorld(),J.enabled===!0&&J.isPresenting===!0&&(J.cameraAutoUpdate===!0&&J.updateCamera(O),O=J.getCamera()),T.isScene===!0&&T.onBeforeRender(m,T,O,U),u=Jt.get(T,v.length),u.init(O),v.push(u),Rt.multiplyMatrices(O.projectionMatrix,O.matrixWorldInverse),$.setFromProjectionMatrix(Rt),gt=this.localClippingEnabled,it=st.init(this.clippingPlanes,gt),g=dt.get(T,S.length),g.init(),S.push(g),J.enabled===!0&&J.isPresenting===!0){let rt=m.xr.getDepthSensingMesh();rt!==null&&Wo(rt,O,-1/0,m.sortObjects)}Wo(T,O,0,m.sortObjects),g.finish(),m.sortObjects===!0&&g.sort(X,Z),Zt=J.enabled===!1||J.isPresenting===!1||J.hasDepthSensing()===!1,Zt&&At.addToRenderList(g,T),this.info.render.frame++,it===!0&&st.beginShadows();let q=u.state.shadowsArray;pt.render(q,T,O),it===!0&&st.endShadows(),this.info.autoReset===!0&&this.info.reset();let Y=g.opaque,B=g.transmissive;if(u.setupLights(),O.isArrayCamera){let rt=O.cameras;if(B.length>0)for(let ut=0,xt=rt.length;ut<xt;ut++){let vt=rt[ut];Oh(Y,B,T,vt)}Zt&&At.render(T);for(let ut=0,xt=rt.length;ut<xt;ut++){let vt=rt[ut];Fh(g,T,vt,vt.viewport)}}else B.length>0&&Oh(Y,B,T,O),Zt&&At.render(T),Fh(g,T,O);U!==null&&(P.updateMultisampleRenderTarget(U),P.updateRenderTargetMipmap(U)),T.isScene===!0&&T.onAfterRender(m,T,O),ce.resetDefaultState(),b=-1,y=null,v.pop(),v.length>0?(u=v[v.length-1],it===!0&&st.setGlobalState(m.clippingPlanes,u.state.camera)):u=null,S.pop(),S.length>0?g=S[S.length-1]:g=null};function Wo(T,O,q,Y){if(T.visible===!1)return;if(T.layers.test(O.layers)){if(T.isGroup)q=T.renderOrder;else if(T.isLOD)T.autoUpdate===!0&&T.update(O);else if(T.isLight)u.pushLight(T),T.castShadow&&u.pushShadow(T);else if(T.isSprite){if(!T.frustumCulled||$.intersectsSprite(T)){Y&&kt.setFromMatrixPosition(T.matrixWorld).applyMatrix4(Rt);let ut=j.update(T),xt=T.material;xt.visible&&g.push(T,ut,xt,q,kt.z,null)}}else if((T.isMesh||T.isLine||T.isPoints)&&(!T.frustumCulled||$.intersectsObject(T))){let ut=j.update(T),xt=T.material;if(Y&&(T.boundingSphere!==void 0?(T.boundingSphere===null&&T.computeBoundingSphere(),kt.copy(T.boundingSphere.center)):(ut.boundingSphere===null&&ut.computeBoundingSphere(),kt.copy(ut.boundingSphere.center)),kt.applyMatrix4(T.matrixWorld).applyMatrix4(Rt)),Array.isArray(xt)){let vt=ut.groups;for(let Lt=0,Nt=vt.length;Lt<Nt;Lt++){let yt=vt[Lt],Kt=xt[yt.materialIndex];Kt&&Kt.visible&&g.push(T,ut,Kt,q,kt.z,yt)}}else xt.visible&&g.push(T,ut,xt,q,kt.z,null)}}let rt=T.children;for(let ut=0,xt=rt.length;ut<xt;ut++)Wo(rt[ut],O,q,Y)}function Fh(T,O,q,Y){let B=T.opaque,rt=T.transmissive,ut=T.transparent;u.setupLightsView(q),it===!0&&st.setGlobalState(m.clippingPlanes,q),Y&&Et.viewport(L.copy(Y)),B.length>0&&ua(B,O,q),rt.length>0&&ua(rt,O,q),ut.length>0&&ua(ut,O,q),Et.buffers.depth.setTest(!0),Et.buffers.depth.setMask(!0),Et.buffers.color.setMask(!0),Et.setPolygonOffset(!1)}function Oh(T,O,q,Y){if((q.isScene===!0?q.overrideMaterial:null)!==null)return;u.state.transmissionRenderTarget[Y.id]===void 0&&(u.state.transmissionRenderTarget[Y.id]=new xi(1,1,{generateMipmaps:!0,type:Xt.has("EXT_color_buffer_half_float")||Xt.has("EXT_color_buffer_float")?Xr:_i,minFilter:cs,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:$t.workingColorSpace}));let rt=u.state.transmissionRenderTarget[Y.id],ut=Y.viewport||L;rt.setSize(ut.z,ut.w);let xt=m.getRenderTarget();m.setRenderTarget(rt),m.getClearColor(E),I=m.getClearAlpha(),I<1&&m.setClearColor(16777215,.5),m.clear(),Zt&&At.render(q);let vt=m.toneMapping;m.toneMapping=Bi;let Lt=Y.viewport;if(Y.viewport!==void 0&&(Y.viewport=void 0),u.setupLightsView(Y),it===!0&&st.setGlobalState(m.clippingPlanes,Y),ua(T,q,Y),P.updateMultisampleRenderTarget(rt),P.updateRenderTargetMipmap(rt),Xt.has("WEBGL_multisampled_render_to_texture")===!1){let Nt=!1;for(let yt=0,Kt=O.length;yt<Kt;yt++){let he=O[yt],fe=he.object,en=he.geometry,te=he.material,bt=he.group;if(te.side===rn&&fe.layers.test(Y.layers)){let ri=te.side;te.side=an,te.needsUpdate=!0,Bh(fe,q,Y,en,te,bt),te.side=ri,te.needsUpdate=!0,Nt=!0}}Nt===!0&&(P.updateMultisampleRenderTarget(rt),P.updateRenderTargetMipmap(rt))}m.setRenderTarget(xt),m.setClearColor(E,I),Lt!==void 0&&(Y.viewport=Lt),m.toneMapping=vt}function ua(T,O,q){let Y=O.isScene===!0?O.overrideMaterial:null;for(let B=0,rt=T.length;B<rt;B++){let ut=T[B],xt=ut.object,vt=ut.geometry,Lt=Y===null?ut.material:Y,Nt=ut.group;xt.layers.test(q.layers)&&Bh(xt,O,q,vt,Lt,Nt)}}function Bh(T,O,q,Y,B,rt){T.onBeforeRender(m,O,q,Y,B,rt),T.modelViewMatrix.multiplyMatrices(q.matrixWorldInverse,T.matrixWorld),T.normalMatrix.getNormalMatrix(T.modelViewMatrix),B.onBeforeRender(m,O,q,Y,T,rt),B.transparent===!0&&B.side===rn&&B.forceSinglePass===!1?(B.side=an,B.needsUpdate=!0,m.renderBufferDirect(q,O,Y,B,T,rt),B.side=zi,B.needsUpdate=!0,m.renderBufferDirect(q,O,Y,B,T,rt),B.side=rn):m.renderBufferDirect(q,O,Y,B,T,rt),T.onAfterRender(m,O,q,Y,B,rt)}function fa(T,O,q){O.isScene!==!0&&(O=_e);let Y=wt.get(T),B=u.state.lights,rt=u.state.shadowsArray,ut=B.state.version,xt=Mt.getParameters(T,B.state,rt,O,q),vt=Mt.getProgramCacheKey(xt),Lt=Y.programs;Y.environment=T.isMeshStandardMaterial?O.environment:null,Y.fog=O.fog,Y.envMap=(T.isMeshStandardMaterial?W:M).get(T.envMap||Y.environment),Y.envMapRotation=Y.environment!==null&&T.envMap===null?O.environmentRotation:T.envMapRotation,Lt===void 0&&(T.addEventListener("dispose",Ut),Lt=new Map,Y.programs=Lt);let Nt=Lt.get(vt);if(Nt!==void 0){if(Y.currentProgram===Nt&&Y.lightsStateVersion===ut)return kh(T,xt),Nt}else xt.uniforms=Mt.getUniforms(T),T.onBeforeCompile(xt,m),Nt=Mt.acquireProgram(xt,vt),Lt.set(vt,Nt),Y.uniforms=xt.uniforms;let yt=Y.uniforms;return(!T.isShaderMaterial&&!T.isRawShaderMaterial||T.clipping===!0)&&(yt.clippingPlanes=st.uniform),kh(T,xt),Y.needsLights=fd(T),Y.lightsStateVersion=ut,Y.needsLights&&(yt.ambientLightColor.value=B.state.ambient,yt.lightProbe.value=B.state.probe,yt.directionalLights.value=B.state.directional,yt.directionalLightShadows.value=B.state.directionalShadow,yt.spotLights.value=B.state.spot,yt.spotLightShadows.value=B.state.spotShadow,yt.rectAreaLights.value=B.state.rectArea,yt.ltc_1.value=B.state.rectAreaLTC1,yt.ltc_2.value=B.state.rectAreaLTC2,yt.pointLights.value=B.state.point,yt.pointLightShadows.value=B.state.pointShadow,yt.hemisphereLights.value=B.state.hemi,yt.directionalShadowMap.value=B.state.directionalShadowMap,yt.directionalShadowMatrix.value=B.state.directionalShadowMatrix,yt.spotShadowMap.value=B.state.spotShadowMap,yt.spotLightMatrix.value=B.state.spotLightMatrix,yt.spotLightMap.value=B.state.spotLightMap,yt.pointShadowMap.value=B.state.pointShadowMap,yt.pointShadowMatrix.value=B.state.pointShadowMatrix),Y.currentProgram=Nt,Y.uniformsList=null,Nt}function zh(T){if(T.uniformsList===null){let O=T.currentProgram.getUniforms();T.uniformsList=$s.seqWithValue(O.seq,T.uniforms)}return T.uniformsList}function kh(T,O){let q=wt.get(T);q.outputColorSpace=O.outputColorSpace,q.batching=O.batching,q.batchingColor=O.batchingColor,q.instancing=O.instancing,q.instancingColor=O.instancingColor,q.instancingMorph=O.instancingMorph,q.skinning=O.skinning,q.morphTargets=O.morphTargets,q.morphNormals=O.morphNormals,q.morphColors=O.morphColors,q.morphTargetsCount=O.morphTargetsCount,q.numClippingPlanes=O.numClippingPlanes,q.numIntersection=O.numClipIntersection,q.vertexAlphas=O.vertexAlphas,q.vertexTangents=O.vertexTangents,q.toneMapping=O.toneMapping}function hd(T,O,q,Y,B){O.isScene!==!0&&(O=_e),P.resetTextureUnits();let rt=O.fog,ut=Y.isMeshStandardMaterial?O.environment:null,xt=U===null?m.outputColorSpace:U.isXRRenderTarget===!0?U.texture.colorSpace:lr,vt=(Y.isMeshStandardMaterial?W:M).get(Y.envMap||ut),Lt=Y.vertexColors===!0&&!!q.attributes.color&&q.attributes.color.itemSize===4,Nt=!!q.attributes.tangent&&(!!Y.normalMap||Y.anisotropy>0),yt=!!q.morphAttributes.position,Kt=!!q.morphAttributes.normal,he=!!q.morphAttributes.color,fe=Bi;Y.toneMapped&&(U===null||U.isXRRenderTarget===!0)&&(fe=m.toneMapping);let en=q.morphAttributes.position||q.morphAttributes.normal||q.morphAttributes.color,te=en!==void 0?en.length:0,bt=wt.get(Y),ri=u.state.lights;if(it===!0&&(gt===!0||T!==y)){let Sn=T===y&&Y.id===b;st.setState(Y,T,Sn)}let ee=!1;Y.version===bt.__version?(bt.needsLights&&bt.lightsStateVersion!==ri.state.version||bt.outputColorSpace!==xt||B.isBatchedMesh&&bt.batching===!1||!B.isBatchedMesh&&bt.batching===!0||B.isBatchedMesh&&bt.batchingColor===!0&&B.colorTexture===null||B.isBatchedMesh&&bt.batchingColor===!1&&B.colorTexture!==null||B.isInstancedMesh&&bt.instancing===!1||!B.isInstancedMesh&&bt.instancing===!0||B.isSkinnedMesh&&bt.skinning===!1||!B.isSkinnedMesh&&bt.skinning===!0||B.isInstancedMesh&&bt.instancingColor===!0&&B.instanceColor===null||B.isInstancedMesh&&bt.instancingColor===!1&&B.instanceColor!==null||B.isInstancedMesh&&bt.instancingMorph===!0&&B.morphTexture===null||B.isInstancedMesh&&bt.instancingMorph===!1&&B.morphTexture!==null||bt.envMap!==vt||Y.fog===!0&&bt.fog!==rt||bt.numClippingPlanes!==void 0&&(bt.numClippingPlanes!==st.numPlanes||bt.numIntersection!==st.numIntersection)||bt.vertexAlphas!==Lt||bt.vertexTangents!==Nt||bt.morphTargets!==yt||bt.morphNormals!==Kt||bt.morphColors!==he||bt.toneMapping!==fe||bt.morphTargetsCount!==te)&&(ee=!0):(ee=!0,bt.__version=Y.version);let Dn=bt.currentProgram;ee===!0&&(Dn=fa(Y,O,B));let Rs=!1,mn=!1,Tr=!1,de=Dn.getUniforms(),Xn=bt.uniforms;if(Et.useProgram(Dn.program)&&(Rs=!0,mn=!0,Tr=!0),Y.id!==b&&(b=Y.id,mn=!0),Rs||y!==T){Et.buffers.depth.getReversed()?(ot.copy(T.projectionMatrix),rp(ot),ap(ot),de.setValue(k,"projectionMatrix",ot)):de.setValue(k,"projectionMatrix",T.projectionMatrix),de.setValue(k,"viewMatrix",T.matrixWorldInverse);let Ci=de.map.cameraPosition;Ci!==void 0&&Ci.setValue(k,Dt.setFromMatrixPosition(T.matrixWorld)),qt.logarithmicDepthBuffer&&de.setValue(k,"logDepthBufFC",2/(Math.log(T.far+1)/Math.LN2)),(Y.isMeshPhongMaterial||Y.isMeshToonMaterial||Y.isMeshLambertMaterial||Y.isMeshBasicMaterial||Y.isMeshStandardMaterial||Y.isShaderMaterial)&&de.setValue(k,"isOrthographic",T.isOrthographicCamera===!0),y!==T&&(y=T,mn=!0,Tr=!0)}if(B.isSkinnedMesh){de.setOptional(k,B,"bindMatrix"),de.setOptional(k,B,"bindMatrixInverse");let Sn=B.skeleton;Sn&&(Sn.boneTexture===null&&Sn.computeBoneTexture(),de.setValue(k,"boneTexture",Sn.boneTexture,P))}B.isBatchedMesh&&(de.setOptional(k,B,"batchingTexture"),de.setValue(k,"batchingTexture",B._matricesTexture,P),de.setOptional(k,B,"batchingIdTexture"),de.setValue(k,"batchingIdTexture",B._indirectTexture,P),de.setOptional(k,B,"batchingColorTexture"),B._colorsTexture!==null&&de.setValue(k,"batchingColorTexture",B._colorsTexture,P));let Er=q.morphAttributes;if((Er.position!==void 0||Er.normal!==void 0||Er.color!==void 0)&&Pt.update(B,q,Dn),(mn||bt.receiveShadow!==B.receiveShadow)&&(bt.receiveShadow=B.receiveShadow,de.setValue(k,"receiveShadow",B.receiveShadow)),Y.isMeshGouraudMaterial&&Y.envMap!==null&&(Xn.envMap.value=vt,Xn.flipEnvMap.value=vt.isCubeTexture&&vt.isRenderTargetTexture===!1?-1:1),Y.isMeshStandardMaterial&&Y.envMap===null&&O.environment!==null&&(Xn.envMapIntensity.value=O.environmentIntensity),mn&&(de.setValue(k,"toneMappingExposure",m.toneMappingExposure),bt.needsLights&&ud(Xn,Tr),rt&&Y.fog===!0&&ct.refreshFogUniforms(Xn,rt),ct.refreshMaterialUniforms(Xn,Y,D,N,u.state.transmissionRenderTarget[T.id]),$s.upload(k,zh(bt),Xn,P)),Y.isShaderMaterial&&Y.uniformsNeedUpdate===!0&&($s.upload(k,zh(bt),Xn,P),Y.uniformsNeedUpdate=!1),Y.isSpriteMaterial&&de.setValue(k,"center",B.center),de.setValue(k,"modelViewMatrix",B.modelViewMatrix),de.setValue(k,"normalMatrix",B.normalMatrix),de.setValue(k,"modelMatrix",B.matrixWorld),Y.isShaderMaterial||Y.isRawShaderMaterial){let Sn=Y.uniformsGroups;for(let Ci=0,Ri=Sn.length;Ci<Ri;Ci++){let Vh=Sn[Ci];F.update(Vh,Dn),F.bind(Vh,Dn)}}return Dn}function ud(T,O){T.ambientLightColor.needsUpdate=O,T.lightProbe.needsUpdate=O,T.directionalLights.needsUpdate=O,T.directionalLightShadows.needsUpdate=O,T.pointLights.needsUpdate=O,T.pointLightShadows.needsUpdate=O,T.spotLights.needsUpdate=O,T.spotLightShadows.needsUpdate=O,T.rectAreaLights.needsUpdate=O,T.hemisphereLights.needsUpdate=O}function fd(T){return T.isMeshLambertMaterial||T.isMeshToonMaterial||T.isMeshPhongMaterial||T.isMeshStandardMaterial||T.isShadowMaterial||T.isShaderMaterial&&T.lights===!0}this.getActiveCubeFace=function(){return C},this.getActiveMipmapLevel=function(){return R},this.getRenderTarget=function(){return U},this.setRenderTargetTextures=function(T,O,q){wt.get(T.texture).__webglTexture=O,wt.get(T.depthTexture).__webglTexture=q;let Y=wt.get(T);Y.__hasExternalTextures=!0,Y.__autoAllocateDepthBuffer=q===void 0,Y.__autoAllocateDepthBuffer||Xt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),Y.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(T,O){let q=wt.get(T);q.__webglFramebuffer=O,q.__useDefaultFramebuffer=O===void 0},this.setRenderTarget=function(T,O=0,q=0){U=T,C=O,R=q;let Y=!0,B=null,rt=!1,ut=!1;if(T){let vt=wt.get(T);if(vt.__useDefaultFramebuffer!==void 0)Et.bindFramebuffer(k.FRAMEBUFFER,null),Y=!1;else if(vt.__webglFramebuffer===void 0)P.setupRenderTarget(T);else if(vt.__hasExternalTextures)P.rebindTextures(T,wt.get(T.texture).__webglTexture,wt.get(T.depthTexture).__webglTexture);else if(T.depthBuffer){let yt=T.depthTexture;if(vt.__boundDepthTexture!==yt){if(yt!==null&&wt.has(yt)&&(T.width!==yt.image.width||T.height!==yt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");P.setupDepthRenderbuffer(T)}}let Lt=T.texture;(Lt.isData3DTexture||Lt.isDataArrayTexture||Lt.isCompressedArrayTexture)&&(ut=!0);let Nt=wt.get(T).__webglFramebuffer;T.isWebGLCubeRenderTarget?(Array.isArray(Nt[O])?B=Nt[O][q]:B=Nt[O],rt=!0):T.samples>0&&P.useMultisampledRTT(T)===!1?B=wt.get(T).__webglMultisampledFramebuffer:Array.isArray(Nt)?B=Nt[q]:B=Nt,L.copy(T.viewport),H.copy(T.scissor),z=T.scissorTest}else L.copy(nt).multiplyScalar(D).floor(),H.copy(_t).multiplyScalar(D).floor(),z=Gt;if(Et.bindFramebuffer(k.FRAMEBUFFER,B)&&Y&&Et.drawBuffers(T,B),Et.viewport(L),Et.scissor(H),Et.setScissorTest(z),rt){let vt=wt.get(T.texture);k.framebufferTexture2D(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,k.TEXTURE_CUBE_MAP_POSITIVE_X+O,vt.__webglTexture,q)}else if(ut){let vt=wt.get(T.texture),Lt=O||0;k.framebufferTextureLayer(k.FRAMEBUFFER,k.COLOR_ATTACHMENT0,vt.__webglTexture,q||0,Lt)}b=-1},this.readRenderTargetPixels=function(T,O,q,Y,B,rt,ut){if(!(T&&T.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let xt=wt.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ut!==void 0&&(xt=xt[ut]),xt){Et.bindFramebuffer(k.FRAMEBUFFER,xt);try{let vt=T.texture,Lt=vt.format,Nt=vt.type;if(!qt.textureFormatReadable(Lt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!qt.textureTypeReadable(Nt)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}O>=0&&O<=T.width-Y&&q>=0&&q<=T.height-B&&k.readPixels(O,q,Y,B,Ot.convert(Lt),Ot.convert(Nt),rt)}finally{let vt=U!==null?wt.get(U).__webglFramebuffer:null;Et.bindFramebuffer(k.FRAMEBUFFER,vt)}}},this.readRenderTargetPixelsAsync=async function(T,O,q,Y,B,rt,ut){if(!(T&&T.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let xt=wt.get(T).__webglFramebuffer;if(T.isWebGLCubeRenderTarget&&ut!==void 0&&(xt=xt[ut]),xt){let vt=T.texture,Lt=vt.format,Nt=vt.type;if(!qt.textureFormatReadable(Lt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!qt.textureTypeReadable(Nt))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(O>=0&&O<=T.width-Y&&q>=0&&q<=T.height-B){Et.bindFramebuffer(k.FRAMEBUFFER,xt);let yt=k.createBuffer();k.bindBuffer(k.PIXEL_PACK_BUFFER,yt),k.bufferData(k.PIXEL_PACK_BUFFER,rt.byteLength,k.STREAM_READ),k.readPixels(O,q,Y,B,Ot.convert(Lt),Ot.convert(Nt),0);let Kt=U!==null?wt.get(U).__webglFramebuffer:null;Et.bindFramebuffer(k.FRAMEBUFFER,Kt);let he=k.fenceSync(k.SYNC_GPU_COMMANDS_COMPLETE,0);return k.flush(),await sp(k,he,4),k.bindBuffer(k.PIXEL_PACK_BUFFER,yt),k.getBufferSubData(k.PIXEL_PACK_BUFFER,0,rt),k.deleteBuffer(yt),k.deleteSync(he),rt}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(T,O=null,q=0){T.isTexture!==!0&&(Ur("WebGLRenderer: copyFramebufferToTexture function signature has changed."),O=arguments[0]||null,T=arguments[1]);let Y=Math.pow(2,-q),B=Math.floor(T.image.width*Y),rt=Math.floor(T.image.height*Y),ut=O!==null?O.x:0,xt=O!==null?O.y:0;P.setTexture2D(T,0),k.copyTexSubImage2D(k.TEXTURE_2D,q,0,0,ut,xt,B,rt),Et.unbindTexture()},this.copyTextureToTexture=function(T,O,q=null,Y=null,B=0){T.isTexture!==!0&&(Ur("WebGLRenderer: copyTextureToTexture function signature has changed."),Y=arguments[0]||null,T=arguments[1],O=arguments[2],B=arguments[3]||0,q=null);let rt,ut,xt,vt,Lt,Nt,yt,Kt,he,fe=T.isCompressedTexture?T.mipmaps[B]:T.image;q!==null?(rt=q.max.x-q.min.x,ut=q.max.y-q.min.y,xt=q.isBox3?q.max.z-q.min.z:1,vt=q.min.x,Lt=q.min.y,Nt=q.isBox3?q.min.z:0):(rt=fe.width,ut=fe.height,xt=fe.depth||1,vt=0,Lt=0,Nt=0),Y!==null?(yt=Y.x,Kt=Y.y,he=Y.z):(yt=0,Kt=0,he=0);let en=Ot.convert(O.format),te=Ot.convert(O.type),bt;O.isData3DTexture?(P.setTexture3D(O,0),bt=k.TEXTURE_3D):O.isDataArrayTexture||O.isCompressedArrayTexture?(P.setTexture2DArray(O,0),bt=k.TEXTURE_2D_ARRAY):(P.setTexture2D(O,0),bt=k.TEXTURE_2D),k.pixelStorei(k.UNPACK_FLIP_Y_WEBGL,O.flipY),k.pixelStorei(k.UNPACK_PREMULTIPLY_ALPHA_WEBGL,O.premultiplyAlpha),k.pixelStorei(k.UNPACK_ALIGNMENT,O.unpackAlignment);let ri=k.getParameter(k.UNPACK_ROW_LENGTH),ee=k.getParameter(k.UNPACK_IMAGE_HEIGHT),Dn=k.getParameter(k.UNPACK_SKIP_PIXELS),Rs=k.getParameter(k.UNPACK_SKIP_ROWS),mn=k.getParameter(k.UNPACK_SKIP_IMAGES);k.pixelStorei(k.UNPACK_ROW_LENGTH,fe.width),k.pixelStorei(k.UNPACK_IMAGE_HEIGHT,fe.height),k.pixelStorei(k.UNPACK_SKIP_PIXELS,vt),k.pixelStorei(k.UNPACK_SKIP_ROWS,Lt),k.pixelStorei(k.UNPACK_SKIP_IMAGES,Nt);let Tr=T.isDataArrayTexture||T.isData3DTexture,de=O.isDataArrayTexture||O.isData3DTexture;if(T.isRenderTargetTexture||T.isDepthTexture){let Xn=wt.get(T),Er=wt.get(O),Sn=wt.get(Xn.__renderTarget),Ci=wt.get(Er.__renderTarget);Et.bindFramebuffer(k.READ_FRAMEBUFFER,Sn.__webglFramebuffer),Et.bindFramebuffer(k.DRAW_FRAMEBUFFER,Ci.__webglFramebuffer);for(let Ri=0;Ri<xt;Ri++)Tr&&k.framebufferTextureLayer(k.READ_FRAMEBUFFER,k.COLOR_ATTACHMENT0,wt.get(T).__webglTexture,B,Nt+Ri),T.isDepthTexture?(de&&k.framebufferTextureLayer(k.DRAW_FRAMEBUFFER,k.COLOR_ATTACHMENT0,wt.get(O).__webglTexture,B,he+Ri),k.blitFramebuffer(vt,Lt,rt,ut,yt,Kt,rt,ut,k.DEPTH_BUFFER_BIT,k.NEAREST)):de?k.copyTexSubImage3D(bt,B,yt,Kt,he+Ri,vt,Lt,rt,ut):k.copyTexSubImage2D(bt,B,yt,Kt,he+Ri,vt,Lt,rt,ut);Et.bindFramebuffer(k.READ_FRAMEBUFFER,null),Et.bindFramebuffer(k.DRAW_FRAMEBUFFER,null)}else de?T.isDataTexture||T.isData3DTexture?k.texSubImage3D(bt,B,yt,Kt,he,rt,ut,xt,en,te,fe.data):O.isCompressedArrayTexture?k.compressedTexSubImage3D(bt,B,yt,Kt,he,rt,ut,xt,en,fe.data):k.texSubImage3D(bt,B,yt,Kt,he,rt,ut,xt,en,te,fe):T.isDataTexture?k.texSubImage2D(k.TEXTURE_2D,B,yt,Kt,rt,ut,en,te,fe.data):T.isCompressedTexture?k.compressedTexSubImage2D(k.TEXTURE_2D,B,yt,Kt,fe.width,fe.height,en,fe.data):k.texSubImage2D(k.TEXTURE_2D,B,yt,Kt,rt,ut,en,te,fe);k.pixelStorei(k.UNPACK_ROW_LENGTH,ri),k.pixelStorei(k.UNPACK_IMAGE_HEIGHT,ee),k.pixelStorei(k.UNPACK_SKIP_PIXELS,Dn),k.pixelStorei(k.UNPACK_SKIP_ROWS,Rs),k.pixelStorei(k.UNPACK_SKIP_IMAGES,mn),B===0&&O.generateMipmaps&&k.generateMipmap(bt),Et.unbindTexture()},this.copyTextureToTexture3D=function(T,O,q=null,Y=null,B=0){return T.isTexture!==!0&&(Ur("WebGLRenderer: copyTextureToTexture3D function signature has changed."),q=arguments[0]||null,Y=arguments[1]||null,T=arguments[2],O=arguments[3],B=arguments[4]||0),Ur('WebGLRenderer: copyTextureToTexture3D function has been deprecated. Use "copyTextureToTexture" instead.'),this.copyTextureToTexture(T,O,q,Y,B)},this.initRenderTarget=function(T){wt.get(T).__webglFramebuffer===void 0&&P.setupRenderTarget(T)},this.initTexture=function(T){T.isCubeTexture?P.setTextureCube(T,0):T.isData3DTexture?P.setTexture3D(T,0):T.isDataArrayTexture||T.isCompressedArrayTexture?P.setTexture2DArray(T,0):P.setTexture2D(T,0),Et.unbindTexture()},this.resetState=function(){C=0,R=0,U=null,Et.reset(),ce.reset()},typeof __THREE_DEVTOOLS__!="undefined"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return pi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorspace=$t._getDrawingBufferColorSpace(t),e.unpackColorSpace=$t._getUnpackColorSpace()}};var ao=class i{constructor(t,e=1,n=1e3){this.isFog=!0,this.name="",this.color=new Tt(t),this.near=e,this.far=n}clone(){return new i(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}},Hr=class extends Oe{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new vn,this.environmentIntensity=1,this.environmentRotation=new vn,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__!="undefined"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var Gr=class extends $n{static get type(){return"LineBasicMaterial"}constructor(t){super(),this.isLineBasicMaterial=!0,this.color=new Tt(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.linewidth=t.linewidth,this.linecap=t.linecap,this.linejoin=t.linejoin,this.fog=t.fog,this}},oo=new G,lo=new G,Xu=new xe,Dr=new zr,Fa=new fs,bl=new G,qu=new G,Ac=class extends Oe{constructor(t=new De,e=new Gr){super(),this.isLine=!0,this.type="Line",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[0];for(let s=1,r=e.count;s<r;s++)oo.fromBufferAttribute(e,s-1),lo.fromBufferAttribute(e,s),n[s]=n[s-1],n[s]+=oo.distanceTo(lo);t.setAttribute("lineDistance",new we(n,1))}else console.warn("THREE.Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Fa.copy(n.boundingSphere),Fa.applyMatrix4(s),Fa.radius+=r,t.ray.intersectsSphere(Fa)===!1)return;Xu.copy(s).invert(),Dr.copy(t.ray).applyMatrix4(Xu);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=this.isLineSegments?2:1,h=n.index,f=n.attributes.position;if(h!==null){let p=Math.max(0,a.start),_=Math.min(h.count,a.start+a.count);for(let x=p,g=_-1;x<g;x+=c){let u=h.getX(x),S=h.getX(x+1),v=Oa(this,t,Dr,l,u,S);v&&e.push(v)}if(this.isLineLoop){let x=h.getX(_-1),g=h.getX(p),u=Oa(this,t,Dr,l,x,g);u&&e.push(u)}}else{let p=Math.max(0,a.start),_=Math.min(f.count,a.start+a.count);for(let x=p,g=_-1;x<g;x+=c){let u=Oa(this,t,Dr,l,x,x+1);u&&e.push(u)}if(this.isLineLoop){let x=Oa(this,t,Dr,l,_-1,p);x&&e.push(x)}}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function Oa(i,t,e,n,s,r){let a=i.geometry.attributes.position;if(oo.fromBufferAttribute(a,s),lo.fromBufferAttribute(a,r),e.distanceSqToSegment(oo,lo,bl,qu)>n)return;bl.applyMatrix4(i.matrixWorld);let l=t.ray.origin.distanceTo(bl);if(!(l<t.near||l>t.far))return{distance:l,point:qu.clone().applyMatrix4(i.matrixWorld),index:s,face:null,faceIndex:null,barycoord:null,object:i}}var Yu=new G,Zu=new G,co=class extends Ac{constructor(t,e){super(t,e),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){let t=this.geometry;if(t.index===null){let e=t.attributes.position,n=[];for(let s=0,r=e.count;s<r;s+=2)Yu.fromBufferAttribute(e,s),Zu.fromBufferAttribute(e,s+1),n[s]=s===0?0:n[s-1],n[s+1]=n[s]+Yu.distanceTo(Zu);t.setAttribute("lineDistance",new we(n,1))}else console.warn("THREE.LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}};var ir=class extends $n{static get type(){return"PointsMaterial"}constructor(t){super(),this.isPointsMaterial=!0,this.color=new Tt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Ju=new xe,Cc=new zr,Ba=new fs,za=new G,Wr=class extends Oe{constructor(t=new De,e=new ir){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Ba.copy(n.boundingSphere),Ba.applyMatrix4(s),Ba.radius+=r,t.ray.intersectsSphere(Ba)===!1)return;Ju.copy(s).invert(),Cc.copy(t.ray).applyMatrix4(Ju);let o=r/((this.scale.x+this.scale.y+this.scale.z)/3),l=o*o,c=n.index,d=n.attributes.position;if(c!==null){let f=Math.max(0,a.start),p=Math.min(c.count,a.start+a.count);for(let _=f,x=p;_<x;_++){let g=c.getX(_);za.fromBufferAttribute(d,g),$u(za,g,l,s,t,e,this)}}else{let f=Math.max(0,a.start),p=Math.min(d.count,a.start+a.count);for(let _=f,x=p;_<x;_++)za.fromBufferAttribute(d,_),$u(za,_,l,s,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,a=s.length;r<a;r++){let o=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[o]=r}}}}};function $u(i,t,e,n,s,r,a){let o=Cc.distanceSqToPoint(i);if(o<e){let l=new G;Cc.closestPointToPoint(i,l),l.applyMatrix4(n);let c=s.ray.origin.distanceTo(l);if(c<s.near||c>s.far)return;r.push({distance:c,distanceToRay:Math.sqrt(o),point:l,index:t,face:null,faceIndex:null,barycoord:null,object:a})}}var sr=class extends xn{constructor(t,e,n,s,r,a,o,l,c){super(t,e,n,s,r,a,o,l,c),this.isCanvasTexture=!0,this.needsUpdate=!0}};var ho=class i extends De{constructor(t=1,e=1,n=1,s=32,r=1,a=!1,o=0,l=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:a,thetaStart:o,thetaLength:l};let c=this;s=Math.floor(s),r=Math.floor(r);let h=[],d=[],f=[],p=[],_=0,x=[],g=n/2,u=0;S(),a===!1&&(t>0&&v(!0),e>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new we(d,3)),this.setAttribute("normal",new we(f,3)),this.setAttribute("uv",new we(p,2));function S(){let m=new G,A=new G,C=0,R=(e-t)/n;for(let U=0;U<=r;U++){let b=[],y=U/r,L=y*(e-t)+t;for(let H=0;H<=s;H++){let z=H/s,E=z*l+o,I=Math.sin(E),w=Math.cos(E);A.x=L*I,A.y=-y*n+g,A.z=L*w,d.push(A.x,A.y,A.z),m.set(I,R,w).normalize(),f.push(m.x,m.y,m.z),p.push(z,1-y),b.push(_++)}x.push(b)}for(let U=0;U<s;U++)for(let b=0;b<r;b++){let y=x[b][U],L=x[b+1][U],H=x[b+1][U+1],z=x[b][U+1];(t>0||b!==0)&&(h.push(y,L,z),C+=3),(e>0||b!==r-1)&&(h.push(L,H,z),C+=3)}c.addGroup(u,C,0),u+=C}function v(m){let A=_,C=new jt,R=new G,U=0,b=m===!0?t:e,y=m===!0?1:-1;for(let H=1;H<=s;H++)d.push(0,g*y,0),f.push(0,y,0),p.push(.5,.5),_++;let L=_;for(let H=0;H<=s;H++){let E=H/s*l+o,I=Math.cos(E),w=Math.sin(E);R.x=b*w,R.y=g*y,R.z=b*I,d.push(R.x,R.y,R.z),f.push(0,y,0),C.x=I*.5+.5,C.y=w*.5*y+.5,p.push(C.x,C.y),_++}for(let H=0;H<s;H++){let z=A+H,E=L+H;m===!0?h.push(E,E+1,z):h.push(E+1,E,z),U+=3}c.addGroup(u,U,m===!0?1:2),u+=U}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var uo=class extends $n{static get type(){return"MeshPhongMaterial"}constructor(t){super(),this.isMeshPhongMaterial=!0,this.color=new Tt(16777215),this.specular=new Tt(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Tt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Zc,this.normalScale=new jt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new vn,this.combine=go,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.specular.copy(t.specular),this.shininess=t.shininess,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var fo=class extends $n{static get type(){return"MeshLambertMaterial"}constructor(t){super(),this.isMeshLambertMaterial=!0,this.color=new Tt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Tt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Zc,this.normalScale=new jt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new vn,this.combine=go,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};function ka(i,t,e){return!i||!e&&i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function tx(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var rr=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let a;e:{i:if(!(t<s)){for(let o=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===o)break;if(r=s,s=e[++n],t<s)break t}a=e.length;break e}if(!(t>=r)){let o=e[1];t<o&&(n=2,r=o);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(s=r,r=e[--n-1],t>=r)break t}a=n,n=0;break e}break n}for(;n<a;){let o=n+a>>>1;t<e[o]?a=o:n=o+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let a=0;a!==s;++a)e[a]=n[r+a];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},Rc=class extends rr{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Jh,endingEnd:Jh}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,a=t+1,o=s[r],l=s[a];if(o===void 0)switch(this.getSettings_().endingStart){case $h:r=t,o=2*e-n;break;case Kh:r=s.length-2,o=e+s[r]-s[r+1];break;default:r=t,o=n}if(l===void 0)switch(this.getSettings_().endingEnd){case $h:a=t,l=2*n-e;break;case Kh:a=1,l=n+s[1]-s[0];break;default:a=t-1,l=e}let c=(n-e)*.5,h=this.valueSize;this._weightPrev=c/(e-o),this._weightNext=c/(l-n),this._offsetPrev=r*h,this._offsetNext=a*h}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=this._offsetPrev,d=this._offsetNext,f=this._weightPrev,p=this._weightNext,_=(n-e)/(s-e),x=_*_,g=x*_,u=-f*g+2*f*x-f*_,S=(1+f)*g+(-1.5-2*f)*x+(-.5+f)*_+1,v=(-1-p)*g+(1.5+p)*x+.5*_,m=p*g-p*x;for(let A=0;A!==o;++A)r[A]=u*a[h+A]+S*a[c+A]+v*a[l+A]+m*a[d+A];return r}},Ic=class extends rr{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,c=l-o,h=(n-e)/(s-e),d=1-h;for(let f=0;f!==o;++f)r[f]=a[c+f]*d+a[l+f]*h;return r}},Pc=class extends rr{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},zn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=ka(e,this.TimeBufferType),this.values=ka(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:ka(t.times,Array),values:ka(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Pc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Ic(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Rc(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case qa:e=this.InterpolantFactoryMethodDiscrete;break;case cc:e=this.InterpolantFactoryMethodLinear;break;case Yo:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return qa;case this.InterpolantFactoryMethodLinear:return cc;case this.InterpolantFactoryMethodSmooth:return Yo}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,a=s-1;for(;r!==s&&n[r]<t;)++r;for(;a!==-1&&n[a]>e;)--a;if(++a,r!==0||a!==s){r>=a&&(a=Math.max(a,1),r=a-1);let o=this.getValueSize();this.times=n.slice(r,a),this.values=this.values.slice(r*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==r;o++){let l=n[o];if(typeof l=="number"&&isNaN(l)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(a!==null&&a>l){console.error("THREE.KeyframeTrack: Out of order keys.",this,o,l,a),t=!1;break}a=l}if(s!==void 0&&tx(s))for(let o=0,l=s.length;o!==l;++o){let c=s[o];if(isNaN(c)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,o,c),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Yo,r=t.length-1,a=1;for(let o=1;o<r;++o){let l=!1,c=t[o],h=t[o+1];if(c!==h&&(o!==1||c!==t[0]))if(s)l=!0;else{let d=o*n,f=d-n,p=d+n;for(let _=0;_!==n;++_){let x=e[d+_];if(x!==e[f+_]||x!==e[p+_]){l=!0;break}}}if(l){if(o!==a){t[a]=t[o];let d=o*n,f=a*n;for(let p=0;p!==n;++p)e[f+p]=e[d+p]}++a}}if(r>0){t[a]=t[r];for(let o=r*n,l=a*n,c=0;c!==n;++c)e[l+c]=e[o+c];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};zn.prototype.TimeBufferType=Float32Array;zn.prototype.ValueBufferType=Float32Array;zn.prototype.DefaultInterpolation=cc;var ds=class extends zn{constructor(t,e,n){super(t,e,n)}};ds.prototype.ValueTypeName="bool";ds.prototype.ValueBufferType=Array;ds.prototype.DefaultInterpolation=qa;ds.prototype.InterpolantFactoryMethodLinear=void 0;ds.prototype.InterpolantFactoryMethodSmooth=void 0;var Lc=class extends zn{};Lc.prototype.ValueTypeName="color";var Dc=class extends zn{};Dc.prototype.ValueTypeName="number";var Uc=class extends rr{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(n-e)/(s-e),c=t*o;for(let h=c+o;c!==h;c+=4)Jn.slerpFlat(r,0,a,c-o,a,c,l);return r}},po=class extends zn{InterpolantFactoryMethodLinear(t){return new Uc(this.times,this.values,this.getValueSize(),t)}};po.prototype.ValueTypeName="quaternion";po.prototype.InterpolantFactoryMethodSmooth=void 0;var ps=class extends zn{constructor(t,e,n){super(t,e,n)}};ps.prototype.ValueTypeName="string";ps.prototype.ValueBufferType=Array;ps.prototype.DefaultInterpolation=qa;ps.prototype.InterpolantFactoryMethodLinear=void 0;ps.prototype.InterpolantFactoryMethodSmooth=void 0;var Nc=class extends zn{};Nc.prototype.ValueTypeName="vector";var Fc=class{constructor(t,e,n){let s=this,r=!1,a=0,o=0,l,c=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.itemStart=function(h){o++,r===!1&&s.onStart!==void 0&&s.onStart(h,a,o),r=!0},this.itemEnd=function(h){a++,s.onProgress!==void 0&&s.onProgress(h,a,o),a===o&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return l?l(h):h},this.setURLModifier=function(h){return l=h,this},this.addHandler=function(h,d){return c.push(h,d),this},this.removeHandler=function(h){let d=c.indexOf(h);return d!==-1&&c.splice(d,2),this},this.getHandler=function(h){for(let d=0,f=c.length;d<f;d+=2){let p=c[d],_=c[d+1];if(p.global&&(p.lastIndex=0),p.test(h))return _}return null}}},ex=new Fc,Oc=class{constructor(t){this.manager=t!==void 0?t:ex,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}};Oc.DEFAULT_MATERIAL_NAME="__DEFAULT";var mo=class extends Oe{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Tt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},ar=class extends mo{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(Oe.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Tt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},Sl=new xe,Ku=new G,ju=new G,Bc=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new jt(512,512),this.map=null,this.mapPass=null,this.matrix=new xe,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Vr,this._frameExtents=new jt(1,1),this._viewportCount=1,this._viewports=[new be(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;Ku.setFromMatrixPosition(t.matrixWorld),e.position.copy(Ku),ju.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(ju),e.updateMatrixWorld(),Sl.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Sl),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Sl)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}};var zc=class extends Bc{constructor(){super(new no(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},or=class extends mo{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(Oe.DEFAULT_UP),this.updateMatrix(),this.target=new Oe,this.shadow=new zc}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var $c="\\[\\]\\.:\\/",nx=new RegExp("["+$c+"]","g"),Kc="[^"+$c+"]",ix="[^"+$c.replace("\\.","")+"]",sx=/((?:WC+[\/:])*)/.source.replace("WC",Kc),rx=/(WCOD+)?/.source.replace("WCOD",ix),ax=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Kc),ox=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Kc),lx=new RegExp("^"+sx+rx+ax+ox+"$"),cx=["material","materials","bones","map"],kc=class{constructor(t,e,n){let s=n||pe.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},pe=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(nx,"")}static parseTrackName(t){let e=lx.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);cx.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let a=0;a<r.length;a++){let o=r[a];if(o.name===e||o.uuid===e)return o;let l=n(o.children);if(l)return l}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let c=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===c){c=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(c!==void 0){if(t[c]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[c]}}let a=t[s];if(a===void 0){let c=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+c+"."+s+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.needsUpdate!==void 0?o=this.Versioning.NeedsUpdate:t.matrixWorldNeedsUpdate!==void 0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=r}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=s;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};pe.Composite=kc;pe.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};pe.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};pe.prototype.GetterByBindingType=[pe.prototype._getValue_direct,pe.prototype._getValue_array,pe.prototype._getValue_arrayElement,pe.prototype._getValue_toArray];pe.prototype.SetterByBindingTypeAndVersioning=[[pe.prototype._setValue_direct,pe.prototype._setValue_direct_setNeedsUpdate,pe.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[pe.prototype._setValue_array,pe.prototype._setValue_array_setNeedsUpdate,pe.prototype._setValue_array_setMatrixWorldNeedsUpdate],[pe.prototype._setValue_arrayElement,pe.prototype._setValue_arrayElement_setNeedsUpdate,pe.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[pe.prototype._setValue_fromArray,pe.prototype._setValue_fromArray_setNeedsUpdate,pe.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var kx=new Float32Array(1);typeof __THREE_DEVTOOLS__!="undefined"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Vc}}));typeof window!="undefined"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Vc);var{max:Vx,PI:hx}=Math,ux=i=>new Tt(i);function Mf(){let i=[],t=[],e=[],n=[];function s(a,o,l,c,h){let d=i.length/3;for(let f=0;f<=a;f++)for(let p=0;p<o;p++){let _=f/a,x=p/o*hx*2,g=l(_,x,f),u=typeof c=="function"?c(_,x,g):c;if(i.push(...g),t.push(...ux(u).toArray()),n.push(...h?h(_,g):[0,0]),f){let S=d+f*o+p,v=d+f*o+(p+1)%o;e.push(S-o,v-o,S,v-o,v,S)}}}function r(a){let o=new De;for(let[l,c,h]of[["position",i,3],["color",t,3],["motion",n,2]])o.setAttribute(l,new we(c,h));return o.setIndex(e),o.computeVertexNormals(),new Se(o,a)}return{surface:s,mesh:r}}var Mo=[["\u521D\u751F\u539F","\u7C73",.2,2,[.12,.3,.45,.68,1],.2,"\u7B2C\u4E00\u53E3\u9047\u89C1\u5C0F\u5154\u5B50\uFF0C\u7ACB\u523B\u51B3\u5B9A\u8981\u4E0D\u8981\u957F\u8033\u6735\u3002","\u5C0F\u5154\u5B50|\u8E6C\u5730\uFF5C\u51B2\u523A\u51B7\u5374\u7F29\u77ED 15%","\u677E\u9F20|\u56E4\u7CAE\uFF5C\u6BCF 10 \u53E3\u989D\u5916\u83B7\u5F97 1 \u53E3\u7B49\u989D\u7075\u6C14","\u523A\u732C|\u7F29\u56E2\uFF5C\u6BCF 12 \u79D2\u62B5\u6D88\u4E00\u6B21\u649E\u9000","\u8D64\u72D0|\u6F5C\u884C\uFF5C\u730E\u7269\u8B66\u89C9\u8DDD\u79BB\u51CF 25%","\u6885\u82B1\u9E7F|\u75BE\u5954\uFF5C\u76F4\u7EBF\u8DD1\u6EE1 2 \u79D2\uFF0C\u79FB\u901F\u52A0 25%"],["\u82CD\u72FC\u6797","\u7C73",2,20,[null,3,4.4,6.4,9],.35,"\u5728\u6811\u95F4\u622A\u4F4F\u72FC\u7FA4\uFF0C\u7ED5\u5F00\u8FCE\u9762\u51B2\u6765\u7684\u91CE\u732A\u3002","\u843D\u5730\u677E\u679C","\u91CE\u732A|\u62F1\u5730\uFF5C\u51B2\u523A\u78B0\u5230\u53EF\u541E\u730E\u7269\uFF0C\u989D\u5916\u5438\u5165 2 \u53EA","\u82CD\u72FC|\u9501\u5589\uFF5C\u9501\u5B9A\u540C\u4E00\u730E\u7269 2 \u79D2\u540E\u8FFD\u51FB\u901F\u5EA6\u52A0 45%","\u9ED1\u718A|\u62CD\u5730\uFF5C\u6BCF 9 \u79D2\u9707\u6655\u8EAB\u8FB9\u730E\u7269 2 \u79D2","\u5929\u72D7|\u8FFD\u6708\uFF5C\u541E\u4E0B\u79FB\u52A8\u4E2D\u7684\u76EE\u6807\u540E\u91CD\u7F6E\u51B2\u523A\uFF0C\u95F4\u9694 5 \u79D2"],["\u9752\u4E18","\u7C73",20,200,[null,30,44,64,90],.55,"\u8FA8\u8BA4\u4E5D\u5C3E\u72D0\u771F\u8EAB\uFF0C\u8FFD\u9010\u65F6\u5C0F\u5FC3\u5B83\u7559\u4E0B\u7684\u5E7B\u5F71\u3002","\u9752\u4E18\u7075\u679C","\u592B\u8BF8|\u5F15\u6CC9\uFF5C\u6BCF 8 \u79D2\u62C9\u8FD1 4 \u4E2A\u53EF\u541E\u76EE\u6807","\u9A73|\u7834\u9635\uFF5C\u51B2\u523A\u7A7F\u8FC7\u517D\u7FA4\u540E 4 \u79D2\u5438\u9644\u8DDD\u79BB\u52A0 55%","\u72F0|\u4E94\u5C3E\uFF5C\u6BCF\u7B2C 5 \u53E3\u989D\u5916\u541E\u4E0B\u9644\u8FD1 2 \u53EA\u5C0F\u517D","\u4E5D\u5C3E\u72D0|\u9B45\u60D1\uFF5C\u6BCF 12 \u79D2\u5F15\u6765 6 \u53EA\u53EF\u541E\u517D\uFF0C\u6301\u7EED 5 \u79D2"],["\u8D64\u6C34\u8352\u5CAD","\u7C73",200,2e3,[null,300,440,640,900],.8,"\u6731\u538C\u51B2\u950B\u4F1A\u6253\u6563\u517D\u7FA4\uFF0C\u5728\u517D\u9053\u5C3D\u5934\u622A\u4F4F\u5B83\u4EEC\u3002","\u8D64\u6676","\u72E1|\u4F0F\u51FB\uFF5C\u4ECE\u80CC\u540E\u541E\u517D\uFF0C\u989D\u5916\u83B7\u5F97 60% \u7075\u6C14","\u6731\u538C|\u72C2\u5954\uFF5C\u8FDE\u5403 3 \u53E3\u540E 6 \u79D2\u5185\u79FB\u901F\u52A0 65%","\u6BD5\u65B9|\u706B\u5708\uFF5C\u6BCF 9 \u79D2\u5708\u4F4F 6 \u53EA\u730E\u7269\uFF0C\u6301\u7EED 3 \u79D2","\u767D\u864E|\u864E\u5578\uFF5C\u6BCF 10 \u79D2\u5B9A\u4F4F\u5468\u56F4 8 \u53EA\u730E\u7269\uFF0C\u6301\u7EED 4 \u79D2"],["\u6606\u4ED1","\u516C\u91CC",2,20,[null,3,4.4,6.4,9],1.1,"\u6CBF\u5C71\u810A\u8FFD\u9010\u5927\u517D\uFF0C\u5229\u7528\u5C71\u8C37\u805A\u62E2\u730E\u7269\u3002","\u7389\u9AD3","\u5E1D\u6C5F|\u516D\u8DB3\uFF5C\u8FDE\u7EED\u51B2\u523A\u6700\u591A\u50A8\u5B58 3 \u6B21","\u5914\u725B|\u96F7\u9707\uFF5C\u6BCF 8 \u79D2\u51FB\u6655 10 \u4E2A\u76EE\u6807\uFF0C\u6301\u7EED 3 \u79D2","\u5F00\u660E\u517D|\u4E5D\u9996\uFF5C\u6BCF 6 \u79D2\u540C\u65F6\u9501\u5B9A\u5E76\u5438\u5165\u6700\u8FD1 4 \u53EA\u5C0F\u517D","\u9646\u543E|\u9547\u5C71\uFF5C\u5468\u56F4\u5C0F\u517D\u9003\u901F\u51CF 70%\uFF0C\u5438\u9644\u534A\u5F84\u52A0 45%"],["\u56DB\u51F6\u8C37","\u516C\u91CC",20,200,[null,30,44,64,90],1.5,"\u9009\u62E9\u5148\u5403\u5BB9\u6613\u805A\u96C6\u7684\u6DF7\u6C8C\uFF0C\u8FD8\u662F\u8FFD\u9010\u9AD8\u6536\u76CA\u7684\u51F6\u517D\u3002","\u51F6\u517D\u6B8B\u9AA8","\u6DF7\u6C8C|\u5316\u96FE\uFF5C\u6BCF 10 \u79D2\u83B7\u5F97 5 \u79D2\u65E0\u78B0\u649E\u79FB\u52A8\u548C\u53CC\u500D\u5438\u9644\u534A\u5F84","\u68BC\u674C|\u86EE\u51B2\uFF5C\u51B2\u523A\u6301\u7EED\u65F6\u95F4\u52A0 120%\uFF0C\u514D\u75AB\u649E\u9000","\u7A77\u5947|\u63A0\u5730\uFF5C\u6BCF 8 \u79D2\u4FEF\u51B2\u4E00\u6B21\uFF0C\u541E\u4E0B\u6CBF\u9014\u6700\u591A 12 \u4E2A\u5408\u683C\u76EE\u6807","\u9955\u992E|\u5DE8\u53E3\uFF5C\u6BCF 7 \u79D2\u5438\u5165\u534A\u5F84 5 \u4E2A\u8EAB\u957F\u5185\u6700\u591A 15 \u4E2A\u5408\u683C\u76EE\u6807"],["\u4E0D\u5468\u5C71","\u516C\u91CC",200,2e3,[null,300,440,640,900],2,"\u8FFD\u7740\u5DE8\u517D\u7A7F\u8D8A\u5C71\u5DDD\u3002\u957F\u5230 640 \u516C\u91CC\u540E\u6574\u5EA7\u5C71\u7CFB\u4E5F\u53EF\u541E\u3002","\u5C71\u5CA9","\u5DF4\u86C7|\u7F20\u5C71\uFF5C\u6BCF 5 \u79D2\u62C9\u56DE\u4E00\u53EA\u5DF2\u9501\u5B9A\u7684\u9003\u8DD1\u730E\u7269","\u76F8\u67F3|\u4E5D\u9996\u5E76\u541E\uFF5C\u6BCF 6 \u79D2\u4ECE\u4E5D\u4E2A\u65B9\u5411\u5404\u541E 1 \u4E2A\u5408\u683C\u76EE\u6807","\u5E94\u9F99|\u5FA1\u98CE\uFF5C\u8FDE\u7EED\u98DE\u8D8A\u5730\u5F62 8 \u79D2\uFF0C\u901F\u5EA6\u63D0\u5347 150%\uFF0C\u51B7\u5374 12 \u79D2","\u70DB\u9F99|\u663C\u591C\uFF5C\u6BCF 18 \u79D2\u8BA9\u5468\u56F4\u76EE\u6807\u9759\u6B62 8 \u79D2\uFF0C\u671F\u95F4\u79FB\u901F\u7FFB\u500D"],["\u76D8\u53E4\u9646","\u516C\u91CC",2e3,3e4,[null,3e3,5200,9e3,14e3],2.65,"\u5DE8\u517D\u8DB3\u8FF9\u6210\u4E3A\u6E56\u6CCA\u3002\u8FBE\u5230 9000 \u516C\u91CC\u53EF\u4EE5\u541E\u4E0B\u5927\u9646\u3002","\u5C9B\u94FE\u788E\u5C51","\u8D1F\u5CB3\u9F9F|\u80CC\u5C71\uFF5C\u541E\u5730\u8C8C\u989D\u5916\u83B7\u5F97 150% \u7075\u6C14","\u541E\u5DDD\u86C7|\u6C72\u6D41\uFF5C\u51B2\u523A\u81EA\u52A8\u5438\u5165\u6CBF\u7EBF\u6700\u591A 18 \u7247\u5730\u8C8C","\u88C2\u9646\u7280|\u88C2\u5730\uFF5C\u6BCF 10 \u79D2\u628A\u4E00\u7247\u53EF\u541E\u5730\u8C8C\u53D8\u6210 8 \u4EFD\u7B49\u503C\u788E\u7247\u5E76\u5438\u5165\uFF0C\u603B\u8D28\u91CF\u52A0 60%","\u64CE\u5929\u733F|\u6458\u5CB3\uFF5C\u6BCF 8 \u79D2\u6293\u53D6 10 \u4E2A\u8EAB\u957F\u5185\u7684 3 \u4E2A\u53EF\u541E\u5927\u76EE\u6807"],["\u884C\u661F\u5E26","\u516C\u91CC",3e4,3e6,[null,45e3,15e4,5e5,14e5],3.4,"\u987A\u7740\u8F68\u9053\u8FDE\u541E\u884C\u661F\uFF0C\u7B2C\u4E00\u6B21\u53EF\u4EE5\u4E00\u53E3\u541E\u6389\u6052\u661F\u3002","\u9668\u77F3\u5E26","\u661F\u7532\u517D|\u78C1\u5438\uFF5C\u5E38\u9A7B\u5438\u9644\u8DDD\u79BB\u52A0 120%","\u9010\u6708\u7352|\u8FFD\u661F\uFF5C\u8FDE\u7EED\u6362\u76EE\u6807\u65F6\u51B2\u523A\u6700\u591A\u8FDE\u7528 5 \u6B21","\u541E\u65E5\u72EE|\u8000\u6591\uFF5C\u6BCF 9 \u79D2\u5F15\u7206\u4E00\u6B21\u5438\u529B\uFF0C\u541E\u4E0B\u6700\u591A 20 \u4E2A\u5408\u683C\u76EE\u6807","\u661F\u8F68\u5DE8\u868C|\u541E\u8F68\uFF5C\u6BCF 12 \u79D2\u626B\u8FC7\u6574\u6761\u8F68\u9053\uFF0C\u6700\u591A\u541E 30 \u4E2A\u5408\u683C\u76EE\u6807"],["\u6052\u661F\u6D77","\u4E07\u516C\u91CC",300,3e6,[null,450,3e3,6e4,1e6],4.4,"\u6CBF\u6052\u661F\u55B7\u6D41\u7A7F\u884C\uFF0C\u51B2\u8FDB\u661F\u56E2\u524D\u5148\u541E\u6389\u5916\u56F4\u53CC\u661F\u3002","\u661F\u5C18","\u65E5\u5195\u736C\u8C78|\u65E5\u5195\uFF5C\u541E\u6052\u661F\u540E 8 \u79D2\u5185\u5438\u9644\u534A\u5F84\u53D8\u4E3A 3 \u500D","\u53CC\u661F\u8C98|\u53CC\u751F\uFF5C\u6BCF 3 \u79D2\u5C06\u4E0B\u4E00\u53E3\u7075\u6C14\u590D\u5236 3 \u4EFD","\u91D1\u4E4C|\u711A\u5929\uFF5C\u6BCF 8 \u79D2\u711A\u5316\u5468\u56F4 24 \u4E2A\u5408\u683C\u76EE\u6807\u5E76\u541E\u5165","\u65E5\u8680\u5929\u9A6C|\u9010\u65E5\uFF5C\u6BCF 10 \u79D2\u6CBF\u76F4\u7EBF\u8DE8\u8D8A 25 \u4E2A\u8EAB\u957F\uFF0C\u6CBF\u9014\u6700\u591A\u541E 35 \u4E2A\u76EE\u6807"],["\u661F\u4E91\u754C","\u4EBF\u516C\u91CC",300,946073,[null,450,3600,42e3,32e4],5.6,"\u7ED5\u5F00\u5F15\u529B\u4E95\uFF0C\u4ECE\u661F\u4E91\u5916\u7F18\u5411\u4E2D\u5FC3\u6536\u62E2\u3002","\u661F\u4E91\u4E1D","\u661F\u4E91\u9E7F|\u96FE\u7F51\uFF5C\u6BCF 6 \u79D2\u628A 25 \u4E2A\u5408\u683C\u76EE\u6807\u805A\u6210\u4E00\u56E2","\u865A\u7A7A\u5929\u8760|\u6276\u6447\uFF5C\u51B2\u523A\u8DDD\u79BB\u53D8\u4E3A 5 \u500D\uFF0C\u53EF\u7A7F\u8D8A\u5F15\u529B\u4E95","\u9ED1\u6D1E\u517D|\u5947\u70B9\uFF5C\u6BCF 9 \u79D2\u7275\u5F15 12 \u4E2A\u8EAB\u957F\u5185\u6700\u591A 40 \u4E2A\u76EE\u6807","\u65F6\u7802\u7384\u9F9F|\u51DD\u65F6\uFF5C\u6BCF 20 \u79D2\u51BB\u7ED3\u76EE\u6807 12 \u79D2\uFF0C\u671F\u95F4\u51B2\u523A\u65E0\u51B7\u5374"],["\u94F6\u6CB3\u57DF","\u5149\u5E74",10,1e6,[null,15,300,12e3,3e5],7,"\u6CBF\u65CB\u81C2\u5BFB\u627E\u661F\u56E2\uFF0C\u5411\u661F\u7CFB\u4E2D\u5FC3\u63A8\u8FDB\u3002","\u661F\u56E2\u4F59\u8F89","\u8E0F\u661F\u9E92\u9E9F|\u8DC3\u8FC1\uFF5C\u6BCF 5 \u79D2\u8DF3\u5230 30 \u4E2A\u8EAB\u957F\u5185\u9009\u4E2D\u7684\u53EF\u541E\u76EE\u6807","\u5E7B\u661F\u8703\u517D|\u4E5D\u5F71\uFF5C\u6BCF 10 \u79D2\u653E\u51FA 9 \u4E2A\u5206\u8EAB\uFF0C\u5404\u541E\u6700\u591A 4 \u4E2A\u76EE\u6807","\u661F\u6CB3\u86DB\u7687|\u88C2\u7A7A\uFF5C\u6BCF 7 \u79D2\u4ECE\u516B\u65B9\u5411\u5404\u541E\u6700\u591A 6 \u4E2A\u5408\u683C\u76EE\u6807","\u94F6\u6CB3\u5DE8\u8C61|\u5F52\u62E2\uFF5C\u6BCF 10 \u79D2\u805A\u62E2 60 \u4E2A\u5408\u683C\u76EE\u6807\uFF0C\u6301\u7EED 5 \u79D2"],["\u65E0\u5C3D\u661F\u7A7A","\u4E07\u5149\u5E74",100,1e4,[null,150,500,1800,4500],9,"\u6700\u540E\u4E00\u6B21\u51B3\u5B9A\u662F\u5426\u8FDB\u5316\u3002\u8FBE\u5230\u4E00\u4EBF\u5149\u5E74\uFF0C\u4E3B\u52A8\u541E\u4E0B\u5269\u4F59\u661F\u7A7A\u3002","\u661F\u7CFB\u788E\u5149","\u754C\u517D|\u7834\u754C\uFF5C\u6BCF 6 \u79D2\u5438\u8D70 20 \u4E2A\u8EAB\u957F\u5185 45 \u4E2A\u5408\u683C\u76EE\u6807","\u88C2\u754C\u795E\u51F0|\u5929\u88C2\uFF5C\u6BCF 8 \u79D2\u63A0\u8FC7 40 \u4E2A\u8EAB\u957F\uFF0C\u6CBF\u9014\u6700\u591A\u541E 70 \u4E2A\u76EE\u6807","\u5F52\u589F\u5DE8\u53E3|\u65E0\u5E95\uFF5C\u6BCF 6 \u79D2\u541E\u4E0B\u534A\u5F84 20 \u4E2A\u8EAB\u957F\u5185\u7684 80 \u4E2A\u5408\u683C\u76EE\u6807","\u7EC8\u7109\u5DE8\u795E|\u6C38\u663C\uFF5C\u6BCF 12 \u79D2\u81EA\u52A8\u6536\u62E2\u5168\u89C6\u91CE\u6700\u591A 100 \u4E2A\u5408\u683C\u76EE\u6807"]],fx=["rabbit squirrel hedge fox deer","nut boar wolf bear hound","fruit fuzhu horse zheng nine","ruby jiao ape bifang tiger","jade dijiang kui kaiming luwu","bone hundun taowu wing tao","rock python hydra ying dragon","isle turtle river rhino monkey","rock armor mastiff leo shell","sun xiezhi tapir crow pegasus","mist astraldeer bat void time","spark qilin mirage spider elephant","star gate phoenix maw titan"],jn=Mo.map(i=>i[0]),yo=[0,.1,.3,.55,.8,1],Be=i=>15**i,ie=i=>i<0?0:120*Be(i);var yi=i=>1e3*10**i,jc=[1,1,1,1,1e3,1e3,1e3,1e3,1e3,1e7,1e11,946073e10,946073e14],bf=[1,2.26,3.13,4.25,5.4,15],oe=Mo.flatMap((i,t)=>fx[t].split(" ").map((e,n)=>{let[s,r]=i[7+n].split("|"),[a,o]=(r||"\u8865\u7ED9\uFF5C\u76F4\u63A5\u5438\u6536\uFF0C\u53EA\u589E\u52A0\u8D28\u91CF").split("\uFF5C");return{id:t*5+n,type:e,i:t,k:n,name:s,talent:a,desc:o,live:!!r,metres:i[4][n]*jc[t],mass:[20,32,50,80,125][n]*6**t,boost:n?i[5]*[0,.62,.74,.86,1][n]:t?0:.1,s:Be(t)*(n?bf[n]:t?.34:.6)}})),dx={id:-1,name:"\u53F2\u83B1\u59C6",type:"slime",talent:"\u62DF\u6001",boost:0,desc:"\u9996\u6B21\u541E\u4E0B\u65B0\u54C1\u79CD\u65F6\uFF0C\u53EF\u9009\u62E9\u8FDB\u5316\u3002"},cn=i=>oe[i.form]||dx,Jr=i=>i.info||oe[i.i*5+i.k],$r=i=>+(i*100).toFixed(1)+"%",Qc=[null,null,null,null,null,null,["\u5C71\u7CFB","ridge"],["\u5927\u9646","isle"],["\u884C\u661F","planet"],["\u6052\u661F","sun"],["\u5F15\u529B\u4E95","well"],["\u661F\u7CFB","swirl"],["\u661F\u7CFB\u56E2","nebula"]].map((i,t)=>i&&{...oe[t*5+3],live:!1,name:i[0],type:i[1],land:!0}),kn=i=>{let t=i>=1e16?1e16:i>=1e12?1e12:i>=1e8?1e8:i>=1e4?1e4:1;return+(i/t).toFixed(t===1?0:2)+{1:"",1e4:"\u4E07",1e8:"\u4EBF",1e12:"\u5146",1e16:"\u4EAC"}[t]};function qe(i){for(let[t,e]of[[946073e18,"\u4EBF\u5149\u5E74"],[946073e14,"\u4E07\u5149\u5E74"],[946073e10,"\u5149\u5E74"],[1e11,"\u4EBF\u516C\u91CC"],[1e7,"\u4E07\u516C\u91CC"],[1e3,"\u516C\u91CC"],[1,"\u7C73"],[.01,"\u5398\u7C73"]])if(i>=t)return+(i/t).toFixed(i/t>=100?1:2)+e;return"\u5FAE\u5C0F"}function Vi(i){return i.mass/yi(i.stage)}function hn(i){let t=0;for(;t<5&&i.mass>=yo[t+1]*yi(i.stage);)t++;return t}function Sf(i,t){let e=hn(i);if(e===5)return t[5];let n=(Vi(i)-yo[e])/(yo[e+1]-yo[e]);return t[e]*Math.pow(t[e+1]/t[e],n)}var px=Mo.map(i=>[i[2],...i[4].slice(1),i[3]]),Hi=i=>Sf(i,px[i.stage])*jc[i.stage],Qe=i=>Sf(i,bf)*Be(i.stage),hr=Mo.map((i,t)=>{if(!t)return[];let e=i[2]*jc[t],n=Be(t),s=oe[t*5].mass;return[.15,.3,.6,.9].map((r,a)=>{let o=oe[5*t+1+a%2];return{...o,i:t,k:0,name:(a<2?"\u5E7C\u5D3D\xB7":"\u5E7C\u5E74")+o.name,variant:"\u5E7C\u5E74",metres:e*r,s:n*r,mass:Math.round(s*[.55,.85,1.1,1.45][a])}})});function wf(i,t){let e=t?1.85:1.35,n=t?"\u8FDC\u53E4":"\u5DE8\u578B";return{...i,variant:n,name:n+i.name,metres:i.metres*e,s:i.s*e,mass:Math.round(i.mass*(t?2.7:1.65))}}function Qn(i,t){if(t.i!==i.stage)return!1;let e=t.info||t;return e.live?e.metres<=Hi(i)*(1+1e-12)&&t.s<=Qe(i)*(1+1e-12):t.k<=hn(i)}var Ue=i=>Vi(i)>=1,ze=i=>i.stage===12&&Ue(i);function Kr(){return{stage:0,x:0,z:0,y:0,a:0,mass:0,spirit:0,time:0,count:0,form:-1,history:[],choices:{},pending:[],levels:[0,0,0,0],auto:!1,at:Date.now(),arrivals:[],talentCount:0}}var ms=[["\u6D88\u5316","\u6BCF\u7EA7\u541E\u566C\u6536\u76CA \xD71.16",140,1.27,26],["\u5F15\u529B","\u6BCF\u7EA7\u5438\u9644\u534A\u5F84 +8%",120,1.6,13],["\u6B65\u901F","\u6BCF\u7EA7\u79FB\u901F +5%",110,1.6,13],["\u4E07\u517D\u5C71\u5E84","\u6BCF\u7EA7\u6BCF\u5206\u949F +0.08% \u672C\u73AF\u8D28\u91CF",170,1.6,13]],Zr=(i,t)=>Math.round(ms[t][2]*ms[t][3]**i.levels[t]);function Tf(i,t){return!ms[t]||i.pending.length||i.levels[t]>=ms[t][4]||i.spirit<Zr(i,t)?!1:(i.spirit-=Zr(i,t),i.levels[t]++,!0)}function th(i,t,e=1){let n=Math.max(0,Math.min(yi(i.stage)-i.mass,t));return i.spirit+=n/yi(i.stage)*Math.round(1e3*1.65**i.stage)*e,i.mass+=n,n}function bo(i,t,e=!1){if(!i.levels[3]||i.pending.length||Ue(i))return 0;let n=e?.8:1;return th(i,yi(i.stage)*Math.min(n-Vi(i),8e-4*i.levels[3]*(e?.25:1)*Math.min(14400,Math.max(0,t))/60))}function Ef(i,t,e){var n;return i.pending[0]!==t||!((n=oe[t])!=null&&n.live)||i.choices[t]?!1:(i.pending.shift(),i.choices[t]=e?"evolved":"denied",e&&(i.form=t,i.talentCount=0,i.history.push(t)),!0)}var jr=i=>(1+cn(i).boost)*1.16**i.levels[0];function eh(i,t){if(!t.live)return"\u8D44\u6E90";if((i==null?void 0:i.form)===t.id)return"\u5F53\u524D\u5F62\u6001";let e=i==null?void 0:i.choices[t.id];return e==="evolved"?"\u66FE\u8FDB\u5316":e==="denied"?"\u5DF2\u653E\u5F03":i!=null&&i.pending.includes(t.id)?"\u5F85\u51B3\u5B9A":"\u672A\u9047\u89C1"}var ur={value:0},fr={value:0},Af=new uo({vertexColors:!0,shininess:16,specular:2695716});Af.onBeforeCompile=i=>{i.uniforms.now=ur,i.uniforms.run=fr,i.vertexShader=`uniform float now;uniform float run;attribute float part;
`+i.vertexShader.replace("#include <begin_vertex>",`
 vec3 transformed=position;
 if(abs(part)==1.){
  float phase=now*10.4+position.z*.3;
  float w=clamp(1.-position.y*1.6,0.,1.);
  transformed.z+=part*run*cos(phase)*.24*w;
  transformed.y+=run*max(0.,sin(phase)*part)*.16*w;
 }else if(part==2.){
  float w=max(0.,position.z-.42);
  transformed.x+=sin(now*3.5-w*1.8)*.118*w;
  transformed.y+=cos(now*2.9-w)*.073*w;
 }else if(part==3.){
  transformed.y+=sin(now*3.9+position.z*.81)*max(0.,abs(position.x)-.36)*.23;
 }else if(part==4.){
  transformed.y*=1.+.047*sin(now*3.2);
  transformed.x*=1.-.026*sin(now*3.2);
 }else if(part==5.){
  transformed.y+=sin(now*2.4+position.x)*.037;
 }
 `)};function Qr(i=!0){let t=[],e=[],n=[],s=[],r=[],a=new Jn,o=new vn,l=new G,c=new G,h=new Tt;function d(p,_,x,g,u,S,v,m=0,A=0,C=0,R=0,U=.028){let b=[g*.5,u*.5,S*.5],y=i?Math.min(g*.18,u*.18,S*.18,U):0,L=t.length/3;a.setFromEuler(o.set(R,C,A,"YXZ")),h.set(v);let H=(I,w)=>{let N=w&1?1:-1,D=w&2?1:-1,X=w&4?1:-1;l.set(N*(b[0]-(I===0?0:y)),D*(b[1]-(I===1?0:y)),X*(b[2]-(I===2?0:y))).applyQuaternion(a),t.push(p+l.x,_+l.y,x+l.z);let Z=y?.115:0;c.set(I===0?N:N*Z,I===1?D:D*Z,I===2?X:X*Z).normalize().applyQuaternion(a),e.push(c.x,c.y,c.z);let nt=D>0?1:.8;n.push(h.r*nt,h.g*nt,h.b*nt),s.push(m)},z=(I,w,N)=>{I+=L,w+=L,N+=L;let D=I*3,X=w*3,Z=N*3,nt=t[X]-t[D],_t=t[X+1]-t[D+1],Gt=t[X+2]-t[D+2],$=t[Z]-t[D],it=t[Z+1]-t[D+1],gt=t[Z+2]-t[D+2];(_t*gt-Gt*it)*(e[D]+e[X]+e[Z])+(Gt*$-nt*gt)*(e[D+1]+e[X+1]+e[Z+1])+(nt*it-_t*$)*(e[D+2]+e[X+2]+e[Z+2])>0?r.push(I,w,N):r.push(I,N,w)};function E(I,w,N,D){z(I,w,N),z(I,N,D)}for(let I=0;I<3;I++){for(let X=0;X<8;X++)H(I,X);let w=1<<I,N=1<<(I+1)%3,D=1<<(I+2)%3;for(let X of[I*8,I*8+w])E(X,X+N,X+N+D,X+D)}if(y)for(let I=0;I<8;I++){z(I,I+8,I+16);for(let w=0;w<3;w++)if(!(I&1<<w)){let N=I+8*((w+1)%3),D=I+8*((w+2)%3),X=1<<w;E(N,N+X,D+X,D)}}}function f(){let p=new De;for(let[_,x,g]of[["position",t,3],["normal",e,3],["color",n,3],["part",s,1]])p.setAttribute(_,new we(x,g));return p.setIndex(r),p.computeBoundingBox(),new Se(p,Af)}return{box:d,mesh:f}}var{cos:gs,sin:Gi,PI:rh,abs:wo,min:sh,max:Cf,floor:So,pow:Yx,hypot:nh}=Math,mx=rh*2,Ye=i=>{let t=Gi(i*27.175+9.69)*45365.234;return t-So(t)},Zx=new fo({vertexColors:!0,side:rn}),Rf=[["#0b7357","#209646","#76c72e","#c4e649"],["#073b36","#166941","#268b54","#84be42"],["#bc2b60","#ec5297","#ff9fb3","#ffe5cf"],["#921c20","#cc3620","#f3791e","#ffca39"],["#3c82b8","#43b994","#acf1de","#fffffa"],["#522075","#b71e49","#fc3e17","#ffbc40"],["#365567","#2d9c8e","#5cc994","#b8df9b"],["#18527d","#22a6a5","#7cdc99","#ffea84"]],If=[["#448e43","#a8cf4e","#e7cf87"],["#185f48","#73a443","#d6ac6a"],["#4f907b","#b7d779","#ffbcc0"],["#9d4232","#e99935","#f4c381"],["#458899","#b0dee0","#e4f5fa"],["#34203e","#742534","#ff6622"],["#225f62","#58ad85","#a7bd82"],["#08748e","#43b8b0","#ddc260"],["#283059","#484080","#f79451"],["#441d3e","#913763","#ffd45c"],["#1e2958","#365d92","#78ffe1"],["#140937","#502889","#b4c7ff"],["#100821","#2d1242","#ffab36"]];function gx(i){let t=new ln({transparent:!0,depthWrite:!1,uniforms:{viewSize:{value:1},scale:{value:1},inner:{value:0},outer:{value:1},c:{value:[]},sky:{value:new Tt},night:{value:0},time:{value:0}},vertexShader:"varying vec3 q;void main(){q=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}",fragmentShader:`uniform float viewSize,scale,inner,outer,night,time;uniform vec3 c[9],sky;varying vec3 q;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 x){vec2 f=fract(x);f=f*f*(3.-2.*f);vec2 p=floor(x);return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+1.),f.x),f.y);}
 void main(){
 vec2 pos=q.xz/scale;float r=length(pos),d=distance(q,cameraPosition)/viewSize;
 vec3 dark=c[0],light=c[1],sand=c[2];
 if(r<inner){dark=c[3];light=c[4];sand=c[5];}else if(r>outer){dark=c[6];light=c[7];sand=c[8];}
 vec2 x=floor(pos*7.)/7./(r<inner?.2:1.);
 float m=noise(x*.125)*.54+noise(x*.38)*.25+noise(x*.9)*.12+noise(x*3.6)*.09;
 float grain=noise(x*9.)*.55+noise(x*32.)*.45;
 vec3 col=mix(dark,light,smoothstep(.12,.78,m+.075*grain));
 float paths=abs(sin(.108*x.x+.033*x.y+sin(.125*x.y)*.46+noise(x*.157)*.28));
 float path=1.-smoothstep(.13,.21,paths+grain*.05);
 col=mix(col,sand,path*(.83+.16*grain));col*=.79+.3*grain+.12*noise(x*1.92);
 float leaf=noise(x*.38+time*.038)*.64+noise(x*1.11+time*.068)*.36;
 col*=.68+.37*smoothstep(.19,.55,leaf);
 if(night>.5){
 float v=max(1e-4,abs(sin(r*1.3+sin(atan(x.y,x.x+1e-5)*3.+time*.12)+m)));
 col=mix(dark,light,m*m)+sand*(.018+.38*pow(v,94.))*m;
 col+=vec3(.9,.86,1.)*pow(max(1e-4,hash(floor(pos*8.))),160.)*(1.-smoothstep(.0,32.,d));
 }
 gl_FragColor=vec4(mix(col,sky,smoothstep(13.,45.,d)*.91), (1.-smoothstep(30.,52.,d))*(1.-night*.67));
 #include <colorspace_fragment>
 }`}),e=new Se(new vi(152,152),t);e.rotation.x=-rh/2,e.renderOrder=-10,i.add(e);let n=If.map(s=>s.map(r=>new Tt(r)));return(s,r,a,o,l,c)=>{e.visible=!o&&!c,e.position.set(s.x,-a*.002,s.z),e.scale.setScalar(a);let h=t.uniforms;h.viewSize.value=a,h.scale.value=Be(r),h.inner.value=ie(r-1)/Be(r),h.outer.value=ie(r)/Be(r),h.sky.value.copy(i.fog.color),h.night.value=r>=8?1:0,h.time.value=l,h.c.value=[...n[r],...n[Cf(0,r-1)],...n[sh(r+1,12)]]}}var ih=new Map;function _x(i,t){let e=i+"/"+t;if(ih.has(e))return ih.get(e);let{box:n,mesh:s}=Qr(!1),r=Rf[i%8],a=["#526575","#778a8c","#a3b1a4","#d2dac3"],o="#ffba37",l="#cd3122",c="#153549",h="#71382a",d=u=>{u(-1),u(1)};function f(u,S,v,m){let A=m*.118;n(u,S+m*.41,v,A,m*.82,A,h);for(let C=0;C<4;C++){let R=2.4*C,U=.15*m,b=u+gs(R)*U,y=v+Gi(R)*U,L=S+m*(.46+C*.103);n((b+u)*.5,L,(y+v)*.5,A+wo(b-u),.86*A,A+wo(y-v),h);let H=A*(2.86-.23*C);n(b,L+.42*A,y,H*1.46,A*1.17,H*1.31,r[C%2]),n(b,L+1.1*A,y,H*1.21,A*.58,H*1.16,r[1+C%2]),n(b+.36*A,L+1.49*A,y,H*.85,A*.36,H*.84,r[2+C%2])}n(u,S+m*.936,v,A*3.41,A*1.32,A*3.41,r[2]),n(u,S+m,v,A*2.62,A*.79,A*2.6,r[3])}function p(u,S,v,m){n(u,S,v,m,.12,m*.77,o);for(let A=0;A<4;A++)n(u,S+.116+A*.137,v,m*(1-A*.185),.151,m*(.81-.134*A),A===3?"#38717b":c);n(u,S+.632,v,m*.61,.095,.163,o),d(A=>{n(u+A*m*.48,S+.23,v,m*.161,.129,m*.88,c),d(C=>{n(u+A*m*.552,S+.344,v+C*m*.365,m*.121,.171,.171,o),n(u+A*m*.589,S+.474,v+C*m*.365,.079,.128,.092,o)})})}function _(u,S,v,m){n(u,S,v,m*.64,m,m*.64,"#f94b22"),n(u,S,v,m*.78,m*.44,m*.78,"#ff9525"),d(A=>n(u,S+m*A*.512,v,m*.512,m*.102,m*.512,o)),n(u,S-m*.745,v,.054,m*.38,.053,x)}let x="#df2511";if(t==="gate"){d(u=>{let S=2.2*u;for(let v=0;v<3;v++)n(S,.104+v*.198,0,1.02-v*.17,.199,1.02-v*.17,a[v]);n(S,2.28,0,.445,3.62,.445,l);for(let v of[.66,1.03,3.66])n(S,v,0,.52,.104,.521,o);p(S,4.02,0,2.24),_(S-u*.617,2.69,.051,.596)}),n(0,3.486,0,6.33,.432,.372,l),n(0,3.735,0,6.53,.123,.39,o),n(0,3.53,.226,1.62,.82,.093,c);for(let u=-1;u<=1;u++)n(u*.411,3.56,.291,.22,.221,.069,o,0,.7854);p(0,4.188,0,3.51)}else if(t==="shrine"){for(let u=0;u<3;u++)n(0,.094+u*.182,0,3.66-u*.52,.185,3.66-u*.52,a[1+u]);for(let u=0;u<4;u++){let S=.52+u*1.47,v=2.22-u*.369;n(0,S+.565,0,v,1.13,v,l),d(m=>{for(let A=-1;A<=1;A++)n(A*v*.316,S+.54,v*m*.502,.158,.574,.042,"#fff8af"),n(v*m*.502,S+.54,A*v*.316,.042,.574,.158,"#fff8af")}),p(0,S+1.08,0,v*1.69)}n(0,6.93,0,.127,1.252,.127,o),n(0,7.29,0,.273,.27,.273,o)}else if(t==="forest"){f(0,0,0,4.32),f(1.67,0,.65,2.65);for(let u=0;u<6;u++){let S=gs(2.4*u)*1.158,v=Gi(2.4*u)*1.086;n(S,.356,v,1.19,.724,1.053,r[u%2]),n(S,.756,v,.93,.31,.813,r[u%2+2])}}else if(t==="chimes"){for(let u=0;u<4;u++)n(0,.163+u*.29,0,.98-u*.183,.326,.98-u*.183,a[u]);n(0,1.397,0,.581,.514,.581,"#ffe47e"),p(0,1.659,0,1.21)}else if(t==="peak")for(let u=0;u<7;u++){let S=gs(u*2.41)*u*.53,v=Gi(u*2.41)*u*.551,m=9-u;for(let A=0;A<m;A++){let C=3.77-A*.264;n(S,A+.456,v,C,1.06,C,a[A%3])}n(S,m,v,4.04-m*.264,.341,4.05-m*.264,r[1]),u%3===0&&f(S,m,v,2.43)}else if(t==="rocks")for(let u=0;u<5;u++){let S=Gi(2.4*u),v=gs(2.4*u);n(S,.351,v,.99,.662,.889,a[u%3]),n(S,.711,v,.81,.218,.754,r[1])}else if(t==="crystal")for(let u=0;u<7;u++){let S=Gi(u*2.41)*u*.231,v=gs(u*2.41)*u*.21,m=3.6-u*.419,A=i===5?"#f84719":i===4?"#5ce6f4":"#ffc667";n(S,m*.5,v,.481,m,.47,A,0,-S*.15),n(S+S*.15,m,v,.311,.417,.311,"#ffe9b8",0,-S*.15)}else for(let u=0;u<11;u++){let S=Ye(u)*.74+.166;n(Ye(u+18)*7,Ye(u+31)*5,Ye(u+66)*7,S,S,S,If[i][2],5,u*.4,u*.8)}let g=s();return ih.set(e,g),g}function xx(i){let{box:t,mesh:e}=Qr(!1),n=Rf[i],s=["#fff4da","#ffbd0a","#ff6c90","#ffedb4"];for(let r=0;r<545;r++){let a=Ye(r*7+11)*32-16,o=Ye(r*7+13)*32-16,l=Ye(r+223)*.14+.084;t(a,l*.5,o,.046,l,.051,n[r%3]),t(a+.054,l*.32,o,.057,l*.62,.054,n[2]),r%4===0&&(t(a,l,o,.162,.063,.161,s[r%7%4]),t(a,l+.051,o,.089,.062,.073,"#ffb61a"))}return e()}function Pf(i){let t=gx(i),e=[],n=[],s=[],r=document.createElement("canvas");r.width=r.height=96;let a=r.getContext("2d"),o=a.createRadialGradient(48,48,0,48,48,48);o.addColorStop(0,"#14262f99"),o.addColorStop(.44,"#1328366b"),o.addColorStop(1,"#14281300"),a.fillStyle=o,a.fillRect(0,0,96,96);let l=new Se(new vi(2,2),new Kn({map:new sr(r),transparent:!0,depthWrite:!1}));l.rotation.x=-rh/2;let c=[["forest","chimes","gate","forest","rocks"],["forest","rocks","gate","forest"],["forest","shrine","chimes","gate"],["crystal","rocks","shrine","forest"],["shrine","gate","crystal","chimes"],["crystal","gate","rocks"],["peak","forest","shrine"],["peak","rocks","crystal"]],h=-1;function d(f,p,_,x,g,u,S,v,m){if(nh(v.x-x,v.z-g)>m*60)return;let A=e[f];if((!A||A.userData.name!==p+_)&&(A&&i.remove(A),A=e[f]=_x(p,_).clone(),A.userData.name=p+_,i.add(A)),A.visible=!0,A.position.set(x,0,g),A.rotation.y=S,A.scale.setScalar(u),p<8&&_!=="peak"){s[f]||(s[f]=l.clone(),i.add(s[f]));let C=s[f],R=u*(_==="gate"?3.7:_==="chimes"?1.7:3.2);C.visible=!0,C.scale.set(R*1.23,R,1),C.position.set(x+.44*R,.006*m,g-.22*R)}}return(f,p,_,x,g,u)=>{let S=sh(f.stage,12),v=Be(S);if(t(f,S,p,x,_,g),s.forEach(C=>C.visible=!1),e.forEach(C=>C.visible=!1),n.forEach(C=>C.visible=!1),x||g)return;if(S<8){if(h!==S){n.length&&(n.forEach(R=>i.remove(R)),n[0].geometry.dispose(),n.length=0),h=S;let C=xx(S);for(let R=0;R<4;R++){let U=C.clone();n.push(U),i.add(U)}}n.forEach((C,R)=>{C.visible=!u,C.position.set((So(f.x/(32*v))+(R%2-.5))*32*v,0,(So(f.z/(32*v))+(R<2?-.5:.5))*32*v),C.scale.setScalar(v)})}if(u){for(let C=0;C<11;C++){let R=C*2.396,U=u==="old",b=U?ie(S-1)*(.53+Ye(C)*.39):v*(17+C*2),y=U?S-1:S;d(C,y,y>=8?"orbit":C%4===0?"shrine":"forest",Gi(R)*b,gs(R)*b,Be(y),R,f,p)}return}let m=0,A=10*v;for(let C=-5;C<=5;C++)for(let R=-5;R<=5;R++){let U=Math.round(f.x/A)+C,b=Math.round(f.z/A)+R,y=U*173+b*977+S*31;if(S===0&&U===0&&b===0)continue;let L=(U+Ye(y)*.64-.32)*A,H=(b+Ye(y+2)*.64-.32)*A,z=nh(L-f.x,H-f.z),E=nh(L,H);if(z>sh(42*p,39*v)||E>ie(S)||E<ie(S-1)||(U||b)&&Ye(y+151)>.56&&!(S===0&&b===-1&&wo(U)<=1))continue;let I=c[S],w=S>=8?"orbit":I[So(Ye(y+3)*I.length)];if((w==="gate"||w==="shrine")&&Ye(y+44)>.28&&(w=S===2?"forest":S%2?"rocks":"chimes"),w==="peak"&&(w="rocks"),w==="orbit"&&Ye(y+60)>.18)continue;S===0&&b===-1&&U===0&&(w="gate",L=0,H=-10*v),S===0&&b===-1&&wo(U)===1&&(w=U===1?"shrine":"forest",L=U*6.8*v);let N=(.72+Ye(y+4)*.37)*v;z<Cf(2.6*p,N*2.5)&&w!=="gate"||z<2.3*p&&w==="gate"||(L-f.x)*Gi(f.a)-(H-f.z)*gs(f.a)<0&&z<16*p||d(m++,S,w,L,H,N,w==="gate"?0:Ye(y+7)*mx,f,p)}}}var{PI:dr,cos:ti,sin:Ze,random:un,min:Lf,max:jx}=Math,Df=dr*2;function vx(i){let t=ie(i)/Be(i),e=new mi;e.scale.setScalar(Be(i));let{surface:n,mesh:s}=Mf(),r=Math.ceil(t*4);for(let o of[.05,.145,.6])n(r,6,(l,c)=>{let h=l*Df,d=t+ti(c)*.036;return[d*ti(h),o+Ze(c)*(o===.05?.06:.023),d*Ze(h)]},o===.05?"#ffaf32":"#fffaaf");for(let o=0;o<Math.floor(t*.82);o++){let l=o*Df/Math.floor(t*.82);for(let c of[.22])n(4,4,(h,d)=>[(t+.18*Ze(h*dr)*ti(d))*ti(l)-Ze(l)*.25*Ze(h*dr)*Ze(d),c+(h-.5)*.85,(t+.18*Ze(h*dr)*ti(d))*Ze(l)+ti(l)*.25*Ze(h*dr)*Ze(d)],"#ffdc55")}e.add(s(new Kn({vertexColors:!0,side:rn})));let a=new Se(new ho(t,t,.63,r,1,!0),new ln({transparent:!0,depthWrite:!1,side:rn,vertexShader:"varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 v; void main(){float x=pow(max(1e-4,abs(v.y*2.-1.)),4.);float y=pow(max(1e-4,cos(v.x*6.283185*${Math.floor(t*.82)}.)),52.);gl_FragColor=vec4(1.,.77,.28,.45*x+.18*y+.045);}`}));return a.position.y=.31,e.add(a),e}function yx(){let i=document.createElement("canvas");i.width=1024,i.height=680;let t=i.getContext("2d");if(t){t.fillStyle="#090c32",t.fillRect(0,0,1024,680);for(let e=0;e<240;e++){let n=un()*1100-38,s=380-n*.14+Ze(n*.007)*54+(un()-.5)*240,r=22+un()*145,a=t.createRadialGradient(n,s,0,n,s,r);a.addColorStop(0,n>540?"rgba(255,89,208,.09)":"rgba(60,210,255,.1)"),a.addColorStop(1,"rgba(78,44,219,0)"),t.fillStyle=a,t.fillRect(n-r,s-r,r*2,r*2)}for(let e=0;e<3200;e++){let n=un()*1024,s=un()*680,r=un()**5*1.5+.25;t.fillStyle=e%5?"#f4f6ff":"#fdd689",t.fillRect(n,s,r,r),e%65===0&&(t.fillRect(n-4,s,9,1),t.fillRect(n,s-4,1,9))}document.getElementById("stars").style.backgroundImage="url("+i.toDataURL("image/jpeg",.9)+")"}}function Mx(){let i=document.createElement("canvas");i.width=768,i.height=96;let t=i.getContext("2d");function e(n,s,r,a,o){t.globalAlpha=o;let l=[[0,1,.18],[.12,.75,.39],[.26,.47,.64],[.37,.26,1],[.74,.16,.3]];for(let[c,h,d]of l){let f=Math.round(n+c*r),p=Math.round(s-d*a),_=Math.ceil(h*r);t.fillStyle="#faffff",t.fillRect(f,p,_,s-p)}t.fillStyle="#bce6fc",t.fillRect(n,s-3,r,3),t.fillRect(n+Math.round(r*.17),s-6,Math.round(r*.41),3),t.fillStyle="#ffffff",t.fillRect(n-9,s+3,Math.round(r*.38),2)}return e(14,34,93,19,.79),e(137,66,124,28,.84),e(288,29,50,9,.68),e(372,54,86,15,.87),e(524,38,131,28,.89),e(682,69,68,13,.73),"url("+i.toDataURL()+")"}function Uf(i){i.fog=new ao(11791871,15,50),i.add(new ar(16775402,12180223,1.94));let t=new or(16773853,2.12);t.position.set(-4,8,4),i.add(t);let e=[];for(let v=0;v<13;v++){let m=vx(v);i.add(m),e.push(m)}let n=Pf(i),s=new De,r=[];for(let v=0;v<650;v++)r.push((un()-.5)*46,(un()-.5)*21,(un()-.5)*46);s.setAttribute("position",new we(r,3));let a=new Wr(s,new ir({size:.065,color:16775098,transparent:!0,opacity:.88,depthWrite:!1}));i.add(a);let o=new mi,l=[],c=[];for(let v=0;v<5500;v++){let m=un()**1.5*8,A=m*.9+v%4*dr/2+un()*.5;l.push(m*ti(A)+(un()-.5),m*Ze(A)+(un()-.5),(un()-.5)*.63),c.push(...new Tt(v%3===0?16767335:v%3===1?10874879:14520831).toArray())}let h=new De;h.setAttribute("position",new we(l,3)),h.setAttribute("color",new we(c,3)),o.add(new Wr(h,new ir({vertexColors:!0,size:.094,transparent:!0,blending:Or,depthWrite:!1}))),i.add(o);let d=new De,f=new Float32Array(420*6);d.setAttribute("position",new on(f,3));let p=new co(d,new Gr({color:16767884,transparent:!0,blending:Or,depthWrite:!1}));p.frustumCulled=!1,i.add(p);let _=document.getElementById("sky"),x=document.getElementById("stars"),g=!1;_.style.setProperty("--clouds",Mx());let u=[["#278bdd","#b9f3ff"],["#2f87c6","#c1eff0"],["#738ee7","#ffdfed"],["#e47250","#ffdfad"],["#378ee5","#c9f6ff"],["#612d77","#ffb588"],["#1588bc","#ffebba"],["#26336c","#aea3ee"]],S=-1;return(v,m,A,C,R,U,b)=>{let y=R?0:v.stage,L=[0,0,0,0,.06,.37,.04,.38,1,1,1,1,1][y];if(L>0&&!g){g=!0;try{yx()}catch{}}let H=u[Lf(y,7)];if(S!==(R?-2:y)&&(S=R?-2:y,_.classList.toggle("playfield",!R),_.style.setProperty("--zenith",H[0]),_.style.setProperty("--haze",H[1])),!R&&y<8&&_.style.setProperty("--drift",((A*2.6-Ze(C)*88)%1536).toFixed(1)+"px"),x.style.filter="hue-rotate("+[0,0,0,0,0,68,0,0,0,90,303,21,143][y]+"deg)",x.style.opacity=L*(1-U),_.style.opacity=1-L,i.fog.color.set(H[1]).lerp(new Tt(2692450),L),i.fog.near=(b?58:19)*m,i.fog.far=(b?98:57)*m,n(v,m,A,R,U,b),e.forEach((z,E)=>{let I=y-E;z.visible=!R&&I>=0&&(!b||I<y)&&!U,z.visible&&z.scale.setScalar(Be(I))}),a.position.set(v.x,v.y,v.z),a.rotation.y=A*.015,a.scale.setScalar(m),a.material.size=m*(y>4?.096:.058)*(1-U),o.visible=y>=10&&!b,p.visible=U>0&&U<1,o.visible){let z=(1+U*.45)*1.41,E=14.59*(1-U)**2,I=(1+U*.45)*.8;if(o.position.set(v.x+Ze(C)*m*(z+E),v.y+m*(I+1.2*(1-U)),v.z-ti(C)*m*(z+E)),p.visible){p.position.set(v.x+Ze(C)*m*z,v.y+I*m,v.z-ti(C)*m*z),p.rotation.y=-C,p.scale.setScalar(m),p.material.opacity=Lf(1,U*6,(1-U)*8);for(let w=0;w<420;w++)for(let N=0;N<2;N++){let D=(w*.618-A*1.04+Math.ceil(A*1.04))%1+N*.026,X=D*(1.4+w%11*.23)*(1-U),Z=9*D+2.4*A+w*5.1,nt=w*6+N*3;f[nt]=X*ti(Z),f[nt+1]=X*Ze(Z)+D*1.2*(1-U),f[nt+2]=-D*E}d.attributes.position.needsUpdate=!0}o.rotation.set(.42,-C,A*.28+U*7,"YXZ"),o.scale.setScalar(m*(1-U)),o.children[0].material.size=m*.088*(1-U)}}}var{sin:Vn,cos:Wi,abs:Xi,PI:To}=Math,Wt="#ffae23",Mi="#ffe66d",le="#fff5db",ah="#ff8e9c",bi="#17172d",_s="#fffef6",pr="#4beed5",Si="#ff4742",oh=new Map,lh={cub:["#ffb134","#b94116"],fox:["#ff7726","#983b2b"],nine:["#fff4db","#fc4578"],rabbit:["#fffaf1","#ff9eb4"],wolf:["#748ab4","#193361"],squirrel:["#e47824","#833421"],deer:["#e28b3a","#854720"],fuzhu:["#ecffff","#05b8d9"],horse:["#eeeeff","#402866"],hound:["#28439a","#17cbff"],zheng:["#f44921","#481641"],tiger:["#fff9ed","#07365d"],ape:["#fff7de","#e52e24"],dijiang:["#ff5c27","#ffd341"],kui:["#00968a","#06405b"],luwu:["#ffae27","#57243b"],kaiming:["#ef7120","#672b19"],taowu:["#944cd3","#33135e"],wing:["#fe602d","#5c0e28"],hundun:["#664085","#2e104e"],dragon:["#ec3133","#760a38"],tao:["#00566a","#042a46"],final:["#622389","#22093a"]};Object.assign(lh,{hedge:["#e7b467","#7e4439"],boar:["#8b5143","#461e2c"],bear:["#4b3447","#e58c39"],jiao:["#ffe287","#763027"],python:["#179364","#133953"],hydra:["#805ac9","#1b1954"],ying:["#19bece","#18429b"],river:["#3b94e5","#39fff0"],turtle:["#37be83","#214957"],rhino:["#80718b","#542e41"],monkey:["#f39941","#74304b"],armor:["#397dd5","#1e2161"],mastiff:["#38185e","#ffce67"],leo:["#ffcd47","#ff5226"],shell:["#f9a0ee","#943ba9"],xiezhi:["#ff5534","#612548"],tapir:["#6757d4","#331552"],crow:["#261339","#ec5621"],pegasus:["#fbf3df","#ff8847"],astraldeer:["#97e8ff","#4473ca"],bat:["#795ada","#1f1946"],void:["#211531","#de42cd"],time:["#e79547","#053f56"],qilin:["#64fedb","#167589"],mirage:["#fea4e7","#6826b9"],spider:["#6d42e2","#181533"],elephant:["#73bcf9","#17377a"],gate:["#fa7959","#611997"],phoenix:["#ff5c34","#bd2560"],maw:["#312056","#ef3983"],titan:["#6236b7","#231d44"],bifang:["#14b6ac","#2371a9"]});function xs(i,t=!1){let e=i+(t?"HD":"");if(oh.has(e))return oh.get(e).clone();let{box:n,mesh:s}=Qr(t),r=(...E)=>E.includes(i),a=E=>{E(1),E(-1)},[o,l]=lh[i]||[Wt,Si],c=r("tapir","void","maw","bat","mirage","titan")?"#fa78ff":r("ying","luwu","time","elephant","armor","qilin")?pr:Mi,h=r("deer","fuzhu","astraldeer","horse","pegasus","qilin","xiezhi"),d=r("fox","nine","hound","wolf","mastiff","jiao"),f=r("zheng","tiger","wing","kaiming","luwu","taowu","leo","ying","titan"),p=r("tao","taowu","kui","rhino","boar","bear"),_=r("ape","monkey"),x=r("rabbit","squirrel","hedge"),g=r("time","turtle","armor");function u(E,I,w=.33,N=1,D=!1,X=!1){a(Z=>{let nt=Z*w;n(nt,E,I,.185*N,.248*N,.052*N,bi,0,0,0,0,.007),n(nt-.026*N,E+.055*N,I-.032*N,.076*N,.075*N,.022*N,_s,0,0,0,0,.002),t&&n(nt+.043*N,E-.066*N,I-.031*N,.032*N,.032*N,.018*N,"#8abbe6"),D&&n(nt+Z*.103*N,E-.151*N,I,.174*N,.069*N,.028*N,ah,0,0,0,0,0),X&&n(nt,E+.134*N,I-.035*N,.259*N,.061*N,.051*N,l,0,Z*.25)})}function S(E,I,w=1){n(0,E,I,.164*w,.041*w,.033*w,bi),a(N=>n(.099*N*w,E+.043*w,I,.043*w,.092*w,.032*w,bi))}function v(E,I,w,N=.086,D=c){n(E,I,w,N*2.76,N*2.76,N,Wt,0,To/4),n(E,I,w-N*.6,N*1.76,N*1.76,N,D,0,To/4)}function m(E,I,w,N,D=0,X=16,Z=0){for(let nt=0;nt<X;nt++){let _t=2*To*nt/X;n(Z+w*Wi(_t),E+w*Vn(_t)*Wi(D),I+w*Vn(_t)*Vn(D),.103,.103,.103,N,5),t&&n(Z+w*Wi(_t+.082),E+w*Vn(_t+.082)*Wi(D),I+w*Vn(_t+.082)*Vn(D),.064,.065,.062,N,5)}}function A(E,I=0,w=1,N=!1){for(let D=0;D<5;D++){let X=E*(.51+(.17*D+.088)*w),Z=1.03+D*.146*w+I,nt=.015+.06*D;n(X,Z,nt,.297,.288,.96-D*.08,N||D%2?l:o,3,E*.18,0,.09),n(X,Z+.136,nt-.237,.292,.109,.54,N?o:Wt,3,E*.18),n(X,Z-.083,nt+.57-D*.03,.247,.161,.44,N?o:D%2?Wt:le,3),D===4&&n(X+.177*E,Z+.16,nt-.254,.233,.223,.36,c,3)}}function C(E,I,w,N,D=!1){let X=E*(I===1?.32:1.24),Z=Vn(X),nt=Wi(X);for(let _t=0;_t<5;_t++){let Gt=(_t+1)/5,$=D?.287+(_t===2?.074:0):.144;I>5&&($*=.783),n(Z*Gt*1.33,.63+nt*Gt*1.24,.64+Vn(Gt*2.12)*.49+.146*Gt,$,$+.117,$+.15,_t===4?N:I===9&&!D&&_t%2?l:w,2,-X)}}function R(E,I,w){a(N=>{w==="ram"?(n(.694*N,E,I,.36,.352,.344,Wt),n(.96*N,E+.16,I+.045,.262,.405,.288,l),n(1.07*N,E+.436,I+.136,.197,.26,.217,Wt),n(.98*N,E+.616,I+.12,.139,.161,.162,Mi)):(n(.38*N,E,I,.134,.495,.152,Wt),n(.525*N,E+.212,I,.418,.138,.157,Wt),n(.651*N,E+.371,I,.15,.387,.151,c),n(.366*N,E+.431,I,.128,.248,.151,Mi),r("fuzhu","qilin","astraldeer")&&(n(.79*N,E+.52,I,.37,.138,.142,Wt),n(.91*N,E+.639,I,.121,.243,.127,c)))})}function U(E=4,I=le){let w=x?.24:h?.19:p?.346:.27;if(E===1){n(0,.28,.05,.371,.531,.41,l),n(0,.09,-.034,.461,.18,.541,I);return}for(let N=0;N<E/2;N++)a(D=>{let X=h?.694:.49,Z=D*(g?.466:.312),nt=E===6?.42*(N-1):.463*(N*2-1),_t=D*(N%2?1:-1);n(Z,X*.59,nt,w,X*.86,w+.035,o,_t),n(Z,.116,nt-.029,w+.052,.209,w+.154,I,_t),!x&&!h&&n(Z,.259,nt,w+.038,.082,w+.082,Wt,_t)})}function b(){let E=h?1.31:_?1.26:1.014,I=g?-.897:-.632,w=x?1.201:h?1.03:p?1.422:1.298,N=x?1.023:p?1.098:1.011,D=I-.484,X=r("hound")?le:o;if(n(0,E,I,w,N,.973,X,0,0,0,0,.082),_&&n(0,E-.04,D+.01,.992,.693,.082,r("ape")?"#ffbe8e":"#ffddb3"),a(Z=>{let nt=(w*.5-.191)*Z;r("rabbit")?(n(nt*.843,E+.839,I+.089,.304,.885,.245,_s,0,-Z*.105),n(nt*.843,E+.873,I-.042,.148,.59,.049,ah,0,-Z*.105),n(nt*.843+Z*.042,E+1.287,I+.089,.226,.092,.244,_s)):d||f||h||r("squirrel")?(n(nt,E+.551,I+.079,.347,.375,.291,o),n(nt+Z*.059,E+.794,I+.079,.23,.174,.291,o),n(nt,E+.564,I-.073,.174,.219,.041,r("wolf","hound")?l:ah)):r("tao","kui")||(n(Z*w*.468,E+.404,I,.301,.281,.268,o),n(Z*w*.468,E+.404,I-.139,.143,.126,.048,l)),(d||f||r("leo","tao","titan"))&&(n(Z*(w*.5-.098),E-.238,I-.385,.353,.191,.257,le),n(Z*(w*.5-.004),E-.112,I-.37,.214,.122,.269,le))}),u(E+.047,D-(_?.057:.015),w*.276,x?1.13:1,x||h||r("nine"),p||f||r("hound","wolf")),r("tao"))n(0,E-.252,D-.035,.937,.405,.12,bi),n(0,E-.38,D-.099,.568,.124,.044,Si),a(Z=>{n(Z*.288,E-.166,D-.119,.144,.231,.095,le),n(Z*.144,E-.398,D-.114,.097,.128,.07,_s)}),R(E+.276,I,"ram"),v(0,E+.271,D-.055,.113);else if(r("boar"))n(0,E-.162,D-.076,.543,.291,.238,"#ff9392"),a(Z=>{n(Z*.124,E-.156,D-.208,.071,.115,.043,l),n(Z*.37,E-.198,D-.082,.127,.272,.119,le)});else if(r("elephant","tapir")){for(let Z=0;Z<4;Z++)n(0,E-.104-Z*.219,D-.102-.048*Z,.262-Z*.018,.263,.226,Z===3?l:o);n(.128,E-.734,D-.312,.253,.205,.208,o),a(Z=>{r("elephant")?(n(.754*Z,E+.026,I,.569,.911,.316,o),n(.793*Z,E+.023,I-.161,.288,.584,.065,l),n(Z*.325,E-.317,D-.087,.137,.355,.16,le)):v(.629*Z,E+.483,I-.145,.116)})}else x?(n(0,E-.079,D-.052,.119,.086,.079,r("rabbit")?"#ff6f85":bi),S(E-.203,D-.038,.739)):(n(0,E-.225,D-.067,h?.562:.518,.302,h?.367:.228,le),n(0,E-.12,D-(h?.253:.202),.219,.142,.081,bi),(f||r("wolf","taowu","hound"))&&a(Z=>n(.198*Z,E-.388,D-.171,.079,.139,.079,_s)));if(r("deer","astraldeer","fuzhu","qilin","jiao")&&R(E+.608,I+.13,"antler"),r("kui","taowu")&&R(E+.332,I,"ram"),r("horse","rhino","qilin","xiezhi"))for(let Z=0;Z<3;Z++)n(0,E+.475+Z*.201,I-.33-Z*.088,.231-Z*.053,.238,.226-Z*.038,Z===2?le:Wt);(f||r("nine","hound","qilin","ying","jiao"))&&(n(0,E+.331,D-.03,.451,.066,.061,l),n(0,E+.323,D-.038,.077,.278,.077,l),r("tiger")||v(0,E+.257,D-.084,.071),a(Z=>n(w*.49*Z,E+.105,I-.094,.088,.196,.115,l)))}function y(){if(n(0,1,.15,.881,.736,1.273,o),n(0,1.39,-.412,.901,.816,.81,o),n(0,1.22,-.895,.272,.157,.261,Wt),u(1.45,-.833,.261,.86),a(I=>{if(A(I,.08,1.18,r("bat")),r("bat"))n(I*.319,1.92,-.402,.193,.571,.29,o,0,-I*.16),n(I*.319,1.906,-.558,.107,.317,.053,c);else{n(I*.21,1.842,-.361,.148,.253,.234,Wt);for(let w=0;w<(r("phoenix")?4:1);w++){let N=.89+w*.149;n(I*(.18+w*.122),N,1.01,.241,.143,1.384,w%2?Wt:l,2,0,I*w*.137,-.18),n(I*(.18+w*.233),N+.122,1.67,.213,.113,.24,Mi,2)}}}),r("phoenix"))for(let I=-2;I<=2;I++)for(let w=0;w<6;w++)n(I*(.15+w*.094),1.23+.143*w-Xi(I)*.173,.58+w*.277,.223,.317,.394,w===5?Mi:I%2?Si:Wt,2);r("crow","phoenix")&&m(1.51,.29,.92,Wt,0,24);let E=r("crow")?3:r("bifang")?1:r("bat")?0:2;for(let I=0;I<E;I++){let w=(I-(E-1)*.5)*.291;n(w,.426,.112,.118,.69,.139,Wt,I%2?1:-1),n(w,.092,-.022,.18,.144,.449,l,I%2?1:-1)}}function L(){for(let I=0;I<8;I++){let w=I*.78;n(.546*Wi(w),.242,.35+.492*Vn(w),.471,.446,.485,I%2?l:o,2)}let E=r("hydra")?9:1;for(let I=0;I<E;I++){let w=(I-4)*.356,N=1.91-.13*Xi(I-4);E===1&&(w=0,N=1.377);let D=E===1?.904:.396;for(let X=0;X<5;X++)n(w*(X+1)*.2,.38+(N-.32)*X*.2,.224-X*.129,D*.58,.426,D*.586,X%2?o:l);n(w,N,-.453,D,D*.873,D*.882,o),a(X=>n(w+D*.259*X,N+.06,-.454-D*.455,D*.156,D*.181,.042,Mi)),a(X=>n(w+D*.241*X,N-D*.39,-.473-D*.329,.08,D*.24,.16,le)),n(w,N-D*.24,-.477-D*.457,D*.12,.083,D*.326,Si),r("dragon")&&(R(N+.544,-.425,"antler"),m(1,.375,1.02,Wt)),r("river")&&a(X=>n(.59*X,N+.233,-.319,.336,.317,.352,pr,0,X*.31))}}function H(){let E=h?.906:x?.566:.739,I=p?1.062:.886;if(n(0,E,.184,I,x?.641:.841,1.246,o,0,0,0,0,.071),r("dijiang","hundun")?(n(0,1.042,-.216,1.303,1.148,1.417,o),r("hundun")&&(R(1.45,-.43,"ram"),v(0,1.13,-.964,.225))):b(),U(r("kui")?1:r("dijiang")?6:4,r("ape")?Si:h?l:le),r("rabbit"))n(0,.68,.908,.34,.336,.344,_s,2,0,0,0,.053);else if(d||f||r("squirrel")){let w=r("nine","luwu")?9:r("zheng")?5:1;for(let N=0;N<w;N++)C(w===1?1:(N/(w-1)-.5)*2,w,o,r("nine")?l:le,d||r("squirrel"))}else h&&n(0,E,.81,.199,.46,.239,le,2);if(r("bear","wolf","boar","tiger","hound","leo","zheng","squirrel","fox","rhino","monkey","mastiff")&&(a(w=>{let N=(p?.711:.649)*w;for(let D=0;D<3;D++)n(N,1.27-.058*D,-.84+.18*D,.033,.237-D*.032,.099,r("bear","wolf","squirrel","monkey")?le:l);r("wolf","hound","mastiff")&&n(w*.448,1.136,.183,.163,.26,.494,l)}),r("bear","wolf","boar","rhino")&&n(0,.791,.91,.251,.212,.237,l,2)),r("bear","ape","monkey")&&a(w=>n(w*.55,1.54,-.72,.279,.264,.151,le)),r("nine")&&a(w=>n(w*.514,1.398,-.196,.274,.073,.242,l)),r("phoenix","mirage")&&m(1.28,0,1.1,Wt),f||d||h)for(let w=0;w<3;w++)n(0,E+.417,.026+w*.243,.62-w*.079,.056,.114,h?Wt:l),a(N=>n(I*.5*N,E+.149,w*.26,.052,.214,.123,h?le:l));if(r("hedge","boar","rhino","tao","kui","hundun")){let w=r("hedge")?5:r("boar")?1:3;for(let N=0;N<w;N++)for(let D=0;D<4;D++){let X=(N-(w-1)*.5)*.222;n(X,1.112,D*.233,.174,.424,.196,l,0,-X*.98,0,.26),n(X*1.174,1.324,.071+D*.233,.123,.143,.147,r("hedge")?le:Wt)}}if(r("leo","mastiff","taowu"))for(let w=0;w<12;w++){let N=2*To*w/12;n(.721*Vn(N),1.036+.593*Wi(N),-.394,.357,.36,.544,w%2?Wt:l,0,-N)}if(r("wing","ying","pegasus","mirage","dijiang")){if(a(w=>A(w,0,r("dijiang")?.68:1)),r("dijiang")&&a(w=>A(w,-.38,.76)),r("mirage"))for(let w=0;w<3;w++)m(1.135,.74,.805+w*.18,w%2?Wt:c,.68+w*.21);r("ying")&&R(1.51,-.4,"antler")}if(g){n(0,1,.28,1.35,.69,1.283,l),n(0,.82,.28,1.45,.132,1.378,Wt);for(let w=-1;w<=1;w++)for(let N=-1;N<=1;N++)n(w*.425,1.34+.11*(2-Xi(w)-Xi(N)),.28+N*.387,.404,.208,.373,(w+N)%2?o:l);if(r("time")&&(m(1.89,.31,.64,Mi,0,24),n(0,2.056,.29,.075,.376,.07,Wt),n(.141,1.89,.29,.32,.081,.077,Wt)),r("turtle"))for(let w=-1;w<=1;w++)n(w*.366,1.618,.263,.36,.613,.56,"#337a68"),n(w*.361,1.994-.082*Xi(w),.268,.368,.124,.579,"#a4e273"),w||n(0,2.133,.28,.292,.278,.378,le);r("armor")&&a(w=>{for(let N=0;N<3;N++)n(w*.723,1.364,N*.414-.16,.176,.638,.185,pr,0,-w*.41)})}if(r("kaiming"))for(let w=0;w<8;w++){let N=(w-3.5)*.532,D=1.12*Vn(N),X=1.118+.973*Wi(N);n(D,X,-.262,.431,.394,.403,o),a(Z=>{n(D+Z*.113,X+.021,-.483,.056,.086,.043,bi),n(D+Z*.136,X+.188,-.231,.108,.132,.148,l)}),n(D,X-.068,-.49,.173,.087,.09,le)}if((_||r("bear"))&&(a(w=>n(w*.514,.571,-.131,.328,.646,.37,o,-w)),r("monkey"))){n(0,1.736,-.615,1.367,.123,1.067,Wt),n(.834,1.182,-.09,.126,2.363,.119,Si,0,-.14);for(let w of[-1,1])n(.834+.145*w,1.182+1.031*w,-.09,.162,.308,.163,Wt,0,-.14)}r("astraldeer","qilin","xiezhi","fuzhu","luwu")&&(m(1.32,.32,.923,c,.27),v(0,1.48,-1.167,.094),r("fuzhu")&&a(w=>n(.24*w,2.01,-.514,.14,.713,.157,c))),r("gate","titan")&&(a(w=>{if(n(.913*w,1.168,.462,.163,2.29,.21,l),n(.912*w,2.283,.46,.27,.217,.311,Wt),r("titan"))for(let N=0;N<3;N++)n(1.06*w,.62+.54*N,.118,.926,.221,.236,N%2?l:Wt,0,w*(N-1)*.26),n(w*1.56,.62+.68*N,.118,.35,.354,.34,c)}),n(0,2.304,.454,1.86,.163,.185,Wt),v(0,2.286,.315,.159),r("titan")&&m(1.623,.654,1.24,Mi))}if(r("slime"))n(0,.68,0,1.48,1.206,1.302,"#1fdaca",4,0,0,0,.124),n(0,1.3,0,1.136,.185,.966,"#51eee2",4,0,0,0,.061),n(0,.145,0,1.658,.223,1.469,"#09afa9",4,0,0,0,.068),a(E=>{n(.189*E,1.654,.02,.453,.128,.239,E>0?"#83dc35":"#b8ec2f",4,E*.41),n(.806*E,.451,0,.236,.315,.435,"#25d4bb",4)}),n(0,1.482,0,.081,.253,.082,"#298959",4),n(-.372,1.131,-.666,.282,.096,.05,"#c6fffb",4),n(-.541,1.016,-.666,.092,.119,.05,"#c6fffb",4),u(.773,-.669,.364,1.12,!0),S(.501,-.676);else if(r("bifang","crow","phoenix","bat"))y();else if(r("hydra","python","river","dragon"))L();else if(r("shell")){n(0,.214,0,1.74,.241,1.23,l),n(0,.344,0,1.482,.151,1.021,le);for(let E=-3;E<=3;E++)n(E*.234,1.052-.061*Xi(E),.47,.27,1.416-.138*Xi(E),.33,E%2?o:l,0,-E*.1);n(0,.787,-.19,.726,.689,.678,_s),u(.842,-.548,.164,.537,!0)}else if(r("void","maw"))n(0,1,0,1.623,1.609,1.321,o),n(0,1,-.52,1.391,1.372,.442,l),n(0,1,-.76,1.161,1.145,.117,bi),r("maw")?a(E=>{for(let I=-2;I<=2;I++)n(I*.211,1+E*.519,-.841,.139,.294,.146,le),n(E*.531,1+I*.201,-.841,.296,.126,.146,le)}):(m(1,0,1.356,c,1.13,36),m(1,0,1.478,Wt,1.13,36));else if(r("spider"))n(0,1,.288,1.056,1.01,1.126,o),n(0,.814,-.542,.96,.801,.777,l),a(E=>{for(let I=0;I<4;I++)n(E*(.091+I*.104),.996-I*.058,-.951,.079,.113,.087,c),n(E*.823,1.09,-.66+I*.451,1.066,.166,.156,o,0,E*.258),n(E*1.361,.646,-.66+I*.451,.169,1.319,.15,l,E*(I%2?1:-1),E*.222),n(E*1.201,1.217,-.66+I*.451,.204,.204,.204,Wt)}),v(0,1.369,-.272,.146);else if(lh[i])H();else if(r("fruit","nut"))n(0,.513,0,.913,.973,.877,r("fruit")?Si:"#a45720"),n(0,.913,0,1.061,.243,1.017,r("fruit")?"#f98023":"#633312"),n(0,1.152,0,.117,.362,.12,"#835624"),n(.197,1.193,0,.41,.142,.182,"#a8e633",0,.316);else if(r("bone"))n(0,.256,0,1.435,.28,.28,le),a(E=>n(.625*E,.318,0,.303,.562,.521,le));else if(r("rock","isle","ruby","jade","ridge"))for(let E=-1;E<=1;E++){let I=1.53-Xi(E)*.667;n(E*.489,I*.5,0,.521,I,.775,r("ruby")?Si:r("jade")?pr:"#756877"),n(E*.49,I,0,.526,.171,.818,r("ridge","isle")?"#68c154":le)}else n(0,.731,0,1.039,1.073,1.032,r("sun")?Wt:r("well")?bi:r("planet")?"#25bfff":Mi,5),n(0,.726,0,1.084,.252,1.089,r("planet")?pr:r("sun")?Si:Wt,5),m(.738,0,1.013,r("star","mist")?pr:le,1.28,t?24:10);let z=s();return oh.set(e,z),z.clone()}var{sin:ei,cos:Mn,hypot:Nf,atan2:uh,abs:mr,max:yn,min:gr,random:ta,PI:qi}=Math,wi=(i,t,e)=>gr(e,yn(i,t)),Zi=(i,t)=>uh(ei(t-i),Mn(t-i)),Hn=i=>Nf(i.x,i.z),fn=i=>uh(i.x,-i.z),Pe=(i,t)=>Nf(i.x-t.x,i.z-t.z),na=(i,t)=>uh(t.x-i.x,i.z-t.z),ea=(i,t,e)=>({x:i.x+ei(t)*e,z:i.z-Mn(t)*e}),Yi=(i,t)=>Zi(i.a,na(i,t)),ch={bear:9,fuzhu:8,nine:12,bifang:9,tiger:10,kui:8,kaiming:6,hundun:10,wing:8,tao:7,python:5,hydra:6,ying:12,dragon:18,rhino:10,monkey:8,leo:9,shell:12,crow:8,pegasus:10,astraldeer:6,void:9,time:20,qilin:5,mirage:10,spider:7,elephant:10,gate:6,phoenix:8,maw:6,titan:12},hh=i=>i==="dijiang"?3:i==="mastiff"?5:1,Eo=class i{constructor(t,e=()=>{},n=null){this.p=t,this.emit=e,this.gate=n,this.zone=t.stage,this.bank=0,this.back=0,this.manual=0,this.target=null,this.bump=0,this.stun=0,this.flash=0,this.tag=0,this.trail=0,this.swarm=Array.from({length:106},(s,r)=>({id:r})),this.keepOutside(),this.resetTalent(),this.populate()}resetTalent(){let t=this.type=cn(this.p).type;this.cool=0,this.stocks=hh(t),this.timer=ch[t]||0,this.buff=this.freeze=this.guard=this.chain=this.lockTime=this.haste=this.dashing=this.lastHit=0,this.extra=0}keepOutside(){let t=this.p,e=ie(t.stage-1);if(!e||Hn(t)>=e)return;let n=Hn(t)?fn(t):t.a;Object.assign(t,ea({x:0,z:0},n,e*1.001)),Mn(t.a-n)<0&&(t.a=n),this.target=null}populate(){if(this.swarm.forEach(t=>this.spawn(t,!0)),this.zone===this.p.stage&&this.zone&&!hn(this.p)&&this.seedTrail(this.p.a),!this.p.stage&&!this.p.count)for(let t=0;t<3;t++)this.place(this.swarm[t],oe[0],5.6+3.2*t,(t%2?1:-1)*t*1.23)}place(t,e,n,s,r=this.p.a){let a=this.p,o=Qe(a);this.assign(t,e,a.x+o*(n*ei(r)+s*Mn(r)),a.z+o*(-n*Mn(r)+s*ei(r)),r+qi+.09*s)}assign(t,e,n,s,r){Object.assign(t,{info:e,i:e.i,k:e.k,s:e.s,x:n,z:s,y:0,a:r,dead:0,hold:0,pull:0,run:0,charge:0,rest:0})}get slots(){return this.p.stage>=8?106:40}spawn(t,e=!1){let n=this.p,s=Qe(n),r=n.stage,a=Be(r),o=hn(n);if(t.id>=this.slots){t.sleep=!0;return}t.sleep=!1;let l=t.id===6?4:t.id===7?3:t.id===8?2:t.id===9?1:t.id%6===1?gr(3,o+1):t.id%4===1?yn(1,o-1):t.id%4===3?gr(3,o):gr(2,o);!r&&!n.count&&(l=t.id%13===4?2:t.id%4===1?1:0);let c=oe[r*5+l];if(r>=6&&t.id%7===4&&(c=Qc[r]),r>=8&&t.id>=24){let f=Math.min(3,Math.max(0,o-1)),p=r*5+f,_=[["\u9668\u77F3","\u661F\u6838","\u536B\u661F","\u6052\u661F"],["\u661F\u5C18","\u5F57\u6838","\u53CC\u661F","\u6052\u661F"],["\u661F\u4E91\u4E1D","\u661F\u6838","\u6052\u661F\u7FA4","\u661F\u4E91"],["\u661F\u56E2\u4F59\u8F89","\u661F\u56E2","\u65CB\u81C2","\u661F\u7CFB"],["\u661F\u7CFB\u788E\u5149","\u661F\u56E2","\u661F\u7CFB","\u661F\u7CFB\u56E2"]];c={...Qc[r],k:f,s:a*[.32,.5,.8,1.2][f],mass:oe[p].mass*.25,metres:oe[p].metres,type:["rock","spark","planet","swirl"][f],name:_[r-8][f]},r===9&&f===3&&(c.type="sun")}r&&(t.id>=30&&t.id<34||o===0&&t.id>=34&&t.id<40)?c=hr[r][(t.id-30)%4]:c.live&&t.id>=10&&t.id<24&&t.id%5===0&&o>=1&&(c=wf(c,t.id===20));let h,d;for(let f=0;f<14;f++){let p=n.a+(ta()-.5)*(t.id%3===0?2.35:6.28),_=(e?10:13)+ta()*19;if(h=ea(n,p,yn(s*_,c.s*4)),d=Hn(h),d>ie(r-1)+.15*a&&d<ie(r)-.2*a)break}if(d>ie(r)-.2*a||d<ie(r-1)+.15*a){let f=fn(n)+(ta()-.5)*1.32;h=ea({x:0,z:0},f,wi(Hn(n)+(ta()-.5)*20*s,ie(r-1)+a,ie(r)-a))}this.assign(t,c,h.x,h.z,ta()*qi*2)}seedTrail(t){let e=this.p.stage;[[2,4,-1.42],[3,5.35,1.8],[0,2.8,.6],[1,3.52,-.44],[2,8,.21],[3,10,-1.7],[0,7,2],[1,8.3,-2.9]].forEach(([s,r,a],o)=>this.place(this.swarm[30+o],hr[e][s],r,a,t))}arrange(t=!1){let e=this.p,n=e.stage,s=fn(e),r=(a,o,l,c,h=n)=>this.place(this.swarm[a],oe[h*5+o],l,c,s);r(0,1,3.42,-4.79),r(1,2,6.7,6.35),r(2,4,16.85,.12),r(3,3,11,-11);for(let a=4;a<15;a++)r(a,1+a%2,18+a%4*3,(a%2?1:-1)*(6+a%7*1.4));if(t)for(let a=15;a<30;a++){let o=a*2.4,l=1.3+a%5*1.04;r(a,a%3+1,-7.2+l*Mn(o),l*ei(o),n-1)}t&&r(15,4,-2.75,-.9,n-1),this.seedTrail(s),r(38,0,6.8,-.76),r(39,0,9.8,.78)}snapshot(){let t=this.p.arrivals[this.p.arrivals.length-1];if(!t)return null;let e={...this.p,...t,mass:0},n=Object.create(i.prototype);return n.p=e,n.swarm=Array.from({length:40},(s,r)=>({id:r})),n.arrange(!0),{p:e,swarm:n.swarm}}lock(t){this.stun||!t||t.dead||t.sleep||!Qn(this.p,t)||(t!==this.target&&(this.lockTime=0,this.type==="mastiff"&&(this.extra=1)),this.target=t,this.back=0)}dash(){let t=this.type;return t==="mastiff"&&this.extra===2&&this.stocks<5||this.stun||ze(this.p)||this.p.pending.length||!this.stocks&&!(t==="time"&&this.freeze>0)||this.dashing>.01?!1:(t==="time"&&this.freeze>0||(this.stocks--,this.cool||(this.cool=t==="rabbit"?2.72:3.2)),t==="mastiff"&&(this.extra=2),this.dashing=.72*(t==="taowu"?2.2:t==="bat"?5:1),this.trail=t==="river"?18:0,this.emit("dash"),!0)}effect(){this.emit("talent",this.type)}take(t,e=1){let n=this.p,s=this.type,r=Jr(t);if(this.stun||t.sleep||t.dead||!Qn(n,t)||Ue(n))return!1;this.target===t&&(this.target=null),t.dead=.38;let a=1;n.count++,n.talentCount++,s==="squirrel"&&n.talentCount%10===0&&(a++,this.effect()),s==="jiao"&&r.live&&Mn(t.a-na(n,t))>.2&&(a+=.6,this.effect()),s==="turtle"&&r.land&&(a+=1.5,this.effect()),s==="tapir"&&this.guard<=0&&(a+=3,this.guard=3,this.effect()),s==="hound"&&r.live&&!t.hold&&!this.freeze&&this.guard<=0&&(this.guard=5,this.cool=0,this.stocks=1,this.effect()),s==="horse"&&this.dashing>0&&r.live&&(this.buff=4,this.effect()),s==="xiezhi"&&r.type==="sun"&&(this.buff=8,this.effect()),s==="ape"&&(this.chain=this.lastHit>0?this.chain+1:1,this.lastHit=3.5,this.chain===3&&(this.chain=0,this.buff=6,this.effect()));let o=th(n,r.mass*jr(n)*e,a);return this.bites++,this.gained+=o,this.last=r,r.live&&!n.choices[r.id]&&!n.pending.includes(r.id)&&n.pending.push(r.id),!0}nearby(t=24){let e=this.p,n=Qe(e);return this.swarm.filter(s=>!s.sleep&&!s.dead&&Qn(e,s)&&Pe(e,s)<t*n).sort((s,r)=>Pe(e,s)-Pe(e,r))}power(){if(this.stun)return!1;let t=this.p,e=this.type,n=Qe(t),s=this.nearby(60),r=(d,f)=>s.filter(p=>Pe(t,p)<d*n).slice(0,f),a=d=>d.forEach(f=>this.take(f)),o=(d,f)=>d.forEach(p=>p.pull=f),l=(d,f)=>this.swarm.filter(p=>!p.dead&&!p.sleep&&p.info.live&&Pe(p,t)<10*n).sort((p,_)=>Pe(t,p)-Pe(t,_)).slice(0,d).forEach(p=>p.hold=f),c=(d,f)=>{let p={x:t.x,z:t.z},_=ea(t,t.a,n*d);this.collide(_)||(t.x=p.x,t.z=p.z,a(s.filter(x=>Mn(Yi(t,x))>0&&mr(ei(Yi(t,x))*Pe(t,x))<2.1*n&&Pe(t,x)<d*n).slice(0,f)),t.x=_.x,t.z=_.z,this.flash=.48)},h=(d,f)=>{let p=Array(d).fill(0);for(let _ of s){let x=Math.floor((Yi(t,_)+qi)*d/(2*qi))%d;p[x]++<f&&this.take(_)}};switch(e){case"bear":l(106,2);break;case"fuzhu":o(r(18,4),1.8);break;case"nine":o(r(22,6),5);break;case"bifang":l(6,3);break;case"tiger":l(8,4);break;case"kui":l(10,3);break;case"kaiming":a(r(25,106).filter(d=>d.s<n).slice(0,4));break;case"hundun":this.buff=5;break;case"wing":c(10,12);break;case"tao":a(r(10,15));break;case"python":if(this.target)this.target.pull=3;else return!1;break;case"hydra":h(9,1);break;case"ying":this.buff=8;break;case"dragon":this.freeze=8;break;case"rhino":{let d=s.find(f=>f.info.land);if(!d)return!1;this.emit("split",d),this.take(d,1.6);break}case"monkey":a(r(20,3));break;case"leo":a(r(18,20));break;case"shell":a(s.filter(d=>d.i===this.zone).slice(0,30));break;case"crow":a(r(21,24));break;case"pegasus":c(50,35);break;case"astraldeer":o(r(25,25),4);break;case"void":o(r(24,40),4);break;case"time":this.freeze=12;break;case"qilin":if(!this.target||Pe(t,this.target)>60*n||this.collide(this.target))return!1;this.take(this.target),this.flash=.4;break;case"mirage":this.emit("clones",this.type),h(9,4);break;case"spider":h(8,6);break;case"elephant":o(r(32,60),5);break;case"gate":a(r(40,45));break;case"phoenix":c(80,70);break;case"maw":a(r(40,80));break;case"titan":o(s.filter(d=>mr(Yi(t,d))<1.28).slice(0,100),5);break;default:return!1}return this.effect(),!0}bumpInto(t){let e=this.type;if(this.bump>0||e==="taowu"||this.buff&&(e==="hundun"||e==="ying"))return;if(e==="hedge"&&!this.guard){this.guard=12,this.effect(),this.bump=1;return}let n=this.p,s=Qe(n),r=Pe(n,t),a=wi(1.9+(.76*(s+t.s)-r)/s,1.9,4.5)*s;this.pushX=a*(r?(n.x-t.x)/r:-ei(n.a)),this.pushZ=a*(r?(n.z-t.z)/r:Mn(n.a)),this.bump=1.85,this.stun=1,this.target=null,this.dashing=this.trail=this.haste=this.bank=this.lockTime=0,this.emit("bump",t)}collide(t=this.p){let e=this.p,n=Qe(e),s=t.x-e.x,r=t.z-e.z,a=1/0,o;if(!this.bump)for(let l of this.swarm){if(l.dead||l.sleep||!l.info.live||Qn(e,l))continue;let c=e.x-l.x,h=e.z-l.z,d=.7*(n+l.s),f=s*s+r*r,p=c*s+h*r,_=c*c+h*h-d*d;if(_>0&&(!f||p>=0||p*p<f*_))continue;let x=_<=0?0:_/(-p+Math.sqrt(yn(0,p*p-f*_)));x<=1&&x<a&&(a=x,o=l)}return o&&(e.x+=s*a,e.z+=r*a,this.bumpInto(o)),this.stun||(e.x=t.x,e.z=t.z),!!this.stun}recoil(t){let e=this.stun;this.stun=yn(0,e-t),this.stun<1e-8&&(this.stun=0);let n=l=>yn(0,(l-.72)/.28)**2,s=n(e)-n(this.stun),r=this.p;r.x+=this.pushX*s,r.z+=this.pushZ*s;let a=Hn(r),o=ie(r.stage)-.01*Qe(r);a>o&&(r.x*=o/a,r.z*=o/a),this.keepOutside(),!this.stun&&r.auto&&(r.a+=qi*.55)}advance(t=ie(this.p.stage),e=Hn(this.p)||1){let n=this.p;n.x*=t*1.001/e,n.z*=t*1.001/e,n.stage++,n.mass=0,this.zone=n.stage,n.a=fn(n),n.arrivals.push({stage:n.stage,x:n.x,z:n.z,a:n.a,form:n.form}),this.dashing=0,this.target=null,this.populate(),this.arrange(),this.bites&&this.emit("eat",this),this.emit("arrival",n.stage)}tick(t,e={}){var S,v;let n=this.p,s=Qe(n),r=this.type;if(ze(n)||n.pending.length)return;this.bites=this.gained=0;let a=Ue(n),o=n.auto&&!this.manual;n.time+=t,bo(n,t);for(let m of["bump","flash","back","manual","guard","lastHit","buff","freeze","dashing","timer"])this[m]=yn(0,this[m]-t);this.cool>0&&(this.cool-=t)<=0&&(this.stocks=gr(this.stocks+1,hh(r)),this.cool=this.stocks<hh(r)?r==="rabbit"?2.72:3.2:0);let l=e.turn||e.speed;l&&(this.target=null,this.manual=1.45),Ue(n)&&(this.target=null),((S=this.target)!=null&&S.dead||(v=this.target)!=null&&v.sleep)&&(this.target=null);let c=1/0,h=null,d=1;for(let m of this.swarm){if(m.sleep)continue;if(m.dead>0){m.dead=yn(0,m.dead-t),m.dead||this.spawn(m);continue}let A=Pe(n,m),C=Qn(n,m),R=m.info;if(this.target!==m&&(A>yn(s*34,m.s*5.5)||!m.k&&m.i&&hn(n)>0&&m.i===n.stage&&!R.land&&!R.live||m.i!==n.stage)){this.spawn(m);continue}if(m.hold=yn(0,m.hold-t),m.pull=yn(0,m.pull-t),m.rest=yn(0,m.rest-t),m.pull){let b=gr(1,t*4.6);m.x+=(n.x-m.x)*b,m.z+=(n.z-m.z)*b}else if(!this.freeze&&!m.hold&&R.live){let b=Be(m.i),y=Hn(m),L=A<4.6*s*(r==="fox"?.75:1),H=na(n,m),z=.29*m.s;if(y>ie(m.i)-.4*b||m.i&&y<ie(m.i-1)+.4*b?m.a=fn(m)+(y>ie(m.i)-.4*b?qi:0):C&&L?(m.a+=wi(Zi(m.a,H),-3*t,3*t),z=1.88*m.s*(r==="luwu"?.3:1)):!C&&A<5*m.s&&m.k>=2&&!m.rest?(m.a+=wi(Zi(m.a,H+qi),-2*t,2*t),m.charge+=t,m.charge>.94&&(z=2.15*m.s),m.charge>1.72&&(m.rest=4,m.charge=0)):(m.a+=.51*t*ei(n.time+m.id),m.charge=0),m.x+=ei(m.a)*z*t,m.z-=Mn(m.a)*z*t,R.type==="ape"&&m.charge>.98)for(let E of this.swarm)E!==m&&!E.sleep&&E.info.live&&Pe(m,E)<m.s*1.7&&(E.a=na(m,E),E.x+=ei(E.a)*t*m.s,E.z-=Mn(E.a)*t*m.s)}if(R.type==="well"&&A<m.s*2.2&&r!=="bat"&&(d=.62),Ue(n)||!C||m.i!==n.stage||this.zone!==n.stage)continue;let U=(!hn(n)&&n.stage&&R.variant?-36:0)+A/s+mr(Yi(n,m))**1.5*2.6-(R.live&&!n.choices[R.id]?22:0)-m.k*2.2+(m.id>=24&&R.land?10:0);U<c&&(c=U,h=m)}if(this.stun){this.recoil(t);return}if(this.collide())return;if(this.zone===n.stage&&hn(n)>0&&!Ue(n)){let m=hn(n),A=oe[n.stage*5+m];if(!n.choices[A.id]&&!this.swarm.some(C=>!C.sleep&&!C.dead&&C.info===A&&Pe(C,n)<s*22)){let C=this.swarm.find(R=>R.id>=12&&!R.dead&&!R.sleep&&R!==this.target);C&&(this.place(C,A,10,-2.65),h=C)}}if(!Ue(n)&&this.zone===n.stage&&!h){let m=this.swarm.find(A=>!A.dead&&!A.sleep&&A.id>10);m&&(this.place(m,n.stage&&!hn(n)?hr[n.stage][2]:oe[n.stage*5+hn(n)],7,1),h=m)}o&&!l&&!this.target&&h&&this.lock(h);let f=wi(e.turn||0,-1,1)*2.28,p=e.speed||1;if(this.target&&(this.lockTime+=t),this.back>0)p=-.84;else if(this.target||o&&!l){let m=Zi(n.a,this.target?na(n,this.target):fn(n));f=wi(m*5,-3.6,3.6),p=yn(.12,Mn(m))}else!l&&h&&c<6&&mr(Yi(n,h))<.38&&(f=3*Yi(n,h));this.haste=mr(f)<.12?this.haste+t:0,o&&!l&&this.target&&Pe(n,this.target)>18*s&&mr(f)<.24&&this.stocks&&!this.dashing&&this.dash();let _=r==="deer"&&this.haste>=2?1.25:r==="wolf"&&this.target&&this.lockTime>=2?1.45:r==="ape"&&this.buff?1.65:r==="ying"&&this.buff?2.5:r==="dragon"&&this.freeze?2:1,x=t*s*3.45*p*(1+n.levels[2]*.05)*_*(this.dashing?2.24:1)*d;if(this.bank=f,n.a+=f*t,this.collide(ea(n,n.a,x))||(!Ue(n)&&ch[r]&&!this.timer&&this.power()&&(this.timer=ch[r]),this.stun))return;let g=Hn(n),u=ie(n.stage);if(g>=u){if(Ue(n)&&n.stage<12&&!n.pending.length){if(this.gate&&this.gate(n.stage+1)){n.x*=(u-.07*s)/g,n.z*=(u-.07*s)/g,this.dashing=0,this.target=null,this.emit("gate",n.stage+1);return}this.advance(u,g);return}n.x*=(u-.07*s)/g,n.z*=(u-.07*s)/g,!Ue(n)&&!this.target&&!l&&(n.a=fn(n)+qi*.75,o||this.emit("edge"))}if(this.keepOutside(),!Ue(n)){let m=(1+n.levels[1]*.08)*(r==="armor"?2.2:r==="luwu"?1.45:r==="horse"&&this.buff?1.55:r==="hundun"&&this.buff?2:r==="xiezhi"&&this.buff?3:1);for(let A of this.swarm){if(A.dead||A.sleep||!Qn(n,A))continue;let C=Pe(n,A);if(A.s<s*.25&&C<2.8*s*m&&(A.pull=.7),this.trail&&this.dashing&&A.info.land&&C<4*s&&this.take(A)){this.trail--,this.effect();continue}C>(s*.78+A.s*.44)*m+(Mn(Yi(n,A))>.53?.94:.16)*s||this.take(A)&&(r==="boar"&&this.dashing||r==="zheng"&&n.talentCount%5===0)&&(this.effect(),this.nearby(7).slice(0,2).forEach(R=>this.take(R)))}}this.bites&&this.emit("eat",this),!a&&Ue(n)&&this.emit("grow"),n.pending.length&&this.emit("choice")}};var{PI:tn,min:Je,max:Ve,cos:$e,sin:me,hypot:bh,abs:_r,round:_v}=Math,It=i=>document.getElementById(i),zt=(i,t)=>{let e=It(i);e&&(e.hidden=!t)},ye=(i,t)=>{let e=It(i);e&&e.innerHTML!==t&&(e.innerHTML=t)},Ke=It("game");function Uo(i){zt("load",!0),ye("load","<div>"+i+'</div><button class="gold" onclick="location.reload()">\u91CD\u65B0\u52A0\u8F7D</button>')}function bx(i){let t=[{antialias:!0,alpha:!0,powerPreference:"high-performance"},{antialias:!1,alpha:!0,powerPreference:"default"},{antialias:!1,alpha:!1,powerPreference:"default"}];for(let e of t.slice(qn.level?1:0))try{let n=i.getContext("webgl2",e);if(n)return{gl:n,opts:e}}catch{}return null}var la=bx(Ke);if(!la)throw Uo("\u5F53\u524D\u8BBE\u5907\u6682\u4E0D\u652F\u6301 WebGL 2\uFF0C\u8BF7\u5F00\u542F\u786C\u4EF6\u52A0\u901F\u6216\u5347\u7EA7 B \u7AD9 App \u540E\u91CD\u8BD5"),Error("WebGL 2 unavailable");var Sx=la.gl,Gf=!la.opts.alpha,Cn,pn,Qt,Sh,bs,K,ve;try{Cn=new ro({canvas:Ke,context:Sx,antialias:la.opts.antialias,alpha:la.opts.alpha}),Gf&&Cn.setClearColor(2591709,1),pn=new Hr,Qt=new Xe(50,1,.04,120),Sh=Uf(pn),bs=It("labels"),K=bs.getContext("2d"),ve=It("map").getContext("2d")}catch(i){throw Uo("\u753B\u9762\u521D\u59CB\u5316\u5931\u8D25\uFF0C\u8BF7\u70B9\u51FB\u91CD\u65B0\u52A0\u8F7D"),i}var Wf="shanhai.devour.slime.1",Ct={run:null,best:0,top:0,book:[],wins:0,sound:!0};function wx(i){if(!i||typeof i!="object"||!Number.isFinite(i.stage)||i.stage<0||i.stage>12||!Number.isFinite(i.mass)||i.mass<0||!Number.isFinite(i.x)||!Number.isFinite(i.z)||!Number.isFinite(i.a)||i.form!==-1&&!oe[i.form])return null;let e={...Kr(),...i};return Array.isArray(e.history)||(e.history=[]),Array.isArray(e.pending)||(e.pending=[]),(!Array.isArray(e.levels)||e.levels.length<4)&&(e.levels=[0,0,0,0]),Array.isArray(e.arrivals)||(e.arrivals=[]),(!e.choices||typeof e.choices!="object")&&(e.choices={}),Number.isFinite(e.at)||(e.at=Date.now()),e}try{let i=JSON.parse(localStorage.getItem(Wf)||"{}");i&&typeof i=="object"&&Object.assign(Ct,i),Ct.run=wx(Ct.run),Array.isArray(Ct.book)||(Ct.book=[]),Number.isFinite(Ct.best)||(Ct.best=0),Number.isFinite(Ct.top)||(Ct.top=0),Number.isFinite(Ct.wins)||(Ct.wins=0)}catch{Ct.run=null}var Vt=844,Ht=390,dh=0,ph=0,Ss=!1,ke=0,V=Kr(),St,ae="home",Fe=!1,dn,Ff=-1,An=0,vs=1,Xf=0,Ce=0,As=0,Cs=0,ii=0,se=null,Gn={},Tx=[],sa=[],ys=[],Of=-1,Bf=0,mh=!1;function Ne(){ae==="play"&&(V.at=Date.now(),Ct.run=V);try{return localStorage.setItem(Wf,JSON.stringify(Ct)),!0}catch{return mh||Rn("\u65E0\u6CD5\u5199\u5165\u5B58\u6863\uFF0C\u672C\u6B21\u4EC5\u4FDD\u7559\u5728\u9875\u9762\u4E2D"),mh=!0,!1}}var Ro=!1,ws=i=>Ro?i.clientY:i.clientX,wh=i=>Ro?innerWidth-i.clientX:i.clientY;function qf(){var e,n;let i=Math.round(((e=window.visualViewport)==null?void 0:e.width)||innerWidth||document.documentElement.clientWidth||0),t=Math.round(((n=window.visualViewport)==null?void 0:n.height)||innerHeight||document.documentElement.clientHeight||0);return[i,t]}function Wn(){let[i,t]=qf();if(i<16||t<16){Ss=!1;return}let e=Math.max(1,devicePixelRatio||1);if(Ss&&dh===i&&ph===t&&Bf===e&&Of===qn.level)return;Of=qn.level,Bf=e,dh=i,ph=t,Ss=!0,Ro=t>i,Vt=Math.max(i,t),Ht=Math.min(i,t),document.body.classList.toggle("turned",Ro),document.body.style.width=Vt+"px",document.body.style.height=Ht+"px",se=null;let n=[23e5,75e4,36e4][qn.level],s=Je(e,[2,1.25,.85][qn.level],Math.sqrt(n/(Vt*Ht)));Cn.setPixelRatio(s),Cn.setSize(Vt,Ht,!1),Qt.aspect=Vt/Ht,bs.width=Math.max(1,Math.round(Vt*s)),bs.height=Math.max(1,Math.round(Ht*s)),K.setTransform(bs.width/Vt,0,0,bs.height/Ht,0,0)}function No(){Wn(),setTimeout(Wn,120),setTimeout(Wn,400)}Wn();window.addEventListener("resize",Wn);window.addEventListener("orientationchange",No);var Vf;(Vf=window.visualViewport)==null||Vf.addEventListener("resize",Wn);if(typeof ResizeObserver=="function")try{new ResizeObserver(Wn).observe(document.documentElement)}catch{}Ct.music===void 0&&(Ct.music=Ct.sound);var Ti=Hh(Ct,()=>({stage:ae==="home"?0:V.stage,quiet:Fe||ae==="win"})),{unlock:Fo,tone:$i}=Ti,Oo=()=>document.fullscreenElement||document.webkitFullscreenElement,ni=null,yr=!1,xr=!1,Ao=0,gh=0,Yf=!0;function Mr(){return yr||Oo()}function Zf(i){var e;if(!i)return;gh++,yr=i.orientation==="landscape"&&i.immersive===!0;let t=["top","right","bottom","left"];for(let n of t){let s=(e=i.safeArea)==null?void 0:e[n];Number.isFinite(s)&&document.documentElement.style.setProperty("--toy-"+n,Math.max(0,s)+"px")}Bo(),No()}async function _h(){var t;let i=gh;try{let e=await((t=ni==null?void 0:ni.getContainerState)==null?void 0:t.call(ni));gh===i&&Zf(e)}catch{}}async function Th(i,t){if(xr||i===yr)return;xr=!0;let e=++Ao,n=setTimeout(()=>{e===Ao&&(xr=!1,t&&i!==yr&&Rn("\u672A\u6536\u5230\u5C4F\u5E55\u5207\u6362\u786E\u8BA4\uFF0C\u8BF7\u68C0\u67E5 B \u7AD9\u7248\u672C\u540E\u91CD\u8BD5",2))},2800);try{await ni.setContainerMode({orientation:i?"landscape":"portrait",immersive:i}),await _h(),e===Ao&&yr===i&&(clearTimeout(n),xr=!1)}catch{if(e!==Ao)return;clearTimeout(n),xr=!1,t&&Rn("\u6C89\u6D78\u6A21\u5F0F\u672A\u5F00\u542F\uFF0C\u8BF7\u4F7F\u7528\u65B0\u7248 B \u7AD9 App",2)}}async function Jf(){var t,e;let i=window.toy||((t=window.Toy)==null?void 0:t.toy);if(!(!i||ni)){try{if(!i.setContainerMode||i.isSupport&&!await i.isSupport("setContainerMode"))return}catch{return}ni=i;try{(e=i.onContainerChange)==null||e.call(i,Zf)}catch{}_h(),Yf&&!Oo()&&Th(!0,!1),document.addEventListener("visibilitychange",()=>{document.hidden||_h()})}}function Bo(){let i=Mr()?"\u9000\u51FA\u5168\u5C4F":"\u5168\u5C4F";It("full").setAttribute("aria-label",i),It("full").title=i,ye("full",'<svg viewBox="0 0 24 24"><path d="'+(Mr()?"M9 3V9H3M15 3V9H21M3 15H9V21M21 15H15V21":"M9 4H4V9M15 4H20V9M4 15V20H9M20 15V20H15")+'"/></svg>')}async function $f(){var i;try{Mr()&&((i=Ji.orientation)!=null&&i.lock)&&await Ji.orientation.lock("landscape")}catch{}}async function Kf(i=!1){if(ni&&!Oo())return Th(!0,i);let t=document.documentElement;try{if(!Mr()){let e=t.requestFullscreen||t.webkitRequestFullscreen;if(!e)throw Error();await e.call(t)}await $f()}catch{i&&Rn(It("toySdk")?"\u8BF7\u5728 B \u7AD9 9.9.0 \u53CA\u4EE5\u4E0A\u7248\u672C\u4E2D\u5F00\u542F\u6C89\u6D78\u6A21\u5F0F":"\u6D4F\u89C8\u5668\u672A\u5141\u8BB8\u5168\u5C4F",2)}Bo()}function jf(){var i,t;if(Bo(),Mr())$f();else try{(t=(i=Ji.orientation)==null?void 0:i.unlock)==null||t.call(i)}catch{}Wn()}document.addEventListener("fullscreenchange",jf);document.addEventListener("webkitfullscreenchange",jf);It("full").onclick=async()=>{if(Yf=!1,ni&&!Oo())return xr=!1,Th(!yr,!0);if(!Mr())return Kf(!0);try{await(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}};Bo();var Hf;(Hf=It("toySdk"))==null||Hf.addEventListener("load",Jf);Jf();function ca(){[330,494,660,784,988].forEach((i,t)=>$i(i,.65,t*.09,1.005))}function Eh(){for(let[i,t]of[["music","\u97F3\u4E50"],["sound","\u97F3\u6548"]])It(i).classList.toggle("off",!Ct[i]),It(i).setAttribute("aria-pressed",String(Ct[i])),It(i).title=(Ct[i]?"\u5173\u95ED":"\u5F00\u542F")+t,It(i).setAttribute("aria-label",It(i).title);Ti.sync(),ye("sound",'<svg viewBox="0 0 24 24"><path d="M3 9H7L12 5V19L7 15H3Z '+(Ct.sound?"M16 8Q20 12 16 16 M19 5Q25 12 19 19":"M16 9L22 15M22 9L16 15")+'"/></svg>')}It("music").onclick=()=>{Ct.music=!Ct.music,Fo(),Eh(),Ne()};document.addEventListener("click",i=>{i.target.closest("button")&&!i.target.closest("#sound")&&Ti.play("click")},!0);It("sound").onclick=()=>{Ct.sound=!Ct.sound,Fo(),Eh(),$i(500),Ne()};Eh();function Rn(i,t=2){It("toast").textContent=i,Cs=t,zt("toast",!0)}var Ts=0,ra=[],aa=[],oa=0,xh="",vr=null;var In=Xh({disabled:!1,pause(){return ko(),Fe=!0,Ai(),zt("veil",!1),Ne()},resume(){Fe=!1},backHome(){ha()},onUnlock(){ae==="play"&&V.stage===0&&Ue(V)&&!V.pending.length&&St.advance()}});function Ex(i,t){if(i==="dash"&&Ti.play("dash"),i==="gate"){In.open(!0);return}i==="arrival"&&(Ts=0,ra.forEach(e=>e.visible=!1),aa.forEach(e=>e.visible=!1),ii=1,ca(),Ne(),ad(!1)),i==="travel"&&Rn(t+" \u73AF\u3000"+jn[t],1.4),i==="edge"&&Rn("\u6CBF\u91D1\u73AF\u5BFB\u98DF\uFF0C\u957F\u5927\u518D\u5411\u5916",1.3),i==="bump"&&(Ai(),Ti.play("bump"),Rn("\u88AB"+t.info.name+"\u51FB\u9000 \xB7 \u7729\u6655 1 \u79D2",1)),i==="clones"&&(Ts=1.15),i==="talent"&&(oa=.92,xh=cn(V).talent,Ti.play("talent")),i==="split"&&(vr={x:t.x,z:t.z,t:ke}),i==="eat"&&(Ti.play("eat",t.last.k),As=1.05,ye("report",t.last.name+(t.bites>1?" \u7B49 "+t.bites+" \u4E2A":"")+"\u3000+"+kn(t.gained)),Ct.best=Ve(Ct.best,Hi(V)),Ct.top=Ve(Ct.top,V.stage),Ne()),i==="grow"&&(ii=1.25,ca(),Rn(ze(V)?"\u541E\u566C\u661F\u7A7A\u7684\u65F6\u523B\u5230\u4E86":"\u79F0\u9738 "+jn[V.stage]+" \xB7 \u5411\u91D1\u73AF\u5916\u8D70",1.8),Ne()),i==="choice"&&(Ti.play("choice"),Ne(),Ph())}function Qf(){sa.forEach(i=>pn.remove(i)),sa=[],ys=[],Tx=[]}function Ai(){Gn={},se=null}var Ah="2.4.6",td="shanhai-devour.notice.v1",zo=!1;try{localStorage.getItem(td)===Ah&&(zo=!0)}catch{}function Ax(){var i;zo=!0;try{localStorage.setItem(td,Ah)}catch{}(i=It("home-notice"))==null||i.classList.remove("unread")}function Ch(){Ax(),Pn("\u66F4\u65B0\u516C\u544A \xB7 v"+Ah,'<p class="notice-lead">\u672C\u6B21\u66F4\u65B0\u91CD\u70B9\u4F18\u5316\u4E86\u673A\u578B\u517C\u5BB9\u4E0E\u8FDB\u573A\u4F53\u9A8C\uFF1A</p><div class="notice-list"><div class="notice-item"><b>1. \u90E8\u5206\u673A\u578B\u9ED1\u5C4F\u4E0E\u65E0\u6CD5\u8FDB\u5165\u95EE\u9898\u4FEE\u590D</b><span>\u4F18\u5316\u4E86\u4E0D\u540C\u7CFB\u7EDF\u73AF\u5883\u4E0B\u7684\u753B\u9762\u521D\u59CB\u5316\u4E0E\u5C4F\u5E55\u5C3A\u5BF8\u9002\u914D\uFF0C\u89E3\u51B3\u4E86\u90E8\u5206\u673A\u578B\u8FDB\u573A\u9ED1\u5C4F\u3001\u65E0\u6CD5\u6B63\u5E38\u8FDB\u5165\u7684\u95EE\u9898\u3002</span></div><div class="notice-item"><b>2. \u667A\u80FD\u753B\u9762\u81EA\u9002\u5E94</b><span>\u4FDD\u7559\u6A2A\u5C4F\u6C89\u6D78\u5168\u5C4F\u4F53\u9A8C\uFF0C\u6E38\u73A9\u8FC7\u7A0B\u4E2D\u4F1A\u6839\u636E\u5F53\u524D\u8FD0\u884C\u72B6\u6001\u81EA\u52A8\u5FAE\u8C03\u6E32\u67D3\u7EC6\u8282\uFF0C\u8BA9\u541E\u566C\u8FDB\u5316\u4E4B\u65C5\u66F4\u7A33\u5B9A\u987A\u6ED1\uFF0C\u4E0D\u5F71\u54CD\u5B58\u6863\u8FDB\u5EA6\u3002</span></div></div><p class="notice-note">\u611F\u8C22\u5927\u5BB6\u7684\u8010\u5FC3\u7B49\u5F85\u4E0E\u53CD\u9988\uFF0C\u795D\u4F60\u5728\u5341\u4E09\u73AF\u5C71\u6D77\u541E\u566C\u8FDB\u5316\u987A\u5229\uFF01</p>'+Ee("\u6211\u77E5\u9053\u4E86","close",!0))}function ha(){var i;ko(),Qf(),Ai(),ae="home",Fe=!1,Ce=0,Cs=0,As=0,V=Kr(),zt("veil",!1),zt("home",!0),zt("hud",!1),zt("pause",!1),zt("toast",!1),ye("start",Ct.run?"\u7EE7\u7EED\u541E\u566C":"\u5F00\u59CB\u541E\u566C"),ye("best",Ct.run?"\u5F53\u524D\u3000"+cn(Ct.run).name+"\u3000\xB7\u3000"+qe(Hi(Ct.run)):Ct.best?"\u6700\u5927\u4F53\u957F "+qe(Ct.best)+"\u3000\xB7\u3000\u541E\u5929 "+Ct.wins+" \u6B21":"\u5341\u4E09\u73AF\u5C71\u6D77\u3000\u25C6\u3000\u4E94\u5341\u4E09\u79CD\u547D\u8FD0"),(i=It("home-notice"))==null||i.classList.toggle("unread",!zo)}function ed(){Kf(),Ai(),Qf(),ae="play",Fe=!1,Cs=As=Ce=ii=0,V=Ct.run||Kr();let i=bo(V,(Date.now()-V.at)/1e3,!0);St=new Eo(V,Ex,t=>In.needsGate(t)),An=V.a,vs=Qe(V),zt("home",!1),zt("hud",!0),zt("pause",!0),zt("veil",!1),zt("end",ze(V)),zt("bottom",!ze(V)),zt("toast",!1),!V.count&&!V.stage&&(As=2,ye("report","\u70B9\u7EFF\u6807\u8FFD\u6355 \xB7 \u62D6\u52A8\u8F6C\u5411")),Fo(),$i(330,.35),Ne(),i&&Rn("\u79BB\u7EBF\u5C71\u5E84\u3000+"+kn(i)+" \u8D28\u91CF"),V.pending.length?(wr(0),Ph()):In.needsGate(V.stage)&&(wr(0),In.open(!0))}It("start").onclick=ed;It("author-card").onclick=()=>In.open(!1);It("home-notice").onclick=Ch;function nd(){ge||ae!=="play"||Fe||ze(V)||(V.auto=!V.auto,St.manual=0,St.target=null,St.back=0,$i(V.auto?600:300),Rn(V.auto?"\u81EA\u52A8\u5BFB\u98DF \xB7 \u62D6\u52A8\u53EF\u63A5\u7BA1":"\u624B\u52A8\u5954\u8DD1",1.2),Ne())}It("auto").onclick=nd;function id(){ae==="play"&&!Fe&&!ge&&St.dash()}It("burst").onclick=id;It("end").onclick=()=>{!ze(V)||V.pending.length||ae!=="play"||(ae="end",Ce=.001,Cs=0,zt("hud",!1),zt("pause",!1),zt("help",!1),ca(),Ti.play("end"))};function Cx(){ae="win",Ct.last=V,Ct.run=null,Ct.wins++,Ne(),ca(),zt("help",!0);let i=V.form===0?"\u5B87\u5B99\u7B2C\u4E00\u5154":V.form<0?"\u4E07\u7269\u4E4B\u521D":V.form===14?"\u4E5D\u5C3E\u5929\u5C0A":V.form===29?"\u4E07\u7269\u5F52\u80C3":V.history.length===1?"\u4ECE\u4E00\u800C\u7EC8":"\u661F\u6D77\u541E\u5929\u8005";Pn(i,"<b>"+cn(V).name+" \xB7 \u541E\u566C\u661F\u7A7A</b><p>\u4ECE 20 \u5398\u7C73\u7684\u53F2\u83B1\u59C6\u5230\u4E00\u4EBF\u5149\u5E74\uFF0C\u4F60\u541E\u4E0B "+V.count+" \u4E2A\u76EE\u6807\uFF0C\u8FDB\u5316 "+V.history.length+" \u6B21\uFF0C\u6C38\u4E45\u653E\u5F03\u4E86 "+Object.values(V.choices).filter(t=>t==="denied").length+' \u79CD\u5F62\u6001\u3002</p><p class="path">'+["\u53F2\u83B1\u59C6",...V.history.map(t=>oe[t].name)].join(" \u2192 ")+"</p>"+Ee("\u65B0\u7684\u4E00\u751F","again",!0)+Ee("\u8FD4\u56DE\u9996\u9875","home"))}function Ee(i,t,e=!1){return'<button class="'+(e?"gold":"")+'" data-act="'+t+'">'+i+"</button>"}var Es=null,Ei=null,Io=0,Ms=null,br=new Hr,ia=new Xe(36,1,.05,40),sd=new or(16774111,2.2);sd.position.set(-3,5,3);br.add(new ar(16777215,13428735,1.96),sd);var Rh='<canvas id="specimen" width="560" height="350"></canvas>';function Ih(i){Cn.render(pn,Qt),K.drawImage(Ke,0,0,Vt,Ht),Ke.style.visibility="hidden",Ei=xs(i.type,!0),br.add(Ei),Io=2.59,It("before")&&(Es=xs(cn(V).type,!0),br.add(Es));let t=It("specimen");t.onpointerdown=e=>{Ms=ws(e),t.setPointerCapture(e.pointerId)},t.onpointermove=e=>{Ms!==null&&(Io+=(ws(e)-Ms)*.022,Ms=ws(e))},t.onpointerup=t.onpointercancel=()=>Ms=null}function Rx(i){let t=oe[i],e=ae==="home"?Ct.run||Ct.last:V;Pn(t.name,Rh+"<b>"+eh(e,t)+"\u3000\xB7\u3000"+qe(t.metres)+"\u3000\xB7\u3000\u8D28\u91CF +"+kn(t.mass)+"</b><p>"+t.talent+"\u3000"+t.desc+"<br>\u541E\u566C\u6536\u76CA +"+$r(t.boost)+"</p>"+Ee("\u4E0A\u4E00\u4E2A","show"+(i+64)%65)+Ee("\u8FD4\u56DE","zone"+t.i,!0)+Ee("\u4E0B\u4E00\u4E2A","show"+(i+1)%65)),Ih(t)}function Ix(i){let t=It("specimen");if(!t)return;ur.value+=i,fr.value=0,Ms===null&&(Io+=i*.38);let e=Je(1,Ke.width/560,Ke.height/350),n=Math.floor(560*e),s=Math.floor(350*e),r=Cn.getPixelRatio();Cn.setViewport(0,0,n/r,s/r);function a(o,l){o.rotation.y=Io,o.visible=!0;let c=o.geometry.boundingBox,h=c.max.y-c.min.y,d=c.max.x-c.min.x;ia.aspect=n/s,ia.position.set(0,1.73,Ve(3.52,h*1.97,d*1.26)),ia.lookAt(0,h*.48+c.min.y,0),ia.updateProjectionMatrix(),Cn.render(br,ia);let f=l.getContext("2d");f.clearRect(0,0,560,350),f.drawImage(Ke,0,Ke.height-s,n,s,0,0,560,350),o.visible=!1}Es&&(Ei.visible=!1,a(Es,It("before"))),a(Ei,t),Cn.setViewport(0,0,Vt,Ht)}function ko(){Es&&(br.remove(Es),Es=null),Ei&&(br.remove(Ei),Ei=null,Ms=null,Ke.style.visibility=bs.style.visibility="",wr(0))}function Pn(i,t){ko(),Fe=!0,Ai(),zt("veil",!0),ye("content","<h2>"+i+"</h2>"+t),It("content").scrollTop=0}function Ph(){if(!V.pending.length){Vo(),In.needsGate(V.stage)&&In.open(!0);return}let i=oe[V.pending[0]],t=cn(V);Pn("\u9996\u6B21\u76F8\u9047 \xB7 "+i.name,'<div class="choice"><div class="duo">'+[t,i].map((e,n)=>"<section><label>"+(n?"\u8FDB\u5316\u4E3A":"\u5F53\u524D")+"</label>"+(n?Rh:'<canvas id="before" width="560" height="350"></canvas>')+"<strong>"+e.name+"</strong><b>\u6536\u76CA +"+$r(e.boost)+"</b><div>"+e.talent+" \xB7 "+e.desc+"</div></section>").join("")+'</div><p class="warn">\u6BCF\u79CD\u53EA\u6709\u4E00\u6B21\u673A\u4F1A \xB7 \u957F\u6309\u786E\u8BA4\uFF0C\u51B3\u5B9A\u540E\u65E0\u6CD5\u64A4\u9500</p><div class="pick"><button data-hold="no">\u541E\u566C<span>\u6C38\u4E45\u653E\u5F03'+i.name+'</span></button><button data-hold="yes" class="gold">\u8FDB\u5316<span>\u6C38\u522B'+t.name+"</span></button></div></div>"),Ih(i);for(let e of document.querySelectorAll("[data-hold]")){let n=0,s=()=>{clearTimeout(n),e.classList.remove("holding")},r=()=>{n||V.pending[0]!==i.id||(e.classList.add("holding"),n=setTimeout(()=>{if(!e.isConnected||document.hidden||!Fe||!e.classList.contains("holding"))return;let a=e.dataset.hold==="yes";Ef(V,i.id,a)&&(a?(St.resetTalent(),ii=1.24,ca()):$i(360,.23),Ne(),Ph())},640))};e.onpointerdown=a=>{a.button===0&&(e.setPointerCapture(a.pointerId),r())},e.onpointermove=a=>{let o=e.getBoundingClientRect();(a.clientX<o.left||a.clientX>o.right||a.clientY<o.top||a.clientY>o.bottom)&&s()},e.onpointerup=e.onpointercancel=e.onlostpointercapture=e.onblur=()=>{s(),n=0},e.onkeydown=a=>{(a.key==="Enter"||a.key===" ")&&!a.repeat&&r()},e.onkeyup=e.onpointerup,e.onclick=()=>{e.isConnected&&(document.querySelector(".warn").textContent="\u8BF7\u6309\u4F4F\u6309\u94AE\uFF0C\u76F4\u5230\u8FDB\u5EA6\u586B\u6EE1")}}}function Vo(){if(ko(),ae==="win"){ha();return}if(ae==="play"&&V.pending.length){Ne(),ha();return}Fe=!1,zt("veil",!1)}function Lh(){ae!=="play"||V.pending.length||In.visible||(Ne(),Pn("\u5C71\u91CE\u6682\u6B47","<b>"+St.zone+" \u73AF \xB7 "+jn[St.zone]+"\u3000"+qe(Hi(V))+"</b><p>\u5DF2\u541E\u566C "+V.count+" \u4E2A\u76EE\u6807\uFF0C\u5B8C\u6210 "+V.history.length+" \u6B21\u8FDB\u5316\u3002"+(mh?"\u672C\u6B21\u672A\u80FD\u6301\u4E45\u4FDD\u5B58\u3002":"\u5DF2\u81EA\u52A8\u5B58\u6863\u3002")+"</p>"+Ee("\u7EE7\u7EED\u5954\u8DD1","close",!0)+(In.unlocked?"":Ee("\u652F\u6301\u4F5C\u8005","support"))+Ee("\u66F4\u65B0\u516C\u544A","notice")+Ee("\u8FD4\u56DE\u9996\u9875","home")+Ee("\u65B0\u7684\u4E00\u751F","reset")))}It("pause").onclick=Lh;It("close").onclick=Vo;It("help").onclick=()=>Pn("\u541E\u566C\u4E4B\u9053","<p><b>\u8FFD\u6355</b>\u3000\u5DE6\u53F3\u62D6\u52A8\u8F6C\u5411\uFF0C\u4E0A\u63A8\u52A0\u901F\u3002\u70B9\u7EFF\u6807\u8FFD\u6355\uFF0C\u84DD\u8272\u83F1\u5F62\u4EE3\u8868\u6682\u65F6\u541E\u4E0D\u4E0B\uFF0C\u649E\u4E0A\u5927\u517D\u4F1A\u88AB\u51FB\u9000\u5E76\u7729\u6655 1 \u79D2\u3002\u70B9\u81EA\u52A8\u5BFB\u98DF\u4E5F\u80FD\u524D\u8FDB\u3002</p><p><b>\u9009\u62E9</b>\u3000\u9996\u6B21\u541E\u5165\u6BCF\u79CD\u517D\uFF0C\u53EA\u80FD\u51B3\u5B9A\u4E00\u6B21\u3002\u541E\u566C\u4F1A\u6C38\u4E45\u653E\u5F03\u8BE5\u5F62\u6001\uFF0C\u8FDB\u5316\u4F1A\u5931\u53BB\u5F53\u524D\u5916\u5F62\u53CA\u5929\u8D4B\u3002\u4F53\u578B\u548C\u4FEE\u70BC\u4FDD\u7559\u3002</p><p><b>\u6210\u957F</b>\u3000\u7528\u7075\u6C14\u4FEE\u70BC\u3002\u5403\u6EE1\u672C\u73AF\u8D28\u91CF\uFF0C\u6CBF\u91D1\u8272\u65B9\u5411\u5411\u5916\u8DD1\u3002\u65B0\u73AF\u5148\u5403\u672C\u73AF\u5E7C\u517D\uFF0C\u4E5F\u53EF\u6361\u8D44\u6E90\u3002\u5E7C\u5E74\u3001\u6210\u5E74\u3001\u5DE8\u578B\u548C\u8FDC\u53E4\u540C\u79CD\u53EA\u51B3\u5B9A\u4E00\u6B21\u3002\u7B2C 12 \u73AF\u53EF\u7528\u4EFB\u610F\u5F62\u6001\u541E\u5929\u3002</p><p>\u53F3\u4E0A\u89D2\u53EF\u5207\u6362\u5168\u5C4F\u3001\u97F3\u4E50\u4E0E\u97F3\u6548\u3002<br>A / D \u8F6C\u5411\u3000\u2191 \u2193 \u8C03\u901F\u3000\u7A7A\u683C\u51B2\u523A\u3000F \u81EA\u52A8\u3000Esc \u6682\u505C</p>"+Ee("\u77E5\u9053\u4E86","close",!0));function rd(){Pn("\u672C\u4F53\u4FEE\u70BC","<b>\u7075\u6C14 "+kn(Math.floor(V.spirit))+"\u3000\xB7\u3000\u5F53\u524D\u6536\u76CA \xD7"+jr(V).toFixed(2)+'</b><div class="train">'+ms.map(([i,t,e,n,s],r)=>{let a=V.levels[r]>=s,o=Zr(V,r);return'<button class="entry" data-act="buy'+r+'" '+(a||V.spirit<o?"disabled":"")+"><div>"+i+"\u3000Lv."+V.levels[r]+"<span>"+t+"</span></div><b>"+(a?"\u5DF2\u6EE1\u7EA7":kn(o)+" \u7075\u6C14")+"</b></button>"}).join("")+"</div><p>\u5C71\u5E84\u6BCF\u5206\u949F\u4EA7\u51FA "+kn(yi(V.stage)*V.levels[3]*8e-4)+" \u8D28\u91CF\u3002\u79BB\u7EBF\u6548\u7387 25%\uFF0C\u6700\u591A 4 \u5C0F\u65F6\uFF0C\u53EF\u8865\u5230 80%\u3002\u51B3\u5B9A\u8FDB\u5316\u524D\u6682\u505C\u3002</p>"+Ee("\u7EE7\u7EED\u541E\u566C","close",!0))}It("finance").onclick=It("grow").onclick=rd;It("ability").onclick=()=>{let i=cn(V);Pn(i.name,Rh+"<b>"+i.talent+"\u3000\xB7\u3000\u6536\u76CA +"+$r(i.boost)+"</b><p>"+i.desc+"</p><p>\u672C\u4F53\u6D88\u5316 \xD7"+(1.16**V.levels[0]).toFixed(2)+"\u3000\u603B\u6536\u76CA \xD7"+jr(V).toFixed(2)+"</p>"+Ee("\u7EE7\u7EED","close",!0)),Ih(i)};function Po(i=0){let t=ae==="home"?Ct.run||Ct.last:V,e=jn.map((n,s)=>{if((s>=7?1:0)!==i)return"";let r=oe.slice(s*5,s*5+5).filter(a=>t==null?void 0:t.choices[a.id]).length;return'<button data-act="zone'+s+'" class="'+((t==null?void 0:t.stage)===s?"active":"")+'">'+s+" \u73AF \xB7 "+n+"<span>"+oe[s*5+4].name+"\u3000"+r+"/"+(s?4:5)+"</span></button>"}).join("");Pn("\u5C71\u6D77\u56FE\u9274","<b>\u547D\u8FD0\u8BB0\u5F55 "+Object.keys((t==null?void 0:t.choices)||{}).length+' / 53</b><div class="tiles">'+e+"</div>"+Ee(i?"\u524D\u4E03\u73AF":"\u540E\u516D\u73AF","page"+(1-i),!0)+Ee("\u8FD4\u56DE","close"))}It("book").onclick=()=>Po();It("list").onclick=()=>Po(+(V.stage>=7));It("atlas").onclick=()=>{let i='<svg id="rings" viewBox="-120 -120 240 240">';for(let n=12;n>=0;n--)i+='<circle r="'+(n+1)*8.9+'" stroke="#82b1b8" stroke-width="1" fill="'+(n===St.zone?"#ffb234":n>V.stage?"#162738":"#186668")+'"/>';let t=8.9*(St.zone+(Hn(V)-ie(St.zone-1))/(ie(St.zone)-ie(St.zone-1)));i+='<circle cx="'+t*me(fn(V))+'" cy="'+-t*$e(fn(V))+'" r="5.8" fill="#fff" stroke="#631d14"/></svg>';let e=St.zone;Pn("\u5341\u4E09\u73AF\u5C71\u6D77",'<div class="atlas">'+i+"<div><b>"+e+" \u73AF \xB7 "+jn[e]+"</b><p>\u5165\u53E3\u730E\u7269\u3000"+qe((e?hr[e][0]:oe[0]).metres)+"<br>\u9738\u4E3B\u3000"+oe[e*5+4].name+"<br>\u4F53\u957F\u3000"+qe(oe[e*5+4].metres)+"</p></div></div>"+Ee("\u672C\u73AF\u56FE\u9274","zone"+e,!0)+Ee("\u5168\u90E8\u73AF\u754C","book"))};It("content").onclick=i=>{var e;let t=(e=i.target.closest("button"))==null?void 0:e.dataset.act;if(t&&(t==="close"&&Vo(),t==="support"&&In.open(!1),t==="notice"&&Ch(),t==="reset"&&Pn("\u5F00\u542F\u65B0\u7684\u4E00\u751F\uFF1F","<p>\u5C06\u7ED3\u675F\u5F53\u524D\u751F\u547D\uFF0C\u4ECE\u53F2\u83B1\u59C6\u91CD\u65B0\u5F00\u59CB\uFF0C\u6E05\u7A7A\u672C\u5C40\u9009\u62E9\u3001\u4F53\u578B\u548C\u4FEE\u70BC\u3002\u5386\u53F2\u6700\u5927\u4F53\u957F\u4FDD\u7559\u3002</p>"+Ee("\u53D6\u6D88","close")+Ee("\u786E\u8BA4\u91CD\u5F00","again",!0)),t==="home"&&ha(),t==="again"&&(Ct.run=null,ed()),t==="book"&&Po(),t.startsWith("page")&&Po(+t.slice(4)),t.startsWith("buy")&&Tf(V,+t.slice(3))&&($i(640),Ne(),rd()),t.startsWith("show")&&Rx(+t.slice(4)),t.startsWith("zone"))){let n=+t.slice(4),s=oe.slice(5*n,5*n+5),r=ae==="home"?Ct.run||Ct.last:V;Pn(n+" \u73AF \xB7 "+jn[n],"<b>\u672C\u73AF\u65B0\u589E "+kn(yi(n))+" \u8D28\u91CF</b>"+s.map(a=>a.live?'<button class="entry" data-act="show'+a.id+'">'+a.name+"\u3000"+qe(a.metres)+"<span>"+eh(r,a)+"\u30003D \u3009</span></button>":"<p>\u5165\u53E3\u6709\u672C\u73AF\u5E7C\u517D\u548C"+a.name+"\u3002\u540C\u79CD\u5171\u7528\u4E00\u6B21\u673A\u4F1A\u3002</p>").join("")+Ee("\u8FD4\u56DE\u56FE\u9274","page"+(n>=7?1:0),!0))}};Ke.addEventListener("pointerdown",i=>{if(!(ge||Fe||ae==="end"||se)){Fo(),se={id:i.pointerId,x:ws(i),y:wh(i),dx:0,dy:0,moved:!1};try{Ke.setPointerCapture(i.pointerId)}catch{}}});Ke.addEventListener("pointermove",i=>{!se||se.id!==i.pointerId||(se.dx=ws(i)-se.x,se.dy=wh(i)-se.y,bh(se.dx,se.dy)>9&&(se.moved=!0),ae==="home"&&(Xf+=se.dx*.013,se.x=ws(i)))});Ke.addEventListener("pointerup",i=>{if(!(!se||se.id!==i.pointerId)){if(!se.moved&&ae==="play"&&!ze(V)){let t=1/0,e;for(let{x:n,y:s,o:r,r:a}of ys){let o=bh(ws(i)-n,wh(i)-s)-a*.5;o<Ve(47,a)&&o<t&&(e=r,t=o)}e&&(Qn(V,e)?(St.lock(e),$i(540,.1)):Rn("\u957F\u5230 "+qe(e.info.metres)+" \u5C31\u80FD\u541E\u4E0B"+e.info.name,1.4))}se=null}});Ke.onpointercancel=()=>se=null;window.addEventListener("keydown",i=>{if(In.visible){i.code==="Escape"&&In.close();return}if(ge){(i.code==="Escape"||i.code==="Space")&&Ho();return}if(i.code==="Escape"){Fe?Vo():Lh();return}Fe||(Gn[i.code]=!0,i.code==="Space"&&(i.preventDefault(),id()),i.code==="KeyF"&&!i.repeat&&nd())});window.addEventListener("keyup",i=>delete Gn[i.code]);function Px(){let i=se&&se.moved?se.dx:0,t=se&&se.moved?se.dy:0;return{turn:i/53+(Gn.KeyD||Gn.ArrowRight?1:Gn.KeyA||Gn.ArrowLeft?-1:0),speed:Gn.KeyW||Gn.ArrowUp?1.4:Gn.KeyS||Gn.ArrowDown?.28:_r(t)>15?wi(1-t/94,.17,1.5):0}}var ge=null;function ad(i){let t=St.snapshot();!t||ae!=="play"||Fe||(Ai(),Cs=As=ii=0,ge={time:0,saved:t,replay:i},ra.forEach(e=>e.visible=!1),aa.forEach(e=>e.visible=!1),zt("hud",!1),zt("compare",!0),zt("pause",!1),zt("help",!1),$i(196,.54,0,2))}function Ho(){if(!ge)return;let i=!ge.replay;ge=null,zt("compare",!1),zt("hud",!0),zt("pause",!0),zt("help",!0),vs=Qe(V),An=V.a,Ai(),i&&!hn(V)&&Rn("\u5148\u8FFD\u7EFF\u6807\u672C\u73AF\u5E7C\u517D",1.5)}It("recall").onclick=()=>ad(!0);It("skip").onclick=Ho;It("switch").onclick=()=>{ge&&(ge.time=ge.time<2.45?2.45:0,ge.replay=!0)};function zf(i){let t=ge;if(t.time+=i,t.time>5.05&&!t.replay){Ho();return}let e=t.time<2.45,n=Je(1,(t.time-(e?0:2.45))/2.45),s=V,r=St.swarm;V=t.saved.p,St.swarm=t.saved.swarm;let a=V.stage,o=fn(V),l=Qe(V),c=Vt/Ht;ke+=i,fr.value=0,ur.value=ke,K.clearRect(0,0,Vt,Ht),zt("toast",!1),ye("crossTitle",e?"\u56DE\u671B "+(a-1)+" \u73AF\u3000"+jn[a-1]:"\u8E0F\u5165 "+a+" \u73AF\u3000"+jn[a]),ye("crossText",e?"\u4F60\u5DF2\u662F\u8FD9\u91CC\u6700\u5927\u7684\u5F02\u517D\u3000"+qe(Hi(V)):"\u4F60 "+qe(Hi(V))+"\u3000\xB7\u3000\u5148\u5403\u7EFF\u6807\u5E7C\u517D"),ye("switch",e?"\u770B\u65B0\u73AF":"\u770B\u65E7\u73AF"),ye("skip",t.replay?"\u8FD4\u56DE\u72E9\u730E":"\u7EE7\u7EED"),ld(cn(V).type),dn.position.set(V.x,0,V.z),dn.scale.setScalar(l),dn.rotation.set(0,-o,0);let h=(f,p,_)=>new G(V.x+l*(f*me(o)+p*$e(o)),l*_,V.z+l*(-f*$e(o)+p*me(o)));Qt.clearViewOffset(),Qt.fov=47;let d=c<.86;if(e){let f=d?Ve(1.05,.64/c):1;Qt.position.copy(h((d?5.7:2.3)*f,(d?3.7:5.36)*f+n*.95,(d?3.55:3.37)*f)),Qt.lookAt(h(d?-1.42:-1.81,0,.45))}else Qt.position.copy(h(d?-Ve(14,16/c):-17.7,-.86+n*1.55,d?6:5.6)),Qt.lookAt(h(4,0,d?3.6:4.1));Qt.near=.04*l,Qt.far=118*l,Qt.updateProjectionMatrix(),Qt.updateMatrixWorld(),Sh(V,l,ke,o,!1,0,e?"old":"new"),Sr.forEach(f=>f.visible=!1),od(l),Cn.render(pn,Qt),V=s,St.swarm=r}function Lx(){zt("recall",!!V.arrivals.length&&!ze(V));let{zone:i,target:t,cool:e}=St,n=V.stage,s=cn(V);ye("form",s.name),ye("strength","\u541E\u566C "+V.count),ye("meters",qe(Hi(V))),ye("loc",i+" \u73AF \xB7 "+jn[i]),ye("count",Math.floor(Vi(V)*100)+"%"),It("xp").style.width=Vi(V)*100+"%",zt("end",ze(V)),zt("bottom",!ze(V)),ye("auto",V.auto?"\u81EA\u52A8\u4E2D":"\u81EA\u52A8\u5BFB\u98DF"),It("auto").classList.toggle("on",V.auto),ye("burst",St.stun?"\u7729\u6655":!St.stocks&&e>0?e.toFixed(1)+"s":"\u51B2\u523A"+(St.stocks>1?" \xD7"+St.stocks:"")),ye("ability",s.talent+" \xB7 "+(St.timer>0?Math.ceil(St.timer)+"s":"+"+$r(s.boost))),ye("finance","\u7075\u6C14 "+kn(Math.floor(V.spirit))),It("grow").classList.toggle("available",ms.some((o,l)=>V.levels[l]<o[4]&&Zr(V,l)<=V.spirit));let r=ze(V)?"\u541E\u566C\u661F\u7A7A \xB7 "+s.name:Ue(V)||i<n?"\u7A7F\u8FC7\u91D1\u73AF\u3000\u524D\u5F80 "+(i+1)+" \u73AF":t?"\u8FFD\u6355 \xB7 "+Jr(t).name:!hn(V)&&n?"\u5148\u5403\u5E7C\u517D \xB7 "+qe(oe[n*5+1].metres)+" \u53EF\u541E\u6210\u5E74"+oe[n*5+1].name:kn(V.mass)+" / "+kn(yi(n))+" \u8D28\u91CF";ye("goal",r),ve.clearRect(0,0,186,186),ve.save(),ve.translate(93,93),ve.rotate(An);for(let o=12;o>=0;o--)ve.beginPath(),ve.arc(0,0,6.7*(o+1),0,2*tn),ve.strokeStyle=o===i?"#ffdc73":"#afe7ef77",ve.lineWidth=o===i?3:1,ve.stroke(),ve.fillStyle=o===i?"#ffa13770":"#092d46",ve.fill();let a=6.7*(i+(Hn(V)-ie(i-1))/(ie(i)-ie(i-1)));ve.translate(me(fn(V))*a,-$e(fn(V))*a),ve.rotate(-V.a),ve.beginPath(),ve.moveTo(0,-11),ve.lineTo(-8,8),ve.lineTo(0,5),ve.lineTo(8,8),ve.closePath(),ve.fillStyle="#82fff1",ve.fill(),ve.restore()}var Co=new G;function Ji(i,t,e){return Co.set(i,t,e).project(Qt),[(Co.x+1)*Vt/2,(1-Co.y)*Ht/2,Co.z]}var Sr=[],Lo=document.createElement("canvas");Lo.width=Lo.height=64;var Dh=Lo.getContext("2d"),Go=Dh.createRadialGradient(32,32,0,32,32,32);Go.addColorStop(0,"#172335b3");Go.addColorStop(.45,"#16272f85");Go.addColorStop(1,"#182c4000");Dh.fillStyle=Go;Dh.fillRect(0,0,64,64);var Dx=new vi(2,2),Ux=new Kn({map:new sr(Lo),transparent:!0,depthWrite:!1});function vh(i,t,e,n){let s=Sr[i];s||(s=new Se(Dx,Ux),s.rotation.x=-tn/2,pn.add(s),Sr[i]=s),s.visible=V.stage<8,s.position.set(t,.013*n,e),s.scale.set(1.14*n,1.21*n,1)}function kf(i){return Zi(An,Math.atan2(i.x-V.x,V.z-i.z))}function od(i){sa.forEach(a=>a.visible=!1),vh(106,V.x,V.z,i),ys=[];let t=Ht/(2*Math.tan(Qt.fov*tn/360)),e=ze(V);for(let a of St.swarm){if(a.sleep)continue;let{name:o,type:l}=Jr(a),c=a.id,h=sa[c];(!h||h.userData.type!==l)&&(h&&pn.remove(h),h=sa[c]=xs(l),h.userData.type=l,pn.add(h));let d=Pe(V,a)/i;if(h.visible=d<30&&!(e&&Ce>.96),ge&&(h.visible=ge.time<2.45?a.i<V.stage:a.i===V.stage&&(a.id<3||a.k===0)),!ge&&!Ce&&_r(kf(a))>1.8&&d<Ve(19,25*Ht/Vt)){h.visible=!1;continue}if(!h.visible)continue;let f=a.s;if(h.position.set(a.x,a.y,a.z),a.dead>0||Ce){let u=Ce?Je(1,Ce*(1.05+c%7*.072)):1-a.dead/.38;f*=1-u;let S=Ce?1.41*(1+Ce*.45):1;h.position.lerp(new G(V.x+S*i*me(V.a),V.y+.8*i*(1+Ce*.45),V.z-S*i*$e(V.a)),1-(1-u)**2),h.position.y+=me(u*tn)*i*.5,h.rotation.y+=.14}else h.rotation.y=-a.a;if(h.scale.setScalar(f),vh(c,h.position.x,h.position.z,f),e||a.dead||d>21)continue;let[p,_,x]=Ji(a.x,a.y+f,a.z);if(x<0||x>1||p<0||p>Vt||_<0||_>Ht)continue;let g=f*t/Qt.position.distanceTo(h.position);if(!ge&&(g>Je(Ht,Vt)*.53||d<7&&_r(kf(a))>2.12&&g>Je(Vt,Ht)*.12)){h.visible=!1,Sr[c].visible=!1;continue}ys.push({x:p,y:_,o:a,r:g,d,name:o})}if(ge){let a=function(c,h,d,f){let p=K.measureText(c).width/2+7;h=wi(h,p,Vt-p),K.fillStyle=f,K.strokeText(c,h,d),K.fillText(c,h,d)};K.font="bold 13px Microsoft YaHei",K.textAlign="center",K.lineWidth=4,K.strokeStyle="#04223a",K.lineJoin="round";let[o,l]=Ji(V.x,i*2.32,V.z);a("\u4F60 \xB7 "+cn(V).name,o,l,"#ffe576");for(let c of ys){if(ge.time>=2.45&&[30,31].includes(c.o.id)){let h=c.o.id===30?-1:1,d=c.x+h*Je(Vt*.132,109),f=c.y+Ve(22,c.r*1.45);K.strokeStyle="#a1ff9d",K.lineWidth=2,K.beginPath(),K.moveTo(c.x,c.y),K.lineTo(d,f-8),K.stroke(),K.strokeStyle="#04223a",K.lineWidth=4,a("\u53EF\u541E "+c.name+" "+qe(c.o.info.metres),d,f,"#9bffb2");continue}(ge.time<2.45?c.o.id!==15:c.o.k!==1)||a(c.name+(ge.time>=2.45?" \xB7 "+qe(c.o.info.metres):""),c.x,c.y-c.r*1.13-6,"#ffffff")}return}if(e){Ce>.83&&(K.fillStyle="rgba(255,235,171,"+.88*Math.sin((Ce-.83)/.17*tn)+")",K.fillRect(0,0,Vt,Ht));return}let n=[];ys.sort((a,o)=>(o.o===St.target?1:0)-(a.o===St.target?1:0)||a.d-o.d),K.font="bold 13px Microsoft YaHei,sans-serif",K.textAlign="center",K.lineWidth=3,K.lineJoin="round";for(let{x:a,y:o,o:l,name:c,r:h,d}of ys){let f=Qn(V,l),p=l===St.target,_=o-h*1.03-11;if(p&&(K.beginPath(),K.arc(a,o,h*1.15+4,0,tn*2),K.strokeStyle="#ffdb68",K.lineWidth=2,K.stroke()),n.length>(Vt<600?3:5)||_<Ve(65,Ht*.16)||_>Ht*.76||n.some(([g,u])=>_r(a-g)<148&&_r(_-u)<45)||!p&&!l.info.variant&&_r(a-Vt*.5)<Vt*.12&&_>Ht*.44)continue;let x=l.hold||St.freeze?"#97faff":p||f&&l.k===4?"#ffee89":f?"#80ffb9":l.charge>.55?"#ff936c":"#b2e7ff";if(n.push([a,_]),K.fillStyle=x,K.strokeStyle="#032e43ed",K.lineWidth=3.6,K.beginPath(),K.moveTo(a-5,_),K.lineTo(a+5,_),K.lineTo(a,_+6),K.closePath(),f||(K.moveTo(a-5,_),K.lineTo(a,_-6),K.lineTo(a+5,_)),K.stroke(),K.fill(),d<13||p){let g=(l.hold||St.freeze?"\u2744 ":l.charge>.55?"! ":l.k===4?"\u25C6 ":"")+c+(l.info.live?" "+qe(l.info.metres):"");K.strokeText(g,a,_-9),K.fillText(g,a,_-9)}}if(se&&se.moved){let{x:a,y:o,dx:l,dy:c}=se,h=40/Ve(40,bh(l,c));K.fillStyle="#05385365",K.strokeStyle="#fffdddcc",K.lineWidth=1.4,K.beginPath(),K.arc(a,o,46,0,2*tn),K.fill(),K.stroke(),K.beginPath(),K.arc(a+l*h,o+c*h,17,0,2*tn),K.fillStyle="#ffeea9bc",K.fill()}let[s,r]=Ji(V.x,V.y+i,V.z);if((V.stage>St.zone||Ue(V))&&!ze(V)&&(K.save(),K.translate(s,r),K.rotate(Zi(An,fn(V))),K.translate(0,-Je(Vt,Ht)*.22),K.fillStyle="#ffe172",K.strokeStyle="#8a4918",K.lineWidth=2,K.beginPath(),K.moveTo(0,-14),K.lineTo(13,8),K.lineTo(0,3),K.lineTo(-13,8),K.closePath(),K.stroke(),K.fill(),K.restore()),ii>0||St.dashing){let a=ii>0?1-ii/1.35:1-Je(1,St.dashing/.72);K.save(),K.translate(s,r),K.globalAlpha=1-a,K.strokeStyle="#fff9c6";for(let o=0;o<42;o++){let l=tn*2*o/42+a*.23,c=Je(Vt,Ht)*(.06+.46*a)*(1+.15*me(o*3));K.lineWidth=o%3+1,K.beginPath(),K.moveTo($e(l)*c,me(l)*c),K.lineTo($e(l)*c*1.13,me(l)*c*1.13),K.stroke()}K.restore()}if(St.stun){let[a,o]=Ji(V.x,2.25*i,V.z);K.save(),K.font="bold 20px sans-serif",K.textAlign="center",K.lineWidth=3,K.strokeStyle="#773013",K.fillStyle="#ffe45c";for(let l=0;l<3;l++){let c=ke*7+l*tn*2/3,h=a+$e(c)*28,d=o+me(c)*9;K.strokeText("\u2605",h,d),K.fillText("\u2605",h,d)}K.restore()}if(St.freeze&&(K.strokeStyle="#c8fdffc9",K.lineWidth=6,K.strokeRect(0,0,Vt,Ht)),oa>0){let a=1-oa/.92;K.save(),K.translate(s,r),K.globalAlpha=Je(1,oa*2),K.lineWidth=2,K.strokeStyle=St.freeze||St.type==="kui"?"#9effff":["bifang","crow","leo","phoenix"].includes(St.type)?"#ff7633":["maw","void","spider","mirage"].includes(St.type)?"#ff7df7":"#ffef92";let o=St.type==="mirage"?9:St.type==="spider"?8:12,l=Je(Vt,Ht)*(.08+.56*a);K.beginPath(),K.ellipse(0,0,l,l*.44,0,0,tn*2),K.stroke();for(let c=0;c<o;c++){let h=c*tn*2/o+ke;K.beginPath(),K.moveTo($e(h)*l*.28,me(h)*l*.21),St.type==="kui"&&K.lineTo($e(h+.2)*l*.6,me(h+.2)*l*.32),K.lineTo($e(h)*l,me(h)*l*.48),K.stroke()}K.fillStyle="#fff2b5",K.font="bold 21px KaiTi",K.strokeStyle="#0a2b42",K.lineWidth=4,K.strokeText(xh,0,-52),K.fillText(xh,0,-52),K.restore()}if(vr&&ke-vr.t<.6){let a=Ji(vr.x,i,vr.z),o=(ke-vr.t)/.6;K.fillStyle="#ffcc68";for(let l=0;l<8;l++)K.fillRect(a[0]+$e(l*.785)*80*o,a[1]+me(l*.785)*80*o,7,7)}}function Nx(i){if(aa.forEach(e=>e.visible=!1),V.stage!==2||ae!=="play"||ge||V.pending.length)return;let t=St.swarm.find(e=>!e.dead&&!e.sleep&&e.info.type==="nine"&&Pe(e,V)<12*i);if(t)for(let e=0;e<2;e++){let n=aa[e];n||(n=aa[e]=xs("nine"),n.material=n.material.clone(),n.material.transparent=!0,n.material.opacity=.32,n.material.depthWrite=!1,pn.add(n));let s=t.a+e*Math.PI;n.visible=!0,n.position.set(t.x+$e(s)*t.s*1.53,0,t.z+me(s)*t.s*1.53),n.rotation.y=-t.a,n.scale.setScalar(t.s*.87)}}function Fx(i){if(!Ts||ae!=="play"){ra.forEach(t=>t.visible=!1);return}for(let t=0;t<9;t++){let e=ra[t];e||(e=ra[t]=xs("mirage"),pn.add(e));let n=t*2*tn/9,s=i*(1.45+(1.15-Ts)*6.46);e.visible=!0,e.position.set(V.x+me(n)*s,i*.32,V.z-$e(n)*s),e.rotation.y=-n,e.scale.setScalar(i*.49*Je(1,Ts*4))}}function ld(i){Ff!==i&&(dn&&pn.remove(dn),dn=xs(i,!0),pn.add(dn),Ff=i)}function wr(i){if(!Ss&&(Wn(),!Ss))return;let t=ae==="home",e=t?0:V.stage;ke+=i,ur.value=ke,Ts=Ve(0,Ts-i),oa-=i,fr.value=t||ze(V)||St.stun?0:1,Cs-=i,As-=i,ii-=i,zt("toast",Cs>0),zt("report",As>0),K.clearRect(0,0,Vt,Ht),ld(t?"slime":cn(V).type);let n=t?1:Qe(V);if(t){let s=Vt>Ht,r=Ve(1,Je(s?Vt*.145:Vt*.277,Ht*.265)),a=Ht/(2*Math.tan(23*tn/180)*r);Qt.setViewOffset(Vt,Ht,s?-Vt*.203:0,s?-Ht*.052:Ht*.132,Vt,Ht),Qt.fov=46,Qt.position.set(0,0,a),Qt.lookAt(0,0,0),dn.position.set(.05,-.85,0),dn.position.y+=me(1.7*ke)*.019,dn.rotation.set(-.04+me(ke)*.014,2.73+Xf+.2*me(ke*.74),.036*me(ke),"YXZ"),dn.scale.setScalar(1.26),An=0}else{Qt.clearViewOffset(),vs=Ve(n*.79,vs),vs+=(n-vs)*(1-Math.exp(-i*2.7));let s=vs,r=St.dashing>0;dn.scale.setScalar(n*(1+Ve(0,ii)*.086+Ce*.45)),dn.position.set(V.x,V.y+n*(V.form<0?.125*(1+me(7*ke)):.027*(1+me(21*ke)))+n*(St.flash*3+(St.type==="ying"&&St.buff?1.4:0)),V.z),dn.rotation.set(0,-V.a,-(St.bank||0)*.026,"YXZ"),An+=Zi(An,V.a)*(1-Math.exp(-i*4.9));let a=(Vt<Ht?Ve(8.8,5.65*Ht/Vt):8.42)*(1.32-.34*Vi(V)+.32*Ve(0,1-Vi(V)*8)*(e?1:0)),o=An+.17+1.82*Math.sin(Ce*tn*.5),l=a*(Vt<Ht?.48:.465)*(1-.76*Ce)+.86;Qt.position.set(V.x-me(o)*a*s,V.y+l*s,V.z+$e(o)*a*s),Qt.lookAt(V.x+me(An)*s*2.4,V.y+1.32*s,V.z-$e(An)*s*2.4),Qt.fov+=((r?58:49)-Qt.fov)*(1-Math.exp(-8*i)),ae==="play"&&Lx()}Qt.near=.045*n,Qt.far=110*n,Qt.updateProjectionMatrix(),Qt.updateMatrixWorld(),Nx(n),Fx(n),Sh(V,n,ke,An,t,Ce),Gf&&Cn.setClearColor(pn.fog.color,1),Sr.forEach(s=>s.visible=!1),t?(vh(106,0,0,1.13),Sr[106].position.y=-.861):od(n),Cn.render(pn,Qt)}var yh=0,fh=0,Do=!1,Mh=0;function cd(i){requestAnimationFrame(cd);let t=(i-yh)*.001,e=Je(.05,Ve(0,t));if(yh=i,document.hidden||Do)return;let[n,s]=qf();if(n>=16&&s>=16&&(n!==dh||s!==ph||!Ss)&&(Wn(),Fe&&!Ei&&wr(0)),!!Ss){if(Ei){Ix(e);return}if(Fe){qn.reset();return}if(qn.sample(t*1e3)&&Wn(),ge){zf(e);return}if(ae==="play"){if(St.tick(e,Px()),Fe)return;if(ge){zf(0);return}fh+=e,fh>3&&(Ne(),fh=0)}ae==="end"&&(Ce=Je(1,Ce+e/4.8),Ce===1&&Cx()),wr(e)}}Ke.addEventListener("webglcontextlost",i=>{i.preventDefault(),qn.set(2),Do=!0,Ne(),zt("load",!0),ye("load","\u6062\u590D\u753B\u9762\u4E2D\u2026"),clearTimeout(Mh),Mh=setTimeout(()=>{Do&&Uo("\u753B\u9762\u4E2D\u65AD\uFF0C\u70B9\u51FB\u91CD\u65B0\u52A0\u8F7D\u5373\u53EF\u7EE7\u7EED\uFF08\u8FDB\u5EA6\u5DF2\u4FDD\u5B58\uFF09")},4e3)});Ke.addEventListener("webglcontextrestored",()=>{clearTimeout(Mh),Do=!1,No(),zt("load",!1)});document.addEventListener("visibilitychange",()=>{qn.reset(),yh=performance.now(),document.hidden?(Ai(),Ho(),Ne(),ae==="play"&&!Fe&&Lh()):No()});window.addEventListener("pagehide",Ne);window.addEventListener("blur",Ai);try{ha(),wr(0),zt("load",!1),zo||Ch(),requestAnimationFrame(cd)}catch(i){throw Uo("\u542F\u52A8\u9047\u5230\u5F02\u5E38\uFF0C\u70B9\u51FB\u91CD\u65B0\u52A0\u8F7D\u91CD\u8BD5"),i}})();
