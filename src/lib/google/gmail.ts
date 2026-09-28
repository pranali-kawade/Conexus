import { google } from "googleapis";
import { getGoogleClient } from "@/lib/google/client";

// Sends one HTML email from the signed-in user's Gmail account. Returns Gmail's message id.
export async function sendEmail(userId: string, to: string, subject: string, html: string): Promise<string> {
  // Newlines in a header would let the text start a new header (header injection), so they are removed.
  const safeSubject = subject.replace(/[\r\n]+/g, " ");
  // Non-ASCII subjects must be encoded (RFC 2047): =?UTF-8?B?<base64>?=
  const encodedSubject = `=?UTF-8?B?${Buffer.from(safeSubject, "utf8").toString("base64")}?=`;

  // An RFC 2822 message: headers, a blank line, then the body.
  const message = [
    `To: ${to}`,
    `Subject: ${encodedSubject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/html; charset="UTF-8"',
    "",
    html,
  ].join("\r\n");

  const gmail = google.gmail({ version: "v1", auth: await getGoogleClient(userId) });
  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw: Buffer.from(message, "utf8").toString("base64url") }, // Gmail wants base64url
  });
  console.log(`[google] gmail.users.messages.send id=${res.data.id ?? "?"}`);
  return res.data.id ?? "";
}
