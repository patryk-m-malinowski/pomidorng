import { getPomidorUserAsync } from "#pomidor/common/users/pomidorUsers";

export async function reqIsAdmin(): Promise<boolean> {
  return !!(await getPomidorUserAsync())?.isAdmin;
}
