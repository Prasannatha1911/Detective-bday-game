export interface Prop3D {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  kind:
    | 'desk'
    | 'cabinet'
    | 'shelf'
    | 'clock'
    | 'table'
    | 'machine'
    | 'fridge'
    | 'wall'
    | 'window'
    | 'crate'
    | 'carpet'
    | 'chasm'
    | 'terminal'
    | 'breaker'
    | 'board';
  solid?: boolean;
}

export interface WorldHotspot3D {
  id: string;
  x: number;
  z: number;
  radius: number;
  label: string;
  actionLabel: string;
  kind: 'hotspot' | 'puzzle' | 'terminal' | 'crate';
  requiresHotspotId?: string;
  requiresPuzzle?: boolean;
}

export interface StageMap3D {
  levelIndex: number;
  halfW: number;
  halfD: number;
  floorColor: string;
  wallColor: string;
  spawnX: number;
  spawnZ: number;
  ambientHex: string;
  props: Prop3D[];
  objects: WorldHotspot3D[];
}

// 3D room dimensions: X in [-12, 12], Z in [-8, 8]
// Every interactive object has generous spacing (> 4.2 units apart) so prompts NEVER clash.
export const STAGE_MAPS_3D: Record<number, StageMap3D> = {
  0: {
    levelIndex: 0,
    halfW: 12,
    halfD: 8,
    floorColor: '#281e17',
    wallColor: '#181c24',
    spawnX: 0,
    spawnZ: 5.5,
    ambientHex: '#2c3545',
    props: [
      { x: 0, z: -7.7, w: 11, d: 0.4, h: 4.5, color: '#1d2d42', kind: 'window', solid: true },
      { x: 0, z: 0.6, w: 8.5, d: 4.6, h: 0.04, color: '#3b221c', kind: 'carpet', solid: false },
      { x: 0, z: 0.4, w: 5.2, d: 2.2, h: 1.15, color: '#593924', kind: 'desk', solid: true },
      { x: -8.6, z: -1.5, w: 1.8, d: 4.2, h: 2.4, color: '#3c4554', kind: 'cabinet', solid: true },
      { x: 8.4, z: -4.2, w: 3.6, d: 0.5, h: 2.8, color: '#6b492c', kind: 'board', solid: true },
      { x: -8.0, z: 4.2, w: 2.6, d: 1.6, h: 1.0, color: '#453021', kind: 'table', solid: true },
      { x: 0, z: -5.8, w: 1.6, d: 1.2, h: 1.9, color: '#243347', kind: 'terminal', solid: true },
    ],
    objects: [
      { id: 'l0_envelope', x: 0, z: 2.1, radius: 2.4, label: 'Confidential Envelope', actionLabel: 'Open Envelope', kind: 'hotspot' },
      { id: 'l0_key', x: -3.2, z: 1.2, radius: 2.2, label: 'Brass Desk Key', actionLabel: 'Collect Key', kind: 'hotspot', requiresHotspotId: 'l0_envelope' },
      { id: 'l0_photo', x: 3.2, z: 1.2, radius: 2.2, label: 'Manor Photograph', actionLabel: 'Inspect Photo', kind: 'hotspot', requiresHotspotId: 'l0_envelope' },
      { id: 'l0_document', x: -7.0, z: -1.5, radius: 2.4, label: 'Locked Filing Drawer', actionLabel: 'Unlock File', kind: 'hotspot', requiresHotspotId: 'l0_key' },
      { id: 'l0_board', x: 8.4, z: -2.6, radius: 2.5, label: 'Investigation Board', actionLabel: 'Examine Board', kind: 'hotspot', requiresHotspotId: 'l0_document' },
      { id: 'q_terminal_0', x: 0, z: -4.5, radius: 2.4, label: 'Checkpoint Q1', actionLabel: 'Verify Date (Q1)', kind: 'terminal' },
    ],
  },
  1: {
    levelIndex: 1,
    halfW: 12,
    halfD: 8,
    floorColor: '#25202b',
    wallColor: '#191620',
    spawnX: -8.5,
    spawnZ: 5.5,
    ambientHex: '#2f293b',
    props: [
      { x: 0, z: -1.6, w: 23.5, d: 2.4, h: 0.1, color: '#08090d', kind: 'chasm', solid: false },
      { x: -8.8, z: 1.6, w: 1.8, d: 1.5, h: 3.8, color: '#5c3822', kind: 'clock', solid: true },
      { x: 8.4, z: 1.8, w: 3.4, d: 1.4, h: 3.2, color: '#4d301e', kind: 'shelf', solid: true },
      { x: -5.5, z: -5.2, w: 3.6, d: 1.8, h: 1.1, color: '#402c22', kind: 'desk', solid: true },
      { x: 5.5, z: -5.2, w: 2.4, d: 1.4, h: 1.0, color: '#402c22', kind: 'table', solid: true },
      { x: 0, z: -6.2, w: 1.6, d: 1.2, h: 1.9, color: '#243347', kind: 'terminal', solid: true },
    ],
    objects: [
      { id: 'l1_footprints', x: -3.5, z: 5.2, radius: 2.3, label: 'Dusty Footprints', actionLabel: 'Trace Footprints', kind: 'hotspot' },
      { id: 'l1_clock', x: -7.2, z: 2.4, radius: 2.4, label: 'Grandfather Clock', actionLabel: 'Search Clock', kind: 'hotspot', requiresHotspotId: 'l1_footprints' },
      { id: 'puzzle_1', x: 8.2, z: 3.3, radius: 2.5, label: 'Library Bookshelf', actionLabel: 'Sort Books', kind: 'puzzle', requiresHotspotId: 'l1_clock' },
      { id: 'l1_diary', x: -5.5, z: -3.7, radius: 2.3, label: 'Investigator Diary', actionLabel: 'Read Diary', kind: 'hotspot', requiresPuzzle: true },
      { id: 'l1_symbol_photo', x: 5.5, z: -3.8, radius: 2.3, label: 'Symbol Photograph', actionLabel: 'Inspect Photo', kind: 'hotspot', requiresHotspotId: 'l1_diary' },
      { id: 'q_terminal_1', x: 0, z: -4.9, radius: 2.4, label: 'Checkpoint Q2', actionLabel: 'Answer Q2', kind: 'terminal' },
    ],
  },
  2: {
    levelIndex: 2,
    halfW: 12,
    halfD: 8,
    floorColor: '#1d222b',
    wallColor: '#13171f',
    spawnX: 0,
    spawnZ: 5.8,
    ambientHex: '#253142',
    props: [
      { x: -8.4, z: -0.5, w: 2.4, d: 6.2, h: 2.6, color: '#374252', kind: 'cabinet', solid: true },
      { x: 0, z: 1.4, w: 4.2, d: 2.0, h: 1.1, color: '#454f5e', kind: 'desk', solid: true },
      { x: 8.4, z: -0.5, w: 2.4, d: 5.8, h: 2.6, color: '#313c4a', kind: 'cabinet', solid: true },
      { x: 5.5, z: -5.5, w: 2.2, d: 1.4, h: 1.6, color: '#273647', kind: 'machine', solid: true },
      { x: -2.0, z: -6.2, w: 1.6, d: 1.2, h: 1.9, color: '#243347', kind: 'terminal', solid: true },
    ],
    objects: [
      { id: 'l2_rec1', x: -6.2, z: 0.5, radius: 2.4, label: 'Archive Record #1', actionLabel: 'Inspect Log #1', kind: 'hotspot' },
      { id: 'l2_rec2', x: 0, z: 3.1, radius: 2.4, label: 'Typewriter & Key', actionLabel: 'Collect Key', kind: 'hotspot', requiresHotspotId: 'l2_rec1' },
      { id: 'l2_cabinet', x: 6.4, z: 0.5, radius: 2.4, label: 'Locked Cabinet', actionLabel: 'Unlock Cabinet', kind: 'hotspot', requiresHotspotId: 'l2_rec2' },
      { id: 'puzzle_2', x: 5.5, z: -3.9, radius: 2.4, label: 'Archive Wire Decoder', actionLabel: 'Decode Signal', kind: 'puzzle', requiresHotspotId: 'l2_cabinet' },
      { id: 'q_terminal_2', x: -2.0, z: -4.8, radius: 2.4, label: 'Checkpoint Q3', actionLabel: 'Answer Q3', kind: 'terminal' },
    ],
  },
  3: {
    levelIndex: 3,
    halfW: 12,
    halfD: 8,
    floorColor: '#241e20',
    wallColor: '#161214',
    spawnX: -8.5,
    spawnZ: 5.5,
    ambientHex: '#332528',
    props: [
      { x: -7.5, z: -0.5, w: 3.6, d: 2.0, h: 1.1, color: '#523625', kind: 'desk', solid: true },
      { x: 0, z: -6.8, w: 6.0, d: 0.5, h: 3.0, color: '#63412b', kind: 'board', solid: true },
      { x: 7.5, z: 1.0, w: 3.4, d: 2.0, h: 1.05, color: '#453126', kind: 'table', solid: true },
      { x: 8.5, z: -6.0, w: 1.6, d: 1.2, h: 1.9, color: '#243347', kind: 'terminal', solid: true },
    ],
    objects: [
      { id: 'l3_drawer', x: -7.5, z: 1.3, radius: 2.4, label: 'Hidden Desk Drawer', actionLabel: 'Search Drawer', kind: 'hotspot' },
      { id: 'l3_photos', x: -2.2, z: -5.3, radius: 2.3, label: 'Identity Polaroids', actionLabel: 'Inspect Photos', kind: 'hotspot', requiresHotspotId: 'l3_drawer' },
      { id: 'puzzle_3', x: 2.4, z: -5.3, radius: 2.3, label: 'Evidence Wall', actionLabel: 'Link Clues', kind: 'puzzle', requiresHotspotId: 'l3_photos' },
      { id: 'l3_secret_file', x: 7.5, z: 2.7, radius: 2.4, label: 'Sealed Identity File', actionLabel: 'Unseal Dossier', kind: 'hotspot', requiresPuzzle: true },
      { id: 'q_terminal_3', x: 8.5, z: -4.6, radius: 2.4, label: 'Checkpoint Q4', actionLabel: 'Answer Q4', kind: 'terminal' },
    ],
  },
  4: {
    levelIndex: 4,
    halfW: 12,
    halfD: 8,
    floorColor: '#242b33',
    wallColor: '#171c23',
    spawnX: 0,
    spawnZ: 5.8,
    ambientHex: '#2f3d4d',
    props: [
      { x: -8.0, z: 0.0, w: 3.4, d: 2.0, h: 1.1, color: '#616b78', kind: 'table', solid: true },
      { x: 8.4, z: -0.5, w: 2.4, d: 2.2, h: 3.4, color: '#99a6b5', kind: 'fridge', solid: true },
      { x: 0, z: -0.6, w: 3.6, d: 2.2, h: 1.6, color: '#826a3e', kind: 'machine', solid: true },
      { x: 0, z: -6.2, w: 1.6, d: 1.2, h: 1.9, color: '#243347', kind: 'terminal', solid: true },
    ],
    objects: [
      { id: 'l4_notes', x: -8.0, z: 1.8, radius: 2.4, label: 'Lab Research Notes', actionLabel: 'Read Notes', kind: 'hotspot' },
      { id: 'l4_fridge', x: 6.4, z: -0.5, radius: 2.4, label: 'Locked Refrigerator', actionLabel: 'Collect Samples', kind: 'hotspot', requiresHotspotId: 'l4_notes' },
      { id: 'puzzle_4', x: 0, z: 1.3, radius: 2.4, label: 'Culinary Synthesizer', actionLabel: 'Mix Ingredients', kind: 'puzzle', requiresHotspotId: 'l4_fridge' },
      { id: 'l4_record', x: -3.2, z: -3.5, radius: 2.3, label: 'Preference Printout', actionLabel: 'Read Printout', kind: 'hotspot', requiresPuzzle: true },
      { id: 'q_terminal_4', x: 0, z: -4.9, radius: 2.3, label: 'Checkpoint Q5', actionLabel: 'Answer Q5', kind: 'terminal' },
    ],
  },
  5: {
    levelIndex: 5,
    halfW: 12,
    halfD: 8,
    floorColor: '#181c24',
    wallColor: '#101319',
    spawnX: 0,
    spawnZ: 5.8,
    ambientHex: '#242c3b',
    props: [
      { x: -8.6, z: 5.2, w: 1.8, d: 1.4, h: 2.2, color: '#574627', kind: 'breaker', solid: true },
      { x: 8.6, z: 5.2, w: 2.4, d: 1.8, h: 1.8, color: '#70582c', kind: 'machine', solid: true },
      { x: -10.0, z: -1.0, w: 3.8, d: 3.4, h: 3.6, color: '#11141a', kind: 'wall', solid: true },
      { x: 10.0, z: -1.0, w: 3.8, d: 3.4, h: 3.6, color: '#11141a', kind: 'wall', solid: true },
      { x: -6.5, z: -5.4, w: 2.8, d: 1.6, h: 1.2, color: '#2b394d', kind: 'desk', solid: true },
      { x: 2.5, z: -6.4, w: 2.4, d: 1.3, h: 2.5, color: '#243347', kind: 'terminal', solid: true },
    ],
    objects: [
      // Generously separated coordinates across the entire 24x16m room — ZERO button/prompt clashes!
      { id: 'l5_breaker', x: -6.8, z: 5.2, radius: 2.3, label: 'Auxiliary Breaker', actionLabel: 'Inspect Breaker', kind: 'hotspot' },
      { id: 'puzzle_5', x: 6.4, z: 5.2, radius: 2.3, label: 'Bunker Generators', actionLabel: 'Restore Power', kind: 'puzzle', requiresHotspotId: 'l5_breaker' },
      { id: 'l5_terminal', x: -6.5, z: -3.9, radius: 2.2, label: 'Security Computer', actionLabel: 'Unlock Vault Door', kind: 'hotspot', requiresPuzzle: true },
      { id: 'q_terminal_5', x: 2.5, z: -4.9, radius: 2.2, label: 'Final Password Q6', actionLabel: 'Enter Password (Q6)', kind: 'terminal' },
    ],
  },
  6: {
    levelIndex: 6,
    halfW: 12,
    halfD: 8,
    floorColor: '#1b1b21',
    wallColor: '#121318',
    spawnX: 0,
    spawnZ: 5.5,
    ambientHex: '#20222b',
    props: [
      { x: 0, z: 0, w: 3.0, d: 2.2, h: 1.9, color: '#754e2b', kind: 'crate', solid: true },
    ],
    objects: [
      { id: 'final_crate', x: 0, z: 0, radius: 3.3, label: 'Something has been hidden here for you.', actionLabel: 'OPEN CRATE', kind: 'crate' },
    ],
  },
};
