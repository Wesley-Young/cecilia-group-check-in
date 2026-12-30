/** Parsed group check-in (`OidbSvcTrpcTcp.0xeb7_1`) result returned to the renderer. */
export interface GroupCheckInResult {
  readonly groupUin: number;
  readonly dateKey: string;
  readonly title: string;
  readonly keepDayText: string;
  readonly groupRankText: string;
  readonly clockInTime: number;
  readonly detailUrl: string;
  readonly groupScoreWord: string;
  readonly checkedAt: number;
}

/** Snapshot returned by the `status` RPC handler. */
export interface GroupCheckInStatus {
  readonly dateKey: string;
  readonly protocolEnabled: boolean;
  readonly records: Readonly<Record<string, GroupCheckInResult>>;
}

/** Payload emitted by `main` over `check-in:updated` when a group check-in succeeds. */
export interface GroupCheckInUpdatedEvent {
  readonly record: GroupCheckInResult;
}
