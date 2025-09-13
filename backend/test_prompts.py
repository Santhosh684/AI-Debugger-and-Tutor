"""
Test script for prompt templates and endpoints
"""

from prompts import DEBUG_PROMPT, TUTOR_PROMPT, PROMPT_VARIANTS
import requests
import json

def test_prompt_templates():
    """Test that prompts format correctly"""
    
    print("🧪 Testing Prompt Templates\n")
    
    # Test debug prompt
    debug_prompt = DEBUG_PROMPT.format(
        code="def calculate_average(numbers):\n    return sum(numbers) / len(number)",
        error="NameError: name 'number' is not defined",
        question="Why am I getting this NameError?"
    )
    
    print("=== DEBUG PROMPT ===\n")
    print(debug_prompt[:500] + "..." if len(debug_prompt) > 500 else debug_prompt)
    print("\n" + "="*60 + "\n")
    
    # Test tutor prompt  
    tutor_prompt = TUTOR_PROMPT.format(
        question="What are Python decorators?",
        context="I keep seeing @ symbols in Flask routes"
    )
    
    print("=== TUTOR PROMPT ===\n")
    print(tutor_prompt[:500] + "..." if len(tutor_prompt) > 500 else tutor_prompt)
    print("\n" + "="*60 + "\n")

def test_endpoints():
    """Test the API endpoints"""
    
    print("🚀 Testing API Endpoints\n")
    
    base_url = "http://localhost:8000"
    
    # Test debug endpoint
    debug_data = {
        "code": "x = 5\ny = 0\nprint(x / y)",
        "error": "ZeroDivisionError: division by zero",
        "question": "How to handle division by zero?"
    }
    
    try:
        response = requests.post(f"{base_url}/debug/mock", json=debug_data, timeout=5)
        print("✅ Debug Endpoint (Mock):")
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)[:200]}...")
        print()
    except Exception as e:
        print(f"❌ Debug endpoint test failed: {e}")
    
    # Test tutor endpoint
    tutor_data = {
        "question": "What is object-oriented programming?",
        "context": "I'm learning Python and heard about OOP"
    }
    
    try:
        response = requests.post(f"{base_url}/tutor/mock", json=tutor_data, timeout=5)
        print("✅ Tutor Endpoint (Mock):")
        print(f"Status: {response.status_code}")
        print(f"Response: {json.dumps(response.json(), indent=2)[:200]}...")
        print()
    except Exception as e:
        print(f"❌ Tutor endpoint test failed: {e}")

if __name__ == "__main__":
    test_prompt_templates()
    test_endpoints()