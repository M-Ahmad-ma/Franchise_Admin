import { USE_MOCK } from '../config';
import { get, getPaged, onSessionCleared, postJson } from './httpClient';
import { delay, pickString, toApiDate } from './utils';
import { FOLLOWUPS_BELL_FIXTURE, FOLLOWUPS_FIXTURE } from './mockFixtures';
import { logMock } from './mockLogger';

/**
 * GET/POST /api/admin/followups — the follow-up queue.
 *
 * The server owns what counts as an outstanding follow-up, so the app does not
 * derive a queue from pipeline stages.
 */

/**
 * Normalized follow-up row.
 *
 * This mirrors exactly what `normalizeFollowUp` emits — camelCase, with the
 * server's `is_done` "0"/"1" resolved into a `done`/`pending` status. The
 * screens read these names, so the two must not drift apart: a mismatch here
 * silently yields `undefined` at runtime, because Metro strips types and
 * nothing catches it until a screen reads a field that was never emitted.
 */
export interface FollowUp {
  id: string;
  leadId: string;
  /** `e_firstname` + `e_lastname`, joined. */
  investor: string;
  phone: string;
  /** Company id (`e_co_id`) — the follow-up rows carry no company name. */
  company: string;
  city: string;
  /** `followup_date`, `YYYY-MM-DD` */
  date: string;
  /** `followup_time`, `HH:mm` 24h */
  time: string;
  comment: string;
  /** `done` when `is_done` is "1", `pending` when "0", else the raw value. */
  status: string;
  /** `created_at` */
  created: string;
}

export interface FollowUpBell {
  followups: FollowUp[];
  count: number;
}

/**
 * A follow-up's urgency, derived from its own status and date.
 *
 * `overdue` means still open and the date has already passed. Lives here
 * rather than in a screen so the home preview and the follow-ups list can
 * never disagree about which rows need chasing.
 */
export type FollowUpState = 'done' | 'overdue' | 'active';

export function followUpState(followUp: FollowUp): FollowUpState {
  if (followUp.status.toLowerCase() === 'done') {
    return 'done';
  }

  const iso = toApiDate(followUp.date);
  if (!iso) {
    return 'active';
  }

  const [year, month, day] = iso.split('-').map(Number);
  // Compared at UTC midnight so the test is date-only, not clock-sensitive.
  const today = new Date();
  return Date.UTC(year, month - 1, day) <
    Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
    ? 'overdue'
    : 'active';
}

export interface NewFollowUp {
  leadId: string;
  /** `YYYY-MM-DD` */
  date: string;
  /** `HH:mm`, 24-hour */
  time: string;
  comment: string;
}

/** Active is the default; `all` becomes a NULL filter server-side. */
export type FollowUpStatusFilter = 'active' | 'all' | string;

/**
 * The API documents this list as an empty array, so the keys here are the app's
 * best reading of the web controller's row shape. Every field falls back to an
 * empty string so a rename degrades to a blank cell, not a crash.
 */
function normalizeFollowUp(row: Record<string, unknown>): FollowUp {
  const first = pickString(row, ['e_firstname', 'investor', 'e_name', 'name']);
  const last = pickString(row, ['e_lastname']);
  const investor = [first, last].filter(Boolean).join(' ').trim();

  const isDone = pickString(row, ['is_done', 'status', 'followup_status']);

  return {
    id: pickString(row, ['followup_id', 'id', 'fup_id']),
    leadId: pickString(row, ['lead_id', 'e_id', 'request_id']),
    investor,
    phone: pickString(row, ['phone', 'contact', 'e_phonenumber']),
    company: pickString(row, ['company', 'co_name', 'brand', 'e_co_id']),
    city: pickString(row, ['city', 'city_name']),
    date: pickString(row, ['followup_date', 'date', 'follow_up_date']),
    time: pickString(row, ['followup_time', 'time', 'follow_up_time']),
    comment: pickString(row, ['comment', 'remark', 'description']),
    status: isDone === '1' ? 'done' : isDone === '0' ? 'pending' : isDone,
    created: pickString(row, ['created', 'date_created', 'created_at']),
  };
}

function normalizeList(rows: Record<string, unknown>[] | undefined) {
  return (rows ?? []).map(normalizeFollowUp);
}

/**
 * GET /api/admin/followups — follow-ups for the admin's scope.
 *
 * The admin API pages this list, so only the first page is read here; the
 * screen's own pagination is a later phase.
 */
export async function fetchFollowups(
  status: FollowUpStatusFilter = 'active',
): Promise<FollowUp[]> {
  if (USE_MOCK) {
    await delay();
    const rows = normalizeList(
      (status === 'all'
        ? FOLLOWUPS_FIXTURE
        : FOLLOWUPS_FIXTURE.filter(row => row.status === 'active')) as Record<
          string,
          unknown
        >[],
    );
    logMock(`followups?status=${status}`, rows);
    return rows;
  }

  const { data } = await getPaged<
    Record<string, unknown>[] | { followups?: Record<string, unknown>[] }
  >('followups', { status, per_page: 200 });

  return normalizeList(
    Array.isArray(data) ? data : (data?.followups ?? []),
  );
}

/**
 * GET /api/admin/followups/bell — badge count plus the first five due rows.
 * `limit` falls back to 5 server-side when it is 0 or negative.
 */
export async function fetchFollowupsBell(limit = 5): Promise<FollowUpBell> {
  if (USE_MOCK) {
    await delay();
    const result = {
      followups: normalizeList(
        FOLLOWUPS_BELL_FIXTURE.followups as Record<string, unknown>[],
      ),
      count: FOLLOWUPS_BELL_FIXTURE.count,
    };
    logMock(`followups/bell?limit=${limit}`, result);
    return result;
  }

  const data = await get<Record<string, unknown>>('followups/bell', { limit });
  const rows = Array.isArray(data)
    ? data
    : ((data?.followups ?? data?.items) as Record<string, unknown>[] | undefined);

  return {
    followups: normalizeList(rows),
    count: Number(data?.count ?? data?.total ?? data?.due ?? 0),
  };
}

/**
 * The bell is mounted by every screen header, so without a cache a single
 * navigation can produce several identical `/followups/bell` calls. Those
 * requests serialize on the CI3 session lock and make the next screen feel
 * stuck. Cache per limit because Home asks for 3 and the header asks for 5.
 */
export const FOLLOWUPS_BELL_CACHE_MS = 30_000;

let bellCache: { data: FollowUpBell; at: number; limit: number } | null = null;
let bellInFlight: {
  promise: Promise<FollowUpBell>;
  limit: number;
} | null = null;

export function clearFollowupsBellCache() {
  bellCache = null;
  bellInFlight = null;
}

export async function fetchFollowupsBellCached(
  limit = 5,
  maxAgeMs = FOLLOWUPS_BELL_CACHE_MS,
): Promise<FollowUpBell> {
  if (
    bellCache &&
    bellCache.limit === limit &&
    Date.now() - bellCache.at < maxAgeMs
  ) {
    return bellCache.data;
  }
  if (bellInFlight && bellInFlight.limit === limit) {
    return bellInFlight.promise;
  }

  const promise = fetchFollowupsBell(limit)
    .then(result => {
      bellCache = { data: result, at: Date.now(), limit };
      bellInFlight = null;
      return result;
    })
    .catch(error => {
      bellInFlight = null;
      throw error;
    });

  bellInFlight = { promise, limit };
  return promise;
}

onSessionCleared(clearFollowupsBellCache);

/**
 * Follow-ups on one lead.
 *
 * The admin API has no per-lead follow-up route; `GET leads/:id` includes the
 * follow-ups, so this reads them from the lead detail payload.
 */
export async function fetchLeadFollowups(leadId: string): Promise<FollowUp[]> {
  if (USE_MOCK) {
    await delay();
    const rows = normalizeList(
      FOLLOWUPS_FIXTURE.filter(row => row.lead_id === leadId) as Record<
        string,
        unknown
      >[],
    );
    logMock(`followups/${leadId}`, rows);
    return rows;
  }

  const data = await get<Record<string, unknown>>(
    `leads/${encodeURIComponent(leadId)}`,
  );
  const lead =
    data?.lead && typeof data.lead === 'object'
      ? (data.lead as Record<string, unknown>)
      : undefined;
  const rows =
    data?.followups ??
    data?.follow_ups ??
    lead?.followups ??
    lead?.follow_ups;

  return normalizeList(Array.isArray(rows) ? rows : []);
}

/**
 * POST /api/admin/followups/create — schedule a follow-up.
 *
 * JSON body, matching the admin API's write convention. All four fields are
 * required and a whitespace-only comment is rejected server-side.
 */
export async function createFollowUp(input: NewFollowUp): Promise<boolean> {
  if (USE_MOCK) {
    await delay();
    logMock('followups/create', input);
    return true;
  }

  await postJson<unknown>('followups/create', {
    lead_id: input.leadId,
    followup_date: input.date,
    followup_time: input.time,
    comment: input.comment.trim(),
  });

  return true;
}

/**
 * POST /api/admin/followups/:id/done — close a follow-up.
 *
 * `id` is the follow-up id, not the lead id.
 */
export async function markFollowUpDone(id: string): Promise<boolean> {
  if (USE_MOCK) {
    await delay();
    logMock(`followups/${id}/done`, { id });
    return true;
  }

  await postJson<unknown>(`followups/${encodeURIComponent(id)}/done`, {});

  return true;
}
