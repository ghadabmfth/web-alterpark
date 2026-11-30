import Image from "next/image";
import Link from "next/link";
import { accentTitle } from "@/components/ui/lib/accent-title";
import { assets } from "@/components/ui/lib/assets";
import { ParkingCard } from "@/components/site/ParkingCard";
import { LineIcon, type LineIconName } from "@/components/site/pages/LineIcon";
import { GoogleReviews, WhyAlterpark } from "@/components/site/pages/ClosingBlocks";
import { pageMetadata } from "@/components/seo/metadata";
import { routes } from "@/config/site";
import { listParkings } from "@/modules/parkings/queries";

export const metadata = pageMetadata({
  title: "Nos parkings aéroport",
  description: "Parkings ALTERPARK à proximité des aéroports de Nantes, Marseille et Paris-Roissy : navette, sécurité, réservation en ligne.",
  path: routes.parkings,
});

/* Only approved rules (ADR-023, cancellation policy) — nothing site-specific here. */
const PERKS: { icon: LineIconName; text: string }[] = [
  { icon: "map", text: "3 aéroports : Nantes, Marseille, Paris-Roissy" },
  { icon: "card", text: "Paiement en ligne ou sur place" },
  { icon: "calendar", text: "Annulation gratuite jusqu’à 24 h avant" },
];

export default async function ParkingsPage() {
  const parkings = await listParkings();
  return (
    <>
      <section className="ap-root acc-band pk-band" aria-labelledby="parkings-title">
        <div className="acc-band__bg" aria-hidden>
          <Image src={assets.heroPhoto.src} width={assets.heroPhoto.width} height={assets.heroPhoto.height} alt="" sizes="100vw" quality={50} preload />
        </div>
        <div className="page-wrap auth-band__inner">
          <nav aria-label="Fil d’Ariane" className="pk-crumbs">
            <Link href="/">Accueil</Link>
            <span aria-hidden>›</span>
            <span aria-current="page">Nos parkings</span>
          </nav>
          <h1 id="parkings-title" className="display ap-display">{accentTitle("Nos parkings aéroport !")}</h1>
          <p className="auth-band__intro">Choisissez votre aéroport pour découvrir le parking, ses formules et réserver votre place.</p>
          <ul className="auth-perks">
            {PERKS.map((p) => (
              <li key={p.text}>
                <LineIcon name={p.icon} />
                {p.text}
              </li>
            ))}
          </ul>
        </div>
      </section>
      <div className="ap-page">
        <section className="page-wrap pk-grid" aria-label="Nos parkings">
          {parkings.map((p) => (
            <ParkingCard key={p.slug} parking={p} headingLevel="h2" />
          ))}
        </section>
        <WhyAlterpark />
        <GoogleReviews />
      </div>
    </>
  );
}
