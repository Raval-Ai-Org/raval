"use client";

import { useEffect, useRef } from "react";
import { savesData } from "@/marketing/lib/motion";
import { MessageCircle, Megaphone, Search, Send } from "lucide-react";
import "./mox-hq.css";

// what each corner of the scene stands for; words only, no figures
const TAGS = [
  { cls: "is-tl", Icon: Send, name: "Socials", note: "Posts made and scheduled" },
  { cls: "is-tr", Icon: Megaphone, name: "Ads", note: "Ready to run" },
  { cls: "is-bl", Icon: Search, name: "SEO", note: "Fixes found and written" },
  { cls: "is-br", Icon: MessageCircle, name: "Replies", note: "Comments answered" },
];

/**
 * "Mox HQ": a looping film of Mox and his helpers at work (made in Google Flow from Mox's own pictures,
 * public/Home/hero). It sits in the first dark band, right after the day-to-night clock. The film only plays while
 * on screen; reduced-motion visitors see the still poster.
 */
export default function MoxHQ() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (savesData() || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          if (v.preload !== "auto") v.preload = "auto";
          v.play().catch(() => {});
        } else v.pause();
      },
      { rootMargin: "900px 0px" },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  return (
    <section className="mhq" aria-labelledby="mhq-title">
      <h2 id="mhq-title" className="mhq-title">
        Inside Mellox HQ. <span>Your whole marketing team, working while you sleep.</span>
      </h2>
      <div className="mhq-stage">
        <video
          ref={video}
          className="mhq-video"
          poster="/Home/hero/mox-hq-poster.webp"
          muted
          loop
          playsInline
          preload="none"
          width={1040}
          height={720}
          aria-label="The Mellox mascot and two helpers at work: posts, videos, replies and search fixes move along glowing tracks."
        >
          <source src="/Home/hero/mox-hq.webm" type="video/webm" />
          <source src="/Home/hero/mox-hq.mp4" type="video/mp4" />
        </video>
        {TAGS.map(({ cls, Icon, name, note }) => (
          <div key={name} className={`mhq-tag ${cls}`}>
            <b>
              <Icon size={14} strokeWidth={2.4} aria-hidden="true" />
              {name}
            </b>
            <small>{note}</small>
          </div>
        ))}
      </div>
    </section>
  );
}
