'use client';

import { MessageCircle, Send, Undo2, X } from 'lucide-react';
import { FormEvent, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { io, Socket } from 'socket.io-client';
import { ConfirmationDialog } from '@/components/ui/ConfirmationDialog';
import { useAuth } from '@/hooks/useAuth';
import { getApiAuthToken, getApiSocketOrigin } from '@/lib/api-client';
import {
  SupportChatMessage,
  SupportConversation,
  supportChatService,
} from '@/services/support-chat.service';
import { toast } from '@/store/useToastStore';

interface SocketMessageAck {
  success: boolean;
  error?: string;
  message?: SupportChatMessage;
}

export default function CustomerSupportChatWidget() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [isOtherChatOpen, setIsOtherChatOpen] = useState(false);
  const [conversation, setConversation] = useState<SupportConversation | null>(null);
  const [messages, setMessages] = useState<SupportChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [recallingMessageId, setRecallingMessageId] = useState<number | null>(
    null,
  );
  const [messageToRecall, setMessageToRecall] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    const handleOtherChatOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail === 'ai') {
        setOpen(false);
        setIsOtherChatOpen(true);
      }
    };
    const handleOtherChatClose = (event: Event) => {
      if ((event as CustomEvent<string>).detail === 'ai') {
        setIsOtherChatOpen(false);
      }
    };

    window.addEventListener('chat-widget:open', handleOtherChatOpen);
    window.addEventListener('chat-widget:close', handleOtherChatClose);
    return () => {
      window.removeEventListener('chat-widget:open', handleOtherChatOpen);
      window.removeEventListener('chat-widget:close', handleOtherChatClose);
    };
  }, []);

  useEffect(() => {
    if (!open || !user) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    void (async () => {
      try {
        const token = await getApiAuthToken();
        if (!token) throw new Error('Vui lòng đăng nhập để chat hỗ trợ');
        let active = await supportChatService.getMyConversation();
        if (!active) {
          active = await supportChatService.openConversation(token);
        }
        if (cancelled) return;
        setConversation(active);
        const page = await supportChatService.getMessages(active.id, undefined, token);
        if (cancelled) return;
        setMessages(page.items);
      } catch (caught) {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Không thể mở chat hỗ trợ');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [open, user]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages]);

  useEffect(() => {
    if (!open || !conversation) return;
    let cancelled = false;
    let activeSocket: Socket | null = null;

    void getApiAuthToken()
      .then((token) => {
        if (!token || cancelled) return;
        activeSocket = io(`${getApiSocketOrigin()}/chat`, {
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnection: true,
        });
        socketRef.current = activeSocket;
        activeSocket.on('message:new', (message: SupportChatMessage) => {
          if (message.conversationId !== conversation.id) return;
          setMessages((current) =>
            [
              ...current.filter(
                (item) =>
                  item.id !== message.id &&
                  item.clientMessageId !== message.clientMessageId,
              ),
              message,
            ].sort((a, b) => a.id - b.id),
          );
        });
        activeSocket.on('message:recalled', (message: SupportChatMessage) => {
          if (message.conversationId !== conversation.id) return;
          setMessages((current) =>
            current.map((item) => (item.id === message.id ? message : item)),
          );
        });
        activeSocket.on('connect', () => {
          activeSocket?.emit('chat:join', {
            conversationId: conversation.id,
          });
        });
        activeSocket.connect();
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Không thể kết nối chat');
        }
      });

    return () => {
      cancelled = true;
      activeSocket?.disconnect();
      if (socketRef.current === activeSocket) socketRef.current = null;
    };
  }, [open, conversation]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const content = draft.trim();
    const socket = socketRef.current;
    if (!socket || !conversation || !content || sending) return;

    setSending(true);
    socket.timeout(10000).emit(
      'message:send',
      {
        conversationId: conversation.id,
        clientMessageId: crypto.randomUUID(),
        content,
      },
      (
        timeoutError: Error | null,
        ack?: { success: boolean; error?: string; message?: SupportChatMessage },
      ) => {
        setSending(false);
        if (timeoutError || !ack?.success || !ack.message) {
          setError(ack?.error ?? 'Không gửi được tin nhắn');
          return;
        }
        setMessages((current) => [
          ...current.filter(
            (item) =>
              item.id !== ack.message!.id &&
              item.clientMessageId !== ack.message!.clientMessageId,
          ),
          ack.message!,
        ]);
        setDraft('');
      },
    );
  }

  function handleRecall(messageId: number) {
    setMessageToRecall(messageId);
  }

  function confirmRecall() {
    const messageId = messageToRecall;
    const socket = socketRef.current;
    setMessageToRecall(null);
    if (
      messageId === null ||
      !socket?.connected ||
      !conversation ||
      recallingMessageId !== null
    ) {
      toast.error('Chưa kết nối được với hỗ trợ khách hàng.');
      return;
    }

    setRecallingMessageId(messageId);
    socket.timeout(10000).emit(
      'message:revoke',
      { conversationId: conversation.id, messageId },
      (timeoutError: Error | null, ack?: SocketMessageAck) => {
        setRecallingMessageId(null);
        if (timeoutError || !ack?.success || !ack.message) {
          toast.error(ack?.error ?? 'Không thể thu hồi tin nhắn. Vui lòng thử lại.');
          return;
        }
        setMessages((current) =>
          current.map((item) => (item.id === ack.message!.id ? ack.message! : item)),
        );
        toast.success('Đã thu hồi tin nhắn.');
      },
    );
  }

  if (pathname.startsWith('/admin') || !user) return null;

  return (
    <div className="fixed bottom-24 right-6 z-[9990] flex flex-col items-end gap-3">
      {open && (
        <section className="w-[340px] max-w-[calc(100vw-32px)] rounded-2xl border border-slate-200 bg-white shadow-2xl">
          <header className="flex items-center justify-between rounded-t-2xl bg-slate-950 px-4 py-3 text-white">
            <div>
              <p className="text-sm font-bold">Hỗ trợ khách hàng</p>
              <p className="text-xs text-slate-300">
                {conversation ? 'Đang kết nối' : 'Sóc Mobile'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                window.dispatchEvent(
                  new CustomEvent('chat-widget:close', { detail: 'support' }),
                );
              }}
              aria-label="Đóng chat"
            >
              <X size={18} />
            </button>
          </header>
          <div ref={listRef} className="h-72 overflow-y-auto px-4 py-3 text-sm">
            {loading && <p className="text-slate-500">Đang tải cuộc trò chuyện...</p>}
            {!loading && error && <p className="text-red-600">{error}</p>}
            {!loading && !error && messages.length === 0 && (
              <p className="text-slate-500">Hãy gửi tin nhắn để bắt đầu hỗ trợ.</p>
            )}
            {messages.map((message) => {
              const isOwnMessage = message.senderId === conversation?.customerId;
              return (
                <div
                  key={message.id}
                  className={`mb-2 flex w-full ${
                    isOwnMessage ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl px-3 py-2 ${
                      isOwnMessage
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    <p className="mb-0.5 text-[10px] font-semibold opacity-75">
                      {isOwnMessage ? 'Bạn' : 'Tư vấn viên'}
                    </p>
                    <p
                      className={`whitespace-pre-wrap break-words ${
                        message.isRecalled ? 'italic opacity-75' : ''
                      }`}
                    >
                      {message.isRecalled
                        ? isOwnMessage
                          ? 'Bạn đã thu hồi tin nhắn'
                          : 'Tin nhắn đã được thu hồi'
                        : message.content}
                    </p>
                    {isOwnMessage && !message.isRecalled && (
                      <button
                        type="button"
                        onClick={() => handleRecall(message.id)}
                        disabled={recallingMessageId !== null}
                        className="mt-1 inline-flex items-center gap-1 text-[10px] opacity-75 hover:opacity-100 disabled:opacity-50"
                      >
                        <Undo2 size={12} />
                        {recallingMessageId === message.id
                          ? 'Đang thu hồi...'
                          : 'Thu hồi'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <form onSubmit={handleSubmit} className="flex gap-2 border-t p-3">
            <input
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Nhập tin nhắn..."
              className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
              disabled={Boolean(error)}
            />
            <button
              type="submit"
              className="grid size-10 place-items-center rounded-lg bg-blue-600 text-white disabled:opacity-50"
              disabled={!draft.trim() || Boolean(error)}
              aria-label="Gửi tin nhắn"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
      {!isOtherChatOpen && (
        <button
          type="button"
          onClick={() => {
            const next = !open;
            setOpen(next);
            window.dispatchEvent(
              new CustomEvent(`chat-widget:${next ? 'open' : 'close'}`, {
                detail: 'support',
              }),
            );
          }}
          className="grid size-14 place-items-center rounded-full bg-blue-600 text-white shadow-xl"
          aria-label={open ? 'Đóng hỗ trợ khách hàng' : 'Mở hỗ trợ khách hàng'}
        >
          {open ? <X size={24} /> : <MessageCircle size={24} />}
        </button>
      )}
      <ConfirmationDialog
        open={messageToRecall !== null}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setMessageToRecall(null);
        }}
        title="Thu hồi tin nhắn?"
        description="Tin nhắn sẽ được gỡ khỏi cuộc trò chuyện của cả bạn và nhân viên hỗ trợ."
        confirmLabel="Thu hồi"
        onConfirm={confirmRecall}
      />
    </div>
  );
}
