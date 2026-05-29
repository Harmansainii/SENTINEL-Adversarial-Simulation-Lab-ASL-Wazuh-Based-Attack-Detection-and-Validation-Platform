import { useState, useEffect } from 'react';
import { 
  Settings as SettingsIcon, Link2, ShieldAlert, CheckCircle, RefreshCw, 
  Clock, BellRing, MonitorPlay, Save
} from 'lucide-react';
import api from '../services/api';

function Settings() {
  // Wazuh Connection
  const [managerIp, setManagerIp] = useState('172.16.20.62');
  const [apiPort, setApiPort] = useState('55000');
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  
  // Polling Settings
  const [pollInterval, setPollInterval] = useState('10s');
  const [enableRealtime, setEnableRealtime] = useState(true);
  const [enableMock, setEnableMock] = useState(true);

  // Notification Settings
  const [notifyToast, setNotifyToast] = useState(true);
  const [notifySound, setNotifySound] = useState(false);
  const [notifyMinSeverity, setNotifyMinSeverity] = useState('high');

  // Status
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    // 1. Load Polling & Notifications from localStorage
    const storedPollInterval = localStorage.getItem('sentinel_poll_interval');
    if (storedPollInterval) setPollInterval(storedPollInterval);

    const storedEnableRealtime = localStorage.getItem('sentinel_enable_realtime');
    if (storedEnableRealtime !== null) setEnableRealtime(storedEnableRealtime === 'true');

    const storedEnableMock = localStorage.getItem('sentinel_enable_mock');
    if (storedEnableMock !== null) setEnableMock(storedEnableMock === 'true');

    const storedNotifyToast = localStorage.getItem('sentinel_notify_toast');
    if (storedNotifyToast !== null) setNotifyToast(storedNotifyToast === 'true');

    const storedNotifySound = localStorage.getItem('sentinel_notify_sound');
    if (storedNotifySound !== null) setNotifySound(storedNotifySound === 'true');

    const storedNotifyMinSeverity = localStorage.getItem('sentinel_notify_min_severity');
    if (storedNotifyMinSeverity) setNotifyMinSeverity(storedNotifyMinSeverity);

    // 2. Load Wazuh Connection from localStorage or Backend API
    const storedIp = localStorage.getItem('sentinel_wazuh_ip');
    const storedPort = localStorage.getItem('sentinel_wazuh_port');
    const storedUser = localStorage.getItem('sentinel_wazuh_username');
    const storedAgent = localStorage.getItem('sentinel_wazuh_agent_filter');

    if (storedIp && storedPort && storedUser) {
      setManagerIp(storedIp);
      setApiPort(storedPort);
      setUsername(storedUser);
      setAgentFilter(storedAgent || '');
      setLoading(false);
    } else {
      try {
        const res = await api.get('/config/');
        // Parse api_url (e.g. https://172.16.20.62:55000)
        const urlStr = res.data.api_url || 'https://172.16.20.62:55000';
        try {
          const urlObj = new URL(urlStr);
          setManagerIp(urlObj.hostname);
          setApiPort(urlObj.port || '55000');
        } catch {
          const parts = urlStr.replace('https://', '').split(':');
          setManagerIp(parts[0]);
          setApiPort(parts[1] || '55000');
        }
        setUsername(res.data.username);
        setAgentFilter(res.data.agent_filter || '');
        if (res.data.enable_mock !== undefined) {
          setEnableMock(res.data.enable_mock);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
  };

  const triggerToast = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => {
      setMessage(null);
    }, 6000);
  };

  const handleTestConnection = async (e) => {
    e.preventDefault();
    setTesting(true);
    const apiUrl = `https://${managerIp}:${apiPort}`;
    try {
      const res = await api.post('/config/test', {
        api_url: apiUrl,
        username,
        password,
        agent_filter: agentFilter || null
      });
      if (res.data.success) {
        triggerToast('success', 'Wazuh Connection Succeeded! Connected to ' + apiUrl);
      } else {
        triggerToast('error', 'Wazuh Connection Failed: ' + res.data.message);
      }
    } catch (err) {
      console.error(err);
      triggerToast('error', 'Wazuh connection test failed. Connection timeout.');
    } finally {
      setTesting(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSaving(true);
    const apiUrl = `https://${managerIp}:${apiPort}`;
    try {
      // 1. Save connection settings to backend
      await api.post('/config/', {
        api_url: apiUrl,
        username,
        password: password || '',
        agent_filter: agentFilter || null
      });

      // 2. Save settings to localStorage
      localStorage.setItem('sentinel_wazuh_ip', managerIp);
      localStorage.setItem('sentinel_wazuh_port', apiPort);
      localStorage.setItem('sentinel_wazuh_username', username);
      localStorage.setItem('sentinel_wazuh_agent_filter', agentFilter);

      localStorage.setItem('sentinel_poll_interval', pollInterval);
      localStorage.setItem('sentinel_enable_realtime', String(enableRealtime));
      localStorage.setItem('sentinel_enable_mock', String(enableMock));

      localStorage.setItem('sentinel_notify_toast', String(notifyToast));
      localStorage.setItem('sentinel_notify_sound', String(notifySound));
      localStorage.setItem('sentinel_notify_min_severity', notifyMinSeverity);

      triggerToast('success', 'Configuration settings successfully saved!');
    } catch (err) {
      console.error(err);
      triggerToast('error', 'Failed to save configuration settings to backend.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl">
        <div className="h-10 w-48 bg-gray-900 animate-skeleton rounded-lg"></div>
        <div className="h-64 w-full bg-gray-900 animate-skeleton rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
          <SettingsIcon className="text-cyan-400 w-8 h-8" /> System Settings
        </h1>
        <p className="text-gray-400 font-mono text-sm mt-1">Configure telemetry, polling intervals, and alert notifications</p>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border flex items-start gap-3 shadow-lg transition-all duration-300 font-mono text-sm ${
          message.type === 'success' 
            ? 'bg-green-500/10 border-green-500/30 text-green-450 shadow-[0_0_15px_rgba(34,197,94,0.1)]' 
            : 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_15px_rgba(239,68,68,0.1)]'
        }`}>
          {message.type === 'success' ? <CheckCircle className="shrink-0 text-green-450" size={20} /> : <ShieldAlert className="shrink-0 text-red-400" size={20} />}
          <div>
            <p className="font-semibold capitalize">{message.type === 'success' ? 'SUCCESS' : 'ALERT'}</p>
            <p className="mt-0.5 text-xs text-gray-300">{message.text}</p>
          </div>
        </div>
      )}

      {/* Wazuh Connection */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex items-center gap-3">
          <Link2 className="text-cyan-400 w-5 h-5" />
          <div>
            <h2 className="text-sm font-bold font-sans text-white">Wazuh Connection Config</h2>
            <p className="text-[10px] text-gray-500 font-mono">Specify Manager IP address and REST API credentials</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">Wazuh Manager IP</label>
              <input
                type="text"
                value={managerIp}
                onChange={(e) => setManagerIp(e.target.value)}
                placeholder="172.16.20.62"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">API Port</label>
              <input
                type="text"
                value={apiPort}
                onChange={(e) => setApiPort(e.target.value)}
                placeholder="55000"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">Agent Name Filter</label>
              <input
                type="text"
                value={agentFilter}
                onChange={(e) => setAgentFilter(e.target.value)}
                placeholder="e.g. harman_vm"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Polling Settings */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex items-center gap-3">
          <Clock className="text-cyan-400 w-5 h-5" />
          <div>
            <h2 className="text-sm font-bold font-sans text-white">Polling Settings</h2>
            <p className="text-[10px] text-gray-500 font-mono">Control telemetry retrieval speed and failover rules</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">Poll Interval</label>
            <select
              value={pollInterval}
              onChange={(e) => setPollInterval(e.target.value)}
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 w-full max-w-xs focus:outline-none focus:border-cyan-500 font-mono text-sm"
            >
              <option value="5s">5 Seconds</option>
              <option value="10s">10 Seconds</option>
              <option value="30s">30 Seconds</option>
              <option value="60s">60 Seconds</option>
            </select>
          </div>

          <div className="space-y-4 pt-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={enableRealtime}
                onChange={(e) => setEnableRealtime(e.target.checked)}
                className="rounded border-gray-700 bg-gray-800 text-cyan-500 focus:ring-0 focus:ring-offset-0" 
              />
              <span className="text-xs text-gray-300 font-mono font-medium">Enable real-time alert polling</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={enableMock}
                onChange={(e) => setEnableMock(e.target.checked)}
                className="rounded border-gray-700 bg-gray-800 text-cyan-500 focus:ring-0 focus:ring-offset-0" 
              />
              <span className="text-xs text-gray-300 font-mono font-medium">Enable automatic mock data fallback on connection error</span>
            </label>
          </div>
        </div>
      </div>

      {/* Notification Settings */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-gray-800 bg-gray-900/50 flex items-center gap-3">
          <BellRing className="text-cyan-400 w-5 h-5" />
          <div>
            <h2 className="text-sm font-bold font-sans text-white">Notification Settings</h2>
            <p className="text-[10px] text-gray-500 font-mono">Configure triggers and alerts dispatching</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-[10px] font-mono text-gray-400 uppercase mb-2">Minimum Severity to Notify</label>
              <select
                value={notifyMinSeverity}
                onChange={(e) => setNotifyMinSeverity(e.target.value)}
                className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 w-full focus:outline-none focus:border-cyan-500 font-mono text-sm"
              >
                <option value="low">Low & Above</option>
                <option value="medium">Medium & Above</option>
                <option value="high">High & Above</option>
                <option value="critical">Critical Only</option>
              </select>
            </div>
          </div>

          <div className="space-y-4 pt-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={notifyToast}
                onChange={(e) => setNotifyToast(e.target.checked)}
                className="rounded border-gray-700 bg-gray-800 text-cyan-500 focus:ring-0 focus:ring-offset-0" 
              />
              <span className="text-xs text-gray-300 font-mono font-medium">Show toast notifications for critical events</span>
            </label>

            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                checked={notifySound}
                onChange={(e) => setNotifySound(e.target.checked)}
                className="rounded border-gray-700 bg-gray-800 text-cyan-500 focus:ring-0 focus:ring-offset-0" 
              />
              <span className="text-xs text-gray-300 font-mono font-medium">Play critical alert notification sound</span>
            </label>
          </div>
        </div>
      </div>

      {/* Form Buttons */}
      <div className="flex gap-4 pt-4 border-t border-gray-800">
        <button
          onClick={handleTestConnection}
          disabled={testing || saving}
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-750 text-white border border-gray-700 px-5 py-2.5 rounded-lg font-mono text-xs uppercase tracking-wider transition-colors disabled:opacity-50"
        >
          {testing ? <RefreshCw size={14} className="animate-spin" /> : <MonitorPlay size={14} />}
          {testing ? 'Testing connection...' : 'Test Connection'}
        </button>

        <button
          onClick={handleSaveConfig}
          disabled={testing || saving}
          className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-2.5 rounded-lg font-mono text-xs uppercase tracking-wider transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)] disabled:opacity-50"
        >
          {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? 'Saving changes...' : 'Save Settings'}
        </button>
      </div>
    </div>
  );
}

export default Settings;
