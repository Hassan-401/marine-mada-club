/**
 * Demo dataset. Not used at runtime — db/seed/build-sql.ts turns it into
 * db/seed.sql, which `npm run db:seed:local` loads into D1.
 */

import { coaches, parents, players, programs, teams, users } from "./core";
import { assessments, attendance, feedback, goals, journeys, milestones, sessions } from "./activity";
import { matches, tournaments, trophies } from "./competition";
import { media, news, notifications, registrations } from "./content";

export const db = {
  users,
  parents,
  players,
  coaches,
  teams,
  programs,
  sessions,
  attendance,
  assessments,
  goals,
  feedback,
  milestones,
  journeys,
  matches,
  tournaments,
  trophies,
  media,
  notifications,
  news,
  registrations,
};

export type DemoDB = typeof db;
