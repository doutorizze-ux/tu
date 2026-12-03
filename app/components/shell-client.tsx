"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Disc3,
  UploadCloud,
  Users,
  FileCheck2,
  Coins,
  ArrowUpRight,
  Settings,
  LogOut,
  Menu,
  X,
  Wallet,
  Receipt,
  ShieldCheck,
  UserCircle,
  Inbox,
  ScrollText,
} from "lucide-react";
import { logoutUser } from "../actions/auth";

export type NavItemDef = {
  href: string;
  label: string;
  icon:
    | "dashboard"
    | "releases"
    | "upload"
    | "roster"
    | "clearances"
    | "royalties"
    | "payouts"
    | "settings"
    | "wallet"
    | "receipt"
    | "audit"
    | "profile"
    | "inbox"
    | "contracts";
};

export type NavGroupDef = {
  label: string;
  items: NavItemDef[];
};

function NavIcon({ name }: { name: NavItemDef["icon"] }) {
  const props = { size: 17, strokeWidth: 1.9 };
  switch (name) {
    case "dashboard":
      return <LayoutDashboard {...props} />;
    case "releases":
      return <Disc3 {...props} />;
    case "upload":
      return <UploadCloud {...props} />;
    case "roster":
      return <Users {...props} />;
    case "clearances":
      return <FileCheck2 {...props} />;
    case "royalties":
      return <Coins {...props} />;
    case "payouts":
      return <ArrowUpRight {...props} />;
    case "settings":
      return <Settings {...props} />;
    case "wallet":
      return <Wallet {...props} />;
    case "receipt":
      return <Receipt {...props} />;
    case "audit":
      return <ShieldCheck {...props} />;
    case "profile":
      return <UserCircle {...props} />;
    case "inbox":
      return <Inbox {...props} />;
    case "contracts":
      return <ScrollText {...props} />;
  }
}

export function BrandMark({ subtitle = "RECORDS" }: { subtitle?: string }) {
  return (
    <span className="brandMark">
      <span className="brandMarkIcon">
        <img src="/brand/tunix-icon.png" alt="Tunix" />
      </span>
      <span className="brandMarkText">
        <strong>TUNIX</strong>
        <span>{subtitle}</span>
      </span>
    </span>
  );
}

export function ShellClient({
  groups,
  subtitle,
  userName,
  userRoleLabel,
  homeHref,
  children,
}: {
  groups: NavGroupDef[];
  subtitle: string;
  userName: string;
  userRoleLabel: string;
  homeHref: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/gravadora" || href === "/portal") {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const navContent = (
    <>
      <nav className="sidebarNav">
        {groups.map((group) => (
          <div key={group.label}>
            <span className="navGroupLabel">{group.label}</span>
            <div className="navList">
              {group.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={`navItem ${isActive(item.href) ? "navItemActive" : ""}`}
                >
                  <NavIcon name={item.icon} />
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="sidebarFooter">
        <div className="userCard">
          <div className="userCardInfo">
            <strong>{userName}</strong>
            <span>{userRoleLabel}</span>
          </div>
          <form action={logoutUser}>
            <button type="submit" className="logoutBtn" title="Sair do sistema">
              <LogOut size={15} />
            </button>
          </form>
        </div>
      </div>
    </>
  );

  return (
    <>
      <div className="mobileBar">
        <Link href={homeHref}>
          <BrandMark subtitle={subtitle} />
        </Link>
        <button
          type="button"
          className="mobileMenuBtn"
          onClick={() => setDrawerOpen(true)}
          aria-label="Abrir menu"
        >
          <Menu size={17} />
          <span>Menu</span>
        </button>
      </div>

      {drawerOpen ? (
        <div
          className="mobileDrawerBackdrop"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="mobileDrawerContent"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sidebarHeader">
              <Link href={homeHref} onClick={() => setDrawerOpen(false)}>
                <BrandMark subtitle={subtitle} />
              </Link>
              <button
                type="button"
                className="logoutBtn"
                onClick={() => setDrawerOpen(false)}
                aria-label="Fechar menu"
              >
                <X size={16} />
              </button>
            </div>
            {navContent}
          </div>
        </div>
      ) : null}

      <div className="appShell">
        <aside className="sidebar">
          <div className="sidebarHeader">
            <Link href={homeHref}>
              <BrandMark subtitle={subtitle} />
            </Link>
          </div>
          {navContent}
        </aside>
        <main className="workspace">{children}</main>
      </div>
    </>
  );
}
