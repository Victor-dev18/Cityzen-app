import React, { useState, useEffect } from 'react';
import { db, auth } from '../firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { uploadImageToCloudinary } from '../services/cloudinaryUpload';
import './WorkerDashboard.css';

function WorkerDashboard() {
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('todo');
  const [isLoading, setIsLoading] = useState(true);
  const [userDepartment, setUserDepartment] = useState(null);
  const [userName, setUserName] = useState('');
  const [completionImages, setCompletionImages] = useState({});
  const [completionImagePreviews, setCompletionImagePreviews] = useState({});
  const [uploadingTasks, setUploadingTasks] = useState({});

  useEffect(() => {
    const fetchUserAndTasks = async () => {
      if (!auth.currentUser) return;

      try {
        // Get user's department and name
        const userDoc = await getDoc(doc(db, 'users', auth.currentUser.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data();
          setUserDepartment(userData.department);
          setUserName(userData.name || 'Worker');
        }

        // Fetch tasks assigned to this worker
        const q = query(
          collection(db, 'complaints'),
          where('assignedTo', '==', auth.currentUser.uid)
        );
        
        const unsubscribe = onSnapshot(q, (snapshot) => {
          const workerTasks = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          // Sort by assignment date (newest first)
          workerTasks.sort((a, b) => {
            if (a.assignedAt && b.assignedAt) {
              return b.assignedAt.toMillis() - a.assignedAt.toMillis();
            }
            return 0;
          });
          setTasks(workerTasks);
          setIsLoading(false);
        });

        return () => unsubscribe();
      } catch (error) {
        console.error('Error fetching user data:', error);
        setIsLoading(false);
      }
    };

    fetchUserAndTasks();
  }, []);

  const handleCompletionImageChange = (taskId, file) => {
    if (file) {
      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }
      
      // Validate file type
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        alert('Please upload a valid image (JPEG, PNG, WebP)');
        return;
      }
      
      setCompletionImages(prev => ({
        ...prev,
        [taskId]: file
      }));
      
      setCompletionImagePreviews(prev => ({
        ...prev,
        [taskId]: URL.createObjectURL(file)
      }));
    }
  };

  const handleStatusChange = async (taskId, newStatus) => {
    const taskRef = doc(db, 'complaints', taskId);
    
    try {
      setUploadingTasks(prev => ({ ...prev, [taskId]: true }));
      
      let updateData = {
        status: newStatus,
        lastUpdated: serverTimestamp()
      };

      // If marking as resolved, upload completion image if provided
      if (newStatus === 'resolved') {
        let completionImageUrl = null;
        
        if (completionImages[taskId]) {
          try {
            completionImageUrl = await uploadImageToCloudinary(completionImages[taskId]);
          } catch (error) {
            alert('Error uploading completion image: ' + error.message);
            setUploadingTasks(prev => ({ ...prev, [taskId]: false }));
            return;
          }
        }
        
        updateData = {
          ...updateData,
          resolvedAt: serverTimestamp(),
          completionImageUrl: completionImageUrl,
          resolvedBy: auth.currentUser.uid
        };
      } else if (newStatus === 'in_progress') {
        updateData.startedAt = serverTimestamp();
      }

      await updateDoc(taskRef, updateData);
      
      // Clear the completion image data for this task
      if (newStatus === 'resolved') {
        setCompletionImages(prev => {
          const updated = { ...prev };
          delete updated[taskId];
          return updated;
        });
        setCompletionImagePreviews(prev => {
          const updated = { ...prev };
          delete updated[taskId];
          return updated;
        });
      }
      
      const statusMessages = {
        'in_progress': 'Task started! 🚀',
        'resolved': 'Task completed successfully! ✅' + (completionImages[taskId] ? ' With proof image uploaded.' : ''),
        'assigned': 'Task moved back to To Do 📋'
      };
      
      alert(statusMessages[newStatus] || `Task status updated to ${newStatus}`);
      
    } catch (error) {
      alert('Error updating task: ' + error.message);
    } finally {
      setUploadingTasks(prev => ({ ...prev, [taskId]: false }));
    }
  };

  const handleLogout = () => {
    signOut(auth).then(() => alert('You have been logged out.'));
  };

  const getDirectionsUrl = (location) => {
    if (!location) return '';
    return `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  };

  const formatDepartment = (department) => {
    if (!department) return 'Unknown Department';
    return department.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const filteredTasks = {
    todo: tasks.filter(t => t.status === 'assigned'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    completed: tasks.filter(t => t.status === 'resolved'),
  };

  if (isLoading) {
    return (
      <div className="worker-dashboard">
        <p>Loading your tasks...</p>
      </div>
    );
  }

  return (
    <div className="worker-dashboard">
      <h1>👷‍♂️ {formatDepartment(userDepartment)} Worker</h1>
      <p>Worker: <strong>{userName}</strong> ({auth.currentUser?.email})</p>
      <button onClick={handleLogout}>🚪 Logout</button>

      <div className="task-stats">
        <div className="stat-card">
          <h3>{filteredTasks.todo.length}</h3>
          <p>📋 To Do</p>
        </div>
        <div className="stat-card">
          <h3>{filteredTasks.in_progress.length}</h3>
          <p>🔄 In Progress</p>
        </div>
        <div className="stat-card">
          <h3>{filteredTasks.completed.length}</h3>
          <p>✅ Completed</p>
        </div>
      </div>

      <nav className="task-tabs">
        <button 
          className={activeTab === 'todo' ? 'active' : ''} 
          onClick={() => setActiveTab('todo')}
        >
          📋 To Do ({filteredTasks.todo.length})
        </button>
        <button 
          className={activeTab === 'in_progress' ? 'active' : ''} 
          onClick={() => setActiveTab('in_progress')}
        >
          🔄 In Progress ({filteredTasks.in_progress.length})
        </button>
        <button 
          className={activeTab === 'completed' ? 'active' : ''} 
          onClick={() => setActiveTab('completed')}
        >
          ✅ Completed ({filteredTasks.completed.length})
        </button>
      </nav>

      <section className="task-list">
        {filteredTasks[activeTab].length === 0 ? (
          <div className="no-tasks">
            <p>📭 No tasks in this category</p>
            {activeTab === 'todo' && (
              <p style={{ fontSize: '14px', color: '#666' }}>
                Your department head will assign tasks here.
              </p>
            )}
          </div>
        ) : (
          <ul>
            {filteredTasks[activeTab].map(task => (
              <li key={task.id} className="task-item">
                <div className="task-header">
                  <div className="task-content">
                    <h4>{task.description}</h4>
                    <p><strong>👤 Reported by:</strong> {task.submittedBy}</p>
                    <p><strong>📅 Assigned:</strong> {task.assignedAt?.toDate().toLocaleString()}</p>
                    {task.priority && <p className="priority-badge">🔴 High Priority</p>}
                    
                    {task.location && (
                      <p>
                        <strong>📍 Location:</strong>
                        <a 
                          href={getDirectionsUrl(task.location)} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ marginLeft: '8px', color: '#2196f3' }}
                        >
                          🗺️ Get Directions
                        </a>
                      </p>
                    )}
                  </div>

                  <div className="task-images">
                    {/* Original Issue Image */}
                    {task.imageUrl && (
                      <div className="issue-image">
                        <label>📷 Original Issue:</label>
                        <img 
                          src={task.imageUrl} 
                          alt="Original Issue" 
                          style={{ 
                            width: '100px', 
                            height: '80px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            cursor: 'pointer'
                          }}
                          onClick={() => window.open(task.imageUrl, '_blank')}
                          title="Click to view full image"
                        />
                      </div>
                    )}

                    {/* Completion Image (for completed tasks) */}
                    {task.completionImageUrl && activeTab === 'completed' && (
                      <div className="completion-image">
                        <label>✅ Work Completed:</label>
                        <img 
                          src={task.completionImageUrl} 
                          alt="Work Completed" 
                          style={{ 
                            width: '100px', 
                            height: '80px',
                            borderRadius: '8px',
                            objectFit: 'cover',
                            cursor: 'pointer',
                            border: '2px solid #4caf50'
                          }}
                          onClick={() => window.open(task.completionImageUrl, '_blank')}
                          title="Click to view completion proof image"
                        />
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="task-actions">
                  {activeTab === 'todo' && (
                    <button 
                      onClick={() => handleStatusChange(task.id, 'in_progress')}
                      className="start-btn"
                      disabled={uploadingTasks[task.id]}
                    >
                      ▶️ Start Work
                    </button>
                  )}
                  
                  {activeTab === 'in_progress' && (
                    <div className="completion-section">
                      {/* Completion Image Upload */}
                      <div className="completion-upload">
                        <label htmlFor={`completion-image-${task.id}`} className="upload-label">
                          📸 Add completion proof (Optional):
                        </label>
                        <input
                          id={`completion-image-${task.id}`}
                          type="file"
                          accept="image/jpeg,image/png,image/jpg,image/webp"
                          onChange={(e) => handleCompletionImageChange(task.id, e.target.files[0])}
                          className="completion-image-input"
                        />
                        {completionImagePreviews[task.id] && (
                          <div className="completion-preview">
                            <img 
                              src={completionImagePreviews[task.id]} 
                              alt="Completion Preview" 
                              style={{ maxWidth: '120px', borderRadius: '6px', marginTop: '8px' }}
                            />
                          </div>
                        )}
                      </div>

                      <div className="action-buttons">
                        <button 
                          onClick={() => handleStatusChange(task.id, 'resolved')}
                          className="complete-btn"
                          disabled={uploadingTasks[task.id]}
                        >
                          {uploadingTasks[task.id] ? '⏳ Completing...' : '✅ Mark Completed'}
                        </button>
                        <button 
                          onClick={() => handleStatusChange(task.id, 'assigned')}
                          className="pause-btn"
                          disabled={uploadingTasks[task.id]}
                        >
                          ⏸️ Pause Work
                        </button>
                      </div>
                    </div>
                  )}
                  
                  {activeTab === 'completed' && (
                    <div className="completion-info">
                      <p>✅ Completed on: {task.resolvedAt?.toDate().toLocaleString()}</p>
                      {task.startedAt && (
                        <p>🚀 Started on: {task.startedAt.toDate().toLocaleString()}</p>
                      )}
                      {task.completionImageUrl && (
                        <p>📸 Completion proof uploaded</p>
                      )}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export default WorkerDashboard;
