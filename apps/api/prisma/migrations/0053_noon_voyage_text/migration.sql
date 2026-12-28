-- Noon Reports : le voyage est saisi librement dans le rapport (plus de fiche Voyage préalable) et la
-- base de consommation (since last report / daily 24 h) n'est plus demandée. Les valeurs déjà
-- enregistrées sont conservées ; voyage_id reste renseigné sur les rapports antérieurs.
ALTER TABLE "noon_reports" ADD COLUMN "voyage_ref" VARCHAR(200);

UPDATE "noon_reports" n
SET "voyage_ref" = v."reference"
FROM "voyages" v
WHERE v."id" = n."voyage_id";

ALTER TABLE "noon_reports" ALTER COLUMN "voyage_id" DROP NOT NULL;
ALTER TABLE "noon_reports" ALTER COLUMN "consumption_basis" DROP DEFAULT;
ALTER TABLE "noon_reports" ALTER COLUMN "consumption_basis" DROP NOT NULL;

-- Unicité d'un rapport : par navire (elle portait sur le voyage)
DROP INDEX "noon_reports_voyage_id_report_type_report_date_utc_key";
CREATE UNIQUE INDEX "noon_reports_vessel_id_report_type_report_date_utc_key" ON "noon_reports"("vessel_id", "report_type", "report_date_utc");
