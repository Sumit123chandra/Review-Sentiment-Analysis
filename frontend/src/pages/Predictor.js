import React, { useState } from 'react';
import { predictReview } from '../utils/api';

const COLORS = { Positive: '#4361ee', Negative: '#f72585', Neutral: '#64748b' };
const EMOJI  = { Positive: '😊', Negative: '😠', Neutral: '😐' };
const BG     = { Positive: '#eef2ff', Negative: '#fff0f7', Neutral: '#f8faff' };

const EXAMPLES = [
  { label: 'Positive', text: "Absolutely loved the experience! Staff was incredibly helpful and food was delicious. Will definitely come back." },
  { label: 'Negative', text: "Terrible service. Waited 45 minutes and the order was still wrong. Manager was rude. Never coming back." },
  { label: 'Neutral',  text: "It was okay, nothing special. Average food at an average price. Wouldn't go out of my way for it." },
  { label: 'Positive', text: "Best burger I've had in years. Crispy fries, fresh ingredients, great value. Highly recommend!" },
  { label: 'Negative', text: "Product broke after 2 days. Complete waste of money. Customer support was useless and dismissive." },
];

export default function Predictor() {
  const [text,    setText]    = useState('');
  const [result,  setResult]  = useState(null);
  const [loading, setLoading] = useState(false);
  const [error,   setError]   = useState(null);

  const handlePredict = async () => {
    if (!text.trim()) return;
    setLoading(true);
    setResult(null);
    setError(null);
    try {
      const res = await predictReview(text);
      setResult(res);
    } catch {
      setError('Prediction failed. Make sure the backend is running on port 8000.');
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && e.ctrlKey) handlePredict();
  };

  return (
    <>
      <div className="page-header">
        <h1>Live Review Predictor</h1>
        <p>Type any customer review and get real-time sentiment from VADER + DistilBERT · Press Ctrl+Enter to analyze</p>
      </div>

      <div className="predictor-wrap">
        {/* Example buttons */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize:11, fontWeight:700, color:'#94a3b8', marginBottom:8, textTransform:'uppercase', letterSpacing:'0.6px' }}>
            Try an example
          </div>
          <div className="example-btns">
            {EXAMPLES.map((ex, i) => (
              <button key={i} className="example-btn"
                onClick={() => { setText(ex.text); setResult(null); }}>
                {ex.label} {i+1}
              </button>
            ))}
          </div>
        </div>

        <textarea
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Paste or type a customer review here... (Ctrl+Enter to analyze)"
        />

        <div style={{ display:'flex', alignItems:'center', gap:14, marginTop:4 }}>
          <button className="predict-btn" onClick={handlePredict} disabled={loading || !text.trim()}>
            {loading ? '⟳ Analyzing...' : 'Analyze Sentiment →'}
          </button>
          <span style={{ fontSize:12, color:'#94a3b8' }}>{text.length} chars</span>
        </div>

        {error && <div className="error" style={{ marginTop:16 }}>⚠️ {error}</div>}

        {result && (
          <div className="result-card" style={{ borderColor: COLORS[result.final_label], background: BG[result.final_label] }}>

            <div className="result-top">
              <span className="result-emoji">{EMOJI[result.final_label]}</span>
              <div>
                <div className="result-label" style={{ color: COLORS[result.final_label] }}>
                  {result.final_label}
                </div>
                <div className="result-sub">Final prediction · DistilBERT model</div>
              </div>
            </div>

            <div className="model-comparison">
              {/* VADER */}
              <div>
                <div className="model-box-label">VADER (rule-based)</div>
                <div className="model-box-value" style={{ color: COLORS[result.vader_label] }}>
                  {result.vader_label}
                </div>
                <div className="model-box-meta">Compound score: {result.vader_compound}</div>
                <div style={{ marginTop:8 }}>
                  <div className="conf-bar-bg">
                    <div className="conf-bar-fill" style={{
                      width: `${Math.abs(result.vader_compound) * 100}%`,
                      background: COLORS[result.vader_label]
                    }}/>
                  </div>
                  <div style={{ fontSize:11, color:'#94a3b8', marginTop:3 }}>
                    Intensity: {(Math.abs(result.vader_compound)*100).toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* BERT */}
              <div>
                <div className="model-box-label">DistilBERT (transformer)</div>
                <div className="model-box-value" style={{ color: COLORS[result.bert_label] }}>
                  {result.bert_label}
                </div>
                <div className="model-box-meta">Model confidence</div>
                <div style={{ marginTop:8 }}>
                  <div className="conf-bar-bg">
                    <div className="conf-bar-fill" style={{
                      width: `${result.bert_confidence * 100}%`,
                      background: COLORS[result.bert_label]
                    }}/>
                  </div>
                  <div style={{ fontSize:11, color:'#94a3b8', marginTop:3 }}>
                    Confidence: {(result.bert_confidence * 100).toFixed(1)}%
                  </div>
                </div>
              </div>
            </div>

            <div className="agree-badge">
              {result.vader_label === result.bert_label
                ? `Both models agree — ${result.final_label}`
                : `⚠️ Models disagree: VADER says ${result.vader_label}, BERT says ${result.bert_label}. Using BERT as final prediction.`
              }
            </div>
          </div>
        )}
      </div>
    </>
  );
}