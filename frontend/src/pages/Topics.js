import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer
} from 'recharts';
import { getTopics } from '../utils/api';

export default function Topics() {
  const [topics,  setTopics]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);
  const [sort,    setSort]    = useState('negative');

  useEffect(() => {
    getTopics()
      .then(data => { setTopics(data); setLoading(false); })
      .catch(() => { setError('Could not load topics. Run notebook 03 first.'); setLoading(false); });
  }, []);

  if (loading) return <div className="loading">Loading topics...</div>;
  if (error)   return <div className="error">⚠️ {error}</div>;

  const sorted = [...topics].sort((a, b) =>
    sort === 'negative' ? b.negative_pct - a.negative_pct
    : sort === 'positive' ? b.positive_pct - a.positive_pct
    : b.count - a.count
  );

  const barData = sorted.map(t => ({
    name:     t.topic_name,
    Positive: t.positive_pct,
    Neutral:  t.neutral_pct,
    Negative: t.negative_pct,
  }));

  const getCardClass = (neg) => neg > 45 ? 'topic-card danger' : neg > 30 ? 'topic-card warning' : 'topic-card';

  return (
    <>
      <div className="page-header">
        <h1>Topic Analysis</h1>
        <p>BERTopic discovered {topics.length} themes · Showing which topics drive positive vs negative reviews</p>
      </div>

      {/* Stacked bar chart */}
      <div className="card full-width">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:20 }}>
          <h2 style={{ marginBottom:0 }}>Topic × Sentiment Breakdown</h2>
          <div className="toggle-group" style={{ marginBottom:0 }}>
            {[
              { key:'negative', label:'Most Negative' },
              { key:'positive', label:'Most Positive' },
              { key:'count',    label:'By Volume' },
            ].map(o => (
              <button key={o.key} className={`toggle-btn ${sort===o.key?'active':''}`}
                onClick={() => setSort(o.key)}>{o.label}</button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={Math.max(360, sorted.length * 30)}>
          <BarChart data={barData} layout="vertical" margin={{ left: 130, right: 50, top: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
            <XAxis type="number" domain={[0,100]} tickFormatter={v=>`${v}%`} tick={{ fontSize:11, fill:'#94a3b8' }} />
            <YAxis type="category" dataKey="name" tick={{ fontSize:12, fill:'#374151' }} width={128} />
            <Tooltip formatter={(v,n) => [`${v.toFixed(1)}%`, n]}
              contentStyle={{ borderRadius:10, fontSize:13, border:'1px solid #e4e7ef' }} />
            <Legend iconType="circle" />
            <Bar dataKey="Negative" stackId="a" fill="#f72585" />
            <Bar dataKey="Neutral"  stackId="a" fill="#94a3b8" />
            <Bar dataKey="Positive" stackId="a" fill="#4361ee" radius={[0,3,3,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Topic cards */}
      <div style={{ marginBottom: 16 }}>
        <div className="page-header" style={{ marginBottom: 16 }}>
          <h1 style={{ fontSize:18 }}>Topic Cards</h1>
          <p>Red border = high complaint rate · Orange = moderate · Blue = mostly positive</p>
        </div>
        <div className="topics-grid">
          {sorted.map(t => (
            <div className={getCardClass(t.negative_pct)} key={t.topic_id}>
              <div className="topic-name">{t.topic_name}</div>
              <div className="topic-meta">
                {t.count.toLocaleString()} reviews &nbsp;·&nbsp; {t.keywords}
              </div>
              <div className="topic-bars">
                <span className="positive">↑ {t.positive_pct}%</span>
                <span className="negative">↓ {t.negative_pct}%</span>
                <span className="neutral">~ {t.neutral_pct}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}