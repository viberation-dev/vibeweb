"use client";

import { useActionState, useId } from "react";

import { renameBookmarkFolderAction, setBookmarkFolderAction } from "@/app/(site)/account/bookmarks/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { keepTyped } from "@/lib/keep-typed";

type Props = {
  bookmarkId: string;
  folderName: string | null;
  /** Folders this user already has, offered as suggestions. */
  folders: string[];
};

/**
 * Move one bookmark into a folder.
 *
 * A native datalist rather than a combobox component: the browser already
 * does "pick an existing one or type a new one", which is the entire
 * requirement. Clearing the field files the bookmark under Unfiled.
 *
 * No maxLength on either form: it cuts a pasted name short without a word.
 * The server refuses a long one and says why.
 */
export function FolderForm({ bookmarkId, folderName, folders }: Props) {
  const listId = `folders-${bookmarkId}`;
  const errorId = useId();
  const [state, formAction, pending] = useActionState(setBookmarkFolderAction, {});

  return (
    <form action={formAction} onSubmit={keepTyped(formAction)} className="grid w-full gap-1">
      <div className="flex items-center gap-2">
        <input type="hidden" name="bookmark_id" value={bookmarkId} />
        <label className="sr-only" htmlFor={`folder-${bookmarkId}`}>
          Folder
        </label>
        <Input
          id={`folder-${bookmarkId}`}
          name="folder_name"
          list={listId}
          defaultValue={folderName ?? ""}
          /*
           * "Unfiled" as placeholder text read as a value that was already set,
           * so the box looked like a label rather than something to type into —
           * the first person to use this could not find how to make a folder.
           * The placeholder now says what to do with it.
           */
          placeholder="Add to folder…"
          aria-invalid={state.error ? true : undefined}
          aria-describedby={state.error ? errorId : undefined}
          className="h-8"
        />
        <datalist id={listId}>
          {folders.map((folder) => (
            <option key={folder} value={folder} />
          ))}
        </datalist>
        <Button type="submit" variant="ghost" size="sm" disabled={pending}>
          Move
        </Button>
      </div>
      <FolderError id={errorId} message={state.error} />
    </form>
  );
}

/**
 * Rename one folder across every bookmark in it.
 *
 * Folders are free text on the bookmark row — no folders table at MVP — so a
 * rename is an update across its members, and emptying the field tips them
 * all back into Unfiled.
 *
 * Behind a <details>: left open, the box repeated the folder name right next
 * to the heading that already says it.
 */
export function RenameFolderForm({ folder }: { folder: string }) {
  const errorId = useId();
  const [state, formAction, pending] = useActionState(renameBookmarkFolderAction, {});

  return (
    <details className="group open:flex open:items-center open:gap-2">
      <summary className="text-muted-foreground hover:text-foreground focus-visible:outline-ring w-fit shrink-0 cursor-pointer list-none group-open:order-last rounded-sm text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">Rename</span>
        <span className="hidden group-open:inline">Cancel</span>
        <span className="sr-only"> folder {folder}</span>
      </summary>
      <form action={formAction} onSubmit={keepTyped(formAction)} className="grid gap-1">
        <div className="flex items-center gap-2">
          <input type="hidden" name="from" value={folder} />
          <label className="sr-only" htmlFor={`rename-${folder}`}>
            New name for {folder}
          </label>
          <Input
            id={`rename-${folder}`}
            name="to"
            defaultValue={folder}
            aria-invalid={state.error ? true : undefined}
            aria-describedby={state.error ? errorId : undefined}
            className="h-8 max-w-48"
          />
          <Button type="submit" variant="ghost" size="sm" disabled={pending}>
            Save
          </Button>
        </div>
        <FolderError id={errorId} message={state.error} />
      </form>
    </details>
  );
}

function FolderError({ id, message }: { id: string; message?: string }) {
  return message ? (
    <p id={id} role="alert" className="text-destructive text-sm">
      {message}
    </p>
  ) : null;
}
