#!/bin/bash

# 健康数据批量导入脚本
# 使用方法: ./import_data.sh <CSV文件路径>

echo "🏥 健康数据批量导入工具"
echo "================================"

# 检查参数
if [ $# -eq 0 ]; then
    echo "❌ 请提供CSV文件路径"
    echo "📋 使用方法: ./import_data.sh <CSV文件路径>"
    echo "📋 示例: ./import_data.sh ./data/health_data.csv"
    exit 1
fi

CSV_FILE=$1

# 检查文件是否存在
if [ ! -f "$CSV_FILE" ]; then
    echo "❌ 文件不存在: $CSV_FILE"
    exit 1
fi

echo "📁 CSV文件: $CSV_FILE"
echo "⏰ 开始时间: $(date)"
echo ""

# 进入脚本目录
cd /opt/health-monitoring/server

# 安装依赖（如果需要）
if [ ! -d "node_modules" ]; then
    echo "📦 安装依赖..."
    npm install
fi

# 执行导入
echo "🚀 开始导入数据..."
node scripts/import_health_data.js "$CSV_FILE"

IMPORT_RESULT=$?

echo ""
echo "⏰ 完成时间: $(date)"

if [ $IMPORT_RESULT -eq 0 ]; then
    echo "🎉 数据导入完成!"
    
    # 重启API服务（可选）
    if command -v pm2 &> /dev/null; then
        echo "🔄 重启API服务..."
        pm2 restart health-api
    fi
else
    echo "❌ 数据导入失败!"
    exit 1
fi
