import { getPomidorUserAsync } from "#pomidor/common/users/PomidorUsers";

export async function reqIsAdmin(): Promise<boolean> {
  return !!(await getPomidorUserAsync())?.isAdmin;
}
