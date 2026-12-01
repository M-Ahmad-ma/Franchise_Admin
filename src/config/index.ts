/**
 * Central API configuration.
 *
 * The app talks to the admin API (`ADMIN_API.md`). Every request in
 * `httpClient` is built from `ACTIVE_API_BASE`.
 *
 * Swap `USE_MOCK` to true to return fixtures instead of hitting the network.
 */

/**
 * Server origin.
 *
 * The admin API documentation is explicit that the live site must be reached
 * through `https://www.`: the `ci_session` cookie belongs to that host, and a
 * request to the bare domain will not carry it.
 */
export const API_BASE_URL = 'https://www.franchisepk.com';

/** Base for the admin API (see ADMIN_API.md). */
export const ADMIN_API_BASE = `${API_BASE_URL}/api/admin`;

/** The base URL every `httpClient` request is built from. */
export const ACTIVE_API_BASE = ADMIN_API_BASE;

/** While true, services return mock fixtures instead of hitting the network. */
export const USE_MOCK = false;

/** Simulated network latency for mock fetches (ms). */
export const MOCK_DELAY_MS = 600;

/**
 * `ci_session` lifetime, per the API's `Max-Age=7200`. Used as the fallback
 * when a Set-Cookie header omits Max-Age.
 */
export const SESSION_MAX_AGE_SECONDS = 7200;
