"use client";

import React, { useState } from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";

interface CodeBlockProps {
  language: string;
  value: string;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, value }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  return (
    <div className="relative group my-8 rounded-xl border border-hairline shadow-[0_2px_8px_rgba(20,22,26,0.08)]">
      <div className="relative overflow-hidden rounded-xl bg-ink h-full">
        {/* Controls (Language + Copy) */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-4">
          <span className="text-xs font-mono text-muted uppercase tracking-widest select-none">
            {language}
          </span>

          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md text-muted hover:text-paper hover:bg-graphite transition-colors duration-200"
            aria-label="Copy code"
          >
            {copied ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-success"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
            )}
          </button>
        </div>

        {/* Code Content */}
        <div className="overflow-x-auto pt-10 pb-2 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:!bg-transparent [&::-webkit-scrollbar-thumb]:!bg-none [&::-webkit-scrollbar-thumb]:!bg-transparent [&::-webkit-scrollbar-thumb]:rounded-lg hover:[&::-webkit-scrollbar-thumb]:!bg-graphite/50 [&_*::-webkit-scrollbar]:h-2 [&_*::-webkit-scrollbar-track]:!bg-transparent [&_*::-webkit-scrollbar-thumb]:!bg-none [&_*::-webkit-scrollbar-thumb]:!bg-transparent [&_*::-webkit-scrollbar-thumb]:rounded-lg hover:[&_*::-webkit-scrollbar-thumb]:!bg-graphite/50">
          <SyntaxHighlighter
            language={language}
            style={atomDark}
            customStyle={{
              margin: 0,
              padding: "1.5rem",
              paddingTop: "0.5rem",
              background: "transparent",
              fontSize: "0.9rem",
              lineHeight: "1.6",
              fontFamily: '"JetBrains Mono", "Fira Code", monospace',
            }}
            wrapLines={true}
            showLineNumbers={false}
          >
            {value}
          </SyntaxHighlighter>
        </div>
      </div>
    </div>
  );
};

export default CodeBlock;
