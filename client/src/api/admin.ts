import { apiFetch } from './http';
import { shrinkImages } from '../lib/compressImage';

export type Role = "ADMIN" | "APPROVAL_MANAGER" | "SENIOR" | "MANAGER" | "AGENT" | "USER" | "PC" | "OWNER";

export type AdminUser = {
    id: string;
    email: string;
    firstName: string;
    lastName: string | null;
    role: Role;
    customRoleId?: string | null;
    departmentId: string | null;
    occupationId?: string | null;
    storeId: string | null;
    isActive: boolean;
    deactivatedAt?: string | null;
    avatarUrl: string | null;
    phone?: string | null;
    gender?: Gender | null;
    dressTypeId?: string | null;
    reportsToId?: string | null;
    weekOffDays?: number[] | null;
    employeeId?: string | null;
    canCompleteAll?: boolean;
    checklistQuestionView?: boolean;
    createdAt: string;
};

export type Gender = 'FEMALE' | 'MALE';

export type CreateUserPayload = {
    email: string;
    password: string;
    firstName: string;
    lastName?: string;
    role: Role;
    customRoleId?: string;
    departmentId?: string;
    occupationId?: string | null;
    storeId?: string;
    gender?: Gender;
    dressTypeId?: string | null;
    reportsToId?: string | null;
    phone?: string;
    weekOffDays?: number[];
    /** Left out, the next one is given automatically. */
    employeeId?: string;
    sendSetupCode?: boolean;
};

export type UpdateUserPayload = Partial<Omit<CreateUserPayload, "password" | "customRoleId" | "departmentId" | "storeId" | "gender" | "dressTypeId" | "reportsToId" | "phone">> & {
    reportsToId?: string | null;
    phone?: string;
    isActive?: boolean;
    customRoleId?: string | null;
    departmentId?: string | null;
    storeId?: string | null;
    gender?: Gender | null;
    dressTypeId?: string | null;
    weekOffDays?: number[];
    canCompleteAll?: boolean;
    checklistQuestionView?: boolean;
};
export type BulkUpdateUsersPayload = {
    ids: string[];
    departmentId?: string | null;
    storeId?: string | null;
    role?: Role;
    /** By name: each department gets it on its own list. Null takes it away. */
    occupation?: string | null;
};

export type ApiResponse<T> = { success: boolean; data: T };

export type ImportRole = 'USER' | 'AGENT' | 'MANAGER' | 'SENIOR' | 'APPROVAL_MANAGER';

export type UserImportRow = {
    rowIndex: number;
    email: string;
    firstName: string;
    lastName: string | null;
    role: ImportRole;
    roleText: string | null;
    roleMatched: boolean;
    /** What they do, from the Designation column. */
    occupation: string | null;
    employeeId: string | null;
    employeeIdProblem: 'invalid' | 'twice' | null;
    /** The file says they have left. */
    left: boolean;
    departmentText: string | null;
    departmentId: string | null;
    /** Several stores have a department of this name and the file does not say which store. */
    departmentShared: boolean;
    storeText: string | null;
    storeId: string | null;
    phone: string | null;
    phoneInvalid: boolean;
    phoneText: string | null;
    gender: Gender | null;
    emailInvalid: boolean;
    duplicateInFile: boolean;
    alreadyExists: boolean;
};

export type UserImportPreview = {
    rows: UserImportRow[];
    skippedEmpty: number;
    truncated: boolean;
    unknownColumns: string[];
    departments: string[];
    stores: string[];
};

export type ImportUserPayload = Pick<UserImportRow, 'rowIndex' | 'email' | 'firstName' | 'lastName' | 'role' | 'departmentId' | 'storeId' | 'phone' | 'gender' | 'occupation' | 'employeeId'>;

/** What changes for someone in the app already. The department is used only when they have none. */
export type ImportUpdatePayload = { rowIndex: number; id: string; occupation: string | null; employeeId: string | null; departmentId: string | null };

/** Everyone signs in the first time with the same temporary password, or with a code sent to their own email. */
export type ImportSignIn = { password: string } | { sendSetupCode: true };

export type ImportPeoplePayload = {
    users: ImportUserPayload[];
    updates: ImportUpdatePayload[];
    /** Left out when nobody new is added. */
    signIn?: ImportSignIn;
};

export type UserImportResult = {
    created: number;
    setupCodesSent: number;
    /** People added, but whose designation could not be saved. */
    withoutOccupation: number;
    /** People already in the app who got everything they were meant to. */
    updated: number;
    failed: { rowIndex: number; email: string; reason: string }[];
};

export type PaginatedResponse<T> = {
    success: boolean;
    data:    T[];
    meta:    { page: number; limit: number; total: number; totalPages: number; hasNext: boolean };
};

export type UserPresence = {
    id: string;
    online: boolean;
    lastActiveAt: string | null;
};

/** Someone without an occupation, and the one their checklists point to, if any. */
export type OccupationSuggestion = {
    userId: string;
    occupation: string | null;
    checklists: string[];
};

/** One person in a staff list. `active` is false only when the list itself says they have left. */
export type OccupationFileRow = {
    name: string;
    email: string;
    occupation: string;
    active: boolean;
};

export type OffboardingSummary = {
    openTickets: number;
    openTasks: number;
    checklists: { id: string; name: string }[];
    categories: { id: string; name: string }[];
    auditQuestions: number;
    hasOpenWork: boolean;
};

export const adminApi = {
    getAll: () => apiFetch<ApiResponse<AdminUser[]>>("/users"),

    getPage: (page = 1, limit = 20) =>
        apiFetch<PaginatedResponse<AdminUser>>(`/users?page=${page}&limit=${limit}`),

    getOne: (id: string) => apiFetch<ApiResponse<AdminUser>>(`/users/${id}`),
    importPreview: (file: File) => {
        const body = new FormData();
        body.append('file', file);
        return apiFetch<ApiResponse<UserImportPreview>>('/users/import/preview', { method: 'POST', body });
    },
    importMany: ({ users, updates, signIn }: ImportPeoplePayload) =>
        apiFetch<ApiResponse<UserImportResult>>('/users/import', { method: 'POST', body: JSON.stringify({ users, updates, ...signIn }) }),

    create: (payload: CreateUserPayload) =>
        apiFetch<ApiResponse<AdminUser> & { setupCodeSent?: boolean }>("/users", { method: "POST", body: JSON.stringify(payload) }),

    sendPasswordCode: (id: string) =>
        apiFetch<ApiResponse<{ sent: boolean }>>(`/users/${id}/send-password-code`, { method: "POST" }),

    update: (id: string, payload: UpdateUserPayload) =>
        apiFetch<ApiResponse<AdminUser>>(`/users/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

    bulkUpdate: (payload: BulkUpdateUsersPayload) =>
        apiFetch<ApiResponse<{ updated: number }>>("/users/bulk", { method: "PATCH", body: JSON.stringify(payload) }),

    getOccupationSuggestions: () => apiFetch<ApiResponse<OccupationSuggestion[]>>("/users/occupation-suggestions"),

    setOccupations: (people: { id: string; occupation: string }[]) =>
        apiFetch<ApiResponse<{ updated: number }>>("/users/occupations", { method: "PATCH", body: JSON.stringify({ people }) }),

    readOccupationFile: (file: File) => {
        const body = new FormData();
        body.append('file', file);
        return apiFetch<ApiResponse<OccupationFileRow[]>>('/users/occupation-file', { method: 'POST', body });
    },

    delete: (id: string) =>
        apiFetch<ApiResponse<{ deleted: boolean }>>(`/users/${id}`, { method: "DELETE" }),

    getOffboarding: (id: string) =>
        apiFetch<ApiResponse<OffboardingSummary>>(`/users/${id}/offboarding`),

    offboard: (id: string, payload: { transferToUserId?: string }) =>
        apiFetch<ApiResponse<{ summary: OffboardingSummary; transferredTo: string | null }>>(`/users/${id}/offboard`, {
            method: "POST",
            body: JSON.stringify(payload),
        }),

    resetPassword: (id: string, password: string) =>
        apiFetch<ApiResponse<{ reset: boolean }>>(`/users/${id}/reset-password`, {
            method: "POST",
            body: JSON.stringify({ password }),
        }),

    uploadAvatar: async (id: string, file: File) => {
        const formData = new FormData();
        formData.append("avatar", (await shrinkImages([file]))[0]);
        return apiFetch<ApiResponse<AdminUser>>(`/users/${id}/avatar`, { method: "POST", body: formData });
    },

    removeAvatar: (id: string) =>
        apiFetch<ApiResponse<AdminUser>>(`/users/${id}/avatar`, { method: "DELETE" }),

    getPresence: () => apiFetch<ApiResponse<UserPresence[]>>("/users/presence"),
};
