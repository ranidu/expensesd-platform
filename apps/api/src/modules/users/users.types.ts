export type UserProfile = {
  id: string;
  first_name: string;
  last_name: string | null;
  email: string;
  created_at: Date;
  updated_at: Date;
  deleted_at: Date | null;
};
