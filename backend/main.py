# backend/main.py
from fastapi import FastAPI
from pydantic import BaseModel
from typing import Optional, List
from fastapi.middleware.cors import CORSMiddleware
from uuid import uuid4
from collections import defaultdict

# Store chat history: {session_id: [messages]}
session_store = defaultdict(list)

app = FastAPI(title="AI Debugger Backend")

# Allow CORS for dev (safe for local dev). In prod restrict origins.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Error detail model (3-5 lines around the error, 1-based line numbers)
class ErrorDetail(BaseModel):
    line: Optional[int] = None            # 1-based line number
    message: Optional[str] = None
    surrounding_code: Optional[List[str]] = None  # list of lines

# Request schema used by /debug and /tutor
class DebugTutorRequest(BaseModel):
    session_id: Optional[str] = None
    mode: Optional[str] = "debug"            # "debug" or "tutor"
    code_snippet: Optional[str] = None       # full file or optional
    error: Optional[ErrorDetail] = None      # structured error payload
    question: Optional[str] = None
    cursor_line: Optional[int] = None        # optional convenience (1-based)

# Response schema
class DebugTutorResponse(BaseModel):
    session_id: str
    mode: str
    response: str
    suggestions: Optional[List[str]] = []
    history: Optional[List[str]] = []        # compact history summary
    error_received: Optional[ErrorDetail] = None

@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI is working!"}

@app.get("/ping")
async def ping():
    return {"status": "ok", "msg": "pong"}

# Internal helper to build a simple structured echo reply (replaceable with LLM call)
def build_echo_response(payload: DebugTutorRequest) -> DebugTutorResponse:
    # Use provided session_id or generate a new one
    sid = payload.session_id or str(uuid4())
    mode = payload.mode or "debug"

    # Create a readable response depending on whether error or code or question is provided
    if payload.error and payload.error.message:
        # Error path
        err = payload.error
        response = f"Received error: {err.message} at line {err.line or 'unknown'}."
        suggestions = [
            "Inspect the surrounding code for syntax or indentation issues.",
            "Run unit tests covering this area."
        ]
    elif payload.code_snippet:
        nlines = len((payload.code_snippet or "").splitlines())
        response = f"Received code snippet ({nlines} lines). Mode: {mode}."
        suggestions = [
            "Run unit tests covering that function.",
            "Check syntax and indentation for Python."
        ]
    elif payload.question:
        response = f"Received a question: {payload.question}"
        suggestions = ["Provide more context or a code snippet for a precise answer."]
    else:
        response = "No code, error, or question provided."
        suggestions = []

    # ---- Session Management: store user input + assistant response ----
    session_store[sid].append({
        "role": "user",
        "mode": mode,
        "payload": payload.dict(exclude_none=True)
    })

    session_store[sid].append({
        "role": "assistant",
        "response": response,
        "suggestions": suggestions
    })

    # Prepare compact history (for frontend / debugging)
    history_summary = []
    for item in session_store[sid]:
        if item["role"] == "user":
            p = item["payload"]
            if p.get("question"):
                summary = f"USER QUESTION: {p.get('question')}"
            elif p.get("error"):
                ed = p.get("error")
                summary = f"USER ERROR: {ed.get('message')} (line {ed.get('line')})"
            elif p.get("code_snippet"):
                summary = f"USER CODE: {len(p.get('code_snippet').splitlines())} lines"
            else:
                summary = "USER: (empty)"
        else:
            summary = f"ASSISTANT: {item.get('response')}"
        history_summary.append(summary)

    # Return the structured response
    return DebugTutorResponse(
        session_id=sid,
        mode=mode,
        response=response,
        suggestions=suggestions,
        history=history_summary,
        error_received=payload.error
    )

# /debug endpoint
@app.post("/debug", response_model=DebugTutorResponse)
async def debug_endpoint(payload: DebugTutorRequest):
    """
    Accepts a structured error payload (preferred) or full code_snippet.
    Error format:
    {
      "error": {
         "line": 12,
         "message": "TypeError: ...",
         "surrounding_code": ["line10", "line11", "line12", "line13"]
      }
    }
    """
    return build_echo_response(payload)

# /tutor endpoint (same contract, different mode)
@app.post("/tutor", response_model=DebugTutorResponse)
async def tutor_endpoint(payload: DebugTutorRequest):
    payload.mode = "tutor"
    return build_echo_response(payload)
