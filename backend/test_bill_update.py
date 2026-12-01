#!/usr/bin/env python
import requests
import json

BASE_URL = "http://localhost:8000"
API_VERSION = "/api/v1"

# Test auth
print("Testing bill update...")
url = f"{BASE_URL}{API_VERSION}/auth/login/"

data = {"username": "admin", "password": "Password123!"}
resp = requests.post(url, json=data, timeout=5)
token = resp.json().get("access")

# Test bill update
url = f"{BASE_URL}{API_VERSION}/bills/26/"
headers = {
    "Authorization": f"Bearer {token}",
    "Content-Type": "application/json"
}

data = {"status": "paid"}

print(f"URL: {url}")
print(f"Headers: {headers}")
print(f"Payload: {json.dumps(data)}")
print(f"Method: PATCH")

try:
    resp = requests.put(url, json=data, headers=headers, timeout=5)
    print(f"Status: {resp.status_code}")
    print(f"Response: {resp.text[:500]}")
except Exception as e:
    print(f"Error: {e}")
