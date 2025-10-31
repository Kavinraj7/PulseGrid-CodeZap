# firebase_config.py
import os
from dotenv import load_dotenv
import firebase_admin
from firebase_admin import credentials, auth, firestore

# Load .env if present (optional)
load_dotenv()

# Path to your Firebase Admin SDK key
# Use environment variable or relative path to the current directory
cred_path = os.environ.get('GOOGLE_APPLICATION_CREDENTIALS') or os.path.join(os.path.dirname(__file__), "employee-sentiment-ai-firebase-adminsdk-fbsvc-30ee826375.json")

# Initialize Firebase
if os.path.exists(cred_path):
    cred = credentials.Certificate(cred_path)
    firebase_admin.initialize_app(cred, {
        'storageBucket': 'employee-sentiment-ai.firebasestorage.app'  # ✅ replace with your actual Firebase Storage bucket name
    })
else:
    # Try to initialize with default credentials (for deployed environments)
    try:
        firebase_admin.initialize_app(None, {
            'storageBucket': 'employee-sentiment-ai.firebasestorage.app'
        })
        print("Firebase initialized with default credentials")
    except Exception as e:
        print(f"Failed to initialize Firebase: {e}")
        raise FileNotFoundError(f"Firebase service account key not found at: {cred_path}")

# Initialize Firestore
db = firestore.client()

def verify_firebase_token(id_token: str):
    """
    Verify Firebase ID token (from frontend). Returns decoded token (uid, email, etc).
    Raises an exception if invalid.
    """
    try:
        decoded_token = auth.verify_id_token(id_token)
        return decoded_token
    except Exception as e:
        raise Exception(f"Firebase token verification failed: {str(e)}")