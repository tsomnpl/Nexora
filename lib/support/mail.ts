/**
 * Messagerie externe désactivée définitivement pour NEXORA.
 * Les tickets et alertes passent uniquement par les notifications PostgreSQL.
 */
export function isExternalMailEnabled(): false {
  return false;
}
