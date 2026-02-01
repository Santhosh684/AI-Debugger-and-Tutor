import sys
import traceback
import json
import requests

ENDPOINT = "http://localhost:8000/debug"

def error_handler(exc_type, exc_value, exc_traceback):
    """
    Global error handler that captures uncaught exceptions and sends them to the backend.
    """
    # Skip keyboard interrupts to allow normal program termination
    if issubclass(exc_type, KeyboardInterrupt):
        sys.__excepthook__(exc_type, exc_value, exc_traceback)
        return
    
    # Format the traceback
    trace = "".join(traceback.format_exception(exc_type, exc_value, exc_traceback))
    
    # Create payload
    payload = {
        "error": trace,
        "note": "day1 test",
        "code": None,
        "question": None
    }
    
    # Save to file
    try:
        with open("last_error.json", "w") as f:
            json.dump({"error": trace}, f, indent=2)
        print(f"Error saved to last_error.json")
    except Exception as e:
        print(f"Failed to save error to file: {e}")
    
    # Try to POST to backend
    try:
        response = requests.post(ENDPOINT, json=payload, timeout=2)
        print(f"POST to backend successful: {response.status_code}")
        if response.status_code != 200:
            print(f"Backend returned non-200 status: {response.text}")
    except requests.exceptions.ConnectionError:
        print("POST failed: Could not connect to backend (is it running?)")
    except requests.exceptions.Timeout:
        print("POST failed: Request timed out")
    except Exception as e:
        print(f"POST failed: {e}")

# Set the global exception hook
sys.excepthook = error_handler

def buggy():
    """
    Sample buggy function to raise an error for testing.
    """
    a = [1, 2, 3]
    print(a[5])  # IndexError

if __name__ == "__main__":
    print("Starting error capture test...")
    print("This will trigger an IndexError and test the error handler.")
    print("Make sure the backend is running on http://localhost:8000")
    print("-" * 50)
    
    buggy()