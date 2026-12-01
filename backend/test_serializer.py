#!/usr/bin/env python
import os
import sys
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from core.models import ImagingOrder, Patient, InpatientAdmission, ImagingTest, User, Organization
from core.serializers import ImagingOrderSerializer
from rest_framework.test import APIRequestFactory
from rest_framework_simplejwt.tokens import RefreshToken

# Get test data
patient = Patient.objects.get(id=13)
admission = InpatientAdmission.objects.get(id=3)
test = ImagingTest.objects.filter(name__iexact="Brain ct scan").first()
admin = User.objects.get(username="admin")

print(f"Patient: {patient}")
print(f"Admission: {admission}")
print(f"Test: {test}")
print(f"Admin: {admin}")

# Create a request with the admin user
factory = APIRequestFactory()
request = factory.post('/api/v1/imaging-orders/', 
    data={
        "patient": patient.id,
        "admission": admission.id,
        "test_name": test.name
    },
    format='json'
)
request.user = admin

# Try to serialize
serializer = ImagingOrderSerializer(
    data={
        "patient": patient.id,
        "admission": admission.id,
        "test_name": test.name
    }
)

print(f"\nSerializer is valid: {serializer.is_valid()}")
if not serializer.is_valid():
    print(f"Errors: {serializer.errors}")
else:
    print(f"Validated data: {serializer.validated_data}")
    print("Keys in validated_data:", serializer.validated_data.keys())
