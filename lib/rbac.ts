// Consolidated RBAC re-export for backwards compatibility
export {
  requireAuth,
  requireRole,
  requireAdmin,
  requireCustomer,
  requireMerchant,
  requireMerchantOwnership,
  isAuthError,
  SAFE_USER_SELECT,
} from "@/lib/auth/rbac";

export type { AuthResult, AuthUser, MerchantAuthResult } from "@/lib/auth/rbac";
