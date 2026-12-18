import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadStats() {
    setLoading(true);
    try {
      const res = await api.get('/dashboard');
      setStats(res.data.data);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard stats.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStats();
  }, []);

  if (loading) return <div className="container">Loading dashboard...</div>;
  if (error || !stats) {
    return (
      <div className="container">
        <div className="alert-error">{error || 'Dashboard stats are unavailable.'}</div>
        <button className="btn btn-secondary" onClick={loadStats} style={{ marginTop: '1rem' }}>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1>Shift Overview</h1>
          <p className="muted">Live metrics from MongoDB aggregation</p>
        </div>
        <Link className="btn btn-primary" to="/handovers">
          Create Shift Handover
        </Link>
      </div>

      <div className="stats-grid">
        <div className="card stat-card">
          <span className="muted">Total Incidents</span>
          <strong>{stats.totalIncidents}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Open</span>
          <strong>{stats.openIncidents}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Critical</span>
          <strong className="text-danger">{stats.criticalIncidents}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Resolved</span>
          <strong className="text-success">{stats.resolvedIncidents}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Pending Handovers</span>
          <strong>{stats.pendingHandovers}</strong>
        </div>
        <div className="card stat-card">
          <span className="muted">Runbooks</span>
          <strong>{stats.totalRunbooks}</strong>
        </div>
      </div>

      <div className="card" style={{ marginTop: '1.25rem' }}>
        <h2>Recent Incident Activity</h2>
        {stats.recentIncidents.length === 0 ? (
          <p className="muted">No incidents yet. Go to Incidents to report one.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Service</th>
                <th>Severity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {stats.recentIncidents.map((inc) => (
                <tr key={inc._id}>
                  <td>{inc.title}</td>
                  <td>{inc.service}</td>
                  <td>
                    <span className={`badge sev-${inc.severity.toLowerCase()}`}>
                      {inc.severity}
                    </span>
                  </td>
                  <td>
                    <span className="badge">{inc.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}