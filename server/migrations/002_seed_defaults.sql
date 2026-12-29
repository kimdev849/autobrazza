-- Réglages par défaut et FAQ neutres (aucun véhicule de démonstration).
-- Le premier administrateur n'est PAS créé ici : il vient de ADMIN_EMAIL / ADMIN_PASSWORD.

INSERT INTO site_settings (key, value) VALUES
  ('site_name', 'Auto Brazza'),
  ('phone', '+242 06 781 14 62'),
  ('whatsapp', '242067811462'),
  ('email', ''),
  ('location', 'Brazzaville | Pointe-Noire'),
  ('tiktok', 'https://www.tiktok.com/@auto_brazza'),
  ('facebook', ''),
  ('instagram', ''),
  ('hero_title', 'Votre prochaine voiture vous attend peut-être ici.'),
  ('assistant_info', '')
ON CONFLICT (key) DO NOTHING;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM assistant_faq) THEN
    INSERT INTO assistant_faq (question, answer, sort_order, published) VALUES
      (
        'Comment contacter Auto Brazza ?',
        'Vous pouvez nous écrire sur WhatsApp ou nous appeler au +242 06 781 14 62. Le bouton WhatsApp présent sur chaque annonce prépare un message avec la référence du véhicule.',
        1,
        TRUE
      ),
      (
        'Les véhicules présentés sont-ils disponibles ?',
        'Seuls les véhicules dont le statut est « Disponible » sont publiés dans le catalogue. Un véhicule vendu ou réservé n''est plus proposé.',
        2,
        TRUE
      ),
      (
        'Puis-je demander plus de photos ou de détails ?',
        'Chaque annonce montre les photos réelles du véhicule. Pour demander des détails supplémentaires, contactez-nous sur WhatsApp en indiquant la référence du véhicule.',
        3,
        TRUE
      );
  END IF;
END
$$;
