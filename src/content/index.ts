import lessonText from "./lessons.md?raw";
import promptText from "./prompts.txt?raw";
import issueText from "./issues.txt?raw";
import glossaryText from "./glossary.txt?raw";
import faqText from "./faq.txt?raw";
import { sources, type SourceKey } from "./sources";

const definitions: [string, string, SourceKey[], string][] = [
  ["Застосунки Windows", "Порівняй сайт, PWA й нативні застосунки та вибери формат.", ["distribution","webdev"], "Сайт~Відкривається за URL|PWA~Встановлюється з браузера на підтримуваних платформах|Нативний застосунок~Використовує інструменти та API ОС"],
  ["Обираємо ідею", "Знайди посильну ідею серед 20 варіантів і визнач перший реліз.", [], "Потреба~Планувати власні справи|Мінімум~Додати і знайти справу|Перевірка~Зміни переживають перезапуск"],
  ["Створюємо з ШІ", "Згенеруй «Мої справи», перевір код і перенеси його на GitHub.", ["studio","vite"], "Промпт~Опис дій і обмежень|Preview~Ручна перевірка результату|GitHub~Доступ до коду та історії"],
  ["Деплой на Vercel", "Отримай стабільну публічну Production URL.", ["vercel","hobby","pricing"], "Import~Дозволь доступ до репозиторію|Build~Перевір preset та build output|Production~Перевір у вікні без авторизації"],
  ["Додаємо PWA", "Налаштуй manifest, іконки, запуск та офлайн-можливості.", ["mdn","webdev","chromeTools"], "Manifest~Назва, іконки та межі запуску|HTTPS~Перевір доступність і походження URL|Встановлення~Перевір у цільовому браузері"],
  ["Офлайн і кеш", "Порівняй стратегії кешу та протестуй роботу без мережі.", ["webdev","chromeTools"], "Install~Створи потрібний кеш|Activate~Прибери свої застарілі версії|Fetch~Поверни ресурс або офлайн-відповідь"],
  ["Іконки й стиль", "Підготуй PNG і перевір безпечну зону для maskable.", ["images","webdev"], "Вихідне SVG~Проста впізнавана форма|PNG~Експорт потрібних розмірів|Maskable~Критичний вміст залишається в центральному колі"],
  ["Аудит PWABuilder", "Прочитай звіт, виправ блокери й повтори аналіз.", ["builder","builderDocs","edgeStore"], "Production URL~Звіт перевіряє публічні ресурси|Виправлення~Спочатку блокери|Повторний звіт~Переконайся, що новий деплой доступний"],
  ["Встановлення в Edge", "Відкрий PWA у власному вікні й перевір керування.", ["edge","edgeInstall"], "Сайт~Відкрий стабільний HTTPS|Apps~Вибери встановлення|Пуск~Запусти PWA окремо"],
  ["Встановлення в Chrome", "Перевір встановлення, видалення та відмінності платформ.", ["chrome","win10"], "Адресний рядок~Пошукай іконку встановлення|Install page as app~Перевір також меню|chrome://apps~Знайди встановлену копію"],
  ["Поширення посиланням", "Надішли HTTPS або QR із короткою інструкцією.", ["edgeInstall","chrome","distribution"], "Посилання~Переконайся, що доступ публічний|Месенджер~Дай крок переходу в Edge або Chrome|Встановлення~Користувач запускає окреме вікно"],
  ["Пакети поза Store", "Зрозумій ролі MSIX, App Installer і цифрового підпису.", ["signing","distribution","releases"], "MSIX~Ідентичність і версія пакета|Підпис~Windows перевіряє видавця та цілісність|Поширення~Випробуй установку у довіреному середовищі"],
  ["Тестування релізу", "Перевір дані, доступність, оновлення і роботу офлайн.", ["chromeTools","cert"], "Application~Перевір manifest та SW|Network~Спробуй повільну мережу та offline|Реліз~Збережи докази й повтори після фіксу"],
  ["Акаунт розробника", "Пройди актуальний onboarding і перевір країну та верифікацію.", ["developer","account","payouts"], "Microsoft Account~Вхід під правильною ідентичністю|Developer Account~Умови та профіль видавця|Partner Center~Доступ до Apps and games"],
  ["Карта Partner Center", "Знайди продукт, ідентичність, подання та звіти.", ["partner","start"], "Overview~Загальний стан продукту|Product management~Ідентичність і керування|Submissions~Пакети, декларації, сертифікація"],
  ["Резервування назви", "Створи запис продукту й перевір доступність назви.", ["reserve","partner"], "New product~Обери MSIX or PWA app|Доступність~Перевір варіант і бренд|Reserve product name~Відкрий запис створеного продукту"],
  ["Product Identity і пакування", "Зістав поля Partner Center із параметрами PWABuilder.", ["edgeStore","builderDocs","training","classic","packageFiles"], "Package ID~Встав точне Identity/Name в Package ID|Publisher ID~Встав точне Identity/Publisher|Файли пакета~Звір ZIP, версію й підтримувані формати"],
  ["Перше Submission", "Заповни основні секції подання і підготуй реліз.", ["submit","start"], "Ціни й ринки~Вибери доступність і Free|Декларації та пакет~Заповни поля за фактичною поведінкою|Listing і Notes~Підготуй матеріали та кроки модератора"],
  ["Декларації та IARC", "Відповідай за фактичними функціями, перевір два приклади.", ["properties","declarations","ratings"], "Properties~Фактична категорія, підтримка й умови|Product declarations~Доступність, покупки, AI та інші застосовні поля|IARC~Відповіді визначають регіональний рейтинг"],
  ["Приватність і ШІ", "Захисти ключі, опиши дані та перевір вимоги §11.16.", ["policies","declarations","vercel"], "Дані~Визнач, що і кому передається|Сервер~Захисти секрет і запит|AI-контент~Познач функцію, перевір результати та скарги"],
  ["Store listing", "Підготуй UA/EN опис, знімки й матеріали магазину.", ["listing","images"], "Опис~Звір фактичні функції та ліміт|Знімки~Перевір розміри та права|Preview~Перевір, як бачить сторінку користувач"],
  ["Сертифікація", "Завантаж пакети, додай нотатки та відстежуй статус.", ["cert","edgeStore","submit"], "Preprocessing~Перевірка базових матеріалів|Certification~Технічні, безпекові та контентні перевірки|In the Store~Звір сторінку та установку"],
  ["Виправлення відмови", "Діагностуй 25 проблем і підготуй повторне подання.", ["errors","policies","cert","support"], "Звіт~Зафіксуй симптом і умову|Виправлення~Повтори первинний сценарій|Повторне подання~Поясни зміну і надай докази"],
  ["Оновлення і підтримка", "Розділи вебреліз, новий пакет і супровід користувачів.", ["update","policies","vercel"], "GitHub → Vercel~Онови вебчастину|Новий пакет~Перевір потребу в поданні|Аналітика й відгуки~Звір якість після публікації"],
];

export const groups = [
  { name: "Вебзастосунок", short: "Веб", range: [1, 4], description: "Від ідеї та промпту до публічного вебзастосунку." },
  { name: "PWA та встановлення", short: "PWA", range: [5, 10], description: "Manifest, офлайн, іконки та окреме вікно Windows." },
  { name: "Поширення і тести", short: "Поширення", range: [11, 13], description: "HTTPS-посилання, пакети і перевірка перед релізом." },
  { name: "Microsoft Store", short: "Store", range: [14, 24], description: "Partner Center, пакування, сертифікація й оновлення." },
];

const lessonBodies = lessonText.split(/<!-- \d+ -->/).slice(1);
export const lessons = definitions.map(([title, description, refs, flow], index) => ({
  id: index + 1,
  title,
  description,
  body: lessonBodies[index].trim(),
  sources: refs.map((key) => sources[key]),
  flow: flow.split("|").map(segment => segment.split("~")),
  group: groups.find(group => index + 1 >= group.range[0] && index + 1 <= group.range[1])!,
}));

const rows = (raw: string) => raw.trim().split("\n").map(line => line.split("|"));
export const prompts = rows(promptText).map(([category, title, task, constraints, verification], index) => ({
  id: index + 1,
  category,
  title,
  body: `Контекст. Працюй із поточним Windows PWA «Мої справи» або з моїм наданим проєктом. Спочатку оглянь наявну реалізацію й зазнач невідомі дані.
Завдання. ${task}
Обмеження. ${constraints}
Критерії успіху й перевірка. ${verification} Поверни перелік змін, спосіб перевірки та фактичний результат. Якщо не можеш виконати тест, назви причину.`,
}));
export const issues = rows(issueText).map(([title, symptom, cause, check, fix]) => ({
  title, symptom, cause, check, fix,
  prompt: `Codex, розбери відмову Windows PWA «${title}». Симптом: ${symptom}. Гіпотеза: ${cause}. Перевірка: ${check}. Запропонуй і реалізуй мінімальний фікс: ${fix}. Збережи дані та безпекові налаштування. Відтвори кейс після змін і поверни диф, результат тесту й текст Notes for certification.`,
}));
export const glossary = rows(glossaryText);
export const faq = rows(faqText);
