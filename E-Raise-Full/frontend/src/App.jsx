import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { IndividualAuthProvider } from './context/IndividualAuthContext';
import { CampaignProvider } from './context/CampaignContext';
import { SuperAdminProvider } from './context/SuperAdminContext';
import Navbar        from './components/Navbar';
import Footer        from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import SuperAdminProtectedRoute from './components/SuperAdminProtectedRoute';
import Home          from './pages/Home';
import Campaigns     from './pages/Campaigns';
import CampaignDetail from './pages/CampaignDetail';
import StartCampaign from './pages/StartCampaign';
import HowItWorks    from './pages/HowItWorks';
import OrgLogin      from './pages/OrgLogin';
import IndividualLogin from './pages/IndividualLogin';
import Dashboard     from './pages/Dashboard';
import Reports       from './pages/Reports';
import SuperAdminLogin     from './pages/SuperAdminLogin';
import SuperAdminDashboard from './pages/SuperAdminDashboard';

export default function App() {
  return (
    <AuthProvider>
      <IndividualAuthProvider>
        <CampaignProvider>
          <SuperAdminProvider>
            <BrowserRouter>
              <Navbar />
              <Routes>
                <Route path="/"               element={<Home />} />
                <Route path="/campaigns"      element={<Campaigns />} />
                <Route path="/campaign/:id"   element={<CampaignDetail />} />
                <Route path="/start-campaign" element={<StartCampaign />} />
                <Route path="/how-it-works"   element={<HowItWorks />} />
                <Route path="/org-login"      element={<OrgLogin />} />
                <Route path="/donor-login"    element={<IndividualLogin />} />
                <Route path="/reports"        element={<Reports />} />
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <Dashboard />
                    </ProtectedRoute>
                  }
                />
                <Route path="/super-admin/login" element={<SuperAdminLogin />} />
                <Route
                  path="/super-admin"
                  element={
                    <SuperAdminProtectedRoute>
                      <SuperAdminDashboard />
                    </SuperAdminProtectedRoute>
                  }
                />
                <Route path="*"               element={<Home />} />
              </Routes>
              <Footer />
            </BrowserRouter>
          </SuperAdminProvider>
        </CampaignProvider>
      </IndividualAuthProvider>
    </AuthProvider>
  );
}
