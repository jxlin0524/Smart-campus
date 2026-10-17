import { Zone, type Building } from '../types'
export const mockBuildings: Building[] = Array.from({ length: 5 }, (_, b) => ({
  id: 'D0' + (b + 1),
  name: '东' + (b + 1) + '舍',
  floors: Array.from({ length: 3 }, (_, f) => ({
    id: 'D0' + (b + 1) + '-F' + (f + 1),
    number: f + 1,
    zones: [Zone.Dorm, Zone.Office, Zone.Public],
    rooms: Array.from({ length: 4 }, (_, r) => ({
      id: 'D0' + (b + 1) + '-' + (f + 1) + '0' + (r + 1),
      name: f + 1 + '0' + (r + 1),
      zone: Zone.Dorm,
    })),
  })),
}))
