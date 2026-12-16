// Preserve the studio player during section navigation. The HTML entry pages
// also let GitHub Pages open each clean URL directly from outside the site.
(() => {
  if (/^\/how-it-works(?:\.html)?\/?$/.test(location.pathname) && location.hash === '#faq') {
    location.replace('/faq' + location.search);
    return;
  }
  const studio = document.querySelector('main#top');
  const paths = studio
    ? {top:'/',sessions:'/sessions',compare:'/compare',rates:'/rates',pack:'/pack',writing:'/writing',vocals:'/vocals',mixing:'/mixing'}
    : {};
  const pathFor = id => Object.hasOwn(paths,id) ? paths[id] : null;
  const titles = {sessions:'Studio sessions',compare:'Hear the difference',rates:'Studio rates',
    pack:'Late Night Situations, Vol. 1',writing:'Songwriting rates',vocals:'Recorded vocal rates',mixing:'Vocal mixing rates'};
  const idFor = path => Object.keys(paths).find(id => paths[id] === path);
  const compact = new URLSearchParams(location.search).get('layout') === 'compact';
  const target = id => document.getElementById(compact && id === 'sessions' ? 'rates' : id);
  const focus = node => {
    if (!node.hasAttribute('tabindex')) node.tabIndex = -1;
    node.focus({preventScroll:true});
  };
  function move(id, instant, takeFocus) {
    const el = target(id);
    if (!el) return;
    document.title = id === 'top' ? 'Deric Music — Songwriting, vocals & mixing' : titles[id] + ' — Deric Music';
    window.dispatchEvent(new Event('studio:route'));
    if (el.matches('#packages details')) el.open = true;
    if (takeFocus) focus(el.querySelector(':scope > summary') || el);
    const behavior = instant ? 'instant' : 'auto';
    if (id === 'top') window.scrollTo({top:0, behavior});
    else el.scrollIntoView({block:'start',behavior});
  }
  function restore() {
    const hash = location.hash.slice(1);
    const legacy = pathFor(hash);
    if (legacy) history.replaceState(history.state,'',legacy+location.search);
    const id = legacy ? hash : idFor(location.pathname.replace(/\.html$/,''));
    if (id && id !== 'top') move(id,true,false);
    if (legacy && id === 'top') move(id,true,false);
  }
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target || a.hasAttribute('download') || a.origin !== location.origin) return;
    if (a.getAttribute('href') === '#main' && document.getElementById('main')) {
      e.preventDefault();
      const main = document.getElementById('main');
      focus(main);
      main.scrollIntoView();
      return;
    }
    const id = idFor(a.pathname);
    if (!id || !target(id) || a.hash || a.search) return;
    e.preventDefault();
    const next = paths[id] + (compact ? '?layout=compact' : '');
    if (location.pathname+location.search+location.hash !== next) history.pushState(null,'',next);
    move(id,false,true);
  });
  window.addEventListener('hashchange',restore);
  window.addEventListener('popstate',()=>{
    const id = idFor(location.pathname);
    if (id && !location.hash) move(id,true,false);
  });
  restore();
  // Settle deep links after the font and record sleeve have their final sizes.
  const initial = idFor(location.pathname);
  if (initial && initial !== 'top') {
    const startY = scrollY;
    window.addEventListener('load',()=>{
      if (idFor(location.pathname)===initial && Math.abs(scrollY-startY)<4) move(initial,true,false);
    },{once:true});
  }
})();
