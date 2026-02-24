// 确保DOM加载完成后执行JavaScript代码
document.addEventListener('DOMContentLoaded', function() {
    // 监听角色选择变化
    document.querySelectorAll('input[name="role"]').forEach(radio => {
        radio.addEventListener('change', function() {
            const role = this.value;
            const idLabel = document.getElementById('id-label');
            const idField = document.getElementById('id-field');
            const titleField = document.getElementById('title-field');
            const excelHeaderInstruction = document.getElementById('excel-header-instruction');
            
            if (role === 'teacher') {
                idLabel.innerHTML = '教师ID <span style="color: #f56c6c;">*</span>';
                idField.name = 'teach_id';
                idField.placeholder = '请输入教师ID';
                titleField.style.display = 'block';
                excelHeaderInstruction.textContent = '教师Excel表头格式应为：ID, 用户名, 邮箱, 手机号, 职称, 专业, 是否为管理员';
            } else {
                idLabel.innerHTML = '学生ID <span style="color: #f56c6c;">*</span>';
                idField.name = 'stud_id';
                idField.placeholder = '请输入学生ID';
                titleField.style.display = 'none';
                excelHeaderInstruction.textContent = '学生Excel表头格式应为：ID, 用户名, 专业';
            }
        });
    });
    
    // 初始化时设置职称字段的显示状态和Excel表头说明
    const initialRole = document.querySelector('input[name="role"]:checked').value;
    const titleField = document.getElementById('title-field');
    const excelHeaderInstruction = document.getElementById('excel-header-instruction');
    titleField.style.display = initialRole === 'teacher' ? 'block' : 'none';
    excelHeaderInstruction.textContent = initialRole === 'teacher' ? '教师Excel表头格式应为：ID, 用户名, 邮箱, 手机号, 职称, 专业, 是否为管理员' : '学生Excel表头格式应为：ID, 用户名, 专业';

    // 监听数据录入方式变化
    document.querySelectorAll('input[name="data_entry_method"]').forEach(radio => {
        radio.addEventListener('change', function() {
            const method = this.value;
            const manualForm = document.getElementById('manual-form');
            const excelForm = document.getElementById('excel-form');
            const requiredFields = manualForm.querySelectorAll('input[required]');
            
            if (method === 'manual') {
                manualForm.style.display = 'block';
                excelForm.style.display = 'none';
                // 重新添加必填属性
                requiredFields.forEach(field => {
                    field.setAttribute('required', 'required');
                });
            } else {
                manualForm.style.display = 'none';
                excelForm.style.display = 'block';
                // 移除必填属性
                requiredFields.forEach(field => {
                    field.removeAttribute('required');
                });
            }
        });
    });

    // 监听文件选择
    document.getElementById('excel-file').addEventListener('change', function() {
        const file = this.files[0];
        const fileName = document.getElementById('file-name');
        
        if (file) {
            fileName.textContent = `已选择文件: ${file.name}`;
        } else {
            fileName.textContent = '';
        }
    });

    // 监听文件选择按钮点击
    document.querySelector('.file-upload button').addEventListener('click', function() {
        document.getElementById('excel-file').click();
    });

    // 监听表单提交
    document.querySelector('form').addEventListener('submit', function(e) {
        // 无论数据录入方式如何，都使用AJAX提交
        e.preventDefault();
        const data_entry_method = document.querySelector('input[name="data_entry_method"]:checked').value;
        
        if (data_entry_method === 'excel') {
            // Excel批量导入
            handleExcelUpload(e);
        } else {
            // 手动输入方式
            handleManualEntry(e);
        }
    });
});

// 处理手动输入方式的表单提交
function handleManualEntry(e) {
    const form = e.target;
    const formData = new FormData(form);
    const xhr = new XMLHttpRequest();
    
    // 显示加载动画
    showLoading();
    
    xhr.open('POST', form.action, true);
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    
    xhr.onload = function() {
        hideLoading();
        
        if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            
            // 显示结果消息，不自动跳转
            showResultPopup(result);
            
            // 如果成功，清空表单
            if (result.success) {
                // 清空表单数据
                form.reset();
            }
        } else {
            showResultPopup({ success: false, message: '请求失败，请重试' });
        }
    };
    
    xhr.onerror = function() {
        hideLoading();
        showResultPopup({ success: false, message: '网络错误，请重试' });
    };
    
    xhr.send(formData);
}

// 处理Excel文件上传
function handleExcelUpload(e) {
    const form = e.target;
    const formData = new FormData(form);
    const xhr = new XMLHttpRequest();
    
    // 显示加载动画
    showLoading();
    
    xhr.open('POST', form.action, true);
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    
    xhr.onload = function() {
        hideLoading();
        
        if (xhr.status >= 200 && xhr.status < 300) {
            const result = JSON.parse(xhr.responseText);
            showResultPopup(result);
        } else {
            showResultPopup({ success: false, message: '请求失败，请重试' });
        }
    };
    
    xhr.onerror = function() {
        hideLoading();
        showResultPopup({ success: false, message: '网络错误，请重试' });
    };
    
    xhr.send(formData);
}

// 显示加载动画
function showLoading() {
    let loading = document.getElementById('loading');
    if (!loading) {
        loading = document.createElement('div');
        loading.id = 'loading';
        loading.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.5);
            display: flex;
            justify-content: center;
            align-items: center;
            z-index: 10000;
            font-size: 18px;
            color: white;
        `;
        loading.innerHTML = '<div>正在处理，请稍候...</div>';
        document.body.appendChild(loading);
    }
    loading.style.display = 'flex';
}

// 隐藏加载动画
function hideLoading() {
    const loading = document.getElementById('loading');
    if (loading) {
        loading.style.display = 'none';
    }
}

// 显示结果弹窗
function showResultPopup(result, callback) {
    // 获取弹窗元素
    const resultModal = document.getElementById('resultModal');
    const resultTitle = document.getElementById('resultTitle');
    const resultMessage = document.getElementById('resultMessage');
    const resultStats = document.getElementById('resultStats');
    const successCount = document.getElementById('successCount');
    const errorCount = document.getElementById('errorCount');
    const errorList = document.getElementById('errorList');
    const errorMessages = document.getElementById('errorMessages');
    const resultCloseBtn = document.getElementById('resultCloseBtn');
    
    // 设置弹窗标题
    resultTitle.textContent = result.success ? '操作成功' : '操作失败';
    resultTitle.style.color = result.success ? '#67c23a' : '#f56c6c';
    
    // 设置弹窗消息
    resultMessage.textContent = result.message;
    
    // 设置结果统计
    if (result.success_count !== undefined) {
        resultStats.style.display = 'block';
        successCount.textContent = result.success_count;
        errorCount.textContent = result.error_count;
    } else {
        resultStats.style.display = 'none';
    }
    
    // 设置错误信息列表
    if (result.error_messages && result.error_messages.length > 0) {
        errorList.style.display = 'block';
        // 清空现有错误信息
        errorMessages.innerHTML = '';
        // 添加新的错误信息
        result.error_messages.forEach(error => {
            const li = document.createElement('li');
            li.style.cssText = `margin-bottom: 4px; color: #f56c6c; font-size: 12px;`;
            li.textContent = error;
            errorMessages.appendChild(li);
        });
    } else {
        errorList.style.display = 'none';
    }
    
    // 设置关闭按钮点击事件
    resultCloseBtn.onclick = function() {
        resultModal.classList.remove('show');
        // 如果有回调函数，执行回调
        if (callback) {
            callback();
        }
    };
    
    // 点击模态框外部关闭弹窗
    resultModal.onclick = function(e) {
        if (e.target === resultModal) {
            resultModal.classList.remove('show');
            // 如果有回调函数，执行回调
            if (callback) {
                callback();
            }
        }
    };
    
    // 显示弹窗
    resultModal.classList.add('show');
}