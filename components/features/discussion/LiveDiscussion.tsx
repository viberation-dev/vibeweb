"use client";

import { useEffect, useState } from "react";

import { AppreciateButton } from "@/components/features/discussion/AppreciateButton";
import { CommentThread } from "@/components/features/discussion/CommentThread";
import { createClient } from "@/lib/integrations/supabase/client";
import {
  getAppreciationState,
  type AppreciationState,
  type AppreciationTarget,
} from "@/lib/queries/appreciations";
import { listComments, type CommentNode, type CommentTarget } from "@/lib/queries/comments";
import { useReaderId } from "@/lib/use-reader";

/*
 * The discussion on a cached page. The server renders it as a signed-out
 * reader sees it, so the thread is still in the HTML for crawlers; once the
 * browser knows who is reading, it re-reads the parts that depend on them
 * (the comment box, their own likes, Delete on their own comments).
 *
 * `initial` changes identity when a Server Action refreshes the page, which
 * re-runs the read, so a new comment shows up after posting.
 */

export function LiveCommentThread({
  target,
  returnTo,
  comments: initial,
}: {
  target: CommentTarget;
  returnTo: string;
  comments: CommentNode[];
}) {
  const userId = useReaderId();
  const [comments, setComments] = useState(initial);
  const { targetType, targetId } = target;

  useEffect(() => {
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- falls back to the server's copy after a refresh
      setComments(initial);
      return;
    }
    let live = true;
    void listComments(createClient(), { targetType, targetId }, userId)
      .then((rows) => live && setComments(rows))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [userId, initial, targetType, targetId]);

  return (
    <CommentThread
      target={target}
      returnTo={returnTo}
      comments={comments}
      signedIn={Boolean(userId)}
    />
  );
}

export function LiveAppreciateButton({
  target,
  count,
  returnTo,
}: {
  target: AppreciationTarget;
  count: number;
  returnTo: string;
}) {
  const userId = useReaderId();
  const [state, setState] = useState<AppreciationState>({ count, mine: false });
  const { targetType, targetId } = target;

  useEffect(() => {
    if (!userId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- falls back to the server's copy after a refresh
      setState({ count, mine: false });
      return;
    }
    let live = true;
    void getAppreciationState(createClient(), { targetType, targetId }, userId)
      .then((next) => live && setState(next))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [userId, count, targetType, targetId]);

  return (
    <AppreciateButton
      target={target}
      count={state.count}
      mine={state.mine}
      returnTo={returnTo}
    />
  );
}
