"use client";

import {
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  MessageCircle,
  Send,
  Undo2,
  UserRound,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { io, Socket } from "socket.io-client";
import { ConfirmationDialog } from "@/components/ui/ConfirmationDialog";
import { useAuth } from "@/hooks/useAuth";
import { getApiAuthToken, getApiSocketOrigin } from "@/lib/api-client";
import {
  SupportChatMessage,
  SupportChatStatus,
  SupportConversation,
  supportChatService,
} from "@/services/support-chat.service";
import { toast } from "@/store/useToastStore";

interface SocketAck {
  success: boolean;
  error?: string;
  message?: SupportChatMessage;
}

type StatusFilter = SupportChatStatus | "ALL";

function mergeMessage(
  current: SupportChatMessage[],
  incoming: SupportChatMessage,
) {
  return [
    ...current.filter(
      (message) =>
        message.id !== incoming.id &&
        message.clientMessageId !== incoming.clientMessageId,
    ),
    incoming,
  ].sort((a, b) => a.id - b.id);
}

function customerName(conversation: SupportConversation) {
  return (
    conversation.customer.profile?.fullName?.trim() ||
    conversation.customer.email
  );
}

export function MessageCenterTab() {
  const { user, isAdmin } = useAuth();
  const [conversations, setConversations] = useState<SupportConversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [selectedConversation, setSelectedConversation] =
    useState<SupportConversation | null>(null);
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [hasOlderMessages, setHasOlderMessages] = useState(false);
  const [loadingOlderMessages, setLoadingOlderMessages] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("OPEN");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [listLoading, setListLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [peerOnline, setPeerOnline] = useState(false);
  const [peerTyping, setPeerTyping] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [sending, setSending] = useState(false);
  const [recallingMessageId, setRecallingMessageId] = useState<number | null>(
    null,
  );
  const [messageToRecall, setMessageToRecall] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [readThroughId, setReadThroughId] = useState(0);
  const socketRef = useRef<Socket | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<number | null>(null);
  const selectedConversationRef = useRef<SupportConversation | null>(null);
  const loadConversationsRef = useRef<(() => Promise<void>) | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sentTypingRef = useRef(false);

  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation;
  }, [selectedConversation]);

  const loadConversations = useCallback(async () => {
    setListLoading(true);
    try {
      const result = await supportChatService.listAdminConversations({
        page,
        limit: 30,
        status: statusFilter,
        search,
      });
      setConversations(result.items);
      setTotalPages(Math.max(result.pagination.totalPages, 1));
      setSelectedId((current) => {
        if (current && result.items.some((item) => item.id === current)) {
          return current;
        }
        return result.items[0]?.id ?? null;
      });
      setError("");
    } catch (loadError) {
      setError(
        loadError instanceof Error
          ? loadError.message
          : "Không tải được danh sách hội thoại.",
      );
    } finally {
      setListLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    loadConversationsRef.current = loadConversations;
  }, [loadConversations]);

  useEffect(() => {
    const timer = setTimeout(() => void loadConversations(), 250);
    return () => clearTimeout(timer);
  }, [loadConversations]);

  useEffect(() => {
    if (!isAdmin) return;
    let activeSocket: Socket | null = null;
    let cancelled = false;
    void getApiAuthToken(true)
      .then((token) => {
        if (!token) throw new Error("Phiên quản trị không hợp lệ.");
        if (cancelled) return;
        const socket = io(`${getApiSocketOrigin()}/chat`, {
          auth: { token },
          autoConnect: false,
          reconnection: true,
          transports: ["websocket", "polling"],
        });
        activeSocket = socket;
        socketRef.current = socket;
        socket.on("connect", () => setConnected(true));
        socket.on("disconnect", () => setConnected(false));
        socket.on("connect_error", () => setConnected(false));
        socket.on(
          "conversation:updated",
          (event: {
            conversationId: number;
            message?: SupportChatMessage;
            recalled?: boolean;
          }) => {
            if (event.message) {
              setConversations((current) =>
                current.map((conversation) =>
                  conversation.id === event.conversationId
                    ? {
                        ...conversation,
                        lastMessageAt: event.message!.createdAt,
                        messages: [event.message!],
                        unreadCount:
                          event.recalled ||
                          selectedIdRef.current === event.conversationId
                            ? conversation.unreadCount
                            : (conversation.unreadCount ?? 0) + 1,
                      }
                    : conversation,
                ),
              );
            }
            void loadConversationsRef.current?.();
          },
        );
        socket.on(
          "user:online",
          (event: { userId?: number; userType?: string; online?: boolean }) => {
            if (
              event.userType === "CUSTOMER" &&
              selectedConversationRef.current?.customerId === event.userId
            ) {
              setPeerOnline(Boolean(event.online));
            }
          },
        );
        socket.on(
          "user:offline",
          (event: { userId?: number; userType?: string }) => {
            if (
              event.userType === "CUSTOMER" &&
              selectedConversationRef.current?.customerId === event.userId
            ) {
              setPeerOnline(false);
            }
          },
        );
        socket.on("message:new", (message: SupportChatMessage) => {
          if (message.conversationId !== selectedIdRef.current) return;
          setMessages((current) => mergeMessage(current, message));
          if (
            message.senderId ===
            selectedConversationRef.current?.customerId
          ) {
            socket.emit(
              "chat:read",
              {
                conversationId: message.conversationId,
                lastReadMessageId: message.id,
              },
              (ack: SocketAck) => {
                if (ack.success) setReadThroughId(message.id);
              },
            );
          }
        });
        socket.on("message:recalled", (message: SupportChatMessage) => {
          if (message.conversationId !== selectedIdRef.current) return;
          setMessages((current) => mergeMessage(current, message));
        });
        socket.on("typing:start", (event: { conversationId?: number }) => {
          if (event.conversationId === selectedIdRef.current)
            setPeerTyping(true);
        });
        socket.on("typing:stop", (event: { conversationId?: number }) => {
          if (event.conversationId === selectedIdRef.current)
            setPeerTyping(false);
        });
        socket.on(
          "message:read",
          (event: { conversationId?: number; lastReadMessageId?: number }) => {
            if (
              event.conversationId === selectedIdRef.current &&
              event.lastReadMessageId
            ) {
              setReadThroughId(event.lastReadMessageId);
            }
          },
        );
        socket.connect();
      })
      .catch((socketError: unknown) => {
        if (!cancelled) {
          setError(
            socketError instanceof Error
              ? socketError.message
              : "Không thể kết nối chat trực tiếp.",
          );
        }
      });

    return () => {
      cancelled = true;
      activeSocket?.disconnect();
      if (socketRef.current === activeSocket) socketRef.current = null;
    };
  }, [isAdmin]);

  useEffect(() => {
    if (!selectedId) {
      return;
    }
    let cancelled = false;
    const socket = socketRef.current;
    if (socket?.connected) {
      socket.emit("chat:join", { conversationId: selectedId });
    }
    const loadSelectedConversation = async () => {
      const authToken = await getApiAuthToken(true);
      if (!authToken) throw new Error("Phiên quản trị không hợp lệ.");
      const [conversation, pageResult] = await Promise.all([
        supportChatService.getAdminConversation(selectedId),
        supportChatService.getMessages(selectedId, undefined, authToken),
      ]);
      if (cancelled) return;
      setSelectedConversation(conversation);
      setMessages(pageResult.items);
      setHasOlderMessages(pageResult.pageInfo.hasMore);
      if (pageResult.items.length > 0) {
        const lastMessage = pageResult.items[pageResult.items.length - 1];
        void supportChatService
          .markRead(selectedId, lastMessage.id, authToken)
          .then((result) => {
            if (!cancelled) setReadThroughId(result.lastReadMessageId);
          })
          .catch((readError: unknown) => {
            if (!cancelled) {
              toast.error(
                readError instanceof Error
                  ? readError.message
                  : "Không cập nhật được trạng thái đã đọc.",
              );
            }
          });
      }
    };
    void loadSelectedConversation().catch((threadError: unknown) => {
      if (!cancelled) {
        setError(
          threadError instanceof Error
            ? threadError.message
            : "Không tải được nội dung hội thoại.",
        );
        toast.error(
          threadError instanceof Error
            ? threadError.message
            : "Không tải được nội dung hội thoại.",
        );
      }
    });

    return () => {
      cancelled = true;
      if (socket?.connected)
        socket.emit("chat:leave", { conversationId: selectedId });
    };
  }, [selectedId]);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket?.connected || !selectedId) return;
    socket.emit("chat:join", { conversationId: selectedId });
  }, [connected, selectedConversation, selectedId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, peerTyping]);

  useEffect(
    () => () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    },
    [],
  );

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const activeConversation =
    selectedConversation?.id === selectedId ? selectedConversation : null;
  const isThreadLoading = Boolean(selectedId && !activeConversation && !error);

  const handleStatusChange = async (status: SupportChatStatus) => {
    if (!selectedId) return;
    try {
      const updated = await supportChatService.updateStatus(selectedId, status);
      setSelectedConversation(updated);
      toast.success(
        status === "CLOSED" ? "Đã đóng hội thoại." : "Đã mở lại hội thoại.",
      );
      await loadConversations();
    } catch (statusError) {
      toast.error(
        statusError instanceof Error
          ? statusError.message
          : "Không cập nhật được trạng thái.",
      );
    }
  };

  const handleAssignment = async () => {
    if (!selectedId || !user) return;
    const assignedAdminId =
      selectedConversation?.assignedAdminId === user.id ? null : user.id;
    try {
      const updated = await supportChatService.assign(
        selectedId,
        assignedAdminId,
      );
      setSelectedConversation(updated);
      toast.success(
        assignedAdminId ? "Đã nhận xử lý hội thoại." : "Đã bỏ nhận hội thoại.",
      );
      await loadConversations();
    } catch (assignmentError) {
      toast.error(
        assignmentError instanceof Error
          ? assignmentError.message
          : "Không cập nhật được người phụ trách.",
      );
    }
  };

  const loadOlderMessages = async () => {
    if (!selectedId || !messages.length || loadingOlderMessages) return;
    setLoadingOlderMessages(true);
    try {
      const authToken = await getApiAuthToken(true);
      if (!authToken) throw new Error("Phiên quản trị không hợp lệ.");
      const pageResult = await supportChatService.getMessages(
        selectedId,
        messages[0].id,
        authToken,
      );
      setMessages((current) => {
        const merged = [...current];
        for (const message of pageResult.items) {
          if (!merged.some((item) => item.id === message.id)) {
            merged.push(message);
          }
        }
        return merged.sort((a, b) => a.id - b.id);
      });
      setHasOlderMessages(pageResult.pageInfo.hasMore);
    } catch (loadError) {
      toast.error(
        loadError instanceof Error
          ? loadError.message
          : "Không tải được tin nhắn cũ hơn.",
      );
    } finally {
      setLoadingOlderMessages(false);
    }
  };

  const handleTyping = (value: string) => {
    setMessageText(value);
    const socket = socketRef.current;
    if (!socket || !selectedId || !connected || !value.trim()) return;
    if (!sentTypingRef.current) {
      socket.emit("typing:start", { conversationId: selectedId });
      sentTypingRef.current = true;
    }
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit("typing:stop", { conversationId: selectedId });
      sentTypingRef.current = false;
    }, 900);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const socket = socketRef.current;
    const content = messageText.trim();
    if (!socket || !selectedId || !content || sending) return;
    if (!socket.connected) {
      toast.error("Chưa kết nối được với khách hàng.");
      return;
    }
    setSending(true);
    socket.timeout(10000).emit(
      "message:send",
      {
        conversationId: selectedId,
        clientMessageId: crypto.randomUUID(),
        content,
      },
      (timeoutError: Error | null, ack?: SocketAck) => {
        setSending(false);
        if (timeoutError || !ack?.success || !ack.message) {
          toast.error(
            ack?.error ??
              "Không gửi được tin nhắn. Hãy kiểm tra kết nối và thử lại.",
          );
          return;
        }
        setMessages((current) => mergeMessage(current, ack.message!));
        setMessageText("");
        if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
        socket.emit("typing:stop", { conversationId: selectedId });
        sentTypingRef.current = false;
      },
    );
  };

  const handleRecall = (messageId: number) => {
    setMessageToRecall(messageId);
  };

  const confirmRecall = () => {
    const messageId = messageToRecall;
    const socket = socketRef.current;
    setMessageToRecall(null);
    if (
      messageId === null ||
      !socket?.connected ||
      !selectedId ||
      recallingMessageId !== null
    ) {
      toast.error("Chưa kết nối được với hội thoại.");
      return;
    }

    setRecallingMessageId(messageId);
    socket.timeout(10000).emit(
      "message:revoke",
      { conversationId: selectedId, messageId },
      (timeoutError: Error | null, ack?: SocketAck) => {
        setRecallingMessageId(null);
        if (timeoutError || !ack?.success || !ack.message) {
          toast.error(ack?.error ?? "Không thể thu hồi tin nhắn. Vui lòng thử lại.");
          return;
        }
        setMessages((current) => mergeMessage(current, ack.message!));
        toast.success("Đã thu hồi tin nhắn.");
      },
    );
  };

  if (!isAdmin) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Trung tâm tin nhắn chỉ dành cho quản trị viên.
      </div>
    );
  }

  return (
    <>
    <section className="min-h-[650px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:flex lg:h-[calc(100dvh-10.5rem)] lg:min-h-[480px] lg:flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            Trung tâm tin nhắn
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Trao đổi trực tiếp với khách hàng
            <span
              className={`ml-2 inline-flex items-center gap-1 ${connected ? "text-emerald-600" : "text-slate-400"}`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${connected ? "bg-emerald-500" : "bg-slate-400"}`}
              />
              {connected ? "Đang kết nối" : "Đang kết nối lại"}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            aria-label="Tìm khách hàng"
            value={search}
            onChange={(event) => handleSearch(event.target.value)}
            placeholder="Tên, email hoặc số điện thoại"
            className="h-9 w-56 rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-blue-400"
          />
          <select
            aria-label="Lọc trạng thái hội thoại"
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as StatusFilter);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm"
          >
            <option value="OPEN">Đang mở</option>
            <option value="CLOSED">Đã đóng</option>
            <option value="ALL">Tất cả</option>
          </select>
        </div>
      </header>

      {error && (
        <div className="border-b border-rose-200 bg-rose-50 px-5 py-2 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid min-h-[590px] grid-cols-1 lg:min-h-0 lg:flex-1 lg:grid-cols-[300px_minmax(0,1fr)_240px]">
        <aside className="flex min-h-[250px] flex-col border-b border-slate-200 lg:min-h-0 lg:border-b-0 lg:border-r">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {listLoading ? (
              <div className="flex h-36 items-center justify-center text-sm text-slate-500">
                <LoaderCircle size={18} className="mr-2 animate-spin" />
                Đang tải hội thoại...
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-5 py-12 text-center text-sm text-slate-500">
                <MessageCircle
                  className="mx-auto mb-2 text-slate-300"
                  size={26}
                />
                Chưa có hội thoại phù hợp.
              </div>
            ) : (
              conversations.map((item) => {
                const lastMessage = item.messages?.[0];
                const isSelected = selectedId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setError("");
                      setSelectedId(item.id);
                    }}
                    className={`w-full border-b border-slate-100 px-4 py-3 text-left transition hover:bg-slate-50 ${
                      isSelected ? "bg-blue-50/80" : "bg-white"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
                        {customerName(item).slice(0, 1).toUpperCase()}
                        <span
                          className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white ${item.status === "OPEN" ? "bg-emerald-500" : "bg-slate-400"}`}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-slate-800">
                            {customerName(item)}
                          </p>
                          {item.unreadCount ? (
                            <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              {item.unreadCount}
                            </span>
                          ) : null}
                        </div>
                        <p className="mt-1 truncate text-xs text-slate-500">
                          {lastMessage?.isRecalled
                            ? "Tin nhắn đã được thu hồi"
                            : (lastMessage?.content ?? "Chưa có tin nhắn")}
                        </p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {item.lastMessageAt
                            ? new Date(item.lastMessageAt).toLocaleString(
                                "vi-VN",
                                {
                                  dateStyle: "short",
                                  timeStyle: "short",
                                },
                              )
                            : "Mới tạo"}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 px-3 py-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page <= 1}
              className="rounded p-1 hover:bg-slate-100 disabled:opacity-40"
              aria-label="Trang trước"
            >
              <ChevronLeft size={17} />
            </button>
            <span>
              Trang {page} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              disabled={page >= totalPages}
              className="rounded p-1 hover:bg-slate-100 disabled:opacity-40"
              aria-label="Trang sau"
            >
              <ChevronRight size={17} />
            </button>
          </div>
        </aside>

        <div className="flex min-h-[440px] min-w-0 flex-col lg:min-h-0">
          {activeConversation ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-900">
                    {customerName(activeConversation)}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {peerTyping
                      ? "Khách hàng đang nhập..."
                      : peerOnline
                        ? "Khách hàng đang trực tuyến"
                        : "Khách hàng ngoại tuyến"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void handleStatusChange(
                      activeConversation.status === "OPEN" ? "CLOSED" : "OPEN",
                    )
                  }
                  className={`rounded-lg px-3 py-2 text-xs font-semibold ${
                    activeConversation.status === "OPEN"
                      ? "bg-slate-100 text-slate-700 hover:bg-slate-200"
                      : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  }`}
                >
                  {activeConversation.status === "OPEN"
                    ? "Đóng hội thoại"
                    : "Mở lại"}
                </button>
              </div>

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-5">
                {isThreadLoading ? (
                  <div className="flex h-32 items-center justify-center text-sm text-slate-500">
                    <LoaderCircle size={18} className="mr-2 animate-spin" />
                    Đang tải tin nhắn...
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex h-full min-h-32 items-center justify-center text-sm text-slate-400">
                    Chưa có tin nhắn trong hội thoại này.
                  </div>
                ) : (
                  <>
                    {hasOlderMessages && (
                      <button
                        type="button"
                        onClick={() => void loadOlderMessages()}
                        disabled={loadingOlderMessages}
                        className="mx-auto block rounded-lg px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50 disabled:opacity-50"
                      >
                        {loadingOlderMessages
                          ? "Đang tải..."
                          : "Tải tin nhắn cũ hơn"}
                      </button>
                    )}
                    {messages.map((message) => {
                      const isAdminMessage =
                        message.senderId !== activeConversation.customerId;
                      const isOwnMessage = message.senderId === user?.id;
                      return (
                        <div
                          key={message.id}
                          className={`flex ${isAdminMessage ? "justify-end" : "justify-start"}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm ${
                              isAdminMessage
                                ? "rounded-br-md bg-blue-600 text-white"
                                : "rounded-bl-md border border-slate-200 bg-white text-slate-800"
                            }`}
                          >
                            <p
                              className={`mb-0.5 text-[10px] font-semibold ${isAdminMessage ? "text-blue-100" : "text-slate-500"}`}
                            >
                              {isAdminMessage
                                ? "Bạn"
                                : customerName(activeConversation)}
                            </p>
                            <p
                              className={`whitespace-pre-wrap break-words ${
                                message.isRecalled ? "italic opacity-75" : ""
                              }`}
                            >
                              {message.isRecalled
                                ? isOwnMessage
                                  ? "Bạn đã thu hồi tin nhắn"
                                  : "Tin nhắn đã được thu hồi"
                                : message.content}
                            </p>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${isAdminMessage ? "text-blue-100" : "text-slate-400"}`}
                            >
                              {isOwnMessage && !message.isRecalled && (
                                <button
                                  type="button"
                                  title="Thu hồi tin nhắn"
                                  aria-label="Thu hồi tin nhắn"
                                  onClick={() => handleRecall(message.id)}
                                  disabled={recallingMessageId !== null}
                                  className="inline-flex items-center gap-0.5 hover:opacity-75 disabled:opacity-50"
                                >
                                  <Undo2 size={12} />
                                  {recallingMessageId === message.id
                                    ? "Đang thu hồi..."
                                    : "Thu hồi"}
                                </button>
                              )}
                              <span>
                                {new Date(message.createdAt).toLocaleTimeString(
                                  "vi-VN",
                                  { hour: "2-digit", minute: "2-digit" },
                                )}
                              </span>
                              {isAdminMessage &&
                                message.id <= readThroughId && (
                                  <Check size={12} aria-label="Đã đọc" />
                                )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </>
                )}
                <div ref={endRef} />
              </div>

              <form
                onSubmit={handleSubmit}
                className="flex items-end gap-2 border-t border-slate-200 bg-white p-3"
              >
                <textarea
                  aria-label="Nội dung trả lời"
                  value={messageText}
                  onChange={(event) => handleTyping(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  maxLength={2000}
                  rows={1}
                  disabled={
                    activeConversation.status === "CLOSED" || !connected
                  }
                  placeholder={
                    activeConversation.status === "CLOSED"
                      ? "Mở lại hội thoại để trả lời"
                      : "Nhập câu trả lời..."
                  }
                  className="max-h-24 min-h-10 flex-1 resize-none rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-blue-400 disabled:bg-slate-100"
                />
                <button
                  type="submit"
                  disabled={
                    !messageText.trim() ||
                    sending ||
                    !connected ||
                    activeConversation.status === "CLOSED"
                  }
                  aria-label="Gửi trả lời"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {sending ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Send size={17} />
                  )}
                </button>
              </form>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-slate-400">
              <MessageCircle size={36} />
              <p className="text-sm">
                {listLoading
                  ? "Đang tải..."
                  : "Chọn một hội thoại để xem tin nhắn"}
              </p>
            </div>
          )}
        </div>

        <aside className="border-t border-slate-200 p-4 lg:border-l lg:border-t-0">
          {activeConversation ? (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <UserRound size={21} />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-800">
                    {customerName(activeConversation)}
                  </p>
                  <p className="text-xs text-slate-500">Khách hàng</p>
                </div>
              </div>
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-500">Email</p>
                  <p className="mt-1 break-all text-slate-800">
                    {activeConversation.customer.email}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500">Điện thoại</p>
                  <p className="mt-1 text-slate-800">
                    {activeConversation.customer.profile?.phone ||
                      "Chưa cập nhật"}
                  </p>
                </div>
                <div>
                  <p className="font-semibold text-slate-500">Ngày bắt đầu</p>
                  <p className="mt-1 text-slate-800">
                    {new Date(activeConversation.createdAt).toLocaleString(
                      "vi-VN",
                    )}
                  </p>
                </div>
              </div>
              <div className="border-t border-slate-200 pt-4">
                <p className="mb-2 text-xs font-semibold text-slate-500">
                  Người phụ trách
                </p>
                <p className="mb-3 text-sm text-slate-800">
                  {activeConversation.assignedAdmin?.profile?.fullName ??
                    (activeConversation.assignedAdmin
                      ? "Quản trị viên"
                      : "Chưa phân công")}
                </p>
                <button
                  type="button"
                  onClick={() => void handleAssignment()}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {activeConversation.assignedAdminId === user?.id
                    ? "Bỏ nhận xử lý"
                    : "Nhận xử lý"}
                </button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              Thông tin khách hàng sẽ hiển thị tại đây.
            </p>
          )}
        </aside>
      </div>
    </section>
    <ConfirmationDialog
      open={messageToRecall !== null}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setMessageToRecall(null);
      }}
      title="Thu hồi tin nhắn?"
      description="Tin nhắn sẽ được gỡ khỏi cuộc trò chuyện của cả bạn và khách hàng."
      confirmLabel="Thu hồi"
      onConfirm={confirmRecall}
    />
    </>
  );
}
