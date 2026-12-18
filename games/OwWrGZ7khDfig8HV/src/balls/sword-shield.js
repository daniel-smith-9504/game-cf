(function initializeSwordShield(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"),
      ...require("../core/contact-model.js"), ...require("../core/damage-reduction.js") }
    : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createSwordShieldPlugin({ registerBall, resolveArenaGeometry,
  firstSegmentCircleContact, applyDamageReduction }) {
  const TAU = Math.PI * 2, EPS = 1e-8;
  const SWORD_LENGTH = 35, SWING_TIME = 0.25, SWORD_CD = 0.3, CALL_CD = 5.6;
  const NORMAL_SPEED = 150, RALLY_SPEED = 100, ENTRY_SPEED = 550, ENTRY_DECELERATION = 300;
  const ENTRY_TIME = (ENTRY_SPEED - NORMAL_SPEED) / ENTRY_DECELERATION;
  const HAND_ANGLE = 0.9;
  const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
  const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
  const swingEase = t => { t = clamp(t); const a = t ** 3, b = (1 - t) ** 3; return a / (a + b); };
  const inverseSwingEase = u => { const a=Math.cbrt(clamp(u)),b=Math.cbrt(1-clamp(u));return a/(a+b); };
  const angleDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function point(ball, angle, distance) {
    return { x: ball.x + Math.cos(angle) * distance, y: ball.y + Math.sin(angle) * distance };
  }
  function swordPose(ball, facing, progress = null, rallyTime = null) {
    let gripAngle = facing, angle = facing;
    if (progress !== null) {
      const turn = TAU * swingEase(progress);
      // Shoulder orbit and wrist rotation are separate, avoiding a rigid rotor.
      gripAngle = facing + turn - 0.5 + Math.sin(progress * Math.PI) * 0.18;
      angle = facing + turn - 0.5 + Math.sin(progress * TAU) * 0.24;
    } else if (rallyTime !== null) {
      const prep = ease(rallyTime / 0.5);
      gripAngle = facing + HAND_ANGLE * prep;
      const grip = point(ball, gripAngle, ball.radius + 2);
      const shield = point(ball, facing - HAND_ANGLE, ball.radius + 8);
      const impact = Math.atan2(shield.y - grip.y, shield.x - grip.x);
      if (rallyTime < 0.5) {
        angle = facing - 0.4 * prep;
        angle += angleDiff(impact, angle) * ease((rallyTime - 0.44) / 0.06);
      }
      else {
        const beat = ((rallyTime - 0.5) % 0.25 + 0.25) % 0.25;
        const strike = beat < 0.13 ? 1 - ease(beat / 0.13) : ease((beat - 0.13) / 0.12);
        angle = facing - 0.4 + angleDiff(impact, facing - 0.4) * strike;
      }
    }
    const grip = point(ball, gripAngle, ball.radius + 2);
    return { ...grip, angle,
      tipX: grip.x + Math.cos(angle) * 31, tipY: grip.y + Math.sin(angle) * 31,
      edgeX: grip.x + Math.cos(angle) * 16, edgeY: grip.y + Math.sin(angle) * 16 };
  }
  function polygon(ctx, points, fill, stroke) {
    ctx.beginPath(); ctx.moveTo(...points[0]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(...points[i]);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function drawSword(ctx, pose) {
    ctx.save(); ctx.translate(pose.x, pose.y); ctx.rotate(pose.angle);
    ctx.lineJoin = "round"; ctx.lineWidth = 0.55;
    // Double-edged steel, central ridge, leather grip, crossguard and pommel.
    polygon(ctx, [[0,-2.5],[25,-2],[31,0],[25,2],[0,2.5]], "#9ba8ad", "#36464c");
    polygon(ctx, [[0,-2.5],[25,-2],[31,0],[0,0]], "#e0e9e8");
    ctx.strokeStyle = "#f3f5df"; ctx.lineWidth = 0.45;
    ctx.beginPath(); ctx.moveTo(1,-2); ctx.lineTo(25,-1.6); ctx.lineTo(30.5,0); ctx.stroke();
    ctx.strokeStyle = "#4c606a"; ctx.lineWidth = 0.65;
    ctx.beginPath(); ctx.moveTo(2,0.4); ctx.lineTo(24,0.4); ctx.stroke();
    ctx.fillStyle = "#49382f"; ctx.fillRect(-4,-1.25,4,2.5);
    ctx.strokeStyle = "#aa9380"; ctx.lineWidth = 0.4;
    for (let x=-3.5;x<0;x+=1) {ctx.beginPath();ctx.moveTo(x,-1);ctx.lineTo(x+0.6,1);ctx.stroke();}
    polygon(ctx, [[-0.9,-5], [0.8,-5.4],[1.6,-3],[0.7,0],[1.6,3],[0.8,5.4],[-0.9,5]], "#a9b4b2", "#3c484c");
    ctx.fillStyle="#78898c";ctx.beginPath();ctx.arc(-4,0,1.6,0,TAU);ctx.fill();
    ctx.restore();
  }
  function drawShield(ctx, ball, angle, flash) {
    ctx.save(); ctx.translate(ball.x, ball.y); ctx.rotate(angle);
    const inner = ball.radius + 5, outer = inner + 5;
    ctx.beginPath();ctx.arc(0,0,outer,-Math.PI/4,Math.PI/4);
    ctx.arc(0,0,inner,Math.PI/4,-Math.PI/4,true);ctx.closePath();
    ctx.fillStyle = flash > 0 ? "#bac8c8" : "#56666d"; ctx.fill();
    ctx.strokeStyle="#27373d";ctx.lineWidth=0.8;ctx.stroke();
    ctx.strokeStyle="#a6b5b5";ctx.lineWidth=0.8;
    ctx.beginPath();ctx.arc(0,0,outer-0.8,-Math.PI/4,Math.PI/4);ctx.stroke();
    ctx.strokeStyle="#35454d";ctx.lineWidth=1;
    for(const a of [-0.55,-0.25,0.25,0.55]) {
      ctx.beginPath();ctx.moveTo(Math.cos(a)*inner,Math.sin(a)*inner);
      ctx.lineTo(Math.cos(a)*outer,Math.sin(a)*outer);ctx.stroke();
    }
    for(const a of [-0.66,0,0.66]) {
      const x=Math.cos(a)*(inner+2.5),y=Math.sin(a)*(inner+2.5);
      ctx.fillStyle="#c2cbca";ctx.beginPath();ctx.arc(x,y,0.8,0,TAU);ctx.fill();
    }
    ctx.fillStyle="#879a9e";ctx.beginPath();ctx.ellipse(inner+2,0,3.6,4.2,0,0,TAU);ctx.fill();
    ctx.strokeStyle="#33444b";ctx.lineWidth=0.7;ctx.stroke();
    ctx.restore();
  }
  function drawHelmet(ctx, ball, time) {
    ctx.save();ctx.translate(ball.x,ball.y);
    ctx.lineJoin="round";ctx.lineWidth=0.7;
    // Three raised bars form 山; the cheek bars stay above the HP text.
    polygon(ctx,[[-12,-9],[-12,-20],[-8,-20],[-8,-12],[-2,-12],[-2,-24],
      [2,-24],[2,-12],[8,-12],[8,-20],[12,-20],[12,-9]],"#8d9da2","#30474e");
    ctx.strokeStyle="#d4dfdb";ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(-10,-19);ctx.lineTo(-10,-11);ctx.lineTo(0,-11);ctx.lineTo(0,-23);ctx.stroke();
    const sway=Math.sin(time*8)*1.4;
    ctx.strokeStyle="#7c2130";ctx.lineWidth=2.1;ctx.lineCap="round";
    for(let i=-2;i<=2;i++) {
      ctx.beginPath();ctx.moveTo(i*0.5,-24);ctx.quadraticCurveTo(i*1.2+sway,-29,i*1.6+sway*1.6,-32+Math.abs(i));ctx.stroke();
    }
    ctx.strokeStyle="#e2595c";ctx.lineWidth=0.75;
    ctx.beginPath();ctx.moveTo(0,-24);ctx.quadraticCurveTo(sway,-28,sway*1.6,-31);ctx.stroke();
    ctx.restore();
  }

  function createSwordRibbon() {
    return { kind: "sword-shield-edge-trail", life: SWING_TIME + 0.35, drawLayer: "background", segments: [],
      draw({ effect }, ctx) {
        ctx.save();const alpha=ctx.globalAlpha;
        for(const s of effect.segments) {
          const fade=Math.max(0,1-(effect.age-s.born)/0.35)**2;
          ctx.globalAlpha=alpha*fade*0.2;
          polygon(ctx,[[s.a.tipX,s.a.tipY],[s.b.tipX,s.b.tipY],[s.b.edgeX,s.b.edgeY],[s.a.edgeX,s.a.edgeY]],"#bed8dc");
          ctx.globalAlpha=alpha*fade*0.7;ctx.strokeStyle="#e9f4ec";ctx.lineWidth=0.65;
          ctx.beginPath();ctx.moveTo(s.a.tipX,s.a.tipY);ctx.lineTo(s.b.tipX,s.b.tipY);ctx.stroke();
        }
        ctx.restore();
      }
    };
  }
  function createShieldClangWave(ball) {
    return { kind:"sword-shield-clang-wave", combatKind:"zone", lifecycle:"independent",
      life:0.25,x:ball.x,y:ball.y,radius:ball.radius,hitTargets:new Set(),
      update({entity,services},dt) {
        const previous=entity.radius;
        entity.radius=15+30*clamp((entity.age+dt)/entity.life);
        services.forEachContactEnemy(target=>{
          if(entity.hitTargets.has(target.instanceId))return;
          const d=Math.hypot(target.x-entity.x,target.y-entity.y);
          if(d-target.radius>entity.radius+EPS||d+target.radius<previous-EPS)return;
          entity.hitTargets.add(target.instanceId);services.dealDamage(target,1);
        });
      },
      draw({entity},ctx) {
        ctx.save();ctx.globalAlpha*=Math.max(0,1-entity.age/entity.life);
        ctx.strokeStyle="#cbdcdd";ctx.lineWidth=1.5;
        ctx.beginPath();ctx.arc(entity.x,entity.y,entity.radius,0,TAU);ctx.stroke();
        ctx.globalAlpha*=0.35;ctx.lineWidth=0.6;
        ctx.beginPath();ctx.arc(entity.x,entity.y,Math.max(0,entity.radius-3),0,TAU);ctx.stroke();ctx.restore();
      }
    };
  }

  function createSwordShieldClone(entry) {
    return { ...swordShieldDefinition, stats:{...swordShieldDefinition.stats,maxHp:7},
      summonsCountForTeamSurvival:true, wrapVisualCopies:false, collidesWithSummonFamily:true,
      createBehavior(services) { return createBehavior(services,entry); } };
  }
  function createBehavior(services, entry = null) {
    let owner=null, weapon=null, facing=0, sword=null, shieldAngle=0, shieldFlash=0;
    let callIn=CALL_CD, rally=null, returning=0, returnPose=null;
    let swing=null, swordCd=0, ribbon=null, pending=[], swingHits=new Set();
    let entryTime=0, entering=Boolean(entry), called=0, strikes=0, totalSwings=0;

    function anchor(ball) {
      if(weapon) {weapon.x=ball.x;weapon.y=ball.y;}
      const desired=swordPose(ball,facing,swing?swing.elapsed/SWING_TIME:null,rally);
      if(returning>0&&returnPose) {
        const u=ease(1-returning/0.12);
        desired.x=returnPose.x+(desired.x-returnPose.x)*u;
        desired.y=returnPose.y+(desired.y-returnPose.y)*u;
        desired.angle=returnPose.angle+angleDiff(desired.angle,returnPose.angle)*u;
      }
      sword=desired;
      shieldAngle=facing-(rally!==null?HAND_ANGLE*ease(rally/0.5):returning>0?HAND_ANGLE*returning/0.12:0);
    }
    function ensureWeapon(ball) {
      if(weapon&&weapon.entityActive!==false)return;
      weapon=services.spawnCombatEntity({kind:"sword-shield-equipment",combatKind:"skill",
        lifecycle:"owner-bound",attachedToOwner:true,life:Number.MAX_SAFE_INTEGER,
        x:ball.x,y:ball.y,radius:0,drawLayer:"background",
        update({services:combat}) {
          if(!owner)return;anchor(owner);
          const sweeps=pending;pending=[];
          const capabilities=combat.getCapabilities(owner);
          if(!capabilities.canAct||!capabilities.canBodyAttack)return;
          for(const sweep of sweeps) {
            const steps=Math.max(1,Math.ceil(TAU*(swingEase(sweep.to)-swingEase(sweep.from))/0.06));
            let last=swordPose(sweep.start,sweep.facing,sweep.from);
            for(let i=1;i<=steps;i++) {
              const fraction=i/steps;
              const u=swingEase(sweep.from)+(swingEase(sweep.to)-swingEase(sweep.from))*fraction;
              const p=inverseSwingEase(u);
              const timeFraction=(p-sweep.from)/(sweep.to-sweep.from);
              const body={radius:owner.radius,x:sweep.start.x+(owner.x-sweep.start.x)*timeFraction,
                y:sweep.start.y+(owner.y-sweep.start.y)*timeFraction};
              const pose=swordPose(body,sweep.facing,p);
              combat.forEachContactEnemy(target=>{
                if(swingHits.has(target.instanceId))return;
                const tx=Number.isFinite(target.prevX)?target.prevX+(target.x-target.prevX)*timeFraction:target.x;
                const ty=Number.isFinite(target.prevY)?target.prevY+(target.y-target.prevY)*timeFraction:target.y;
                const hit=firstSegmentCircleContact(pose.x,pose.y,pose.tipX,pose.tipY,tx,ty,target.radius+2.5);
                if(hit===null)return;
                swingHits.add(target.instanceId);
                const previousHp=target.hp;
                combat.dealDamage(target,2);
                if(target.hp<previousHp) {
                  const blood=combat.spawnParticleBurst({kind:"sword-shield-slash-blood",
                    x:pose.x+(pose.tipX-pose.x)*hit,y:pose.y+(pose.tipY-pose.y)*hit,
                    count:22,colors:["#b51c36","#ef3c50","#8e1530"],shape:"ellipse",
                    minDiameter:1.8,maxDiameter:4.5,minLength:5,maxLength:10,
                    minWidth:1.5,maxWidth:3.8,minSpeed:65,maxSpeed:190,
                    directionAngle:pose.angle+Math.PI/2,directionSpread:1.8,
                    initialRadius:2,life:0.36,drag:3,gravityY:65,
                    properties:{opacity:{overLife:[{at:0,value:1},{at:0.55,value:0.9},{at:1,value:0}]}}});
                  for(const particle of blood.particles)particle.rotation=Math.atan2(particle.vy,particle.vx);
                }
              });
              if(!ribbon||ribbon.age>=ribbon.life)ribbon=combat.createVisualEffect(createSwordRibbon);
              ribbon.segments.push({a:last,b:pose,born:ribbon.age});last=pose;
            }
          }
        },
        draw(context,ctx) {if(owner&&sword){drawShield(ctx,owner,shieldAngle,shieldFlash);drawSword(ctx,sword);}}
      });
    }
    function setSpeed() {
      const entrySpeed=entry?Math.max(NORMAL_SPEED,ENTRY_SPEED-ENTRY_DECELERATION*entryTime):NORMAL_SPEED;
      const speed=rally!==null?NORMAL_SPEED-(NORMAL_SPEED-RALLY_SPEED)*ease(rally/0.5):entrySpeed;
      const multiplier=speed/NORMAL_SPEED;
      // Reapplying an unchanged multiplier would normalize away bounce momentum.
      if(owner&&Math.abs(owner.speedMultiplierBase-multiplier)>EPS)services.setSpeedMultiplier(multiplier);
    }
    function summon(game) {
      const arena=resolveArenaGeometry(game);
      const boundary=arena.boundaryPoint(["top","right","bottom","left"][Math.floor(Math.random()*4)],
        0.12+Math.random()*0.76,0);
      services.spawnSummon(createSwordShieldClone(boundary),{x:boundary.x,y:boundary.y,
        vx:boundary.normalX*ENTRY_SPEED,vy:boundary.normalY*ENTRY_SPEED});
      called++;
    }
    function clang(ball) {
      strikes++;shieldFlash=0.12;
      services.spawnCombatEntity(createShieldClangWave(ball));
      services.playSound("ability",{cue:"block",intensity:1});
      const hit=point(ball,facing-HAND_ANGLE,ball.radius+8);
      const sparks=services.spawnParticleBurst({kind:"sword-shield-clang-sparks",x:hit.x,y:hit.y,count:22,
        colors:["#fff8df","#ffe4a0","#eeb869"],shape:"rect",
        minDiameter:1.4,maxDiameter:3.6,minLength:20,maxLength:36,minWidth:1,maxWidth:1.8,
        minSpeed:280,maxSpeed:520,initialRadius:1.5,life:0.09,drag:6,
        properties:{opacity:{overLife:[{at:0,value:1},{at:0.3,value:0.95},
          {at:0.48,value:0.5},{at:0.65,value:1},{at:1,value:0}]}}});
      for(const particle of sparks.particles)particle.rotation=Math.atan2(particle.vy,particle.vx);
      services.spawnParticleBurst({kind:"sword-shield-clang-embers",x:hit.x,y:hit.y,count:18,
        colors:["#e8b96f","#f7dba3","#ad8060"],shape:"circle",
        minDiameter:3.5,maxDiameter:7,minSpeed:24,maxSpeed:65,
        initialRadius:3,life:0.5,drag:3,gravityY:10,
        properties:{opacity:{overLife:[{at:0,value:0.85},{at:0.2,value:0.95},
          {at:0.65,value:0.65},{at:1,value:0}]},
          sizeScale:{overLife:[{at:0,value:1},{at:0.5,value:0.95},{at:1,value:0.5}]}}});
    }
    function endAttack() {
      pending=[];swing=null;rally=null;returning=0;ribbon=null;swingHits.clear();
      services.setSpeedMultiplier(1);
    }
    return {
      onSpawn({ball}) {
        owner=ball;
        if(entry) {
          // Match rolling-log entry: start straddling the boundary, then cross
          // inward normally, without a clamp or wrap teleport into the arena.
          ball.x=ball.prevX=entry.x;ball.y=ball.prevY=entry.y;
          facing=Math.atan2(entry.normalY,entry.normalX);setSpeed();
        }
        const target=services.getOpponent();if(target)facing=Math.atan2(target.y-ball.y,target.x-ball.x);
        ensureWeapon(ball);anchor(ball);
      },
      update({ball,game},dt) {
        owner=ball;ensureWeapon(ball);
        if(!services.getCapabilities(ball).canBodyAttack){pending=[];anchor(ball);return;}
        entryTime+=dt;shieldFlash=Math.max(0,shieldFlash-dt);
        swordCd=Math.max(0,swordCd-dt);callIn=Math.max(0,callIn-dt);
        const target=services.getOpponent();
        if(target&&swing===null)facing=Math.atan2(target.y-ball.y,target.x-ball.x);
        if(returning>0)returning=Math.max(0,returning-dt);
        if(rally!==null) {
          const before=rally;rally=Math.min(1,rally+dt);
          for(const beat of [0.5,0.75,1])if(before<beat-EPS&&rally>=beat-EPS)clang(ball);
          if(rally>=1-EPS) {
            summon(game);
            returnPose=swordPose(ball,facing,null,1);returning=0.12;rally=null;
          }
        } else if(callIn<=EPS) {
          if(swing)swordCd=SWORD_CD;
          swing=null;rally=0;callIn=CALL_CD;ribbon=null;
        } else if(swing) {
          const before=swing.elapsed; swing.elapsed=Math.min(SWING_TIME,swing.elapsed+dt);
          pending.push({from:before/SWING_TIME,to:swing.elapsed/SWING_TIME,facing:swing.facing,
            // Behavior runs before movement: x/y are this step's starting pose;
            // prevX/prevY still belong to the preceding step and break the ribbon.
            start:{x:ball.x,y:ball.y,radius:ball.radius}});
          if(swing.elapsed>=SWING_TIME-EPS){swing=null;swordCd=SWORD_CD;}
        } else if(returning<=0&&swordCd<=EPS) {
          let near=null;
          services.forEachContactEnemy(enemy=>{
            if(!near&&Math.hypot(enemy.x-ball.x,enemy.y-ball.y)<=ball.radius+SWORD_LENGTH+enemy.radius)near=enemy;
          });
          if(near) {
            facing=Math.atan2(near.y-ball.y,near.x-ball.x);
            swing={elapsed:0,facing};swingHits=new Set();ribbon=null;totalSwings++;
            services.playSound("ability",{cue:"slash"});
          }
        }
        setSpeed();anchor(ball);
      },
      afterUpdateStep({ball,game}) {
        if(entering&&resolveArenaGeometry(game).contains(ball.x,ball.y,ball.radius))entering=false;
        anchor(ball);
      },
      updateWhilePaused({ball}) {owner=ball;pending=[];anchor(ball);},
      afterUpdateStepWhilePaused({ball}) {anchor(ball);},
      getWallMode({ball}) {
        return entering&&entry&&ball.vx*entry.normalX+ball.vy*entry.normalY>=0?"wrap":"bounce";
      },
      getNextTransitionIn() {
        if(rally!==null) {for(const beat of [0.5,0.75,1])if(beat-rally>EPS)return beat-rally;}
        if(swing)return Math.max(EPS,Math.min(SWING_TIME-swing.elapsed,callIn>EPS?callIn:Infinity));
        const times=[callIn,swordCd,returning].filter(t=>t>EPS);
        if(entry&&entryTime<ENTRY_TIME-EPS)times.push(ENTRY_TIME-entryTime);
        return times.length?Math.min(...times):undefined;
      },
      onBeforeDamage({ball},event) {
        if(!event||event.amount<=0||["dot","self","environment"].includes(event.kind))return;
        const actor=event.actor;if(!actor)return;
        let dx=actor.x-ball.x,dy=actor.y-ball.y;
        if(event.kind==="projectile"&&Math.hypot(actor.vx,actor.vy)>EPS){dx=-actor.vx;dy=-actor.vy;}
        if(!Number.isFinite(dx)||!Number.isFinite(dy)||Math.hypot(dx,dy)<EPS)return;
        if(Math.abs(angleDiff(Math.atan2(dy,dx),shieldAngle))<=Math.PI/4+EPS) {
          shieldFlash=0.1;return applyDamageReduction(event,0.4);
        }
      },
      onAttackTransfer({ball}) {
        owner=ball;pending=[];ribbon=null;swingHits.clear();returnPose=null;returning=0;
        const target=services.getOpponent();if(target)facing=Math.atan2(target.y-ball.y,target.x-ball.x);
        if(swing)swing.facing=facing;
        entering=false;setSpeed();anchor(ball);
      },
      onBorrowEnd(){endAttack();if(weapon)weapon.entityActive=false;weapon=null;},
      onDeath(){endAttack();},onAbilitySealed(){endAttack();},
      onBattleDispose(){endAttack();},
      drawAfter({ball,game},ctx){drawHelmet(ctx,ball,game.time);},
      getSwordShieldState(){return {facing,shieldAngle,sword,callIn,rally,returning,swordCd,
        swing:swing?{...swing}:null,entryTime,entering,called,strikes,totalSwings};}
    };
  }
  const swordShieldDefinition={
    id:"swordShield",name:"刀盾",englishName:"Sword and Shield",color:"#6b8b8c",
    description:"正面90°铸铁盾减伤40% / 长35铁剑0.25秒抡圆，仅挥砍时接触伤害2，收招CD0.3秒 / 每5.6秒列阵敲盾三次，半径45声波伤害1，第三次敲击完成后召唤可继续增援的7血刀盾",
    stats:{radius:15,speed:NORMAL_SPEED,maxHp:100},rosterType:"normal",rionCycleDuration:CALL_CD+1.4,
    createBehavior
  };
  registerBall(swordShieldDefinition);
  return {swordShieldDefinition,createSwordShieldClone,createShieldClangWave,swordShieldPose:swordPose,
    swordShieldSwingEase:swingEase};
});
