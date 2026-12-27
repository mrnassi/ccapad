/**
 * Firestore Security Rules Test Specification (Dirty Dozen Verification)
 * Run against Firebase Local Emulator Suite when configured.
 */
export const dirtyDozenCases = [
  { id: 1, name: 'Role escalation on user signup', path: '/users/u1', op: 'create', expectDenied: true },
  { id: 2, name: 'Unverified admin email spoofing', path: '/opportunities/o1', op: 'create', expectDenied: true },
  { id: 3, name: 'Shadow field injection on opportunity update', path: '/opportunities/o1', op: 'update', expectDenied: true },
  { id: 4, name: 'Auto-approved external submission', path: '/submissions/s1', op: 'create', expectDenied: true },
  { id: 5, name: 'Cross-user profile read', path: '/users/u2', op: 'get', expectDenied: true },
  { id: 6, name: 'Cross-user private AI draft read', path: '/users/u2/aiDocuments/d1', op: 'get', expectDenied: true },
  { id: 7, name: 'Regular user listing newsletter subscribers', path: '/newsletterSubscribers', op: 'list', expectDenied: true },
  { id: 8, name: 'Oversized document ID poisoning', path: '/opportunities/' + 'a'.repeat(200), op: 'create', expectDenied: true },
  { id: 9, name: 'Audit log deletion by admin', path: '/auditLogs/l1', op: 'delete', expectDenied: true },
  { id: 10, name: 'Forged backdated createdAt timestamp', path: '/submissions/s2', op: 'create', expectDenied: true },
  { id: 11, name: 'Unbounded tags array (>10 items)', path: '/opportunities/o2', op: 'create', expectDenied: true },
  { id: 12, name: 'Non-admin listing pending AI discoveries', path: '/aiDiscoveries', op: 'list', expectDenied: true },
];
