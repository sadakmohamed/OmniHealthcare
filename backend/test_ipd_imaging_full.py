#!/usr/bin/env python
"""
Complete IPD Imaging Workflow Test

Steps:
1. Authenticate with admin credentials
2. Create imaging order for IPD patient
3. Verify bill is created with awaiting_payment status
4. Mark bill as paid
5. Verify order status changes to ordered
6. Submit imaging result
7. Verify order status changes to resulted
8. Retrieve and display the result
"""
import requests
import json
from datetime import datetime

BASE_URL = "http://localhost:8000"
API_VERSION = "/api/v1"

# Test data
ADMIN_USERNAME = "admin"
ADMIN_PASSWORD = "Password123!"
PATIENT_ID = 13
ADMISSION_ID = 3
TEST_NAME = "Brain ct scan"
TEST_PRICE = 100.0

class APITester:
    def __init__(self, base_url, api_version):
        self.base_url = base_url
        self.api_version = api_version
        self.token = None
        self.session = requests.Session()
        
    def log(self, title, message):
        print(f"\n{'='*70}")
        print(f"[{datetime.now().strftime('%H:%M:%S')}] {title}")
        print('='*70)
        print(message)
        
    def api_call(self, method, endpoint, data=None, headers=None):
        url = f"{self.base_url}{self.api_version}{endpoint}"
        
        # Add auth token if available
        if headers is None:
            headers = {}
        if self.token and "Authorization" not in headers:
            headers["Authorization"] = f"Bearer {self.token}"
            
        headers["Content-Type"] = "application/json"
        
        try:
            if method == "POST":
                resp = self.session.post(url, json=data, headers=headers, timeout=10)
            elif method == "PUT":
                resp = self.session.put(url, json=data, headers=headers, timeout=10)
            elif method == "PATCH":
                resp = self.session.patch(url, json=data, headers=headers, timeout=10)
            else:  # GET
                resp = self.session.get(url, headers=headers, timeout=10)
            
            return resp
        except requests.exceptions.Timeout:
            print(f"[TIMEOUT] Request to {url} timed out")
            return None
        except requests.exceptions.ConnectionError as e:
            print(f"[CONNECTION ERROR] Failed to connect to {url}: {e}")
            return None
        except Exception as e:
            print(f"[ERROR] API call failed: {e}")
            return None
    
    def test_authentication(self):
        """Step 1: Get authentication token"""
        self.log("Step 1: Authenticate with Admin", f"Username: {ADMIN_USERNAME}")
        
        resp = self.api_call("POST", "/auth/login/", 
            data={"username": ADMIN_USERNAME, "password": ADMIN_PASSWORD},
            headers={"Content-Type": "application/json"})
        
        if resp and resp.status_code == 200:
            data = resp.json()
            self.token = data.get("access")
            self.log("✓ AUTHENTICATION SUCCESSFUL", f"Token received: {self.token[:20]}...")
            return True
        else:
            self.log("✗ AUTHENTICATION FAILED", 
                f"Status: {resp.status_code if resp else 'N/A'}\n{resp.text if resp else 'No response'}")
            return False
    
    def test_create_imaging_order(self):
        """Step 2: Create imaging order for IPD patient"""
        self.log("Step 2: Create Imaging Order for IPD Patient",
            f"Patient ID: {PATIENT_ID}\nAdmission ID: {ADMISSION_ID}\nTest: {TEST_NAME}")
        
        data = {
            "patient": PATIENT_ID,
            "admission": ADMISSION_ID,
            "test_name": TEST_NAME
        }
        
        resp = self.api_call("POST", "/imaging-orders/", data=data)
        
        if resp and resp.status_code in [200, 201]:
            self.order = resp.json()
            self.log("✓ IMAGING ORDER CREATED", json.dumps(self.order, indent=2))
            return True
        else:
            self.log("✗ FAILED TO CREATE IMAGING ORDER",
                f"Status: {resp.status_code if resp else 'N/A'}\n{resp.text if resp else 'No response'}")
            return False
    
    def test_bill_created(self):
        """Step 3: Verify bill was created"""
        self.log("Step 3: Verify Bill Creation",
            f"Order ID: {self.order.get('id')}")
        
        # Get order details
        resp = self.api_call("GET", f"/imaging-orders/{self.order['id']}/")
        
        if resp and resp.status_code == 200:
            order_data = resp.json()
            bill_id = order_data.get("bill")
            
            if bill_id:
                # Get bill details
                resp = self.api_call("GET", f"/bills/{bill_id}/")
                if resp and resp.status_code == 200:
                    self.bill = resp.json()
                    self.log("✓ BILL FOUND", json.dumps(self.bill, indent=2))
                    return True
            else:
                self.log("✗ NO BILL ASSOCIATED", "Order has no bill reference")
                return False
        else:
            self.log("✗ FAILED TO RETRIEVE ORDER",
                f"Status: {resp.status_code if resp else 'N/A'}")
            return False
    
    def test_mark_bill_paid(self):
        """Step 4: Mark bill as paid"""
        self.log("Step 4: Mark Bill as Paid",
            f"Bill ID: {self.bill.get('id')}")
        
        data = {"status": "paid"}
        resp = self.api_call("PATCH", f"/bills/{self.bill['id']}/", data=data)
        
        if resp and resp.status_code == 200:
            updated_bill = resp.json()
            self.log("✓ BILL MARKED AS PAID", json.dumps(updated_bill, indent=2))
            return True
        else:
            self.log("✗ FAILED TO UPDATE BILL",
                f"Status: {resp.status_code if resp else 'N/A'}\n{resp.text if resp else 'No response'}")
            return False
    
    def test_order_status_after_payment(self):
        """Step 5: Verify order status is now 'ordered'"""
        self.log("Step 5: Verify Order Status After Payment",
            f"Expected Status: ordered")
        
        resp = self.api_call("GET", f"/imaging-orders/{self.order['id']}/")
        
        if resp and resp.status_code == 200:
            order_data = resp.json()
            status = order_data.get("status")
            self.log(f"✓ ORDER STATUS: {status.upper()}", json.dumps(order_data, indent=2))
            return status == "ordered"
        else:
            self.log("✗ FAILED TO RETRIEVE ORDER",
                f"Status: {resp.status_code if resp else 'N/A'}")
            return False
    
    def test_submit_imaging_result(self):
        """Step 6: Submit imaging result"""
        self.log("Step 6: Submit Imaging Result",
            f"Order ID: {self.order.get('id')}")
        
        result_data = {
            "order_id": self.order["id"],
            "findings": "Normal brain imaging. No acute abnormalities detected. Ventricles and sulci are symmetric and normal in size. No mass effect or midline shift.",
            "clinical_impression": "Normal CT brain",
            "image_url": "https://example.com/images/imaging-result-123.jpg"
        }
        
        resp = self.api_call("POST", "/imaging-results/", data=result_data)
        
        if resp and resp.status_code in [200, 201]:
            self.result = resp.json()
            self.log("✓ IMAGING RESULT SUBMITTED", json.dumps(self.result, indent=2))
            return True
        else:
            self.log("✗ FAILED TO SUBMIT RESULT",
                f"Status: {resp.status_code if resp else 'N/A'}\n{resp.text if resp else 'No response'}")
            return False
    
    def test_order_status_after_result(self):
        """Step 7: Verify order status is now 'resulted'"""
        self.log("Step 7: Verify Order Status After Result Submission",
            f"Expected Status: resulted")
        
        resp = self.api_call("GET", f"/imaging-orders/{self.order['id']}/")
        
        if resp and resp.status_code == 200:
            order_data = resp.json()
            status = order_data.get("status")
            self.log(f"✓ ORDER STATUS: {status.upper()}", json.dumps(order_data, indent=2))
            return status == "resulted"
        else:
            self.log("✗ FAILED TO RETRIEVE ORDER",
                f"Status: {resp.status_code if resp else 'N/A'}")
            return False
    
    def test_retrieve_result(self):
        """Step 8: Retrieve and display imaging result"""
        self.log("Step 8: Retrieve Imaging Result",
            f"Result ID: {self.result.get('id') if hasattr(self, 'result') else 'N/A'}")
        
        if not hasattr(self, 'result') or not self.result.get('id'):
            self.log("✗ NO RESULT TO RETRIEVE", "Result was not created")
            return False
        
        resp = self.api_call("GET", f"/imaging-results/{self.result['id']}/")
        
        if resp and resp.status_code == 200:
            result_data = resp.json()
            self.log("✓ IMAGING RESULT RETRIEVED", json.dumps(result_data, indent=2))
            return True
        else:
            self.log("✗ FAILED TO RETRIEVE RESULT",
                f"Status: {resp.status_code if resp else 'N/A'}")
            return False
    
    def run_all_tests(self):
        """Run complete workflow test"""
        print("\n" + "="*70)
        print("IPD IMAGING WORKFLOW - COMPREHENSIVE TEST")
        print("="*70)
        
        results = {}
        
        # Run tests in sequence
        results['authentication'] = self.test_authentication()
        if not results['authentication']:
            self.log("FATAL ERROR", "Could not authenticate. Stopping tests.")
            return results
        
        results['create_order'] = self.test_create_imaging_order()
        if not results['create_order']:
            self.log("FATAL ERROR", "Could not create order. Stopping tests.")
            return results
        
        results['bill_created'] = self.test_bill_created()
        results['status_awaiting_payment'] = (self.bill.get('status') == 'unpaid' 
                                              and self.order.get('status') == 'awaiting_payment')
        
        results['mark_paid'] = self.test_mark_bill_paid()
        results['status_ordered'] = self.test_order_status_after_payment()
        
        results['submit_result'] = self.test_submit_imaging_result()
        results['status_resulted'] = self.test_order_status_after_result()
        
        results['retrieve_result'] = self.test_retrieve_result()
        
        # Print summary
        self.print_summary(results)
        
        return results
    
    def print_summary(self, results):
        """Print test results summary"""
        self.log("TEST SUMMARY", "")
        
        status_map = {
            'authentication': '✓ Authentication successful',
            'create_order': '✓ Imaging order created',
            'bill_created': '✓ Bill created for order',
            'status_awaiting_payment': '✓ Initial status: awaiting_payment',
            'mark_paid': '✓ Bill marked as paid',
            'status_ordered': '✓ Order status changed to: ordered',
            'submit_result': '✓ Imaging result submitted',
            'status_resulted': '✓ Order status changed to: resulted',
            'retrieve_result': '✓ Result retrieved successfully'
        }
        
        for test, passed in results.items():
            status = status_map.get(test, test)
            symbol = "✓" if passed else "✗"
            print(f"  {symbol} {status}")
        
        passed_count = sum(1 for v in results.values() if v)
        total_count = len(results)
        
        print(f"\nTotal: {passed_count}/{total_count} tests passed")
        
        if passed_count == total_count:
            print("\n🎉 ALL TESTS PASSED! IPD IMAGING WORKFLOW IS WORKING CORRECTLY")
        else:
            print("\n⚠️  SOME TESTS FAILED. CHECK LOGS ABOVE FOR DETAILS")


if __name__ == "__main__":
    tester = APITester(BASE_URL, API_VERSION)
    tester.run_all_tests()
