// ─────────────────────────────────────────────
//  Bharathavani – App Navigator
// ─────────────────────────────────────────────

import React from 'react';
import { Text, View, StyleSheet, Platform } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Colors, Typography } from '../theme';
import { useAuth } from '../hooks/useAuth';

import { SplashScreen, LoginScreen, OTPVerificationScreen, ResetPasswordScreen } from '../screens/auth/AuthScreens';
import HomeScreen                         from '../screens/customer/HomeScreen';
import SOSScreen                          from '../screens/customer/SOSScreen';
import AgniScreen                         from '../screens/customer/AgniAIScreen';
import GarageScreen                       from '../screens/customer/GarageScreen';
import CustomerTrackingScreen             from '../screens/customer/TrackingScreen';
import CustomerProfileScreen              from '../screens/customer/ProfileScreen';
import HospitalScreen                     from '../screens/customer/HospitalScreen';
import FoodScreen                         from '../screens/customer/FoodScreen';
import StayScreen                         from '../screens/customer/StayScreen';
import BookingConfirmScreen               from '../screens/customer/BookingConfirmScreen';
import DirectoryScreen                    from '../screens/customer/DirectoryScreen';
import CrimeReportScreen                  from '../screens/customer/CrimeReportScreen';
import PoliceComplaintScreen              from '../screens/customer/PoliceComplaintScreen';
import AboutUsScreen                      from '../screens/customer/AboutUsScreen';
import SupportScreen                      from '../screens/customer/SupportScreen';
import ServicesMenuScreen                 from '../screens/customer/ServicesMenuScreen';
import EmergencyDashboardScreen           from '../screens/customer/EmergencyDashboardScreen';
import DigitalIDScreen                    from '../screens/customer/DigitalIDScreen';
import AccidentInsuranceScreen            from '../screens/customer/AccidentInsuranceScreen';

import PartnerDashboard                   from '../screens/partner/PartnerDashboard';
import PartnerActiveJobScreen             from '../screens/partner/ActiveJobScreen';
import PartnerEarningsScreen              from '../screens/partner/EarningsScreen';
import PartnerRegistrationScreen          from '../screens/partner/PartnerRegistrationScreen';
import PartnerProfileScreen               from '../screens/partner/PartnerProfileScreen';

import PoliceRegistrationScreen           from '../screens/police/PoliceRegistrationScreen';
import PoliceDashboard                    from '../screens/police/PoliceDashboard';
import ActiveInvestigationScreen          from '../screens/police/ActiveInvestigationScreen';

import HistoryScreen                      from '../screens/HistoryScreen';
import KYCScreen                          from '../screens/KYCScreen';


// Placeholder screens
function PlaceholderScreen({ route }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFAF5' }}>
      <Text style={{ fontSize: 40, marginBottom: 12 }}>🚧</Text>
      <Text style={{ fontFamily: Typography.bodyBold, fontSize: 16, color: '#CC4A00' }}>{route.name}</Text>
      <Text style={{ fontFamily: Typography.body, fontSize: 13, color: '#8D5524', marginTop: 6 }}>Screen in progress</Text>
    </View>
  );
}

const Stack = createNativeStackNavigator();
const Tab   = createBottomTabNavigator();

// ── Customer Tabs ─────────────────────────────
function CustomerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#000000',
        tabBarInactiveTintColor: '#000000',
        tabBarStyle: {
          borderTopWidth: 2,
          borderTopColor: '#000000',
          height: 68,
          backgroundColor: '#FFF9D4',
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
          fontSize: 10,
          fontWeight: '900',
          marginTop: 4,
        },
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen} 
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabIconWrapper, focused && styles.tabIconActive]}>
              <Text style={[styles.tabIconText, focused && styles.tabIconTextActive]}>🏠</Text>
            </View>
          )
        }}
      />
      <Tab.Screen 
        name="Services" 
        component={ServicesMenuScreen} 
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabIconWrapper, focused && styles.tabIconActive]}>
              <Text style={[styles.tabIconText, focused && styles.tabIconTextActive, { fontSize: 20 }]}>✱</Text>
            </View>
          )
        }}
      />
      <Tab.Screen 
        name="Tracking" 
        component={CustomerTrackingScreen} 
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabIconWrapper, focused && styles.tabIconActive]}>
              <Text style={[styles.tabIconText, focused && styles.tabIconTextActive]}>🎯</Text>
            </View>
          )
        }}
      />
      <Tab.Screen 
        name="Dashboard" 
        component={SOSScreen} 
        options={{
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabIconWrapper, focused && styles.tabIconActive]}>
              <Text style={[styles.tabIconText, focused && styles.tabIconTextActive]}>⊞</Text>
            </View>
          )
        }}
      />
    </Tab.Navigator>
  );
}

// ── Partner Tabs ──────────────────────────────
function PartnerTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor:   Colors.green,
        tabBarInactiveTintColor: Colors.muted,
        tabBarStyle: {
          borderTopWidth: 2,
          borderTopColor: 'rgba(0,165,80,0.1)',
          paddingBottom: 4, height: 62,
          backgroundColor: Colors.white,
        },
        tabBarLabelStyle: { fontFamily: Typography.bodyBold, fontSize: 9.5, marginBottom: 2 },
        tabBarIcon: ({ color, focused }) => {
          const icons = { Dashboard: '🏠', ActiveJob: '📦', Earnings: '💰', Profile: '👤' };
          return <Text style={{ fontSize: focused ? 22 : 20 }}>{icons[route.name] || '●'}</Text>;
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={PartnerDashboard} />
      <Tab.Screen name="ActiveJob" component={PartnerActiveJobScreen} options={{ tabBarLabel: 'Active Job' }} />
      <Tab.Screen name="Earnings"  component={PartnerEarningsScreen} />
      <Tab.Screen name="Profile"   component={PartnerProfileScreen} />
    </Tab.Navigator>
  );
}

// ── Police Tabs ──────────────────────────────
function PoliceTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: '#000000',
        tabBarInactiveTintColor: '#000000',
        tabBarStyle: {
          borderTopWidth: 2,
          borderTopColor: '#000000',
          height: 68,
          backgroundColor: '#FFF9D4',
          paddingBottom: 6,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontFamily: Platform.OS === 'ios' ? 'Courier New' : 'monospace',
          fontSize: 10,
          fontWeight: '900',
          marginTop: 4,
        },
      })}
    >
      <Tab.Screen 
        name="PoliceDashboard" 
        component={PoliceDashboard} 
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabIconWrapper, focused && styles.tabIconActive]}>
              <Text style={[styles.tabIconText, focused && styles.tabIconTextActive]}>🏠</Text>
            </View>
          )
        }}
      />
      <Tab.Screen 
        name="PoliceProfile" 
        component={PartnerProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabIconWrapper, focused && styles.tabIconActive]}>
              <Text style={[styles.tabIconText, focused && styles.tabIconTextActive]}>👤</Text>
            </View>
          )
        }}
      />
    </Tab.Navigator>
  );
}

// ── Root Navigator ────────────────────────────
export default function AppNavigator() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FF6000', justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ color: 'white', fontSize: 20, fontWeight: 'bold' }}>BharatAgni Loading...</Text>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'fade_from_bottom' }}>
        {!user ? (
          <>
            <Stack.Screen name="Splash"  component={SplashScreen} />
            <Stack.Screen name="Login"   component={LoginScreen} />
            <Stack.Screen name="OTPVerification" component={OTPVerificationScreen} />
            <Stack.Screen name="ResetPassword"   component={ResetPasswordScreen} />
          </>
        ) : user.role === 'partner' ? (
          <>
            {!user.isRegistered ? (
              <Stack.Screen name="PartnerRegistration" component={PartnerRegistrationScreen} />
            ) : (
              <>
                <Stack.Screen name="PartnerTabs" component={PartnerTabs} />
                <Stack.Screen name="ActiveJob"   component={PartnerActiveJobScreen} />
                <Stack.Screen name="KYC"         component={KYCScreen} />
              </>
            )}
          </>
        ) : user.role === 'police' ? (
          <>
            {!user.isRegistered ? (
              <Stack.Screen name="PoliceRegistration" component={PoliceRegistrationScreen} />
            ) : (
              <>
                <Stack.Screen name="PoliceTabs" component={PoliceTabs} />
                <Stack.Screen name="ActiveInvestigation" component={ActiveInvestigationScreen} />
              </>
            )}
          </>
        ) : (
          <>
            <Stack.Screen name="CustomerTabs" component={CustomerTabs} />
            <Stack.Screen name="SOS"          component={SOSScreen} options={{ gestureEnabled: false }} />
            <Stack.Screen name="Garage"       component={GarageScreen} />
            <Stack.Screen name="Hospital"     component={HospitalScreen} />
            <Stack.Screen name="Food"         component={FoodScreen} />
            <Stack.Screen name="Stay"         component={StayScreen} />
            <Stack.Screen name="ActiveJob"    component={CustomerTrackingScreen} />
            <Stack.Screen name="KYC"          component={KYCScreen} />
            <Stack.Screen name="BookingConfirm" component={BookingConfirmScreen} />
            <Stack.Screen name="Directory"    component={DirectoryScreen} />
            <Stack.Screen name="CrimeReport"  component={CrimeReportScreen} />
            <Stack.Screen name="PoliceComplaint" component={PoliceComplaintScreen} />
            <Stack.Screen name="Profile"      component={CustomerProfileScreen} />
            <Stack.Screen name="AboutUs"      component={AboutUsScreen} />
            <Stack.Screen name="Support"      component={SupportScreen} />
            <Stack.Screen name="AgniAI"       component={AgniScreen} />
            <Stack.Screen name="EmergencyDashboard" component={EmergencyDashboardScreen} />
            <Stack.Screen name="DigitalID"         component={DigitalIDScreen} />
            <Stack.Screen name="AccidentInsurance" component={AccidentInsuranceScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabIconWrapper: {
    paddingHorizontal: 16,
    paddingVertical: 3,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconActive: {
    backgroundColor: '#000000',
  },
  tabIconText: {
    fontSize: 18,
    color: '#000000',
  },
  tabIconTextActive: {
    color: '#FFFFFF',
  },
});
