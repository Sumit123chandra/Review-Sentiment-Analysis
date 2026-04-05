import os
import pandas as pd
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from models.sentiment import predict_sentiment

router = APIRouter()

# ── Load processed data once at startup ──────────────────────────────────────
DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'data')

def _load(filename):
    path = os.path.join(DATA_DIR, filename)
    if not os.path.exists(path):
        return None
    return pd.read_csv(path)

reviews_df = _load('reviews_final.csv')
topics_df  = _load('topic_summary.csv')


# ── Request / Response schemas ────────────────────────────────────────────────
class ReviewRequest(BaseModel):
    text: str


# ── Helpers ───────────────────────────────────────────────────────────────────
def _require_data():
    if reviews_df is None:
        raise HTTPException(
            status_code=503,
            detail="Dataset not found. Run the notebooks first."
        )


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/summary")
def get_summary():
    """Overall sentiment breakdown + basic stats."""
    _require_data()
    counts = reviews_df['final_sentiment'].value_counts().to_dict()
    total  = len(reviews_df)
    return {
        "total_reviews": total,
        "positive": counts.get("Positive", 0),
        "neutral":  counts.get("Neutral",  0),
        "negative": counts.get("Negative", 0),
        "positive_pct": round(counts.get("Positive", 0) / total * 100, 1),
        "neutral_pct":  round(counts.get("Neutral",  0) / total * 100, 1),
        "negative_pct": round(counts.get("Negative", 0) / total * 100, 1),
        "avg_sentiment_score": round(reviews_df['vader_compound'].mean(), 4),
    }


@router.get("/trends")
def get_trends(period: str = "monthly"):
    """Sentiment trend over time (monthly or weekly)."""
    _require_data()
    df = reviews_df.copy()
    df['review_date'] = pd.to_datetime(df['review_date'], errors='coerce')
    df = df.dropna(subset=['review_date'])

    if period == "weekly":
        df['period'] = df['review_date'].dt.to_period('W').astype(str)
    else:
        df['period'] = df['review_date'].dt.to_period('M').astype(str)

    grouped = df.groupby('period').agg(
        avg_score=('vader_compound', 'mean'),
        positive=('final_sentiment', lambda x: (x == 'Positive').sum()),
        neutral=('final_sentiment',  lambda x: (x == 'Neutral').sum()),
        negative=('final_sentiment', lambda x: (x == 'Negative').sum()),
        total=('final_sentiment', 'count')
    ).reset_index()

    grouped['avg_score'] = grouped['avg_score'].round(4)
    return grouped.sort_values('period').to_dict(orient='records')


@router.get("/topics")
def get_topics():
    """Topic list with sentiment breakdown."""
    if topics_df is None:
        raise HTTPException(status_code=503, detail="Topic data not found. Run notebook 03.")
    return topics_df.to_dict(orient='records')


@router.get("/reviews/sample")
def get_sample_reviews(sentiment: str = None, n: int = 10):
    """Return n sample reviews, optionally filtered by sentiment."""
    _require_data()
    df = reviews_df.copy()
    if sentiment:
        df = df[df['final_sentiment'].str.lower() == sentiment.lower()]
    sample = df.sample(min(n, len(df)), random_state=42)
    return sample[['review_text', 'stars', 'final_sentiment',
                   'bert_confidence', 'vader_compound']].to_dict(orient='records')


@router.post("/predict")
def predict(request: ReviewRequest):
    """Live prediction: submit a review text, get sentiment back."""
    if not request.text.strip():
        raise HTTPException(status_code=400, detail="Text cannot be empty.")
    result = predict_sentiment(request.text)
    return result


@router.get("/health")
def health():
    return {"status": "ok", "data_loaded": reviews_df is not None}