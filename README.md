# BreakingBounds

Aplikacja webowa do przełamywania barier psychicznych poprzez codzienne zadania. Głównie przeznaczona na telefony, działa też jako PWA.

## O projekcie

BreakingBounds to aplikacja self-improvement, która pomaga przełamywać osobiste lęki i bariery. Codziennie dostajesz zadania dopasowane do Twojego poziomu trudności. Zadania są podzielone na kategorie jak interakcje społeczne, zdrowie, edukacja czy praca. Im więcej zadań wykonujesz, tym wyższy poziom i trudniejsze wyzwania.

Aplikacja jest zrobiona w Node.js z bazą MySQL. UI jest mobile-first, czyli głównie pod telefony, ale działa też na komputerach. Można też zainstalować jako PWA.

Aplikacja jest hostowana na domenie **breakingbounds.pl** i działa w pełnej funkcjonalności.

## Funkcje

- Wybór kategorii zadań
- Codzienne losowanie zadań
- System poziomów - im większy, tym trudniejsze zadania
- Streak - licznik dni z rzędu
- Kalendarz wykonanych zadań
- Statystyki tygodniowe
- Proste konto - szybka rejestracja
- Możliwość dodawania znajomych za pomocą kodu QR

## Technologie

- Node.js + express (backend)
- MySQL (baza danych)
- EJS (szablony widoków)
- Bootstrap 5 (interfejs graficzny)
- PWA (manifest)

## Konfiguracja

### Instalacja

1. Sklonuj repozytorium
2. Zainstaluj zależności:
```bash
npm install
```

3. Utwórz plik `.env` w głównym katalogu:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=twoje_haslo
DB_NAME=breaking_bounds
PORT=3000
SESSION_SECRET=losowy_sekret_do_sesji
```
### Zmienne środowiskowe

- `DB_HOST` - adres serwera MySQL (domyślnie localhost)
- `DB_USER` - użytkownik bazy danych
- `DB_PASSWORD` - hasło do bazy danych
- `DB_NAME` - nazwa bazy danych
- `PORT` - port na którym działa aplikacja (domyślnie 3000)
- `SESSION_SECRET` - sekret do sesji (losowy string)


4. Utwórz bazę danych (wyamgane posiadanie serwera MySQL na własnym systemie):
```bash
mysql -u root -p < setup_database.sql
```

5. Uruchom serwer:
```bash
npm start
```

Aplikacja będzie dostępna pod adresem `http://localhost:3000`

## PWA

Aplikacja działa jako Progressive Web App. Można ją zainstalować na telefonie lub na komputerze przez przeglądarkę
## Autorzy
Wojciech Masojć, Łukasz Furmann, Kirill Zatolokin, Dominik Mazurek

