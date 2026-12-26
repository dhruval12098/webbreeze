import 'server-only';

export const PAGE_SIZE = 200;

// Newest first, one page at a time: ?page=2 gives the next rows and "more" says whether any are left.
// Give it a query that has no order yet. The browser side is loadAll() in app/lib/apiClient.js.
export async function listPage(request, query) {
  const asked = Number.parseInt(new URL(request.url).searchParams.get('page'), 10);
  const page = Math.min(Math.max(asked || 1, 1), 10000);
  const from = (page - 1) * PAGE_SIZE;
  const { data, error } = await query
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .range(from, from + PAGE_SIZE); // one row extra, to know whether there is a next page
  if (error) return { error };
  return { rows: data.slice(0, PAGE_SIZE), more: data.length > PAGE_SIZE };
}
