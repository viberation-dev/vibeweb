"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

/**
 * Asks before something is deleted for good. Mount it to open it. A native
 * modal dialog, so Escape, focus and the backdrop come for free.
 */
export function DeleteDialog({
  title,
  children,
  onDelete,
  onClose,
}: {
  title: string;
  /** What will be deleted and what that means, as one paragraph. */
  children: ReactNode;
  onDelete: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      role="alertdialog"
      aria-labelledby="delete-title"
      aria-describedby="delete-text"
      onClose={onClose}
      onClick={(event) => {
        // Clicking the backdrop closes; clicking the panel does not.
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="bg-card text-foreground m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border p-0 backdrop:bg-black/40"
    >
      <div className="flex flex-col gap-3 p-6">
        <h2 id="delete-title" className="font-heading text-lg font-semibold">
          {title}
        </h2>
        <p id="delete-text" className="text-muted-foreground text-sm">
          {children}
        </p>
        {/* Cancel comes first, so it is what showModal() focuses. */}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="lg"
            className="rounded-chip"
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            size="lg"
            className="rounded-chip"
            onClick={() => {
              dialog.current?.close();
              onDelete();
            }}
          >
            Delete
          </Button>
        </div>
      </div>
    </dialog>
  );
}
