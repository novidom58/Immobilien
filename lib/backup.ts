// Was zu einem Backup gehört: alle Tabellen aus supabase/schema.sql und die
// Speicher mit Dokumenten und Fotos. Neue Tabellen hier ergänzen.

export const BACKUP_TABLES = [
  "profiles",
  "listings",
  "listing_photos",
  "user_documents",
  "listing_documents",
  "listing_activity",
  "leads",
  "lead_activity",
  "newsletter_subscribers",
  "berater",
  "customers",
  "customer_activity",
  "termine",
  "email_templates",
  "customer_plans",
  "listing_alerts",
  "viewing_feedback",
  "zinssaetze",
  "listing_deals",
  "customer_policies",
  "staff_ertraege",
  "mandate",
  "push_subscriptions",
  "kaufangebote",
  "preisvorschlaege",
  "nachrichten",
  "masterplan",
] as const;

export const BACKUP_BUCKETS = ["kunden-dokumente", "listing-dokumente", "listing-photos"] as const;
