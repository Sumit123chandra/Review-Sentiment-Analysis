import React, { useEffect, useState } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, PieChart, Pie, Cell, Legend, BarChart, Bar
} from 'recharts';
import { getSummary, getTrends } from '../utils/api';

const PIE_COLORS = { Positive: '#4361ee', Neutral: '#94a3b8', Negative: '#f72585' };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:'#fff', border:'1px solid #e4e7ef', borderRadius:10, padding:'10px 14px', fontSize:13 }}>
      <div style={{ fontWeight:700, marginBottom:6, color:'#1a1a2e' }}>{label}</div>
      {payload.map(p => (
        <div key={p.name} style={{ color: p.color, fontWeight:600 }}>
          {p.name}: {typeof p.value === 'number' && p.value < 2 ? p.value.toFixed(3) : p.value?.toLocaleString()}
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [trends,  setTrends]  = useState([]);
  const [period,  setPeriod]  = useState('monthly');
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    setLoading(true);
    Promise.all([getSummary(), getTrends(period)])
      .then(([s, t]) => { setSummary(s); setTrends(t); setLoading(false); })
      .catch(() => { setError('Could not load data. Make sure the backend is running on port 8000.'); setLoading(false); });
  }, [period]);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (error)   return <div className="error">⚠️ {error}</div>;

  const pieData = [
    { name: 'Positive', value: summary.positive },
    { name: 'Neutral',  value: summary.neutral  },
    { name: 'Negative', value: summary.negative  },
  ];

  const fmtLabel = (val) => {
    if (!val) return '';
    const parts = val.split('-');
    if (period === 'monthly' && parts.length >= 2) {
      const months = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
      return `${months[parseInt(parts[1])]} '${parts[0].slice(2)}`;
    }
    return val;
  };

  const stats = [
    { label: 'Total Reviews',  value: summary.total_reviews.toLocaleString(), cls: 'total',    sub: 'reviews analyzed',          icon: '' },
    { label: 'Positive',       value: `${summary.positive_pct}%`,             cls: 'positive', sub: `${summary.positive.toLocaleString()} reviews`, icon: '' },
    { label: 'Negative',       value: `${summary.negative_pct}%`,             cls: 'negative', sub: `${summary.negative.toLocaleString()} reviews`, icon: '' },
    { label: 'Avg Sentiment',  value: summary.avg_sentiment_score > 0 ? `+${summary.avg_sentiment_score}` : summary.avg_sentiment_score,
                                                                               cls: summary.avg_sentiment_score >= 0 ? 'positive' : 'negative',
                                                                               sub: 'VADER compound score',       icon: '' },
  ];

  return (
    <>
      <div className="page-header">
        <h1>Sentiment Overview</h1>
        <p>Real-time analysis of {summary.total_reviews.toLocaleString()} customer reviews · Powered by VADER + DistilBERT</p>
      </div>

      <div className="stats-grid">
        {stats.map(s => (
          <div className="stat-card" key={s.label}>
            <div style={{ fontSize: 22, marginBottom: 10 }}>{s.icon}</div>
            <div className="stat-label">{s.label}</div>
            <div className={`stat-value ${s.cls}`}>{s.value}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="chart-grid">
        {/* Donut */}
        <div className="card">
          <h2>Sentiment Distribution</h2>
          <ResponsiveContainer width="100%" height={270}>
            <PieChart>
              <Pie data={pieData} cx="50%" cy="50%" innerRadius={75} outerRadius={115}
                   dataKey="value" paddingAngle={3} strokeWidth={0}>
                {pieData.map(entry => (
                  <Cell key={entry.name} fill={PIE_COLORS[entry.name]} />
                ))}
              </Pie>
              <Tooltip content={<CustomTooltip />} />
              <Legend iconType="circle" />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Sentiment trend */}
        <div className="card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:16 }}>
            <h2 style={{ marginBottom:0 }}>Sentiment Trend</h2>
            <div className="toggle-group" style={{ marginBottom:0 }}>
              {['monthly','weekly'].map(p => (
                <button key={p} className={`toggle-btn ${period===p?'active':''}`} onClick={() => setPeriod(p)}>
                  {p.charAt(0).toUpperCase()+p.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <ResponsiveContainer width="100%" height={230}>
            <LineChart data={trends} margin={{ top:4, right:8, left:-10, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="period" tickFormatter={fmtLabel} tick={{ fontSize:11, fill:'#94a3b8' }} />
              <YAxis domain={[-1,1]} tick={{ fontSize:11, fill:'#94a3b8' }} />
              <Tooltip content={<CustomTooltip />} />
              <Line type="monotone" dataKey="avg_score" stroke="#4361ee"
                    strokeWidth={2.5} dot={false} name="Avg score" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Volume over time */}
      <div className="card full-width">
        <h2>Review Volume by Sentiment</h2>
        <ResponsiveContainer width="100%" height={210}>
          <BarChart data={trends} barSize={6} margin={{ top:4, right:8, left:-10, bottom:0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="period" tickFormatter={fmtLabel} tick={{ fontSize:11, fill:'#94a3b8' }} />
            <YAxis tick={{ fontSize:11, fill:'#94a3b8' }} />
            <Tooltip content={<CustomTooltip />} />
            <Legend iconType="circle" />
            <Bar dataKey="positive" stackId="a" fill="#4361ee" name="Positive" radius={[0,0,0,0]} />
            <Bar dataKey="neutral"  stackId="a" fill="#94a3b8" name="Neutral"  />
            <Bar dataKey="negative" stackId="a" fill="#f72585" name="Negative" radius={[3,3,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </>
  );
}