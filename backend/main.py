import os
import together
import json
from fastapi import FastAPI
from pydantic import BaseModel
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# --- Configuration ---
# ...existing code...
from dotenv import load_dotenv
import os

load_dotenv()
if os.getenv("TOGETHER_API_KEY"):
     print("API KEY:", os.getenv("TOGETHER_API_KEY")) 
else:
    exit()  # Add this line for debugging
# ...existing code...
API_KEY = os.getenv("TOGETHER_API_KEY")
client = together.Together(api_key=API_KEY)
app = FastAPI(title="AI Tutor Backend")

# In-memory store for errors
error_context_store = {}

# --- Pydantic Models ---
class ErrorPayload(BaseModel):
    sessionId: str
    errorMessage: str
    file: str
    line: int
    severity: str

class TutorRequest(BaseModel):
    sessionId: str
    question: str

# --- Prompt Templates ---
DEBUG_PROMPT = """
You are an AI coding tutor helping a user with a specific error.
Given the error context and their question, explain why the error happened and provide step-by-step instructions to fix it.
Format your response as a valid JSON object with ONLY the following keys: "explanation", "stepsToFix" (as an array of strings), and "resources" (as an array of relevant URLs).

ERROR CONTEXT:
{error_context}

USER QUESTION:
{question}
"""

TUTOR_PROMPT = """
You are an AI coding tutor. A user is asking a general programming question.
Provide a clear and concise explanation to help them understand the concept.
Format your response as a valid JSON object with ONLY the following keys: "explanation", "stepsToFix" (as an empty array), and "resources" (as an array of relevant URLs).

USER QUESTION:
{question}
"""

# --- Helper Function to Call LLM ---
def call_llm_for_tutor(prompt: str) -> dict:
    if not API_KEY:
        return {
            "explanation": "This is a mock explanation because the AI is not configured.",
            "stepsToFix": ["Set the TOGETHER_API_KEY in your .env file."],
            "resources": ["https://docs.together.ai/docs/quickstart"]
        }
    try:
        response = client.chat.completions.create(
            model="mistralai/Mixtral-8x7B-Instruct-v0.1",
            messages=[{"role": "user", "content": prompt}],
            response_format={"type": "json_object"},
        )
        return json.loads(response.choices[0].message.content)
    except Exception as e:
        print(f"Error calling Together AI: {e}")
        return {"explanation": f"Error from AI API: {e}", "stepsToFix": [], "resources": []}

# --- API Endpoints ---
@app.post("/errors")
async def receive_error(error: ErrorPayload):
    print(f"Received error for session {error.sessionId}: {error.errorMessage}")
    error_context_store[error.sessionId] = error.dict()
    return {"status": "ok", "message": "Error context received"}

@app.post("/tutor")
async def tutor(req: TutorRequest):
    """AI Tutor endpoint that handles both error-specific and general questions."""
    error_context = error_context_store.get(req.sessionId)
    
    # --- MODIFICATION: Check if there is an error context ---
    if error_context:
        # If an error exists, use the DEBUG_PROMPT for a specific fix
        prompt = DEBUG_PROMPT.format(
            error_context=json.dumps(error_context, indent=2),
            question=req.question
        )
        # Clear the error context after using it so the next question is general
        del error_context_store[req.sessionId]
    else:
        # If no error exists, use the general TUTOR_PROMPT
        prompt = TUTOR_PROMPT.format(question=req.question)

    ai_response = call_llm_for_tutor(prompt)
    return ai_response

