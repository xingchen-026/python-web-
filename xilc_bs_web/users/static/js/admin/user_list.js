// 用户列表页面JavaScript代码

// 存储当前选择的毕业状态，默认为全部
let currentGraduationStatus = 'all';

// 获取CSRF令牌
function getCookie(name) {
    let cookieValue = null;
    if (document.cookie && document.cookie !== '') {
        const cookies = document.cookie.split(';');
        for (let i = 0; i < cookies.length; i++) {
            const cookie = cookies[i].trim();
            // 查找包含name=的cookie
            if (cookie.substring(0, name.length + 1) === (name + '=')) {
                cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                break;
            }
        }
    }
    return cookieValue;
}

// 显示加载状态
function showLoading() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('result-container').style.display = 'none';
}

// 隐藏加载状态
function hideLoading() {
    document.getElementById('loading').style.display = 'none';
    document.getElementById('result-container').style.display = 'block';
}

// 加载专业列表
function loadMajors(userType) {
    // 显示加载状态
    showLoading();
    
    // 获取CSRF令牌
    const csrftoken = getCookie('csrftoken');
    
    // 创建AJAX请求
    const xhr = new XMLHttpRequest();
    xhr.open('POST', window.location.pathname, true);
    xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    xhr.setRequestHeader('X-CSRFToken', csrftoken);
    
    xhr.onload = function() {
        hideLoading();
        
        if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            if (result.success) {
                // 更新专业下拉选择器
                updateMajorSelect(result.majors);
            } else {
                alert('获取专业列表失败：' + result.message);
            }
        } else {
            alert('请求失败，请重试');
        }
    };
    
    xhr.onerror = function() {
        hideLoading();
        alert('网络错误，请重试');
    };
    
    // 发送请求
    xhr.send('user_type=' + userType);
}

// 更新专业下拉选择器
function updateMajorSelect(majors) {
    const select = document.getElementById('major');
    
    // 清空现有选项，保留"全部专业"选项
    select.innerHTML = '<option value="">全部专业</option>';
    
    // 添加新的专业选项
    majors.forEach(function(major) {
        if (major) { // 排除空值
            const option = document.createElement('option');
            option.value = major;
            option.textContent = major;
            select.appendChild(option);
        }
    });
}

// 查询用户
function searchUsers() {
    // 获取查询参数
    const userType = document.getElementById('user_type').value;
    const major = document.getElementById('major').value;
    
    // 显示加载状态
    showLoading();
    
    // 获取CSRF令牌
    const csrftoken = getCookie('csrftoken');
    
    // 构建请求参数
    let params = 'user_type=' + userType + '&major=' + major;
    
    // 添加毕业状态参数（仅学生类型时）
    if (userType === 'student') {
        let isGraduated = '';
        if (currentGraduationStatus === 'graduated') {
            isGraduated = 'true';
        } else if (currentGraduationStatus === 'not_graduated') {
            isGraduated = 'false';
        }
        params += '&is_graduated=' + isGraduated;
    }
    
    // 创建AJAX请求
    const xhr = new XMLHttpRequest();
    xhr.open('POST', window.location.pathname, true);
    xhr.setRequestHeader('Content-Type', 'application/x-www-form-urlencoded');
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    xhr.setRequestHeader('X-CSRFToken', csrftoken);
    
    xhr.onload = function() {
        hideLoading();
        
        if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            if (result.success) {
                // 显示查询结果
                displayResults(result.users, userType);
            } else {
                alert('查询失败：' + result.message);
            }
        } else {
            alert('请求失败，请重试');
        }
    };
    
    xhr.onerror = function() {
        hideLoading();
        alert('网络错误，请重试');
    };
    
    // 发送请求
    xhr.send(params);
}

// 显示查询结果
function displayResults(users, userType) {
    const resultList = document.getElementById('result-list');
    
    if (users.length === 0) {
        resultList.innerHTML = '<p class="no-results">没有找到符合条件的用户</p>';
        return;
    }
    
    // 创建结果表格
    let tableHTML = `
        <table class="result-table">
            <thead>
                <tr>
                    <th>${userType === 'teacher' ? '教师ID' : '学生ID'}</th>
                    <th>用户名</th>
                    <th>邮箱</th>
                    <th>手机号</th>
                    <th>专业</th>
                    ${userType === 'teacher' ? '<th>职称</th>' : ''}
                    ${userType === 'student' ? '<th>是否毕业</th>' : ''}
                </tr>
            </thead>
            <tbody>
    `;
    
    // 添加用户数据行
    users.forEach(function(user) {
        const idField = userType === 'teacher' ? 'teach_id' : 'stud_id';
        const graduationStatus = userType === 'student' ? (user.is_graduated ? '是' : '否') : '';
        tableHTML += `
            <tr>
                <td>${user[idField]}</td>
                <td>${user.user_name}</td>
                <td>${user.email || '-'}</td>
                <td>${user.phone || '-'}</td>
                <td>${user.major || '-'}</td>
                ${userType === 'teacher' ? `<td>${user.title || '-'}</td>` : ''}
                ${userType === 'student' ? `<td>${graduationStatus}</td>` : ''}
            </tr>
        `;
    });
    
    tableHTML += `
            </tbody>
        </table>
    `;
    
    // 添加结果统计
    tableHTML += `<p class="result-count">共找到 ${users.length} 条记录</p>`;
    
    // 更新结果列表
    resultList.innerHTML = tableHTML;
}

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 初始化时获取教师专业列表
    loadMajors('teacher');
    
    // 获取DOM元素
    const userTypeSelect = document.getElementById('user_type');
    const graduationFilter = document.getElementById('graduation-filter');
    const graduationStatusSelect = document.getElementById('graduation_status');
    
    // 监听用户类型选择变化
    userTypeSelect.addEventListener('change', function() {
        const userType = this.value;
        loadMajors(userType);
        
        // 根据用户类型显示或隐藏毕业状态筛选
        if (userType === 'student') {
            graduationFilter.style.display = 'block';
        } else {
            graduationFilter.style.display = 'none';
        }
        // 重置毕业状态选择
        graduationStatusSelect.value = 'all';
        currentGraduationStatus = 'all';
    });
    
    // 监听毕业状态选择变化
    graduationStatusSelect.addEventListener('change', function() {
        currentGraduationStatus = this.value;
        // 如果当前用户类型是学生，触发查询
        if (userTypeSelect.value === 'student') {
            searchUsers();
        }
    });
    
    // 监听表单提交事件
    document.getElementById('user-search-form').addEventListener('submit', function(e) {
        e.preventDefault();
        searchUsers();
    });
    
    // 初始状态：根据当前用户类型显示或隐藏毕业状态筛选
    if (userTypeSelect.value === 'student') {
        graduationFilter.style.display = 'block';
    } else {
        graduationFilter.style.display = 'none';
    }
});