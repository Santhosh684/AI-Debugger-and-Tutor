import os
import together
from fastapi import FastAPI
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

# --- Configuration ---
# Get the API key from environment variables
API_KEY = os.getenv("TOGETHER_API_KEY")

# Create a client instance for Together AI
client = together.Together(api_key=API_KEY)

app = FastAPI(title="AI Debugger Backend")

# --- Pydantic Models ---
class DebugRequest(BaseModel):
    code: str | None = None
    error: str | None = None
    question: str | None = None

class TutorRequest(BaseModel):
    question: str
    context: str | None = None

# --- Prompt Templates ---
# (These are the same excellent prompts you provided)
DEBUG_PROMPT = """
You are an expert AI debugger assistant. Analyze the following code and error to help the user understand and fix the issue.

CODE:
{code}

ERROR:
{error}

USER QUESTION (if provided):
{question}

Please provide a comprehensive response with these sections:

## 🔍 Error Analysis
## 🛠️ Solution
## ✅ Corrected Code
## 💡 Prevention Tips
"""

TUTOR_PROMPT = """
You are a patient, encouraging coding tutor helping students learn programming concepts.

USER QUESTION:
{question}

CONTEXT (if provided):
{context}

Please provide a comprehensive learning experience with these sections:

## 📚 Concept Explanation
## 🎯 Key Points
## 💻 Code Examples
## ⚠️ Common Mistakes
"""


# --- Helper Function to Call LLM ---
def call_llm(prompt: str) -> str:
    """Helper function to call the Together AI LLM"""
    # Check if the API key was found before trying to make a call
    if not API_KEY:
        return "🤖 Mock Response: API key not found. Please set TOGETHER_API_KEY in your .env file."
    try:
        # Use the client object to make the API call
        response = client.chat.completions.create(
            model="mistralai/Mixtral-8x7B-Instruct-v0.1",
            messages=[{"role": "user", "content": prompt}],
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"❌ Error calling Together AI API: {str(e)}"

# --- API Endpoints ---
@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI is working!"}

@app.get("/ping")
async def ping():
    return {"status": "ok", "msg": "pong"}

@app.post("/debug")
async def debug(req: DebugRequest):
    prompt = DEBUG_PROMPT.format(
        code=req.code or "No code provided",
        error=req.error or "No error provided", 
        question=req.question or "No specific question"
    )
    ai_response = call_llm(prompt)
    return {"response": ai_response}

@app.post("/tutor")
async def tutor(req: TutorRequest):
    prompt = TUTOR_PROMPT.format(
        question=req.question,
        context=req.context or "No additional context provided"
    )
    ai_response = call_llm(prompt)
    return {"response": ai_response}

