require('dotenv').config();

const mysql = require('mysql2/promise');

const dbName = process.env.DB_NAME || 'breakingbounds';

let pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'breakingbounds_user',
  password: process.env.DB_PASSWORD || 'BreakingBounds2024!Secure',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true
});

const init = async () => {
  try {
    console.log('Initializing database...');
    console.log('Database config:', {
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'breakingbounds_user',
      database: dbName
    });
    console.log('Creating database if not exists...');
    try {
      const connection = await mysql.createConnection({
        host: process.env.DB_HOST || 'localhost',
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || ''
      });
      
      await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
      console.log(`✓ Database '${dbName}' created or already exists`);
      await connection.end();
    } catch (err) {
      console.error('Error creating database:', err.message);
      try {
        const connection = await mysql.createConnection({
          host: process.env.DB_HOST || 'localhost',
          user: process.env.DB_USER || 'breakingbounds_user',
          password: process.env.DB_PASSWORD || 'BreakingBounds2024!Secure'
        });
        await connection.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\``);
        console.log(`✓ Database '${dbName}' created or already exists (using app user)`);
        await connection.end();
      } catch (err2) {
        console.error('Error creating database with app user:', err2.message);
        throw new Error(`Cannot create database: ${err2.message}`);
      }
    }

    pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'breakingbounds_user',
      password: process.env.DB_PASSWORD || 'BreakingBounds2024!Secure',
      database: dbName,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      multipleStatements: true
    });

    await pool.query(`USE \`${dbName}\``);
    console.log(`Using database: ${dbName}`);

    console.log('Creating tables...');
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        email VARCHAR(255) NOT NULL,
        password VARCHAR(255) NOT NULL DEFAULT '',
        age INT,
        gender VARCHAR(20),
        level INT DEFAULT 1,
        experience INT DEFAULT 0,
        streak INT DEFAULT 0,
        last_completion_date DATE,
        difficulty_preference INT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE KEY unique_email (email)
      )
    `);
    
    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'difficulty_preference'
      `, [dbName]);
      
      if (columns.length === 0) {
        await pool.query(`ALTER TABLE users ADD COLUMN difficulty_preference INT DEFAULT NULL`);
        console.log('Column difficulty_preference added to users table');
      }
    } catch (err) {
      console.error('Error checking/adding difficulty_preference column:', err.message);
    }

    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME, IS_NULLABLE, COLUMN_DEFAULT
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'password'
      `, [dbName]);
      
      if (columns.length === 0) {
        await pool.query(`ALTER TABLE users ADD COLUMN password VARCHAR(255) NOT NULL DEFAULT ''`);
        console.log('✓ Column password added to users table');
      } else {
        const col = columns[0];
        if (!col.COLUMN_DEFAULT || col.COLUMN_DEFAULT === '') {
          await pool.query(`ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL DEFAULT ''`);
          console.log('✓ Column password updated to have DEFAULT value');
        } else if (col.IS_NULLABLE === 'YES') {
          await pool.query(`ALTER TABLE users MODIFY COLUMN password VARCHAR(255) NOT NULL DEFAULT ''`);
          console.log('✓ Column password updated to NOT NULL with DEFAULT');
        } else {
          console.log('✓ Column password already has correct structure');
        }
      }
    } catch (err) {
      console.error('Error checking/updating password column:', err.message);
      console.error('Error details:', err);
    }
    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME, IS_NULLABLE
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'email'
      `, [dbName]);
      
      if (columns.length > 0 && columns[0].IS_NULLABLE === 'YES') {
        console.log('Email column exists and allows NULL (existing database)');
      }
    } catch (err) {
      console.error('Error checking email column:', err.message);
    }

    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'experience'
      `, [dbName]);
      
      if (columns.length === 0) {
        await pool.query(`ALTER TABLE users ADD COLUMN experience INT DEFAULT 0`);
        console.log('Column experience added to users table');
      }
    } catch (err) {
      console.error('Error checking/adding experience column:', err.message);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS categories (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        description TEXT
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS tasks (
        id INT AUTO_INCREMENT PRIMARY KEY,
        category_id INT NOT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        difficulty INT DEFAULT 1,
        age_min INT DEFAULT NULL,
        age_max INT DEFAULT NULL,
        gender VARCHAR(20) DEFAULT NULL,
        FOREIGN KEY (category_id) REFERENCES categories(id)
      )
    `);
    
    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'tasks' AND COLUMN_NAME IN ('age_min', 'age_max', 'gender')
      `, [dbName]);
      
      const existingColumns = columns.map(c => c.COLUMN_NAME);
      
      if (!existingColumns.includes('age_min')) {
        await pool.query(`ALTER TABLE tasks ADD COLUMN age_min INT DEFAULT NULL`);
      }
      if (!existingColumns.includes('age_max')) {
        await pool.query(`ALTER TABLE tasks ADD COLUMN age_max INT DEFAULT NULL`);
      }
      if (!existingColumns.includes('gender')) {
        await pool.query(`ALTER TABLE tasks ADD COLUMN gender VARCHAR(20) DEFAULT NULL`);
      }
    } catch (err) {
      console.error('Błąd podczas sprawdzania/dodawania kolumn w tasks:', err.message);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS user_categories (
        user_id INT NOT NULL,
        category_id INT NOT NULL,
        PRIMARY KEY (user_id, category_id),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (category_id) REFERENCES categories(id)
      )
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS task_completions (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        task_id INT NOT NULL,
        completion_date DATE NOT NULL,
        difficulty_at_completion INT,
        rerolled BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (task_id) REFERENCES tasks(id)
      )
    `);

    try {
      const [constraints] = await pool.query(`
        SELECT CONSTRAINT_NAME 
        FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'task_completions' AND CONSTRAINT_NAME = 'unique_daily_task'
      `, [dbName]);
      
      if (constraints.length > 0) {
        await pool.query(`ALTER TABLE task_completions DROP INDEX unique_daily_task`);
        console.log('Usunięto ograniczenie unique_daily_task z tabeli task_completions');
      }
    } catch (err) {
      console.error('Błąd podczas usuwania ograniczenia unique_daily_task:', err.message);
    }

    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'task_completions' AND COLUMN_NAME = 'rerolled'
      `, [dbName]);
      
      if (columns.length === 0) {
        await pool.query(`ALTER TABLE task_completions ADD COLUMN rerolled BOOLEAN DEFAULT FALSE`);
        console.log('Kolumna rerolled dodana do tabeli task_completions');
      }
    } catch (err) {
      console.error('Błąd podczas sprawdzania/dodawania kolumny rerolled:', err.message);
    }

    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'users' AND COLUMN_NAME = 'friendship_invite_code'
      `, [dbName]);
      
      if (columns.length === 0) {
        await pool.query(`ALTER TABLE users ADD COLUMN friendship_invite_code VARCHAR(32) UNIQUE`);
        console.log('Column friendship_invite_code added to users table');
      }
    } catch (err) {
      console.error('Error checking/adding friendship_invite_code column:', err.message);
    }

    try {
      const [columns] = await pool.query(`
        SELECT COLUMN_NAME 
        FROM INFORMATION_SCHEMA.COLUMNS 
        WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'task_completions' AND COLUMN_NAME = 'given_by_friend_id'
      `, [dbName]);
      
      if (columns.length === 0) {
        await pool.query(`ALTER TABLE task_completions ADD COLUMN given_by_friend_id INT DEFAULT NULL`);
        await pool.query(`ALTER TABLE task_completions ADD FOREIGN KEY (given_by_friend_id) REFERENCES users(id) ON DELETE SET NULL`);
        console.log('Column given_by_friend_id added to task_completions table');
      }
    } catch (err) {
      console.error('Error checking/adding given_by_friend_id column:', err.message);
    }

    await pool.query(`
      CREATE TABLE IF NOT EXISTS friendships (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user1_id INT NOT NULL,
        user2_id INT NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user1_id) REFERENCES users(id) ON DELETE CASCADE,
        FOREIGN KEY (user2_id) REFERENCES users(id) ON DELETE CASCADE,
        UNIQUE KEY unique_friendship (user1_id, user2_id),
        CHECK (user1_id < user2_id)
      )
    `);

    const [categories] = await pool.query('SELECT COUNT(*) as count FROM categories');
    const categoryCount = categories[0].count;
    
    if (categoryCount === 0) {
      console.log('No categories found, seeding data...');
      await seedData();
    } else {
      console.log(`Found ${categoryCount} existing categories, skipping seed`);
    }

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
    throw error;
  }
};

const seedData = async () => {
  const fs = require('fs');
  const path = require('path');
  
  try {
    const tasksPath = path.join(__dirname, '../../data/tasks.json');
    
    if (!fs.existsSync(tasksPath)) {
      console.error('File data/tasks.json does not exist!');
      return;
    }
    
    console.log('Loading tasks from:', tasksPath);
    const tasksData = JSON.parse(fs.readFileSync(tasksPath, 'utf8'));
    
    if (!tasksData.categories || !Array.isArray(tasksData.categories)) {
      console.error('Invalid tasks.json format: categories array not found');
      return;
    }
    
    console.log(`Found ${tasksData.categories.length} categories to seed`);
    
    for (const category of tasksData.categories) {
      try {
        const [result] = await pool.query(
          'INSERT IGNORE INTO categories (id, name, description) VALUES (?, ?, ?)',
          [category.id, category.name, category.description]
        );
        if (result.affectedRows > 0) {
          console.log(`Inserted category: ${category.name} (ID: ${category.id})`);
        }
      } catch (err) {
        await pool.query(
          'UPDATE categories SET name = ?, description = ? WHERE id = ?',
          [category.name, category.description, category.id]
        );
        console.log(`Updated category: ${category.name} (ID: ${category.id})`);
      }
    }
    
    const [categories] = await pool.query('SELECT id, name FROM categories');
    const catMap = {};
    categories.forEach(cat => {
      catMap[cat.id] = cat.id;
    });
    
    if (!tasksData.tasks || !Array.isArray(tasksData.tasks)) {
      console.warn('No tasks array found in tasks.json');
    } else {
      console.log(`Inserting ${tasksData.tasks.length} tasks...`);
      for (const task of tasksData.tasks) {
        try {
          await pool.query(
            'INSERT INTO tasks (category_id, title, description, difficulty, age_min, age_max, gender) VALUES (?, ?, ?, ?, ?, ?, ?)',
            [
              task.categoryId,
              task.title,
              task.description,
              task.difficulty,
              task.ageMin || null,
              task.ageMax || null,
              task.gender || null
            ]
          );
        } catch (err) {
          console.error(`Error inserting task "${task.title}":`, err.message);
        }
      }
    }
    
    console.log(`Seed data added successfully: ${tasksData.categories.length} categories, ${tasksData.tasks ? tasksData.tasks.length : 0} tasks`);
  } catch (error) {
    console.error('Error loading tasks from JSON:', error);
    throw error;
  }
};

const getPool = () => {
  if (!pool) {
    throw new Error('Database pool is not initialized. Call db.init() first.');
  }
  return pool;
};

module.exports = {
  get pool() {
    return getPool();
  },
  getPool,
  init
};

