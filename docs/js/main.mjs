import { configureLinks } from './links.mjs?v=analytics';
import { setupSiteMenu } from './site-menu.mjs?v=section-menus';
import { preloadCourseAnimations } from './course-media.mjs';
import { setupSectionLinks } from './section-links.mjs?v=link-icon';
import { setupAnalytics } from './analytics.mjs';

setupSiteMenu();
setupSectionLinks();
configureLinks().then(config => {
  preloadCourseAnimations();
  setupAnalytics(config?.['goatcounter-endpoint']);
});
document.querySelector('#year').textContent = new Date().getFullYear();
