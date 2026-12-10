import { createClient } from '@supabase/supabase-js';

// Solo se usa en el servidor. La clave "service role" nunca llega al navegador.
const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || 'http://localhost';
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || 'sin-clave';

export const db = createClient(url, key, { auth: { persistSession: false } });

export function normCarnet(v) {
  return String(v || '').replace(/\s+/g, '').toUpperCase();
}
