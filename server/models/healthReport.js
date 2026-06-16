const { DATA_FILE } = require('../config/database');
const fs = require('fs').promises;
const path = require('path');
const { v4: uuidv4 } = require('uuid');

// 读取所有健康报告数据
async function readData() {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  }
}

// 保存健康报告数据
async function saveData(data) {
  await fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), 'utf8');
}

class HealthReportModel {
    // 创建新的健康报告 - 支持同日期覆盖
  static async create(reportData) {
    try {
      const allData = await readData();
      
      const {
        userId = 'default',
        moduleId = 'thyroid',
        moduleName = '甲状腺',
        date,
        hospital = '',
        status = '',
        note = '',
        assessment = null,
        symptoms = null,
        medication = '',
        dosage = '',
        ...indicators // 动态获取所有指标数据
      } = reportData;

      // 查找是否存在同一用户、同一模块、同一日期的记录
      const existingIndex = allData.findIndex(record => 
        record.user_id === userId && 
        record.module_id === moduleId && 
        record.date === date
      );

      let recordId;
      let originalCreatedAt;

      if (existingIndex !== -1) {
        // 存在同日期记录，进行覆盖更新
        recordId = allData[existingIndex].id;
        originalCreatedAt = allData[existingIndex].created_at;
        console.log(`🔄 发现同日期记录，进行覆盖更新 - ID: ${recordId}, 日期: ${date}, 模块: ${moduleId}`);
      } else {
        // 新记录
        recordId = uuidv4();
        originalCreatedAt = new Date().toISOString();
        console.log(`➕ 创建新记录 - ID: ${recordId}, 日期: ${date}, 模块: ${moduleId}`);
      }

      const newRecord = {
        id: recordId,
        user_id: userId,
        module_id: moduleId,
        module_name: moduleName,
        date,
        hospital,
        status,
        note,
        assessment,
        symptoms,
        medication,
        dosage,
        ...indicators, // 直接展开所有指标，不固定字段
        created_at: originalCreatedAt,
        updated_at: new Date().toISOString()
      };

      if (existingIndex !== -1) {
        // 替换现有记录
        allData[existingIndex] = newRecord;
      } else {
        // 添加新记录
        allData.push(newRecord);
      }

      await saveData(allData);
      
      console.log('✅ 健康报告保存成功, ID:', recordId, '模块:', moduleId, '日期:', date);
      return { id: recordId, ...reportData };
    } catch (error) {
      console.error('创建健康报告失败:', error);
      throw error;
    }
  }

  // 获取用户的所有健康记录
  static async findByUserId(userId = 'default', limit = 50, offset = 0) {
    try {
      const allData = await readData();
      
      // 过滤用户数据并排序
      const userReports = allData
        .filter(report => report.user_id === userId)
        .sort((a, b) => {
          // 按日期降序，然后按创建时间降序
          if (a.date !== b.date) {
            return new Date(b.date) - new Date(a.date);
          }
          return new Date(b.created_at) - new Date(a.created_at);
        })
        .slice(offset, offset + limit);

      return userReports;
    } catch (error) {
      console.error('获取用户健康记录失败:', error);
      throw error;
    }
  }

  // 根据ID获取记录
  static async findById(id) {
    try {
      const allData = await readData();
      const report = allData.find(item => item.id === id);
      return report || null;
    } catch (error) {
      console.error('根据ID获取记录失败:', error);
      throw error;
    }
  }

  // 更新健康记录
  static async update(id, updateData) {
    try {
      const allData = await readData();
      const index = allData.findIndex(item => item.id === id);
      
      if (index === -1) {
        return false;
      }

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

      // 更新记录
      allData[index] = {
        ...allData[index],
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
        dosage,
        updated_at: new Date().toISOString()
      };

      await saveData(allData);
      return true;
    } catch (error) {
      console.error('更新健康记录失败:', error);
      throw error;
    }
  }

  // 删除健康记录
  static async delete(id) {
    try {
      const allData = await readData();
      const index = allData.findIndex(item => item.id === id);
      
      if (index === -1) {
        return false;
      }

      allData.splice(index, 1);
      await saveData(allData);
      return true;
    } catch (error) {
      console.error('删除健康记录失败:', error);
      throw error;
    }
  }

  // 获取记录总数
  static async countByUserId(userId = 'default') {
    try {
      const allData = await readData();
      const userReports = allData.filter(report => report.user_id === userId);
      return userReports.length;
    } catch (error) {
      console.error('获取记录总数失败:', error);
      throw error;
    }
  }

  // 按用户ID和模块ID获取记录
  static async findByUserIdAndModule(userId = 'default', moduleId, limit = 50, offset = 0) {
    try {
      const allData = await readData();
      
      // 过滤用户和模块数据并排序
      const userReports = allData
        .filter(report => {
          // 兼容新旧字段名
          const reportModuleId = report.module_id || report.moduleId;
          return report.user_id === userId && reportModuleId === moduleId;
        })
        .sort((a, b) => {
          // 按日期降序，然后按创建时间降序
          if (a.date !== b.date) {
            return new Date(b.date) - new Date(a.date);
          }
          return new Date(b.created_at) - new Date(a.created_at);
        })
        .slice(offset, offset + limit);

      return userReports;
    } catch (error) {
      console.error('按模块获取用户健康记录失败:', error);
      throw error;
    }
  }

  // 按用户ID和模块ID获取记录总数
  static async countByUserIdAndModule(userId = 'default', moduleId) {
    try {
      const allData = await readData();
      const userReports = allData.filter(report => {
        // 兼容新旧字段名
        const reportModuleId = report.module_id || report.moduleId;
        return report.user_id === userId && reportModuleId === moduleId;
      });
      return userReports.length;
    } catch (error) {
      console.error('获取模块记录总数失败:', error);
      throw error;
    }
  }

  // 获取最新记录
  static async getLatest(userId = 'default') {
    try {
      const allData = await readData();
      
      const userReports = allData
        .filter(report => report.user_id === userId)
        .sort((a, b) => {
          if (a.date !== b.date) {
            return new Date(b.date) - new Date(a.date);
          }
          return new Date(b.created_at) - new Date(a.created_at);
        });

      return userReports.length > 0 ? userReports[0] : null;
    } catch (error) {
      console.error('获取最新记录失败:', error);
      throw error;
    }
  }

  // 按日期范围查询
  static async findByDateRange(userId = 'default', startDate, endDate) {
    try {
      const allData = await readData();
      
      const userReports = allData
        .filter(report => {
          return report.user_id === userId &&
                 report.date >= startDate &&
                 report.date <= endDate;
        })
        .sort((a, b) => {
          if (a.date !== b.date) {
            return new Date(b.date) - new Date(a.date);
          }
          return new Date(b.created_at) - new Date(a.created_at);
        });

      return userReports;
    } catch (error) {
      console.error('按日期范围查询失败:', error);
      throw error;
    }
  }
}

module.exports = HealthReportModel;
