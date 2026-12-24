import {
  INVITATION_ADMIN_ENDPOINT,
  INVITATION_SITE_ID,
  SITE_ID_PATTERN,
  TEMPLATE_ORIGINS,
  TEMPLATE_SOURCE,
} from "../config/invitation-site";

const invitationId = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

let visitId: string | undefined;
let reported = false;

/**
 * Причина, по которой приглашение не подключено к админке, или null.
 * Копия шаблона с пустым ID или с ID исходного S4 ничего не отправляет:
 * ID шаблона никогда не используется как запасной.
 */
export function invitationConnectionProblem(): string | null {
  const id = INVITATION_SITE_ID.trim();
  if (!id) return "Не указан ID сайта (src/config/invitation-site.ts).";
  if (!SITE_ID_PATTERN.test(id)) return "ID сайта указан с ошибкой (src/config/invitation-site.ts).";
  if (typeof window !== "undefined" && id === TEMPLATE_SOURCE.siteId &&
      !TEMPLATE_ORIGINS.includes(window.location.origin) &&
      !/^(localhost|127\.0\.0\.1)$/.test(window.location.hostname)) {
    return "Копия использует ID исходного S4. Укажите ID новой карточки.";
  }
  return null;
}

function endpoint() {
  const problem = invitationConnectionProblem();
  if (problem) {
    if (!reported) console.error(`Приглашение не подключено к админке: ${problem}`);
    reported = true;
    return null;
  }
  return `${INVITATION_ADMIN_ENDPOINT}?site=${encodeURIComponent(INVITATION_SITE_ID.trim())}`;
}

/**
 * Один отказ ещё ничего не значит: связь пропала на секунду, база просыпается или Vercel проверяет
 * адрес гостя. Запрос повторяется сам. Для ответа гостя это безопасно: админка хранит один ответ
 * на приглашение или на визит.
 */
const PAUSES = [900, 2600, 6500];
const temporary = (status: number) => [403, 408, 425, 429].includes(status) || status >= 500;

async function ask(url: string, init: RequestInit = {}, pauses = PAUSES): Promise<Response> {
  for (let n = 0; ; n++) {
    const last = n >= pauses.length;
    try {
      const response = await fetch(url, { referrerPolicy: "no-referrer", ...init });
      if (last || !temporary(response.status)) return response;
    } catch (error) {
      if (last || init.signal?.aborted) throw error;
    }
    await new Promise((next) => setTimeout(next, pauses[n]));
  }
}

export async function readInvitationSettings(signal: AbortSignal): Promise<{ languages?: unknown; invitationText?: Record<string, unknown> } | null> {
  const url = endpoint();
  if (!url) return null;
  const response = await ask(url, { signal });
  if (!response.ok) return null;
  return response.json();
}

export function readInvitationId() {
  const id = new URLSearchParams(window.location.search).get("invitation");
  return id && invitationId.test(id) ? id : null;
}

export type InvitationReply = { attend: "yes" | "no"; people: number; note?: string };

export type PersonalInvitation = {
  name: string;
  reply: InvitationReply | null;
};

export async function readPersonalInvitation(signal?: AbortSignal): Promise<PersonalInvitation | null> {
  if (!new URLSearchParams(window.location.search).has("invitation")) return null;
  const id = readInvitationId();
  const url = endpoint();
  if (!id || !url) throw new Error("Invalid personal invitation");
  const response = await ask(`${url}&invitation=${encodeURIComponent(id)}`, { signal, cache: "no-store" });
  if (!response.ok) throw new Error("Personal invitation could not be loaded");
  return response.json();
}

function sendInvitationEvent(url: string, body: object, pauses?: number[]) {
  return ask(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, pauses);
}

export function trackInvitation(event: "view" | "open") {
  const url = endpoint();
  if (!url) return;
  const invitation = readInvitationId();
  if (!invitation && new URLSearchParams(window.location.search).has("invitation")) return;
  visitId ??= crypto.randomUUID();
  void sendInvitationEvent(url, { event, visitId, invitation }, []).catch(() => {});
}

export class InvitationNotConnectedError extends Error {}

export async function submitInvitationReply(
  attend: "yes" | "no",
  people: number | null,
  name: string,
  note: string,
  edit: boolean,
) {
  const url = endpoint();
  if (!url) throw new InvitationNotConnectedError(invitationConnectionProblem() ?? "");
  const invitation = readInvitationId();
  if (!invitation && new URLSearchParams(window.location.search).has("invitation")) {
    throw new Error("Invalid invitation");
  }

  visitId ??= crypto.randomUUID();
  const response = await sendInvitationEvent(url, {
    event: "reply",
    invitation,
    attend,
    people,
    note: note.trim(),
    ...(invitation === null ? { visitId, name: name.trim() } : { edit }),
  }, [1200, 3500]);
  if (response.status === 409 && invitation && !edit) {
    const existing = await readPersonalInvitation();
    if (existing?.reply) return existing.reply;
  }
  if (response.status !== 204) throw new Error("Invitation reply was not saved");
  return { attend, people: people ?? 1, note: note.trim() };
}
