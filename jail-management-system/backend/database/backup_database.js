'use strict';
const fs = require('fs');
const path = require('path');
const pool = require('../src/config/database');

async function backup() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFile = path.resolve(__dirname, `backup_before_prison_staff_removal_${timestamp}.sql`);
  console.log('Starting full database backup to:', backupFile);

  const conn = await pool.getConnection();
  try {
    const stream = fs.createWriteStream(backupFile, { encoding: 'utf8' });

    stream.write(`-- Full Database Backup of jaildatabase\n`);
    stream.write(`-- Created: ${new Date().toISOString()}\n`);
    stream.write(`-- Server: MySQL / MariaDB via mysql2\n\n`);
    stream.write(`SET FOREIGN_KEY_CHECKS=0;\n`);
    stream.write(`SET SQL_MODE="NO_AUTO_VALUE_ON_ZERO";\n\n`);

    const [tables] = await conn.query('SHOW TABLES');
    const tableList = tables.map(t => Object.values(t)[0]);

    for (const table of tableList) {
      console.log(`Dumping table: ${table}`);
      stream.write(`-- --------------------------------------------------------\n`);
      stream.write(`-- Table structure for table \`${table}\`\n`);
      stream.write(`-- --------------------------------------------------------\n`);
      stream.write(`DROP TABLE IF EXISTS \`${table}\`;\n`);

      const [createRes] = await conn.query(`SHOW CREATE TABLE \`${table}\``);
      stream.write(`${createRes[0]['Create Table']};\n\n`);

      stream.write(`-- Dumping data for table \`${table}\`\n`);
      const [rows] = await conn.query(`SELECT * FROM \`${table}\``);
      if (rows.length > 0) {
        stream.write(`LOCK TABLES \`${table}\` WRITE;\n`);
        const cols = Object.keys(rows[0]).map(c => `\`${c}\``).join(', ');

        const chunkSize = 100;
        for (let i = 0; i < rows.length; i += chunkSize) {
          const chunk = rows.slice(i, i + chunkSize);
          const valuesSql = chunk.map(row => {
            const rowVals = Object.values(row).map(v => {
              if (v === null || v === undefined) return 'NULL';
              if (typeof v === 'number') return v;
              if (v instanceof Date) return `'${v.toISOString().slice(0, 19).replace('T', ' ')}'`;
              if (Buffer.isBuffer(v)) return `X'${v.toString('hex')}'`;
              return `'${String(v).replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
            });
            return `(${rowVals.join(', ')})`;
          }).join(',\n');
          stream.write(`INSERT INTO \`${table}\` (${cols}) VALUES\n${valuesSql};\n`);
        }
        stream.write(`UNLOCK TABLES;\n\n`);
      }
    }

    stream.write(`SET FOREIGN_KEY_CHECKS=1;\n`);
    await new Promise(resolve => stream.end(resolve));

    const stats = fs.statSync(backupFile);
    console.log(`Backup completed successfully! Size: ${stats.size} bytes (${(stats.size / 1024 / 1024).toFixed(2)} MB)`);
  } finally {
    conn.release();
    await pool.end();
  }
}

backup().catch(err => {
  console.error('Backup failed:', err);
  process.exit(1);
});
