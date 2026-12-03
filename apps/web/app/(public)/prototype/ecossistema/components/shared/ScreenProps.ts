import type { EcosystemSharedState, ScreenId } from '../../ecosystem-data';

export interface ScreenComponentProps {
  sharedState: EcosystemSharedState;
  onUpdateSharedState: (patch: Partial<EcosystemSharedState>) => void;
  reducedMotion: boolean;
  onToggleReducedMotion: (next: boolean) => void;
  onNavigate: (next: ScreenId) => void;
  onOpenTutor: (contextTitle: string, hint1: string, hint2: string, hint3: string) => void;
  onAnnounce: (msg: string) => void;
}
