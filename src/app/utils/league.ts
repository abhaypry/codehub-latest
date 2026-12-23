/** Leagues by total XP, highest first. */
const LEAGUES = [
  { name: 'Diamond', xp: 1000 }, { name: 'Sapphire', xp: 600 }, { name: 'Gold', xp: 300 },
  { name: 'Silver', xp: 100 }, { name: 'Bronze', xp: 0 }
];

export function leagueFor(xp: number): string {
  return LEAGUES.find(l => xp >= l.xp)?.name ?? 'Bronze';
}
