import { getPomidorUserAsync } from "#pomidor/db/users/PomidorUsers";

export async function reqIsAdmin(): Promise<boolean> {
  return !!(await getPomidorUserAsync())?.isAdmin;
}
