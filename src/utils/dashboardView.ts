import { File, Paths } from "expo-file-system";

/**
 * Main dashboard layout: 1 is the glass dashboard, 2–9 the wheel-style
 * dashes. A vertical swipe steps through them in this order, looping at
 * either end.
 */
export type DashboardView = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
const VIEWS: readonly DashboardView[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];
export const DASHBOARD_VIEW_COUNT = VIEWS.length;

/** The view `step` places after `view` (negative = before), wrapping at either end. */
export function stepDashboardView(view: DashboardView, step: number): DashboardView {
  const n = VIEWS.length;
  return VIEWS[(((VIEWS.indexOf(view) + step) % n) + n) % n];
}

const FILE_NAME = "dashboard-view.txt";

/**
 * The view last picked, so the dashboard reopens on it. Synchronous: it is
 * read once, for the first render, and the file holds a single character.
 * Any failure (first launch, web, no permission) falls back to View 1.
 */
export function loadDashboardView(): DashboardView {
  try {
    const file = new File(Paths.document, FILE_NAME);
    if (file.exists) {
      const saved = Number(file.textSync().trim());
      const view = VIEWS.find((v) => v === saved);
      if (view) return view;
    }
  } catch {
    // Fall through to the default.
  }
  return 1;
}

export function saveDashboardView(view: DashboardView) {
  try {
    const file = new File(Paths.document, FILE_NAME);
    if (!file.exists) file.create();
    file.write(String(view));
  } catch {
    // Not remembering the choice is harmless; the switch itself still works.
  }
}
