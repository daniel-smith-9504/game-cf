// Single numeric source for local damage. See python toy/impact_tuning.py list.
// Keep the object strict JSON. No executable rules, mode detection or target/weapon pairs.
window.EmberwakeImpactTuning=(()=>{
  'use strict';
  const values={
    "weapon": {
      "shot": 1, "ricochet": 1, "machine": 1, "explosive": 1, "torpedo": 1,
      "ram": 1, "bowBlade": 1, "teeth": 1, "chain": 1, "wire": 1, "saw": 1, "flame": 0.75,
      "dorsal": 1, "harpoon": 1, "mine": 1, "flail": 1
    },
    "shipWeapon": {
      "shot": 1, "ricochet": 1, "machine": 1, "explosive": 1, "torpedo": 1,
      "ram": 1, "bowBlade": 1, "teeth": 1, "chain": 1, "wire": 1, "saw": 3.2, "flame": 1,
      "dorsal": 1, "harpoon": 1, "mine": 1, "flail": 1
    },
    "shipWear": {"saw": 0.22, "chain": 1, "dorsal": 1},
    "tissueWear": {"chain": 1, "dorsal": 1},
    "saw": {
      "tissueWear": 1, "edgeMuscle": 9, "edgeShell": 6, "edgeWearLoss": 0.6,
      "edgeSpeed": 0.12, "edgeSpeedCap": 3, "deepWear": 0.023, "scaledBites": 48
    },
    "drive": {
      "standing": 17, "speed": 0.5, "maxLoad": 29, "relative": 0.45,
      "relativeCap": 5, "wearLoss": 0.42, "sprint": 6.2, "sprintCap": 65, "period": 0.22
    },
    "wood": {
      "sawWear": 0.014, "chainWear": 0.0012, "chainGain": 1.3, "plateGauge": 1,
      "partitionStrength": 1, "wallCost": 3, "heatPlateRate": 1.8, "heatPartRate": 0.635,
      "heatLimit": 0.84, "heatLossRate": 0.98, "incidence": 0.52, "angleGain": 0.48,
      "contactDrag": 1, "edgeResistance": 8, "wireTravel": 0.055, "crushResistance": 16
    },
    "steel": {
      "sawWear": 0.055, "chainWear": 0.0035, "chainGain": 1.5, "plateGauge": 3,
      "partitionStrength": 1.65, "wallCost": 14, "heatPlateRate": 0.36, "heatPartRate": 0.25,
      "heatLimit": 0.76, "heatLossRate": 0.58, "hotLoss": 0.24, "incidence": 0.32, "angleGain": 0.68,
      "contactDrag": 1.45, "edgeResistance": 22, "wireTravel": 0.12, "crushResistance": 22
    },
    "muscle": {
      "sawWear": 0.011111111111111112, "hardness": 1, "wear": 2.2, "glance": 0.65,
      "blast": 1.15, "waterShock": 1.14, "hot": 2.45, "conduction": 0.85, "cutResistance": 1
    },
    "shell": {
      "sawWear": 0.025, "hardness": 1.75, "wear": 1.4, "glance": 0.42,
      "blast": 1.15, "waterShock": 1.14, "hot": 1.35, "conduction": 1, "cutResistance": 1
    },
    "membrane": {
      "hardness": 1, "wear": 2.2, "glance": 0.65, "blast": 0.91, "waterShock": 0.8,
      "hot": 1.8, "conduction": 1.3, "exposed": 1.6, "charLoss": 1, "smallBore": 0.71, "cutResistance": 1
    },
    "tissue": {
      "machineInside": 1.6, "glanceAngle": 0.32, "feedLimit": 4,
      "brittleSoftening": 0.32, "brittleLimit": 0.24, "baked": 0.2, "brittle": 0.08,
      "blastTransfer": 0.68, "ramTransfer": 0.58, "crackStart": 0.45, "crackTransfer": 0.8
    },
    "volume": {
      "heart": 1.52, "core": 1.85, "muscle": 1.26, "tool": 1,
      "shock": 0.115, "toolTransfer": 1.05, "blastTransfer": 0.82, "shotTransfer": 0.68
    },
    "whale": {
      "chestRate": 2.20, "secondJet": 0.7, "furtherJet": 0.6, "scorch": 18, "open": 42, "deep": 84,
      "heartLoss": 0.46, "heartSpan": 0.46, "brainLoss": 0.52, "cordLeft": 0.16, "driveLeft": 0.2, "band": 3,
      "muscleLoss": 0.9, "sectionLoss": 0.94, "neighborLoss": 0.8, "finStress": 1.54,
      "shellDefence": 3, "shellSurface": 0.5, "grooveStart": 0.12, "grooveFull": 1.55
    },
    "octopus": {
      "whipDamage": 0.55, "whipImpulse": 0.48,
      "defence": 1, "endlessDefence": 2.05, "legacyDefence": 2.9, "escalation": 1.15,
      "arm": 1850, "endlessArm": 3000, "legacyArm": 3550, "armTransfer": 0.55,
      "sector": 6000, "sense": 1800, "lensTransfer": 2,
      "armBreak": 0.62, "tipLoss": 0.27, "blind": 0.3, "failedSectors": 4
    },
    "shrimp": {
      "durability": 3.5, "shell": 33, "bake": 0.015, "feed": 0.85, "wedge": 1.25,
      "arm": 75, "gill": 85, "eye": 28, "crown": 52, "jaw": 64, "fan": 42, "heart": 48,
      "mantle": 250, "tail": 64, "armShock": 0.22, "headShock": 0.19, "abdomenShock": 0.16,
      "trunkBreath": 0.65, "headBreath": 0.25
    },
    "crab": {
      "defence": 1, "core": 198, "gill": 138, "tip": 97, "arm": 164, "shoulder": 124, "guard": 94,
      "gillMax": 0.30, "partMax": 0.55, "tipChip": 46, "trunkLoss": 0.24,
      "shell": { "capacity": 68, "hits": 2, "maxBite": 53, "bake": 0.018 }
    }
  };
  function freeze(node){
    for(const v of Object.values(node))if(typeof v==='object')freeze(v);
    return Object.freeze(node);
  }
  return freeze(values);
})();
