import { API_BASE_URL, USE_MOCK } from '../config';
import { get, postJson, uploadMultipart } from './httpClient';
import { delay, pickString, resolveAssetPath } from './utils';
import { LEAD_DETAIL_FIXTURE } from './mockFixtures';
import { logMock } from './mockLogger';
import {
  ALLOWED_IMAGE_EXTENSIONS,
  MAX_LEAD_IMAGE_BYTES,
  type PickedFile,
} from './mediaService';

/**
 * GET /api/admin/leads/:id — one lead with its comments, follow-ups, meetings
 * and images. The admin API returns everything in one payload, so the old
 * multi-request `/requests/:id/company/:id/emp/:id` dance is gone.
 */

export interface LeadComment {
  id: string;
  comment: string;
  created: string;
  employee: string;
}

// export interface LeadCompany {
//   id: string;
//   name: string;
//   address: string;
//   contact: string;
//   website: string;
// }

export interface LeadVCard {
  empId: string;
  name: string;
  contact: string;
  email: string;
}

export interface LeadImage {
  id: string;
  title: string;
  /** Raw server path — `public/admin/leads/<file>`. */
  path: string;
  /** Resolved against the API origin, ready for `<Image source>`. */
  url: string;
  created: string;
}

export interface LeadDetail {
  leadId: string;
  investor: string;
  phone: string;
  /** Only some lead sources collect an address alongside the phone. */
  email: string;
  /** Free-text `e_message` the investor typed into the capture form. */
  message: string;
  date: string;
  city: string;
  /** Brand/company name as recorded on the request row. */
  companyName: string;
  dealDone: string;
  meetingType: string;
  /**
   * `meeting_status` — "1" when the lead has a meeting recorded, "0" when it
   * does not. Undocumented in the API spec but present on every lead row, and
   * it answers "does this lead have a meeting" more directly than inferring it
   * from a null `meeting_type`.
   */
  meetingStatus: string;
  pipeline: string;
  comment: string;
  comments: LeadComment[];
  // company: LeadCompany | null;
  vcard: LeadVCard | null;
  images: LeadImage[];
}

/**
 * `data` as the admin detail route returns it. The lead row may be wrapped in
 * `lead` (current) or `requests` (older), and the comment/image blocks sit
 * beside it.
 */
function normalizeImage(row: Record<string, unknown>): LeadImage {
  const path = pickString(row, [
    'img_path',
    'image_path',
    'file_path',
    'path',
    'image',
  ]);
  const explicitUrl = pickString(row, ['img_url']);

  return {
    id: pickString(row, ['img_id', 'image_id', 'id', 'media_id']),
    title: pickString(row, ['title', 'caption', 'name']),
    path,
    url: resolveAssetPath(explicitUrl || path, API_BASE_URL),
    created: pickString(row, ['created', 'date_created', 'created_at']),
  };
}

function normalizeComment(row: Record<string, unknown>): LeadComment {
  return {
    id: pickString(row, ['comment_id', 'id']),
    comment: pickString(row, ['comment', 'text', 'description']),
    // Lead comments stamp their column `comment_date`, unlike everything else
    // in this API which uses a bare `created`.
    created: pickString(row, [
      'comment_date',
      'created',
      'date_created',
      'created_at',
    ]),
    employee: pickString(row, ['emp_name', 'employee', 'name', 'admin_name']),
  };
}

/* -------------------------------------------------------------------------- */
/*  Payload shapes                                                             */
/* -------------------------------------------------------------------------- */

/**
 * Collapses a payload that may be a row or a one-element array into a row.
 *
 * `requests` and `leads_detail` are documented as objects but arrive as
 * single-element arrays. Reading keys straight off the array yields undefined
 * for every field, which renders as a blank screen rather than an error — so
 * both shapes are accepted here instead.
 */
function firstRow(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    return (value[0] ?? {}) as Record<string, unknown>;
  }
  return (value && typeof value === 'object'
    ? value
    : {}) as Record<string, unknown>;
}

/** Same tolerance for the list payloads, which may also arrive unwrapped. */
function toRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) {
    return value as Record<string, unknown>[];
  }
  return value && typeof value === 'object'
    ? [value as Record<string, unknown>]
    : [];
}

function normalizeLeadDetail(
  leadId: string,
  data: Record<string, unknown>,
): LeadDetail {
  const lead = firstRow(data?.lead ?? data?.requests ?? data);
  const vcard = (data?.login ?? data?.vcard) as
    | Record<string, unknown>
    | undefined;

  const first = pickString(lead, ['e_firstname', 'u_firstname', 'firstname']);
  const last = pickString(lead, ['e_lastname', 'u_lastname', 'lastname']);

  return {
    leadId,
    investor:
      pickString(lead, ['investor', 'e_name', 'name']) ||
      `${first} ${last}`.trim(),
    phone: pickString(lead, ['e_phonenumber', 'u_contact', 'contact', 'phone']),
    // A lead can be captured from a web form that only collected an address.
    email: pickString(lead, ['e_emailaddress', 'u_email', 'email']),
    message: pickString(lead, ['e_message', 'message', 'req_message']),
    date: pickString(lead, ['e_date_iso', 'e_date', 'date']),
    city:
      pickString(lead, ['city_name', 'city', 'name']) ||
      pickString(lead, ['e_city']),
    companyName: pickString(lead, ['co_name', 'lead_name', 'company_name']),
    dealDone: pickString(lead, ['deal_done']),
    meetingType: pickString(lead, ['meeting_type']),
    meetingStatus: pickString(lead, ['meeting_status']),
    pipeline: pickString(lead, ['pipeline']),
    comment: pickString(lead, ['last_comment', 'req_comment', 'comment']),
    comments: toRows(data?.comments ?? lead.comments).map(normalizeComment),
    vcard: vcard
      ? {
        empId: pickString(vcard, ['emp_id', 'u_id']),
        name: pickString(vcard, ['emp_name', 'name']),
        contact: pickString(vcard, ['emp_contact', 'contact']),
        email: pickString(vcard, ['emp_email', 'email']),
      }
      : null,
    // The admin API documents an `images` block on the lead detail. The old
    // `leads_detail` / `lead_media` keys stay as fallbacks, and the block may
    // sit either beside the lead or inside it.
    images: toRows(
      data?.images ??
      lead.images ??
      data?.leads_detail ??
      data?.lead_media,
    ).map(normalizeImage),
  };
}

/**
 * GET /api/admin/leads/:id — the fullest detail payload. The second argument is
 * kept for call-site compatibility with the old company-scoped route and is no
 * longer needed: the admin API includes the company on the lead itself.
 */
export async function fetchLeadDetail(
  leadId: string,
  _e_co_id?: string,
): Promise<LeadDetail> {
  void _e_co_id;
  if (USE_MOCK) {
    await delay();
    const result = normalizeLeadDetail(
      leadId,
      LEAD_DETAIL_FIXTURE as Record<string, unknown>,
    );
    logMock(`leads/${leadId}`, result);
    return result;
  }

  const data = await get<Record<string, unknown>>(
    `leads/${encodeURIComponent(leadId)}`,
  );

  return normalizeLeadDetail(leadId, data ?? {});
}

/**
 * POST /api/admin/leads/:id/comment — add a comment to a lead's thread.
 *
 * The response is not guaranteed to include the new row, so callers re-read the
 * lead and render the thread from `data.comments`.
 */
export async function addLeadComment(
  leadId: string,
  comment: string,
): Promise<{ leadId: string }> {
  if (USE_MOCK) {
    await delay();
    logMock(`leads/${leadId}/comment`, { comment: comment.trim() });
    return { leadId };
  }

  const data = await postJson<{ lead_id?: string | number }>(
    `leads/${encodeURIComponent(leadId)}/comment`,
    { comment: comment.trim() },
  );

  return { leadId: String(data?.lead_id ?? leadId) };
}

/**
 * POST /api/admin/leads/:id/update — change the pipeline stage or deal flag.
 *
 * The admin endpoint is a partial update: send only the field that changed.
 * Ownership and role checks are enforced server-side, so the caller surfaces a
 * `403` rather than pre-checking a cached assignment flag.
 */
export async function updateLeadStatus(
  leadId: string,
  field: 'pipeline' | 'deal_done',
  status: string,
): Promise<boolean> {
  if (USE_MOCK) {
    await delay();
    logMock(`leads/${leadId}/update ${field}=${status}`, null);
    return true;
  }

  await postJson<Record<string, unknown>>(
    `leads/${encodeURIComponent(leadId)}/update`,
    { [field]: status },
  );

  return true;
}

/** Result of `POST /leads/{id}/images` — the row id and the stored path. */
export interface LeadUploadResult {
  leadId: string;
  imagePath: string;
}

/**
 * POST /api/admin/leads/:id/images — attach one image to a lead.
 *
 * Multipart, because the endpoint reads a file. The server accepts jpg, png,
 * gif and webp up to 5 MB and randomises the stored filename; this returns the
 * path it recorded so the screen can render the new row without a refetch.
 */
export async function uploadLeadImage(
  leadId: string,
  title: string,
  file: PickedFile,
  onProgress?: (fraction: number) => void,
): Promise<LeadUploadResult> {
  if (!file.uri) {
    throw new Error('The selected image could not be read.');
  }

  if (USE_MOCK) {
    await delay();
    logMock(`leads/${leadId}/images "${title.trim()}"`, { file: file.name });
    return { leadId, imagePath: 'public/admin/leads/mock-upload.jpg' };
  }

  const form = new FormData();
  form.append('title', title.trim());
  form.append('image', {
    uri: file.uri,
    name: file.name,
    type: file.type ?? 'image/jpeg',
  } as unknown as Blob);

  const data = await uploadMultipart<{
    lead_id?: string | number;
    img_path?: string;
    path?: string;
    image?: string;
    image_path?: string;
  }>(`leads/${encodeURIComponent(leadId)}/images`, form, onProgress);

  return {
    leadId: String(data?.lead_id ?? leadId),
    imagePath: data?.img_path ?? data?.image_path ?? data?.path ?? data?.image ?? '',
  };
}

export { ALLOWED_IMAGE_EXTENSIONS, MAX_LEAD_IMAGE_BYTES };
