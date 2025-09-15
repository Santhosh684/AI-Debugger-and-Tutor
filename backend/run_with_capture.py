import sys
import subprocess
import re
import json
import requests
import os
import uuid

# Configuration
BACKEND_URL = "http://127.0.0.1:8000/errors"

def main():
    # Check if a Python file was provided
    if len(sys.argv) < 2:
        print("Usage: python run_with_capture.py <python_file_to_run> [args...]")
        sys.exit(1)
    
    # Get the file to run and any arguments
    file_to_run = sys.argv[1]
    args = sys.argv[2:]
    
    # Create a unique session ID
    session_id = str(uuid.uuid4())
    
    # Run the Python file and capture output
    cmd = [sys.executable, file_to_run] + args
    process = subprocess.Popen(
        cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True
    )
    
    # Stream and capture output in real-time
    stdout_output = []
    stderr_output = []
    
    # Process stdout
    for line in process.stdout:
        print(line, end='')
        stdout_output.append(line)
    
    # Process stderr
    for line in process.stderr:
        print(line, end='', file=sys.stderr)
        stderr_output.append(line)
    
    # Wait for the process to complete
    return_code = process.wait()
    
    # If there was an error (non-zero return code)
    if return_code != 0:
        error_text = ''.join(stderr_output)
        
        # Extract file and line information using regex
        error_info = extract_error_info(error_text, file_to_run)
        
        # Send error to backend
        send_error_to_backend(session_id, error_text, error_info)
        
        # Save error locally
        with open("last_error.json", "w") as f:
            json.dump({"error": error_text}, f, indent=2)
        print("✅ Error saved to last_error.json")
        
        # Exit with the same return code
        sys.exit(return_code)

def extract_error_info(error_text, default_file):
    # Try to extract file and line information from common Python error formats
    file_pattern = r'File "([^"]+)", line (\d+)'
    match = re.search(file_pattern, error_text)
    
    if match:
        file_path = match.group(1)
        line_number = int(match.group(2))
    else:
        file_path = default_file
        line_number = 1
    
    # Try to extract the error type and message
    error_pattern = r'([A-Za-z]+Error): (.+)'
    error_match = re.search(error_pattern, error_text)
    
    if error_match:
        error_type = error_match.group(1)
        error_message = error_match.group(2)
    else:
        error_type = "Error"
        error_message = error_text.strip()
    
    return {
        "file": file_path,
        "line": line_number,
        "type": error_type,
        "message": error_message
    }

def send_error_to_backend(session_id, error_text, error_info):
    payload = {
        "sessionId": session_id,
        "errorMessage": error_text,
        "file": error_info["file"],
        "line": error_info["line"],
        "severity": "critical"
    }
    
    try:
        response = requests.post(BACKEND_URL, json=payload, timeout=5)
        print(f"✅ Error sent to backend: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print("❌ Failed to send error: Backend not running")
    except Exception as e:
        print(f"❌ Failed to send error: {e}")

if __name__ == "__main__":
    main()