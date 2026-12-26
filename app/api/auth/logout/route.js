import { json, route } from '@/server/http';
import { endUserSession } from '@/server/session';

export const POST = route(async (request) => json({ success: true, message: 'Logged out successfully' }, 200, await endUserSession(request)));
