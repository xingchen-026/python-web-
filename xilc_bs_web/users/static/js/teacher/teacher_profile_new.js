// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const profileView = document.getElementById('profile-view');
    const profileEdit = document.getElementById('profile-edit');
    const editBtn = document.getElementById('edit-btn');
    const editActions = document.getElementById('edit-actions');
    const saveBtn = document.getElementById('save-btn');
    const cancelBtn = document.getElementById('cancel-btn');
    const profileForm = document.getElementById('profile-form');
    const errorMessages = document.getElementById('error-messages');
    
    // 存储原始数据，用于取消操作时恢复
    const originalData = {};
    
    // 初始化页面状态
    function initPageState() {
        // 显示静态视图，隐藏编辑视图
        profileView.classList.remove('hidden');
        profileEdit.classList.remove('visible');
        
        // 显示修改按钮，隐藏保存和取消按钮
        editBtn.style.display = 'inline-block';
        editActions.style.display = 'none';
        
        // 清除错误信息
        hideError();
    }
    
    // 初始化：保存原始数据
    document.querySelectorAll('.profile-view .profile-value').forEach(element => {
        const field = element.dataset.field;
        originalData[field] = element.textContent;
    });
    
    // 初始化页面状态
    initPageState();
    
    // 切换到编辑模式
    editBtn.addEventListener('click', function() {
        // 隐藏静态视图，显示编辑表单
        profileView.classList.add('hidden');
        profileEdit.classList.add('visible');
        
        // 隐藏编辑按钮，显示保存和取消按钮
        editBtn.style.display = 'none';
        editActions.style.display = 'flex';
        
        // 清除错误信息
        hideError();
    });
    
    // 取消编辑，恢复到静态视图
    cancelBtn.addEventListener('click', function() {
        // 隐藏编辑表单，显示静态视图
        profileEdit.classList.remove('visible');
        profileView.classList.remove('hidden');
        
        // 隐藏保存和取消按钮，显示编辑按钮
        editActions.style.display = 'none';
        editBtn.style.display = 'inline-block';
        
        // 清除错误信息
        hideError();
        
        // 重置表单到原始数据
        resetForm();
    });
    
    // 为保存按钮添加点击事件，直接处理表单提交
    saveBtn.addEventListener('click', function() {
        // 表单验证
        if (!validateForm()) {
            return;
        }
        
        // 获取表单数据
        const formData = new FormData(profileForm);
        
        // 发送异步请求
        fetch(profileForm.action, {
            method: 'POST',
            body: formData,
            headers: {
                'X-Requested-With': 'XMLHttpRequest'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // 显示成功弹窗
                alert('个人资料更新成功');
                
                // 返回个人资料页面（刷新当前页面）
                window.location.href = window.location.href;
            } else {
                // 显示错误弹窗
                alert('更新失败：' + data.message);
                // 不成功则不进行页面跳转，保持在当前编辑页面
            }
        })
        .catch(error => {
            // 显示网络错误弹窗
            alert('网络错误，请稍后重试');
        });
    });

    // 表单提交处理（备用，防止直接提交表单）
    profileForm.addEventListener('submit', function(e) {
        e.preventDefault();
    });
    
    // 表单验证
    function validateForm() {
        const formElements = profileForm.elements;
        const errors = [];
        
        // 验证姓名
        if (!formElements.user_name.value.trim()) {
            errors.push('姓名不能为空');
        }
        
        // 验证邮箱格式（如果提供）
        const email = formElements.email.value.trim();
        if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                errors.push('邮箱格式无效');
            }
        }
        
        // 验证手机号格式（如果提供）
        const phone = formElements.phone.value.trim();
        if (phone) {
            const phoneRegex = /^1[3-9]\d{9}$/;
            if (!phoneRegex.test(phone)) {
                errors.push('手机号格式无效');
            }
        }
        
        if (errors.length > 0) {
            showError(errors.join('<br>'));
            return false;
        }
        
        return true;
    }
    
    // 显示错误信息
    function showError(message, type = 'error') {
        errorMessages.innerHTML = message;
        errorMessages.className = `error-messages show ${type}`;
        
        // 如果是成功信息，添加绿色样式
        if (type === 'success') {
            errorMessages.style.backgroundColor = '#d4edda';
            errorMessages.style.borderColor = '#c3e6cb';
            errorMessages.style.color = '#155724';
        } else {
            // 恢复默认错误样式
            errorMessages.style.backgroundColor = '#f8d7da';
            errorMessages.style.borderColor = '#f5c6cb';
            errorMessages.style.color = '#721c24';
        }
    }
    
    // 隐藏错误信息
    function hideError() {
        errorMessages.classList.remove('show');
    }
    
    // 更新静态视图数据
    function updateProfileView(data) {
        for (const field in data) {
            const element = document.querySelector(`.profile-view .profile-value[data-field="${field}"]`);
            if (element) {
                element.textContent = data[field] || '';
            }
        }
    }
    
    // 重置表单到原始数据
    function resetForm() {
        const formElements = profileForm.elements;
        for (const field in originalData) {
            if (formElements[field]) {
                formElements[field].value = originalData[field] || '';
            }
        }
    }
    
    // 更新原始数据
    function updateOriginalData(data) {
        for (const field in data) {
            originalData[field] = data[field] || '';
        }
    }
    

});