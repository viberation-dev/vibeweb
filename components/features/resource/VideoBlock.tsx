"use client";

import {
  IconBadgeCc,
  IconPlayerPauseFilled,
  IconPlayerPlayFilled,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { useId, useRef, useState } from "react";

import { InlineCode } from "@/components/features/resource/InlineCode";
import { choiceClass, pillClass } from "@/components/features/resource/pill";
import { timecode } from "@/lib/article-layout";
import { cn } from "@/lib/utils";
import type { BlockOf } from "@/lib/validation/blocks";

const glass = "border border-white/20 bg-black/70 text-white";

/**
 * A screencast with chapters and a transcript.
 *
 * `preload="none"`: most readers scroll past, and a video nobody plays should
 * not cost them its download. Until it loads, the length is the authored one.
 */
export function VideoBlock({ src, poster, alt, duration, captions, chapters, transcript }: BlockOf<"video">) {
  const video = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const id = useId();

  const chapter = chapters ? chapters.findLastIndex((c) => c.start <= time) : -1;

  const seek = (seconds: number) => {
    if (video.current) video.current.currentTime = seconds;
    setTime(seconds);
  };
  const toggle = () => {
    const el = video.current;
    if (!el) return;
    // A rejected play() is either a pause that beat it or a file that failed,
    // and the second one reaches onError.
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };

  return (
    <div className="bg-card overflow-hidden rounded-xl border">
      <div className="group/video relative aspect-video overflow-hidden bg-black">
        <video
          ref={video}
          src={src}
          poster={poster}
          aria-label={alt}
          preload="none"
          playsInline
          muted={muted}
          onClick={toggle}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={(event) => setTime(event.currentTarget.currentTime)}
          onError={() => {
            setPlaying(false);
            setFailed(true);
          }}
          className="size-full object-cover"
        >
          {captions ? <track kind="captions" src={captions} srcLang="en" label="English" default /> : null}
        </video>

        {/* The controls step back while it plays, and return on hover or focus. */}
        <div
          className={cn(
            "pointer-events-none absolute inset-0 flex flex-col justify-between bg-gradient-to-t from-black/85 via-black/20 to-transparent p-3 transition-opacity sm:p-4",
            playing && "opacity-0 group-focus-within/video:opacity-100 group-hover/video:opacity-100",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            {chapters && chapter >= 0 ? (
              <span className={cn("inline-flex items-center gap-1.5 rounded-chip px-3 py-1 font-mono text-[11px] leading-4", glass)}>
                <span aria-hidden className="bg-highlight size-2 rounded-full" />
                Chapter {chapter + 1} · {chapters[chapter].title}
              </span>
            ) : (
              <span />
            )}
            <button
              type="button"
              aria-pressed={muted}
              aria-label="Mute"
              onClick={() => setMuted(!muted)}
              className={cn("pointer-events-auto inline-flex size-9 items-center justify-center rounded-chip hover:bg-black", glass)}
            >
              {muted ? <IconVolumeOff aria-hidden className="size-[18px]" /> : <IconVolume aria-hidden className="size-[18px]" />}
            </button>
          </div>

          <div className="flex justify-center">
            {failed ? (
              <p role="alert" className={cn("rounded-chip px-4 py-2 text-sm", glass)}>
                This video could not be loaded.
              </p>
            ) : (
              <button
                type="button"
                onClick={toggle}
                className="bg-primary text-primary-foreground pointer-events-auto inline-flex cursor-pointer items-center gap-2 rounded-chip px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--primary-hover)] sm:px-6 sm:py-3"
              >
                {playing ? <IconPlayerPauseFilled aria-hidden className="size-5" /> : <IconPlayerPlayFilled aria-hidden className="size-5" />}
                {playing ? "Pause" : "Play walkthrough"}
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <input
              type="range"
              aria-label="Position"
              aria-valuetext={`${timecode(time)} of ${timecode(duration)}`}
              min={0}
              max={duration}
              step={1}
              value={Math.min(time, duration)}
              onChange={(event) => seek(Number(event.target.value))}
              className="pointer-events-auto h-1.5 w-full cursor-pointer accent-[var(--highlight)]"
            />
            <div className="flex items-center justify-between font-mono text-[11px] leading-4 text-white tabular-nums">
              <span>
                {timecode(time)} / {timecode(duration)}
              </span>
              <span>{playing ? "Playing" : "Paused"}</span>
            </div>
          </div>
        </div>
      </div>

      {chapters || transcript ? (
        <div className="bg-muted/50 dark:bg-muted flex flex-wrap items-center justify-between gap-2 border-t p-3">
          <div className="flex flex-wrap items-center gap-1">
            {chapters?.map((c, i) => (
              <button
                key={c.start}
                type="button"
                aria-current={i === chapter || undefined}
                onClick={() => seek(c.start)}
                className={cn(choiceClass(i === chapter), "font-mono text-[11px] font-normal")}
              >
                {timecode(c.start)} {c.title}
              </button>
            ))}
          </div>
          {transcript ? (
            <button
              type="button"
              aria-expanded={showTranscript}
              aria-controls={`${id}-transcript`}
              onClick={() => setShowTranscript(!showTranscript)}
              className={cn(pillClass, "py-1")}
            >
              <IconBadgeCc aria-hidden className="size-[15px]" />
              Transcript
            </button>
          ) : null}
        </div>
      ) : null}
      {transcript ? (
        <div id={`${id}-transcript`} hidden={!showTranscript} className="border-t p-3">
          {transcript.map((line) => (
            <p key={line.start} className="article-small text-muted-foreground mt-1 first:mt-0">
              <strong className="text-foreground mr-2 font-mono">{timecode(line.start)}</strong>
              <InlineCode text={line.body} />
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}
