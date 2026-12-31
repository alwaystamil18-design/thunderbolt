import { Router } from 'express';
import { createCrudRouter } from '../utils/crudRouter.js';

const router = Router();

// LMS
router.use(
  '/assignments',
  createCrudRouter({
    model: 'assignment',
    entityType: 'Assignment',
    readPermission: 'lms:read',
    writePermission: 'lms:manage',
    include: { subject: true },
  })
);
router.use(
  '/submissions',
  createCrudRouter({
    model: 'submission',
    entityType: 'Submission',
    readPermission: 'lms:read',
    writePermission: 'lms:manage',
    orderBy: { submittedAt: 'desc' },
    include: { assignment: true, student: true },
  })
);

// Library
router.use(
  '/library/books',
  createCrudRouter({
    model: 'libraryBook',
    entityType: 'LibraryBook',
    readPermission: 'library:read',
    writePermission: 'library:manage',
    orderBy: { title: 'asc' },
  })
);
router.use(
  '/library/issues',
  createCrudRouter({
    model: 'bookIssue',
    entityType: 'BookIssue',
    readPermission: 'library:read',
    writePermission: 'library:manage',
    orderBy: { issuedAt: 'desc' },
    include: { book: true, student: true },
  })
);

// Hostel
router.use(
  '/hostels',
  createCrudRouter({
    model: 'hostel',
    entityType: 'Hostel',
    readPermission: 'academic:read',
    writePermission: 'hostel:manage',
    orderBy: { name: 'asc' },
  })
);
router.use(
  '/hostel-rooms',
  createCrudRouter({
    model: 'hostelRoom',
    entityType: 'HostelRoom',
    readPermission: 'academic:read',
    writePermission: 'hostel:manage',
    include: { hostel: true },
  })
);

// Transport
router.use(
  '/vehicles',
  createCrudRouter({
    model: 'vehicle',
    entityType: 'Vehicle',
    readPermission: 'academic:read',
    writePermission: 'transport:manage',
  })
);
router.use(
  '/transport-routes',
  createCrudRouter({
    model: 'transportRoute',
    entityType: 'TransportRoute',
    readPermission: 'academic:read',
    writePermission: 'transport:manage',
    include: { vehicle: true },
  })
);

// Placement
router.use(
  '/companies',
  createCrudRouter({
    model: 'company',
    entityType: 'Company',
    readPermission: 'placement:read',
    writePermission: 'placement:manage',
    orderBy: { name: 'asc' },
  })
);
router.use(
  '/placements',
  createCrudRouter({
    model: 'placement',
    entityType: 'Placement',
    readPermission: 'placement:read',
    writePermission: 'placement:manage',
    include: { company: true },
  })
);
router.use(
  '/placement-applications',
  createCrudRouter({
    model: 'placementApplication',
    entityType: 'PlacementApplication',
    readPermission: 'placement:read',
    writePermission: 'placement:manage',
    orderBy: { appliedAt: 'desc' },
    include: { placement: { include: { company: true } }, student: true },
  })
);

export default router;
