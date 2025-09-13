"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = require("vscode");
const axios_1 = require("axios");
function makeSessionId() {
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
}
function activate(context) {
    console.log('AI Debugger extension is now active!');
    let disposable = vscode.commands.registerCommand('ai-debugger.start', () => {
        const panel = vscode.window.createWebviewPanel('aiDebugger', 'AI Debugger', vscode.ViewColumn.One, {
            enableScripts: true
        });
        panel.webview.html = getWebviewContent();
        // Handle messages from the webview
        panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'askAI':
                    try {
                        const editor = vscode.window.activeTextEditor;
                        const doc = editor?.document;
                        // Determine session id (persisted in extension globalState)
                        let sessionId = context.globalState.get('aiDebugger.sessionId') || undefined;
                        // Determine error line (1-based) from user input or selection/cursor
                        let errorLine = undefined;
                        if (message.errorLine && !isNaN(Number(message.errorLine))) {
                            errorLine = Number(message.errorLine);
                        }
                        else if (editor && !editor.selection.isEmpty) {
                            // use selection start line
                            errorLine = editor.selection.start.line + 1;
                        }
                        else if (editor) {
                            // use cursor line
                            errorLine = editor.selection.active.line + 1;
                        }
                        // Build surrounding_code (3-5 lines around error). Use 2 lines context each side.
                        let surrounding = undefined;
                        if (doc && typeof errorLine === 'number') {
                            const totalLines = doc.lineCount;
                            const idx = errorLine - 1; // 0-based
                            const contextLines = 2;
                            const start = Math.max(0, idx - contextLines);
                            const end = Math.min(totalLines - 1, idx + contextLines);
                            surrounding = [];
                            for (let i = start; i <= end; i++) {
                                surrounding.push(doc.lineAt(i).text);
                            }
                        }
                        else if (editor && !editor.selection.isEmpty) {
                            // if there's a selection but no explicit line, include selection lines
                            const sel = editor.selection;
                            const start = sel.start.line;
                            const end = sel.end.line;
                            surrounding = [];
                            for (let i = start; i <= end; i++)
                                surrounding.push(doc?.lineAt(i).text ?? '');
                            // set errorLine to start+1 if missing
                            if (!errorLine)
                                errorLine = start + 1;
                        }
                        // Build payload according to contract (omit session_id to let backend create if absent)
                        const payload = {
                            session_id: sessionId,
                            mode: "debug",
                            code_snippet: undefined,
                            error: undefined,
                            question: message.text ?? "",
                            cursor_line: errorLine ?? null
                        };
                        // If user typed code into question box and no selection, optionally send as code_snippet
                        if (message.sendEntireCode && editor) {
                            payload.code_snippet = doc?.getText();
                        }
                        // If there's an error message provided in the UI, include error object
                        if ((message.errorText && message.errorText.trim().length > 0) || surrounding) {
                            payload.error = {
                                line: errorLine ?? null,
                                message: message.errorText ?? null,
                                surrounding_code: surrounding ?? undefined
                            };
                        }
                        // Remove undefined keys to keep payload clean
                        Object.keys(payload).forEach(k => {
                            if (payload[k] === undefined)
                                delete payload[k];
                        });
                        // POST to backend /debug
                        const resp = await axios_1.default.post('http://127.0.0.1:8000/debug', payload, { timeout: 60000 });
                        // Persist session_id returned by backend so future messages reuse the same session
                        if (resp.data && resp.data.session_id) {
                            await context.globalState.update('aiDebugger.sessionId', resp.data.session_id);
                        }
                        // Forward backend response to webview
                        panel.webview.postMessage({ command: 'showResponse', data: resp.data });
                    }
                    catch (err) {
                        console.error('Error calling backend:', err);
                        panel.webview.postMessage({ command: 'showError', text: String(err?.message ?? err) });
                    }
                    return;
            }
        }, undefined, context.subscriptions);
    });
    context.subscriptions.push(disposable);
}
function getWebviewContent() {
    return `<!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>AI Debugger</title>
    <style>
      body { font-family: sans-serif; padding: 12px; }
      textarea { width: 100%; box-sizing: border-box; margin-bottom: 8px; }
      #responseArea { border: 1px solid #ccc; padding: 8px; min-height: 120px; background: #f7f7f7; white-space: pre-wrap; }
      label { font-weight: bold; display:block; margin-top:8px; }
      input[type="text"] { width: 200px; }
    </style>
  </head>
  <body>
    <h1>AI Debugger</h1>
    <p>Select code in the editor (or place cursor) to auto-capture error line & context. Optionally paste an error message and a line number.</p>

    <label for="question">Question / Instruction</label>
    <textarea id="question" rows="2" placeholder="Ask the AI what to do (e.g., 'Why does this fail?')"></textarea>

    <label for="error">Optional: Error / Stack Trace (paste the message)</label>
    <textarea id="error" rows="2" placeholder="SyntaxError: invalid syntax"></textarea>

    <label for="errorLine">Optional: Error line (1-based)</label>
    <input id="errorLine" type="text" placeholder="e.g., 12" />

    <div style="margin-top:6px;">
      <label><input type="checkbox" id="sendWholeFile"/> Send entire file as code_snippet</label>
    </div>

    <button id="askButton">Send to /debug</button>

    <hr/>
    <h3>Response</h3>
    <div id="responseArea">No response yet.</div>

    <script>
      const vscode = acquireVsCodeApi();
      const askButton = document.getElementById('askButton');
      const question = document.getElementById('question');
      const errorField = document.getElementById('error');
      const errorLine = document.getElementById('errorLine');
      const sendWhole = document.getElementById('sendWholeFile');
      const responseArea = document.getElementById('responseArea');

      askButton.addEventListener('click', () => {
        const q = question.value;
        const err = errorField.value;
        const errLine = errorLine.value;
        const sendWholeFile = sendWhole.checked;
        responseArea.innerText = 'Waiting for response...';
        vscode.postMessage({ command: 'askAI', text: q, errorText: err, errorLine: errLine, sendEntireCode: sendWholeFile });
      });

      window.addEventListener('message', event => {
        const msg = event.data;
        if (msg.command === 'showResponse') {
          responseArea.innerText = JSON.stringify(msg.data, null, 2);
        } else if (msg.command === 'showError') {
          responseArea.innerText = 'Error: ' + msg.text;
        }
      });
    </script>
  </body>
  </html>`;
}
function deactivate() { }
//# sourceMappingURL=extension.js.map