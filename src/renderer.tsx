import { defineRendererPlugin, type RendererExtensionContext } from '@acidify/cecilia-plugin-sdk/renderer';
import { Button, Popover, Tooltip, toast } from '@acidify/cecilia-plugin-sdk/ui';
import { useCallback, useEffect, useState } from 'react';

import type { GroupCheckInResult, GroupCheckInStatus, GroupCheckInUpdatedEvent } from './types.ts';

import './styles.css';

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message.trim();
  return '群打卡失败，请稍后重试';
}

function formatClockInTime(unixSeconds: number): string {
  if (!unixSeconds || unixSeconds <= 0) return '';
  const date = new Date(unixSeconds * 1000);
  if (Number.isNaN(date.getTime())) return '';
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const seconds = String(date.getSeconds()).padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

function compactKeepDay(raw: string): string {
  const trimmed = raw.trim();
  const match = /^(?:已|连续)?打卡\s*(\d+)\s*天$/.exec(trimmed);
  return match ? `${match[1]} 天` : trimmed;
}

function compactRank(raw: string): string {
  const trimmed = raw.trim();
  const match = /^群内排名\s*(.+)$/.exec(trimmed);
  return match?.[1]?.trim() || trimmed;
}

function compactScore(raw: string): string {
  const trimmed = raw.trim();
  const match = /^群积分\s*(.+)$/.exec(trimmed);
  return match?.[1]?.trim() || trimmed;
}

function stripTrailingPunctuation(raw: string): string {
  return raw.trim().replace(/[!！。.,，]+$/g, '');
}

function summarizeRecord(record: GroupCheckInResult): string {
  const parts = [record.title, record.keepDayText, record.groupRankText]
    .map(stripTrailingPunctuation)
    .filter((part) => part.length > 0);
  return parts.join('，');
}

function CalendarCheckIcon({ checked }: { checked?: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect width="18" height="18" x="3" y="4" rx="2" />
      <path d="M3 10h18" />
      {checked ? <path d="m9 16 2 2 4-4" /> : <path d="M12 14v4M10 16h4" />}
    </svg>
  );
}

function CheckCircleIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="gci-done-icon"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

interface GroupCheckInHeaderActionProps {
  ctx: RendererExtensionContext;
  groupUin: number;
  online: boolean;
}

function GroupCheckInHeaderAction({ ctx, groupUin, online }: GroupCheckInHeaderActionProps) {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<GroupCheckInStatus | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const refreshStatus = useCallback(async () => {
    try {
      const next = await ctx.rpc.query<GroupCheckInStatus>('status');
      setStatus(next);
    } catch {
      // Ignore transient refresh failures while backend is reconnecting.
    }
  }, [ctx]);

  useEffect(() => {
    void refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    void groupUin;
    setError(undefined);
  }, [groupUin]);

  useEffect(() => {
    if (open) void refreshStatus();
  }, [open, refreshStatus]);

  useEffect(() => {
    return ctx.rpc.onEvent<GroupCheckInUpdatedEvent>('check-in:updated', ({ record }) => {
      setStatus((prev) => ({
        dateKey: record.dateKey,
        protocolEnabled: prev?.protocolEnabled ?? true,
        records: {
          ...(prev && prev.dateKey === record.dateKey ? prev.records : {}),
          [String(record.groupUin)]: record,
        },
      }));
      if (record.groupUin === groupUin) {
        setError(undefined);
      }
    });
  }, [ctx, groupUin]);

  const record = status?.records[String(groupUin)];
  const protocolEnabled = status?.protocolEnabled ?? true;

  const runCheckIn = async () => {
    if (pending || !online) return;
    setPending(true);
    setError(undefined);
    try {
      const result = await ctx.rpc.mutate<GroupCheckInResult>('checkIn', { groupUin });
      setStatus((prev) => ({
        dateKey: result.dateKey,
        protocolEnabled: true,
        records: {
          ...(prev && prev.dateKey === result.dateKey ? prev.records : {}),
          [String(result.groupUin)]: result,
        },
      }));
    } catch (err) {
      setError(errorMessage(err));
      void refreshStatus();
    } finally {
      setPending(false);
    }
  };

  const clockInClock = record ? formatClockInTime(record.clockInTime || record.checkedAt) : '';

  return (
    <Popover
      isOpen={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setError(undefined);
      }}
      placement="bottom end"
      offset={6}
      aria-label="群打卡"
      className="gci-popover"
      trigger={
        <Tooltip content="群打卡" placement="bottom">
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            isDisabled={!online}
            aria-label={record ? '今日已群打卡' : '群打卡'}
            className="gci-trigger"
          >
            <span className="gci-trigger-icon" aria-hidden="true">
              <CalendarCheckIcon checked={Boolean(record)} />
            </span>
          </Button>
        </Tooltip>
      }
    >
      <div className="gci-panel">
        <div className="gci-header">
          <div className="gci-title-group">
            {record && <CheckCircleIcon />}
            <span className="gci-title">{record ? '今日已打卡' : '群打卡'}</span>
          </div>
          {status?.dateKey && <span className="gci-date">{status.dateKey}</span>}
        </div>

        {record ? (
          <dl className="gci-meta">
            {record.keepDayText && (
              <div className="gci-meta-row">
                <dt>连续打卡</dt>
                <dd className="gci-tabular">{compactKeepDay(record.keepDayText)}</dd>
              </div>
            )}
            {record.groupRankText && (
              <div className="gci-meta-row">
                <dt>群内排名</dt>
                <dd className="gci-tabular">{compactRank(record.groupRankText)}</dd>
              </div>
            )}
            {record.groupScoreWord && (
              <div className="gci-meta-row">
                <dt>群积分</dt>
                <dd className="gci-tabular">{compactScore(record.groupScoreWord)}</dd>
              </div>
            )}
            {clockInClock && (
              <div className="gci-meta-row">
                <dt>打卡时间</dt>
                <dd className="gci-tabular">{clockInClock}</dd>
              </div>
            )}
          </dl>
        ) : (
          <>
            {!protocolEnabled && (
              <p className="gci-hint">需先在「设置 → 插件 → 协议与安全」中启用「允许插件收发底层协议包」。</p>
            )}
            {error && <p className="gci-error">{error}</p>}
            <Button
              variant="primary"
              size="sm"
              isPending={pending}
              isDisabled={!online || !protocolEnabled}
              onPress={() => void runCheckIn()}
              className="gci-submit"
            >
              立即打卡
            </Button>
          </>
        )}
      </div>
    </Popover>
  );
}

export default defineRendererPlugin({
  activate(ctx) {
    const checkInGroup = async (groupUin: number) => {
      try {
        const record = await ctx.rpc.mutate<GroupCheckInResult>('checkIn', { groupUin });
        toast(summarizeRecord(record));
      } catch (error) {
        toast.danger(errorMessage(error));
      }
    };

    ctx.slots.register('chat.header.actions', {
      id: 'group-check-in-button',
      priority: 10,
      when: ({ conversation }) => conversation.peer.scene === 'group',
      render: ({ conversation, online }) => (
        <GroupCheckInHeaderAction ctx={ctx} groupUin={conversation.peer.uin} online={online} />
      ),
    });

    ctx.menus.register('menu.conversation', {
      id: 'group-check-in',
      label: '群打卡',
      icon: <CalendarCheckIcon checked />,
      group: 'group',
      priority: 10,
      when: ({ conversation, online }) => online && conversation.peer.scene === 'group',
      onAction: ({ conversation }) => checkInGroup(conversation.peer.uin),
    });

    ctx.commands.register({
      id: 'check-in-active-group',
      title: '当前群打卡',
      category: '群聊',
      keywords: ['checkin', 'sign', 'clockin', 'daka', '打卡'],
      when: () => {
        const active = ctx.workspace.getActiveChat();
        return Boolean(active?.online && active.peer.scene === 'group');
      },
      run: async () => {
        const active = ctx.workspace.getActiveChat();
        if (active?.peer.scene !== 'group') return;
        await checkInGroup(active.peer.uin);
      },
    });
  },
});
