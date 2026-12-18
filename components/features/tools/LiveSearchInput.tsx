"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { IconX } from "@tabler/icons-react";
import { useEffect, useRef, useState, useTransition } from "react";

/**
 * The directory's search box, filtering as you type. It still sits inside a
 * GET form, so Enter (or no JavaScript at all) submits the same query.
 * Each change replaces the `q` param after a short pause and drops `page`,
 * keeping every other filter in the URL.
 */
export function LiveSearchInput({
  id,
  defaultValue,
  placeholder,
  className,
}: {
  id: string;
  defaultValue: string;
  placeholder: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(defaultValue);
  const [pending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // A removed filter chip or Back changes `q` from outside: follow it,
  // unless the reader is mid-typing in this box.
  const urlQ = params.get("q") ?? "";
  useEffect(() => {
    if (document.activeElement !== inputRef.current) setValue(urlQ);
  }, [urlQ]);

  useEffect(() => () => clearTimeout(timer.current), []);

  function onChange(next: string, delay = 300) {
    setValue(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const query = new URLSearchParams(params.toString());
      if (next.trim()) query.set("q", next);
      else query.delete("q");
      query.delete("page");
      const qs = query.toString();
      startTransition(() => {
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    }, delay);
  }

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
          className="text-muted-foreground hover:text-foreground shrink-0 rounded-full"
        >
          <IconX aria-hidden className="size-4" />
        </button>
      ) : null}
    </>
  );
}
