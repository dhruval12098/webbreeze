// Loaded into the test server: sends Razorpay and Google calls to the mock and blocks every other outside host.
const PORT = process.env.MOCK_PORT || 54399; // the build always says 54399; each group of tests has its own mock
const http = require('http'), https = require('https');
https.request = function (o, ...r) {
  const host = typeof o === 'string' ? new URL(o).hostname : o.hostname || o.host || '';
  if (host.startsWith('api.razorpay.com')) {
    const { agent, agents, ...x } = o;
    return http.request({ ...x, protocol: 'http:', hostname: '127.0.0.1', host: '127.0.0.1', port: PORT, headers: { ...x.headers, host: 'mock' } }, ...r);
  }
  const google = { 'oauth2.googleapis.com': '/google/token', 'www.googleapis.com': '/google/userinfo' }[host];
  if (google) return http.request({ ...r[0], protocol: 'http:', hostname: '127.0.0.1', host: '127.0.0.1', port: PORT, path: google, agent: undefined }, ...r.slice(1));
  throw new Error('OFFLINE TEST: blocked outbound call to ' + host);
};
const realFetch = globalThis.fetch;
globalThis.fetch = (input, init) => {
  const { hostname } = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
  if (hostname !== '127.0.0.1') throw new Error('OFFLINE TEST: blocked outbound fetch to ' + hostname);
  if (typeof input === 'string' || input instanceof URL) input = String(input).replace(':54399/', `:${PORT}/`);
  else if (input.url.includes(':54399/')) input = new Request(input.url.replace(':54399/', `:${PORT}/`), input);
  return realFetch(input, init);
};
