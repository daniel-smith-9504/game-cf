function createAssets() {
  upperContainer = main.add.container(560, 275);

  const upperScale = 0.72;
  upper = main.add.sprite(0, 0, clothingOptions[0], 2).setScale(upperScale);
  hairFront = main.add.sprite(0, 0, hairstyleOptions[0]  + '_front', 2).setScale(upperScale);
  hairBack = main.add.sprite(0, 0, hairstyleOptions[0] + '_back', 2).setScale(upperScale);
  hairShadow = main.add.sprite(0, 0, hairstyleOptions[0]  + '_shadow', 2).setScale(upperScale);

  mouth = main.add.sprite(0, -8, 'idle1_mouth').setScale(upperScale);
  eyes = main.add.sprite(0, -8, 'idle1_eyes').setScale(upperScale);
  nose = main.add.sprite(0, -8, 'kuri_nose', 2).setScale(upperScale);

  blindfold = main.add.sprite(0, -8, 'blindfold', 2).setScale(upperScale);
  annoyed = main.add.sprite(-60, -100, 'annoyed').setScale(upperScale);

  upperContainer.add(hairBack);
  upperContainer.add(upper);
  upperContainer.add(hairShadow);
  upperContainer.add(eyes);
  upperContainer.add(blindfold);
  upperContainer.add(nose);
  upperContainer.add(hairFront);
  upperContainer.add(mouth);
  upperContainer.add(annoyed);

  blindfold.visible = false;
  annoyed.visible = false;

  textbox = main.add.image(555, 50, 'textbox').setAlpha(0.95);
  textboxTriangle = main.add.image(555, 91.5, 'textboxtriangle').setScale(.75).setAlpha(0.95);
  stockTiesLeft = main.add.image(413, 510, 'stockTiesLeft');
  stockTiesRight = main.add.image(707, 510, 'stockTiesRight');
  stockTiesLeft.visible = false;
  stockTiesRight.visible = false;
  main.add.image(560, 580, 'stocks').setScale(1.1);
  leftFoot = main.add.sprite(410, 555, 'leftFoot', 0);
  rightFoot = main.add.sprite(710, 555, 'rightFoot', 0);

  teasetext = main.cache.json.get('teasetext');
  teasetext2 = main.cache.json.get('teasetext2');
  teasetext3 = main.cache.json.get('teasetext3');
  teasetext1c = main.cache.json.get('teasetext1c');
  teasetext2c = main.cache.json.get('teasetext2c');
  teasetext3c = main.cache.json.get('teasetext3c');
  tiredtext = main.cache.json.get('tiredtext');
  tiredtext2 = main.cache.json.get('tiredtext2');
  laughtext1 = main.cache.json.get('laughtext1');
  laughtext2 = main.cache.json.get('laughtext2');
  laughtext3 = main.cache.json.get('laughtext3');
  laughtext4 = main.cache.json.get('laughtext4');
  laughtext5 = main.cache.json.get('laughtext5');
  massagetext1 = main.cache.json.get('massagetext1');
  massagetext2 = main.cache.json.get('massagetext2');
  massagetext3 = main.cache.json.get('massagetext3');
  reactiontext1 = main.cache.json.get('reactiontext1');
  reactiontext2 = main.cache.json.get('reactiontext2');
  reactiontext3 = main.cache.json.get('reactiontext3');
  reactiontext4 = main.cache.json.get('reactiontext4');
  reactiontext5 = main.cache.json.get('reactiontext5');
  reactiontext1c = main.cache.json.get('reactiontext1c');
  reactiontext2c = main.cache.json.get('reactiontext2c');
  reactiontext3c = main.cache.json.get('reactiontext3c');
  reactiontext1cd = main.cache.json.get('reactiontext1cd');
  reactiontext1ca = main.cache.json.get('reactiontext1ca');
  reactiontext1ct = main.cache.json.get('reactiontext1ct');
  reactiontext2ct = main.cache.json.get('reactiontext2ct');
  idletext1 = main.cache.json.get('idletext1');
  idletext2 = main.cache.json.get('idletext2');
  idletext3 = main.cache.json.get('idletext3');
  idletext4 = main.cache.json.get('idletext4');
  idletext1c = main.cache.json.get('idletext1c');
  idletext2c = main.cache.json.get('idletext2c');
  idletext3c = main.cache.json.get('idletext3c');
  starttext = main.cache.json.get('starttext');
  toetiedtext = main.cache.json.get('toetiedtext');
  releasetoetext = main.cache.json.get('releasetoetext');
  oiledtext = main.cache.json.get('oiledtext');
  oiledremovetext = main.cache.json.get('oiledremovetext');
  blindfoldontext = main.cache.json.get('blindfoldontext');
  blindfoldofftext = main.cache.json.get('blindfoldofftext');
  gaggedtext = main.cache.json.get('gaggedtext');
  ungaggedtext = main.cache.json.get('ungaggedtext');
  usetoothbrushtext = main.cache.json.get('usetoothbrushtext');
  usewandtext = main.cache.json.get('usewandtext');
}