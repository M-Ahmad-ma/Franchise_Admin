import { get, postJson } from './httpClient';
import {
  buildRow,
  fetchModuleRows,
  type ModuleRow,
  type RowSpec,
} from './moduleService';

/**
 * Employee monitoring, roles & permissions, and WhatsApp.
 *
 * Every endpoint is from `ADMIN_API.md`. The list functions return `ModuleRow`
 * so the generic module screen can render them; the action functions are
 * exported for the custom screens that will need them.
 */

type Query = Record<string, string | number | undefined>;

/* -------------------------------------------------------------------------- */
/*  Employee monitoring                                                        */
/* -------------------------------------------------------------------------- */

const MONITORING_SPEC: RowSpec = {
  idKeys: ['id', 'emp_id', 'employee_id'],
  titleKeys: ['name', 'emp_name', 'employee_name'],
  subtitleKeys: ['status', 'online', 'hours', 'calls'],
  excludeKeys: ['categories'],
};

/**
 * GET /monitoring — the team's online state, hours, calls and targets.
 *
 * The documentation calls the payload "Team" but does not name the wrapper, so
 * an array and the common `employees` / `team` / `monitoring` keys are all
 * accepted.
 */
export async function fetchMonitoring(force = false): Promise<ModuleRow[]> {
  void force;
  const data = await get<unknown>('monitoring');
  const record =
    data && typeof data === 'object' && !Array.isArray(data)
      ? (data as Record<string, unknown>)
      : null;
  const rows = Array.isArray(data)
    ? data
    : (record?.employees ??
      record?.team ??
      record?.monitoring ??
      record?.rows ??
      []);

  if (!Array.isArray(rows)) {
    return [];
  }
  return rows
    .filter((row): row is Record<string, unknown> =>
      Boolean(row) && typeof row === 'object' && !Array.isArray(row),
    )
    .map(row => buildRow(row, MONITORING_SPEC));
}

export const fetchMonitoringDetail = (id: string, query?: Query) =>
  get<unknown>(`monitoring/${encodeURIComponent(id)}`, query);

export const sendMonitoringFeedback = (
  id: string,
  message: string,
  forDate?: string,
) =>
  postJson<unknown>(`monitoring/${encodeURIComponent(id)}/feedback`, {
    message,
    for_date: forDate,
  });

export const deleteMonitoringFeedback = (id: string) =>
  postJson<unknown>(
    `monitoring/feedback/${encodeURIComponent(id)}/delete`,
    {},
  );

export const fetchMonitoringSettings = () => get<unknown>('monitoring/settings');

export const updateMonitoringSettings = (values: Record<string, unknown>) =>
  postJson<unknown>('monitoring/settings/update', values);

export const setMonitoringTargets = (
  id: string,
  values: Record<string, unknown>,
) => postJson<unknown>(`monitoring/${encodeURIComponent(id)}/targets`, values);

/* -------------------------------------------------------------------------- */
/*  Roles & permissions                                                        */
/* -------------------------------------------------------------------------- */

const ROLE_SPEC: RowSpec = {
  idKeys: ['id', 'role_id'],
  titleKeys: ['name', 'role_name'],
  subtitleKeys: ['description'],
  excludeKeys: ['categories'],
};

export async function fetchRoles(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('roles', 'roles', ROLE_SPEC, force);
}

export const fetchRolePermissions = () => get<unknown>('roles/permissions');

export const fetchRole = (id: string) =>
  get<unknown>(`roles/${encodeURIComponent(id)}`);

export const createRole = (values: Record<string, unknown>) =>
  postJson<unknown>('roles/create', values);

export const updateRole = (id: string, values: Record<string, unknown>) =>
  postJson<unknown>(`roles/${encodeURIComponent(id)}/update`, values);

export const deleteRole = (id: string) =>
  postJson<unknown>(`roles/${encodeURIComponent(id)}/delete`, {});

const STAFF_ROLE_SPEC: RowSpec = {
  idKeys: ['id', 'u_id', 'user_id'],
  titleKeys: ['name', 'u_name', 'emp_name'],
  subtitleKeys: ['email', 'u_email', 'panel'],
  excludeKeys: ['categories'],
};

export async function fetchStaffRoles(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('roles/users', 'users', STAFF_ROLE_SPEC, force);
}

export const fetchStaffRole = (id: string) =>
  get<unknown>(`roles/users/${encodeURIComponent(id)}`);

export const updateStaffRoles = (id: string, values: Record<string, unknown>) =>
  postJson<unknown>(`roles/users/${encodeURIComponent(id)}/update`, values);

/* -------------------------------------------------------------------------- */
/*  WhatsApp                                                                   */
/* -------------------------------------------------------------------------- */

const WHATSAPP_SPEC: RowSpec = {
  idKeys: ['id', 'conversation_id'],
  titleKeys: ['name', 'contact_name', 'phone'],
  subtitleKeys: ['phone', 'last_message', 'updated_at', 'unread'],
  excludeKeys: ['categories'],
};

/** GET /whatsapp/conversations — chats, newest first. */
export async function fetchWhatsappConversations(
  force = false,
): Promise<ModuleRow[]> {
  void force;
  const data = await get<Record<string, unknown>>(
    'whatsapp/conversations',
    { per_page: 100 },
  );
  const rows = data?.conversations;
  if (!Array.isArray(rows)) {
    return [];
  }
  return rows
    .filter((row): row is Record<string, unknown> =>
      Boolean(row) && typeof row === 'object' && !Array.isArray(row),
    )
    .map(row => buildRow(row, WHATSAPP_SPEC));
}

export const fetchWhatsappConversation = (id: string) =>
  get<unknown>(`whatsapp/conversations/${encodeURIComponent(id)}`);

export const fetchWhatsappMessages = (id: string, query?: Query) =>
  get<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/messages`,
    query,
  );

export const markWhatsappRead = (id: string) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/read`,
    {},
  );

export const sendWhatsappMessage = (
  id: string,
  values: Record<string, unknown>,
) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/send`,
    values,
  );

const TEMPLATE_SPEC: RowSpec = {
  idKeys: ['id', 'template_id'],
  titleKeys: ['name', 'template_name'],
  subtitleKeys: ['status', 'category', 'language'],
  excludeKeys: ['categories'],
};

export async function fetchWhatsappTemplates(
  force = false,
): Promise<ModuleRow[]> {
  return fetchModuleRows(
    'whatsapp/templates',
    'templates',
    TEMPLATE_SPEC,
    force,
  );
}

export const sendWhatsappTemplate = (
  id: string,
  values: Record<string, unknown>,
) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/template`,
    values,
  );

export const recordWhatsappOptIn = (id: string, source: string) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/optin`,
    { source },
  );

export const recordWhatsappOptOut = (id: string) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/optout`,
    {},
  );

export const openWhatsappLeadChat = (leadId: string) =>
  postJson<unknown>(`whatsapp/leads/${encodeURIComponent(leadId)}`, {});

export const fetchWhatsappShareTargets = (query?: Query) =>
  get<unknown>('whatsapp/share/targets', query);

export const shareWhatsapp = (values: Record<string, unknown>) =>
  postJson<unknown>('whatsapp/share', values);

export const assignWhatsappConversation = (id: string, employeeId: number) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/assign`,
    { employee_id: employeeId },
  );

export const linkWhatsappConversation = (id: string, leadId: number) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/link`,
    { lead_id: leadId },
  );

export const deleteWhatsappConversation = (id: string) =>
  postJson<unknown>(
    `whatsapp/conversations/${encodeURIComponent(id)}/delete`,
    {},
  );

export const sendWhatsappInvoice = (
  id: string,
  values: Record<string, unknown>,
) =>
  postJson<unknown>(`whatsapp/invoices/${encodeURIComponent(id)}`, values);

export const fetchWhatsappUnread = () => get<unknown>('whatsapp/unread');
