(() => {
  const actions = document.querySelector('[data-pack-checkout]');
  if (!actions) return;

  // Set after the published Payhip product and its instant delivery are verified.
  const checkoutUrl = '';
  if (!checkoutUrl) return;

  const url = new URL(checkoutUrl);
  if (url.origin !== 'https://payhip.com' || url.pathname !== '/buy' || !url.searchParams.get('link')) return;

  const buy = actions.querySelector('[data-pack-buy]');
  buy.href = url.href;
  buy.hidden = false;
  actions.querySelector('[data-pack-pending]').hidden = true;
})();
