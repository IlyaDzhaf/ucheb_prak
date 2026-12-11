// Модуль данных: 4 сущности по 15 записей. Поля: id, title, desc, status, date(ISO), owner, priority, email, tags[], meta{}
const LABELS = { events: 'Мероприятия', speakers: 'Спикеры', schedule: 'Расписание', tickets: 'Билеты' };
const ID_PREFIX = { events: 'EV', speakers: 'SP', schedule: 'SL', tickets: 'TK' };
const META_LABELS = { venue: 'Площадка', city: 'Город', topic: 'Тема', company: 'Компания', hall: 'Зал', time: 'Время', price: 'Цена', seat: 'Место' };

// Статус — фиксированный набор значений на сущность: [подпись, тон бейджа].
const STATUS = {
  events: { draft: ['Черновик', 'muted'], open: ['Регистрация', 'info'], live: ['Идёт', 'warn'], done: ['Завершено', 'ok'], canceled: ['Отменено', 'err'] },
  speakers: { confirmed: ['Подтверждён', 'ok'], pending: ['Ожидает', 'warn'], declined: ['Отказ', 'err'] },
  schedule: { planned: ['Запланировано', 'info'], live: ['Идёт', 'warn'], done: ['Прошло', 'ok'] },
  tickets: { available: ['Доступен', 'ok'], sold: ['Продан', 'muted'], reserved: ['Бронь', 'warn'], refunded: ['Возврат', 'err'] }
};
const PRIORITY = { high: ['Высокий', 'err'], medium: ['Средний', 'warn'], low: ['Низкий', 'ok'] };

const DATA = {
  events: Array.from({ length: 15 }, (_, i) => ({
    id: `EV-${String(i + 1).padStart(2, '0')}`,
    title: ['DevConf 2026', 'Product Day', 'AI Summit', 'Frontend Meetup', 'Data Fest', 'Cloud Expo', 'UX Forum', 'Mobile Camp', 'Security Conf', 'Design Week', 'Startup Pitch', 'DevOps Days', 'QA Summit', 'GameDev Conf', 'EdTech Forum'][i],
    desc: ['Конференция для разработчиков', 'День продакт-менеджеров', 'Саммит по ИИ', 'Встреча фронтендеров', 'Фестиваль данных', 'Выставка облачных технологий', 'Форум по UX', 'Лагерь мобильных разработчиков', 'Конференция по безопасности', 'Неделя дизайна', 'Питч стартапов', 'Дни DevOps', 'Саммит тестировщиков', 'Конференция геймдева', 'Форум EdTech'][i],
    status: ['open', 'live', 'done', 'draft', 'open', 'canceled', 'open', 'live', 'open', 'done', 'draft', 'open', 'open', 'live', 'done'][i],
    date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    owner: ['Анна Смирнова', 'Игорь Лебедев', 'Мария Орлова', 'Пётр Ильин', 'Олег Мельников'][i % 5],
    priority: ['high', 'medium', 'low'][i % 3],
    email: `event${i + 1}@sobytie.ru`,
    tags: i % 3 === 0 ? ['VIP'] : i % 3 === 1 ? ['Онлайн'] : [],
    meta: { venue: ['Экспоцентр', 'Технопарк', 'Онлайн', 'Крокус', 'Сколково'][i % 5], city: ['Москва', 'СПб', 'Казань', 'Сочи', 'Онлайн'][i % 5] }
  })),
  speakers: Array.from({ length: 15 }, (_, i) => ({
    id: `SP-${String(i + 1).padStart(2, '0')}`,
    title: ['Алексей Иванов', 'Елена Петрова', 'Дмитрий Соколов', 'Ольга Смирнова', 'Максим Белов', 'Анна Фёдорова', 'Сергей Кузьмин', 'Тимур Асланов', 'Виктор Соловьёв', 'Николай Крайнов', 'Станислав Юдин', 'Глеб Тарасов', 'Роман Никитин', 'Павел Орлов', 'Егор Фомин'][i],
    desc: ['CTO, эксперт по архитектуре', 'Product Lead', 'Data Scientist', 'UX Researcher', 'Frontend Lead', 'Backend Architect', 'DevOps Engineer', 'Mobile Lead', 'Security Expert', 'QA Lead', 'Game Designer', 'EdTech Founder', 'SRE', 'ML Engineer', 'Tech Writer'][i],
    status: ['confirmed', 'pending', 'confirmed', 'declined', 'confirmed'][i % 5],
    date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    owner: ['Анна Смирнова', 'Игорь Лебедев', 'Мария Орлова'][i % 3],
    priority: ['high', 'medium', 'low'][i % 3],
    email: `speaker${i + 1}@sobytie.ru`,
    tags: i % 4 === 0 ? ['Топ'] : [],
    meta: { topic: ['Архитектура', 'Продукт', 'AI', 'UX', 'Frontend', 'Backend', 'DevOps', 'Mobile', 'Security', 'QA', 'GameDev', 'EdTech', 'SRE', 'ML', 'Docs'][i], company: ['Яндекс', 'VK', 'Сбер', 'Тинькофф', 'Ozon'][i % 5] }
  })),
  schedule: Array.from({ length: 15 }, (_, i) => ({
    id: `SL-${String(i + 1).padStart(2, '0')}`,
    title: `Сессия ${i + 1}: ${['Keynote', 'Доклад', 'Воркшоп', 'Панель', 'Круглый стол'][i % 5]}`,
    desc: ['Открытие конференции', 'Практический доклад', 'Интерактивный воркшоп', 'Дискуссия экспертов', 'Обсуждение трендов'][i % 5],
    status: ['planned', 'live', 'done'][i % 3],
    date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    owner: ['Анна Смирнова', 'Игорь Лебедев', 'Мария Орлова'][i % 3],
    priority: ['high', 'medium', 'low'][i % 3],
    email: `session${i + 1}@sobytie.ru`,
    tags: i % 3 === 0 ? ['Срочно'] : [],
    meta: { hall: ['A', 'B', 'C', 'D', 'Online'][i % 5], time: `${String(9 + (i % 8)).padStart(2, '0')}:00` }
  })),
  tickets: Array.from({ length: 15 }, (_, i) => ({
    id: `TK-${String(i + 1).padStart(2, '0')}`,
    title: ['Standard', 'VIP', 'Student', 'Online', 'Business', 'Premium', 'Early Bird', 'Group', 'Press', 'Speaker', 'Workshop', 'Expo', 'Party', 'Stream', 'All Access'][i],
    desc: ['Базовый билет на 1 день', 'VIP с доступом в лаунж', 'Студенческий со скидкой', 'Онлайн-трансляция', 'Бизнес-тариф', 'Премиум-пакет', 'Раннее бронирование', 'Групповой на 5 человек', 'Для прессы', 'Для спикеров', 'Доступ к воркшопам', 'Только выставка', 'Вечерняя программа', 'Только стрим', 'Полный доступ'][i],
    status: ['available', 'sold', 'reserved', 'refunded'][i % 4],
    date: `2026-${String((i % 12) + 1).padStart(2, '0')}-${String((i % 27) + 1).padStart(2, '0')}`,
    owner: ['Анна Смирнова', 'Игорь Лебедев', 'Мария Орлова'][i % 3],
    priority: ['high', 'medium', 'low'][i % 3],
    email: `ticket${i + 1}@sobytie.ru`,
    tags: i % 3 === 0 ? ['VIP'] : [],
    meta: { price: `${[0, 1500, 3000, 5000, 10000, 15000][i % 6]} ₽`, seat: ['A1', 'B2', 'C3', 'D4', '—'][i % 5] }
  }))
};