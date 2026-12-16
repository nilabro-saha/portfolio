import { configureLinks } from './links.mjs';
import { setupSiteMenu } from './site-menu.mjs';
import { preloadCourseAnimations } from './course-media.mjs';

setupSiteMenu();
configureLinks().then(preloadCourseAnimations);
document.querySelector('#year').textContent = new Date().getFullYear();
