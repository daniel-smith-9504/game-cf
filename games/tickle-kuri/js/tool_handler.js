function toggleButtonUse(selector, enable, enableColor='#960018') {
  if (enable) {
    $(selector).css('background-color', enableColor);
    $(selector).css('cursor', 'pointer');
    $(selector).attr('disabled', false);
    $(selector).addClass('hover');
  }
  else {
    $(selector).css('background-color', '#2d0007');
    $(selector).css('cursor', 'not-allowed');
    $(selector).attr('disabled', true);
    $(selector).removeClass('hover');
  }
}

function setCurrentTool() {
  if (tool === 'hands') {
    reactiontext1 = scene.cache.json.get('reactiontext1');
    reactiontext2 = scene.cache.json.get('reactiontext2');
    reactiontext3 = scene.cache.json.get('reactiontext3');
    reactiontext4 = scene.cache.json.get('reactiontext4');
    reactiontext5 = scene.cache.json.get('reactiontext5');
    laughtext1 = scene.cache.json.get('laughtext1');
    laughtext2 = scene.cache.json.get('laughtext2');
    laughtext3 = scene.cache.json.get('laughtext3');
    laughtext4 = scene.cache.json.get('laughtext4');
    laughtext5 = scene.cache.json.get('laughtext5');

    reactiontext1c = scene.cache.json.get('reactiontext1c');
    reactiontext2c = scene.cache.json.get('reactiontext2c');
    reactiontext3c = scene.cache.json.get('reactiontext3c');
    reactiontext1ca = scene.cache.json.get('reactiontext1ca');
    reactiontext1cd = scene.cache.json.get('reactiontext1cd');
    massagetext1 = scene.cache.json.get('massagetext1');
    massagetext2 = scene.cache.json.get('massagetext2');
    massagetext3 = scene.cache.json.get('massagetext3');
    updateLaugh();
  }

  else if (tool === 'brush') {
    reactiontext1 = scene.cache.json.get('brush_reactiontext1');
    reactiontext2 = scene.cache.json.get('brush_reactiontext2');
    reactiontext3 = scene.cache.json.get('brush_reactiontext3');
    reactiontext4 = scene.cache.json.get('brush_reactiontext4');
    reactiontext5 = scene.cache.json.get('brush_reactiontext5');
    laughtext1 = scene.cache.json.get('brush_laughtext1');
    laughtext2 = scene.cache.json.get('brush_laughtext2');
    laughtext3 = scene.cache.json.get('brush_laughtext3');
    laughtext4 = scene.cache.json.get('brush_laughtext4');
    laughtext5 = scene.cache.json.get('brush_laughtext5');
    updateLaugh();
  }

  else if (tool === 'feather') {
    reactiontext1 = scene.cache.json.get('feather_reactiontext1');
    reactiontext2 = scene.cache.json.get('feather_reactiontext2');
    reactiontext3 = scene.cache.json.get('feather_reactiontext3');
    reactiontext4 = scene.cache.json.get('feather_reactiontext4');
    reactiontext5 = scene.cache.json.get('feather_reactiontext5');
    laughtext1 = scene.cache.json.get('feather_laughtext1');
    laughtext2 = scene.cache.json.get('feather_laughtext2');
    laughtext3 = scene.cache.json.get('feather_laughtext3');
    laughtext4 = scene.cache.json.get('feather_laughtext4');
    laughtext5 = scene.cache.json.get('feather_laughtext5');
    updateLaugh();
  }

  else if (tool === 'toothbrush') {
    reactiontext1 = scene.cache.json.get('toothbrush_reactiontext1');
    reactiontext2 = scene.cache.json.get('toothbrush_reactiontext2');
    reactiontext3 = scene.cache.json.get('toothbrush_reactiontext3');
    reactiontext4 = scene.cache.json.get('toothbrush_reactiontext4');
    reactiontext5 = scene.cache.json.get('toothbrush_reactiontext5');
    laughtext1 = scene.cache.json.get('toothbrush_laughtext1');
    laughtext2 = scene.cache.json.get('toothbrush_laughtext2');
    laughtext3 = scene.cache.json.get('toothbrush_laughtext3');
    laughtext4 = scene.cache.json.get('toothbrush_laughtext4');
    laughtext5 = scene.cache.json.get('toothbrush_laughtext5');
    updateLaugh();
  }
  
  else if (tool === 'tongue') {
    reactiontext1c = scene.cache.json.get('tongue_reactiontext1c');
    reactiontext2c = scene.cache.json.get('tongue_reactiontext2c');
    reactiontext3c = scene.cache.json.get('tongue_reactiontext3c');
    reactiontext1ca = scene.cache.json.get('tongue_reactiontext1ca');
    reactiontext1cd = scene.cache.json.get('tongue_reactiontext1cd');
    massagetext1 = scene.cache.json.get('tongue_massagetext1');
    massagetext2 = scene.cache.json.get('tongue_massagetext2');
    massagetext3 = scene.cache.json.get('tongue_massagetext3');
    updateLaugh();
  }

  else if (tool === 'wand') {
    reactiontext1c = scene.cache.json.get('wand_reactiontext1c');
    reactiontext2c = scene.cache.json.get('wand_reactiontext2c');
    reactiontext3c = scene.cache.json.get('wand_reactiontext3c');
    reactiontext1ca = scene.cache.json.get('wand_reactiontext1ca');
    reactiontext1cd = scene.cache.json.get('wand_reactiontext1cd');
    massagetext1 = scene.cache.json.get('wand_massagetext1');
    massagetext2 = scene.cache.json.get('wand_massagetext2');
    massagetext3 = scene.cache.json.get('wand_massagetext3');
    updateLaugh();
  }
}

//Function for handling 'mode' button for switching between tickle and rub
function changeMode() {
  if (mode === 'tickle') {
    mode = 'massage';
    $('#tickleToolButtons, #tickleToolButtons > .menuButton').css({'visibility': 'hidden'});
    $('#teaseToolButtons, #teaseToolButtons > .menuButton').css({'visibility': 'visible'});
    $('#modeButton .modeText').html('Mode:&nbsp&nbspTease');
  }
  else {
    mode = 'tickle';
    $('#tickleToolButtons, #tickleToolButtons > .menuButton').css({'visibility': 'visible'});
    $('#teaseToolButtons, #teaseToolButtons > .menuButton').css({'visibility': 'hidden'});
    $('#modeButton .modeText').html('Mode:&nbsp&nbspTickle');

  }
  updateLaugh();
  laughTimer.remove();
}

function toggleBrush() {
  if (tool != 'brush' && mode === 'tickle') {
    tool = 'brush';
    $('.toolButton').css('background-color', '#960018');
    $('#brushButton').css('background-color', '#5A000E');
    toggleButtonUse('#modeButton', false);
    setCurrentTool();
    if (selectedTool != 'brush' && selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = scene.add.image(x2, y2, 'brush');
    document.body.style.cursor = 'none';
  }
  else {
    tool = 'hands';
    $('#brushButton').css('background-color', '#960018');
    toggleButtonUse('#modeButton', true);

    setCurrentTool();
    if (selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = 'hands';
    document.body.style.cursor = 'auto';
  }
}

function toggleFeather() {
  if (tool != 'feather' && mode === 'tickle') {
    tool = 'feather';
    $('.toolButton').css('background-color', '#960018')
    $('#featherButton').css('background-color', '#5A000E');
    toggleButtonUse('#modeButton', false);
    setCurrentTool();
    if (selectedTool != 'feather' && selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = scene.add.image(x2, y2, 'feather', 0);
    document.body.style.cursor = 'none';
  }
  else {
    tool = 'hands';
    $('#featherButton').css('background-color', '#960018');
    toggleButtonUse('#modeButton', true);
    setCurrentTool();
    if (selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = 'hands';
    document.body.style.cursor = 'auto';
  }
}

function toggleToothbrush() {
  if (tool != 'toothbrush' && mode === 'tickle') {
    tool = 'toothbrush';
    $('.toolButton').css('background-color', '#960018')
    $('#toothbrushButton').css('background-color', '#5A000E');
    toggleButtonUse('#modeButton', false);
    setCurrentTool();
    if (selectedTool != 'toothbrush' && selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = scene.add.sprite(x2, y2, 'toothbrush');
    selectedTool.anims.play('rotateToothbrush');
    document.body.style.cursor = 'none';

    idleSpeechTimer.remove()
    currQuote = getRandomText(usetoothbrushtext);
    idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
    idleSpeechTimerSet = true;
    speechText.setText(currQuote);

    playSurprisedReaction();
    toolReaction = true;
  }
  else {
    tool = 'hands';
    $('#toothbrushButton').css('background-color', '#960018');
    toggleButtonUse('#modeButton', true);
    setCurrentTool();
    if (selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = 'hands';
    document.body.style.cursor = 'auto';
  }
}

function toggleTongue() {
  if (tool != 'tongue' && mode === 'massage') {
    tool = 'tongue';
    $('.toolButton').css('background-color', '#960018')
    $('#tongueButton').css('background-color', '#5A000E');
    setCurrentTool();
    toggleButtonUse('#modeButton', false);
    if (selectedTool != 'tongue' && selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = scene.add.image(x2, y2, 'tongue', 0);
    document.body.style.cursor = 'none';
  }
  else {
    tool = 'hands';
    $('#tongueButton').css('background-color', '#960018');
    toggleButtonUse('#modeButton', true);
    setCurrentTool();
    if (selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = 'hands';
    document.body.style.cursor = 'auto';
  }
}

function toggleWand() {
  if (tool != 'wand' && mode === 'massage') {
    tool = 'wand';
    $('.toolButton').css('background-color', '#960018')
    $('#wandButton').css('background-color', '#5A000E');
    setCurrentTool();
    toggleButtonUse('#modeButton', false);
    if (selectedTool != 'wand' && selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = scene.add.sprite(x2, y2, 'wand', 1);
    selectedTool.anims.play('vibrateWand');
    document.body.style.cursor = 'none';

    idleSpeechTimer.remove()
    currQuote = getRandomText(usewandtext);
    idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
    idleSpeechTimerSet = true;
    speechText.setText(currQuote);

    playSurprisedReaction();
  }
  else {
    tool = 'hands';
    $('#wandButton').css('background-color', '#960018');
    toggleButtonUse('#modeButton', true);
    setCurrentTool();
    if (selectedTool != 'hands') {
      selectedTool.destroy();
    }
    selectedTool = 'hands';
    document.body.style.cursor = 'auto';
  }
  toolReaction = true;
}

function toggleTies() {
  leftFoot.anims.remove();
  rightFoot.anims.remove();
  if (toetied) {
    toetied = false;
    idleSpeechTimer.remove()
    currQuote = getRandomText(releasetoetext);
    idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
    idleSpeechTimerSet = true;
    speechText.setText(currQuote);
    playRelievedReaction()
    if (oiled) {
      leftFoot.setTexture('leftFootOiled');
      rightFoot.setTexture('rightFootOiled');
    }
    else {
      leftFoot.setTexture('leftFoot');
      rightFoot.setTexture('rightFoot');
    }
    stockTiesLeft.visible = false;
    stockTiesRight.visible = false;

    $('.toetieButton').css('background-color', '#960018');
  }
  else {
    toetied = true;
    leftFoot.x = 410;
    leftFoot.y = 555;
    leftFoot.angle = 0;
    rightFoot.x = 710;
    rightFoot.y = 555;
    rightFoot.angle = 0;
    idleSpeechTimer.remove()
    currQuote = getRandomText(toetiedtext);
    idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
    idleSpeechTimerSet = true;
    speechText.setText(currQuote);
    playSurprisedReaction();

    stockTiesLeft.visible = true;
    stockTiesRight.visible = true;
    if (oiled) {
      leftFoot.setTexture('leftFootTiedOiled', 2);
      rightFoot.setTexture('rightFootTiedOiled', 2);
    }
    else {
      leftFoot.setTexture('leftFootTied', 2);
      rightFoot.setTexture('rightFootTied', 2);
    }

    $('.toetieButton').css('background-color', '#5A000E');
  }
  toolReaction = true;
}

function toggleOil() {
  leftFoot.anims.remove();
  rightFoot.anims.remove();
  if (oiled) {
    idleSpeechTimer.remove()
    currQuote = getRandomText(oiledremovetext);
    idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
    idleSpeechTimerSet = true;
    speechText.setText(currQuote);
    playRelievedReaction()

    if (toetied) {
      leftFoot.setTexture('leftFootTied', 2);
      rightFoot.setTexture('rightFootTied', 2);
    }
    else {
      leftFoot.setTexture('leftFoot');
      rightFoot.setTexture('rightFoot');
    }
    $('.oilButton').css('background-color', '#960018');
    oiled = false;
  }
  else {
    idleSpeechTimer.remove()
    currQuote = getRandomText(oiledtext);
    idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
    idleSpeechTimerSet = true;
    speechText.setText(currQuote);
    playSurprisedReaction();

    if (toetied) {
      leftFoot.setTexture('leftFootTiedOiled', 2);
      rightFoot.setTexture('rightFootTiedOiled', 2);
    }
    else {
      leftFoot.setTexture('leftFootOiled');
      rightFoot.setTexture('rightFootOiled');
    }
    oiled = true;
    $('.oilButton').css('background-color', '#5A000E');
  }
  toolReaction = true;
}

function updateTool(x, y, dy) {
  if (selectedTool != 'hands' && x < 1025 && x > 75) {
    if (selectedTool.x < 550) {
      selectedTool.flipX = true;
    }
    if (selectedTool.x >= 550) {
      selectedTool.flipX = false;
    }
    if (tool === 'brush') {
      if (selectedTool.flipX) {
        selectedTool.x = x - 30;
      }
      else {
        selectedTool.x = x + 30;
      }
      selectedTool.y = y;
    }
    else if (tool === 'feather') {
      if (leftTickled || rightTickled) {
        if (dy < 0) {
          selectedTool.setTexture('feather', 1);
        }
        else if (dy > 0){
          selectedTool.setTexture('feather', 0);
        }
      }
      else {
        selectedTool.setTexture('feather', 0);
      }
      if (selectedTool.flipX) {
        selectedTool.x = x - 30;
      }
      else {
        selectedTool.x = x + 30;
      }
      selectedTool.y = y + 50;
    }
    else if (tool === 'toothbrush') {
      if (selectedTool.flipX) {
        selectedTool.x = x - 30;
      }
      else {
        selectedTool.x = x + 30;
      }
      selectedTool.y = y + 85;
    }
    else if (tool === 'tongue') {
      if (leftTickled || rightTickled) {
        if (dy < 0) {
          selectedTool.setTexture('tongue', 2);
        }
        else if (dy > 0){
          selectedTool.setTexture('tongue', 1);
        }
      }
      else {
        selectedTool.setTexture('tongue', 0);
      }
      if (selectedTool.flipX) {
        selectedTool.x = x - 20;
      }
      else {
        selectedTool.x = x + 20;
      }
      selectedTool.y = y + 20;
    }
    else if (tool === 'wand') {
      if (selectedTool.flipX) {
        selectedTool.x = x - 35;
      }
      else {
        selectedTool.x = x + 35;
      }
      selectedTool.y = y + 75
    }
  }
}

function toggleSpeech() {
  textbox.visible = !textbox.visible;
  speechText.visible = !speechText.visible;
  textboxTriangle.visible = !textboxTriangle.visible;
  if (textbox.visible) {
    $('#speechButton .modeText').html('Speech:&nbsp&nbspOn');
  }
  else { 
    $('#speechButton .modeText').html('Speech:&nbsp&nbspOff');
  }
}

function toggleBlindfold() {
  idleSpeechTimer.remove();

  if (blindfold.visible) {
    $('#blindfoldButton').css('background-color', '#960018');
    currQuote = getRandomText(blindfoldofftext);
    playBlinkingReaction();
  }
  else {
    $('#blindfoldButton').css('background-color', '#5A000E');
    currQuote = getRandomText(blindfoldontext);
    playSurprisedReaction();
  }

  idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
  idleSpeechTimerSet = true;
  speechText.setText(currQuote);
  blindfold.visible = !blindfold.visible;
  toolReaction = true;
}

function toggleGag() {
  idleSpeechTimer.remove();
  $('#gagButton').css('background-color', gagged ? '#5A000E' : '#960018');
  if (gagged) {
    gagged = !gagged;
    currQuote = getRandomText(ungaggedtext);
    currLaugh = getRandomLaugh(broken ? laughtext4 : laughtext1);
    playRelievedReaction();
  }
  else {
    currQuote = getRandomText(gaggedtext);
    currLaugh = convertToGagspeak(currLaugh);
    gagged = !gagged;
    playGaggedReaction();
  }
  speechText.setText(currQuote);
  idleSpeechTimer = scene.time.addEvent(idleSpeechTimerParameters1);
  idleSpeechTimerSet = true;
  toolReaction = true;
}

function playSurprisedReaction() {
  if( desperation < 1300 ) {
    if (broken) {
      playReactionExpression('surprised_broken_eyes', 'reaction_surprised_mouth');
    }
    else if (aroused) {
      playReactionExpression('surprised_aroused_eyes', 'reaction_surprised_aroused_mouth');
    }
    else if (maxPleasure > 1500) {
      playReactionExpression('surprised_flustered_eyes', 'talking2c-3_mouth');
    }
    else if (maxPleasure > 750) {
      playReactionExpression('surprised_blush_eyes', 'reaction_surprised_mouth');
    }
    else {
      if (toolReaction) {
        playReactionExpression('surprised_eyes', 'reaction_surprised_mouth');
      }
      else if (idleAnimPlaying) {
        playReactionChainedStart('toetie_transition', 'surprised_eyes', 'reaction_surprised_mouth');
      }
      else {
        playReactionExpression('surprised_eyes', 'reaction_surprised_mouth');
      }
    }
  }
}

function playRelievedReaction() {
  if ( desperation < 1300 ) {
    if (broken) {
      playReactionExpression('talking4-1_eyes', 'reaction_relieved_mouth');
    }
    else if (aroused) {
      playReactionExpression('talking3c-1_eyes', 'talking3c-2_mouth');
    }
    else if (maxPleasure > 1500) {
      playReactionExpression('talking2c-2_eyes', 'talking2c-1_mouth');
    }
    else if (toolReaction) {
      playReactionExpression('talking1c-1_eyes', 'reaction_relieved_mouth');
    }
    else if (idleAnimPlaying) {
      playReactionChainedStart('blush_toetie_transition', 'talking1c-1_eyes', 'reaction_relieved_mouth');
    }
    else {
      playReactionExpression('talking1c-1_eyes', 'reaction_relieved_mouth');
    }
  }
}

function playBlinkingReaction() {
  if (broken) {
    playReactionChainedStart('doubleBlink2', 'talking4-3_eyes', 'reaction_relieved_mouth');
  }
  else if (aroused) {
    playReactionChainedStart('doubleBlink3', 'idle5_eyes', 'talking3c-2_mouth');
  }
  else if (maxPleasure > 1500) {
    playReactionChainedStart('doubleBlink4', 'idle2c_eyes', 'talking2c-2_mouth');
  }
  else {
    playReactionChainedStart('doubleBlink1', 'reaction1c_eyes', 'reaction_relieved_mouth');
  }
}

function playGaggedReaction() {
  if( desperation < 1300 ) {
    if ( broken && desperation < 1300 ) {
      playReactionChainedEnd('gagged_broken_eyes', 'surprised_broken_eyes', 'gagged_reaction_mouth');
    }
    else if (aroused && desperation < 1300) {
      playReactionChainedEnd('gagged_aroused_eyes', 'surprised_aroused_eyes', 'gagged_reaction_aroused_mouth');
    }
    else if (maxPleasure > 1500) {
      playReactionChainedEnd('gagged_flustered_eyes', 'surprised_flustered_eyes', 'gagged_reaction_flustered_mouth');
    }
    else if (maxPleasure > 750) {
      playReactionChainedEnd('gagged_blush_eyes', 'surprised_blush_eyes', 'gagged_reaction_mouth');
    }
    else {
      if (maxDesperation < 1500) {
        playReactionChainedEnd('gagged_eyes', 'surprised_eyes', 'gagged_reaction_mouth');
      }
      else {
        playReactionChainedEnd('gagged_blush_eyes', 'surprised_blush_eyes', 'gagged_reaction_mouth');

      }
    }
  }
}