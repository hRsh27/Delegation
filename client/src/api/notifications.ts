import { apiFetch } from "./http"

export type Notification = {
    id : string;
    type : string;
    title : string;
    message : string;
    ticketId : string | null;
    taskId : string | null;
    checklistInstanceId : string | null;
    checklistMissed? : boolean;
    isRead : boolean;
    createdAt : string;
}

export type ApiResponse<T> = { success : boolean ; data : T};

export type NotificationPageParams = { before? : string; unreadOnly : boolean; limit : number };

export type AppPushPlatform = 'ANDROID' | 'IOS';
export type PushStatus = { configured : boolean; publicKey : string | null; devices : number; appPlatforms? : AppPushPlatform[] };
export type NotificationPrefs = { quietStart : string | null; quietEnd : string | null; morningDigest : boolean };

export const notificationApi = {
    getAll : () => apiFetch<ApiResponse<Notification[]>>("/notifications"),
    getPage : ({ before, unreadOnly, limit } : NotificationPageParams) => {
        const params = new URLSearchParams({ limit : String(limit) })
        if (before) params.set("before", before)
        if (unreadOnly) params.set("unread", "1")
        return apiFetch<ApiResponse<Notification[]>>(`/notifications?${params.toString()}`)
    },
    unreadCount : () => apiFetch<ApiResponse<{ unread : number }>>("/notifications/unread-count"),
    markRead : (id : string) => apiFetch<ApiResponse<Notification>>(`/notifications/${id}/read`, { method : "PATCH"}),
    markAllRead : () => apiFetch<{success : boolean}>('/notifications/read-all', { method : "PATCH"}),
    markUnread : (ids : string[]) => apiFetch<{success : boolean}>('/notifications/unread', { method : "PATCH", body : JSON.stringify({ ids })}),
    pushStatus : () => apiFetch<ApiResponse<PushStatus>>('/notifications/push'),
    pushSubscribe : (subscription : PushSubscriptionJSON) => apiFetch<{success : boolean}>('/notifications/push/subscribe', { method : "POST", body : JSON.stringify(subscription)}),
    pushUnsubscribe : (endpoint : string) => apiFetch<{success : boolean}>('/notifications/push/unsubscribe', { method : "POST", body : JSON.stringify({ endpoint })}),
    pushRegisterApp : (device : { platform : AppPushPlatform; token : string }) => apiFetch<{success : boolean}>('/notifications/push/app', { method : "POST", body : JSON.stringify(device)}),
    pushRemoveApp : (token : string) => apiFetch<{success : boolean}>('/notifications/push/app/remove', { method : "POST", body : JSON.stringify({ token })}),
    getPreferences : () => apiFetch<ApiResponse<NotificationPrefs>>('/notifications/preferences'),
    savePreferences : (prefs : NotificationPrefs) => apiFetch<ApiResponse<NotificationPrefs>>('/notifications/preferences', { method : "PUT", body : JSON.stringify(prefs)}),
}
