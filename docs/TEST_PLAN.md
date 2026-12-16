# Manual smoke tests

Run these checks on a disposable project and test Google destinations. Use the local app or the deployed URL after following the [setup guide](SETUP.md).

| Scenario | Action | Expected result |
| --- | --- | --- |
| Sign-in and projects | Sign in with Google and create a project. Reload the dashboard. | The project still appears and opens in the Visual Editor. |
| Workflow Builder | Ask for a manager and a worker that reads sales data from Sheets. | The builder saves a workflow, the canvas refreshes, and the worker has a Sheets tool. |
| Manual canvas edits | Add a named sub-agent from empty canvas space. Fill in its description and prompt, connect it to the root, and use **Customize → Save**. Reload. | The saved agent and connection reappear, and its prompt starts with `# Role`. The unsaved indicator clears after saving. |
| Execution and history | Run a read-only sales comparison on a known test sheet. Ask a follow-up, then reload. | The answer streams in, the figures match the fixture, and the conversation remains in Execution. |
| Approval and decline | Ask a workflow with a Sheets write tool to append a row. Decline first. Repeat and approve. | Declining leaves the sheet unchanged. Approving adds one row to the intended tab. |
| PDF retrieval | Attach a small searchable PDF. Run a workflow with a PDF or memory tool and ask a question answered by the file. | The upload succeeds and the answer reflects the PDF. Re-uploading identical text does not add new chunks. |
| Image attachment | Attach a PNG, JPEG, or WebP in Execution. Ask about a visible detail with a known answer. | The upload succeeds and the answer can use the generated image description. |
| Live project updates | Run a workflow with a child agent and watch the canvas while it runs. | Active-node indicators update through Socket.IO. |
| Hosted persistence | Save a test workflow and run it. Restart the deployed process and sign in again. | The workflow and Execution history persist in MongoDB. Builder history persists on the mounted workspace volume. |

Record the environment, scenario, expected result, and observed result for each check. Redact API keys, account details, and private spreadsheet data from any logs you share.
