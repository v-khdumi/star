-- Script SQL pentru crearea bazei de date 
-- Să rulez acest script ca administrator pe serverul PostgreSQL

-- 1. Creez baza de date
DROP DATABASE IF EXISTS ;
CREATE DATABASE 
    WITH 
    OWNER = aadmin
    ENCODING = 'UTF8'
    LC_COLLATE = 'en_US.utf8'
    LC_CTYPE = 'en_US.utf8'
    TABLESPACE = pg_default
    CONNECTION LIMIT = -1;

-- 2. Conectez la noua bază de date și instalez extensiile
\c ;

-- Instalez extensiile necesare
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "unaccent";
CREATE EXTENSION IF NOT EXISTS "postgis"; -- dacă este disponibil

-- 3. Acordă permisiuni utilizatorului aadmin
GRANT ALL PRIVILEGES ON DATABASE  TO aadmin;
GRANT ALL ON SCHEMA public TO aadmin;
GRANT ALL ON ALL TABLES IN SCHEMA public TO aadmin;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO aadmin;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO aadmin;

-- 4. Setez schema implicită
ALTER DATABASE  SET search_path TO public;
