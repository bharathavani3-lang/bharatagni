import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  LayoutDashboard, Wrench, Utensils, BedDouble, Fuel, Pill,
  ShieldCheck, Phone, Navigation, Bot, User, Wallet,
  LogOut, MapPin, Camera, Image as ImageIcon, Send,
  Menu, X, CheckCircle, AlertTriangle, ArrowUpRight, RefreshCw
} from 'lucide-react';
import {
  supabase,
  fetchRegisteredPartners,
  fetchOnlinePartnerCount,
  reverseGeocode,
} from './supabaseClient';
import { openRazorpayCheckout } from './razorpay';
import {
  checkRegionRestriction,
  getLastCachedRegion,
  saveOfflineCache,
  loadOfflineCache,
  queueOfflineRequest,
  getOfflineQueueCount,
  flushOfflineQueue,
} from './regionAndOffline';
import './App.css';
import brandLogo from './assets/logo.jpg';
import garageIcon3d from './assets/garage_icon.png';
import restaurantIcon3d from './assets/restaurant_icon.png';
import hotelIcon3d from './assets/hotel_icon.png';
import hospitalIcon3d from './assets/hospital_icon.png';
import fuelIcon3d from './assets/fuel_icon.png';
import pharmacyIcon3d from './assets/pharmacy_icon.png';
import securityIcon3d from './assets/security_icon.png';
import helplineIcon3d from './assets/helpline_icon.png';

const RAZORPAY_ME_URL = 'https://razorpay.me/@prathapaneniroopchandu';

const NATIONAL_HELPLINES = [
  { id: 'h-112', name: 'Unified Emergency Response', phone: '112', desc: 'All-India 24/7 emergency dispatch' },
  { id: 'h-108', name: 'National Ambulance Service', phone: '108', desc: 'Medical & trauma ambulance' },
  { id: 'h-102', name: 'Pregnancy & Child Ambulance', phone: '102', desc: 'Maternal & neonatal transport' },
  { id: 'h-1033', name: 'NHAI Highway Helpline', phone: '1033', desc: 'National Highway breakdown & aid' },
  { id: 'h-104', name: 'Health Information Helpline', phone: '104', desc: '24/7 medical advice' },
  { id: 'h-1091', name: 'Women Helpline', phone: '1091', desc: 'Emergency assistance for women' },
];

const SERVICE_CATEGORIES = [
  { key: 'garage', title: 'Garage & Tow', desc: 'Breakdown repair, tyres & towing', img: garageIcon3d, types: ['garage', 'garage_mechanic', 'towing', 'roadside_assistance'], screen: 'Garage' },
  { key: 'hospital', title: 'Mobile Hospital', desc: 'Trauma & ambulance units', img: hospitalIcon3d, comingSoon: true, screen: 'Hospital' },
  { key: 'food', title: 'Restaurants', desc: 'Highway eateries & dining', img: restaurantIcon3d, types: ['restaurant'], screen: 'Food' },
  { key: 'stay', title: 'Stay & Rest', desc: 'Safe highway accommodation', img: hotelIcon3d, types: ['accommodation', 'hotel'], screen: 'Stay' },
  { key: 'fuel', title: 'Fuel & EV', desc: 'Fuel pumps & EV charging', img: fuelIcon3d, types: ['fuel'], dirType: 'fuel' },
  { key: 'pharmacy', title: 'Pharmacy', desc: 'Medicines & first aid', img: pharmacyIcon3d, types: ['pharmacy'], dirType: 'pharmacy' },
  { key: 'security', title: 'Safety Shield', desc: 'Verified highway safety support', img: securityIcon3d, types: ['security'], dirType: 'security' },
  { key: 'helpline', title: 'Helplines', desc: '24/7 national directory', img: helplineIcon3d, dirType: 'helplines' },
];

const SAFETY_GUIDES = {
  overheating: '1. Pull over safely to the highway shoulder and turn on hazard lights.\n2. Switch off the engine immediately.\n3. Do NOT open the radiator cap while hot.\n4. Wait at least 20 minutes before checking coolant.\n5. Request a mechanic from Garage & Tow.',
  fuel: 'Open Fuel & EV from the sidebar to locate registered fuel stations or EV hubs near you.',
  'first aid': 'For any medical emergency, dial 108 or 112 immediately.\n1. Ensure the scene is safe from traffic.\n2. Do not move an injured person unless in immediate danger.\n3. Apply firm pressure with a clean cloth to active bleeding.\n4. Keep the person warm and calm until help arrives.',
  food: 'Open Restaurants from the sidebar to find registered highway eateries near you.',
  battery: '1. Switch off lights, AC, and accessories.\n2. Check battery terminals for loose or corroded clamps.\n3. Jump-start with cables if a donor vehicle is available.\n4. Or request a mechanic from Garage & Tow.',
  tyre: '1. Pull completely off the road onto flat solid ground.\n2. Turn on hazard lights and place a warning triangle behind your vehicle.\n3. Engage the handbrake and chock the opposite wheel.\n4. Fit the spare tyre, or book a mechanic in Garage & Tow.',
};

const QUICK_PROMPTS = [
  { label: 'Car overheating', text: 'My car is overheating on the highway' },
  { label: 'Fuel stations', text: 'Where is the nearest fuel station?' },
  { label: 'First aid', text: 'First aid for road accident injuries' },
  { label: 'Food nearby', text: 'How do I find restaurants?' },
  { label: 'Battery dead', text: 'My car battery is dead' },
  { label: 'Flat tyre', text: 'I have a flat tyre on the highway' },
];

function getSafetyReply(query) {
  const msg = String(query || '').toLowerCase();
  if (msg.includes('help') || msg.includes('accident') || msg.includes('sos')) {
    return 'If this is an emergency, dial 112 or 108 immediately, or click Emergency SOS on your Dashboard to broadcast your live location.';
  }
  if (msg.includes('overheat') || msg.includes('coolant') || msg.includes('engine')) return SAFETY_GUIDES.overheating;
  if (msg.includes('first aid') || msg.includes('bleed') || msg.includes('injur')) return SAFETY_GUIDES['first aid'];
  if (msg.includes('battery') || msg.includes('jump')) return SAFETY_GUIDES.battery;
  if (msg.includes('tyre') || msg.includes('tire') || msg.includes('puncture')) return SAFETY_GUIDES.tyre;
  if (msg.includes('fuel') || msg.includes('petrol') || msg.includes('ev')) return SAFETY_GUIDES.fuel;
  if (msg.includes('food') || msg.includes('restaurant') || msg.includes('dhaba')) return SAFETY_GUIDES.food;
  return 'Ask about overheating, flat tyres, dead batteries, or first aid — or browse available providers from the sidebar. For urgent emergencies, dial 112.';
}

function buildUserObject(authUser, row) {
  const profile = row?.profile && typeof row.profile === 'object' ? row.profile : {};
  const meta = authUser?.user_metadata || {};
  const role = row?.current_role || meta.role || 'customer';
  const partnerType = profile.partner_type || profile.partnerType || meta.partnerType || null;
  return {
    uid: authUser.id,
    email: authUser.email || '',
    name: profile.name || profile.ownerName || meta.name || authUser.email?.split('@')[0] || 'User',
    phone: row?.phone || profile.mobileNumber || meta.phone || '',
    role,
    partnerType,
    businessName: profile.businessName || '',
    fullAddress: profile.fullAddress || '',
    pinCode: profile.pinCode || '',
    baseRate: Number(profile.baseRate || profile.price || 0),
    upiId: profile.upiId || '',
    bankAccount: profile.bankAccount || '',
    ifscCode: profile.ifscCode || '',
    locationPhoto: profile.locationPhoto || null,
    latitude: profile.latitude ?? null,
    longitude: profile.longitude ?? null,
    isRegistered: Boolean(profile.isRegistered || profile.businessName),
    verificationStatus: row?.id_verification?.status || 'Pending',
    createdAt: row?.created_at || authUser.created_at || null,
    rawProfile: profile,
  };
}

export default function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);

  const [coords, setCoords] = useState(null);
  const [address, setAddress] = useState('Locating…');
  const [locStatus, setLocStatus] = useState('idle');

  const [onlineCount, setOnlineCount] = useState(0);
  const [partners, setPartners] = useState([]);
  const [partnersLoading, setPartnersLoading] = useState(false);
  const [partnersError, setPartnersError] = useState('');
  const [services, setServices] = useState([]);
  const [payments, setPayments] = useState([]);
  const [partnerOnline, setPartnerOnline] = useState(true);
  const [toast, setToast] = useState(null);
  const [payBusyId, setPayBusyId] = useState(null);

  const [screen, setScreen] = useState('Dashboard');
  const [dirType, setDirType] = useState('helplines');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [publicPage, setPublicPage] = useState('home'); // 'home' | 'auth'
  const [authInitialMode, setAuthInitialMode] = useState('login'); // 'login' | 'signup'
  const [authInitialRole, setAuthInitialRole] = useState('customer'); // 'customer' | 'partner'
  const [regionBlocked, setRegionBlocked] = useState(() => Boolean(getLastCachedRegion()?.restricted));
  const [checkingRegion, setCheckingRegion] = useState(false);
  const [isOffline, setIsOffline] = useState(typeof navigator !== 'undefined' ? !navigator.onLine : false);
  const [queuedCount, setQueuedCount] = useState(() => getOfflineQueueCount());

  const openAuth = (mode = 'login', role = 'customer') => {
    setAuthInitialMode(mode);
    setAuthInitialRole(role);
    setPublicPage('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const notify = (title, body) => {
    setToast({ title, body });
    setTimeout(() => setToast(null), 5000);
  };

  const fetchUserProfile = useCallback(async (authUser) => {
    if (!authUser) {
      setUser(null);
      return null;
    }
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      const built = buildUserObject(authUser, null);
      setUser(built);
      return built;
    }

    if (!data) {
      const meta = authUser.user_metadata || {};
      const newRow = {
        id: authUser.id,
        phone: meta.phone || '',
        current_role: meta.role || 'customer',
        id_verification: { status: 'Pending' },
        profile: {
          name: meta.name || authUser.email?.split('@')[0] || 'User',
          email: authUser.email || '',
          partnerType: meta.partnerType || null,
          isRegistered: false,
        },
        rating: 0,
        total_ratings: 0,
        earnings: 0,
      };
      await supabase.from('users').upsert(newRow);
      const built = buildUserObject(authUser, newRow);
      setUser(built);
      return built;
    }

    const built = buildUserObject(authUser, data);
    setUser(built);
    saveOfflineCache('user_profile', built);
    return built;
  }, []);

  const enterOfflineWeb = (details = {}) => {
    const cached = loadOfflineCache('user_profile')?.data;
    const role = details.role || cached?.role || 'customer';
    const offlineUser = {
      uid: cached?.uid || `offline_${Date.now()}`,
      email: (details.email || cached?.email || '').trim(),
      name: (details.name || cached?.name || 'Traveler').trim(),
      phone: (details.phone || cached?.phone || '').trim(),
      role,
      partnerType: cached?.partnerType || null,
      businessName: cached?.businessName || '',
      fullAddress: cached?.fullAddress || '',
      pinCode: cached?.pinCode || '',
      baseRate: cached?.baseRate || 0,
      isRegistered: role === 'partner' ? Boolean(cached?.isRegistered || cached?.businessName) : true,
      verificationStatus: cached?.verificationStatus || 'Pending',
      isOfflineMode: true,
      createdAt: cached?.createdAt || new Date().toISOString(),
    };
    setUser(offlineUser);
    setSession({ user: { id: offlineUser.uid, email: offlineUser.email }, offline: true });
    saveOfflineCache('user_profile', offlineUser);
    setPublicPage('home');
    notify('Offline Mode', 'Using saved local mode. Emergency calling (112 / 108) & SMS SOS work offline.');
  };

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) await fetchUserProfile(data.session.user);
      setAuthLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (_event, nextSession) => {
      setSession(nextSession);
      if (nextSession?.user) await fetchUserProfile(nextSession.user);
      else {
        setUser(null);
        setScreen('Dashboard');
      }
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchUserProfile]);

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setLocStatus('error');
      setAddress('Location unavailable in this browser');
      return;
    }
    setCheckingRegion(true);
    setAddress('Detecting location…');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextCoords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setCoords(nextCoords);
        setLocStatus('granted');
        saveOfflineCache('last_coords', nextCoords);
        const region = await checkRegionRestriction(nextCoords.latitude, nextCoords.longitude);
        setRegionBlocked(Boolean(region?.restricted));
        setCheckingRegion(false);
        const label = await reverseGeocode(nextCoords.latitude, nextCoords.longitude);
        setAddress(label);
        saveOfflineCache('last_address', label);
      },
      (err) => {
        setCheckingRegion(false);
        setLocStatus(err.code === 1 ? 'denied' : 'error');
        const cachedAddr = loadOfflineCache('last_address')?.data;
        setAddress(cachedAddr || (err.code === 1 ? 'Location permission denied' : 'Location unavailable'));
        const cachedRegion = getLastCachedRegion();
        if (cachedRegion) setRegionBlocked(Boolean(cachedRegion.restricted));
      },
      { enableHighAccuracy: true, timeout: 12000 }
    );
  }, []);

  // Online / offline listeners + auto-sync queued offline requests
  useEffect(() => {
    const cachedCoords = loadOfflineCache('last_coords')?.data;
    const cachedAddr = loadOfflineCache('last_address')?.data;
    if (cachedCoords) setCoords(cachedCoords);
    if (cachedAddr) setAddress(cachedAddr);

    const onOnline = async () => {
      setIsOffline(false);
      const synced = await flushOfflineQueue();
      setQueuedCount(getOfflineQueueCount());
      if (synced > 0) notify('Synced', `${synced} offline request${synced === 1 ? '' : 's'} submitted.`);
    };
    const onOffline = () => setIsOffline(true);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshData = useCallback(async () => {
    const count = await fetchOnlinePartnerCount();
    setOnlineCount(count);
    if (!user?.uid) return;

    try {
      if (user.role === 'partner') {
        const [{ data: pending }, { data: myJobs }, { data: payData }] = await Promise.all([
          supabase.from('services').select('*').eq('status', 'requested').order('created_at', { ascending: false }),
          supabase.from('services').select('*').eq('partner_id', user.uid).order('created_at', { ascending: false }),
          supabase.from('payments').select('*').eq('partner_id', user.uid).order('created_at', { ascending: false }),
        ]);
        const unique = Array.from(new Map([...(myJobs || []), ...(pending || [])].map((j) => [j.id, j])).values());
        setServices(unique);
        setPayments(payData || []);
      } else {
        const [{ data: myReqs }, { data: myPays }] = await Promise.all([
          supabase.from('services').select('*').eq('customer_id', user.uid).order('created_at', { ascending: false }),
          supabase.from('payments').select('*').eq('customer_id', user.uid).order('created_at', { ascending: false }),
        ]);
        setServices(myReqs || []);
        setPayments(myPays || []);
        saveOfflineCache(`services_${user.uid}`, myReqs || []);
        saveOfflineCache(`payments_${user.uid}`, myPays || []);
      }
    } catch (e) {
      const cachedSvc = loadOfflineCache(`services_${user.uid}`)?.data;
      const cachedPay = loadOfflineCache(`payments_${user.uid}`)?.data;
      if (Array.isArray(cachedSvc)) setServices(cachedSvc);
      if (Array.isArray(cachedPay)) setPayments(cachedPay);
      console.warn('Refresh offline fallback:', e?.message);
    }
  }, [user?.uid, user?.role]);

  useEffect(() => {
    requestLocation();
    refreshData();
  }, [requestLocation, refreshData]);

  useEffect(() => {
    if (!user?.uid) return;
    const channel = supabase
      .channel(`web-live-${user.uid}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'services' }, () => refreshData())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'partner_locations' }, async () => {
        setOnlineCount(await fetchOnlinePartnerCount());
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.uid, refreshData]);

  const loadPartners = useCallback(async (types) => {
    setPartnersLoading(true);
    setPartnersError('');
    try {
      setPartners(await fetchRegisteredPartners(types));
    } catch (e) {
      setPartners([]);
      setPartnersError(e.message || 'Unable to load providers.');
    } finally {
      setPartnersLoading(false);
    }
  }, []);

  const openCategory = (cat) => {
    setSidebarOpen(false);
    if (cat.dirType) {
      setDirType(cat.dirType);
      setScreen('Directory');
      if (cat.dirType !== 'helplines') loadPartners(cat.types);
    } else if (cat.screen) {
      setScreen(cat.screen);
      if (cat.types) loadPartners(cat.types);
    }
  };

  const navigate = (nextScreen) => {
    setScreen(nextScreen);
    setSidebarOpen(false);
  };

  const handleBook = async (partner, serviceType) => {
    if (!user?.uid) return;
    const isGarage = serviceType === 'garage';
    const payload = {
      customer_id: user.uid,
      partner_id: partner?.uid || null,
      service_type: serviceType,
      status: 'requested',
      latitude: coords?.latitude ?? null,
      longitude: coords?.longitude ?? null,
      customer_profile: {
        name: user.name,
        phone: user.phone,
        email: user.email,
        partner_name: partner?.name || 'Roadside Garage & Towing Request',
        estimated_cost: partner?.baseRate || 0,
      },
      priority: 'normal',
    };
    if (isOffline || user?.isOfflineMode) {
      queueOfflineRequest(payload);
      setQueuedCount(getOfflineQueueCount());
      notify('Booked Offline', `${isGarage ? 'Garage request' : 'Request'} saved locally and will auto-sync once you are back online.`);
      return;
    }
    try {
      const { error } = await supabase.from('services').insert(payload);
      if (error) throw error;
      notify('Request Sent', `Your request was sent to ${partner?.name || 'registered providers'}.`);
      await refreshData();
      setScreen('Requests');
    } catch {
      queueOfflineRequest(payload);
      setQueuedCount(getOfflineQueueCount());
      notify('Booked Offline', 'Network issue — request queued locally to auto-sync once connected.');
    }
  };

  const handleCancelJob = async (jobId) => {
    try {
      const { error } = await supabase.from('services').update({ status: 'cancelled' }).eq('id', jobId);
      if (error) throw error;
      notify('Cancelled', 'Your request has been cancelled.');
      refreshData();
    } catch (e) {
      notify('Error', e.message || 'Could not cancel request.');
    }
  };

  const handlePay = async ({ id, amountINR, description, partnerId = null, serviceType = 'service' }) => {
    const num = Number(amountINR);
    if (!Number.isFinite(num) || num < 1) {
      notify('Invalid Amount', 'Minimum payment is ₹1.');
      return;
    }
    setPayBusyId(id || 'pay');
    await openRazorpayCheckout({
      amountINR: num,
      receipt: `ba_${Date.now()}`,
      description: description || 'BharatAgni Service Payment',
      prefill: { name: user?.name || '', email: user?.email || '', phone: user?.phone || '' },
      notes: { user_id: user?.uid || '', partner_id: partnerId || '', service_type: serviceType },
      onSuccess: async (verified) => {
        try {
          if (user?.uid) {
            await supabase.from('payments').insert({
              customer_id: user.uid,
              partner_id: partnerId,
              amount: verified.amountINR,
              currency: verified.currency || 'INR',
              razorpay_payment_id: verified.payment_id,
              razorpay_order_id: verified.order_id,
              method: 'razorpay',
              status: 'paid',
              paid_at: new Date().toISOString(),
            });
          }
          if (id && id.length > 10 && !id.startsWith('p-')) {
            await supabase.from('services').update({ status: 'paid' }).eq('id', id);
          }
          refreshData();
        } catch {}
        setPayBusyId(null);
        notify('Payment Confirmed', `₹${verified.amountINR} paid. ID: ${verified.payment_id}`);
      },
      onError: (msg) => { setPayBusyId(null); notify('Payment Failed', msg); },
      onDismiss: () => { setPayBusyId(null); notify('Cancelled', 'Payment window closed.'); },
    });
  };

  const handleSOS = async () => {
    if (!user?.uid) return;
    if (!coords) {
      requestLocation();
      notify('Location Required', 'Please enable location access first, or dial 112 directly.');
      return;
    }
    const payload = {
      customer_id: user.uid,
      service_type: 'sos_emergency',
      status: 'requested',
      latitude: coords.latitude,
      longitude: coords.longitude,
      customer_profile: { name: user.name, phone: user.phone, email: user.email },
      priority: 'critical',
    };
    if (isOffline) {
      queueOfflineRequest(payload);
      setQueuedCount(getOfflineQueueCount());
      const body = `EMERGENCY SOS via BharatAgni! GPS: https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;
      notify('Offline SOS Queued', 'Saved to auto-sync. Opening SMS to 112…');
      window.location.href = `sms:112?body=${encodeURIComponent(body)}`;
      return;
    }
    try {
      const { error } = await supabase.from('services').insert(payload);
      if (error) throw error;
      notify('SOS Sent', 'Emergency alert broadcasted with your live location.');
      await refreshData();
      setScreen('Requests');
    } catch {
      queueOfflineRequest(payload);
      setQueuedCount(getOfflineQueueCount());
      notify('Offline SOS Queued', 'Network issue — SOS queued. Please dial 112 for immediate help.');
    }
  };

  const handleToggleOnline = async () => {
    if (!user?.uid) return;
    const next = !partnerOnline;
    setPartnerOnline(next);
    try {
      await supabase.from('partner_locations').upsert({
        id: user.uid,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        is_online: next,
        updated_at: new Date().toISOString(),
      });
      setOnlineCount(await fetchOnlinePartnerCount());
    } catch {}
  };

  const handleAcceptJob = async (job) => {
    try {
      const { error } = await supabase.from('services').update({ status: 'accepted', partner_id: user.uid }).eq('id', job.id);
      if (error) throw error;
      notify('Accepted', `Request #${String(job.id).slice(0, 8).toUpperCase()} accepted.`);
      refreshData();
    } catch (e) {
      notify('Error', e.message || 'Could not accept request.');
    }
  };

  const handleCompleteJob = async (job) => {
    try {
      const { error } = await supabase.from('services').update({ status: 'completed' }).eq('id', job.id);
      if (error) throw error;
      notify('Completed', `Request #${String(job.id).slice(0, 8).toUpperCase()} marked completed.`);
      refreshData();
    } catch (e) {
      notify('Error', e.message || 'Could not update request.');
    }
  };

  const handleSignOut = async () => {
    try { await supabase.auth.signOut(); } catch {}
    try { localStorage.removeItem('ba_offline_user_profile'); } catch {}
    setUser(null);
    setSession(null);
    setServices([]);
    setPayments([]);
    setPartners([]);
    setScreen('Dashboard');
  };

  if (authLoading) {
    return (
      <div className="auth-page" style={{ alignItems: 'center', justifyContent: 'center' }}>
        <img src={brandLogo} alt="BharatAgni" style={{ height: '76px', mixBlendMode: 'multiply', marginBottom: '12px' }} />
        <p style={{ fontSize: '14px', color: 'var(--text-muted)' }}>Loading…</p>
      </div>
    );
  }

  // Block service completely for locations inside Andhra Pradesh
  if (regionBlocked) {
    return (
      <div className="auth-page">
        <div className="auth-solo-wrap">
          <img src={brandLogo} alt="BharatAgni" className="auth-logo-img" />
          <div className="w-card auth-card" style={{ textAlign: 'center' }}>
            <span className="w-badge w-badge-red" style={{ marginBottom: '14px' }}>Region unavailable</span>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '21px', fontWeight: '800', marginBottom: '8px' }}>
              This service is not available in this state
            </h1>
            <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '20px' }}>
              BharatAgni services are currently not operating in Andhra Pradesh.
            </p>
            <button type="button" className="w-btn w-btn-primary" style={{ width: '100%' }} disabled={checkingRegion} onClick={requestLocation}>
              {checkingRegion ? 'Checking location…' : 'Re-check location'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!session || !user) {
    return (
      <>
        {isOffline && (
          <div style={{
            padding: '10px 18px',
            background: '#FFF7ED',
            borderBottom: '1px solid #FDBA74',
            color: '#9A3412',
            fontSize: '13px',
            fontWeight: '600',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            position: 'sticky',
            top: 0,
            zIndex: 60,
          }}>
            <span>Offline mode — showing saved content. Emergency calling (112 / 108) still works.</span>
            <a href="tel:112" className="w-btn w-btn-danger w-btn-sm">Dial 112</a>
          </div>
        )}
        {publicPage === 'auth' ? (
          <AuthView
            initialMode={authInitialMode}
            initialRole={authInitialRole}
            onBack={() => setPublicPage('home')}
            onAuthSuccess={async (authUser) => {
              await fetchUserProfile(authUser);
              setPublicPage('home');
            }}
            onOfflineContinue={enterOfflineWeb}
            notify={notify}
          />
        ) : (
          <LandingPage
            onlineCount={onlineCount}
            onOpenAuth={openAuth}
          />
        )}
        {toast && <Toast toast={toast} />}
      </>
    );
  }

  const screenTitles = {
    Dashboard: user.role === 'partner' ? 'Partner Dashboard' : 'Dashboard',
    Services: 'Services',
    Garage: 'Garage & Tow',
    Food: 'Restaurants',
    Stay: 'Stay & Rest',
    Hospital: 'Mobile Hospital',
    Directory: dirType === 'helplines' ? 'Emergency Helplines' : dirType.toUpperCase(),
    Requests: 'My Requests',
    Earnings: 'Earnings',
    Assistant: 'Safety Assistant',
    Profile: 'Account Settings',
    PartnerRegister: 'Partner Registration',
  };

  const activeCategory = SERVICE_CATEGORIES.find(
    (c) => (c.screen && c.screen === screen) || (screen === 'Directory' && c.dirType === dirType)
  );

  return (
    <div className="web-shell">
      {sidebarOpen && <div className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} />}

      {/* Left Sidebar Navigation (Modern SaaS Web UI) */}
      <aside className={`web-sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <img src={brandLogo} alt="BharatAgni" />
        </div>

        <nav className="sidebar-nav">
          <NavItem icon={<LayoutDashboard size={17} />} label="Dashboard" active={screen === 'Dashboard'} onClick={() => navigate('Dashboard')} />

          {user.role === 'partner' ? (
            <>
              <NavItem icon={<Wallet size={17} />} label="Earnings" active={screen === 'Earnings'} onClick={() => navigate('Earnings')} />
              <NavItem icon={<User size={17} />} label="Account" active={screen === 'Profile'} onClick={() => navigate('Profile')} />
            </>
          ) : (
            <>
              <NavItem icon={<Wrench size={17} />} label="Services" active={['Services', 'Garage', 'Food', 'Stay', 'Hospital'].includes(screen) || (screen === 'Directory' && dirType !== 'helplines')} onClick={() => navigate('Services')} />
              <NavItem icon={<Navigation size={17} />} label="My Requests" active={screen === 'Requests'} onClick={() => navigate('Requests')} />
              <NavItem icon={<Phone size={17} />} label="Helplines" active={screen === 'Directory' && dirType === 'helplines'} onClick={() => openCategory(SERVICE_CATEGORIES[7])} />
              <NavItem icon={<Bot size={17} />} label="Safety Assistant" active={screen === 'Assistant'} onClick={() => navigate('Assistant')} />
              <NavItem icon={<User size={17} />} label="Account" active={screen === 'Profile'} onClick={() => navigate('Profile')} />
            </>
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="sidebar-avatar">{(user.name || 'U').charAt(0).toUpperCase()}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: '13px', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user.businessName || user.name}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {user.role === 'partner' ? 'Service Partner' : 'Customer'}
              </div>
            </div>
          </div>
          <button className="w-btn w-btn-sm" onClick={handleSignOut} style={{ width: '100%' }}>
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Web Content */}
      <div className="web-main">
        <header className="web-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <button className="mobile-menu-btn" onClick={() => setSidebarOpen(true)} aria-label="Menu">
              <Menu size={18} />
            </button>
            <img src={brandLogo} alt="BharatAgni" className="mobile-topbar-logo" />
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(16px, 2vw, 20px)', fontWeight: '700', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {screenTitles[screen] || 'BharatAgni'}
            </h1>
          </div>

          <button className="w-btn w-btn-ghost w-btn-sm" onClick={requestLocation} title={address} style={{ maxWidth: '280px' }}>
            <MapPin size={15} color={locStatus === 'granted' ? '#059669' : '#64748B'} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {coords ? address : 'Enable location'}
            </span>
          </button>
        </header>

        <main className="web-content">
          {isOffline && (
            <div style={{
              padding: '10px 16px',
              borderRadius: '10px',
              background: '#FFF7ED',
              border: '1px solid #FDBA74',
              color: '#9A3412',
              fontSize: '13px',
              fontWeight: '600',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '10px',
              flexWrap: 'wrap',
            }}>
              <span>Offline mode — showing saved data. Emergency calling (112 / 108) still works.{queuedCount > 0 ? ` ${queuedCount} queued to sync.` : ''}</span>
              <a href="tel:112" className="w-btn w-btn-danger w-btn-sm">Dial 112</a>
            </div>
          )}
          {user.role === 'partner' && !user.isRegistered ? (
            <PartnerOnboardingView
              user={user}
              coords={coords}
              onRequestLocation={requestLocation}
              onComplete={async () => {
                await fetchUserProfile(session.user);
                await refreshData();
                setScreen('Dashboard');
                notify('Registration Complete', 'Your business profile is now live.');
              }}
              notify={notify}
            />
          ) : user.role === 'partner' ? (
            <>
              {screen === 'Dashboard' && (
                <PartnerDashboardWeb
                  user={user}
                  online={partnerOnline}
                  onToggleOnline={handleToggleOnline}
                  services={services}
                  payments={payments}
                  onAccept={handleAcceptJob}
                  onComplete={handleCompleteJob}
                  onRefresh={refreshData}
                />
              )}
              {screen === 'Earnings' && <EarningsWeb payments={payments} />}
              {screen === 'Profile' && (
                <ProfileWeb
                  user={user}
                  coords={coords}
                  address={address}
                  locStatus={locStatus}
                  requestCount={services.length}
                  onRequestLocation={requestLocation}
                  onSignOut={handleSignOut}
                />
              )}
            </>
          ) : (
            <>
              {screen === 'Dashboard' && (
                <CustomerDashboardWeb
                  user={user}
                  onlineCount={onlineCount}
                  services={services}
                  payments={payments}
                  onSOS={handleSOS}
                  onNavigate={navigate}
                />
              )}
              {screen === 'Services' && (
                <ServicesCatalogWeb onOpenCategory={openCategory} />
              )}
              {(screen === 'Garage' || screen === 'Food' || screen === 'Stay') && (
                <ProviderGridWeb
                  title={screenTitles[screen]}
                  items={partners}
                  loading={partnersLoading}
                  error={partnersError}
                  payBusyId={payBusyId}
                  onRetry={() => loadPartners(activeCategory?.types || [])}
                  onBook={(p) => handleBook(p, activeCategory?.key || 'service')}
                  onPay={(p) => handlePay({
                    id: `p-${p.uid}`,
                    amountINR: p.baseRate,
                    description: `${p.name} - ${screenTitles[screen]}`,
                    partnerId: p.uid,
                    serviceType: activeCategory?.key || 'service',
                  })}
                />
              )}
              {screen === 'Hospital' && <MobileHospitalWeb />}
              {screen === 'Directory' && dirType === 'helplines' && <HelplinesWeb />}
              {screen === 'Directory' && dirType !== 'helplines' && (
                <ProviderGridWeb
                  title={screenTitles.Directory}
                  items={partners}
                  loading={partnersLoading}
                  error={partnersError}
                  payBusyId={payBusyId}
                  onRetry={() => loadPartners([dirType])}
                  onBook={(p) => handleBook(p, dirType)}
                  onPay={(p) => handlePay({
                    id: `p-${p.uid}`,
                    amountINR: p.baseRate,
                    description: `${p.name} - ${dirType}`,
                    partnerId: p.uid,
                    serviceType: dirType,
                  })}
                />
              )}
              {screen === 'Requests' && (
                <RequestsWeb
                  services={services}
                  payBusyId={payBusyId}
                  onRefresh={refreshData}
                  onCancel={handleCancelJob}
                  onPay={(job) => handlePay({
                    id: job.id,
                    amountINR: Number(job.customer_profile?.estimated_cost || 0),
                    description: `BharatAgni - ${String(job.service_type || 'service').toUpperCase()}`,
                    partnerId: job.partner_id || null,
                    serviceType: job.service_type || 'service',
                  })}
                />
              )}
              {screen === 'Assistant' && <AssistantWeb />}
              {screen === 'Profile' && (
                <ProfileWeb
                  user={user}
                  coords={coords}
                  address={address}
                  locStatus={locStatus}
                  requestCount={services.length}
                  onRequestLocation={requestLocation}
                  onSignOut={handleSignOut}
                  onSwitchToPartner={() => navigate('PartnerRegister')}
                />
              )}
              {screen === 'PartnerRegister' && (
                <PartnerOnboardingView
                  user={user}
                  coords={coords}
                  onRequestLocation={requestLocation}
                  onBack={() => navigate('Profile')}
                  onComplete={async () => {
                    await fetchUserProfile(session.user);
                    await refreshData();
                    setScreen('Dashboard');
                    notify('Upgraded', 'Your account is now registered as a Partner.');
                  }}
                  notify={notify}
                />
              )}
            </>
          )}
        </main>

        <footer className="web-footer">© 2026 BharatAgni. All rights reserved.</footer>
      </div>

      {toast && <Toast toast={toast} />}
    </div>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button type="button" className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>
      {icon}
      <span>{label}</span>
    </button>
  );
}

function Toast({ toast }) {
  return (
    <div className="web-toast">
      <div style={{ fontSize: '13px', fontWeight: '700', marginBottom: '2px' }}>{toast.title}</div>
      <div style={{ fontSize: '12.5px', opacity: 0.85 }}>{toast.body}</div>
    </div>
  );
}

/* ── Public Home Website (No Login Form Slapped on Front) ── */
function LandingPage({ onlineCount, onOpenAuth }) {
  return (
    <div className="site-page">
      {/* Clean Public Navbar */}
      <header className="site-nav">
        <div className="site-nav-inner">
          <button type="button" className="site-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <img src={brandLogo} alt="BharatAgni" />
          </button>

          <nav className="site-nav-links">
            <a href="#services">Services</a>
            <a href="#how-it-works">How it works</a>
            <a href="#partners">Partners</a>
            <a href="#emergency">Emergency</a>
          </nav>

          <div className="site-nav-actions">
            <button type="button" className="w-btn w-btn-ghost w-btn-sm" onClick={() => onOpenAuth('login', 'customer')}>
              Sign in
            </button>
            <button type="button" className="w-btn w-btn-accent w-btn-sm" onClick={() => onOpenAuth('signup', 'customer')}>
              Get started
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="site-hero">
        <div className="site-hero-inner">
          <div>
            <span className="w-badge w-badge-green" style={{ marginBottom: '16px' }}>
              ● {onlineCount > 0 ? `${onlineCount} providers online across India` : '24/7 highway assistance across India'}
            </span>
            <h1 className="site-hero-title">
              Highway safety &amp; roadside help, <span>anywhere in India.</span>
            </h1>
            <p className="site-hero-sub">
              One platform connecting motorists with verified garages, towing, safe highway stays, restaurants, fuel hubs, pharmacies, and instant emergency support.
            </p>
            <div className="site-hero-ctas">
              <button type="button" className="w-btn w-btn-accent" style={{ padding: '13px 24px', fontSize: '15px' }} onClick={() => onOpenAuth('signup', 'customer')}>
                Book a Service
              </button>
              <a href="#how-it-works" className="w-btn" style={{ padding: '13px 22px', fontSize: '15px' }}>
                Learn more
              </a>
            </div>
          </div>

          <div className="site-hero-panel">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '16px' }}>24/7 Road Safety Support</strong>
              <span className="w-badge w-badge-green">Active</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '12px', background: 'var(--bg-page)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <ShieldCheck size={20} color="#059669" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: '700', fontSize: '14px' }}>Verified Network</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>Every listed garage, stay, and service provider is registered directly on BharatAgni.</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '12px', background: 'var(--bg-page)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <MapPin size={20} color="#EA580C" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: '700', fontSize: '14px' }}>Live GPS Dispatch</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>Accurate location sharing helps responders reach you faster on any highway.</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start', padding: '12px', background: 'var(--bg-page)', borderRadius: '12px', border: '1px solid var(--border-subtle)' }}>
                <Phone size={20} color="#DC2626" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <div style={{ fontWeight: '700', fontSize: '14px' }}>Direct Emergency Line</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-secondary)' }}>Instant access to India’s national toll-free helpline numbers without signing in.</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="site-section">
        <div className="site-section-head">
          <h2>Everything you need on the road</h2>
          <p>Browse roadside assistance, essential stops, and emergency support built for Indian highways.</p>
        </div>
        <div className="services-grid-web">
          {SERVICE_CATEGORIES.map((c) => (
            <button key={c.key} type="button" className="w-card w-card-interactive service-web-card" onClick={() => {
              if (c.dirType === 'helplines') {
                document.getElementById('emergency')?.scrollIntoView({ behavior: 'smooth' });
              } else {
                onOpenAuth('signup', 'customer');
              }
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
                <div className="w-icon-3d">
                  <img src={c.img} alt={c.title} />
                </div>
                {c.comingSoon ? (
                  <span className="w-badge w-badge-saffron">Coming soon</span>
                ) : (
                  <ArrowUpRight size={16} color="#94A3B8" />
                )}
              </div>
              <div>
                <div style={{ fontSize: '15px', fontWeight: '700', color: 'var(--text-primary)' }}>{c.title}</div>
                <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '3px' }}>{c.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="site-section-alt">
        <div className="site-section">
          <div className="site-section-head">
            <h2>How BharatAgni works</h2>
            <p>Get help fast in three straightforward steps.</p>
          </div>
          <div className="steps-grid">
            <div className="w-card step-card">
              <div className="step-num">1</div>
              <h3 style={{ fontSize: '17px', fontWeight: '700' }}>Share your location</h3>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Allow GPS access so nearby garages, stays, and emergency responders know exactly where you are.</p>
            </div>
            <div className="w-card step-card">
              <div className="step-num">2</div>
              <h3 style={{ fontSize: '17px', fontWeight: '700' }}>Choose a verified provider</h3>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Compare registered providers with transparent pricing and send a live service request instantly.</p>
            </div>
            <div className="w-card step-card">
              <div className="step-num">3</div>
              <h3 style={{ fontSize: '17px', fontWeight: '700' }}>Track &amp; pay securely</h3>
              <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Monitor request status in real time and pay safely online via UPI, cards, or netbanking.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Partner CTA */}
      <section id="partners" className="site-section">
        <div className="partner-cta-band">
          <div style={{ maxWidth: '580px' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(22px, 3vw, 32px)', fontWeight: '800', marginBottom: '8px' }}>
              Grow your business with BharatAgni
            </h2>
            <p style={{ fontSize: '15px', color: 'rgba(255,255,255,0.82)' }}>
              Own a garage, towing service, restaurant, hotel, fuel station, or pharmacy? Register to receive real customer requests directly.
            </p>
          </div>
          <button type="button" className="w-btn w-btn-accent" style={{ padding: '13px 24px', fontSize: '15px' }} onClick={() => onOpenAuth('signup', 'partner')}>
            Register your business
          </button>
        </div>
      </section>

      {/* Emergency Helplines */}
      <section id="emergency" className="site-section-alt">
        <div className="site-section">
          <div className="site-section-head">
            <h2>24/7 National Emergency Helplines</h2>
            <p>Immediate toll-free numbers across India. No sign-in required.</p>
          </div>
          <div className="helpline-strip">
            {NATIONAL_HELPLINES.map((h) => (
              <div key={h.id} className="w-card" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                <div>
                  <div style={{ fontWeight: '700', fontSize: '14.5px' }}>{h.name}</div>
                  <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{h.desc}</div>
                </div>
                <a href={`tel:${h.phone}`} className="w-btn w-btn-primary w-btn-sm">
                  <Phone size={13} /> {h.phone}
                </a>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Minimal Footer with Play Store–Required Legal Links */}
      <footer className="site-footer">
        <div className="site-footer-inner" style={{ flexWrap: 'wrap', gap: '14px' }}>
          <img src={brandLogo} alt="BharatAgni" style={{ height: '32px', mixBlendMode: 'multiply' }} />
          <div style={{ display: 'flex', gap: '18px', fontSize: '13px', flexWrap: 'wrap', alignItems: 'center' }}>
            <a href="./privacy.html" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: '600' }}>Privacy Policy</a>
            <a href="./terms.html" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: '600' }}>Terms &amp; Conditions</a>
            <a href="./delete-account.html" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: '600' }}>Delete Account</a>
            <a href="mailto:bharathavani3@gmail.com" style={{ color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: '600' }}>bharathavani3@gmail.com</a>
            <span style={{ color: 'var(--text-muted)' }}>© 2026 BharatAgni. All rights reserved.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ── Pure, Distraction-Free Auth Page (NO Service Tiles) ── */
function AuthView({ initialMode = 'login', initialRole = 'customer', onBack, onAuthSuccess, onOfflineContinue, notify }) {
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErr('');
    if (!email.trim() || !password) {
      setErr('Please enter your email and password.');
      return;
    }
    if (mode === 'signup' && (!name.trim() || !phone.trim())) {
      setErr('Please enter your full name and phone number.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { name: name.trim(), phone: phone.trim(), role } },
        });
        if (error) throw error;
        if (data.user) {
          await supabase.from('users').upsert({
            id: data.user.id,
            phone: phone.trim(),
            current_role: role,
            id_verification: { status: 'Pending' },
            profile: { name: name.trim(), email: email.trim(), isRegistered: false },
            rating: 0,
            total_ratings: 0,
            earnings: 0,
          });
        }
        if (data.session?.user) await onAuthSuccess(data.session.user);
        else {
          notify('Account Created', 'Please verify your email link to sign in.');
          setMode('login');
        }
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        if (data.user) await onAuthSuccess(data.user);
      }
    } catch (e2) {
      const msg = String(e2?.message || '').toLowerCase();
      if (msg.includes('failed to fetch') || msg.includes('network') || msg.includes('timeout')) {
        onOfflineContinue?.({ name, phone, email, role });
        return;
      }
      setErr(e2.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-solo-wrap">
        <button type="button" onClick={onBack} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 0 }}>
          <img src={brandLogo} alt="BharatAgni" className="auth-logo-img" />
        </button>

        <form onSubmit={handleSubmit} className="w-card auth-card">
          <div className="auth-tabs">
            <button type="button" className={`auth-tab ${mode === 'login' ? 'active' : ''}`} onClick={() => { setMode('login'); setErr(''); }}>
              Sign in
            </button>
            <button type="button" className={`auth-tab ${mode === 'signup' ? 'active' : ''}`} onClick={() => { setMode('signup'); setErr(''); }}>
              Create account
            </button>
          </div>

          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: '800', marginBottom: '4px' }}>
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '20px' }}>
            {mode === 'login' ? 'Sign in to access your BharatAgni account.' : 'Register as a customer or service partner.'}
          </p>

          {mode === 'signup' && (
            <>
              <label className="w-label">Account type</label>
              <div className="role-toggle">
                <button type="button" className={`w-btn w-btn-sm ${role === 'customer' ? 'w-btn-primary' : ''}`} onClick={() => setRole('customer')}>
                  Customer
                </button>
                <button type="button" className={`w-btn w-btn-sm ${role === 'partner' ? 'w-btn-primary' : ''}`} onClick={() => setRole('partner')}>
                  Partner
                </button>
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label className="w-label">Full name</label>
                <input className="w-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Enter your full name" />
              </div>
              <div style={{ marginBottom: '12px' }}>
                <label className="w-label">Phone number</label>
                <input className="w-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
              </div>
            </>
          )}

          <div style={{ marginBottom: '12px' }}>
            <label className="w-label">Email address</label>
            <input className="w-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </div>
          <div style={{ marginBottom: '16px' }}>
            <label className="w-label">Password</label>
            <input className="w-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
          </div>

          {err && (
            <div style={{ padding: '10px 12px', borderRadius: '8px', background: 'var(--brand-red-soft)', color: 'var(--brand-red)', fontSize: '13px', fontWeight: '500', marginBottom: '14px' }}>
              {err}
            </div>
          )}

          <button type="submit" disabled={busy} className="w-btn w-btn-accent" style={{ width: '100%', padding: '12px' }}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}
          </button>

          <button
            type="button"
            className="w-btn"
            style={{ width: '100%', marginTop: '10px', padding: '10px', borderColor: '#FDBA74', background: '#FFF7ED', color: '#9A3412' }}
            onClick={() => onOfflineContinue?.({ name, phone, email, role })}
          >
            Continue offline (No internet mode)
          </button>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '12px', lineHeight: '1.5' }}>
            By continuing, you agree to our{' '}
            <a href="./terms.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand-saffron)', fontWeight: '600', textDecoration: 'none' }}>Terms &amp; Conditions</a>
            {' '}and{' '}
            <a href="./privacy.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand-saffron)', fontWeight: '600', textDecoration: 'none' }}>Privacy Policy</a>.
          </p>
        </form>

        <button type="button" className="w-btn w-btn-ghost w-btn-sm" onClick={onBack}>
          ← Back to home
        </button>
      </div>
    </div>
  );
}

/* ── Customer Dashboard (Overview Only — No Duplicate Service Grid) ── */
function CustomerDashboardWeb({ user, onlineCount, services, payments, onSOS, onNavigate }) {
  const activeCount = services.filter((s) => ['requested', 'accepted', 'in_progress'].includes(s.status)).length;
  const totalPaid = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const recent = services.slice(0, 4);

  return (
    <>
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(20px, 2.5vw, 24px)', fontWeight: '800' }}>
          Welcome back, {user.name}
        </h2>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '2px' }}>
          Overview of your active requests and emergency support.
        </p>
      </div>

      <div className="sos-banner">
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(255,255,255,0.18)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <AlertTriangle size={24} />
          </div>
          <div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: '800' }}>Emergency Assistance</div>
            <div style={{ fontSize: '13px', opacity: 0.92 }}>Share your live GPS location or call 112 immediately.</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <a href="tel:112" className="w-btn" style={{ background: 'rgba(255,255,255,0.18)', borderColor: 'rgba(255,255,255,0.35)', color: '#FFFFFF' }}>
            <Phone size={15} /> Dial 112
          </a>
          <button className="w-btn" onClick={onSOS} style={{ background: '#FFFFFF', color: '#DC2626', borderColor: '#FFFFFF' }}>
            Trigger SOS
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="w-card kpi-card">
          <span className="kpi-label">Active Requests</span>
          <span className="kpi-value">{activeCount}</span>
        </div>
        <div className="w-card kpi-card">
          <span className="kpi-label">Partners Online</span>
          <span className="kpi-value">{onlineCount}</span>
        </div>
        <div className="w-card kpi-card">
          <span className="kpi-label">Total Spent</span>
          <span className="kpi-value">₹{totalPaid.toLocaleString('en-IN')}</span>
        </div>
      </div>

      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: '700' }}>Recent Activity</h3>
          <button className="w-btn w-btn-accent w-btn-sm" onClick={() => onNavigate('Services')}>
            Browse services
          </button>
        </div>
        {recent.length === 0 ? (
          <div className="w-card" style={{ padding: '40px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '14px' }}>
            No requests yet. Open Services to request roadside help or travel support.
          </div>
        ) : (
          <div className="w-card" style={{ overflow: 'hidden' }}>
            {recent.map((job, idx) => (
              <div key={job.id} style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}>
                <div>
                  <div style={{ fontWeight: '600', fontSize: '14px', textTransform: 'capitalize' }}>{String(job.service_type || 'service').replace(/_/g, ' ')}</div>
                  <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{job.created_at ? new Date(job.created_at).toLocaleString('en-IN') : ''}</div>
                </div>
                <span className="w-badge w-badge-saffron">{String(job.status || '').toUpperCase()}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

/* ── Dedicated Services Tab (Single Place for All 8 Services) ── */
function ServicesCatalogWeb({ onOpenCategory }) {
  return (
    <div className="services-grid-web">
      {SERVICE_CATEGORIES.map((c) => (
        <button key={c.key} type="button" className="w-card w-card-interactive service-web-card" onClick={() => onOpenCategory(c)}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
            <div className="w-icon-3d">
              <img src={c.img} alt={c.title} />
            </div>
            {c.comingSoon ? (
              <span className="w-badge w-badge-saffron">Coming soon</span>
            ) : (
              <ArrowUpRight size={16} color="#94A3B8" />
            )}
          </div>
          <div>
            <div style={{ fontSize: '14.5px', fontWeight: '700', color: 'var(--text-primary)' }}>{c.title}</div>
            <div style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{c.desc}</div>
          </div>
        </button>
      ))}
    </div>
  );
}

/* ── Providers Grid ──────────────────────────── */
function ProviderGridWeb({ title, items, loading, error, payBusyId, onRetry, onBook, onPay }) {
  if (loading) {
    return <div className="w-card" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>Finding nearby providers…</div>;
  }
  if (error) {
    return (
      <div className="w-card" style={{ padding: '36px', textAlign: 'center' }}>
        <p style={{ color: 'var(--brand-red)', fontWeight: '600', marginBottom: '14px' }}>{error}</p>
        <button className="w-btn w-btn-primary" onClick={onRetry}>Retry</button>
      </div>
    );
  }
  if (items.length === 0) {
    const isGarage = String(title || '').toLowerCase().includes('garage');
    return (
      <div className="w-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: '700', marginBottom: '6px' }}>
          {isGarage ? 'Book Roadside Garage Anytime' : `No ${title} Providers Yet`}
        </h3>
        <p style={{ fontSize: '13.5px', color: 'var(--text-muted)', marginBottom: '18px' }}>
          {isGarage
            ? 'No registered garages loaded yet (or you are offline). You can still book a roadside garage request — it queues to auto-sync when online.'
            : 'Providers who register under this category will appear here automatically.'}
        </p>
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
          {isGarage && (
            <button className="w-btn w-btn-accent" onClick={() => onBook(null)}>
              Book garage service
            </button>
          )}
          <button className="w-btn" onClick={onRetry}><RefreshCw size={14} /> Refresh</button>
        </div>
      </div>
    );
  }
  return (
    <div className="providers-grid">
      {items.map((p) => (
        <div key={p.uid} className="w-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
            <div>
              <h3 style={{ fontSize: '16px', fontWeight: '700' }}>{p.name}</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginTop: '2px' }}>{p.meta}</p>
              {p.phone && <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '4px' }}>{p.phone}</p>}
            </div>
            {p.baseRate > 0 && <span className="w-badge w-badge-green">₹{p.baseRate}</span>}
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: 'auto' }}>
            <button className="w-btn w-btn-primary w-btn-sm" onClick={() => onBook(p)}>Request service</button>
            {onPay && p.baseRate >= 1 && (
              <button className="w-btn w-btn-accent w-btn-sm" disabled={payBusyId === `p-${p.uid}`} onClick={() => onPay(p)}>
                {payBusyId === `p-${p.uid}` ? 'Opening…' : `Pay ₹${p.baseRate}`}
              </button>
            )}
            {p.phone && (
              <a href={`tel:${p.phone}`} className="w-btn w-btn-sm"><Phone size={13} /> Call</a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

function MobileHospitalWeb() {
  return (
    <div className="w-card" style={{ padding: '48px 24px', textAlign: 'center', maxWidth: '560px', margin: '0 auto' }}>
      <div className="w-icon-3d w-icon-3d-lg" style={{ margin: '0 auto 18px' }}>
        <img src={hospitalIcon3d} alt="Mobile Hospital" />
      </div>
      <span className="w-badge w-badge-saffron" style={{ marginBottom: '12px' }}>Coming Soon</span>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: '800', marginBottom: '8px' }}>Mobile Hospital Network</h2>
      <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginBottom: '22px' }}>
        ICU trauma ambulances and mobile medical units are launching soon. For immediate emergencies, dial national services directly.
      </p>
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
        <a href="tel:102" className="w-btn w-btn-danger">Dial 102</a>
        <a href="tel:108" className="w-btn w-btn-primary">Dial 108</a>
        <a href="tel:112" className="w-btn">Dial 112</a>
      </div>
    </div>
  );
}

function HelplinesWeb() {
  return (
    <div className="providers-grid">
      {NATIONAL_HELPLINES.map((h) => (
        <div key={h.id} className="w-card" style={{ padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '700' }}>{h.name}</h3>
            <p style={{ fontSize: '12.5px', color: 'var(--text-muted)', marginTop: '2px' }}>{h.desc}</p>
          </div>
          <a href={`tel:${h.phone}`} className="w-btn w-btn-primary w-btn-sm">
            <Phone size={13} /> {h.phone}
          </a>
        </div>
      ))}
    </div>
  );
}

function RequestsWeb({ services, payBusyId, onRefresh, onCancel, onPay }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>{services.length} total request{services.length === 1 ? '' : 's'}</p>
        <button className="w-btn w-btn-sm" onClick={onRefresh}><RefreshCw size={13} /> Refresh</button>
      </div>
      {services.length === 0 ? (
        <div className="w-card" style={{ padding: '48px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No service requests yet.
        </div>
      ) : (
        <div className="providers-grid">
          {services.map((job) => {
            const est = Number(job.customer_profile?.estimated_cost || 0);
            const badgeCls = job.status === 'completed' || job.status === 'paid' ? 'w-badge-green' : job.status === 'cancelled' ? 'w-badge-red' : 'w-badge-saffron';
            return (
              <div key={job.id} className="w-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <strong style={{ fontSize: '14.5px', textTransform: 'capitalize' }}>{String(job.service_type || 'service').replace(/_/g, ' ')}</strong>
                  <span className={`w-badge ${badgeCls}`}>{String(job.status || '').toUpperCase()}</span>
                </div>
                <div style={{ fontSize: '12.5px', color: 'var(--text-muted)' }}>
                  #{String(job.id).slice(0, 8).toUpperCase()} · {job.created_at ? new Date(job.created_at).toLocaleString('en-IN') : ''}
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {job.latitude && job.longitude && (
                    <a href={`https://maps.google.com/?q=${job.latitude},${job.longitude}`} target="_blank" rel="noreferrer" className="w-btn w-btn-sm">
                      <Navigation size={13} /> View map
                    </a>
                  )}
                  {est >= 1 && job.status === 'accepted' && (
                    <button className="w-btn w-btn-accent w-btn-sm" disabled={payBusyId === job.id} onClick={() => onPay(job)}>
                      {payBusyId === job.id ? 'Opening…' : `Pay ₹${est}`}
                    </button>
                  )}
                  {job.status === 'requested' && (
                    <button className="w-btn w-btn-sm" style={{ color: 'var(--brand-red)' }} onClick={() => onCancel(job.id)}>Cancel</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AssistantWeb() {
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Ask for roadside safety guidance (overheating, flat tyre, dead battery, first aid). For urgent emergencies, dial 112.' },
  ]);
  const [input, setInput] = useState('');

  const send = (text) => {
    const q = text.trim();
    if (!q) return;
    setMessages((prev) => [...prev, { from: 'user', text: q }, { from: 'bot', text: getSafetyReply(q) }]);
    setInput('');
  };

  return (
    <div className="w-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '760px', width: '100%' }}>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {QUICK_PROMPTS.map((q) => (
          <button key={q.label} className="w-btn w-btn-sm" onClick={() => send(q.text)}>{q.label}</button>
        ))}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minHeight: '260px', maxHeight: '420px', overflowY: 'auto', padding: '4px 0' }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start',
            maxWidth: '82%',
            padding: '11px 14px',
            borderRadius: '12px',
            fontSize: '13.5px',
            whiteSpace: 'pre-line',
            background: m.from === 'user' ? 'var(--brand-navy)' : 'var(--bg-subtle)',
            color: m.from === 'user' ? '#FFFFFF' : 'var(--text-primary)',
          }}>
            {m.text}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); send(input); }} style={{ display: 'flex', gap: '8px' }}>
        <input className="w-input" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask a roadside safety question…" />
        <button type="submit" className="w-btn w-btn-primary"><Send size={15} /></button>
      </form>
    </div>
  );
}

/* ── Partner Views ───────────────────────────── */
function PartnerOnboardingView({ user, coords, onRequestLocation, onBack, onComplete, notify }) {
  const [partnerType, setPartnerType] = useState(user.partnerType || 'garage');
  const [businessName, setBusinessName] = useState(user.businessName || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [fullAddress, setFullAddress] = useState(user.fullAddress || '');
  const [pinCode, setPinCode] = useState(user.pinCode || '');
  const [baseRate, setBaseRate] = useState(user.baseRate ? String(user.baseRate) : '');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [bankAccount, setBankAccount] = useState(user.bankAccount || '');
  const [ifscCode, setIfscCode] = useState(user.ifscCode || '');
  const [photoPreview, setPhotoPreview] = useState(user.locationPhoto || null);
  const [saving, setSaving] = useState(false);

  const cameraRef = useRef(null);
  const galleryRef = useRef(null);

  const handlePhotoFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!businessName.trim() || !phone.trim() || !fullAddress.trim()) {
      notify('Missing Details', 'Enter business name, phone number, and address.');
      return;
    }
    setSaving(true);
    try {
      const updatedProfile = {
        ...user.rawProfile,
        partner_type: partnerType,
        partnerType,
        businessName: businessName.trim(),
        ownerName: user.name,
        mobileNumber: phone.trim(),
        fullAddress: fullAddress.trim(),
        pinCode: pinCode.trim(),
        baseRate: Number(baseRate) || 0,
        price: Number(baseRate) || 0,
        upiId: upiId.trim(),
        bankAccount: bankAccount.trim(),
        ifscCode: ifscCode.trim(),
        locationPhoto: photoPreview || null,
        latitude: coords?.latitude ?? null,
        longitude: coords?.longitude ?? null,
        isRegistered: true,
      };
      const { error } = await supabase
        .from('users')
        .update({ current_role: 'partner', phone: phone.trim(), profile: updatedProfile })
        .eq('id', user.uid);
      if (error) throw error;
      onComplete();
    } catch (e2) {
      notify('Error', e2.message || 'Could not save registration.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-card" style={{ padding: 'clamp(20px, 3vw, 28px)', maxWidth: '720px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: '800' }}>Register your business</h2>
        <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', marginTop: '2px' }}>Complete your details, location, and payout information to start receiving requests.</p>
      </div>
      <div className="two-col-form">
        <div>
          <label className="w-label">Service category</label>
          <select className="w-input" value={partnerType} onChange={(e) => setPartnerType(e.target.value)}>
            <option value="garage">Garage / Mechanic & Towing</option>
            <option value="restaurant">Restaurant / Highway Dhaba</option>
            <option value="accommodation">Stay & Accommodation</option>
            <option value="fuel">Fuel & EV Station</option>
            <option value="pharmacy">Pharmacy / Medical Store</option>
            <option value="security">Safety & Security Partner</option>
          </select>
        </div>
        <div>
          <label className="w-label">Business name *</label>
          <input className="w-input" value={businessName} onChange={(e) => setBusinessName(e.target.value)} placeholder="Your business name" />
        </div>
        <div>
          <label className="w-label">Mobile number *</label>
          <input className="w-input" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 XXXXX XXXXX" />
        </div>
        <div>
          <label className="w-label">Base rate (₹)</label>
          <input className="w-input" type="number" min="0" value={baseRate} onChange={(e) => setBaseRate(e.target.value)} placeholder="e.g. 300" />
        </div>
        <div>
          <label className="w-label">Full address *</label>
          <input className="w-input" value={fullAddress} onChange={(e) => setFullAddress(e.target.value)} placeholder="Street, landmark, city" />
        </div>
        <div>
          <label className="w-label">PIN code</label>
          <input className="w-input" value={pinCode} onChange={(e) => setPinCode(e.target.value)} placeholder="6-digit PIN" />
        </div>
        <div>
          <label className="w-label">UPI ID</label>
          <input className="w-input" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@upi" />
        </div>
        <div>
          <label className="w-label">IFSC code</label>
          <input className="w-input" value={ifscCode} onChange={(e) => setIfscCode(e.target.value)} placeholder="Bank IFSC" />
        </div>
      </div>
      <div>
        <label className="w-label">Bank account number</label>
        <input className="w-input" value={bankAccount} onChange={(e) => setBankAccount(e.target.value)} placeholder="Account number" />
      </div>
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button type="button" className="w-btn" onClick={onRequestLocation}>
          <MapPin size={15} /> {coords ? `Location saved (${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)})` : 'Capture GPS location'}
        </button>
        <input ref={cameraRef} type="file" accept="image/*" capture="environment" style={{ display: 'none' }} onChange={handlePhotoFile} />
        <input ref={galleryRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoFile} />
        <button type="button" className="w-btn" onClick={() => cameraRef.current?.click()}><Camera size={15} /> Camera</button>
        <button type="button" className="w-btn" onClick={() => galleryRef.current?.click()}><ImageIcon size={15} /> Upload photo</button>
      </div>
      {photoPreview && (
        <img src={photoPreview} alt="Business location" style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', borderRadius: '12px', border: '1px solid var(--border-subtle)' }} />
      )}
      <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
        {onBack && <button type="button" className="w-btn" onClick={onBack}>Cancel</button>}
        <button type="submit" disabled={saving} className="w-btn w-btn-accent">{saving ? 'Saving…' : 'Complete registration'}</button>
      </div>
    </form>
  );
}

function PartnerDashboardWeb({ user, online, onToggleOnline, services, payments, onAccept, onComplete, onRefresh }) {
  const openRequests = services.filter((j) => j.status === 'requested');
  const myActive = services.filter((j) => j.partner_id === user.uid && j.status === 'accepted');
  const completedCount = services.filter((j) => j.partner_id === user.uid && j.status === 'completed').length;
  const revenue = payments.filter((p) => ['completed', 'paid'].includes(String(p.status || '').toLowerCase())).reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: '800' }}>{user.businessName || user.name}</h2>
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)' }}>Manage incoming service requests and availability.</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button className="w-btn w-btn-sm" onClick={onRefresh}><RefreshCw size={13} /> Refresh</button>
          <button className={`w-btn w-btn-sm ${online ? 'w-btn-primary' : ''}`} onClick={onToggleOnline}>
            {online ? 'Online' : 'Offline'}
          </button>
        </div>
      </div>

      <div className="kpi-grid">
        <div className="w-card kpi-card"><span className="kpi-label">Open Requests</span><span className="kpi-value">{openRequests.length}</span></div>
        <div className="w-card kpi-card"><span className="kpi-label">Completed</span><span className="kpi-value">{completedCount}</span></div>
        <div className="w-card kpi-card"><span className="kpi-label">Revenue</span><span className="kpi-value">₹{revenue.toLocaleString('en-IN')}</span></div>
      </div>

      {myActive.length > 0 && (
        <section>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: '700', marginBottom: '12px' }}>Active Jobs</h3>
          <div className="providers-grid">
            {myActive.map((job) => (
              <div key={job.id} className="w-card" style={{ padding: '18px 20px', borderColor: 'var(--brand-green)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong style={{ textTransform: 'capitalize' }}>{String(job.service_type || '').replace(/_/g, ' ')}</strong>
                  <span className="w-badge w-badge-green">Active</span>
                </div>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                  {job.customer_profile?.name || 'Customer'} {job.customer_profile?.phone ? `· ${job.customer_profile.phone}` : ''}
                </p>
                <button className="w-btn w-btn-primary w-btn-sm" onClick={() => onComplete(job)}>
                  <CheckCircle size={14} /> Mark completed
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: '700', marginBottom: '12px' }}>Incoming Requests</h3>
        {openRequests.length === 0 ? (
          <div className="w-card" style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>No open requests right now.</div>
        ) : (
          <div className="providers-grid">
            {openRequests.map((job) => (
              <div key={job.id} className="w-card" style={{ padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ textTransform: 'capitalize' }}>{String(job.service_type || 'service').replace(/_/g, ' ')}</strong>
                  <span className={`w-badge ${job.priority === 'critical' ? 'w-badge-red' : 'w-badge-slate'}`}>{job.priority || 'normal'}</span>
                </div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  {job.customer_profile?.name || 'Customer'} {job.customer_profile?.phone ? `· ${job.customer_profile.phone}` : ''}
                </div>
                <button className="w-btn w-btn-accent w-btn-sm" onClick={() => onAccept(job)} style={{ alignSelf: 'flex-start' }}>Accept request</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

function EarningsWeb({ payments }) {
  const total = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      <div className="w-card kpi-card" style={{ maxWidth: '340px' }}>
        <span className="kpi-label">Total Payouts</span>
        <span className="kpi-value">₹{total.toLocaleString('en-IN')}</span>
      </div>
      {payments.length === 0 ? (
        <div className="w-card" style={{ padding: '44px 24px', textAlign: 'center', color: 'var(--text-muted)' }}>No payouts yet.</div>
      ) : (
        <div className="w-card" style={{ overflow: 'hidden' }}>
          {payments.map((p, idx) => (
            <div key={p.id} style={{ padding: '14px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)' }}>
              <div>
                <div style={{ fontWeight: '700', fontSize: '14px' }}>₹{Number(p.amount || 0).toLocaleString('en-IN')}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{p.created_at ? new Date(p.created_at).toLocaleDateString('en-IN') : ''}</div>
              </div>
              <span className="w-badge w-badge-green">{String(p.status || 'pending').toUpperCase()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ProfileWeb({ user, coords, address, locStatus, requestCount, onRequestLocation, onSignOut, onSwitchToPartner }) {
  return (
    <div className="w-card" style={{ padding: 'clamp(20px, 3vw, 28px)', maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <div className="sidebar-avatar" style={{ width: '52px', height: '52px', fontSize: '20px' }}>{(user.name || 'U').charAt(0).toUpperCase()}</div>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', fontWeight: '800' }}>{user.businessName || user.name}</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>{user.email}</p>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px', display: 'grid', gap: '10px', fontSize: '13.5px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Phone</span><strong>{user.phone || '—'}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Account Type</span><strong style={{ textTransform: 'capitalize' }}>{user.role === 'partner' ? 'Service Partner' : 'Customer'}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Verification</span><span className="w-badge w-badge-slate">{user.verificationStatus}</span></div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Requests / Jobs</span><strong>{requestCount}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-muted)' }}>Member Since</span><strong>{user.createdAt ? new Date(user.createdAt).toLocaleDateString('en-IN') : '—'}</strong></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '16px' }}><span style={{ color: 'var(--text-muted)' }}>Location</span><strong style={{ textAlign: 'right' }}>{locStatus === 'granted' && coords ? `${coords.latitude.toFixed(4)}, ${coords.longitude.toFixed(4)}` : address}</strong></div>
      </div>

      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', paddingTop: '8px', borderTop: '1px solid var(--border-subtle)' }}>
        <button className="w-btn w-btn-sm" onClick={onRequestLocation}><MapPin size={14} /> Update location</button>
        <a href={RAZORPAY_ME_URL} target="_blank" rel="noopener noreferrer" className="w-btn w-btn-sm">Make a payment</a>
        {onSwitchToPartner && user.role !== 'partner' && (
          <button className="w-btn w-btn-primary w-btn-sm" onClick={onSwitchToPartner}>Become a partner</button>
        )}
      </div>

      <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)', fontSize: '12.5px' }}>
        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
          <a href="./privacy.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', fontWeight: '600', textDecoration: 'none' }}>Privacy Policy</a>
          <a href="./terms.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', fontWeight: '600', textDecoration: 'none' }}>Terms &amp; Conditions</a>
          <a href="./delete-account.html" target="_blank" rel="noopener noreferrer" style={{ color: 'var(--text-secondary)', fontWeight: '600', textDecoration: 'none' }}>Data Deletion</a>
        </div>
        <button
          type="button"
          className="w-btn w-btn-danger w-btn-sm"
          onClick={async () => {
            const ok = window.confirm('Permanently delete your BharatAgni profile, location data, and locally saved data? You will be signed out.');
            if (!ok) return;
            try {
              if (user?.uid) {
                await supabase.from('partner_locations').delete().eq('id', user.uid);
                await supabase.from('users').delete().eq('id', user.uid);
              }
              Object.keys(localStorage).filter((k) => k.startsWith('ba_')).forEach((k) => localStorage.removeItem(k));
              await onSignOut?.();
              window.location.href = './delete-account.html';
            } catch (e) {
              window.alert(e?.message || 'Could not delete right now. Email bharathavani3@gmail.com.');
            }
          }}
        >
          Delete account
        </button>
      </div>
    </div>
  );
}
