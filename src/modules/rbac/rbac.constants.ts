export const RBAC_PERMISSIONS: Record<string, string[]> = {
  OWNER: ['*'],
  ADMIN: ['users.read', 'users.write', 'billing.read', 'billing.write'],
  MEMBER: ['users.read.self', 'notifications.read'],
  VIEWER: ['users.read.self'],
};
