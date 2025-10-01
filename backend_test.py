import requests
import sys
import json
from datetime import datetime, date, timedelta
from typing import Dict, Any

class DigitalDoctorAPITester:
    def __init__(self, base_url="https://appointdoc-9.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name: str, method: str, endpoint: str, expected_status: int, data: Dict = None, params: Dict = None) -> tuple:
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)
            else:
                raise ValueError(f"Unsupported method: {method}")

            success = response.status_code == expected_status
            response_data = {}
            
            try:
                response_data = response.json()
            except:
                response_data = {"raw_response": response.text}

            details = f"Status: {response.status_code}, Expected: {expected_status}"
            if not success:
                details += f", Response: {response_data}"
            
            self.log_test(name, success, details)
            return success, response_data

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test API root endpoint"""
        return self.run_test("API Root", "GET", "", 200)

    def test_seed_data(self):
        """Test seeding sample data"""
        return self.run_test("Seed Sample Data", "POST", "seed-data", 200)

    def test_get_doctors(self):
        """Test getting all doctors"""
        return self.run_test("Get All Doctors", "GET", "doctors", 200)

    def test_get_specializations(self):
        """Test getting specializations"""
        return self.run_test("Get Specializations", "GET", "specializations", 200)

    def test_get_locations(self):
        """Test getting locations"""
        return self.run_test("Get Locations", "GET", "locations", 200)

    def test_search_doctors(self):
        """Test doctor search functionality"""
        # Test search by name
        success1, _ = self.run_test("Search Doctors by Name", "GET", "doctors", 200, params={"search": "Sarah"})
        
        # Test filter by specialization
        success2, _ = self.run_test("Filter by Specialization", "GET", "doctors", 200, params={"specialization": "Dermatologist"})
        
        # Test filter by location
        success3, _ = self.run_test("Filter by Location", "GET", "doctors", 200, params={"location": "Mumbai"})
        
        return success1 and success2 and success3

    def test_get_specific_doctor(self):
        """Test getting a specific doctor"""
        # First get all doctors to get a valid ID
        success, doctors_data = self.run_test("Get Doctors for ID Test", "GET", "doctors", 200)
        
        if success and doctors_data and len(doctors_data) > 0:
            doctor_id = doctors_data[0]['id']
            return self.run_test("Get Specific Doctor", "GET", f"doctors/{doctor_id}", 200)
        else:
            self.log_test("Get Specific Doctor", False, "No doctors found to test with")
            return False, {}

    def test_appointment_booking(self):
        """Test appointment booking workflow"""
        # First get a doctor to book with
        success, doctors_data = self.run_test("Get Doctors for Booking", "GET", "doctors", 200)
        
        if not success or not doctors_data or len(doctors_data) == 0:
            self.log_test("Appointment Booking", False, "No doctors available for booking")
            return False, {}

        doctor = doctors_data[0]
        
        # Create appointment data
        tomorrow = (datetime.now() + timedelta(days=1)).date()
        appointment_data = {
            "doctor_id": doctor['id'],
            "doctor_name": doctor['name'],
            "patient_name": "Test Patient",
            "patient_email": "test@example.com",
            "patient_phone": "+1234567890",
            "appointment_date": tomorrow.isoformat(),
            "appointment_time": "10:00"
        }
        
        # Test booking
        success, booking_response = self.run_test("Book Appointment", "POST", "appointments", 200, data=appointment_data)
        
        if success and 'id' in booking_response:
            appointment_id = booking_response['id']
            
            # Test getting appointments
            self.run_test("Get Appointments by Email", "GET", "appointments", 200, params={"patient_email": "test@example.com"})
            
            # Test cancelling appointment
            self.run_test("Cancel Appointment", "DELETE", f"appointments/{appointment_id}", 200)
            
            return True
        
        return False

    def test_appointment_conflict(self):
        """Test appointment conflict detection"""
        # Get a doctor
        success, doctors_data = self.run_test("Get Doctors for Conflict Test", "GET", "doctors", 200)
        
        if not success or not doctors_data:
            self.log_test("Appointment Conflict Test", False, "No doctors available")
            return False

        doctor = doctors_data[0]
        tomorrow = (datetime.now() + timedelta(days=1)).date()
        
        # Book first appointment
        appointment_data = {
            "doctor_id": doctor['id'],
            "doctor_name": doctor['name'],
            "patient_name": "Patient 1",
            "patient_email": "patient1@example.com",
            "patient_phone": "+1111111111",
            "appointment_date": tomorrow.isoformat(),
            "appointment_time": "11:00"
        }
        
        success1, response1 = self.run_test("Book First Appointment", "POST", "appointments", 200, data=appointment_data)
        
        if success1:
            # Try to book conflicting appointment
            conflicting_data = appointment_data.copy()
            conflicting_data.update({
                "patient_name": "Patient 2",
                "patient_email": "patient2@example.com",
                "patient_phone": "+2222222222"
            })
            
            success2, response2 = self.run_test("Book Conflicting Appointment", "POST", "appointments", 400, data=conflicting_data)
            
            # Clean up - cancel first appointment
            if 'id' in response1:
                self.run_test("Cleanup First Appointment", "DELETE", f"appointments/{response1['id']}", 200)
            
            return success2
        
        return False

    def test_nlp_processing(self):
        """Test NLP functionality"""
        test_messages = [
            "Book me an appointment with a dermatologist tomorrow at 5 PM",
            "Find cardiologists in Mumbai",
            "Cancel my appointment with Dr. Sharma",
            "Show me available slots for Dr. Patel"
        ]
        
        all_success = True
        for message in test_messages:
            nlp_data = {"message": message}
            success, response = self.run_test(f"NLP Process: '{message[:30]}...'", "POST", "nlp/process", 200, data=nlp_data)
            
            if success:
                # Check if response has expected structure
                if 'response' not in response or 'parsed_intent' not in response or 'success' not in response:
                    self.log_test(f"NLP Response Structure for '{message[:20]}...'", False, "Missing required fields in response")
                    all_success = False
                else:
                    self.log_test(f"NLP Response Structure for '{message[:20]}...'", True, "")
            else:
                all_success = False
        
        return all_success

    def test_error_handling(self):
        """Test error handling"""
        # Test non-existent doctor
        success1, _ = self.run_test("Get Non-existent Doctor", "GET", "doctors/invalid-id", 404)
        
        # Test invalid appointment data
        invalid_appointment = {
            "doctor_id": "invalid-id",
            "doctor_name": "Invalid Doctor",
            "patient_name": "Test",
            "patient_email": "invalid-email",
            "patient_phone": "123",
            "appointment_date": "invalid-date",
            "appointment_time": "invalid-time"
        }
        success2, _ = self.run_test("Book with Invalid Data", "POST", "appointments", 404, data=invalid_appointment)
        
        # Test cancel non-existent appointment
        success3, _ = self.run_test("Cancel Non-existent Appointment", "DELETE", "appointments/invalid-id", 404)
        
        return success1 and success2 and success3

    def run_all_tests(self):
        """Run all tests"""
        print("🚀 Starting Digital Doctor API Tests...")
        print(f"Testing against: {self.base_url}")
        print("=" * 60)
        
        # Test basic connectivity
        self.test_root_endpoint()
        
        # Seed data first
        self.test_seed_data()
        
        # Test doctor endpoints
        self.test_get_doctors()
        self.test_get_specializations()
        self.test_get_locations()
        self.test_search_doctors()
        self.test_get_specific_doctor()
        
        # Test appointment functionality
        self.test_appointment_booking()
        self.test_appointment_conflict()
        
        # Test NLP functionality
        self.test_nlp_processing()
        
        # Test error handling
        self.test_error_handling()
        
        # Print summary
        print("\n" + "=" * 60)
        print(f"📊 Test Summary: {self.tests_passed}/{self.tests_run} tests passed")
        print(f"Success Rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("⚠️  Some tests failed. Check the details above.")
            return 1

def main():
    tester = DigitalDoctorAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())