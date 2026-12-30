/* Turntable twist for the bounce video. Applied at load time to a copy of the
 * shared shaders, so the published spectrum package keeps its exact GLSL.
 *
 * uTwist (radians) rotates the whole inner core about the vertical axis: every
 * instanced cell (covers, plungers, sockets) plus the flush filler deck inside
 * the collar (tile 33, r < 8.9). The collar ring and the hall stay fixed as a
 * visual reference. Grid lookups (wells, AO, light sources) are done in the
 * core's own un-rotated frame; material detail is glued to the moving parts.
 * With uTwist = 0 every expression reduces to the original shader.
 */
(function(root){'use strict';
const S=typeof REACTOR_SHADERS!=='undefined'?REACTOR_SHADERS:root.REACTOR_SHADERS;if(!S)throw new Error('Load shaders.js before twist-shaders.js');
function patch(src,from,to,expected=1){const n=src.split(from).length-1;if(n!==expected)throw new Error('twist patch: expected '+expected+' match(es), found '+n+' for: '+from.slice(0,60));return src.split(from).join(to);}
const ROT='{float tw=(uInstanced==1||(aMeta.x==33.&&length(p.xz)<8.9))?uTwist:0.;';
let v=S.sceneVert;
v=patch(v,'flat out vec3 vMeta;','flat out vec3 vMeta;\nout vec3 vGrid;\nflat out float vTwist;\nuniform float uTwist;');
v=patch(v,' vWorld=p;vNormal=aNormal;',' vGrid=p;vec3 tn=aNormal;'+ROT+'vTwist=tw;float tc=cos(tw),ts=sin(tw);p.xz=vec2(tc*p.x+ts*p.z,-ts*p.x+tc*p.z);tn.xz=vec2(tc*tn.x+ts*tn.z,-ts*tn.x+tc*tn.z);}\n vWorld=p;vNormal=tn;');
let sh=S.shadowVert;
sh=patch(sh,'uniform mat4 uLightViewProj;','uniform mat4 uLightViewProj;\nuniform float uTwist;');
sh=patch(sh,'p.y+=channelHeight(int(id+.1));gl_Position','p.y+=channelHeight(int(id+.1));'+ROT+'float tc=cos(tw),ts=sin(tw);p.xz=vec2(tc*p.x+ts*p.z,-ts*p.x+tc*p.z);}gl_Position');
let f=S.sceneFrag;
f=patch(f,'in vec3 vWorld;','in vec3 vWorld;\nin vec3 vGrid;\nflat in float vTwist;\nuniform float uTwist;\nvec3 twistBy(vec3 v,float a){float c=cos(a),s=sin(a);return vec3(c*v.x+s*v.z,v.y,-s*v.x+c*v.z);}');
f=patch(f,' vec3 bindPosition=vWorld;\n if(channelId>=0)bindPosition.y-=channelHeight(channelId);\n applySourceMaterial(al,nr,bindPosition,geometric,tile,channelId,detailNormalWorld);',
 ' vec3 gridP=twistBy(vWorld,-uTwist),gN=twistBy(geometric,-uTwist);\n vec3 bindPosition=vGrid;\n if(channelId>=0)bindPosition.y-=channelHeight(channelId);\n applySourceMaterial(al,nr,bindPosition,twistBy(geometric,-vTwist),tile,channelId,detailNormalWorld);\n detailNormalWorld=twistBy(detailNormalWorld,vTwist);');
f=patch(f,'float ao=ambientVisibility(vWorld,geometric)','float ao=ambientVisibility(gridP,gN)');
f=patch(f,'ivec2 wellCell=ivec2(floor(vWorld.xz/uPitch+.5));','ivec2 wellCell=ivec2(floor(gridP.xz/uPitch+.5));');
f=patch(f,'vec2 rel=abs(vWorld.xz-vec2(wellCell)*uPitch)/uPitch;','vec2 rel=abs(gridP.xz-vec2(wellCell)*uPitch)/uPitch;');
f=patch(f,'vec3 delta=source-vWorld;','vec3 delta=twistBy(source,uTwist)-vWorld;');
f=patch(f,'vec3 d=vec3(vec2(q).x*uPitch,-.075,vec2(q).y*uPitch)-vWorld;','vec3 d=twistBy(vec3(vec2(q).x*uPitch,-.075,vec2(q).y*uPitch),uTwist)-vWorld;');
f=patch(f,'vec2 rp=vWorld.xz;','vec2 rp=gridP.xz;');
f=patch(f,',delta=source-vWorld;',',delta=twistBy(source,uTwist)-vWorld;');
root.REACTOR_TWIST_SHADERS={...S,sceneVert:v,shadowVert:sh,sceneFrag:f};
})(typeof globalThis!=='undefined'?globalThis:this);
