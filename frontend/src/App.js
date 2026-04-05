import React from 'react';
import { BrowserRouter, Routes, Route, NavLink } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import Predictor from './pages/Predictor';
import Topics from './pages/Topics';
import './App.css';

function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <div className="app">
        <nav className="navbar">
          <div className="nav-brand">📊 SentimentIQ</div>
          <div className="nav-links">
            <NavLink to="/" end className={({ isActive }) => isActive ? 'active' : ''}>Dashboard</NavLink>
            <NavLink to="/topics" className={({ isActive }) => isActive ? 'active' : ''}>Topics</NavLink>
            <NavLink to="/predict" className={({ isActive }) => isActive ? 'active' : ''}>Live Predictor</NavLink>
          </div>
        </nav>
        <main className="main-content">
          <Routes>
            <Route path="/"       element={<Dashboard />} />
            <Route path="/topics" element={<Topics />} />
            <Route path="/predict" element={<Predictor />} />
          </Routes>
        </main>
      </div>
    </BrowserRouter>
  );
}

export default App;