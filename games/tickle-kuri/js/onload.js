function getMobileOperatingSystem() {
  let userAgent = navigator.userAgent || navigator.vendor || window.opera;
      // Windows Phone must come first because its UA also contains 'Android'
    if (/windows phone/i.test(userAgent)) {
        return 'Windows Phone';
    }
    if (/android/i.test(userAgent)) {
        return 'Android';
    }
    // iOS detection from: http://stackoverflow.com/a/9039885/177710
    if (/iPad|iPhone|iPod/.test(userAgent) && !window.MSStream) {
        return 'iOS';
    }
    return 'unknown';
}

function resize() {
  let os = getMobileOperatingSystem();
  if (os === 'Android' || os === 'unknown') {
    $('body').height(window.screen.height);
    $('body').width(1.466667 * window.screen.height);
  }
  else {
    $('body').height(window.screen.width - 10);
    $('body').width(1.466667 * (window.screen.width - 10));
  }
}

function removeLoadScreen() {
  $('.menuButton').not('#teaseToolButtons > .menuButton').css({'visibility': 'visible'});
  $('#tickleToolButtons').css({'visibility': 'visible'});
  $('#outfitButtons').css({'visibility': 'visible'});
  $('#title').css({'visibility': 'visible'});
  $('#loadScreen').remove();
}

function sizeButtons() {
  let bodyWidth = $('body').width();
  let bodyHeight = $('body').height();
  let scaledFontSize = .025 * bodyHeight;

  $('.menuButton').width(.1 * bodyHeight);
  $('.menuButton').height(.1 * bodyHeight);
  $('#speechButton').width(.2 * bodyHeight);
  $('#speechButton').height(.05 * bodyHeight);
  $('#modeButton').width(.2 * bodyHeight);
  $('#modeButton').height(.05 * bodyHeight);

  $('.menuButton').css({'font-size': scaledFontSize + 'px'});

  let margin = (($(window).width() - bodyWidth)) / 2;
  let leftOffset = bodyWidth + (1.5 * margin) - (.2 * bodyHeight);
  $('#modeButton').css({'top': .05 * bodyHeight, 'left': leftOffset + 10});
  $('#modeButton').css('transform', 'translateX(-25%)')
  $('#speechButton').css({'top': .13 * bodyHeight, 'left': leftOffset + 10});
  $('#speechButton').css('transform', 'translateX(-25%)')
  $('#tickleToolButtons, #teaseToolButtons').css({'top': .25 * bodyHeight, 'left': leftOffset});
  $('#tickleToolButtons, #teaseToolButtons').css({'font-size': scaledFontSize + 'px'});
  $('.toolIcon').width(.08 * bodyHeight);
  $('.toolIcon').height(.08 * bodyHeight);

  $('#outfitButtons').css({'top': .25 * bodyHeight, 'right': leftOffset});
  $('#outfitButtons').css({'font-size': scaledFontSize + 'px'});

  $('#name').css({'font-size': .075 * bodyHeight + 'px'});
  $('#version').css({'font-size': .02 * bodyHeight + 'px'});
  $('#moreInfo').css({'font-size': .0175 * bodyHeight + 'px'});
  $('#infoButton').width(.02 * bodyHeight + 'px');
  $('#infoButton').height(.02 * bodyHeight + 'px');
  $('#infoButton').css({'font-size': .015 * bodyHeight + 'px'});
}

function toggleInfo() {
  if ($('#moreInfo').css('visibility') === 'visible') {
    $('#moreInfo').css({'visibility': 'hidden'});
  }
  else {
    $('#moreInfo').css({'visibility': 'visible'});
  }
}

$(document).ready(resize);

$(window).on( 'orientationchange', () => {
  resize();
  sizeButtons();
});

$(window).resize(() => {
  resize();
  sizeButtons();
});
