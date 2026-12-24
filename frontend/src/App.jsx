import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { EnergyProvider } from './context/EnergyContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Appliances from './pages/Appliances';
import SolarHub from './pages/SolarHub';
import BillDecoder from './pages/BillDecoder';
import LoadShedding from './pages/LoadShedding';
import Account from './pages/Account';
import Login from './pages/Login';
import Register from './pages/Register';
import Landing from './pages/Landing';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnlyRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function HomeGate() {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) {
    return <Landing />;
  }
  return <Layout />;
}

export default function App() {
  return (
    <AuthProvider>
      <EnergyProvider>
        <BrowserRouter>
          <Routes>
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <Register />
                </PublicOnlyRoute>
              }
            />

            <Route path="/" element={<HomeGate />}>
              <Route index element={<Dashboard />} />
            </Route>

            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <Layout />
                </ProtectedRoute>
              }
            >
              <Route path="appliances" element={<Appliances />} />
              <Route path="solar" element={<SolarHub />} />
              <Route path="bill-decoder" element={<BillDecoder />} />
              <Route path="load-shedding" element={<LoadShedding />} />
              <Route path="account" element={<Account />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </EnergyProvider>
    </AuthProvider>
  );
}
