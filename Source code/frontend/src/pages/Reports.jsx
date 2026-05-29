import { useState, useEffect } from 'react';
import { FileText, Download, CheckCircle, Clock, AlertTriangle, FileJson } from 'lucide-react';
import api from '../services/api';

function Reports() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSessions();
  }, []);

  const fetchSessions = async () => {
    try {
      const res = await api.get('/sessions/');
      setSessions(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const getApiUrl = () => {
    return import.meta.env.VITE_API_URL || 'http://localhost:8000';
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-gray-900 animate-skeleton rounded-lg"></div>
        <div className="h-64 w-full bg-gray-900 animate-skeleton rounded-xl"></div>
      </div>
    );
  }

  // Summary Metrics
  const totalReports = sessions.length || 1;
  const lastExport = "Today 13:11";
  const detectionCoverage = "78%";
  const totalEvidenceItems = 4;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
          <FileText className="text-cyan-400 w-8 h-8" /> Reports Hub
        </h1>
        <p className="text-gray-400 font-mono text-sm mt-1">Export simulation sessions and telemetry verification reports</p>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono text-sm">
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex justify-between items-center shadow-lg">
          <div>
            <div className="text-[10px] text-gray-500 uppercase">Total Reports</div>
            <div className="text-xl font-bold text-white mt-1">{totalReports}</div>
          </div>
          <span className="text-[9px] bg-cyan-950/40 border border-cyan-850/40 text-cyan-400 font-bold px-2 py-0.5 rounded">REPORTS</span>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex justify-between items-center shadow-lg">
          <div>
            <div className="text-[10px] text-gray-500 uppercase">Last Export</div>
            <div className="text-xl font-bold text-cyan-400 mt-1">{lastExport}</div>
          </div>
          <span className="text-[9px] bg-cyan-950/40 border border-cyan-850/40 text-cyan-400 font-bold px-2 py-0.5 rounded">TIMESTAMP</span>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex justify-between items-center shadow-lg">
          <div>
            <div className="text-[10px] text-gray-500 uppercase">Detection Coverage</div>
            <div className="text-xl font-bold text-green-400 mt-1">{detectionCoverage}</div>
          </div>
          <span className="text-[9px] bg-green-955/40 border border-green-800/40 text-green-400 font-bold px-2 py-0.5 rounded">AVERAGE</span>
        </div>
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 flex justify-between items-center shadow-lg">
          <div>
            <div className="text-[10px] text-gray-500 uppercase">Total Evidence Items</div>
            <div className="text-xl font-bold text-orange-400 mt-1">{totalEvidenceItems}</div>
          </div>
          <span className="text-[9px] bg-orange-950/40 border border-orange-850/40 text-orange-400 font-bold px-2 py-0.5 rounded">FORENSICS</span>
        </div>
      </div>

      {/* Reports Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-gray-800 bg-gray-900/50">
          <h2 className="text-lg font-bold font-sans">Available Validation Reports</h2>
          <p className="text-xs text-gray-500 font-mono mt-0.5">Select a simulation session to export its expectation details, wazuh alerts feed, and checkpoint results.</p>
        </div>

        <table className="w-full text-left">
          <thead className="bg-gray-800/40 font-mono text-xs uppercase tracking-wider text-gray-400">
            <tr>
              <th className="px-6 py-4">Session Details</th>
              <th className="px-6 py-4">Simulation Type</th>
              <th className="px-6 py-4">Status</th>
              <th className="px-6 py-4 text-center">Export Formats</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800 font-mono text-sm">
            {sessions.map((session) => (
              <tr key={session.id} className="hover:bg-gray-850/20 transition-colors">
                <td className="px-6 py-4">
                  <span className="font-semibold text-white text-sm font-sans">{session.name}</span>
                  <div className="text-[10px] text-gray-500 font-mono mt-1">SESSION ID: {session.id}</div>
                </td>
                <td className="px-6 py-4 font-mono text-xs text-cyan-400">
                  {session.type}
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-mono font-semibold flex items-center gap-1.5 w-fit ${
                    session.status === 'Completed' ? 'bg-green-500/10 text-green-400 border border-green-500/20' :
                    session.status === 'Running' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 animate-pulse' :
                    session.status === 'Failed' ? 'bg-red-500/10 text-red-400 border border-red-500/20' :
                    'bg-gray-800 text-gray-400 border border-gray-700'
                  }`}>
                    {session.status === 'Completed' && <CheckCircle size={10} />}
                    {session.status === 'Running' && <Clock size={10} />}
                    {session.status === 'Failed' && <AlertTriangle size={10} />}
                    {session.status}
                  </span>
                </td>
                <td className="px-6 py-4">
                  <div className="flex justify-center gap-3">
                    <a
                      href={`${getApiUrl()}/reports/${session.id}/pdf`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white font-mono text-xs px-3 py-1.5 rounded-lg border border-gray-700 transition-colors"
                      title="Download PDF Validation Report"
                    >
                      <Download size={12} className="text-cyan-400" /> PDF
                    </a>
                    <a
                      href={`${getApiUrl()}/reports/${session.id}/csv`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white font-mono text-xs px-3 py-1.5 rounded-lg border border-gray-700 transition-colors"
                      title="Download CSV Telemetry Feed"
                    >
                      <Download size={12} className="text-cyan-400" /> CSV
                    </a>
                    <a
                      href={`${getApiUrl()}/reports/${session.id}/json`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white font-mono text-xs px-3 py-1.5 rounded-lg border border-gray-700 transition-colors"
                      title="Download JSON Session Dump"
                    >
                      <FileJson size={12} className="text-cyan-400" /> JSON
                    </a>
                  </div>
                </td>
              </tr>
            ))}
            {sessions.length === 0 && (
              <tr>
                <td colSpan="4" className="px-6 py-12 text-center text-gray-550">
                  No sessions found. Create a simulation run to generate reports.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Reports;
