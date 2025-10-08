import React, { useState } from 'react';
import { auth } from '../firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail
} from "firebase/auth";
import './LoginPage.css';

function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');

  const handleRegister = async () => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      alert(`Successfully registered ${userCredential.user.email}!`);
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const handleLogin = async () => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      alert(`Successfully logged in as ${userCredential.user.email}!`);
    } catch (error) {
      alert(`Error: ${error.message}`);
    }
  };

  const handlePasswordReset = async () => {
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      alert("Password reset email sent!");
      setShowReset(false);
    } catch (err) {
      alert("Error: " + err.message);
    }
  };

  return (
    <div className="login-container">
      {!showReset ? (
        <>
          <h1>CityZen Portal</h1>
          <h2>Login or Register</h2>
          <div>
            <label>Email:</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div>
            <label>Password:</label>
            <input
              type="password"
              placeholder="Enter your password"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <div className="btn-group">
            <button onClick={handleLogin}>Login</button>
            <button onClick={handleRegister}>Register</button>
            <button className="forgot-btn" onClick={() => setShowReset(true)}>Forgot Password?</button>
          </div>
        </>
      ) : (
        <>
          <h2>Reset Password</h2>
          <div>
            <label>Email:</label>
            <input
              type="email"
              placeholder="Enter your email"
              value={resetEmail}
              onChange={e => setResetEmail(e.target.value)}
            />
          </div>
          <div className="btn-group">
            <button onClick={handlePasswordReset}>Send Reset Link</button>
            <button onClick={() => setShowReset(false)}>Cancel</button>
          </div>
        </>
      )}
    </div>
  );
}

export default LoginPage;
