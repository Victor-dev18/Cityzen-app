import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const genAI = new GoogleGenerativeAI(API_KEY);

export const classifyIssueWithGemini = async (description, imageUrl) => {
  try {
    if (!API_KEY) {
      console.warn('Gemini API key not configured, using fallback classification');
      return classifyByKeywords(description);
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = `
    You are a municipal issue classifier for a civic reporting app. Classify this issue into ONE of these departments:

    ROADS_AND_INFRASTRUCTURE - Potholes, broken roads, traffic signs, bridges, street damage
    WASTE_MANAGEMENT - Garbage collection, littering, recycling, trash issues
    WATER_AND_DRAINAGE - Water leaks, drainage blockage, sewage, flooding
    ELECTRICITY - Street lights, power outages, electrical hazards, cables
    CONSTRUCTION - Building permits, illegal construction, zoning violations
    PUBLIC_SAFETY - Security concerns, dangerous areas, broken infrastructure
    PARKS_AND_RECREATION - Park maintenance, playground issues, garden problems
    OTHER - Issues that don't fit other categories

    Issue Description: ${description}

    Respond with ONLY the department code (e.g., ROADS_AND_INFRASTRUCTURE).
    `;

    let result;
    
    if (imageUrl) {
      try {
        const imageResponse = await fetch(imageUrl);
        const imageBlob = await imageResponse.blob();
        const imageBase64 = await blobToBase64(imageBlob);
        
        result = await model.generateContent([
          prompt,
          {
            inlineData: {
              data: imageBase64.split(',')[1],
              mimeType: imageBlob.type
            }
          }
        ]);
      } catch (imageError) {
        console.warn('Error processing image for AI, using text only:', imageError);
        result = await model.generateContent(prompt);
      }
    } else {
      result = await model.generateContent(prompt);
    }

    const classification = result.response.text().trim().toUpperCase();
    
    const validDepartments = [
      'ROADS_AND_INFRASTRUCTURE', 'WASTE_MANAGEMENT', 'WATER_AND_DRAINAGE',
      'ELECTRICITY', 'CONSTRUCTION', 'PUBLIC_SAFETY', 'PARKS_AND_RECREATION', 'OTHER'
    ];
    
    return validDepartments.includes(classification) ? classification : 'OTHER';
    
  } catch (error) {
    console.error('AI Classification error:', error);
    return classifyByKeywords(description);
  }
};

const classifyByKeywords = (description) => {
  const text = description.toLowerCase();
  
  if (text.includes('road') || text.includes('pothole') || text.includes('traffic') || text.includes('bridge')) {
    return 'ROADS_AND_INFRASTRUCTURE';
  }
  if (text.includes('garbage') || text.includes('trash') || text.includes('waste') || text.includes('litter')) {
    return 'WASTE_MANAGEMENT';
  }
  if (text.includes('water') || text.includes('drain') || text.includes('sewage') || text.includes('leak')) {
    return 'WATER_AND_DRAINAGE';
  }
  if (text.includes('light') || text.includes('electricity') || text.includes('power') || text.includes('cable')) {
    return 'ELECTRICITY';
  }
  if (text.includes('construction') || text.includes('building') || text.includes('illegal')) {
    return 'CONSTRUCTION';
  }
  if (text.includes('park') || text.includes('playground') || text.includes('garden')) {
    return 'PARKS_AND_RECREATION';
  }
  if (text.includes('safety') || text.includes('danger') || text.includes('security')) {
    return 'PUBLIC_SAFETY';
  }
  
  return 'OTHER';
};

const blobToBase64 = (blob) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};
