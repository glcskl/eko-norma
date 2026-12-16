/* ============================================================
   ЭкоНорма BY — интерактив лендинга
   ============================================================ */

(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /* ---------- Мобильное меню ---------- */
  const toggle = document.querySelector(".menu-toggle");
  const nav = document.getElementById("nav");

  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------- Тень шапки при прокрутке ---------- */
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 20);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  /* ---------- Появление блоков при прокрутке ---------- */
  const revealItems = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    revealItems.forEach((el) => revealObserver.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("visible"));
  }

  /* ---------- Подсветка активного пункта меню ---------- */
  const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute("href")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ---------- Анимация счётчиков ---------- */
  const counters = document.querySelectorAll("[data-count]");
  const animateCounter = (el) => {
    const target = Number(el.dataset.count || 0);
    const duration = 1200;
    const start = performance.now();

    const step = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = String(Math.round(target * eased));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  if ("IntersectionObserver" in window && counters.length) {
    const counterObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateCounter(entry.target);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.5 }
    );
    counters.forEach((el) => counterObserver.observe(el));
  } else {
    counters.forEach((el) => (el.textContent = el.dataset.count));
  }

  /* ---------- Заполнение шкалы готовности в кабинете ---------- */
  const gauge = document.querySelector(".gauge");
  if (gauge) {
    const target = 92;
    const start = performance.now() + 350;
    const step = (now) => {
      const t = Math.min(Math.max((now - start) / 1300, 0), 1);
      const eased = 1 - Math.pow(1 - t, 3);
      gauge.style.setProperty("--gauge", String(Math.round(target * eased)));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------- Чек-лист готовности ---------- */
  const boxes = Array.from(document.querySelectorAll(".check-item input"));
  const answerCount = document.getElementById("answerCount");
  const progressFill = document.getElementById("progressFill");
  const checkBtn = document.getElementById("checkBtn");
  const result = document.getElementById("demoResult");
  const resultTitle = document.getElementById("resultTitle");
  const resultScore = document.getElementById("resultScore");
  const resultText = document.getElementById("resultText");
  const protocolBtn = document.getElementById("protocolBtn");
  const protocol = document.getElementById("protocol");

  let latestScore = 0;
  let latestChecks = [];

  const updateProgress = () => {
    const done = boxes.filter((box) => box.checked).length;
    if (answerCount) answerCount.textContent = `${done} / ${boxes.length}`;
    if (progressFill) progressFill.style.width = `${(done / boxes.length) * 100}%`;
    if (result) result.hidden = true;
    if (protocol) protocol.hidden = true;
  };

  boxes.forEach((box) => box.addEventListener("change", updateProgress));
  updateProgress();

  if (checkBtn) {
    checkBtn.addEventListener("click", () => {
      const checked = boxes.filter((box) => box.checked);
      latestScore = Math.round((checked.length / boxes.length) * 100);
      latestChecks = checked.map((box) => box.closest(".check-item").querySelector("span:last-child").textContent.trim());

      let title, text;
      if (latestScore === 100) {
        title = "Отличная готовность!";
        text = "Все ключевые документы на месте. Осталось поддержать актуальность записей — сервис сделает это за вас.";
      } else if (latestScore >= 60) {
        title = "Есть куда расти";
        text = "Основа есть, но несколько документов отсутствуют. Именно их чаще всего и запрашивает инспектор.";
      } else {
        title = "Есть серьёзные пробелы";
        text = "Без полного пакета документов проверка обернётся предписанием или штрафом. Начните с паспортов и журнала учёта.";
      }

      resultTitle.textContent = title;
      resultScore.textContent = latestScore + "%";
      resultText.textContent = text;
      result.hidden = false;
      protocol.hidden = true;
      result.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  if (protocolBtn && protocol) {
    protocolBtn.addEventListener("click", () => {
      const now = new Date().toLocaleString("ru-BY", { dateStyle: "long", timeStyle: "short" });
      const lines = [
        "ПРОТОКОЛ ЭКСПРЕСС-ПРОВЕРКИ ГОТОВНОСТИ",
        "------------------------------------------------------------",
        "Сервис: ЭкоНорма BY (демонстрационный расчёт)",
        "Дата: " + now,
        "Индекс готовности: " + latestScore + "%",
        "",
        "Подтверждено (" + latestChecks.length + "):",
        ...(latestChecks.length ? latestChecks.map((item) => "  [+] " + item) : ["  — нет подтверждений —"]),
        "",
        "Не заполнено (" + (boxes.length - latestChecks.length) + "):",
        ...boxes.filter((b) => !b.checked).map((b) => "  [ ] " + b.closest(".check-item").querySelector("span:last-child").textContent.trim()),
        "",
        "Рекомендация: " + (latestScore === 100
          ? "поддерживать актуальность документов и проходить проверку знаний раз в полгода."
          : "закрыть пропущенные позиции до плановой проверки; установить напоминания в Telegram-боте."),
        "------------------------------------------------------------",
        "Документ сформирован в демо-режиме и не является официальным.",
      ];
      protocol.textContent = lines.join("\n");
      protocol.hidden = false;
      protocol.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  }

  /* ---------- Демо-форма заявки ---------- */
  const leadForm = document.getElementById("leadForm");
  const formNote = document.getElementById("formNote");

  if (leadForm) {
    leadForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const email = document.getElementById("email");
      const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
      formNote.classList.toggle("success", valid);
      formNote.textContent = valid
        ? "Спасибо! В демо-версии заявка не отправляется — подключите бэкенд или Telegram-бот."
        : "Проверьте формат e-mail (например, name@company.by).";
      if (valid) leadForm.reset();
    });
  }

  /* ---------- CJM (Customer Journey Map) ---------- */
  const cjmData = {
    owner: {
      note: '<strong>Владелец МСБ</strong> — отвечает за риск штрафов и хочет спокойствие перед проверкой Минприроды без найма штатного эколога.',
      stages: [
        { title: 'Осознание проблемы', action: 'Получает сигнал о проверке или штрафе; слышит о Постановлении № 31.', touch: 'Новости, коллеги, инспекция, бухгалтер.', pain: 'Страх штрафа до 500 БВ (до 22 500 BYN) и остановки деятельности.', solution: 'Контент «что грозит за отсутствие журналов» + калькулятор риска.' },
        { title: 'Поиск решения', action: 'Спрашивает бухгалтера, ищет шаблоны ПОД-9/ПОД-10 и консультантов.', touch: 'Google/Яндекс, чаты, бухгалтерские партнёры.', pain: 'Консультанты дорого, ERP сложно, Excel ненадёжен.', solution: 'SEO-страницы под ПОД-9/ПОД-10, понятное предложение: 240 BYN/год.' },
        { title: 'Знакомство с ЭкоНорма BY', action: 'Проходит бесплатный чек-лист/калькулятор готовности.', touch: 'Лендинг, демо «Индекс готовности», Telegram.', pain: 'Не понимает, какие документы отсутствуют именно у него.', solution: 'Демо-чеклист за 30 сек + протокол пробелов и понятный план действий.' },
        { title: 'Онбординг', action: 'Регистрирует компанию, площадку, ответственного.', touch: 'Веб-кабинет, мастер настройки.', pain: 'Нет времени и ИТ-ресурсов на внедрение.', solution: 'Пошаговый мастер: профиль и первый журнал за 5 минут, без ИТ-отдела.' },
        { title: 'Регулярное использование', action: 'Контролирует статус готовности раз в неделю/месяц.', touch: 'Дашборд, e-mail/Telegram-отчёт.', pain: 'Не видно общей картины по площадкам и рискам.', solution: '«Индекс готовности» и отчёт собственника: что ок, что нужно закрыть.' },
        { title: 'Успешная проверка', action: 'Предоставляет инспектору журналы, паспорта, акты.', touch: 'Выгрузка PDF/печать, кабинет.', pain: 'До этого проверка = стресс и аврал.', solution: 'Пакет документов в одном месте, история изменений, протокол готовности.' },
        { title: 'Продление и рекомендация', action: 'Продлевает подписку, рекомендует партнёрам.', touch: 'Счёт в BYN, поддержка, партнёрская программа.', pain: 'Опасение «заплатил и не пользуюсь».', solution: 'Напоминания о ценности, отчёты об экономии времени, бонус за рекомендацию.' }
      ]
    },
    accountant: {
      note: '<strong>Главный бухгалтер</strong> — ведёт учёт отходов «заодно» с основной работой, боится ошибок в формах и сроках.',
      stages: [
        { title: 'Осознание проблемы', action: 'Обнаруживает, что журналы ПОД-9/10 не заполнены или устарели.', touch: 'Запрос руководителя, письмо инспекции.', pain: 'Лишняя ответственность и риск ошибки в незнакомой сфере.', solution: 'Шаблоны под формы РБ и подсказки по заполнению.' },
        { title: 'Поиск решения', action: 'Ищет готовые Excel-шаблоны и инструкции.', touch: 'Поисковики, форумы бухгалтеров, Telegram-чаты.', pain: 'Шаблоны не обновляются, легко ошибиться в кодах отходов.', solution: 'Актуальный классификатор отходов и формы ПОД-9/ПОД-10 «из коробки».' },
        { title: 'Знакомство с ЭкоНорма BY', action: 'Тестирует демо, проверяет, совпадают ли формы.', touch: 'Демо-кабинет, примеры документов.', pain: 'Недоверие к «ещё одному сервису».', solution: 'Прозрачный демо-расчёт, локализация под РБ, закрывающие документы.' },
        { title: 'Онбординг', action: 'Вносит отходы, контрагентов, ответственных.', touch: 'Веб-кабинет, импорт/подсказки.', pain: 'Долгий ручной ввод.', solution: 'Справочник отходов, автоподстановка кодов, настройка за 5 минут.' },
        { title: 'Регулярное использование', action: 'Ежемесячно заполняет журналы, формирует акты.', touch: 'Кабинет, Telegram-напоминания.', pain: 'Забывает сроки, путает версии файлов.', solution: 'Автозаполнение ПОД-9/10, напоминания в Telegram, единая история.' },
        { title: 'Успешная проверка', action: 'Быстро выгружает нужные документы по запросу.', touch: 'Экспорт PDF/Excel, печать.', pain: 'Аварийный поиск документов по папкам.', solution: 'Один клик — журнал/акт/паспорт, всё актуально и в одном месте.' },
        { title: 'Продление и рекомендация', action: 'Включает сервис в регулярный рабочий процесс.', touch: 'Продление в BYN, поддержка.', pain: 'Нужно обосновать стоимость руководителю.', solution: 'Отчёт: время сэкономлено, риски закрыты, цена меньше штрафа/консультанта.' }
      ]
    },
    eco: {
      note: '<strong>Ответственный / эколог</strong> — фактически отвечает за журналы и соответствие требованиям, часто совмещает роли.',
      stages: [
        { title: 'Осознание проблемы', action: 'Понимает, что не успевает вести учёт по площадкам.', touch: 'Обход площадок, запросы руководства.', pain: 'Много объектов, разрозненные данные, высокий личный риск.', solution: 'Единый реестр отходов и площадок с понятным статусом.' },
        { title: 'Поиск решения', action: 'Сравнивает Excel, консультантов и ERP.', touch: 'Проф. сообщества, коллеги, сайты.', pain: 'ERP дорогие и не под РБ, Excel ломается при передаче.', solution: 'Лёгкий SaaS под РБ: ПОД-9/10, паспорта, акты без внедрения ERP.' },
        { title: 'Знакомство с ЭкоНорма BY', action: 'Проверяет классификатор и корректность форм.', touch: 'Демо, карточки отходов.', pain: 'Сомнение в соответствии законодательству РБ.', solution: 'Классификатор отходов РБ, шаблоны по Постановлению № 31.' },
        { title: 'Онбординг', action: 'Заводит места накопления, отходы, паспорта.', touch: 'Веб-кабинет, мастер инвентаризации.', pain: 'Сложно стартовать «с нуля».', solution: 'Мастер инвентаризации и готовые поля для паспорта отхода.' },
        { title: 'Регулярное использование', action: 'Вносит движения отходов, контролирует договоры и акты.', touch: 'Кабинет, Telegram-бот, календарь.', pain: 'Срывы сроков, забытые акты, человеческий фактор.', solution: 'Telegram-напоминания, автогенерация актов, контроль сроков договоров.' },
        { title: 'Успешная проверка', action: 'Показывает полный пакет документов и историю.', touch: 'Проверка Минприроды, выгрузка документов.', pain: 'Любая мелкая ошибка = предписание.', solution: 'Индекс готовности + пакет ПОД-9/10, паспорта, договоры, акты.' },
        { title: 'Продление и рекомендация', action: 'Использует как стандарт работы на всех площадках.', touch: 'Кабинет, тариф «Бизнес/Сеть».', pain: 'При росте числа площадок нужен масштаб.', solution: 'Мультиплощадочность, тарифы по площадкам, отчёты для руководства.' }
      ]
    }
  };

  function renderCJM(personaKey) {
    const grid = document.getElementById('cjmGrid');
    const note = document.getElementById('cjmPersonaNote');
    const data = cjmData[personaKey] || cjmData.owner;
    if (note) note.innerHTML = data.note;
    if (!grid) return;
    grid.innerHTML = data.stages.map((s, i) => `
      <article class="cjm-stage">
        <span class="cjm-stage__num">${i + 1}</span>
        <h3>${s.title}</h3>
        <div class="cjm-block">
          <div class="cjm-block__label"><span class="cjm-dot cjm-dot--action"></span>Действия</div>
          <p>${s.action}</p>
        </div>
        <div class="cjm-block">
          <div class="cjm-block__label"><span class="cjm-dot cjm-dot--action" style="background:#8aa39a"></span>Точки контакта</div>
          <p>${s.touch}</p>
        </div>
        <div class="cjm-block">
          <div class="cjm-block__label"><span class="cjm-dot cjm-dot--pain"></span>Боли / эмоции</div>
          <p>${s.pain}</p>
        </div>
        <div class="cjm-block">
          <div class="cjm-block__label"><span class="cjm-dot cjm-dot--solution"></span>ЭкоНорма BY</div>
          <p>${s.solution}</p>
        </div>
      </article>`).join('');
  }

  const cjmTabs = Array.from(document.querySelectorAll('.cjm-tab'));
  cjmTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      cjmTabs.forEach(t => { t.classList.toggle('is-active', t === tab); t.setAttribute('aria-selected', String(t === tab)); });
      renderCJM(tab.dataset.persona);
    });
  });
  renderCJM('owner');

  /* ---------------- SWOT interactive ---------------- */
  const swotData = {
    s: { key:'S', eyebrow:'Почему продукт выигрывает', title:'Сильные стороны', items:[
      ['Локализация под РБ','ПОД-9/10, классификатор отходов и Постановление № 31 — из коробки.'],
      ['Низкий порог входа','240 BYN/год — доступно даже для микро-бизнеса и ИП.'],
      ['Быстрый старт','Запуск за 1 день, без ИТ-отдела и сложного внедрения.'],
      ['Удобный канал','Web-кабинет + Telegram-бот для ответственного сотрудника.'],
    ]},
    w: { key:'W', eyebrow:'Что нужно усилить', title:'Слабые стороны', items:[
      ['Маркетинговый бюджет','Нужны прямые продажи и партнёрские каналы на старте.'],
      ['Низкий чек в МСБ','Требуется масштаб через количество клиентов, а не цену.'],
      ['Первые кейсы','Важно быстро собрать доказательства экономии и готовности.'],
      ['Актуальность базы норм','Нужен процесс обновления форм и требований.'],
    ]},
    o: { key:'O', eyebrow:'Где рост', title:'Возможности', items:[
      ['Регуляторное давление','Новые правила № 31 и проверки повышают спрос на учёт.'],
      ['Большая база МСБ','135 тыс. организаций и 204,4 тыс. ИП — длинный хвост.'],
      ['Дефицит экологов','Функцию эколога в МСБ часто закрывает бухгалтер/завхоз.'],
      ['Партнёрства','Бухгалтеры, перевозчики и отраслевые ассоциации.'],
    ]},
    t: { key:'T', eyebrow:'Что контролируем', title:'Угрозы', items:[
      ['ERP и госсистемы','Крупные системы могут закрыть часть функций.'],
      ['Инертность «в Excel»','Нужно показывать быстрый эффект и низкий риск перехода.'],
      ['Экономическая нестабильность','МСБ чувствителен к цене, важен низкий чек.'],
      ['Изменения законодательства','Требуется регулярное обновление контента и форм.'],
    ]},
  };
  function initSwot() {
    const wrap = document.getElementById('swotTabs');
    if (!wrap) return;
    const tabs = $$('.swotx-tab', wrap);
    const badge = document.getElementById('swotBadge');
    const eyebrow = document.getElementById('swotEyebrow');
    const title = document.getElementById('swotTitle');
    const items = document.getElementById('swotItems');
    const render = (key) => {
      const d = swotData[key]; if (!d) return;
      tabs.forEach(t => { const on = t.dataset.swot === key; t.classList.toggle('is-active', on); t.setAttribute('aria-selected', on ? 'true':'false'); });
      wrap.dataset.active = key;
      badge.textContent = d.key; eyebrow.textContent = d.eyebrow; title.textContent = d.title;
      items.innerHTML = d.items.map(([h,p]) => `<div class="swotx-item"><span class="swotx-item__dot"></span><div><strong>${h}</strong><p>${p}</p></div></div>`).join('');
    };
    tabs.forEach(t => t.addEventListener('click', () => render(t.dataset.swot)));
    render('s');
  }
  initSwot();

  /* ---------------- Journey interactive ---------------- */
  const journeyData = {
    owner: {
      label:'Владелец МСБ', kpis:['30 сек','до 22 500 BYN'], kpiLabels:['до первого результата','риск штрафа'],
      steps:[
        {t:'Осознание риска', g:'Понять, грозит ли штраф и что нужно сделать срочно.', pain:'Страх штрафа по ст. 16.44 КоАП и непонимание, какие документы обязательны.', action:'Чек-лист готовности показывает риск и список первоочередных шагов.', value:'За 30 секунд видно, где риск и сколько стоит бездействие.'},
        {t:'Поиск решения', g:'Найти простой и недорогой способ навести порядок.', pain:'Консультанты дорого, ERP сложно, Excel ненадёжен.', action:'Понятная посадочная страница: цена 240 BYN/год, локализация под РБ.', value:'Сразу видно, что решение дешевле штрафа и проще внедрения.'},
        {t:'Демо / оценка', g:'Убедиться, что продукт подходит бизнесу.', pain:'Нет времени разбираться в сложной системе.', action:'Демо-протокол и расчёт индекса готовности.', value:'Понимание ценности до покупки.'},
        {t:'Онбординг', g:'Быстро запустить учёт без ИТ-отдела.', pain:'Не хочется долгого внедрения.', action:'Создание площадки, ответственных и списка отходов за 10 минут.', value:'Запуск за 1 день.'},
        {t:'Ежедневная работа', g:'Контролировать порядок без ручного надзора.', pain:'Сотрудники забывают про журналы и акты.', action:'Telegram-напоминания, журналы ПОД-9/10, статусы документов.', value:'Видимость и контроль без микроменеджмента.'},
        {t:'Проверка', g:'Спокойно пройти проверку Минприроды.', pain:'Риск остановки деятельности и штрафа.', action:'Пакет документов и индекс готовности в одном месте.', value:'Проверка проходит спокойно и предсказуемо.'},
        {t:'Продление', g:'Понять, окупилась ли подписка.', pain:'Нужно обосновать регулярные расходы.', action:'Отчёт: закрытые документы, отсутствие авралов, стабильность.', value:'240 BYN/год как страховка от штрафов и хаоса.'},
      ]
    },
    accountant: {
      label:'Главный бухгалтер', kpis:['-4 ч','0 дублей'], kpiLabels:['меньше рутины в месяц','дублирования документов'],
      steps:[
        {t:'Осознание риска', g:'Снять с себя риск ошибок в отчётности.', pain:'Экология “повесили” на бухгалтера, форм много.', action:'Готовые формы ПОД-9/10 и чек-лист обязательных документов.', value:'Понятно, что именно нужно заполнить.'},
        {t:'Поиск решения', g:'Найти шаблоны под РБ.', pain:'Российские формы не подходят, Excel ломается.', action:'Локальные шаблоны и классификатор отходов РБ.', value:'Не нужно переделывать чужие формы.'},
        {t:'Демо / оценка', g:'Проверить, что отчёты формируются корректно.', pain:'Страх ошибиться в кодах и актах.', action:'Пример журнала, паспорта и акта.', value:'Уверенность в корректности.'},
        {t:'Онбординг', g:'Внести исходные данные без хаоса.', pain:'Старые данные разбросаны по папкам.', action:'Пошаговая инвентаризация и карточки отходов.', value:'Единая база вместо папок.'},
        {t:'Ежедневная работа', g:'Вести учёт быстро и без дублей.', pain:'Ручное переписывание и потеря версий.', action:'Электронные журналы, история изменений, автоакты.', value:'Экономия времени каждый месяц.'},
        {t:'Проверка', g:'Выдать инспектору полный пакет.', pain:'Срочный сбор документов по ночам.', action:'Экспорт/печать журналов, актов и договоров.', value:'Пакет готов за минуты.'},
        {t:'Продление', g:'Сохранить порядок в отчётности.', pain:'Боязнь вернуться к Excel.', action:'Обновления форм при изменении правил.', value:'Постоянная актуальность документов.'},
      ]
    },
    eco: {
      label:'Ответственный / эколог', kpis:['1 день','24/7'], kpiLabels:['онбординг новичка','доступ к инструкциям'],
      steps:[
        {t:'Осознание риска', g:'Понять свои обязанности.', pain:'Нет профильного опыта, страшно ошибиться.', action:'Понятная роль и список задач в кабинете.', value:'Ясность, что делать.'},
        {t:'Поиск решения', g:'Найти подсказки по кодам отходов.', pain:'Сложный классификатор и термины.', action:'Встроенный классификатор и подсказки.', value:'Меньше ошибок в классификации.'},
        {t:'Демо / оценка', g:'Понять, смогу ли работать без эколога.', pain:'Сомнение в своих компетенциях.', action:'Простой сценарий “добавить отход → сформировать акт”.', value:'Уверенность, что справлюсь.'},
        {t:'Онбординг', g:'Быстро включиться в работу.', pain:'После увольнения прошлого ответственного знания потеряны.', action:'Пошаговый старт и базовые инструкции.', value:'Онбординг за 1 день.'},
        {t:'Ежедневная работа', g:'Не забывать про регулярные действия.', pain:'Много операционки, легко пропустить срок.', action:'Telegram-бот напоминает о сроках и задачах.', value:'Меньше пропусков и стресса.'},
        {t:'Проверка', g:'Быстро показать документы.', pain:'Стресс при общении с инспектором.', action:'Статус “готов к проверке” и нужные файлы под рукой.', value:'Спокойствие в день проверки.'},
        {t:'Продление', g:'Работать в понятной системе.', pain:'Не хочется учить новую сложную программу.', action:'Привычный простой сценарий + поддержка.', value:'Стабильная рутина без перегруза.'},
      ]
    }
  };
  function initJourney() {
    const root = document.getElementById('journey');
    if (!root) return;
    const roleBtns = $$('.journey-role', root);
    const stepBtns = $$('.journey-step', root);
    let role = 'owner';
    let step = 0;
    const render = () => {
      const d = journeyData[role];
      const st = d.steps[step];
      roleBtns.forEach(b => b.classList.toggle('is-active', b.dataset.role === role));
      stepBtns.forEach((b,i) => { b.classList.toggle('is-active', i===step); b.classList.toggle('is-done', i<step); });
      $('#journeyKicker').textContent = `Этап ${step+1} / 7 · ${d.label}`;
      $('#journeyTitle').textContent = st.t;
      $('#journeyGoal').textContent = st.g;
      $('#journeyPain').textContent = st.pain;
      $('#journeyAction').textContent = st.action;
      $('#journeyValue').textContent = st.value;
      $('#journeyKpi1').textContent = d.kpis[0];
      $('#journeyKpi2').textContent = d.kpis[1];
      const kpiSpans = $$('.journey-kpi span');
      if (kpiSpans[0]) kpiSpans[0].textContent = d.kpiLabels[0];
      if (kpiSpans[1]) kpiSpans[1].textContent = d.kpiLabels[1];
    };
    roleBtns.forEach(b => b.addEventListener('click', () => { role = b.dataset.role; render(); }));
    stepBtns.forEach(b => b.addEventListener('click', () => { step = Number(b.dataset.step || 0); render(); }));
    render();
  }
  initJourney();

  /* ---------- Charts (forecast & investment) ---------- */
  let chartsDone = false;
  function initCharts() {
    if (chartsDone) return;
    if (typeof Chart === 'undefined') return;
    chartsDone = true;

    const growthCtx = document.getElementById('growthChart');
    if (growthCtx) {
      new Chart(growthCtx, {
        data: {
          labels: ['Старт', 'Год 1 (пилот)', 'Год 2 (регионы)', 'Год 3 (РБ)'],
          datasets: [
            {
              type: 'bar',
              label: 'Выручка, BYN',
              data: [0, 10800, 115200, 382560],
              backgroundColor: 'rgba(31,106,74,0.18)',
              borderColor: 'rgba(31,106,74,0.55)',
              borderWidth: 1,
              borderRadius: 8,
              yAxisID: 'y',
            },
            {
              type: 'line',
              label: 'Клиенты',
              data: [0, 45, 480, 1594],
              borderColor: '#1f6a4a',
              backgroundColor: '#1f6a4a',
              tension: 0.35,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: 'y1',
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { position: 'bottom', labels: { boxWidth: 12, usePointStyle: true } },
            tooltip: {
              callbacks: {
                label: function(ctx) {
                  const v = ctx.parsed.y;
                  if (ctx.dataset.yAxisID === 'y') return ' Выручка: ' + v.toLocaleString('ru-RU') + ' BYN';
                  return ' Клиенты: ' + v.toLocaleString('ru-RU');
                }
              }
            }
          },
          scales: {
            y: { beginAtZero: true, position: 'left', ticks: { callback: v => v >= 1000 ? (v/1000)+'k' : v }, grid: { color: 'rgba(0,0,0,0.05)' } },
            y1: { beginAtZero: true, position: 'right', grid: { drawOnChartArea: false }, ticks: { callback: v => v } },
            x: { grid: { display: false } }
          }
        }
      });
    }

    const fundsCtx = document.getElementById('fundsChart');
    if (fundsCtx) {
      new Chart(fundsCtx, {
        type: 'doughnut',
        data: {
          labels: ['Разработка MVP', 'Маркетинг и продажи', 'Юр./методология', 'Операционные расходы'],
          datasets: [{
            data: [20250, 11250, 6750, 6750],
            backgroundColor: ['#1f6a4a', '#6fae7a', '#f0b45c', '#b7d7a8'],
            borderColor: '#ffffff',
            borderWidth: 4,
            hoverOffset: 6
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '68%',
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: function(ctx) {
                  const total = ctx.dataset.data.reduce((a,b)=>a+b,0);
                  const v = ctx.parsed;
                  const pct = Math.round((v/total)*100);
                  return ' ' + ctx.label + ': ' + v.toLocaleString('ru-RU') + ' BYN (' + pct + '%)';
                }
              }
            }
          }
        }
      });
    }
  }

  // Init charts when visible (so animations play on scroll)
  function triggerCharts() {
    const el = document.getElementById('growthChart') || document.getElementById('fundsChart');
    if (!el) { initCharts(); return; }
    const run = () => {
      if (typeof Chart !== 'undefined') { initCharts(); return true; }
      return false;
    };
    if (!('IntersectionObserver' in window)) { run() || setTimeout(run, 300); return; }
    const o = new IntersectionObserver((entries, obs) => {
      if (entries.some(e => e.isIntersecting)) {
        if (run()) { obs.disconnect(); }
        else { setTimeout(() => { run(); obs.disconnect(); }, 400); }
      }
    }, { threshold: 0.15 });
    o.observe(el);
    // fallback: if user never scrolls there but Chart loads late, try once
    setTimeout(() => { if (!chartsDone && typeof Chart !== 'undefined') { const r = el.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) run(); } }, 1500);
  }
  if (document.readyState === 'complete') triggerCharts();
  else window.addEventListener('load', triggerCharts);

  /* ---------- Roadmap subtle interaction ---------- */
  const phases = Array.from(document.querySelectorAll('.roadmap-phase'));
  phases.forEach(phase => {
    phase.addEventListener('click', () => {
      phases.forEach(p => p.classList.toggle('is-active', p === phase));
    });
  });

  /* ---------- Teaser clicks ---------- */
  document.querySelectorAll('[data-go]').forEach(el => {
    el.addEventListener('click', () => { window.location.href = el.getAttribute('data-go'); });
  });

  /* ---------- Animate bars on reveal ---------- */
  const barContainers = document.querySelectorAll('.funnel, .segment-list, .invest-outcome, .market-grid');
  if ('IntersectionObserver' in window && barContainers.length) {
    const bo = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('revealed'); obs.unobserve(e.target); } });
    }, { threshold: 0.2 });
    barContainers.forEach(el => bo.observe(el));
  } else {
    barContainers.forEach(el => el.classList.add('revealed'));
  }
})();
