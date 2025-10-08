import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { auth, db } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import AdminDashboard from './components/AdminDashboard';
import DeptHeadDashboard from './components/DeptHeadDashboard';
import WorkerDashboard from './components/WorkerDashboard';

function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [userRole, setUserRole] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists() && userDoc.data().role) {
          setUserRole(userDoc.data().role);
        } else {
          setUserRole('citizen');
        }
        setCurrentUser(user);
      } else {
        setCurrentUser(null);
        setUserRole(null);
      }
      setIsLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (isLoading) {
    return <div>Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route path="/login" element={!currentUser ? <LoginPage /> : <Navigate to="/" />} />
        <Route path="/" element={
          currentUser ? (
            userRole === 'admin' ? <Navigate to="/admin" /> :
            userRole === 'depthead' ? <Navigate to="/depthead" /> :
            userRole === 'worker' ? <Navigate to="/worker" /> :
            <Navigate to="/citizen" />
          ) : <Navigate to="/login" />
        } />
        <Route path="/citizen" element={currentUser && userRole === 'citizen' ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/admin" element={currentUser && userRole === 'admin' ? <AdminDashboard /> : <Navigate to="/login" />} />
        <Route path="/depthead" element={currentUser && userRole === 'depthead' ? <DeptHeadDashboard /> : <Navigate to="/login" />} />
        <Route path="/worker" element={currentUser && userRole === 'worker' ? <WorkerDashboard /> : <Navigate to="/login" />} />
      </Routes>
    </Router>
  );
}

export default App;
