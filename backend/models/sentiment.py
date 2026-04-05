from vaderSentiment.vaderSentiment import SentimentIntensityAnalyzer
from transformers import pipeline as hf_pipeline
from utils.preprocess import clean_text

# Initialize models once at module level (loaded once, reused)
_vader = SentimentIntensityAnalyzer()
_bert = None  # lazy-loaded on first use


def _get_bert():
    global _bert
    if _bert is None:
        print("Loading DistilBERT model...")
        _bert = hf_pipeline(
            "text-classification",
            model="distilbert-base-uncased-finetuned-sst-2-english",
            truncation=True,
            max_length=512,
        )
        print("DistilBERT ready.")
    return _bert


def predict_sentiment(text: str) -> dict:
    """
    Run both VADER and DistilBERT on input text.
    Returns compound score, both labels, and confidence.
    """
    cleaned = clean_text(text)

    # VADER
    vader_scores = _vader.polarity_scores(cleaned)
    compound = vader_scores["compound"]
    if compound >= 0.05:
        vader_label = "Positive"
    elif compound <= -0.05:
        vader_label = "Negative"
    else:
        vader_label = "Neutral"

    # BERT
    bert_result = _get_bert()(cleaned[:512])[0]
    confidence = bert_result["score"]
    raw_label  = bert_result["label"]
    if confidence < 0.65:
        bert_label = "Neutral"
    elif raw_label == "POSITIVE":
        bert_label = "Positive"
    else:
        bert_label = "Negative"

    return {
        "vader_compound": round(compound, 4),
        "vader_label":    vader_label,
        "bert_label":     bert_label,
        "bert_confidence": round(confidence, 4),
        "final_label":    bert_label,   # BERT is our primary model
    }