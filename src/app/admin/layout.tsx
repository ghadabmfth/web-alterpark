import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";
import type { Permission } from "@/generated/prisma/enums";
import { AppShell, type ShellNavGroup } from "@/components/ui/layout/AppShell";
import { LoadingRegion, Skeleton } from "@/components/ui/feedback/Skeleton";
import { UserMenu } from "@/components/site/AreaGates";
import { LineIcon, type LineIconName } from "@/components/site/pages/LineIcon";
import { ToastProvider } from "@/components/ui/feedback/Toast";
import { routes } from "@/config/site";
import { SYSTEM_ROLES } from "@/modules/auth/permissions";
import { can, requireStaff } from "@/server/auth/session";

export const metadata: Metadata = { title: { default: "Back-office", template: "%s | Back-office ALTERPARK" }, robots: { index: false, follow: false } };

const a = (p: string) => `${routes.admin}/${p}`;

/* Each entry is shown only to roles holding its permission (pages check again on their own). */
const NAV: { title?: string; items: { label: string; icon: LineIconName; href: string; permission: Permission }[] }[] = [
  { items: [{ label: "Tableau de bord", icon: "home", href: routes.admin, permission: "DASHBOARD_VIEW" }] },
  {
    title: "Activité",
    items: [
      { label: "Réservations", icon: "calendar", href: a("reservations"), permission: "RESERVATION_READ" },
      { label: "Paiements", icon: "card", href: a("paiements"), permission: "PAYMENT_READ" },
      { label: "Clients", icon: "users", href: a("clients"), permission: "CUSTOMER_READ" },
      { label: "Demandes de contact", icon: "mail", href: a("contacts"), permission: "CONTACT_READ" },
    ],
  },
  { title: "Parkings", items: [{ label: "Sites et offres", icon: "parking", href: a("parkings"), permission: "PARKING_READ" }, { label: "Tarifs", icon: "tag", href: a("tarifs"), permission: "PARKING_READ" }] },
  { title: "Pilotage", items: [{ label: "Rapports", icon: "chart", href: a("rapports"), permission: "REPORT_VIEW" }] },
  {
    title: "Administration",
    items: [
      { label: "Utilisateurs", icon: "user", href: a("utilisateurs"), permission: "ADMIN_USER_MANAGE" },
      { label: "Rôles et permissions", icon: "key", href: a("roles"), permission: "ROLE_MANAGE" },
      { label: "Paramètres", icon: "gear", href: a("parametres"), permission: "SETTINGS_MANAGE" },
      { label: "Journal d’audit", icon: "list", href: a("journal"), permission: "AUDIT_LOG_READ" },
    ],
  },
];

const shell = { context: "Back-office", navLabel: "Navigation du back-office", rootHref: routes.admin, homeHref: routes.admin };

/** Reads the session (customers get 404), then renders the shell with the member's menu. */
async function StaffShell({ children }: { children: ReactNode }) {
  const user = await requireStaff();
  const nav: ShellNavGroup[] = NAV.map((g) => ({ title: g.title, items: g.items.filter((i) => can(user, i.permission)).map(({ label, href, icon }) => ({ label, href, icon: <LineIcon name={icon} /> })) })).filter((g) => g.items.length);
  const role = SYSTEM_ROLES[user.roleKey as keyof typeof SYSTEM_ROLES]?.name ?? "Équipe";
  return (
    <AppShell {...shell} nav={nav} topbar={<UserMenu />} user={{ name: `${user.firstName} ${user.lastName}`.trim(), role }}>
      {children}
    </AppShell>
  );
}

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <ToastProvider>
      {/* Prerendered shell: no menu entries until the role is known (never shows a forbidden one). */}
      <Suspense
        fallback={
          <AppShell {...shell} nav={[]}>
            <LoadingRegion label="Chargement du back-office…">
              <Skeleton width="40%" />
              <Skeleton variant="block" />
            </LoadingRegion>
          </AppShell>
        }
      >
        <StaffShell>{children}</StaffShell>
      </Suspense>
    </ToastProvider>
  );
}
