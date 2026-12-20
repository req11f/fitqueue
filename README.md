# FitQueue

![CI](https://github.com/req11f/fitqueue/actions/workflows/ci.yml/badge.svg)

FitQueue – невеликий вебсервіс для спортзалу: адміністратор складає розклад групових занять, а клієнт записується на вільне місце або стає в чергу, з якої потрапляє на заняття автоматично, щойно хтось скасує запис.

Навчальний наскрізний проєкт з дисципліни «Інженерія програмного забезпечення».

## Запуск

Потрібен Node.js 24 або новіший. Встановлювати пакети не треба.

```bash
npm start            # сервер на http://localhost:3000
npm test             # модульні тести
npm run coverage     # тести з покриттям
npm run lint         # перевірка стилю
npm run complexity   # цикломатична складність
node tools/demo.mjs  # демонстраційний сценарій
```

## API

| Запит | Призначення | Коди |
|---|---|---|
| `POST /api/sessions` | створити заняття | 201 / 400 |
| `GET /api/sessions?date=РРРР-ММ-ДД` | розклад на 7 днів з вільними місцями | 200 / 400 |
| `POST /api/members` | зареєструвати клієнта | 201 / 400 / 409 |
| `POST /api/sessions/{id}/bookings` | записатися або стати в чергу | 201 / 404 / 409 |
| `DELETE /api/bookings/{id}` | скасувати запис | 200 / 404 / 409 |

Приклад:

```bash
curl -X POST http://localhost:3000/api/members \
  -d '{"name":"Марта","phone":"+380931234567"}'
```

## Architecture

- [Use Case](docs/diagrams/use_case.png) ([PlantUML](docs/diagrams/use_case.puml))
- [Class Diagram](docs/diagrams/class.png) ([PlantUML](docs/diagrams/class.puml))
- [Sequence Diagram](docs/diagrams/sequence_booking.png) ([PlantUML](docs/diagrams/sequence_booking.puml))

## Бізнес-процес

![BPMN запису на заняття](docs/diagrams/bpmn_booking.png)

## Документація

- [Бріф](docs/Project_Brief.docx), [бачення](docs/Project_Vision.docx)
- [SRS](docs/SRS.docx), [User Stories](docs/User_Stories.docx)
- [План проєкту](docs/project_plan.docx)
- [Тест-план](docs/test_plan.docx), [метрики якості](docs/quality_report.md)
- [Project Portfolio](docs/PROJECT_PORTFOLIO.md)
