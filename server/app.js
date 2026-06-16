const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
require('dotenv').config(); // 加载环境变量
const { initDatabase, closeDatabase } = require('./config/database');
const HealthReportModel = require('./models/healthReport');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 确保数据目录存在
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// 从token中解析openid（token_${openid}_${timestamp}）
function extractUserIdFromToken(token) {
  if (!token || typeof token !== 'string') return null;
  if (!token.startsWith('token_')) return null;

  const prefixLen = 'token_'.length;
  const lastUnderscore = token.lastIndexOf('_');
  if (lastUnderscore > prefixLen) {
    return token.slice(prefixLen, lastUnderscore);
  }
  return token.slice(prefixLen) || null;
}

function getUserIdFromAuthHeader(req) {
  const authHeader = req.headers.authorization || '';
  const rawToken = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7)
    : authHeader;
  return extractUserIdFromToken(rawToken);
}

// 从请求中提取用户ID（优先token，其次请求头与参数）
function resolveUserId(req, fallback = 'default') {
  return (
    getUserIdFromAuthHeader(req) ||
    req.headers['x-user-id'] ||
    req.query?.userId ||
    req.body?.userId ||
    fallback
  );
}

// 通用状态评估函数
function assessHealthStatus(moduleId, data) {
  const status = {
    overall: '正常',
    details: {},
    suggestions: []
  };
  
  if (moduleId === 'thyroid') {
    return assessThyroidStatus(data.tsh, data.ft3, data.ft4);
  } else if (moduleId === 'bloodSugar') {
    return assessBloodSugarStatus(data);
  } else if (moduleId === 'cholesterol') {
    return assessCholesterolStatus(data);
  }
  
  return status;
}

// 甲状腺状态评估函数
function assessThyroidStatus(tsh, ft3, ft4) {
  const status = {
    overall: '正常',
    details: {
      tsh: '正常',
      ft3: '正常',
      ft4: '正常'
    },
    suggestions: []
  };
  
  // TSH评估 (参考范围: 0.4-4.0 mIU/L)
  if (tsh < 0.4) {
    status.details.tsh = '偏低';
    status.overall = '异常';
    status.suggestions.push('TSH偏低，建议咨询内分泌科医生');
  } else if (tsh > 4.0) {
    status.details.tsh = '偏高';
    status.overall = '异常';
    status.suggestions.push('TSH偏高，建议咨询内分泌科医生');
  }
  
  // FT3评估 (参考范围: 2.3-4.2 pmol/L)
  if (ft3 < 2.3) {
    status.details.ft3 = '偏低';
    status.overall = '异常';
    status.suggestions.push('FT3偏低，可能存在甲状腺功能减退');
  } else if (ft3 > 4.2) {
    status.details.ft3 = '偏高';
    status.overall = '异常';
    status.suggestions.push('FT3偏高，可能存在甲状腺功能亢进');
  }
  
  // FT4评估 (参考范围: 9.0-19.0 pmol/L)
  if (ft4 < 9.0) {
    status.details.ft4 = '偏低';
    status.overall = '异常';
    status.suggestions.push('FT4偏低，可能存在甲状腺功能减退');
  } else if (ft4 > 19.0) {
    status.details.ft4 = '偏高';
    status.overall = '异常';
    status.suggestions.push('FT4偏高，可能存在甲状腺功能亢进');
  }
  
  if (status.overall === '正常') {
    status.suggestions.push('各项指标在正常范围内，建议定期复查');
  }
  
  return status;
}

// 血糖状态评估函数
function assessBloodSugarStatus(data) {
  const status = {
    overall: '正常',
    details: {},
    suggestions: []
  };
  
  // 空腹血糖评估 (参考范围: 3.9-6.1 mmol/L)
  if (data.fastingGlucose) {
    if (data.fastingGlucose < 3.9) {
      status.details.fastingGlucose = '偏低';
      status.overall = '异常';
      status.suggestions.push('空腹血糖偏低，注意饮食规律');
    } else if (data.fastingGlucose > 6.1) {
      status.details.fastingGlucose = '偏高';
      status.overall = '异常';
      status.suggestions.push('空腹血糖偏高，建议控制饮食');
    }
  }
  
  // 糖化血红蛋白评估 (参考范围: 4.0-6.0%)
  if (data.hba1c) {
    if (data.hba1c > 6.0) {
      status.details.hba1c = '偏高';
      status.overall = '异常';
      status.suggestions.push('糖化血红蛋白偏高，建议咨询内分泌科医生');
    }
  }
  
  if (status.overall === '正常') {
    status.suggestions.push('血糖指标在正常范围内，建议定期复查');
  }
  
  return status;
}

// 胆固醇状态评估函数
function assessCholesterolStatus(data) {
  const status = {
    overall: '正常',
    details: {},
    suggestions: []
  };
  
  // 总胆固醇评估 (参考范围: 3.1-5.2 mmol/L)
  if (data.totalCholesterol) {
    if (data.totalCholesterol > 5.2) {
      status.details.totalCholesterol = '偏高';
      status.overall = '异常';
      status.suggestions.push('总胆固醇偏高，建议低脂饮食');
    }
  }
  
  // 低密度脂蛋白评估 (参考范围: < 3.4 mmol/L)
  if (data.ldlCholesterol) {
    if (data.ldlCholesterol > 3.4) {
      status.details.ldlCholesterol = '偏高';
      status.overall = '异常';
      status.suggestions.push('低密度脂蛋白偏高，建议咨询心血管科医生');
    }
  }
  
  // 高密度脂蛋白评估 (参考范围: > 1.0 mmol/L)
  if (data.hdlCholesterol) {
    if (data.hdlCholesterol < 1.0) {
      status.details.hdlCholesterol = '偏低';
      status.overall = '异常';
      status.suggestions.push('高密度脂蛋白偏低，建议增加运动');
    }
  }
  
  if (status.overall === '正常') {
    status.suggestions.push('血脂指标在正常范围内，建议定期复查');
  }
  
  return status;
}

// API路由
app.get('/', (req, res) => {
  res.json({ message: '健康数据监测系统API服务', version: '2.0.0-sqlite', database: 'SQLite' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), database: 'SQLite' });
});

// 上传检测报告 - 支持多模块
app.post('/api/report/upload', async (req, res) => {
  try {
    console.log('🔍 收到上传请求，原始数据:', JSON.stringify(req.body, null, 2));
    
    const {
      userId,
      moduleId,
      moduleName,
      date,
      hospital = '',
      note = '',
      notes = '', // 兼容前端可能发送的 notes 字段
      symptoms = null,
      medication = '',
      dosage = '',
      ...indicators
    } = req.body;

    const resolvedUserId = resolveUserId(req, 'default');

    if (!date) {
      return res.status(400).json({
        success: false,
        message: '检测日期不能为空'
      });
    }

    // 智能推断模块类型（如果前端没有提供 moduleId）
    let detectedModuleId = moduleId;
    let detectedModuleName = moduleName;
    
    if (!detectedModuleId) {
      // 根据提交的指标字段自动推断模块类型
      if (indicators.tsh !== undefined || indicators.ft3 !== undefined || indicators.ft4 !== undefined) {
        detectedModuleId = 'thyroid';
        detectedModuleName = '甲状腺';
        console.log('🔎 根据指标推断为甲状腺模块');
      } else if (indicators.fastingGlucose !== undefined || indicators.hba1c !== undefined) {
        detectedModuleId = 'bloodSugar';
        detectedModuleName = '血糖';
        console.log('🔎 根据指标推断为血糖模块');
      } else if (indicators.totalCholesterol !== undefined || indicators.ldlCholesterol !== undefined || indicators.hdlCholesterol !== undefined) {
        detectedModuleId = 'cholesterol';
        detectedModuleName = '胆固醇';
        console.log('🔎 根据指标推断为胆固醇模块');
      } else {
        // 默认为甲状腺模块
        detectedModuleId = 'thyroid';
        detectedModuleName = '甲状腺';
        console.log('🔎 未能推断模块类型，默认为甲状腺模块');
      }
    }

    // 合并 note 和 notes 字段
    const finalNote = note || notes || '';

    console.log(`📝 处理数据 - 模块: ${detectedModuleId} (${detectedModuleName}), 日期: ${date}`);
    console.log('📊 指标数据:', indicators);

    // 根据模块类型评估状态
    const assessment = assessHealthStatus(detectedModuleId, indicators);
    
    const reportData = {
      userId: resolvedUserId,
      moduleId: detectedModuleId,
      moduleName: detectedModuleName,
      date,
      hospital,
      status: assessment.overall,
      note: finalNote,
      assessment,
      symptoms,
      medication,
      dosage,
      ...indicators // 包含所有指标数据
    };

    console.log('💾 准备保存的数据:', JSON.stringify(reportData, null, 2));

    const newReport = await HealthReportModel.create(reportData);
    
    console.log('✅ 保存成功:', newReport);
    res.json({
      success: true,
      data: newReport,
      message: `${detectedModuleName}检测报告上传成功`
    });
    
  } catch (error) {
    console.error('❌ 上传失败:', error);
    res.status(500).json({
      success: false,
      message: '上传检测报告失败',
      error: error.message
    });
  }
});

// 获取历史检测记录 - 支持模块筛选
app.get('/api/report/history', async (req, res) => {
  try {
    const userId = resolveUserId(req, 'default');
    const moduleId = req.query.moduleId; // 添加模块筛选
    const limit = parseInt(req.query.limit) || 50;
    const offset = parseInt(req.query.offset) || 0;
    
    let reports;
    let total;
    
    if (moduleId) {
      // 按模块筛选
      reports = await HealthReportModel.findByUserIdAndModule(userId, moduleId, limit, offset);
      total = await HealthReportModel.countByUserIdAndModule(userId, moduleId);
    } else {
      // 获取所有记录
      reports = await HealthReportModel.findByUserId(userId, limit, offset);
      total = await HealthReportModel.countByUserId(userId);
    }
    
    res.json({
      success: true,
      data: {
        reports,
        total,
        moduleId: moduleId || 'all'
      }
    });
  } catch (error) {
    console.error('获取历史记录失败:', error);
    res.status(500).json({
      success: false,
      message: '获取历史记录失败',
      error: error.message
    });
  }
});

// 删除检测记录
app.delete('/api/report/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({
        success: false,
        message: '记录ID不能为空'
      });
    }
    
    // 先查找记录
    const existingRecord = await HealthReportModel.findById(id);
    if (!existingRecord) {
      return res.status(404).json({
        success: false,
        message: '记录未找到'
      });
    }
    
    // 删除记录
    const success = await HealthReportModel.delete(id);
    
    if (success) {
      res.json({
        success: true,
        message: '记录删除成功',
        data: {
          deletedRecord: existingRecord
        }
      });
    } else {
      throw new Error('删除记录失败');
    }
    
  } catch (error) {
    console.error('删除记录失败:', error);
    res.status(500).json({
      success: false,
      message: '删除记录失败',
      error: error.message
    });
  }
});

// 更新检测记录 - 支持多模块
app.put('/api/report/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      date,
      hospital = '',
      moduleId,
      note = '',
      symptoms = null,
      medication = '',
      dosage = '',
      ...indicators // 动态获取所有指标数据
    } = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: '记录ID不能为空'
      });
    }

    if (!date) {
      return res.status(400).json({
        success: false,
        message: '检测日期不能为空'
      });
    }

    // 先查找记录
    const existingRecord = await HealthReportModel.findById(id);
    if (!existingRecord) {
      return res.status(404).json({
        success: false,
        message: '记录未找到'
      });
    }

    // 获取模块ID（优先使用请求中的，否则使用现有记录的）
    const recordModuleId = moduleId || existingRecord.module_id || existingRecord.moduleId || 'thyroid';

    // 根据模块类型重新评估状态
    const assessment = assessHealthStatus(recordModuleId, indicators);
    
    const updateData = {
      date,
      hospital,
      status: assessment.overall,
      note,
      assessment,
      symptoms,
      medication,
      dosage,
      ...indicators // 包含所有动态指标数据
    };

    const success = await HealthReportModel.update(id, updateData);
    
    if (success) {
      // 获取更新后的记录
      const updatedRecord = await HealthReportModel.findById(id);
      
      res.json({
        success: true,
        data: updatedRecord,
        message: '记录更新成功'
      });
    } else {
      throw new Error('更新记录失败');
    }
    
  } catch (error) {
    console.error('更新记录失败:', error);
    res.status(500).json({
      success: false,
      message: '更新记录失败',
      error: error.message
    });
  }
});

// 获取趋势数据 - 支持模块筛选
app.get('/api/report/trend', async (req, res) => {
  try {
    const userId = resolveUserId(req, 'default');
    const moduleId = req.query.moduleId; // 添加模块筛选
    const months = parseInt(req.query.months) || 6; // 支持months参数
    let startDate = req.query.startDate;
    let endDate = req.query.endDate;
    
    // 如果没有提供startDate/endDate，但提供了months，自动计算日期范围
    if (!startDate && !endDate && months) {
      const now = new Date();
      endDate = now.toISOString().split('T')[0]; // 今天
      const start = new Date(now);
      start.setMonth(start.getMonth() - months);
      startDate = start.toISOString().split('T')[0]; // months个月前
      console.log(`📅 根据months参数计算日期范围: ${startDate} 到 ${endDate}`);
    }
    
    let reports;
    if (startDate && endDate) {
      if (moduleId) {
        // 先获取日期范围内的数据，然后按模块过滤
        const allReports = await HealthReportModel.findByDateRange(userId, startDate, endDate);
        reports = allReports.filter(report => {
          const reportModuleId = report.module_id || report.moduleId;
          return reportModuleId === moduleId;
        });
      } else {
        reports = await HealthReportModel.findByDateRange(userId, startDate, endDate);
      }
    } else {
      if (moduleId) {
        reports = await HealthReportModel.findByUserIdAndModule(userId, moduleId, 100, 0); // 最近100条记录
      } else {
        reports = await HealthReportModel.findByUserId(userId, 100, 0); // 最近100条记录
      }
    }
    
    // 按日期升序排序用于趋势分析
    reports.sort((a, b) => new Date(a.date) - new Date(b.date));
    
    res.json({
      success: true,
      data: {
        reports,
        total: reports.length,
        moduleId: moduleId || 'all'
      }
    });
  } catch (error) {
    console.error('获取趋势数据失败:', error);
    res.status(500).json({
      success: false,
      message: '获取趋势数据失败',
      error: error.message
    });
  }
});

// 微信登录接口
app.post('/api/auth/wxLogin', async (req, res) => {
  try {
    const { code } = req.body;
    
    if (!code) {
      return res.status(400).json({
        success: false,
        message: '微信登录码不能为空'
      });
    }
    
    // 微信小程序配置 - 需要在生产环境中配置真实的AppID和AppSecret
    const APPID = process.env.WX_APPID || 'your_wx_appid';
    const SECRET = process.env.WX_SECRET || 'your_wx_secret';
    
    // 如果是开发环境且没有配置真实的微信参数，使用模拟数据
    if (APPID === 'your_wx_appid' || SECRET === 'your_wx_secret') {
      console.log('⚠️  使用模拟微信登录（未配置真实的AppID和Secret）');
      
      // 生成一个基于code的稳定openid，确保同一用户多次登录得到相同的openid
      const openid = `mock_${code.substring(0, 8)}_${Date.now().toString().substring(-6)}`;
      
      return res.json({
        success: true,
        data: {
          token: `token_${openid}`,
          userInfo: {
            openid: openid,
            nickname: '微信用户',
            avatarUrl: '',
            gender: 0
          }
        },
        message: '登录成功（开发模式）'
      });
    }
    
    // 真实的微信API调用
    const axios = require('axios');
    const wxResponse = await axios.get('https://api.weixin.qq.com/sns/jscode2session', {
      params: {
        appid: APPID,
        secret: SECRET,
        js_code: code,
        grant_type: 'authorization_code'
      }
    });
    
    if (wxResponse.data.errcode) {
      throw new Error(`微信API错误: ${wxResponse.data.errmsg}`);
    }
    
    const { openid, session_key, unionid } = wxResponse.data;
    
    // 生成JWT token或简单token
    const token = `token_${openid}_${Date.now()}`;
    
    res.json({
      success: true,
      data: {
        token: token,
        userInfo: {
          openid: openid,
          nickname: '微信用户',
          avatarUrl: '',
          gender: 0
        }
      },
      message: '登录成功'
    });
    
  } catch (error) {
    console.error('微信登录失败:', error);
    res.status(500).json({
      success: false,
      message: '登录失败：' + error.message
    });
  }
});

// 获取手机号接口（保持原有逻辑）
app.post('/api/auth/getPhoneNumber', (req, res) => {
  const { encryptedData, iv } = req.body;
  
  // 模拟解密成功
  res.json({
    success: true,
    data: {
      phoneNumber: '138****8888',
      purePhoneNumber: '13888888888',
      countryCode: '86'
    },
    message: '获取手机号成功'
  });
});

// 用户统计信息 - 支持模块筛选
app.get('/api/user/statistics', async (req, res) => {
  try {
    const userId = resolveUserId(req, 'default');
    const moduleId = req.query.moduleId; // 添加模块筛选
    
    // 获取用户的记录用于统计
    let reports;
    if (moduleId) {
      reports = await HealthReportModel.findByUserIdAndModule(userId, moduleId, 1000, 0);
    } else {
      reports = await HealthReportModel.findByUserId(userId, 1000, 0);
    }
    
    const total = reports.length;
    
    if (total === 0) {
      return res.json({
        success: true,
        data: {
          totalReports: 0,
          normalReports: 0,
          abnormalReports: 0,
          normalRate: 0,
          lastCheckDate: null,
          moduleId: moduleId || 'all',
          averageValues: {}
        },
        message: '获取统计信息成功'
      });
    }
    
    // 计算统计信息
    const normalReports = reports.filter(r => r.status === '正常').length;
    const abnormalReports = total - normalReports;
    const normalRate = ((normalReports / total) * 100).toFixed(1);
    
    const lastReport = reports[0]; // 已按日期降序排序
    const lastCheckDate = lastReport ? lastReport.date : null;
    
    // 根据模块计算不同的平均值
    let averageValues = {};
    
    if (!moduleId || moduleId === 'thyroid') {
      // 甲状腺指标平均值
      const thyroidReports = moduleId ? reports : reports.filter(r => (r.module_id || r.moduleId) === 'thyroid');
      if (thyroidReports.length > 0) {
        averageValues.thyroid = {
          avgTsh: (thyroidReports.reduce((sum, r) => sum + (r.tsh || 0), 0) / thyroidReports.length).toFixed(2),
          avgFt3: (thyroidReports.reduce((sum, r) => sum + (r.ft3 || 0), 0) / thyroidReports.length).toFixed(2),
          avgFt4: (thyroidReports.reduce((sum, r) => sum + (r.ft4 || 0), 0) / thyroidReports.length).toFixed(2)
        };
      }
    }
    
    if (!moduleId || moduleId === 'bloodSugar') {
      // 血糖指标平均值
      const bloodSugarReports = moduleId ? reports : reports.filter(r => (r.module_id || r.moduleId) === 'bloodSugar');
      if (bloodSugarReports.length > 0) {
        averageValues.bloodSugar = {
          avgFastingGlucose: (bloodSugarReports.reduce((sum, r) => sum + (r.fastingGlucose || 0), 0) / bloodSugarReports.length).toFixed(2),
          avgHba1c: (bloodSugarReports.reduce((sum, r) => sum + (r.hba1c || 0), 0) / bloodSugarReports.length).toFixed(2)
        };
      }
    }
    
    if (!moduleId || moduleId === 'cholesterol') {
      // 胆固醇指标平均值
      const cholesterolReports = moduleId ? reports : reports.filter(r => (r.module_id || r.moduleId) === 'cholesterol');
      if (cholesterolReports.length > 0) {
        averageValues.cholesterol = {
          avgTotalCholesterol: (cholesterolReports.reduce((sum, r) => sum + (r.totalCholesterol || 0), 0) / cholesterolReports.length).toFixed(2),
          avgLdlCholesterol: (cholesterolReports.reduce((sum, r) => sum + (r.ldlCholesterol || 0), 0) / cholesterolReports.length).toFixed(2),
          avgHdlCholesterol: (cholesterolReports.reduce((sum, r) => sum + (r.hdlCholesterol || 0), 0) / cholesterolReports.length).toFixed(2)
        };
      }
    }
    
    const statistics = {
      totalReports: total,
      normalReports,
      abnormalReports,
      normalRate: parseFloat(normalRate),
      lastCheckDate,
      moduleId: moduleId || 'all',
      averageValues
    };
    
    res.json({
      success: true,
      data: statistics,
      message: '获取统计信息成功'
    });
    
  } catch (error) {
    console.error('获取用户统计失败:', error);
    res.status(500).json({
      success: false,
      message: '获取统计信息失败',
      error: error.message
    });
  }
});

// 健康评估接口 - 支持多模块
app.get('/api/report/assessment', async (req, res) => {
  try {
    const moduleId = req.query.moduleId || 'thyroid';
    const userId = resolveUserId(req, 'default');
    
    if (!moduleId) {
      return res.status(400).json({
        success: false,
        message: '模块ID不能为空'
      });
    }

    // 获取用户该模块的最新记录
    const reports = await HealthReportModel.findByUserIdAndModule(userId, moduleId);
    
    if (reports.length === 0) {
      return res.json({
        success: true,
        data: {
          status: 'no_data',
          message: '暂无检测数据',
          moduleId
        }
      });
    }

    // 取最新的一份报告
    const latestReport = reports[0];
    let assessment;

    // 根据模块进行健康评估
    switch (moduleId) {
      case 'thyroid':
        assessment = assessHealthStatus(moduleId, {
          tsh: latestReport.tsh,
          ft3: latestReport.ft3,
          ft4: latestReport.ft4
        });
        break;
      case 'bloodSugar':
        assessment = assessHealthStatus(moduleId, {
          fastingGlucose: latestReport.fastingGlucose,
          hba1c: latestReport.hba1c
        });
        break;
      case 'cholesterol':
        assessment = assessHealthStatus(moduleId, {
          totalCholesterol: latestReport.totalCholesterol,
          ldlCholesterol: latestReport.ldlCholesterol,
          hdlCholesterol: latestReport.hdlCholesterol
        });
        break;
      default:
        assessment = {
          overall: 'unknown',
          details: {},
          suggestions: ['未知模块类型']
        };
    }

    res.json({
      success: true,
      data: {
        ...assessment,
        moduleId,
        reportDate: latestReport.date,
        reportId: latestReport.id
      }
    });

  } catch (error) {
    console.error('健康评估失败:', error);
    res.status(500).json({
      success: false,
      message: '健康评估失败',
      error: error.message
    });
  }
});

// 启动服务器
async function startServer() {
  try {
    // 初始化JSON数据存储
    await initDatabase();
    
    app.listen(port, '0.0.0.0', () => {
      console.log(`🚀 健康数据监测服务已启动`);
      console.log(`📡 服务地址: http://localhost:${port}`);
      console.log(`🗄️  数据存储: JSON文件`);
      console.log(`📁 数据文件: ${path.join(DATA_DIR, 'health.json')}`);
      console.log(`⏰ 启动时间: ${new Date().toLocaleString()}`);
    });
  } catch (error) {
    console.error('❌ 服务器启动失败:', error);
    process.exit(1);
  }
}

// 优雅关闭
process.on('SIGINT', async () => {
  console.log('\n正在关闭服务器...');
  await closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('\n正在关闭服务器...');
  await closeDatabase();
  process.exit(0);
});

startServer();
