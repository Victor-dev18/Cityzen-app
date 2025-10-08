import React, { useState } from 'react';
import { db, auth } from '../firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { uploadImageToCloudinary } from '../services/cloudinaryUpload';
import { classifyIssueWithGemini } from '../services/aiClassification';
import './ReportForm.css';

function ReportForm() {
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(null);
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert('Image size must be less than 5MB');
        return;
      }
      
      const validTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/webp'];
      if (!validTypes.includes(file.type)) {
        alert('Please upload a valid image (JPEG, PNG, WebP)');
        return;
      }
      
      setImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser.");
      setIsLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const newLocation = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        setLocation(newLocation);

        try {
          let imageUrl = null;
          
          // Upload image to Cloudinary if provided
          if (image) {
            console.log('Uploading image...');
            imageUrl = await uploadImageToCloudinary(image);
            console.log('Image uploaded:', imageUrl);
          }

          // Classify issue using AI
          console.log('Classifying issue...');
          const department = await classifyIssueWithGemini(description, imageUrl);
          console.log('Issue classified as:', department);

          // Save to Firestore
          await addDoc(collection(db, "complaints"), {
            description: description,
            location: newLocation,
            imageUrl: imageUrl,
            department: department,
            status: 'submitted',
            submittedBy: auth.currentUser.email,
            submittedAt: serverTimestamp(),
            priority: false
          });
          
          alert(`Complaint submitted successfully!\nClassified as: ${department.replace('_', ' ')}`);
          setDescription('');
          setImage(null);
          setImagePreview(null);
          
        } catch (error) {
          console.error("Error submitting complaint: ", error);
          alert('Error submitting complaint: ' + error.message);
        } finally {
          setIsLoading(false);
        }
      },
      (error) => {
        console.error("Error getting location: ", error);
        alert("Unable to retrieve your location. Please enable location services.");
        setIsLoading(false);
      }
    );
  };

  return (
    <div className="report-form">
      <h3>Report a New Issue</h3>
      <textarea
        rows="4"
        placeholder="Describe the issue in detail (e.g., 'Large pothole on Main Street near the traffic light')"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <br />
      
      <div className="image-upload-section">
        <label htmlFor="image-upload">📸 Upload Issue Photo (Optional):</label>
        <input
          id="image-upload"
          type="file"
          accept="image/jpeg,image/png,image/jpg,image/webp"
          onChange={handleImageChange}
        />
        {imagePreview && (
          <div className="image-preview">
            <img src={imagePreview} alt="Preview" style={{ maxWidth: '200px', marginTop: '10px', borderRadius: '8px' }} />
          </div>
        )}
      </div>
      
      <button onClick={handleSubmit} disabled={isLoading || !description.trim()}>
        {isLoading ? '🔄 Submitting & Classifying...' : '📤 Submit Complaint'}
      </button>
      
      {isLoading && (
        <p style={{ marginTop: '10px', color: '#666', fontSize: '14px' }}>
          Processing with AI classification...
        </p>
      )}
    </div>
  );
}

export default ReportForm;
