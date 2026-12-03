/** Lazy-loaded game components. Keys are used in /oyinlar/:game routes. */
import { lazy } from 'react';
import {
  CircleHelp, CloudRain, Grid3x3, Headphones, Keyboard, Layers, Languages, PenLine, Shuffle, Target,
} from 'lucide-react';

export const GAMES = [
  {
    key: 'flashcards',
    title: 'Kartochkalar',
    desc: 'So‘zlarni aylantirib, ularni tez eslab qoling.',
    icon: Layers,
    color: '#ff5533',
    component: lazy(() => import('./Flashcards')),
  },
  {
    key: 'memory',
    title: 'Juftlikni top',
    desc: 'Nemis va o‘zbek juftliklarini toping.',
    icon: Grid3x3,
    color: '#0e8f82',
    component: lazy(() => import('./Memory')),
  },
  {
    key: 'quiz',
    title: 'Test',
    desc: '10 savol, to‘rtta javob, vaqt cheklangan.',
    icon: CircleHelp,
    color: '#2663d9',
    component: lazy(() => import('./Quiz')),
  },
  {
    key: 'article',
    title: 'Der–Die–Das',
    desc: 'Tushayotgan so‘zni to‘g‘ri artikl bilan kutib oling.',
    icon: Languages,
    color: '#d43a6d',
    component: lazy(() => import('./ArticleGame')),
  },
  {
    key: 'scramble',
    title: 'So‘z yig‘ish',
    desc: 'Aralashtirilgan harflardan so‘z yasang.',
    icon: Shuffle,
    color: '#f6c445',
    component: lazy(() => import('./Scramble')),
  },
  {
    key: 'hangman',
    title: 'Osilgan odam',
    desc: 'Harflarni taxmin qilib, so‘zni toping.',
    icon: PenLine,
    color: '#171a17',
    component: lazy(() => import('./Hangman')),
  },
  {
    key: 'rain',
    title: 'So‘z yomg‘iri',
    desc: 'Tushayotgan so‘zlarni yozib ushlang.',
    icon: CloudRain,
    color: '#0e8f82',
    component: lazy(() => import('./WordRain')),
  },
  {
    key: 'listening',
    title: 'Tinglab top',
    desc: 'Eshitgan so‘zingizni taning yoki yozing.',
    icon: Headphones,
    color: '#2663d9',
    component: lazy(() => import('./Listening')),
  },
  {
    key: 'typing',
    title: 'Tezkor yozuv',
    desc: '45 soniyada imkon qadar ko‘p so‘z yozing.',
    icon: Keyboard,
    color: '#d93c1e',
    component: lazy(() => import('./Typing')),
  },
  {
    key: 'daily',
    title: 'Kunlik chaqiriq',
    desc: 'Hamma uchun bir xil — bugungi 10 savol.',
    icon: Target,
    color: '#f6c445',
    component: lazy(() => import('./DailyChallenge')),
  },
];

export default GAMES;
