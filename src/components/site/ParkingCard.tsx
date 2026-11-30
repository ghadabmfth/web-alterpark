import Image from "next/image";
import { Button } from "@/components/ui/actions/Button";
import { assets, type BrandImage } from "@/components/ui/lib/assets";
import { formatCents } from "@/components/ui/lib/format";
import { LineIcon } from "@/components/site/pages/LineIcon";
import { routes } from "@/config/site";
import { isBookable } from "@/modules/parkings/queries";
import type { ParkingSummary } from "@/modules/parkings/types";

/* Photo per site (only brand photos we own; sites without their own photo reuse a generic one). */
const PHOTOS: Record<string, BrandImage> = {
  nantes: assets.ombrieresPhoto,
  marseille: assets.heroPhoto,
  "paris-roissy": assets.servicesHeroPhoto,
};

/** Site card of the « Nos parkings » page: photo, airport code, status, formulas, actions. */
export function ParkingCard({ parking, headingLevel: H = "h3" }: { parking: ParkingSummary; headingLevel?: "h2" | "h3" }) {
  const bookable = isBookable(parking);
  const photo = PHOTOS[parking.slug] ?? assets.heroPhoto;
  const from = parking.offers.map((o) => o.fromCents).filter((c): c is number => typeof c === "number");
  return (
    <article className="pk-card">
      <div className="pk-card__media">
        <Image src={photo.src} width={photo.width} height={photo.height} alt="" sizes="(min-width: 1024px) 33vw, 100vw" />
        <span className="pk-card__code" aria-hidden>{parking.airportCode}</span>
        {bookable ? <span className="pk-card__status">Réservable en ligne</span> : null}
      </div>
      <div className="pk-card__body">
        <p className="pk-card__airport">
          <LineIcon name="pin" />
          {parking.airportName}
        </p>
        <H className="pk-card__title">{parking.name}</H>
        <p className="pk-card__text">{parking.description}</p>
        {parking.offers.length ? (
          <ul className="pk-card__offers" aria-label="Formules">
            {parking.offers.map((o) => (
              <li key={o.code} className={o.highlighted ? "is-highlighted" : undefined}>
                <b>{o.shortName}</b>
                <span>{o.tagline}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {from.length ? <p className="pk-card__price">{`À partir de ${formatCents(Math.min(...from))}`}</p> : null}
      </div>
      <div className="pk-card__actions">
        {bookable ? (
          <Button href={`${routes.booking}?parking=${parking.slug}`} size="sm">Réserver</Button>
        ) : null}
        <Button href={routes.parking(parking.slug)} size="sm" variant={bookable ? "secondary" : "primary"}>Voir le parking</Button>
        <a className="pk-card__link" href={`${routes.access}/${parking.slug}`}>
          <LineIcon name="map" />
          Plan d’accès
        </a>
      </div>
    </article>
  );
}
