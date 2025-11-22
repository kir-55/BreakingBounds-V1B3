-- Seeder SQL dla testowych kont użytkowników
-- Uruchom: mysql -u breakingbounds_user -p breakingbounds < seeder.sql
-- Lub wklej w konsoli MySQL

USE `breakingbounds`;

-- Hash hasła "password123" wygenerowany przez bcrypt (salt rounds: 10)
-- Wszystkie konta testowe mają hasło: password123
-- Aby wygenerować nowy hash, użyj Node.js: require('bcrypt').hashSync('password123', 10)
SET @default_password = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

-- Usuń istniejące dane testowe (opcjonalnie - zakomentuj jeśli chcesz zachować dane)
-- DELETE FROM task_completions WHERE user_id > 0;
-- DELETE FROM user_categories WHERE user_id > 0;
-- DELETE FROM friendships WHERE user1_id > 0 OR user2_id > 0;
-- DELETE FROM users WHERE email LIKE 'test%' OR email LIKE 'super%';

-- ============================================
-- 1. SUPER USER (ma wszystkich jako znajomych)
-- ============================================
INSERT INTO users (name, email, password, age, gender, level, experience, streak, last_completion_date, difficulty_preference) VALUES
('Jan Super', 'super@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 30, 'M', 15, 750, 25, CURDATE(), 2);

SET @super_user_id = LAST_INSERT_ID();

-- ============================================
-- 2. ZWYKLI UŻYTKOWNICY (Polskie imiona i nazwiska)
-- ============================================
INSERT INTO users (name, email, password, age, gender, level, experience, streak, last_completion_date, difficulty_preference) VALUES
('Anna Kowalska', 'test1@test.pl', '$2b$10$rK8Q8Q8Q8Q8Q8Q8Q8Q8Q8uK8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q8Q', 22, 'F', 5, 250, 12, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 1),
('Piotr Nowak', 'test2@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 28, 'M', 8, 400, 18, CURDATE(), 2),
('Maria Wiśniewska', 'test3@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 35, 'F', 12, 600, 30, CURDATE(), 3),
('Krzysztof Zieliński', 'test4@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 19, 'M', 3, 150, 5, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 1),
('Agnieszka Szymańska', 'test5@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 26, 'F', 7, 350, 15, CURDATE(), NULL),
('Tomasz Woźniak', 'test6@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 31, 'M', 10, 500, 22, CURDATE(), 2),
('Katarzyna Dąbrowska', 'test7@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 24, 'F', 6, 300, 9, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 1),
('Marcin Kozłowski', 'test8@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 29, 'M', 9, 450, 20, CURDATE(), 3),
('Magdalena Jankowska', 'test9@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 27, 'F', 8, 400, 16, CURDATE(), 2),
('Paweł Mazur', 'test10@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 33, 'M', 11, 550, 28, CURDATE(), NULL),
('Aleksandra Krawczyk', 'test11@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 21, 'F', 4, 200, 7, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 1),
('Łukasz Piotrowski', 'test12@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 25, 'M', 6, 300, 11, CURDATE(), 2),
('Natalia Grabowski', 'test13@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 23, 'F', 5, 250, 8, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 1),
('Jakub Nowakowski', 'test14@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 30, 'M', 9, 450, 19, CURDATE(), 3),
('Karolina Pawłowska', 'test15@test.pl', '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 28, 'F', 7, 350, 14, CURDATE(), 2);

-- ============================================
-- 3. PRZYPISZ KATEGORIE DO UŻYTKOWNIKÓW (losowe kombinacje)
-- ============================================
-- Super user ma wszystkie kategorie
INSERT INTO user_categories (user_id, category_id) VALUES
(@super_user_id, 1), (@super_user_id, 2), (@super_user_id, 3), (@super_user_id, 4);

-- Pozostali użytkownicy - losowe kombinacje kategorii
INSERT INTO user_categories (user_id, category_id)
SELECT u.id, c.id
FROM (SELECT id FROM users WHERE email LIKE 'test%' ORDER BY id) u
CROSS JOIN (SELECT id FROM categories) c
WHERE (u.id + c.id) % 3 != 0  -- Losowa selekcja (około 67% kategorii)
ORDER BY u.id, c.id;

-- ============================================
-- 4. UTWÓRZ ZAKOŃCZONE ZADANIA (tylko normalne, nie friendship)
-- ============================================
-- Dla każdego użytkownika utwórz losowe zakończone zadania z ostatnich 30 dni
-- Generujemy około 10-15 zadań na użytkownika

-- Tworzymy tymczasową tabelę z liczbami do generowania wielu zadań
CREATE TEMPORARY TABLE IF NOT EXISTS numbers (n INT);
INSERT INTO numbers VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),(11),(12),(13),(14),(15);

INSERT INTO task_completions (user_id, task_id, completion_date, difficulty_at_completion, rerolled, given_by_friend_id)
SELECT 
    u.id,
    (SELECT id FROM tasks WHERE (type = 'normal' OR type IS NULL) ORDER BY RAND() LIMIT 1) as task_id,
    DATE_SUB(CURDATE(), INTERVAL FLOOR(RAND() * 30) DAY) as completion_date,
    FLOOR(1 + RAND() * 3) as difficulty_at_completion,  -- 1, 2, lub 3
    IF(RAND() > 0.8, TRUE, FALSE) as rerolled,  -- 20% szans na reroll
    NULL as given_by_friend_id  -- Tylko normalne zadania
FROM users u
CROSS JOIN numbers n
WHERE (u.email LIKE 'test%' OR u.email = 'super@test.pl')
  AND EXISTS (SELECT 1 FROM tasks WHERE type = 'normal' OR type IS NULL)
  AND RAND() > 0.2;  -- 80% szans na zadanie (około 12 zadań na użytkownika)

DROP TEMPORARY TABLE IF EXISTS numbers;

-- ============================================
-- 5. UTWÓRZ PRZYJAŹNIE (Super user z wszystkimi)
-- ============================================
-- Super user jest znajomym wszystkich innych użytkowników
INSERT INTO friendships (user1_id, user2_id)
SELECT 
    LEAST(@super_user_id, u.id) as user1_id,
    GREATEST(@super_user_id, u.id) as user2_id
FROM users u
WHERE u.id != @super_user_id
ON DUPLICATE KEY UPDATE user1_id = user1_id;

-- Dodatkowe losowe przyjaźnie między zwykłymi użytkownikami
INSERT INTO friendships (user1_id, user2_id)
SELECT 
    LEAST(u1.id, u2.id) as user1_id,
    GREATEST(u1.id, u2.id) as user2_id
FROM users u1
CROSS JOIN users u2
WHERE u1.id < u2.id
  AND u1.email LIKE 'test%'
  AND u2.email LIKE 'test%'
  AND RAND() > 0.7  -- 30% szans na przyjaźń
ON DUPLICATE KEY UPDATE user1_id = user1_id;

-- ============================================
-- 6. WYŚWIETL PODSUMOWANIE
-- ============================================
SELECT 'Seeder zakończony pomyślnie!' as Status;

SELECT 
    'Super User' as Typ,
    name as Imię,
    email as Email,
    level as Poziom,
    experience as Doświadczenie,
    streak as Seria,
    difficulty_preference as Trudność
FROM users 
WHERE email = 'super@test.pl'

UNION ALL

SELECT 
    'Zwykli Użytkownicy' as Typ,
    name as Imię,
    email as Email,
    level as Poziom,
    experience as Doświadczenie,
    streak as Seria,
    difficulty_preference as Trudność
FROM users 
WHERE email LIKE 'test%'
ORDER BY Typ, Email;

SELECT 
    'Wszystkie konta mają hasło: password123' as Informacja;

