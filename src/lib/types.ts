export type Language = 'en' | 'hi';

export type FlagStatus = 'normal' | 'high' | 'low' | 'critical';

export interface LabValue {
  name: string;
  value: number;
  unit: string;
  normalMin: number;
  normalMax: number;
  flag: FlagStatus;
}

export interface AnalysisResult {
  id: string;
  timestamp: string;
  language: Language;
  reportType: string;
  explanation: string;
  explanationHi?: string;
  labValues: LabValue[];
  flags: {
    status: FlagStatus;
    test: string;
    message: string;
    messageHi?: string;
  }[];
  advice: string;
  adviceHi?: string;
  riskScore: number; // 0-100
  patientDetails?: {
    name?: string;
    age?: string;
    gender?: string;
    date?: string;
  };
}
