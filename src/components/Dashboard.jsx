import React, { useEffect, useState } from 'react';
import { auth, db } from '../firebase';
import { signOut } from 'firebase/auth';
import { collection, query, where, onSnapshot, updateDoc, doc, Timestamp } from 'firebase/firestore';
import ReportForm from './ReportForm';
import './Dashboard.css';

function Dashboard() {
  const [complaints, setComplaints] = useState([]);
  const [showHistory, setShowHistory] = useState(false);

  useEffect(() => {
    if (!auth.currentUser) return;
    const q = query(collection(db, 'complaints'), where('submittedBy', '==', auth.currentUser.email));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const userComplaints = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Sort by submission date (newest first)
      userComplaints.sort((a, b) => {
        if (a.submittedAt && b.submittedAt) {
          return b.submittedAt.toMillis() - a.submittedAt.toMillis();
        }
        return 0;
      });
      setComplaints(userComplaints);
    });
    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    signOut(auth).then(() => alert('You have been logged out.'));
  };

  const reRiseIssue = async (complaintId) => {
    const complaintRef = doc(db, 'complaints', complaintId);
    try {
      await updateDoc(complaintRef, {
        priority: true,
        lastEscalatedAt: Timestamp.now()
      });
      alert('Complaint re-risen for priority!');
    } catch (error) {
      alert('Error re-rising complaint: ' + error.message);
    }
  };

  const isMoreThanTwoDays = (timestamp) => {
    if (!timestamp) return false;
    const twoDaysMillis = 2 * 24 * 60 * 60 * 1000;
    const now = Date.now();
    return (now - timestamp.toMillis()) > twoDaysMillis;
  };

  const formatDepartment = (department) => {
    if (!department) return 'Not Classified';
    return department.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getStatusColor = (status) => {
    const colors = {
      'submitted': '#ff9800',
      'verified': '#2196f3',
      'assigned': '#9c27b0',
      'resolved': '#4caf50'
    };
    return colors[status] || '#9e9e9e';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'submitted': '📝',
      'verified': '✅',
      'assigned': '👷',
      'resolved': '✔️'
    };
    return icons[status] || '❓';
  };

  const getDepartmentColor = (department) => {
    const colors = {
      'ROADS_AND_INFRASTRUCTURE': '#ff5722',
      'WASTE_MANAGEMENT': '#4caf50',
      'WATER_AND_DRAINAGE': '#2196f3',
      'ELECTRICITY': '#ff9800',
      'CONSTRUCTION': '#795548',
      'PUBLIC_SAFETY': '#f44336',
      'PARKS_AND_RECREATION': '#8bc34a',
      'OTHER': '#9e9e9e'
    };
    return colors[department] || '#9e9e9e';
  };

  return (
    <div className="dashboard-container">
      <h1>Welcome to Your CityZen Dashboard</h1>
      <p>Your email is: <strong>{auth.currentUser?.email}</strong></p>
      <button onClick={handleLogout}>Logout</button>

      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>{complaints.length}</h3>
          <p>Total Complaints</p>
        </div>
        <div className="stat-card">
          <h3>{complaints.filter(c => c.status === 'resolved').length}</h3>
          <p>Resolved</p>
        </div>
        <div className="stat-card">
          <h3>{complaints.filter(c => c.status === 'submitted' || c.status === 'verified' || c.status === 'assigned').length}</h3>
          <p>In Progress</p>
        </div>
      </div>

      <h2>Your Complaints & Status</h2>

      <button className="toggle-history-btn" onClick={() => setShowHistory(!showHistory)}>
        {showHistory ? '📁 Hide History' : '📂 Show History'} ({complaints.length})
      </button>

      {showHistory && (
        <div className="history-section">
          {complaints.length > 0 ? (
            <ul className="history-list">
              {complaints.map((complaint) => (
                <li key={complaint.id} className="complaint-history-item">
                  <div className="complaint-header">
                    <div className="complaint-info">
                      <h4>{complaint.description}</h4>
                      <p className="complaint-meta">
                        <span 
                          className="status-badge" 
                          style={{ backgroundColor: getStatusColor(complaint.status) }}
                        >
                          {getStatusIcon(complaint.status)} {complaint.status?.toUpperCase()}
                        </span>
                        <span 
                          className="department-badge" 
                          style={{ backgroundColor: getDepartmentColor(complaint.department) }}
                        >
                          {formatDepartment(complaint.department)}
                        </span>
                      </p>
                      {complaint.submittedAt && (
                        <p className="submission-date">
                          Submitted: {complaint.submittedAt.toDate().toLocaleString()}
                        </p>
                      )}
                      {complaint.priority && (
                        <p className="priority-notice">🔴 High Priority Issue</p>
                      )}
                    </div>

                    {complaint.imageUrl && (
                      <div className="complaint-image-thumb">
                        <img 
                          src={complaint.imageUrl} 
                          alt="Issue" 
                          style={{ 
                            width: '80px', 
                            height: '80px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            cursor: 'pointer'
                          }}
                          onClick={() => window.open(complaint.imageUrl, '_blank')}
                          title="Click to view full image"
                        />
                      </div>
                    )}
                  </div>

                  <div className="complaint-actions">
                    {complaint.status !== 'resolved' && 
                     isMoreThanTwoDays(complaint.submittedAt) && 
                     !complaint.priority && (
                      <button 
                        onClick={() => reRiseIssue(complaint.id)}
                        className="re-rise-btn"
                      >
                        🔄 Re-rise Issue
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="no-complaints">
              <p>No complaints submitted yet.</p>
              <p style={{ fontSize: '14px', color: '#666' }}>
                Use the form below to report your first issue.
              </p>
            </div>
          )}
        </div>
      )}

      <hr />
      <ReportForm />
    </div>
  );
}

export default Dashboard;
