import type { Lang } from "../../../config";
import { INVITATION_SITE_ID } from "../../../config/invitation-site";
import { calendarFile, calendarFiles } from "../../../lib/event";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => calendarFiles.map((file) => ({ file }));

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const lang = (await params).file.replace(".ics", "") as Lang;
  return new Response(calendarFile(lang, INVITATION_SITE_ID), {
    headers: {
      // iPhone shows its own "Add to Calendar" sheet for this type.
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="wedding.ics"',
    },
  });
}
