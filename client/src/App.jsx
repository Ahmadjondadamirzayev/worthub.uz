import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import { Loader } from './components/States';
import { AppProvider } from './context/AppContext';
import { t } from './i18n';
import { adminPath } from './adminPath';
import Home from './pages/Home';
import Dictionary from './pages/Dictionary';
import WordDetail from './pages/WordDetail';
import Levels from './pages/Levels';
import LevelPage from './pages/LevelPage';
import LessonPage from './pages/LessonPage';
import GamesHub from './pages/GamesHub';
import GamePage from './pages/GamePage';
import Review from './pages/Review';
import Profile from './pages/Profile';
import Favorites from './pages/Favorites';
import AppDownload from './pages/AppDownload';
import Login from './pages/Login';
import Register from './pages/Register';
import About from './pages/About';
import Contact from './pages/Contact';
import Privacy from './pages/Privacy';
import Terms from './pages/Terms';
import Grammar from './pages/Grammar';
import GrammarLesson from './pages/GrammarLesson';
import Reading from './pages/Reading';
import ReadingDetail from './pages/ReadingDetail';
import Listening from './pages/Listening';
import ListeningDetail from './pages/ListeningDetail';
import Exams from './pages/Exams';
import ExamFamily from './pages/ExamFamily';
import TestPage from './pages/TestPage';
import AIChat from './pages/AIChat';
import AIWriting from './pages/AIWriting';
import Certificates from './pages/Certificates';
import CertificateSample from './pages/CertificateSample';
import CertificateVerify from './pages/CertificateVerify';
import Roadmap from './pages/Roadmap';
import Blog from './pages/Blog';
import BlogPost from './pages/BlogPost';
import NotFound from './pages/NotFound';

// The private bundle is loaded only when someone opens the exact secret URL.
const AdminApp = lazy(() => import('./admin/AdminApp'));
const adminFallback = <Loader label={t('states.loading')} full />;

export default function App() {
  return (
    <AppProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/darslar" element={<Levels />} />
          <Route path="/lugat" element={<Dictionary />} />
          <Route path="/lugat/:slug" element={<WordDetail />} />
          <Route path="/soz/:id" element={<WordDetail />} />
          <Route path="/darajalar" element={<Levels />} />
          <Route path="/darajalar/:slug" element={<LevelPage />} />
          <Route path="/dars/:id" element={<LessonPage />} />
          <Route path="/grammatika" element={<Grammar />} />
          <Route path="/grammatika/:slug" element={<GrammarLesson />} />
          <Route path="/oqish" element={<Reading />} />
          <Route path="/oqish/:slug" element={<ReadingDetail />} />
          <Route path="/tinglash" element={<Listening />} />
          <Route path="/tinglash/:slug" element={<ListeningDetail />} />
          <Route path="/imtihon" element={<Exams />} />
          <Route path="/imtihon/test/:slug" element={<TestPage />} />
          <Route path="/imtihon/:slug" element={<ExamFamily />} />
          <Route path="/ai-suhbat" element={<AIChat />} />
          <Route path="/ai-yozish" element={<AIWriting />} />
          <Route path="/sertifikatlar" element={<Certificates />} />
          <Route path="/sertifikat-namunasi" element={<CertificateSample />} />
          <Route path="/sertifikat/tekshirish/:code" element={<CertificateVerify />} />
          <Route path="/yol-xaritasi" element={<Roadmap />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
          <Route path="/oyinlar" element={<GamesHub />} />
          <Route path="/oyinlar/:game" element={<GamePage />} />
          <Route path="/takrorlash" element={<Review />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="/sevimlilar" element={<Favorites />} />
          <Route path="/ilova" element={<AppDownload />} />
          <Route path="/kirish" element={<Login />} />
          <Route path="/royxatdan-otish" element={<Register />} />
          <Route path="/biz-haqimizda" element={<About />} />
          <Route path="/aloga" element={<Contact />} />
          <Route path="/maxfiylik" element={<Privacy />} />
          <Route path="/shartlar" element={<Terms />} />
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path={adminPath} element={<Suspense fallback={adminFallback}><AdminApp /></Suspense>} />
        <Route path={`${adminPath}/*`} element={<Suspense fallback={adminFallback}><AdminApp /></Suspense>} />
      </Routes>
    </AppProvider>
  );
}
