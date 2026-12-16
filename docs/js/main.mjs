import { configureLinks } from './links.mjs';
import { setupSiteMenu } from './site-menu.mjs?v=section-menus';
import { preloadCourseAnimations } from './course-media.mjs';
import { setupSectionLinks } from './section-links.mjs?v=link-icon';

setupSiteMenu();
setupSectionLinks();
configureLinks().then(preloadCourseAnimations);
document.querySelector('#year').textContent = new Date().getFullYear();
