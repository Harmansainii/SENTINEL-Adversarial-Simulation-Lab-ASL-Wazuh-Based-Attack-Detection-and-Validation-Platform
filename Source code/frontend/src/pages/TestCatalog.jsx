import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  BookOpen, Play, ShieldAlert, Cpu, Terminal, Key, ShieldOff, Search, Network, Zap 
} from 'lucide-react';
import api from '../services/api';

function TestCatalog() {
  const navigate = useNavigate();
  const [runningId, setRunningId] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);

  const scenarios = [
    {
      id: 'ransomware',
      name: 'Ransomware Simulation (T1486)',
      type: 'Ransomware (T1486)',
      description: 'Simulates local encryption behavior, shadow copy deletion, and ransom note creation on an endpoint agent.',
      difficulty: 'High',
      complexity: 'Advanced',
      icon: ShieldAlert,
      iconColor: 'text-red-500',
      presets: [
        { rule_id: "92032", description: "Suspicious PowerShell command execution.", severity: "critical", mitre: "T1059.001" },
        { rule_id: "60122", description: "Logon failure - unknown user or bad password.", severity: "high", mitre: "T1110" },
        { rule_id: "1002", description: "Unknown problem somewhere in the system.", severity: "low", mitre: "T1082" }
      ]
    },
    {
      id: 'credential_dumping',
      name: 'OS Credential Dumping (T1003)',
      type: 'Credential Dumping (T1003)',
      description: 'Simulates memory reading actions targeting lsass.exe to dump plaintext passwords or NTLM hashes.',
      difficulty: 'Medium',
      complexity: 'Intermediate',
      icon: Key,
      iconColor: 'text-yellow-400',
      presets: [
        { rule_id: "60122", description: "Logon failure - unknown user or bad password.", severity: "high", mitre: "T1110" },
        { rule_id: "92032", description: "Suspicious PowerShell command execution.", severity: "critical", mitre: "T1059.001" },
      ]
    },
    {
      id: 'brute_force',
      name: 'SSH Brute Force Attack (T1110)',
      type: 'Brute Force (T1110)',
      description: 'Simulates automated dictionary attacks targeting SSH authentication endpoints with random credentials.',
      difficulty: 'Low',
      complexity: 'Basic',
      icon: Terminal,
      iconColor: 'text-green-400',
      presets: [
        { rule_id: "5710", description: "SSHD attempted login by invalid user.", severity: "medium", mitre: "T1110" },
        { rule_id: "60122", description: "Logon failure - unknown user or bad password.", severity: "high", mitre: "T1110" },
      ]
    },
    {
      id: 'impair_defenses',
      name: 'Impair Active Defenses (T1562)',
      type: 'Impair Defenses (T1562)',
      description: 'Simulates disabling firewall rules, turning off endpoint agent services, and deleting syslog forwarding rules.',
      difficulty: 'Critical',
      complexity: 'Advanced',
      icon: ShieldOff,
      iconColor: 'text-red-600',
      presets: [
        { rule_id: "92032", description: "Suspicious PowerShell command execution.", severity: "critical", mitre: "T1059.001" },
        { rule_id: "1002", description: "Unknown problem somewhere in the system.", severity: "low", mitre: "T1082" },
      ]
    },
    // 6 New Scenarios
    {
      id: 'rdp_brute_force',
      name: 'RDP Brute Force (T1110)',
      type: 'RDP Brute Force (T1110)',
      description: 'Automated password spraying and remote dictionary attack targeting RDP port 3389 authentication endpoints.',
      difficulty: 'Medium',
      complexity: 'Intermediate',
      icon: Key,
      iconColor: 'text-yellow-400',
      presets: [
        { rule_id: "60122", description: "Logon failure - unknown user or bad password.", severity: "high", mitre: "T1110" },
        { rule_id: "18152", description: "SSHD attempted login by invalid user.", severity: "medium", mitre: "T1078" },
        { rule_id: "60204", description: "Multiple login failures on RDP interface", severity: "high", mitre: "T1110" }
      ]
    },
    {
      id: 'registry_persistence',
      name: 'Registry Persistence (T1547)',
      type: 'Registry Persistence (T1547)',
      description: 'Malicious registry run key creation and modifications executing payload binaries via WMIExec.',
      difficulty: 'Medium',
      complexity: 'Intermediate',
      icon: Cpu,
      iconColor: 'text-yellow-400',
      presets: [
        { rule_id: "92203", description: "Registry modification via suspicious script", severity: "high", mitre: "T1547" },
        { rule_id: "13", description: "File created in system startup folder", severity: "medium", mitre: "T1060" },
        { rule_id: "4657", description: "Malicious Registry Run Key Creation", severity: "medium", mitre: "T1547" }
      ]
    },
    {
      id: 'system_discovery',
      name: 'System Discovery - Caldera (T1082)',
      type: 'System Discovery (T1082)',
      description: 'System environment enumeration and active system profiling using Caldera agent discovery abilities.',
      difficulty: 'Low',
      complexity: 'Basic',
      icon: Search,
      iconColor: 'text-green-400',
      presets: [
        { rule_id: "92200", description: "System profiling tools executed", severity: "low", mitre: "T1082" },
        { rule_id: "61613", description: "Local user account discovery", severity: "low", mitre: "T1033" },
        { rule_id: "61614", description: "Local administrator group query", severity: "medium", mitre: "T1087" }
      ]
    },
    {
      id: 'lateral_movement',
      name: 'Lateral Movement PSExec (T1021)',
      type: 'Lateral Movement (T1021)',
      description: 'Remote service execution and lateral credential hops using Impacket PSExec or WMIExec command channels.',
      difficulty: 'High',
      complexity: 'Advanced',
      icon: Zap,
      iconColor: 'text-orange-500',
      presets: [
        { rule_id: "7045", description: "Service installed in the system", severity: "medium", mitre: "T1021" },
        { rule_id: "4624", description: "Successful logon with elevated tokens", severity: "low", mitre: "T1078" },
        { rule_id: "7036", description: "Remote execution service active", severity: "high", mitre: "T1569" }
      ]
    },
    {
      id: 'defense_evasion',
      name: 'Defense Evasion (T1562)',
      type: 'Defense Evasion (T1562)',
      description: 'Disables active Windows Defender firewall rules, anti-malware services, and local security event auditing.',
      difficulty: 'High',
      complexity: 'Advanced',
      icon: ShieldOff,
      iconColor: 'text-orange-500',
      presets: [
        { rule_id: "5001", description: "Windows Defender anti-spyware disabled", severity: "critical", mitre: "T1562" },
        { rule_id: "2003", description: "Firewall rules disabled on interface", severity: "high", mitre: "T1562" },
        { rule_id: "4719", description: "System audit policy altered", severity: "high", mitre: "T1562" }
      ]
    },
    {
      id: 'network_recon',
      name: 'Network Reconnaissance (T1046)',
      type: 'Network Recon (T1046)',
      description: 'Aggressive nmap host mapping, service scanning, and network asset vulnerability checking.',
      difficulty: 'Low',
      complexity: 'Basic',
      icon: Network,
      iconColor: 'text-green-400',
      presets: [
        { rule_id: "40101", description: "Nmap port scan alert", severity: "medium", mitre: "T1046" },
        { rule_id: "40111", description: "Aggressive network host scan", severity: "medium", mitre: "T1595" },
        { rule_id: "5156", description: "Windows Firewall blocked outbound traffic", severity: "low", mitre: "T1046" }
      ]
    }
  ];

  const showToast = (message) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage(null), 5000);
  };

  const handleRunSimulation = async (scenario) => {
    setRunningId(scenario.id);
    showToast(`Initializing simulation run for ${scenario.name}...`);
    try {
      // 1. Create Session
      const sessionName = `${scenario.type} Run - ${new Date().toLocaleTimeString()}`;
      const sessionRes = await api.post('/sessions/', {
        name: sessionName,
        type: scenario.type
      });
      const sessionId = sessionRes.data.id;
      
      // 2. Add Expected Rules
      showToast(`Loading expected rules for session ${sessionId}...`);
      for (const rule of scenario.presets) {
        await api.post(`/rules/${sessionId}`, rule);
      }
      
      // 3. Poll Alerts from Wazuh (mock/real)
      showToast(`Polling Wazuh telemetry for session ${sessionId}...`);
      await api.post(`/alerts/poll/${sessionId}`);
      
      // 4. Run Verdict Engine
      showToast(`Running validation checks and verdict rules...`);
      await api.post(`/validate/${sessionId}`);
      
      showToast(`Validation complete. Redirecting...`);
      navigate('/sessions');
    } catch (err) {
      console.error(err);
      showToast("Error: Simulation execution failed.");
    } finally {
      setRunningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
            <BookOpen className="text-purple-500 w-8 h-8" /> Test Catalog
          </h1>
          <p className="text-gray-400 font-mono text-sm mt-1">Pre-loaded simulation scenarios for active validation</p>
        </div>
      </div>

      {toastMessage && (
        <div className="fixed bottom-6 right-6 bg-gray-900 border border-cyan-500/30 shadow-[0_0_20px_rgba(0,229,255,0.2)] text-white px-5 py-3 rounded-xl font-mono text-sm z-50 animate-bounce">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-cyan-400 rounded-full animate-ping"></span>
            <span>{toastMessage}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {scenarios.map((sc) => {
          const Icon = sc.icon;
          const isThisRunning = runningId === sc.id;
          return (
            <div 
              key={sc.id} 
              className={`bg-gray-900 border border-gray-800 rounded-xl p-6 relative overflow-hidden transition-all duration-300 flex flex-col justify-between hover:border-gray-700 shadow-lg`}
            >
              <div>
                <div className="flex justify-between items-start mb-4">
                  <div className={`p-3 bg-gray-800 rounded-lg ${sc.iconColor}`}>
                    <Icon size={24} />
                  </div>
                  <span className={`px-2 py-1 rounded text-xs font-mono border ${
                    sc.difficulty === 'Critical' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                    sc.difficulty === 'High' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                    sc.difficulty === 'Medium' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                    'bg-green-500/10 text-green-400 border-green-500/20'
                  }`}>
                    {sc.difficulty.toUpperCase()} DIFFICULTY
                  </span>
                </div>

                <h3 className="text-lg font-bold text-white mb-2 font-sans">{sc.name}</h3>
                <p className="text-gray-400 text-sm mb-4 leading-relaxed font-sans">{sc.description}</p>

                <div className="space-y-2 mb-6">
                  <p className="text-xs font-mono text-gray-500 uppercase tracking-wide">EXPECTED MITRE RULES:</p>
                  <div className="flex flex-wrap gap-2">
                    {sc.presets.map((p, idx) => (
                      <span key={idx} className="bg-gray-800 border border-gray-750 px-2 py-1 rounded text-xs font-mono text-cyan-400">
                        {p.mitre} ({p.rule_id})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-800 pt-4 flex items-center justify-between">
                <span className="text-xs font-mono text-gray-500">Complexity: {sc.complexity}</span>
                <button
                  onClick={() => handleRunSimulation(sc)}
                  disabled={runningId !== null}
                  className="flex items-center gap-2 bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs uppercase tracking-wider px-4 py-2.5 rounded-lg transition-all shadow-[0_0_10px_rgba(0,229,255,0.1)] hover:shadow-[0_0_15px_rgba(0,229,255,0.3)] disabled:opacity-50"
                >
                  <Play size={12} className={isThisRunning ? 'animate-spin' : ''} />
                  {isThisRunning ? 'RUNNING...' : 'LAUNCH TEST'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default TestCatalog;
