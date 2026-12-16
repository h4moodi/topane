// ===================================================================
//  SAMPLE PLAYERS. Fictional people for the prototype: no real
//  names, photos or contact details are stored or sent anywhere.
// ===================================================================

export type Position = 'Goalkeeper' | 'Defender' | 'Midfielder' | 'Forward'

export type Player = {
  id: string
  name: string
  initials: string
  position: Position
  rating: number
  games: number
  km: number
  playedWithYou: boolean
}

export const ME_ID = 'me'

export const PLAYERS: Player[] = [
  { id: 'p1', name: 'Hawre A.', initials: 'HA', position: 'Goalkeeper', rating: 4.7, games: 58, km: 2.1, playedWithYou: true },
  { id: 'p2', name: 'Rebaz H.', initials: 'RH', position: 'Midfielder', rating: 4.5, games: 41, km: 1.3, playedWithYou: true },
  { id: 'p3', name: 'Shvan K.', initials: 'SK', position: 'Defender', rating: 4.8, games: 63, km: 1.8, playedWithYou: true },
  { id: 'p4', name: 'Karwan S.', initials: 'KS', position: 'Defender', rating: 4.4, games: 22, km: 3.5, playedWithYou: false },
  { id: 'p5', name: 'Darya M.', initials: 'DM', position: 'Defender', rating: 4.6, games: 35, km: 2.9, playedWithYou: false },
  { id: 'p6', name: 'Aram T.', initials: 'AT', position: 'Forward', rating: 4.9, games: 77, km: 4.2, playedWithYou: true },
  { id: 'p7', name: 'Zana F.', initials: 'ZF', position: 'Forward', rating: 4.3, games: 18, km: 1.1, playedWithYou: false },
  { id: 'p8', name: 'Dilan R.', initials: 'DR', position: 'Midfielder', rating: 4.6, games: 39, km: 2.4, playedWithYou: false },
  { id: 'p9', name: 'Hemin B.', initials: 'HB', position: 'Goalkeeper', rating: 4.2, games: 14, km: 5.6, playedWithYou: false },
  { id: 'p10', name: 'Sarbast J.', initials: 'SJ', position: 'Forward', rating: 4.5, games: 29, km: 3.1, playedWithYou: false },
  { id: 'p11', name: 'Bryar Q.', initials: 'BQ', position: 'Midfielder', rating: 4.1, games: 9, km: 6.0, playedWithYou: false },
  { id: 'p12', name: 'Ari N.', initials: 'AN', position: 'Defender', rating: 4.2, games: 11, km: 0.8, playedWithYou: false },
  { id: 'p13', name: 'Lana D.', initials: 'LD', position: 'Forward', rating: 4.7, games: 44, km: 2.7, playedWithYou: true },
  { id: 'p14', name: 'Peshawa G.', initials: 'PG', position: 'Defender', rating: 4.0, games: 6, km: 7.4, playedWithYou: false },
]

export function findPlayer(id: string): Player | undefined {
  return PLAYERS.find((p) => p.id === id)
}

export type SpotId = 'fwd' | 'midL' | 'midR' | 'def' | 'gk'

/** Five-a-side in a 1-2-1 shape plus the keeper. x and y are % of the pitch. */
export const SPOTS: { id: SpotId; label: string; position: Position; x: number; y: number }[] = [
  { id: 'fwd', label: 'Forward', position: 'Forward', x: 50, y: 14 },
  { id: 'midL', label: 'Left midfield', position: 'Midfielder', x: 22, y: 38 },
  { id: 'midR', label: 'Right midfield', position: 'Midfielder', x: 78, y: 38 },
  { id: 'def', label: 'Defender', position: 'Defender', x: 50, y: 62 },
  { id: 'gk', label: 'Goalkeeper', position: 'Goalkeeper', x: 50, y: 86 },
]

export function spotById(id: string) {
  return SPOTS.find((s) => s.id === id)
}
