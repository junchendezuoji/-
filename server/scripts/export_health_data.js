const fs = require('fs');
const path = require('path');
const { DATA_FILE } = require('../config/database');

// 读取健康数据
async function readHealthData() {
  try {
    const data = await fs.promises.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  } catch (error) {
    console.error('读取数据失败:', error);
    return [];
  }
}

// 转换为CSV格式
function convertToCSV(data) {
  if (data.length === 0) return '';
  
  // CSV头部
  const headers = [
    '用户ID', '模块类型', '检测日期', '医院名称', '备注', '状态',
    // 甲状腺指标
    'TSH', 'FT3', 'FT4', 'T3', 'T4', 'TGAb', 'TPOAb', 'TRAb', 'TG', 
    'AST', 'WBC', 'TSL', 'PTU', 'AFP',
    // 血糖指标
    '空腹血糖', '餐后血糖', '糖化血红蛋白', '胰岛素', 'C肽',
    // 胆固醇指标
    '总胆固醇', 'LDL胆固醇', 'HDL胆固醇', '甘油三酯', '载脂蛋白A1', '载脂蛋白B',
    // 时间戳
    '创建时间', '更新时间'
  ];
  
  // 构建CSV内容
  let csvContent = headers.join(',') + '\n';
  
  data.forEach(record => {
    const row = [
      record.user_id || '',
      record.module_id || '',
      record.date || '',
      record.hospital || '',
      record.note || '',
      record.status || '',
      // 甲状腺指标
      record.tsh || '',
      record.ft3 || '',
      record.ft4 || '',
      record.t3 || '',
      record.t4 || '',
      record.tgab || '',
      record.tpoab || '',
      record.trab || '',
      record.tg || '',
      record.ast || '',
      record.wbc || '',
      record.tsl || '',
      record.ptu || '',
      record.afp || '',
      // 血糖指标
      record.fastingGlucose || '',
      record.postprandialGlucose || '',
      record.hba1c || '',
      record.insulinLevel || '',
      record.cPeptide || '',
      // 胆固醇指标
      record.totalCholesterol || '',
      record.ldlCholesterol || '',
      record.hdlCholesterol || '',
      record.triglycerides || '',
      record.apoA1 || '',
      record.apoB || '',
      // 时间戳
      record.created_at || '',
      record.updated_at || ''
    ];
    
    // 处理包含逗号的字段
    const escapedRow = row.map(field => {
      if (typeof field === 'string' && field.includes(',')) {
        return `"${field}"`;
      }
      return field;
    });
    
    csvContent += escapedRow.join(',') + '\n';
  });
  
  return csvContent;
}

// 导出数据到CSV
async function exportHealthData(outputPath) {
  try {
    console.log('📖 读取健康数据...');
    const data = await readHealthData();
    
    if (data.length === 0) {
      console.log('⚠️  没有找到数据');
      return;
    }
    
    console.log(`📊 找到 ${data.length} 条记录`);
    
    console.log('🔄 转换为CSV格式...');
    const csvContent = convertToCSV(data);
    
    console.log('💾 保存CSV文件...');
    await fs.promises.writeFile(outputPath, csvContent, 'utf8');
    
    console.log(`✅ 数据导出成功: ${outputPath}`);
    console.log(`📁 文件大小: ${(csvContent.length / 1024).toFixed(2)} KB`);
    
  } catch (error) {
    console.error('❌ 导出失败:', error);
    throw error;
  }
}

// 命令行执行
async function main() {
  const outputFile = process.argv[2] || './data/exported_health_data.csv';
  
  console.log('📤 健康数据导出工具');
  console.log('==================');
  console.log(`📁 输出文件: ${outputFile}`);
  console.log('');
  
  try {
    await exportHealthData(outputFile);
  } catch (error) {
    console.error('导出失败:', error);
    process.exit(1);
  }
}

// 如果直接运行此脚本
if (require.main === module) {
  main();
}

module.exports = {
  exportHealthData,
  convertToCSV
};
