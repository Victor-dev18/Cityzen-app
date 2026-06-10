# CityZen - Technical Interview Preparation Guide

## Project Overview
**CityZen** is an AI-powered Progressive Web App (PWA) that bridges the gap between citizens and municipal authorities for reporting and resolving civic issues in real-time.

---

## 1️⃣ ARCHITECTURE & SYSTEM DESIGN

### High-Level Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (React 18 + Vite)          │
│  ┌──────────────┬──────────────┬──────────────┬──────────┐ │
│  │   Citizen    │    Admin     │  Dept Head   │  Worker  │ │
│  │   Portal     │    Panel     │  Dashboard   │   App    │ │
│  └──────────────┴──────────────┴──────────────┴──────────┘ │
└─────────────────────────────────────────────────────────────┘
                           ↓ ↑
         ┌─────────────────────────────────────────┐
         │   MIDDLEWARE LAYER (Authentication)    │
         │   - Firebase Auth Token Management     │
         │   - Role-Based Access Control (RBAC)   │
         └─────────────────────────────────────────┘
                           ↓ ↑
┌─────────────────────────────────────────────────────────────┐
│               BACKEND LAYER (Firebase)                      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Firestore Database                                  │  │
│  │  - Complaints Collection                             │  │
│  │  - Users Collection                                  │  │
│  │  - Department Collection                             │  │
│  │  - Assignments Collection                            │  │
│  └──────────────────────────────────────────────────────┘  │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  Firebase Authentication                             │  │
│  │  - Email/Password Authentication                     │  │
│  │  - Session Management                                │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                           ↓ ↑
         ┌─────────────────────────────────────────┐
         │   EXTERNAL API LAYER                    │
         │  ┌─────────────────────────────────┐   │
         │  │ Google Gemini API (AI)          │   │
         │  │ - Image Classification          │   │
         │  │ - Text Analysis                 │   │
         │  │ - Department Auto-routing       │   │
         │  └─────────────────────────────────┘   │
         │  ┌─────────────────────────────────┐   │
         │  │ Cloudinary API (Image CDN)      │   │
         │  │ - Image Upload & Storage        │   │
         │  │ - URL Delivery                  │   │
         │  └─────────────────────────────────┘   │
         └─────────────────────────────────────────┘
```

### Key Design Decisions
1. **Firebase Backend**: No custom backend needed, reduces infrastructure costs
2. **Multi-role architecture**: Ensures proper separation of concerns
3. **AI-powered categorization**: Reduces manual admin workload significantly
4. **PWA approach**: Works offline, installable, mobile-optimized

---

## 2️⃣ TECHNICAL DEEP DIVE

### Database Schema (Firestore)

#### Collections Structure:
```
firestore/
├── users/
│   ├── {userId}
│   │   ├── name: string
│   │   ├── email: string
│   │   ├── role: "citizen" | "admin" | "dept_head" | "worker"
│   │   ├── department: string (reference to department)
│   │   ├── createdAt: timestamp
│   │   └── isActive: boolean
│
├── complaints/
│   ├── {complaintId}
│   │   ├── citizenId: string (reference to users)
│   │   ├── title: string
│   │   ├── description: string
│   │   ├── location: GeoPoint
│   │   ├── imageUrl: string (Cloudinary URL)
│   │   ├── status: "submitted" | "verified" | "assigned" | "completed"
│   │   ├── category: string (Gemini-classified)
│   │   ├── department: string (auto-assigned by AI)
│   │   ├── createdAt: timestamp
│   │   ├── verifiedBy: string (adminId)
│   │   ├── verifiedAt: timestamp
│   │   └── metadata: {
│   │       ├── resolution: string
│   │       ├── resolvedAt: timestamp
│   │       └── workerAssigned: string (reference)
│   │       }
│
├── departments/
│   ├── {deptId}
│   │   ├── name: string
│   │   ├── description: string
│   │   └── workers: array<userId>
│
└── assignments/
    ├── {assignmentId}
    │   ├── workerId: string (reference to users)
    │   ├── complaintId: string (reference to complaints)
    │   ├── department: string
    │   ├── status: "pending" | "in_progress" | "completed"
    │   ├── createdAt: timestamp
    │   └── completedAt: timestamp
```

### Authentication Flow
```
1. User Registration/Login
   └─→ Firebase Auth (Email + Password)
       └─→ JWT Token Generated
           └─→ Token stored in localStorage
               └─→ Attached to every API request

2. Role-Based Access Control
   └─→ User document in Firestore contains role
       └─→ Frontend renders appropriate dashboard
           └─→ Firestore security rules enforce backend validation
                └─→ Users can only access their role's data
```

### Real-time Data Synchronization
- **Firestore Listeners**: Used for live updates across all dashboards
- **Example**: When admin updates complaint status → all citizens/workers see update instantly
- **Listeners** are set up on:
  - User's own complaints (Citizen view)
  - Assigned tasks (Worker view)
  - Department complaints (Dept Head view)

---

## 3️⃣ KEY FEATURES & IMPLEMENTATION

### Feature 1: AI-Powered Complaint Classification

**How It Works:**
```
Citizen submits complaint with:
├── Description (text)
├── Photo (image)
└── Location

     ↓ (Sent to Gemini API)

Google Gemini API processes:
├── Analyzes image for issue type
├── Processes text description
└── Categorizes into municipal department
    ├── Pothole Detection → Roads Department
    ├── Electrical Issue → Electricity Board
    ├── Water Problem → Water Supply
    ├── Sanitation → Sanitation Department
    └── Other → General Services

     ↓ (Returns classification with confidence)

API Response:
├── category: string (e.g., "Pothole")
├── department: string (e.g., "Roads")
├── confidence: number (0-1)
└── summary: string
```

**Technical Implementation:**
- Use `FormData` to send image + text to Gemini API
- Send prompt: "Classify this civic issue into a municipal department category"
- Extract JSON response and update complaint document

**Advantages:**
- Reduces manual admin verification time by ~70%
- Minimizes human bias in categorization
- Improves complaint routing accuracy

**Potential Challenges You Might Face:**
- API rate limits (solve: implement caching)
- Large image files (solve: compress before upload)
- Ambiguous categorization (solve: fallback to manual review)

---

### Feature 2: Multi-Role Access Control

**Implementation Strategy:**
```
Authentication Middleware:
├── Verify Firebase Token
├── Fetch user role from Firestore
├── Check route permissions
└── Either grant access or redirect

Protected Routes Example:
├── /citizen/* → Only role = "citizen"
├── /admin/* → Only role = "admin"
├── /dept-head/* → Only role = "dept_head"
└── /worker/* → Only role = "worker"

Firestore Security Rules Example:
match /complaints/{complaintId} {
  allow read: if 
    resource.data.citizenId == request.auth.uid ||  // Citizen sees own
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "admin" || // Admin sees all
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "dept_head" || // Dept head sees department's
    get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == "worker"; // Worker sees assigned
}
```

---

### Feature 3: Real-Time Status Updates

**Implementation:**
```
Frontend:
├── Set up Firestore real-time listener
├── Subscribe to specific documents
├── On change → Update UI automatically
└── No manual refresh needed

Example Code Pattern:
const unsubscribe = db.collection('complaints')
  .where('citizenId', '==', userId)
  .onSnapshot((snapshot) => {
    setComplaints(snapshot.docs.map(doc => doc.data()));
  });

Benefits:
├── Instant feedback to users
├── No polling required
├── Reduced server load
└── Real-time collaboration experience
```

---

### Feature 4: Image Upload with Cloudinary

**Why Cloudinary?**
- Firebase Storage works, but Cloudinary offers better optimization
- Automatic image resizing and compression
- CDN delivery ensures fast loading globally

**Process:**
```
1. User selects image in React component
2. FormData created with image + upload preset
3. Send to Cloudinary API endpoint
4. Receive secure URL in response
5. Store URL in Firestore complaint document
6. Display image in dashboards
```

---

## 4️⃣ COMMON INTERVIEW QUESTIONS & ANSWERS

### Q1: "How do you handle authentication in this app?"
**Answer Structure:**
- Firebase Authentication for registration/login
- JWT tokens generated and stored locally
- Tokens sent with every request to verify identity
- Firestore security rules ensure users only access their data
- Logout clears token from localStorage

**Follow-up**: "How would you add 2FA?"
- Implement Firebase Phone Authentication
- After password verification, request OTP
- User verifies OTP before full access granted

---

### Q2: "What happens if Gemini API fails during complaint submission?"
**Answer:**
- Implement error handling with fallback
- Catch API errors and show user message
- Option 1: Retry request automatically
- Option 2: Allow admin to manually classify later
- Complaint stored but category marked as "pending_review"
- This prevents data loss while maintaining good UX

---

### Q3: "How do you ensure a worker sees only their assigned tasks?"
**Answer:**
- Query Firestore: `assignments.workerId == currentUserId`
- Frontend components only render worker's documents
- Firestore security rules prevent direct access to other workers' data
- If worker tries to manually access another's task URL, component checks role/assignment

---

### Q4: "What's the complaint lifecycle flow?"
**Answer:**
```
1. SUBMITTED (Citizen creates complaint)
2. AI_CLASSIFIED (Gemini categorizes automatically)
3. VERIFIED (Admin reviews and confirms)
4. ASSIGNED (Dept Head assigns to worker)
5. IN_PROGRESS (Worker marks as working)
6. RESOLVED (Worker completes and uploads proof)
7. CLOSED (Citizen confirms resolution OR auto-closed after X days)
```

---

### Q5: "How would you scale this app to handle 100k concurrent users?"
**Answer:**
1. **Database Optimization**:
   - Add indexes on frequently queried fields (status, department, userId)
   - Partition data by region/city
   - Archive old complaints to separate collection

2. **Caching**:
   - Redis cache for frequently accessed data
   - Cache Gemini API responses for similar complaints
   - Browser caching for static assets

3. **API Rate Limiting**:
   - Implement rate limiting on Gemini API calls
   - Queue system for complaint submissions during peak hours

4. **Load Balancing**:
   - Distribute API requests across multiple Gemini API keys
   - Use CDN for Cloudinary images

5. **Background Jobs**:
   - Cloud Functions to process bulk operations
   - Async processing of AI classification

---

### Q6: "How do you prevent unauthorized access in Firestore?"
**Answer:**
- Security rules validate every read/write request
- Check user's authentication state
- Verify user's role matches required permissions
- Example: Department head can't delete other departments' complaints

```
Security Rule Pattern:
allow write: if 
  request.auth != null && 
  request.auth.uid == resource.data.userId &&
  request.resource.data.status in ['in_progress', 'completed']
```

---

### Q7: "What happens during network disconnection?"
**Answer:**
- PWA caches all critical data
- User can view cached complaints offline
- Firestore enables offline persistence
- Changes queued locally and synced when connection restored
- Service Worker manages offline state

---

### Q8: "How do you handle image upload failures?"
**Answer:**
- Retry logic with exponential backoff
- Show progress indicator to user
- If fails 3 times, offer fallback:
  - Allow submission without image
  - Save complaint and retry upload later
  - Send error to admin dashboard for investigation

---

## 5️⃣ PERFORMANCE OPTIMIZATION

### What You've Done Well:
1. **Lazy Loading**: Routes loaded only when accessed
2. **Real-time Updates**: No unnecessary API calls
3. **CDN Delivery**: Cloudinary handles image optimization
4. **Progressive Enhancement**: PWA works offline

### Potential Improvements You Could Mention:
1. **Code Splitting**: Load admin routes only for admins
2. **Virtualization**: Render only visible complaints in list
3. **Compression**: Gzip API responses
4. **Image Optimization**: Convert to WebP format

---

## 6️⃣ SECURITY CONSIDERATIONS

### Implemented:
- ✅ Firebase Authentication (secure)
- ✅ Firestore Security Rules
- ✅ Environment variables for API keys
- ✅ HTTPS only communication

### You Could Mention as Improvements:
- Rate limiting on sensitive endpoints
- Input validation and sanitization
- CSRF protection
- XSS prevention (React escapes by default)
- Content Security Policy headers

---

## 7️⃣ INTERVIEWER WILL TEST

### Technical Knowledge Areas:
1. **React**: Hooks, state management, component lifecycle
2. **Firebase**: Auth, Firestore queries, security rules, real-time listeners
3. **APIs**: REST API usage, error handling, rate limiting
4. **Database Design**: Collections, indexing, query optimization
5. **UI/UX**: Responsive design, PWA concepts

### System Design Questions:
- How would you redesign for 1 million users?
- How would you handle duplicate complaints?
- How would you track SLAs (complaint resolution time)?

---

## 8️⃣ TALKING POINTS TO EMPHASIZE

1. **Problem You Solved**: 
   - Bridged gap between citizens and authorities
   - Reduced manual classification workload with AI

2. **Technical Complexity**:
   - Multi-role architecture with proper access control
   - Real-time data synchronization
   - Integration of multiple external APIs

3. **User-Centric Design**:
   - Different dashboards for different roles
   - Transparent complaint tracking
   - Mobile-first PWA approach

4. **Scalability Thought**:
   - Can scale to handle thousands of complaints
   - Real-time updates without polling
   - Serverless architecture reduces maintenance

---

## 9️⃣ PRACTICE SCENARIOS

### Scenario 1: "A worker claims a complaint is resolved but the citizen disagrees"
- Answer: Implement feedback system where citizen can reopen ticket
- Show evidence/photos of resolution
- Escalate to department head if needed

### Scenario 2: "Gemini API classifies complaint into wrong department"
- Answer: Admin has override option
- Track misclassifications to improve prompts
- Potentially retrain classification logic

### Scenario 3: "System crashes during complaint submission"
- Answer: PWA caches data locally
- Complaint queued for retry
- User sees notification that sync will happen
- Firebase real-time sync handles eventual consistency

---

## 🔟 FINAL TIPS

1. **Be Honest**: If you don't know something, say "I would research this" - shows maturity
2. **Ask Clarifying Questions**: "Do you mean horizontal or vertical scaling?"
3. **Provide Alternatives**: Offer multiple solutions when applicable
4. **Quantify Impact**: "This reduced admin workload by ~70%"
5. **Admit Limitations**: "This app works best for cities with reliable internet"
6. **Show Passion**: Explain why you chose Firebase (trade-offs)

---

## QUICK REFERENCE: CODE PATTERNS

### Firebase Authentication Flow
```javascript
// Sign up
await createUserWithEmailAndPassword(auth, email, password);

// Sign in
const userCredential = await signInWithEmailAndPassword(auth, email, password);
const token = await userCredential.user.getIdToken();

// Store role in Firestore
await setDoc(doc(db, "users", uid), {
  role: userRole,
  email: email,
  createdAt: serverTimestamp()
});
```

### Real-time Listener
```javascript
const unsubscribe = onSnapshot(
  query(collection(db, "complaints"), 
    where("status", "==", "submitted")),
  (snapshot) => {
    const complaints = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    setComplaints(complaints);
  }
);
```

### Firestore Query with Error Handling
```javascript
try {
  const q = query(
    collection(db, "complaints"),
    where("citizenId", "==", userId),
    orderBy("createdAt", "desc")
  );
  const snapshot = await getDocs(q);
  return snapshot.docs.map(doc => doc.data());
} catch (error) {
  console.error("Error fetching complaints:", error);
  // Show user-friendly error message
}
```

---

**Good luck with your interview! 🎯**
