const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');
const config = require('../config/env');
const { getDbConnectionOptions } = require('../config/db');
const { seedDatabase, ensureDemoAccounts, DEFAULT_CATEGORIES } = require('./seedData');

async function addColumnIfMissing(connection, tableName, colName, alterSql) {
  const [cols] = await connection.query(`SHOW COLUMNS FROM ${tableName} LIKE ?`, [colName]);
  if (cols.length === 0) {
    await connection.query(alterSql);
  }
}

async function modifyEnumIfMissingValue(connection, tableName, colName, requiredValue, alterSql) {
  const [cols] = await connection.query(`SHOW COLUMNS FROM ${tableName} LIKE ?`, [colName]);
  if (cols.length > 0 && !String(cols[0].Type || '').includes(`'${requiredValue}'`)) {
    await connection.query(alterSql);
  }
}

async function applySafeMigrations(connection) {
  // Non-destructive column and enum migrations for existing databases
  await addColumnIfMissing(
    connection,
    'users',
    'username',
    'ALTER TABLE users ADD COLUMN username VARCHAR(80) NULL UNIQUE AFTER name'
  );
  await ensureDemoAccounts(connection);
  await modifyEnumIfMissingValue(
    connection,
    'challenges',
    'status',
    'Startup Approved',
    `ALTER TABLE challenges
     MODIFY COLUMN status ENUM('Draft', 'Pending Approval', 'Open', 'Under Evaluation', 'Startup Approved', 'Published', 'Rejected', 'Closed', 'Completed')
     NOT NULL DEFAULT 'Pending Approval'`
  );

  await addColumnIfMissing(
    connection,
    'challenges',
    'assigned_expert_id',
    'ALTER TABLE challenges ADD COLUMN assigned_expert_id INT NULL AFTER status, ADD CONSTRAINT fk_challenge_expert FOREIGN KEY (assigned_expert_id) REFERENCES users(id) ON DELETE SET NULL'
  );
  await addColumnIfMissing(
    connection,
    'challenges',
    'admin_review_remarks',
    'ALTER TABLE challenges ADD COLUMN admin_review_remarks TEXT NULL AFTER assigned_expert_id'
  );

  // Pilot projects collaboration workflow columns & statuses
  await modifyEnumIfMissingValue(
    connection,
    'pilot_projects',
    'status',
    'Awaiting Expert Milestone Plan',
    `ALTER TABLE pilot_projects
     MODIFY COLUMN status ENUM(
       'Pending',
       'Awaiting Expert Review',
       'Awaiting Expert Milestone Planning',
       'Awaiting Expert Milestone Plan',
       'Awaiting Government Plan Approval',
       'Changes Requested',
       'Approved - Ready to Start',
       'In Progress',
       'Under Validation',
       'Completed',
       'Halted'
     ) NOT NULL DEFAULT 'Awaiting Expert Review'`
  );

  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'pilot_duration_label',
    'ALTER TABLE pilot_projects ADD COLUMN pilot_duration_label VARCHAR(80) NULL AFTER duration_days'
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'total_milestones_planned',
    'ALTER TABLE pilot_projects ADD COLUMN total_milestones_planned INT NOT NULL DEFAULT 4 AFTER pilot_duration_label'
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'approved_budget',
    'ALTER TABLE pilot_projects ADD COLUMN approved_budget DECIMAL(14,2) NOT NULL DEFAULT 0.00 AFTER total_milestones_planned'
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'milestone_plan_status',
    "ALTER TABLE pilot_projects ADD COLUMN milestone_plan_status ENUM('Not Started', 'Submitted for Government Approval', 'Changes Requested', 'Approved') NOT NULL DEFAULT 'Approved' AFTER end_date"
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'plan_submitted_at',
    'ALTER TABLE pilot_projects ADD COLUMN plan_submitted_at DATETIME NULL AFTER milestone_plan_status'
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'plan_reviewed_by',
    'ALTER TABLE pilot_projects ADD COLUMN plan_reviewed_by INT NULL AFTER plan_submitted_at'
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'plan_reviewed_at',
    'ALTER TABLE pilot_projects ADD COLUMN plan_reviewed_at DATETIME NULL AFTER plan_reviewed_by'
  );
  await addColumnIfMissing(
    connection,
    'pilot_projects',
    'plan_review_remarks',
    'ALTER TABLE pilot_projects ADD COLUMN plan_review_remarks TEXT NULL AFTER plan_reviewed_at'
  );

  // Pilot milestones technical & scheduling columns + Expert review statuses
  await modifyEnumIfMissingValue(
    connection,
    'pilot_milestones',
    'status',
    'Submitted for Expert Review',
    `ALTER TABLE pilot_milestones
     MODIFY COLUMN status ENUM(
       'Locked',
       'Active',
       'In Progress',
       'Submitted for Expert Review',
       'Submitted for Admin Review',
       'Approved by Expert',
       'Approved by Admin',
       'Rejected',
       'Completed'
     ) NOT NULL DEFAULT 'Locked'`
  );

  await addColumnIfMissing(
    connection,
    'pilot_milestones',
    'tasks_activities',
    'ALTER TABLE pilot_milestones ADD COLUMN tasks_activities TEXT NULL AFTER description'
  );
  await addColumnIfMissing(
    connection,
    'pilot_milestones',
    'technical_requirements',
    'ALTER TABLE pilot_milestones ADD COLUMN technical_requirements TEXT NULL AFTER tasks_activities'
  );
  await addColumnIfMissing(
    connection,
    'pilot_milestones',
    'start_date',
    'ALTER TABLE pilot_milestones ADD COLUMN start_date DATE NULL AFTER expected_deliverables'
  );
  await addColumnIfMissing(
    connection,
    'pilot_milestones',
    'evaluation_criteria',
    'ALTER TABLE pilot_milestones ADD COLUMN evaluation_criteria TEXT NULL AFTER completion_requirements'
  );
  await addColumnIfMissing(
    connection,
    'pilot_milestones',
    'expert_instructions',
    'ALTER TABLE pilot_milestones ADD COLUMN expert_instructions TEXT NULL AFTER evaluation_criteria'
  );

  // Evidence verification statuses & Payment statuses
  await modifyEnumIfMissingValue(
    connection,
    'evidence_submissions',
    'verification_status',
    'Approved by Expert',
    `ALTER TABLE evidence_submissions
     MODIFY COLUMN verification_status ENUM('Submitted', 'Approved by Expert', 'Approved by Admin', 'Rejected')
     NOT NULL DEFAULT 'Submitted'`
  );

  await modifyEnumIfMissingValue(
    connection,
    'milestone_payments',
    'payment_status',
    'No Payment Applicable',
    `ALTER TABLE milestone_payments
     MODIFY COLUMN payment_status ENUM(
       'Pending Authorization',
       'Payment Generated',
       'Payment Released',
       'Payment Failed',
       'No Payment Applicable'
     ) NOT NULL DEFAULT 'Pending Authorization'`
  );

  const [catCount] = await connection.query('SELECT COUNT(*) AS count FROM platform_categories');
  if (catCount[0].count === 0) {
    for (const cat of DEFAULT_CATEGORIES) {
      await connection.execute(
        'INSERT IGNORE INTO platform_categories (name, description, suggested_technologies, is_active) VALUES (?, ?, ?, 1)',
        cat
      );
    }
  }
}

async function ensureDatabaseReady({ forceReset = false } = {}) {
  const dbOpts = getDbConnectionOptions();
  const dbName = dbOpts.database || config.db.database;
  const serverOpts = {
    host: dbOpts.host,
    port: dbOpts.port,
    user: dbOpts.user,
    password: dbOpts.password,
    multipleStatements: true,
    ...(dbOpts.ssl ? { ssl: dbOpts.ssl } : {}),
  };

  let connection;
  try {
    connection = await mysql.createConnection(serverOpts);
    if (forceReset) {
      await connection.query(`DROP DATABASE IF EXISTS \`${dbName}\`;`);
    }
    try {
      await connection.query(
        `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
      );
    } catch (createErr) {
      if (!['ER_DBACCESS_DENIED_ERROR', 'ER_ACCESS_DENIED_ERROR', 'ER_SPECIFIC_ACCESS_DENIED_ERROR'].includes(createErr.code)) {
        throw createErr;
      }
    }
    await connection.query(`USE \`${dbName}\`;`);
  } catch (connectErr) {
    if (connectErr.code === 'ER_DBACCESS_DENIED_ERROR' || connectErr.code === 'ER_ACCESS_DENIED_ERROR') {
      connection = await mysql.createConnection({ ...serverOpts, database: dbName });
    } else {
      throw connectErr;
    }
  }

  try {
    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    let schemaSql = fs.readFileSync(schemaPath, 'utf8');
    schemaSql = schemaSql
      .replace(/CREATE DATABASE IF NOT EXISTS[\s\S]*?;/i, '')
      .replace(/USE\s+procuresprint_db\s*;/i, '');

    await connection.query(schemaSql);
    await applySafeMigrations(connection);

    const [rows] = await connection.query('SELECT COUNT(*) AS count FROM users');
    if (rows[0].count === 0) {
      await seedDatabase(connection);
    } else {
      console.log(`Database '${dbName}' ready (${rows[0].count} users present).`);
    }
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  const forceReset = process.argv.includes('--reset');
  ensureDatabaseReady({ forceReset })
    .then(() => {
      console.log('Database initialization complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Database initialization failed:', err.message);
      process.exit(1);
    });
}

module.exports = { ensureDatabaseReady };
