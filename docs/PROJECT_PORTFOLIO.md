# Project Portfolio: FitQueue

## Команда

| Учасник | Роль |
|---|---|
| Фетісов Назар Олександрович, КМ-2305 | Project Lead, Developer, Analyst |

## Репозиторій

- GitHub: https://github.com/req11f/fitqueue
- CI: ![CI](https://github.com/req11f/fitqueue/actions/workflows/ci.yml/badge.svg)

## Артефакти за лабораторними роботами

| ЛР | Тема | Артефакти | Посилання |
|---|---|---|---|
| ЛР1 | Ідея та середовище | бріф, бачення, специфікація v0.1, команда | [docs/](./) |
| ЛР2 | Вимоги | SRS, User Stories, Issues | [Issues](https://github.com/req11f/fitqueue/issues?q=is%3Aissue) |
| ЛР3 | Планування | дошка GitHub Projects, план, Гант | [план](project_plan.docx) |
| ЛР4 | BPMN | процес запису на заняття | [діаграма](diagrams/bpmn_booking.png) |
| ЛР5 | UML | Use Case, Class, Sequence | [diagrams/](diagrams/) |
| ЛР6 | Розробка з Git | feature-гілки та Pull Requests | [PRs](https://github.com/req11f/fitqueue/pulls?q=is%3Apr) |
| ЛР7 | Метрики і рефакторинг | показники до та після | [метрики](quality_report.md) |
| ЛР8 | Тестування | тест-план, модульні тести | [тест-план](test_plan.docx), [test/](../test/) |
| ЛР9 | CI/CD | workflow GitHub Actions, значок | [ci.yml](../.github/workflows/ci.yml) |

## Ключові рішення

- Жодних сторонніх пакетів: HTTP, SQLite і тести беруться з Node.js.
- Годинник передається в сервіси параметром, тому правила «30 хвилин» і «2 години» перевіряються тестами.
- Сервіси не знають про HTTP; помилки предметної області мають власні класи з кодом відповіді.
- Черга впорядкована за номером запису, перший у ній переводиться автоматично.
