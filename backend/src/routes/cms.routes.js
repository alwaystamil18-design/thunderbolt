import { Router } from 'express';
import { createCrudRouter } from '../utils/crudRouter.js';

const router = Router();

router.use(
  '/announcements',
  createCrudRouter({
    model: 'announcement',
    entityType: 'Announcement',
    publicRead: true,
    writePermission: 'cms:manage',
    orderBy: { publishedAt: 'desc' },
  })
);

router.use(
  '/events',
  createCrudRouter({
    model: 'event',
    entityType: 'Event',
    publicRead: true,
    writePermission: 'cms:manage',
    orderBy: { startDate: 'desc' },
  })
);

router.use(
  '/content',
  createCrudRouter({
    model: 'websiteContent',
    entityType: 'WebsiteContent',
    publicRead: true,
    writePermission: 'cms:manage',
    orderBy: { slug: 'asc' },
  })
);

export default router;
