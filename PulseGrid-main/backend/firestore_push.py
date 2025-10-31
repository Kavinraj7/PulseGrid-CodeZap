"""
firestore_push.py

Standalone helper to append sentiment analysis `result` dicts into a Firestore collection.

Usage:
  1. Install dependency:
       pip install firebase-admin

  2. Provide credentials:
     - Either set GOOGLE_APPLICATION_CREDENTIALS to path of service account JSON
       OR pass service_account_path explicitly to initialize_firestore().

  3. Call initialize_firestore() once, then push_result(result, collection_name="nlp_result")

Functions:
  - initialize_firestore(service_account_path: str = None)
  - push_result(result: dict, collection_name: str = "nlp_result") -> str  # returns doc id
"""

import os
import traceback
from typing import Optional
from datetime import datetime 


import firebase_admin
from firebase_admin import credentials
from firebase_admin import firestore


_DEFAULT_COLLECTION = "nlp_result"


def initialize_firestore(service_account_path: Optional[str] = None):
    """
    Initialize firebase-admin for Firestore. Idempotent.
    - service_account_path: path to service account JSON file. If None, uses
      GOOGLE_APPLICATION_CREDENTIALS env var (if set).
    """
    try:
        if firebase_admin._apps:
            return  # already initialized

        svc = r"C:\Users\pocok\Downloads\PulseGrid-main\PulseGrid-main\backend\employee-sentiment-ai-firebase-adminsdk-fbsvc-4dac05e121.json"
        if not svc:
            raise ValueError(
                "Service account path not provided. Set GOOGLE_APPLICATION_CREDENTIALS env var "
                "or pass service_account_path to initialize_firestore()."
            )
        if not os.path.isfile(svc):
            raise FileNotFoundError(f"Service account file not found: {svc}")

        cred = credentials.Certificate(svc)
        firebase_admin.initialize_app(cred)
    except Exception:
        traceback.print_exc()
        raise


def _ensure_initialized():
    if not firebase_admin._apps:
        raise RuntimeError("Firestore not initialized. Call initialize_firestore(...) first.")


def _normalize_result(result: dict) -> dict:
    out = dict(result)  # shallow copy
    ts = out.get("timestamp")
    if isinstance(ts, str):
        try:
            iso = ts
            # handle trailing 'Z' (Zulu) and fractional seconds
            if iso.endswith("Z"):
                iso = iso[:-1]
            out["timestamp"] = datetime.fromisoformat(iso)
        except Exception:
            pass
    return out


def push_result(result: dict, collection_name: str = None) -> str:
    """
    Push `result` dict into Firestore collection. Uses add() so Firestore creates a unique doc id.
    Returns the generated document ID.

    Example:
      doc_id = push_result(result, collection_name="nlp_result")
    """
    _ensure_initialized()
    coll = collection_name or _DEFAULT_COLLECTION
    try:
        db = firestore.client()
        payload = _normalize_result(result)
        doc_ref = db.collection(coll).add(payload)
        # .add returns (DocumentReference, write_time) in firebase-admin; handle both forms
        if isinstance(doc_ref, tuple) and len(doc_ref) >= 1:
            doc_ref_obj = doc_ref[0]
        else:
            doc_ref_obj = doc_ref
        return getattr(doc_ref_obj, "id", None) or str(doc_ref_obj)
    except Exception:
        traceback.print_exc()
        raise


# Convenience: push JSON-like string
def push_json_string(json_string: str, collection_name: str = None) -> str:
    import json
    data = json.loads(json_string)
    return push_result(data, collection_name=collection_name)


if __name__ == "__main__":
    # quick interactive test (ensure creds are set)
    sample = {
        "text": "Sample feedback for testing Firestore push.",
        "sentiment_score": 0.42,
        "sentiment_label": "Positive",
        "keywords": ["sample", "test"],
        "employee_id": "test_emp",
        "timestamp": datetime.utcnow().isoformat()
    }
    try:
        initialize_firestore()
        doc_id = push_result(sample, collection_name=_DEFAULT_COLLECTION)
        print(f"Pushed sample to collection '{_DEFAULT_COLLECTION}' doc id: {doc_id}")
    except Exception as e:
        print("Failed to push sample:", e)
