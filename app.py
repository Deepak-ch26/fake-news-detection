from flask import Flask, request, jsonify, send_from_directory
from waitress import serve  # Import the Waitress server
import random
import re

# Initialize the Flask application.
# `static_folder='.'` tells Flask to serve files from the same directory as this script.
app = Flask(__name__, static_folder='.', static_url_path='')

# --- Analysis Logic (Simplified for Demonstration) ---
# For your professor: Explain that this is a simplified "heuristic-based" model.
# In a real-world project, this would be replaced with a trained Machine Learning model
# (like an LSTM or Transformer) that analyzes language patterns.
def simple_text_analyzer(text):
    """
    Analyzes text based on simple rules (heuristics) to guess if it's fake news.
    - Shorter texts are considered less credible.
    - Texts with lots of capital letters or exclamation marks are flagged as sensationalist.
    - Using "clickbait" words also increases the chance of it being fake.
    """
    text_length = len(text)
    
    # Heuristic 1: Check for excessive capitalization (e.g., "YOU WON'T BELIEVE THIS!")
    num_uppercase = sum(1 for char in text if char.isupper())
    num_letters = sum(1 for char in text if char.isalpha())
    capitalization_ratio = num_uppercase / num_letters if num_letters > 0 else 0
    
    # Heuristic 2: Check for excessive exclamation marks (a sign of sensationalism)
    num_exclamations = text.count('!')
    
    # Heuristic 3: Check for sensationalist keywords (common in clickbait)
    sensationalist_words = ['shocking', 'unbelievable', 'secret', 'exposed', 'miracle', 'hoax']
    has_sensationalist_words = any(word in text.lower() for word in sensationalist_words)
    
    # Start with a base "fake score"
    fake_score = random.uniform(0.05, 0.2)
    
    # Add points to the fake score based on our heuristics
    if text_length < 200:
        fake_score += 0.2
    if capitalization_ratio > 0.3:
        fake_score += 0.25
    if num_exclamations > 3:
        fake_score += 0.2
    if has_sensationalist_words:
        fake_score += 0.3
        
    # If the total fake score is less than 0.5, we'll call it authentic.
    is_authentic = fake_score < 0.5
    
    if is_authentic:
        # Confidence for authentic news is (1 - fake_score)
        confidence = 1 - fake_score
    else:
        # Confidence for fake news is the fake_score itself
        confidence = fake_score
        
    # Ensure the confidence score is within a realistic range (e.g., 50% to 98%)
    confidence = max(0.5, min(0.98, confidence))

    return {
        "is_authentic": is_authentic,
        "confidence": round(confidence, 2)
    }

# --- Chatbot Logic (Simple Rule-Based) ---
# For your professor: Explain that this is a simple "rule-based" or "keyword-matching" chatbot.
# It checks for specific words in the user's input and provides a pre-written response.
# A more advanced chatbot would use Natural Language Understanding (NLU) to grasp the user's intent.
def simple_chatbot(user_message):
    """
    Responds to a user's message based on keywords.
    """
    message = user_message.lower()
    
    if "deepfake" in message:
        return "Deepfakes are synthetic media where a person in an existing image or video is replaced with someone else's likeness. You can often spot them by looking for unnatural facial movements or blinking."
    elif "misinformation" in message:
        return "Misinformation is false information that is spread, regardless of intent to mislead. It's important to always check sources and cross-reference information."
    elif "disinformation" in message:
        return "Disinformation is deliberately misleading or biased information; manipulated narrative or facts; propaganda. It's spread with the intent to deceive."
    elif "check sources" in message or "verify" in message:
        return "To verify a source, look for established news organizations with a history of journalistic integrity. Check for an 'About Us' page, contact information, and look for bylines on articles."
    elif "who are you" in message or "what are you" in message:
        return "I am the InformaTrust Assistant, a simple chatbot designed to answer basic questions about media literacy."
    elif "hello" in message or "hi" in message:
        return "Hello there! How can I help you today?"
    else:
        # Default response if no keywords are matched
        return "I'm not sure how to answer that. Try asking me about 'deepfakes', 'misinformation', or how to 'verify sources'."

# --- API Routes ---
# These are the backend endpoints that the JavaScript `fetch` calls will connect to.

@app.route('/')
def serve_index():
    """Serves the main index.html file to the browser."""
    return send_from_directory('.', 'index.html')

@app.route('/analyze', methods=['POST'])
def analyze_text_route():
    """
    Endpoint for analyzing text. It receives text from the frontend,
    runs the analyzer function, and returns the result as JSON.
    """
    data = request.get_json()
    if not data or 'text' not in data:
        return jsonify({"error": "Invalid request. 'text' key is required."}), 400
        
    text_to_analyze = data['text']
    result = simple_text_analyzer(text_to_analyze)
    
    return jsonify(result)

@app.route('/chatbot', methods=['POST'])
def chatbot_response_route():
    """
    Endpoint for the chatbot. It receives a message from the frontend,
    gets a reply from the chatbot function, and returns it as JSON.
    """
    data = request.get_json()
    if not data or 'message' not in data:
        return jsonify({"error": "Invalid request. 'message' key is required."}), 400
        
    user_message = data['message']
    bot_reply = simple_chatbot(user_message)
    
    return jsonify({"response": bot_reply})

# --- Main Execution ---
if __name__ == '__main__':
    # Instead of using app.run(), we now use the waitress `serve` function.
    # This runs the app on a production-ready WSGI server.
    # host='0.0.0.0' makes the server accessible from other devices on your network.
    print("Starting production server with Waitress on http://127.0.0.1:5000")
    serve(app, host='0.0.0.0', port=5000)

