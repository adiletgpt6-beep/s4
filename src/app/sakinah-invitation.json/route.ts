import { INVITATION_ADMIN_ENDPOINT, INVITATION_SITE_ID } from "../../config/invitation-site";

export const dynamic = "force-static";

/**
 * Публичная метаинформация интеграции для кнопки «Проверить подключение»
 * в кабинете владельца. Содержит только ID сайта и адрес приёма данных —
 * без кодов, ответов гостей и секретов.
 */
export function GET() {
  return Response.json({
    format: "sakinah-invitation/1",
    siteId: INVITATION_SITE_ID,
    adminEndpoint: INVITATION_ADMIN_ENDPOINT,
  });
}
