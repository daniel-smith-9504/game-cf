/* 用 B站 Toy SDK 生成指向当前案件的二维码，再绘制可保存的分享图。 */
window.CourtShare=(()=>{
  function wrap(ctx,text,maxWidth,maxLines){
    const lines=[];let line='';
    for(const ch of Array.from(String(text||'').replace(/\r/g,''))){
      if(ch==='\n'){lines.push(line);line='';if(lines.length===maxLines)break;continue;}
      const next=line+ch;
      if(line&&ctx.measureText(next).width>maxWidth){lines.push(line);line=ch;if(lines.length===maxLines)break;}
      else line=next;
    }
    if(line&&lines.length<maxLines)lines.push(line);
    const visible=lines.join('').length;
    if(visible<String(text||'').replace(/[\r\n]/g,'').length&&lines.length){
      let last=lines[lines.length-1];while(last&&ctx.measureText(last+'…').width>maxWidth)last=Array.from(last).slice(0,-1).join('');
      lines[lines.length-1]=last+'…';
    }
    return lines;
  }
  function rounded(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();}
  function drawLines(ctx,lines,x,y,lineHeight){for(const line of lines){ctx.fillText(line,x,y);y+=lineHeight;}return y;}
  async function create(data){
    const sdk=window.toy;
    if(!sdk||typeof sdk.getQrCode!=='function')throw new Error('请在 B站 Toy 中打开游戏，再生成带二维码的分享图。');
    if(!/^[a-zA-Z0-9-]{1,64}$/.test(data.caseId||''))throw new Error('案件信息无效，无法生成分享图。');
    let result;
    try{result=await sdk.getQrCode({path:'index.html?case='+encodeURIComponent(data.caseId)});}
    catch{throw new Error('二维码暂时无法生成，请在 B站 Toy 中重试。');}
    if(!/^data:image\/png;base64,[A-Za-z0-9+/=\r\n]+$/.test(result?.base64||'')||result.base64.length>5242880)
      throw new Error('未取得有效的游戏二维码，请稍后重试。');
    const qr=new Image();
    await new Promise((resolve,reject)=>{qr.onload=resolve;qr.onerror=()=>reject(new Error('二维码无法读取，请重试。'));qr.src=result.base64;});
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1440;
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('当前设备无法生成图片。');
    ctx.fillStyle='#f4f1e9';ctx.fillRect(0,0,1080,1440);
    ctx.fillStyle='#fffdfa';rounded(ctx,56,56,968,1328,36);ctx.fill();
    ctx.fillStyle='#e7694b';rounded(ctx,112,112,68,68,19);ctx.fill();
    ctx.fillStyle='#fff';ctx.textAlign='center';ctx.font='bold 40px "Microsoft YaHei",sans-serif';ctx.fillText('友',146,160);
    ctx.textAlign='left';ctx.fillStyle='#272f2a';ctx.font='bold 38px "Microsoft YaHei",sans-serif';ctx.fillText('友谊小法庭',205,158);
    ctx.fillStyle='#ddded2';ctx.fillRect(112,220,856,2);
    ctx.fillStyle='#6f8068';ctx.font='bold 25px "Microsoft YaHei",sans-serif';ctx.fillText(data.kind==='vote'?'我的投票':data.kind==='thought'?'我的看法':'友情难题',112,288);
    ctx.fillStyle='#252c27';ctx.font='bold 49px "Microsoft YaHei",sans-serif';
    const titleBottom=drawLines(ctx,wrap(ctx,data.title,850,3),112,363,70);
    let y=Math.max(520,titleBottom+95);
    if(data.kind==='case'){
      for(const [name,text] of (data.singleStory?[['详情描述',data.aText]]:[[data.aName,data.aText],[data.bName,data.bText]])){
        ctx.fillStyle='#4f6b54';ctx.font='bold 31px "Microsoft YaHei",sans-serif';ctx.fillText(data.singleStory?'详情描述':String(name||'一方')+'的说法',112,y);
        ctx.fillStyle='#515b50';ctx.font='34px "Microsoft YaHei",sans-serif';drawLines(ctx,wrap(ctx,text||'暂无陈述',840,3),112,y+53,52);
        y+=230;
      }
    }else{
      if(data.kind==='vote'){
        ctx.fillStyle='#f9eee5';rounded(ctx,112,y-48,856,112,24);ctx.fill();
        ctx.fillStyle='#bd5d44';ctx.font='bold 34px "Microsoft YaHei",sans-serif';ctx.fillText(data.choice,144,y+22);y+=145;
      }
      const copy=data.kind==='thought'?data.thought:(data.thought||data.brief);
      ctx.fillStyle='#515b50';ctx.font='36px "Microsoft YaHei",sans-serif';drawLines(ctx,wrap(ctx,copy,840,5),112,y,54);
    }
    ctx.fillStyle='#e9e8de';ctx.fillRect(112,1118,856,2);
    ctx.fillStyle='#303a30';ctx.font='bold 28px "Microsoft YaHei",sans-serif';ctx.fillText('来听听大家怎么说',112,1200);
    ctx.fillStyle='#788274';ctx.font='24px "Microsoft YaHei",sans-serif';ctx.fillText('扫码进入这件友情难题',112,1248);
    ctx.fillStyle='#fff';rounded(ctx,752,1128,216,216,12);ctx.fill();ctx.drawImage(qr,760,1136,200,200);
    return canvas.toDataURL('image/png');
  }
  return {create,wrap};
})();
