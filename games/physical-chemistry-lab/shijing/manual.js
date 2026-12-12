window.labManuals={};
(()=>{
  const byId=id=>document.getElementById(id);
  const book=byId('manualBook'),article=byId('bookArticle'),contents=byId('bookContents'),select=byId('bookSelect');
  let experiment,guide,index,state;
  const element=(tag,value,cls)=>{
    const node=document.createElement(tag);
    if(value)node.textContent=value;
    if(cls)node.className=cls;
    return node;
  };
  function reference(link){
    const a=element('a',link[0]+' ↗');
    a.href=link[1];a.target='_blank';a.rel='noopener noreferrer';
    return a;
  }
  function list(items){
    const ol=element('ol',null,'book-items');
    for(const item of items){
      const numbered=Array.isArray(item);
      const li=element('li',numbered?item[1]:item);
      if(numbered)li.value=item[0];
      ol.append(li);
    }
    return ol;
  }
  function section(title,content,cls){
    const block=element('div',null,cls);
    block.append(element('h4',title),content);
    return block;
  }
  function showPage(n){
    if(n<0||n>=guide.steps.length)return;
    index=n;const page=guide.steps[n],current=state.step===n+1;
    [...contents.children].forEach((b,i)=>i===n?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
    select.value=String(n);article.replaceChildren();
    article.append(element('p','第 '+(n+1)+' 步'+(current?'　·　当前实验步骤':''),'book-kicker'),element('h3',page.title));
    const source=element('div',null,'book-source book-points');
    source.append(element('h4',page.adapted?'本步操作要点':'本步规范要点'),list(page.items));
    const cite=element('p',page.ref,'book-cite');
    source.append(cite,reference(guide.links[page.link??0]));
    article.append(source);
    if(page.practice)article.append(section('网页练习',element('p',page.practice),'book-aside'));
    if(current&&state.instruction)article.append(section('实验台当前操作',element('p',state.instruction),'book-current'));

    const picture=element('details',null,'book-figure');
    picture.append(element('summary','查看装置示意图'));
    const diagram=element('div');diagram.innerHTML=window.labDiagram(experiment,n+1).replaceAll('id="ruled"','id="manualRuled"').replaceAll('url(#ruled)','url(#manualRuled)');
    picture.append(diagram,element('small','本站绘制的装置示意图'));article.append(picture);
    const sources=element('details',null,'book-originals');sources.append(element('summary','本实验的官方资料'),element('p',guide.source));
    if(guide.officialExample){
      const example=guide.officialExample;
      sources.append(element('h4',example.title),element('p',example.ref),list(example.items));
      if(example.link!=null)sources.append(reference(guide.links[example.link]));
    }
    for(const [i,link] of guide.links.entries())if(i!==guide.officialExample?.link)sources.append(reference(link));
    article.append(sources);
    article.parentElement.scrollTop=0;
    byId('bookCounter').textContent=(n+1)+' / '+guide.steps.length;
    byId('bookPrev').disabled=n===0;byId('bookNext').disabled=n===guide.steps.length-1;
  }
  window.openLabManual=(id,live,name)=>{
    experiment=id;guide=window.labManuals[id];state=live;
    byId('manualTitle').textContent=name;
    contents.replaceChildren();select.replaceChildren();
    guide.steps.forEach((step,i)=>{
      const b=element('button');b.type='button';
      b.append(element('span',String(i+1).padStart(2,'0')),element('strong',step.title));b.onclick=()=>showPage(i);contents.append(b);
      const option=element('option',(i+1)+'　'+step.title);option.value=String(i);select.append(option);
    });
    showPage(Math.min(guide.steps.length,state.step)-1);
    if(!book.open)book.showModal();
    byId('closeBook').focus({preventScroll:true});
  };
  select.onchange=()=>showPage(Number(select.value));
  byId('bookPrev').onclick=()=>showPage(index-1);
  byId('bookNext').onclick=()=>showPage(index+1);
  byId('closeBook').onclick=()=>book.close();
  book.addEventListener('click',e=>{
    if(e.target!==book)return;
    const rect=book.getBoundingClientRect();
    if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)book.close();
  });
})();
