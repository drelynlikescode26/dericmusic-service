/* Shared inquiry and homepage behavior. No personal form data is stored in the browser. */
document.addEventListener('DOMContentLoaded', () => {
  // Preserve campaign labels across the homepage -> inquiry path.
  // Do not store query strings, click identifiers, or contact/project fields.
  const query = new URLSearchParams(window.location.search);
  const campaignFields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  let campaign = {};
  const cleanCampaign = value => typeof value === 'string' ? value.trim().slice(0, 150) : '';
  try {
    if (campaignFields.some(key => query.has(key))) {
      campaignFields.forEach(key => {
        if (query.get(key)) campaign[key] = cleanCampaign(query.get(key));
      });
      sessionStorage.setItem('deric-campaign', JSON.stringify(campaign));
    } else {
      const saved = JSON.parse(sessionStorage.getItem('deric-campaign') || '{}');
      campaignFields.forEach(key => {
        if (typeof saved?.[key] === 'string') campaign[key] = cleanCampaign(saved[key]);
      });
    }
  } catch (_) { /* Inquiries still work if browser storage is disabled. */ }

  const form = document.getElementById('project-form');
  if (!form) return;
  form.noValidate = true;
  const project = document.getElementById('step-project');
  const contact = document.getElementById('step-contact');
  const next = document.getElementById('inquiry-next');
  const back = document.getElementById('inquiry-back');
  const send = document.getElementById('inquiry-send');
  const status = document.getElementById('inquiry-status');
  const progressProject = document.getElementById('progress-project');
  const progressContact = document.getElementById('progress-contact');
  const endpoint = window.DERIC_INQUIRY_CONFIG?.endpoint || '';
  const connected = /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(endpoint);
  let sending = false;
  let completed = false;
  const originalSendLabel = send.innerHTML;
  const inquiryId = 'lead-' + (window.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12));
  if (!connected) {
    document.getElementById('inquiry-unavailable').hidden = false;
    send.disabled = true;
    send.textContent = 'Currently unavailable';
  } else {
    form.action = endpoint;
  }
  // Extend this list only when a future service is ready to accept inquiries.
  const serviceKeys = ['writing', 'vocals', 'engineering', 'custom', 'unsure'];
  if(query.get('layout')==='compact'){
    document.querySelectorAll('a[href="./"],a[href="/"],a[href="/pack"],a[href="/rates"]').forEach(a=>a.search='?layout=compact');
    document.querySelector('nav a').textContent='Services';
    document.querySelector('nav a').href='/rates?layout=compact';
    document.querySelector('nav a:nth-child(2)').remove();
  }
  const preferred = query.get('need');
  if (serviceKeys.includes(preferred)) form.querySelector('input[value="' + preferred + '"]').checked = true;

  const packages = {
    'custom-hook': { name: 'Custom Hook', service: 'writing' },
    'full-songwriting': { name: 'Full Songwriting', service: 'writing' },
    'full-record': { name: 'Full Record', service: 'vocals' },
    'feature': { name: 'Feature / Custom Verse', service: 'vocals' },
    'lead-mix': { name: 'Lead Vocal Mix', service: 'engineering' },
    'stacked-mix': { name: 'Stacked Vocal Mix', service: 'engineering' },
    'mix-master': { name: 'Vocal Mix & Master', service: 'engineering' },
    'vocal-mix': { name: 'Vocal Mixing', service: 'engineering' },
    'vocal-edit': { name: 'Editing & Tuning', service: 'engineering' }
  };
  const rates = {'custom-hook':100,'full-songwriting':200,feature:150,'full-record':275,'lead-mix':45,'stacked-mix':80,'mix-master':125};
  const packageField = document.getElementById('package-field');
  const packageChoice = document.getElementById('package-choice');
  const packageSummary = document.getElementById('package-summary');
  function selectedPackage() {
    const key = packageChoice?.value || '';
    const choice = Object.hasOwn(packages, key) ? packages[key] : null;
    const service = form.querySelector('[name="service"]:checked')?.value;
    return choice && choice.service === service ? { key, ...choice } : null;
  }
  function updatePackageSummary() {
    if (!packageSummary) return;
    const choice = selectedPackage();
    packageSummary.hidden = !choice || !project.hidden;
    packageSummary.textContent = choice ? choice.name + (rates[choice.key] ? ' · $'+rates[choice.key] : '') : '';
  }
  function updatePackages(requested = '') {
    if (!packageField || !packageChoice) return;
    const service = form.querySelector('[name="service"]:checked')?.value;
    const current = requested || packageChoice.value;
    const choices = Object.entries(packages).filter(([, value]) => value.service === service);
    packageField.hidden = choices.length === 0;
    packageChoice.disabled = choices.length === 0;
    packageChoice.replaceChildren(new Option('Help me choose', ''));
    choices.forEach(([key, value]) => packageChoice.add(new Option(value.name + (rates[key] ? ' · $' + rates[key] : ''), key)));
    packageChoice.value = choices.some(([key]) => key === current) ? current : '';
    updatePackageSummary();
  }
  const requestedPackage = query.get('package') || '';
  if (Object.hasOwn(packages, requestedPackage)) {
    form.querySelector('[name="service"][value="' + packages[requestedPackage].service + '"]').checked = true;
  }
  updatePackages(requestedPackage);
  form.querySelectorAll('[name="service"]').forEach(input => input.addEventListener('change', () => updatePackages()));
  packageChoice?.addEventListener('change', updatePackageSummary);

  function showStep(step) {
    const first = step === 1;
    project.hidden = !first;
    contact.hidden = first;
    contact.disabled = first;
    progressProject.toggleAttribute('aria-current', first);
    progressContact.toggleAttribute('aria-current', !first);
    (first ? progressProject : progressContact).setAttribute('aria-current', 'step');
    updatePackageSummary();
    (first ? project : contact).querySelector('legend').focus({preventScroll:true});
    form.scrollIntoView({block:'start',behavior:'instant'});
    status.textContent = '';
  }
  function validFields(group, report = true) {
    for (const field of group.querySelectorAll('input,textarea,select')) {
      if (field.required && (field.type === 'text' || field.tagName === 'TEXTAREA')) {
        field.setCustomValidity(field.value.trim() ? '' : 'Please enter a few details here.');
      }
      if (!field.checkValidity()) { if (report) field.reportValidity(); return false; }
    }
    return true;
  }
  next.addEventListener('click', () => { if (validFields(project)) showStep(2); });
  back.addEventListener('click', () => showStep(1));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || completed) return;
    if (!validFields(project, false)) { showStep(1); validFields(project); return; }
    if (contact.hidden) { showStep(2); return; }
    if (!validFields(contact)) return;
    if (!connected) {
      status.textContent = 'The form is unavailable. Please email contact@dericmusic.com with your project details.';
      return;
    }
    if (form.elements._gotcha.value) return;
    sending = true;
    send.disabled = true;
    back.disabled = true;
    send.textContent = 'Sending…';
    status.textContent = 'Sending your project details…';
    const data = new FormData(form);
    const budgetField = form.elements.budget;
    if (budgetField?.value) data.set('budget', budgetField.selectedOptions[0].textContent);
    Object.entries(campaign).forEach(([key, value]) => data.set(key, value));
    data.set('source_page', window.location.pathname);
    data.set('_subject', 'New service inquiry | Deric Music');
    data.set('inquiry_type', 'service_project');
    data.set('inquiry_id', inquiryId);
    const packageSelection = selectedPackage();
    data.delete('package');
    if (packageSelection) {
      data.set('package_key', packageSelection.key);
      data.set('package_name', packageSelection.name);
      data.set('_subject', packageSelection.name + ' inquiry | Deric Music');
    }
    if (!data.get('utm_source')) data.set('utm_source', 'direct_or_unattributed');
    try {
      const referringHost = document.referrer ? new URL(document.referrer).hostname : '';
      if (referringHost && referringHost !== window.location.hostname) data.set('referral_host', referringHost);
    } catch (_) { /* Referral information is optional. */ }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const response = await fetch(endpoint, {
        method: 'POST', body: data, headers: { Accept: 'application/json' }, signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.ok !== true) throw new Error('Submission not confirmed');
      completed = true;
      form.hidden = true;
      const success = document.getElementById('inquiry-success');
      const reference = document.getElementById('inquiry-reference');
      if (reference) {
        reference.textContent = inquiryId;
        reference.parentElement.hidden = false;
      }
      const followUp = document.getElementById('inquiry-follow-up-link');
      if (followUp) {
        const subject = 'Follow-up on ' + inquiryId + ' | Deric Music';
        followUp.href = 'mailto:contact@dericmusic.com?subject=' + encodeURIComponent(subject);
      }
      success.hidden = false;
      success.focus();
      form.reset();
      // Local hook for future consent-aware conversion tracking. Contains no personal details.
      window.dispatchEvent(new CustomEvent('deric:inquiry-sent', { detail: { service: data.get('service'), packageKey: packageSelection?.key || '', inquiryId } }));
    } catch (_) {
      status.textContent = 'We couldn’t confirm delivery. Your details are still here. You can try again or email contact@dericmusic.com.';
      status.focus();
    } finally {
      clearTimeout(timer);
      sending = false;
      send.disabled = !connected;
      back.disabled = false;
      send.innerHTML = originalSendLabel;
    }
  });
});
