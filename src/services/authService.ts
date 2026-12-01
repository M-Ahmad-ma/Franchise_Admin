import { USE_MOCK } from '../config';
import { delay, pickNumber, pickString } from './utils';
import {
  ApiError,
  clearSession,
  get,
  hasSession,
  postJson,
} from './httpClient';
import { EMPLOYEE_FIXTURE, EMPLOYEE_PERMISSIONS_FIXTURE } from './mockFixtures';
import { logMock } from './mockLogger';

/**
 * Signed-in admin, normalised from the admin API's `POST auth/login` and
 * `GET auth/me` payloads (see ADMIN_API.md).
 *
 * The login response nests the profile under `data.admin`; `/auth/me` may
 * answer flat. Both are read here so callers never branch on the shape.
 *
 * `permissionKeys` is `null` only when the server did not send permission data
 * at all. Once the field is present every screen gates against it. See
 * `services/permissions.ts` for why `null` and `[]` are deliberately different.
 *
 * `isSuperAdmin` mirrors `is_super_admin` and short-circuits every permission
 * check: the server allows a super admin everything.
 */
export interface AuthUser {
  /** Admin account id (`data.admin.id`). */
  adminId: number;
  /**
   * Legacy alias for `adminId`, kept because screens and the persisted cache
   * were written against the employee app's `empId`.
   */
  empId: number;
  name: string;
  image: string;
  /** Full URL from `image_url`, or null when the admin has no photo. */
  imageUrl: string | null;
  email: string;
  contact: string;
  /** Display label derived from `roles` when the API has no position field. */
  position: string;
  isSuperAdmin: boolean;
  /** Minutes of inactivity before the server logs the admin out (null = never). */
  idleLogoutMinutes: number | null;
  permissionKeys: string[] | null;
  roles: string[];
}

export interface Credentials {
  email: string;
  password: string;
}

/**
 * Client-side floor used only to shape the login form. The server does its own
 * validation and is the source of truth.
 */
export const MIN_PASSWORD_LENGTH = 6;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isValidEmail = (email: string) => EMAIL_PATTERN.test(email.trim());

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Reads a string array from either a real array or a JSON-encoded one.
 * Anything unrecognised is treated as "not supplied" (`null`), not as "none".
 */
function readStringList(value: unknown): string[] | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }

  if (typeof value === 'string') {
    try {
      return readStringList(JSON.parse(value));
    } catch {
      return null;
    }
  }

  if (!Array.isArray(value)) {
    return null;
  }

  return value
    .map(item => String(item).trim())
    .filter((item): item is string => item.length > 0);
}

/** Reads the API's `0` / `1` switches as a boolean. */
function readBoolean(value: unknown): boolean {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'number') {
    return value === 1;
  }
  if (typeof value === 'string') {
    return value === '1' || value.trim().toLowerCase() === 'true';
  }
  return false;
}

/** `idle_logout_minutes` is null when the server never times the session out. */
function readIdleMinutes(value: unknown): number | null {
  if (value === undefined || value === null || value === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const isSuperRole = (role: string) => role.trim().toLowerCase() === 'super admin';

function derivedPosition(isSuperAdmin: boolean, roles: string[]): string {
  if (isSuperAdmin) {
    return 'Super Admin';
  }
  return roles[0] ?? 'Administrator';
}

/**
 * Normalises both admin auth shapes:
 *
 *   login:  { admin: {...}, is_super_admin, permission_keys, roles, idle_logout_minutes }
 *   /me:    flat admin row, with the same role/permission fields beside it
 *
 * The team API's `employee` wrapper is still accepted defensively, so an older
 * payload shape does not break the normaliser.
 */
export function normalizeAuthPayload(
  data: Record<string, unknown>,
): AuthUser {
  const admin = isRecord(data.admin)
    ? data.admin
    : isRecord(data.employee)
      ? data.employee
      : data;

  const first = pickString(admin, ['firstname', 'u_firstname']);
  const last = pickString(admin, ['lastname', 'u_lastname']);
  const adminId = pickNumber(admin, ['id', 'admin_id', 'u_id', 'emp_id']);

  const roles =
    readStringList(data.roles) ?? readStringList(admin.roles) ?? [];
  const permissionKeys =
    readStringList(data.permission_keys) ??
    readStringList(admin.permission_keys);
  const isSuperAdmin =
    readBoolean(data.is_super_admin) ||
    readBoolean(admin.is_super_admin) ||
    roles.some(isSuperRole);

  const rawImageUrl = admin.image_url;
  const imageUrl =
    rawImageUrl === undefined || rawImageUrl === null || rawImageUrl === ''
      ? null
      : String(rawImageUrl);

  return {
    adminId,
    empId: adminId,
    name:
      pickString(admin, ['name']) ||
      `${first} ${last}`.trim() ||
      'Administrator',
    email: pickString(admin, ['email', 'u_email']),
    contact: pickString(admin, ['contact', 'u_contact']),
    image: pickString(admin, ['image']),
    imageUrl,
    position:
      pickString(admin, ['position', 'a_position']) ||
      derivedPosition(isSuperAdmin, roles),
    isSuperAdmin,
    idleLogoutMinutes: readIdleMinutes(
      data.idle_logout_minutes ?? admin.idle_logout_minutes,
    ),
    permissionKeys,
    roles,
  };
}

/**
 * Preserves permission data when a fresh `/auth/me` omits it.
 *
 * This matters on login: the login response is the only documented source of
 * `permission_keys` in some deployments, and an `/auth/me` that returns just
 * the profile must not wipe the keys that login already supplied. The same
 * applies to `is_super_admin`: a role list containing "Super Admin" keeps the
 * bypass even if the boolean was left out.
 */
export function mergeAuthUser(
  previous: AuthUser | null,
  next: AuthUser,
): AuthUser {
  const permissionKeys = next.permissionKeys ?? previous?.permissionKeys ?? null;
  const roles = next.roles.length > 0 ? next.roles : (previous?.roles ?? []);
  const isSuperAdmin = next.isSuperAdmin || roles.some(isSuperRole);

  return {
    ...next,
    permissionKeys,
    roles,
    isSuperAdmin,
    position: isSuperAdmin
      ? 'Super Admin'
      : next.position || derivedPosition(false, roles),
  };
}

/**
 * Sign in with email + password.
 *
 * `POST /api/admin/auth/login` takes a JSON body and sets the `ci_session`
 * cookie. After 5 wrong passwords for one email from one address (25 from any
 * address) the server answers 429 for up to 15 minutes.
 */
export async function signIn({
  email,
  password,
}: Credentials): Promise<AuthUser> {
  if (USE_MOCK) {
    await delay();
    if (!isValidEmail(email) || password.length < MIN_PASSWORD_LENGTH) {
      throw new Error('Incorrect email or password.');
    }
    const admin = normalizeAuthPayload({
      ...EMPLOYEE_FIXTURE,
      permission_keys: EMPLOYEE_PERMISSIONS_FIXTURE,
      roles: ['Super Admin'],
      is_super_admin: 1,
      idle_logout_minutes: 10,
    });
    // The password is deliberately left out of the log.
    logMock('auth/login', admin);
    return admin;
  }

  const data = await postJson<Record<string, unknown>>('auth/login', {
    email: email.trim(),
    password,
  });

  if (!isRecord(data)) {
    throw new ApiError(0, 'Login response was malformed. Please try again.');
  }

  if (!hasSession()) {
    // The API sets `ci_session` on login. iOS does not always surface
    // Set-Cookie through fetch headers, so warn rather than fail silently.
    console.warn(
      '[auth] Login succeeded but no ci_session cookie was captured — ' +
      'subsequent requests may 401 until you sign in again.',
    );
  }

  return normalizeAuthPayload(data);
}

/**
 * GET /api/admin/auth/me — the signed-in admin's profile, roles and
 * permissions. Call this when the app opens: 200 → home, 401 → login.
 */
export async function fetchProfile(): Promise<AuthUser> {
  if (USE_MOCK) {
    await delay();
    const admin = normalizeAuthPayload({
      ...EMPLOYEE_FIXTURE,
      permission_keys: EMPLOYEE_PERMISSIONS_FIXTURE,
      roles: ['Super Admin'],
      is_super_admin: 1,
      idle_logout_minutes: 10,
    });
    logMock('auth/me', admin);
    return admin;
  }

  const data = await get<Record<string, unknown>>('auth/me');

  if (!isRecord(data)) {
    throw new ApiError(0, 'Profile response was malformed.');
  }

  return normalizeAuthPayload(data);
}

/**
 * Destroy the admin session. The local cookie is cleared even when the
 * request fails, so a user is never stranded in a half-signed-in state.
 */
export async function signOut(): Promise<void> {
  if (!USE_MOCK && hasSession()) {
    try {
      await postJson<boolean>('auth/logout');
    } finally {
      clearSession();
    }
    return;
  }

  if (USE_MOCK) {
    await delay();
    logMock('auth/logout');
  }
  clearSession();
}
