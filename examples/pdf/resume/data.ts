// Ported from, with licenses in packages/pdf/THIRD_PARTY_NOTICES.md:
// - react-pdf: apps/examples/src/examples/resume

export type Layout = 'portrait' | 'landscape' | 'narrow';

export const experienceData = [
  {
    company: 'Starward Temple, Halcyon Prime',
    date: 'A long time ago...',
    details: [
      'Started a new Starward Temple in order to train the next generation of Starward Masters',
      'Discovered and trained a new generation of Starward Knights, which he recruited from within the Free Colonies',
      'Communicates with decesased Starward Masters such as Corin Vale, Master Odo, Elian Marsh in order to learn the secrets of the Starward Order',
    ],
    position: 'Head Starward Master',
  },
  {
    company: 'Free Colonies Alliance',
    date: 'A long time ago...',
    details: [
      'Lead legions of troops into battle while demonstrating bravery, competence and honor',
      'Created complicated battle plans in conjunction with other Alliance leaders in order to ensure the greatest chance of success',
      'Defeated Lord Malrec in single-combat, and convinced him to betray his mentor, the Regent',
    ],
    position: 'General',
  },
  {
    company: 'Free Colonies Alliance',
    date: 'A long time ago...',
    details: [
      'Destroyed the Iron Citadel by using the Starlight to find its only weakness and delivering a torpedo into the center of the ship',
      'Commanded of squadron of Skyblades into battle',
      'Defeated an enemy Strider single handedly after his ship was destroyed',
      'Awarded a medal for valor and bravery in battle for his successful destruction of the Iron Citadel',
    ],
    position: 'Lieutenant Commander',
  },
  {
    company: 'Dunmarrow Moisture Refinery',
    date: 'A long time ago...',
    details: [
      'Replaced damaged power converters',
      'Performed menial labor thoughout the farm in order to ensure its continued operation',
    ],
    position: 'Moisture Farmer',
  },
];

export const skills = [
  'Completed Starward Master training and built a lightblade from scratch in order to do battle against the Dominion',
  'Defeated the Grothak and rescued Princess Sera from Vosh the Elder',
  'Competent fighter pilot as well as an excelent shot with nearly any weapon',
];
