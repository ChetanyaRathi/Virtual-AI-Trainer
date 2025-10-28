# main.py
from fastapi import FastAPI, Depends, HTTPException, status, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from starlette.exceptions import HTTPException as StarletteHTTPException
from sqlalchemy.orm import Session
import ai_utils
from starlette.requests import Request as StarletteRequest
from starlette.responses import RedirectResponse
import models, schemas, security
from database import SessionLocal, engine
import os
from datetime import datetime
from starlette.middleware.sessions import SessionMiddleware
from dotenv import load_dotenv
from typing import List

load_dotenv() # Load .env variables

# This creates the database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(docs_url="/docs", redoc_url="/redoc")

SESSION_KEY = os.getenv("SESSION_SECRET_KEY")
if not SESSION_KEY:
    raise ValueError("SESSION_SECRET_KEY not found in .env file")
app.add_middleware(SessionMiddleware, secret_key=SESSION_KEY)

# Security scheme for token authentication
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/token")

# --- Middleware ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Restrict this in production!
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
)

@app.exception_handler(StarletteHTTPException)
async def custom_http_exception_handler(request: Request, exc: StarletteHTTPException):
    headers = getattr(exc, "headers", None) or {}
    if exc.status_code == status.HTTP_405_METHOD_NOT_ALLOWED:
        if "allow" not in {k.lower() for k in headers.keys()}:
            headers = dict(headers)
            headers.setdefault("Allow", ", ".join(["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"]))
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.detail}, headers=headers)

# --- Dependencies ---
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

async def get_current_user(
    token: str = Depends(oauth2_scheme), 
    db: Session = Depends(get_db)
):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    
    token_data = security.decode_access_token(token, credentials_exception)
    
    user = db.query(models.User).filter(models.User.email == token_data.username).first()
    if user is None:
        raise credentials_exception
    return user

# --- API Endpoints ---
@app.get("/")
def read_root():
    return {"message": "Welcome to the Virtual Trainer API"}

# --- Phase 1: Auth & Onboarding ---
@app.post("/api/auth/register", response_model=schemas.User, status_code=status.HTTP_201_CREATED)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    
    db_user = db.query(models.User).filter(models.User.email == user.email).first()
    if db_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered",
        )
    
    hashed_password = security.get_password_hash(user.password)
    new_user = models.User(email=user.email, hashed_password=hashed_password)
    
    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    activity = models.ActivityLog(owner_id=new_user.id, action_type="register_email")
    db.add(activity)
    db.commit()
    
    return new_user

@app.post("/api/auth/token", response_model=schemas.Token)
def login_for_access_token(
    db: Session = Depends(get_db),
    form_data: OAuth2PasswordRequestForm = Depends()
):
    user = db.query(models.User).filter(models.User.email == form_data.username).first()

    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    access_token = security.create_access_token(
        data={"sub": user.email}
    )
    activity = models.ActivityLog(owner_id=user.id, action_type="login_email")
    db.add(activity)
    db.commit()

    return {"access_token": access_token, "token_type": "bearer"}


@app.get("/api/auth/google/login")
async def login_via_google(request: StarletteRequest):
    """
    Redirects the user to Google's login page.
    """
    redirect_uri = "http://localhost:8000/api/auth/google/callback"
    return await security.oauth.google.authorize_redirect(request, redirect_uri)

@app.get("/api/auth/google/callback")
async def auth_google_callback(request: StarletteRequest, db: Session = Depends(get_db)):
    """
    Handles the response from Google after user logs in.
    """
    try:
        token = await security.oauth.google.authorize_access_token(request)
    except Exception as e:
        raise HTTPException(status_code=401, detail="Could not validate Google credentials")

    user_info = token.get('userinfo')
    if not user_info:
        raise HTTPException(status_code=400, detail="Could not fetch user info from Google")

    email = user_info.get('email')
    if not email:
        raise HTTPException(status_code=400, detail="Email not found in Google response")

    # --- Find or Create User ---
    db_user = db.query(models.User).filter(models.User.email == email).first()

    if not db_user:
        # User doesn't exist, create a new one with a placeholder password
        # (since they'll only log in via Google)
        placeholder_password = security.get_password_hash(f"google_user_{email}")
        db_user = models.User(email=email, hashed_password=placeholder_password)
        db.add(db_user)
        db.commit()
        db.refresh(db_user)

        # Also create their profile
        new_profile = models.UserProfile(
            user_id=db_user.id,
            first_name=user_info.get('given_name', ''),
            # You might want to create a proper onboarding for Google users
            # For now, we'll just pre-fill what we can
            age=0, 
            weight_kg=0,
            height_cm=0,
            goal='not_set',
            activity_level='not_set'
        )
        db.add(new_profile)
        db.commit()

    # --- User exists, generate our app's token ---
    app_token = security.create_access_token(data={"sub": db_user.email})

    # Redirect back to the frontend with the token
    # This is a simple way to pass the token

    activity = models.ActivityLog(owner_id=db_user.id, action_type="login_google")
    db.add(activity)
    db.commit()

    response = RedirectResponse(url=f"http://localhost:5173/auth-callback?token={app_token}")
    return response



@app.post("/api/onboarding/profile", response_model=schemas.Profile, status_code=status.HTTP_201_CREATED)
def create_user_profile(
    profile: schemas.ProfileCreate, 
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    db_profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if db_profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Profile already exists for this user"
        )
        
    new_profile = models.UserProfile(**profile.dict(), user_id=current_user.id)
    
    db.add(new_profile)
    db.commit()
    db.refresh(new_profile)
    return new_profile

# --- Phase 2: Data Ingestion (Logging) ---
@app.post("/api/logs/workout", response_model=schemas.WorkoutLog, status_code=status.HTTP_201_CREATED)
def create_workout_log(
    workout: schemas.WorkoutLogCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    new_log = models.WorkoutLog(
        title=workout.title,
        details=workout.details,
        owner_id=current_user.id
    )
    
    if workout.workout_date:
        new_log.workout_date = workout.workout_date
    
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    
    return new_log

@app.post("/api/logs/meal", response_model=schemas.MealLog, status_code=status.HTTP_201_CREATED)
def create_meal_log(
    meal: schemas.MealLogCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    # We can use .dict() to unpack all fields from the schema
    new_meal = models.MealLog(
        **meal.dict(exclude_unset=True), # exclude_unset stops Nones from overriding defaults
        owner_id=current_user.id
    )
    
    # Handle the date separately if provided
    if meal.log_date:
        new_meal.log_date = meal.log_date

    db.add(new_meal)
    db.commit()
    db.refresh(new_meal)
    
    return new_meal

# --- Phase 3: Data Retrieval ---
@app.get("/api/dashboard", response_model=schemas.DashboardData)
def get_dashboard_data(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Fetches all profile, workout, meal, sleep, weight, and AI log data
    for the currently authenticated user.
    """
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()

    if not profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User profile not found. Please complete onboarding."
        )

    # Fetch all logs, ordered by date/timestamp descending
    workouts = db.query(models.WorkoutLog).filter(models.WorkoutLog.owner_id == current_user.id).order_by(models.WorkoutLog.workout_date.desc()).all()
    meals = db.query(models.MealLog).filter(models.MealLog.owner_id == current_user.id).order_by(models.MealLog.log_date.desc()).all()
    sleep_logs = db.query(models.SleepLog).filter(models.SleepLog.owner_id == current_user.id).order_by(models.SleepLog.log_date.desc()).all()
    weight_logs = db.query(models.WeightLog).filter(models.WeightLog.owner_id == current_user.id).order_by(models.WeightLog.log_date.desc()).all()
    ai_logs = db.query(models.AIPromptLog).filter(models.AIPromptLog.owner_id == current_user.id).order_by(models.AIPromptLog.timestamp.desc()).all() # <-- Added query for AI logs

    return {
        "profile": profile,
        "recent_workouts": workouts,
        "recent_meals": meals,
        "sleep_logs": sleep_logs,
        "weight_logs": weight_logs,
        "ai_prompt_logs": ai_logs # <-- Added AI logs to the response
    }

@app.post("/api/ai/generate-insight", response_model=schemas.AIInsightResponse)
def get_ai_insight(
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """
    Fetches all user data, sends it to the AI, and returns
    a generated insight.
    """

    # 1. Fetch all the user's data (including sleep and weight)
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=404, detail="User profile not found.")

    workouts = db.query(models.WorkoutLog).filter(models.WorkoutLog.owner_id == current_user.id).order_by(models.WorkoutLog.workout_date.desc()).all()
    meals = db.query(models.MealLog).filter(models.MealLog.owner_id == current_user.id).order_by(models.MealLog.log_date.desc()).all()
    # --- ADD THESE TWO LINES ---
    sleep_logs = db.query(models.SleepLog).filter(models.SleepLog.owner_id == current_user.id).order_by(models.SleepLog.log_date.desc()).all()
    weight_logs = db.query(models.WeightLog).filter(models.WeightLog.owner_id == current_user.id).order_by(models.WeightLog.log_date.desc()).all()
    # --- END ADDED LINES ---

    # 2. Bundle it into the DashboardData schema (include sleep and weight)
    dashboard_data = schemas.DashboardData(
        profile=profile,
        recent_workouts=workouts,
        recent_meals=meals,
        sleep_logs=sleep_logs,      # <-- ADD THIS
        weight_logs=weight_logs, 
        ai_prompt_logs=[]        # <-- ADD THIS
    )

    # 3. Call our AI function
    prompt_text, insight_text = ai_utils.generate_ai_insight(dashboard_data)

    # --- Log AI Interaction ---
    ai_log = models.AIPromptLog(
        owner_id=current_user.id,
        prompt=prompt_text,
        response=insight_text
    )
    db.add(ai_log)
    db.commit() # Commit again to save AI log
    # --- End AI Logging ---

    # 4. Return the AI's response
    return {"insight": insight_text}


@app.post("/api/logs/sleep", response_model=schemas.SleepLog, status_code=status.HTTP_201_CREATED)
def create_sleep_log(
    sleep_data: schemas.SleepLogCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Logs new sleep data for the currently authenticated user."""
    
    new_log = models.SleepLog(
        **sleep_data.dict(exclude_unset=True), # Include optional fields if provided
        owner_id=current_user.id
    )

    # Handle the date separately if provided (otherwise defaults to today)
    if sleep_data.log_date:
        new_log.log_date = sleep_data.log_date
    
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    
    return new_log




@app.post("/api/logs/weight", response_model=schemas.WeightLog, status_code=status.HTTP_201_CREATED)
def create_weight_log(
    weight_data: schemas.WeightLogCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Logs new weight data for the currently authenticated user."""
    
    new_log = models.WeightLog(
        weight_kg=weight_data.weight_kg,
        owner_id=current_user.id
    )

    if weight_data.log_date:
        new_log.log_date = weight_data.log_date
    
    db.add(new_log)
    db.commit()
    db.refresh(new_log)
    
    return new_log


@app.delete("/api/logs/workout/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_workout_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    log = db.query(models.WorkoutLog).filter(models.WorkoutLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout log not found")
    if log.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this log")
    
    db.delete(log)
    db.commit()
    return None # Return None for 204 status code

@app.delete("/api/logs/meal/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_meal_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    log = db.query(models.MealLog).filter(models.MealLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Meal log not found")
    if log.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this log")
    
    db.delete(log)
    db.commit()
    return None

@app.delete("/api/logs/sleep/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_sleep_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    log = db.query(models.SleepLog).filter(models.SleepLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sleep log not found")
    if log.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this log")
    
    db.delete(log)
    db.commit()
    return None

@app.delete("/api/logs/weight/{log_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_weight_log(
    log_id: int,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    log = db.query(models.WeightLog).filter(models.WeightLog.id == log_id).first()
    if not log:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weight log not found")
    if log.owner_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to delete this log")
    
    db.delete(log)
    db.commit()
    return None

@app.post("/api/chat", response_model=schemas.ChatResponse)
def handle_chat_message(
    chat_message: schemas.ChatMessageCreate,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    """Handles incoming chat messages from the user."""

    # 1. Fetch User Data (Context)
    profile = db.query(models.UserProfile).filter(models.UserProfile.user_id == current_user.id).first()
    if not profile: raise HTTPException(status_code=404, detail="Profile not found.")
    # Fetch recent logs (you might limit these further for the prompt)
    workouts = db.query(models.WorkoutLog).filter(models.WorkoutLog.owner_id == current_user.id).order_by(models.WorkoutLog.workout_date.desc()).limit(5).all()
    meals = db.query(models.MealLog).filter(models.MealLog.owner_id == current_user.id).order_by(models.MealLog.log_date.desc()).limit(5).all()
    sleep_logs = db.query(models.SleepLog).filter(models.SleepLog.owner_id == current_user.id).order_by(models.SleepLog.log_date.desc()).limit(5).all()
    weight_logs = db.query(models.WeightLog).filter(models.WeightLog.owner_id == current_user.id).order_by(models.WeightLog.log_date.desc()).limit(5).all()
    # No need for AI logs as context

    user_data_context = schemas.DashboardData(
         profile=profile, recent_workouts=workouts, recent_meals=meals,
         sleep_logs=sleep_logs, weight_logs=weight_logs,
         ai_prompt_logs=[] # Not needed for chat context
    )

    # 2. Fetch Chat History
    # Fetch history, newest first, limit the number retrieved
    chat_history = db.query(models.ChatHistory)\
                     .filter(models.ChatHistory.owner_id == current_user.id)\
                     .order_by(models.ChatHistory.timestamp.asc())\
                     .all() # Fetch all for now, function will limit

    # 3. Save User Message
    user_msg_entry = models.ChatHistory(
        owner_id=current_user.id,
        role="user",
        message=chat_message.message
    )
    db.add(user_msg_entry)
    db.commit()
    db.refresh(user_msg_entry)
    chat_history.append(user_msg_entry) # Add to current history for the prompt

    # 4. Generate AI Response
    ai_response_text = ai_utils.generate_chat_response(
        user_data=user_data_context,
        chat_history=chat_history, # Pass the history including the new user message
        user_message=chat_message.message
    )

    # 5. Save AI Response
    ai_msg_entry = models.ChatHistory(
        owner_id=current_user.id,
        role="ai",
        message=ai_response_text
    )
    db.add(ai_msg_entry)
    db.commit()

    # 6. Return AI Response
    return {"response": ai_response_text}