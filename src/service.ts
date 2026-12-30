import { defineOidbService } from '@acidify/cecilia-plugin-sdk/protocol';

import { Oidb0xEB7_1Req, Oidb0xEB7_1Resp } from './proto.ts';
import type { GroupCheckInResult } from './types.ts';

export interface GroupCheckInInput {
  readonly groupUin: number;
}

export type ParsedGroupCheckIn = Omit<GroupCheckInResult, 'groupUin' | 'dateKey' | 'checkedAt'>;

/**
 * Group check-in OIDB service (`OidbSvcTrpcTcp.0xeb7_1`), mirroring Lagrange.Core V1's `GroupClockInService`.
 * Uses `ctx.self.uin` and `ctx.app.currentVersion` from Cecilia's `ProtocolServiceContext`.
 */
export const GroupCheckInService = defineOidbService<GroupCheckInInput, ParsedGroupCheckIn>({
  command: 0xeb7,
  service: 1,
  build(input, ctx) {
    return Oidb0xEB7_1Req.encode({
      body: {
        uin: String(ctx.self.uin),
        groupUin: String(input.groupUin),
        appVersion: ctx.app.currentVersion,
      },
    });
  },
  parse(body) {
    const decoded = Oidb0xEB7_1Resp.decode(Buffer.from(body.buffer, body.byteOffset, body.byteLength));
    const respBody = decoded.body;
    if (!respBody) {
      throw new Error('群打卡未返回有效响应内容');
    }

    const retCode = respBody.ret?.code ?? 0;
    if (retCode !== 0) {
      const msg = respBody.ret?.msg?.trim();
      throw new Error(msg ? `群打卡失败（${retCode}）：${msg}` : `群打卡失败（${retCode}）`);
    }

    const done = respBody.result;
    if (!done) {
      throw new Error('群打卡响应缺少打卡详情');
    }

    const infoList = done.clockInInfo ?? [];
    const groupRankText = infoList[0]?.trim() ?? '';
    const parsedTime = infoList.length > 1 ? Number.parseInt(infoList[1] ?? '', 10) : 0;
    const clockInTime = Number.isFinite(parsedTime) && parsedTime > 0 ? parsedTime : 0;

    return {
      title: done.title?.trim() || '今日已成功打卡',
      keepDayText: done.keepDayText?.trim() ?? '',
      groupRankText,
      clockInTime,
      detailUrl: done.detailUrl?.trim() ?? '',
      groupScoreWord: respBody.groupScore?.groupScoreWord?.trim() ?? '',
    };
  },
});
