const sqlite3 = require('sqlite3').verbose();
const path = require('path');

let db;

// 数据库文件路径
const DB_PATH = path.join(__dirname, '../data/health.db');

// 初始化数据库连接
function initDatabase() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(DB_PATH, (err) => {
      if (err) {
        console.error('❌ SQLite数据库连接失败:', err);
        reject(err);
      } else {
        console.log('✅ SQLite数据库连接成功');
        createTables().then(resolve).catch(reject);
      }
    });
  });
}

// 创建数据表
function createTables() {
  return new Promise((resolve, reject) => {
    const createHealthReportsTable = `
      CREATE TABLE IF NOT EXISTS health_reports (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL DEFAULT 'default',
        date DATE NOT NULL,
        hospital TEXT DEFAULT '',
        
        -- 甲状腺功能指标
        tsh REAL NOT NULL DEFAULT 0,
        ft3 REAL NOT NULL DEFAULT 0,
        ft4 REAL NOT NULL DEFAULT 0,
        t3 REAL DEFAULT 0,
        t4 REAL DEFAULT 0,
        
        -- 抗体指标
        tgab REAL DEFAULT 0,
        tpoab REAL DEFAULT 0,
        trab REAL DEFAULT 0,
        tg REAL DEFAULT 0,
        
        -- 其他重要指标
        ast REAL DEFAULT 0, -- 天门冬氨酸氨基转移酶
        wbc REAL DEFAULT 0, -- 白细胞计数
        tsl REAL DEFAULT 0, -- 甲状腺刺激素结合蛋白
        ptu REAL DEFAULT 0, -- 丙硫氧嘧啶浓度
        afp REAL DEFAULT 0, -- 甲胎蛋白
        
        -- 评估和备注
        status TEXT DEFAULT '正常',
        note TEXT,
        assessment TEXT, -- JSON字符串
        
        -- 症状和用药
        symptoms TEXT, -- JSON字符串
        medication TEXT DEFAULT '',
        dosage TEXT DEFAULT '',
        
        -- 时间戳
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `;

    db.run(createHealthReportsTable, (err) => {
      if (err) {
        console.error('❌ 创建健康记录表失败:', err);
        reject(err);
      } else {
        console.log('✅ 健康记录表创建成功');
        
        // 创建索引
        const createIndexes = [
          'CREATE INDEX IF NOT EXISTS idx_user_date ON health_reports(user_id, date)',
          'CREATE INDEX IF NOT EXISTS idx_date ON health_reports(date)',
          'CREATE INDEX IF NOT EXISTS idx_created_at ON health_reports(created_at)'
        ];
        
        let completed = 0;
        createIndexes.forEach((indexSql) => {
          db.run(indexSql, (err) => {
            if (err) {
              console.error('❌ 创建索引失败:', err);
            }
            completed++;
            if (completed === createIndexes.length) {
              console.log('✅ 数据库初始化完成');
              resolve();
            }
          });
        });
      }
    });
  });
}

// 获取数据库实例
function getDB() {
  if (!db) {
    throw new Error('数据库未初始化，请先调用 initDatabase()');
  }
  return db;
}

// 关闭数据库连接
function closeDatabase() {
  return new Promise((resolve) => {
    if (db) {
      db.close((err) => {
        if (err) {
          console.error('关闭数据库时出错:', err);
        } else {
          console.log('✅ 数据库连接已关闭');
        }
        resolve();
      });
    } else {
      resolve();
    }
  });
}

module.exports = {
  initDatabase,
  getDB,
  closeDatabase
};
