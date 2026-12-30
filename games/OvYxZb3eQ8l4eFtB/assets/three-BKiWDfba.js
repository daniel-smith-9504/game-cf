var lp=Object.defineProperty;var hp=(i,t)=>{for(var e in t)lp(i,e,{get:t[e],enumerable:!0})};var Fl="169";var up=0,tu=1,fp=2;var zl=1,dp=2,ii=3,Dn=0,Ge=1,cn=2,wi=0,bs=1,eu=2,nu=3,iu=4,pp=5,Wi=100,mp=101,gp=102,xp=103,vp=104,yp=200,_p=201,Mp=202,bp=203,dc=204,pc=205,Sp=206,wp=207,Tp=208,Ap=209,Ep=210,Cp=211,Rp=212,Pp=213,Ip=214,mc=0,gc=1,xc=2,As=3,vc=4,yc=5,_c=6,Mc=7,Yo=0,Up=1,Lp=2,Ti=0,Dp=1,Np=2,Fp=3,zp=4,Op=5,Bp=6,kp=7;var af=300,Es=301,Cs=302,bc=303,Sc=304,Zo=306,Yi=1e3,ri=1001,wc=1002,hn=1003,Vp=1004;var qr=1005;var ln=1006,La=1007;var Si=1008;var ai=1009,cf=1010,lf=1011,rr=1012,Ol=1013,Zi=1014,Gn=1015,br=1016,Bl=1017,kl=1018,Rs=1020,hf=35902,uf=1021,ff=1022,Ln=1023,df=1024,pf=1025,Ss=1026,Ps=1027,Vl=1028,Gl=1029,mf=1030,Hl=1031;var Wl=1033,yo=33776,_o=33777,Mo=33778,bo=33779,Tc=35840,Ac=35841,Ec=35842,Cc=35843,Rc=36196,Pc=37492,Ic=37496,Uc=37808,Lc=37809,Dc=37810,Nc=37811,Fc=37812,zc=37813,Oc=37814,Bc=37815,kc=37816,Vc=37817,Gc=37818,Hc=37819,Wc=37820,Xc=37821,So=36492,qc=36494,Yc=36495,gf=36283,Zc=36284,Jc=36285,$c=36286;var To=2300,jc=2301,Da=2302,su=2400,ru=2401,ou=2402;var Gp=3200,Xl=3201;var Jo=0,Hp=1,bi="",xn="srgb",Pi="srgb-linear",ql="display-p3",$o="display-p3-linear",Ao="linear",xe="srgb",Eo="rec709",Co="p3";var rs=7680;var au=519,Wp=512,Xp=513,qp=514,xf=515,Yp=516,Zp=517,Jp=518,$p=519,cu=35044,pe=35048;var lu="300 es",oi=2e3,Ro=2001,Ai=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){if(this._listeners===void 0)return!1;let n=this._listeners;return n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){if(this._listeners===void 0)return;let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}}dispatchEvent(t){if(this._listeners===void 0)return;let n=this._listeners[t.type];if(n!==void 0){t.target=this;let s=n.slice(0);for(let r=0,o=s.length;r<o;r++)s[r].call(this,t);t.target=null}}},qe=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"],hu=1234567,tr=Math.PI/180,or=180/Math.PI;function Ns(){let i=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(qe[i&255]+qe[i>>8&255]+qe[i>>16&255]+qe[i>>24&255]+"-"+qe[t&255]+qe[t>>8&255]+"-"+qe[t>>16&15|64]+qe[t>>24&255]+"-"+qe[e&63|128]+qe[e>>8&255]+"-"+qe[e>>16&255]+qe[e>>24&255]+qe[n&255]+qe[n>>8&255]+qe[n>>16&255]+qe[n>>24&255]).toLowerCase()}function Ve(i,t,e){return Math.max(t,Math.min(e,i))}function Yl(i,t){return(i%t+t)%t}function jp(i,t,e,n,s){return n+(i-t)*(s-n)/(e-t)}function Kp(i,t,e){return i!==t?(e-i)/(t-i):0}function er(i,t,e){return(1-e)*i+e*t}function Qp(i,t,e,n){return er(i,t,1-Math.exp(-e*n))}function t0(i,t=1){return t-Math.abs(Yl(i,t*2)-t)}function e0(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*(3-2*i))}function n0(i,t,e){return i<=t?0:i>=e?1:(i=(i-t)/(e-t),i*i*i*(i*(i*6-15)+10))}function i0(i,t){return i+Math.floor(Math.random()*(t-i+1))}function s0(i,t){return i+Math.random()*(t-i)}function r0(i){return i*(.5-Math.random())}function o0(i){i!==void 0&&(hu=i);let t=hu+=1831565813;return t=Math.imul(t^t>>>15,t|1),t^=t+Math.imul(t^t>>>7,t|61),((t^t>>>14)>>>0)/4294967296}function a0(i){return i*tr}function c0(i){return i*or}function l0(i){return(i&i-1)===0&&i!==0}function h0(i){return Math.pow(2,Math.ceil(Math.log(i)/Math.LN2))}function u0(i){return Math.pow(2,Math.floor(Math.log(i)/Math.LN2))}function f0(i,t,e,n,s){let r=Math.cos,o=Math.sin,a=r(e/2),c=o(e/2),l=r((t+n)/2),h=o((t+n)/2),u=r((t-n)/2),f=o((t-n)/2),d=r((n-t)/2),m=o((n-t)/2);switch(s){case"XYX":i.set(a*h,c*u,c*f,a*l);break;case"YZY":i.set(c*f,a*h,c*u,a*l);break;case"ZXZ":i.set(c*u,c*f,a*h,a*l);break;case"XZX":i.set(a*h,c*m,c*d,a*l);break;case"YXY":i.set(c*d,a*h,c*m,a*l);break;case"ZYZ":i.set(c*m,c*d,a*h,a*l);break;default:console.warn("THREE.MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+s)}}function _s(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return i/4294967295;case Uint16Array:return i/65535;case Uint8Array:return i/255;case Int32Array:return Math.max(i/2147483647,-1);case Int16Array:return Math.max(i/32767,-1);case Int8Array:return Math.max(i/127,-1);default:throw new Error("Invalid component type.")}}function tn(i,t){switch(t.constructor){case Float32Array:return i;case Uint32Array:return Math.round(i*4294967295);case Uint16Array:return Math.round(i*65535);case Uint8Array:return Math.round(i*255);case Int32Array:return Math.round(i*2147483647);case Int16Array:return Math.round(i*32767);case Int8Array:return Math.round(i*127);default:throw new Error("Invalid component type.")}}var Ae={DEG2RAD:tr,RAD2DEG:or,generateUUID:Ns,clamp:Ve,euclideanModulo:Yl,mapLinear:jp,inverseLerp:Kp,lerp:er,damp:Qp,pingpong:t0,smoothstep:e0,smootherstep:n0,randInt:i0,randFloat:s0,randFloatSpread:r0,seededRandom:o0,degToRad:a0,radToDeg:c0,isPowerOfTwo:l0,ceilPowerOfTwo:h0,floorPowerOfTwo:u0,setQuaternionFromProperEuler:f0,normalize:tn,denormalize:_s},Mt=class i{constructor(t=0,e=0){i.prototype.isVector2=!0,this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6],this.y=s[1]*e+s[4]*n+s[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Ve(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),s=Math.sin(e),r=this.x-t.x,o=this.y-t.y;return this.x=r*n-o*s+t.x,this.y=r*s+o*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Vt=class i{constructor(t,e,n,s,r,o,a,c,l){i.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,c,l)}set(t,e,n,s,r,o,a,c,l){let h=this.elements;return h[0]=t,h[1]=s,h[2]=a,h[3]=e,h[4]=r,h[5]=c,h[6]=n,h[7]=o,h[8]=l,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[3],c=n[6],l=n[1],h=n[4],u=n[7],f=n[2],d=n[5],m=n[8],x=s[0],g=s[3],p=s[6],y=s[1],v=s[4],M=s[7],R=s[2],A=s[5],T=s[8];return r[0]=o*x+a*y+c*R,r[3]=o*g+a*v+c*A,r[6]=o*p+a*M+c*T,r[1]=l*x+h*y+u*R,r[4]=l*g+h*v+u*A,r[7]=l*p+h*M+u*T,r[2]=f*x+d*y+m*R,r[5]=f*g+d*v+m*A,r[8]=f*p+d*M+m*T,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8];return e*o*h-e*a*l-n*r*h+n*a*c+s*r*l-s*o*c}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],u=h*o-a*l,f=a*c-h*r,d=l*r-o*c,m=e*u+n*f+s*d;if(m===0)return this.set(0,0,0,0,0,0,0,0,0);let x=1/m;return t[0]=u*x,t[1]=(s*l-h*n)*x,t[2]=(a*n-s*o)*x,t[3]=f*x,t[4]=(h*e-s*c)*x,t[5]=(s*r-a*e)*x,t[6]=d*x,t[7]=(n*c-l*e)*x,t[8]=(o*e-n*r)*x,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,s,r,o,a){let c=Math.cos(r),l=Math.sin(r);return this.set(n*c,n*l,-n*(c*o+l*a)+o+t,-s*l,s*c,-s*(-l*o+c*a)+a+e,0,0,1),this}scale(t,e){return this.premultiply(Na.makeScale(t,e)),this}rotate(t){return this.premultiply(Na.makeRotation(-t)),this}translate(t,e){return this.premultiply(Na.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<9;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Na=new Vt;function vf(i){for(let t=i.length-1;t>=0;--t)if(i[t]>=65535)return!0;return!1}function ar(i){return document.createElementNS("http://www.w3.org/1999/xhtml",i)}function d0(){let i=ar("canvas");return i.style.display="block",i}var uu={};function wo(i){i in uu||(uu[i]=!0,console.warn(i))}function p0(i,t,e){return new Promise(function(n,s){function r(){switch(i.clientWaitSync(t,i.SYNC_FLUSH_COMMANDS_BIT,0)){case i.WAIT_FAILED:s();break;case i.TIMEOUT_EXPIRED:setTimeout(r,e);break;default:n()}}setTimeout(r,e)})}function m0(i){let t=i.elements;t[2]=.5*t[2]+.5*t[3],t[6]=.5*t[6]+.5*t[7],t[10]=.5*t[10]+.5*t[11],t[14]=.5*t[14]+.5*t[15]}function g0(i){let t=i.elements;t[11]===-1?(t[10]=-t[10]-1,t[14]=-t[14]):(t[10]=-t[10],t[14]=-t[14]+1)}var fu=new Vt().set(.8224621,.177538,0,.0331941,.9668058,0,.0170827,.0723974,.9105199),du=new Vt().set(1.2249401,-.2249404,0,-.0420569,1.0420571,0,-.0196376,-.0786361,1.0982735),Xs={[Pi]:{transfer:Ao,primaries:Eo,luminanceCoefficients:[.2126,.7152,.0722],toReference:i=>i,fromReference:i=>i},[xn]:{transfer:xe,primaries:Eo,luminanceCoefficients:[.2126,.7152,.0722],toReference:i=>i.convertSRGBToLinear(),fromReference:i=>i.convertLinearToSRGB()},[$o]:{transfer:Ao,primaries:Co,luminanceCoefficients:[.2289,.6917,.0793],toReference:i=>i.applyMatrix3(du),fromReference:i=>i.applyMatrix3(fu)},[ql]:{transfer:xe,primaries:Co,luminanceCoefficients:[.2289,.6917,.0793],toReference:i=>i.convertSRGBToLinear().applyMatrix3(du),fromReference:i=>i.applyMatrix3(fu).convertLinearToSRGB()}},x0=new Set([Pi,$o]),oe={enabled:!0,_workingColorSpace:Pi,get workingColorSpace(){return this._workingColorSpace},set workingColorSpace(i){if(!x0.has(i))throw new Error(`Unsupported working color space, "${i}".`);this._workingColorSpace=i},convert:function(i,t,e){if(this.enabled===!1||t===e||!t||!e)return i;let n=Xs[t].toReference,s=Xs[e].fromReference;return s(n(i))},fromWorkingColorSpace:function(i,t){return this.convert(i,this._workingColorSpace,t)},toWorkingColorSpace:function(i,t){return this.convert(i,t,this._workingColorSpace)},getPrimaries:function(i){return Xs[i].primaries},getTransfer:function(i){return i===bi?Ao:Xs[i].transfer},getLuminanceCoefficients:function(i,t=this._workingColorSpace){return i.fromArray(Xs[t].luminanceCoefficients)}};function ws(i){return i<.04045?i*.0773993808:Math.pow(i*.9478672986+.0521327014,2.4)}function Fa(i){return i<.0031308?i*12.92:1.055*Math.pow(i,.41666)-.055}var os,Kc=class{static getDataURL(t){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement=="undefined")return t.src;let e;if(t instanceof HTMLCanvasElement)e=t;else{os===void 0&&(os=ar("canvas")),os.width=t.width,os.height=t.height;let n=os.getContext("2d");t instanceof ImageData?n.putImageData(t,0,0):n.drawImage(t,0,0,t.width,t.height),e=os}return e.width>2048||e.height>2048?(console.warn("THREE.ImageUtils.getDataURL: Image converted to jpg for performance reasons",t),e.toDataURL("image/jpeg",.6)):e.toDataURL("image/png")}static sRGBToLinear(t){if(typeof HTMLImageElement!="undefined"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&t instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&t instanceof ImageBitmap){let e=ar("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let s=n.getImageData(0,0,t.width,t.height),r=s.data;for(let o=0;o<r.length;o++)r[o]=ws(r[o]/255)*255;return n.putImageData(s,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(ws(e[n]/255)*255):e[n]=ws(e[n]);return{data:e,width:t.width,height:t.height}}else return console.warn("THREE.ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},v0=0,Po=class{constructor(t=null){this.isSource=!0,Object.defineProperty(this,"id",{value:v0++}),this.uuid=Ns(),this.data=t,this.dataReady=!0,this.version=0}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},s=this.data;if(s!==null){let r;if(Array.isArray(s)){r=[];for(let o=0,a=s.length;o<a;o++)s[o].isDataTexture?r.push(za(s[o].image)):r.push(za(s[o]))}else r=za(s);n.url=r}return e||(t.images[this.uuid]=n),n}};function za(i){return typeof HTMLImageElement!="undefined"&&i instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&i instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&i instanceof ImageBitmap?Kc.getDataURL(i):i.data?{data:Array.from(i.data),width:i.width,height:i.height,type:i.data.constructor.name}:(console.warn("THREE.Texture: Unable to serialize Texture."),{})}var y0=0,sn=class i extends Ai{constructor(t=i.DEFAULT_IMAGE,e=i.DEFAULT_MAPPING,n=ri,s=ri,r=ln,o=Si,a=Ln,c=ai,l=i.DEFAULT_ANISOTROPY,h=bi){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:y0++}),this.uuid=Ns(),this.name="",this.source=new Po(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=s,this.magFilter=r,this.minFilter=o,this.anisotropy=l,this.format=a,this.internalFormat=null,this.type=c,this.offset=new Mt(0,0),this.repeat=new Mt(1,1),this.center=new Mt(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Vt,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.version=0,this.onUpdate=null,this.isRenderTargetTexture=!1,this.pmremVersion=0}get image(){return this.source.data}set image(t=null){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.6,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==af)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Yi:t.x=t.x-Math.floor(t.x);break;case ri:t.x=t.x<0?0:1;break;case wc:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Yi:t.y=t.y-Math.floor(t.y);break;case ri:t.y=t.y<0?0:1;break;case wc:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};sn.DEFAULT_IMAGE=null;sn.DEFAULT_MAPPING=af;sn.DEFAULT_ANISOTROPY=1;var he=class i{constructor(t=0,e=0,n=0,s=1){i.prototype.isVector4=!0,this.x=t,this.y=e,this.z=n,this.w=s}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,s){return this.x=t,this.y=e,this.z=n,this.w=s,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=this.w,o=t.elements;return this.x=o[0]*e+o[4]*n+o[8]*s+o[12]*r,this.y=o[1]*e+o[5]*n+o[9]*s+o[13]*r,this.z=o[2]*e+o[6]*n+o[10]*s+o[14]*r,this.w=o[3]*e+o[7]*n+o[11]*s+o[15]*r,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,s,r,c=t.elements,l=c[0],h=c[4],u=c[8],f=c[1],d=c[5],m=c[9],x=c[2],g=c[6],p=c[10];if(Math.abs(h-f)<.01&&Math.abs(u-x)<.01&&Math.abs(m-g)<.01){if(Math.abs(h+f)<.1&&Math.abs(u+x)<.1&&Math.abs(m+g)<.1&&Math.abs(l+d+p-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let v=(l+1)/2,M=(d+1)/2,R=(p+1)/2,A=(h+f)/4,T=(u+x)/4,P=(m+g)/4;return v>M&&v>R?v<.01?(n=0,s=.707106781,r=.707106781):(n=Math.sqrt(v),s=A/n,r=T/n):M>R?M<.01?(n=.707106781,s=0,r=.707106781):(s=Math.sqrt(M),n=A/s,r=P/s):R<.01?(n=.707106781,s=.707106781,r=0):(r=Math.sqrt(R),n=T/r,s=P/r),this.set(n,s,r,e),this}let y=Math.sqrt((g-m)*(g-m)+(u-x)*(u-x)+(f-h)*(f-h));return Math.abs(y)<.001&&(y=1),this.x=(g-m)/y,this.y=(u-x)/y,this.z=(f-h)/y,this.w=Math.acos((l+d+p-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this.w=Math.max(t.w,Math.min(e.w,this.w)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this.w=Math.max(t,Math.min(e,this.w)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}},Qc=class extends Ai{constructor(t=1,e=1,n={}){super(),this.isRenderTarget=!0,this.width=t,this.height=e,this.depth=1,this.scissor=new he(0,0,t,e),this.scissorTest=!1,this.viewport=new he(0,0,t,e);let s={width:t,height:e,depth:1};n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:ln,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1},n);let r=new sn(s,n.mapping,n.wrapS,n.wrapT,n.magFilter,n.minFilter,n.format,n.type,n.anisotropy,n.colorSpace);r.flipY=!1,r.generateMipmaps=n.generateMipmaps,r.internalFormat=n.internalFormat,this.textures=[];let o=n.count;for(let a=0;a<o;a++)this.textures[a]=r.clone(),this.textures[a].isRenderTargetTexture=!0;this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this.depthTexture=n.depthTexture,this.samples=n.samples}get texture(){return this.textures[0]}set texture(t){this.textures[0]=t}setSize(t,e,n=1){if(this.width!==t||this.height!==e||this.depth!==n){this.width=t,this.height=e,this.depth=n;for(let s=0,r=this.textures.length;s<r;s++)this.textures[s].image.width=t,this.textures[s].image.height=e,this.textures[s].image.depth=n;this.dispose()}this.viewport.set(0,0,t,e),this.scissor.set(0,0,t,e)}clone(){return new this.constructor().copy(this)}copy(t){this.width=t.width,this.height=t.height,this.depth=t.depth,this.scissor.copy(t.scissor),this.scissorTest=t.scissorTest,this.viewport.copy(t.viewport),this.textures.length=0;for(let n=0,s=t.textures.length;n<s;n++)this.textures[n]=t.textures[n].clone(),this.textures[n].isRenderTargetTexture=!0;let e=Object.assign({},t.texture.image);return this.texture.source=new Po(e),this.depthBuffer=t.depthBuffer,this.stencilBuffer=t.stencilBuffer,this.resolveDepthBuffer=t.resolveDepthBuffer,this.resolveStencilBuffer=t.resolveStencilBuffer,t.depthTexture!==null&&(this.depthTexture=t.depthTexture.clone()),this.samples=t.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}},ci=class extends Qc{constructor(t=1,e=1,n={}){super(t,e,n),this.isWebGLRenderTarget=!0}},Io=class extends sn{constructor(t=null,e=1,n=1,s=1){super(null),this.isDataArrayTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=hn,this.minFilter=hn,this.wrapR=ri,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(t){this.layerUpdates.add(t)}clearLayerUpdates(){this.layerUpdates.clear()}};var tl=class extends sn{constructor(t=null,e=1,n=1,s=1){super(null),this.isData3DTexture=!0,this.image={data:t,width:e,height:n,depth:s},this.magFilter=hn,this.minFilter=hn,this.wrapR=ri,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var An=class{constructor(t=0,e=0,n=0,s=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=s}static slerpFlat(t,e,n,s,r,o,a){let c=n[s+0],l=n[s+1],h=n[s+2],u=n[s+3],f=r[o+0],d=r[o+1],m=r[o+2],x=r[o+3];if(a===0){t[e+0]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u;return}if(a===1){t[e+0]=f,t[e+1]=d,t[e+2]=m,t[e+3]=x;return}if(u!==x||c!==f||l!==d||h!==m){let g=1-a,p=c*f+l*d+h*m+u*x,y=p>=0?1:-1,v=1-p*p;if(v>Number.EPSILON){let R=Math.sqrt(v),A=Math.atan2(R,p*y);g=Math.sin(g*A)/R,a=Math.sin(a*A)/R}let M=a*y;if(c=c*g+f*M,l=l*g+d*M,h=h*g+m*M,u=u*g+x*M,g===1-a){let R=1/Math.sqrt(c*c+l*l+h*h+u*u);c*=R,l*=R,h*=R,u*=R}}t[e]=c,t[e+1]=l,t[e+2]=h,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,s,r,o){let a=n[s],c=n[s+1],l=n[s+2],h=n[s+3],u=r[o],f=r[o+1],d=r[o+2],m=r[o+3];return t[e]=a*m+h*u+c*d-l*f,t[e+1]=c*m+h*f+l*u-a*d,t[e+2]=l*m+h*d+a*f-c*u,t[e+3]=h*m-a*u-c*f-l*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,s){return this._x=t,this._y=e,this._z=n,this._w=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,s=t._y,r=t._z,o=t._order,a=Math.cos,c=Math.sin,l=a(n/2),h=a(s/2),u=a(r/2),f=c(n/2),d=c(s/2),m=c(r/2);switch(o){case"XYZ":this._x=f*h*u+l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u-f*d*m;break;case"YXZ":this._x=f*h*u+l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u+f*d*m;break;case"ZXY":this._x=f*h*u-l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u-f*d*m;break;case"ZYX":this._x=f*h*u-l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u+f*d*m;break;case"YZX":this._x=f*h*u+l*d*m,this._y=l*d*u+f*h*m,this._z=l*h*m-f*d*u,this._w=l*h*u-f*d*m;break;case"XZY":this._x=f*h*u-l*d*m,this._y=l*d*u-f*h*m,this._z=l*h*m+f*d*u,this._w=l*h*u+f*d*m;break;default:console.warn("THREE.Quaternion: .setFromEuler() encountered an unknown order: "+o)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,s=Math.sin(n);return this._x=t.x*s,this._y=t.y*s,this._z=t.z*s,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],s=e[4],r=e[8],o=e[1],a=e[5],c=e[9],l=e[2],h=e[6],u=e[10],f=n+a+u;if(f>0){let d=.5/Math.sqrt(f+1);this._w=.25/d,this._x=(h-c)*d,this._y=(r-l)*d,this._z=(o-s)*d}else if(n>a&&n>u){let d=2*Math.sqrt(1+n-a-u);this._w=(h-c)/d,this._x=.25*d,this._y=(s+o)/d,this._z=(r+l)/d}else if(a>u){let d=2*Math.sqrt(1+a-n-u);this._w=(r-l)/d,this._x=(s+o)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+u-n-a);this._w=(o-s)/d,this._x=(r+l)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<Number.EPSILON?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Ve(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let s=Math.min(1,e/n);return this.slerp(t,s),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,s=t._y,r=t._z,o=t._w,a=e._x,c=e._y,l=e._z,h=e._w;return this._x=n*h+o*a+s*l-r*c,this._y=s*h+o*c+r*a-n*l,this._z=r*h+o*l+n*c-s*a,this._w=o*h-n*a-s*c-r*l,this._onChangeCallback(),this}slerp(t,e){if(e===0)return this;if(e===1)return this.copy(t);let n=this._x,s=this._y,r=this._z,o=this._w,a=o*t._w+n*t._x+s*t._y+r*t._z;if(a<0?(this._w=-t._w,this._x=-t._x,this._y=-t._y,this._z=-t._z,a=-a):this.copy(t),a>=1)return this._w=o,this._x=n,this._y=s,this._z=r,this;let c=1-a*a;if(c<=Number.EPSILON){let d=1-e;return this._w=d*o+e*this._w,this._x=d*n+e*this._x,this._y=d*s+e*this._y,this._z=d*r+e*this._z,this.normalize(),this}let l=Math.sqrt(c),h=Math.atan2(l,a),u=Math.sin((1-e)*h)/l,f=Math.sin(e*h)/l;return this._w=o*u+this._w*f,this._x=n*u+this._x*f,this._y=s*u+this._y*f,this._z=r*u+this._z*f,this._onChangeCallback(),this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),s=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(s*Math.sin(t),s*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},E=class i{constructor(t=0,e=0,n=0){i.prototype.isVector3=!0,this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(pu.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(pu.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*s,this.y=r[1]*e+r[4]*n+r[7]*s,this.z=r[2]*e+r[5]*n+r[8]*s,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,s=this.z,r=t.elements,o=1/(r[3]*e+r[7]*n+r[11]*s+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*s+r[12])*o,this.y=(r[1]*e+r[5]*n+r[9]*s+r[13])*o,this.z=(r[2]*e+r[6]*n+r[10]*s+r[14])*o,this}applyQuaternion(t){let e=this.x,n=this.y,s=this.z,r=t.x,o=t.y,a=t.z,c=t.w,l=2*(o*s-a*n),h=2*(a*e-r*s),u=2*(r*n-o*e);return this.x=e+c*l+o*u-a*h,this.y=n+c*h+a*l-r*u,this.z=s+c*u+r*h-o*l,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,s=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*s,this.y=r[1]*e+r[5]*n+r[9]*s,this.z=r[2]*e+r[6]*n+r[10]*s,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Math.max(t.x,Math.min(e.x,this.x)),this.y=Math.max(t.y,Math.min(e.y,this.y)),this.z=Math.max(t.z,Math.min(e.z,this.z)),this}clampScalar(t,e){return this.x=Math.max(t,Math.min(e,this.x)),this.y=Math.max(t,Math.min(e,this.y)),this.z=Math.max(t,Math.min(e,this.z)),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Math.max(t,Math.min(e,n)))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,s=t.y,r=t.z,o=e.x,a=e.y,c=e.z;return this.x=s*c-r*a,this.y=r*o-n*c,this.z=n*a-s*o,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Oa.copy(this).projectOnVector(t),this.sub(Oa)}reflect(t){return this.sub(Oa.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Ve(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,s=this.z-t.z;return e*e+n*n+s*s}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let s=Math.sin(e)*t;return this.x=s*Math.sin(n),this.y=Math.cos(e)*t,this.z=s*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),s=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=s,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Oa=new E,pu=new An,Oe=class{constructor(t=new E(1/0,1/0,1/0),e=new E(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Pn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Pn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Pn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0)for(let o=0,a=r.count;o<a;o++)t.isMesh===!0?t.getVertexPosition(o,Pn):Pn.fromBufferAttribute(r,o),Pn.applyMatrix4(t.matrixWorld),this.expandByPoint(Pn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Yr.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),Yr.copy(n.boundingBox)),Yr.applyMatrix4(t.matrixWorld),this.union(Yr)}let s=t.children;for(let r=0,o=s.length;r<o;r++)this.expandByObject(s[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Pn),Pn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(qs),Zr.subVectors(this.max,qs),as.subVectors(t.a,qs),cs.subVectors(t.b,qs),ls.subVectors(t.c,qs),gi.subVectors(cs,as),xi.subVectors(ls,cs),zi.subVectors(as,ls);let e=[0,-gi.z,gi.y,0,-xi.z,xi.y,0,-zi.z,zi.y,gi.z,0,-gi.x,xi.z,0,-xi.x,zi.z,0,-zi.x,-gi.y,gi.x,0,-xi.y,xi.x,0,-zi.y,zi.x,0];return!Ba(e,as,cs,ls,Zr)||(e=[1,0,0,0,1,0,0,0,1],!Ba(e,as,cs,ls,Zr))?!1:(Jr.crossVectors(gi,xi),e=[Jr.x,Jr.y,Jr.z],Ba(e,as,cs,ls,Zr))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Pn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Pn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(Kn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),Kn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),Kn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),Kn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),Kn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),Kn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),Kn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),Kn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(Kn),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}},Kn=[new E,new E,new E,new E,new E,new E,new E,new E],Pn=new E,Yr=new Oe,as=new E,cs=new E,ls=new E,gi=new E,xi=new E,zi=new E,qs=new E,Zr=new E,Jr=new E,Oi=new E;function Ba(i,t,e,n,s){for(let r=0,o=i.length-3;r<=o;r+=3){Oi.fromArray(i,r);let a=s.x*Math.abs(Oi.x)+s.y*Math.abs(Oi.y)+s.z*Math.abs(Oi.z),c=t.dot(Oi),l=e.dot(Oi),h=n.dot(Oi);if(Math.max(-Math.max(c,l,h),Math.min(c,l,h))>a)return!1}return!0}var _0=new Oe,Ys=new E,ka=new E,Pe=class{constructor(t=new E,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):_0.setFromPoints(t).getCenter(n);let s=0;for(let r=0,o=t.length;r<o;r++)s=Math.max(s,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(s),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ys.subVectors(t,this.center);let e=Ys.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),s=(n-this.radius)*.5;this.center.addScaledVector(Ys,s/n),this.radius+=s}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(ka.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ys.copy(t.center).add(ka)),this.expandByPoint(Ys.copy(t.center).sub(ka))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}},Qn=new E,Va=new E,$r=new E,vi=new E,Ga=new E,jr=new E,Ha=new E,Uo=class{constructor(t=new E,e=new E(0,0,-1)){this.origin=t,this.direction=e}set(t,e){return this.origin.copy(t),this.direction.copy(e),this}copy(t){return this.origin.copy(t.origin),this.direction.copy(t.direction),this}at(t,e){return e.copy(this.origin).addScaledVector(this.direction,t)}lookAt(t){return this.direction.copy(t).sub(this.origin).normalize(),this}recast(t){return this.origin.copy(this.at(t,Qn)),this}closestPointToPoint(t,e){e.subVectors(t,this.origin);let n=e.dot(this.direction);return n<0?e.copy(this.origin):e.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(t){return Math.sqrt(this.distanceSqToPoint(t))}distanceSqToPoint(t){let e=Qn.subVectors(t,this.origin).dot(this.direction);return e<0?this.origin.distanceToSquared(t):(Qn.copy(this.origin).addScaledVector(this.direction,e),Qn.distanceToSquared(t))}distanceSqToSegment(t,e,n,s){Va.copy(t).add(e).multiplyScalar(.5),$r.copy(e).sub(t).normalize(),vi.copy(this.origin).sub(Va);let r=t.distanceTo(e)*.5,o=-this.direction.dot($r),a=vi.dot(this.direction),c=-vi.dot($r),l=vi.lengthSq(),h=Math.abs(1-o*o),u,f,d,m;if(h>0)if(u=o*c-a,f=o*a-c,m=r*h,u>=0)if(f>=-m)if(f<=m){let x=1/h;u*=x,f*=x,d=u*(u+o*f+2*a)+f*(o*u+f+2*c)+l}else f=r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*c)+l;else f=-r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*c)+l;else f<=-m?(u=Math.max(0,-(-o*r+a)),f=u>0?-r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l):f<=m?(u=0,f=Math.min(Math.max(-r,-c),r),d=f*(f+2*c)+l):(u=Math.max(0,-(o*r+a)),f=u>0?r:Math.min(Math.max(-r,-c),r),d=-u*u+f*(f+2*c)+l);else f=o>0?-r:r,u=Math.max(0,-(o*f+a)),d=-u*u+f*(f+2*c)+l;return n&&n.copy(this.origin).addScaledVector(this.direction,u),s&&s.copy(Va).addScaledVector($r,f),d}intersectSphere(t,e){Qn.subVectors(t.center,this.origin);let n=Qn.dot(this.direction),s=Qn.dot(Qn)-n*n,r=t.radius*t.radius;if(s>r)return null;let o=Math.sqrt(r-s),a=n-o,c=n+o;return c<0?null:a<0?this.at(c,e):this.at(a,e)}intersectsSphere(t){return this.distanceSqToPoint(t.center)<=t.radius*t.radius}distanceToPlane(t){let e=t.normal.dot(this.direction);if(e===0)return t.distanceToPoint(this.origin)===0?0:null;let n=-(this.origin.dot(t.normal)+t.constant)/e;return n>=0?n:null}intersectPlane(t,e){let n=this.distanceToPlane(t);return n===null?null:this.at(n,e)}intersectsPlane(t){let e=t.distanceToPoint(this.origin);return e===0||t.normal.dot(this.direction)*e<0}intersectBox(t,e){let n,s,r,o,a,c,l=1/this.direction.x,h=1/this.direction.y,u=1/this.direction.z,f=this.origin;return l>=0?(n=(t.min.x-f.x)*l,s=(t.max.x-f.x)*l):(n=(t.max.x-f.x)*l,s=(t.min.x-f.x)*l),h>=0?(r=(t.min.y-f.y)*h,o=(t.max.y-f.y)*h):(r=(t.max.y-f.y)*h,o=(t.min.y-f.y)*h),n>o||r>s||((r>n||isNaN(n))&&(n=r),(o<s||isNaN(s))&&(s=o),u>=0?(a=(t.min.z-f.z)*u,c=(t.max.z-f.z)*u):(a=(t.max.z-f.z)*u,c=(t.min.z-f.z)*u),n>c||a>s)||((a>n||n!==n)&&(n=a),(c<s||s!==s)&&(s=c),s<0)?null:this.at(n>=0?n:s,e)}intersectsBox(t){return this.intersectBox(t,Qn)!==null}intersectTriangle(t,e,n,s,r){Ga.subVectors(e,t),jr.subVectors(n,t),Ha.crossVectors(Ga,jr);let o=this.direction.dot(Ha),a;if(o>0){if(s)return null;a=1}else if(o<0)a=-1,o=-o;else return null;vi.subVectors(this.origin,t);let c=a*this.direction.dot(jr.crossVectors(vi,jr));if(c<0)return null;let l=a*this.direction.dot(Ga.cross(vi));if(l<0||c+l>o)return null;let h=-a*vi.dot(Ha);return h<0?null:this.at(h/o,r)}applyMatrix4(t){return this.origin.applyMatrix4(t),this.direction.transformDirection(t),this}equals(t){return t.origin.equals(this.origin)&&t.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}},Xt=class i{constructor(t,e,n,s,r,o,a,c,l,h,u,f,d,m,x,g){i.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,s,r,o,a,c,l,h,u,f,d,m,x,g)}set(t,e,n,s,r,o,a,c,l,h,u,f,d,m,x,g){let p=this.elements;return p[0]=t,p[4]=e,p[8]=n,p[12]=s,p[1]=r,p[5]=o,p[9]=a,p[13]=c,p[2]=l,p[6]=h,p[10]=u,p[14]=f,p[3]=d,p[7]=m,p[11]=x,p[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new i().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){let e=this.elements,n=t.elements,s=1/hs.setFromMatrixColumn(t,0).length(),r=1/hs.setFromMatrixColumn(t,1).length(),o=1/hs.setFromMatrixColumn(t,2).length();return e[0]=n[0]*s,e[1]=n[1]*s,e[2]=n[2]*s,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*o,e[9]=n[9]*o,e[10]=n[10]*o,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,s=t.y,r=t.z,o=Math.cos(n),a=Math.sin(n),c=Math.cos(s),l=Math.sin(s),h=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let f=o*h,d=o*u,m=a*h,x=a*u;e[0]=c*h,e[4]=-c*u,e[8]=l,e[1]=d+m*l,e[5]=f-x*l,e[9]=-a*c,e[2]=x-f*l,e[6]=m+d*l,e[10]=o*c}else if(t.order==="YXZ"){let f=c*h,d=c*u,m=l*h,x=l*u;e[0]=f+x*a,e[4]=m*a-d,e[8]=o*l,e[1]=o*u,e[5]=o*h,e[9]=-a,e[2]=d*a-m,e[6]=x+f*a,e[10]=o*c}else if(t.order==="ZXY"){let f=c*h,d=c*u,m=l*h,x=l*u;e[0]=f-x*a,e[4]=-o*u,e[8]=m+d*a,e[1]=d+m*a,e[5]=o*h,e[9]=x-f*a,e[2]=-o*l,e[6]=a,e[10]=o*c}else if(t.order==="ZYX"){let f=o*h,d=o*u,m=a*h,x=a*u;e[0]=c*h,e[4]=m*l-d,e[8]=f*l+x,e[1]=c*u,e[5]=x*l+f,e[9]=d*l-m,e[2]=-l,e[6]=a*c,e[10]=o*c}else if(t.order==="YZX"){let f=o*c,d=o*l,m=a*c,x=a*l;e[0]=c*h,e[4]=x-f*u,e[8]=m*u+d,e[1]=u,e[5]=o*h,e[9]=-a*h,e[2]=-l*h,e[6]=d*u+m,e[10]=f-x*u}else if(t.order==="XZY"){let f=o*c,d=o*l,m=a*c,x=a*l;e[0]=c*h,e[4]=-u,e[8]=l*h,e[1]=f*u+x,e[5]=o*h,e[9]=d*u-m,e[2]=m*u-d,e[6]=a*h,e[10]=x*u+f}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(M0,t,b0)}lookAt(t,e,n){let s=this.elements;return mn.subVectors(t,e),mn.lengthSq()===0&&(mn.z=1),mn.normalize(),yi.crossVectors(n,mn),yi.lengthSq()===0&&(Math.abs(n.z)===1?mn.x+=1e-4:mn.z+=1e-4,mn.normalize(),yi.crossVectors(n,mn)),yi.normalize(),Kr.crossVectors(mn,yi),s[0]=yi.x,s[4]=Kr.x,s[8]=mn.x,s[1]=yi.y,s[5]=Kr.y,s[9]=mn.y,s[2]=yi.z,s[6]=Kr.z,s[10]=mn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,s=e.elements,r=this.elements,o=n[0],a=n[4],c=n[8],l=n[12],h=n[1],u=n[5],f=n[9],d=n[13],m=n[2],x=n[6],g=n[10],p=n[14],y=n[3],v=n[7],M=n[11],R=n[15],A=s[0],T=s[4],P=s[8],z=s[12],_=s[1],S=s[5],F=s[9],B=s[13],H=s[2],Z=s[6],O=s[10],Y=s[14],V=s[3],tt=s[7],ot=s[11],st=s[15];return r[0]=o*A+a*_+c*H+l*V,r[4]=o*T+a*S+c*Z+l*tt,r[8]=o*P+a*F+c*O+l*ot,r[12]=o*z+a*B+c*Y+l*st,r[1]=h*A+u*_+f*H+d*V,r[5]=h*T+u*S+f*Z+d*tt,r[9]=h*P+u*F+f*O+d*ot,r[13]=h*z+u*B+f*Y+d*st,r[2]=m*A+x*_+g*H+p*V,r[6]=m*T+x*S+g*Z+p*tt,r[10]=m*P+x*F+g*O+p*ot,r[14]=m*z+x*B+g*Y+p*st,r[3]=y*A+v*_+M*H+R*V,r[7]=y*T+v*S+M*Z+R*tt,r[11]=y*P+v*F+M*O+R*ot,r[15]=y*z+v*B+M*Y+R*st,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],s=t[8],r=t[12],o=t[1],a=t[5],c=t[9],l=t[13],h=t[2],u=t[6],f=t[10],d=t[14],m=t[3],x=t[7],g=t[11],p=t[15];return m*(+r*c*u-s*l*u-r*a*f+n*l*f+s*a*d-n*c*d)+x*(+e*c*d-e*l*f+r*o*f-s*o*d+s*l*h-r*c*h)+g*(+e*l*u-e*a*d-r*o*u+n*o*d+r*a*h-n*l*h)+p*(-s*a*h-e*c*u+e*a*f+s*o*u-n*o*f+n*c*h)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let s=this.elements;return t.isVector3?(s[12]=t.x,s[13]=t.y,s[14]=t.z):(s[12]=t,s[13]=e,s[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],s=t[2],r=t[3],o=t[4],a=t[5],c=t[6],l=t[7],h=t[8],u=t[9],f=t[10],d=t[11],m=t[12],x=t[13],g=t[14],p=t[15],y=u*g*l-x*f*l+x*c*d-a*g*d-u*c*p+a*f*p,v=m*f*l-h*g*l-m*c*d+o*g*d+h*c*p-o*f*p,M=h*x*l-m*u*l+m*a*d-o*x*d-h*a*p+o*u*p,R=m*u*c-h*x*c-m*a*f+o*x*f+h*a*g-o*u*g,A=e*y+n*v+s*M+r*R;if(A===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let T=1/A;return t[0]=y*T,t[1]=(x*f*r-u*g*r-x*s*d+n*g*d+u*s*p-n*f*p)*T,t[2]=(a*g*r-x*c*r+x*s*l-n*g*l-a*s*p+n*c*p)*T,t[3]=(u*c*r-a*f*r-u*s*l+n*f*l+a*s*d-n*c*d)*T,t[4]=v*T,t[5]=(h*g*r-m*f*r+m*s*d-e*g*d-h*s*p+e*f*p)*T,t[6]=(m*c*r-o*g*r-m*s*l+e*g*l+o*s*p-e*c*p)*T,t[7]=(o*f*r-h*c*r+h*s*l-e*f*l-o*s*d+e*c*d)*T,t[8]=M*T,t[9]=(m*u*r-h*x*r-m*n*d+e*x*d+h*n*p-e*u*p)*T,t[10]=(o*x*r-m*a*r+m*n*l-e*x*l-o*n*p+e*a*p)*T,t[11]=(h*a*r-o*u*r-h*n*l+e*u*l+o*n*d-e*a*d)*T,t[12]=R*T,t[13]=(h*x*s-m*u*s+m*n*f-e*x*f-h*n*g+e*u*g)*T,t[14]=(m*a*s-o*x*s-m*n*c+e*x*c+o*n*g-e*a*g)*T,t[15]=(o*u*s-h*a*s+h*n*c-e*u*c-o*n*f+e*a*f)*T,this}scale(t){let e=this.elements,n=t.x,s=t.y,r=t.z;return e[0]*=n,e[4]*=s,e[8]*=r,e[1]*=n,e[5]*=s,e[9]*=r,e[2]*=n,e[6]*=s,e[10]*=r,e[3]*=n,e[7]*=s,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],s=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,s))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),s=Math.sin(e),r=1-n,o=t.x,a=t.y,c=t.z,l=r*o,h=r*a;return this.set(l*o+n,l*a-s*c,l*c+s*a,0,l*a+s*c,h*a+n,h*c-s*o,0,l*c-s*a,h*c+s*o,r*c*c+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,s,r,o){return this.set(1,n,r,0,t,1,o,0,e,s,1,0,0,0,0,1),this}compose(t,e,n){let s=this.elements,r=e._x,o=e._y,a=e._z,c=e._w,l=r+r,h=o+o,u=a+a,f=r*l,d=r*h,m=r*u,x=o*h,g=o*u,p=a*u,y=c*l,v=c*h,M=c*u,R=n.x,A=n.y,T=n.z;return s[0]=(1-(x+p))*R,s[1]=(d+M)*R,s[2]=(m-v)*R,s[3]=0,s[4]=(d-M)*A,s[5]=(1-(f+p))*A,s[6]=(g+y)*A,s[7]=0,s[8]=(m+v)*T,s[9]=(g-y)*T,s[10]=(1-(f+x))*T,s[11]=0,s[12]=t.x,s[13]=t.y,s[14]=t.z,s[15]=1,this}decompose(t,e,n){let s=this.elements,r=hs.set(s[0],s[1],s[2]).length(),o=hs.set(s[4],s[5],s[6]).length(),a=hs.set(s[8],s[9],s[10]).length();this.determinant()<0&&(r=-r),t.x=s[12],t.y=s[13],t.z=s[14],In.copy(this);let l=1/r,h=1/o,u=1/a;return In.elements[0]*=l,In.elements[1]*=l,In.elements[2]*=l,In.elements[4]*=h,In.elements[5]*=h,In.elements[6]*=h,In.elements[8]*=u,In.elements[9]*=u,In.elements[10]*=u,e.setFromRotationMatrix(In),n.x=r,n.y=o,n.z=a,this}makePerspective(t,e,n,s,r,o,a=oi){let c=this.elements,l=2*r/(e-t),h=2*r/(n-s),u=(e+t)/(e-t),f=(n+s)/(n-s),d,m;if(a===oi)d=-(o+r)/(o-r),m=-2*o*r/(o-r);else if(a===Ro)d=-o/(o-r),m=-o*r/(o-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return c[0]=l,c[4]=0,c[8]=u,c[12]=0,c[1]=0,c[5]=h,c[9]=f,c[13]=0,c[2]=0,c[6]=0,c[10]=d,c[14]=m,c[3]=0,c[7]=0,c[11]=-1,c[15]=0,this}makeOrthographic(t,e,n,s,r,o,a=oi){let c=this.elements,l=1/(e-t),h=1/(n-s),u=1/(o-r),f=(e+t)*l,d=(n+s)*h,m,x;if(a===oi)m=(o+r)*u,x=-2*u;else if(a===Ro)m=r*u,x=-1*u;else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return c[0]=2*l,c[4]=0,c[8]=0,c[12]=-f,c[1]=0,c[5]=2*h,c[9]=0,c[13]=-d,c[2]=0,c[6]=0,c[10]=x,c[14]=-m,c[3]=0,c[7]=0,c[11]=0,c[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let s=0;s<16;s++)if(e[s]!==n[s])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},hs=new E,In=new Xt,M0=new E(0,0,0),b0=new E(1,1,1),yi=new E,Kr=new E,mn=new E,mu=new Xt,gu=new An,un=class i{constructor(t=0,e=0,n=0,s=i.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=s}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,s=this._order){return this._x=t,this._y=e,this._z=n,this._order=s,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let s=t.elements,r=s[0],o=s[4],a=s[8],c=s[1],l=s[5],h=s[9],u=s[2],f=s[6],d=s[10];switch(e){case"XYZ":this._y=Math.asin(Ve(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-o,r)):(this._x=Math.atan2(f,l),this._z=0);break;case"YXZ":this._x=Math.asin(-Ve(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,l)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Ve(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-o,l)):(this._y=0,this._z=Math.atan2(c,r));break;case"ZYX":this._y=Math.asin(-Ve(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(f,d),this._z=Math.atan2(c,r)):(this._x=0,this._z=Math.atan2(-o,l));break;case"YZX":this._z=Math.asin(Ve(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,l),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Ve(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(f,l),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-h,d),this._y=0);break;default:console.warn("THREE.Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return mu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(mu,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return gu.setFromEuler(this),this.setFromQuaternion(gu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};un.DEFAULT_ORDER="XYZ";var Lo=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},S0=0,xu=new E,us=new An,ti=new Xt,Qr=new E,Zs=new E,w0=new E,T0=new An,vu=new E(1,0,0),yu=new E(0,1,0),_u=new E(0,0,1),Mu={type:"added"},A0={type:"removed"},fs={type:"childadded",child:null},Wa={type:"childremoved",child:null},ye=class i extends Ai{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:S0++}),this.uuid=Ns(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=i.DEFAULT_UP.clone();let t=new E,e=new un,n=new An,s=new E(1,1,1);function r(){n.setFromEuler(e,!1)}function o(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(o),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:s},modelViewMatrix:{value:new Xt},normalMatrix:{value:new Vt}}),this.matrix=new Xt,this.matrixWorld=new Xt,this.matrixAutoUpdate=i.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=i.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Lo,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.userData={}}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return us.setFromAxisAngle(t,e),this.quaternion.multiply(us),this}rotateOnWorldAxis(t,e){return us.setFromAxisAngle(t,e),this.quaternion.premultiply(us),this}rotateX(t){return this.rotateOnAxis(vu,t)}rotateY(t){return this.rotateOnAxis(yu,t)}rotateZ(t){return this.rotateOnAxis(_u,t)}translateOnAxis(t,e){return xu.copy(t).applyQuaternion(this.quaternion),this.position.add(xu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(vu,t)}translateY(t){return this.translateOnAxis(yu,t)}translateZ(t){return this.translateOnAxis(_u,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(ti.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?Qr.copy(t):Qr.set(t,e,n);let s=this.parent;this.updateWorldMatrix(!0,!1),Zs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ti.lookAt(Zs,Qr,this.up):ti.lookAt(Qr,Zs,this.up),this.quaternion.setFromRotationMatrix(ti),s&&(ti.extractRotation(s.matrixWorld),us.setFromRotationMatrix(ti),this.quaternion.premultiply(us.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(console.error("THREE.Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Mu),fs.child=t,this.dispatchEvent(fs),fs.child=null):console.error("THREE.Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(A0),Wa.child=t,this.dispatchEvent(Wa),Wa.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),ti.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),ti.multiply(t.parent.matrixWorld)),t.applyMatrix4(ti),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Mu),fs.child=t,this.dispatchEvent(fs),fs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,s=this.children.length;n<s;n++){let o=this.children[n].getObjectByProperty(t,e);if(o!==void 0)return o}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Zs,t,w0),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Zs,T0,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}traverse(t){t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale),this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,s=e.length;n<s;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e){let n=this.parent;if(t===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),e===!0){let s=this.children;for(let r=0,o=s.length;r<o;r++)s[r].updateWorldMatrix(!1,!0)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.6,type:"Object",generator:"Object3D.toJSON"});let s={};s.uuid=this.uuid,s.type=this.type,this.name!==""&&(s.name=this.name),this.castShadow===!0&&(s.castShadow=!0),this.receiveShadow===!0&&(s.receiveShadow=!0),this.visible===!1&&(s.visible=!1),this.frustumCulled===!1&&(s.frustumCulled=!1),this.renderOrder!==0&&(s.renderOrder=this.renderOrder),Object.keys(this.userData).length>0&&(s.userData=this.userData),s.layers=this.layers.mask,s.matrix=this.matrix.toArray(),s.up=this.up.toArray(),this.matrixAutoUpdate===!1&&(s.matrixAutoUpdate=!1),this.isInstancedMesh&&(s.type="InstancedMesh",s.count=this.count,s.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(s.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(s.type="BatchedMesh",s.perObjectFrustumCulled=this.perObjectFrustumCulled,s.sortObjects=this.sortObjects,s.drawRanges=this._drawRanges,s.reservedRanges=this._reservedRanges,s.visibility=this._visibility,s.active=this._active,s.bounds=this._bounds.map(a=>({boxInitialized:a.boxInitialized,boxMin:a.box.min.toArray(),boxMax:a.box.max.toArray(),sphereInitialized:a.sphereInitialized,sphereRadius:a.sphere.radius,sphereCenter:a.sphere.center.toArray()})),s.maxInstanceCount=this._maxInstanceCount,s.maxVertexCount=this._maxVertexCount,s.maxIndexCount=this._maxIndexCount,s.geometryInitialized=this._geometryInitialized,s.geometryCount=this._geometryCount,s.matricesTexture=this._matricesTexture.toJSON(t),this._colorsTexture!==null&&(s.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(s.boundingSphere={center:s.boundingSphere.center.toArray(),radius:s.boundingSphere.radius}),this.boundingBox!==null&&(s.boundingBox={min:s.boundingBox.min.toArray(),max:s.boundingBox.max.toArray()}));function r(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?s.background=this.background.toJSON():this.background.isTexture&&(s.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(s.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){s.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let l=0,h=c.length;l<h;l++){let u=c[l];r(t.shapes,u)}else r(t.shapes,c)}}if(this.isSkinnedMesh&&(s.bindMode=this.bindMode,s.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),s.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,l=this.material.length;c<l;c++)a.push(r(t.materials,this.material[c]));s.material=a}else s.material=r(t.materials,this.material);if(this.children.length>0){s.children=[];for(let a=0;a<this.children.length;a++)s.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){s.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];s.animations.push(r(t.animations,c))}}if(e){let a=o(t.geometries),c=o(t.materials),l=o(t.textures),h=o(t.images),u=o(t.shapes),f=o(t.skeletons),d=o(t.animations),m=o(t.nodes);a.length>0&&(n.geometries=a),c.length>0&&(n.materials=c),l.length>0&&(n.textures=l),h.length>0&&(n.images=h),u.length>0&&(n.shapes=u),f.length>0&&(n.skeletons=f),d.length>0&&(n.animations=d),m.length>0&&(n.nodes=m)}return n.object=s,n;function o(a){let c=[];for(let l in a){let h=a[l];delete h.metadata,c.push(h)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let s=t.children[n];this.add(s.clone())}return this}};ye.DEFAULT_UP=new E(0,1,0);ye.DEFAULT_MATRIX_AUTO_UPDATE=!0;ye.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Un=new E,ei=new E,Xa=new E,ni=new E,ds=new E,ps=new E,bu=new E,qa=new E,Ya=new E,Za=new E,Ja=new he,$a=new he,ja=new he,Xi=class i{constructor(t=new E,e=new E,n=new E){this.a=t,this.b=e,this.c=n}static getNormal(t,e,n,s){s.subVectors(n,e),Un.subVectors(t,e),s.cross(Un);let r=s.lengthSq();return r>0?s.multiplyScalar(1/Math.sqrt(r)):s.set(0,0,0)}static getBarycoord(t,e,n,s,r){Un.subVectors(s,e),ei.subVectors(n,e),Xa.subVectors(t,e);let o=Un.dot(Un),a=Un.dot(ei),c=Un.dot(Xa),l=ei.dot(ei),h=ei.dot(Xa),u=o*l-a*a;if(u===0)return r.set(0,0,0),null;let f=1/u,d=(l*c-a*h)*f,m=(o*h-a*c)*f;return r.set(1-d-m,m,d)}static containsPoint(t,e,n,s){return this.getBarycoord(t,e,n,s,ni)===null?!1:ni.x>=0&&ni.y>=0&&ni.x+ni.y<=1}static getInterpolation(t,e,n,s,r,o,a,c){return this.getBarycoord(t,e,n,s,ni)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(r,ni.x),c.addScaledVector(o,ni.y),c.addScaledVector(a,ni.z),c)}static getInterpolatedAttribute(t,e,n,s,r,o){return Ja.setScalar(0),$a.setScalar(0),ja.setScalar(0),Ja.fromBufferAttribute(t,e),$a.fromBufferAttribute(t,n),ja.fromBufferAttribute(t,s),o.setScalar(0),o.addScaledVector(Ja,r.x),o.addScaledVector($a,r.y),o.addScaledVector(ja,r.z),o}static isFrontFacing(t,e,n,s){return Un.subVectors(n,e),ei.subVectors(t,e),Un.cross(ei).dot(s)<0}set(t,e,n){return this.a.copy(t),this.b.copy(e),this.c.copy(n),this}setFromPointsAndIndices(t,e,n,s){return this.a.copy(t[e]),this.b.copy(t[n]),this.c.copy(t[s]),this}setFromAttributeAndIndices(t,e,n,s){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,n),this.c.fromBufferAttribute(t,s),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Un.subVectors(this.c,this.b),ei.subVectors(this.a,this.b),Un.cross(ei).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return i.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return i.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,n,s,r){return i.getInterpolation(t,this.a,this.b,this.c,e,n,s,r)}containsPoint(t){return i.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return i.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let n=this.a,s=this.b,r=this.c,o,a;ds.subVectors(s,n),ps.subVectors(r,n),qa.subVectors(t,n);let c=ds.dot(qa),l=ps.dot(qa);if(c<=0&&l<=0)return e.copy(n);Ya.subVectors(t,s);let h=ds.dot(Ya),u=ps.dot(Ya);if(h>=0&&u<=h)return e.copy(s);let f=c*u-h*l;if(f<=0&&c>=0&&h<=0)return o=c/(c-h),e.copy(n).addScaledVector(ds,o);Za.subVectors(t,r);let d=ds.dot(Za),m=ps.dot(Za);if(m>=0&&d<=m)return e.copy(r);let x=d*l-c*m;if(x<=0&&l>=0&&m<=0)return a=l/(l-m),e.copy(n).addScaledVector(ps,a);let g=h*m-d*u;if(g<=0&&u-h>=0&&d-m>=0)return bu.subVectors(r,s),a=(u-h)/(u-h+(d-m)),e.copy(s).addScaledVector(bu,a);let p=1/(g+x+f);return o=x*p,a=f*p,e.copy(n).addScaledVector(ds,o).addScaledVector(ps,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},yf={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},_i={h:0,s:0,l:0},to={h:0,s:0,l:0};function Ka(i,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?i+(t-i)*6*e:e<1/2?t:e<2/3?i+(t-i)*6*(2/3-e):i}var Rt=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let s=t;s&&s.isColor?this.copy(s):typeof s=="number"?this.setHex(s):typeof s=="string"&&this.setStyle(s)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=xn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,oe.toWorkingColorSpace(this,e),this}setRGB(t,e,n,s=oe.workingColorSpace){return this.r=t,this.g=e,this.b=n,oe.toWorkingColorSpace(this,s),this}setHSL(t,e,n,s=oe.workingColorSpace){if(t=Yl(t,1),e=Ve(e,0,1),n=Ve(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,o=2*n-r;this.r=Ka(o,r,t+1/3),this.g=Ka(o,r,t),this.b=Ka(o,r,t-1/3)}return oe.toWorkingColorSpace(this,s),this}setStyle(t,e=xn){function n(r){r!==void 0&&parseFloat(r)<1&&console.warn("THREE.Color: Alpha component of "+t+" will be ignored.")}let s;if(s=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,o=s[1],a=s[2];switch(o){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseInt(r[1],10))/100,Math.min(100,parseInt(r[2],10))/100,Math.min(100,parseInt(r[3],10))/100,e);break;case"hsl":case"hsla":if(r=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:console.warn("THREE.Color: Unknown color model "+t)}}else if(s=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=s[1],o=r.length;if(o===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(o===6)return this.setHex(parseInt(r,16),e);console.warn("THREE.Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=xn){let n=yf[t.toLowerCase()];return n!==void 0?this.setHex(n,e):console.warn("THREE.Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ws(t.r),this.g=ws(t.g),this.b=ws(t.b),this}copyLinearToSRGB(t){return this.r=Fa(t.r),this.g=Fa(t.g),this.b=Fa(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=xn){return oe.fromWorkingColorSpace(Ye.copy(this),t),Math.round(Ve(Ye.r*255,0,255))*65536+Math.round(Ve(Ye.g*255,0,255))*256+Math.round(Ve(Ye.b*255,0,255))}getHexString(t=xn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=oe.workingColorSpace){oe.fromWorkingColorSpace(Ye.copy(this),e);let n=Ye.r,s=Ye.g,r=Ye.b,o=Math.max(n,s,r),a=Math.min(n,s,r),c,l,h=(a+o)/2;if(a===o)c=0,l=0;else{let u=o-a;switch(l=h<=.5?u/(o+a):u/(2-o-a),o){case n:c=(s-r)/u+(s<r?6:0);break;case s:c=(r-n)/u+2;break;case r:c=(n-s)/u+4;break}c/=6}return t.h=c,t.s=l,t.l=h,t}getRGB(t,e=oe.workingColorSpace){return oe.fromWorkingColorSpace(Ye.copy(this),e),t.r=Ye.r,t.g=Ye.g,t.b=Ye.b,t}getStyle(t=xn){oe.fromWorkingColorSpace(Ye.copy(this),t);let e=Ye.r,n=Ye.g,s=Ye.b;return t!==xn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${s.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(s*255)})`}offsetHSL(t,e,n){return this.getHSL(_i),this.setHSL(_i.h+t,_i.s+e,_i.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(_i),t.getHSL(to);let n=er(_i.h,to.h,e),s=er(_i.s,to.s,e),r=er(_i.l,to.l,e);return this.setHSL(n,s,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,s=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*s,this.g=r[1]*e+r[4]*n+r[7]*s,this.b=r[2]*e+r[5]*n+r[8]*s,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Ye=new Rt;Rt.NAMES=yf;var E0=0,Hn=class extends Ai{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:E0++}),this.uuid=Ns(),this.name="",this.type="Material",this.blending=bs,this.side=Dn,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=dc,this.blendDst=pc,this.blendEquation=Wi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new Rt(0,0,0),this.blendAlpha=0,this.depthFunc=As,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=au,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=rs,this.stencilZFail=rs,this.stencilZPass=rs,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(t){this._alphaTest>0!=t>0&&this.version++,this._alphaTest=t}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(t){if(t!==void 0)for(let e in t){let n=t[e];if(n===void 0){console.warn(`THREE.Material: parameter '${e}' has value of undefined.`);continue}let s=this[e];if(s===void 0){console.warn(`THREE.Material: '${e}' is not a property of THREE.${this.type}.`);continue}s&&s.isColor?s.set(n):s&&s.isVector3&&n&&n.isVector3?s.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";e&&(t={textures:{},images:{}});let n={metadata:{version:4.6,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(t).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(t).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(t).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(t).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(t).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(t).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(t).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(t).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(t).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(t).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(t).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(t).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(t).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(t).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(t).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(t).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(t).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(t).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(t).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(t).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(t).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(t).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(t).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(t).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==bs&&(n.blending=this.blending),this.side!==Dn&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==dc&&(n.blendSrc=this.blendSrc),this.blendDst!==pc&&(n.blendDst=this.blendDst),this.blendEquation!==Wi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==As&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==au&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==rs&&(n.stencilFail=this.stencilFail),this.stencilZFail!==rs&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==rs&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function s(r){let o=[];for(let a in r){let c=r[a];delete c.metadata,o.push(c)}return o}if(e){let r=s(t.textures),o=s(t.images);r.length>0&&(n.textures=r),o.length>0&&(n.images=o)}return n}clone(){return new this.constructor().copy(this)}copy(t){this.name=t.name,this.blending=t.blending,this.side=t.side,this.vertexColors=t.vertexColors,this.opacity=t.opacity,this.transparent=t.transparent,this.blendSrc=t.blendSrc,this.blendDst=t.blendDst,this.blendEquation=t.blendEquation,this.blendSrcAlpha=t.blendSrcAlpha,this.blendDstAlpha=t.blendDstAlpha,this.blendEquationAlpha=t.blendEquationAlpha,this.blendColor.copy(t.blendColor),this.blendAlpha=t.blendAlpha,this.depthFunc=t.depthFunc,this.depthTest=t.depthTest,this.depthWrite=t.depthWrite,this.stencilWriteMask=t.stencilWriteMask,this.stencilFunc=t.stencilFunc,this.stencilRef=t.stencilRef,this.stencilFuncMask=t.stencilFuncMask,this.stencilFail=t.stencilFail,this.stencilZFail=t.stencilZFail,this.stencilZPass=t.stencilZPass,this.stencilWrite=t.stencilWrite;let e=t.clippingPlanes,n=null;if(e!==null){let s=e.length;n=new Array(s);for(let r=0;r!==s;++r)n[r]=e[r].clone()}return this.clippingPlanes=n,this.clipIntersection=t.clipIntersection,this.clipShadows=t.clipShadows,this.shadowSide=t.shadowSide,this.colorWrite=t.colorWrite,this.precision=t.precision,this.polygonOffset=t.polygonOffset,this.polygonOffsetFactor=t.polygonOffsetFactor,this.polygonOffsetUnits=t.polygonOffsetUnits,this.dithering=t.dithering,this.alphaTest=t.alphaTest,this.alphaHash=t.alphaHash,this.alphaToCoverage=t.alphaToCoverage,this.premultipliedAlpha=t.premultipliedAlpha,this.forceSinglePass=t.forceSinglePass,this.visible=t.visible,this.toneMapped=t.toneMapped,this.userData=JSON.parse(JSON.stringify(t.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(t){t===!0&&this.version++}onBuild(){console.warn("Material: onBuild() has been removed.")}},vn=class extends Hn{constructor(t){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new Rt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.combine=Yo,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.fog=t.fog,this}};var Re=new E,eo=new Mt,Ot=class{constructor(t,e,n=!1){if(Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=cu,this.updateRanges=[],this.gpuType=Gn,this.version=0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let s=0,r=this.itemSize;s<r;s++)this.array[t+s]=e.array[n+s];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)eo.fromBufferAttribute(this,e),eo.applyMatrix3(t),this.setXY(e,eo.x,eo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix3(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix4(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyNormalMatrix(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.transformDirection(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=_s(n,this.array)),n}setComponent(t,e,n){return this.normalized&&(n=tn(n,this.array)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=_s(e,this.array)),e}setX(t,e){return this.normalized&&(e=tn(e,this.array)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=_s(e,this.array)),e}setY(t,e){return this.normalized&&(e=tn(e,this.array)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=_s(e,this.array)),e}setZ(t,e){return this.normalized&&(e=tn(e,this.array)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=_s(e,this.array)),e}setW(t,e){return this.normalized&&(e=tn(e,this.array)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=tn(e,this.array),n=tn(n,this.array)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,s){return t*=this.itemSize,this.normalized&&(e=tn(e,this.array),n=tn(n,this.array),s=tn(s,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this}setXYZW(t,e,n,s,r){return t*=this.itemSize,this.normalized&&(e=tn(e,this.array),n=tn(n,this.array),s=tn(s,this.array),r=tn(r,this.array)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=s,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(t.name=this.name),this.usage!==cu&&(t.usage=this.usage),t}};var Do=class extends Ot{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var No=class extends Ot{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var ee=class extends Ot{constructor(t,e,n){super(new Float32Array(t),e,n)}},C0=0,Tn=new Xt,Qa=new ye,ms=new E,gn=new Oe,Js=new Oe,ze=new E,ae=class i extends Ai{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:C0++}),this.uuid=Ns(),this.name="",this.type="BufferGeometry",this.index=null,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(vf(t)?No:Do)(t,1):this.index=t,this}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Vt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let s=this.attributes.tangent;return s!==void 0&&(s.transformDirection(t),s.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(t){return Tn.makeRotationFromQuaternion(t),this.applyMatrix4(Tn),this}rotateX(t){return Tn.makeRotationX(t),this.applyMatrix4(Tn),this}rotateY(t){return Tn.makeRotationY(t),this.applyMatrix4(Tn),this}rotateZ(t){return Tn.makeRotationZ(t),this.applyMatrix4(Tn),this}translate(t,e,n){return Tn.makeTranslation(t,e,n),this.applyMatrix4(Tn),this}scale(t,e,n){return Tn.makeScale(t,e,n),this.applyMatrix4(Tn),this}lookAt(t){return Qa.lookAt(t),Qa.updateMatrix(),this.applyMatrix4(Qa.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ms).negate(),this.translate(ms.x,ms.y,ms.z),this}setFromPoints(t){let e=[];for(let n=0,s=t.length;n<s;n++){let r=t[n];e.push(r.x,r.y,r.z||0)}return this.setAttribute("position",new ee(e,3)),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Oe);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new E(-1/0,-1/0,-1/0),new E(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,s=e.length;n<s;n++){let r=e[n];gn.setFromBufferAttribute(r),this.morphTargetsRelative?(ze.addVectors(this.boundingBox.min,gn.min),this.boundingBox.expandByPoint(ze),ze.addVectors(this.boundingBox.max,gn.max),this.boundingBox.expandByPoint(ze)):(this.boundingBox.expandByPoint(gn.min),this.boundingBox.expandByPoint(gn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&console.error('THREE.BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Pe);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){console.error("THREE.BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new E,1/0);return}if(t){let n=this.boundingSphere.center;if(gn.setFromBufferAttribute(t),e)for(let r=0,o=e.length;r<o;r++){let a=e[r];Js.setFromBufferAttribute(a),this.morphTargetsRelative?(ze.addVectors(gn.min,Js.min),gn.expandByPoint(ze),ze.addVectors(gn.max,Js.max),gn.expandByPoint(ze)):(gn.expandByPoint(Js.min),gn.expandByPoint(Js.max))}gn.getCenter(n);let s=0;for(let r=0,o=t.count;r<o;r++)ze.fromBufferAttribute(t,r),s=Math.max(s,n.distanceToSquared(ze));if(e)for(let r=0,o=e.length;r<o;r++){let a=e[r],c=this.morphTargetsRelative;for(let l=0,h=a.count;l<h;l++)ze.fromBufferAttribute(a,l),c&&(ms.fromBufferAttribute(t,l),ze.add(ms)),s=Math.max(s,n.distanceToSquared(ze))}this.boundingSphere.radius=Math.sqrt(s),isNaN(this.boundingSphere.radius)&&console.error('THREE.BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){console.error("THREE.BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,s=e.normal,r=e.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new Ot(new Float32Array(4*n.count),4));let o=this.getAttribute("tangent"),a=[],c=[];for(let P=0;P<n.count;P++)a[P]=new E,c[P]=new E;let l=new E,h=new E,u=new E,f=new Mt,d=new Mt,m=new Mt,x=new E,g=new E;function p(P,z,_){l.fromBufferAttribute(n,P),h.fromBufferAttribute(n,z),u.fromBufferAttribute(n,_),f.fromBufferAttribute(r,P),d.fromBufferAttribute(r,z),m.fromBufferAttribute(r,_),h.sub(l),u.sub(l),d.sub(f),m.sub(f);let S=1/(d.x*m.y-m.x*d.y);isFinite(S)&&(x.copy(h).multiplyScalar(m.y).addScaledVector(u,-d.y).multiplyScalar(S),g.copy(u).multiplyScalar(d.x).addScaledVector(h,-m.x).multiplyScalar(S),a[P].add(x),a[z].add(x),a[_].add(x),c[P].add(g),c[z].add(g),c[_].add(g))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let P=0,z=y.length;P<z;++P){let _=y[P],S=_.start,F=_.count;for(let B=S,H=S+F;B<H;B+=3)p(t.getX(B+0),t.getX(B+1),t.getX(B+2))}let v=new E,M=new E,R=new E,A=new E;function T(P){R.fromBufferAttribute(s,P),A.copy(R);let z=a[P];v.copy(z),v.sub(R.multiplyScalar(R.dot(z))).normalize(),M.crossVectors(A,z);let S=M.dot(c[P])<0?-1:1;o.setXYZW(P,v.x,v.y,v.z,S)}for(let P=0,z=y.length;P<z;++P){let _=y[P],S=_.start,F=_.count;for(let B=S,H=S+F;B<H;B+=3)T(t.getX(B+0)),T(t.getX(B+1)),T(t.getX(B+2))}}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new Ot(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let f=0,d=n.count;f<d;f++)n.setXYZ(f,0,0,0);let s=new E,r=new E,o=new E,a=new E,c=new E,l=new E,h=new E,u=new E;if(t)for(let f=0,d=t.count;f<d;f+=3){let m=t.getX(f+0),x=t.getX(f+1),g=t.getX(f+2);s.fromBufferAttribute(e,m),r.fromBufferAttribute(e,x),o.fromBufferAttribute(e,g),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),a.fromBufferAttribute(n,m),c.fromBufferAttribute(n,x),l.fromBufferAttribute(n,g),a.add(h),c.add(h),l.add(h),n.setXYZ(m,a.x,a.y,a.z),n.setXYZ(x,c.x,c.y,c.z),n.setXYZ(g,l.x,l.y,l.z)}else for(let f=0,d=e.count;f<d;f+=3)s.fromBufferAttribute(e,f+0),r.fromBufferAttribute(e,f+1),o.fromBufferAttribute(e,f+2),h.subVectors(o,r),u.subVectors(s,r),h.cross(u),n.setXYZ(f+0,h.x,h.y,h.z),n.setXYZ(f+1,h.x,h.y,h.z),n.setXYZ(f+2,h.x,h.y,h.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ze.fromBufferAttribute(t,e),ze.normalize(),t.setXYZ(e,ze.x,ze.y,ze.z)}toNonIndexed(){function t(a,c){let l=a.array,h=a.itemSize,u=a.normalized,f=new l.constructor(c.length*h),d=0,m=0;for(let x=0,g=c.length;x<g;x++){a.isInterleavedBufferAttribute?d=c[x]*a.data.stride+a.offset:d=c[x]*h;for(let p=0;p<h;p++)f[m++]=l[d++]}return new Ot(f,h,u)}if(this.index===null)return console.warn("THREE.BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new i,n=this.index.array,s=this.attributes;for(let a in s){let c=s[a],l=t(c,n);e.setAttribute(a,l)}let r=this.morphAttributes;for(let a in r){let c=[],l=r[a];for(let h=0,u=l.length;h<u;h++){let f=l[h],d=t(f,n);c.push(d)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;let o=this.groups;for(let a=0,c=o.length;a<c;a++){let l=o[a];e.addGroup(l.start,l.count,l.materialIndex)}return e}toJSON(){let t={metadata:{version:4.6,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.type,this.name!==""&&(t.name=this.name),Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0){let c=this.parameters;for(let l in c)c[l]!==void 0&&(t[l]=c[l]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let c in n){let l=n[c];t.data.attributes[c]=l.toJSON(t.data)}let s={},r=!1;for(let c in this.morphAttributes){let l=this.morphAttributes[c],h=[];for(let u=0,f=l.length;u<f;u++){let d=l[u];h.push(d.toJSON(t.data))}h.length>0&&(s[c]=h,r=!0)}r&&(t.data.morphAttributes=s,t.data.morphTargetsRelative=this.morphTargetsRelative);let o=this.groups;o.length>0&&(t.data.groups=JSON.parse(JSON.stringify(o)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere={center:a.center.toArray(),radius:a.radius}),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone(e));let s=t.attributes;for(let l in s){let h=s[l];this.setAttribute(l,h.clone(e))}let r=t.morphAttributes;for(let l in r){let h=[],u=r[l];for(let f=0,d=u.length;f<d;f++)h.push(u[f].clone(e));this.morphAttributes[l]=h}this.morphTargetsRelative=t.morphTargetsRelative;let o=t.groups;for(let l=0,h=o.length;l<h;l++){let u=o[l];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}},Su=new Xt,Bi=new Uo,no=new Pe,wu=new E,io=new E,so=new E,ro=new E,tc=new E,oo=new E,Tu=new E,ao=new E,de=class extends ye{constructor(t=new ae,e=new vn){super(),this.isMesh=!0,this.type="Mesh",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),t.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=t.morphTargetInfluences.slice()),t.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},t.morphTargetDictionary)),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}getVertexPosition(t,e){let n=this.geometry,s=n.attributes.position,r=n.morphAttributes.position,o=n.morphTargetsRelative;e.fromBufferAttribute(s,t);let a=this.morphTargetInfluences;if(r&&a){oo.set(0,0,0);for(let c=0,l=r.length;c<l;c++){let h=a[c],u=r[c];h!==0&&(tc.fromBufferAttribute(u,t),o?oo.addScaledVector(tc,h):oo.addScaledVector(tc.sub(e),h))}e.add(oo)}return e}raycast(t,e){let n=this.geometry,s=this.material,r=this.matrixWorld;s!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),no.copy(n.boundingSphere),no.applyMatrix4(r),Bi.copy(t.ray).recast(t.near),!(no.containsPoint(Bi.origin)===!1&&(Bi.intersectSphere(no,wu)===null||Bi.origin.distanceToSquared(wu)>(t.far-t.near)**2))&&(Su.copy(r).invert(),Bi.copy(t.ray).applyMatrix4(Su),!(n.boundingBox!==null&&Bi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(t,e,Bi)))}_computeIntersections(t,e,n){let s,r=this.geometry,o=this.material,a=r.index,c=r.attributes.position,l=r.attributes.uv,h=r.attributes.uv1,u=r.attributes.normal,f=r.groups,d=r.drawRange;if(a!==null)if(Array.isArray(o))for(let m=0,x=f.length;m<x;m++){let g=f[m],p=o[g.materialIndex],y=Math.max(g.start,d.start),v=Math.min(a.count,Math.min(g.start+g.count,d.start+d.count));for(let M=y,R=v;M<R;M+=3){let A=a.getX(M),T=a.getX(M+1),P=a.getX(M+2);s=co(this,p,t,n,l,h,u,A,T,P),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let m=Math.max(0,d.start),x=Math.min(a.count,d.start+d.count);for(let g=m,p=x;g<p;g+=3){let y=a.getX(g),v=a.getX(g+1),M=a.getX(g+2);s=co(this,o,t,n,l,h,u,y,v,M),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}else if(c!==void 0)if(Array.isArray(o))for(let m=0,x=f.length;m<x;m++){let g=f[m],p=o[g.materialIndex],y=Math.max(g.start,d.start),v=Math.min(c.count,Math.min(g.start+g.count,d.start+d.count));for(let M=y,R=v;M<R;M+=3){let A=M,T=M+1,P=M+2;s=co(this,p,t,n,l,h,u,A,T,P),s&&(s.faceIndex=Math.floor(M/3),s.face.materialIndex=g.materialIndex,e.push(s))}}else{let m=Math.max(0,d.start),x=Math.min(c.count,d.start+d.count);for(let g=m,p=x;g<p;g+=3){let y=g,v=g+1,M=g+2;s=co(this,o,t,n,l,h,u,y,v,M),s&&(s.faceIndex=Math.floor(g/3),e.push(s))}}}};function R0(i,t,e,n,s,r,o,a){let c;if(t.side===Ge?c=n.intersectTriangle(o,r,s,!0,a):c=n.intersectTriangle(s,r,o,t.side===Dn,a),c===null)return null;ao.copy(a),ao.applyMatrix4(i.matrixWorld);let l=e.ray.origin.distanceTo(ao);return l<e.near||l>e.far?null:{distance:l,point:ao.clone(),object:i}}function co(i,t,e,n,s,r,o,a,c,l){i.getVertexPosition(a,io),i.getVertexPosition(c,so),i.getVertexPosition(l,ro);let h=R0(i,t,e,n,io,so,ro,Tu);if(h){let u=new E;Xi.getBarycoord(Tu,io,so,ro,u),s&&(h.uv=Xi.getInterpolatedAttribute(s,a,c,l,u,new Mt)),r&&(h.uv1=Xi.getInterpolatedAttribute(r,a,c,l,u,new Mt)),o&&(h.normal=Xi.getInterpolatedAttribute(o,a,c,l,u,new E),h.normal.dot(n.direction)>0&&h.normal.multiplyScalar(-1));let f={a,b:c,c:l,normal:new E,materialIndex:0};Xi.getNormal(io,so,ro,f.normal),h.face=f,h.barycoord=u}return h}var Wn=class i extends ae{constructor(t=1,e=1,n=1,s=1,r=1,o=1){super(),this.type="BoxGeometry",this.parameters={width:t,height:e,depth:n,widthSegments:s,heightSegments:r,depthSegments:o};let a=this;s=Math.floor(s),r=Math.floor(r),o=Math.floor(o);let c=[],l=[],h=[],u=[],f=0,d=0;m("z","y","x",-1,-1,n,e,t,o,r,0),m("z","y","x",1,-1,n,e,-t,o,r,1),m("x","z","y",1,1,t,n,e,s,o,2),m("x","z","y",1,-1,t,n,-e,s,o,3),m("x","y","z",1,-1,t,e,n,s,r,4),m("x","y","z",-1,-1,t,e,-n,s,r,5),this.setIndex(c),this.setAttribute("position",new ee(l,3)),this.setAttribute("normal",new ee(h,3)),this.setAttribute("uv",new ee(u,2));function m(x,g,p,y,v,M,R,A,T,P,z){let _=M/T,S=R/P,F=M/2,B=R/2,H=A/2,Z=T+1,O=P+1,Y=0,V=0,tt=new E;for(let ot=0;ot<O;ot++){let st=ot*S-B;for(let Ft=0;Ft<Z;Ft++){let At=Ft*_-F;tt[x]=At*y,tt[g]=st*v,tt[p]=H,l.push(tt.x,tt.y,tt.z),tt[x]=0,tt[g]=0,tt[p]=A>0?1:-1,h.push(tt.x,tt.y,tt.z),u.push(Ft/T),u.push(1-ot/P),Y+=1}}for(let ot=0;ot<P;ot++)for(let st=0;st<T;st++){let Ft=f+st+Z*ot,At=f+st+Z*(ot+1),q=f+(st+1)+Z*(ot+1),$=f+(st+1)+Z*ot;c.push(Ft,At,$),c.push(At,q,$),V+=6}a.addGroup(d,V,z),d+=V,f+=Y}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.depth,t.widthSegments,t.heightSegments,t.depthSegments)}};function Is(i){let t={};for(let e in i){t[e]={};for(let n in i[e]){let s=i[e][n];s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)?s.isRenderTargetTexture?(console.warn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=s.clone():Array.isArray(s)?t[e][n]=s.slice():t[e][n]=s}}return t}function en(i){let t={};for(let e=0;e<i.length;e++){let n=Is(i[e]);for(let s in n)t[s]=n[s]}return t}function P0(i){let t=[];for(let e=0;e<i.length;e++)t.push(i[e].clone());return t}function _f(i){let t=i.getRenderTarget();return t===null?i.outputColorSpace:t.isXRRenderTarget===!0?t.texture.colorSpace:oe.workingColorSpace}var I0={clone:Is,merge:en},U0=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,L0=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`,we=class extends Hn{constructor(t){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=U0,this.fragmentShader=L0,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,t!==void 0&&this.setValues(t)}copy(t){return super.copy(t),this.fragmentShader=t.fragmentShader,this.vertexShader=t.vertexShader,this.uniforms=Is(t.uniforms),this.uniformsGroups=P0(t.uniformsGroups),this.defines=Object.assign({},t.defines),this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.fog=t.fog,this.lights=t.lights,this.clipping=t.clipping,this.extensions=Object.assign({},t.extensions),this.glslVersion=t.glslVersion,this}toJSON(t){let e=super.toJSON(t);e.glslVersion=this.glslVersion,e.uniforms={};for(let s in this.uniforms){let o=this.uniforms[s].value;o&&o.isTexture?e.uniforms[s]={type:"t",value:o.toJSON(t).uuid}:o&&o.isColor?e.uniforms[s]={type:"c",value:o.getHex()}:o&&o.isVector2?e.uniforms[s]={type:"v2",value:o.toArray()}:o&&o.isVector3?e.uniforms[s]={type:"v3",value:o.toArray()}:o&&o.isVector4?e.uniforms[s]={type:"v4",value:o.toArray()}:o&&o.isMatrix3?e.uniforms[s]={type:"m3",value:o.toArray()}:o&&o.isMatrix4?e.uniforms[s]={type:"m4",value:o.toArray()}:e.uniforms[s]={value:o}}Object.keys(this.defines).length>0&&(e.defines=this.defines),e.vertexShader=this.vertexShader,e.fragmentShader=this.fragmentShader,e.lights=this.lights,e.clipping=this.clipping;let n={};for(let s in this.extensions)this.extensions[s]===!0&&(n[s]=!0);return Object.keys(n).length>0&&(e.extensions=n),e}},Fo=class extends ye{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new Xt,this.projectionMatrix=new Xt,this.projectionMatrixInverse=new Xt,this.coordinateSystem=oi}copy(t,e){return super.copy(t,e),this.matrixWorldInverse.copy(t.matrixWorldInverse),this.projectionMatrix.copy(t.projectionMatrix),this.projectionMatrixInverse.copy(t.projectionMatrixInverse),this.coordinateSystem=t.coordinateSystem,this}getWorldDirection(t){return super.getWorldDirection(t).negate()}updateMatrixWorld(t){super.updateMatrixWorld(t),this.matrixWorldInverse.copy(this.matrixWorld).invert()}updateWorldMatrix(t,e){super.updateWorldMatrix(t,e),this.matrixWorldInverse.copy(this.matrixWorld).invert()}clone(){return new this.constructor().copy(this)}},Mi=new E,Au=new Mt,Eu=new Mt,nn=class extends Fo{constructor(t=50,e=1,n=.1,s=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=t,this.zoom=1,this.near=n,this.far=s,this.focus=10,this.aspect=e,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.fov=t.fov,this.zoom=t.zoom,this.near=t.near,this.far=t.far,this.focus=t.focus,this.aspect=t.aspect,this.view=t.view===null?null:Object.assign({},t.view),this.filmGauge=t.filmGauge,this.filmOffset=t.filmOffset,this}setFocalLength(t){let e=.5*this.getFilmHeight()/t;this.fov=or*2*Math.atan(e),this.updateProjectionMatrix()}getFocalLength(){let t=Math.tan(tr*.5*this.fov);return .5*this.getFilmHeight()/t}getEffectiveFOV(){return or*2*Math.atan(Math.tan(tr*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(t,e,n){Mi.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),e.set(Mi.x,Mi.y).multiplyScalar(-t/Mi.z),Mi.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(Mi.x,Mi.y).multiplyScalar(-t/Mi.z)}getViewSize(t,e){return this.getViewBounds(t,Au,Eu),e.subVectors(Eu,Au)}setViewOffset(t,e,n,s,r,o){this.aspect=t/e,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=this.near,e=t*Math.tan(tr*.5*this.fov)/this.zoom,n=2*e,s=this.aspect*n,r=-.5*s,o=this.view;if(this.view!==null&&this.view.enabled){let c=o.fullWidth,l=o.fullHeight;r+=o.offsetX*s/c,e-=o.offsetY*n/l,s*=o.width/c,n*=o.height/l}let a=this.filmOffset;a!==0&&(r+=t*a/this.getFilmWidth()),this.projectionMatrix.makePerspective(r,r+s,e,e-n,t,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.fov=this.fov,e.object.zoom=this.zoom,e.object.near=this.near,e.object.far=this.far,e.object.focus=this.focus,e.object.aspect=this.aspect,this.view!==null&&(e.object.view=Object.assign({},this.view)),e.object.filmGauge=this.filmGauge,e.object.filmOffset=this.filmOffset,e}},gs=-90,xs=1,el=class extends ye{constructor(t,e,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;let s=new nn(gs,xs,t,e);s.layers=this.layers,this.add(s);let r=new nn(gs,xs,t,e);r.layers=this.layers,this.add(r);let o=new nn(gs,xs,t,e);o.layers=this.layers,this.add(o);let a=new nn(gs,xs,t,e);a.layers=this.layers,this.add(a);let c=new nn(gs,xs,t,e);c.layers=this.layers,this.add(c);let l=new nn(gs,xs,t,e);l.layers=this.layers,this.add(l)}updateCoordinateSystem(){let t=this.coordinateSystem,e=this.children.concat(),[n,s,r,o,a,c]=e;for(let l of e)this.remove(l);if(t===oi)n.up.set(0,1,0),n.lookAt(1,0,0),s.up.set(0,1,0),s.lookAt(-1,0,0),r.up.set(0,0,-1),r.lookAt(0,1,0),o.up.set(0,0,1),o.lookAt(0,-1,0),a.up.set(0,1,0),a.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(t===Ro)n.up.set(0,-1,0),n.lookAt(-1,0,0),s.up.set(0,-1,0),s.lookAt(1,0,0),r.up.set(0,0,1),r.lookAt(0,1,0),o.up.set(0,0,-1),o.lookAt(0,-1,0),a.up.set(0,-1,0),a.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+t);for(let l of e)this.add(l),l.updateMatrixWorld()}update(t,e){this.parent===null&&this.updateMatrixWorld();let{renderTarget:n,activeMipmapLevel:s}=this;this.coordinateSystem!==t.coordinateSystem&&(this.coordinateSystem=t.coordinateSystem,this.updateCoordinateSystem());let[r,o,a,c,l,h]=this.children,u=t.getRenderTarget(),f=t.getActiveCubeFace(),d=t.getActiveMipmapLevel(),m=t.xr.enabled;t.xr.enabled=!1;let x=n.texture.generateMipmaps;n.texture.generateMipmaps=!1,t.setRenderTarget(n,0,s),t.render(e,r),t.setRenderTarget(n,1,s),t.render(e,o),t.setRenderTarget(n,2,s),t.render(e,a),t.setRenderTarget(n,3,s),t.render(e,c),t.setRenderTarget(n,4,s),t.render(e,l),n.texture.generateMipmaps=x,t.setRenderTarget(n,5,s),t.render(e,h),t.setRenderTarget(u,f,d),t.xr.enabled=m,n.texture.needsPMREMUpdate=!0}},zo=class extends sn{constructor(t,e,n,s,r,o,a,c,l,h){t=t!==void 0?t:[],e=e!==void 0?e:Es,super(t,e,n,s,r,o,a,c,l,h),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(t){this.image=t}},nl=class extends ci{constructor(t=1,e={}){super(t,t,e),this.isWebGLCubeRenderTarget=!0;let n={width:t,height:t,depth:1},s=[n,n,n,n,n,n];this.texture=new zo(s,e.mapping,e.wrapS,e.wrapT,e.magFilter,e.minFilter,e.format,e.type,e.anisotropy,e.colorSpace),this.texture.isRenderTargetTexture=!0,this.texture.generateMipmaps=e.generateMipmaps!==void 0?e.generateMipmaps:!1,this.texture.minFilter=e.minFilter!==void 0?e.minFilter:ln}fromEquirectangularTexture(t,e){this.texture.type=e.type,this.texture.colorSpace=e.colorSpace,this.texture.generateMipmaps=e.generateMipmaps,this.texture.minFilter=e.minFilter,this.texture.magFilter=e.magFilter;let n={uniforms:{tEquirect:{value:null}},vertexShader:`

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
			`},s=new Wn(5,5,5),r=new we({name:"CubemapFromEquirect",uniforms:Is(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Ge,blending:wi});r.uniforms.tEquirect.value=e;let o=new de(s,r),a=e.minFilter;return e.minFilter===Si&&(e.minFilter=ln),new el(1,10,this).update(t,o),e.minFilter=a,o.geometry.dispose(),o.material.dispose(),this}clear(t,e,n,s){let r=t.getRenderTarget();for(let o=0;o<6;o++)t.setRenderTarget(this,o),t.clear(e,n,s);t.setRenderTarget(r)}},ec=new E,D0=new E,N0=new Vt,si=class{constructor(t=new E(1,0,0),e=0){this.isPlane=!0,this.normal=t,this.constant=e}set(t,e){return this.normal.copy(t),this.constant=e,this}setComponents(t,e,n,s){return this.normal.set(t,e,n),this.constant=s,this}setFromNormalAndCoplanarPoint(t,e){return this.normal.copy(t),this.constant=-e.dot(this.normal),this}setFromCoplanarPoints(t,e,n){let s=ec.subVectors(n,e).cross(D0.subVectors(t,e)).normalize();return this.setFromNormalAndCoplanarPoint(s,t),this}copy(t){return this.normal.copy(t.normal),this.constant=t.constant,this}normalize(){let t=1/this.normal.length();return this.normal.multiplyScalar(t),this.constant*=t,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(t){return this.normal.dot(t)+this.constant}distanceToSphere(t){return this.distanceToPoint(t.center)-t.radius}projectPoint(t,e){return e.copy(t).addScaledVector(this.normal,-this.distanceToPoint(t))}intersectLine(t,e){let n=t.delta(ec),s=this.normal.dot(n);if(s===0)return this.distanceToPoint(t.start)===0?e.copy(t.start):null;let r=-(t.start.dot(this.normal)+this.constant)/s;return r<0||r>1?null:e.copy(t.start).addScaledVector(n,r)}intersectsLine(t){let e=this.distanceToPoint(t.start),n=this.distanceToPoint(t.end);return e<0&&n>0||n<0&&e>0}intersectsBox(t){return t.intersectsPlane(this)}intersectsSphere(t){return t.intersectsPlane(this)}coplanarPoint(t){return t.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(t,e){let n=e||N0.getNormalMatrix(t),s=this.coplanarPoint(ec).applyMatrix4(t),r=this.normal.applyMatrix3(n).normalize();return this.constant=-s.dot(r),this}translate(t){return this.constant-=t.dot(this.normal),this}equals(t){return t.normal.equals(this.normal)&&t.constant===this.constant}clone(){return new this.constructor().copy(this)}},ki=new Pe,lo=new E,Ji=class{constructor(t=new si,e=new si,n=new si,s=new si,r=new si,o=new si){this.planes=[t,e,n,s,r,o]}set(t,e,n,s,r,o){let a=this.planes;return a[0].copy(t),a[1].copy(e),a[2].copy(n),a[3].copy(s),a[4].copy(r),a[5].copy(o),this}copy(t){let e=this.planes;for(let n=0;n<6;n++)e[n].copy(t.planes[n]);return this}setFromProjectionMatrix(t,e=oi){let n=this.planes,s=t.elements,r=s[0],o=s[1],a=s[2],c=s[3],l=s[4],h=s[5],u=s[6],f=s[7],d=s[8],m=s[9],x=s[10],g=s[11],p=s[12],y=s[13],v=s[14],M=s[15];if(n[0].setComponents(c-r,f-l,g-d,M-p).normalize(),n[1].setComponents(c+r,f+l,g+d,M+p).normalize(),n[2].setComponents(c+o,f+h,g+m,M+y).normalize(),n[3].setComponents(c-o,f-h,g-m,M-y).normalize(),n[4].setComponents(c-a,f-u,g-x,M-v).normalize(),e===oi)n[5].setComponents(c+a,f+u,g+x,M+v).normalize();else if(e===Ro)n[5].setComponents(a,u,x,v).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+e);return this}intersectsObject(t){if(t.boundingSphere!==void 0)t.boundingSphere===null&&t.computeBoundingSphere(),ki.copy(t.boundingSphere).applyMatrix4(t.matrixWorld);else{let e=t.geometry;e.boundingSphere===null&&e.computeBoundingSphere(),ki.copy(e.boundingSphere).applyMatrix4(t.matrixWorld)}return this.intersectsSphere(ki)}intersectsSprite(t){return ki.center.set(0,0,0),ki.radius=.7071067811865476,ki.applyMatrix4(t.matrixWorld),this.intersectsSphere(ki)}intersectsSphere(t){let e=this.planes,n=t.center,s=-t.radius;for(let r=0;r<6;r++)if(e[r].distanceToPoint(n)<s)return!1;return!0}intersectsBox(t){let e=this.planes;for(let n=0;n<6;n++){let s=e[n];if(lo.x=s.normal.x>0?t.max.x:t.min.x,lo.y=s.normal.y>0?t.max.y:t.min.y,lo.z=s.normal.z>0?t.max.z:t.min.z,s.distanceToPoint(lo)<0)return!1}return!0}containsPoint(t){let e=this.planes;for(let n=0;n<6;n++)if(e[n].distanceToPoint(t)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}};function Mf(){let i=null,t=!1,e=null,n=null;function s(r,o){e(r,o),n=i.requestAnimationFrame(s)}return{start:function(){t!==!0&&e!==null&&(n=i.requestAnimationFrame(s),t=!0)},stop:function(){i.cancelAnimationFrame(n),t=!1},setAnimationLoop:function(r){e=r},setContext:function(r){i=r}}}function F0(i){let t=new WeakMap;function e(a,c){let l=a.array,h=a.usage,u=l.byteLength,f=i.createBuffer();i.bindBuffer(c,f),i.bufferData(c,l,h),a.onUploadCallback();let d;if(l instanceof Float32Array)d=i.FLOAT;else if(l instanceof Uint16Array)a.isFloat16BufferAttribute?d=i.HALF_FLOAT:d=i.UNSIGNED_SHORT;else if(l instanceof Int16Array)d=i.SHORT;else if(l instanceof Uint32Array)d=i.UNSIGNED_INT;else if(l instanceof Int32Array)d=i.INT;else if(l instanceof Int8Array)d=i.BYTE;else if(l instanceof Uint8Array)d=i.UNSIGNED_BYTE;else if(l instanceof Uint8ClampedArray)d=i.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+l);return{buffer:f,type:d,bytesPerElement:l.BYTES_PER_ELEMENT,version:a.version,size:u}}function n(a,c,l){let h=c.array,u=c.updateRanges;if(i.bindBuffer(l,a),u.length===0)i.bufferSubData(l,0,h);else{u.sort((d,m)=>d.start-m.start);let f=0;for(let d=1;d<u.length;d++){let m=u[f],x=u[d];x.start<=m.start+m.count+1?m.count=Math.max(m.count,x.start+x.count-m.start):(++f,u[f]=x)}u.length=f+1;for(let d=0,m=u.length;d<m;d++){let x=u[d];i.bufferSubData(l,x.start*h.BYTES_PER_ELEMENT,h,x.start,x.count)}c.clearUpdateRanges()}c.onUploadCallback()}function s(a){return a.isInterleavedBufferAttribute&&(a=a.data),t.get(a)}function r(a){a.isInterleavedBufferAttribute&&(a=a.data);let c=t.get(a);c&&(i.deleteBuffer(c.buffer),t.delete(a))}function o(a,c){if(a.isInterleavedBufferAttribute&&(a=a.data),a.isGLBufferAttribute){let h=t.get(a);(!h||h.version<a.version)&&t.set(a,{buffer:a.buffer,type:a.type,bytesPerElement:a.elementSize,version:a.version});return}let l=t.get(a);if(l===void 0)t.set(a,e(a,c));else if(l.version<a.version){if(l.size!==a.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(l.buffer,a,c),l.version=a.version}}return{get:s,remove:r,update:o}}var yn=class i extends ae{constructor(t=1,e=1,n=1,s=1){super(),this.type="PlaneGeometry",this.parameters={width:t,height:e,widthSegments:n,heightSegments:s};let r=t/2,o=e/2,a=Math.floor(n),c=Math.floor(s),l=a+1,h=c+1,u=t/a,f=e/c,d=[],m=[],x=[],g=[];for(let p=0;p<h;p++){let y=p*f-o;for(let v=0;v<l;v++){let M=v*u-r;m.push(M,-y,0),x.push(0,0,1),g.push(v/a),g.push(1-p/c)}}for(let p=0;p<c;p++)for(let y=0;y<a;y++){let v=y+l*p,M=y+l*(p+1),R=y+1+l*(p+1),A=y+1+l*p;d.push(v,M,A),d.push(M,R,A)}this.setIndex(d),this.setAttribute("position",new ee(m,3)),this.setAttribute("normal",new ee(x,3)),this.setAttribute("uv",new ee(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.width,t.height,t.widthSegments,t.heightSegments)}},z0=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,O0=`#ifdef USE_ALPHAHASH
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
#endif`,B0=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,k0=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,V0=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,G0=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,H0=`#ifdef USE_AOMAP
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
#endif`,W0=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,X0=`#ifdef USE_BATCHING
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
#endif`,q0=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Y0=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Z0=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,J0=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,$0=`#ifdef USE_IRIDESCENCE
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
#endif`,j0=`#ifdef USE_BUMPMAP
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
#endif`,K0=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Q0=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,tm=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,em=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,nm=`#if defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#elif defined( USE_COLOR )
	diffuseColor.rgb *= vColor;
#endif`,im=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR )
	varying vec3 vColor;
#endif`,sm=`#if defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#elif defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec3 vColor;
#endif`,rm=`#if defined( USE_COLOR_ALPHA )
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
#endif`,om=`#define PI 3.141592653589793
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
} // validated`,am=`#ifdef ENVMAP_TYPE_CUBE_UV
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
#endif`,cm=`vec3 transformedNormal = objectNormal;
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
#endif`,lm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,hm=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,um=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,fm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,dm="gl_FragColor = linearToOutputTexel( gl_FragColor );",pm=`
const mat3 LINEAR_SRGB_TO_LINEAR_DISPLAY_P3 = mat3(
	vec3( 0.8224621, 0.177538, 0.0 ),
	vec3( 0.0331941, 0.9668058, 0.0 ),
	vec3( 0.0170827, 0.0723974, 0.9105199 )
);
const mat3 LINEAR_DISPLAY_P3_TO_LINEAR_SRGB = mat3(
	vec3( 1.2249401, - 0.2249404, 0.0 ),
	vec3( - 0.0420569, 1.0420571, 0.0 ),
	vec3( - 0.0196376, - 0.0786361, 1.0982735 )
);
vec4 LinearSRGBToLinearDisplayP3( in vec4 value ) {
	return vec4( value.rgb * LINEAR_SRGB_TO_LINEAR_DISPLAY_P3, value.a );
}
vec4 LinearDisplayP3ToLinearSRGB( in vec4 value ) {
	return vec4( value.rgb * LINEAR_DISPLAY_P3_TO_LINEAR_SRGB, value.a );
}
vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,mm=`#ifdef USE_ENVMAP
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
#endif`,gm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
	
#endif`,xm=`#ifdef USE_ENVMAP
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
#endif`,vm=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,ym=`#ifdef USE_ENVMAP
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
#endif`,_m=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Mm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,bm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Sm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,wm=`#ifdef USE_GRADIENTMAP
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
}`,Tm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Am=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Em=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Cm=`uniform bool receiveShadow;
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
#endif`,Rm=`#ifdef USE_ENVMAP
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
#endif`,Pm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Im=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Um=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Lm=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Dm=`PhysicalMaterial material;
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
#endif`,Nm=`struct PhysicalMaterial {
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
}`,Fm=`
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
#endif`,zm=`#if defined( RE_IndirectDiffuse )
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
#endif`,Om=`#if defined( RE_IndirectDiffuse )
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Bm=`#if defined( USE_LOGDEPTHBUF )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,km=`#if defined( USE_LOGDEPTHBUF )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Vm=`#ifdef USE_LOGDEPTHBUF
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Gm=`#ifdef USE_LOGDEPTHBUF
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Hm=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = vec4( mix( pow( sampledDiffuseColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), sampledDiffuseColor.rgb * 0.0773993808, vec3( lessThanEqual( sampledDiffuseColor.rgb, vec3( 0.04045 ) ) ) ), sampledDiffuseColor.w );
	
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Wm=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Xm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,qm=`#if defined( USE_POINTS_UV )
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
#endif`,Ym=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Zm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Jm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,$m=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,jm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Km=`#ifdef USE_MORPHTARGETS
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
#endif`,Qm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,tg=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,eg=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,ng=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ig=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,sg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,rg=`#ifdef USE_NORMALMAP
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
#endif`,og=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,ag=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,cg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,lg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,hg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,ug=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,fg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,dg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,pg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,mg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,gg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,xg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,vg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,yg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,_g=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Mg=`float getShadowMask() {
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
}`,bg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Sg=`#ifdef USE_SKINNING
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
#endif`,wg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Tg=`#ifdef USE_SKINNING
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
#endif`,Ag=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Eg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Cg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Rg=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Pg=`#ifdef USE_TRANSMISSION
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
#endif`,Ig=`#ifdef USE_TRANSMISSION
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
#endif`,Ug=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Lg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Dg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ng=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Fg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,zg=`uniform sampler2D t2D;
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
}`,Og=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Bg=`#ifdef ENVMAP_TYPE_CUBE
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
}`,kg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Vg=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Gg=`#include <common>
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
}`,Hg=`#if DEPTH_PACKING == 3200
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
}`,Wg=`#define DISTANCE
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
}`,Xg=`#define DISTANCE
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
}`,qg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Yg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Zg=`uniform float scale;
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
}`,Jg=`uniform vec3 diffuse;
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
}`,$g=`#include <common>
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
}`,jg=`uniform vec3 diffuse;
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
}`,Kg=`#define LAMBERT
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
}`,Qg=`#define LAMBERT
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
}`,tx=`#define MATCAP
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
}`,ex=`#define MATCAP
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
}`,nx=`#define NORMAL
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
}`,ix=`#define NORMAL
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
}`,sx=`#define PHONG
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
}`,rx=`#define PHONG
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
}`,ox=`#define STANDARD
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
}`,ax=`#define STANDARD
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
}`,cx=`#define TOON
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
}`,lx=`#define TOON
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
}`,hx=`uniform float size;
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
}`,ux=`uniform vec3 diffuse;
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
}`,fx=`#include <common>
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
}`,dx=`uniform vec3 color;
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
}`,px=`uniform float rotation;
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
}`,mx=`uniform vec3 diffuse;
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
}`,kt={alphahash_fragment:z0,alphahash_pars_fragment:O0,alphamap_fragment:B0,alphamap_pars_fragment:k0,alphatest_fragment:V0,alphatest_pars_fragment:G0,aomap_fragment:H0,aomap_pars_fragment:W0,batching_pars_vertex:X0,batching_vertex:q0,begin_vertex:Y0,beginnormal_vertex:Z0,bsdfs:J0,iridescence_fragment:$0,bumpmap_pars_fragment:j0,clipping_planes_fragment:K0,clipping_planes_pars_fragment:Q0,clipping_planes_pars_vertex:tm,clipping_planes_vertex:em,color_fragment:nm,color_pars_fragment:im,color_pars_vertex:sm,color_vertex:rm,common:om,cube_uv_reflection_fragment:am,defaultnormal_vertex:cm,displacementmap_pars_vertex:lm,displacementmap_vertex:hm,emissivemap_fragment:um,emissivemap_pars_fragment:fm,colorspace_fragment:dm,colorspace_pars_fragment:pm,envmap_fragment:mm,envmap_common_pars_fragment:gm,envmap_pars_fragment:xm,envmap_pars_vertex:vm,envmap_physical_pars_fragment:Rm,envmap_vertex:ym,fog_vertex:_m,fog_pars_vertex:Mm,fog_fragment:bm,fog_pars_fragment:Sm,gradientmap_pars_fragment:wm,lightmap_pars_fragment:Tm,lights_lambert_fragment:Am,lights_lambert_pars_fragment:Em,lights_pars_begin:Cm,lights_toon_fragment:Pm,lights_toon_pars_fragment:Im,lights_phong_fragment:Um,lights_phong_pars_fragment:Lm,lights_physical_fragment:Dm,lights_physical_pars_fragment:Nm,lights_fragment_begin:Fm,lights_fragment_maps:zm,lights_fragment_end:Om,logdepthbuf_fragment:Bm,logdepthbuf_pars_fragment:km,logdepthbuf_pars_vertex:Vm,logdepthbuf_vertex:Gm,map_fragment:Hm,map_pars_fragment:Wm,map_particle_fragment:Xm,map_particle_pars_fragment:qm,metalnessmap_fragment:Ym,metalnessmap_pars_fragment:Zm,morphinstance_vertex:Jm,morphcolor_vertex:$m,morphnormal_vertex:jm,morphtarget_pars_vertex:Km,morphtarget_vertex:Qm,normal_fragment_begin:tg,normal_fragment_maps:eg,normal_pars_fragment:ng,normal_pars_vertex:ig,normal_vertex:sg,normalmap_pars_fragment:rg,clearcoat_normal_fragment_begin:og,clearcoat_normal_fragment_maps:ag,clearcoat_pars_fragment:cg,iridescence_pars_fragment:lg,opaque_fragment:hg,packing:ug,premultiplied_alpha_fragment:fg,project_vertex:dg,dithering_fragment:pg,dithering_pars_fragment:mg,roughnessmap_fragment:gg,roughnessmap_pars_fragment:xg,shadowmap_pars_fragment:vg,shadowmap_pars_vertex:yg,shadowmap_vertex:_g,shadowmask_pars_fragment:Mg,skinbase_vertex:bg,skinning_pars_vertex:Sg,skinning_vertex:wg,skinnormal_vertex:Tg,specularmap_fragment:Ag,specularmap_pars_fragment:Eg,tonemapping_fragment:Cg,tonemapping_pars_fragment:Rg,transmission_fragment:Pg,transmission_pars_fragment:Ig,uv_pars_fragment:Ug,uv_pars_vertex:Lg,uv_vertex:Dg,worldpos_vertex:Ng,background_vert:Fg,background_frag:zg,backgroundCube_vert:Og,backgroundCube_frag:Bg,cube_vert:kg,cube_frag:Vg,depth_vert:Gg,depth_frag:Hg,distanceRGBA_vert:Wg,distanceRGBA_frag:Xg,equirect_vert:qg,equirect_frag:Yg,linedashed_vert:Zg,linedashed_frag:Jg,meshbasic_vert:$g,meshbasic_frag:jg,meshlambert_vert:Kg,meshlambert_frag:Qg,meshmatcap_vert:tx,meshmatcap_frag:ex,meshnormal_vert:nx,meshnormal_frag:ix,meshphong_vert:sx,meshphong_frag:rx,meshphysical_vert:ox,meshphysical_frag:ax,meshtoon_vert:cx,meshtoon_frag:lx,points_vert:hx,points_frag:ux,shadow_vert:fx,shadow_frag:dx,sprite_vert:px,sprite_frag:mx},rt={common:{diffuse:{value:new Rt(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Vt}},envmap:{envMap:{value:null},envMapRotation:{value:new Vt},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Vt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Vt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Vt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Vt},normalScale:{value:new Mt(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Vt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Vt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Vt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Vt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Rt(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMap:{value:[]},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotShadowMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMap:{value:[]},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new Rt(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0},uvTransform:{value:new Vt}},sprite:{diffuse:{value:new Rt(16777215)},opacity:{value:1},center:{value:new Mt(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Vt},alphaMap:{value:null},alphaMapTransform:{value:new Vt},alphaTest:{value:0}}},Vn={basic:{uniforms:en([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.fog]),vertexShader:kt.meshbasic_vert,fragmentShader:kt.meshbasic_frag},lambert:{uniforms:en([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new Rt(0)}}]),vertexShader:kt.meshlambert_vert,fragmentShader:kt.meshlambert_frag},phong:{uniforms:en([rt.common,rt.specularmap,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,rt.lights,{emissive:{value:new Rt(0)},specular:{value:new Rt(1118481)},shininess:{value:30}}]),vertexShader:kt.meshphong_vert,fragmentShader:kt.meshphong_frag},standard:{uniforms:en([rt.common,rt.envmap,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.roughnessmap,rt.metalnessmap,rt.fog,rt.lights,{emissive:{value:new Rt(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag},toon:{uniforms:en([rt.common,rt.aomap,rt.lightmap,rt.emissivemap,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.gradientmap,rt.fog,rt.lights,{emissive:{value:new Rt(0)}}]),vertexShader:kt.meshtoon_vert,fragmentShader:kt.meshtoon_frag},matcap:{uniforms:en([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,rt.fog,{matcap:{value:null}}]),vertexShader:kt.meshmatcap_vert,fragmentShader:kt.meshmatcap_frag},points:{uniforms:en([rt.points,rt.fog]),vertexShader:kt.points_vert,fragmentShader:kt.points_frag},dashed:{uniforms:en([rt.common,rt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:kt.linedashed_vert,fragmentShader:kt.linedashed_frag},depth:{uniforms:en([rt.common,rt.displacementmap]),vertexShader:kt.depth_vert,fragmentShader:kt.depth_frag},normal:{uniforms:en([rt.common,rt.bumpmap,rt.normalmap,rt.displacementmap,{opacity:{value:1}}]),vertexShader:kt.meshnormal_vert,fragmentShader:kt.meshnormal_frag},sprite:{uniforms:en([rt.sprite,rt.fog]),vertexShader:kt.sprite_vert,fragmentShader:kt.sprite_frag},background:{uniforms:{uvTransform:{value:new Vt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:kt.background_vert,fragmentShader:kt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Vt}},vertexShader:kt.backgroundCube_vert,fragmentShader:kt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:kt.cube_vert,fragmentShader:kt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:kt.equirect_vert,fragmentShader:kt.equirect_frag},distanceRGBA:{uniforms:en([rt.common,rt.displacementmap,{referencePosition:{value:new E},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:kt.distanceRGBA_vert,fragmentShader:kt.distanceRGBA_frag},shadow:{uniforms:en([rt.lights,rt.fog,{color:{value:new Rt(0)},opacity:{value:1}}]),vertexShader:kt.shadow_vert,fragmentShader:kt.shadow_frag}};Vn.physical={uniforms:en([Vn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Vt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Vt},clearcoatNormalScale:{value:new Mt(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Vt},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Vt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Vt},sheen:{value:0},sheenColor:{value:new Rt(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Vt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Vt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Vt},transmissionSamplerSize:{value:new Mt},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Vt},attenuationDistance:{value:0},attenuationColor:{value:new Rt(0)},specularColor:{value:new Rt(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Vt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Vt},anisotropyVector:{value:new Mt},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Vt}}]),vertexShader:kt.meshphysical_vert,fragmentShader:kt.meshphysical_frag};var ho={r:0,b:0,g:0},Vi=new un,gx=new Xt;function xx(i,t,e,n,s,r,o){let a=new Rt(0),c=r===!0?0:1,l,h,u=null,f=0,d=null;function m(y){let v=y.isScene===!0?y.background:null;return v&&v.isTexture&&(v=(y.backgroundBlurriness>0?e:t).get(v)),v}function x(y){let v=!1,M=m(y);M===null?p(a,c):M&&M.isColor&&(p(M,1),v=!0);let R=i.xr.getEnvironmentBlendMode();R==="additive"?n.buffers.color.setClear(0,0,0,1,o):R==="alpha-blend"&&n.buffers.color.setClear(0,0,0,0,o),(i.autoClear||v)&&(n.buffers.depth.setTest(!0),n.buffers.depth.setMask(!0),n.buffers.color.setMask(!0),i.clear(i.autoClearColor,i.autoClearDepth,i.autoClearStencil))}function g(y,v){let M=m(v);M&&(M.isCubeTexture||M.mapping===Zo)?(h===void 0&&(h=new de(new Wn(1,1,1),new we({name:"BackgroundCubeMaterial",uniforms:Is(Vn.backgroundCube.uniforms),vertexShader:Vn.backgroundCube.vertexShader,fragmentShader:Vn.backgroundCube.fragmentShader,side:Ge,depthTest:!1,depthWrite:!1,fog:!1})),h.geometry.deleteAttribute("normal"),h.geometry.deleteAttribute("uv"),h.onBeforeRender=function(R,A,T){this.matrixWorld.copyPosition(T.matrixWorld)},Object.defineProperty(h.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),s.update(h)),Vi.copy(v.backgroundRotation),Vi.x*=-1,Vi.y*=-1,Vi.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(Vi.y*=-1,Vi.z*=-1),h.material.uniforms.envMap.value=M,h.material.uniforms.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,h.material.uniforms.backgroundBlurriness.value=v.backgroundBlurriness,h.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,h.material.uniforms.backgroundRotation.value.setFromMatrix4(gx.makeRotationFromEuler(Vi)),h.material.toneMapped=oe.getTransfer(M.colorSpace)!==xe,(u!==M||f!==M.version||d!==i.toneMapping)&&(h.material.needsUpdate=!0,u=M,f=M.version,d=i.toneMapping),h.layers.enableAll(),y.unshift(h,h.geometry,h.material,0,0,null)):M&&M.isTexture&&(l===void 0&&(l=new de(new yn(2,2),new we({name:"BackgroundMaterial",uniforms:Is(Vn.background.uniforms),vertexShader:Vn.background.vertexShader,fragmentShader:Vn.background.fragmentShader,side:Dn,depthTest:!1,depthWrite:!1,fog:!1})),l.geometry.deleteAttribute("normal"),Object.defineProperty(l.material,"map",{get:function(){return this.uniforms.t2D.value}}),s.update(l)),l.material.uniforms.t2D.value=M,l.material.uniforms.backgroundIntensity.value=v.backgroundIntensity,l.material.toneMapped=oe.getTransfer(M.colorSpace)!==xe,M.matrixAutoUpdate===!0&&M.updateMatrix(),l.material.uniforms.uvTransform.value.copy(M.matrix),(u!==M||f!==M.version||d!==i.toneMapping)&&(l.material.needsUpdate=!0,u=M,f=M.version,d=i.toneMapping),l.layers.enableAll(),y.unshift(l,l.geometry,l.material,0,0,null))}function p(y,v){y.getRGB(ho,_f(i)),n.buffers.color.setClear(ho.r,ho.g,ho.b,v,o)}return{getClearColor:function(){return a},setClearColor:function(y,v=1){a.set(y),c=v,p(a,c)},getClearAlpha:function(){return c},setClearAlpha:function(y){c=y,p(a,c)},render:x,addToRenderList:g}}function vx(i,t){let e=i.getParameter(i.MAX_VERTEX_ATTRIBS),n={},s=f(null),r=s,o=!1;function a(_,S,F,B,H){let Z=!1,O=u(B,F,S);r!==O&&(r=O,l(r.object)),Z=d(_,B,F,H),Z&&m(_,B,F,H),H!==null&&t.update(H,i.ELEMENT_ARRAY_BUFFER),(Z||o)&&(o=!1,M(_,S,F,B),H!==null&&i.bindBuffer(i.ELEMENT_ARRAY_BUFFER,t.get(H).buffer))}function c(){return i.createVertexArray()}function l(_){return i.bindVertexArray(_)}function h(_){return i.deleteVertexArray(_)}function u(_,S,F){let B=F.wireframe===!0,H=n[_.id];H===void 0&&(H={},n[_.id]=H);let Z=H[S.id];Z===void 0&&(Z={},H[S.id]=Z);let O=Z[B];return O===void 0&&(O=f(c()),Z[B]=O),O}function f(_){let S=[],F=[],B=[];for(let H=0;H<e;H++)S[H]=0,F[H]=0,B[H]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:S,enabledAttributes:F,attributeDivisors:B,object:_,attributes:{},index:null}}function d(_,S,F,B){let H=r.attributes,Z=S.attributes,O=0,Y=F.getAttributes();for(let V in Y)if(Y[V].location>=0){let ot=H[V],st=Z[V];if(st===void 0&&(V==="instanceMatrix"&&_.instanceMatrix&&(st=_.instanceMatrix),V==="instanceColor"&&_.instanceColor&&(st=_.instanceColor)),ot===void 0||ot.attribute!==st||st&&ot.data!==st.data)return!0;O++}return r.attributesNum!==O||r.index!==B}function m(_,S,F,B){let H={},Z=S.attributes,O=0,Y=F.getAttributes();for(let V in Y)if(Y[V].location>=0){let ot=Z[V];ot===void 0&&(V==="instanceMatrix"&&_.instanceMatrix&&(ot=_.instanceMatrix),V==="instanceColor"&&_.instanceColor&&(ot=_.instanceColor));let st={};st.attribute=ot,ot&&ot.data&&(st.data=ot.data),H[V]=st,O++}r.attributes=H,r.attributesNum=O,r.index=B}function x(){let _=r.newAttributes;for(let S=0,F=_.length;S<F;S++)_[S]=0}function g(_){p(_,0)}function p(_,S){let F=r.newAttributes,B=r.enabledAttributes,H=r.attributeDivisors;F[_]=1,B[_]===0&&(i.enableVertexAttribArray(_),B[_]=1),H[_]!==S&&(i.vertexAttribDivisor(_,S),H[_]=S)}function y(){let _=r.newAttributes,S=r.enabledAttributes;for(let F=0,B=S.length;F<B;F++)S[F]!==_[F]&&(i.disableVertexAttribArray(F),S[F]=0)}function v(_,S,F,B,H,Z,O){O===!0?i.vertexAttribIPointer(_,S,F,H,Z):i.vertexAttribPointer(_,S,F,B,H,Z)}function M(_,S,F,B){x();let H=B.attributes,Z=F.getAttributes(),O=S.defaultAttributeValues;for(let Y in Z){let V=Z[Y];if(V.location>=0){let tt=H[Y];if(tt===void 0&&(Y==="instanceMatrix"&&_.instanceMatrix&&(tt=_.instanceMatrix),Y==="instanceColor"&&_.instanceColor&&(tt=_.instanceColor)),tt!==void 0){let ot=tt.normalized,st=tt.itemSize,Ft=t.get(tt);if(Ft===void 0)continue;let At=Ft.buffer,q=Ft.type,$=Ft.bytesPerElement,lt=q===i.INT||q===i.UNSIGNED_INT||tt.gpuType===Ol;if(tt.isInterleavedBufferAttribute){let ht=tt.data,Ct=ht.stride,Et=tt.offset;if(ht.isInstancedInterleavedBuffer){for(let Ht=0;Ht<V.locationSize;Ht++)p(V.location+Ht,ht.meshPerAttribute);_.isInstancedMesh!==!0&&B._maxInstanceCount===void 0&&(B._maxInstanceCount=ht.meshPerAttribute*ht.count)}else for(let Ht=0;Ht<V.locationSize;Ht++)g(V.location+Ht);i.bindBuffer(i.ARRAY_BUFFER,At);for(let Ht=0;Ht<V.locationSize;Ht++)v(V.location+Ht,st/V.locationSize,q,ot,Ct*$,(Et+st/V.locationSize*Ht)*$,lt)}else{if(tt.isInstancedBufferAttribute){for(let ht=0;ht<V.locationSize;ht++)p(V.location+ht,tt.meshPerAttribute);_.isInstancedMesh!==!0&&B._maxInstanceCount===void 0&&(B._maxInstanceCount=tt.meshPerAttribute*tt.count)}else for(let ht=0;ht<V.locationSize;ht++)g(V.location+ht);i.bindBuffer(i.ARRAY_BUFFER,At);for(let ht=0;ht<V.locationSize;ht++)v(V.location+ht,st/V.locationSize,q,ot,st*$,st/V.locationSize*ht*$,lt)}}else if(O!==void 0){let ot=O[Y];if(ot!==void 0)switch(ot.length){case 2:i.vertexAttrib2fv(V.location,ot);break;case 3:i.vertexAttrib3fv(V.location,ot);break;case 4:i.vertexAttrib4fv(V.location,ot);break;default:i.vertexAttrib1fv(V.location,ot)}}}}y()}function R(){P();for(let _ in n){let S=n[_];for(let F in S){let B=S[F];for(let H in B)h(B[H].object),delete B[H];delete S[F]}delete n[_]}}function A(_){if(n[_.id]===void 0)return;let S=n[_.id];for(let F in S){let B=S[F];for(let H in B)h(B[H].object),delete B[H];delete S[F]}delete n[_.id]}function T(_){for(let S in n){let F=n[S];if(F[_.id]===void 0)continue;let B=F[_.id];for(let H in B)h(B[H].object),delete B[H];delete F[_.id]}}function P(){z(),o=!0,r!==s&&(r=s,l(r.object))}function z(){s.geometry=null,s.program=null,s.wireframe=!1}return{setup:a,reset:P,resetDefaultState:z,dispose:R,releaseStatesOfGeometry:A,releaseStatesOfProgram:T,initAttributes:x,enableAttribute:g,disableUnusedAttributes:y}}function yx(i,t,e){let n;function s(l){n=l}function r(l,h){i.drawArrays(n,l,h),e.update(h,n,1)}function o(l,h,u){u!==0&&(i.drawArraysInstanced(n,l,h,u),e.update(h,n,u))}function a(l,h,u){if(u===0)return;t.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,l,0,h,0,u);let d=0;for(let m=0;m<u;m++)d+=h[m];e.update(d,n,1)}function c(l,h,u,f){if(u===0)return;let d=t.get("WEBGL_multi_draw");if(d===null)for(let m=0;m<l.length;m++)o(l[m],h[m],f[m]);else{d.multiDrawArraysInstancedWEBGL(n,l,0,h,0,f,0,u);let m=0;for(let x=0;x<u;x++)m+=h[x];for(let x=0;x<f.length;x++)e.update(m,n,f[x])}}this.setMode=s,this.render=r,this.renderInstances=o,this.renderMultiDraw=a,this.renderMultiDrawInstances=c}function _x(i,t,e,n){let s;function r(){if(s!==void 0)return s;if(t.has("EXT_texture_filter_anisotropic")===!0){let T=t.get("EXT_texture_filter_anisotropic");s=i.getParameter(T.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else s=0;return s}function o(T){return!(T!==Ln&&n.convert(T)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_FORMAT))}function a(T){let P=T===br&&(t.has("EXT_color_buffer_half_float")||t.has("EXT_color_buffer_float"));return!(T!==ai&&n.convert(T)!==i.getParameter(i.IMPLEMENTATION_COLOR_READ_TYPE)&&T!==Gn&&!P)}function c(T){if(T==="highp"){if(i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.HIGH_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.HIGH_FLOAT).precision>0)return"highp";T="mediump"}return T==="mediump"&&i.getShaderPrecisionFormat(i.VERTEX_SHADER,i.MEDIUM_FLOAT).precision>0&&i.getShaderPrecisionFormat(i.FRAGMENT_SHADER,i.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let l=e.precision!==void 0?e.precision:"highp",h=c(l);h!==l&&(console.warn("THREE.WebGLRenderer:",l,"not supported, using",h,"instead."),l=h);let u=e.logarithmicDepthBuffer===!0,f=e.reverseDepthBuffer===!0&&t.has("EXT_clip_control");if(f===!0){let T=t.get("EXT_clip_control");T.clipControlEXT(T.LOWER_LEFT_EXT,T.ZERO_TO_ONE_EXT)}let d=i.getParameter(i.MAX_TEXTURE_IMAGE_UNITS),m=i.getParameter(i.MAX_VERTEX_TEXTURE_IMAGE_UNITS),x=i.getParameter(i.MAX_TEXTURE_SIZE),g=i.getParameter(i.MAX_CUBE_MAP_TEXTURE_SIZE),p=i.getParameter(i.MAX_VERTEX_ATTRIBS),y=i.getParameter(i.MAX_VERTEX_UNIFORM_VECTORS),v=i.getParameter(i.MAX_VARYING_VECTORS),M=i.getParameter(i.MAX_FRAGMENT_UNIFORM_VECTORS),R=m>0,A=i.getParameter(i.MAX_SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:r,getMaxPrecision:c,textureFormatReadable:o,textureTypeReadable:a,precision:l,logarithmicDepthBuffer:u,reverseDepthBuffer:f,maxTextures:d,maxVertexTextures:m,maxTextureSize:x,maxCubemapSize:g,maxAttributes:p,maxVertexUniforms:y,maxVaryings:v,maxFragmentUniforms:M,vertexTextures:R,maxSamples:A}}function Mx(i){let t=this,e=null,n=0,s=!1,r=!1,o=new si,a=new Vt,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(u,f){let d=u.length!==0||f||n!==0||s;return s=f,n=u.length,d},this.beginShadows=function(){r=!0,h(null)},this.endShadows=function(){r=!1},this.setGlobalState=function(u,f){e=h(u,f,0)},this.setState=function(u,f,d){let m=u.clippingPlanes,x=u.clipIntersection,g=u.clipShadows,p=i.get(u);if(!s||m===null||m.length===0||r&&!g)r?h(null):l();else{let y=r?0:n,v=y*4,M=p.clippingState||null;c.value=M,M=h(m,f,v,d);for(let R=0;R!==v;++R)M[R]=e[R];p.clippingState=M,this.numIntersection=x?this.numPlanes:0,this.numPlanes+=y}};function l(){c.value!==e&&(c.value=e,c.needsUpdate=n>0),t.numPlanes=n,t.numIntersection=0}function h(u,f,d,m){let x=u!==null?u.length:0,g=null;if(x!==0){if(g=c.value,m!==!0||g===null){let p=d+x*4,y=f.matrixWorldInverse;a.getNormalMatrix(y),(g===null||g.length<p)&&(g=new Float32Array(p));for(let v=0,M=d;v!==x;++v,M+=4)o.copy(u[v]).applyMatrix4(y,a),o.normal.toArray(g,M),g[M+3]=o.constant}c.value=g,c.needsUpdate=!0}return t.numPlanes=x,t.numIntersection=0,g}}function bx(i){let t=new WeakMap;function e(o,a){return a===bc?o.mapping=Es:a===Sc&&(o.mapping=Cs),o}function n(o){if(o&&o.isTexture){let a=o.mapping;if(a===bc||a===Sc)if(t.has(o)){let c=t.get(o).texture;return e(c,o.mapping)}else{let c=o.image;if(c&&c.height>0){let l=new nl(c.height);return l.fromEquirectangularTexture(i,o),t.set(o,l),o.addEventListener("dispose",s),e(l.texture,o.mapping)}else return null}}return o}function s(o){let a=o.target;a.removeEventListener("dispose",s);let c=t.get(a);c!==void 0&&(t.delete(a),c.dispose())}function r(){t=new WeakMap}return{get:n,dispose:r}}var Oo=class extends Fo{constructor(t=-1,e=1,n=1,s=-1,r=.1,o=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=t,this.right=e,this.top=n,this.bottom=s,this.near=r,this.far=o,this.updateProjectionMatrix()}copy(t,e){return super.copy(t,e),this.left=t.left,this.right=t.right,this.top=t.top,this.bottom=t.bottom,this.near=t.near,this.far=t.far,this.zoom=t.zoom,this.view=t.view===null?null:Object.assign({},t.view),this}setViewOffset(t,e,n,s,r,o){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=t,this.view.fullHeight=e,this.view.offsetX=n,this.view.offsetY=s,this.view.width=r,this.view.height=o,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){let t=(this.right-this.left)/(2*this.zoom),e=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,s=(this.top+this.bottom)/2,r=n-t,o=n+t,a=s+e,c=s-e;if(this.view!==null&&this.view.enabled){let l=(this.right-this.left)/this.view.fullWidth/this.zoom,h=(this.top-this.bottom)/this.view.fullHeight/this.zoom;r+=l*this.view.offsetX,o=r+l*this.view.width,a-=h*this.view.offsetY,c=a-h*this.view.height}this.projectionMatrix.makeOrthographic(r,o,a,c,this.near,this.far,this.coordinateSystem),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(t){let e=super.toJSON(t);return e.object.zoom=this.zoom,e.object.left=this.left,e.object.right=this.right,e.object.top=this.top,e.object.bottom=this.bottom,e.object.near=this.near,e.object.far=this.far,this.view!==null&&(e.object.view=Object.assign({},this.view)),e}},Ms=4,Cu=[.125,.215,.35,.446,.526,.582],qi=20,nc=new Oo,Ru=new Rt,ic=null,sc=0,rc=0,oc=!1,Hi=(1+Math.sqrt(5))/2,vs=1/Hi,Pu=[new E(-Hi,vs,0),new E(Hi,vs,0),new E(-vs,0,Hi),new E(vs,0,Hi),new E(0,Hi,-vs),new E(0,Hi,vs),new E(-1,1,-1),new E(1,1,-1),new E(-1,1,1),new E(1,1,1)],Bo=class{constructor(t){this._renderer=t,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._lodPlanes=[],this._sizeLods=[],this._sigmas=[],this._blurMaterial=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._compileMaterial(this._blurMaterial)}fromScene(t,e=0,n=.1,s=100){ic=this._renderer.getRenderTarget(),sc=this._renderer.getActiveCubeFace(),rc=this._renderer.getActiveMipmapLevel(),oc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(256);let r=this._allocateTargets();return r.depthBuffer=!0,this._sceneToCubeUV(t,n,s,r),e>0&&this._blur(r,0,0,e),this._applyPMREM(r),this._cleanup(r),r}fromEquirectangular(t,e=null){return this._fromTexture(t,e)}fromCubemap(t,e=null){return this._fromTexture(t,e)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=Lu(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=Uu(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose()}_setSize(t){this._lodMax=Math.floor(Math.log2(t)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let t=0;t<this._lodPlanes.length;t++)this._lodPlanes[t].dispose()}_cleanup(t){this._renderer.setRenderTarget(ic,sc,rc),this._renderer.xr.enabled=oc,t.scissorTest=!1,uo(t,0,0,t.width,t.height)}_fromTexture(t,e){t.mapping===Es||t.mapping===Cs?this._setSize(t.image.length===0?16:t.image[0].width||t.image[0].image.width):this._setSize(t.image.width/4),ic=this._renderer.getRenderTarget(),sc=this._renderer.getActiveCubeFace(),rc=this._renderer.getActiveMipmapLevel(),oc=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;let n=e||this._allocateTargets();return this._textureToCubeUV(t,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){let t=3*Math.max(this._cubeSize,112),e=4*this._cubeSize,n={magFilter:ln,minFilter:ln,generateMipmaps:!1,type:br,format:Ln,colorSpace:Pi,depthBuffer:!1},s=Iu(t,e,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==t||this._pingPongRenderTarget.height!==e){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=Iu(t,e,n);let{_lodMax:r}=this;({sizeLods:this._sizeLods,lodPlanes:this._lodPlanes,sigmas:this._sigmas}=Sx(r)),this._blurMaterial=wx(r,t,e)}return s}_compileMaterial(t){let e=new de(this._lodPlanes[0],t);this._renderer.compile(e,nc)}_sceneToCubeUV(t,e,n,s){let a=new nn(90,1,e,n),c=[1,-1,1,1,1,1],l=[1,1,1,-1,-1,-1],h=this._renderer,u=h.autoClear,f=h.toneMapping;h.getClearColor(Ru),h.toneMapping=Ti,h.autoClear=!1;let d=new vn({name:"PMREM.Background",side:Ge,depthWrite:!1,depthTest:!1}),m=new de(new Wn,d),x=!1,g=t.background;g?g.isColor&&(d.color.copy(g),t.background=null,x=!0):(d.color.copy(Ru),x=!0);for(let p=0;p<6;p++){let y=p%3;y===0?(a.up.set(0,c[p],0),a.lookAt(l[p],0,0)):y===1?(a.up.set(0,0,c[p]),a.lookAt(0,l[p],0)):(a.up.set(0,c[p],0),a.lookAt(0,0,l[p]));let v=this._cubeSize;uo(s,y*v,p>2?v:0,v,v),h.setRenderTarget(s),x&&h.render(m,a),h.render(t,a)}m.geometry.dispose(),m.material.dispose(),h.toneMapping=f,h.autoClear=u,t.background=g}_textureToCubeUV(t,e){let n=this._renderer,s=t.mapping===Es||t.mapping===Cs;s?(this._cubemapMaterial===null&&(this._cubemapMaterial=Lu()),this._cubemapMaterial.uniforms.flipEnvMap.value=t.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=Uu());let r=s?this._cubemapMaterial:this._equirectMaterial,o=new de(this._lodPlanes[0],r),a=r.uniforms;a.envMap.value=t;let c=this._cubeSize;uo(e,0,0,3*c,2*c),n.setRenderTarget(e),n.render(o,nc)}_applyPMREM(t){let e=this._renderer,n=e.autoClear;e.autoClear=!1;let s=this._lodPlanes.length;for(let r=1;r<s;r++){let o=Math.sqrt(this._sigmas[r]*this._sigmas[r]-this._sigmas[r-1]*this._sigmas[r-1]),a=Pu[(s-r-1)%Pu.length];this._blur(t,r-1,r,o,a)}e.autoClear=n}_blur(t,e,n,s,r){let o=this._pingPongRenderTarget;this._halfBlur(t,o,e,n,s,"latitudinal",r),this._halfBlur(o,t,n,n,s,"longitudinal",r)}_halfBlur(t,e,n,s,r,o,a){let c=this._renderer,l=this._blurMaterial;o!=="latitudinal"&&o!=="longitudinal"&&console.error("blur direction must be either latitudinal or longitudinal!");let h=3,u=new de(this._lodPlanes[s],l),f=l.uniforms,d=this._sizeLods[n]-1,m=isFinite(r)?Math.PI/(2*d):2*Math.PI/(2*qi-1),x=r/m,g=isFinite(r)?1+Math.floor(h*x):qi;g>qi&&console.warn(`sigmaRadians, ${r}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${qi}`);let p=[],y=0;for(let T=0;T<qi;++T){let P=T/x,z=Math.exp(-P*P/2);p.push(z),T===0?y+=z:T<g&&(y+=2*z)}for(let T=0;T<p.length;T++)p[T]=p[T]/y;f.envMap.value=t.texture,f.samples.value=g,f.weights.value=p,f.latitudinal.value=o==="latitudinal",a&&(f.poleAxis.value=a);let{_lodMax:v}=this;f.dTheta.value=m,f.mipInt.value=v-n;let M=this._sizeLods[s],R=3*M*(s>v-Ms?s-v+Ms:0),A=4*(this._cubeSize-M);uo(e,R,A,3*M,2*M),c.setRenderTarget(e),c.render(u,nc)}};function Sx(i){let t=[],e=[],n=[],s=i,r=i-Ms+1+Cu.length;for(let o=0;o<r;o++){let a=Math.pow(2,s);e.push(a);let c=1/a;o>i-Ms?c=Cu[o-i+Ms-1]:o===0&&(c=0),n.push(c);let l=1/(a-2),h=-l,u=1+l,f=[h,h,u,h,u,u,h,h,u,u,h,u],d=6,m=6,x=3,g=2,p=1,y=new Float32Array(x*m*d),v=new Float32Array(g*m*d),M=new Float32Array(p*m*d);for(let A=0;A<d;A++){let T=A%3*2/3-1,P=A>2?0:-1,z=[T,P,0,T+2/3,P,0,T+2/3,P+1,0,T,P,0,T+2/3,P+1,0,T,P+1,0];y.set(z,x*m*A),v.set(f,g*m*A);let _=[A,A,A,A,A,A];M.set(_,p*m*A)}let R=new ae;R.setAttribute("position",new Ot(y,x)),R.setAttribute("uv",new Ot(v,g)),R.setAttribute("faceIndex",new Ot(M,p)),t.push(R),s>Ms&&s--}return{lodPlanes:t,sizeLods:e,sigmas:n}}function Iu(i,t,e){let n=new ci(i,t,e);return n.texture.mapping=Zo,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function uo(i,t,e,n,s){i.viewport.set(t,e,n,s),i.scissor.set(t,e,n,s)}function wx(i,t,e){let n=new Float32Array(qi),s=new E(0,1,0);return new we({name:"SphericalGaussianBlur",defines:{n:qi,CUBEUV_TEXEL_WIDTH:1/t,CUBEUV_TEXEL_HEIGHT:1/e,CUBEUV_MAX_MIP:`${i}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:s}},vertexShader:Zl(),fragmentShader:`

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
		`,blending:wi,depthTest:!1,depthWrite:!1})}function Uu(){return new we({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:Zl(),fragmentShader:`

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
		`,blending:wi,depthTest:!1,depthWrite:!1})}function Lu(){return new we({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:Zl(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:wi,depthTest:!1,depthWrite:!1})}function Zl(){return`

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
	`}function Tx(i){let t=new WeakMap,e=null;function n(a){if(a&&a.isTexture){let c=a.mapping,l=c===bc||c===Sc,h=c===Es||c===Cs;if(l||h){let u=t.get(a),f=u!==void 0?u.texture.pmremVersion:0;if(a.isRenderTargetTexture&&a.pmremVersion!==f)return e===null&&(e=new Bo(i)),u=l?e.fromEquirectangular(a,u):e.fromCubemap(a,u),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),u.texture;if(u!==void 0)return u.texture;{let d=a.image;return l&&d&&d.height>0||h&&d&&s(d)?(e===null&&(e=new Bo(i)),u=l?e.fromEquirectangular(a):e.fromCubemap(a),u.texture.pmremVersion=a.pmremVersion,t.set(a,u),a.addEventListener("dispose",r),u.texture):null}}}return a}function s(a){let c=0,l=6;for(let h=0;h<l;h++)a[h]!==void 0&&c++;return c===l}function r(a){let c=a.target;c.removeEventListener("dispose",r);let l=t.get(c);l!==void 0&&(t.delete(c),l.dispose())}function o(){t=new WeakMap,e!==null&&(e.dispose(),e=null)}return{get:n,dispose:o}}function Ax(i){let t={};function e(n){if(t[n]!==void 0)return t[n];let s;switch(n){case"WEBGL_depth_texture":s=i.getExtension("WEBGL_depth_texture")||i.getExtension("MOZ_WEBGL_depth_texture")||i.getExtension("WEBKIT_WEBGL_depth_texture");break;case"EXT_texture_filter_anisotropic":s=i.getExtension("EXT_texture_filter_anisotropic")||i.getExtension("MOZ_EXT_texture_filter_anisotropic")||i.getExtension("WEBKIT_EXT_texture_filter_anisotropic");break;case"WEBGL_compressed_texture_s3tc":s=i.getExtension("WEBGL_compressed_texture_s3tc")||i.getExtension("MOZ_WEBGL_compressed_texture_s3tc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_s3tc");break;case"WEBGL_compressed_texture_pvrtc":s=i.getExtension("WEBGL_compressed_texture_pvrtc")||i.getExtension("WEBKIT_WEBGL_compressed_texture_pvrtc");break;default:s=i.getExtension(n)}return t[n]=s,s}return{has:function(n){return e(n)!==null},init:function(){e("EXT_color_buffer_float"),e("WEBGL_clip_cull_distance"),e("OES_texture_float_linear"),e("EXT_color_buffer_half_float"),e("WEBGL_multisampled_render_to_texture"),e("WEBGL_render_shared_exponent")},get:function(n){let s=e(n);return s===null&&wo("THREE.WebGLRenderer: "+n+" extension not supported."),s}}}function Ex(i,t,e,n){let s={},r=new WeakMap;function o(u){let f=u.target;f.index!==null&&t.remove(f.index);for(let m in f.attributes)t.remove(f.attributes[m]);for(let m in f.morphAttributes){let x=f.morphAttributes[m];for(let g=0,p=x.length;g<p;g++)t.remove(x[g])}f.removeEventListener("dispose",o),delete s[f.id];let d=r.get(f);d&&(t.remove(d),r.delete(f)),n.releaseStatesOfGeometry(f),f.isInstancedBufferGeometry===!0&&delete f._maxInstanceCount,e.memory.geometries--}function a(u,f){return s[f.id]===!0||(f.addEventListener("dispose",o),s[f.id]=!0,e.memory.geometries++),f}function c(u){let f=u.attributes;for(let m in f)t.update(f[m],i.ARRAY_BUFFER);let d=u.morphAttributes;for(let m in d){let x=d[m];for(let g=0,p=x.length;g<p;g++)t.update(x[g],i.ARRAY_BUFFER)}}function l(u){let f=[],d=u.index,m=u.attributes.position,x=0;if(d!==null){let y=d.array;x=d.version;for(let v=0,M=y.length;v<M;v+=3){let R=y[v+0],A=y[v+1],T=y[v+2];f.push(R,A,A,T,T,R)}}else if(m!==void 0){let y=m.array;x=m.version;for(let v=0,M=y.length/3-1;v<M;v+=3){let R=v+0,A=v+1,T=v+2;f.push(R,A,A,T,T,R)}}else return;let g=new(vf(f)?No:Do)(f,1);g.version=x;let p=r.get(u);p&&t.remove(p),r.set(u,g)}function h(u){let f=r.get(u);if(f){let d=u.index;d!==null&&f.version<d.version&&l(u)}else l(u);return r.get(u)}return{get:a,update:c,getWireframeAttribute:h}}function Cx(i,t,e){let n;function s(f){n=f}let r,o;function a(f){r=f.type,o=f.bytesPerElement}function c(f,d){i.drawElements(n,d,r,f*o),e.update(d,n,1)}function l(f,d,m){m!==0&&(i.drawElementsInstanced(n,d,r,f*o,m),e.update(d,n,m))}function h(f,d,m){if(m===0)return;t.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,r,f,0,m);let g=0;for(let p=0;p<m;p++)g+=d[p];e.update(g,n,1)}function u(f,d,m,x){if(m===0)return;let g=t.get("WEBGL_multi_draw");if(g===null)for(let p=0;p<f.length;p++)l(f[p]/o,d[p],x[p]);else{g.multiDrawElementsInstancedWEBGL(n,d,0,r,f,0,x,0,m);let p=0;for(let y=0;y<m;y++)p+=d[y];for(let y=0;y<x.length;y++)e.update(p,n,x[y])}}this.setMode=s,this.setIndex=a,this.render=c,this.renderInstances=l,this.renderMultiDraw=h,this.renderMultiDrawInstances=u}function Rx(i){let t={geometries:0,textures:0},e={frame:0,calls:0,triangles:0,points:0,lines:0};function n(r,o,a){switch(e.calls++,o){case i.TRIANGLES:e.triangles+=a*(r/3);break;case i.LINES:e.lines+=a*(r/2);break;case i.LINE_STRIP:e.lines+=a*(r-1);break;case i.LINE_LOOP:e.lines+=a*r;break;case i.POINTS:e.points+=a*r;break;default:console.error("THREE.WebGLInfo: Unknown draw mode:",o);break}}function s(){e.calls=0,e.triangles=0,e.points=0,e.lines=0}return{memory:t,render:e,programs:null,autoReset:!0,reset:s,update:n}}function Px(i,t,e){let n=new WeakMap,s=new he;function r(o,a,c){let l=o.morphTargetInfluences,h=a.morphAttributes.position||a.morphAttributes.normal||a.morphAttributes.color,u=h!==void 0?h.length:0,f=n.get(a);if(f===void 0||f.count!==u){let z=function(){T.dispose(),n.delete(a),a.removeEventListener("dispose",z)};f!==void 0&&f.texture.dispose();let d=a.morphAttributes.position!==void 0,m=a.morphAttributes.normal!==void 0,x=a.morphAttributes.color!==void 0,g=a.morphAttributes.position||[],p=a.morphAttributes.normal||[],y=a.morphAttributes.color||[],v=0;d===!0&&(v=1),m===!0&&(v=2),x===!0&&(v=3);let M=a.attributes.position.count*v,R=1;M>t.maxTextureSize&&(R=Math.ceil(M/t.maxTextureSize),M=t.maxTextureSize);let A=new Float32Array(M*R*4*u),T=new Io(A,M,R,u);T.type=Gn,T.needsUpdate=!0;let P=v*4;for(let _=0;_<u;_++){let S=g[_],F=p[_],B=y[_],H=M*R*4*_;for(let Z=0;Z<S.count;Z++){let O=Z*P;d===!0&&(s.fromBufferAttribute(S,Z),A[H+O+0]=s.x,A[H+O+1]=s.y,A[H+O+2]=s.z,A[H+O+3]=0),m===!0&&(s.fromBufferAttribute(F,Z),A[H+O+4]=s.x,A[H+O+5]=s.y,A[H+O+6]=s.z,A[H+O+7]=0),x===!0&&(s.fromBufferAttribute(B,Z),A[H+O+8]=s.x,A[H+O+9]=s.y,A[H+O+10]=s.z,A[H+O+11]=B.itemSize===4?s.w:1)}}f={count:u,texture:T,size:new Mt(M,R)},n.set(a,f),a.addEventListener("dispose",z)}if(o.isInstancedMesh===!0&&o.morphTexture!==null)c.getUniforms().setValue(i,"morphTexture",o.morphTexture,e);else{let d=0;for(let x=0;x<l.length;x++)d+=l[x];let m=a.morphTargetsRelative?1:1-d;c.getUniforms().setValue(i,"morphTargetBaseInfluence",m),c.getUniforms().setValue(i,"morphTargetInfluences",l)}c.getUniforms().setValue(i,"morphTargetsTexture",f.texture,e),c.getUniforms().setValue(i,"morphTargetsTextureSize",f.size)}return{update:r}}function Ix(i,t,e,n){let s=new WeakMap;function r(c){let l=n.render.frame,h=c.geometry,u=t.get(c,h);if(s.get(u)!==l&&(t.update(u),s.set(u,l)),c.isInstancedMesh&&(c.hasEventListener("dispose",a)===!1&&c.addEventListener("dispose",a),s.get(c)!==l&&(e.update(c.instanceMatrix,i.ARRAY_BUFFER),c.instanceColor!==null&&e.update(c.instanceColor,i.ARRAY_BUFFER),s.set(c,l))),c.isSkinnedMesh){let f=c.skeleton;s.get(f)!==l&&(f.update(),s.set(f,l))}return u}function o(){s=new WeakMap}function a(c){let l=c.target;l.removeEventListener("dispose",a),e.remove(l.instanceMatrix),l.instanceColor!==null&&e.remove(l.instanceColor)}return{update:r,dispose:o}}var ko=class extends sn{constructor(t,e,n,s,r,o,a,c,l,h=Ss){if(h!==Ss&&h!==Ps)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");n===void 0&&h===Ss&&(n=Zi),n===void 0&&h===Ps&&(n=Rs),super(null,s,r,o,a,c,h,n,l),this.isDepthTexture=!0,this.image={width:t,height:e},this.magFilter=a!==void 0?a:hn,this.minFilter=c!==void 0?c:hn,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(t){return super.copy(t),this.compareFunction=t.compareFunction,this}toJSON(t){let e=super.toJSON(t);return this.compareFunction!==null&&(e.compareFunction=this.compareFunction),e}},bf=new sn,Du=new ko(1,1),Sf=new Io,wf=new tl,Tf=new zo,Nu=[],Fu=[],zu=new Float32Array(16),Ou=new Float32Array(9),Bu=new Float32Array(4);function Fs(i,t,e){let n=i[0];if(n<=0||n>0)return i;let s=t*e,r=Nu[s];if(r===void 0&&(r=new Float32Array(s),Nu[s]=r),t!==0){n.toArray(r,0);for(let o=1,a=0;o!==t;++o)a+=e,i[o].toArray(r,a)}return r}function De(i,t){if(i.length!==t.length)return!1;for(let e=0,n=i.length;e<n;e++)if(i[e]!==t[e])return!1;return!0}function Ne(i,t){for(let e=0,n=t.length;e<n;e++)i[e]=t[e]}function jo(i,t){let e=Fu[t];e===void 0&&(e=new Int32Array(t),Fu[t]=e);for(let n=0;n!==t;++n)e[n]=i.allocateTextureUnit();return e}function Ux(i,t){let e=this.cache;e[0]!==t&&(i.uniform1f(this.addr,t),e[0]=t)}function Lx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2f(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(De(e,t))return;i.uniform2fv(this.addr,t),Ne(e,t)}}function Dx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3f(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else if(t.r!==void 0)(e[0]!==t.r||e[1]!==t.g||e[2]!==t.b)&&(i.uniform3f(this.addr,t.r,t.g,t.b),e[0]=t.r,e[1]=t.g,e[2]=t.b);else{if(De(e,t))return;i.uniform3fv(this.addr,t),Ne(e,t)}}function Nx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4f(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(De(e,t))return;i.uniform4fv(this.addr,t),Ne(e,t)}}function Fx(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(De(e,t))return;i.uniformMatrix2fv(this.addr,!1,t),Ne(e,t)}else{if(De(e,n))return;Bu.set(n),i.uniformMatrix2fv(this.addr,!1,Bu),Ne(e,n)}}function zx(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(De(e,t))return;i.uniformMatrix3fv(this.addr,!1,t),Ne(e,t)}else{if(De(e,n))return;Ou.set(n),i.uniformMatrix3fv(this.addr,!1,Ou),Ne(e,n)}}function Ox(i,t){let e=this.cache,n=t.elements;if(n===void 0){if(De(e,t))return;i.uniformMatrix4fv(this.addr,!1,t),Ne(e,t)}else{if(De(e,n))return;zu.set(n),i.uniformMatrix4fv(this.addr,!1,zu),Ne(e,n)}}function Bx(i,t){let e=this.cache;e[0]!==t&&(i.uniform1i(this.addr,t),e[0]=t)}function kx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2i(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(De(e,t))return;i.uniform2iv(this.addr,t),Ne(e,t)}}function Vx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3i(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(De(e,t))return;i.uniform3iv(this.addr,t),Ne(e,t)}}function Gx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4i(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(De(e,t))return;i.uniform4iv(this.addr,t),Ne(e,t)}}function Hx(i,t){let e=this.cache;e[0]!==t&&(i.uniform1ui(this.addr,t),e[0]=t)}function Wx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y)&&(i.uniform2ui(this.addr,t.x,t.y),e[0]=t.x,e[1]=t.y);else{if(De(e,t))return;i.uniform2uiv(this.addr,t),Ne(e,t)}}function Xx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z)&&(i.uniform3ui(this.addr,t.x,t.y,t.z),e[0]=t.x,e[1]=t.y,e[2]=t.z);else{if(De(e,t))return;i.uniform3uiv(this.addr,t),Ne(e,t)}}function qx(i,t){let e=this.cache;if(t.x!==void 0)(e[0]!==t.x||e[1]!==t.y||e[2]!==t.z||e[3]!==t.w)&&(i.uniform4ui(this.addr,t.x,t.y,t.z,t.w),e[0]=t.x,e[1]=t.y,e[2]=t.z,e[3]=t.w);else{if(De(e,t))return;i.uniform4uiv(this.addr,t),Ne(e,t)}}function Yx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s);let r;this.type===i.SAMPLER_2D_SHADOW?(Du.compareFunction=xf,r=Du):r=bf,e.setTexture2D(t||r,s)}function Zx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture3D(t||wf,s)}function Jx(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTextureCube(t||Tf,s)}function $x(i,t,e){let n=this.cache,s=e.allocateTextureUnit();n[0]!==s&&(i.uniform1i(this.addr,s),n[0]=s),e.setTexture2DArray(t||Sf,s)}function jx(i){switch(i){case 5126:return Ux;case 35664:return Lx;case 35665:return Dx;case 35666:return Nx;case 35674:return Fx;case 35675:return zx;case 35676:return Ox;case 5124:case 35670:return Bx;case 35667:case 35671:return kx;case 35668:case 35672:return Vx;case 35669:case 35673:return Gx;case 5125:return Hx;case 36294:return Wx;case 36295:return Xx;case 36296:return qx;case 35678:case 36198:case 36298:case 36306:case 35682:return Yx;case 35679:case 36299:case 36307:return Zx;case 35680:case 36300:case 36308:case 36293:return Jx;case 36289:case 36303:case 36311:case 36292:return $x}}function Kx(i,t){i.uniform1fv(this.addr,t)}function Qx(i,t){let e=Fs(t,this.size,2);i.uniform2fv(this.addr,e)}function tv(i,t){let e=Fs(t,this.size,3);i.uniform3fv(this.addr,e)}function ev(i,t){let e=Fs(t,this.size,4);i.uniform4fv(this.addr,e)}function nv(i,t){let e=Fs(t,this.size,4);i.uniformMatrix2fv(this.addr,!1,e)}function iv(i,t){let e=Fs(t,this.size,9);i.uniformMatrix3fv(this.addr,!1,e)}function sv(i,t){let e=Fs(t,this.size,16);i.uniformMatrix4fv(this.addr,!1,e)}function rv(i,t){i.uniform1iv(this.addr,t)}function ov(i,t){i.uniform2iv(this.addr,t)}function av(i,t){i.uniform3iv(this.addr,t)}function cv(i,t){i.uniform4iv(this.addr,t)}function lv(i,t){i.uniform1uiv(this.addr,t)}function hv(i,t){i.uniform2uiv(this.addr,t)}function uv(i,t){i.uniform3uiv(this.addr,t)}function fv(i,t){i.uniform4uiv(this.addr,t)}function dv(i,t,e){let n=this.cache,s=t.length,r=jo(e,s);De(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTexture2D(t[o]||bf,r[o])}function pv(i,t,e){let n=this.cache,s=t.length,r=jo(e,s);De(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTexture3D(t[o]||wf,r[o])}function mv(i,t,e){let n=this.cache,s=t.length,r=jo(e,s);De(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTextureCube(t[o]||Tf,r[o])}function gv(i,t,e){let n=this.cache,s=t.length,r=jo(e,s);De(n,r)||(i.uniform1iv(this.addr,r),Ne(n,r));for(let o=0;o!==s;++o)e.setTexture2DArray(t[o]||Sf,r[o])}function xv(i){switch(i){case 5126:return Kx;case 35664:return Qx;case 35665:return tv;case 35666:return ev;case 35674:return nv;case 35675:return iv;case 35676:return sv;case 5124:case 35670:return rv;case 35667:case 35671:return ov;case 35668:case 35672:return av;case 35669:case 35673:return cv;case 5125:return lv;case 36294:return hv;case 36295:return uv;case 36296:return fv;case 35678:case 36198:case 36298:case 36306:case 35682:return dv;case 35679:case 36299:case 36307:return pv;case 35680:case 36300:case 36308:case 36293:return mv;case 36289:case 36303:case 36311:case 36292:return gv}}var il=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.setValue=jx(e.type)}},sl=class{constructor(t,e,n){this.id=t,this.addr=n,this.cache=[],this.type=e.type,this.size=e.size,this.setValue=xv(e.type)}},rl=class{constructor(t){this.id=t,this.seq=[],this.map={}}setValue(t,e,n){let s=this.seq;for(let r=0,o=s.length;r!==o;++r){let a=s[r];a.setValue(t,e[a.id],n)}}},ac=/(\w+)(\])?(\[|\.)?/g;function ku(i,t){i.seq.push(t),i.map[t.id]=t}function vv(i,t,e){let n=i.name,s=n.length;for(ac.lastIndex=0;;){let r=ac.exec(n),o=ac.lastIndex,a=r[1],c=r[2]==="]",l=r[3];if(c&&(a=a|0),l===void 0||l==="["&&o+2===s){ku(e,l===void 0?new il(a,i,t):new sl(a,i,t));break}else{let u=e.map[a];u===void 0&&(u=new rl(a),ku(e,u)),e=u}}}var Ts=class{constructor(t,e){this.seq=[],this.map={};let n=t.getProgramParameter(e,t.ACTIVE_UNIFORMS);for(let s=0;s<n;++s){let r=t.getActiveUniform(e,s),o=t.getUniformLocation(e,r.name);vv(r,o,this)}}setValue(t,e,n,s){let r=this.map[e];r!==void 0&&r.setValue(t,n,s)}setOptional(t,e,n){let s=e[n];s!==void 0&&this.setValue(t,n,s)}static upload(t,e,n,s){for(let r=0,o=e.length;r!==o;++r){let a=e[r],c=n[a.id];c.needsUpdate!==!1&&a.setValue(t,c.value,s)}}static seqWithValue(t,e){let n=[];for(let s=0,r=t.length;s!==r;++s){let o=t[s];o.id in e&&n.push(o)}return n}};function Vu(i,t,e){let n=i.createShader(t);return i.shaderSource(n,e),i.compileShader(n),n}var yv=37297,_v=0;function Mv(i,t){let e=i.split(`
`),n=[],s=Math.max(t-6,0),r=Math.min(t+6,e.length);for(let o=s;o<r;o++){let a=o+1;n.push(`${a===t?">":" "} ${a}: ${e[o]}`)}return n.join(`
`)}function bv(i){let t=oe.getPrimaries(oe.workingColorSpace),e=oe.getPrimaries(i),n;switch(t===e?n="":t===Co&&e===Eo?n="LinearDisplayP3ToLinearSRGB":t===Eo&&e===Co&&(n="LinearSRGBToLinearDisplayP3"),i){case Pi:case $o:return[n,"LinearTransferOETF"];case xn:case ql:return[n,"sRGBTransferOETF"];default:return console.warn("THREE.WebGLProgram: Unsupported color space:",i),[n,"LinearTransferOETF"]}}function Gu(i,t,e){let n=i.getShaderParameter(t,i.COMPILE_STATUS),s=i.getShaderInfoLog(t).trim();if(n&&s==="")return"";let r=/ERROR: 0:(\d+)/.exec(s);if(r){let o=parseInt(r[1]);return e.toUpperCase()+`

`+s+`

`+Mv(i.getShaderSource(t),o)}else return s}function Sv(i,t){let e=bv(t);return`vec4 ${i}( vec4 value ) { return ${e[0]}( ${e[1]}( value ) ); }`}function wv(i,t){let e;switch(t){case Dp:e="Linear";break;case Np:e="Reinhard";break;case Fp:e="Cineon";break;case zp:e="ACESFilmic";break;case Bp:e="AgX";break;case kp:e="Neutral";break;case Op:e="Custom";break;default:console.warn("THREE.WebGLProgram: Unsupported toneMapping:",t),e="Linear"}return"vec3 "+i+"( vec3 color ) { return "+e+"ToneMapping( color ); }"}var fo=new E;function Tv(){oe.getLuminanceCoefficients(fo);let i=fo.x.toFixed(4),t=fo.y.toFixed(4),e=fo.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${i}, ${t}, ${e} );`,"	return dot( weights, rgb );","}"].join(`
`)}function Av(i){return[i.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",i.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Qs).join(`
`)}function Ev(i){let t=[];for(let e in i){let n=i[e];n!==!1&&t.push("#define "+e+" "+n)}return t.join(`
`)}function Cv(i,t){let e={},n=i.getProgramParameter(t,i.ACTIVE_ATTRIBUTES);for(let s=0;s<n;s++){let r=i.getActiveAttrib(t,s),o=r.name,a=1;r.type===i.FLOAT_MAT2&&(a=2),r.type===i.FLOAT_MAT3&&(a=3),r.type===i.FLOAT_MAT4&&(a=4),e[o]={type:r.type,location:i.getAttribLocation(t,o),locationSize:a}}return e}function Qs(i){return i!==""}function Hu(i,t){let e=t.numSpotLightShadows+t.numSpotLightMaps-t.numSpotLightShadowsWithMaps;return i.replace(/NUM_DIR_LIGHTS/g,t.numDirLights).replace(/NUM_SPOT_LIGHTS/g,t.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,t.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,e).replace(/NUM_RECT_AREA_LIGHTS/g,t.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,t.numPointLights).replace(/NUM_HEMI_LIGHTS/g,t.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,t.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,t.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,t.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,t.numPointLightShadows)}function Wu(i,t){return i.replace(/NUM_CLIPPING_PLANES/g,t.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,t.numClippingPlanes-t.numClipIntersection)}var Rv=/^[ \t]*#include +<([\w\d./]+)>/gm;function ol(i){return i.replace(Rv,Iv)}var Pv=new Map;function Iv(i,t){let e=kt[t];if(e===void 0){let n=Pv.get(t);if(n!==void 0)e=kt[n],console.warn('THREE.WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',t,n);else throw new Error("Can not resolve #include <"+t+">")}return ol(e)}var Uv=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function Xu(i){return i.replace(Uv,Lv)}function Lv(i,t,e,n){let s="";for(let r=parseInt(t);r<parseInt(e);r++)s+=n.replace(/\[\s*i\s*\]/g,"[ "+r+" ]").replace(/UNROLLED_LOOP_INDEX/g,r);return s}function qu(i){let t=`precision ${i.precision} float;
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
#define LOW_PRECISION`),t}function Dv(i){let t="SHADOWMAP_TYPE_BASIC";return i.shadowMapType===zl?t="SHADOWMAP_TYPE_PCF":i.shadowMapType===dp?t="SHADOWMAP_TYPE_PCF_SOFT":i.shadowMapType===ii&&(t="SHADOWMAP_TYPE_VSM"),t}function Nv(i){let t="ENVMAP_TYPE_CUBE";if(i.envMap)switch(i.envMapMode){case Es:case Cs:t="ENVMAP_TYPE_CUBE";break;case Zo:t="ENVMAP_TYPE_CUBE_UV";break}return t}function Fv(i){let t="ENVMAP_MODE_REFLECTION";if(i.envMap)switch(i.envMapMode){case Cs:t="ENVMAP_MODE_REFRACTION";break}return t}function zv(i){let t="ENVMAP_BLENDING_NONE";if(i.envMap)switch(i.combine){case Yo:t="ENVMAP_BLENDING_MULTIPLY";break;case Up:t="ENVMAP_BLENDING_MIX";break;case Lp:t="ENVMAP_BLENDING_ADD";break}return t}function Ov(i){let t=i.envMapCubeUVHeight;if(t===null)return null;let e=Math.log2(t)-2,n=1/t;return{texelWidth:1/(3*Math.max(Math.pow(2,e),7*16)),texelHeight:n,maxMip:e}}function Bv(i,t,e,n){let s=i.getContext(),r=e.defines,o=e.vertexShader,a=e.fragmentShader,c=Dv(e),l=Nv(e),h=Fv(e),u=zv(e),f=Ov(e),d=Av(e),m=Ev(r),x=s.createProgram(),g,p,y=e.glslVersion?"#version "+e.glslVersion+`
`:"";e.isRawShaderMaterial?(g=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(Qs).join(`
`),g.length>0&&(g+=`
`),p=["#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m].filter(Qs).join(`
`),p.length>0&&(p+=`
`)):(g=[qu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",e.batching?"#define USE_BATCHING":"",e.batchingColor?"#define USE_BATCHING_COLOR":"",e.instancing?"#define USE_INSTANCING":"",e.instancingColor?"#define USE_INSTANCING_COLOR":"",e.instancingMorph?"#define USE_INSTANCING_MORPH":"",e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.map?"#define USE_MAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+h:"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.displacementMap?"#define USE_DISPLACEMENTMAP":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.mapUv?"#define MAP_UV "+e.mapUv:"",e.alphaMapUv?"#define ALPHAMAP_UV "+e.alphaMapUv:"",e.lightMapUv?"#define LIGHTMAP_UV "+e.lightMapUv:"",e.aoMapUv?"#define AOMAP_UV "+e.aoMapUv:"",e.emissiveMapUv?"#define EMISSIVEMAP_UV "+e.emissiveMapUv:"",e.bumpMapUv?"#define BUMPMAP_UV "+e.bumpMapUv:"",e.normalMapUv?"#define NORMALMAP_UV "+e.normalMapUv:"",e.displacementMapUv?"#define DISPLACEMENTMAP_UV "+e.displacementMapUv:"",e.metalnessMapUv?"#define METALNESSMAP_UV "+e.metalnessMapUv:"",e.roughnessMapUv?"#define ROUGHNESSMAP_UV "+e.roughnessMapUv:"",e.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+e.anisotropyMapUv:"",e.clearcoatMapUv?"#define CLEARCOATMAP_UV "+e.clearcoatMapUv:"",e.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+e.clearcoatNormalMapUv:"",e.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+e.clearcoatRoughnessMapUv:"",e.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+e.iridescenceMapUv:"",e.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+e.iridescenceThicknessMapUv:"",e.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+e.sheenColorMapUv:"",e.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+e.sheenRoughnessMapUv:"",e.specularMapUv?"#define SPECULARMAP_UV "+e.specularMapUv:"",e.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+e.specularColorMapUv:"",e.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+e.specularIntensityMapUv:"",e.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+e.transmissionMapUv:"",e.thicknessMapUv?"#define THICKNESSMAP_UV "+e.thicknessMapUv:"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.flatShading?"#define FLAT_SHADED":"",e.skinning?"#define USE_SKINNING":"",e.morphTargets?"#define USE_MORPHTARGETS":"",e.morphNormals&&e.flatShading===!1?"#define USE_MORPHNORMALS":"",e.morphColors?"#define USE_MORPHCOLORS":"",e.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+e.morphTextureStride:"",e.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+e.morphTargetsCount:"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.sizeAttenuation?"#define USE_SIZEATTENUATION":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Qs).join(`
`),p=[qu(e),"#define SHADER_TYPE "+e.shaderType,"#define SHADER_NAME "+e.shaderName,m,e.useFog&&e.fog?"#define USE_FOG":"",e.useFog&&e.fogExp2?"#define FOG_EXP2":"",e.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",e.map?"#define USE_MAP":"",e.matcap?"#define USE_MATCAP":"",e.envMap?"#define USE_ENVMAP":"",e.envMap?"#define "+l:"",e.envMap?"#define "+h:"",e.envMap?"#define "+u:"",f?"#define CUBEUV_TEXEL_WIDTH "+f.texelWidth:"",f?"#define CUBEUV_TEXEL_HEIGHT "+f.texelHeight:"",f?"#define CUBEUV_MAX_MIP "+f.maxMip+".0":"",e.lightMap?"#define USE_LIGHTMAP":"",e.aoMap?"#define USE_AOMAP":"",e.bumpMap?"#define USE_BUMPMAP":"",e.normalMap?"#define USE_NORMALMAP":"",e.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",e.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",e.emissiveMap?"#define USE_EMISSIVEMAP":"",e.anisotropy?"#define USE_ANISOTROPY":"",e.anisotropyMap?"#define USE_ANISOTROPYMAP":"",e.clearcoat?"#define USE_CLEARCOAT":"",e.clearcoatMap?"#define USE_CLEARCOATMAP":"",e.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",e.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",e.dispersion?"#define USE_DISPERSION":"",e.iridescence?"#define USE_IRIDESCENCE":"",e.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",e.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",e.specularMap?"#define USE_SPECULARMAP":"",e.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",e.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",e.roughnessMap?"#define USE_ROUGHNESSMAP":"",e.metalnessMap?"#define USE_METALNESSMAP":"",e.alphaMap?"#define USE_ALPHAMAP":"",e.alphaTest?"#define USE_ALPHATEST":"",e.alphaHash?"#define USE_ALPHAHASH":"",e.sheen?"#define USE_SHEEN":"",e.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",e.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",e.transmission?"#define USE_TRANSMISSION":"",e.transmissionMap?"#define USE_TRANSMISSIONMAP":"",e.thicknessMap?"#define USE_THICKNESSMAP":"",e.vertexTangents&&e.flatShading===!1?"#define USE_TANGENT":"",e.vertexColors||e.instancingColor||e.batchingColor?"#define USE_COLOR":"",e.vertexAlphas?"#define USE_COLOR_ALPHA":"",e.vertexUv1s?"#define USE_UV1":"",e.vertexUv2s?"#define USE_UV2":"",e.vertexUv3s?"#define USE_UV3":"",e.pointsUvs?"#define USE_POINTS_UV":"",e.gradientMap?"#define USE_GRADIENTMAP":"",e.flatShading?"#define FLAT_SHADED":"",e.doubleSided?"#define DOUBLE_SIDED":"",e.flipSided?"#define FLIP_SIDED":"",e.shadowMapEnabled?"#define USE_SHADOWMAP":"",e.shadowMapEnabled?"#define "+c:"",e.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",e.numLightProbes>0?"#define USE_LIGHT_PROBES":"",e.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",e.logarithmicDepthBuffer?"#define USE_LOGDEPTHBUF":"",e.reverseDepthBuffer?"#define USE_REVERSEDEPTHBUF":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",e.toneMapping!==Ti?"#define TONE_MAPPING":"",e.toneMapping!==Ti?kt.tonemapping_pars_fragment:"",e.toneMapping!==Ti?wv("toneMapping",e.toneMapping):"",e.dithering?"#define DITHERING":"",e.opaque?"#define OPAQUE":"",kt.colorspace_pars_fragment,Sv("linearToOutputTexel",e.outputColorSpace),Tv(),e.useDepthPacking?"#define DEPTH_PACKING "+e.depthPacking:"",`
`].filter(Qs).join(`
`)),o=ol(o),o=Hu(o,e),o=Wu(o,e),a=ol(a),a=Hu(a,e),a=Wu(a,e),o=Xu(o),a=Xu(a),e.isRawShaderMaterial!==!0&&(y=`#version 300 es
`,g=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,p=["#define varying in",e.glslVersion===lu?"":"layout(location = 0) out highp vec4 pc_fragColor;",e.glslVersion===lu?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+p);let v=y+g+o,M=y+p+a,R=Vu(s,s.VERTEX_SHADER,v),A=Vu(s,s.FRAGMENT_SHADER,M);s.attachShader(x,R),s.attachShader(x,A),e.index0AttributeName!==void 0?s.bindAttribLocation(x,0,e.index0AttributeName):e.morphTargets===!0&&s.bindAttribLocation(x,0,"position"),s.linkProgram(x);function T(S){if(i.debug.checkShaderErrors){let F=s.getProgramInfoLog(x).trim(),B=s.getShaderInfoLog(R).trim(),H=s.getShaderInfoLog(A).trim(),Z=!0,O=!0;if(s.getProgramParameter(x,s.LINK_STATUS)===!1)if(Z=!1,typeof i.debug.onShaderError=="function")i.debug.onShaderError(s,x,R,A);else{let Y=Gu(s,R,"vertex"),V=Gu(s,A,"fragment");console.error("THREE.WebGLProgram: Shader Error "+s.getError()+" - VALIDATE_STATUS "+s.getProgramParameter(x,s.VALIDATE_STATUS)+`

Material Name: `+S.name+`
Material Type: `+S.type+`

Program Info Log: `+F+`
`+Y+`
`+V)}else F!==""?console.warn("THREE.WebGLProgram: Program Info Log:",F):(B===""||H==="")&&(O=!1);O&&(S.diagnostics={runnable:Z,programLog:F,vertexShader:{log:B,prefix:g},fragmentShader:{log:H,prefix:p}})}s.deleteShader(R),s.deleteShader(A),P=new Ts(s,x),z=Cv(s,x)}let P;this.getUniforms=function(){return P===void 0&&T(this),P};let z;this.getAttributes=function(){return z===void 0&&T(this),z};let _=e.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return _===!1&&(_=s.getProgramParameter(x,yv)),_},this.destroy=function(){n.releaseStatesOfProgram(this),s.deleteProgram(x),this.program=void 0},this.type=e.shaderType,this.name=e.shaderName,this.id=_v++,this.cacheKey=t,this.usedTimes=1,this.program=x,this.vertexShader=R,this.fragmentShader=A,this}var kv=0,al=class{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(t){let e=t.vertexShader,n=t.fragmentShader,s=this._getShaderStage(e),r=this._getShaderStage(n),o=this._getShaderCacheForMaterial(t);return o.has(s)===!1&&(o.add(s),s.usedTimes++),o.has(r)===!1&&(o.add(r),r.usedTimes++),this}remove(t){let e=this.materialCache.get(t);for(let n of e)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(t),this}getVertexShaderID(t){return this._getShaderStage(t.vertexShader).id}getFragmentShaderID(t){return this._getShaderStage(t.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(t){let e=this.materialCache,n=e.get(t);return n===void 0&&(n=new Set,e.set(t,n)),n}_getShaderStage(t){let e=this.shaderCache,n=e.get(t);return n===void 0&&(n=new cl(t),e.set(t,n)),n}},cl=class{constructor(t){this.id=kv++,this.code=t,this.usedTimes=0}};function Vv(i,t,e,n,s,r,o){let a=new Lo,c=new al,l=new Set,h=[],u=s.logarithmicDepthBuffer,f=s.reverseDepthBuffer,d=s.vertexTextures,m=s.precision,x={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distanceRGBA",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function g(_){return l.add(_),_===0?"uv":`uv${_}`}function p(_,S,F,B,H){let Z=B.fog,O=H.geometry,Y=_.isMeshStandardMaterial?B.environment:null,V=(_.isMeshStandardMaterial?e:t).get(_.envMap||Y),tt=V&&V.mapping===Zo?V.image.height:null,ot=x[_.type];_.precision!==null&&(m=s.getMaxPrecision(_.precision),m!==_.precision&&console.warn("THREE.WebGLProgram.getParameters:",_.precision,"not supported, using",m,"instead."));let st=O.morphAttributes.position||O.morphAttributes.normal||O.morphAttributes.color,Ft=st!==void 0?st.length:0,At=0;O.morphAttributes.position!==void 0&&(At=1),O.morphAttributes.normal!==void 0&&(At=2),O.morphAttributes.color!==void 0&&(At=3);let q,$,lt,ht;if(ot){let an=Vn[ot];q=an.vertexShader,$=an.fragmentShader}else q=_.vertexShader,$=_.fragmentShader,c.update(_),lt=c.getVertexShaderID(_),ht=c.getFragmentShaderID(_);let Ct=i.getRenderTarget(),Et=H.isInstancedMesh===!0,Ht=H.isBatchedMesh===!0,qt=!!_.map,Gt=!!_.matcap,I=!!V,Be=!!_.aoMap,Yt=!!_.lightMap,jt=!!_.bumpMap,Lt=!!_.normalMap,me=!!_.displacementMap,zt=!!_.emissiveMap,C=!!_.metalnessMap,b=!!_.roughnessMap,k=_.anisotropy>0,j=_.clearcoat>0,Q=_.dispersion>0,J=_.iridescence>0,St=_.sheen>0,at=_.transmission>0,mt=k&&!!_.anisotropyMap,Kt=j&&!!_.clearcoatMap,nt=j&&!!_.clearcoatNormalMap,gt=j&&!!_.clearcoatRoughnessMap,Dt=J&&!!_.iridescenceMap,Nt=J&&!!_.iridescenceThicknessMap,xt=St&&!!_.sheenColorMap,Zt=St&&!!_.sheenRoughnessMap,Bt=!!_.specularMap,fe=!!_.specularColorMap,U=!!_.specularIntensityMap,dt=at&&!!_.transmissionMap,X=at&&!!_.thicknessMap,K=!!_.gradientMap,ut=!!_.alphaMap,pt=_.alphaTest>0,Jt=!!_.alphaHash,Ce=!!_.extensions,on=Ti;_.toneMapped&&(Ct===null||Ct.isXRRenderTarget===!0)&&(on=i.toneMapping);let te={shaderID:ot,shaderType:_.type,shaderName:_.name,vertexShader:q,fragmentShader:$,defines:_.defines,customVertexShaderID:lt,customFragmentShaderID:ht,isRawShaderMaterial:_.isRawShaderMaterial===!0,glslVersion:_.glslVersion,precision:m,batching:Ht,batchingColor:Ht&&H._colorsTexture!==null,instancing:Et,instancingColor:Et&&H.instanceColor!==null,instancingMorph:Et&&H.morphTexture!==null,supportsVertexTextures:d,outputColorSpace:Ct===null?i.outputColorSpace:Ct.isXRRenderTarget===!0?Ct.texture.colorSpace:Pi,alphaToCoverage:!!_.alphaToCoverage,map:qt,matcap:Gt,envMap:I,envMapMode:I&&V.mapping,envMapCubeUVHeight:tt,aoMap:Be,lightMap:Yt,bumpMap:jt,normalMap:Lt,displacementMap:d&&me,emissiveMap:zt,normalMapObjectSpace:Lt&&_.normalMapType===Hp,normalMapTangentSpace:Lt&&_.normalMapType===Jo,metalnessMap:C,roughnessMap:b,anisotropy:k,anisotropyMap:mt,clearcoat:j,clearcoatMap:Kt,clearcoatNormalMap:nt,clearcoatRoughnessMap:gt,dispersion:Q,iridescence:J,iridescenceMap:Dt,iridescenceThicknessMap:Nt,sheen:St,sheenColorMap:xt,sheenRoughnessMap:Zt,specularMap:Bt,specularColorMap:fe,specularIntensityMap:U,transmission:at,transmissionMap:dt,thicknessMap:X,gradientMap:K,opaque:_.transparent===!1&&_.blending===bs&&_.alphaToCoverage===!1,alphaMap:ut,alphaTest:pt,alphaHash:Jt,combine:_.combine,mapUv:qt&&g(_.map.channel),aoMapUv:Be&&g(_.aoMap.channel),lightMapUv:Yt&&g(_.lightMap.channel),bumpMapUv:jt&&g(_.bumpMap.channel),normalMapUv:Lt&&g(_.normalMap.channel),displacementMapUv:me&&g(_.displacementMap.channel),emissiveMapUv:zt&&g(_.emissiveMap.channel),metalnessMapUv:C&&g(_.metalnessMap.channel),roughnessMapUv:b&&g(_.roughnessMap.channel),anisotropyMapUv:mt&&g(_.anisotropyMap.channel),clearcoatMapUv:Kt&&g(_.clearcoatMap.channel),clearcoatNormalMapUv:nt&&g(_.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:gt&&g(_.clearcoatRoughnessMap.channel),iridescenceMapUv:Dt&&g(_.iridescenceMap.channel),iridescenceThicknessMapUv:Nt&&g(_.iridescenceThicknessMap.channel),sheenColorMapUv:xt&&g(_.sheenColorMap.channel),sheenRoughnessMapUv:Zt&&g(_.sheenRoughnessMap.channel),specularMapUv:Bt&&g(_.specularMap.channel),specularColorMapUv:fe&&g(_.specularColorMap.channel),specularIntensityMapUv:U&&g(_.specularIntensityMap.channel),transmissionMapUv:dt&&g(_.transmissionMap.channel),thicknessMapUv:X&&g(_.thicknessMap.channel),alphaMapUv:ut&&g(_.alphaMap.channel),vertexTangents:!!O.attributes.tangent&&(Lt||k),vertexColors:_.vertexColors,vertexAlphas:_.vertexColors===!0&&!!O.attributes.color&&O.attributes.color.itemSize===4,pointsUvs:H.isPoints===!0&&!!O.attributes.uv&&(qt||ut),fog:!!Z,useFog:_.fog===!0,fogExp2:!!Z&&Z.isFogExp2,flatShading:_.flatShading===!0,sizeAttenuation:_.sizeAttenuation===!0,logarithmicDepthBuffer:u,reverseDepthBuffer:f,skinning:H.isSkinnedMesh===!0,morphTargets:O.morphAttributes.position!==void 0,morphNormals:O.morphAttributes.normal!==void 0,morphColors:O.morphAttributes.color!==void 0,morphTargetsCount:Ft,morphTextureStride:At,numDirLights:S.directional.length,numPointLights:S.point.length,numSpotLights:S.spot.length,numSpotLightMaps:S.spotLightMap.length,numRectAreaLights:S.rectArea.length,numHemiLights:S.hemi.length,numDirLightShadows:S.directionalShadowMap.length,numPointLightShadows:S.pointShadowMap.length,numSpotLightShadows:S.spotShadowMap.length,numSpotLightShadowsWithMaps:S.numSpotLightShadowsWithMaps,numLightProbes:S.numLightProbes,numClippingPlanes:o.numPlanes,numClipIntersection:o.numIntersection,dithering:_.dithering,shadowMapEnabled:i.shadowMap.enabled&&F.length>0,shadowMapType:i.shadowMap.type,toneMapping:on,decodeVideoTexture:qt&&_.map.isVideoTexture===!0&&oe.getTransfer(_.map.colorSpace)===xe,premultipliedAlpha:_.premultipliedAlpha,doubleSided:_.side===cn,flipSided:_.side===Ge,useDepthPacking:_.depthPacking>=0,depthPacking:_.depthPacking||0,index0AttributeName:_.index0AttributeName,extensionClipCullDistance:Ce&&_.extensions.clipCullDistance===!0&&n.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(Ce&&_.extensions.multiDraw===!0||Ht)&&n.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:n.has("KHR_parallel_shader_compile"),customProgramCacheKey:_.customProgramCacheKey()};return te.vertexUv1s=l.has(1),te.vertexUv2s=l.has(2),te.vertexUv3s=l.has(3),l.clear(),te}function y(_){let S=[];if(_.shaderID?S.push(_.shaderID):(S.push(_.customVertexShaderID),S.push(_.customFragmentShaderID)),_.defines!==void 0)for(let F in _.defines)S.push(F),S.push(_.defines[F]);return _.isRawShaderMaterial===!1&&(v(S,_),M(S,_),S.push(i.outputColorSpace)),S.push(_.customProgramCacheKey),S.join()}function v(_,S){_.push(S.precision),_.push(S.outputColorSpace),_.push(S.envMapMode),_.push(S.envMapCubeUVHeight),_.push(S.mapUv),_.push(S.alphaMapUv),_.push(S.lightMapUv),_.push(S.aoMapUv),_.push(S.bumpMapUv),_.push(S.normalMapUv),_.push(S.displacementMapUv),_.push(S.emissiveMapUv),_.push(S.metalnessMapUv),_.push(S.roughnessMapUv),_.push(S.anisotropyMapUv),_.push(S.clearcoatMapUv),_.push(S.clearcoatNormalMapUv),_.push(S.clearcoatRoughnessMapUv),_.push(S.iridescenceMapUv),_.push(S.iridescenceThicknessMapUv),_.push(S.sheenColorMapUv),_.push(S.sheenRoughnessMapUv),_.push(S.specularMapUv),_.push(S.specularColorMapUv),_.push(S.specularIntensityMapUv),_.push(S.transmissionMapUv),_.push(S.thicknessMapUv),_.push(S.combine),_.push(S.fogExp2),_.push(S.sizeAttenuation),_.push(S.morphTargetsCount),_.push(S.morphAttributeCount),_.push(S.numDirLights),_.push(S.numPointLights),_.push(S.numSpotLights),_.push(S.numSpotLightMaps),_.push(S.numHemiLights),_.push(S.numRectAreaLights),_.push(S.numDirLightShadows),_.push(S.numPointLightShadows),_.push(S.numSpotLightShadows),_.push(S.numSpotLightShadowsWithMaps),_.push(S.numLightProbes),_.push(S.shadowMapType),_.push(S.toneMapping),_.push(S.numClippingPlanes),_.push(S.numClipIntersection),_.push(S.depthPacking)}function M(_,S){a.disableAll(),S.supportsVertexTextures&&a.enable(0),S.instancing&&a.enable(1),S.instancingColor&&a.enable(2),S.instancingMorph&&a.enable(3),S.matcap&&a.enable(4),S.envMap&&a.enable(5),S.normalMapObjectSpace&&a.enable(6),S.normalMapTangentSpace&&a.enable(7),S.clearcoat&&a.enable(8),S.iridescence&&a.enable(9),S.alphaTest&&a.enable(10),S.vertexColors&&a.enable(11),S.vertexAlphas&&a.enable(12),S.vertexUv1s&&a.enable(13),S.vertexUv2s&&a.enable(14),S.vertexUv3s&&a.enable(15),S.vertexTangents&&a.enable(16),S.anisotropy&&a.enable(17),S.alphaHash&&a.enable(18),S.batching&&a.enable(19),S.dispersion&&a.enable(20),S.batchingColor&&a.enable(21),_.push(a.mask),a.disableAll(),S.fog&&a.enable(0),S.useFog&&a.enable(1),S.flatShading&&a.enable(2),S.logarithmicDepthBuffer&&a.enable(3),S.reverseDepthBuffer&&a.enable(4),S.skinning&&a.enable(5),S.morphTargets&&a.enable(6),S.morphNormals&&a.enable(7),S.morphColors&&a.enable(8),S.premultipliedAlpha&&a.enable(9),S.shadowMapEnabled&&a.enable(10),S.doubleSided&&a.enable(11),S.flipSided&&a.enable(12),S.useDepthPacking&&a.enable(13),S.dithering&&a.enable(14),S.transmission&&a.enable(15),S.sheen&&a.enable(16),S.opaque&&a.enable(17),S.pointsUvs&&a.enable(18),S.decodeVideoTexture&&a.enable(19),S.alphaToCoverage&&a.enable(20),_.push(a.mask)}function R(_){let S=x[_.type],F;if(S){let B=Vn[S];F=I0.clone(B.uniforms)}else F=_.uniforms;return F}function A(_,S){let F;for(let B=0,H=h.length;B<H;B++){let Z=h[B];if(Z.cacheKey===S){F=Z,++F.usedTimes;break}}return F===void 0&&(F=new Bv(i,S,_,r),h.push(F)),F}function T(_){if(--_.usedTimes===0){let S=h.indexOf(_);h[S]=h[h.length-1],h.pop(),_.destroy()}}function P(_){c.remove(_)}function z(){c.dispose()}return{getParameters:p,getProgramCacheKey:y,getUniforms:R,acquireProgram:A,releaseProgram:T,releaseShaderCache:P,programs:h,dispose:z}}function Gv(){let i=new WeakMap;function t(o){return i.has(o)}function e(o){let a=i.get(o);return a===void 0&&(a={},i.set(o,a)),a}function n(o){i.delete(o)}function s(o,a,c){i.get(o)[a]=c}function r(){i=new WeakMap}return{has:t,get:e,remove:n,update:s,dispose:r}}function Hv(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.material.id!==t.material.id?i.material.id-t.material.id:i.z!==t.z?i.z-t.z:i.id-t.id}function Yu(i,t){return i.groupOrder!==t.groupOrder?i.groupOrder-t.groupOrder:i.renderOrder!==t.renderOrder?i.renderOrder-t.renderOrder:i.z!==t.z?t.z-i.z:i.id-t.id}function Zu(){let i=[],t=0,e=[],n=[],s=[];function r(){t=0,e.length=0,n.length=0,s.length=0}function o(u,f,d,m,x,g){let p=i[t];return p===void 0?(p={id:u.id,object:u,geometry:f,material:d,groupOrder:m,renderOrder:u.renderOrder,z:x,group:g},i[t]=p):(p.id=u.id,p.object=u,p.geometry=f,p.material=d,p.groupOrder=m,p.renderOrder=u.renderOrder,p.z=x,p.group=g),t++,p}function a(u,f,d,m,x,g){let p=o(u,f,d,m,x,g);d.transmission>0?n.push(p):d.transparent===!0?s.push(p):e.push(p)}function c(u,f,d,m,x,g){let p=o(u,f,d,m,x,g);d.transmission>0?n.unshift(p):d.transparent===!0?s.unshift(p):e.unshift(p)}function l(u,f){e.length>1&&e.sort(u||Hv),n.length>1&&n.sort(f||Yu),s.length>1&&s.sort(f||Yu)}function h(){for(let u=t,f=i.length;u<f;u++){let d=i[u];if(d.id===null)break;d.id=null,d.object=null,d.geometry=null,d.material=null,d.group=null}}return{opaque:e,transmissive:n,transparent:s,init:r,push:a,unshift:c,finish:h,sort:l}}function Wv(){let i=new WeakMap;function t(n,s){let r=i.get(n),o;return r===void 0?(o=new Zu,i.set(n,[o])):s>=r.length?(o=new Zu,r.push(o)):o=r[s],o}function e(){i=new WeakMap}return{get:t,dispose:e}}function Xv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={direction:new E,color:new Rt};break;case"SpotLight":e={position:new E,direction:new E,color:new Rt,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":e={position:new E,color:new Rt,distance:0,decay:0};break;case"HemisphereLight":e={direction:new E,skyColor:new Rt,groundColor:new Rt};break;case"RectAreaLight":e={color:new Rt,position:new E,halfWidth:new E,halfHeight:new E};break}return i[t.id]=e,e}}}function qv(){let i={};return{get:function(t){if(i[t.id]!==void 0)return i[t.id];let e;switch(t.type){case"DirectionalLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Mt};break;case"SpotLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Mt};break;case"PointLight":e={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Mt,shadowCameraNear:1,shadowCameraFar:1e3};break}return i[t.id]=e,e}}}var Yv=0;function Zv(i,t){return(t.castShadow?2:0)-(i.castShadow?2:0)+(t.map?1:0)-(i.map?1:0)}function Jv(i){let t=new Xv,e=qv(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let l=0;l<9;l++)n.probe.push(new E);let s=new E,r=new Xt,o=new Xt;function a(l){let h=0,u=0,f=0;for(let z=0;z<9;z++)n.probe[z].set(0,0,0);let d=0,m=0,x=0,g=0,p=0,y=0,v=0,M=0,R=0,A=0,T=0;l.sort(Zv);for(let z=0,_=l.length;z<_;z++){let S=l[z],F=S.color,B=S.intensity,H=S.distance,Z=S.shadow&&S.shadow.map?S.shadow.map.texture:null;if(S.isAmbientLight)h+=F.r*B,u+=F.g*B,f+=F.b*B;else if(S.isLightProbe){for(let O=0;O<9;O++)n.probe[O].addScaledVector(S.sh.coefficients[O],B);T++}else if(S.isDirectionalLight){let O=t.get(S);if(O.color.copy(S.color).multiplyScalar(S.intensity),S.castShadow){let Y=S.shadow,V=e.get(S);V.shadowIntensity=Y.intensity,V.shadowBias=Y.bias,V.shadowNormalBias=Y.normalBias,V.shadowRadius=Y.radius,V.shadowMapSize=Y.mapSize,n.directionalShadow[d]=V,n.directionalShadowMap[d]=Z,n.directionalShadowMatrix[d]=S.shadow.matrix,y++}n.directional[d]=O,d++}else if(S.isSpotLight){let O=t.get(S);O.position.setFromMatrixPosition(S.matrixWorld),O.color.copy(F).multiplyScalar(B),O.distance=H,O.coneCos=Math.cos(S.angle),O.penumbraCos=Math.cos(S.angle*(1-S.penumbra)),O.decay=S.decay,n.spot[x]=O;let Y=S.shadow;if(S.map&&(n.spotLightMap[R]=S.map,R++,Y.updateMatrices(S),S.castShadow&&A++),n.spotLightMatrix[x]=Y.matrix,S.castShadow){let V=e.get(S);V.shadowIntensity=Y.intensity,V.shadowBias=Y.bias,V.shadowNormalBias=Y.normalBias,V.shadowRadius=Y.radius,V.shadowMapSize=Y.mapSize,n.spotShadow[x]=V,n.spotShadowMap[x]=Z,M++}x++}else if(S.isRectAreaLight){let O=t.get(S);O.color.copy(F).multiplyScalar(B),O.halfWidth.set(S.width*.5,0,0),O.halfHeight.set(0,S.height*.5,0),n.rectArea[g]=O,g++}else if(S.isPointLight){let O=t.get(S);if(O.color.copy(S.color).multiplyScalar(S.intensity),O.distance=S.distance,O.decay=S.decay,S.castShadow){let Y=S.shadow,V=e.get(S);V.shadowIntensity=Y.intensity,V.shadowBias=Y.bias,V.shadowNormalBias=Y.normalBias,V.shadowRadius=Y.radius,V.shadowMapSize=Y.mapSize,V.shadowCameraNear=Y.camera.near,V.shadowCameraFar=Y.camera.far,n.pointShadow[m]=V,n.pointShadowMap[m]=Z,n.pointShadowMatrix[m]=S.shadow.matrix,v++}n.point[m]=O,m++}else if(S.isHemisphereLight){let O=t.get(S);O.skyColor.copy(S.color).multiplyScalar(B),O.groundColor.copy(S.groundColor).multiplyScalar(B),n.hemi[p]=O,p++}}g>0&&(i.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=rt.LTC_FLOAT_1,n.rectAreaLTC2=rt.LTC_FLOAT_2):(n.rectAreaLTC1=rt.LTC_HALF_1,n.rectAreaLTC2=rt.LTC_HALF_2)),n.ambient[0]=h,n.ambient[1]=u,n.ambient[2]=f;let P=n.hash;(P.directionalLength!==d||P.pointLength!==m||P.spotLength!==x||P.rectAreaLength!==g||P.hemiLength!==p||P.numDirectionalShadows!==y||P.numPointShadows!==v||P.numSpotShadows!==M||P.numSpotMaps!==R||P.numLightProbes!==T)&&(n.directional.length=d,n.spot.length=x,n.rectArea.length=g,n.point.length=m,n.hemi.length=p,n.directionalShadow.length=y,n.directionalShadowMap.length=y,n.pointShadow.length=v,n.pointShadowMap.length=v,n.spotShadow.length=M,n.spotShadowMap.length=M,n.directionalShadowMatrix.length=y,n.pointShadowMatrix.length=v,n.spotLightMatrix.length=M+R-A,n.spotLightMap.length=R,n.numSpotLightShadowsWithMaps=A,n.numLightProbes=T,P.directionalLength=d,P.pointLength=m,P.spotLength=x,P.rectAreaLength=g,P.hemiLength=p,P.numDirectionalShadows=y,P.numPointShadows=v,P.numSpotShadows=M,P.numSpotMaps=R,P.numLightProbes=T,n.version=Yv++)}function c(l,h){let u=0,f=0,d=0,m=0,x=0,g=h.matrixWorldInverse;for(let p=0,y=l.length;p<y;p++){let v=l[p];if(v.isDirectionalLight){let M=n.directional[u];M.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(g),u++}else if(v.isSpotLight){let M=n.spot[d];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(g),M.direction.setFromMatrixPosition(v.matrixWorld),s.setFromMatrixPosition(v.target.matrixWorld),M.direction.sub(s),M.direction.transformDirection(g),d++}else if(v.isRectAreaLight){let M=n.rectArea[m];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(g),o.identity(),r.copy(v.matrixWorld),r.premultiply(g),o.extractRotation(r),M.halfWidth.set(v.width*.5,0,0),M.halfHeight.set(0,v.height*.5,0),M.halfWidth.applyMatrix4(o),M.halfHeight.applyMatrix4(o),m++}else if(v.isPointLight){let M=n.point[f];M.position.setFromMatrixPosition(v.matrixWorld),M.position.applyMatrix4(g),f++}else if(v.isHemisphereLight){let M=n.hemi[x];M.direction.setFromMatrixPosition(v.matrixWorld),M.direction.transformDirection(g),x++}}}return{setup:a,setupView:c,state:n}}function Ju(i){let t=new Jv(i),e=[],n=[];function s(h){l.camera=h,e.length=0,n.length=0}function r(h){e.push(h)}function o(h){n.push(h)}function a(){t.setup(e)}function c(h){t.setupView(e,h)}let l={lightsArray:e,shadowsArray:n,camera:null,lights:t,transmissionRenderTarget:{}};return{init:s,state:l,setupLights:a,setupLightsView:c,pushLight:r,pushShadow:o}}function $v(i){let t=new WeakMap;function e(s,r=0){let o=t.get(s),a;return o===void 0?(a=new Ju(i),t.set(s,[a])):r>=o.length?(a=new Ju(i),o.push(a)):a=o[r],a}function n(){t=new WeakMap}return{get:e,dispose:n}}var cr=class extends Hn{constructor(t){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Gp,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(t)}copy(t){return super.copy(t),this.depthPacking=t.depthPacking,this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this}},ll=class extends Hn{constructor(t){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(t)}copy(t){return super.copy(t),this.map=t.map,this.alphaMap=t.alphaMap,this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this}},jv=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,Kv=`uniform sampler2D shadow_pass;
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
}`;function Qv(i,t,e){let n=new Ji,s=new Mt,r=new Mt,o=new he,a=new cr({depthPacking:Xl}),c=new ll,l={},h=e.maxTextureSize,u={[Dn]:Ge,[Ge]:Dn,[cn]:cn},f=new we({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Mt},radius:{value:4}},vertexShader:jv,fragmentShader:Kv}),d=f.clone();d.defines.HORIZONTAL_PASS=1;let m=new ae;m.setAttribute("position",new Ot(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));let x=new de(m,f),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=zl;let p=this.type;this.render=function(A,T,P){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||A.length===0)return;let z=i.getRenderTarget(),_=i.getActiveCubeFace(),S=i.getActiveMipmapLevel(),F=i.state;F.setBlending(wi),F.buffers.color.setClear(1,1,1,1),F.buffers.depth.setTest(!0),F.setScissorTest(!1);let B=p!==ii&&this.type===ii,H=p===ii&&this.type!==ii;for(let Z=0,O=A.length;Z<O;Z++){let Y=A[Z],V=Y.shadow;if(V===void 0){console.warn("THREE.WebGLShadowMap:",Y,"has no shadow.");continue}if(V.autoUpdate===!1&&V.needsUpdate===!1)continue;s.copy(V.mapSize);let tt=V.getFrameExtents();if(s.multiply(tt),r.copy(V.mapSize),(s.x>h||s.y>h)&&(s.x>h&&(r.x=Math.floor(h/tt.x),s.x=r.x*tt.x,V.mapSize.x=r.x),s.y>h&&(r.y=Math.floor(h/tt.y),s.y=r.y*tt.y,V.mapSize.y=r.y)),V.map===null||B===!0||H===!0){let st=this.type!==ii?{minFilter:hn,magFilter:hn}:{};V.map!==null&&V.map.dispose(),V.map=new ci(s.x,s.y,st),V.map.texture.name=Y.name+".shadowMap",V.camera.updateProjectionMatrix()}i.setRenderTarget(V.map),i.clear();let ot=V.getViewportCount();for(let st=0;st<ot;st++){let Ft=V.getViewport(st);o.set(r.x*Ft.x,r.y*Ft.y,r.x*Ft.z,r.y*Ft.w),F.viewport(o),V.updateMatrices(Y,st),n=V.getFrustum(),M(T,P,V.camera,Y,this.type)}V.isPointLightShadow!==!0&&this.type===ii&&y(V,P),V.needsUpdate=!1}p=this.type,g.needsUpdate=!1,i.setRenderTarget(z,_,S)};function y(A,T){let P=t.update(x);f.defines.VSM_SAMPLES!==A.blurSamples&&(f.defines.VSM_SAMPLES=A.blurSamples,d.defines.VSM_SAMPLES=A.blurSamples,f.needsUpdate=!0,d.needsUpdate=!0),A.mapPass===null&&(A.mapPass=new ci(s.x,s.y)),f.uniforms.shadow_pass.value=A.map.texture,f.uniforms.resolution.value=A.mapSize,f.uniforms.radius.value=A.radius,i.setRenderTarget(A.mapPass),i.clear(),i.renderBufferDirect(T,null,P,f,x,null),d.uniforms.shadow_pass.value=A.mapPass.texture,d.uniforms.resolution.value=A.mapSize,d.uniforms.radius.value=A.radius,i.setRenderTarget(A.map),i.clear(),i.renderBufferDirect(T,null,P,d,x,null)}function v(A,T,P,z){let _=null,S=P.isPointLight===!0?A.customDistanceMaterial:A.customDepthMaterial;if(S!==void 0)_=S;else if(_=P.isPointLight===!0?c:a,i.localClippingEnabled&&T.clipShadows===!0&&Array.isArray(T.clippingPlanes)&&T.clippingPlanes.length!==0||T.displacementMap&&T.displacementScale!==0||T.alphaMap&&T.alphaTest>0||T.map&&T.alphaTest>0){let F=_.uuid,B=T.uuid,H=l[F];H===void 0&&(H={},l[F]=H);let Z=H[B];Z===void 0&&(Z=_.clone(),H[B]=Z,T.addEventListener("dispose",R)),_=Z}if(_.visible=T.visible,_.wireframe=T.wireframe,z===ii?_.side=T.shadowSide!==null?T.shadowSide:T.side:_.side=T.shadowSide!==null?T.shadowSide:u[T.side],_.alphaMap=T.alphaMap,_.alphaTest=T.alphaTest,_.map=T.map,_.clipShadows=T.clipShadows,_.clippingPlanes=T.clippingPlanes,_.clipIntersection=T.clipIntersection,_.displacementMap=T.displacementMap,_.displacementScale=T.displacementScale,_.displacementBias=T.displacementBias,_.wireframeLinewidth=T.wireframeLinewidth,_.linewidth=T.linewidth,P.isPointLight===!0&&_.isMeshDistanceMaterial===!0){let F=i.properties.get(_);F.light=P}return _}function M(A,T,P,z,_){if(A.visible===!1)return;if(A.layers.test(T.layers)&&(A.isMesh||A.isLine||A.isPoints)&&(A.castShadow||A.receiveShadow&&_===ii)&&(!A.frustumCulled||n.intersectsObject(A))){A.modelViewMatrix.multiplyMatrices(P.matrixWorldInverse,A.matrixWorld);let B=t.update(A),H=A.material;if(Array.isArray(H)){let Z=B.groups;for(let O=0,Y=Z.length;O<Y;O++){let V=Z[O],tt=H[V.materialIndex];if(tt&&tt.visible){let ot=v(A,tt,z,_);A.onBeforeShadow(i,A,T,P,B,ot,V),i.renderBufferDirect(P,null,B,ot,A,V),A.onAfterShadow(i,A,T,P,B,ot,V)}}}else if(H.visible){let Z=v(A,H,z,_);A.onBeforeShadow(i,A,T,P,B,Z,null),i.renderBufferDirect(P,null,B,Z,A,null),A.onAfterShadow(i,A,T,P,B,Z,null)}}let F=A.children;for(let B=0,H=F.length;B<H;B++)M(F[B],T,P,z,_)}function R(A){A.target.removeEventListener("dispose",R);for(let P in l){let z=l[P],_=A.target.uuid;_ in z&&(z[_].dispose(),delete z[_])}}}var t1={[mc]:gc,[xc]:_c,[vc]:Mc,[As]:yc,[gc]:mc,[_c]:xc,[Mc]:vc,[yc]:As};function e1(i){function t(){let U=!1,dt=new he,X=null,K=new he(0,0,0,0);return{setMask:function(ut){X!==ut&&!U&&(i.colorMask(ut,ut,ut,ut),X=ut)},setLocked:function(ut){U=ut},setClear:function(ut,pt,Jt,Ce,on){on===!0&&(ut*=Ce,pt*=Ce,Jt*=Ce),dt.set(ut,pt,Jt,Ce),K.equals(dt)===!1&&(i.clearColor(ut,pt,Jt,Ce),K.copy(dt))},reset:function(){U=!1,X=null,K.set(-1,0,0,0)}}}function e(){let U=!1,dt=!1,X=null,K=null,ut=null;return{setReversed:function(pt){dt=pt},setTest:function(pt){pt?lt(i.DEPTH_TEST):ht(i.DEPTH_TEST)},setMask:function(pt){X!==pt&&!U&&(i.depthMask(pt),X=pt)},setFunc:function(pt){if(dt&&(pt=t1[pt]),K!==pt){switch(pt){case mc:i.depthFunc(i.NEVER);break;case gc:i.depthFunc(i.ALWAYS);break;case xc:i.depthFunc(i.LESS);break;case As:i.depthFunc(i.LEQUAL);break;case vc:i.depthFunc(i.EQUAL);break;case yc:i.depthFunc(i.GEQUAL);break;case _c:i.depthFunc(i.GREATER);break;case Mc:i.depthFunc(i.NOTEQUAL);break;default:i.depthFunc(i.LEQUAL)}K=pt}},setLocked:function(pt){U=pt},setClear:function(pt){ut!==pt&&(i.clearDepth(pt),ut=pt)},reset:function(){U=!1,X=null,K=null,ut=null}}}function n(){let U=!1,dt=null,X=null,K=null,ut=null,pt=null,Jt=null,Ce=null,on=null;return{setTest:function(te){U||(te?lt(i.STENCIL_TEST):ht(i.STENCIL_TEST))},setMask:function(te){dt!==te&&!U&&(i.stencilMask(te),dt=te)},setFunc:function(te,an,jn){(X!==te||K!==an||ut!==jn)&&(i.stencilFunc(te,an,jn),X=te,K=an,ut=jn)},setOp:function(te,an,jn){(pt!==te||Jt!==an||Ce!==jn)&&(i.stencilOp(te,an,jn),pt=te,Jt=an,Ce=jn)},setLocked:function(te){U=te},setClear:function(te){on!==te&&(i.clearStencil(te),on=te)},reset:function(){U=!1,dt=null,X=null,K=null,ut=null,pt=null,Jt=null,Ce=null,on=null}}}let s=new t,r=new e,o=new n,a=new WeakMap,c=new WeakMap,l={},h={},u=new WeakMap,f=[],d=null,m=!1,x=null,g=null,p=null,y=null,v=null,M=null,R=null,A=new Rt(0,0,0),T=0,P=!1,z=null,_=null,S=null,F=null,B=null,H=i.getParameter(i.MAX_COMBINED_TEXTURE_IMAGE_UNITS),Z=!1,O=0,Y=i.getParameter(i.VERSION);Y.indexOf("WebGL")!==-1?(O=parseFloat(/^WebGL (\d)/.exec(Y)[1]),Z=O>=1):Y.indexOf("OpenGL ES")!==-1&&(O=parseFloat(/^OpenGL ES (\d)/.exec(Y)[1]),Z=O>=2);let V=null,tt={},ot=i.getParameter(i.SCISSOR_BOX),st=i.getParameter(i.VIEWPORT),Ft=new he().fromArray(ot),At=new he().fromArray(st);function q(U,dt,X,K){let ut=new Uint8Array(4),pt=i.createTexture();i.bindTexture(U,pt),i.texParameteri(U,i.TEXTURE_MIN_FILTER,i.NEAREST),i.texParameteri(U,i.TEXTURE_MAG_FILTER,i.NEAREST);for(let Jt=0;Jt<X;Jt++)U===i.TEXTURE_3D||U===i.TEXTURE_2D_ARRAY?i.texImage3D(dt,0,i.RGBA,1,1,K,0,i.RGBA,i.UNSIGNED_BYTE,ut):i.texImage2D(dt+Jt,0,i.RGBA,1,1,0,i.RGBA,i.UNSIGNED_BYTE,ut);return pt}let $={};$[i.TEXTURE_2D]=q(i.TEXTURE_2D,i.TEXTURE_2D,1),$[i.TEXTURE_CUBE_MAP]=q(i.TEXTURE_CUBE_MAP,i.TEXTURE_CUBE_MAP_POSITIVE_X,6),$[i.TEXTURE_2D_ARRAY]=q(i.TEXTURE_2D_ARRAY,i.TEXTURE_2D_ARRAY,1,1),$[i.TEXTURE_3D]=q(i.TEXTURE_3D,i.TEXTURE_3D,1,1),s.setClear(0,0,0,1),r.setClear(1),o.setClear(0),lt(i.DEPTH_TEST),r.setFunc(As),Yt(!1),jt(tu),lt(i.CULL_FACE),I(wi);function lt(U){l[U]!==!0&&(i.enable(U),l[U]=!0)}function ht(U){l[U]!==!1&&(i.disable(U),l[U]=!1)}function Ct(U,dt){return h[U]!==dt?(i.bindFramebuffer(U,dt),h[U]=dt,U===i.DRAW_FRAMEBUFFER&&(h[i.FRAMEBUFFER]=dt),U===i.FRAMEBUFFER&&(h[i.DRAW_FRAMEBUFFER]=dt),!0):!1}function Et(U,dt){let X=f,K=!1;if(U){X=u.get(dt),X===void 0&&(X=[],u.set(dt,X));let ut=U.textures;if(X.length!==ut.length||X[0]!==i.COLOR_ATTACHMENT0){for(let pt=0,Jt=ut.length;pt<Jt;pt++)X[pt]=i.COLOR_ATTACHMENT0+pt;X.length=ut.length,K=!0}}else X[0]!==i.BACK&&(X[0]=i.BACK,K=!0);K&&i.drawBuffers(X)}function Ht(U){return d!==U?(i.useProgram(U),d=U,!0):!1}let qt={[Wi]:i.FUNC_ADD,[mp]:i.FUNC_SUBTRACT,[gp]:i.FUNC_REVERSE_SUBTRACT};qt[xp]=i.MIN,qt[vp]=i.MAX;let Gt={[yp]:i.ZERO,[_p]:i.ONE,[Mp]:i.SRC_COLOR,[dc]:i.SRC_ALPHA,[Ep]:i.SRC_ALPHA_SATURATE,[Tp]:i.DST_COLOR,[Sp]:i.DST_ALPHA,[bp]:i.ONE_MINUS_SRC_COLOR,[pc]:i.ONE_MINUS_SRC_ALPHA,[Ap]:i.ONE_MINUS_DST_COLOR,[wp]:i.ONE_MINUS_DST_ALPHA,[Cp]:i.CONSTANT_COLOR,[Rp]:i.ONE_MINUS_CONSTANT_COLOR,[Pp]:i.CONSTANT_ALPHA,[Ip]:i.ONE_MINUS_CONSTANT_ALPHA};function I(U,dt,X,K,ut,pt,Jt,Ce,on,te){if(U===wi){m===!0&&(ht(i.BLEND),m=!1);return}if(m===!1&&(lt(i.BLEND),m=!0),U!==pp){if(U!==x||te!==P){if((g!==Wi||v!==Wi)&&(i.blendEquation(i.FUNC_ADD),g=Wi,v=Wi),te)switch(U){case bs:i.blendFuncSeparate(i.ONE,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case eu:i.blendFunc(i.ONE,i.ONE);break;case nu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case iu:i.blendFuncSeparate(i.ZERO,i.SRC_COLOR,i.ZERO,i.SRC_ALPHA);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}else switch(U){case bs:i.blendFuncSeparate(i.SRC_ALPHA,i.ONE_MINUS_SRC_ALPHA,i.ONE,i.ONE_MINUS_SRC_ALPHA);break;case eu:i.blendFunc(i.SRC_ALPHA,i.ONE);break;case nu:i.blendFuncSeparate(i.ZERO,i.ONE_MINUS_SRC_COLOR,i.ZERO,i.ONE);break;case iu:i.blendFunc(i.ZERO,i.SRC_COLOR);break;default:console.error("THREE.WebGLState: Invalid blending: ",U);break}p=null,y=null,M=null,R=null,A.set(0,0,0),T=0,x=U,P=te}return}ut=ut||dt,pt=pt||X,Jt=Jt||K,(dt!==g||ut!==v)&&(i.blendEquationSeparate(qt[dt],qt[ut]),g=dt,v=ut),(X!==p||K!==y||pt!==M||Jt!==R)&&(i.blendFuncSeparate(Gt[X],Gt[K],Gt[pt],Gt[Jt]),p=X,y=K,M=pt,R=Jt),(Ce.equals(A)===!1||on!==T)&&(i.blendColor(Ce.r,Ce.g,Ce.b,on),A.copy(Ce),T=on),x=U,P=!1}function Be(U,dt){U.side===cn?ht(i.CULL_FACE):lt(i.CULL_FACE);let X=U.side===Ge;dt&&(X=!X),Yt(X),U.blending===bs&&U.transparent===!1?I(wi):I(U.blending,U.blendEquation,U.blendSrc,U.blendDst,U.blendEquationAlpha,U.blendSrcAlpha,U.blendDstAlpha,U.blendColor,U.blendAlpha,U.premultipliedAlpha),r.setFunc(U.depthFunc),r.setTest(U.depthTest),r.setMask(U.depthWrite),s.setMask(U.colorWrite);let K=U.stencilWrite;o.setTest(K),K&&(o.setMask(U.stencilWriteMask),o.setFunc(U.stencilFunc,U.stencilRef,U.stencilFuncMask),o.setOp(U.stencilFail,U.stencilZFail,U.stencilZPass)),me(U.polygonOffset,U.polygonOffsetFactor,U.polygonOffsetUnits),U.alphaToCoverage===!0?lt(i.SAMPLE_ALPHA_TO_COVERAGE):ht(i.SAMPLE_ALPHA_TO_COVERAGE)}function Yt(U){z!==U&&(U?i.frontFace(i.CW):i.frontFace(i.CCW),z=U)}function jt(U){U!==up?(lt(i.CULL_FACE),U!==_&&(U===tu?i.cullFace(i.BACK):U===fp?i.cullFace(i.FRONT):i.cullFace(i.FRONT_AND_BACK))):ht(i.CULL_FACE),_=U}function Lt(U){U!==S&&(Z&&i.lineWidth(U),S=U)}function me(U,dt,X){U?(lt(i.POLYGON_OFFSET_FILL),(F!==dt||B!==X)&&(i.polygonOffset(dt,X),F=dt,B=X)):ht(i.POLYGON_OFFSET_FILL)}function zt(U){U?lt(i.SCISSOR_TEST):ht(i.SCISSOR_TEST)}function C(U){U===void 0&&(U=i.TEXTURE0+H-1),V!==U&&(i.activeTexture(U),V=U)}function b(U,dt,X){X===void 0&&(V===null?X=i.TEXTURE0+H-1:X=V);let K=tt[X];K===void 0&&(K={type:void 0,texture:void 0},tt[X]=K),(K.type!==U||K.texture!==dt)&&(V!==X&&(i.activeTexture(X),V=X),i.bindTexture(U,dt||$[U]),K.type=U,K.texture=dt)}function k(){let U=tt[V];U!==void 0&&U.type!==void 0&&(i.bindTexture(U.type,null),U.type=void 0,U.texture=void 0)}function j(){try{i.compressedTexImage2D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Q(){try{i.compressedTexImage3D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function J(){try{i.texSubImage2D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function St(){try{i.texSubImage3D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function at(){try{i.compressedTexSubImage2D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function mt(){try{i.compressedTexSubImage3D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Kt(){try{i.texStorage2D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function nt(){try{i.texStorage3D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function gt(){try{i.texImage2D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Dt(){try{i.texImage3D.apply(i,arguments)}catch(U){console.error("THREE.WebGLState:",U)}}function Nt(U){Ft.equals(U)===!1&&(i.scissor(U.x,U.y,U.z,U.w),Ft.copy(U))}function xt(U){At.equals(U)===!1&&(i.viewport(U.x,U.y,U.z,U.w),At.copy(U))}function Zt(U,dt){let X=c.get(dt);X===void 0&&(X=new WeakMap,c.set(dt,X));let K=X.get(U);K===void 0&&(K=i.getUniformBlockIndex(dt,U.name),X.set(U,K))}function Bt(U,dt){let K=c.get(dt).get(U);a.get(dt)!==K&&(i.uniformBlockBinding(dt,K,U.__bindingPointIndex),a.set(dt,K))}function fe(){i.disable(i.BLEND),i.disable(i.CULL_FACE),i.disable(i.DEPTH_TEST),i.disable(i.POLYGON_OFFSET_FILL),i.disable(i.SCISSOR_TEST),i.disable(i.STENCIL_TEST),i.disable(i.SAMPLE_ALPHA_TO_COVERAGE),i.blendEquation(i.FUNC_ADD),i.blendFunc(i.ONE,i.ZERO),i.blendFuncSeparate(i.ONE,i.ZERO,i.ONE,i.ZERO),i.blendColor(0,0,0,0),i.colorMask(!0,!0,!0,!0),i.clearColor(0,0,0,0),i.depthMask(!0),i.depthFunc(i.LESS),i.clearDepth(1),i.stencilMask(4294967295),i.stencilFunc(i.ALWAYS,0,4294967295),i.stencilOp(i.KEEP,i.KEEP,i.KEEP),i.clearStencil(0),i.cullFace(i.BACK),i.frontFace(i.CCW),i.polygonOffset(0,0),i.activeTexture(i.TEXTURE0),i.bindFramebuffer(i.FRAMEBUFFER,null),i.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),i.bindFramebuffer(i.READ_FRAMEBUFFER,null),i.useProgram(null),i.lineWidth(1),i.scissor(0,0,i.canvas.width,i.canvas.height),i.viewport(0,0,i.canvas.width,i.canvas.height),l={},V=null,tt={},h={},u=new WeakMap,f=[],d=null,m=!1,x=null,g=null,p=null,y=null,v=null,M=null,R=null,A=new Rt(0,0,0),T=0,P=!1,z=null,_=null,S=null,F=null,B=null,Ft.set(0,0,i.canvas.width,i.canvas.height),At.set(0,0,i.canvas.width,i.canvas.height),s.reset(),r.reset(),o.reset()}return{buffers:{color:s,depth:r,stencil:o},enable:lt,disable:ht,bindFramebuffer:Ct,drawBuffers:Et,useProgram:Ht,setBlending:I,setMaterial:Be,setFlipSided:Yt,setCullFace:jt,setLineWidth:Lt,setPolygonOffset:me,setScissorTest:zt,activeTexture:C,bindTexture:b,unbindTexture:k,compressedTexImage2D:j,compressedTexImage3D:Q,texImage2D:gt,texImage3D:Dt,updateUBOMapping:Zt,uniformBlockBinding:Bt,texStorage2D:Kt,texStorage3D:nt,texSubImage2D:J,texSubImage3D:St,compressedTexSubImage2D:at,compressedTexSubImage3D:mt,scissor:Nt,viewport:xt,reset:fe}}function $u(i,t,e,n){let s=n1(n);switch(e){case uf:return i*t;case df:return i*t;case pf:return i*t*2;case Vl:return i*t/s.components*s.byteLength;case Gl:return i*t/s.components*s.byteLength;case mf:return i*t*2/s.components*s.byteLength;case Hl:return i*t*2/s.components*s.byteLength;case ff:return i*t*3/s.components*s.byteLength;case Ln:return i*t*4/s.components*s.byteLength;case Wl:return i*t*4/s.components*s.byteLength;case yo:case _o:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Mo:case bo:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Ac:case Cc:return Math.max(i,16)*Math.max(t,8)/4;case Tc:case Ec:return Math.max(i,8)*Math.max(t,8)/2;case Rc:case Pc:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*8;case Ic:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Uc:return Math.floor((i+3)/4)*Math.floor((t+3)/4)*16;case Lc:return Math.floor((i+4)/5)*Math.floor((t+3)/4)*16;case Dc:return Math.floor((i+4)/5)*Math.floor((t+4)/5)*16;case Nc:return Math.floor((i+5)/6)*Math.floor((t+4)/5)*16;case Fc:return Math.floor((i+5)/6)*Math.floor((t+5)/6)*16;case zc:return Math.floor((i+7)/8)*Math.floor((t+4)/5)*16;case Oc:return Math.floor((i+7)/8)*Math.floor((t+5)/6)*16;case Bc:return Math.floor((i+7)/8)*Math.floor((t+7)/8)*16;case kc:return Math.floor((i+9)/10)*Math.floor((t+4)/5)*16;case Vc:return Math.floor((i+9)/10)*Math.floor((t+5)/6)*16;case Gc:return Math.floor((i+9)/10)*Math.floor((t+7)/8)*16;case Hc:return Math.floor((i+9)/10)*Math.floor((t+9)/10)*16;case Wc:return Math.floor((i+11)/12)*Math.floor((t+9)/10)*16;case Xc:return Math.floor((i+11)/12)*Math.floor((t+11)/12)*16;case So:case qc:case Yc:return Math.ceil(i/4)*Math.ceil(t/4)*16;case gf:case Zc:return Math.ceil(i/4)*Math.ceil(t/4)*8;case Jc:case $c:return Math.ceil(i/4)*Math.ceil(t/4)*16}throw new Error(`Unable to determine texture byte length for ${e} format.`)}function n1(i){switch(i){case ai:case cf:return{byteLength:1,components:1};case rr:case lf:case br:return{byteLength:2,components:1};case Bl:case kl:return{byteLength:2,components:4};case Zi:case Ol:case Gn:return{byteLength:4,components:1};case hf:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${i}.`)}function i1(i,t,e,n,s,r,o){let a=t.has("WEBGL_multisampled_render_to_texture")?t.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator=="undefined"?!1:/OculusBrowser/g.test(navigator.userAgent),l=new Mt,h=new WeakMap,u,f=new WeakMap,d=!1;try{d=typeof OffscreenCanvas!="undefined"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function m(C,b){return d?new OffscreenCanvas(C,b):ar("canvas")}function x(C,b,k){let j=1,Q=zt(C);if((Q.width>k||Q.height>k)&&(j=k/Math.max(Q.width,Q.height)),j<1)if(typeof HTMLImageElement!="undefined"&&C instanceof HTMLImageElement||typeof HTMLCanvasElement!="undefined"&&C instanceof HTMLCanvasElement||typeof ImageBitmap!="undefined"&&C instanceof ImageBitmap||typeof VideoFrame!="undefined"&&C instanceof VideoFrame){let J=Math.floor(j*Q.width),St=Math.floor(j*Q.height);u===void 0&&(u=m(J,St));let at=b?m(J,St):u;return at.width=J,at.height=St,at.getContext("2d").drawImage(C,0,0,J,St),console.warn("THREE.WebGLRenderer: Texture has been resized from ("+Q.width+"x"+Q.height+") to ("+J+"x"+St+")."),at}else return"data"in C&&console.warn("THREE.WebGLRenderer: Image in DataTexture is too big ("+Q.width+"x"+Q.height+")."),C;return C}function g(C){return C.generateMipmaps&&C.minFilter!==hn&&C.minFilter!==ln}function p(C){i.generateMipmap(C)}function y(C,b,k,j,Q=!1){if(C!==null){if(i[C]!==void 0)return i[C];console.warn("THREE.WebGLRenderer: Attempt to use non-existing WebGL internal format '"+C+"'")}let J=b;if(b===i.RED&&(k===i.FLOAT&&(J=i.R32F),k===i.HALF_FLOAT&&(J=i.R16F),k===i.UNSIGNED_BYTE&&(J=i.R8)),b===i.RED_INTEGER&&(k===i.UNSIGNED_BYTE&&(J=i.R8UI),k===i.UNSIGNED_SHORT&&(J=i.R16UI),k===i.UNSIGNED_INT&&(J=i.R32UI),k===i.BYTE&&(J=i.R8I),k===i.SHORT&&(J=i.R16I),k===i.INT&&(J=i.R32I)),b===i.RG&&(k===i.FLOAT&&(J=i.RG32F),k===i.HALF_FLOAT&&(J=i.RG16F),k===i.UNSIGNED_BYTE&&(J=i.RG8)),b===i.RG_INTEGER&&(k===i.UNSIGNED_BYTE&&(J=i.RG8UI),k===i.UNSIGNED_SHORT&&(J=i.RG16UI),k===i.UNSIGNED_INT&&(J=i.RG32UI),k===i.BYTE&&(J=i.RG8I),k===i.SHORT&&(J=i.RG16I),k===i.INT&&(J=i.RG32I)),b===i.RGB_INTEGER&&(k===i.UNSIGNED_BYTE&&(J=i.RGB8UI),k===i.UNSIGNED_SHORT&&(J=i.RGB16UI),k===i.UNSIGNED_INT&&(J=i.RGB32UI),k===i.BYTE&&(J=i.RGB8I),k===i.SHORT&&(J=i.RGB16I),k===i.INT&&(J=i.RGB32I)),b===i.RGBA_INTEGER&&(k===i.UNSIGNED_BYTE&&(J=i.RGBA8UI),k===i.UNSIGNED_SHORT&&(J=i.RGBA16UI),k===i.UNSIGNED_INT&&(J=i.RGBA32UI),k===i.BYTE&&(J=i.RGBA8I),k===i.SHORT&&(J=i.RGBA16I),k===i.INT&&(J=i.RGBA32I)),b===i.RGB&&k===i.UNSIGNED_INT_5_9_9_9_REV&&(J=i.RGB9_E5),b===i.RGBA){let St=Q?Ao:oe.getTransfer(j);k===i.FLOAT&&(J=i.RGBA32F),k===i.HALF_FLOAT&&(J=i.RGBA16F),k===i.UNSIGNED_BYTE&&(J=St===xe?i.SRGB8_ALPHA8:i.RGBA8),k===i.UNSIGNED_SHORT_4_4_4_4&&(J=i.RGBA4),k===i.UNSIGNED_SHORT_5_5_5_1&&(J=i.RGB5_A1)}return(J===i.R16F||J===i.R32F||J===i.RG16F||J===i.RG32F||J===i.RGBA16F||J===i.RGBA32F)&&t.get("EXT_color_buffer_float"),J}function v(C,b){let k;return C?b===null||b===Zi||b===Rs?k=i.DEPTH24_STENCIL8:b===Gn?k=i.DEPTH32F_STENCIL8:b===rr&&(k=i.DEPTH24_STENCIL8,console.warn("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):b===null||b===Zi||b===Rs?k=i.DEPTH_COMPONENT24:b===Gn?k=i.DEPTH_COMPONENT32F:b===rr&&(k=i.DEPTH_COMPONENT16),k}function M(C,b){return g(C)===!0||C.isFramebufferTexture&&C.minFilter!==hn&&C.minFilter!==ln?Math.log2(Math.max(b.width,b.height))+1:C.mipmaps!==void 0&&C.mipmaps.length>0?C.mipmaps.length:C.isCompressedTexture&&Array.isArray(C.image)?b.mipmaps.length:1}function R(C){let b=C.target;b.removeEventListener("dispose",R),T(b),b.isVideoTexture&&h.delete(b)}function A(C){let b=C.target;b.removeEventListener("dispose",A),z(b)}function T(C){let b=n.get(C);if(b.__webglInit===void 0)return;let k=C.source,j=f.get(k);if(j){let Q=j[b.__cacheKey];Q.usedTimes--,Q.usedTimes===0&&P(C),Object.keys(j).length===0&&f.delete(k)}n.remove(C)}function P(C){let b=n.get(C);i.deleteTexture(b.__webglTexture);let k=C.source,j=f.get(k);delete j[b.__cacheKey],o.memory.textures--}function z(C){let b=n.get(C);if(C.depthTexture&&C.depthTexture.dispose(),C.isWebGLCubeRenderTarget)for(let j=0;j<6;j++){if(Array.isArray(b.__webglFramebuffer[j]))for(let Q=0;Q<b.__webglFramebuffer[j].length;Q++)i.deleteFramebuffer(b.__webglFramebuffer[j][Q]);else i.deleteFramebuffer(b.__webglFramebuffer[j]);b.__webglDepthbuffer&&i.deleteRenderbuffer(b.__webglDepthbuffer[j])}else{if(Array.isArray(b.__webglFramebuffer))for(let j=0;j<b.__webglFramebuffer.length;j++)i.deleteFramebuffer(b.__webglFramebuffer[j]);else i.deleteFramebuffer(b.__webglFramebuffer);if(b.__webglDepthbuffer&&i.deleteRenderbuffer(b.__webglDepthbuffer),b.__webglMultisampledFramebuffer&&i.deleteFramebuffer(b.__webglMultisampledFramebuffer),b.__webglColorRenderbuffer)for(let j=0;j<b.__webglColorRenderbuffer.length;j++)b.__webglColorRenderbuffer[j]&&i.deleteRenderbuffer(b.__webglColorRenderbuffer[j]);b.__webglDepthRenderbuffer&&i.deleteRenderbuffer(b.__webglDepthRenderbuffer)}let k=C.textures;for(let j=0,Q=k.length;j<Q;j++){let J=n.get(k[j]);J.__webglTexture&&(i.deleteTexture(J.__webglTexture),o.memory.textures--),n.remove(k[j])}n.remove(C)}let _=0;function S(){_=0}function F(){let C=_;return C>=s.maxTextures&&console.warn("THREE.WebGLTextures: Trying to use "+C+" texture units while this GPU supports only "+s.maxTextures),_+=1,C}function B(C){let b=[];return b.push(C.wrapS),b.push(C.wrapT),b.push(C.wrapR||0),b.push(C.magFilter),b.push(C.minFilter),b.push(C.anisotropy),b.push(C.internalFormat),b.push(C.format),b.push(C.type),b.push(C.generateMipmaps),b.push(C.premultiplyAlpha),b.push(C.flipY),b.push(C.unpackAlignment),b.push(C.colorSpace),b.join()}function H(C,b){let k=n.get(C);if(C.isVideoTexture&&Lt(C),C.isRenderTargetTexture===!1&&C.version>0&&k.__version!==C.version){let j=C.image;if(j===null)console.warn("THREE.WebGLRenderer: Texture marked for update but no image data found.");else if(j.complete===!1)console.warn("THREE.WebGLRenderer: Texture marked for update but image is incomplete");else{At(k,C,b);return}}e.bindTexture(i.TEXTURE_2D,k.__webglTexture,i.TEXTURE0+b)}function Z(C,b){let k=n.get(C);if(C.version>0&&k.__version!==C.version){At(k,C,b);return}e.bindTexture(i.TEXTURE_2D_ARRAY,k.__webglTexture,i.TEXTURE0+b)}function O(C,b){let k=n.get(C);if(C.version>0&&k.__version!==C.version){At(k,C,b);return}e.bindTexture(i.TEXTURE_3D,k.__webglTexture,i.TEXTURE0+b)}function Y(C,b){let k=n.get(C);if(C.version>0&&k.__version!==C.version){q(k,C,b);return}e.bindTexture(i.TEXTURE_CUBE_MAP,k.__webglTexture,i.TEXTURE0+b)}let V={[Yi]:i.REPEAT,[ri]:i.CLAMP_TO_EDGE,[wc]:i.MIRRORED_REPEAT},tt={[hn]:i.NEAREST,[Vp]:i.NEAREST_MIPMAP_NEAREST,[qr]:i.NEAREST_MIPMAP_LINEAR,[ln]:i.LINEAR,[La]:i.LINEAR_MIPMAP_NEAREST,[Si]:i.LINEAR_MIPMAP_LINEAR},ot={[Wp]:i.NEVER,[$p]:i.ALWAYS,[Xp]:i.LESS,[xf]:i.LEQUAL,[qp]:i.EQUAL,[Jp]:i.GEQUAL,[Yp]:i.GREATER,[Zp]:i.NOTEQUAL};function st(C,b){if(b.type===Gn&&t.has("OES_texture_float_linear")===!1&&(b.magFilter===ln||b.magFilter===La||b.magFilter===qr||b.magFilter===Si||b.minFilter===ln||b.minFilter===La||b.minFilter===qr||b.minFilter===Si)&&console.warn("THREE.WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),i.texParameteri(C,i.TEXTURE_WRAP_S,V[b.wrapS]),i.texParameteri(C,i.TEXTURE_WRAP_T,V[b.wrapT]),(C===i.TEXTURE_3D||C===i.TEXTURE_2D_ARRAY)&&i.texParameteri(C,i.TEXTURE_WRAP_R,V[b.wrapR]),i.texParameteri(C,i.TEXTURE_MAG_FILTER,tt[b.magFilter]),i.texParameteri(C,i.TEXTURE_MIN_FILTER,tt[b.minFilter]),b.compareFunction&&(i.texParameteri(C,i.TEXTURE_COMPARE_MODE,i.COMPARE_REF_TO_TEXTURE),i.texParameteri(C,i.TEXTURE_COMPARE_FUNC,ot[b.compareFunction])),t.has("EXT_texture_filter_anisotropic")===!0){if(b.magFilter===hn||b.minFilter!==qr&&b.minFilter!==Si||b.type===Gn&&t.has("OES_texture_float_linear")===!1)return;if(b.anisotropy>1||n.get(b).__currentAnisotropy){let k=t.get("EXT_texture_filter_anisotropic");i.texParameterf(C,k.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(b.anisotropy,s.getMaxAnisotropy())),n.get(b).__currentAnisotropy=b.anisotropy}}}function Ft(C,b){let k=!1;C.__webglInit===void 0&&(C.__webglInit=!0,b.addEventListener("dispose",R));let j=b.source,Q=f.get(j);Q===void 0&&(Q={},f.set(j,Q));let J=B(b);if(J!==C.__cacheKey){Q[J]===void 0&&(Q[J]={texture:i.createTexture(),usedTimes:0},o.memory.textures++,k=!0),Q[J].usedTimes++;let St=Q[C.__cacheKey];St!==void 0&&(Q[C.__cacheKey].usedTimes--,St.usedTimes===0&&P(b)),C.__cacheKey=J,C.__webglTexture=Q[J].texture}return k}function At(C,b,k){let j=i.TEXTURE_2D;(b.isDataArrayTexture||b.isCompressedArrayTexture)&&(j=i.TEXTURE_2D_ARRAY),b.isData3DTexture&&(j=i.TEXTURE_3D);let Q=Ft(C,b),J=b.source;e.bindTexture(j,C.__webglTexture,i.TEXTURE0+k);let St=n.get(J);if(J.version!==St.__version||Q===!0){e.activeTexture(i.TEXTURE0+k);let at=oe.getPrimaries(oe.workingColorSpace),mt=b.colorSpace===bi?null:oe.getPrimaries(b.colorSpace),Kt=b.colorSpace===bi||at===mt?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,b.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,b.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,Kt);let nt=x(b.image,!1,s.maxTextureSize);nt=me(b,nt);let gt=r.convert(b.format,b.colorSpace),Dt=r.convert(b.type),Nt=y(b.internalFormat,gt,Dt,b.colorSpace,b.isVideoTexture);st(j,b);let xt,Zt=b.mipmaps,Bt=b.isVideoTexture!==!0,fe=St.__version===void 0||Q===!0,U=J.dataReady,dt=M(b,nt);if(b.isDepthTexture)Nt=v(b.format===Ps,b.type),fe&&(Bt?e.texStorage2D(i.TEXTURE_2D,1,Nt,nt.width,nt.height):e.texImage2D(i.TEXTURE_2D,0,Nt,nt.width,nt.height,0,gt,Dt,null));else if(b.isDataTexture)if(Zt.length>0){Bt&&fe&&e.texStorage2D(i.TEXTURE_2D,dt,Nt,Zt[0].width,Zt[0].height);for(let X=0,K=Zt.length;X<K;X++)xt=Zt[X],Bt?U&&e.texSubImage2D(i.TEXTURE_2D,X,0,0,xt.width,xt.height,gt,Dt,xt.data):e.texImage2D(i.TEXTURE_2D,X,Nt,xt.width,xt.height,0,gt,Dt,xt.data);b.generateMipmaps=!1}else Bt?(fe&&e.texStorage2D(i.TEXTURE_2D,dt,Nt,nt.width,nt.height),U&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,nt.width,nt.height,gt,Dt,nt.data)):e.texImage2D(i.TEXTURE_2D,0,Nt,nt.width,nt.height,0,gt,Dt,nt.data);else if(b.isCompressedTexture)if(b.isCompressedArrayTexture){Bt&&fe&&e.texStorage3D(i.TEXTURE_2D_ARRAY,dt,Nt,Zt[0].width,Zt[0].height,nt.depth);for(let X=0,K=Zt.length;X<K;X++)if(xt=Zt[X],b.format!==Ln)if(gt!==null)if(Bt){if(U)if(b.layerUpdates.size>0){let ut=$u(xt.width,xt.height,b.format,b.type);for(let pt of b.layerUpdates){let Jt=xt.data.subarray(pt*ut/xt.data.BYTES_PER_ELEMENT,(pt+1)*ut/xt.data.BYTES_PER_ELEMENT);e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,X,0,0,pt,xt.width,xt.height,1,gt,Jt,0,0)}b.clearLayerUpdates()}else e.compressedTexSubImage3D(i.TEXTURE_2D_ARRAY,X,0,0,0,xt.width,xt.height,nt.depth,gt,xt.data,0,0)}else e.compressedTexImage3D(i.TEXTURE_2D_ARRAY,X,Nt,xt.width,xt.height,nt.depth,0,xt.data,0,0);else console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else Bt?U&&e.texSubImage3D(i.TEXTURE_2D_ARRAY,X,0,0,0,xt.width,xt.height,nt.depth,gt,Dt,xt.data):e.texImage3D(i.TEXTURE_2D_ARRAY,X,Nt,xt.width,xt.height,nt.depth,0,gt,Dt,xt.data)}else{Bt&&fe&&e.texStorage2D(i.TEXTURE_2D,dt,Nt,Zt[0].width,Zt[0].height);for(let X=0,K=Zt.length;X<K;X++)xt=Zt[X],b.format!==Ln?gt!==null?Bt?U&&e.compressedTexSubImage2D(i.TEXTURE_2D,X,0,0,xt.width,xt.height,gt,xt.data):e.compressedTexImage2D(i.TEXTURE_2D,X,Nt,xt.width,xt.height,0,xt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):Bt?U&&e.texSubImage2D(i.TEXTURE_2D,X,0,0,xt.width,xt.height,gt,Dt,xt.data):e.texImage2D(i.TEXTURE_2D,X,Nt,xt.width,xt.height,0,gt,Dt,xt.data)}else if(b.isDataArrayTexture)if(Bt){if(fe&&e.texStorage3D(i.TEXTURE_2D_ARRAY,dt,Nt,nt.width,nt.height,nt.depth),U)if(b.layerUpdates.size>0){let X=$u(nt.width,nt.height,b.format,b.type);for(let K of b.layerUpdates){let ut=nt.data.subarray(K*X/nt.data.BYTES_PER_ELEMENT,(K+1)*X/nt.data.BYTES_PER_ELEMENT);e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,K,nt.width,nt.height,1,gt,Dt,ut)}b.clearLayerUpdates()}else e.texSubImage3D(i.TEXTURE_2D_ARRAY,0,0,0,0,nt.width,nt.height,nt.depth,gt,Dt,nt.data)}else e.texImage3D(i.TEXTURE_2D_ARRAY,0,Nt,nt.width,nt.height,nt.depth,0,gt,Dt,nt.data);else if(b.isData3DTexture)Bt?(fe&&e.texStorage3D(i.TEXTURE_3D,dt,Nt,nt.width,nt.height,nt.depth),U&&e.texSubImage3D(i.TEXTURE_3D,0,0,0,0,nt.width,nt.height,nt.depth,gt,Dt,nt.data)):e.texImage3D(i.TEXTURE_3D,0,Nt,nt.width,nt.height,nt.depth,0,gt,Dt,nt.data);else if(b.isFramebufferTexture){if(fe)if(Bt)e.texStorage2D(i.TEXTURE_2D,dt,Nt,nt.width,nt.height);else{let X=nt.width,K=nt.height;for(let ut=0;ut<dt;ut++)e.texImage2D(i.TEXTURE_2D,ut,Nt,X,K,0,gt,Dt,null),X>>=1,K>>=1}}else if(Zt.length>0){if(Bt&&fe){let X=zt(Zt[0]);e.texStorage2D(i.TEXTURE_2D,dt,Nt,X.width,X.height)}for(let X=0,K=Zt.length;X<K;X++)xt=Zt[X],Bt?U&&e.texSubImage2D(i.TEXTURE_2D,X,0,0,gt,Dt,xt):e.texImage2D(i.TEXTURE_2D,X,Nt,gt,Dt,xt);b.generateMipmaps=!1}else if(Bt){if(fe){let X=zt(nt);e.texStorage2D(i.TEXTURE_2D,dt,Nt,X.width,X.height)}U&&e.texSubImage2D(i.TEXTURE_2D,0,0,0,gt,Dt,nt)}else e.texImage2D(i.TEXTURE_2D,0,Nt,gt,Dt,nt);g(b)&&p(j),St.__version=J.version,b.onUpdate&&b.onUpdate(b)}C.__version=b.version}function q(C,b,k){if(b.image.length!==6)return;let j=Ft(C,b),Q=b.source;e.bindTexture(i.TEXTURE_CUBE_MAP,C.__webglTexture,i.TEXTURE0+k);let J=n.get(Q);if(Q.version!==J.__version||j===!0){e.activeTexture(i.TEXTURE0+k);let St=oe.getPrimaries(oe.workingColorSpace),at=b.colorSpace===bi?null:oe.getPrimaries(b.colorSpace),mt=b.colorSpace===bi||St===at?i.NONE:i.BROWSER_DEFAULT_WEBGL;i.pixelStorei(i.UNPACK_FLIP_Y_WEBGL,b.flipY),i.pixelStorei(i.UNPACK_PREMULTIPLY_ALPHA_WEBGL,b.premultiplyAlpha),i.pixelStorei(i.UNPACK_ALIGNMENT,b.unpackAlignment),i.pixelStorei(i.UNPACK_COLORSPACE_CONVERSION_WEBGL,mt);let Kt=b.isCompressedTexture||b.image[0].isCompressedTexture,nt=b.image[0]&&b.image[0].isDataTexture,gt=[];for(let K=0;K<6;K++)!Kt&&!nt?gt[K]=x(b.image[K],!0,s.maxCubemapSize):gt[K]=nt?b.image[K].image:b.image[K],gt[K]=me(b,gt[K]);let Dt=gt[0],Nt=r.convert(b.format,b.colorSpace),xt=r.convert(b.type),Zt=y(b.internalFormat,Nt,xt,b.colorSpace),Bt=b.isVideoTexture!==!0,fe=J.__version===void 0||j===!0,U=Q.dataReady,dt=M(b,Dt);st(i.TEXTURE_CUBE_MAP,b);let X;if(Kt){Bt&&fe&&e.texStorage2D(i.TEXTURE_CUBE_MAP,dt,Zt,Dt.width,Dt.height);for(let K=0;K<6;K++){X=gt[K].mipmaps;for(let ut=0;ut<X.length;ut++){let pt=X[ut];b.format!==Ln?Nt!==null?Bt?U&&e.compressedTexSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut,0,0,pt.width,pt.height,Nt,pt.data):e.compressedTexImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut,Zt,pt.width,pt.height,0,pt.data):console.warn("THREE.WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):Bt?U&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut,0,0,pt.width,pt.height,Nt,xt,pt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut,Zt,pt.width,pt.height,0,Nt,xt,pt.data)}}}else{if(X=b.mipmaps,Bt&&fe){X.length>0&&dt++;let K=zt(gt[0]);e.texStorage2D(i.TEXTURE_CUBE_MAP,dt,Zt,K.width,K.height)}for(let K=0;K<6;K++)if(nt){Bt?U&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,gt[K].width,gt[K].height,Nt,xt,gt[K].data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Zt,gt[K].width,gt[K].height,0,Nt,xt,gt[K].data);for(let ut=0;ut<X.length;ut++){let Jt=X[ut].image[K].image;Bt?U&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut+1,0,0,Jt.width,Jt.height,Nt,xt,Jt.data):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut+1,Zt,Jt.width,Jt.height,0,Nt,xt,Jt.data)}}else{Bt?U&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,0,0,Nt,xt,gt[K]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,0,Zt,Nt,xt,gt[K]);for(let ut=0;ut<X.length;ut++){let pt=X[ut];Bt?U&&e.texSubImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut+1,0,0,Nt,xt,pt.image[K]):e.texImage2D(i.TEXTURE_CUBE_MAP_POSITIVE_X+K,ut+1,Zt,Nt,xt,pt.image[K])}}}g(b)&&p(i.TEXTURE_CUBE_MAP),J.__version=Q.version,b.onUpdate&&b.onUpdate(b)}C.__version=b.version}function $(C,b,k,j,Q,J){let St=r.convert(k.format,k.colorSpace),at=r.convert(k.type),mt=y(k.internalFormat,St,at,k.colorSpace);if(!n.get(b).__hasExternalTextures){let nt=Math.max(1,b.width>>J),gt=Math.max(1,b.height>>J);Q===i.TEXTURE_3D||Q===i.TEXTURE_2D_ARRAY?e.texImage3D(Q,J,mt,nt,gt,b.depth,0,St,at,null):e.texImage2D(Q,J,mt,nt,gt,0,St,at,null)}e.bindFramebuffer(i.FRAMEBUFFER,C),jt(b)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,j,Q,n.get(k).__webglTexture,0,Yt(b)):(Q===i.TEXTURE_2D||Q>=i.TEXTURE_CUBE_MAP_POSITIVE_X&&Q<=i.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&i.framebufferTexture2D(i.FRAMEBUFFER,j,Q,n.get(k).__webglTexture,J),e.bindFramebuffer(i.FRAMEBUFFER,null)}function lt(C,b,k){if(i.bindRenderbuffer(i.RENDERBUFFER,C),b.depthBuffer){let j=b.depthTexture,Q=j&&j.isDepthTexture?j.type:null,J=v(b.stencilBuffer,Q),St=b.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,at=Yt(b);jt(b)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,at,J,b.width,b.height):k?i.renderbufferStorageMultisample(i.RENDERBUFFER,at,J,b.width,b.height):i.renderbufferStorage(i.RENDERBUFFER,J,b.width,b.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,St,i.RENDERBUFFER,C)}else{let j=b.textures;for(let Q=0;Q<j.length;Q++){let J=j[Q],St=r.convert(J.format,J.colorSpace),at=r.convert(J.type),mt=y(J.internalFormat,St,at,J.colorSpace),Kt=Yt(b);k&&jt(b)===!1?i.renderbufferStorageMultisample(i.RENDERBUFFER,Kt,mt,b.width,b.height):jt(b)?a.renderbufferStorageMultisampleEXT(i.RENDERBUFFER,Kt,mt,b.width,b.height):i.renderbufferStorage(i.RENDERBUFFER,mt,b.width,b.height)}}i.bindRenderbuffer(i.RENDERBUFFER,null)}function ht(C,b){if(b&&b.isWebGLCubeRenderTarget)throw new Error("Depth Texture with cube render targets is not supported");if(e.bindFramebuffer(i.FRAMEBUFFER,C),!(b.depthTexture&&b.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");(!n.get(b.depthTexture).__webglTexture||b.depthTexture.image.width!==b.width||b.depthTexture.image.height!==b.height)&&(b.depthTexture.image.width=b.width,b.depthTexture.image.height=b.height,b.depthTexture.needsUpdate=!0),H(b.depthTexture,0);let j=n.get(b.depthTexture).__webglTexture,Q=Yt(b);if(b.depthTexture.format===Ss)jt(b)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,j,0,Q):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_ATTACHMENT,i.TEXTURE_2D,j,0);else if(b.depthTexture.format===Ps)jt(b)?a.framebufferTexture2DMultisampleEXT(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,j,0,Q):i.framebufferTexture2D(i.FRAMEBUFFER,i.DEPTH_STENCIL_ATTACHMENT,i.TEXTURE_2D,j,0);else throw new Error("Unknown depthTexture format")}function Ct(C){let b=n.get(C),k=C.isWebGLCubeRenderTarget===!0;if(b.__boundDepthTexture!==C.depthTexture){let j=C.depthTexture;if(b.__depthDisposeCallback&&b.__depthDisposeCallback(),j){let Q=()=>{delete b.__boundDepthTexture,delete b.__depthDisposeCallback,j.removeEventListener("dispose",Q)};j.addEventListener("dispose",Q),b.__depthDisposeCallback=Q}b.__boundDepthTexture=j}if(C.depthTexture&&!b.__autoAllocateDepthBuffer){if(k)throw new Error("target.depthTexture not supported in Cube render targets");ht(b.__webglFramebuffer,C)}else if(k){b.__webglDepthbuffer=[];for(let j=0;j<6;j++)if(e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer[j]),b.__webglDepthbuffer[j]===void 0)b.__webglDepthbuffer[j]=i.createRenderbuffer(),lt(b.__webglDepthbuffer[j],C,!1);else{let Q=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,J=b.__webglDepthbuffer[j];i.bindRenderbuffer(i.RENDERBUFFER,J),i.framebufferRenderbuffer(i.FRAMEBUFFER,Q,i.RENDERBUFFER,J)}}else if(e.bindFramebuffer(i.FRAMEBUFFER,b.__webglFramebuffer),b.__webglDepthbuffer===void 0)b.__webglDepthbuffer=i.createRenderbuffer(),lt(b.__webglDepthbuffer,C,!1);else{let j=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,Q=b.__webglDepthbuffer;i.bindRenderbuffer(i.RENDERBUFFER,Q),i.framebufferRenderbuffer(i.FRAMEBUFFER,j,i.RENDERBUFFER,Q)}e.bindFramebuffer(i.FRAMEBUFFER,null)}function Et(C,b,k){let j=n.get(C);b!==void 0&&$(j.__webglFramebuffer,C,C.texture,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,0),k!==void 0&&Ct(C)}function Ht(C){let b=C.texture,k=n.get(C),j=n.get(b);C.addEventListener("dispose",A);let Q=C.textures,J=C.isWebGLCubeRenderTarget===!0,St=Q.length>1;if(St||(j.__webglTexture===void 0&&(j.__webglTexture=i.createTexture()),j.__version=b.version,o.memory.textures++),J){k.__webglFramebuffer=[];for(let at=0;at<6;at++)if(b.mipmaps&&b.mipmaps.length>0){k.__webglFramebuffer[at]=[];for(let mt=0;mt<b.mipmaps.length;mt++)k.__webglFramebuffer[at][mt]=i.createFramebuffer()}else k.__webglFramebuffer[at]=i.createFramebuffer()}else{if(b.mipmaps&&b.mipmaps.length>0){k.__webglFramebuffer=[];for(let at=0;at<b.mipmaps.length;at++)k.__webglFramebuffer[at]=i.createFramebuffer()}else k.__webglFramebuffer=i.createFramebuffer();if(St)for(let at=0,mt=Q.length;at<mt;at++){let Kt=n.get(Q[at]);Kt.__webglTexture===void 0&&(Kt.__webglTexture=i.createTexture(),o.memory.textures++)}if(C.samples>0&&jt(C)===!1){k.__webglMultisampledFramebuffer=i.createFramebuffer(),k.__webglColorRenderbuffer=[],e.bindFramebuffer(i.FRAMEBUFFER,k.__webglMultisampledFramebuffer);for(let at=0;at<Q.length;at++){let mt=Q[at];k.__webglColorRenderbuffer[at]=i.createRenderbuffer(),i.bindRenderbuffer(i.RENDERBUFFER,k.__webglColorRenderbuffer[at]);let Kt=r.convert(mt.format,mt.colorSpace),nt=r.convert(mt.type),gt=y(mt.internalFormat,Kt,nt,mt.colorSpace,C.isXRRenderTarget===!0),Dt=Yt(C);i.renderbufferStorageMultisample(i.RENDERBUFFER,Dt,gt,C.width,C.height),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+at,i.RENDERBUFFER,k.__webglColorRenderbuffer[at])}i.bindRenderbuffer(i.RENDERBUFFER,null),C.depthBuffer&&(k.__webglDepthRenderbuffer=i.createRenderbuffer(),lt(k.__webglDepthRenderbuffer,C,!0)),e.bindFramebuffer(i.FRAMEBUFFER,null)}}if(J){e.bindTexture(i.TEXTURE_CUBE_MAP,j.__webglTexture),st(i.TEXTURE_CUBE_MAP,b);for(let at=0;at<6;at++)if(b.mipmaps&&b.mipmaps.length>0)for(let mt=0;mt<b.mipmaps.length;mt++)$(k.__webglFramebuffer[at][mt],C,b,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+at,mt);else $(k.__webglFramebuffer[at],C,b,i.COLOR_ATTACHMENT0,i.TEXTURE_CUBE_MAP_POSITIVE_X+at,0);g(b)&&p(i.TEXTURE_CUBE_MAP),e.unbindTexture()}else if(St){for(let at=0,mt=Q.length;at<mt;at++){let Kt=Q[at],nt=n.get(Kt);e.bindTexture(i.TEXTURE_2D,nt.__webglTexture),st(i.TEXTURE_2D,Kt),$(k.__webglFramebuffer,C,Kt,i.COLOR_ATTACHMENT0+at,i.TEXTURE_2D,0),g(Kt)&&p(i.TEXTURE_2D)}e.unbindTexture()}else{let at=i.TEXTURE_2D;if((C.isWebGL3DRenderTarget||C.isWebGLArrayRenderTarget)&&(at=C.isWebGL3DRenderTarget?i.TEXTURE_3D:i.TEXTURE_2D_ARRAY),e.bindTexture(at,j.__webglTexture),st(at,b),b.mipmaps&&b.mipmaps.length>0)for(let mt=0;mt<b.mipmaps.length;mt++)$(k.__webglFramebuffer[mt],C,b,i.COLOR_ATTACHMENT0,at,mt);else $(k.__webglFramebuffer,C,b,i.COLOR_ATTACHMENT0,at,0);g(b)&&p(at),e.unbindTexture()}C.depthBuffer&&Ct(C)}function qt(C){let b=C.textures;for(let k=0,j=b.length;k<j;k++){let Q=b[k];if(g(Q)){let J=C.isWebGLCubeRenderTarget?i.TEXTURE_CUBE_MAP:i.TEXTURE_2D,St=n.get(Q).__webglTexture;e.bindTexture(J,St),p(J),e.unbindTexture()}}}let Gt=[],I=[];function Be(C){if(C.samples>0){if(jt(C)===!1){let b=C.textures,k=C.width,j=C.height,Q=i.COLOR_BUFFER_BIT,J=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT,St=n.get(C),at=b.length>1;if(at)for(let mt=0;mt<b.length;mt++)e.bindFramebuffer(i.FRAMEBUFFER,St.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+mt,i.RENDERBUFFER,null),e.bindFramebuffer(i.FRAMEBUFFER,St.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+mt,i.TEXTURE_2D,null,0);e.bindFramebuffer(i.READ_FRAMEBUFFER,St.__webglMultisampledFramebuffer),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglFramebuffer);for(let mt=0;mt<b.length;mt++){if(C.resolveDepthBuffer&&(C.depthBuffer&&(Q|=i.DEPTH_BUFFER_BIT),C.stencilBuffer&&C.resolveStencilBuffer&&(Q|=i.STENCIL_BUFFER_BIT)),at){i.framebufferRenderbuffer(i.READ_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.RENDERBUFFER,St.__webglColorRenderbuffer[mt]);let Kt=n.get(b[mt]).__webglTexture;i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0,i.TEXTURE_2D,Kt,0)}i.blitFramebuffer(0,0,k,j,0,0,k,j,Q,i.NEAREST),c===!0&&(Gt.length=0,I.length=0,Gt.push(i.COLOR_ATTACHMENT0+mt),C.depthBuffer&&C.resolveDepthBuffer===!1&&(Gt.push(J),I.push(J),i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,I)),i.invalidateFramebuffer(i.READ_FRAMEBUFFER,Gt))}if(e.bindFramebuffer(i.READ_FRAMEBUFFER,null),e.bindFramebuffer(i.DRAW_FRAMEBUFFER,null),at)for(let mt=0;mt<b.length;mt++){e.bindFramebuffer(i.FRAMEBUFFER,St.__webglMultisampledFramebuffer),i.framebufferRenderbuffer(i.FRAMEBUFFER,i.COLOR_ATTACHMENT0+mt,i.RENDERBUFFER,St.__webglColorRenderbuffer[mt]);let Kt=n.get(b[mt]).__webglTexture;e.bindFramebuffer(i.FRAMEBUFFER,St.__webglFramebuffer),i.framebufferTexture2D(i.DRAW_FRAMEBUFFER,i.COLOR_ATTACHMENT0+mt,i.TEXTURE_2D,Kt,0)}e.bindFramebuffer(i.DRAW_FRAMEBUFFER,St.__webglMultisampledFramebuffer)}else if(C.depthBuffer&&C.resolveDepthBuffer===!1&&c){let b=C.stencilBuffer?i.DEPTH_STENCIL_ATTACHMENT:i.DEPTH_ATTACHMENT;i.invalidateFramebuffer(i.DRAW_FRAMEBUFFER,[b])}}}function Yt(C){return Math.min(s.maxSamples,C.samples)}function jt(C){let b=n.get(C);return C.samples>0&&t.has("WEBGL_multisampled_render_to_texture")===!0&&b.__useRenderToTexture!==!1}function Lt(C){let b=o.render.frame;h.get(C)!==b&&(h.set(C,b),C.update())}function me(C,b){let k=C.colorSpace,j=C.format,Q=C.type;return C.isCompressedTexture===!0||C.isVideoTexture===!0||k!==Pi&&k!==bi&&(oe.getTransfer(k)===xe?(j!==Ln||Q!==ai)&&console.warn("THREE.WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):console.error("THREE.WebGLTextures: Unsupported texture color space:",k)),b}function zt(C){return typeof HTMLImageElement!="undefined"&&C instanceof HTMLImageElement?(l.width=C.naturalWidth||C.width,l.height=C.naturalHeight||C.height):typeof VideoFrame!="undefined"&&C instanceof VideoFrame?(l.width=C.displayWidth,l.height=C.displayHeight):(l.width=C.width,l.height=C.height),l}this.allocateTextureUnit=F,this.resetTextureUnits=S,this.setTexture2D=H,this.setTexture2DArray=Z,this.setTexture3D=O,this.setTextureCube=Y,this.rebindTextures=Et,this.setupRenderTarget=Ht,this.updateRenderTargetMipmap=qt,this.updateMultisampleRenderTarget=Be,this.setupDepthRenderbuffer=Ct,this.setupFrameBufferTexture=$,this.useMultisampledRTT=jt}function s1(i,t){function e(n,s=bi){let r,o=oe.getTransfer(s);if(n===ai)return i.UNSIGNED_BYTE;if(n===Bl)return i.UNSIGNED_SHORT_4_4_4_4;if(n===kl)return i.UNSIGNED_SHORT_5_5_5_1;if(n===hf)return i.UNSIGNED_INT_5_9_9_9_REV;if(n===cf)return i.BYTE;if(n===lf)return i.SHORT;if(n===rr)return i.UNSIGNED_SHORT;if(n===Ol)return i.INT;if(n===Zi)return i.UNSIGNED_INT;if(n===Gn)return i.FLOAT;if(n===br)return i.HALF_FLOAT;if(n===uf)return i.ALPHA;if(n===ff)return i.RGB;if(n===Ln)return i.RGBA;if(n===df)return i.LUMINANCE;if(n===pf)return i.LUMINANCE_ALPHA;if(n===Ss)return i.DEPTH_COMPONENT;if(n===Ps)return i.DEPTH_STENCIL;if(n===Vl)return i.RED;if(n===Gl)return i.RED_INTEGER;if(n===mf)return i.RG;if(n===Hl)return i.RG_INTEGER;if(n===Wl)return i.RGBA_INTEGER;if(n===yo||n===_o||n===Mo||n===bo)if(o===xe)if(r=t.get("WEBGL_compressed_texture_s3tc_srgb"),r!==null){if(n===yo)return r.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===_o)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===Mo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===bo)return r.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(r=t.get("WEBGL_compressed_texture_s3tc"),r!==null){if(n===yo)return r.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===_o)return r.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===Mo)return r.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===bo)return r.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===Tc||n===Ac||n===Ec||n===Cc)if(r=t.get("WEBGL_compressed_texture_pvrtc"),r!==null){if(n===Tc)return r.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===Ac)return r.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Ec)return r.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===Cc)return r.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===Rc||n===Pc||n===Ic)if(r=t.get("WEBGL_compressed_texture_etc"),r!==null){if(n===Rc||n===Pc)return o===xe?r.COMPRESSED_SRGB8_ETC2:r.COMPRESSED_RGB8_ETC2;if(n===Ic)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:r.COMPRESSED_RGBA8_ETC2_EAC}else return null;if(n===Uc||n===Lc||n===Dc||n===Nc||n===Fc||n===zc||n===Oc||n===Bc||n===kc||n===Vc||n===Gc||n===Hc||n===Wc||n===Xc)if(r=t.get("WEBGL_compressed_texture_astc"),r!==null){if(n===Uc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:r.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Lc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:r.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Dc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:r.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Nc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:r.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===Fc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:r.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===zc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:r.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Oc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:r.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Bc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:r.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===kc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:r.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===Vc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:r.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===Gc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:r.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Hc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:r.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Wc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:r.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Xc)return o===xe?r.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:r.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===So||n===qc||n===Yc)if(r=t.get("EXT_texture_compression_bptc"),r!==null){if(n===So)return o===xe?r.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:r.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===qc)return r.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===Yc)return r.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===gf||n===Zc||n===Jc||n===$c)if(r=t.get("EXT_texture_compression_rgtc"),r!==null){if(n===So)return r.COMPRESSED_RED_RGTC1_EXT;if(n===Zc)return r.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Jc)return r.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===$c)return r.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Rs?i.UNSIGNED_INT_24_8:i[n]!==void 0?i[n]:null}return{convert:e}}var hl=class extends nn{constructor(t=[]){super(),this.isArrayCamera=!0,this.cameras=t}},Le=class extends ye{constructor(){super(),this.isGroup=!0,this.type="Group"}},r1={type:"move"},nr=class{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Le,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Le,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new E,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new E),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Le,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new E,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new E),this._grip}dispatchEvent(t){return this._targetRay!==null&&this._targetRay.dispatchEvent(t),this._grip!==null&&this._grip.dispatchEvent(t),this._hand!==null&&this._hand.dispatchEvent(t),this}connect(t){if(t&&t.hand){let e=this._hand;if(e)for(let n of t.hand.values())this._getHandJoint(e,n)}return this.dispatchEvent({type:"connected",data:t}),this}disconnect(t){return this.dispatchEvent({type:"disconnected",data:t}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(t,e,n){let s=null,r=null,o=null,a=this._targetRay,c=this._grip,l=this._hand;if(t&&e.session.visibilityState!=="visible-blurred"){if(l&&t.hand){o=!0;for(let x of t.hand.values()){let g=e.getJointPose(x,n),p=this._getHandJoint(l,x);g!==null&&(p.matrix.fromArray(g.transform.matrix),p.matrix.decompose(p.position,p.rotation,p.scale),p.matrixWorldNeedsUpdate=!0,p.jointRadius=g.radius),p.visible=g!==null}let h=l.joints["index-finger-tip"],u=l.joints["thumb-tip"],f=h.position.distanceTo(u.position),d=.02,m=.005;l.inputState.pinching&&f>d+m?(l.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:t.handedness,target:this})):!l.inputState.pinching&&f<=d-m&&(l.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:t.handedness,target:this}))}else c!==null&&t.gripSpace&&(r=e.getPose(t.gripSpace,n),r!==null&&(c.matrix.fromArray(r.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,r.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(r.linearVelocity)):c.hasLinearVelocity=!1,r.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(r.angularVelocity)):c.hasAngularVelocity=!1));a!==null&&(s=e.getPose(t.targetRaySpace,n),s===null&&r!==null&&(s=r),s!==null&&(a.matrix.fromArray(s.transform.matrix),a.matrix.decompose(a.position,a.rotation,a.scale),a.matrixWorldNeedsUpdate=!0,s.linearVelocity?(a.hasLinearVelocity=!0,a.linearVelocity.copy(s.linearVelocity)):a.hasLinearVelocity=!1,s.angularVelocity?(a.hasAngularVelocity=!0,a.angularVelocity.copy(s.angularVelocity)):a.hasAngularVelocity=!1,this.dispatchEvent(r1)))}return a!==null&&(a.visible=s!==null),c!==null&&(c.visible=r!==null),l!==null&&(l.visible=o!==null),this}_getHandJoint(t,e){if(t.joints[e.jointName]===void 0){let n=new Le;n.matrixAutoUpdate=!1,n.visible=!1,t.joints[e.jointName]=n,t.add(n)}return t.joints[e.jointName]}},o1=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,a1=`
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

}`,ul=class{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(t,e,n){if(this.texture===null){let s=new sn,r=t.properties.get(s);r.__webglTexture=e.texture,(e.depthNear!=n.depthNear||e.depthFar!=n.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=s}}getMesh(t){if(this.texture!==null&&this.mesh===null){let e=t.cameras[0].viewport,n=new we({vertexShader:o1,fragmentShader:a1,uniforms:{depthColor:{value:this.texture},depthWidth:{value:e.z},depthHeight:{value:e.w}}});this.mesh=new de(new yn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}},fl=class extends Ai{constructor(t,e){super();let n=this,s=null,r=1,o=null,a="local-floor",c=1,l=null,h=null,u=null,f=null,d=null,m=null,x=new ul,g=e.getContextAttributes(),p=null,y=null,v=[],M=[],R=new Mt,A=null,T=new nn;T.layers.enable(1),T.viewport=new he;let P=new nn;P.layers.enable(2),P.viewport=new he;let z=[T,P],_=new hl;_.layers.enable(1),_.layers.enable(2);let S=null,F=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function(q){let $=v[q];return $===void 0&&($=new nr,v[q]=$),$.getTargetRaySpace()},this.getControllerGrip=function(q){let $=v[q];return $===void 0&&($=new nr,v[q]=$),$.getGripSpace()},this.getHand=function(q){let $=v[q];return $===void 0&&($=new nr,v[q]=$),$.getHandSpace()};function B(q){let $=M.indexOf(q.inputSource);if($===-1)return;let lt=v[$];lt!==void 0&&(lt.update(q.inputSource,q.frame,l||o),lt.dispatchEvent({type:q.type,data:q.inputSource}))}function H(){s.removeEventListener("select",B),s.removeEventListener("selectstart",B),s.removeEventListener("selectend",B),s.removeEventListener("squeeze",B),s.removeEventListener("squeezestart",B),s.removeEventListener("squeezeend",B),s.removeEventListener("end",H),s.removeEventListener("inputsourceschange",Z);for(let q=0;q<v.length;q++){let $=M[q];$!==null&&(M[q]=null,v[q].disconnect($))}S=null,F=null,x.reset(),t.setRenderTarget(p),d=null,f=null,u=null,s=null,y=null,At.stop(),n.isPresenting=!1,t.setPixelRatio(A),t.setSize(R.width,R.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function(q){r=q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function(q){a=q,n.isPresenting===!0&&console.warn("THREE.WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return l||o},this.setReferenceSpace=function(q){l=q},this.getBaseLayer=function(){return f!==null?f:d},this.getBinding=function(){return u},this.getFrame=function(){return m},this.getSession=function(){return s},this.setSession=async function(q){if(s=q,s!==null){if(p=t.getRenderTarget(),s.addEventListener("select",B),s.addEventListener("selectstart",B),s.addEventListener("selectend",B),s.addEventListener("squeeze",B),s.addEventListener("squeezestart",B),s.addEventListener("squeezeend",B),s.addEventListener("end",H),s.addEventListener("inputsourceschange",Z),g.xrCompatible!==!0&&await e.makeXRCompatible(),A=t.getPixelRatio(),t.getSize(R),s.renderState.layers===void 0){let $={antialias:g.antialias,alpha:!0,depth:g.depth,stencil:g.stencil,framebufferScaleFactor:r};d=new XRWebGLLayer(s,e,$),s.updateRenderState({baseLayer:d}),t.setPixelRatio(1),t.setSize(d.framebufferWidth,d.framebufferHeight,!1),y=new ci(d.framebufferWidth,d.framebufferHeight,{format:Ln,type:ai,colorSpace:t.outputColorSpace,stencilBuffer:g.stencil})}else{let $=null,lt=null,ht=null;g.depth&&(ht=g.stencil?e.DEPTH24_STENCIL8:e.DEPTH_COMPONENT24,$=g.stencil?Ps:Ss,lt=g.stencil?Rs:Zi);let Ct={colorFormat:e.RGBA8,depthFormat:ht,scaleFactor:r};u=new XRWebGLBinding(s,e),f=u.createProjectionLayer(Ct),s.updateRenderState({layers:[f]}),t.setPixelRatio(1),t.setSize(f.textureWidth,f.textureHeight,!1),y=new ci(f.textureWidth,f.textureHeight,{format:Ln,type:ai,depthTexture:new ko(f.textureWidth,f.textureHeight,lt,void 0,void 0,void 0,void 0,void 0,void 0,$),stencilBuffer:g.stencil,colorSpace:t.outputColorSpace,samples:g.antialias?4:0,resolveDepthBuffer:f.ignoreDepthValues===!1})}y.isXRRenderTarget=!0,this.setFoveation(c),l=null,o=await s.requestReferenceSpace(a),At.setContext(s),At.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(s!==null)return s.environmentBlendMode},this.getDepthTexture=function(){return x.getDepthTexture()};function Z(q){for(let $=0;$<q.removed.length;$++){let lt=q.removed[$],ht=M.indexOf(lt);ht>=0&&(M[ht]=null,v[ht].disconnect(lt))}for(let $=0;$<q.added.length;$++){let lt=q.added[$],ht=M.indexOf(lt);if(ht===-1){for(let Et=0;Et<v.length;Et++)if(Et>=M.length){M.push(lt),ht=Et;break}else if(M[Et]===null){M[Et]=lt,ht=Et;break}if(ht===-1)break}let Ct=v[ht];Ct&&Ct.connect(lt)}}let O=new E,Y=new E;function V(q,$,lt){O.setFromMatrixPosition($.matrixWorld),Y.setFromMatrixPosition(lt.matrixWorld);let ht=O.distanceTo(Y),Ct=$.projectionMatrix.elements,Et=lt.projectionMatrix.elements,Ht=Ct[14]/(Ct[10]-1),qt=Ct[14]/(Ct[10]+1),Gt=(Ct[9]+1)/Ct[5],I=(Ct[9]-1)/Ct[5],Be=(Ct[8]-1)/Ct[0],Yt=(Et[8]+1)/Et[0],jt=Ht*Be,Lt=Ht*Yt,me=ht/(-Be+Yt),zt=me*-Be;if($.matrixWorld.decompose(q.position,q.quaternion,q.scale),q.translateX(zt),q.translateZ(me),q.matrixWorld.compose(q.position,q.quaternion,q.scale),q.matrixWorldInverse.copy(q.matrixWorld).invert(),Ct[10]===-1)q.projectionMatrix.copy($.projectionMatrix),q.projectionMatrixInverse.copy($.projectionMatrixInverse);else{let C=Ht+me,b=qt+me,k=jt-zt,j=Lt+(ht-zt),Q=Gt*qt/b*C,J=I*qt/b*C;q.projectionMatrix.makePerspective(k,j,Q,J,C,b),q.projectionMatrixInverse.copy(q.projectionMatrix).invert()}}function tt(q,$){$===null?q.matrixWorld.copy(q.matrix):q.matrixWorld.multiplyMatrices($.matrixWorld,q.matrix),q.matrixWorldInverse.copy(q.matrixWorld).invert()}this.updateCamera=function(q){if(s===null)return;let $=q.near,lt=q.far;x.texture!==null&&(x.depthNear>0&&($=x.depthNear),x.depthFar>0&&(lt=x.depthFar)),_.near=P.near=T.near=$,_.far=P.far=T.far=lt,(S!==_.near||F!==_.far)&&(s.updateRenderState({depthNear:_.near,depthFar:_.far}),S=_.near,F=_.far);let ht=q.parent,Ct=_.cameras;tt(_,ht);for(let Et=0;Et<Ct.length;Et++)tt(Ct[Et],ht);Ct.length===2?V(_,T,P):_.projectionMatrix.copy(T.projectionMatrix),ot(q,_,ht)};function ot(q,$,lt){lt===null?q.matrix.copy($.matrixWorld):(q.matrix.copy(lt.matrixWorld),q.matrix.invert(),q.matrix.multiply($.matrixWorld)),q.matrix.decompose(q.position,q.quaternion,q.scale),q.updateMatrixWorld(!0),q.projectionMatrix.copy($.projectionMatrix),q.projectionMatrixInverse.copy($.projectionMatrixInverse),q.isPerspectiveCamera&&(q.fov=or*2*Math.atan(1/q.projectionMatrix.elements[5]),q.zoom=1)}this.getCamera=function(){return _},this.getFoveation=function(){if(!(f===null&&d===null))return c},this.setFoveation=function(q){c=q,f!==null&&(f.fixedFoveation=q),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=q)},this.hasDepthSensing=function(){return x.texture!==null},this.getDepthSensingMesh=function(){return x.getMesh(_)};let st=null;function Ft(q,$){if(h=$.getViewerPose(l||o),m=$,h!==null){let lt=h.views;d!==null&&(t.setRenderTargetFramebuffer(y,d.framebuffer),t.setRenderTarget(y));let ht=!1;lt.length!==_.cameras.length&&(_.cameras.length=0,ht=!0);for(let Et=0;Et<lt.length;Et++){let Ht=lt[Et],qt=null;if(d!==null)qt=d.getViewport(Ht);else{let I=u.getViewSubImage(f,Ht);qt=I.viewport,Et===0&&(t.setRenderTargetTextures(y,I.colorTexture,f.ignoreDepthValues?void 0:I.depthStencilTexture),t.setRenderTarget(y))}let Gt=z[Et];Gt===void 0&&(Gt=new nn,Gt.layers.enable(Et),Gt.viewport=new he,z[Et]=Gt),Gt.matrix.fromArray(Ht.transform.matrix),Gt.matrix.decompose(Gt.position,Gt.quaternion,Gt.scale),Gt.projectionMatrix.fromArray(Ht.projectionMatrix),Gt.projectionMatrixInverse.copy(Gt.projectionMatrix).invert(),Gt.viewport.set(qt.x,qt.y,qt.width,qt.height),Et===0&&(_.matrix.copy(Gt.matrix),_.matrix.decompose(_.position,_.quaternion,_.scale)),ht===!0&&_.cameras.push(Gt)}let Ct=s.enabledFeatures;if(Ct&&Ct.includes("depth-sensing")){let Et=u.getDepthInformation(lt[0]);Et&&Et.isValid&&Et.texture&&x.init(t,Et,s.renderState)}}for(let lt=0;lt<v.length;lt++){let ht=M[lt],Ct=v[lt];ht!==null&&Ct!==void 0&&Ct.update(ht,$,l||o)}st&&st(q,$),$.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:$}),m=null}let At=new Mf;At.setAnimationLoop(Ft),this.setAnimationLoop=function(q){st=q},this.dispose=function(){}}},Gi=new un,c1=new Xt;function l1(i,t){function e(g,p){g.matrixAutoUpdate===!0&&g.updateMatrix(),p.value.copy(g.matrix)}function n(g,p){p.color.getRGB(g.fogColor.value,_f(i)),p.isFog?(g.fogNear.value=p.near,g.fogFar.value=p.far):p.isFogExp2&&(g.fogDensity.value=p.density)}function s(g,p,y,v,M){p.isMeshBasicMaterial||p.isMeshLambertMaterial?r(g,p):p.isMeshToonMaterial?(r(g,p),u(g,p)):p.isMeshPhongMaterial?(r(g,p),h(g,p)):p.isMeshStandardMaterial?(r(g,p),f(g,p),p.isMeshPhysicalMaterial&&d(g,p,M)):p.isMeshMatcapMaterial?(r(g,p),m(g,p)):p.isMeshDepthMaterial?r(g,p):p.isMeshDistanceMaterial?(r(g,p),x(g,p)):p.isMeshNormalMaterial?r(g,p):p.isLineBasicMaterial?(o(g,p),p.isLineDashedMaterial&&a(g,p)):p.isPointsMaterial?c(g,p,y,v):p.isSpriteMaterial?l(g,p):p.isShadowMaterial?(g.color.value.copy(p.color),g.opacity.value=p.opacity):p.isShaderMaterial&&(p.uniformsNeedUpdate=!1)}function r(g,p){g.opacity.value=p.opacity,p.color&&g.diffuse.value.copy(p.color),p.emissive&&g.emissive.value.copy(p.emissive).multiplyScalar(p.emissiveIntensity),p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.bumpMap&&(g.bumpMap.value=p.bumpMap,e(p.bumpMap,g.bumpMapTransform),g.bumpScale.value=p.bumpScale,p.side===Ge&&(g.bumpScale.value*=-1)),p.normalMap&&(g.normalMap.value=p.normalMap,e(p.normalMap,g.normalMapTransform),g.normalScale.value.copy(p.normalScale),p.side===Ge&&g.normalScale.value.negate()),p.displacementMap&&(g.displacementMap.value=p.displacementMap,e(p.displacementMap,g.displacementMapTransform),g.displacementScale.value=p.displacementScale,g.displacementBias.value=p.displacementBias),p.emissiveMap&&(g.emissiveMap.value=p.emissiveMap,e(p.emissiveMap,g.emissiveMapTransform)),p.specularMap&&(g.specularMap.value=p.specularMap,e(p.specularMap,g.specularMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest);let y=t.get(p),v=y.envMap,M=y.envMapRotation;v&&(g.envMap.value=v,Gi.copy(M),Gi.x*=-1,Gi.y*=-1,Gi.z*=-1,v.isCubeTexture&&v.isRenderTargetTexture===!1&&(Gi.y*=-1,Gi.z*=-1),g.envMapRotation.value.setFromMatrix4(c1.makeRotationFromEuler(Gi)),g.flipEnvMap.value=v.isCubeTexture&&v.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=p.reflectivity,g.ior.value=p.ior,g.refractionRatio.value=p.refractionRatio),p.lightMap&&(g.lightMap.value=p.lightMap,g.lightMapIntensity.value=p.lightMapIntensity,e(p.lightMap,g.lightMapTransform)),p.aoMap&&(g.aoMap.value=p.aoMap,g.aoMapIntensity.value=p.aoMapIntensity,e(p.aoMap,g.aoMapTransform))}function o(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform))}function a(g,p){g.dashSize.value=p.dashSize,g.totalSize.value=p.dashSize+p.gapSize,g.scale.value=p.scale}function c(g,p,y,v){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.size.value=p.size*y,g.scale.value=v*.5,p.map&&(g.map.value=p.map,e(p.map,g.uvTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function l(g,p){g.diffuse.value.copy(p.color),g.opacity.value=p.opacity,g.rotation.value=p.rotation,p.map&&(g.map.value=p.map,e(p.map,g.mapTransform)),p.alphaMap&&(g.alphaMap.value=p.alphaMap,e(p.alphaMap,g.alphaMapTransform)),p.alphaTest>0&&(g.alphaTest.value=p.alphaTest)}function h(g,p){g.specular.value.copy(p.specular),g.shininess.value=Math.max(p.shininess,1e-4)}function u(g,p){p.gradientMap&&(g.gradientMap.value=p.gradientMap)}function f(g,p){g.metalness.value=p.metalness,p.metalnessMap&&(g.metalnessMap.value=p.metalnessMap,e(p.metalnessMap,g.metalnessMapTransform)),g.roughness.value=p.roughness,p.roughnessMap&&(g.roughnessMap.value=p.roughnessMap,e(p.roughnessMap,g.roughnessMapTransform)),p.envMap&&(g.envMapIntensity.value=p.envMapIntensity)}function d(g,p,y){g.ior.value=p.ior,p.sheen>0&&(g.sheenColor.value.copy(p.sheenColor).multiplyScalar(p.sheen),g.sheenRoughness.value=p.sheenRoughness,p.sheenColorMap&&(g.sheenColorMap.value=p.sheenColorMap,e(p.sheenColorMap,g.sheenColorMapTransform)),p.sheenRoughnessMap&&(g.sheenRoughnessMap.value=p.sheenRoughnessMap,e(p.sheenRoughnessMap,g.sheenRoughnessMapTransform))),p.clearcoat>0&&(g.clearcoat.value=p.clearcoat,g.clearcoatRoughness.value=p.clearcoatRoughness,p.clearcoatMap&&(g.clearcoatMap.value=p.clearcoatMap,e(p.clearcoatMap,g.clearcoatMapTransform)),p.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=p.clearcoatRoughnessMap,e(p.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),p.clearcoatNormalMap&&(g.clearcoatNormalMap.value=p.clearcoatNormalMap,e(p.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(p.clearcoatNormalScale),p.side===Ge&&g.clearcoatNormalScale.value.negate())),p.dispersion>0&&(g.dispersion.value=p.dispersion),p.iridescence>0&&(g.iridescence.value=p.iridescence,g.iridescenceIOR.value=p.iridescenceIOR,g.iridescenceThicknessMinimum.value=p.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=p.iridescenceThicknessRange[1],p.iridescenceMap&&(g.iridescenceMap.value=p.iridescenceMap,e(p.iridescenceMap,g.iridescenceMapTransform)),p.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=p.iridescenceThicknessMap,e(p.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),p.transmission>0&&(g.transmission.value=p.transmission,g.transmissionSamplerMap.value=y.texture,g.transmissionSamplerSize.value.set(y.width,y.height),p.transmissionMap&&(g.transmissionMap.value=p.transmissionMap,e(p.transmissionMap,g.transmissionMapTransform)),g.thickness.value=p.thickness,p.thicknessMap&&(g.thicknessMap.value=p.thicknessMap,e(p.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=p.attenuationDistance,g.attenuationColor.value.copy(p.attenuationColor)),p.anisotropy>0&&(g.anisotropyVector.value.set(p.anisotropy*Math.cos(p.anisotropyRotation),p.anisotropy*Math.sin(p.anisotropyRotation)),p.anisotropyMap&&(g.anisotropyMap.value=p.anisotropyMap,e(p.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=p.specularIntensity,g.specularColor.value.copy(p.specularColor),p.specularColorMap&&(g.specularColorMap.value=p.specularColorMap,e(p.specularColorMap,g.specularColorMapTransform)),p.specularIntensityMap&&(g.specularIntensityMap.value=p.specularIntensityMap,e(p.specularIntensityMap,g.specularIntensityMapTransform))}function m(g,p){p.matcap&&(g.matcap.value=p.matcap)}function x(g,p){let y=t.get(p).light;g.referencePosition.value.setFromMatrixPosition(y.matrixWorld),g.nearDistance.value=y.shadow.camera.near,g.farDistance.value=y.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:s}}function h1(i,t,e,n){let s={},r={},o=[],a=i.getParameter(i.MAX_UNIFORM_BUFFER_BINDINGS);function c(y,v){let M=v.program;n.uniformBlockBinding(y,M)}function l(y,v){let M=s[y.id];M===void 0&&(m(y),M=h(y),s[y.id]=M,y.addEventListener("dispose",g));let R=v.program;n.updateUBOMapping(y,R);let A=t.render.frame;r[y.id]!==A&&(f(y),r[y.id]=A)}function h(y){let v=u();y.__bindingPointIndex=v;let M=i.createBuffer(),R=y.__size,A=y.usage;return i.bindBuffer(i.UNIFORM_BUFFER,M),i.bufferData(i.UNIFORM_BUFFER,R,A),i.bindBuffer(i.UNIFORM_BUFFER,null),i.bindBufferBase(i.UNIFORM_BUFFER,v,M),M}function u(){for(let y=0;y<a;y++)if(o.indexOf(y)===-1)return o.push(y),y;return console.error("THREE.WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function f(y){let v=s[y.id],M=y.uniforms,R=y.__cache;i.bindBuffer(i.UNIFORM_BUFFER,v);for(let A=0,T=M.length;A<T;A++){let P=Array.isArray(M[A])?M[A]:[M[A]];for(let z=0,_=P.length;z<_;z++){let S=P[z];if(d(S,A,z,R)===!0){let F=S.__offset,B=Array.isArray(S.value)?S.value:[S.value],H=0;for(let Z=0;Z<B.length;Z++){let O=B[Z],Y=x(O);typeof O=="number"||typeof O=="boolean"?(S.__data[0]=O,i.bufferSubData(i.UNIFORM_BUFFER,F+H,S.__data)):O.isMatrix3?(S.__data[0]=O.elements[0],S.__data[1]=O.elements[1],S.__data[2]=O.elements[2],S.__data[3]=0,S.__data[4]=O.elements[3],S.__data[5]=O.elements[4],S.__data[6]=O.elements[5],S.__data[7]=0,S.__data[8]=O.elements[6],S.__data[9]=O.elements[7],S.__data[10]=O.elements[8],S.__data[11]=0):(O.toArray(S.__data,H),H+=Y.storage/Float32Array.BYTES_PER_ELEMENT)}i.bufferSubData(i.UNIFORM_BUFFER,F,S.__data)}}}i.bindBuffer(i.UNIFORM_BUFFER,null)}function d(y,v,M,R){let A=y.value,T=v+"_"+M;if(R[T]===void 0)return typeof A=="number"||typeof A=="boolean"?R[T]=A:R[T]=A.clone(),!0;{let P=R[T];if(typeof A=="number"||typeof A=="boolean"){if(P!==A)return R[T]=A,!0}else if(P.equals(A)===!1)return P.copy(A),!0}return!1}function m(y){let v=y.uniforms,M=0,R=16;for(let T=0,P=v.length;T<P;T++){let z=Array.isArray(v[T])?v[T]:[v[T]];for(let _=0,S=z.length;_<S;_++){let F=z[_],B=Array.isArray(F.value)?F.value:[F.value];for(let H=0,Z=B.length;H<Z;H++){let O=B[H],Y=x(O),V=M%R,tt=V%Y.boundary,ot=V+tt;M+=tt,ot!==0&&R-ot<Y.storage&&(M+=R-ot),F.__data=new Float32Array(Y.storage/Float32Array.BYTES_PER_ELEMENT),F.__offset=M,M+=Y.storage}}}let A=M%R;return A>0&&(M+=R-A),y.__size=M,y.__cache={},this}function x(y){let v={boundary:0,storage:0};return typeof y=="number"||typeof y=="boolean"?(v.boundary=4,v.storage=4):y.isVector2?(v.boundary=8,v.storage=8):y.isVector3||y.isColor?(v.boundary=16,v.storage=12):y.isVector4?(v.boundary=16,v.storage=16):y.isMatrix3?(v.boundary=48,v.storage=48):y.isMatrix4?(v.boundary=64,v.storage=64):y.isTexture?console.warn("THREE.WebGLRenderer: Texture samplers can not be part of an uniforms group."):console.warn("THREE.WebGLRenderer: Unsupported uniform value type.",y),v}function g(y){let v=y.target;v.removeEventListener("dispose",g);let M=o.indexOf(v.__bindingPointIndex);o.splice(M,1),i.deleteBuffer(s[v.id]),delete s[v.id],delete r[v.id]}function p(){for(let y in s)i.deleteBuffer(s[y]);o=[],s={},r={}}return{bind:c,update:l,dispose:p}}var dl=class{constructor(t={}){let{canvas:e=d0(),context:n=null,depth:s=!0,stencil:r=!1,alpha:o=!1,antialias:a=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:l=!1,powerPreference:h="default",failIfMajorPerformanceCaveat:u=!1}=t;this.isWebGLRenderer=!0;let f;if(n!==null){if(typeof WebGLRenderingContext!="undefined"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");f=n.getContextAttributes().alpha}else f=o;let d=new Uint32Array(4),m=new Int32Array(4),x=null,g=null,p=[],y=[];this.domElement=e,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this._outputColorSpace=xn,this.toneMapping=Ti,this.toneMappingExposure=1;let v=this,M=!1,R=0,A=0,T=null,P=-1,z=null,_=new he,S=new he,F=null,B=new Rt(0),H=0,Z=e.width,O=e.height,Y=1,V=null,tt=null,ot=new he(0,0,Z,O),st=new he(0,0,Z,O),Ft=!1,At=new Ji,q=!1,$=!1,lt=new Xt,ht=new Xt,Ct=new E,Et=new he,Ht={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0},qt=!1;function Gt(){return T===null?Y:1}let I=n;function Be(w,D){return e.getContext(w,D)}try{let w={alpha:!0,depth:s,stencil:r,antialias:a,premultipliedAlpha:c,preserveDrawingBuffer:l,powerPreference:h,failIfMajorPerformanceCaveat:u};if("setAttribute"in e&&e.setAttribute("data-engine",`three.js r${Fl}`),e.addEventListener("webglcontextlost",K,!1),e.addEventListener("webglcontextrestored",ut,!1),e.addEventListener("webglcontextcreationerror",pt,!1),I===null){let D="webgl2";if(I=Be(D,w),I===null)throw Be(D)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(w){throw console.error("THREE.WebGLRenderer: "+w.message),w}let Yt,jt,Lt,me,zt,C,b,k,j,Q,J,St,at,mt,Kt,nt,gt,Dt,Nt,xt,Zt,Bt,fe,U;function dt(){Yt=new Ax(I),Yt.init(),Bt=new s1(I,Yt),jt=new _x(I,Yt,t,Bt),Lt=new e1(I),jt.reverseDepthBuffer&&Lt.buffers.depth.setReversed(!0),me=new Rx(I),zt=new Gv,C=new i1(I,Yt,Lt,zt,jt,Bt,me),b=new bx(v),k=new Tx(v),j=new F0(I),fe=new vx(I,j),Q=new Ex(I,j,me,fe),J=new Ix(I,Q,j,me),Nt=new Px(I,jt,C),nt=new Mx(zt),St=new Vv(v,b,k,Yt,jt,fe,nt),at=new l1(v,zt),mt=new Wv,Kt=new $v(Yt),Dt=new xx(v,b,k,Lt,J,f,c),gt=new Qv(v,J,jt),U=new h1(I,me,jt,Lt),xt=new yx(I,Yt,me),Zt=new Cx(I,Yt,me),me.programs=St.programs,v.capabilities=jt,v.extensions=Yt,v.properties=zt,v.renderLists=mt,v.shadowMap=gt,v.state=Lt,v.info=me}dt();let X=new fl(v,I);this.xr=X,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){let w=Yt.get("WEBGL_lose_context");w&&w.loseContext()},this.forceContextRestore=function(){let w=Yt.get("WEBGL_lose_context");w&&w.restoreContext()},this.getPixelRatio=function(){return Y},this.setPixelRatio=function(w){w!==void 0&&(Y=w,this.setSize(Z,O,!1))},this.getSize=function(w){return w.set(Z,O)},this.setSize=function(w,D,G=!0){if(X.isPresenting){console.warn("THREE.WebGLRenderer: Can't change size while VR device is presenting.");return}Z=w,O=D,e.width=Math.floor(w*Y),e.height=Math.floor(D*Y),G===!0&&(e.style.width=w+"px",e.style.height=D+"px"),this.setViewport(0,0,w,D)},this.getDrawingBufferSize=function(w){return w.set(Z*Y,O*Y).floor()},this.setDrawingBufferSize=function(w,D,G){Z=w,O=D,Y=G,e.width=Math.floor(w*G),e.height=Math.floor(D*G),this.setViewport(0,0,w,D)},this.getCurrentViewport=function(w){return w.copy(_)},this.getViewport=function(w){return w.copy(ot)},this.setViewport=function(w,D,G,W){w.isVector4?ot.set(w.x,w.y,w.z,w.w):ot.set(w,D,G,W),Lt.viewport(_.copy(ot).multiplyScalar(Y).round())},this.getScissor=function(w){return w.copy(st)},this.setScissor=function(w,D,G,W){w.isVector4?st.set(w.x,w.y,w.z,w.w):st.set(w,D,G,W),Lt.scissor(S.copy(st).multiplyScalar(Y).round())},this.getScissorTest=function(){return Ft},this.setScissorTest=function(w){Lt.setScissorTest(Ft=w)},this.setOpaqueSort=function(w){V=w},this.setTransparentSort=function(w){tt=w},this.getClearColor=function(w){return w.copy(Dt.getClearColor())},this.setClearColor=function(){Dt.setClearColor.apply(Dt,arguments)},this.getClearAlpha=function(){return Dt.getClearAlpha()},this.setClearAlpha=function(){Dt.setClearAlpha.apply(Dt,arguments)},this.clear=function(w=!0,D=!0,G=!0){let W=0;if(w){let N=!1;if(T!==null){let it=T.texture.format;N=it===Wl||it===Hl||it===Gl}if(N){let it=T.texture.type,ft=it===ai||it===Zi||it===rr||it===Rs||it===Bl||it===kl,vt=Dt.getClearColor(),_t=Dt.getClearAlpha(),It=vt.r,Ut=vt.g,wt=vt.b;ft?(d[0]=It,d[1]=Ut,d[2]=wt,d[3]=_t,I.clearBufferuiv(I.COLOR,0,d)):(m[0]=It,m[1]=Ut,m[2]=wt,m[3]=_t,I.clearBufferiv(I.COLOR,0,m))}else W|=I.COLOR_BUFFER_BIT}D&&(W|=I.DEPTH_BUFFER_BIT,I.clearDepth(this.capabilities.reverseDepthBuffer?0:1)),G&&(W|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),I.clear(W)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){e.removeEventListener("webglcontextlost",K,!1),e.removeEventListener("webglcontextrestored",ut,!1),e.removeEventListener("webglcontextcreationerror",pt,!1),mt.dispose(),Kt.dispose(),zt.dispose(),b.dispose(),k.dispose(),J.dispose(),fe.dispose(),U.dispose(),St.dispose(),X.dispose(),X.removeEventListener("sessionstart",qh),X.removeEventListener("sessionend",Yh),Fi.stop()};function K(w){w.preventDefault(),console.log("THREE.WebGLRenderer: Context Lost."),M=!0}function ut(){console.log("THREE.WebGLRenderer: Context Restored."),M=!1;let w=me.autoReset,D=gt.enabled,G=gt.autoUpdate,W=gt.needsUpdate,N=gt.type;dt(),me.autoReset=w,gt.enabled=D,gt.autoUpdate=G,gt.needsUpdate=W,gt.type=N}function pt(w){console.error("THREE.WebGLRenderer: A WebGL context could not be created. Reason: ",w.statusMessage)}function Jt(w){let D=w.target;D.removeEventListener("dispose",Jt),Ce(D)}function Ce(w){on(w),zt.remove(w)}function on(w){let D=zt.get(w).programs;D!==void 0&&(D.forEach(function(G){St.releaseProgram(G)}),w.isShaderMaterial&&St.releaseShaderCache(w))}this.renderBufferDirect=function(w,D,G,W,N,it){D===null&&(D=Ht);let ft=N.isMesh&&N.matrixWorld.determinant()<0,vt=rp(w,D,G,W,N);Lt.setMaterial(W,ft);let _t=G.index,It=1;if(W.wireframe===!0){if(_t=Q.getWireframeAttribute(G),_t===void 0)return;It=2}let Ut=G.drawRange,wt=G.attributes.position,le=Ut.start*It,ge=(Ut.start+Ut.count)*It;it!==null&&(le=Math.max(le,it.start*It),ge=Math.min(ge,(it.start+it.count)*It)),_t!==null?(le=Math.max(le,0),ge=Math.min(ge,_t.count)):wt!=null&&(le=Math.max(le,0),ge=Math.min(ge,wt.count));let Se=ge-le;if(Se<0||Se===1/0)return;fe.setup(N,W,vt,G,_t);let dn,se=xt;if(_t!==null&&(dn=j.get(_t),se=Zt,se.setIndex(dn)),N.isMesh)W.wireframe===!0?(Lt.setLineWidth(W.wireframeLinewidth*Gt()),se.setMode(I.LINES)):se.setMode(I.TRIANGLES);else if(N.isLine){let Tt=W.linewidth;Tt===void 0&&(Tt=1),Lt.setLineWidth(Tt*Gt()),N.isLineSegments?se.setMode(I.LINES):N.isLineLoop?se.setMode(I.LINE_LOOP):se.setMode(I.LINE_STRIP)}else N.isPoints?se.setMode(I.POINTS):N.isSprite&&se.setMode(I.TRIANGLES);if(N.isBatchedMesh)if(N._multiDrawInstances!==null)se.renderMultiDrawInstances(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount,N._multiDrawInstances);else if(Yt.get("WEBGL_multi_draw"))se.renderMultiDraw(N._multiDrawStarts,N._multiDrawCounts,N._multiDrawCount);else{let Tt=N._multiDrawStarts,ke=N._multiDrawCounts,re=N._multiDrawCount,Rn=_t?j.get(_t).bytesPerElement:1,ss=zt.get(W).currentProgram.getUniforms();for(let pn=0;pn<re;pn++)ss.setValue(I,"_gl_DrawID",pn),se.render(Tt[pn]/Rn,ke[pn])}else if(N.isInstancedMesh)se.renderInstances(le,Se,N.count);else if(G.isInstancedBufferGeometry){let Tt=G._maxInstanceCount!==void 0?G._maxInstanceCount:1/0,ke=Math.min(G.instanceCount,Tt);se.renderInstances(le,Se,ke)}else se.render(le,Se)};function te(w,D,G){w.transparent===!0&&w.side===cn&&w.forceSinglePass===!1?(w.side=Ge,w.needsUpdate=!0,Xr(w,D,G),w.side=Dn,w.needsUpdate=!0,Xr(w,D,G),w.side=cn):Xr(w,D,G)}this.compile=function(w,D,G=null){G===null&&(G=w),g=Kt.get(G),g.init(D),y.push(g),G.traverseVisible(function(N){N.isLight&&N.layers.test(D.layers)&&(g.pushLight(N),N.castShadow&&g.pushShadow(N))}),w!==G&&w.traverseVisible(function(N){N.isLight&&N.layers.test(D.layers)&&(g.pushLight(N),N.castShadow&&g.pushShadow(N))}),g.setupLights();let W=new Set;return w.traverse(function(N){if(!(N.isMesh||N.isPoints||N.isLine||N.isSprite))return;let it=N.material;if(it)if(Array.isArray(it))for(let ft=0;ft<it.length;ft++){let vt=it[ft];te(vt,G,N),W.add(vt)}else te(it,G,N),W.add(it)}),y.pop(),g=null,W},this.compileAsync=function(w,D,G=null){let W=this.compile(w,D,G);return new Promise(N=>{function it(){if(W.forEach(function(ft){zt.get(ft).currentProgram.isReady()&&W.delete(ft)}),W.size===0){N(w);return}setTimeout(it,10)}Yt.get("KHR_parallel_shader_compile")!==null?it():setTimeout(it,10)})};let an=null;function jn(w){an&&an(w)}function qh(){Fi.stop()}function Yh(){Fi.start()}let Fi=new Mf;Fi.setAnimationLoop(jn),typeof self!="undefined"&&Fi.setContext(self),this.setAnimationLoop=function(w){an=w,X.setAnimationLoop(w),w===null?Fi.stop():Fi.start()},X.addEventListener("sessionstart",qh),X.addEventListener("sessionend",Yh),this.render=function(w,D){if(D!==void 0&&D.isCamera!==!0){console.error("THREE.WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(M===!0)return;if(w.matrixWorldAutoUpdate===!0&&w.updateMatrixWorld(),D.parent===null&&D.matrixWorldAutoUpdate===!0&&D.updateMatrixWorld(),X.enabled===!0&&X.isPresenting===!0&&(X.cameraAutoUpdate===!0&&X.updateCamera(D),D=X.getCamera()),w.isScene===!0&&w.onBeforeRender(v,w,D,T),g=Kt.get(w,y.length),g.init(D),y.push(g),ht.multiplyMatrices(D.projectionMatrix,D.matrixWorldInverse),At.setFromProjectionMatrix(ht),$=this.localClippingEnabled,q=nt.init(this.clippingPlanes,$),x=mt.get(w,p.length),x.init(),p.push(x),X.enabled===!0&&X.isPresenting===!0){let it=v.xr.getDepthSensingMesh();it!==null&&Ra(it,D,-1/0,v.sortObjects)}Ra(w,D,0,v.sortObjects),x.finish(),v.sortObjects===!0&&x.sort(V,tt),qt=X.enabled===!1||X.isPresenting===!1||X.hasDepthSensing()===!1,qt&&Dt.addToRenderList(x,w),this.info.render.frame++,q===!0&&nt.beginShadows();let G=g.state.shadowsArray;gt.render(G,w,D),q===!0&&nt.endShadows(),this.info.autoReset===!0&&this.info.reset();let W=x.opaque,N=x.transmissive;if(g.setupLights(),D.isArrayCamera){let it=D.cameras;if(N.length>0)for(let ft=0,vt=it.length;ft<vt;ft++){let _t=it[ft];Jh(W,N,w,_t)}qt&&Dt.render(w);for(let ft=0,vt=it.length;ft<vt;ft++){let _t=it[ft];Zh(x,w,_t,_t.viewport)}}else N.length>0&&Jh(W,N,w,D),qt&&Dt.render(w),Zh(x,w,D);T!==null&&(C.updateMultisampleRenderTarget(T),C.updateRenderTargetMipmap(T)),w.isScene===!0&&w.onAfterRender(v,w,D),fe.resetDefaultState(),P=-1,z=null,y.pop(),y.length>0?(g=y[y.length-1],q===!0&&nt.setGlobalState(v.clippingPlanes,g.state.camera)):g=null,p.pop(),p.length>0?x=p[p.length-1]:x=null};function Ra(w,D,G,W){if(w.visible===!1)return;if(w.layers.test(D.layers)){if(w.isGroup)G=w.renderOrder;else if(w.isLOD)w.autoUpdate===!0&&w.update(D);else if(w.isLight)g.pushLight(w),w.castShadow&&g.pushShadow(w);else if(w.isSprite){if(!w.frustumCulled||At.intersectsSprite(w)){W&&Et.setFromMatrixPosition(w.matrixWorld).applyMatrix4(ht);let ft=J.update(w),vt=w.material;vt.visible&&x.push(w,ft,vt,G,Et.z,null)}}else if((w.isMesh||w.isLine||w.isPoints)&&(!w.frustumCulled||At.intersectsObject(w))){let ft=J.update(w),vt=w.material;if(W&&(w.boundingSphere!==void 0?(w.boundingSphere===null&&w.computeBoundingSphere(),Et.copy(w.boundingSphere.center)):(ft.boundingSphere===null&&ft.computeBoundingSphere(),Et.copy(ft.boundingSphere.center)),Et.applyMatrix4(w.matrixWorld).applyMatrix4(ht)),Array.isArray(vt)){let _t=ft.groups;for(let It=0,Ut=_t.length;It<Ut;It++){let wt=_t[It],le=vt[wt.materialIndex];le&&le.visible&&x.push(w,ft,le,G,Et.z,wt)}}else vt.visible&&x.push(w,ft,vt,G,Et.z,null)}}let it=w.children;for(let ft=0,vt=it.length;ft<vt;ft++)Ra(it[ft],D,G,W)}function Zh(w,D,G,W){let N=w.opaque,it=w.transmissive,ft=w.transparent;g.setupLightsView(G),q===!0&&nt.setGlobalState(v.clippingPlanes,G),W&&Lt.viewport(_.copy(W)),N.length>0&&Wr(N,D,G),it.length>0&&Wr(it,D,G),ft.length>0&&Wr(ft,D,G),Lt.buffers.depth.setTest(!0),Lt.buffers.depth.setMask(!0),Lt.buffers.color.setMask(!0),Lt.setPolygonOffset(!1)}function Jh(w,D,G,W){if((G.isScene===!0?G.overrideMaterial:null)!==null)return;g.state.transmissionRenderTarget[W.id]===void 0&&(g.state.transmissionRenderTarget[W.id]=new ci(1,1,{generateMipmaps:!0,type:Yt.has("EXT_color_buffer_half_float")||Yt.has("EXT_color_buffer_float")?br:ai,minFilter:Si,samples:4,stencilBuffer:r,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:oe.workingColorSpace}));let it=g.state.transmissionRenderTarget[W.id],ft=W.viewport||_;it.setSize(ft.z,ft.w);let vt=v.getRenderTarget();v.setRenderTarget(it),v.getClearColor(B),H=v.getClearAlpha(),H<1&&v.setClearColor(16777215,.5),v.clear(),qt&&Dt.render(G);let _t=v.toneMapping;v.toneMapping=Ti;let It=W.viewport;if(W.viewport!==void 0&&(W.viewport=void 0),g.setupLightsView(W),q===!0&&nt.setGlobalState(v.clippingPlanes,W),Wr(w,G,W),C.updateMultisampleRenderTarget(it),C.updateRenderTargetMipmap(it),Yt.has("WEBGL_multisampled_render_to_texture")===!1){let Ut=!1;for(let wt=0,le=D.length;wt<le;wt++){let ge=D[wt],Se=ge.object,dn=ge.geometry,se=ge.material,Tt=ge.group;if(se.side===cn&&Se.layers.test(W.layers)){let ke=se.side;se.side=Ge,se.needsUpdate=!0,$h(Se,G,W,dn,se,Tt),se.side=ke,se.needsUpdate=!0,Ut=!0}}Ut===!0&&(C.updateMultisampleRenderTarget(it),C.updateRenderTargetMipmap(it))}v.setRenderTarget(vt),v.setClearColor(B,H),It!==void 0&&(W.viewport=It),v.toneMapping=_t}function Wr(w,D,G){let W=D.isScene===!0?D.overrideMaterial:null;for(let N=0,it=w.length;N<it;N++){let ft=w[N],vt=ft.object,_t=ft.geometry,It=W===null?ft.material:W,Ut=ft.group;vt.layers.test(G.layers)&&$h(vt,D,G,_t,It,Ut)}}function $h(w,D,G,W,N,it){w.onBeforeRender(v,D,G,W,N,it),w.modelViewMatrix.multiplyMatrices(G.matrixWorldInverse,w.matrixWorld),w.normalMatrix.getNormalMatrix(w.modelViewMatrix),N.onBeforeRender(v,D,G,W,w,it),N.transparent===!0&&N.side===cn&&N.forceSinglePass===!1?(N.side=Ge,N.needsUpdate=!0,v.renderBufferDirect(G,D,W,N,w,it),N.side=Dn,N.needsUpdate=!0,v.renderBufferDirect(G,D,W,N,w,it),N.side=cn):v.renderBufferDirect(G,D,W,N,w,it),w.onAfterRender(v,D,G,W,N,it)}function Xr(w,D,G){D.isScene!==!0&&(D=Ht);let W=zt.get(w),N=g.state.lights,it=g.state.shadowsArray,ft=N.state.version,vt=St.getParameters(w,N.state,it,D,G),_t=St.getProgramCacheKey(vt),It=W.programs;W.environment=w.isMeshStandardMaterial?D.environment:null,W.fog=D.fog,W.envMap=(w.isMeshStandardMaterial?k:b).get(w.envMap||W.environment),W.envMapRotation=W.environment!==null&&w.envMap===null?D.environmentRotation:w.envMapRotation,It===void 0&&(w.addEventListener("dispose",Jt),It=new Map,W.programs=It);let Ut=It.get(_t);if(Ut!==void 0){if(W.currentProgram===Ut&&W.lightsStateVersion===ft)return Kh(w,vt),Ut}else vt.uniforms=St.getUniforms(w),w.onBeforeCompile(vt,v),Ut=St.acquireProgram(vt,_t),It.set(_t,Ut),W.uniforms=vt.uniforms;let wt=W.uniforms;return(!w.isShaderMaterial&&!w.isRawShaderMaterial||w.clipping===!0)&&(wt.clippingPlanes=nt.uniform),Kh(w,vt),W.needsLights=ap(w),W.lightsStateVersion=ft,W.needsLights&&(wt.ambientLightColor.value=N.state.ambient,wt.lightProbe.value=N.state.probe,wt.directionalLights.value=N.state.directional,wt.directionalLightShadows.value=N.state.directionalShadow,wt.spotLights.value=N.state.spot,wt.spotLightShadows.value=N.state.spotShadow,wt.rectAreaLights.value=N.state.rectArea,wt.ltc_1.value=N.state.rectAreaLTC1,wt.ltc_2.value=N.state.rectAreaLTC2,wt.pointLights.value=N.state.point,wt.pointLightShadows.value=N.state.pointShadow,wt.hemisphereLights.value=N.state.hemi,wt.directionalShadowMap.value=N.state.directionalShadowMap,wt.directionalShadowMatrix.value=N.state.directionalShadowMatrix,wt.spotShadowMap.value=N.state.spotShadowMap,wt.spotLightMatrix.value=N.state.spotLightMatrix,wt.spotLightMap.value=N.state.spotLightMap,wt.pointShadowMap.value=N.state.pointShadowMap,wt.pointShadowMatrix.value=N.state.pointShadowMatrix),W.currentProgram=Ut,W.uniformsList=null,Ut}function jh(w){if(w.uniformsList===null){let D=w.currentProgram.getUniforms();w.uniformsList=Ts.seqWithValue(D.seq,w.uniforms)}return w.uniformsList}function Kh(w,D){let G=zt.get(w);G.outputColorSpace=D.outputColorSpace,G.batching=D.batching,G.batchingColor=D.batchingColor,G.instancing=D.instancing,G.instancingColor=D.instancingColor,G.instancingMorph=D.instancingMorph,G.skinning=D.skinning,G.morphTargets=D.morphTargets,G.morphNormals=D.morphNormals,G.morphColors=D.morphColors,G.morphTargetsCount=D.morphTargetsCount,G.numClippingPlanes=D.numClippingPlanes,G.numIntersection=D.numClipIntersection,G.vertexAlphas=D.vertexAlphas,G.vertexTangents=D.vertexTangents,G.toneMapping=D.toneMapping}function rp(w,D,G,W,N){D.isScene!==!0&&(D=Ht),C.resetTextureUnits();let it=D.fog,ft=W.isMeshStandardMaterial?D.environment:null,vt=T===null?v.outputColorSpace:T.isXRRenderTarget===!0?T.texture.colorSpace:Pi,_t=(W.isMeshStandardMaterial?k:b).get(W.envMap||ft),It=W.vertexColors===!0&&!!G.attributes.color&&G.attributes.color.itemSize===4,Ut=!!G.attributes.tangent&&(!!W.normalMap||W.anisotropy>0),wt=!!G.morphAttributes.position,le=!!G.morphAttributes.normal,ge=!!G.morphAttributes.color,Se=Ti;W.toneMapped&&(T===null||T.isXRRenderTarget===!0)&&(Se=v.toneMapping);let dn=G.morphAttributes.position||G.morphAttributes.normal||G.morphAttributes.color,se=dn!==void 0?dn.length:0,Tt=zt.get(W),ke=g.state.lights;if(q===!0&&($===!0||w!==z)){let wn=w===z&&W.id===P;nt.setState(W,w,wn)}let re=!1;W.version===Tt.__version?(Tt.needsLights&&Tt.lightsStateVersion!==ke.state.version||Tt.outputColorSpace!==vt||N.isBatchedMesh&&Tt.batching===!1||!N.isBatchedMesh&&Tt.batching===!0||N.isBatchedMesh&&Tt.batchingColor===!0&&N.colorTexture===null||N.isBatchedMesh&&Tt.batchingColor===!1&&N.colorTexture!==null||N.isInstancedMesh&&Tt.instancing===!1||!N.isInstancedMesh&&Tt.instancing===!0||N.isSkinnedMesh&&Tt.skinning===!1||!N.isSkinnedMesh&&Tt.skinning===!0||N.isInstancedMesh&&Tt.instancingColor===!0&&N.instanceColor===null||N.isInstancedMesh&&Tt.instancingColor===!1&&N.instanceColor!==null||N.isInstancedMesh&&Tt.instancingMorph===!0&&N.morphTexture===null||N.isInstancedMesh&&Tt.instancingMorph===!1&&N.morphTexture!==null||Tt.envMap!==_t||W.fog===!0&&Tt.fog!==it||Tt.numClippingPlanes!==void 0&&(Tt.numClippingPlanes!==nt.numPlanes||Tt.numIntersection!==nt.numIntersection)||Tt.vertexAlphas!==It||Tt.vertexTangents!==Ut||Tt.morphTargets!==wt||Tt.morphNormals!==le||Tt.morphColors!==ge||Tt.toneMapping!==Se||Tt.morphTargetsCount!==se)&&(re=!0):(re=!0,Tt.__version=W.version);let Rn=Tt.currentProgram;re===!0&&(Rn=Xr(W,D,N));let ss=!1,pn=!1,Pa=!1,Te=Rn.getUniforms(),mi=Tt.uniforms;if(Lt.useProgram(Rn.program)&&(ss=!0,pn=!0,Pa=!0),W.id!==P&&(P=W.id,pn=!0),ss||z!==w){jt.reverseDepthBuffer?(lt.copy(w.projectionMatrix),m0(lt),g0(lt),Te.setValue(I,"projectionMatrix",lt)):Te.setValue(I,"projectionMatrix",w.projectionMatrix),Te.setValue(I,"viewMatrix",w.matrixWorldInverse);let wn=Te.map.cameraPosition;wn!==void 0&&wn.setValue(I,Ct.setFromMatrixPosition(w.matrixWorld)),jt.logarithmicDepthBuffer&&Te.setValue(I,"logDepthBufFC",2/(Math.log(w.far+1)/Math.LN2)),(W.isMeshPhongMaterial||W.isMeshToonMaterial||W.isMeshLambertMaterial||W.isMeshBasicMaterial||W.isMeshStandardMaterial||W.isShaderMaterial)&&Te.setValue(I,"isOrthographic",w.isOrthographicCamera===!0),z!==w&&(z=w,pn=!0,Pa=!0)}if(N.isSkinnedMesh){Te.setOptional(I,N,"bindMatrix"),Te.setOptional(I,N,"bindMatrixInverse");let wn=N.skeleton;wn&&(wn.boneTexture===null&&wn.computeBoneTexture(),Te.setValue(I,"boneTexture",wn.boneTexture,C))}N.isBatchedMesh&&(Te.setOptional(I,N,"batchingTexture"),Te.setValue(I,"batchingTexture",N._matricesTexture,C),Te.setOptional(I,N,"batchingIdTexture"),Te.setValue(I,"batchingIdTexture",N._indirectTexture,C),Te.setOptional(I,N,"batchingColorTexture"),N._colorsTexture!==null&&Te.setValue(I,"batchingColorTexture",N._colorsTexture,C));let Ia=G.morphAttributes;if((Ia.position!==void 0||Ia.normal!==void 0||Ia.color!==void 0)&&Nt.update(N,G,Rn),(pn||Tt.receiveShadow!==N.receiveShadow)&&(Tt.receiveShadow=N.receiveShadow,Te.setValue(I,"receiveShadow",N.receiveShadow)),W.isMeshGouraudMaterial&&W.envMap!==null&&(mi.envMap.value=_t,mi.flipEnvMap.value=_t.isCubeTexture&&_t.isRenderTargetTexture===!1?-1:1),W.isMeshStandardMaterial&&W.envMap===null&&D.environment!==null&&(mi.envMapIntensity.value=D.environmentIntensity),pn&&(Te.setValue(I,"toneMappingExposure",v.toneMappingExposure),Tt.needsLights&&op(mi,Pa),it&&W.fog===!0&&at.refreshFogUniforms(mi,it),at.refreshMaterialUniforms(mi,W,Y,O,g.state.transmissionRenderTarget[w.id]),Ts.upload(I,jh(Tt),mi,C)),W.isShaderMaterial&&W.uniformsNeedUpdate===!0&&(Ts.upload(I,jh(Tt),mi,C),W.uniformsNeedUpdate=!1),W.isSpriteMaterial&&Te.setValue(I,"center",N.center),Te.setValue(I,"modelViewMatrix",N.modelViewMatrix),Te.setValue(I,"normalMatrix",N.normalMatrix),Te.setValue(I,"modelMatrix",N.matrixWorld),W.isShaderMaterial||W.isRawShaderMaterial){let wn=W.uniformsGroups;for(let Ua=0,cp=wn.length;Ua<cp;Ua++){let Qh=wn[Ua];U.update(Qh,Rn),U.bind(Qh,Rn)}}return Rn}function op(w,D){w.ambientLightColor.needsUpdate=D,w.lightProbe.needsUpdate=D,w.directionalLights.needsUpdate=D,w.directionalLightShadows.needsUpdate=D,w.pointLights.needsUpdate=D,w.pointLightShadows.needsUpdate=D,w.spotLights.needsUpdate=D,w.spotLightShadows.needsUpdate=D,w.rectAreaLights.needsUpdate=D,w.hemisphereLights.needsUpdate=D}function ap(w){return w.isMeshLambertMaterial||w.isMeshToonMaterial||w.isMeshPhongMaterial||w.isMeshStandardMaterial||w.isShadowMaterial||w.isShaderMaterial&&w.lights===!0}this.getActiveCubeFace=function(){return R},this.getActiveMipmapLevel=function(){return A},this.getRenderTarget=function(){return T},this.setRenderTargetTextures=function(w,D,G){zt.get(w.texture).__webglTexture=D,zt.get(w.depthTexture).__webglTexture=G;let W=zt.get(w);W.__hasExternalTextures=!0,W.__autoAllocateDepthBuffer=G===void 0,W.__autoAllocateDepthBuffer||Yt.has("WEBGL_multisampled_render_to_texture")===!0&&(console.warn("THREE.WebGLRenderer: Render-to-texture extension was disabled because an external texture was provided"),W.__useRenderToTexture=!1)},this.setRenderTargetFramebuffer=function(w,D){let G=zt.get(w);G.__webglFramebuffer=D,G.__useDefaultFramebuffer=D===void 0},this.setRenderTarget=function(w,D=0,G=0){T=w,R=D,A=G;let W=!0,N=null,it=!1,ft=!1;if(w){let _t=zt.get(w);if(_t.__useDefaultFramebuffer!==void 0)Lt.bindFramebuffer(I.FRAMEBUFFER,null),W=!1;else if(_t.__webglFramebuffer===void 0)C.setupRenderTarget(w);else if(_t.__hasExternalTextures)C.rebindTextures(w,zt.get(w.texture).__webglTexture,zt.get(w.depthTexture).__webglTexture);else if(w.depthBuffer){let wt=w.depthTexture;if(_t.__boundDepthTexture!==wt){if(wt!==null&&zt.has(wt)&&(w.width!==wt.image.width||w.height!==wt.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");C.setupDepthRenderbuffer(w)}}let It=w.texture;(It.isData3DTexture||It.isDataArrayTexture||It.isCompressedArrayTexture)&&(ft=!0);let Ut=zt.get(w).__webglFramebuffer;w.isWebGLCubeRenderTarget?(Array.isArray(Ut[D])?N=Ut[D][G]:N=Ut[D],it=!0):w.samples>0&&C.useMultisampledRTT(w)===!1?N=zt.get(w).__webglMultisampledFramebuffer:Array.isArray(Ut)?N=Ut[G]:N=Ut,_.copy(w.viewport),S.copy(w.scissor),F=w.scissorTest}else _.copy(ot).multiplyScalar(Y).floor(),S.copy(st).multiplyScalar(Y).floor(),F=Ft;if(Lt.bindFramebuffer(I.FRAMEBUFFER,N)&&W&&Lt.drawBuffers(w,N),Lt.viewport(_),Lt.scissor(S),Lt.setScissorTest(F),it){let _t=zt.get(w.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+D,_t.__webglTexture,G)}else if(ft){let _t=zt.get(w.texture),It=D||0;I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,_t.__webglTexture,G||0,It)}P=-1},this.readRenderTargetPixels=function(w,D,G,W,N,it,ft){if(!(w&&w.isWebGLRenderTarget)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let vt=zt.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&ft!==void 0&&(vt=vt[ft]),vt){Lt.bindFramebuffer(I.FRAMEBUFFER,vt);try{let _t=w.texture,It=_t.format,Ut=_t.type;if(!jt.textureFormatReadable(It)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!jt.textureTypeReadable(Ut)){console.error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}D>=0&&D<=w.width-W&&G>=0&&G<=w.height-N&&I.readPixels(D,G,W,N,Bt.convert(It),Bt.convert(Ut),it)}finally{let _t=T!==null?zt.get(T).__webglFramebuffer:null;Lt.bindFramebuffer(I.FRAMEBUFFER,_t)}}},this.readRenderTargetPixelsAsync=async function(w,D,G,W,N,it,ft){if(!(w&&w.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let vt=zt.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&ft!==void 0&&(vt=vt[ft]),vt){let _t=w.texture,It=_t.format,Ut=_t.type;if(!jt.textureFormatReadable(It))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!jt.textureTypeReadable(Ut))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");if(D>=0&&D<=w.width-W&&G>=0&&G<=w.height-N){Lt.bindFramebuffer(I.FRAMEBUFFER,vt);let wt=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,wt),I.bufferData(I.PIXEL_PACK_BUFFER,it.byteLength,I.STREAM_READ),I.readPixels(D,G,W,N,Bt.convert(It),Bt.convert(Ut),0);let le=T!==null?zt.get(T).__webglFramebuffer:null;Lt.bindFramebuffer(I.FRAMEBUFFER,le);let ge=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await p0(I,ge,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,wt),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,it),I.deleteBuffer(wt),I.deleteSync(ge),it}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")}},this.copyFramebufferToTexture=function(w,D=null,G=0){w.isTexture!==!0&&(wo("WebGLRenderer: copyFramebufferToTexture function signature has changed."),D=arguments[0]||null,w=arguments[1]);let W=Math.pow(2,-G),N=Math.floor(w.image.width*W),it=Math.floor(w.image.height*W),ft=D!==null?D.x:0,vt=D!==null?D.y:0;C.setTexture2D(w,0),I.copyTexSubImage2D(I.TEXTURE_2D,G,0,0,ft,vt,N,it),Lt.unbindTexture()},this.copyTextureToTexture=function(w,D,G=null,W=null,N=0){w.isTexture!==!0&&(wo("WebGLRenderer: copyTextureToTexture function signature has changed."),W=arguments[0]||null,w=arguments[1],D=arguments[2],N=arguments[3]||0,G=null);let it,ft,vt,_t,It,Ut;G!==null?(it=G.max.x-G.min.x,ft=G.max.y-G.min.y,vt=G.min.x,_t=G.min.y):(it=w.image.width,ft=w.image.height,vt=0,_t=0),W!==null?(It=W.x,Ut=W.y):(It=0,Ut=0);let wt=Bt.convert(D.format),le=Bt.convert(D.type);C.setTexture2D(D,0),I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,D.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,D.unpackAlignment);let ge=I.getParameter(I.UNPACK_ROW_LENGTH),Se=I.getParameter(I.UNPACK_IMAGE_HEIGHT),dn=I.getParameter(I.UNPACK_SKIP_PIXELS),se=I.getParameter(I.UNPACK_SKIP_ROWS),Tt=I.getParameter(I.UNPACK_SKIP_IMAGES),ke=w.isCompressedTexture?w.mipmaps[N]:w.image;I.pixelStorei(I.UNPACK_ROW_LENGTH,ke.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,ke.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,vt),I.pixelStorei(I.UNPACK_SKIP_ROWS,_t),w.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,N,It,Ut,it,ft,wt,le,ke.data):w.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,N,It,Ut,ke.width,ke.height,wt,ke.data):I.texSubImage2D(I.TEXTURE_2D,N,It,Ut,it,ft,wt,le,ke),I.pixelStorei(I.UNPACK_ROW_LENGTH,ge),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,Se),I.pixelStorei(I.UNPACK_SKIP_PIXELS,dn),I.pixelStorei(I.UNPACK_SKIP_ROWS,se),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Tt),N===0&&D.generateMipmaps&&I.generateMipmap(I.TEXTURE_2D),Lt.unbindTexture()},this.copyTextureToTexture3D=function(w,D,G=null,W=null,N=0){w.isTexture!==!0&&(wo("WebGLRenderer: copyTextureToTexture3D function signature has changed."),G=arguments[0]||null,W=arguments[1]||null,w=arguments[2],D=arguments[3],N=arguments[4]||0);let it,ft,vt,_t,It,Ut,wt,le,ge,Se=w.isCompressedTexture?w.mipmaps[N]:w.image;G!==null?(it=G.max.x-G.min.x,ft=G.max.y-G.min.y,vt=G.max.z-G.min.z,_t=G.min.x,It=G.min.y,Ut=G.min.z):(it=Se.width,ft=Se.height,vt=Se.depth,_t=0,It=0,Ut=0),W!==null?(wt=W.x,le=W.y,ge=W.z):(wt=0,le=0,ge=0);let dn=Bt.convert(D.format),se=Bt.convert(D.type),Tt;if(D.isData3DTexture)C.setTexture3D(D,0),Tt=I.TEXTURE_3D;else if(D.isDataArrayTexture||D.isCompressedArrayTexture)C.setTexture2DArray(D,0),Tt=I.TEXTURE_2D_ARRAY;else{console.warn("THREE.WebGLRenderer.copyTextureToTexture3D: only supports THREE.DataTexture3D and THREE.DataTexture2DArray.");return}I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,D.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,D.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,D.unpackAlignment);let ke=I.getParameter(I.UNPACK_ROW_LENGTH),re=I.getParameter(I.UNPACK_IMAGE_HEIGHT),Rn=I.getParameter(I.UNPACK_SKIP_PIXELS),ss=I.getParameter(I.UNPACK_SKIP_ROWS),pn=I.getParameter(I.UNPACK_SKIP_IMAGES);I.pixelStorei(I.UNPACK_ROW_LENGTH,Se.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,Se.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,_t),I.pixelStorei(I.UNPACK_SKIP_ROWS,It),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Ut),w.isDataTexture||w.isData3DTexture?I.texSubImage3D(Tt,N,wt,le,ge,it,ft,vt,dn,se,Se.data):D.isCompressedArrayTexture?I.compressedTexSubImage3D(Tt,N,wt,le,ge,it,ft,vt,dn,Se.data):I.texSubImage3D(Tt,N,wt,le,ge,it,ft,vt,dn,se,Se),I.pixelStorei(I.UNPACK_ROW_LENGTH,ke),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,re),I.pixelStorei(I.UNPACK_SKIP_PIXELS,Rn),I.pixelStorei(I.UNPACK_SKIP_ROWS,ss),I.pixelStorei(I.UNPACK_SKIP_IMAGES,pn),N===0&&D.generateMipmaps&&I.generateMipmap(Tt),Lt.unbindTexture()},this.initRenderTarget=function(w){zt.get(w).__webglFramebuffer===void 0&&C.setupRenderTarget(w)},this.initTexture=function(w){w.isCubeTexture?C.setTextureCube(w,0):w.isData3DTexture?C.setTexture3D(w,0):w.isDataArrayTexture||w.isCompressedArrayTexture?C.setTexture2DArray(w,0):C.setTexture2D(w,0),Lt.unbindTexture()},this.resetState=function(){R=0,A=0,T=null,Lt.reset(),fe.reset()},typeof __THREE_DEVTOOLS__!="undefined"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return oi}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(t){this._outputColorSpace=t;let e=this.getContext();e.drawingBufferColorSpace=t===ql?"display-p3":"srgb",e.unpackColorSpace=oe.workingColorSpace===$o?"display-p3":"srgb"}},lr=class i{constructor(t,e=25e-5){this.isFogExp2=!0,this.name="",this.color=new Rt(t),this.density=e}clone(){return new i(this.color,this.density)}toJSON(){return{type:"FogExp2",name:this.name,color:this.color.getHex(),density:this.density}}};var hr=class extends ye{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new un,this.environmentIntensity=1,this.environmentRotation=new un,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__!="undefined"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(t,e){return super.copy(t,e),t.background!==null&&(this.background=t.background.clone()),t.environment!==null&&(this.environment=t.environment.clone()),t.fog!==null&&(this.fog=t.fog.clone()),this.backgroundBlurriness=t.backgroundBlurriness,this.backgroundIntensity=t.backgroundIntensity,this.backgroundRotation.copy(t.backgroundRotation),this.environmentIntensity=t.environmentIntensity,this.environmentRotation.copy(t.environmentRotation),t.overrideMaterial!==null&&(this.overrideMaterial=t.overrideMaterial.clone()),this.matrixAutoUpdate=t.matrixAutoUpdate,this}toJSON(t){let e=super.toJSON(t);return this.fog!==null&&(e.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(e.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(e.object.backgroundIntensity=this.backgroundIntensity),e.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(e.object.environmentIntensity=this.environmentIntensity),e.object.environmentRotation=this.environmentRotation.toArray(),e}};var Ei=class extends sn{constructor(t=null,e=1,n=1,s,r,o,a,c,l=hn,h=hn,u,f){super(null,o,a,c,l,h,s,r,u,f),this.isDataTexture=!0,this.image={data:t,width:e,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}};var ur=class extends Ot{constructor(t,e,n,s=1){super(t,e,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=s}copy(t){return super.copy(t),this.meshPerAttribute=t.meshPerAttribute,this}toJSON(){let t=super.toJSON();return t.meshPerAttribute=this.meshPerAttribute,t.isInstancedBufferAttribute=!0,t}},ys=new Xt,ju=new Xt,po=[],Ku=new Oe,u1=new Xt,$s=new de,js=new Pe,Ze=class extends de{constructor(t,e,n){super(t,e),this.isInstancedMesh=!0,this.instanceMatrix=new ur(new Float32Array(n*16),16),this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let s=0;s<n;s++)this.setMatrixAt(s,u1)}computeBoundingBox(){let t=this.geometry,e=this.count;this.boundingBox===null&&(this.boundingBox=new Oe),t.boundingBox===null&&t.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,ys),Ku.copy(t.boundingBox).applyMatrix4(ys),this.boundingBox.union(Ku)}computeBoundingSphere(){let t=this.geometry,e=this.count;this.boundingSphere===null&&(this.boundingSphere=new Pe),t.boundingSphere===null&&t.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<e;n++)this.getMatrixAt(n,ys),js.copy(t.boundingSphere).applyMatrix4(ys),this.boundingSphere.union(js)}copy(t,e){return super.copy(t,e),this.instanceMatrix.copy(t.instanceMatrix),t.morphTexture!==null&&(this.morphTexture=t.morphTexture.clone()),t.instanceColor!==null&&(this.instanceColor=t.instanceColor.clone()),this.count=t.count,t.boundingBox!==null&&(this.boundingBox=t.boundingBox.clone()),t.boundingSphere!==null&&(this.boundingSphere=t.boundingSphere.clone()),this}getColorAt(t,e){e.fromArray(this.instanceColor.array,t*3)}getMatrixAt(t,e){e.fromArray(this.instanceMatrix.array,t*16)}getMorphAt(t,e){let n=e.morphTargetInfluences,s=this.morphTexture.source.data.data,r=n.length+1,o=t*r+1;for(let a=0;a<n.length;a++)n[a]=s[o+a]}raycast(t,e){let n=this.matrixWorld,s=this.count;if($s.geometry=this.geometry,$s.material=this.material,$s.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),js.copy(this.boundingSphere),js.applyMatrix4(n),t.ray.intersectsSphere(js)!==!1))for(let r=0;r<s;r++){this.getMatrixAt(r,ys),ju.multiplyMatrices(n,ys),$s.matrixWorld=ju,$s.raycast(t,po);for(let o=0,a=po.length;o<a;o++){let c=po[o];c.instanceId=r,c.object=this,e.push(c)}po.length=0}}setColorAt(t,e){this.instanceColor===null&&(this.instanceColor=new ur(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),e.toArray(this.instanceColor.array,t*3)}setMatrixAt(t,e){e.toArray(this.instanceMatrix.array,t*16)}setMorphAt(t,e){let n=e.morphTargetInfluences,s=n.length+1;this.morphTexture===null&&(this.morphTexture=new Ei(new Float32Array(s*this.count),s,this.count,Vl,Gn));let r=this.morphTexture.source.data.data,o=0;for(let l=0;l<n.length;l++)o+=n[l];let a=this.geometry.morphTargetsRelative?1:1-o,c=s*t;r[c]=a,r.set(n,c+1)}updateMorphTargets(){}dispose(){return this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null),this}};var Us=class extends Hn{constructor(t){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new Rt(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.alphaMap=t.alphaMap,this.size=t.size,this.sizeAttenuation=t.sizeAttenuation,this.fog=t.fog,this}},Qu=new Xt,pl=new Uo,mo=new Pe,go=new E,Nn=class extends ye{constructor(t=new ae,e=new Us){super(),this.isPoints=!0,this.type="Points",this.geometry=t,this.material=e,this.updateMorphTargets()}copy(t,e){return super.copy(t,e),this.material=Array.isArray(t.material)?t.material.slice():t.material,this.geometry=t.geometry,this}raycast(t,e){let n=this.geometry,s=this.matrixWorld,r=t.params.Points.threshold,o=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),mo.copy(n.boundingSphere),mo.applyMatrix4(s),mo.radius+=r,t.ray.intersectsSphere(mo)===!1)return;Qu.copy(s).invert(),pl.copy(t.ray).applyMatrix4(Qu);let a=r/((this.scale.x+this.scale.y+this.scale.z)/3),c=a*a,l=n.index,u=n.attributes.position;if(l!==null){let f=Math.max(0,o.start),d=Math.min(l.count,o.start+o.count);for(let m=f,x=d;m<x;m++){let g=l.getX(m);go.fromBufferAttribute(u,g),tf(go,g,c,s,t,e,this)}}else{let f=Math.max(0,o.start),d=Math.min(u.count,o.start+o.count);for(let m=f,x=d;m<x;m++)go.fromBufferAttribute(u,m),tf(go,m,c,s,t,e,this)}}updateMorphTargets(){let e=this.geometry.morphAttributes,n=Object.keys(e);if(n.length>0){let s=e[n[0]];if(s!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let r=0,o=s.length;r<o;r++){let a=s[r].name||String(r);this.morphTargetInfluences.push(0),this.morphTargetDictionary[a]=r}}}}};function tf(i,t,e,n,s,r,o){let a=pl.distanceSqToPoint(i);if(a<e){let c=new E;pl.closestPointToPoint(i,c),c.applyMatrix4(n);let l=s.ray.origin.distanceTo(c);if(l<s.near||l>s.far)return;r.push({distance:l,distanceToRay:Math.sqrt(a),point:c,index:t,face:null,faceIndex:null,barycoord:null,object:o})}}var ml=class extends sn{constructor(t,e,n,s,r,o,a,c,l){super(t,e,n,s,r,o,a,c,l),this.isCanvasTexture=!0,this.needsUpdate=!0}},Fn=class{constructor(){this.type="Curve",this.arcLengthDivisions=200}getPoint(){return console.warn("THREE.Curve: .getPoint() not implemented."),null}getPointAt(t,e){let n=this.getUtoTmapping(t);return this.getPoint(n,e)}getPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPoint(n/t));return e}getSpacedPoints(t=5){let e=[];for(let n=0;n<=t;n++)e.push(this.getPointAt(n/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],n,s=this.getPoint(0),r=0;e.push(0);for(let o=1;o<=t;o++)n=this.getPoint(o/t),r+=n.distanceTo(s),e.push(r),s=n;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e){let n=this.getLengths(),s=0,r=n.length,o;e?o=e:o=t*n[r-1];let a=0,c=r-1,l;for(;a<=c;)if(s=Math.floor(a+(c-a)/2),l=n[s]-o,l<0)a=s+1;else if(l>0)c=s-1;else{c=s;break}if(s=c,n[s]===o)return s/(r-1);let h=n[s],f=n[s+1]-h,d=(o-h)/f;return(s+d)/(r-1)}getTangent(t,e){let s=t-1e-4,r=t+1e-4;s<0&&(s=0),r>1&&(r=1);let o=this.getPoint(s),a=this.getPoint(r),c=e||(o.isVector2?new Mt:new E);return c.copy(a).sub(o).normalize(),c}getTangentAt(t,e){let n=this.getUtoTmapping(t);return this.getTangent(n,e)}computeFrenetFrames(t,e){let n=new E,s=[],r=[],o=[],a=new E,c=new Xt;for(let d=0;d<=t;d++){let m=d/t;s[d]=this.getTangentAt(m,new E)}r[0]=new E,o[0]=new E;let l=Number.MAX_VALUE,h=Math.abs(s[0].x),u=Math.abs(s[0].y),f=Math.abs(s[0].z);h<=l&&(l=h,n.set(1,0,0)),u<=l&&(l=u,n.set(0,1,0)),f<=l&&n.set(0,0,1),a.crossVectors(s[0],n).normalize(),r[0].crossVectors(s[0],a),o[0].crossVectors(s[0],r[0]);for(let d=1;d<=t;d++){if(r[d]=r[d-1].clone(),o[d]=o[d-1].clone(),a.crossVectors(s[d-1],s[d]),a.length()>Number.EPSILON){a.normalize();let m=Math.acos(Ve(s[d-1].dot(s[d]),-1,1));r[d].applyMatrix4(c.makeRotationAxis(a,m))}o[d].crossVectors(s[d],r[d])}if(e===!0){let d=Math.acos(Ve(r[0].dot(r[t]),-1,1));d/=t,s[0].dot(a.crossVectors(r[0],r[t]))>0&&(d=-d);for(let m=1;m<=t;m++)r[m].applyMatrix4(c.makeRotationAxis(s[m],d*m)),o[m].crossVectors(s[m],r[m])}return{tangents:s,normals:r,binormals:o}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}toJSON(){let t={metadata:{version:4.6,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this}},Vo=class extends Fn{constructor(t=0,e=0,n=1,s=1,r=0,o=Math.PI*2,a=!1,c=0){super(),this.isEllipseCurve=!0,this.type="EllipseCurve",this.aX=t,this.aY=e,this.xRadius=n,this.yRadius=s,this.aStartAngle=r,this.aEndAngle=o,this.aClockwise=a,this.aRotation=c}getPoint(t,e=new Mt){let n=e,s=Math.PI*2,r=this.aEndAngle-this.aStartAngle,o=Math.abs(r)<Number.EPSILON;for(;r<0;)r+=s;for(;r>s;)r-=s;r<Number.EPSILON&&(o?r=0:r=s),this.aClockwise===!0&&!o&&(r===s?r=-s:r=r-s);let a=this.aStartAngle+t*r,c=this.aX+this.xRadius*Math.cos(a),l=this.aY+this.yRadius*Math.sin(a);if(this.aRotation!==0){let h=Math.cos(this.aRotation),u=Math.sin(this.aRotation),f=c-this.aX,d=l-this.aY;c=f*h-d*u+this.aX,l=f*u+d*h+this.aY}return n.set(c,l)}copy(t){return super.copy(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}toJSON(){let t=super.toJSON();return t.aX=this.aX,t.aY=this.aY,t.xRadius=this.xRadius,t.yRadius=this.yRadius,t.aStartAngle=this.aStartAngle,t.aEndAngle=this.aEndAngle,t.aClockwise=this.aClockwise,t.aRotation=this.aRotation,t}fromJSON(t){return super.fromJSON(t),this.aX=t.aX,this.aY=t.aY,this.xRadius=t.xRadius,this.yRadius=t.yRadius,this.aStartAngle=t.aStartAngle,this.aEndAngle=t.aEndAngle,this.aClockwise=t.aClockwise,this.aRotation=t.aRotation,this}},gl=class extends Vo{constructor(t,e,n,s,r,o){super(t,e,n,n,s,r,o),this.isArcCurve=!0,this.type="ArcCurve"}};function Jl(){let i=0,t=0,e=0,n=0;function s(r,o,a,c){i=r,t=a,e=-3*r+3*o-2*a-c,n=2*r-2*o+a+c}return{initCatmullRom:function(r,o,a,c,l){s(o,a,l*(a-r),l*(c-o))},initNonuniformCatmullRom:function(r,o,a,c,l,h,u){let f=(o-r)/l-(a-r)/(l+h)+(a-o)/h,d=(a-o)/h-(c-o)/(h+u)+(c-a)/u;f*=h,d*=h,s(o,a,f,d)},calc:function(r){let o=r*r,a=o*r;return i+t*r+e*o+n*a}}}var xo=new E,cc=new Jl,lc=new Jl,hc=new Jl,Ls=class extends Fn{constructor(t=[],e=!1,n="centripetal",s=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=n,this.tension=s}getPoint(t,e=new E){let n=e,s=this.points,r=s.length,o=(r-(this.closed?0:1))*t,a=Math.floor(o),c=o-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/r)+1)*r:c===0&&a===r-1&&(a=r-2,c=1);let l,h;this.closed||a>0?l=s[(a-1)%r]:(xo.subVectors(s[0],s[1]).add(s[0]),l=xo);let u=s[a%r],f=s[(a+1)%r];if(this.closed||a+2<r?h=s[(a+2)%r]:(xo.subVectors(s[r-1],s[r-2]).add(s[r-1]),h=xo),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,m=Math.pow(l.distanceToSquared(u),d),x=Math.pow(u.distanceToSquared(f),d),g=Math.pow(f.distanceToSquared(h),d);x<1e-4&&(x=1),m<1e-4&&(m=x),g<1e-4&&(g=x),cc.initNonuniformCatmullRom(l.x,u.x,f.x,h.x,m,x,g),lc.initNonuniformCatmullRom(l.y,u.y,f.y,h.y,m,x,g),hc.initNonuniformCatmullRom(l.z,u.z,f.z,h.z,m,x,g)}else this.curveType==="catmullrom"&&(cc.initCatmullRom(l.x,u.x,f.x,h.x,this.tension),lc.initCatmullRom(l.y,u.y,f.y,h.y,this.tension),hc.initCatmullRom(l.z,u.z,f.z,h.z,this.tension));return n.set(cc.calc(c),lc.calc(c),hc.calc(c)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new E().fromArray(s))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};function ef(i,t,e,n,s){let r=(n-t)*.5,o=(s-e)*.5,a=i*i,c=i*a;return(2*e-2*n+r+o)*c+(-3*e+3*n-2*r-o)*a+r*i+e}function f1(i,t){let e=1-i;return e*e*t}function d1(i,t){return 2*(1-i)*i*t}function p1(i,t){return i*i*t}function ir(i,t,e,n){return f1(i,t)+d1(i,e)+p1(i,n)}function m1(i,t){let e=1-i;return e*e*e*t}function g1(i,t){let e=1-i;return 3*e*e*i*t}function x1(i,t){return 3*(1-i)*i*i*t}function v1(i,t){return i*i*i*t}function sr(i,t,e,n,s){return m1(i,t)+g1(i,e)+x1(i,n)+v1(i,s)}var xl=class extends Fn{constructor(t=new Mt,e=new Mt,n=new Mt,s=new Mt){super(),this.isCubicBezierCurve=!0,this.type="CubicBezierCurve",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new Mt){let n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(sr(t,s.x,r.x,o.x,a.x),sr(t,s.y,r.y,o.y,a.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},vl=class extends Fn{constructor(t=new E,e=new E,n=new E,s=new E){super(),this.isCubicBezierCurve3=!0,this.type="CubicBezierCurve3",this.v0=t,this.v1=e,this.v2=n,this.v3=s}getPoint(t,e=new E){let n=e,s=this.v0,r=this.v1,o=this.v2,a=this.v3;return n.set(sr(t,s.x,r.x,o.x,a.x),sr(t,s.y,r.y,o.y,a.y),sr(t,s.z,r.z,o.z,a.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this.v3.copy(t.v3),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t.v3=this.v3.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this.v3.fromArray(t.v3),this}},yl=class extends Fn{constructor(t=new Mt,e=new Mt){super(),this.isLineCurve=!0,this.type="LineCurve",this.v1=t,this.v2=e}getPoint(t,e=new Mt){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new Mt){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},_l=class extends Fn{constructor(t=new E,e=new E){super(),this.isLineCurve3=!0,this.type="LineCurve3",this.v1=t,this.v2=e}getPoint(t,e=new E){let n=e;return t===1?n.copy(this.v2):(n.copy(this.v2).sub(this.v1),n.multiplyScalar(t).add(this.v1)),n}getPointAt(t,e){return this.getPoint(t,e)}getTangent(t,e=new E){return e.subVectors(this.v2,this.v1).normalize()}getTangentAt(t,e){return this.getTangent(t,e)}copy(t){return super.copy(t),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Ml=class extends Fn{constructor(t=new Mt,e=new Mt,n=new Mt){super(),this.isQuadraticBezierCurve=!0,this.type="QuadraticBezierCurve",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new Mt){let n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(ir(t,s.x,r.x,o.x),ir(t,s.y,r.y,o.y)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},Go=class extends Fn{constructor(t=new E,e=new E,n=new E){super(),this.isQuadraticBezierCurve3=!0,this.type="QuadraticBezierCurve3",this.v0=t,this.v1=e,this.v2=n}getPoint(t,e=new E){let n=e,s=this.v0,r=this.v1,o=this.v2;return n.set(ir(t,s.x,r.x,o.x),ir(t,s.y,r.y,o.y),ir(t,s.z,r.z,o.z)),n}copy(t){return super.copy(t),this.v0.copy(t.v0),this.v1.copy(t.v1),this.v2.copy(t.v2),this}toJSON(){let t=super.toJSON();return t.v0=this.v0.toArray(),t.v1=this.v1.toArray(),t.v2=this.v2.toArray(),t}fromJSON(t){return super.fromJSON(t),this.v0.fromArray(t.v0),this.v1.fromArray(t.v1),this.v2.fromArray(t.v2),this}},bl=class extends Fn{constructor(t=[]){super(),this.isSplineCurve=!0,this.type="SplineCurve",this.points=t}getPoint(t,e=new Mt){let n=e,s=this.points,r=(s.length-1)*t,o=Math.floor(r),a=r-o,c=s[o===0?o:o-1],l=s[o],h=s[o>s.length-2?s.length-1:o+1],u=s[o>s.length-3?s.length-1:o+2];return n.set(ef(a,c.x,l.x,h.x,u.x),ef(a,c.y,l.y,h.y,u.y)),n}copy(t){super.copy(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(s.clone())}return this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,n=this.points.length;e<n;e++){let s=this.points[e];t.points.push(s.toArray())}return t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,n=t.points.length;e<n;e++){let s=t.points[e];this.points.push(new Mt().fromArray(s))}return this}},y1=Object.freeze({__proto__:null,ArcCurve:gl,CatmullRomCurve3:Ls,CubicBezierCurve:xl,CubicBezierCurve3:vl,EllipseCurve:Vo,LineCurve:yl,LineCurve3:_l,QuadraticBezierCurve:Ml,QuadraticBezierCurve3:Go,SplineCurve:bl});var Ho=class i extends ae{constructor(t=1,e=32,n=0,s=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:t,segments:e,thetaStart:n,thetaLength:s},e=Math.max(3,e);let r=[],o=[],a=[],c=[],l=new E,h=new Mt;o.push(0,0,0),a.push(0,0,1),c.push(.5,.5);for(let u=0,f=3;u<=e;u++,f+=3){let d=n+u/e*s;l.x=t*Math.cos(d),l.y=t*Math.sin(d),o.push(l.x,l.y,l.z),a.push(0,0,1),h.x=(o[f]/t+1)/2,h.y=(o[f+1]/t+1)/2,c.push(h.x,h.y)}for(let u=1;u<=e;u++)r.push(u,u+1,0);this.setIndex(r),this.setAttribute("position",new ee(o,3)),this.setAttribute("normal",new ee(a,3)),this.setAttribute("uv",new ee(c,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.segments,t.thetaStart,t.thetaLength)}},fr=class i extends ae{constructor(t=1,e=1,n=1,s=32,r=1,o=!1,a=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:t,radiusBottom:e,height:n,radialSegments:s,heightSegments:r,openEnded:o,thetaStart:a,thetaLength:c};let l=this;s=Math.floor(s),r=Math.floor(r);let h=[],u=[],f=[],d=[],m=0,x=[],g=n/2,p=0;y(),o===!1&&(t>0&&v(!0),e>0&&v(!1)),this.setIndex(h),this.setAttribute("position",new ee(u,3)),this.setAttribute("normal",new ee(f,3)),this.setAttribute("uv",new ee(d,2));function y(){let M=new E,R=new E,A=0,T=(e-t)/n;for(let P=0;P<=r;P++){let z=[],_=P/r,S=_*(e-t)+t;for(let F=0;F<=s;F++){let B=F/s,H=B*c+a,Z=Math.sin(H),O=Math.cos(H);R.x=S*Z,R.y=-_*n+g,R.z=S*O,u.push(R.x,R.y,R.z),M.set(Z,T,O).normalize(),f.push(M.x,M.y,M.z),d.push(B,1-_),z.push(m++)}x.push(z)}for(let P=0;P<s;P++)for(let z=0;z<r;z++){let _=x[z][P],S=x[z+1][P],F=x[z+1][P+1],B=x[z][P+1];t>0&&(h.push(_,S,B),A+=3),e>0&&(h.push(S,F,B),A+=3)}l.addGroup(p,A,0),p+=A}function v(M){let R=m,A=new Mt,T=new E,P=0,z=M===!0?t:e,_=M===!0?1:-1;for(let F=1;F<=s;F++)u.push(0,g*_,0),f.push(0,_,0),d.push(.5,.5),m++;let S=m;for(let F=0;F<=s;F++){let H=F/s*c+a,Z=Math.cos(H),O=Math.sin(H);T.x=z*O,T.y=g*_,T.z=z*Z,u.push(T.x,T.y,T.z),f.push(0,_,0),A.x=Z*.5+.5,A.y=O*.5*_+.5,d.push(A.x,A.y),m++}for(let F=0;F<s;F++){let B=R+F,H=S+F;M===!0?h.push(H,H+1,B):h.push(H+1,H,B),P+=3}l.addGroup(p,P,M===!0?1:2),p+=P}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radiusTop,t.radiusBottom,t.height,t.radialSegments,t.heightSegments,t.openEnded,t.thetaStart,t.thetaLength)}};var dr=class i extends ae{constructor(t=[],e=[],n=1,s=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:s};let r=[],o=[];a(s),l(n),h(),this.setAttribute("position",new ee(r,3)),this.setAttribute("normal",new ee(r.slice(),3)),this.setAttribute("uv",new ee(o,2)),s===0?this.computeVertexNormals():this.normalizeNormals();function a(y){let v=new E,M=new E,R=new E;for(let A=0;A<e.length;A+=3)d(e[A+0],v),d(e[A+1],M),d(e[A+2],R),c(v,M,R,y)}function c(y,v,M,R){let A=R+1,T=[];for(let P=0;P<=A;P++){T[P]=[];let z=y.clone().lerp(M,P/A),_=v.clone().lerp(M,P/A),S=A-P;for(let F=0;F<=S;F++)F===0&&P===A?T[P][F]=z:T[P][F]=z.clone().lerp(_,F/S)}for(let P=0;P<A;P++)for(let z=0;z<2*(A-P)-1;z++){let _=Math.floor(z/2);z%2===0?(f(T[P][_+1]),f(T[P+1][_]),f(T[P][_])):(f(T[P][_+1]),f(T[P+1][_+1]),f(T[P+1][_]))}}function l(y){let v=new E;for(let M=0;M<r.length;M+=3)v.x=r[M+0],v.y=r[M+1],v.z=r[M+2],v.normalize().multiplyScalar(y),r[M+0]=v.x,r[M+1]=v.y,r[M+2]=v.z}function h(){let y=new E;for(let v=0;v<r.length;v+=3){y.x=r[v+0],y.y=r[v+1],y.z=r[v+2];let M=g(y)/2/Math.PI+.5,R=p(y)/Math.PI+.5;o.push(M,1-R)}m(),u()}function u(){for(let y=0;y<o.length;y+=6){let v=o[y+0],M=o[y+2],R=o[y+4],A=Math.max(v,M,R),T=Math.min(v,M,R);A>.9&&T<.1&&(v<.2&&(o[y+0]+=1),M<.2&&(o[y+2]+=1),R<.2&&(o[y+4]+=1))}}function f(y){r.push(y.x,y.y,y.z)}function d(y,v){let M=y*3;v.x=t[M+0],v.y=t[M+1],v.z=t[M+2]}function m(){let y=new E,v=new E,M=new E,R=new E,A=new Mt,T=new Mt,P=new Mt;for(let z=0,_=0;z<r.length;z+=9,_+=6){y.set(r[z+0],r[z+1],r[z+2]),v.set(r[z+3],r[z+4],r[z+5]),M.set(r[z+6],r[z+7],r[z+8]),A.set(o[_+0],o[_+1]),T.set(o[_+2],o[_+3]),P.set(o[_+4],o[_+5]),R.copy(y).add(v).add(M).divideScalar(3);let S=g(R);x(A,_+0,y,S),x(T,_+2,v,S),x(P,_+4,M,S)}}function x(y,v,M,R){R<0&&y.x===1&&(o[v]=y.x-1),M.x===0&&M.z===0&&(o[v]=R/2/Math.PI+.5)}function g(y){return Math.atan2(y.z,-y.x)}function p(y){return Math.atan2(-y.y,Math.sqrt(y.x*y.x+y.z*y.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.vertices,t.indices,t.radius,t.details)}},Sl=class i extends dr{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=1/n,r=[-1,-1,-1,-1,-1,1,-1,1,-1,-1,1,1,1,-1,-1,1,-1,1,1,1,-1,1,1,1,0,-s,-n,0,-s,n,0,s,-n,0,s,n,-s,-n,0,-s,n,0,s,-n,0,s,n,0,-n,0,-s,n,0,-s,-n,0,s,n,0,s],o=[3,11,7,3,7,15,3,15,13,7,19,17,7,17,6,7,6,15,17,4,8,17,8,10,17,10,6,8,0,16,8,16,2,8,2,10,0,12,1,0,1,18,0,18,16,6,10,2,6,2,13,6,13,15,2,16,18,2,18,3,2,3,13,18,1,9,18,9,11,18,11,3,4,14,12,4,12,0,4,0,8,11,9,5,11,5,19,11,19,7,19,5,14,19,14,4,19,4,17,1,12,14,1,14,5,1,5,9];super(r,o,t,e),this.type="DodecahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}};var Ci=class i extends dr{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,s=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(s,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}},$i=class i extends dr{constructor(t=1,e=0){let n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],s=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,s,t,e),this.type="OctahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new i(t.radius,t.detail)}};var li=class i extends ae{constructor(t=1,e=32,n=16,s=0,r=Math.PI*2,o=0,a=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:t,widthSegments:e,heightSegments:n,phiStart:s,phiLength:r,thetaStart:o,thetaLength:a},e=Math.max(3,Math.floor(e)),n=Math.max(2,Math.floor(n));let c=Math.min(o+a,Math.PI),l=0,h=[],u=new E,f=new E,d=[],m=[],x=[],g=[];for(let p=0;p<=n;p++){let y=[],v=p/n,M=0;p===0&&o===0?M=.5/e:p===n&&c===Math.PI&&(M=-.5/e);for(let R=0;R<=e;R++){let A=R/e;u.x=-t*Math.cos(s+A*r)*Math.sin(o+v*a),u.y=t*Math.cos(o+v*a),u.z=t*Math.sin(s+A*r)*Math.sin(o+v*a),m.push(u.x,u.y,u.z),f.copy(u).normalize(),x.push(f.x,f.y,f.z),g.push(A+M,1-v),y.push(l++)}h.push(y)}for(let p=0;p<n;p++)for(let y=0;y<e;y++){let v=h[p][y+1],M=h[p][y],R=h[p+1][y],A=h[p+1][y+1];(p!==0||o>0)&&d.push(v,M,A),(p!==n-1||c<Math.PI)&&d.push(M,R,A)}this.setIndex(d),this.setAttribute("position",new ee(m,3)),this.setAttribute("normal",new ee(x,3)),this.setAttribute("uv",new ee(g,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.widthSegments,t.heightSegments,t.phiStart,t.phiLength,t.thetaStart,t.thetaLength)}};var pr=class i extends ae{constructor(t=1,e=.4,n=12,s=48,r=Math.PI*2){super(),this.type="TorusGeometry",this.parameters={radius:t,tube:e,radialSegments:n,tubularSegments:s,arc:r},n=Math.floor(n),s=Math.floor(s);let o=[],a=[],c=[],l=[],h=new E,u=new E,f=new E;for(let d=0;d<=n;d++)for(let m=0;m<=s;m++){let x=m/s*r,g=d/n*Math.PI*2;u.x=(t+e*Math.cos(g))*Math.cos(x),u.y=(t+e*Math.cos(g))*Math.sin(x),u.z=e*Math.sin(g),a.push(u.x,u.y,u.z),h.x=t*Math.cos(x),h.y=t*Math.sin(x),f.subVectors(u,h).normalize(),c.push(f.x,f.y,f.z),l.push(m/s),l.push(d/n)}for(let d=1;d<=n;d++)for(let m=1;m<=s;m++){let x=(s+1)*d+m-1,g=(s+1)*(d-1)+m-1,p=(s+1)*(d-1)+m,y=(s+1)*d+m;o.push(x,g,y),o.push(g,p,y)}this.setIndex(o),this.setAttribute("position",new ee(a,3)),this.setAttribute("normal",new ee(c,3)),this.setAttribute("uv",new ee(l,2))}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new i(t.radius,t.tube,t.radialSegments,t.tubularSegments,t.arc)}};var mr=class i extends ae{constructor(t=new Go(new E(-1,-1,0),new E(-1,1,0),new E(1,1,0)),e=64,n=1,s=8,r=!1){super(),this.type="TubeGeometry",this.parameters={path:t,tubularSegments:e,radius:n,radialSegments:s,closed:r};let o=t.computeFrenetFrames(e,r);this.tangents=o.tangents,this.normals=o.normals,this.binormals=o.binormals;let a=new E,c=new E,l=new Mt,h=new E,u=[],f=[],d=[],m=[];x(),this.setIndex(m),this.setAttribute("position",new ee(u,3)),this.setAttribute("normal",new ee(f,3)),this.setAttribute("uv",new ee(d,2));function x(){for(let v=0;v<e;v++)g(v);g(r===!1?e:0),y(),p()}function g(v){h=t.getPointAt(v/e,h);let M=o.normals[v],R=o.binormals[v];for(let A=0;A<=s;A++){let T=A/s*Math.PI*2,P=Math.sin(T),z=-Math.cos(T);c.x=z*M.x+P*R.x,c.y=z*M.y+P*R.y,c.z=z*M.z+P*R.z,c.normalize(),f.push(c.x,c.y,c.z),a.x=h.x+n*c.x,a.y=h.y+n*c.y,a.z=h.z+n*c.z,u.push(a.x,a.y,a.z)}}function p(){for(let v=1;v<=e;v++)for(let M=1;M<=s;M++){let R=(s+1)*(v-1)+(M-1),A=(s+1)*v+(M-1),T=(s+1)*v+M,P=(s+1)*(v-1)+M;m.push(R,A,P),m.push(A,T,P)}}function y(){for(let v=0;v<=e;v++)for(let M=0;M<=s;M++)l.x=v/e,l.y=M/s,d.push(l.x,l.y)}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}toJSON(){let t=super.toJSON();return t.path=this.parameters.path.toJSON(),t}static fromJSON(t){return new i(new y1[t.path.type]().fromJSON(t.path),t.tubularSegments,t.radius,t.radialSegments,t.closed)}};var Ri=class extends Hn{constructor(t){super(),this.isMeshStandardMaterial=!0,this.defines={STANDARD:""},this.type="MeshStandardMaterial",this.color=new Rt(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Rt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Jo,this.normalScale=new Mt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.defines={STANDARD:""},this.color.copy(t.color),this.roughness=t.roughness,this.metalness=t.metalness,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.roughnessMap=t.roughnessMap,this.metalnessMap=t.metalnessMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.envMapIntensity=t.envMapIntensity,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var gr=class extends Hn{constructor(t){super(),this.isMeshPhongMaterial=!0,this.type="MeshPhongMaterial",this.color=new Rt(16777215),this.specular=new Rt(1118481),this.shininess=30,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Rt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Jo,this.normalScale=new Mt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.combine=Yo,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.specular.copy(t.specular),this.shininess=t.shininess,this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};var _n=class extends Hn{constructor(t){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new Rt(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new Rt(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Jo,this.normalScale=new Mt(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new un,this.combine=Yo,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(t)}copy(t){return super.copy(t),this.color.copy(t.color),this.map=t.map,this.lightMap=t.lightMap,this.lightMapIntensity=t.lightMapIntensity,this.aoMap=t.aoMap,this.aoMapIntensity=t.aoMapIntensity,this.emissive.copy(t.emissive),this.emissiveMap=t.emissiveMap,this.emissiveIntensity=t.emissiveIntensity,this.bumpMap=t.bumpMap,this.bumpScale=t.bumpScale,this.normalMap=t.normalMap,this.normalMapType=t.normalMapType,this.normalScale.copy(t.normalScale),this.displacementMap=t.displacementMap,this.displacementScale=t.displacementScale,this.displacementBias=t.displacementBias,this.specularMap=t.specularMap,this.alphaMap=t.alphaMap,this.envMap=t.envMap,this.envMapRotation.copy(t.envMapRotation),this.combine=t.combine,this.reflectivity=t.reflectivity,this.refractionRatio=t.refractionRatio,this.wireframe=t.wireframe,this.wireframeLinewidth=t.wireframeLinewidth,this.wireframeLinecap=t.wireframeLinecap,this.wireframeLinejoin=t.wireframeLinejoin,this.flatShading=t.flatShading,this.fog=t.fog,this}};function vo(i,t,e){return!i||!e&&i.constructor===t?i:typeof t.BYTES_PER_ELEMENT=="number"?new t(i):Array.prototype.slice.call(i)}function _1(i){return ArrayBuffer.isView(i)&&!(i instanceof DataView)}var Ds=class{constructor(t,e,n,s){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=s!==void 0?s:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,s=e[n],r=e[n-1];n:{t:{let o;e:{i:if(!(t<s)){for(let a=n+2;;){if(s===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=s,s=e[++n],t<s)break t}o=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let c=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(s=r,r=e[--n-1],t>=r)break t}o=n,n=0;break e}break n}for(;n<o;){let a=n+o>>>1;t<e[a]?o=a:n=a+1}if(s=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(s===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,s)}return this.interpolate_(n,r,t,s)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,s=this.valueSize,r=t*s;for(let o=0;o!==s;++o)e[o]=n[r+o];return e}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}},wl=class extends Ds{constructor(t,e,n,s){super(t,e,n,s),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:su,endingEnd:su}}intervalChanged_(t,e,n){let s=this.parameterPositions,r=t-2,o=t+1,a=s[r],c=s[o];if(a===void 0)switch(this.getSettings_().endingStart){case ru:r=t,a=2*e-n;break;case ou:r=s.length-2,a=e+s[r]-s[r+1];break;default:r=t,a=n}if(c===void 0)switch(this.getSettings_().endingEnd){case ru:o=t,c=2*n-e;break;case ou:o=1,c=n+s[1]-s[0];break;default:o=t-1,c=e}let l=(n-e)*.5,h=this.valueSize;this._weightPrev=l/(e-a),this._weightNext=l/(c-n),this._offsetPrev=r*h,this._offsetNext=o*h}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=this._offsetPrev,u=this._offsetNext,f=this._weightPrev,d=this._weightNext,m=(n-e)/(s-e),x=m*m,g=x*m,p=-f*g+2*f*x-f*m,y=(1+f)*g+(-1.5-2*f)*x+(-.5+f)*m+1,v=(-1-d)*g+(1.5+d)*x+.5*m,M=d*g-d*x;for(let R=0;R!==a;++R)r[R]=p*o[h+R]+y*o[l+R]+v*o[c+R]+M*o[u+R];return r}},Tl=class extends Ds{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=t*a,l=c-a,h=(n-e)/(s-e),u=1-h;for(let f=0;f!==a;++f)r[f]=o[l+f]*u+o[c+f]*h;return r}},Al=class extends Ds{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t){return this.copySampleValue_(t-1)}},zn=class{constructor(t,e,n,s){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=vo(e,this.TimeBufferType),this.values=vo(n,this.ValueBufferType),this.setInterpolation(s||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:vo(t.times,Array),values:vo(t.values,Array)};let s=t.getInterpolation();s!==t.DefaultInterpolation&&(n.interpolation=s)}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Al(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Tl(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new wl(this.times,this.values,this.getValueSize(),t)}setInterpolation(t){let e;switch(t){case To:e=this.InterpolantFactoryMethodDiscrete;break;case jc:e=this.InterpolantFactoryMethodLinear;break;case Da:e=this.InterpolantFactoryMethodSmooth;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return console.warn("THREE.KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return To;case this.InterpolantFactoryMethodLinear:return jc;case this.InterpolantFactoryMethodSmooth:return Da}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]+=t}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,s=e.length;n!==s;++n)e[n]*=t}return this}trim(t,e){let n=this.times,s=n.length,r=0,o=s-1;for(;r!==s&&n[r]<t;)++r;for(;o!==-1&&n[o]>e;)--o;if(++o,r!==0||o!==s){r>=o&&(o=Math.max(o,1),r=o-1);let a=this.getValueSize();this.times=n.slice(r,o),this.values=this.values.slice(r*a,o*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(console.error("THREE.KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,s=this.values,r=n.length;r===0&&(console.error("THREE.KeyframeTrack: Track is empty.",this),t=!1);let o=null;for(let a=0;a!==r;a++){let c=n[a];if(typeof c=="number"&&isNaN(c)){console.error("THREE.KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(o!==null&&o>c){console.error("THREE.KeyframeTrack: Out of order keys.",this,a,c,o),t=!1;break}o=c}if(s!==void 0&&_1(s))for(let a=0,c=s.length;a!==c;++a){let l=s[a];if(isNaN(l)){console.error("THREE.KeyframeTrack: Value is not a valid number.",this,a,l),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),s=this.getInterpolation()===Da,r=t.length-1,o=1;for(let a=1;a<r;++a){let c=!1,l=t[a],h=t[a+1];if(l!==h&&(a!==1||l!==t[0]))if(s)c=!0;else{let u=a*n,f=u-n,d=u+n;for(let m=0;m!==n;++m){let x=e[u+m];if(x!==e[f+m]||x!==e[d+m]){c=!0;break}}}if(c){if(a!==o){t[o]=t[a];let u=a*n,f=o*n;for(let d=0;d!==n;++d)e[f+d]=e[u+d]}++o}}if(r>0){t[o]=t[r];for(let a=r*n,c=o*n,l=0;l!==n;++l)e[c+l]=e[a+l];++o}return o!==t.length?(this.times=t.slice(0,o),this.values=e.slice(0,o*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,s=new n(this.name,t,e);return s.createInterpolant=this.createInterpolant,s}};zn.prototype.TimeBufferType=Float32Array;zn.prototype.ValueBufferType=Float32Array;zn.prototype.DefaultInterpolation=jc;var ji=class extends zn{constructor(t,e,n){super(t,e,n)}};ji.prototype.ValueTypeName="bool";ji.prototype.ValueBufferType=Array;ji.prototype.DefaultInterpolation=To;ji.prototype.InterpolantFactoryMethodLinear=void 0;ji.prototype.InterpolantFactoryMethodSmooth=void 0;var El=class extends zn{};El.prototype.ValueTypeName="color";var Cl=class extends zn{};Cl.prototype.ValueTypeName="number";var Rl=class extends Ds{constructor(t,e,n,s){super(t,e,n,s)}interpolate_(t,e,n,s){let r=this.resultBuffer,o=this.sampleValues,a=this.valueSize,c=(n-e)/(s-e),l=t*a;for(let h=l+a;l!==h;l+=4)An.slerpFlat(r,0,o,l-a,o,l,c);return r}},Wo=class extends zn{InterpolantFactoryMethodLinear(t){return new Rl(this.times,this.values,this.getValueSize(),t)}};Wo.prototype.ValueTypeName="quaternion";Wo.prototype.InterpolantFactoryMethodSmooth=void 0;var Ki=class extends zn{constructor(t,e,n){super(t,e,n)}};Ki.prototype.ValueTypeName="string";Ki.prototype.ValueBufferType=Array;Ki.prototype.DefaultInterpolation=To;Ki.prototype.InterpolantFactoryMethodLinear=void 0;Ki.prototype.InterpolantFactoryMethodSmooth=void 0;var Pl=class extends zn{};Pl.prototype.ValueTypeName="vector";var nf={enabled:!1,files:{},add:function(i,t){this.enabled!==!1&&(this.files[i]=t)},get:function(i){if(this.enabled!==!1)return this.files[i]},remove:function(i){delete this.files[i]},clear:function(){this.files={}}},Il=class{constructor(t,e,n){let s=this,r=!1,o=0,a=0,c,l=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this.itemStart=function(h){a++,r===!1&&s.onStart!==void 0&&s.onStart(h,o,a),r=!0},this.itemEnd=function(h){o++,s.onProgress!==void 0&&s.onProgress(h,o,a),o===a&&(r=!1,s.onLoad!==void 0&&s.onLoad())},this.itemError=function(h){s.onError!==void 0&&s.onError(h)},this.resolveURL=function(h){return c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,u){return l.push(h,u),this},this.removeHandler=function(h){let u=l.indexOf(h);return u!==-1&&l.splice(u,2),this},this.getHandler=function(h){for(let u=0,f=l.length;u<f;u+=2){let d=l[u],m=l[u+1];if(d.global&&(d.lastIndex=0),d.test(h))return m}return null}}},M1=new Il,xr=class{constructor(t){this.manager=t!==void 0?t:M1,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={}}load(){}loadAsync(t,e){let n=this;return new Promise(function(s,r){n.load(t,s,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}};xr.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ul=class extends xr{constructor(t){super(t)}load(t,e,n,s){this.path!==void 0&&(t=this.path+t),t=this.manager.resolveURL(t);let r=this,o=nf.get(t);if(o!==void 0)return r.manager.itemStart(t),setTimeout(function(){e&&e(o),r.manager.itemEnd(t)},0),o;let a=ar("img");function c(){h(),nf.add(t,this),e&&e(this),r.manager.itemEnd(t)}function l(u){h(),s&&s(u),r.manager.itemError(t),r.manager.itemEnd(t)}function h(){a.removeEventListener("load",c,!1),a.removeEventListener("error",l,!1)}return a.addEventListener("load",c,!1),a.addEventListener("error",l,!1),t.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(a.crossOrigin=this.crossOrigin),r.manager.itemStart(t),a.src=t,a}};var Xo=class extends xr{constructor(t){super(t)}load(t,e,n,s){let r=new sn,o=new Ul(this.manager);return o.setCrossOrigin(this.crossOrigin),o.setPath(this.path),o.load(t,function(a){r.image=a,r.needsUpdate=!0,e!==void 0&&e(r)},n,s),r}},vr=class extends ye{constructor(t,e=1){super(),this.isLight=!0,this.type="Light",this.color=new Rt(t),this.intensity=e}dispose(){}copy(t,e){return super.copy(t,e),this.color.copy(t.color),this.intensity=t.intensity,this}toJSON(t){let e=super.toJSON(t);return e.object.color=this.color.getHex(),e.object.intensity=this.intensity,this.groundColor!==void 0&&(e.object.groundColor=this.groundColor.getHex()),this.distance!==void 0&&(e.object.distance=this.distance),this.angle!==void 0&&(e.object.angle=this.angle),this.decay!==void 0&&(e.object.decay=this.decay),this.penumbra!==void 0&&(e.object.penumbra=this.penumbra),this.shadow!==void 0&&(e.object.shadow=this.shadow.toJSON()),this.target!==void 0&&(e.object.target=this.target.uuid),e}},yr=class extends vr{constructor(t,e,n){super(t,n),this.isHemisphereLight=!0,this.type="HemisphereLight",this.position.copy(ye.DEFAULT_UP),this.updateMatrix(),this.groundColor=new Rt(e)}copy(t,e){return super.copy(t,e),this.groundColor.copy(t.groundColor),this}},uc=new Xt,sf=new E,rf=new E,qo=class{constructor(t){this.camera=t,this.intensity=1,this.bias=0,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Mt(512,512),this.map=null,this.mapPass=null,this.matrix=new Xt,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Ji,this._frameExtents=new Mt(1,1),this._viewportCount=1,this._viewports=[new he(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(t){let e=this.camera,n=this.matrix;sf.setFromMatrixPosition(t.matrixWorld),e.position.copy(sf),rf.setFromMatrixPosition(t.target.matrixWorld),e.lookAt(rf),e.updateMatrixWorld(),uc.multiplyMatrices(e.projectionMatrix,e.matrixWorldInverse),this._frustum.setFromProjectionMatrix(uc),n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(uc)}getViewport(t){return this._viewports[t]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(t){return this.camera=t.camera.clone(),this.intensity=t.intensity,this.bias=t.bias,this.radius=t.radius,this.mapSize.copy(t.mapSize),this}clone(){return new this.constructor().copy(this)}toJSON(){let t={};return this.intensity!==1&&(t.intensity=this.intensity),this.bias!==0&&(t.bias=this.bias),this.normalBias!==0&&(t.normalBias=this.normalBias),this.radius!==1&&(t.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(t.mapSize=this.mapSize.toArray()),t.camera=this.camera.toJSON(!1).object,delete t.camera.matrix,t}};var of=new Xt,Ks=new E,fc=new E,Ll=class extends qo{constructor(){super(new nn(90,1,.5,500)),this.isPointLightShadow=!0,this._frameExtents=new Mt(4,2),this._viewportCount=6,this._viewports=[new he(2,1,1,1),new he(0,1,1,1),new he(3,1,1,1),new he(1,1,1,1),new he(3,0,1,1),new he(1,0,1,1)],this._cubeDirections=[new E(1,0,0),new E(-1,0,0),new E(0,0,1),new E(0,0,-1),new E(0,1,0),new E(0,-1,0)],this._cubeUps=[new E(0,1,0),new E(0,1,0),new E(0,1,0),new E(0,1,0),new E(0,0,1),new E(0,0,-1)]}updateMatrices(t,e=0){let n=this.camera,s=this.matrix,r=t.distance||n.far;r!==n.far&&(n.far=r,n.updateProjectionMatrix()),Ks.setFromMatrixPosition(t.matrixWorld),n.position.copy(Ks),fc.copy(n.position),fc.add(this._cubeDirections[e]),n.up.copy(this._cubeUps[e]),n.lookAt(fc),n.updateMatrixWorld(),s.makeTranslation(-Ks.x,-Ks.y,-Ks.z),of.multiplyMatrices(n.projectionMatrix,n.matrixWorldInverse),this._frustum.setFromProjectionMatrix(of)}},_r=class extends vr{constructor(t,e,n=0,s=2){super(t,e),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=s,this.shadow=new Ll}get power(){return this.intensity*4*Math.PI}set power(t){this.intensity=t/(4*Math.PI)}dispose(){this.shadow.dispose()}copy(t,e){return super.copy(t,e),this.distance=t.distance,this.decay=t.decay,this.shadow=t.shadow.clone(),this}},Dl=class extends qo{constructor(){super(new Oo(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}},Mr=class extends vr{constructor(t,e){super(t,e),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(ye.DEFAULT_UP),this.updateMatrix(),this.target=new ye,this.shadow=new Dl}dispose(){this.shadow.dispose()}copy(t){return super.copy(t),this.target=t.target.clone(),this.shadow=t.shadow.clone(),this}};var $l="\\[\\]\\.:\\/",b1=new RegExp("["+$l+"]","g"),jl="[^"+$l+"]",S1="[^"+$l.replace("\\.","")+"]",w1=/((?:WC+[\/:])*)/.source.replace("WC",jl),T1=/(WCOD+)?/.source.replace("WCOD",S1),A1=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",jl),E1=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",jl),C1=new RegExp("^"+w1+T1+A1+E1+"$"),R1=["material","materials","bones","map"],Nl=class{constructor(t,e,n){let s=n||ve.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,s)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,s=this._bindings[n];s!==void 0&&s.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let s=this._targetGroup.nCachedObjects_,r=n.length;s!==r;++s)n[s].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},ve=class i{constructor(t,e,n){this.path=e,this.parsedPath=n||i.parseTrackName(e),this.node=i.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new i.Composite(t,e,n):new i(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(b1,"")}static parseTrackName(t){let e=C1.exec(t);if(e===null)throw new Error("PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},s=n.nodeName&&n.nodeName.lastIndexOf(".");if(s!==void 0&&s!==-1){let r=n.nodeName.substring(s+1);R1.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,s),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let o=0;o<r.length;o++){let a=r[o];if(a.name===e||a.uuid===e)return a;let c=n(a.children);if(c)return c}return null},s=n(t.children);if(s)return s}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)t[e++]=n[s]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let s=0,r=n.length;s!==r;++s)n[s]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,s=e.propertyName,r=e.propertyIndex;if(t||(t=i.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){console.warn("THREE.PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let l=e.objectIndex;switch(n){case"materials":if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){console.error("THREE.PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){console.error("THREE.PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let h=0;h<t.length;h++)if(t[h].name===l){l=h;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){console.error("THREE.PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){console.error("THREE.PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){console.error("THREE.PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(l!==void 0){if(t[l]===void 0){console.error("THREE.PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[l]}}let o=t[s];if(o===void 0){let l=e.nodeName;console.error("THREE.PropertyBinding: Trying to update property for track: "+l+"."+s+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.needsUpdate!==void 0?a=this.Versioning.NeedsUpdate:t.matrixWorldNeedsUpdate!==void 0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(r!==void 0){if(s==="morphTargetInfluences"){if(!t.geometry){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){console.error("THREE.PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}c=this.BindingType.ArrayElement,this.resolvedProperty=o,this.propertyIndex=r}else o.fromArray!==void 0&&o.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=o):Array.isArray(o)?(c=this.BindingType.EntireArray,this.resolvedProperty=o):this.propertyName=s;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ve.Composite=Nl;ve.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ve.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ve.prototype.GetterByBindingType=[ve.prototype._getValue_direct,ve.prototype._getValue_array,ve.prototype._getValue_arrayElement,ve.prototype._getValue_toArray];ve.prototype.SetterByBindingTypeAndVersioning=[[ve.prototype._setValue_direct,ve.prototype._setValue_direct_setNeedsUpdate,ve.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_array,ve.prototype._setValue_array_setNeedsUpdate,ve.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_arrayElement,ve.prototype._setValue_arrayElement_setNeedsUpdate,ve.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ve.prototype._setValue_fromArray,ve.prototype._setValue_fromArray_setNeedsUpdate,ve.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Iy=new Float32Array(1);typeof __THREE_DEVTOOLS__!="undefined"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:Fl}}));typeof window!="undefined"&&(window.__THREE__?console.warn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=Fl);var Xh={};hp(Xh,{Audio:()=>Ea,View:()=>Wh,World:()=>Hh,checkLocal:()=>Gr,chooseCloud:()=>Kd,commit:()=>$d,install:()=>Ry,prime:()=>Cy,readCloud:()=>jd,signature:()=>Jd,writeCloud:()=>Qd});var Je,He,ne,$e,Ee,Qi,En,Kl,rn,Sr,Ql,Ii,th,wr,Tr,zs,ts,Ui,eh;function Af(i){({W:Je,D:He,N:ne,M:$e,BASE:Ee,SCALE:Qi,height:En,burialY:Kl,sites:rn,relics:Sr,research:Ql,level:Ii,palette:th,ruins:wr,deposits:Tr,mods:zs,vehicle:ts,stats:Ui,placard:eh}=i)}var Ko=92,Qo=class{constructor(t){let e=new ae;this.p=new Ot(new Float32Array(Ko*3),3).setUsage(pe),this.data=new Ot(new Float32Array(Ko*4),4).setUsage(pe),e.setAttribute("position",this.p),e.setAttribute("stream",this.data);let n={value:600};this.mesh=new Nn(e,new we({depthWrite:!1,transparent:!0,uniforms:{pixels:n},vertexShader:`
         uniform float pixels;
         attribute vec4 stream;
         varying vec3 dust;
         void main(){
           vec4 pt=modelViewMatrix*vec4(position,1.);
           gl_Position=projectionMatrix*pt;
           gl_PointSize=clamp(pixels*projectionMatrix[1][1]*stream.x/max(.04,-pt.z),1.,136.);
           dust=stream.yzw;
         }`,fragmentShader:`
         varying vec3 dust;
         void main(){
           vec2 q=gl_PointCoord*2.-1.;
           q.y*=1.+.21*dust.z;
           float r=dot(q,q);
           float lens=max(0.,1.-r);
           vec3 warm=mix(vec3(.89,.469,.209),vec3(1.,.778,.397),.57-.36*q.y);
           vec3 trail=mix(warm,vec3(.26,.192,.148),dust.y);
           gl_FragColor=vec4(trail,dust.x*lens*lens);
           #include <colorspace_fragment>
         }`})),this.mesh.visible=!1,this.mesh.frustumCulled=!1,this.mesh.renderOrder=2,this.mesh.onBeforeRender=s=>{n.value=s.domElement.height},t.add(this.mesh),this.next=0,this.track=0,this.fume=0,this.pool=Array.from({length:Ko},()=>({age:2,p:new E,v:new E})),this.pos=new E,this.seed=74289}noise(){return this.seed=this.seed*16807%2147483647,this.seed/2147483647}push(t,e,n,s,r,o,a,c=!1){let l=this.pool[this.next];this.next=(this.next+1)%Ko,l.p.copy(t),l.v.set(e,n,s),l.age=0,l.rate=1/r,l.size=o,l.opacity=a,l.smoke=c}scoop(t,e,n,s,r){if(!r||e.z>0||e.y<=Ee+.02)return;let o=s?2:r===1?5:8;for(let a=0;a<o;a++){let c=this.noise()*Math.PI*2,l=Math.cos(c),h=Math.sin(c),u=n*(.16+this.noise()*.48),f=e.x+l*u,d=e.z+h*u;if(d>0)continue;let m=t.at(f,d);if(m<=Ee+.02)continue;let x=s?-.43:.47;this.pos.set(f,m+.04,d),this.push(this.pos,l*x,.49+this.noise()*.72,h*x,.32+.24*this.noise(),.146+.11*this.noise(),s?.091:.172)}}update(t,e,n){let s=t.s,r=this.pos,o=t.t,a=t.chassis;if(!n){this.mesh.visible=!1;return}let c=t.speed||0,l=Math.min(1,Math.abs(c)*.29);if(s.driving&&s.chase&&t.view.body){let f=Math.sin(s.yaw),d=Math.cos(s.yaw);if(this.fume-=e,this.fume<=0){this.fume=.083+.047*(1-l);let m=2.16+Math.floor((ts(s)-1)/3)*.203+.084*Ii(s,"engine");for(let x of[-1,1]){r.set(x*1.04,m,1.36).applyQuaternion(a.quaternion).add(a.position);let g=.28+this.noise()*.23;this.push(r,.1+f*g,.83+this.noise()*.48,d*g,.48+this.noise()*.22,.105+this.noise()*.064,.107+.097*l,!0)}}if(l>.05&&s.z<0&&(this.track+=l*e,this.track>.044)){this.track=0;for(let m of[-1,1]){let x=c<0?-1:1;r.set(m*1.162,.02,x*1.562).applyQuaternion(a.quaternion).add(a.position),r.y=o.at(r.x,r.z)+.057,!(r.y<=Ee+.08||r.z>0)&&this.push(r,.24*m*d+x*f,.49+this.noise()*.46,x*d-.24*m*f,.54+this.noise()*.34,.24+this.noise()*.125,.28*l)}}}else this.track=this.fume=0;let h=0,u=.29+(t.weather||0)*1.83;for(let f of this.pool){if(f.age>=1)continue;let d=f.age+=e*f.rate;if(d>=1)continue;f.p.addScaledVector(f.v,e),f.p.x+=e*d*u,f.v.y*=Math.max(0,1-e*(f.smoke?.25:1.4));let m=f.opacity*4*d*(1-d);this.p.setXYZ(h,f.p.x,f.p.y,f.p.z),this.data.setXYZW(h,f.size*(.244+1.77*d),m,+f.smoke,d),h++}this.mesh.visible=h>0,h&&(this.mesh.geometry.setDrawRange(0,h),this.p.needsUpdate=this.data.needsUpdate=!0)}};var Ar=new E;function Cn(i,t,e,n,s,r){let o=2*Math.PI*s/4,a=Math.max(r-2*s,0),c=Math.PI/4;Ar.copy(t),Ar[n]=0,Ar.normalize();let l=.5*o/(o+a),h=1-Ar.angleTo(i)/c;return Math.sign(Ar[e])===1?h*l:a/(o+a)+l+l*(1-h)}var Os=class extends Wn{constructor(t=1,e=1,n=1,s=2,r=.1){if(s=s*2+1,r=Math.min(t/2,e/2,n/2,r),super(1,1,1,s,s,s),s===1)return;let o=this.toNonIndexed();this.index=null,this.attributes.position=o.attributes.position,this.attributes.normal=o.attributes.normal,this.attributes.uv=o.attributes.uv;let a=new E,c=new E,l=new E(t,e,n).divideScalar(2).subScalar(r),h=this.attributes.position.array,u=this.attributes.normal.array,f=this.attributes.uv.array,d=h.length/6,m=new E,x=.5/s;for(let g=0,p=0;g<h.length;g+=3,p+=2)switch(a.fromArray(h,g),c.copy(a),c.x-=Math.sign(c.x)*x,c.y-=Math.sign(c.y)*x,c.z-=Math.sign(c.z)*x,c.normalize(),h[g+0]=l.x*Math.sign(a.x)+c.x*r,h[g+1]=l.y*Math.sign(a.y)+c.y*r,h[g+2]=l.z*Math.sign(a.z)+c.z*r,u[g+0]=c.x,u[g+1]=c.y,u[g+2]=c.z,Math.floor(g/d)){case 0:m.set(1,0,0),f[p+0]=Cn(m,c,"z","y",r,n),f[p+1]=1-Cn(m,c,"y","z",r,e);break;case 1:m.set(-1,0,0),f[p+0]=1-Cn(m,c,"z","y",r,n),f[p+1]=1-Cn(m,c,"y","z",r,e);break;case 2:m.set(0,1,0),f[p+0]=1-Cn(m,c,"x","z",r,t),f[p+1]=Cn(m,c,"z","x",r,n);break;case 3:m.set(0,-1,0),f[p+0]=1-Cn(m,c,"x","z",r,t),f[p+1]=1-Cn(m,c,"z","x",r,n);break;case 4:m.set(0,0,1),f[p+0]=1-Cn(m,c,"x","y",r,t),f[p+1]=1-Cn(m,c,"y","x",r,e);break;case 5:m.set(0,0,-1),f[p+0]=Cn(m,c,"x","y",r,t),f[p+1]=1-Cn(m,c,"y","x",r,e);break}}};function Ef(i){let t=new Ze(new Os(.96,.064,.404,2,.016),new Ri({roughness:.21,metalness:.32,emissive:345152}),6);t.position.set(-.06,.635,2.051),t.castShadow=t.receiveShadow=!0;for(let e=0;e<6;e++)t.setMatrixAt(e,new Xt().makeRotationY(.025*Math.sin(e*2)).setPosition(0,e*.067,0)),t.setColorAt(e,new Rt(e%2?2214081:9502703));return t.computeBoundingSphere(),i.add(t),t}function P1(i){return new we({uniforms:{clock:i},transparent:!0,depthWrite:!1,vertexShader:`
      uniform float clock;
      attribute vec4 pigment;
      varying vec3 ember; varying float rim;
      void main(){
        vec3 p=position;
        float h=max(p.y,0.);
        float k=sin(p.x*12.1+p.z*3.97+clock*8.1-h*4.8);
        float d=sin(p.x*7.33+p.z*8.71-clock*13.1+h*5.83);
        p.x+=(.072*k+.032*d)*h*h;
        p.y+=h*(.071*k+.051*d);
        p.z+=h*.052*d;
        ember=vec3(h,pigment.g,.5+.26*k+.24*d);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        rim=clamp(dot(normalize(normalMatrix*normal),-normalize(eye.xyz)),0.,1.);
      }`,fragmentShader:`
      varying vec3 ember; varying float rim;
      void main(){
        float f=smoothstep(.0,.87,ember.x);
        vec3 tone=mix(vec3(2.,.447,.026),vec3(1.17,.063,.003),f);
        vec3 core=mix(vec3(1.8,1.45,.49),vec3(1.93,.703,.057),smoothstep(.0,.6,ember.x));
        float density=mix(.42,.95,smoothstep(.03,.71,rim))*(1.-.51*f);
        vec3 fire=mix(tone,core,smoothstep(.42,.81,ember.y))*(.75+.47*ember.z+.175*rim);
        gl_FragColor=vec4(fire,density);
        #include <colorspace_fragment>
      }`})}function I1(i){let t=new ae,e=new Float32Array(112*3);for(let a=0;a<112;a++)e[a*3]=(a+.5)/112,e[a*3+1]=Math.sin(131.17*a+.9),e[a*3+2]=Math.cos(44.49*a);t.setAttribute("position",new Ot(e,3));let n={value:650},s={value:0},r=new we({transparent:!0,depthWrite:!1,uniforms:{clock:i,pixels:n,surge:s},vertexShader:`
      uniform float clock,pixels,surge;
      varying vec4 glow;
      void main(){
        float seed=position.x;
        float phase=position.y;
        float off=position.z;
        bool sand=fract(seed*29.)>.219;
        float t=fract(seed*13.681+clock*(sand?5.13+phase*.25:1.1+.22*off));
        vec3 p;
        float diameter;
        if(sand){
          float a=(.019+.027*surge)+t*.012;
          float elapsed=t*.205;
          p=vec3(1.+a*phase,2.205-.97*elapsed-4.905*elapsed*elapsed,1.59+a*off);
          diameter=.014+.006*off+.005*surge;
          glow=vec4(mix(vec3(.572,.204,.051),vec3(1.24,.83,.265),phase*.46+.5),.97);
        }else{
          p=vec3(.415*phase+.088*t*sin(9.*t+phase),.76+.978*t+.127*t*off,1.74+.176*t+.043*off);
          diameter=.013+.006*phase;
          glow=vec4(1.73,.396+.46*t,.026,4.*t*(1.-t));
        }
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(.5*diameter*pixels*projectionMatrix[1][1]/max(.19,-eye.z),1.1,22.);
      }`,fragmentShader:`
      varying vec4 glow;
      void main(){
        vec2 uv=(gl_PointCoord-.5)*vec2(2.,1.43);
        gl_FragColor=vec4(glow.rgb,glow.a*(1.-smoothstep(.33,1.,dot(uv,uv))));
        #include <colorspace_fragment>
      }`}),o=new Nn(t,r);return o.onBeforeRender=a=>{n.value=a.domElement.height},o.visible=!1,o.frustumCulled=!1,o.renderOrder=1,o}function U1(i){let t={value:0},e={value:0},n=i.material;return n.onBeforeCompile=s=>{s.uniforms.cooling=t,s.uniforms.topPane=e,s.vertexShader=`uniform float topPane; varying vec4 pane;
`+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
 pane=vec4(position,step(topPane,float(gl_InstanceID)));`),s.fragmentShader=`uniform float cooling; varying vec4 pane;
`+s.fragmentShader.replace("#include <opaque_fragment>",`
        vec3 eye=normalize(vViewPosition);
        float edge=1.-clamp(dot(eye,normal),0.,1.);
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float band=1.-smoothstep(.012,.21,abs(ray.y+.092*sin(4.2*ray.x)-.32));
        float bevel=smoothstep(.019,.032,abs(pane.y));
        float vein=1.-smoothstep(.012,.102,abs(pane.x+.54*pane.z+ray.x*.413));
        vec3 body=outgoingLight/(vec3(1.)+.876*outgoingLight);
        outgoingLight=body*vec3(.25,.746,.81)+vec3(.249,.88,1.)*(.137+.198*band+.17*vein+.5*edge*edge+.132*bevel);
        float heated=cooling*pane.w*(1.-.53*bevel);
        outgoingLight=mix(outgoingLight,vec3(1.36,.319,.036)+vec3(.59,.43,.17)*vein,heated);
        #include <opaque_fragment>
      `)},{cooling:t,top:e}}var ta=class{constructor(t,e){this.forge=t,this.sheets=e,this.clock={value:0},this.fire=P1(this.clock),this.stream=I1(this.clock),t.add(this.stream),this.glass=U1(e),this.rotation=0,this.heat=0,this.burst=0}update(t,e,n,s){let{forge:r,sheets:o,stream:a}=this,c=t.queue>1e-5,l=Math.max(0,Math.floor(t.glass+1e-5)),h=n.position.distanceToSquared(r.position)<(s===2?20*20:12*12);if(this.clock.value=t.time,t.queue>this.queue&&(this.burst=1),this.queue=t.queue,this.burst=Math.max(0,this.burst-e*1.26),this.rotation=(this.rotation+(c?e*(.877+.071*t.kiln+1.53*this.burst):0))%(Math.PI*2),l>this.count&&this.count<6&&(this.heat=1),(!l||l<this.count)&&(this.heat=0),this.count=l,this.heat=Math.max(0,this.heat-e*.917),o.visible=l>0,o.count=Math.min(6,l),this.glass.top.value=o.count-1,this.glass.cooling.value=this.heat*.82,a.visible=!!(c&&h&&s&&r.visible&&r.heat),a.visible&&(a.geometry.setDrawRange(0,s===2?112:65),a.material.uniforms.surge.value=this.burst),!r.object){this.regulator=this.pointer=this.bound=null;return}if(r.visible&&(this.bound!==r.object&&(this.bound=r.object,this.regulator=this.bound.getObjectByName("regulator"),this.pointer=this.bound.getObjectByName("dialNeedle"),r.heat&&(r.heat.material=this.fire)),this.regulator&&(this.regulator.rotation.z=this.rotation),this.pointer)){let u=c?Ae.clamp(1-t.queue/Math.max(1e-5,t.batchTotal||t.queue),0,1):l?1:0;this.pointer.rotation.z=(.5-u)*3.77+(c?.021*Math.sin(21*t.time):0)}}};var ih=new E(-30,45,-21),nh=new E().crossVectors(new E(0,1,0),ih).normalize(),Cf=new E().crossVectors(ih,nh).normalize(),ea=class{constructor(t){this.light=new Mr(16770492,2.31),t.add(this.light,this.light.target),this.light.castShadow=!0;let{shadow:e}=this.light;Object.assign(e.camera,{left:-21,right:21,top:21,bottom:-21,near:1,far:110}),e.camera.updateProjectionMatrix(),e.mapSize.set(1024,1024),e.bias=-3e-4,e.normalBias=.024,this.cell=(e.camera.right-e.camera.left)/e.mapSize.x}follow(t,e){let n=Math.round(t*.5),s=Math.round(e*.5);if(this.x===n&&this.z===s)return!1;this.x=n,this.z=s;let r=this.light.target.position.set(n*2,0,s*2),o=this.cell,a=r.dot(nh),c=r.dot(Cf);return r.addScaledVector(nh,Math.round(a/o)*o-a),r.addScaledVector(Cf,Math.round(c/o)*o-c),this.light.position.copy(r).add(ih),!0}};var Pf={value:new Mt},sh=new WeakMap,L1=`
#ifdef USE_INSTANCING
  float bend=clamp(position.y,0.,1.15);
  float lag=dot(instanceMatrix[3].xz,vec2(.52,.779))+position.y*1.19;
  float sway=sin(wind.x*2.64+lag)+.314*sin(wind.x*5.9+lag*2.1);
  float movement=bend*bend*(.032+.114*wind.y);
  transformed.x+=movement*(.73+sway);
  transformed.y-=.257*movement*sway*sway;
  transformed.z+=.37*movement*sin(wind.x*2.64+lag+.8);
#else
  if(sail>.001){
     float lag=sail*6.38-position.z*.271;
     float sway=sin(wind.x*(4.72+wind.y)-lag);
     float amount=sail*(.117+.193*wind.y);
     transformed.z+=amount*(sway+.29*cos(wind.x*9.18-lag*1.83-position.y*2.6));
     transformed.y+=.58*amount*sin(wind.x*3.78-lag+1.77);
     transformed.x-=.21*amount*sway*sway;
  }
#endif
`;function Rf(i){if(sh.has(i))return sh.get(i);let t=i.clone();return t.onBeforeCompile=(e,n)=>{i.onBeforeCompile.call(t,e,n),e.uniforms.wind=Pf,e.vertexShader=`uniform vec2 wind;
#ifndef USE_INSTANCING
attribute float sail;
#endif
`+e.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
`+L1),i.isMeshLambertMaterial&&(e.vertexShader=e.vertexShader.replace("coord=position;",`
       coord=position;
       #ifdef USE_INSTANCING
       float seed=.5+.5*sin(instanceMatrix[3].x*5.21+instanceMatrix[3].z*3.05);
       if(abs(dye.w-7.)<.5){
         dye.rgb*=mix(vec3(.93,1.1,1.15),vec3(1.4,1.05,.71),seed);
         dye.rgb*=.86+.31*clamp(position.y*2.,0.,1.);
       }else{dye.g*=.77+seed*.64;}
       #endif
     `))},t.customProgramCacheKey=()=>i.customProgramCacheKey()+"-breeze-v1",sh.set(i,t),t}var D1=new cr({depthPacking:Xl});function rh(i){i.customDepthMaterial=Rf(D1),i.material=Rf(i.material)}function If(i,t){let e=i.getObjectByName("frame");if(!e)return;let n=e.geometry;if(!n.getAttribute("sail")){let s=n.attributes.position,r=new Uint8Array(s.count),o=t==="mill"?[[0,10.341,0,1.93]]:[[-6.6,En(-6.6,-11.4)+5.221,-11.4,1.727],[6.427,En(6.427,-10.7)+4.681,-10.7,1.727]];for(let a=0;a<s.count;a++)for(let[c,l,h,u]of o){let f=s.getX(a)-c,d=s.getY(a)-l,m=s.getZ(a)-h;if(f<=.066||d<-1.22||d>.185||Math.abs(m)>1.08)continue;let x=Math.hypot(f,m)/u;x<=1.06&&(r[a]=Math.round(255*Math.min(1,x)))}n.setAttribute("sail",new Ot(r,1,!0))}rh(e)}function Uf(i,t){Pf.value.set(i,t)}function es(i,t,e){if(e>0)return 0;let n=Math.min(ne-1.00001,Math.max(0,(t+Je*.5)*2)),s=Math.min($e-1.00001,Math.max(0,(e+He)*2)),r=Math.floor(s)*ne+Math.floor(n),o=n%1,a=s%1,c=i.h,l=o+a<=1?c[r]*(1-o-a)+c[r+1]*o+c[r+ne]*a:c[r+1+ne]*(o+a-1)+c[r+1]*(1-a)+c[r+ne]*(1-o);return Ee+l/Qi}var na=class{constructor(t){let e=t.geometry=t.geometry.clone();this.position=e.attributes.position.setUsage(pe),this.baseline=this.position.array.slice(),this.current=t,t.frustumCulled=!1}follow(t){let e=this.current;if(!e.visible)return;let{x:n,y:s,z:r}=e.position,o=e.rotation.y,a=e.scale.x,c=e.scale.y;if(this.version===t.revision&&this.x===n&&this.z===r&&this.y===s&&this.yaw===o&&this.w===a&&this.d===c)return;this.x=n,this.z=r,this.y=s,this.yaw=o,this.w=a,this.d=c,this.version=t.revision;let l=Math.cos(o),h=Math.sin(o),u=this.baseline,f=this.position;for(let d=0;d<f.count;d++){let m=u[3*d]*a,x=u[3*d+1]*c,g=n+l*m+h*x,p=r-h*m+l*x,y=es(t,g,p);f.setZ(d,u[3*d+2]+s-y-.05)}f.needsUpdate=!0}};var N1=new E(0,1,0),Lf=new E,Df=i=>Ae.clamp(i,-.29,.29);function ia(i,t,e){let n=i.object;if(!n||!i.exposed)return;let{x:s,y:r,z:o}=i.position,a=Math.max(Ee-.043,es(t,s,o)),l=Math.min(0,a+(e?.126:.196)-r);if(l<-1e-4){let u=e?.141:.204,f=(es(t,s-u,o)-es(t,s+u,o))/(2*u),d=(es(t,s,o-u)-es(t,s,o+u))/(2*u),m=i.rotation.y,x=Math.sin(m),g=Math.cos(m);Lf.set(Df(g*f-x*d),1,Df(g*d+x*f)).normalize(),n.quaternion.setFromUnitVectors(N1,Lf)}else n.quaternion.identity();if(n.position.y===l)return;let h=l-n.position.y;n.position.y=l,i.bounds&&(i.bounds.min.y+=h,i.bounds.max.y+=h)}var je=Uint8Array,Mn=Uint16Array,dh=Int32Array,sa=new je([0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0,0,0,0]),ra=new je([0,0,0,0,1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,0,0]),lh=new je([16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15]),Of=function(i,t){for(var e=new Mn(31),n=0;n<31;++n)e[n]=t+=1<<i[n-1];for(var s=new dh(e[30]),n=1;n<30;++n)for(var r=e[n];r<e[n+1];++r)s[r]=r-e[n]<<5|n;return{b:e,r:s}},Bf=Of(sa,2),kf=Bf.b,hh=Bf.r;kf[28]=258,hh[258]=28;var Vf=Of(ra,0),F1=Vf.b,Nf=Vf.r,uh=new Mn(32768);for(ie=0;ie<32768;++ie)hi=(ie&43690)>>1|(ie&21845)<<1,hi=(hi&52428)>>2|(hi&13107)<<2,hi=(hi&61680)>>4|(hi&3855)<<4,uh[ie]=((hi&65280)>>8|(hi&255)<<8)>>1;var hi,ie,Xn=function(i,t,e){for(var n=i.length,s=0,r=new Mn(t);s<n;++s)i[s]&&++r[i[s]-1];var o=new Mn(t);for(s=1;s<t;++s)o[s]=o[s-1]+r[s-1]<<1;var a;if(e){a=new Mn(1<<t);var c=15-t;for(s=0;s<n;++s)if(i[s])for(var l=s<<4|i[s],h=t-i[s],u=o[i[s]-1]++<<h,f=u|(1<<h)-1;u<=f;++u)a[uh[u]>>c]=l}else for(a=new Mn(n),s=0;s<n;++s)i[s]&&(a[s]=uh[o[i[s]-1]++]>>15-i[s]);return a},Li=new je(288);for(ie=0;ie<144;++ie)Li[ie]=8;var ie;for(ie=144;ie<256;++ie)Li[ie]=9;var ie;for(ie=256;ie<280;++ie)Li[ie]=7;var ie;for(ie=280;ie<288;++ie)Li[ie]=8;var ie,Rr=new je(32);for(ie=0;ie<32;++ie)Rr[ie]=5;var ie,z1=Xn(Li,9,0),O1=Xn(Li,9,1),B1=Xn(Rr,5,0),k1=Xn(Rr,5,1),oh=function(i){for(var t=i[0],e=1;e<i.length;++e)i[e]>t&&(t=i[e]);return t},On=function(i,t,e){var n=t/8|0;return(i[n]|i[n+1]<<8)>>(t&7)&e},ah=function(i,t){var e=t/8|0;return(i[e]|i[e+1]<<8|i[e+2]<<16)>>(t&7)},ph=function(i){return(i+7)/8|0},Gf=function(i,t,e){return(t==null||t<0)&&(t=0),(e==null||e>i.length)&&(e=i.length),new je(i.subarray(t,e))};var V1=["unexpected EOF","invalid block type","invalid length/literal","invalid distance","stream finished","no stream handler",,"no callback","invalid UTF-8 data","extra field too long","date not in range 1980-2099","filename too long","stream finishing","invalid zip data"],Bn=function(i,t,e){var n=new Error(t||V1[i]);if(n.code=i,Error.captureStackTrace&&Error.captureStackTrace(n,Bn),!e)throw n;return n},Hf=function(i,t,e,n){var s=i.length,r=n?n.length:0;if(!s||t.f&&!t.l)return e||new je(0);var o=!e,a=o||t.i!=2,c=t.i;o&&(e=new je(s*3));var l=function(qt){var Gt=e.length;if(qt>Gt){var I=new je(Math.max(Gt*2,qt));I.set(e),e=I}},h=t.f||0,u=t.p||0,f=t.b||0,d=t.l,m=t.d,x=t.m,g=t.n,p=s*8;do{if(!d){h=On(i,u,1);var y=On(i,u+1,3);if(u+=3,y)if(y==1)d=O1,m=k1,x=9,g=5;else if(y==2){var A=On(i,u,31)+257,T=On(i,u+10,15)+4,P=A+On(i,u+5,31)+1;u+=14;for(var z=new je(P),_=new je(19),S=0;S<T;++S)_[lh[S]]=On(i,u+S*3,7);u+=T*3;for(var F=oh(_),B=(1<<F)-1,H=Xn(_,F,1),S=0;S<P;){var Z=H[On(i,u,B)];u+=Z&15;var v=Z>>4;if(v<16)z[S++]=v;else{var O=0,Y=0;for(v==16?(Y=3+On(i,u,3),u+=2,O=z[S-1]):v==17?(Y=3+On(i,u,7),u+=3):v==18&&(Y=11+On(i,u,127),u+=7);Y--;)z[S++]=O}}var V=z.subarray(0,A),tt=z.subarray(A);x=oh(V),g=oh(tt),d=Xn(V,x,1),m=Xn(tt,g,1)}else Bn(1);else{var v=ph(u)+4,M=i[v-4]|i[v-3]<<8,R=v+M;if(R>s){c&&Bn(0);break}a&&l(f+M),e.set(i.subarray(v,R),f),t.b=f+=M,t.p=u=R*8,t.f=h;continue}if(u>p){c&&Bn(0);break}}a&&l(f+131072);for(var ot=(1<<x)-1,st=(1<<g)-1,Ft=u;;Ft=u){var O=d[ah(i,u)&ot],At=O>>4;if(u+=O&15,u>p){c&&Bn(0);break}if(O||Bn(2),At<256)e[f++]=At;else if(At==256){Ft=u,d=null;break}else{var q=At-254;if(At>264){var S=At-257,$=sa[S];q=On(i,u,(1<<$)-1)+kf[S],u+=$}var lt=m[ah(i,u)&st],ht=lt>>4;lt||Bn(3),u+=lt&15;var tt=F1[ht];if(ht>3){var $=ra[ht];tt+=ah(i,u)&(1<<$)-1,u+=$}if(u>p){c&&Bn(0);break}a&&l(f+131072);var Ct=f+q;if(f<tt){var Et=r-tt,Ht=Math.min(tt,Ct);for(Et+f<0&&Bn(3);f<Ht;++f)e[f]=n[Et+f]}for(;f<Ct;++f)e[f]=e[f-tt]}}t.l=d,t.p=Ft,t.b=f,t.f=h,d&&(h=1,t.m=x,t.d=m,t.n=g)}while(!h);return f!=e.length&&o?Gf(e,0,f):e.subarray(0,f)},ui=function(i,t,e){e<<=t&7;var n=t/8|0;i[n]|=e,i[n+1]|=e>>8},Er=function(i,t,e){e<<=t&7;var n=t/8|0;i[n]|=e,i[n+1]|=e>>8,i[n+2]|=e>>16},ch=function(i,t){for(var e=[],n=0;n<i.length;++n)i[n]&&e.push({s:n,f:i[n]});var s=e.length,r=e.slice();if(!s)return{t:Xf,l:0};if(s==1){var o=new je(e[0].s+1);return o[e[0].s]=1,{t:o,l:1}}e.sort(function(R,A){return R.f-A.f}),e.push({s:-1,f:25001});var a=e[0],c=e[1],l=0,h=1,u=2;for(e[0]={s:-1,f:a.f+c.f,l:a,r:c};h!=s-1;)a=e[e[l].f<e[u].f?l++:u++],c=e[l!=h&&e[l].f<e[u].f?l++:u++],e[h++]={s:-1,f:a.f+c.f,l:a,r:c};for(var f=r[0].s,n=1;n<s;++n)r[n].s>f&&(f=r[n].s);var d=new Mn(f+1),m=fh(e[h-1],d,0);if(m>t){var n=0,x=0,g=m-t,p=1<<g;for(r.sort(function(A,T){return d[T.s]-d[A.s]||A.f-T.f});n<s;++n){var y=r[n].s;if(d[y]>t)x+=p-(1<<m-d[y]),d[y]=t;else break}for(x>>=g;x>0;){var v=r[n].s;d[v]<t?x-=1<<t-d[v]++-1:++n}for(;n>=0&&x;--n){var M=r[n].s;d[M]==t&&(--d[M],++x)}m=t}return{t:new je(d),l:m}},fh=function(i,t,e){return i.s==-1?Math.max(fh(i.l,t,e+1),fh(i.r,t,e+1)):t[i.s]=e},Ff=function(i){for(var t=i.length;t&&!i[--t];);for(var e=new Mn(++t),n=0,s=i[0],r=1,o=function(c){e[n++]=c},a=1;a<=t;++a)if(i[a]==s&&a!=t)++r;else{if(!s&&r>2){for(;r>138;r-=138)o(32754);r>2&&(o(r>10?r-11<<5|28690:r-3<<5|12305),r=0)}else if(r>3){for(o(s),--r;r>6;r-=6)o(8304);r>2&&(o(r-3<<5|8208),r=0)}for(;r--;)o(s);r=1,s=i[a]}return{c:e.subarray(0,n),n:t}},Cr=function(i,t){for(var e=0,n=0;n<t.length;++n)e+=i[n]*t[n];return e},Wf=function(i,t,e){var n=e.length,s=ph(t+2);i[s]=n&255,i[s+1]=n>>8,i[s+2]=i[s]^255,i[s+3]=i[s+1]^255;for(var r=0;r<n;++r)i[s+r+4]=e[r];return(s+4+n)*8},zf=function(i,t,e,n,s,r,o,a,c,l,h){ui(t,h++,e),++s[256];for(var u=ch(s,15),f=u.t,d=u.l,m=ch(r,15),x=m.t,g=m.l,p=Ff(f),y=p.c,v=p.n,M=Ff(x),R=M.c,A=M.n,T=new Mn(19),P=0;P<y.length;++P)++T[y[P]&31];for(var P=0;P<R.length;++P)++T[R[P]&31];for(var z=ch(T,7),_=z.t,S=z.l,F=19;F>4&&!_[lh[F-1]];--F);var B=l+5<<3,H=Cr(s,Li)+Cr(r,Rr)+o,Z=Cr(s,f)+Cr(r,x)+o+14+3*F+Cr(T,_)+2*T[16]+3*T[17]+7*T[18];if(c>=0&&B<=H&&B<=Z)return Wf(t,h,i.subarray(c,c+l));var O,Y,V,tt;if(ui(t,h,1+(Z<H)),h+=2,Z<H){O=Xn(f,d,0),Y=f,V=Xn(x,g,0),tt=x;var ot=Xn(_,S,0);ui(t,h,v-257),ui(t,h+5,A-1),ui(t,h+10,F-4),h+=14;for(var P=0;P<F;++P)ui(t,h+3*P,_[lh[P]]);h+=3*F;for(var st=[y,R],Ft=0;Ft<2;++Ft)for(var At=st[Ft],P=0;P<At.length;++P){var q=At[P]&31;ui(t,h,ot[q]),h+=_[q],q>15&&(ui(t,h,At[P]>>5&127),h+=At[P]>>12)}}else O=z1,Y=Li,V=B1,tt=Rr;for(var P=0;P<a;++P){var $=n[P];if($>255){var q=$>>18&31;Er(t,h,O[q+257]),h+=Y[q+257],q>7&&(ui(t,h,$>>23&31),h+=sa[q]);var lt=$&31;Er(t,h,V[lt]),h+=tt[lt],lt>3&&(Er(t,h,$>>5&8191),h+=ra[lt])}else Er(t,h,O[$]),h+=Y[$]}return Er(t,h,O[256]),h+Y[256]},G1=new dh([65540,131080,131088,131104,262176,1048704,1048832,2114560,2117632]),Xf=new je(0),H1=function(i,t,e,n,s,r){var o=r.z||i.length,a=new je(n+o+5*(1+Math.ceil(o/7e3))+s),c=a.subarray(n,a.length-s),l=r.l,h=(r.r||0)&7;if(t){h&&(c[0]=r.r>>3);for(var u=G1[t-1],f=u>>13,d=u&8191,m=(1<<e)-1,x=r.p||new Mn(32768),g=r.h||new Mn(m+1),p=Math.ceil(e/3),y=2*p,v=function(Be){return(i[Be]^i[Be+1]<<p^i[Be+2]<<y)&m},M=new dh(25e3),R=new Mn(288),A=new Mn(32),T=0,P=0,z=r.i||0,_=0,S=r.w||0,F=0;z+2<o;++z){var B=v(z),H=z&32767,Z=g[B];if(x[H]=Z,g[B]=H,S<=z){var O=o-z;if((T>7e3||_>24576)&&(O>423||!l)){h=zf(i,c,0,M,R,A,P,_,F,z-F,h),_=T=P=0,F=z;for(var Y=0;Y<286;++Y)R[Y]=0;for(var Y=0;Y<30;++Y)A[Y]=0}var V=2,tt=0,ot=d,st=H-Z&32767;if(O>2&&B==v(z-st))for(var Ft=Math.min(f,O)-1,At=Math.min(32767,z),q=Math.min(258,O);st<=At&&--ot&&H!=Z;){if(i[z+V]==i[z+V-st]){for(var $=0;$<q&&i[z+$]==i[z+$-st];++$);if($>V){if(V=$,tt=st,$>Ft)break;for(var lt=Math.min(st,$-2),ht=0,Y=0;Y<lt;++Y){var Ct=z-st+Y&32767,Et=x[Ct],Ht=Ct-Et&32767;Ht>ht&&(ht=Ht,Z=Ct)}}}H=Z,Z=x[H],st+=H-Z&32767}if(tt){M[_++]=268435456|hh[V]<<18|Nf[tt];var qt=hh[V]&31,Gt=Nf[tt]&31;P+=sa[qt]+ra[Gt],++R[257+qt],++A[Gt],S=z+V,++T}else M[_++]=i[z],++R[i[z]]}}for(z=Math.max(z,S);z<o;++z)M[_++]=i[z],++R[i[z]];h=zf(i,c,l,M,R,A,P,_,F,z-F,h),l||(r.r=h&7|c[h/8|0]<<3,h-=7,r.h=g,r.p=x,r.i=z,r.w=S)}else{for(var z=r.w||0;z<o+l;z+=65535){var I=z+65535;I>=o&&(c[h/8|0]=l,I=o),h=Wf(c,h+1,i.subarray(z,I))}r.i=o}return Gf(a,0,n+ph(h)+s)};var W1=function(i,t,e,n,s){if(!s&&(s={l:1},t.dictionary)){var r=t.dictionary.subarray(-32768),o=new je(r.length+i.length);o.set(r),o.set(i,r.length),i=o,s.w=r.length}return H1(i,t.level==null?6:t.level,t.mem==null?s.l?Math.ceil(Math.max(8,Math.min(13,Math.log(i.length)))*1.5):20:12+t.mem,e,n,s)};var X1=function(i,t){return((i[0]&15)!=8||i[0]>>4>7||(i[0]<<8|i[1])%31)&&Bn(6,"invalid zlib data"),(i[1]>>5&1)==+!t&&Bn(6,"invalid zlib data: "+(i[1]&32?"need":"unexpected")+" dictionary"),(i[1]>>3&4)+2};function qf(i,t){return W1(i,t||{},0,0)}function Yf(i,t){return Hf(i,{i:2},t&&t.out,t&&t.dictionary)}function Zf(i,t){return Hf(i.subarray(X1(i,t&&t.dictionary),-4),{i:2},t&&t.out,t&&t.dictionary)}var q1=typeof TextDecoder!="undefined"&&new TextDecoder,Y1=0;try{q1.decode(Xf,{stream:!0}),Y1=1}catch{}var mh=i=>Array.isArray(i)&&i.length===3&&i.every(Number.isFinite);function Pr(i){let t=i.indexOf(10);if(t<1||t>65536)throw Error("mesh directory");let e=JSON.parse(new TextDecoder().decode(i.subarray(0,t)));if(!Array.isArray(e)||!e.length)throw Error("mesh records");let n=t+1,s=[];for(let r of e){let{n:o,c:a,lo:c,scale:l,pivot:h,name:u}=r;if(!mh(c)||!mh(l)||!mh(h)||!u||typeof u!="string"||!Number.isInteger(o)||o<1||o>5e5||!Number.isInteger(a)||a<3||a%3||a>3e6||!Number.isInteger(r.bytes)||r.bytes<1||n+r.bytes>i.length)throw Error("mesh counts");let f=o>65535?Uint32Array:Uint16Array,d=a*f.BYTES_PER_ELEMENT,m=new Uint8Array(d+o*14),x=Zf(i.subarray(n,n+r.bytes),{out:m});if(n+=r.bytes,x.length!==m.length)throw Error("mesh length");let g=new ArrayBuffer(d+20*o),p=new Uint16Array(x.buffer,x.byteOffset+d,o*3),y=new Float32Array(g,0,o*3);for(let P=0;P<y.length;P+=3)y[P]=c[0]+p[P]*l[0],y[P+1]=c[1]+p[P+1]*l[1],y[P+2]=c[2]+p[P+2]*l[2];let v=new Uint8Array(g,12*o);v.set(x.subarray(0,d)),v.set(x.subarray(d+6*o),d);let M=new f(g,12*o,a),R=new Int8Array(g,12*o+d,3*o),A=new Uint8Array(g,15*o+d,4*o),T=new Uint8Array(g,19*o+d,o);s.push({name:u,pivot:h,lo:c,scale:l,index:M,position:y,normal:R,pigment:A,access:T})}if(n!==i.length)throw Error("mesh boundary");return s}var oa=class{constructor(t=3500,e=8e3){this.pending=new Map,this.timeout=t,this.idle=e,this.serial=0}decode(t){if(this.disabled||typeof Worker=="undefined"||t.length<12288)return Pr(t);if(!this.worker)try{let n=this.worker=new Worker(new URL("./meshDecode.worker.js",import.meta.url),{type:"module"});n.onmessage=({data:s})=>{let r=this.pending.get(s==null?void 0:s.ticket);!r||this.worker!==n||(this.pending.delete(s.ticket),clearTimeout(r.timer),s.error||!Array.isArray(s.parts)||!s.parts.length?r.reject(Error("mesh data")):r.resolve(s.parts),this.pending.size||(this.stopTimer=setTimeout(()=>this.stop(),this.idle)))},n.onerror=n.onmessageerror=s=>{var r;(r=s.preventDefault)==null||r.call(s),this.worker===n&&this.stop(!0)}}catch{return this.stop(!0),Pr(t)}clearTimeout(this.stopTimer);let e=++this.serial;return new Promise((n,s)=>{let r=setTimeout(()=>this.stop(!0),this.timeout);this.pending.set(e,{resolve:n,reject:s,bytes:t,timer:r});try{this.worker.postMessage({ticket:e,bytes:t})}catch{this.stop(!0)}})}stop(t=!1){var e;clearTimeout(this.stopTimer),this.disabled=t,(e=this.worker)==null||e.terminate(),this.worker=null;for(let n of this.pending.values()){clearTimeout(n.timer);try{n.resolve(Pr(n.bytes))}catch(s){n.reject(s)}}this.pending.clear()}};var Z1=new oa,jf=new URL("../vault/",import.meta.url).href,aa=new Map,Bs=!1,Jf=Promise.resolve(),$f=(i,t,e)=>{let n=new Ei(new Uint8Array([i,t,e,255]),1,1);return n.needsUpdate=!0,n};function J1(i,t){return jf+i+(t?i==="firmament"?".webp":".png":"-s.webp")}function vh(i,t,e){if(t.large===e&&t.loaded)return Promise.resolve();let n=++t.generation;return new Promise(s=>{new Xo().load(J1(i,e),r=>{if(t.generation!==n||t.loaded&&Bs!==e){r.dispose(),s();return}let o=i==="firmament";r.wrapS=Yi,r.wrapT=o?ri:Yi,r.flipY=!1,o&&(r.colorSpace=xn),r.anisotropy=o?1:i==="quartz"||i==="dune"?e?4:2:e?2:1,r.needsUpdate=!0,t.value.dispose(),t.value=r,t.large=e,t.loaded=!0,s()},void 0,()=>{console.warn("Surface fallback",i),s()})})}function Kf(i,t){Jf=Jf.then(async()=>{!Bs||t.large||(await new Promise(e=>setTimeout(e,60)),Bs&&await vh(i,t,!0))})}function kn(i){if(!aa.has(i)){let t={value:i==="firmament"?$f(81,160,228):$f(128,128,128),generation:0};aa.set(i,t),typeof document!="undefined"&&vh(i,t,!1).then(()=>{Bs&&Kf(i,t)})}return aa.get(i)}function Qf(i){if(i!==Bs){Bs=i;for(let[t,e]of aa)e.loaded&&(e.generation++,e.large!==i&&(i?Kf(t,e):vh(t,e,!1)))}}var gh;function $1(){if(gh)return gh;let i=new _n,t=kn("craft");return i.onBeforeCompile=e=>{e.uniforms.craftAtlas=t,e.vertexShader=`
      attribute vec4 pigment;
      attribute float access;
      varying vec4 dye;
      varying vec3 coord;
      varying vec3 localN;
      varying float ao;
    `+e.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      dye=vec4(pigment.rgb*pigment.rgb, floor(pigment.a*255.+.5));
      coord=position;
      localN=normal;
      ao=access;
    `),e.fragmentShader=`
      uniform sampler2D craftAtlas;
      varying vec4 dye;
      varying vec3 coord;
      varying vec3 localN;
      varying float ao;
    `+e.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 nAxis=abs(localN);
      vec2 planar=nAxis.y>max(nAxis.x,nAxis.z)?coord.xz:nAxis.x>nAxis.z?coord.zy:coord.xy;
      float kind=dye.w;
      bool rock=kind<.5;
      bool lumber=abs(kind-1.)<.5;
      bool cloth=abs(kind-3.)<.5 || abs(kind-8.)<.5;
      bool visor=abs(kind-5.)<.5 || kind>10.5;
      bool metal=abs(kind-2.)<.5 || abs(kind-9.)<.5;
      bool glowing=abs(kind-6.)<.5;
      vec2 tile=rock ? vec2(0.) : lumber ? vec2(1.,0.) : cloth ? vec2(1.) : vec2(0.,1.);
      vec2 st=planar*(rock?.384:lumber?.674:cloth?2.54:1.62);
      vec2 at=.5*tile+.003+.494*fract(st);
      vec3 pattern=textureGrad(craftAtlas,at,dFdx(st)*.494,dFdy(st)*.494).rgb;
      float wear=smoothstep(.57,.93,pattern.g);
      vec3 base=mix(dye.rgb,vec3(.47,.366,.265),wear*(metal?.48:abs(kind-4.)<.5?.29:0.));
      float intensity=(visor||glowing)?0.:rock?1.13:lumber?1.44:cloth?.84:.77;
      float clarity=max(.2,1.+(pattern.r-.51)*intensity);
      diffuseColor.rgb = base*clarity*vec3(ao,ao*ao*.36+.64*ao,ao*ao*.48+.52*ao);
    `).replace("#include <opaque_fragment>",`
      vec3 sight = normalize(vViewPosition);
      float rim = 1.-clamp(dot(normal,sight),0.,1.);
      vec3 reflected = inverseTransformDirection(reflect(-sight,normal),viewMatrix);
      float strip=pow(max(0.,1.-abs(reflected.y-.61)),9.);
      if (visor) {
        outgoingLight+=ao*(mix(vec3(.01,.06,.11),vec3(.18,.52,.64),smoothstep(-.12,.88,reflected.y))*.54
          +vec3(.83,.97,1.)*(strip*.74+rim*rim*.56));
      } else if(glowing) {
        outgoingLight+=dye.rgb*vec3(1.11,1.13,1.19);
      } else {
        vec3 gleam=mix(vec3(.63,.77,.93),vec3(1.,.68,.31),step(8.5,kind));
        float gloss=metal?.62:abs(kind-4.)<.5?.31:cloth?.045:.037;
        outgoingLight+=gleam*gloss*ao*(strip+rim*rim*.27)*(.97-pattern.b*.64);
      }
      #include <opaque_fragment>
    `)},gh=i,i}function j1(i,t=$1()){let e=new Le;for(let{lo:n,scale:s,pivot:r,name:o,position:a,index:c,normal:l,pigment:h,access:u}of i){let f=new ae;f.setIndex(new Ot(c,1)),f.setAttribute("position",new Ot(a,3)),f.setAttribute("normal",new Ot(l,3,!0)),f.setAttribute("pigment",new Ot(h,4,!0)),f.setAttribute("access",new Ot(u,1,!0)),f.boundingBox=new Oe(new E(...n),new E(...s).multiplyScalar(65535).add(new E(...n))),f.boundingSphere=f.boundingBox.getBoundingSphere(new Pe);let d=new de(f,t);d.castShadow=d.receiveShadow=!0,d.name=o,d.position.fromArray(r),e.add(d)}return e}var Di=new Map,xh=new WeakMap;async function K1(i){let t;for(let e=0;e<2;e++){try{let n=await fetch(jf+i+".bin");if(n.ok)return new Uint8Array(await n.arrayBuffer());if(n.status===404)break}catch(n){t=n}e||await new Promise(n=>setTimeout(n,128))}throw t||Error(i)}function td(i){let t=Di.get(i);return t?(Di.delete(i),Di.set(i,t)):(t={users:0},t.job=K1(i).then(async e=>(t.model=j1(await Z1.decode(e)),t.model)).catch(e=>{throw Di.delete(i),e}),Di.set(i,t)),t}function Q1(){let i=0;for(let t of Di.values())!t.users&&t.model&&i++;if(!(i<=5)){for(let[t,e]of Di)if(!(e.users||!e.model)&&(Di.delete(t),e.model.traverse(n=>{var s;return(s=n.geometry)==null?void 0:s.dispose()}),--i<=5))break}}function _e(i){i&&(i.traverse(t=>{var n;t.isInstancedMesh&&t.dispose(),(n=t.userData)!=null&&n.uniqueGeometry&&t.geometry.dispose();let e=xh.get(t);e&&(e.users--,xh.delete(t))}),Q1())}async function fi(i){let t=td(i);t.users++;try{let e=(await t.job).clone();return xh.set(e,t),e}catch(e){throw t.users--,e}}function yh(i={},t=1){if(typeof Image=="undefined")return;for(let n of["quartz","dune","firmament","craft","strata"])kn(n);let e=[];i.car&&e.push("car"+i.car+(t===0?"-s":""),"drive"),i.driving?e.push("cabin"):i.carry?e.push("glove","parcel"):i.tool?e.push("grip","tool"+i.tool):e.push("glove"),e.push(t===2?"canyon":"canyon-s","ship",t===2?"deck":"deck-s",t===0?"mill-s":"mill","arch-s"),(i.z||0)>-16&&e.push(t===0?"kiln-s":"kiln",t===0?"buyer-s":"buyer","shop-s");for(let n of e)td(n).job.catch(()=>{})}var Ir;function ed(){if(Ir)return Ir;Ir=new _n;let i=kn("strata");return Ir.onBeforeCompile=t=>{t.uniforms.strata=i,t.vertexShader=`
    attribute vec4 pigment;
    attribute float access;
    varying vec3 fault;
    varying vec3 rockColor;
    varying vec3 absN;
    `+t.vertexShader.replace("#include <begin_vertex>",`
      #include <begin_vertex>
      fault=position;
      absN=abs(normal);
      rockColor=pigment.rgb*pigment.rgb*vec3(access,access*access*.4+.6*access,access*access*.55+.45*access);
    `),t.fragmentShader=`
      uniform sampler2D strata;
      varying vec3 rockColor;
      varying vec3 fault;
      varying vec3 absN;
    `+t.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec2 st=absN.y>max(absN.x,absN.z)?fault.xz:absN.x>absN.z?fault.zy:fault.xy;
      float f=sin(fault.z*.154+fault.x*.219)*.47+sin(fault.x*.71-fault.z*.321)*.21;
      float line=fault.y+f;
      vec3 lamina=texture2D(strata,vec2(st.x*.035,line*.059)).rgb;
      float grain=texture2D(strata,st*.176).r;
      float seam=1.-smoothstep(.008,.085,abs(fract(line*.384)-.5));
      float tone=.991+.97*(lamina.r-.5)+.67*(grain-.5)+.047*sin(line*5.81)-seam*.11;
      diffuseColor.rgb=rockColor*tone*mix(vec3(.59,.52,.57),vec3(1.04,1.02,.97),smoothstep(-4.,11.,fault.y));
    `)},Ir}var bn=class extends Le{constructor(t,e,n,s,r,o=0,a=15,c=105){super(),this.asset=e,this.position.set(n,s,r),this.rotation.y=o,this.range=a,this.max=c,this.lastCheck=0,t.add(this)}async show(t){var n,s;let e=this.asset+(t===1?"-s":"");if(this.request!==e){this.request=e;try{let r=await fi(e);if(this.request!==e){_e(r);return}if(this.object&&(this.remove(this.object),_e(this.object)),this.object=r,this.add(r),this.keeper=r.getObjectByName("keeper"),this.wheel=r.getObjectByName("wheel"),this.heat=r.getObjectByName("heat"),this.propeller=r.getObjectByName("propeller"),this.dial=r.getObjectByName("clockwork"),this.detail=t,(this.asset==="mill"||this.asset==="pilgrims")&&If(r,this.asset),this.asset==="canyon")for(let o of r.children)o.material=ed();this.asset!=="ship"&&(this.updateWorldMatrix(!0,!0),this.bounds=new Oe().setFromObject(r,["kiln","buyer","shop","stores"].includes(this.asset)).expandByScalar(this.wheel?2.2:.24)),this.heat&&(this.heat.castShadow=!1),(n=this.ready)==null||n.call(this)}catch{if(this.request===e){if(t===1&&!this.object)return this.show(2);console.warn("Could not load model",e),(s=this.failed)==null||s.call(this)}}}}tick(t,e,n,s){let r=e.time;if(r>=this.lastCheck||this.lastCheck-r>.33){this.lastCheck=r+.26;let o=t.position.distanceTo(this.position);if(this.inRange=o<this.max,this.inRange){let a=this.range*(n===0?.41:n===1?.72:1),c=n<2&&(this.terrain||this.wide||n===0&&this.range>0&&o>4.6),l=!this.range||o<a+(this.detail===2?3:0);this.show(!c&&l?2:1)}else this.object&&o>this.max+12&&(this.remove(this.object),_e(this.object),this.object=this.keeper=this.heat=this.wheel=this.dial=null,this.request=null)}if(this.visible=this.inRange&&(!this.bounds||s.intersectsBox(this.bounds)),!!this.visible){if(this.keeper){let o=t.position.x-this.position.x,a=t.position.z-this.position.z,c=Math.atan2(o,a)-this.rotation.y,l=Math.atan2(Math.sin(c),Math.cos(c));this.keeper.rotation.y+=(Ae.clamp(l,-.62,.62)-this.keeper.rotation.y)*.076,this.keeper.position.y=1.754+Math.sin(r*2.3)*.018,this.keeper.rotation.z=Math.sin(1.17*r)*.047}if(this.heat){let o=e.queue>0;this.heat.scale.y=(o?1:.56)*(.933+.081*Math.sin(r*10)+.058*Math.cos(r*24)),this.heat.rotation.y=.048*Math.sin(7*r)}this.wheel&&(this.wheel.rotation.z=r*-.303),this.dial&&(this.dial.rotation.z=r*.088),this.propeller&&(this.propeller.rotation.x=r*4.31)}}};function nd(i,t){let e=i.scene,n=(...c)=>{let l=new bn(e,...c);return i.props.push(l),l.ready=()=>{i.shadowDirty=!0},l},s=n("shop",-2,0,9.5,Math.PI,15,75),r=n("buyer",4,0,2.5,-2.24,14,75),o=n("deck",0,0,0,0,17,80),a=n("kiln",-4,.08,2.5,2.43,18,88);i.forge=a,o.wide=!0,n("stores",0,0,0,0,0,36).wide=!0,t(e,"装备工坊",-2,2.821,7.395,Math.PI,2.82),t(e,"玻璃收购",4+2.082*Math.sin(-2.24),2.817,2.5+2.082*Math.cos(-2.24),-2.24,2.82),t(e,"交车位",2.07,2.83,11.75,Math.PI,1.93),t(e,"玻璃熔炉",-3.364,3.236,1.784,2.43,2.06),i.ready=Promise.all([o.show(i.tier===2?2:1),a.show(1),r.show(1),s.show(1)])}function qn(i,t,e,n,s,r,o=0){if(!qn.material){let l=new Uint8Array(36864);for(let u=0;u<96;u++)for(let f=0;f<96;f++){let d=Math.hypot((f-47.5)/48,(u-47.5)/48),m=(u*96+f)*4;l.set([255,255,255,Math.round(206*Ae.smoothstep(1-d,0,.78))],m)}let h=new Ei(l,96,96);h.magFilter=ln,h.needsUpdate=!0,qn.material=new vn({map:h,color:3677976,transparent:!0,opacity:.62,depthWrite:!1}),qn.geo=new yn}let a=new de(qn.geo,qn.material);return a.position.set(t,e,n),a.rotation.set(-Math.PI/2,o,0,"YXZ"),a.scale.set(s,r,1),i.add(a),a}var id=[[-12,-16,1.967],[-6.6,-11.4,.843],[6.427,-10.7,.814],[-9.891,-24.23,1.017],[15.2,-32.89,1.264],[-14.6,-32.19,1.012],[19.2,-57.62,1.214],[-14.52,-83.53,1.47],[-7.79,2.86,1.218],[-7.9,4.587,1.227],[6.695,2.697,.951]],sd=[[13,1.68,-17,-.42,1],[-26.5,.34,-65,.28,1.27],[0,.1,-105,0,1.837]];for(let[i,,t,e,n]of sd)for(let s of[-1,1])id.push([i+6.18*s*n*Math.cos(e),t-6.18*s*n*Math.sin(e),1.361*n]);function rd(i){function t(...r){let o=new bn(i.scene,...r);return i.props.push(o),o.ready=()=>{i.shadowDirty=!0,["canyon","ship","scenery"].includes(o.asset)&&o.traverse(a=>{a.castShadow=!1,a.receiveShadow=!1})},o}let e=t("canyon",0,0,-.01,0,155,245);e.terrain=!0;let n=t("mill",-12,2.574,-16,.437,33,104);t("pilgrims",0,0,0,0,0,171).wide=!0,t("scenery",0,0,0,0,19,72).wide=!0;for(let[r,o,a,c,l]of sd)t("arch",r,o,a,c,29*l,147).scale.setScalar(l);let s=t("ship",1,11,-56,0,0,134);s.scale.setScalar(2.14),i.ship=s,i.ready=Promise.all([i.ready,e.show(i.tier===2?2:1),n.show(i.tier===0?1:2)]),i.clusters=new _h(i)}function ty(){let i=[...rn.map(([,a,c])=>[a,c,1.67]),...wr.map(([a,c])=>[a,c,1.62]),...Sr.map(({x:a,z:c})=>[a,c,.71]),...Tr.map(({x:a,z:c})=>[a,c,.51]),...id],t=84937,e=()=>(t=t*16807%2147483647)/2147483647,n=[],s=[],r=[];for(let a=0;a<109;a++){let[c,l]=a<6?[[-4.61,-4.94],[4.982,-5.12],[6.72,-8.984],[-8.6,-12.5],[8.6,-18.411],[-9.63,-16.013]][a]:a<56?[(a%2?1:-1)*(42.3+e()*5.76),11-119*e()]:[(a%2?1:-1)*(6.3+34*e()),-6.5-104*e()],h=e();(a<6||a%2===1)&&n.push([c+.851,l-.255,.55+h*.72,e()*6.28]),(a===3||a===4||a>5&&a%5===1)&&s.push([c-.934,l+.162,.547+h*.596,e()*5]),r.push([c,l,.52+h*(a<6?.423:a<56?2.541:.734),h*8])}let o=[["scree",r],["aloe",n],["saguaro",s]];for(let[a,c]of o){let l={scree:1.51,aloe:.71,saguaro:.91}[a];for(let h=c.length-1;h>=0;h--){let[u,f,d]=c[h];i.some(([m,x,g])=>(u-m)**2+(f-x)**2<(g+d*l)**2)?c.splice(h,1):c[h].push(En(u,f))}}return o}var _h=class{constructor(t){this.world=t,this.dummy=new ye,this.layers=[],this.assets=ty(),this.setQuality(t.tier)}setQuality(t){let e=t===0;if(this.small===e)return;this.small=e;let n=this.generation=(this.generation||0)+1;this.assets.forEach(([s,r],o)=>this.create(s,r,o,n))}async create(t,e,n,s){try{let r=await fi(t+(this.small?"-s":""));if(s!==this.generation){_e(r);return}let o=r.children[0],a=new Ze(o.geometry,o.material,e.length);a.frustumCulled=!1,a.count=0,t==="aloe"&&rh(a),a.castShadow=t!=="scree",a.receiveShadow=!0,a.instanceMatrix.setUsage(pe);let c=this.layers[n];c&&(this.world.scene.remove(c.mesh),c.mesh.dispose(),_e(c.prototype)),this.layers[n]={mesh:a,data:e,prototype:r,rootDepth:t==="scree"?1.97:t==="aloe"?.45:.83},this.world.scene.add(a),this.world.shadowDirty=!0,this.revision=-1}catch{}}tick(t,e){var l;this.tier!==e&&this.setQuality(e);let n=this.world.t,s=t.position;if(this.x!=null&&Math.abs(s.x-this.x)+Math.abs(s.z-this.z)<1.06&&this.tier===e&&this.aspect===t.aspect&&Math.abs(t.rotation.x-this.pitch)<.109&&this.revision===n.revision&&Math.abs(t.rotation.y-this.yaw)<.128)return;this.x=s.x,this.z=s.z,this.tier=e,this.revision=n.revision,this.yaw=t.rotation.y,this.aspect=t.aspect,this.pitch=t.rotation.x;let r=[22,34,46][e]**2,o=this.dummy,a=this.world.tiles.frustum,c=(l=this.sphere)!=null?l:this.sphere=new Pe;for(let h of this.layers){if(!h)continue;let{mesh:u,data:f,rootDepth:d}=h,m=0;for(let[x,g,p,y,v]of f){if((s.x-x)**2+(s.z-g)**2>r)continue;let M=n.at(x,g);if(M<=-4.92)continue;let R=p*(1-Ae.smoothstep(v-M,.12*p,d*p));R<.04||(c.center.set(x,M+.6*R,g),c.radius=2.2*R+2,a.intersectsSphere(c)&&(o.position.set(x,M-.043*R,g),o.rotation.set(0,y,0),o.scale.setScalar(R),o.updateMatrix(),u.setMatrixAt(m++,o.matrix)))}u.count=m,u.visible=m!==0,m&&(u.instanceMatrix.clearUpdateRanges(),u.instanceMatrix.addUpdateRange(0,m*16),u.instanceMatrix.needsUpdate=!0)}}};function od(i,t){let e=new Le;i.add(e),e.position.set(0,Ee,-104);let n=new bn(e,"dome",0,0,0),s=new bn(e,"garden",0,0,0),r=new de(new li(8.299,48,18,0,2*Math.PI,0,Math.PI/2),new gr({color:5825237,transparent:!0,opacity:.124,depthWrite:!1,specular:14680063,shininess:83,side:cn,forceSinglePass:!0}));r.position.y=5.37,r.scale.y=1.015,e.add(r);let o=new de(new Ho(7.845,56),new we({uniforms:{phase:{value:0},sky:kn("firmament")},vertexShader:`
      varying vec3 terrain;
      void main(){
        terrain=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(terrain,1.);
      }`,fragmentShader:`
      uniform sampler2D sky;
      uniform float phase;
      varying vec3 terrain;
      void main(){
        vec2 p=terrain.xz+vec2(0.,104.);
        float r=length(p);
        float a=sin(5.56*p.x+3.77*p.y+phase*2.)*.54+cos(6.91*p.y-phase*1.81)*.3+sin(r*11.-phase*4.)*.42;
        float b=sin(7.33*p.y+phase*1.62)*.52+cos(5.65*p.x+1.25*p.y+phase*2.42)*.42;
        vec3 n=normalize(vec3(.083*a,1.,.093*b));
        vec3 eye=normalize(cameraPosition-terrain);
        vec3 reflection=reflect(-eye,n);
        vec3 cloud=texture2D(sky,vec2(atan(reflection.z,reflection.x)*.1591549431,(1.-reflection.y)*.884956)).rgb;
        float f=1.-max(.0,dot(n,eye));
        float caustic=pow(max(0.,1.-abs(a*.5+b*.67)),9.);
        vec3 hue=mix(vec3(.008,.244,.266),vec3(.046,.639,.451),smoothstep(1.1,7.6,r));
        gl_FragColor=vec4(mix(hue,cloud,.13+.64*f*f)+caustic*.093,1.);
        #include <colorspace_fragment>
      }`}));o.rotation.x=-Math.PI/2,o.position.y=.076,e.add(o);let a,c,l;return n.ready=()=>{l=n.object.getObjectByName("orrery"),t.shadowDirty=!0},s.ready=()=>{c=-1,t.shadowDirty=!0},(h,u,f)=>{let d=u.position.distanceTo(e.position);if(e.visible=d<102,!e.visible)return;let m=f!==0&&d<35?2:1;a!==m&&(a=m,n.show(m),s.show(m)),l&&(l.rotation.y=.34*h),o.material.uniforms.phase.value=h%8192;let x=t.t;if(s.object&&c!==x.revision){c=x.revision;for(let g of s.object.children){let p=g.position;g.name.startsWith("palm")&&(p.y=Math.max(.147,x.at(p.x,p.z-104)-Ee+.092)),g.name==="font"&&(p.y=t.markers[5].y-Ee+.231)}}}}var Mh=11,ey=Ae.smoothstep,ad=(i,t)=>Math.atan2(Math.sin(i-t),Math.cos(i-t)),bh=class{constructor(){this.points=Array.from({length:Mh+1},()=>new E),this.pose=new ye,this.yaw=0}update(t,e,n,s,r,o=!1){let a=t.time,c=this.points,l=3.47*(1-ey(Math.min(t.worm,18-t.worm),0,1.28));this.yaw=o?t.wa:this.yaw+ad(t.wa,this.yaw)*(1-Math.exp(-e*6));let h=Math.sin(this.yaw),u=Math.cos(this.yaw),f=.21*Math.sin(a*2.184),d=n.at(t.wx,t.wz);c[0].set(t.wx+u*f,d+.634+.52*Math.sin(a*2.81)-l,t.wz-h*f),s.position.copy(c[0]),s.rotation.set(-.077-.184*Math.cos(a*2.81),this.yaw,.071*Math.sin(a*3.747),"YXZ");let m=this.pose;for(let x=1;x<=Mh;x++){let g=c[x],p=c[x-1],y=1.59-x*.032,v=1.063-.045*x,M=a*2.81-x*.631;o&&g.set(p.x-y*h,p.y,p.z-y*u);let R=Math.atan2(p.x-g.x,p.z-g.z),A=this.yaw+.223*Math.sin(M),T=R+ad(A,R)*(o?1:1-Math.exp(-e*1.8)),P=p.x-y*Math.sin(T),z=p.z-y*Math.cos(T),_=n.at(P,z)+v*(.43+.93*Math.sin(M))-.046*x-l,S=Ae.clamp(p.y-_,-y*.613,y*.613),F=Math.sqrt(y*y-S*S);g.set(p.x-F*Math.sin(T),p.y-S,p.z-F*Math.cos(T)),m.position.copy(g),m.rotation.set(-Math.atan2(S,F),T,.137*Math.cos(M),"YXZ"),m.scale.set(v,v,y/1.584),m.updateMatrix(),r.setMatrixAt(x-1,m.matrix)}r.instanceMatrix.needsUpdate=!0,r.computeBoundingSphere()}},ca=class{constructor(t){this.root=new Le,this.root.visible=!1,this.spine=new bh,t.add(this.root)}async load(t){let e=t===2?"burrower":"burrower-s";if(this.request!==e){this.request=e;try{let n=await fi(e);if(this.request!==e){_e(n);return}let s=n.getObjectByName("segment");s.removeFromParent();let r=new Ze(s.geometry,s.material,Mh);r.instanceMatrix.setUsage(pe),r.castShadow=t===2,r.receiveShadow=!0,_e(this.root),this.root.clear(),this.root.add(n,r),this.head=n,this.ribs=r,this.left=n.getObjectByName("mandible0"),this.right=n.getObjectByName("mandible1"),this.rasp=n.getObjectByName("rasp")}catch{if(this.request===e&&t===2&&!this.head)return this.load(1)}}}tick(t,e,n,s){if(!(t.worm>0)){this.root.visible=!1,t.stage>=2&&t.z<-23&&t.wormAt-t.time<9&&this.load(s),this.head&&t.wormAt-t.time>100&&(_e(this.root),this.root.clear(),this.request=this.head=this.left=this.right=this.rasp=this.ribs=null);return}if(!this.head){this.request||this.load(s);return}this.spine.update(t,e,n,this.head,this.ribs,!this.root.visible),this.root.visible=!0;let r=.217+.157*Math.sin(t.time*5.62)+.062*Math.cos(t.time*9.13);this.left.rotation.y=-r,this.right.rotation.y=r,this.rasp.rotation.z=t.time*1.69}};var g_=2*Math.PI,cd=(i,t,e,n,s,r)=>{let o=e.at(n,s);return i.setXYZ(t,n,o+r,s),o};function ld(i,t,e){let n=new de(t,new vn({transparent:!0,depthWrite:!1,side:cn,forceSinglePass:!0,polygonOffset:!0,polygonOffsetFactor:-1,polygonOffsetUnits:-1,...e}));return n.frustumCulled=!1,n.visible=!1,i.add(n),n}function hd(i){let t=new ae,e=Float32Array.from({length:54*3},(o,a)=>a%3===0?(a/3+.5)/54:a%3===1?Math.sin(a*17.88):Math.cos(a*11.01));t.setAttribute("position",new Ot(e,3));let n={time:{value:0},pixels:{value:540},wind:{value:0}},s=new we({uniforms:n,transparent:!0,depthWrite:!1,vertexShader:`
      uniform float time,pixels,wind;
      varying vec4 tint;
      void main(){
        bool spark=position.x>.38;
        float a=fract(position.x*2.618+time*(spark?.754+position.z*.22:.273));
        float bell=4.*a*(1.-a);
        float r=spark?.036+.017*position.z:.41+1.46*a;
        float drift=(.47+wind)*a*a;
        vec3 p=vec3((spark?.41:1.27)*drift,a*(spark?1.77:3.19),0.);
        p.xz+=vec2(position.y,position.z)*(.153+.37*a);
        p.z+=.09*sin(a*6.+position.x*4.);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(pixels*projectionMatrix[1][1]*.5*r/max(.1,-eye.z),1.,208.);
        tint=spark?vec4(1.,.54,.108,bell*.94):vec4(.94,.81,.731,bell*.203);
      }`,fragmentShader:`
      varying vec4 tint;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=max(0.,1.-dot(p,p)*4.);
        gl_FragColor=vec4(tint.rgb,tint.a*a*a);
        #include <colorspace_fragment>
      }`}),r=new Nn(t,s);return r.position.set(-4,4.18,2.5),t.boundingSphere=new Pe(new E(.2,1.6,0),3.18),r.onBeforeRender=o=>{n.pixels.value=o.domElement.height},i.add(r),(o,a,c,l)=>{r.visible=a,a&&(t.setDrawRange(0,l===0?20:54),n.time.value=o,n.wind.value=c*1.86)}}var la=class{constructor(t){let n=new ae;this.size=130,this.marks=Array.from({length:130},()=>({born:-100})),this.index=0;let s=[];this.pos=new Ot(new Float32Array(130*12*3),3).setUsage(pe),this.colors=new Ot(new Float32Array(130*12*4),4).setUsage(pe);for(let r=0;r<130;r++)for(let o=0;o<3;o++)for(let a=0;a<2;a++){let c=r*12+o*3+a;s.push(c,c+3,c+1,c+1,c+3,c+4)}n.setIndex(s),n.setAttribute("position",this.pos),n.setAttribute("color",this.colors),this.mesh=ld(t,n,{vertexColors:!0,side:Dn}),this.mesh.renderOrder=1,this.shoe=0}print(t,e,n,s,r){if(s>-.22||s<-He+.17||Math.abs(n)>Je/2-.26)return;let o=t.at(n,s);if(o<Ee+.085)return;let a=this.marks[this.index],c=12*this.index;this.index=(this.index+1)%this.size,a.x=n,a.z=s,a.y=o,a.born=e.time,a.car=r,a.alpha=-1;let l=e.yaw+(r?0:this.shoe%2?.125:-.125),h=Math.sin(l),u=Math.cos(l);for(let f=0;f<4;f++)for(let d=0;d<3;d++){let m=(d-1)*(r?.322:f===0?.066:f===1?.083:.058),x=(f-1.5)*(r?.056:.096)+(d===1&&r?-.055:0);cd(this.pos,c+f*3+d,t,n+m*u+x*h,s-m*h+x*u,.014)}this.pos.needsUpdate=!0}tick(t,e,n,s){let r=t.x,o=t.z,a=Math.hypot(r-this.x,o-this.z),c=t.driving;if(!Number.isFinite(a)||a>1.56||c!==this.car)this.car=c,this.x=r,this.z=o;else if(a>=(c?.254:.882)){let u=c?Math.floor(a/.254):1,f=Math.cos(t.yaw),d=Math.sin(t.yaw);for(let m=1;m<=u;m++){let x=c?m*.254/a:1,g=this.x+(r-this.x)*x,p=this.z+(o-this.z)*x;if(c)for(let y of[-1.12,1.12])this.print(e,t,g+f*y+d*1.46,p-d*y+f*1.46,!0);else if(!n){let y=this.shoe++%2?.135:-.135;this.print(e,t,r+f*y,o-d*y,!1)}m===u&&(this.x=g,this.z=p)}}if(!this.mesh.visible&&this.pos.version===this.version)return;this.version=this.pos.version;let l=!1,h=!1;for(let u=0;u<this.size;u++){let f=this.marks[u];if(f.born<0)continue;let d=e.at(f.x,f.z)-f.y;(Math.abs(d)>.037||t.time-f.born>20)&&(f.born=-100);let m=f.born<0?0:Math.min(1,(20-t.time+f.born)*.21)*(.32-.21*s);if(m>0&&(l=!0),m!==f.alpha){f.alpha=m;for(let x=0;x<12;x++){let g=x>=9;this.colors.setXYZW(12*u+x,g?1:.172,g?.744:.057,g?.43:.017,m*(g?.91:x<3?.26:1))}h=!0}}this.mesh.visible=l,h&&(this.colors.needsUpdate=!0)}},ha=class{constructor(t){let e=new yn(3.98,4.73,12,14).rotateX(-Math.PI/2),n=this.local=e.attributes.position.clone(),s=new Ot(new Float32Array(n.count*4),4);for(let a=0;a<n.count;a++){let c=Math.abs(n.getX(a)),l=n.getZ(a),h=Ae.smoothstep(1-(c/2)**4-(l/2.37)**4,0,.94),u=Math.exp(-((c-1.12)**2)*16)*Math.max(0,1-(l/2.12)**4);s.setXYZW(a,.077,.021,.007,h*.32+u*.25)}e.setAttribute("color",s),e.attributes.position.setUsage(pe),this.shadow=ld(t,e,{vertexColors:!0});let r=new yn(1.681,1.166,18,13).rotateX(-Math.PI/2),o=r.attributes.position;for(let a=0;a<o.count;a++){let c=o.getX(a),l=o.getZ(a),h=Math.max(0,1-(c/.85)**2-(l/.614)**2);o.setY(a,.884+h*.438+.04*Math.sin(c*24+l*13)+.017*Math.cos(l*32-c*28))}r.computeVertexNormals(),this.load=new de(r,new _n({color:15643235,flatShading:!0})),this.load.position.set(0,1.745,1.052),this.load.receiveShadow=!0}update(t,e,n,s){let r=!!(n!=null&&n.visible);this.shadow.visible=r;let o=r&&t.driving&&t.sand>0;if(this.load.visible=o,!r)return;if(o){this.load.parent!==n&&n.add(this.load);let d=.29+.12*((ts(t)-1)%3)+Ii(t,"hold")*.046;this.load.scale.y=Math.min(1,t.sand/Ui(t).cap)*(d-.056)}let a=e.position,c=e.rotation.y;if(this.ver===s.revision&&this.x===a.x&&this.z===a.z&&this.yaw===c)return;this.x=a.x,this.z=a.z,this.yaw=c,this.ver=s.revision;let l=Math.cos(c),h=Math.sin(c),u=this.shadow.geometry.attributes.position,f=this.local;for(let d=0;d<u.count;d++){let m=f.getX(d),x=f.getZ(d);cd(u,d,s,a.x+m*l+x*h,a.z-m*h+x*l,.014)}u.needsUpdate=!0}};var Yn=32,ny=[8,13,19],iy=[19,28,40],sy=[42,60,78];function ry(i,t,e){let n=[];for(let s=0;s<Yn;s+=e)for(let r=0;r<Yn;r+=e){let o=i+r+ne*(t+s),a=o+e,c=a+e*ne,l=c-e;if(e===1||s&&r&&s+e<Yn&&r+e<Yn){n.push(o,l,a,a,l,c);continue}let h=o+e*(ne+1)/2,u=(f,d,m,x)=>{if(!m)n.push(h,f,d);else for(let g=f;g!==d;g+=x)n.push(h,g,g+x)};u(o,l,!r,ne),u(l,c,s+e===Yn,1),u(c,a,r+e===Yn,-ne),u(a,o,!s,-1)}return Uint16Array.from(n)}var ua=class{constructor(t){this.g=t,this.frustum=new Ji,this.proj=new Xt,this.center=new E,this.tiles=[];for(let e=0;e<$e-1;e+=Yn)for(let n=0;n<ne-1;n+=Yn){let s=n/2-Je/2,r=e/2-He;this.tiles.push({box:new Oe(new E(s-.6,Ee-.1,r-.6),new E(s+Yn/2+.6,5,r+Yn/2+.6)),levels:[1,2,4,8].map(o=>ry(n,e,o)),current:-2})}t.index.setUsage(pe),t.attributes.position.setUsage(pe),t.attributes.normal.setUsage(pe),t.setAttribute("oreMix",new Ot(new Uint8Array(ne*$e*4),4,!0).setUsage(pe)),t.setAttribute("cavity",new Ot(new Uint8Array(ne*$e),1,!0).setUsage(pe)),t.deleteAttribute("uv"),t.boundingSphere=new Pe(new E,Math.hypot(Je*.5,He*.5,6))}select(t,e=2){t.updateMatrixWorld(),this.proj.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.proj);let n=!1;for(let o of this.tiles){let a=-1;if(this.frustum.intersectsBox(o.box)){let c=o.box.distanceToPoint(t.position);a=c<ny[e]?0:c<iy[e]?1:c<sy[e]?2:3}a!==o.current&&(o.current=a,n=!0)}if(!n)return;let{index:s}=this.g,r=0;for(let o of this.tiles){if(o.current===-1)continue;let a=o.levels[o.current];s.array.set(a,r),r+=a.length}this.g.setDrawRange(0,r),s.clearUpdateRanges(),r&&(s.addUpdateRange(0,r),s.needsUpdate=!0)}upload(t,e,n,s){let r=Math.max(0,n)*ne+Math.max(0,t),o=Math.min($e-1,s)*ne+Math.min(ne-1,e)+1;for(let a of Object.values(this.g.attributes))a.clearUpdateRanges(),a.addUpdateRange(r*a.itemSize,(o-r)*a.itemSize),a.needsUpdate=!0}};function fd(i,t=!1){let e=i[0].index!==null,n=new Set(Object.keys(i[0].attributes)),s=new Set(Object.keys(i[0].morphAttributes)),r={},o={},a=i[0].morphTargetsRelative,c=new ae,l=0;for(let h=0;h<i.length;++h){let u=i[h],f=0;if(e!==(u.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(let d in u.attributes){if(!n.has(d))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+'. All geometries must have compatible attributes; make sure "'+d+'" attribute exists among all geometries, or in none of them.'),null;r[d]===void 0&&(r[d]=[]),r[d].push(u.attributes[d]),f++}if(f!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". Make sure all geometries have the same number of attributes."),null;if(a!==u.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(let d in u.morphAttributes){if(!s.has(d))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+".  .morphAttributes must be consistent throughout all geometries."),null;o[d]===void 0&&(o[d]=[]),o[d].push(u.morphAttributes[d])}if(t){let d;if(e)d=u.index.count;else if(u.attributes.position!==void 0)d=u.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+h+". The geometry must have either an index or a position attribute"),null;c.addGroup(l,d,h),l+=d}}if(e){let h=0,u=[];for(let f=0;f<i.length;++f){let d=i[f].index;for(let m=0;m<d.count;++m)u.push(d.getX(m)+h);h+=i[f].attributes.position.count}c.setIndex(u)}for(let h in r){let u=ud(r[h]);if(!u)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" attribute."),null;c.setAttribute(h,u)}for(let h in o){let u=o[h][0].length;if(u===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[h]=[];for(let f=0;f<u;++f){let d=[];for(let x=0;x<o[h].length;++x)d.push(o[h][x][f]);let m=ud(d);if(!m)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+h+" morphAttribute."),null;c.morphAttributes[h].push(m)}}return c}function ud(i){let t,e,n,s=-1,r=0;for(let l=0;l<i.length;++l){let h=i[l];if(t===void 0&&(t=h.array.constructor),t!==h.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(e===void 0&&(e=h.itemSize),e!==h.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=h.normalized),n!==h.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(s===-1&&(s=h.gpuType),s!==h.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;r+=h.count*e}let o=new t(r),a=new Ot(o,e,n),c=0;for(let l=0;l<i.length;++l){let h=i[l];if(h.isInterleavedBufferAttribute){let u=c/e;for(let f=0,d=h.count;f<d;f++)for(let m=0;m<e;m++){let x=h.getComponent(f,m);a.setComponent(f+u,m,x)}}else o.set(h.array,c);c+=h.count*e}return s!==void 0&&(a.gpuType=s),a}var ce=16753940,yt=2372420,fn=629913,Fe=5503196,bt=10201524,fa=9785646,Lr=13996628,Sh=new Map,wh=new Map,Me=Math.PI,Wt=Me/2;function Ur(i,t){return wh.has(i)||wh.set(i,t()),wh.get(i)}function ct(i,t=0,e=0,n=0){let s=new Le;return s.position.set(t,e,n),i&&i.add(s),s}function Ke(i,t,e,n=0,s=0,r=0){typeof e=="number"&&(Sh.has(e)||Sh.set(e,new Ri({color:e,metalness:e===bt?.45:.07,roughness:.68})),e=Sh.get(e));let o=new de(t,e);return o.position.set(n,s,r),i.add(o),o.castShadow=o.receiveShadow=!0,o}function L(i,t,e,n,s,r,o,a,c=0){if(c)return Ke(i,Ur([r,o,a,c].join(),()=>new Os(r,o,a,1,c)),t,e,n,s);let l=Ke(i,Ur("box",()=>new Wn),t,e,n,s);return l.scale.set(r,o,a),l}function et(i,t,e,n,s,r,o,a=r,c=16){return Ke(i,Ur("c"+[r,o,a,c].join(),()=>new fr(a,r,o,c)),t,e,n,s)}function We(i,t,e,n,s,r,o=r,a=r,c=12){let l=Ke(i,Ur("b"+c,()=>new li(1,c,Math.max(5,c/2))),t,e,n,s);return l.scale.set(r,o,a),l}function Qt(i,t,e,n,s){let r=new E(...e),o=new E(...n),a=o.clone().sub(r),c=et(i,t,...r.lerp(o,.5).toArray(),s,a.length(),s,10);return c.quaternion.setFromUnitVectors(new E(0,1,0),a.normalize()),c}function Ue(i,t,e,n,s,r,o){let a=Ke(i,Ur("r"+[r,o].join(),()=>new pr(r,o,7,36)),t,e,n,s);return a.rotation.x=Wt,a}var dd=new Ri({vertexColors:!0,roughness:.68,metalness:.085}),pd=dd.clone();pd.onBeforeCompile=i=>{i.vertexShader=`varying vec3 part;
`+i.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
part=position;`),i.fragmentShader=`varying vec3 part;
`+i.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
  vec3 cell=fract(floor(part*650.)*.1031);
  cell+=dot(cell,cell.yzx+33.33);
  float grit=fract((cell.x+cell.y)*cell.z);
  diffuseColor.rgb*=.948+.104*grit;
  vec3 nrm=normalize(vNormal);
  vec3 reflection=reflect(-normalize(vViewPosition),nrm);
  float alloy=1.-smoothstep(.03,.18,abs(diffuseColor.r-diffuseColor.b));
  float gloss=pow(max(0.,1.-abs(reflection.y-.51)),12.);
  float glassPane=1.-smoothstep(.001,.018,length(diffuseColor.rgb-vec3(.00857,.0865,.1384)));
  diffuseColor.rgb+=glassPane*(vec3(.018,.11,.16)*smoothstep(-.44,.26,reflection.y)+vec3(.49,.76,.84)*gloss*.52);
  diffuseColor.rgb+=mix(vec3(.043,.025,.017),vec3(.19,.24,.26),alloy)*gloss;
  diffuseColor.rgb*=1.-.08*max(0.,-nrm.y);
  diffuseColor.rgb+=.026*pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.);
 `)};function di(i){return Xe(i),i.children[0].material=pd,i}function Xe(i){let t=[];i.updateWorldMatrix(!0,!0);let e=i.matrixWorld.clone().invert();return i.traverse(n=>{if(!n.isMesh)return;let s=n.geometry.index?n.geometry.toNonIndexed():n.geometry.clone();if(s.applyMatrix4(e.clone().multiply(n.matrixWorld)),s.deleteAttribute("uv"),!s.attributes.color){let r=new Ot(new Float32Array(s.attributes.position.count*3),3),o=n.material.color;for(let a=0;a<r.count;a++)r.setXYZ(a,o.r,o.g,o.b);s.setAttribute("color",r)}t.push(s)}),t.length&&(i.clear(),Ke(i,fd(t),dd)),i}var Pt=1451058,Qe=12767955,Zn=16311739,be=12347706,da=2237745,Gs=[0,16035097,14042912,1283210,2450583,14317094,9583935,2524787,5326717,15067866,15487002,2398141,16232750],Ah=Math.PI*2,Jn=(i,t,e,n)=>Ke(i,new mr(new Ls(n.map(s=>new E(...s))),18,e,8,!1),t);function ue(i,t,e,n,s,r,o,a=24){let c=et(i,t,e,n,s,r,o,r,a);return c.rotation.x=Wt,c}function ks(i,t,e,n,s){for(let r=0;r<t;r++){let o=Ah*r/t,a=ct(i,Math.sin(o)*e,Math.cos(o)*e,n);a.rotation.z=-o,s(a,r)}}function Dr(i,t,e,n,s){ue(i,Pt,0,0,t,e,n),ue(i,s,0,0,t-n*.18,e*1.025,n*.42,40),ks(i,10,e*.87,t-n*.55,r=>ue(r,Qe,0,0,0,e*.052,n*.25,6))}function Vs(i,t,e=11){ue(i,Pt,0,0,0,t,.014,32),Ue(i,bt,0,0,.009,t,t*.073).rotation.x=0,ks(i,e,t*.57,.012,n=>{L(n,Qe,0,0,0,t*.18,t*.66,t*.048).rotation.set(0,.5,.39)}),ue(i,be,0,0,.019,t*.24,t*.13,12),ue(i,Pt,0,0,.027,t*.102,t*.092,6)}function pa(i,t,e,n,s,r){let o=ct(i,t,e,n);o.rotation.x=-.52,ue(o,Pt,0,0,0,s,.025),ue(o,Zn,0,0,.015,s*.86,.006),Ue(o,be,0,0,.019,s*.947,s*.09).rotation.x=0;for(let c=-6;c<=6;c++){let l=ct(o,0,0,.019);l.rotation.z=c*.33,L(l,c<-3?14894611:Pt,0,s*.68,0,s*.055,s*(c%2?.1:.21),.002)}let a=ct(o,0,0,.022);a.rotation.z=r,L(a,14894368,0,s*.25,0,s*.072,s*.9,.002),ue(o,Pt,0,0,.023,s*.13,.005)}function oy(i,t,e,n,s){let r=[],o=[],a=Math.ceil(50*e/n);for(let l=0;l<=a;l++){let h=l/a,u=h*e/n*Ah*s,f=-e*h,d=t*(1-.57*Math.max(0,(h-.73)/.27));for(let[m,x]of[[t*.24,0],[d*.92,0],[d,-.004],[d,-.009],[d*.92,-.013],[t*.24,-.013]])r.push(Math.sin(u)*m,Math.cos(u)*m,f+x);if(l)for(let m=0;m<5;m++){let x=(l-1)*6+m;o.push(x,x+1,x+6,x+1,x+7,x+6)}}let c=new ae;c.setAttribute("position",new ee(r,3)),c.setIndex(s<0?o.reverse():o),c.computeVertexNormals(),Ke(i,c,Qe)}function md(i,t){let e=Gs[t],n=t===6;ue(i,Pt,0,0,0,.115,.48,32),ue(i,e,0,0,.037,.122,.295,36);for(let r of[-.167,-.139,-.111,.185,.223])Dr(i,r,.126,.022,bt);for(let r of[-1,1]){L(i,da,r*.119,0,.04,.023,.102,.195,.01);for(let o=0;o<8;o++)L(i,o<6?bt:ce,r*.134,0,.11-o*.02,.009,.069,.009).rotation.x=.25;Jn(i,be,.009,[[r*.08,.064,.2],[r*.12,.125,.11],[r*.117,.123,-.109],[r*.071,.058,-.204]])}if(Vs(ct(i,0,0,.246),.092),pa(i,0,.115,.156,.045,-.62),t===4){L(i,bt,0,0,-.32,.104,.079,.31,.02);for(let o=0;o<5;o++)L(i,Pt,0,0,-.23-o*.034,.121,.095,.017,.005);let r=ct(i,0,0,-.415);r.name="hammer",L(r,bt,0,0,-.078,.324,.055,.15,.011);for(let o=-3;o<=3;o++)L(r,Qe,o*.047,.005,-.167,.031,.047,.105,.005),ue(r,Pt,o*.047,.02,-.11,.009,.024,6);return r}n&&L(i,e,0,0,-.215,.412,.195,.112,.035);let s=[];for(let r of n?[-1,1]:[0]){let o=n?.092:.119,a=ct(i,r*.105,0,-.243);Dr(a,0,o,.06,be);let c=ct(a,0,0,-.025);ue(c,Pt,0,0,-.154,o*.32,.354),oy(c,o,.326,.093,r||1),et(c,be,0,0,-.348,o*.42,.091,.003,12).rotation.x=-Wt,s.push(c)}return s}function gd(i,t,e){let n=t-7,s=t===9||t===11||t===14,r=t<8?1:t<11?2:3,o=ct(i,0,0,.382);Vs(o,.118);for(let a=0;a<5;a++)L(o,Pt,0,(a-2)*.038,.046,.208,.007,.009);pa(i,-.074,.1,.172,.046,1.2-n*.31);for(let a of[-1,1]){Jn(i,Pt,.016,[[a*.082,.021,.305],[a*.18,.04,.285],[a*.211,.093,.125],[a*.201,.106,-.2],[a*.099,.012,-.305]]),Jn(i,be,.008,[[a*.103,.065,.241],[a*.166,.1,.188],[a*.179,.093,-.145],[a*.084,.054,-.267]]);for(let c=0;c<4;c++)ue(i,Qe,a*.209,.099,.087-c*.06,.019,.016)}if(r>=2)for(let a of r===3?[Me,-1.49,1.49]:[-1.52,1.52]){let c=ct(i,0,0,-.118);c.rotation.z=a;let l=ct(c,0,.185,0);ue(l,e,0,0,0,.06,.215),Dr(l,-.106,.067,.019,Qe),Dr(l,.1,.069,.018,be),Vs(ct(l,0,0,.117),.055,8);for(let h=-2;h<=2;h++)ue(l,h%2?Pt:Fe,0,0,h*.029,.063,.011)}if(s){let a=.54+n*.022;L(i,e,0,0,-.423,a,.14,.105,.028),L(i,Pt,0,0,-.481,a*.95,.11,.025,.009);for(let c=-10;c<=10;c++)L(i,Qe,a*c*.043,0,-.499,.006,.091,.012);for(let c of[-1,1])ue(i,be,c*a*.47,0,-.422,.086,.095)}if(t>=10)for(let a of[-.333,-.377,-.42]){let c=.219+(t-10)*.009;Ue(i,t>=12?Fe:ce,0,0,a,c,.011).rotation.x=0,ks(i,8,c*.94,a,l=>L(l,yt,0,0,0,.028,.062,.022,.005))}t>=12&&ks(i,6,.207,-.17,a=>{L(a,Pt,0,0,0,.056,.066,.213,.014),L(a,t===14?16438138:Fe,0,.034,0,.031,.015,.158,.006)})}function xd(i,t,e,n){let[s,r,o,a,c,l]=n,h=Gs[t],u=Math.floor((t-1)/3),f=ct(i,0,1.684,1.052),d=.29+.12*((t-1)%3)+a*.046;L(f,Pt,0,0,0,1.87,.124,1.372,.046);for(let m of[-1,1]){let x=.884*m;L(f,h,x,d*.5,0,.077,d,1.28,.023);for(let v=-2;v<=2;v++)L(f,bt,x+m*.047,d*.5,v*.252,.034,d,.034);L(f,Zn,x,d,0,.11,.058,1.33,.018),L(f,h,0,d*.5,m*.622,1.76,d,.08,.012),L(f,Qe,0,d,m*.622,1.77,.06,.096,.012),Jn(i,da,.036,[[m*1.18,1.1,.21],[m*1.31,1.56,-.09],[m*1.31,1.37,-.96],[m*(e-.22),.82,-1.76],[m*e,.79,-2.07]]),Qt(i,be,[m*1.26,1.43,-.37],[m*(e-.14),1.04,-1.5],.081),Qt(i,Qe,[m*(e-.14),1.04,-1.5],[m*e,.89,-1.98],.047);for(let v=0;v<7;v++){let M=-1.31+v*.436;L(i,c?bt:Pt,m*1.13,1.1,M,.79,.062,.19).rotation.y=.1*m,L(i,h,m*1.13,1.174,M,.48,.036,.077)}let g=ct(i,m*1.04,1.57,1.36),p=.52+s*.084+u*.203;et(g,yt,0,p/2,0,.116,p,.11,24);for(let v=0;v<4+s;v++)et(g,bt,0,.087+v*.063,0,.128,.023);if(et(g,be,0,p,0,.144,.08),et(g,Pt,0,p+.046,0,.11,.015),u===1||u===3){let v=ct(i,m*1.193,1.83,.374);et(v,h,0,.31,0,.224,1.27,.224,32);for(let M of[-.26,.17,.5,.93])et(v,Pt,0,M,0,.244,.069);We(v,bt,0,.95,0,.211,.134,.211),Jn(v,be,.035,[[0,1.04,0],[0,1.22,.12],[0,1.18,.52],[0,.34,.58]])}if(u>=2){let v=ct(i,m*1.27,2.58,-.418);v.rotation.z=m*.32,L(v,h,0,0,0,.594,.072,1.53,.026);for(let M=-3;M<=3;M++)L(v,2111065,0,.049,M*.197,.522,.033,.172);for(let M=-2;M<=2;M++)L(v,bt,M*.105,.068,0,.01,.004,1.381)}for(let v=0;v<6;v++)L(i,v%2?Pt:ce,m*(e-.131-v*.094),1.275,-2.184,.056,.018,.467).rotation.y=m*.33;let y=ct(i,m*.537,1.169,1.844);L(y,Pt,0,0,0,.665,.665,.115,.06),Vs(ct(y,0,0,.074),.26+l*.004);for(let v=-3;v<=3;v++)L(y,Qe,0,v*.073,.123,.555,.019,.02);L(i,Pt,m*1.115,.92,1.784,.457,.219,.12,.033);for(let v=0;v<3;v++)L(i,v===0?ce:15418676,m*(.967+v*.147),.92,1.857,.114,.131,.041,.01)}for(let m of[-1,1]){let x=ct(i,m*(e-.39),1.339,-1.913);L(x,Pt,0,0,0,.441,.191,.288,.039);for(let g=-1;g<=1;g++)ue(x,bt,.127*g,0,-.15,.061,.039),ue(x,Zn,.127*g,0,-.177,.048,.021);for(let g=0;g<9;g++){let p=ct(i,m*(e+.116),.573,-2.15);p.rotation.x=g*Ah/9,L(p,Pt,0,.385,0,.051,.068,.139,.012),et(p,Qe,0,.42,0,.017,.014,.017,6)}if(t%3===2){let g=ct(i,m*(e+.18),.716,-2.12);g.rotation.y=m*.43,L(g,h,0,0,0,.146,1.338,1.621,.052),L(g,Qe,0,-.594,0,.208,.138,1.66);for(let p=0;p<8;p++)L(g,Pt,m*.082,.422,p*.181-.64,.024,.24,.082).rotation.x=.34}if(t%3===0){let g=ct(i,m*1.38,1.77,.733);g.rotation.z=m*-.16,L(g,Pt,0,0,0,.342,.218,.678,.039);for(let p=0;p<3;p++){let y=ct(g,0,.146+p*.194,-.071*p);ue(y,h,0,0,0,.144,.612),Dr(y,-.296,.151,.063,bt),ue(y,Pt,0,0,-.327,.095,.049),ue(y,Fe,0,0,-.352,.066,.017)}}}if(u===3){let m=ct(i,0,2.789,-.32);et(m,yt,0,.129,0,.184,.42),et(m,bt,0,.38,0,.38,.108);let x=ct(m,0,.57,0);x.rotation.x=-.68,et(x,Zn,0,0,0,.157,.309,.577,36),Ue(x,ce,0,.156,0,.575,.046),et(x,be,0,.32,0,.059,.59),We(x,Fe,0,.632,0,.123)}for(let m=-4;m<=4;m++)L(f,m%2?Zn:Pt,m*.167,d*.52,.678,.091,d*.62,.032).rotation.z=-.34;for(let m=0;m<l;m++)L(i,fn,0,1.72+m*.049,1.753,1.471,.026,.091);for(let m of[-1,1])for(let x=0;x<c;x++)L(i,bt,m*1.615,.523,-1.26+x*.36,.05,.239,.125,.017);if(t>=3||r)for(let m of[-1,1]){let x=ct(i,m*(e-.18),.694,-2.7);L(x,h,0,0,0,.354,1.035,.591,.049);for(let g=0;g<6;g++)L(x,Pt,0,-.32+.13*g,-.304,.252,.05,.047)}if(o||t>=6)for(let m=-5;m<=5;m++){let x=ct(i,m*e/6,1.088,-2.512);x.rotation.x=-.19,L(x,be,0,0,-.104,.131,.094,.359+o*.013,.023),et(x,Qe,0,.061,-.111,.036,.027,.036,6)}return h}function Nr(i){return Gs[i]}function vd(i,t){if(!t)return;let e=Gs[t];for(let n of[-1,1]){let s=ct(i,n*1.43,1.31,.61);s.rotation.y=n*.39,L(s,Pt,0,0,0,.67,1.21,.69,.1),L(s,e,0,0,.314,.64,1.13,.15,.063),Vs(ct(s,0,-.135,.405),.237,9),pa(s,0,.31,.422,.149,t*.19-1);for(let r=0;r<3;r++){let o=2.789+r*.148;Jn(i,r===1?be:bt,.041,[[n*(1.294+r*.126),1.818,.604],[n*(1.294+r*.126),2.247,.649],[n*.888,o-.12,.698],[n*.42,o,.415],[n*.198,o,.191]]),ue(i,be,n*.298,o,.389,.061,.121)}if(t>=2){let r=ct(i,n*.87,2.36,-.281),o=.69+.126*t;et(r,e,0,o/2,0,.253,o,.18,32);for(let a of[.1,o*.68,o])et(r,Pt,0,a,0,.265,.121);et(r,be,0,o+.067,0,.235,.046)}}if(t>=3)for(let n=0;n<Math.min(6,t-1);n++){let s=2.72+n*.207;Ue(i,n%2?e:bt,0,s,0,.572,.09),Ue(i,t>6?Fe:ce,0,s-.052,0,.623,.031)}if(t>=6)for(let n=0;n<8;n++){let s=n*Me/4,r=ct(i,Math.sin(s)*1.27,2.47,Math.cos(s)*1.27);r.rotation.set(-.42,s,0,"YXZ"),L(r,Pt,0,0,0,.688,.816,.083,.039);for(let o=-2;o<=2;o++)L(r,t>8?1660532:be,0,o*.136,.057,.62,.118,.036,.013);for(let o of[-.312,.312])L(r,Zn,o,0,.065,.032,.74,.047)}if(t>=9){for(let n=0;n<=t-9;n++)Ue(i,ce,0,4.54+n*.31,0,.976-n*.18,.06);for(let n=0;n<4;n++){let s=n*Wt;Qt(i,Qe,[Math.sin(s)*1,3.33,Math.cos(s)],[Math.sin(s)*.61,5.14,Math.cos(s)*.61],.054)}Ke(i,new $i(.49),Fe,0,4.78,0)}}function yd(i,t){let e=Gs[t+1],n=8471077;if(t===3||t===4){let s=t===3?.54:.67;L(i,Pt,0,.622,0,s*2,.119,1.49,.041);for(let r of[-1,1])L(i,e,r*s,.922,0,.069,.72,1.51,.021).rotation.z=-r*.161,L(i,bt,r*(s+.056),1.278,0,.08,.081,1.56,.026),L(i,e,0,.922,r*.713,2*s,.723,.059),Qt(i,n,[r*.462,.438,-.88],[r*.462,1.018,1.45],.055),Qt(i,da,[r*.462,.953,1.193],[r*.462,1.028,1.49],.071),Qt(i,bt,[r*.437,.662,.35],[r*.437,.056,.615],.049);for(let r of t===4?[-1,1]:[0]){let o=ct(i,r*.773,.349,-.61);o.rotation.y=Wt,ue(o,da,0,0,0,.34,.198,40),ks(o,21,.34,0,a=>L(a,Pt,0,0,0,.06,.035,.191));for(let a of[-1,1])ue(o,bt,0,0,a*.105,.24,.023),ue(o,be,0,0,a*.127,.108,.041,8),ks(o,6,.156,a*.131,c=>ue(c,Pt,0,0,0,.018,.016,6))}return}if(t===0){L(i,n,0,.4,0,1.15,.75,.426,.081),L(i,13138495,0,.591,.193,1.154,.381,.123,.047),L(i,Pt,0,.393,.277,.16,.316,.045),L(i,ce,0,.387,.309,.18,.123,.047),Jn(i,n,.036,[[-.53,.61,0],[-.45,1.11,.21],[.365,1.433,-.02],[.54,.645,0]]);for(let s=-10;s<=10;s++)L(i,Zn,s*.051,.443,.259,.021,.012,.006);return}if(t===1&&i.scale.set(1.33,.66,1),t===7||t===11)for(let s of[-1,1]){Qt(i,bt,[s*.79,.18,.21],[s*.79,1.48,.21],.049);for(let r=0;r<6;r++)et(i,ce,s*.79,.31+r*.064,.21,.082,.036);Qt(i,Pt,[s*.79,1.45,.21],[s*.337,1.34,.15],.048)}if(t>=9){for(let s of[1.496,1.611,1.726])Ue(i,t===10?Fe:ce,0,s,0,.512,.032);for(let s of[-.412,.412])et(i,Qe,s,1.531,0,.036,.49)}L(i,t<3?10901284:Pt,0,.72,0,1.19,1.44,.68,.146),L(i,t<3?n:e,0,.58,.34,1.017,.728,.24,.081),L(i,t<3?13075009:bt,0,1.165,.367,1.14,.396,.231,.078),Jn(i,n,.058,[[-.32,1.38,0],[-.183,1.609,0],[.183,1.609,0],[.32,1.38,0]]);for(let s of[-1,1]){let r=s*.354;Jn(i,t<3?n:bt,.061,[[r,.177,-.217],[r,.334,-.566],[r,1.231,-.624],[r,1.36,-.199]]),L(i,Pt,r,.782,.474,.141,1.183,.053,.02),L(i,be,r,.782,.506,.102,1.138,.015),L(i,ce,r,.851,.539,.188,.203,.046,.019),L(i,Pt,r,.851,.566,.132,.147,.016),L(i,bt,r,.851,.579,.019,.137,.015);for(let o=0;o<20;o++)L(i,Zn,r+s*.043,.24+o*.054,.519,.009,.027,.008);if(t>=2){let o=ct(i,s*.631,.69,0);et(o,t===2?be:e,0,0,0,.211,1.081,.211,32);for(let a of[-.48,-.274,.28,.48])et(o,Pt,0,a,0,.232,.059);We(o,Qe,0,.52,0,.207,.125,.207),et(o,13210693,0,.687,0,.089,.138),Jn(o,Pt,.038,[[0,.716,0],[0,.785,.232],[s*-.23,.76,.286],[s*-.38,.57,.238]])}}if(t>=5){Vs(ct(i,0,.593,.507),.224),pa(i,0,1.182,.501,.129,(t-7)*.32);for(let s=0;s<t-4;s++)L(i,Fe,0,.157+s*.032,.49,.382,.017,.041)}if(t>=8)for(let s of[-1,1]){let r=ct(i,s*.62,.166,0);for(let o=0;o<5;o++)et(r,o%2?Fe:bt,0,o*.052,0,.247-o*.006,.048);Ue(r,Pt,0,0,0,.244,.023)}}function _d(i){let t=ct(),e=Gs[1+i%12];if(L(t,7880745,0,.133,0,3.8,.266,3.52,.077),[3,5,8,10,14].includes(i)){for(let n of[-1,1])for(let s of[-1,1]){Qt(t,bt,[n,0,s],[n*.63,4,s*.63],.082);for(let r=0;r<3;r++)Qt(t,Pt,[n*.81,1.24*r+.25,s*.81],[-n*.81,1.24*r+1.44,s*.81],.036)}L(t,yt,0,4,0,2.05,.19,2.05),et(t,e,0,4.89,0,.94,1.66,.91,24);for(let n of[4.23,5.59])Ue(t,bt,0,n,0,.932,.051);if(et(t,Pt,0,5.87,0,1.144,.48,.156),i===8)for(let n=0;n<6;n++){let s=ct(t,0,5.1,-1.12);s.rotation.z=n*Me/3,L(s,Zn,0,1.199,0,.379,1.873,.08).rotation.y=.38}else i!==5&&(et(t,bt,0,6.7,0,.058,1.4),We(t,Fe,0,7.4,0,.168))}else{L(t,10968117,0,1.3,0,3.21,2.27,2.92,.071);for(let n of[-1,1])if(L(t,e,n*.91,2.673,0,2.04,.191,3.36,.042).rotation.z=-n*.41,L(t,Pt,n*1.455,1.257,-1.49,.131,2.22,.125),L(t,fn,n*1.088,1.433,-1.481,.525,.69,.057),i===11)for(let s=0;s<6;s++)L(t,2311529,n*.93,2.83,-1.24+s*.51,1.75,.067,.47).rotation.z=-n*.41;L(t,Pt,0,1.163,-1.491,1.259,1.826,.116);for(let n=0;n<7;n++)L(t,bt,0,.493+n*.216,-1.574,1.126,.168,.061);L(t,e,0,2.178,-1.79,2.78,.152,.898);for(let n=-3;n<=3;n++)L(t,n%2?Zn:e,n*.38,2.021,-2.178,.38,.203,.116)}return Xe(t)}function Md(){let i=ct();et(i,6764849,0,-3.68,0,1.32,7.25,1.31,24);for(let t=-1;t>=-7;t--)Ue(i,be,0,t,0,1.33,.048);et(i,Pt,0,-.17,0,1.42,.32,1.39,36),Ue(i,be,0,0,0,1.23,.118),Ue(i,ce,0,.017,0,.886,.043);for(let t=0;t<16;t++){let e=t*Me/8;L(i,t%2?bt:Fe,Math.sin(e)*1.036,.033,Math.cos(e)*1.036,.061,.069,.129).rotation.y=e}for(let t=0;t<6;t++)L(i,be,0,.03,0,1.664,.043,.055).rotation.y=t*Me/6;return et(i,fn,0,.071,0,.366,.122,.366,8),Xe(i)}var Th=[];function bd(i){if(!Th[i]){let t=ct();for(let e=0;e<9;e++){let n=.24*Math.sin(e*2.4)*Math.sqrt(e/8),s=.24*Math.cos(e*2.4)*Math.sqrt(e/8),r=ct(t,n,0,s);r.rotation.set(-s*1.47,e,n*1.47);let o=[[15901980,16768855,12415765],[5400708,8623525,3949657],[10647039,7492845,9164798]][i][e%3],a=.092-e*.003,c=.26-e*.019;i===2?(et(r,o,0,c*.5,0,a,c,a,6),et(r,e%2?14804991:o,0,c+.049,0,a,.098,0,6)):Ke(r,new Ci(a*1.52),o,0,c*.4,0).rotation.set(1.4*e,.14*e,.84*e),We(r,6047042,0,-.04,0,.128,.083,.137,8)}Th[i]=Xe(t)}return Th[i].clone()}function Eh(i){let t=kn("quartz"),e=kn("dune");i.onBeforeCompile=n=>{n.uniforms.sandField=t,n.uniforms.sandRipple=e,n.vertexShader=`attribute vec4 oreMix; attribute float cavity; varying vec4 sandFace; varying vec4 minerals; varying vec3 sandPoint;
`+n.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
sandPoint=(modelMatrix*vec4(position,1.)).xyz; minerals=oreMix; sandFace=vec4(normal,cavity);`),n.fragmentShader=`uniform sampler2D sandField; uniform sampler2D sandRipple; varying vec4 sandFace; varying vec4 minerals; varying vec3 sandPoint;
`+n.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    vec2 q=sandPoint.xz;
    vec3 ridge = texture2D(sandRipple, q*.107).rgb;
    vec3 quartz = texture2D(sandField, q*.272).rgb;
    vec3 fine = texture2D(sandField, mat2(.794,.608,-.608,.794)*q*.877).rgb;
    // On cut walls the horizontal footprint can approach zero. Reproject
    // the coarse grains onto the two vertical planes, leaving flat dunes cheap.
    vec3 face=abs(normalize(sandFace.xyz));
    vec2 dx=dFdx(sandPoint.zy),dy=dFdy(sandPoint.zy);
    vec2 sx=dFdx(sandPoint.xy),sy=dFdy(sandPoint.xy);
    if(face.y<.93){
      vec3 w=face*face; w*=w; w/=max(.0001,w.x+w.y+w.z);
      vec3 a=textureGrad(sandField,sandPoint.zy*.272,dx*.272,dy*.272).rgb;
      vec3 b=textureGrad(sandField,sandPoint.xy*.272,sx*.272,sy*.272).rgb;
      quartz=mix(quartz,w.y*quartz+w.x*a+w.z*b,1.-smoothstep(.76,.93,face.y));
      fine=mix(fine,quartz,.71*(1.-face.y));
    }
    vec2 relief=(ridge.rg-.5)*.89+(quartz.rg-.5)*.913+(fine.rg-.5)*.47;
    vec3 detailNormal=normalize(vec3(relief.x,1.,relief.y));
    float grit=(quartz.b-.457)*.992+(fine.b-.457)*.73;
    float slope=dot(detailNormal,vec3(-.654,.581,-.48))-.58;
    float luminance=.947+.89*slope+.93*(ridge.b-.51)+grit;
    // Micro-occlusion in grooves is strongest on the shaded, leeward side.
    luminance-=max(0.,.415-quartz.b)*.174;
    float shallow=smoothstep(-3.5,1.86,sandPoint.y);
    vec3 pale=mix(vec3(.69,.505,.412),vec3(1.06,1.093,1.102),shallow);
    vec3 baseSand = diffuseColor.rgb*pale;
    float vein=.874+.202*(quartz.b-.45)+.082*sin(sandPoint.y*23.+sin(q.x*1.2)+q.y)+.097*ridge.b;
    vec3 mineral = minerals.r*vec3(.76,.122,.033)+minerals.g*vec3(.938,.948,.916)+minerals.b*vec3(.038,.071,.128)+minerals.a*vec3(.44,.089,.81);
    float weight=dot(minerals,vec4(1.));
    diffuseColor.rgb=mix(baseSand,mineral*vein/max(.001,weight),smoothstep(.152,.758,weight+.49*(ridge.b-.5)+.247*(quartz.b-.48)));
    diffuseColor.rgb*=max(vec3(.188),vec3(1.)+(luminance-1.)*vec3(.825,1.1,1.16));
    diffuseColor.rgb*=sandFace.w*1.053;
    // Light catches a tiny subset of quartz cells. World-space half vectors
    // keep highlights on the ground as the player walks or turns the camera.
    vec3 eye=normalize(cameraPosition-sandPoint);
    vec3 halfSun=normalize(eye+vec3(-.517,.776,-.362));
    vec3 facet=normalize(sandFace.xyz+vec3(relief.x*1.63,.01,relief.y*1.63));
    float shine=max(0.,dot(halfSun,facet));
    float glint=shine*shine;
    glint*=glint;glint*=glint;glint*=glint;
    float sparkle=smoothstep(.711,.892,quartz.b)*(.206+glint*.86);
    vec3 spec=mix(vec3(.985,.865,.582),vec3(.62,.938,1.),minerals.b+minerals.a);
    diffuseColor.rgb+=spec*sparkle;
   `)}}function wd(i,t,e=!0){let n=ct(i),s=10111781,r=12808759,o=5516320;e&&(et(n,552567,0,0,.54,.102,.7,.16,32).rotation.x=Wt);for(let l=0;l<6;l++)et(n,l%2?753024:480352,0,0,.17+l*.009,.103+l*.001,.008,.102+l*.001,28).rotation.x=Wt;et(n,o,0,0,.111,.105,.098,.098,32).rotation.x=Wt;for(let l of[.071,.132,.159])et(n,l===.132?12151085:3811363,0,0,l,.108,.012,.108,32).rotation.x=Wt;for(let l=0;l<40;l++){let h=l*Me/20;L(n,16766074,.107*Math.cos(h),.107*Math.sin(h),.089,.008,.003,.0028).rotation.z=h+Wt}let a=ct(n,-.081,.06,.109);a.rotation.z=.88,L(a,12614464,0,0,0,.099,.019,.053,.006),L(a,o,0,.011,0,.073,.005,.032,.002),L(a,ce,0,.016,0,.061,.004,.005);for(let l of[-.042,.042])et(a,16764789,l,.012,0,.004,.006);We(n,s,0,.002,-.005,.106,.073,.128,28),L(n,o,0,.054,-.034,.161,.046,.129,.022),L(n,r,0,.072,-.023,.137,.019,.085,.009);for(let l=0;l<3;l++)L(n,8536099,0,.083,-.04+l*.019,.102,.005,.009,.002);for(let l=0;l<9;l++)for(let h of[-1,1])L(n,15905125,h*.063,.081,l*.009-.059,.003,.003,.005);function c(l,h){for(let u=0;u<l.length;u++){let f=l[u],d=l[u+1],m=h*(1-.062*u);if(We(n,u===0?r:s,...f,m*1.02,m*1.02,m*1.02,16),d){Qt(n,u===0?s:r,f,d,m*.99);let x=f.map((g,p)=>g*.38+d[p]*.62);Qt(n,o,x,x.map((g,p)=>g+(d[p]-f[p])*.066),m*1.015)}}}for(let l=0;l<4;l++){let h=(l-1.5)*.046;!l&&t?c([[h,.041,-.081],[-.076,.056,-.176],[-.08,.025,-.232],[-.088,-.026,-.261]],.026):c([[h,.041,-.083],[h,.021,-.162+l*.009],[h,-.032,-.172+l*.009],[h-.006,-.064,-.132+l*.008]],.0255-l*8e-4)}return c(t?[[-.079,-.023,-.018],[-.124,-.057,-.099],[-.129,-.081,-.17],[-.098,-.071,-.223]]:[[-.073,-.019,-.023],[-.113,-.036,-.081],[-.089,-.052,-.147],[-.035,-.054,-.152]],.036),n}function Ch(i,t,e){let n=ct(i,0,t,e),s=11491368,r=8075294,o=14981971;L(n,s,.023,.045,0,.118,.067,.172,.032),L(n,r,.03,.074,.009,.087,.025,.13,.012);for(let l=0;l<4;l++){let h=(l-1.5)*.041,u=.021-l*7e-4,f=[[.042,.052,h],[.056,-.009,h],[.017,-.049,h],[-.024,-.032,h]];f.forEach((d,m)=>{let x=f[m+1];We(n,m===2?r:s,...d,u,u,u,14),x&&Qt(n,m===1?r:s,d,x,u)}),L(n,o,.03,.087,h*.79,.057,.004,.006,.002)}let a=[[.004,.045,.05],[-.042,.033,.004],[-.049,.001,-.044],[-.031,-.023,-.077]];a.forEach((l,h)=>{We(n,s,...l,.025),a[h+1]&&Qt(n,s,l,a[h+1],.024)});let c=ct(n,.068,.036,.102);c.rotation.set(.32,.37,0,"YXZ");for(let[l,h,u,f]of[[0,.069,r,.103],[.022,.072,s,.029],[.042,.074,4466456,.013],[.056,.071,fn,.03]])et(c,u,0,0,l,h,f,h,24).rotation.x=Wt;L(c,ce,-.014,.071,.022,.04,.01,.024,.004),et(c,484725,0,0,.27,.069,.43,.115,24).rotation.x=Wt}function Sd(i,t=!1){let e=ct();if(!i)return wd(e,!0,t),di(e);if(i>=4&&i<=6){for(let r of[-.128,.124])L(e,yt,0,.187,r,.052,.174,.044,.01);L(e,yt,0,.257,0,.06,.049,.31,.014),t&&Ch(e,.257,0);let n=[md(e,i)].flat(),s=ct();s.add(e),e.updateMatrixWorld(!0);for(let[r,o]of n.entries())s.attach(o),o.name=i===4?"hammer":"bit"+r,di(o);return di(e),s}if(i<4){let n=[0,.105,.176,.219][i];if(i===3)for(let s=-4;s<=4;s++)L(e,ce,.045*s,0,-.618,.026,.019,.083,.006),et(e,yt,.045*s,.018,-.588,.008,.006,.008,6);for(let s of[-1,1]){Qt(e,12946501,[s*.022,.02,-.273],[s*n*.8,.029,-.374],.009);for(let r=0;r<6;r++)et(e,bt,s*(n-.013),.021,-.389-r*.033,.004,.014,.004,6)}et(e,fa,0,0,.02,.024,.73).rotation.x=Wt;for(let s of[.26,-.19,-.31])et(e,s===-.31?bt:yt,0,0,s,.032,.09).rotation.x=Wt;L(e,bt,0,0,-.46,n*2,.025,.29,.011);for(let s of[-1,1])L(e,12568524,s*n,.019,-.455,.025,.066,.26,.009).rotation.z=-.38*s;L(e,i===1?ce:yt,0,.012,-.327,n*2,.04,.055,.012);for(let s=-1;s<=1;s++)et(e,yt,s*n*.55,.019,-.375,.009,.008);for(let s of[-1,0,1]){let r=s*n*.53;L(e,6714241,r,.015,-.466,.012,.012,.135,.004),L(e,14674927,r,.022,-.471,.006,.004,.12)}L(e,16250347,0,0,-.604,n*1.99,.019,.017,.005);for(let s=0;s<6;s++)et(e,5714723,0,0,-.122+s*.012,.026,.006).rotation.x=Wt;t&&Ch(e,0,.132)}else{let n=Nr(i-5);et(e,yt,0,0,.13,.129,.55).rotation.x=Wt,et(e,n,0,0,0,.149,.29).rotation.x=Wt;for(let s=0;s<8;s++)et(e,s%2?yt:bt,0,0,.145+s*.035,.137,.017).rotation.x=Wt;et(e,yt,0,0,-.235,.092,.22).rotation.x=Wt,et(e,n,0,0,-.383,.192,.16,.092).rotation.x=Wt;for(let[s,r,o]of[[-.46,.2,yt],[-.438,.18,ce],[-.302,.103,bt],[-.132,.15,yt],[.126,.15,yt]])et(e,o,0,0,s,r,.023).rotation.x=Wt;for(let s=0;s<8;s++){let r=s*Me/4;et(e,bt,.138*Math.cos(r),.138*Math.sin(r),-.15,.009,.014,.009,6).rotation.x=Wt}for(let s of[-.123,.12])L(e,yt,0,.19,s,.045,.147,.046,.01);L(e,yt,0,.257,0,.052,.046,.29,.014),L(e,fn,-.141,0,0,.036,.105,.196,.015);for(let s=-2;s<=2;s++)L(e,Fe,-.161,.012,s*.033,.01,.045,.018);for(let s=0;s<15;s++){let r=Me*2*s/15,o=ct(e);o.rotation.z=r,L(o,yt,0,.136,-.382,.016,.012,.148,.005).rotation.x=.56,et(o,bt,0,.197,-.465,.009,.011,.009,6),et(o,yt,0,.148,.082,.007,.011,.007,6)}for(let s=0;s<6;s++)L(e,2107699,-.113,.099,s*.018-.081,.045,.009,.01,.003).rotation.z=.78;for(let s of[-.098,.098])L(e,bt,-.152,0,s,.016,.106,.012,.006);t&&Ch(e,.257,0),gd(e,i,n)}return di(e)}function ay(i,t){let e=ct(),n=ct(e),s=Nr(i),r=1.5+i*.055+t[1]*.044;xd(n,i,r,t),L(n,yt,0,.75,0,2.27,.62,3.25,.12),L(n,s,0,1.15,.32,2.48,.65,2.92,.12),L(n,yt,0,1.55,.94,1.97,.22,1.28,.07),L(n,1270390,0,1.95,-.48,1.65,1.24,1.45,.15),L(n,s,0,2.61,-.45,1.94,.18,1.75,.07);for(let c=-2;c<=2;c++)L(n,4346464,c*.31,1.66,.99,.16,.035,1);for(let c of[-1,1]){let l=c*1.12;L(n,2173236,l,.53,0,.691,.924,3.475,.419),L(n,s,l,1.075,0,.78,.16,3.4,.055);for(let h=-2;h<=2;h++)for(let[u,f,d]of[[.36,.318,4739162],[.395,.226,8884881],[.43,.133,s],[.457,.066,yt]])et(n,d,l+c*u,.51,h*.65,f,.055,f,12).rotation.z=Wt;for(let h of[-1.15,.19])Qt(n,yt,[c*.84,1.36,h],[c*.84,2.59,h],.059);for(let h of[-1.23,-1.36])L(n,h===-1.23?yt:16774599,c*.61,2.59,h,.35,.19,.17,.04);Qt(n,yt,[l,1.1,-.62],[l,.55,-2.12],.147),Qt(n,bt,[l,.55,-2.12],[l,1.51,-.48],.068),Qt(n,s,[l,1.51,-.48],[l,1.09,-1.2],.123),L(n,s,c*(r+.04),.61,-2.15,.139,1.12,1.18,.06),et(n,yt,c*(r+.12),.58,-2.15,.24,.13).rotation.z=Wt,et(n,bt,c*1.01,1.83,.64,.115,1.15),et(n,yt,c*1.01,2.41,.64,.136,.12),i>1&&et(n,fn,c*.77,1.87,1.14,.22,.69)}for(let c=-3;c<=3;c++)L(n,yt,c*.234,1.19,1.785,.131,.38,.045);L(n,s,0,1.16,-1.99,r*2,.19,1,.045).rotation.x=-.13;for(let c=-5;c<=5;c++)L(n,yt,c*.205,1.14,-1.228,.104,.291,.048);for(let c of[-1,1]){for(let l=0;l<4;l++)L(n,yt,c*(r-.18-.16*l),1.103,-2.51,.073,.147,.046).rotation.z=-.51;for(let l=0;l<3;l++)et(n,bt,c*(r+.113),.91-.32*l,-2.54,.044,.032,.044,6).rotation.z=Wt;L(n,1528680,c*.451,1.97,-1.219,.763,.936,.03,.014),L(n,6925244,c*.451,2.37,-1.239,.751,.068,.012);for(let l=0;l<2;l++)L(n,3438987,c*.451+.24-l*.102,2.12,-1.238,l?.027:.088,.412,.006).rotation.z=-.39;L(n,1528680,c*.83,2.071,-.477,.022,.718,1.027,.01),L(n,1189937,c*.855,2.046,-.43,.047,.867,.059),L(n,13556183,c*.872,1.657,-.369,.059,.04,.256);for(let l=0;l<4;l++)L(n,3689044,c*.858,1.473,-.232-l*.115,.043,.11,.067);L(n,yt,c*.853,1.93,-.43,.031,.085,1.32),L(n,bt,c*1.125,1.965,-.78,.311,.27,.146,.026),Qt(n,yt,[c*.844,1.795,-.58],[c*1.123,1.93,-.72],.043)}for(let c of[-1,1]){let l=c*.8;for(let h of[1.51,2.44])L(n,yt,0,h,-1.252,1.61,.056,.063,.01);Qt(n,yt,[l,1.54,-1.267],[l*.23,1.83,-1.267],.016),L(n,yt,l*.46,1.8,-1.276,.64,.036,.03).rotation.z=c*-.25,L(n,yt,l*.64,2.781,-1.17,.68,.219,.24,.042);for(let h=-2;h<=2;h++)L(n,16774343,l*.64+h*.116,2.78,-1.296,.091,.127,.027,.012);Qt(n,bt,[c*1.32,1.22,-1.08],[c*1.32,1.88,-1.08],.044),Qt(n,bt,[c*1.32,1.88,-1.08],[c*1.32,1.88,.09],.044),Qt(n,bt,[c*1.32,1.88,.09],[c*1.32,1.22,.09],.044),et(n,bt,c*(r+.21),.58,-2.15,.14,.079,.14,8).rotation.z=Wt;for(let h=0;h<8;h++){let u=Me*h/4;et(n,bt,c*(r+.12),.58+.395*Math.sin(u),-2.15+.402*Math.cos(u),.043,.06,.043,6).rotation.z=Wt}L(n,yt,l,1.37,1.804,.48,.211,.063,.019);for(let h=0;h<3;h++)L(n,h?14502197:ce,l+(h-1)*.136,1.38,1.85,.11,.129,.047,.014);for(let h=0;h<7;h++)L(n,yt,c*1.485,1.133,-.85+.31*h,.062,.075,.175).rotation.x=.3}et(n,yt,0,2.773,-.15,.177,.186),et(n,16738337,0,2.921,-.15,.132,.157),We(n,16757801,0,3.01,-.15,.13,.047,.13),di(n);let o=ct(e,0,.58,-2.15);o.name="drum",et(o,6898219,0,0,0,.45,r*2).rotation.z=Wt;let a=4+Math.floor(i/4)+Math.floor(t[2]/3);for(let c=-a;c<=a;c++){let l=c*r/(a+.6);et(o,s,l,0,0,.537,.06).rotation.z=Wt;for(let h=0;h<6;h++){let u=h*Me/3+c*.25;L(o,bt,l,.509*Math.cos(u),.509*Math.sin(u),.19,.155+t[2]*.007,.12).rotation.x=u}}return Xe(o),e}function cy(i){let t=ct(),e=1.47;et(t,yt,0,.21,0,1.8,.42,1.62);for(let n=0;n<6;n++){let s=e-n*n*.023;for(let r=0;r<18;r++){let o=(r+n%2*.5)*Me/9,a=L(t,[11882539,13132593,14186815][(r+n)%3],Math.sin(o)*s,.55+n*.325,Math.cos(o)*s,.336*s,.305,.28,.025);a.rotation.y=o}}et(t,yt,0,2.46,0,1.03,.31,.6),et(t,9322027,0,3.3,0,.53,1.63,.39);for(let n of[2.7,3.83,4.1])et(t,yt,0,n,0,.55,.15);for(let n=0;n<3;n++)We(t,[yt,16074768,16764473][n],0,.87,1.48+n*.061,.92-n*.139,.99-n*.14,.19);for(let n=-4;n<=4;n++){let s=n*.35;L(t,Lr,Math.sin(s)*.97,.96+Math.cos(s),1.61,.31,.29,.33,.028).rotation.z=-s}for(let n=-4;n<=4;n++)Qt(t,4730147,[n*.163,.51,1.917],[n*.163,1.14-.018*n*n,1.917],.035);for(let n of[.67,.96])L(t,6240032,0,n,1.939,1.58,.061,.06);for(let n of[.37,2.48,3.93])Ue(t,4795938,0,n,0,n<1?1.66:n<3?.93:.54,.057);return L(t,yt,0,.55,1.83,2.42,.21,.96,.06),vd(t,i),di(t)}function ly(i){let t=ct();return yd(t,i),di(t)}function hy(i){let t=ct();for(let s=0;s<i;s++)L(t,s%2?fn:5630440,0,s*.021,0,.414,.019,.248,.005),L(t,15335423,0,s*.021+.006,.123,.401,.003,.004);let e=i*.021;for(let s of[-1,1])L(t,10049077,s*.13,e/2-.01,0,.025,e+.009,.254,.004);Xe(t);let n=wd(null,!1);di(n);for(let s of[-1,1]){let r=n.clone();r.position.set(s*.193,-.048,.059),r.rotation.set(.22,s*.47,s*2.63,"YXZ"),r.scale.set(s*.52,.52,.52),t.add(r)}return t}var ns=new Map;function Hs(i,t,e=[0,0,0,0,0,0]){let n=i+t+(i==="car"?":"+e.join(","):""),s=ns.get(n);if(s)ns.delete(n);else if(i==="car"?s=t?ay(t,e):Sd(0):i==="bag"?s=ly(t):i==="kiln"?s=cy(t):i==="glass"?s=hy(t):s=Sd(t,i==="held"),ns.size>=8){let r=ns.keys().next().value;ns.get(r).traverse(o=>{var a;return(a=o.geometry)==null?void 0:a.dispose()}),ns.delete(r)}return ns.set(n,s),s.clone()}function Td(i,t){let e=ct(i);et(e,fa,0,0,0,t,.35,t,32),et(e,Lr,0,.19,0,t*.91,.09,t*.91,32);for(let n of[.29,.72,.94])Ue(e,ce,0,.25,0,t*n,.037);for(let n=0;n<20;n++){let s=Me*n/10;L(e,n%5===0?fn:fa,t*.6*Math.sin(s),.255,t*.6*Math.cos(s),.09,.05,t*(n%5===0?.58:.25)).rotation.y=s}return We(e,Fe,0,.28,0,.23,.14,.23),Xe(e)}var Rh=[];function Ad(i){let t=i%3;if(!Rh[t]){let e=ct(),n=[14259762,15186535,5756875][t];L(e,5056025,0,-.007,0,.75,.418,.52,.043);for(let s=0;s<3;s++)L(e,10441264,0,-.123+s*.124,0,.765,.111,.532,.014);et(e,7549979,0,.17,0,.247,.747,.247,18).rotation.z=Wt;for(let s of[-.16,.163])L(e,n,0,s,0,.799,.048,.56,.008);for(let s of[-.295,.295]){L(e,n,s,0,0,.054,.394,.567,.011),et(e,n,s,.17,0,.257,.051,.257,18).rotation.z=Wt;for(let r of[-.29,.29])for(let o of[-.12,.09])We(e,yt,s,o,r,.014)}for(let s of[-.292,.292])L(e,ce,0,.134,s,.156,.18,.037,.017),L(e,yt,0,.141,s*1.07,.104,.098,.021).rotation.z=Me/4,L(e,Fe,0,.141,s*1.12,.075,.075,.021).rotation.z=Me/4;Rh[t]=Xe(e)}return Rh[t].clone()}var uy=new Rt(15049816),Ed=(...i)=>new E(...i);function fy(i){let t=Ke(i,new li(230,36,18),new we({side:Ge,depthWrite:!1,uniforms:{storm:{value:0},skyMap:kn("firmament")},vertexShader:"varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec3 dir;uniform float storm;uniform sampler2D skyMap;
    void main(){
      vec3 d=normalize(dir);
      vec2 uv=vec2(atan(d.z,d.x)*.1591549431,(1.-d.y)*.884956);
      vec3 tone=texture2D(skyMap,uv).rgb;
      gl_FragColor=vec4(mix(tone,vec3(.84,.409,.177),storm*.94),1.);
      #include <colorspace_fragment>
    }`}));return t.castShadow=!1,t.renderOrder=6,t}function dy(i){let t=i.children[0],e=t.material=t.material.clone(),n=kn("strata");e.onBeforeCompile=s=>{s.uniforms.strata=n,s.vertexShader=`varying vec3 stone;
`+s.vertexShader.replace("#include <begin_vertex>",`#include <begin_vertex>
stone=position;`),s.fragmentShader=`uniform sampler2D strata; varying vec3 stone;
`+s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
   float v=stone.y*2.3+sin(stone.x*.74+stone.z*.42)*.34+sin(stone.z*1.87)*.09;
   float f=sin(v*2.)*.037+sin(v*5.8)*.042+sin(v*1.16)*.09;
   vec3 grain=texture2D(strata,vec2((stone.x+stone.z*.79)*.061,stone.y*.072)).rgb;
   vec3 bed=texture2D(strata,stone.xz*.174).rgb;
   diffuseColor.rgb*=.94+f+.11*smoothstep(.25,.32,sin(v*3.))+(grain.r-.51)*.91;
   diffuseColor.rgb*=.92+.18*bed.g+.59*(bed.r-.47);
   diffuseColor.rgb*=mix(vec3(.68,.5,.54),vec3(1.1,1.,.93),smoothstep(-1.,18.,stone.y));
  `)}}function py(i){let t=new yn(Je+21,40).rotateX(-Wt);t.setAttribute("oreMix",new Ot(new Uint8Array(16),4,!0)),t.setAttribute("cavity",new Ot(new Uint8Array(4).fill(255),1,!0));let e=new _n({color:14657126});Eh(e);let n=Ke(i,t,e,0,-.004,20);n.castShadow=!1;let s=ct(i);L(s,9520434,0,Ee-.41,-He/2,Je+8,.8,He+1),L(s,13599824,0,-3.103,13,Je+12,6.1,26);for(let r=-1;r<=1;r+=2)L(s,11167043,r*(Je/2+2),-3,-He/2,4,6,He);L(s,11167043,0,-3,-He-1,Je,6,2),Xe(s),dy(s),s.children[0].castShadow=!1}function Cd(i,t,e,n,s,r=0,o=2.72){let a=i.children.length;eh(i,t,e,n,s,r);let c=i.children[a];c.scale.setScalar(o/2.9),c.material.map.anisotropy=4}var ma=class{constructor(t,e=2){this.t=t,this.t.revision=0;let n=this.scene=new hr;n.fog=new lr(16766635,.0088),this.sky=fy(n),n.add(new yr(16774893,14724505,1.68)),this.solar=new ea(n),this.sun=this.solar.light,py(n),this.props=[],this.tier=e,nd(this,Cd),qn(n,-4,.082,2.5,5.57,5.3),qn(n,4,.082,2.5,6.71,5.67,-2.24),qn(n,-2,.009,9.5,9,5.7),qn(n,-2,.083,8.57,8.61,5.39),rd(this),this.sandGeo=new yn(Je,He,ne-1,$e-1).rotateX(-Wt),this.tiles=new ua(this.sandGeo),this.buildings=new Map,this.deposits=Tr.map(({x:h,z:u,depth:f,kind:d},m)=>{let x=new bn(n,"geode"+d,h,En(h,u)-f,u,m*2.4,0,26);return x.buried=x.position.y,x.visible=!1,x.ready=()=>{ia(x,this.t,!0),this.shadowDirty=!0},x.failed=()=>{x.children.length||x.add(bd(d))},x}),this.hatches=wr.map(([h,u,f])=>{let d=new bn(n,"vault",h,En(h,u)-f,u,0,9,55);return d.visible=!1,d.ready=()=>{d.lock=d.object.getObjectByName("lock"),this.shadowDirty=!0},d.failed=()=>{d.children.length||d.add(Md())},d}),this.sand=Ke(n,this.sandGeo,new _n({color:15908210}),0,0,-He/2),this.sand.frustumCulled=!1,this.sand.castShadow=!1,Eh(this.sand.material),this.sync(!0),this.glow=new _r(16739105,12,6),this.glow.position.set(-2.5,1.44,1),n.add(this.glow),this.stack=Ef(this.forge),this.foundry=new ta(this.forge,this.stack),this.plume=hd(n),this.marks=new la(n),this.vehicleFX=new ha(n);let s=new ae,r=Float32Array.from({length:1700*3},()=>Math.random()*24-12);s.setAttribute("position",new Ot(r,3)),this.gust=new Nn(s,new Us({size:.042,color:16770220,transparent:!0,depthWrite:!1})),n.add(this.gust),this.markers=rn.map(([h,u,f,d],m)=>{let x=En(u,f)-d,g=new bn(n,"astrolabe",u,x,f,0,15,103);g.ready=()=>{this.shadowDirty=!0,g.pointer=g.object.getObjectByName("needle")},g.failed=()=>{if(g.object||g.pointer)return;Td(g,1.42),et(g,Lr,0,-3.51,0,1.35,7,1.4,10);let y=g.pointer=ct(g,0,.3,0);Qt(y,ce,[0,0,0],[0,.46,-1.06],.07),We(y,Fe,0,.46,-1.06,.127)};let p=ct(n,u,x,f);if(m<rn.length-1){let y=rn[m+1];Qt(p,new vn({color:16774036}),[0,.55,0],[y[1]-u,En(y[1],y[2])+.35-x,y[2]-f],.048)}return p.visible=!1,{g,beam:p,y:x}}),this.treasures=Sr.map((h,u)=>{let f=new bn(n,"cache"+u%3,h.x,Kl(h),h.z,0,12,46);return f.buried=f.position.y,f.ready=()=>{ia(f,this.t,!1),this.shadowDirty=!0},f.failed=()=>{f.children.length||f.add(Ad(u))},f.visible=!1,f});let o=new Ci(1);this.pebbles=new Ze(o,new _n,340),this.pebbles.boundingSphere=new Pe(new E(0,-1,-12.2),17),this.pebbles.instanceMatrix.setUsage(pe),this.pebbleSeeds=Array.from({length:340},(h,u)=>{let f=u*2.39996,d=.42+Math.abs(Math.sin(u*79))*2.14;return this.pebbles.setColorAt(u,new Rt([13467722,15840624,10048054,11824966][u%4])),[(u%2?1:-1)*(3.8+Math.floor(u/85)*2)+Math.cos(f)*d,-(4.8+Math.floor(u/85)*4.85)+Math.sin(f)*d,.024+Math.pow(Math.abs(Math.sin(u*12)),9)*.19]}),this.scatter([0,ne-1,0,$e-1]),n.add(this.pebbles),this.beacon=ct(n);let a=new vn({color:5570546,transparent:!0,opacity:.74}),c=Ke(this.beacon,new $i(.19),a,0,.27,0);c.scale.y=1.56,Ue(this.beacon,a,0,.27,0,.244,.018),et(this.beacon,a,0,-.25,0,.016,.6),this.worm=new ca(n),this.cursor=Ue(n,new vn({color:16774827,transparent:!0,opacity:.84}),0,0,0,1,.017),this.cursor.renderOrder=1,this.cursor.castShadow=!1,this.contour=new na(this.cursor),this.particles=new Ze(new Ci(.023),new _n({color:16777215,flatShading:!0}),190);for(let h=0;h<190;h++)this.particles.setColorAt(h,new Rt([15179844,16765312,16170597,16770982,12942901][h%5]));this.particles.frustumCulled=!1,n.add(this.particles),this.dust=[],this.reusable=Array.from({length:190},()=>({p:Ed()})),this.particles.instanceMatrix.setUsage(pe),this.particles.instanceColor.setUsage(pe),this.particles.visible=!1,this.scratch=new ye,this.supply=ct(n);let l=[-4,8.5,2.5];for(let[,h,u]of rn){let f=u<-100?[-10.12,7.1,u+3]:[h-3,En(h,u)+8.65,u];Qt(this.supply,fn,l,f,.125),Qt(this.supply,yt,[f[0],-5,f[2]],f,.104),et(this.supply,ce,f[0],f[1],f[2],.317,.49),l=f}Xe(this.supply)}scatter([t,e,n,s]){var a;let r=(a=this.rockDummy)!=null?a:this.rockDummy=new ye,o=!1;this.pebbleSeeds.forEach(([c,l,h],u)=>{let f=(c+Je/2)*2,d=(l+He)*2;if(f<t||f>e||d<n||d>s)return;o=!0;let m=this.t.at(c,l);r.position.set(c,m,l),r.rotation.set(u*.81,u*.3,u*.17),r.scale.set(h*1.1,h*.6,h*.85),m<=Ee+.005&&r.scale.setScalar(0),r.updateMatrix(),this.pebbles.setMatrixAt(u,r.matrix)}),o&&(this.pebbles.instanceMatrix.needsUpdate=!0)}sync(t=!1){var d;if(!t&&!this.t.changes)return;let e=this.sandGeo,n=this.t.h,{normal:s,position:r,oreMix:o,cavity:a}=e.attributes,[c,l,h,u]=t?[0,ne-1,0,$e-1]:this.t.changes,f=(d=this.tileNormal)!=null?d:this.tileNormal=Ed();for(let m=Math.max(0,h);m<=Math.min($e-1,u);m++)for(let x=Math.max(c,0);x<=Math.min(l,ne-1);x++){let g=m*ne+x,p=n[x>=2?g-2:g]+n[x<ne-2?g+2:g]+n[m>=2?g-2*ne:g]+n[m<$e-2?g+2*ne:g]-4*n[g];a.array[g]=Math.max(126,Math.min(255,Math.round(241-p*43/Qi)));let y=this.t.surface(g);o.setXYZW(g,+(y===1),+(y===2),+(y===3),+(y===4)),r.setY(g,Ee+n[g]/Qi-(n[g]?0:.06)),f.set(n[x?g-1:g]-n[x<ne-1?g+1:g],Qi,n[m?g-ne:g]-n[m<$e-1?g+ne:g]).normalize(),s.setXYZ(g,f.x,f.y,f.z)}this.tiles.upload(c,l,h,u),this.pebbles&&u>$e-49&&this.scatter([c,l,h,u]),this.t.changes=null}emit(t,e,n){let s=this.t.layer(t.x,t.z),r=this.tier===0?n?6:19:n?17:42;for(let o=0;o<r&&this.dust.length<(this.tier===0?68:188);o++){let a=this.reusable.pop(),c=a.p.copy(t),l=Math.random()*Me*2,h=Math.random()*e*.74;c.x+=h*Math.sin(l),c.z+=h*Math.cos(l),c.y=this.t.at(c.x,c.z)+.06,a.vacuum=n,a.layer=s,a.t=0,a.a=l,a.size=.43+Math.random()*.75,a.speed=1.9+Math.random()*1.7,this.dust.push(a)}}tick(t,e,n,s,r,o,a,c){var x,g;this.t.changes&&this.t.revision++,this.sync(),this.contour.follow(this.t),this.tiles.select(n,this.tier),this.vehicleFX.update(t,a,o,this.t),this.marks.tick(t,this.t,c,r),this.ship.position.set(27*Math.sin(t.time*.016-.084),6.24+.626*Math.sin(t.time*.216),-49-9*Math.sin(t.time*.028)),this.ship.rotation.y=.24+.479*Math.cos(t.time*.018),this.ship.rotation.z=.038*Math.sin(t.time*.209);for(let p of this.props)p.tick(n,t,this.tier,this.tiles.frustum);Uf(t.time,r),this.clusters.tick(n,this.tier);let{x:l,z:h,time:u,stage:f}=t;if(this.sky.position.copy(n.position),this.sky.material.uniforms.storm.value=r,this.scene.fog.density=.00855+r*.07,this.scene.fog.color.setHex(16766635).lerp(uy,Ae.smoothstep(r,0,.86)),this.solar.follow(l,h)&&(this.shadowDirty=!0),this.glow.intensity=(t.queue>0?14:3.8)+Math.sin(12*u)*1.1,this.foundry.update(t,e,n,this.tier),this.plume(u,t.queue>0&&h>-43,r,this.tier),this.gust.visible=r>.02,this.gust.visible){this.gust.material.opacity=.62*r,this.gust.position.copy(n.position);let p=this.gust.geometry.attributes.position;for(let y=0;y<p.count;y++)p.setX(y,(p.getX(y)+12+e*17)%24-12);p.needsUpdate=!0}if(this.level!==t.kiln&&(this.level=t.kiln,this.kit&&(this.forge.remove(this.kit),_e(this.kit),this.kit=null),t.kiln)){let p=t.kiln;fi("kit"+p).then(y=>{if(this.level!==p){_e(y);return}this.forge.add(y),this.kit=y,this.shadowDirty=!0}).catch(()=>{})}if(this.kit&&(this.kit.visible=h>-35),this.supply.visible=f>=3||!!Ii(t,"lift"),this.lastTech!==t.tech&&(this.lastTech=t.tech,Ql.filter(p=>p.group===3).forEach(({id:p,title:y},v)=>{if(!Ii(t,p)||this.buildings.has(p))return;let M=(v%2?1:-1)*(9+Math.floor(v/2)*4.57),R=new bn(this.scene,"outpost"+v,M,0,10.8,0,0,77);R.failed=()=>{R.children.length||R.add(_d(v))},this.props.push(R),Cd(this.scene,y,M,2.8,8.52,Me),this.buildings.set(p,R)})),this.coverRevision!==this.t.revision||this.openCount!==t.opened.length||this.foundCount!==t.found.length||this.oreCount!==t.oreFound.length||this.stage!==f){this.stage=f,this.coverRevision=this.t.revision,this.openCount=t.opened.length,this.foundCount=t.found.length,this.oreCount=t.oreFound.length;for(let[p,y]of[[t.oreFound,this.deposits],[t.found,this.treasures]]){let v=y===this.deposits;y.forEach((M,R)=>{let{x:A,z:T}=M.position,P=this.t.at(A,T);M.exposed=!p.includes(R)&&P<M.buried+(v?.355:.43),M.exposed&&(ia(M,this.t,v),this.shadowDirty=!0),M.exposed||(M.visible=!1)})}this.hatches.forEach((p,y)=>{p.exposed=this.t.at(p.position.x,p.position.z)<p.position.y+.13,p.exposed||(p.visible=!1),p.unlocked=t.opened.includes(y)}),this.markers.forEach(({g:p,y},v)=>{let{x:M,z:R}=p.position,A=v<f||this.t.at(M,R)<y+1.286;for(let T=0;!A&&T<12;T++){let P=T*Me/6;A=this.t.at(M+1.48*Math.sin(P),R+1.48*Math.cos(P))<y+.9}p.exposed=A,A||(p.visible=!1)})}for(let p of this.treasures)p.exposed&&p.tick(n,t,this.tier,this.tiles.frustum);for(let p of this.deposits)p.exposed&&p.tick(n,t,this.tier,this.tiles.frustum);for(let p of this.hatches)p.exposed&&(p.tick(n,t,this.tier,this.tiles.frustum),p.visible&&p.lock&&p.unlocked&&(p.lock.rotation.y+=(Me*.78-p.lock.rotation.y)*(1-Math.exp(-e*3.93))));if(f===rn.length&&((x=this.garden)!=null||(this.garden=od(this.scene,this)),this.garden(u,n,this.tier)),this.beacon.visible=f<rn.length&&t.sold>0,this.beacon.visible){let[,p,y]=rn[f];this.beacon.position.set(p,Math.max(this.markers[f].y+.69,this.t.at(p,y))+.79+.134*Math.sin(3*u),y),this.beacon.rotation.y=u*1.66}this.markers.forEach(({g:p,beam:y},v)=>{var M,R;y.visible=v<f,p.exposed&&(p.tick(n,t,this.tier,this.tiles.frustum),!(!p.visible||!p.pointer)&&(p.pointer.rotation.y=v<f?Math.atan2(rn[v][1]-(((M=rn[v+1])==null?void 0:M[1])||0),(((R=rn[v+1])==null?void 0:R[2])||-114)*-1+rn[v][2]):u*.35))}),this.worm.tick(t,e,this.t,this.tier);let d=this.scratch;if(!this.dust.length){this.particles.visible=!1;return}let m=0;for(let p of this.dust){let{p:y,a:v,vacuum:M,t:R}=p;if(R>=1){this.reusable.push(p);continue}this.dust[m]=p,d.position.copy(y),M?d.position.lerp(s,R):(d.position.x+=Math.cos(v)*R*.8,d.position.z+=Math.sin(v)*R*.8),d.position.y+=M?Math.sin(R*Me)*.38:4*R*(1-R)*p.size*.57,d.scale.setScalar(p.size*(1-.51*R)),d.rotation.set(R*7,v+R*9,v),d.updateMatrix(),(g=this.sandTint)!=null||(this.sandTint=new Rt),this.particles.setColorAt(m,this.sandTint.setHex(th[p.layer]).multiplyScalar(.68+p.size*.43)),this.particles.setMatrixAt(m,d.matrix),p.t+=e*p.speed,m++}if(this.particles.count=this.dust.length=m,this.particles.visible=m>0,m)for(let p of[this.particles.instanceColor,this.particles.instanceMatrix])p.clearUpdateRanges(),p.addUpdateRange(0,m*p.itemSize),p.needsUpdate=!0}};var Fr=1.275,is=2*Fr,pi=.46,xa=Math.PI*pi,Ph=(is+xa)*2,ga=38,Rd=1.12,Ih=(i,t)=>(i%t+t)%t;function my(i,t,e){e=Ih(e,Ph);let n,s,r;return e<is?(n=-pi,s=e-Fr,r=0):e<is+xa?(r=(e-is)/pi,n=-pi*Math.cos(r),s=Fr+pi*Math.sin(r)):e<2*is+xa?(r=Math.PI,n=pi,s=Fr-(e-is-xa)):(r=(e-2*is)/pi,n=-pi*Math.cos(r),s=-Fr+pi*Math.sin(r)),i.makeRotationX(-r).setPosition(t,n+.53,s)}function Pd(i,t,e){let n=new Ze(i.geometry,i.material,t);return n.name="running-"+i.name,n.instanceMatrix.setUsage(pe),n.receiveShadow=!0,n.boundingSphere=new Pe(new E(0,.53,0),2.47),e.add(n),n}var va=class{constructor(t,e){this.shoes=Pd(e.getObjectByName("frame"),ga*2,t),this.hubs=Pd(e.getObjectByName("hub"),10,t),this.matrix=new Xt,this.phase=[0,0],this.spin=[0,0],this.write()}advance(t,e,n){let s=t-this.x,r=e-this.z,o=n-this.yaw;if(this.x=t,this.z=e,this.yaw=n,!Number.isFinite(s)||Math.abs(s)+Math.abs(r)>3||s===0&&r===0&&o===0)return 0;let a=Math.atan2(Math.sin(o),Math.cos(o)),c=n-a/2,l=-s*Math.sin(c)-r*Math.cos(c);for(let h=0;h<2;h++){let u=l+(h?1:-1)*a*Rd;this.phase[h]=Ih(this.phase[h]+u,Ph),this.spin[h]=Ih(this.spin[h]-u/.318,2*Math.PI)}return this.write(),l}write(){let t=this.matrix;for(let e=0;e<2;e++){let n=e?1:-1;for(let s=0;s<ga;s++)this.shoes.setMatrixAt(e*ga+s,my(t,n*Rd,this.phase[e]+s*Ph/ga));for(let s=0;s<5;s++)t.makeRotationX(this.spin[e]+s*.43).setPosition(n*1.571,.51,(s-2)*.65),this.hubs.setMatrixAt(e*5+s,t)}this.shoes.instanceMatrix.needsUpdate=!0,this.hubs.instanceMatrix.needsUpdate=!0}},ya=class{constructor(t){let e=t.geometry=t.geometry.clone();t.userData.uniqueGeometry=!0;let{position:n,pigment:s}=e.attributes;this.pigment=s.setUsage(pe),this.segment=Uint8Array.from({length:n.count},(r,o)=>Math.round(n.getX(o)/.03+5.5))}update(t,e){let n=t>=e-5e-4?12:t>0?Math.max(1,Math.floor(t*12/e)):0;if(this.value===n)return;this.value=n;let s=this.pigment.array;for(let r=0;r<this.segment.length;r++){let o=this.segment[r]>=n;s[4*r]=o?27:n===12||n>=10?255:61,s[4*r+1]=o?65:n===12?94:n>=10?174:245,s[4*r+2]=o?76:n===12?21:n>=10?46:213,s[4*r+3]=o?4:6}this.pigment.needsUpdate=!0}};var gy=[0,0,0,0,0,0];function xy(i,t,e){let[n,s,r,o,a,c]=e,l=Nr(t),h=Math.floor((t-1)/3),u=ct(i),f=i.getObjectByName("drum");if(s){let d=i.getObjectByName("frame"),m=d.geometry=d.geometry.clone(),x=m.attributes.position;d.userData.uniqueGeometry=!0;let g=1.5+t*.055;for(let p=0;p<x.count;p++){let y=x.getZ(p);if(y>=-1.41)continue;let v=Math.min(1,(-y-1.41)/.5);x.setX(p,x.getX(p)*(1+v*s*.044/g))}m.computeBoundingBox(),m.computeBoundingSphere(),f.scale.x=1+s*.044/g}r&&(f.scale.y=f.scale.z=1+r*.012);for(let d of[-1,1]){if(n){let m=ct(u,d*1.04,2.09+h*.203,1.36);et(m,yt,0,n*.042,0,.124,n*.084);for(let x=0;x<n;x++)et(m,bt,0,x*.084,0,.148,.035);et(m,ce,0,n*.084,0,.151,.079),et(m,yt,0,n*.084+.051,0,.115,.028)}if(o){let m=o*.046,x=1.974+.12*((t-1)%3)+m/2;L(u,l,d*.884,x,1.052,.078,m,1.28,.015),L(u,l,0,x,1.052+d*.622,1.76,m,.086,.013),L(u,bt,0,x+m/2,1.052+d*.622,1.775,.045,.092),L(u,bt,d*.884,x+m/2,1.052,.11,.045,1.33)}for(let m=0;m<a;m++)L(u,bt,d*1.611,.497,-1.23+m*.35,.059,.243,.132,.015),L(u,yt,d*1.651,.512,-1.23+m*.35,.034,.076,.067);if(r)for(let m=0;m<r;m++){let x=ct(u,d*(.146+.138*m),1.091,-2.475);x.rotation.x=-.159,L(x,ce,0,0,-.178,.104,.098,.411+r*.01,.016),et(x,yt,0,.052,-.106,.03,.023,.03,6)}}for(let d=0;d<c;d++)L(u,d%2?fn:bt,0,1.71+d*.048,1.769,1.436,.026,.083);u.children.length&&(Xe(u),u.children[0].userData.uniqueGeometry=!0)}function vy(i,t,e){let n=Math.min(6,Math.max(1,Math.floor(e))),s=i.getObjectByName("frame");s.removeFromParent();let r=new Ze(s.geometry,s.material,n);r.name="sheets";let o=new Xt;for(let a=0;a<n;a++)r.setMatrixAt(a,o.makeTranslation(0,.021*a,0));i.add(r),i.getObjectByName("ties").scale.y=(.024+.021*(n-1))/.087,i.getObjectByName("seal").position.y=.015+.021*(n-1);for(let a of[-1,1]){let c=a===1?t:t.clone();c.position.set(a*.193,-.048,.059),c.rotation.set(.22,a*.47,a*2.63,"YXZ"),c.scale.set(a*.52,.52,.52),i.add(c)}return i}async function zr(i,t,e=gy,n=!1,s=!1){let r;i==="glass"?r=["parcel","glove"]:i==="cab"?r=["cabin"]:i==="held"&&t?r=["tool"+t,"grip"]:i==="car"&&!t?r=["boots"]:(i==="tool"||i==="held")&&!t?r=["glove"]:i==="kiln"?r=t?["kiln","kit"+t]:["kiln"]:r=[i+t+(n&&i==="car"?"-s":"")],i==="car"&&t&&!s&&r.push("drive");let o=await Promise.allSettled(r.map(fi));if(o.some(c=>c.status==="rejected")){for(let c of o)_e(c.value);if(i==="cab"||i==="relic")throw Error(i);return Hs(i,t,e)}let a=o[0].value;if(i==="glass")return vy(a,o[1].value,t);for(let c of o.slice(1)){let l=c.value;i==="held"&&l.position.set(0,t<4?0:.257,t<4?.132:0),i==="car"&&(l.visible=!1,a.tracks=new va(a,l)),a.add(l)}return i==="car"&&t&&e.some(Boolean)&&xy(a,t,e),a}var yy=new E(0,1,0),Id=i=>new An().setFromAxisAngle(new E(0,0,1),i),_y=Id(.341),My=new An().setFromEuler(new un(.213,.504,-.07,"ZYX")).multiply(Id(.06)),_a=class{constructor(t,e){this.pointer=t.getObjectByName("north"),this.thumb=t.getObjectByName("thumb"),this.index=t.getObjectByName("index"),this.plane=e?_y:My,this.axis=yy.clone().applyQuaternion(this.plane),this.q=new An,this.local=new E,this.angle=0,this.velocity=0}update(t,e,n,s){if(this.index&&this.thumb){let r=Math.sin(Math.PI*Math.pow(n,1.37))**2;this.index.rotation.set(-.142*r,-.027*r,-.018*r),this.thumb.rotation.set(.115*r,.018*r,.072*r)}if(this.pointer){if(this.q.copy(t.quaternion).multiply(e.quaternion).multiply(this.plane).invert(),this.local.set(0,0,-1).applyQuaternion(this.q),this.local.x**2+this.local.z**2>.075){let r=Math.atan2(-this.local.x,-this.local.z)-this.angle,o=Math.atan2(Math.sin(r),Math.cos(r)),a=Math.min(.075,s),c=this.velocity-15*o,l=Math.exp(-15*a);this.angle+=o+(c*a-o)*l,this.velocity=(this.velocity-15*c*a)*l}this.pointer.quaternion.setFromAxisAngle(this.axis,this.angle)}}},Ma=class{constructor(t){this.helm=t.getObjectByName("helm");let e=t.getObjectByName("binnacle");if(e){let n=this.group=new Le;n.position.copy(e.position),n.name="instruments";let s=["binnacle","tach","temp","meter"].map(r=>t.getObjectByName(r));t.add(n);for(let r of s)r&&(r.position.sub(n.position),n.add(r))}}update(t,e=0){let n=Ae.clamp((1.31-t)/.76,0,1);this.group&&(this.group.scale.setScalar(1-.59*n),this.group.position.y=-.457+.034*n,this.group.position.z=-.608-.023*n);let s=this.helm;s&&(s.rotation.set(-.27,0,-e*1.17),s.scale.setScalar(1-.409*n),s.position.set(0,-.649+.023*n,-.343-.054*n))}};var Uh=new WeakMap;function Dd(i){if(Array.isArray(i))return i.map(Dd);if(!(i!=null&&i.isMaterial))return i;if(Uh.has(i))return Uh.get(i);let t=i.clone();return t.onBeforeCompile=(e,n)=>{i.onBeforeCompile.call(t,e,n),e.vertexShader=e.vertexShader.replace("#include <project_vertex>",`
      #include <project_vertex>
      gl_Position.z=gl_Position.z*.33-gl_Position.w*.67;
    `)},t.customProgramCacheKey=()=>i.customProgramCacheKey()+"-near",Uh.set(i,t),t}var Lh=new E,Ud=new E,Dh=new E;function Ld(){let i=ct();L(i,yt,0,-.7,-.72,1.86,.43,.43,.055),L(i,ce,0,-.49,-.74,1.82,.027,.37,.012),L(i,yt,0,-.49,-.61,.48,.146,.19,.035);for(let t=-3;t<=3;t++)L(i,t<2?5827794:3756647,t*.051,-.467,-.512,.039,.046,.008);for(let t of[-1,1])L(i,yt,t*.78,0,-.91,.068,1.36,.065).rotation.z=t*.12,L(i,bt,t*.78,0,-.91,.024,1.36,.079).rotation.z=t*.12;return Xe(i)}var ba=class{constructor(t){this.world=t,this.rig=ct(t),this.swing=0,this.mouth=new E}update(t,e,n,s,r,o,a=2){var z,_,S,F,B,H,Z,O;let c=ts(t),l=Math.min(6,t.carry),h=!!(c&&t.parked&&!t.driving&&(t.x-t.parked.x)**2+(t.z-t.parked.z)**2>(this.far?16:20)**2),u=h||a===0;if(this.truckId!==c||this.truckTech!==t.tech||u!==this.truckLow||this.far!==h){this.truckId=c,this.truckTech=t.tech,this.truckLow=u,this.far=h;let Y=this.truckRequest=(this.truckRequest||0)+1;if(!c)this.truck&&(this.world.remove(this.truck),_e(this.truck)),this.truck=this.body=this.rotor=null;else{(z=this.truck)!=null||(this.truck=ct(this.world));let V=tt=>{if(this.truckRequest!==Y){_e(tt);return}this.body&&(this.truck.remove(this.body),_e(this.body)),this.body=tt,this.truck.add(tt),this.rotor=tt.getObjectByName("drum")};typeof document=="undefined"?V(Hs("car",c,zs(t))):zr("car",c,zs(t),u,h).then(V)}}this.truck&&(this.truck.visible=!t.driving||t.chase,this.truck.position.copy(o.position),this.truck.quaternion.copy(o.quaternion),this.road=((S=(_=this.body)==null?void 0:_.tracks)==null?void 0:S.advance(o.position.x,o.position.z,o.rotation.y))||0);let f=t.driving?"cab":l?"glass"+l:t.tool;if(f!==this.mode){this.mode=f,_e(this.hand),this.rig.clear(),this.swing=0;let Y=this.hand=ct(this.rig);this.bits=[],this.hammer=this.meter=this.tach=this.temp=this.glove=this.cabin=null;let V=st=>{if(Y!==this.hand){_e(st);return}Y.add(st);let Ft=st.getObjectByName("meter");Ft&&(this.cabin=new Ma(st),this.meter=new ya(Ft),this.tach=st.getObjectByName("tach"),this.temp=st.getObjectByName("temp")),typeof f=="number"&&(this.glove=new _a(st,!f)),this.bits=["bit0","bit1"].map(At=>st.getObjectByName(At)),this.hammer=st.getObjectByName("hammer"),Y.traverse(At=>{At.castShadow=!1,At.receiveShadow=!1,At.isMesh&&(At.material=Dd(At.material))})},tt=t.driving?"cab":l?"glass":"held",ot=tt==="glass"?l:t.tool;typeof document=="undefined"?V(t.driving?Ld():Hs(tt,ot)):zr(tt,ot).then(V).catch(()=>V(t.driving?Ld():Hs(tt,ot)))}if(this.rig.visible=!t.driving||!t.chase,t.driving){this.rotor&&(this.rotor.rotation.x-=r?n*8:this.road/.573),!t.chase&&this.meter&&((B=this.cabin)==null||B.update(s.aspect,(F=this.game)==null?void 0:F.turn),this.meter.update(t.sand,Ui(t).cap),(H=this.tach)==null||H.rotation.set(-.264,0,2.2-4.4*e),(Z=this.temp)==null||Z.rotation.set(-.264,0,2.2-.044*Math.min(100,t.heat))),this.mouth.set(0,.58,-2.15).applyQuaternion(o.quaternion).add(o.position),this.rig.position.copy(s.position),this.rig.quaternion.copy(o.quaternion);return}this.rig.position.copy(s.position),this.rig.quaternion.copy(s.quaternion);let d=this.hand,m=t.time,x=t.bob===!1?0:Math.sin(m*12)*e*.009+Math.sin(m*2.5)*.002,g=Ae.clamp((1.17-s.aspect)*1.35,0,1),p=Math.max(0,t.pitch)*.07+Math.max(0,-t.pitch-.7)*.045;if(l){d.position.set(0,-.239+x-p-g*.078-Math.max(0,l-4)*.019,-.61-g*.06),d.rotation.set(Ae.clamp(-t.pitch*.48,-.25,.32),0,0);return}let y=!t.tool,v=t.tool>=4;r&&this.bits.forEach((Y,V)=>{Y&&(Y.rotation.z+=n*(V?-23:23))}),this.hammer&&(this.hammer.position.z=-.415-(r?.044*(1+Math.sin(m*49)):0)),this.swing=Math.max(0,this.swing-n*3.5);let M=Math.sin(this.swing*Math.PI),R=y?.56:v?.66:.79;d.scale.setScalar(R),Lh.set(y?-.093:0,y?-.045:0,y?-.248:v?t.tool<7?-.657:-.465:t.tool===3?-.659:-.604);let A=(y?.242:.273)-g*(y?.209:.129),T=(y?-.206:v?-.353:-.202)-g*(y?-.017:.044),P=(y?-.454:v?-.671:-.572)-g*.064;d.rotation.set((y?.05:v?.24:.156)+(y?.31:.23)*M,(y||v?.46:.36)-.16*g,(y?-.21:v?-.12:.22)*(1-M)+(t.bob===!1?0:Math.sin(m*6)*e*.026),"YXZ"),d.position.set(A,T+x-p,P),M>0&&(Dh.copy(Lh).multiplyScalar(R).applyQuaternion(d.quaternion),Ud.set(0,0,P+Dh.z-.123).sub(Dh),d.position.lerp(Ud,M)),v&&r&&(d.position.y+=Math.sin(m*50)*.003),(O=this.glove)==null||O.update(s,d,this.swing,n),d.localToWorld(this.mouth.copy(Lh))}};function Nd(i){let t=i.prototype,e=t.show,n=t.drawIcon,s=({child:r})=>Nh(r);t.drawIcon=function(r){var o;if((o=this.pending)!=null&&o.length){this.scene.addEventListener("childremoved",s);try{n.call(this,r)}finally{this.scene.removeEventListener("childremoved",s)}}},t.releaseHD=function(){this.ticket=(this.ticket||0)+1,this.item&&(this.scene.remove(this.item),this.high?_e(this.item):Nh(this.item),this.rotors=[],this.pending=[],this.item=null,this.high=!1)},t.show=function(r,o,a={},c=!1){this.releaseHD();let l=this.ticket;e.call(this,r,o,a,c);let h=this.item;zr(r,o,c?[8,8,8,8,8,8]:zs(a)).then(u=>{if(this.ticket!==l||this.item!==h){_e(u);return}if((r==="tool"||r==="car"&&!o)&&u.rotation.set(.65,1.22,.48,"ZXY"),r==="tool"&&!o){let x=u.getObjectByName("frame");if(x){let g=x.geometry=x.geometry.clone();x.userData.uniqueGeometry=!0;let p=g.attributes.position;for(let y=0;y<p.count;y++){let v=p.getZ(y);v>.224&&p.setZ(y,.224+(v-.224)*.02)}g.computeBoundingBox(),g.computeBoundingSphere()}}let f=new Oe().setFromObject(u),d=f.getSize(new E),m=(r==="car"?3.54:r==="tool"?4.45:3.71)/Math.max(d.x,d.y,d.z);u.position.sub(f.getCenter(new E)),Nh(h),h.clear(),h.add(u),h.scale.setScalar(m),this.shadow.position.y=r==="tool"?-1.32:h.position.y-d.y*.5*m,this.shadow.scale.set(Math.min(5,d.x*m*1.54),Math.min(5,Math.max(1.2,d.z*m*1.52)),1),this.rotors=["bit0","bit1","hammer","drum"].map(x=>u.getObjectByName(x)),this.high=!0}).catch(()=>{})}}function Nh(i){i.traverse(t=>{var e,n;(n=(e=t.geometry)==null?void 0:e.attributes)!=null&&n.color&&t.geometry.dispose(),t.isInstancedMesh&&t.dispose()})}function Sn(i){if(!i)throw Error("存档地形校验失败")}function Fh(i,t,e,n,s){e.fill(0);let r=(1<<s)-1,o=0,a=0;for(let c=0;c<i.length;c++){let l=i[c]+r>>>s,h=l-o;t[c]=h-e[a],e[a]=h,o=l,++a===n&&(a=0,o=0)}}var Fd=i=>i<<1^i>>31;function zd(i,t,e,n,s){if(!n)return 384|s|31;let r=31-Math.clz32(1+Math.floor(n/(e-t))),o=6+(e-t)*(r+1);for(let a=t;a<e;a++)o+=i[a]>>>r;return o<<6|s|r}function Bd(i,t,e,n){Sn(i.length===t.length&&e>0&&i.length%e===0&&n>=i.length);let s=i.length,r=new Int32Array(s),o=new Int32Array(s),a=new Int32Array(e),c=new Uint8Array(Math.ceil(s/32));for(let l=0;l<10;){Fh(i,r,a,e,l),Fh(t,o,a,e,l);let h=0;for(let m=0;m<s;m+=32){let x=Math.min(s,m+32),g=0,p=0;for(let v=m;v<x;v++)p+=o[v]=Fd(r[v]-o[v]),g+=r[v]=Fd(r[v]);let y=Math.min(zd(r,m,x,g,0),zd(o,m,x,p,32));c[m/32]=y&63,h+=y>>>6}if(h>n*8){l+=Math.max(1,Math.floor((h-n*8)/s));continue}let u=0,f=new Uint8Array(Math.ceil(h/8)+3),d=(m,x)=>{let g=u>>>3,p=m<<(u&7);f[g]|=p,f[g+1]=p>>>8,f[g+2]=p>>>16,f[g+3]=p>>>24,u+=x};for(let m=0;m<s;m+=32){let x=c[m/32],g=x&31;if(d(x,6),g===31)continue;let p=x&32?o:r,y=Math.min(m+32,s),v=(1<<g)-1;for(let M=m;M<y;M++){let R=p[M];u+=R>>>g,d(1|(R&v)<<1,g+1)}}return Sn(u===h),{shift:l,bytes:f.subarray(0,Math.ceil(h/8))}}return{shift:10,bytes:Uint8Array.from(i,l=>l+1023>>>10)}}function Od(i,t,e,n){let s=0;for(let r=0;r<i.length;r++){if(!i[r])continue;let o=(i[r]-1)*e+1,a=Math.min(25e4,o+e-1);Sn(o<=a);let c=t[r];i[r]=c>=o&&c<=a?c:o+a>>>1,s+=i[r]}for(let r=0;r<2&&s!==n;r++){let o=n>s,a=f=>{let d=i[f];if(!d||d===t[f]!=!!r)return 0;let m=(d-1)%e;return o?Math.min(25e4-d,e-1-m):m},c=0;for(let f=0;f<i.length;f++)c+=a(f);if(!c)continue;let l=Math.min(c,Math.abs(n-s)),h=0,u=0;for(let f=0;f<i.length;f++){let d=a(f);if(!d)continue;h+=d;let m=Math.round(l*h/c);i[f]+=(o?1:-1)*(m-u),u=m}s+=o?u:-u}return Sn(s===n),i}function kd(i,t,e,n,s){Sn(Number.isInteger(n)&&n>=0&&n<=10),Sn(Number.isSafeInteger(s)&&s>=0&&e>0&&t.length%e===0);let r=t.length,o=1<<n;if(n===10)return Sn(i.length===r),Od(Int32Array.from(i),t,o,s);let a=new Int32Array(r),c=new Int32Array(e);Fh(t,a,c,e,n),c.fill(0);let l=0,h=0,u=0,f=d=>{let m=l>>>3,g=(i[m]|i[m+1]<<8|i[m+2]<<16|i[m+3]<<24)>>>(l&7)&(1<<d)-1;return l+=d,Sn(l<=i.length*8),g};for(let d=0;d<r;d+=32){let m=f(6),x=m&31;Sn(x<=21||x===31);let g=Math.min(r,d+32);for(let p=d;p<g;p++){let y=0;if(x!==31){let R=0;for(;!f(1);)Sn(++R<32*2);let A=R<<x|f(x);y=A>>>1^-(A&1)}let v=c[h]+y+(m&32?a[p]:0),M=u+v;Sn(M>=0&&M*o<25e4+o),a[p]=M,c[h]=v,u=M,++h===e&&(u=0,h=0)}}return Sn(Math.ceil(l/8)===i.length),l&7&&Sn(i[l>>>3]>>>(l&7)===0),Od(a,t,o,s)}function Gd(i){let t="";for(let e=0;e<i.length;e+=8192)t+=String.fromCharCode(...i.subarray(e,e+8192));return btoa(t)}function Hd(i){let t=i.h,e=i.original,n=new Uint8Array(t.length*4+16),s=0,r=a=>{for(;a>=128;)n[s++]=a&127|128,a>>>=7;n[s++]=a},o=a=>t[a]?t[a]===e[a]?1:2:0;for(let a=0;a<t.length;){let c=o(a),l=a;do a++;while(a<t.length&&o(a)===c);if(r((a-l)*4+c),c===2){let h=0;for(let u=l;u<a;u++){let f=t[u]-h;r(f<<1^f>>31),h=t[u]}}}return n.subarray(0,s)}function Wd(i,t,e){let n=new Int32Array(t.length),s=i,r=0,o=0;function a(){let l=0;for(let h=0;h<21&&r<s.length;h+=7){let u=s[r++];if(l|=(u&127)<<h,u<128)return l}throw Error("bad varint")}for(;r<s.length;){let l=a(),h=l&3,u=o+(l>>>2);if(u<=o||u>n.length||h===3)throw Error("bad run");if(h===0&&n.fill(0,o,u),h===1&&n.set(t.subarray(o,u),o),h===2){let f=0;for(;o<u;o++){let d=a();n[o]=f+=d>>>1^-(d&1)}}o=u}if(o!==n.length)throw Error("short terrain");let c=0;for(let l=0;l<n.length;l++){if(n[l]<0||n[l]>25e4)throw Error("bad height");c+=n[l]}if(c>e)throw Error("excess terrain");return n}var Vd=Uint32Array.from({length:256},(i,t)=>{for(let e=0;e<8;e++)t=t>>>1^(t&1?3988292384:0);return t});function Sa(i){let t=-1;for(let e=0;e<i.length;e++){let n=i.charCodeAt(e);t=Vd[(t^n)&255]^t>>>8,t=Vd[(t^n>>>8)&255]^t>>>8}return(~t>>>0).toString(16).padStart(8,"0")}var Or=900,Br=96,kr=23,$t=i=>{if(!i)throw Error("存档校验失败")},Xd=i=>Uint8Array.from(atob(i),t=>t.charCodeAt(0)),by=(i,t)=>Array.isArray(t)&&t.length<=i&&t.every(e=>Number.isInteger(e)&&e>=0&&e<i)&&new Set(t).size===t.length,Vr=i=>i&&typeof i=="object"&&!Array.isArray(i),zh=i=>Object.keys(i).every(t=>!["__proto__","constructor","prototype"].includes(t));function Ta(i,t){var n;$t(Vr(i)&&zh(i)&&Number.isFinite(i.time));let e=t.blank();$t(i.version===void 0||Number.isInteger(i.version)&&i.version>=1&&i.version<=e.version);for(let s of Object.keys(e)){if(!(s in i))continue;let r=i[s];typeof e[s]=="number"&&$t(Number.isFinite(r)&&Math.abs(r)<1e14),typeof e[s]=="boolean"&&$t(typeof r=="boolean")}for(let[s,r]of Object.entries(t.catalogs))s in i&&$t(Number.isInteger(i[s])&&i[s]>=0&&i[s]<r.length);for(let[s,r]of[["found",t.relics],["opened",t.ruins],["oreFound",t.deposits]])s in i&&$t(by(r.length,i[s]));if("stage"in i&&$t(Number.isInteger(i.stage)&&i.stage>=0&&i.stage<=t.sites.length),"parked"in i&&$t(Vr(i.parked)&&zh(i.parked)&&[i.parked.x,i.parked.z,i.parked.yaw].every(Number.isFinite)),"tech"in i){$t(Vr(i.tech)&&zh(i.tech));for(let[s,r]of Object.entries(i.tech)){let o=t.research.find(a=>a.id===s);$t(Number.isInteger(r)&&r>=0&&r<=((n=o==null?void 0:o.levels.length)!=null?n:8))}}for(let s of["coins","sand","time","sold","glass","queue","carry"])s in i&&$t(i[s]>=-1e-5);return"receipts"in i&&$t(Array.isArray(i.receipts)),i}var wa=(i,t,e)=>Sa(i+"|"+t+(e&&"grid"in e?"|g:"+e.grid+"|l:"+e.left:""));function qd(i,t,e,n){let s=i.encodeAsciiSafe(JSON.stringify(Ta(t,i))),r=i.sliceByLen(s,Or);$t(r.length>0&&r.length<=kr);let o=i.encodeCloudMap(e.h,e.original),a=Xd(o),c=Hd(e),l=Math.floor(Br*Or/4)*3-a.length,h={v:2,ts:n,sc:r.length,left:e.left,prefix:a.length},u=(kr-r.length)*Or*3/4,f=()=>Bd(e.h,e.original,i.N,l+u),d=c.length>52e3?f():null,m=(d==null?void 0:d.shift)===0?null:qf(c,{level:2}),x;if(m&&m.length<=l)x=m,h.fine=c.length;else{let M=d||f();h.grid=M.shift,x=M.bytes}let g=new Uint8Array(a.length+x.length);g.set(a),g.set(x,a.length);let p=Gd(g),y=i.sliceByLen(p,Or);$t(y.length>0&&y.length+r.length<=Br+kr),h.mc=Math.min(y.length,Br),y.length>h.mc&&(h.tail=y.length-h.mc),h.crc=wa(s,p,h);let v={sf_meta:JSON.stringify(h)};return r.forEach((M,R)=>v["sf_s"+R]=M),y.forEach((M,R)=>{R<h.mc?v["sf_m"+R]=M:v["sf_s"+(r.length+R-h.mc)]=M}),v}function Sy(i,t){let e=0,n=0;for(;e<t;){$t(n<i.length);let s=i[n++];if(s>=192){let r=i[n++];$t(r>0),e+=r}else $t(s<=63),e++}return $t(e===t),n}function wy(i,t,e,n){let s=i.reduce((l,h)=>l+h,0),r=e-s;if(!r)return;let o=0,a=0,c=r>0?n-s:s;for(let l=0;l<i.length;l++){o+=r>0?t[l]-i[l]:i[l];let h=Math.round(r*(o/c));i[l]+=h-a,a=h}}function Yd(i,t,e){var u,f;if($t(Vr(t)),!Object.prototype.hasOwnProperty.call(t,"sf_meta"))return $t(!Object.keys(t).some(d=>/^sf_[sm]\d+$/.test(d))),null;let n=JSON.parse(t.sf_meta);$t(Vr(n)&&[1,2].includes((u=n.v)!=null?u:2)),$t(Number.isInteger(n.sc)&&n.sc>0&&n.sc<=kr&&Number.isInteger(n.mc)&&n.mc>=0&&n.mc<=Br),"tail"in n&&$t("grid"in n&&n.mc===Br&&Number.isInteger(n.tail)&&n.tail>0&&n.sc+n.tail<=kr);let s=(d,m,x=0)=>{let g="";for(let p=0;p<m;p++){let y=t[d+(x+p)];$t(typeof y=="string"&&y.length>0&&y.length<=Or),g+=y}return g},r=s("sf_s",n.sc),o=s("sf_m",n.mc)+s("sf_s",n.tail||0,n.sc);"grid"in n&&$t("crc"in n&&"left"in n&&!("fine"in n)),"crc"in n&&$t(n.crc===wa(r,o,n));let a=Ta(JSON.parse(r),i);if(!o)return $t(!("fine"in n)&&!("crc"in n)),{state:a,h:null,id:wa(r,"")};let c=Xd(o),l=Sy(c,Math.ceil(i.N/2)*Math.ceil(i.M/2)),h;if("grid"in n)$t(n.prefix===l&&l<c.length&&n.left<=e.total),h=kd(c.subarray(l),e.original,i.N,n.grid,n.left);else if("fine"in n){$t(l===n.prefix&&l<c.length&&Number.isInteger(n.fine)&&n.fine>=1&&n.fine<=e.h.length*4+16);let d=Yf(c.subarray(l),{out:new Uint8Array(n.fine)});$t(d.length===n.fine),h=Wd(d,e.original,e.total)}else $t(l===c.length),h=i.decodeCloudMap(o,e.original);return"left"in n&&($t(Number.isSafeInteger(n.left)&&n.left>=0&&n.left<=e.total),!("fine"in n)&&!("grid"in n)&&wy(h,e.original,n.left,e.total),$t(h.reduce((d,m)=>d+m,0)===n.left)),{state:a,h,left:n.left,id:(f=n.crc)!=null?f:wa(r,o)}}var $n,Aa=i=>({ok:!1,reason:i}),Oh=()=>$n.storageKey+".sf_last",Ty=()=>{try{return localStorage.getItem(Oh())}catch{return null}};function Zd(i){try{localStorage.setItem(Oh(),i)}catch{}}function Jd(i){return Sa(JSON.stringify(i.s)+"|"+i.t.left)}function Gr(i,t){var n;if(Ta(i.state,$n),t.length!==$n.N*$n.M)throw Error("terrain size");let e=0;for(let s of t){if(s<0||s>25e4)throw Error("terrain");e+=s}if(e>((n=Gr.total)!=null?n:Gr.total=new $n.Terrain().total))throw Error("terrain sum")}function $d(i,t,e){let n=i.g,s=n.t,r=s.h,o=s.left;if(!e&&n.s.time>0)throw Error("云端缺少地图");if(e&&(s.h=e,s.left=e.reduce((a,c)=>a+c,0)),!n.store.save(t)){console.warn("Local storage full during cloud commit, continuing in memory")}for(let a of Object.keys(n.s))Object.prototype.hasOwnProperty.call(t,a)||delete n.s[a];Object.assign(n.s,t),Zd(i.remote)}async function jd(i,t){let e=await t.getCloudStorage();if(i.clearing)throw Error("请求已取消");let n=Yd($n,e,i.g.t);return i.remote=n==null?void 0:n.id,n}function Ay(i,t,e,n){var a,c;let s=!1,r=!1,o=(l=0,h=0)=>{l>h&&(s=!0),l<h&&(r=!0)};for(let l of["stage","sold","seals","cleared",...Object.keys($n.catalogs)])o(i[l],t[l]);for(let l of $n.research)o((a=i.tech)==null?void 0:a[l.id],(c=t.tech)==null?void 0:c[l.id]);for(let l of["found","opened","oreFound"]){let h=i[l]||[],u=t[l]||[];h.some(f=>!u.includes(f))&&(s=!0),u.some(f=>!h.includes(f))&&(r=!0)}return e!==void 0&&o(n,e),Number(s)-Number(r)}function Kd(i,t,e,n){let s=i.g;if(!e&&t.id===Ty()&&s.s.time>=t.state.time&&s.s.stage>=(t.state.stage||0))return!1;if(!e){let r=Ay(t.state,s.s,t.left,s.t.left);if(r<0||r===0&&!n)return!1}if(s.started&&!(s.s.time<12&&t.state.time>15))throw Error("云端有更新，请回到首页读取");return!0}async function Qd(i,t,e,n){var r;if(!i.pulled||i.clearing||(r=i.g.store)!=null&&r.corrupt)throw Error("请先读取进度");let s=qd($n,e,i.g.t,n);await t.setCloudStorage(s),i.clearing||Zd(JSON.parse(s.sf_meta).crc)}function tp(i){$n=i;let t=i.Cloud.prototype,{pull:e,push:n,clearCloud:s}=t,r=t.markDirty;t.markDirty=function(){this.edits=(this.edits||0)+1,r.call(this)},t.pull=function(l){return this.clearing?Promise.resolve(Aa("cancelled")):this.reading?this.reading:this.writing?this.writing.then(()=>this.pull(l)):(this.pulled=!1,this.reading=e.call(this,l).then(h=>(this.pulled=!!h.ok,h)).finally(()=>{this.reading=null}),this.reading)},t.push=function(l="checkpoint"){var u,f;if(this.clearing)return Promise.resolve(Aa("cancelled"));if(this.writing)return l!=="urgent"&&l!=="manual"?this.writing:this.writing.then(d=>d.ok&&this.dirty?this.push(l):d);if(!((u=this.g.bili)!=null&&u.canWriteCloud())||!((f=this.g.bili)!=null&&f.canReadCloud()))return Promise.resolve(Aa("unsupported"));let h=this.reading||!this.pulled&&this.pull(!1);return this.writing=(async()=>{if(h){let m=await h;if(!m.ok||m.restored||this.clearing)return m}if(!this.pulled)return Aa("unread");let d=await n.call(this,l);return!d.ok&&["error","throttled"].includes(d.reason)&&(this.pulled=!1),d})().finally(()=>{this.writing=null}),this.writing},t.clearCloud=async function(){return this.clearing=!0,this.writing&&await this.writing.catch(()=>{}),s.call(this)};let o=i.Store.prototype,a=o.save,c=o.clear;o.save=function(l=this.state){if(this.corrupt)try{let h=localStorage.getItem(i.storageKey);h&&localStorage.setItem(i.storageKey+".damaged",h)}catch{return!1}return a.call(this,l)?(this.corrupt=!1,!0):!1},o.clear=function(){c.call(this);try{localStorage.removeItem(Oh())}catch{}}}var ep={touch:{rate:32e3,cues:{rub0:[768,10988],rub1:[12524,10738],rub2:[24030,11504],rub3:[36302,11631],cut0:[48701,12537],cut1:[62006,12690],cut2:[75464,13624],cut3:[89856,13576],sand0:[104200,9999],sand1:[114967,9811],sand2:[125546,9714],sand3:[136028,9211],sand4:[146007,9282],wood0:[156057,9495],wood1:[166320,9535],wood2:[176623,9893],pour:[187284,38720],load:[226772,13600],glass:[241140,37120],cash:[279028,24640],upgrade:[304436,34880],relic:[340084,74240],worm:[415092,70080],start:[485940,26880],ignite:[513588,17376],slide:[531732,12320],brake:[544820,9728]}},plant:{rate:32e3,cues:{engine:[768,82560],tread:[84096,53440],hammer:[138304,51520],auger:[190592,53760],vacuum:[245120,68800],roller:[314688,56e3],prism:[371456,62080]}},camp:{rate:24e3,cues:{storm:[576,108240],fire:[109392,77280]}},dunes:{rate:24e3,cues:{wind:[576,225600]}}};var Hr=Math.min,ip=Math.max,Bh=i=>Hr(1,ip(0,i)),np=()=>{},Ni=i=>1+i*(Math.random()*2-1),kh=new Map;for(let[i,t]of Object.entries(ep))for(let[e,[n,s]]of Object.entries(t.cues))kh.set(e,{bank:i,at:n/t.rate,duration:s/t.rate});function Ey(i,t){return new Promise((e,n)=>{let s=i.decodeAudioData(t,e,n);s!=null&&s.then&&s.then(e,n)})}function Ws(i,t,e,n){i.cancelScheduledValues(e),i.setTargetAtTime(t,e,n)}var Ea=class{constructor(t,e){this.game=t,this.fallback=e,this.muted=!!t.s.muted,this.decoded={},this.failures=new Set,this.pending=new Map,this.loops=new Map,this.voices=new Set,this.recent={},this.choices={},this.side=1,this.rememberState(),this.nextMix=0,this.paused=!1,this.hidden=!!document.hidden;let n=()=>{var o,a,c;this.hidden=!0,this.stopAll(),(c=(a=(o=this.ctx)==null?void 0:o.suspend)==null?void 0:a.call(o))==null||c.catch(np)},s=()=>{this.hidden=!1,this.ctx&&!this.muted&&!this.paused&&this.wake()};window.addEventListener("pagehide",n),window.addEventListener("pageshow",s),document.addEventListener("visibilitychange",()=>document.hidden?n():s());let r=()=>{var o;!this.muted&&this.game.started&&((o=this.ctx)==null?void 0:o.state)!=="running"&&this.ensureContext()};window.addEventListener("pointerdown",r,{passive:!0}),window.addEventListener("keydown",r)}rememberState(){let{s:t,lift:e}=this.game;this.step=0,this.prevLift=e||0,this.prevX=t.x,this.prevZ=t.z,this.prevQueue=t.queue,this.inVehicle=!!t.driving,this.lastSand=t.sand,this.wasFull=!!t.sand&&t.sand>=Ui(t).cap-5e-4}get quiet(){return this.hidden||this.muted}wake(){var t;this.ctx&&this.ctx.state!=="running"&&this.ctx.state!=="closed"&&((t=this.ctx.resume())==null||t.catch(np))}ensureContext(){if(this.quiet)return null;try{if(!this.ctx){let t=window.AudioContext||window.webkitAudioContext;if(!t)return null;let e=new t,n=e.createGain();n.gain.value=.88;let s=e.createDynamicsCompressor();s.threshold.value=-10,s.knee.value=8,s.ratio.value=7,s.attack.value=.003,s.release.value=.115,n.connect(s),s.connect(e.destination),this.rememberState(),this.master=n,this.ctx=e,this.fallback&&(this.fallback.ctx=e),this.load("touch"),this.load("dunes"),this.load("camp"),(this.game.s.car||this.game.s.tool>=4)&&this.load("plant")}this.wake()}catch{return null}return this.ctx}load(t){if(this.decoded[t]||this.pending.has(t)||this.failures.has(t))return;let e=async()=>{let n=await fetch("./sound/"+t+".wav");if(!n.ok)throw Error(t);let s=await Ey(this.ctx,await n.arrayBuffer());if(!(s!=null&&s.duration))throw Error("invalid PCM");this.decoded[t]=s};this.pending.set(t,e().catch(()=>this.failures.add(t)).finally(()=>this.pending.delete(t)))}menu(t){var e;this.paused=t,t?(this.step=0,this.active=!1,this.stopLoops(),(e=this.fallback)==null||e.setVacuumActive(!1,!1)):this.ctx&&!this.quiet&&this.wake()}setMuted(t){var e;this.muted=!!t,(e=this.fallback)==null||e.setMuted(this.muted),this.muted?this.stopAll():(this.rememberState(),this.game.started&&this.ensureContext()),this.ctx&&Ws(this.master.gain,this.muted?0:.88,this.ctx.currentTime,.012)}choose(t,e){let n=Math.floor(Math.random()*e);return this.choices[t]===n&&(n=(n+1)%e),this.choices[t]=n,t+n}voice(t,e,n,s,r){let o=kh.get(t),a=this.ctx;if(!o||!a||!this.decoded[o.bank])return null;let c=a.createBufferSource(),l=a.createGain(),h=a.currentTime,u=s!==null&&a.createStereoPanner?a.createStereoPanner():null;c.buffer=this.decoded[o.bank],c.playbackRate.value=n,l.gain.value=r?0:e,c.connect(l),u?(u.pan.value=s,l.connect(u),u.connect(this.master)):l.connect(this.master);let f={name:t,src:c,amp:l,stereo:u,volume:e,rate:n,pan:s};return c.onended=()=>{this.voices.delete(f),c.disconnect(),l.disconnect(),u==null||u.disconnect(),c.onended=null},r?(c.loop=!0,c.loopStart=o.at,c.loopEnd=o.at+o.duration,Ws(l.gain,e,h,t==="wind"?.42:.056),c.start(h,o.at)):(this.voices.add(f),c.start(h,o.at,o.duration)),f}stop(t,e=!1){let n=this.ctx.currentTime;this.voices.delete(t),Ws(t.amp.gain,0,n,e?.008:.044);try{t.src.stop(n+(e?.045:.22))}catch{}}stopLoops(){for(let t of this.loops.values())this.stop(t);this.loops.clear()}stopAll(){var t;this.epoch=(this.epoch||0)+1,this.active=!1,(t=this.fallback)==null||t.setVacuumActive(!1,!1),this.stopLoops();for(let e of this.voices)this.stop(e,!0)}hit(t,e,n=1,s=null,r=t,o=.04){var l,h,u;if(this.quiet||!this.ctx)return;let a=this.ctx.currentTime;if(a-((l=this.recent[r])!=null?l:-10)<o)return;this.recent[r]=a;let c=()=>{let f=this.game.s.low?5:8;this.voices.size>=f&&this.stop(this.voices.values().next().value,!0),this.voice(t,e,n,s,!1)};if(this.decoded.touch)c();else if(this.pending.has("touch")){let f=this.epoch;this.pending.get("touch").then(()=>{!this.quiet&&f===this.epoch&&this.ctx.currentTime-a<.23&&c()})}else if(this.failures.has("touch")){let f={rub:"playScoop",cut:"playScoop",worm:"playWormRoar",relic:"playRelic",upgrade:"playUpgrade",pour:"playSandPour",glass:"playGlassReady",cash:"playCash"};(u=(h=this.fallback)==null?void 0:h[f[r]])==null||u.call(h,e)}}bed(t,e,n=1,s=null){let r=this.loops.get(t);if(e<.002){r&&(this.loops.delete(t),this.stop(r));return}if(!r){let a=this.voice(t,e,n,s,!0);a?this.loops.set(t,a):this.load(kh.get(t).bank);return}let o=this.ctx.currentTime;Math.abs(e-r.volume)>.002&&(Ws(r.amp.gain,e,o,.093),r.volume=e),Math.abs(n-r.rate)>.004&&(Ws(r.src.playbackRate,n,o,t==="engine"?.128:.07),r.rate=n),r.stereo&&Math.abs(s-r.pan)>.008&&(Ws(r.stereo.pan,s,o,.079),r.pan=s)}playScoop(t=.7){let e=this.game.s.tool,n=e?"cut":"rub";this.hit(this.choose(n,4),Hr(.91,e?t+.07:t-.071),(e?1.093-.054*e:1)*Ni(.071),.094,n,.11)}playWormRoar(){this.hit("worm",.65,Ni(.046),null,"worm",1)}playSandPour(){this.hit("pour",.68,Ni(.048),-.043,"pour",.39)}playGlassReady(){this.hit("slide",.229,Ni(.025),.12,"slide",.35),this.hit("glass",.48)}playCash(){this.hit("cash",.53,Ni(.031))}playUpgrade(){this.hit("upgrade",.49,1,null,"upgrade",.138)}playRelic(){this.hit("relic",.59,1,null,"relic",.61)}playFullBag(){this.hit("load",.36,1,null,"load",1)}setVacuumActive(t,e,n=7){var r;let s=t&&!this.quiet&&!this.paused?e?"roller":n===4?"hammer":n<=6?"auger":n>=12?"prism":"vacuum":null;s!==this.active&&(this.active&&this.bed(this.active,0),this.active=s,this.nextMix=0,s||(r=this.fallback)==null||r.setVacuumActive(!1,!1))}update(t,e,n,s){var v;if(this.paused||this.quiet||!this.ctx||this.ctx.state!=="running")return;let r=this.game,o=-4-t.x,a=2.5-t.z,c=Math.hypot(o,a),l=(o*Math.cos(t.yaw)-a*Math.sin(t.yaw))/ip(1,c);this.prevQueue<=1e-5&&t.queue>1e-5&&c<9&&this.hit("ignite",.28*Bh((9-c)*.205),Ni(.041),l*.78,"ignite",.87),this.prevQueue>1e-5&&t.queue<=1e-5&&t.glass>=1&&c<9&&this.hit("glass",.235,.75,null,"glass",.48),this.prevQueue=t.queue;let h=t.driving;h!==this.inVehicle&&(h?this.hit("start",.43,t.car>5?.9:1.015):this.hit("brake",.26,Ni(.046),-.097,"brake",.45),this.inVehicle=h,this.step=0);let u=Math.hypot(t.x-this.prevX,t.z-this.prevZ);if(this.prevX=t.x,this.prevZ=t.z,!h){u<1.1?this.step+=u:this.step=0;let M=this.prevLift>.012&&r.lift===0;if(r.lift>0)this.step=0;else if(M||this.step>=.882){this.step=0,this.side*=-1;let R=t.z>.08&&Math.abs(t.x)<12;this.hit(this.choose(R?"wood":"sand",R?3:5),(M?.51:.32)*(R?.77:1),Ni(.091)*(M?.84:1),this.side*.108,"walk",.165)}this.prevLift=r.lift}if(this.lastSand!==t.sand){let M=r.lastOre;M&&M.kind>1&&t.time<M.until&&t.sand>this.lastSand&&this.hit("glass",.136,.61+M.kind*.13,null,"mineral",1.54),this.lastSand=t.sand;let R=t.sand>=Ui(t).cap-5e-4;R&&!this.wasFull&&this.playFullBag(),this.wasFull=R}if(this.nextMix-=n,this.nextMix>0)return;this.nextMix=.033;let f=r.weather||0,d=h&&!t.chase,x=(d?.47:1)*(s?.73:1),g=Bh(t.z*.32);this.bed("wind",(.106-.038*g+.026*e)*x,1+.024*Math.sin(t.time*.31)),this.bed("storm",.184*f*x,.85+.24*f);let p=Bh((11-c)*.116)*(t.queue>0?.26:.119)*x;this.bed("fire",p,1+Hr(11,t.kiln)*.017,l*.84);let y=Hr(12,t.car)/12;if(this.bed("engine",h?(.122+.069*e)*(d?1:.87):0,(.87+.72*e+(s?.089:0))*(1.035-.21*y)),this.bed("tread",h?.185*e*x:0,.69+.58*e),this.active){let M=t.tool===6?1.113:1,A=(h?1.08-.19*y:t.tool>=7?.9+.037*(t.tool-7):M)+.039*Math.sin(t.time*4.1)+Hr(1,t.heat/110)*.09;this.bed(this.active,h?.32:this.active==="prism"?.238:.292,A),this.failures.has("plant")&&((v=this.fallback)==null||v.setVacuumActive(!0,h,t.tool))}}};function Ca(i){return i.s.low?0:i.touch||navigator.maxTouchPoints>1?1:2}function Cy(i){if(typeof window=="undefined"||typeof Image=="undefined")return;let t=()=>{!i.started&&!document.hidden&&yh(i.s,Ca(i))};window.requestIdleCallback?window.requestIdleCallback(t,{timeout:360}):window.setTimeout(t,64)}var Hh=class extends ma{constructor(t){super(t.t,Ca(t)),this.game=t,this.nextShadow=0,this.drift=new Qo(this.scene)}emit(t,e,n){super.emit(t,e,n),this.drift.scoop(this.t,t,e,n,this.tier)}tick(t,e,n,s,r){let o=this.game;this.hasFrame=!0,super.tick(t,e,n,s,r,o.view.truck,o.chassis,o.lift),this.drift.update(o,e,this.tier);let a=o.renderer.shadowMap;a.enabled&&(t.time>=this.nextShadow||this.shadowDirty)&&(a.needsUpdate=!0,this.nextShadow=t.time+1/(this.tier===2?30:18),this.shadowDirty=!1)}},Wh=class extends ba{constructor(t){super(t.world.scene),this.game=t,super.update(t.s,0,0,t.camera,!1,t.chassis,t.world.tier)}update(t,e,n,s,r,o){super.update(t,e,n,s,r,o,this.game.world.tier),this.game.sound.update(t,e,n,r)}},Vh=new WeakSet;function Gh(i){!i.world||!i.started||!i.modal||i.modal==="shop"||Vh.has(i)||document.hidden||(Vh.add(i),requestAnimationFrame(()=>{Vh.delete(i),!(!i.started||!i.modal||i.modal==="shop"||document.hidden||i.renderer.getContext().isContextLost())&&i.world.hasFrame&&(i.view.update(i.s,0,0,i.camera,!1,i.chassis),i.world.tick(i.s,0,i.camera,i.view.mouth,i.weather),i.renderer.render(i.world.scene,i.camera))}))}var sp=new WeakSet;function Ry(i){Af(i),Nd(i.Gallery),tp(i);let t=i.Game.prototype,e={open:t.open,start:t.start,resize:t.resize};t.open=function(n){this.modal==="shop"&&n!=="shop"&&this.ui.showroom.releaseHD(),e.open.call(this,n),this.sound.menu(!!n),Gh(this)},t.start=function(n){!n&&!this.started&&yh(this.s,Ca(this)),e.start.call(this,n)},t.resize=function(){if(e.resize.call(this),!this.renderer)return;let n=Ca(this),s=this.renderer.shadowMap;s.autoUpdate=!1,s.needsUpdate=n>0;let r=navigator.deviceMemory||4;if(Qf(n===2||n===1&&r>=6),this.world&&(this.world.tier=n,this.world.shadowDirty=!0,n===0&&this.world.sun.shadow.map&&(this.world.sun.shadow.map.dispose(),this.world.sun.shadow.map=null)),Gh(this),sp.has(this))return;sp.add(this),document.addEventListener("visibilitychange",()=>{document.hidden||Gh(this)});let o=this.renderer.domElement;o.addEventListener("webglcontextlost",a=>{a.preventDefault(),this.controls.resetInput(),this.started&&(this.modal||this.open("settings"),this.save("urgent"))}),o.addEventListener("webglcontextrestored",()=>{this.last=performance.now(),this.resize()})}}export{cn as A,ae as B,Ls as C,Sl as D,Dn as E,ee as F,Le as G,yr as H,Xh as HD,Ze as I,zl as J,Si as L,Ri as M,$i as O,nn as P,Yi as R,li as S,mr as T,E as V,dl as W,Wn as a,Ot as b,de as c,pr as d,fr as e,Ae as f,hr as g,Mr as h,yn as i,vn as j,ml as k,Oe as l,Ei as m,ln as n,lr as o,_r as p,Nn as q,Us as r,Rt as s,Ci as t,_n as u,ye as v,we as w,Ge as x,xn as y,gr as z};
