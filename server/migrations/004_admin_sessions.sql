-- Version de session administrateur : incrémentée à la déconnexion ou au changement de mot de passe.
-- Les jetons qui ne portent pas la version courante sont refusés par le backend.
ALTER TABLE admin_users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;
