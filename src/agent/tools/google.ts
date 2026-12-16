import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { createEvent } from "@/lib/google/calendar";
import { getUserId } from "@/lib/google/client";
import { sendEmail } from "@/lib/google/gmail";
import { approveGoogleWrite } from "@/lib/google/writeApproval";
import { createSpreadsheet, insertRow, readRows } from "@/lib/google/sheets";

const MAX_ROWS_RETURNED = 100;

const WRITE_DECLINED = "The write was not approved. No change was made.";
const AUTH_EXPIRED = "Google access expired — ask the user to sign in again.";

// True for errors that mean our Google credentials no longer work: HTTP 401, a revoked/expired refresh
// token ("invalid_grant"), or no refresh token stored at all.
function isGoogleAuthError(error: unknown): boolean {
  const e = error as { code?: unknown; status?: unknown; response?: { status?: unknown }; message?: unknown };
  const message = typeof e?.message === "string" ? e.message : "";
  return (
    e?.code === 401 ||
    e?.status === 401 ||
    e?.response?.status === 401 ||
    message.includes("invalid_grant") ||
    message.includes("No Google refresh token")
  );
}

// Tool errors are returned as text (not thrown) so the agent can read them and react. Expired Google access
// becomes one clear sentence the agent can pass on to the user.
function errorText(error: unknown): string {
  if (isGoogleAuthError(error)) {
    console.warn("[google] auth error:", error);
    return AUTH_EXPIRED;
  }
  return `Error: ${error instanceof Error ? error.message : String(error)}`;
}

export const sendEmailTool = tool(
  async ({ to, subject, html }, config) => {
    try {
      if (!await approveGoogleWrite(config, {
        action: "Send email",
        details: { To: to, Subject: subject, "Body (HTML)": html },
      })) return WRITE_DECLINED;
      const id = await sendEmail(getUserId(config), to, subject, html);
      return `Email sent to ${to} (message id ${id}).`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "send_email",
    description: "Send an email from the user's Gmail account. The body is HTML.",
    schema: z.object({
      to: z.email().describe("Recipient email address"),
      subject: z.string().max(200).describe("Subject line"),
      html: z.string().describe("Email body as simple HTML, e.g. <p>Hello</p>"),
    }),
  }
);

export const createEventTool = tool(
  async ({ summary, startISO, endISO, attendees }, config) => {
    try {
      if (!await approveGoogleWrite(config, {
        action: "Create calendar event",
        details: { Calendar: "Your primary calendar", Title: summary, Start: startISO, End: endISO, Guests: attendees ?? [] },
      })) return WRITE_DECLINED;
      const link = await createEvent(getUserId(config), summary, startISO, endISO, attendees);
      return `Created "${summary}" from ${startISO} to ${endISO}. ${link}`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "create_event",
    description:
      "Create an event in the user's Google Calendar. startISO and endISO MUST be ISO 8601 date-times with a " +
      "timezone offset, e.g. 2026-10-02T15:00:00+05:30. Attendees receive an invitation.",
    schema: z
      .object({
        summary: z.string().describe("Event title"),
        startISO: z.iso.datetime({ offset: true }).describe("Start, ISO 8601, e.g. 2026-10-02T15:00:00+05:30"),
        endISO: z.iso.datetime({ offset: true }).describe("End, ISO 8601, e.g. 2026-10-02T16:00:00+05:30"),
        attendees: z.array(z.email()).optional().describe("Guest email addresses"),
      })
      .refine((e) => new Date(e.endISO) > new Date(e.startISO), { message: "endISO must be after startISO" }),
  }
);

export const sheetCreateTool = tool(
  async ({ title, tabName, rows }, config) => {
    try {
      if (!await approveGoogleWrite(config, {
        action: "Create spreadsheet",
        details: { Title: title, Tab: tabName, Rows: rows.map((row) => JSON.stringify(row)) },
      })) return WRITE_DECLINED;
      const { id, url } = await createSpreadsheet(getUserId(config), title, tabName, rows);
      return `Created "${title}" with tab "${tabName}". Spreadsheet ID: ${id}. Open it at ${url}`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "sheet_create",
    description:
      "Create a new Google spreadsheet in the user's account after approval. Include headers and all initial rows in one call. " +
      "Returns the spreadsheet ID and URL. Does not require an existing spreadsheet. Use only once per requested spreadsheet.",
    schema: z.object({
      title: z.string().trim().min(1).max(100).describe("Name of the new spreadsheet"),
      tabName: z.string().trim().min(1).max(100).describe("Name of the first tab"),
      rows: z.array(z.array(z.union([z.string(), z.number()])).min(1).max(50)).min(1).max(100)
        .describe("Initial rows, including column headers. Pass numeric amounts as numbers."),
    }),
  }
);

export const sheetInsertRowTool = tool(
  async ({ spreadsheetId, sheetName, values }, config) => {
    try {
      if (!await approveGoogleWrite(config, {
        action: "Append spreadsheet row",
        details: { "Spreadsheet ID": spreadsheetId, Tab: sheetName, Cells: values },
      })) return WRITE_DECLINED;
      const range = await insertRow(getUserId(config), spreadsheetId, sheetName, values);
      return `Added a row to ${sheetName} (${range}).`;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "sheet_insert_row",
    description: "Append one row to a Google Sheet (after the last row with data).",
    schema: z.object({
      spreadsheetId: z.string().describe("The id in the sheet's URL: docs.google.com/spreadsheets/d/<id>/edit"),
      sheetName: z.string().describe("Tab name, e.g. Sheet1"),
      values: z.array(z.string()).describe("Cell values from left to right, e.g. [\"2026-09-28\", \"Invoice 12\", \"450\"]"),
    }),
  }
);

export const sheetReadRowsTool = tool(
  async ({ spreadsheetId, range }, config) => {
    try {
      const rows = await readRows(getUserId(config), spreadsheetId, range);
      if (rows.length === 0) return "The range is empty.";
      const shown = rows.slice(0, MAX_ROWS_RETURNED).map((row) => row.join(" | ")).join("\n");
      return rows.length > MAX_ROWS_RETURNED ? `${shown}\n[showing ${MAX_ROWS_RETURNED} of ${rows.length} rows]` : shown;
    } catch (error) {
      return errorText(error);
    }
  },
  {
    name: "sheet_read_rows",
    description: "Read rows from a Google Sheet. Returns one line per row, cells separated by |.",
    schema: z.object({
      spreadsheetId: z.string().describe("The id in the sheet's URL: docs.google.com/spreadsheets/d/<id>/edit"),
      range: z.string().describe("A1 range, e.g. Sheet1!A1:D50"),
    }),
  }
);
