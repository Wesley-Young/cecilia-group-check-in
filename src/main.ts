import { defineMainPlugin, type MainExtensionContext } from '@acidify/cecilia-plugin-sdk/main';

import { GroupCheckInService } from './service.ts';
import type { GroupCheckInResult, GroupCheckInStatus, GroupCheckInUpdatedEvent } from './types.ts';

const storageKey = 'today-records';

interface StoredTodayRecords {
  dateKey: string;
  records: Record<string, GroupCheckInResult>;
}

function localDateKey(now = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

async function readTodayRecords(
  ctx: MainExtensionContext,
  dateKey: string,
): Promise<Record<string, GroupCheckInResult>> {
  const saved = await ctx.storage.profile.get<StoredTodayRecords>(storageKey);
  if (!saved || saved.dateKey !== dateKey || !saved.records || typeof saved.records !== 'object') {
    return {};
  }
  return { ...saved.records };
}

function parseGroupUin(input: unknown): number {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('缺少群号参数');
  }
  const groupUin = (input as { groupUin?: unknown }).groupUin;
  if (typeof groupUin !== 'number' || !Number.isSafeInteger(groupUin) || groupUin <= 0) {
    throw new Error('无效的群号');
  }
  return groupUin;
}

export default defineMainPlugin({
  activate(ctx) {
    ctx.rpc.handle<undefined, GroupCheckInStatus>('status', async () => {
      const dateKey = localDateKey();
      const records = await readTodayRecords(ctx, dateKey);
      return {
        dateKey,
        protocolEnabled: ctx.protocol.isEnabled(),
        records,
      };
    });

    ctx.rpc.handle<{ groupUin: number }, GroupCheckInResult>('checkIn', async (input, signal) => {
      const groupUin = parseGroupUin(input);
      if (!ctx.protocol.isEnabled()) {
        throw new Error('未启用「允许插件收发底层协议包」，请前往「设置 → 插件 → 协议与安全」开启');
      }

      const parsed = await ctx.protocol.send(GroupCheckInService, { groupUin }, { signal });
      const dateKey = localDateKey();
      const record: GroupCheckInResult = {
        groupUin,
        dateKey,
        ...parsed,
        checkedAt: Math.floor(Date.now() / 1000),
      };

      const records = await readTodayRecords(ctx, dateKey);
      records[String(groupUin)] = record;
      await ctx.storage.profile.set(storageKey, { dateKey, records } satisfies StoredTodayRecords);

      ctx.rpc.emit('check-in:updated', { record } satisfies GroupCheckInUpdatedEvent);
      return record;
    });
  },
});
