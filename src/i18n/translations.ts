import { LanguageCode } from '../types/museum';

export interface Translations {
  curatedFor: string;
  madeBy: string;
  enterSubtitle: string;
  enterMuseum: string;
  loadingTitle: string;
  loadingSubtitle: string;
  map: string;
  customize: string;
  decorateMode: string;
  doneDecorating: string;
  dayMode: string;
  nightMode: string;
  showControls: string;
  hideControls: string;
  propose: string;
  nextRoom: string;
  walkHint: string;
  answerPrompt: string;
  answerButton: string;
  notNow: string;
  yes: string;
  no: string;
  replay: string;
  share: string;
  copied: string;
  returnToMuseum: string;
  kissButton: string;
  loveLetterDesk: string;
  memoryJar: string;
  pullAnotherNote: string;
  close: string;
  previous: string;
  next: string;
  daysTogether: string;
  nextAnniversaryIn: string;
  days: string;
  floorPlanTitle: string;
  floorPlanSubtitle: string;
  youAreHere: string;
  hallwayName: string;
  timelineRoomName: string;
  proposalRoomName: string;
  tapRoomTeleport: string;
  tabAlbums: string;
  tabDecorate: string;
  tabLetterJar: string;
  tabMusic: string;
  tabStory: string;
  addAlbum: string;
  addPhoto: string;
  uploadCrop: string;
  captionLabel: string;
  frameStyleLabel: string;
  roomThemeLabel: string;
  roomSongLabel: string;
  placeItemHint: string;
  dragItemHint: string;
  rotateItem: string;
  deleteItem: string;
  saveAndPreview: string;
  copyGiftLink: string;
  resetDefaults: string;
  weatherLabel: string;
  youtubeHint: string;
  uploadMp3: string;
  yesMomentSong: string;
}

const EN: Translations = {
  curatedFor: 'For',
  madeBy: 'Curated by',
  enterSubtitle: 'Walk hand-in-hand through our rooms of memories — there is a surprise waiting at the end.',
  enterMuseum: 'Enter Museum',
  loadingTitle: 'Preparing Your Gallery',
  loadingSubtitle: 'Hanging your frames and lighting the hallway...',
  map: 'Map',
  customize: 'Customize',
  decorateMode: 'Decorate',
  doneDecorating: 'Done Decorating',
  dayMode: 'Day',
  nightMode: 'Night',
  showControls: 'Show Controls',
  hideControls: 'Hide Controls',
  propose: 'Propose',
  nextRoom: 'Next Room',
  walkHint: 'WASD / Joystick to walk · Drag to look · Tap frames, letter desk, or memory jar',
  answerPrompt: 'Tap the screen or press Answer when ready',
  answerButton: 'Answer',
  notNow: 'Not now',
  yes: 'Yes',
  no: 'No',
  replay: 'Replay',
  share: 'Share',
  copied: 'Link Copied',
  returnToMuseum: 'Return to Museum',
  kissButton: 'Kiss',
  loveLetterDesk: 'A Love Letter For You',
  memoryJar: 'Our Memory Jar',
  pullAnotherNote: 'Pull Another Note',
  close: 'Close',
  previous: 'Previous',
  next: 'Next',
  daysTogether: 'Days Together',
  nextAnniversaryIn: 'Next Anniversary In',
  days: 'days',
  floorPlanTitle: 'Museum Floor Plan',
  floorPlanSubtitle: 'Tap any room or wing to teleport the couple there',
  youAreHere: 'Current Wing',
  hallwayName: 'Main Hallway',
  timelineRoomName: 'Timeline Wall',
  proposalRoomName: 'Proposal Sanctuary',
  tapRoomTeleport: 'Tap to visit',
  tabAlbums: 'Albums & Photos',
  tabDecorate: 'Decorate',
  tabLetterJar: 'Letter & Jar',
  tabMusic: 'Music',
  tabStory: 'Story & Avatars',
  addAlbum: 'Add Album Room',
  addPhoto: 'Add Photo',
  uploadCrop: 'Upload & Auto-Crop',
  captionLabel: 'Caption',
  frameStyleLabel: 'Frame Style',
  roomThemeLabel: 'Room Theme',
  roomSongLabel: 'Room Song',
  placeItemHint: 'Click an item below to place it in the current room:',
  dragItemHint: 'Tip: Toggle "Decorate" in the museum to drag items directly on the floor.',
  rotateItem: 'Rotate',
  deleteItem: 'Delete',
  saveAndPreview: 'Save & Preview',
  copyGiftLink: 'Copy Share Link',
  resetDefaults: 'Reset Defaults',
  weatherLabel: 'Atmosphere Effect',
  youtubeHint: 'Add a YouTube link or upload an MP3 for your playlist',
  uploadMp3: 'Upload MP3',
  yesMomentSong: 'Special "Yes" Moment Song',
};

const BN: Translations = {
  curatedFor: 'উপহার:',
  madeBy: 'তৈরি করেছে',
  enterSubtitle: 'হাত ধরে আমাদের স্মৃতির ঘরগুলো ঘুরে দেখো — শেষে রয়েছে একটি বিশেষ সারপ্রাইজ।',
  enterMuseum: 'মিউজিয়ামে প্রবেশ করুন',
  loadingTitle: 'গ্যালারি সাজানো হচ্ছে',
  loadingSubtitle: 'ছবির ফ্রেম ও আলো প্রস্তুত করা হচ্ছে...',
  map: 'ম্যাপ',
  customize: 'কাস্টমাইজ',
  decorateMode: 'সাজান',
  doneDecorating: 'সাজানো শেষ',
  dayMode: 'দিন',
  nightMode: 'রাত',
  showControls: 'কন্ট্রোল দেখান',
  hideControls: 'কন্ট্রোল লুকান',
  propose: 'প্রপোজ',
  nextRoom: 'পরের ঘর',
  walkHint: 'হাঁটতে জয়স্টিক বা WASD ব্যবহার করুন · ফ্রেম, চিঠির ডেস্ক বা মেমোরি জারে ট্যাপ করুন',
  answerPrompt: 'স্ক্রিনে ট্যাপ করুন অথবা উত্তর দিন বাটনে চাপুন',
  answerButton: 'উত্তর দিন',
  notNow: 'এখন না',
  yes: 'হ্যাঁ',
  no: 'না',
  replay: 'আবার দেখুন',
  share: 'শেয়ার করুন',
  copied: 'লিংক কপি হয়েছে',
  returnToMuseum: 'মিউজিয়ামে ফিরুন',
  kissButton: 'চুম্বন',
  loveLetterDesk: 'তোমার জন্য ভালোবাসার চিঠি',
  memoryJar: 'আমাদের মেমোরি জার',
  pullAnotherNote: 'আরেকটি নোট তুলুন',
  close: 'বন্ধ করুন',
  previous: 'আগেরটি',
  next: 'পরেরটি',
  daysTogether: 'একসাথে কাটানো দিন',
  nextAnniversaryIn: 'পরবর্তী বার্ষিকী বাকি',
  days: 'দিন',
  floorPlanTitle: 'মিউজিয়ামের ফ্লোর ম্যাপ',
  floorPlanSubtitle: 'যেকোনো ঘরে যেতে সেই ঘরের ওপর ট্যাপ করুন',
  youAreHere: 'বর্তমান অবস্থান',
  hallwayName: 'মূল করিডোর',
  timelineRoomName: 'টাইমলাইন দেয়াল',
  proposalRoomName: 'প্রপোজাল হল',
  tapRoomTeleport: 'যেতে ট্যাপ করুন',
  tabAlbums: 'অ্যালবাম ও ছবি',
  tabDecorate: 'ডেকোরেশন',
  tabLetterJar: 'চিঠি ও জার',
  tabMusic: 'মিউজিক',
  tabStory: 'গল্প ও অ্যাভাটার',
  addAlbum: 'নতুন অ্যালবাম যোগ করুন',
  addPhoto: 'ছবি যোগ করুন',
  uploadCrop: 'আপলোড ও অটো-ক্রপ',
  captionLabel: 'ক্যাপশন',
  frameStyleLabel: 'ফ্রেমের ধরন',
  roomThemeLabel: 'রুমের থিম',
  roomSongLabel: 'রুমের গান',
  placeItemHint: 'বর্তমান রুমে রাখতে নিচের আইটেমে ক্লিক করুন:',
  dragItemHint: 'টিপস: মিউজিয়ামে "সাজান" মোড চালু করে ফ্লোরে আইটেম ড্র্যাগ করতে পারবেন।',
  rotateItem: 'ঘোরান',
  deleteItem: 'মুছুন',
  saveAndPreview: 'সেভ ও প্রিভিউ',
  copyGiftLink: 'শেয়ার লিংক কপি',
  resetDefaults: 'ডিফল্ট রিসেট',
  weatherLabel: 'আবহ ইফেক্ট',
  youtubeHint: 'প্লেলিস্টে YouTube লিংক দিন অথবা MP3 আপলোড করুন',
  uploadMp3: 'MP3 আপলোড',
  yesMomentSong: '"হ্যাঁ" বলার বিশেষ গান',
};

export function getT(lang: LanguageCode): Translations {
  return lang === 'bn' ? BN : EN;
}
