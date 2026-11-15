import { requireUser } from './session';

export const requireAdmin = () => requireUser(['ADMIN']);
