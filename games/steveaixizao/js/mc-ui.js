function applyMinecraftUI(assets,fontURL){
 const style=document.documentElement.style;
 for(const name of['button','button_hover','button_disabled','slot','hotbar','hotbar_selection','crosshair'])style.setProperty('--mc-'+name.replaceAll('_','-'),'url("'+assets['ui_'+name]+'")');
 style.setProperty('--dirt-texture','url("'+assets.dirt+'")');
 document.body.classList.add('mc-ui');
 const fitViewport=()=>{
  const viewport=globalThis.visualViewport;
  style.setProperty('--ui-viewport-height',(viewport?.height||innerHeight)+'px');
  style.setProperty('--ui-viewport-top',(viewport?.offsetTop||0)+'px');
 };
 fitViewport();
 globalThis.addEventListener('resize',fitViewport);
 globalThis.visualViewport?.addEventListener('resize',fitViewport);
 globalThis.visualViewport?.addEventListener('scroll',fitViewport);
 if(globalThis.FontFace){const font=new FontFace('MC Unifont UI','url("'+fontURL+'")');font.load().then(loaded=>{document.fonts.add(loaded);document.body.dataset.pixelFont='ready';}).catch(()=>{document.body.dataset.pixelFont='fallback';});}
}
