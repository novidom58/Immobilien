"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { mfaBlock } from "@/lib/mfa";
import { START_AUFGABEN, START_KENNZAHLEN, type MasterplanItem } from "@/lib/masterplan";

// Masterplan bearbeiten: das ganze Team (Admin und Mitarbeitende). Die
// Datenbank prüft zusätzlich (RLS masterplan_staff_all).

async function team() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, error: "Supabase ist nicht eingerichtet." };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase: null, error: "Nicht angemeldet." };
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin" && profile?.role !== "mitarbeiter") return { supabase: null, error: "Keine Berechtigung." };
  const mfaFehler = await mfaBlock(supabase);
  if (mfaFehler) return { supabase: null, error: mfaFehler };
  return { supabase, error: null };
}

export async function seedMasterplan(): Promise<{ error: string | null }> {
  const { supabase, error } = await team();
  if (!supabase) return { error };
  const { count } = await supabase.from("masterplan").select("id", { count: "exact", head: true });
  if (count) return { error: "Der Masterplan hat schon Einträge." };
  const rows = [
    ...START_KENNZAHLEN.map((k, i) => ({ art: "kennzahl", phase: "Ziele", titel: k.titel, kennzahl: k.kennzahl, zielwert: k.zielwert, sort: i })),
    ...START_AUFGABEN.map((a, i) => ({ art: "aufgabe", phase: a.phase, titel: a.titel, details: a.details ?? null, faellig: a.faellig, sort: i })),
  ];
  const { error: insertError } = await supabase.from("masterplan").insert(rows);
  if (insertError) return { error: `Konnte nicht anlegen: ${insertError.message}` };
  revalidatePath("/admin/masterplan");
  return { error: null };
}

type Felder = Partial<Pick<MasterplanItem, "phase" | "titel" | "details" | "verantwortlich" | "faellig" | "status" | "fortschritt" | "zielwert" | "sort">>;

function sauber(f: Felder) {
  const out: Record<string, unknown> = {};
  if (f.phase !== undefined) out.phase = String(f.phase).slice(0, 80);
  if (f.titel !== undefined) out.titel = String(f.titel).trim().slice(0, 200);
  if (f.details !== undefined) out.details = f.details ? String(f.details).slice(0, 1000) : null;
  if (f.verantwortlich !== undefined) out.verantwortlich = f.verantwortlich ? String(f.verantwortlich).slice(0, 80) : null;
  if (f.faellig !== undefined) out.faellig = f.faellig && /^\d{4}-\d{2}-\d{2}$/.test(f.faellig) ? f.faellig : null;
  if (f.status !== undefined && ["offen", "laeuft", "erledigt"].includes(f.status)) out.status = f.status;
  if (f.fortschritt !== undefined) out.fortschritt = Math.max(0, Math.min(100, Math.round(Number(f.fortschritt) || 0)));
  if (f.zielwert !== undefined) out.zielwert = f.zielwert === null ? null : Math.max(0, Math.round(Number(f.zielwert) || 0));
  if (f.sort !== undefined) out.sort = Math.round(Number(f.sort) || 0);
  return out;
}

export async function saveMasterplanItem(id: string | null, felder: Felder): Promise<{ error: string | null; item?: MasterplanItem }> {
  const { supabase, error } = await team();
  if (!supabase) return { error };
  const daten = sauber(felder);
  // Erledigt heisst 100 %, 100 % heisst erledigt
  if (daten.status === "erledigt") daten.fortschritt = 100;
  else if (daten.fortschritt === 100 && daten.status === undefined) daten.status = "erledigt";
  if (id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "Ungültig." };
    const { data, error: e } = await supabase
      .from("masterplan")
      .update({ ...daten, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select("*")
      .single();
    if (e) return { error: e.message };
    revalidatePath("/admin/masterplan");
    return { error: null, item: data as MasterplanItem };
  }
  if (!daten.titel) return { error: "Bitte einen Titel eingeben." };
  const { data, error: e } = await supabase.from("masterplan").insert({ art: "aufgabe", ...daten }).select("*").single();
  if (e) return { error: e.message };
  revalidatePath("/admin/masterplan");
  return { error: null, item: data as MasterplanItem };
}

export async function deleteMasterplanItem(id: string): Promise<{ error: string | null }> {
  const { supabase, error } = await team();
  if (!supabase) return { error };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { error: "Ungültig." };
  const { error: e } = await supabase.from("masterplan").delete().eq("id", id);
  if (e) return { error: e.message };
  revalidatePath("/admin/masterplan");
  return { error: null };
}
