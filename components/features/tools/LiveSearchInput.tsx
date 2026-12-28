"use client";

import { IconX } from "@tabler/icons-react";
import { useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";

/**
 * What the reader was typing when their results swapped the page. A cached
 * listing and a search are different routes, so the box is replaced mid-word:
 * the new one takes over the text, the caret and the focus.
 */
let handover: { id: string; value: string; start: number | null; end: number | null } | null = null;

/**
 * A listing's search box, filtering as you type. It still sits inside a GET
 * form, so Enter (or no JavaScript at all) submits the same query. Each change
 * calls `onSearch` after a short pause; `query` is the last search made.
 */
export function LiveSearchInput({
  id,
  defaultValue,
  placeholder,
  className,
  query,
  onSearch,
}: {
  id: string;
  defaultValue: string;
  placeholder: string;
  className?: string;
  query: string;
  onSearch: (q: string) => void;
}) {
  const [value, setValue] = useState(defaultValue);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A removed filter chip or Back changes `q` from outside: follow it,
  // unless the reader is mid-typing in this box.
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setValue(query);
  }, [query]);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The pause can outlast a filter change, so it ends on the newest filters.
  const latestSearch = useRef(onSearch);
  useEffect(() => {
    latestSearch.current = onSearch;
  });

  function onChange(next: string, delay = 300) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      startTransition(() => latestSearch.current(next));
    }, delay);
  }

  const takeOver = useRef(onChange);
  useLayoutEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    if (handover?.id === id) {
      const { value: typed, start, end } = handover;
      handover = null;
      input.focus({ preventScroll: true });
      input.setSelectionRange(start, end);
      if (typed !== input.value) takeOver.current(typed);
    }
    return () => {
      if (document.activeElement !== input) return;
      handover = { id, value: input.value, start: input.selectionStart, end: input.selectionEnd };
      // The new box mounts in this same commit. If none did, the reader left.
      queueMicrotask(() => {
        handover = null;
      });
    };
  }, [id]);

  return (
    <>
      <input
        ref={inputRef}
        id={id}
        type="search"
        name="q"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-busy={pending || undefined}
        autoComplete="off"
        className={className}
      />
      {value ? (
        <button
          type="button"
          onClick={() => {
            onChange("", 0);
            inputRef.current?.focus();
          }}
          aria-label="Clear search"
          className="text-muted-foreground hover:text-foreground shrink-0 rounded-chip"
        >
          <IconX aria-hidden className="size-4" />
        </button>
      ) : null}
    </>
  );
}
