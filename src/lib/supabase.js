import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

function isSecretKey(value) {
  if (value.startsWith('sb_secret_')) return true;
  try {
    const payload = value.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).role === 'service_role';
  } catch {
    return false;
  }
}

function findConfigProblem() {
  if (!url || !key || url.includes('YOUR-PROJECT-REF')) {
    return 'Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY, then restart the dev server (or redeploy on Vercel).';
  }
  if (!/^https?:\/\//.test(url)) {
    return 'VITE_SUPABASE_URL should look like https://your-project-ref.supabase.co.';
  }
  if (isSecretKey(key)) {
    return 'VITE_SUPABASE_PUBLISHABLE_KEY holds a secret key. Replace it with the publishable key, and rotate the secret key if this was ever deployed.';
  }
  if (!key.startsWith('sb_publishable_') && !key.startsWith('eyJ')) {
    return 'Almost there. Open .env.local, paste your publishable key (it starts with sb_publishable_) after VITE_SUPABASE_PUBLISHABLE_KEY=, save, then restart the dev server.';
  }
  return null;
}

/** A readable setup problem, or null when the app is configured. */
export const configProblem = findConfigProblem();

export const supabase = configProblem ? null : createClient(url, key);
