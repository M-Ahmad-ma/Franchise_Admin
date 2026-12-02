import { USE_MOCK } from '../config';
import { ApiError, get, onSessionCleared, postJson } from './httpClient';
import { delay, pickString } from './utils';
import type { Option } from './utils';

/**
 * Generic read/write helpers for the admin API modules that expose a list plus
 * optional create/update/delete endpoints.
 *
 * The documentation does not spell out every row shape, so `buildRow` keeps
 * each screen useful even when a field moves: it reads the best-known keys
 * first and then falls back to the row's own primitive fields for display.
 */

export interface ModuleRow {
  id: string;
  title: string;
  subtitle?: string;
  image?: string;
  raw: Record<string, unknown>;
  /**
   * Computed lazily. A 1,500-row list must not build card details and edit
   * values for every row up front — only the rows actually painted or opened.
   */
  readonly details: Array<{ label: string; value: string }>;
  /** Values used to pre-fill the edit form, keyed by API field name. */
  readonly values: Record<string, string>;
}

interface ModuleRowInternal extends ModuleRow {
  valueKeys: Record<string, string[]>;
}

export interface RowSpec {
  idKeys: string[];
  titleKeys: string[];
  subtitleKeys?: string[];
  /** Image/logo fields, preferred in this order. The first non-empty wins. */
  imageKeys?: string[];
  /** Fields already represented by the title/subtitle, so they are not repeated. */
  excludeKeys?: string[];
}

const HUMAN_LABELS: Record<string, string> = {
  co_id: 'Company ID',
  company_id: 'Company ID',
  brand_id: 'Brand ID',
  category_id: 'Category',
  city_id: 'City',
  country_id: 'Country',
  option_id: 'Media type',
  option_name: 'Media type',
  u_firstname: 'First name',
  u_lastname: 'Last name',
  u_email: 'Email',
  u_contact: 'Contact',
  u_company: 'Company',
  e_firstname: 'First name',
  e_lastname: 'Last name',
  e_phonenumber: 'Phone',
  e_emailaddress: 'Email',
  e_co_id: 'Company ID',
  e_date: 'Date',
  req_comment: 'Comment',
  request_id: 'Lead ID',
  lead_id: 'Lead ID',
  meeting_date: 'Date',
  meeting_time: 'Time',
  meeting_type: 'Type',
  meeting_status: 'Status',
  meeting_venue: 'Venue',
  meetiing_desc: 'Description',
  j_brandName: 'Brand',
  j_jobTitle: 'Job title',
  j_salary: 'Salary',
  j_qualification: 'Qualification',
  file_path: 'File',
  file_name: 'File name',
  created_at: 'Created',
};

export function humanizeKey(key: string): string {
  if (HUMAN_LABELS[key]) {
    return HUMAN_LABELS[key];
  }
  const words = key
    .replace(/^[a-z]_/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
  return words
    .split(' ')
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function printable(value: unknown): string {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'object') {
    return '';
  }
  return String(value).trim();
}

function firstPrinted(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const value = printable(row[key]);
    if (value) {
      return value;
    }
  }
  return '';
}

/** Builds a card row while preserving the raw record for edit pre-fill. */
export function buildRow(
  raw: Record<string, unknown>,
  spec: RowSpec,
): ModuleRow {
  const excluded = new Set([
    ...spec.idKeys,
    ...spec.titleKeys,
    ...(spec.subtitleKeys ?? []),
    ...(spec.imageKeys ?? []),
    ...(spec.excludeKeys ?? []),
  ]);
  const id = firstPrinted(raw, [...spec.idKeys, 'id']);
  const image = spec.imageKeys ? firstPrinted(raw, spec.imageKeys) : '';
  let title = firstPrinted(raw, spec.titleKeys);
  let subtitle = spec.subtitleKeys
    ? firstPrinted(raw, spec.subtitleKeys)
    : undefined;

  if (!title) {
    // A field rename should still produce a readable card rather than a blank
    // one. Pick the first useful short string that is not an id.
    title =
      Object.entries(raw)
        .filter(([key, value]) => {
          if (excluded.has(key)) {
            return false;
          }
          const text = printable(value);
          return text.length > 0 && text.length <= 80;
        })
        .map(([, value]) => printable(value))[0] ?? 'Record';
  }

  if (!subtitle) {
    subtitle = firstPrinted(raw, ['email', 'u_email', 'co_name', 'city_name']);
  }

  let computedDetails: Array<{ label: string; value: string }> | null = null;
  const valueKeys: Record<string, string[]> = {};

  const row = {
    id,
    title,
    subtitle: subtitle || undefined,
    image: image || undefined,
    raw,
    valueKeys,
    get details() {
      if (computedDetails) {
        return computedDetails;
      }
      computedDetails = Object.entries(raw)
        .filter(([key, value]) => {
          if (excluded.has(key)) {
            return false;
          }
          const text = printable(value);
          return text.length > 0 && text !== title && text !== subtitle;
        })
        .slice(0, 6)
        .map(([key, value]) => ({
          label: humanizeKey(key),
          value: printable(value),
        }));
      return computedDetails;
    },
    get values() {
      const values: Record<string, string> = {};
      for (const [key, value] of Object.entries(raw)) {
        const text = printable(value);
        if (text) {
          values[key] = text;
        }
      }
      for (const [field, keys] of Object.entries(valueKeys)) {
        const value = pickString(raw, keys);
        if (value) {
          values[field] = value;
        }
      }
      return values;
    },
  };

  return row as ModuleRowInternal;
}

function rowsFrom(
  data: unknown,
  key: string,
  spec: RowSpec,
): ModuleRow[] {
  const value = Array.isArray(data)
    ? data
    : data && typeof data === 'object'
      ? (data as Record<string, unknown>)[key]
      : undefined;
  if (!Array.isArray(value)) {
    return [];
  }
  return value
    .filter((row): row is Record<string, unknown> =>
      Boolean(row) && typeof row === 'object' && !Array.isArray(row),
    )
    .map(row => buildRow(row, spec));
}

/**
 * A list response can take seconds and contain 1,500+ rows. Keep the built
 * rows for a short window so drawer switches do not refetch the exact same
 * payload. Pull-to-refresh calls the service with `force` and bypasses this.
 */
export const MODULE_LIST_CACHE_MS = 60_000;

const listCache = new Map<string, { rows: ModuleRow[]; at: number }>();
const listInFlight = new Map<string, Promise<ModuleRow[]>>();

export function clearModuleListCache() {
  listCache.clear();
  listInFlight.clear();
  companiesCache = null;
  companiesInFlight = null;
}

onSessionCleared(clearModuleListCache);

async function readList(
  path: string,
  key: string,
  spec: RowSpec,
  force = false,
): Promise<ModuleRow[]> {
  if (USE_MOCK) {
    await delay();
    return [];
  }

  const cacheKey = `${path}|${key}`;
  const cached = listCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.at < MODULE_LIST_CACHE_MS) {
    return cached.rows;
  }
  if (!force) {
    const pending = listInFlight.get(cacheKey);
    if (pending) {
      return pending;
    }
  }

  const promise = get<unknown>(path, { per_page: 200 })
    .then(data => {
      const rows = rowsFrom(data, key, spec);
      listCache.set(cacheKey, { rows, at: Date.now() });
      listInFlight.delete(cacheKey);
      return rows;
    })
    .catch(error => {
      listInFlight.delete(cacheKey);
      throw error;
    });

  listInFlight.set(cacheKey, promise);
  return promise;
}

/**
 * Shared list loader for modules implemented outside this file.
 *
 * Uses the same short cache, in-flight dedupe and `per_page` cap as the
 * modules defined here.
 */
export function fetchModuleRows(
  path: string,
  key: string,
  spec: RowSpec,
  force = false,
): Promise<ModuleRow[]> {
  return readList(path, key, spec, force);
}

function withValues(
  row: ModuleRow,
  overrides: Record<string, string[]>,
): ModuleRow {
  const internal = row as ModuleRowInternal;
  // Mutate the existing object: the `values` getter closes over this exact map,
  // so replacing the property would leave the getter reading the empty original.
  Object.assign(internal.valueKeys, overrides);
  return internal;
}

/* -------------------------------------------------------------------------- */
/*  Brands                                                                     */
/* -------------------------------------------------------------------------- */

const BRAND_SPEC: RowSpec = {
  idKeys: ['brand_id', 'b_id', 'id'],
  titleKeys: ['brand_name', 'name', 'b_name'],
  subtitleKeys: ['brand_contactperson', 'category_name', 'city_name'],
  excludeKeys: ['type'],
};

export async function fetchBrands(force = false): Promise<ModuleRow[]> {
  const rows = await readList('brands', 'brands', BRAND_SPEC, force);
  return rows.map(row =>
    withValues(row, {
      brand_name: ['brand_name', 'name', 'b_name'],
      brand_contactperson: ['brand_contactperson', 'contact_person'],
      brand_designation: ['brand_designation', 'designation'],
      brand_email: ['brand_email', 'email'],
      brand_mobile: ['brand_mobile', 'mobile'],
      brand_officeno: ['brand_officeno', 'office_no'],
      brand_address: ['brand_address', 'address'],
      brand_desc: ['brand_desc', 'description'],
      brand_status: ['brand_status', 'status'],
    }),
  );
}

export const createBrand = (values: Record<string, string>) =>
  postJson<unknown>('brands/create', values);

export const updateBrand = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`brands/${encodeURIComponent(id)}/update`, values);

/* -------------------------------------------------------------------------- */
/*  Properties                                                                 */
/* -------------------------------------------------------------------------- */

const PROPERTY_SPEC: RowSpec = {
  idKeys: ['property_id', 'prop_id', 'p_id', 'id'],
  titleKeys: ['pName', 'p_name', 'name', 'property_name'],
  subtitleKeys: ['Pcity', 'p_city', 'city_name'],
  imageKeys: ['pimage_url', 'pimage'],
  excludeKeys: ['categories'],
};

export async function fetchProperties(force = false): Promise<ModuleRow[]> {
  const rows = await readList('properties', 'property', PROPERTY_SPEC, force);
  return rows.map(row =>
    withValues(row, {
      pName: ['pName', 'p_name', 'name', 'property_name'],
      pEmail: ['pEmail', 'p_email', 'email'],
      pPhone: ['pPhone', 'p_phone', 'phone', 'contact'],
      Pcity: ['Pcity', 'p_city', 'city', 'city_name'],
    }),
  );
}

export const createProperty = (_values: Record<string, string>) =>
  Promise.reject(
    new ApiError(
      405,
      'Creating a property requires a poster image upload; use the Admin panel.',
    ),
  );

/* -------------------------------------------------------------------------- */
/*  Reports                                                                    */
/* -------------------------------------------------------------------------- */

const REPORT_SPEC: RowSpec = {
  idKeys: ['rep_id', 'report_id', 'r_id', 'id'],
  titleKeys: ['emp_name', 'employee_name', 'title', 'name'],
  subtitleKeys: ['rep_desc', 'description', 'rep_date'],
  excludeKeys: ['type'],
};

export async function fetchReports(force = false): Promise<ModuleRow[]> {
  return readList('reports', 'reports', REPORT_SPEC, force);
}

/** Reports are read-only in the admin API (no create route is documented). */
export const createReport = (_values: Record<string, string>) =>
  Promise.reject(
    new ApiError(
      405,
      'Creating daily reports is only available in the Admin panel.',
    ),
  );

/* -------------------------------------------------------------------------- */
/*  Jobs                                                                       */
/* -------------------------------------------------------------------------- */

const JOB_SPEC: RowSpec = {
  idKeys: ['job_id', 'j_id', 'id'],
  titleKeys: ['j_jobTitle', 'job_title', 'title'],
  subtitleKeys: ['j_brandName', 'brand_name', 'company'],
  imageKeys: ['j_image_name_url', 'j_image_name'],
  excludeKeys: ['categories'],
};

export async function fetchJobs(force = false): Promise<ModuleRow[]> {
  const rows = await readList('jobs', 'jobs', JOB_SPEC, force);
  return rows.map(row =>
    withValues(row, {
      j_brandName: ['j_brandName', 'j_brand_name', 'brand_name', 'company'],
      j_jobTitle: ['j_jobTitle', 'j_job_title', 'job_title', 'title'],
      j_salary: ['j_salary', 'salary'],
      j_qualification: ['j_qualification', 'qualification'],
    }),
  );
}

export const createJob = (values: Record<string, string>) =>
  postJson<unknown>('jobs/create', values);

export const updateJob = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`jobs/${encodeURIComponent(id)}/update`, values);

export const deleteJob = (id: string) =>
  postJson<unknown>(`jobs/${encodeURIComponent(id)}/delete`, {});

/* -------------------------------------------------------------------------- */
/*  Events                                                                     */
/* -------------------------------------------------------------------------- */

const EVENT_SPEC: RowSpec = {
  idKeys: ['e_id', 'event_id', 'id'],
  titleKeys: ['e_name', 'title', 'event_title', 'name'],
  subtitleKeys: ['e_address', 'venue', 'event_venue'],
  imageKeys: ['e_image_url', 'e_image'],
  excludeKeys: ['categories'],
};

export async function fetchEvents(force = false): Promise<ModuleRow[]> {
  const rows = await readList('events', 'events', EVENT_SPEC, force);
  return rows.map(row =>
    withValues(row, {
      title: ['title', 'event_title', 'name'],
      date: ['date', 'event_date'],
      venue: ['venue', 'event_venue'],
    }),
  );
}

export const createEvent = (_values: Record<string, string>) =>
  Promise.reject(
    new ApiError(
      405,
      'Creating an event requires an image upload; use the Admin panel.',
    ),
  );

/* -------------------------------------------------------------------------- */
/*  Companies                                                                  */
/* -------------------------------------------------------------------------- */

export interface CompanyOptions {
  countries: Option[];
  categories: Option[];
}

export interface CompaniesResult {
  rows: ModuleRow[];
  options: CompanyOptions;
}

function optionsFrom(
  rows: unknown,
  idKeys: string[],
  labelKeys: string[],
): Option[] {
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows
    .filter((row): row is Record<string, unknown> =>
      Boolean(row) && typeof row === 'object',
    )
    .map(row => ({
      value: pickString(row, idKeys),
      label: pickString(row, labelKeys),
    }))
    .filter(option => option.value !== '' && option.label !== '');
}

const COMPANY_SPEC: RowSpec = {
  idKeys: ['co_id', 'company_id', 'id'],
  titleKeys: ['co_name', 'company_name', 'name'],
  subtitleKeys: ['city_name', 'country_name'],
  excludeKeys: ['countries', 'categories', 'type'],
};

let companiesCache: { result: CompaniesResult; at: number } | null = null;
let companiesInFlight: Promise<CompaniesResult> | null = null;

export async function fetchCompanies(force = false): Promise<CompaniesResult> {
  if (USE_MOCK) {
    await delay();
    return { rows: [], options: { countries: [], categories: [] } };
  }

  if (
    !force &&
    companiesCache &&
    Date.now() - companiesCache.at < MODULE_LIST_CACHE_MS
  ) {
    return companiesCache.result;
  }
  if (!force && companiesInFlight) {
    return companiesInFlight;
  }

  companiesInFlight = Promise.all([
    get<unknown>('companies', { per_page: 200 }),
    get<Record<string, unknown>>('options', {
      include: 'categories,countries',
    }).catch(() => null),
  ])
    .then(([data, optionData]) => {
      const fallback = (
        data && typeof data === 'object' && !Array.isArray(data) ? data : {}
      ) as Record<string, unknown>;
      const result: CompaniesResult = {
        rows: rowsFrom(data, 'companies', COMPANY_SPEC).map(row =>
          withValues(row, {
            co_name: ['co_name', 'company_name', 'name'],
            co_category_id: ['co_category_id', 'category_id', 'cat_id'],
            co_country_id: ['co_country_id', 'country_id', 'c_id'],
            co_city: ['co_city', 'city_id', 'city'],
            co_website_url: ['co_website_url', 'website_url', 'website'],
            co_office_number: ['co_office_number', 'office_number'],
            co_total_investment: ['co_total_investment', 'total_investment'],
            co_status: ['co_status', 'status'],
          }),
        ),
        options: {
          countries: optionsFrom(
            optionData?.countries ?? fallback.countries,
            ['id', 'country_id', 'c_id'],
            ['name', 'country_name'],
          ),
          categories: optionsFrom(
            optionData?.categories ?? fallback.categories,
            ['id', 'category_id', 'cat_id', 'c_id'],
            ['name', 'category_name'],
          ),
        },
      };
      companiesCache = { result, at: Date.now() };
      companiesInFlight = null;
      return result;
    })
    .catch(error => {
      companiesInFlight = null;
      throw error;
    });

  return companiesInFlight;
}

/** `GET /companies/:id` plus the shared `options` dropdown sources. */
export async function fetchCompanyEdit(id: string): Promise<{
  values: Record<string, string>;
  options: CompanyOptions;
}> {
  if (USE_MOCK) {
    await delay();
    return { values: {}, options: { countries: [], categories: [] } };
  }
  const [data, optionData] = await Promise.all([
    get<Record<string, unknown>>(`companies/${encodeURIComponent(id)}`),
    get<Record<string, unknown>>('options', {
      include: 'categories,countries',
    }).catch(() => null),
  ]);
  const company = (
    data?.company && typeof data.company === 'object' ? data.company : data
  ) as Record<string, unknown>;
  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(company ?? {})) {
    if (value === null || value === undefined || typeof value === 'object') {
      continue;
    }
    values[key] = String(value);
  }

  // The company row and its primary contact are separate objects in the detail
  // response. Merge the contact's scalar fields so the form's `con_*` inputs
  // are pre-filled.
  const contact =
    data?.contact && typeof data.contact === 'object'
      ? (data.contact as Record<string, unknown>)
      : null;
  if (contact) {
    for (const [key, value] of Object.entries(contact)) {
      if (value === null || value === undefined || typeof value === 'object') {
        continue;
      }
      values[key] = String(value);
    }
  }
  values.co_name =
    pickString(company, ['co_name', 'company_name', 'name']) ||
    values.co_name ||
    '';
  values.co_category_id =
    pickString(company, ['co_category_id', 'category_id', 'cat_id']) ||
    values.co_category_id ||
    '';
  values.co_country_id =
    pickString(company, ['co_country_id', 'country_id', 'c_id']) ||
    values.co_country_id ||
    '';
  values.co_city =
    pickString(company, ['co_city', 'city_id', 'city']) ||
    values.co_city ||
    '';
  return {
    values,
    options: {
      countries: optionsFrom(optionData?.countries, ['id', 'country_id'], [
        'name',
        'country_name',
      ]),
      categories: optionsFrom(optionData?.categories, ['id', 'category_id'], [
        'name',
        'category_name',
      ]),
    },
  };
}

export const createCompany = (values: Record<string, string>) =>
  postJson<{ company_id?: number }>('companies/create', values);

export const updateCompany = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`companies/${encodeURIComponent(id)}/update`, values);

/* -------------------------------------------------------------------------- */
/*  Users                                                                      */
/* -------------------------------------------------------------------------- */

const USER_SPEC: RowSpec = {
  idKeys: ['u_id', 'user_id', 'id'],
  titleKeys: ['u_firstname', 'firstname', 'name'],
  subtitleKeys: ['u_email', 'email'],
  excludeKeys: ['categories', 'password'],
};

export async function fetchUsers(force = false): Promise<ModuleRow[]> {
  const rows = await readList('users', 'users', USER_SPEC, force);
  return rows.map(row =>
    withValues(row, {
      u_firstname: ['u_firstname', 'firstname'],
      u_lastname: ['u_lastname', 'lastname'],
      u_email: ['u_email', 'email'],
      u_contact: ['u_contact', 'contact'],
      u_city: ['u_city', 'city'],
      u_company: ['u_company', 'company'],
      u_bio: ['u_bio', 'bio'],
      orderno: ['orderno', 'order_no'],
      payment_status: ['payment_status'],
      visibility: ['visibility'],
      status: ['status'],
      image: ['u_image', 'image'],
    }),
  );
}

export const updateUser = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`users/${encodeURIComponent(id)}/update`, values);

/* -------------------------------------------------------------------------- */
/*  Read-only modules                                                          */
/* -------------------------------------------------------------------------- */

const DOWNLOAD_SPEC: RowSpec = {
  idKeys: ['d_id', 'download_id', 'id'],
  titleKeys: ['d_name', 'title', 'name', 'file_name'],
  subtitleKeys: ['d_description', 'description'],
  imageKeys: ['d_img_url', 'd_img'],
  excludeKeys: ['categories'],
};

export async function fetchDownloads(force = false): Promise<ModuleRow[]> {
  return readList('downloads', 'download', DOWNLOAD_SPEC, force);
}

const FRANCHISE_SPEC: RowSpec = {
  idKeys: ['f_id', 'franchise_id', 'id'],
  titleKeys: ['f_brandName', 'name', 'title', 'franchise_name'],
  subtitleKeys: ['f_brand_location', 'city_name', 'category_name'],
  imageKeys: ['f_brandLogo_url', 'f_brandLogo'],
  excludeKeys: ['categories'],
};

export async function fetchFranchise(force = false): Promise<ModuleRow[]> {
  return readList('resale', 'resale', FRANCHISE_SPEC, force);
}

const ADVERT_SPEC: RowSpec = {
  idKeys: ['a_id', 'ads_id', 'ad_id', 'advert_id', 'id'],
  titleKeys: ['a_name', 'title', 'name', 'ad_title'],
  subtitleKeys: ['a_description', 'company_name', 'category_name'],
  imageKeys: ['a_img_url', 'a_img'],
  excludeKeys: ['categories'],
};

export async function fetchAdvertisements(force = false): Promise<ModuleRow[]> {
  return readList('ads', 'ads', ADVERT_SPEC, force);
}

const SUBSCRIBER_SPEC: RowSpec = {
  idKeys: ['s_id', 'sub_id', 'subscriber_id', 'id'],
  titleKeys: ['s_email', 'email', 'sub_email', 'name'],
  subtitleKeys: ['s_time_date', 'created', 'name'],
  excludeKeys: ['categories'],
};

export async function fetchSubscribers(force = false): Promise<ModuleRow[]> {
  return readList('subscribers', 'subs', SUBSCRIBER_SPEC, force);
}

const SHOW_SPEC: RowSpec = {
  idKeys: ['show_id', 's_id', 'id'],
  titleKeys: ['e_firstname', 'emp_name', 'show_name', 'name'],
  subtitleKeys: ['show_city', 'city_name', 'show_comment'],
};

/** `GET /shows?city=<name>&status=<0|1>` — the city is a query, not a path. */
export async function fetchShows(
  city: string,
  force = false,
): Promise<ModuleRow[]> {
  const cacheKey = `shows?city=${city}`;
  const cached = listCache.get(cacheKey);
  if (!force && cached && Date.now() - cached.at < MODULE_LIST_CACHE_MS) {
    return cached.rows;
  }
  if (USE_MOCK) {
    await delay();
    return [];
  }
  const normalizedCity = city.trim().toLowerCase();
  const data = await get<unknown>('shows', {
    city: normalizedCity,
    per_page: 200,
  });
  const rows = rowsFrom(data, 'shows', SHOW_SPEC);
  listCache.set(cacheKey, { rows, at: Date.now() });
  return rows;
}

/* -------------------------------------------------------------------------- */
/*  Website content                                                            */
/* -------------------------------------------------------------------------- */

const CATEGORY_SPEC: RowSpec = {
  idKeys: ['c_id', 'category_id', 'id'],
  titleKeys: ['c_name', 'name'],
  subtitleKeys: ['c_slug', 'slug'],
  imageKeys: ['c_image_url', 'c_image'],
  excludeKeys: ['categories'],
};

export async function fetchCategories(force = false): Promise<ModuleRow[]> {
  return readList('categories', 'categories', CATEGORY_SPEC, force);
}

export const createCategory = (values: Record<string, string>) =>
  postJson<unknown>('categories/create', values);

export const updateCategory = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`categories/${encodeURIComponent(id)}/update`, values);

export const deleteCategory = (id: string) =>
  postJson<unknown>(`categories/${encodeURIComponent(id)}/delete`, {});

const TESTIMONIAL_SPEC: RowSpec = {
  idKeys: ['t_id', 'testimonial_id', 'id'],
  titleKeys: ['t_name', 'name'],
  subtitleKeys: ['t_position', 'position', 't_type'],
  imageKeys: ['t_img_url', 't_img'],
  excludeKeys: ['categories'],
};

export async function fetchTestimonials(force = false): Promise<ModuleRow[]> {
  return readList('testimonials', 'testimonials', TESTIMONIAL_SPEC, force);
}

export const createTestimonial = (values: Record<string, string>) =>
  postJson<unknown>('testimonials/create', values);

export const updateTestimonial = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`testimonials/${encodeURIComponent(id)}/update`, values);

export const deleteTestimonial = (id: string) =>
  postJson<unknown>(`testimonials/${encodeURIComponent(id)}/delete`, {});

const STORY_SPEC: RowSpec = {
  idKeys: ['story_id', 'id'],
  titleKeys: ['story_name', 'name'],
  subtitleKeys: ['story_brand', 'story_city'],
  imageKeys: ['story_image_url', 'story_image'],
  excludeKeys: ['categories'],
};

export async function fetchStories(force = false): Promise<ModuleRow[]> {
  return readList('stories', 'stories', STORY_SPEC, force);
}

export const createStory = (values: Record<string, string>) =>
  postJson<unknown>('stories/create', values);

export const updateStory = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`stories/${encodeURIComponent(id)}/update`, values);

export const deleteStory = (id: string) =>
  postJson<unknown>(`stories/${encodeURIComponent(id)}/delete`, {});

const ARTICLE_SPEC: RowSpec = {
  idKeys: ['id', 'article_id'],
  titleKeys: ['title'],
  subtitleKeys: ['slug', 'date2'],
  imageKeys: ['image_url', 'image'],
  excludeKeys: ['categories'],
};

export async function fetchArticles(force = false): Promise<ModuleRow[]> {
  return readList('articles', 'articles', ARTICLE_SPEC, force);
}

export const createArticle = (values: Record<string, string>) =>
  postJson<unknown>('articles/create', values);

export const updateArticle = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`articles/${encodeURIComponent(id)}/update`, values);

export const deleteArticle = (id: string) =>
  postJson<unknown>(`articles/${encodeURIComponent(id)}/delete`, {});

const NEWS_SPEC: RowSpec = {
  idKeys: ['id', 'news_id'],
  titleKeys: ['title'],
  subtitleKeys: ['slug', 'date2'],
  imageKeys: ['image_url', 'image'],
  excludeKeys: ['categories'],
};

export async function fetchNews(force = false): Promise<ModuleRow[]> {
  return readList('news', 'news', NEWS_SPEC, force);
}

export const createNews = (values: Record<string, string>) =>
  postJson<unknown>('news/create', values);

export const updateNews = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`news/${encodeURIComponent(id)}/update`, values);

export const deleteNews = (id: string) =>
  postJson<unknown>(`news/${encodeURIComponent(id)}/delete`, {});

const BLOG_SPEC: RowSpec = {
  idKeys: ['id', 'blog_id'],
  titleKeys: ['title'],
  subtitleKeys: ['slug', 'date2'],
  imageKeys: ['image_url', 'image'],
  excludeKeys: ['categories'],
};

export async function fetchBlogs(force = false): Promise<ModuleRow[]> {
  return readList('blogs', 'blogs', BLOG_SPEC, force);
}

export const createBlog = (values: Record<string, string>) =>
  postJson<unknown>('blogs/create', values);

export const updateBlog = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`blogs/${encodeURIComponent(id)}/update`, values);

export const deleteBlog = (id: string) =>
  postJson<unknown>(`blogs/${encodeURIComponent(id)}/delete`, {});

const PARTNER_SPEC: RowSpec = {
  idKeys: ['partner_id', 'id'],
  titleKeys: ['partner_name', 'name'],
  imageKeys: ['partner_logo_url', 'partner_logo'],
  excludeKeys: ['categories'],
};

export async function fetchPartners(force = false): Promise<ModuleRow[]> {
  return readList('partners', 'partners', PARTNER_SPEC, force);
}

export const createPartner = (values: Record<string, string>) =>
  postJson<unknown>('partners/create', values);

export const updatePartner = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`partners/${encodeURIComponent(id)}/update`, values);

export const deletePartner = (id: string) =>
  postJson<unknown>(`partners/${encodeURIComponent(id)}/delete`, {});

const CITY_SPEC: RowSpec = {
  idKeys: ['id', 'city_id'],
  titleKeys: ['name', 'city_name'],
  excludeKeys: ['categories'],
};

export async function fetchCities(force = false): Promise<ModuleRow[]> {
  return readList('cities', 'cities', CITY_SPEC, force);
}

export const createCity = (values: Record<string, string>) =>
  postJson<unknown>('cities/create', values);

export const updateCity = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`cities/${encodeURIComponent(id)}/update`, values);

export const deleteCity = (id: string) =>
  postJson<unknown>(`cities/${encodeURIComponent(id)}/delete`, {});

const OFFICE_SPEC: RowSpec = {
  idKeys: ['id', 'office_id'],
  titleKeys: ['title', 'name'],
  subtitleKeys: ['type', 'address'],
  excludeKeys: ['categories'],
};

export async function fetchOffices(force = false): Promise<ModuleRow[]> {
  return readList('offices', 'offices', OFFICE_SPEC, force);
}

export const createOffice = (values: Record<string, string>) =>
  postJson<unknown>('offices/create', values);

export const updateOffice = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`offices/${encodeURIComponent(id)}/update`, values);

export const deleteOffice = (id: string) =>
  postJson<unknown>(`offices/${encodeURIComponent(id)}/delete`, {});

const REVENUE_SPEC: RowSpec = {
  idKeys: ['id', 'revenue_id', 're_id'],
  titleKeys: ['re_company'],
  subtitleKeys: ['re_amount', 're_date'],
  excludeKeys: ['categories'],
};

export async function fetchWebsiteRevenue(
  force = false,
): Promise<ModuleRow[]> {
  return readList('website-revenue', 'website_revenue', REVENUE_SPEC, force);
}

export const createWebsiteRevenue = (values: Record<string, string>) =>
  postJson<unknown>('website-revenue/create', values);

export const deleteWebsiteRevenue = (id: string) =>
  postJson<unknown>(`website-revenue/${encodeURIComponent(id)}/delete`, {});

const PAYMENT_INFO_SPEC: RowSpec = {
  idKeys: ['id', 'payment_id'],
  titleKeys: ['amount'],
  subtitleKeys: ['description', 'comment'],
  excludeKeys: ['categories'],
};

export async function fetchPaymentInfo(force = false): Promise<ModuleRow[]> {
  return readList('payment-info', 'payment_info', PAYMENT_INFO_SPEC, force);
}

export const createPaymentInfo = (values: Record<string, string>) =>
  postJson<unknown>('payment-info/create', values);

export const updatePaymentInfo = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`payment-info/${encodeURIComponent(id)}/update`, values);

export const deletePaymentInfo = (id: string) =>
  postJson<unknown>(`payment-info/${encodeURIComponent(id)}/delete`, {});

const CONTACT_SPEC: RowSpec = {
  idKeys: ['id', 'cr_id', 'contact_id'],
  titleKeys: ['cr_name', 'name'],
  subtitleKeys: ['cr_email', 'cr_subject'],
  excludeKeys: ['categories'],
};

export async function fetchContacts(force = false): Promise<ModuleRow[]> {
  return readList('contacts', 'contacts', CONTACT_SPEC, force);
}

/* -------------------------------------------------------------------------- */
/*  Requests                                                                   */
/* -------------------------------------------------------------------------- */

const LEAD_SPEC: RowSpec = {
  idKeys: ['e_id', 'lead_id', 'id'],
  titleKeys: ['e_firstname', 'investor', 'name'],
  subtitleKeys: ['e_emailaddress', 'e_phonenumber', 'co_name'],
  excludeKeys: ['categories', 'req_comment'],
};

function addLeadValues(row: ModuleRow): ModuleRow {
  const first = pickString(row.raw, ['e_firstname', 'firstname']);
  const last = pickString(row.raw, ['e_lastname', 'lastname']);
  const internal = row as ModuleRowInternal;
  internal.title = [first, last].filter(Boolean).join(' ') || row.title;
  internal.subtitle =
    pickString(row.raw, ['co_name', 'e_emailaddress']) || row.subtitle;
  Object.assign(internal.valueKeys, {
    e_id: ['e_id', 'lead_id', 'id'],
    e_co_id: ['e_co_id', 'co_id'],
  });
  return internal;
}

export async function fetchAssignedRequests(
  force = false,
): Promise<ModuleRow[]> {
  const rows = await readList('leads', 'leads', LEAD_SPEC, force);
  return rows.map(addLeadValues);
}

export async function fetchInvestorRequests(
  force = false,
): Promise<ModuleRow[]> {
  const rows = await readList(
    'leads/investor-requests',
    'leads',
    LEAD_SPEC,
    force,
  );
  return rows.map(addLeadValues);
}
