import { USE_MOCK } from '../config';
import { get, postJson } from './httpClient';
import { delay, pickString } from './utils';
import { buildRow, type ModuleRow } from './moduleService';

/**
 * Tasks are the one module where "edit" is not a record update: the API only
 * exposes comments and assignment status, and both are `$_POST`-driven.
 */

const TASK_SPEC = {
  idKeys: ['id', 'task_id', 't_id'],
  titleKeys: ['title', 'task_title', 'name'],
  subtitleKeys: ['status', 'task_status'],
};

export async function fetchTasks(status = '0'): Promise<ModuleRow[]> {
  if (USE_MOCK) {
    await delay();
    return [];
  }
  const data = await get<
    Record<string, unknown>[] | { tasks?: Record<string, unknown>[] }
  >('tasks', { status, per_page: 200 });
  const rows = Array.isArray(data) ? data : (data?.tasks ?? []);
  return rows
    .filter((row): row is Record<string, unknown> => Boolean(row))
    .map(row => buildRow(row, TASK_SPEC));
}

export interface TaskComment {
  id: string;
  comment: string;
  created: string;
}

export interface TaskAssignee {
  assignId: string;
  empId: string;
  empName: string;
}

export interface TaskDetail {
  task: Record<string, unknown>;
  assign: TaskAssignee;
  comments: TaskComment[];
  employees: Record<string, unknown>[];
}

export async function fetchTaskDetail(taskId: string): Promise<TaskDetail> {
  if (USE_MOCK) {
    await delay();
    return {
      task: {},
      assign: { assignId: '', empId: '', empName: '' },
      comments: [],
      employees: [],
    };
  }

  const data = await get<{
    task?: Record<string, unknown>;
    assignments?: Record<string, unknown>[];
    assigned?: Record<string, unknown>[];
    assign?: Record<string, unknown>;
    comments?: Record<string, unknown>[];
    employee?: Record<string, unknown>[];
    employees?: Record<string, unknown>[];
  }>(`tasks/${encodeURIComponent(taskId)}`);

  const assign =
    data?.assign ??
    data?.assignments?.[0] ??
    data?.assigned?.[0] ??
    {};
  return {
    task: data?.task ?? {},
    assign: {
      // The admin API updates the task itself, not an assignment row. Keeping
      // the task id here means the existing toggle stays enabled.
      assignId: pickString(assign, ['assign_id', 'id']) || taskId,
      empId: pickString(assign, ['emp_id', 'employee_id']),
      empName:
        pickString(assign, ['emp_name', 'name', 'employee_name']) ||
        `${pickString(assign, ['u_firstname', 'firstname'])} ${pickString(
          assign,
          ['u_lastname', 'lastname'],
        )}`.trim(),
    },
    comments: (data?.comments ?? []).map(row => ({
      id: pickString(row, ['comment_id', 'id']),
      comment: pickString(row, ['comment', 'text', 'description']),
      created: pickString(row, ['created', 'comment_date', 'date_created']),
    })),
    employees: data?.employee ?? data?.employees ?? data?.assigned ?? [],
  };
}

/**
 * POST /api/admin/tasks/:id/comment — JSON body.
 */
export async function addTaskComment(
  taskId: string,
  comment: string,
): Promise<boolean> {
  if (USE_MOCK) {
    await delay();
    return true;
  }
  await postJson<unknown>(
    `tasks/${encodeURIComponent(taskId)}/comment`,
    { comment: comment.trim() },
  );
  return true;
}

/**
 * POST /api/admin/tasks/:id/update — the admin API updates the task itself.
 * `assignId` is kept in the signature for the screen's existing call shape.
 */
export async function updateTaskStatus(
  assignId: string,
  status: string,
  taskId: string,
): Promise<boolean> {
  if (USE_MOCK) {
    await delay();
    return true;
  }
  void assignId;
  await postJson<unknown>(
    `tasks/${encodeURIComponent(taskId)}/update`,
    { status },
  );
  return true;
}
