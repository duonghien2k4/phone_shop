/**
 * MiniSocChatbox Component
 * A global floating AI chatbot widget located at the bottom-right of the viewport.
 * Simulates a friendly Sóc Mobile AI assistant with suggestion chips,
 * automatic scrolling, typing indicators, and backend API integration.
 *
 * Related: src/app/api/chat-ai/route.ts, src/app/layout.tsx, src/constants/labels.ts
 * Pattern: Floating Global Chatbot Panel
 */

"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import {
  MessageSquare,
  X,
  Send,
  Sparkles,
  HelpCircle,
  Bot,
} from "lucide-react";
import { LABELS } from "@/constants/labels";
import AiResponseRenderer from "@/components/features/ai/AiResponseRenderer";
import type { AiProductLink } from "@/components/features/ai/AiResponseRenderer";
import { productService } from "@/services/product.service";

interface Message {
  id: string;
  sender: "bot" | "user";
  text: string;
  recommendations?: AiProductLink[];
}

interface ChatCatalogProduct extends AiProductLink {
  price: number;
}

export default function MiniSocChatbox() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [productLinks, setProductLinks] = useState<AiProductLink[]>([]);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      sender: "bot",
      text: LABELS.CHATBOT.WELCOME,
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const productCatalogPromiseRef = useRef<Promise<ChatCatalogProduct[]> | null>(null);

  const loadProductCatalog = () => {
    if (!productCatalogPromiseRef.current) {
      productCatalogPromiseRef.current = productService
        .getProducts({ limit: 200 })
        .then((products) =>
          products.map(({ name, slug, brand, price }) => ({
            name,
            slug,
            brand,
            price,
          })),
        );
    }
    return productCatalogPromiseRef.current;
  };

  useEffect(() => {
    const handleOtherChatOpen = (event: Event) => {
      if ((event as CustomEvent<string>).detail === "support") {
        setIsOpen(false);
      }
    };
    window.addEventListener("chat-widget:open", handleOtherChatOpen);
    return () => {
      window.removeEventListener("chat-widget:open", handleOtherChatOpen);
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, isTyping]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    const userMsg: Message = {
      id: Math.random().toString(),
      sender: "user",
      text: textToSend.trim(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsTyping(true);

    try {
      const catalog = await loadProductCatalog();
      setProductLinks(catalog);
      const response = await fetch("/api/chat-ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend.trim(),
          products: catalog,
        }),
      });

      if (!response.ok) {
        throw new Error("Chat API failure");
      }

      const data = (await response.json()) as {
        reply?: unknown;
        recommendedProducts?: unknown;
      };
      if (typeof data.reply !== "string") {
        throw new Error("Chat API returned an invalid response");
      }
      const catalogBySlug = new Map(catalog.map((product) => [product.slug, product]));
      const recommendations = Array.isArray(data.recommendedProducts)
        ? data.recommendedProducts.flatMap((item) => {
            if (
              typeof item !== "object" ||
              item === null ||
              !("slug" in item) ||
              typeof item.slug !== "string"
            ) {
              return [];
            }
            const product = catalogBySlug.get(item.slug);
            return product ? [product] : [];
          })
        : [];
      const botMsg: Message = {
        id: Math.random().toString(),
        sender: "bot",
        text: data.reply,
        recommendations,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      const botErrorMsg: Message = {
        id: Math.random().toString(),
        sender: "bot",
        text: "Rất tiếc, mình đang gặp sự cố kết nối. Hãy thử lại sau ít phút nhé!",
      };
      setMessages((prev) => [...prev, botErrorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void handleSendMessage(inputText);
  };

  if (pathname.startsWith("/admin")) return null;

  return (
    <div className="mini-soc-chatbox-wrapper">
      {/* Floating Trigger Button */}
      <button
        type="button"
        className="mini-soc-chat-trigger"
        onClick={() => {
          const next = !isOpen;
          setIsOpen(next);
          if (next) {
            window.dispatchEvent(
              new CustomEvent("chat-widget:open", { detail: "ai" }),
            );
          } else {
            window.dispatchEvent(
              new CustomEvent("chat-widget:close", { detail: "ai" }),
            );
          }
        }}
        title={LABELS.CHATBOT.TITLE}
      >
        {isOpen ? (
          <X size={26} color="#ffffff" />
        ) : (
          <div
            style={{
              position: "relative",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Bot size={24} color="#ffffff" />
            <MessageSquare
              size={16}
              color="#ffffff"
              style={{
                position: "absolute",
                bottom: "-4px",
                right: "-4px",
                background: "var(--color-primary)",
                borderRadius: "50%",
                padding: "1px",
              }}
            />
          </div>
        )}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="mini-soc-chat-panel">
          {/* Header */}
          <div className="chat-panel-header">
            <span className="chat-panel-title">
              <Bot size={16} /> {LABELS.CHATBOT.TITLE}{" "}
              <Sparkles size={12} fill="#ffffff" />
            </span>
            <button
              type="button"
              className="chat-panel-close"
              onClick={() => {
                setIsOpen(false);
                window.dispatchEvent(
                  new CustomEvent("chat-widget:close", { detail: "ai" }),
                );
              }}
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages */}
          <div className="chat-messages-container">
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-bubble ${msg.sender}`}>
                {msg.sender === "bot" ? (
                  <AiResponseRenderer
                    text={msg.text}
                    compact
                    products={productLinks}
                    recommendations={msg.recommendations}
                  />
                ) : (
                  <span style={{ whiteSpace: "pre-line" }}>{msg.text}</span>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="chat-typing-indicator">
                <div className="chat-typing-dot"></div>
                <div className="chat-typing-dot"></div>
                <div className="chat-typing-dot"></div>
              </div>
            )}

            {/* Show Suggestion Chips if only welcome message exists */}
            {messages.length === 1 && !isTyping && (
              <div className="chat-suggestions-row">
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    color: "var(--text-secondary)",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <HelpCircle size={12} /> {LABELS.CHATBOT.SUGGESTION_TITLE}
                </span>
                <button
                  type="button"
                  className="chat-suggestion-chip"
                  onClick={() => handleSendMessage(LABELS.CHATBOT.SUGGESTION_1)}
                >
                  {LABELS.CHATBOT.SUGGESTION_1}
                </button>
                <button
                  type="button"
                  className="chat-suggestion-chip"
                  onClick={() => handleSendMessage(LABELS.CHATBOT.SUGGESTION_2)}
                >
                  {LABELS.CHATBOT.SUGGESTION_2}
                </button>
                <button
                  type="button"
                  className="chat-suggestion-chip"
                  onClick={() => handleSendMessage(LABELS.CHATBOT.SUGGESTION_3)}
                >
                  {LABELS.CHATBOT.SUGGESTION_3}
                </button>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <form onSubmit={handleSubmit} className="chat-panel-footer">
            <input
              type="text"
              className="chat-panel-input"
              placeholder={LABELS.CHATBOT.INPUT_PLACEHOLDER}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isTyping}
            />
            <button
              type="submit"
              className="chat-send-btn"
              disabled={!inputText.trim() || isTyping}
            >
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
