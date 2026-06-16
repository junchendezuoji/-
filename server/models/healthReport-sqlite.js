const { getDB } = require('../config/database-sqlite');
const { v4: uuidv4 } = require('uuid');

class HealthReportModel {
  // 创建健康记录
  static create(reportData) {
    return new Promise((resolve, reject) => {
      const db = getDB();
      const id = uuidv4();
      
      const {
        userId = 'default',
        date,
        hospital = '',
        tsh = 0,
        ft3 = 0,
        ft4 = 0,
        t3 = 0,
        t4 = 0,
        tgab = 0,
        tpoab = 0,
        trab = 0,
        tg = 0,
        ast = 0,
        wbc = 0,
        tsl = 0,
        ptu = 0,
        afp = 0,
        status = '正常',
        note = '',
        assessment = null,
        symptoms = null,
        medication = '',
        dosage = ''
      } = reportData;

      const sql = `
        INSERT INTO health_reports (
          id, user_id, date, hospital, tsh, ft3, ft4, t3, t4,
          tgab, tpoab, trab, tg, ast, wbc, tsl, ptu, afp,
          status, note, assessment, symptoms, medication, dosage
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const params = [
        id, userId, date, hospital, tsh, ft3, ft4, t3, t4,
        tgab, tpoab, trab, tg, ast, wbc, tsl, ptu, afp,
        status, note, 
        assessment ? JSON.stringify(assessment) : null,
        symptoms ? JSON.stringify(symptoms) : null,
        medication, dosage
      ];

      db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve({ id, ...reportData });
        }
      });
    });
  }

  // 获取用户的所有健康记录
  static findByUserId(userId = 'default', limit = 50, offset = 0) {
    return new Promise((resolve, reject) => {
      const db = getDB();
      
      const sql = `
        SELECT * FROM health_reports 
        WHERE user_id = ? 
        ORDER BY date DESC, created_at DESC 
        LIMIT ? OFFSET ?
      `;
      
      db.all(sql, [userId, limit, offset], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          // 解析JSON字段
          const reports = rows.map(row => ({
            ...row,
            assessment: row.assessment ? JSON.parse(row.assessment) : null,
            symptoms: row.symptoms ? JSON.parse(row.symptoms) : null
          }));
          resolve(reports);
        }
      });
    });
  }

  // 根据ID获取记录
  static findById(id) {
    return new Promise((resolve, reject) => {
      const db = getDB();
      const sql = 'SELECT * FROM health_reports WHERE id = ?';
      
      db.get(sql, [id], (err, row) => {
        if (err) {
          reject(err);
        } else if (!row) {
          resolve(null);
        } else {
          resolve({
            ...row,
            assessment: row.assessment ? JSON.parse(row.assessment) : null,
            symptoms: row.symptoms ? JSON.parse(row.symptoms) : null
          });
        }
      });
    });
  }

  // 更新健康记录
  static update(id, updateData) {
    return new Promise((resolve, reject) => {
      const db = getDB();
      
      const {
        date,
        hospital,
        tsh,
        ft3,
        ft4,
        t3,
        t4,
        tgab,
        tpoab,
        trab,
        tg,
        ast,
        wbc,
        tsl,
        ptu,
        afp,
        status,
        note,
        assessment,
        symptoms,
        medication,
        dosage
      } = updateData;

      const sql = `
        UPDATE health_reports SET 
          date = ?, hospital = ?, tsh = ?, ft3 = ?, ft4 = ?, t3 = ?, t4 = ?,
          tgab = ?, tpoab = ?, trab = ?, tg = ?, ast = ?, wbc = ?, tsl = ?, ptu = ?, afp = ?,
          status = ?, note = ?, assessment = ?, symptoms = ?, medication = ?, dosage = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `;

      const params = [
        date, hospital, tsh, ft3, ft4, t3, t4,
        tgab, tpoab, trab, tg, ast, wbc, tsl, ptu, afp,
        status, note,
        assessment ? JSON.stringify(assessment) : null,
        symptoms ? JSON.stringify(symptoms) : null,
        medication, dosage, id
      ];

      db.run(sql, params, function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes > 0);
        }
      });
    });
  }

  // 删除健康记录
  static delete(id) {
    return new Promise((resolve, reject) => {
      const db = getDB();
      const sql = 'DELETE FROM health_reports WHERE id = ?';
      
      db.run(sql, [id], function(err) {
        if (err) {
          reject(err);
        } else {
          resolve(this.changes > 0);
        }
      });
    });
  }

  // 获取记录总数
  static countByUserId(userId = 'default') {
    return new Promise((resolve, reject) => {
      const db = getDB();
      const sql = 'SELECT COUNT(*) as count FROM health_reports WHERE user_id = ?';
      
      db.get(sql, [userId], (err, row) => {
        if (err) {
          reject(err);
        } else {
          resolve(row.count);
        }
      });
    });
  }

  // 获取最新记录
  static getLatest(userId = 'default') {
    return new Promise((resolve, reject) => {
      const db = getDB();
      
      const sql = `
        SELECT * FROM health_reports 
        WHERE user_id = ? 
        ORDER BY date DESC, created_at DESC 
        LIMIT 1
      `;
      
      db.get(sql, [userId], (err, row) => {
        if (err) {
          reject(err);
        } else if (!row) {
          resolve(null);
        } else {
          resolve({
            ...row,
            assessment: row.assessment ? JSON.parse(row.assessment) : null,
            symptoms: row.symptoms ? JSON.parse(row.symptoms) : null
          });
        }
      });
    });
  }

  // 按日期范围查询
  static findByDateRange(userId = 'default', startDate, endDate) {
    return new Promise((resolve, reject) => {
      const db = getDB();
      
      const sql = `
        SELECT * FROM health_reports 
        WHERE user_id = ? AND date BETWEEN ? AND ?
        ORDER BY date DESC, created_at DESC
      `;
      
      db.all(sql, [userId, startDate, endDate], (err, rows) => {
        if (err) {
          reject(err);
        } else {
          const reports = rows.map(row => ({
            ...row,
            assessment: row.assessment ? JSON.parse(row.assessment) : null,
            symptoms: row.symptoms ? JSON.parse(row.symptoms) : null
          }));
          resolve(reports);
        }
      });
    });
  }
}

module.exports = HealthReportModel;
