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
  const protectedBrowser = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  let consent = false;
  let started = false;
  const counted = new Set();
  try { consent = JSON.parse(localStorage.getItem(preferenceKey) || 'null')?.allowed === true; } catch (_) {}
  if (protectedBrowser) consent = false;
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
  function storePreference(allowed) {
    consent = allowed && !protectedBrowser;
    if (ga4Id) window['ga-disable-' + ga4Id] = !consent;
    try { localStorage.setItem(preferenceKey, JSON.stringify({allowed:consent,updated:new Date().toISOString()})); } catch (_) {}
    if (consent) {
      if (started) {
        window.gtag?.('consent', 'update', {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
        window.fbq?.('consent', 'grant');
      }
      start();
    }
    else {
      window.gtag?.('consent', 'update', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
      window.fbq?.('consent', 'revoke');
    }
  }
  document.querySelectorAll('[data-tracking-settings]').forEach(button => {
    button.hidden = !available || protectedBrowser;
    button.addEventListener('click', () => openPreferences());
  });
  function openPreferences() {
    let dialog = document.getElementById('measurement-preferences');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'measurement-preferences'; dialog.className = 'tracking-dialog';
      dialog.setAttribute('aria-labelledby', 'measurement-title');
      dialog.innerHTML = '<h2 id="measurement-title">Measurement preferences</h2><p>With your permission, Google Analytics uses cookies to count visits, listens, checkout clicks and completed inquiries. Your contact details and project notes stay out of these events.</p><p>Your inquiry works either way. <a href="/privacy">Read the privacy details</a>.</p><div class="form-actions"><button type="button" class="button button-secondary" data-measure="no">Essential only</button><button type="button" class="button" data-measure="yes">Allow measurement</button></div>';
      document.body.append(dialog);
      dialog.querySelectorAll('[data-measure]').forEach(button=>button.addEventListener('click',()=>{ storePreference(button.dataset.measure==='yes'); dialog.close(); }));
      dialog.addEventListener('cancel',()=>storePreference(false));
    }
    dialog.showModal();
  }
  let saved = false;
  try { saved = localStorage.getItem(preferenceKey) !== null; } catch (_) {}
  if (available && !saved && !protectedBrowser && !/^\/privacy(?:\.html)?\/?$/.test(location.pathname)) openPreferences();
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
    if (detail==='play') measure('audio_play',{clip:'mix_comparison'});
    if (detail==='rough'|| detail==='final') measure('mix_switch',{mix_version:detail});
  });
  document.addEventListener('click',event=>{
    const el=event.target.closest('[data-package]');
    if (!el || !Object.hasOwn(packageServices,el.dataset.package)) return;
    const fields={service_category:packageServices[el.dataset.package],service_package:el.dataset.package};
    if (el.matches('button')) measure('package_select',fields);
    if (el.matches('a') && ['https://book.stripe.com','https://buy.stripe.com'].includes(el.origin))
      measure('checkout_click',fields);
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
    if (pixelId) window.fbq('track', 'Lead', metaDetails, {eventID:inquiryId});
  });
});
