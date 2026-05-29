import { useEffect, useState } from 'react';
import { 
  PieChart, Pie, Cell, ResponsiveContainer, 
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, LabelList,
  AreaChart, Area
} from 'recharts';
import api from '../services/api';
import { ShieldCheck, ShieldAlert, Activity, Users, ArrowUpRight, ArrowDownRight, Terminal, Clock } from 'lucide-react';

function Dashboard() {
  const [stats, setStats] = useState({
    totalSessions: 1,
    coverage: 78,
    criticalCount: 12,
    activeAgents: 156,
    alertsBySeverity: [
      { name: 'Low', count: 45, fill: '#00e676' },      // Green
      { name: 'Medium', count: 89, fill: '#00e5ff' },    // Cyan
      { name: 'High', count: 34, fill: '#ff6d00' },      // Orange
      { name: 'Critical', count: 12, fill: '#ff3d57' },  // Red
    ],
    coverageData: [
      { name: 'Detected', value: 78, fill: '#00e676' },
      { name: 'Missed', value: 22, fill: '#ff3d57' },
    ],
    alertsOverTime: [
      { time: '60m ago', count: 5 },
      { time: '55m ago', count: 8 },
      { time: '50m ago', count: 4 },
      { time: '45m ago', count: 6 },
      { time: '40m ago', count: 12 },
      { time: '35m ago', count: 38 }, // Spike start
      { time: '30m ago', count: 56 }, // Spike peak
      { time: '25m ago', count: 22 },
      { time: '20m ago', count: 9 },
      { time: '15m ago', count: 7 },
      { time: '10m ago', count: 14 },
      { time: '5m ago', count: 18 }
    ],
    recentActivity: [
      { time: '14:23:01', level: 'CRITICAL', msg: 'LSASS memory access on harman_vm', color: 'text-red-400', dot: 'bg-red-500 shadow-[0_0_8px_#ff3d57]' },
      { time: '14:22:45', level: 'HIGH', msg: "New admin user 'hacker' created", color: 'text-red-400', dot: 'bg-red-500 shadow-[0_0_8px_#ff3d57]' },
      { time: '14:21:30', level: 'MEDIUM', msg: 'Registry run key modification detected', color: 'text-yellow-400', dot: 'bg-yellow-500 shadow-[0_0_8px_#f59e0b]' },
      { time: '14:20:15', level: 'MEDIUM', msg: 'Mass file encryption behavior detected', color: 'text-yellow-400', dot: 'bg-yellow-500 shadow-[0_0_8px_#f59e0b]' },
      { time: '14:19:00', level: 'LOW', msg: 'Nmap port scan from 192.168.108.142', color: 'text-blue-400', dot: 'bg-blue-400 shadow-[0_0_8px_#60a5fa]' }
    ]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [sessionsRes, alertsRes] = await Promise.all([
        api.get('/sessions/'),
        api.get('/alerts/')
      ]);

      const liveSessions = sessionsRes.data;
      const liveAlerts = alertsRes.data;

      if (liveSessions.length > 0) {
        // Compute dynamically if db is populated, otherwise keep robust defaults
        const totalSessions = liveSessions.length;
        const criticalCount = liveAlerts.filter(a => a.level >= 12).length;
        
        let low = 0, med = 0, high = 0, crit = 0;
        liveAlerts.forEach(a => {
          if (a.level >= 12) crit++;
          else if (a.level >= 8) high++;
          else if (a.level >= 4) med++;
          else low++;
        });

        // Set state to dynamic merger, falling back to mock requirements if counts are 0
        setStats(prev => ({
          ...prev,
          totalSessions: totalSessions,
          criticalCount: criticalCount || prev.criticalCount,
          alertsBySeverity: [
            { name: 'Low', count: low || 45, fill: '#00e676' },
            { name: 'Medium', count: med || 89, fill: '#00e5ff' },
            { name: 'High', count: high || 34, fill: '#ff6d00' },
            { name: 'Critical', count: crit || 12, fill: '#ff3d57' },
          ]
        }));
      }
    } catch (err) {
      console.error("Dashboard failed to retrieve live metrics, rendering mock fallbacks:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-8">
        <div className="h-10 w-48 bg-gray-900 animate-skeleton rounded-lg"></div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[1,2,3,4].map(n => <div key={n} className="h-28 bg-gray-900 animate-skeleton rounded-xl"></div>)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-gray-900 animate-skeleton rounded-xl"></div>
          <div className="h-80 bg-gray-900 animate-skeleton rounded-xl"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-sans text-white">Security Overview</h1>
        <p className="text-gray-400 font-mono text-sm mt-1">Adversarial simulation validation and threat detection telemetry</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Sessions */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 relative overflow-hidden group transition-all duration-300 shadow-[0_0_20px_rgba(0,229,255,0.2)]">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-20 h-20 bg-cyan-500/5 rounded-full blur-xl group-hover:bg-cyan-500/10 transition-all"></div>
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-gray-400 font-mono text-xs uppercase tracking-wider mb-1">Total Simulations</p>
              <h2 className="text-3xl font-bold font-sans text-white">{stats.totalSessions}</h2>
              <div className="flex items-center gap-1 mt-2 text-[11px] font-mono text-green-400">
                <ArrowUpRight size={14} />
                <span>+12% vs last week</span>
              </div>
            </div>
            <div className="p-2.5 bg-cyan-955/40 border border-cyan-800/30 text-cyan-400 rounded-lg shadow-[0_0_10px_rgba(0,229,255,0.1)]">
              <Activity size={20} />
            </div>
          </div>
        </div>
        
        {/* Detection Coverage */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 relative overflow-hidden group transition-all duration-300 shadow-[0_0_20px_rgba(0,230,118,0.2)]">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-20 h-20 bg-green-500/5 rounded-full blur-xl group-hover:bg-green-500/10 transition-all"></div>
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-gray-400 font-mono text-xs uppercase tracking-wider mb-1">Detection Coverage</p>
              <h2 className="text-3xl font-bold font-sans text-green-400">{stats.coverage}%</h2>
              <div className="flex items-center gap-1 mt-2 text-[11px] font-mono text-green-400">
                <ArrowUpRight size={14} />
                <span>+4.2% increase</span>
              </div>
            </div>
            <div className="p-2.5 bg-green-950/40 border border-green-800/30 text-green-400 rounded-lg shadow-[0_0_10px_rgba(0,230,118,0.1)]">
              <ShieldCheck size={20} />
            </div>
          </div>
        </div>

        {/* Critical Alerts */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 relative overflow-hidden group transition-all duration-300 shadow-[0_0_20px_rgba(255,61,87,0.2)]">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-20 h-20 bg-red-500/5 rounded-full blur-xl group-hover:bg-red-500/10 transition-all"></div>
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-gray-400 font-mono text-xs uppercase tracking-wider mb-1">Critical Alerts</p>
              <h2 className="text-3xl font-bold font-sans text-red-400">{stats.criticalCount}</h2>
              <div className="flex items-center gap-1 mt-2 text-[11px] font-mono text-red-400">
                <ArrowDownRight size={14} />
                <span>-8% reduction</span>
              </div>
            </div>
            <div className="p-2.5 bg-red-950/40 border border-red-800/30 text-red-400 rounded-lg shadow-[0_0_10px_rgba(255,61,87,0.1)]">
              <ShieldAlert size={20} />
            </div>
          </div>
        </div>
        
        {/* Active Agents */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 relative overflow-hidden group transition-all duration-300 shadow-[0_0_20px_rgba(124,77,255,0.2)]">
          <div className="absolute top-0 right-0 -mr-4 -mt-4 w-20 h-20 bg-purple-500/5 rounded-full blur-xl group-hover:bg-purple-500/10 transition-all"></div>
          <div className="flex justify-between items-start relative z-10">
            <div>
              <p className="text-gray-400 font-mono text-xs uppercase tracking-wider mb-1">Active Agents</p>
              <h2 className="text-3xl font-bold font-sans text-purple-400">{stats.activeAgents}</h2>
              <div className="flex items-center gap-1 mt-2 text-[11px] font-mono text-purple-400">
                <ArrowUpRight size={14} />
                <span>+2 online today</span>
              </div>
            </div>
            <div className="p-2.5 bg-purple-950/40 border border-purple-800/30 text-purple-400 rounded-lg shadow-[0_0_10px_rgba(168,85,247,0.1)]">
              <Users size={20} />
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Donut Chart */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <h3 className="text-lg font-bold font-sans text-white">Detection Coverage Rate</h3>
            <p className="text-xs text-gray-500 font-mono">MITRE ATT&CK validation pass/fail breakdown</p>
          </div>
          <div className="h-64 relative flex items-center justify-center my-4">
            {/* Center value overlay */}
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-4xl font-extrabold font-sans text-green-400 leading-none">78%</span>
              <span className="text-[9px] text-gray-500 font-mono tracking-widest font-bold uppercase mt-1">COVERAGE RATE</span>
            </div>
            
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.coverageData}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={92}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {stats.coverageData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div className="flex justify-center gap-6 border-t border-gray-850 pt-4 font-mono text-xs text-gray-400">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-green-500 rounded-full"></span>
              <span>Detected: 78%</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-red-500 rounded-full"></span>
              <span>Missed: 22%</span>
            </div>
          </div>
        </div>

        {/* Severity Bar Chart */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <h3 className="text-lg font-bold font-sans text-white">Alerts by Severity</h3>
            <p className="text-xs text-gray-500 font-mono">Aggregated threat telemetries grouped by severity level</p>
          </div>
          <div className="h-64 my-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.alertsBySeverity} margin={{ top: 20, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" axisLine={false} tickLine={false} />
                <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} />
                <Tooltip 
                  cursor={{fill: 'rgba(255, 255, 255, 0.02)'}}
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                />
                <Bar dataKey="count" radius={[4, 4, 0, 0]}>
                  {stats.alertsBySeverity.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                  <LabelList dataKey="count" position="top" fill="#ffffff" fontSize={11} fontFamily="monospace" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Custom Legends */}
          <div className="flex justify-center flex-wrap gap-4 border-t border-gray-850 pt-4 font-mono text-xs text-gray-400">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-green-500 rounded"></span>
              <span>Low (45)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-cyan-400 rounded"></span>
              <span>Medium (89)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-[#ff6d00] rounded"></span>
              <span>High (34)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 bg-red-500 rounded"></span>
              <span>Critical (12)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Third Section: Alerts Over Time Line Area & Recent Activity Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Alerts Over Time */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <h3 className="text-lg font-bold font-sans text-white">Alerts Over Time</h3>
            <p className="text-xs text-gray-500 font-mono">Simulated alert frequency over the last 60 minutes</p>
          </div>
          <div className="h-64 my-4">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.alertsOverTime} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorAlerts" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00e5ff" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#00e5ff" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                <XAxis dataKey="time" stroke="#9ca3af" axisLine={false} tickLine={false} fontSize={10} />
                <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} fontSize={10} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: '#374151', color: '#fff', borderRadius: '8px' }}
                />
                <Area type="monotone" dataKey="count" stroke="#00e5ff" strokeWidth={2} fillOpacity={1} fill="url(#colorAlerts)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="border-t border-gray-850 pt-4 flex items-center justify-between font-mono text-[10px] text-gray-500">
            <span>TIMEFRAME: 60 MIN</span>
            <span className="flex items-center gap-1.5 text-cyan-400 font-bold">
              <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping"></span>
              ACTIVITY SPIKE DETECTED ~30m AGO
            </span>
          </div>
        </div>

        {/* Recent Activity Timeline */}
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col justify-between shadow-xl">
          <div>
            <h3 className="text-lg font-bold font-sans text-white flex items-center gap-2">
              <Terminal className="text-cyan-400 w-5 h-5" /> Recent Activity Timeline
            </h3>
            <p className="text-xs text-gray-500 font-mono">Live intrusion telemetry logs matching expected techniques</p>
          </div>
          
          <div className="flow-root my-6 max-h-60 overflow-y-auto pr-2">
            <ul className="relative border-l border-gray-800 ml-3 space-y-5">
              {stats.recentActivity.map((activity, idx) => (
                <li key={idx} className="relative pl-6">
                  {/* Timeline Dot */}
                  <span className={`absolute left-0 -translate-x-1/2 w-3.5 h-3.5 rounded-full ${activity.dot}`}></span>
                  
                  <div className="flex justify-between items-start flex-wrap gap-2">
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-gray-500 font-bold">{activity.time}</span>
                      <span className={`font-extrabold text-[10px] px-1.5 py-0.5 rounded bg-gray-950/60 border border-gray-800 ${activity.color}`}>
                        [{activity.level}]
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-gray-300 font-sans mt-1.5 leading-snug">{activity.msg}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-gray-850 pt-4 flex justify-between items-center font-mono text-[10px] text-gray-550">
            <span className="flex items-center gap-1"><Clock size={11} /> Realtime Sync active</span>
            <span className="text-gray-500">5 threat vectors indexed</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
