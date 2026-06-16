const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const { v4: uuidv4 } = require('uuid');

// 导入健康报告模型
const HealthReportModel = require('../models/healthReport');

// 模块映射
const MODULE_MAPPING = {
  'thyroid': '甲状腺',
  'bloodSugar': '血糖',
  'cholesterol': '胆固醇'
};

// 状态评估函数（简化版）
function assessHealthStatus(moduleId, data) {
  const status = {
    overall: '正常',
    details: {},
    suggestions: ['定期复查']
  };
  
  // 简单的状态判断逻辑
  if (moduleId === 'thyroid') {
    if (data.tsh && (data.tsh < 0.4 || data.tsh > 4.0)) {
      status.overall = '异常';
      status.suggestions = ['建议咨询内分泌科医生'];
    }
  } else if (moduleId === 'bloodSugar') {
    if (data.fastingGlucose && data.fastingGlucose > 6.1) {
      status.overall = '异常';
      status.suggestions = ['血糖偏高，建议控制饮食'];
    }
  } else if (moduleId === 'cholesterol') {
    if (data.totalCholesterol && data.totalCholesterol > 5.2) {
      status.overall = '异常';
      status.suggestions = ['胆固醇偏高，建议低脂饮食'];
    }
  }
  
  return status;
}

// 数据清洗和转换函数
function cleanAndConvertData(row) {
  const cleanedData = {};
  
  // 遍历所有字段，清理数据
  Object.keys(row).forEach(key => {
    const value = row[key];
    
    // 跳过空值
    if (!value || value.trim() === '') {
      return;
    }
    
    // 数值字段转换
    const numericFields = [
      'tsh', 'ft3', 'ft4', 't3', 't4', 'tgab', 'tpoab', 'trab', 'tg',
      '空腹血糖', 'hba1c', '餐后2h血糖', '胰岛素', 'c肽', '果糖胺',
      '总胆固醇', 'ldl胆固醇', 'hdl胆固醇', '甘油三酯', '载脂蛋白', 'apoa1', 'apob', 'lp(a)'
    ];
    
    if (numericFields.includes(key)) {
      const numValue = parseFloat(value.trim());
      if (!isNaN(numValue)) {
        cleanedData[key] = numValue;
      }
    } else {
      cleanedData[key] = value.trim();
    }
  });
  
  return cleanedData;
}

// 将CSV行数据转换为API格式
function convertRowToApiFormat(row) {
  const cleanedRow = cleanAndConvertData(row);
  
  const baseData = {
    userId: cleanedRow['用户ID'] || 'imported_user',
    moduleId: cleanedRow['模块类型'] || 'thyroid',
    moduleName: MODULE_MAPPING[cleanedRow['模块类型']] || '甲状腺',
    date: cleanedRow['检测日期'] || new Date().toISOString().split('T')[0],
    hospital: cleanedRow['医院名称'] || '',
    note: cleanedRow['备注'] || '',
    symptoms: null,
    medication: '',
    dosage: ''
  };
  
  // 根据模块类型添加相应的指标数据
  const moduleId = baseData.moduleId;
  
  if (moduleId === 'thyroid') {
    // 甲状腺指标
    const indicators = {
      tsh: cleanedRow['tsh'],
      ft3: cleanedRow['ft3'],
      ft4: cleanedRow['ft4'],
      t3: cleanedRow['t3'],
      t4: cleanedRow['t4'],
      tgab: cleanedRow['tgab'],
      tpoab: cleanedRow['tpoab'],
      trab: cleanedRow['trab'],
      tg: cleanedRow['tg']
    };
    
    // 只保留有值的指标
    Object.keys(indicators).forEach(key => {
      if (indicators[key] !== undefined) {
        baseData[key] = indicators[key];
      }
    });
    
  } else if (moduleId === 'bloodSugar') {
    // 血糖指标
    const indicators = {
      fastingGlucose: cleanedRow['空腹血糖'],
      hba1c: cleanedRow['hba1c'],
      postprandialGlucose: cleanedRow['餐后2h血糖'],
      insulinLevel: cleanedRow['胰岛素'],
      cPeptide: cleanedRow['c肽'],
      fructosamine: cleanedRow['果糖胺']
    };
    
    Object.keys(indicators).forEach(key => {
      if (indicators[key] !== undefined) {
        baseData[key] = indicators[key];
      }
    });
    
  } else if (moduleId === 'cholesterol') {
    // 胆固醇指标
    const indicators = {
      totalCholesterol: cleanedRow['总胆固醇'],
      ldlCholesterol: cleanedRow['ldl胆固醇'],
      hdlCholesterol: cleanedRow['hdl胆固醇'],
      triglycerides: cleanedRow['甘油三酯'],
      apoprotein: cleanedRow['载脂蛋白'],
      apoA1: cleanedRow['apoa1'],
      apoB: cleanedRow['apob'],
      lipoproteinA: cleanedRow['lp(a)']
    };
    
    Object.keys(indicators).forEach(key => {
      if (indicators[key] !== undefined) {
        baseData[key] = indicators[key];
      }
    });
  }
  
  // 添加状态评估
  baseData.assessment = assessHealthStatus(moduleId, baseData);
  baseData.status = baseData.assessment.overall;
  
  return baseData;
}

// 主导入函数
async function importHealthData(csvFilePath) {
  return new Promise((resolve, reject) => {
    const results = [];
    const errors = [];
    const rows = [];
    let rowCount = 0;
    
    console.log('📁 开始读取CSV文件:', csvFilePath);
    
    // 先收集所有行
    fs.createReadStream(csvFilePath)
      .pipe(csv())
      .on('data', (row) => {
        rowCount++;
        rows.push({ row, index: rowCount });
      })
      .on('end', async () => {
        console.log(`📊 读取完成，共${rowCount}行数据，开始处理...`);
        
        let successCount = 0;
        
        // 同步处理每一行
        for (const { row, index } of rows) {
          try {
            // 跳过空行
            if (!row['用户ID'] || !row['模块类型']) {
              console.log(`⚠️  跳过第${index}行: 缺少必要字段`);
              continue;
            }
            
            // 转换数据格式
            const apiData = convertRowToApiFormat(row);
            
            // 保存到数据库
            const result = await HealthReportModel.create(apiData);
            
            results.push(result);
            successCount++;
            
            console.log(`✅ 第${index}行导入成功: 用户${apiData.userId}, 模块${apiData.moduleName}, 日期${apiData.date}`);
            
          } catch (error) {
            const errorMsg = `第${index}行导入失败: ${error.message}`;
            errors.push(errorMsg);
            console.error(`❌ ${errorMsg}`);
          }
        }
        
        console.log('\n📊 导入完成统计:');
        console.log(`- 总行数: ${rowCount}`);
        console.log(`- 成功导入: ${successCount}`);
        console.log(`- 失败记录: ${errors.length}`);
        
        if (errors.length > 0) {
          console.log('\n❌ 错误详情:');
          errors.forEach(error => console.log(`  ${error}`));
        }
        
        resolve({
          total: rowCount,
          success: successCount,
          errors: errors,
          results: results
        });
      })
      .on('error', (error) => {
        console.error('❌ CSV文件读取失败:', error);
        reject(error);
      });
  });
}

// 命令行执行
async function main() {
  try {
    // 获取命令行参数
    const csvFile = process.argv[2];
    
    if (!csvFile) {
      console.log('📋 使用方法: node import_health_data.js <CSV文件路径>');
      console.log('📋 示例: node import_health_data.js ./data/health_data.csv');
      process.exit(1);
    }
    
    // 检查文件是否存在
    if (!fs.existsSync(csvFile)) {
      console.error('❌ 文件不存在:', csvFile);
      process.exit(1);
    }
    
    console.log('🚀 开始批量导入健康数据...\n');
    
    // 执行导入
    const result = await importHealthData(csvFile);
    
    console.log('\n🎉 批量导入完成!');
    console.log(`📈 成功率: ${((result.success / result.total) * 100).toFixed(2)}%`);
    
  } catch (error) {
    console.error('❌ 导入过程中发生错误:', error);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  main();
}

module.exports = {
  importHealthData,
  convertRowToApiFormat
};
