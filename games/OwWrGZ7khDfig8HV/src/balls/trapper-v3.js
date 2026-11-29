(function initializeTrapperV3(root, factory) {
  const api = factory(typeof module === "object" && module.exports
    ? { ...require("../core/ball-registry.js"), ...require("../core/arena-geometry.js"), ...require("../core/knockback.js"), ...require("../core/particle-burst.js") } : root.BallBattle);
  if (typeof module === "object" && module.exports) module.exports = api;
  root.BallBattle = Object.assign(root.BallBattle || {}, api);
})(globalThis, function createTrapperV3Plugin({ registerBall, resolveArenaGeometry, createKnockbackEffect, createParticleBurst }) {
  const TAU = Math.PI * 2, GAP_HALF = Math.PI / 6, HALF_WIDTH = 1.5, EPS = 1e-8;
  const TRAPPER_V3_RULES = Object.freeze({ cooldown: 4.2, initialRate: 1 / 4.2, acceleration: 0.01, maxRate: 1, arcDegrees: 300,
    minShrinkSpeed: 48, maxShrinkSpeed: 72, minRotationPeriod: 4, maxRotationPeriod: 7,
    contactDamage: 3, collapseDamage: 1, knockbackDuration: 0.2, knockbackMultiplier: 2.3 });
  function angleDifference(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
  function outerRadius(arena, point) {
    if (arena.shape === "circle") return Math.hypot(point.x - arena.centerX, point.y - arena.centerY) + arena.width / 2 + 10;
    return Math.max(...[[arena.left, arena.top], [arena.right, arena.top],
      [arena.right, arena.bottom], [arena.left, arena.bottom]].map(([x, y]) => Math.hypot(x - point.x, y - point.y))) + 10;
  }
  function ringContact(ring, ball, extra = 0) {
    const dx = ball.x - ring.x, dy = ball.y - ring.y, distance = Math.hypot(dx, dy);
    const angle = distance > EPS ? Math.atan2(dy, dx) : ring.gapAngle + Math.PI;
    const delta = angleDifference(angle, ring.gapAngle), inGap = Math.abs(delta) < GAP_HALF;
    const nearestAngle = inGap ? ring.gapAngle + (delta < 0 ? -GAP_HALF : GAP_HALF) : angle;
    const x = ring.x + Math.cos(nearestAngle) * ring.radius, y = ring.y + Math.sin(nearestAngle) * ring.radius;
    const separation = Math.hypot(ball.x - x, ball.y - y);
    if (separation > ball.radius + HALF_WIDTH + extra) return null;
    return { x, y, distance, radialX: Math.cos(angle), radialY: Math.sin(angle), endpoint: inGap,
      nx: separation > EPS ? (ball.x - x) / separation : -Math.cos(angle),
      ny: separation > EPS ? (ball.y - y) / separation : -Math.sin(angle), separation };
  }
  function collapseBurst(services, ball) {
    services.createVisualEffect(({x,y,radius,random})=>{
      const burst=createParticleBurst({kind:"trapper-v3-collapse",x,y,random,
        initialRadius:0,count:28,shape:"rect",colors:["#ff284d","#d40e32","#ff6176","#ff9aab"],
        minDiameter:0.7,maxDiameter:2.5,minLength:1.2,maxLength:4.5,minWidth:0.5,maxWidth:1.5,
        minSpeed:28,maxSpeed:120,minRotationSpeed:4,maxRotationSpeed:17,drag:3.1,life:0.55,
        opacityOverLife:[{at:0,value:1},{at:0.2,value:0.95},{at:1,value:0}]});
      burst.particles.forEach((particle,i)=>{
        // Jitter individual rim positions, not paired emitters with identical
        // minimum/maximum sizes and speeds. Keep all randomness visual-only.
        const angle=(i+random())*TAU/burst.particles.length;
        const heading=angle+(random()-0.5)*1.3;
        particle.x=x+Math.cos(angle)*radius;particle.y=y+Math.sin(angle)*radius;
        particle.vx=Math.cos(heading)*particle.speed;particle.vy=Math.sin(heading)*particle.speed;
        particle.rotationSpeed*=random()<0.5?-1:1;
      });
      return burst;
    },{x:ball.x,y:ball.y,radius:ball.radius});
  }
  function contactBurst(services,hit) {
    services.spawnParticleBurst({kind:"trapper-v3-contact",x:hit.x,y:hit.y,
      initialRadius:0,count:14,shape:"rect",colors:["#ff284d","#ff6176","#cf1235","#ffb4c1"],
      directionAngle:Math.atan2(hit.ny,hit.nx),directionSpread:Math.PI*1.6,
      minDiameter:0.6,maxDiameter:2,minLength:1,maxLength:3.5,minWidth:0.4,maxWidth:1.2,
      minSpeed:35,maxSpeed:115,minRotationSpeed:3,maxRotationSpeed:14,drag:4,life:0.32});
  }
  function createTrapperV3Ring(target, game, options = {}) {
    const arena = resolveArenaGeometry(game), radius = outerRadius(arena, target);
    return { kind: "trapper-v3-ring", combatKind: "trap", trap: true,
      x: target.x, y: target.y, radius, initialRadius: radius, targetId: target.instanceId,
      finalRadius: 0, gapAngle: options.gapAngle == null ? Math.random() * TAU : options.gapAngle,
      phase: options.phase == null ? Math.random() * TAU : options.phase,
      spin: options.spin == null ? (Math.random() < 0.5 ? -1 : 1) : options.spin,
      elapsed: 0, contacts: new Set(), life: radius / TRAPPER_V3_RULES.minShrinkSpeed + 1,
      update({ entity: ring, services, game }, dt) {
        const arena = resolveArenaGeometry(game);
        const oldRadius = ring.radius, oldGap = ring.gapAngle;
        // Only bodies still inside can stop contraction. An empty ring closes
        // all the way to zero; live radii also cover growth and other targets.
        ring.finalRadius = 0;
        services.forEachContactEnemy(ball => {
          if (services.getContactProfile(ball).solid && Math.hypot(ball.x-ring.x,ball.y-ring.y)<oldRadius) {
            ring.finalRadius = Math.max(ring.finalRadius, Math.min(oldRadius, ball.radius));
          }
        });
        const midpoint = ring.elapsed + dt / 2;
        ring.shrinkSpeed = TRAPPER_V3_RULES.minShrinkSpeed +
          (TRAPPER_V3_RULES.maxShrinkSpeed-TRAPPER_V3_RULES.minShrinkSpeed) *
          (1+Math.sin(midpoint * 1.2 + ring.phase))/2;
        ring.rotationPeriod = 5.5 + 1.5 * Math.sin(midpoint * 0.85 + ring.phase + 1.1);
        ring.radius = Math.max(ring.finalRadius, oldRadius - ring.shrinkSpeed * dt);
        ring.gapAngle += ring.spin * TAU / ring.rotationPeriod * dt;
        ring.elapsed += dt;
        const touching = new Set();
        services.forEachContactEnemy(ball => {
          if (!services.getContactProfile(ball).solid) return;
          const dx = ball.x-ring.x,dy = ball.y-ring.y,d = Math.hypot(dx,dy);
          const previousX = ball.prevX == null ? ball.x : ball.prevX;
          const previousY = ball.prevY == null ? ball.y : ball.prevY;
          const previousDistance = Math.hypot(previousX-ring.x,previousY-ring.y);
          const inside = previousDistance < oldRadius;
          let hit = ringContact(ring,ball);
          // Catch a fast crossing of the closed circumference, but never bridge
          // the real 60-degree opening. Endpoint caps are handled by ringContact.
          const crossed = inside ? d >= ring.radius : d <= ring.radius;
          if (!hit && crossed) {
            const angle = Math.atan2(dy,dx);
            if (Math.abs(angleDifference(angle,ring.gapAngle)) >= GAP_HALF &&
                Math.abs(angleDifference(angle,oldGap)) >= GAP_HALF) {
              const ux = d > EPS ? dx/d : 1, uy = d > EPS ? dy/d : 0;
              hit = {x:ring.x+ux*ring.radius,y:ring.y+uy*ring.radius,distance:d,
                radialX:ux,radialY:uy,nx:inside?-ux:ux,ny:inside?-uy:uy,endpoint:false,separation:0};
            }
          }
          if (!hit) {
            if(ring.contacts.has(ball.instanceId)&&ringContact(ring,ball,1))touching.add(ball.instanceId);
            services.notifyEntityContact(ball,ring,{overlapping:false});return;
          }
          touching.add(ball.instanceId);
          if(!services.isMovementLocked(ball)) {
            let x,y,nx,ny;
            if(hit.endpoint) {
              nx=hit.nx;ny=hit.ny;
              x=hit.x+nx*(ball.radius+HALF_WIDTH);y=hit.y+ny*(ball.radius+HALF_WIDTH);
            } else {
              nx=inside?-hit.radialX:hit.radialX;ny=inside?-hit.radialY:hit.radialY;
              const radial=inside?Math.max(0,ring.radius-ball.radius-HALF_WIDTH):ring.radius+ball.radius+HALF_WIDTH;
              x=ring.x+hit.radialX*radial;y=ring.y+hit.radialY*radial;
            }
            const point=arena.clampPoint(x,y,ball.radius);ball.x=point.x;ball.y=point.y;
            const incoming=ball.vx*nx+ball.vy*ny;
            if(incoming<0) {
              ball.vx-=2*incoming*nx;ball.vy-=2*incoming*ny;
              ball.storedVx=ball.vx;ball.storedVy=ball.vy;
            }
          }
          if(!ring.contacts.has(ball.instanceId)) {
            contactBurst(services,hit);
            services.dealDamage(ball,TRAPPER_V3_RULES.contactDamage);
            services.applyEffect(ball,createKnockbackEffect({
              id:`trapper-v3-kick-${ring.instanceId}`,duration:TRAPPER_V3_RULES.knockbackDuration,
              speedMultiplier:TRAPPER_V3_RULES.knockbackMultiplier,
              directionX:hit.endpoint?hit.nx:(inside?-hit.radialX:hit.radialX),
              directionY:hit.endpoint?hit.ny:(inside?-hit.radialY:hit.radialY)
            }));
          }
          services.notifyEntityContact(ball,ring);
        });
        ring.contacts=touching;
        if(ring.radius<=ring.finalRadius+EPS) {
          let collapsed=false;
          services.forEachContactEnemy(ball=>{
            if(services.getContactProfile(ball).solid &&
                Math.hypot(ball.x-ring.x,ball.y-ring.y)+ball.radius<=Math.max(ring.radius,ball.radius)+HALF_WIDTH+EPS) {
              services.dealDamage(ball,TRAPPER_V3_RULES.collapseDamage);collapseBurst(services,ball);collapsed=true;
            }
          });
          if(collapsed||ring.radius<=EPS){ring.entityActive=false;ring.life=0;}
        }
      },
      draw({ entity: ring },ctx) {
        ctx.save();ctx.lineCap="round";
        const start=ring.gapAngle+GAP_HALF,end=ring.gapAngle+TAU-GAP_HALF;
        ctx.strokeStyle="rgba(255,36,72,0.14)";ctx.lineWidth=8;
        ctx.beginPath();ctx.arc(ring.x,ring.y,ring.radius,start,end);ctx.stroke();
        ctx.strokeStyle="#ff284d";ctx.lineWidth=3;ctx.stroke();
        ctx.strokeStyle="#ffb4c1";ctx.lineWidth=0.7;ctx.stroke();
        for(const a of [start,end]) {
          ctx.fillStyle="#ff7791";ctx.beginPath();ctx.arc(ring.x+Math.cos(a)*ring.radius,ring.y+Math.sin(a)*ring.radius,2,0,TAU);ctx.fill();
        }
        ctx.restore();
      } };
  }
  const trapperV3Definition={ id:"trapperV3",name:"陷阱师V3",englishName:"Trapper V3",color:"#ef83b4",rosterType:"normal",
    description:"初始攻速1/4.2Hz，每秒增加0.01Hz，上限1Hz，以敌方当前坐标为中心从场外收拢300°红环 / 缺口可逃脱，空环缩至0消失 / 收缩48–72，旋转周期4–7秒平滑波动 / 碰撞伤害3并造成0.2秒2.3倍速击退，收拢至本体大小时困住者额外受到1点爆散伤害",
    stats:{radius:15,speed:150,maxHp:100},rionCycleDuration:4.2,
    createBehavior(services) {
      let rate=TRAPPER_V3_RULES.initialRate;
      let phase=0;
      return {
        update({game},dt) {
          // Integrate frequency on the action clock, including the exact cap.
          const ramp=Math.min(dt,(TRAPPER_V3_RULES.maxRate-rate)/TRAPPER_V3_RULES.acceleration);
          phase+=rate*ramp+TRAPPER_V3_RULES.acceleration*ramp*ramp/2+TRAPPER_V3_RULES.maxRate*(dt-ramp);
          rate=Math.min(TRAPPER_V3_RULES.maxRate,rate+TRAPPER_V3_RULES.acceleration*ramp);
          while(phase>=1-EPS) {
            phase=Math.max(0,phase-1);
            const target=services.getOpponent();
            if(target)services.spawnCombatEntity(createTrapperV3Ring(target,game));
          }
        },
        getNextTransitionIn(){
          const remaining=Math.max(EPS,1-phase);
          const ramp=(TRAPPER_V3_RULES.maxRate-rate)/TRAPPER_V3_RULES.acceleration;
          const rampShots=rate*ramp+TRAPPER_V3_RULES.acceleration*ramp*ramp/2;
          return remaining<=rampShots
            ? 2*remaining/(Math.sqrt(rate*rate+2*TRAPPER_V3_RULES.acceleration*remaining)+rate)
            : ramp+(remaining-rampShots)/TRAPPER_V3_RULES.maxRate;
        }
      };
    } };
  registerBall(trapperV3Definition);
  return {trapperV3Definition,createTrapperV3Ring,trapperV3RingContact:ringContact,TRAPPER_V3_RULES};
});
