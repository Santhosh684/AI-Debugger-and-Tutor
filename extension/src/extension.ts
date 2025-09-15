import * as vscode from 'vscode';
import axios from 'axios';
import * as path from 'path';
// We need this library to generate unique session IDs.
// If you haven't installed it, run: npm install uuid && npm install @types/uuid --save-dev
import { v4 as uuidv4 } from 'uuid';

// --- NEW: Generate a unique session ID for this VS Code instance ---
const sessionId = uuidv4();

export function activate(context: vscode.ExtensionContext) {
    const provider = new AI_DebuggerViewProvider(context.extensionUri);
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(AI_DebuggerViewProvider.viewType, provider)
    );

    // --- Phase 1: Real-time Error Detection and Sending to Backend ---
    vscode.languages.onDidChangeDiagnostics(diagnosticChangeEvent => {
        for (const uri of diagnosticChangeEvent.uris) {
            const diagnostics = vscode.languages.getDiagnostics(uri)
                .filter(d => d.severity === vscode.DiagnosticSeverity.Error); // Filter for errors only

            if (diagnostics.length > 0) {
                console.log(`[AI Debugger] Detected ${diagnostics.length} errors in ${uri.fsPath}`);
                
                const errorPayload = {
                    sessionId: sessionId,
                    errorMessage: diagnostics[0].message, // Send the first error for now
                    file: uri.fsPath,
                    line: diagnostics[0].range.start.line + 1,
                    severity: "critical"
                };

                // Send the error to the backend's /errors endpoint
                sendErrorPayload(errorPayload);
                provider.sendDiagnosticsToWebview(diagnostics);
            }
        }
    });
    
    // Add this to the activate function
    
    // Register command to run Python file with error capture
    let runWithCaptureCommand = vscode.commands.registerCommand('ai-debugger.runWithCapture', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active editor');
            return;
        }
        
        const document = editor.document;
        if (document.languageId !== 'python') {
            vscode.window.showErrorMessage('Not a Python file');
            return;
        }
        
        const filePath = document.uri.fsPath;
        
        // Create terminal if it doesn't exist
        let terminal = vscode.window.terminals.find(t => t.name === 'AI Debugger');
        if (!terminal) {
            terminal = vscode.window.createTerminal('AI Debugger');
        }
        
        // Show the terminal
        terminal.show();
        
        // Run the file with our wrapper script
        const wrapperPath = path.join(context.extensionPath, '..', 'backend', 'run_with_capture.py');
        terminal.sendText(`python "${wrapperPath}" "${filePath}"`);
    });
    
    context.subscriptions.push(runWithCaptureCommand);
}

// Helper function to send errors to the backend
async function sendErrorPayload(error: any) {
    try {
        await axios.post('http://127.0.0.1:8000/errors', error);
        console.log('[AI Debugger] Successfully sent error to backend.');
    } catch (e) {
        console.error('[AI Debugger] Failed to send error to backend:', e);
    }
}


class AI_DebuggerViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'ai-debugger-view';
    private _view?: vscode.WebviewView;
    constructor(private readonly _extensionUri: vscode.Uri) {}

    public resolveWebviewView(webviewView: vscode.WebviewView, /*...*/) {
        this._view = webviewView;
        webviewView.webview.options = { enableScripts: true, localResourceRoots: [this._extensionUri] };
        webviewView.webview.html = this._getHtmlForWebview();

        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'askAI':
                    try {
                        webviewView.webview.postMessage({ command: 'showLoading' });
                        
                        // --- UPDATED: Call the correct /tutor endpoint ---
                        const response = await axios.post('http://127.0.0.1:8000/tutor', {
                            sessionId: sessionId,
                            question: message.text
                        });

                        // Handle the structured JSON response
                        webviewView.webview.postMessage({
                            command: 'showTutorResponse',
                            data: response.data 
                        });
                    } catch (error) {
                        webviewView.webview.postMessage({ command: 'showError', text: 'Error: Could not connect to the backend.' });
                    }
                    return;
            }
        });
    }

    public sendDiagnosticsToWebview(diagnostics: vscode.Diagnostic[]) {
        if (this._view) {
            this._view.webview.postMessage({
                command: 'showDetectedError',
                diagnostics: diagnostics.map(d => ({
                    message: d.message,
                    severity: 'Error',
                    line: d.range.start.line + 1
                }))
            });
        }
    }

    private _getHtmlForWebview() {
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <title>AI Tutor</title>
            <style>
                body, html { margin: 0; padding: 0; font-family: sans-serif; color: var(--vscode-editor-foreground); background-color: var(--vscode-sideBar-background); }
                .container { padding: 10px; }
                textarea { width: 95%; margin-bottom: 10px; background-color: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border); border-radius: 4px; }
                button { width: 100%; padding: 8px; background-color: var(--vscode-button-background); color: var(--vscode-button-foreground); border: none; border-radius: 4px; cursor: pointer; }
                button:hover { background-color: var(--vscode-button-hoverBackground); }
                #responseArea { padding: 10px; margin-top: 10px; background-color: var(--vscode-editor-background); border-radius: 4px; border: 1px solid var(--vscode-sideBar-border); }
                .tutor-section { margin-bottom: 15px; }
                .tutor-section h3 { margin-bottom: 5px; border-bottom: 1px solid var(--vscode-sideBar-border); padding-bottom: 4px; }
                .tutor-section ul { padding-left: 20px; margin: 0; }
                .error-item { border: 1px solid var(--vscode-editorError-foreground); padding: 8px; margin-bottom: 5px; border-radius: 4px; background-color: rgba(255, 0, 0, 0.1); }
            </style>
        </head>
        <body>
            <div class="container">
                <p>Ask a question or introduce an error in your code.</p>
                <textarea id="userInput" rows="5" placeholder="Why is this error happening?"></textarea>
                <button id="askButton">Ask AI Tutor</button>
                <div id="responseArea"></div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                const askButton = document.getElementById('askButton');
                const userInput = document.getElementById('userInput');
                const responseArea = document.getElementById('responseArea');

                askButton.addEventListener('click', () => {
                    vscode.postMessage({ command: 'askAI', text: userInput.value });
                });

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'showLoading':
                            responseArea.innerText = '🤖 Thinking...';
                            break;
                        case 'showTutorResponse':
                            const { explanation, stepsToFix, resources } = message.data;
                            let html = '';
                            if (explanation) {
                                html += '<div class="tutor-section"><h3>Explanation</h3><p>' + explanation.replace(/\\n/g, '<br>') + '</p></div>';
                            }
                            if (stepsToFix && stepsToFix.length > 0) {
                                html += '<div class="tutor-section"><h3>Steps to Fix</h3><ul>';
                                stepsToFix.forEach(step => { html += '<li>' + step + '</li>'; });
                                html += '</ul></div>';
                            }
                            if (resources && resources.length > 0) {
                                html += '<div class="tutor-section"><h3>Resources</h3><ul>';
                                resources.forEach(link => { html += '<li><a href="' + link + '">' + link + '</a></li>'; });
                                html += '</ul></div>';
                            }
                            responseArea.innerHTML = html || "Sorry, I couldn't provide a structured answer.";
                            break;
                        case 'showDetectedError':
                            let errorHtml = '<h3>Detected Problems:</h3>';
                            message.diagnostics.forEach(d => {
                                errorHtml += '<div class="error-item"><strong>' + d.severity + ' on line ' + d.line + ':</strong><br>' + d.message + '</div>';
                            });
                            responseArea.innerHTML = errorHtml;
                            break;
                        case 'showError':
                            responseArea.innerText = message.text;
                            break;
                    }
                });
            </script>
        </body>
        </html>`;
    }
}
export function deactivate() {}

