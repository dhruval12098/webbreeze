import 'server-only';
import { db } from './db';
import { fail, json, pick, route, serverError } from './http';
import { adminRoute } from './session';

// Sections that have exactly one row, such as "Our story": anyone can read, only an admin can save.
export function singleRowSection(table, fields, { required = [], timestamps = false } = {}) {
  const GET = route(async () => {
    const { data, error } = await db.from(table).select('*').limit(1);
    if (error) return serverError(error, `Reading ${table}`);
    return json({ success: true, data: data[0] || null });
  });

  const POST = adminRoute(async (request) => {
    const values = pick(await request.json(), fields);
    if (required.some((f) => !values[f])) return fail(`Missing required fields: ${required.join(', ')}`);
    if (timestamps) values.updated_at = new Date().toISOString();

    const { data: existing, error: findError } = await db.from(table).select('id').limit(1);
    if (findError) return serverError(findError, `Reading ${table}`);
    const { data, error } = existing.length
      ? await db.from(table).update(values).eq('id', existing[0].id).select()
      : await db.from(table).insert([values]).select();
    if (error) return serverError(error, `Saving ${table}`);
    return json({ success: true, data: data[0] });
  });

  return { GET, POST };
}
