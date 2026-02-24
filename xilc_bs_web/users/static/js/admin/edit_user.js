// 页面加载完成后执行
window.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const findUserForm = document.getElementById('find-user-form');
    const userTypeSelect = document.getElementById('user_type');
    const idLabel = document.getElementById('id-label');
    const idField = document.getElementById('id_field');
    const loading = document.getElementById('loading');
    const editUserCard = document.getElementById('edit-user-card');
    const editUserForm = document.getElementById('edit-user-form');
    const editUserType = document.getElementById('edit_user_type');
    const editId = document.getElementById('edit_id');
    const editIdField = document.getElementById('edit_id_field');
    const editUserName = document.getElementById('edit_user_name');
    const editPassword = document.getElementById('edit_password');
    const editEmail = document.getElementById('edit_email');
    const editPhone = document.getElementById('edit_phone');
    const editMajor = document.getElementById('edit_major');
    const editTitle = document.getElementById('edit_title');
    const editIsGraduated = document.getElementById('edit_is_graduated');
    const graduationStatusContainer = document.getElementById('graduation-status-container');
    const titleContainer = document.getElementById('title-container');
    const cancelEditBtn = document.getElementById('cancel-edit-btn');
    const saveEditBtn = document.getElementById('save-edit-btn');
    const message = document.getElementById('message');
    const messageModal = document.getElementById('messageModal');
    const messageTitle = document.getElementById('message_title');
    const messageContent = document.getElementById('message_content');
    const messageCloseBtn = document.getElementById('message_close_btn');

    // 用户类型切换时更新ID输入框的标签和占位符
    userTypeSelect.addEventListener('change', function() {
        const userType = this.value;
        if (userType === 'teacher') {
            idLabel.textContent = '教师ID';
            idField.placeholder = '请输入教师ID';
        } else {
            idLabel.textContent = '学生ID';
            idField.placeholder = '请输入学生ID';
        }
    });

    // 显示模态框
    function showModal(modal) {
        modal.classList.add('show');
    }

    // 隐藏模态框
    function hideModal(modal) {
        modal.classList.remove('show');
    }

    // 显示消息提示（页面内提示）
    function showMessage(text, type = 'success') {
        message.textContent = text;
        message.className = `message ${type} show`;
        
        // 3秒后自动隐藏消息
        setTimeout(() => {
            hideMessage();
        }, 3000);
    }

    // 显示弹窗消息
    function showPopupMessage(title, content, type = 'error') {
        messageTitle.textContent = title;
        messageContent.textContent = content;
        showModal(messageModal);
    }

    // 隐藏消息提示
    function hideMessage() {
        message.classList.remove('show');
    }

    // 关闭修改用户卡片
    cancelEditBtn.addEventListener('click', function() {
        editUserCard.style.display = 'none';
    });
    
    // 关闭消息弹窗
    messageCloseBtn.addEventListener('click', function() {
        hideModal(messageModal);
    });
    
    // 点击模态框外部关闭弹窗
    messageModal.addEventListener('click', function(e) {
        if (e.target === messageModal) {
            hideModal(messageModal);
        }
    });

    // 查找用户表单提交事件
    findUserForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // 显示加载状态
        loading.style.display = 'block';
        
        // 隐藏消息
        hideMessage();
        
        // 获取表单数据
        const formData = new FormData(this);
        formData.append('action', 'find');
        
        // 发送AJAX请求
        fetch(findUserForm.action, {
            method: 'POST',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            // 隐藏加载状态
            loading.style.display = 'none';
            
            if (data.success) {
                // 查找成功，显示修改卡片
                const user = data.user;
                
                // 填充表单数据
                editUserType.value = user.user_type;
                editId.value = user.id;
                editIdField.value = user.id;
                editUserName.value = user.user_name;
                editPassword.value = user.password;
                editEmail.value = user.email || '';
                editPhone.value = user.phone || '';
                editMajor.value = user.major || '';
                editTitle.value = user.title || '';
                
                // 根据用户类型显示或隐藏相应字段
                if (user.user_type === 'student') {
                    graduationStatusContainer.style.display = 'block';
                    titleContainer.style.display = 'none';
                    editIsGraduated.value = user.is_graduated ? 'true' : 'false';
                } else {
                    graduationStatusContainer.style.display = 'none';
                    titleContainer.style.display = 'block';
                }
                
                // 显示修改用户卡片
                editUserCard.style.display = 'block';
            } else {
                // 查找失败，显示弹窗错误信息
                showPopupMessage('查找失败', data.message, 'error');
            }
        })
        .catch(error => {
            // 隐藏加载状态
            loading.style.display = 'none';
            showPopupMessage('查找失败', '网络错误，请稍后重试', 'error');
        });
    });

    // 重置密码按钮点击事件
    const resetPasswordBtn = document.getElementById('reset-password-btn');
    resetPasswordBtn.addEventListener('click', function() {
        // 获取用户ID
        const userId = document.getElementById('edit_id_field').value;
        // 将密码重置为用户ID
        document.getElementById('edit_password').value = userId;
    });

    // 修改用户信息保存按钮点击事件
    saveEditBtn.addEventListener('click', function() {
        // 显示加载状态
        loading.style.display = 'block';
        
        // 隐藏消息
        hideMessage();
        
        // 获取表单数据
        const formData = new FormData(editUserForm);
        formData.append('action', 'update');
        
        // 发送AJAX请求
        fetch(editUserForm.action || window.location.href, {
            method: 'POST',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': getCookie('csrftoken')
            },
            body: formData
        })
        .then(response => response.json())
        .then(data => {
            // 隐藏加载状态
            loading.style.display = 'none';
            
            if (data.success) {
                // 修改成功，显示成功信息
                showMessage(data.message, 'success');
                
                // 清空修改用户信息的内容
                editUserForm.reset();
                
                // 隐藏修改用户卡片
                editUserCard.style.display = 'none';
            } else {
                // 修改失败，显示弹窗错误信息
                showPopupMessage('修改失败', data.message, 'error');
            }
        })
        .catch(error => {
            // 隐藏加载状态
            loading.style.display = 'none';
            showPopupMessage('修改失败', '网络错误，请稍后重试', 'error');
        });
    });

    // 获取CSRF令牌
    function getCookie(name) {
        let cookieValue = null;
        if (document.cookie && document.cookie !== '') {
            const cookies = document.cookie.split(';');
            for (let i = 0; i < cookies.length; i++) {
                const cookie = cookies[i].trim();
                // 确保cookie名称匹配
                if (cookie.substring(0, name.length + 1) === (name + '=')) {
                    cookieValue = decodeURIComponent(cookie.substring(name.length + 1));
                    break;
                }
            }
        }
        return cookieValue;
    }
});