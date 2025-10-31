from firebase_config import db
from datetime import datetime
from collections import defaultdict

def fetch_nlp_results():
    if db is None:
        return []
    results_ref = db.collection('nlp_result')  # Changed from 'nlp_results' to 'nlp_result' to match server.py
    docs = results_ref.stream()
    return [doc.to_dict() for doc in docs]

def compute_dashboard_data():
    data = fetch_nlp_results()
    total_responses = len(data)
    positive = sum(1 for d in data if d.get('sentiment_label') == 'Positive')
    negative = sum(1 for d in data if d.get('sentiment_label') == 'Negative')
    neutral = sum(1 for d in data if d.get('sentiment_label') == 'Neutral')
    avg_score = round(sum(d.get('sentiment_score', 0) for d in data) / total_responses * 100, 2) if total_responses else 0

    from collections import defaultdict
    monthly_scores = defaultdict(list)
    for d in data:
        ts = d.get('timestamp')
        if isinstance(ts, str):
            ts = datetime.fromisoformat(ts.replace("Z", ""))
        if ts:
            month = ts.strftime("%b")
            monthly_scores[month].append(d.get('sentiment_score', 0) * 100)

    trend_data = [
        {"name": month, "value": round(sum(scores) / len(scores), 2)}
        for month, scores in sorted(monthly_scores.items(), key=lambda x: datetime.strptime(x[0], "%b"))
    ]

    sorted_feedbacks = sorted(data, key=lambda x: x.get('timestamp', ''), reverse=True)
    recent_feedback = [
        {"text": f.get('text', ''), "sentiment": f.get('sentiment_label', ''), "time": f.get('timestamp', '')}
        for f in sorted_feedbacks[:3]
    ]

    return {
        "totalResponses": total_responses,
        "totalPositives": positive,
        "totalNegatives": negative,
        "totalNeutral": neutral,
        "averageScore": avg_score,
        "trendData": trend_data,
        "recentFeedback": recent_feedback,
    }