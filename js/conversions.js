/* Conversion tags load only with visitor permission, on the configured production host.
   Contact/project fields are never included. Preview traffic does not load vendor tags. */
document.addEventListener('DOMContentLoaded', () => {
  const config = window.DERIC_TRACKING_CONFIG || {};
  const onProduction = (config.productionHosts || []).includes(location.hostname);
  const ga4Id = /^G-[A-Z0-9]+$/.test(config.ga4Id || '') ? config.ga4Id : '';
  const pixelId = /^\d{6,25}$/.test(config.metaPixelId || '') ? config.metaPixelId : '';
  const available = onProduction && Boolean(ga4Id || pixelId);
  const packageServices = {
    'custom-hook':'writing','full-songwriting':'writing','full-record':'vocals','feature':'vocals',
    'lead-mix':'engineering','stacked-mix':'engineering','mix-master':'engineering',
    'vocal-mix':'engineering','vocal-edit':'engineering'
  };
  const pageInfo = () => ({
    page_location:location.origin + location.pathname,
    page_referrer:document.referrer ? new URL(document.referrer).origin : '',
    page_title:document.title
  });
  const preferenceKey = 'deric-measurement-v1';
  const comparisonKey = 'deric-comparison-v1';
  const visitGap = 30 * 60 * 1000;
  const returnWindow = 90 * 24 * 60 * 60 * 1000;
  const stages = ['raw','mixed','mastered'];
  let memory = {};
  const protectedBrowser = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  let consent = false;
  let started = false;
  const counted = new Set();
  try { consent = JSON.parse(localStorage.getItem(preferenceKey) || 'null')?.allowed === true; } catch (_) {}
  if (protectedBrowser) consent = false;
  function clearComparison() {
    memory = {};
    try { localStorage.removeItem(comparisonKey); } catch (_) {}
  }
  if (!consent) clearComparison();
  function visit() {
    let state = memory;
    try { state = JSON.parse(localStorage.getItem(comparisonKey)) || {}; } catch (_) {}
    const age = Date.now() - state.last;
    if (!Number.isFinite(age) || age < 0 || age >= returnWindow) {
      clearComparison();
      return {};
    }
    return age >= visitGap ? {returning:true} : state;
  }
  function remember(state) {
    memory = state;
    try { localStorage.setItem(comparisonKey,JSON.stringify(memory)); } catch (_) {}
  }
  function start() {
    if (!available || !consent || started) return;
    started = true;
    if (ga4Id) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'default', {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      window.gtag('js', new Date());
      // The Google tag owns the initial view. Only client-side route changes need a manual view.
      window.gtag('config', ga4Id, {...pageInfo(),cookie_domain:location.hostname,send_page_view:true,allow_google_signals:false,allow_ad_personalization_signals:false});
      const tag = document.createElement('script');
      tag.async = true; tag.src = 'https://www.googletagmanager.com/gtag/js?id=' + ga4Id;
      document.head.append(tag);
    }
    if (pixelId) {
      const fbq = window.fbq = window.fbq || function () { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
      fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = fbq.queue || [];
      fbq('consent', 'grant');
      fbq('set', 'autoConfig', false, pixelId);
      fbq('init', pixelId);
      fbq('track', 'PageView');
      const tag = document.createElement('script');
      tag.async = true; tag.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.append(tag);
    }
  }
  function storePreference(allowed, save=true) {
    consent = allowed && !protectedBrowser;
    if (ga4Id) window['ga-disable-' + ga4Id] = !consent;
    if (save) {
      try { localStorage.setItem(preferenceKey, JSON.stringify({allowed:consent,updated:new Date().toISOString()})); } catch (_) {}
    }
    if (consent) {
      if (started) {
        window.gtag?.('consent', 'update', {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        window.fbq?.('consent', 'grant');
      }
      start();
    }
    else {
      clearComparison();
      window.gtag?.('consent', 'update', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      window.fbq?.('consent', 'revoke');
    }
  }
  // Respect a withdrawal in other tabs without reloading or interrupting playback.
  window.addEventListener('storage', event=>{
    if (event.key !== preferenceKey && event.key !== null) return;
    let allowed = false;
    try { allowed = JSON.parse(event.newValue)?.allowed === true; } catch (_) {}
    storePreference(allowed,false);
    renderStatus();
    document.getElementById('measurement-preferences')?.remove();
  });
  const privacyPage = /^\/privacy(?:\.html)?\/?$/.test(location.pathname);
  const optOut = privacyPage && new URLSearchParams(location.search).get('measurement') === 'off';
  if (optOut) {
    storePreference(false);
    history.replaceState(history.state,'',location.pathname);
  }
  const status = document.querySelector('[data-measurement-status]');
  function renderStatus() {
    if (!status || !available) return;
    let saved = false;
    try { saved = JSON.parse(localStorage.getItem(preferenceKey))?.allowed === false; } catch (_) {}
    status.hidden = false;
    status.textContent = consent ? 'Analytics is on in this browser.' :
      protectedBrowser || saved ? 'Analytics is off in this browser.' :
      optOut ? 'Analytics is off for this page. Your browser couldn’t save the choice.' :
      'Analytics is off unless you allow it.';
  }
  renderStatus();
  document.querySelectorAll('[data-tracking-settings]').forEach(button => {
    button.hidden = !available || protectedBrowser;
    button.addEventListener('click', () => openPreferences(button));
  });
  function openPreferences(opener) {
    let bar = document.getElementById('measurement-preferences');
    if (!bar) {
      bar = document.createElement('section');
      bar.id = 'measurement-preferences';
      bar.setAttribute('aria-label','Measurement preferences');
      bar.innerHTML = `
        <div class="measure-copy">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">
            <path d="M21.5 12A9.5 9.5 0 1 1 12 2.5a5 5 0 0 0 4.4 5.2 5 5 0 0 0 5.1 4.3Z"/><path stroke-width="2.8" d="M7.5 10h.01M11 16h.01M15.5 13h.01M19 4h.01"/>
          </svg>
          <span>Allow Google Analytics cookies?</span>
          <a href="/privacy">Privacy</a>
        </div>
        <div class="measure-actions">
          <button type="button" data-measure="no">Decline</button>
          <button type="button" data-measure="yes">Allow</button>
        </div>`;
      document.body.append(bar);
      bar.querySelectorAll('[data-measure]').forEach(button=>button.addEventListener('click',()=>{
        storePreference(button.dataset.measure === 'yes');
        renderStatus();
        bar.hidden = true;
        if (bar.returnFocus) bar.returnFocus.focus({preventScroll:true});
      }));
    }
    bar.hidden = false;
    bar.returnFocus = opener;
    if (opener) bar.querySelector('button').focus({preventScroll:true});
  }
  let saved = false;
  try { saved = localStorage.getItem(preferenceKey) !== null; } catch (_) {}
  if (available && !saved && !protectedBrowser && !privacyPage) openPreferences();
  start();
  let lastPath = location.pathname;
  window.addEventListener('studio:route', () => {
    if (lastPath === location.pathname) return;
    lastPath = location.pathname;
    if (available && consent && started && ga4Id) window.gtag('event', 'page_view', pageInfo());
  });
  function measure(event,fields) {
    if (!available || !consent || !started) return;
    if (ga4Id) window.gtag('event',event,{...pageInfo(),...fields});
    if (pixelId) window.fbq('trackCustom',event,fields);
  }
  if (typeof player !== 'undefined') player.addEventListener('playing',()=>{
    // Count a playback once until the source changes or the track finishes.
    if (played) return;
    played=true;
    const track=decodeURIComponent(new URL(player.currentSrc).pathname.split('/').pop())
      .replace(/\.mp3$/i,'').replace(/[^a-z0-9]+/gi,'_').toLowerCase().slice(0,64);
    measure('audio_play',{clip:track});
  });
  let played=false;
  if (typeof player !== 'undefined') {
    for (const event of ['loadstart','ended']) player.addEventListener(event,()=>{played=false});
  }
  window.addEventListener('studio:compare',({detail})=>{
    if (!available || !consent || !started) return;
    const playing = detail==='play';
    const stage = playing ? document.querySelector('#compare [data-stage][aria-pressed="true"]')?.dataset.stage : detail;
    if (!stages.includes(stage)) return;
    const state = visit();
    const fields = {clip:'mix_comparison',mix_version:stage};
    if (playing) measure('audio_play',fields);
    else measure('mix_switch',fields);
    // Count the first observed playback or live switch, never a paused selection.
    if (!state.last) {
      measure('comparison_visit',fields);
      if (state.returning) measure('comparison_return',fields);
    }
    const heard = new Set((Array.isArray(state.heard)?state.heard:[]).filter(s=>stages.includes(s)));
    if (!heard.has(stage)) {
      heard.add(stage);
      measure('comparison_stage',fields);
      if (heard.size===stages.length) measure('comparison_all_three',{clip:'mix_comparison'});
    }
    remember({...state,heard:[...heard],last:Date.now()});
  });
  function afterComparison(kind,fields) {
    if (!available || !consent || !started) return;
    const state = visit();
    if (!state.last || state[kind]) return;
    measure('comparison_'+kind,{...fields,clip:'mix_comparison'});
    remember({...state,[kind]:true});
  }
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-package]');
    if (!el || !Object.hasOwn(packageServices,el.dataset.package)) return;
    const fields={service_category:packageServices[el.dataset.package],service_package:el.dataset.package};
    if (el.matches('button')) measure('package_select',fields);
    if (el.matches('a') && ['https://book.stripe.com','https://buy.stripe.com'].includes(el.origin)) {
      measure('checkout_click',fields);
      afterComparison('checkout',fields);
    }
  });
  window.addEventListener('deric:inquiry-sent', event => {
    const {service, packageKey, inquiryId} = event.detail || {};
    if (!available || !consent || !['writing','vocals','engineering','custom','unsure'].includes(service) || !/^lead-[a-zA-Z0-9-]{8,80}$/.test(inquiryId || '') || counted.has(inquiryId)) return;
    counted.add(inquiryId);
    start();
    const matchedPackage = Object.hasOwn(packageServices, packageKey || '') && packageServices[packageKey] === service ? packageKey : '';
    const googleDetails = {service_category:service,lead_source:'website_inquiry'};
    const metaDetails = {content_category:service};
    if (matchedPackage) { googleDetails.service_package = matchedPackage; metaDetails.content_name = matchedPackage; }
    if (ga4Id) window.gtag('event', 'generate_lead', {...pageInfo(),...googleDetails});
    afterComparison('inquiry',googleDetails);
    if (pixelId) window.fbq('track', 'Lead', metaDetails, {eventID:inquiryId});
  });
});
