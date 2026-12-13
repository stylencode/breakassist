"use client";
import { Play } from "lucide-react";
import { useState } from "react";
import { youtubeEmbedUrl } from "@/lib/youtube";
import { cx } from "@/components/ui";

/** Hero media: image/GIF with an optional play button that swaps in a YouTube embed. */
export function Hero({ image, clipUrl, caption, height = 260, children }: {
  image?: string | null; clipUrl?: string | null; caption?: string; height?: number; children?: React.ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  const embed = youtubeEmbedUrl(clipUrl);
  return (
    <div className="relative w-full bg-[#9a9a98]" style={{ height }}>
      {playing && embed ? (
        <iframe src={`${embed}?autoplay=1`} className="absolute inset-0 size-full" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen title="Tutorial" />
      ) : (
        <>
          {image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image} alt="" className="absolute inset-0 size-full object-cover" />
          )}
          {(embed || clipUrl) && (
            <button
              onClick={() => (embed ? setPlaying(true) : window.open(clipUrl!, "_blank", "noopener"))}
              className="absolute left-1/2 top-1/2 flex size-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-[14px] bg-black/70 text-white"
              aria-label="Play tutorial"
            >
              <Play className="size-7" />
            </button>
          )}
          {caption && <div className={cx("absolute bottom-3 left-5 right-5 truncate text-[12px] font-medium text-white", image ? "" : "")}>{caption}</div>}
        </>
      )}
      {children}
    </div>
  );
}
