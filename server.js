const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 静态文件服务
app.use(express.static('.'));

// 数据存储文件
const DATA_FILE = 'data/answers.json';
const BACKUP_FILE = 'data/backup.json';

// 确保数据目录存在
if (!fs.existsSync('data')) {
    fs.mkdirSync('data', { recursive: true });
}

// 初始化数据文件
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([], null, 2));
}

// 保存答案的API
app.post('/api/answers', (req, res) => {
    try {
        const newAnswer = req.body;
        newAnswer.id = Date.now(); // 添加唯一ID
        
        // 读取现有数据
        const existingData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        
        // 添加新答案
        existingData.push(newAnswer);
        
        // 保存回文件
        fs.writeFileSync(DATA_FILE, JSON.stringify(existingData, null, 2));
        
        res.json({ 
            success: true, 
            message: '答案保存成功',
            id: newAnswer.id
        });
    } catch (error) {
        console.error('保存答案时出错:', error);
        res.status(500).json({ 
            success: false, 
            error: '保存失败: ' + error.message 
        });
    }
});

// 获取所有答案的API（用于管理）
app.get('/api/answers', (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        res.json({ success: true, data: data });
    } catch (error) {
        console.error('读取数据时出错:', error);
        res.status(500).json({ 
            success: false, 
            error: '读取失败: ' + error.message 
        });
    }
});

// 获取统计数据
app.get('/api/stats', (req, res) => {
    try {
        const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        
        // 计算统计数据
        const stats = {
            totalSubmissions: data.length,
            questionStats: {
                question1: { average: 0, min: 0, max: 0 },
                question2: { average: 0, min: 0, max: 0 },
                question3: { average: 0, min: 0, max: 0 }
            },
            dateRange: { start: null, end: null }
        };
        
        if (data.length > 0) {
            // 数值问题的统计
            ['question1', 'question2', 'question3'].forEach(q => {
                const values = data
                    .map(item => parseInt(item[q]))
                    .filter(val => !isNaN(val));
                
                if (values.length > 0) {
                    stats.questionStats[q].average = values.reduce((a, b) => a + b, 0) / values.length;
                    stats.questionStats[q].min = Math.min(...values);
                    stats.questionStats[q].max = Math.max(...values);
                }
            });
            
            // 日期范围
            const dates = data.map(item => new Date(item.submittedAt));
            stats.dateRange.start = new Date(Math.min(...dates)).toISOString().split('T')[0];
            stats.dateRange.end = new Date(Math.max(...dates)).toISOString().split('T')[0];
        }
        
        res.json({ success: true, stats });
    } catch (error) {
        console.error('计算统计数据时出错:', error);
        res.status(500).json({ 
            success: false, 
            error: '统计失败: ' + error.message 
        });
    }
});

// 管理界面
app.get('/admin', (req, res) => {
    const html = `
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>答题数据管理 - 井字棋博弈树构建</title>
            <style>
                body {
                    font-family: "Segoe UI", Tahoma, Geneva, Verdana, sans-serif;
                    margin: 0;
                    padding: 20px;
                    background-color: #f5f5f5;
                    color: #333;
                }
                .container {
                    max-width: 1400px;
                    margin: 0 auto;
                }
                h1 {
                    text-align: center;
                    color: #2c3e50;
                    margin-bottom: 30px;
                }
                .stats-container {
                    display: grid;
                    grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                    gap: 20px;
                    margin-bottom: 30px;
                }
                .stat-card {
                    background: white;
                    padding: 20px;
                    border-radius: 10px;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                    text-align: center;
                }
                .stat-number {
                    font-size: 2em;
                    font-weight: bold;
                    color: #3498db;
                }
                .stat-label {
                    font-size: 0.9em;
                    color: #7f8c8d;
                    margin-top: 5px;
                }
                .controls {
                    text-align: center;
                    margin-bottom: 20px;
                }
                button {
                    background: #3498db;
                    color: white;
                    border: none;
                    padding: 10px 20px;
                    border-radius: 5px;
                    cursor: pointer;
                    margin: 0 10px;
                    font-size: 1em;
                }
                button:hover {
                    background: #2980b9;
                }
                table {
                    width: 100%;
                    border-collapse: collapse;
                    background: white;
                    border-radius: 10px;
                    overflow: hidden;
                    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
                }
                th, td {
                    padding: 12px;
                    text-align: left;
                    border-bottom: 1px solid #eee;
                }
                th {
                    background: #34495e;
                    color: white;
                }
                tr:hover {
                    background: #f8f9fa;
                }
                .loading {
                    text-align: center;
                    padding: 20px;
                    font-style: italic;
                    color: #7f8c8d;
                }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>📊 答题数据管理</h1>
                
                <div class="controls">
                    <button onclick="refreshData()">🔄 刷新数据</button>
                    <button onclick="exportData()">📥 导出数据</button>
                </div>
                
                <div class="stats-container" id="stats">
                    <div class="stat-card">
                        <div class="stat-number">0</div>
                        <div class="stat-label">总提交数</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">0</div>
                        <div class="stat-label">问题1平均答案</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">0</div>
                        <div class="stat-label">问题2平均答案</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-number">0</div>
                        <div class="stat-label">问题3平均答案</div>
                    </div>
                </div>
                
                <h2>📝 详细答案</h2>
                <table id="answersTable">
                    <thead>
                        <tr>
                            <th>提交时间</th>
                            <th>Q1 (O胜)</th>
                            <th>Q2 (X胜)</th>
                            <th>Q3 (平局)</th>
                            <th>Q4 (结局)</th>
                            <th>Q5 (是否改变)</th>
                            <th>Q6 (AI设计)</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr><td colspan="7" class="loading">加载中...</td></tr>
                    </tbody>
                </table>
            </div>
            
            <script>
                async function loadData() {
                    try {
                        // 获取统计数据
                        const statsResponse = await fetch('/api/stats');
                        const statsResult = await statsResponse.json();
                        
                        if (statsResult.success) {
                            displayStats(statsResult.stats);
                        }
                        
                        // 获取详细答案
                        const answersResponse = await fetch('/api/answers');
                        const answersResult = await answersResponse.json();
                        
                        if (answersResult.success) {
                            displayAnswers(answersResult.data);
                        }
                    } catch (error) {
                        console.error('加载数据失败:', error);
                        document.getElementById('answersTable').innerHTML = '<tbody><tr><td colspan="7" class="loading">加载失败: ' + error.message + '</td></tr></tbody>';
                    }
                }
                
                function displayStats(stats) {
                    document.querySelectorAll('#stats .stat-number')[0].textContent = stats.totalSubmissions;
                    document.querySelectorAll('#stats .stat-number')[1].textContent = stats.questionStats.question1?.average?.toFixed(1) || 0;
                    document.querySelectorAll('#stats .stat-number')[2].textContent = stats.questionStats.question2?.average?.toFixed(1) || 0;
                    document.querySelectorAll('#stats .stat-number')[3].textContent = stats.questionStats.question3?.average?.toFixed(1) || 0;
                }
                
                function displayAnswers(answers) {
                    const tbody = document.querySelector('#answersTable tbody');
                    if (answers.length === 0) {
                        tbody.innerHTML = '<tr><td colspan="7" class="loading">暂无数据</td></tr>';
                        return;
                    }
                    
                    tbody.innerHTML = answers.map(answer => {
                        return '<tr>' +
                            '<td>' + new Date(answer.submittedAt).toLocaleString() + '</td>' +
                            '<td>' + answer.question1 + '</td>' +
                            '<td>' + answer.question2 + '</td>' +
                            '<td>' + answer.question3 + '</td>' +
                            '<td>' + answer.question4 + '</td>' +
                            '<td>' + answer.question5 + '</td>' +
                            '<td>' + (answer.question6 ? answer.question6.substring(0, 50) + '...' : '') + '</td>' +
                            '</tr>';
                    }).join('');
                }
                
                function exportData() {
                    window.open('/api/answers');
                }
                
                function refreshData() {
                    loadData();
                }
                
                // 页面加载时获取数据
                loadData();
            </script>
        </body>
        </html>
    `;
    res.send(html);
});

// 启动服务器
app.listen(PORT, () => {
    console.log('博弈树答题服务器运行在端口 ' + PORT);
    console.log('访问地址: http://localhost:' + PORT);
    console.log('管理界面: http://localhost:' + PORT + '/admin');
});

module.exports = app;