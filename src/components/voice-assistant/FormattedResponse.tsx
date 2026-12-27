"use client";

import React from "react";

interface FormattedResponseProps {
  content: string;
  variant?: "dark" | "light";
}

function renderInlineFormatting(text: string, variant: "dark" | "light"): React.ReactNode[] {
  // Parse **bold** and *italic* safely into React elements
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      parts.push(
        <strong
          key={`b-${key++}`}
          className={variant === "dark" ? "font-semibold text-white" : "font-semibold text-slate-900"}
        >
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*")) {
      parts.push(
        <em
          key={`i-${key++}`}
          className={variant === "dark" ? "italic text-slate-200" : "italic text-slate-700"}
        >
          {token.slice(1, -1)}
        </em>
      );
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts.length > 0 ? parts : [text];
}

export function FormattedResponse({ content, variant = "dark" }: FormattedResponseProps) {
  const lines = content.split(/\r?\n/);
  const blocks: React.ReactNode[] = [];
  let bulletItems: string[] = [];
  let numberedItems: string[] = [];
  let key = 0;

  const flushBullets = () => {
    if (bulletItems.length === 0) return;
    blocks.push(
      <ul
        key={`ul-${key++}`}
        className={`list-disc pl-5 space-y-1 my-1.5 text-left ${
          variant === "dark" ? "marker:text-cyan-300" : "marker:text-teal-600"
        }`}
      >
        {bulletItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInlineFormatting(item, variant)}
          </li>
        ))}
      </ul>
    );
    bulletItems = [];
  };

  const flushNumbered = () => {
    if (numberedItems.length === 0) return;
    blocks.push(
      <ol
        key={`ol-${key++}`}
        className={`list-decimal pl-5 space-y-1 my-1.5 text-left ${
          variant === "dark" ? "marker:text-cyan-300" : "marker:text-teal-600"
        }`}
      >
        {numberedItems.map((item, idx) => (
          <li key={idx} className="leading-relaxed">
            {renderInlineFormatting(item, variant)}
          </li>
        ))}
      </ol>
    );
    numberedItems = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushBullets();
      flushNumbered();
      continue;
    }

    const bulletMatch = line.match(/^(?:[-•*]|\u2022)\s+(.+)$/);
    if (bulletMatch) {
      flushNumbered();
      bulletItems.push(bulletMatch[1]);
      continue;
    }

    const numberedMatch = line.match(/^\d+[.)]\s+(.+)$/);
    if (numberedMatch) {
      flushBullets();
      numberedItems.push(numberedMatch[1]);
      continue;
    }

    flushBullets();
    flushNumbered();

    const headingMatch = line.match(/^#{1,3}\s+(.+)$/);
    if (headingMatch) {
      blocks.push(
        <p
          key={`h-${key++}`}
          className={`font-semibold text-left mt-2 mb-1 ${
            variant === "dark" ? "text-cyan-200" : "text-teal-900"
          }`}
        >
          {renderInlineFormatting(headingMatch[1], variant)}
        </p>
      );
      continue;
    }

    blocks.push(
      <p key={`p-${key++}`} className="text-left leading-relaxed my-1 first:mt-0 last:mb-0">
        {renderInlineFormatting(line, variant)}
      </p>
    );
  }

  flushBullets();
  flushNumbered();

  return <div className="text-left space-y-1">{blocks}</div>;
}

