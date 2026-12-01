/**
 * Permission keys returned by the admin API's `POST auth/login` and
 * `GET auth/me` (see ADMIN_API.md).
 *
 * The server is still the authority — every endpoint enforces these. The keys
 * here exist so the app can avoid offering a screen or button the admin cannot
 * use, and so a `403` is the exception rather than the normal path.
 *
 * A role can carry keys this app has no UI for. Keeping the type as `string`
 * means an unknown key is harmless.
 *
 * `is_super_admin` short-circuits every check: the API allows a super admin
 * everything, regardless of the keys on the response. Pass that flag through
 * the helpers rather than trying to enumerate every key.
 */
export type PermissionKey = string;

export const P = {
  dashboardView: 'dashboard.view',

  // Leads & CRM
  leadsView: 'leads.view',
  leadsList: 'leads.list',
  leadsEdit: 'leads.edit',
  leadsAssign: 'leads.assign',
  leadsDelete: 'leads.delete',

  followupsView: 'followups.view',
  followupsAdd: 'followups.add',
  followupsEdit: 'followups.edit',

  pipelineManage: 'pipeline.manage',

  reportsView: 'reports.view',
  /** Team API only; retained while the escape hatch exists. */
  reportsAdd: 'reports.add',

  tasksView: 'tasks.view',
  tasksAdd: 'tasks.add',
  tasksEdit: 'tasks.edit',

  brandsView: 'brands.view',
  brandsAdd: 'brands.add',
  brandsEdit: 'brands.edit',

  meetingsView: 'meetings.view',
  meetingsEdit: 'meetings.edit',

  showsView: 'shows.view',
  showsEdit: 'shows.edit',

  // Directory
  employeesView: 'employees.view',
  employeesAdd: 'employees.add',
  employeesEdit: 'employees.edit',

  usersView: 'users.view',
  usersEdit: 'users.edit',

  companiesView: 'companies.view',
  companiesAdd: 'companies.add',
  companiesEdit: 'companies.edit',

  propertiesView: 'properties.view',
  propertiesAdd: 'properties.add',
  propertiesEdit: 'properties.edit',
  propertiesDelete: 'properties.delete',

  // Company media & franchise cards
  companyMediaView: 'company_media.view',
  companyMediaAdd: 'company_media.add',
  companyMediaDelete: 'company_media.delete',
  companyMediaManage: 'company_media.manage',
  franchiseCardsManage: 'franchise_cards.manage',

  // Website content
  categoriesView: 'categories.view',
  categoriesAdd: 'categories.add',
  categoriesEdit: 'categories.edit',
  categoriesDelete: 'categories.delete',

  eventsView: 'events.view',
  eventsAdd: 'events.add',
  eventsEdit: 'events.edit',
  eventsDelete: 'events.delete',

  jobsView: 'jobs.view',
  jobsAdd: 'jobs.add',
  jobsEdit: 'jobs.edit',
  jobsDelete: 'jobs.delete',

  resaleView: 'resale.view',
  resaleAdd: 'resale.add',
  resaleEdit: 'resale.edit',
  resaleDelete: 'resale.delete',

  adsView: 'ads.view',
  adsAdd: 'ads.add',
  adsEdit: 'ads.edit',
  adsDelete: 'ads.delete',

  downloadsView: 'downloads.view',
  downloadsAdd: 'downloads.add',
  downloadsEdit: 'downloads.edit',
  downloadsDelete: 'downloads.delete',

  testimonialsView: 'testimonials.view',
  testimonialsAdd: 'testimonials.add',
  testimonialsEdit: 'testimonials.edit',
  testimonialsDelete: 'testimonials.delete',

  storiesView: 'stories.view',
  storiesAdd: 'stories.add',
  storiesEdit: 'stories.edit',
  storiesDelete: 'stories.delete',

  articlesView: 'articles.view',
  articlesAdd: 'articles.add',
  articlesEdit: 'articles.edit',
  articlesDelete: 'articles.delete',

  newsView: 'news.view',
  newsAdd: 'news.add',
  newsEdit: 'news.edit',
  newsDelete: 'news.delete',

  blogsView: 'blogs.view',
  blogsAdd: 'blogs.add',
  blogsEdit: 'blogs.edit',
  blogsDelete: 'blogs.delete',

  partnersView: 'partners.view',
  partnersAdd: 'partners.add',
  partnersEdit: 'partners.edit',
  partnersDelete: 'partners.delete',

  citiesView: 'cities.view',
  citiesAdd: 'cities.add',
  citiesEdit: 'cities.edit',
  citiesDelete: 'cities.delete',

  officesView: 'offices.view',
  officesAdd: 'offices.add',
  officesEdit: 'offices.edit',
  officesDelete: 'offices.delete',

  contactsView: 'contacts.view',

  subscribersView: 'subscribers.view',
  subscribersDelete: 'subscribers.delete',

  websiteRevenueView: 'website_revenue.view',
  websiteRevenueAdd: 'website_revenue.add',
  websiteRevenueDelete: 'website_revenue.delete',

  paymentInfoView: 'payment_info.view',
  paymentInfoAdd: 'payment_info.add',
  paymentInfoEdit: 'payment_info.edit',
  paymentInfoDelete: 'payment_info.delete',

  settingsManage: 'settings.manage',

  // Invoices, receipts & commission
  invoicesView: 'invoices.view',
  invoicesAdd: 'invoices.add',
  invoicesEdit: 'invoices.edit',
  invoicesPayment: 'invoices.payment',
  invoicesDelete: 'invoices.delete',

  receiptsView: 'receipts.view',
  receiptsDelete: 'receipts.delete',

  commissionView: 'commission.view',
  commissionManage: 'commission.manage',

  // Accounts
  transactionsView: 'transactions.view',
  transactionsAdd: 'transactions.add',
  transactionsEdit: 'transactions.edit',
  transactionsDelete: 'transactions.delete',

  ledgersView: 'ledgers.view',
  ledgersManage: 'ledgers.manage',

  chequesView: 'cheques.view',
  chequesEdit: 'cheques.edit',

  pettyCashView: 'petty_cash.view',
  pettyCashAdd: 'petty_cash.add',

  expenseCategoriesManage: 'expense_categories.manage',

  accountReportsView: 'account_reports.view',
  accountBrandsView: 'account_brands.view',

  recoveryView: 'recovery.view',
  recoveryEdit: 'recovery.edit',

  employeeRevenueView: 'employee_revenue.view',
  employeeRevenueAdd: 'employee_revenue.add',
  employeeRevenueEdit: 'employee_revenue.edit',
  employeeRevenueDelete: 'employee_revenue.delete',

  payrollView: 'payroll.view',

  // Employee monitoring
  monitoringView: 'monitoring.view',
  monitoringManage: 'monitoring.manage',

  // Roles & permissions
  rolesManage: 'roles.manage',

  // WhatsApp
  whatsappView: 'whatsapp.view',
  whatsappSend: 'whatsapp.send',
  whatsappBrand: 'whatsapp.brand',
  whatsappManage: 'whatsapp.manage',
  whatsappInvoice: 'whatsapp.invoice',
} as const;

/** Permission keys this app knows how to use in its UI. */
export const APP_PERMISSION_KEYS: PermissionKey[] = Object.values(P);

/**
 * `permission_keys` is authoritative when present.
 *
 * `null` means the server did not send the field at all — for example an older
 * deployment, or `/auth/me` returning only the profile. In that case the app
 * keeps behaving like it did before permissions existed instead of hiding every
 * screen. An empty array is different: it means the server said "no access".
 */
export type PermissionSet = readonly string[] | null;

export function hasPermission(
  permissions: PermissionSet,
  key: PermissionKey,
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) {
    return true;
  }
  if (permissions === null) {
    return true;
  }
  return permissions.includes(key);
}

export function hasAnyPermission(
  permissions: PermissionSet,
  keys: readonly PermissionKey[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) {
    return true;
  }
  if (keys.length === 0) {
    return true;
  }
  return keys.some(key => hasPermission(permissions, key));
}

export function hasAllPermissions(
  permissions: PermissionSet,
  keys: readonly PermissionKey[],
  isSuperAdmin = false,
): boolean {
  if (isSuperAdmin) {
    return true;
  }
  return keys.every(key => hasPermission(permissions, key));
}

/** Case-insensitive search used by the drawer's section filter. */
export function matchesPermissionSearch(
  keys: readonly PermissionKey[],
  query: string,
): boolean {
  const term = query.trim().toLowerCase();
  if (!term) {
    return true;
  }
  return keys.some(key => key.toLowerCase().includes(term));
}
