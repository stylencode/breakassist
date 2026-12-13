"use client";
import jsQR from "jsqr";
import { useEffect, useRef, useState } from "react";

/** Camera QR scanner. Uses BarcodeDetector when available, else jsQR on canvas frames. */
export function QrScanner({ onResult }: { onResult: (text: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    type Detector = { detect(v: HTMLVideoElement): Promise<{ rawValue: string }[]> };
    const BD = (window as unknown as { BarcodeDetector?: new (o: object) => Detector }).BarcodeDetector;
    const detector = BD ? new BD({ formats: ["qr_code"] }) : null;

    async function tick() {
      const v = video.current;
      if (stopped || !v) return;
      if (v.readyState >= 2) {
        try {
          let text: string | undefined;
          if (detector) text = (await detector.detect(v))[0]?.rawValue;
          else if (ctx) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            text = jsQR(ctx.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)?.data;
          }
          if (text) {
            stopped = true;
            onResult(text);
            return;
          }
        } catch {}
      }
      raf = requestAnimationFrame(tick);
    }

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: "environment" } })
      .then((s) => {
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
          raf = requestAnimationFrame(tick);
        }
      })
      .catch(() => setError("Camera not available. Type the code instead, or scan with your phone's camera app."));
    if (!navigator.mediaDevices) setError("Camera not available here. Type the code instead.");

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [onResult]);

  return (
    <div className="relative h-[280px] overflow-hidden rounded-[16px] bg-accent">
      <video ref={video} playsInline muted className="absolute inset-0 size-full object-cover" />
      <div className="pointer-events-none absolute left-1/2 top-[45%] size-[170px] -translate-x-1/2 -translate-y-1/2">
        {["left-0 top-0 border-l-4 border-t-4 rounded-tl-xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-xl"].map((c) => (
          <span key={c} className={`absolute size-8 border-white ${c}`} />
        ))}
      </div>
      <div className="absolute inset-x-4 bottom-4 text-center text-[14px] text-white">{error || "Point at your coach's QR code"}</div>
    </div>
  );
}
