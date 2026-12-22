/**
 * Подключение приглашения к общей клиентской админке Sakinah.
 *
 * INVITATION_SITE_ID — постоянный ID сайта из кабинета владельца.
 * Это НЕ код клиента: код из шести цифр в проект не пишется.
 *
 * Шаблон S4 использует ID "s4". В копии замените значение на ID новой
 * карточки, иначе копия не будет принимать ответы гостей.
 */
export const INVITATION_SITE_ID: string = "s4";

/** Рабочий адрес приёма ответов и статистики общей клиентской админки. */
export const INVITATION_ADMIN_ENDPOINT = "https://priglasitelnuiadmin.vercel.app/api/invitation";

/** Исходный сайт шаблона. Его ID не должен использоваться копиями. */
export const TEMPLATE_SOURCE = { siteId: "s4", origin: "https://sakinah-s4.vercel.app" } as const;
export const TEMPLATE_ORIGINS: readonly string[] = [TEMPLATE_SOURCE.origin];

export const SITE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
