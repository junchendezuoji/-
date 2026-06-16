#!/bin/bash
# SSL/TLS连接测试脚本

echo "=== 测试SSL/TLS连接 ==="
echo ""

echo "1. 测试TLS 1.2连接："
curl -v --tlsv1.2 --tls-max 1.2 https://healthytomato.top 2>&1 | grep -E "SSL|TLS|error|reset"
echo ""

echo "2. 测试TLS 1.3连接："
curl -v --tlsv1.3 https://healthytomato.top 2>&1 | grep -E "SSL|TLS|error|reset"
echo ""

echo "3. 查看OpenSSL版本："
openssl version
echo ""

echo "4. 测试SSL握手："
echo | openssl s_client -connect healthytomato.top:443 -tls1_2 2>&1 | grep -E "Protocol|Cipher|Verify return code"
echo ""

echo "5. 在线SSL测试："
echo "请访问: https://myssl.com/healthytomato.top"
echo "或访问: https://www.ssllabs.com/ssltest/analyze.html?d=healthytomato.top"
