// Reference to game object
let main;

//Feet sprite declaration and rotate point
let leftFoot;
let rightFoot;
let leftCenter = {x: 410, y: 655};
let rightCenter = {x: 710, y: 655};
let stockTiesLeft;
let stockTiesRight;

//Upperbody sprite declaration and rotate point
let hairstyleOptions = ['twintails', 'bangs', 'braids', 'short', 'korsica', 'maid'];
let clothingOptions = ['uniform', 'bra', 'bandaids', 'naked', 'maid_uniform'];
let upper;
let hairFront;
let hairBack;
let hairShadow;
let mouth;
let eyes;
let blindfold;
let nose;
let annoyed;
let upperContainer;
let upperCenter = {x: 560, y: 465};
let idleUpperSet = true;
let canBlink = false;
let idleAnimPlaying = true;
let teaseAnimPlaying = false;
let willBreatheTransition = false;
let wasTired = false;
let toolReaction = false;

//Mode conditional
let mode = 'tickle';
let tool = 'hands';
let selectedTool = 'hands';
let toetied = false;
let oiled = false;
let gagged = false;
let toggleButton;
let wasMassaged = false;
let wasTeased = false;
let textSet = false;
let tickleState1 = false;
let tickleState2 = false;
let tickleState3 = false;
let massageState1 = false;
let massageState2 = false;
let broken = false;
let aroused = false;

//Tickling event conditionals
let leftTickled = false;
let rightTickled = false;
let givenBreak = true;
let footAnimPlaying = false;
let tiredFootAnimPlaying = false;
let breatheAnimPlaying = false;
let laughAnimPlaying = false;
let breakTimer;

//Tickled feet movement conditionals and timer
let footRotationDirection = {bool: true};
let footCollided = {bool: false};
let footRotateTimer;
let collideTimer;
let holdTimer;

//Reaction timer and conditionals
let reactionTimer;
let teaseTimer;
let breatheTimer;
let teaseTimerSet = true;
let reactionTimerSet = true;

//Idle feet movement and breathing timer
let idleTimer;
let idleDirectionTimer;
let leftFootIdleDirection = {bool: true};
let rightFootIdleDirection = {bool: false};
let idleDirection = {bool: true};
let idleCollided = {bool: false};
let currAngle;
let still = false;

//Upperbody movement conditionals and timer
let shakeDirection = {bool: true};
let shakeCollided = {bool: false};
let shakeTimer;
let shakeCollideTimer;

//Speech text
let speech;
let idleSpeechTimer;
let idleSpeechTimerSet = true;
let idleSpeechTimerParameters1;
let idleSpeechTimerParameters2;
let currQuote;
let speechPause = false;
let textbox;
let textboxTriangle;
let laughTimer;
let laughTimerSet = false;
let laughTimerParameters;
let currLaugh;
let currBreathe;

//variables to store speech arrays
let laughtext1;
let laughtext2;
let laughtext3;
let laughtext4;
let laughtext5;
let reactiontext1;
let reactiontext2;
let reactiontext3;
let reactiontext4;
let reactiontext5;

let massagetext1;
let massagetext2;
let massagetext3;

let reactiontext1c;
let reactiontext2c;
let reactiontext3c;
let reactiontext1cd;
let reactiontext1ca;
let reactiontext1ct;
let reactiontext2ct;

let teasetext;
let teasetext2;
let teasetext3;
let teasetext1c;
let teasetext2c;
let teasetext3c;
let tiredtext;
let tiredtext2;
let idletext1;
let idletext2;
let idletext3;
let idletext4;
let idletext1c;
let idletext2c;
let idletext3c;
let starttext;
let toetiedtext;
let blindfoldontext;
let blindfoldofftext;
let gaggedtext;
let ungaggedtext;
let usetoothbrushtext;
let usewandtext;

//Desperation and pleasure score
let desperation = 0;
let pleasure = 0;
let maxPleasure = 0;
let maxDesperation = 0;
let minDesperation = 0;

//Mouse coordinates
let x1, y1, x2, y2, dx, dy;

let screenHeight = window.screen.height;
let screenWidth = window.screen.width;
