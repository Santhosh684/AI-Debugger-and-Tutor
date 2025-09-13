import sys
import traceback
import json
import requests

ENDPOINT = "http://localhost:8000/debug"

def error_handler(exc_type, exc_value, exc_traceback):
    if issubclass(exc_type, KeyboardInterrupt):
        sys.__excepthook__(exc_type, exc_value, exc_traceback)
        return
    
    trace = "".join(traceback.format_exception(exc_type, exc_value, exc_traceback))
    
    payload = {
        "error": trace,
        "code": "def buggy():\n    a = [1, 2, 3]\n    print(a[5])",
        "question": "Automatic error capture - please explain and help fix"
    }
    
    try:
        with open("last_error.json", "w") as f:
            json.dump({"error": trace}, f, indent=2)
        print("✅ Error saved to last_error.json")
    except Exception as e:
        print(f"❌ Failed to save error: {e}")
    
    try:
        response = requests.post(ENDPOINT, json=payload, timeout=5)
        print(f"✅ POST to backend: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print("❌ POST failed: Backend not running (start with: uvicorn main:app --reload)")
    except Exception as e:
        print(f"❌ POST failed: {e}")

sys.excepthook = error_handler

def buggy():
    a = [1, 2, 3]
    print(a[5])

if __name__ == "__main__":
    print("🧪 Testing error capture with AI backend...")
    print("💡 Make sure backend is running: uvicorn main:app --reload")
    print("-" * 50)
    buggy()