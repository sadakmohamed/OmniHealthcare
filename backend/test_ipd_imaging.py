#!/usr/bin/env python
import os
import sys
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from core.models import InpatientAdmission, ImagingTest, User, Organization, ImagingOrder, Bill, ImagingResult
from django.utils import timezone
from datetime import timedelta

print("=" * 70)
print("IPD IMAGING WORKFLOW TEST")
print("=" * 70)

# Step 1: Check organization
org = Organization.objects.first()
print(f"\n[1] Organization: {org}")

# Step 2: Check admissions
admissions = InpatientAdmission.objects.filter(discharged_at__isnull=True)
print(f"\n[2] Active Admissions (not discharged): {admissions.count()}")
active_admission = None
for adm in admissions[:5]:
    patient_name = f"{adm.patient.first_name} {adm.patient.last_name}"
    print(f"    - Admission ID: {adm.id}, Patient: {patient_name}, Admitted: {adm.admitted_at}")
    if not active_admission:
        active_admission = adm

# Step 3: Check imaging tests
tests = ImagingTest.objects.all()
print(f"\n[3] Available Imaging Tests: {tests.count()}")
test_to_order = None
for test in tests[:10]:
    print(f"    - {test.name}: Rs. {test.price_cents / 100}")
    if not test_to_order:
        test_to_order = test

# Step 4: Check admin user
admin = User.objects.filter(username='admin').first()
print(f"\n[4] Admin User: {admin}")
if admin:
    print(f"    Organization: {admin.organization}")
    print(f"    Role: {admin.role}")

# Step 5: Try to get token for admin
print("\n" + "=" * 70)
print("TESTING API ENDPOINTS")
print("=" * 70)

print(f"\nAdmin credentials:")
print(f"  Username: admin")
print(f"  Password: Password123!")
print(f"\nServer should be running at: http://localhost:8000")

# Display info needed for curl tests
if active_admission and test_to_order:
    print(f"\n[TEST PARAMETERS]")
    print(f"  Patient ID: {active_admission.patient.id}")
    patient_name = f"{active_admission.patient.first_name} {active_admission.patient.last_name}"
    print(f"  Patient Name: {patient_name}")
    print(f"  Admission ID: {active_admission.id}")
    print(f"  Test Name: {test_to_order.name}")
    print(f"  Test Price: Rs. {test_to_order.price_cents / 100}")
else:
    print("\n[WARNING] No active admissions or imaging tests found!")
    sys.exit(1)
