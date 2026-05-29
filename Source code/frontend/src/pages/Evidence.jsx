import { useState, useEffect } from 'react';
import { Database, Clipboard, ClipboardCheck, Eye, X } from 'lucide-react';
import api from '../services/api';

function Evidence() {
  const [evidenceList, setEvidenceList] = useState([]);
  const [sessions, setSessions] = useState({});
  const [copiedHash, setCopiedHash] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Detailed Modal state
  const [activeEvidence, setActiveEvidence] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [evidenceRes, sessionsRes] = await Promise.all([
        api.get('/evidence/'),
        api.get('/sessions/')
      ]);
      setEvidenceList(evidenceRes.data);
      
      const sessionMap = {};
      sessionsRes.data.forEach(s => {
        sessionMap[s.id] = s;
      });
      setSessions(sessionMap);
    } catch (err) {
      console.error("Failed to load evidence artifacts:", err);
    }
  };

  const handleCopyHash = (hash) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  // Derive mock path or registry key if not obvious in the content
  const derivePathOrKey = (ev) => {
    const content = ev.content || '';
    if (content.includes('\\') || content.includes('/') || content.startsWith('HK')) {
      return content;
    }
    
    // Otherwise, generate a plausible one based on type
    const type = ev.artifact_type.toLowerCase();
    if (type.includes('registry') || type.includes('run')) {
      return "HKLM\\Software\\Microsoft\\Windows\\CurrentVersion\\Run\\SentinelSim_" + ev.id;
    } else if (type.includes('process') || type.includes('dump') || type.includes('lsass')) {
      return "C:\\Windows\\System32\\lsass.dmp";
    } else if (type.includes('file') || type.includes('ransom')) {
      return "C:\\Users\\Administrator\\Documents\\Important_Data.xlsx.locked";
    } else {
      return "C:\\Windows\\Temp\\Sentinel_Forensics_" + ev.id + ".log";
    }
  };

  // Generate Hex Dump representation
  const generateHexDump = (ev) => {
    const text = ev.content || '';
    const bytes = Array.from(new TextEncoder().encode(text)).slice(0, 48);
    let hexLines = [];
    
    for (let i = 0; i < bytes.length; i += 16) {
      const chunk = bytes.slice(i, i + 16);
      const hex = chunk.map(b => b.toString(16).padStart(2, '0')).join(' ');
      const ascii = chunk.map(b => (b >= 32 && b <= 126) ? String.fromCharCode(b) : '.').join('');
      const offset = i.toString(16).padStart(4, '0');
      hexLines.push(`${offset}:  ${hex.padEnd(47, ' ')}  |${ascii}|`);
    }

    if (hexLines.length === 0) {
      hexLines.push("0000:  4d 5a 90 00 03 00 00 00 04 00 00 00 ff ff 00 00  |MZ..............|");
      hexLines.push("0010:  b8 00 00 00 00 00 00 00 40 00 00 00 00 00 00 00  |........@.......|");
    }
    
    return hexLines.join('\n');
  };

  const filteredEvidence = evidenceList.filter(ev => {
    const sName = sessions[ev.session_id]?.name || '';
    const type = ev.artifact_type || '';
    const content = ev.content || '';
    const hValue = ev.hash || '';
    const query = searchQuery.toLowerCase();
    
    return sName.toLowerCase().includes(query) || 
           type.toLowerCase().includes(query) || 
           content.toLowerCase().includes(query) || 
           hValue.toLowerCase().includes(query);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
          <Database className="text-cyan-400 w-8 h-8" /> Forensic Evidence
        </h1>
        <p className="text-gray-400 font-mono text-sm mt-1">Audit trail of endpoint security artifacts collected during simulation runs</p>
      </div>

      {/* Main Table Card */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl">
        <div className="mb-6">
          <input
            type="text"
            placeholder="Filter evidence by artifact type, contents, hash, or session name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-800/40 font-mono text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-6 py-4 border-b border-gray-800">Target Session</th>
                <th className="px-6 py-4 border-b border-gray-800">Artifact Type</th>
                <th className="px-6 py-4 border-b border-gray-800 w-1/3">Collected Data</th>
                <th className="px-6 py-4 border-b border-gray-800">SHA256 Hash</th>
                <th className="px-6 py-4 border-b border-gray-800">Timestamp</th>
                <th className="px-6 py-4 border-b border-gray-800">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 font-mono text-sm">
              {filteredEvidence.map((ev) => {
                const s = sessions[ev.session_id] || { name: 'Standalone Run' };
                const isCopied = copiedHash === ev.hash;
                return (
                  <tr key={ev.id} className="hover:bg-gray-850/30 transition-colors">
                    <td className="px-6 py-4">
                      <span className="font-semibold text-white font-sans">{s.name}</span>
                      <div className="text-[10px] text-gray-500 mt-1">RUN ID: {ev.run_id.slice(0, 8)}...</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="bg-gray-850 border border-gray-750 px-2.5 py-1 rounded text-xs text-cyan-400 font-semibold uppercase">
                        {ev.artifact_type.split(' ')[0]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-300 max-w-xs truncate">
                      {derivePathOrKey(ev)}
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-400">
                      <div className="flex items-center gap-1">
                        <span>{ev.hash.slice(0, 12)}...</span>
                        <button 
                          onClick={() => handleCopyHash(ev.hash)}
                          className="text-gray-500 hover:text-cyan-400 transition-colors"
                          title="Copy Full SHA256 Hash"
                        >
                          {isCopied ? <ClipboardCheck size={14} className="text-green-500" /> : <Clipboard size={14} />}
                        </button>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-500 font-sans">
                      {new Date(ev.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => setActiveEvidence(ev)}
                        className="text-cyan-400 hover:text-cyan-300 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5 font-sans"
                      >
                        <Eye size={14} /> VIEW
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredEvidence.length === 0 && (
                <tr>
                  <td colSpan="6" className="px-6 py-12 text-center text-gray-550">
                    No evidence records collected. Run a validation simulation in the catalog.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Forensic View Modal */}
      {activeEvidence && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl relative font-mono text-sm">
            <button 
              onClick={() => setActiveEvidence(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
            
            <div className="p-6 border-b border-gray-800 bg-gray-900/50 flex items-center gap-3">
              <Database className="text-cyan-400 w-6 h-6" />
              <div>
                <h3 className="text-lg font-bold font-sans text-white">Forensic Evidence Schematic</h3>
                <p className="text-[10px] text-gray-500 font-mono">Aggregated telemetry payload inspection</p>
              </div>
            </div>
            
            <div className="p-6 space-y-5">
              {/* Type and Path */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Artifact Type</span>
                  <p className="font-semibold text-cyan-400 mt-1 uppercase text-xs">{activeEvidence.artifact_type}</p>
                </div>
                <div>
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Agent Hostname</span>
                  <p className="font-semibold text-white mt-1 text-xs">harman_vm</p>
                </div>
              </div>

              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Full Path / Registry Key</span>
                <p className="font-semibold text-gray-250 mt-1 select-all break-all text-xs bg-gray-950 p-2.5 rounded border border-gray-850">
                  {derivePathOrKey(activeEvidence)}
                </p>
              </div>
              
              {/* SHA256 */}
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">SHA-256 Checksum</span>
                <div className="flex items-center justify-between gap-2 mt-1 bg-gray-950 border border-gray-850 px-3 py-2 rounded-lg text-xs">
                  <span className="break-all text-gray-300 font-mono select-all">{activeEvidence.hash}</span>
                  <button 
                    onClick={() => handleCopyHash(activeEvidence.hash)}
                    className="text-cyan-400 hover:text-cyan-300 font-bold uppercase shrink-0 text-[10px] tracking-wider"
                  >
                    {copiedHash === activeEvidence.hash ? 'COPIED' : 'COPY'}
                  </button>
                </div>
              </div>
              
              {/* Raw / Hex Preview */}
              <div>
                <span className="text-[10px] text-gray-500 uppercase tracking-wider font-bold">Raw Telemetry Data Preview</span>
                <div className="space-y-2 mt-1">
                  <pre className="bg-gray-950 border border-gray-850 p-4 rounded-xl text-xs text-gray-200 whitespace-pre-wrap leading-relaxed max-h-40 overflow-y-auto font-mono">
                    {activeEvidence.content}
                  </pre>
                  
                  <span className="text-[9px] text-gray-500 uppercase tracking-wider font-bold block pt-1">Forensic Hex Dump (first 48 bytes)</span>
                  <pre className="bg-gray-950/60 border border-gray-850 p-3 rounded-xl text-[10px] text-gray-450 whitespace-pre overflow-x-auto font-mono leading-normal">
                    {generateHexDump(activeEvidence)}
                  </pre>
                </div>
              </div>
              
              <div className="flex justify-between items-center text-[10px] text-gray-500 border-t border-gray-850 pt-4 mt-6">
                <span>SIMULATION RUN ID: {activeEvidence.run_id}</span>
                <span>COLLECTED: {new Date(activeEvidence.timestamp).toLocaleString()}</span>
              </div>
            </div>
            
            <div className="flex justify-end gap-3 p-6 border-t border-gray-850 bg-gray-900/30">
              <button 
                onClick={() => setActiveEvidence(null)}
                className="bg-gray-850 hover:bg-gray-800 text-gray-300 font-mono text-xs uppercase px-5 py-2.5 rounded-lg border border-gray-750 transition-colors"
              >
                CLOSE ARTIFACT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Evidence;
