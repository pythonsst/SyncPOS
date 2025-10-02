// src/app/components/Button.tsx
import { useState } from "preact/hooks";
import type { JSX } from "preact";

type ButtonProps = {
  variant?: "default" | "primary" | "danger";
  size?: "sm" | "md" | "lg";
  style?: JSX.CSSProperties;
} & Omit<JSX.HTMLAttributes<HTMLButtonElement>, 'style'>; // ✅ Preact types

export default function Button({
  variant = "default",
  size = "md",
  style,
  ...props
}: ButtonProps) {
  const [hover, setHover] = useState(false);
  const [active, setActive] = useState(false);

  const base: JSX.CSSProperties = {
    fontWeight: 600,
    borderRadius: 9999,            // pill
    border: "1px solid transparent",
    cursor: "pointer",
    transition: "all .15s ease",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    userSelect: "none",
    boxShadow: hover
      ? "0 4px 10px rgba(0,0,0,.10)"
      : "0 1px 3px rgba(0,0,0,.08)",
    transform: active ? "translateY(1px)" : "none",
  };

  const sizes: Record<string, JSX.CSSProperties> = {
    sm: { padding: "4px 10px", fontSize: 13 },
    md: { padding: "8px 16px", fontSize: 14 },
    lg: { padding: "12px 20px", fontSize: 16 },
  };

  const variants: Record<string, JSX.CSSProperties> = {
    default: { background: "#272727", color: "#fff", border: "1px solid #333" },
    primary: { background: "#4F46E5", color: "#fff" },              // indigo
    danger:  { background: "#FEE2E2", color: "#B91C1C", border: "1px solid #FCA5A5" },
  };

  return (
    <button
      {...props}
      onMouseEnter={(e) => { setHover(true); props.onMouseEnter?.(e); }}
      onMouseLeave={(e) => { setHover(false); setActive(false); props.onMouseLeave?.(e); }}
      onMouseDown={(e) => { setActive(true); props.onMouseDown?.(e); }}
      onMouseUp={(e) => { setActive(false); props.onMouseUp?.(e); }}
      style={{
        ...base,
        ...sizes[size],
        ...variants[variant],
        ...style,
      }}
    />
  );
}
