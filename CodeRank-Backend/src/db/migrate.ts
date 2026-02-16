import { Client, ClientConfig } from 'pg';
import { config } from '../config';
import { query } from './pool';

const migrations = [
  {
    name: '001_create_users_table',
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
    `,
  },
  {
    name: '002_create_submissions_table',
    sql: `
      CREATE TABLE IF NOT EXISTS submissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID REFERENCES users(id) ON DELETE SET NULL,
        language VARCHAR(20) NOT NULL,
        code TEXT NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON submissions(user_id);
      CREATE INDEX IF NOT EXISTS idx_submissions_created_at ON submissions(created_at);
    `,
  },
  {
    name: '003_create_executions_table',
    sql: `
      CREATE TABLE IF NOT EXISTS executions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        submission_id UUID REFERENCES submissions(id) ON DELETE CASCADE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'QUEUED',
        output TEXT,
        error TEXT,
        execution_time_ms INTEGER,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_executions_submission_id ON executions(submission_id);
      CREATE INDEX IF NOT EXISTS idx_executions_status ON executions(status);
    `,
  },
  {
    name: '004_create_migrations_table',
    sql: `
      CREATE TABLE IF NOT EXISTS migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        executed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `,
  },
];

const quoteIdentifier = (value: string): string => `"${value.replace(/"/g, '""')}"`;

const getAdminConnectionConfig = (): ClientConfig => {
  if (config.database.url) {
    const databaseUrl = new URL(config.database.url);
    return {
      host: databaseUrl.hostname,
      port: databaseUrl.port ? parseInt(databaseUrl.port, 10) : 5432,
      user: decodeURIComponent(databaseUrl.username),
      password: decodeURIComponent(databaseUrl.password),
      database: 'postgres',
    };
  }

  return {
    host: config.database.host,
    port: config.database.port,
    user: config.database.user,
    password: config.database.password,
    database: 'postgres',
  };
};

async function ensureDatabaseExists(): Promise<void> {
  const adminClient = new Client(getAdminConnectionConfig());

  try {
    await adminClient.connect();

    const dbExists = await adminClient.query<{ exists: boolean }>(
      'SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = $1) AS exists',
      [config.database.name]
    );

    if (!dbExists.rows[0]?.exists) {
      console.log(`Database ${config.database.name} does not exist. Creating it...`);
      await adminClient.query(`CREATE DATABASE ${quoteIdentifier(config.database.name)}`);
      console.log(`Database created: ${config.database.name}`);
    } else {
      console.log(`Database already exists: ${config.database.name}`);
    }
  } finally {
    await adminClient.end();
  }
}

async function runMigrations(): Promise<void> {
  console.log('Starting database migrations...');

  await ensureDatabaseExists();

  // Ensure migrations table exists first
  await query(migrations[3].sql);

  for (const migration of migrations) {
    if (migration.name === '004_create_migrations_table') continue;

    const executed = await query<{ name: string }>(
      'SELECT name FROM migrations WHERE name = $1',
      [migration.name]
    );

    if (executed.length === 0) {
      console.log(`Running migration: ${migration.name}`);
      await query(migration.sql);
      await query('INSERT INTO migrations (name) VALUES ($1)', [migration.name]);
      console.log(`Migration completed: ${migration.name}`);
    } else {
      console.log(`Migration already executed: ${migration.name}`);
    }
  }

  console.log('All migrations completed.');
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations()
    .then(() => {
      console.log('Migration script finished.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Migration failed:', err);
      process.exit(1);
    });
}

export { runMigrations };
