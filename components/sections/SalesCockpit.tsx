import { SectionLabel } from "@/components/ui/SectionLabel";
import { MagneticButton } from "@/components/ui/MagneticButton";
import { PortalPhoneMock } from "@/components/portal/bank/PortalPhoneMock";
import { Reveal } from "@/lib/reveal";

export function SalesCockpit() {
  return (
    <section className="relative bg-ink-2 py-28 lg:py-36">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionLabel>Für aktive Kunden</SectionLabel>

        <div className="mt-10 grid gap-14 lg:grid-cols-[1fr_1.1fr] lg:items-center lg:gap-16">
          <Reveal>
            <h2 className="text-balance font-display text-3xl font-semibold leading-tight text-ivory lg:text-5xl">
              Ihr Verkauf.
              <br />
              <span className="text-amber-soft">Jederzeit im Überblick.</span>
            </h2>
            <p className="mt-6 max-w-md text-balance text-lg text-ivory-dim">
              Im persönlichen Verkaufs-Cockpit sehen Sie in Echtzeit, wie viele Interessenten Ihr Inserat ansehen, wer sich Ihren 3D-Rundgang
              anschaut und wer eine Besichtigung wünscht, inklusive aller Dokumente an einem Ort.
            </p>
            <p className="mt-4 max-w-md text-balance text-ivory-dim">
              Volle Transparenz, ohne nachfragen zu müssen. Auf dem Handy so einfach wie Ihre Bank-App. Auch das Verkaufsmandat unterschreiben Sie dort online. Sie erhalten Ihren Zugang automatisch mit Start Ihres
              Verkaufsmandats.
            </p>

            <div className="mt-8">
              <MagneticButton href="/login">Zum Kundenlogin</MagneticButton>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="pt-8 lg:pt-0">
              <PortalPhoneMock />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
