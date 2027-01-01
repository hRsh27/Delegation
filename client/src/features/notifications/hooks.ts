import { useInfiniteQuery, useMutation , useQuery , useQueryClient, type InfiniteData, type QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { notificationApi, type Notification } from "../../api/notifications";

const KEY = ["notifications"] as const;
const COUNT_KEY = [...KEY, "unread-count"] as const;
const PAGE_KEY = ["notifications", "page"] as const;
const PAGE_SIZE = 30;

const cursorOf = (n : Notification) => `${n.createdAt}|${n.id}`;

const patchPages = (queryClient : QueryClient, patch : (n : Notification) => Notification) =>
    queryClient.setQueriesData<InfiniteData<Notification[], string | undefined>>({ queryKey : PAGE_KEY }, (old) =>
        old && { ...old, pages : old.pages.map((page) => page.map(patch)) });

/** Every notification this device has loaded, once each: the newest list and the pages of the full one. */
const loadedNotifications = (queryClient : QueryClient) => {
    const pages = queryClient.getQueriesData<InfiniteData<Notification[], string | undefined>>({ queryKey : PAGE_KEY });
    const all = [...(queryClient.getQueryData<Notification[]>(KEY) ?? []), ...pages.flatMap(([, data]) => data?.pages.flat() ?? [])];
    return [...new Map(all.map((n) => [n.id, n])).values()];
};

export const useNotificationPages = (unreadOnly : boolean) => {
    const { token } = useAuth()
    return useInfiniteQuery({
        queryKey : [...PAGE_KEY, unreadOnly ? "unread" : "all"],
        queryFn : ({ pageParam }) => notificationApi.getPage({ before : pageParam, unreadOnly, limit : PAGE_SIZE }).then(r => r.data),
        initialPageParam : undefined as string | undefined,
        getNextPageParam : (last) => (last.length < PAGE_SIZE ? undefined : cursorOf(last[last.length - 1])),
        enabled : !!token,
    })
}

export const useNotificationsQuery = () => {
    const { token } = useAuth()
    return useQuery({
        queryKey : KEY,
        queryFn : () => notificationApi.getAll().then(r => r.data),
        enabled : !!token
    })
}

export const useUnreadCountQuery = () => {
    const { token } = useAuth()
    return useQuery({
        queryKey : COUNT_KEY,
        queryFn : () => notificationApi.unreadCount().then(r => r.data.unread),
        enabled : !!token
    })
}

export const useMarkNotificationReadMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : ( id : string) => notificationApi.markRead(id),
        onMutate : async (id: string) => {
            await queryClient.cancelQueries({ queryKey : KEY });
            const previous = queryClient.getQueryData<Notification[]>(KEY);
            const previousCount = queryClient.getQueryData<number>(COUNT_KEY);
            const wasUnread = loadedNotifications(queryClient).some((n) => n.id === id && !n.isRead);
            queryClient.setQueryData<Notification[]>(KEY, (old) => old?.map((n) => (n.id === id ? { ...n, isRead : true } : n)));
            patchPages(queryClient, (n) => (n.id === id ? { ...n, isRead : true } : n));
            if (wasUnread) queryClient.setQueryData<number>(COUNT_KEY, (c) => c === undefined ? c : Math.max(0, c - 1));
            return { previous, previousCount };
        },
        onError : (_err, _id, context) => {
            if (context?.previous) queryClient.setQueryData(KEY, context.previous);
            if (context?.previousCount !== undefined) queryClient.setQueryData(COUNT_KEY, context.previousCount);
            toast.error("Couldn't mark that as read. Try again.");
        },
        onSettled : () => queryClient.invalidateQueries({ queryKey : KEY })
    })
};

export const useMarkAllNotificationsReadMutation = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn : () => notificationApi.markAllRead(),
        onMutate : async () => {
            await queryClient.cancelQueries({ queryKey : KEY });
            const previous = queryClient.getQueryData<Notification[]>(KEY);
            const previousCount = queryClient.getQueryData<number>(COUNT_KEY);
            const unreadIds = loadedNotifications(queryClient).filter((n) => !n.isRead).map((n) => n.id);
            queryClient.setQueryData<Notification[]>(KEY, (old) => old?.map((n) => ({ ...n, isRead : true })));
            patchPages(queryClient, (n) => ({ ...n, isRead : true }));
            queryClient.setQueryData<number>(COUNT_KEY, 0);
            return { previous, previousCount, unreadIds };
        },
        onSuccess : (_data, _vars, context) => {
            const ids = context?.unreadIds ?? [];
            toast.success("Marked all as read", ids.length === 0 ? undefined : {
                duration : 8000,
                action : {
                    label : "Undo",
                    onClick : () => {
                        queryClient.setQueryData<Notification[]>(KEY, (old) => old?.map((n) => (ids.includes(n.id) ? { ...n, isRead : false } : n)));
                        patchPages(queryClient, (n) => (ids.includes(n.id) ? { ...n, isRead : false } : n));
                        notificationApi.markUnread(ids)
                            .catch(() => toast.error("Couldn't undo that. Try again."))
                            .finally(() => queryClient.invalidateQueries({ queryKey : KEY }));
                    },
                },
            });
        },
        onError : (_err, _vars, context) => {
            if (context?.previous) queryClient.setQueryData(KEY, context.previous);
            if (context?.previousCount !== undefined) queryClient.setQueryData(COUNT_KEY, context.previousCount);
            toast.error("Couldn't mark everything as read. Try again.");
        },
        onSettled : () => queryClient.invalidateQueries({ queryKey : KEY })
    })
}
