import { useState } from "react";
import { Route, Routes } from "react-router";
import type { Lang } from "./api/types";
import { Layout } from "./components/Layout";
import { AdminHome } from "./features/admin/AdminHome";
import { ConcertsPage } from "./features/admin/concerts/ConcertsPage";
import { EditConcertPage } from "./features/admin/concerts/EditConcertPage";
import { NewConcertPage } from "./features/admin/concerts/NewConcertPage";
import { AuthProvider } from "./features/auth/AuthProvider";
import { ChangePasswordPage } from "./features/auth/ChangePasswordPage";
import { LoginPage } from "./features/auth/LoginPage";
import { RequireAuth } from "./features/auth/RequireAuth";
import { ConcertList } from "./features/concerts/ConcertList";
import { ConcertPage } from "./features/concerts/ConcertPage";
import { AboutPage } from "./features/about/AboutPage";
import { ContactPage } from "./features/contact/ContactPage";
import { SongsPage } from "./features/songs/SongsPage";
import { EditSongPage } from "./features/admin/songs/EditSongPage";
import { NewSongPage } from "./features/admin/songs/NewSongPage";
import { SongsAdminPage } from "./features/admin/songs/SongsAdminPage";
import { EnquiriesPage } from "./features/admin/enquiries/EnquiriesPage";
import { AboutProvider } from "./features/about/AboutProvider";
import { AboutAdminPage } from "./features/admin/about/AboutAdminPage";
import { GalleryPage } from "./features/gallery/GalleryPage";
import { HomePage } from "./features/home/HomePage";
import { EditStoryPage } from "./features/admin/news/EditStoryPage";
import { NewsAdminPage } from "./features/admin/news/NewsAdminPage";
import { NewStoryPage } from "./features/admin/news/NewStoryPage";
import { EditPhotoPage } from "./features/admin/photos/EditPhotoPage";
import { PhotosPage } from "./features/admin/photos/PhotosPage";
import { NewsList } from "./features/news/NewsList";
import { StoryPage } from "./features/news/StoryPage";

export default function App() {
  const [lang, setLang] = useState<Lang>("bg");

  return (
    <AuthProvider>
      {/* The biography and the links are read once and shared: the footer shows
          the links on every page, and the about page shows both. */}
      <AboutProvider lang={lang}>
        <Layout lang={lang} onLang={setLang}>
          <Routes>
            <Route path="/" element={<HomePage lang={lang} />} />

            <Route path="/concerts" element={<ConcertList lang={lang} />} />

            <Route path="/concerts/:slug" element={<ConcertPage lang={lang} />} />

            <Route path="/news" element={<NewsList lang={lang} />} />
            <Route path="/news/:slug" element={<StoryPage lang={lang} />} />

            <Route path="/songs" element={<SongsPage lang={lang} />} />

            <Route path="/gallery" element={<GalleryPage lang={lang} />} />

            <Route path="/about" element={<AboutPage lang={lang} />} />

            <Route path="/contact" element={<ContactPage lang={lang} />} />

            <Route path="/admin/login" element={<LoginPage lang={lang} />} />

            {/* Everything nested here renders only for a signed-in user.
                RequireAuth has no path of its own — it is a gate, not a page. */}
            <Route element={<RequireAuth />}>
              <Route path="/admin" element={<AdminHome lang={lang} />} />
              <Route path="/admin/password" element={<ChangePasswordPage lang={lang} />} />
              <Route path="/admin/concerts" element={<ConcertsPage lang={lang} />} />
              <Route path="/admin/concerts/new" element={<NewConcertPage lang={lang} />} />
              <Route path="/admin/concerts/:id" element={<EditConcertPage lang={lang} />} />
            
              <Route path="/admin/news" element={<NewsAdminPage lang={lang} />} />
              <Route path="/admin/news/new" element={<NewStoryPage lang={lang} />} />
              <Route path="/admin/news/:id" element={<EditStoryPage lang={lang} />} />
              <Route path="/admin/about" element={<AboutAdminPage lang={lang} />} />
              <Route path="/admin/enquiries" element={<EnquiriesPage lang={lang} />} />
              <Route path="/admin/songs" element={<SongsAdminPage lang={lang} />} />
              <Route path="/admin/songs/new" element={<NewSongPage lang={lang} />} />
              <Route path="/admin/songs/:id" element={<EditSongPage lang={lang} />} />
              <Route path="/admin/photos" element={<PhotosPage lang={lang} />} />
              <Route path="/admin/photos/:id" element={<EditPhotoPage lang={lang} />} />
            </Route>

            <Route
              path="*"
              element={<h2>{lang === "en" ? "Page not found" : "Страницата я няма"}</h2>}
            />
          </Routes>
        </Layout>
      </AboutProvider>
    </AuthProvider>
  );
}