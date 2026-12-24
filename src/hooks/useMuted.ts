import { setMuted, useMixer } from '../lib/mixer';

export function useMuted(): [boolean, (m: boolean) => void] {
  return [useMixer().muted, setMuted];
}
