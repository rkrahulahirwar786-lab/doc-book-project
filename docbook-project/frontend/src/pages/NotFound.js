import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="card empty">
      <h2>Page not found</h2>
      <p>The page you're looking for doesn't exist.</p>
      <Link className="btn" to="/">Back to doctors</Link>
    </div>
  );
}
