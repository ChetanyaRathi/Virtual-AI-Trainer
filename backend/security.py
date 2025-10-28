# security.py
from passlib.context import CryptContext
from datetime import datetime, timedelta, timezone
from jose import JWTError, jwt
import os
from authlib.integrations.starlette_client import OAuth
import schemas # We need this to reference schemas.TokenData

# --- Hashing Setup ---
# Using pbkdf2_sha256 as it's robust and avoids bcrypt install issues
pwd_context = CryptContext(schemes=["pbkdf2_sha256"], deprecated="auto")

# --- JWT Configuration ---
# Generate this with: openssl rand -hex 32
SECRET_KEY = "YOUR_32_BYTE_HEX_SECRET_KEY_GOES_HERE" 
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 30

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")

oauth = OAuth()
oauth.register(
    name='google',
    client_id=GOOGLE_CLIENT_ID,
    client_secret=GOOGLE_CLIENT_SECRET,
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={
        'scope': 'openid email profile'
    }
)

# --- Hashing Functions ---
def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password):
    return pwd_context.hash(password)

# --- Token Functions ---
def create_access_token(data: dict):
    to_encode = data.copy()
    
    # Set expiration time
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    
    # Create the token
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str, credentials_exception):
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        
        # "sub" is the standard JWT name for the "subject" (who the token is about)
        username: str = payload.get("sub")
        if username is None:
            raise credentials_exception
        
        return schemas.TokenData(username=username)
    except JWTError:
        raise credentials_exception