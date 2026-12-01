import { USE_MOCK } from '../config';
import { get, postJson, ApiError, onSessionCleared } from './httpClient';
import { delay, pickString } from './utils';
import { MEETINGS_FIXTURE } from './mockFixtures';
import { logMock } from './mockLogger';

/**
 * GET /api/admin/meetings — meetings in the admin's scope.
 *
 * The documentation does not spell out the row field names, so every reader
 * below takes the first populated value from a list of candidate keys. If a
 * rename happens the affected column degrades to an empty cell rather than
 * crashing.
 *
 * A single `GET meetings` call returns the whole set (all statuses) when no
 * `status` filter is sent, which is what the leads table joins against.
 */

export interface Meeting {
  id: string;
  /**
   * The lead this meeting belongs to — `request_id` on the wire, joined against
   * `LeadFilterRow.id` (`e_id`). It is the only reason a single `/meetings` call
   * can decorate the leads table at all, since the endpoint has no lead filter.
   */
  leadId: string;
  /** Normalised open/closed flag: `1` scheduled, `0` deal done or cancelled. */
  status: string;
  /**
   * `meeting_type` on the meeting row, using the same codes as the lead's own
   * column. Read separately because one lead can have meetings of several types,
   * and the meeting's type is the one that belongs next to its date.
   */
  type: string;
  date: string;
  time: string;
  /** Lead's name as recorded on the meeting row (`franchisee_name`). */
  title: string;
  /** Brand or company (`com_name`). */
  brand: string;
  /** The note the employee wrote — `meetiing_desc`, typo included. */
  description: string;
  /** Raw venue text. Inconsistent casing and spacing, so never rendered raw. */
  venue: string;
}

/**
 * What the two status calls produced together.
 *
 * `complete` is false when only one branch came back, so the screen can report
 * partial data instead of claiming meetings are unavailable.
 */
export interface MeetingsResult {
  meetings: Meeting[];
  complete: boolean;
}

/**
 * Key names below are read off a real `/meetings` response rather than guessed.
 * The documented response is `"meetings": []`, so the fallback candidates stay
 * in place — but the first entry in each list is the one the server actually
 * sends, and `request_id` in particular is promoted to primary because it is
 * what the leads table joins on.
 *
 * `meetiing_desc` is spelled that way on the server; the typo is theirs and is
 * reproduced here deliberately.
 */
function normalizeMeeting(row: Record<string, unknown>): Meeting {
  const name = pickString(row, ['franchisee_name', 'investor', 'name']);
  const rawStatus = pickString(row, ['meeting_status', 'status']);

  return {
    id: pickString(row, ['meeting_id', 'id', 'm_id']),
    leadId: pickString(row, ['request_id', 'lead_id', 'e_id', 'req_id']),
    // The admin API uses 1 scheduled, 2 deal done, 3 cancelled. The screens
    // only distinguish open from closed, so 2 and 3 collapse to "0".
    status: rawStatus === '1' ? '1' : '0',
    type: pickString(row, ['meeting_type', 'type']),
    date: pickString(row, ['meeting_date', 'date', 'meet_date', 'm_date']),
    time: pickString(row, ['meeting_time', 'time', 'meet_time']),
    title: name,
    brand: pickString(row, ['com_name', 'company', 'brand', 'co_name']),
    description: pickString(row, [
      'description',
      'meeting_desc',
      'meetiing_desc',
    ]),
    venue: pickString(row, ['meeting_venue', 'venue']),
  };
}

function rowsFrom(
  data: Record<string, unknown>[] | { meetings?: Record<string, unknown>[] } | null | undefined,
): Record<string, unknown>[] {
  if (Array.isArray(data)) {
    return data;
  }
  return data?.meetings ?? [];
}

function normalizeList(rows: Record<string, unknown>[] | undefined): Meeting[] {
  return (rows ?? []).map(normalizeMeeting);
}

/** GET /brand-meetings — brand-side meetings, guarded by `brands.view`. */
export async function fetchBrandMeetings(): Promise<Meeting[]> {
  if (USE_MOCK) {
    await delay();
    const result = normalizeList(MEETINGS_FIXTURE as Record<string, unknown>[]);
    logMock('brand-meetings', result);
    return result;
  }

  const data = await get<
    Record<string, unknown>[] | { meetings?: Record<string, unknown>[] }
  >('brand-meetings', { per_page: 200 });
  return normalizeList(rowsFrom(data));
}

/**
 * GET /api/admin/meetings/:id — the admin API answers with the meeting row,
 * either at the top level or under `meeting`.
 */
export async function fetchMeetingDetail(id: string): Promise<Meeting | null> {
  if (USE_MOCK) {
    await delay();
    const row = MEETINGS_FIXTURE[0] as Record<string, unknown> | undefined;
    return row ? normalizeMeeting(row) : null;
  }

  const data = await get<Record<string, unknown>>(
    `meetings/${encodeURIComponent(id)}`,
  );
  const row = (data?.meeting ?? data?.request ?? data) as
    | Record<string, unknown>
    | undefined;
  return row && Object.keys(row).length > 0 ? normalizeMeeting(row) : null;
}

/**
 * POST /api/admin/meetings/:id/update — set the meeting status.
 * `status` is 1 scheduled, 2 deal done or 3 cancelled.
 */
export async function updateMeetingStatus(
  id: string,
  status: string,
): Promise<boolean> {
  if (USE_MOCK) {
    await delay();
    return true;
  }

  await postJson<unknown>(
    `meetings/${encodeURIComponent(id)}/update`,
    { status },
  );
  return true;
}

/**
 * GET /api/admin/meetings — the admin API filters by status (1 scheduled,
 * 2 deal done, 3 cancelled). The screen's `'0'` ("past") is translated to
 * "everything that is not scheduled" so the existing tabs keep working.
 */
export async function fetchMeetings(status?: string): Promise<Meeting[]> {
  if (USE_MOCK) {
    await delay();
    const rows = (
      status === undefined
        ? MEETINGS_FIXTURE
        : // Filtered on the raw `meeting_status`, matching the shape the server
        // sends rather than the normalised `status`.
        MEETINGS_FIXTURE.filter(row => row.meeting_status === status)
    ) as Record<string, unknown>[];
    const result = normalizeList(rows);
    logMock(
      `meetings${status === undefined ? '' : `?status=${status}`}`,
      result,
    );
    return result;
  }

  const data = await get<
    Record<string, unknown>[] | { meetings?: Record<string, unknown>[] }
  >(
    'meetings',
    status === '1'
      ? { status: '1', per_page: 200 }
      : { per_page: 200 },
  );
  const rows = normalizeList(rowsFrom(data));

  if (status === '0') {
    return rows.filter(meeting => meeting.status !== '1');
  }
  return rows;
}

/**
 * Every meeting, in one request.
 *
 * The admin API returns all statuses when `status` is omitted, so the old
 * two-call active/closed merge is no longer needed.
 */
export async function fetchAllMeetings(): Promise<MeetingsResult> {
  try {
    return { meetings: await fetchMeetings(undefined), complete: true };
  } catch (error) {
    throw new Error(`/meetings failed — ${describe(error)}`);
  }
}

/**
 * Shared, short-lived cache of the last successful fetch.
 *
 * `/meetings` returns the employee's entire history with no lead filter and no
 * pagination — a few hundred rows. The leads table and the lead detail screen
 * both need it, and neither benefits from fetching it twice. Cleared on
 * sign-out via `clearMeetingsCache`, and skipped on a failed fetch so a
 * transient error cannot poison the cache with an empty list.
 */
let cached: { meetings: Meeting[]; complete: boolean } | null = null;
let inFlight: Promise<MeetingsResult> | null = null;

export function clearMeetingsCache() {
  cached = null;
  inFlight = null;
}

/**
 * `fetchAllMeetings`, deduplicated and memoised for a short window.
 *
 * Both call sites want "the meetings, as recently seen". Refetching 256 rows on
 * every focus and every detail-screen entry is the single largest request in the
 * app, and the data is history — it does not change minute to minute.
 */
export async function fetchAllMeetingsCached(
  maxAgeMs = MEETINGS_CACHE_MS,
): Promise<MeetingsResult> {
  if (cached && Date.now() - cachedAt < maxAgeMs) {
    return cached;
  }
  // Collapse concurrent callers onto one request.
  if (inFlight) {
    return inFlight;
  }

  inFlight = fetchAllMeetings()
    .then(result => {
      cachedAt = Date.now();
      cached =
        result.complete || result.meetings.length > 0 ? result : null;
      inFlight = null;
      return result;
    })
    .catch(error => {
      // Must clear here too, not just on success. Leaving a rejected promise
      // in `inFlight` would hand every later caller the same stale failure
      // without a single network call — the column would be permanently dead.
      inFlight = null;
      throw error;
    });

  return inFlight;
}

let cachedAt = 0;

/** Short enough that a newly logged meeting shows up, long enough to dedupe. */
const MEETINGS_CACHE_MS = 30_000;

// Meetings are scoped to the session's employee, so a sign-out must not leave
// the previous employee's rows in the cache for the next one to read.
onSessionCleared(clearMeetingsCache);

/** Keeps the failure readable in a log line without dumping a whole envelope. */
function describe(reason: unknown) {
  if (reason instanceof ApiError) {
    return `${reason.status} ${reason.message}`;
  }
  return reason instanceof Error ? reason.message : String(reason);
}

/* -------------------------------------------------------------------------- */
/*  Create                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * A meeting to log.
 *
 * The field names are the web app's own meeting form, because the controller
 * reads them by name — `venue`, `desc`, `com_id` and the rest are not this
 * app's to rename.
 */
export interface NewMeeting {
  /** `YYYY-MM-DD`. */
  date: string;
  /** `HH:mm`, 24-hour. */
  time: string;
  /** Where it happened. */
  venue: string;
  /** What was discussed — sent as `desc`. */
  description: string;
  /** Company id — sent as `com_id`. */
  companyId: string;
  /** Company name — sent as `company`. */
  company: string;
  /** The company contact the meeting was with — sent as `person`. */
  person: string;
  /**
   * `1`, `2` or `3`. Omitted when the meeting has no type.
   *
   * The server rejects anything else with "Invalid meeting_type", so the
   * number goes on the wire and the label is only ever shown.
   */
  meetingType?: string;
  /** Lead id the meeting belongs to — sent as `request_id`. */
  leadId?: string;
  /** Franchisee phone number. */
  franchisePhone?: string;
  /** Franchisee name. */
  franchise?: string;
  /** Contact email. */
  email?: string;
  /** Company phone number. */
  companyContactNo?: string;
}

/**
 * What the server reports back after creating a meeting.
 *
 * `meetingId` is present only when the server returned a row id, so it is
 * optional — a create that succeeded without one is still a create.
 */
export interface CreatedMeeting {
  requestId: string;
  meetingType: string;
  employeeName: string;
  meetingId?: string;
}

/**
 * Meeting creation is not part of the admin API.
 *
 * `ADMIN_API.md` exposes only `GET meetings`, `GET meetings/:id` and
 * `POST meetings/:id/update` (status). The Admin panel creates meetings, so the
 * mobile app surfaces that instead of silently writing to a non-existent route.
 * The create UI is hidden in `MeetingsScreen`; this guard covers any other
 * caller.
 */
export async function createMeeting(input: NewMeeting): Promise<CreatedMeeting> {
  if (USE_MOCK) {
    await delay();
    logMock('meetings/create', input);
    return {
      requestId: input.leadId ?? '',
      meetingType: input.meetingType ?? '',
      employeeName: 'Mock Employee',
    };
  }

  throw new ApiError(
    405,
    'Creating meetings is only available in the Admin panel.',
  );
}
