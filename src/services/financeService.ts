import { get, postJson } from './httpClient';
import {
  fetchModuleRows,
  type ModuleRow,
  type RowSpec,
} from './moduleService';

/**
 * Invoices, receipts, commission, accounts and payroll.
 *
 * Every endpoint here is from `ADMIN_API.md`. List rows are returned as the
 * shared `ModuleRow` shape so the generic module screen can render them; the
 * detail/action functions are exported for screens that need them.
 */

/* -------------------------------------------------------------------------- */
/*  Invoices & receipts                                                        */
/* -------------------------------------------------------------------------- */

const INVOICE_SPEC: RowSpec = {
  idKeys: ['id', 'invoice_id'],
  titleKeys: ['bill_to'],
  subtitleKeys: ['invoice_number', 'invoice_date', 'total', 'status'],
  excludeKeys: ['categories'],
};

export async function fetchInvoices(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('invoices', 'invoices', INVOICE_SPEC, force);
}

export const fetchInvoice = (id: string) =>
  get<Record<string, unknown>>(`invoices/${encodeURIComponent(id)}`);

export const fetchInvoiceBrands = () => get<unknown>('invoices/brands');

export const createInvoice = (values: Record<string, string>) =>
  postJson<unknown>('invoices/create', values);

export const updateInvoice = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`invoices/${encodeURIComponent(id)}/update`, values);

export const recordInvoicePayment = (
  id: string,
  values: Record<string, string>,
) => postJson<unknown>(`invoices/${encodeURIComponent(id)}/payment`, values);

export const deleteInvoice = (id: string, reason: string) =>
  postJson<unknown>(`invoices/${encodeURIComponent(id)}/delete`, { reason });

const RECEIPT_SPEC: RowSpec = {
  idKeys: ['id', 'receipt_id'],
  titleKeys: ['received_from', 'bill_to'],
  subtitleKeys: ['receipt_number', 'amount', 'created_at', 'cheque_date'],
  excludeKeys: ['categories'],
};

export async function fetchReceipts(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('receipts', 'receipts', RECEIPT_SPEC, force);
}

export const fetchReceipt = (id: string) =>
  get<Record<string, unknown>>(`receipts/${encodeURIComponent(id)}`);

export const deleteReceipt = (id: string, reason: string) =>
  postJson<unknown>(`receipts/${encodeURIComponent(id)}/delete`, { reason });

/* -------------------------------------------------------------------------- */
/*  Commission                                                                 */
/* -------------------------------------------------------------------------- */

const COMMISSION_SPEC: RowSpec = {
  idKeys: ['id', 'commission_id'],
  titleKeys: ['brand_name', 'employee_name'],
  subtitleKeys: ['status', 'amount'],
  excludeKeys: ['categories'],
};

export async function fetchCommissionReport(
  force = false,
): Promise<ModuleRow[]> {
  return fetchModuleRows('commission', 'commission', COMMISSION_SPEC, force);
}

const COMMISSION_RULE_SPEC: RowSpec = {
  idKeys: ['id', 'rule_id'],
  titleKeys: ['brand_name'],
  subtitleKeys: ['commission_type', 'commission_value', 'status'],
  excludeKeys: ['categories'],
};

export async function fetchCommissionRules(
  force = false,
): Promise<ModuleRow[]> {
  return fetchModuleRows(
    'commission/rules',
    'rules',
    COMMISSION_RULE_SPEC,
    force,
  );
}

export const saveCommissionRule = (values: Record<string, string>) =>
  postJson<unknown>('commission/rules/save', values);

export const updateCommissionRule = (
  id: string,
  values: Record<string, string>,
) => postJson<unknown>(`commission/rules/${encodeURIComponent(id)}/update`, values);

export const deleteCommissionRule = (id: string) =>
  postJson<unknown>(`commission/rules/${encodeURIComponent(id)}/delete`, {});

/* -------------------------------------------------------------------------- */
/*  Accounts                                                                   */
/* -------------------------------------------------------------------------- */

const TRANSACTION_SPEC: RowSpec = {
  idKeys: ['id', 'transaction_id', 't_id'],
  titleKeys: ['description', 'category'],
  subtitleKeys: ['transaction_date', 'transaction_type', 'amount'],
  excludeKeys: ['categories'],
};

export async function fetchTransactions(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows(
    'transactions',
    'transactions',
    TRANSACTION_SPEC,
    force,
  );
}

export const createTransaction = (values: Record<string, string>) =>
  postJson<unknown>('transactions/create', values);

export const updateTransaction = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`transactions/${encodeURIComponent(id)}/update`, values);

export const deleteTransaction = (id: string) =>
  postJson<unknown>(`transactions/${encodeURIComponent(id)}/delete`, {});

const LEDGER_SPEC: RowSpec = {
  idKeys: ['id', 'account_id', 'ledger_id'],
  titleKeys: ['account_name', 'name'],
  subtitleKeys: ['account_code', 'account_type'],
  excludeKeys: ['categories'],
};

export async function fetchLedgers(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('ledgers', 'ledgers', LEDGER_SPEC, force);
}

export const fetchLedger = (
  id: string,
  query?: Record<string, string | undefined>,
) => get<unknown>(`ledgers/${encodeURIComponent(id)}`, query);

export const createLedger = (values: Record<string, string>) =>
  postJson<unknown>('ledgers/create', values);

const CHEQUE_SPEC: RowSpec = {
  idKeys: ['id', 'cheque_id'],
  titleKeys: ['cheque_number', 'number'],
  subtitleKeys: ['status', 'bank_name', 'amount'],
  excludeKeys: ['categories'],
};

export async function fetchCheques(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('cheques', 'cheques', CHEQUE_SPEC, force);
}

export const updateCheque = (id: string, values: Record<string, string>) =>
  postJson<unknown>(`cheques/${encodeURIComponent(id)}/update`, values);

const PETTY_CASH_SPEC: RowSpec = {
  idKeys: ['id', 'petty_cash_id'],
  titleKeys: ['category', 'description'],
  subtitleKeys: ['transaction_date', 'amount'],
  excludeKeys: ['categories'],
};

export async function fetchPettyCash(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('petty-cash', 'petty_cash', PETTY_CASH_SPEC, force);
}

export const createPettyCash = (values: Record<string, string>) =>
  postJson<unknown>('petty-cash/create', values);

const EXPENSE_CATEGORY_SPEC: RowSpec = {
  idKeys: ['id', 'category_id'],
  titleKeys: ['name'],
  subtitleKeys: ['type', 'status'],
  excludeKeys: ['categories'],
};

export async function fetchExpenseCategories(
  force = false,
): Promise<ModuleRow[]> {
  return fetchModuleRows(
    'expense-categories',
    'expense_categories',
    EXPENSE_CATEGORY_SPEC,
    force,
  );
}

export const createExpenseCategory = (values: Record<string, string>) =>
  postJson<unknown>('expense-categories/create', values);

export const updateExpenseCategory = (
  id: string,
  values: Record<string, string>,
) => postJson<unknown>(`expense-categories/${encodeURIComponent(id)}/update`, values);

export const deleteExpenseCategory = (id: string) =>
  postJson<unknown>(`expense-categories/${encodeURIComponent(id)}/delete`, {});

const RECOVERY_SPEC: RowSpec = {
  idKeys: ['id', 'invoice_id'],
  titleKeys: ['bill_to', 'brand'],
  subtitleKeys: ['total', 'balance', 'status'],
  excludeKeys: ['categories'],
};

export async function fetchRecovery(force = false): Promise<ModuleRow[]> {
  return fetchModuleRows('recovery', 'recovery', RECOVERY_SPEC, force);
}

export const saveRecoveryNote = (id: string, notes: string) =>
  postJson<unknown>(`recovery/${encodeURIComponent(id)}/note`, { notes });

const EMPLOYEE_REVENUE_SPEC: RowSpec = {
  idKeys: ['id', 'revenue_id'],
  titleKeys: ['employee_name', 'emp_name'],
  subtitleKeys: ['revenue_date', 'amount'],
  excludeKeys: ['categories'],
};

export async function fetchEmployeeRevenue(
  force = false,
): Promise<ModuleRow[]> {
  return fetchModuleRows(
    'employee-revenue',
    'employee_revenue',
    EMPLOYEE_REVENUE_SPEC,
    force,
  );
}

export const createEmployeeRevenue = (values: Record<string, string>) =>
  postJson<unknown>('employee-revenue/create', values);

export const updateEmployeeRevenue = (
  id: string,
  values: Record<string, string>,
) => postJson<unknown>(`employee-revenue/${encodeURIComponent(id)}/update`, values);

export const deleteEmployeeRevenue = (id: string) =>
  postJson<unknown>(`employee-revenue/${encodeURIComponent(id)}/delete`, {});

/* -------------------------------------------------------------------------- */
/*  Payroll & reports                                                          */
/* -------------------------------------------------------------------------- */

export const fetchPayrollEmployees = async (
  force = false,
): Promise<ModuleRow[]> => {
  const spec: RowSpec = {
    idKeys: ['id', 'emp_id', 'employee_id'],
    titleKeys: ['name', 'emp_name'],
    subtitleKeys: ['a_position', 'salary', 'status'],
    excludeKeys: ['categories'],
  };
  return fetchModuleRows('payroll/employees', 'employees', spec, force);
};

export const fetchPayrollSheet = (month: string) =>
  get<unknown>('payroll/sheet', { month });

export const fetchAccountsReport = (query?: Record<
  string,
  string | undefined
>) => get<unknown>('accounts/reports', query);

export const fetchAccountBrands = (brand?: string) =>
  get<unknown>('accounts/brands', { brand });
