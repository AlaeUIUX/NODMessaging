"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { flow } from "@/lib/chat/layout";
import { haptic } from "@/lib/chat/haptics";
import { useMediaUrl } from "@/lib/chat/media";
import * as mic from "@/lib/chat/mic";
import type { Attachment, Message } from "@/lib/chat/types";
import { IconArrowUp, IconLock, IconPause, IconPlay, IconTrash } from "./Icons";
import styles from "./chat.module.css";
import s from "./messaging.module.css";

export const voiceClock = (ms: number) => {
  const t = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
};

/* ===========================================================================
   Recording
   =========================================================================== */

export interface Take { file: File; durationMs: number; waveform: number[] }
/** The longest a note can be: it stops there and waits to be sent. */
const MAX_MS = 10 * 60_000;
/** Shorter than this is a slip of the finger. */
const MIN_MS = 600;
const STEP_MS = 50;
/** Bars kept with a note, whatever its length. */
const KEPT = 64;

/** Any number of loudness readings as `n`: each the strength of its own stretch, so a pause stays a pause. */
function squeeze(wave: number[], n: number) {
  if (wave.length <= n) return wave;
  return Array.from({ length: n }, (_, i) => {
    const part = wave.slice(Math.floor((i / n) * wave.length), Math.ceil(((i + 1) / n) * wave.length));
    return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length);
  });
}
/** How tall a reading stands beside the loudest one: a soft curve, so quiet speech shows but a pause is a dot. */
const tall = (v: number, peak: number) => Math.min(1, Math.max(0, v / peak - .04) / .96) ** .8;
/** Speech this quiet or less is a quiet note, not a loud one turned up. */
const LIVE_PEAK = .1;

/** Records from the phone's microphone, with the loudness as it goes. */
export function useRecorder() {
  const [on, setOn] = useState(false);
  const [ms, setMs] = useState(0);
  const [wave, setWave] = useState<number[]>([]);
  const rec = useRef<{ r: MediaRecorder; parts: Blob[]; from: number; wave: number[]; timer: ReturnType<typeof setInterval> } | null>(null);

  const end = useCallback(() => {
    const cur = rec.current;
    rec.current = null;
    if (cur) clearInterval(cur.timer);
    setOn(false);
    return cur;
  }, []);

  const start = useCallback(async (): Promise<"ok" | "missing"> => {
    if (rec.current) return "ok";
    if (typeof MediaRecorder === "undefined" || !(await mic.open())) { mic.close(); return "missing"; }
    const stream = mic.current();
    if (!stream) { mic.close(); return "missing"; }
    const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
    const r = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const parts: Blob[] = [];
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    const from = performance.now();
    const loud: number[] = [];
    const timer = setInterval(() => {
      loud.push(mic.loudness());
      setWave(loud.slice(-48));
      setMs(Math.min(MAX_MS, performance.now() - from));
      if (performance.now() - from >= MAX_MS && r.state === "recording") r.pause();
    }, STEP_MS);
    r.start(1000);
    rec.current = { r, parts, from, wave: loud, timer };
    setMs(0); setWave([]); setOn(true);
    return "ok";
  }, []);

  /** Ends the note and hands it over; null when it was too short to be one. */
  const stop = useCallback(async (): Promise<Take | null> => {
    const cur = end();
    if (!cur) return null;
    const durationMs = Math.min(MAX_MS, performance.now() - cur.from);
    await new Promise<void>((done) => {
      if (cur.r.state === "inactive") { done(); return; }
      cur.r.onstop = () => done();
      cur.r.stop();
    });
    mic.close();
    if (durationMs < MIN_MS || !cur.parts.length) return null;
    const mime = (cur.r.mimeType || "audio/webm").split(";")[0];
    const bars = squeeze(cur.wave, KEPT).map((v) => +v.toFixed(4));
    return { file: new File(cur.parts, `Voice message.${mime.includes("mp4") ? "m4a" : "webm"}`, { type: mime }), durationMs: Math.round(durationMs), waveform: bars };
  }, [end]);

  const cancel = useCallback(() => {
    const cur = end();
    if (!cur) return;
    if (cur.r.state !== "inactive") cur.r.stop();
    mic.close();
  }, [end]);
  useEffect(() => cancel, [cancel]);
  return { on, ms, wave, start, stop, cancel };
}

const CANCEL_AT = 90;
const LOCK_AT = 64;

/**
 * The microphone button's gestures: hold to record and let go to send, slide
 * away to cancel, slide up to keep recording hands-free. A tap (or a key) starts
 * hands-free straight away.
 */
export function useVoiceGesture({ rec, allow, onTake, onHint }: {
  rec: ReturnType<typeof useRecorder>;
  allow: () => Promise<{ ok: boolean; asked: boolean }>;
  onTake: (t: Take) => void;
  onHint: (text: string) => void;
}) {
  const [locked, setLocked] = useState(false);
  const [slide, setSlide] = useState(0);
  const hold = useRef<{ x: number; y: number; at: number; up: boolean; dead: boolean } | null>(null);

  const finish = async () => {
    setLocked(false); setSlide(0);
    const take = await rec.stop();
    if (take) onTake(take);
    else onHint("Hold to record, let go to send.");
  };
  const drop = () => { rec.cancel(); setLocked(false); setSlide(0); hold.current = null; haptic(8); };

  const begin = async (handsFree: boolean) => {
    const { ok, asked } = await allow();
    if (!ok) return;
    if ((await rec.start()) === "missing") { onHint("No microphone found, or it’s blocked in your browser."); hold.current = null; return; }
    haptic(12);
    const h = hold.current;
    if (h?.dead) { drop(); return; }
    // The permission question took the finger away, or it was only a tap: carry on hands-free.
    if (handsFree || asked || !h || h.up) { setLocked(true); hold.current = null; }
  };

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button > 0 || rec.on) return;
    e.preventDefault();
    const h = { x: e.clientX, y: e.clientY, at: performance.now(), up: false, dead: false };
    hold.current = h;
    const move = (ev: PointerEvent) => {
      if (hold.current !== h) return;
      // Away from the send side: left, or right where the page reads right to left.
      const away = -flow() * (ev.clientX - h.x);
      setSlide(Math.max(0, Math.min(1, away / CANCEL_AT)));
      if (away > CANCEL_AT) { h.dead = true; clean(); drop(); }
      else if (h.y - ev.clientY > LOCK_AT) { clean(); hold.current = null; setSlide(0); setLocked(true); haptic(10); }
    };
    const up = () => {
      clean();
      if (hold.current !== h) return;
      h.up = true;
      if (performance.now() - h.at < 260) { setLocked(true); hold.current = null; }
      else if (recOn.current) { hold.current = null; void finishRef.current(); }
    };
    const clean = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    void begin(false);
  };
  // The listeners above outlive the render that made them.
  const recOn = useRef(rec.on);
  const finishRef = useRef(finish);
  useEffect(() => { recOn.current = rec.on; finishRef.current = finish; });

  return {
    locked, slide, finish, drop,
    button: {
      onPointerDown,
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
      onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && !rec.on) { e.preventDefault(); void begin(true); } },
      // VoiceOver's double tap is a click without a pointer.
      onClick: (e: React.MouseEvent) => { if (e.detail === 0 && !rec.on) void begin(true); },
    },
  };
}

/** What the field shows while a note is being recorded. */
export function RecordingBar({ rec, voice }: { rec: ReturnType<typeof useRecorder>; voice: ReturnType<typeof useVoiceGesture> }) {
  return (
    <div className={s.recBar} role="group" aria-label={`Recording a voice message, ${voiceClock(rec.ms)}`}>
      {voice.locked ? <button className={s.recBtn} onClick={voice.drop} aria-label="Delete recording"><IconTrash size={19} /></button> : <i className={s.recDot} />}
      <span className={s.recTime} role="timer">{voiceClock(rec.ms)}</span>
      {voice.locked ? (
        <div className={s.recWave} aria-hidden="true">{rec.wave.map((v, i) => <i key={i} style={{ height: `${tall(v, Math.max(LIVE_PEAK, ...rec.wave)) * 100}%` }} />)}</div>
      ) : (
        <span className={s.recHint} data-near={voice.slide > .6 || undefined} style={{ opacity: 1 - voice.slide * .3 }}>{voice.slide > .6 ? "Let go to cancel" : "‹ Slide to cancel"}</span>
      )}
      {voice.locked ? <button className={`${s.recBtn} ${s.recSend}`} onClick={() => void voice.finish()} aria-label="Send voice message"><IconArrowUp size={18} /></button> : (
        <span className={`${s.recLock} ${styles.glassStrong}`} aria-hidden="true"><IconLock size={16} /><i>⌃</i></span>
      )}
    </div>
  );
}

/* ===========================================================================
   Listening
   =========================================================================== */

const BARS = 32;
/** The note's own loudness as `n` bars, 0 (a dot) to 1 (its loudest moment). */
function resample(wave: number[], n: number) {
  if (!wave.length) return Array(n).fill(0) as number[];
  // A very short note has fewer readings than bars: the ones between are on the line joining them.
  const fit = wave.length >= n ? squeeze(wave, n) : Array.from({ length: n }, (_, i) => {
    const at = (i / (n - 1)) * (wave.length - 1);
    const k = Math.floor(at);
    return wave[k] + ((wave[k + 1] ?? wave[k]) - wave[k]) * (at - k);
  });
  // Nothing but room noise stays flat, instead of being blown up to look like talking.
  const peak = Math.max(.012, ...fit);
  return fit.map((v) => tall(v, peak));
}

/** Only one note plays at a time. */
const playingNow: { id: string; stop: () => void } = { id: "", stop: () => {} };
const SPEEDS = [1, 1.5, 2];
const NO_SOUND: Attachment = { id: "", kind: "file", name: "", size: 0 };

export function VoiceNote({ message, interactive }: { message: Message; interactive: boolean }) {
  const sound = message.attachments.find((a) => a.mime?.startsWith("audio/"));
  const url = useMediaUrl(sound ?? NO_SOUND);
  const audio = useRef<HTMLAudioElement>(null);
  const [progress, setProgress] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const raf = useRef(0);
  const from = useRef(0);
  const duration = message.durationMs ?? 0;
  const bars = resample(message.waveform ?? [], BARS);

  const pause = useCallback(() => {
    cancelAnimationFrame(raf.current);
    audio.current?.pause();
    setPlaying(false);
  }, []);
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const run = (at: number, rate: number) => {
    if (playingNow.id !== message.id) playingNow.stop();
    Object.assign(playingNow, { id: message.id, stop: pause });
    cancelAnimationFrame(raf.current);
    const el = audio.current;
    if (el && url) {
      el.currentTime = (at * duration) / 1000;
      el.playbackRate = rate;
      void el.play().catch(pause);
    }
    // The demo's seeded notes have no sound of their own: the bar just runs for as long as they'd last.
    const start = performance.now() - (at * duration) / rate;
    setPlaying(true);
    const tick = (now: number) => {
      const p = el && url ? (el.currentTime * 1000) / duration : ((now - start) * rate) / duration;
      from.current = Math.min(1, p);
      setProgress(from.current);
      if (p >= 1 || el?.ended) { pause(); setTimeout(() => { from.current = 0; setProgress(0); }, 400); return; }
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
  };
  const toggle = () => (playing ? pause() : run(from.current >= 1 ? 0 : from.current, speed));
  const seek = (p: number) => { from.current = p; setProgress(p); if (playing) run(p, speed); };
  const faster = () => { const next = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]; setSpeed(next); if (playing) run(from.current, next); };
  const started = playing || progress > 0;

  return (
    <div className={styles.voice}>
      {url && <audio ref={audio} src={url} preload="auto" />}
      <button className={styles.voicePlay} onClick={interactive ? toggle : undefined} disabled={!!sound && !url} aria-label={playing ? "Pause voice message" : `Play voice message, ${voiceClock(duration)}`}>
        {playing ? <IconPause size={15} strokeWidth={2.2} /> : <IconPlay size={15} strokeWidth={2.2} />}
      </button>
      <div className={s.scrub}>
        {interactive && (
          <input type="range" min={0} max={100} value={Math.round(progress * 100)} onChange={(e) => seek(Number(e.target.value) / 100)} aria-label="Position" aria-valuetext={voiceClock(progress * duration)} />
        )}
        <div className={styles.bars} aria-hidden="true">
          {bars.map((h, i) => <i key={i} style={{ height: `${h * 100}%`, opacity: .32 + .68 * Math.min(1, Math.max(0, progress * BARS - i)) }} />)}
        </div>
      </div>
      {started ? (
        <button className={s.speed} onClick={faster} aria-label={`Speed ${speed} times. Change`}>{speed}×</button>
      ) : <span className={styles.voiceTime}>{voiceClock(duration)}</span>}
    </div>
  );
}
