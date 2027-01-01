/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** 'true' → utilise le hash-routing (utile sans rewrite serveur) */
  readonly VITE_HASH_ROUTER?: string;
  /** Adresse publique du site (canonique, sitemap, partage) */
  readonly VITE_SITE_URL?: string;
}
