// Pure helpers for the leaderboard: no React, no storage.
import type { DateKey } from '../habits/lib.ts';

export interface WeekScore {
  /** Monday of the week. */
  week: DateKey;
  /** Damage to the weekly boss in percent of its HP. */
  score: number;
  beaten: boolean;
}

export interface FriendMember {
  id: string;
  nick: string;
  rank: string;
  level: number;
  isMe: boolean;
  weeks: WeekScore[];
}

export interface FriendGroup {
  name: string;
  code: string;
  isOwner: boolean;
  members: FriendMember[];
}

export interface Standing {
  member: FriendMember;
  place: number;
  score: number;
  beaten: boolean;
}

const MAX_SCORE = 999;

export const scoreOf = ({ dealt, maxHp }: { dealt: number; maxHp: number }): number =>
  Math.min(MAX_SCORE, Math.max(0, Math.round((dealt / maxHp) * 100)));

/** Best first; equal scores share a place. */
export function standings(members: FriendMember[], week: DateKey): Standing[] {
  const list = members
    .map((member) => {
      const w = member.weeks.find((x) => x.week === week);
      return { member, score: w?.score ?? 0, beaten: w?.beaten ?? false };
    })
    .sort((a, b) => b.score - a.score || a.member.nick.localeCompare(b.member.nick, 'de'));
  return list.map((s) => ({ ...s, place: list.findIndex((o) => o.score === s.score) + 1 }));
}

/** Nicknames of the best of a week; empty if nobody scored. */
export const winners = (members: FriendMember[], week: DateKey): string[] =>
  standings(members, week).filter((s) => s.place === 1 && s.score > 0).map((s) => s.member.nick);

export const formatCode = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`;
