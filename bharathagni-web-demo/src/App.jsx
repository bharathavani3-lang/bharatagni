import React, { useState, useEffect, useRef } from 'react';
import { 
  Shield, Phone, MapPin, Search, Bell, Star, Navigation, 
  CheckCircle, Plus, DollarSign, User, AlertOctagon, RefreshCw, 
  MessageSquare, Send, Check, X, ShieldAlert, Award, FileText, Camera
} from 'lucide-react';

// ==========================================
// MOCK DATA & CONFIG
// ==========================================

const MOCK_MECHANICS = [
  { uid: 'm1', name: 'Raju Auto Works', meta: 'Tyres · Battery · Engine Fix', rating: 4.6, baseRate: 250, eta: 8 },
  { uid: 'm2', name: 'Highway Sahayata', meta: 'Multi-brand · Towing · AC', rating: 4.8, baseRate: 400, eta: 14 },
  { uid: 'm3', name: 'National Towing & Crane', meta: 'Flatbed · Heavy Tow · 24×7', rating: 4.2, baseRate: 700, eta: 22 },
  { uid: 'm4', name: 'NH8 Rapid Repair', meta: 'Tire Change · Battery jump', rating: 4.4, baseRate: 300, eta: 11 },
];

const MOCK_HOSPITALS = [
  { id: 'h1', name: 'NH-44 Apollo Trauma Center', meta: '24/7 ICU · Cardiac Ambulance · Surgery', distance: '3.2 km', phone: '102', cost: 500, eta: 6 },
  { id: 'h2', name: 'Highway Care Clinic & First Aid', meta: 'General Physician · First Aid · Ambulance', distance: '5.8 km', phone: '112', cost: 300, eta: 10 },
  { id: 'h3', name: 'Apex Multi-speciality Hospital', meta: 'Full ICU · CT Scan · Trauma Ambulances', distance: '12.4 km', phone: '99999888', cost: 800, eta: 18 },
];

const MOCK_DHABAS = [
  { id: 'f1', name: 'Shiva International Highway Dhaba', meta: 'Pure Veg · North Indian · Safe Parking', rating: '4.8', distance: '1.4 km', eta: 5, price: 250 },
  { id: 'f2', name: 'NH-44 Food Plaza & Refreshments', meta: 'Fast Food · Clean Washrooms · Charging Hub', rating: '4.6', distance: '4.2 km', eta: 9, price: 180 },
  { id: 'f3', name: 'Sardarji Family Dhaba', meta: 'Dhaba Style · Tandoori Spec. · Family Section', rating: '4.7', distance: '8.5 km', eta: 15, price: 300 },
];

const MOCK_STAYS = [
  { id: 's1', name: 'NH-44 Highway Transit Inn', meta: 'CCTV Security · Clean Bedding · 24h Hot Water', price: 1450, distance: '2.8 km', eta: 5 },
  { id: 's2', name: 'SafeStay Plaza & Rest Stop', meta: 'Secure Gated Parking · AC Rooms · Breakfast', price: 1800, distance: '6.4 km', eta: 10 },
  { id: 's3', name: 'Highway Rest Hub Motel', meta: 'Budget Rooms · Truck Stop Adjacent · Lounge', price: 950, distance: '11.5 km', eta: 15 },
];

const AGNI_AI_ANSWERS = {
  'overheating': '🙏 Namaste ji! If your car is overheating:\n1. Pull over safely to the shoulder.\n2. Turn off the engine immediately.\n3. DO NOT open the radiator cap while hot.\n4. Wait 20 mins for it to cool.\n5. Check coolant levels.\n\nWould you like me to book a nearby mechanic for you?',
  'fuel': 'Nearby fuel stations are available every 15-20km on NH-44. I can see a Petrol/CNG pump about 4.5km ahead of you. Stay on the left lane to exit safely.',
  'first aid': '🚨 IMPORTANT: If there is a medical emergency, please press the RED SOS button now.\n\nFirst Aid Steps:\n1. Ensure the scene is safe.\n2. Do not move the victim unless there is danger of fire.\n3. Apply pressure to any bleeding wounds.\n4. Keep the victim warm and calm.',
  'route': 'You are currently on the NH-44. The road ahead to Hyderabad is clear with a minor 12-minute delay at the next toll plaza.',
  'food': 'There is a highly rated Dhaba "Shiva International" about 2km ahead. They have clean washrooms and authentic highway food.',
  'battery': 'If your battery is dead:\n1. Check if lights were left on.\n2. Try jump-starting if you have cables.\n3. Check terminal connections for corrosion.\n\nI can book a "FuelGo" partner to come jump-start your vehicle.',
  'tyre': 'Flat Tyre Help:\n1. Pull far onto the shoulder.\n2. Use hazard lights and hazard triangle (30m behind).\n3. Use the jack on solid ground.\n4. Replace with spare.\n\nNeed a mechanic? I can dispatch one to your location.',
};

const QUICK_PROMPTS = [
  { label: '🔧 Car overheating', text: 'My car is overheating on the highway. What should I do?' },
  { label: '⛽ Nearest fuel', text: 'Where is the nearest petrol station on this highway?' },
  { label: '🏥 First aid', text: 'First aid instructions for road accident injuries?' },
  { label: '🍛 Food nearby', text: 'Any good dhabas or restaurants nearby on the highway?' },
  { label: '🔋 Battery dead', text: 'My car battery is completely dead. What are my options?' },
  { label: '🔴 Flat tyre', text: 'I have a flat tyre on the highway. Step by step help?' },
];

// Play Alert beep using Web Audio API (to avoid external sound assets dependency)
function playBeep(frequency = 880, duration = 0.2, type = 'sine') {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + duration);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.warn("AudioContext block", e);
  }
}

export default function App() {
  // Global Shared States (replicates Supabase database sync)
  const [bookings, setBookings] = useState([]);
  const [activeDispatch, setActiveDispatch] = useState(null); // SOS Dispatch data
  const [customerUser, setCustomerUser] = useState({
    uid: 'c-101',
    name: 'Ramesh Patel',
    phone: '+91 98450 12345',
    email: 'ramesh.patel@gmail.com',
    role: 'customer'
  });
  const [partnerUser, setPartnerUser] = useState({
    uid: 'p-202',
    name: 'NH8 Rapid Repair Service',
    phone: '+91 99887 76655',
    email: 'nh8.repair@bharatagni.com',
    role: 'partner',
    partnerType: 'garage',
    businessName: 'NH8 Rapid Repair',
    baseRate: 300,
    isRegistered: true,
    verificationStatus: 'Verified',
    rating: 4.8,
    totalRatings: 18,
    isOnline: true
  });

  // Navigation stacks
  const [customerScreen, setCustomerScreen] = useState('Home'); // 'Home' | 'SOS' | 'AgniAI' | 'Garage' | 'Hospital' | 'Food' | 'Stay' | 'BookingConfirm' | 'Tracking' | 'CrimeReport' | 'Profile' | 'AboutUs' | 'Support'
  const [partnerScreen, setPartnerScreen] = useState('Dashboard'); // 'Dashboard' | 'ActiveJob' | 'Earnings' | 'Profile' | 'Register' | 'KYC'
  const [policeScreen, setPoliceScreen] = useState('Dashboard'); // 'Dashboard' | 'ActiveJob' | 'Profile' | 'Register'

  // Police User Session state
  const [policeUser, setPoliceUser] = useState({
    uid: 'p-303',
    name: 'Vikram Singh',
    phone: '+91 99999 11111',
    email: 'vikram.singh@police.gov.in',
    role: 'police',
    badgeId: 'POL-7712',
    district: 'Shamshabad Sector 1',
    isRegistered: false
  });
  
  // App parameters
  const [selectedBooking, setSelectedBooking] = useState(null); // active selected booking for tracking
  const [currentAddress, setCurrentAddress] = useState('NH-44, Hyderabad–Nagpur Highway (Km 42)');
  const [customNotification, setCustomNotification] = useState(null);

  // Active Map progression coordinates
  const [routeProgress, setRouteProgress] = useState(0);

  // Trigger sound when dispatch alert received
  useEffect(() => {
    if (activeDispatch && activeDispatch.status === 'requested') {
      if (activeDispatch.isCrime) {
        setCustomNotification({
          title: '🚨 CRIME BEACON WARNING',
          body: `${activeDispatch.service_type} reported by ${activeDispatch.customer_name}. Police dispatch required!`
        });
      } else {
        playBeep(880, 0.4, 'square');
        setTimeout(() => playBeep(880, 0.4, 'square'), 500);
        setCustomNotification({
          title: '🚨 Emergency Dispatch Request',
          body: `New ${activeDispatch.service_type} requested by citizen ${activeDispatch.customer_name}.`
        });
      }
    }
  }, [activeDispatch]);

  // Live Police Siren Repeating Sound Effect
  useEffect(() => {
    let sirenTimer = null;
    if (activeDispatch && activeDispatch.isCrime && activeDispatch.status === 'requested') {
      let high = true;
      sirenTimer = setInterval(() => {
        playBeep(high ? 960 : 770, 0.4, 'triangle');
        high = !high;
      }, 500);
    }
    return () => {
      if (sirenTimer) clearInterval(sirenTimer);
    };
  }, [activeDispatch]);

  // Map progress animation loop
  useEffect(() => {
    let interval = null;
    const currentActiveJob = bookings[0] || activeDispatch;
    if (currentActiveJob && (currentActiveJob.status === 'on_the_way' || currentActiveJob.status === 'in_progress')) {
      interval = setInterval(() => {
        setRouteProgress(p => {
          if (p >= 100) {
            clearInterval(interval);
            return 100;
          }
          return p + 4;
        });
      }, 1000);
    } else {
      setRouteProgress(0);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [bookings, activeDispatch]);

  return (
    <div className="app-workspace" style={{ padding: '24px 16px', maxWidth: '1400px', margin: '0 auto' }}>
      
      {/* Simulation Master Header */}
      <header className="brutal-card" style={{ padding: '16px', backgroundColor: 'var(--color-yellow)', marginBottom: '24px', position: 'relative', overflow: 'hidden' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h1 className="text-display" style={{ fontSize: '24px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span>🔥</span> BHARATAGNI WEB DEMO SIMULATOR
            </h1>
            <p style={{ fontSize: '13px', fontWeight: '500', marginTop: '4px' }}>
              Dual interactive demo. Left is <strong>Citizen App</strong>, Right is <strong>Responder (Partner) App</strong>. Test real-time booking, GPS mapping, & SOS dispatch!
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="brutal-btn brutal-btn-dark" onClick={() => {
              setBookings([]);
              setActiveDispatch(null);
              setRouteProgress(0);
              setCustomerScreen('Home');
              setPartnerScreen('Dashboard');
              playBeep(440, 0.15);
              Alert("System state cleared! Simulation reset.");
            }} style={{ fontSize: '11px', padding: '6px 12px' }}>
              <RefreshCw size={12} style={{ marginRight: '6px' }} /> RESET SIMULATION
            </button>
          </div>
        </div>
      </header>

      {/* Main Dual View Area */}
      <div className="dual-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '32px', alignItems: 'start' }}>
        
        {/* ==========================================
            LEFT PANEL: CITIZEN / CUSTOMER APP
           ========================================== */}
        <div className="app-column">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span className="text-display" style={{ fontSize: '12px', background: '#000', color: '#fff', padding: '2px 8px', borderRadius: '4px' }}>
              DEVICE A (CITIZEN APP)
            </span>
            <span style={{ fontSize: '12px', color: '#555', fontWeight: 'bold' }}>
              📍 {currentAddress.split('(')[0]}
            </span>
          </div>
          
          <div className="device-shell" style={{ border: '8px solid #000000', borderRadius: '24px', overflow: 'hidden', boxShadow: '12px 12px 0 #000000', backgroundColor: '#FFC700', height: '760px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <div style={{ height: '24px', backgroundColor: '#000', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}>
              <span>BHARATAGNI LTE</span>
              <span>18:55</span>
              <span>🔋 99%</span>
            </div>

            {/* Customer Navigation Router */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-yellow)' }}>
              {customerScreen === 'Home' && (
                <CustomerHome 
                  user={customerUser} 
                  address={currentAddress} 
                  onNavigate={setCustomerScreen}
                  onTriggerSOS={async () => {
                    const newDispatch = {
                      id: 'sos-' + Date.now(),
                      customer_id: customerUser.uid,
                      customer_name: customerUser.name,
                      customer_phone: customerUser.phone,
                      service_type: '🚨 SOS Rescue Assist',
                      status: 'requested',
                      latitude: 17.2514,
                      longitude: 78.4325,
                      created_at: new Date().toISOString()
                    };
                    setActiveDispatch(newDispatch);
                    setCustomerScreen('SOS');
                  }}
                />
              )}

              {customerScreen === 'SOS' && (
                <CustomerSOS 
                  dispatch={activeDispatch} 
                  progress={routeProgress}
                  onCancel={() => {
                    setActiveDispatch(null);
                    setCustomerScreen('Home');
                    playBeep(300, 0.3);
                  }}
                />
              )}

              {customerScreen === 'AgniAI' && (
                <CustomerAgniAI onBack={() => setCustomerScreen('Home')} />
              )}

              {customerScreen === 'Profile' && (
                <CustomerProfile 
                  user={customerUser} 
                  onBack={() => setCustomerScreen('Home')} 
                  onNavigateScreen={setCustomerScreen} 
                />
              )}

              {customerScreen === 'AboutUs' && (
                <CustomerAboutUs onBack={() => setCustomerScreen('Profile')} />
              )}

              {customerScreen === 'Support' && (
                <CustomerSupport onBack={() => setCustomerScreen('Profile')} onNavigateScreen={setCustomerScreen} />
              )}

              {customerScreen === 'ServicesMenu' && (
                <CustomerServicesMenu onBack={() => setCustomerScreen('Profile')} onNavigateScreen={setCustomerScreen} />
              )}

              {customerScreen === 'EmergencyDashboard' && (
                <CustomerEmergencyDashboard onBack={() => setCustomerScreen('Home')} onNavigateScreen={setCustomerScreen} />
              )}

              {customerScreen === 'PartnerRegistration' && (
                <CustomerPartnerRegistration onBack={() => setCustomerScreen('Profile')} onNavigateScreen={setCustomerScreen} />
              )}

              {customerScreen === 'DigitalID' && (
                <CustomerDigitalID onBack={() => setCustomerScreen('Profile')} user={customerUser} />
              )}

              {customerScreen === 'AccidentInsurance' && (
                <CustomerInsurance onBack={() => setCustomerScreen('Profile')} user={customerUser} />
              )}

              {customerScreen === 'CrimeReport' && (
                <CustomerCrimeReport 
                  onBack={() => setCustomerScreen('Home')}
                  onSubmit={(type, details) => {
                    const newDispatch = {
                      id: 'crime-' + Date.now(),
                      customer_id: customerUser.uid,
                      customer_name: customerUser.name,
                      customer_phone: customerUser.phone,
                      service_type: '🚨 ' + type,
                      status: 'requested',
                      latitude: 17.2544,
                      longitude: 78.4355,
                      details: details,
                      isCrime: true,
                      created_at: new Date().toISOString()
                    };
                    setActiveDispatch(newDispatch);
                    setCustomerScreen('Tracking');
                  }}
                />
              )}

              {customerScreen === 'PoliceComplaint' && (
                <CustomerPoliceComplaint 
                  onBack={() => setCustomerScreen('Home')}
                  onSubmit={(complaintData) => {
                    const newDispatch = {
                      id: 'complaint-' + Date.now(),
                      customer_id: customerUser.uid,
                      customer_name: customerUser.name,
                      customer_phone: customerUser.phone,
                      service_type: '📜 ' + complaintData.category,
                      status: 'requested',
                      latitude: 17.2514,
                      longitude: 78.4325,
                      details: `Online E-Complaint at ${complaintData.policeStation}, ${complaintData.district}, ${complaintData.state}. Details: ${complaintData.description}. Place: ${complaintData.placeType}. PIN: ${complaintData.pinCode}. Suspect: ${complaintData.suspectDetails}. Vehicle: ${complaintData.vehicleNo}`,
                      isCrime: true,
                      isComplaint: true,
                      complaintDetails: complaintData,
                      created_at: new Date().toISOString()
                    };
                    setActiveDispatch(newDispatch);
                    setCustomerScreen('Tracking');
                  }}
                />
              )}

              {customerScreen === 'Garage' && (
                <CustomerServiceList 
                  title="🔧 Nearby Mechanics" 
                  items={MOCK_MECHANICS} 
                  type="garage"
                  onBack={() => setCustomerScreen('Home')} 
                  onBook={(partner) => {
                    const payload = {
                      id: 'bk-' + Date.now(),
                      bookingId: 'BVG-' + Date.now().toString(36).toUpperCase().slice(-5),
                      serviceType: 'garage',
                      partnerName: partner.name,
                      cost: partner.baseRate,
                      eta: partner.eta,
                      status: 'pending',
                      otp: Math.floor(1000 + Math.random() * 9000).toString()
                    };
                    setSelectedBooking(payload);
                    setCustomerScreen('BookingConfirm');
                  }}
                />
              )}

              {customerScreen === 'Hospital' && (
                <CustomerServiceList 
                  title="🏥 Trauma Centers" 
                  items={MOCK_HOSPITALS} 
                  type="hospital"
                  onBack={() => setCustomerScreen('Home')} 
                  onBook={(partner) => {
                    const payload = {
                      id: 'bk-' + Date.now(),
                      bookingId: 'BVH-' + Date.now().toString(36).toUpperCase().slice(-5),
                      serviceType: 'hospital',
                      partnerName: partner.name,
                      cost: partner.cost,
                      eta: partner.eta,
                      status: 'pending',
                      otp: Math.floor(1000 + Math.random() * 9000).toString()
                    };
                    setSelectedBooking(payload);
                    setCustomerScreen('BookingConfirm');
                  }}
                />
              )}

              {customerScreen === 'Food' && (
                <CustomerServiceList 
                  title="🍴 Secure Dhabas" 
                  items={MOCK_DHABAS} 
                  type="food"
                  onBack={() => setCustomerScreen('Home')} 
                  onBook={(partner) => {
                    const payload = {
                      id: 'bk-' + Date.now(),
                      bookingId: 'BVF-' + Date.now().toString(36).toUpperCase().slice(-5),
                      serviceType: 'food',
                      partnerName: partner.name,
                      cost: partner.price,
                      eta: partner.eta,
                      status: 'pending',
                      otp: Math.floor(1000 + Math.random() * 9000).toString()
                    };
                    setSelectedBooking(payload);
                    setCustomerScreen('BookingConfirm');
                  }}
                />
              )}

              {customerScreen === 'Stay' && (
                <CustomerServiceList 
                  title="🏨 Verified Stays" 
                  items={MOCK_STAYS} 
                  type="stay"
                  onBack={() => setCustomerScreen('Home')} 
                  onBook={(partner) => {
                    const payload = {
                      id: 'bk-' + Date.now(),
                      bookingId: 'BVA-' + Date.now().toString(36).toUpperCase().slice(-5),
                      serviceType: 'accommodation',
                      partnerName: partner.name,
                      cost: partner.price,
                      eta: partner.eta,
                      status: 'pending',
                      otp: Math.floor(1000 + Math.random() * 9000).toString()
                    };
                    setSelectedBooking(payload);
                    setCustomerScreen('BookingConfirm');
                  }}
                />
              )}

              {customerScreen === 'BookingConfirm' && (
                <CustomerBookingConfirm 
                  booking={selectedBooking} 
                  onConfirm={() => {
                    const newBk = { ...selectedBooking, status: 'pending' };
                    setBookings([newBk]);
                    // Auto Dispatch to partner if roles align
                    if (partnerUser.isOnline) {
                      setActiveDispatch({
                        id: newBk.id,
                        customer_id: customerUser.uid,
                        customer_name: customerUser.name,
                        customer_phone: customerUser.phone,
                        service_type: newBk.serviceType === 'garage' ? '🔧 Engine Mechanic Service' : '🚑 Hospital Ambulance Request',
                        status: 'requested',
                        latitude: 17.2514,
                        longitude: 78.4325,
                        bookingId: newBk.bookingId,
                        cost: newBk.cost
                      });
                    }
                    setCustomerScreen('Tracking');
                    playBeep(600, 0.2);
                  }}
                  onCancel={() => setCustomerScreen('Home')}
                />
              )}

              {customerScreen === 'Tracking' && (
                <CustomerTracking 
                  booking={bookings[0] || selectedBooking || activeDispatch} 
                  progress={routeProgress}
                  partner={partnerUser}
                  onBack={() => setCustomerScreen('Home')}
                />
              )}
            </div>

            {/* Bottom Tab Bar */}
            <div style={{ height: '62px', borderTop: '2px solid #000', backgroundColor: '#FFF9D4', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
              <button onClick={() => setCustomerScreen('Home')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: customerScreen === 'Home' ? 1 : 0.6 }}>
                <span style={{ fontSize: '18px' }}>🏠</span>
                <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Home</span>
              </button>
              <button onClick={() => setCustomerScreen('AgniAI')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: customerScreen === 'AgniAI' ? 1 : 0.6 }}>
                <span style={{ fontSize: '18px' }}>🔥</span>
                <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Agni AI</span>
              </button>
              <button onClick={() => {
                if (bookings.length > 0) {
                  setCustomerScreen('Tracking');
                } else {
                  setCustomerScreen('Home');
                  alert("No active bookings to track!");
                }
              }} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: customerScreen === 'Tracking' ? 1 : 0.6 }}>
                <span style={{ fontSize: '18px' }}>🎯</span>
                <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Tracking</span>
              </button>
            </div>
          </div>
        </div>

        {/* ==========================================
            RIGHT PANEL: RESPONDER / PARTNER APP
           ========================================== */}
        <div className="app-column">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span className="text-display" style={{ fontSize: '12px', background: '#00A550', color: '#fff', padding: '2px 8px', borderRadius: '4px' }}>
              DEVICE B (RESPONDER APP)
            </span>
            <span style={{ fontSize: '12px', color: '#555', fontWeight: 'bold' }}>
              🔒 Operator Mode
            </span>
          </div>

          <div className="device-shell" style={{ border: '8px solid #000000', borderRadius: '24px', overflow: 'hidden', boxShadow: '12px 12px 0 #000000', backgroundColor: 'var(--color-yellow)', height: '760px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <div style={{ height: '24px', backgroundColor: '#000', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}>
              <span>BHARATAGNI PARTNER</span>
              <span>18:55</span>
              <span>🔋 95%</span>
            </div>

            {/* Partner Navigation Router */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--color-yellow)' }}>
              
              {!partnerUser.isRegistered ? (
                <PartnerRegistration 
                  user={partnerUser} 
                  onRegisterComplete={(updatedProfile) => {
                    setPartnerUser(updatedProfile);
                    setPartnerScreen('Dashboard');
                    playBeep(700, 0.3);
                  }}
                />
              ) : (
                <>
                  {partnerScreen === 'Dashboard' && (
                    <PartnerDashboard 
                      user={partnerUser} 
                      activeRequest={activeDispatch} 
                      bookings={bookings}
                      onToggleOnline={(val) => {
                        setPartnerUser(prev => ({ ...prev, isOnline: val }));
                        playBeep(val ? 600 : 300, 0.15);
                      }}
                      onAcceptRequest={() => {
                        // Accept active job
                        const acceptedJob = {
                          ...activeDispatch,
                          status: 'on_the_way',
                          updated_at: new Date().toISOString()
                        };
                        setActiveDispatch(acceptedJob);
                        if (bookings.length > 0) {
                          setBookings(prev => [{ ...prev[0], status: 'on_the_way' }]);
                        }
                        setPartnerScreen('ActiveJob');
                        playBeep(900, 0.25);
                      }}
                      onRejectRequest={() => {
                        setActiveDispatch(null);
                        setBookings(prev => prev.length > 0 ? [{ ...prev[0], status: 'cancelled' }] : []);
                        playBeep(200, 0.4);
                        alert("Dispatch request declined.");
                      }}
                      onSimulateRequest={() => {
                        // Simulate an incoming mission
                        const simulated = {
                          id: 'sim-' + Date.now(),
                          customer_id: 'c-999',
                          customer_name: 'Anita Sharma',
                          customer_phone: '+91 98989 12121',
                          service_type: '🔧 Flat Tyre Assistance',
                          status: 'requested',
                          latitude: 17.2514,
                          longitude: 78.4325,
                          bookingId: 'BVG-SIM42',
                          cost: 350
                        };
                        setActiveDispatch(simulated);
                      }}
                      onNavigate={setPartnerScreen}
                    />
                  )}

                  {partnerScreen === 'ActiveJob' && (
                    <PartnerActiveJob 
                      job={activeDispatch || bookings[0]} 
                      progress={routeProgress}
                      onUpdateStatus={(newStatus) => {
                        // Update status (e.g. from 'on_the_way' to 'in_progress' to 'completed')
                        if (activeDispatch) {
                          setActiveDispatch(prev => ({ ...prev, status: newStatus }));
                        }
                        if (bookings.length > 0) {
                          setBookings(prev => [{ ...prev[0], status: newStatus }]);
                        }
                        playBeep(600 + (newStatus === 'completed' ? 400 : 0), 0.25);
                        
                        if (newStatus === 'completed') {
                          setTimeout(() => {
                            setActiveDispatch(null);
                            setPartnerScreen('Dashboard');
                          }, 1500);
                        }
                      }}
                    />
                  )}

                  {partnerScreen === 'Earnings' && (
                    <PartnerEarnings user={partnerUser} onBack={() => setPartnerScreen('Dashboard')} />
                  )}

                  {partnerScreen === 'Profile' && (
                    <PartnerProfile 
                      user={partnerUser} 
                      onNavigate={setPartnerScreen} 
                      onLogout={() => {
                        setPartnerUser(prev => ({ ...prev, isRegistered: false }));
                        playBeep(300, 0.3);
                      }}
                    />
                  )}

                  {partnerScreen === 'KYC' && (
                    <PartnerKYC onBack={() => setPartnerScreen('Dashboard')} />
                  )}
                </>
              )}
            </div>

            {/* Bottom Tab Bar */}
            {partnerUser.isRegistered && (
              <div style={{ height: '62px', borderTop: '2px solid #000', backgroundColor: '#FFF', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                <button onClick={() => setPartnerScreen('Dashboard')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: partnerScreen === 'Dashboard' ? 1 : 0.6 }}>
                  <span style={{ fontSize: '18px' }}>🏠</span>
                  <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Home</span>
                </button>
                <button onClick={() => setPartnerScreen('Earnings')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: partnerScreen === 'Earnings' ? 1 : 0.6 }}>
                  <span style={{ fontSize: '18px' }}>💰</span>
                  <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Earnings</span>
                </button>
                <button onClick={() => setPartnerScreen('Profile')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: partnerScreen === 'Profile' ? 1 : 0.6 }}>
                  <span style={{ fontSize: '18px' }}>👤</span>
                  <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Profile</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* ==========================================
            RIGHT-MOST PANEL: POLICE OFFICER APP
           ========================================== */}
        <div className="app-column">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span className="text-display" style={{ fontSize: '12px', background: '#CC4A00', color: '#fff', padding: '2px 8px', borderRadius: '4px' }}>
              DEVICE C (POLICE APP)
            </span>
            <span style={{ fontSize: '12px', color: '#555', fontWeight: 'bold' }}>
              🚨 Emergency Operations
            </span>
          </div>

          <div className="device-shell" style={{ border: '8px solid #000000', borderRadius: '24px', overflow: 'hidden', boxShadow: '12px 12px 0 #000000', backgroundColor: '#FFC700', height: '760px', display: 'flex', flexDirection: 'column', position: 'relative' }}>
            <div style={{ height: '24px', backgroundColor: '#000', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 16px', color: '#fff', fontSize: '11px', fontFamily: 'monospace' }}>
              <span>BHARATAGNI POLICE</span>
              <span>18:55</span>
              <span>🔋 92%</span>
            </div>

            {/* Police Navigation Router */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', backgroundColor: '#FFC700' }}>
              {!policeUser.isRegistered ? (
                <PoliceRegistration 
                  user={policeUser}
                  onRegisterComplete={(updatedProfile) => {
                    setPoliceUser(updatedProfile);
                    setPoliceScreen('Dashboard');
                    playBeep(700, 0.3);
                  }}
                />
              ) : (
                <>
                  {policeScreen === 'Dashboard' && (
                    <PoliceDashboard 
                      user={policeUser}
                      activeRequest={activeDispatch}
                      onAcceptRequest={() => {
                        const acceptedCrime = {
                          ...activeDispatch,
                          status: 'on_the_way',
                          updated_at: new Date().toISOString()
                        };
                        setActiveDispatch(acceptedCrime);
                        setPoliceScreen('ActiveJob');
                        playBeep(900, 0.25);
                      }}
                      onRejectRequest={() => {
                        setActiveDispatch(null);
                        playBeep(200, 0.4);
                      }}
                      onNavigate={setPoliceScreen}
                    />
                  )}

                  {policeScreen === 'ActiveJob' && (
                    <PoliceActiveJob 
                      job={activeDispatch}
                      progress={routeProgress}
                      onUpdateStatus={(newStatus) => {
                        if (activeDispatch) {
                          setActiveDispatch(prev => ({ ...prev, status: newStatus }));
                        }
                        playBeep(600 + (newStatus === 'completed' ? 400 : 0), 0.25);
                        if (newStatus === 'completed') {
                          setTimeout(() => {
                            setActiveDispatch(null);
                            setPoliceScreen('Dashboard');
                          }, 1500);
                        }
                      }}
                    />
                  )}

                  {policeScreen === 'Profile' && (
                    <PoliceProfile 
                      user={policeUser}
                      onNavigate={setPoliceScreen}
                      onLogout={() => {
                        setPoliceUser(prev => ({ ...prev, isRegistered: false }));
                        playBeep(300, 0.3);
                      }}
                    />
                  )}
                </>
              )}
            </div>

            {/* Bottom Tab Bar */}
            {policeUser.isRegistered && (
              <div style={{ height: '62px', borderTop: '2px solid #000', backgroundColor: '#FFFBE0', display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
                <button onClick={() => setPoliceScreen('Dashboard')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: policeScreen === 'Dashboard' ? 1 : 0.6 }}>
                  <span style={{ fontSize: '18px' }}>🏠</span>
                  <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Home</span>
                </button>
                <button onClick={() => setPoliceScreen('Profile')} style={{ background: 'none', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', cursor: 'pointer', opacity: policeScreen === 'Profile' ? 1 : 0.6 }}>
                  <span style={{ fontSize: '18px' }}>👤</span>
                  <span style={{ fontSize: '10px', fontWeight: 'bold', fontFamily: 'monospace', marginTop: '2px' }}>Profile</span>
                </button>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* Global Notification Banner */}
      {customNotification && (
        <div className="brutal-card" style={{ position: 'fixed', bottom: '24px', right: '24px', width: '320px', zIndex: 1000, padding: '16px', backgroundColor: 'var(--color-yellow-light)', border: 'var(--border-thick)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 'bold', fontSize: '13px' }}>{customNotification.title}</h4>
            <button onClick={() => setCustomNotification(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={16} /></button>
          </div>
          <p style={{ fontSize: '12px', marginTop: '6px' }}>{customNotification.body}</p>
        </div>
      )}

      {/* Simulation Console explanation */}
      <footer style={{ marginTop: '48px', textAlign: 'center', padding: '24px 0', borderTop: '2px solid #000' }}>
        <p style={{ fontSize: '13px', color: '#555', fontWeight: '500' }}>
          BharatAgni Highway Safety Super App. Core codebase built for React Native and Supabase engine.
        </p>
      </footer>
    </div>
  );
}

// ==========================================
// CITIZEN COMPONENTS
// ==========================================

function CustomerHome({ user, address, onNavigate, onTriggerSOS }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', padding: '14px', gap: '14px', flex: 1 }}>
      
      {/* Header Profile Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div onClick={() => onNavigate('Profile')} style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: 'var(--color-yellow)', border: '2px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', cursor: 'pointer' }}>
            RP
          </div>
          <div>
            <h3 style={{ fontSize: '14px', fontWeight: '800' }}>Jai Hind, {user.name.split(' ')[0]}!</h3>
            <span style={{ fontSize: '11px', color: '#666' }}>NH-44 Highway Patrol Secured</span>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          <button style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2.5px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff', cursor: 'pointer' }}>
            <Bell size={16} />
          </button>
        </div>
      </div>

      {/* Status Alert Bar */}
      <div className="marquee-container" style={{ backgroundColor: '#000', color: 'var(--color-yellow)', borderRadius: '4px' }}>
        <div className="marquee-content">
          <span className="marquee-item">● ALL HIGHWAY RESPONDERS ONLINE WITHIN 5KM RANGE</span>
          <span className="marquee-item">● TRAFFIC FLOW: NORMAL ON NH-44</span>
          <span className="marquee-item">● SECURE CHANNELS ACTIVE</span>
        </div>
      </div>

      {/* SOS Button Box */}
      <div className="brutal-card" style={{ backgroundColor: 'var(--color-crimson)', color: '#fff', padding: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: '8px' }}>
        <div className="pulse-radar" style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #000', cursor: 'pointer' }} onClick={onTriggerSOS}>
          <span style={{ color: 'var(--color-crimson)', fontWeight: '900', fontSize: '16px', fontFamily: 'var(--font-display)' }}>SOS</span>
        </div>
        <h3 className="text-display" style={{ fontSize: '16px' }}>HIGHWAY SOS EMERGENCY</h3>
        <p style={{ fontSize: '11px', opacity: 0.9 }}>
          Immediate GPS broadcast to highway patrol, nearest critical care, and breakdown vans.
        </p>
      </div>

      {/* Services Grid */}
      <div>
        <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>SERVICES ECOSYSTEM</h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
          
          <div onClick={() => onNavigate('Garage')} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: 'var(--color-cream-dark)' }}>
            <span style={{ fontSize: '24px' }}>🔧</span>
            <h4 style={{ fontSize: '13px', fontWeight: '800', marginTop: '6px' }}>Garage & Towing</h4>
            <p style={{ fontSize: '10px', color: '#555' }}>Flat tyre, battery jump, towing cranes.</p>
          </div>

          <div onClick={() => onNavigate('Hospital')} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: 'var(--color-cream-dark)' }}>
            <span style={{ fontSize: '24px' }}>🏥</span>
            <h4 style={{ fontSize: '13px', fontWeight: '800', marginTop: '6px' }}>Mobile Hospital</h4>
            <p style={{ fontSize: '10px', color: '#555' }}>24/7 critical care & ICU trauma vans.</p>
          </div>

          <div onClick={() => onNavigate('Food')} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: 'var(--color-cream-dark)' }}>
            <span style={{ fontSize: '24px' }}>🍴</span>
            <h4 style={{ fontSize: '13px', fontWeight: '800', marginTop: '6px' }}>Restaurants</h4>
            <p style={{ fontSize: '10px', color: '#555' }}>Safety-vetted dhabas, clean toilets.</p>
          </div>

          <div onClick={() => onNavigate('Stay')} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: 'var(--color-cream-dark)' }}>
            <span style={{ fontSize: '24px' }}>🏨</span>
            <h4 style={{ fontSize: '13px', fontWeight: '800', marginTop: '6px' }}>Verified Stays</h4>
            <p style={{ fontSize: '10px', color: '#555' }}>CCTV secure motels, rooms en-route.</p>
          </div>

          <div onClick={() => onNavigate('CrimeReport')} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: '#FFFBE0', gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '14px', border: '2.5px solid var(--color-crimson)' }}>
            <span style={{ fontSize: '32px' }}>🛡️</span>
            <div>
              <h4 style={{ fontSize: '13px', fontWeight: '800', color: 'var(--color-crimson)' }}>Report Crime / Incident (Special Police Line)</h4>
              <p style={{ fontSize: '10px', color: '#555', marginTop: '2px' }}>Direct connection to Shamshabad Highway Police patrol units.</p>
            </div>
          </div>

          <div onClick={() => onNavigate('PoliceComplaint')} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: '#FFFBE0', gridColumn: 'span 2', display: 'flex', alignItems: 'center', gap: '14px', border: '2.5px solid #000' }}>
            <span style={{ fontSize: '32px' }}>📜</span>
            <div>
              <h4 style={{ fontSize: '13px', fontWeight: '800', color: '#000' }}>Register Police E-Complaint (FIR)</h4>
              <p style={{ fontSize: '10px', color: '#555', marginTop: '2px' }}>Official online complaint filing for all States & Districts in India.</p>
            </div>
          </div>

        </div>
      </div>

      {/* Network Stability widget */}
      <div className="brutal-card" style={{ padding: '10px 14px', backgroundColor: '#fff', fontSize: '12px' }}>
        <h4 className="text-display" style={{ fontSize: '11px', marginBottom: '8px' }}>TELEMETRY STATUS</h4>
        <div style={{ display: 'flex', height: '30px', alignItems: 'flex-end', gap: '4px', margin: '4px 0 8px 0' }}>
          <div style={{ height: '30%', width: '12.5%', backgroundColor: 'var(--color-yellow)', border: '1px solid #000' }}></div>
          <div style={{ height: '50%', width: '12.5%', backgroundColor: 'var(--color-yellow)', border: '1px solid #000' }}></div>
          <div style={{ height: '40%', width: '12.5%', backgroundColor: 'var(--color-yellow)', border: '1px solid #000' }}></div>
          <div style={{ height: '70%', width: '12.5%', backgroundColor: 'var(--color-yellow)', border: '1px solid #000' }}></div>
          <div style={{ height: '90%', width: '12.5%', backgroundColor: 'var(--color-green)', border: '1px solid #000' }}></div>
          <div style={{ height: '80%', width: '12.5%', backgroundColor: 'var(--color-green)', border: '1px solid #000' }}></div>
          <div style={{ height: '95%', width: '12.5%', backgroundColor: 'var(--color-green)', border: '1px solid #000' }}></div>
          <div style={{ height: '100%', width: '12.5%', backgroundColor: 'var(--color-green)', border: '1px solid #000' }}></div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', fontWeight: '600' }}>
          <span>GPS STABILITY: NOMINAL</span>
          <span>98.4% READINESS</span>
        </div>
      </div>

      {/* Location Footer bar */}
      <div className="brutal-card" style={{ padding: '8px 12px', background: '#000', color: '#fff', display: 'flex', alignItems: 'center', gap: '8px', borderRadius: '4px' }}>
        <span style={{ fontSize: '14px' }}>📍</span>
        <span style={{ fontSize: '11px', fontFamily: 'monospace' }}>{address}</span>
      </div>

    </div>
  );
}

function CustomerSOS({ dispatch, progress, onCancel }) {
  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-crimson-light)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <AlertOctagon color="var(--color-crimson)" size={24} />
        <h3 className="text-display" style={{ fontSize: '16px', color: 'var(--color-crimson)' }}>SOS TRANSMISSION ACTIVE</h3>
      </div>

      <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#fff' }}>
        <h4 className="text-display" style={{ fontSize: '13px', color: '#000' }}>GPS DISPATCH LOGS</h4>
        <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '12px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: 'var(--color-green)' }}>✔</span>
            <span>Broadcast sent to nearest towers (0.1s)</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: 'var(--color-green)' }}>✔</span>
            <span>Citizen location tracked via telemetry coordinates</span>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <span style={{ color: dispatch?.status !== 'requested' ? 'var(--color-green)' : '#999' }}>
              {dispatch?.status !== 'requested' ? '✔' : '●'}
            </span>
            <span style={{ fontWeight: dispatch?.status !== 'requested' ? 'bold' : 'normal' }}>
              {dispatch?.status === 'requested' 
                ? 'Searching for closest responder...' 
                : 'Emergency Responder Accepted! En-Route.'}
            </span>
          </div>
        </div>
      </div>

      {/* Simple Live Map Simulation */}
      <div className="brutal-card" style={{ height: '200px', backgroundColor: '#e5dec9', overflow: 'hidden', position: 'relative' }}>
        <MapSvg progress={progress} status={dispatch?.status} />
        
        <div style={{ position: 'absolute', bottom: '10px', left: '10px', backgroundColor: 'rgba(0,0,0,0.85)', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontFamily: 'monospace' }}>
          ETA: {dispatch?.status === 'requested' ? 'Pending' : `${Math.max(1, Math.round(8 - (progress / 100) * 8))} min`}
        </div>
      </div>

      {dispatch?.status !== 'requested' && (
        <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#fff', borderLeft: '8px solid var(--color-green)' }}>
          <h4 style={{ fontSize: '13px', fontWeight: '800' }}>RESCUER DISPATCHED</h4>
          <p style={{ fontSize: '12px', color: '#555', marginTop: '2px' }}>
            <strong>Responder ID</strong>: NH8 Rapid Repair Crew<br/>
            <strong>Vehicle No</strong>: TS 09 AG 9988 · <strong>Base</strong>: Km 38 Toll Stop
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
        <a href="tel:112" className="brutal-btn brutal-btn-dark" style={{ textDecoration: 'none', fontSize: '13px' }}>
          📞 DIAL HIGHWAY HELPLINE (112)
        </a>
        <button onClick={onCancel} className="brutal-btn brutal-btn-red" style={{ fontSize: '13px' }}>
          CANCEL EMERGENCY ALARM
        </button>
      </div>

    </div>
  );
}

function CustomerServiceList({ title, items, type, onBack, onBook }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderBottom: '2.5px solid #000', backgroundColor: 'var(--color-yellow)' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: '900', cursor: 'pointer' }}>
          ←
        </button>
        <h3 className="text-display" style={{ fontSize: '15px' }}>{title}</h3>
      </div>

      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
        <span style={{ fontSize: '11px', color: '#666', fontWeight: '600' }}>Vetted operators with secure infrastructure, clean washrooms, and fixed tariff bounds.</span>

        {items.map(item => (
          <div key={item.uid || item.id} className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
            <div style={{ flex: 1 }}>
              <h4 style={{ fontSize: '14px', fontWeight: '800' }}>{item.name}</h4>
              <p style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>{item.meta}</p>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginTop: '6px' }}>
                <span style={{ fontSize: '11px', fontWeight: '700', color: 'var(--color-yellow-dark)' }}>
                  ★ {item.rating || '4.8'}
                </span>
                <span style={{ fontSize: '11px', color: '#444' }}>
                  ⏱ {item.eta} min
                </span>
                <span style={{ fontSize: '11px', fontWeight: 'bold', color: 'var(--color-green)' }}>
                  {item.baseRate || item.price ? `₹${item.baseRate || item.price}` : 'Free ICU'}
                </span>
              </div>
            </div>

            <button onClick={() => onBook(item)} className="brutal-btn" style={{ fontSize: '12px', padding: '8px 12px' }}>
              Book
            </button>
          </div>
        ))}
      </div>

    </div>
  );
}

function CustomerBookingConfirm({ booking, onConfirm, onCancel }) {
  if (!booking) return null;

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)' }}>
      <h3 className="text-display" style={{ fontSize: '16px', borderBottom: '2.5px solid #000', paddingBottom: '8px' }}>
        CONFIRM BOOKING
      </h3>

      <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#fff' }}>
        <h4 className="text-display" style={{ fontSize: '13px', color: 'var(--color-crimson)', marginBottom: '8px' }}>
          SERVICE SUMMARY
        </h4>
        <p style={{ fontSize: '14px', lineHeight: '20px' }}>
          <strong>Service category</strong>: {booking.serviceType.toUpperCase()}<br/>
          <strong>Assigned partner</strong>: {booking.partnerName}<br/>
          <strong>Base tariff rate</strong>: ₹{booking.cost}+<br/>
          <strong>Estimated arrival</strong>: {booking.eta} minutes
        </p>
        <div style={{ marginTop: '12px', padding: '8px', backgroundColor: '#FFFBE0', border: '1px dashed #000', fontSize: '11px' }}>
          🔒 Safety Verified: Security, CCTV, and standardized billing are locked for this responder.
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
        <button onClick={onConfirm} className="brutal-btn brutal-btn-dark" style={{ fontSize: '13px' }}>
          TRANSMIT BOOKING ORDER ➔
        </button>
        <button onClick={onCancel} className="brutal-btn" style={{ fontSize: '13px', backgroundColor: '#fff' }}>
          Cancel Request
        </button>
      </div>
    </div>
  );
}

function CustomerTracking({ booking, progress, partner, onBack }) {
  if (!booking) return null;

  const isCrime = booking.isCrime;

  const getStatusLabel = (status) => {
    switch(status) {
      case 'requested': return isCrime ? 'SEARCHING FOR PATROL' : 'WAITING FOR CONFIRMATION';
      case 'pending': return 'WAITING FOR CONFIRMATION';
      case 'on_the_way': return isCrime ? 'POLICE EN-ROUTE' : 'PARTNER DRIVING TO YOU';
      case 'in_progress': return isCrime ? 'INVESTIGATION ACTIVE' : 'WORK IN PROGRESS';
      case 'completed': return isCrime ? 'CASE RESOLVED & CLOSED' : 'JOB COMPLETED';
      default: return 'ACTIVE JOB';
    }
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
      
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <h3 className="text-display" style={{ fontSize: '15px' }}>{isCrime ? 'POLICE TELEMETRY' : 'TRACK SERVICE'}</h3>
        <button onClick={onBack} className="brutal-btn" style={{ fontSize: '10px', padding: '4px 8px' }}>Back Home</button>
      </div>

      <div className="brutal-card" style={{ padding: '12px', backgroundColor: isCrime ? '#FFF1F0' : '#fff', borderLeft: isCrime ? '6px solid var(--color-crimson)' : '6px solid var(--color-yellow)' }}>
        <span style={{ fontSize: '10px', fontWeight: 'bold', display: 'block', color: 'var(--color-crimson)' }}>
          {isCrime ? '🚨 EMERGENCY CRIME BEACON' : booking.bookingId}
        </span>
        <h4 style={{ fontSize: '14px', fontWeight: '800', marginTop: '2px' }}>
          {isCrime ? 'Shamshabad Patrol Unit 42' : booking.partnerName}
        </h4>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
          <span style={{ fontSize: '11px', background: isCrime ? 'var(--color-crimson)' : '#000', color: '#fff', padding: '2px 6px', borderRadius: '2px', fontWeight: '700' }}>
            {getStatusLabel(booking.status)}
          </span>
          <span style={{ fontSize: '12px', fontWeight: '900', color: isCrime ? '#CC4A00' : '#00A550' }}>
            {isCrime ? 'SECURE CHANNEL' : `OTP: ${booking.otp}`}
          </span>
        </div>
      </div>

      {/* Route map representation */}
      <div className="brutal-card" style={{ height: '200px', backgroundColor: '#e5dec9', overflow: 'hidden', position: 'relative' }}>
        <MapSvg progress={progress} status={booking.status} />
        
        <div style={{ position: 'absolute', bottom: '10px', left: '10px', backgroundColor: 'rgba(0,0,0,0.85)', color: '#fff', padding: '4px 8px', borderRadius: '4px', fontSize: '10px', fontFamily: 'monospace' }}>
          ETA: {booking.status === 'completed' ? 'Arrived' : `${Math.max(1, Math.round(booking.eta - (progress / 100) * booking.eta))} min`}
        </div>
      </div>

      {/* Progress timeline */}
      {isCrime ? (
        <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
          <div style={{ display: 'flex', gap: '8px', opacity: booking.status !== 'requested' ? 1 : 0.5 }}>
            <span style={{ color: 'var(--color-green)' }}>✔</span>
            <span>Crime incident registered at dispatch command</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', opacity: (booking.status === 'on_the_way' || booking.status === 'in_progress' || booking.status === 'completed') ? 1 : 0.5 }}>
            <span style={{ color: (booking.status === 'in_progress' || booking.status === 'completed') ? 'var(--color-green)' : '#000' }}>
              {(booking.status === 'in_progress' || booking.status === 'completed') ? '✔' : '●'}
            </span>
            <span>Patrol vehicle en-route to coordinates</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', opacity: booking.status === 'completed' ? 1 : 0.5 }}>
            <span style={{ color: booking.status === 'completed' ? 'var(--color-green)' : '#000' }}>
              {booking.status === 'completed' ? '✔' : '●'}
            </span>
            <span>Investigation completed & case closed</span>
          </div>
        </div>
      ) : (
        <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12px' }}>
          <div style={{ display: 'flex', gap: '8px', opacity: booking.status !== 'pending' ? 1 : 0.5 }}>
            <span style={{ color: 'var(--color-green)' }}>✔</span>
            <span>Order confirmed by partner</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', opacity: (booking.status === 'on_the_way' || booking.status === 'in_progress' || booking.status === 'completed') ? 1 : 0.5 }}>
            <span style={{ color: (booking.status === 'in_progress' || booking.status === 'completed') ? 'var(--color-green)' : '#000' }}>
              {(booking.status === 'in_progress' || booking.status === 'completed') ? '✔' : '●'}
            </span>
            <span>Partner drives to customer location</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', opacity: (booking.status === 'in_progress' || booking.status === 'completed') ? 1 : 0.5 }}>
            <span style={{ color: booking.status === 'completed' ? 'var(--color-green)' : '#000' }}>
              {booking.status === 'completed' ? '✔' : '●'}
            </span>
            <span>Service completed & client verified</span>
          </div>
        </div>
      )}

      {booking.status === 'completed' && (
        <div className="brutal-card" style={{ padding: '12px', backgroundColor: 'var(--color-green-light)', border: 'var(--border-thin)', textAlign: 'center' }}>
          <CheckCircle size={20} color="var(--color-green)" style={{ margin: '0 auto 6px' }} />
          <h4 style={{ fontSize: '13px', fontWeight: 'bold' }}>MISSION ACCOMPLISHED</h4>
          <p style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>
            Thank you for using BharatAgni! Drive safe, maintain safety thresholds.
          </p>
        </div>
      )}

    </div>
  );
}

function CustomerAgniAI({ onBack }) {
  const [messages, setMessages] = useState([
    { id: '0', role: 'ai', text: '🙏 Namaste ji! I am Agni AI, your BharatAgni highway companion. How can I help you stay safe on the road today?' }
  ]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [listeningText, setListeningText] = useState('Listening...');
  const listEndRef = useRef(null);

  const handleSend = (text) => {
    const msg = text.trim();
    if (!msg) return;
    setInput('');
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text: msg }]);
    setTyping(true);
    playBeep(600, 0.1);

    setTimeout(() => {
      let reply = "🙏 Namaste ji! I am scanning your local perimeter coordinates. ";
      const clean = msg.toLowerCase();
      if (clean.includes('help') || clean.includes('sos') || clean.includes('accident')) {
        reply = AGNI_AI_ANSWERS['first aid'];
      } else if (clean.includes('overheat') || clean.includes('engine') || clean.includes('hot')) {
        reply = AGNI_AI_ANSWERS['overheating'];
      } else if (clean.includes('fuel') || clean.includes('cng') || clean.includes('petrol')) {
        reply = AGNI_AI_ANSWERS['fuel'];
      } else if (clean.includes('tire') || clean.includes('tyre') || clean.includes('flat')) {
        reply = AGNI_AI_ANSWERS['tyre'];
      } else if (clean.includes('food') || clean.includes('dhaba') || clean.includes('hungry')) {
        reply = AGNI_AI_ANSWERS['food'];
      } else if (clean.includes('battery') || clean.includes('dead')) {
        reply = AGNI_AI_ANSWERS['battery'];
      } else {
        reply += "Your transit corridor on NH-44 is operating normally. Proceed within speed margins.";
      }

      setMessages(prev => [...prev, { id: Date.now().toString() + 'r', role: 'ai', text: reply }]);
      setTyping(false);
      playBeep(700, 0.15);
    }, 1200);
  };

  const handleVoiceInput = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }
    setIsListening(true);
    setListeningText('Listening...');
    setTimeout(() => {
      setListeningText('Processing speech...');
      setTimeout(() => {
        setIsListening(false);
        const options = [
          'Where is the nearest mechanic?',
          'What is the first aid for a tyre puncture?',
          'Tell me about highway traffic on NH-44',
          'Where can I find EV charging stations nearby?'
        ];
        const selected = options[Math.floor(Math.random() * options.length)];
        handleSend(selected);
      }, 1200);
    }, 2000);
  };

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, height: '100%', position: 'relative' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderBottom: '2.5px solid #000', backgroundColor: 'var(--color-yellow)' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: '900', cursor: 'pointer' }}>
          ←
        </button>
        <div style={{ flex: 1 }}>
          <h3 className="text-display" style={{ fontSize: '15px' }}>Agni AI</h3>
          <span style={{ fontSize: '10px', color: '#444', fontWeight: '600' }}>CLAUDE HYPOTHESIS DRIVER</span>
        </div>
        <button onClick={() => onBack()} style={{ padding: '6px 12px', fontSize: '11px', fontWeight: 'bold', border: '2px solid #000', backgroundColor: '#fff', cursor: 'pointer' }}>
          🏠 HOME
        </button>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, padding: '14px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {messages.map(m => (
          <div key={m.id} style={{
            alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
            backgroundColor: m.role === 'user' ? 'var(--color-yellow)' : '#fff',
            color: '#000',
            padding: '10px 14px',
            borderRadius: '12px',
            maxWidth: '85%',
            fontSize: '12.5px',
            border: '1.5px solid #000',
            boxShadow: m.role === 'user' ? '2px 2px 0px #000' : '2px 2px 0px #aaa',
            whiteSpace: 'pre-line'
          }}>
            {m.text}
          </div>
        ))}
        {typing && (
          <div style={{ alignSelf: 'flex-start', backgroundColor: '#fff', border: '1.5px solid #000', padding: '8px 12px', borderRadius: '12px', fontSize: '11px', fontStyle: 'italic', color: '#666' }}>
            Agni AI is typing...
          </div>
        )}
        <div ref={listEndRef} />
      </div>

      {/* Quick Prompts */}
      <div style={{ padding: '8px', borderTop: '1.5px solid #000', display: 'flex', gap: '6px', overflowX: 'auto', backgroundColor: '#fff' }}>
        {QUICK_PROMPTS.map(qp => (
          <button key={qp.label} onClick={() => handleSend(qp.text)} className="brutal-btn" style={{ fontSize: '10px', padding: '4px 8px', whiteSpace: 'nowrap', backgroundColor: 'var(--color-cream-dark)' }}>
            {qp.label}
          </button>
        ))}
      </div>

      {/* Voice Listening Overlay */}
      {isListening && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.85)', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center', gap: '16px', zIndex: 999, color: '#FFF'
        }}>
          <div style={{
            width: '80px', height: '80px', borderRadius: '50%', backgroundColor: 'var(--color-yellow)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid #000',
            fontSize: '28px'
          }}>
            🎙️
          </div>
          <strong style={{ fontSize: '16px' }}>{listeningText}</strong>
          <button onClick={() => setIsListening(false)} className="brutal-btn" style={{ color: '#000', backgroundColor: '#FFF', padding: '6px 16px', fontSize: '12px' }}>
            Cancel
          </button>
        </div>
      )}

      {/* Input */}
      <div style={{ padding: '10px', borderTop: '2.5px solid #000', backgroundColor: '#fff', display: 'flex', gap: '8px', alignItems: 'center' }}>
        <button onClick={handleVoiceInput} className="brutal-btn" style={{ padding: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFF' }}>
          🎙️
        </button>
        <input 
          type="text" 
          value={input} 
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSend(input); }}
          placeholder="Ask Agni anything..." 
          className="brutal-input" 
          style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
        />
        <button onClick={() => handleSend(input)} className="brutal-btn brutal-btn-dark" style={{ padding: '8px 12px' }}>
          <Send size={16} />
        </button>
      </div>

    </div>
  );
}

function CustomerProfile({ user, onBack, onNavigateScreen }) {
  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>CUSTOMER PROFILE</h3>
      </div>

      {/* User Info Card */}
      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFBE0', textAlign: 'center' }}>
        <div style={{ width: '56px', height: '56px', borderRadius: '50%', backgroundColor: 'var(--color-yellow)', border: '2.5px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 8px', fontWeight: 'bold', fontSize: '18px' }}>
          👤
        </div>
        <h4 style={{ fontSize: '15px', fontWeight: '900' }}>{user.name}</h4>
        <span style={{ fontSize: '11px', color: '#666' }}>{user.email}</span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Services Ecosystem */}
        <div>
          <h4 style={{ fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '8px', color: '#000' }}>Services Ecosystem</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div onClick={() => onNavigateScreen('ServicesMenu')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>💼</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>All Services</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('Garage')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🔧</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Garage & Repair</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('Hospital')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🏥</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Mobile Hospital</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('Food')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🍴</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Restaurants</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('Stay')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🏨</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Stay & Accommodation</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('PoliceComplaint')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>📜</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Official E-Complaint</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
          </div>
        </div>

        {/* Support & Assistant */}
        <div>
          <h4 style={{ fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '8px', color: '#000' }}>Support & Assistant</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div onClick={() => onNavigateScreen('AgniAI')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🤖</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>AI Assistant (Agni AI)</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('Support')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🎧</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Customer Support</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
          </div>
        </div>

        {/* General Settings */}
        <div>
          <h4 style={{ fontSize: '12px', fontWeight: '900', textTransform: 'uppercase', marginBottom: '8px', color: '#000' }}>General</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <div onClick={() => onNavigateScreen('DigitalID')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🪪</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Digital ID Cards</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('AccidentInsurance')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🛡️</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Accident Insurance</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('PartnerRegistration')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>🤝</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>Switch to Partner (KYC)</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
            <div onClick={() => onNavigateScreen('AboutUs')} className="brutal-card" style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', gap: '10px', backgroundColor: '#FFFFFF', cursor: 'pointer' }}>
              <span style={{ fontSize: '16px' }}>ℹ️</span>
              <span style={{ flex: 1, fontSize: '13px', fontWeight: 'bold', fontFamily: 'monospace' }}>About Us</span>
              <span style={{ fontSize: '12px', color: '#666' }}>➔</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomerAboutUs({ onBack }) {
  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>ABOUT US</h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '14px' }}>BHARATAGNI</h4>
          <span style={{ fontSize: '11px', color: '#666', fontWeight: 'bold', display: 'block', marginBottom: '8px' }}>AI-Powered Highway Emergency Platform</span>
          <p style={{ fontSize: '12.5px', lineHeight: '18px' }}>
            BharatAgni is an AI-powered Highway Emergency Service platform built to transform road safety and emergency response across India.
          </p>
          <p style={{ fontSize: '12.5px', lineHeight: '18px', marginTop: '8px' }}>
            The platform connects travelers with emergency services through one intelligent ecosystem, including:
          </p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '6px', fontSize: '11px', fontWeight: 'bold', marginTop: '8px', paddingLeft: '8px' }}>
            {['Ambulance Services', 'Hospitals', 'Mobile Hospitals', 'Police', 'Fire & Rescue', 'Garages & Mechanics', 'Towing Services', 'Fuel Delivery', 'EV Charging Stations', 'Restaurants', 'Accommodation', 'Pharmacies', 'Roadside Assistance'].map((svc, i) => (
              <div key={i}>• {svc}</div>
            ))}
          </div>
          <p style={{ fontSize: '12.5px', lineHeight: '18px', marginTop: '10px' }}>
            BharatAgni aims to provide rapid assistance, real-time location tracking, intelligent AI support, and seamless coordination between emergency responders and service providers, helping save lives and reduce response times on highways.
          </p>
        </div>

        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '12px' }}>🌟 VISION</h4>
          <p style={{ fontSize: '12.5px', lineHeight: '18px' }}>
            To become India's most trusted AI-powered highway emergency ecosystem, ensuring that every traveler receives immediate, reliable, and intelligent assistance anytime, anywhere.
          </p>
        </div>

        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '12px' }}>🎯 MISSION</h4>
          <ul style={{ paddingLeft: '16px', fontSize: '12.5px', lineHeight: '18px', margin: '4px 0' }}>
            <li>Improve highway safety across India.</li>
            <li>Deliver faster emergency response.</li>
            <li>Connect verified service providers through a unified platform.</li>
            <li>Use Artificial Intelligence to assist users during emergencies.</li>
            <li>Build a reliable digital infrastructure for safer travel.</li>
          </ul>
        </div>

        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFBE0' }}>
          <h4 className="text-display" style={{ fontSize: '12px' }}>FOUNDER & CEO</h4>
          <strong style={{ fontSize: '14px', display: 'block', marginTop: '6px' }}>Prathapaneni Roopchandu Chowdary</strong>
          <span style={{ fontSize: '11px', color: '#666', display: 'block', margin: '2px 0 8px' }}>Founder & Chief Executive Officer (CEO)</span>
          <p style={{ fontSize: '12.5px', lineHeight: '18px' }}>
            Under the visionary leadership of Mr. Prathapaneni Roopchandu Chowdary, BharatAgni has transformed from a highway safety initiative into India's most reliable emergency routing engine, leveraging geohash telemetry to save lives and assist highway commuters daily.
          </p>
        </div>

        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 className="text-display" style={{ fontSize: '12px' }}>LEGAL & METRICS</h4>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
            <span>App Version:</span>
            <strong>v1.2.0 (Release)</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
            <span>Privacy Policy:</span>
            <a href="https://bharatagni.in/privacy" target="_blank" style={{ color: 'var(--color-saffron)' }}>View Policy</a>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
            <span>Terms & Conditions:</span>
            <a href="https://bharatagni.in/terms" target="_blank" style={{ color: 'var(--color-saffron)' }}>View Terms</a>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
            <span>Contact Info:</span>
            <strong>contact@bharatagni.in</strong>
          </div>
          <div style={{ borderTop: '1.5px solid #000', paddingTop: '8px', textAlign: 'center', fontSize: '10px', color: '#666' }}>
            Copyright © BharatAgni. All Rights Reserved.
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomerSupport({ onBack, onNavigateScreen }) {
  const [issueSubject, setIssueSubject] = useState('');
  const [issueDetails, setIssueDetails] = useState('');
  const [issueSuccess, setIssueSuccess] = useState(false);

  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  const [isChatActive, setIsChatActive] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    { role: 'support', text: 'Hello! Welcome to BharatAgni Live Chat Support. How can I help you today?' }
  ]);
  const [chatInput, setChatInput] = useState('');

  const handleReportIssue = (e) => {
    e.preventDefault();
    if (!issueSubject || !issueDetails) return;
    setIssueSuccess(true);
    setTimeout(() => {
      setIssueSubject('');
      setIssueDetails('');
      setIssueSuccess(false);
      alert('Issue filed successfully! Ticket #BA-' + Math.floor(Math.random() * 9000 + 1000) + ' created.');
    }, 1000);
  };

  const handleSendFeedback = (e) => {
    e.preventDefault();
    if (!feedbackText) return;
    setFeedbackSuccess(true);
    setTimeout(() => {
      setFeedbackText('');
      setFeedbackSuccess(false);
      alert('Thank you for your valuable feedback!');
    }, 1000);
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const txt = chatInput.trim();
    setChatInput('');
    setChatMessages(prev => [...prev, { role: 'user', text: txt }]);
    setTimeout(() => {
      setChatMessages(prev => [...prev, { role: 'support', text: 'An agent is connecting to help you. For immediate safety emergencies, call 112 or use the main SOS beacon.' }]);
    }, 1000);
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>CUSTOMER SUPPORT</h3>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {/* Emergency Card */}
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFBE0', border: '2.5px solid var(--color-crimson)' }}>
          <h4 className="text-display" style={{ fontSize: '12px', color: 'var(--color-crimson)' }}>🚨 EMERGENCY INQUIRIES</h4>
          <p style={{ fontSize: '12px', lineHeight: '17px', margin: '6px 0 10px' }}>
            For immediate, life-safety emergencies, active fire, or police dispatch, please dial 112 or use the main red SOS trigger.
          </p>
          <a href="tel:112" className="brutal-btn brutal-btn-crimson" style={{ display: 'block', textAlign: 'center', textDecoration: 'none', fontSize: '12px', fontWeight: 'bold' }}>
            📞 CALL HELPLINE (112)
          </a>
        </div>

        {/* Live Chat Simulator */}
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>💬 Live Chat Support</h4>
          {!isChatActive ? (
            <button onClick={() => setIsChatActive(true)} className="brutal-btn brutal-btn-dark" style={{ width: '100%', fontSize: '12px' }}>
              Start Live Chat
            </button>
          ) : (
            <div className="brutal-card" style={{ padding: '10px', backgroundColor: '#FAF9F6', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', borderBottom: '1.5px solid #000', paddingBottom: '4px' }}>
                <strong>Agent Online</strong>
                <span onClick={() => setIsChatActive(false)} style={{ cursor: 'pointer', color: '#666' }}>Close</span>
              </div>
              <div style={{ height: '140px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', padding: '4px' }}>
                {chatMessages.map((msg, idx) => (
                  <div key={idx} style={{
                    alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    backgroundColor: msg.role === 'user' ? 'var(--color-yellow)' : '#EAEAEA',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    fontSize: '11.5px',
                    border: '1px solid #000'
                  }}>
                    {msg.text}
                  </div>
                ))}
              </div>
              <form onSubmit={handleSendChat} style={{ display: 'flex', gap: '6px', borderTop: '1px solid #000', paddingTop: '6px' }}>
                <input 
                  type="text" 
                  value={chatInput} 
                  onChange={e => setChatInput(e.target.value)}
                  placeholder="Type a message..."
                  style={{ flex: 1, fontSize: '11.5px', padding: '4px 8px', border: '1.5px solid #000', outline: 'none' }}
                />
                <button type="submit" className="brutal-btn" style={{ padding: '4px 10px', fontSize: '11.5px' }}>Send</button>
              </form>
            </div>
          )}
        </div>

        {/* Support Channels */}
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h4 className="text-display" style={{ fontSize: '12px' }}>SUPPORT CHANNELS</h4>
          
          <a href="mailto:support@bharatagni.in" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: '#000' }}>
            <span style={{ fontSize: '20px' }}>✉️</span>
            <div>
              <strong style={{ fontSize: '13px', display: 'block' }}>Email Support</strong>
              <span style={{ fontSize: '11px', color: '#666' }}>support@bharatagni.in · Typical reply in 2h</span>
            </div>
          </a>

          <a href="tel:+918005550199" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: '#000', borderTop: '1px solid #EEE', paddingTop: '10px' }}>
            <span style={{ fontSize: '20px' }}>📞</span>
            <div>
              <strong style={{ fontSize: '13px', display: 'block' }}>Toll-Free Hotline</strong>
              <span style={{ fontSize: '11px', color: '#666' }}>+91 800 555 0199 · Available 24/7</span>
            </div>
          </a>

          <a href="https://wa.me/918005550199" target="_blank" rel="noreferrer" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none', color: '#000', borderTop: '1px solid #EEE', paddingTop: '10px' }}>
            <span style={{ fontSize: '20px' }}>💬</span>
            <div>
              <strong style={{ fontSize: '13px', display: 'block' }}>WhatsApp Support</strong>
              <span style={{ fontSize: '11px', color: '#666' }}>Chat instantly via WhatsApp Web</span>
            </div>
          </a>
        </div>

        {/* Report an Issue Form */}
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>⚠️ REPORT AN ISSUE</h4>
          <form onSubmit={handleReportIssue} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input 
              type="text" 
              placeholder="Subject (e.g. Booking Delay)" 
              value={issueSubject}
              onChange={e => setIssueSubject(e.target.value)}
              style={{ padding: '8px', fontSize: '12px', border: '1.5px solid #000', outline: 'none' }}
              required
            />
            <textarea 
              placeholder="Describe the issue in detail..." 
              value={issueDetails}
              onChange={e => setIssueDetails(e.target.value)}
              style={{ padding: '8px', fontSize: '12px', border: '1.5px solid #000', outline: 'none', height: '60px', resize: 'none' }}
              required
            />
            <button type="submit" className="brutal-btn brutal-btn-dark" style={{ fontSize: '12px', padding: '8px' }}>
              Submit Issue
            </button>
          </form>
        </div>

        {/* Feedback & Suggestions Form */}
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>✍ FEEDBACK & SUGGESTIONS</h4>
          <form onSubmit={handleSendFeedback} style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', gap: '4px', fontSize: '24px', cursor: 'pointer', margin: '4px 0' }}>
              {[1, 2, 3, 4, 5].map(star => (
                <span key={star} onClick={() => setFeedbackRating(star)} style={{ color: star <= feedbackRating ? '#FFB800' : '#CCC' }}>★</span>
              ))}
            </div>
            <textarea 
              placeholder="Provide comments or suggestions..." 
              value={feedbackText}
              onChange={e => setFeedbackText(e.target.value)}
              style={{ padding: '8px', fontSize: '12px', border: '1.5px solid #000', outline: 'none', height: '60px', resize: 'none' }}
              required
            />
            <button type="submit" className="brutal-btn brutal-btn-dark" style={{ fontSize: '12px', padding: '8px' }}>
              Send Feedback
            </button>
          </form>
        </div>

        {/* FAQs */}
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
          <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>FAQs</h4>
          <strong style={{ fontSize: '12px', display: 'block', margin: '6px 0 2px' }}>How do I pay a partner?</strong>
          <span style={{ fontSize: '12px', color: '#444', lineHeight: '16px', display: 'block' }}>You can make payment directly inside the active job tracking screen using UPI.</span>
          
          <strong style={{ fontSize: '12px', display: 'block', margin: '8px 0 2px' }}>Is the service free?</strong>
          <span style={{ fontSize: '12px', color: '#444', lineHeight: '16px', display: 'block' }}>SOS and dispatch coordination is completely free. Partner rates are listed before booking.</span>
        </div>
      </div>
    </div>
  );
}

function CustomerServicesMenu({ onBack, onNavigateScreen }) {
  const [search, setSearch] = useState('');
  
  const services = [
    { id: 'sos', label: 'Emergency SOS', icon: '🚨', screen: 'EmergencyDashboard' },
    { id: 'police', label: 'Police Assistance', icon: '👮', screen: 'PoliceComplaint' },
    { id: 'ambulance', label: 'Ambulance Services', icon: '🚑', screen: 'Hospital' },
    { id: 'fire', label: 'Fire & Rescue Services', icon: '🚒', screen: 'Home' },
    { id: 'mob_hosp', label: 'Mobile Hospital', icon: '🏥', screen: 'Hospital' },
    { id: 'hospitals', label: 'Hospitals', icon: '🏢', screen: 'Hospital' },
    { id: 'breakdown', label: 'Vehicle Breakdown Assistance', icon: '⚙️', screen: 'Garage' },
    { id: 'towing', label: 'Towing Services', icon: '🛞', screen: 'Garage' },
    { id: 'mechanic', label: 'Mechanics & Garages', icon: '🔧', screen: 'Garage' },
    { id: 'fuel', label: 'Fuel Delivery', icon: '⛽', screen: 'Garage' },
    { id: 'ev', label: 'EV Charging Stations', icon: '⚡', screen: 'Garage' },
    { id: 'food', label: 'Restaurants & Food Courts', icon: '🍴', screen: 'Food' },
    { id: 'stay', label: 'Accommodation & Rest Stops', icon: '🏨', screen: 'Stay' },
    { id: 'pharmacy', label: 'Pharmacy', icon: '💊', screen: 'Hospital' },
    { id: 'tyre', label: 'Tyre Repair', icon: '🛞', screen: 'Garage' },
    { id: 'battery', label: 'Battery Jump Start', icon: '🔋', screen: 'Garage' },
    { id: 'recovery', label: 'Vehicle Recovery', icon: '🚜', screen: 'Garage' },
    { id: 'roadside', label: 'Roadside Assistance', icon: '🛣️', screen: 'Garage' }
  ];

  const filtered = services.filter(s => s.label.toLowerCase().includes(search.toLowerCase()));

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>SERVICES MENU</h3>
      </div>

      <input 
        type="text" 
        placeholder="Search services..." 
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="brutal-card"
        style={{ padding: '10px 14px', width: '100%', fontSize: '13px', border: '2.5px solid #000', outline: 'none' }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
        {filtered.map(s => (
          <div key={s.id} onClick={() => onNavigateScreen(s.screen)} className="brutal-card" style={{ padding: '12px', cursor: 'pointer', backgroundColor: '#FFFFFF', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
            <span style={{ fontSize: '26px' }}>{s.icon}</span>
            <span style={{ fontSize: '11px', fontWeight: '900', textTransform: 'uppercase', fontFamily: 'monospace' }}>{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function CustomerEmergencyDashboard({ onBack, onNavigateScreen }) {
  const [seconds, setSeconds] = useState(0);
  const [coords, setCoords] = useState({ lat: 17.4481, lng: 78.3482 });
  const [notes, setNotes] = useState('');
  
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const locTimer = setInterval(() => {
      setCoords(prev => ({
        lat: prev.lat + (Math.random() - 0.5) * 0.0001,
        lng: prev.lng + (Math.random() - 0.5) * 0.0001,
      }));
    }, 3000);
    return () => clearInterval(locTimer);
  }, []);

  const formatTime = (totalSecs) => {
    const mins = Math.floor(totalSecs / 60);
    const secs = totalSecs % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleCancel = () => {
    if (window.confirm("Are you sure you want to cancel the active SOS emergency session?")) {
      alert("Emergency Terminated. Responders notified.");
      onNavigateScreen('Home');
    }
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div className="brutal-card" style={{ padding: '14px', backgroundColor: 'var(--color-crimson)', color: '#FFF', textAlign: 'center', border: '2.5px solid #000' }}>
        <span style={{ fontSize: '12px', fontWeight: 'bold', fontFamily: 'monospace' }}>ACTIVE SOS SESSION</span>
        <h2 style={{ fontSize: '36px', margin: '6px 0', fontFamily: 'monospace', fontWeight: 'bold' }}>{formatTime(seconds)}</h2>
        <span style={{ fontSize: '11px', opacity: 0.8 }}>ID: BA-SOS-4491 · BROADCASTING LIVE</span>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
        <h4 className="text-display" style={{ fontSize: '13px', marginBottom: '8px', borderBottom: '1.5px solid #000', paddingBottom: '4px' }}>VICTIM DETAILS</h4>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
          <span>Name:</span><strong>Prathapaneni Roopchandu Chowdary</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
          <span>Phone:</span><strong>+91 80055 50199</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
          <span>Blood Group:</span><strong>O+ (Verified)</strong>
        </div>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
        <h4 className="text-display" style={{ fontSize: '13px', marginBottom: '8px', borderBottom: '1.5px solid #000', paddingBottom: '4px' }}>LIVE GPS TRANSMISSION</h4>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', marginBottom: '4px' }}>
          <span>Latitude:</span><strong>{coords.lat.toFixed(5)}</strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
          <span>Longitude:</span><strong>{coords.lng.toFixed(5)}</strong>
        </div>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
        <h4 className="text-display" style={{ fontSize: '13px', marginBottom: '8px', borderBottom: '1.5px solid #000', paddingBottom: '4px' }}>EMERGENCY TIMELINE</h4>
        <div style={{ fontSize: '11.5px', display: 'flex', gap: '8px', marginBottom: '6px' }}>
          <strong style={{ color: 'var(--color-crimson)' }}>[00:00]</strong>
          <span>SOS Beacon initiated. Contacts alerted.</span>
        </div>
        <div style={{ fontSize: '11.5px', display: 'flex', gap: '8px' }}>
          <strong style={{ color: 'var(--color-crimson)' }}>[00:15]</strong>
          <span>Highway police Patrol Unit Alpha dispatched. ETA updated.</span>
        </div>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
        <h4 className="text-display" style={{ fontSize: '13px', marginBottom: '8px', borderBottom: '1.5px solid #000', paddingBottom: '4px' }}>ASSIGNED RESPONDERS</h4>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px' }}>
          <div>
            <strong>👮 Patrol Unit Alpha</strong>
            <div style={{ fontSize: '10px', color: '#666' }}>Highway Police Dispatch</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ color: 'var(--color-crimson)', fontWeight: 'bold' }}>ETA: 3 Mins</div>
            <div style={{ fontSize: '11px' }}>1.2 Km away</div>
          </div>
        </div>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFBE0' }}>
        <h4 style={{ fontSize: '12px', fontWeight: 'bold', marginBottom: '6px' }}>🤖 AGNI AI FIRST AID TIPS</h4>
        <p style={{ fontSize: '11.5px', lineHeight: '16px', margin: 0 }}>
          1. Turn on hazard lights.<br/>
          2. Step away from active highway flow onto the shoulder.<br/>
          3. Apply pressure to any bleeding wounds with clean cloth.
        </p>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFFFF' }}>
        <h4 className="text-display" style={{ fontSize: '13px', marginBottom: '8px' }}>EMERGENCY NOTES</h4>
        <textarea 
          placeholder="Add details (e.g. car model, smoker in car, etc.)"
          value={notes}
          onChange={e => setNotes(e.target.value)}
          style={{ width: '100%', padding: '6px', fontSize: '12px', border: '1.5px solid #000', outline: 'none', resize: 'none', height: '50px' }}
        />
      </div>

      <button onClick={handleCancel} className="brutal-btn brutal-btn-crimson" style={{ padding: '12px', width: '100%', fontSize: '13px', fontWeight: 'bold' }}>
        ✕ CANCEL EMERGENCY
      </button>
    </div>
  );
}

function CustomerPartnerRegistration({ onBack, onNavigateScreen }) {
  const [category, setCategory] = useState('ambulance');
  const [orgName, setOrgName] = useState('');
  const [license, setLicense] = useState('');
  const [radius, setRadius] = useState(15);
  const [isOnline, setIsOnline] = useState(true);
  const [registered, setRegistered] = useState(false);

  const categories = [
    { id: 'police', label: 'Police Assistance' },
    { id: 'ambulance', label: 'Ambulance Provider' },
    { id: 'hospital', label: 'Hospital' },
    { id: 'mobile_hospital', label: 'Mobile Hospital Service' },
    { id: 'fire_rescue', label: 'Fire & Rescue' },
    { id: 'garage_mechanic', label: 'Garage & Mechanic' },
    { id: 'towing', label: 'Towing Company' },
    { id: 'fuel_delivery', label: 'Fuel Delivery Provider' },
    { id: 'ev_charging', label: 'EV Charging Provider' },
    { id: 'restaurant', label: 'Restaurant & Food Court' },
    { id: 'accommodation', label: 'Accommodation Provider' },
    { id: 'pharmacy', label: 'Pharmacy' },
    { id: 'roadside_assistance', label: 'Roadside Assistance' }
  ];

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!orgName || !license) return;
    setRegistered(true);
    alert('Partner registration request filed! Status: PENDING KYC VERIFICATION.');
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>PARTNER REGISTRATION</h3>
      </div>

      {registered ? (
        <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#FFFBE0', textAlign: 'center' }}>
          <span style={{ fontSize: '32px' }}>⏳</span>
          <h4 style={{ fontSize: '15px', fontWeight: 'bold', margin: '8px 0' }}>VERIFICATION PENDING</h4>
          <p style={{ fontSize: '12.5px', lineHeight: '18px', color: '#444' }}>
            Your organization <strong>{orgName}</strong> is registered under <strong>{category.toUpperCase()}</strong>. 
            Once our compliance team verifies your credentials, you will begin receiving emergency dispatches.
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="brutal-card" style={{ padding: '16px', backgroundColor: '#FFF', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 className="text-display" style={{ fontSize: '13px', borderBottom: '1.5px solid #000', paddingBottom: '4px' }}>ORGANIZATION SETUP</h4>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11.5px', fontWeight: 'bold' }}>Service Category</label>
            <select value={category} onChange={e => setCategory(e.target.value)} style={{ padding: '8px', fontSize: '12px', border: '1.5px solid #000' }}>
              {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11.5px', fontWeight: 'bold' }}>Organization Name</label>
            <input type="text" value={orgName} onChange={e => setOrgName(e.target.value)} required placeholder="e.g. Apollo First Aid Center" style={{ padding: '8px', fontSize: '12px', border: '1.5px solid #000' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11.5px', fontWeight: 'bold' }}>Govt License/ID Number</label>
            <input type="text" value={license} onChange={e => setLicense(e.target.value)} required placeholder="e.g. LIC-2026-88749" style={{ padding: '8px', fontSize: '12px', border: '1.5px solid #000' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <label style={{ fontSize: '11.5px', fontWeight: 'bold' }}>Service Radius (Km): {radius} Km</label>
            <input type="range" min="5" max="100" value={radius} onChange={e => setRadius(parseInt(e.target.value))} style={{ cursor: 'pointer' }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', margin: '4px 0' }}>
            <input type="checkbox" checked={isOnline} onChange={e => setIsOnline(e.target.checked)} id="online_chk" style={{ cursor: 'pointer' }} />
            <label htmlFor="online_chk" style={{ fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>Active Availability Status</label>
          </div>

          <button type="submit" className="brutal-btn brutal-btn-dark" style={{ padding: '10px', fontSize: '12.5px', fontWeight: 'bold' }}>
            SUBMIT KYC DETAILS
          </button>
        </form>
      )}
    </div>
  );
}

function CustomerDigitalID({ onBack, user }) {
  const [tab, setTab] = useState('customer');

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>DIGITAL ID CARDS</h3>
      </div>

      <div style={{ display: 'flex', border: '2px solid #000', borderRadius: '8px', overflow: 'hidden' }}>
        <button onClick={() => setTab('customer')} style={{ flex: 1, padding: '8px', border: 'none', cursor: 'pointer', backgroundColor: tab === 'customer' ? '#000' : '#FFF', color: tab === 'customer' ? '#FFF' : '#000', fontWeight: 'bold', fontSize: '12px' }}>Citizen ID</button>
        <button onClick={() => setTab('partner')} style={{ flex: 1, padding: '8px', border: 'none', cursor: 'pointer', backgroundColor: tab === 'partner' ? '#000' : '#FFF', color: tab === 'partner' ? '#FFF' : '#000', fontWeight: 'bold', fontSize: '12px' }}>Partner ID</button>
      </div>

      {tab === 'customer' ? (
        <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#FFFBE0', border: '2.5px solid #000' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 'bold' }}>✳ BHARATAGNI</span>
            <span style={{ fontSize: '9px', fontWeight: 'bold', backgroundColor: 'var(--color-crimson)', color: '#FFF', padding: '2px 6px', border: '1px solid #000' }}>VERIFIED CITIZEN</span>
          </div>

          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ width: '56px', height: '56px', border: '2px solid #000', backgroundColor: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' }}>👤</div>
            <div>
              <strong style={{ fontSize: '15px', display: 'block' }}>Prathapaneni Roopchandu Chowdary</strong>
              <span style={{ fontSize: '11px', color: '#444', display: 'block' }}>ID: BA-CUST-4491</span>
              <span style={{ fontSize: '11px', color: '#444', display: 'block' }}>Blood Group: O+ (Verified)</span>
            </div>
          </div>

          <div style={{ borderTop: '1.5px solid #000', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '11px' }}>
              <strong>Emergency Contacts:</strong><br/>
              • Rohan Verma (Kin): +91 98845 00210<br/>
              • Dr. Anjali (Doc): +91 88934 11200
            </div>
            
            <div style={{ width: '48px', height: '48px', border: '1px solid #000', backgroundColor: '#FFF', padding: '2px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', height: '12px' }}>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#000' }}></div>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#000' }}></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', height: '12px' }}>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#000' }}></div>
                <div style={{ width: '8px', height: '8px' }}></div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#FAF9F6', border: '2.5px solid #000' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <span style={{ fontSize: '13px', fontWeight: 'bold' }}>✳ BHARATAGNI PARTNER</span>
            <span style={{ fontSize: '9px', fontWeight: 'bold', backgroundColor: '#00A550', color: '#FFF', padding: '2px 6px', border: '1px solid #000' }}>VERIFIED NODE</span>
          </div>

          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }}>
            <div style={{ width: '56px', height: '56px', border: '2px solid #000', backgroundColor: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '32px' }}>🚑</div>
            <div>
              <strong style={{ fontSize: '14px', display: 'block' }}>NH-44 Apollo Trauma Care</strong>
              <span style={{ fontSize: '11px', color: '#444', display: 'block' }}>ID: BA-PART-8821</span>
              <span style={{ fontSize: '11px', color: '#444', display: 'block' }}>Category: Ambulance Provider</span>
            </div>
          </div>

          <div style={{ borderTop: '1.5px solid #000', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '11px' }}>
              <strong>Coverage Area:</strong><br/>
              • Service Corridor: 45 Km Radius<br/>
              • License: MedReg-2026-9874
            </div>
            
            <div style={{ width: '48px', height: '48px', border: '1px solid #000', backgroundColor: '#FFF', padding: '2px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', height: '12px' }}>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#000' }}></div>
                <div style={{ width: '8px', height: '8px' }}></div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', height: '12px' }}>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#000' }}></div>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#000' }}></div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CustomerInsurance({ onBack, user }) {
  const [active, setActive] = useState(false);
  const [plan, setPlan] = useState(null);

  const plans = [
    { id: 'shield', name: 'Bharat Highway Shield', cover: '₹5 Lakhs Cover', premium: '₹499 / Year', details: 'Accidental medical expenses, emergency hospitalizations, and towing fees.' },
    { id: 'suraksha', name: 'Agni Premium Suraksha', cover: '₹10 Lakhs Cover', premium: '₹999 / Year', details: 'Trauma care, permanent disability coverage, accidental death cover, and cashless hospital admissions.' }
  ];

  const handleBuy = (p) => {
    if (window.confirm(`Confirm purchase of ${p.name} for ${p.premium}?`)) {
      setPlan(p);
      setActive(true);
      alert('Policy Activated successfully!');
    }
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-cream)', overflowY: 'auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', borderBottom: '2.5px solid #000', paddingBottom: '10px' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '18px', cursor: 'pointer', fontWeight: 'bold' }}>←</button>
        <h3 className="text-display" style={{ fontSize: '16px', flex: 1 }}>ACCIDENT INSURANCE</h3>
      </div>

      {active ? (
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#E6FFFA', border: '2.5px solid #00A550' }}>
          <strong style={{ color: '#00A550', fontSize: '13px', display: 'block', marginBottom: '8px' }}>🟢 POLICY ACTIVE</strong>
          <div style={{ fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div>Plan: <strong>{plan?.name}</strong></div>
            <div>Insured Name: <strong>{user?.name || 'Prathapaneni Roopchandu Chowdary'}</strong></div>
            <div>Policy Number: <strong>BA-INS-89745</strong></div>
            <div>Coverage: <strong>{plan?.cover}</strong></div>
            <div>Expiry: <strong>10 July 2027</strong></div>
          </div>
        </div>
      ) : (
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFF5F5', border: '2.5px solid var(--color-crimson)' }}>
          <strong style={{ color: 'var(--color-crimson)', fontSize: '13px', display: 'block', marginBottom: '4px' }}>⚠️ NO ACTIVE POLICY</strong>
          <span style={{ fontSize: '12px', color: '#444' }}>Protect your family during highway transit. Choose a customized coverage plan below.</span>
        </div>
      )}

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFF' }}>
        <h4 style={{ fontSize: '12.5px', fontWeight: 'bold', marginBottom: '4px' }}>CLAIM ASSISTANCE</h4>
        <p style={{ fontSize: '12px', color: '#444', margin: '0 0 8px' }}>Emergency claim support at verified highway network clinics.</p>
        <button onClick={() => alert('Dialing Claims desk: 1800 120 9874...')} className="brutal-btn" style={{ width: '100%', fontSize: '12px', padding: '6px' }}>
          📞 EMERGENCY CLAIM HELPLINE
        </button>
      </div>

      <h4 style={{ fontSize: '13.5px', fontWeight: 'bold', marginTop: '8px' }}>AVAILABLE INSURANCE PLANS</h4>

      {plans.map(p => (
        <div key={p.id} className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFF', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13.5px', fontWeight: 'bold' }}>
            <span>{p.name}</span>
            <span style={{ color: 'var(--color-crimson)' }}>{p.premium}</span>
          </div>
          <strong style={{ fontSize: '12.5px', color: '#00A550' }}>{p.cover}</strong>
          <p style={{ fontSize: '11.5px', color: '#555', margin: '4px 0 8px', lineHeight: '16px' }}>{p.details}</p>
          <button onClick={() => handleBuy(p)} className="brutal-btn brutal-btn-dark" style={{ padding: '8px', fontSize: '12px' }}>
            {active && plan?.id === p.id ? 'CURRENT PLAN' : 'ACTIVATE PLAN'}
          </button>
        </div>
      ))}
    </div>
  );
}

// ==========================================
// RESPONDER / PARTNER COMPONENTS
// ==========================================

function PartnerDashboard({ user, activeRequest, bookings, onToggleOnline, onAcceptRequest, onRejectRequest, onSimulateRequest, onNavigate }) {
  const currentActiveJob = bookings[0];

  return (
    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
      
      {/* Profile Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <h3 className="text-display" style={{ fontSize: '15px' }}>{user.businessName}</h3>
          <span style={{ fontSize: '11px', color: '#666' }}>Rescuer Account · {user.partnerType.toUpperCase()}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontSize: '11px', fontWeight: 'bold' }}>{user.isOnline ? 'ONLINE' : 'OFFLINE'}</span>
          <input 
            type="checkbox" 
            checked={user.isOnline} 
            onChange={(e) => onToggleOnline(e.target.checked)} 
            style={{ width: '36px', height: '20px', cursor: 'pointer' }}
          />
        </div>
      </div>

      {/* Simulate Button Row */}
      <div style={{ display: 'flex', gap: '8px' }}>
        <button onClick={onSimulateRequest} className="brutal-btn" style={{ fontSize: '11px', flex: 1, backgroundColor: 'var(--color-cream-dark)' }}>
          ⚡ TRIGGER SIMULATED DISPATCH
        </button>
      </div>

      {/* Flashing Dispatch Overlay Request */}
      {activeRequest && activeRequest.status === 'requested' && (
        <div className="brutal-card pulse-radar" style={{ padding: '16px', backgroundColor: 'var(--color-crimson)', color: '#fff', border: 'var(--border-thick)', boxShadow: 'var(--shadow-brutal-lg)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <ShieldAlert size={20} />
            <h4 className="text-display" style={{ fontSize: '14px' }}>INCOMING MISSION DISPATCH</h4>
          </div>
          <p style={{ fontSize: '13px', lineHeight: '18px' }}>
            <strong>Client</strong>: {activeRequest.customer_name}<br/>
            <strong>Service Type</strong>: {activeRequest.service_type}<br/>
            <strong>Distance</strong>: 2.4 km away<br/>
            <strong>Coordinates</strong>: NH-44 Exit 4
          </p>
          <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
            <button onClick={onAcceptRequest} className="brutal-btn brutal-btn-dark" style={{ flex: 1, fontSize: '12px' }}>
              ACCEPT MISSION (30s)
            </button>
            <button onClick={onRejectRequest} className="brutal-btn brutal-btn-red" style={{ flex: 1, fontSize: '12px', backgroundColor: '#000' }}>
              DECLINE
            </button>
          </div>
        </div>
      )}

      {/* Metrics Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px' }}>
        <div className="brutal-card" style={{ padding: '12px', backgroundColor: 'var(--color-green-light)' }}>
          <span style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', color: 'var(--color-green)' }}>COMPLETED JOBS</span>
          <span style={{ fontSize: '24px', fontWeight: '900', display: 'block', marginTop: '4px' }}>14</span>
          <span style={{ fontSize: '10px', color: '#666' }}>Nominal Rating: 4.8★</span>
        </div>
        <div className="brutal-card" style={{ padding: '12px', backgroundColor: 'var(--color-blue-light)' }}>
          <span style={{ fontSize: '11px', fontWeight: 'bold', display: 'block', color: 'var(--color-blue)' }}>TODAY'S EARNINGS</span>
          <span style={{ fontSize: '24px', fontWeight: '900', display: 'block', marginTop: '4px' }}>₹4,250</span>
          <span onClick={() => onNavigate('Earnings')} style={{ fontSize: '10px', color: 'var(--color-blue)', cursor: 'pointer', textDecoration: 'underline' }}>View log</span>
        </div>
      </div>

      {/* Active Mission Card */}
      {currentActiveJob && currentActiveJob.status !== 'completed' && (
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFBE0', borderLeft: '8px solid var(--color-yellow)' }}>
          <h4 className="text-display" style={{ fontSize: '13px' }}>ACTIVE TASK IN PROGRESS</h4>
          <p style={{ fontSize: '12px', color: '#555', marginTop: '4px' }}>
            Client: {customerUser.name} · Code: {currentActiveJob.bookingId}<br/>
            Current Status: <strong>{currentActiveJob.status.toUpperCase()}</strong>
          </p>
          <button onClick={() => onNavigate('ActiveJob')} className="brutal-btn brutal-btn-dark" style={{ width: '100%', fontSize: '12px', marginTop: '10px' }}>
            OPEN ACTIVE JOB SCREEN
          </button>
        </div>
      )}

      {/* Checklist instructions */}
      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff' }}>
        <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>RESPONDER CODE OF SERVICE</h4>
        <ul style={{ paddingLeft: '18px', fontSize: '11.5px', color: '#444', display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <li>Always verify OTP with citizen before initiating service.</li>
          <li>Standard prices are bound by digital transaction guidelines.</li>
          <li>Wear standard orange safety vests at emergency scenes.</li>
        </ul>
      </div>

    </div>
  );
}

function PartnerActiveJob({ job, progress, onUpdateStatus }) {
  if (!job) {
    return (
      <div style={{ padding: '40px 16px', textAlign: 'center' }}>
        <h4 style={{ fontWeight: 'bold' }}>No active mission assigned!</h4>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '6px' }}>Verify status in your dashboard.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Navigation size={18} />
        <h3 className="text-display" style={{ fontSize: '15px' }}>ROUTE NAVIGATION</h3>
      </div>

      {/* SVG map tracking route */}
      <div className="brutal-card" style={{ height: '220px', backgroundColor: '#e5dec9', overflow: 'hidden', position: 'relative' }}>
        <MapSvg progress={progress} status={job.status} isPartner />
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff' }}>
        <h4 className="text-display" style={{ fontSize: '12px', color: 'var(--color-crimson)' }}>CLIENT TELEMETRY</h4>
        <p style={{ fontSize: '13px', marginTop: '6px', lineHeight: '18px' }}>
          <strong>Name</strong>: Ramesh Patel<br/>
          <strong>Phone</strong>: +91 98450 12345<br/>
          <strong>Assigned Service</strong>: Emergency Rescue
        </p>
      </div>

      {/* Status updates */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
        {job.status === 'on_the_way' && (
          <button onClick={() => onUpdateStatus('in_progress')} className="brutal-btn brutal-btn-dark" style={{ fontSize: '13px' }}>
            ARRIVED AT SCENE (START WORK) ➔
          </button>
        )}
        {job.status === 'in_progress' && (
          <button onClick={() => onUpdateStatus('completed')} className="brutal-btn brutal-btn-red" style={{ fontSize: '13px', backgroundColor: 'var(--color-green)' }}>
            SLIDE TO COMPLETE MISSION ✓
          </button>
        )}
        {job.status === 'completed' && (
          <div style={{ textAlign: 'center', padding: '12px', backgroundColor: 'var(--color-green-light)', border: 'var(--border-thin)', borderRadius: '4px' }}>
            <span style={{ fontWeight: 'bold', color: 'var(--color-green)', fontSize: '13px' }}>MISSION COMPLETED SUCCESSFULLY</span>
          </div>
        )}
      </div>

    </div>
  );
}

function PartnerEarnings({ user, onBack }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: 'var(--color-yellow)' }}>
      
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderBottom: '2.5px solid #000', backgroundColor: 'var(--color-yellow)' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: '900', cursor: 'pointer' }}>
          ←
        </button>
        <h3 className="text-display" style={{ fontSize: '15px' }}>OPERATOR LEDGER</h3>
      </div>

      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px', overflowY: 'auto' }}>
        
        {/* Earnings Card */}
        <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#000', color: '#fff' }}>
          <span style={{ fontSize: '11px', color: 'var(--color-yellow)', fontWeight: 'bold' }}>TOTAL NET EARNINGS</span>
          <span style={{ fontSize: '32px', fontWeight: '900', display: 'block', marginTop: '4px' }}>₹18,420</span>
          <span style={{ fontSize: '11px', opacity: 0.8, display: 'block', marginTop: '4px' }}>Weekly cycle payouts processed on Monday</span>
        </div>

        {/* Transaction log */}
        <div>
          <h4 className="text-display" style={{ fontSize: '12px', marginBottom: '8px' }}>RECENT COMPLETED TRANSACTIONS</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            
            <div className="brutal-card" style={{ padding: '10px 14px', backgroundColor: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h5 style={{ fontSize: '13px', fontWeight: '800' }}>Engine Troubleshooting</h5>
                <span style={{ fontSize: '10px', color: '#666' }}>Citizen: Ramesh Patel · ID: BVG-9283</span>
              </div>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-green)' }}>+₹350</span>
            </div>

            <div className="brutal-card" style={{ padding: '10px 14px', backgroundColor: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h5 style={{ fontSize: '13px', fontWeight: '800' }}>Tire Puncture Fix</h5>
                <span style={{ fontSize: '10px', color: '#666' }}>Citizen: S. Kumar · ID: BVG-8374</span>
              </div>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-green)' }}>+₹250</span>
            </div>

            <div className="brutal-card" style={{ padding: '10px 14px', backgroundColor: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h5 style={{ fontSize: '13px', fontWeight: '800' }}>Car Battery Jumpstart</h5>
                <span style={{ fontSize: '10px', color: '#666' }}>Citizen: Anita Rao · ID: BVG-1209</span>
              </div>
              <span style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-green)' }}>+₹300</span>
            </div>

          </div>
        </div>

      </div>

    </div>
  );
}

function PartnerProfile({ user, onNavigate, onLogout }) {
  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
      <h3 className="text-display" style={{ fontSize: '16px', borderBottom: '2.5px solid #000', paddingBottom: '8px' }}>
        OPERATOR PROFILE
      </h3>

      <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#FFFBE0', textAlign: 'center' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: 'var(--color-yellow)', border: '2.5px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontWeight: 'bold', fontSize: '20px' }}>
          🔧
        </div>
        <h4 className="text-display" style={{ fontSize: '16px' }}>{user.businessName}</h4>
        <span style={{ fontSize: '12px', background: '#00A550', color: '#fff', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginTop: '6px', fontWeight: '700' }}>
          VERIFIED PARTNER NODE
        </span>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px' }}>
        <div>
          <span style={{ fontSize: '11px', color: '#666', display: 'block' }}>CONTACT PHONE</span>
          <strong>{user.phone}</strong>
        </div>
        <div>
          <span style={{ fontSize: '11px', color: '#666', display: 'block' }}>EMAIL ADDR</span>
          <strong>{user.email}</strong>
        </div>
        <div>
          <span style={{ fontSize: '11px', color: '#666', display: 'block' }}>BASE SERVICE FEE</span>
          <strong>₹{user.baseRate}</strong>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
        <button onClick={() => onNavigate('KYC')} className="brutal-btn brutal-btn-dark" style={{ fontSize: '13px' }}>
          📄 MANAGE KYC DOCUMENTS
        </button>
        <button onClick={onLogout} className="brutal-btn brutal-btn-red" style={{ fontSize: '13px' }}>
          UNLINK DEVICE / LOGOUT
        </button>
      </div>

    </div>
  );
}

function PartnerRegistration({ user, onRegisterComplete }) {
  const [step, setStep] = useState(1);
  const [businessName, setBusinessName] = useState('NH8 Rapid Repair');
  const [baseRate, setBaseRate] = useState(300);
  const [upiId, setUpiId] = useState('rapidrepair@okaxis');
  const [bankAccount, setBankAccount] = useState('9876543210');
  const [ifscCode, setIfscCode] = useState('UTIB0001234');
  const [locationPhoto, setLocationPhoto] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    if (step < 3) {
      setStep(step + 1);
      playBeep(600, 0.15);
    } else {
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        onRegisterComplete({
          ...user,
          businessName,
          baseRate: parseInt(baseRate),
          upiId,
          bankAccount,
          ifscCode,
          locationPhoto: locationPhoto || 'storefront_preview.jpg',
          isRegistered: true
        });
      }, 1500);
    }
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-yellow)' }}>
      
      <div>
        <h3 className="text-display" style={{ fontSize: '16px' }}>RESPONDER REGISTRATION</h3>
        <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Step {step} of 3</span>
      </div>

      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 className="text-display" style={{ fontSize: '13px' }}>1. BUSINESS META & PAYOUT DETAILS</h4>
          <label style={{ fontSize: '11px', fontWeight: 'bold' }}>BUSINESS / TRADING NAME</label>
          <input 
            type="text" 
            value={businessName} 
            onChange={(e) => setBusinessName(e.target.value)} 
            className="brutal-input" 
          />
          <label style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '8px' }}>BASE SERVICE FARE (INR)</label>
          <input 
            type="number" 
            value={baseRate} 
            onChange={(e) => setBaseRate(e.target.value)} 
            className="brutal-input" 
          />
          <label style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '8px' }}>UPI ID FOR DIRECT PAYOUTS</label>
          <input 
            type="text" 
            value={upiId} 
            onChange={(e) => setUpiId(e.target.value)} 
            className="brutal-input" 
            placeholder="e.g. name@upi"
          />
        </div>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 className="text-display" style={{ fontSize: '13px' }}>2. UPLOAD LOCATION & PREMISES PHOTOS</h4>
          <div className="brutal-card" style={{ borderStyle: 'dashed', padding: '24px', textAlign: 'center', backgroundColor: '#fff' }}>
            {locationPhoto ? (
              <div>
                <span style={{ fontSize: '32px' }}>📸</span>
                <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', color: 'var(--color-green)' }}>LOCATION IMAGE RECORDED</span>
                <button className="brutal-btn" onClick={() => setLocationPhoto(null)} style={{ fontSize: '9px', marginTop: '10px', padding: '4px 8px' }}>
                  RE-TAKE PHOTO
                </button>
              </div>
            ) : (
              <div>
                <Camera size={32} style={{ margin: '0 auto 8px' }} />
                <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block' }}>STOREFRONT / PREMISES PICTURE</span>
                <button className="brutal-btn" onClick={() => setLocationPhoto('storefront_image.jpg')} style={{ fontSize: '10px', marginTop: '10px', padding: '6px 12px' }}>
                  SIMULATE CAMERA TAKE 📸
                </button>
              </div>
            )}
          </div>
          
          <div className="brutal-card" style={{ borderStyle: 'dashed', padding: '20px', textAlign: 'center', backgroundColor: '#fff' }}>
            <FileText size={28} style={{ margin: '0 auto 6px' }} />
            <span style={{ fontSize: '11px', fontWeight: 'bold', display: 'block' }}>TRADE LICENSE / GSTIN CERTIFICATE</span>
            <button className="brutal-btn" style={{ fontSize: '9px', marginTop: '8px', padding: '4px 8px' }}>
              SELECT FILE 📂
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 className="text-display" style={{ fontSize: '13px' }}>3. BIOMETRIC SELFIE & FEE AGREEMENT</h4>
          <div className="brutal-card" style={{ borderStyle: 'dashed', padding: '24px', textAlign: 'center', backgroundColor: '#fff' }}>
            <Camera size={32} style={{ margin: '0 auto 8px' }} />
            <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block' }}>LIVE FACE SCAN CERTIFICATION</span>
            <button className="brutal-btn" style={{ fontSize: '10px', marginTop: '10px', padding: '6px 12px' }}>
              ACTIVATE CAMERA 📸
            </button>
          </div>

          <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#FFEFA6', fontSize: '11.5px', border: '1.5px solid #000' }}>
            <strong>⚠️ PLATFORM BILLING AGREEMENT</strong>
            <p style={{ marginTop: '4px', fontSize: '10.5px', lineHeight: '14px' }}>
              A 10% platform fee is automatically split and routed to the company platform account from all completed bookings.
            </p>
          </div>
        </div>
      )}

      <button onClick={handleNext} disabled={loading} className="brutal-btn brutal-btn-dark" style={{ marginTop: 'auto', fontSize: '13px' }}>
        {loading ? 'PROCESSING ON-BOARDING...' : step === 3 ? 'FINALIZE REGISTRATION ➔' : 'CONTINUE ➔'}
      </button>

    </div>
  );
}

function CustomerCrimeReport({ onBack, onSubmit }) {
  const [crimeType, setCrimeType] = useState('HIGHWAY HARASSMENT');
  const [crimeDetails, setCrimeDetails] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = () => {
    if (!crimeDetails.trim()) {
      alert("Please provide details of the crime/incident.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onSubmit(crimeType, crimeDetails);
    }, 1000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: 'var(--color-yellow)' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderBottom: '2.5px solid #000', backgroundColor: 'var(--color-yellow)' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: '900', cursor: 'pointer' }}>
          ←
        </button>
        <h3 className="text-display" style={{ fontSize: '15px' }}>Report Crime</h3>
      </div>

      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
        <div className="brutal-card" style={{ backgroundColor: '#FFFBE0', padding: '12px', border: '1.5px solid #000' }}>
          <strong>🚨 DIRECT ENFORCEMENT DISPATCH LINE</strong>
          <p style={{ fontSize: '10.5px', marginTop: '4px', lineHeight: '14px', color: '#555' }}>
            Emergency dispatcher routes this alarm immediately to the nearest highway patrol nodes. IPC Section 182 warning applies.
          </p>
        </div>

        <label style={{ fontSize: '11px', fontWeight: 'bold' }}>INCIDENT CATEGORY</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {[
            { id: 'HIGHWAY HARASSMENT', label: 'Harassment 🏍️' },
            { id: 'ROAD RAGE', label: 'Road Rage 🚗' },
            { id: 'THEFT REPORT', label: 'Theft 👜' },
            { id: 'ROAD BLOCK / ACCIDENT', label: 'Accident 💥' }
          ].map(t => {
            const isSel = crimeType === t.id;
            return (
              <button
                key={t.id}
                onClick={() => setCrimeType(t.id)}
                className="brutal-btn"
                style={{
                  fontSize: '11px',
                  padding: '10px',
                  backgroundColor: isSel ? '#000' : '#FFF',
                  color: isSel ? '#FFF' : '#000'
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <label style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '8px' }}>DETAILS & VEHICLE DESCRIPTIONS</label>
        <textarea
          value={crimeDetails}
          onChange={(e) => setCrimeDetails(e.target.value)}
          placeholder="Describe vehicle plates, suspects, physical attributes or highway marker details..."
          className="brutal-input"
          style={{ height: '80px', padding: '10px', fontSize: '12.5px', fontFamily: 'sans-serif' }}
        />

        <button onClick={handleSubmit} disabled={loading} className="brutal-btn brutal-btn-red" style={{ fontSize: '13px', marginTop: '12px' }}>
          {loading ? 'TRANSMITTING BEACON...' : 'TRANSMIT HIGHWAY CRIME REPORT ➔'}
        </button>
      </div>
    </div>
  );
}

function CustomerPoliceComplaint({ onBack, onSubmit }) {
  const [name, setName] = useState('Ramesh Patel');
  const [phone, setPhone] = useState('+91 98450 12345');
  const [email, setEmail] = useState('ramesh.patel@gmail.com');
  const [gender, setGender] = useState('Male');
  const [age, setAge] = useState('34');

  const [state, setState] = useState('Telangana');
  const [district, setDistrict] = useState('Shamshabad');
  const [policeStation, setPoliceStation] = useState('Shamshabad Thana');
  const [pinCode, setPinCode] = useState('501218');
  const [landmarkAddress, setLandmarkAddress] = useState('NH-44 Bypass Exit 4, Shamshabad Rural');
  const [gpsCoordinates, setGpsCoordinates] = useState('Lat: 17.2514, Lng: 78.4325');
  const [gpsLoading, setGpsLoading] = useState(false);

  const [category, setCategory] = useState('Cyber Crime');
  const [placeType, setPlaceType] = useState('Bank / ATM');
  const [incidentDate, setIncidentDate] = useState('24/06/2026 15:30');
  const [description, setDescription] = useState('');
  const [suspectDetails, setSuspectDetails] = useState('');
  const [vehicleNo, setVehicleNo] = useState('');

  const [loading, setLoading] = useState(false);

  const handleAutoGPS = () => {
    setGpsLoading(true);
    setTimeout(() => {
      setGpsLoading(false);
      setGpsCoordinates('Lat: 17.2514, Lng: 78.4325');
      setLandmarkAddress('NH-44 Bypass Exit 4, Shamshabad Rural, Hyderabad, Telangana 501218, India');
    }, 800);
  };

  const handleSubmit = () => {
    if (!description.trim()) {
      alert("Please enter description details of the incident.");
      return;
    }
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      onSubmit({
        name, phone, email, gender, age,
        state, district, policeStation, pinCode, landmarkAddress, gpsCoordinates,
        category, placeType, incidentDate, description, suspectDetails, vehicleNo
      });
    }, 1200);
  };

  const states = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
    'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka',
    'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram',
    'Nagaland', 'Odisha', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu',
    'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
    'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
    'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry'
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: 'var(--color-yellow)', height: '100%' }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderBottom: '2.5px solid #000', backgroundColor: 'var(--color-yellow)' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: '900', cursor: 'pointer' }}>
          ←
        </button>
        <h3 className="text-display" style={{ fontSize: '15px' }}>File Online Complaint</h3>
      </div>

      <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto' }}>
        <div className="brutal-card" style={{ backgroundColor: '#000', color: '#fff', padding: '12px', fontSize: '11px' }}>
          <strong>⚖️ NATIONAL DIGITAL COMPLAINT REGISTRY</strong>
          <p style={{ marginTop: '4px', opacity: 0.9 }}>
            Filing formal grievance reports operating all over India. Information entered is sent to local jurisdictional stations.
          </p>
        </div>

        {/* Section 1: Complainant */}
        <div className="brutal-card" style={{ backgroundColor: '#fff', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #000', paddingBottom: '4px' }}>1. COMPLAINANT IDENTIFICATION</h4>
          
          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>FULL NAME</label>
          <input type="text" value={name} onChange={e => setName(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px' }} />

          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold' }}>PHONE</label>
              <input type="text" value={phone} onChange={e => setPhone(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px', width: '100%' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold' }}>GENDER</label>
              <select value={gender} onChange={e => setGender(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px', width: '100%' }}>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Section 2: Jurisdiction */}
        <div className="brutal-card" style={{ backgroundColor: '#fff', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #000', paddingBottom: '4px' }}>2. INDIAN JURISDICTION LOCATION</h4>

          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>STATE / UNION TERRITORY</label>
          <select value={state} onChange={e => setState(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px' }}>
            {states.map(s => <option key={s}>{s}</option>)}
          </select>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold' }}>DISTRICT</label>
              <input type="text" value={district} onChange={e => setDistrict(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px', width: '100%' }} />
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold' }}>POLICE STATION (THANA)</label>
              <input type="text" value={policeStation} onChange={e => setPoliceStation(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px', width: '100%' }} />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '10.5px', fontFamily: 'monospace', flex: 1, backgroundColor: '#eee', padding: '6px', border: '1px solid #000' }}>
              {gpsCoordinates}
            </span>
            <button onClick={handleAutoGPS} className="brutal-btn" style={{ fontSize: '10px', padding: '6px 10px' }}>
              {gpsLoading ? 'LOCATING...' : 'GPS LOCATE'}
            </button>
          </div>

          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>LANDMARK / DETAILED ADDRESS</label>
          <input type="text" value={landmarkAddress} onChange={e => setLandmarkAddress(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px' }} />

          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>PIN CODE</label>
          <input type="text" value={pinCode} onChange={e => setPinCode(e.target.value)} className="brutal-input" maxLength={6} style={{ padding: '6px', fontSize: '12px' }} />
        </div>

        {/* Section 3: Incident specifics */}
        <div className="brutal-card" style={{ backgroundColor: '#fff', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #000', paddingBottom: '4px' }}>3. INCIDENT PARAMETERS</h4>

          <div style={{ display: 'flex', gap: '8px' }}>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold' }}>CATEGORY</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px', width: '100%' }}>
                <option>Cyber Crime</option>
                <option>Theft / Burglary</option>
                <option>Robbery / Snatching</option>
                <option>Assault / Violence</option>
                <option>Missing Person</option>
                <option>Online Fraud / Scam</option>
                <option>Road Rage / Accident</option>
                <option>Domestic Violence</option>
                <option>Harassment</option>
                <option>Public Nuisance</option>
                <option>Other Grievance</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ fontSize: '10px', fontWeight: 'bold' }}>PLACE TYPE</label>
              <select value={placeType} onChange={e => setPlaceType(e.target.value)} className="brutal-input" style={{ padding: '6px', fontSize: '12px', width: '100%' }}>
                <option>Residence</option>
                <option>Highway / Road</option>
                <option>Public Space / Market</option>
                <option>Office / Workplace</option>
                <option>Bank / ATM</option>
                <option>Hotel / Lodging</option>
                <option>Educational Institution</option>
                <option>Train / Bus Station</option>
                <option>Online / Virtual Space</option>
                <option>Other Location</option>
              </select>
            </div>
          </div>

          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>COMPLAINT DETAILS</label>
          <textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Provide full brief description..." className="brutal-input" style={{ padding: '6px', fontSize: '12px', height: '60px', fontFamily: 'sans-serif' }} />
        </div>

        {/* Section 4: Accused */}
        <div className="brutal-card" style={{ backgroundColor: '#fff', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h4 style={{ fontSize: '12px', fontWeight: 'bold', borderBottom: '1px solid #000', paddingBottom: '4px' }}>4. SUSPECTS (IF KNOWN)</h4>
          
          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>SUSPECT NAME / DETAILS</label>
          <input type="text" value={suspectDetails} onChange={e => setSuspectDetails(e.target.value)} className="brutal-input" placeholder="Physical description or name" style={{ padding: '6px', fontSize: '12px' }} />

          <label style={{ fontSize: '10px', fontWeight: 'bold' }}>ACCUSED VEHICLE NO.</label>
          <input type="text" value={vehicleNo} onChange={e => setVehicleNo(e.target.value.toUpperCase())} className="brutal-input" placeholder="e.g. MH12AB1234" style={{ padding: '6px', fontSize: '12px' }} />
        </div>

        <button onClick={handleSubmit} disabled={loading} className="brutal-btn brutal-btn-red" style={{ fontSize: '13px', marginTop: '8px' }}>
          {loading ? 'TRANSMITTING FORMAL COMPLAINT...' : 'TRANSMIT DIGITAL COMPLAINT ➔'}
        </button>
      </div>
    </div>
  );
}

function PoliceRegistration({ user, onRegisterComplete }) {
  const [step, setStep] = useState(1);
  const [badgeId, setBadgeId] = useState('POL-7712');
  const [stationNode, setStationNode] = useState('NH-44 Patrol Station B');
  const [district, setDistrict] = useState('Shamshabad Sector 1');
  const [officerRank, setOfficerRank] = useState('Sub-Inspector');
  const [selfiePhoto, setSelfiePhoto] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleNext = () => {
    if (step < 2) {
      setStep(step + 1);
      playBeep(600, 0.15);
    } else {
      setLoading(true);
      setTimeout(() => {
        setLoading(false);
        onRegisterComplete({
          ...user,
          badgeId,
          stationNode,
          district,
          officerRank,
          selfieUri: selfiePhoto || 'selfie_preview.jpg',
          isRegistered: true
        });
      }, 1500);
    }
  };

  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: 'var(--color-yellow)' }}>
      
      <div>
        <h3 className="text-display" style={{ fontSize: '15px' }}>OFFICER REGISTRATION</h3>
        <span style={{ fontSize: '12px', fontWeight: 'bold' }}>Step {step} of 2</span>
      </div>

      {step === 1 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 className="text-display" style={{ fontSize: '13px' }}>1. POLICE CREDENTIALS & JURISDICTION</h4>
          
          <label style={{ fontSize: '11px', fontWeight: 'bold' }}>OFFICIAL BADGE ID</label>
          <input 
            type="text" 
            value={badgeId} 
            onChange={(e) => setBadgeId(e.target.value)} 
            className="brutal-input" 
            placeholder="e.g. POL-12345"
          />

          <label style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '8px' }}>POLICE STATION NODE</label>
          <input 
            type="text" 
            value={stationNode} 
            onChange={(e) => setStationNode(e.target.value)} 
            className="brutal-input" 
            placeholder="e.g. NH-44 Node B"
          />

          <label style={{ fontSize: '11px', fontWeight: 'bold', marginTop: '8px' }}>DISTRICT JURISDICTION</label>
          <input 
            type="text" 
            value={district} 
            onChange={(e) => setDistrict(e.target.value)} 
            className="brutal-input" 
            placeholder="e.g. Shamshabad District"
          />
        </div>
      )}

      {step === 2 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h4 className="text-display" style={{ fontSize: '13px' }}>2. BIOMETRIC SELFIE SCAN</h4>
          <div className="brutal-card" style={{ borderStyle: 'dashed', padding: '30px', textAlign: 'center', backgroundColor: '#fff' }}>
            {selfiePhoto ? (
              <div>
                <span style={{ fontSize: '32px' }}>✅</span>
                <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block', color: 'var(--color-green)' }}>BIOMETRIC IDENTITY RECORDED</span>
                <button className="brutal-btn" onClick={() => setSelfiePhoto(null)} style={{ fontSize: '9px', marginTop: '10px', padding: '4px 8px' }}>
                  RE-SCAN FACE
                </button>
              </div>
            ) : (
              <div>
                <Camera size={32} style={{ margin: '0 auto 8px' }} />
                <span style={{ fontSize: '12px', fontWeight: 'bold', display: 'block' }}>FACE SCANNED INTEGRITY CHECK</span>
                <button className="brutal-btn" onClick={() => setSelfiePhoto('officer_selfie.jpg')} style={{ fontSize: '10px', marginTop: '10px', padding: '6px 12px' }}>
                  SIMULATE BIOMETRIC SELFIE SCAN 📸
                </button>
              </div>
            )}
          </div>

          <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#FFEFA6', fontSize: '11.5px', border: '1.5px solid #000' }}>
            <strong>⚠️ COMPLIANCE AUDIT WARNING</strong>
            <p style={{ marginTop: '4px', fontSize: '10.5px', lineHeight: '14px' }}>
              Your terminal actions, dispatcher states, and GPS patrol routing are legally recorded under safety regulations.
            </p>
          </div>
        </div>
      )}

      <button onClick={handleNext} disabled={loading} className="brutal-btn brutal-btn-dark" style={{ marginTop: 'auto', fontSize: '13px' }}>
        {loading ? 'PROCESSING ON-BOARDING...' : step === 2 ? 'AUTHORIZE TERMINAL & ENTER ➔' : 'CONTINUE ➔'}
      </button>

    </div>
  );
}

function PoliceDashboard({ user, activeRequest, onAcceptRequest, onRejectRequest, onNavigate }) {
  const isIncomingCrime = activeRequest && activeRequest.isCrime && activeRequest.status === 'requested';

  return (
    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, backgroundColor: '#FFC700' }}>
      
      {/* Profile Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#FFFBE0', padding: '10px', border: '2px solid #000', boxShadow: '3px 3px 0px #000' }}>
        <div>
          <h3 className="text-display" style={{ fontSize: '14px' }}>Officer {user.name.split(' ')[0]}</h3>
          <span style={{ fontSize: '10px', color: '#666', fontFamily: 'monospace' }}>Badge: {user.badgeId}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <span style={{ fontSize: '10px', background: '#000', color: '#00FF66', padding: '2px 6px', fontFamily: 'monospace', fontWeight: 'bold' }}>TERMINAL: ACTIVE</span>
        </div>
      </div>

      {/* Flashing Crime Beacon Siren Alert */}
      {isIncomingCrime ? (
        <div className="brutal-card pulse-radar" style={{ padding: '16px', backgroundColor: activeRequest.isComplaint ? '#FFFBE0' : '#FFF1F0', color: activeRequest.isComplaint ? '#000' : '#B31B1B', border: activeRequest.isComplaint ? '2.5px solid #000' : '2.5px solid #B31B1B', boxShadow: activeRequest.isComplaint ? '6px 6px 0px #000' : '6px 6px 0px #B31B1B' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
            <span style={{ fontSize: '20px' }}>{activeRequest.isComplaint ? '📜' : '🚨'}</span>
            <h4 className="text-display" style={{ fontSize: '14px', color: activeRequest.isComplaint ? '#000' : '#B31B1B' }}>
              {activeRequest.isComplaint ? 'ONLINE E-COMPLAINT RECEIVED (E-FIR)' : 'HIGHWAY CRIME DISPATCH ALARM'}
            </h4>
          </div>
          <p style={{ fontSize: '12px', lineHeight: '16px', color: activeRequest.isComplaint ? '#000' : '#5A1A1A' }}>
            <strong>Incident category</strong>: {activeRequest.service_type}<br/>
            <strong>Reporter</strong>: {activeRequest.customer_name} ({activeRequest.customer_phone})<br/>
            {activeRequest.isComplaint && activeRequest.complaintDetails ? (
              <>
                <strong>State/District</strong>: {activeRequest.complaintDetails.state} / {activeRequest.complaintDetails.district}<br/>
                <strong>Thana / Place Type</strong>: {activeRequest.complaintDetails.policeStation} / {activeRequest.complaintDetails.placeType}<br/>
              </>
            ) : (
              <>
                <strong>Location</strong>: {activeRequest.details ? `"${activeRequest.details}"` : 'NH-44 exit 4 bypass'}<br/>
              </>
            )}
            <strong>GPS Distance</strong>: 0.8 km
          </p>
          <div style={{ display: 'flex', gap: '10px', marginTop: '14px' }}>
            <button onClick={onAcceptRequest} className="brutal-btn brutal-btn-dark" style={{ flex: 1, fontSize: '11px', backgroundColor: '#000', color: '#FFF' }}>
              {activeRequest.isComplaint ? 'ACCEPT COMPLAINT & REGISTER FIR ➔' : 'ACCEPT CASE & DISPATCH PATROL ➔'}
            </button>
            <button onClick={onRejectRequest} className="brutal-btn" style={{ fontSize: '11px', backgroundColor: '#FFF', border: '1.5px solid #000' }}>
              DECLINE
            </button>
          </div>
        </div>
      ) : (
        <div className="brutal-card" style={{ padding: '20px', textAlign: 'center', backgroundColor: '#FFFBE0' }}>
          <span style={{ fontSize: '28px' }}>🕊️</span>
          <h4 className="text-display" style={{ fontSize: '13px', marginTop: '6px' }}>SECTOR CORRIDOR CALM</h4>
          <p style={{ fontSize: '11px', color: '#666', marginTop: '4px' }}>No active highway crime beacons within jurisdiction.</p>
        </div>
      )}

      {/* Case Logs Grid */}
      <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#FFFBE0' }}>
        <h4 className="text-display" style={{ fontSize: '11.5px', marginBottom: '8px' }}>POLICE TELEMETRY ACTIONS</h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '11px', fontFamily: 'monospace' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #ddd', paddingBottom: '4px' }}>
            <span>🔒 Shamshabad Sector 1</span>
            <span style={{ color: 'var(--color-green)' }}>ONLINE</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #ddd', paddingBottom: '4px' }}>
            <span>📡 Patrol Vehicle 42</span>
            <span>STANDBY</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>👮 Officer Vikram</span>
            <span>ON DUTY</span>
          </div>
        </div>
      </div>

      {/* Code of Conduct */}
      <div className="brutal-card" style={{ padding: '12px', backgroundColor: '#fff' }}>
        <h4 className="text-display" style={{ fontSize: '11px', marginBottom: '6px' }}>INCIDENT AUDIT CODE</h4>
        <ul style={{ paddingLeft: '16px', fontSize: '11px', color: '#444', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <li>Coordinate patrol GPS tracking immediately.</li>
          <li>Log suspect vehicle plate descriptions.</li>
          <li>Mark dispatch resolution logs promptly.</li>
        </ul>
      </div>

    </div>
  );
}

function PoliceActiveJob({ job, progress, onUpdateStatus }) {
  if (!job) {
    return (
      <div style={{ padding: '40px 16px', textAlign: 'center', backgroundColor: '#FFC700', flex: 1 }}>
        <h4 style={{ fontWeight: 'bold' }}>No active cases assigned.</h4>
        <p style={{ fontSize: '12px', color: '#666', marginTop: '6px' }}>Corridor status is nominal.</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '14px', display: 'flex', flexDirection: 'column', gap: '14px', flex: 1, backgroundColor: '#FFC700' }}>
      
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <Navigation size={18} />
        <h3 className="text-display" style={{ fontSize: '14px' }}>PATROL ROUTING TELEMETRY</h3>
      </div>

      {/* SVG map tracking route */}
      <div className="brutal-card" style={{ height: '220px', backgroundColor: '#e5dec9', overflow: 'hidden', position: 'relative' }}>
        <MapSvg progress={progress} status={job.status} isPartner />
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#FFFBE0' }}>
        <h4 className="text-display" style={{ fontSize: '12px', color: '#B31B1B' }}>CASE LOG DETAILS</h4>
        <p style={{ fontSize: '12.5px', marginTop: '6px', lineHeight: '18px' }}>
          <strong>Complaint</strong>: {job.service_type}<br/>
          <strong>Reporter</strong>: {job.customer_name}<br/>
          <strong>Phone</strong>: {job.customer_phone}<br/>
          <strong>Details</strong>: {job.details || 'Bypass sector exit 4 block threat.'}
        </p>
      </div>

      {/* Status updates */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
        {job.status === 'on_the_way' && (
          <button onClick={() => onUpdateStatus('in_progress')} className="brutal-btn brutal-btn-dark" style={{ fontSize: '12.5px' }}>
            ARRIVED ON SCENE (BEGIN INVESTIGATION) ➔
          </button>
        )}
        {job.status === 'in_progress' && (
          <button onClick={() => onUpdateStatus('completed')} className="brutal-btn brutal-btn-red" style={{ fontSize: '12.5px', backgroundColor: 'var(--color-green)' }}>
            SLIDE TO RESOLVE & CLOSE CASE ✓
          </button>
        )}
        {job.status === 'completed' && (
          <div style={{ textAlign: 'center', padding: '12px', backgroundColor: 'var(--color-green-light)', border: 'var(--border-thin)', borderRadius: '4px' }}>
            <span style={{ fontWeight: 'bold', color: 'var(--color-green)', fontSize: '12px' }}>CASE INVESTIGATION LOG RESOLVED</span>
          </div>
        )}
      </div>

    </div>
  );
}

function PoliceProfile({ user, onNavigate, onLogout }) {
  return (
    <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', flex: 1, backgroundColor: '#FFC700' }}>
      <h3 className="text-display" style={{ fontSize: '15px', borderBottom: '2.5px solid #000', paddingBottom: '8px' }}>
        OFFICER TERMINAL PROFILE
      </h3>

      <div className="brutal-card" style={{ padding: '16px', backgroundColor: '#FFFBE0', textAlign: 'center' }}>
        <div style={{ width: '64px', height: '64px', borderRadius: '50%', backgroundColor: '#FFFAF0', border: '2.5px solid #000', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 10px', fontWeight: 'bold', fontSize: '24px' }}>
          👮
        </div>
        <h4 className="text-display" style={{ fontSize: '15px' }}>Officer {user.name}</h4>
        <span style={{ fontSize: '11px', background: '#CC4A00', color: '#fff', padding: '2px 8px', borderRadius: '4px', display: 'inline-block', marginTop: '6px', fontWeight: '700' }}>
          JURISDICTION CONTROL PANEL
        </span>
      </div>

      <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '12.5px' }}>
        <div>
          <span style={{ fontSize: '10.5px', color: '#666', display: 'block' }}>BADGE ID NUMBER</span>
          <strong>{user.badgeId}</strong>
        </div>
        <div>
          <span style={{ fontSize: '10.5px', color: '#666', display: 'block' }}>STATION NODE</span>
          <strong>{user.stationNode || 'NH-44 patrol node B'}</strong>
        </div>
        <div>
          <span style={{ fontSize: '10.5px', color: '#666', display: 'block' }}>OFFICIAL EMAIL ADDR</span>
          <strong>{user.email}</strong>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: 'auto' }}>
        <button onClick={onLogout} className="brutal-btn brutal-btn-red" style={{ fontSize: '13px' }}>
          SHUTDOWN TERMINAL / LOGOUT
        </button>
      </div>

    </div>
  );
}

function PartnerKYC({ onBack }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, backgroundColor: 'var(--color-yellow)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', borderBottom: '2.5px solid #000', backgroundColor: 'var(--color-yellow)' }}>
        <button onClick={onBack} style={{ background: 'none', border: 'none', fontSize: '20px', fontWeight: '900', cursor: 'pointer' }}>
          ←
        </button>
        <h3 className="text-display" style={{ fontSize: '15px' }}>KYC MANAGEMENT</h3>
      </div>

      <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div className="brutal-card" style={{ padding: '14px', backgroundColor: 'var(--color-green-light)' }}>
          <h4 style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--color-green)' }}>ALL DOCUMENTS VERIFIED</h4>
          <p style={{ fontSize: '11px', marginTop: '2px', color: '#555' }}>Your registration is active. No pending verification audits.</p>
        </div>

        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff' }}>
          <h5 style={{ fontWeight: 'bold', fontSize: '12px' }}>GSTIN Certification</h5>
          <span style={{ fontSize: '10.5px', color: '#666' }}>Uploaded: Jun 20, 2026 · Status: Approved</span>
        </div>

        <div className="brutal-card" style={{ padding: '14px', backgroundColor: '#fff' }}>
          <h5 style={{ fontWeight: 'bold', fontSize: '12px' }}>Operator Photo Selfie ID</h5>
          <span style={{ fontSize: '10.5px', color: '#666' }}>Uploaded: Jun 20, 2026 · Status: Approved</span>
        </div>
      </div>
    </div>
  );
}

// ==========================================
// MOCK SVG ROUTE MAP COMPONENT
// ==========================================

function MapSvg({ progress, status, isPartner }) {
  // progress represents percentage 0 to 100
  // Rescuer starts at left/bottom and moves to client at center/top
  const startX = 40;
  const startY = 160;
  const endX = 260;
  const endY = 40;

  const currentX = startX + (progress / 100) * (endX - startX);
  const currentY = startY + (progress / 100) * (endY - startY);

  return (
    <svg width="100%" height="100%" viewBox="0 0 300 200" style={{ display: 'block', backgroundColor: '#e5dec9' }}>
      {/* Highway track */}
      <path d={`M ${startX} ${startY} L ${endX} ${endY}`} stroke="#888" strokeWidth="16" strokeLinecap="round" />
      <path d={`M ${startX} ${startY} L ${endX} ${endY}`} stroke="#fff" strokeWidth="2" strokeDasharray="6,6" />

      {/* Landmarks */}
      <text x="30" y="30" fontSize="10" fontFamily="sans-serif" fontWeight="bold" fill="#777">🌲 FOREST CORRIDOR</text>
      <text x="180" y="180" fontSize="10" fontFamily="sans-serif" fontWeight="bold" fill="#777">🏬 TOLL PLAZA KM 38</text>

      {/* Destination marker (Citizen) */}
      <circle cx={endX} cy={endY} r="8" fill="var(--color-crimson)" stroke="#000" strokeWidth="2" />
      <text x={endX - 10} y={endY - 14} fontSize="12" fontWeight="bold" fill="#000">🙋 CLIENT</text>

      {/* Dispatch vehicle marker */}
      {status !== 'pending' && status !== 'requested' && (
        <>
          <circle cx={currentX} cy={currentY} r="10" fill={isPartner ? 'var(--color-green)' : 'var(--color-yellow)'} stroke="#000" strokeWidth="2.5" />
          <text x={currentX - 12} y={currentY - 16} fontSize="12" fontWeight="bold" fill="#000">
            {isPartner ? '🚒 YOU' : '🔧 RESCUE'}
          </text>
        </>
      )}
    </svg>
  );
}
