import React, { useState, useEffect } from 'react';
import { auth, db } from '../firebase';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { collection, doc, setDoc, onSnapshot, query } from 'firebase/firestore';
import { departments, setupDepartments } from '../services/departmentSetup';
import './AdminUserManagement.css';

function AdminUserManagement() {
  const [users, setUsers] = useState([]);
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    role: 'citizen',
    department: '',
    name: ''
  });
  const [isLoading, setIsLoading] = useState(false);
  const [setupComplete, setSetupComplete] = useState(false);

  useEffect(() => {
    // Fetch all users
    const q = query(collection(db, 'users'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const usersList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setUsers(usersList);
    });
    return () => unsubscribe();
  }, []);

  const handleSetupDepartments = async () => {
    setIsLoading(true);
    const success = await setupDepartments();
    if (success) {
      alert('Departments setup completed successfully!');
      setSetupComplete(true);
    } else {
      alert('Error setting up departments. Check console for details.');
    }
    setIsLoading(false);
  };

  const createUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      alert('Please fill in all required fields');
      return;
    }

    if ((newUser.role === 'worker' || newUser.role === 'depthead') && !newUser.department) {
      alert('Please select a department for workers and department heads');
      return;
    }

    setIsLoading(true);
    try {
      // Create user in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        newUser.email, 
        newUser.password
      );

      // Create user document in Firestore
      await setDoc(doc(db, 'users', userCredential.user.uid), {
        email: newUser.email,
        role: newUser.role,
        department: newUser.role === 'citizen' || newUser.role === 'admin' ? null : newUser.department,
        name: newUser.name,
        createdAt: new Date()
      });

      alert(`User ${newUser.name} created successfully as ${newUser.role}!`);
      setNewUser({
        email: '',
        password: '',
        role: 'citizen',
        department: '',
        name: ''
      });
    } catch (error) {
      alert('Error creating user: ' + error.message);
    }
    setIsLoading(false);
  };

  const getDepartmentUsers = (deptCode) => {
    return users.filter(user => user.department === deptCode);
  };

  return (
    <div className="admin-user-management">
      <h2>🏛️ User & Department Management</h2>

      {/* Setup Departments First */}
      {!setupComplete && (
        <div className="setup-section">
          <h3>⚙️ Initial Setup</h3>
          <p>First, set up the department structure in Firestore:</p>
          <button onClick={handleSetupDepartments} disabled={isLoading} className="setup-btn">
            {isLoading ? 'Setting up...' : '🏗️ Setup Departments'}
          </button>
        </div>
      )}

      {/* Create New User Form */}
      <div className="create-user-section">
        <h3>👤 Create New User</h3>
        <div className="form-grid">
          <input
            type="text"
            placeholder="Full Name *"
            value={newUser.name}
            onChange={(e) => setNewUser({...newUser, name: e.target.value})}
          />
          <input
            type="email"
            placeholder="Email Address *"
            value={newUser.email}
            onChange={(e) => setNewUser({...newUser, email: e.target.value})}
          />
          <input
            type="password"
            placeholder="Password *"
            value={newUser.password}
            onChange={(e) => setNewUser({...newUser, password: e.target.value})}
          />
          <select
            value={newUser.role}
            onChange={(e) => setNewUser({...newUser, role: e.target.value, department: ''})}
          >
            <option value="citizen">👨‍💼 Citizen</option>
            <option value="worker">👷‍♂️ Worker</option>
            <option value="depthead">👨‍💼 Department Head</option>
            <option value="admin">🔧 Admin</option>
          </select>
          {(newUser.role === 'worker' || newUser.role === 'depthead') && (
            <select
              value={newUser.department}
              onChange={(e) => setNewUser({...newUser, department: e.target.value})}
            >
              <option value="">Select Department *</option>
              {departments.map(dept => (
                <option key={dept.code} value={dept.code}>
                  {dept.name}
                </option>
              ))}
            </select>
          )}
        </div>
        <button onClick={createUser} disabled={isLoading} className="create-btn">
          {isLoading ? 'Creating...' : '✅ Create User'}
        </button>
      </div>

      {/* Department Overview */}
      <div className="departments-overview">
        <h3>🏢 Departments Overview</h3>
        <div className="departments-grid">
          {departments.map(dept => {
            const deptUsers = getDepartmentUsers(dept.code);
            const head = deptUsers.find(u => u.role === 'depthead');
            const workers = deptUsers.filter(u => u.role === 'worker');

            return (
              <div key={dept.code} className="department-card">
                <h4>🏛️ {dept.name}</h4>
                <p>{dept.description}</p>
                <div className="department-staff">
                  <div className="head-section">
                    <strong>👨‍💼 Department Head:</strong>
                    <br />
                    {head ? (
                      <span className="user-badge head">
                        {head.name} ({head.email})
                      </span>
                    ) : (
                      <span className="no-user">❌ No head assigned</span>
                    )}
                  </div>
                  <div className="workers-section">
                    <strong>👷‍♂️ Workers:</strong>
                    <br />
                    {workers.length > 0 ? (
                      workers.map(worker => (
                        <span key={worker.id} className="user-badge worker">
                          {worker.name} ({worker.email})
                        </span>
                      ))
                    ) : (
                      <span className="no-user">❌ No workers assigned</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Users Summary */}
      <div className="users-summary">
        <h3>📊 Users Summary</h3>
        <div className="summary-stats">
          <div className="stat-item">
            <span className="stat-number">{users.filter(u => u.role === 'admin').length}</span>
            <span className="stat-label">Admins</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{users.filter(u => u.role === 'depthead').length}</span>
            <span className="stat-label">Dept Heads</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{users.filter(u => u.role === 'worker').length}</span>
            <span className="stat-label">Workers</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{users.filter(u => u.role === 'citizen').length}</span>
            <span className="stat-label">Citizens</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminUserManagement;
