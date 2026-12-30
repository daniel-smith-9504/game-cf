'use strict';
// Passes: water, reflected geometry, projected shadows, then solid meshes.
const VERT=`precision highp float;
attribute vec3 pos,paint,normal;
attribute float binding;
varying float occlusion;
uniform float stride,castPower;
uniform vec4 gait,body,clothMotion,schoolPose,lordPose;
// gait.xy = component of travel in the character's right/forward axes;
// gait.z blends walk/run, gait.w drops the hips on a dash or a landing.
// The support leg moves backward linearly; the other leg arcs forward.
vec4 footstep(float side){
 float pace=gait.z;
 float u=fract(stride/6.2831853+(side<0.?.5:0.));
 float contact=.52-.175*pace;
 float travel=(1.42+.99*pace+clothMotion.w)/1.134;
 float swing=clamp((u-contact)/(1.-contact),0.,1.);
 float lift=sin(swing*3.14159265);
 float along=u<contact?(.5*contact-u)*travel:(smoothstep(0.,1.,swing)-.5)*contact*travel;
 float pitch=-lift*(.23+.56*pace)*cos(3.14159*swing);
 return vec4(along,lift*(.155+.192*pace),pitch,lift);
}
varying float piece;
attribute vec4 place,turn;
uniform vec4 cam;
uniform float mode,time,kind,strike,run;
varying vec3 world,local,tint,norm;
varying vec2 state;
vec2 rot(vec2 p,vec2 a){return vec2(p.x*a.y+p.y*a.x,p.y*a.y-p.x*a.x);}
void main(){
 vec3 p=pos,n=normal;
 float joint=floor(binding);
 occlusion=fract(binding)*2.;
 piece=joint;local=pos;tint=paint;state=turn.zw;
 if(mode<.5){gl_Position=vec4(pos.xy,0.,1.);world=p;norm=n;return;}
 float phase=time*5.+place.x*.51+place.z;
 if(kind==1.||kind==2.||kind==9.){
   bool player=kind<3.;
   if(player){
    float side=(p.x<0.||kind==2.)?1.:-1.;
    float swing=cos(stride-1.16)*run;
    float bodyWeight=smoothstep(.22,.984,p.y);
    float airborne=clothMotion.z;
    if(joint==6.||joint==7.){
     float leg=joint==6.?1.:-1.;
     vec4 foot=footstep(leg);
     float upper=smoothstep(.092,.783,p.y);
     float lower=1.-smoothstep(.19,.635,p.y);
     float knee=sin(3.14159*upper);
     float angle=foot.z*run*(1.-upper);
     // Heel pivots about the ankle. Keep the sole grounded in the support phase.
     vec2 ankle=p.yz-vec2(.1,.018);
     p.yz=vec2(ankle.x*cos(angle)+ankle.y*sin(angle),-ankle.x*sin(angle)+ankle.y*cos(angle))+vec2(.1,.018);
     float advance=foot.x*run*(1.-airborne)+leg*.39*airborne;
     float height=foot.y*run+airborne*(leg<0.?.264:.077);
     p.xz+=gait.xy*advance*(1.-upper);
     p.z+=leg*.097*(1.-run)*(1.-upper);
     p.z+=knee*(.069+.19*foot.w*run+.142*airborne);
     p.y+=height*(1.-upper)+upper*body.y;
     p.x+=upper*body.x;
    }else{
     if(kind==2.||joint==2.){
      float armWeight=kind==2.?1.:1.-smoothstep(.99,1.5,p.y);
      float arm=side*swing*(.15+.21*gait.z)*(1.-.79*schoolPose.y);
      if(schoolPose.x==4.)arm*=.074;
      if(schoolPose.x==2.)arm*=.42;
      if(schoolPose.x==2.){
       p.z+=armWeight*schoolPose.z*(side>0.?.19:-.16);
       p.y+=armWeight*schoolPose.z*.23;
      }else if(schoolPose.x==4.&&kind==1.){
       p.y+=armWeight*(.18+.038*sin(time*23.+side*2.)*schoolPose.y);
       p.x+=side*armWeight*(.126+.044*cos(time*20.)*schoolPose.y);
       p.z+=.109*armWeight;
      }
      // Stabilise the tip during the rearward arm swing. Rotate around the
      // same wrist as the gripping hand so the hilt never detaches.
      if(kind==2.&&schoolPose.x<1.5){
       float lift=.13+run*.285+max(0.,-arm)*.84+airborne*.62+.21*schoolPose.y;
       vec2 blade=p.yz-vec2(.95,.34);
       p.yz=vec2(blade.x*cos(lift)+blade.y*sin(lift),-blade.x*sin(lift)+blade.y*cos(lift))+vec2(.95,.34);
      }
      float theta=armWeight*(arm-.47*airborne);
      vec2 bend=p.yz-vec2(1.414,0.);
      p.yz=vec2(bend.x*cos(theta)+bend.y*sin(theta),-bend.x*sin(theta)+bend.y*cos(theta))+vec2(1.414,0.);
     }
     p.x+=body.x*bodyWeight;
     p.y+=body.y*bodyWeight;
    }
   }
   if(kind==2.||joint==2.){
    float w=kind==2.?1.:(p.x<0.?1.:-.34)*(1.-smoothstep(1.17,1.56,p.y));
    vec2 arm=vec2(sin(strike*w),cos(strike*w));
    float hinge=p.x<0.||kind==2.?.28:-.28;
    p.xz=rot(p.xz+vec2(hinge,0.),arm)-vec2(hinge,0.);
    n.xz=rot(n.xz,arm);
    p.y+=.128*abs(w*strike);
   }
   if(joint==1.){
    float k=1.-smoothstep(.08,1.14,p.y);
    if(player){
     float back=smoothstep(-.21,.43,-p.z);
     p.z+=k*(.132*run*sin(stride+sign(p.x)*1.57)-clothMotion.x*(.095+.223*back));
     p.x+=k*(.108*run*sin(stride-.54)-.124*clothMotion.y);
     p.y+=k*(.159*clothMotion.x+.064*run*sin(2.*stride+p.x*3.01));
    }
    p.x+=k*.093*sin(3.4*time+4.*p.z);
    p.z-=k*(.032+(player?run*.164:0.));
    p.y+=k*(.069+.066*sin(7.*p.x+time*3.1));
   }else if(joint==3.||joint==4.){
    float k=max(0.,-p.z-.17),amp=joint==4.?.2:.107;
    if(!player&&joint==4.)k=max(0.,abs(p.x)-.27);
    p.x+=k*amp*(.83*sin(k*3.41-time*4.2)+.34);
    p.y+=k*amp*.55*cos(k*4.41-4.*time);
    if(player){
     p.x-=clothMotion.y*k*.247;
    if(joint==4.){
     float unfurl=smoothstep(.05,2.27,k);
     p.x+=unfurl*.234*sin(2.4*time-k*2.55);
     p.y+=unfurl*(.14*sin(k*3.02-3.7*time)+.09);
    }
     p.y+=k*(.143*clothMotion.x+.056*sin(2.*stride-3.32*k)*run);
     p.z-=k*.142*clothMotion.x;
    }
   }else if(joint==6.||joint==7.){
    if(!player){
     float f=sin(time*7.)*(joint==6.?1.:-1.)*.51;
     float w=1.-smoothstep(.05,.712,p.y);
     p.z+=.35*f*w;p.y+=.167*max(0.,f)*w;
    }
   }else if(joint==8.){
    vec2 spin=vec2(sin(.222*time),cos(.222*time));
    p.xy=rot(p.xy-vec2(0.,1.363),spin)+vec2(0.,1.363);
    n.xy=rot(n.xy,spin);
   }else if(joint==9.){
    float w=smoothstep(.24,.97,abs(p.x));
    p.y+=w*(.093*sin(time*2.87)+.34*castPower);
    p.z+=w*.056*cos(time*2.);
   }else if(joint>=10.&&joint<=18.){
    float w=smoothstep(.1,1.55,length(p-vec3(0.,.65,-.87)));
    p.x+=w*.193*cos(time*2.2+joint*.83);
    p.z+=w*.17*sin(time*2.2+joint*.89);
    p.y+=w*(.125*sin(time*3.24+joint*.834)+.25*castPower);
   }else if(joint==19.){
    float w=smoothstep(.12,2.9,.89-p.z);
    p.x+=w*.45*sin(time*2.6+p.z*1.66);
    p.y+=w*.28*cos(time*3.3+p.z*1.921);
   }
   if(player){
    if(joint==20.||joint==21.){
     p.x*=.957;
     p.y+=.019+.08*(p.y-1.79);
    }
    if(joint==5.)p.y+=.012;
    float waist=kind==2.?1.:smoothstep(.62,1.41,local.y);
    float twist=waist*(-body.z+strike*.27+cos(stride-1.32)*run*.105);
    p.xz=rot(p.xz,vec2(sin(twist),cos(twist)));
    n.xz=rot(n.xz,vec2(sin(twist),cos(twist)));
    float tip=(kind==2.?1.:smoothstep(.445,.958,local.y))*body.w;
    vec2 bend=p.yz-vec2(.868,0.);
    p.yz=vec2(bend.x*cos(tip)-bend.y*sin(tip),bend.x*sin(tip)+bend.y*cos(tip))+vec2(.868,0.);
    p.x+=.057*clothMotion.y*smoothstep(.7,1.88,p.y);
   }else{
    float id=lordPose.x,power=castPower,thrust=lordPose.y,broken=lordPose.z,charge=lordPose.w;
    float upper=smoothstep(.28,1.54,p.y);
    if(id==0.){
     p.y+=upper*(.14*power-.234*thrust);
     p.z+=upper*(.27*thrust-.162*power);
     if(joint==9.){p.y+=power*.328-thrust*.245;p.z+=.36*thrust;}
    }else if(id==1.){
     if(joint==9.)p.x*=1.+.18*power-.21*thrust;
     p.y+=upper*.16*power;
    }else if(id==2.||id==6.){
     p.y-=upper*(.275*power+.098*charge);
     p.z+=upper*(.21*power+.34*charge);
     p.y+=charge*(.19+(id==2.?.36:.14)*max(0.,p.z));
     if(joint>=10.)p.x*=1.+.2*power;
     if(joint==6.||joint==7.)p.z+=sign(p.z)*.34*charge;
    }else if(id==3.||id==5.){
     if(joint==8.)p.xy*=1.+.06*power;
     p.y+=.206*power-.106*thrust;
     if(joint==9.)p.x*=1.+.201*power;
    }else if(id==4.){
     float t=upper*(.39*power-.482*thrust);
     p.xz=rot(p.xz,vec2(sin(t),cos(t)));
    }else if(id==7.){
     float head=smoothstep(-.8,.82,p.z);
     p.y+=head*(.356*power-.313*thrust);
     p.z+=head*(.48*thrust-.23*power);
    }
    p.y-=upper*broken*.174;
    p.z+=upper*broken*.153;
    p.z-=turn.z*.146*p.y;
    p.y+=smoothstep(.35,1.4,p.y)*(.028*sin(3.4*time)+castPower*.077);
   }
 }else if(kind==3.){
   float f=1.-smoothstep(.06,.92,p.y);
   p.x+=f*.126*sin(phase+4.*p.z);
   p.z-=f*(.086+.12*cos(phase+p.y*5.));
   p.z-=turn.z*.31*p.y;
 }else if(kind==4.){
   p.z+=cos(time*14.+p.x*8.)*.22*(1.-smoothstep(0.,.38,p.y));
   p.y+=.068*sin(time*14.+p.z*2.);
 }else if(kind>=10.&&kind<18.){
   float flick=sin(phase*1.97);
   if(kind==10.||kind==17.){
     float tail=1.-smoothstep(-.94,.225,p.z);
     p.x+=tail*.275*sin(phase*1.62+4.*p.z);
     p.y+=tail*.092*cos(phase*1.4+2.*p.z);
   }else if(kind==12.||kind==16.){
     float wing=max(0.,abs(p.x)-.18);
     float beat=kind==16.?sin(phase*2.52):sin(phase*1.39);
     p.y+=wing*beat*(kind==16.?.71:.53);
     p.x*=1.-beat*beat*.14*wing;
   }else if(kind==13.){
     p.x+=sin(phase*.63)*(.87-p.y)*.162;
     p.z+=.061*flick*(1.-smoothstep(.13,.51,p.y));
   }else{
     p.z+=sin(phase*2.55+p.x*8.+p.z*4.)*.151*(1.-smoothstep(0.,.41,p.y));
     p.y+=.044*flick;
     if(kind==14.)p.y+=smoothstep(.27,.66,p.z)*.117*flick;
     if(kind==15.)p.x+=smoothstep(.62,1.17,p.y)*sin(phase)*.147;
   }
   p.z-=turn.z*.21*p.y;
 }else if(kind==5.){
   float f=smoothstep(1.,3.,p.y);
   p.x+=f*(.068*sin(time*1.8+p.z)+.026*sin(4.*time+p.y*7.));
 }
 if((kind==1.&&joint!=4.)||kind==2.){p.x=-p.x;n.x=-n.x;}
 p.xz=rot(p.xz,turn.xy);n.xz=rot(n.xz,turn.xy);
 p=p*place.w+place.xyz;
 if(mode<1.5){
   p.y=-p.y;p.x+=.033*sin(p.z*34.+time*3.);
 }else if(mode<2.5){
   p.x+=.51*p.y;p.z+=.22*p.y;p.y=.008;
 }
 float depth=cam.x-cam.y*p.y-cam.z*p.z;
 gl_Position=vec4(p.x*cam.w,(p.y*cam.z-p.z*cam.y)*2.7,depth*1.01-.50,depth);
 if(cam.x<8.)gl_Position.xy+=vec2(-.50,cam.x<4.?0.:-.53)*depth;
 world=p;norm=n;
}`;
const FRAG=`precision highp float;
uniform float mode,time,kind,flash,castPower;
varying float piece;
uniform vec4 cam;
uniform vec3 offset;
uniform sampler2D noiseMap,landscape,portraitMap;
uniform float hasPortrait;
uniform float hasLandscape;
varying float occlusion;
varying vec3 world,local,tint,norm;
varying vec2 state;
float noise2(vec2 p){return texture2D(noiseMap,p).r;}
float clouds(vec2 p){return noise2(p)*.56+noise2(p*2.09)*.25+noise2(p*4.07)*.125+noise2(p*8.23)*.065;}
void main(){
 vec3 mist=offset.z>6.5?vec3(1.,.955,.834):offset.z>5.5?vec3(.891,.664,.846):offset.z>4.5?vec3(.98,.758,.476):offset.z>3.5?vec3(.833,.972,.81):offset.z>2.5?vec3(.24,.18,.38):offset.z>1.5?vec3(.816,.93,1.):vec3(1.,.949,.803);
 float grain=noise2(gl_FragCoord.xy*.00390625)-.5;
 if(mode<.5){
  vec2 uv=world.xy;
  bool closeUp=cam.x<8.;
  if(closeUp&&hasLandscape>0.){
   // Painted distant shore, with the near reflection disturbed by the current.
   vec2 at=vec2(uv.x*.5+.5,.5-uv.y*.5);
   float k=smoothstep(.57,.94,at.y);
   float wave=noise2(at*vec2(.16,1.77)+vec2(.009*time,.007*time));
   at.x+=k*.0027*(wave-.5);
   at.y+=k*.008*(wave-.5);
   vec3 lake=texture2D(landscape,at).rgb;
   float rim=length(vec2((at.x-.26)*2.7/cam.w,(at.y-.766)*4.));
   lake+=k*vec3(.87,.72,.41)*smoothstep(.71,.98,wave)*.51;
   lake*=1.-.22*smoothstep(.7,1.46,length(uv));
   lake*=.98-.53*(1.-smoothstep(.03,.61,rim));
   gl_FragColor=vec4(lake+grain*.021,1.);return;
  }
  if(closeUp)uv+=vec2(.48,.53);
  float z=-uv.y*cam.x/max(.001,cam.y*2.7-uv.y*cam.z);
  vec2 p=vec2(uv.x*(cam.x-z*cam.z)/cam.w,z)+offset.xy;
  float n=clouds(p*.00162);
  float ripple=noise2(p*vec2(.0022,.024)+.006*time);
  float shelf=noise2(p*vec2(.008,.084)+ripple*.015+time*.004);
  vec3 deep=mix(vec3(.018,.239,.294),vec3(.13,.36,.54),offset.z*.39);
  vec3 mid=mix(vec3(.157,.631,.609),vec3(.42,.719,.855),max(0.,offset.z-1.));
  vec3 base=mix(deep,mid,smoothstep(.08,.61,n));
  vec3 paper=mix(vec3(.94,.96,.826),vec3(1.,.787,.518),1.-abs(offset.z-1.));
  float hue=smoothstep(.365,.938,n+.093*ripple+.038*shelf);
  vec3 water=mix(base,paper,hue);
  float foil=smoothstep(.78,.96,shelf)*smoothstep(.45,.9,ripple);
  water+=.39*foil*vec3(1.,.84,.45)+.085*(shelf-.36);
  water+=.035*grain;
  float d=length(vec2(uv.x*2.7/cam.w,uv.y));
  water=mix(water,vec3(.84,.952,.858),.19*(1.-smoothstep(.08,.93,d)));
  if(offset.z>.5&&offset.z<1.5){
   // Ochre winding trail across the mountain pass.
   float road=abs(p.y*0.74+sin(.32*p.x)*1.3+n*.44);
   float tiles=noise2(floor(p*vec2(.83,1.6))*.017);
   vec3 path=mix(vec3(.49,.204,.098),vec3(.99,.78,.449),n*.69+tiles*.39);
   float border=smoothstep(1.3,2.4,road+ripple*.6);
   water=mix(path,mix(vec3(.41,.116,.088),vec3(.888,.412,.103),clouds(p*.0076)),border);
   water+=grain*.05+.048*(shelf-.3);
  }else if(offset.z>1.5&&offset.z<2.5){
   vec2 q=p*vec2(.89,1.13);
   float fracture=abs(clouds(q*.0042)-.49);
   float frost=clouds(p*.011);
   water=mix(vec3(.12,.387,.65),vec3(.888,.982,1.),.79*n+.48*frost);
   water+=vec3(.26,.29,.29)*(1.-smoothstep(.001,.011,fracture))+.058*grain;
  }else if(offset.z>6.5){
   vec2 blocks=p*.762,edge=abs(fract(blocks)-.5);
   float joint=smoothstep(.461,.495,max(edge.x,edge.y));
   float nimbus=clouds(.00123*p+.0014*time+.007*n);
   float l=length(mod(p+14.,28.)-14.);
   vec3 summit=mix(vec3(.129,.221,.258),vec3(.458,.594,.579),n+.11*shelf);
   summit-=.044*joint;
   summit+=vec3(.626,.428,.066)*(1.-smoothstep(0.,.075,min(abs(l-5.),abs(l-5.24))));
   water=mix(summit,mist,smoothstep(.53,.92,nimbus)*.68);
  }else if(offset.z>5.5){
   water=mix(vec3(.182,.129,.42),vec3(.843,.569,.904),n+.125*shelf);
   water+=vec3(.27,.187,.372)*foil+pow(max(0.,.84-abs(uv.x-.391)),6.)*vec3(.28,.263,.39);
  }else if(offset.z>4.5){
   float stripe=sin(p.y*3.+n*46.+.91*sin(p.x*.73));
   water=mix(vec3(.559,.164,.085),vec3(1.,.813,.48),.19+.72*n+.043*stripe);
   water+=.055*grain+.051*ripple;
  }else if(offset.z>3.5){
   water=mix(vec3(.036,.219,.177),vec3(.619,.839,.607),n+.079*shelf);
   water+=.251*foil*vec3(.84,.91,.56)+.045*grain;
  }else if(offset.z>2.5){
   vec2 grid=p*vec2(.53,.96);
   grid.x+=mod(floor(grid.y),2.)*.5;
   vec2 edge=min(fract(grid),1.-fract(grid));
   float joint=1.-smoothstep(.005,.024,min(edge.x,edge.y));
   float glint=noise2(floor(grid)*.04);
   water=mix(vec3(.042,.054,.147),vec3(.266,.359,.522),.65*n+.21*glint+.123*shelf);
   water+=vec3(.47,.204,.039)*pow(smoothstep(.53,.98,clouds(p*.0031)+.136*ripple),2.);
   water+=grain*.039-.044*joint;
   float seal=length(mod(p+12.,24.)-12.);
   water+=vec3(.518,.327,.093)*.45*(1.-smoothstep(0.,.041,min(abs(seal-3.2),abs(seal-3.39))));
  }
  // Terrain pigments sit in world coordinates; slow winds only disturb the highlights.
  if(offset.z<.5||offset.z>5.5&&offset.z<6.5){
   vec2 flow=p*vec2(.011,.028);
   float silk=noise2(flow+vec2(.016*n,.013*shelf-.006*time));
   float undulation=sin(15.*p.y+4.*silk+6.*n+sin(p.x*2.3+time)*.39+time*.54);
   float fracture=noise2(p*vec2(.005,.052)+.076*n);
   float foam=smoothstep(.812,.99,undulation)*smoothstep(.57,.85,fracture);
   float seam=abs(silk-.51);
   float vein=(1.-smoothstep(.002,.024,seam))*smoothstep(.38,.71,n);
   vec3 bed=offset.z<.5?vec3(.034,.214,.226):vec3(.193,.104,.287);
   water=mix(water,bed,.12+.154*(1.-silk));
   water+=vec3(.61,.836,.758)*(.061*vein+.123*foam);
   water+=vec3(1.,.79,.35)*smoothstep(.69,.899,shelf)*smoothstep(.7,.97,undulation)*.36;
  }else{
   float pigment=noise2(p*vec2(.052,.043)+.026*shelf);
   float stipple=smoothstep(.635,.953,pigment)*smoothstep(.19,.731,n);
   water*=.886+.12*ripple+.063*pigment;
   water+=vec3(.805,.702,.539)*stipple*.13;
   if(offset.z>1.5&&offset.z<2.5){
    float crack=abs(noise2(.00473*p+vec2(n*.008))- .447);
    water+=vec3(.19,.24,.39)*(1.-smoothstep(.002,.009,crack))*smoothstep(.27,.63,pigment);
   }
  }
  water*=1.-.27*smoothstep(.85,2.25,d);
  vec3 col=mix(water,mist,smoothstep(4.,18.,-z)*.92);
  // Washes of receding hills and a vermilion sun beyond the fitting room.
  if(closeUp&&uv.y>.58){
   float x=uv.x*2.7/cam.w;
   vec3 sky=mist+grain*.052;
   float s=length(vec2(x+.34,uv.y-1.17));
   sky=mix(sky,vec3(.954,.225,.089)+.15*grain,1.-smoothstep(.305,.307,s));
   for(int j=0;j<3;j++){
    float l=float(j),f=clouds(vec2(x*.014+l*.095,.0583*l));
    float top=.692+f*.61-l*.085;
    float k=(1.-smoothstep(top-.012,top,uv.y))*smoothstep(.62,top,uv.y);
    sky=mix(sky,vec3(.075,.334,.35)+grain*.059,k*(.37+l*.19));
   }
   col=mix(col,sky,smoothstep(.59,.85,uv.y));
  }
  gl_FragColor=vec4(col*(1.-.31*flash),1.);return;
 }
 float depthFog=.807*smoothstep(6.,21.,-world.z);
 if(mode<1.5){
  float f=noise2((world.xz+offset.xy)*vec2(.013,.143)+time*.008);
  if(f<.24)discard;
  gl_FragColor=vec4(mix(vec3(.04,.285,.31),tint,.56),.137*clamp(1.+world.y*.35,0.,1.)*state.y*(2.*mode-1.));return;
 }
 if(kind==8.){
  float fade=1.-smoothstep(.1,1.,length(local.xz));
  gl_FragColor=vec4(.007,.104,.132,.47*fade);return;
 }
 if(cam.x>4.&&world.y<-.03)discard;
 vec3 N=normalize(norm+vec3(0.,.0001,0.));
 vec3 E=normalize(vec3(0.,cam.y,cam.z)*cam.x-world);
 float nd=abs(dot(N,E));
 if(dot(N,E)<0.)N=-N;
 vec3 L=normalize(vec3(-.64,.87,.33));
 float facing=dot(N,L);
 float lit=.5+.5*facing;
 vec3 base=tint*(vec3(.42,.5,.608)+vec3(.72,.56,.408)*smoothstep(.21,.935,lit));
 float metal=smoothstep(.64,.96,tint.r)*smoothstep(.39,.68,tint.g)*(1.-smoothstep(.47,.83,tint.b));
 vec2 uv=vec2(local.x*.63+local.z*.57,local.y-.23*local.z);
 float fibres=noise2(uv*vec2(.32,.08));
 float brush=noise2(uv*vec2(.073,.015));
 float spec=pow(max(0.,dot(N,normalize(E+L))),18.);
 float edge=pow(1.-nd,3.);
 base+=vec3(1.,.727,.354)*spec*(.066+metal*.87);
 base+=vec3(.92,.816,.522)*edge*.43*smoothstep(.11,.84,lit);
 base=mix(base,vec3(.016,.056,.074),.69*(1.-smoothstep(.014,.16,nd)));
 base*=.909+.114*brush+.073*fibres;
 if(kind==5.){
  base*=.69+brush*.42+.24*fibres;
  float depth=smoothstep(.18,3.4,local.y);
  base*=mix(vec3(.58,.725,.82),vec3(1.16,1.08,.96),depth);
  base+=vec3(.147,.117,.047)*smoothstep(.47,.89,lit)*depth;
  base=mix(base,vec3(.017,.116,.119),.49*(1.-smoothstep(.06,.154,brush)));
  base+=smoothstep(.68,.74,brush)*smoothstep(.6,.86,fibres)*vec3(.205,.148,.062);
 }else if(kind==1.&&piece==5.){
  float a=atan(local.z,local.x);
  float weave=sin(length(local.xz)*324.)*cos(136.*a);
  base*=1.+.114*weave;
 }else if(piece==4.)base*=1.07+.166*sin(local.z*5.+time*4.);
 if(kind==1.||kind==9.){
   // Indigo shadows and warm rim light. Use exposed normals for lacquer and
   // satin highlights; occlusion is baked per vertex in the bind pose.
   float ao=1.-.78*smoothstep(.022,.93,occlusion);
   float enamel=smoothstep(.41,.86,tint.g)*smoothstep(.14,.45,tint.b)*(1.-smoothstep(.12,.46,tint.r));
   float gilt=metal;
   if(kind==1.&&piece==5.)gilt=0.;
   float faceLight=smoothstep(.18,.28,facing)*.30+smoothstep(-.46,.38,facing)*.49+.21;
   float roll=pow(1.-nd,2.2);
   // Along the back of the hair the view tracks the strands almost end-on.
   if(kind==1.&&piece==3.)roll*=.27;
   float key=clamp(.28+.73*N.y+.51*N.x,0.,1.);
   vec3 grazing=vec3(1.,.77,.39)*key+vec3(.17,.43,.51)*(1.-key);
   vec3 silk=tint*(vec3(.31,.40,.60)+vec3(.75,.57,.39)*faceLight);
   float obsidian=1.-smoothstep(.15,.45,max(tint.r,max(tint.b,tint.g)));
   float stripe=pow(max(0.,dot(N,normalize(E+vec3(.48,.31,-.45)))),16.);
   silk+=vec3(.22,.32,.40)*obsidian*stripe*.54;
   if(piece==4.)silk+=tint*.094*cos(local.z*11.+local.x*14.);
   if(kind==1.&&piece==5.)silk=mix(base,silk,.37);
   vec3 ref=reflect(-E,N);
   float line=sin(6.2*ref.y+2.2*ref.x-1.24*ref.z);
   float shine=pow(max(0.,1.-abs(ref.y-.51+.16*ref.x)),14.);
   vec3 goldwork=tint*mix(vec3(.32,.182,.072),vec3(1.08,.94,.68),clamp(.51+.36*line+.31*ref.y,0.,1.));
   goldwork+=vec3(1.,.823,.444)*(.86*shine+.4*roll+.16*lit)+vec3(1.,.92,.71)*spec*.91;
   base=mix(silk,goldwork,gilt);
   base=mix(base,base*(.65+lit*.49)+tint*roll*.46+vec3(.61,1.,.96)*spec*.8,enamel);
   base*=mix(vec3(.025,.078,.135),vec3(1.),ao);
   base+=grazing*roll*(.18+.78*key)*(.36+.64*ao);
   base+=tint*.09*(brush+fibres-.98);
   base=mix(base,vec3(.013,.045,.067),.73*(1.-smoothstep(.032,.112,nd)));
   if(kind==1.&&piece==20.){
    // Material coordinates stay on the mesh as the head turns.
    vec2 pigmentUV=vec2(.5-local.x*2.51,.383+(1.798-local.y)*3.205);
    vec3 pigment=texture2D(portraitMap,vec2(pigmentUV.x,max(.184,pigmentUV.y))).rgb;
    float mask=smoothstep(.075,.131,local.z)*(1.-smoothstep(.321,.414,abs(pigmentUV.x-.5)));
    mask*=1.-smoothstep(.891,.986,pigmentUV.y);
    vec3 complexion=mix(vec3(.967,.717,.533),pigment*vec3(1.115,1.148,1.171),mask*hasPortrait);
    float browShade=smoothstep(1.762,1.913,local.y);
    float fill=.632+.394*smoothstep(-.32,.68,dot(N,normalize(vec3(-.68,.25,.55))));
    base=complexion*(.47+.552*fill)*(1.-.19*browShade)*(.94+.06*ao);
    base+=vec3(.083,.05,.026)*max(0.,N.y);
    vec2 socket=(vec2(abs(local.x),local.y)-vec2(.078,1.797))*vec2(13.8,30.);
    float lidShade=(1.-smoothstep(.21,1.13,length(socket)))*smoothstep(.085,.134,local.z);
    base*=1.-lidShade*vec3(.16,.25,.31);
    float foldShadow=smoothstep(1.732,1.766,local.y)*(1.-smoothstep(1.775,1.868,local.y));
    base*=1.-.42*foldShadow*smoothstep(.04,.14,local.z);
    float underFold=smoothstep(1.764,1.782,local.y)*(1.-smoothstep(1.844,1.864,local.y));
    base=mix(base,vec3(.075,.082,.112),underFold*.92);
    base+=vec3(.093,.066,.041)*smoothstep(.192,.228,local.z)*(1.-underFold);
    base+=vec3(.078,.044,.018)*max(0.,-N.x);
    base+=vec3(.025,-.034,-.056)*smoothstep(.063,.145,abs(local.x));
    base=mix(base,vec3(.32,.143,.084),.37*roll);
   }else if(kind==1.&&piece==21.){
    if(hasPortrait>0.)discard;
    base=tint*(.84+.12*lit);
   }else if(kind==1.&&piece==5.){
    base=mix(base,tint*(.62+.45*lit),.38);
   }
   if(kind==9.&&max(tint.r,tint.g)>.92&&min(tint.r,tint.g)<.37)
    base+=tint*(.145+.3*castPower);
   if(kind==9.)base+=vec3(.56,.178,.016)*castPower*(.3+edge);
   if((piece==1.||piece==4.)&&local.y<1.5){
    float brocade=sin(uv.x*91.+cos(uv.y*26.)*6.5+sin(uv.x*14.)*2.);
    float hem=piece==4.?1.:1.-smoothstep(.32,.76,local.y);
    float stitch=sin(42.*uv.y+1.37*sin(29.*uv.x+4.*sin(uv.y*11.)));
    base+=vec3(.74,.432,.132)*hem*(smoothstep(.978,1.,brocade)*.42+smoothstep(.954,1.,stitch)*.27)*ao;
   }
 }
 if(kind>=10.&&kind<18.){
   float stain=smoothstep(.12,.69,-local.z+.36*(.53-fibres));
   base=mix(base,vec3(.017,.057,.079),stain*.62);
   base*=.78+.31*fibres;
   base+=vec3(.86,.48,.17)*smoothstep(.87,.95,brush)*.27;
   if(tint.r>.94&&tint.g<.18)base+=vec3(.49,.073,.014);
   if(kind==13.)base+=vec3(.39,.104,.014)*(.79+.21*sin(time*7.))*tint.r;
 }
 if(kind>=18.){
  base=tint*(.66+.39*lit)+tint*.26*edge+vec3(.35,.35,.27)*spec;
  base+=vec3(.08,.08,.08)*smoothstep(.76,.93,fibres);
 }
 if(offset.z>2.5&&offset.z<3.5){
  base=base*vec3(.94,.927,1.096)+vec3(.028,.027,.083);
  if(kind==5.&&tint.r>.7&&tint.g>.3)base+=vec3(.38,.18,.013);
 }
 base+=grain*.035;
 base=mix(base,vec3(.25,.95,1.),max(0.,-state.x)*.48);
 base=mix(base,vec3(1.,.762,.423),max(0.,state.x)*(kind==1.||kind==2.?.35:.92));
 gl_FragColor=vec4(mix(base,mist,depthFog),state.y);
}`;

// Resident vertex buffers. Only actor transforms cross the bus each frame.
function makeGL(el){
 const gl=el.getContext('webgl',{antialias:true,alpha:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true}) || el.getContext('webgl',{antialias:false,alpha:false});
 if(!gl)return null;
 const ext=gl.getExtension('ANGLE_instanced_arrays'),program=gl.createProgram();
 for(let [type,src] of [[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,FRAG]]){
  let shader=gl.createShader(type);
  gl.shaderSource(shader,src);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 const attrs=['pos','paint','normal','place','turn','binding'];
 attrs.forEach((name,i)=>gl.bindAttribLocation(program,i,name));
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const loc={};
 for(let name of ['cam','offset','time','mode','kind','strike','run','flash','stride','castPower','gait','body','clothMotion','schoolPose','lordPose'])loc[name]=gl.getUniformLocation(program,name);
 for(let i=0;i<3;i++)gl.enableVertexAttribArray(i);
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 const texels=new Uint8Array(65536);
 for(let i=0;i<texels.length;i++)texels[i]=hash(i,97,12)*255;
 gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,256,256,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,texels);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 const mountain=gl.createTexture();
 gl.activeTexture(gl.TEXTURE1);
 gl.bindTexture(gl.TEXTURE_2D,mountain);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(program,'landscape'),1);
 const hasLandscape=gl.getUniformLocation(program,'hasLandscape');
 const faceTexture=gl.createTexture();
 gl.activeTexture(gl.TEXTURE2);
 gl.bindTexture(gl.TEXTURE_2D,faceTexture);
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([241,184,142,255]));
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
 gl.uniform1i(gl.getUniformLocation(program,'portraitMap'),2);
 const hasPortrait=gl.getUniformLocation(program,'hasPortrait');
 let shoreReady=false,faceReady=false;
 gl.activeTexture(gl.TEXTURE0);
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 // One static vertex/index upload per variant, one shared upload for transforms.
 // Hash all nine components so UV seams, differing pigments and hard edges survive.
 const data=new Float32Array(1024*8),instances=gl.createBuffer(),batches=[];
 gl.bindBuffer(gl.ARRAY_BUFFER,instances);
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
 // Decode one Blender export when its character first enters the scene.
 // No runtime Blender, external network or per-frame mesh rebuild.
 function carved(number,kind,capacity,skin=0){
  const b=batch(null,kind,capacity,true);b.sculpt=number;b.skin=skin;return b
 }
 function transfer(b){
  const [colors,encoded,shortCount]=sculptureData[b.sculpt],raw=atob(encoded),bytes=new Uint8Array(raw.length);
  b.shortCount=shortCount;
  for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
  const input=new DataView(bytes.buffer),n=input.getUint32(0,true),count=input.getUint32(4,true);
  if(!n||n>65535||count%3||n*12+8+count*2!==raw.length)throw Error('模型数据异常');
  const swaps=[{},{
   '18212b':'f7f2dd','283744':'a7d7ce','101621':'326e73','e42315':'008474','b52222':'064b58','f44226':'50d0c0','66162e':'055660','d99d48':'a97025'
  },{'18212b':'b11d17','283744':'77221b','101621':'382128','b52222':'f98e1a','e42315':'ffbd34','f44226':'f7d854','d99d48':'ffdb75'}][b.skin];
  const palette=colors.map(c=>rgb('#'+(swaps[c]||c))),v=new Float32Array(10*n),indices=new Uint16Array(count);
  let j=8;
  for(let i=0;i<n;i++,j+=12){
   const a=i*10,c=palette[bytes[j+9]];
   for(let k=0;k<3;k++){
    v[a+k]=input.getInt16(j+2*k,true)/8192;v[a+3+k]=c[k];v[a+6+k]=input.getInt8(j+6+k)/127
   }
   v[a+9]=bytes[j+10]+bytes[j+11]/510
  }
  for(let i=0;i<count;i++)indices[i]=input.getUint16(j+i*2,true);
  b.buffer=gl.createBuffer();b.count=count;
  gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);gl.bufferData(gl.ARRAY_BUFFER,v,gl.STATIC_DRAW);
  b.index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 }
 function upload(b){
  if(b.sculpt!==undefined){transfer(b);return}
  const src=b.build(),word=new Uint32Array(src.buffer,src.byteOffset,src.length);
  let count=src.length/9,unique=0,capacity=1;
  while(capacity<2*count)capacity*=2;
  const table=new Uint32Array(capacity),indices=new Uint16Array(count);
  let valid=true;
  for(let i=0;i<count;i++){
   let k=i*9,h=2166136261;
   for(let j=0;j<9;j++)h=Math.imul(h^word[k+j],16777619);
   h=(h^(h>>>16))&(capacity-1);
   while(table[h]){
    let j=0,off=(table[h]-1)*9;
    while(j<9&&word[off+j]===word[k+j])j++;
    if(j===9)break;
    h=(h+1)&(capacity-1)
   }
   if(!table[h]){
    if(unique===65535){valid=false;break}
    for(let j=0;j<9;j++)word[unique*9+j]=word[k+j];
    table[h]=++unique
   }
   indices[i]=table[h]-1
  }
  b.buffer=gl.createBuffer();b.count=count;
  gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
  if(valid&&unique*36+indices.byteLength<src.byteLength){
   gl.bufferData(gl.ARRAY_BUFFER,src.subarray(0,unique*9),gl.STATIC_DRAW);
   b.index=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.index);
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  }else{
   // Rare unshared mesh: expand compacted data back into original triangle order.
   if(valid){
    for(let i=count-1;i>=0;i--)for(let j=0;j<9;j++)word[i*9+j]=word[indices[i]*9+j]
   }
   gl.bufferData(gl.ARRAY_BUFFER,valid?src:b.build(),gl.STATIC_DRAW)
  }
 }
 function batch(build,kind,capacity,reflect){
  return {build,kind,reflect,n:0,offset:0,buffer:null,index:null,count:0,poses:new Float32Array(capacity*8)}
 }
 function add(b,x,y,z,angle,scale,light=0,opacity=1){
  if(!b.n){
   if(!b.buffer)upload(b);
   batches.push(b)
  }
  const q=b.n++*8,d=b.poses;
  d[q]=x;d[q+1]=y;d[q+2]=z;d[q+3]=scale;
  d[q+4]=sin(angle);d[q+5]=cos(angle);d[q+6]=light;d[q+7]=opacity
 }
 function shadow(){
  let m=new Model();m.quad([-1,0,-1],[1,0,-1],[1,0,1],[-1,0,1],ink);return m.end()
 }
 function crystal(){
  let m=new Model();m.lathe([[-.16,0],[0,.109],[.192,0]],6,j=>j===1?'#007b70':'#92ffeb');return m.end()
 }
 let sky=new Model();sky.tri([-1,-1,0],[3,-1,0],[-1,3,0],ink);
 const row=(length,create)=>Array.from({length},(_,j)=>create(j));
 const water=batch(()=>sky.end(),0,1,false),shadows=batch(shadow,8,MAX_MOBS+1,false);
 const heroes=row(3,j=>carved(0,1,1,j)),gear=row(forms.length,j=>batch(()=>equip(j),2,1,false));
 const heroBlindfold=batch(blindfold,1,1,true),heroTails=batch(blindfoldTails,1,1,true);
 heroTails.binding=4;
 const enemies=row(6,j=>batch(()=>spirit(j%3,j>=3),j%3===1?4:3,MAX_MOBS,j<3));
 const locals=row(16,j=>batch(()=>fieldSpirit(j%8,j>=8),10+j%8,MAX_MOBS,j<8));
 const relief=row(4,i=>batch(()=>spiritRelief(i),18+i,48,false));
 const places3D=row(3,j=>batch(()=>shrine(j),7,42,true));
 const decor=row(10,j=>batch(()=>scenery(j%5,j>=5),5,90,false)),gems=batch(crystal,7,MAX_DROPS,false);
 const bosses=row(8,j=>carved(j+1,9,j===6?7:j===5?4:1));
 const idols=bosses[5];
 const road=row(15,j=>batch(()=>j<8?routeProp(j):furtherProp(min(13,j),j===14),j===7||j===10||j>=12?5:7,90,false));
 const sceneryAt=(id,x,z,a,s,fade)=>add(road[id],x,0,z,a,s,0,fade);
 const uploads=Array.from({length:1025},(_,i)=>data.subarray(0,i*8));
 const empty=[],stands=[{x:-2.17,z:1.21,k:4,a:1,s:.716},{x:2.1,z:-2.6,k:4,a:0,s:.88},{x:-3.88,z:-1.38,k:3,a:0,s:1.16}];
 upload(water);
 function layout(b){
  if(b.index)gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b.index);
  gl.bindBuffer(gl.ARRAY_BUFFER,b.buffer);
  const sculpt=b.sculpt!==undefined,stride= sculpt?40:36;
  for(let i=0;i<3;i++)gl.vertexAttribPointer(i,3,gl.FLOAT,false,stride,i*12);
  if(sculpt){gl.enableVertexAttribArray(5);gl.vertexAttribPointer(5,1,gl.FLOAT,false,40,36)}
  else{gl.disableVertexAttribArray(5);gl.vertexAttrib1f(5,b.binding||0)}
 }
 return function draw(g,view){
  let {D,S,C,W,H,low,show}=view,t=show?view.t:g.t;
  if(!faceReady&&sheets[4].naturalWidth){
   gl.activeTexture(gl.TEXTURE2);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheets[4]);
   gl.activeTexture(gl.TEXTURE0);faceReady=true;gl.uniform1f(hasPortrait,1)
  }
  if(show&&!shoreReady&&sheets[3].naturalWidth){
   gl.activeTexture(gl.TEXTURE1);
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sheets[3]);
   gl.activeTexture(gl.TEXTURE0);shoreReady=true;
   gl.uniform1f(hasLandscape,1)
  }
  gl.viewport(0,0,el.width,el.height);gl.clear(gl.DEPTH_BUFFER_BIT);
  gl.uniform4f(loc.cam,D,S,C,2.7*H/W);
  gl.uniform1f(loc.time,t);gl.uniform3f(loc.offset,g.x%128000,g.z%128000,g.land);
  gl.uniform1f(loc.flash,show?0:min(1,g.flash*2.7));
  let visible=(x,z,r)=>z<5.92+r&&z>-11.54-r&&abs(x)<(D-C*z)*W/H/2.7+r;
  const walk=g.walk,previewSpeed=show&&g.statue===undefined?g.demo||0:0;
  const blend=show?Number(previewSpeed===1||previewSpeed===2):walk?walk.blend:0;
  const pace=show?Number(previewSpeed===2):walk?walk.pace:0;
  const stride=show?((t*(pace?5.6/2.41:2.184/1.42))%1)*TAU:g.stride||0;
  const dash=show||!walk?0:walk.lead,land=show||!walk?0:sin(Math.PI*walk.settle/.165);
  const a=show?g.rotation===undefined?3.98:g.rotation:walk?walk.face:g.dir;
  const b=show||!walk?0:walk.bearing-a;
  // Leave room on both sides for the full forward swing in the gear view.
  const portrait=show&&g.demo===3;
  const size=portrait?1:show?min(1.049,.59*W/H):1.18;
  const bob=.012*sin(t*2.3)*(1-blend)+blend*((.028+pace*.037)*-cos(2*stride-1.68)+.006)-.144*dash-.105*land;
  const f=1-(g.swing||0)/.28,swing=show?0:sin(f*Math.PI);
  const strike=show||!g.swing?0:(g.side?1:-1)*sin(f*TAU)*swing*[1.37,1.79,.13,.75,.074][g.weapon];
  gl.uniform1f(loc.strike,strike);gl.uniform1f(loc.run,blend);
  gl.uniform1f(loc.stride,stride);
  gl.uniform4f(loc.gait,-sin(b),cos(b),pace,land);
  gl.uniform4f(loc.body,.045*blend*sin(stride),bob,show||!walk?0:walk.twist,show?.17*blend:.176*(walk?walk.lean:blend)*cos(b)+.34*dash-.11*(g.hurt||0));
  gl.uniform4f(loc.clothMotion,show?blend:walk?walk.cloth:0,show||!walk?0:clamp(walk.turn*.09,-1,1),dash,show||!walk||walk.rush?0:max(0,walk.speed-5.6)*.109);
  gl.uniform4f(loc.schoolPose,g.weapon||0,show?0:max(swing,walk?walk.grip:0),g.drawTotal?1-g.draw/g.drawTotal:0,0);
  const j=!show&&g.route&&g.route.phase==='duel'?g.route:null;
  const windup=j&&j.used&&!j.rush?(j.release?max(0,.65-j.after*2.5):clamp((j.warning-j.remaining)/j.warning,0,1)):0;
  // The oversized crest, tails and robes may cover the player's centre
  // on a crossing. Only the player uses the foreground depth band in a duel.
  const focus=!!(j&&j.boss&&dist(g,j.boss)<5.15);
  gl.uniform1f(loc.castPower,windup*windup);
  gl.uniform4f(loc.lordPose,j?j.id:-1,j&&j.after>0?j.after/.25:0,j&&j.open>0?min(1,j.open*4):0,j&&j.rush?sin(Math.PI*j.rush/j.duration):0);
  let glow=show?0:min(.145,g.safe*.48);
  batches.length=0;
  if(!portrait)add(shadows,0,.012,0,0,1);
  if(show&&g.statue!==undefined){
   const s=[1.018,.915,1.097,1.025,1.147,.926,.851,.782][g.statue]*min(1,W/H/1.712);
   add(bosses[g.statue],0,bob,0,a,s)
  }else{
   const hy=portrait?-1.685:0;
   add(heroes[g.skin],0,hy,0,a,size,glow);
   add(heroBlindfold,0,hy,0,a,size,glow);
   add(heroTails,0,hy,0,a,size,glow);
   if(!portrait)add(gear[g.weapon],0,0,0,a,size,glow)
  }
  // Keep close silhouettes and all combatants. Shrink the high-detail radius
  // gradually as a wave fills up, even on a device with a high refresh rate.
  const pressure=show?0:clamp((g.mobs.length-40)/48,0,1);
  const detailedRange=43-33*pressure;
  for(let m of show?empty:g.mobs){
   let x=m.x-g.x,z=m.z-g.z;if(!visible(x,z,m.boss?5:2.8))continue;
   add(shadows,x,0,z,0,m.boss?1.95:.614);
   let lite=!m.boss&&!m.elite&&(low||z<-3.5||x*x+z*z>detailedRange),w=m.k===1?.031:.119+.068*sin(t*4+m.phase);
   let hit=m.hit>0?m.hit*(m.boss?2.82:8):m.chill?(m.boss?-.36:-.78):0;
   // Rise briefly from the ink at the edge of a new wave.
   if(m.emerge>=0&&t-m.emerge<.26)w-=.62*(1-clamp((t-m.emerge)/.26,0,1))**2;
   if(m.native>=0){
    const ground=m.native===1||m.native===4||m.native===5;
    add(locals[m.native+(lite?8:0)],x,ground?.045:w,z,m.dir,1.09,hit);
    continue
   }
   const model=m.idol?idols:m.echo?bosses[6]:m.boss?bosses[m.k-3]:enemies[m.k+(lite?3:0)];
   const zoom=m.boss?[1.956,1.686,1.964,1.731,1.923,1.751,1.725,1.568][m.k-3]:m.idol?1.08:m.elite?1.63:1.075;
   add(model,x,w,z,m.dir,zoom,hit,m.echo?.54:1)
  }
  if(!show&&g.route)drawLandmarks(g,sceneryAt);
  for(let m of show||g.route&&g.route.phase!=='field'?empty:g.marks){
   let x=m.x-g.x,z=m.z-g.z;
   if(visible(x,z,3)&&!m.used)add(places3D[m.k],x,0,z,-.59,1,0,z>0&&z<5&&abs(x)<2?.26:1)
  }
  const tiles=portrait?empty:show?stands:g.tiles;
  for(let m of tiles){
   let x=m.x-(show?0:g.x),z=m.z-(show?0:g.z);
   if(!visible(x,z,m.k>2?1:3.5)||low&&m.k>2&&z<-3)continue;
   let fade=m.k<3&&z>-.8&&z<6.85&&abs(x)<3?.125:1;
   if(!show&&m.k<3&&fade===1&&z>-7){
    for(const foe of g.mobs){
     const gap=foe.z-m.z;
     if(gap<.2&&gap> -3.6&&abs(foe.x-m.x)<1.79){fade=foe.boss?.15:.46;break}
    }
   }
   let simple=low||(!show&&z<-6);
   if(!show&&g.route&&g.land!==0){
    if(m.k<3){
     const kind=g.land>=4?g.land+6:g.land===1?(m.k===2?3:-1):g.land===2?(m.k===2?4:7):5;
     if(kind!==-1){sceneryAt(kind===13&&(simple||pressure>.6)?14:kind,x,z,kind===3?-.23:m.a,m.s,fade);continue}
    }else if(m.k===4){
     if(g.land===3||g.land===1&&m.a<1.88)sceneryAt(6,x,z,m.a,m.s*.89,fade);
     continue
    }
   }
   add(decor[m.k+(simple?5:0)],x,0,z,m.a,m.s,0,fade)
  }
  for(let p of show?empty:g.drops){
   let x=p.x-g.x,z=p.z-g.z;
   if(visible(x,z,1))add(gems,x,.29+.08*sin(t*4+x),z,t*3,p.n>1?1.58:1)
  }
  // Pool-backed instance transforms. Stop at one ring per move to bound
  // overdraw during paired casts, and keep the projected warnings above them.
  if(!show){
   if(g.nova){
    const age=t-g.nova.t;
    for(let i=0;i<18;i+=low||(g.route?.phase==='duel'&&g.route.used)?2:1){
     const q=(age-.03-(i%6)*.067)*2.62;
     if(q<=0||q>=1)continue;
     const a=TAU*i/18,r=4.64+(i%3)*.88;
     add(relief[0],g.nova.x-g.x+sin(a)*r,.065+4.8*max(0,1-q*2.74)**2,g.nova.z-g.z+cos(a)*r,sin(a)*.31,1.13-.53*q,0,min(1,(1-q)*3))
    }
   }
   for(const f of g.fx)if(f.k==='seal'&&(f.a===2||f.a===5||f.a===3)){
    const q=1-f.left/f.life,id=f.a===2?1:f.a===5?2:3;
    const count=id===3?16:id===1?(low?6:12):(low?8:14);
    const b=min(1,(1-q)*2.74),grow=1-(1-min(1,q*2.9))**3;
    for(let i=0;i<count;i++){
     const a=i*TAU/count+q*(id===1?.13:.36);
     const r=id===1?f.r*(.73+.126*sin(i*71))*(.82+grow*.18):id===2?.37:0;
     const scale=id===3?.88+.11*grow:id===1?(.67+.3*cos(i*32))*grow*b:(i%2?1.31:.895)*grow;
     if(scale<.025||relief[id].n>=48)continue;
     add(relief[id],f.x-g.x+r*sin(a),.064+(id===2?.23*q:0),f.z-g.z+r*cos(a),a,scale,0,(id===3?.78:.93)*b)
    }
   }
  }
  let offset=0;
  for(let b of batches){
   b.offset=offset;
   for(let q=0;q<b.n*8;q++)data[offset++]=b.poses[q]
  }
  gl.bindBuffer(gl.ARRAY_BUFFER,instances);gl.bufferSubData(gl.ARRAY_BUFFER,0,uploads[offset/8]);
  gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.uniform1f(loc.mode,0);
  layout(water);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);
  if(ext)for(let j=3;j<5;j++){gl.enableVertexAttribArray(j);ext.vertexAttribDivisorANGLE(j,1)}
  let calls=1,triangles=1;
  function pass(value){
   gl.uniform1f(loc.mode,value);
   for(let b of batches){
    if(value<=1&&(!b.reflect||b.sculpt!==undefined&&!show))continue;
    layout(b);gl.depthMask(b.kind!==8&&b.kind<18);
    const foreground=focus&&(b.kind===1||b.kind===2);
    if(foreground)gl.depthRange(0,.91);
    const count=b.shortCount&&(value<=1||!show&&(low||pressure>.5))?b.shortCount:b.count;
    gl.uniform1f(loc.kind,b.kind);triangles+=count*b.n/3;
    if(ext){
     gl.bindBuffer(gl.ARRAY_BUFFER,instances);
     for(let j=3;j<5;j++)gl.vertexAttribPointer(j,4,gl.FLOAT,false,32,b.offset*4+16*(j-3));
     if(b.index)ext.drawElementsInstancedANGLE(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0,b.n);
     else ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,count,b.n);
     calls++
    }else{
     for(let q=b.offset;q<b.offset+b.n*8;q+=8){
      gl.vertexAttrib4f(3,data[q],data[q+1],data[q+2],data[q+3]);
      gl.vertexAttrib4f(4,data[q+4],data[q+5],data[q+6],data[q+7]);
      if(b.index)gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
      else gl.drawArrays(gl.TRIANGLES,0,count);
      calls++
     }
    }
    if(foreground)gl.depthRange(0,1)
   }
  }
  // At peak density the overlapping reflections cost a second geometry pass.
  if(!portrait&&((!low&&g.land!==1&&pressure<1)||show)){pass(1-.5*pressure);gl.clear(gl.DEPTH_BUFFER_BIT)}
  pass(3);
  if(ext)for(let j=3;j<5;j++){ext.vertexAttribDivisorANGLE(j,0);gl.disableVertexAttribArray(j)}
  for(let b of batches)b.n=0;
  gl.depthMask(true);view.draws=calls;view.triangles=triangles
 }
}

