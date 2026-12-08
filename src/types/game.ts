export type QuestionType = 'numeric-4' | 'yes-no' | 'single-choice' | 'password-5' | 'text';

export interface QuestionDefinition {
  id: string;
  numberLabel: string;
  levelIndex: number;
  type: QuestionType;
  prompt: string;
  options?: string[];
  hint?: string;
  placeholder?: string;
  correctFeedback: string;
  incorrectFeedback: string;
}

export type ItemCategory = 'Key' | 'Photograph' | 'Document' | 'Clue' | 'Evidence';

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  levelIndex: number;
}

export interface RoomHotspot {
  id: string;
  label: string;
  actionLabel: string;
  xPercent: number;
  yPercent: number;
  requiresHotspotId?: string;
  requiresPuzzle?: boolean;
  dialogueSpeaker?: string;
  dialogueText: string;
  grantsItem?: InventoryItem;
}

export interface LevelDefinition {
  index: number;
  code: string;
  title: string;
  subtitle: string;
  objective: string;
  atmosphereNote: string;
  puzzleType: 'none' | 'mansion-books-clock' | 'archive-decode' | 'identity-board' | 'food-lab' | 'security-facility';
  hotspots: RoomHotspot[];
  question?: QuestionDefinition;
}

export interface FriendLetter {
  index: number;
  paddedNumber: string;
  friendName: string;
  letterContent: string;
}

export interface BirthdayConfig {
  birthdayGirlName: string;
  personalMessage: string;
  letters: FriendLetter[];
}

export interface GameProgress {
  started: boolean;
  unlockedLevel: number;
  currentLevel: number;
  inspectedHotspots: string[];
  solvedPuzzles: number[];
  answeredQuestions: number[];
  inventory: InventoryItem[];
  crateOpened: boolean;
  openedEnvelopes: number[];
  revealTriggered: boolean;
}

export interface RobloxScriptFile {
  id: string;
  name: string;
  studioPath: string;
  scriptType: 'CommandBar' | 'ModuleScript' | 'Script' | 'LocalScript';
  summary: string;
  code: string;
}
