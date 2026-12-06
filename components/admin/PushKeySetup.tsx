"use client";

import { useState, useTransition } from "react";
import { generatePushKeys } from "@/app/admin/actions";

/** Hilfe zum Einrichten der Push-Mitteilungen: Schlüssel erzeugen und in Vercel eintragen. */
export function PushKeySetup() {
  const [keys, setKeys] = useState<{ publicKey: string; privateKey: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div className="card-header">
        <div className="card-title">Push-Mitteilungen einrichten</div>
      </div>
      <div style={{ padding: "12px 16px", fontSize: 13, display: "grid", gap: 10 }}>
        <p>
          Damit Kunden im Portal «Mitteilungen aufs Handy» einschalten können, braucht es einmalig zwei Schlüssel. Erzeugen, dann in Vercel unter Settings →
          Environment Variables eintragen und neu deployen. Den privaten Schlüssel nirgends sonst speichern oder verschicken.
        </p>
        {!keys ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ justifySelf: "start" }}
            disabled={pending}
            onClick={() =>
              start(async () => {
                const res = await generatePushKeys();
                if (res.error || !res.publicKey || !res.privateKey) setError(res.error ?? "Fehlgeschlagen.");
                else setKeys({ publicKey: res.publicKey, privateKey: res.privateKey });
              })
            }
          >
            Schlüssel erzeugen
          </button>
        ) : (
          <dl style={{ display: "grid", gap: 8 }}>
            <dt className="detail-label">NEXT_PUBLIC_VAPID_PUBLIC_KEY</dt>
            <dd>
              <code style={{ wordBreak: "break-all" }}>{keys.publicKey}</code>
            </dd>
            <dt className="detail-label">VAPID_PRIVATE_KEY</dt>
            <dd>
              <code style={{ wordBreak: "break-all" }}>{keys.privateKey}</code>
            </dd>
          </dl>
        )}
        {error && <p style={{ color: "var(--red)" }}>{error}</p>}
      </div>
    </div>
  );
}
