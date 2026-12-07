const TEXT = {
  rules: {
    uk: ["Правила користування", ["Кожне оголошення перевіряє модератор до публікації.", "Заборонено публікувати незаконні товари й послуги, підробки, зброю, ліки за рецептом, а також оголошення з неправдивою інформацією.", "Одне оголошення — один товар або послуга. Дублікати видаляються.", "Розміщення платне згідно з тарифами категорії; кошти за відхилене модератором оголошення можна використати для виправленої версії.", "Продавець відповідає за достовірність опису, фото та ціни.", "Адміністрація може заблокувати акаунт за порушення правил."]],
    ru: ["Правила пользования", ["Каждое объявление проверяет модератор до публикации.", "Запрещено публиковать незаконные товары и услуги, подделки, оружие, рецептурные лекарства и объявления с ложной информацией.", "Одно объявление — один товар или услуга. Дубликаты удаляются.", "Размещение платное по тарифам категории; средства за отклонённое объявление можно использовать для исправленной версии.", "Продавец отвечает за достоверность описания, фото и цены.", "Администрация может заблокировать аккаунт за нарушение правил."]],
    ro: ["Regulament de utilizare", ["Fiecare anunț este verificat de moderator înainte de publicare.", "Este interzisă publicarea bunurilor și serviciilor ilegale, a contrafacerilor, armelor, medicamentelor cu prescripție și a anunțurilor cu informații false.", "Un anunț — un produs sau serviciu. Duplicatele sunt șterse.", "Publicarea este plătită conform tarifelor categoriei; suma pentru un anunț respins poate fi folosită pentru versiunea corectată.", "Vânzătorul răspunde de corectitudinea descrierii, fotografiilor și prețului.", "Administrația poate bloca contul pentru încălcarea regulilor."]],
  },
  privacy: {
    uk: ["Політика конфіденційності", ["Ми обробляємо номер телефону, ім'я, e-mail і дані оголошень для надання послуг платформи (GDPR, закони Молдови та України про захист персональних даних).", "Номер телефону підтверджується SMS-кодом і показується покупцям лише після натискання «Показати телефон».", "Згода на обробку даних фіксується окремо від згоди з правилами, із датою, IP-адресою та версією документа.", "Ви можете запросити копію своїх даних або їх видалення через службу підтримки.", "З фото автоматично видаляються метадані EXIF, включно з геолокацією."]],
    ru: ["Политика конфиденциальности", ["Мы обрабатываем номер телефона, имя, e-mail и данные объявлений для оказания услуг платформы (GDPR, законы Молдовы и Украины о защите персональных данных).", "Номер телефона подтверждается SMS-кодом и показывается покупателям только после нажатия «Показать телефон».", "Согласие на обработку данных фиксируется отдельно от согласия с правилами, с датой, IP-адресом и версией документа.", "Вы можете запросить копию своих данных или их удаление через службу поддержки.", "Из фото автоматически удаляются метаданные EXIF, включая геолокацию."]],
    ro: ["Politica de confidențialitate", ["Prelucrăm numărul de telefon, numele, e-mailul și datele anunțurilor pentru prestarea serviciilor platformei (GDPR, legislația Moldovei și a Ucrainei privind protecția datelor).", "Numărul de telefon este confirmat prin cod SMS și este afișat cumpărătorilor doar după apăsarea „Arată telefonul”.", "Consimțământul pentru prelucrarea datelor se înregistrează separat de acceptarea regulamentului, cu data, adresa IP și versiunea documentului.", "Puteți solicita o copie a datelor sau ștergerea lor prin serviciul de suport.", "Din fotografii se elimină automat metadatele EXIF, inclusiv geolocalizarea."]],
  },
} as const;

export default function LegalPage({ kind, locale }: { kind: "rules" | "privacy"; locale: string }) {
  const [title, items] = TEXT[kind][(locale in TEXT[kind] ? locale : "ro") as "uk"];
  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <p className="eyebrow">◆ webmegamoll ◆</p>
      <h1 className="h-serif mt-3 text-5xl">{title}</h1>
      <p className="mt-2 text-xs text-muted">v. 2026-12-07 · draft — фінальний текст погоджується з юристом</p>
      <div className="gold-rule my-8 h-px w-24" />
      <ol className="space-y-4">
        {items.map((s, i) => (
          <li key={i} className="flex gap-4"><span className="h-serif gold-text text-2xl">{["I", "II", "III", "IV", "V", "VI"][i]}</span><p className="pt-1 text-ivory/85">{s}</p></li>
        ))}
      </ol>
    </article>
  );
}
