import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { authAPI } from '../services/api';

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setResult(null);
    try {
      const response = await authAPI.forgotPassword(email);
      setResult(response.data.data || {});
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset request failed. Please try again.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <h1>Forgot Password</h1>
          <form className="auth-form" onSubmit={submit}>
            <input value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email address" type="email" required />
            <button className="btn btn-primary btn-full" type="submit">Send Reset Link</button>
          </form>
          {error && <div className="alert alert-error mt-md">{error}</div>}
          {result && (
            <div className="alert alert-info mt-md">
              {result.reset_token ? (
                <span>
                  Reset token generated.
                  <input className="token-display" value={result.reset_token} readOnly />
                  <button
                    className="btn btn-secondary btn-sm"
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(result.reset_token);
                      setCopied(true);
                    }}
                  >
                    {copied ? 'Copied' : 'Copy Token'}
                  </button>
                  <Link className="btn btn-primary btn-sm" to={`/reset-password?token=${result.reset_token}`}>Continue</Link>
                </span>
              ) : (
                <span>If this email exists, reset instructions have been sent.</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    try {
      if (!token.trim()) {
        setError('Please enter the reset token from your email or reset link.');
        return;
      }
      if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(password)) {
        setError('Password must be at least 8 characters and include uppercase, lowercase, and a number.');
        return;
      }
      await authAPI.resetPassword(token.trim(), password);
      setNotice('Password reset successful. You can login now.');
    } catch (err) {
      setError(err.response?.data?.message || 'Password reset failed. Check the token and password rules.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">
        <div className="auth-card">
          <h1>Reset Password</h1>
          {notice && <div className="alert alert-success">{notice}</div>}
          {error && <div className="alert alert-error">{error}</div>}
          <p className="auth-subtitle">Use at least 8 characters with uppercase, lowercase, and a number.</p>
          <form className="auth-form" onSubmit={submit}>
            <input value={token} onChange={(event) => setToken(event.target.value)} placeholder="Reset token" required />
            <input value={password} onChange={(event) => setPassword(event.target.value)} placeholder="New password" type="password" required />
            <button className="btn btn-primary btn-full" type="submit">Reset Password</button>
          </form>
        </div>
      </div>
    </div>
  );
}
