const validOperationSteps=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
function campaignScore(progress){
 const levels=progress.ids.length,stars=progress.totalStars;
 return{score:stars,stars,maximumStars:levels*3,levels};
}
