-- Skrypt do utworzenia użytkownika i bazy danych dla aplikacji Przełam Bariery
-- Uruchom jako root w MariaDB/MySQL: mysql -u root -p < setup_database.sql
-- LUB wklej poniższe komendy w konsoli MySQL

-- Utwórz użytkownika
CREATE USER IF NOT EXISTS 'breakingbounds_user'@'localhost' IDENTIFIED BY 'BreakingBounds2024!Secure';

-- Utwórz bazę danych
CREATE DATABASE IF NOT EXISTS `breakingbounds` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Nadaj uprawnienia użytkownikowi
GRANT ALL PRIVILEGES ON `breakingbounds`.* TO 'breakingbounds_user'@'localhost';

-- Zastosuj zmiany
FLUSH PRIVILEGES;

-- Sprawdź uprawnienia (opcjonalnie)
SHOW GRANTS FOR 'breakingbounds_user'@'localhost';

