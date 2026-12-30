
function levelCameraFailure(error){
 if(/NotAllowed|Permission|denied|reject|cancel/i.test(error?.name+' '+error?.message))return '摄像头未获授权，可选择图片导入，或重新扫码并允许访问。';
 if(/NotFound|DevicesNotFound/i.test(error?.name))return '未找到摄像头，请选择图片导入。';
 return '无法开启摄像头，请检查系统权限，或选择图片导入。';
}
class LevelCameraAccess{
 constructor(platform,{navigator=globalThis.navigator}={}){this.platform=platform;this.navigator=navigator;this.pending=null;this.attempted=false;this.error=null;}
 get supported(){return this.platform?.toyContext?!!this.platform.supported.requestCamera:!!this.navigator?.mediaDevices?.getUserMedia;}
 request(){
  // Keep the SDK invocation in the click stack: Toy requires user activation.
  if(this.pending)return this.pending;
  this.attempted=true;
  try{
   if(!this.supported)throw Error('unsupported camera');
   const request=this.platform?.toyContext?this.platform.sdk.requestCamera({facingMode:'environment'}):this.navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false});
   this.pending=Promise.resolve(request).then(stream=>{this.error=null;return stream;},error=>{this.error=error;throw error;}).finally(()=>{this.pending=null;});
  }catch(error){this.error=error;return Promise.reject(error);}
  return this.pending;
 }
 stop(stream){
  if(!stream)return;
  // Stop native relay sessions as well as the local video tracks.
  try{if(this.platform?.toyContext&&this.platform.sdk?.stopMedia)Promise.resolve(this.platform.sdk.stopMedia(stream)).catch(()=>{});}catch{}
  for(const track of stream.getTracks())track.stop();
 }
}
// A bounded live pass; accumulate independently checked pieces across frames.
// Players can move closer to individual QR regions on a large sharing sheet.
function scanLevelCameraPixels(data,width,height,reader=globalThis.jsQR){
 const pixels=new Uint8ClampedArray(data),packets=[];
 for(let i=0;i<6;i++){
  const code=reader(pixels,width,height,{inversionAttempts:'dontInvert'});if(!code)break;
  try{parseLevelImagePacket(code.binaryData);packets.push(Uint8Array.from(code.binaryData));}catch{}
  const points=Object.values(code.location),x0=Math.max(0,Math.floor(Math.min(...points.map(p=>p.x)))-4),x1=Math.min(width,Math.ceil(Math.max(...points.map(p=>p.x)))+4),y0=Math.max(0,Math.floor(Math.min(...points.map(p=>p.y)))-4),y1=Math.min(height,Math.ceil(Math.max(...points.map(p=>p.y)))+4);
  for(let y=y0;y<y1;y++)pixels.fill(255,(y*width+x0)*4,(y*width+x1)*4);
 }
 return packets;
}
class LevelCameraScanner{
 constructor({camera,video,onPackets,onError,reader=scanLevelCameraPixels}){Object.assign(this,{camera,video,onPackets,onError,reader});this.closed=false;this.stream=null;this.timer=null;}
 async start(){
  try{
   const stream=await this.camera.request();
   if(this.closed){this.camera.stop(stream);return;}
   this.stream=stream;this.video.srcObject=stream;await this.video.play();
   if(this.closed)return;
   this.canvas=this.video.ownerDocument.createElement('canvas');this.ctx=this.canvas.getContext('2d',{willReadFrequently:true});
   this.timer=setTimeout(()=>this.frame(),200);
  }catch(error){if(!this.closed){this.stop();this.onError(error);}}
 }
 async frame(){
  if(this.closed)return;
  try{
   const w=this.video.videoWidth,h=this.video.videoHeight;
   if(w&&h){
    const scale=Math.min(1,1280/Math.max(w,h));this.canvas.width=Math.round(w*scale);this.canvas.height=Math.round(h*scale);
    this.ctx.drawImage(this.video,0,0,this.canvas.width,this.canvas.height);
    const packets=this.reader(this.ctx.getImageData(0,0,this.canvas.width,this.canvas.height).data,this.canvas.width,this.canvas.height);
    if(packets.length)await this.onPackets(packets);
   }
  }catch(error){if(!this.closed){this.stop();this.onError(error);}return;}
  if(!this.closed)this.timer=setTimeout(()=>this.frame(),350);
 }
 stop(){this.closed=true;clearTimeout(this.timer);this.camera.stop(this.stream);this.stream=null;this.video.pause();this.video.srcObject=null;}
}
