const publicOrigin = 'https://nilabro-saha.github.io';
const goatCounterEndpoint = /^https:\/\/[a-z0-9-]+\.goatcounter\.com\/count$/;

export function setupAnalytics(endpoint) {
  if (location.origin !== publicOrigin || typeof endpoint !== 'string' || !goatCounterEndpoint.test(endpoint)) return;

  const beacon = document.createElement('script');
  beacon.src = 'https://gc.zgo.at/count.js';
  beacon.async = true;
  beacon.dataset.goatcounter = endpoint;
  document.head.append(beacon);
}
