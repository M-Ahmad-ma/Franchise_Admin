import { USE_MOCK } from '../config';
import { delay, pickNumber } from './utils';
import { get, onSessionCleared } from './httpClient';
import { DASHBOARD_FIXTURE } from './mockFixtures';
import { logMock } from './mockLogger';

export interface DashboardStats {
  tasks: number;
  meetings: number;
  requests: number;
  companies: number;
  properties: number;
}

/**
 * GET /api/admin/dashboard — counts, leads, invoices and who is online.
 * The response is scoped to the signed-in admin's permissions.
 */
export async function fetchDashboard(): Promise<DashboardStats> {
  if (USE_MOCK) {
    await delay();
    logMock('dashboard', DASHBOARD_FIXTURE);
    return DASHBOARD_FIXTURE;
  }

  const data = await get<Record<string, unknown>>('dashboard');
  const nested = data?.stats ?? data?.counts;
  const stats = (
    nested && typeof nested === 'object' ? nested : data
  ) as Record<string, unknown>;

  return {
    tasks: pickNumber(stats, ['tasks', 'task', 'open_tasks']),
    meetings: pickNumber(stats, [
      'meetings',
      'meeting',
      'upcoming_meetings',
    ]),
    requests: pickNumber(stats, [
      'leads',
      'requests',
      'request',
      'total_leads',
    ]),
    companies: pickNumber(stats, ['companies', 'company']),
    properties: pickNumber(stats, ['properties', 'property']),
  };
}

/**
 * The drawer and Home ask for the same counters, often within a second of each
 * other. A short cache plus in-flight dedupe keeps those requests from queueing
 * behind one another on the CI3 session lock.
 */
export const DASHBOARD_CACHE_MS = 30_000;

let cached: { data: DashboardStats; at: number } | null = null;
let inFlight: Promise<DashboardStats> | null = null;

export function clearDashboardCache() {
  cached = null;
  inFlight = null;
}

export async function fetchDashboardCached(
  maxAgeMs = DASHBOARD_CACHE_MS,
): Promise<DashboardStats> {
  if (cached && Date.now() - cached.at < maxAgeMs) {
    return cached.data;
  }
  if (inFlight) {
    return inFlight;
  }

  inFlight = fetchDashboard()
    .then(result => {
      cached = { data: result, at: Date.now() };
      inFlight = null;
      return result;
    })
    .catch(error => {
      inFlight = null;
      throw error;
    });

  return inFlight;
}

onSessionCleared(clearDashboardCache);
