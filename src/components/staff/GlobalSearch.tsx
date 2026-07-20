"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  AtSign,
  File,
  FileImage,
  Link2,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";

interface Suggestion {
  key: string;
  icon: ReactNode;
  label: string;
  hint: string;
  /** Text inserted in place of the current token when accepted. */
  insert: string;
}

const HAS_FILTERS = [
  {
    value: "link",
    hint: "Messages containing a URL",
    icon: <Link2 size={14} className="text-bee-sky shrink-0" />,
  },
  {
    value: "image",
    hint: "Messages with an image attachment",
    icon: <FileImage size={14} className="text-bee-lime shrink-0" />,
  },
  {
    value: "file",
    hint: "Messages with a file attachment",
    icon: <File size={14} className="text-bee-yellow shrink-0" />,
  },
];

interface GlobalSearchProps {
  value: string;
  onChange: (v: string) => void;
  /** Usernames / IGNs used for from: autocomplete. */
  usernames: string[];
  searching?: boolean;
}

/**
 * Discord-style search input with filter autocomplete:
 * `from:` suggests usernames, `has:` suggests link/image/file.
 */
export function GlobalSearch({
  value,
  onChange,
  usernames,
  searching = false,
}: GlobalSearchProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // The token currently being typed (text after the last space).
  const token = /(\S*)$/.exec(value)?.[1] ?? "";

  const suggestions: Suggestion[] = useMemo(() => {
    const fromMatch = /^from:(.*)$/i.exec(token);
    if (fromMatch) {
      const q = fromMatch[1].replace(/^"/, "").toLowerCase();
      return usernames
        .filter((u) => u.toLowerCase().includes(q))
        .slice(0, 6)
        .map((u) => ({
          key: `from:${u}`,
          icon: <AtSign size={14} className="text-bee-yellow shrink-0" />,
          label: `from: ${u}`,
          hint: "Tickets from this user",
          insert: u.includes(" ") ? `from:"${u}" ` : `from:${u} `,
        }));
    }

    const hasMatch = /^has:(.*)$/i.exec(token);
    if (hasMatch) {
      const q = hasMatch[1].toLowerCase();
      return HAS_FILTERS.filter((f) => f.value.startsWith(q)).map((f) => ({
        key: `has:${f.value}`,
        icon: f.icon,
        label: `has: ${f.value}`,
        hint: f.hint,
        insert: `has:${f.value} `,
      }));
    }

    // No filter prefix yet — offer the filter keys themselves.
    const q = token.toLowerCase();
    if (!q) return [];
    return [
      {
        key: "from:",
        icon: <AtSign size={14} className="text-bee-yellow shrink-0" />,
        label: "from:",
        hint: "Search tickets from a specific user",
        insert: "from:",
      },
      {
        key: "has:",
        icon: (
          <SlidersHorizontal size={14} className="text-bee-sky shrink-0" />
        ),
        label: "has:",
        hint: "Filter by link, image or file",
        insert: "has:",
      },
    ].filter((s) => s.key.startsWith(q));
  }, [token, usernames]);

  const showDropdown = open && suggestions.length > 0;

  const apply = (s: Suggestion) => {
    const head = value.slice(0, value.length - token.length);
    onChange(head + s.insert);
    setActive(0);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown) {
      if (e.key === "Escape") {
        onChange("");
        inputRef.current?.blur();
      }
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => (a + 1) % suggestions.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => (a - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" || e.key === "Tab") {
      e.preventDefault();
      apply(suggestions[Math.min(active, suggestions.length - 1)]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div className="relative">
      <Search
        size={16}
        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none"
      />
      <label htmlFor="global-search" className="sr-only">
        Search all tickets and messages
      </label>
      <input
        ref={inputRef}
        id="global-search"
        type="text"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={handleKeyDown}
        placeholder='Search… try from:User has:image'
        role="combobox"
        aria-expanded={showDropdown}
        aria-controls="global-search-suggestions"
        aria-activedescendant={
          showDropdown ? `search-suggestion-${active}` : undefined
        }
        className="w-full bg-[#1a1a1b] border-2 border-black pixel-border pl-9 pr-16 py-2.5 font-bold text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-bee-yellow"
      />
      <span className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
        {searching && (
          <span className="text-[10px] font-black uppercase tracking-widest text-gray-500">
            …
          </span>
        )}
        {value && (
          <button
            type="button"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              onChange("");
              inputRef.current?.focus();
            }}
            className="text-gray-500 hover:text-bee-red transition-colors"
          >
            <X size={14} />
          </button>
        )}
      </span>

      {showDropdown && (
        <div
          id="global-search-suggestions"
          role="listbox"
          className="absolute right-0 top-full mt-2 w-full min-w-[280px] z-50 bg-[#2a2a2c] border-2 border-black pixel-border overflow-hidden animate-fade-in"
        >
          <p className="px-3 pt-2 pb-1 text-[10px] font-black uppercase tracking-widest text-gray-500">
            Search options
          </p>
          {suggestions.map((s, i) => (
            <button
              key={s.key}
              id={`search-suggestion-${i}`}
              type="button"
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => apply(s)}
              className={`w-full flex items-center gap-3 px-3 py-2 text-left transition-colors ${
                i === active ? "bg-bee-yellow/15" : ""
              }`}
            >
              {s.icon}
              <span className="font-black text-xs text-white whitespace-nowrap">
                {s.label}
              </span>
              <span className="font-bold text-[11px] text-gray-500 truncate">
                {s.hint}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
