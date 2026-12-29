export type Role = 'admin' | 'manager' | 'employee';
export type LeaveType = 'annual' | 'sick' | 'emergency' | 'unpaid';
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type DocumentStatus = 'expired' | 'urgent' | 'soon' | 'valid';

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
  employee_id: number | null;
  is_demo: boolean;
}

export interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  department: string | null;
  position: string | null;
  hire_date: string | null;
  manager_id: number | null;
  manager_name: string | null;
  archived_at: string | null;
  /** Only present when the signed-in user may see it. */
  phone?: string | null;
  salary?: number | null;
  account_role?: Role | null;
}
export type EmployeeInput = Pick<
  Employee,
  | 'first_name'
  | 'last_name'
  | 'email'
  | 'phone'
  | 'department'
  | 'position'
  | 'salary'
  | 'hire_date'
  | 'manager_id'
>;

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface LeaveBalance {
  code: LeaveType;
  name: string;
  entitled: number | null;
  used: number;
  pending: number;
  remaining: number | null;
}
export interface LeaveInput {
  type: LeaveType;
  start_date: string;
  end_date: string;
  reason?: string;
}
export interface LeavePreview {
  days: number;
  type_name: string;
  remaining_after: number | null;
}
export interface LeaveRequest {
  id: number;
  employee_id: number;
  employee_name: string;
  department: string | null;
  type: LeaveType;
  type_name: string;
  start_date: string;
  end_date: string;
  days: number;
  reason: string;
  status: LeaveStatus;
  decision_note: string | null;
  decided_by_name: string | null;
  can_decide: boolean;
  can_cancel: boolean;
}
export type Absence = Pick<
  LeaveRequest,
  | 'id'
  | 'employee_id'
  | 'employee_name'
  | 'department'
  | 'start_date'
  | 'end_date'
  | 'days'
  | 'type_name'
>;

export interface StaffDocument {
  id: number;
  employee_id: number;
  employee_name: string;
  department: string | null;
  type: string;
  type_name: string;
  last_four: string | null;
  expiry_date: string;
  days_left: number;
  status: DocumentStatus;
}

export interface AuditEntry {
  id: number;
  actor_name: string;
  action: string;
  entity: string;
  summary: string;
  changes: Record<string, { from: unknown; to: unknown }> | null;
  created_at: string;
}

export interface DashboardData {
  today: string;
  balances: LeaveBalance[];
  my_leave: LeaveRequest[];
  my_documents: StaffDocument[];
  away: Absence[];
  pending?: { items: LeaveRequest[]; total: number };
  team?: { id: number; name: string; position: string | null }[];
  totals?: { employees: number; departments: number; recent_hires: number };
  by_department?: { name: string; people: number }[];
  expiring?: StaffDocument[];
}

export type Proposal =
  | ({ kind: 'request_leave' } & Required<LeaveInput> & LeavePreview)
  | {
      kind: 'decide_leave';
      request_id: number;
      approve: boolean;
      employee_name: string;
      type_name: string;
      start_date: string;
      end_date: string;
      days: number;
    };
export interface AssistantAnswer {
  reply: string;
  steps: string[];
  mode: 'ai' | 'basic';
  proposal?: Proposal;
}
