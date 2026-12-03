#!/usr/bin/env python
import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from core.models import Patient, ImagingTest, ImagingOrder, User
from core.serializers import ImagingOrderSerializer

# Try to create an order through the serializer
patient = Patient.objects.get(id=17)

payload = {
    'patient': 17,
    'test_name': 'Neck Ultrasound'
}

ser = ImagingOrderSerializer(data=payload)
print("Serializer is valid:", ser.is_valid())
if not ser.is_valid():
    print("Errors:", ser.errors)
else:
    print("Validated data keys:", list(ser.validated_data.keys()))
    print("Patient type:", type(ser.validated_data.get('patient')))
    print("Test name:", ser.validated_data.get('test_name'))
