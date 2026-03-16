"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/dashboard", label: "ダッシュボード" },
  { href: "/checkin", label: "チェックイン" },
  { href: "/mock-log", label: "模試ログ" },
  { href: "/vocabulary", label: "単語帳" },
  { href: "/weakness", label: "弱点分析" },
  { href: "/plan", label: "プラン" },
];

export default function Nav() {
  const path = usePathname();
  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 100,
      background: "var(--bg)", borderBottom: "0.5px solid var(--border)",
      padding: "0 20px", display: "flex", alignItems: "center", gap: 4, height: 48,
    }}>
      <span className="mono" style={{ fontSize: 11, color: "var(--accent)", marginRight: 16, letterSpacing: ".1em" }}>TOEIC</span>
      {NAV.map((n) => (
        <Link key={n.href} href={n.href} style={{ textDecoration: "none" }}>
          <span style={{
            fontSize: 13, padding: "4px 10px", borderRadius: 4,
            color: path === n.href ? "var(--accent)" : "var(--muted)",
            background: path === n.href ? "rgba(200,240,76,.08)" : "transparent",
            display: "inline-block", transition: ".15s",
          }}>
            {n.label}
          </span>
        </Link>
      ))}
      <div style={{ marginLeft: "auto" }}>
        <Link href="/" style={{ textDecoration: "none" }}>
          <span style={{ fontSize: 12, color: "var(--muted2)" }}>設定</span>
        </Link>
      </div>
    </nav>
  );
}
