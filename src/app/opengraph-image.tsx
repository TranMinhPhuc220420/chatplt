import { ImageResponse } from "next/og";
import { site } from "@/content/site";

export const alt = `${site.name}, ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview: the hero's gradient mesh with a glass-like panel. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 15% 20%, #5b5bff 0%, transparent 45%), radial-gradient(circle at 85% 85%, #ff3d7f 0%, transparent 45%), radial-gradient(circle at 60% 40%, #ffb800 0%, transparent 35%), #07070c",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            padding: "56px 80px",
            borderRadius: 48,
            background: "rgba(255,255,255,0.12)",
            border: "1.5px solid rgba(255,255,255,0.35)",
            color: "white",
          }}
        >
          <div style={{ fontSize: 32, opacity: 0.8 }}>{site.name}</div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2, marginTop: 12 }}>
            Built with code.
          </div>
          <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -2 }}>
            Polished like glass.
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
