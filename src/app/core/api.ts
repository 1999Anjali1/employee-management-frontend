import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import {
  Absence,
  AssistantAnswer,
  AuditEntry,
  DashboardData,
  Employee,
  EmployeeInput,
  LeaveBalance,
  LeaveInput,
  LeavePreview,
  LeaveRequest,
  Page,
  Role,
  StaffDocument,
  User,
} from './models';

type Query = Record<string, string | number | null | undefined>;
const params = (query: Query) =>
  new HttpParams({
    fromObject: Object.fromEntries(
      Object.entries(query).filter(([, v]) => v !== null && v !== undefined && v !== ''),
    ) as Record<string, string | number>,
  });

/** Every call to the server, in one typed place. */
@Injectable({ providedIn: 'root' })
export class Api {
  private readonly http = inject(HttpClient);

  options = () => this.http.get<{ demo: boolean }>('/api/auth/options');
  me = () => this.http.get<User>('/api/auth/me');
  signIn = (email: string, password: string) =>
    this.http.post<User>('/api/auth/login', { email, password });
  signOut = () => this.http.post<void>('/api/auth/logout', {});
  forgotPassword = (email: string) =>
    this.http.post<{ message: string }>('/api/auth/forgot-password', { email });
  resetPassword = (token: string, password: string) =>
    this.http.post<{ message: string }>('/api/auth/reset-password', { token, password });
  changePassword = (current_password: string, password: string) =>
    this.http.post<{ message: string }>('/api/auth/change-password', {
      current_password,
      password,
    });

  dashboard = () => this.http.get<DashboardData>('/api/dashboard');

  employees = (query: Query) =>
    this.http.get<Page<Employee>>('/api/employees', { params: params(query) });
  employee = (id: number) => this.http.get<Employee>(`/api/employees/${id}`);
  departments = () => this.http.get<string[]>('/api/employees/departments');
  saveEmployee = (id: number | null, data: EmployeeInput) =>
    id
      ? this.http.put<Employee>(`/api/employees/${id}`, data)
      : this.http.post<Employee>('/api/employees', data);
  archive = (id: number) => this.http.delete<void>(`/api/employees/${id}`);
  restore = (id: number) => this.http.post<Employee>(`/api/employees/${id}/restore`, {});
  invite = (id: number, role: Role) =>
    this.http.post<{ sent: boolean; link?: string }>(`/api/employees/${id}/account`, { role });
  changeRole = (id: number, role: Role) =>
    this.http.put<void>(`/api/employees/${id}/account`, { role });
  salaryBand = (department: string, position: string) =>
    this.http.get<{
      people: number;
      min: number;
      max: number;
      median: number;
      basis: 'position' | 'department';
    } | null>('/api/employees/salary-band', { params: params({ department, position }) });

  leave = (query: Query) =>
    this.http.get<Page<LeaveRequest>>('/api/leave', { params: params(query) });
  balances = () => this.http.get<LeaveBalance[]>('/api/leave/balances');
  calendar = (from: string, to: string, department?: string) =>
    this.http.get<Absence[]>('/api/leave/calendar', { params: params({ from, to, department }) });
  previewLeave = (data: LeaveInput) => this.http.post<LeavePreview>('/api/leave/preview', data);
  requestLeave = (data: LeaveInput) => this.http.post<LeaveRequest>('/api/leave', data);
  decideLeave = (id: number, approve: boolean, note = '') =>
    this.http.post<LeaveRequest>(`/api/leave/${id}/decision`, { approve, note });
  cancelLeave = (id: number) => this.http.post<LeaveRequest>(`/api/leave/${id}/cancel`, {});

  documents = (query: Query = {}) =>
    this.http.get<StaffDocument[]>('/api/documents', { params: params(query) });
  saveDocument = (data: {
    employee_id: number;
    type: string;
    last_four: string;
    expiry_date: string;
  }) => this.http.post<StaffDocument>('/api/documents', data);
  deleteDocument = (id: number) => this.http.delete<void>(`/api/documents/${id}`);

  audit = (query: Query) =>
    this.http.get<Page<AuditEntry>>('/api/audit', { params: params(query) });

  ask = (messages: { role: 'user' | 'assistant'; content: string }[]) =>
    this.http.post<AssistantAnswer>('/api/assistant/chat', { messages });
  readResume(file: File) {
    const body = new FormData();
    body.append('resume', file);
    return this.http.post<Partial<Record<keyof EmployeeInput, string>>>(
      '/api/assistant/resume',
      body,
    );
  }
}
