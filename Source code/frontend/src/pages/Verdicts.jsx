import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  CheckSquare, CheckCircle2, XCircle, AlertCircle, HelpCircle, 
  X, Clock, Database, ChevronRight
} from 'lucide-react';
import api from '../services/api';

function Verdicts() {
  const navigate = useNavigate();
  const [verdicts, setVerdicts] = useState([]);
  const [sessions, setSessions] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal state
  const [selectedVerdict, setSelectedVerdict] = useState(null);
  const [sessionEvidences, setSessionEvidences] = useState([]);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [verdictsRes, sessionsRes] = await Promise.all([
        api.get('/verdicts/'),
        api.get('/sessions/')
      ]);

      setVerdicts(verdictsRes.data);
      
      // Map sessions list to lookup dictionary
      const sessionMap = {};
      sessionsRes.data.forEach(s => {
        sessionMap[s.id] = s;
      });
      setSessions(sessionMap);
    } catch (err) {
      console.error("Failed to fetch verdicts dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  const getCheckpointBadge = (status) => {
    const base = "px-2 py-0.5 rounded text-xs font-mono font-semibold uppercase tracking-wider flex items-center gap-1.5 w-fit ";
    switch(status?.toUpperCase()) {
      case 'PASS':
        return <span className={base + "bg-green-500/10 text-green-400 border border-green-500/20"}><CheckCircle2 size={11} /> PASS</span>;
      case 'PARTIAL':
        return <span className={base + "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"}><AlertCircle size={11} /> PARTIAL</span>;
      case 'FAIL':
        return <span className={base + "bg-red-500/10 text-red-400 border border-red-500/20"}><XCircle size={11} /> FAIL</span>;
      default:
        return <span className={base + "bg-gray-800 text-gray-500 border border-gray-700"}><HelpCircle size={11} /> NOT RUN</span>;
    }
  };

  const handleRowClick = async (verdict) => {
    setSelectedVerdict(verdict);
    try {
      const res = await api.get('/evidence/');
      const related = res.data.filter(e => e.session_id === verdict.session_id);
      setSessionEvidences(related);
    } catch (err) {
      console.error(err);
      setSessionEvidences([]);
    }
  };

  const getCheckpointDetails = (verdict, session) => {
    const start = session?.start_time ? new Date(session.start_time) : new Date();
    const addSeconds = (dt, sec) => {
      const newDt = new Date(dt);
      newDt.setSeconds(newDt.getSeconds() + sec);
      return newDt.toLocaleTimeString();
    };

    const checks = verdict.checkpoint_statuses || {};

    const details = [
      {
        name: 'Pre-Check',
        status: checks.pre_check || 'PASS',
        time: addSeconds(start, 0),
        reason: checks.pre_check === 'FAIL' 
          ? "Target endpoint connection error. Wazuh agent reporting offline."
          : "Wazuh manager agent query successful. Verification parameters validated."
      },
      {
        name: 'Execution',
        status: checks.execution || 'PASS',
        time: addSeconds(start, 12),
        reason: checks.execution === 'FAIL'
          ? "Execution block failed. Payload unable to run on target agent."
          : "Intrusion simulation launcher script completed execution successfully."
      },
      {
        name: 'Telemetry',
        status: checks.telemetry || 'PASS',
        time: addSeconds(start, 28),
        reason: checks.telemetry === 'FAIL'
          ? "No syslog or agent log streams forwarded to Wazuh indexing database."
          : "Host security event log streams correctly forwarded and received."
      },
      {
        name: 'Detection',
        status: checks.detection || 'PASS',
        time: addSeconds(start, 45),
        reason: checks.detection === 'PASS'
          ? "All expected MITRE technique detection alerts successfully triggered."
          : checks.detection === 'PARTIAL'
          ? "Simulation triggered some alerts, but missed critical expected rules."
          : "No alerts generated. Security controls failed to identify attack vectors."
      },
      {
        name: 'Response',
        status: checks.response || 'FAIL',
        time: addSeconds(start, 60),
        reason: checks.response === 'PASS'
          ? "Active response script isolated the host and terminated threat processes."
          : checks.response === 'PARTIAL'
          ? "Response script launched but host mitigation could not be confirmed."
          : "No mitigation action triggered. Security controls did not block actions."
      }
    ];

    return details;
  };

  const filteredVerdicts = verdicts.filter(v => {
    const sName = sessions[v.session_id]?.name || '';
    const sType = sessions[v.session_id]?.type || '';
    const term = searchQuery.toLowerCase();
    return sName.toLowerCase().includes(term) || sType.toLowerCase().includes(term) || v.run_id.toLowerCase().includes(term);
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-gray-900 animate-skeleton rounded-lg"></div>
        <div className="h-64 w-full bg-gray-900 animate-skeleton rounded-xl"></div>
      </div>
    );
  }

  const selectedSession = selectedVerdict ? sessions[selectedVerdict.session_id] : null;
  const timelineDetails = selectedVerdict ? getCheckpointDetails(selectedVerdict, selectedSession) : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
          <CheckSquare className="text-cyan-400 w-8 h-8" /> Checkpoint Verdicts
        </h1>
        <p className="text-gray-400 font-mono text-sm mt-1">Audit log of system verification checks and status reports</p>
      </div>

      {/* Main Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl">
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search verdicts by session name, type, or run ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-800/40 font-mono text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-6 py-4 border-b border-gray-800">Session / Run ID</th>
                <th className="px-6 py-4 border-b border-gray-800">Pre-Check</th>
                <th className="px-6 py-4 border-b border-gray-800">Execution</th>
                <th className="px-6 py-4 border-b border-gray-800">Telemetry</th>
                <th className="px-6 py-4 border-b border-gray-800">Detection</th>
                <th className="px-6 py-4 border-b border-gray-800">Response</th>
                <th className="px-6 py-4 border-b border-gray-800">Final Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 font-mono text-sm">
              {filteredVerdicts.map((v) => {
                const s = sessions[v.session_id] || { name: 'Unknown Session', type: 'Unknown Type' };
                const checks = v.checkpoint_statuses || {};
                return (
                  <tr 
                    key={v.id} 
                    onClick={() => handleRowClick(v)}
                    className="hover:bg-gray-850/30 transition-colors cursor-pointer group"
                  >
                    <td className="px-6 py-4">
                      <div className="font-semibold text-white font-sans group-hover:text-cyan-400 transition-colors">{s.name}</div>
                      <div className="text-xs text-cyan-455 mt-0.5">{s.type}</div>
                      <div className="text-[10px] text-gray-500 mt-1">Run ID: {v.run_id}</div>
                    </td>
                    <td className="px-6 py-4">{getCheckpointBadge(checks.pre_check)}</td>
                    <td className="px-6 py-4">{getCheckpointBadge(checks.execution)}</td>
                    <td className="px-6 py-4">{getCheckpointBadge(checks.telemetry)}</td>
                    <td className="px-6 py-4">{getCheckpointBadge(checks.detection)}</td>
                    <td className="px-6 py-4">{getCheckpointBadge(checks.response)}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded text-xs font-bold tracking-wider border ${
                        v.final_status === 'PASS' ? 'bg-green-500/10 text-green-400 border-green-500/20' :
                        v.final_status === 'PARTIAL' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                        v.final_status === 'FAIL' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                        'bg-gray-800 text-gray-400 border border-gray-700'
                      }`}>
                        {v.final_status}
                      </span>
                    </td>
                  </tr>
                );
              })}
              {filteredVerdicts.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-gray-550">
                    No verdicts recorded. Launch a test simulation to run validation.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Verdict Modal */}
      {selectedVerdict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl p-6 relative font-mono text-sm">
            <button 
              onClick={() => setSelectedVerdict(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
            
            <div className="border-b border-gray-800 pb-4 mb-5">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">VERDICT ANALYSIS LOG</span>
              <h3 className="text-lg font-bold font-sans text-white mt-1">
                {selectedSession?.name}
              </h3>
              <p className="text-xs text-cyan-400 mt-1">{selectedSession?.type} Run</p>
            </div>

            {/* Timeline */}
            <div className="space-y-4 mb-6">
              <h4 className="text-[10px] text-gray-500 uppercase tracking-wider font-bold mb-3">Evaluation Checkpoint Timeline</h4>
              
              <div className="relative pl-6 border-l border-gray-800 space-y-4 ml-2">
                {timelineDetails.map((chk, index) => (
                  <div key={index} className="relative">
                    {/* Circle Status Indicator */}
                    <span className={`absolute left-0 -translate-x-[29px] translate-y-1 w-3 h-3 rounded-full border-2 bg-gray-900 ${
                      chk.status === 'PASS' ? 'border-green-500' :
                      chk.status === 'PARTIAL' ? 'border-yellow-500' : 'border-red-500'
                    }`}></span>

                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-white">{chk.name}</span>
                      <span className="text-gray-500 flex items-center gap-1"><Clock size={10} /> {chk.time}</span>
                    </div>
                    <p className="text-[11px] text-gray-400 mt-1 font-sans leading-relaxed">{chk.reason}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Related Evidence Link */}
            <div className="bg-gray-950/60 border border-gray-850 p-4 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Related Forensic Evidence</h4>
                <button 
                  onClick={() => {
                    setSelectedVerdict(null);
                    navigate('/evidence');
                  }}
                  className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-1"
                >
                  Go to Evidence Hub <ChevronRight size={12} />
                </button>
              </div>

              <div className="space-y-2">
                {sessionEvidences.length === 0 ? (
                  <p className="text-xs text-gray-500 italic font-sans">No forensic evidence log registered for this simulation session.</p>
                ) : (
                  sessionEvidences.map(ev => (
                    <div key={ev.id} className="flex items-center gap-2 text-xs bg-gray-900 p-2 rounded border border-gray-800/80">
                      <Database className="text-cyan-400 w-3.5 h-3.5 shrink-0" />
                      <span className="text-gray-300 font-bold font-sans">[{ev.artifact_type?.toUpperCase()}]</span>
                      <span className="text-gray-400 truncate flex-1 font-sans">{ev.content?.slice(0, 60)}</span>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-5 mt-5 border-t border-gray-800">
              <button 
                onClick={() => setSelectedVerdict(null)}
                className="bg-gray-850 hover:bg-gray-800 text-gray-300 font-mono text-xs uppercase px-5 py-2.5 rounded-lg border border-gray-750 transition-colors"
              >
                CLOSE WINDOW
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Verdicts;
