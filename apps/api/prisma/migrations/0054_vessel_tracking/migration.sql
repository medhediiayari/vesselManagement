-- SUPER_ADMIN dispose implicitement de tout le registre. Aucun autre rôle par défaut.
INSERT INTO "permissions" ("key", "module", "label", "is_sensitive")
VALUES ('vessels.track', 'fleet', 'Consulter le suivi et les positions des navires', true)
ON CONFLICT ("key") DO NOTHING;
