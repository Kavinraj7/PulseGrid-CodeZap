# Installation commands (commented out)
# import nltk
# nltk.download('punkt')
# nltk.download('brown')
# nltk.download('movie_reviews')
# import os
# import sys
# os.system(f'"{sys.executable}" -m pip install textblob')
# import os
# import sys
# os.system(f'"{sys.executable}" -m pip install textblob vaderSentiment')

from textblob import TextBlob
from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
import re
import string
from collections import Counter
import json
from datetime import datetime

class SentimentAnalyzer:
    def __init__(self):
        self.vader_analyzer = SentimentIntensityAnalyzer()
        
    def analyze_feedback(self, text, employee_id, timestamp):
        """
        Analyze feedback and return results in real-time
        """
        # Clean text
        cleaned_text = self.clean_text(text)
        
        # Get sentiment scores
        vader_score = self.vader_analyzer.polarity_scores(cleaned_text)['compound']
        textblob_score = TextBlob(cleaned_text).sentiment.polarity
        
        # Calculate composite score
        composite_score = (vader_score * 0.6 + textblob_score * 0.4)
        
        # Determine sentiment label
        if composite_score >= 0.05:
            sentiment_label = "Positive"
        elif composite_score <= -0.05:
            sentiment_label = "Negative"
        else:
            sentiment_label = "Neutral"
        
        # Extract keywords
        keywords = self.extract_keywords(cleaned_text)
        
        # Prepare result
        result = {
            "text": text,
            "sentiment_score": round(composite_score, 4),
            "sentiment_label": sentiment_label,
            "keywords": keywords,
            "employee_id": employee_id,
            "timestamp": timestamp
        }
        
        return result
    
    def clean_text(self, text):
        """Clean the input text"""
        text = text.lower()
        text = re.sub(r'http\S+|www\S+|https\S+', '', text, flags=re.MULTILINE)
        text = re.sub(r'@\w+|#\w+', '', text)
        text = text.translate(str.maketrans('', '', string.punctuation))
        text = re.sub(r'\s+', ' ', text).strip()
        return text
    
    def extract_keywords(self, text, top_n=5):
        """Extract important keywords from text"""
        stop_words = {'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'}
        words = text.split()
        filtered_words = [word for word in words if word not in stop_words and len(word) > 2]
        word_freq = Counter(filtered_words)
        return [word for word, count in word_freq.most_common(top_n)]

def get_user_input():
    """
    Get real-time input from user for all three fields
    """
    print("REAL-TIME SENTIMENT ANALYZER")
    print("=" * 50)
    
    # Get feedback text
    feedback_text = input("Enter feedback text: ").strip()
    while not feedback_text:
        print("Feedback text cannot be empty!")
        feedback_text = input("Enter feedback text: ").strip()
    
    # Get employee ID
    employee_id = input("Enter employee ID: ").strip()
    while not employee_id:
        print("Employee ID cannot be empty!")
        employee_id = input("Enter employee ID: ").strip()
    
    # Get timestamp (or use current time)
    timestamp_input = input("Enter timestamp (or press Enter for current time): ").strip()
    if not timestamp_input:
        timestamp = datetime.now().isoformat()
        print(f"   Using current time: {timestamp}")
    else:
        timestamp = timestamp_input
    
    return feedback_text, employee_id, timestamp

def analyze_feedback(text, employee_id, timestamp):
    """
    Main function to analyze feedback
    """
    analyzer = SentimentAnalyzer()
    result = analyzer.analyze_feedback(text, employee_id, timestamp)
    return result

# MAIN EXECUTION - Run this directly
if __name__ == "__main__":
    # Get real-time input from user
    feedback_text, employee_id, timestamp = get_user_input()
    
    print("\nProcessing your feedback in real-time...")
    
    # Analyze immediately
    result = analyze_feedback(feedback_text, employee_id, timestamp)

    from firestore_push import initialize_firestore, push_result

    # Option A: use env var (preferred)
    initialize_firestore()

    doc_id = push_result(result, collection_name="nlp_result")
    print("Saved to Firestore doc id:", doc_id)
    
    print("Analysis completed!")
    print("\n" + "="*60)
    print("SENTIMENT ANALYSIS RESULT")
    print("="*60)
    print(json.dumps(result, indent=2))
    print("="*60)