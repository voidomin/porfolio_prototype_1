"use client";

import { useState } from "react";
import { Link2, Check } from "lucide-react";

interface ShareLinkButtonProps {
  className?: string;
}

export function ShareLinkButton({ className = "" }: Readonly<ShareLinkButtonProps>) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (insecure context or permission denied)
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Link copied to clipboard" : "Copy link to this page"}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-stone-200 bg-white/70 hover:bg-white text-xs font-medium text-stone-600 hover:text-stone-900 transition-colors cursor-pointer ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5 text-forest-700" />
          <span className="text-forest-800">Link copied</span>
        </>
      ) : (
        <>
          <Link2 className="w-3.5 h-3.5" />
          <span>Copy link</span>
        </>
      )}
    </button>
  );
}
