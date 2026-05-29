export interface User {
  id: number;
  username: string;
  role: 'Admin' | 'Analyst' | 'Viewer';
}

export type SessionStatus = 'Pending' | 'Running' | 'Completed' | 'Failed';

export interface ExpectedRule {
  id: number;
  session_id: number;
  rule_id: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  mitre: string;
}

export interface Alert {
  id: number;
  session_id?: number;
  rule_id: string;
  description: string;
  level: number;
  timestamp: string;
  agent: string;
}

export interface CheckpointStatuses {
  pre_check: 'PASS' | 'PARTIAL' | 'FAIL' | 'NOT RUN';
  execution: 'PASS' | 'PARTIAL' | 'FAIL' | 'NOT RUN';
  telemetry: 'PASS' | 'PARTIAL' | 'FAIL' | 'NOT RUN';
  detection: 'PASS' | 'PARTIAL' | 'FAIL' | 'NOT RUN';
  response: 'PASS' | 'PARTIAL' | 'FAIL' | 'NOT RUN';
}

export interface Verdict {
  id: number;
  session_id: number;
  run_id: string;
  checkpoint_statuses: CheckpointStatuses;
  final_status: 'PASS' | 'PARTIAL' | 'FAIL' | 'NOT RUN';
}

export interface Evidence {
  id: number;
  session_id?: number;
  run_id: string;
  artifact_type: string;
  content: string;
  hash: string;
  timestamp: string;
}

export interface WazuhConfig {
  id: number;
  api_url: string;
  username: string;
  agent_filter?: string;
}

export interface MITRETechnique {
  technique: string;
  name: string;
  count: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
}
