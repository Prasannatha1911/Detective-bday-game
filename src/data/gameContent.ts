import { BirthdayConfig, FriendLetter, LevelDefinition, QuestionDefinition } from '../types/game';

export const INTRO_DIALOGUE = {
  speaker: 'CONFIDENTIAL DISPATCH',
  text: [
    'Detective, your presence is required for a confidential investigation.',
    'A case has remained unsolved for a long time.',
    'Your first task is to identify the information hidden inside this office.',
    'Proceed carefully. Every detail matters.',
  ].join('\n\n'),
};

export const QUESTIONS: Record<number, QuestionDefinition> = {
  0: {
    id: 'Q1',
    numberLabel: 'Checkpoint Q1 · Date Verification',
    levelIndex: 0,
    type: 'numeric-4',
    prompt: "What's today's date?",
    placeholder: 'DDMM',
    correctFeedback: 'Date verified. Investigation authorized.',
    incorrectFeedback: 'Incorrect date. Check the case details again.',
  },
  1: {
    id: 'Q2',
    numberLabel: 'Checkpoint Q2 · The Interrogation',
    levelIndex: 1,
    type: 'yes-no',
    prompt: 'Are you a playgirl?',
    correctFeedback: 'Interesting. Statement verified. Access granted.',
    incorrectFeedback: 'Incorrect statement. Re-evaluate the interrogation and try again.',
  },
  2: {
    id: 'Q3',
    numberLabel: 'Checkpoint Q3 · The Message Investigation',
    levelIndex: 2,
    type: 'single-choice',
    prompt: 'Vamshi em message pettadu neeku?',
    options: ['Missing you', 'Breakup', 'None of the above'],
    correctFeedback: 'Message identified. Communication record verified.',
    incorrectFeedback: 'Incorrect record. Re-examine the message archives and try again.',
  },
  3: {
    id: 'Q4',
    numberLabel: 'Checkpoint Q4 · The Secret Identity',
    levelIndex: 3,
    type: 'text',
    prompt: "What's ur bf name?",
    hint: 'MOMO',
    placeholder: 'Enter name',
    correctFeedback: 'Identity confirmed. Investigation continues.',
    incorrectFeedback: 'Identity unconfirmed. Check the MOMO clue and try again.',
  },
  4: {
    id: 'Q5',
    numberLabel: 'Checkpoint Q5 · The Food Preference Test',
    levelIndex: 4,
    type: 'yes-no',
    prompt: 'Upma ishtama neeku?',
    correctFeedback: 'Preference verified. Final security access unlocked.',
    incorrectFeedback: 'Preference mismatch. Re-examine the laboratory record and try again.',
  },
  5: {
    id: 'Q6',
    numberLabel: 'Checkpoint Q6 · The Final Password',
    levelIndex: 5,
    type: 'password-5',
    prompt: 'Spell Unmute?',
    correctFeedback: 'PASSWORD ACCEPTED.\n\nFINAL INVESTIGATION ACCESS GRANTED.',
    incorrectFeedback: 'Access denied. Enter the exact five-character password.',
  },
};

// Server-style validator helper (mirrors ServerScriptService/QuestionAnswers.luau)
export function validateAnswer(levelIndex: number, rawAnswer: string): boolean {
  const cleaned = rawAnswer.trim();
  switch (levelIndex) {
    case 0:
      return cleaned === '0912';
    case 1:
      return cleaned.toUpperCase() === 'YES';
    case 2:
      return cleaned === 'Missing you';
    case 3:
      return cleaned.toLowerCase() === 'arjun';
    case 4:
      return cleaned.toUpperCase() === 'YES';
    case 5:
      return cleaned.length === 5 && cleaned.toUpperCase() === 'UNMUT';
    default:
      return false;
  }
}

export const LEVELS: LevelDefinition[] = [
  {
    index: 0,
    code: 'STAGE 00',
    title: 'Detective Headquarters',
    subtitle: 'Private Detective Office · Midnight Rain',
    objective: 'Inspect the confidential envelope, recover the hidden key, photograph, and case file, and examine the investigation board.',
    atmosphereNote: 'Rain taps steadily against the arched office window. A single brass desk lamp illuminates the case file left in your name.',
    puzzleType: 'none',
    hotspots: [
      {
        id: 'l0_envelope',
        label: 'Confidential Desk Envelope',
        actionLabel: 'Open Envelope',
        xPercent: 48,
        yPercent: 62,
        dialogueSpeaker: 'CONFIDENTIAL DISPATCH',
        dialogueText: INTRO_DIALOGUE.text,
      },
      {
        id: 'l0_key',
        label: 'Brass Desk Key',
        actionLabel: 'Collect Key',
        xPercent: 26,
        yPercent: 72,
        requiresHotspotId: 'l0_envelope',
        dialogueSpeaker: 'EVIDENCE COLLECTED',
        dialogueText: 'Tucked underneath the leather desk blotter is a small numbered brass key engraved with "009".',
        grantsItem: {
          id: 'item_office_key',
          name: 'Office Drawer Key',
          category: 'Key',
          description: 'A heavy brass key recovered from beneath the detective blotter.',
          levelIndex: 0,
        },
      },
      {
        id: 'l0_photo',
        label: 'Rain-Stained Photograph',
        actionLabel: 'Inspect Photo',
        xPercent: 72,
        yPercent: 48,
        requiresHotspotId: 'l0_envelope',
        dialogueSpeaker: 'EVIDENCE COLLECTED',
        dialogueText: 'A black-and-white photograph of an abandoned manor gate. On the back, faint ink reads: "Dec 09 — Remember the format DDMM."',
        grantsItem: {
          id: 'item_manor_photo',
          name: 'Manor Gate Photograph',
          category: 'Photograph',
          description: 'Marked on the reverse: "09 December · DDMM verification required."',
          levelIndex: 0,
        },
      },
      {
        id: 'l0_document',
        label: 'Locked Filing Drawer',
        actionLabel: 'Unlock & Read File',
        xPercent: 18,
        yPercent: 52,
        requiresHotspotId: 'l0_key',
        dialogueSpeaker: 'CASE FILE #009',
        dialogueText: 'Using the brass key, you unlock the cabinet. Inside sits a stamped dossier dated 09/12 (0912), authorizing travel to the Abandoned Mansion.',
        grantsItem: {
          id: 'item_case_dossier',
          name: 'Confidential Case Dossier',
          category: 'Document',
          description: 'Stamped authorization code: 0912 (DDMM). Destination: Abandoned Mansion.',
          levelIndex: 0,
        },
      },
      {
        id: 'l0_board',
        label: 'Investigation Board',
        actionLabel: 'Examine Board',
        xPercent: 84,
        yPercent: 32,
        requiresHotspotId: 'l0_document',
        dialogueSpeaker: 'INVESTIGATION BOARD',
        dialogueText: 'Red twine connects the photograph, the stamped date 0912, and six sealed checkpoints leading underground. Date Verification Terminal Q1 is now ready.',
      },
    ],
    question: QUESTIONS[0],
  },
  {
    index: 1,
    code: 'STAGE 01',
    title: 'The Abandoned Mansion',
    subtitle: 'Former Investigator Estate · Dark Hall & Library',
    objective: 'Follow the dusty footprints, recover the clock key, solve the library book order & chasm crossing, and inspect the diary.',
    atmosphereNote: 'Dust hangs in the cold foyer air. Overhead chandeliers flicker as a pendulum echoes inside the grandfather clock.',
    puzzleType: 'mansion-books-clock',
    hotspots: [
      {
        id: 'l1_footprints',
        label: 'Muddy Entrance Footprints',
        actionLabel: 'Trace Footprints',
        xPercent: 22,
        yPercent: 78,
        dialogueSpeaker: 'FIELD OBSERVATION',
        dialogueText: 'Fresh footprints cross the dusty marble floor—someone entered this mansion recently and walked straight toward the grandfather clock.',
        grantsItem: {
          id: 'item_footprint_cast',
          name: 'Footprint Note',
          category: 'Clue',
          description: 'Recent footsteps leading from the foyer to the antique grandfather clock.',
          levelIndex: 1,
        },
      },
      {
        id: 'l1_clock',
        label: 'Grandfather Clock',
        actionLabel: 'Open Pendulum Case',
        xPercent: 45,
        yPercent: 42,
        requiresHotspotId: 'l1_footprints',
        dialogueSpeaker: 'HIDDEN COMPARTMENT',
        dialogueText: 'Behind the swinging brass pendulum, you find the Silver Library Key taped inside the mahogany casing.',
        grantsItem: {
          id: 'item_library_key',
          name: 'Silver Library Key',
          category: 'Key',
          description: 'Unlocks the restricted library wing on the upper gallery.',
          levelIndex: 1,
        },
      },
      {
        id: 'l1_diary',
        label: 'Suspicious Investigator Diary',
        actionLabel: 'Read Diary',
        xPercent: 74,
        yPercent: 58,
        requiresPuzzle: true,
        dialogueSpeaker: 'DISAPPEARED INVESTIGATOR LOG',
        dialogueText: 'The secret passage opens behind the bookshelves! On the desk rests a leather diary ending abruptly—alongside an interrogation prompt.',
        grantsItem: {
          id: 'item_mansion_diary',
          name: 'Investigator Diary',
          category: 'Document',
          description: 'Mentions a coded photograph and a personal checkpoint before the Archives.',
          levelIndex: 1,
        },
      },
      {
        id: 'l1_symbol_photo',
        label: 'Symbol Photograph',
        actionLabel: 'Collect Evidence',
        xPercent: 86,
        yPercent: 34,
        requiresHotspotId: 'l1_diary',
        dialogueSpeaker: 'EVIDENCE COLLECTED',
        dialogueText: 'A weathered photograph stamped with a strange emblem—matching the seal from the Message Archives. Checkpoint Q2 is unlocked.',
        grantsItem: {
          id: 'item_symbol_photo',
          name: 'Emblem Photograph',
          category: 'Photograph',
          description: 'Links the vanished investigator to the Message Archives.',
          levelIndex: 1,
        },
      },
    ],
    question: QUESTIONS[1],
  },
  {
    index: 2,
    code: 'STAGE 02',
    title: 'The Message Archives',
    subtitle: 'Communication Vault · Incomplete Records',
    objective: 'Recover all three message records, unlock the steel filing cabinet, and decode Vamshi’s recovered message history.',
    atmosphereNote: 'Rows of steel filing drawers and humming CRT monitors line the dim archive floor. One communication thread has been flagged.',
    puzzleType: 'archive-decode',
    hotspots: [
      {
        id: 'l2_rec1',
        label: 'Archive Desk Record #1',
        actionLabel: 'Inspect Log #1',
        xPercent: 20,
        yPercent: 56,
        dialogueSpeaker: 'RECORD #01',
        dialogueText: 'An incomplete chat printout with timestamp 23:41. Half the transcript is redacted, but it references a cabinet key stored near the typewriters.',
        grantsItem: {
          id: 'item_record_01',
          name: 'Archive Log #01',
          category: 'Document',
          description: 'First fragment of the archived communication logs.',
          levelIndex: 2,
        },
      },
      {
        id: 'l2_rec2',
        label: 'Typewriter Tray & Key',
        actionLabel: 'Recover Archive Key',
        xPercent: 48,
        yPercent: 68,
        requiresHotspotId: 'l2_rec1',
        dialogueSpeaker: 'EVIDENCE COLLECTED',
        dialogueText: 'Beside the vintage typewriter carriage sits Record #02 and the Steel Cabinet Key.',
        grantsItem: {
          id: 'item_archive_key',
          name: 'Steel Cabinet Key',
          category: 'Key',
          description: 'Opens the locked message storage cabinet in the east wing.',
          levelIndex: 2,
        },
      },
      {
        id: 'l2_cabinet',
        label: 'Locked Filing Cabinet',
        actionLabel: 'Unlock Cabinet',
        xPercent: 78,
        yPercent: 42,
        requiresHotspotId: 'l2_rec2',
        dialogueSpeaker: 'RECORD #03 RECOVERED',
        dialogueText: 'Inside the locked cabinet lies Record #03—an encrypted message header from "Vamshi". Use the Archive Terminal below to decode the exact message.',
        grantsItem: {
          id: 'item_vamshi_log',
          name: "Vamshi's Encrypted Log",
          category: 'Evidence',
          description: 'Contains the crucial message recovered from the archive vault.',
          levelIndex: 2,
        },
      },
    ],
    question: QUESTIONS[2],
  },
  {
    index: 3,
    code: 'STAGE 03',
    title: 'The Secret Identity',
    subtitle: 'Hidden Investigation Room · Evidence Wall',
    objective: 'Search the drawers, uncover the MOMO clue, link the evidence board, and unseal the Secret Identity file.',
    atmosphereNote: 'Shadows stretch across dark brick corridors. A single desk lamp casts light on polaroids pinned around one underlined codeword.',
    puzzleType: 'identity-board',
    hotspots: [
      {
        id: 'l3_drawer',
        label: 'Hidden Desk Drawer',
        actionLabel: 'Search Drawer',
        xPercent: 25,
        yPercent: 64,
        dialogueSpeaker: 'HIDDEN RECORD',
        dialogueText: 'Beneath a false bottom in the drawer lies a torn sticky note with four bold letters scribbled in gold ink: "MOMO".',
        grantsItem: {
          id: 'item_momo_clue',
          name: 'MOMO Clue Note',
          category: 'Clue',
          description: 'A handwritten note reading simply: "MOMO".',
          levelIndex: 3,
        },
      },
      {
        id: 'l3_photos',
        label: 'Identity Polaroids',
        actionLabel: 'Examine Photos',
        xPercent: 54,
        yPercent: 40,
        requiresHotspotId: 'l3_drawer',
        dialogueSpeaker: 'PHOTOGRAPHIC EVIDENCE',
        dialogueText: 'Blurred candid photos arranged in a circle around an empty nameplate. Whoever organized this case knows someone very close to you.',
        grantsItem: {
          id: 'item_identity_photos',
          name: 'Identity Polaroids',
          category: 'Photograph',
          description: 'A cluster of personal snapshots linked to the codeword MOMO.',
          levelIndex: 3,
        },
      },
      {
        id: 'l3_secret_file',
        label: 'Sealed Identity Dossier',
        actionLabel: 'Unseal Dossier',
        xPercent: 80,
        yPercent: 58,
        requiresPuzzle: true,
        dialogueSpeaker: 'IDENTITY FILE UNLOCKED',
        dialogueText: 'The evidence board threads align. Checkpoint Q4 awaits verification—use the MOMO hint if you need a reminder.',
        grantsItem: {
          id: 'item_identity_dossier',
          name: 'Secret Identity File',
          category: 'Evidence',
          description: 'Verified link between the codeword MOMO and the hidden identity.',
          levelIndex: 3,
        },
      },
    ],
    question: QUESTIONS[3],
  },
  {
    index: 4,
    code: 'STAGE 04',
    title: 'The Food Laboratory',
    subtitle: 'Industrial Kitchen & Culinary Research Wing',
    objective: 'Inspect the lab notes, unlock the refrigerator, match the three signature ingredients, and activate the synthesis machine.',
    atmosphereNote: 'Stainless steel counters, glass beakers, and humming refrigeration units fill an oddly domestic yet secretive research laboratory.',
    puzzleType: 'food-lab',
    hotspots: [
      {
        id: 'l4_notes',
        label: 'Laboratory Research Notes',
        actionLabel: 'Read Notes',
        xPercent: 22,
        yPercent: 52,
        dialogueSpeaker: 'CULINARY LAB LOG',
        dialogueText: 'Every experiment log mentions the same comfort dish tested repeatedly under top-secret clearance. A cold-storage key rests beside the binder.',
        grantsItem: {
          id: 'item_lab_key',
          name: 'Cold-Storage Key',
          category: 'Key',
          description: 'Unlocks the industrial refrigerator unit in the Food Laboratory.',
          levelIndex: 4,
        },
      },
      {
        id: 'l4_fridge',
        label: 'Locked Refrigerator',
        actionLabel: 'Open Refrigerator',
        xPercent: 78,
        yPercent: 44,
        requiresHotspotId: 'l4_notes',
        dialogueSpeaker: 'INGREDIENT SPECIMENS',
        dialogueText: 'Inside the chilled vault sit labeled jars: Roasted Semolina (Rava), Mustard Seeds, and Fresh Curry Leaves. Load them into the lab synthesizer below.',
        grantsItem: {
          id: 'item_ingredients',
          name: 'Labeled Ingredients',
          category: 'Clue',
          description: 'Roasted Semolina, Mustard Seeds, and Curry Leaves—classic Upma base.',
          levelIndex: 4,
        },
      },
      {
        id: 'l4_record',
        label: 'Final Preference Printout',
        actionLabel: 'Inspect Printout',
        xPercent: 52,
        yPercent: 70,
        requiresPuzzle: true,
        dialogueSpeaker: 'FOOD PREFERENCE RECORD',
        dialogueText: 'The laboratory machine chimes and prints a single confirmed dish profile: UPMA. Proceed to Checkpoint Q5.',
        grantsItem: {
          id: 'item_food_record',
          name: 'Food Preference Record',
          category: 'Evidence',
          description: 'Confirmed subject preference test involving Upma.',
          levelIndex: 4,
        },
      },
    ],
    question: QUESTIONS[4],
  },
  {
    index: 5,
    code: 'STAGE 05',
    title: 'The Final Security Facility',
    subtitle: 'Underground Bunker · Laser Vault & Terminal',
    objective: 'Restore auxiliary power, cross the laser corridor & ventilation shaft, and access the final 5-character password terminal.',
    atmosphereNote: 'Reinforced steel corridors hum beneath the earth. Sweeping crimson security lasers guard the final vault bulkhead.',
    puzzleType: 'security-facility',
    hotspots: [
      {
        id: 'l5_breaker',
        label: 'Auxiliary Power Breaker',
        actionLabel: 'Inspect Breaker',
        xPercent: 20,
        yPercent: 54,
        dialogueSpeaker: 'BUNKER SYSTEMS',
        dialogueText: 'Main vault power is offline. Activate the 3 generators in sequence and navigate past the security laser grid to reach the terminal.',
        grantsItem: {
          id: 'item_bunker_card',
          name: 'Security Override Card',
          category: 'Key',
          description: 'Grants terminal access once bunker power is restored.',
          levelIndex: 5,
        },
      },
      {
        id: 'l5_terminal',
        label: 'Final Vault Password Terminal',
        actionLabel: 'Access Terminal',
        xPercent: 80,
        yPercent: 48,
        requiresPuzzle: true,
        dialogueSpeaker: 'VAULT TERMINAL ONLINE',
        dialogueText: 'Generator power is online and you cleared the laser shaft! A five-slot password lock guards the final underground chamber.',
        grantsItem: {
          id: 'item_vault_clearance',
          name: 'Vault Terminal Clearance',
          category: 'Evidence',
          description: 'Five-character final password terminal unlocked.',
          levelIndex: 5,
        },
      },
    ],
    question: QUESTIONS[5],
  },
];

const FRIEND_LETTERS_DATA: Array<{ friendName: string; letterContent: string }> = [
  {
    friendName: 'Bug',
    letterContent: 'Happy birthday eggu 🥚🐣',
  },
  {
    friendName: 'Maxxyyy',
    letterContent: 'Yappie barthdey guddduuuuuu 🔥',
  },
  {
    friendName: 'Horlicks',
    letterContent:
      'Happyyy Birthdayyy Egguuuuu!! 🥳🎂\n\nAnother year older, but still an egg with no sign of hatching 😭🥚 LMAOO.\nEnjoy your day to the fullest, and please ee year aina hatch avvu ra 💀🥚',
  },
  {
    friendName: 'Zade',
    letterContent: 'Happyyy birthdayy gudduuu',
  },
  {
    friendName: 'mickeyyy',
    letterContent:
      'Eggu oo eggu \nEggu oo eggu\nNuvu non vegu\nAdagakunda server lo ochav\nAdagakunda friend ayav\nAdagakunda server nunchi leave ayav \nKani nuvu chat lo unnapudu \nNi pichi vesalaki nen navutune unta\nHappy birthday eggg \nWishing you success in your life',
  },
  {
    friendName: 'lord grim',
    letterContent:
      'Happy Birthday egg.. oka midhata anni  ni plan thaggate jaragali ani korukuntu.. ippatikaina egg.. kodi avvali ani asisthu ee pata niku ankitham',
  },
  {
    friendName: 'Rahul',
    letterContent:
      "Happy Birthday eggsuuu \nHope you'd like\neggfriedricewithoutsauce also \nManchi cgpa maintain chey\nAnd beee happyy\nMa vamshi ni baga chuskoooo \nHope your relation stays strongg",
  },
  {
    friendName: 'Ash',
    letterContent:
      "Hieee egg, wishing you a veryyy veryyyy Happyyyy Birthdayyy!!! May God bless you and I hope this year treats you well 💙\n\nBtw i didn't forget that this year you met loner and MaoMao but didn't invite me, maybe next year invite me as well (though i might not come)",
  },
  {
    friendName: 'Nanami',
    letterContent:
      "Appie bday eggs. Nuv, nenu, maomao kalisi dates ki podham nen hyd/wgl ochinappudu. Appatidhaaka stay safe. Don't trust and regret. take and do things at your own pace. kaastha irl prends tho enjoy chey. And whenever u feel lonely don't you dare forget that we all are there for you. Chalo take care then  . You'll always be the sweet innocent girl to my eyes",
  },
  {
    friendName: 'kryptonite',
    letterContent:
      "Many more happy returns of the day, eggfriedrice (best without sauce). Hope you'll have a banger year ahead filled with new experiences and kallu therpinche memories. Anthe inkem cheptham, chats ekkuva copy paste cheyyaku, santhoshanga untav",
  },
  {
    friendName: 'dex',
    letterContent:
      "Guddu aunty 🤓❣️. Wish you many many happy returns of the day ☺️✨. Whatever phase you are going through right now you'll make it and it'll be fine. Be happy and cheerful. You are doing great and that's enough ✨. Don't stress over things too much. As a god I'll be here, sending you energy virtually ✨.  \n                             ~By DEX PAPA 🤓",
  },
  {
    friendName: 'ikki',
    letterContent:
      'happy birthday eggfriedricevthsauce, yes eggf type cheyagane ochestadi ipud kuda, thanks for being there to listen to me rant always, i wish you good luck and constant happiness with your life ahead',
  },
  {
    friendName: 'salty',
    letterContent:
      'Many mole happy letulns of the day Rahin seraphic (aunty) 🥚 ee year mi intlo unna rendu wifi-lu nalugu ayyi nuvvu inka eggidi vamshi eppatiki ilane happy ga undali ani ashisthunnanu',
  },
  {
    friendName: 'kraven',
    letterContent:
      'Daily guddu thinu guddu ga undu \nDeniki ekkuva stress avaku \nNuv anukunte emaina cheyagalav\nHelp kavali ante mem andharam unam \nSo dw \nBe happy and chill\nRep antha happy ga jolly ga enjoyyyy cheyyyy\nOnce again \nHappiestttttttt birthday guduuuuuu✨️',
  },
  {
    friendName: 'ayrus',
    letterContent:
      'happy birthday egg all the best for ur future vamshi tho happy ga undu ilane tea istu inko amazing year end chey',
  },
  {
    friendName: 'lagging',
    letterContent:
      'happy birthday egg, have a great year ahead. play some more games other than just roblox',
  },
  {
    friendName: 'Arya',
    letterContent:
      'Happy birthday egguu \n Nee life lo eppudu happiness full ga undali, problems anni omelette la fry aipovali 😂. Eppudu ilage navvuthu, andaritho godava paduthu, server lo active ga undali.  Enjoy your day and have an amazing year ahead! ✨ Egg-u! 🥚❤️',
  },
  {
    friendName: 'maomao',
    letterContent:
      'Happy birthday, eggsssuuu (ʘᴗʘ✿)\nKeep being the lovely person you are and may life bring you lots of good things\nHave the best year ahead !! ✨',
  },
  {
    friendName: 'anonymous',
    letterContent:
      'Happy birthday eggsuuu 🥚 \nI hope you get to travel to all the places u ve ever wanted too and make lots of good friends irl too (appudu mamalni marchipoku) and never stop being the cute annoying litle girl that you are 💕💕',
  },
  {
    friendName: 'Sid',
    letterContent:
      "Yoo nihh you are my first friend from this server unfortunately 🥀, asal lawda laga annoying nuvu, full tikka ostadi but that's the best part about you 😈, a VERY VERY HAPPY BIRTHDAY to you bbg, have a great year ahead and don't stop being the annoying girl you are and kodiga irl mida focus chey rather than online 👅",
  },
];

export function createDefaultBirthdayConfig(): BirthdayConfig {
  const letters: FriendLetter[] = FRIEND_LETTERS_DATA.map((entry, i) => {
    const num = i + 1;
    const padded = String(num).padStart(2, '0');
    return {
      index: num,
      paddedNumber: padded,
      friendName: entry.friendName,
      letterContent: entry.letterContent,
    };
  });

  return {
    birthdayGirlName: 'Eggu',
    personalMessage:
      'All 20 of your friends were behind CASE FILE #009. Wishing you the happiest birthday and an unforgettable year ahead!',
    letters,
  };
}
