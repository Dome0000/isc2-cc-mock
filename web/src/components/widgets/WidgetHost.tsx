import { Component, Suspense, type ReactNode } from 'react';
import { isRegisteredWidget, WIDGET_REGISTRY } from './WidgetRegistry';

interface WidgetHostProps {
  widgetId: string;
  config?: Record<string, unknown>;
  sectionId?: string;
  fallbackHtml?: string;
}

interface BoundaryProps {
  fallbackHtml?: string;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class WidgetErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallbackHtml) {
        return (
          <div
            className="academy-prose my-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4"
            dangerouslySetInnerHTML={{ __html: this.props.fallbackHtml }}
          />
        );
      }
      return (
        <div className="my-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4 text-xs text-[var(--muted)]">
          ไม่สามารถโหลด Interactive Widget ได้ชั่วคราว
        </div>
      );
    }
    return this.props.children;
  }
}

function WidgetSkeleton() {
  return (
    <div
      className="my-5 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-5"
      role="status"
      aria-label="กำลังโหลดกิจกรรมฝึกปฏิบัติ"
    >
      <div className="h-4 w-48 animate-pulse rounded bg-[var(--surface-3)]" />
      <div className="mt-3 h-28 w-full animate-pulse rounded-xl bg-[var(--surface-3)]/70" />
    </div>
  );
}

export function WidgetHost({ widgetId, config, sectionId, fallbackHtml }: WidgetHostProps) {
  if (!isRegisteredWidget(widgetId)) {
    if (!fallbackHtml) return null;
    return (
      <div
        className="academy-prose my-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-4"
        dangerouslySetInnerHTML={{ __html: fallbackHtml }}
      />
    );
  }

  const LazyWidget = WIDGET_REGISTRY[widgetId];

  return (
    <>
      <div className="no-print my-6">
        <WidgetErrorBoundary fallbackHtml={fallbackHtml}>
          <Suspense fallback={<WidgetSkeleton />}>
            <LazyWidget config={config} sectionId={sectionId} />
          </Suspense>
        </WidgetErrorBoundary>
      </div>
      {fallbackHtml && (
        <div
          className="hidden print:block academy-prose my-4"
          dangerouslySetInnerHTML={{ __html: fallbackHtml }}
        />
      )}
    </>
  );
}
