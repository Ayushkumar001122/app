from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, date, time, timezone, timedelta
from emergentintegrations.llm.chat import LlmChat, UserMessage
import re
import json


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Initialize LLM Chat
llm_api_key = os.environ['EMERGENT_LLM_KEY']


# Helper functions for MongoDB serialization
def prepare_for_mongo(data):
    if isinstance(data, dict):
        for key, value in data.items():
            if isinstance(value, date) and not isinstance(value, datetime):
                data[key] = value.isoformat()
            elif isinstance(value, time):
                data[key] = value.strftime('%H:%M:%S')
            elif isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_from_mongo(item):
    if isinstance(item, dict):
        for key, value in item.items():
            if key.endswith('_date') and isinstance(value, str):
                try:
                    item[key] = datetime.fromisoformat(value).date()
                except:
                    pass
            elif key.endswith('_time') and isinstance(value, str):
                try:
                    item[key] = datetime.strptime(value, '%H:%M:%S').time()
                except:
                    pass
    return item


# Define Models
class Doctor(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    specialization: str
    location: str
    experience: str
    rating: float
    image_url: str
    available_days: List[str]
    available_times: List[str]
    bio: str

class DoctorCreate(BaseModel):
    name: str
    specialization: str
    location: str
    experience: str
    rating: float
    image_url: str
    available_days: List[str]
    available_times: List[str]
    bio: str

class Appointment(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    doctor_id: str
    doctor_name: str
    patient_name: str
    patient_email: str
    patient_phone: str
    appointment_date: date
    appointment_time: time
    status: str = "scheduled"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AppointmentCreate(BaseModel):
    doctor_id: str
    doctor_name: str
    patient_name: str
    patient_email: str
    patient_phone: str
    appointment_date: date
    appointment_time: time

class NLPRequest(BaseModel):
    message: str

class NLPResponse(BaseModel):
    response: str
    parsed_intent: Dict[str, Any]
    success: bool


# Routes
@api_router.get("/")
async def root():
    return {"message": "Digital Doctor Appointment API"}

@api_router.get("/doctors", response_model=List[Doctor])
async def get_doctors(
    specialization: Optional[str] = Query(None),
    location: Optional[str] = Query(None),
    search: Optional[str] = Query(None)
):
    """Get all doctors with optional filtering"""
    query = {}
    
    if specialization:
        query["specialization"] = {"$regex": specialization, "$options": "i"}
    
    if location:
        query["location"] = {"$regex": location, "$options": "i"}
    
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"specialization": {"$regex": search, "$options": "i"}},
            {"location": {"$regex": search, "$options": "i"}}
        ]
    
    doctors = await db.doctors.find(query).to_list(length=None)
    return [Doctor(**doctor) for doctor in doctors]

@api_router.get("/doctors/{doctor_id}", response_model=Doctor)
async def get_doctor(doctor_id: str):
    """Get a specific doctor by ID"""
    doctor = await db.doctors.find_one({"id": doctor_id})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    return Doctor(**doctor)

@api_router.get("/specializations")
async def get_specializations():
    """Get all unique specializations"""
    specializations = await db.doctors.distinct("specialization")
    return {"specializations": specializations}

@api_router.get("/locations")
async def get_locations():
    """Get all unique locations"""
    locations = await db.doctors.distinct("location")
    return {"locations": locations}

@api_router.post("/appointments", response_model=Appointment)
async def create_appointment(appointment: AppointmentCreate):
    """Create a new appointment"""
    
    # Check if doctor exists
    doctor = await db.doctors.find_one({"id": appointment.doctor_id})
    if not doctor:
        raise HTTPException(status_code=404, detail="Doctor not found")
    
    # Check for scheduling conflicts
    existing = await db.appointments.find_one({
        "doctor_id": appointment.doctor_id,
        "appointment_date": appointment.appointment_date.isoformat(),
        "appointment_time": appointment.appointment_time.strftime('%H:%M:%S'),
        "status": {"$ne": "cancelled"}
    })
    
    if existing:
        raise HTTPException(status_code=400, detail="Time slot already booked")
    
    # Create appointment
    appointment_dict = appointment.dict()
    appointment_obj = Appointment(**appointment_dict)
    appointment_data = prepare_for_mongo(appointment_obj.dict())
    
    await db.appointments.insert_one(appointment_data)
    return appointment_obj

@api_router.get("/appointments", response_model=List[Appointment])
async def get_appointments(
    patient_email: Optional[str] = Query(None),
    doctor_id: Optional[str] = Query(None),
    status: Optional[str] = Query(None)
):
    """Get appointments with optional filtering"""
    query = {}
    
    if patient_email:
        query["patient_email"] = patient_email
    
    if doctor_id:
        query["doctor_id"] = doctor_id
        
    if status:
        query["status"] = status
    
    appointments = await db.appointments.find(query).to_list(length=None)
    return [Appointment(**parse_from_mongo(appointment)) for appointment in appointments]

@api_router.delete("/appointments/{appointment_id}")
async def cancel_appointment(appointment_id: str):
    """Cancel an appointment"""
    result = await db.appointments.update_one(
        {"id": appointment_id},
        {"$set": {"status": "cancelled"}}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    
    return {"message": "Appointment cancelled successfully"}

@api_router.post("/nlp/process", response_model=NLPResponse)
async def process_nlp_request(request: NLPRequest):
    """Process natural language requests for appointment booking"""
    try:
        chat = LlmChat(
            api_key=llm_api_key,
            session_id=f"nlp-session-{uuid.uuid4()}",
            system_message="""You are an AI assistant for a doctor appointment booking system. 
            Parse user requests and extract relevant information for booking or managing appointments.
            
            Always respond in this JSON format:
            {
                "intent": "book" | "cancel" | "search" | "info",
                "specialization": "extracted specialization if mentioned",
                "date": "YYYY-MM-DD format if mentioned",
                "time": "HH:MM format if mentioned", 
                "doctor_name": "doctor name if mentioned",
                "location": "location if mentioned",
                "patient_info": {"name": "", "email": "", "phone": ""},
                "response_message": "A helpful response to the user"
            }
            
            Examples:
            - "Book me an appointment with a dermatologist tomorrow at 5 PM" 
            - "Cancel my appointment with Dr. Sharma"
            - "Find cardiologists in Mumbai"
            - "Show me available slots for Dr. Patel"
            """
        ).with_model("openai", "gpt-5")
        
        user_message = UserMessage(text=request.message)
        response = await chat.send_message(user_message)
        
        # Try to parse JSON response
        try:
            parsed = json.loads(response)
            return NLPResponse(
                response=parsed.get("response_message", response),
                parsed_intent=parsed,
                success=True
            )
        except json.JSONDecodeError:
            # Fallback if response isn't JSON
            return NLPResponse(
                response=response,
                parsed_intent={"intent": "unknown", "response_message": response},
                success=True
            )
            
    except Exception as e:
        return NLPResponse(
            response=f"I'm having trouble processing your request. Please try again or use the booking form.",
            parsed_intent={"intent": "error", "error": str(e)},
            success=False
        )

@api_router.post("/seed-data")
async def seed_data():
    """Seed database with sample doctors"""
    
    # Check if data already exists
    existing_doctors = await db.doctors.count_documents({})
    if existing_doctors > 0:
        return {"message": "Data already seeded"}
    
    sample_doctors = [
        {
            "id": str(uuid.uuid4()),
            "name": "Dr. Sarah Johnson",
            "specialization": "Dermatologist",
            "location": "Mumbai",
            "experience": "8 years",
            "rating": 4.8,
            "image_url": "https://images.unsplash.com/photo-1638202993928-7267aad84c31?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwxfHxkb2N0b3J8ZW58MHx8fHwxNzU5MzA2NjgyfDA&ixlib=rb-4.1.0&q=85",
            "available_days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            "available_times": ["09:00", "10:00", "11:00", "14:00", "15:00", "16:00"],
            "bio": "Specialized in treating skin conditions and cosmetic dermatology with extensive experience in advanced treatments."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Dr. Michael Chen",
            "specialization": "Cardiologist",
            "location": "Delhi",
            "experience": "12 years",
            "rating": 4.9,
            "image_url": "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHwyfHxkb2N0b3J8ZW58MHx8fHwxNzU5MzA2NjgyfDA&ixlib=rb-4.1.0&q=85",
            "available_days": ["Monday", "Wednesday", "Friday", "Saturday"],
            "available_times": ["09:00", "10:30", "11:30", "14:30", "15:30"],
            "bio": "Expert in cardiovascular diseases and interventional cardiology with focus on preventive care."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Dr. Priya Sharma",
            "specialization": "Pediatrician",
            "location": "Bangalore",
            "experience": "10 years",
            "rating": 4.7,
            "image_url": "https://images.unsplash.com/photo-1622253692010-333f2da6031d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDF8MHwxfHNlYXJjaHw0fHxkb2N0b3J8ZW58MHx8fHwxNzU5MzA2NjgyfDA&ixlib=rb-4.1.0&q=85",
            "available_days": ["Tuesday", "Thursday", "Friday", "Saturday"],
            "available_times": ["10:00", "11:00", "12:00", "15:00", "16:00"],
            "bio": "Dedicated to providing comprehensive healthcare for children from infancy through adolescence."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Dr. Robert Williams",
            "specialization": "Orthopedic",
            "location": "Mumbai",
            "experience": "15 years",
            "rating": 4.6,
            "image_url": "https://images.pexels.com/photos/356040/pexels-photo-356040.jpeg",
            "available_days": ["Monday", "Tuesday", "Wednesday", "Friday"],
            "available_times": ["08:30", "09:30", "11:00", "14:00", "15:30"],
            "bio": "Specialized in joint replacements, sports medicine, and minimally invasive orthopedic procedures."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Dr. Lisa Anderson",
            "specialization": "Neurologist",
            "location": "Delhi",
            "experience": "14 years",
            "rating": 4.8,
            "image_url": "https://images.unsplash.com/photo-1576091160550-2173dba999ef?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwxfHxoZWFsdGhjYXJlfGVufDB8fHx8MTc1OTMyNDMyNnww&ixlib=rb-4.1.0&q=85",
            "available_days": ["Monday", "Wednesday", "Thursday", "Saturday"],
            "available_times": ["09:00", "10:00", "11:00", "13:00", "14:00"],
            "bio": "Expert in treating neurological disorders including stroke, epilepsy, and neurodegenerative diseases."
        },
        {
            "id": str(uuid.uuid4()),
            "name": "Dr. Ahmed Khan",
            "specialization": "Psychiatrist",
            "location": "Bangalore",
            "experience": "9 years",
            "rating": 4.5,
            "image_url": "https://images.unsplash.com/photo-1579684385127-1ef15d508118?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2MzR8MHwxfHNlYXJjaHwzfHxoZWFsdGhjYXJlfGVufDB8fHx8MTc1OTMyNDMyNnww&ixlib=rb-4.1.0&q=85",
            "available_days": ["Tuesday", "Wednesday", "Thursday", "Friday"],
            "available_times": ["10:00", "11:00", "14:00", "15:00", "16:00"],
            "bio": "Specialized in mental health disorders, anxiety, depression, and cognitive behavioral therapy."
        }
    ]
    
    await db.doctors.insert_many(sample_doctors)
    return {"message": "Sample data seeded successfully"}


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()