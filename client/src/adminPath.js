/** Secret admin URL; must match server ADMIN_PATH. Never linked from the public UI. */
const raw = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_ADMIN_PATH) || '/change-this-secret-path';
export const adminPath = String(raw).replace(/\/+$/, '') || '/change-this-secret-path';
