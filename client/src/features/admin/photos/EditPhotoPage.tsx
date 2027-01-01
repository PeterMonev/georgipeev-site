import { useRef } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { deletePhoto, listAdminPhotos, updatePhoto } from "../../../api/adminPhotos";
import type { Lang, Localized, PhotoAdminItem } from "../../../api/types";
import { usePageTitle } from "../../../lib/usePageTitle";
import a from "../../../styles/admin.module.css";
import f from "../../../styles/adminForm.module.css";
import { Section } from "../ui/Field";
import { Icon } from "../ui/Icon";
import { LocalizedField } from "../ui/LocalizedField";
import { PageHead } from "../ui/PageHead";
import { SaveBar } from "../ui/SaveBar";
import { Empty, LoadError, Skeleton } from "../ui/States";
import { Switch } from "../ui/Switch";
import { useEditor } from "../ui/useEditor";
import { useLoad } from "../ui/useLoad";
import { useRemove } from "../ui/useRemove";
import { FocusPicker, type Focus } from "./FocusPicker";
import styles from "./PhotosAdmin.module.css";

export function EditPhotoPage({ lang }: { lang: Lang }) {
  const en = lang === "en";
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const remove = useRemove(lang);
  // The whole gallery and not one picture: it is the same small answer, and
  // with it the next picture is one press away.
  const { state, reload, change } = useLoad(listAdminPhotos);
  usePageTitle(en ? "Picture" : "Снимка", lang);

  const back = { to: "/admin/photos", label: en ? "All pictures" : "Всички снимки" };
  const title = en ? "Picture" : "Снимка";

  if (state.status === "loading") {
    return (
      <section>
        <PageHead back={back} title={title} />
        <Skeleton lang={lang} rows={2} shape="block" />
      </section>
    );
  }

  if (state.status !== "ready") return <LoadError lang={lang} onRetry={reload} />;

  const photos = state.data;
  const index = photos.findIndex((photo) => photo.id === id);
  const photo = photos[index];

  if (photo === undefined) {
    return (
      <section>
        <PageHead back={back} title={title} />
        <Empty icon="photos" title={en ? "There is no such picture" : "Няма такава снимка"}>
          {en ? "It has probably been deleted." : "Сигурно вече е изтрита."}
        </Empty>
      </section>
    );
  }

  const beside = (by: number, icon: "left" | "right", label: string) => {
    const other = photos[index + by];
    return other === undefined ? (
      <span className={a.icon} aria-hidden="true" style={{ opacity: 0.3 }}>
        <Icon name={icon} />
      </span>
    ) : (
      // In place of this one: back leads to the gallery, not through every
      // picture that was looked at.
      <Link to={`/admin/photos/${other.id}`} replace className={a.icon} aria-label={label} title={label}>
        <Icon name={icon} />
      </Link>
    );
  };

  return (
    <section>
      <PageHead back={back} title={title}>
        <div className={styles.turn}>
          {beside(-1, "left", en ? "Previous" : "Предишна")}
          <small>
            {index + 1} / {photos.length}
          </small>
          {beside(1, "right", en ? "Next" : "Следваща")}
        </div>
        <button
          type="button"
          className="btn btn-quiet btn-danger"
          onClick={async () => {
            const isGone = await remove(
              {
                title: en ? "Delete this picture?" : "Да изтрия ли снимката?",
                text: en
                  ? "It cannot be brought back. To take it off the site and keep it, hide it instead."
                  : "После няма връщане. Ако искаш само да не се вижда на сайта, скрий я.",
                yes: en ? "Delete" : "Изтрий",
                isDanger: true,
              },
              () => deletePhoto(photo.id),
            );
            if (isGone) await navigate("/admin/photos");
          }}
        >
          <Icon name="trash" size={16} />
          {en ? "Delete" : "Изтрий"}
        </button>
      </PageHead>

      {/* Keyed by id: the next picture gets a fresh form, not the last one's words. */}
      <PhotoForm
        key={photo.id}
        lang={lang}
        photo={photo}
        onSaved={(saved) => change((all) => all.map((p) => (p.id === saved.id ? saved : p)))}
      />
    </section>
  );
}

type FormValues = { alt: Localized; focus: Focus; isPublished: boolean };

const initialValues = (photo: PhotoAdminItem): FormValues => ({
  alt: photo.alt,
  focus: { x: photo.focusX, y: photo.focusY },
  isPublished: photo.isPublished,
});

function PhotoForm({
  lang,
  photo,
  onSaved,
}: {
  lang: Lang;
  photo: PhotoAdminItem;
  onSaved: (photo: PhotoAdminItem) => void;
}) {
  const en = lang === "en";
  const form = useRef<HTMLFormElement>(null);
  const editor = useEditor(() => initialValues(photo), lang, form);
  const { values, set, errors } = editor;

  async function save(): Promise<FormValues> {
    const saved = await updatePhoto(photo.id, {
      alt: { bg: values.alt.bg.trim(), en: values.alt.en.trim() },
      focusX: values.focus.x,
      focusY: values.focus.y,
      isPublished: values.isPublished,
    });
    onSaved(saved);
    return initialValues(saved);
  }

  return (
    <form
      ref={form}
      onSubmit={(event) => void editor.submit(event, () => ({}), save)}
      className={f.editor}
      noValidate
    >
      <div className={f.main}>
        <Section
          title={en ? "Where the light falls" : "Къде пада светлината"}
          about={
            en
              ? "Press the face, or whatever matters most. However the site crops the picture, this stays in it."
              : "Цъкни върху лицето или върху най-важното. Както и да отреже сайтът снимката, то остава вътре."
          }
        >
          <FocusPicker
            lang={lang}
            urls={photo.urls}
            alt={values.alt.bg}
            size={{ width: photo.width, height: photo.height }}
            value={values.focus}
            onChange={(focus) => set("focus", focus)}
          />
        </Section>

        <Section title={en ? "In words" : "С думи"}>
          <LocalizedField
            lang={lang}
            label={en ? "What is in the picture" : "Какво има на снимката"}
            value={values.alt}
            onChange={(alt) => set("alt", alt)}
            messages={errors.alt}
            maxLength={300}
            isOptional
            placeholder={{ bg: "Георги на сцената в Пловдив", en: "Georgi on stage in Plovdiv" }}
            hint={
              en
                ? "Read out to people who cannot see it, and by Google."
                : "Чува го човек, който не вижда, и го чете Google."
            }
          />
        </Section>
      </div>

      <SaveBar lang={lang} isDirty={editor.isDirty} outcome={editor.outcome}>
        <Switch lang={lang} isOn={values.isPublished} onChange={(isOn) => set("isPublished", isOn)} />
      </SaveBar>
    </form>
  );
}
