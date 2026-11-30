import type { Metadata } from "next";
import Link from "next/link";
import { FilterBar } from "@/components/ui/forms/FilterBar";
import { TextField } from "@/components/ui/forms/TextField";
import { Select } from "@/components/ui/forms/Select";
import { formatCents } from "@/components/ui/lib/format";
import { AccessDenied } from "@/components/admin/AccessDenied";
import { LineIcon, type LineIconName } from "@/components/site/pages/LineIcon";
import { routes } from "@/config/site";
import { db } from "@/server/db/client";
import { adminActor } from "@/modules/admin/page-guard";
import { dashboard } from "@/modules/admin/insights";
import { param, type SearchParams } from "@/modules/admin/list";

export const metadata: Metadata = { title: "Tableau de bord" };

const fr = (d: string) => d.split("-").reverse().join("/");
const longDate = () => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).format(new Date());

function Kpi({ icon, label, value, hint, href, tone = "default" }: { icon: LineIconName; label: string; value: string; hint?: React.ReactNode; href?: string; tone?: "default" | "accent" | "alert" }) {
  const body = (
    <>
      <span className="adm-kpi__ico"><LineIcon name={icon} /></span>
      <span className="adm-kpi__label">{label}</span>
      <span className="adm-kpi__value">{value}</span>
      {hint ? <span className="adm-kpi__hint">{hint}</span> : null}
    </>
  );
  return href ? (
    <Link href={href} className={`adm-kpi adm-kpi--${tone} adm-kpi--link`}>{body}</Link>
  ) : (
    <div className={`adm-kpi adm-kpi--${tone}`}>{body}</div>
  );
}

export default async function AdminDashboard({ searchParams }: PageProps<"/admin">) {
  const actor = await adminActor("DASHBOARD_VIEW");
  if (!actor) return <AccessDenied />;
  const sp = (await searchParams) as SearchParams;
  const f = { parking: param(sp, "parking"), from: param(sp, "du"), to: param(sp, "au") };
  const [k, parkings] = await Promise.all([dashboard(actor, f), db().parking.findMany({ where: { archivedAt: null }, select: { slug: true, name: true }, orderBy: { name: "asc" } })]);
  const toHandle = k.pendingRequests + k.newContacts;
  const shortcuts: { icon: LineIconName; label: string; href: string }[] = [
    { icon: "calendar", label: "Réservations", href: `${routes.admin}/reservations` },
    { icon: "card", label: "Paiements", href: `${routes.admin}/paiements` },
    { icon: "mail", label: "Demandes de contact", href: `${routes.admin}/contacts` },
    { icon: "file", label: "Rapports", href: `${routes.admin}/rapports` },
  ];
  return (
    <div className="adm-dash">
      <header className="adm-hero">
        <div>
          <p className="adm-hero__date">{longDate()}</p>
          <h1 className="adm-hero__title">Tableau de bord</h1>
          <p className="adm-hero__hello">{`Bonjour ${actor.firstName}, voici l’activité du jour, calculée en direct.`}</p>
        </div>
        <nav className="adm-shortcuts" aria-label="Accès rapides">
          {shortcuts.map((s) => (
            <Link key={s.href} href={s.href}>
              <LineIcon name={s.icon} />
              {s.label}
            </Link>
          ))}
        </nav>
      </header>

      <section aria-labelledby="today-title">
        <h2 id="today-title" className="adm-section-title">Aujourd’hui</h2>
        <div className="adm-kpis">
          <Kpi icon="calendar" label="Arrivées prévues" value={String(k.arrivals)} hint="Réservations confirmées" />
          <Kpi icon="route" label="Départs prévus" value={String(k.departures)} />
          <Kpi icon="pin" label="Véhicules sur site" value={String(k.present)} />
          <Kpi
            icon="help"
            label="À traiter"
            value={String(toHandle)}
            tone={toHandle ? "alert" : "default"}
            hint={
              <>
                <Link href={`${routes.admin}/reservations`}>{`${k.pendingRequests} annulation(s)`}</Link>
                {" · "}
                <Link href={`${routes.admin}/contacts`}>{`${k.newContacts} contact(s)`}</Link>
              </>
            }
          />
        </div>
      </section>

      <section aria-labelledby="occupancy-title" className="adm-panel">
        <h2 id="occupancy-title" className="adm-section-title">Occupation actuelle</h2>
        {k.occupancy.length ? (
          <ul className="adm-occ">
            {k.occupancy.map((o) => {
              const rate = o.capacity ? Math.round((o.used / o.capacity) * 100) : 0;
              return (
                <li key={o.id}>
                  <div className="adm-occ__head">
                    <span>{o.label}</span>
                    <b>{o.capacity ? `${rate} %` : "—"}</b>
                  </div>
                  <div className="adm-occ__bar" role="meter" aria-label={`Occupation ${o.label}`} aria-valuemin={0} aria-valuemax={o.capacity} aria-valuenow={o.used} aria-valuetext={`${o.used} places sur ${o.capacity}`}>
                    <span style={{ width: `${Math.min(rate, 100)}%` }} className={rate >= 90 ? "is-high" : undefined} />
                  </div>
                  <span className="adm-occ__count">{`${o.used} / ${o.capacity} places occupées ou réservées maintenant`}</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="adm-empty">Aucun site ouvert à la réservation.</p>
        )}
      </section>

      <section aria-labelledby="period-title">
        <h2 id="period-title" className="adm-section-title">Période</h2>
        <FilterBar action={routes.admin} resetHref={routes.admin} label="Période et parking" submitLabel="Afficher">
          <Select label="Parking" name="parking" defaultValue={f.parking} placeholder="Tous" options={parkings.map((p) => ({ value: p.slug, label: p.name }))} />
          <TextField label="Du" name="du" type="date" defaultValue={k.period.from} />
          <TextField label="au" name="au" type="date" defaultValue={k.period.to} />
        </FilterBar>
        <div className="adm-kpis adm-kpis--3">
          <Kpi icon="card" tone="accent" label="Chiffre d’affaires encaissé" value={formatCents(k.revenue)} hint={`Paiements moins remboursements, du ${fr(k.period.from)} au ${fr(k.period.to)}`} />
          <Kpi icon="calendar" label="Réservations confirmées" value={String(k.confirmed)} hint={`${k.created} créée(s), ${k.cancelled} annulée(s)`} />
          <Kpi icon="star" label="Panier moyen" value={k.confirmed ? formatCents(k.averageCents) : "—"} hint={k.confirmed ? `${k.averageDays} jour(s) en moyenne` : "Aucune réservation confirmée"} />
        </div>
      </section>
    </div>
  );
}
