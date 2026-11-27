import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export const TABLE = 'tasks';
export const COLUMNS = 'id, title, priority, completed, created_at';

export const PRIORITY_TO_DB: Record<string, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const PRIORITY_FROM_DB: Record<string, string> = {
  高: 'high',
  中: 'medium',
  低: 'low',
};

export type Row = {
  id: number;
  title: string;
  priority: string;
  completed: boolean;
  created_at: string;
};

export function send(res: any, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

export function errBody(error: any) {
  return {
    message: error?.message || '未知错误',
    code: error?.code,
    hint: error?.hint,
    details: error?.details,
  };
}

export function readBody(req: any): any {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}

export function mapRow(row: Row) {
  return {
    id: String(row.id),
    title: row.title,
    priority: PRIORITY_FROM_DB[row.priority] ?? 'medium',
    isCompleted: row.completed,
    createdAt: row.created_at,
    updatedAt: row.created_at,
  };
}

export function getClient(): SupabaseClient | null {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) return null;
  return createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
