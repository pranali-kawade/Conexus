import { google } from "googleapis";
import { getGoogleClient } from "@/lib/google/client";

// Creates an event in the user's primary Google Calendar. Times are ISO 8601 strings with a timezone,
// e.g. "2026-10-02T15:00:00+05:30". Attendees get Google's invitation email. Returns the event's link.
export async function createEvent(
  userId: string,
  summary: string,
  startISO: string,
  endISO: string,
  attendees: string[] = []
): Promise<string> {
  const calendar = google.calendar({ version: "v3", auth: await getGoogleClient(userId) });
  const res = await calendar.events.insert({
    calendarId: "primary",
    sendUpdates: attendees.length > 0 ? "all" : "none",
    requestBody: {
      summary,
      start: { dateTime: startISO },
      end: { dateTime: endISO },
      attendees: attendees.map((email) => ({ email })),
    },
  });
  console.log(`[google] calendar.events.insert id=${res.data.id ?? "?"} attendees=${attendees.length}`);
  return res.data.htmlLink ?? "";
}
