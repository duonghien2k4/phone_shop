import { api } from "@/lib/api-client";

export type SupportChatStatus = "OPEN" | "CLOSED";
export type SupportSenderType = "CUSTOMER" | "ADMIN";

export interface SupportChatPerson {
  id: number;
  email: string;
  profile: {
    fullName: string | null;
    phone?: string | null;
    avatarUrl: string | null;
  } | null;
}

export interface SupportChatMessage {
  id: number;
  conversationId: number;
  senderId: number;
  senderType: SupportSenderType;
  clientMessageId: string;
  content: string;
  isRecalled: boolean;
  recalledAt: string | null;
  createdAt: string;
  sender: SupportChatPerson;
}

export interface SupportConversation {
  id: number;
  customerId: number;
  assignedAdminId: number | null;
  status: SupportChatStatus;
  lastMessageAt: string | null;
  createdAt: string;
  updatedAt: string;
  customer: SupportChatPerson;
  assignedAdmin: SupportChatPerson | null;
  messages?: SupportChatMessage[];
  unreadCount?: number;
}

interface MessagePage {
  items: SupportChatMessage[];
  pageInfo: {
    hasMore: boolean;
    nextBeforeId: number | null;
  };
}

interface ConversationList {
  items: SupportConversation[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export const supportChatService = {
  openConversation: (authToken: string) =>
    api.post<SupportConversation>("/chat/conversations", undefined, {
      headers: { Authorization: `Bearer ${authToken}` },
      skipAuthRefresh: true,
    }),

  getMyConversation: () =>
    api.get<SupportConversation | null>("/chat/conversations/mine"),

  getMessages: (
    conversationId: number,
    beforeId?: number,
    authToken?: string,
  ) => {
    const params = new URLSearchParams({ limit: "50" });
    if (beforeId) params.set("beforeId", String(beforeId));
    return api.get<MessagePage>(
      `/chat/conversations/${conversationId}/messages?${params.toString()}`,
      authToken
        ? {
            headers: { Authorization: `Bearer ${authToken}` },
            skipAuthRefresh: true,
          }
        : undefined,
    );
  },

  markRead: (
    conversationId: number,
    lastReadMessageId: number,
    authToken?: string,
  ) =>
    api.post<{ lastReadMessageId: number; unreadCount: number }>(
      `/chat/conversations/${conversationId}/read`,
      { lastReadMessageId },
      authToken
        ? {
            headers: { Authorization: `Bearer ${authToken}` },
            skipAuthRefresh: true,
          }
        : undefined,
    ),

  listAdminConversations: (options: {
    page?: number;
    limit?: number;
    status?: SupportChatStatus | "ALL";
    search?: string;
  }) => {
    const params = new URLSearchParams({
      page: String(options.page ?? 1),
      limit: String(options.limit ?? 30),
    });
    if (options.status && options.status !== "ALL") {
      params.set("status", options.status);
    }
    if (options.search?.trim()) params.set("search", options.search.trim());
    return api.get<ConversationList>(
      `/admin/chat/conversations?${params.toString()}`,
    );
  },

  getAdminConversation: (id: number) =>
    api.get<SupportConversation>(`/admin/chat/conversations/${id}`),

  updateStatus: (id: number, status: SupportChatStatus) =>
    api.patch<SupportConversation>(`/admin/chat/conversations/${id}/status`, {
      status,
    }),

  assign: (id: number, assignedAdminId: number | null) =>
    api.patch<SupportConversation>(
      `/admin/chat/conversations/${id}/assignment`,
      { assignedAdminId },
    ),
};
