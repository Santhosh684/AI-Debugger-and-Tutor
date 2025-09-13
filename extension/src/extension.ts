import * as vscode from 'vscode';
import axios from 'axios';

// This is the main entry point for your extension
export function activate(context: vscode.ExtensionContext) {
    // Create a new instance of our View Provider
    const provider = new AI_DebuggerViewProvider(context.extensionUri);

    // Register the provider with VS Code
    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider(AI_DebuggerViewProvider.viewType, provider)
    );
}

class AI_DebuggerViewProvider implements vscode.WebviewViewProvider {
    public static readonly viewType = 'ai-debugger-view'; // This must match the ID in package.json

    private _view?: vscode.WebviewView;

    constructor(private readonly _extensionUri: vscode.Uri) {}

    // This method is called by VS Code when the view is first created
    public resolveWebviewView(
        webviewView: vscode.WebviewView,
        context: vscode.WebviewViewResolveContext,
        _token: vscode.CancellationToken,
    ) {
        this._view = webviewView;

        webviewView.webview.options = {
            enableScripts: true,
            localResourceRoots: [this._extensionUri]
        };

        // Set the HTML content for the webview
        webviewView.webview.html = this._getHtmlForWebview();

        // Handle messages from the webview
        webviewView.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'askAI':
                    try {
                        // Call the backend's /debug endpoint
                        const response = await axios.post('http://127.0.0.1:8000/debug', {
                            question: message.text,
                            code: "", // Future: Pass selected code here
                            error: "" // Future: Pass error messages here
                        });

                        // Send the backend's response back to the webview
                        webviewView.webview.postMessage({
                            command: 'showResponse',
                            // IMPORTANT: We send just the AI response text, not the whole object
                            text: response.data.response 
                        });
                    } catch (error) {
                        // Handle errors (e.g., if the backend is not running)
                        webviewView.webview.postMessage({
                            command: 'showError',
                            text: 'Error: Could not connect to the backend.'
                        });
                    }
                    return;
            }
        });
    }

    private _getHtmlForWebview() {
        // This is the same HTML content as before, but now it's a method of the class
        return `<!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>AI Debugger</title>
            <style>
                body, html {
                    height: 100%;
                    margin: 0;
                    padding: 0;
                    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                    color: var(--vscode-editor-foreground);
                    background-color: var(--vscode-sideBar-background);
                }
                .container {
                    padding: 10px;
                    display: flex;
                    flex-direction: column;
                    height: 100vh;
                }
                textarea {
                    width: 95%;
                    margin-bottom: 10px;
                    background-color: var(--vscode-input-background);
                    color: var(--vscode-input-foreground);
                    border: 1px solid var(--vscode-input-border);
                    border-radius: 4px;
                }
                button {
                    width: 100%;
                    padding: 8px;
                    background-color: var(--vscode-button-background);
                    color: var(--vscode-button-foreground);
                    border: 1px solid var(--vscode-button-border);
                    border-radius: 4px;
                    cursor: pointer;
                }
                button:hover {
                    background-color: var(--vscode-button-hoverBackground);
                }
                #responseArea {
                    flex-grow: 1;
                    border: 1px solid var(--vscode-input-border);
                    padding: 10px;
                    margin-top: 10px;
                    overflow-y: auto;
                    white-space: pre-wrap;
                    background-color: var(--vscode-input-background);
                    border-radius: 4px;
                }
                pre {
                    background-color: var(--vscode-textBlockQuote-background);
                    padding: 10px;
                    border-radius: 5px;
                    border: 1px solid var(--vscode-textBlockQuote-border);
                }
            </style>
        </head>
        <body>
            <div class="container">
                <p>Ask a question about your code or an error.</p>
                <textarea id="userInput" rows="5" placeholder="Type your question here..."></textarea>
                <button id="askButton">Ask AI</button>
                <div id="responseArea"></div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                const askButton = document.getElementById('askButton');
                const userInput = document.getElementById('userInput');
                const responseArea = document.getElementById('responseArea');

                askButton.addEventListener('click', () => {
                    const message = userInput.value;
                    vscode.postMessage({
                        command: 'askAI',
                        text: message
                    });
                });

                window.addEventListener('message', event => {
                    const message = event.data;
                    switch (message.command) {
                        case 'showResponse':
                            responseArea.innerHTML = '<pre><code>' + message.text + '</code></pre>';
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

