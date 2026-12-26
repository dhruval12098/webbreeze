// The login itself is a cookie that page scripts cannot read. What is kept here is only who is logged in,
// so pages know whom to show and whether asking the server is worth it.
const KEYS = { guest: 'user_user_data', admin: 'admin_user_data' };
// Older versions of the site kept the login token here.
const OLD_KEYS = ['user_auth_token', 'user_token_expires', 'admin_auth_token', 'admin_token_expires'];

export const saveUser = (user) => {
  localStorage.setItem(user.isAdmin ? KEYS.admin : KEYS.guest, JSON.stringify(user));
};

export const savedUser = (kind) => {
  OLD_KEYS.forEach((key) => localStorage.removeItem(key));
  try {
    return JSON.parse(localStorage.getItem(KEYS[kind]) || 'null');
  } catch {
    return null;
  }
};

export const forgetUser = (kind) => localStorage.removeItem(KEYS[kind]);
