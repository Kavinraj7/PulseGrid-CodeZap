# server.py
from flask import Flask, request, jsonify
from flask_cors import CORS
from datetime import datetime, timezone
import traceback

# ---- IMPORTS: your existing modules (one-way) ----
# nlp_model must expose: analyze_feedback(text, employee_id, timestamp)
# firestore_push must expose: initialize_firestore(service_account_path=None), push_result(result, collection_name=None)
from nlp_model import analyze_feedback
from firestore_push import initialize_firestore, push_result
from backend_data_fetch import compute_dashboard_data

# ---- INITIALIZE ----
# Initialize Firestore once at server start. If firestore_push.py hardcodes svc path,
# initialize_firestore() will use that. Otherwise pass path: initialize_firestore("C:/path/key.json")
try:
    initialize_firestore()
    print("Firestore initialized successfully.")
except Exception as e:
    print("Failed to initialize Firestore on startup:", e)
    # still continue — requests will fail later with clearer error if push is attempted

app = Flask(__name__)
CORS(app)  # For development allow all origins; tighten in production (origins=["http://localhost:3000"])

@app.route("/api/feedback", methods=["POST"])
def receive_feedback():
    """
    Expected JSON body:
      { "text": "...", "employee_id": "optional-id" }
    Flow:
      1. validate text
      2. build timestamp (UTC ISO)
      3. call analyze_feedback(text, employee_id, timestamp)
      4. push result to firestore
      5. return doc id + result
    """
    try:
        data = request.get_json(force=True)
        text = (data.get("text") or "").strip()
        if not text:
            return jsonify({"ok": False, "error": "Empty feedback text"}), 400

        # use provided employee_id or fallback to "anonymous"
        employee_id = data.get("employee_id") or "anonymous"

        # server timestamp in ISO (UTC)
        timestamp_iso = datetime.now(timezone.utc).isoformat()

        # Call your NLP analyzer (must accept these args)
        # If your analyzer asks for interactive input, ensure it doesn't; server must be non-interactive.
        result = analyze_feedback(text, employee_id, timestamp_iso)

        # Overwrite timestamp with server timestamp (ensures consistent value)
        result["timestamp"] = timestamp_iso

        # Push to Firestore
        doc_id = push_result(result, collection_name="nlp_result")

        return jsonify({"ok": True, "doc_id": doc_id, "result": result}), 200

    except Exception as exc:
        # Print traceback to server console for debugging (do not send private info to client)
        traceback.print_exc()
        return jsonify({"ok": False, "error": str(exc)}), 500

@app.route("/trigger-data-fetch", methods=["POST"])
def trigger_data_fetch():
    """Endpoint to trigger data fetch and computation"""
    try:
        # Perform the data fetch and computation
        data = compute_dashboard_data()
        return jsonify({"status": "success", "data": data})
    except Exception as e:
        traceback.print_exc()
        return jsonify({"status": "error", "message": str(e)}), 500

if __name__ == "__main__":
    # Run dev server
    app.run(host="0.0.0.0", port=5001, debug=True)