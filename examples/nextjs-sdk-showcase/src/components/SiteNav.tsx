"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Layers, PenTool, Eye, Cpu, Package } from "lucide-react";

const NAV_ITEMS = [
  { href: "/", label: "Architecture & Diff", icon: Layers },
  { href: "/studio", label: "Live Studio", icon: PenTool },
  { href: "/preview", label: "Production Preview", icon: Eye },
  { href: "/packages", label: "SDK Packages Lab", icon: Package },
  { href: "/canvas", label: "Canvas Runtime", icon: Cpu },
];

export function SiteNav() {
  const pathname = usePathname();

  return (
    <header className="eb-site-nav">
      <div className="eb-site-nav-inner">
        <Link href="/" className="eb-brand-mark">
          <span className="eb-brand-badge">LL</span>
          <span className="eb-brand-text">
            <strong>LOLOLabs Easyblocks</strong>
            <small>6-Package SDK · Next.js 15 + React 19</small>
          </span>
        </Link>

        <nav className="eb-nav-links" aria-label="Showcase navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`eb-nav-link${active ? " is-active" : ""}`}
              >
                <Icon size={14} strokeWidth={2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
