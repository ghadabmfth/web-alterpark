import Image from "next/image";
import { Hero } from "@/components/ui/patterns/Hero";
import { Button } from "@/components/ui/actions/Button";
import { accentTitle } from "@/components/ui/lib/accent-title";
import { AccessMap } from "@/components/site/pages/AccessMap";
import { CopyButton } from "@/components/site/pages/CopyButton";
import { LineIcon } from "@/components/site/pages/LineIcon";
import { CompassIcon, RouteIcon } from "@/components/site/pages/PageIcons";
import { GoogleReviews, WhyAlterpark } from "@/components/site/pages/ClosingBlocks";
import { routes, telHref } from "@/config/site";
import { ACCESS_SITES, type AccessSite } from "@/content/access-sites";
import { distanceMetres, formatDistance } from "@/content/pages-content";

/** Legend entries for what the map actually shows. */
function legendFor(site: AccessSite) {
  const m = site.map;
  const walk = site.routes.every((r) => r.mode === "walk");
  return [
    m.roundabouts.length ? { key: "rb", label: "Rond-point" } : null,
    { key: "route", label: walk ? "Trajet à pied" : "Itinéraire conseillé" },
    m.places.length ? { key: "pin", label: "Point de repère" } : null,
    m.motorways.length ? { key: "exit", label: "Sortie / échangeur" } : null,
    m.meeting ? { key: "meet", label: "Point de rencontre" } : null,
    m.areas?.some((a) => a.tone === "parking" || a.tone === "parking-alt") ? { key: "park", label: "Parkings de l’aéroport" } : null,
  ].filter((l): l is { key: string; label: string } => l !== null);
}

/* « Plan accès » of one site: switcher, address card, map or meeting point, itineraries, tips. */
export function AccessPage({ site }: { site: AccessSite }) {
  const dest = encodeURIComponent(site.destination);
  const directions = (origin?: string) =>
    `https://www.google.com/maps/dir/?api=1${origin ? `&origin=${encodeURIComponent(origin)}` : ""}&destination=${dest}&travelmode=driving`;
  return (
    <>
      <Hero id="access-title" typing={false} image={site.heroImage} title={site.title} intro={site.intro}>
        <Button href={routes.booking}>Réservez maintenant</Button>
      </Hero>
      <div className="ap-page">
        <nav className="page-wrap access-sites" aria-label="Choisir un parking">
          {ACCESS_SITES.map((s) => (
            <a key={s.slug} href={`${routes.access}/${s.slug}`} aria-current={s.slug === site.slug ? "page" : undefined}>
              <LineIcon name="pin" />
              {s.label}
            </a>
          ))}
        </nav>

        <section className="page-wrap access-card" aria-labelledby="address-title">
          <div className="access-card__dest">
            {site.photo ? (
              <Image className="access-card__photo" src={site.photo.image.src} width={site.photo.image.width} height={site.photo.image.height} alt={site.photo.alt} sizes="(min-width: 1024px) 40vw, 100vw" />
            ) : null}
            <p className="access-card__eyebrow">Votre destination</p>
            <div className="access-card__head">
              <span className="access-card__pin" aria-hidden><LineIcon name="pin" /></span>
              <div>
                <h2 id="address-title" className="access-card__name">{site.name}</h2>
                <p className="access-card__address">
                  {site.addressLines.map((l) => (
                    <span key={l} className="block">{l}</span>
                  ))}
                </p>
              </div>
            </div>
            <div className="access-card__gps">
              <span className="access-card__gps-label">Destination GPS</span>
              <span className="access-card__gps-value">{site.destination}</span>
              <CopyButton text={site.destination} label="Copier" done="Copiée" className="access-card__copy" />
            </div>
            {site.hours ? (
              <ul className="access-card__chips" aria-label="Informations pratiques">
                <li>
                  <LineIcon name="clock" />
                  {`Accueil ${site.hours}`}
                </li>
              </ul>
            ) : null}
          </div>
          <ul className="access-card__actions" aria-label="Ouvrir l’itinéraire">
            <li>
              <a className="access-tile access-tile--primary" href={directions()}>
                <span className="access-tile__ico"><LineIcon name="route" /></span>
                <span className="access-tile__text">
                  <b>Itinéraire Google Maps</b>
                  <span>Depuis votre position actuelle</span>
                </span>
                <LineIcon name="arrow" className="access-tile__arrow" />
              </a>
            </li>
            <li>
              <a className="access-tile" href={`https://waze.com/ul?q=${dest}&navigate=yes`}>
                <span className="access-tile__ico"><LineIcon name="map" /></span>
                <span className="access-tile__text">
                  <b>Ouvrir dans Waze</b>
                  <span>Navigation guidée sur votre téléphone</span>
                </span>
                <LineIcon name="arrow" className="access-tile__arrow" />
              </a>
            </li>
            {site.phone ? (
              <li>
                <a className="access-tile" href={telHref(site.phone)}>
                  <span className="access-tile__ico"><LineIcon name="phone" /></span>
                  <span className="access-tile__text">
                    <b>Appeler l’accueil</b>
                    <span>{site.phone}</span>
                  </span>
                  <LineIcon name="arrow" className="access-tile__arrow" />
                </a>
              </li>
            ) : null}
          </ul>
        </section>

        {site.map ? (
          <section className="page-wrap access-mapwrap" aria-labelledby="map-title">
            <div className="access-mapwrap__head">
              <h2 id="map-title" className="h2 ap-h2">{accentTitle("Le plan d’accès")}</h2>
              {site.routes.length ? (
                <nav className="access-jump" aria-label="Choisir un itinéraire">
                  {site.routes.map((r) => (
                    <a key={r.id} href={`#${r.id}`}>
                      <CompassIcon letter={r.compass} />
                      {r.jump ?? (r.compass === "S" ? "Depuis le sud" : "Depuis le nord")}
                    </a>
                  ))}
                </nav>
              ) : null}
            </div>
            <div className="access-mapcard">
              <AccessMap map={site.map} />
              <p className="access-mapcard__hint">Plan schématique, non à l’échelle. Sur mobile, faites glisser le plan horizontalement.</p>
              <ul className="amap-legend" aria-label="Légende du plan">
                {legendFor(site).map((l) => (
                  <li key={l.key}>
                    <span className={`amap-legend__key amap-legend__key--${l.key}`} aria-hidden />
                    {l.label}
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ) : null}

        {site.routes.length ? (
          <section className="page-wrap access-routes" aria-label="Itinéraires">
            {site.routes.map((r) => {
              const total = r.steps.reduce((n, s) => n + distanceMetres(s.distance), 0);
              const summary = r.mode === "walk" ? `${r.steps.length} étapes · à pied, à quelques pas des arrivées` : `${r.steps.length} étapes · environ ${formatDistance(total)} depuis la sortie`;
              return (
                <div key={r.id} id={r.id} className="access-route">
                  <div className="access-route__head">
                    <CompassIcon letter={r.compass} className="access-route__compass" />
                    <div>
                      <h2 className="h2 ap-h2">{accentTitle(r.title)}</h2>
                      <p className="access-route__exit">{r.exit}</p>
                    </div>
                  </div>
                  <p className="access-route__total">
                    <LineIcon name="route" />
                    {summary}
                  </p>
                  <ol className="access-steps">
                    {r.steps.map((s, i) => (
                      <li key={i}>
                        <span className="access-steps__marker" aria-hidden>
                          <RouteIcon name={s.icon} />
                        </span>
                        <div className="access-steps__body">
                          <h3>
                            <span className="ap-sr">{`Étape ${i + 1} : `}</span>
                            {s.title}
                          </h3>
                          <p>{s.text}</p>
                          {s.distance ? (
                            <span className="access-steps__dist">
                              <span className="ap-sr">Distance : </span>
                              {s.distance}
                            </span>
                          ) : null}
                        </div>
                      </li>
                    ))}
                  </ol>
                  {r.origin ? (
                    <div>
                      <Button href={directions(r.origin)}>Ouvrir cet itinéraire</Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>
        ) : null}

        {site.tips.length ? (
          <section className="page-wrap access-tips" aria-labelledby="tips-title">
            <h2 id="tips-title" className="h3 ap-h3">Bon à savoir à votre arrivée</h2>
            <ul>
              {site.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </section>
        ) : null}

        <WhyAlterpark />
        <GoogleReviews />
      </div>
    </>
  );
}
