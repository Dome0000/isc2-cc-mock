import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { WidgetProps } from './types';

export type WidgetKey =
  | 'risk-matrix-sim'
  | 'bcp-drp-timeline'
  | 'iam-model-matcher'
  | 'osi-explorer'
  | 'cloud-shared-resp'
  | 'crypto-key-flow'
  | 'inline-check';

export const WIDGET_REGISTRY: Record<WidgetKey, LazyExoticComponent<ComponentType<WidgetProps>>> = {
  'risk-matrix-sim': lazy(() => import('./RiskMatrixSimWidget')),
  'bcp-drp-timeline': lazy(() => import('./BcpDrpTimelineWidget')),
  'iam-model-matcher': lazy(() => import('./IamModelMatcherWidget')),
  'osi-explorer': lazy(() => import('./OsiExplorerWidget')),
  'cloud-shared-resp': lazy(() => import('./CloudSharedRespWidget')),
  'crypto-key-flow': lazy(() => import('./CryptoKeyFlowWidget')),
  'inline-check': lazy(() => import('./InlineCheckWidget')),
};

export function isRegisteredWidget(id: string): id is WidgetKey {
  return Object.prototype.hasOwnProperty.call(WIDGET_REGISTRY, id);
}
