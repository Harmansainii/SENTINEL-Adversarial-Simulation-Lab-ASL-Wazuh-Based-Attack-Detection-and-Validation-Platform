import { useState, useEffect, useCallback } from 'react';
import { Shield, Plus, Upload, Trash2, Edit3, Search, X } from 'lucide-react';
import api from '../services/api';

function Rules() {
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState('');
  const [rules, setRules] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  
  // Modals state
  const [isAddEditOpen, setIsAddEditOpen] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [toast, setToast] = useState(null);

  // Form state
  const [editingRuleId, setEditingRuleId] = useState(null); // Null means adding new
  const [formData, setFormData] = useState({
    rule_id: '',
    description: '',
    severity: 'medium',
    mitre: ''
  });

  // Bulk state
  const [bulkInput, setBulkInput] = useState('');
  const [bulkFormat, setBulkFormat] = useState('json'); // 'json' or 'csv'

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  }, []);

  const fetchSessions = useCallback(async () => {
    try {
      const res = await api.get('/sessions/');
      setSessions(res.data);
      if (res.data.length > 0) {
        setSelectedSession(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
      showToast("Error: Failed to fetch sessions.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const fetchRules = useCallback(async (sessionId) => {
    try {
      const res = await api.get(`/rules/${sessionId}`);
      setRules(res.data);
    } catch (err) {
      console.error(err);
      showToast("Error: Failed to retrieve expected rules.");
    }
  }, [showToast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    if (selectedSession) {
      fetchRules(selectedSession);
    } else {
      setRules([]);
    }
  }, [selectedSession, fetchRules]);

  const addPresetRules = async () => {
    if (!selectedSession) return;
    const presets = [
      { rule_id: "1002", description: "Unknown problem somewhere in the system.", severity: "low", mitre: "T1082" },
      { rule_id: "5710", description: "SSHD attempted login by invalid user.", severity: "medium", mitre: "T1110" },
      { rule_id: "60122", description: "Logon failure - unknown user or bad password.", severity: "high", mitre: "T1110" },
      { rule_id: "92032", description: "Suspicious PowerShell command execution.", severity: "critical", mitre: "T1059.001" },
    ];
    
    try {
      for (const rule of presets) {
        // Simple check to avoid duplicates in current UI session
        if (!rules.some(r => r.rule_id === rule.rule_id)) {
          await api.post(`/rules/${selectedSession}`, rule);
        }
      }
      showToast("Preset rules loaded successfully.");
      fetchRules(selectedSession);
    } catch (err) {
      console.error(err);
      showToast("Error loading presets.");
    }
  };

  const handleOpenAdd = () => {
    setEditingRuleId(null);
    setFormData({
      rule_id: '',
      description: '',
      severity: 'medium',
      mitre: ''
    });
    setIsAddEditOpen(true);
  };

  const handleOpenEdit = (rule) => {
    setEditingRuleId(rule.id);
    setFormData({
      rule_id: rule.rule_id,
      description: rule.description,
      severity: rule.severity,
      mitre: rule.mitre
    });
    setIsAddEditOpen(true);
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      await api.delete(`/rules/rule/${ruleId}`);
      showToast("Expected rule deleted successfully.");
      fetchRules(selectedSession);
    } catch (err) {
      console.error(err);
      showToast("Error: Failed to delete expected rule.");
    }
  };

  const handleSaveRule = async (e) => {
    e.preventDefault();
    if (!selectedSession) return;

    try {
      if (editingRuleId) {
        await api.put(`/rules/rule/${editingRuleId}`, formData);
        showToast("Expected rule updated successfully.");
      } else {
        await api.post(`/rules/${selectedSession}`, formData);
        showToast("Expected rule added successfully.");
      }
      setIsAddEditOpen(false);
      fetchRules(selectedSession);
    } catch (err) {
      console.error(err);
      showToast("Error saving rule. Verify input.");
    }
  };

  const handleBulkUpload = async (e) => {
    e.preventDefault();
    if (!selectedSession || !bulkInput.trim()) return;

    let rulesToUpload = [];

    try {
      if (bulkFormat === 'json') {
        const parsed = JSON.parse(bulkInput);
        if (Array.isArray(parsed)) {
          rulesToUpload = parsed.map(r => ({
            rule_id: String(r.rule_id || ''),
            description: String(r.description || ''),
            severity: String(r.severity || 'medium').toLowerCase(),
            mitre: String(r.mitre || '')
          }));
        } else {
          throw new Error("JSON must be an array of objects.");
        }
      } else {
        // CSV parsing
        const lines = bulkInput.split('\n');
        lines.forEach(line => {
          if (!line.trim()) return;
          const parts = line.split(',');
          if (parts.length >= 4) {
            rulesToUpload.push({
              rule_id: parts[0].trim(),
              description: parts[1].trim(),
              severity: parts[2].trim().toLowerCase(),
              mitre: parts[3].trim()
            });
          }
        });
      }

      if (rulesToUpload.length === 0) {
        showToast("No valid rules identified. Check syntax.");
        return;
      }

      // Upload one by one
      for (const rule of rulesToUpload) {
        await api.post(`/rules/${selectedSession}`, rule);
      }

      showToast(`Successfully bulk imported ${rulesToUpload.length} rules!`);
      setIsBulkOpen(false);
      setBulkInput('');
      fetchRules(selectedSession);
    } catch (err) {
      console.error(err);
      showToast("Bulk import failed. Please verify format.");
    }
  };

  // Filter Rules
  const filteredRules = rules.filter(r => {
    const term = searchQuery.toLowerCase();
    return (
      r.rule_id.toLowerCase().includes(term) ||
      r.description.toLowerCase().includes(term) ||
      r.mitre.toLowerCase().includes(term) ||
      r.severity.toLowerCase().includes(term)
    );
  });

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-48 bg-gray-900 animate-skeleton rounded-lg"></div>
        <div className="h-64 w-full bg-gray-900 animate-skeleton rounded-xl"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold font-sans text-white flex items-center gap-3">
            <Shield className="text-cyan-400 w-8 h-8" /> Expected Rules Configuration
          </h1>
          <p className="text-gray-400 font-mono text-sm mt-1">Manage expected Wazuh alerts for adversarial detection checking</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={addPresetRules} 
            disabled={!selectedSession}
            className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-mono text-xs uppercase border border-gray-700 transition-colors disabled:opacity-40"
          >
            Load Presets
          </button>
          <button 
            onClick={handleOpenAdd} 
            disabled={!selectedSession}
            className="flex items-center gap-1.5 bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg font-mono text-xs uppercase transition-colors shadow-[0_0_10px_rgba(0,229,255,0.2)] disabled:opacity-40"
          >
            <Plus size={14} /> Add Rule
          </button>
          <button 
            onClick={() => setIsBulkOpen(true)} 
            disabled={!selectedSession}
            className="flex items-center gap-1.5 bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-mono text-xs uppercase border border-gray-700 transition-colors disabled:opacity-40"
          >
            <Upload size={14} /> Bulk Upload
          </button>
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-6 right-6 bg-gray-900 border border-cyan-500/30 shadow-[0_0_20px_rgba(0,229,255,0.2)] text-white px-5 py-3 rounded-xl font-mono text-sm z-50 animate-bounce">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-cyan-400 rounded-full animate-ping"></span>
            <span>{toast}</span>
          </div>
        </div>
      )}

      {/* Selector and Filter Row */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 shadow-2xl space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-gray-800 pb-6">
          <div className="w-full md:max-w-md">
            <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Target Simulation Session</label>
            <select 
              className="bg-gray-800 border border-gray-700 text-white rounded-lg px-4 py-2.5 w-full focus:outline-none focus:border-cyan-500 font-mono text-sm transition-colors"
              value={selectedSession}
              onChange={(e) => setSelectedSession(e.target.value)}
            >
              {sessions.map(s => (
                <option key={s.id} value={s.id}>{s.name} ({s.type.split(' ')[0]})</option>
              ))}
              {sessions.length === 0 && <option value="">No Simulation Sessions</option>}
            </select>
          </div>

          <div className="flex-1 md:max-w-sm relative">
            <label className="block text-xs font-mono text-gray-400 uppercase tracking-wider mb-2">Search & Filter Rules</label>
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

          <div className="text-right font-mono text-xs text-gray-400 shrink-0 self-center md:self-end">
            <span className="bg-gray-800 px-3 py-1.5 rounded-lg border border-gray-750">
              {filteredRules.length} rules configured
            </span>
          </div>
        </div>

        {/* Rules Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-800/40 font-mono text-xs uppercase tracking-wider text-gray-400">
              <tr>
                <th className="px-6 py-4 border-b border-gray-800">Rule ID</th>
                <th className="px-6 py-4 border-b border-gray-800">Description</th>
                <th className="px-6 py-4 border-b border-gray-800">Severity</th>
                <th className="px-6 py-4 border-b border-gray-800">MITRE Technique</th>
                <th className="px-6 py-4 border-b border-gray-800 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 font-mono text-sm">
              {filteredRules.map((rule) => (
                <tr key={rule.id} className="hover:bg-gray-850/20 transition-colors">
                  <td className="px-6 py-4 font-semibold text-cyan-400">{rule.rule_id}</td>
                  <td className="px-6 py-4 text-gray-300 font-sans">{rule.description}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-semibold capitalize border ${
                      rule.severity === 'critical' ? 'bg-red-500/10 text-red-400 border-red-500/20' :
                      rule.severity === 'high' ? 'bg-orange-500/10 text-orange-400 border-orange-500/20' :
                      rule.severity === 'medium' ? 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20' :
                      'bg-blue-500/10 text-blue-400 border-blue-500/20'
                    }`}>
                      {rule.severity}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-gray-450">{rule.mitre || 'N/A'}</td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center items-center gap-3">
                      <button 
                        onClick={() => handleOpenEdit(rule)}
                        className="text-cyan-400 hover:text-cyan-300 transition-colors"
                        title="Edit Rule"
                      >
                        <Edit3 size={15} />
                      </button>
                      <button 
                        onClick={() => handleDeleteRule(rule.id)}
                        className="text-red-400 hover:text-red-300 transition-colors"
                        title="Delete Rule"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRules.length === 0 && (
                <tr>
                  <td colSpan="5" className="px-6 py-12 text-center text-gray-550">
                    No matching detection rules configured for this simulation session.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {isAddEditOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl p-6 relative">
            <button 
              onClick={() => setIsAddEditOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
            <h3 className="text-lg font-bold font-sans text-white mb-4 flex items-center gap-2">
              <Shield className="text-cyan-400" size={20} />
              {editingRuleId ? 'Edit Expected Detection Rule' : 'Add Expected Detection Rule'}
            </h3>
            
            <form onSubmit={handleSaveRule} className="space-y-4 font-mono text-sm">
              <div>
                <label className="block text-xs text-gray-400 mb-1.5 uppercase">Rule ID (Wazuh / OSSEC ID)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 92032"
                  value={formData.rule_id}
                  onChange={(e) => setFormData({...formData, rule_id: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5 uppercase">Description</label>
                <input
                  type="text"
                  required
                  placeholder="Suspicious PowerShell command execution"
                  value={formData.description}
                  onChange={(e) => setFormData({...formData, description: e.target.value})}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 uppercase">Severity</label>
                  <select
                    value={formData.severity}
                    onChange={(e) => setFormData({...formData, severity: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 uppercase">MITRE Technique</label>
                  <input
                    type="text"
                    placeholder="e.g. T1059.001"
                    value={formData.mitre}
                    onChange={(e) => setFormData({...formData, mitre: e.target.value})}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <button 
                  type="button"
                  onClick={() => setIsAddEditOpen(false)}
                  className="bg-gray-850 hover:bg-gray-800 text-gray-300 text-xs px-4 py-2.5 rounded-lg border border-gray-750 transition-colors"
                >
                  CANCEL
                </button>
                <button 
                  type="submit"
                  className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs px-5 py-2.5 rounded-lg transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)]"
                >
                  {editingRuleId ? 'SAVE CHANGES' : 'ADD EXPECTATION'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk Upload Modal */}
      {isBulkOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-950/80 backdrop-blur-sm p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl p-6 relative font-mono text-sm">
            <button 
              onClick={() => setIsBulkOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X size={18} />
            </button>
            <h3 className="text-lg font-bold font-sans text-white mb-2 flex items-center gap-2">
              <Upload className="text-cyan-400" size={20} /> Bulk Upload Rules
            </h3>
            <p className="text-xs text-gray-400 mb-4 leading-relaxed font-sans">
              Paste a raw JSON array or CSV list of expected rules.
            </p>

            <form onSubmit={handleBulkUpload} className="space-y-4">
              <div className="flex items-center gap-4 bg-gray-850/50 p-2.5 rounded-lg border border-gray-800 mb-2">
                <label className="text-xs text-gray-400 uppercase">Input Format:</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                    <input 
                      type="radio" 
                      name="format" 
                      value="json"
                      checked={bulkFormat === 'json'}
                      onChange={() => setBulkFormat('json')}
                      className="text-cyan-500 focus:ring-0" 
                    /> JSON Array
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                    <input 
                      type="radio" 
                      name="format" 
                      value="csv"
                      checked={bulkFormat === 'csv'}
                      onChange={() => setBulkFormat('csv')}
                      className="text-cyan-500 focus:ring-0" 
                    /> CSV Format
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-400 mb-1.5 uppercase">
                  {bulkFormat === 'json' ? 'JSON Input (array of rules)' : 'CSV Input (rule_id,description,severity,mitre)'}
                </label>
                <textarea
                  required
                  rows="8"
                  placeholder={
                    bulkFormat === 'json' ? 
`[\n  {\n    "rule_id": "92032",\n    "description": "Suspicious PowerShell command",\n    "severity": "critical",\n    "mitre": "T1059.001"\n  }\n]` 
: 
`92032,Suspicious PowerShell command,critical,T1059.001\n5710,SSHD failed password,medium,T1110`
                  }
                  value={bulkInput}
                  onChange={(e) => setBulkInput(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg p-3 text-white focus:outline-none focus:border-cyan-500 text-xs font-mono leading-relaxed"
                ></textarea>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <button 
                  type="button"
                  onClick={() => setIsBulkOpen(false)}
                  className="bg-gray-850 hover:bg-gray-800 text-gray-300 text-xs px-4 py-2.5 rounded-lg border border-gray-750 transition-colors"
                >
                  CANCEL
                </button>
                <button 
                  type="submit"
                  className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs px-5 py-2.5 rounded-lg transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)]"
                >
                  BULK IMPORT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Rules;
