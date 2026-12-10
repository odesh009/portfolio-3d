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
    <div className="relative group my-8 rounded-xl p-[1px] bg-gradient-to-r from-tech-blue-500/30 via-emerald-500/30 to-tech-blue-500/30 shadow-2xl">
      <div className="relative overflow-hidden rounded-xl bg-[#282c34] h-full">
        {/* Controls (Language + Copy) */}
        <div className="absolute top-3 right-3 z-10 flex items-center gap-4">
          <span className="text-xs font-mono text-slate-500 uppercase tracking-widest select-none">
            {language}
          </span>
          
          <button
            onClick={handleCopy}
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/50 transition-all duration-200 focus:outline-none"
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
                className="text-emerald-400"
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
        <div className="overflow-x-auto pt-10 pb-2 [&::-webkit-scrollbar]:h-2 [&::-webkit-scrollbar-track]:!bg-transparent [&::-webkit-scrollbar-thumb]:!bg-none [&::-webkit-scrollbar-thumb]:!bg-transparent [&::-webkit-scrollbar-thumb]:rounded-lg hover:[&::-webkit-scrollbar-thumb]:!bg-black/30 [&_*::-webkit-scrollbar]:h-2 [&_*::-webkit-scrollbar-track]:!bg-transparent [&_*::-webkit-scrollbar-thumb]:!bg-none [&_*::-webkit-scrollbar-thumb]:!bg-transparent [&_*::-webkit-scrollbar-thumb]:rounded-lg hover:[&_*::-webkit-scrollbar-thumb]:!bg-black/30">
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
