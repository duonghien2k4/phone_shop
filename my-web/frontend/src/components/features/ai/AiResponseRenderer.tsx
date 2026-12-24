/**
 * AiResponseRenderer Component
 * Parses and renders structured AI text responses with rich visual formatting.
 * Supports: ### headings, **bold**, `inline code`, - bullet lists, and plain paragraphs.
 * Each section block is wrapped in a styled card for visual separation.
 *
 * Related: src/app/compare/page.tsx, src/components/features/ai/MiniSocChatbox.tsx
 * Pattern: Pure Presentation / Markdown-lite Renderer
 */

"use client";

import Link from "next/link";
import React from "react";

export interface AiProductLink {
  name: string;
  slug: string;
  brand?: string;
  price?: number;
}

interface AiResponseRendererProps {
  text: string;
  /** compact mode for chat bubbles (smaller font, tighter padding) */
  compact?: boolean;
  products?: AiProductLink[];
  recommendations?: AiProductLink[];
}

function getProductAliases(products: AiProductLink[]) {
  const aliases = new Map<string, AiProductLink>();
  for (const product of products) {
    const withoutPrefix = product.name.replace(/^Điện thoại\s+/i, "");
    const withoutBrand =
      product.brand &&
      withoutPrefix.toLowerCase().startsWith(`${product.brand.toLowerCase()} `)
        ? withoutPrefix.slice(product.brand.length + 1)
        : withoutPrefix;
    for (const name of [product.name, withoutPrefix, withoutBrand]) {
      const withoutCapacity = name.replace(
        /\s+\d+(?:\.\d+)?\s?(?:GB|TB)(?:\/\d+(?:\.\d+)?\s?(?:GB|TB))*$/i,
        "",
      );
      for (const alias of [name, withoutCapacity]) {
        const key = alias.toLocaleLowerCase();
        if (alias.length >= 4 && !aliases.has(key)) {
          aliases.set(key, { name: alias, slug: product.slug });
        }
      }
    }
  }
  return [...aliases.values()].sort((a, b) => b.name.length - a.name.length);
}

function renderProductLinks(
  text: string,
  aliases: AiProductLink[],
): React.ReactNode {
  if (aliases.length === 0) return text;
  const lowerText = text.toLowerCase();
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  while (cursor < text.length) {
    let bestMatch:
      { start: number; end: number; product: AiProductLink } | undefined;
    for (const product of aliases) {
      const lowerName = product.name.toLowerCase();
      let start = lowerText.indexOf(lowerName, cursor);
      while (start !== -1) {
        const end = start + product.name.length;
        const isWordCharacter = (character: string | undefined) =>
          Boolean(character && /[\p{L}\p{N}]/u.test(character));
        const hasUnmatchedModelVariant =
          /^\s+(?:pro|max|plus|ultra|mini|fold|flip|fe|air)\b/i.test(
            text.slice(end),
          );
        if (
          !isWordCharacter(text[start - 1]) &&
          !isWordCharacter(text[end]) &&
          !hasUnmatchedModelVariant &&
          (!bestMatch ||
            start < bestMatch.start ||
            (start === bestMatch.start && end > bestMatch.end))
        ) {
          bestMatch = { start, end, product };
        }
        start = lowerText.indexOf(lowerName, start + 1);
      }
    }

    if (!bestMatch) {
      nodes.push(text.slice(cursor));
      break;
    }
    if (bestMatch.start > cursor)
      nodes.push(text.slice(cursor, bestMatch.start));
    nodes.push(
      <Link
        key={`${bestMatch.product.slug}-${bestMatch.start}`}
        href={`/products/${encodeURIComponent(bestMatch.product.slug)}`}
        className="chat-product-link"
      >
        {text.slice(bestMatch.start, bestMatch.end)}
      </Link>,
    );
    cursor = bestMatch.end;
  }
  return nodes;
}

/** Parse **bold** text within a string into <strong> spans */
function parseBold(line: string, aliases: AiProductLink[]): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} style={{ fontWeight: 800 }}>
          {renderProductLinks(part.slice(2, -2), aliases)}
        </strong>
      );
    }
    // Parse `inline code`
    const codeParts = part.split(/(`[^`]+`)/g);
    if (codeParts.length > 1) {
      return (
        <React.Fragment key={i}>
          {codeParts.map((cp, j) => {
            if (cp.startsWith("`") && cp.endsWith("`")) {
              return (
                <code
                  key={j}
                  style={{
                    background: "rgba(255, 59, 48, 0.1)",
                    color: "var(--color-danger)",
                    borderRadius: "4px",
                    padding: "1px 5px",
                    fontSize: "0.88em",
                    fontWeight: 700,
                    fontFamily: "monospace",
                  }}
                >
                  {cp.slice(1, -1)}
                </code>
              );
            }
            return <span key={j}>{renderProductLinks(cp, aliases)}</span>;
          })}
        </React.Fragment>
      );
    }
    return <span key={i}>{renderProductLinks(part, aliases)}</span>;
  });
}

export default function AiResponseRenderer({
  text,
  compact = false,
  products = [],
  recommendations = [],
}: AiResponseRendererProps) {
  const productAliases = React.useMemo(
    () => getProductAliases(products),
    [products],
  );
  if (!text) return null;

  const lines = text.split("\n");

  // Group lines into sections separated by ### headings
  type Section = {
    heading: string | null;
    bullets: string[];
    paragraphs: string[];
  };
  const sections: Section[] = [];
  let current: Section = { heading: null, bullets: [], paragraphs: [] };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (!line) continue;

    if (line.startsWith("### ") || line.startsWith("#### ")) {
      // Save previous section if it has content
      if (
        current.heading !== null ||
        current.bullets.length > 0 ||
        current.paragraphs.length > 0
      ) {
        sections.push(current);
      }
      current = {
        heading: line.replace(/^#{3,}\s*/, ""),
        bullets: [],
        paragraphs: [],
      };
    } else if (
      line.startsWith("- ") ||
      line.startsWith("+ ") ||
      (line.startsWith("* ") && !line.startsWith("**"))
    ) {
      current.bullets.push(line.slice(2));
    } else if (
      line.startsWith("👉") ||
      line.startsWith("📸") ||
      line.startsWith("🎮") ||
      line.startsWith("💸") ||
      line.startsWith("🛡") ||
      line.startsWith("🎉") ||
      line.startsWith("📌") ||
      line.startsWith("ℹ️") ||
      line.startsWith("*Lưu ý")
    ) {
      // Treat emoji-leading lines and notes as highlighted callouts
      current.paragraphs.push(`__callout__${line}`);
    } else {
      current.paragraphs.push(line);
    }
  }
  // Push last section
  if (
    current.heading !== null ||
    current.bullets.length > 0 ||
    current.paragraphs.length > 0
  ) {
    sections.push(current);
  }

  const fs = compact ? "12px" : "13px";
  const pad = compact ? "10px 12px" : "14px 16px";
  const gap = compact ? "8px" : "12px";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap }}>
      {sections.map((section, idx) => (
        <div
          key={idx}
          style={{
            borderRadius: compact ? "10px" : "14px",
            border: "1px solid var(--border-color)",
            background:
              idx % 2 === 0 ? "var(--bg-primary)" : "var(--bg-secondary)",
            overflow: "hidden",
          }}
        >
          {/* Section Heading */}
          {section.heading && (
            <div
              style={{
                padding: compact ? "7px 12px" : "10px 16px",
                background:
                  "linear-gradient(90deg, rgba(255,59,48,0.08) 0%, transparent 100%)",
                borderBottom: "1px solid var(--border-color)",
                display: "flex",
                alignItems: "center",
                gap: "7px",
              }}
            >
              <span
                style={{
                  fontSize: compact ? "11px" : "13px",
                  fontWeight: 800,
                  color: "var(--color-danger)",
                  letterSpacing: "-0.01em",
                }}
              >
                {parseBold(section.heading, productAliases)}
              </span>
            </div>
          )}

          {/* Bullets */}
          {section.bullets.length > 0 && (
            <ul
              style={{
                margin: 0,
                padding: compact ? "8px 12px 8px 28px" : "12px 16px 12px 32px",
                display: "flex",
                flexDirection: "column",
                gap: compact ? "4px" : "6px",
              }}
            >
              {section.bullets.map((b, bi) => (
                <li
                  key={bi}
                  style={{
                    fontSize: fs,
                    lineHeight: 1.6,
                    color: "var(--text-primary)",
                    listStyleType: "disc",
                  }}
                >
                  {parseBold(b, productAliases)}
                </li>
              ))}
            </ul>
          )}

          {/* Paragraphs & callouts */}
          {section.paragraphs.length > 0 && (
            <div
              style={{
                padding:
                  section.bullets.length > 0
                    ? `0 ${compact ? "12px" : "16px"} ${compact ? "8px" : "12px"}`
                    : pad,
                display: "flex",
                flexDirection: "column",
                gap: compact ? "6px" : "8px",
              }}
            >
              {section.paragraphs.map((p, pi) => {
                const isCallout = p.startsWith("__callout__");
                const content = isCallout ? p.slice(11) : p;

                if (isCallout) {
                  return (
                    <div
                      key={pi}
                      style={{
                        background:
                          "linear-gradient(90deg, rgba(255,159,10,0.1) 0%, rgba(255,159,10,0.04) 100%)",
                        border: "1px solid rgba(255,159,10,0.3)",
                        borderRadius: "8px",
                        padding: compact ? "6px 10px" : "8px 12px",
                        fontSize: fs,
                        lineHeight: 1.6,
                        color: "var(--text-primary)",
                        fontWeight: 600,
                      }}
                    >
                      {parseBold(content, productAliases)}
                    </div>
                  );
                }

                return (
                  <p
                    key={pi}
                    style={{
                      margin: 0,
                      fontSize: fs,
                      lineHeight: 1.65,
                      color: "var(--text-primary)",
                    }}
                  >
                    {parseBold(p, productAliases)}
                  </p>
                );
              })}
            </div>
          )}
        </div>
      ))}
      {recommendations.length > 0 && (
        <div
          style={{
            padding: compact ? "8px 10px" : "12px 14px",
            border: "1px solid var(--border-color)",
            borderRadius: compact ? "10px" : "14px",
            background: "var(--bg-primary)",
          }}
        >
          <div
            style={{
              marginBottom: "6px",
              fontSize: compact ? "11px" : "13px",
              fontWeight: 800,
              color: "var(--text-primary)",
            }}
          >
            Sản phẩm Sóc gợi ý
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
            {recommendations.map((product) => (
              <Link
                key={product.slug}
                href={`/products/${encodeURIComponent(product.slug)}`}
                className="chat-product-link"
              >
                {product.name}
                {typeof product.price === "number" &&
                  ` · ${new Intl.NumberFormat("vi-VN").format(product.price)}₫`}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
