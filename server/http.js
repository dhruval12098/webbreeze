import 'server-only';

export const json = (body, status = 200, headers) => Response.json(body, { status, headers });
export const fail = (error, status = 400) => json({ success: false, error }, status);

// Details go to the server log only; visitors get a plain message.
export function serverError(error, context = 'Request failed') {
  console.error(`${context}:`, error?.message || error);
  return fail('Something went wrong. Please try again.', 500);
}

// Keep only the listed fields, so a request cannot set anything else.
export const pick = (source, fields) =>
  Object.fromEntries(fields.filter((f) => source?.[f] !== undefined).map((f) => [f, source[f]]));

// The login cookie is sent by the browser on its own, so a change must come from our own pages.
// Browsers always name the page's address when something is changed; Razorpay's servers send none.
function fromOtherSite(request) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return false;
  const origin = request.headers.get('origin');
  if (!origin) return ['cross-site', 'same-site'].includes(request.headers.get('sec-fetch-site'));
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  return !URL.canParse(origin) || new URL(origin).host !== host;
}

// Wraps a route so that bad input and unexpected errors are answered safely.
export const route = (handler) => async (request, context) => {
  try {
    if (fromOtherSite(request)) return fail('This request did not come from our website', 403);
    return await handler(request, context);
  } catch (error) {
    if (error instanceof SyntaxError) return fail('Invalid request', 400);
    return serverError(error, `${request.method} ${new URL(request.url).pathname}`);
  }
};
