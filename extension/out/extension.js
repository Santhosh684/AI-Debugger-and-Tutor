"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.activate = activate;
exports.deactivate = deactivate;
const vscode = __importStar(require("vscode"));
const axios_1 = __importDefault(require("axios")); // Import axios
function activate(context) {
    console.log('AI Debugger extension is now active!');
    let disposable = vscode.commands.registerCommand('ai-debugger.start', () => {
        const panel = vscode.window.createWebviewPanel('aiDebugger', 'AI Debugger', vscode.ViewColumn.One, {
            enableScripts: true
        });
        panel.webview.html = getWebviewContent();
        // ---- NEW: Handle messages from the webview ----
        panel.webview.onDidReceiveMessage(async (message) => {
            switch (message.command) {
                case 'askAI':
                    try {
                        // Call the backend's /debug endpoint
                        const response = await axios_1.default.post('http://127.0.0.1:8000/debug', {
                            question: message.text
                        });
                        // Send the backend's response back to the webview
                        panel.webview.postMessage({
                            command: 'showResponse',
                            data: response.data
                        });
                    }
                    catch (error) {
                        // Handle errors (e.g., if the backend is not running)
                        panel.webview.postMessage({
                            command: 'showError',
                            text: 'Error: Could not connect to the backend.'
                        });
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
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>AI Debugger</title>
      <style>
        body { font-family: sans-serif; }
        #responseArea { 
          border: 1px solid #ccc; 
          padding: 10px; 
          min-height: 100px; 
          white-space: pre-wrap; /* Allows text to wrap */
          background-color: #f5f5f5;
        }
        pre { background-color: #eee; padding: 10px; border-radius: 5px; }
      </style>
  </head>
  <body>
      <h1>AI DEBUGGER</h1>
      <p>Ask a question about your code or an error.</p>

      <textarea id="userInput" rows="5" cols="60" placeholder="Type your question here..."></textarea>
      <br>
      <button id="askButton">Ask AI</button>

      <hr>
      <h2>Response</h2>
      <div id="responseArea"></div>

      <!-- NEW: JavaScript to connect to the extension -->
      <script>
        const vscode = acquireVsCodeApi();
        const askButton = document.getElementById('askButton');
        const userInput = document.getElementById('userInput');
        const responseArea = document.getElementById('responseArea');

        // 1. Send message when button is clicked
        askButton.addEventListener('click', () => {
          const message = userInput.value;
          vscode.postMessage({
            command: 'askAI',
            text: message
          });
        });

        // 2. Listen for messages from the extension
        window.addEventListener('message', event => {
          const message = event.data;
          switch (message.command) {
            case 'showResponse':
              // Display the data from the backend (nicely formatted)
              responseArea.innerHTML = '<pre><code>' + JSON.stringify(message.data, null, 2) + '</code></pre>';
              break;
            case 'showError':
              // Display an error message
              responseArea.innerText = message.text;
              break;
          }
        });
      </script>
  </body>
  </html>`;
}
function deactivate() { }
//# sourceMappingURL=extension.js.map