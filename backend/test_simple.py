#!/usr/bin/env python
import requests
import json
import time

BASE_URL = "http://localhost:8000"
API_VERSION = "/api/v1"

# Test auth
print("Testing authentication...")
url = f"{BASE_URL}{API_VERSION}/auth/login/"
print(f"URL: {url}")

data = {"username": "admin", "password": "Password123!"}
print(f"Payload: {json.dumps(data)}")

try:
    resp = requests.post(url, json=data, timeout=5)
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.text}")
except Exception as e:
    print(f"Error: {e}")

# Test creating order
if 'resp' in locals() and resp.status_code == 200:
    token = resp.json().get("access")
    print(f"\nToken: {token[:20]}...")
    
    # Test imaging order creation
    print("\n\nTesting imaging order creation...")
    url = f"{BASE_URL}{API_VERSION}/imaging-orders/"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json"
    }
    
    data = {
        "patient": 13,
        "admission": 3,
        "test_name": "Brain ct scan"
    }
    
    print(f"URL: {url}")
    print(f"Headers: {headers}")
    print(f"Payload: {json.dumps(data)}")
    
    try:
        resp = requests.post(url, json=data, headers=headers, timeout=5)
        print(f"Status: {resp.status_code}")
        print(f"Response: {resp.text}")
    except Exception as e:
        print(f"Error: {e}")
