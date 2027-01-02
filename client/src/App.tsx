import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router";
import { Boundary } from "./components/Boundary";
import { Layout } from "./components/Layout";
import { AuthProvider } from "./features/auth/AuthProvider";
import { RequireAuth } from "./features/auth/RequireAuth";
import { ConcertList } from "./features/concerts/ConcertList";
import { ConcertPage } from "./features/concerts/ConcertPage";
import { NotFoundPage } from "./features/NotFoundPage";
import { PrivacyPage } from "./features/privacy/PrivacyPage";
import { AboutPage } from "./features/about/AboutPage";
import { ContactPage } from "./features/contact/ContactPage";
import { SongsPage } from "./features/songs/SongsPage";
import { AboutProvider } from "./features/about/AboutProvider";
import { GalleryPage } from "./features/gallery/GalleryPage";
import { HomePage } from "./features/home/HomePage";
import { NewsList } from "./features/news/NewsList";
import { StoryPage } from "./features/news/StoryPage";
import { useTurnedPage } from "./components/useTurnedPage";
// Here and not in the admin that needs it: it has to be listening before the
// router is.
import "./lib/historyGuard";
import { useLanguage } from "./lib/useLanguage";
import { useWords } from "./site/useWords";

/*
 * The admin, split off from the rest.
 *
 * Nobody visiting the site ever opens it, and until now every one of them
 * downloaded it anyway: the forms, the picture uploader, the enquiry list.
 * Each of these arrives only when somebody actually goes to its address.
 */
const LoginPage = lazy(() => import("./features/auth/LoginPage").then((m) => ({ default: m.LoginPage })));
const AdminFrame = lazy(() => import("./features/admin/frame/AdminFrame").then((m) => ({ default: m.AdminFrame })));
const AdminHome = lazy(() => import("./features/admin/AdminHome").then((m) => ({ default: m.AdminHome })));
const ConcertsPage = lazy(() => import("./features/admin/concerts/ConcertsPage").then((m) => ({ default: m.ConcertsPage })));
const EditConcertPage = lazy(() => import("./features/admin/concerts/EditConcertPage").then((m) => ({ default: m.EditConcertPage })));
const NewConcertPage = lazy(() => import("./features/admin/concerts/NewConcertPage").then((m) => ({ default: m.NewConcertPage })));
const ChangePasswordPage = lazy(() => import("./features/auth/ChangePasswordPage").then((m) => ({ default: m.ChangePasswordPage })));
const EditStoryPage = lazy(() => import("./features/admin/news/EditStoryPage").then((m) => ({ default: m.EditStoryPage })));
const NewsAdminPage = lazy(() => import("./features/admin/news/NewsAdminPage").then((m) => ({ default: m.NewsAdminPage })));
const NewStoryPage = lazy(() => import("./features/admin/news/NewStoryPage").then((m) => ({ default: m.NewStoryPage })));
const EditPhotoPage = lazy(() => import("./features/admin/photos/EditPhotoPage").then((m) => ({ default: m.EditPhotoPage })));
const PhotosPage = lazy(() => import("./features/admin/photos/PhotosPage").then((m) => ({ default: m.PhotosPage })));
const AboutAdminPage = lazy(() => import("./features/admin/about/AboutAdminPage").then((m) => ({ default: m.AboutAdminPage })));
const PagesAdminPage = lazy(() => import("./features/admin/pages/PagesAdminPage").then((m) => ({ default: m.PagesAdminPage })));
const EnquiriesPage = lazy(() => import("./features/admin/enquiries/EnquiriesPage").then((m) => ({ default: m.EnquiriesPage })));
const SongsAdminPage = lazy(() => import("./features/admin/songs/SongsAdminPage").then((m) => ({ default: m.SongsAdminPage })));
const NewSongPage = lazy(() => import("./features/admin/songs/NewSongPage").then((m) => ({ default: m.NewSongPage })));
const EditSongPage = lazy(() => import("./features/admin/songs/EditSongPage").then((m) => ({ default: m.EditSongPage })));

export default function App() {
  const [lang, setLang] = useLanguage();
  const t = useWords(lang);
  const location = useTurnedPage();

  return (
    <AuthProvider>
      {/* The biography and the links are read once and shared: the footer shows
          the links on every page, and the about page shows both. */}
      <AboutProvider lang={lang}>
        <Layout lang={lang} onLang={setLang} path={location.pathname}>
        <Boundary lang={lang} path={location.pathname}>
        {/* While an admin screen is being fetched. A visitor never sees this:
            everything they can reach is in the first download. */}
        <Suspense fallback={<p>{t("other.loading")}</p>}>
          <Routes location={location}>
            <Route path="/" element={<HomePage lang={lang} />} />

            <Route path="/concerts" element={<ConcertList lang={lang} />} />

            <Route path="/concerts/:slug" element={<ConcertPage lang={lang} />} />

            <Route path="/news" element={<NewsList lang={lang} />} />
            <Route path="/news/:slug" element={<StoryPage lang={lang} />} />

            <Route path="/songs" element={<SongsPage lang={lang} />} />

            <Route path="/gallery" element={<GalleryPage lang={lang} />} />

            <Route path="/about" element={<AboutPage lang={lang} />} />

            <Route path="/contact" element={<ContactPage lang={lang} />} />

            <Route path="/privacy" element={<PrivacyPage lang={lang} />} />

            <Route path="/admin/login" element={<LoginPage lang={lang} />} />

            {/* Everything nested here renders only for a signed-in user.
                RequireAuth has no path of its own — it is a gate, not a page. */}
            <Route element={<RequireAuth />}>
              {/* The frame has no path either: the menu, the messages in the
                  corner and the questions, around every page below. */}
              <Route element={<AdminFrame lang={lang} />}>
                <Route path="/admin" element={<AdminHome lang={lang} />} />
                <Route path="/admin/password" element={<ChangePasswordPage lang={lang} />} />
                <Route path="/admin/concerts" element={<ConcertsPage lang={lang} />} />
                <Route path="/admin/concerts/new" element={<NewConcertPage lang={lang} />} />
                <Route path="/admin/concerts/:id" element={<EditConcertPage lang={lang} />} />
                <Route path="/admin/news" element={<NewsAdminPage lang={lang} />} />
                <Route path="/admin/news/new" element={<NewStoryPage lang={lang} />} />
                <Route path="/admin/news/:id" element={<EditStoryPage lang={lang} />} />
                <Route path="/admin/about" element={<AboutAdminPage lang={lang} />} />
                <Route path="/admin/pages" element={<PagesAdminPage lang={lang} />} />
                {/* One route with and without an id: the list stays as it is
                    while the letters beside it change. */}
                <Route path="/admin/enquiries/:id?" element={<EnquiriesPage lang={lang} />} />
                <Route path="/admin/songs" element={<SongsAdminPage lang={lang} />} />
                <Route path="/admin/songs/new" element={<NewSongPage lang={lang} />} />
                <Route path="/admin/songs/:id" element={<EditSongPage lang={lang} />} />
                <Route path="/admin/photos" element={<PhotosPage lang={lang} />} />
                <Route path="/admin/photos/:id" element={<EditPhotoPage lang={lang} />} />
              </Route>
            </Route>

            <Route path="*" element={<NotFoundPage lang={lang} />} />
          </Routes>
        </Suspense>
        </Boundary>
        </Layout>
      </AboutProvider>
    </AuthProvider>
  );
}