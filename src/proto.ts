import { ProtoField, ProtoMessage } from '@saltify/typeproto';

/** Inner request payload for `OidbSvcTrpcTcp.0xeb7_1` (`OidbSvcTrpcTcp0xEB7_1.BodyClass`). */
const GroupCheckInReqBody = ProtoMessage.of({
  uin: ProtoField(1, 'string'),
  groupUin: ProtoField(2, 'string'),
  appVersion: ProtoField(3, 'string', 'optional'),
});

/** Top-level OIDB body for `OidbSvcTrpcTcp.0xeb7_1` (`OidbSvcTrpcTcp0xEB7_1`). */
export const Oidb0xEB7_1Req = ProtoMessage.of({
  body: ProtoField(2, GroupCheckInReqBody),
});

/** Optional return status nested under `SignInWriteRsp` (`EB7Ret`). */
const GroupCheckInRet = ProtoMessage.of({
  code: ProtoField(1, 'int32', 'optional'),
  msg: ProtoField(2, 'string', 'optional'),
});

/** Check-in result details (`OidbSvcTrpcTcp0xEB7_1Response.BodyClass.ResultClass`). */
const GroupCheckInDoneInfo = ProtoMessage.of({
  title: ProtoField(1, 'string', 'optional'),
  keepDayText: ProtoField(2, 'string', 'optional'),
  /** `[0]`: rank text (e.g. "群内排名第N位"), `[1]`: Unix timestamp in seconds as decimal string. */
  clockInInfo: ProtoField(3, 'string', 'repeated'),
  detailUrl: ProtoField(4, 'string', 'optional'),
});

/** Optional group score summary (`EB7SignInStatusGroupScore`). */
const GroupCheckInGroupScore = ProtoMessage.of({
  groupScoreWord: ProtoField(1, 'string', 'optional'),
  scoreUrl: ProtoField(2, 'string', 'optional'),
});

/** Response wrapper (`OidbSvcTrpcTcp0xEB7_1Response.BodyClass`). */
const GroupCheckInRespBody = ProtoMessage.of({
  ret: ProtoField(1, GroupCheckInRet, 'optional'),
  result: ProtoField(2, GroupCheckInDoneInfo, 'optional'),
  groupScore: ProtoField(3, GroupCheckInGroupScore, 'optional'),
});

/** Top-level OIDB response body for `OidbSvcTrpcTcp.0xeb7_1` (`OidbSvcTrpcTcp0xEB7_1Response`). */
export const Oidb0xEB7_1Resp = ProtoMessage.of({
  body: ProtoField(2, GroupCheckInRespBody, 'optional'),
});
