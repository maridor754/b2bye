import type { HiddenOffer } from './types';

/** Content script -> background: number of offers hidden in the sender's tab (for the badge). */
export interface PageHiddenMessage {
  type: 'b2bye:page-hidden';
  count: number;
}

/** Popup -> content script: describe what happened on this page. */
export interface GetPageStateMessage {
  type: 'b2bye:get-page-state';
}

export interface PageState {
  siteId: string;
  siteName: string;
  enabled: boolean;
  hidden: HiddenOffer[];
}

export type Message = PageHiddenMessage | GetPageStateMessage;

export const isMessage = (value: unknown): value is Message =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as { type?: unknown }).type === 'string' &&
  (value as { type: string }).type.startsWith('b2bye:');
