import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Sessions from './pages/Sessions';
import Rules from './pages/Rules';
import Alerts from './pages/Alerts';
import Mitre from './pages/Mitre';
import TestCatalog from './pages/TestCatalog';
import Verdicts from './pages/Verdicts';
import Evidence from './pages/Evidence';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Layout from './components/Layout';

function PrivateRoute({ children }) {
  const token = localStorage.getItem('token');
  return token ? <Layout>{children}</Layout> : <Navigate to="/login" />;
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<PrivateRoute><Dashboard /></PrivateRoute>} />
        <Route path="/test-catalog" element={<PrivateRoute><TestCatalog /></PrivateRoute>} />
        <Route path="/sessions" element={<PrivateRoute><Sessions /></PrivateRoute>} />
        <Route path="/rules" element={<PrivateRoute><Rules /></PrivateRoute>} />
        <Route path="/alerts" element={<PrivateRoute><Alerts /></PrivateRoute>} />
        <Route path="/mitre" element={<PrivateRoute><Mitre /></PrivateRoute>} />
        <Route path="/verdicts" element={<PrivateRoute><Verdicts /></PrivateRoute>} />
        <Route path="/evidence" element={<PrivateRoute><Evidence /></PrivateRoute>} />
        <Route path="/reports" element={<PrivateRoute><Reports /></PrivateRoute>} />
        <Route path="/settings" element={<PrivateRoute><Settings /></PrivateRoute>} />
      </Routes>
    </Router>
  );
}

export default App;
