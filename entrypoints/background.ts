import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { registerBadge, type BadgeApi } from '../src/app/badge';

export default defineBackground(() => registerBadge(browser as unknown as BadgeApi));
