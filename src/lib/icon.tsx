import { ImageResponse } from "next/og";

/** App icon: "BA" in Inter-like bold on black, with the orange accent dot. Flat. */
export function renderIcon(size: number) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#111111", color: "#ffffff", fontSize: size * 0.42, fontWeight: 800, letterSpacing: -size * 0.02, position: "relative" }}>
        BA
        <div style={{ position: "absolute", right: size * 0.2, bottom: size * 0.24, width: size * 0.09, height: size * 0.09, borderRadius: size, background: "#ff5f00" }} />
      </div>
    ),
    { width: size, height: size },
  );
}
