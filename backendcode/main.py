from fastapi import FastAPI
from pydantic import BaseModel
import openai
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

app = FastAPI(title="AI Debugger Backend")

# Configure OpenAI API
openai.api_key = os.getenv("OPENAI_API_KEY")
if not openai.api_key:
    print("⚠️  Warning: OPENAI_API_KEY not found in environment variables")

class DebugRequest(BaseModel):
    code: str | None = None
    error: str | None = None
    question: str | None = None

class TutorRequest(BaseModel):
    question: str
    context: str | None = None

@app.get("/")
def read_root():
    return {"message": "Hello, FastAPI is working!"}

@app.get("/ping")
async def ping():
    return {"status": "ok", "msg": "pong"}

def call_llm(prompt: str, max_tokens: int = 1000) -> str:
    """Helper function to call OpenAI LLM"""
    try:
        if not openai.api_key or openai.api_key == "your_openai_api_key_here":
            return "❌ OpenAI API key not configured. Please set OPENAI_API_KEY environment variable."
        
        response = openai.ChatCompletion.create(
            model="gpt-3.5-turbo",
            messages=[{"role": "user", "content": prompt}],
            max_tokens=max_tokens,
            temperature=0.7
        )
        return response.choices[0].message.content
    except Exception as e:
        return f"❌ Error calling LLM: {str(e)}"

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
Explain what caused this specific error in simple terms.

## 🛠️ Solution
Provide the specific fix needed with clear steps.

## ✅ Corrected Code
Show the corrected code with explanations of changes.

## 💡 Prevention Tips
How to avoid similar errors in the future with best practices.

Keep the response structured but conversational and helpful.
"""

TUTOR_PROMPT = """
You are a patient, encouraging coding tutor helping students learn programming concepts.

USER QUESTION:
{question}

CONTEXT (if provided):
{context}

Please provide a comprehensive learning experience with these sections:

## 📚 Concept Explanation
Explain the concept in simple, beginner-friendly terms with analogies.

## 🎯 Key Points
Bullet points of the most important things to remember.

## 💻 Code Examples
Show practical examples that illustrate the concept.

## ⚠️ Common Mistakes
What to watch out for and how to avoid common pitfalls.

Use an encouraging tone and break down complex concepts into digestible parts.
"""

@app.post("/debug")
async def debug(req: DebugRequest):
    """AI Debugger endpoint - returns real AI answers"""
    prompt = DEBUG_PROMPT.format(
        code=req.code or "No code provided",
        error=req.error or "No error provided", 
        question=req.question or "No specific question"
    )
    
    ai_response = call_llm(prompt)
    
    return {
        "response": ai_response,
        "prompt_used": "debug_v1",
        "received_data": {
            "code_snippet": req.code,
            "error_message": req.error,
            "user_question": req.question
        }
    }

@app.post("/tutor")
async def tutor(req: TutorRequest):
    """Tutor endpoint for general coding questions"""
    prompt = TUTOR_PROMPT.format(
        question=req.question,
        context=req.context or "No additional context provided"
    )
    
    ai_response = call_llm(prompt)
    
    return {
        "response": ai_response,
        "prompt_used": "tutor_v1",
        "received_data": {
            "question": req.question,
            "context": req.context
        }
    }

@app.post("/debug/mock")
async def debug_mock(req: DebugRequest):
    """Mock debug endpoint for testing without real API calls"""
    return {
        "response": "🤖 This is a mock AI response. Set OPENAI_API_KEY for real responses.\n\n"
                   f"Code: {req.code or 'None'}\n"
                   f"Error: {req.error or 'None'}\n"
                   f"Question: {req.question or 'None'}",
        "status": "mock_response",
        "note": "Set OPENAI_API_KEY environment variable for real AI responses"
    }

@app.post("/tutor/mock")
async def tutor_mock(req: TutorRequest):
    """Mock tutor endpoint for testing without real API calls"""
    return {
        "response": "🎓 This is a mock tutor response. Set OPENAI_API_KEY for real explanations.\n\n"
                   f"Question: {req.question}\n"
                   f"Context: {req.context or 'None'}",
        "status": "mock_response",
        "note": "Set OPENAI_API_KEY environment variable for real AI responses"
    }