import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, orderBy } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import AdminUserManagement from './AdminUserManagement';
import './AdminDashboard.css';

function AdminDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [allComplaints, setAllComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('complaints');

  useEffect(() => {
    // Fetch submitted complaints for verification
    const complaintsRef = collection(db, 'complaints');
    const submittedQuery = query(
      complaintsRef,
      where('status', '==', 'submitted'),
      orderBy('priority', 'desc'),
      orderBy('submittedAt', 'asc')
    );
    
    const unsubscribeSubmitted = onSnapshot(submittedQuery, (querySnapshot) => {
      const submittedComplaints = [];
      querySnapshot.forEach((doc) => {
        console.log("Complaint doc:", doc.id, doc.data());
        submittedComplaints.push({ id: doc.id, ...doc.data() });
      });
      setComplaints(submittedComplaints);
      setIsLoading(false);
    }, (error) => {
      console.error("Error fetching complaints:", error);
      alert("Error loading complaints: " + error.message);
      setIsLoading(false);
    });

    // Fetch all complaints for overview
    const allQuery = query(complaintsRef, orderBy('submittedAt', 'desc'));
    const unsubscribeAll = onSnapshot(allQuery, (querySnapshot) => {
      const allComplaintsList = [];
      querySnapshot.forEach((doc) => {
        allComplaintsList.push({ id: doc.id, ...doc.data() });
      });
      setAllComplaints(allComplaintsList);
    });

    return () => {
      unsubscribeSubmitted();
      unsubscribeAll();
    };
  }, []);

  const handleVerifyAndForward = async (complaintId, department) => {
    const complaintRef = doc(db, 'complaints', complaintId);
    try {
      await updateDoc(complaintRef, {
        status: 'verified',
        verifiedAt: new Date(),
        priority: false,
        assignedDepartment: department
      });
      alert(`Complaint verified and forwarded to ${department.replace('_', ' ')} Department!`);
    } catch (error) {
      alert('Error verifying complaint: ' + error.message);
    }
  };

  const handleLogout = () => {
    signOut(auth).then(() => alert('You have been logged out.'));
  };

  const formatDepartment = (department) => {
    if (!department) return 'Not Classified';
    return department.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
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

  const getStatusColor = (status) => {
    const colors = {
      'submitted': '#ff9800',
      'verified': '#2196f3',
      'assigned': '#9c27b0',
      'in_progress': '#ff5722',
      'resolved': '#4caf50'
    };
    return colors[status] || '#9e9e9e';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'submitted': '📝',
      'verified': '✅',
      'assigned': '👷',
      'in_progress': '🔄',
      'resolved': '✔️'
    };
    return icons[status] || '❓';
  };

  return (
    <div className="admin-dashboard">
      <h1>🔧 Admin Control Panel</h1>
      <p>Logged in as: <strong>{auth.currentUser?.email}</strong></p>
      <button onClick={handleLogout}>🚪 Logout</button>

      {/* Admin Stats */}
      <div className="admin-stats">
        <div className="stat-card">
          <h3>{complaints.length}</h3>
          <p>📋 Pending Verification</p>
        </div>
        <div className="stat-card">
          <h3>{allComplaints.filter(c => c.status === 'resolved').length}</h3>
          <p>✅ Resolved</p>
        </div>
        <div className="stat-card">
          <h3>{allComplaints.filter(c => c.status === 'in_progress').length}</h3>
          <p>🔄 In Progress</p>
        </div>
        <div className="stat-card">
          <h3>{allComplaints.length}</h3>
          <p>📊 Total Complaints</p>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="admin-tabs">
        <button 
          className={activeTab === 'complaints' ? 'active' : ''} 
          onClick={() => setActiveTab('complaints')}
        >
          📋 Pending Verification ({complaints.length})
        </button>
        <button 
          className={activeTab === 'overview' ? 'active' : ''} 
          onClick={() => setActiveTab('overview')}
        >
          📊 All Complaints ({allComplaints.length})
        </button>
        <button 
          className={activeTab === 'users' ? 'active' : ''} 
          onClick={() => setActiveTab('users')}
        >
          👥 User Management
        </button>
      </nav>

      {/* Tab Content */}
      {activeTab === 'complaints' ? (
        <div className="complaints-section">
          <h2>New Submitted Complaints</h2>
          {isLoading ? (
            <p>Loading complaints...</p>
          ) : complaints.length > 0 ? (
            <ul>
              {complaints.map((complaint) => (
                <li key={complaint.id} className="complaint-item">
                  <div className="complaint-content">
                    <div className="complaint-details">
                      <p><strong>📝 Description:</strong> {complaint.description}</p>
                      <p><strong>👤 Submitted by:</strong> {complaint.submittedBy}</p>
                      <p><strong>📍 Location:</strong> 
                        <a 
                          href={`https://www.google.com/maps?q=${complaint.location?.lat},${complaint.location?.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ marginLeft: '8px', color: '#2196f3' }}
                        >
                          🗺️ View on Map
                        </a>
                      </p>
                      <p>
                        <strong>🤖 AI Classification:</strong> 
                        <span 
                          className="department-badge" 
                          style={{ backgroundColor: getDepartmentColor(complaint.department) }}
                        >
                          {formatDepartment(complaint.department)}
                        </span>
                      </p>
                      <p><strong>⚡ Priority:</strong> {complaint.priority ? '🔴 High' : '🟢 Normal'}</p>
                      {complaint.submittedAt && (
                        <p><strong>📅 Submitted:</strong> {complaint.submittedAt.toDate().toLocaleString()}</p>
                      )}
                    </div>

                    <div className="complaint-images">
                      {complaint.imageUrl && (
                        <div className="issue-image">
                          <label>📷 Issue Image:</label>
                          <img 
                            src={complaint.imageUrl} 
                            alt="Issue" 
                            style={{ 
                              maxWidth: '200px', 
                              maxHeight: '150px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              cursor: 'pointer'
                            }}
                            onClick={() => window.open(complaint.imageUrl, '_blank')}
                            title="Click to view full image"
                          />
                        </div>
                      )}

                      {complaint.completionImageUrl && (
                        <div className="completion-image-admin">
                          <label>✅ Work Completed:</label>
                          <img 
                            src={complaint.completionImageUrl} 
                            alt="Work Completed" 
                            style={{ 
                              maxWidth: '200px', 
                              maxHeight: '150px',
                              borderRadius: '8px',
                              objectFit: 'cover',
                              cursor: 'pointer',
                              border: '3px solid #4caf50'
                            }}
                            onClick={() => window.open(complaint.completionImageUrl, '_blank')}
                            title="Click to view completion proof"
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="complaint-actions">
                    <button 
                      onClick={() => handleVerifyAndForward(complaint.id, complaint.department)}
                      className="verify-btn"
                    >
                      ✅ Verify & Forward to {formatDepartment(complaint.department)}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="no-complaints">
              <p>No new complaints to verify.</p>
              <p style={{ fontSize: '14px', color: '#666' }}>
                Complaints will appear here once citizens submit them through the portal.
              </p>
            </div>
          )}
        </div>
      ) : activeTab === 'overview' ? (
        <div className="overview-section">
          <h2>All Complaints Overview</h2>
          {allComplaints.length > 0 ? (
            <ul>
              {allComplaints.map((complaint) => (
                <li key={complaint.id} className="complaint-item overview-item">
                  <div className="complaint-content">
                    <div className="complaint-details">
                      <p><strong>📝 Description:</strong> {complaint.description}</p>
                      <p><strong>👤 Submitted by:</strong> {complaint.submittedBy}</p>
                      <p>
                        <strong>📊 Status:</strong> 
                        <span 
                          className="status-badge" 
                          style={{ backgroundColor: getStatusColor(complaint.status) }}
                        >
                          {getStatusIcon(complaint.status)} {complaint.status?.toUpperCase()}
                        </span>
                      </p>
                      <p>
                        <strong>🏛️ Department:</strong> 
                        <span 
                          className="department-badge" 
                          style={{ backgroundColor: getDepartmentColor(complaint.department) }}
                        >
                          {formatDepartment(complaint.department)}
                        </span>
                      </p>
                      {complaint.submittedAt && (
                        <p><strong>📅 Submitted:</strong> {complaint.submittedAt.toDate().toLocaleString()}</p>
                      )}
                      {complaint.resolvedAt && (
                        <p><strong>✅ Resolved:</strong> {complaint.resolvedAt.toDate().toLocaleString()}</p>
                      )}
                    </div>

                    <div className="complaint-images">
                      {complaint.imageUrl && (
                        <div className="issue-image">
                          <label>📷 Issue:</label>
                          <img 
                            src={complaint.imageUrl} 
                            alt="Issue" 
                            style={{ 
                              maxWidth: '120px', 
                              maxHeight: '90px',
                              borderRadius: '6px',
                              objectFit: 'cover',
                              cursor: 'pointer'
                            }}
                            onClick={() => window.open(complaint.imageUrl, '_blank')}
                            title="Click to view full image"
                          />
                        </div>
                      )}

                      {complaint.completionImageUrl && (
                        <div className="completion-image-admin">
                          <label>✅ Completed:</label>
                          <img 
                            src={complaint.completionImageUrl} 
                            alt="Work Completed" 
                            style={{ 
                              maxWidth: '120px', 
                              maxHeight: '90px',
                              borderRadius: '6px',
                              objectFit: 'cover',
                              cursor: 'pointer',
                              border: '2px solid #4caf50'
                            }}
                            onClick={() => window.open(complaint.completionImageUrl, '_blank')}
                            title="Click to view completion proof"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="no-complaints">
              <p>No complaints found.</p>
            </div>
          )}
        </div>
      ) : (
        <AdminUserManagement />
      )}
    </div>
  );
}

export default AdminDashboard;
