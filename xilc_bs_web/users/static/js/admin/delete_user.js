// 页面加载完成后执行
window.addEventListener('DOMContentLoaded', function() {
    // 获取DOM元素
    const findUserForm = document.getElementById('find-user-form');
    const userTypeSelect = document.getElementById('user_type');
    const idLabel = document.getElementById('id-label');
    const idField = document.getElementById('id_field');
    const loading = document.getElementById('loading');
    const userInfoDisplay = document.getElementById('user-info');
    const userDetails = document.getElementById('user-details');
    const deleteSingleBtn = document.getElementById('delete-single-btn');
    const closeInfoBtn = document.getElementById('close-info-btn');
    const batchDeleteForm = document.getElementById('batch-delete-form');
    const batchUserType = document.getElementById('batch-user-type');
    const batchMajor = document.getElementById('batch-major');
    const batchIsGraduated = document.getElementById('batch-is-graduated');
    const selectAll = document.getElementById('select-all');
    const deleteBatchBtn = document.getElementById('delete-batch-btn');
    const usersTableBody = document.getElementById('users-table-body');
    const message = document.getElementById('message');
    const confirmModal = document.getElementById('confirmModal');
    const confirmMessage = document.getElementById('confirm-message');
    const cancelDeleteBtn = document.getElementById('cancel-delete-btn');
    const confirmDeleteBtn = document.getElementById('confirm-delete-btn');
    const currentUserType = document.getElementById('current-user-type');
    const currentUserId = document.getElementById('current-user-id');
    const selectAllHeader = document.getElementById('select-all-header');
    
    // 删除类型：single 或 batch
    let deleteType = '';
    
    // 存储选中的用户ID列表
    let selectedUserIds = [];
    
    // 当用户类型切换时，更新ID输入框的标签和占位符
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
    
    // 当批量用户类型切换时，更新专业列表并触发筛选
    batchUserType.addEventListener('change', function() {
        const userType = this.value;
        // 重置专业选择为"全部专业"
        batchMajor.value = '';
        // 重置毕业状态选择为"全部"
        batchIsGraduated.value = '';
        
        // 根据用户类型显示或隐藏毕业状态筛选
        if (userType === 'student') {
            document.querySelector('#batch-is-graduated').closest('.form-item').style.display = 'block';
        } else {
            document.querySelector('#batch-is-graduated').closest('.form-item').style.display = 'none';
        }
        
        // 直接触发筛选请求，获取该用户类型下的所有用户和专业列表
        batchDeleteForm.dispatchEvent(new Event('submit'));
    });
    
    // 页面加载完成后，自动获取默认用户类型的专业列表
    window.addEventListener('load', function() {
        // 初始化时根据用户类型显示或隐藏毕业状态筛选
        const userType = batchUserType.value;
        if (userType === 'student') {
            document.querySelector('#batch-is-graduated').closest('.form-item').style.display = 'block';
        } else {
            document.querySelector('#batch-is-graduated').closest('.form-item').style.display = 'none';
        }
        batchDeleteForm.dispatchEvent(new Event('submit'));
    });
    
    // 查找用户表单提交事件
    findUserForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // 显示加载状态
        loading.style.display = 'block';
        
        // 隐藏用户信息
        userInfoDisplay.classList.remove('show');
        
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
                // 显示用户信息
                displayUserInfo(data.user);
            } else {
                // 显示错误信息
                showMessage(data.message, 'error');
            }
        })
        .catch(error => {
            // 隐藏加载状态
            loading.style.display = 'none';
            showMessage('查找用户失败，请稍后重试', 'error');
        });
    });
    
    // 批量删除表单提交事件
    batchDeleteForm.addEventListener('submit', function(e) {
        e.preventDefault();
        
        // 显示加载状态
        loading.style.display = 'block';
        
        // 隐藏消息
        hideMessage();
        
        // 获取表单数据
        const formData = new FormData(this);
        formData.append('action', 'get_users_by_major');
        
        // 发送AJAX请求
        fetch(batchDeleteForm.action, {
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
                // 更新专业列表
                updateMajorOptions(batchUserType.value, data.majors);
                
                // 显示用户列表
                displayUsersList(data.users);
            } else {
                // 显示错误信息
                showMessage(data.message, 'error');
            }
        })
        .catch(error => {
            // 隐藏加载状态
            loading.style.display = 'none';
            showMessage('获取用户列表失败，请稍后重试', 'error');
        });
    });
    
    // 全选/取消全选
    selectAll.addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('.user-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = this.checked;
        });
        updateSelectedUserIds();
    });
    
    // 表头全选/取消全选
    selectAllHeader.addEventListener('change', function() {
        selectAll.checked = this.checked;
        const checkboxes = document.querySelectorAll('.user-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = this.checked;
        });
        updateSelectedUserIds();
    });
    
    // 删除单一用户
    deleteSingleBtn.addEventListener('click', function() {
        deleteType = 'single';
        confirmMessage.textContent = '您确定要删除该用户吗？此操作不可恢复。';
        confirmModal.classList.add('show');
    });
    
    // 删除批量用户
    deleteBatchBtn.addEventListener('click', function() {
        if (selectedUserIds.length === 0) {
            showMessage('请至少选择一个用户', 'error');
            return;
        }
        deleteType = 'batch';
        confirmMessage.textContent = `您确定要删除选中的 ${selectedUserIds.length} 个用户吗？此操作不可恢复。`;
        confirmModal.classList.add('show');
    });
    
    // 取消删除
    cancelDeleteBtn.addEventListener('click', function() {
        confirmModal.classList.remove('show');
    });
    
    // 确认删除
    confirmDeleteBtn.addEventListener('click', function() {
        confirmModal.classList.remove('show');
        
        if (deleteType === 'single') {
            // 删除单一用户
            deleteSingleUser();
        } else if (deleteType === 'batch') {
            // 删除批量用户
            deleteMultipleUsers();
        }
    });
    
    // 关闭用户信息
    closeInfoBtn.addEventListener('click', function() {
        userInfoDisplay.classList.remove('show');
        currentUserType.value = '';
        currentUserId.value = '';
    });
    
    // 点击模态框外部关闭弹窗
    confirmModal.addEventListener('click', function(e) {
        if (e.target === confirmModal) {
            confirmModal.classList.remove('show');
        }
    });
    
    // 显示用户信息
    function displayUserInfo(user) {
        // 清空之前的用户信息
        userDetails.innerHTML = '';
        
        // 构建用户信息HTML
        let userInfoHTML = `
            <div class="user-info-item">
                <span class="user-info-label">用户类型：</span>
                <span class="user-info-value">${user.user_type === 'teacher' ? '教师' : '学生'}</span>
            </div>
            <div class="user-info-item">
                <span class="user-info-label">ID：</span>
                <span class="user-info-value">${user.id}</span>
            </div>
            <div class="user-info-item">
                <span class="user-info-label">用户名：</span>
                <span class="user-info-value">${user.user_name}</span>
            </div>
            <div class="user-info-item">
                <span class="user-info-label">邮箱：</span>
                <span class="user-info-value">${user.email || '未设置'}</span>
            </div>
            <div class="user-info-item">
                <span class="user-info-label">手机号：</span>
                <span class="user-info-value">${user.phone || '未设置'}</span>
            </div>
            <div class="user-info-item">
                <span class="user-info-label">专业：</span>
                <span class="user-info-value">${user.major || '未设置'}</span>
            </div>
        `;
        
        // 如果是学生，添加毕业状态信息
        if (user.user_type === 'student') {
            userInfoHTML += `
                <div class="user-info-item">
                    <span class="user-info-label">是否毕业：</span>
                    <span class="user-info-value">${user.is_graduated ? '是' : '否'}</span>
                </div>
            `;
        }
        
        userDetails.innerHTML = userInfoHTML;
        
        // 显示用户信息
        userInfoDisplay.classList.add('show');
        
        // 存储当前用户信息
        currentUserType.value = user.user_type;
        currentUserId.value = user.id;
    }
    
    // 显示用户列表
    function displayUsersList(users) {
        // 清空之前的用户列表
        usersTableBody.innerHTML = '';
        
        if (users.length === 0) {
            // 没有用户时显示提示信息
            usersTableBody.innerHTML = '<tr><td colspan="7" style="text-align: center; padding: 20px; color: #909399;">暂无用户数据</td></tr>';
            deleteBatchBtn.disabled = true;
            selectAll.disabled = true;
            selectAllHeader.disabled = true;
            selectAll.checked = false;
            selectAllHeader.checked = false;
            return;
        }
        
        // 生成用户列表HTML
        users.forEach(user => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td class="checkbox-item">
                    <input type="checkbox" class="user-checkbox" value="${user.id}" data-user-type="${user.user_type}">
                </td>
                <td>${user.id}</td>
                <td>${user.user_name}</td>
                <td>${user.email || '未设置'}</td>
                <td>${user.phone || '未设置'}</td>
                <td>${user.major || '未设置'}</td>
                <td>${user.user_type === 'student' ? (user.is_graduated ? '是' : '否') : '-'}</td>
            `;
            usersTableBody.appendChild(row);
        });
        
        // 为新添加的复选框添加事件监听器
        addCheckboxEventListeners();
        
        // 启用批量删除按钮和全选复选框
        deleteBatchBtn.disabled = false;
        selectAll.disabled = false;
        selectAllHeader.disabled = false;
        
        // 重置选中状态
        selectAll.checked = false;
        selectAllHeader.checked = false;
        selectedUserIds = [];
    }
    
    // 为用户复选框添加事件监听器
    function addCheckboxEventListeners() {
        const checkboxes = document.querySelectorAll('.user-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', function() {
                updateSelectedUserIds();
            });
        });
    }
    
    // 更新选中的用户ID列表
    function updateSelectedUserIds() {
        const checkboxes = document.querySelectorAll('.user-checkbox:checked');
        selectedUserIds = Array.from(checkboxes).map(checkbox => checkbox.value);
        
        // 更新删除批量用户按钮状态
        deleteBatchBtn.disabled = selectedUserIds.length === 0;
        
        // 更新全选状态
        const allCheckboxes = document.querySelectorAll('.user-checkbox');
        selectAll.checked = selectedUserIds.length === allCheckboxes.length && allCheckboxes.length > 0;
        selectAllHeader.checked = selectAll.checked;
    }
    
    // 删除单一用户
    function deleteSingleUser() {
        // 显示加载状态
        loading.style.display = 'block';
        
        // 隐藏消息
        hideMessage();
        
        // 构建表单数据
        const formData = new FormData();
        formData.append('action', 'delete_single');
        formData.append('user_type', currentUserType.value);
        formData.append('id', currentUserId.value);
        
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
                // 显示成功信息
                showMessage(data.message, 'success');
                
                // 隐藏用户信息
                userInfoDisplay.classList.remove('show');
                
                // 清空当前用户信息
                currentUserType.value = '';
                currentUserId.value = '';
            } else {
                // 显示错误信息
                showMessage(data.message, 'error');
            }
        })
        .catch(error => {
            // 隐藏加载状态
            loading.style.display = 'none';
            showMessage('删除用户失败，请稍后重试', 'error');
        });
    }
    
    // 删除多个用户
    function deleteMultipleUsers() {
        // 显示加载状态
        loading.style.display = 'block';
        
        // 隐藏消息
        hideMessage();
        
        // 构建表单数据
        const formData = new FormData();
        formData.append('action', 'delete_multiple');
        formData.append('user_type', batchUserType.value);
        
        // 添加选中的用户ID列表
        selectedUserIds.forEach(id => {
            formData.append('user_ids[]', id);
        });
        
        // 发送AJAX请求
        fetch(batchDeleteForm.action, {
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
                // 显示成功信息
                showMessage(data.message, 'success');
                
                // 重新加载用户列表
                batchDeleteForm.dispatchEvent(new Event('submit'));
            } else {
                // 显示错误信息
                showMessage(data.message, 'error');
            }
        })
        .catch(error => {
            // 隐藏加载状态
            loading.style.display = 'none';
            showMessage('批量删除用户失败，请稍后重试', 'error');
        });
    }
    
    // 更新专业选项
    function updateMajorOptions(userType, majors = []) {
        // 清空现有选项
        batchMajor.innerHTML = '<option value="">全部专业</option>';
        
        // 添加新选项
        majors.forEach(major => {
            const option = document.createElement('option');
            option.value = major;
            option.textContent = major;
            batchMajor.appendChild(option);
        });
    }
    
    // 显示消息
    function showMessage(msg, type = 'success') {
        message.textContent = msg;
        message.className = `message ${type} show`;
        
        // 3秒后自动隐藏消息
        setTimeout(() => {
            hideMessage();
        }, 3000);
    }
    
    // 隐藏消息
    function hideMessage() {
        message.classList.remove('show');
    }
    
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