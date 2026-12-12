const DEFAULT_WATERMARK={enabled:true,text:'v{version}',position:'bottom-right',size:14,opacity:.65,color:'#ffffff'};
function normalizeWatermark(value={}){
 if(!value||typeof value!=='object'||Array.isArray(value))throw Error('水印设置无效');
 const result={...DEFAULT_WATERMARK,...value};
 if(typeof result.enabled!=='boolean'||typeof result.text!=='string'||result.text.length>80||/[\u0000-\u001f\u007f]/.test(result.text)||!['top-left','top-right','bottom-left','bottom-right'].includes(result.position)||!Number.isInteger(result.size)||result.size<12||result.size>32||!Number.isFinite(result.opacity)||result.opacity<.1||result.opacity>1||!/^#[0-9a-f]{6}$/i.test(result.color))throw Error('水印文字最多80字，字号12～32，透明度10%～100%');
 return{enabled:result.enabled,text:result.text,position:result.position,size:result.size,opacity:result.opacity,color:result.color};
}
function renderWatermark(element,value,version){
 const config=normalizeWatermark(value),text=config.text.replaceAll('{version}',version);
 element.textContent=text;element.hidden=!config.enabled||!text.trim();element.dataset.position=config.position;
 element.style.fontSize=config.size+'px';element.style.opacity=String(config.opacity);element.style.color=config.color;
 return config;
}
