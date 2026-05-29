import { useState, useEffect, useRef, useCallback } from 'react';
import { AlertCircle, RefreshCw, Search, ShieldAlert, CheckCircle } from 'lucide-react';
import api from '../services/api';

function Alerts() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);
  
  // Last sync relative timer
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [relativeSyncString, setRelativeSyncString] = useState('never');

  const alertsRef = useRef(alerts);
  useEffect(() => {
    alertsRef.current = alerts;
  }, [alerts]);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 5000);
  }, []);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await api.get('/sessions/');
      setSessions(res.data);
      if (res.data.length > 0) setSelectedSession(res.data[0].id);
    } catch (err) {
      console.error(err);
      showToast("Error: Failed to fetch sessions.");
    }
  }, [showToast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  const fetchAlerts = useCallback(async (sessionId, triggerToast = false) => {
    try {
      const res = await api.get(`/alerts/${sessionId}`);
      const newAlerts = res.data;
      const prevAlerts = alertsRef.current;
      
      if (triggerToast) {
        const delta = newAlerts.length - prevAlerts.length;
        if (delta > 0) {
          showToast(`SUCCESS: Telemetry sync completed! Collected ${delta} new alerts.`);
        } else {
          showToast("INFO: Telemetry sync completed. No new alerts found.");
        }
      }
      
      setAlerts(newAlerts);
      setLastSyncTime(Date.now());
    } catch (err) {
      console.error(err);
      showToast("Error: Failed to fetch alerts.");
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedSession) {
      fetchAlerts(selectedSession);
    } else {
      setAlerts([]);
      setLastSyncTime(null);
    }
  }, [selectedSession, fetchAlerts]);

  // Handle relative sync timer updating every second
  useEffect(() => {
    const interval = setInterval(() => {
      if (!lastSyncTime) {
        setRelativeSyncString('never');
        return;
      }
      const elapsed = Math.round((Date.now() - lastSyncTime) / 1000);
      if (elapsed < 5) {
        setRelativeSyncString('just now');
      } else {
        setRelativeSyncString(`${elapsed}s ago`);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [lastSyncTime]);

  const pollAlerts = async () => {
    if (!selectedSession) return;
    setLoading(true);
    try {
      await api.post(`/alerts/poll/${selectedSession}`);
      await fetchAlerts(selectedSession, true);
    } catch (err) {
      console.error(err);
      showToast("Error: Wazuh connection timeout during poll.");
    } finally {
      setLoading(false);
    }
  };

  // Filter Alerts
  const filteredAlerts = alerts.filter(alert => {
    const text = searchQuery.toLowerCase();
    const matchesSearch = 
      alert.description.toLowerCase().includes(text) ||
      alert.rule_id.includes(text) ||
      alert.agent.toLowerCase().includes(text);

    let matchesSeverity = true;
    if (severityFilter !== 'ALL') {
      const lvl = alert.level;
      if (severityFilter === 'CRITICAL') matchesSeverity = lvl >= 12;
      else if (severityFilter === 'HIGH') matchesSeverity = lvl >= 8 && lvl < 12;
      else if (severityFilter === 'MEDIUM') matchesSeverity = lvl >= 4 && lvl < 8;
      else if (severityFilter === 'LOW') matchesSeverity = lvl < 4;
    }

    return matchesSearch && matchesSeverity;
  });

  const getAlertStyle = (level) => {
    if (level >= 12) return { bg: 'bg-red-500/10 border-red-500/30 hover:border-red-500/50', text: 'text-red-400', badge: 'bg-red-500/20 text-red-400' };
    if (level >= 8) return { bg: 'bg-orange-500/10 border-orange-500/30 hover:border-orange-500/50', text: 'text-orange-400', badge: 'bg-orange-500/20 text-orange-400' };
    if (level >= 4) return { bg: 'bg-cyan-500/10 border-cyan-500/30 hover:border-cyan-500/50', text: 'text-cyan-400', badge: 'bg-cyan-500/20 text-cyan-400' };
    return { bg: 'bg-green-500/10 border-green-500/30 hover:border-green-500/50', text: 'text-green-400', badge: 'bg-green-500/20 text-green-400' };
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
            <AlertCircle className="text-red-500 w-8 h-8 animate-status-pulse rounded-full" /> Live Alerts Feed
          </h1>
          <p className="text-gray-400 font-mono text-sm mt-1">Real-time threat telemetries synchronized from Wazuh endpoint agents</p>
        </div>
        <div className="flex items-center gap-4 font-mono text-xs text-gray-500">
          <span>Last sync: {relativeSyncString}</span>
          <button 
            onClick={pollAlerts} 
            disabled={loading || !selectedSession}
            className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white px-5 py-2.5 rounded-lg font-semibold uppercase tracking-wider transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)]"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> 
            {loading ? "Syncing..." : "Sync Wazuh"}
          </button>
        </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-gray-900 border border-cyan-500/30 shadow-[0_0_20px_rgba(0,229,255,0.2)] text-white px-5 py-3 rounded-xl font-mono text-sm z-50 animate-bounce">
          <div className="flex items-center gap-2">
            {toastMessage.includes("ERROR") || toastMessage.includes("failed") ? (
              <ShieldAlert className="text-red-400" size={16} />
            ) : (
              <CheckCircle className="text-green-400" size={16} />
            )}
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl space-y-6">
        {/* Filter Section */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-gray-800 pb-6">
          <div>
            <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Simulation Target</label>
            <select 
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 w-full focus:outline-none focus:border-cyan-500 font-mono text-sm transition-colors"
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.type.split(' ')[0]})</option>
              ))}
              {sessions.length === 0 && <option value="">No Active Sessions</option>}
            </select>
          </div>

          <div>
            <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Search Query</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Search rule ID, description..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
              />
              <Search className="absolute left-3.5 top-3 text-gray-550" size={16} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Severity Level</label>
            <select
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 w-full focus:outline-none focus:border-cyan-500 font-mono text-sm transition-colors"
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
            >
              <option value="ALL">ALL LEVELS</option>
              <option value="CRITICAL">CRITICAL (&gt;=12)</option>
              <option value="HIGH">HIGH (8-11)</option>
              <option value="MEDIUM">MEDIUM (4-7)</option>
              <option value="LOW">LOW (&lt;4)</option>
            </select>
          </div>
        </div>

        {/* Alerts Stack */}
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
          {filteredAlerts.length === 0 && !loading && (
            <div className="p-12 text-center text-gray-555 font-mono border border-gray-800 border-dashed rounded-xl">
              No matching alerts found. Adjust filters or trigger a telemetry synchronization poll.
            </div>
          )}

          {filteredAlerts.map((alert) => {
            const styles = getAlertStyle(alert.level);
            return (
              <div 
                key={alert.id} 
                className={`border rounded-xl p-4 flex items-start gap-4 transition-all duration-200 ${styles.bg}`}
              >
                <div className={`p-2 rounded-lg shrink-0 ${styles.badge}`}>
                  <AlertCircle size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1 flex-wrap gap-2">
                    <h3 className="text-white font-bold text-sm md:text-base leading-snug font-sans">{alert.description}</h3>
                    <span className="text-[10px] text-gray-500 font-mono tracking-wider">{new Date(alert.timestamp).toLocaleString()}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-6 gap-y-1.5 text-xs font-mono text-gray-400 mt-2 border-t border-gray-850 pt-2">
                    <span className="text-cyan-400">Rule ID: {alert.rule_id}</span>
                    <span>Urgency Level: <strong className={styles.text}>{alert.level}</strong></span>
                    <span>Agent Name: {alert.agent}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Alerts;
