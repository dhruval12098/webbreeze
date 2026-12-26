// Creates an admin login. Settings come from the environment; nothing secret is kept in this file.
//   node --env-file=.env.development.local scripts/create-admin.js
// Needs NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, NEW_ADMIN_EMAIL, NEW_ADMIN_PASSWORD and NEW_ADMIN_NAME.
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';

const { NEXT_PUBLIC_SUPABASE_URL: url, SUPABASE_SERVICE_ROLE_KEY: key, NEW_ADMIN_EMAIL: email, NEW_ADMIN_PASSWORD: password, NEW_ADMIN_NAME: name } = process.env;
if (!url || !key || !email || !password || !name) throw new Error('One of the settings listed at the top of this file is missing');
if (password.length < 14) throw new Error('Use a password of at least 14 characters');

const { error } = await createClient(url, key).from('admins').insert([{ email, name, password_hash: await bcrypt.hash(password, 12) }]);
if (error) throw new Error(error.code === '23505' ? 'An admin with this email already exists' : error.message);
console.log(`Admin created in ${new URL(url).hostname}`);
