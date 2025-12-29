from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Helper function to convert ObjectId
def str_id(obj):
    if obj and '_id' in obj:
        obj['_id'] = str(obj['_id'])
    return obj

# ========== MODELS ==========

class UserRegister(BaseModel):
    name: str
    phone: str
    age: Optional[int] = None
    qualification: Optional[str] = None  # 10th, 12th, Graduate, Post-Graduate
    state: Optional[str] = None
    interests: List[str] = []  # SSC, Banking, Railway, Teaching, Defence

class User(BaseModel):
    id: str
    name: str
    phone: str
    age: Optional[int] = None
    qualification: Optional[str] = None
    state: Optional[str] = None
    interests: List[str] = []
    created_at: datetime

class Exam(BaseModel):
    id: str
    name: str
    category: str  # SSC, Banking, Railway, Teaching, Defence, State
    qualification_required: str
    age_limit: Optional[str] = None
    state: Optional[str] = None  # All-India or specific state
    official_url: str
    logo: Optional[str] = None
    active: bool = True
    description: Optional[str] = None

class Notice(BaseModel):
    id: str
    exam_id: str
    type: str  # form_open, admit_card, exam_date, result, last_date
    title: str
    url: str
    published_at: datetime
    last_updated_at: datetime
    content_hash: str

class Subscription(BaseModel):
    id: str
    user_id: str
    exam_id: str
    notification_enabled: bool = True
    created_at: datetime

class Alert(BaseModel):
    id: str
    user_id: str
    exam_id: str
    exam_name: str
    notice_type: str
    title: str
    message: str
    url: str
    is_read: bool = False
    created_at: datetime

# ========== ROUTES ==========

@api_router.post("/auth/register", response_model=User)
async def register_user(user_data: UserRegister):
    # Check if user exists
    existing = await db.users.find_one({"phone": user_data.phone})
    if existing:
        return str_id(existing)
    
    user_dict = user_data.model_dump()
    user_dict["created_at"] = datetime.utcnow()
    result = await db.users.insert_one(user_dict)
    user_dict["_id"] = result.inserted_id
    user_dict["id"] = str(result.inserted_id)
    return user_dict

@api_router.get("/auth/user/{phone}", response_model=User)
async def get_user(phone: str):
    user = await db.users.find_one({"phone": phone})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user = str_id(user)
    user["id"] = user["_id"]
    return user

@api_router.get("/exams")
async def get_exams(
    category: Optional[str] = None,
    qualification: Optional[str] = None,
    state: Optional[str] = None,
    search: Optional[str] = None
):
    query = {"active": True}
    
    if category:
        query["category"] = category
    if qualification:
        query["qualification_required"] = qualification
    if state:
        query["$or"] = [{"state": state}, {"state": "All-India"}]
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    
    exams = await db.exams.find(query).to_list(1000)
    return [str_id(exam) for exam in exams]

@api_router.get("/exams/{exam_id}")
async def get_exam_details(exam_id: str):
    exam = await db.exams.find_one({"_id": ObjectId(exam_id)})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    return str_id(exam)

@api_router.get("/exams/{exam_id}/notices")
async def get_exam_notices(exam_id: str):
    notices = await db.notices.find({"exam_id": exam_id}).sort("published_at", -1).to_list(100)
    return [str_id(notice) for notice in notices]

@api_router.post("/subscriptions")
async def subscribe_to_exam(user_id: str, exam_id: str):
    # Check if already subscribed
    existing = await db.subscriptions.find_one({"user_id": user_id, "exam_id": exam_id})
    if existing:
        return {"message": "Already subscribed", "subscription_id": str(existing["_id"])}
    
    subscription = {
        "user_id": user_id,
        "exam_id": exam_id,
        "notification_enabled": True,
        "created_at": datetime.utcnow()
    }
    result = await db.subscriptions.insert_one(subscription)
    return {"message": "Subscribed successfully", "subscription_id": str(result.inserted_id)}

@api_router.delete("/subscriptions/{user_id}/{exam_id}")
async def unsubscribe(user_id: str, exam_id: str):
    result = await db.subscriptions.delete_one({"user_id": user_id, "exam_id": exam_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Subscription not found")
    return {"message": "Unsubscribed successfully"}

@api_router.get("/user/{user_id}/subscriptions")
async def get_user_subscriptions(user_id: str):
    subscriptions = await db.subscriptions.find({"user_id": user_id}).to_list(1000)
    exam_ids = [ObjectId(sub["exam_id"]) for sub in subscriptions]
    exams = await db.exams.find({"_id": {"$in": exam_ids}}).to_list(1000)
    return [str_id(exam) for exam in exams]

@api_router.get("/user/{user_id}/alerts")
async def get_user_alerts(user_id: str, limit: int = 50):
    alerts = await db.alerts.find({"user_id": user_id}).sort("created_at", -1).limit(limit).to_list(limit)
    return [str_id(alert) for alert in alerts]

@api_router.post("/alerts/{alert_id}/read")
async def mark_alert_read(alert_id: str):
    result = await db.alerts.update_one(
        {"_id": ObjectId(alert_id)},
        {"$set": {"is_read": True}}
    )
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="Alert not found")
    return {"message": "Alert marked as read"}

@api_router.get("/categories")
async def get_categories():
    return [
        {"id": "SSC", "name": "SSC (Staff Selection Commission)", "icon": "briefcase"},
        {"id": "Banking", "name": "Banking Exams", "icon": "bank"},
        {"id": "Railway", "name": "Railway Exams", "icon": "train"},
        {"id": "Teaching", "name": "Teaching Jobs", "icon": "school"},
        {"id": "Defence", "name": "Defence & Forces", "icon": "shield"},
        {"id": "State", "name": "State Government", "icon": "account-balance"}
    ]

@api_router.get("/states")
async def get_states():
    return [
        "All-India", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", 
        "Chhattisgarh", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", 
        "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh", "Maharashtra", 
        "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab", 
        "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", 
        "Uttar Pradesh", "Uttarakhand", "West Bengal"
    ]

# Seed data endpoint
@api_router.post("/seed-data")
async def seed_data():
    # Check if data already exists
    existing_exams = await db.exams.count_documents({})
    if existing_exams > 0:
        return {"message": "Data already seeded"}
    
    # Sample exams
    exams = [
        {
            "name": "SSC CGL 2025",
            "category": "SSC",
            "qualification_required": "Graduate",
            "age_limit": "18-32 years",
            "state": "All-India",
            "official_url": "https://ssc.nic.in",
            "active": True,
            "description": "Combined Graduate Level Examination for various Group B and C posts"
        },
        {
            "name": "IBPS PO 2025",
            "category": "Banking",
            "qualification_required": "Graduate",
            "age_limit": "20-30 years",
            "state": "All-India",
            "official_url": "https://ibps.in",
            "active": True,
            "description": "Probationary Officer recruitment in public sector banks"
        },
        {
            "name": "RRB NTPC 2025",
            "category": "Railway",
            "qualification_required": "12th",
            "age_limit": "18-33 years",
            "state": "All-India",
            "official_url": "https://rrbcdg.gov.in",
            "active": True,
            "description": "Non-Technical Popular Categories recruitment"
        },
        {
            "name": "UPSC CSE 2025",
            "category": "State",
            "qualification_required": "Graduate",
            "age_limit": "21-32 years",
            "state": "All-India",
            "official_url": "https://upsc.gov.in",
            "active": True,
            "description": "Civil Services Examination for IAS, IPS, IFS"
        },
        {
            "name": "CTET 2025",
            "category": "Teaching",
            "qualification_required": "12th",
            "age_limit": "18+ years",
            "state": "All-India",
            "official_url": "https://ctet.nic.in",
            "active": True,
            "description": "Central Teacher Eligibility Test"
        },
        {
            "name": "NDA 2025",
            "category": "Defence",
            "qualification_required": "12th",
            "age_limit": "16.5-19.5 years",
            "state": "All-India",
            "official_url": "https://upsc.gov.in",
            "active": True,
            "description": "National Defence Academy Examination"
        },
        {
            "name": "Maharashtra PSC",
            "category": "State",
            "qualification_required": "Graduate",
            "age_limit": "19-38 years",
            "state": "Maharashtra",
            "official_url": "https://mpsc.gov.in",
            "active": True,
            "description": "Maharashtra Public Service Commission exams"
        },
        {
            "name": "UP Police Constable 2025",
            "category": "Defence",
            "qualification_required": "12th",
            "age_limit": "18-23 years",
            "state": "Uttar Pradesh",
            "official_url": "https://uppbpb.gov.in",
            "active": True,
            "description": "Uttar Pradesh Police Constable Recruitment"
        }
    ]
    
    result = await db.exams.insert_many(exams)
    exam_ids = result.inserted_ids
    
    # Sample notices
    notices = []
    for i, exam_id in enumerate(exam_ids[:4]):
        notices.extend([
            {
                "exam_id": str(exam_id),
                "type": "form_open",
                "title": f"Application Form Open for {exams[i]['name']}",
                "url": exams[i]['official_url'],
                "published_at": datetime.utcnow(),
                "last_updated_at": datetime.utcnow(),
                "content_hash": hashlib.md5(f"form_open_{i}".encode()).hexdigest()
            },
            {
                "exam_id": str(exam_id),
                "type": "last_date",
                "title": f"Last Date to Apply: {exams[i]['name']}",
                "url": exams[i]['official_url'],
                "published_at": datetime.utcnow(),
                "last_updated_at": datetime.utcnow(),
                "content_hash": hashlib.md5(f"last_date_{i}".encode()).hexdigest()
            }
        ])
    
    if notices:
        await db.notices.insert_many(notices)
    
    return {"message": "Data seeded successfully", "exams_count": len(exam_ids), "notices_count": len(notices)}

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
