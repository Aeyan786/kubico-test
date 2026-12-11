import dotenv from 'dotenv';

dotenv.config({ quiet: true });

const required = [
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'STUDIO_URL',
  'PORTAL_URL',
];

const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

const trimSlash = (url) => url.replace(/\/+$/, '');

const env = {
  port: Number(process.env.PORT) || 5000,
  isProduction: process.env.NODE_ENV === 'production',
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  },
  // Frontend base URLs: used for CORS and for the links in invite/reset emails.
  studioUrl: trimSlash(process.env.STUDIO_URL),
  portalUrl: trimSlash(process.env.PORTAL_URL),
};

export default env;
