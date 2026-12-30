(function () {
  'use strict';

  const config = window.TarotToyConfig;
  const authorMid = /^[1-9][0-9]{0,19}$/.test(config.authorMid) ? config.authorMid : '';
  let canNavigate = false;
  let canReadRelation = false;
  let relation = null;
  let readingRelation = false;
  let activeView;

  function visible(view) {
    return view && view.content.isConnected && !document.getElementById('overlay').hidden;
  }

  function renderRelation() {
    if (!visible(activeView)) return;
    if (relation === 'author') activeView.note.textContent = '这是你的事务所。';
    else if (relation === 'following') activeView.note.textContent = '你已关注 UP 主。谢谢你回来玩！';
    else activeView.note.textContent = '在 B 站主页点「关注」，下次再来推门见牌。';
    activeView.note.classList.toggle('is-followed', relation === 'following');
  }

  async function refreshRelation() {
    if (!canReadRelation || readingRelation) return;
    readingRelation = true;
    try {
      const result = await window.toy.getAuthorRelation();
      const data = result && result.status === 'ok' ? result.data : null;
      relation = data && data.isAuthor === true ? 'author' : data && data.isFollowing === true ? 'following' : null;
    } catch (_) { relation = null; }
    finally { readingRelation = false; }
    renderRelation();
  }

  function checkOnReturn() {
    if (!document.hidden && visible(activeView) && activeView.awaitingReturn) {
      activeView.awaitingReturn = false;
      refreshRelation();
    }
  }

  async function supports(sdk, name) {
    try { return typeof sdk[name] === 'function' && await sdk.isSupport(name) === true; }
    catch (_) { return false; }
  }

  function prepare(onReady) {
    const init = async function () {
      const sdk = window.toy;
      if (!sdk) return;
      const results = await Promise.all([supports(sdk, 'navigate'), supports(sdk, 'getAuthorRelation')]);
      [canNavigate, canReadRelation] = results;
      await refreshRelation();
      onReady();
    };
    if (window.toy) init();
    else document.getElementById('toy-sdk').addEventListener('load', init, { once: true });
    window.addEventListener('focus', checkOnReturn);
    document.addEventListener('visibilitychange', checkOnReturn);
  }

  function node(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text) element.textContent = text;
    return element;
  }

  function addAuthorLink(view) {
    const link = node('a', 'toy-author-link', '去UP主主页');
    link.href = 'https://space.bilibili.com/' + authorMid;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.addEventListener('click', function (event) {
      view.awaitingReturn = true;
      if (!canNavigate || view.webOnly) return;
      event.preventDefault();
      if (view.navigating) return;
      view.navigating = true;
      const fallback = function () {
        view.webOnly = true;
        link.textContent = '打开网页版主页';
        view.note.textContent = '站内跳转暂不可用，可以打开网页版主页。';
      };
      try {
        Promise.resolve(window.toy.navigate({ type: 'space', id: authorMid })).catch(fallback)
          .finally(function () { view.navigating = false; });
      } catch (_) {
        view.navigating = false;
        fallback();
      }
    });
    view.content.appendChild(link);
  }

  function present(body, afterReading, close) {
    const art = node('div', 'follow-hero');
    art.setAttribute('aria-hidden', 'true');
    art.appendChild(node('span', 'follow-hero-card follow-hero-left'));
    art.appendChild(node('span', 'follow-hero-card follow-hero-right'));
    body.appendChild(art);

    const content = node('div', 'follow-content toy-support-content');
    content.appendChild(node('h3', 'follow-title', afterReading ? '喜欢这次占星吗？' : '关注事务所'));
    content.appendChild(node('p', 'toy-author-name', config.authorName));
    const note = node('p', 'toy-author-note', '打开 B 站主页，即可关注作者。');
    note.setAttribute('aria-live', 'polite');
    content.appendChild(note);

    const view = { content, note };
    activeView = view;
    if (authorMid) addAuthorLink(view);
    const back = node('button', 'secondary toy-support-back', afterReading ? '继续看签文' : '返回事务所');
    back.type = 'button';
    back.addEventListener('click', close);
    content.appendChild(back);
    body.appendChild(content);
    renderRelation();
    refreshRelation();
  }

  function mayInvite() {
    return Boolean(authorMid) && relation !== 'following' && relation !== 'author';
  }

  window.TarotToySupport = { mayInvite, prepare, present };
})();
