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

export default async function handler(req: any, res: any, params?: any) {
  const client = getClient();
  if (!client) {
    send(res, 500, { message: '缺少 Supabase 环境变量' });
    return;
  }

  const rawId = params?.id ?? req?.query?.id;
  const idValue = Array.isArray(rawId) ? rawId[0] : rawId;
  const numericId = Number(idValue);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    send(res, 404, { message: '任务不存在' });
    return;
  }

  const method = req.method;

  if (method === 'PATCH') {
    const body = readBody(req);
    const patch: Record<string, unknown> = {};

    if (body.title !== undefined) {
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title) {
        send(res, 400, { message: '任务标题不能为空' });
        return;
      }
      patch.title = title;
    }
    if (body.priority !== undefined) {
      const dbPriority = PRIORITY_TO_DB[body.priority];
      if (!dbPriority) {
        send(res, 400, { message: '优先级不合法' });
        return;
      }
      patch.priority = dbPriority;
    }
    if (body.isCompleted !== undefined) {
      patch.completed = Boolean(body.isCompleted);
    }

    if (Object.keys(patch).length === 0) {
      const { data, error } = await client
        .from(TABLE)
        .select(COLUMNS)
        .eq('id', numericId)
        .maybeSingle();
      if (error) {
        send(res, 500, { message: '查询任务失败', ...errBody(error) });
        return;
      }
      if (!data) {
        send(res, 404, { message: '任务不存在' });
        return;
      }
      send(res, 200, mapRow(data as Row));
      return;
    }

    const { data, error } = await client
      .from(TABLE)
      .update(patch)
      .eq('id', numericId)
      .select(COLUMNS)
      .maybeSingle();

    if (error) {
      send(res, 500, { message: '更新任务失败', ...errBody(error) });
      return;
    }
    if (!data) {
      send(res, 404, { message: '任务不存在' });
      return;
    }
    send(res, 200, mapRow(data as Row));
    return;
  }

  if (method === 'DELETE') {
    const { data, error } = await client
      .from(TABLE)
      .delete()
      .eq('id', numericId)
      .select(COLUMNS);

    if (error) {
      send(res, 500, { message: '删除任务失败', ...errBody(error) });
      return;
    }
    if (!(data ?? []).length) {
      send(res, 404, { message: '任务不存在' });
      return;
    }
    send(res, 200, { success: true });
    return;
  }

  send(res, 405, { message: 'Method Not Allowed' });
}
