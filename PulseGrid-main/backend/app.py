# app.py
from fastapi import FastAPI, Request, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from firebase_config import verify_firebase_token, db
from nlp_model import analyze_feedback
from typing import Dict
import datetime

app = FastAPI(title="Sentiment Backend")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # or ["http://localhost:3000"]
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class FeedbackIn(BaseModel):
    text: str
    team: str = "general"

def get_token_from_header(request: Request):
    auth = request.headers.get("Authorization")
    if not auth:
        raise HTTPException(status_code=401, detail="Missing Authorization header")
    if not auth.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid Authorization header")
    token = auth.split("Bearer ")[1]
    try:
        decoded = verify_firebase_token(token)
        return decoded
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

@app.get("/")
def root():
    return {"message": "Sentiment backend is running"}

@app.post("/api/feedback")
def submit_feedback(feedback: FeedbackIn, decoded_token: Dict = Depends(get_token_from_header)):
    """
    Receives feedback from frontend, verifies auth token, runs NLP, stores to Firestore.
    """
    uid = decoded_token.get("uid")
    email = decoded_token.get("email", None)
    text = feedback.text.strip()
    team = feedback.team

    if not text:
        raise HTTPException(status_code=400, detail="Empty feedback")

    # 1) Run NLP
    nlp_res = analyze_feedback(text, uid, datetime.datetime.utcnow().isoformat())

    # 2) Prepare Firestore document
    doc = {
        "user_id": uid,
        "user_email": email,
        "team": team,
        "text_redacted": text,   # consider redaction/PII removal here
        "sentiment_score": nlp_res["sentiment_score"],
        "sentiment_label": nlp_res["sentiment_label"],
        "keywords": nlp_res["keywords"],
        "model_version": "nlp-v1",
        "created_at": datetime.datetime.utcnow()
    }

    # 3) Write to firestore: collection 'feedback_data'
    try:
        col_ref = db.collection("feedback_data")
        doc_ref = col_ref.add(doc)  # returns (ref, write_time)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error writing to Firestore: {e}")

    # 4) Optionally update daily/team aggregates in a transaction
    try:
        update_team_aggregates(team, nlp_res["sentiment"])
    except Exception:
        pass  # don't fail the request for agg errors

    return {"status": "ok", "sentiment": nlp_res, "stored": True}

def update_team_aggregates(team: str, sentiment_score: float):
    """
    Simple atomic update for team daily aggregates stored under `team_metrics/{team}/daily_{YYYY-MM-DD}`
    """
    today = datetime.date.today().isoformat()
    doc_id = f"daily_{today}"
    agg_ref = db.collection("team_metrics").document(team).collection("daily").document(doc_id)

    def transaction_ops(transaction):
        doc = agg_ref.get(transaction=transaction)
        if doc.exists:
            data = doc.to_dict()
            count = data.get("count", 0) + 1
            sum_score = data.get("sum_score", 0.0) + sentiment_score
            avg = sum_score / count
            transaction.update(agg_ref, {"count": count, "sum_score": sum_score, "avg_score": avg})
        else:
            transaction.set(agg_ref, {"count": 1, "sum_score": sentiment_score, "avg_score": sentiment_score})

    db.run_transaction(transaction_ops)

@app.get("/api/team/{team}/trend")
def get_team_trend(team: str, decoded_token: Dict = Depends(get_token_from_header)):
    """
    Returns last 7 days of daily avg_score for the team (reads from team_metrics/{team}/daily/*)
    """
    # You may want to restrict this endpoint to HR roles only (implement custom claims)
    docs = db.collection("team_metrics").document(team).collection("daily").stream()
    results = []
    for d in docs:
        val = d.to_dict()
        results.append({
            "date": d.id.replace("daily_", ""),
            "avg_score": val.get("avg_score", 0),
            "count": val.get("count", 0)
        })
    # Sort by date
    results_sorted = sorted(results, key=lambda x: x["date"])
    return {"team": team, "trend": results_sorted}
