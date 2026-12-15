"use client";

import { useEffect, useRef, useState } from "react";
import { Play, Volume2, VolumeX } from "lucide-react";
import "./watch-video.css";

const ID = "1GDFpjF4lc0"; // "Meet Mox by Mellox AI"
const ORIGIN = "https://www.youtube-nocookie.com";
const SRC = `${ORIGIN}/embed/${ID}?enablejsapi=1&autoplay=1&mute=1&loop=1&playlist=${ID}&controls=0&disablekb=1&fs=0&rel=0&iv_load_policy=3&playsinline=1`;

/**
 * The product film, playing as part of the page. The player is taller than its
 * frame, so the picture keeps its full width while the title and logo sit in
 * the cut-off bars; a still covers it until it is really playing. It loads
 * when near the screen, pauses when off it, and starts muted (browsers only
 * autoplay without sound).
 */
export default function WatchVideo() {
  const frame = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLIFrameElement>(null);
  const [load, setLoad] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const audible = useRef(false);
  audible.current = sound;

  const send = (func: string, args: unknown[] = []) =>
    player.current?.contentWindow?.postMessage(
      JSON.stringify({ event: "command", func, args }),
      ORIGIN,
    );

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    // Reduced motion: nothing moves until the person presses play.
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const io = new IntersectionObserver(
      ([entry]) => {
        // The muted loop is left running: every pause and resume flashes
        // YouTube's own buttons. Only a film with sound stops off screen.
        if (entry.isIntersecting) {
          if (!still) setLoad(true);
          if (audible.current) send("playVideo");
        } else if (audible.current) send("pauseVideo");
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    let timer: number | undefined;
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== ORIGIN || event.source !== player.current?.contentWindow) return;
      try {
        const data = JSON.parse(String(event.data));
        // YouTube shows its title and buttons for a moment as it starts: keep
        // the still up until they are gone.
        if (data?.info?.playerState === 1) timer ??= window.setTimeout(() => setPlaying(true), 3000);
      } catch {
        // not a player message
      }
    };
    window.addEventListener("message", onMessage);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      window.removeEventListener("message", onMessage);
    };
  }, []);

  // The player only reports its state to a page that says it is listening.
  const listen = () =>
    player.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening" }), ORIGIN);

  const toggleSound = () => {
    if (sound) send("mute");
    else {
      send("seekTo", [0, true]);
      send("unMute");
      send("playVideo");
    }
    setSound(!sound);
  };

  return (
    <section id="watch" className="wv" aria-labelledby="wv-title">
      <h2 id="wv-title">Meet Mox, your marketing team.</h2>
      <div className="wv-frame" ref={frame}>
        {load && (
          <iframe
            ref={player}
            className="wv-player"
            src={SRC}
            title="Meet Mox by Mellox AI"
            allow="autoplay; encrypted-media"
            tabIndex={-1}
            onLoad={listen}
          />
        )}
        {!playing && (
          <img
            className="wv-still"
            src={`https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`}
            alt=""
            loading="lazy"
          />
        )}
        {!load && (
          <button type="button" className="wv-play" onClick={() => setLoad(true)}>
            <Play size={26} fill="currentColor" aria-hidden="true" />
            <span className="sr-only">Play the video</span>
          </button>
        )}
        {playing && (
          <button type="button" className="wv-sound" onClick={toggleSound} aria-pressed={sound}>
            {sound ? <Volume2 size={16} aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
            {sound ? "Sound off" : "Sound on"}
          </button>
        )}
      </div>
    </section>
  );
}
