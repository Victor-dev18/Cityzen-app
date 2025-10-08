import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import './DeptHeadDashboard.css';

function DeptHeadDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [workers, setWorkers] = useState([]);
  const [userDepartment, setUserDepartment] = useState(null);
  const [userName, setUserName] = useState('');
  const [selectedWorkers, setSelectedWorkers] = useState({});
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUserDepartment = async () => {
      if (!auth.currentUser) return;
      
      try {
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setUserDepartment(userData.department);
          setUserName(userData.name || 'Department Head');

          // Fetch complaints for this department that are verified
          const complaintsQuery = query(
            collection(db, 'complaints'),
            where('status', '==', 'verified'),
            where('assignedDepartment', '==', userData.department)
          );
          
          const unsubscribeComplaints = onSnapshot(complaintsQuery, (snapshot) => {
            const deptComplaints = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setComplaints(deptComplaints);
            setIsLoading(false);
          });

          // Fetch workers from same department
          const workersQuery = query(
            collection(db, 'users'),
            where('role', '==', 'worker'),
            where('department', '==', userData.department)
          );
          
          const unsubscribeWorkers = onSnapshot(workersQuery, (snapshot) => {
            setWorkers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() })));
          });

          return () => {
            unsubscribeComplaints();
            unsubscribeWorkers();
          };
        } else {
          console.error('User document not found');
          setIsLoading(false);
        }
      } catch (error) {
        console.error('Error fetching user data:', error);
        setIsLoading(false);
      }
    };

    fetchUserDepartment();
  }, []);

  const handleAssign = async (complaintId) => {
    const workerUid = selectedWorkers[complaintId];
    if (!workerUid) {
      alert("Please select a worker to assign.");
      return;
    }
    
    const complaintRef = doc(db, 'complaints', complaintId);
    try {
      await updateDoc(complaintRef, {
        status: 'assigned',
        assignedTo: workerUid,
        assignedAt: new Date()
      });
      alert('Complaint assigned successfully!');
    } catch (error) {
      alert('Error assigning complaint: ' + error.message);
    }
  };

  const handleWorkerSelection = (complaintId, workerUid) => {
    setSelectedWorkers(prevState => ({
      ...prevState,
      [complaintId]: workerUid
    }));
  };

  const getWorkerActivity = (workerUid) => {
    if (!workerUid) return { completed: 0, assigned: 0, notStarted: 0 };
    
    // Get all complaints assigned to this worker (from all statuses)
    const workerComplaints = complaints.filter(c => c.assignedTo === workerUid);
    
    return {
      assigned: workerComplaints.filter(t => t.status === 'assigned').length,
      inProgress: workerComplaints.filter(t => t.status === 'in_progress').length,
      completed: workerComplaints.filter(t => t.status === 'resolved').length,
    };
  };

  const formatDepartment = (department) => {
    if (!department) return 'Unknown Department';
    return department.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const handleLogout = () => {
    signOut(auth).then(() => alert('You have been logged out.'));
  };

  if (isLoading) {
    return (
      <div className="depthead-dashboard">
        <p>Loading department data...</p>
      </div>
    );
  }

  return (
    <div className="depthead-dashboard">
      <h1>🏛️ {formatDepartment(userDepartment)} Department</h1>
      <p>Department Head: <strong>{userName}</strong> ({auth.currentUser?.email})</p>
      <button onClick={handleLogout}>🚪 Logout</button>
      <hr />

      <div className="department-stats">
        <div className="stat-card">
          <h3>{complaints.length}</h3>
          <p>📋 New Tasks</p>
        </div>
        <div className="stat-card">
          <h3>{workers.length}</h3>
          <p>👷‍♂️ Available Workers</p>
        </div>
        <div className="stat-card">
          <h3>{complaints.filter(c => c.status === 'assigned').length}</h3>
          <p>⏳ Assigned Tasks</p>
        </div>
      </div>

      <h2>📋 Verified Complaints for Your Department</h2>
      {complaints.length > 0 ? (
        <ul>
          {complaints.map((complaint) => (
            <li key={complaint.id} className="complaint-item">
              <div className="complaint-content">
                <div className="complaint-details">
                  <p><strong>📝 Description:</strong> {complaint.description}</p>
                  <p><strong>👤 Submitted by:</strong> {complaint.submittedBy}</p>
                  <p><strong>📅 Submitted:</strong> {complaint.submittedAt?.toDate().toLocaleString()}</p>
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
                  {complaint.priority && <p className="priority-badge">🔴 High Priority</p>}
                </div>

                {complaint.imageUrl && (
                  <div className="complaint-image">
                    <img 
                      src={complaint.imageUrl} 
                      alt="Issue" 
                      style={{ 
                        maxWidth: '150px', 
                        maxHeight: '120px',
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

              <div className="assignment-section">
                <select
                  onChange={(e) => handleWorkerSelection(complaint.id, e.target.value)}
                  value={selectedWorkers[complaint.id] || ''}
                  className="worker-select"
                >
                  <option value="">👷‍♂️ Select a Worker</option>
                  {workers.map(worker => (
                    <option key={worker.uid} value={worker.uid}>
                      {worker.name} ({worker.email})
                    </option>
                  ))}
                </select>
                <button 
                  onClick={() => handleAssign(complaint.id)}
                  className="assign-btn"
                  disabled={!selectedWorkers[complaint.id]}
                >
                  ✅ Assign Task
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="no-complaints">
          <p>📭 No complaints assigned to your department.</p>
          <p style={{ fontSize: '14px', color: '#666' }}>
            Complaints will appear here after admin verification and forwarding.
          </p>
        </div>
      )}

      {/* Active Workers Hover Dropdown */}
      <div
        className="active-workers-dropdown"
        onMouseEnter={() => setDropdownOpen(true)}
        onMouseLeave={() => setDropdownOpen(false)}
      >
        <button className="active-workers-btn">
          👷‍♂️ Department Workers ({workers.length}) {dropdownOpen ? '▲' : '▼'}
        </button>

        {dropdownOpen && (
          <div className="active-workers-list">
            <h4>👥 Your Department Workers</h4>
            {workers.length > 0 ? (
              workers.map(worker => {
                const activity = getWorkerActivity(worker.uid);
                return (
                  <div key={worker.uid} className="worker-summary">
                    <p><strong>{worker.name}</strong></p>
                    <p>📧 {worker.email}</p>
                    <p>📊 Tasks: {activity.assigned} assigned, {activity.inProgress} in progress, {activity.completed} completed</p>
                  </div>
                );
              })
            ) : (
              <p>❌ No workers assigned to your department.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default DeptHeadDashboard;
