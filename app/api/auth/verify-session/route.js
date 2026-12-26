import { json } from '@/server/http';
import { publicUser } from '@/server/accounts';
import { userRoute } from '@/server/session';

export const GET = userRoute(async (request, context, { user }) => json({ success: true, user: publicUser(user) }));
