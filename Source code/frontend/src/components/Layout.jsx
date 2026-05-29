import { useState, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import { 
  Activity, 
  LayoutDashboard, 
  Shield, 
  LogOut, 
  AlertCircle, 
  Target, 
  BookOpen, 
  FileText, 
  CheckSquare, 
  Database, 
  Settings, 
  Menu,
  X
} from 'lucide-react';
import api from '../services/api';

function Layout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [wazuhStatus, setWazuhStatus] = useState({ connected: false, mode: 'Mock Fallback', api_url: '', last_sync: '' });
  const [lastSync, setLastSync] = useState(0);

  // Fetch connection status on load and periodically
  useEffect(() => {
    const fetchStatus = async () => {
      try {
        const res = await api.get('/config/status');
        setWazuhStatus(res.data);
        setLastSync(0);
      } catch (err) {
        console.error("Failed to fetch Wazuh connection status:", err);
      }
    };
    fetchStatus();
    const statusInterval = setInterval(fetchStatus, 20000); // 20s poll
    return () => clearInterval(statusInterval);
  }, []);

  // Sync relative counter
  useEffect(() => {
    const timer = setInterval(() => {
      setLastSync(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Dynamic Page Title
  useEffect(() => {
    const paths = location.pathname.split('/').filter(p => p);
    const rawPage = paths[0] || 'overview';
    const pageName = rawPage
      .replace(/-/g, ' ')
      .split(' ')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    document.title = `SENTINEL | ${pageName}`;
  }, [location]);

  // Decode JWT payload for Topbar Info
  const token = localStorage.getItem('token');
  let userRole = 'Viewer';
  let username = 'analyst_01';
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]));
      userRole = payload.role || 'Viewer';
      username = payload.sub || 'analyst_01';
    } catch (e) {
      console.error(e);
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(p => p);
    if (paths.length === 0) return 'Home > Overview';
    const pathName = paths[0]
      .replace(/-/g, ' ')
      .split(' ')
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
    return `Home > ${pathName}`;
  };

  const menuItems = [
    { to: '/', label: 'Overview', icon: LayoutDashboard },
    { to: '/test-catalog', label: 'Test Catalog', icon: BookOpen },
    { to: '/sessions', label: 'Sessions', icon: Activity },
    { to: '/rules', label: 'Expected Rules', icon: Shield },
    { to: '/alerts', label: 'Live Alerts', icon: AlertCircle },
    { to: '/mitre', label: 'MITRE Heatmap', icon: Target },
    { to: '/verdicts', label: 'Verdicts', icon: CheckSquare },
    { to: '/evidence', label: 'Evidence', icon: Database },
    { to: '/reports', label: 'Reports Hub', icon: FileText },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const sidebarContent = (
    <div className="flex flex-col h-full bg-gray-900 border-r border-gray-800">
      <div className="p-6 border-b border-gray-800 flex justify-between items-center">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold font-sans text-cyan-400 tracking-wider">SENTINEL</h1>
            <span className="w-2.5 h-2.5 bg-green-500 rounded-full animate-status-pulse shadow-[0_0_8px_#00e676]"></span>
          </div>
          <p className="text-xs text-gray-500 font-mono mt-1">Adversarial Simulation Lab</p>
        </div>
        {mobileOpen && (
          <button onClick={() => setMobileOpen(false)} className="text-gray-400 hover:text-white lg:hidden">
            <X size={20} />
          </button>
        )}
      </div>
      
      <nav className="flex-1 px-4 space-y-1.5 mt-6 overflow-y-auto">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-2.5 rounded-lg border-l-4 transition-all duration-150 font-medium ${
                  isActive 
                    ? 'border-cyan-400 bg-cyan-950/20 text-cyan-400 shadow-[inset_0_0_10px_rgba(0,229,255,0.05)]' 
                    : 'border-transparent text-gray-400 hover:bg-gray-800/30 hover:text-gray-200'
                }`
              }
            >
              <Icon size={18} />
              <span className="text-sm font-mono tracking-wide">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
      
      <div className="p-4 border-t border-gray-800 bg-gray-900/50">
        <button 
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-2.5 w-full rounded-lg text-gray-400 hover:bg-red-950/20 hover:text-red-400 border-l-4 border-transparent transition-colors font-medium font-mono text-sm"
        >
          <LogOut size={18} />
          <span>LOGOUT</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-950 text-white overflow-hidden">
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:block w-64 shrink-0">
        {sidebarContent}
      </aside>

      {/* Sidebar for Mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden bg-gray-950/80 backdrop-blur-sm">
          <div className="w-64 h-full">
            {sidebarContent}
          </div>
          <div className="flex-1" onClick={() => setMobileOpen(false)}></div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-grid-pattern relative overflow-hidden">
        {/* Subtle scanline animation overlay */}
        <div className="pointer-events-none absolute left-0 right-0 h-[1.5px] bg-cyan-400/10 shadow-[0_0_8px_rgba(0,229,255,0.3)] animate-scanline z-50"></div>

        {/* Topbar */}
        <header className="h-16 border-b border-gray-800 bg-gray-900/60 backdrop-blur-md flex items-center justify-between px-6 z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden text-gray-400 hover:text-white">
              <Menu size={22} />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs text-cyan-400 font-mono tracking-wider">{getBreadcrumbs().toUpperCase()}</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            {/* Wazuh connection status (clickable button) */}
            <button 
              onClick={() => navigate('/settings')}
              className="flex items-center gap-2 bg-gray-850 px-3 py-1.5 rounded-lg border border-gray-800 text-xs font-mono hover:bg-gray-800 transition-colors cursor-pointer"
            >
              <span className={`w-2 h-2 rounded-full ${wazuhStatus.connected ? 'bg-green-500 shadow-[0_0_6px_#00e676]' : 'bg-red-500 shadow-[0_0_6px_#ff3d57]'}`}></span>
              <span className="text-gray-400">WAZUH:</span>
              <span className={wazuhStatus.connected ? 'text-green-400 font-semibold' : 'text-orange-400 font-semibold'}>
                {wazuhStatus.connected ? 'CONNECTED' : `MOCK Fallback`}
              </span>
            </button>

            {/* Polling/Sync details */}
            <div className="hidden md:flex items-center gap-1.5 text-xs font-mono text-gray-400">
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
              <span>Sync: {lastSync === 0 ? 'just now' : `${lastSync}s ago`}</span>
            </div>

            {/* User credentials */}
            <div className="flex items-center gap-3 border-l border-gray-800 pl-6">
              <div className="text-right hidden sm:block">
                <p className="text-sm font-semibold text-gray-200">{username}</p>
                <p className="text-xs font-mono text-cyan-500/80">{userRole.toUpperCase()}</p>
              </div>
              <div className="w-9 h-9 rounded-lg bg-cyan-950/50 border border-cyan-800/40 flex items-center justify-center text-cyan-400 font-mono text-sm font-bold shadow-[0_0_10px_rgba(0,229,255,0.1)]">
                {username.slice(0, 2).toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Content body */}
        <main className="flex-1 overflow-y-auto p-8 relative animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}

export default Layout;
