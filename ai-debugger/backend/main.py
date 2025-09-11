from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="AI Debugger Backend")

@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI is working!"}

class DebugRequest(BaseModel):
    code: str | None = None
    error: str | None = None
    question: str | None = None

@app.get("/ping")
async def ping():
    return {"status": "ok", "msg": "pong"}

@app.post("/debug")
async def debug(req: DebugRequest):
    # Echo back for Day1 testing
    return {
        "received_code": req.code,
        "received_error": req.error,
        "received_question": req.question,
        "note": "echo response (Day1)"
    }