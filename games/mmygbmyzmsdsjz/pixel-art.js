'use strict';

function pixelSurface(width, height, paint) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const brush = surface.getContext('2d');
  paint((x, y, w, h, color) => {
    brush.fillStyle = color;
    brush.fillRect(x, y, w, h);
  });
  return surface;
}

function pixelRows(rows, colors) {
  return pixelSurface(Math.max(...rows.map(row => row.length)), rows.length, fill => {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (colors[row[x]]) fill(x, y, 1, 1, colors[row[x]]);
      }
    });
  });
}

const operatorRows = [
  '......ooooo......',
  '....oohhllhoo....',
  '...ohhhlllhlho...',
  '...ohllhhhhhho...',
  '...ohhhostthho...',
  '...ooohsssshoo...',
  '....ohossshoo....',
  '..ooohvvvvhooo...',
  '.ooaavpppvaaoo...',
  '.ohavpvcvpvaaho..',
  '.ohavpvpppvaaho..',
  '.oaavvcvcvvaaho..',
  '..oohhhhhhaoo....',
  '...ovhhvvvvo.....',
  '...ovvoovvho.....',
  '...ohhoohhho.....',
  '...oooo.oooo.....',
];

const unitSprites = [
  { o:'#161c19', h:'#34433a', l:'#6e9070', s:'#65786b', t:'#b1efd0', v:'#748375', a:'#495d4e', p:'#9aa891', c:'#b6f390' },
  { o:'#211917', h:'#58423a', l:'#9c7761', s:'#564746', t:'#e8ab7e', v:'#776353', a:'#67483d', p:'#bb845e', c:'#ff775f' },
  { o:'#211a17', h:'#594635', l:'#ae966a', s:'#725e57', t:'#ffd99a', v:'#90764d', a:'#706047', p:'#c3a25c', c:'#ff9672' },
  { o:'#33211e', h:'#986757', l:'#ffce99', s:'#a66156', t:'#fff3b6', v:'#bf8674', a:'#9a5348', p:'#ffd29c', c:'#fceabc' },
  { o:'#2c2018', h:'#745132', l:'#dba569', s:'#78563e', t:'#fff0bb', v:'#926044', a:'#8e603a', p:'#efa66a', c:'#ffc47c' },
  { o:'#222126', h:'#554d5d', l:'#a68c9a', s:'#69606d', t:'#ffd3c1', v:'#776376', a:'#674d60', p:'#b588aa', c:'#ed8da3' },
].map(colors => pixelRows(operatorRows, colors));

const bossRows = [
  '..........ooooooo.........',
  '........oohhlllhoo........',
  '.......ohhllllllhho.......',
  '.......ohhhvvvvhhho.......',
  '.......ohvmtmtmmvho.......',
  '.......ohhmmmmmhhoo.......',
  '.......oahhmmhhhao........',
  '..oooooahhvvvvvhhaooooo...',
  '.oaaaalsvvpvvvvpvslvaalo..',
  '.ohhallspppllllppsllahho..',
  '.ohllhosvvtvtvtvvsohllho..',
  '.ovvvhosvvpvpvpvvsohvvvo..',
  '.ovlavoshvvcvcvvhsohvvvo..',
  '.ohhaoshvxxxxxxvhsoavhho..',
  '.ohhoooshvpxxpvhhsooohho..',
  '.ohvvvoohvvvvpvhhoovvhho..',
  '..ovvho.ohhhahhho.ohvho...',
  '...ooo..oaaahaaao..ooo....',
  '.......oaaavavaaao........',
  '.......oavvvoavvvo........',
  '.......ohvvvovvvho........',
  '.......ohvpo.ohpho........',
  '......oahvo..ohvaho.......',
  '......oohvo..ohvhoo.......',
  '......ooooo..oooooo.......',
];

const heavySprites = [
  {o:'#141b1c',h:'#3b4345',l:'#91978e',v:'#666d67',m:'#34434a',t:'#fada96',a:'#5a5e54',s:'#252b2b',p:'#bdac7e',c:'#f39758',x:'#a66b42'},
  {o:'#291d1b',h:'#785849',l:'#ffd49b',v:'#a47b62',m:'#634a44',t:'#fff0a8',a:'#92624f',s:'#553937',p:'#efd59d',c:'#ff8b66',x:'#d08b67'},
  {o:'#151917',h:'#373c35',l:'#6b7162',v:'#55594e',m:'#32352f',t:'#66716a',a:'#484b41',s:'#262b27',p:'#74745f',c:'#686e60',x:'#5c5e53'},
].map(colors => pixelRows(bossRows, colors));

const gunSprites = [
  // Short slide, compact folded stock, carbine, box-fed gun, and belt-fed gun.
  [[9,4,13,4],[10,7,4,7],[18,6,5,2],[20,4,2,1]],
  [[4,5,8,3],[10,4,13,5],[22,5,5,3],[11,8,4,5],[17,8,4,8],[5,8,4,2]],
  [[2,6,8,4],[8,5,15,5],[22,6,9,2],[13,9,4,5],[17,9,4,6],[12,3,6,2],[10,4,12,1]],
  [[1,6,9,4],[8,5,16,6],[22,6,9,2],[15,10,8,5],[11,10,3,5],[15,3,6,2],[22,8,4,3],[27,3,2,3]],
  [[1,5,9,5],[8,4,16,7],[23,5,8,3],[15,10,9,5],[11,10,3,5],[13,2,8,2],[21,11,5,2],[27,8,2,4]],
].map((parts, index) => {
  const skins = [
    ['#b1b7aa','#6a796d','#938d71'],
    ['#83a982','#58794d','#a1be89'],
    ['#bdc6c0','#718488','#9eabaa'],
    ['#d2bd91','#967e55','#edcf91'],
    ['#ad8b7f','#594946','#e87354'],
  ];
  const [light, main, detail] = skins[index];
  return pixelSurface(34, 17, fill => {
    for (const [x,y,w,h] of parts) fill(x - 1,y - 1,w + 2,h + 2,'#131917');
    for (const [i,[x,y,w,h]] of parts.entries()) {
      fill(x,y,w,h,i % 3 ? main : '#49524b');
      fill(x,y,w,1,i % 3 ? light : '#8d9889');
    }
    const line = [10,12,13,12,11][index];
    fill(line,6,5,1,detail);
    fill(line + 3,7,2,1,detail);
    if (index >= 3) {
      for (let x = 16; x < 23; x += 2) fill(x,11,1,3,'#c9a466');
    }
  });
});

const lootSprites = [
  pixelRows([
    '................','.....hhhhhh.....','....hllllllh....','...hllooolllh...',
    '..hllllllllllh..','.hbllllllllllbh.','.hbbbbbbbbbbbbh.','..hssssssssssh..',
    '...hhhhhhhhhh...',
  ], {h:'#7e4d2c',l:'#ffc978',o:'#fff2a2',b:'#db9953',s:'#ab623a'}),
  pixelRows([
    '.....hhh......','....hlll......','...hlllb......','..hbbbbbbhh...',
    '.hloobbbbbbho.','.hlsbbmmmbbho.','.hlsbmmgomsho.','.hlsbmmgomsho.',
    '.hlsbbmmmbsho.','.hsbbbbbbbsho.','..hhhhhhhhho..','...oooooooo...',
  ], {h:'#b9a397',l:'#eee0bd',b:'#62666a',m:'#393c45',g:'#fc795b',s:'#44494f',o:'#2c2c2a'}),
  pixelRows([
    '.....hhhh.....','...hhtttthh...','..httllttmhh..','.httlltttmmmh.',
    'htllltmmmmmmmh','.hllllmbbbmmh.','..hllmbbmmmh..','...hlbbmmmh...',
    '....hbmmbh....','.....hbbh.....','......hh......',
  ], {h:'#2d6474',l:'#c6ffec',t:'#68e1e4',m:'#30a9cd',b:'#477abc'}),
  pixelRows([
    '........hllhh.','......hllbbh..','.hh...hlshh...','hlbh.hlh......',
    '.hllhllh......','..hlllbhlh....','..hllbblbh....','...hllbbh.....',
    '....hllh......','.....hh.......','...hhhhhh.....','...hbbbbh.....',
    '..hhhhhhhh....',
  ], {h:'#7b4c2f',l:'#ffd387',b:'#d58d48',s:'#fff3be'}),
  pixelRows([
    '...hhh........','..hlll.hh.....','..hlbhhllh....','.hhsssssshh...',
    '.hlbbbbbblh...','hlbgggggblhh..','hlbgtgtgblhbh.','hlbgtgtgblhbh.',
    'hlbgggggbbhbh.','hlbbbbbblbhbh.','.hssssssshhh..','..hhhhhhhhh...',
  ], {h:'#263233',l:'#969884',b:'#555950',s:'#b0bba7',g:'#315c58',t:'#95f5d4'}),
  pixelRows([
    '....hhhhhh....','...hllllllh...','..hllsllsllh..','..hbmmgmmmbh..',
    '.hbmtgtgtmbbh.','.hbgtgtgtgbbh.','.hbgtltgtgbbh.','.hbgtgtgtgbbh.',
    '.hbmgggggmbbh.','..hbmmgmmbbh..','..hslsslslbh..','...hhhhhhhh...',
  ], {h:'#3e3238',l:'#e1b9a8',b:'#9a665b',m:'#62464e',s:'#f28261',g:'#ea6854',t:'#ffd795'}),
  pixelRows([
    '...hhhhhhhh...','..hllllllllh..','.hlsllssllslh.','hlsssssssssslh',
    'hbbllbbllbbbhh','hbslsbbslsbbhh','hbbllbbllbbbhh','hssssssssssssh',
    '.hhhhhhhhhhhh.',
  ], {h:'#4e3628',l:'#ffd590',s:'#c88949',b:'#8c6037'}),
  pixelRows([
    '....hhhhhhh...','...hlllllllh..','..hlbbbblblh..','..hbbttbblhb..',
    '..hbtlltbmhb..','..hbtlltbmhb..','..hbbttbbmhb..','..hmmmmmmlhb..',
    '...hhhhhhhh...','.hsssssssssh..','.hhhhhhhhhhh..',
  ], {h:'#293841',l:'#c2d7d7',b:'#647884',t:'#79e6da',m:'#445963',s:'#97b9ba'}),
  pixelRows([
    '....hhhhhh....','..hhllllllhh..','.hlsssssssslh.','hlssbbbbbssslh',
    'hlsbbmmmmbsslh','hlsbmmttmbsslh','hlsbmtttmbsslh','hlsbbmmmmbsslh',
    '.hlsssssssslh.','..hhllllllhh..','....hhhhhh....',
  ], {h:'#3a2422',l:'#f7a386',s:'#b65046',b:'#8c3c3b',m:'#543339',t:'#ffe0a8'}),
  pixelRows([
    '.......h......','.....hloh.....','....hlttbh....','...hltttbbh...',
    '..hltttbbbbh..','.hltttmbbbbbh.','hlttmmmmbbbbbh','.hlttmmmbbbbh.',
    '..hllmmmbbbh..','...hlmmbbbh...','....hlmbbh....','.....hlbh.....','......hh......',
  ], {h:'#364657',l:'#e8fff0',o:'#fffdeb',t:'#9fe1d7',m:'#759cba',b:'#5e60a1'}),
  pixelRows([
    '...hhhhhhhhh..','..hlbbbbbbblh.','.hlbssssssmblh','hlbsmtmttmsblh',
    'hlbsmmmmmmsblh','hlbssssssssblh','hbllllllllbbbh','hbbhbbbbbhbbbh',
    '.hhhhhhhhhhhh.',
  ], {h:'#2c2b32',l:'#899195',b:'#535f67',s:'#3d4d56',m:'#1c2d36',t:'#a9b9fb'}),
  pixelRows([
    '.....hhhh.....','...hhllllhh...','..hlsssssslh..','.hlssbbtbsslh.',
    'hlssbbtbbbsslh','hlssbtmtbbsslh','hlssbbtbbbsslh','.hlssbtbsslh..',
    '..hlsssssslh..','...hhllllhh...','.....hhhh.....',
  ], {h:'#574739',l:'#eee5ba',s:'#bbaf89',b:'#666759',t:'#f8aa72',m:'#da674c'}),
  pixelRows([
    '...hhhhhhhh...','..hlsssssslh..','.hlsbbbbbbslh.','hlbbslbbblsblh',
    'hlbslttttlslbh','hlbslttttlslbh','hlbbslbbblsblh','.hlsbbbbbbslh.',
    '..hlsssssslh..','...hhhhhhhh...',
  ], {h:'#303444',l:'#b9c1e5',s:'#7e88a4',b:'#535e7d',t:'#ffc6a7'}),
  pixelRows([
    '....hhhhhh....','...hlblblbh...','..hbbbbbbbbh..','..hbtsssstbh..',
    '..hbsggggsbh..','..hbsgllgsbh..','..hbsgllgsbh..','..hbsggggsbh..',
    '..hbtsssstbh..','..hbbbbbbbbh..','...hhllllhh...','....hhhhhh....',
  ], {h:'#3e2c2d',l:'#ffcb99',b:'#773e3b',t:'#f99472',s:'#b85546',g:'#e37649'}),
  pixelRows([
    '...hhhhhhhh...','..hlsssssslh..','.hlsbbbbbbsllh','hlbgbgbgbgblbh',
    'hlbmbmbmbmblbh','hlbgbgbgbgblbh','hlbmbmbmbmblbh','hbbssssssbbbbh',
    'hblllllllbbbbh','.hhhhhhhhhhhh.',
  ], {h:'#24232e',l:'#a69abb',s:'#575266',b:'#3e3b4e',m:'#6e60a0',g:'#d5a7ef'}),
];

const terrainThemes = [
  { kind:'dock', sky:['#334944','#789285','#a6a58a'], far:'#577473', land:'#274749', water:'#355657', road:'#59625a', shoulder:'#4c554d', rail:'#839581', accent:'#c8b67e', prop:['#52695d','#2b4845','#77877a'] },
  { kind:'yard', sky:['#725447','#a27a58','#bd966f'], far:'#836b56', land:'#6d5d48', water:'#696b5c', road:'#5d5a4c', shoulder:'#585141', rail:'#a29973', accent:'#e2bb74', prop:['#8a7351','#504233','#b29a69'] },
  { kind:'relay', sky:['#394b5a','#687c85','#b7a68d'], far:'#4d6470', land:'#43535b', water:'#3c5961', road:'#5c6465', shoulder:'#4d5659', rail:'#96a4a1', accent:'#d1bf92', prop:['#617279','#384b58','#8f9897'] },
  { kind:'dam', sky:['#414e46','#7a8b7b','#b2b49a'], far:'#58695b', land:'#465c54', water:'#456863', road:'#656a5d', shoulder:'#535b50', rail:'#929984', accent:'#cab889', prop:['#728075','#455450','#a1a695'] },
  { kind:'forest', sky:['#303f35','#546c51','#8f9b70'], far:'#465d46', land:'#374c3c', water:'#464f3d', road:'#575d4f', shoulder:'#485244', rail:'#788871', accent:'#baa960', prop:['#526548','#2e4437','#758264'] },
  { kind:'bunker', sky:['#202b32','#4a5b64','#636565'], far:'#38434b', land:'#303b40', water:'#303d44', road:'#484e50', shoulder:'#41494a', rail:'#76817f', accent:'#d59063', prop:['#505c61','#303a42','#768486'] },
];

function worldSprite(sprite, x, y, scale, flip = false) {
  const width = Math.max(2, Math.round(sprite.width * scale / 2) * 2);
  const height = Math.max(2, Math.round(sprite.height * scale / 2) * 2);
  const left = Math.round((x - width / 2) / 2) * 2;
  const top = Math.round((y - height) / 2) * 2;
  ctx.save();
  if (flip) {
    ctx.translate(left * 2 + width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(sprite, left, top, width, height);
  ctx.restore();
}

function terrainBlock(x, z, width, length, height, colors, ribbed = false) {
  const a = project(x - width / 2, z - length);
  const b = project(x + width / 2, z - length);
  const c = project(x + width / 2, z);
  const d = project(x - width / 2, z);
  const [front, side, roof] = colors;
  const raise = (point, amount) => ({ x: point.x, y: point.y - point.scale * amount });
  const top = [a,b,c,d].map(point => raise(point,height));
  polygon([top[3],top[2],c,d],front);
  polygon(x < 0 ? [top[1],top[2],c,b] : [top[0],top[3],d,a],side);
  polygon(top,roof);
  if (ribbed) {
    for (let i = .1; i < 1; i += .14) {
      const p = project(x + width * (i - .5), z);
      const q = project(x + width * (i - .47), z);
      polygon([raise(p,height - 3),raise(q,height - 3),raise(q,3),raise(p,3)],'#172a2870');
    }
  }
  const faceWidth = c.x - d.x;
  if (faceWidth > 10 && height > 22) {
    ctx.fillStyle = '#c7ceae48';
    ctx.fillRect(d.x + faceWidth * .09,top[3].y + 2,faceWidth * .26,2);
    ctx.fillStyle = '#17262485';
    ctx.fillRect(c.x - faceWidth * .21,top[2].y + 6,faceWidth * .12,4);
  }
}

function fieldPipe(x, z, length, color) {
  ground(x - 6,z - length,x + 6,z,'#243631');
  ground(x - 4,z - length,x + 4,z,color);
  ground(x - 2,z - length,x + 2,z,'#a1a78a70');
  for (let offset = .015; offset < length; offset += .039) {
    ground(x - 7,z - offset,x + 7,z - offset + .006,'#343a31');
  }
}

function paintLandmark(theme, side) {
  const far = project(side * 198,.21);
  const x = far.x + side * 10;
  const y = far.y;
  const [front, dark, light] = theme.prop;
  if (theme.kind === 'dock') {
    ground(side * 182,.22,side * 342,.85,'#2b403c');
    ground(side * 184,.28,side * 290,.81,'#465853');
    terrainBlock(side * 238,.42,74,.085,38,theme.prop,true);
    terrainBlock(side * 241,.41,59,.069,54,['#896955','#534c42','#aa8d68'],true);
    ctx.strokeStyle = '#273933';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(x - 18,y + 22);
    ctx.lineTo(x - 6,y - 52);
    ctx.lineTo(x + 21,y + 22);
    ctx.stroke();
    ctx.fillStyle = '#2b3930';
    ctx.fillRect(x - 26,y - 54,64,4);
    ctx.fillRect(x + 24,y - 50,2,29);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(x + 23,y - 23,5,5);
  } else if (theme.kind === 'yard') {
    terrainBlock(side * 260,.45,94,.15,46,theme.prop,true);
    terrainBlock(side * 258,.44,62,.10,61,['#946145','#62473a','#c38e61'],true);
    terrainBlock(side * 204,.38,39,.074,28,['#a77c4a','#554936','#c4ac6f']);
    ground(side * 186,.24,side * 196,.83,'#d4a86872');
    for (let i=0;i<4;i++) {
      const p=project(side * (240 + (i % 2) * 30),.60 + Math.floor(i / 2) * .07);
      box(p.x - 12,p.y - 10,24,10,1,dark);
      box(p.x - 10,p.y - 12,19,5,0,light);
    }
  } else if (theme.kind === 'relay') {
    terrainBlock(side * 237,.42,81,.09,41,theme.prop);
    const roof = project(side * 237,.40);
    const mastX = roof.x;
    const mastY = roof.y - 24;
    ctx.fillStyle = dark;
    ctx.fillRect(mastX - 3,mastY - 58,6,58);
    ctx.fillRect(mastX - 25,mastY - 51,50,4);
    ctx.fillRect(mastX - 16,mastY - 39,32,2);
    ctx.fillStyle = '#aabbaf';
    ctx.fillRect(mastX - 22,mastY - 56,44,3);
    ctx.fillRect(mastX - 4,mastY - 63,8,4);
    ctx.fillStyle = '#f5a185';
    ctx.fillRect(mastX - 1,mastY - 65,3,3);
    fieldPipe(side * 184,.77,.49,'#7d968f');
  } else if (theme.kind === 'dam') {
    ground(side * 181,.16,side * 260,.88,'#303e39');
    terrainBlock(side * 214,.43,48,.16,52,theme.prop);
    fieldPipe(side * 218,.88,.46,'#7e8878');
    fieldPipe(side * 245,.88,.44,'#667669');
    for (let i=0;i<4;i++) {
      const p=project(side * (212+i*15),.60+i*.035);
      ctx.fillStyle='#8e9d89';
      ctx.fillRect(p.x-9,p.y-15,18,3);
    }
  } else if (theme.kind === 'forest') {
    terrainBlock(side * 223,.46,64,.096,33,theme.prop);
    fieldPipe(side * 191,.73,.29,'#929379');
  } else {
    terrainBlock(side * 226,.50,77,.27,73,theme.prop);
    terrainBlock(side * 213,.38,51,.11,80,['#5d6463','#343f43','#8e9488']);
    for (const z of [.29,.46,.64,.81]) {
      const p=project(side * 175,z);
      ctx.fillStyle = front;
      ctx.fillRect(p.x - 4,p.y - 26 * p.scale,8,23 * p.scale);
      ctx.fillStyle = '#e3a487';
      ctx.fillRect(p.x - 3,p.y - 25 * p.scale,6,3);
    }
  }
}

function paintTerrain(theme) {
  const h = viewportHeight;
  const sky = ctx.createLinearGradient(0, 0, 0, h * .2);
  theme.sky.forEach((color,i) => sky.addColorStop(i / 2,color));
  ctx.fillStyle = sky;
  ctx.fillRect(0,0,WIDTH,h);
  for (const [line, tint] of [[.095,theme.far],[.129,'#263835a0']]) {
    const ridge = Array.from({length:24}, (_,i) => ({
      x:i * 20, y:h * line - ((i * i * 31 + 7 * i) % 23),
    }));
    polygon([...ridge,{x:WIDTH,y:h},{x:0,y:h}],tint);
  }
  ctx.fillStyle = theme.land;
  ctx.fillRect(0,h * .163,WIDTH,h);
  if (theme.kind === 'dock' || theme.kind === 'dam') {
    ground(-870,.03,-175,1.15,theme.water);
    ground(175,.03,870,1.15,theme.water);
  }
  for (let i=0;i<200;i++) {
    const y = h * (.16 + ((i * 337) % 821) / 1000);
    const x = (i * 191 + 37) % WIDTH;
    ctx.fillStyle = i % 4 ? '#101c2138' : '#c6cdb53b';
    const length = theme.kind === 'dock' || theme.kind === 'dam' ? 7 + i * 7 % 30 : 4 + i % 12;
    ctx.fillRect(x,y,length,i % 6 ? 2 : 4);
  }
  for (const side of [-1,1]) paintLandmark(theme,side);

  ground(-184,-.15,184,1.12,'#28312d');
  ground(-171,-.14,171,1.12,theme.rail);
  ground(-162,-.14,162,1.12,theme.shoulder);
  ground(-151,-.14,151,1.12,theme.road);
  ground(-49,-.14,49,1.12,'#9ba39712');
  for (let i=0;i<20;i++) {
    const z = i * .057 - .014;
    ground(-151,z,151,z + .0025,'#14201e55');
    ground(-151,z + .004,151,z + .006,'#c4c6a921');
    for (const x of [-55,55]) ground(x - 1.45,z,x + 1.45,z + .029,'#d5d8b081');
    for (const x of [-169,164]) ground(x,z,x + 5,z + .020,i % 2 ? theme.accent : '#333c35');
    for (let j=0;j<7;j++) {
      const x = (i * 87 + j * 44) % 287 - 143;
      ground(x,z + .017,x + 4 + j,z + .020,j % 3 ? '#1c25222f' : '#edebc631');
    }
  }
  for (const side of [-1,1]) {
    for (let i=0;i<12;i++) {
      const z = .08 + .087 * i;
      const x = side * (184 + (i * 13 % 35));
      const p = project(x,z);
      if (theme.kind === 'forest') {
        for (let tree=0;tree<2;tree++) {
          const q = project(x + side * tree * 46,z + .025 * tree);
          const size = (20 + (i * 47 + tree * 15) % 41) * q.scale;
          ctx.fillStyle = '#413e2c';
          ctx.fillRect(q.x-2,q.y-size*.19,4,size*.22);
          for (let branch=0;branch<3;branch++) {
            const bottom = q.y - size * (.13 + branch*.30);
            const spread = size * (.55 - branch*.11);
            const apex = {x:q.x,y:bottom-size*.84};
            polygon([apex,{x:q.x+spread,y:bottom},{x:q.x-spread,y:bottom}],theme.prop[1]);
            polygon([apex,{x:q.x,y:bottom-2},{x:q.x-spread*.88,y:bottom-2}],theme.prop[0]);
          }
          ctx.fillStyle = '#a3ab752b';
          ctx.fillRect(q.x-size*.25,q.y-size*.46,size*.25,2);
        }
      } else if (i % 3 !== 1 && (theme.kind !== 'bunker' || i > 6)) {
        const ribs = theme.kind === 'dock' || theme.kind === 'yard';
        const w = ribs ? 40 : 48 + i * 7 % 33;
        const palette = i % 4 === 0 && ribs ? ['#805b42','#503f34','#9e7853'] : theme.prop;
        terrainBlock(x + side * (i % 3 === 2 ? 24 : 52),z,w,.065,25 + (i * 21 % 38),palette,ribs);
      }
      if (i % 3 === 1) {
        ctx.fillStyle = '#242f2b';
        ctx.fillRect(p.x - 1,p.y - 39 * p.scale,3,p.scale * 39);
        ctx.fillStyle = theme.accent;
        ctx.fillRect(p.x - 4,p.y - 39 * p.scale,9,3);
      }
    }
  }
  if (theme.kind === 'bunker' || theme.kind === 'dam') {
    terrainBlock(-192,.18,57,.08,71,theme.prop);
    terrainBlock(192,.18,57,.08,71,theme.prop);
    const p=project(0,.095);
    ctx.fillStyle='#222a2b';
    ctx.fillRect(p.x-55,p.y-46,110,6);
    for (const x of [-50,47]) {
      ctx.fillRect(p.x+x,p.y-46,4,44);
      ctx.fillStyle=theme.accent;
      ctx.fillRect(p.x+x,p.y-48,4,5);
      ctx.fillStyle='#222a2b';
    }
  }
}
