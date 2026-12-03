import type { NavSection } from '../components/AppNavigation';
import type { DesignTemplate, StudioCapability } from '../types/project';

interface ExplorePageProps {
  isDarkTheme: boolean;
  isServerAiReady: boolean;
  isBusy: boolean;
  onNavigate: (section: NavSection) => void;
  onToggleTheme: () => void;
  onInspectWebExample: (template: DesignTemplate) => Promise<void>;
  onInspect3dExample: (blueprint: never) => Promise<void>;
  onUseAsInspiration: (prompt: string, capability: StudioCapability) => void;
}

/** Legacy Explore route is intentionally disabled while Zuno focuses on website creation. */
export function ExplorePage(_props: ExplorePageProps) {
  return null;
}
