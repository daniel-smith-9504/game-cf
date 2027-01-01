// Ranked verdict B. Presentation only, with the simulation already stopped.
window.createRankVerdict=function(canvas,reason,own){
const types=['失浮','倾覆','失能'],sub=['船体已无法保持漂浮','船身倾斜，无法回正','舰船已失去作战能力'];
// Hand-drawn insignia. Each pair contains a hull silhouette and a diagnostic symbol.
const emblems=[
 ['M11 47L87 35L80 54Q73 50 65 55Q53 63 40 58Q31 54 23 60ZM24 42L22 33L35 31L34 24L54 21L55 28L67 26L69 35ZM39 27L40 30L50 28L49 25ZM27 34L28 38L36 37L35 33ZM42 32L43 35L50 34L49 31ZM55 30L56 33L64 32L63 29Z',
 'M8 65Q19 70 31 63Q38 59 49 64Q60 69 71 62Q80 57 92 62Q80 61 72 68Q62 76 50 70Q41 65 33 69Q17 77 8 65ZM18 78Q26 81 37 75Q43 72 53 77Q61 81 76 75Q66 87 52 83Q42 78 35 82Q25 86 18 78ZM70 7H79V19H87L74.5 32L62 19H70Z'],
 ['M21 23L77 61L68 72L21 40ZM32 26L37 19L46 25L52 16L68 27L63 36L72 42L67 50ZM53 23L51 26L60 32L62 29ZM43 27L40 30L47 35L49 32ZM52 33L50 36L56 40L59 37ZM62 40L60 43L65 46L67 43ZM15 48L23 44L47 62L39 67Z',
 'M13 73Q28 77 42 70Q49 66 60 72Q69 78 86 72Q74 85 60 80Q49 75 40 80Q25 86 13 73ZM41 11Q84 4 87 48L94 44L86 62L72 46L80 48Q78 18 41 11Z'],
 ['M7 54L38 54L33 71L43 69L39 79H23ZM58 54H93L78 79H47L67 61H55ZM16 49V39H27V29H41L31 48ZM64 49L72 32H78V40H85V49ZM15 83H84L69 88H28Z',
 'M52 7H75L56 34H74L40 75L50 45H34ZM7 26L24 32L13 18ZM94 26L81 32L88 18ZM24 9L38 23L31 6Z']
];
const plates=emblems.map(pair=>pair.map(d=>new Path2D(d)));

const colors=['#80e8ff','#b4c5ff','#ffc183'],cause=['flood','capsize','disabled'].indexOf(reason);
if(cause<0)throw new Error('Unknown rank verdict');
canvas.setAttribute('role','img');canvas.setAttribute('aria-label',(own?'我方判负':'敌方判负')+'，'+types[cause]+'，'+sub[cause]);
const g=canvas.getContext('2d'),W=1280;
const {sin,cos,PI,pow,exp,sqrt,min,max,abs}=Math,TAU=PI*2,cl=x=>min(1,max(0,x)),step=(a,b,x)=>{let y=cl((x-a)/(b-a));return y*y*(3-2*y)},pulse=(x,w)=>exp(-x*x/(w*w));
let seed=98271;const rand=()=>((seed=1664525*seed+1013904223>>>0)/4294967296);
const rng=Array.from({length:400},rand),r=i=>rng[i];

function path(pts,color,width=1,alpha=1){if(alpha<=0)return;g.globalAlpha=cl(alpha);g.strokeStyle=color;g.lineWidth=width;g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.globalAlpha=1}
function arc(x,y,rad,a,b,c,width=2,opacity=1){g.globalAlpha=cl(opacity);g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.arc(x,y,rad,a,b);g.stroke();g.globalAlpha=1}
function glow(x,y,radius,col,power=1){if(radius<=0||power<.005)return;let gr=g.createRadialGradient(x,y,0,x,y,radius);gr.addColorStop(0,col);gr.addColorStop(.28,col+'86');gr.addColorStop(1,col+'00');g.fillStyle=gr;g.globalAlpha=cl(power);g.fillRect(x-radius,y-radius,2*radius,2*radius);g.globalAlpha=1}

// Title artwork drawn from Source Han Serif SC Heavy outlines.
const lettering=["M-100 25H-482Q-452 123 -348.0 198.5Q-244 274 -52 315V328Q-168 348 -180 477Q-338 403 -409.0 279.5Q-480 156 -498 29Q-528 180 -643.5 290.5Q-759 401 -1013 474L-1020 460Q-842 371 -757.0 264.0Q-672 157 -647 25H-989L-997 -3H-641Q-625 -103 -624 -219H-766Q-842 -99 -953 -31L-963 -38Q-873 -204 -845 -444L-653 -394Q-656 -384 -665.5 -378.0Q-675 -372 -693 -372Q-717 -304 -749 -247H-624Q-624 -350 -624 -468L-430 -451Q-433 -427 -468 -422Q-469 -330 -471 -247H-378L-300 -345Q-300 -345 -252.0 -308.0Q-204 -271 -160 -235Q-166 -219 -189 -219H-471Q-474 -102 -491 -3H-294L-214 -104Q-214 -104 -164.5 -66.0Q-115 -28 -71 9Q-77 25 -100 25ZM574 -315 583 -320Q619 -310 645.0 -297.0Q671 -284 688.5 -270.0Q706 -256 716.5 -240.5Q727 -225 730.5 -210.5Q734 -196 732.5 -182.5Q731 -169 725.0 -157.5Q719 -146 709.5 -137.5Q700 -129 688.0 -124.5Q676 -120 662.5 -120.5Q649 -121 635.0 -128.0Q621 -135 608 -148Q612 -242 574 -315ZM838 -332 999 -248Q995 -240 985.0 -236.0Q975 -232 959 -236Q922 -206 858.5 -165.0Q795 -124 728 -93L722 -98Q797 -226 838 -332ZM858 -479 989 -342Q968 -326 915 -347Q679 -322 383 -332L382 -345Q661 -399 858 -479ZM404 -299 413 -304Q489 -283 523.0 -252.5Q557 -222 559.5 -191.5Q562 -161 542.5 -140.0Q523 -119 493.5 -118.0Q464 -117 434 -145Q440 -233 404 -299ZM138 -447 145 -453Q258 -452 305.0 -419.5Q352 -387 350.0 -348.0Q348 -309 314.5 -289.0Q281 -269 232 -293Q200 -384 138 -447ZM60 -223 67 -228Q140 -224 181.5 -206.0Q223 -188 239.5 -163.5Q256 -139 253.0 -114.5Q250 -90 232.5 -73.0Q215 -56 188.0 -54.0Q161 -52 131 -72Q114 -161 60 -223ZM374 -257 389 -254Q317 -27 280 112Q273 137 268.5 163.0Q264 189 264 208Q269 249 289.5 285.0Q310 321 311 386Q309 427 281.5 451.5Q254 476 211 476Q192 476 173.0 464.5Q154 453 145 424Q155 371 157.5 324.0Q160 277 155.0 245.0Q150 213 138 204Q116 189 85 187V169H131Q140 169 145.0 168.0Q150 167 154.5 163.0Q159 159 165 149Q177 134 210.0 70.5Q243 7 374 -257ZM832 132 903 34Q903 34 947.0 71.0Q991 108 1029 144Q1022 160 1001 160H736V315Q736 351 730.0 378.5Q724 406 705.5 426.0Q687 446 651.0 458.5Q615 471 556 476Q554 408 529 376Q520 365 508.5 356.5Q497 348 478.5 341.0Q460 334 432 329V316Q432 316 574 324Q595 324 593 308V160H328L320 132H593V28L682 35Q737 -12 778 -58H392L383 -86H790L862 -156L982 -53Q972 -40 941 -39Q854 4 749 40L769 42Q767 64 736 68V132Z","M-841 -186 -768 -159Q-771 -152 -778.5 -147.0Q-786 -142 -800 -140V436Q-803 444 -835.5 457.5Q-868 471 -906 471H-930V-40Q-970 14 -1018 58L-1030 51Q-934 -171 -896 -475L-720 -420Q-725 -399 -760 -399Q-794 -284 -841 -186ZM-614 -76V159Q-571 142 -525 124V-76ZM-81 -361H-236Q-283 -290 -339 -226H-236L-178 -288L-62 -199Q-65 -195 -70.0 -191.5Q-75 -188 -82.0 -185.0Q-89 -182 -98 -180V209Q-98 211 -105.0 215.0Q-112 219 -123.5 223.5Q-135 228 -148.5 232.0Q-162 236 -176.5 238.5Q-191 241 -204 241H-226V-102Q-234 -98 -248 -98Q-251 8 -257.5 93.5Q-264 179 -288 246Q-171 263 -120.5 306.5Q-70 350 -69.5 394.5Q-69 439 -102.5 460.5Q-136 482 -187 457Q-228 360 -303 278Q-326 324 -367.0 360.5Q-408 397 -472.5 425.0Q-537 453 -631 473L-639 457Q-504 403 -447.5 324.5Q-391 246 -380.5 130.0Q-370 14 -372 -153L-226 -124V-198H-406V221Q-406 230 -437.5 245.5Q-469 261 -507 261H-525V154Q-572 215 -656 303Q-667 331 -685 343L-781 213Q-738 188 -738 154V-352L-582 -337Q-583 -317 -614 -311V-126L-580 -173Q-580 -173 -525 -126V-276L-402 -226H-392Q-389 -294 -391 -361H-560L-568 -389H-243L-175 -476Q-175 -476 -53 -377Q-60 -361 -81 -361ZM602 261 588 270Q630 296 687 311Q716 288 737 261ZM291 -29 406 38Q461 -57 486 -164H320L422 -103Q417 -88 384 -92Q345 -59 291 -29ZM369 -274H289V-192H369ZM499 -366V-302H581V-366ZM796 -274H712V-192H796ZM809 -95 845 -139Q832 -137 820 -137H796V-164H522L659 -132Q658 -117 622 -119Q614 -107 605 -95ZM499 -192H581V-274H499ZM758 -26 798 -67H582Q571 -54 559 -41L598 -26ZM593 52H767V2H593ZM593 80V127H767V80ZM745 233 805 180Q797 181 791 181H767V155H593V163Q593 164 592 166L694 198Q689 219 653 217Q646 225 637 233ZM821 178 921 266Q912 280 879 280Q852 310 819 335Q913 344 1010 342V353Q941 380 927 473Q797 451 700 402Q542 466 338 477L333 463Q502 429 627 354Q591 325 563 286Q487 331 377 361L369 350Q474 283 522 197Q502 202 481 202H463V43Q424 70 382 90L374 83Q385 69 395 54Q387 55 375 54Q348 81 313 109L351 123Q350 126 348.5 128.5Q347 131 344.5 133.0Q342 135 338.5 136.5Q335 138 330.5 139.5Q326 141 320 142V442Q317 450 283.5 462.5Q250 475 210 475H185V193Q126 225 63 248L55 237Q177 125 248 -7Q169 30 77 49L69 38Q171 -29 241 -123Q207 -111 174 -111H156V-355L298 -302H369V-366H86L78 -394H814L881 -474Q881 -474 1005 -382Q999 -366 976 -366H712V-302H786L844 -364L967 -274Q964 -270 959.0 -266.5Q954 -263 947.0 -260.0Q940 -257 931 -255V-165Q931 -161 892 -149Q931 -121 975 -83Q970 -67 947 -67H839L931 1Q924 11 900 18V146Q898 152 874.5 162.0Q851 172 821 178Z","M-100 25H-482Q-452 123 -348.0 198.5Q-244 274 -52 315V328Q-168 348 -180 477Q-338 403 -409.0 279.5Q-480 156 -498 29Q-528 180 -643.5 290.5Q-759 401 -1013 474L-1020 460Q-842 371 -757.0 264.0Q-672 157 -647 25H-989L-997 -3H-641Q-625 -103 -624 -219H-766Q-842 -99 -953 -31L-963 -38Q-873 -204 -845 -444L-653 -394Q-656 -384 -665.5 -378.0Q-675 -372 -693 -372Q-717 -304 -749 -247H-624Q-624 -350 -624 -468L-430 -451Q-433 -427 -468 -422Q-469 -330 -471 -247H-378L-300 -345Q-300 -345 -252.0 -308.0Q-204 -271 -160 -235Q-166 -219 -189 -219H-471Q-474 -102 -491 -3H-294L-214 -104Q-214 -104 -164.5 -66.0Q-115 -28 -71 9Q-77 25 -100 25ZM375 -65H258V35H375ZM258 174H375V63H258ZM369 -362 377 -367Q490 -345 533.5 -300.5Q577 -256 570.0 -213.5Q563 -171 526.0 -154.5Q489 -138 443 -172Q442 -204 431 -236Q328 -197 141 -142L263 -93H365L426 -162L555 -64Q552 -61 548.5 -58.0Q545 -55 540.0 -52.0Q535 -49 529.0 -46.5Q523 -44 515 -43V318Q515 363 504.5 395.0Q494 427 460.0 446.0Q426 465 357 471Q356 437 352.5 413.0Q349 389 342 373Q330 340 278 329V316Q278 316 358 320Q362 320 365.0 319.5Q368 319 370.0 317.5Q372 316 373.0 314.0Q374 312 374.5 309.0Q375 306 375 303V202H258V430Q258 437 242.0 447.5Q226 458 201.0 466.0Q176 474 147 474H127V-133Q120 -125 111 -122L53 -262Q53 -262 86 -273Q129 -301 174.0 -365.0Q219 -429 236 -479L417 -417Q414 -409 406.0 -404.0Q398 -399 383 -399Q291 -321 163 -260Q274 -259 423 -261Q401 -318 369 -362ZM800 -20H716Q636 -20 611.5 -43.5Q587 -67 587 -134V-458L761 -444Q759 -424 729 -418V-296Q810 -365 860 -421L996 -311Q987 -303 971.5 -302.0Q956 -301 931 -308Q847 -285 729 -262V-167Q729 -146 755 -149H818Q847 -149 868 -150Q885 -150 895 -161Q913 -185 943 -259H953L957 -157Q970 -151 978.0 -145.0Q986 -139 991.0 -132.5Q996 -126 998.0 -118.0Q1000 -110 1000 -101Q1000 -59 956.0 -39.5Q912 -20 800 -20ZM969 201 973 313Q999 325 1008.0 338.0Q1017 351 1017 370Q1017 391 1006.5 406.5Q996 422 972.0 432.0Q948 442 908.5 447.0Q869 452 812 452H726Q644 452 618.5 428.0Q593 404 593 336V4L768 18Q768 38 736 44V159Q814 89 861 29L1007 140Q999 148 983.0 150.0Q967 152 941 145Q857 172 736 201V303Q736 324 763 322H830Q860 322 882 321Q899 321 909 309Q928 283 959 201Z"].map(d=>new Path2D(d));
const ink_gold='#ffd58c',ink_white='#fff3cd';
function polygon(pts,fill){
 g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);g.closePath();g.fillStyle=fill;g.fill()
}
function band(x,y,w,h,...cols){
 const grad=g.createLinearGradient(x,y,x+w,y+h);cols.forEach((c,i)=>grad.addColorStop(i/(cols.length-1),c));return grad
}
function relief(shape,base,shine){
 g.save();g.translate(0,2);g.fillStyle='#021324';g.fill(shape,'evenodd');g.translate(0,-2);
 g.fillStyle=base;g.fill(shape,'evenodd');g.strokeStyle=shine;g.lineWidth=.45;g.stroke(shape);g.restore()
}
function insignia(x,y,r,c,time){
 const enter=step(.025,.34,time),size=.78+.22*enter+.035*pulse(time-.30,.105);
 g.save();g.translate(x,y);g.scale(r/100*size,r/100*size);
 const rim=band(-75,-90,140,185,'#fff7c4','#d49350','#ffeec6','#9b602a','#ffdb88');
 const glass=g.createRadialGradient(0,-28,3,0,0,102);
 glass.addColorStop(0,'#21435a');glass.addColorStop(.78,'#062034');glass.addColorStop(1,'#020c16');
 g.beginPath();g.arc(0,0,99,0,TAU);g.fillStyle=glass;g.fill();
 arc(0,0,97,0,TAU,rim,5);arc(0,0,88,0,TAU,c,1.6,.65);
 glow(0,0,92,c,.16);
 g.save();g.rotate(-1.05*(1-enter)+time*.17);
 for(let j=0;j<4;j++){
  g.rotate(PI/2);arc(0,0,105,.04,1.53,rim,2,.82);
  gem(105,0,6,ink_white);
 }
 g.restore();
 g.save();g.scale(1.68,1.68);g.translate(-50,-50);
 g.save();g.translate(50,50);g.rotate(cause===1?-.5*(1-enter):0);g.translate(-50,-50+(cause===0?-10*(1-enter):0));
 relief(plates[cause][0],band(0,15,0,73,'#fffcdd','#fff3bb','#dca152','#ffdf99'),'#fff0d8');g.restore();
 g.translate(0,(1-enter)*7);
 relief(plates[cause][1],band(0,10,0,76,'#ffffff',c,c,'#f5ffff'),c);g.restore();
 if(time<.68){let a=TAU*step(.08,.64,time)-PI;glow(98*cos(a),98*sin(a),20,ink_gold,.85*pulse(time-.35,.19))}
 g.restore()
}
function gem(x,y,size,c){polygon([[x-size,y],[x,y-size],[x+size,y],[x,y+size]],c)}
function shine(x,y,w,c,lum){
 g.save();g.globalCompositeOperation='lighter';g.globalAlpha=cl(lum);
 g.fillStyle=band(x-w,y,2*w,0,c+'00',c+'55',ink_white,c+'55',c+'00');g.fillRect(x-w,y-1,2*w,2);
 g.translate(x,y);g.scale(1,.21);glow(0,0,w*.5,c,lum*.85);g.restore()
}
function sparkle(x,y,w,h,c,p,n){
 g.save();g.globalCompositeOperation='lighter';
 for(let i=0;i<n;i++){
   let j=i*5,age=cl((p-r(j)*.13)*1.4),a=TAU*r(j+1),f=(.4+.63*r(j+2))*(1-(1-age)**3);
   let dx=w*f*cos(a),dy=h*f*sin(a)-age*30,life=(1-age)*(.5+.5*sin(a*4+age*8)**2);
   if(life<=0)continue;
   let len=.014+.16*(1-age)**6;
   path([[x+dx*(1-len),y+dy*(1-len)],[x+dx,y+dy]],i%3?c:ink_white,1+2*r(j+3),life);
   if(i%5===0)glow(x+dx,y+dy,8,c,life*.6)
 }
 g.restore()
}
function accent(cx,cy,s,c,p){
 const power=step(0,.085,p)*(1-step(.32,.7,p));
 if(!power)return;
 g.save();g.translate(cx,cy);g.scale(s,s);g.globalCompositeOperation='lighter';
 if(cause===0){
  // Paired wave traces descend at the two edges of the focus ring.
  for(let side of [-1,1])for(let j=0;j<3;j++){
    const f=step(0,.43,p-.07*j),y=100*f-66+j*27;
    let line=[];
    for(let i=0;i<=64;i++)line.push([side*(382+i*2.1),y+9*sin(i*.21-14*p)*sin(i*PI/64)]);
    path(line,band(side*382,0,side*132,0,c+"00",c,c+"00"),3.6,power*(1-j*.19));glow(side*439,y,55,c,power*.2);
    const X=side*449,Y=y-23;
    if(!j)for(let z=0;z<2;z++)path([[X-15,Y-17*z-14],[X,Y-17*z],[X+15,Y-17*z-14]],'#bafaff',4,power)
  }
 }else if(cause===1){
   // A level stays fixed while an inclinometer hand crosses its scale.
   for(let i=0;i<2;i++){
    g.rotate(PI);arc(0,0,427,-.38,.38,c,2,power);
    for(let j=-6;j<=6;j++){
     let a=j*.06,outer=j%3===0?456:440;
     path([[428*cos(a),428*sin(a)],[outer*cos(a),outer*sin(a)]],c,2,power)
    }
    path([[366,0],[480,0]],c,1.5,power*.84);
    const theta=-.32+.61*step(0,.36,p);
    let x=427*cos(theta),y=427*sin(theta);
    path([[x*.9,y*.9],[x*1.16,y*1.16]],'#fff2c4',5,power);
    glow(x,y,45,c,power*.91)
   }
 }else{
   for(let side of [-1,1]){
     let pts=[],m=9*p,noise=(j)=>.5+.3*sin(13*j+4*m)+.19*sin(29*j+2*m);
     for(let j=0;j<32;j++){
       let a=(j-15.5)*.047,d=401+(noise(j)-.5)*58;
       pts.push([side*(cos(a)*d+26),sin(a)*d*.46])
     }
     path(pts,c,13,power*.17);path(pts,c,5,power*.67);path(pts,'#fffce8',2,power);
     glow(...pts[12],54,c,power*.5);
     for(let j=1;j<8;j++){let [x,y]=pts[j*4];path([[x,y],[x+26*side,y-14],[x+22*side,y-5],[x+side*(41+noise(j*7)*58),y-23]],c,2,power*noise(j*7))}
   }
 }
 g.restore()
}
function tracking(cx,cy,s,c,k,p){
 g.save();g.translate(cx,cy);g.rotate(.13);g.scale(s,s*.42);
 let d=405+88*(1-k),sweep=step(0,.24,p);
 arc(0,0,d,0,TAU,c,2,.23);
 for(let i=0;i<4;i++){
   g.rotate(PI/2);let a=-.34+.37*(1-sweep);
   arc(0,0,d,a,a+.64,c,4,.95);arc(0,0,d+10,-.21,.21,c,1.7,.7);
   polygon([[d-9,0],[d+13,13],[d+13,-13]],c)
 }
 arc(0,0,d+130*step(.015,.54,p),0,TAU,c,6,(1-step(.015,.54,p))*.63);
 g.restore()
}
function titleInk(x,y,h,time){
 const enter=step(.04,.26,time),hot=step(.19,.85,time);
 g.save();g.translate(x,y+10*(1-enter));const k=h/1000*(1+.13*(1-enter));g.transform(k,0,-.055*k,k,0,0);
 const shape=lettering[cause];
 g.save();g.translate(4,41);g.lineWidth=51;g.strokeStyle='#041727';g.stroke(shape);g.fillStyle='#041727';g.fill(shape);g.restore();
 g.save();g.translate(0,26);g.fillStyle='#8c562f';g.fill(shape);g.restore();
 g.fillStyle=band(0,-500,0,965,'#ffdd96','#fffef0','#fff2c9','#e6ac5d','#ffe8a5');g.fill(shape);
 g.strokeStyle='#fff4cf';g.lineWidth=5;g.stroke(shape);
 if(hot>0&&hot<1){
  const x=-1840+hot*3360;
  g.clip(shape);g.fillStyle=band(x,0,600,210,'#ffffff00','#fffdeb44','#fffff5ed','#fffbee00');
  g.fillRect(-1090,-545,2180,1100)
 }
 g.restore()
}
function lineText(txt,x,y,size,tint,spacing=0,weight=500){
 g.save();g.font=weight+' '+size+'px "Microsoft YaHei","PingFang SC",sans-serif';
 g.fillStyle=tint;g.textAlign='center';g.textBaseline='middle';g.shadowColor='#010e19';g.shadowBlur=3;
 const widths=Array.from(txt,v=>g.measureText(v).width),n=widths.length;
 let u=x-(widths.reduce((a,b)=>a+b,0)+(n-1)*spacing)/2;
 for(let j=0;j<n;j++){g.fillText(txt[j],u+widths[j]/2,y);u+=widths[j]+spacing}g.restore()
}
function faction(x,y,sz,width){
 const tint=own?'#ffc5a7':'#adebff',space=sz*.19;
 lineText(own?'我方判负':'敌方判负',x,y,sz,tint,space,550);
 const gap=sz*2.77;
 for(let d of [-1,1]){
  gem(x+d*gap,y,sz*.115,tint);
  path([[x+d*(gap+7),y],[x+d*width,y]],band(x+d*gap,0,d*(width-gap),0,tint,tint+'00'),1.8,.85)
 }
}

function pennant(x,y,s,c,time){
 const f=step(.005,.31,time),w=W/(2*s),hot=step(.1,.65,time);
 g.save();g.translate(x,y+18*(1-f));g.scale(s,s);
 g.fillStyle=band(0,-107,0,214,'#03182700','#021322ec','#08283af5','#031624fc','#04172200');g.fillRect(-w,-107,2*w,214);
 for(let i of [-1,1]){
   const len=w*(.19+.81*f),e=band(0,0,i*len,0,ink_white,ink_gold,'#b98948','#be8a4300');
   for(let d of [-1,1]){
    path([[0,d*91],[len*i,d*91]],e,2);
    path([[0,d*86],[len*i*.81,d*86]],e,1,.52);
    shine(i*hot*w,91*d,185,ink_gold,.8*pulse(time-.34,.21))
   }
   g.save();g.scale(i,1);
   const tip=407+21*(1-f);
   polygon([[tip,0],[tip+48,-4],[tip+194,0],[tip+48,4]],e);gem(tip-9,0,6,ink_gold);
   for(let j=0;j<3;j++){
     let a=tip+j*12;
     polygon([[a+15,10],[a+3,10],[a-15,31],[a-9,31]],e);
     polygon([[a+15,-10],[a+3,-10],[a-15,-31],[a-9,-31]],e)
   }
   g.restore()
 }
 insignia(-274,0,68,c,time);titleInk(-86,0,91,time);
 faction(183,-28,31,156);lineText(sub[cause],183,30,32,'#eff9ff',1);
 g.restore()
}

return function paint(time,x,y,diameter,reduced){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const H=W*h/w,scale=min(1.08,H/652),c=colors[cause],p=time/1.6;
 const ratio=min(1.6,devicePixelRatio,1680/w);
 const cw=Math.round(w*ratio),ch=Math.round(h*ratio);
 if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch}
 g.setTransform(cw/W,0,0,ch/H,0,0);g.clearRect(0,0,W,H);
 canvas.style.opacity=reduced?'1':String(step(0,.12,time)*(1-step(1.46,1.60,time)));
 const cx=x*W,cy=y*H,size=cl(diameter*W/635);
 const shade=g.createRadialGradient(cx,cy,70*size,cx,cy,max(470*size,H*.72));
 shade.addColorStop(0,'#02132300');shade.addColorStop(.54,'#02112044');shade.addColorStop(1,'#000b189c');
 g.fillStyle=shade;g.fillRect(0,0,W,H);
 if(size>.05){
   tracking(cx,cy,size,c,step(0,.43,time),p);
   if(!reduced)accent(cx,cy,size,c,p);
 }
 if(!reduced)sparkle(W*.5,H*.77,620*scale,210*scale,ink_gold,p,80);
 pennant(W*.5,H*.786,scale,c,time)
};
};
