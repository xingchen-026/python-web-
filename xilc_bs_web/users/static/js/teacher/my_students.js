// 学生管理页面JavaScript

// 确保DOM加载完成后执行JavaScript代码
document.addEventListener('DOMContentLoaded', function() {
    // 页面初始化操作
    initializeStudentPage();
});

// 初始化学生管理页面
function initializeStudentPage() {
    // 可以在这里添加页面加载时的初始化逻辑
    // 例如：数据加载、事件监听等
    console.log('学生管理页面初始化完成');
    
    // 为学生卡片添加交互效果（如果需要）
    addStudentCardInteractions();
    // 添加按钮事件监听器
    addButtonEventListeners();
}

// 添加学生卡片交互效果
function addStudentCardInteractions() {
    // 获取所有学生卡片
    const studentCards = document.querySelectorAll('.student-card');
    
    // 为每个卡片添加交互效果，但移除点击事件
    studentCards.forEach(card => {
        // 可以添加其他交互效果，如悬停动画等
        // 移除了卡片点击事件，避免干扰按钮点击
    });
}

// 异步获取学生数据（如果需要）
function fetchStudentsData() {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('GET', '/users/my_students/', true);
        xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
        
        xhr.onload = function() {
            if (xhr.status >= 200 && xhr.status < 300) {
                try {
                    // 注意：当前页面已经是通过GET请求渲染的，所以我们不需要解析JSON
                    // 这里应该直接返回成功，因为页面已经包含了学生数据
                    resolve({ success: true, students: [] });
                } catch (error) {
                    reject(new Error('解析数据失败'));
                }
            } else {
                reject(new Error('请求失败'));
            }
        };
        
        xhr.onerror = function() {
            reject(new Error('网络错误'));
        };
        
        // 发送请求
        xhr.send();
    });
}

// 动态生成学生卡片
function generateStudentCards(students) {
    const container = document.querySelector('.students-grid');
    if (!container) return;
    
    // 清空容器
    container.innerHTML = '';
    
    // 生成卡片
    students.forEach(student => {
        const card = document.createElement('div');
        card.className = 'student-card';
        card.innerHTML = `
            <div class="student-info">
                <h3>课题：${student.tesk_name}</h3>
                <p class="student-name">姓名：${student.student.user_name}</p>
                <p class="student-phone">电话：${student.student.phone}</p>
            </div>
            <div class="student-actions">
                <button class="btn btn-primary agree-btn" data-student-id="${student.student.stud_id}" data-topic-id="${student.tesk.tesk_id}">同意</button>
                <button class="btn btn-secondary reject-btn" data-student-id="${student.student.stud_id}" data-topic-id="${student.tesk.tesk_id}">拒绝</button>
            </div>
        `;
        container.appendChild(card);
    });
    
    // 添加交互效果
    addStudentCardInteractions();
    // 添加按钮事件监听器
    addButtonEventListeners();
}

// 显示空状态
function showEmptyState() {
    const container = document.querySelector('.students-grid');
    if (!container) return;
    
    container.innerHTML = '';
    
    const emptyState = document.createElement('div');
    emptyState.className = 'empty-state';
    emptyState.innerHTML = '<p>暂无学生数据</p>';
    container.appendChild(emptyState);
}

// 添加按钮事件监听器
function addButtonEventListeners() {
    // 获取所有同意按钮
    const agreeBtns = document.querySelectorAll('.agree-btn');
    // 获取所有拒绝按钮
    const rejectBtns = document.querySelectorAll('.reject-btn');
    
    // 为同意按钮添加点击事件
    agreeBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            // 阻止事件冒泡到卡片
            e.stopPropagation();
            const studentId = this.getAttribute('data-student-id');
            const topicId = this.getAttribute('data-topic-id');
            // 显示确认对话框
            if (confirm('确定要同意该学生的请求吗？')) {
                handleStudentRequest(studentId, topicId, 'agree');
            }
        });
    });
    
    // 为拒绝按钮添加点击事件
    rejectBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            // 阻止事件冒泡到卡片
            e.stopPropagation();
            const studentId = this.getAttribute('data-student-id');
            const topicId = this.getAttribute('data-topic-id');
            // 显示确认对话框
            if (confirm('确定要拒绝该学生的请求吗？')) {
                handleStudentRequest(studentId, topicId, 'reject');
            }
        });
    });
}

// 处理学生请求（同意/拒绝）
function handleStudentRequest(studentId, topicId, action) {
    console.log('开始处理请求，学生ID：' + studentId + '，课题ID：' + topicId + '，操作类型：' + action);
    
    // 获取当前点击的按钮和所在的学生卡片
    const button = event.target;
    const studentCard = button.closest('.student-card');
    
    // 创建请求
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/users/assign_student/', true);
    
    // 设置请求头
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    
    xhr.onload = function() {
        console.log('请求成功，状态码：' + xhr.status);
        console.log('响应内容：' + xhr.responseText);
        
        try {
            const response = JSON.parse(xhr.responseText);
            if (response.success && action === 'agree') {
                // 如果是同意操作且成功，动态移除当前卡片中的所有按钮
                if (studentCard) {
                    const studentActions = studentCard.querySelector('.student-actions');
                    if (studentActions) {
                        // 移除操作按钮容器
                        studentActions.remove();
                        console.log('成功移除学生卡片中的按钮');
                    }
                    
                    // 添加一个状态提示
                    const statusDiv = document.createElement('div');
                    statusDiv.className = 'approval-status';
                    statusDiv.style.cssText = `
                        background-color: #e8f5e8;
                        color: #4caf50;
                        padding: 8px 15px;
                        border-radius: 6px;
                        text-align: center;
                        font-weight: 600;
                        margin-top: 15px;
                    `;
                    statusDiv.textContent = '已同意';
                    studentCard.appendChild(statusDiv);
                }
            }
        } catch (error) {
            console.error('解析响应失败：', error);
        }
    };
    
    xhr.onerror = function() {
        console.log('请求失败，网络错误');
    };
    
    // 发送请求
    const params = new URLSearchParams();
    params.append('student_id', studentId);
    params.append('topic_id', topicId);
    params.append('action', action);
    
    // 从cookie获取CSRF令牌并添加到请求头
    const csrftoken = getCookie('csrftoken');
    if (csrftoken) {
        params.append('csrfmiddlewaretoken', csrftoken);
        console.log('添加CSRF令牌：' + csrftoken);
    }
    
    console.log('发送请求，参数：' + params.toString());
    xhr.send(params.toString());
}

// 处理学生数据更新
function handleStudentsUpdate() {
    // 直接重新加载页面，因为页面已经在初始加载时渲染了所有学生数据
    window.location.reload();
}