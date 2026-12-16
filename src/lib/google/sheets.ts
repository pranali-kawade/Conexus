import { google } from "googleapis";
import { getGoogleClient } from "@/lib/google/client";

// Google Sheets service: one API call per function.

// "Sheet 1" → "'Sheet 1'!A1" (sheet names with spaces or quotes must be quoted in A1 notation).
function sheetRange(sheetName: string): string {
  return `'${sheetName.replace(/'/g, "''")}'!A1`;
}

// Include the initial cells in the create request so they are saved with the new spreadsheet.
export async function createSpreadsheet(
  userId: string,
  title: string,
  tabName: string,
  rows: (string | number)[][],
) {
  const sheets = google.sheets({ version: "v4", auth: await getGoogleClient(userId) });
  const { data } = await sheets.spreadsheets.create({
    fields: "spreadsheetId,spreadsheetUrl",
    requestBody: {
      properties: { title },
      sheets: [{
        properties: { title: tabName },
        data: [{
          rowData: rows.map((row) => ({
            values: row.map((cell) => ({
              userEnteredValue: typeof cell === "number" ? { numberValue: cell } : { stringValue: cell },
            })),
          })),
        }],
      }],
    },
  }, { retry: false });
  if (!data.spreadsheetId || !data.spreadsheetUrl) {
    throw new Error("Google did not return a spreadsheet ID and URL. Check Google Sheets before trying again.");
  }
  return { id: data.spreadsheetId, url: data.spreadsheetUrl };
}

// Appends one row after the last row that has data. Returns the range that was written, e.g. "Sheet1!A5:C5".
export async function insertRow(userId: string, spreadsheetId: string, sheetName: string, values: string[]) {
  const sheets = google.sheets({ version: "v4", auth: await getGoogleClient(userId) });
  const res = await sheets.spreadsheets.values.append({
    spreadsheetId,
    range: sheetRange(sheetName),
    valueInputOption: "USER_ENTERED", // numbers and dates are parsed as if typed by a person
    requestBody: { values: [values] },
  });
  console.log(`[google] sheets.values.append spreadsheet=${spreadsheetId} cells=${values.length}`);
  return res.data.updates?.updatedRange ?? "";
}

// Reads a range in A1 notation, e.g. "Sheet1!A1:D20". Returns rows of cell texts.
export async function readRows(userId: string, spreadsheetId: string, range: string): Promise<string[][]> {
  const sheets = google.sheets({ version: "v4", auth: await getGoogleClient(userId) });
  const res = await sheets.spreadsheets.values.get({ spreadsheetId, range });
  console.log(`[google] sheets.values.get spreadsheet=${spreadsheetId} rows=${res.data.values?.length ?? 0}`);
  return (res.data.values ?? []).map((row) => row.map((cell) => String(cell)));
}
