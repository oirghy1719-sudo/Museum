import { AvatarOutfit, DecorItemType, LanguageCode, RoomId, RoomTheme } from '../types/museum';

export interface Translations {
  navMuseum: string;
  navTimeline: string;
  navAdmin: string;
  music: string;
  muted: string;
  signOut: string;
  viewMuseum: string;
  skipIntro: string;
  showControls: string;
  hideControls: string;
  nextMemory: string;
  walkToEnd: string;
  surprise: string;
  dance: string;
  stopDance: string;
  customize: string;
  controlsHint: string;
  danceHint: string;
  dragItemHint: string;
  proposalPrompt: string;
  answerAction: (name: string) => string;
  kissQuestion: (name: string) => string;
  notNow: string;
  yes: string;
  no: string;
  kissPartner: (name: string) => string;
  replayMuseum: string;
  viewTimeline: string;
  proposalQuestion: string;
  proposalAccepted: string;
  returnToMuseum: string;
  proposalNoPrompts: string[];
  pleaseSayYes: string;
  chronologicalCollection: string;
  oldestToNewest: string;
  newestToOldest: string;
  loadingTimeline: string;
  noMemoriesYet: string;
  noMemoriesHint: string;
  customizeTitle: string;
  tabGeneral: string;
  tabDecorate: string;
  tabOutfits: string;
  museumTitleLabel: string;
  yourNameLabel: string;
  partnerNameLabel: string;
  languageLabel: string;
  replayIntro: string;
  saveToSupabase: string;
  saving: string;
  savedNotice: string;
  roomThemeLabel: string;
  applyAllRooms: string;
  rooms: Record<RoomId, string>;
  themes: Record<RoomTheme, string>;
  addDecorLabel: string;
  placedDecorLabel: string;
  noDecorPlaced: string;
  rotateLeft: string;
  rotateRight: string;
  removeItem: string;
  decorNames: Record<DecorItemType, string>;
  outfitsLabel: (name: string) => string;
  outfits: Record<AvatarOutfit, string>;
  close: string;
}

const EN: Translations = {
  navMuseum: '3D Museum',
  navTimeline: 'Timeline',
  navAdmin: 'Admin',
  music: 'Music',
  muted: 'Muted',
  signOut: 'Sign Out',
  viewMuseum: 'View Museum',
  skipIntro: 'Skip',
  showControls: 'Show Controls',
  hideControls: 'Hide Controls',
  nextMemory: 'Next Memory',
  walkToEnd: 'Walk to End',
  surprise: 'Surprise',
  dance: 'Dance',
  stopDance: 'Stop',
  customize: 'Customize',
  controlsHint: 'Use WASD / Joystick to walk · Drag to look · Click any framed photo to inspect',
  danceHint: 'Waltzing together · Tap screen or Stop to return',
  dragItemHint: 'Tip: Drag placed items on the floor in 3D to move them',
  proposalPrompt: 'Click the wall screen or open the question',
  answerAction: (name) => `Answer ${name}`,
  kissQuestion: (name) => `${name} wants to kiss you`,
  notNow: 'Not now',
  yes: 'Yes',
  no: 'No',
  kissPartner: (name) => `Kiss ${name}`,
  replayMuseum: 'Replay Museum',
  viewTimeline: 'View Timeline',
  proposalQuestion: 'Will you marry me? 🥺❤️',
  proposalAccepted: 'forever starts now ❤️',
  returnToMuseum: 'Return to Museum',
  proposalNoPrompts: [
    'are you sure? 👀',
    'think again ❤️',
    'pretty please 🥺',
    'you know you want to 🥹',
    'really really sure? 💕',
  ],
  pleaseSayYes: 'please say yes 🥺',
  chronologicalCollection: 'Chronological Collection',
  oldestToNewest: 'Oldest to Newest',
  newestToOldest: 'Newest to Oldest',
  loadingTimeline: 'Loading timeline...',
  noMemoriesYet: 'No Memories Yet',
  noMemoriesHint: 'Sign in at /admin to upload your first memory photograph.',
  customizeTitle: 'Customize Museum',
  tabGeneral: 'General',
  tabDecorate: 'Decorate',
  tabOutfits: 'Outfits',
  museumTitleLabel: 'Museum Title',
  yourNameLabel: 'Your Name',
  partnerNameLabel: 'Partner Name',
  languageLabel: 'Language',
  replayIntro: 'Replay Intro',
  saveToSupabase: 'Save Names to Museum',
  saving: 'Saving...',
  savedNotice: 'Saved to museum settings.',
  roomThemeLabel: 'Room Theme',
  applyAllRooms: 'Apply to All Rooms',
  rooms: {
    foyer: 'Entrance Foyer',
    gallery: 'Memory Hall',
    sanctuary: 'Proposal Hall',
  },
  themes: {
    classic: 'Classic Gallery',
    bengali: 'Bengali Wedding / Pohela',
  },
  addDecorLabel: 'Add Decorations',
  placedDecorLabel: 'Placed Items',
  noDecorPlaced: 'No items placed yet. Tap any item above to add it.',
  rotateLeft: 'Rotate Left',
  rotateRight: 'Rotate Right',
  removeItem: 'Delete',
  decorNames: {
    marigold_garland: 'Marigold Garland',
    alpona_rug: 'Alpona Rug',
    brass_lamp: 'Brass Lamp (Pradip)',
    diya_set: 'Diya Set',
    flower_swing: 'Flower Swing (Dolna)',
    rickshaw_prop: 'Rickshaw Prop',
  },
  outfitsLabel: (name) => `${name} — Outfit`,
  outfits: {
    default: 'Default',
    bengali: 'Bengali Traditional',
    modern: 'Modern',
  },
  close: 'Close',
};

const BN: Translations = {
  navMuseum: '৩ডি জাদুঘর',
  navTimeline: 'টাইমলাইন',
  navAdmin: 'অ্যাডমিন',
  music: 'সঙ্গীত',
  muted: 'মিউট',
  signOut: 'সাইন আউট',
  viewMuseum: 'জাদুঘর দেখুন',
  skipIntro: 'এড়িয়ে যান',
  showControls: 'নিয়ন্ত্রণ দেখুন',
  hideControls: 'নিয়ন্ত্রণ লুকান',
  nextMemory: 'পরবর্তী স্মৃতি',
  walkToEnd: 'শেষে যান',
  surprise: 'সারপ্রাইজ',
  dance: 'নাচ',
  stopDance: 'থামুন',
  customize: 'কাস্টমাইজ',
  controlsHint: 'হাঁটতে WASD / জয়স্টিক ব্যবহার করুন · ঘুরিয়ে দেখতে টানুন · ছবিতে ক্লিক করুন',
  danceHint: 'একসাথে ওয়াল্টজ নাচ · থামাতে স্ক্রিনে ট্যাপ বা "থামুন" চাপুন',
  dragItemHint: 'টিপস: মেঝেতে রাখা জিনিস ড্র্যাগ করে সরাতে পারবেন',
  proposalPrompt: 'দেয়ালের স্ক্রিনে ক্লিক করুন অথবা প্রশ্নটি খুলুন',
  answerAction: (name) => `${name}-কে উত্তর দিন`,
  kissQuestion: (name) => `${name} তোমাকে চুমু খেতে চায়`,
  notNow: 'এখন না',
  yes: 'হ্যাঁ',
  no: 'না',
  kissPartner: (name) => `${name}-কে চুমু দাও`,
  replayMuseum: 'আবার দেখুন',
  viewTimeline: 'টাইমলাইন দেখুন',
  proposalQuestion: 'তুমি কি আমাকে বিয়ে করবে? 🥺❤️',
  proposalAccepted: 'চিরকালের শুরু এখন ❤️',
  returnToMuseum: 'জাদুঘরে ফিরুন',
  proposalNoPrompts: [
    'সত্যিই কি তাই? 👀',
    'আবার ভেবে দেখো ❤️',
    'প্লিজ না বলো না 🥺',
    'তুমি তো চাও বলো 🥹',
    'একদম নিশ্চিত তো? 💕',
  ],
  pleaseSayYes: 'প্লিজ হ্যাঁ বলো 🥺',
  chronologicalCollection: 'সময়ানুক্রমিক সংগ্রহ',
  oldestToNewest: 'পুরনো থেকে নতুন',
  newestToOldest: 'নতুন থেকে পুরনো',
  loadingTimeline: 'টাইমলাইন লোড হচ্ছে...',
  noMemoriesYet: 'এখনো কোনো স্মৃতি নেই',
  noMemoriesHint: 'প্রথম ছবি আপলোড করতে /admin এ সাইন ইন করুন।',
  customizeTitle: 'জাদুঘর সাজান',
  tabGeneral: 'সাধারণ',
  tabDecorate: 'সাজসজ্জা',
  tabOutfits: 'পোশাক',
  museumTitleLabel: 'জাদুঘরের শিরোনাম',
  yourNameLabel: 'আপনার নাম',
  partnerNameLabel: 'সঙ্গীর নাম',
  languageLabel: 'ভাষা',
  replayIntro: 'ইন্ট্রো আবার দেখুন',
  saveToSupabase: 'জাদুঘরে নাম সংরক্ষণ করুন',
  saving: 'সংরক্ষণ হচ্ছে...',
  savedNotice: 'সেটিংস সংরক্ষণ করা হয়েছে।',
  roomThemeLabel: 'রুমের থিম',
  applyAllRooms: 'সব রুমে প্রয়োগ করুন',
  rooms: {
    foyer: 'প্রবেশ কক্ষ',
    gallery: 'স্মৃতি গ্যালারি',
    sanctuary: 'প্রস্তাব কক্ষ',
  },
  themes: {
    classic: 'ক্লাসিক গ্যালারি',
    bengali: 'বাঙালি বিয়ে / পহেলা বৈশাখ',
  },
  addDecorLabel: 'সাজসজ্জা যোগ করুন',
  placedDecorLabel: 'রাখা জিনিসসমূহ',
  noDecorPlaced: 'এখনো কিছু রাখা হয়নি। যোগ করতে উপরের আইটেমে ট্যাপ করুন।',
  rotateLeft: 'বামে ঘোরান',
  rotateRight: 'ডানে ঘোরান',
  removeItem: 'মুছুন',
  decorNames: {
    marigold_garland: 'গাঁদা ফুলের মালা',
    alpona_rug: 'আলপনা গালিচা',
    brass_lamp: 'পিতলের প্রদীপ',
    diya_set: 'মাটির প্রদীপের সারি',
    flower_swing: 'ফুলসজ্জিত দোলনা',
    rickshaw_prop: 'রিকশা প্রপ',
  },
  outfitsLabel: (name) => `${name} — পোশাক`,
  outfits: {
    default: 'ডিফল্ট',
    bengali: 'বাঙালি ঐতিহ্যবাহী',
    modern: 'আধুনিক',
  },
  close: 'বন্ধ করুন',
};

export function getTranslations(lang: LanguageCode): Translations {
  return lang === 'bn' ? BN : EN;
}
