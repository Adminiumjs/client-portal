/**
 * THE STUDIO'S OWN LOOK OF ITS FRAME: the announcement, the header and the
 * footer as the Client Portal has always drawn them, now from their slot's
 * props. Every value is a token (`frame.css`), so a token look (a built-in
 * skin, the owner's theme) restyles these drawings without redrawing them.
 */
import { Mail, Phone } from "lucide-react";
import type { ComponentType, ReactNode } from "react";

import type { SlotId, SlotProps, Target } from "./props.ts";
import { Host } from "./hosts.tsx";
import { follow, hrefOf, type RouteId } from "./routes.ts";

/** The studio's mark: its logo, else its first letter on the accent; then its name (and its line). */
export function BrandLockup({ brand, sub }: { brand: SlotProps["header"]["brand"]; sub: string }): ReactNode {
  return (
    <>
      <span className="brand-mark" aria-hidden="true">
        {brand.logo === null ? brand.mark : <img src={brand.logo.url} alt="" />}
      </span>
      <span className="brand-text">
        <span className="brand-name">{brand.name}</span>
        <span className="brand-sub">{brand.tagline ?? sub}</span>
      </span>
    </>
  );
}

/** A link the owner typed: a route of the page's, or a checked `https:` / `mailto:` address. */
export function TargetLink({ link, className }: { link: Target; className?: string }): ReactNode {
  if (/^(https|mailto|tel):/i.test(link.to)) {
    return (
      <a href={link.to} className={className} {...(link.to.toLowerCase().startsWith("https:") ? { rel: "noopener noreferrer" } : {})}>
        {link.label}
      </a>
    );
  }
  return (
    <a
      href={hrefOf(link.to as RouteId)}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        follow(link.to);
      }}
    >
      {link.label}
    </a>
  );
}

function Announcement({ text, link, t }: SlotProps["announcement"]): ReactNode {
  return (
    <div role="region" aria-label={t.label} className="portal-announce ol-noprint">
      <p>
        <span>{text}</span>
        {link === null ? null : (
          <>
            {" "}
            <TargetLink link={link} />
          </>
        )}
      </p>
    </div>
  );
}

function Header({ brand, t }: SlotProps["header"]): ReactNode {
  return (
    <header className="portal-header ol-noprint">
      <div className="portal-bar">
        <BrandLockup brand={brand} sub={t.portal} />
        <Host id="account" />
        <Host id="theme" />
        <Host id="language" />
      </div>
    </header>
  );
}

function Footer({ line, lines, contact, t }: SlotProps["footer"]): ReactNode {
  return (
    <footer className="portal-footer ol-noprint">
      <div className="portal-footer-inner">
        <span className="portal-contact">
          {contact.map((c) => {
            const mail = c.to.startsWith("mailto:");
            const Icon = mail ? Mail : Phone;
            return (
              <a key={c.to} href={c.to}>
                <Icon size={13} aria-hidden="true" />
                <span className="ol-sr-only">{mail ? t.email : t.phone} </span>
                <span>{c.label}</span>
              </a>
            );
          })}
        </span>
        {lines.length > 0 ? (
          <span className="portal-lines">
            {lines.map((l, i) => (
              <span key={i}>{l}</span>
            ))}
          </span>
        ) : line === null ? null : (
          <span>{line}</span>
        )}
      </div>
    </footer>
  );
}

export const OUTLINE: { [K in SlotId]: ComponentType<SlotProps[K]> } = {
  announcement: Announcement,
  header: Header,
  footer: Footer,
};
