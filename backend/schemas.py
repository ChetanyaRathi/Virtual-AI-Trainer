# schemas.py
from pydantic import BaseModel, EmailStr
from typing import Optional, List
from datetime import date, datetime # Make sure datetime is imported

# --- User Schemas ---
class UserCreate(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    id: int
    email: EmailStr

    class Config:
        from_attributes = True

# --- Profile Schemas ---
class ProfileCreate(BaseModel):
    first_name: str
    age: int
    weight_kg: float
    height_cm: float
    goal: str
    activity_level: str

class Profile(ProfileCreate):
    id: int
    user_id: int

    class Config:
        from_attributes = True

# --- Token Schemas ---
class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    username: str | None = None

# --- Workout Log Schemas ---
class WorkoutLogCreate(BaseModel):
    title: str
    details: str
    workout_date: Optional[date] = None

class WorkoutLog(BaseModel):
    id: int
    owner_id: int
    workout_date: date
    title: str
    details: str

    class Config:
        from_attributes = True

# --- Meal Log Schemas ---
class MealLogCreate(BaseModel):
    title: str
    details: str
    calories: int
    protein_g: Optional[float] = None
    carbs_g: Optional[float] = None
    fat_g: Optional[float] = None
    log_date: Optional[date] = None

class MealLog(BaseModel):
    id: int
    owner_id: int
    log_date: date
    title: str
    details: str
    calories: int
    protein_g: Optional[float] = None
    carbs_g: Optional[float] = None
    fat_g: Optional[float] = None

    class Config:
        from_attributes = True

# --- Sleep Log Schemas ---
class SleepLogCreate(BaseModel):
    hours: float
    quality: Optional[str] = None
    stress_level: Optional[int] = None
    log_date: Optional[date] = None

class SleepLog(BaseModel):
    id: int
    owner_id: int
    log_date: date
    hours: float
    quality: Optional[str] = None
    stress_level: Optional[int] = None

    class Config:
        from_attributes = True

# --- Weight Log Schemas ---
class WeightLogCreate(BaseModel):
    weight_kg: float
    log_date: Optional[date] = None

class WeightLog(BaseModel):
    id: int
    owner_id: int
    log_date: date
    weight_kg: float

    class Config:
        from_attributes = True

# --- AI Prompt Log Schema --- ### MOVED UP ###
class AIPromptLog(BaseModel):
    id: int
    owner_id: int
    timestamp: datetime
    prompt: str
    response: str

    class Config:
        from_attributes = True

# --- Dashboard Schema --- ### USES AIPromptLog ###
class DashboardData(BaseModel):
    profile: Profile
    recent_workouts: List[WorkoutLog]
    recent_meals: List[MealLog]
    sleep_logs: List[SleepLog]
    weight_logs: List[WeightLog]
    ai_prompt_logs: List[AIPromptLog] # Now defined above

    class Config:
        from_attributes = True

# --- AI Schemas ---
class AIInsightResponse(BaseModel):
    insight: str

class ChatMessageCreate(BaseModel):
    message: str

class ChatMessage(BaseModel):
    id: int
    owner_id: int
    timestamp: datetime
    role: str
    message: str

    class Config:
        from_attributes = True

class ChatResponse(BaseModel):
    response: str