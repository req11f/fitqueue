# Метрики якості FitQueue

Складність рахує `tools/complexity.mjs`: 1 + кількість if, for, while, case, catch, &&, ||, ?? та тернарних операторів.

| Показник | До рефакторингу | Після |
|---|---|---|
| CC `BookingService.book` | 14 | 2 |
| CC `ScheduleService.createSession` | 14 | 1 |
| CC `createApp` | 13 | 5 |
| Середня CC | 2.67 | 1.79 |
| Функцій | 39 | 56 |

Тести: 49 з 49; покриття рядків 99.65 %, гілок 99.35 %, функцій 96.0 %.
