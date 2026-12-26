import { json } from '@/server/http';
import { adminRoute } from '@/server/session';

export const GET = adminRoute(async (request, context, { admin }) => json({ success: true, admin }));
