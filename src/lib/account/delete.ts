/** What a person types to delete their account. */
export const DELETE_ACCOUNT_WORD = "DELETE";

export type AccountDeletionPreview = {
  /** Brands they own, which are deleted with the account. */
  brands: string[];
  /** A paid plan that ends today. */
  hasPlan: boolean;
  /** Mellox staff: their access is removed in the admin console first. */
  staff: boolean;
};
