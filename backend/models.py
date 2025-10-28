# models.py
from sqlalchemy import Column, Integer, String, Float, ForeignKey, Date, Text, JSON, DateTime
from sqlalchemy.orm import relationship
from database import Base
from datetime import date
from datetime import datetime

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    
    # Relationships
    profile = relationship("UserProfile", back_populates="owner", uselist=False)
    workout_logs = relationship("WorkoutLog", back_populates="owner")
    meal_logs = relationship("MealLog", back_populates="owner")
    sleep_logs = relationship("SleepLog", back_populates="owner") 
    weight_logs = relationship("WeightLog", back_populates="owner")
    activity_logs = relationship("ActivityLog", back_populates="owner") 
    ai_prompt_logs = relationship("AIPromptLog", back_populates="owner")
    chat_history = relationship("ChatHistory", back_populates="owner") 

class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    
    first_name = Column(String, index=True)
    age = Column(Integer)
    weight_kg = Column(Float)
    height_cm = Column(Float)
    goal = Column(String)
    activity_level = Column(String)
    
    owner = relationship("User", back_populates="profile")

class WorkoutLog(Base):
    __tablename__ = "workout_logs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    
    workout_date = Column(Date, default=date.today, index=True)
    title = Column(String, index=True)
    details = Column(Text)
    
    owner = relationship("User", back_populates="workout_logs")

class MealLog(Base):
    __tablename__ = "meal_logs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))

    log_date = Column(Date, default=date.today, index=True)
    title = Column(String, index=True)
    details = Column(Text)
    
    calories = Column(Integer)
    protein_g = Column(Float, nullable=True)
    carbs_g = Column(Float, nullable=True)
    fat_g = Column(Float, nullable=True)
    
    owner = relationship("User", back_populates="meal_logs")


class SleepLog(Base):
    __tablename__ = "sleep_logs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))

    log_date = Column(Date, default=date.today, index=True)
    hours = Column(Float, nullable=False) # Sleep duration in hours
    quality = Column(String, nullable=True) # Optional: e.g., "Good", "Fair", "Poor"
    stress_level = Column(Integer, nullable=True) # Optional: e.g., 1-5 scale

    owner = relationship("User", back_populates="sleep_logs")


class WeightLog(Base):
    __tablename__ = "weight_logs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))

    log_date = Column(Date, default=date.today, index=True)
    weight_kg = Column(Float, nullable=False)

    owner = relationship("User", back_populates="weight_logs")


class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    timestamp = Column(DateTime, default=datetime.utcnow)
    action_type = Column(String, index=True) # e.g., "register", "login_email", "login_google"
    details = Column(Text, nullable=True) # Optional details (like IP address, etc. - maybe add later)

    owner = relationship("User", back_populates="activity_logs")


class AIPromptLog(Base):
    __tablename__ = "ai_prompt_logs"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    timestamp = Column(DateTime, default=datetime.utcnow)
    prompt = Column(Text)
    response = Column(Text)

    owner = relationship("User", back_populates="ai_prompt_logs")

class ChatHistory(Base):
    __tablename__ = "chat_history"

    id = Column(Integer, primary_key=True, index=True)
    owner_id = Column(Integer, ForeignKey("users.id"))
    timestamp = Column(DateTime, default=datetime.utcnow)
    role = Column(String) # "user" or "ai"
    message = Column(Text)

    owner = relationship("User", back_populates="chat_history")
    