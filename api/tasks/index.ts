import {
  COLUMNS,
  PRIORITY_TO_DB,
  TABLE,
  errBody,
  getClient,
  mapRow,
  readBody,
  send,
  type Row,
} from '../_lib';

export default async function handler(req: any, res: any) {
  const client = getClient();
  if (!client) {
    send(res, 500, { message: '缺少 Supabase 环境变量' });
    return;
  }

  const url = new URL(req.url || '/', 'http://localhost');
  const method = req.method;

  if (method === 'GET') {
    let request = client
      .from(TABLE)
      .select(COLUMNS)
      .order('created_at', { ascending: false });

    const priority = url.searchParams.get('priority');
    if (priority && PRIORITY_TO_DB[priority]) {
      request = request.eq('priority', PRIORITY_TO_DB[priority]);
    }

    const { data, error } = await request;
    if (error) {
      send(res, 500, { message: '查询任务列表失败', ...errBody(error) });
      return;
    }
    send(res, 200, { items: ((data ?? []) as Row[]).map(mapRow) });
    return;
  }

  if (method === 'POST') {
    const body = readBody(req);
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const priority = PRIORITY_TO_DB[body.priority];

    if (!title) {
      send(res, 400, { message: '任务标题不能为空' });
      return;
    }
    if (!priority) {
      send(res, 400, { message: '优先级不合法' });
      return;
    }

    const { data, error } = await client
      .from(TABLE)
      .insert({ title, priority, completed: false })
      .select(COLUMNS)
      .single();

    if (error) {
      send(res, 500, { message: '创建任务失败', ...errBody(error) });
      return;
    }
    send(res, 201, mapRow(data as Row));
    return;
  }

  send(res, 405, { message: 'Method Not Allowed' });
}
