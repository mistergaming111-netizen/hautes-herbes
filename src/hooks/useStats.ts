import { useEffect, useState } from 'react';
import { loadStats, onStatsChange, type GlobalStats } from '../lib/storage';

export function useStats(): GlobalStats {
  const [s, setS] = useState(loadStats);
  useEffect(() => onStatsChange(() => setS(loadStats())), []);
  return s;
}
