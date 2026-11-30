import React, { useState, useEffect } from 'react';

export interface UserProfile {
  id: string;
  username: string;
  reputation: number;
  roles: string[];
}

export const CyberpunkDashboard: React.FC<{ title: string }> = ({ title }) => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [count, setCount] = useState<number>(42);

  useEffect(() => {
    const fetchMatrixData = async () => {
      try {
        const response = await fetch('/api/cyber/profile');
        const data = await response.json();
        setProfile(data);
      } catch (err) {
        console.error('Failed to load telemetry', err);
      }
    };
    fetchMatrixData();
  }, []);

  return (
    <div className="dashboard-container">
      <header className="header-neon">
        <h1>{title}</h1>
        <span className="badge">Active Nodes: {count}</span>
      </header>
      <main>
        {profile ? (
          <p>Operator: {profile.username} (Level {profile.reputation})</p>
        ) : (
          <p className="loading">Connecting to Neural Grid...</p>
        )}
        <button onClick={() => setCount(c => c + 1)}>Increment Flux</button>
      </main>
    </div>
  );
};
