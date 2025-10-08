import { db } from '../firebase';
import { collection, doc, setDoc, serverTimestamp } from 'firebase/firestore';

export const departments = [
  {
    code: 'ROADS_AND_INFRASTRUCTURE',
    name: 'Roads and Infrastructure',
    description: 'Manages road maintenance, potholes, traffic signs, bridges',
    headEmail: 'roads.head@cityzen.gov',
    workers: ['roads.worker1@cityzen.gov', 'roads.worker2@cityzen.gov']
  },
  {
    code: 'WASTE_MANAGEMENT',
    name: 'Waste Management',
    description: 'Handles garbage collection, recycling, waste disposal',
    headEmail: 'waste.head@cityzen.gov',
    workers: ['waste.worker1@cityzen.gov', 'waste.worker2@cityzen.gov']
  },
  {
    code: 'WATER_AND_DRAINAGE',
    name: 'Water and Drainage',
    description: 'Manages water supply, drainage systems, sewage',
    headEmail: 'water.head@cityzen.gov',
    workers: ['water.worker1@cityzen.gov', 'water.worker2@cityzen.gov']
  },
  {
    code: 'ELECTRICITY',
    name: 'Electricity',
    description: 'Handles street lights, power outages, electrical infrastructure',
    headEmail: 'electricity.head@cityzen.gov',
    workers: ['electricity.worker1@cityzen.gov', 'electricity.worker2@cityzen.gov']
  },
  {
    code: 'CONSTRUCTION',
    name: 'Construction',
    description: 'Manages building permits, construction oversight, zoning',
    headEmail: 'construction.head@cityzen.gov',
    workers: ['construction.worker1@cityzen.gov', 'construction.worker2@cityzen.gov']
  },
  {
    code: 'PUBLIC_SAFETY',
    name: 'Public Safety',
    description: 'Handles security concerns, dangerous areas, safety issues',
    headEmail: 'safety.head@cityzen.gov',
    workers: ['safety.worker1@cityzen.gov', 'safety.worker2@cityzen.gov']
  },
  {
    code: 'PARKS_AND_RECREATION',
    name: 'Parks and Recreation',
    description: 'Maintains parks, playgrounds, recreational facilities',
    headEmail: 'parks.head@cityzen.gov',
    workers: ['parks.worker1@cityzen.gov', 'parks.worker2@cityzen.gov']
  },
  {
    code: 'OTHER',
    name: 'General Services',
    description: 'Handles miscellaneous civic issues',
    headEmail: 'general.head@cityzen.gov',
    workers: ['general.worker1@cityzen.gov', 'general.worker2@cityzen.gov']
  }
];

export const setupDepartments = async () => {
  try {
    for (const dept of departments) {
      await setDoc(doc(db, 'departments', dept.code), {
        ...dept,
        createdAt: serverTimestamp()
      });
    }
    console.log('Departments setup completed');
    return true;
  } catch (error) {
    console.error('Error setting up departments:', error);
    return false;
  }
};
